import { effectiveScope, isInScope, parseEvidenceBundle, parseManifest } from './core/evidence.js';
import { extractProofFromSvg, renderForensicSealSvg } from './core/seal.js';
import { verifyEvidence } from './core/verify.js';
import { initSpecimenLab } from './lab.js';
import { initFuzzer } from './pbt.js';
import {
  VERDICT_META,
  decodeProofHash,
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

const byId = (id) => document.getElementById(id);

const tabButtons = [...document.querySelectorAll('[role="tab"]')];
const tabPanels = [...document.querySelectorAll('[role="tabpanel"]')];

const inputModes = [...document.querySelectorAll('[data-mode]')];
const fixtureInputs = [...document.querySelectorAll('input[name="fixture"]')];
const fixtureNames = new Set(fixtureInputs.map((input) => input.value));

const receiptInput = byId('receipt-file');
const manifestInput = byId('manifest-file');
const dropzone = byId('dropzone');
const dropzonePicker = byId('dropzone-picker');
const dropStatus = byId('drop-status');
const pasteBundle = byId('paste-bundle');
const pasteManifest = byId('paste-manifest');
const pasteVerifyBtn = byId('paste-verify-btn');
const dogfoodList = byId('dogfood-list');
const dogfoodStatus = byId('dogfood-status');

const simulator = byId('simulate');
const simulateTarget = byId('simulate-target');
const simulationNote = byId('simulation-note');
const resultHead = byId('result-head');
const verifierVerdictIcon = byId('verifier-verdict-icon');
const resultTitle = byId('result-title');
const resultDescription = byId('result-description');
const resultDetails = byId('result-details');
const duration = byId('evaluation-time');
const taskDetails = byId('task-details');
const provenance = byId('verifier-provenance');
const scopeBox = byId('verifier-scope');
const checkResults = byId('check-results');
const fileSection = byId('file-section');
const fileResults = byId('file-results');
const jsonInspector = byId('verifier-json-inspector');
const verifierDownloadSeal = byId('verifier-download-seal');
const verifierCopyProof = byId('verifier-copy-proof');

const panelVerifier = byId('panel-verifier');
let activeTab = 'lab';
let mode = 'fixture';
let selectedFixture = 'valid';
let dogfoodEntries = [];
let selectedDogfoodId = null;
let uploadedRawBundle = null;
let uploadedRawManifest = null;
let uploadedLabels = { bundle: null, manifest: null };
let activePair = null;
let currentRendered = null;
let inputRevision = 0;
let evaluationRevision = 0;
let verifierVerdict = null;
let verifierCopyProofTimer = null;
let activePresetSlug = null;

function syncBodyAura(verdict) {
  if (verdict) document.body.dataset.verdict = verdict;
  else delete document.body.dataset.verdict;
}

function syncVerifierLimbs(verdict) {
  if (activeTab !== 'verifier') return;
  if (!verdict) {
    setLimbStates({ 1: 'idle', 2: 'idle', 3: 'idle', 4: 'idle' });
    return;
  }
  const tone = VERDICT_META[verdict]?.tone;
  const faultState = tone === 'bad' ? 'fault' : tone === 'warn' ? 'pulse' : 'pass';
  setLimbStates({ 1: faultState, 2: 'idle', 3: 'idle', 4: 'pass' });
}

const labApi = initSpecimenLab({
  isTabActive: () => activeTab === 'lab',
  onInspectPair: (bundle, manifest, label) => {
    setActiveTab('verifier');
    setInputMode('upload', false);
    activePresetSlug = null;
    if (panelVerifier) panelVerifier.dataset.proofLoaded = 'true';
    uploadedRawBundle = structuredClone(bundle);
    uploadedRawManifest = structuredClone(manifest);
    uploadedLabels = { bundle: `${label} · evidence-bundle.json`, manifest: `${label} · current-state-manifest.json` };
    updateDropStatus();
    void loadCustomPair(uploadedRawBundle, uploadedRawManifest, label);
    window.scrollTo({ top: 0, behavior: 'auto' });
  },
  onVerdictChange: (tab, verdict) => {
    if (activeTab === tab) syncBodyAura(verdict);
  },
});

const fuzzerApi = initFuzzer({
  isTabActive: () => activeTab === 'fuzzer',
  onVerdictChange: (tab, verdict) => {
    if (activeTab === tab) syncBodyAura(verdict);
  },
});

function setActiveTab(name, updateHash = true) {
  if (!['lab', 'verifier', 'fuzzer'].includes(name)) return;
  activeTab = name;
  for (const button of tabButtons) {
    const selected = button.dataset.tab === name;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
  }
  for (const panel of tabPanels) {
    panel.hidden = panel.id !== `panel-${name}`;
  }
  const keepHashRoute = window.location.hash.startsWith('#proof=')
    || window.location.hash.startsWith('#demo=')
    || window.location.hash.startsWith('#fixture=')
    || window.location.hash.startsWith('#dogfood=');
  const queryParams = new URLSearchParams(window.location.search);
  const hasQueryRoute = queryParams.has('demo') || queryParams.has('fixture') || queryParams.has('dogfood');
  if (updateHash && !hasQueryRoute && !(name === 'verifier' && keepHashRoute) && window.location.hash !== `#${name}`) {
    history.replaceState(null, '', `#${name}`);
  }
  if (name === 'fuzzer') {
    fuzzerApi.ensureInitialRun();
    syncBodyAura(fuzzerApi.getCurrentVerdict());
    fuzzerApi.syncLimbs();
  } else if (name === 'verifier') {
    syncBodyAura(verifierVerdict);
    syncVerifierLimbs(verifierVerdict);
  } else {
    syncBodyAura(labApi.getCurrentVerdict());
    labApi.syncLimbs();
  }
}

for (let i = 0; i < tabButtons.length; i += 1) {
  const button = tabButtons[i];
  button.addEventListener('click', () => setActiveTab(button.dataset.tab));
  button.addEventListener('keydown', (event) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (i + 1) % tabButtons.length;
    else if (event.key === 'ArrowLeft') nextIndex = (i - 1 + tabButtons.length) % tabButtons.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabButtons.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const next = tabButtons[nextIndex];
    next.focus();
    setActiveTab(next.dataset.tab);
  });
}

function setHeading(title, description, tone) {
  resultTitle.textContent = title;
  resultDescription.textContent = description;
  resultHead.dataset.tone = tone;
  renderVerdictIcon(verifierVerdictIcon, tone);
}

function showIncomplete(title, description, tone = 'neutral') {
  verifierVerdict = tone === 'bad' ? 'UNSCOPED_EDIT' : null;
  currentRendered = null;
  if (activeTab === 'verifier') {
    syncBodyAura(verifierVerdict);
    syncVerifierLimbs(verifierVerdict);
  }
  delete resultHead.dataset.verdict;
  setHeading(title, description, tone);
  resultDetails.hidden = true;
  duration.hidden = true;
  taskDetails.replaceChildren();
  provenance.replaceChildren();
  scopeBox.replaceChildren();
  checkResults.replaceChildren();
  fileResults.replaceChildren();
  jsonInspector.replaceChildren();
  simulator.disabled = true;
  simulateTarget.disabled = true;
  simulateTarget.replaceChildren();
  simulationNote.textContent = 'Load a valid file pair or Notary Seal SVG to simulate an edit.';
}

function showInputError(error) {
  activePair = undefined;
  simulator.checked = false;
  showIncomplete('Input error', error instanceof Error ? error.message : String(error), 'bad');
}

function editableWatchedFiles(manifest) {
  const scope = effectiveScope(manifest);
  const watched = manifest.working_tree_file_hashes.filter((file) =>
    file.path !== manifest.tasks_file && file.sha256 !== null && isInScope(file.path, scope));
  const preferred = watched.find((file) => file.path.startsWith('src/'));
  if (!preferred) return watched;
  return [preferred, ...watched.filter((file) => file !== preferred)];
}

function populateSimulationTargets(files) {
  const previous = simulateTarget.value;
  const options = files.map((file) => el('option', file.path, undefined, { value: file.path }));
  simulateTarget.replaceChildren(...options);
  if (files.some((file) => file.path === previous)) simulateTarget.value = previous;
  simulateTarget.disabled = files.length === 0;
}

async function simulateEdit(manifest, file) {
  const sha256 = await sha256Hex(`Simulated SpecCoven edit to ${file.path} from ${file.sha256}\n`);
  return {
    ...manifest,
    changed_paths: [...new Set([...manifest.changed_paths, file.path])],
    working_tree_file_hashes: manifest.working_tree_file_hashes.map((entry) =>
      entry.path === file.path ? { ...entry, sha256 } : entry),
  };
}

function renderVerification(result, bundle, manifest, sourceLabel, milliseconds) {
  const meta = VERDICT_META[result.verdict];
  verifierVerdict = result.verdict;
  currentRendered = { bundle, manifest, result };
  if (activeTab === 'verifier') {
    syncBodyAura(verifierVerdict);
    syncVerifierLimbs(verifierVerdict);
  }

  setHeading(result.verdict, meta.summary, meta.tone);
  pulseVerdictBanner(resultHead, `${result.verdict}:${result.task_id}`);
  resultHead.dataset.verdict = result.verdict;
  duration.textContent = `${milliseconds.toFixed(2)} ms · local evaluation`;
  duration.hidden = false;

  taskDetails.replaceChildren(
    detailRow('Task', `${result.task_id} · ${result.task_type} · ${result.task_checked ? 'Checked off' : 'Open'}`),
    detailRow('Input source', sourceLabel),
    detailRow('Current HEAD', manifest.commit_sha, true),
    detailRow('Task base', manifest.git_base_commit, true),
  );

  renderProvenanceGraph(provenance, { binding: manifest, bundle, manifest, result });
  renderScopePanel(scopeBox, manifest, result);
  renderCheckCards(checkResults, result, bundle);
  renderFileFindings(fileResults, fileSection, result, manifest);
  renderJsonInspector(jsonInspector, bundle, manifest);
  resultDetails.hidden = false;
}

async function evaluate() {
  if (!activePair) return;
  const revision = ++evaluationRevision;
  const { bundle, manifest, editableFiles, sourceLabel } = activePair;
  const selectedPath = simulateTarget.value || editableFiles[0]?.path;
  const targetFile = editableFiles.find((file) => file.path === selectedPath) ?? editableFiles[0];
  const simulated = Boolean(simulator.checked && targetFile);

  try {
    const observation = simulated ? await simulateEdit(manifest, targetFile) : manifest;
    if (revision !== evaluationRevision) return;
    const started = performance.now();
    const result = verifyEvidence(bundle, observation);
    const milliseconds = performance.now() - started;

    renderVerification(result, bundle, observation, sourceLabel, milliseconds);
    simulator.disabled = !targetFile;
    if (simulated) {
      if (result.verdict === 'STALE_EVIDENCE') {
        simulationNote.textContent = `Synthetic digest applied to ${targetFile.path} in memory.`;
      } else {
        const affected = result.checks.find((c) => c.status !== 'PASS');
        const checkState = affected ? affected.status : 'unchanged';
        simulationNote.textContent = `Injected synthetic drift on ${targetFile.path} (check status: ${checkState}), while primary verdict remains ${result.verdict} by precedence.`;
      }
    } else {
      simulationNote.textContent = targetFile
        ? `Target watched path: ${targetFile.path}`
        : 'This pair has no editable watched file in scope.';
    }
  } catch (error) {
    if (revision === evaluationRevision) showInputError(error);
  }
}

function fixtureUrl(name, file) {
  return `./fixtures/${name}/${file}`;
}

async function fetchJson(url, label) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${label}.`);
  return response.json();
}

async function readUploadedArtifact(file) {
  const text = await file.text();
  if (file.name.toLowerCase().endsWith('.svg') || text.trimStart().startsWith('<svg') || text.trimStart().startsWith('<?xml')) {
    const { bundle, manifest } = extractProofFromSvg(text);
    return { kind: 'seal', bundle, manifest };
  }
  try {
    return { kind: 'json', data: JSON.parse(text) };
  } catch {
    throw new Error(`${file.name} contains malformed JSON.`);
  }
}

function updateDropStatus() {
  if (uploadedLabels.bundle === 'URL #proof link' && uploadedLabels.manifest === 'URL #proof link') {
    dropStatus.textContent = 'Loaded from #proof permalink — drop files below to replace.';
    return;
  }
  const parts = [];
  if (uploadedLabels.bundle) parts.push(`Bundle: ${uploadedLabels.bundle}`);
  if (uploadedLabels.manifest) parts.push(`Manifest: ${uploadedLabels.manifest}`);
  dropStatus.textContent = parts.length
    ? parts.join(' · ')
    : 'Drop evidence-bundle.json + current-state-manifest.json or a self-verifying .svg seal.';
}

async function loadCustomPair(rawBundle, rawManifest, sourceLabel) {
  const revision = ++inputRevision;
  evaluationRevision += 1;
  activePair = undefined;
  simulator.checked = false;
  try {
    const bundle = parseEvidenceBundle(rawBundle);
    const observation = parseManifest(rawManifest);
    if (revision !== inputRevision) return;
    const editableFiles = editableWatchedFiles(observation);
    populateSimulationTargets(editableFiles);
    activePair = { bundle, manifest: observation, editableFiles, sourceLabel };
    await evaluate();
  } catch (error) {
    if (revision === inputRevision) showInputError(error);
  }
}

async function loadDogfoodIndex() {
  if (dogfoodEntries.length > 0) return dogfoodEntries;
  dogfoodStatus.textContent = 'Loading archived SpecCoven receipts...';
  try {
    const payload = await fetchJson('./dogfood/index.json', 'dogfood receipt index');
    dogfoodEntries = Array.isArray(payload?.entries) ? payload.entries : [];
    if (!dogfoodEntries.length) {
      dogfoodStatus.textContent = 'No archived dogfood receipt pairs found.';
      dogfoodList.replaceChildren();
      return dogfoodEntries;
    }

    selectedDogfoodId = dogfoodEntries[0].id;
    const items = dogfoodEntries.map((entry, idx) => {
      const label = el('label', undefined, 'dogfood-item');
      const radio = el('input', undefined, undefined, {
        type: 'radio',
        name: 'dogfood',
        value: entry.id,
      });
      if (idx === 0) radio.checked = true;
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        selectedDogfoodId = entry.id;
        void loadInputs();
      });
      const tone = VERDICT_META[entry.expected_verdict]?.tone ?? 'neutral';
      const textWrap = el('span', undefined, 'dogfood-text');
      textWrap.append(
        el('strong', `${entry.phase} · ${entry.task_id}`),
        el('span', `${entry.title} (${entry.expected_verdict})`, 'dogfood-sub'),
      );
      label.append(el('span', undefined, `fixture-dot ${tone}`), textWrap, radio);
      return label;
    });

    dogfoodList.replaceChildren(...items);
    dogfoodStatus.textContent = `${dogfoodEntries.length} archived SpecCoven receipt pairs available.`;
    return dogfoodEntries;
  } catch (error) {
    dogfoodStatus.textContent = error instanceof Error ? error.message : 'Failed to load dogfood archive.';
    dogfoodList.replaceChildren();
    throw error;
  }
}

async function loadInputs() {
  const revision = ++inputRevision;
  evaluationRevision += 1;
  activePair = undefined;
  simulator.checked = false;
  if (mode !== 'upload') activePresetSlug = null;

  if (mode === 'upload') {
    if (!uploadedRawBundle || !uploadedRawManifest) {
      showIncomplete('Choose both JSON files or a Seal', 'Select, drop, or paste both JSON artifacts, or drop a self-verifying .svg Notary Seal.');
      return;
    }
    const label = uploadedLabels.bundle?.toLowerCase().endsWith('.svg') ? `Notary Seal (${uploadedLabels.bundle})` : 'Uploaded / pasted JSON';
    await loadCustomPair(uploadedRawBundle, uploadedRawManifest, label);
    return;
  }
  if (panelVerifier) delete panelVerifier.dataset.proofLoaded;

  showIncomplete('Reading inputs', 'Loading the receipt and current-state manifest.');
  try {
    let rawBundle;
    let rawManifest;
    let sourceLabel;

    if (mode === 'fixture') {
      [rawBundle, rawManifest] = await Promise.all([
        fetchJson(fixtureUrl(selectedFixture, 'evidence-bundle.json'), 'evidence-bundle.json'),
        fetchJson(fixtureUrl(selectedFixture, 'current-state-manifest.json'), 'current-state-manifest.json'),
      ]);
      sourceLabel = `CLI fixture (${selectedFixture})`;
    } else {
      const entries = await loadDogfoodIndex();
      if (revision !== inputRevision) return;
      const entry = entries.find((item) => item.id === selectedDogfoodId) ?? entries[0];
      if (!entry) {
        showIncomplete('No dogfood receipts', 'No archived SpecCoven evidence pairs were indexed.');
        return;
      }
      [rawBundle, rawManifest] = await Promise.all([
        fetchJson(entry.bundle, `${entry.id} evidence-bundle.json`),
        fetchJson(entry.manifest, `${entry.id} current-state-manifest.json`),
      ]);
      sourceLabel = `SpecCoven dogfood (${entry.id} @ ${entry.commit_sha.slice(0, 7)})`;
    }

    if (revision !== inputRevision) return;
    const bundle = parseEvidenceBundle(rawBundle);
    const observation = parseManifest(rawManifest);
    const editableFiles = editableWatchedFiles(observation);
    populateSimulationTargets(editableFiles);
    activePair = { bundle, manifest: observation, editableFiles, sourceLabel };
    await evaluate();
  } catch (error) {
    if (revision === inputRevision) showInputError(error);
  }
}

function setInputMode(nextMode, triggerLoad = true) {
  mode = nextMode;
  for (const target of inputModes) target.setAttribute('aria-pressed', String(target.dataset.mode === mode));
  byId('fixture-inputs').hidden = mode !== 'fixture';
  byId('dogfood-inputs').hidden = mode !== 'dogfood';
  byId('upload-inputs').hidden = mode !== 'upload';
  if (triggerLoad) void loadInputs();
}

async function processFileList(files) {
  let nextBundle = uploadedRawBundle;
  let nextManifest = uploadedRawManifest;
  let nextBundleLabel = uploadedLabels.bundle;
  let nextManifestLabel = uploadedLabels.manifest;

  for (const file of files) {
    const artifact = await readUploadedArtifact(file);
    if (artifact.kind === 'seal') {
      nextBundle = artifact.bundle;
      nextManifest = artifact.manifest;
      nextBundleLabel = file.name;
      nextManifestLabel = file.name;
    } else if (artifact.data && typeof artifact.data === 'object' && Array.isArray(artifact.data.check_runs)) {
      nextBundle = artifact.data;
      nextBundleLabel = file.name;
    } else if (artifact.data && typeof artifact.data === 'object' && typeof artifact.data.commit_sha === 'string') {
      nextManifest = artifact.data;
      nextManifestLabel = file.name;
    } else {
      throw new Error(`${file.name} is neither a SpecCoven bundle, current-state manifest, nor Notary Seal.`);
    }
  }

  uploadedRawBundle = nextBundle;
  uploadedRawManifest = nextManifest;
  uploadedLabels = { bundle: nextBundleLabel, manifest: nextManifestLabel };
  activePresetSlug = null;
  updateDropStatus();
  await loadInputs();
}

function parseShortRoute(hashStr, searchStr) {
  const query = new URLSearchParams(searchStr || '');
  const hashParams = hashStr.includes('=') && !hashStr.startsWith('#proof=')
    ? new URLSearchParams(hashStr.replace(/^#/, ''))
    : null;
  const pick = (key) => query.get(key) ?? hashParams?.get(key) ?? null;
  return {
    demo: pick('demo'),
    fixture: pick('fixture'),
    dogfood: pick('dogfood'),
    tab: pick('tab'),
    proof: hashStr.startsWith('#proof=') ? hashStr : null,
  };
}

async function handleRoute(hashStr, searchStr = '') {
  const route = parseShortRoute(hashStr, searchStr);

  if (route.proof) {
    setActiveTab('verifier', false);
    setInputMode('upload', false);
    activePresetSlug = null;
    try {
      const proof = await decodeProofHash(route.proof);
      if (proof) {
        if (panelVerifier) panelVerifier.dataset.proofLoaded = 'true';
        uploadedRawBundle = proof.bundle;
        uploadedRawManifest = proof.manifest;
        uploadedLabels = { bundle: 'URL #proof link', manifest: 'URL #proof link' };
        updateDropStatus();
        await loadCustomPair(proof.bundle, proof.manifest, 'Zero-backend #proof permalink');
      }
    } catch (error) {
      showInputError(error);
    }
    return { loadedVerifier: true };
  }

  if (route.demo === 'stale' || route.demo === 'auth-stale') {
    setActiveTab('verifier', false);
    setInputMode('upload', false);
    activePresetSlug = 'stale';
    try {
      const [rawBundle, rawManifest] = await Promise.all([
        fetchJson(fixtureUrl('auth-stale', 'evidence-bundle.json'), 'auth-stale evidence-bundle.json'),
        fetchJson(fixtureUrl('auth-stale', 'current-state-manifest.json'), 'auth-stale current-state-manifest.json'),
      ]);
      if (panelVerifier) panelVerifier.dataset.proofLoaded = 'true';
      uploadedRawBundle = rawBundle;
      uploadedRawManifest = rawManifest;
      uploadedLabels = { bundle: 'Auth Guard (auth-stale preset)', manifest: 'Auth Guard (auth-stale preset)' };
      updateDropStatus();
      await loadCustomPair(rawBundle, rawManifest, 'Auth Guard STALE_EVIDENCE demo');
    } catch (error) {
      activePresetSlug = null;
      showInputError(error);
    }
    return { loadedVerifier: true };
  }

  if (route.demo === 'lab-stale') {
    setActiveTab('lab', false);
    await labApi.applyStaleDemo();
    return { loadedVerifier: false };
  }

  if (route.fixture && fixtureNames.has(route.fixture)) {
    selectedFixture = route.fixture;
    for (const input of fixtureInputs) input.checked = input.value === selectedFixture;
    byId('receipt-download').href = fixtureUrl(selectedFixture, 'evidence-bundle.json');
    byId('manifest-download').href = fixtureUrl(selectedFixture, 'current-state-manifest.json');
    setActiveTab('verifier', false);
    setInputMode('fixture', false);
    await loadInputs();
    return { loadedVerifier: true };
  }

  if (route.dogfood) {
    setActiveTab('verifier', false);
    setInputMode('dogfood', false);
    try {
      const entries = await loadDogfoodIndex();
      const matched = entries.find((entry) => entry.id === route.dogfood);
      if (matched) {
        selectedDogfoodId = matched.id;
        for (const radio of dogfoodList.querySelectorAll('input[name="dogfood"]')) {
          radio.checked = radio.value === matched.id;
        }
      }
      await loadInputs();
    } catch (error) {
      showInputError(error);
    }
    return { loadedVerifier: true };
  }

  const tabName = route.tab ?? hashStr.slice(1);
  if (['lab', 'verifier', 'fuzzer'].includes(tabName)) {
    setActiveTab(tabName, false);
  } else {
    setActiveTab('lab', true);
  }
  return { loadedVerifier: false };
}

for (const button of inputModes) {
  button.addEventListener('click', () => {
    if (mode === button.dataset.mode) return;
    setInputMode(button.dataset.mode, true);
  });
}

for (const input of fixtureInputs) {
  input.addEventListener('change', () => {
    if (!input.checked || !fixtureNames.has(input.value)) return;
    selectedFixture = input.value;
    byId('receipt-download').href = fixtureUrl(selectedFixture, 'evidence-bundle.json');
    byId('manifest-download').href = fixtureUrl(selectedFixture, 'current-state-manifest.json');
    void loadInputs();
  });
}

receiptInput.addEventListener('change', async () => {
  const file = receiptInput.files[0];
  const wasSealPair = Boolean(uploadedLabels.bundle?.toLowerCase().endsWith('.svg') && uploadedLabels.manifest === uploadedLabels.bundle);
  if (!file) {
    uploadedRawBundle = null;
    uploadedLabels.bundle = null;
    if (wasSealPair) {
      uploadedRawManifest = null;
      uploadedLabels.manifest = null;
    }
    updateDropStatus();
    void loadInputs();
    return;
  }
  try {
    const artifact = await readUploadedArtifact(file);
    if (artifact.kind === 'seal') {
      uploadedRawBundle = artifact.bundle;
      uploadedRawManifest = artifact.manifest;
      uploadedLabels = { bundle: file.name, manifest: file.name };
    } else {
      uploadedRawBundle = artifact.data;
      uploadedLabels.bundle = file.name;
      if (wasSealPair) {
        uploadedRawManifest = null;
        uploadedLabels.manifest = null;
      }
    }
    activePresetSlug = null;
    updateDropStatus();
    void loadInputs();
  } catch (error) {
    uploadedRawBundle = null;
    uploadedLabels.bundle = null;
    if (wasSealPair) {
      uploadedRawManifest = null;
      uploadedLabels.manifest = null;
    }
    updateDropStatus();
    showInputError(error);
  }
});

manifestInput.addEventListener('change', async () => {
  const file = manifestInput.files[0];
  const wasSealPair = Boolean(uploadedLabels.bundle?.toLowerCase().endsWith('.svg') && uploadedLabels.manifest === uploadedLabels.bundle);
  if (!file) {
    uploadedRawManifest = null;
    uploadedLabels.manifest = null;
    if (wasSealPair) {
      uploadedRawBundle = null;
      uploadedLabels.bundle = null;
    }
    updateDropStatus();
    void loadInputs();
    return;
  }
  try {
    const artifact = await readUploadedArtifact(file);
    if (artifact.kind === 'seal') {
      uploadedRawBundle = artifact.bundle;
      uploadedRawManifest = artifact.manifest;
      uploadedLabels = { bundle: file.name, manifest: file.name };
    } else {
      uploadedRawManifest = artifact.data;
      uploadedLabels.manifest = file.name;
      if (wasSealPair) {
        uploadedRawBundle = null;
        uploadedLabels.bundle = null;
      }
    }
    activePresetSlug = null;
    updateDropStatus();
    void loadInputs();
  } catch (error) {
    uploadedRawManifest = null;
    uploadedLabels.manifest = null;
    if (wasSealPair) {
      uploadedRawBundle = null;
      uploadedLabels.bundle = null;
    }
    updateDropStatus();
    showInputError(error);
  }
});

dropzone.addEventListener('click', () => dropzonePicker?.click());
dropzone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    dropzonePicker?.click();
  }
});
dropzonePicker?.addEventListener('change', async () => {
  const files = [...(dropzonePicker.files ?? [])];
  if (!files.length) return;
  try {
    await processFileList(files);
  } catch (error) {
    showInputError(error);
  } finally {
    dropzonePicker.value = '';
  }
});

dropzone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropzone.classList.add('dropzone-active');
});

dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('dropzone-active');
});

dropzone.addEventListener('drop', async (event) => {
  event.preventDefault();
  dropzone.classList.remove('dropzone-active');
  const files = [...(event.dataTransfer?.files ?? [])];
  if (!files.length) return;
  try {
    await processFileList(files);
  } catch (error) {
    showInputError(error);
  }
});

pasteVerifyBtn.addEventListener('click', () => {
  try {
    if (!pasteBundle.value.trim() || !pasteManifest.value.trim()) {
      throw new Error('Paste both an evidence bundle JSON and a current-state manifest JSON.');
    }
    let parsedBundle;
    let parsedManifest;
    try {
      parsedBundle = JSON.parse(pasteBundle.value);
    } catch {
      throw new Error('Pasted evidence bundle contains malformed JSON.');
    }
    try {
      parsedManifest = JSON.parse(pasteManifest.value);
    } catch {
      throw new Error('Pasted current-state manifest contains malformed JSON.');
    }
    uploadedRawBundle = parsedBundle;
    uploadedRawManifest = parsedManifest;
    uploadedLabels = { bundle: 'pasted-bundle.json', manifest: 'pasted-manifest.json' };
    activePresetSlug = null;
    updateDropStatus();
    void loadInputs();
  } catch (error) {
    showInputError(error);
  }
});

verifierDownloadSeal?.addEventListener('click', () => {
  if (!currentRendered) return;
  const svg = renderForensicSealSvg(currentRendered.bundle, currentRendered.manifest, currentRendered.result);
  downloadTextFile(
    `speccoven-seal-${currentRendered.result.task_id}-${currentRendered.result.verdict.toLowerCase()}.svg`,
    svg,
    'image/svg+xml',
  );
});

verifierCopyProof?.addEventListener('click', async () => {
  if (!currentRendered) return;
  clearTimeout(verifierCopyProofTimer);
  try {
    const base = `${window.location.origin}${window.location.pathname}`;
    let url;
    let copiedText = 'Copied #proof link';
    if (!simulator.checked && mode === 'fixture') {
      url = `${base}?fixture=${encodeURIComponent(selectedFixture)}`;
      copiedText = 'Copied short link';
    } else if (!simulator.checked && mode === 'dogfood' && selectedDogfoodId) {
      url = `${base}?dogfood=${encodeURIComponent(selectedDogfoodId)}`;
      copiedText = 'Copied short link';
    } else if (!simulator.checked && mode === 'upload' && activePresetSlug === 'stale') {
      url = `${base}?demo=stale`;
      copiedText = 'Copied short link';
    } else {
      const hash = await encodeProofHash(currentRendered.bundle, currentRendered.manifest);
      url = `${base}${hash}`;
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      verifierCopyProof.textContent = copiedText;
      verifierCopyProofTimer = setTimeout(() => { verifierCopyProof.textContent = 'Copy #proof link'; }, 1600);
    } else if (url.includes('#')) {
      window.location.hash = url.slice(url.indexOf('#'));
      verifierCopyProof.textContent = 'Updated URL hash';
      verifierCopyProofTimer = setTimeout(() => { verifierCopyProof.textContent = 'Copy #proof link'; }, 1600);
    } else {
      history.replaceState(null, '', url);
      verifierCopyProof.textContent = 'Updated URL';
      verifierCopyProofTimer = setTimeout(() => { verifierCopyProof.textContent = 'Copy #proof link'; }, 1600);
    }
  } catch {
    verifierCopyProof.textContent = 'Copy unavailable';
    verifierCopyProofTimer = setTimeout(() => { verifierCopyProof.textContent = 'Copy #proof link'; }, 1600);
  }
});

simulator.addEventListener('change', evaluate);
simulateTarget.addEventListener('change', evaluate);
window.addEventListener('hashchange', () => {
  void handleRoute(window.location.hash, window.location.search);
});

async function boot() {
  const outcome = await handleRoute(window.location.hash, window.location.search);
  if (!outcome?.loadedVerifier) {
    await loadInputs();
  }
}

void boot();
