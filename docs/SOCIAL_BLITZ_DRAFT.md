# SpecCoven — Social Blitz Draft (`#KiroweenHackathon26`)

> **Compliance check (Kiroween 2026 Social Blitz):** Must be posted publicly during the submission period, **start verbatim with `#KiroweenHackathon26`**, describe a favorite Kiro feature and how it changed the build, and include the public post URL in the Devpost entry.

---

## Primary Post (X / Twitter / LinkedIn)

```text
#KiroweenHackathon26 Watching Kiro’s PreToolUse hook block Kiro’s own `str_replace` `[x]` edit with exit 2 changed how we built SpecCoven.

During Phase 2 testing, headless Kiro CLI 3.7.1 swallowed our `PostFileSave` stdout. So we routed stale SHA-256 diagnostics into `.speccoven/out/last-save-report.json`, added `.kiro/steering/` rules to inspect it, extended `PreToolUse` to block shell `sed` bypasses, and wired a zero-dep Kiro MCP server (7 tools + 2 resources) sharing one TypeScript core across CLI, Kiro, Web Workers, self-verifying SVG seals, and a 5,000-case EARS fuzzer.

Live Chimera Lab (no backend): https://pauljones0.github.io/speccoven/
MIT Repo: https://github.com/pauljones0/speccoven
```

*(Length: `704` raw chars / `672` X-weighted chars — fits LinkedIn / Dev.to / X Premium; for classic X `<= 280` or Bluesky `<= 300`, use the `274`-char compact variant below.)*

### Optional Thread Reply (1-Click `#proof=` Link)

```text
Inspect the caught `&&` -> `||` Auth Guard `STALE_EVIDENCE` diff directly in your browser (zero backend): https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT
```

---

## Compact Variant (`<= 280` X / `<= 300` Bluesky — verified `274` raw chars / `258` X-weighted)

```text
#KiroweenHackathon26 Watching Kiro’s PreToolUse hook block Kiro’s own `[x]` edit (exit 2) changed how we built SpecCoven. Adding file-backed PostFileSave drift reports + a 7-tool stdio MCP server stopped stale AI tests cold. Try live: https://pauljones0.github.io/speccoven/
```

---

## Accompanying Visual Asset Ready in `.speccoven/out/final-demo/`
- Attach `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.mp4` (`1080p` 30fps, `12.0s`) or `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.gif` (`960×540` 12fps, `< 8 MB`) showing the **SpecCoven Live Specimen Lab (`src/auth.js`)**:
  1. `0:00–0:03`: `canDeleteBilling` passes `4/4` RBAC assertions (`VALID`, emerald shield).
  2. `0:03–0:06`: Agent sneaks 1-line `&&` → `||` edit → instant `STALE_EVIDENCE` + red/green diff + shifted SHA-256 DNA strips.
  3. `0:06–0:09`: Kiro `[x]` Gate & Shell Guard slam `BLOCKED · exit 2` (checkbox stays `[ ]`).
  4. `0:09–0:12`: Forced Worker rerun catches `ERR: SECURITY: viewer granted billing delete` + self-verifying `.svg` seal.
