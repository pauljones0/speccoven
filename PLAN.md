# SpecCoven plan

Work started November 28, 2026 in a fresh repository. Submit by Friday, December 4, 2026 at 4:00 PM CST (2:00 PM PST, 22:00 UTC). Target Frankenstein, with Best Demo, Bonus Blog, and Social Blitz as the priority bonuses. [Kiroween official rules](https://kiroween.devpost.com/rules)

| Phase | Target | Status | Exit condition |
| --- | --- | --- | --- |
| 0 — Preflight | Nov 28 | Complete | Verify local tooling and commit the MIT-licensed skeleton, requirements-first spec, steering, and living records. |
| 1 — CLI spike | Nov 28–29 | Complete | The installed CLI rejected the one-line post-test edit and named both hashes. A rerun restored `VALID`. See the [live transcript and timings](SPIKE_LOG.md#2026-11-28--phase-1-stale-evidence-spike). |
| 2 — Properties, hooks, handoff | Nov 30–Dec 1 | Complete | Live Kiro completion and save checks, the four fast-check properties, and the handoff gate passed. [Seven self-verification pairs](.kiro/specs/speccoven-core/evidence/phase-2/) are archived. |
| 3 — Browser verifier | Dec 1–2 | Complete | All fixture pairs matched CLI diagnoses in the browser. Live upload and hash toggle passed on the [public Working App](https://pauljones0.github.io/speccoven/) in incognito. |
| 4 — Chimera overhaul & MCP | Dec 2–4 | In progress | Upgraded to obsidian Linear/Vercel design + high-stakes **Auth Guard (`src/auth.js`)** + **Discount Cap** specimens in 3-tab Chimera Lab, added **Self-Verifying Obsidian SVG Seals** (`speccoven seal` / `replay --seal`, BEFORE/AFTER DNA bars + live inline lab preview), `--pretty` Unicode drift cards, `Copy Receipt Card`, compressed `#proof=` permalinks, in-process Kiro hooks + shell/control-file tampering guards, 7-tool MCP + 2 resources, live `kiro-cli 3.8.1` refusal capture, `web-perf` polish, and hit **29/29 tests** + **5,000 Node / 1,250 browser PBT (`96.20 ms`)** + **14 archived dogfood pairs**. Next: final Loop 2 QA, push, and submit. |

The release consists of a local CLI, one deterministic TypeScript evaluator shared with the browser, a Kiro completion and save integration, and one gated handoff. Use the [Kiro task list](.kiro/specs/speccoven-core/tasks.md) for the build order.

## Spike controls

- Prove a fresh pass, a checkbox-only change, one scoped post-check byte change, restoration by rerunning the check, missing evidence, an out-of-scope edit, and a clean verification-only task. Include the already-implemented code case.
- When a target is missed, reproduce the result, add positive and negative controls, and check the measurement boundary, assumptions, and implementation before accepting the finding. Record the outcome in [SPIKE_LOG.md](SPIKE_LOG.md).
- After two failures on the same Kiro hook, CLI parser, or browser bundle issue, stop patching. Preserve the failed attempts, return to the last clean commit, log three competing hypotheses, run one discriminating test, and implement the simpler deterministic fix.

## Crew bonus gate

Consider the separate Kiro Crew repository only after Phases 1–3 are deployed, tested, and recorded by Dec 2 with at least 24 hours before submission. If either condition fails, use the time for the demo and submission. The Crew repo, if built, must be public and under the same GitHub account.
