# Kiroween 2026 — Judge Q&A Reference

Concise, honest two-sentence answers to the eight toughest technical questions a judge or Kiro reviewer will ask, with exact trust boundaries (`DECISIONS.md`) and next milestones.

---

## 1. What if the AI agent weakens a test so it passes, or spoofs a local receipt?

> SpecCoven proves **epistemic freshness and scope**, showing that exact watched bytes matched a passing check rather than certifying assertion strength or enforcing kernel sandboxing. Every `test/` edit and SHA-256 stays logged in `changed_paths` and run history for human or CI review, while v1 trades signing for zero-setup portability so follow-on releases can add Sigstore OIDC signatures and `CODEOWNERS`-locked tests and policies.

---

## 2. Isn't this just `git diff` plus `sha256sum`?

> `git diff` cannot distinguish toggling `[x]` in `tasks.md` from rewriting acceptance criteria, detect hidden `--assume-unchanged` / `--skip-worktree` Git index flags, catch staged-vs-worktree index splits on scoped files, or spot tests that mutate watched files mid-run. SpecCoven fuses `git ls-files -v`, blob-level checkbox masking (`git cat-file`), pre/post-check capture, fail-closed file and bash hooks, a 7-tool Kiro MCP server, `--pretty` Unicode drift cards, self-verifying `.svg` notary seals, and browser replay onto one `0.01 ms` core.

---

## 3. Why wouldn't CI catch this after a PR is opened?

> CI runs only **after** an agent marks `[x]`, ends its turn, or passes a broken `T-01 -> T-02` handoff to downstream agents that compound stale assumptions. SpecCoven closes the loop synchronously at the moment the agent edits `tasks.md` inside Kiro (`PreToolUse`, `~34 ms` CLI or sub-ms in-process hook, verified live on `kiro-cli 3.8.1`) before stale state enters a handoff or commit.

---

## 4. How is this different from standard `pre-commit` Git hooks?

> A `pre-commit` hook runs only when someone runs `git commit` and has zero concept of task IDs, declared per-task file scopes, checkbox-only exceptions, or zero-edit `verification` tasks. SpecCoven gates Kiro's live edit and shell tools per task, distinguishes `[x]` toggles from spec edits, and exports standalone bundles and `.svg` seals any reviewer can replay offline.

---

## 5. What happens if an agent uses `sed` in bash, escapes filenames, or edits outside Kiro?

> SpecCoven's `PreToolUse` hook intercepts Kiro's shell tools (`execute_bash`, `bash`, `shell`) on a normalized command shadow string, blocking quote/backslash escapes, glob patterns, parent `.kiro`/`.speccoven` deletions, flagged `git checkout`/`node -e`, and writes inside control directories at exit `2`. Even if someone edits files in another editor, nothing slips past quietly: `speccoven verify`, `speccoven handoff`, and `speccoven replay` hash live working-tree and index bytes and fail on any drift or scope mismatch.

---

## 6. How does this scale to large repositories or monorepos?

> SpecCoven does not hash unrelated repository subtrees blindly: it tracks only `declared_scope` paths plus Git-reported `changed_paths` (`O(|scope| + |dirty|)`). For very large monorepos, scoping `git status` and `git ls-files -v` pathspecs and wiring Git `fsmonitor` or Watchman keeps collection proportional to task scope.

---

## 7. Why does this fit the Frankenstein category?

> SpecCoven stitches four disparate environments onto one zero-dependency TypeScript core (`verifyEvidence` + `seal.ts`): (1) Git index and object-blob plumbing in Node.js, (2) Kiro V3/IDE `PreToolUse` and `PostFileSave` hooks plus an NDJSON stdio MCP server, (3) an isolated ES-module Web Worker executing editable code with Web Crypto SHA-256, and (4) self-verifying archival `.svg` notary seals, `#proof=` links, 14 archived dogfood pairs, and `34/34` passing tests including a 5-property browser EARS fuzzer. All four surfaces share identical verdicts with zero LLM calls.

---

## 8. How do you take SpecCoven from hackathon build to production workflow?

> Because the evaluator has zero runtime dependencies and runs identically in Node and browsers, production rollout adds three thin wrappers around the current core: CI-signed verification attestations (Sigstore OIDC), `CODEOWNERS` locks on `.kiro/specs/` and test suites, and enforcing `speccoven replay --seal` as a pull-request status check.
