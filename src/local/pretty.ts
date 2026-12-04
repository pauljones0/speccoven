import type { VerificationResult, Verdict } from '../core/verify.js';
import { isPassingVerdict } from '../core/verify.js';

function boxInnerWidth(): number {
  if (!process.stdout.isTTY) return 62;
  const cols = process.stdout.columns ?? 66;
  return Math.max(54, Math.min(72, cols - 4));
}

function ansi(code: string | undefined, text: string, useColor: boolean): string {
  return useColor && code ? `\x1b[${code}m${text}\x1b[0m` : text;
}

function verdictTone(verdict: Verdict): string {
  switch (verdict) {
    case 'VALID':
      return '32;1';
    case 'VERIFICATION_ONLY_PASS':
      return '36;1';
    case 'UNSCOPED_EDIT':
      return '31;1';
    case 'STALE_EVIDENCE':
    case 'MISSING_EVIDENCE':
      return '33;1';
  }
}

function sanitizeControl(text: string): string {
  return text.replace(/[\r\n\t\x00-\x1f\x7f]+/g, ' ');
}

function clampPlain(text: string, maxLen: number): string {
  const clean = sanitizeControl(text);
  if (clean.length <= maxLen) return clean;
  if (maxLen <= 3) return clean.slice(0, maxLen);
  return `${clean.slice(0, maxLen - 3)}...`;
}

function boxRow(plainText: string, innerWidth: number, toneCode?: string, useColor = false): string {
  const safePlain = clampPlain(plainText, innerWidth);
  const pad = ' '.repeat(Math.max(0, innerWidth - safePlain.length));
  return `│ ${ansi(toneCode, safePlain, useColor)}${pad} │`;
}

function describeTargetDetail(result: VerificationResult): string[] {
  if (result.verdict === 'UNSCOPED_EDIT' && result.unscoped_paths.length) {
    const shown = result.unscoped_paths.slice(0, 2).join(', ');
    const extra = result.unscoped_paths.length > 2 ? ` (+${result.unscoped_paths.length - 2} more)` : '';
    return [`Scope:  ${shown}${extra}`];
  }
  const failed = result.checks.find((c) => c.status === 'FAILED' || c.status === 'UNSTABLE' || c.status === 'NO_RUN');
  if (failed) {
    const code = failed.status === 'FAILED' ? ` exit ${failed.exit_code ?? failed.signal ?? 'err'}` : '';
    return [`Reason: check ${failed.check_id} (${failed.status}${code}) requires a clean pass`];
  }
  const stale = result.checks.find((c) => c.status === 'STALE');
  if (stale && stale.status === 'STALE') {
    if (stale.file_drift.length) {
      const first = stale.file_drift[0];
      const beforeSha = first.recorded?.comparison_sha256 ?? first.recorded?.sha256 ?? null;
      const afterSha = first.current?.comparison_sha256 ?? first.current?.sha256 ?? null;
      const extra = stale.file_drift.length > 1 ? ` (+${stale.file_drift.length - 1} more)` : '';
      if (beforeSha !== null && beforeSha === afterSha && first.recorded?.mode !== first.current?.mode) {
        return [
          `Drift:  ${first.path}${extra}`,
          `        mode ${first.recorded?.mode ?? 'missing'}  ->  ${first.current?.mode ?? 'deleted'}`,
        ];
      }
      const before = beforeSha ? beforeSha.slice(0, 12) : 'missing';
      const after = afterSha ? afterSha.slice(0, 12) : 'deleted';
      return [
        `Drift:  ${first.path}${extra}`,
        `        before ${before}  ->  after ${after}`,
      ];
    }
    if (stale.commit_drift) {
      return [`HEAD:   ${stale.commit_drift.recorded.slice(0, 12)} -> ${stale.commit_drift.current.slice(0, 12)}`];
    }
  }
  if (result.changed_paths.length) {
    const shown = result.changed_paths.slice(0, 2).join(', ');
    const extra = result.changed_paths.length > 2 ? ` (+${result.changed_paths.length - 2} more)` : '';
    return [`Scope:  ${shown}${extra}`];
  }
  return ['Proof:  All watched SHA-256 digests match HEAD'];
}

function describeChecks(result: VerificationResult): string[] {
  if (!result.checks.length) return ['Check:  (none configured)'];
  const ordered = [...result.checks].sort((a, b) => Number(a.status === 'PASS') - Number(b.status === 'PASS'));
  const shown = ordered.slice(0, 3);
  const lines = shown.map((c, idx) => {
    const suffix = idx === shown.length - 1 && ordered.length > 3 ? ` (+${ordered.length - 3} more)` : '';
    return `Check:  ${c.check_id} -> ${c.status} (${c.command})${suffix}`;
  });
  return lines;
}

function gateHint(result: VerificationResult): string {
  switch (result.verdict) {
    case 'VALID':
      return 'Gate:   Ready for Kiro [x] completion & handoff';
    case 'VERIFICATION_ONLY_PASS':
      return 'Gate:   Ready for Kiro [x] (zero code edits observed)';
    case 'STALE_EVIDENCE':
      return 'Gate:   Kiro PreToolUse blocks [x] (exit 2) until rerun';
    case 'MISSING_EVIDENCE':
      return 'Gate:   Kiro PreToolUse blocks [x] (exit 2) until pass';
    case 'UNSCOPED_EDIT':
      return 'Gate:   Run speccoven amend or revert unscoped files';
  }
}

/**
 * Format a compact, screenshot-friendly Unicode verification card for CLI --pretty output.
 */
export function formatPrettyVerification(result: VerificationResult, useColor = false): string {
  const innerWidth = boxInnerWidth();
  const exitLabel = `EXIT ${isPassingVerdict(result.verdict) ? 0 : 1}`;
  const headerLeftPlain = `SPECCOVEN · ${result.verdict}`;
  const headerGap = Math.max(1, innerWidth - headerLeftPlain.length - exitLabel.length);
  const headerPlain = `${headerLeftPlain}${' '.repeat(headerGap)}${exitLabel}`;
  const headerStyled =
    headerPlain.length <= innerWidth
      ? `${ansi('1', 'SPECCOVEN', useColor)} · ${ansi(verdictTone(result.verdict), result.verdict, useColor)}` +
        `${' '.repeat(headerGap)}${ansi(isPassingVerdict(result.verdict) ? '32;1' : '31;1', exitLabel, useColor)}`
      : null;

  const headerRow = headerStyled
    ? `│ ${headerStyled}${' '.repeat(Math.max(0, innerWidth - headerPlain.length))} │`
    : boxRow(headerPlain, innerWidth, verdictTone(result.verdict), useColor);

  const checkLines = describeChecks(result);
  const taskLine = `Task:   ${result.task_id} · ${result.task_type} · ${result.task_checked ? '[x] checked' : '[ ] open'}`;
  const detailLines = describeTargetDetail(result);
  const gateLine = gateHint(result);

  const top = `╭${'─'.repeat(innerWidth + 2)}╮`;
  const sep = `├${'─'.repeat(innerWidth + 2)}┤`;
  const bottom = `╰${'─'.repeat(innerWidth + 2)}╯`;

  return [
    top,
    headerRow,
    sep,
    boxRow(taskLine, innerWidth),
    ...checkLines.map((line) => boxRow(line, innerWidth)),
    ...detailLines.map((line) => boxRow(
      line,
      innerWidth,
      line.startsWith('Drift:') || line.startsWith('Reason:') || line.startsWith('Scope:') || line.startsWith('HEAD:') ? '33' : '90',
      useColor,
    )),
    boxRow(gateLine, innerWidth, isPassingVerdict(result.verdict) ? '32' : '31', useColor),
    bottom,
  ].join('\n');
}

/**
 * Format an INVALID_INPUT error cleanly when --pretty is passed on verify/replay.
 */
export function formatPrettyError(message: string, useColor = false): string {
  const innerWidth = boxInnerWidth();
  const exitLabel = 'EXIT 2';
  const left = 'SPECCOVEN · INVALID_INPUT';
  const gap = Math.max(1, innerWidth - left.length - exitLabel.length);
  const headerPlain = `${left}${' '.repeat(gap)}${exitLabel}`;
  const headerStyled =
    headerPlain.length <= innerWidth
      ? `${ansi('1', 'SPECCOVEN', useColor)} · ${ansi('31;1', 'INVALID_INPUT', useColor)}${' '.repeat(gap)}${ansi('31;1', exitLabel, useColor)}`
      : null;
  const headerRow = headerStyled
    ? `│ ${headerStyled}${' '.repeat(Math.max(0, innerWidth - headerPlain.length))} │`
    : boxRow(headerPlain, innerWidth, '31;1', useColor);

  const top = `╭${'─'.repeat(innerWidth + 2)}╮`;
  const sep = `├${'─'.repeat(innerWidth + 2)}┤`;
  const bottom = `╰${'─'.repeat(innerWidth + 2)}╯`;
  return [
    top,
    headerRow,
    sep,
    boxRow(`Error:  ${message}`, innerWidth, '31', useColor),
    bottom,
  ].join('\n');
}
