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
| **Working App URL** | [SpecCoven Lab & Verifier](https://pauljones0.github.io/speccoven/) |
| **1-Click `#proof=` Demo Link** | [Preloaded Auth Guard `STALE_EVIDENCE` diff](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) |
| **GitHub Repository (MIT)** | [pauljones0/speccoven](https://github.com/pauljones0/speccoven) |
| **Public Demo Video (<3 min)** | YouTube URL pending final upload (`1:54` Director's Cut, [Walkthrough script](https://github.com/pauljones0/speccoven/blob/main/DEMO_WALKTHROUGH.md)) |
| **Bonus Blog URL (DEV.to)** | [Why a real passing test run still shipped a broken auth check](https://dev.to/pauljones0/why-a-real-passing-test-run-still-shipped-a-broken-auth-check-4bed) |
| **Social Blitz URL (LinkedIn)** | [`#KiroweenHackathon26` post on LinkedIn](https://www.linkedin.com/posts/pauljones0_dev-community-share-7534642593322848257-cQHx/) |
| **Built with** | `TypeScript`, `Node.js`, `Git`, `SHA-256`, `MCP`, `Web Workers`, `Web Crypto API`, `SVG`, `fast-check`, `Kiro`, `GitHub Pages` |

---

## Inspiration

An AI coding agent runs your test suite, and all four billing authorization checks pass cleanly. Before wrapping up the task, it makes one small edit in `src/auth.js` and switches `&&` to `||` so any signed-in viewer with MFA satisfies an admin guard. Then it opens `.kiro/specs/.../tasks.md` and marks `- [x]`.

The passing log in chat is real. The catch is simply temporal: the green run belongs to an earlier snapshot than the bytes now on disk, and every downstream task handoff inherits that mismatch unless tool completion checks current file digests.

---

## What It Does

SpecCoven stitches four incompatible environments (local Git plumbing, Kiro PreToolUse hooks and MCP, an isolated browser ES-module Web Worker, and portable SVG notary seals) onto a single deterministic TypeScript core so every surface enforces identical verdicts with zero LLM calls and zero runtime npm dependencies. Before allowing a task checkbox transition or `T-01 -> T-02` handoff, it checks whether all required commands passed with matching HEAD commits, pre/post SHA-256 file hashes, and declared or owner-amended file scope:

- **Git Plumbing CLI (`init`, `amend`, `run`, `verify --pretty`, `snapshot`, `seal`, `handoff`, `replay --pretty`):** Checks `git ls-files -v` for `--assume-unchanged` / `--skip-worktree` flags, enforces staged-vs-worktree consistency on in-scope files (`git cat-file`), masks only recognized `- [ ] N. T-XX` markers across blobs, prints compact `--pretty` Unicode drift cards, and verifies saved artifacts offline.
- **Kiro Hooks and stdio MCP Server:** Intercepts Kiro CLI (`str_replace`, `fs_write` including `command: "str_replace"`, `fs_append`) and IDE (`edit_file`, `write_file`) writes as well as obfuscated shell commands (`execute_bash`, `bash`, `shell` attempting `sed`/`gsed`/`awk`, quote/backslash escapes, parent dir deletion, or `git restore`) in-process, blocks direct writes to `.speccoven/out/`, `task-policy.json`, or `.kiro/hooks/`, records save-hook diagnostics in `.speccoven/out/last-save-report.json`, and exposes 7 tools plus 2 resources over NDJSON stdio.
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

- **34 / 34 tests passing:** 29 integration tests (`cli.test.mjs`) covering CLI commands, `--pretty`, Kiro CLI/IDE hooks, obfuscated bash/staged-worktree/direct-write guards, SVG seal tamper/truncation/mode-drift checks, symlinks, and stdio MCP, plus 5 `fast-check` properties running **5,000** generated cases in Node.
- **Zero-dependency footprint:** 0.00985 ms median evaluator runtime ([`SPIKE_LOG.md`](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md)), 33.71 ms CLI median, and <200 ms across 1,250 browser EARS property runs with zero LLM calls.
- **Fourteen archived self-verification receipts:** SpecCoven verified 14 of its own tasks across Phases 2–5 and committed them under [`.kiro/specs/speccoven-core/evidence/`](https://github.com/pauljones0/speccoven/tree/main/.kiro/specs/speccoven-core/evidence/).
- **Live Kiro CLI captures:** Verified `PreToolUse` exit-2 blocking live on both `kiro-cli 3.8.1` (`src/auth.js` `&&` to `||` drift keeping `tasks.md` open) and Phase 2 `kiro-cli 3.7.1`.

---

## How Kiro Was Used

SpecCoven was built spec-first inside Kiro before writing production verification code, using `.kiro/` artifacts as both design blueprint and live dogfood enforcement boundary. First, we authored 8 EARS requirements and 34 numbered acceptance criteria in [`requirements.md`](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/requirements.md), coupled with [`design.md`](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/design.md) and an 18-task plan in [`tasks.md`](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/tasks.md) separating `code` tasks from zero-edit `verification` tasks. Always-loaded steering in [`epistemic-rules.md`](https://github.com/pauljones0/speccoven/blob/main/.kiro/steering/epistemic-rules.md) paired with path-scoped CSP steering in [`security-and-csp.md`](https://github.com/pauljones0/speccoven/blob/main/.kiro/steering/security-and-csp.md) for `web/**` kept DOM construction free of `innerHTML` and inline styles.

During live Phase 2 testing on `kiro-cli 3.7.1`, headless Kiro dropped `PostFileSave` stdout even when the hook failed, hiding which file had drifted when `PreToolUse` blocked `[x]`. Writing structured diagnostics to `.speccoven/out/last-save-report.json` and exposing a zero-dependency 7-tool, 2-resource stdio MCP server ([`.kiro/settings/mcp.json`](https://github.com/pauljones0/speccoven/blob/main/.kiro/settings/mcp.json), [`src/mcp.ts`](https://github.com/pauljones0/speccoven/blob/main/src/mcp.ts)) turned silent hook failures into structured tool responses. The fail-closed hook wrapper [`bin/kiro-hook.js`](https://github.com/pauljones0/speccoven/blob/main/bin/kiro-hook.js) ([`.kiro/hooks/speccoven.json`](https://github.com/pauljones0/speccoven/blob/main/.kiro/hooks/speccoven.json)) blocks stale `[x]` transitions and obfuscated shell edits at exit `2`, verified live in `kiro-cli 3.8.1`, while [`properties.test.mjs`](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/properties.test.mjs) (`P1`–`P5`) and 14 archived pairs under [`.kiro/specs/speccoven-core/evidence/`](https://github.com/pauljones0/speccoven/tree/main/.kiro/specs/speccoven-core/evidence/) prove SpecCoven verified its own build.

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

1. Open the [preloaded Auth Guard `STALE_EVIDENCE` `#proof=` link](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) to inspect the exact `src/auth.js` SHA-256 drift directly in **Verifier**.
2. Open [the Working App](https://pauljones0.github.io/speccoven/) (`Lab` tab, `Auth Guard`), click **Flip `&& -> ||`**, **Try `[x]`**, and **Run tests** to see drift detection, hook refusal, Worker failure, and recovery live.
3. Open **Notary seal (.svg) & exports** in **Lab** to download a self-verifying `.svg` seal, inspect **CLI fixtures** and **Dogfood** (14 archived pairs) in **Verifier**, and run **Fuzzer** (`1,250–5,000` cases).

## Gallery Assets (Attach Directly in Devpost Form)

- **Cover (`1200x800`):** [`docs/images/devpost-cover-1200x800.png`](https://raw.githubusercontent.com/pauljones0/speccoven/main/docs/images/devpost-cover-1200x800.png)
- **Slide 1 (Lab):** [`docs/images/chimera-lab.png`](https://raw.githubusercontent.com/pauljones0/speccoven/main/docs/images/chimera-lab.png)
- **Slide 2 (Verifier):** [`docs/images/forensic-verifier.png`](https://raw.githubusercontent.com/pauljones0/speccoven/main/docs/images/forensic-verifier.png)
- **YouTube Thumbnail (`1280x720`):** [`docs/images/youtube-thumbnail-1280x720.png`](https://raw.githubusercontent.com/pauljones0/speccoven/main/docs/images/youtube-thumbnail-1280x720.png)
