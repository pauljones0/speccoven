# SpecCoven Core Requirements

SpecCoven gives spec-driven coding teams a way to check whether the evidence for a task still applies to the working tree and whether edits are within approved scope.

## Requirement 1 — Record check evidence

**User story.** As a developer running a required check, I want a receipt tied to the Git state I tested so I can verify it before completing a task.

1. WHEN a user runs `speccoven run --task T-01 --cmd "npm test"` for a declared task and check, THE System SHALL write a versioned `evidence-bundle.json` with `task_id`, `task_type`, `declared_scope`, `approved_scope_amendments`, `git_base_commit`, and `required_checks`.
2. WHEN the CLI invokes a required check, THE System SHALL record the exact command, exit code, timestamps, HEAD `commit_sha`, and `working_tree_file_hashes` for all scoped and modified paths observed at check time.
3. WHEN a watched file or HEAD differs between the snapshots that bracket a check, THE System SHALL retain the run as evidence of an attempted check and treat it as ineligible to satisfy that check.
4. WHEN more than one check is required, THE System SHALL preserve independent run records and evaluate each required check against the current state.

## Requirement 2 — Decide whether evidence is current

**User story.** As a reviewer, I want a task checkbox to be backed by current check evidence, including when the implementation already exists.

1. WHEN the latest receipt for every required check records a stable pass at the current HEAD with the same watched file hashes and the task's edits are in scope, THE System SHALL return `VALID` for a code task, including a task whose implementation is already committed and has zero new edits.
2. WHEN the latest receipt for a required check records a stable pass at a different HEAD or watched file state, THE System SHALL report `STALE_EVIDENCE`, identify the affected checks, and report the differing commit or paths with their recorded and current hashes.
3. WHEN verification is requested for a checked or unchecked task and a required check has no run or its latest run failed or was unstable, THE System SHALL report `MISSING_EVIDENCE` and name the affected check.
4. WHEN a verification task has fresh passing evidence and zero task edits, THE System SHALL return `VERIFICATION_ONLY_PASS`.
5. WHEN a user reruns the required checks successfully on the amended working tree and all edits are approved, THE System SHALL accept the fresh evidence.
6. WHEN the only change is the state marker on a recognized task checkbox, THE System SHALL preserve the check's freshness and report the new checkbox state.
7. WHEN `speccoven verify --task T-01` evaluates the current state, THE System SHALL emit a machine-readable verdict and exit nonzero for stale, missing, or out-of-scope evidence.

## Requirement 3 — Audit editing scope

**User story.** As a task owner, I want to see edits outside the task's declared scope and retain the history of any approvals.

1. WHEN a committed change since the task base, a staged or unstaged edit, or an unignored new file falls outside the declared scope and approved amendments, THE System SHALL report `UNSCOPED_EDIT` and name the offending paths.
2. WHEN a recorded approval extends scope to an already-observed edit, THE System SHALL reevaluate its authorization against the amended scope and preserve the original declaration and run records.
3. WHEN a verifier explains a result, THE System SHALL describe what the recorded checks and scope comparison establish and reserve claims about natural-language requirements for independent review.

## Requirement 4 — Gate task completion and handoff

**User story.** As a Kiro user, I want fresh evidence checked at the point of completion and a handoff that halts on a failing source task.

1. WHEN a Kiro file edit attempts to check off a managed task, THE System SHALL invoke `speccoven verify` before accepting the checkbox change.
2. WHEN Kiro saves a watched file through a supported agent action, THE System SHALL invoke `speccoven verify` and expose any stale or unscoped evidence to the agent.
3. WHEN a user invokes `speccoven handoff --from T-01 --to T-02`, THE System SHALL emit a handoff brief only when the source task verifies as `VALID` and otherwise exit nonzero with the verification result.

## Requirement 5 — Recompute results in the browser

**User story.** As someone reviewing a receipt away from its source machine, I want to compare it with a supplied current-state manifest and see the limits of the comparison.

1. WHEN a user runs `speccoven snapshot`, THE System SHALL export a versioned `current-state-manifest.json` with the task policy, current HEAD, changed paths, and watched file hashes needed to recompute a verdict.
2. WHEN a user uploads a receipt and a current-state manifest or selects a built-in CLI-generated example, THE System SHALL evaluate both inputs locally in the browser using the same TypeScript verifier as the CLI.
3. WHEN the user selects the Valid, Stale Evidence After Edit, Unscoped Edit, or Verification-Only Task example, THE System SHALL load that example's receipt and manifest and recompute its verdict.
4. WHEN the user toggles **Simulate 1-Line Post-Test Edit**, THE System SHALL change a watched file hash in memory and recompute the verdict, then restore the original manifest when toggled off.
5. WHEN the browser displays a result, THE System SHALL show both hashes for drifted paths, explain each required check's status, label recomputed comparisons and recorded claims, and state that the browser does not rerun tests or inspect an unseen local repository.
6. WHEN either input is malformed or the inputs describe incompatible task identities or bases, THE System SHALL show a specific validation error and withhold a passing verdict.
7. WHEN equivalent input file lists arrive in a different order, THE System SHALL produce the same verdict and diagnostics.

## Requirement 6 — Keep verification deterministic

**User story.** As a developer or browser user, I want the provenance check to return quickly and reproducibly with no model access.

1. WHEN either surface evaluates the same input pair, THE System SHALL produce the same verdict and diagnostics with zero LLM tokens or network calls.
2. WHEN the CLI and browser evaluate the Kiroween demo fixtures, THE System SHALL complete the verification step in under 200 ms in each environment and report evaluation time separately from check execution and file collection in the benchmark.

## Requirement 7 — Replay CLI exports, harden hooks, and run the browser Lab & Verifier

**User story.** As a reviewer or Kiro user, I want fail-closed hook invocation, standalone CLI replay of exported receipts, an interactive browser lab that runs checks and gates live, and an in-browser EARS property fuzzer.

1. WHEN a user runs `speccoven seal --task T-01 [--out <file.svg>]`, `speccoven verify --task T-01 [--pretty]`, or `speccoven replay (--bundle <file> --manifest <file> | --seal <file.svg>) [--pretty]` inside or outside a Git repository, THE System SHALL export self-verifying SVG notary seals carrying `<metadata id="speccoven-proof">`, format optional Unicode summary cards cleanly, validate inputs fail-closed, and emit the identical `verifyEvidence` result and exit status.
2. WHEN a Kiro `PreToolUse` or `PostFileSave` event fires via `bin/kiro-hook.js`, THE System SHALL accept both Kiro CLI (`str_replace`, `fs_write` including `command: "str_replace"`, `fs_append`) and Kiro IDE (`edit_file`, `write_file`) payloads, reject staged-vs-worktree splits on in-scope files, block obfuscated shell tampering (`execute_bash`, `bash`, `shell`) and direct tool modifications targeting managed task lists, policies, hooks, control directories, or `.speccoven/out/` receipts, and exit `2` (fail closed) if build artifacts are missing.
3. WHEN a user runs checks in the browser **Lab**, THE System SHALL execute the editable test file in an isolated ES-module Web Worker, hash before/after virtual files via Web Crypto SHA-256, and let the user trigger the Kiro `[x]` gate, shell tampering guard check, scope amendments, SVG seal preview/export, `#proof=` link export, and handoff `T-01 -> T-02`.
4. WHEN a user opens **Verifier**, THE System SHALL support all five CLI fixture verdicts (including `missing`), SpecCoven's archived dogfood pairs, drag-and-drop or pasted JSON and `.svg` seal inputs, declared scope and amendment display, watched SHA-256 hash comparison, and an SVG provenance timeline.
5. WHEN a user runs the **Fuzzer** tab, THE System SHALL run seeded EARS-linked properties (`P1`–`P5`) directly in the browser using Web Crypto SHA-256 and `verifyEvidence()`.

## Requirement 8 — Ergonomic policy initialization, amendments, and Kiro MCP tools

**User story.** As a developer adopting SpecCoven in Kiro, I want commands to scaffold policies and append scope approvals cleanly, plus native MCP tools so Kiro can inspect receipts directly.

1. WHEN a user runs `speccoven init --spec <name>`, THE System SHALL discover numbered `T-XX` tasks and `task_type` hints from `.kiro/specs/<spec>/tasks.md`, resolve `--base` to a commit ID, and atomically write `.kiro/specs/<spec>/task-policy.json` without overwriting an existing policy unless `--force` is passed.
2. WHEN a user runs `speccoven amend --task T-01 --path ... --by ... --reason ...`, THE System SHALL append a sequential `approved_scope_amendments` record (`A-01`, `A-02`, ...) with a UTC timestamp without altering `declared_scope` or existing receipts.
3. WHEN Kiro launches `bin/speccoven-mcp.js` via `.kiro/settings/mcp.json`, THE System SHALL speak newline-delimited JSON-RPC 2.0 over stdio and expose 7 tools (`speccoven_list_tasks`, `speccoven_verify`, `speccoven_snapshot`, `speccoven_amend`, `speccoven_handoff`, `speccoven_replay`, `speccoven_last_save_report`) plus 2 MCP resources (`speccoven://tasks`, `speccoven://last-save-report`) with zero runtime dependencies.
