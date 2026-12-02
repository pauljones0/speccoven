#!/usr/bin/env node
import { existsSync } from 'node:fs';

const target = new URL('../dist/local/kiro-hook.js', import.meta.url);
if (!existsSync(target)) {
  console.error('SpecCoven hook error: build artifacts missing. Run "npm run build" before editing managed tasks.');
  process.exitCode = 2;
} else {
  await import(target.href);
}
