import { effectiveScope, isInScope, parseEvidenceBundle, parseManifest } from './core/evidence.js';
import { verifyEvidence } from './core/verify.js';
import { initSpecimenLab } from './lab.js';
import { initFuzzer } from './pbt.js';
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

const byId = (id) => document.getElementById(id);

const tabButtons = [...document.querySelectorAll('[role="tab"]')];
const tabPanels = [...document.querySelectorAll('[role="tabpanel"]')];

const inputModes = [...document.querySelectorAll('[data-mode]')];
const fixtureInputs = [...document.querySelectorAll('input[name="fixture"]')];
const fixtureNames = new Set(fixtureInputs.map((input) => input.value));

const receiptInput = byId('receipt-file');
const manifestInput = byId('manifest-file');
const dropzone = byId('dropzone');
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

let activeTab = 'lab';
let mode = 'fixture';
let selectedFixture = 'valid';
let dogfoodEntries = [];
let selectedDogfoodId = null;
let uploadedRawBundle = null;
let uploadedRawManifest = null;
let uploadedLabels = { bundle: null, manifest: null };
let activePair = null;
let inputRevision = 0;
let evaluationRevision = 0;
let verifierVerdict = null;

function syncBodyAura(verdict) {
  if (verdict) document.body.dataset.verdict = verdict;
  else delete document.body.dataset.verdict;
}

const labApi = initSpecimenLab({
  onInspectPair: (bundle, manifest, label) => {
    setActiveTab('verifier');
    setInputMode('upload', false);
    uploadedRawBundle = structuredClone(bundle);
    uploadedRawManifest = structuredClone(manifest);
    uploadedLabels = { bundle: `${label} · evidence-bundle.json`, manifest: `${label} · current-state-manifest.json` };
    updateDropStatus();
    void loadCustomPair(uploadedRawBundle, uploadedRawManifest, label);
  },
  onVerdictChange: (tab, verdict) => {
    if (activeTab === tab) syncBodyAura(verdict);
  },
});

const fuzzerApi = initFuzzer({
  onVerdictChange: (tab, verdict) => {
    if (activeTab === tab) syncBodyAura(verdict);
  },
});

function setActiveTab(name) {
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
  if (window.location.hash !== `#${name}`) {
    history.replaceState(null, '', `#${name}`);
  }
  if (name === 'fuzzer') {
    fuzzerApi.ensureInitialRun();
    syncBodyAura(fuzzerApi.getCurrentVerdict());
  } else if (name === 'verifier') {
    syncBodyAura(verifierVerdict);
  } else {
    syncBodyAura(labApi.getCurrentVerdict());
  }
}

for (let i = 0; i < tabButtons.length; i += 1) {
  const button = tabButtons[i];
  button.addEventListener('click', () => setActiveTab(button.dataset.tab));
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = tabButtons[(i + delta + tabButtons.length) % tabButtons.length];
    next.focus();
    setActiveTab(next.dataset.tab);
  });
}

function setHeading(title, description, tone) {
  resultTitle.textContent = title;
  resultDescription.textContent = description;
  resultHead.dataset.tone = tone;
}

function showIncomplete(title, description, tone = 'neutral') {
  verifierVerdict = tone === 'bad' ? 'UNSCOPED_EDIT' : null;
  if (activeTab === 'verifier') syncBodyAura(verifierVerdict);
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
  simulationNote.textContent = 'Load a valid file pair to simulate an edit.';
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
  if (activeTab === 'verifier') syncBodyAura(verifierVerdict);

  setHeading(result.verdict, meta.summary, meta.tone);
  resultHead.dataset.verdict = result.verdict;
  duration.textContent = `${milliseconds.toFixed(2)} ms · local evaluation`;
  duration.hidden = false;

  taskDetails.replaceChildren(
    detailRow('Task', `${result.task_id} · ${result.task_type} · ${result.task_checked ? 'Checked off' : 'Open'}`),
    detailRow('Current HEAD', manifest.commit_sha, true),
    detailRow('Task base', manifest.git_base_commit, true),
    detailRow('Input source', sourceLabel),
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
        simulationNote.textContent = `Injected synthetic drift on ${targetFile.path} (check status: STALE), while primary verdict remains ${result.verdict} by precedence.`;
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

async function readFileAsJson(file, label) {
  const text = await file.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label} contains malformed JSON.`);
  }
}

function updateDropStatus() {
  const parts = [];
  if (uploadedLabels.bundle) parts.push(`Bundle: ${uploadedLabels.bundle}`);
  if (uploadedLabels.manifest) parts.push(`Manifest: ${uploadedLabels.manifest}`);
  dropStatus.textContent = parts.length
    ? parts.join(' · ')
    : 'Drop evidence-bundle.json and current-state-manifest.json here, or select files below.';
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
}

async function loadInputs() {
  const revision = ++inputRevision;
  evaluationRevision += 1;
  activePair = undefined;
  simulator.checked = false;

  if (mode === 'upload') {
    if (!uploadedRawBundle || !uploadedRawManifest) {
      showIncomplete('Choose both JSON files', 'Select, drop, or paste both an evidence bundle and a current-state manifest.');
      return;
    }
    await loadCustomPair(uploadedRawBundle, uploadedRawManifest, 'Uploaded / pasted JSON');
    return;
  }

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
  if (!file) {
    uploadedRawBundle = null;
    uploadedLabels.bundle = null;
    updateDropStatus();
    void loadInputs();
    return;
  }
  try {
    uploadedRawBundle = await readFileAsJson(file, 'Evidence bundle');
    uploadedLabels.bundle = file.name;
    updateDropStatus();
    void loadInputs();
  } catch (error) {
    showInputError(error);
  }
});

manifestInput.addEventListener('change', async () => {
  const file = manifestInput.files[0];
  if (!file) {
    uploadedRawManifest = null;
    uploadedLabels.manifest = null;
    updateDropStatus();
    void loadInputs();
    return;
  }
  try {
    uploadedRawManifest = await readFileAsJson(file, 'Current-state manifest');
    uploadedLabels.manifest = file.name;
    updateDropStatus();
    void loadInputs();
  } catch (error) {
    showInputError(error);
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
    for (const file of files) {
      const parsed = await readFileAsJson(file, file.name);
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.check_runs)) {
        uploadedRawBundle = parsed;
        uploadedLabels.bundle = file.name;
      } else if (parsed && typeof parsed === 'object' && typeof parsed.commit_sha === 'string') {
        uploadedRawManifest = parsed;
        uploadedLabels.manifest = file.name;
      } else {
        throw new Error(`${file.name} is neither a SpecCoven bundle nor a current-state manifest.`);
      }
    }
    updateDropStatus();
    void loadInputs();
  } catch (error) {
    showInputError(error);
  }
});

pasteVerifyBtn.addEventListener('click', () => {
  try {
    if (!pasteBundle.value.trim() || !pasteManifest.value.trim()) {
      throw new Error('Paste both an evidence bundle JSON and a current-state manifest JSON.');
    }
    try {
      uploadedRawBundle = JSON.parse(pasteBundle.value);
    } catch {
      throw new Error('Pasted evidence bundle contains malformed JSON.');
    }
    try {
      uploadedRawManifest = JSON.parse(pasteManifest.value);
    } catch {
      throw new Error('Pasted current-state manifest contains malformed JSON.');
    }
    uploadedLabels = { bundle: 'pasted-bundle.json', manifest: 'pasted-manifest.json' };
    updateDropStatus();
    void loadInputs();
  } catch (error) {
    showInputError(error);
  }
});

simulator.addEventListener('change', evaluate);
simulateTarget.addEventListener('change', evaluate);

const initialHash = window.location.hash.slice(1);
if (['lab', 'verifier', 'fuzzer'].includes(initialHash)) {
  setActiveTab(initialHash);
} else {
  setActiveTab('lab');
}

void loadInputs();
