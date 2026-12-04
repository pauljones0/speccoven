# SpecCoven Two-Minute Demo Walkthrough (<3:00 Target)

Targeted at **Presentation (20%)** and **Best Demo ($1,000)** for Kiroween 2026 (`113.8s` / `1:54` Director's Cut).

## Shot-by-Shot Script & Timing (14 Synchronized Beats, `1:54` Master)

| Cue | Time | On-Screen Visual (1080p Local) | Spoken Narration |
| --- | --- | --- | --- |
| `cue01` | `0:00–0:07` | `src/auth.js`: green `PASS 4/4` -> crimson sweep & operator flip `&&` to `\|\|` -> `[x]` | Ever ship code with green tests, and break prod anyway? One flipped operator just let any viewer delete billing. |
| `cue02` | `0:07–0:15` | Archival architecture overview card (4 surfaces sequentially highlighted) | Those green logs were real. They just belonged to the old code. SpecCoven binds every test run to exact file fingerprints. |
| `cue03` | `0:15–0:21` | Tab 1 **Lab**: `PASS 4/4 BILLING CHECKS` & `NOTARY VERDICT · VALID` spotlights | Watch it happen live. Right here in the browser, all four billing checks start completely green. |
| `cue04` | `0:21–0:34` | Click pill **Flip `&& -> \|\|`** -> crimson spotlights on line diff, `STALE_EVIDENCE` & SHA-256 drift | Now an agent makes one tiny last-minute cleanup—flipping `&&` to `\|\|`. Instantly, SpecCoven catches the exact changed line, flags the passing tests as stale, and shows the hash drift. |
| `cue05` | `0:34–0:42` | Local CLI terminal: `run` (`exit 0`) -> `sed` -> `speccoven verify --pretty` (`EXIT 1` glow) | And this isn't a browser mock. Run the exact same check in your terminal—same broken file, same stale verdict, exit 1. |
| `cue06a` | `0:42–0:48` | Live **Try `[x]`** & **Shell `sed`** clicks in Lab with `BLOCKED · EXIT 2` spotlights | So what if the agent tries to check the task done anyway—or sneaks around the gate with a quick shell command? |
| `cue06b` | `0:48–0:57` | Dual terminal capture: live `kiro-cli 3.8.1` `Replace in File` & `execute_bash` exit 2 refusals | Blocked. Exit 2. Here it is live in Kiro: both file edits and shell bypasses fail closed, leaving the task open. |
| `cue07a` | `0:57–1:05` | Click **Run tests** (`viewer granted billing delete` spotlight) -> click **Handoff** (`FROZEN`) | Force a rerun, and the real bug blows up—a viewer just deleted billing. SpecCoven freezes the handoff to the next task. |
| `cue07b` | `1:05–1:14` | Live editor typing `\|\|` -> `&&`, rerun to `VALID`, unlock **Try `[x]`** & **Handoff** (`UNLOCKED`) | Fix the auth guard back, rerun the checks, and now it turns green. Only then does SpecCoven unlock completion and hand the work downstream. |
| `cue08a` | `1:14–1:22` | Expand Kiro MCP wire format -> Tab 2 **Verifier** (`Stale Drift` offline replay spotlight) | Under the hood, Kiro talks to SpecCoven over MCP—and any saved receipt replays cleanly offline right here in the Verifier. |
| `cue08b` | `1:22–1:28` | Click **Dogfood (14)** -> click `phase-3/T-08` -> `SELF-VERIFIED · VALID` | And these 14 receipts aren't mock fixtures. SpecCoven actually verified its own build while we wrote it. |
| `cue09` | `1:28–1:36` | Warm archival paper `.svg` notary seal (`<metadata id="speccoven-proof">`) + `replay --seal` | Every run even exports a standalone SVG notary seal carrying its proof inside—verifiable offline by anyone. |
| `cue10` | `1:36–1:45` | Tab 3 **Fuzzer**: auto-run `1,250 / 1,250` browser cases (`P1–P5` spotlight) | We stress-tested the core across over 6,000 randomized mutation trials in the browser and Node—every single invariant passed. |
| `cue11` | `1:45–1:54` | Closing card (`34/34` tests, 14 pairs, 0 LLMs, 0 deps) + highlighted `pauljones0.github.io/speccoven` | Green tests from five minutes ago shouldn't ship broken code today. Open the live lab—and break the auth guard yourself—at the link below. |

## Voiceover Muxing & Judge Verification Notes

- Generate a single track or per-cue clips matching `.speccoven/out/final-demo/narration-script-elevenlabs.txt`, then run:
  ```bash
  .speccoven/out/final-demo/mux_voiceover.sh .speccoven/out/final-demo/cues-story-paced/
  ```
- **Preloaded `STALE_EVIDENCE` `#proof=` permalink:** [Open Auth Guard `src/auth.js` diff](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT)
- Live `kiro-cli 3.8.1` terminal capture: [SPIKE_LOG.md](SPIKE_LOG.md#2026-12-03-live-kiro-cli-381-auth-guard-acceptance--warm-paper-editorial-redesign).
- Before uploading `.mp4`, visually inspect `.speccoven/out/final-demo/contact-sheet.png` and verify `1080p` readability and audio alignment with `.speccoven/out/final-demo/captions.srt`.
