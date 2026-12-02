# Decisions

## 2026-11-28 — Receipt and verification design

| Design | What can be verified | Cost in six days |
| --- | --- | --- |
| Signed build attestations with a runner and key distribution | Runner identity, check statements, and tree identity | Runner deployment, key lifecycle, and browser trust setup consume the spike and demo window. |
| Git object bundles with a Merkle proof for each watched path | Content membership in committed Git objects | Capturing dirty files still requires a second representation. Browser object handling adds time and reduces clarity in the demo. |
| Pure JSON receipt and SHA-256 file manifest | Check coverage, HEAD equality, per-path drift, and declared scope from two inputs | A local Git adapter and one pure TypeScript evaluator are enough to ship a CLI and a static browser app. |

**Decision.** Use pure JSON and SHA-256 manifests. Comparing actual digests and the recorded HEAD against a separately captured current manifest detects the stale-test case, including an edit made after tests passed. Per-path records make the result explainable, and the evaluator can run locally without a service. Authenticity of the capture and test execution depends on the source of the supplied files.

**Revisit if** the Phase 1 positive or negative control fails, or measured verification of the demo tree misses the 200 ms target after a deep dive. Capture the measurements and decision in [SPIKE_LOG.md](SPIKE_LOG.md).

**Phase 1 result.** The installed CLI reported the exact drifted path and hashes, and a fresh check restored validity. The slowest of 40 CLI verification samples was 39.60 ms. [Spike transcript and measurements](SPIKE_LOG.md#2026-11-28--phase-1-stale-evidence-spike)

## 2026-11-28 — Kiro save diagnostics

Keep `PostFileSave` as the trigger. Write its latest path and diagnostics to an ignored local JSON file and use Kiro steering to read it. On CLI 3.7.1, the headless stream exposed hook status and completion blocks, while the save command's text was absent from the stream. The JSON file made the actual verifier output available to the agent with one regular file read. [Live experiment](SPIKE_LOG.md#2026-11-28--phase-2-kiro-integration)

## 2026-11-28 — Static browser build and host

Use native browser modules and copy the CLI's compiled evidence and verification modules into the site. Browser verification uses the same code, with inputs from JSON selected through the file picker or loaded from the four published fixture pairs. GitHub Pages serves the static build from the public submission repository. [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 2026-12-02 — Four-limb Frankenstein Chimera and sandbox boundary

Stitch four disparate deterministic mechanisms onto the shared `verifyEvidence()` core:
1. **Git plumbing forensics (CLI):** `ls-files -v` index-flag checks, `cat-file` blob checkbox masking, `run`/`verify`/`snapshot`/`handoff`, and bidirectional `speccoven replay --bundle --manifest`.
2. **AI agent governance (Kiro hooks & MCP):** Fail-closed `bin/kiro-hook.js` wrapper supporting both Kiro CLI V3 (`str_replace`/`fs_write`) and Kiro IDE (`edit_file`/`write_file`) payloads, paired with a zero-dependency NDJSON stdio MCP server (`bin/speccoven-mcp.js` in `.kiro/settings/mcp.json`) and ergonomic `speccoven init` / `speccoven amend` policy commands.
3. **Interactive Specimen Lab (Web Worker + Web Crypto):** Virtual repo executed inside an isolated ES-module Web Worker with strict CSP (`script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'`) and SHA-256 DNA/chunk-diff visualization.
4. **In-browser EARS property fuzzer + Forensic Verifier:** Seeded Web Crypto property runner (`P1`–`P5`) plus 5 CLI fixtures, SpecCoven dogfood index, drag-and-drop/paste upload, and full run history.

**Trust boundary.** The Specimen Lab executes only editable virtual JS modules inside a local browser Web Worker for demonstration. The Forensic Verifier evaluates supplied JSON pairs deterministically without executing test commands or inspecting unseen local repositories.
