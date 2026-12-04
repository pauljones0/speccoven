import { EvidenceInputError, maskCheckboxes } from './core/evidence.js';
import { verifyEvidence } from './core/verify.js';
import {
  detailRow,
  el,
  pulseVerdictBanner,
  renderVerdictIcon,
  setLimbStates,
  sha256Hex,
} from './ui-helpers.js';

const TASKS_FILE = '.kiro/specs/property-fixture/tasks.md';
const BASE_COMMIT = 'a'.repeat(40);
const REQUIRED_CHECK = { check_id: 'test', command: 'npm test' };
const STARTED_AT = '2026-11-28T00:00:00.000Z';
const FINISHED_AT = '2026-11-28T00:00:00.100Z';

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffle(rng, items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function buildDigestCorpus(rng, count) {
  const openTasks = '- [ ] 1. T-01 Sample task\n';
  const closedTasks = '- [x] 1. T-01 Sample task\n';
  const [openSha, closedSha, maskedSha] = await Promise.all([
    sha256Hex(openTasks),
    sha256Hex(closedTasks),
    sha256Hex(maskCheckboxes(openTasks)),
  ]);

  const tasks = [];
  for (let i = 0; i < count; i += 1) {
    const len = nextInt(rng, 16, 96);
    const original = new Uint8Array(len);
    for (let b = 0; b < len; b += 1) original[b] = nextInt(rng, 0, 255);
    const mutated = original.slice();
    const offset = nextInt(rng, 0, len - 1);
    const bit = nextInt(rng, 0, 7);
    mutated[offset] ^= 1 << bit;
    tasks.push({ original, mutated });
  }

  const pairs = await Promise.all(
    tasks.map(async ({ original, mutated }) => {
      const [origSha, mutSha] = await Promise.all([sha256Hex(original), sha256Hex(mutated)]);
      return { origSha, mutSha };
    }),
  );

  return {
    openHash: { path: TASKS_FILE, sha256: openSha, mode: '100644', comparison_sha256: maskedSha },
    closedHash: { path: TASKS_FILE, sha256: closedSha, mode: '100644', comparison_sha256: maskedSha },
    pairs,
  };
}

function makeManifest(corpus, rng, { taskType = 'code', checked = false, amendments = [] } = {}) {
  const fileCount = nextInt(rng, 1, 6);
  const fileEntries = [];
  const chosenIndices = [];
  for (let i = 0; i < fileCount; i += 1) {
    const corpusIdx = nextInt(rng, 0, corpus.pairs.length - 1);
    chosenIndices.push(corpusIdx);
    fileEntries.push({
      path: `src/file-${i}.js`,
      sha256: corpus.pairs[corpusIdx].origSha,
      mode: '100644',
    });
  }
  const taskEntry = checked ? { ...corpus.closedHash } : { ...corpus.openHash };
  return {
    chosenIndices,
    manifest: {
      schema_version: 1,
      tasks_file: TASKS_FILE,
      task_id: 'T-01',
      task_type: taskType,
      git_base_commit: BASE_COMMIT,
      declared_scope: ['src/'],
      approved_scope_amendments: amendments,
      required_checks: [REQUIRED_CHECK],
      commit_sha: BASE_COMMIT,
      changed_paths: [],
      task_checked: checked,
      working_tree_file_hashes: [taskEntry, ...fileEntries],
    },
  };
}

function makeBundle(manifest) {
  const { commit_sha, changed_paths, task_checked, working_tree_file_hashes, ...policy } = manifest;
  const observation = {
    commit_sha,
    changed_paths: [...changed_paths],
    task_checked,
    working_tree_file_hashes: working_tree_file_hashes.map((f) => ({ ...f })),
  };
  return {
    ...policy,
    declared_scope: [...policy.declared_scope],
    approved_scope_amendments: [...policy.approved_scope_amendments],
    required_checks: [...policy.required_checks],
    check_runs: [{
      ...observation,
      working_tree_file_hashes: observation.working_tree_file_hashes.map((f) => ({ ...f })),
      ...REQUIRED_CHECK,
      started_at: STARTED_AT,
      finished_at: FINISHED_AT,
      exit_code: 0,
      signal: null,
      execution_error: null,
      approved_scope_amendments: [...policy.approved_scope_amendments],
      after: observation,
      capture_error: null,
    }],
  };
}

function applyMutation(corpus, chosenIndices, before, rng) {
  const targetIdx = nextInt(rng, 0, chosenIndices.length - 1);
  const targetPath = `src/file-${targetIdx}.js`;
  const mutatedSha = corpus.pairs[chosenIndices[targetIdx]].mutSha;
  return {
    targetPath,
    after: {
      ...before,
      task_checked: true,
      changed_paths: [targetPath],
      working_tree_file_hashes: before.working_tree_file_hashes.map((entry) => {
        if (entry.path === TASKS_FILE) return { ...corpus.closedHash };
        if (entry.path === targetPath) return { path: targetPath, sha256: mutatedSha, mode: '100644' };
        return entry;
      }),
    },
  };
}

async function runSuite(seed, caseCount) {
  const totalStart = performance.now();
  const rng = createRng(seed);
  const corpus = await buildDigestCorpus(rng, 64);

  const timedVerify = (bundle, manifest, acc) => {
    const t0 = performance.now();
    try {
      return verifyEvidence(bundle, manifest);
    } finally {
      acc.ms += performance.now() - t0;
    }
  };

  const specs = [
    {
      id: 'P1',
      requirement: 'EARS 2.2',
      title: 'Post-check byte mutation always stales a watched file',
      runCase(trial, acc) {
        const { chosenIndices, manifest: before } = makeManifest(corpus, rng);
        const bundle = makeBundle(before);
        const baseline = timedVerify(bundle, before, acc);
        assert(baseline.verdict === 'VALID', `Trial ${trial}: expected VALID baseline`);
        const { targetPath, after } = applyMutation(corpus, chosenIndices, before, rng);
        const res = timedVerify(bundle, after, acc);
        assert(res.verdict === 'STALE_EVIDENCE', `Trial ${trial}: expected STALE_EVIDENCE, got ${res.verdict}`);
        assert(res.checks[0].file_drift.length === 1 && res.checks[0].file_drift[0].path === targetPath, `Trial ${trial}: missing drifted path`);
        assert(res.checks[0].file_drift[0].recorded.sha256 !== res.checks[0].file_drift[0].current.sha256, `Trial ${trial}: hashes matched`);
        return res;
      },
    },
    {
      id: 'P2',
      requirement: 'EARS 2.4',
      title: 'Verification task with zero edits always returns VERIFICATION_ONLY_PASS',
      runCase(trial, acc) {
        const checked = rng() >= 0.5;
        const { manifest } = makeManifest(corpus, rng, { taskType: 'verification', checked });
        const res = timedVerify(makeBundle(manifest), manifest, acc);
        assert(res.verdict === 'VERIFICATION_ONLY_PASS', `Trial ${trial}: got ${res.verdict}`);
        assert(res.task_checked === checked, `Trial ${trial}: checkbox mismatch`);
        assert(res.changed_paths.length === 0, `Trial ${trial}: unexpected changed paths`);
        return res;
      },
    },
    {
      id: 'P3',
      requirement: 'EARS 2.5',
      title: 'Scoped edit followed by passing rerun restores VALID and preserves history',
      runCase(trial, acc) {
        const { chosenIndices, manifest: before } = makeManifest(corpus, rng);
        const bundle = makeBundle(before);
        const firstRunCommit = bundle.check_runs[0].commit_sha;
        const { after } = applyMutation(corpus, chosenIndices, before, rng);
        assert(timedVerify(bundle, after, acc).verdict === 'STALE_EVIDENCE', `Trial ${trial}: expected STALE_EVIDENCE before rerun`);
        const rerunBundle = { ...bundle, check_runs: [...bundle.check_runs, ...makeBundle(after).check_runs] };
        const res = timedVerify(rerunBundle, after, acc);
        assert(res.verdict === 'VALID', `Trial ${trial}: expected VALID after rerun`);
        assert(rerunBundle.check_runs[0].commit_sha === firstRunCommit && rerunBundle.check_runs.length === 2, `Trial ${trial}: altered historical run`);
        return res;
      },
    },
    {
      id: 'P4',
      requirement: 'EARS 3.2',
      title: 'Appended owner amendment clears UNSCOPED_EDIT without mutating receipt',
      runCase(trial, acc) {
        const baseAmendment = {
          amendment_id: 'A-01',
          paths: ['docs/baseline.md'],
          approved_by: 'Owner',
          approved_at: STARTED_AT,
          reason: 'Baseline doc scope',
        };
        const { manifest: before } = makeManifest(corpus, rng, { amendments: [baseAmendment] });
        const outsidePath = `notes/change-${nextInt(rng, 1, 9999)}.txt`;
        const pairIdx = nextInt(rng, 0, corpus.pairs.length - 1);
        before.changed_paths.push(outsidePath);
        before.working_tree_file_hashes.push({ path: outsidePath, sha256: corpus.pairs[pairIdx].origSha, mode: '100644' });
        const bundle = makeBundle(before);
        const unscoped = timedVerify(bundle, before, acc);
        assert(unscoped.verdict === 'UNSCOPED_EDIT' && unscoped.unscoped_paths[0] === outsidePath, `Trial ${trial}: expected UNSCOPED_EDIT`);
        const amended = {
          ...before,
          approved_scope_amendments: [
            ...before.approved_scope_amendments,
            {
              amendment_id: 'A-02',
              paths: [outsidePath],
              approved_by: 'Owner',
              approved_at: FINISHED_AT,
              reason: 'Approve observed file',
            },
          ],
        };
        const res = timedVerify(bundle, amended, acc);
        assert(res.verdict === 'VALID' && res.unscoped_paths.length === 0, `Trial ${trial}: expected VALID after approval`);
        assert(bundle.approved_scope_amendments.length === 1, `Trial ${trial}: original bundle mutated`);
        return res;
      },
    },
    {
      id: 'P5',
      requirement: 'EARS 5.6 · 5.7',
      title: 'File order invariance and fail-closed rejection of hostile inputs',
      runCase(trial, acc) {
        const { chosenIndices, manifest: before } = makeManifest(corpus, rng);
        const bundle = makeBundle(before);
        const { after } = applyMutation(corpus, chosenIndices, before, rng);
        const canonical = timedVerify(bundle, after, acc);

        const reorderedManifest = {
          ...after,
          working_tree_file_hashes: shuffle(rng, after.working_tree_file_hashes),
        };
        const reorderedBundle = {
          ...bundle,
          check_runs: [{
            ...bundle.check_runs[0],
            working_tree_file_hashes: shuffle(rng, bundle.check_runs[0].working_tree_file_hashes),
            after: {
              ...bundle.check_runs[0].after,
              working_tree_file_hashes: shuffle(rng, bundle.check_runs[0].after.working_tree_file_hashes),
            },
          }],
        };
        const permuted = timedVerify(reorderedBundle, reorderedManifest, acc);
        assert(permuted.verdict === canonical.verdict && permuted.changed_paths.length === canonical.changed_paths.length, `Trial ${trial}: order changed verdict`);

        const mode = trial % 4;
        const hostile = {
          ...after,
          working_tree_file_hashes: after.working_tree_file_hashes.map((f) => ({ ...f })),
        };
        if (mode === 0) hostile.task_id = 'T-99';
        else if (mode === 1) hostile.working_tree_file_hashes.push(hostile.working_tree_file_hashes[0]);
        else if (mode === 2) hostile.working_tree_file_hashes[0].sha256 = 'badhash';
        else hostile.git_base_commit = 'b'.repeat(40);

        let threw = false;
        try {
          timedVerify(bundle, hostile, acc);
        } catch (err) {
          threw = err instanceof EvidenceInputError;
        }
        assert(threw, `Trial ${trial}: hostile mode ${mode} did not throw EvidenceInputError`);
        return permuted;
      },
    },
  ];

  const results = [];
  for (const spec of specs) {
    let passed = 0;
    let failure = null;
    let witness = null;
    const acc = { ms: 0 };
    for (let trial = 0; trial < caseCount; trial += 1) {
      try {
        const out = spec.runCase(trial, acc);
        passed += 1;
        if (trial === 0) witness = out;
      } catch (error) {
        failure = error instanceof Error ? error.message : String(error);
        break;
      }
    }
    results.push({
      id: spec.id,
      requirement: spec.requirement,
      title: spec.title,
      total: caseCount,
      passed,
      failure,
      evalMs: acc.ms,
      witness,
    });
  }

  return {
    seed,
    caseCount,
    totalCases: caseCount * specs.length,
    totalPassed: results.reduce((sum, item) => sum + item.passed, 0),
    allPassed: results.every((item) => item.passed === item.total && item.failure === null),
    totalWallMs: performance.now() - totalStart,
    evalOnlyMs: results.reduce((sum, item) => sum + item.evalMs, 0),
    results,
  };
}

export function initFuzzer({ onVerdictChange, isTabActive }) {
  const form = document.getElementById('pbt-form');
  const seedInput = document.getElementById('pbt-seed');
  const countSelect = document.getElementById('pbt-count');
  const runBtn = document.getElementById('pbt-run-btn');
  const head = document.getElementById('pbt-result-head');
  const verdictIcon = document.getElementById('pbt-verdict-icon');
  const title = document.getElementById('pbt-result-title');
  const desc = document.getElementById('pbt-result-description');
  const duration = document.getElementById('pbt-duration');
  const summaryStats = document.getElementById('pbt-summary-stats');
  const list = document.getElementById('pbt-property-list');

  if (!runBtn || !list) {
    return { ensureInitialRun: () => {}, getCurrentVerdict: () => null, syncLimbs: () => {} };
  }

  let lastVerdict = null;
  let hasRun = false;

  function syncLimbs() {
    if (!isTabActive?.()) return;
    setLimbStates({
      1: 'idle',
      2: 'idle',
      3: 'idle',
      4: lastVerdict === 'VALID' ? 'pass' : lastVerdict ? 'fault' : 'pulse',
    });
  }

  async function execute() {
    hasRun = true;
    const parsedSeed = Number.parseInt(seedInput.value, 10);
    const seed = Number.isFinite(parsedSeed) && parsedSeed >= 0 ? parsedSeed : 26112801;
    seedInput.value = String(seed);
    const caseCount = Number.parseInt(countSelect.value, 10) || 250;

    runBtn.disabled = true;
    head.dataset.tone = 'neutral';
    renderVerdictIcon(verdictIcon, 'neutral');
    title.textContent = 'Running EARS properties';
    desc.textContent = `Generating ${caseCount * 5} randomized inputs and hashing with Web Crypto SHA-256.`;
    if (isTabActive?.()) setLimbStates({ 1: 'idle', 2: 'idle', 3: 'idle', 4: 'pulse' });

    try {
      const summary = await runSuite(seed, caseCount);
      lastVerdict = summary.allPassed ? 'VALID' : 'UNSCOPED_EDIT';
      const tone = summary.allPassed ? 'good' : 'bad';
      head.dataset.tone = tone;
      renderVerdictIcon(verdictIcon, tone);
      pulseVerdictBanner(head, `${lastVerdict}:${summary.seed}:${summary.totalCases}`);
      title.textContent = summary.allPassed
        ? `ALL ${summary.totalPassed} / ${summary.totalCases} INVARIANTS PASSED`
        : 'PROPERTY COUNTEREXAMPLE FOUND';
      desc.textContent = summary.allPassed
        ? `Seed ${summary.seed} verified 5 EARS-linked properties against the compiled TypeScript evaluator.`
        : 'One or more invariant checks failed. Inspect the failing property below.';
      duration.textContent = `${summary.evalOnlyMs.toFixed(2)} ms eval · ${summary.totalWallMs.toFixed(2)} ms total`;
      duration.hidden = false;

      const casesPerMs = summary.evalOnlyMs > 0
        ? Math.round(summary.totalPassed / summary.evalOnlyMs).toLocaleString('en-US')
        : '—';

      summaryStats.replaceChildren(
        detailRow('Seed', String(summary.seed), true),
        detailRow('Cases per property', `${summary.caseCount} (${summary.totalCases} total)`),
        detailRow('Evaluator time', `${summary.evalOnlyMs.toFixed(2)} ms (${summary.totalWallMs.toFixed(1)} ms wall)`),
        detailRow('Throughput', `${casesPerMs} evals / ms`),
      );

      const cards = summary.results.map((item) => {
        const card = el('article', undefined, `pbt-card${item.failure ? ' pbt-card-fail' : ''}`);
        const cardHead = el('div', undefined, 'pbt-card-head');
        const idGroup = el('div', undefined, 'pbt-card-title');
        idGroup.append(
          el('span', item.id, 'check-id-pill'),
          el('span', item.requirement, 'ears-badge'),
          el('strong', item.title),
        );
        const badge = el(
          'span',
          item.failure ? 'FAILED' : `${item.passed} / ${item.total} PASS`,
          'check-status',
        );
        badge.dataset.status = item.failure ? 'FAILED' : 'PASS';
        cardHead.append(idGroup, badge);

        const bar = el('progress', undefined, 'pbt-bar', {
          max: String(item.total),
          value: String(item.passed),
          'aria-label': `${item.id} pass rate`,
        });

        const meta = el(
          'p',
          item.failure ?? `Completed ${item.passed} randomized cases in ${item.evalMs.toFixed(2)} ms.`,
          'pbt-meta',
        );

        card.append(cardHead, bar, meta);

        if (item.witness) {
          const details = el('details', undefined, 'json-details');
          details.append(
            el('summary', 'Inspect sample witness verdict'),
            el('pre', `${JSON.stringify(item.witness, null, 2)}\n`, 'json-pre'),
          );
          card.append(details);
        }
        return card;
      });

      list.replaceChildren(...cards);
      syncLimbs();
      onVerdictChange?.('fuzzer', lastVerdict);
    } catch (error) {
      lastVerdict = 'UNSCOPED_EDIT';
      head.dataset.tone = 'bad';
      renderVerdictIcon(verdictIcon, 'bad');
      title.textContent = 'FUZZER EXECUTION ERROR';
      desc.textContent = error instanceof Error ? error.message : String(error);
      summaryStats.replaceChildren();
      list.replaceChildren();
      syncLimbs();
      onVerdictChange?.('fuzzer', lastVerdict);
    } finally {
      runBtn.disabled = false;
    }
  }

  if (form) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      void execute();
    });
  } else {
    runBtn.addEventListener('click', () => {
      void execute();
    });
  }

  return {
    ensureInitialRun: () => {
      if (!hasRun) void execute();
    },
    getCurrentVerdict: () => lastVerdict,
    syncLimbs,
  };
}
