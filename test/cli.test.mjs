import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { verifyEvidence } from '../dist/core/verify.js';
import { captureManifest } from '../dist/local/repository.js';

const executable = fileURLToPath(new URL('../bin/speccoven.js', import.meta.url));
const hookWrapper = fileURLToPath(new URL('../bin/kiro-hook.js', import.meta.url));
const hookExecutable = fileURLToPath(new URL('../dist/local/kiro-hook.js', import.meta.url));
const testOutput = fileURLToPath(new URL('../.speccoven/out/', import.meta.url));
const tasksFile = '.kiro/specs/fixture/tasks.md';
const policyFile = '.kiro/specs/fixture/task-policy.json';
const bundleFile = '.speccoven/out/T-01/evidence-bundle.json';
const sourceFile = 'src/value.js';
const originalSource = 'export const value = 1;\n';
const editedSource = 'export const value = 2;\n';
const testCommand = 'node test/check.mjs';
const checkDefinition = { check_id: 'test', command: testCommand };

function fixture(t, { taskType = 'code', checks = [checkDefinition] } = {}) {
  mkdirSync(testOutput, { recursive: true });
  const root = mkdtempSync(join(testOutput, 'test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  function git(...args) {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr || String(result.error));
    return result.stdout.trimEnd();
  }

  function write(path, bytes) {
    writeFileSync(join(root, path), bytes);
  }

  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.name', 'SpecCoven fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'commit.gpgSign', 'false');
  for (const folder of ['src', 'src-other', 'test', '.kiro/specs/fixture']) mkdirSync(join(root, folder), { recursive: true });
  write(sourceFile, originalSource);
  write('src-other/notes.txt', 'original\n');
  write('package.json', '{"type":"module"}\n');
  write('test/check.mjs', "import assert from 'node:assert/strict';\nimport { value } from '../src/value.js';\nassert.equal(typeof value, 'number');\nconsole.log('fixture test passed');\n");
  write(tasksFile, '# Fixture\n\n- [ ] 1. T-01 Check a value\n- [ ] 2. T-02 Continue from the value\n');
  write('.gitignore', '/.speccoven/out/\n');
  git('add', '.');
  git('commit', '--quiet', '-m', 'Create fixture');
  const policy = {
    schema_version: 1,
    tasks: [{
      task_id: 'T-01',
      task_type: taskType,
      git_base_commit: git('rev-parse', 'HEAD'),
      declared_scope: ['src/', 'test/', 'package.json'],
      approved_scope_amendments: [],
      required_checks: checks,
    }],
  };
  policy.tasks.push({ ...policy.tasks[0], task_id: 'T-02', task_type: 'code', approved_scope_amendments: [] });
  const writePolicy = () => write(policyFile, JSON.stringify(policy));
  writePolicy();
  git('add', '--', policyFile);
  git('commit', '--quiet', '-m', 'Declare fixture policy');

  function cli(args, exit = 0, options = {}) {
    const result = spawnSync(process.execPath, [executable, ...args], { cwd: root, encoding: 'utf8', ...options });
    assert.equal(result.status, exit, result.stdout + result.stderr + String(result.error ?? ''));
    return { json: JSON.parse(result.stdout), stderr: result.stderr };
  }

  function hook(event, exit = 0) {
    const result = spawnSync(process.execPath, [hookExecutable], { cwd: root, encoding: 'utf8', input: JSON.stringify(event) });
    assert.equal(result.status, exit, result.stdout + result.stderr + String(result.error ?? ''));
    return result;
  }

  return {
    root, write, git, policy, writePolicy, cli, hook,
    run: (command = testCommand, exit = 0, options) => cli(['run', '--task', 'T-01', '--cmd', command], exit, options),
    verify: (exit = 0) => cli(['verify', '--task', 'T-01'], exit).json,
    read: (path) => readFileSync(join(root, path), 'utf8'),
    bundle: () => JSON.parse(readFileSync(join(root, bundleFile), 'utf8')),
  };
}

test('a checked task rejects a one-line edit and accepts a fresh rerun', (t) => {
  const repo = fixture(t);
  const initial = repo.run(testCommand, 0, { cwd: join(repo.root, 'src') });
  assert.equal(initial.json.stable, true);
  assert.match(initial.stderr, /fixture test passed/);
  const original = repo.bundle();
  assert.equal(original.git_base_commit, repo.policy.tasks[0].git_base_commit);
  assert.equal(original.check_runs[0].commit_sha, repo.git('rev-parse', 'HEAD'));
  assert.equal(repo.verify().verdict, 'VALID');

  repo.write(tasksFile, repo.read(tasksFile).replace('[ ]', '[x]'));
  repo.git('add', '--', tasksFile);
  assert.equal(repo.verify().task_checked, true);
  assert.deepEqual(repo.verify().changed_paths, []);

  repo.write(sourceFile, editedSource);
  const stale = repo.verify(1);
  assert.equal(stale.verdict, 'STALE_EVIDENCE');
  const digest = (source) => createHash('sha256').update(source).digest('hex');
  assert.deepEqual(stale.checks[0].file_drift, [{
    path: sourceFile,
    recorded: { sha256: digest(originalSource), mode: '100644' },
    current: { sha256: digest(editedSource), mode: '100644' },
  }]);

  repo.run();
  assert.equal(repo.verify().verdict, 'VALID');
  assert.equal(repo.bundle().check_runs.length, 2);
  assert.deepEqual(repo.bundle().check_runs[0], original.check_runs[0]);
});

test('a clean verification task needs a receipt and passes without edits once captured', (t) => {
  const repo = fixture(t, { taskType: 'verification' });
  repo.write(tasksFile, repo.read(tasksFile).replace('[ ]', '[x]'));
  const missing = repo.verify(1);
  assert.equal(missing.verdict, 'MISSING_EVIDENCE');
  assert.equal(missing.task_checked, true);
  repo.run();
  const current = repo.verify();
  assert.equal(current.verdict, 'VERIFICATION_ONLY_PASS');
  assert.deepEqual(current.changed_paths, []);
});

test('matches path boundaries and audits staged-only and committed edits', (t) => {
  const repo = fixture(t);
  repo.run();
  const outside = 'src-other/notes.txt';
  repo.write(outside, 'outside the declared scope\n');
  repo.git('add', '--', outside);
  repo.write(outside, 'original\n');
  assert.deepEqual(repo.verify(1).unscoped_paths, [outside]);
  repo.git('commit', '--quiet', '-m', 'Commit the outside edit');
  repo.git('restore', '--worktree', '--', outside);
  assert.equal(repo.git('status', '--short'), '');
  const result = repo.verify(1);
  assert.equal(result.verdict, 'UNSCOPED_EDIT');
  assert.deepEqual(result.unscoped_paths, [outside]);
  assert.notEqual(result.checks[0].commit_drift.recorded, result.checks[0].commit_drift.current);
});

test('adding an approval clears an observed scope finding and preserves earlier records', (t) => {
  const repo = fixture(t);
  const outside = 'extra note.txt';
  repo.write(outside, 'outside\n');
  repo.run();
  const earlier = repo.read(bundleFile);
  assert.equal(repo.verify(1).verdict, 'UNSCOPED_EDIT');
  repo.policy.tasks[0].approved_scope_amendments.push({
    amendment_id: 'A-01', paths: [outside], approved_by: 'Fixture owner',
    approved_at: '2026-11-28T00:00:00Z', reason: 'Include the observed notes',
  });
  repo.writePolicy();
  assert.equal(repo.verify().verdict, 'VALID');
  assert.equal(repo.read(bundleFile), earlier);
  repo.run();
  const updated = repo.bundle();
  assert.deepEqual(updated.check_runs[0], JSON.parse(earlier).check_runs[0]);
  assert.equal(updated.check_runs[1].approved_scope_amendments.length, 1);
  repo.policy.tasks[0].approved_scope_amendments.pop();
  repo.writePolicy();
  assert.equal(repo.verify(2).verdict, 'INVALID_INPUT');
});

test('all required checks need evidence and the latest failed attempt supersedes a pass', (t) => {
  const audit = 'node -e "process.exit(Number(process.env.SPECCOVEN_TEST_EXIT ?? 0))"';
  const repo = fixture(t, { checks: [checkDefinition, { check_id: 'audit', command: audit }] });
  repo.run();
  const noAudit = repo.verify(1);
  assert.deepEqual(noAudit.checks.map(({ check_id, status }) => [check_id, status]), [['audit', 'NO_RUN'], ['test', 'PASS']]);
  repo.run(audit);
  assert.equal(repo.verify().verdict, 'VALID');
  assert.equal(repo.run(audit, 17, { env: { ...process.env, SPECCOVEN_TEST_EXIT: '17' } }).json.exit_code, 17);
  const failed = repo.verify(1);
  assert.equal(failed.verdict, 'MISSING_EVIDENCE');
  assert.equal(failed.checks[0].status, 'FAILED');
  assert.equal(failed.checks[0].exit_code, 17);
  assert.deepEqual(repo.bundle().check_runs.map((run) => run.exit_code), [0, 0, 17]);
});

test('a zero-exit command that mutates a watched file produces an ineligible attempt', (t) => {
  const edit = 'node -e "require(\'node:fs\').appendFileSync(\'src/value.js\', \'// changed\\n\')"';
  const repo = fixture(t, { checks: [{ check_id: 'test', command: edit }] });
  const attempt = repo.run(edit, 1).json;
  assert.equal(attempt.exit_code, 0);
  assert.equal(attempt.stable, false);
  const result = repo.verify(1);
  assert.equal(result.verdict, 'MISSING_EVIDENCE');
  assert.equal(result.checks[0].status, 'UNSTABLE');
  assert.equal(result.checks[0].during_check_drift.file_drift[0].path, sourceFile);
  assert.ok(repo.bundle().check_runs[0].after);
});

test('mode, deletion, and commit-only drift remain visible', (t) => {
  const repo = fixture(t);
  repo.run();
  chmodSync(join(repo.root, sourceFile), 0o755);
  const modeChange = repo.verify(1);
  assert.equal(modeChange.verdict, 'STALE_EVIDENCE');
  assert.equal(modeChange.checks[0].file_drift[0].current.mode, '100755');
  unlinkSync(join(repo.root, sourceFile));
  assert.deepEqual(repo.verify(1).checks[0].file_drift[0].current, { sha256: null, mode: null });
  repo.git('restore', '--worktree', '--', sourceFile);
  repo.git('commit', '--quiet', '--allow-empty', '-m', 'Advance HEAD only');
  const headChange = repo.verify(1);
  assert.equal(headChange.verdict, 'STALE_EVIDENCE');
  assert.equal(headChange.checks[0].commit_drift.current, repo.git('rev-parse', 'HEAD'));
  assert.deepEqual(headChange.checks[0].file_drift, []);
});

test('a substantive change in the staged task document counts even when worktree bytes match', (t) => {
  const repo = fixture(t);
  repo.run();
  const original = repo.read(tasksFile);
  repo.write(tasksFile, original.replace('Check a value', 'Check a different claim'));
  repo.git('add', '--', tasksFile);
  repo.write(tasksFile, original);
  assert.deepEqual(repo.verify(1).unscoped_paths, [tasksFile]);
});

test('the shared evaluator ignores file order and rejects duplicates and unrelated identities', (t) => {
  const repo = fixture(t);
  repo.run();
  repo.write(sourceFile, editedSource);
  const manifest = captureManifest(repo.root, 'T-01');
  const bundle = repo.bundle();
  const result = verifyEvidence(bundle, manifest);
  manifest.working_tree_file_hashes.reverse();
  bundle.check_runs[0].working_tree_file_hashes.reverse();
  bundle.check_runs[0].after.working_tree_file_hashes.reverse();
  assert.deepEqual(verifyEvidence(bundle, manifest), result);
  assert.throws(() => verifyEvidence(bundle, { ...manifest, task_id: 'T-02' }), /task_id differs/);
  manifest.working_tree_file_hashes.push(manifest.working_tree_file_hashes[0]);
  assert.throws(() => verifyEvidence(bundle, manifest), /duplicate entries/);
});

test('snapshot exports the CLI observation without adding an edit to scope', (t) => {
  const repo = fixture(t);
  repo.run();
  const { json } = repo.cli(['snapshot', '--task', 'T-01']);
  assert.equal(json.current_state_manifest, '.speccoven/out/T-01/current-state-manifest.json');
  const manifest = JSON.parse(repo.read(json.current_state_manifest));
  assert.deepEqual(manifest, captureManifest(repo.root, 'T-01'));
  assert.deepEqual(verifyEvidence(repo.bundle(), manifest), repo.verify());
  assert.equal(repo.git('status', '--short'), '');
  repo.write(sourceFile, editedSource);
  repo.cli(['snapshot', '--task', 'T-01']);
  const edited = JSON.parse(repo.read(json.current_state_manifest));
  assert.deepEqual(verifyEvidence(repo.bundle(), edited), repo.verify(1));
});

test('unknown commands, malformed bundles, and masked Git index paths fail closed', (t) => {
  const repo = fixture(t);
  assert.equal(repo.run('node -e "process.exit(0)"', 2).json.verdict, 'INVALID_INPUT');
  assert.equal(repo.cli(['verify', '--task', 'T-01', '--task', 'T-02'], 2).json.verdict, 'INVALID_INPUT');
  repo.run();
  const valid = repo.read(bundleFile);
  repo.write(bundleFile, '{');
  assert.match(repo.verify(2).error, /malformed JSON/);
  repo.write(bundleFile, valid);
  repo.git('update-index', '--assume-unchanged', '--', 'src-other/notes.txt');
  repo.write('src-other/notes.txt', 'hidden edit\n');
  assert.match(repo.verify(2).error, /index flag h/);
});

test('Kiro edit payloads block stale completion and allow a fresh checkbox-only edit', (t) => {
  const repo = fixture(t);
  const complete = {
    hook_event_name: 'PreToolUse', tool_name: 'str_replace',
    tool_input: { path: join(repo.root, tasksFile), oldStr: '- [ ] 1. T-01', newStr: '- [x] 1. T-01', replace_all: false },
  };
  repo.run();
  repo.write(sourceFile, editedSource);
  const saved = repo.hook({ hook_event_name: 'PostFileSave', file_path: join(repo.root, sourceFile) });
  assert.match(saved.stdout, /STALE_EVIDENCE/);
  assert.match(saved.stdout, /src\/value\.js/);
  const saveReport = JSON.parse(repo.read('.speccoven/out/last-save-report.json'));
  assert.equal(saveReport.file_path, sourceFile);
  assert.equal(saveReport.diagnostics[0].verification.verdict, 'STALE_EVIDENCE');
  assert.match(repo.hook(complete, 2).stderr, /SpecCoven blocked T-01:.*STALE_EVIDENCE/);
  assert.match(repo.read(tasksFile), /^- \[ \] 1\. T-01 /m);

  repo.run();
  repo.hook({ hook_event_name: 'PostFileSave', file_path: join(repo.root, sourceFile) });
  assert.deepEqual(JSON.parse(repo.read('.speccoven/out/last-save-report.json')).diagnostics, []);
  assert.match(repo.hook(complete).stdout, /SpecCoven allowed T-01: VALID/);
  const overwrite = {
    hook_event_name: 'PreToolUse', tool_name: 'fs_write',
    tool_input: { path: tasksFile, text: repo.read(tasksFile).replace('- [ ] 1.', '- [x] 1.') },
  };
  assert.match(repo.hook(overwrite).stdout, /SpecCoven allowed T-01: VALID/);
  overwrite.tool_input.text = overwrite.tool_input.text.replace('Check a value', 'Change the goal');
  assert.match(repo.hook(overwrite, 2).stderr, /Save task text changes/);
});

test('handoff emits a brief only from a source whose current verdict is VALID', (t) => {
  const repo = fixture(t);
  const args = ['handoff', '--from', 'T-01', '--to', 'T-02'];
  const missing = repo.cli(args, 1).json;
  assert.equal(missing.verdict, 'MISSING_EVIDENCE');
  assert.equal(missing.handoff, undefined);
  repo.run();
  repo.write(sourceFile, editedSource);
  const stale = repo.cli(args, 1).json;
  assert.equal(stale.verdict, 'STALE_EVIDENCE');
  assert.equal(stale.handoff, undefined);
  repo.run();
  const current = repo.cli(args).json;
  assert.equal(current.verdict, 'VALID');
  assert.deepEqual(current.handoff, {
    from_task_id: 'T-01', to_task_id: 'T-02', source_commit_sha: repo.git('rev-parse', 'HEAD'),
    evidence_bundle: bundleFile, target_tasks_file: tasksFile,
  });
});

test('a verification-only pass does not qualify for a handoff brief', (t) => {
  const repo = fixture(t, { taskType: 'verification' });
  repo.run();
  const result = repo.cli(['handoff', '--from', 'T-01', '--to', 'T-02'], 1).json;
  assert.equal(result.verdict, 'VERIFICATION_ONLY_PASS');
  assert.equal(result.handoff, undefined);
});

test('replay evaluates supplied bundle and manifest files identically outside a repository', (t) => {
  const repo = fixture(t);
  repo.run();
  const snapshot = repo.cli(['snapshot', '--task', 'T-01']).json.current_state_manifest;
  const outsideDir = mkdtempSync(join(testOutput, 'replay-outside-'));
  t.after(() => rmSync(outsideDir, { recursive: true, force: true }));

  const valid = repo.cli(['replay', '--bundle', join(repo.root, bundleFile), '--manifest', join(repo.root, snapshot)], 0, { cwd: outsideDir }).json;
  assert.deepEqual(valid, repo.verify());

  repo.write(sourceFile, editedSource);
  repo.cli(['snapshot', '--task', 'T-01']);
  const stale = repo.cli(['replay', '--bundle', join(repo.root, bundleFile), '--manifest', join(repo.root, snapshot)], 1, { cwd: outsideDir }).json;
  assert.equal(stale.verdict, 'STALE_EVIDENCE');
  assert.deepEqual(stale, repo.verify(1));

  const missing = repo.cli(['replay', '--bundle', join(repo.root, 'missing.json'), '--manifest', join(repo.root, snapshot)], 2, { cwd: outsideDir }).json;
  assert.equal(missing.verdict, 'INVALID_INPUT');
});

test('bin/kiro-hook.js handles IDE edit_file and write_file payloads fail-closed', (t) => {
  const repo = fixture(t);
  const runWrapper = (event, exit = 0) => {
    const result = spawnSync(process.execPath, [hookWrapper], { cwd: repo.root, encoding: 'utf8', input: JSON.stringify(event) });
    assert.equal(result.status, exit, result.stdout + result.stderr + String(result.error ?? ''));
    return result;
  };

  repo.run();
  repo.write(sourceFile, editedSource);
  const saved = runWrapper({
    hook_event_name: 'PostFileSave',
    tool_input: { file_path: join(repo.root, sourceFile) },
  });
  assert.match(saved.stdout, /STALE_EVIDENCE/);

  const ideEdit = {
    hook_event_name: 'PreToolUse',
    tool_name: 'edit_file',
    tool_input: {
      file_path: join(repo.root, tasksFile),
      old_str: '- [ ] 1. T-01',
      new_str: '- [x] 1. T-01',
    },
  };
  assert.match(runWrapper(ideEdit, 2).stderr, /SpecCoven blocked T-01:.*STALE_EVIDENCE/);

  repo.run();
  assert.match(runWrapper(ideEdit, 0).stdout, /SpecCoven allowed T-01: VALID/);

  const ideWrite = {
    hook_event_name: 'PreToolUse',
    tool_name: 'write_file',
    tool_input: {
      file_path: tasksFile,
      content: repo.read(tasksFile).replace('- [ ] 1.', '- [x] 1.'),
    },
  };
  assert.match(runWrapper(ideWrite, 0).stdout, /SpecCoven allowed T-01: VALID/);
});
