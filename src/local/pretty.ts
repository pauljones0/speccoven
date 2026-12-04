import type { VerificationResult, Verdict } from '../core/verify.js';
import { isPassingVerdict } from '../core/verify.js';

const INNER_WIDTH = 62;

function ansi(code: string, text: string, useColor: boolean): string {
  return useColor ? `\x1b[${code}m${text}\x1b[0m` : text;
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

function clampPlain(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  if (maxLen <= 3) return text.slice(0, maxLen);
  return `${text.slice(0, maxLen - 3)}...`;
}

function boxRow(plainText: string, styledText: string = plainText): string {
  const safePlain = clampPlain(plainText, INNER_WIDTH);
  const rendered = plainText.length > INNER_WIDTH ? safePlain : styledText;
  const pad = ' '.repeat(Math.max(0, INNER_WIDTH - safePlain.length));
  return `│ ${rendered}${pad} │`;
}

function describeTargetDetail(result: VerificationResult): string[] {
  if (result.verdict === 'UNSCOPED_EDIT' && result.unscoped_paths.length) {
    const shown = result.unscoped_paths.slice(0, 2).join(', ');
    const extra = result.unscoped_paths.length > 2 ? ` (+${result.unscoped_paths.length - 2} more)` : '';
    return [`Scope:  ${shown}${extra}`];
  }
  const stale = result.checks.find((c) => c.status === 'STALE');
  if (stale && stale.status === 'STALE') {
    if (stale.file_drift.length) {
      const first = stale.file_drift[0];
      const before = first.recorded?.sha256 ? first.recorded.sha256.slice(0, 12) : 'missing';
      const after = first.current?.sha256 ? first.current.sha256.slice(0, 12) : 'missing';
      const extra = stale.file_drift.length > 1 ? ` (+${stale.file_drift.length - 1} more)` : '';
      return [
        `Drift:  ${first.path}${extra}`,
        `        before ${before}  ->  after ${after}`,
      ];
    }
    if (stale.commit_drift) {
      return [`HEAD:   ${stale.commit_drift.recorded.slice(0, 12)} -> ${stale.commit_drift.current.slice(0, 12)}`];
    }
  }
  const failed = result.checks.find((c) => c.status === 'FAILED' || c.status === 'UNSTABLE' || c.status === 'NO_RUN');
  if (failed) {
    return [`Reason: check ${failed.check_id} (${failed.status}) requires a clean passing run`];
  }
  if (result.changed_paths.length) {
    const shown = result.changed_paths.slice(0, 2).join(', ');
    const extra = result.changed_paths.length > 2 ? ` (+${result.changed_paths.length - 2} more)` : '';
    return [`Scope:  ${shown}${extra}`];
  }
  return ['Proof:  All watched SHA-256 digests match HEAD'];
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
  const exitLabel = `EXIT ${isPassingVerdict(result.verdict) ? 0 : 1}`;
  const headerLeftPlain = `SPECCOVEN · ${result.verdict}`;
  const headerGap = Math.max(1, INNER_WIDTH - headerLeftPlain.length - exitLabel.length);
  const headerPlain = `${headerLeftPlain}${' '.repeat(headerGap)}${exitLabel}`;
  const headerStyled =
    `${ansi('1', 'SPECCOVEN', useColor)} · ${ansi(verdictTone(result.verdict), result.verdict, useColor)}` +
    `${' '.repeat(headerGap)}${ansi(isPassingVerdict(result.verdict) ? '32;1' : '31;1', exitLabel, useColor)}`;

  const latestCheck = result.checks[0];
  const checkLine = latestCheck
    ? `Check:  ${latestCheck.check_id} -> ${latestCheck.status} (${latestCheck.command})`
    : 'Check:  (none configured)';
  const taskLine = `Task:   ${result.task_id} · ${result.task_type} · ${result.task_checked ? '[x] checked' : '[ ] open'}`;
  const detailLines = describeTargetDetail(result);
  const gateLine = gateHint(result);

  const top = `╭${'─'.repeat(INNER_WIDTH + 2)}╮`;
  const sep = `├${'─'.repeat(INNER_WIDTH + 2)}┤`;
  const bottom = `╰${'─'.repeat(INNER_WIDTH + 2)}╯`;

  return [
    top,
    boxRow(headerPlain, headerStyled),
    sep,
    boxRow(taskLine),
    boxRow(checkLine),
    ...detailLines.map((line) => boxRow(line, ansi(line.startsWith('Drift:') || line.startsWith('Reason:') || line.startsWith('Scope:') ? '33' : '90', line, useColor))),
    boxRow(gateLine, ansi(isPassingVerdict(result.verdict) ? '32' : '31', gateLine, useColor)),
    bottom,
  ].join('\n');
}
