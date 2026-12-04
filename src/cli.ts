import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { assertCompatibleTask, EvidenceInputError, parseEvidenceBundle, taskIdPattern } from './core/evidence.js';
import type { CheckRun, Observation, RequiredCheck, TaskBinding } from './core/evidence.js';
import { compareObservations, hasDrift, isPassingVerdict } from './core/verify.js';
import { buildHandoff, exportSealForTask, replayFiles, replaySealFile, snapshotTask, verifyTask } from './local/actions.js';
import { amendTaskScope, initSpecPolicy } from './local/policy.js';
import { formatPrettyError, formatPrettyVerification } from './local/pretty.js';
import { readReceipt, receiptPath, withRunLock, writeReceipt } from './local/receipts.js';
import { readTaskBinding, repositoryRoot, takeObservation } from './local/repository.js';

const usage = `Usage
  speccoven init --spec <name> [--cmd "npm test"] [--scope "src/,test/,package.json"] [--base HEAD] [--force]
  speccoven amend --task T-01 --path "notes.txt" --by "Owner" --reason "Why"
  speccoven run --task T-01 --cmd "npm test"
  speccoven verify --task T-01 [--pretty]
  speccoven snapshot --task T-01
  speccoven seal --task T-01 [--out <file.svg>]
  speccoven handoff --from T-01 --to T-02
  speccoven replay (--bundle <file> --manifest <file> | --seal <file.svg>) [--pretty]`;

function printJson(value: object): void {
  console.log(JSON.stringify(value));
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function splitCsv(value: string, flag: string): string[] {
  const items = value.split(',').map((item) => item.trim()).filter(Boolean);
  if (!items.length) throw new EvidenceInputError(`${flag} must specify at least one path`);
  return items;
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

function main(argv: string[]): number {
  const [action, ...args] = argv;
  if (!action || action === '--help' || action === '-h' || args.includes('--help') || args.includes('-h')) {
    console.log(usage);
    return 0;
  }
  const actions = ['init', 'amend', 'run', 'verify', 'snapshot', 'seal', 'handoff', 'replay'] as const;
  if (!actions.includes(action as (typeof actions)[number])) {
    throw new EvidenceInputError('Use speccoven init, amend, run, verify, snapshot, seal, handoff, or replay. See --help.');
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
      seal: { type: 'string' },
      out: { type: 'string' },
      spec: { type: 'string' },
      scope: { type: 'string' },
      base: { type: 'string' },
      force: { type: 'boolean' },
      path: { type: 'string' },
      by: { type: 'string' },
      reason: { type: 'string' },
      pretty: { type: 'boolean' },
    },
    tokens: true,
  });
  const names = tokens.flatMap((token) => token.kind === 'option' ? [token.name] : []);
  if (names.length !== new Set(names).size) throw new EvidenceInputError('Each option can be supplied only once');

  const allowedByAction: Record<(typeof actions)[number], string[]> = {
    init: ['spec', 'cmd', 'scope', 'base', 'force'],
    amend: ['task', 'path', 'by', 'reason'],
    run: ['task', 'cmd'],
    verify: ['task', 'pretty'],
    snapshot: ['task'],
    seal: ['task', 'out'],
    handoff: ['from', 'to'],
    replay: ['bundle', 'manifest', 'seal', 'pretty'],
  };
  const allowed = allowedByAction[action as (typeof actions)[number]];
  const unexpected = names.find((name) => !allowed.includes(name));
  if (unexpected) throw new EvidenceInputError(`${action} does not accept --${unexpected}`);

  const useColor = Boolean(process.stdout.isTTY && !process.env.NO_COLOR);

  if (action === 'replay') {
    const { bundle, manifest, seal } = values;
    if (seal !== undefined) {
      if (!seal.trim()) throw new EvidenceInputError('replay --seal requires a non-empty .svg file path');
      if (bundle !== undefined || manifest !== undefined) {
        throw new EvidenceInputError('replay accepts either --seal <file.svg> OR --bundle <file> --manifest <file>');
      }
      const { result, passing } = replaySealFile(process.cwd(), seal);
      if (values.pretty) console.log(formatPrettyVerification(result, useColor));
      else printJson(result);
      return passing ? 0 : 1;
    }
    if (!bundle || !manifest) {
      throw new EvidenceInputError('replay requires --bundle <file> --manifest <file> OR --seal <file.svg>');
    }
    const { result, passing } = replayFiles(process.cwd(), bundle, manifest);
    if (values.pretty) console.log(formatPrettyVerification(result, useColor));
    else printJson(result);
    return passing ? 0 : 1;
  }

  const root = repositoryRoot(process.cwd());

  if (action === 'init') {
    if (!values.spec) throw new EvidenceInputError('init requires --spec <name>');
    const scope = values.scope !== undefined ? splitCsv(values.scope, '--scope') : ['src/', 'test/', 'package.json'];
    const result = initSpecPolicy(root, {
      spec: values.spec,
      cmd: values.cmd ?? 'npm test',
      scope,
      baseRef: values.base ?? 'HEAD',
      force: Boolean(values.force),
    });
    printJson(result);
    return 0;
  }

  if (action === 'amend') {
    if (!values.task || !values.path || !values.by || !values.reason) {
      throw new EvidenceInputError('amend requires --task, --path, --by, and --reason');
    }
    const result = amendTaskScope(root, {
      taskId: values.task,
      paths: splitCsv(values.path, '--path'),
      approvedBy: values.by,
      reason: values.reason,
    });
    printJson(result);
    return 0;
  }

  if (action === 'handoff') {
    const { from, to } = values;
    if (!from || !to || !taskIdPattern.test(from) || !taskIdPattern.test(to) || from === to) {
      throw new EvidenceInputError('handoff requires two distinct task IDs, such as --from T-01 --to T-02');
    }
    const outcome = buildHandoff(root, from, to);
    printJson(outcome.payload);
    return outcome.allowed ? 0 : 1;
  }

  const taskId = values.task;
  if (!taskId || !taskIdPattern.test(taskId)) throw new EvidenceInputError('--task must identify a task such as T-01');
  if (action === 'run' && !values.cmd) throw new EvidenceInputError('run requires --cmd with the exact declared command');

  if (action === 'run') {
    const binding = readTaskBinding(root, taskId);
    const check = binding.required_checks.find((required) => required.command === values.cmd);
    if (!check) throw new EvidenceInputError('--cmd must exactly match a required check in the task policy');
    return recordCheck(root, binding, check);
  }
  if (action === 'snapshot') {
    const exported = snapshotTask(root, taskId);
    printJson({ task_id: exported.task_id, current_state_manifest: exported.current_state_manifest });
    return 0;
  }
  if (action === 'seal') {
    const sealed = exportSealForTask(root, taskId, process.cwd(), values.out);
    printJson(sealed);
    return 0;
  }
  const { result } = verifyTask(root, taskId);
  if (values.pretty) console.log(formatPrettyVerification(result, useColor));
  else printJson(result);
  return isPassingVerdict(result.verdict) ? 0 : 1;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  const argv = process.argv.slice(2);
  const sub = argv[0];
  const wantsPretty = (sub === 'verify' || sub === 'replay') && argv.includes('--pretty');
  const useColor = Boolean(process.stdout.isTTY && !process.env.NO_COLOR);
  if (wantsPretty) console.log(formatPrettyError(errorMessage(error), useColor));
  else printJson({ verdict: 'INVALID_INPUT', error: errorMessage(error) });
  process.exitCode = 2;
}
