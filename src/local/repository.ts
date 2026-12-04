import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import {
  compareText,
  effectiveScope,
  isGeneratedOutput,
  isInScope,
  maskCheckboxes,
  parsePolicyDocument,
  policyFilename,
  specNamePattern,
  specsDirectory,
  taskPolicyPath,
  validateRepoPath,
  EvidenceInputError,
} from '../core/evidence.js';
export { maskCheckboxes };
import type { CurrentManifest, FileHash, Observation, TaskBinding } from '../core/evidence.js';

const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function git(cwd: string, ...args: string[]): Buffer {
  const result = spawnSync('git', [
    '--no-optional-locks', '--no-replace-objects',
    '-c', 'core.fsmonitor=false', '-c', 'core.untrackedCache=false', '-c', 'core.fileMode=true',
    ...args,
  ], { cwd, maxBuffer: 16 * 1024 * 1024, env: { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_LITERAL_PATHSPECS: '1' } });
  if (result.error || result.status !== 0) {
    throw new EvidenceInputError(`git ${args[0]} failed: ${result.error?.message ?? result.stderr.toString().trim()}`);
  }
  return result.stdout;
}

function decode(bytes: Buffer, label: string): string {
  try {
    return utf8.decode(bytes);
  } catch {
    throw new EvidenceInputError(`${label} must be valid UTF-8`);
  }
}

function gitRecords(cwd: string, ...args: string[]): string[] {
  const entries = decode(git(cwd, ...args), `git ${args[0]} output`).split('\0');
  if (entries.pop() !== '') throw new EvidenceInputError(`git ${args[0]} did not terminate its records`);
  return entries;
}

export function repositoryRoot(cwd: string): string {
  const root = decode(git(cwd, 'rev-parse', '--show-toplevel'), 'repository root').replace(/\n$/, '');
  return realpathSync(root);
}

export function resolveCommit(root: string, ref: string): string {
  return git(root, 'rev-parse', '--verify', `${ref}^{commit}`).toString('ascii').trim();
}

export function requirePlainPath(path: string): void {
  if (realpathSync(path) !== path) {
    throw new EvidenceInputError(`Symbolic links are unsupported for ${JSON.stringify(path)}`);
  }
}

export function readOptionalFile(path: string): { bytes: Buffer; mode: '100644' | '100755' } | undefined {
  const stats = lstatSync(path, { throwIfNoEntry: false });
  if (!stats) return undefined;
  if (!stats.isFile()) throw new EvidenceInputError(`Expected a regular file at ${JSON.stringify(path)}`);
  requirePlainPath(path);
  return { bytes: readFileSync(path), mode: stats.mode & 0o100 ? '100755' : '100644' };
}

/**
 * Read a standalone file outside repository-root confinement (e.g. `speccoven replay`),
 * rejecting symlinks at the target file while permitting symlinked parent directories such as `/tmp`.
 */
export function readStandaloneFile(filePath: string): { bytes: Buffer; mode: '100644' | '100755' } | undefined {
  const resolved = resolve(filePath);
  const stats = lstatSync(resolved, { throwIfNoEntry: false });
  if (!stats) return undefined;
  if (stats.isSymbolicLink()) throw new EvidenceInputError(`Symbolic links are unsupported for ${JSON.stringify(filePath)}`);
  if (!stats.isFile()) throw new EvidenceInputError(`Expected a regular file at ${JSON.stringify(filePath)}`);
  const realParent = realpathSync(dirname(resolved));
  const canonicalTarget = join(realParent, basename(resolved));
  if (realpathSync(resolved) !== canonicalTarget) {
    throw new EvidenceInputError(`Symbolic links are unsupported for ${JSON.stringify(filePath)}`);
  }
  return { bytes: readFileSync(canonicalTarget), mode: stats.mode & 0o100 ? '100755' : '100644' };
}

export function readJson(bytes: Buffer, label: string): unknown {
  const source = decode(bytes, label);
  try {
    return JSON.parse(source) as unknown;
  } catch {
    throw new EvidenceInputError(`${label} contains malformed JSON`);
  }
}

export function readTaskBindings(root: string): TaskBinding[] {
  const directory = join(root, specsDirectory);
  if (!lstatSync(directory, { throwIfNoEntry: false })) return [];
  requirePlainPath(directory);
  const specs = readdirSync(directory, { withFileTypes: true }).sort((left, right) => compareText(left.name, right.name));
  const bindings = new Map<string, TaskBinding>();
  for (const spec of specs) {
    if (!spec.isDirectory() || !specNamePattern.test(spec.name)) continue;
    const tasksFile = `${specsDirectory}/${spec.name}/tasks.md`;
    const path = taskPolicyPath(tasksFile);
    const file = readOptionalFile(join(root, path));
    if (!file) continue;
    for (const policy of parsePolicyDocument(readJson(file.bytes, path), path)) {
      if (bindings.has(policy.task_id)) throw new EvidenceInputError(`Task ${policy.task_id} appears in more than one spec policy`);
      bindings.set(policy.task_id, { schema_version: 1, tasks_file: tasksFile, ...policy });
    }
  }
  return [...bindings.values()].sort((left, right) => compareText(left.task_id, right.task_id));
}

export function readTaskBinding(root: string, taskId: string): TaskBinding {
  const binding = readTaskBindings(root).find((entry) => entry.task_id === taskId);
  if (!binding) throw new EvidenceInputError(`Task ${taskId} is not declared in ${specsDirectory}/<spec>/${policyFilename}`);
  return binding;
}

function sha256(bytes: Buffer | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function taskFileState(root: string, binding: TaskBinding): { file: FileHash; checked: boolean } {
  const path = binding.tasks_file;
  const observed = readOptionalFile(join(root, path));
  if (!observed) throw new EvidenceInputError(`Task list ${path} is missing`);
  let checked: boolean | undefined;
  const masked = maskCheckboxes(decode(observed.bytes, path), (taskId, isChecked) => {
    if (taskId !== binding.task_id) return;
    if (checked !== undefined) throw new EvidenceInputError(`Duplicate checkbox for ${taskId} in ${path}`);
    checked = isChecked;
  });
  if (checked === undefined) throw new EvidenceInputError(`No numbered checkbox for ${binding.task_id} in ${path}`);
  const file = { path, mode: observed.mode, sha256: sha256(observed.bytes), comparison_sha256: sha256(masked) };
  return { file, checked };
}

function taskFileChangesAreCheckboxOnly(root: string, file: FileHash, base: string, head: string): boolean {
  const treeEntry = (commit: string) => gitRecords(root, 'ls-tree', '-z', commit, '--', file.path)[0];
  const entries = [treeEntry(base), gitRecords(root, 'ls-files', '--stage', '-z', '--', file.path)[0]];
  if (head !== base) entries.push(treeEntry(head));
  const uniqueBlobs = new Set<string>();
  for (const entry of entries) {
    const match = /^([0-7]{6}) (?:blob )?([0-9a-f]+)(?: 0)?\t/.exec(entry ?? '');
    if (!match || match[1] !== file.mode) return false;
    uniqueBlobs.add(match[2]);
  }
  for (const blob of uniqueBlobs) {
    const markdown = decode(git(root, 'cat-file', 'blob', blob), file.path);
    if (sha256(maskCheckboxes(markdown)) !== file.comparison_sha256) return false;
  }
  return true;
}

function changedPaths(root: string, base: string, head: string): { paths: Set<string>; stagedAndDirty: Set<string> } {
  const paths = new Set<string>();
  const stagedAndDirty = new Set<string>();
  if (base !== head) {
    const committed = gitRecords(root, 'diff', '--name-only', '-z', '--no-renames', '--no-ext-diff', '--no-textconv',
      '--ignore-submodules=none', base, head, '--');
    for (const path of committed) paths.add(validateRepoPath(path, 'committed path'));
  }
  const status = gitRecords(root, 'status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignore-submodules=none', '--no-renames');
  for (const entry of status) {
    const kind = entry.slice(0, 2);
    if (kind.includes('U') || kind === 'AA' || kind === 'DD') throw new EvidenceInputError('Resolve Git index conflicts before capture');
    const path = validateRepoPath(entry.slice(3), 'changed path');
    if (kind !== '??' || !isGeneratedOutput(path)) paths.add(path);
    const indexStatus = kind[0];
    const worktreeStatus = kind[1];
    if (indexStatus !== ' ' && indexStatus !== '?' && worktreeStatus !== ' ' && worktreeStatus !== '?') {
      stagedAndDirty.add(path);
    }
  }
  return { paths, stagedAndDirty };
}

function assertStagedMatchesWorktree(root: string, relPath: string): void {
  const stageEntry = gitRecords(root, 'ls-files', '--stage', '-z', '--', relPath)[0];
  const match = /^([0-7]{6}) ([0-9a-f]+) \d+\t/.exec(stageEntry ?? '');
  if (!match) return;
  const indexMode = match[1] === '100755' ? '100755' : '100644';
  const indexBytes = git(root, 'cat-file', 'blob', match[2]);
  const worktreeFile = readOptionalFile(join(root, relPath));
  if (!worktreeFile || worktreeFile.mode !== indexMode || sha256(worktreeFile.bytes) !== sha256(indexBytes)) {
    throw new EvidenceInputError(
      `Staged index bytes differ from working tree for ${relPath}; stage or restore before verifying`,
    );
  }
}

export function takeObservation(root: string, binding: TaskBinding): Observation {
  const head = resolveCommit(root, 'HEAD');
  const base = binding.git_base_commit;
  if (head !== base && resolveCommit(root, base) !== base) throw new EvidenceInputError('git_base_commit must name a commit');
  const { paths: changed, stagedAndDirty } = changedPaths(root, base, head);
  changed.delete(taskPolicyPath(binding.tasks_file));
  const tasks = taskFileState(root, binding);
  if (changed.has(tasks.file.path) && taskFileChangesAreCheckboxOnly(root, tasks.file, base, head)) changed.delete(tasks.file.path);

  const candidates = new Set(changed);
  const scope = effectiveScope(binding);
  for (const path of stagedAndDirty) {
    if (path !== tasks.file.path && path !== taskPolicyPath(binding.tasks_file) && isInScope(path, scope)) {
      assertStagedMatchesWorktree(root, path);
    }
  }
  for (const entry of gitRecords(root, 'ls-files', '-v', '-z')) {
    const flag = entry[0];
    const path = validateRepoPath(entry.slice(2), 'tracked path');
    if (flag !== 'H') throw new EvidenceInputError(`Unsupported Git index flag ${flag} on ${JSON.stringify(path)}`);
    if (isGeneratedOutput(path)) throw new EvidenceInputError(`Generated output must be untracked: ${JSON.stringify(path)}`);
    if (path !== taskPolicyPath(binding.tasks_file) && isInScope(path, scope)) candidates.add(path);
  }
  if ([...changed].some(isGeneratedOutput)) throw new EvidenceInputError('Generated output contains a tracked edit');
  candidates.delete(tasks.file.path);
  const files: FileHash[] = [tasks.file];
  for (const path of candidates) {
    const file = readOptionalFile(join(root, path));
    files.push(file ? { path, mode: file.mode, sha256: sha256(file.bytes) } : { path, mode: null, sha256: null });
  }
  if (resolveCommit(root, 'HEAD') !== head) throw new EvidenceInputError('HEAD changed while collecting file hashes. Try again on a stable tree.');
  return {
    commit_sha: head,
    working_tree_file_hashes: files.sort((left, right) => compareText(left.path, right.path)),
    changed_paths: [...changed].sort(compareText),
    task_checked: tasks.checked,
  };
}

export function captureManifest(root: string, taskId: string): CurrentManifest {
  const binding = readTaskBinding(root, taskId);
  return { ...binding, ...takeObservation(root, binding) };
}
