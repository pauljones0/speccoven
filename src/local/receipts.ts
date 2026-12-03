import { randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, realpathSync, renameSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { EvidenceInputError, outputDirectory } from '../core/evidence.js';
import type { CurrentManifest, EvidenceBundle } from '../core/evidence.js';
import { readJson, readOptionalFile } from './repository.js';

export function receiptPath(taskId: string): string {
  return `${outputDirectory}/${taskId}/evidence-bundle.json`;
}

export function manifestPath(taskId: string): string {
  return `${outputDirectory}/${taskId}/current-state-manifest.json`;
}

function outputPath(root: string, taskId: string | undefined, create: boolean): string {
  const parts = outputDirectory.split('/');
  if (taskId) parts.push(taskId);
  let directory = root;
  for (const segment of parts) {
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

function writeJson(directory: string, filename: string, value: object): void {
  const temporary = join(directory, `.write-${randomUUID()}.json`);
  try {
    writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    renameSync(temporary, join(directory, filename));
  } finally {
    rmSync(temporary, { force: true });
  }
}

export function writeReceipt(root: string, bundle: EvidenceBundle): void {
  writeJson(outputPath(root, bundle.task_id, false), 'evidence-bundle.json', bundle);
}

export function writeManifest(root: string, manifest: CurrentManifest): void {
  writeJson(outputPath(root, manifest.task_id, true), 'current-state-manifest.json', manifest);
}

export function sealPath(taskId: string): string {
  return `${outputDirectory}/${taskId}/forensic-seal.svg`;
}

export function writeSaveReport(root: string, report: object): void {
  writeJson(outputPath(root, undefined, true), 'last-save-report.json', report);
}

export function writeSealSvg(root: string, taskId: string, svg: string, explicitOutPath?: string): string {
  let directory: string;
  let filename: string;
  let displayPath: string;
  if (explicitOutPath) {
    const parent = dirname(explicitOutPath);
    const parentStat = lstatSync(parent, { throwIfNoEntry: false });
    if (!parentStat) {
      throw new EvidenceInputError(`Seal output directory ${JSON.stringify(parent)} does not exist`);
    }
    const canonicalParent = realpathSync(parent);
    if (!lstatSync(canonicalParent).isDirectory()) {
      throw new EvidenceInputError(`Seal output directory ${JSON.stringify(parent)} is not a directory`);
    }
    const existing = lstatSync(explicitOutPath, { throwIfNoEntry: false });
    if (existing?.isSymbolicLink() || (existing && !existing.isFile())) {
      throw new EvidenceInputError(`Unsupported output path ${JSON.stringify(explicitOutPath)}`);
    }
    directory = canonicalParent;
    filename = explicitOutPath.slice(parent.length).replace(/^[/\\]+/, '');
    displayPath = explicitOutPath;
  } else {
    directory = outputPath(root, taskId, true);
    filename = 'forensic-seal.svg';
    displayPath = sealPath(taskId);
  }
  const temporary = join(directory, `.write-${randomUUID()}.svg`);
  try {
    writeFileSync(temporary, svg, { flag: 'wx', mode: 0o644 });
    renameSync(temporary, join(directory, filename));
  } finally {
    rmSync(temporary, { force: true });
  }
  return displayPath;
}
