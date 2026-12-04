# SpecCoven Core Design

## Architecture

The Node.js CLI reads local Git state, hashes working-tree bytes with SHA-256, and records the results of explicitly invoked checks. One pure TypeScript verifier validates and compares a receipt and a current manifest, while a pure SVG seal codec (`src/core/seal.ts`) embeds and verifies portable `<metadata id="speccoven-proof">` notary seals. The CLI calls them with a fresh local snapshot, `speccoven seal --task <id>`, `speccoven verify --pretty`, or offline via `speccoven replay (--bundle <file> --manifest <file> | --seal <file.svg>) [--pretty]`. The static browser app runs the exact same compiled core modules (`evidence.js`, `verify.js`, `seal.js`) across three tabs: **Lab** (isolated ES-module Web Worker test execution + Web Crypto SHA-256 + inline file diff), **Verifier** (5 CLI fixtures, archived SpecCoven dogfood index, `.json`/`.svg` seal drag-and-drop/paste, zero-backend `#proof=` permalinks, watched SHA-256 comparisons, and SVG provenance timeline), and **Fuzzer** (seeded browser EARS property suite). The shared verifier module takes all decision inputs as arguments and uses zero LLM tokens, network calls, or ambient state. See [the receipt design decision](../../../DECISIONS.md).

## Receipt and manifest contract

| Field | Evidence bundle | Current-state manifest |
| --- | --- | --- |
| `schema_version` | Version of the exchange format | Same supported version |
| `task_id`, `task_type` | Stable task identifier and `code` or `verification` | Task being verified and its type |
| `git_base_commit` | Full resolved Git object ID pinned when the task starts | Same base used for the current scope audit |
| `declared_scope`, `approved_scope_amendments` | Original repo-relative paths and ordered approvals captured with the evidence | Original scope and all currently recorded approvals |
| `required_checks` | Stable check IDs and exact commands | Current task's required IDs and commands |
| `check_runs` | Command, exit code, UTC timestamps, `commit_sha`, `working_tree_file_hashes`, changed paths, and scope approvals observed for each attempt | — |
| `commit_sha`, `working_tree_file_hashes`, `changed_paths`, `task_checked` | Captured in check observations where applicable | Current HEAD, file states, edited paths, and Kiro checkbox status |

`run` resolves the declared check from the requested command and takes observations immediately before and after execution. A successful run is eligible when the observed HEAD and watched inputs agree at both boundaries. Preserve failed or unstable attempts with their observed states. Record checks by ID and retain older attempts when a check is rerun. A subsequent run can replace the evidence used in decisions while preserving the history. These are point-in-time observations from the local runner. Changes made and reverted between observations and unobserved environment inputs are outside that measurement.

`snapshot` collects the union of eligible paths within scope and paths changed relative to the pinned base, including committed, staged, unstaged, and nonignored untracked edits. Track staged changes even if unstaged bytes restore the base. Use normalized repo-relative paths, SHA-256 of exact working-tree bytes, and an explicit missing state for deletions. Treat a rename as a removed path and an added path for scope purposes. Record Git file modes where relevant. Report an input error on an unresolved Git conflict or an unsupported file state.

Task policy lives at `.kiro/specs/<spec>/task-policy.json`. The CLI locates a task by its unique ID across spec policies. `tasks.md` supplies the checkbox state using the task ID on its numbered entry. Treat the parsed declaration as policy input and validate it separately from source bytes. For `tasks.md`, record the raw digest and compare a digest that masks only the recognized task checkbox markers. Check the base, HEAD, index, and working copy before excluding a task-file change from the scope audit. Generated receipts belong at `.speccoven/out/<task-id>/evidence-bundle.json`. Serialize writes per task and replace the complete bundle atomically.

## Scope and freshness invariants

The original declared scope is fixed for the task. Match repo-relative files or directory prefixes on path boundaries. An approval records who approved which paths, when, and why. Accept an amendment extension only when it preserves earlier entries in order. An approval for an already-observed out-of-scope edit can clear the scope finding if the file coverage and hashes still agree. When an expanded scope adds previously unwatched inputs, rerun the affected checks. The original declaration and captured approvals remain visible under each run.

Validate both inputs before making a decision. Match task ID, type, base, original scope, and required check definitions. Validate path and digest formats, require unique paths and check IDs in their respective lists, and compare file sets independent of list order. Identify all usable observations and report every applicable finding, with a stable order for paths and checks.

| Primary verdict in priority order | Condition |
| --- | --- |
| `UNSCOPED_EDIT` | At least one changed path is outside the original scope and approved amendments. |
| `MISSING_EVIDENCE` | At least one required check has no run or its latest attempt failed or was unstable. |
| `STALE_EVIDENCE` | At least one required check's latest successful, stable run used a different HEAD or watched file state. |
| `VERIFICATION_ONLY_PASS` | All checks are current and in scope, the task is `verification`, and the task has zero edits. |
| `VALID` | All checks are current and in scope, including code tasks with zero new edits. |

Show the per-check reason and exact before/current hashes for each drifted path, including additions and deletions. Malformed or incompatible data produces an input error. CLI `verify` exits zero for the two passing verdicts and nonzero for failed verification or an input error. A checkbox records completion intent. It supplies no check evidence.

## Kiro and handoff

The Kiro `PreToolUse` hook invokes `node bin/kiro-hook.js` in-process (no per-task subprocess spawn), failing closed with exit `2` if `dist/` is not built. It examines file edits (`str_replace`, `fs_write` including `command: "str_replace"`, `fs_append`, `edit_file`, `write_file`) to a managed `tasks.md` using the shared `evaluateCompletionGate` core helper, rejects direct modifications targeting `.speccoven/out/`, `task-policy.json`, or `.kiro/hooks/`, and blocks obfuscated mutating shell commands (`execute_bash`, `bash`, `shell`) targeting managed files or control directories. A failing verdict stops the tool before it modifies completion state. Save substantive task text changes and rerun checks before completing the task. The `PostFileSave` hook runs after Kiro edits a file and publishes diagnostics under `.speccoven/out/last-save-report.json`, where Kiro can read the changed path and prior/current hashes. Shell and editor changes enter the same comparison on explicit verification or handoff.

The local `handoff --from T-01 --to T-02` command delegates decision logic to `evaluateHandoffGate`, emitting a brief only for a source verdict of `VALID`. Its brief contains the task IDs, source commit, evidence location, and target task list. See the [Kiro live acceptance transcript](../../../SPIKE_LOG.md#2026-11-28-phase-2-kiro-integration).

To streamline onboarding and agent inspection, `speccoven init` scaffolds `task-policy.json` from `tasks.md` and `HEAD` (guarding against cross-spec task ID collisions), `speccoven amend` appends sequential `ScopeAmendment` entries atomically without altering receipts, and `speccoven seal` writes portable self-verifying SVG seals. The zero-dependency NDJSON stdio MCP server (`bin/speccoven-mcp.js`, configured in `.kiro/settings/mcp.json`) shares `src/local/actions.ts` and `src/local/policy.ts` with the CLI so Kiro can call `speccoven_list_tasks`, `speccoven_verify`, `speccoven_snapshot`, `speccoven_amend`, `speccoven_handoff`, `speccoven_replay`, and `speccoven_last_save_report` as native tools and read `speccoven://tasks` and `speccoven://last-save-report` as MCP resources.

Dogfood by gathering receipts for managed tasks on SpecCoven itself and verifying the checkbox transition. Keep the CLI-generated receipt and matching manifest as a paired capture. Document which commit they describe, since a later commit that archives them changes HEAD.

## Browser verification contract

`speccoven snapshot --task T-01` writes the current observation to `.speccoven/out/T-01/current-state-manifest.json`. Load both JSON files from user-selected inputs or from a CLI-generated fixture pair. The static build loads the same compiled evaluator modules as the Node CLI. Render its result with an explanation for each check and path drift. The post-test edit toggle clones the manifest in memory, changes the hash for a selected in-scope watched file to the SHA-256 of simulated replacement bytes, and recomputes the result. Restore the supplied manifest when the toggle is cleared.

Label the comparisons as recomputed and the check execution, Git identity, digests, and approvals as claims supplied by the receipt or manifest. The browser does not rerun tests or inspect an unseen local repository. Matching inputs establish consistency within the supplied observations. Their provenance depends on their source. Treat upload fields as data for display and comparison, with no command execution or upload to a service.

## Correctness properties

Implement the linked fast-check properties inside the spec directory in Phase 2 (expanded to `P1`–`P5` across Node and browser). Use fresh, stale, missing, out-of-scope, and verification-only controls for the CLI spike, and run parity comparisons against reordered, malformed, and mismatched inputs as well as all five fixture pairs (`valid`, `stale`, `unscoped`, `missing`, `verification`).

| Property | Requirement | Generated invariant |
| --- | --- | --- |
| P1 | 2.2 | A different byte sequence at any scoped watched path in an otherwise passing state produces `STALE_EVIDENCE` and names that path. |
| P2 | 2.4 | A verification task that has a fresh passing check and zero edits produces `VERIFICATION_ONLY_PASS`. |
| P3 | 2.5 | A successful check rerun on the edited in-scope state restores `VALID`. |
| P4 | 3.2 | Appending an approval for an already-observed edit clears `UNSCOPED_EDIT` and preserves the original scope and run history. |
| P5 | 5.7 | Permuting file hashes, changed paths, or check order never alters the computed `verifyEvidence` result. |

Measure shared evaluation and CLI end-to-end verification separately on the demo repository. Include CLI startup and collection in the latter and exclude the time spent running the check command. Record environment and sample timings in [SPIKE_LOG.md](../../../SPIKE_LOG.md). Measure the browser evaluator separately using the same fixtures.
