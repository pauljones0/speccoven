# SpecCoven Two-Minute Demo Walkthrough (<2:30 Target)

Targeted at **Presentation (20%)** and **Best Demo ($1,000 cash)** for Kiroween 2026. Keep total runtime tightly between **2:15 and 2:30** (strictly under Devpost's 3:00 cap). Lead with concrete failure stakes—not hello-world text tweaks—and let the live **Auth Guard (`src/auth.js`)** specimen prove why stale green evidence is dangerous.

## Shot-by-Shot Script & Timing (266 Spoken Words @ ~115 WPM, 140.0s Master)

| Time | On-Screen Visual (1080p Local) | On-Screen Callout (<= 12w) | Spoken Narration |
| --- | --- | --- | --- |
| `0:00–0:05` | Auth Guard `src/auth.js`: green `PASS 4/4` → 1-line `&&` to `\|\|` flip → checked `[x]` anyway | Passed before edit. Checked off after. | Your AI passed every test. Changed one line. Then checked the box done. |
| `0:05–0:19` | Animated 4-limb title card + live obsidian Lab header & hero limb LEDs | Obsidian UI · 4 Limbs · 0 LLM Tokens | That silent gap between green tests and shipped bytes is how auth bugs reach production. SpecCoven closes it with zero LLMs: Git SHA-256 hashes, Kiro hooks and MCP, Web Workers, and self-verifying SVG seals. |
| `0:19–0:34` | Tab 1 **Live Specimen Lab** (`src/auth.js`): click **2. Sneak 1-Line Bug** (`&&`→`\|\|`) → `STALE_EVIDENCE` (`<1 ms`), inline diff, DNA shift, Provenance Timeline | 1-line RBAC drift caught in <1 ms | Watch it live in the browser with no backend. Auth Guard starts green. One click flips ampersands to pipes in auth.js. Web Crypto catches byte drift in under a millisecond and flags STALE_EVIDENCE. |
| `0:34–0:44` | Verbatim local terminal CLI: `run` (`exit 0`) → `sed` → `speccoven verify --pretty` (`exit 1`, drifted SHA-256 Unicode card) | CLI verify --pretty exits 1 with drift card | On the command line, the shared core catches the exact same bug. Speccoven verify dash-dash-pretty prints the drifted hashes and exits one. |
| `0:44–1:04` | Live Kiro `[x]` Gate + Shell `sed` Cheat (`exit 2`), followed by real `kiro-cli 3.8.1` `Replace in File` & bash hook refusals | PreToolUse blocks `[x]` & shell cheats | Try checking off the task anyway, or sneaking sed past it in bash. Kiro PreToolUse hooks fail closed at exit two. Here is live Kiro CLI 3.8.1 refusing Replace in File and bash edits cold. |
| `1:04–1:25` | Click **1. Run Tests** → Worker FAILS (`ERR: SECURITY: viewer granted billing delete`), `handoff` refused → revert `\|\|`→`&&` + rerun → `VALID` → `[x]` `exit 0` + `handoff` brief | Forced rerun unmasks silent auth bypass | Force a Worker rerun and the regression blows up loudly: any viewer can delete billing. Downstream handoff stays refused until you fix the operator, pass the rerun, and reopen Kiro completion. |
| `1:25–1:47` | **Simulated Kiro MCP Wiretap Preview** (`7` tools + `2` resources) → Tab 2 **Forensic Verifier** (`5` CLI fixtures + `14` dogfood pairs `phase-3/T-08`) | MCP Wiretap, 5 CLI Fixtures & 14 Dogfood Proofs | Inspect the Simulated Kiro MCP Wiretap across seven tools and two resources, then jump to Forensic Verifier to replay five CLI fixtures and fourteen archived dogfood proofs from building SpecCoven. |
| `1:47–1:56` | Exported obsidian `forensic-seal.svg` with DNA digest bars + `<metadata id="speccoven-proof">` + offline `speccoven replay --seal` across 4 surfaces | Self-verifying obsidian SVG seals replay offline | Every verdict exports a self-verifying SVG seal with embedded metadata and DNA digest bars that replays offline in CLI, MCP, or browser. |
| `1:56–2:07` | Tab 3 **Invariant Fuzzer**: click **Run EARS Property Suite** (5 `<progress>` bars sweep 1,250 cases in `<200ms`, backed by 5,000 CLI runs & 29/29 tests) | 5 EARS invariants · 1,250+5,000 cases · 29/29 tests | To prove nothing can game the gate, the live EARS Fuzzer sweeps 1,250 browser cases under two hundred milliseconds alongside five thousand CLI fast-check runs and 29 passing tests. |
| `2:07–2:20` | Closing verdict card (`29/29` tests, 14 dogfood proofs, 0 deps) + live `pauljones0.github.io/speccoven/` + `#proof=` CTA | `pauljones0.github.io/speccoven` | Try the caught-red-handed Auth Guard link live with zero setup—because stale green tests should never ship. |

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
