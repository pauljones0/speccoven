# SpecCoven Two-Minute Demo Walkthrough (<2:30 Target)

Targeted at **Presentation (20%)** and **Best Demo ($1,000)** for Kiroween 2026. Keep runtime strictly under Devpost's 3:00 cap (140.0s master).

## Shot-by-Shot Script & Timing (239 Spoken Words @ ~103 WPM, 140.0s Master)

| Time | On-Screen Visual (1080p Local) | Spoken Narration |
| --- | --- | --- |
| `0:00–0:05` | `src/auth.js`: green `PASS 4/4` before edit -> 1-line `&&` to `\|\|` flip -> checked `[x]` | The tests passed. Then one operator flipped before the task was checked done. |
| `0:05–0:19` | Archival architecture overview card + live Specimen Lab (`Auth Guard` baseline) | When code changes after a test run, the passing output belongs to the old bytes. SpecCoven ties Git SHA-256 digests, Kiro hooks and MCP, Web Workers, and portable SVG seals to one TypeScript evaluator. |
| `0:19–0:34` | Tab 1 **Lab** (`src/auth.js`): click **Flip && -> \|\|** -> `STALE_EVIDENCE`, two-line diff & Provenance | Here in the browser Lab, Auth Guard begins green inside an isolated Worker. Flip ampersands to pipes in src/auth.js, and Web Crypto immediately surfaces STALE_EVIDENCE with the exact two-line diff. |
| `0:34–0:44` | Local CLI terminal: `run` (`exit 0`) -> `sed` -> `speccoven verify --pretty` (`exit 1`) | The command-line tool runs the same verification code. Speccoven verify prints the changed SHA-256 hashes and exits one. |
| `0:44–1:04` | Live **Try `[x]`** & **Shell sed** gates (`exit 2`), then real `kiro-cli 3.8.1` `Replace in File` & bash hook refusals | If the agent tries to check off tasks.md or rewrite it with sed in bash, PreToolUse returns exit two and holds the checkbox open, shown here in live Kiro CLI 3.8.1. |
| `1:04–1:25` | Click **Run tests** -> Worker fails (`viewer granted billing delete`), handoff refused -> fix `\|\|` to `&&` -> `VALID` -> `[x]` + `T-02` handoff | Rerunning the tests fails immediately because a viewer account is permitted to delete billing. Handoff stays blocked until the check is fixed, re-verified as VALID, and approved. |
| `1:25–1:47` | Kiro MCP JSON-RPC wire format (7 tools, 2 resources) -> Tab 2 **Verifier** (5 CLI fixtures + 14 dogfood receipts) | You can inspect the JSON-RPC envelopes for Kiro MCP, then open the Verifier tab to check five shipped CLI fixtures and fourteen self-verification receipts recorded during the build. |
| `1:47–1:56` | Warm archival paper `notary-seal.svg` with `<metadata id="speccoven-proof">` + offline `speccoven replay --seal` | Every verification run exports a plain SVG notary seal containing its proof metadata, so the CLI or browser can re-verify it offline. |
| `1:56–2:07` | Tab 3 **Fuzzer**: click **Run suite** (1,250 browser cases + 5,000 Node `fast-check` runs + 29/29 unit tests) | To test edge cases directly, the Fuzzer tab runs 1,250 randomized browser trials alongside five thousand Node fast-check runs and 29 passing unit tests. |
| `2:07–2:20` | Closing card (`29/29` tests, 14 dogfood receipts, 0 LLMs, 0 deps) + [pauljones0.github.io/speccoven/](https://pauljones0.github.io/speccoven/) + `#proof=` permalink | Try the preloaded Auth Guard link at pauljones0.github.io/speccoven with no installation required. |

## Judge Reference Links & Pre-Export Notes

- **Preloaded `STALE_EVIDENCE` `#proof=` permalink:** [Open Auth Guard `src/auth.js` diff](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT)
- Live terminal hook evidence is preserved in [SPIKE_LOG.md](SPIKE_LOG.md#2026-12-03--live-kiro-cli-381-auth-guard-hook-acceptance--web-perf-polish).
- Before uploading `.mp4`, verify `1080p` readability across the `&&` / `||` diff, SHA-256 hex digest prefixes, and `BLOCKED · exit 2` stamps, and confirm audio alignment against `.speccoven/out/final-demo/captions.srt`.
