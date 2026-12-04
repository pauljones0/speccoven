import { resolve } from 'node:path';
import { EvidenceInputError } from './core/evidence.js';
import {
  buildHandoff,
  listDeclaredTasks,
  readLastSaveReport,
  replayFiles,
  replaySealFile,
  snapshotTask,
  verifyTask,
} from './local/actions.js';
import { amendTaskScope } from './local/policy.js';
import { repositoryRoot } from './local/repository.js';

type JsonRpcId = string | number | null;

interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  run: (args: Record<string, unknown>) => unknown;
}

interface ResourceDefinition {
  uri: string;
  name: string;
  description: string;
  mimeType: string;
  read: () => unknown;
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

function requiredStringArray(args: Record<string, unknown>, key: string): string[] {
  const value = args[key];
  if (!Array.isArray(value) || !value.length || value.some((entry) => typeof entry !== 'string' || !entry.trim())) {
    throw new EvidenceInputError(`${key} must be a non-empty array of strings`);
  }
  return value as string[];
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
    name: 'speccoven_amend',
    description: 'Append an ordered, owner-approved scope amendment to task-policy.json without rewriting existing check runs.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', description: 'Task identifier such as T-01.' },
        paths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Repository-relative paths or trailing-slash directory prefixes to approve.',
        },
        approved_by: { type: 'string', description: 'Reviewer or owner approving this scope amendment.' },
        reason: { type: 'string', description: 'Short explanation recorded in the audit trail.' },
        cwd: { type: 'string', description: 'Optional working directory inside the target Git repository.' },
      },
      required: ['task_id', 'paths', 'approved_by', 'reason'],
      additionalProperties: false,
    },
    run: (args) => {
      const root = repositoryRoot(resolveBaseDir(args));
      return amendTaskScope(root, {
        taskId: requiredString(args, 'task_id'),
        paths: requiredStringArray(args, 'paths'),
        approvedBy: requiredString(args, 'approved_by'),
        reason: requiredString(args, 'reason'),
      });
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
    description: 'Deterministically replay either an evidence-bundle + manifest JSON pair OR a self-verifying Forensic Seal SVG without requiring a Git repo.',
    inputSchema: {
      type: 'object',
      properties: {
        bundle_path: { type: 'string', description: 'Path to evidence-bundle.json (pair with manifest_path).' },
        manifest_path: { type: 'string', description: 'Path to current-state-manifest.json (pair with bundle_path).' },
        seal_path: { type: 'string', description: 'Path to a self-verifying forensic-seal.svg artifact.' },
        cwd: { type: 'string', description: 'Optional base directory for resolving relative paths.' },
      },
      additionalProperties: false,
    },
    run: (args) => {
      const baseDir = resolveBaseDir(args);
      if (args.seal_path !== undefined) {
        if (args.bundle_path !== undefined || args.manifest_path !== undefined) {
          throw new EvidenceInputError('Provide either seal_path OR bundle_path + manifest_path');
        }
        return replaySealFile(baseDir, requiredString(args, 'seal_path')).result;
      }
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

const RESOURCES: ResourceDefinition[] = [
  {
    uri: 'speccoven://tasks',
    name: 'Declared SpecCoven Tasks',
    description: 'All declared tasks across .kiro/specs/*/task-policy.json with receipt presence status.',
    mimeType: 'application/json',
    read: () => {
      const root = repositoryRoot(process.cwd());
      return { repository_root: root, tasks: listDeclaredTasks(root) };
    },
  },
  {
    uri: 'speccoven://last-save-report',
    name: 'Last PostFileSave Report',
    description: 'Latest drift and scope diagnostic written to .speccoven/out/last-save-report.json.',
    mimeType: 'application/json',
    read: () => {
      const root = repositoryRoot(process.cwd());
      return readLastSaveReport(root);
    },
  },
];

const toolMap = new Map(TOOLS.map((tool) => [tool.name, tool]));
const resourceMap = new Map(RESOURCES.map((resource) => [resource.uri, resource]));

process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EPIPE') return;
  throw error;
});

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
  const rawId = req.id;
  const hasId = Object.prototype.hasOwnProperty.call(req, 'id');
  const validId = rawId === null || typeof rawId === 'string' || typeof rawId === 'number';
  const id: JsonRpcId = validId ? (rawId as JsonRpcId) : null;
  const validEnvelope = req.jsonrpc === '2.0' && typeof req.method === 'string' && (!hasId || validId);
  if (!validEnvelope) {
    sendError(validId ? id : null, -32600, 'Invalid Request');
    return;
  }

  if (!hasId || rawId === undefined) return;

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
        capabilities: { tools: {}, resources: {} },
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
    case 'resources/list':
      sendResult(id, {
        resources: RESOURCES.map(({ uri, name, description, mimeType }) => ({ uri, name, description, mimeType })),
      });
      return;
    case 'resources/templates/list':
      sendResult(id, { resourceTemplates: [] });
      return;
    case 'resources/read': {
      let readParams: Record<string, unknown>;
      try {
        readParams = asObject(params);
      } catch (error) {
        sendError(id, -32602, error instanceof Error ? error.message : String(error));
        return;
      }
      const uri = readParams.uri;
      if (typeof uri !== 'string' || !uri) {
        sendError(id, -32602, 'Resource uri must be a non-empty string');
        return;
      }
      const resource = resourceMap.get(uri);
      if (!resource) {
        sendError(id, -32602, `Unknown resource: ${uri}`);
        return;
      }
      try {
        const data = resource.read();
        sendResult(id, {
          contents: [{ uri: resource.uri, mimeType: resource.mimeType, text: JSON.stringify(data, null, 2) }],
        });
      } catch (error) {
        sendError(id, -32603, error instanceof Error ? error.message : String(error));
      }
      return;
    }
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
        const args = callParams.arguments == null ? {} : asObject(callParams.arguments);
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
