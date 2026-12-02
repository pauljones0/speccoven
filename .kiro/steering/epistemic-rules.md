---
inclusion: always
---

# Completion evidence rules

- Use Git diffs, file names, and hashes as observations of state and scope. Claims that a natural-language requirement is satisfied need independent evidence and review.
- Honor the declared `task_type` and required checks. A code task can be implemented in a prior commit. A verification task can pass with zero task edits.
- Record the task ID, task type, original scope, approved amendments, base commit, and required checks in each bundle. Tie each run to its command result, HEAD, and observed file hashes. Keep older observations when recapturing evidence or extending scope.
- Verify the current tree before checking a managed task off. If a check is stale, rerun it after the last relevant edit. Keep an out-of-scope finding until the edit is removed or the task owner approves and records an explicit amendment.
- After a Kiro file edit, read `.speccoven/out/last-save-report.json` (or invoke `speccoven_last_save_report` / `speccoven_verify` via the SpecCoven MCP server) for save diagnostics. Use the report when its `file_path` matches the file just saved.
- Describe browser results as comparisons of a supplied receipt and manifest. Label recorded check results and approvals as claims from those files. The browser does not rerun tests or inspect an unseen local repository.
- Keep verifier decisions deterministic with zero LLM tokens. Prove the CLI stale-evidence loop before starting the browser implementation.
- Track all of `/.kiro/` in Git, including its specs, steering, hooks, and property tests. Check that root or global ignore rules leave every file eligible for staging.
- Investigate unmet targets with known-pass and known-fail controls. Check measurement boundaries, assumptions, and implementation bugs. After two failures on the same hook, CLI parser, or browser bundle issue, preserve the attempts, return to the last clean commit, record three hypotheses, run one test that distinguishes them, and choose the simpler deterministic fix.
