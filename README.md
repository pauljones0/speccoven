# SpecCoven

**Tests passed. Agent edited 1 line. Checked `[x]` anyway. SpecCoven stops it cold.**

[![Deploy](https://github.com/pauljones0/speccoven/actions/workflows/pages.yml/badge.svg)](https://pauljones0.github.io/speccoven/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node >=22](https://img.shields.io/badge/Node-%3E%3D22-339933?logo=node.js&logoColor=white)](package.json)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Runtime Deps: 0](https://img.shields.io/badge/runtime_deps-0-brightgreen)](package.json)
[![LLM Tokens: 0](https://img.shields.io/badge/LLM_tokens-0-blueviolet)](SPIKE_LOG.md)
[![MCP: 7 tools · 2 resources](https://img.shields.io/badge/MCP-7_tools_%2B_2_resources-orange)](.kiro/settings/mcp.json)

[**Try Live in Browser →**](https://pauljones0.github.io/speccoven/) · [**1-Click Caught-Red-Handed Proof →**](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) · [30-Second Try-It](#30-second-try-it) · [Chimera Architecture](#architecture) · [Kiro EARS Spec](.kiro/specs/speccoven-core/requirements.md) · [SPIKE_LOG](SPIKE_LOG.md)

An AI coding agent can run tests, tweak one line of auth or pricing code afterward, and check off `[x]` using a passing run from the *old* bytes. **SpecCoven** is a **Frankenstein verification chimera** built for Kiroween 2026 that stitches four deterministic limbs onto one zero-LLM TypeScript evaluator (`verifyEvidence` + `seal.ts`) so stale passes, shell bypasses, and out-of-scope edits fail closed before completion or handoff.

<p align="center">
  <a href="https://pauljones0.github.io/speccoven/">
    <img src="docs/images/chimera-lab.png" alt="SpecCoven Live Specimen Lab catching STALE_EVIDENCE on a 1-line RBAC edit in src/auth.js and blocking Kiro PreToolUse at exit 2">
  </a>
</p>

<details>
<summary>Inspect Tab 2 screenshot: Forensic Verifier (5 CLI fixtures, 14 dogfood pairs, SVG seals, SHA-256 DNA strips)</summary>

![SpecCoven Forensic Verifier showing STALE_EVIDENCE, Provenance Timeline, and Download Seal / #proof controls](docs/images/forensic-verifier.png)

</details>

---

## Verified Metrics

| Metric | Measured Result | Source |
| --- | --- | --- |
| **Test suite** | **29 / 29 passing** (`24` CLI / Hook / Shell / Pretty / MCP / Seal / Symlink tests + `5` EARS properties) | [`test/cli.test.mjs`](test/cli.test.mjs), [`properties.test.mjs`](.kiro/specs/speccoven-core/properties.test.mjs) |
| **Property-based fuzzing** | **5,000** Node `fast-check` runs (`P1`–`P5`) + **1,250–5,000** browser runs (**96.20 ms** eval / **112.40 ms** wall for 1,250 cases) | [`properties.test.mjs`](.kiro/specs/speccoven-core/properties.test.mjs), [`web/pbt.js`](web/pbt.js) |
| **Evaluator latency** | **0.00985 ms** median / **0.40 ms** max core (`n=5,000`); **33.71 ms** CLI p50 | [`SPIKE_LOG.md`](SPIKE_LOG.md#verification-timing) |
| **Footprint** | **0** runtime npm deps, **0** LLM tokens, **0** verifier network calls | [`package.json`](package.json) |
| **Kiro surface** | **8** EARS reqs, **2** steering files, **2** hooks (file + shell bypass guard), **7** MCP tools + **2** resources, **14** dogfood pairs | [`.kiro/`](.kiro/) |
| **Portable proof** | **5** CLI fixtures + self-verifying obsidian `.svg` seals (with DNA digest bars, SHA-256 content proof) + deflate-raw `#proof=` URLs (`~952 B–1.06 KB`) | [`src/core/seal.ts`](src/core/seal.ts) |

---

## Architecture

```mermaid
flowchart LR
  L1["Limb 1: Git Plumbing CLI<br/>(8 cmds · ls-files -v · cat-file)"]
  L2["Limb 2: Kiro Hooks + MCP<br/>(PreToolUse file/bash + 7-tool stdio)"]
  L3["Limb 3: Web Worker Lab<br/>(Auth Guard / Pricing / Web Crypto)"]
  L4["Limb 4: Forensic Seals & Fuzzer<br/>(.svg metadata · #proof · P1-P5)"]
  CORE["verifyEvidence() &amp; seal.ts<br/>Pure TypeScript Core (0 LLM · 0 deps)"]
  OUT["5 Verdicts · SHA-256 Diff · Gate exit 2 · Handoff"]

  L1 -->|"bundle + manifest JSON / .svg"| CORE
  L2 -->|"in-process gate + NDJSON stdio"| CORE
  L3 -->|"Web Crypto SHA-256 + Worker"| CORE
  L4 -->|"1,250-5,000 seeded EARS cases"| CORE
  CORE --> OUT
```

**Honest trust boundary:** In **02 · Forensic Verifier**, the browser strictly recomputes freshness and scope from the supplied JSON / `.svg` seal / `#proof=` inputs without executing tests or reading any local repository. In **01 · Live Specimen Lab**, virtual test suites (`src/auth.js`, `src/pricing.js`, `src/greet.js`) run inside an isolated ES-module Web Worker under strict CSP (`script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'; img-src 'self' data:`), with a live inline self-verifying SVG seal preview, one-click `Copy Receipt Card`, and a **Simulated Kiro MCP Wiretap Preview** showing valid JSON-RPC 2.0 envelopes. SpecCoven v1 binds evidence via deterministic **SHA-256 content hashes** (not asymmetric cryptographic signatures—Sigstore/OIDC signing is scoped in `What's Next`) and enforces agent tool boundaries (`str_replace`, `fs_write`, `edit_file`, `execute_bash`/`bash`/`shell`) rather than claiming kernel-level OS sandboxing.

---

## 30-Second Try-It

**Option A — Zero install in your browser:** Open [**pauljones0.github.io/speccoven**](https://pauljones0.github.io/speccoven/) and click **`▶ Watch AI Cheat`** on **Auth Guard (`src/auth.js`)**: watch a 1-line `&&` → `||` edit trigger `STALE_EVIDENCE`, slam Kiro's `PreToolUse` gate at `exit 2`, fail a forced Web Worker rerun (`ERR: SECURITY: viewer granted billing delete`), and mint a live obsidian SVG seal with BEFORE/AFTER DNA bars. Or open the pre-loaded [**1-click `STALE_EVIDENCE` `#proof=` snapshot**](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) directly in **Forensic Verifier** with zero clicks.

**Option B — Replay a shipped CLI fixture offline in Node (>= 22):**

```sh
npm ci && npm test
node bin/speccoven.js replay \
  --bundle web/fixtures/stale/evidence-bundle.json \
  --manifest web/fixtures/stale/current-state-manifest.json \
  --pretty
```

```text
╭────────────────────────────────────────────────────────────────╮
│ SPECCOVEN · STALE_EVIDENCE                              EXIT 1 │
├────────────────────────────────────────────────────────────────┤
│ Task:   T-01 · code · [x] checked                              │
│ Check:  test -> STALE (npm test)                               │
│ Drift:  src/greet.js                                           │
│         before af4e7da54efc  ->  after 2a9deac6106d            │
│ Gate:   Kiro PreToolUse blocks [x] (exit 2) until rerun        │
╰────────────────────────────────────────────────────────────────╯
```

---

## Use the CLI & Self-Verifying Seals

Run SpecCoven inside a Git repository with Node.js >= 22 and Git (or run `speccoven replay` anywhere offline, even across symlinked directories):

```sh
speccoven init --spec my-feature --cmd "npm test" --scope "src/,test/,package.json"
speccoven run --task T-01 --cmd "npm test"
speccoven verify --task T-01 [--pretty]
speccoven amend --task T-01 --path "notes.txt" --by "Owner" --reason "Include design notes"
speccoven snapshot --task T-01
speccoven seal --task T-01
speccoven handoff --from T-01 --to T-02
speccoven replay --seal .speccoven/out/T-01/forensic-seal.svg [--pretty]
```

| Verdict | CLI `verify` Exit | Condition |
| --- | :---: | --- |
| `VALID` | `0` | All required checks are fresh (`after === before`), HEAD & watched SHA-256 match, scope clean. |
| `VERIFICATION_ONLY_PASS` | `0` | Fresh passing check(s) on a `verification` task with zero task edits (`changed_paths: []`). |
| `STALE_EVIDENCE` | `1` | HEAD or watched file bytes drifted after the latest passing run. |
| `MISSING_EVIDENCE` | `1` | No check run exists, latest run exited nonzero/timed out, or watched files changed mid-run (`UNSTABLE`). |
| `UNSCOPED_EDIT` | `1` | Committed, staged, unstaged, or untracked edit falls outside `declared_scope` and `approved_scope_amendments`. |
| `INVALID_INPUT` | `2` | Malformed artifact, duplicate paths/checkboxes, hidden Git index flags (`assume-unchanged`/`skip-worktree`), or symlinked file. |

Scope auditing covers committed, staged, unstaged, and nonignored untracked changes relative to `git_base_commit`, stripping only recognized `- [ ] N. T-XX` markers across blobs (`git cat-file`) so toggling `[x]` never stales a run while editing spec text is caught. **Evidenced bytes match a passing check**; judging semantic requirement satisfaction remains the reviewer's job.

---

## Kiro Hooks, Steering & MCP Server

Open this built checkout (`npm test`) in Kiro CLI V3 or Kiro IDE:

- **Fail-closed `PreToolUse` gate ([`.kiro/hooks/speccoven.json`](.kiro/hooks/speccoven.json), [`bin/kiro-hook.js`](bin/kiro-hook.js)):** Verifies `[x]` transitions on `.kiro/specs/*/tasks.md` across CLI (`str_replace`, `fs_write`, `fs_append`) and IDE (`edit_file`, `write_file`) tools **in-process**, rejects direct tool writes (`fs_write`/`write_file`/`str_replace`/`edit_file`/`fs_append`) targeting `.speccoven/out/` receipts, `task-policy.json`, or `.kiro/hooks/`, and blocks shell tampering (`execute_bash`, `bash`, `shell`) such as `sed -i`, `1>`/`>>` redirection, or `git checkout`/`restore` against managed task lists or receipts (also canonicalizing symlinked `cwd` paths). Verified live on `kiro-cli 3.8.1` (`SPIKE_LOG.md`). Exits `2` if `dist/` is missing.
- **`PostFileSave` drift report & Steering:** Writes `.speccoven/out/last-save-report.json` with drift/scope findings paired with [`epistemic-rules.md`](.kiro/steering/epistemic-rules.md) (`always`) and [`security-and-csp.md`](.kiro/steering/security-and-csp.md) (`fileMatch: "web/**"`).
- **Zero-dep NDJSON stdio MCP server ([`.kiro/settings/mcp.json`](.kiro/settings/mcp.json), [`src/mcp.ts`](src/mcp.ts)):** Exposes 7 tools (`speccoven_list_tasks`, `speccoven_verify`, `speccoven_snapshot`, `speccoven_amend`, `speccoven_handoff`, `speccoven_replay` [JSON pair or `.svg` seal], `speccoven_last_save_report`) and 2 MCP resources (`speccoven://tasks`, `speccoven://last-save-report`).
- **Dogfood & Properties:** Run `npm run test:properties` for the 5 `fast-check` properties (`5,000` cases). Browse all 14 archived self-verification pairs across Phases 2, 3, 4, and 5 in [`.kiro/specs/speccoven-core/evidence/`](.kiro/specs/speccoven-core/evidence/) or load them in the live **Forensic Verifier → Dogfood** tab.

---

## Challenges & Learnings

1. **Headless Kiro swallowed `PostFileSave` stdout:** Two live Kiro CLI 3.7.1 runs dropped save-hook output entirely (`SPIKE_LOG.md`). Writing diagnostics to `.speccoven/out/last-save-report.json` + exposing them via steering and MCP turned hidden state into inspectable tool output.
2. **Closing shell bypasses & stealth Git flags:** `git status` alone ignores `--assume-unchanged` / `--skip-worktree`, and editing hooks don't cover bash `sed`. Checking `git ls-files -v -z` (`flag !== 'H'`) and adding shell matchers to `PreToolUse` closed both avenues fail-closed.
3. **Sub-200ms browser PBT + TransformStream deadlock:** Per-trial Web Crypto hashing stalled 1,250 trials, and piping `CompressionStream('deflate-raw')` synchronously deadlocked backpressure. Pre-hashing a mutation corpus and using `new Response(new Blob([bytes]).stream().pipeThrough(...))` resolved both cleanly (`96.20 ms` eval).

---

## What's Next & Static Build

- CI / OIDC-signed verification seals (Sigstore / GitHub Actions attestation) + `CODEOWNERS`-enforced test & policy review + npm package publication.
- Build the static site locally with `npm run build:web` (`npm run fixtures` regenerates all **five** example pairs into `web/fixtures/`), then serve `.speccoven/out/site`.

Built for the **Kiroween 2026 Frankenstein** category. Released under the [MIT License](LICENSE).
