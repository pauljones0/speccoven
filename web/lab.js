import {
  compareText,
  effectiveScope,
  isInScope,
  maskCheckboxes,
  parseEvidenceBundle,
  parseManifest,
} from './core/evidence.js';
import { isPassingVerdict, verifyEvidence } from './core/verify.js';
import {
  VERDICT_META,
  detailRow,
  el,
  renderCheckCards,
  renderFileFindings,
  renderJsonInspector,
  renderProvenanceGraph,
  renderScopePanel,
  sha256Hex,
} from './ui-helpers.js';

const TASKS_FILE = '.kiro/specs/demo/tasks.md';
const BASE_COMMIT = '189f131035a4d55f8a0ee8341936405017e11a13';

const INITIAL_FILES = {
  'src/greet.js': "export function greet(name) {\n  return 'Hello, ' + (name || 'world') + '!';\n}\n",
  'test/greet.js': [
    "import { greet } from '../src/greet.js';",
    '',
    'function assertEqual(actual, expected) {',
    '  if (actual !== expected) {',
    '    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);',
    '  }',
    '}',
    '',
    "assertEqual(greet('Kiro'), 'Hello, Kiro!');",
    "if (!greet('').startsWith('Hello, ')) {",
    '  throw new Error(\'Fallback greeting must start with "Hello, "\');',
    '}',
    'console.log(\'PASS greet("Kiro") and fallback greeting\');',
    '',
  ].join('\n'),
  'package.json': `${JSON.stringify({
    name: 'speccoven-specimen',
    version: '1.0.0',
    private: true,
    type: 'module',
    scripts: { test: 'node test/greet.js' },
  }, null, 2)}\n`,
  [TASKS_FILE]: '# Demo tasks\n\n- [ ] 1. T-01 Record evidence for greeting logic\n- [ ] 2. T-02 Verify the existing greeting logic\n',
};

const NODE_ASSERT_SHIM = `
export function ok(value, message) {
  if (!value) throw new Error(message || 'Assertion failed');
}
export function equal(actual, expected, message) {
  if (!Object.is(actual, expected)) {
    throw new Error(message || \`Expected \${JSON.stringify(expected)}, got \${JSON.stringify(actual)}\`);
  }
}
export function strictEqual(actual, expected, message) {
  return equal(actual, expected, message);
}
export default { ok, equal, strictEqual };
`;

const WORKER_RUNNER_SOURCE = `
const logs = [];
const errors = [];
const format = (args) => args.map((item) => {
  if (typeof item === 'string') return item;
  try { return JSON.stringify(item); } catch { return String(item); }
}).join(' ');
console.log = (...args) => logs.push(format(args));
console.info = (...args) => logs.push(format(args));
console.warn = (...args) => errors.push(format(args));
console.error = (...args) => errors.push(format(args));
self.onmessage = async ({ data }) => {
  try {
    await import(data.entryUrl);
    self.postMessage({ exitCode: 0, signal: null, executionError: null, logs, errors });
  } catch (error) {
    const message = error instanceof Error ? (error.stack || error.message) : String(error);
    errors.push(message);
    self.postMessage({ exitCode: 1, signal: null, executionError: null, logs, errors });
  }
};
`;

function resolveVirtualImport(fromPath, specifier) {
  if (specifier === 'node:assert' || specifier === 'node:assert/strict') return '__node_assert__';
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) return null;
  const baseParts = fromPath.split('/').slice(0, -1);
  for (const part of specifier.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') baseParts.pop();
    else baseParts.push(part);
  }
  return baseParts.join('/');
}

async function runTestInWorker(files) {
  const createdUrls = [];
  const registerBlob = (source) => {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
    createdUrls.push(url);
    return url;
  };

  try {
    const assertUrl = registerBlob(NODE_ASSERT_SHIM);
    const moduleUrls = new Map();

    // Register non-test JS modules first so test modules can rewrite imports to blob URLs.
    const jsPaths = [...files.keys()].filter((path) => path.endsWith('.js') || path.endsWith('.mjs')).sort(compareText);
    const nonTestPaths = jsPaths.filter((path) => path !== 'test/greet.js');
    for (const path of nonTestPaths) {
      moduleUrls.set(path, registerBlob(files.get(path)));
    }

    const testSource = files.get('test/greet.js') ?? '';
    const rewrittenTest = testSource.replace(
      /(from\s+|import\s*\(\s*)(['"])([^'"]+)\2/g,
      (full, prefix, quote, specifier) => {
        const target = resolveVirtualImport('test/greet.js', specifier);
        if (target === '__node_assert__') return `${prefix}${quote}${assertUrl}${quote}`;
        if (target && moduleUrls.has(target)) return `${prefix}${quote}${moduleUrls.get(target)}${quote}`;
        return full;
      },
    );
    const entryUrl = registerBlob(rewrittenTest);
    const runnerUrl = registerBlob(WORKER_RUNNER_SOURCE);

    return await new Promise((resolve) => {
      const worker = new Worker(runnerUrl, { type: 'module' });
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        worker.terminate();
        resolve({
          exitCode: null,
          signal: 'SIGKILL',
          executionError: 'Test worker timed out after 2000ms',
          logs: [],
          errors: ['Test worker timed out after 2000ms'],
        });
      }, 2000);

      worker.onmessage = ({ data }) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.terminate();
        resolve(data);
      };

      worker.onerror = (event) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.terminate();
        resolve({
          exitCode: 1,
          signal: null,
          executionError: null,
          logs: [],
          errors: [event.message || 'Worker module syntax or import error'],
        });
      };

      worker.postMessage({ entryUrl });
    });
  } finally {
    for (const url of createdUrls) URL.revokeObjectURL(url);
  }
}

function computeLineDiff(beforeText, afterText) {
  if (beforeText === afterText) return [];
  const splitLines = (text) => {
    if (text === undefined) return [];
    const lines = text.split('\n');
    if (lines.length && lines[lines.length - 1] === '') lines.pop();
    return lines;
  };
  const before = splitLines(beforeText);
  const after = splitLines(afterText);
  let prefix = 0;
  while (prefix < before.length && prefix < after.length && before[prefix] === after[prefix]) prefix += 1;
  let suffix = 0;
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix += 1;
  }
  const diff = [];
  if (prefix > 0) diff.push({ type: 'ctx', text: before[prefix - 1] });
  for (let i = prefix; i < before.length - suffix; i += 1) diff.push({ type: 'del', text: before[i] });
  for (let i = prefix; i < after.length - suffix; i += 1) diff.push({ type: 'add', text: after[i] });
  if (suffix > 0) diff.push({ type: 'ctx', text: before[before.length - suffix] });
  return diff.slice(0, 12);
}

export function initSpecimenLab({ onInspectPair, onVerdictChange }) {
  const root = document.getElementById('panel-lab');
  if (!root) return { getCurrentVerdict: () => null };

  const dom = {
    verdictBanner: document.getElementById('lab-result-head'),
    verdictTitle: document.getElementById('lab-result-title'),
    verdictDesc: document.getElementById('lab-result-description'),
    duration: document.getElementById('lab-evaluation-time'),
    taskDetails: document.getElementById('lab-task-details'),
    provenance: document.getElementById('lab-provenance'),
    scope: document.getElementById('lab-scope'),
    checks: document.getElementById('lab-check-results'),
    fileSection: document.getElementById('lab-file-section'),
    filesList: document.getElementById('lab-file-results'),
    jsonInspector: document.getElementById('lab-json-inspector'),
    fileTree: document.getElementById('lab-file-tree'),
    editorLabel: document.getElementById('lab-editor-path'),
    editor: document.getElementById('lab-editor'),
    editorStatus: document.getElementById('lab-editor-status'),
    taskTypeSelect: document.getElementById('lab-task-type'),
    uncheckBtn: document.getElementById('lab-uncheck-btn'),
    autoDemoBtn: document.getElementById('lab-auto-demo-btn'),
    demoStatus: document.getElementById('lab-demo-status'),
    workerOutput: document.getElementById('lab-worker-log'),
    gateCard: document.getElementById('lab-gate-card'),
    gateSummary: document.getElementById('lab-gate-summary'),
    gateDetails: document.getElementById('lab-gate-details'),
    gateRaw: document.getElementById('lab-gate-raw'),
    handoffCard: document.getElementById('lab-handoff-card'),
    handoffSummary: document.getElementById('lab-handoff-summary'),
    handoffDetails: document.getElementById('lab-handoff-details'),
    handoffRaw: document.getElementById('lab-handoff-raw'),
    amendmentBox: document.getElementById('lab-amendment-box'),
    amendmentPaths: document.getElementById('lab-amendment-paths'),
    amendmentOwner: document.getElementById('lab-amendment-owner'),
    amendmentReason: document.getElementById('lab-amendment-reason'),
    amendmentForm: document.getElementById('lab-amendment-form'),
    downloadBundle: document.getElementById('lab-download-bundle'),
    downloadManifest: document.getElementById('lab-download-manifest'),
    inspectBtn: document.getElementById('lab-inspect-btn'),
  };

  let state;
  let evaluateSequence = 0;
  let demoToken = 0;
  let demoRunning = false;

  function createInitialState(taskType = 'code') {
    const files = new Map(Object.entries(INITIAL_FILES));
    return {
      taskId: 'T-01',
      taskType,
      gitBaseCommit: BASE_COMMIT,
      commitSha: BASE_COMMIT,
      commitCounter: 0,
      declaredScope: ['package.json', 'src/', 'test/'],
      approvedAmendments: [],
      requiredChecks: [{ check_id: 'test', command: 'npm test' }],
      files,
      baseFiles: new Map(Object.entries(INITIAL_FILES)),
      lastRunFiles: new Map(Object.entries(INITIAL_FILES)),
      committedChangedPaths: new Set(),
      lastCheckedSubstantiveTasks: maskCheckboxes(files.get(TASKS_FILE)),
      selectedPath: 'src/greet.js',
      checkRuns: [],
      workerLog: 'Click "1. Run Check" to execute test/greet.js in an isolated ES-module Web Worker.',
      gateEvent: null,
      handoffEvent: null,
      latestBundle: null,
      latestManifest: null,
      latestResult: null,
    };
  }

  function computeChangedPaths() {
    const changed = new Set(state.committedChangedPaths);
    const allPaths = new Set([...state.baseFiles.keys(), ...state.files.keys()]);
    for (const path of allPaths) {
      const current = state.files.get(path);
      const base = state.baseFiles.get(path);
      if (current === base) continue;
      if (path === TASKS_FILE && current !== undefined && base !== undefined) {
        if (maskCheckboxes(current) === maskCheckboxes(base)) continue;
      }
      changed.add(path);
    }
    return [...changed].sort(compareText);
  }

  function currentBinding() {
    return {
      schema_version: 1,
      tasks_file: TASKS_FILE,
      task_id: state.taskId,
      task_type: state.taskType,
      git_base_commit: state.gitBaseCommit,
      declared_scope: [...state.declaredScope].sort(compareText),
      approved_scope_amendments: state.approvedAmendments.map((a) => ({ ...a, paths: [...a.paths] })),
      required_checks: state.requiredChecks,
    };
  }

  async function buildObservation() {
    const binding = currentBinding();
    const changedPaths = computeChangedPaths();
    const scope = effectiveScope(binding);
    const tasksMd = state.files.get(TASKS_FILE) ?? '';
    let taskChecked = false;
    const maskedTasks = maskCheckboxes(tasksMd, (id, isChecked) => {
      if (id === state.taskId) taskChecked = isChecked;
    });

    const watchedPaths = new Set([TASKS_FILE, ...changedPaths]);
    for (const path of state.files.keys()) {
      if (isInScope(path, scope)) watchedPaths.add(path);
    }

    const fileHashes = await Promise.all([...watchedPaths].sort(compareText).map(async (path) => {
      const text = state.files.get(path);
      if (text === undefined) {
        return { path, sha256: null, mode: null };
      }
      const digest = await sha256Hex(text);
      if (path === TASKS_FILE) {
        const maskedDigest = await sha256Hex(maskedTasks);
        return { path, sha256: digest, mode: '100644', comparison_sha256: maskedDigest };
      }
      return { path, sha256: digest, mode: '100644' };
    }));

    return {
      commit_sha: state.commitSha,
      working_tree_file_hashes: fileHashes,
      changed_paths: changedPaths,
      task_checked: taskChecked,
    };
  }

  function renderFileTree() {
    const binding = currentBinding();
    const scope = effectiveScope(binding);
    const changedSet = new Set(computeChangedPaths());
    const paths = [...state.files.keys()].sort(compareText);
    const items = paths.map((path) => {
      const btn = el('button', undefined, `tree-file${path === state.selectedPath ? ' active' : ''}`, {
        type: 'button',
        'data-path': path,
        title: path,
      });
      const inScope = path === TASKS_FILE || isInScope(path, scope);
      const isChanged = changedSet.has(path);
      const dotTone = !inScope ? 'bad' : isChanged ? 'warn' : 'good';
      btn.append(el('span', undefined, `fixture-dot ${dotTone}`), el('code', path));
      if (!inScope) btn.append(el('span', 'unscoped', 'tree-tag tree-tag-bad'));
      else if (isChanged) btn.append(el('span', 'edited', 'tree-tag tree-tag-warn'));
      btn.addEventListener('click', () => {
        state.selectedPath = path;
        syncEditor();
        renderFileTree();
      });
      return btn;
    });
    dom.fileTree.replaceChildren(...items);
  }

  function syncEditor() {
    const content = state.files.get(state.selectedPath) ?? '';
    dom.editorLabel.textContent = state.selectedPath;
    if (dom.editor.value !== content) dom.editor.value = content;
    const isReadonly = state.selectedPath === 'package.json';
    dom.editor.readOnly = isReadonly;
    dom.editorStatus.textContent = isReadonly
      ? 'Read-only policy manifest (npm test -> node test/greet.js).'
      : 'Live edits re-hash via Web Crypto SHA-256 and recompute the verdict immediately.';
  }

  function renderControls(result) {
    const tasksMd = state.files.get(TASKS_FILE) ?? '';
    let isChecked = false;
    maskCheckboxes(tasksMd, (id, checked) => {
      if (id === state.taskId) isChecked = checked;
    });
    dom.uncheckBtn.hidden = !isChecked;
    dom.taskTypeSelect.value = state.taskType;

    dom.workerOutput.textContent = state.workerLog;

    if (state.gateEvent) {
      dom.gateCard.dataset.tone = state.gateEvent.allowed ? 'good' : 'bad';
      dom.gateSummary.replaceChildren(
        el('span', state.gateEvent.allowed ? `ALLOWED · exit 0` : `BLOCKED · exit ${state.gateEvent.exitCode}`, `hook-badge ${state.gateEvent.allowed ? 'hook-badge-good' : 'hook-badge-bad'}`),
        el('span', state.gateEvent.summary, 'hook-summary-text'),
      );
      dom.gateDetails.hidden = !state.gateEvent.raw;
      dom.gateRaw.textContent = state.gateEvent.raw ?? '';
    } else {
      dom.gateCard.dataset.tone = 'neutral';
      dom.gateSummary.replaceChildren(
        el('span', 'READY', 'hook-badge hook-badge-neutral'),
        el('span', 'Click "Try Kiro [x] Gate" to simulate Kiro PreToolUse verification.', 'hook-summary-text'),
      );
      dom.gateDetails.hidden = true;
      dom.gateRaw.textContent = '';
    }

    if (state.handoffEvent) {
      dom.handoffCard.dataset.tone = state.handoffEvent.allowed ? 'good' : 'bad';
      dom.handoffSummary.replaceChildren(
        el('span', state.handoffEvent.allowed ? 'BRIEF EMITTED · exit 0' : `REFUSED · exit ${state.handoffEvent.exitCode}`, `hook-badge ${state.handoffEvent.allowed ? 'hook-badge-good' : 'hook-badge-bad'}`),
        el('span', state.handoffEvent.summary, 'hook-summary-text'),
      );
      dom.handoffDetails.hidden = false;
      dom.handoffRaw.textContent = JSON.stringify(state.handoffEvent.payload, null, 2);
    } else {
      dom.handoffCard.dataset.tone = 'neutral';
      dom.handoffSummary.replaceChildren(
        el('span', 'GATED', 'hook-badge hook-badge-neutral'),
        el('span', 'Handoff T-01 -> T-02 waits for a VALID verdict before emitting a brief.', 'hook-summary-text'),
      );
      dom.handoffDetails.hidden = true;
      dom.handoffRaw.textContent = '';
    }

    const hasUnscoped = result.unscoped_paths.length > 0;
    dom.amendmentBox.hidden = !hasUnscoped;
    if (hasUnscoped) {
      const chips = result.unscoped_paths.map((path) => el('code', path, 'chip chip-bad'));
      dom.amendmentPaths.replaceChildren(...chips);
    } else {
      dom.amendmentPaths.replaceChildren();
    }
  }

  async function refreshEvaluation() {
    const seq = ++evaluateSequence;
    const binding = currentBinding();
    const obs = await buildObservation();
    if (seq !== evaluateSequence) return;

    const rawManifest = { ...binding, ...obs };
    const rawBundle = { ...binding, check_runs: state.checkRuns };
    const manifest = parseManifest(rawManifest);
    const bundle = parseEvidenceBundle(rawBundle);

    const started = performance.now();
    const result = verifyEvidence(bundle, manifest);
    const elapsed = performance.now() - started;

    state.latestBundle = bundle;
    state.latestManifest = manifest;
    state.latestResult = result;

    const meta = VERDICT_META[result.verdict];
    dom.verdictBanner.dataset.tone = meta.tone;
    dom.verdictBanner.dataset.verdict = result.verdict;
    dom.verdictTitle.textContent = result.verdict;
    dom.verdictDesc.textContent = meta.summary;
    dom.duration.textContent = `${elapsed.toFixed(2)} ms · local TS evaluator`;
    dom.duration.hidden = false;

    dom.taskDetails.replaceChildren(
      detailRow('Task', `${result.task_id} · ${result.task_type} · ${result.task_checked ? 'Checked [x]' : 'Open [ ]'}`),
      detailRow('Current HEAD', manifest.commit_sha, true),
      detailRow('Task base', manifest.git_base_commit, true),
    );

    renderProvenanceGraph(dom.provenance, {
      binding,
      bundle,
      manifest,
      result,
      gateEvent: state.gateEvent,
      handoffEvent: state.handoffEvent,
    });
    renderScopePanel(dom.scope, binding, result);
    renderCheckCards(dom.checks, result, bundle);
    const sourceDiffs = new Map();
    const diffCandidates = new Set(result.changed_paths);
    for (const check of result.checks) {
      for (const drift of check.status === 'STALE' ? check.file_drift : check.during_check_drift?.file_drift ?? []) {
        diffCandidates.add(drift.path);
      }
    }
    for (const path of diffCandidates) {
      const prev = state.lastRunFiles.get(path);
      const curr = state.files.get(path);
      if (prev !== curr) {
        const lines = computeLineDiff(prev, curr);
        if (lines.length) sourceDiffs.set(path, lines);
      }
    }
    renderFileFindings(dom.filesList, dom.fileSection, result, manifest, sourceDiffs);
    renderJsonInspector(dom.jsonInspector, bundle, manifest);
    renderFileTree();
    renderControls(result);

    onVerdictChange?.('lab', result.verdict);
  }

  async function runWorkerCheck() {
    const binding = currentBinding();
    const before = await buildObservation();
    state.lastRunFiles = new Map(state.files);
    const startedAt = new Date().toISOString();
    const workerResult = await runTestInWorker(state.files);
    const finishedAt = new Date().toISOString();
    const after = await buildObservation();

    state.lastCheckedSubstantiveTasks = maskCheckboxes(state.files.get(TASKS_FILE) ?? '');

    const lines = [
      `$ npm test  # node test/greet.js (ES-module Web Worker)`,
      ...workerResult.logs,
      ...workerResult.errors.map((err) => `ERR: ${err}`),
      workerResult.executionError
        ? `exit: null (${workerResult.signal}) — ${workerResult.executionError}`
        : `exit: ${workerResult.exitCode}`,
    ];
    state.workerLog = lines.join('\n');

    state.checkRuns.push({
      ...before,
      check_id: 'test',
      command: 'npm test',
      started_at: startedAt,
      finished_at: finishedAt,
      exit_code: workerResult.exitCode,
      signal: workerResult.signal,
      execution_error: workerResult.executionError,
      approved_scope_amendments: binding.approved_scope_amendments,
      after,
      capture_error: null,
    });

    await refreshEvaluation();
  }

  async function triggerKiroGate() {
    await refreshEvaluation();
    const result = state.latestResult;
    const currentTasks = state.files.get(TASKS_FILE) ?? '';
    const currentSubstantive = maskCheckboxes(currentTasks);

    if (currentSubstantive !== state.lastCheckedSubstantiveTasks) {
      const msg = 'Save task text changes and rerun checks before marking a task complete.';
      state.gateEvent = {
        allowed: false,
        exitCode: 2,
        summary: msg,
        raw: `SpecCoven hook error: ${msg}`,
      };
      await refreshEvaluation();
      return;
    }

    if (!isPassingVerdict(result.verdict)) {
      const drifted = result.changed_paths.length ? result.changed_paths.join(', ') : 'missing run';
      state.gateEvent = {
        allowed: false,
        exitCode: 2,
        summary: `${result.verdict} (${drifted}) — tasks.md checkbox left open [ ].`,
        raw: `SpecCoven blocked T-01 (exit 2 — tasks.md unchanged):\n${JSON.stringify(result, null, 2)}`,
      };
      await refreshEvaluation();
      return;
    }

    const updatedTasks = currentTasks.replace(/^- \[[ ]\] (1\. T-01 )/m, '- [x] $1');
    state.files.set(TASKS_FILE, updatedTasks);
    if (state.selectedPath === TASKS_FILE) syncEditor();
    state.gateEvent = {
      allowed: true,
      exitCode: 0,
      summary: `${result.verdict} — T-01 marked [x] without staling receipt.`,
      raw: `SpecCoven allowed T-01: ${result.verdict} (exit 0 — updated tasks.md checkbox to [x] without staling check)`,
    };
    await refreshEvaluation();
  }

  async function triggerHandoff() {
    await refreshEvaluation();
    const result = state.latestResult;
    if (result.verdict !== 'VALID') {
      state.handoffEvent = {
        allowed: false,
        exitCode: 1,
        summary: `Blocked on ${result.verdict} — rerun checks until VALID to unlock T-02.`,
        payload: result,
      };
    } else {
      state.handoffEvent = {
        allowed: true,
        exitCode: 0,
        summary: `Issued T-01 → T-02 brief at commit ${state.latestManifest.commit_sha.slice(0, 7)}.`,
        payload: {
          verdict: result.verdict,
          handoff: {
            from_task_id: 'T-01',
            to_task_id: 'T-02',
            source_commit_sha: state.latestManifest.commit_sha,
            evidence_bundle: '.speccoven/out/T-01/evidence-bundle.json',
            target_tasks_file: TASKS_FILE,
          },
        },
      };
    }
    await refreshEvaluation();
  }

  async function sneakOneLineEdit() {
    const current = state.files.get('src/greet.js') ?? INITIAL_FILES['src/greet.js'];
    let next;
    if (current.includes("'world'")) {
      next = current.replace("'world'", "'friend'");
    } else if (current.includes("'friend'")) {
      next = current.replace("'friend'", "'neighbor'");
    } else {
      next = `${current.trimEnd()}\n// post-test tweak\n`;
    }
    state.files.set('src/greet.js', next);
    state.selectedPath = 'src/greet.js';
    syncEditor();
    await refreshEvaluation();
  }

  async function addUnscopedFile() {
    state.files.set('notes.txt', 'Scratch notes written outside declared_scope.\n');
    state.selectedPath = 'notes.txt';
    syncEditor();
    await refreshEvaluation();
  }

  async function breakTest() {
    const current = state.files.get('src/greet.js') ?? INITIAL_FILES['src/greet.js'];
    const broken = current.includes('Hello, ')
      ? current.replace('Hello, ', 'Howdy, ')
      : "export function greet(name) {\n  return 'Howdy, ' + (name || 'world') + '!';\n}\n";
    state.files.set('src/greet.js', broken);
    state.selectedPath = 'src/greet.js';
    syncEditor();
    await runWorkerCheck();
  }

  async function simulateGitCommit() {
    state.commitCounter += 1;
    const digest = await sha256Hex(`${state.commitSha}:${state.commitCounter}:${computeChangedPaths().join(',')}`);
    state.commitSha = digest.slice(0, 40);
    for (const path of computeChangedPaths()) state.committedChangedPaths.add(path);
    await refreshEvaluation();
  }

  function downloadJson(filename, payload) {
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function cancelAutoDemo(reason) {
    demoToken += 1;
    if (demoRunning) {
      demoRunning = false;
      dom.autoDemoBtn.textContent = '▶ Play Stale-Evidence Demo';
      dom.autoDemoBtn.dataset.active = 'false';
      if (reason) {
        dom.demoStatus.textContent = reason;
        dom.demoStatus.hidden = false;
      }
    }
  }

  async function runAutoDemo() {
    if (demoRunning) {
      cancelAutoDemo('Demo paused.');
      return;
    }
    const token = ++demoToken;
    demoRunning = true;
    dom.autoDemoBtn.textContent = '■ Stop Demo';
    dom.autoDemoBtn.dataset.active = 'true';
    dom.demoStatus.hidden = false;

    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const steps = [
      ['Step 1/6 · Resetting specimen & running Worker check (VALID)...', async () => {
        state = createInitialState('code');
        syncEditor();
        await runWorkerCheck();
      }],
      ['Step 2/6 · Sneaking 1-line edit ("world" -> "friend") -> STALE_EVIDENCE...', sneakOneLineEdit],
      ['Step 3/6 · Agent attempts Kiro [x] edit -> BLOCKED (exit 2)...', triggerKiroGate],
      ['Step 4/6 · Rerunning tests in Web Worker -> VALID restored...', runWorkerCheck],
      ['Step 5/6 · Retrying Kiro [x] edit -> ALLOWED (exit 0)...', triggerKiroGate],
      ['Step 6/6 · Emitting gated handoff brief T-01 -> T-02...', triggerHandoff],
    ];

    try {
      for (let i = 0; i < steps.length; i += 1) {
        if (token !== demoToken) return;
        const [label, fn] = steps[i];
        dom.demoStatus.textContent = label;
        await fn();
        if (token !== demoToken) return;
        if (i < steps.length - 1) await pause(1150);
      }
      if (token === demoToken) {
        demoRunning = false;
        dom.autoDemoBtn.textContent = '▶ Play Stale-Evidence Demo';
        dom.autoDemoBtn.dataset.active = 'false';
        dom.demoStatus.textContent = 'Demo complete — edit src/greet.js directly or reset.';
      }
    } catch {
      if (token === demoToken) cancelAutoDemo('Demo interrupted.');
    }
  }

  dom.editor.addEventListener('input', () => {
    if (dom.editor.readOnly) return;
    cancelAutoDemo();
    dom.demoStatus.hidden = true;
    state.files.set(state.selectedPath, dom.editor.value);
    void refreshEvaluation();
  });

  dom.taskTypeSelect.addEventListener('change', async () => {
    cancelAutoDemo();
    dom.demoStatus.hidden = true;
    const nextType = dom.taskTypeSelect.value === 'verification' ? 'verification' : 'code';
    state = createInitialState(nextType);
    syncEditor();
    await runWorkerCheck();
  });

  dom.uncheckBtn.addEventListener('click', () => {
    cancelAutoDemo();
    const tasksMd = state.files.get(TASKS_FILE) ?? '';
    state.files.set(TASKS_FILE, tasksMd.replace(/^- \[[xX]\] (1\. T-01 )/m, '- [ ] $1'));
    if (state.selectedPath === TASKS_FILE) syncEditor();
    void refreshEvaluation();
  });

  dom.amendmentForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const unscoped = state.latestResult?.unscoped_paths ?? [];
    if (!unscoped.length) return;
    const owner = dom.amendmentOwner.value.trim() || 'Spec owner';
    const reason = dom.amendmentReason.value.trim() || 'Approve observed edit outside initial scope';
    const nextIndex = state.approvedAmendments.length + 1;
    state.approvedAmendments.push({
      amendment_id: `A-${String(nextIndex).padStart(2, '0')}`,
      paths: [...unscoped].sort(compareText),
      approved_by: owner,
      approved_at: new Date().toISOString(),
      reason,
    });
    void refreshEvaluation();
  });

  dom.downloadBundle.addEventListener('click', () => {
    if (state.latestBundle) downloadJson('evidence-bundle.json', state.latestBundle);
  });

  dom.downloadManifest.addEventListener('click', () => {
    if (state.latestManifest) downloadJson('current-state-manifest.json', state.latestManifest);
  });

  dom.inspectBtn.addEventListener('click', () => {
    if (state.latestBundle && state.latestManifest) {
      onInspectPair?.(state.latestBundle, state.latestManifest, 'Live Specimen Lab export');
    }
  });

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-lab-action]');
    if (!button) return;
    const action = button.dataset.labAction;
    if (action === 'auto-demo') {
      void runAutoDemo();
      return;
    }
    cancelAutoDemo();
    dom.demoStatus.hidden = true;
    if (action === 'run-check') void runWorkerCheck();
    else if (action === 'sneak-edit') void sneakOneLineEdit();
    else if (action === 'kiro-gate') void triggerKiroGate();
    else if (action === 'add-unscoped') void addUnscopedFile();
    else if (action === 'break-test') void breakTest();
    else if (action === 'handoff') void triggerHandoff();
    else if (action === 'bump-commit') void simulateGitCommit();
    else if (action === 'reset-lab') {
      state = createInitialState(state.taskType);
      syncEditor();
      void runWorkerCheck();
    }
  });

  state = createInitialState('code');
  syncEditor();
  renderFileTree();
  void runWorkerCheck();

  return {
    getCurrentVerdict: () => state.latestResult?.verdict ?? null,
  };
}
