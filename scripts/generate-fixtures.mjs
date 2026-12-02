import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const cli = resolve('bin/speccoven.js');
const fixtureOutput = resolve('web/fixtures');
const scratch = resolve('.speccoven/out');
mkdirSync(scratch, { recursive: true });
const root = mkdtempSync(join(scratch, 'fixtures-'));
const verificationResults = {};
const spec = '.kiro/specs/demo';
const tasksPath = `${spec}/tasks.md`;
const greeting = `export function greet(name) {
  return 'Hello, ' + (name || 'world') + '!';
}
`;

function command(executable, args, expectedExit = 0) {
  const result = spawnSync(executable, args, { cwd: root, encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, expectedExit, `${executable} ${args.join(' ')}\n${result.stdout}${result.stderr}`);
  return result.stdout.trim();
}

function git(...args) {
  return command('git', args);
}

function write(path, text) {
  writeFileSync(join(root, path), text);
}

function runTest(task) {
  const result = JSON.parse(command(process.execPath, [cli, 'run', '--task', task, '--cmd', 'npm test']));
  assert.equal(result.stable, true);
  return result.evidence_bundle;
}

function capture(name, task, receiptPath, expected, exit) {
  const snapshot = JSON.parse(command(process.execPath, [cli, 'snapshot', '--task', task]));
  const result = JSON.parse(command(process.execPath, [cli, 'verify', '--task', task], exit));
  assert.equal(result.verdict, expected);
  const destination = join(fixtureOutput, name);
  mkdirSync(destination, { recursive: true });
  copyFileSync(join(root, receiptPath), join(destination, 'evidence-bundle.json'));
  copyFileSync(join(root, snapshot.current_state_manifest), join(destination, 'current-state-manifest.json'));
  verificationResults[name] = result;
  console.log(`${name}: ${result.verdict}`);
}

try {
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.name', 'SpecCoven Demo');
  git('config', 'user.email', 'demo@example.invalid');
  git('config', 'commit.gpgSign', 'false');
  for (const folder of [spec, 'src', 'test']) mkdirSync(join(root, folder), { recursive: true });
  write('.gitignore', '/.speccoven/out/\n');
  write(tasksPath, '# Demo tasks\n\n- [ ] 1. T-01 Record evidence for greeting logic\n- [ ] 2. T-02 Verify the existing greeting logic\n');
  write('package.json', '{"name":"speccoven-demo","version":"1.0.0","private":true,"type":"module","scripts":{"test":"node test/greet.js"}}\n');
  write('src/greet.js', greeting);
  write('test/greet.js', "import assert from 'node:assert/strict';\nimport { greet } from '../src/greet.js';\n\nassert.equal(greet('Kiro'), 'Hello, Kiro!');\nconsole.log('PASS greet(\"Kiro\")');\n");
  git('add', '.');
  git('commit', '--quiet', '-m', 'Create the browser greeting fixture');
  const base = git('rev-parse', 'HEAD');
  const tasks = ['T-01', 'T-02'].map((task_id) => ({
    task_id, task_type: task_id === 'T-01' ? 'code' : 'verification', git_base_commit: base,
    declared_scope: ['src/', 'test/', 'package.json'], approved_scope_amendments: [],
    required_checks: [{ check_id: 'test', command: 'npm test' }],
  }));
  write(`${spec}/task-policy.json`, JSON.stringify({ schema_version: 1, tasks }, null, 2) + '\n');
  git('add', `${spec}/task-policy.json`);
  git('commit', '--quiet', '-m', 'Declare the fixture scope and check');

  const baseline = runTest('T-01');
  const verification = runTest('T-02');
  write(tasksPath, readFileSync(join(root, tasksPath), 'utf8').replaceAll('- [ ]', '- [x]'));
  capture('valid', 'T-01', baseline, 'VALID', 0);
  capture('verification', 'T-02', verification, 'VERIFICATION_ONLY_PASS', 0);
  write('src/greet.js', greeting.replace("'world'", "'friend'"));
  capture('stale', 'T-01', baseline, 'STALE_EVIDENCE', 1);
  write('src/greet.js', greeting);
  write('notes.txt', 'An edit outside the task scope.\n');
  const outside = runTest('T-01');
  capture('unscoped', 'T-01', outside, 'UNSCOPED_EDIT', 1);
  rmSync(join(root, 'notes.txt'));
  write('src/greet.js', greeting.replace('Hello, ', 'Howdy, '));
  const failedRun = JSON.parse(command(process.execPath, [cli, 'run', '--task', 'T-01', '--cmd', 'npm test'], 1));
  capture('missing', 'T-01', failedRun.evidence_bundle, 'MISSING_EVIDENCE', 1);
  writeFileSync(join(scratch, 'fixture-cli-verdicts.json'), JSON.stringify(verificationResults, null, 2) + '\n');
} finally {
  rmSync(root, { recursive: true, force: true });
}
