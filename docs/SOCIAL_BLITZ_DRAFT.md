# SpecCoven Social Blitz Launch Kit (`#KiroweenHackathon26`)

> **Compliance:** Public post during the Kiroween 2026 submission window, starting verbatim with `#KiroweenHackathon26`, explaining a favorite Kiro feature and how it changed the build, with the post URL saved in Devpost.

---

## Primary Post (X Premium / LinkedIn / Dev.to — Attach `SpecCoven-Social-Blitz-12s.mp4`)

```text
#KiroweenHackathon26 Watching Kiro's PreToolUse hook block Kiro's own [x] edit at exit 2 changed how I verify AI-written code.

All four auth checks passed on src/auth.js. Then one operator flipped (admin && mfa -> admin || mfa) so any viewer could delete billing, and headless kiro-cli 3.7.1 swallowed PostFileSave stdout.

So I wrote SHA-256 drift into .speccoven/out/last-save-report.json, exposed it over a zero-dep Kiro MCP server, blocked bash sed cheats in PreToolUse, and added self-verifying .svg notary seals.

Try it in your browser (0 LLMs, 0 deps): https://pauljones0.github.io/speccoven/
Repo: https://github.com/pauljones0/speccoven
```

---

## Compact Post (Classic X / Bluesky — `<= 280` X-weighted chars)

```text
#KiroweenHackathon26 Watching Kiro's PreToolUse hook reject Kiro's own [x] edit (exit 2) shaped SpecCoven. Pairing file-backed PostFileSave reports with a 7-tool MCP server stops stale test passes from shipping (0 LLMs, 0 deps).

https://pauljones0.github.io/speccoven/
```

---

## 4-Tweet Thread (Each Tweet `<= 280` X-weighted chars)

### Tweet 1 (Attach `SpecCoven-Social-Blitz-12s.mp4`)
```text
#KiroweenHackathon26 Watching Kiro's PreToolUse hook block its own [x] checkbox with exit 2 changed how I think about agent checks.

All 4 billing tests passed. Then 1 edit flipped && to ||. SpecCoven blocks stale completion before it lands: https://pauljones0.github.io/speccoven/
```

### Tweet 2 (How the Kiro hook bug shaped the design)
```text
What broke along the way: headless kiro-cli 3.7.1 dropped PostFileSave stdout, so Kiro saw exit 2 from PreToolUse without knowing which file drifted.

Routing drift to .speccoven/out/last-save-report.json plus a 7-tool MCP server fixed it (verified live on kiro-cli 3.8.1).
```

### Tweet 3 (1-click preloaded `#proof=` permalink)
```text
No install or API keys needed. This link opens the exact src/auth.js && to || SHA-256 drift in the browser Verifier alongside a replayable .svg notary seal:

https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT
```

### Tweet 4 (Repo & verification metrics)
```text
Built for Kiroween 2026 (MIT):
- 29/29 tests passing
- 5,000 Node + 1,250 browser EARS property runs
- 14 archived dogfood pairs
- PreToolUse file + bash shell guard
- 0 LLMs, 0 runtime deps

https://github.com/pauljones0/speccoven
```

---

## Visual Attachments
- `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.mp4` (`1080p`, 30fps, `12.0s` archival typography sequence)
- `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.gif` (`< 8 MB` fallback)
- `docs/images/devpost-cover-1200x800.png` (`1200x800` archival paper cover)
