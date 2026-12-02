#!/usr/bin/env node
import { existsSync } from 'node:fs';

const target = new URL('../dist/cli.js', import.meta.url);
if (!existsSync(target)) {
  console.error(JSON.stringify({
    verdict: 'INVALID_INPUT',
    error: 'SpecCoven CLI build artifacts missing. Run "npm run build" first.',
  }));
  process.exitCode = 2;
} else {
  await import(target.href);
}
