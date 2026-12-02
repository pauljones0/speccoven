# Kiroween 2026 — Judge Q&A Battle Sheet

Sharp, honest 2-sentence answers to the 8 toughest questions a technical judge or Kiro team reviewer will ask. Never say "out of scope" — state exact trust boundaries (`DECISIONS.md`) and concrete Day-2 steps.

---

## 1. What if the AI agent weakens a test so it passes, or spoofs a local receipt? *(Achilles' Heel — Answer Non-Defensively)*

> SpecCoven proves **epistemic freshness and scope**—that exact watched bytes matched a passing check—not test assertion strength or adversarial OS isolation. Every `test/` edit and SHA-256 stays logged in `changed_paths` and run history for human/CI review, while v1 trades signing for zero-setup portability so Day-2 can add CI OIDC signatures (Sigstore/KMS) and `CODEOWNERS`-locked tests and policies.

---

## 2. Isn't this just `git diff` + `sha256sum` in a Halloween trench coat?

> `git diff` cannot distinguish toggling `[x]` in `tasks.md` from rewriting acceptance criteria, catch hidden `--assume-unchanged` / `--skip-worktree` Git index flags, or detect a test command mutating watched files mid-run. SpecCoven fuses `git ls-files -v`, blob-level checkbox masking (`git cat-file`), pre/post-check capture, fail-closed file & bash hooks, a 7-tool Kiro MCP server, self-verifying `.svg` seals, and browser replay onto one `0.01 ms` core.

---

## 3. Why wouldn't CI catch this after a PR is opened?

> CI runs **after** the agent marks `[x]`, ends its turn, or passes a flawed context handoff to downstream task `T-02`—letting subsequent agents compound stale assumptions. SpecCoven closes the loop synchronously at the moment the agent edits `tasks.md` inside Kiro (`PreToolUse`, `~34 ms` CLI / sub-ms in-process hook) before broken state ever enters a handoff or commit.

---

## 4. How is this different from standard `pre-commit` Git hooks?

> A `pre-commit` hook runs only when a developer invokes `git commit` and has zero awareness of task IDs, declared per-task file scopes, checkbox-only exceptions, or zero-edit `verification` tasks. SpecCoven gates Kiro's live edit and shell tools per task, distinguishes `[x]` toggles from spec tampering, and exports standalone bundles and `.svg` seals any reviewer can replay offline.

---

## 5. What happens if an agent uses `sed` in bash or edits outside Kiro?

> SpecCoven's `PreToolUse` hook now matches Kiro's shell tools (`execute_bash`, `bash`, `shell`) and blocks mutating commands targeting managed `tasks.md` or `.speccoven/out/` receipts with exit `2`. Even if someone edits externally in another editor, nothing slips silently: `speccoven verify`, `speccoven handoff`, and `speccoven replay` hash live working-tree bytes and reject drift or unscoped edits immediately.

---

## 6. How does this scale to large repositories or monorepos?

> SpecCoven never hashes an entire repository blindly—it inspects only `declared_scope` entries plus Git-reported `changed_paths` (`O(|scope| + |dirty|)`). For multi-million-file monorepos, Day-2 passes scope pathspecs into `git status` / `git ls-files -v` and integrates Watchman / Git `fsmonitor`.

---

## 7. Why does this genuinely belong in the **Frankenstein** category?

> We stitched four completely different runtimes and mechanisms onto a single zero-dependency TypeScript core (`verifyEvidence` + `seal.ts`): (1) Git index/blob plumbing in Node.js, (2) Kiro V3/IDE `PreToolUse`/`PostFileSave` hooks plus an NDJSON stdio MCP server, (3) an isolated browser ES-module Web Worker executing untrusted specimen code + Web Crypto SHA-256, and (4) self-verifying SVG Forensic Seals + a seeded in-browser EARS property fuzzer. All four share exact verdicts with zero LLM calls.

---

## 8. How do you take SpecCoven from hackathon project to production team workflow?

> Because the evaluator has zero runtime dependencies and runs identically in Node and browsers, production adoption requires three additive wrappers around what already exists: CI-signed verification attestations (Sigstore/OIDC), `CODEOWNERS` enforcement over `.kiro/specs/` and test suites, and requiring `speccoven replay --seal` as a pull-request status check.
