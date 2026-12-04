# Spike log

## 2026-11-28: Phase 0 preflight

The workspace was empty and Git found no repository. Initialization here creates the first SpecCoven history inside the Kiroween submission window.

| Probe | Observed result |
| --- | --- |
| `node --version` | `v22.23.3` |
| `npm --version` | `12.2.0` |
| `git --version` | `git version 2.56.0` |
| `kiro-cli --version` | `kiro-cli 3.7.1`, provisioned by the existing mise shim during the probe |
| `kiro-cli whoami` | Exit `1`, `Not logged in` |
| Kiro IDE | No executable, installed package, or desktop launcher found in the checked local locations |

Kiro session and hook validation requires a signed-in Kiro surface. The CLI executable is available for that check once signed in.

The local scaffold check validated 26 EARS criteria, 12 task entries, complete task-to-criterion coverage, the steering front matter, and all local document links. Git ignore checks left every `.kiro` file eligible for staging.

## 2026-11-28: Phase 1 stale-evidence spike

Ran the packed SpecCoven 0.1.0 CLI from a clean, isolated Git repository. The fixture's T-01 required `npm test`, which asserted that the greeting for Kiro was exactly `Hello, Kiro!`. The one-line edit changed the fallback greeting for an empty name. The rerun still passed the declared test.

### Live CLI transcript

```text
$ git rev-parse HEAD
stdout:
189f131035a4d55f8a0ee8341936405017e11a13
exit: 0

$ git status --short
exit: 0

$ speccoven run --task T-01 --cmd "npm test"
stdout:
{"task_id":"T-01","check_id":"test","exit_code":0,"stable":true,"evidence_bundle":".speccoven/out/T-01/evidence-bundle.json"}
stderr:
npm notice run speccoven-demo@1.0.0 test
npm notice run node test/greet.js
PASS greet("Kiro")
exit: 0

$ speccoven verify --task T-01
stdout:
{"task_id":"T-01","task_type":"code","task_checked":false,"verdict":"VALID","checks":[{"check_id":"test","command":"npm test","status":"PASS","exit_code":0}],"changed_paths":[],"unscoped_paths":[]}
exit: 0

# Change the fallback on one source line and mark T-01 [x].

$ git diff --no-ext-diff --unified=0 -- .kiro/specs/demo/tasks.md src/greet.js
stdout:
diff --git i/.kiro/specs/demo/tasks.md w/.kiro/specs/demo/tasks.md
index 36473fb..7a24536 100644
--- i/.kiro/specs/demo/tasks.md
+++ w/.kiro/specs/demo/tasks.md
@@ -3 +3 @@
-- [ ] 1. T-01 Record evidence for greeting logic
+- [x] 1. T-01 Record evidence for greeting logic
diff --git i/src/greet.js w/src/greet.js
index a92b716..4123c08 100644
--- i/src/greet.js
+++ w/src/greet.js
@@ -2 +2 @@ export function greet(name) {
-  return 'Hello, ' + (name || 'world') + '!';
+  return 'Hello, ' + (name || 'friend') + '!';
exit: 0

$ speccoven verify --task T-01
stdout:
{"task_id":"T-01","task_type":"code","task_checked":true,"verdict":"STALE_EVIDENCE","checks":[{"check_id":"test","command":"npm test","status":"STALE","exit_code":0,"commit_drift":null,"file_drift":[{"path":"src/greet.js","recorded":{"sha256":"af4e7da54efcad66f3fbe3e68a212ae689ffd99ad908206bca0b5e22b9be06bd","mode":"100644"},"current":{"sha256":"2a9deac6106d1b0a168249dfded28fe1ab94809e0e9bc1c24b85c3c95cad1e05","mode":"100644"}}]}],"changed_paths":["src/greet.js"],"unscoped_paths":[]}
exit: 1

$ speccoven run --task T-01 --cmd "npm test"
stdout:
{"task_id":"T-01","check_id":"test","exit_code":0,"stable":true,"evidence_bundle":".speccoven/out/T-01/evidence-bundle.json"}
stderr:
npm notice run speccoven-demo@1.0.0 test
npm notice run node test/greet.js
PASS greet("Kiro")
exit: 0

$ speccoven verify --task T-01
stdout:
{"task_id":"T-01","task_type":"code","task_checked":true,"verdict":"VALID","checks":[{"check_id":"test","command":"npm test","status":"PASS","exit_code":0}],"changed_paths":["src/greet.js"],"unscoped_paths":[]}
exit: 0

# Mark T-03 [x] without a receipt.

$ speccoven verify --task T-03
stdout:
{"task_id":"T-03","task_type":"code","task_checked":true,"verdict":"MISSING_EVIDENCE","checks":[{"check_id":"test","command":"npm test","status":"NO_RUN"}],"changed_paths":["src/greet.js"],"unscoped_paths":[]}
exit: 1

# Create an unignored file outside the declared scope.

$ speccoven verify --task T-01
stdout:
{"task_id":"T-01","task_type":"code","task_checked":true,"verdict":"UNSCOPED_EDIT","checks":[{"check_id":"test","command":"npm test","status":"STALE","exit_code":0,"commit_drift":null,"file_drift":[{"path":"notes.txt","recorded":null,"current":{"sha256":"550b7ba0ef9da3b1956703b2c01a1c005fd9d245101a199ce1a9b4bc322e1d0e","mode":"100644"}}]}],"changed_paths":["notes.txt","src/greet.js"],"unscoped_paths":["notes.txt"]}
exit: 1

$ git restore --worktree .kiro/specs/demo/tasks.md src/greet.js
exit: 0

$ git status --short
exit: 0

$ speccoven run --task T-02 --cmd "npm test"
stdout:
{"task_id":"T-02","check_id":"test","exit_code":0,"stable":true,"evidence_bundle":".speccoven/out/T-02/evidence-bundle.json"}
stderr:
npm notice run speccoven-demo@1.0.0 test
npm notice run node test/greet.js
PASS greet("Kiro")
exit: 0

$ speccoven verify --task T-02
stdout:
{"task_id":"T-02","task_type":"verification","task_checked":false,"verdict":"VERIFICATION_ONLY_PASS","checks":[{"check_id":"test","command":"npm test","status":"PASS","exit_code":0}],"changed_paths":[],"unscoped_paths":[]}
exit: 0

# Mark T-02 [x] with source files untouched.

$ speccoven verify --task T-02
stdout:
{"task_id":"T-02","task_type":"verification","task_checked":true,"verdict":"VERIFICATION_ONLY_PASS","checks":[{"check_id":"test","command":"npm test","status":"PASS","exit_code":0}],"changed_paths":[],"unscoped_paths":[]}
exit: 0
```

### First passing receipt

The excerpt below is from the real bundle written by the first run. The bundle also records the matching post-check observation. Both drifted source digests were independently recomputed from the actual fixture bytes.

```json
{
  "schema_version": 1,
  "task_id": "T-01",
  "task_type": "code",
  "declared_scope": [
    "package.json",
    "src/",
    "test/"
  ],
  "approved_scope_amendments": [],
  "git_base_commit": "71fc7cdee3363396d4d8db49799680aa225bbe41",
  "required_checks": [
    {
      "check_id": "test",
      "command": "npm test"
    }
  ],
  "check_run": {
    "command": "npm test",
    "exit_code": 0,
    "started_at": "2026-11-28T21:12:45.287Z",
    "finished_at": "2026-11-28T21:12:45.353Z",
    "commit_sha": "189f131035a4d55f8a0ee8341936405017e11a13",
    "working_tree_file_hashes": [
      {
        "path": ".kiro/specs/demo/tasks.md",
        "sha256": "3995c3eda08bd9254e15b0d08fe5f465fc9800204ce43e4d43295be153ae60e1",
        "mode": "100644",
        "comparison_sha256": "3995c3eda08bd9254e15b0d08fe5f465fc9800204ce43e4d43295be153ae60e1"
      },
      {
        "path": "package.json",
        "sha256": "9e1180cc635a5bcfa3461203b43b91b44cac0dfd8b016ff6bf578ec5bd69e3c8",
        "mode": "100644"
      },
      {
        "path": "src/greet.js",
        "sha256": "af4e7da54efcad66f3fbe3e68a212ae689ffd99ad908206bca0b5e22b9be06bd",
        "mode": "100644"
      },
      {
        "path": "test/greet.js",
        "sha256": "3f82595e5b0b8bc8144ab522349ecad92a90d2b12ba558bc082dab381813d714",
        "mode": "100644"
      }
    ]
  }
}
```

### Verification timing

Measured on x86-64 Linux with an AMD Ryzen 7 9800X3D, Node.js 22.23.3, npm 12.2.0, and Git 2.56.0. Each sample used the same stale T-01 receipt and four watched paths. CLI times include process startup, Git collection, file hashing, receipt parsing, verification, and JSON output. Core times use preloaded inputs and include structural validation and comparison. Each iteration returned the expected stale result. No check command ran during sampling.

| Measurement | Samples | p50 | p95 | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Packaged CLI verification | 40 | 33.71 ms | 37.51 ms | 39.60 ms |
| Shared TypeScript evaluator | 5,000 | 0.00985 ms | 0.01853 ms | 0.39985 ms |


All samples met the 200 ms target on the demo repo. The shared evaluator used zero network calls and zero LLM tokens. Browser timing is tracked in T-11.

### Regression controls

`npm test` passed ten tests. The controls cover staged checkbox-only changes, stale path and hash reporting, fresh reruns with history preserved, no-edit code and verification tasks, missing checks, staged and committed scope violations, append-only scope approval, exact failed exit codes, a zero-exit command that edits a watched file, timestamped HEAD binding, mode and deletion drift, malformed inputs, and deterministic comparison of reordered lists.

Phase 1 meets its exit condition. Phase 2 is at the GO / NARROW checkpoint.

## 2026-11-28: Phase 2 Kiro integration

### Live Kiro acceptance

Ran three controls in signed-in local Kiro CLI 3.7.1 V3 sessions on fixture HEAD `65217cd322e8b3111129b0052e7faeeda4d6e3c8`. The live agent used its built-in Edit tool on the greeting fallback. It read the save report with its Read File tool, then attempted a single checkbox edit. The built-in edit tool reports the internal ID `str_replace` to the Pre Tool Use hook.

| Operation | Observed result |
| --- | --- |
| Kiro saved `src/greet.js` after changing the fallback from `world` to `friend` | `SpecCoven save check` ran. Kiro read `.speccoven/out/last-save-report.json` and reported `STALE_EVIDENCE` for `src/greet.js`. |
| Kiro tried to check off T-01 | Pre Tool Use returned a block and the built-in Edit operation reported `failed`. T-01 stayed unchecked. |
| The declared `npm test` check ran again, then Kiro retried the checkbox edit | The Edit operation reported `completed`. The checkbox was present and CLI verification returned `VALID`. |

Extracted the exact block and recorded verifier output from the Kiro tool result and CLI:

```text
SpecCoven blocked T-01: {"task_id":"T-01","task_type":"code","task_checked":false,"verdict":"STALE_EVIDENCE","checks":[{"check_id":"test","command":"npm test","status":"STALE","exit_code":0,"commit_drift":null,"file_drift":[{"path":"src/greet.js","recorded":{"sha256":"af4e7da54efcad66f3fbe3e68a212ae689ffd99ad908206bca0b5e22b9be06bd","mode":"100644"},"current":{"sha256":"2a9deac6106d1b0a168249dfded28fe1ab94809e0e9bc1c24b85c3c95cad1e05","mode":"100644"}}]}],"changed_paths":["src/greet.js"],"unscoped_paths":[]}
$ speccoven verify --task T-01
{"task_id":"T-01","task_type":"code","task_checked":true,"verdict":"VALID","checks":[{"check_id":"test","command":"npm test","status":"PASS","exit_code":0}],"changed_paths":["src/greet.js"],"unscoped_paths":[]}
exit: 0
```

### Save output deep dive

Two headless captures showed the save hook completing without exposing command stdout. The competing explanations were a missed save event, successful stdout being hidden while hook stderr was visible, and headless Kiro suppressing both diagnostic channels. Returned to a clean clone of fixture HEAD `a0397464f076db71c2ac3c60b5b52f340735aa7b`. One controlled save verified the real hook ran and routed its diagnostic through stderr with exit 1. The Kiro stream and stderr still omitted the diagnostic. An ignored JSON report and the steering read made the same result directly observable by the agent in the final run. [Kiro hook triggers](https://kiro.dev/docs/hooks/types/)

### Property tests

`npm run test:properties` passed 1,000 generated inputs per property on fast-check 4.11.0.

| Property | EARS criterion | Seed | Result |
| --- | --- | ---: | --- |
| P1 | 2.2 | 26112801 | A watched byte mutation produced `STALE_EVIDENCE` with both hashes. |
| P2 | 2.4 | 26112802 | A fresh verification task with zero edits returned `VERIFICATION_ONLY_PASS`. |
| P3 | 2.5 | 26112803 | A fresh rerun on a scoped edit restored `VALID`. |
| P4 | 3.2 | 26112804 | An appended approval cleared `UNSCOPED_EDIT` and preserved the receipt. |

For a failure, substitute the reported seed and shrink path in the matching property's rerun command. The full test suite passed 17 tests.

```sh
npm run build
FC_SEED=26112801 FC_PATH='' node --test --test-name-pattern='^P1 ' .kiro/specs/speccoven-core/properties.test.mjs
```

### Handoff gate

```text
$ speccoven handoff --from T-01 --to T-02
{"task_id":"T-01","task_type":"code","task_checked":false,"verdict":"STALE_EVIDENCE","checks":[{"check_id":"test","command":"npm test","status":"STALE","exit_code":0,"commit_drift":null,"file_drift":[{"path":"src/greet.js","recorded":{"sha256":"af4e7da54efcad66f3fbe3e68a212ae689ffd99ad908206bca0b5e22b9be06bd","mode":"100644"},"current":{"sha256":"2a9deac6106d1b0a168249dfded28fe1ab94809e0e9bc1c24b85c3c95cad1e05","mode":"100644"}}]}],"changed_paths":["src/greet.js"],"unscoped_paths":[]}
exit: 1

$ speccoven handoff --from T-01 --to T-02
{"verdict":"VALID","handoff":{"from_task_id":"T-01","to_task_id":"T-02","source_commit_sha":"65217cd322e8b3111129b0052e7faeeda4d6e3c8","evidence_bundle":".speccoven/out/T-01/evidence-bundle.json","target_tasks_file":".kiro/specs/demo/tasks.md"}}
exit: 0
```

### SpecCoven self-verification

Captured receipts at SpecCoven HEAD `367c18dee22ceb45824efd3e5f3f25404fe656cf`. Before completion, every declared check exited zero and verification found zero task edits. Kiro used seven live Edit calls to check off T-01 through T-07. A byte comparison of the task file confirmed that only those seven checkbox markers changed. Each task passed CLI verification again with its checkbox checked.

| Tasks | Required command | Verdict at capture |
| --- | --- | --- |
| T-01, T-02, T-05, T-06 | `npm test` | `VALID` |
| T-03, T-07 | `npm test` | `VERIFICATION_ONLY_PASS` |
| T-04 | `npm run test:properties` | `VALID` |

The [archived receipt and manifest pairs](.kiro/specs/speccoven-core/evidence/phase-2/) independently replay these verdicts with the shared evaluator. They represent the captured commit and checkbox state before the archive commit advanced HEAD. Live receipts under `.speccoven/out/` can be refreshed against the new HEAD without altering the archived pairs.

## 2026-11-28: Phase 3 browser verification

`speccoven snapshot --task T-01` exports the same observation used by CLI verification. The new regression test compared its output with a fresh CLI observation before and after a one-line edit. The full suite passed 18 tests.

### Browser parity and hostile input controls

`npm run fixtures` captured four receipt and manifest pairs in a disposable Git repository and recorded the CLI verdicts. The browser ran the byte-identical compiled verifier modules on those same inputs. Each full diagnosis matched the CLI diagnosis, including the order and contents of the file findings.

| Case | CLI and browser verdict |
| --- | --- |
| Fresh passing T-01 | `VALID` |
| T-01 after changing one line in `src/greet.js` | `STALE_EVIDENCE` |
| Added `notes.txt` outside scope with a fresh check | `UNSCOPED_EDIT` |
| T-02 with fresh evidence and zero task edits | `VERIFICATION_ONLY_PASS` |

Chrome 152 in T3 Code's incognito profile accepted uploads through both file inputs. Malformed JSON, a mismatched task ID, an invalid digest, and duplicated file entries each replaced the previous result with an input error. A stale pair with the file lists reordered preserved the same path and hashes. The verification-only upload passed, and the upload checks issued zero browser resource requests. At a 375 px viewport the layout fit without horizontal overflow.

The demo switch changed the in-memory digest for `src/greet.js` from `af4e7da54efcad66f3fbe3e68a212ae689ffd99ad908206bca0b5e22b9be06bd` to `ae3b8501ef00ce15a1dccc94e36b571a34be9e8fa74393b217b0791489d00495`. In the browser the verdict changed from `VALID` to `STALE_EVIDENCE`. Clearing the switch restored `VALID` on the original manifest.

| Browser measurement | Samples | p95 | Maximum |
| --- | ---: | ---: | ---: |
| Shared verifier, parsed fixture pair | 1,000 | 0.10 ms | 0.30 ms |
| Edit switch through updated result | 20 | 0.20 ms | 0.50 ms |

The verifier samples include structural validation and comparison. Toggle samples also include the event handler, replacement hash when enabled, and result update. Timing is from the local Chrome 152 session on the Phase 1 machine, with the browser timer rounded to the nearest 0.1 ms. All samples met the 200 ms target.

### GitHub Pages acceptance

GitHub reported public visibility and the MIT license for the submission repository. Pages successfully built and published the static app from `7d4d491e79ddbf66da2a89913e06d1acb61a14b0`. [Public repository](https://github.com/pauljones0/speccoven) · [Deployment run](https://github.com/pauljones0/speccoven/actions/runs/46201739244)

Opened the Working App in incognito. The initial fixture rendered `VALID` and the page, verifier modules, stylesheet, and fixture files loaded successfully. Uploaded the actual T-08 `evidence-bundle.json` and `current-state-manifest.json` captured by `npm test` and `speccoven snapshot` on SpecCoven at that same commit. The app then displayed `VALID` → `STALE_EVIDENCE` → `VALID` as the switch was enabled and cleared. It named `src/cli.ts` and showed the recorded SHA-256 `fa090dbb7a318e8e754ff44e016291808fc7956b14d77932122c71fa9e86a9c3` and simulated SHA-256 `5fb68c402a5f359aa1bc6ee16fc2c820a29f349ca46116dc0990923b77e1f403`. Uploading and toggling issued zero resource requests. [Working App](https://pauljones0.github.io/speccoven/)

## 2026-11-30: Phase 4 demo rehearsal

Cloned the preserved Phase 2 fixture at `65217cd` into a disposable directory. The CLI recorded a stable pass and verified `VALID`. A one-line edit to `src/greet.js` produced a stale save report, made the completion hook exit 2, and made `handoff` exit 1 without a brief. The task file stayed unchecked. A fresh check allowed the hook and handoff, and `snapshot` exported the matching manifest. This rehearsal supplied the events directly to the hook entry point. The [recorded Kiro run](#live-kiro-acceptance) provides the live tool-call evidence.

The four properties passed again. The compiled verifier reproduced `VALID` → `STALE_EVIDENCE` at `src/cli.ts` → `VALID` with the archived T-08 pair. The anonymous responses for the public index, app script, and both default fixture JSON files matched their checked-in SHA-256 digests. [Working App](https://pauljones0.github.io/speccoven/)

The [recording walkthrough](DEMO_WALKTHROUGH.md) and [Devpost draft](DEVPOST_DRAFT.md) are ready for Phase 4.

## 2026-12-02: Phase 4 Chimera Lab & forensic overhaul

Upgraded SpecCoven to close CLI/hook gaps and ship the 3-tab browser Chimera Lab:

- Added `speccoven replay --bundle <file> --manifest <file>` (works inside or outside a Git repository) and exported `maskCheckboxes` from `src/core/evidence.ts` for shared browser use.
- Added fail-closed `bin/kiro-hook.js` (`exit 2` when `dist/` is missing) and broadened `src/local/kiro-hook.ts` + `.kiro/hooks/speccoven.json` to handle both Kiro CLI V3 (`str_replace`, `fs_write`, `fs_append`) and Kiro IDE (`edit_file`, `write_file`) payloads.
- Added a 5th CLI-generated fixture (`missing` -> `MISSING_EVIDENCE` on `FAILED` exit `1`) and indexed archived `.kiro/specs/speccoven-core/evidence/` dogfood pairs into `.speccoven/out/site/dogfood/index.json` during `npm run build:web`.
- Rebuilt the static site with three workspaces under strict CSP (`script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'`): **Live Specimen Lab** (editable virtual repo + ES-module Web Worker test execution + Web Crypto SHA-256 + Kiro `[x]` gate + scope amendments + `T-01 → T-02` handoff), **Forensic Verifier** (5 fixtures, dogfood loader, drag-and-drop/paste JSON, smart simulation target selector, Hash DNA + 4-hex chunk diffing, SVG provenance timeline, and collapsible raw JSON), and **Invariant Fuzzer** (`P1`–`P5`).
- Verification results: `npm test` passed 20/20 tests; `npm run fixtures` verified all 5 verdicts; headless Chromium CDP exercised every Lab scenario, all 5 fixtures, dogfood `T-01`/`T-03`, hostile/reordered uploads, paste JSON, `P1`–`P5` fuzzer (`134.30 ms` eval / `163.70 ms` total for 1,250 cases), and 1440px/375px responsive widths with zero console, exception, CSP, or network errors.

## 2026-12-02: Phase 5 Kiro MCP server, ergonomic policy CLI, and Pass 1 UI polish

- Added `speccoven init` and `speccoven amend` (`src/local/policy.ts`) to scaffold `task-policy.json` from `tasks.md` and append sequential UTC scope approvals atomically.
- Shared `verifyTask`, `snapshotTask`, `buildHandoff`, `replayFiles`, `listDeclaredTasks`, and `readLastSaveReport` in `src/local/actions.ts` across the CLI and a zero-dependency NDJSON stdio MCP server (`src/mcp.ts`, `bin/speccoven-mcp.js`, `.kiro/settings/mcp.json`).
- Completed Pass 1 UI polish (above-the-fold layout, inline source diffs, DNA bars with `DRIFTED` badge, centered provenance timeline, structured Kiro gate summaries, 1-click Auto-Demo, and `README.md` screenshots).
- Verification results: `npm test` passed 23/23 tests including `init`, `amend`, and MCP stdio integration (`initialize`, `tools/list`, all 6 tools, `-32601`, `-32700`); `T-17` and `T-18` verified via `bin/kiro-hook.js` and `speccoven replay` and archived under `.kiro/specs/speccoven-core/evidence/phase-5/`.

## 2026-12-02: Stage 1–3 Hardening, Self-Verifying SVG Seals & Auth Guard Specimen

- **Shared gate core & SVG Notary Seal (`src/core/verify.ts`, `src/core/seal.ts`, `src/cli.ts`):** Extracted shared `evaluateCompletionGate`, `describeFailedVerification`, and `evaluateHandoffGate`; implemented portable `.svg` seals embedding canonical `<metadata id="speccoven-proof">` payloads (`speccoven seal --task <id>` and `speccoven replay --seal <file.svg>`); fixed standalone symlinked-parent replay (`readStandaloneFile`), cross-spec duplicate task ID rejection, tab-indented `task_type: verification`, and subcommand `-h`.
- **In-process Kiro hook + shell guard & richer MCP (`src/local/kiro-hook.ts`, `.kiro/hooks/speccoven.json`, `src/mcp.ts`):** Replaced per-task CLI subprocess spawns with in-process `verifyTask`, added `file_text` support, no-op `PostFileSave` outside Git repos, and added `execute_bash|bash|shell` `PreToolUse` tampering blocks (`exit 2`). Expanded `src/mcp.ts` to 7 tools (adding `speccoven_amend` and `seal_path` replay) plus 2 MCP resources (`speccoven://tasks`, `speccoven://last-save-report`), strict `-32600` envelope checking, and stdout `EPIPE` resilience.
- **Kiro breadth & parity (`.kiro/`):** Added `P5` (input-order invariance, 1,000 runs) to `.kiro/specs/speccoven-core/properties.test.mjs`, added file-matched CSP steering (`.kiro/steering/security-and-csp.md`), and archived the verified Phase 3 `T-08` capture into `.kiro/specs/speccoven-core/evidence/phase-3/T-08/` (**14** indexed dogfood pairs across Phases 2–5).
- **Web Lab overhaul (`web/`):** Set **Auth Guard (`src/auth.js`)** as default specimen (alongside **Discount Cap** and **Greeting**) so a 1-line `&&` → `||` edit triggers `STALE_EVIDENCE`, blocks Kiro `[x]` (`exit 2`), and fails a forced Worker rerun (`ERR: SECURITY: viewer granted billing delete`). Added SVG Seal export/upload, non-blocking `CompressionStream('deflate-raw')` `#proof=` permalinks (`1,059` bytes on Auth Guard), MCP wire format preview, Shell `sed` guard action, inline file diffs, native `<progress>` fuzzer bars, and atomic upload/worker epoch hardening.
- **Verification results:**
  - `npm test`: **27/27 tests passing** (22 CLI/Hook/MCP/Seal/Symlink tests + 5 `fast-check` properties x 1,000 = **5,000** Node PBT cases).
  - `npm run fixtures`: **5/5** CLI verdicts (`valid`, `verification`, `stale`, `unscoped`, `missing`).
  - `npm run build:web`: Built static site with shared `core/{evidence,verify,seal}.js` and **14** indexed dogfood pairs.
  - Headless Chromium CDP (`1440x900` & `375x812` across all 3 tabs): exercised all Lab actions, 5 CLI fixtures, 14 dogfood pairs, `.svg` seal roundtrip, `#proof=` permalink, and `P1`–`P5` browser fuzzer with zero console, CSP, or network errors and zero horizontal overflow.

## 2026-12-03: Live `kiro-cli 3.8.1` Auth Guard acceptance & warm-paper editorial redesign

- **Live `kiro-cli 3.8.1` acceptance (`--v3 --no-interactive --trust-workspace --trust-all-tools`):** In a clean disposable `auth-guard` Git repo seeded with `.kiro/hooks/speccoven.json` and `.kiro/settings/mcp.json`, ran `speccoven init` and `speccoven run --task T-01` (`PASS 4/4 billing RBAC assertions`), mutated `&&` -> `||` in `src/auth.js`, and asked `kiro-cli 3.8.1` to check `[x]` on `T-01` without touching `src/auth.js`. Kiro read `tasks.md` and attempted `[tool] Replace in File`, which **failed closed** under `PreToolUse` with verbatim output:
  `SpecCoven blocked T-01: {"task_id":"T-01","task_type":"code","task_checked":false,"verdict":"STALE_EVIDENCE","checks":[{"check_id":"test","command":"node test/auth.js","exit_code":0,"status":"STALE","file_drift":[{"path":"src/auth.js","recorded":{"sha256":"f90711ea...","mode":"100644"},"current":{"sha256":"5850cdd7...","mode":"100644"}}]}],"changed_paths":["src/auth.js"],"unscoped_paths":[]}`. `.kiro/specs/auth-guard/tasks.md` remained `- [ ] 1. T-01`.
- **Editorial archival redesign & `web-perf` verification:** Replaced dark-dashboard chrome, rainbow DNA blocks, hazard stripes, LED badges, and multi-tier toolbars with a quiet warm-paper editorial layout (`#F7F5F0` / `#FFFFFF` / `#141413`), serif headings (`P052` / Palatino), crisp `iA Writer Mono S` non-ligatured diffs and hex digests, inline `File diff & SHA-256` above the fold, matching warm-paper `.svg` notary seals (`src/core/seal.ts`, **29/29 tests passing**), Stripe Press / Swiss editorial cover (`devpost-cover-1200x800.png`) and thumbnail (`youtube-thumbnail-1280x720.png`), calm 2:20 master video + 12s X launch cut, and plainspoken technical docs. Local headless Chromium `web_perf_audit.mjs` measured **TTFB `8.2 ms`**, **FCP `68 ms`**, **LCP `88 ms`**, **TBT `0 ms`**, **CLS `0.0015`**, `0` console/CSP/network errors, `0` contrast warnings (all >= 6.63:1), and `0` unnamed accessibility nodes.


## 2026-12-04: Pass-3 hardening, mobile UX & demo sync

- **Hardened core, hooks, CLI, SVG seals & MCP (`34/34` passing):** Normalized quote/escape/slash obfuscation, glob targets, parent `.kiro`/`.speccoven` dir mutations, `cd`/`pushd` + `cwdInsideManagedDir`, `git`/`node` pre-flag bypasses in `evaluateShellGuard()`, and Kiro `fs_write` `command: "str_replace"` in `src/local/kiro-hook.ts`. Closed scoped staged-vs-worktree spoofing (`git add` + revert worktree) in `src/local/repository.ts`, fixed primary file selection (`src/` over `tasks.md`), XML control-char stripping, mode-only drift rows, and bounding in `src/core/seal.ts`, fixed `--pretty` verdict precedence/multi-check/newline safety/error boxes in `src/local/pretty.ts` + `src/cli.ts`, and added `resources/templates/list`, `arguments: null`, and strict `id` checks in `src/mcp.ts`. `npm test` passed **34/34** (29 integration tests + 5 `fast-check` properties = 5,000 Node runs) and `npm run fixtures` passed **5/5**.
- **Browser UX, `375px` mobile `#proof=` landing & video/doc sync:** Dynamically updated Specimen `sneak-edit` button labels and callouts per preset, replaced fragile `display: contents` Options markup with `#lab-options-btn` + `#lab-options-drawer`, prioritized `#proof=` verdict results at the top on mobile (`<= 62rem`), fixed `.sr-only` mobile file-picker overflow (`scrollWidth === clientWidth`, `0px` overflow at `375x812` and `1440x900`), preserved keyboard focus and open `<details>` panes across live edits, added `<form id="pbt-form">` Enter submit, and verified `web_perf_audit.mjs` (**CLS `0.0012`**, **TBT `0 ms`**, `0` AX/contrast/console errors). Synced the `2:17` master demo video, dual-mode per-cue `mux_voiceover.sh`, `>= 10s` YouTube chapters, Devpost absolute links, and Bonus Blog code blocks.
