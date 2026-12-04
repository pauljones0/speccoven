# SpecCoven plan

Work started November 28, 2026 in a fresh repository. Submit by Friday, December 4, 2026 at 4:00 PM CST (2:00 PM PST, 22:00 UTC). Target Frankenstein, with Best Demo, Bonus Blog, and Social Blitz as the priority bonuses. [Kiroween official rules](https://kiroween.devpost.com/rules)

| Phase | Target | Status | Exit condition |
| --- | --- | --- | --- |
| 0: Preflight | Nov 28 | Complete | Verify local tooling and commit the MIT-licensed skeleton, requirements-first spec, steering, and living records. |
| 1: CLI spike | Nov 28–29 | Complete | The installed CLI rejected the one-line post-test edit and named both hashes. A rerun restored `VALID`. See the [live transcript and timings](SPIKE_LOG.md#2026-11-28-phase-1-stale-evidence-spike). |
| 2: Properties, hooks, handoff | Nov 30–Dec 1 | Complete | Live Kiro completion and save checks, the fast-check properties, and the handoff gate passed. [Seven self-verification pairs](.kiro/specs/speccoven-core/evidence/phase-2/) are archived. |
| 3: Browser verifier | Dec 1–2 | Complete | All fixture pairs matched CLI diagnoses in the browser. Live upload and hash toggle passed on the [public Working App](https://pauljones0.github.io/speccoven/) in incognito. |
| 4: Editorial UI, MCP, Seals & Hardening | Dec 2–4 | Complete | Shipped warm archival UI (`CLS 0.0012`, `TBT = 0`, WCAG AA contrast >= 6.6:1, `0px` mobile `#proof=` layout), Auth Guard & Discount Cap specimens, self-verifying archival SVG notary seals (`speccoven seal` / `replay --seal`), `--pretty` Unicode drift cards, `#proof=` permalinks, hardened Kiro hooks (quote/escape shell & scoped staged-worktree guards), 7-tool MCP server + 2 resources, live `kiro-cli 3.8.1` refusal capture, and **34/34 passing tests** (5,000 Node / 1,250 browser property trials + 14 archived dogfood pairs). |
| 5: Demo video, Blog & Devpost upload | Dec 4 | Complete locally | Master `2:17` demo video, `12s` Social Blitz clip, Bonus Blog draft, Social Blitz draft, Devpost draft, and YouTube packaging complete; pending final voiceover muxing & form uploads. |

The release delivers a Node CLI, one deterministic TypeScript evaluator shared with the static browser app (`Lab`, `Verifier`, `Fuzzer`), Kiro `PreToolUse`/`PostFileSave` hooks + 7-tool stdio MCP server, portable `.svg` notary seals, and one gated handoff. Use the [Kiro task list](.kiro/specs/speccoven-core/tasks.md) for task provenance.

## Spike controls

- Prove a fresh pass, a checkbox-only change, one scoped post-check byte change, restoration by rerunning the check, missing evidence, an out-of-scope edit, and a clean verification-only task. Include the already-implemented code case.
- When a target is missed, reproduce the result, add positive and negative controls, and check the measurement boundary, assumptions, and implementation before accepting the finding. Record the outcome in [SPIKE_LOG.md](SPIKE_LOG.md).
- After two failures on the same Kiro hook, CLI parser, or browser bundle issue, stop patching. Preserve the failed attempts, return to the last clean commit, log three competing hypotheses, run one discriminating test, and implement the simpler deterministic fix.

## Crew bonus gate

**Explicit No-Go recorded.** Focused remaining submission hours on **Frankenstein ($5,000)**, **Best Demo ($1,000)**, **Bonus Blog**, and **Social Blitz (`#KiroweenHackathon26`)** rather than splitting effort onto a separate Crew repository.
