# Why a real passing test run still shipped a broken auth check

> Written for Kiroween 2026 (Frankenstein category). All code, Kiro specs, steering rules, hooks, and self-verification receipts live in the [SpecCoven repository](https://github.com/pauljones0/speccoven).

A pattern I kept running into with AI coding agents goes like this:

1. The agent edits `src/auth.js` and runs `npm test`. All four billing RBAC checks pass.
2. Right before marking the task finished, it makes one last small cleanup edit and changes an `&&` MFA check into `||`.
3. It opens `.kiro/specs/.../tasks.md` and marks `- [x] 1. T-01 Enforce admin + MFA check on billing delete`.

Nothing in that failure involves a hallucinated test output. The test pass was genuine. It just belonged to an earlier set of bytes than the file sitting on disk when `[x]` was checked.

When I built **SpecCoven** for **Kiroween 2026**, I wanted a deterministic check between test execution and task completion. No LLM judge, no runtime dependencies, and no background daemon. Just SHA-256 hashes over Git state and a hook that refuses to let completion happen once code drifts behind its passing run.

## Four components on one pure TypeScript core

In the Frankenstein spirit, SpecCoven connects four separate surfaces to a single pure verification module (`src/core/verify.ts` and `src/core/seal.ts`):

**Git plumbing CLI (`src/cli.ts`, `src/local/repository.ts`).** Plain `git status` skips files marked `--assume-unchanged` or `--skip-worktree`, and plain text diffs treat checking off `[x]` in `tasks.md` the same as changing requirements. SpecCoven checks `git ls-files -v`, reads Git objects directly via `git cat-file`, and uses `maskCheckboxes()` to ignore only recognized `- [ ] N. T-XX` markers across base, HEAD, staged index, and worktree. Toggling `[x]` never stales an evidence bundle, while changing a word of the task description does. You can also format diagnostics as Unicode terminal cards with `--pretty` and re-verify saved receipts offline with `speccoven replay`.

**Kiro hooks and stdio MCP server (`src/local/kiro-hook.ts`, `src/mcp.ts`).** A fail-closed `PreToolUse` hook intercepts both Kiro file-edit tools (`str_replace`, `fs_write`, `edit_file`, `write_file`) and shell commands (`execute_bash`, `bash`, `shell`) trying to rewrite managed `tasks.md` or `.speccoven/out/` files with `sed` or redirection. Unless current hashes match a clean passing run inside approved scope, the hook exits `2` and leaves the task unchecked.

**Browser Specimen Lab (`web/lab.js`).** Readers should not have to clone a repo just to see stale evidence trigger. The first tab runs an editable set of files inside an isolated ES-module Blob Web Worker under strict Content Security Policy (no `unsafe-eval`, no inline styles), hashes every edit with Web Crypto SHA-256, and lets you exercise the Kiro gate and downstream `T-01 -> T-02` handoff right on the page.

**Portable SVG notary seals and EARS property fuzzer (`src/core/seal.ts`, `web/pbt.js`).** `speccoven seal` writes an archival `.svg` file that embeds the canonical bundle and manifest inside `<metadata id="speccoven-proof">`. You can open that image anywhere, drop it into the browser Verifier, or verify it offline with `speccoven replay --seal`. Beside it, the Fuzzer tab runs properties `P1` through `P5` across 1,250 randomized working-tree mutations in under 200 ms.

## The Kiro hook bug that shaped the architecture

Before writing the CLI, I authored eight EARS requirements (34 acceptance criteria), `design.md`, and an 18-task plan under `.kiro/specs/speccoven-core/`.

During Phase 2 testing against local `kiro-cli 3.7.1`, something unexpected broke. After a clean test run on `src/greet.js`, our edit triggered Kiro's `PostFileSave` hook. Even when the hook printed diagnostics to stdout and stderr and exited `1`, headless Kiro suppressed the save-hook output entirely. The `PreToolUse` failure (`exit 2`) surfaced later when Kiro tried to mark `[x]`, so the agent knew it was blocked, but could not immediately see which file had drifted.

Checking that behavior in a clean clone (documented in [SPIKE_LOG.md](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md)) pushed me into three changes:

- Writing save diagnostics directly to an ignored file at `.speccoven/out/last-save-report.json` and instructing Kiro via `.kiro/steering/epistemic-rules.md` to read it before closing a task.
- Making `bin/kiro-hook.js` fail closed (`exit 2`) if compiled `dist/` is missing, running `verifyTask` in-process rather than shelling out per task, and blocking direct writes or bash edits aimed at `.speccoven/out/`, `task-policy.json`, or `.kiro/hooks/` (verified live on `kiro-cli 3.8.1`).
- Adding a zero-dependency NDJSON MCP server in `.kiro/settings/mcp.json` exposing seven tools (`speccoven_list_tasks`, `speccoven_verify`, `speccoven_snapshot`, `speccoven_amend`, `speccoven_handoff`, `speccoven_replay`, `speccoven_last_save_report`) plus two resources (`speccoven://tasks` and `speccoven://last-save-report`), giving Kiro structured tool access to save drift.

## Self-verification and limits

To make sure the tool held up outside test fixtures, `.kiro/specs/speccoven-core/task-policy.json` tracked SpecCoven's own build across Phases 2 through 5. Fourteen verified receipt-and-manifest pairs are archived in `.kiro/specs/speccoven-core/evidence/` and loadable in the browser Verifier under Dogfood.

Across tests today, `npm test` runs 29 passing checks (24 integration tests across CLI, `--pretty`, hooks, shell guards, symlinks, SVG seals, and MCP, plus 5 `fast-check` EARS properties covering 5,000 generated cases). The main trust boundary to keep in mind is that v1 binds evidence via deterministic SHA-256 content hashes across AI tool calls rather than asymmetric CI signatures, which is the clear next step via Sigstore or GitHub OIDC.

## Try it live

- **Preview artwork:** `docs/images/devpost-cover-1200x800.png`
- **Web Lab and Verifier:** [https://pauljones0.github.io/speccoven/](https://pauljones0.github.io/speccoven/)
- **Preloaded `STALE_EVIDENCE` `#proof=` snapshot (Auth Guard `&&` to `||` drift):** [Open direct `#proof=` link](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT)
- **MIT source repository:** [https://github.com/pauljones0/speccoven](https://github.com/pauljones0/speccoven)
