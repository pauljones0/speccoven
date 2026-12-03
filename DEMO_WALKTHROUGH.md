# SpecCoven Two-Minute Demo Walkthrough (<2:30 Target)

Targeted at **Presentation (20%)** and **Best Demo ($1,000 cash)** for Kiroween 2026. Keep total runtime tightly between **2:15 and 2:30** (strictly under Devpost's 3:00 cap). Lead with concrete failure stakes—not hello-world text tweaks—and let the live **Auth Guard (`src/auth.js`)** specimen prove why stale green evidence is dangerous.

## Shot-by-Shot Script & Timing (277 Spoken Words @ ~119 WPM, 140.0s Master)

| Time | On-Screen Visual (1080p Local) | On-Screen Callout (<= 12w) | Spoken Narration |
| --- | --- | --- | --- |
| `0:00–0:05` | Auth Guard `src/auth.js`: green `PASS 4/4` → 1-line `&&` to `\|\|` flip → checked `[x]` anyway | Passed before edit. Checked off after. | Your coding agent passed every test. Changed one line. Then checked off done. |
| `0:05–0:19` | Animated 4-limb title card + live Chimera Lab header & hero limb LEDs | 4 Limbs, 1 Core, 0 LLM Tokens | That quiet gap between green tests and shipped bytes is how bugs reach production. Meet SpecCoven: four distinct limbs stitched onto one deterministic TypeScript brain with zero LLM tokens. |
| `0:19–0:34` | Tab 1 **Live Specimen Lab** (`src/auth.js`): click **2. Sneak AI Bug** (`&&`→`\|\|`) → `STALE_EVIDENCE` (`<1 ms`), inline diff, DNA shift, Provenance Timeline | 1-line RBAC drift caught in <1 ms | In this zero-backend browser lab, Auth Guard starts clean. Click Sneak AI Bug: one operator flips in auth.js. Web Crypto detects byte-level SHA-256 drift in under one millisecond, flagging STALE_EVIDENCE. |
| `0:34–0:44` | Verbatim local terminal CLI: `init` → `run` (`exit 0`) → `sed` → `speccoven verify` (`exit 1`, drifted SHA-256 JSON) | CLI verify exits 1 with drifted SHA-256 | Locally, the shared CLI catches the exact same mutation: speccoven verify flips to exit one and prints the drifted file digest. |
| `0:44–1:04` | Live Kiro `[x]` Gate + Shell `sed` Cheat (`exit 2`), followed by real `kiro-cli 3.8.1` `Replace in File` & bash hook refusals | PreToolUse blocks `[x]` & shell cheats | When the agent tries checking the task anyway, or sneaking a shell sed command past it, Kiro PreToolUse hooks fail closed with exit two. Recorded live against Kiro CLI 3.8.1: Replace in File and bash tampering are both refused. |
| `1:04–1:25` | Click **1. Run Check** → Worker FAILS (`ERR: SECURITY: viewer granted billing delete`), `handoff` refused → revert `\|\|`→`&&` + rerun → `VALID` → `[x]` `exit 0` + `handoff` brief | Forced rerun unmasks silent auth bypass | Forcing a sandboxed Web Worker rerun exposes the security breach, and downstream task handoff is refused while evidence is stale or failing. Fix the operator, rerun in the Worker, VALID returns, the Kiro gate opens, and handoff emits. |
| `1:25–1:47` | **Simulated Kiro MCP Wiretap Preview** (`7` tools + `2` resources) → Tab 2 **Forensic Verifier** (`5` CLI fixtures + `14` dogfood pairs `phase-3/T-08`) | MCP Wiretap, 5 CLI Fixtures & 14 Dogfood Proofs | The browser lab includes a Simulated Kiro MCP Wiretap across seven tools and two resources. Switch to the Forensic Verifier to replay five CLI fixtures plus all fourteen archived dogfood self-proofs created while building SpecCoven. |
| `1:47–1:56` | Exported `forensic-seal.svg` card + `<metadata id="speccoven-proof">` + offline `speccoven replay --seal` across 4 surfaces | Self-verifying SVG seals replay offline | Exported forensic seals carry self-verifying proof metadata inside an SVG card that replays offline across CLI, MCP, and browser. |
| `1:56–2:07` | Tab 3 **Invariant Fuzzer**: click **Run EARS Property Suite** (5 `<progress>` bars sweep 1,250 cases in `<200ms`, backed by 5,000 CLI runs & 28/28 tests) | 5 EARS invariants · 1,250+5,000 cases · 28/28 tests | Meanwhile, the live EARS Invariant Fuzzer sweeps 1,250 browser cases in under 200 milliseconds alongside 5,000 CLI fast-check runs and 28 passing tests. |
| `2:07–2:20` | Closing verdict card (`28/28` tests, 14 dogfood proofs, 0 deps) + live `pauljones0.github.io/speccoven/` + `#proof=` CTA | `pauljones0.github.io/speccoven` | Try SpecCoven live now with a one-click stale Auth Guard permalink and full dot-kiro configuration on GitHub, because stale green tests should never ship. |

## Pre-Recording & Terminal Rehearsal Notes

1. **Terminal CLI + Kiro Hook + MCP Capture:**
   Run in a clean disposable clone at 18–22pt monospace (`#090710` dark terminal) showing:
   - `node bin/speccoven.js verify --task T-01` → `STALE_EVIDENCE` (exit `1`)
   - `echo '{"hook_event_name":"PreToolUse",...}' | node bin/kiro-hook.js` → `SpecCoven blocked T-01` (exit `2`)
   - `node bin/speccoven.js seal --task T-01` + `node bin/speccoven.js replay --seal .speccoven/out/T-01/forensic-seal.svg` → `VALID`
   - `node bin/speccoven-mcp.js` (`tools/list`, `speccoven_verify`, `resources/read`)
   - Use the archived [live `kiro-cli 3.8.1` Auth Guard capture](SPIKE_LOG.md#2026-12-03--live-kiro-cli-381-auth-guard-hook-acceptance--web-perf-polish) and [Phase 2 `3.7.1` capture](SPIKE_LOG.md#2026-11-28--phase-2-kiro-integration).
2. **Pre-Export Review:**
   Verify zero private URLs, env vars, or unrelated files appear on screen, check 1080p legibility of inline diff lines, SHA-256 DNA strips, and `BLOCKED · exit 2` badges, and verify ElevenLabs audio clarity + exact word-sync before uploading to YouTube.
