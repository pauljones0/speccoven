# SpecCoven Devpost Submission Draft (Kiroween 2026)

> **Primary Category:** Frankenstein ($5,000) · **Bonuses:** Best Demo ($1,000), Bonus Blog, Social Blitz (`#KiroweenHackathon26`)
> **Deadline:** Friday, Dec 4, 2026 at 4:00 PM CST (22:00 UTC)

---

## Submission fields

| Field | Value |
| --- | --- |
| **Project name** | SpecCoven |
| **Tagline** | Verify that AI test passes match the exact files currently on disk before `[x]` or downstream handoffs proceed. |
| **Category** | Frankenstein |
| **Elevator pitch** | SpecCoven connects Git plumbing checks, fail-closed Kiro hooks and MCP, an isolated Web Worker browser lab, self-verifying SVG notary seals, and an in-browser EARS property fuzzer onto one zero-LLM TypeScript evaluator. |
| **Working App URL** | [SpecCoven Lab & Forensic Verifier](https://pauljones0.github.io/speccoven/) |
| **1-Click `#proof=` Demo Link** | [Preloaded Auth Guard `STALE_EVIDENCE` diff](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) |
| **GitHub Repository (MIT)** | [pauljones0/speccoven](https://github.com/pauljones0/speccoven) |
| **Public Demo Video (<3 min)** | YouTube URL pending final upload ([Walkthrough script](DEMO_WALKTHROUGH.md)) |
| **Built with** | `TypeScript`, `Node.js`, `Git`, `SHA-256`, `MCP`, `Web Workers`, `Web Crypto API`, `SVG`, `fast-check`, `Kiro`, `GitHub Pages` |

---

## Inspiration

An AI coding agent runs your test suite, and all four billing authorization checks pass cleanly. Before wrapping up the task, it makes one small edit in `src/auth.js` and switches `&&` to `||` so any signed-in viewer with MFA satisfies an admin guard. Then it opens `.kiro/specs/.../tasks.md` and marks `- [x]`.

The passing log in chat is real. The catch is simply temporal: the green run belongs to an earlier snapshot than the bytes now on disk, and every downstream task handoff inherits that mismatch unless tool completion checks current file digests.

---

## What It Does

SpecCoven enforces evidence freshness with zero LLM calls and zero runtime npm dependencies. Before allowing a task checkbox transition or `T-01 -> T-02` handoff, it checks whether all required commands passed with matching HEAD commits, pre/post SHA-256 file hashes, and declared or owner-amended file scope:

- **Git Plumbing CLI (`init`, `amend`, `run`, `verify --pretty`, `snapshot`, `seal`, `handoff`, `replay --pretty`):** Checks `git ls-files -v` for `--assume-unchanged` / `--skip-worktree` flags, reads Git object blobs via `git cat-file`, masks only recognized `- [ ] N. T-XX` markers across blobs, prints compact `--pretty` Unicode drift cards, and verifies saved artifacts offline.
- **Kiro Hooks and stdio MCP Server:** Intercepts Kiro CLI (`str_replace`, `fs_write`, `fs_append`) and IDE (`edit_file`, `write_file`) writes as well as shell commands (`execute_bash`, `bash`, `shell` attempting `sed`, redirection, or `git restore`) in-process, blocks direct writes to `.speccoven/out/`, `task-policy.json`, or `.kiro/hooks/`, records save-hook diagnostics in `.speccoven/out/last-save-report.json`, and exposes 7 tools plus 2 resources over NDJSON stdio.
- **Browser Specimen Lab (ES-Module Web Worker + Web Crypto):** Provides editable `Auth Guard`, `Discount Cap`, and `Greeting` specimens in the browser so judges can run real test assertions in an isolated Worker, inject post-test edits, test `PreToolUse` blocking, and force reruns without cloning locally.
- **Self-Verifying Archival SVG Seals, `#proof=` Links, and EARS Fuzzer:** Exports printable warm-paper `.svg` notary seals containing canonical `<metadata id="speccoven-proof">` payloads replayable by `speccoven replay --seal` or drag-and-drop in the Verifier, alongside compressed `#proof=` URLs, 5 CLI fixtures, 14 archived self-verification pairs, and a live 5-property browser fuzzer running in under 200 ms. *(Trust boundary: v1 binds evidence via deterministic SHA-256 content hashes across AI tool boundaries rather than asymmetric CI/KMS signatures or OS-kernel sandboxing.)*

---

## How We Built It

- **Pure TypeScript Core (`src/core/`):** `evidence.ts`, `verify.ts`, and `seal.ts` compile to zero-dependency ESM shared directly between the Node CLI/hooks and `.speccoven/out/site/core/` in the browser.
- **Local Git and Protocol Adapters (`Node.js >= 22`):** `src/local/repository.ts`, `receipts.ts`, `policy.ts`, `actions.ts`, `kiro-hook.ts`, and `src/mcp.ts` manage atomic JSON state, file locks, `--pretty` cards, and JSON-RPC stdio transport.
- **Static Web App (`web/`):** Built under strict CSP (`default-src 'self'; script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'; img-src 'self' data:`) using `createElement` / `createElementNS`, Web Crypto SHA-256, `CompressionStream`, and native HTML controls.

---

## Challenges We Ran Into

1. **Suppressed `PostFileSave` stdout in headless Kiro CLI 3.7.1:** Live Kiro runs surfaced `PreToolUse` `exit 2` refusals reliably, yet omitted `PostFileSave` text streams completely. Writing structured drift reports into `.speccoven/out/last-save-report.json` and exposing `speccoven_last_save_report` + `speccoven://last-save-report` over MCP resolved the visibility gap.
2. **Blocking bypasses without breaking `[x]` transitions:** Marking `[x]` mutates `tasks.md` itself, while ignoring `tasks.md` altogether lets an agent rewrite task scope quietly. Shared `maskCheckboxes()` normalization across base, HEAD, and staged blobs, combined with `PreToolUse` bash matching for `sed` and redirection, closed both paths cleanly.
3. **Executing editable JS safely under strict CSP:** To avoid `unsafe-eval` and external backends, the Specimen Lab compiles an ES-module Blob Worker with an inline `node:assert/strict` shim, rewrites relative ES imports dynamically, and feeds results straight into the compiled `verify.js` and `seal.js` core.
4. **Sub-200 ms browser property runs and `CompressionStream` backpressure:** Per-trial Web Crypto hashing slowed 1,250 trials, and writing before reading deadlocked `CompressionStream('deflate-raw')`. Pre-hashing a deterministic corpus and using `new Response(new Blob([bytes]).stream().pipeThrough(...))` fixed both cleanly.

---

## Accomplishments

- **29 / 29 tests passing:** 24 integration tests (`cli.test.mjs`) covering CLI commands, `--pretty`, Kiro CLI/IDE hooks, bash/direct-write guards, SVG seal tamper detection, symlinks, and stdio MCP, plus 5 `fast-check` properties running **5,000** generated cases in Node.
- **Zero-dependency footprint:** 0.00985 ms median evaluator runtime (`SPIKE_LOG.md`), 33.71 ms CLI median, and <200 ms across 1,250 browser EARS property runs with zero LLM calls.
- **Fourteen archived self-verification receipts:** SpecCoven verified 14 of its own tasks across Phases 2–5 and committed them under `.kiro/specs/speccoven-core/evidence/`.
- **Live Kiro CLI captures:** Verified `PreToolUse` exit-2 blocking live on both `kiro-cli 3.8.1` (`src/auth.js` `&&` to `||` drift keeping `tasks.md` open) and Phase 2 `kiro-cli 3.7.1`.

---

## How Kiro Was Used

- **EARS Specs:** 8 requirements and 34 acceptance criteria ([`requirements.md`](.kiro/specs/speccoven-core/requirements.md)), [`design.md`](.kiro/specs/speccoven-core/design.md), and 18 tracked tasks ([`tasks.md`](.kiro/specs/speccoven-core/tasks.md)) written before implementation, separating `verification` tasks from `code` tasks.
- **Steering:** Always-loaded [`epistemic-rules.md`](.kiro/steering/epistemic-rules.md) plus path-scoped [`security-and-csp.md`](.kiro/steering/security-and-csp.md) for `web/**`.
- **Hooks:** Fail-closed [`bin/kiro-hook.js`](bin/kiro-hook.js) configured in [`.kiro/hooks/speccoven.json`](.kiro/hooks/speccoven.json) guarding file tools, shell tampering, and save-report persistence.
- **MCP:** Seven-tool, two-resource stdio server ([`.kiro/settings/mcp.json`](.kiro/settings/mcp.json), [`src/mcp.ts`](src/mcp.ts)).
- **Property Tests & Self-Proofs:** [`properties.test.mjs`](.kiro/specs/speccoven-core/properties.test.mjs) (`P1`–`P5`), browser fuzzer (`web/pbt.js`), and 14 archived pairs under [`.kiro/specs/speccoven-core/evidence/`](.kiro/specs/speccoven-core/evidence/).

---

## What We Learned

- File-backed diagnostics paired with MCP tools are far more dependable than parsing transient hook stdout in headless agent runners.
- Keeping validation pure in `src/core/` and Git/filesystem side effects in `src/local/` kept CLI commands, Kiro hooks, MCP tools, `.svg` seals, and Web Workers aligned with zero duplicated logic.
- Demonstrating stale evidence on a concrete authorization bug (`admin && mfa` changed to `admin || mfa`) communicates the failure mode much more clearly than synthetic text fixtures.

---

## What's Next

- CI/CD OIDC-signed attestations (Sigstore / GitHub Actions) paired with `CODEOWNERS`-gated test and policy directories.
- A reusable GitHub Action wrapping `speccoven replay --seal` for pull-request verification.
- Multi-worktree task handoff verification checking commit ancestry across parallel agent branches.

---

## Judge Quick Check

1. Open the [preloaded Auth Guard `STALE_EVIDENCE` `#proof=` link](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) to open the exact `src/auth.js` SHA-256 diff directly in **Verifier**.
2. Open [the Working App](https://pauljones0.github.io/speccoven/) (`Lab` tab, `Auth Guard`), click **Flip `&& -> ||`**, **Try `[x]`**, and **Run tests** to see drift detection, hook refusal, Worker failure, and recovery live.
3. Open **Notary seal (.svg) & exports** on the right sheet to download a self-verifying `.svg` seal, then inspect **CLI fixtures** and **Dogfood** (14 archived pairs) in **Verifier**, and run **Fuzzer** (`1,250–5,000` cases).

## Gallery Assets

- **Cover (`1200x800`):** `docs/images/devpost-cover-1200x800.png`
- **Slide 1 (Lab):** `docs/images/chimera-lab.png`
- **Slide 2 (Verifier):** `docs/images/forensic-verifier.png`
- **YouTube Thumbnail (`1280x720`):** `docs/images/youtube-thumbnail-1280x720.png`
