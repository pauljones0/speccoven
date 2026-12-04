import { effectiveScope } from './core/evidence.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export const VERDICT_META = {
  VALID: {
    tone: 'good',
    label: 'VALID',
    summary: 'All required checks match the current HEAD and watched file hashes, and all edits are inside approved scope.',
  },
  VERIFICATION_ONLY_PASS: {
    tone: 'info',
    label: 'VERIFICATION_ONLY_PASS',
    summary: 'The verification task passed required checks cleanly with zero code or documentation edits.',
  },
  STALE_EVIDENCE: {
    tone: 'warn',
    label: 'STALE_EVIDENCE',
    summary: 'A required check passed on an earlier state, then the commit or watched files drifted afterward.',
  },
  MISSING_EVIDENCE: {
    tone: 'warn',
    label: 'MISSING_EVIDENCE',
    summary: 'At least one required check has no run, exited nonzero, or changed watched files mid-run.',
  },
  UNSCOPED_EDIT: {
    tone: 'bad',
    label: 'UNSCOPED_EDIT',
    summary: 'The current state contains edits outside declared scope and approved amendments.',
  },
};

export function el(tag, text, className, attrs) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (className) node.className = className;
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== undefined && value !== null) node.setAttribute(key, String(value));
    }
  }
  return node;
}

export function svgEl(tag, attrs, text) {
  const node = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== undefined && value !== null) node.setAttribute(key, String(value));
    }
  }
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function detailRow(label, value, monospace = false) {
  const pair = el('div', undefined, 'detail-item');
  const dt = label instanceof Node ? label : el('dt', label);
  const content = el('dd');
  if (value instanceof Node) {
    content.append(value);
  } else {
    content.append(monospace ? el('code', value) : document.createTextNode(String(value)));
  }
  pair.append(dt, content);
  return pair;
}

export function renderVerdictIcon(container, tone) {
  if (!container) return;
  const svg = svgEl('svg', { viewBox: '0 0 24 24', class: 'verdict-svg', 'aria-hidden': 'true' });
  if (tone === 'good' || tone === 'info') {
    svg.append(
      svgEl('path', { d: 'M12 2.5L4 6v6c0 5 3.4 8.9 8 10 4.6-1.1 8-5 8-10V6l-8-3.5z', class: 'vs-outline' }),
      svgEl('path', { d: 'M8.5 12.2l2.4 2.4 4.8-5', class: 'vs-glyph' }),
    );
  } else if (tone === 'bad') {
    svg.append(
      svgEl('polygon', { points: '12,2.5 21.5,19.5 2.5,19.5', class: 'vs-outline' }),
      svgEl('path', { d: 'M9.5 10.5l5 5M14.5 10.5l-5 5', class: 'vs-glyph' }),
    );
  } else if (tone === 'warn') {
    svg.append(
      svgEl('polygon', { points: '12,2.5 21.5,19.5 2.5,19.5', class: 'vs-outline' }),
      svgEl('path', { d: 'M12 9v5M12 16.8v.4', class: 'vs-glyph' }),
    );
  } else {
    svg.append(svgEl('circle', { cx: '12', cy: '12', r: '8', class: 'vs-outline' }));
  }
  container.replaceChildren(svg);
}

export function pulseVerdictBanner(banner, nextKey) {
  if (!banner) return;
  if (banner.dataset.lastPulse === nextKey) return;
  banner.dataset.lastPulse = nextKey;
  banner.classList.remove('verdict-flash');
  void banner.offsetWidth;
  banner.classList.add('verdict-flash');
}

const LIMB_NODES = [1, 2, 3, 4].map((num) => document.querySelector(`.limb-badge[data-limb="${num}"]`));

export function setLimbStates(states) {
  for (let i = 0; i < LIMB_NODES.length; i += 1) {
    const node = LIMB_NODES[i];
    if (!node) continue;
    const state = states[i + 1] ?? 'idle';
    node.dataset.limbState = state;
  }
}

export async function sha256Hex(input) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto SubtleCrypto is required. Open over HTTPS or localhost.');
  }
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function transformBytes(stream, bytes) {
  const buffer = await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();
  return new Uint8Array(buffer);
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  const normalized = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  const bin = atob(normalized + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

export async function encodeProofHash(bundle, manifest) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify({ v: 1, b: bundle, m: manifest }));
  if (typeof CompressionStream === 'function') {
    const compressed = await transformBytes(new CompressionStream('deflate-raw'), jsonBytes);
    return `#proof=z.${bytesToBase64Url(compressed)}`;
  }
  return `#proof=j.${bytesToBase64Url(jsonBytes)}`;
}

export async function decodeProofHash(hashValue) {
  if (!hashValue.startsWith('#proof=')) return null;
  const raw = hashValue.slice('#proof='.length);
  let jsonText;
  if (raw.startsWith('z.')) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('This browser lacks DecompressionStream to unpack compressed #proof links.');
    }
    const bytes = await transformBytes(new DecompressionStream('deflate-raw'), base64UrlToBytes(raw.slice(2)));
    if (bytes.byteLength > 2 * 1024 * 1024) {
      throw new Error('Compressed #proof permalink exceeds the 2 MB safety limit.');
    }
    jsonText = new TextDecoder().decode(bytes);
  } else if (raw.startsWith('j.')) {
    jsonText = new TextDecoder().decode(base64UrlToBytes(raw.slice(2)));
  } else {
    throw new Error('Unrecognized #proof permalink format.');
  }
  const parsed = JSON.parse(jsonText);
  if (!parsed || parsed.v !== 1 || !parsed.b || !parsed.m) {
    throw new Error('Malformed #proof permalink payload.');
  }
  return { bundle: parsed.b, manifest: parsed.m };
}

export function hashDnaStrip() {
  return el('span', undefined, 'hash-mark-empty', { hidden: 'true' });
}

export function formatHashCode(sha) {
  const code = el('code', undefined, 'hash-code');
  if (typeof sha !== 'string' || sha.length !== 64) {
    code.textContent = sha ?? 'Unavailable';
    return code;
  }
  code.append(
    el('span', sha.slice(0, 8), 'hash-lead'),
    el('span', sha.slice(8), 'hash-tail'),
  );
  return code;
}

export function describeFileValue(file) {
  const wrapper = el('div', undefined, 'hash-visual');
  if (!file) {
    wrapper.append(el('code', 'Outside this observation', 'hash-code muted-code'));
    return wrapper;
  }
  if (file.sha256 === null) {
    wrapper.append(el('code', 'File missing (deleted)', 'hash-code muted-code'));
    return wrapper;
  }
  const activeDigest = file.comparison_sha256 ?? file.sha256;
  wrapper.append(formatHashCode(activeDigest));
  return wrapper;
}

function hashLabelNode(labelText, file, peerFile, showDriftBadge = false) {
  const dt = el('dt', undefined, 'detail-dt-split');
  dt.append(el('span', labelText));
  const badges = el('span', undefined, 'dt-badges');
  if (file?.mode) badges.append(el('span', `mode ${file.mode}`, 'mode-badge'));
  const activeDigest = file?.comparison_sha256 ?? file?.sha256 ?? null;
  const peerDigest = peerFile?.comparison_sha256 ?? peerFile?.sha256 ?? null;
  if (showDriftBadge && activeDigest && peerDigest && activeDigest !== peerDigest) {
    badges.append(el('span', 'DRIFTED', 'drift-badge'));
  }
  if (badges.childNodes.length > 0) dt.append(badges);
  return dt;
}

function renderSourceDiffBlock(diffLines) {
  if (!diffLines?.length) return null;
  const box = el('div', undefined, 'source-diff');
  for (const entry of diffLines) {
    const prefix = entry.type === 'del' ? '- ' : entry.type === 'add' ? '+ ' : '  ';
    const rowClass = entry.type === 'del' ? 'diff-line diff-line-del' : entry.type === 'add' ? 'diff-line diff-line-add' : 'diff-line diff-line-ctx';
    box.append(el('div', `${prefix}${entry.text}`, rowClass));
  }
  return box;
}

export function checkReason(check) {
  switch (check.status) {
    case 'PASS':
      return 'Recorded pass matches the current HEAD and watched file digests.';
    case 'NO_RUN':
      return 'The evidence bundle contains no run for this required check.';
    case 'FAILED':
      return check.execution_error
        ?? (check.signal ? `Check terminated by signal ${check.signal}.` : `Check command exited ${check.exit_code}.`);
    case 'UNSTABLE':
      return check.capture_error ?? 'Watched files or HEAD changed between the before and after check snapshots.';
    case 'STALE':
      if (check.commit_drift && check.file_drift.length) return 'Both HEAD and watched file bytes drifted after this check passed.';
      return check.commit_drift ? 'HEAD advanced after this check passed.' : 'Watched file bytes changed after this check passed.';
    default:
      return 'Check status unavailable.';
  }
}

function summarizeRunTone(run) {
  if (run.exit_code !== 0 || run.signal || run.execution_error) return 'bad';
  if (run.capture_error !== null || run.after === null) return 'warn';
  if (run.commit_sha !== run.after.commit_sha) return 'warn';
  const beforeMap = new Map(run.working_tree_file_hashes.map((f) => [f.path, f.comparison_sha256 ?? f.sha256]));
  const afterMap = new Map(run.after.working_tree_file_hashes.map((f) => [f.path, f.comparison_sha256 ?? f.sha256]));
  if (beforeMap.size !== afterMap.size) return 'warn';
  for (const [path, digest] of beforeMap) {
    if (afterMap.get(path) !== digest) return 'warn';
  }
  return 'good';
}

export function renderCheckCards(container, result, bundle) {
  const openIndices = new Set(
    [...container.querySelectorAll('details.run-history')].flatMap((node, idx) => (node.open ? [idx] : [])),
  );
  const runsByCheck = new Map();
  for (const run of bundle?.check_runs ?? []) {
    const list = runsByCheck.get(run.check_id) ?? [];
    list.push(run);
    runsByCheck.set(run.check_id, list);
  }

  let historyIndex = 0;
  const cards = result.checks.map((check) => {
    const card = el('article', undefined, 'check-card');
    const title = el('div', undefined, 'check-title');
    const status = el('span', check.status.replaceAll('_', ' '), 'check-status');
    status.dataset.status = check.status;
    const left = el('div', undefined, 'check-heading');
    left.append(el('span', check.check_id, 'check-id-pill'), el('code', check.command));
    title.append(left, status);
    card.append(title, el('p', checkReason(check)));

    const commitDrift = check.status === 'STALE' ? check.commit_drift : check.during_check_drift?.commit_drift;
    if (commitDrift) {
      const commits = el('dl', undefined, 'hash-pair');
      commits.append(
        detailRow('Recorded HEAD', commitDrift.recorded, true),
        detailRow('Compared HEAD', commitDrift.current, true),
      );
      card.append(commits);
    }

    const runs = runsByCheck.get(check.check_id) ?? [];
    if (runs.length > 0) {
      const history = el('details', undefined, 'run-history');
      if (openIndices.has(historyIndex)) history.open = true;
      historyIndex += 1;
      history.append(el('summary', `Recorded run history (${runs.length} ${runs.length === 1 ? 'attempt' : 'attempts'})`));
      const list = el('ol', undefined, 'run-history-list');
      for (let i = runs.length - 1; i >= 0; i -= 1) {
        const run = runs[i];
        const tone = summarizeRunTone(run);
        const item = el('li', undefined, `run-entry run-tone-${tone}`);
        const exitLabel = run.execution_error
          ? run.execution_error
          : run.signal
            ? `Signal ${run.signal}`
            : `Exit ${run.exit_code}`;
        const rowTop = el('div', undefined, 'run-entry-top');
        rowTop.append(
          el('span', `#${i + 1} · ${exitLabel}`, 'run-entry-badge'),
          el('code', run.finished_at, 'run-entry-time'),
        );
        const meta = el('div', undefined, 'run-entry-meta');
        meta.append(
          el('code', `HEAD ${run.commit_sha.slice(0, 10)}`),
          el('span', `${run.working_tree_file_hashes.length} watched files`),
          el('span', `${run.approved_scope_amendments.length} amendments`),
        );
        item.append(rowTop, meta);
        list.append(item);
      }
      history.append(list);
      card.append(history);
    }

    return card;
  });

  container.replaceChildren(...cards);
}

export function renderFileFindings(container, section, result, manifest, sourceDiffs, emptyCalloutText) {
  const cards = [];
  const reported = new Set();

  for (const check of result.checks) {
    const differences = check.status === 'STALE' ? check.file_drift : check.during_check_drift?.file_drift ?? [];
    for (const change of differences) {
      const outside = result.unscoped_paths.includes(change.path);
      const context = check.status === 'UNSTABLE' ? 'Changed during check' : 'Changed since check';
      const card = el('article', undefined, `file-card${outside ? ' file-card-unscoped' : ' file-card-drifted'}`);
      card.dataset.filePath = change.path;

      const head = el('div', undefined, 'file-card-head');
      head.append(el('code', change.path, 'file-path-code'));
      const badge = el('span', outside ? 'Stale + Out of scope' : `${context} · ${check.check_id}`, 'file-badge');
      badge.dataset.tone = outside ? 'bad' : 'warn';
      head.append(badge);
      card.append(head);

      const diffBlock = renderSourceDiffBlock(sourceDiffs?.get(change.path));
      if (diffBlock) card.append(diffBlock);

      const comparison = el('dl', undefined, 'hash-pair');
      comparison.append(
        detailRow(hashLabelNode('Recorded SHA-256', change.recorded, change.current, false), describeFileValue(change.recorded)),
        detailRow(
          hashLabelNode(check.status === 'UNSTABLE' ? 'Post-check SHA-256' : 'Current SHA-256', change.current, change.recorded, true),
          describeFileValue(change.current),
        ),
      );
      card.append(comparison);
      cards.push(card);
      reported.add(change.path);
    }
  }

  const files = new Map((manifest?.working_tree_file_hashes ?? []).map((file) => [file.path, file]));
  for (const path of result.changed_paths.filter((name) => !reported.has(name))) {
    const outside = result.unscoped_paths.includes(path);
    const card = el('article', undefined, `file-card${outside ? ' file-card-unscoped' : ''}`);
    card.dataset.filePath = path;

    const head = el('div', undefined, 'file-card-head');
    head.append(el('code', path, 'file-path-code'));
    const badge = el('span', outside ? 'Outside approved scope' : 'Edited in approved scope', 'file-badge');
    badge.dataset.tone = outside ? 'bad' : 'good';
    head.append(badge);
    card.append(head);

    const diffBlock = renderSourceDiffBlock(sourceDiffs?.get(path));
    if (diffBlock) card.append(diffBlock);

    const fileEntry = files.get(path);
    const comparison = el('dl', undefined, 'hash-pair');
    comparison.append(detailRow(hashLabelNode('Current SHA-256', fileEntry, null, false), describeFileValue(fileEntry)));
    card.append(comparison);
    cards.push(card);
  }

  if (cards.length === 0 && emptyCalloutText) {
    const callout = el('div', undefined, 'file-callout');
    callout.append(el('p', emptyCalloutText, 'hint'));
    container.replaceChildren(callout);
    if (section) section.hidden = false;
    return;
  }

  container.replaceChildren(...cards);
  if (section) section.hidden = cards.length === 0;
}

export function renderScopePanel(container, binding, result) {
  if (!binding) {
    container.replaceChildren();
    return;
  }

  const wrap = el('div', undefined, 'scope-panel');

  const declaredBlock = el('div', undefined, 'scope-group');
  declaredBlock.append(el('div', 'Declared scope', 'scope-label'));
  const declaredChips = el('div', undefined, 'chip-list');
  if (binding.declared_scope.length === 0) {
    declaredChips.append(el('span', 'Empty scope', 'chip chip-muted'));
  } else {
    for (const entry of binding.declared_scope) {
      declaredChips.append(el('code', entry, 'chip chip-scope'));
    }
  }
  declaredBlock.append(declaredChips);
  wrap.append(declaredBlock);

  const amendmentsBlock = el('div', undefined, 'scope-group');
  amendmentsBlock.append(el('div', `Approved amendments (${binding.approved_scope_amendments.length})`, 'scope-label'));
  if (binding.approved_scope_amendments.length === 0) {
    amendmentsBlock.append(el('span', 'None recorded', 'chip chip-muted'));
  } else {
    const list = el('div', undefined, 'amendment-list');
    for (const approval of binding.approved_scope_amendments) {
      const card = el('div', undefined, 'amendment-chip');
      const top = el('div', undefined, 'amendment-top');
      top.append(
        el('code', approval.amendment_id, 'amendment-id'),
        el('span', `${approval.approved_by} · ${approval.approved_at}`, 'amendment-meta'),
      );
      const pathRow = el('div', undefined, 'chip-list');
      for (const path of approval.paths) {
        pathRow.append(el('code', path, 'chip chip-amendment'));
      }
      card.append(top, pathRow, el('p', approval.reason, 'amendment-reason'));
      list.append(card);
    }
    amendmentsBlock.append(list);
  }
  wrap.append(amendmentsBlock);

  if (result?.unscoped_paths?.length > 0) {
    const flagged = el('div', undefined, 'scope-group');
    flagged.append(el('div', `Unscoped paths (${result.unscoped_paths.length})`, 'scope-label scope-label-bad'));
    const badChips = el('div', undefined, 'chip-list');
    for (const path of result.unscoped_paths) {
      badChips.append(el('code', path, 'chip chip-bad'));
    }
    flagged.append(badChips);
    wrap.append(flagged);
  }

  const effective = effectiveScope(binding);
  wrap.dataset.effectiveCount = String(effective.length);
  container.replaceChildren(wrap);
}

export function renderProvenanceGraph(container, { binding, bundle, manifest, result, gateEvent, handoffEvent }) {
  if (!binding || !result) {
    container.replaceChildren();
    return;
  }

  const nodes = [];
  nodes.push({
    title: 'Pinned Base',
    subtitle: binding.git_base_commit.slice(0, 7),
    meta: `${binding.declared_scope.length} scope rules`,
    tone: 'neutral',
  });

  const runs = bundle?.check_runs ?? [];
  if (runs.length === 0) {
    nodes.push({
      title: 'No Check Runs',
      subtitle: '0 attempts',
      meta: 'Missing evidence',
      tone: 'warn',
    });
  } else {
    runs.forEach((run, index) => {
      const tone = summarizeRunTone(run);
      const exitLabel = run.execution_error
        ? 'exec err'
        : run.signal
          ? run.signal
          : `exit ${run.exit_code}`;
      nodes.push({
        title: `Run #${index + 1} · ${run.check_id}`,
        subtitle: `${exitLabel} · ${run.commit_sha.slice(0, 7)}`,
        meta: tone === 'good' ? 'Stable capture' : tone === 'warn' ? 'Unstable run' : 'Check failed',
        tone,
      });
    });
  }

  if (binding.approved_scope_amendments.length > 0) {
    const addedPaths = binding.approved_scope_amendments.reduce((acc, item) => acc + item.paths.length, 0);
    nodes.push({
      title: 'Amendments',
      subtitle: `${binding.approved_scope_amendments.length} approved`,
      meta: `+${addedPaths} path${addedPaths === 1 ? '' : 's'}`,
      tone: 'info',
    });
  }

  const verdictTone = VERDICT_META[result.verdict]?.tone ?? 'neutral';
  nodes.push({
    title: result.verdict,
    subtitle: manifest ? manifest.commit_sha.slice(0, 7) : 'manifest',
    meta: `${result.changed_paths.length} changed`,
    tone: verdictTone,
  });

  if (gateEvent) {
    nodes.push({
      title: gateEvent.allowed ? 'Kiro Gate Pass' : 'Kiro Gate Block',
      subtitle: `exit ${gateEvent.exitCode}`,
      meta: gateEvent.allowed ? '[x] allowed' : '[ ] held open',
      tone: gateEvent.allowed ? 'good' : 'bad',
    });
  }

  if (handoffEvent) {
    nodes.push({
      title: handoffEvent.allowed ? 'Handoff Brief' : 'Handoff Halted',
      subtitle: `exit ${handoffEvent.exitCode}`,
      meta: handoffEvent.allowed ? 'T-01 → T-02' : 'Blocked',
      tone: handoffEvent.allowed ? 'good' : 'bad',
    });
  }

  const stepX = 132;
  const span = Math.max(0, nodes.length - 1) * stepX;
  const width = Math.max(520, span + 140);
  const startX = (width - span) / 2;
  const height = 82;
  const cy = 34;

  const svg = svgEl('svg', {
    class: 'provenance-svg',
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': 'Task verification provenance timeline',
  });

  if (nodes.length > 1) {
    const pathParts = [];
    for (let i = 0; i < nodes.length - 1; i += 1) {
      const x1 = startX + i * stepX + 11;
      const x2 = startX + (i + 1) * stepX - 11;
      pathParts.push(`M ${x1} ${cy} L ${x2} ${cy}`);
    }
    svg.append(svgEl('path', { d: pathParts.join(' '), class: 'pg-connector' }));
  }

  nodes.forEach((node, index) => {
    const cx = startX + index * stepX;
    const group = svgEl('g', { class: `pg-node pg-tone-${node.tone}` });
    group.append(
      svgEl('circle', { cx, cy, r: 8, class: 'pg-ring' }),
      svgEl('circle', { cx, cy, r: 2.5, class: 'pg-core' }),
      svgEl('text', { x: cx, y: 14, 'text-anchor': 'middle', class: 'pg-title' }, node.title.slice(0, 22)),
      svgEl('text', { x: cx, y: 58, 'text-anchor': 'middle', class: 'pg-sub' }, node.subtitle.slice(0, 22)),
      svgEl('text', { x: cx, y: 72, 'text-anchor': 'middle', class: 'pg-meta' }, node.meta.slice(0, 22)),
    );
    svg.append(group);
  });

  container.replaceChildren(svg);
}

export function renderJsonInspector(container, bundle, manifest) {
  if (!bundle && !manifest) {
    container.replaceChildren();
    return;
  }
  const openTitles = new Set(
    [...container.querySelectorAll('details.json-details')]
      .filter((node) => node.open)
      .map((node) => node.querySelector('summary')?.textContent),
  );
  const wrap = el('div', undefined, 'json-inspector-grid');

  const createBlock = (title, value) => {
    const details = el('details', undefined, 'json-details');
    if (openTitles.has(title)) details.open = true;
    const summary = el('summary', title);
    const body = el('div', undefined, 'json-body');
    const formatted = value ? `${JSON.stringify(value, null, 2)}\n` : 'Unavailable';
    const copyBtn = el('button', 'Copy JSON', 'btn-ghost btn-sm', { type: 'button' });
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(formatted);
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = 'Copy JSON'; }, 1400);
      } catch {
        copyBtn.textContent = 'Select & copy below';
      }
    });
    const pre = el('pre', formatted, 'json-pre');
    body.append(copyBtn, pre);
    details.append(summary, body);
    return details;
  };

  if (bundle) wrap.append(createBlock('evidence-bundle.json', bundle));
  if (manifest) wrap.append(createBlock('current-state-manifest.json', manifest));
  container.replaceChildren(wrap);
}

export function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
