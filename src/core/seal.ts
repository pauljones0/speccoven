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

function verdictPalette(verdict: Verdict): { stroke: string; bg: string; label: string } {
  switch (verdict) {
    case 'VALID':
      return { stroke: '#34d399', bg: '#0c2920', label: '#6ee7b7' };
    case 'VERIFICATION_ONLY_PASS':
      return { stroke: '#60a5fa', bg: '#0f233c', label: '#93c5fd' };
    case 'UNSCOPED_EDIT':
      return { stroke: '#f43f5e', bg: '#2f101b', label: '#fda4af' };
    case 'STALE_EVIDENCE':
    case 'MISSING_EVIDENCE':
      return { stroke: '#f59e0b', bg: '#2c1e0b', label: '#fcd34d' };
  }
}

function summarizeDrift(result: VerificationResult): string {
  if (result.verdict === 'UNSCOPED_EDIT' && result.unscoped_paths.length) {
    return `UNSCOPED: ${result.unscoped_paths.slice(0, 2).join(', ')}${result.unscoped_paths.length > 2 ? ' ...' : ''}`;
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
  const failed = result.checks.find((c) => c.status === 'FAILED' || c.status === 'NO_RUN' || c.status === 'UNSTABLE');
  if (failed) {
    const code = failed.status === 'FAILED' ? ` (exit ${failed.exit_code ?? failed.signal ?? 'err'})` : '';
    return `CHECK ${failed.check_id}: ${failed.status}${code}`;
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
  const pillWidth = Math.max(150, result.verdict.length * 10 + 34);
  const pillX = 732 - pillWidth;
  const serializedPayload = escapeXml(JSON.stringify(payload));

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="760" height="240" viewBox="0 0 760 240" role="img" aria-label="SpecCoven Self-Verifying Forensic Seal">',
    '  <title>SpecCoven Self-Verifying Forensic Seal</title>',
    `  <metadata id="speccoven-proof">${serializedPayload}</metadata>`,
    '  <rect x="0" y="0" width="760" height="240" rx="14" fill="#090710"/>',
    `  <rect x="1.5" y="1.5" width="757" height="237" rx="13" fill="none" stroke="${palette.stroke}" stroke-opacity="0.55" stroke-width="1.5"/>`,
    `  <rect x="1" y="1" width="8" height="238" rx="4" fill="${palette.stroke}"/>`,
    '  <path d="M22 14h10M22 14v10M738 14h-10M738 14v10M22 226h10M22 226v-10M738 226h-10M738 226v-10" stroke="#7c68b8" stroke-width="1.5" fill="none" opacity="0.7"/>',
    '  <text x="32" y="42" fill="#b7a8de" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" letter-spacing="2">SPECCOVEN // SELF-VERIFYING FORENSIC SEAL</text>',
    `  <text x="32" y="76" fill="#f3eefc" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="24" font-weight="700">${escapeXml(result.task_id)} · ${escapeXml(result.task_type)} task</text>`,
    `  <rect x="${pillX}" y="28" width="${pillWidth}" height="34" rx="17" fill="${palette.bg}" stroke="${palette.stroke}" stroke-width="1.5"/>`,
    `  <text x="${pillX + pillWidth / 2}" y="50" text-anchor="middle" fill="${palette.label}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="700">${escapeXml(result.verdict)}</text>`,
    `  <rect x="32" y="98" width="696" height="44" rx="8" fill="#130f1e" stroke="#2c2442" stroke-width="1"/>`,
    `  <text x="48" y="125" fill="${palette.label}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" font-weight="600">${escapeXml(driftLine)}</text>`,
    '  <text x="32" y="168" fill="#9d8ec4" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">COMMIT</text>',
    `  <text x="32" y="186" fill="#eae2fa" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13">${escapeXml(commitSummary)}</text>`,
    '  <text x="270" y="168" fill="#9d8ec4" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">CHECK RUNS</text>',
    `  <text x="270" y="186" fill="#eae2fa" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13">${bundle.check_runs.length} recorded</text>`,
    '  <text x="430" y="168" fill="#9d8ec4" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">WATCHED FILES</text>',
    `  <text x="430" y="186" fill="#eae2fa" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13">${manifest.working_tree_file_hashes.length} hashed</text>`,
    '  <text x="580" y="168" fill="#9d8ec4" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">TASK CHECKBOX</text>',
    `  <text x="580" y="186" fill="#eae2fa" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13">${result.task_checked ? '[x] checked' : '[ ] open'}</text>`,
    '  <line x1="32" y1="205" x2="728" y2="205" stroke="#2a223f" stroke-width="1" stroke-dasharray="4 4"/>',
    '  <text x="32" y="223" fill="#9d8ec4" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11">Drop this .svg into SpecCoven Forensic Verifier or run: speccoven replay --seal &lt;file.svg&gt;</text>',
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
