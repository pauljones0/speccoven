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

## Phase 1 — Stale-evidence spike pending

For each case, record the fixture commit, commands, exact stdout and stderr, exit status, and observed file hashes. Time CLI verification separately from the test command. Report the machine, sample size, CLI wall time, and shared evaluator time. Capture the expected and observed outcomes for the fresh, stale, missing, unscoped, verification-only, checkbox-only, and rerun controls.
