import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { assertCompatibleTask, EvidenceInputError, parseEvidenceBundle, parseManifest, taskIdPattern } from './core/evidence.js';
import type { CheckRun, Observation, RequiredCheck, TaskBinding } from './core/evidence.js';
import { compareObservations, hasDrift, isPassingVerdict, verifyEvidence } from './core/verify.js';
import { assertNoActiveRun, manifestPath, readReceipt, receiptPath, withRunLock, writeManifest, writeReceipt } from './local/receipts.js';
import { captureManifest, readJson, readOptionalFile, readTaskBinding, repositoryRoot, takeObservation } from './local/repository.js';

const usage = `Usage
  speccoven run --task T-01 --cmd "npm test"
  speccoven verify --task T-01
  speccoven snapshot --task T-01
  speccoven handoff --from T-01 --to T-02
  speccoven replay --bundle <file> --manifest <file>`;

function printJson(value: object): void {
  console.log(JSON.stringify(value));
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function recordCheck(root: string, binding: TaskBinding, check: RequiredCheck): number {
  const taskId = binding.task_id;
  return withRunLock(root, taskId, () => {
    const receipt = readReceipt(root, taskId);
    const prior = receipt === undefined ? undefined : parseEvidenceBundle(receipt);
    if (prior) assertCompatibleTask(prior, binding);
    const before = takeObservation(root, binding);
    const startedAt = new Date().toISOString();
    // Only the command explicitly requested and matched to the local policy is executed.
    const processResult = spawnSync(check.command, [], { cwd: root, shell: true, stdio: ['inherit', 2, 2] });
    const finishedAt = new Date().toISOString();

    let after: Observation | null = null;
    let captureError: string | null = null;
    try {
      after = takeObservation(root, binding);
      if (JSON.stringify(readTaskBinding(root, taskId)) !== JSON.stringify(binding)) {
        captureError = 'Task policy changed during the check';
      }
    } catch (error) {
      captureError = errorMessage(error);
    }
    const run: CheckRun = {
      ...before,
      ...check,
      started_at: startedAt,
      finished_at: finishedAt,
      exit_code: processResult.status,
      signal: processResult.signal,
      execution_error: processResult.error?.message ?? null,
      approved_scope_amendments: binding.approved_scope_amendments,
      after,
      capture_error: captureError,
    };
    writeReceipt(root, parseEvidenceBundle({ ...binding, check_runs: [...(prior?.check_runs ?? []), run] }));
    const stable = captureError === null && after !== null && !hasDrift(compareObservations(before, after));
    printJson({ task_id: taskId, check_id: check.check_id, exit_code: run.exit_code, stable, evidence_bundle: receiptPath(taskId) });
    if (run.exit_code === null) return 1;
    return run.exit_code || (stable ? 0 : 1);
  });
}

function verifyTask(root: string, taskId: string) {
  assertNoActiveRun(root, taskId);
  const manifest = captureManifest(root, taskId);
  const result = verifyEvidence(readReceipt(root, taskId), manifest);
  assertNoActiveRun(root, taskId);
  return { result, commit: manifest.commit_sha };
}

function handoff(root: string, from: string, to: string): number {
  const { result, commit } = verifyTask(root, from);
  if (result.verdict !== 'VALID') {
    printJson(result);
    return 1;
  }
  const target = readTaskBinding(root, to);
  printJson({
    verdict: result.verdict,
    handoff: {
      from_task_id: from,
      to_task_id: to,
      source_commit_sha: commit,
      evidence_bundle: receiptPath(from),
      target_tasks_file: target.tasks_file,
    },
  });
  return 0;
}

function replay(bundleFile: string, manifestFile: string): number {
  const bundleObserved = readOptionalFile(resolve(process.cwd(), bundleFile));
  if (!bundleObserved) throw new EvidenceInputError(`Evidence bundle ${JSON.stringify(bundleFile)} is missing`);
  const manifestObserved = readOptionalFile(resolve(process.cwd(), manifestFile));
  if (!manifestObserved) throw new EvidenceInputError(`Current-state manifest ${JSON.stringify(manifestFile)} is missing`);
  const bundle = readJson(bundleObserved.bytes, bundleFile);
  const manifest = readJson(manifestObserved.bytes, manifestFile);
  const result = verifyEvidence(bundle, manifest);
  printJson(result);
  return isPassingVerdict(result.verdict) ? 0 : 1;
}

function main(argv: string[]): number {
  const [action, ...args] = argv;
  if (action === '--help' || action === '-h' || (args.length === 1 && args[0] === '--help')) {
    console.log(usage);
    return 0;
  }
  if (action !== 'run' && action !== 'verify' && action !== 'snapshot' && action !== 'handoff' && action !== 'replay') {
    throw new EvidenceInputError('Use speccoven run, verify, snapshot, handoff, or replay. See --help.');
  }
  const { values, tokens } = parseArgs({
    args,
    options: {
      task: { type: 'string' },
      cmd: { type: 'string' },
      from: { type: 'string' },
      to: { type: 'string' },
      bundle: { type: 'string' },
      manifest: { type: 'string' },
    },
    tokens: true,
  });
  const names = tokens.flatMap((token) => token.kind === 'option' ? [token.name] : []);
  if (names.length !== new Set(names).size) throw new EvidenceInputError('Each option can be supplied only once');
  const allowed = action === 'handoff' ? ['from', 'to'] : action === 'replay' ? ['bundle', 'manifest'] : action === 'run' ? ['task', 'cmd'] : ['task'];
  const unexpected = names.find((name) => !allowed.includes(name));
  if (unexpected) throw new EvidenceInputError(`${action} does not accept --${unexpected}`);
  if (action === 'replay') {
    const { bundle, manifest } = values;
    if (!bundle || !manifest) {
      throw new EvidenceInputError('replay requires --bundle <file> and --manifest <file>');
    }
    return replay(bundle, manifest);
  }
  if (action === 'handoff') {
    const { from, to } = values;
    if (!from || !to || !taskIdPattern.test(from) || !taskIdPattern.test(to) || from === to) {
      throw new EvidenceInputError('handoff requires two distinct task IDs, such as --from T-01 --to T-02');
    }
    return handoff(repositoryRoot(process.cwd()), from, to);
  }
  const taskId = values.task;
  if (!taskId || !taskIdPattern.test(taskId)) throw new EvidenceInputError('--task must identify a task such as T-01');
  if (action === 'run' && !values.cmd) throw new EvidenceInputError('run requires --cmd with the exact declared command');
  const root = repositoryRoot(process.cwd());

  if (action === 'run') {
    const binding = readTaskBinding(root, taskId);
    const check = binding.required_checks.find((required) => required.command === values.cmd);
    if (!check) throw new EvidenceInputError('--cmd must exactly match a required check in the task policy');
    return recordCheck(root, binding, check);
  }
  if (action === 'snapshot') {
    assertNoActiveRun(root, taskId);
    const manifest = parseManifest(captureManifest(root, taskId));
    assertNoActiveRun(root, taskId);
    writeManifest(root, manifest);
    printJson({ task_id: taskId, current_state_manifest: manifestPath(taskId) });
    return 0;
  }
  const { result } = verifyTask(root, taskId);
  printJson(result);
  return isPassingVerdict(result.verdict) ? 0 : 1;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  printJson({ verdict: 'INVALID_INPUT', error: errorMessage(error) });
  process.exitCode = 2;
}
