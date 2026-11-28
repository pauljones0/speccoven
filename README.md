# SpecCoven

SpecCoven checks whether required tests passed on the Git and working-tree state you are about to mark complete. It reports the paths that drifted since a check ran and the edits that fall outside the task's approved scope. The browser Receipt Verifier applies the same rules to a receipt and a supplied current-state manifest.

The Phase 1 CLI is available. See the [live stale-evidence transcript](SPIKE_LOG.md#2026-11-28--phase-1-stale-evidence-spike), the [Kiro spec](.kiro/specs/speccoven-core/requirements.md), and the [release plan](PLAN.md).

## Use the CLI

Build and test with Node.js 22 or newer and Git.

```sh
npm ci
npm test
```

Use `bin/speccoven.js` from the source checkout, or install the `npm pack` tarball to get `speccoven` on your path. Run the CLI from inside the Git repository you want to verify.

Add a numbered entry such as `- [ ] 1. T-01 Implement the greeting` to `.kiro/specs/<spec>/tasks.md`. Declare the task in `task-policy.json` in the same directory. Replace `FULL_GIT_COMMIT_ID` with the full base commit selected before starting the task. A scope entry ending in `/` covers a directory. Other entries match exact paths.

```json
{
  "schema_version": 1,
  "tasks": [
    {
      "task_id": "T-01",
      "task_type": "code",
      "git_base_commit": "FULL_GIT_COMMIT_ID",
      "declared_scope": ["src/", "test/", "package.json"],
      "approved_scope_amendments": [],
      "required_checks": [{ "check_id": "test", "command": "npm test" }]
    }
  ]
}
```

```sh
speccoven run --task T-01 --cmd "npm test"
speccoven verify --task T-01
```

Use `run` with a trusted local command that exactly matches the policy. Check output goes to stderr. The JSON result and receipt path go to stdout. The bundle records each attempt and its before/after observations under `.speccoven/out/T-01/evidence-bundle.json`. Leave `.speccoven/out/` untracked and keep the entire `.kiro/` directory in Git.

`verify` exits `0` for `VALID` and `VERIFICATION_ONLY_PASS`, `1` for `STALE_EVIDENCE`, `MISSING_EVIDENCE`, or `UNSCOPED_EDIT`, and `2` for invalid inputs. A fresh check can pass for code already present at the task base. A verification task with fresh checks and zero task edits returns `VERIFICATION_ONLY_PASS`.

Scope auditing covers Git-reported committed, staged, unstaged, and nonignored untracked edits. The CLI hashes the exact bytes of watched regular files and rejects unsupported watched files, unresolved index conflicts, and Git index flags that can hide edits. The command and Git observations describe the sampled state. Evaluating whether a natural-language requirement is satisfied takes independent review.

The task owner can extend scope by appending an `approved_scope_amendments` entry with `amendment_id`, `paths`, `approved_by`, `approved_at` in UTC, and `reason`. Earlier entries and receipts remain available for audit. A commit changes HEAD and calls for fresh check evidence.

Built for the Kiroween 2026 Frankenstein category. Released under the [MIT License](LICENSE).
