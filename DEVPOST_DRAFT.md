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
| Built with | TypeScript, Node.js, Git Plumbing, SHA-256, Web Workers, Web Crypto API, SVG, Kiro CLI/Hooks, fast-check, GitHub Pages |

## Project description

A coding agent can run tests, make one more edit, and check off its task `[x]` using a pass from the previous version. The test result was real. Its cryptographic link to the code being handed off was broken.

SpecCoven solves this as a **four-limb Frankenstein Chimera** powered by one shared, zero-LLM TypeScript evaluator:
1. **Git Plumbing Forensics (CLI):** Audits Git index flags (`ls-files -v`), strips only recognized `[ ]`/`[x]` checkbox markers across Git blobs (`cat-file`), snapshots before/after SHA-256 digests around check runs, and supports standalone verification via `speccoven replay --bundle --manifest`.
2. **AI Agent Governance (Kiro V3/IDE):** Fail-closed `bin/kiro-hook.js` gate blocking premature checkbox completion (`PreToolUse`, exit `2`) and exposing post-save hash drift (`PostFileSave`) across both Kiro CLI and Kiro IDE tool payloads.
3. **Interactive Specimen Lab (ES-Module Web Worker + Web Crypto):** Edit virtual JS code directly in the browser, execute `test/greet.js` inside an isolated Web Worker, trigger Kiro's `[x]` gate and `T-01 → T-02` handoff live, approve append-only scope amendments, and export real receipts replayable in the CLI.
4. **Forensic Verifier & In-Browser EARS Fuzzer:** Inspects 5 real CLI fixtures (`VALID`, `STALE_EVIDENCE`, `UNSCOPED_EDIT`, `MISSING_EVIDENCE`, `VERIFICATION_ONLY_PASS`), SpecCoven's own archived dogfood receipts, or dropped/pasted JSON with SHA-256 DNA strips, character-level hash diffs, and an SVG provenance timeline—plus a live seeded EARS property fuzzer (`P1`–`P5`).

**Trust boundary:** In **Forensic Verifier**, the browser strictly compares the two supplied JSON artifacts without executing commands or inspecting an unseen local repository. The **Live Specimen Lab** runs only editable virtual JS modules inside a local Web Worker for interactive demonstration. [Working App](https://pauljones0.github.io/speccoven/) · [CLI and browser workflow](https://github.com/pauljones0/speccoven#use-the-cli)

## How Kiro was used

**Specs and steering.** I wrote the EARS requirements, design, and task plan before building the verifier. The spec distinguishes a task with stale evidence from a verification task with fresh evidence and zero edits. The steering file asks Kiro to read the saved path-level diagnostic and scope its completion claim to the check evidence. [Requirements](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/requirements.md) · [Steering](https://github.com/pauljones0/speccoven/blob/main/.kiro/steering/epistemic-rules.md)

**Hooks.** In Kiro CLI V3, the agent changed one line in `src/greet.js`. The save hook wrote a local JSON report with the stale path. Kiro read it, and the Pre Tool Use hook then blocked Kiro’s proposed checkbox edit. The task stayed unchecked until the test reran and Kiro successfully retried. Two captured headless runs had omitted the save-hook output. Routing the diagnosis to a readable report made that step observable in the actual session. [Hook definitions](https://github.com/pauljones0/speccoven/blob/main/.kiro/hooks/speccoven.json) · [Live Kiro acceptance](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md#live-kiro-acceptance)

**Property tests and dogfooding.** Four fast-check properties generated 4,000 total cases for mutation, zero-edit verification, fresh reruns, and explicit scope amendments. Kiro checked off seven of SpecCoven’s own tasks after their checks passed. Each archived receipt is paired with the manifest from its point of verification. [Property tests](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/properties.test.mjs) · [Seven receipt pairs](https://github.com/pauljones0/speccoven/tree/main/.kiro/specs/speccoven-core/evidence/phase-2)

## Judge quick check

1. Open the Working App — it lands in **Live Specimen Lab** at `VALID` after running `test/greet.js` in an ES-module Web Worker.
2. Click **2. Sneak 1-Line Edit** to see `STALE_EVIDENCE`, highlighted SHA-256 chunk diffs on `src/greet.js`, and **3. Try Kiro [x] Gate** blocking the checkbox (`exit 2`). Click **1. Run Check (Worker)** to restore `VALID`, pass the gate, and emit a `T-01 → T-02` handoff brief.
3. Switch to **02 · Forensic Verifier** to inspect all 5 CLI fixtures, SpecCoven's 11 archived dogfood pairs (`phase-2/T-01`..`T-07` and `phase-4/T-13`..`T-16`), or uploaded/pasted pairs, and flip **Simulate 1-line post-test edit**.
4. Switch to **03 · Invariant Fuzzer** and click **Run EARS Property Suite** to execute 1,250+ randomized EARS invariants live in <200 ms.

The browser accepts real CLI exports through **Upload / Paste**. The repository documents the local Kiro workflow and package test commands. The published app was exercised in incognito with a real T-08 pair. It reported `VALID`, `STALE_EVIDENCE` for `src/cli.ts`, then `VALID` again. [Published app acceptance](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md#github-pages-acceptance)

## Before submitting

Add the public YouTube URL and the links for any bonuses actually entered. Submit by Friday, December 4 at 2:00 PM PST, 4:00 PM CST, or 22:00 UTC. [Kiroween 2026 submission requirements](https://kiroween.devpost.com/) · [Official rules](https://kiroween.devpost.com/rules)
