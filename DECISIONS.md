# Decisions

## 2026-11-28: Receipt and verification design

| Design | What can be verified | Cost in six days |
| --- | --- | --- |
| Signed build attestations with a runner and key distribution | Runner identity, check statements, and tree identity | Runner deployment, key lifecycle, and browser trust setup consume the spike and demo window. |
| Git object bundles with a Merkle proof for each watched path | Content membership in committed Git objects | Capturing dirty files still requires a second representation. Browser object handling adds time and reduces clarity in the demo. |
| Pure JSON receipt and SHA-256 file manifest | Check coverage, HEAD equality, per-path drift, and declared scope from two inputs | A local Git adapter and one pure TypeScript evaluator are enough to ship a CLI and a static browser app. |

**Decision.** Use pure JSON and SHA-256 manifests. Comparing actual digests and the recorded HEAD against a separately captured current manifest detects the stale-test case, including an edit made after tests passed. Per-path records make the result explainable, and the evaluator can run locally without a service. Authenticity of the capture and test execution depends on the source of the supplied files.

**Revisit if** the Phase 1 positive or negative control fails, or measured verification of the demo tree misses the 200 ms target after a deep dive. Capture the measurements and decision in [SPIKE_LOG.md](SPIKE_LOG.md).

**Phase 1 result.** The installed CLI reported the exact drifted path and hashes, and a fresh check restored validity. The slowest of 40 CLI verification samples was 39.60 ms. [Spike transcript and measurements](SPIKE_LOG.md#2026-11-28-phase-1-stale-evidence-spike)

## 2026-11-28: Kiro save diagnostics

Keep `PostFileSave` as the trigger. Write its latest path and diagnostics to an ignored local JSON file and use Kiro steering to read it. On CLI 3.7.1, the headless stream exposed hook status and completion blocks, while the save command's text was absent from the stream. The JSON file made the actual verifier output available to the agent with one regular file read. [Live experiment](SPIKE_LOG.md#2026-11-28-phase-2-kiro-integration)

## 2026-11-28: Static browser build and host

Use native browser modules and copy the CLI's compiled evidence, verification, and seal modules (`evidence.js`, `verify.js`, `seal.js`) into the site. Browser verification uses the exact same code, with inputs from JSON / `.svg` seals / `#proof=` links or loaded from the five published CLI fixture pairs (`valid`, `stale`, `unscoped`, `missing`, `verification`). GitHub Pages serves the static build from the public submission repository. [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 2026-12-02: Four-surface deterministic core, self-verifying SVG seals, and hardened bypass defense

Connect four separate execution surfaces onto the shared `verifyEvidence()` and `seal.ts` core:
1. **Git plumbing forensics (CLI):** `ls-files -v` index-flag checks, `cat-file` blob checkbox masking, staged-vs-worktree byte consistency checks on scoped files, `init`/`amend`/`run`/`verify --pretty`/`snapshot`/`seal`/`handoff`, and standalone `speccoven replay (--bundle --manifest | --seal) [--pretty]`.
2. **AI agent governance (Kiro hooks & MCP):** Fail-closed `bin/kiro-hook.js` running `verifyTask` + `evaluateCompletionGate` in-process across Kiro CLI (`str_replace`, `fs_write` including `command: "str_replace"`, `fs_append`), IDE (`edit_file`, `write_file`), and direct-write protection on `.speccoven/out/`, `task-policy.json`, and `.kiro/hooks/`, plus normalized shell guards (`execute_bash`/`bash`/`shell`, quote/escape/glob/parent-dir/CWD-aware blocking on managed targets); paired with a zero-dependency NDJSON stdio MCP server (`bin/speccoven-mcp.js` in `.kiro/settings/mcp.json`, 7 tools + 2 resources) and CSP steering (`.kiro/steering/security-and-csp.md`).
3. **Interactive Specimen Lab (Web Worker + Web Crypto):** Default **Auth Guard (`src/auth.js`)** plus **Discount Cap (`src/pricing.js`)** and **Greeting** presets executed inside an isolated ES-module Web Worker under strict CSP (`default-src 'self'; script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'; img-src 'self' data:`), with live source diffs, provenance timeline, and MCP wire previews.
4. **Self-Verifying Seals, Verifier & EARS Fuzzer:** Portable warm-paper archival SVG notary seals (`<metadata id="speccoven-proof">`) + `CompressionStream('deflate-raw')` `#proof=` permalinks, 5 CLI fixtures, 14 archived SpecCoven dogfood pairs (Phases 2–5), drag-and-drop/paste/SVG upload, and live 5-property browser EARS fuzzing (`P1`–`P5`, matching 5,000-case Node `fast-check`).

## 2026-12-03: Warm archival editorial UI & mobile proof layout

Replaced dark dashboard chrome, decorative hash bars, and multi-tier toolbars with a restrained warm-paper archival layout (`#F7F5F0` paper, `#FFFFFF` sheets, `#141413` ink, `P052` serif headings, `iA Writer Mono S` non-ligatured diffs/hex digests) and matching paper `.svg` notary seals. Moved inline `File diff & SHA-256` above the fold in **Lab**, surfaced loaded `#proof=` verdicts first at mobile (`375px`) viewports, and verified `CLS 0.0012`, `TBT = 0`, zero horizontal overflow, and `0` accessibility/contrast errors.

**Trust boundary.** The Specimen Lab executes only editable virtual JS modules inside a local browser Web Worker for interactive demonstration. The Verifier evaluates supplied JSON, `.svg` seal metadata, or `#proof=` payloads deterministically without executing test commands or inspecting unseen local repositories.
