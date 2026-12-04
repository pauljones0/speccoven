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
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function unescapeXml(value: string): string {
  const map: Record<string, string> = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
  return value.replace(/&(lt|gt|quot|apos|amp);/g, (_, name: string) => map[name] ?? `&${name};`);
}

function clampEnd(value: string, maxLen: number): string {
  const clean = value.replace(/[\r\n\t]+/g, ' ');
  if (clean.length <= maxLen) return clean;
  if (maxLen <= 3) return clean.slice(0, maxLen);
  return `${clean.slice(0, maxLen - 3)}...`;
}

function clampMiddle(value: string, maxLen: number): string {
  const clean = value.replace(/[\r\n\t]+/g, ' ');
  if (clean.length <= maxLen) return clean;
  if (maxLen <= 7) return clampEnd(clean, maxLen);
  const headLen = Math.ceil((maxLen - 3) / 2);
  const tailLen = Math.floor((maxLen - 3) / 2);
  return `${clean.slice(0, headLen)}...${clean.slice(clean.length - tailLen)}`;
}

function renderDigestRow(result: VerificationResult, manifest: CurrentManifest): string {
  const mono = "'iA Writer Mono S', 'SFMono-Regular', ui-monospace, Menlo, monospace";
  const stale = result.verdict === 'STALE_EVIDENCE'
    ? result.checks.find((c) => c.status === 'STALE' && c.file_drift.length > 0)
    : undefined;
  if (stale && stale.status === 'STALE') {
    const first = stale.file_drift[0];
    const beforeSha = first.recorded?.comparison_sha256 ?? first.recorded?.sha256 ?? null;
    const afterSha = first.current?.comparison_sha256 ?? first.current?.sha256 ?? null;
    if (beforeSha !== null && beforeSha === afterSha && first.recorded?.mode !== first.current?.mode) {
      return [
        `  <text x="32" y="154" fill="#595751" font-family="${mono}" font-size="10.5" letter-spacing="0.8">MODE</text>`,
        `  <text x="92" y="154" fill="#141413" font-family="${mono}" font-size="12" font-weight="700">${escapeXml(first.recorded?.mode ?? 'missing')}</text>`,
        `  <text x="156" y="154" fill="#595751" font-family="${mono}" font-size="11.5">-&gt;</text>`,
        `  <text x="186" y="154" fill="#9A3412" font-family="${mono}" font-size="10.5" letter-spacing="0.8">AFTER</text>`,
        `  <text x="238" y="154" fill="#9F1239" font-family="${mono}" font-size="12" font-weight="700">${escapeXml(first.current?.mode ?? 'deleted')}  DRIFT</text>`,
      ].join('\n');
    }
    const beforeLead = beforeSha ? beforeSha.slice(0, 8) : 'missing';
    const beforeTail = beforeSha ? beforeSha.slice(8, 16) : '';
    const afterLead = afterSha ? afterSha.slice(0, 8) : 'deleted';
    const afterTail = afterSha ? afterSha.slice(8, 16) : '';
    return [
      `  <text x="32" y="154" fill="#595751" font-family="${mono}" font-size="10.5" letter-spacing="0.8">BEFORE</text>`,
      `  <text x="92" y="154" fill="#141413" font-family="${mono}" font-size="12" font-weight="700">${escapeXml(beforeLead)}<tspan fill="#595751" font-weight="400">${escapeXml(beforeTail)}</tspan></text>`,
      `  <text x="236" y="154" fill="#595751" font-family="${mono}" font-size="11.5">-&gt;</text>`,
      `  <text x="266" y="154" fill="#9A3412" font-family="${mono}" font-size="10.5" letter-spacing="0.8">AFTER</text>`,
      `  <text x="318" y="154" fill="#9F1239" font-family="${mono}" font-size="12" font-weight="700">${escapeXml(afterLead)}<tspan fill="#595751" font-weight="400">${escapeXml(afterTail)}</tspan>  DRIFT</text>`,
    ].join('\n');
  }
  const byPath = new Map(manifest.working_tree_file_hashes.map((entry) => [entry.path, entry]));
  const preferredPath =
    result.unscoped_paths[0]
    ?? result.changed_paths[0]
    ?? manifest.working_tree_file_hashes.find((entry) => entry.path !== manifest.tasks_file)?.path
    ?? manifest.working_tree_file_hashes[0]?.path;
  const primaryFile = preferredPath ? byPath.get(preferredPath) : undefined;
  const digest = primaryFile
    ? (primaryFile.comparison_sha256 ?? primaryFile.sha256 ?? 'deleted')
    : manifest.commit_sha;
  const pathText = clampMiddle(primaryFile ? primaryFile.path : 'HEAD', 48);
  const digestLead = digest === 'deleted' ? 'deleted' : digest.slice(0, 8);
  const digestTail = digest === 'deleted' ? '' : digest.slice(8, 20);
  return [
    `  <text x="32" y="154" fill="#595751" font-family="${mono}" font-size="10.5" letter-spacing="0.8">SHA-256</text>`,
    `  <text x="102" y="154" fill="#141413" font-family="${mono}" font-size="11.5">${escapeXml(pathText)}  <tspan font-weight="700">${escapeXml(digestLead)}</tspan><tspan fill="#595751">${escapeXml(digestTail)}</tspan></text>`,
  ].join('\n');
}

function verdictPalette(verdict: Verdict): { stroke: string; bg: string; label: string } {
  switch (verdict) {
    case 'VALID':
      return { stroke: '#C2DEC9', bg: '#EEF6F0', label: '#166534' };
    case 'VERIFICATION_ONLY_PASS':
      return { stroke: '#C5D7FB', bg: '#EFF4FE', label: '#1D4ED8' };
    case 'UNSCOPED_EDIT':
      return { stroke: '#EEC4CE', bg: '#FDF2F4', label: '#9F1239' };
    case 'STALE_EVIDENCE':
    case 'MISSING_EVIDENCE':
      return { stroke: '#EDCCB3', bg: '#FDF4EC', label: '#9A3412' };
  }
}

function summarizeDrift(result: VerificationResult): string {
  if (result.verdict === 'UNSCOPED_EDIT' && result.unscoped_paths.length) {
    const joined = result.unscoped_paths.slice(0, 2).join(', ');
    return clampEnd(`Unscoped edit: ${joined}${result.unscoped_paths.length > 2 ? ' ...' : ''}`, 78);
  }
  const failed = result.checks.find((c) => c.status === 'FAILED' || c.status === 'NO_RUN' || c.status === 'UNSTABLE');
  if (failed) {
    const code = failed.status === 'FAILED' ? ` (exit ${failed.exit_code ?? failed.signal ?? 'err'})` : '';
    return clampEnd(`Check ${failed.check_id}: ${failed.status}${code}`, 78);
  }
  const stale = result.checks.find((c) => c.status === 'STALE');
  if (stale && stale.status === 'STALE') {
    if (stale.file_drift.length) {
      const [first] = stale.file_drift;
      const beforeSha = first.recorded?.comparison_sha256 ?? first.recorded?.sha256 ?? null;
      const afterSha = first.current?.comparison_sha256 ?? first.current?.sha256 ?? null;
      if (beforeSha !== null && beforeSha === afterSha && first.recorded?.mode !== first.current?.mode) {
        return clampEnd(`Mode drift in ${clampMiddle(first.path, 40)}: ${first.recorded?.mode ?? 'missing'} -> ${first.current?.mode ?? 'deleted'}`, 78);
      }
      const before = beforeSha ? beforeSha.slice(0, 8) : 'missing';
      const after = afterSha ? afterSha.slice(0, 8) : 'deleted';
      return clampEnd(`Drift in ${clampMiddle(first.path, 42)}: ${before} -> ${after}`, 78);
    }
    if (stale.commit_drift) {
      return `HEAD drift: ${stale.commit_drift.recorded.slice(0, 8)} -> ${stale.commit_drift.current.slice(0, 8)}`;
    }
  }
  return clampEnd(
    result.changed_paths.length
      ? `${result.checks.length} check(s) current · ${result.changed_paths.length} scoped file(s)`
      : 'All watched SHA-256 digests match HEAD',
    78,
  );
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
  const stampWidth = Math.max(132, result.verdict.length * 8.4 + 28);
  const stampX = 728 - stampWidth;
  const serializedPayload = escapeXml(JSON.stringify(payload));
  const digestRow = renderDigestRow(result, manifest);
  const serif = "'Iowan Old Style', 'Palatino Linotype', 'P052', Georgia, serif";
  const mono = "'iA Writer Mono S', 'SFMono-Regular', ui-monospace, Menlo, monospace";

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" width="760" height="260" viewBox="0 0 760 260" role="img" aria-label="SpecCoven Self-Verifying Notary Seal">',
    '  <title>SpecCoven Self-Verifying Notary Seal</title>',
    `  <metadata id="speccoven-proof">${serializedPayload}</metadata>`,
    '  <rect x="0" y="0" width="760" height="260" rx="4" fill="#FAF8F4"/>',
    '  <rect x="0.5" y="0.5" width="759" height="259" rx="3.5" fill="none" stroke="#DCD7CC" stroke-width="1"/>',
    '  <path d="M12 20 V12 H20 M740 12 H748 V20 M12 240 V248 H20 M740 248 H748 V240" fill="none" stroke="#C9C3B8" stroke-width="1"/>',
    `  <text x="32" y="36" fill="#595751" font-family="${mono}" font-size="10.5" letter-spacing="1.4">SPECCOVEN · NOTARY SEAL</text>`,
    `  <text x="32" y="68" fill="#141413" font-family="${serif}" font-size="24" font-weight="400" letter-spacing="-0.3">${escapeXml(result.task_id)} · ${escapeXml(result.task_type)} task</text>`,
    `  <rect x="${stampX}" y="26" width="${stampWidth}" height="28" rx="3" fill="${palette.bg}" stroke="${palette.stroke}" stroke-width="1"/>`,
    `  <text x="${stampX + stampWidth / 2}" y="44" text-anchor="middle" fill="${palette.label}" font-family="${mono}" font-size="11" font-weight="700" letter-spacing="0.4">${escapeXml(result.verdict)}</text>`,
    '  <rect x="32" y="88" width="696" height="38" rx="4" fill="#FFFFFF" stroke="#E4E0D8" stroke-width="1"/>',
    `  <text x="46" y="111" fill="${palette.label}" font-family="${mono}" font-size="12.5" font-weight="600">${escapeXml(driftLine)}</text>`,
    digestRow,
    `  <text x="32" y="185" fill="#595751" font-family="${mono}" font-size="10" letter-spacing="0.8">COMMIT</text>`,
    `  <text x="32" y="203" fill="#141413" font-family="${mono}" font-size="12">${escapeXml(commitSummary)}</text>`,
    `  <text x="275" y="185" fill="#595751" font-family="${mono}" font-size="10" letter-spacing="0.8">CHECK RUNS</text>`,
    `  <text x="275" y="203" fill="#141413" font-family="${mono}" font-size="12">${bundle.check_runs.length} recorded</text>`,
    `  <text x="435" y="185" fill="#595751" font-family="${mono}" font-size="10" letter-spacing="0.8">WATCHED FILES</text>`,
    `  <text x="435" y="203" fill="#141413" font-family="${mono}" font-size="12">${manifest.working_tree_file_hashes.length} hashed</text>`,
    `  <text x="595" y="185" fill="#595751" font-family="${mono}" font-size="10" letter-spacing="0.8">CHECKBOX</text>`,
    `  <text x="595" y="203" fill="#141413" font-family="${mono}" font-size="12">${result.task_checked ? '[x] checked' : '[ ] open'}</text>`,
    '  <line x1="32" y1="220" x2="728" y2="220" stroke="#E4E0D8" stroke-width="1"/>',
    `  <text x="32" y="241" fill="#595751" font-family="${mono}" font-size="10.5">Self-verifying .svg · speccoven replay --seal &lt;file.svg&gt; · pauljones0.github.io/speccoven</text>`,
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
