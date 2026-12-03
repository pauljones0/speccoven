# SpecCoven Core Implementation Plan

Run tasks in phase order. Use the `T-XX` identifier when invoking SpecCoven and the numbered item when selecting a Kiro task. Record a base, scope, and required checks for each managed task before editing.

## Phase 1 — CLI spike

The [live spike transcript](../../../SPIKE_LOG.md) records the Phase 1 checks on the demo repository. See the [archived SpecCoven receipts](evidence/phase-2/) for T-01 through T-07.

- [x] 1. T-01 Capture a required check against Git and working-tree hashes
  - `task_type: code`. Define the versioned inputs and add local task policy, Git capture, and `speccoven run`. Verify that success, failure, and a change during execution yield distinct recorded observations.
  - _Requirements: 1.1, 1.2, 1.3, 1.4_
- [x] 2. T-02 Evaluate freshness and scope with the shared verifier
  - `task_type: code`. After T-01, add deterministic evaluation and `speccoven verify`. Verify each primary verdict, path-level hash drift, and valid completion on an already-implemented code task.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 6.1_
- [x] 3. T-03 Demonstrate and measure the stale-test loop
  - `task_type: verification`. After T-02, capture a pass in a fresh demo repo, edit one scoped source line, check off the demo task, and record the nonzero stale verdict and exact output in `SPIKE_LOG.md`. Rerun the check and confirm `VALID`. Record controls and timings. Pause for GO / NARROW.
  - _Requirements: 2.1, 2.2, 2.3, 2.5, 2.6, 2.7, 6.2_

## Phase 2 — Properties and Kiro integration

- [x] 4. T-04 Prove the four linked correctness properties
  - `task_type: code`. After T-02 and the phase checkpoint, implement P1–P4 with fast-check in this spec directory. Run the suite and record the replay instructions for any counterexample.
  - _Requirements: 2.2, 2.4, 2.5, 3.2_
- [x] 5. T-05 Verify completion and watched saves from Kiro
  - `task_type: code`. After T-02 and the phase checkpoint, commit hook definitions under `.kiro/hooks/`. Exercise a passing and a stale completion through Kiro's built-in Edit tool, and confirm that the agent reads a save report naming the changed path.
  - _Requirements: 4.1, 4.2_
- [x] 6. T-06 Gate one handoff on the source task
  - `task_type: code`. After T-02 and the phase checkpoint, add `speccoven handoff --from T-01 --to T-02`. Check that stale evidence returns nonzero and only a source `VALID` verdict emits the brief.
  - _Requirements: 4.3_
- [x] 7. T-07 Dogfood receipts on the SpecCoven repo
  - `task_type: verification`. After T-04, T-05, and T-06, gather and verify real receipts from this repo, update managed checkboxes, and link the paired observations in the spike log and Kiro usage notes.
  - _Requirements: 1.2, 2.1, 2.4, 2.6_

## Phase 3 — Browser Receipt Verifier

- [x] 8. T-08 Export a current-state manifest from the CLI
  - `task_type: code`. After Phase 2, add `speccoven snapshot` and validate its output against the same types used by `verify`.
  - _Requirements: 5.1, 6.1_
- [x] 9. T-09 Verify a user-supplied file pair in the browser
  - `task_type: code`. After T-08, wire local JSON inputs to the shared TypeScript evaluator. Show per-check status, both hashes for each drifted path, provenance, and clear input errors.
  - _Requirements: 5.2, 5.5, 5.6, 6.1_
- [x] 10. T-10 Add four live fixtures and a post-test edit toggle
  - `task_type: code`. After T-09, generate the four fixture pairs with the CLI. Recompute results when switching pairs or changing the simulated file hash, and confirm that clearing the toggle restores the original input.
  - _Requirements: 5.3, 5.4_
- [x] 11. T-11 Verify CLI/browser parity and performance
  - `task_type: verification`. After T-10, compare diagnostics for reordered file lists and all fixture pairs. Exercise malformed and incompatible uploads. Record the CLI and browser timings against the demo cases.
  - _Requirements: 5.2, 5.6, 5.7, 6.1, 6.2_
- [x] 12. T-12 Deploy and exercise the Working App URL
  - `task_type: code`. After T-11, deploy the static app. From a clean browser session, run a built-in fixture, upload a real pair, toggle a file edit, and record the public URL in `SUBMISSION_CHECKLIST.md`.
  - _Requirements: 5.2, 5.3, 5.4, 5.5_

## Phase 4 — Chimera Lab & Forensic Overhaul

- [x] 13. T-13 Add standalone CLI replay, shared checkbox masking, and fail-closed Kiro hooks
  - `task_type: code`. Export `maskCheckboxes` from `src/core/evidence.ts`, implement `speccoven replay --bundle --manifest`, add fail-closed `bin/kiro-hook.js` with IDE/CLI payload support, and add regression tests.
  - _Requirements: 7.1, 7.2_
- [x] 14. T-14 Build the Live Specimen Lab with isolated Web Worker execution
  - `task_type: code`. After T-13, build the interactive virtual repo workspace with Web Worker check runs, Web Crypto SHA-256 hashing, simulated Kiro `[x]` and handoff gates, live scope amendment composer, and CLI export.
  - _Requirements: 7.3_
- [x] 15. T-15 Overhaul the Forensic Verifier with five fixtures, dogfood loader, and visual forensics
  - `task_type: code`. After T-13, add the `missing` fixture, index SpecCoven's archived dogfood receipts in `build-web.mjs`, add drag-and-drop/paste inputs, render scope/amendment badges, Hash DNA diffing, full run history, and the SVG provenance graph.
  - _Requirements: 7.4_
- [x] 16. T-16 Add the browser EARS property fuzzer and verify the Chimera release
  - `task_type: verification`. After T-14 and T-15, wire the seeded browser fuzzer (`P1`–`P5`), fix `SPIKE_LOG.md`, run all CLI/PBT/Chromium checks cleanly, and verify the live GitHub Pages deployment.
  - _Requirements: 6.2, 7.5_

## Phase 5 — Kiro MCP Server & Ergonomic Policy CLI

- [x] 17. T-17 Add `speccoven init`, `speccoven amend`, and the zero-dependency MCP server
  - `task_type: code`. Implement atomic policy initialization and scope amendments in `src/local/policy.ts`, share action handlers via `src/local/actions.ts`, expose 7 NDJSON stdio MCP tools and 2 resources in `bin/speccoven-mcp.js` (`src/mcp.ts`), add SVG Forensic Seals (`src/core/seal.ts`) and PreToolUse shell/control-file guards (`src/local/kiro-hook.ts`), and configure `.kiro/settings/mcp.json`.
  - _Requirements: 8.1, 8.2, 8.3_
- [x] 18. T-18 Verify MCP stdio protocol, `init`/`amend` integration, and live release
  - `task_type: verification`. After T-17, pass CLI + MCP integration tests, capture dogfood receipts under `.kiro/specs/speccoven-core/evidence/phase-5/`, verify browser parity, and redeploy to GitHub Pages.
  - _Requirements: 8.1, 8.2, 8.3_
