---
inclusion: fileMatch
fileMatchPattern: "web/**"
---

# Web UI & CSP Rules

- **Strict CSP (`default-src 'self'`, `script-src 'self' blob:`, `worker-src 'self' blob:`, `style-src 'self'`, `img-src 'self' data:`):** Never add `style="..."` HTML attributes or mutate `element.style.*` in JS. Drive all visual states (verdict themes, diff tones, provenance nodes, progress bars) via CSS classes and `data-*` attributes defined in `web/styles.css`.
- **Safe DOM Construction:** Never assign untrusted JSON, filenames, diff lines, or error messages via `innerHTML`. Use `document.createElement`, `document.createElementNS`, and `textContent`.
- **Execution Boundary:** Never execute tests on user-uploaded receipts or manifests in the **Verifier** tab; only evaluate supplied JSON / SVG `<metadata>` artifacts. Keep virtual test execution strictly sandboxed inside the isolated ES-module Blob Worker in **Lab**.
- **Atomic State Updates & Error Recovery:** Parse dropped/uploaded/pasted artifacts completely into local variables before mutating app state; on parse failure, clear the stale slot and surface a clear status message. Cancel or supersede in-flight Web Workers cleanly across Reset and preset switches via an epoch guard.
