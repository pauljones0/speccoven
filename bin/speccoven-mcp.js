#!/usr/bin/env node
import { existsSync } from 'node:fs';

const target = new URL('../dist/mcp.js', import.meta.url);
if (!existsSync(target)) {
  console.error('SpecCoven MCP server error: build artifacts missing. Run "npm run build" first.');
  process.exitCode = 1;
} else {
  await import(target.href);
}
