# SpecCoven

SpecCoven is a **Frankenstein verification chimera** for spec-driven AI coding workflows. It stitches together four distinct deterministic mechanisms onto one shared TypeScript evaluator (`verifyEvidence`) so an AI agent cannot check off `[x]` using stale test results or out-of-scope edits:

1. **Git plumbing forensics (CLI):** Inspects Git index flags (`ls-files -v`), masks recognized task checkboxes across blobs (`cat-file`), hashes watched working-tree bytes with SHA-256, and replays bundles offline via `speccoven replay`.
2. **Kiro V3 & IDE agent governance (`.kiro/`):** Fail-closed `bin/kiro-hook.js` wrapper for `PreToolUse` and `PostFileSave` hooks, zero-dependency MCP stdio server ([`.kiro/settings/mcp.json`](.kiro/settings/mcp.json)), EARS specifications, steering rules, and archived dogfood evidence pairs.
3. **Interactive browser Specimen Lab (Web Workers + Web Crypto):** Live editable virtual repository where tests execute in an isolated ES-module Web Worker, hashes drift live, and Kiro `[x]` gates, scope amendments, and handoff gates run right in the browser.
4. **Forensic Verifier & live EARS Fuzzer:** Audits CLI exports, five real fixture verdicts, and SpecCoven's own archived receipts with visual Hash DNA diffing and an SVG provenance graph—plus a live seeded property fuzzer running `P1`–`P5` in the browser.

Try the [Chimera Lab & Forensic Verifier](https://pauljones0.github.io/speccoven/). See the [live stale-evidence transcript](SPIKE_LOG.md#2026-11-28--phase-1-stale-evidence-spike), the [Kiro spec](.kiro/specs/speccoven-core/requirements.md), and the [release plan](PLAN.md).

### Live Chimera Lab & Forensic Verifier

| Live Specimen Lab (`STALE_EVIDENCE` + Kiro gate block) | Forensic Verifier (5 CLI fixtures, dogfood archive, Hash DNA diff) |
| --- | --- |
| ![SpecCoven Live Specimen Lab showing STALE_EVIDENCE, inline source diff, and blocked Kiro hook](docs/images/chimera-lab.png) | ![SpecCoven Forensic Verifier showing STALE_EVIDENCE, provenance timeline, and SHA-256 DNA comparison](docs/images/forensic-verifier.png) |

## Use the CLI

Build and test with Node.js 22 or newer and Git.

```sh
npm ci
npm test
```

Use `bin/speccoven.js` from the source checkout, or install the `npm pack` tarball to get `speccoven` on your path. Run the CLI from inside the Git repository you want to verify.

Add numbered tasks (for example `- [ ] 1. T-01 Implement the greeting`) to `.kiro/specs/<spec>/tasks.md`, then generate `task-policy.json` automatically with `speccoven init` (or author it directly):

```sh
speccoven init --spec my-feature --cmd "npm test" --scope "src/,test/,package.json"
speccoven run --task T-01 --cmd "npm test"
speccoven verify --task T-01
speccoven amend --task T-01 --path "notes.txt" --by "Owner" --reason "Include design notes"
speccoven snapshot --task T-01
speccoven replay --bundle evidence-bundle.json --manifest current-state-manifest.json
```

Use `run` with a trusted local command that exactly matches the policy. Check output goes to stderr. The JSON result and receipt path go to stdout. The bundle records each attempt and its before/after observations under `.speccoven/out/T-01/evidence-bundle.json`. Leave `.speccoven/out/` untracked and keep the entire `.kiro/` directory in Git.

`verify` exits `0` for `VALID` and `VERIFICATION_ONLY_PASS`, `1` for `STALE_EVIDENCE`, `MISSING_EVIDENCE`, or `UNSCOPED_EDIT`, and `2` for invalid inputs. A fresh check can pass for code already present at the task base. A verification task with fresh checks and zero task edits returns `VERIFICATION_ONLY_PASS`.

`snapshot` exports the current Git and working-tree observation to `.speccoven/out/T-01/current-state-manifest.json`. Open that file and `evidence-bundle.json` in the **Forensic Verifier** tab (or verify both anywhere offline with `speccoven replay --bundle ... --manifest ...`). The Forensic Verifier recomputes freshness and scope from the two supplied files; it does not rerun tests or inspect an unseen local repository. The **Live Specimen Lab** tab executes only the editable virtual repository inside an isolated browser Web Worker for interactive demonstration.

Scope auditing covers Git-reported committed, staged, unstaged, and nonignored untracked edits. The CLI hashes the exact bytes of watched regular files and rejects unsupported watched files, unresolved index conflicts, and Git index flags that can hide edits. The command and Git observations describe the sampled state. Evaluating whether a natural-language requirement is satisfied takes independent review.

The task owner can extend scope by appending an `approved_scope_amendments` entry with `amendment_id`, `paths`, `approved_by`, `approved_at` in UTC, and `reason`. Earlier entries and receipts remain available for audit. A commit changes HEAD and calls for fresh check evidence.

## Kiro workflow

Build with `npm test`, then open the trusted checkout in Kiro CLI V3 or Kiro IDE. The [completion hook](.kiro/hooks/speccoven.json) checks a proposed `[x]` change to a managed task through Kiro's file tools. The save hook writes `.speccoven/out/last-save-report.json` with the saved path and any drift or scope findings. [`.kiro/settings/mcp.json`](.kiro/settings/mcp.json) registers SpecCoven's stdio MCP server (`bin/speccoven-mcp.js`) exposing `speccoven_list_tasks`, `speccoven_verify`, `speccoven_snapshot`, `speccoven_handoff`, `speccoven_replay`, and `speccoven_last_save_report`. [Steering](.kiro/steering/epistemic-rules.md) tells Kiro to inspect the matching report. The CLI and handoff also verify changes made through the shell or another editor.

```sh
speccoven handoff --from T-01 --to T-02
```

A `VALID` source verdict emits a brief with the target task, source commit, and evidence path. Other verdicts return the source verification result and exit nonzero. The brief is data a reviewer can pass to the next task.

The [four fast-check properties](.kiro/specs/speccoven-core/properties.test.mjs) link directly to the EARS criteria for stale evidence, verification-only tasks, fresh reruns, and scope amendments. `npm run test:properties` runs them independently. The [Kiro acceptance transcript](SPIKE_LOG.md#2026-11-28--phase-2-kiro-integration) records an actual agent save, a refused checkbox edit, and a successful edit after recapturing evidence. SpecCoven's [own task receipts and manifests](.kiro/specs/speccoven-core/evidence/phase-2/) record the archived point of verification.

## Build the static app

```sh
npm ci
npm run build:web
python3 -m http.server 8765 --bind 127.0.0.1 --directory .speccoven/out/site
```

Open `http://localhost:8765/`. The build copies the same compiled verifier modules used by the CLI into the static output. `npm run fixtures` regenerates the four example pairs from actual check runs and snapshots in a disposable Git repository. GitHub Pages publishes the static output after `npm test` passes.

Built for the Kiroween 2026 Frankenstein category. Released under the [MIT License](LICENSE).
