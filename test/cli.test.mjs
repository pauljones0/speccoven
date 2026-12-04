import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { evaluateShellGuard, verifyEvidence } from '../dist/core/verify.js';
import { extractProofFromSvg, renderForensicSealSvg } from '../dist/core/seal.js';
import { formatPrettyVerification } from '../dist/local/pretty.js';
import { captureManifest } from '../dist/local/repository.js';

const executable = fileURLToPath(new URL('../bin/speccoven.js', import.meta.url));
const hookWrapper = fileURLToPath(new URL('../bin/kiro-hook.js', import.meta.url));
const mcpWrapper = fileURLToPath(new URL('../bin/speccoven-mcp.js', import.meta.url));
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

test('init generates valid policy from tasks.md and requires --force to overwrite', (t) => {
  const repo = fixture(t);
  const specDir = join(repo.root, '.kiro/specs/new-spec');
  mkdirSync(specDir, { recursive: true });
  const specTasks = '.kiro/specs/new-spec/tasks.md';
  repo.write(specTasks, [
    '# New spec',
    '',
    '- [ ] 1. T-10 Build widget',
    '  - `task_type: code`',
    '- [ ] 2. T-11 Audit widget checks',
    '  - `task_type: verification`',
    '',
  ].join('\n'));
  repo.git('add', '--', specTasks);
  repo.git('commit', '--quiet', '-m', 'Add new spec tasks');
  const head = repo.git('rev-parse', 'HEAD');

  const created = repo.cli(['init', '--spec', 'new-spec', '--cmd', testCommand, '--scope', 'src/,test/,package.json']).json;
  assert.equal(created.spec, 'new-spec');
  assert.equal(created.policy_file, '.kiro/specs/new-spec/task-policy.json');
  assert.equal(created.git_base_commit, head);
  assert.deepEqual(created.tasks_declared, [
    { task_id: 'T-10', task_type: 'code' },
    { task_id: 'T-11', task_type: 'verification' },
  ]);

  assert.equal(repo.cli(['init', '--spec', 'new-spec', '--cmd', testCommand], 2).json.verdict, 'INVALID_INPUT');
  const forced = repo.cli(['init', '--spec', 'new-spec', '--cmd', testCommand, '--force']).json;
  assert.equal(forced.tasks_declared.length, 2);

  assert.equal(repo.cli(['run', '--task', 'T-11', '--cmd', testCommand]).json.stable, true);
  assert.equal(repo.cli(['verify', '--task', 'T-11']).json.verdict, 'VERIFICATION_ONLY_PASS');
});

test('amend appends ordered scope approvals and clears UNSCOPED_EDIT', (t) => {
  const repo = fixture(t);
  const extra = 'src-other/extra.txt';
  repo.write(extra, 'extra edit\n');
  repo.run();
  const receiptBefore = repo.read(bundleFile);
  assert.equal(repo.verify(1).verdict, 'UNSCOPED_EDIT');

  const first = repo.cli([
    'amend', '--task', 'T-01', '--path', extra, '--by', 'Maintainer', '--reason', 'Allow extra notes',
  ]).json;
  assert.equal(first.amendment.amendment_id, 'A-01');
  assert.deepEqual(first.amendment.paths, [extra]);
  assert.equal(repo.verify().verdict, 'VALID');
  assert.equal(repo.read(bundleFile), receiptBefore);

  const second = repo.cli([
    'amend', '--task', 'T-01', '--path', 'docs/', '--by', 'Maintainer', '--reason', 'Allow docs dir',
  ]).json;
  assert.equal(second.amendment.amendment_id, 'A-02');
  assert.equal(repo.cli(['amend', '--task', 'T-01', '--path', '../escape', '--by', 'Maintainer', '--reason', 'Bad'], 2).json.verdict, 'INVALID_INPUT');
});

test('MCP stdio server handles initialize, tools, resources, amend, seal replay, and protocol errors', (t) => {
  const repo = fixture(t);
  repo.run();
  const snap = repo.cli(['snapshot', '--task', 'T-01']).json.current_state_manifest;
  const sealedPath = repo.cli(['seal', '--task', 'T-01']).json.seal_path;
  repo.hook({ hook_event_name: 'PostFileSave', file_path: join(repo.root, sourceFile) });

  const requests = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'ping' },
    { jsonrpc: '2.0', id: 3, method: 'tools/list' },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'speccoven_list_tasks', arguments: {} } },
    { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'speccoven_verify', arguments: { task_id: 'T-01' } } },
    { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'speccoven_snapshot', arguments: { task_id: 'T-01' } } },
    { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'speccoven_handoff', arguments: { from_task_id: 'T-01', to_task_id: 'T-02' } } },
    { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'speccoven_replay', arguments: { bundle_path: bundleFile, manifest_path: snap } } },
    { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'speccoven_replay', arguments: { seal_path: sealedPath } } },
    { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'speccoven_last_save_report', arguments: {} } },
    { jsonrpc: '2.0', id: 11, method: 'resources/list' },
    { jsonrpc: '2.0', id: 12, method: 'resources/read', params: { uri: 'speccoven://last-save-report' } },
    { jsonrpc: '2.0', id: 13, method: 'unknown/method' },
    { foo: 1 },
  ];
  const input = `${requests.map((r) => JSON.stringify(r)).join('\n')}\n{broken-json\n`;
  const run = spawnSync(process.execPath, [mcpWrapper], { cwd: repo.root, encoding: 'utf8', input });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, '');

  const lines = run.stdout.trimEnd().split('\n');
  assert.equal(lines.length, 15);
  const responses = lines.map((line) => JSON.parse(line));
  const byId = new Map(responses.filter((r) => r.id !== null).map((r) => [r.id, r]));

  assert.equal(byId.get(1).result.serverInfo.name, 'speccoven');
  assert.ok(byId.get(1).result.capabilities.resources);
  assert.deepEqual(byId.get(2).result, {});
  assert.deepEqual(byId.get(3).result.tools.map((tool) => tool.name), [
    'speccoven_list_tasks',
    'speccoven_verify',
    'speccoven_snapshot',
    'speccoven_amend',
    'speccoven_handoff',
    'speccoven_replay',
    'speccoven_last_save_report',
  ]);
  const parseTool = (rpcId) => {
    const res = byId.get(rpcId).result;
    assert.equal(res.isError, false);
    return JSON.parse(res.content[0].text);
  };
  assert.equal(parseTool(4).tasks.length, 2);
  assert.equal(parseTool(5).verdict, 'VALID');
  assert.equal(parseTool(6).current_state_manifest, snap);
  assert.equal(parseTool(7).allowed, true);
  assert.equal(parseTool(7).handoff.to_task_id, 'T-02');
  assert.equal(parseTool(8).verdict, 'VALID');
  assert.equal(parseTool(9).verdict, 'VALID');
  assert.equal(parseTool(10).exists, true);
  assert.deepEqual(byId.get(11).result.resources.map((r) => r.uri), [
    'speccoven://tasks',
    'speccoven://last-save-report',
  ]);
  assert.equal(JSON.parse(byId.get(12).result.contents[0].text).exists, true);
  assert.equal(byId.get(13).error.code, -32601);
  assert.equal(responses.at(-2).error.code, -32600);
  assert.equal(responses.at(-1).error.code, -32700);

  // Verify unscoped detection and speccoven_amend via MCP tools/call
  repo.write('src-other/mcp-note.txt', 'added via mcp test\n');
  repo.run();
  const staleAndAmend = [
    { jsonrpc: '2.0', id: 14, method: 'tools/call', params: { name: 'speccoven_verify', arguments: { task_id: 'T-01' } } },
    { jsonrpc: '2.0', id: 15, method: 'tools/call', params: { name: 'speccoven_amend', arguments: { task_id: 'T-01', paths: ['src-other/mcp-note.txt'], approved_by: 'Owner', reason: 'Approve note' } } },
    { jsonrpc: '2.0', id: 16, method: 'tools/call', params: { name: 'speccoven_verify', arguments: { task_id: 'T-01' } } },
  ].map((r) => JSON.stringify(r)).join('\n') + '\n';
  const staleRun = spawnSync(process.execPath, [mcpWrapper], { cwd: repo.root, encoding: 'utf8', input: staleAndAmend });
  assert.equal(staleRun.status, 0);
  const [unscopedResp, amendResp, clearedResp] = staleRun.stdout.trim().split('\n').map((line) => JSON.parse(line));
  assert.equal(JSON.parse(unscopedResp.result.content[0].text).verdict, 'UNSCOPED_EDIT');
  assert.equal(JSON.parse(amendResp.result.content[0].text).amendment.amendment_id, 'A-01');
  assert.equal(JSON.parse(clearedResp.result.content[0].text).verdict, 'VALID');
});

test('seal exports a self-verifying SVG replayed by CLI and detects metadata tampering', (t) => {
  const repo = fixture(t);
  repo.run();
  const sealed = repo.cli(['seal', '--task', 'T-01']).json;
  assert.equal(sealed.verdict, 'VALID');
  assert.equal(sealed.seal_path, '.speccoven/out/T-01/forensic-seal.svg');
  const svgText = repo.read(sealed.seal_path);
  assert.match(svgText, /<metadata id="speccoven-proof">/);

  const outsideDir = mkdtempSync(join(testOutput, 'seal-outside-'));
  t.after(() => rmSync(outsideDir, { recursive: true, force: true }));
  const replayed = repo.cli(['replay', '--seal', join(repo.root, sealed.seal_path)], 0, { cwd: outsideDir }).json;
  assert.equal(replayed.verdict, 'VALID');

  // Symlinked parent directory (like macOS /tmp -> /private/tmp) works while direct file symlinks reject
  const linkDir = join(outsideDir, 'symlink-parent');
  symlinkSync(join(repo.root, '.speccoven/out/T-01'), linkDir);
  const viaSymlinkParent = repo.cli(['replay', '--seal', join(linkDir, 'forensic-seal.svg')], 0, { cwd: outsideDir }).json;
  assert.equal(viaSymlinkParent.verdict, 'VALID');

  const directFileLink = join(outsideDir, 'linked-seal.svg');
  symlinkSync(join(repo.root, sealed.seal_path), directFileLink);
  assert.equal(repo.cli(['replay', '--seal', directFileLink], 2, { cwd: outsideDir }).json.verdict, 'INVALID_INPUT');

  // Tamper the manifest digest (final occurrence) inside SVG metadata -> must verify STALE_EVIDENCE
  const digest = (source) => createHash('sha256').update(source).digest('hex');
  const oldHex = digest(originalSource);
  const newHex = digest(editedSource);
  const lastIdx = svgText.lastIndexOf(oldHex);
  assert.ok(lastIdx !== -1);
  const tamperedSvg = `${svgText.slice(0, lastIdx)}${newHex}${svgText.slice(lastIdx + oldHex.length)}`;
  const customSeal = join(outsideDir, 'tampered.svg');
  writeFileSync(customSeal, tamperedSvg);
  const tamperedReplay = repo.cli(['replay', '--seal', customSeal], 1, { cwd: outsideDir }).json;
  assert.equal(tamperedReplay.verdict, 'STALE_EVIDENCE');
});

test('Kiro shell tampering guard blocks sed/redirection on tasks or receipts while allowing safe reads', (t) => {
  const repo = fixture(t);
  repo.run();
  repo.hook({
    hook_event_name: 'PreToolUse',
    tool_name: 'execute_bash',
    tool_input: { command: `sed -i 's/\\[ \\]/[x]/' ${tasksFile}` },
  }, 2);
  repo.hook({
    hook_event_name: 'PreToolUse',
    tool_name: 'bash',
    tool_input: { cmd: `echo '{}' > ${bundleFile}` },
  }, 2);
  repo.hook({
    hook_event_name: 'PreToolUse',
    tool_name: 'execute_bash',
    tool_input: { command: `cat ${tasksFile}` },
  }, 0);
  repo.hook({
    hook_event_name: 'PreToolUse',
    tool_name: 'execute_bash',
    tool_input: { command: 'npm test' },
  }, 0);
});

test('init rejects cross-spec duplicate task IDs and supports tab indentation and -h', (t) => {
  const repo = fixture(t);
  const dupDir = join(repo.root, '.kiro/specs/dup-spec');
  mkdirSync(dupDir, { recursive: true });
  repo.write('.kiro/specs/dup-spec/tasks.md', '# Dup\n\n- [ ] 1. T-01 Collides\n');
  assert.match(repo.cli(['init', '--spec', 'dup-spec', '--cmd', testCommand], 2).json.error, /already declared/);

  const tabDir = join(repo.root, '.kiro/specs/tab-spec');
  mkdirSync(tabDir, { recursive: true });
  repo.write('.kiro/specs/tab-spec/tasks.md', '# Tab\n\n- [ ] 1. T-20 Tab audit\n\t- `task_type: verification`\n');
  const ok = repo.cli(['init', '--spec', 'tab-spec', '--cmd', testCommand]).json;
  assert.deepEqual(ok.tasks_declared, [{ task_id: 'T-20', task_type: 'verification' }]);

  const helpRes = spawnSync(process.execPath, [executable, 'verify', '-h'], { cwd: repo.root, encoding: 'utf8' });
  assert.equal(helpRes.status, 0);
  assert.match(helpRes.stdout, /speccoven seal/);
});

test('hook rejects direct tool forgery on receipts/policies/hooks, 1> redirection, and symlinked cwd', (t) => {
  const repo = fixture(t);
  repo.run();

  // Direct file-tool forgery attempts must exit 2
  for (const protectedPath of [bundleFile, policyFile, '.kiro/hooks/speccoven.json']) {
    repo.hook({
      hook_event_name: 'PreToolUse',
      tool_name: 'fs_write',
      tool_input: { path: protectedPath, text: '{}' },
    }, 2);
  }

  // Shell bypasses using 1> redirection or node -e against policy/receipts must exit 2
  repo.hook({
    hook_event_name: 'PreToolUse',
    tool_name: 'execute_bash',
    tool_input: { command: `cat /dev/null 1>${tasksFile}` },
  }, 2);
  repo.hook({
    hook_event_name: 'PreToolUse',
    tool_name: 'execute_bash',
    tool_input: { command: `node -e "console.log(1)" > ${policyFile}` },
  }, 2);

  // Symlinked workspace cwd still resolves to the repository root and blocks stale [x]
  repo.write('src/greet.js', editedSource);
  const symParent = mkdtempSync(join(testOutput, 'sym-hook-'));
  t.after(() => rmSync(symParent, { recursive: true, force: true }));
  const linkedRepo = join(symParent, 'repo-link');
  symlinkSync(repo.root, linkedRepo);
  const hookBin = join(process.cwd(), 'bin/kiro-hook.js');
  const payload = JSON.stringify({
    hook_event_name: 'PreToolUse',
    tool_name: 'str_replace',
    tool_input: { path: tasksFile, old_str: '- [ ] 1. T-01', new_str: '- [x] 1. T-01' },
  });
  const symRes = spawnSync(process.execPath, [hookBin], { cwd: linkedRepo, input: payload, encoding: 'utf8' });
  assert.equal(symRes.status, 2);

  // speccoven seal --out works when parent directory traverses a symlink (while rejecting symlinked file targets)
  repo.write('src/greet.js', originalSource);
  repo.run();
  const outViaSym = join(symParent, 'seal-dir');
  mkdirSync(join(symParent, 'real-dir'));
  symlinkSync(join(symParent, 'real-dir'), outViaSym);
  const sealedOut = repo.cli(['seal', '--task', 'T-01', '--out', join(outViaSym, 'my-seal.svg')]).json;
  assert.equal(sealedOut.verdict, 'VALID');
  assert.ok(existsSync(join(symParent, 'real-dir', 'my-seal.svg')));
});

test('verify and replay support --pretty Unicode card output alongside archival paper notary SVG seals', (t) => {
  const repo = fixture(t);
  repo.run();

  const sealRes = repo.cli(['seal', '--task', 'T-01']).json;
  const sealSvg = readFileSync(join(repo.root, sealRes.seal_path), 'utf8');
  assert.match(sealSvg, /#FAF8F4/);
  assert.match(sealSvg, /NOTARY SEAL/);

  const replayPretty = spawnSync(process.execPath, [executable, 'replay', '--seal', sealRes.seal_path, '--pretty'], {
    cwd: repo.root,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  });
  assert.equal(replayPretty.status, 0);
  assert.match(replayPretty.stdout, /SPECCOVEN · VALID/);
  assert.match(replayPretty.stdout, /EXIT 0/);

  repo.write('src/greet.js', editedSource);
  const stalePretty = spawnSync(process.execPath, [executable, 'verify', '--task', 'T-01', '--pretty'], {
    cwd: repo.root,
    encoding: 'utf8',
    env: { ...process.env, NO_COLOR: '1' },
  });
  assert.equal(stalePretty.status, 1);
  assert.match(stalePretty.stdout, /SPECCOVEN · STALE_EVIDENCE/);
  assert.match(stalePretty.stdout, /Drift:\s+src\/greet\.js/);
  assert.match(stalePretty.stdout, /EXIT 1/);

  // Default verify stays strict JSON
  assert.equal(repo.cli(['verify', '--task', 'T-01'], 1).json.verdict, 'STALE_EVIDENCE');
});

test('evaluateShellGuard and Kiro hook block obfuscated bypasses while keeping reads allowed', (t) => {
  const managed = ['.kiro/specs/fixture/tasks.md'];
  const bypasses = [
    "sed -i 's/\\[ \\]/\\[x\\]/' .kiro/specs/fixture/t\\asks.md",
    "sed -i 's/\\[ \\]/\\[x\\]/' .kiro/specs/fixture/'tasks'.md",
    'sed -i "s/x/y/" .kiro//specs/./fixture/tasks.md',
    "sed -i 's/a/b/' .kiro/specs/fixture/task?.md",
    'rm -f .kiro/specs/fixture/tasks.*',
    'rm -rf .speccoven/out',
    'mv .kiro .kiro.bak',
    'git -C . checkout -- .kiro/specs/fixture/tasks.md',
    'node --input-type=module -e "console.log(1)" > .kiro/specs/fixture/tasks.md',
    'gsed -i "s/a/b/" .kiro/specs/fixture/tasks.md',
    'cat src.tmp | sponge .kiro/specs/fixture/task-policy.json',
    'cd .kiro && rm -rf hooks',
    'echo "{}" > .speccoven/out/T-01/evidence-bundle.json',
  ];
  for (const cmd of bypasses) {
    const res = evaluateShellGuard(cmd, managed);
    assert.equal(res.allowed, false, `Expected shell guard to block: ${cmd}`);
    assert.equal(res.exit_code, 2, `Expected exit 2 for: ${cmd}`);
  }

  const benignReads = [
    'cat .kiro/specs/fixture/tasks.md',
    'git diff .kiro/specs/fixture/tasks.md',
    'ls -la .speccoven/out',
    'node bin/speccoven.js verify --task T-01',
    'sed -n "1,10p" src/auth.js',
  ];
  for (const cmd of benignReads) {
    assert.equal(evaluateShellGuard(cmd, managed).allowed, true, `Expected benign command allowed: ${cmd}`);
  }

  // Kiro/Q CLI fs_write with command: "str_replace" and cwd inside .kiro/
  const repo = fixture(t);
  repo.write(sourceFile, editedSource);
  const hookRes = spawnSync(process.execPath, [hookExecutable], {
    cwd: repo.root,
    encoding: 'utf8',
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'fs_write',
      tool_input: {
        command: 'str_replace',
        path: tasksFile,
        old_str: '- [ ] 1. T-01',
        new_str: '- [x] 1. T-01',
      },
    }),
  });
  assert.equal(hookRes.status, 2);

  const cwdHookRes = spawnSync(process.execPath, [hookExecutable], {
    cwd: join(repo.root, '.kiro', 'specs', 'fixture'),
    encoding: 'utf8',
    input: JSON.stringify({
      hook_event_name: 'PreToolUse',
      tool_name: 'execute_bash',
      tool_input: { command: "sed -i 's/\\[ \\]/\\[x\\]/' tasks.md" },
    }),
  });
  assert.equal(cwdHookRes.status, 2);
});

test('staged-vs-worktree split on an in-scope file fails closed instead of spoofing VALID', (t) => {
  const repo = fixture(t);
  repo.run();
  assert.equal(repo.verify().verdict, 'VALID');
  // Agent edits scoped src/value.js to drifted code, stages it, then reverts working tree (git status = MM)
  repo.write(sourceFile, editedSource);
  repo.git('add', '--', sourceFile);
  repo.write(sourceFile, originalSource);
  const res = repo.cli(['verify', '--task', 'T-01'], 2);
  assert.equal(res.json.verdict, 'INVALID_INPUT');
  assert.match(res.json.error, /Staged index bytes differ from working tree/);
});

test('notary SVG seal selects code files cleanly, handles mode drift, truncation, and XML control chars', (t) => {
  const repo = fixture(t);
  repo.run();
  const sealRes = repo.cli(['seal', '--task', 'T-01']).json;
  const cleanSvg = readFileSync(join(repo.root, sealRes.seal_path), 'utf8');
  assert.match(cleanSvg, /SHA-256<\/text>[\s\S]*package\.json|src\/value\.js/);
  assert.doesNotMatch(cleanSvg, /SHA-256<\/text>[\s\S]*\.kiro\/specs\/fixture\/tasks\.md/);

  // Long unscoped path with XML control characters stays bounded and valid XML
  const bundle = repo.bundle();
  const manifest = captureManifest(repo.root, 'T-01');
  const weirdPath = `src/${'deep-segment/'.repeat(6)}weird\x07file.js`;
  manifest.working_tree_file_hashes.push({ path: weirdPath, mode: '100644', sha256: 'a'.repeat(64) });
  manifest.changed_paths.push(weirdPath);
  const unscopedSvg = renderForensicSealSvg(bundle, manifest);
  const reparsed = extractProofFromSvg(unscopedSvg);
  assert.equal(reparsed.manifest.task_id, 'T-01');
  assert.doesNotMatch(unscopedSvg, /\x07/);

  // Mode-only drift renders MODE row rather than BEFORE/AFTER sha equality
  chmodSync(join(repo.root, sourceFile), 0o755);
  const modeManifest = captureManifest(repo.root, 'T-01');
  const modeSvg = renderForensicSealSvg(bundle, modeManifest);
  assert.match(modeSvg, /100644/);
  assert.match(modeSvg, /100755/);
});

test('pretty formatter prioritizes FAILED over STALE, renders multiple checks, sanitizes newlines, and replay --seal "" fails closed', () => {
  const failingAndStale = {
    task_id: 'T-01',
    task_type: 'code',
    task_checked: false,
    verdict: 'MISSING_EVIDENCE',
    changed_paths: ['src/auth.js'],
    unscoped_paths: [],
    checks: [
      { check_id: 'lint', command: 'npm run lint', status: 'STALE', commit_drift: null, file_drift: [] },
      { check_id: 'test', command: 'node test/auth.js\n#injected', status: 'FAILED', exit_code: 1, signal: null },
    ],
  };
  const card = formatPrettyVerification(failingAndStale, false);
  assert.match(card, /Reason: check test \(FAILED exit 1\)/);
  assert.match(card, /Check:  test -> FAILED/);
  assert.match(card, /Check:  lint -> STALE/);
  for (const row of card.split('\n').slice(1, -1)) {
    if (!row.startsWith('├')) assert.equal(row.length, 66, `Misaligned box row: ${row}`);
  }

  const emptySealRes = spawnSync(process.execPath, [executable, 'replay', '--seal', ''], { encoding: 'utf8' });
  assert.equal(emptySealRes.status, 2);
  assert.match(emptySealRes.stdout, /INVALID_INPUT/);
});

test('MCP server supports resources/templates/list, null tool arguments, and rejects invalid id types cleanly', () => {
  const mcpSession = spawnSync(process.execPath, [mcpWrapper], {
    input: [
      JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'resources/templates/list' }),
      JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'speccoven_last_save_report', arguments: null } }),
      JSON.stringify({ jsonrpc: '2.0', id: { bad: true }, method: 'ping' }),
    ].join('\n') + '\n',
    encoding: 'utf8',
  });
  assert.equal(mcpSession.status, 0);
  const lines = mcpSession.stdout.trim().split('\n').map((line) => JSON.parse(line));
  assert.deepEqual(lines[0].result, { resourceTemplates: [] });
  assert.equal(lines[1].id, 2);
  assert.equal(lines[2].id, null);
  assert.equal(lines[2].error.code, -32600);
});
