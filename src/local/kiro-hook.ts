import { lstatSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { EvidenceInputError, maskCheckboxes, outputDirectory } from '../core/evidence.js';
import { evaluateCompletionGate, isPassingVerdict } from '../core/verify.js';
import type { VerificationResult } from '../core/verify.js';
import { verifyTask } from './actions.js';
import { receiptPath, writeSaveReport } from './receipts.js';
import { readOptionalFile, readTaskBindings, repositoryRoot } from './repository.js';

type HookVerdict = VerificationResult | { verdict: 'INVALID_INPUT'; error: string };

type HookEvent = {
  hook_event_name: string;
  tool_name?: string;
  tool_input?: {
    path?: string;
    file_path?: string;
    oldStr?: string;
    old_str?: string;
    newStr?: string;
    new_str?: string;
    replace_all?: boolean;
    text?: string;
    content?: string;
    file_text?: string;
    command?: string;
    cmd?: string;
  };
  file_path?: string;
};

function repositoryPath(root: string, path: string | undefined): string | undefined {
  if (typeof path !== 'string' || !path) throw new Error('Missing Kiro file path');
  const candidate = relative(root, resolve(process.cwd(), path));
  if (!candidate || isAbsolute(candidate) || candidate === '..' || candidate.startsWith(`..${sep}`)) return undefined;
  return candidate.split(sep).join('/');
}

function verify(root: string, taskId: string): { passing: boolean; output: string; result: HookVerdict } {
  try {
    const { result } = verifyTask(root, taskId);
    return {
      passing: isPassingVerdict(result.verdict),
      output: JSON.stringify(result),
      result,
    };
  } catch (error) {
    if (error instanceof EvidenceInputError) {
      const result: HookVerdict = { verdict: 'INVALID_INPUT', error: error.message };
      return { passing: false, output: JSON.stringify(result), result };
    }
    throw error;
  }
}

function proposedMarkdown(event: HookEvent, current: string): string {
  const input = event.tool_input;
  if (event.tool_name === 'str_replace' || event.tool_name === 'edit_file') {
    const oldText = input?.oldStr ?? input?.old_str;
    const newText = input?.newStr ?? input?.new_str;
    if (typeof oldText === 'string' && oldText && typeof newText === 'string') {
      const occurrences = current.split(oldText).length - 1;
      if (occurrences === 0 || (occurrences !== 1 && !input?.replace_all)) {
        throw new Error('Task edit must match its original text unambiguously');
      }
      return input?.replace_all ? current.replaceAll(oldText, () => newText) : current.replace(oldText, () => newText);
    }
  }
  if (event.tool_name === 'fs_write' || event.tool_name === 'write_file') {
    const written = input?.text ?? input?.content ?? input?.file_text;
    if (typeof written === 'string') return written;
  }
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

function gateShellTool(root: string, event: HookEvent): number {
  const rawCmd = event.tool_input?.command ?? event.tool_input?.cmd ?? '';
  const cmd = rawCmd.trim();
  if (!cmd) return 0;

  const managedTasks = readTaskBindings(root).map((b) => b.tasks_file);
  const targetsManagedTask = managedTasks.some((file) => cmd.includes(file))
    || /(?:^|[\s"'=/])\.kiro\/specs\/[^/\s"']+\/tasks\.md\b/.test(cmd);
  const targetsEvidence = cmd.includes(`${outputDirectory}/`)
    || /\bevidence-bundle\.json\b/.test(cmd);

  if (!targetsManagedTask && !targetsEvidence) return 0;

  // Allow pure SpecCoven invocations unless chained with mutating shell commands/redirections.
  const withoutSafeStderr = cmd.replace(/(?:^|\s)[12]>&[12]/g, '').replace(/(?:^|\s)2>\/dev\/null\b/g, '');
  const mutatingVerb = /\b(sed|perl|awk|tee|mv|cp|rm|truncate|chmod|python3?|node\s+-e|ruby|ed|touch|mkdir)\b/.test(withoutSafeStderr);
  const redirection = /(?:^|[^0-9<>])>>?/.test(withoutSafeStderr);
  const isInlineWrite = /\b(git\s+(?:checkout|restore|reset|clean)\b|printf\b|echo\b.*>)/.test(withoutSafeStderr);

  if (mutatingVerb || redirection || isInlineWrite) {
    console.error(
      'SpecCoven blocked shell tampering against managed task/evidence files. Use Kiro Edit on tasks.md after running speccoven run/verify.',
    );
    return 2;
  }
  return 0;
}

function gateCompletion(root: string, event: HookEvent): number {
  if (event.tool_name === 'execute_bash' || event.tool_name === 'bash' || event.tool_name === 'shell') {
    return gateShellTool(root, event);
  }
  const path = repositoryPath(root, event.tool_input?.path ?? event.tool_input?.file_path);
  if (!path?.startsWith('.kiro/specs/') || !path.endsWith('/tasks.md')) return 0;
  const bindings = readTaskBindings(root).filter((entry) => entry.tasks_file === path);
  if (!bindings.length) return 0;
  const current = readOptionalFile(join(root, path))?.bytes.toString('utf8') ?? '';
  const proposed = proposedMarkdown(event, current);
  const before = taskList(current);
  const after = taskList(proposed);
  const completing = bindings.filter(({ task_id }) => !before.checked.has(task_id) && after.checked.has(task_id));
  if (!completing.length) return 0;
  if (before.masked !== after.masked) {
    throw new Error('Save task text changes and rerun checks before marking a task complete');
  }
  for (const { task_id: id } of completing) {
    const verification = verify(root, id);
    if (verification.result.verdict === 'INVALID_INPUT') {
      console.error(`SpecCoven blocked ${id}: ${verification.output}`);
      return 2;
    }
    const decision = evaluateCompletionGate(current, proposed, id, verification.result);
    if (!decision.allowed) {
      if (decision.textMutated) throw new Error(decision.reason);
      console.error(`SpecCoven blocked ${id}: ${verification.output}`);
      return 2;
    }
    console.log(`SpecCoven allowed ${id}: ${verification.result.verdict}`);
  }
  return 0;
}

function reportSavedPath(root: string, event: HookEvent): void {
  const path = repositoryPath(root, event.file_path ?? event.tool_input?.file_path ?? event.tool_input?.path);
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

let parsedEvent: HookEvent | undefined;
try {
  parsedEvent = JSON.parse(readFileSync(0, 'utf8')) as HookEvent;
  const root = repositoryRoot(process.cwd());
  if (parsedEvent.hook_event_name === 'PreToolUse') process.exitCode = gateCompletion(root, parsedEvent);
  if (parsedEvent.hook_event_name === 'PostFileSave') reportSavedPath(root, parsedEvent);
} catch (error) {
  if (parsedEvent?.hook_event_name === 'PostFileSave') {
    process.exitCode = 0;
  } else {
    console.error(`SpecCoven hook error: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 2;
  }
}
