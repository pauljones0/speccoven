export interface RequiredCheck {
  check_id: string;
  command: string;
}

export interface ScopeAmendment {
  amendment_id: string;
  paths: string[];
  approved_by: string;
  approved_at: string;
  reason: string;
}

export interface TaskPolicy {
  task_id: string;
  task_type: 'code' | 'verification';
  git_base_commit: string;
  declared_scope: string[];
  approved_scope_amendments: ScopeAmendment[];
  required_checks: RequiredCheck[];
}

export interface TaskBinding extends TaskPolicy {
  schema_version: 1;
  tasks_file: string;
}

export interface FileHash {
  path: string;
  sha256: string | null;
  mode: '100644' | '100755' | null;
  comparison_sha256?: string;
}

export interface Observation {
  commit_sha: string;
  working_tree_file_hashes: FileHash[];
  changed_paths: string[];
  task_checked: boolean;
}

export type CurrentManifest = TaskBinding & Observation;

export interface CheckRun extends Observation {
  check_id: string;
  command: string;
  started_at: string;
  finished_at: string;
  exit_code: number | null;
  signal: string | null;
  execution_error: string | null;
  approved_scope_amendments: ScopeAmendment[];
  after: Observation | null;
  capture_error: string | null;
}

export interface EvidenceBundle extends TaskBinding {
  check_runs: CheckRun[];
}

export const taskIdPattern = /^T-[0-9]{2,}$/;
export const specsDirectory = '.kiro/specs';
export const specNamePattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
export const outputDirectory = '.speccoven/out';
export const policyFilename = 'task-policy.json';

const identifierPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const gitIdPattern = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const sha256Pattern = /^[0-9a-f]{64}$/;
const timestampPattern = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/;

export class EvidenceInputError extends Error {}

function invalid(field: string, expectation: string): never {
  throw new EvidenceInputError(`${field} ${expectation}`);
}

function object(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    invalid(field, 'must be an object');
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, field: string, pattern?: RegExp): string {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0') || (pattern && !pattern.test(value))) {
    invalid(field, 'has an invalid string value');
  }
  return value;
}

function nullableText(value: unknown, field: string): string | null {
  return value === null ? null : text(value, field);
}

function timestamp(value: unknown, field: string): string {
  const result = text(value, field, timestampPattern);
  if (!Number.isFinite(Date.parse(result))) invalid(field, 'must be a UTC timestamp');
  return result;
}

function array<T>(value: unknown, field: string, parseEntry: (entry: unknown, field: string) => T): T[] {
  if (!Array.isArray(value)) invalid(field, 'must be an array');
  return value.map((entry, index) => parseEntry(entry, `${field}[${index}]`));
}

function assertUnique<T>(items: T[], field: string, key: (item: T) => string): void {
  if (new Set(items.map(key)).size !== items.length) invalid(field, 'contains duplicate entries');
}

export function compareText(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0;
}

export function validateRepoPath(value: unknown, field: string, allowDirectory = false): string {
  const path = text(value, field);
  const bare = allowDirectory && path.endsWith('/') ? path.slice(0, -1) : path;
  if (/^[a-zA-Z]:/.test(bare) || bare.includes('\\') ||
      bare.split('/').some((part) => !part || part === '.' || part === '..' || part.toLowerCase() === '.git')) {
    invalid(field, 'must be a normalized repository-relative path');
  }
  return path;
}

export function taskPolicyPath(tasksFile: string): string {
  return tasksFile.slice(0, -'tasks.md'.length) + policyFilename;
}

export function isGeneratedOutput(path: string): boolean {
  return path === outputDirectory || path.startsWith(`${outputDirectory}/`);
}

export function isInScope(path: string, scope: readonly string[]): boolean {
  return scope.some((entry) => entry.endsWith('/') ? path.startsWith(entry) : path === entry);
}

export function effectiveScope(policy: TaskPolicy): string[] {
  return [...policy.declared_scope, ...policy.approved_scope_amendments.flatMap((approval) => approval.paths)];
}

export function maskCheckboxes(markdown: string, record?: (taskId: string, checked: boolean) => void): string {
  // Use the same recognized entries for task lookup and coverage normalization.
  return markdown.replace(/^(- \[)([ xX-])(\] [0-9]+(?:\.[0-9]+)*\. (T-[0-9]{2,})(?=[ \t\r\n]|$))/gm,
    (_line: string, start: string, state: string, end: string, taskId: string) => {
      record?.(taskId, state === 'x' || state === 'X');
      return `${start} ${end}`;
    });
}

function parsePaths(value: unknown, field: string, allowDirectory = false): string[] {
  const paths = array(value, field, (entry, label) => validateRepoPath(entry, label, allowDirectory));
  assertUnique(paths, field, (path) => path);
  return paths.sort(compareText);
}

function parseAmendments(value: unknown, field: string): ScopeAmendment[] {
  const approvals = array(value, field, (entry, label) => {
    const approval = object(entry, label);
    const paths = parsePaths(approval.paths, `${label}.paths`, true);
    if (!paths.length) invalid(`${label}.paths`, 'must contain an approved path');
    return {
      amendment_id: text(approval.amendment_id, `${label}.amendment_id`, identifierPattern),
      paths,
      approved_by: text(approval.approved_by, `${label}.approved_by`),
      approved_at: timestamp(approval.approved_at, `${label}.approved_at`),
      reason: text(approval.reason, `${label}.reason`),
    };
  });
  assertUnique(approvals, field, (approval) => approval.amendment_id);
  return approvals;
}

export function parseTaskPolicy(value: unknown, field: string): TaskPolicy {
  const policy = object(value, field);
  const taskType = policy.task_type;
  if (taskType !== 'code' && taskType !== 'verification') invalid(`${field}.task_type`, 'must be code or verification');
  const checkField = `${field}.required_checks`;
  const checks = array(policy.required_checks, checkField, (entry, label) => {
    const check = object(entry, label);
    return {
      check_id: text(check.check_id, `${label}.check_id`, identifierPattern),
      command: text(check.command, `${label}.command`),
    };
  });
  if (!checks.length) invalid(checkField, 'must contain at least one check');
  assertUnique(checks, `${checkField} IDs`, (check) => check.check_id);
  assertUnique(checks, `${checkField} commands`, (check) => check.command);
  return {
    task_id: text(policy.task_id, `${field}.task_id`, taskIdPattern),
    task_type: taskType,
    git_base_commit: text(policy.git_base_commit, `${field}.git_base_commit`, gitIdPattern),
    declared_scope: parsePaths(policy.declared_scope, `${field}.declared_scope`, true),
    approved_scope_amendments: parseAmendments(policy.approved_scope_amendments, `${field}.approved_scope_amendments`),
    required_checks: checks.sort((left, right) => compareText(left.check_id, right.check_id)),
  };
}

export function parsePolicyDocument(value: unknown, field: string): TaskPolicy[] {
  const doc = object(value, field);
  if (doc.schema_version !== 1) invalid(`${field}.schema_version`, 'must be 1');
  const policies = array(doc.tasks, `${field}.tasks`, parseTaskPolicy);
  assertUnique(policies, `${field}.tasks IDs`, (policy) => policy.task_id);
  return policies;
}

function parseBinding(value: Record<string, unknown>, field: string): TaskBinding {
  if (value.schema_version !== 1) invalid(`${field}.schema_version`, 'must be 1');
  const tasksFile = text(value.tasks_file, `${field}.tasks_file`, /^\.kiro\/specs\/[a-zA-Z0-9][a-zA-Z0-9._-]*\/tasks\.md$/);
  return { schema_version: 1, tasks_file: tasksFile, ...parseTaskPolicy(value, field) };
}

function parseFileHash(value: unknown, field: string, tasksFile: string): FileHash {
  const entry = object(value, field);
  const path = validateRepoPath(entry.path, `${field}.path`);
  const mode = entry.mode;
  if (mode !== null && mode !== '100644' && mode !== '100755') invalid(`${field}.mode`, 'has an unsupported file mode');
  const sha256 = entry.sha256 === null ? null : text(entry.sha256, `${field}.sha256`, sha256Pattern);
  if ((mode === null) !== (sha256 === null)) invalid(field, 'must have both a mode and a digest, or neither for a missing path');
  if (path === tasksFile) {
    if (sha256 === null) invalid(field, 'must contain the task file');
    return { path, sha256, mode, comparison_sha256: text(entry.comparison_sha256, `${field}.comparison_sha256`, sha256Pattern) };
  }
  if (entry.comparison_sha256 !== undefined) invalid(field, 'allows comparison_sha256 only for the task file');
  return { path, sha256, mode };
}

function parseObservation(value: Record<string, unknown>, field: string, binding: TaskBinding): Observation {
  const filesField = `${field}.working_tree_file_hashes`;
  const files = array(value.working_tree_file_hashes, filesField, (entry, label) => parseFileHash(entry, label, binding.tasks_file));
  assertUnique(files, filesField, (file) => file.path);
  const watched = new Set(files.map((file) => file.path));
  if (!watched.has(binding.tasks_file)) invalid(filesField, 'must include the task file');
  const changed = parsePaths(value.changed_paths, `${field}.changed_paths`);
  if (changed.some((path) => !watched.has(path))) invalid(`${field}.changed_paths`, 'contains a path with no file observation');
  const scope = effectiveScope(binding);
  const changedSet = new Set(changed);
  const metadataPath = taskPolicyPath(binding.tasks_file);
  for (const { path } of files) {
    if (isGeneratedOutput(path) || path === metadataPath ||
        (path !== binding.tasks_file && !changedSet.has(path) && !isInScope(path, scope))) {
      invalid(filesField, `contains an unexpected path ${JSON.stringify(path)}`);
    }
  }
  if (typeof value.task_checked !== 'boolean') invalid(`${field}.task_checked`, 'must be a boolean');
  return {
    commit_sha: text(value.commit_sha, `${field}.commit_sha`, gitIdPattern),
    working_tree_file_hashes: files.sort((left, right) => compareText(left.path, right.path)),
    changed_paths: changed,
    task_checked: value.task_checked,
  };
}

export function isApprovalPrefix(earlier: ScopeAmendment[], later: ScopeAmendment[]): boolean {
  return earlier.every((approval, index) => JSON.stringify(approval) === JSON.stringify(later[index]));
}

export function assertCompatibleTask(recorded: TaskBinding, current: TaskBinding): void {
  const identity = ['task_id', 'task_type', 'git_base_commit', 'tasks_file', 'declared_scope', 'required_checks'] as const;
  for (const field of identity) {
    if (JSON.stringify(recorded[field]) !== JSON.stringify(current[field])) {
      invalid(field, 'differs between the evidence bundle and current task');
    }
  }
  if (!isApprovalPrefix(recorded.approved_scope_amendments, current.approved_scope_amendments)) {
    invalid('approved_scope_amendments', 'must preserve the captured approvals in order');
  }
}

export function parseManifest(value: unknown): CurrentManifest {
  const manifest = object(value, 'manifest');
  const binding = parseBinding(manifest, 'manifest');
  return { ...binding, ...parseObservation(manifest, 'manifest', binding) };
}

export function parseEvidenceBundle(value: unknown): EvidenceBundle {
  const bundle = object(value, 'bundle');
  const binding = parseBinding(bundle, 'bundle');
  const required = new Map(binding.required_checks.map((check) => [check.check_id, check.command]));
  let previousApprovals: ScopeAmendment[] = [];
  const runs = array(bundle.check_runs, 'bundle.check_runs', (entry, field): CheckRun => {
    const run = object(entry, field);
    const checkId = text(run.check_id, `${field}.check_id`, identifierPattern);
    const command = text(run.command, `${field}.command`);
    if (required.get(checkId) !== command) invalid(field, 'does not match a required check ID and command');
    const exitCode = run.exit_code;
    if (exitCode !== null && (typeof exitCode !== 'number' || !Number.isSafeInteger(exitCode))) {
      invalid(`${field}.exit_code`, 'must be an integer or null');
    }
    const approvals = parseAmendments(run.approved_scope_amendments, `${field}.approved_scope_amendments`);
    if (!isApprovalPrefix(previousApprovals, approvals) || !isApprovalPrefix(approvals, binding.approved_scope_amendments)) {
      invalid(`${field}.approved_scope_amendments`, 'must agree with the append-only approval history');
    }
    previousApprovals = approvals;
    const captureError = nullableText(run.capture_error, `${field}.capture_error`);
    const runBinding = { ...binding, approved_scope_amendments: approvals };
    const afterField = `${field}.after`;
    const after = run.after === null ? null : parseObservation(object(run.after, afterField), afterField, runBinding);
    if (after === null && captureError === null) invalid(afterField, 'is required when capture_error is null');
    return {
      ...parseObservation(run, field, runBinding),
      check_id: checkId,
      command,
      started_at: timestamp(run.started_at, `${field}.started_at`),
      finished_at: timestamp(run.finished_at, `${field}.finished_at`),
      exit_code: exitCode,
      signal: nullableText(run.signal, `${field}.signal`),
      execution_error: nullableText(run.execution_error, `${field}.execution_error`),
      approved_scope_amendments: approvals,
      after,
      capture_error: captureError,
    };
  });
  return { ...binding, check_runs: runs };
}
