---
inclusion: fileMatch
fileMatchPattern: "web/**"
---

# Web Chimera Lab & CSP Rules

- **Strict CSP (`style-src 'self'`, `script-src 'self' blob:`):** Never add `style="..."` HTML attributes or mutate `element.style.*` in JS. Drive all visual states (hash DNA colors, verdict themes, limb telemetry, progress bars) via CSS classes and `data-*` attributes defined in `web/styles.css`.
- **Safe DOM Construction:** Never assign untrusted JSON, filenames, diff lines, or error messages via `innerHTML`. Use `document.createElement`, `document.createElementNS`, and `textContent`.
- **Execution Boundary:** Never execute tests on user-uploaded receipts or manifests in the **Forensic Verifier** tab; only evaluate supplied JSON / SVG `<metadata>` artifacts. Keep virtual test execution strictly sandboxed inside the isolated ES-module Blob Worker in **Live Specimen Lab**.
- **Atomic State Updates & Error Recovery:** Parse dropped/uploaded/pasted artifacts completely into local variables before mutating app state; on parse failure, clear the stale slot and surface a clear status message. Cancel or supersede in-flight Web Workers cleanly across Reset and preset switches via an epoch guard.
