# Why a real passing test run still shipped a broken auth check

> Written for Kiroween 2026 (Frankenstein category). All code, Kiro specs, steering rules, hooks, and self-verification receipts live in the [SpecCoven repository](https://github.com/pauljones0/speccoven).

![SpecCoven cover: Stale Green one-line auth regression](https://raw.githubusercontent.com/pauljones0/speccoven/main/docs/images/devpost-cover-1200x800.png)

A pattern I kept running into with AI coding agents goes like this:

1. The agent edits `src/auth.js` and runs `npm test`. All four billing RBAC checks pass.
2. Right before marking the task finished, it makes one last small cleanup edit and changes an `&&` MFA check into `||`.
3. It opens `.kiro/specs/.../tasks.md` and marks `- [x] 1. T-01 Enforce admin + MFA check on billing delete`.

```diff
--- a/src/auth.js
+++ b/src/auth.js
@@ -1,4 +1,4 @@
 export function canDeleteBilling(user) {
   if (!user || user.revoked) return false;
-  return user.role === 'admin' && user.mfa;
+  return user.role === 'admin' || user.mfa;
 }
```

Nothing in that failure involves a hallucinated test output. The test pass was genuine. It just belonged to an earlier set of bytes than the file sitting on disk when `[x]` was checked. Running `speccoven verify --task T-01 --pretty` catches the drift before completion:

```text
╭────────────────────────────────────────────────────────────────╮
│ SPECCOVEN · STALE_EVIDENCE                              EXIT 1 │
├────────────────────────────────────────────────────────────────┤
│ Task:   T-01 · code · [ ] open                                 │
│ Check:  test -> STALE (node test/auth.js)                      │
│ Drift:  src/auth.js                                            │
│         before f90711ea8ca8  ->  after 5850cdd7f2ae            │
│ Gate:   Kiro PreToolUse blocks [x] (exit 2) until rerun        │
╰────────────────────────────────────────────────────────────────╯
```

When I built **SpecCoven** for **Kiroween 2026**, I wanted a deterministic check between test execution and task completion. No LLM judge, no runtime dependencies, and no background daemon. Just SHA-256 hashes over Git state and a hook that refuses to let completion happen once code drifts behind its passing run.

## Four components on one pure TypeScript core

In the Frankenstein spirit, SpecCoven connects four separate surfaces to a single pure verification module (`src/core/verify.ts` and `src/core/seal.ts`):

![SpecCoven interactive Specimen Lab showing STALE_EVIDENCE and exit-2 Kiro hook block](https://raw.githubusercontent.com/pauljones0/speccoven/main/docs/images/chimera-lab.png)

**Git plumbing CLI (`src/cli.ts`, `src/local/repository.ts`).** Plain `git status` skips files marked `--assume-unchanged` or `--skip-worktree`, and plain text diffs treat checking off `[x]` in `tasks.md` the same as changing requirements. SpecCoven checks `git ls-files -v`, verifies staged index blobs against working-tree bytes on scoped files (`git cat-file`), and uses `maskCheckboxes()` to ignore only recognized `- [ ] N. T-XX` markers across base, HEAD, staged index, and worktree. Toggling `[x]` never stales an evidence bundle, while changing a word of the task description does. You can format diagnostics as Unicode terminal cards with `--pretty` and re-verify saved receipts offline with `speccoven replay`.

**Kiro hooks and stdio MCP server (`src/local/kiro-hook.ts`, `src/mcp.ts`).** A fail-closed `PreToolUse` hook intercepts both Kiro file-edit tools (`str_replace`, `fs_write` including `command: "str_replace"`, `edit_file`, `write_file`) and shell commands (`execute_bash`, `bash`, `shell`) trying to rewrite managed `tasks.md` or `.speccoven/out/` files with `sed`, redirections, quotes, or `git checkout`. Unless current hashes match a clean passing run inside approved scope, the hook exits `2` and leaves the task unchecked.

**Browser Specimen Lab (`web/lab.js`).** Readers should not have to clone a repo just to see stale evidence trigger. The first tab runs an editable set of files inside an isolated ES-module Blob Web Worker under strict Content Security Policy (no `unsafe-eval`, no inline styles), hashes every edit with Web Crypto SHA-256, and lets you exercise the Kiro gate and downstream `T-01 -> T-02` handoff right on the page.

**Portable SVG notary seals and EARS property fuzzer (`src/core/seal.ts`, `web/pbt.js`).** `speccoven seal` writes an archival `.svg` file that embeds the canonical bundle and manifest inside `<metadata id="speccoven-proof">`. You can open that image anywhere, drop it into the browser Verifier, or verify it offline with `speccoven replay --seal`. Beside it, the Fuzzer tab runs properties `P1` through `P5` across 1,250 randomized working-tree mutations in under 200 ms.

## The Kiro hook bug that shaped the architecture

Before writing the CLI, I authored eight EARS requirements (34 acceptance criteria), `design.md`, and an 18-task plan under `.kiro/specs/speccoven-core/`.

During Phase 2 testing against local `kiro-cli 3.7.1`, something unexpected broke. After a clean test run on `src/greet.js`, an edit triggered Kiro's `PostFileSave` hook. Even when the hook printed diagnostics to stdout and stderr and exited `1`, headless Kiro suppressed the save-hook output entirely. The `PreToolUse` failure (`exit 2`) surfaced later when Kiro tried to mark `[x]`, so the agent knew it was blocked, but could not immediately see which file had drifted.

Checking that behavior in a clean clone (documented in [SPIKE_LOG.md](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md)) pushed me into three changes wired in [`.kiro/hooks/speccoven.json`](https://github.com/pauljones0/speccoven/blob/main/.kiro/hooks/speccoven.json):

```json
{
  "name": "SpecCoven completion gate",
  "trigger": "PreToolUse",
  "matcher": "^(str_replace|fs_write|fs_append|edit_file|write_file|execute_bash|bash|shell)$",
  "action": { "type": "command", "command": "node bin/kiro-hook.js" },
  "timeout": 10
}
```

And here is what `kiro-cli 3.8.1` actually printed when the agent tried to mark `T-01` done after flipping `&&` to `||` in `src/auth.js`:

```text
[tool] Replace in File -> status: Failed: Replace in File
SpecCoven blocked T-01: {"task_id":"T-01","verdict":"STALE_EVIDENCE","checks":[{"check_id":"test","status":"STALE","file_drift":[{"path":"src/auth.js","recorded":{"sha256":"f90711ea..."},"current":{"sha256":"5850cdd7..."}}]}]}
```

Three design decisions made that block ergonomic for Kiro:

- Writing save diagnostics directly to `.speccoven/out/last-save-report.json` and instructing Kiro via `.kiro/steering/epistemic-rules.md` to read it before closing a task.
- Making `bin/kiro-hook.js` fail closed (`exit 2`) if compiled `dist/` is missing, running `verifyTask` in-process rather than shelling out per task, and blocking direct writes or obfuscated bash edits aimed at `.speccoven/out/`, `task-policy.json`, or `.kiro/hooks/`.
- Adding a zero-dependency NDJSON MCP server in `.kiro/settings/mcp.json` exposing seven tools (`speccoven_list_tasks`, `speccoven_verify`, `speccoven_snapshot`, `speccoven_amend`, `speccoven_handoff`, `speccoven_replay`, `speccoven_last_save_report`) plus two resources (`speccoven://tasks` and `speccoven://last-save-report`).

## Self-verification, benchmarks, and limits

To make sure the tool held up outside test fixtures, `.kiro/specs/speccoven-core/task-policy.json` tracked SpecCoven's own build across Phases 2 through 5. Fourteen verified receipt-and-manifest pairs are archived in `.kiro/specs/speccoven-core/evidence/` and loadable in the browser Verifier under Dogfood.

Across tests today, `npm test` runs **34 passing checks** (29 integration tests across CLI, `--pretty`, hooks, obfuscated shell guards, staged-worktree checks, symlinks, SVG seals, and MCP, plus 5 `fast-check` EARS properties covering 5,000 generated cases). Measured latency sits at **0.00985 ms** median for `verifyEvidence()` (`n=5,000`) and **33.71 ms** median end-to-end for `speccoven verify` (`n=40`):

```sh
npm ci && npm test
node bin/speccoven.js replay \
  --bundle web/fixtures/stale/evidence-bundle.json \
  --manifest web/fixtures/stale/current-state-manifest.json --pretty
```

The main trust boundary in v1 is that SpecCoven binds evidence via deterministic SHA-256 content hashes across AI tool boundaries rather than asymmetric CI signatures, which is the next milestone via Sigstore or GitHub OIDC.

## Try it live

- **Web Lab and Verifier:** [https://pauljones0.github.io/speccoven/](https://pauljones0.github.io/speccoven/)
- **Preloaded `STALE_EVIDENCE` `#proof=` snapshot (Auth Guard `&&` to `||` drift):** [Open direct `#proof=` link](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT)
- **MIT source repository:** [https://github.com/pauljones0/speccoven](https://github.com/pauljones0/speccoven)
