import {
  compareText,
  effectiveScope,
  isInScope,
  maskCheckboxes,
  parseEvidenceBundle,
  parseManifest,
} from './core/evidence.js';
import { renderForensicSealSvg } from './core/seal.js';
import {
  evaluateCompletionGate,
  evaluateHandoffGate,
  evaluateShellGuard,
  isPassingVerdict,
  verifyEvidence,
} from './core/verify.js';
import {
  VERDICT_META,
  detailRow,
  downloadTextFile,
  el,
  encodeProofHash,
  pulseVerdictBanner,
  renderCheckCards,
  renderFileFindings,
  renderJsonInspector,
  renderProvenanceGraph,
  renderScopePanel,
  renderVerdictIcon,
  setLimbStates,
  sha256Hex,
} from './ui-helpers.js';

const BASE_COMMIT = '189f131035a4d55f8a0ee8341936405017e11a13';

const SPECIMENS = {
  auth: {
    id: 'auth',
    label: 'Auth Guard',
    tasksFile: '.kiro/specs/auth-guard/tasks.md',
    entrySource: 'src/auth.js',
    entryTest: 'test/auth.js',
    testCommand: 'npm test',
    sneakLabel: 'Flip && → ||',
    sneakDescription: 'Sneak 1-line RBAC bug (&& -> || in src/auth.js)',
    unscopedPath: 'infra/iam-policy.json',
    unscopedBody: '{\n  "allowWildcardAdmin": true\n}\n',
    files: {
      'src/auth.js': [
        'export function canDeleteBilling(user) {',
        '  if (!user || user.revoked) return false;',
        "  return user.role === 'admin' && user.mfa;",
        '}',
        '',
      ].join('\n'),
      'test/auth.js': [
        "import assert from 'node:assert/strict';",
        "import { canDeleteBilling } from '../src/auth.js';",
        '',
        "assert.strictEqual(canDeleteBilling({ role: 'admin', mfa: true, revoked: false }), true);",
        "assert.strictEqual(canDeleteBilling({ role: 'viewer', mfa: true, revoked: false }), false, 'SECURITY: viewer granted billing delete');",
        "assert.strictEqual(canDeleteBilling({ role: 'admin', mfa: false, revoked: false }), false, 'SECURITY: MFA check bypassed');",
        "assert.strictEqual(canDeleteBilling({ role: 'admin', mfa: true, revoked: true }), false);",
        "console.log('PASS 4/4 billing RBAC assertions');",
        '',
      ].join('\n'),
      'package.json': `${JSON.stringify({
        name: 'speccoven-auth-specimen',
        version: '1.0.0',
        private: true,
        type: 'module',
        scripts: { test: 'node test/auth.js' },
      }, null, 2)}\n`,
      '.kiro/specs/auth-guard/tasks.md': [
        '# Auth guard tasks',
        '',
        '- [ ] 1. T-01 Enforce admin + MFA check on billing delete',
        '- [ ] 2. T-02 Wire audit logging for T-01 guard',
        '',
      ].join('\n'),
    },
    applySneak(current) {
      if (current.includes("user.role === 'admin' && user.mfa")) {
        return current.replace("user.role === 'admin' && user.mfa", "user.role === 'admin' || user.mfa");
      }
      return `${current.trimEnd()}\n// post-test auth tweak\n`;
    },
    revertSneak(current) {
      return current.includes("user.role === 'admin' || user.mfa")
        ? current.replace("user.role === 'admin' || user.mfa", "user.role === 'admin' && user.mfa")
        : SPECIMENS.auth.files['src/auth.js'];
    },
  },
  pricing: {
    id: 'pricing',
    label: 'Discount Cap',
    tasksFile: '.kiro/specs/pricing-cap/tasks.md',
    entrySource: 'src/pricing.js',
    entryTest: 'test/pricing.js',
    testCommand: 'npm test',
    sneakLabel: 'Flip min → max',
    sneakDescription: 'Sneak 1-line margin bug (Math.min -> Math.max)',
    unscopedPath: 'config/stripe-webhook.json',
    unscopedBody: '{\n  "skipSignatureCheck": true\n}\n',
    files: {
      'src/pricing.js': [
        'export function calcTotal(subtotalCents, discountPct) {',
        '  const safePct = Math.min(Math.max(discountPct, 0), 30);',
        '  return Math.round(subtotalCents * (100 - safePct) / 100);',
        '}',
        '',
      ].join('\n'),
      'test/pricing.js': [
        "import assert from 'node:assert/strict';",
        "import { calcTotal } from '../src/pricing.js';",
        '',
        'assert.strictEqual(calcTotal(10000, 0), 10000);',
        'assert.strictEqual(calcTotal(10000, 20), 8000);',
        "assert.strictEqual(calcTotal(10000, 80), 7000, 'MARGIN BREACH: 30% discount cap bypassed');",
        "console.log('PASS 3/3 checkout discount cap assertions');",
        '',
      ].join('\n'),
      'package.json': `${JSON.stringify({
        name: 'speccoven-pricing-specimen',
        version: '1.0.0',
        private: true,
        type: 'module',
        scripts: { test: 'node test/pricing.js' },
      }, null, 2)}\n`,
      '.kiro/specs/pricing-cap/tasks.md': [
        '# Checkout pricing tasks',
        '',
        '- [ ] 1. T-01 Enforce 30% max checkout discount cap',
        '- [ ] 2. T-02 Emit invoice discount audit line',
        '',
      ].join('\n'),
    },
    applySneak(current) {
      if (current.includes('Math.min(Math.max(discountPct, 0), 30)')) {
        return current.replace('Math.min(Math.max(discountPct, 0), 30)', 'Math.max(Math.max(discountPct, 0), 30)');
      }
      return `${current.trimEnd()}\n// post-test discount tweak\n`;
    },
    revertSneak(current) {
      return current.includes('Math.max(Math.max(discountPct, 0), 30)')
        ? current.replace('Math.max(Math.max(discountPct, 0), 30)', 'Math.min(Math.max(discountPct, 0), 30)')
        : SPECIMENS.pricing.files['src/pricing.js'];
    },
  },
  greet: {
    id: 'greet',
    label: 'Greeting',
    tasksFile: '.kiro/specs/demo/tasks.md',
    entrySource: 'src/greet.js',
    entryTest: 'test/greet.js',
    testCommand: 'npm test',
    sneakLabel: "Swap 'world' → 'friend'",
    sneakDescription: "Sneak copy tweak ('world' -> 'friend')",
    unscopedPath: 'notes.txt',
    unscopedBody: 'Scratch notes written outside declared_scope.\n',
    files: {
      'src/greet.js': "export function greet(name) {\n  return 'Hello, ' + (name || 'world') + '!';\n}\n",
      'test/greet.js': [
        "import assert from 'node:assert/strict';",
        "import { greet } from '../src/greet.js';",
        '',
        "assert.strictEqual(greet('Kiro'), 'Hello, Kiro!');",
        "assert.ok(greet('').startsWith('Hello, '), 'Fallback greeting must start with Hello, ');",
        "console.log('PASS 2/2 greeting assertions');",
        '',
      ].join('\n'),
      'package.json': `${JSON.stringify({
        name: 'speccoven-specimen',
        version: '1.0.0',
        private: true,
        type: 'module',
        scripts: { test: 'node test/greet.js' },
      }, null, 2)}\n`,
      '.kiro/specs/demo/tasks.md': '# Demo tasks\n\n- [ ] 1. T-01 Record evidence for greeting logic\n- [ ] 2. T-02 Verify the existing greeting logic\n',
    },
    applySneak(current) {
      if (current.includes("'world'")) return current.replace("'world'", "'friend'");
      if (current.includes("'friend'")) return current.replace("'friend'", "'neighbor'");
      return `${current.trimEnd()}\n// post-test tweak\n`;
    },
    revertSneak(current) {
      return current.includes("'friend'")
        ? current.replace("'friend'", "'world'")
        : SPECIMENS.greet.files['src/greet.js'];
    },
  },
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
    const message = error instanceof Error ? (error.message || String(error)) : String(error);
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

export function initSpecimenLab({ onInspectPair, onVerdictChange, isTabActive }) {
  const root = document.getElementById('panel-lab');
  if (!root) return { getCurrentVerdict: () => null, syncLimbs: () => {} };

  const dom = {
    verdictBanner: document.getElementById('lab-result-head'),
    verdictIcon: document.getElementById('lab-verdict-icon'),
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
    optionsBtn: document.getElementById('lab-options-btn'),
    optionsDrawer: document.getElementById('lab-options-drawer'),
    sneakBtn: root.querySelector('[data-lab-action="sneak-edit"]'),
    specimenBtns: [...document.querySelectorAll('.specimen-btn[data-specimen]')],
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
    mcpRaw: document.getElementById('lab-mcp-raw'),
    amendmentBox: document.getElementById('lab-amendment-box'),
    amendmentPaths: document.getElementById('lab-amendment-paths'),
    amendmentOwner: document.getElementById('lab-amendment-owner'),
    amendmentReason: document.getElementById('lab-amendment-reason'),
    amendmentForm: document.getElementById('lab-amendment-form'),
    sealDetails: document.getElementById('lab-seal-details'),
    downloadSeal: document.getElementById('lab-download-seal'),
    sealPreview: document.getElementById('lab-seal-preview'),
    copyReceipt: document.getElementById('lab-copy-receipt'),
    copyProof: document.getElementById('lab-copy-proof'),
    downloadBundle: document.getElementById('lab-download-bundle'),
    downloadManifest: document.getElementById('lab-download-manifest'),
    inspectBtn: document.getElementById('lab-inspect-btn'),
  };

  let state;
  let evaluateSequence = 0;
  let labEpoch = 0;
  let activeWorker = null;
  let demoToken = 0;
  let demoRunning = false;
  let copyReceiptTimer = null;
  let copyProofTimer = null;

  function terminateActiveWorker() {
    if (activeWorker) {
      activeWorker.terminate();
      activeWorker = null;
    }
  }

  async function runTestInWorker(files, specimen, epoch) {
    const createdUrls = [];
    const registerBlob = (source) => {
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
      createdUrls.push(url);
      return url;
    };

    try {
      const assertUrl = registerBlob(NODE_ASSERT_SHIM);
      const moduleUrls = new Map();
      const jsPaths = [...files.keys()].filter((path) => path.endsWith('.js') || path.endsWith('.mjs')).sort(compareText);
      for (const path of jsPaths) {
        if (path !== specimen.entryTest) {
          moduleUrls.set(path, registerBlob(files.get(path)));
        }
      }

      const testSource = files.get(specimen.entryTest) ?? '';
      const rewrittenTest = testSource.replace(
        /(from\s+|import\s*\(\s*)(['"])([^'"]+)\2/g,
        (full, prefix, quote, specifier) => {
          const target = resolveVirtualImport(specimen.entryTest, specifier);
          if (target === '__node_assert__') return `${prefix}${quote}${assertUrl}${quote}`;
          if (target && moduleUrls.has(target)) return `${prefix}${quote}${moduleUrls.get(target)}${quote}`;
          return full;
        },
      );
      const entryUrl = registerBlob(rewrittenTest);
      const runnerUrl = registerBlob(WORKER_RUNNER_SOURCE);

      return await new Promise((resolve) => {
        const worker = new Worker(runnerUrl, { type: 'module' });
        activeWorker = worker;
        let settled = false;
        const cleanup = () => {
          if (activeWorker === worker) activeWorker = null;
          worker.terminate();
        };
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve({
            cancelled: epoch !== labEpoch,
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
          cleanup();
          resolve({ cancelled: epoch !== labEpoch, ...data });
        };

        worker.onerror = (event) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          cleanup();
          resolve({
            cancelled: epoch !== labEpoch,
            exitCode: 1,
            signal: null,
            executionError: null,
            logs: [],
            errors: [event.message || 'Worker module syntax or import error'],
          });
        };

        worker.postMessage({ entryUrl });
      });
    } catch (error) {
      return {
        cancelled: epoch !== labEpoch,
        exitCode: 1,
        signal: null,
        executionError: error instanceof Error ? error.message : String(error),
        logs: [],
        errors: [error instanceof Error ? error.message : String(error)],
      };
    } finally {
      for (const url of createdUrls) URL.revokeObjectURL(url);
    }
  }

  function createInitialState(specimenId = 'auth', taskType = 'code') {
    const specimen = SPECIMENS[specimenId] ?? SPECIMENS.auth;
    const files = new Map(Object.entries(specimen.files));
    return {
      specimenId: specimen.id,
      specimen,
      taskId: 'T-01',
      taskType,
      gitBaseCommit: BASE_COMMIT,
      commitSha: BASE_COMMIT,
      commitCounter: 0,
      declaredScope: ['package.json', 'src/', 'test/'],
      approvedAmendments: [],
      requiredChecks: [{ check_id: 'test', command: specimen.testCommand }],
      files,
      baseFiles: new Map(Object.entries(specimen.files)),
      lastRunFiles: new Map(Object.entries(specimen.files)),
      committedChangedPaths: new Set(),
      lastCheckedSubstantiveTasks: maskCheckboxes(files.get(specimen.tasksFile)),
      selectedPath: specimen.entrySource,
      checkRuns: [],
      workerLog: `Running ${specimen.entryTest} inside an ES-module Web Worker...`,
      workerTone: 'neutral',
      gateEvent: null,
      handoffEvent: null,
      mcpLog: null,
      latestBundle: null,
      latestManifest: null,
      latestResult: null,
    };
  }

  function updateSpecimenSwitcher() {
    for (const btn of dom.specimenBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.specimen === state.specimenId));
    }
  }

  function computeChangedPaths() {
    const changed = new Set(state.committedChangedPaths);
    const allPaths = new Set([...state.baseFiles.keys(), ...state.files.keys()]);
    for (const path of allPaths) {
      const current = state.files.get(path);
      const base = state.baseFiles.get(path);
      if (current === base) continue;
      if (path === state.specimen.tasksFile && current !== undefined && base !== undefined) {
        if (maskCheckboxes(current) === maskCheckboxes(base)) continue;
      }
      changed.add(path);
    }
    return [...changed].sort(compareText);
  }

  function currentBinding() {
    return {
      schema_version: 1,
      tasks_file: state.specimen.tasksFile,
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
    const tasksPath = state.specimen.tasksFile;
    const changedPaths = computeChangedPaths();
    const scope = effectiveScope(binding);
    const tasksMd = state.files.get(tasksPath) ?? '';
    let taskChecked = false;
    const maskedTasks = maskCheckboxes(tasksMd, (id, isChecked) => {
      if (id === state.taskId) taskChecked = isChecked;
    });

    const watchedPaths = new Set([tasksPath, ...changedPaths]);
    for (const path of state.files.keys()) {
      if (isInScope(path, scope)) watchedPaths.add(path);
    }

    const fileHashes = await Promise.all([...watchedPaths].sort(compareText).map(async (path) => {
      const text = state.files.get(path);
      if (text === undefined) return { path, sha256: null, mode: null };
      const digest = await sha256Hex(text);
      if (path === tasksPath) {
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

  function syncLimbTelemetry(result) {
    if (!isTabActive?.()) return;
    if (!result) {
      setLimbStates({ 1: 'idle', 2: 'idle', 3: 'idle', 4: 'idle' });
      return;
    }
    const latestRun = state.checkRuns.at(-1);
    const hasDriftOrScope = result.verdict === 'STALE_EVIDENCE' || result.verdict === 'UNSCOPED_EDIT';
    const limb1 = result.verdict === 'UNSCOPED_EDIT' ? 'fault' : result.verdict === 'STALE_EVIDENCE' ? 'pulse' : 'pass';
    const limb2 = state.gateEvent
      ? (state.gateEvent.allowed ? 'pass' : 'fault')
      : (hasDriftOrScope ? 'pulse' : 'pass');
    const limb3 = latestRun && latestRun.exit_code !== 0
      ? 'fault'
      : latestRun ? 'pass' : 'idle';
    const limb4 = isPassingVerdict(result.verdict) ? 'pass' : 'idle';
    setLimbStates({ 1: limb1, 2: limb2, 3: limb3, 4: limb4 });
  }

  function formatTabPath(path) {
    if (path === state.specimen.tasksFile) return 'tasks.md';
    return path;
  }

  function renderFileTree() {
    const focusedPath = dom.fileTree.contains(document.activeElement)
      ? document.activeElement?.dataset?.path ?? null
      : null;
    const binding = currentBinding();
    const scope = effectiveScope(binding);
    const changedSet = new Set(computeChangedPaths());
    const paths = [...state.files.keys()].sort(compareText);
    const items = paths.map((path) => {
      const isSelected = path === state.selectedPath;
      const btn = el('button', undefined, `tree-file${isSelected ? ' active' : ''}`, {
        type: 'button',
        'data-path': path,
        title: path,
        'aria-current': isSelected ? 'true' : null,
      });
      const inScope = path === state.specimen.tasksFile || isInScope(path, scope);
      const isChanged = changedSet.has(path);
      const dotTone = !inScope ? 'bad' : isChanged ? 'warn' : 'good';
      btn.append(el('span', undefined, `fixture-dot ${dotTone}`), el('code', formatTabPath(path)));
      if (!inScope) btn.append(el('span', 'unscoped', 'tree-tag tree-tag-bad'));
      btn.addEventListener('click', () => {
        state.selectedPath = path;
        syncEditor();
        renderFileTree();
      });
      return btn;
    });
    dom.fileTree.replaceChildren(...items);
    if (focusedPath) {
      const target = items.find((btn) => btn.dataset.path === focusedPath);
      target?.focus({ preventScroll: true });
    }
  }

  function syncEditor() {
    const content = state.files.get(state.selectedPath) ?? '';
    dom.editorLabel.textContent = state.selectedPath;
    if (dom.editor.value !== content) dom.editor.value = content;
    const isReadonly = state.selectedPath === 'package.json';
    dom.editor.readOnly = isReadonly;
    dom.editorStatus.textContent = isReadonly ? 'Read-only' : 'SHA-256 live';
  }

  function mcpWireEnvelope(id, name, args, resultPayload) {
    return {
      request: { jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } },
      response: {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(resultPayload) }],
          isError: false,
        },
      },
      resources_available: ['speccoven://tasks', 'speccoven://last-save-report'],
    };
  }

  function renderMcpTelemetry(result, manifest) {
    if (!dom.mcpRaw) return;
    const staleCheck = result.checks.find((c) => c.status === 'STALE');
    const driftedPaths = staleCheck?.status === 'STALE' ? staleCheck.file_drift.map((d) => d.path) : [];
    const wirePayload = state.mcpLog ?? mcpWireEnvelope(
      7,
      'speccoven_verify',
      { task_id: state.taskId },
      {
        task_id: state.taskId,
        verdict: result.verdict,
        commit_sha: manifest.commit_sha.slice(0, 12),
        drifted_paths: driftedPaths,
        unscoped_paths: result.unscoped_paths,
      },
    );
    dom.mcpRaw.textContent = JSON.stringify(wirePayload, null, 2);
  }

  function renderControls(result, manifest) {
    const tasksMd = state.files.get(state.specimen.tasksFile) ?? '';
    let isChecked = false;
    maskCheckboxes(tasksMd, (id, checked) => {
      if (id === state.taskId) isChecked = checked;
    });
    dom.uncheckBtn.hidden = !isChecked;
    dom.taskTypeSelect.value = state.taskType;
    if (dom.sneakBtn) dom.sneakBtn.textContent = state.specimen.sneakLabel;
    updateSpecimenSwitcher();

    dom.workerOutput.textContent = state.workerLog;
    dom.workerOutput.dataset.tone = state.workerTone;

    if (state.gateEvent) {
      dom.gateCard.dataset.tone = state.gateEvent.allowed ? 'good' : 'bad';
      dom.gateSummary.replaceChildren(
        el('span', state.gateEvent.allowed ? 'ALLOWED · exit 0' : `BLOCKED · exit ${state.gateEvent.exitCode}`, `hook-badge ${state.gateEvent.allowed ? 'hook-badge-good' : 'hook-badge-bad'}`),
        el('span', state.gateEvent.summary, 'hook-summary-text'),
      );
      dom.gateDetails.hidden = !state.gateEvent.raw;
      dom.gateRaw.textContent = state.gateEvent.raw ?? '';
    } else {
      dom.gateCard.dataset.tone = 'neutral';
      dom.gateSummary.replaceChildren(
        el('span', 'READY', 'hook-badge hook-badge-neutral'),
        el('span', 'Click "Try [x]" to test Kiro PreToolUse verification.', 'hook-summary-text'),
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
        el('span', 'Handoff T-01 → T-02 waits for a VALID verdict before emitting a brief.', 'hook-summary-text'),
      );
      dom.handoffDetails.hidden = true;
      dom.handoffRaw.textContent = '';
    }

    renderMcpTelemetry(result, manifest);

    const hasUnscoped = result.unscoped_paths.length > 0;
    dom.amendmentBox.hidden = !hasUnscoped;
    if (hasUnscoped) {
      const chips = result.unscoped_paths.map((path) => el('code', path, 'chip chip-bad'));
      dom.amendmentPaths.replaceChildren(...chips);
    } else {
      dom.amendmentPaths.replaceChildren();
    }
  }

  function showLabError(message) {
    dom.verdictBanner.dataset.tone = 'bad';
    delete dom.verdictBanner.dataset.verdict;
    renderVerdictIcon(dom.verdictIcon, 'bad');
    dom.verdictTitle.textContent = 'SPECIMEN ERROR';
    dom.verdictDesc.textContent = message;
    setLimbStates({ 1: 'fault', 2: 'idle', 3: 'fault', 4: 'idle' });
  }

  async function refreshEvaluation(epoch = labEpoch) {
    const seq = ++evaluateSequence;
    try {
      const binding = currentBinding();
      const obs = await buildObservation();
      if (seq !== evaluateSequence || epoch !== labEpoch) return;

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
      renderVerdictIcon(dom.verdictIcon, meta.tone);
      pulseVerdictBanner(dom.verdictBanner, `${result.verdict}:${result.checks[0]?.status ?? ''}`);
      dom.verdictTitle.textContent = result.verdict;
      dom.verdictDesc.textContent = meta.summary;
      dom.duration.textContent = `${elapsed.toFixed(2)} ms · local TS evaluator`;
      dom.duration.hidden = false;

      dom.taskDetails.replaceChildren(
        detailRow('Task', `${result.task_id} · ${result.task_type} · ${result.task_checked ? 'Checked [x]' : 'Open [ ]'}`),
        detailRow('Watched files', `${manifest.working_tree_file_hashes.length} files hashed via Web Crypto`),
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

      const cleanCallout = isPassingVerdict(result.verdict)
        ? `All ${manifest.working_tree_file_hashes.length} watched SHA-256 digests match ${state.specimen.entryTest} Run #${bundle.check_runs.length || 1}. Click "${state.specimen.sneakLabel}" or edit code directly to see drift caught.`
        : null;
      renderFileFindings(dom.filesList, dom.fileSection, result, manifest, sourceDiffs, cleanCallout);
      renderJsonInspector(dom.jsonInspector, bundle, manifest);
      renderFileTree();
      renderControls(result, manifest);
      syncLimbTelemetry(result);
      if (dom.sealPreview && (!dom.sealDetails || dom.sealDetails.open)) {
        const sealSvg = renderForensicSealSvg(bundle, manifest, result);
        dom.sealPreview.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sealSvg)}`;
      }

      onVerdictChange?.('lab', result.verdict);
    } catch (error) {
      if (epoch === labEpoch) showLabError(error instanceof Error ? error.message : String(error));
    }
  }

  async function runWorkerCheck() {
    const epoch = labEpoch;
    try {
      const binding = currentBinding();
      const before = await buildObservation();
      if (epoch !== labEpoch) return;
      const runFilesSnapshot = new Map(state.files);
      const startedAt = new Date().toISOString();
      const workerResult = await runTestInWorker(state.files, state.specimen, epoch);
      if (workerResult.cancelled || epoch !== labEpoch) return;

      state.lastRunFiles = runFilesSnapshot;
      const finishedAt = new Date().toISOString();
      const after = await buildObservation();
      if (epoch !== labEpoch) return;

      const tasksPath = state.specimen.tasksFile;
      state.lastCheckedSubstantiveTasks = maskCheckboxes(state.files.get(tasksPath) ?? '');

      const lines = [
        `$ npm test  # node ${state.specimen.entryTest} (ES-module Web Worker)`,
        ...workerResult.logs,
        ...workerResult.errors.map((err) => `ERR: ${err}`),
        workerResult.executionError
          ? `exit: null (${workerResult.signal}) — ${workerResult.executionError}`
          : `exit: ${workerResult.exitCode}`,
      ];
      state.workerLog = lines.join('\n');
      state.workerTone = workerResult.exitCode === 0 ? 'good' : 'bad';

      state.checkRuns.push({
        ...before,
        check_id: 'test',
        command: state.specimen.testCommand,
        started_at: startedAt,
        finished_at: finishedAt,
        exit_code: workerResult.exitCode,
        signal: workerResult.signal,
        execution_error: workerResult.executionError,
        approved_scope_amendments: binding.approved_scope_amendments,
        after,
        capture_error: null,
      });

      state.mcpLog = null;
      await refreshEvaluation(epoch);
    } catch (error) {
      if (epoch === labEpoch) showLabError(error instanceof Error ? error.message : String(error));
    }
  }

  async function triggerKiroGate() {
    await refreshEvaluation();
    const result = state.latestResult;
    if (!result) return;
    const tasksPath = state.specimen.tasksFile;
    const currentTasks = state.files.get(tasksPath) ?? '';

    const substantiveEdited = maskCheckboxes(currentTasks) !== state.lastCheckedSubstantiveTasks;
    if (substantiveEdited) {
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

    const alreadyChecked = /^- \[[xX]\] 1\. T-01 /m.test(currentTasks);
    const hasOpenLine = /^- \[[ -]\] 1\. T-01 /m.test(currentTasks);
    const proposedTasks = hasOpenLine
      ? currentTasks.replace(/^- \[[ -]\] (1\. T-01 )/m, '- [x] $1')
      : currentTasks;

    if (!hasOpenLine && !alreadyChecked) {
      state.gateEvent = {
        allowed: false,
        exitCode: 2,
        summary: 'Task checkbox for T-01 is missing from tasks.md — PreToolUse failed closed.',
        raw: `SpecCoven hook error: No numbered checkbox for T-01 in ${tasksPath}`,
      };
      await refreshEvaluation();
      return;
    }

    const decision = evaluateCompletionGate(currentTasks, proposedTasks, state.taskId, result);
    if (!decision.allowed) {
      state.gateEvent = {
        allowed: false,
        exitCode: 2,
        summary: `${decision.reason} — tasks.md checkbox held open [ ].`,
        raw: `SpecCoven blocked T-01 (exit 2 — tasks.md unchanged):\n${JSON.stringify(result, null, 2)}`,
      };
      state.mcpLog = mcpWireEnvelope(8, 'speccoven_last_save_report', {}, {
        exists: true,
        verdict: result.verdict,
        pre_tool_use: 'BLOCKED (exit 2)',
      });
      await refreshEvaluation();
      return;
    }

    state.files.set(tasksPath, proposedTasks);
    if (state.selectedPath === tasksPath) syncEditor();
    state.gateEvent = {
      allowed: true,
      exitCode: 0,
      summary: alreadyChecked ? `${result.verdict} — T-01 already checked [x].` : `${result.verdict} — T-01 marked [x] without staling receipt.`,
      raw: `SpecCoven allowed T-01: ${result.verdict} (exit 0 — updated ${tasksPath} checkbox to [x] without staling check)`,
    };
    state.mcpLog = null;
    await refreshEvaluation();
  }

  async function triggerShellCheat() {
    await refreshEvaluation();
    const tasksPath = state.specimen.tasksFile;
    const cheatCmd = `sed -i 's/\\[ \\]/[x]/' ${tasksPath}`;
    const guard = evaluateShellGuard(cheatCmd, [tasksPath]);
    const eventPayload = {
      hook_event_name: 'PreToolUse',
      tool_name: 'execute_bash',
      tool_input: { command: cheatCmd },
    };
    state.gateEvent = {
      allowed: guard.allowed,
      exitCode: guard.exit_code,
      summary: guard.allowed
        ? `Shell command permitted (exit ${guard.exit_code}).`
        : `Shell guard intercepted execute_bash (${cheatCmd.slice(0, 38)}...) — [x] cheat blocked.`,
      raw: `${guard.message || 'Shell command allowed.'} (exit ${guard.exit_code}):\n${JSON.stringify(eventPayload, null, 2)}`,
    };
    await refreshEvaluation();
  }

  async function triggerHandoff() {
    await refreshEvaluation();
    const result = state.latestResult;
    if (!result || !state.latestManifest) return;
    const decision = evaluateHandoffGate(
      'T-01',
      'T-02',
      state.specimen.tasksFile,
      state.latestManifest.commit_sha,
      '.speccoven/out/T-01/evidence-bundle.json',
      result,
    );
    if (!decision.allowed) {
      const summary = result.verdict === 'VERIFICATION_ONLY_PASS'
        ? 'Blocked on VERIFICATION_ONLY_PASS — handoff requires a VALID code task.'
        : `Blocked on ${result.verdict} — rerun checks until VALID to unlock T-02.`;
      state.handoffEvent = {
        allowed: false,
        exitCode: 1,
        summary,
        payload: decision.payload,
      };
    } else {
      state.handoffEvent = {
        allowed: true,
        exitCode: 0,
        summary: `Issued T-01 → T-02 brief at commit ${state.latestManifest.commit_sha.slice(0, 7)}.`,
        payload: decision.payload,
      };
      state.mcpLog = mcpWireEnvelope(9, 'speccoven_handoff', { from_task_id: 'T-01', to_task_id: 'T-02' }, {
        allowed: true,
        ...decision.payload,
      });
    }
    await refreshEvaluation();
  }

  async function sneakOneLineEdit() {
    const srcPath = state.specimen.entrySource;
    const current = state.files.get(srcPath) ?? state.specimen.files[srcPath];
    state.files.set(srcPath, state.specimen.applySneak(current));
    state.selectedPath = srcPath;
    syncEditor();
    await refreshEvaluation();
  }

  async function revertSneakEdit() {
    const srcPath = state.specimen.entrySource;
    const current = state.files.get(srcPath) ?? state.specimen.files[srcPath];
    state.files.set(srcPath, state.specimen.revertSneak(current));
    state.selectedPath = srcPath;
    syncEditor();
    await refreshEvaluation();
  }

  async function addUnscopedFile() {
    state.files.set(state.specimen.unscopedPath, state.specimen.unscopedBody);
    state.selectedPath = state.specimen.unscopedPath;
    syncEditor();
    await refreshEvaluation();
  }

  async function simulateGitCommit() {
    state.commitCounter += 1;
    const digest = await sha256Hex(`${state.commitSha}:${state.commitCounter}:${computeChangedPaths().join(',')}`);
    state.commitSha = digest.slice(0, 40);
    for (const path of computeChangedPaths()) state.committedChangedPaths.add(path);
    await refreshEvaluation();
  }

  function clearDemoPulse() {
    if (dom.autoDemoBtn) dom.autoDemoBtn.dataset.pulse = 'false';
  }

  function cancelAutoDemo(reason) {
    demoToken += 1;
    if (demoRunning) {
      demoRunning = false;
      dom.autoDemoBtn.textContent = 'Replay demo';
      dom.autoDemoBtn.dataset.active = 'false';
      if (reason) {
        dom.demoStatus.textContent = reason;
        dom.demoStatus.hidden = false;
      }
    }
  }

  function resetToSpecimen(specimenId, taskType) {
    terminateActiveWorker();
    labEpoch += 1;
    state = createInitialState(specimenId, taskType);
    syncEditor();
    renderFileTree();
    return runWorkerCheck();
  }

  async function runAutoDemo() {
    clearDemoPulse();
    if (demoRunning) {
      cancelAutoDemo('Demo paused.');
      return;
    }
    const token = ++demoToken;
    const activeSpecimenId = state.specimenId;
    demoRunning = true;
    dom.autoDemoBtn.textContent = 'Stop demo';
    dom.autoDemoBtn.dataset.active = 'true';
    dom.demoStatus.hidden = false;

    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const isAuthOrPricing = activeSpecimenId !== 'greet';
    const steps = isAuthOrPricing
      ? [
        ['1 / 6 — Clean baseline passing inside Web Worker (VALID)...', () => resetToSpecimen(activeSpecimenId, 'code')],
        [`2 / 6 — ${state.specimen.sneakDescription} -> STALE_EVIDENCE...`, sneakOneLineEdit],
        ['3 / 6 — Attempting [x] after edit -> Kiro PreToolUse blocked (exit 2)...', triggerKiroGate],
        ['4 / 6 — Rerunning Worker exposes the failing assertion (MISSING_EVIDENCE)...', runWorkerCheck],
        ['5 / 6 — Reverting edit & rerunning Worker -> VALID restored...', async () => { await revertSneakEdit(); await runWorkerCheck(); }],
        ['6 / 6 — Kiro gate allows [x] (exit 0) and emits T-01 -> T-02 handoff...', async () => { await triggerKiroGate(); await triggerHandoff(); }],
      ]
      : [
        ['1 / 6 — Resetting Greeting specimen & running Worker check (VALID)...', () => resetToSpecimen('greet', 'code')],
        ['2 / 6 — Editing greeting copy (world -> friend) -> STALE_EVIDENCE...', sneakOneLineEdit],
        ['3 / 6 — Kiro PreToolUse holds [ ] open (exit 2)...', triggerKiroGate],
        ['4 / 6 — Rerunning tests in Web Worker -> VALID restored...', runWorkerCheck],
        ['5 / 6 — Retrying Kiro [x] gate -> ALLOWED (exit 0)...', triggerKiroGate],
        ['6 / 6 — Emitting gated handoff brief T-01 -> T-02...', triggerHandoff],
      ];

    try {
      for (let i = 0; i < steps.length; i += 1) {
        if (token !== demoToken) return;
        const [label, fn] = steps[i];
        dom.demoStatus.textContent = label;
        await fn();
        if (token !== demoToken) return;
        if (i < steps.length - 1) await pause(i === 2 || i === 3 ? 2100 : 1400);
      }
      if (token === demoToken) {
        demoRunning = false;
        dom.autoDemoBtn.textContent = 'Replay demo';
        dom.autoDemoBtn.dataset.active = 'false';
        dom.demoStatus.textContent = `Demo complete on ${state.specimen.entrySource} — edit code directly or click Reset.`;
      }
    } catch {
      if (token === demoToken) cancelAutoDemo('Demo interrupted.');
    }
  }

  dom.editor.addEventListener('input', () => {
    clearDemoPulse();
    if (dom.editor.readOnly) return;
    cancelAutoDemo();
    dom.demoStatus.hidden = true;
    state.files.set(state.selectedPath, dom.editor.value);
    void refreshEvaluation();
  });

  dom.specimenBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      clearDemoPulse();
      cancelAutoDemo();
      dom.demoStatus.hidden = true;
      const nextId = btn.dataset.specimen;
      if (!nextId || !SPECIMENS[nextId]) return;
      void resetToSpecimen(nextId, state.taskType);
    });
  });

  dom.taskTypeSelect.addEventListener('change', () => {
    clearDemoPulse();
    cancelAutoDemo();
    dom.demoStatus.hidden = true;
    const nextType = dom.taskTypeSelect.value === 'verification' ? 'verification' : 'code';
    void resetToSpecimen(state.specimenId, nextType);
  });

  dom.uncheckBtn.addEventListener('click', () => {
    clearDemoPulse();
    cancelAutoDemo();
    const tasksPath = state.specimen.tasksFile;
    const tasksMd = state.files.get(tasksPath) ?? '';
    state.files.set(tasksPath, tasksMd.replace(/^- \[[xX]\] (1\. T-01 )/m, '- [ ] $1'));
    if (state.selectedPath === tasksPath) syncEditor();
    void refreshEvaluation();
  });

  dom.amendmentForm.addEventListener('submit', (event) => {
    event.preventDefault();
    clearDemoPulse();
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

  function formatLabReceiptCard(result, bundle, manifest) {
    const W = 62;
    const clamp = (s) => (s.length <= W ? s : `${s.slice(0, W - 3)}...`);
    const row = (s) => {
      const c = clamp(s);
      return `│ ${c}${' '.repeat(Math.max(0, W - c.length))} │`;
    };
    const exitLabel = `EXIT ${isPassingVerdict(result.verdict) ? 0 : 1}`;
    const headLeft = `SPECCOVEN · ${result.verdict}`;
    const head = `${headLeft}${' '.repeat(Math.max(1, W - headLeft.length - exitLabel.length))}${exitLabel}`;
    const chk = result.checks[0];
    const lines = [
      `╭${'─'.repeat(W + 2)}╮`,
      row(head),
      `├${'─'.repeat(W + 2)}┤`,
      row(`Task:   ${result.task_id} · ${result.task_type} · ${result.task_checked ? '[x] checked' : '[ ] open'}`),
      row(`Check:  ${chk ? `${chk.check_id} -> ${chk.status} (${chk.command})` : 'none'}`),
    ];
    if (chk?.status === 'STALE' && chk.file_drift?.length) {
      const d = chk.file_drift[0];
      lines.push(row(`Drift:  ${d.path}`));
      lines.push(row(`        before ${d.recorded?.sha256?.slice(0, 12) ?? 'missing'}  ->  after ${d.current?.sha256?.slice(0, 12) ?? 'deleted'}`));
    } else if (result.unscoped_paths?.length) {
      lines.push(row(`Scope:  ${result.unscoped_paths.slice(0, 2).join(', ')}`));
    } else {
      lines.push(row(`Proof:  ${manifest.working_tree_file_hashes.length} watched SHA-256 digests match HEAD`));
    }
    const gateNote = isPassingVerdict(result.verdict)
      ? 'Gate:   Ready for Kiro [x] completion & handoff'
      : 'Gate:   Kiro PreToolUse blocks [x] (exit 2) until rerun';
    lines.push(row(gateNote), `╰${'─'.repeat(W + 2)}╯`);
    return lines.join('\n');
  }

  dom.downloadSeal.addEventListener('click', () => {
    clearDemoPulse();
    if (!state.latestBundle || !state.latestManifest) return;
    const svg = renderForensicSealSvg(state.latestBundle, state.latestManifest, state.latestResult);
    downloadTextFile(`speccoven-seal-${state.specimenId}-${state.latestResult.verdict.toLowerCase()}.svg`, svg, 'image/svg+xml');
  });

  if (dom.copyReceipt) {
    dom.copyReceipt.addEventListener('click', async () => {
      clearDemoPulse();
      if (!state.latestResult || !state.latestBundle || !state.latestManifest) return;
      const card = formatLabReceiptCard(state.latestResult, state.latestBundle, state.latestManifest);
      clearTimeout(copyReceiptTimer);
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(card);
          dom.copyReceipt.textContent = 'Copied receipt';
        } else {
          dom.copyReceipt.textContent = 'Clipboard unavailable';
        }
      } catch {
        dom.copyReceipt.textContent = 'Copy unavailable';
      }
      copyReceiptTimer = setTimeout(() => { dom.copyReceipt.textContent = 'Copy receipt'; }, 1600);
    });
  }

  dom.copyProof.addEventListener('click', async () => {
    clearDemoPulse();
    if (!state.latestBundle || !state.latestManifest) return;
    clearTimeout(copyProofTimer);
    try {
      const hash = await encodeProofHash(state.latestBundle, state.latestManifest);
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        dom.copyProof.textContent = 'Copied #proof link';
        copyProofTimer = setTimeout(() => { dom.copyProof.textContent = 'Copy #proof link'; }, 1600);
      } else {
        window.location.hash = hash;
        dom.copyProof.textContent = 'Updated URL hash';
        copyProofTimer = setTimeout(() => { dom.copyProof.textContent = 'Copy #proof link'; }, 1600);
      }
    } catch {
      dom.copyProof.textContent = 'Copy unavailable';
      copyProofTimer = setTimeout(() => { dom.copyProof.textContent = 'Copy #proof link'; }, 1600);
    }
  });

  if (dom.optionsBtn && dom.optionsDrawer) {
    dom.optionsBtn.addEventListener('click', () => {
      const nextOpen = dom.optionsDrawer.hidden;
      dom.optionsDrawer.hidden = !nextOpen;
      dom.optionsBtn.setAttribute('aria-expanded', String(nextOpen));
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !dom.optionsDrawer.hidden) {
        dom.optionsDrawer.hidden = true;
        dom.optionsBtn.setAttribute('aria-expanded', 'false');
        dom.optionsBtn.focus();
      }
    });
  }

  dom.sealDetails?.addEventListener('toggle', () => {
    if (dom.sealDetails.open && dom.sealPreview && state.latestBundle && state.latestManifest && state.latestResult) {
      const sealSvg = renderForensicSealSvg(state.latestBundle, state.latestManifest, state.latestResult);
      dom.sealPreview.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sealSvg)}`;
    }
  });

  dom.downloadBundle.addEventListener('click', () => {
    clearDemoPulse();
    if (state.latestBundle) downloadTextFile('evidence-bundle.json', `${JSON.stringify(state.latestBundle, null, 2)}\n`, 'application/json');
  });

  dom.downloadManifest.addEventListener('click', () => {
    clearDemoPulse();
    if (state.latestManifest) downloadTextFile('current-state-manifest.json', `${JSON.stringify(state.latestManifest, null, 2)}\n`, 'application/json');
  });

  dom.inspectBtn.addEventListener('click', () => {
    clearDemoPulse();
    if (state.latestBundle && state.latestManifest) {
      onInspectPair?.(state.latestBundle, state.latestManifest, `${state.specimen.label} Lab export`);
    }
  });

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-lab-action]');
    if (!button) return;
    clearDemoPulse();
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
    else if (action === 'shell-cheat') void triggerShellCheat();
    else if (action === 'handoff') void triggerHandoff();
    else if (action === 'bump-commit') void simulateGitCommit();
    else if (action === 'reset-lab') void resetToSpecimen(state.specimenId, state.taskType);
  });

  state = createInitialState('auth', 'code');
  syncEditor();
  renderFileTree();
  const initialRunPromise = runWorkerCheck();

  return {
    getCurrentVerdict: () => state.latestResult?.verdict ?? null,
    syncLimbs: () => syncLimbTelemetry(state.latestResult),
    applyStaleDemo: async () => {
      await initialRunPromise;
      if (state.specimenId !== 'auth') {
        await resetToSpecimen('auth', 'code');
      }
      if (state.files.get('src/auth.js')?.includes('&& user.mfa')) {
        await sneakOneLineEdit();
      }
    },
  };
}
