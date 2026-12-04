# SpecCoven Devpost Submission Draft (Kiroween 2026)

> **Target Category:** Frankenstein ($5,000) · **Priority Bonuses:** Best Demo ($1,000), Bonus Blog (2,000 credits), Social Blitz (`#KiroweenHackathon26`)
> **Deadline:** Friday, Dec 4, 2026 at 4:00 PM CST (2:00 PM PST / 22:00 UTC)

---

## Submission fields

| Field | Value |
| --- | --- |
| **Project name** | SpecCoven |
| **Tagline** | Tests passed. Agent edited 1 line. Checked `[x]` anyway. SpecCoven blocks stale `[x]` at SHA-256 speed. |
| **Category** | Frankenstein |
| **Elevator pitch** | A Frankenstein verification chimera stitching Git plumbing forensics, fail-closed Kiro hooks & MCP, an isolated Web Worker specimen lab, self-verifying SVG seals, and an in-browser EARS fuzzer onto one zero-LLM TypeScript core so agents can't ship stale tests. |
| **Working App URL** | [Chimera Lab & Forensic Verifier](https://pauljones0.github.io/speccoven/) |
| **1-Click `#proof=` Demo Link** | [Preloaded Auth Guard `STALE_EVIDENCE` diff](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) |
| **GitHub Repository (MIT)** | [pauljones0/speccoven](https://github.com/pauljones0/speccoven) |
| **Public Demo Video (<3 min)** | YouTube URL pending Stage 4 ElevenLabs-voiced 1080p production ([Walkthrough script](DEMO_WALKTHROUGH.md)) |
| **Built with** | `TypeScript`, `Node.js`, `Git`, `SHA-256`, `MCP`, `Web Workers`, `Web Crypto API`, `SVG`, `fast-check`, `Kiro`, `GitHub Pages` |

---

## Inspiration

An AI coding agent runs your test suite—all 4 billing authorization assertions pass in 12 milliseconds. Before marking its task complete, the agent cleans up one line in `src/auth.js`, changing `&&` to `||` so any viewer with MFA passes an admin-only check. Seconds later, it opens `.kiro/specs/.../tasks.md` and flips `[ ]` to `[x]`.

The green test log in chat was real. No LLM hallucinated stdout. Its SHA-256 content bond to the bytes now sitting on disk had quietly broken—and every downstream task handoff from `T-01` to `T-02` inherits that false certainty unless verification is bound byte-for-byte to the codebase and blocked *at the tool boundary* before `[x]` lands.

---

## What It Does

SpecCoven is a deterministic verification gate and forensic workbench powered by **zero LLM tokens** and **zero runtime npm dependencies**. Before an agent marks `[x]` or hands off a task, SpecCoven proves whether every required check exited `0` cleanly on the *exact* Git `HEAD`, working-tree SHA-256 digests, and declared/amended scope currently on disk:

- **Limb 1 — Git Plumbing Forensics CLI (`init`, `amend`, `run`, `verify --pretty`, `snapshot`, `seal`, `handoff`, `replay --pretty`):** Audits `git ls-files -v` against hidden `--assume-unchanged` / `--skip-worktree` flags, masks only `- [ ] N. T-XX` checkboxes across Git blobs (`git cat-file`), verifies pre/post-check stability, prints screenshot-ready Unicode drift cards with `--pretty`, and replays exported artifacts anywhere offline.
- **Limb 2 — Fail-Closed Kiro Hooks & Zero-Dep MCP Server:** Intercepts Kiro CLI (`str_replace`, `fs_write`, `fs_append`) and IDE (`edit_file`, `write_file`) checkbox edits and direct control-file writes (`.speccoven/out/`, `task-policy.json`, `.kiro/hooks/`) *in-process*, blocks shell tampering (`execute_bash`, `bash`, `shell` running `sed`, `1>`/`>>` redirection, or `git checkout`/`restore`), canonicalizes symlinked working directories, writes post-save drift to `.speccoven/out/last-save-report.json`, and exposes 7 tools + 2 MCP resources over NDJSON stdio.
- **Limb 3 — In-Browser Specimen Lab (ES-Module Web Worker + Web Crypto):** Lets anyone edit virtual code (`Auth Guard`, `Discount Cap`, `Greeting`), run real assertions in a sandboxed Blob Worker, sneak post-test bugs, watch Kiro's `PreToolUse` gate block `[x]` at `exit 2`, and force a rerun that unmasks the latent security failure.
- **Limb 4 — Self-Verifying Obsidian SVG Seals, `#proof=` Permalinks & EARS Fuzzer:** Exports portable obsidian `.svg` verdict seals carrying canonical `<metadata id="speccoven-proof">` SHA-256 content payloads + embedded BEFORE/AFTER DNA digest strips (rendered live inline in the lab, dropped into Tab 2, or replayed via `speccoven replay --seal`), one-click `Copy Receipt Card`, compressed zero-backend `#proof=` links (`~952 B–1.06 KB`), 5 CLI fixtures, 14 archived SpecCoven dogfood pairs, and a live 5-property browser EARS fuzzer running in under 200 ms. *(Honest trust boundary: v1 binds evidence via deterministic SHA-256 content hashes across AI tool boundaries—not asymmetric CI/KMS signatures or OS-kernel sandboxing, which are scoped under What's Next.)*

---

## How We Built It

- **Shared Pure Core (`TypeScript 5.9`, zero runtime deps):** `src/core/evidence.ts`, `src/core/verify.ts`, and `src/core/seal.ts` compile cleanly to ESM modules shared identically between Node CLI/MCP hooks and the static GitHub Pages browser app (`dist/core/` → `.speccoven/out/site/core/`).
- **Local Adapters (`Node.js >= 22`, `Git` plumbing):** `src/local/repository.ts`, `receipts.ts`, `policy.ts`, `actions.ts`, `kiro-hook.ts`, and `src/mcp.ts` bind `verifyEvidence` to local working trees, file locks, atomic writes, and JSON-RPC 2.0 stdio transport.
- **Browser UI & Workers (Vanilla ESM, Web Crypto API, Web Workers, SVG, `CompressionStream`):** Built under strict CSP (`default-src 'self'; script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'; img-src 'self' data:`) with safe `createElement` / `createElementNS` DOM construction, CSS hash DNA color classes, and native `<progress>` telemetry.
- **Pipeline:** `git status/ls-files/cat-file` → pre/post SHA-256 snapshot → `verifyEvidence()` + `evaluateCompletionGate()` → `exit 2` Kiro gate / `.svg` seal / offline `speccoven replay`.

---

## Challenges We Ran Into

1. **Headless Kiro CLI 3.7.1 swallowed `PostFileSave` stdout:** In Phase 2 live acceptance testing (`SPIKE_LOG.md`), Kiro surfaced `PreToolUse` `exit 2` blocks clearly but discarded `PostFileSave` text even with non-zero exits. We pivoted cleanly: `PostFileSave` writes `.speccoven/out/last-save-report.json`, steering rules instruct Kiro to read it, and `speccoven_last_save_report` + `speccoven://last-save-report` expose it natively via MCP.
2. **Stopping shell & Git-index evasion without breaking checkbox completion:** Toggling `[ ]` → `[x]` mutates `tasks.md` itself, while ignoring `tasks.md` altogether would let agents rewrite acceptance criteria silently. We solved this with shared `maskCheckboxes()` normalization across base/`HEAD`/staged blobs, `git ls-files -v` flag checks, and a `PreToolUse` shell matcher blocking `sed`/redirection on managed task and receipt files.
3. **Byte-identical CLI/browser execution under strict CSP:** Running user-edited JS specs safely without `unsafe-eval` or a backend meant synthesizing an ES-module Blob Worker with an inline `node:assert/strict` shim, rewriting relative ES imports dynamically, and feeding the resulting observations into the exact compiled `verify.js` and `seal.js` used on the command line.
4. **Hitting `< 200 ms` browser PBT & avoiding `CompressionStream` deadlocks:** Naive per-trial Web Crypto hashing exceeded `200 ms`, so we pre-hashed a deterministic byte/bit-flip corpus (`Promise.all`), dropping 1,250 browser evaluations to **96.20 ms eval / 112.40 ms total**. During final hardening, our Chromium test also caught a classic `TransformStream` backpressure deadlock in `#proof=` encoding when writing before reading; replacing it with `new Response(new Blob([bytes]).stream().pipeThrough(...))` fixed compression cleanly (`~952 B–1.06 KB` URLs).

---

## Accomplishments That We're Proud Of

- **29 / 29 passing tests** (`24` CLI / `--pretty` / Kiro hook / shell & direct-write guard / seal / symlink / MCP stdio tests + `5` `fast-check` properties generating **5,000 randomized cases** in Node).
- **Sub-millisecond core speed:** **0.00985 ms** median core evaluation (`SPIKE_LOG.md`), **33.71 ms** CLI median, and **96.20 ms** across 1,250 live browser EARS invariant runs—with **0 LLM tokens** and **0 runtime dependencies**.
- **Self-verifying dogfood archive:** SpecCoven verified **14 of its own tasks** across Phases 2, 3, 4, and 5 and archived the paired receipts and manifests inside `.kiro/specs/speccoven-core/evidence/`.
- **Real `kiro-cli 3.8.1` + `3.7.1` live captures:** Captured an authentic `kiro-cli 3.8.1` agent hitting `PreToolUse` `exit 2` refusal (`STALE_EVIDENCE` on `src/auth.js` `&&`→`||`, keeping `tasks.md` at `- [ ]`), building on Phase 2 `Kiro CLI 3.7.1` block-and-recovery acceptance (`SPIKE_LOG.md`).

---

## How Kiro Was Used

- **Specs (EARS):** 8 requirements and 34 EARS acceptance criteria ([`requirements.md`](.kiro/specs/speccoven-core/requirements.md)), architectural [`design.md`](.kiro/specs/speccoven-core/design.md), and 18 tracked tasks ([`tasks.md`](.kiro/specs/speccoven-core/tasks.md)) authored *before* implementation—explicitly modeling `verification`-only tasks separately from `code` tasks.
- **Steering:** Always-loaded [`epistemic-rules.md`](.kiro/steering/epistemic-rules.md) preventing conflation of test freshness with semantic correctness, plus file-matched [`security-and-csp.md`](.kiro/steering/security-and-csp.md) governing `web/**` under strict CSP.
- **Hooks:** Fail-closed [`bin/kiro-hook.js`](bin/kiro-hook.js) registered in [`.kiro/hooks/speccoven.json`](.kiro/hooks/speccoven.json) handling Kiro CLI & IDE edit payloads, shell tampering commands (`execute_bash`/`bash`/`shell`), and `.speccoven/out/last-save-report.json`.
- **MCP:** Zero-dependency NDJSON stdio server ([`.kiro/settings/mcp.json`](.kiro/settings/mcp.json), [`src/mcp.ts`](src/mcp.ts)) exposing 7 tools + 2 live resources.
- **Property-Based Testing & Dogfooding:** Linked [`properties.test.mjs`](.kiro/specs/speccoven-core/properties.test.mjs) (`P1`–`P5`) + interactive browser twin (`web/pbt.js`) + 14 archived pairs under [`.kiro/specs/speccoven-core/evidence/`](.kiro/specs/speccoven-core/evidence/).

---

## What We Learned

- File-backed save reports + native MCP tools turn noisy or suppressed agent hook streams into deterministic, inspectable context.
- Separation between pure validation core (`src/core/`) and Git/filesystem adapters (`src/local/`) lets CLI tools, agent hooks, MCP servers, image metadata codecs, and browser sandboxes share exact semantics without drift.
- Replacing a benign `hello world` fixture with a real RBAC bug (`src/auth.js`) transforms how developers understand stale evidence: blocking `[x]` stops real vulnerabilities from shipping.

---

## What's Next

- **Signed CI / OIDC Attestations:** Pair SpecCoven's portable receipts and SVG seals with Sigstore / GitHub Actions workflow identities and `CODEOWNERS`-locked test directories for production team enforcement.
- **Pull-Request Gate:** Package `speccoven replay --seal` as a turnkey GitHub Action check on PRs.
- **Multi-Agent Handoff Chains:** Link verified downstream receipts across parallel agent worktrees so `T-02` verifies upstream commit ancestry cryptographically.

---

## Judge Quick Check

1. **Instant 1-click zero-install proof:** Open the [preloaded Auth Guard `STALE_EVIDENCE` `#proof=` link](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) to land straight in **02 · Forensic Verifier** inspecting the `&&` → `||` `src/auth.js` SHA-256 mismatch (`STALE_EVIDENCE`) with zero clicks.
2. Open [the Working App](https://pauljones0.github.io/speccoven/) — lands in **01 · Live Specimen Lab** on **Auth Guard (`src/auth.js`)**.
3. Click **`▶ Watch AI Cheat`** (or click **`2. Sneak 1-Line Bug`** → **`3. Try [x] Gate`** → **`1. Run Tests`** to watch `&&`→`||` trigger `STALE_EVIDENCE`, slam Kiro's gate at `exit 2`, update the live obsidian SVG seal inline, fail the forced Worker rerun with `SECURITY: viewer granted billing delete`, then recover and hand off `T-01 → T-02`).
4. Click **`Export Seal (.svg)`** or **`Copy Receipt Card`** (or try **`Shell sed Cheat`** and **`Simulated Kiro MCP Wiretap Preview`**), switch to **02 · Forensic Verifier**, inspect all **5 CLI fixtures** + **14 archived Dogfood pairs**, or drop the exported `.svg` seal / open a `#proof=` URL to re-verify zero-backend.
5. Switch to **03 · Invariant Fuzzer** and click **`Run EARS Property Suite`** to run 1,250–5,000 EARS cases live in `<200 ms`.

## Gallery Assets Ready for Upload

- **Cover (`1200×800`):** `docs/images/devpost-cover-1200x800.png`
- **Slide 1 (Lab):** `docs/images/chimera-lab.png`
- **Slide 2 (Verifier):** `docs/images/forensic-verifier.png`
- **YouTube Custom Thumbnail (`1280×720`):** `docs/images/youtube-thumbnail-1280x720.png`
