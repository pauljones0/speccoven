# SpecCoven Two-Minute Demo Walkthrough (<2:30 Target)

Targeted at **Presentation (20%)** and **Best Demo ($1,000 cash)** for Kiroween 2026. Keep total runtime tightly between **2:15 and 2:30** (strictly under Devpost's 3:00 cap). Lead with concrete failure stakes—not hello-world text tweaks—and let the live **Auth Guard (`src/auth.js`)** specimen prove why stale green evidence is dangerous.

## Shot-by-Shot Script & Timing (~330 Spoken Words @ ~145 WPM)

| Time | On-Screen Visual (1080p Local) | On-Screen Callout (<= 12w) | Spoken Narration |
| --- | --- | --- | --- |
| `0:00–0:05` | Three rapid cuts: green `PASS 4/4` → 1-line `&&` to `||` diff → `[x]` Attempted `STALE_EVIDENCE` | Passed before edit. Checked off after. | Your AI passed every test. Edited one line. Then checked off done. |
| `0:05–0:19` | Full 1440/1080p Chimera Lab header + 4 Live-Lit Limbs (`Limb 1`–`Limb 4`) | 4 Limbs, 1 Core, 0 LLM Tokens | The test was real. Its link to the shipped bytes was broken. Meet SpecCoven, a Frankenstein verification chimera stitching Git forensics, Kiro agent gates and MCP, Web Workers, and browser EARS fuzzing onto one zero-LLM TypeScript core. |
| `0:19–0:44` | Tab 1 **Live Specimen Lab** (`src/auth.js`): baseline `VALID` → click **2. Sneak AI Bug** (`&&`→`\|\|`) → inline diff, DNA shift, Provenance Timeline | 1-line RBAC drift caught in <1 ms | Watch it live with zero backend. Baseline RBAC tests pass inside an isolated Web Worker—green, VALID, hashed byte-for-byte with Web Crypto. Now an agent sneaks a single character swap, changing `&&` to `\|\|`. Instantly: STALE EVIDENCE in under a millisecond. The inline diff exposes the exact changed line, SHA-256 DNA strips flash the drift, and the provenance timeline pins where trust broke. |
| `0:44–1:04` | Click **3. Try Kiro [x] Gate** (`BLOCKED · exit 2`), click **Shell sed Cheat** (`BLOCKED · exit 2`), split-pane real CLI `bin/kiro-hook.js` + `handoff` failure | PreToolUse blocks `[x]` & shell cheats | Next, the agent tries checking off T-01 anyway. SpecCoven's fail-closed Kiro `PreToolUse` hook intercepts both the edit tool and shell `sed` bypasses—blocking them with exit two. The checkbox stays open, and our CLI handoff gate refuses to issue a brief to T-02. |
| `1:04–1:25` | Click **1. Run Check** → Worker FAILS (`exit 1`, `SECURITY: viewer granted billing delete`) → revert `\|\|`→`&&` + rerun → `VALID` → `[x]` `exit 0` + `handoff` | Forced rerun unmasks silent auth bypass | Force the test rerun on those edited bytes—and the hidden auth bypass blows up loudly: a viewer just got billing-delete access. Revert the bug, rerun cleanly, and VALID snaps back. Now Kiro checks off T-01 without staling the receipt and emits a commit-bound handoff brief. |
| `1:25–1:47` | Terminal `speccoven replay --seal` + stdio MCP `speccoven_verify`/`speccoven_amend`; Tab 2 **Forensic Verifier** (5 fixtures, 14 dogfood pairs, SVG seal upload) | CLI, 7-Tool MCP, SVG Seals & Browser: 1 core | Every verdict is portable across runtimes. Replay any bundle offline, drop a self-verifying SVG Forensic Seal right into Forensic Verifier, inspect five CLI failures and fourteen archived Kiro dogfood pairs, or call seven verification tools and two resources inside Kiro via our zero-dependency MCP server. |
| `1:47–2:07` | Tab 3 **Invariant Fuzzer**: click **Run EARS Property Suite** (5 `<progress>` bars pass in <200ms) → fast glance at committed `.kiro/` tree | 5 EARS invariants · 5,000+ cases | To prove the evaluator cannot be gamed, open the Invariant Fuzzer. Over a thousand randomized file trees and hostile mutations execute across five EARS spec properties in under two hundred milliseconds—backed by five thousand Node fast-check runs and our committed `.kiro` spec tree. |
| `2:07–2:20` | Hero shot over live `pauljones0.github.io/speccoven/` + GitHub MIT repo URL | `pauljones0.github.io/speccoven` | Four stitched limbs. Zero LLM tokens. Deterministic SHA-256 proof. Because green tests from five minutes ago should not ship broken auth today. Try the live Chimera Lab right now—links right below. |

## Pre-Recording & Terminal Rehearsal Notes

1. **Terminal CLI + Kiro Hook + MCP Capture:**
   Run in a clean disposable clone at 18–22pt monospace (`#090710` dark terminal) showing:
   - `node bin/speccoven.js verify --task T-01` → `STALE_EVIDENCE` (exit `1`)
   - `echo '{"hook_event_name":"PreToolUse",...}' | node bin/kiro-hook.js` → `SpecCoven blocked T-01` (exit `2`)
   - `node bin/speccoven.js seal --task T-01` + `node bin/speccoven.js replay --seal .speccoven/out/T-01/forensic-seal.svg` → `VALID`
   - `node bin/speccoven-mcp.js` (`tools/list`, `speccoven_verify`, `resources/read`)
   - Use the archived [live Kiro acceptance transcript](SPIKE_LOG.md#2026-11-28--phase-2-kiro-integration) caption if citing Kiro CLI V3 `3.7.1` interactive refusal.
2. **Pre-Export Review:**
   Verify zero private URLs, env vars, or unrelated files appear on screen, check 1080p legibility of inline diff lines, SHA-256 DNA strips, and `BLOCKED · exit 2` badges, and verify ElevenLabs audio clarity + exact word-sync before uploading to YouTube.
