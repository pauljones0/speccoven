import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import fc from 'fast-check';
import { verifyEvidence } from '../../../dist/core/verify.js';

const tasksFile = '.kiro/specs/property-fixture/tasks.md';
const commit = 'a'.repeat(40);
const check = { check_id: 'test', command: 'npm test' };
const started = '2026-11-28T00:00:00.000Z';
const finished = '2026-11-28T00:00:00.100Z';
const bytes = fc.uint8Array({ maxLength: 256 });
const fileContents = fc.array(bytes, { minLength: 1, maxLength: 8 });
const mutation = fc.record({ file: fc.nat(), index: fc.nat(), bit: fc.integer({ min: 0, max: 7 }) });

function fileHash(path, contents) {
  return { path, sha256: createHash('sha256').update(contents).digest('hex'), mode: '100644' };
}

function checkboxHash(checked) {
  const open = '- [ ] 1. T-01 Sample task\n';
  return {
    ...fileHash(tasksFile, checked ? open.replace('[ ]', '[x]') : open),
    comparison_sha256: fileHash(tasksFile, open).sha256,
  };
}

function manifest(contents, { taskType = 'code', checked = false, amendments = [] } = {}) {
  return {
    schema_version: 1, tasks_file: tasksFile, task_id: 'T-01', task_type: taskType,
    git_base_commit: commit, declared_scope: ['src/'], approved_scope_amendments: amendments,
    required_checks: [check], commit_sha: commit, changed_paths: [], task_checked: checked,
    working_tree_file_hashes: [checkboxHash(checked), ...contents.map((data, index) => fileHash(`src/file-${index}`, data))],
  };
}

function bundle(current) {
  const { commit_sha, changed_paths, task_checked, working_tree_file_hashes, ...policy } = current;
  const observation = { commit_sha, changed_paths, task_checked, working_tree_file_hashes };
  return {
    ...policy,
    check_runs: [{
      ...observation, ...check, started_at: started, finished_at: finished, exit_code: 0, signal: null,
      execution_error: null, approved_scope_amendments: policy.approved_scope_amendments,
      after: structuredClone(observation), capture_error: null,
    }],
  };
}

function edit(contents, before, change) {
  const fileIndex = change.file % contents.length;
  const path = `src/file-${fileIndex}`;
  const original = contents[fileIndex];
  const modified = original.length ? original.slice() : Uint8Array.of(0);
  const offset = change.index % modified.length;
  modified[offset] ^= 1 << change.bit;
  const currentFile = fileHash(path, modified);
  return {
    ...before, task_checked: true, changed_paths: [path],
    working_tree_file_hashes: before.working_tree_file_hashes.map((file) => {
      if (file.path === tasksFile) return checkboxHash(true);
      return file.path === path ? currentFile : file;
    }),
  };
}

function property(name, seed, specification) {
  test(name, () => fc.assert(specification, {
    numRuns: 1000,
    seed: Number(process.env.FC_SEED ?? seed),
    path: process.env.FC_PATH ?? '',
  }));
}

property('P1 | EARS 2.2 | a post-check byte mutation stales a watched file', 26112801,
  fc.property(fileContents, mutation, (contents, change) => {
    const before = manifest(contents);
    const receipt = bundle(before);
    assert.equal(verifyEvidence(receipt, before).verdict, 'VALID');
    const current = edit(contents, before, change);
    const path = current.changed_paths[0];
    const result = verifyEvidence(receipt, current);
    assert.equal(result.verdict, 'STALE_EVIDENCE');
    assert.equal(result.task_checked, true);
    assert.deepEqual(result.checks[0].file_drift.map((file) => file.path), [path]);
    const [drift] = result.checks[0].file_drift;
    assert.equal(drift.recorded.sha256, before.working_tree_file_hashes.find((file) => file.path === path).sha256);
    assert.equal(drift.current.sha256, current.working_tree_file_hashes.find((file) => file.path === path).sha256);
    assert.notEqual(drift.recorded.sha256, drift.current.sha256);
  }));

property('P2 | EARS 2.4 | verification with zero edits accepts a fresh check', 26112802,
  fc.property(fileContents, fc.boolean(), (contents, checked) => {
    const current = manifest(contents, { taskType: 'verification', checked });
    const result = verifyEvidence(bundle(current), current);
    assert.equal(result.verdict, 'VERIFICATION_ONLY_PASS');
    assert.equal(result.task_checked, checked);
    assert.deepEqual(result.changed_paths, []);
  }));

property('P3 | EARS 2.5 | a scoped edit followed by a passing rerun restores validity', 26112803,
  fc.property(fileContents, mutation, (contents, change) => {
    const before = manifest(contents);
    const receipt = bundle(before);
    const current = edit(contents, before, change);
    assert.equal(verifyEvidence(receipt, current).verdict, 'STALE_EVIDENCE');
    const rerun = { ...receipt, check_runs: [...receipt.check_runs, ...bundle(current).check_runs] };
    assert.equal(verifyEvidence(rerun, current).verdict, 'VALID');
    assert.deepEqual(rerun.check_runs[0], receipt.check_runs[0]);
  }));

property('P4 | EARS 3.2 | an appended approval clears scope without rewriting history', 26112804,
  fc.property(fileContents, bytes, fc.nat(), (contents, outside, id) => {
    const originalApproval = {
      amendment_id: 'A-01', paths: ['docs/baseline.md'], approved_by: 'Owner', approved_at: started,
      reason: 'Existing approval',
    };
    const before = manifest(contents, { amendments: [originalApproval] });
    const path = `notes/change-${id}.txt`;
    before.changed_paths.push(path);
    before.working_tree_file_hashes.push(fileHash(path, outside));
    const receipt = bundle(before);
    const originalReceipt = structuredClone(receipt);
    assert.deepEqual(verifyEvidence(receipt, before).unscoped_paths, [path]);
    assert.equal(verifyEvidence(receipt, before).verdict, 'UNSCOPED_EDIT');
    const after = {
      ...before,
      approved_scope_amendments: [...before.approved_scope_amendments, {
        amendment_id: 'A-02', paths: [path], approved_by: 'Owner', approved_at: finished,
        reason: 'Approve the observed file',
      }],
    };
    const result = verifyEvidence(receipt, after);
    assert.equal(result.verdict, 'VALID');
    assert.deepEqual(result.unscoped_paths, []);
    assert.deepEqual(receipt, originalReceipt);
    assert.equal(verifyEvidence(receipt, before).verdict, 'UNSCOPED_EDIT');
  }));

function permuteWithIndex(items, order) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = order[i % order.length] % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

property('P5 | EARS 6.2 | list order never alters verifyEvidence output', 26112805,
  fc.property(
    fileContents,
    fc.array(fc.nat(), { minLength: 4, maxLength: 16 }),
    fc.boolean(),
    (contents, order, mutate) => {
      const before = manifest(contents);
      const receipt = bundle(before);
      const target = mutate
        ? edit(contents, before, { file: order[0], index: order[1], bit: order[2] % 8 })
        : before;
      const expected = verifyEvidence(receipt, target);
      const shuffledManifest = {
        ...target,
        working_tree_file_hashes: permuteWithIndex(target.working_tree_file_hashes, order),
        changed_paths: permuteWithIndex(target.changed_paths, order),
      };
      const shuffledReceipt = {
        ...receipt,
        check_runs: receipt.check_runs.map((run) => ({
          ...run,
          working_tree_file_hashes: permuteWithIndex(run.working_tree_file_hashes, order.slice(1)),
          changed_paths: permuteWithIndex(run.changed_paths, order.slice(1)),
          after: run.after
            ? {
              ...run.after,
              working_tree_file_hashes: permuteWithIndex(run.after.working_tree_file_hashes, order.slice(2)),
            }
            : null,
        })),
      };
      assert.deepEqual(verifyEvidence(shuffledReceipt, shuffledManifest), expected);
    },
  ));
