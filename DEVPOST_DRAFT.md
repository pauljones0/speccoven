# SpecCoven Devpost draft

## Submission fields

| Field | Draft |
| --- | --- |
| Project name | SpecCoven |
| Category | Frankenstein |
| Elevator pitch | SpecCoven checks whether an AI agent’s test results still apply to the Git state it is about to mark complete. It names the changed files and blocks a stale handoff. |
| Working App | [Receipt Verifier](https://pauljones0.github.io/speccoven/) |
| Source | [Public MIT-licensed GitHub repo](https://github.com/pauljones0/speccoven) |
| Public demo | YouTube URL pending recording and publication |
| Built with | TypeScript, Node.js, Git, SHA-256, Kiro CLI, fast-check, GitHub Pages |

## Project description

A coding agent can run tests, make one more edit, and check off its task with a pass from the previous version. The test result was real. Its connection to the code being handed off was lost.

SpecCoven records the required command, its exit result, the Git commit, and the SHA-256 of each watched file when a check runs. Before marking a task complete, it compares that evidence with the current state and checks whether edits fall within the task's declared scope or approved amendments. When a watched file has changed, it names the path and shows both hashes. One gated handoff issues the next task's brief only when the source task verifies as `VALID`.

Open the Receipt Verifier and try the built-in example, or select a CLI receipt and its current-state manifest. The one-line edit switch changes a watched hash in memory and runs the verifier again. The CLI executes tests and captures the repository state. The browser checks the supplied pair locally using the same TypeScript evaluator. [Working App](https://pauljones0.github.io/speccoven/) · [CLI and browser workflow](https://github.com/pauljones0/speccoven#use-the-cli)

## How Kiro was used

**Specs and steering.** I wrote the EARS requirements, design, and task plan before building the verifier. The spec distinguishes a task with stale evidence from a verification task with fresh evidence and zero edits. The steering file asks Kiro to read the saved path-level diagnostic and scope its completion claim to the check evidence. [Requirements](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/requirements.md) · [Steering](https://github.com/pauljones0/speccoven/blob/main/.kiro/steering/epistemic-rules.md)

**Hooks.** In Kiro CLI V3, the agent changed one line in `src/greet.js`. The save hook wrote a local JSON report with the stale path. Kiro read it, and the Pre Tool Use hook then blocked Kiro’s proposed checkbox edit. The task stayed unchecked until the test reran and Kiro successfully retried. Two captured headless runs had omitted the save-hook output. Routing the diagnosis to a readable report made that step observable in the actual session. [Hook definitions](https://github.com/pauljones0/speccoven/blob/main/.kiro/hooks/speccoven.json) · [Live Kiro acceptance](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md#live-kiro-acceptance)

**Property tests and dogfooding.** Four fast-check properties generated 4,000 total cases for mutation, zero-edit verification, fresh reruns, and explicit scope amendments. Kiro checked off seven of SpecCoven’s own tasks after their checks passed. Each archived receipt is paired with the manifest from its point of verification. [Property tests](https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/properties.test.mjs) · [Seven receipt pairs](https://github.com/pauljones0/speccoven/tree/main/.kiro/specs/speccoven-core/evidence/phase-2)

## Judge quick check

1. Open the Working App. The default pair should show `VALID`.
2. Turn on **Simulate 1-line post-test edit**. Look for `STALE_EVIDENCE`, the changed path, and the recorded and compared hashes.
3. Turn the switch off to restore `VALID`, or select the out-of-scope and verification-only fixtures to see the other verdicts.

The browser accepts real CLI exports through **Upload files**. The repository documents the local Kiro workflow and package test commands. The published app was exercised in incognito with a real T-08 pair. It reported `VALID`, `STALE_EVIDENCE` for `src/cli.ts`, then `VALID` again. [Published app acceptance](https://github.com/pauljones0/speccoven/blob/main/SPIKE_LOG.md#github-pages-acceptance)

## Before submitting

Add the public YouTube URL and the links for any bonuses actually entered. Submit by Friday, December 4 at 2:00 PM PST, 4:00 PM CST, or 22:00 UTC. [Kiroween 2026 submission requirements](https://kiroween.devpost.com/) · [Official rules](https://kiroween.devpost.com/rules)
