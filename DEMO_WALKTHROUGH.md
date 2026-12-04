# SpecCoven Two-Minute Demo Walkthrough (<3:00 Target)

Targeted at **Presentation (20%)** and **Best Demo ($1,000)** for Kiroween 2026 (`137.0s` / `2:17` master video).

## Shot-by-Shot Script & Timing (11 Synchronized Cues, `2:17` Master)

| Cue | Time | On-Screen Visual (1080p Local) | Spoken Narration |
| --- | --- | --- | --- |
| `cue01` | `0:00–0:05` | `src/auth.js`: green `PASS 4/4` before edit -> `&&` to `\|\|` flip -> checked `[x]` | The tests passed. Then one operator flipped, letting any viewer delete billing before the task was checked done. |
| `cue02` | `0:05–0:12` | Archival architecture overview card (4 surfaces -> one TypeScript core) | When code changes after tests run, green logs belong to the old bytes. SpecCoven shares one zero-LLM TypeScript evaluator across Git CLI, Kiro hooks, MCP, Web Workers, and SVG seals. |
| `cue03` | `0:12–0:19` | Tab 1 **Lab**: `Auth Guard` clean green baseline inside ES-module Web Worker | Here in the browser Lab, Auth Guard starts clean with all four billing RBAC assertions passing in an isolated Web Worker. |
| `cue04` | `0:19–0:34` | Tab 1 **Lab**: click **Flip && -> \|\|** -> `STALE_EVIDENCE`, two-line diff & Provenance | Flip ampersands to pipes in src/auth.js, and Web Crypto immediately flags STALE_EVIDENCE with the exact line diff and SHA-256 drift. |
| `cue05` | `0:34–0:44` | Local CLI terminal: `run` (`exit 0`) -> `sed` -> `speccoven verify --pretty` (`exit 1`) | The local CLI runs the exact same core. SpecCoven verify --pretty prints both changed hashes and exits one. |
| `cue06` | `0:44–1:04` | Live **Try `[x]`** & **Shell sed** gates (`exit 2`), then real `kiro-cli 3.8.1` `Replace in File` & bash hook refusals | If the agent tries to check off tasks.md or rewrite it with sed in bash, PreToolUse exits two and keeps the checkbox open, shown live in Kiro CLI 3.8.1. |
| `cue07` | `1:04–1:25` | Click **Run tests** -> Worker fails (`viewer granted billing delete`), handoff refused -> fix `\|\|` to `&&` -> `VALID` -> `[x]` + `T-02` handoff | Rerunning the Worker fails immediately because a viewer can delete billing. Handoff stays blocked until the auth guard is fixed, re-verified as VALID, and approved. |
| `cue08` | `1:25–1:47` | Kiro MCP JSON-RPC wire format (7 tools, 2 resources) -> Tab 2 **Verifier** (5 CLI fixtures + 14 dogfood receipts) | Inspect the JSON-RPC envelopes for Kiro MCP, then open the Verifier tab to replay five CLI fixtures and fourteen self-verification receipts from this build. |
| `cue09` | `1:47–1:56` | Warm archival paper `notary-seal.svg` (`src/auth.js` SHA-256, `<metadata id="speccoven-proof">`) + offline `speccoven replay --seal` | Every run exports a standalone SVG notary seal carrying its proof metadata, so the CLI or browser can re-verify it offline. |
| `cue10` | `1:56–2:07` | Tab 3 **Fuzzer**: click **Run suite** (1,250 browser cases + 5,000 Node `fast-check` runs + 34/34 unit tests) | The Fuzzer tab runs 1,250 randomized browser trials alongside five thousand Node fast-check runs and 34 passing unit tests. |
| `cue11` | `2:07–2:17` | Closing card (`34/34` tests, 14 dogfood receipts, 0 LLMs, 0 deps) + [pauljones0.github.io/speccoven/](https://pauljones0.github.io/speccoven/) | Green tests from five minutes ago should not ship broken code today. Open pauljones0.github.io/speccoven, or use the preloaded #proof link in the description. |

## Voiceover Muxing & Judge Verification Notes

- Generate a single track or per-cue clips (`cue01.mp3`..`cue11.mp3`) matching `.speccoven/out/final-demo/narration-script-elevenlabs.txt`, then run:
  ```bash
  .speccoven/out/final-demo/mux_voiceover.sh /path/to/cues-dir-or-file.mp3
  ```
- **Preloaded `STALE_EVIDENCE` `#proof=` permalink:** [Open Auth Guard `src/auth.js` diff](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT)
- Live `kiro-cli 3.8.1` terminal capture: [SPIKE_LOG.md](SPIKE_LOG.md#2026-12-03-live-kiro-cli-381-auth-guard-acceptance--warm-paper-editorial-redesign).
- Before uploading `.mp4`, visually inspect `.speccoven/out/final-demo/contact-sheet.png` and verify `1080p` readability and audio alignment with `.speccoven/out/final-demo/captions.srt`.
