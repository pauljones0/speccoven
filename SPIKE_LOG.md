# Spike log

## 2026-11-28 — Phase 0 preflight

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

## 2026-11-28 — Phase 1 stale-evidence spike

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
