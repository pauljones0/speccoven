# My AI Agent Checked `[x]` on Stale Tests—So I Built a Four-Limb Chimera for Kiroween 2026

> **Kiroween 2026 (Frankenstein Category)** · How Kiro’s EARS specs, steering files, fail-closed `PreToolUse` / `PostFileSave` hooks, zero-dep MCP server, and property-based tests shaped **SpecCoven**.

---

Here is a quiet bug that almost every developer using AI coding assistants has watched happen in slow motion:

1. Your agent edits `src/auth.js` and runs `npm test`. **All 4 billing RBAC checks pass.**
2. Before checking off `tasks.md`, the agent makes one more "tiny cleanup" edit—turning an `&&` MFA check into an `||`.
3. It opens `.kiro/specs/.../tasks.md` and marks `- [x] 1. T-01 Enforce admin + MFA check on billing delete`.

Notice the trap: **the test pass was 100% real.** No test was mocked. No LLM hallucinated stdout. The pass simply belonged to an *earlier set of bytes* than the file now sitting on disk.

When I started building **SpecCoven** for **Kiroween 2026**, I wanted an uncompromisingly deterministic circuit breaker—**zero LLM tokens, zero runtime npm dependencies, zero cloud backend**—that stops an agent cold the moment evidence drifts behind the codebase.

---

## Why "Frankenstein": Four Disparate Limbs, One TypeScript Brain

Instead of shipping yet another wrapper script, we stitched **four completely different runtimes and verification mechanisms** onto a single pure TypeScript evaluator (`verifyEvidence`) and portable SVG seal codec (`seal.ts`):

1. **Limb 1 — Git Plumbing Forensics CLI (`src/cli.ts`, `src/local/repository.ts`):**
   `git status` alone misses `--assume-unchanged` and `--skip-worktree` stealth flags, and naive diffs can't tell toggling `[x]` in `tasks.md` apart from sneaking new scope into the task prose. SpecCoven inspects `git ls-files -v`, reads Git blobs directly via `git cat-file`, masks *only* recognized `- [ ] N. T-XX` checkboxes across base/HEAD/index/worktree via `maskCheckboxes()`, snapshots pre/post-check SHA-256 digests, and replays bundles offline via `speccoven replay`.
2. **Limb 2 — Kiro Hooks & Zero-Dependency MCP Server (`src/local/kiro-hook.ts`, `src/mcp.ts`):**
   A fail-closed `PreToolUse` hook intercepts BOTH Kiro CLI/IDE file edits (`str_replace`, `fs_write`, `edit_file`, `write_file`) AND shell bypasses (`execute_bash`, `bash`, `shell` attempting `sed`/`>` on managed `tasks.md` or `.speccoven/out/`), exiting `2` unless current bytes match a fresh passing check within declared or owner-amended scope.
3. **Limb 3 — In-Browser Specimen Lab (`web/lab.js`):**
   Judges shouldn't have to `npm install` to feel stale evidence happen. In Tab 1 of our static GitHub Pages app, an editable virtual repo executes real JS assertions inside an isolated **ES-module Blob Web Worker** (2-second timeout + strict CSP with zero `unsafe-eval` or inline styles), hashes bytes live with **Web Crypto SHA-256**, triggers Kiro's `[x]` gate live, and lets an agent's forced test rerun unmask the exact security regression it tried to smuggle through.
4. **Limb 4 — Self-Verifying Forensic Seals & Browser EARS Fuzzer (`src/core/seal.ts`, `web/pbt.js`):**
   `speccoven seal` (and the browser UI) renders dark-gothic `.svg` verdict badges embedding canonical `<metadata id="speccoven-proof">` proof payloads alongside compressed `#proof=` permalinks—so an image seal *itself* can be dropped back into Forensic Verifier or replayed via `speccoven replay --seal`. Right beside it, an in-browser seeded EARS fuzzer runs `P1`–`P5` across thousands of randomized byte mutations in under 200 ms.

---

## The Kiro Bug Hunt That Changed Our Architecture

Before writing a single line of CLI code, we wrote **EARS requirements** (8 requirements, 34 acceptance criteria), an architectural `design.md`, and an 18-task `tasks.md` inside `.kiro/specs/speccoven-core/`.

Then came **Phase 2 live Kiro CLI V3 testing**—and an unexpected wall.

When our agent edited `src/greet.js` after a clean test pass, Kiro CLI 3.7.1 triggered `PostFileSave`. Even when our hook wrote to stdout, stderr, and exited `1`, **the headless Kiro output stream swallowed the save-hook message completely**. The `PreToolUse` block (`exit 2`) surfaced, which meant Kiro could tell a task was blocked, yet had no fast way to see *which file* drifted without re-running external checks.

That discovery led to three design shifts documented across `DECISIONS.md` and `SPIKE_LOG.md`:

- **File-backed save channel + steering:** `PostFileSave` writes structured drift diagnostics to `.speccoven/out/last-save-report.json`, and `.kiro/steering/epistemic-rules.md` directs Kiro to inspect it before attempting `[x]`.
- **Fail-closed `bin/kiro-hook.js` + in-process verification + shell guard:** Because compiled `dist/` stays out of Git, a clean checkout could silently skip missing compiled hooks—so `bin/kiro-hook.js` explicitly exits `2` if `dist/` is missing, runs `verifyTask` in-process instead of spawning one CLI process per task, and guards bash commands against `sed`/`>` tampering on `tasks.md` or receipts.
- **Zero-dependency NDJSON MCP Server (`.kiro/settings/mcp.json`):** Exposing `speccoven_list_tasks`, `speccoven_verify`, `speccoven_snapshot`, `speccoven_amend`, `speccoven_handoff`, `speccoven_replay`, `speccoven_last_save_report`, plus `speccoven://tasks` and `speccoven://last-save-report` natively over stdio gave Kiro first-class protocol visibility into save drift and approvals.

---

## Dogfooding SpecCoven on SpecCoven

Rather than testing only on a toy repo, we wired `.kiro/specs/speccoven-core/task-policy.json` to govern SpecCoven's own build across Phases 2, 3, 4, and 5—archiving **14 verified receipt + manifest pairs** right inside `.kiro/specs/speccoven-core/evidence/` and exposing all 14 inside the live Forensic Verifier's **Dogfood** tab.

Every EARS invariant—post-check byte drift (`P1`), zero-edit verification (`P2`), fresh rerun recovery (`P3`), append-only owner amendments (`P4`), and input-order parity (`P5`)—runs continuously both in Node (`fast-check`, 5,000 cases) and directly in the browser under Web Crypto.

---

## Try SpecCoven Live (No Install Required)

- **Interactive Chimera Lab & Forensic Verifier:** https://pauljones0.github.io/speccoven/ *(Click **▶ Play Stale-Evidence Demo** on the default **Auth Guard** specimen to watch the 1-line `&&` → `||` regression trigger `STALE_EVIDENCE`, slam Kiro's `PreToolUse` gate at `exit 2`, and fail a forced Worker rerun cold.)*
- **MIT Source & Committed `.kiro/` Tree:** https://github.com/pauljones0/speccoven
