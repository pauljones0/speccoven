import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { VerificationResult } from '../core/verify.js';
import { receiptPath, writeSaveReport } from './receipts.js';
import { maskCheckboxes, readOptionalFile, readTaskBindings, repositoryRoot } from './repository.js';

type HookVerdict = VerificationResult | { verdict: 'INVALID_INPUT'; error: string };

type HookEvent = {
  hook_event_name: string;
  tool_name?: string;
  tool_input?: { path?: string; oldStr?: string; newStr?: string; replace_all?: boolean; text?: string };
  file_path?: string;
};

function repositoryPath(root: string, path: string | undefined): string | undefined {
  if (typeof path !== 'string' || !path) throw new Error('Missing Kiro file path');
  const candidate = relative(root, resolve(process.cwd(), path));
  if (!candidate || isAbsolute(candidate) || candidate === '..' || candidate.startsWith(`..${sep}`)) return undefined;
  return candidate.split(sep).join('/');
}

function verify(root: string, taskId: string): { status: number; output: string; result: HookVerdict } {
  const cli = fileURLToPath(new URL('../cli.js', import.meta.url));
  const attempt = spawnSync(process.execPath, [cli, 'verify', '--task', taskId], { cwd: root, encoding: 'utf8' });
  if (attempt.error || attempt.status === null || !attempt.stdout) {
    throw new Error(`Could not run speccoven verify for ${taskId}: ${attempt.error?.message ?? attempt.stderr}`);
  }
  const output = attempt.stdout.trim();
  return { status: attempt.status, output, result: JSON.parse(output) };
}

function proposedMarkdown(event: HookEvent, current: string): string {
  const input = event.tool_input;
  if (event.tool_name === 'str_replace' && typeof input?.oldStr === 'string' && input.oldStr && typeof input.newStr === 'string') {
    const occurrences = current.split(input.oldStr).length - 1;
    if (occurrences === 0 || (occurrences !== 1 && !input.replace_all)) throw new Error('Task edit must match its original text unambiguously');
    const replacement = input.newStr;
    return input.replace_all ? current.replaceAll(input.oldStr, () => replacement) : current.replace(input.oldStr, () => replacement);
  }
  if (event.tool_name === 'fs_write' && typeof input?.text === 'string') return input.text;
  if (event.tool_name === 'fs_append' && typeof input?.text === 'string') return current + input.text;
  throw new Error('Unsupported edit payload for a managed task list. Use Kiro Edit on the numbered checkbox.');
}

function taskList(markdown: string): { masked: string; checked: Set<string> } {
  const seen = new Set<string>();
  const checked = new Set<string>();
  const masked = maskCheckboxes(markdown, (id, isChecked) => {
    if (seen.has(id)) throw new Error(`Duplicate numbered checkbox for ${id}`);
    seen.add(id);
    if (isChecked) checked.add(id);
  });
  return { masked, checked };
}

function gateCompletion(root: string, event: HookEvent): number {
  const path = repositoryPath(root, event.tool_input?.path);
  if (!path?.startsWith('.kiro/specs/') || !path.endsWith('/tasks.md')) return 0;
  const bindings = readTaskBindings(root).filter((entry) => entry.tasks_file === path);
  if (!bindings.length) return 0;
  const current = readOptionalFile(join(root, path))?.bytes.toString('utf8') ?? '';
  const before = taskList(current);
  const after = taskList(proposedMarkdown(event, current));
  const completing = bindings.filter(({ task_id }) => !before.checked.has(task_id) && after.checked.has(task_id));
  if (!completing.length) return 0;
  if (before.masked !== after.masked) throw new Error('Save task text changes and rerun checks before marking a task complete');
  for (const { task_id: id } of completing) {
    const verification = verify(root, id);
    if (verification.status !== 0) {
      console.error(`SpecCoven blocked ${id}: ${verification.output}`);
      return 2;
    }
    console.log(`SpecCoven allowed ${id}: ${verification.result.verdict}`);
  }
  return 0;
}

function reportSavedPath(root: string, event: HookEvent): void {
  const path = repositoryPath(root, event.file_path);
  if (!path) return;
  const diagnostics: { task_id: string; verification: HookVerdict }[] = [];
  for (const { task_id: id } of readTaskBindings(root)) {
    if (!lstatSync(join(root, receiptPath(id)), { throwIfNoEntry: false })) continue;
    const { result, output } = verify(root, id);
    if (result.verdict === 'INVALID_INPUT') {
      console.log(`SpecCoven could not verify ${id} after saving ${path}: ${output}`);
      diagnostics.push({ task_id: id, verification: result });
    } else if (result.unscoped_paths.includes(path) || result.checks.some((check) =>
      check.status === 'STALE' && check.file_drift.some((file) => file.path === path))) {
      console.log(`SpecCoven detected drift or an unscoped edit after saving ${path}: ${output}`);
      diagnostics.push({ task_id: id, verification: result });
    }
  }
  writeSaveReport(root, { file_path: path, diagnostics });
}

try {
  const event = JSON.parse(readFileSync(0, 'utf8')) as HookEvent;
  const root = repositoryRoot(process.cwd());
  if (event.hook_event_name === 'PreToolUse') process.exitCode = gateCompletion(root, event);
  if (event.hook_event_name === 'PostFileSave') reportSavedPath(root, event);
} catch (error) {
  console.error(`SpecCoven hook error: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 2;
}
