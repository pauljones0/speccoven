import { join, resolve } from 'node:path';
import { EvidenceInputError, outputDirectory, parseManifest, taskIdPattern, taskPolicyPath } from '../core/evidence.js';
import type { TaskBinding } from '../core/evidence.js';
import { extractProofFromSvg, renderForensicSealSvg } from '../core/seal.js';
import { evaluateHandoffGate, isPassingVerdict, verifyEvidence } from '../core/verify.js';
import type { HandoffDecision, Verdict, VerificationResult } from '../core/verify.js';
import { assertNoActiveRun, manifestPath, readReceipt, receiptPath, writeManifest, writeSealSvg } from './receipts.js';
import { captureManifest, readJson, readOptionalFile, readStandaloneFile, readTaskBinding, readTaskBindings } from './repository.js';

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

export type HandoffOutcome = HandoffDecision;

export function buildHandoff(root: string, from: string, to: string): HandoffOutcome {
  if (!taskIdPattern.test(from) || !taskIdPattern.test(to) || from === to) {
    throw new EvidenceInputError('handoff requires two distinct task IDs, such as T-01 and T-02');
  }
  const { result, commit } = verifyTask(root, from);
  if (result.verdict !== 'VALID') {
    return { allowed: false, payload: result };
  }
  const target = readTaskBinding(root, to);
  return evaluateHandoffGate(from, to, target.tasks_file, commit, receiptPath(from), result);
}

export function replayFiles(cwd: string, bundleFile: string, manifestFile: string): {
  result: VerificationResult;
  passing: boolean;
} {
  const bundleObserved = readStandaloneFile(resolve(cwd, bundleFile));
  if (!bundleObserved) throw new EvidenceInputError(`Evidence bundle ${JSON.stringify(bundleFile)} is missing`);
  const manifestObserved = readStandaloneFile(resolve(cwd, manifestFile));
  if (!manifestObserved) throw new EvidenceInputError(`Current-state manifest ${JSON.stringify(manifestFile)} is missing`);
  const bundle = readJson(bundleObserved.bytes, bundleFile);
  const manifest = readJson(manifestObserved.bytes, manifestFile);
  const result = verifyEvidence(bundle, manifest);
  return { result, passing: isPassingVerdict(result.verdict) };
}

export function replaySealFile(cwd: string, sealFile: string): {
  result: VerificationResult;
  passing: boolean;
} {
  const observed = readStandaloneFile(resolve(cwd, sealFile));
  if (!observed) throw new EvidenceInputError(`Forensic seal ${JSON.stringify(sealFile)} is missing`);
  const { bundle, manifest } = extractProofFromSvg(observed.bytes.toString('utf8'));
  const result = verifyEvidence(bundle, manifest);
  return { result, passing: isPassingVerdict(result.verdict) };
}

export function exportSealForTask(
  root: string,
  taskId: string,
  cwd?: string,
  outFile?: string,
): { task_id: string; verdict: Verdict; seal_path: string } {
  if (!taskIdPattern.test(taskId)) throw new EvidenceInputError('task_id must identify a task such as T-01');
  assertNoActiveRun(root, taskId);
  const receipt = readReceipt(root, taskId);
  if (receipt === undefined) {
    throw new EvidenceInputError(`Evidence bundle ${receiptPath(taskId)} is missing; run a check before sealing`);
  }
  const manifest = captureManifest(root, taskId);
  const result = verifyEvidence(receipt, manifest);
  assertNoActiveRun(root, taskId);
  const svg = renderForensicSealSvg(receipt, manifest, result);
  const resolvedOut = outFile ? resolve(cwd ?? root, outFile) : undefined;
  const saved = writeSealSvg(root, taskId, svg, resolvedOut);
  return {
    task_id: taskId,
    verdict: result.verdict,
    seal_path: outFile ?? saved,
  };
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
