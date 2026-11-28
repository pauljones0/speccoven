import { effectiveScope, isInScope, parseEvidenceBundle, parseManifest } from './core/evidence.js';
import { verifyEvidence } from './core/verify.js';

const byId = (id) => document.getElementById(id);
const inputModes = [...document.querySelectorAll('[data-mode]')];
const fixtureInputs = [...document.querySelectorAll('input[name="fixture"]')];
const fixtureNames = new Set(fixtureInputs.map((input) => input.value));
const receiptInput = byId('receipt-file');
const manifestInput = byId('manifest-file');
const simulator = byId('simulate');
const simulationNote = byId('simulation-note');
const resultHead = byId('result-head');
const resultTitle = byId('result-title');
const resultDescription = byId('result-description');
const resultDetails = byId('result-details');
const duration = byId('evaluation-time');
const taskDetails = byId('task-details');
const checkResults = byId('check-results');
const fileSection = byId('file-section');
const fileResults = byId('file-results');

const verdicts = {
  VALID: ['good', 'The recorded checks match this state and all edits are in scope.'],
  STALE_EVIDENCE: ['warn', 'A passing check describes an earlier state. Rerun it after the edit.'],
  MISSING_EVIDENCE: ['warn', 'One or more required checks lack a stable passing receipt.'],
  UNSCOPED_EDIT: ['bad', 'The current manifest includes edits outside the approved scope.'],
  VERIFICATION_ONLY_PASS: ['good', 'The verification task has fresh passing evidence and zero task edits.'],
};

let mode = 'fixture';
let selectedFixture = 'valid';
let activePair;
let inputRevision = 0;
let evaluationRevision = 0;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function detail(label, value, monospace = false) {
  const pair = element('div');
  const content = element('dd');
  content.append(monospace ? element('code', value) : document.createTextNode(value));
  pair.append(element('dt', label), content);
  return pair;
}

function setHeading(title, description, tone) {
  resultTitle.textContent = title;
  resultDescription.textContent = description;
  resultHead.dataset.tone = tone;
}

function showIncomplete(title, description, tone = 'neutral') {
  delete resultHead.dataset.verdict;
  setHeading(title, description, tone);
  resultDetails.hidden = true;
  duration.hidden = true;
  taskDetails.replaceChildren();
  checkResults.replaceChildren();
  fileResults.replaceChildren();
  simulator.disabled = true;
  simulationNote.textContent = 'Load a valid file pair to simulate an edit.';
}

function showInputError(error) {
  activePair = undefined;
  simulator.checked = false;
  showIncomplete('Input error', error instanceof Error ? error.message : String(error), 'bad');
}

function latestRuns(bundle) {
  return new Map(bundle.check_runs.map((run) => [run.check_id, run]));
}

function checkReason(check) {
  switch (check.status) {
    case 'PASS': return 'The recorded pass matches the supplied HEAD and watched files.';
    case 'NO_RUN': return 'The bundle has no run for this required check.';
    case 'FAILED': return check.execution_error ?? (check.signal ? `The recorded run ended with ${check.signal}.` : `The recorded run exited ${check.exit_code}.`);
    case 'UNSTABLE': return check.capture_error ?? 'The before and after observations differ.';
    case 'STALE':
      if (check.commit_drift && check.file_drift.length) return 'HEAD and watched files differ from the check observation.';
      return check.commit_drift ? 'HEAD differs from the check observation.' : 'Watched files differ from the check observation.';
    default: return 'Check status unavailable.';
  }
}

function checkCard(check, run) {
  const card = element('article', undefined, 'check-card');
  const title = element('div', undefined, 'check-title');
  const status = element('span', check.status.replace('_', ' '), 'check-status');
  status.dataset.status = check.status;
  title.append(element('code', check.command), status);
  card.append(title, element('p', checkReason(check)));
  if (run) {
    const claims = element('details');
    const fields = element('dl');
    fields.append(
      detail('Check ID', run.check_id, true),
      detail('Recorded result', run.exit_code === null ? (run.signal ?? 'No exit code') : `Exit ${run.exit_code}`),
      detail('Recorded at (UTC)', run.finished_at, true),
      detail('Recorded HEAD', run.commit_sha, true),
    );
    claims.append(element('summary', 'Recorded run'), fields);
    card.append(claims);
  }
  const commitDrift = check.status === 'STALE' ? check.commit_drift : check.during_check_drift?.commit_drift;
  if (commitDrift) {
    const commits = element('dl', undefined, 'hash-pair');
    commits.append(detail('Recorded HEAD', commitDrift.recorded, true), detail('Compared HEAD', commitDrift.current, true));
    card.append(commits);
  }
  return card;
}

function describeFile(file) {
  if (!file) return 'Outside this observation';
  if (file.sha256 === null) return 'File missing';
  return `${file.sha256} · mode ${file.mode}`;
}

function fileCard(path, explanation, hashes) {
  const card = element('article', undefined, 'file-card');
  card.dataset.filePath = path;
  card.append(element('strong', path), element('p', explanation));
  const comparison = element('dl', undefined, 'hash-pair');
  for (const [label, file] of hashes) comparison.append(detail(label, describeFile(file), true));
  card.append(comparison);
  return card;
}

function renderFindings(result, manifest) {
  const cards = [];
  const reported = new Set();
  for (const check of result.checks) {
    const differences = check.status === 'STALE' ? check.file_drift : check.during_check_drift?.file_drift ?? [];
    for (const change of differences) {
      const outside = result.unscoped_paths.includes(change.path);
      const context = check.status === 'UNSTABLE' ? 'Changed during check' : 'Changed since check';
      cards.push(fileCard(change.path, `${context} ${check.check_id}${outside ? ' · Outside approved scope' : ''}`, [
        ['Recorded SHA-256', change.recorded],
        [check.status === 'UNSTABLE' ? 'Post-check SHA-256' : 'Current SHA-256', change.current],
      ]));
      reported.add(change.path);
    }
  }
  const files = new Map(manifest.working_tree_file_hashes.map((file) => [file.path, file]));
  for (const path of result.changed_paths.filter((name) => !reported.has(name))) {
    const outside = result.unscoped_paths.includes(path);
    cards.push(fileCard(path, outside ? 'Outside approved scope' : 'Edit in approved scope', [['Current SHA-256', files.get(path)]]));
  }
  fileResults.replaceChildren(...cards);
  fileSection.hidden = cards.length === 0;
}

function renderVerification(result, bundle, manifest, milliseconds) {
  const [tone, description] = verdicts[result.verdict];
  setHeading(result.verdict, description, tone);
  resultHead.dataset.verdict = result.verdict;
  duration.textContent = `${milliseconds.toFixed(2)} ms · local evaluation`;
  duration.hidden = false;
  taskDetails.replaceChildren(
    detail('Task', `${result.task_id} · ${result.task_type} · ${result.task_checked ? 'Checked off' : 'Open'}`),
    detail('Current HEAD', manifest.commit_sha, true),
    detail('Task base', manifest.git_base_commit, true),
  );
  const runs = latestRuns(bundle);
  checkResults.replaceChildren(...result.checks.map((check) => checkCard(check, runs.get(check.check_id))));
  renderFindings(result, manifest);
  resultDetails.hidden = false;
}

function simulationPath(manifest) {
  const scope = effectiveScope(manifest);
  const watched = manifest.working_tree_file_hashes.filter((file) =>
    file.path !== manifest.tasks_file && file.sha256 !== null && isInScope(file.path, scope));
  return watched.find((file) => file.path.startsWith('src/')) ?? watched[0];
}

async function simulateEdit(manifest, file) {
  if (!globalThis.crypto?.subtle) throw new Error('Open the verifier over HTTPS or localhost to simulate an edit.');
  const bytes = new TextEncoder().encode(`Simulated SpecCoven edit to ${file.path} from ${file.sha256}\n`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const sha256 = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return {
    ...manifest,
    changed_paths: [...new Set([...manifest.changed_paths, file.path])],
    working_tree_file_hashes: manifest.working_tree_file_hashes.map((entry) => entry.path === file.path ? { ...entry, sha256 } : entry),
  };
}

async function evaluate() {
  if (!activePair) return;
  const revision = ++evaluationRevision;
  const { bundle, manifest, file } = activePair;
  const simulated = Boolean(simulator.checked && file);
  try {
    const observation = simulated ? await simulateEdit(manifest, file) : manifest;
    if (revision !== evaluationRevision) return;
    const started = performance.now();
    const result = verifyEvidence(bundle, observation);
    const milliseconds = performance.now() - started;
    renderVerification(result, bundle, observation, milliseconds);
    simulator.disabled = !file;
    simulationNote.textContent = simulated ? `Synthetic digest applied to ${file.path} in memory.` :
      file ? `Watched path ${file.path}` : 'This pair has no editable watched file in scope.';
  } catch (error) {
    if (revision === evaluationRevision) showInputError(error);
  }
}

function fixtureUrl(name, file) {
  return `./fixtures/${name}/${file}`;
}

async function readFixture(name, file) {
  const response = await fetch(fixtureUrl(name, file));
  if (!response.ok) throw new Error(`Could not load ${file} for this fixture.`);
  return response.json();
}

async function readUpload(file, label) {
  const text = await file.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label} contains malformed JSON.`);
  }
}

async function loadInputs() {
  const revision = ++inputRevision;
  evaluationRevision += 1;
  activePair = undefined;
  simulator.checked = false;
  const receipt = receiptInput.files[0];
  const manifest = manifestInput.files[0];
  if (mode === 'upload' && (!receipt || !manifest)) {
    showIncomplete('Choose both JSON files', 'Select an evidence bundle and a current-state manifest to compare.');
    return;
  }
  showIncomplete('Reading inputs', 'Loading the receipt and current-state manifest.');
  try {
    const [rawBundle, rawManifest] = mode === 'fixture'
      ? await Promise.all([readFixture(selectedFixture, 'evidence-bundle.json'), readFixture(selectedFixture, 'current-state-manifest.json')])
      : await Promise.all([readUpload(receipt, 'Evidence bundle'), readUpload(manifest, 'Current-state manifest')]);
    if (revision !== inputRevision) return;
    const bundle = parseEvidenceBundle(rawBundle);
    const observation = parseManifest(rawManifest);
    activePair = { bundle, manifest: observation, file: simulationPath(observation) };
    await evaluate();
  } catch (error) {
    if (revision === inputRevision) showInputError(error);
  }
}

for (const button of inputModes) {
  button.addEventListener('click', () => {
    if (mode === button.dataset.mode) return;
    mode = button.dataset.mode;
    for (const target of inputModes) target.setAttribute('aria-pressed', String(target.dataset.mode === mode));
    byId('fixture-inputs').hidden = mode !== 'fixture';
    byId('upload-inputs').hidden = mode !== 'upload';
    void loadInputs();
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
receiptInput.addEventListener('change', loadInputs);
manifestInput.addEventListener('change', loadInputs);
simulator.addEventListener('change', evaluate);
void loadInputs();
