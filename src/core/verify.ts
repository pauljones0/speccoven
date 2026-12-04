import {
  assertCompatibleTask,
  compareText,
  effectiveScope,
  isInScope,
  maskCheckboxes,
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

export interface CompletionGateDecision {
  allowed: boolean;
  reason: string;
  checkboxChanged: boolean;
  textMutated: boolean;
}

function collectCheckboxStates(markdown: string): { masked: string; checked: Set<string>; present: Set<string> } {
  const seen = new Set<string>();
  const checked = new Set<string>();
  const masked = maskCheckboxes(markdown, (id, isChecked) => {
    if (seen.has(id)) throw new Error(`Duplicate numbered checkbox for ${id}`);
    seen.add(id);
    if (isChecked) checked.add(id);
  });
  return { masked, checked, present: seen };
}

export function describeFailedVerification(verification: VerificationResult): string {
  if (verification.verdict === 'UNSCOPED_EDIT') {
    const sample = verification.unscoped_paths.slice(0, 2).join(', ');
    const more = verification.unscoped_paths.length > 2 ? ` (+${verification.unscoped_paths.length - 2} more)` : '';
    return sample ? `UNSCOPED_EDIT (${sample}${more})` : 'UNSCOPED_EDIT';
  }
  if (verification.verdict === 'STALE_EVIDENCE') {
    const stale = verification.checks.find((c) => c.status === 'STALE');
    if (stale && stale.status === 'STALE') {
      const files = stale.file_drift.map((d) => d.path);
      if (files.length) return `STALE_EVIDENCE (${files.join(', ')})`;
      if (stale.commit_drift) {
        return `STALE_EVIDENCE (HEAD ${stale.commit_drift.recorded.slice(0, 7)} -> ${stale.commit_drift.current.slice(0, 7)})`;
      }
    }
    return 'STALE_EVIDENCE';
  }
  if (verification.verdict === 'MISSING_EVIDENCE') {
    const failed = verification.checks.find((c) => c.status !== 'PASS');
    if (failed?.status === 'FAILED') {
      return `MISSING_EVIDENCE (check ${failed.check_id} exited ${failed.exit_code ?? failed.signal ?? 'err'})`;
    }
    if (failed?.status === 'UNSTABLE') return `MISSING_EVIDENCE (unstable ${failed.check_id})`;
    return 'MISSING_EVIDENCE (no passing check run)';
  }
  return verification.verdict;
}

/**
 * Evaluate whether a proposed tasks.md edit may transition taskId to checked ([x]),
 * rejecting substantive text edits and non-passing verification verdicts fail-closed.
 */
export function evaluateCompletionGate(
  markdownBefore: string,
  markdownAfter: string,
  taskId: string,
  verification: VerificationResult,
): CompletionGateDecision {
  const before = collectCheckboxStates(markdownBefore);
  const after = collectCheckboxStates(markdownAfter);
  if (!after.present.has(taskId)) {
    return {
      allowed: false,
      reason: `Task checkbox for ${taskId} is missing in proposed edit`,
      checkboxChanged: false,
      textMutated: before.masked !== after.masked,
    };
  }
  const checkboxChanged = !before.checked.has(taskId) && after.checked.has(taskId);
  const textMutated = before.masked !== after.masked;
  if (!checkboxChanged) {
    return {
      allowed: true,
      reason: before.checked.has(taskId) ? `${taskId} is already checked` : 'No completion transition',
      checkboxChanged: false,
      textMutated,
    };
  }
  if (textMutated) {
    return {
      allowed: false,
      reason: 'Save task text changes and rerun checks before marking a task complete',
      checkboxChanged: true,
      textMutated: true,
    };
  }
  if (!isPassingVerdict(verification.verdict)) {
    return {
      allowed: false,
      reason: describeFailedVerification(verification),
      checkboxChanged: true,
      textMutated: false,
    };
  }
  return {
    allowed: true,
    reason: `Allowed: ${verification.verdict}`,
    checkboxChanged: true,
    textMutated: false,
  };
}

export type HandoffDecision =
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

/**
 * Permit downstream task handoff strictly when source verification is VALID (not VERIFICATION_ONLY_PASS).
 */
export function evaluateHandoffGate(
  fromTaskId: string,
  toTaskId: string,
  targetTasksFile: string,
  sourceCommitSha: string,
  evidenceBundlePath: string,
  verification: VerificationResult,
): HandoffDecision {
  if (verification.verdict !== 'VALID') {
    return { allowed: false, payload: verification };
  }
  return {
    allowed: true,
    payload: {
      verdict: 'VALID',
      handoff: {
        from_task_id: fromTaskId,
        to_task_id: toTaskId,
        source_commit_sha: sourceCommitSha,
        evidence_bundle: evidenceBundlePath,
        target_tasks_file: targetTasksFile,
      },
    },
  };
}

export interface ShellGuardDecision {
  allowed: boolean;
  exit_code: number;
  message: string;
}

export interface ShellGuardOptions {
  cwdInsideManagedDir?: boolean;
}

function normalizeShellCommand(raw: string): string {
  return raw
    .replace(/\\\r?\n/g, '')
    .replace(/\\(.)/g, '$1')
    .replace(/['"]/g, '')
    .replace(/\/{2,}/g, '/')
    .replace(/\/\.\//g, '/');
}

/**
 * Pure shell tampering guard shared between Kiro PreToolUse hooks and the browser Specimen Lab.
 */
export function evaluateShellGuard(
  rawCommand: string,
  extraManagedTaskPaths: readonly string[] = [],
  options: ShellGuardOptions = {},
): ShellGuardDecision {
  const cmd = rawCommand.trim();
  if (!cmd) return { allowed: true, exit_code: 0, message: '' };

  const normCmd = normalizeShellCommand(cmd);
  const managedPaths = extraManagedTaskPaths
    .flatMap((file) => [file, normalizeShellCommand(file)])
    .filter(Boolean);

  const hasTarget = (pattern: RegExp) => pattern.test(cmd) || pattern.test(normCmd);

  const targetsExplicitManagedPath =
    managedPaths.some((file) => cmd.includes(file) || normCmd.includes(file))
    || hasTarget(/(?:^|[\s"'=/;|&(])(?:\.\/)?\.kiro\/specs\/[^\s;|&<>]+\/(?:tasks[^\s/;|&<>]*|task[^\s/;|&<>]*\.md|task-policy[^\s/;|&<>]*)/)
    || hasTarget(/(?:^|[\s"'=/;|&(])(?:\.\/)?\.kiro\/hooks(?:\/|\b|\*|\?)/);

  const targetsControlParentDir =
    hasTarget(/(?:^|[\s"'=/;|&(])(?:\.\/)?\.kiro(?:\/specs)?(?=$|[\s"'/;)|&<>])/)
    || hasTarget(/(?:^|[\s"'=/;|&(])(?:\.\/)?\.speccoven(?:\/out)?(?=$|[\s"'/;)|&<>])/);

  const inControlCwd =
    Boolean(options.cwdInsideManagedDir)
    || hasTarget(/\b(?:cd|pushd)\s+[^\s;|&]*\.(?:kiro|speccoven)\b/);

  const targetsRelativeInControlDir =
    inControlCwd
    && hasTarget(/(?:^|[\s"'=/;|&(])(?:tasks[^\s/;|&<>]*|task[^\s/;|&<>]*\.md|task-policy[^\s/;|&<>]*|hooks?|evidence-bundle[^\s/;|&<>]*|current-state-manifest[^\s/;|&<>]*|\.\.?|\*)(?=$|[\s"'/;)|&<>])/);

  const targetsEvidence =
    cmd.includes('.speccoven/out/')
    || normCmd.includes('.speccoven/out')
    || hasTarget(/(?:^|[\s"'=/;|&(])(?:\.\/)?\.speccoven\/out\b/)
    || hasTarget(/\bevidence-bundle(?:\.json|[*?])/)
    || hasTarget(/\bcurrent-state-manifest(?:\.json|[*?])/)
    || hasTarget(/\btask-policy(?:\.json|[*?])/);

  if (!targetsExplicitManagedPath && !targetsControlParentDir && !targetsRelativeInControlDir && !targetsEvidence) {
    return { allowed: true, exit_code: 0, message: '' };
  }

  const stripSafeRedirects = (value: string) => value
    .replace(/(?:^|\s)(?:[12]>&[12]|[12]>\/dev\/null)(?=\s|$|[;|&])/g, '');

  const rawSafe = stripSafeRedirects(cmd);
  const normSafe = stripSafeRedirects(normCmd);
  const mutatingVerbPattern =
    /\b(sed|gsed|perl|awk|gawk|mawk|tee|mv|cp|rm|truncate|chmod|chown|dd|patch|python3?|ruby|ed|ex|touch|mkdir|ln|install|rsync|sponge)\b|\bnode\b(?:\s+(?:--[a-zA-Z0-9-]+(?:=\S+|\s+[^\s-][^\s;|&]*)?|-[a-zA-Z0-9]+(?:\s+[^\s-][^\s;|&]*)?))*\s+(?:-[a-zA-Z]*[ep]\b|--eval(?:=|\s|$)|--print(?:=|\s|$))/;
  const mutatingVerb = mutatingVerbPattern.test(rawSafe) || mutatingVerbPattern.test(normSafe);
  const redirection = /(?<![<-])>>?/.test(rawSafe) || /(?<![<-])>>?/.test(normSafe);
  const inlineWritePattern =
    /\b(?:git\b(?:\s+(?:--[a-zA-Z0-9-]+(?:=\S+|\s+[^\s-][^\s;|&]*)?|-[cC]\s+\S+))*\s+(?:checkout(?:-index)?|restore|reset|clean|apply)\b|printf\b|echo\b)/;
  const isInlineWrite = inlineWritePattern.test(rawSafe) || inlineWritePattern.test(normSafe);

  if (mutatingVerb || redirection || isInlineWrite) {
    return {
      allowed: false,
      exit_code: 2,
      message:
        'SpecCoven blocked shell tampering against managed task, policy, hook, or evidence files. Use Kiro Edit on tasks.md after running speccoven run/verify.',
    };
  }
  return { allowed: true, exit_code: 0, message: '' };
}
