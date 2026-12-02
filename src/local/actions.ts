import { join, resolve } from 'node:path';
import { EvidenceInputError, outputDirectory, parseManifest, taskIdPattern, taskPolicyPath } from '../core/evidence.js';
import type { TaskBinding } from '../core/evidence.js';
import { isPassingVerdict, verifyEvidence } from '../core/verify.js';
import type { VerificationResult } from '../core/verify.js';
import { assertNoActiveRun, manifestPath, readReceipt, receiptPath, writeManifest } from './receipts.js';
import { captureManifest, readJson, readOptionalFile, readTaskBinding, readTaskBindings } from './repository.js';

export function verifyTask(root: string, taskId: string): { result: VerificationResult; commit: string } {
  if (!taskIdPattern.test(taskId)) throw new EvidenceInputError('task_id must identify a task such as T-01');
  assertNoActiveRun(root, taskId);
  const manifest = captureManifest(root, taskId);
  const result = verifyEvidence(readReceipt(root, taskId), manifest);
  assertNoActiveRun(root, taskId);
  return { result, commit: manifest.commit_sha };
}

export function snapshotTask(root: string, taskId: string): {
  task_id: string;
  current_state_manifest: string;
  commit_sha: string;
  changed_paths: string[];
} {
  if (!taskIdPattern.test(taskId)) throw new EvidenceInputError('task_id must identify a task such as T-01');
  assertNoActiveRun(root, taskId);
  const manifest = parseManifest(captureManifest(root, taskId));
  assertNoActiveRun(root, taskId);
  writeManifest(root, manifest);
  return {
    task_id: taskId,
    current_state_manifest: manifestPath(taskId),
    commit_sha: manifest.commit_sha,
    changed_paths: manifest.changed_paths,
  };
}

export type HandoffOutcome =
  | {
    allowed: true;
    payload: {
      verdict: 'VALID';
      handoff: {
        from_task_id: string;
        to_task_id: string;
        source_commit_sha: string;
        evidence_bundle: string;
        target_tasks_file: string;
      };
    };
  }
  | {
    allowed: false;
    payload: VerificationResult;
  };

export function buildHandoff(root: string, from: string, to: string): HandoffOutcome {
  if (!taskIdPattern.test(from) || !taskIdPattern.test(to) || from === to) {
    throw new EvidenceInputError('handoff requires two distinct task IDs, such as T-01 and T-02');
  }
  const { result, commit } = verifyTask(root, from);
  if (result.verdict !== 'VALID') {
    return { allowed: false, payload: result };
  }
  const target = readTaskBinding(root, to);
  return {
    allowed: true,
    payload: {
      verdict: 'VALID',
      handoff: {
        from_task_id: from,
        to_task_id: to,
        source_commit_sha: commit,
        evidence_bundle: receiptPath(from),
        target_tasks_file: target.tasks_file,
      },
    },
  };
}

export function replayFiles(cwd: string, bundleFile: string, manifestFile: string): {
  result: VerificationResult;
  passing: boolean;
} {
  const bundleObserved = readOptionalFile(resolve(cwd, bundleFile));
  if (!bundleObserved) throw new EvidenceInputError(`Evidence bundle ${JSON.stringify(bundleFile)} is missing`);
  const manifestObserved = readOptionalFile(resolve(cwd, manifestFile));
  if (!manifestObserved) throw new EvidenceInputError(`Current-state manifest ${JSON.stringify(manifestFile)} is missing`);
  const bundle = readJson(bundleObserved.bytes, bundleFile);
  const manifest = readJson(manifestObserved.bytes, manifestFile);
  const result = verifyEvidence(bundle, manifest);
  return { result, passing: isPassingVerdict(result.verdict) };
}

export function listDeclaredTasks(root: string): (TaskBinding & { policy_file: string; has_receipt: boolean })[] {
  return readTaskBindings(root).map((binding) => {
    const receipt = readOptionalFile(join(root, receiptPath(binding.task_id)));
    return {
      ...binding,
      policy_file: taskPolicyPath(binding.tasks_file),
      has_receipt: Boolean(receipt),
    };
  });
}

export function readLastSaveReport(root: string): {
  exists: boolean;
  path: string;
  report: unknown;
} {
  const relPath = `${outputDirectory}/last-save-report.json`;
  const observed = readOptionalFile(join(root, relPath));
  if (!observed) return { exists: false, path: relPath, report: null };
  return { exists: true, path: relPath, report: readJson(observed.bytes, relPath) };
}
