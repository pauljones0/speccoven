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

*(Length: 629 chars with URLs — fits comfortably inside LinkedIn/Dev.to/Bluesky/X Premium; trimmed 275-char classic X variant below if needed.)*

---

## Compact X Variant (<= 280 chars)

```text
#KiroweenHackathon26 Watching Kiro’s PreToolUse hook block Kiro’s own `[x]` edit (exit 2) changed how we built SpecCoven. Adding file-backed PostFileSave drift reports + a 7-tool stdio MCP server stopped stale AI tests cold. Try live: https://pauljones0.github.io/speccoven/
```

---

## Accompanying Visual Asset Plan (Created in Stage 4)
- Attach a **12-second crisp 1080p MP4 / GIF clip** of **SpecCoven Live Specimen Lab (`src/auth.js`)**:
  1. `0:00–0:03`: `canDeleteBilling` passes `4/4` RBAC assertions (`VALID`, emerald shield).
  2. `0:03–0:06`: Agent sneaks 1-line `&&` → `||` edit → instant `STALE_EVIDENCE` + red/green diff + shifted SHA-256 DNA strips.
  3. `0:06–0:09`: Kiro `[x]` Gate slams `BLOCKED · exit 2` (checkbox stays `[ ]`).
  4. `0:09–0:12`: Forced Worker rerun catches `ERR: SECURITY: viewer granted billing delete` (`exit 1` → `MISSING_EVIDENCE`).
