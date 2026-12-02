import { randomUUID } from 'node:crypto';
import { renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  compareText,
  EvidenceInputError,
  maskCheckboxes,
  parsePolicyDocument,
  specNamePattern,
  specsDirectory,
  taskIdPattern,
  taskPolicyPath,
  validateRepoPath,
} from '../core/evidence.js';
import type { ScopeAmendment, TaskPolicy } from '../core/evidence.js';
import { assertNoActiveRun } from './receipts.js';
import { readJson, readOptionalFile, readTaskBinding, readTaskBindings, requirePlainPath, resolveCommit } from './repository.js';

function writePolicyFile(root: string, relPath: string, doc: { schema_version: 1; tasks: TaskPolicy[] }): void {
  parsePolicyDocument(doc, relPath);
  const target = join(root, relPath);
  requirePlainPath(dirname(target));
  const temporary = join(dirname(target), `.write-${randomUUID()}.json`);
  try {
    writeFileSync(temporary, `${JSON.stringify(doc, null, 2)}\n`, { flag: 'wx', mode: 0o644 });
    renameSync(temporary, target);
  } finally {
    rmSync(temporary, { force: true });
  }
}

function parseTaskEntries(markdown: string): { task_id: string; task_type: 'code' | 'verification' }[] {
  const seen = new Set<string>();
  const orderedIds: string[] = [];
  maskCheckboxes(markdown, (taskId) => {
    if (seen.has(taskId)) throw new EvidenceInputError(`Duplicate numbered checkbox for ${taskId}`);
    seen.add(taskId);
    orderedIds.push(taskId);
  });
  if (!orderedIds.length) {
    throw new EvidenceInputError('No numbered tasks matching "- [ ] N. T-XX ..." were found in tasks.md');
  }

  const lines = markdown.split(/\r?\n/);
  const taskLinePattern = /^- \[[ xX-]\] [0-9]+(?:\.[0-9]+)*\. (T-[0-9]{2,})(?=[ \t]|$)/;
  const types = new Map<string, 'code' | 'verification'>();
  for (let i = 0; i < lines.length; i += 1) {
    const match = taskLinePattern.exec(lines[i]);
    if (!match) continue;
    const taskId = match[1];
    let taskType: 'code' | 'verification' = 'code';
    for (let j = i + 1; j < lines.length; j += 1) {
      if (!lines[j].trim()) continue;
      if (!/^[ \t]+/.test(lines[j])) break;
      if (lines[j].includes('`task_type: verification`')) {
        taskType = 'verification';
        break;
      }
    }
    types.set(taskId, taskType);
  }

  return orderedIds.map((taskId) => ({ task_id: taskId, task_type: types.get(taskId) ?? 'code' }));
}

export function initSpecPolicy(
  root: string,
  options: { spec: string; cmd: string; scope: string[]; baseRef: string; force: boolean },
): {
  spec: string;
  policy_file: string;
  git_base_commit: string;
  tasks_declared: { task_id: string; task_type: 'code' | 'verification' }[];
} {
  if (!specNamePattern.test(options.spec)) {
    throw new EvidenceInputError('--spec must identify a valid directory under .kiro/specs/');
  }
  const command = options.cmd.trim();
  if (!command) throw new EvidenceInputError('--cmd must be a non-empty command');
  if (!options.scope.length) throw new EvidenceInputError('--scope must include at least one path');
  const validatedScope = [...new Set(options.scope.map((entry, idx) => validateRepoPath(entry, `scope[${idx}]`, true)))]
    .sort(compareText);

  const tasksRel = `${specsDirectory}/${options.spec}/tasks.md`;
  const tasksObserved = readOptionalFile(join(root, tasksRel));
  if (!tasksObserved) throw new EvidenceInputError(`Task list ${tasksRel} is missing`);

  const policyRel = taskPolicyPath(tasksRel);
  if (!options.force && readOptionalFile(join(root, policyRel))) {
    throw new EvidenceInputError(`${policyRel} already exists (pass --force to overwrite)`);
  }

  const parsedTasks = parseTaskEntries(tasksObserved.bytes.toString('utf8'));
  const existingElsewhere = new Map(
    readTaskBindings(root)
      .filter((entry) => entry.tasks_file !== tasksRel)
      .map((entry) => [entry.task_id, entry.tasks_file]),
  );
  for (const { task_id } of parsedTasks) {
    const conflict = existingElsewhere.get(task_id);
    if (conflict) {
      throw new EvidenceInputError(`Task ${task_id} is already declared in ${conflict}`);
    }
  }
  const baseCommit = resolveCommit(root, options.baseRef);
  const tasks: TaskPolicy[] = parsedTasks.map(({ task_id, task_type }) => ({
    task_id,
    task_type,
    git_base_commit: baseCommit,
    declared_scope: validatedScope,
    approved_scope_amendments: [],
    required_checks: [{ check_id: 'test', command }],
  }));

  writePolicyFile(root, policyRel, { schema_version: 1, tasks });
  return {
    spec: options.spec,
    policy_file: policyRel,
    git_base_commit: baseCommit,
    tasks_declared: parsedTasks,
  };
}

export function amendTaskScope(
  root: string,
  options: { taskId: string; paths: string[]; approvedBy: string; reason: string },
): { task_id: string; policy_file: string; amendment: ScopeAmendment } {
  if (!taskIdPattern.test(options.taskId)) {
    throw new EvidenceInputError('--task must identify a task such as T-01');
  }
  const approvedBy = options.approvedBy.trim();
  const reason = options.reason.trim();
  if (!approvedBy) throw new EvidenceInputError('--by must specify who approved the scope amendment');
  if (!reason) throw new EvidenceInputError('--reason must explain why the scope amendment is approved');
  if (!options.paths.length) throw new EvidenceInputError('--path must specify one or more repository-relative paths');
  const validatedPaths = [...new Set(options.paths.map((entry, idx) => validateRepoPath(entry, `path[${idx}]`, true)))]
    .sort(compareText);

  assertNoActiveRun(root, options.taskId);
  const binding = readTaskBinding(root, options.taskId);
  const policyRel = taskPolicyPath(binding.tasks_file);
  const policyObserved = readOptionalFile(join(root, policyRel));
  if (!policyObserved) throw new EvidenceInputError(`Task policy ${policyRel} is missing`);

  const policies = parsePolicyDocument(readJson(policyObserved.bytes, policyRel), policyRel);
  const targetTask = policies.find((entry) => entry.task_id === options.taskId);
  if (!targetTask) throw new EvidenceInputError(`Task ${options.taskId} is not present in ${policyRel}`);

  let maxNum = 0;
  const usedIds = new Set<string>();
  for (const existing of targetTask.approved_scope_amendments) {
    usedIds.add(existing.amendment_id);
    const match = /^A-([0-9]+)$/.exec(existing.amendment_id);
    if (match) maxNum = Math.max(maxNum, Number.parseInt(match[1], 10));
  }
  let nextNum = maxNum + 1;
  let amendmentId = `A-${String(nextNum).padStart(2, '0')}`;
  while (usedIds.has(amendmentId)) {
    nextNum += 1;
    amendmentId = `A-${String(nextNum).padStart(2, '0')}`;
  }

  const amendment: ScopeAmendment = {
    amendment_id: amendmentId,
    paths: validatedPaths,
    approved_by: approvedBy,
    approved_at: new Date().toISOString(),
    reason,
  };
  targetTask.approved_scope_amendments = [...targetTask.approved_scope_amendments, amendment];

  writePolicyFile(root, policyRel, { schema_version: 1, tasks: policies });
  return {
    task_id: options.taskId,
    policy_file: policyRel,
    amendment,
  };
}
