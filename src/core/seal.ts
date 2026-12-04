import {
  assertCompatibleTask,
  EvidenceInputError,
  parseEvidenceBundle,
  parseManifest,
} from './evidence.js';
import type { CurrentManifest, EvidenceBundle } from './evidence.js';
import { verifyEvidence } from './verify.js';
import type { VerificationResult, Verdict } from './verify.js';

export const SEAL_SCHEMA_VERSION = 'speccoven.seal/v1';

interface SealPayload {
  schema_version: typeof SEAL_SCHEMA_VERSION;
  bundle: EvidenceBundle;
  manifest: CurrentManifest;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

const DNA_PALETTE = [
  '#38bdf8', '#22d3ee', '#2dd4bf', '#10b981',
  '#34d399', '#84cc16', '#facc15', '#f59e0b',
  '#fb923c', '#f97316', '#f43f5e', '#fb7185',
  '#a78bfa', '#818cf8', '#60a5fa', '#e4e4e7',
];

function dnaStripRects(sha256: string | null | undefined, startX: number, startY: number): string {
  const blocks: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const hexChar = sha256 && sha256.length >= (i + 1) * 8 ? sha256[i * 8] : '';
    const idx = parseInt(hexChar, 16);
    const fill = Number.isNaN(idx) ? '#27272a' : DNA_PALETTE[idx];
    const x = startX + i * 16;
    blocks.push(`<rect x="${x}" y="${startY}" width="13" height="10" rx="2" fill="${fill}"/>`);
  }
  return blocks.join('');
}

function renderDnaRow(result: VerificationResult, manifest: CurrentManifest): string {
  const stale = result.checks.find((c) => c.status === 'STALE' && c.file_drift.length > 0);
  if (stale && stale.status === 'STALE') {
    const first = stale.file_drift[0];
    const beforeSha = first.recorded?.sha256 ?? null;
    const afterSha = first.current?.sha256 ?? null;
    return [
      '  <text x="32" y="155" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" letter-spacing="0.8">BEFORE</text>',
      `  ${dnaStripRects(beforeSha, 86, 146)}`,
      `  <text x="220" y="155" fill="#a1a1aa" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">${escapeXml(beforeSha ? beforeSha.slice(0, 8) : 'missing')}</text>`,
      '  <text x="302" y="155" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">-&gt;</text>',
      '  <text x="330" y="155" fill="#f59e0b" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" letter-spacing="0.8">AFTER</text>',
      `  ${dnaStripRects(afterSha, 378, 146)}`,
      `  <text x="512" y="155" fill="#fcd34d" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700">${escapeXml(afterSha ? afterSha.slice(0, 8) : 'deleted')} DRIFT</text>`,
    ].join('\n');
  }
  const primaryFile = manifest.working_tree_file_hashes[0];
  const digest = primaryFile?.comparison_sha256 ?? primaryFile?.sha256 ?? manifest.commit_sha;
  const label = primaryFile ? `${primaryFile.path} · ${digest.slice(0, 12)}` : `HEAD · ${manifest.commit_sha.slice(0, 12)}`;
  return [
    '  <text x="32" y="155" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" letter-spacing="0.8">DIGEST DNA</text>',
    `  ${dnaStripRects(digest, 118, 146)}`,
    `  <text x="256" y="155" fill="#a1a1aa" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">${escapeXml(label)}</text>`,
  ].join('\n');
}

function verdictPalette(verdict: Verdict): { stroke: string; bg: string; label: string } {
  switch (verdict) {
    case 'VALID':
      return { stroke: '#10b981', bg: '#06261d', label: '#6ee7b7' };
    case 'VERIFICATION_ONLY_PASS':
      return { stroke: '#38bdf8', bg: '#082032', label: '#7dd3fc' };
    case 'UNSCOPED_EDIT':
      return { stroke: '#f43f5e', bg: '#2b0914', label: '#fda4af' };
    case 'STALE_EVIDENCE':
    case 'MISSING_EVIDENCE':
      return { stroke: '#f59e0b', bg: '#271706', label: '#fcd34d' };
  }
}

function summarizeDrift(result: VerificationResult): string {
  if (result.verdict === 'UNSCOPED_EDIT' && result.unscoped_paths.length) {
    return `UNSCOPED: ${result.unscoped_paths.slice(0, 2).join(', ')}${result.unscoped_paths.length > 2 ? ' ...' : ''}`;
  }
  const failed = result.checks.find((c) => c.status === 'FAILED' || c.status === 'NO_RUN' || c.status === 'UNSTABLE');
  if (failed) {
    const code = failed.status === 'FAILED' ? ` (exit ${failed.exit_code ?? failed.signal ?? 'err'})` : '';
    return `CHECK ${failed.check_id}: ${failed.status}${code}`;
  }
  const stale = result.checks.find((c) => c.status === 'STALE');
  if (stale && stale.status === 'STALE') {
    if (stale.file_drift.length) {
      const [first] = stale.file_drift;
      const before = first.recorded?.sha256 ? first.recorded.sha256.slice(0, 8) : 'missing';
      const after = first.current?.sha256 ? first.current.sha256.slice(0, 8) : 'missing';
      return `DRIFT ${first.path}: ${before} -> ${after}`;
    }
    if (stale.commit_drift) {
      return `HEAD DRIFT: ${stale.commit_drift.recorded.slice(0, 8)} -> ${stale.commit_drift.current.slice(0, 8)}`;
    }
  }
  return result.changed_paths.length
    ? `ALL ${result.checks.length} CHECK(S) FRESH · ${result.changed_paths.length} SCOPED EDIT(S)`
    : 'ALL WATCHED SHA-256 DIGESTS MATCH HEAD';
}

/**
 * Render a standalone, self-verifying SVG Forensic Seal carrying the canonical bundle and manifest inside <metadata>.
 */
export function renderForensicSealSvg(
  bundleInput: unknown,
  manifestInput: unknown,
  computedResult?: VerificationResult,
): string {
  const bundle = parseEvidenceBundle(bundleInput);
  const manifest = parseManifest(manifestInput);
  assertCompatibleTask(bundle, manifest);
  const result = computedResult ?? verifyEvidence(bundle, manifest);

  const payload: SealPayload = {
    schema_version: SEAL_SCHEMA_VERSION,
    bundle,
    manifest,
  };
  const palette = verdictPalette(result.verdict);
  const latestRun = bundle.check_runs.at(-1);
  const recordedCommit = latestRun ? latestRun.commit_sha.slice(0, 12) : manifest.git_base_commit.slice(0, 12);
  const headCommit = manifest.commit_sha.slice(0, 12);
  const commitSummary = recordedCommit === headCommit ? headCommit : `${recordedCommit} -> ${headCommit}`;
  const driftLine = summarizeDrift(result);
  const pillWidth = Math.max(146, result.verdict.length * 9.5 + 36);
  const pillX = 728 - pillWidth;
  const serializedPayload = escapeXml(JSON.stringify(payload));
  const dnaRow = renderDnaRow(result, manifest);

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="760" height="260" viewBox="0 0 760 260" role="img" aria-label="SpecCoven Self-Verifying Forensic Seal">',
    '  <title>SpecCoven Self-Verifying Forensic Seal</title>',
    `  <metadata id="speccoven-proof">${serializedPayload}</metadata>`,
    '  <defs>',
    '    <pattern id="sc-grid" width="24" height="24" patternUnits="userSpaceOnUse">',
    '      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#ffffff" stroke-opacity="0.035" stroke-width="1"/>',
    '    </pattern>',
    '  </defs>',
    '  <rect x="0" y="0" width="760" height="260" rx="14" fill="#09090b"/>',
    '  <rect x="0" y="0" width="760" height="260" rx="14" fill="url(#sc-grid)"/>',
    `  <rect x="1" y="1" width="758" height="258" rx="13" fill="none" stroke="#27272a" stroke-width="1.2"/>`,
    `  <rect x="1" y="1" width="6" height="258" rx="3" fill="${palette.stroke}"/>`,
    '  <text x="32" y="38" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" letter-spacing="1.6">SPECCOVEN // SELF-VERIFYING FORENSIC SEAL</text>',
    `  <text x="32" y="72" fill="#fafafa" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="24" font-weight="700" letter-spacing="-0.5">${escapeXml(result.task_id)} · ${escapeXml(result.task_type)} task</text>`,
    `  <rect x="${pillX}" y="26" width="${pillWidth}" height="32" rx="16" fill="${palette.bg}" stroke="${palette.stroke}" stroke-width="1.4"/>`,
    `  <text x="${pillX + pillWidth / 2}" y="46" text-anchor="middle" fill="${palette.label}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="700" letter-spacing="0.5">${escapeXml(result.verdict)}</text>`,
    '  <rect x="32" y="92" width="696" height="40" rx="8" fill="#111114" stroke="#27272a" stroke-width="1"/>',
    `  <text x="46" y="117" fill="${palette.label}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" font-weight="600">${escapeXml(driftLine)}</text>`,
    dnaRow,
    '  <text x="32" y="186" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" letter-spacing="0.8">COMMIT</text>',
    `  <text x="32" y="204" fill="#e4e4e7" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5">${escapeXml(commitSummary)}</text>`,
    '  <text x="275" y="186" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" letter-spacing="0.8">CHECK RUNS</text>',
    `  <text x="275" y="204" fill="#e4e4e7" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5">${bundle.check_runs.length} recorded</text>`,
    '  <text x="435" y="186" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" letter-spacing="0.8">WATCHED FILES</text>',
    `  <text x="435" y="204" fill="#e4e4e7" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5">${manifest.working_tree_file_hashes.length} hashed</text>`,
    '  <text x="595" y="186" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" letter-spacing="0.8">CHECKBOX</text>',
    `  <text x="595" y="204" fill="#e4e4e7" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12.5">${result.task_checked ? '[x] checked' : '[ ] open'}</text>`,
    '  <line x1="32" y1="221" x2="728" y2="221" stroke="#27272a" stroke-width="1" stroke-dasharray="3 4"/>',
    '  <text x="32" y="242" fill="#71717a" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">Self-verifying .svg · Drop into pauljones0.github.io/speccoven or run: speccoven replay --seal &lt;file.svg&gt;</text>',
    '</svg>',
    '',
  ].join('\n');
}

/**
 * Extract and strictly validate embedded bundle and manifest JSON from a SpecCoven Forensic Seal SVG.
 */
export function extractProofFromSvg(svgText: string): { bundle: EvidenceBundle; manifest: CurrentManifest } {
  const match = /<metadata\s+id="speccoven-proof"[^>]*>([\s\S]*?)<\/metadata>/.exec(svgText);
  if (!match) {
    throw new EvidenceInputError('SVG file does not contain a <metadata id="speccoven-proof"> payload');
  }
  let rawPayload: unknown;
  try {
    rawPayload = JSON.parse(unescapeXml(match[1].trim())) as unknown;
  } catch {
    throw new EvidenceInputError('Forensic seal metadata contains malformed JSON');
  }
  if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
    throw new EvidenceInputError('Forensic seal metadata must be a JSON object');
  }
  const obj = rawPayload as Record<string, unknown>;
  if (obj.schema_version !== SEAL_SCHEMA_VERSION) {
    throw new EvidenceInputError(`Unsupported forensic seal schema_version ${JSON.stringify(obj.schema_version)}`);
  }
  const bundle = parseEvidenceBundle(obj.bundle);
  const manifest = parseManifest(obj.manifest);
  assertCompatibleTask(bundle, manifest);
  return { bundle, manifest };
}
