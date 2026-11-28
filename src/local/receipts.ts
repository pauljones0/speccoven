import { randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, renameSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EvidenceInputError, outputDirectory } from '../core/evidence.js';
import type { EvidenceBundle } from '../core/evidence.js';
import { readJson, readOptionalFile } from './repository.js';

export function receiptPath(taskId: string): string {
  return `${outputDirectory}/${taskId}/evidence-bundle.json`;
}

function outputPath(root: string, taskId: string, create: boolean): string {
  let directory = root;
  for (const segment of `${outputDirectory}/${taskId}`.split('/')) {
    directory = join(directory, segment);
    if (create) {
      try {
        mkdirSync(directory);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      }
    }
    const stats = lstatSync(directory, { throwIfNoEntry: false });
    if (stats && !stats.isDirectory()) throw new EvidenceInputError(`Expected a real directory at ${JSON.stringify(directory)}`);
  }
  return directory;
}

export function assertNoActiveRun(root: string, taskId: string): void {
  const directory = outputPath(root, taskId, false);
  if (lstatSync(join(directory, 'run.lock'), { throwIfNoEntry: false })) {
    throw new EvidenceInputError(`A check for ${taskId} already holds ${outputDirectory}/${taskId}/run.lock`);
  }
}

export function withRunLock<T>(root: string, taskId: string, run: () => T): T {
  const directory = outputPath(root, taskId, true);
  const lock = join(directory, 'run.lock');
  try {
    mkdirSync(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    throw new EvidenceInputError(`A check for ${taskId} already holds ${outputDirectory}/${taskId}/run.lock`);
  }
  try {
    return run();
  } finally {
    rmdirSync(lock);
  }
}

export function readReceipt(root: string, taskId: string): unknown {
  outputPath(root, taskId, false);
  const path = receiptPath(taskId);
  const file = readOptionalFile(join(root, path));
  return file ? readJson(file.bytes, path) : undefined;
}

export function writeReceipt(root: string, bundle: EvidenceBundle): void {
  const directory = outputPath(root, bundle.task_id, false);
  const target = join(root, receiptPath(bundle.task_id));
  const temporary = join(directory, `.receipt-${randomUUID()}.json`);
  writeFileSync(temporary, `${JSON.stringify(bundle, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  try {
    renameSync(temporary, target);
  } catch (error) {
    unlinkSync(temporary);
    throw error;
  }
}
