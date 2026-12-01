# SpecCoven plan

Work started November 28, 2026 in a fresh repository. Submit by Friday, December 4, 2026 at 4:00 PM CST (2:00 PM PST, 22:00 UTC). Target Frankenstein, with Best Demo, Bonus Blog, and Social Blitz as the priority bonuses. [Kiroween official rules](https://kiroween.devpost.com/rules)

| Phase | Target | Status | Exit condition |
| --- | --- | --- | --- |
| 0 — Preflight | Nov 28 | Complete | Verify local tooling and commit the MIT-licensed skeleton, requirements-first spec, steering, and living records. |
| 1 — CLI spike | Nov 28–29 | Complete | The installed CLI rejected the one-line post-test edit and named both hashes. A rerun restored `VALID`. See the [live transcript and timings](SPIKE_LOG.md#2026-11-28--phase-1-stale-evidence-spike). |
| 2 — Properties, hooks, handoff | Nov 30–Dec 1 | Complete | Live Kiro completion and save checks, the four fast-check properties, and the handoff gate passed. [Seven self-verification pairs](.kiro/specs/speccoven-core/evidence/phase-2/) are archived. |
| 3 — Browser verifier | Dec 1–2 | Complete | All four pairs matched CLI diagnoses in the browser. A real upload and live hash change passed on the [public Working App](https://pauljones0.github.io/speccoven/) in incognito. |
| 4 — Submission | Dec 3–4 | In progress | The [demo walkthrough](DEMO_WALKTHROUGH.md) and [Devpost draft](DEVPOST_DRAFT.md) are ready locally. Record and publish the demo, link any bonus entries, and submit. |

The release consists of a local CLI, one deterministic TypeScript evaluator shared with the browser, a Kiro completion and save integration, and one gated handoff. Use the [Kiro task list](.kiro/specs/speccoven-core/tasks.md) for the build order.

## Spike controls

- Prove a fresh pass, a checkbox-only change, one scoped post-check byte change, restoration by rerunning the check, missing evidence, an out-of-scope edit, and a clean verification-only task. Include the already-implemented code case.
- When a target is missed, reproduce the result, add positive and negative controls, and check the measurement boundary, assumptions, and implementation before accepting the finding. Record the outcome in [SPIKE_LOG.md](SPIKE_LOG.md).
- After two failures on the same Kiro hook, CLI parser, or browser bundle issue, stop patching. Preserve the failed attempts, return to the last clean commit, log three competing hypotheses, run one discriminating test, and implement the simpler deterministic fix.

## Crew bonus gate

Consider the separate Kiro Crew repository only after Phases 1–3 are deployed, tested, and recorded by Dec 2 with at least 24 hours before submission. If either condition fails, use the time for the demo and submission. The Crew repo, if built, must be public and under the same GitHub account.
