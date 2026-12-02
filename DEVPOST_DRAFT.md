# SpecCoven Devpost draft

## Submission fields

| Field | Draft |
| --- | --- |
| Project name | SpecCoven |
| Category | Frankenstein |
| Elevator pitch | A Frankenstein verification chimera stitching Git plumbing forensics, Kiro agent gates, Web Worker check runs, and browser EARS fuzzing to catch stale AI test evidence before `[x]` ships. |
| Working App | [Chimera Lab & Forensic Verifier](https://pauljones0.github.io/speccoven/) |
| Source | [Public MIT-licensed GitHub repo](https://github.com/pauljones0/speccoven) |
| Public demo | YouTube URL pending recording and publication |
| Built with | TypeScript, Node.js, Git Plumbing, SHA-256, MCP (JSON-RPC stdio), Web Workers, Web Crypto API, SVG, Kiro CLI/Hooks, fast-check, GitHub Pages |

## Project description

A coding agent can run tests, make one more edit, and check off its task `[x]` using a pass from the previous version. The test result was real. Its cryptographic link to the code being handed off was broken.

SpecCoven solves this as a **four-limb Frankenstein Chimera** powered by one shared, zero-LLM TypeScript evaluator:
1. **Git Plumbing Forensics (CLI):** Audits Git index flags (`ls-files -v`), strips only recognized `[ ]`/`[x]` checkbox markers across Git blobs (`cat-file`), snapshots before/after SHA-256 digests around check runs, scaffolds policies (`speccoven init`), appends scope approvals (`speccoven amend`), and supports standalone verification via `speccoven replay --bundle --manifest`.
2. **AI Agent Governance (Kiro Hooks & MCP Server):** Fail-closed `bin/kiro-hook.js` gate blocking premature checkbox completion (`PreToolUse`, exit `2`) and exposing post-save hash drift (`PostFileSave`), paired with a zero-dependency NDJSON stdio MCP server (`.kiro/settings/mcp.json`) exposing six live verification tools directly inside Kiro.
3. **Interactive Specimen Lab (ES-Module Web Worker + Web Crypto):** Edit virtual JS code directly in the browser, execute `test/greet.js` inside an isolated Web Worker, trigger Kiro's `[x]` gate and `T-01 → T-02` handoff live, approve append-only scope amendments, and export real receipts replayable in the CLI.
4. **Forensic Verifier & In-Browser EARS Fuzzer:** Inspects 5 real CLI fixtures (`VALID`, `STALE_EVIDENCE`, `UNSCOPED_EDIT`, `MISSING_EVIDENCE`, `VERIFICATION_ONLY_PASS`), SpecCoven's own archived dogfood receipts, or dropped/pasted JSON with SHA-256 DNA strips, character-level hash diffs, and an SVG provenance timeline—plus a live seeded EARS property fuzzer (`P1`–`P5`).

**Trust boundary:** In **Forensic Verifier**, the browser strictly compares the two supplied JSON artifacts without executing commands or inspecting an unseen local repository. The **Live Specimen Lab** runs only editable virtual JS modules inside a local Web Worker for interactive demonstration. [Working App](https://pauljones0.github.io/speccoven/) · [CLI and browser workflow](https://github.com/pauljones0/speccoven#use-the-cli)

## How Kiro was used

**Specs and steering.** I wrote the EARS requirements, design, and task plan before building the verifier. The spec distinguishes a task with stale evidence from a verification task with fresh evidence and zero edits. The steering file asks Kiro to read the saved path-level diagnostic and scope its completion claim to the check evidence. [Requirements](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/requirements.md) · [Steering](https://github.com/pauljones0/speccoven/blob/main/.kiro/steering/epistemic-rules.md)

**Hooks & MCP.** In Kiro CLI V3, the agent changed one line in `src/greet.js`. The save hook wrote a local JSON report with the stale path. Kiro read it, and the Pre Tool Use hook then blocked Kiro’s proposed checkbox edit. The task stayed unchecked until the test reran and Kiro successfully retried. Two captured headless runs had omitted the save-hook output. Routing the diagnosis to a readable report—and exposing `speccoven_verify` / `speccoven_last_save_report` through SpecCoven's stdio MCP server—made that state directly inspectable by Kiro tools. [Hook definitions](https://github.com/pauljones0/speccoven/blob/main/.kiro/hooks/speccoven.json) · [MCP config](https://github.com/pauljones0/speccoven/blob/main/.kiro/settings/mcp.json) · [Live Kiro acceptance](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md#live-kiro-acceptance)

**Property tests and dogfooding.** Four fast-check properties generated 4,000 total cases in Node (plus a live 5-property Web Crypto suite in the browser) for mutation, zero-edit verification, fresh reruns, explicit scope amendments, and input-order parity. SpecCoven dogfooded on itself across 13 tasks, archiving paired receipts and manifests across Phases 2, 4, and 5. [Property tests](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/properties.test.mjs) · [Phase 2 receipts](https://github.com/pauljones0/speccoven/tree/main/.kiro/specs/speccoven-core/evidence/phase-2) · [Phase 4 receipts](https://github.com/pauljones0/speccoven/tree/main/.kiro/specs/speccoven-core/evidence/phase-4) · [Phase 5 receipts](https://github.com/pauljones0/speccoven/tree/main/.kiro/specs/speccoven-core/evidence/phase-5)

## Judge quick check

1. Open the Working App — it lands in **Live Specimen Lab** at `VALID` after running `test/greet.js` in an ES-module Web Worker.
2. Click **▶ Play Stale-Evidence Demo** (or step manually: **2. Sneak 1-Line Edit** to see `STALE_EVIDENCE`, inline source-code line diff on `src/greet.js`, DNA bar shift, and **3. Try Kiro [x] Gate** blocking `[x]` at `exit 2`; then **1. Run Check** to restore `VALID`, pass `[x]`, and emit `T-01 → T-02`).
3. Switch to **02 · Forensic Verifier** to inspect all 5 CLI fixtures, SpecCoven's 13 archived dogfood pairs (`phase-2/T-01`..`T-07`, `phase-4/T-13`..`T-16`, `phase-5/T-17`..`T-18`), or uploaded/pasted pairs, and flip **Simulate 1-line post-test edit**.
4. Switch to **03 · Invariant Fuzzer** and click **Run EARS Property Suite** to execute 1,250+ randomized EARS invariants live in <200 ms.

The browser accepts real CLI exports through **Upload / Paste**, and any browser-exported pair verifies identically offline via `speccoven replay`. Both the published **Live Specimen Lab** and **Forensic Verifier** passed live incognito and headless Chromium acceptance with zero console, CSP, or network errors. [Published app acceptance](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md#github-pages-acceptance)

## Before submitting

Add the public YouTube URL and the links for any bonuses actually entered. Submit by Friday, December 4 at 2:00 PM PST, 4:00 PM CST, or 22:00 UTC. [Kiroween 2026 submission requirements](https://kiroween.devpost.com/) · [Official rules](https://kiroween.devpost.com/rules)
