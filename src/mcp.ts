import { resolve } from 'node:path';
import { EvidenceInputError } from './core/evidence.js';
import {
  buildHandoff,
  listDeclaredTasks,
  readLastSaveReport,
  replayFiles,
  snapshotTask,
  verifyTask,
} from './local/actions.js';
import { repositoryRoot } from './local/repository.js';

type JsonRpcId = string | number | null;

interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run: (args: Record<string, unknown>) => unknown;
}

function asObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new EvidenceInputError('Tool arguments must be an object');
  }
  return value as Record<string, unknown>;
}

function requiredString(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  if (typeof value !== 'string' || !value.trim()) {
    throw new EvidenceInputError(`${key} must be a non-empty string`);
  }
  return value;
}

function resolveBaseDir(args: Record<string, unknown>): string {
  if (args.cwd === undefined) return process.cwd();
  if (typeof args.cwd !== 'string' || !args.cwd.trim()) {
    throw new EvidenceInputError('cwd must be a non-empty directory path');
  }
  return resolve(process.cwd(), args.cwd);
}

const TOOLS: ToolDefinition[] = [
  {
    name: 'speccoven_list_tasks',
    description: 'List declared SpecCoven tasks across .kiro/specs/*/task-policy.json and check whether local receipts exist.',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: { type: 'string', description: 'Optional working directory inside the target Git repository.' },
      },
      additionalProperties: false,
    },
    run: (args) => {
      const root = repositoryRoot(resolveBaseDir(args));
      return { repository_root: root, tasks: listDeclaredTasks(root) };
    },
  },
  {
    name: 'speccoven_verify',
    description: 'Verify a SpecCoven task against the current Git HEAD, working-tree SHA-256 hashes, and approved scope.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', description: 'Task identifier such as T-01.' },
        cwd: { type: 'string', description: 'Optional working directory inside the target Git repository.' },
      },
      required: ['task_id'],
      additionalProperties: false,
    },
    run: (args) => {
      const root = repositoryRoot(resolveBaseDir(args));
      return verifyTask(root, requiredString(args, 'task_id')).result;
    },
  },
  {
    name: 'speccoven_snapshot',
    description: 'Export the current Git and working-tree observation to .speccoven/out/<task-id>/current-state-manifest.json.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', description: 'Task identifier such as T-01.' },
        cwd: { type: 'string', description: 'Optional working directory inside the target Git repository.' },
      },
      required: ['task_id'],
      additionalProperties: false,
    },
    run: (args) => {
      const root = repositoryRoot(resolveBaseDir(args));
      return snapshotTask(root, requiredString(args, 'task_id'));
    },
  },
  {
    name: 'speccoven_handoff',
    description: 'Emit a task handoff brief only when the source task verifies strictly as VALID.',
    inputSchema: {
      type: 'object',
      properties: {
        from_task_id: { type: 'string', description: 'Source task identifier such as T-01.' },
        to_task_id: { type: 'string', description: 'Target task identifier such as T-02.' },
        cwd: { type: 'string', description: 'Optional working directory inside the target Git repository.' },
      },
      required: ['from_task_id', 'to_task_id'],
      additionalProperties: false,
    },
    run: (args) => {
      const root = repositoryRoot(resolveBaseDir(args));
      const outcome = buildHandoff(root, requiredString(args, 'from_task_id'), requiredString(args, 'to_task_id'));
      if (outcome.allowed) return { allowed: true, ...outcome.payload };
      return { allowed: false, verification: outcome.payload };
    },
  },
  {
    name: 'speccoven_replay',
    description: 'Deterministically replay and verify any evidence-bundle.json and current-state-manifest.json pair without requiring a Git repo.',
    inputSchema: {
      type: 'object',
      properties: {
        bundle_path: { type: 'string', description: 'Path to evidence-bundle.json.' },
        manifest_path: { type: 'string', description: 'Path to current-state-manifest.json.' },
        cwd: { type: 'string', description: 'Optional base directory for resolving relative paths.' },
      },
      required: ['bundle_path', 'manifest_path'],
      additionalProperties: false,
    },
    run: (args) => {
      const baseDir = resolveBaseDir(args);
      return replayFiles(baseDir, requiredString(args, 'bundle_path'), requiredString(args, 'manifest_path')).result;
    },
  },
  {
    name: 'speccoven_last_save_report',
    description: 'Read .speccoven/out/last-save-report.json generated by the SpecCoven PostFileSave hook.',
    inputSchema: {
      type: 'object',
      properties: {
        cwd: { type: 'string', description: 'Optional working directory inside the target Git repository.' },
      },
      additionalProperties: false,
    },
    run: (args) => {
      const root = repositoryRoot(resolveBaseDir(args));
      return readLastSaveReport(root);
    },
  },
];

const toolMap = new Map(TOOLS.map((tool) => [tool.name, tool]));

function send(message: object): void {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function sendResult(id: JsonRpcId, result: unknown): void {
  send({ jsonrpc: '2.0', id, result });
}

function sendError(id: JsonRpcId, code: number, message: string): void {
  send({ jsonrpc: '2.0', id, error: { code, message } });
}

function handleLine(rawLine: string): void {
  const line = rawLine.trim();
  if (!line) return;

  let message: unknown;
  try {
    message = JSON.parse(line);
  } catch {
    sendError(null, -32700, 'Parse error');
    return;
  }

  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    sendError(null, -32600, 'Invalid Request');
    return;
  }

  const req = message as Record<string, unknown>;
  const id = req.id as JsonRpcId | undefined;
  const isNotification = id === undefined;

  if (req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    if (!isNotification) sendError(id ?? null, -32600, 'Invalid Request');
    return;
  }

  if (isNotification) return;

  const params = req.params === undefined ? {} : req.params;
  switch (req.method) {
    case 'initialize': {
      const parsed = params && typeof params === 'object' && !Array.isArray(params)
        ? (params as Record<string, unknown>)
        : {};
      const protocolVersion = typeof parsed.protocolVersion === 'string' && parsed.protocolVersion
        ? parsed.protocolVersion
        : '2025-03-26';
      sendResult(id, {
        protocolVersion,
        capabilities: { tools: {} },
        serverInfo: { name: 'speccoven', version: '0.1.0' },
      });
      return;
    }
    case 'ping':
      sendResult(id, {});
      return;
    case 'tools/list':
      sendResult(id, {
        tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
      });
      return;
    case 'tools/call': {
      let callParams: Record<string, unknown>;
      try {
        callParams = asObject(params);
      } catch (error) {
        sendError(id, -32602, error instanceof Error ? error.message : String(error));
        return;
      }
      const toolName = callParams.name;
      if (typeof toolName !== 'string' || !toolName) {
        sendError(id, -32602, 'Tool name must be a non-empty string');
        return;
      }
      const tool = toolMap.get(toolName);
      if (!tool) {
        sendError(id, -32602, `Unknown tool: ${toolName}`);
        return;
      }
      try {
        const args = callParams.arguments === undefined ? {} : asObject(callParams.arguments);
        const result = tool.run(args);
        sendResult(id, {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          isError: false,
        });
      } catch (error) {
        const text = error instanceof Error ? error.message : String(error);
        sendResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ error: text }, null, 2) }],
          isError: true,
        });
      }
      return;
    }
    default:
      sendError(id, -32601, `Method not found: ${req.method}`);
  }
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk: string) => {
  buffer += chunk;
  while (true) {
    const newlineIndex = buffer.indexOf('\n');
    if (newlineIndex === -1) break;
    const line = buffer.slice(0, newlineIndex);
    buffer = buffer.slice(newlineIndex + 1);
    handleLine(line);
  }
});
process.stdin.on('end', () => {
  if (buffer.trim()) handleLine(buffer);
});
