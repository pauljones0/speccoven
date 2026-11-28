import {
  assertCompatibleTask,
  compareText,
  effectiveScope,
  isInScope,
  parseEvidenceBundle,
  parseManifest,
} from './evidence.js';
import type { CheckRun, FileHash, Observation, RequiredCheck } from './evidence.js';

type FileState = Omit<FileHash, 'path'>;

export interface StateDrift {
  commit_drift: { recorded: string; current: string } | null;
  file_drift: { path: string; recorded: FileState | null; current: FileState | null }[];
}

type CheckResult = RequiredCheck & (
  | { status: 'NO_RUN' }
  | { status: 'FAILED'; exit_code: number | null; signal: string | null; execution_error: string | null }
  | { status: 'UNSTABLE'; capture_error: string | null; during_check_drift: StateDrift | null }
  | { status: 'STALE'; exit_code: 0 } & StateDrift
  | { status: 'PASS'; exit_code: 0 }
);

export type Verdict = 'VALID' | 'STALE_EVIDENCE' | 'MISSING_EVIDENCE' | 'UNSCOPED_EDIT' | 'VERIFICATION_ONLY_PASS';

export interface VerificationResult {
  task_id: string;
  task_type: 'code' | 'verification';
  task_checked: boolean;
  verdict: Verdict;
  checks: CheckResult[];
  changed_paths: string[];
  unscoped_paths: string[];
}

function fileState(file: FileHash | undefined): FileState | null {
  if (!file) return null;
  const { path, ...state } = file;
  return state;
}

export function compareObservations(recorded: Observation, current: Observation): StateDrift {
  const oldFiles = new Map(recorded.working_tree_file_hashes.map((file) => [file.path, file]));
  const newFiles = new Map(current.working_tree_file_hashes.map((file) => [file.path, file]));
  const paths = [...new Set([...oldFiles.keys(), ...newFiles.keys()])].sort(compareText);
  const fileDrift: StateDrift['file_drift'] = [];
  for (const path of paths) {
    const before = oldFiles.get(path);
    const after = newFiles.get(path);
    const beforeDigest = before?.comparison_sha256 ?? before?.sha256;
    const afterDigest = after?.comparison_sha256 ?? after?.sha256;
    if (beforeDigest !== afterDigest || before?.mode !== after?.mode) {
      fileDrift.push({ path, recorded: fileState(before), current: fileState(after) });
    }
  }
  return {
    commit_drift: recorded.commit_sha === current.commit_sha ? null : { recorded: recorded.commit_sha, current: current.commit_sha },
    file_drift: fileDrift,
  };
}

export function hasDrift(drift: StateDrift): boolean {
  return drift.commit_drift !== null || drift.file_drift.length > 0;
}

function evaluateCheck(check: RequiredCheck, run: CheckRun | undefined, current: Observation): CheckResult {
  if (!run) return { ...check, status: 'NO_RUN' };
  if (run.exit_code !== 0 || run.signal || run.execution_error) {
    return { ...check, status: 'FAILED', exit_code: run.exit_code, signal: run.signal, execution_error: run.execution_error };
  }
  const during = run.after === null ? null : compareObservations(run, run.after);
  if (run.capture_error !== null || during === null || hasDrift(during)) {
    return { ...check, status: 'UNSTABLE', capture_error: run.capture_error, during_check_drift: during };
  }
  const drift = compareObservations(run, current);
  if (hasDrift(drift)) return { ...check, status: 'STALE', exit_code: 0, ...drift };
  return { ...check, status: 'PASS', exit_code: 0 };
}

export function verifyEvidence(evidence: unknown, manifest: unknown): VerificationResult {
  const current = parseManifest(manifest);
  const bundle = evidence === undefined ? undefined : parseEvidenceBundle(evidence);
  if (bundle) assertCompatibleTask(bundle, current);
  const latest = new Map<string, CheckRun>();
  for (const run of bundle?.check_runs ?? []) latest.set(run.check_id, run);
  const checks = current.required_checks.map((check) => evaluateCheck(check, latest.get(check.check_id), current));
  const scope = effectiveScope(current);
  const unscoped = current.changed_paths.filter((path) => !isInScope(path, scope));

  let verdict: Verdict = 'VALID';
  if (unscoped.length > 0) verdict = 'UNSCOPED_EDIT';
  else if (checks.some((check) => check.status === 'NO_RUN' || check.status === 'FAILED' || check.status === 'UNSTABLE')) verdict = 'MISSING_EVIDENCE';
  else if (checks.some((check) => check.status === 'STALE')) verdict = 'STALE_EVIDENCE';
  else if (current.task_type === 'verification' && current.changed_paths.length === 0) verdict = 'VERIFICATION_ONLY_PASS';

  return {
    task_id: current.task_id,
    task_type: current.task_type,
    task_checked: current.task_checked,
    verdict,
    checks,
    changed_paths: current.changed_paths,
    unscoped_paths: unscoped,
  };
}

export function isPassingVerdict(verdict: Verdict): boolean {
  return verdict === 'VALID' || verdict === 'VERIFICATION_ONLY_PASS';
}
