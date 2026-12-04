# SpecCoven

Deterministic completion verification for spec-driven coding workflows. Built for Kiroween 2026 with zero LLMs and zero runtime dependencies.

[![Deploy](https://github.com/pauljones0/speccoven/actions/workflows/pages.yml/badge.svg)](https://pauljones0.github.io/speccoven/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node >=22](https://img.shields.io/badge/Node-%3E%3D22-339933?logo=node.js&logoColor=white)](package.json)
[![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Runtime Deps: 0](https://img.shields.io/badge/runtime_deps-0-brightgreen)](package.json)

[**Open Browser Lab & Verifier**](https://pauljones0.github.io/speccoven/) · [**Open Preloaded `STALE_EVIDENCE` `#proof=` Link**](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) · [Quick Try-It](#quick-try-it) · [Architecture](#architecture) · [EARS Spec](.kiro/specs/speccoven-core/requirements.md) · [SPIKE_LOG](SPIKE_LOG.md)

When an agent passes tests, modifies a source file afterward, and then marks `- [x]` complete in `tasks.md`, the test log is real but applies to stale bytes. SpecCoven binds passing check runs to Git commits and SHA-256 working-tree file hashes across a shared pure TypeScript core (`verifyEvidence` and `seal.ts`), blocking stale task completion and task handoffs before `[x]` is written.

<p align="center">
  <a href="https://pauljones0.github.io/speccoven/">
    <img src="docs/images/chimera-lab.png" alt="SpecCoven Specimen Lab detecting STALE_EVIDENCE on src/auth.js and blocking Kiro PreToolUse at exit 2">
  </a>
</p>

<details>
<summary>Inspect Tab 2 screenshot: Forensic Verifier (5 CLI fixtures, 14 dogfood pairs, SVG seals)</summary>

![SpecCoven Forensic Verifier displaying STALE_EVIDENCE, Provenance timeline, and export controls](docs/images/forensic-verifier.png)

</details>

---

## Measured Verification Metrics

| Area | Result | Reference |
| --- | --- | --- |
| Test suite | **34 / 34 passing** (29 CLI, `--pretty`, Kiro hook, hardened shell/staged-worktree/direct-write guard, MCP, SVG seal, symlink tests + 5 EARS properties) | [`test/cli.test.mjs`](test/cli.test.mjs), [`properties.test.mjs`](.kiro/specs/speccoven-core/properties.test.mjs) |
| Property fuzzing | **5,000** Node `fast-check` trials (`P1`–`P5`) + **1,250–5,000** browser runs (<200 ms for 1,250 cases) | [`properties.test.mjs`](.kiro/specs/speccoven-core/properties.test.mjs), [`web/pbt.js`](web/pbt.js) |
| Core evaluation | **0.00985 ms** median / **0.40 ms** max core (`n=5,000`); **33.71 ms** CLI p50 | [`SPIKE_LOG.md`](SPIKE_LOG.md#verification-timing) |
| Dependencies | **0** runtime npm deps, **0** LLM calls, **0** external browser CDN calls | [`package.json`](package.json) |
| Kiro artifacts | **8** EARS reqs, **2** steering files, **2** hooks, **7** MCP tools + **2** resources, **14** dogfood pairs | [`.kiro/`](.kiro/) |
| Portable proofs | **5** CLI fixtures, self-verifying archival `.svg` notary seals, deflate-raw `#proof=` URLs | [`src/core/seal.ts`](src/core/seal.ts) |

---

## Architecture

```mermaid
flowchart LR
  CLI["Git & CLI Adapter<br/>(8 cmds · ls-files -v · cat-file)"]
  KIRO["Kiro Hooks + MCP<br/>(PreToolUse file/bash + 7-tool stdio)"]
  LAB["Browser Specimen Lab<br/>(ES-Module Web Worker · Web Crypto)"]
  SEAL["Notary Seals & Fuzzer<br/>(.svg metadata · #proof= · P1-P5)"]
  CORE["verifyEvidence() &amp; seal.ts<br/>Pure TypeScript Core (0 LLMs · 0 deps)"]
  OUT["Verdicts · SHA-256 Diff · exit 2 Gate · Handoff"]

  CLI --> CORE
  KIRO --> CORE
  LAB --> CORE
  SEAL --> CORE
  CORE --> OUT
```

**Trust boundary:** In **Verifier**, the browser recomputes freshness and scope strictly from the supplied JSON pairs, `.svg` seal metadata, or `#proof=` URL without running tests or reading any local directory. In **Lab**, editable specimen files (`src/auth.js`, `src/pricing.js`, `src/greet.js`) execute inside an isolated ES-module Web Worker under strict CSP (`script-src 'self' blob:; worker-src 'self' blob:; style-src 'self'; img-src 'self' data:`), with simulated Kiro MCP JSON-RPC envelopes shown alongside. SpecCoven v1 binds evidence with deterministic SHA-256 content hashes and enforces AI tool boundaries (`str_replace`, `fs_write`, `edit_file`, `write_file`, `execute_bash`/`bash`/`shell`) rather than claiming asymmetric CI signatures or OS-kernel sandboxing.

---

## Quick Try-It

**In your browser (zero install):** Open [pauljones0.github.io/speccoven](https://pauljones0.github.io/speccoven/), which starts on **Auth Guard (`src/auth.js`)**. Click **Flip `&& -> ||`** and **Try `[x]`** (or click **Replay demo**) to watch `STALE_EVIDENCE` appear, `PreToolUse` return `exit 2`, and a forced Worker rerun expose the viewer authorization bypass. You can also jump directly to the [preloaded `#proof=` Auth Guard diff](https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT) inside **Verifier**.

**From the command line (Node >= 22):**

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

## CLI Commands and Verdicts

SpecCoven runs inside any Git repository with Node.js >= 22 and Git (`speccoven replay` works anywhere offline, including across symlinked directories):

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

| Verdict | `verify` exit | Condition |
| --- | :---: | --- |
| `VALID` | `0` | All required checks are current (`after === before`), HEAD and watched SHA-256 digests match, scope is clean. |
| `VERIFICATION_ONLY_PASS` | `0` | Current passing check(s) on a `verification` task with zero changes (`changed_paths: []`). |
| `STALE_EVIDENCE` | `1` | HEAD or watched file bytes changed after the latest passing run. |
| `MISSING_EVIDENCE` | `1` | Missing check run, latest run failed/timed out, or watched files changed mid-run (`UNSTABLE`). |
| `UNSCOPED_EDIT` | `1` | Committed, staged, unstaged, or untracked file falls outside `declared_scope` and `approved_scope_amendments`. |
| `INVALID_INPUT` | `2` | Malformed artifact, duplicate paths/checkboxes, masked Git index flag (`assume-unchanged` / `skip-worktree`), or symlinked file. |

Scope checks cover committed, staged, unstaged, and nonignored untracked files relative to `git_base_commit`, stripping only recognized `- [ ] N. T-XX` markers across blobs (`git cat-file`) so toggling `[x]` never stales a run while substantive edits to spec prose are caught. Whether passing tests actually cover the acceptance criteria remains for the human or reviewing agent to judge.

---

## Kiro Integration

Open a built checkout (`npm test`) inside Kiro CLI V3 or Kiro IDE:

- **Fail-closed `PreToolUse` gate ([`.kiro/hooks/speccoven.json`](.kiro/hooks/speccoven.json), [`bin/kiro-hook.js`](bin/kiro-hook.js)):** Evaluates `[x]` transitions on `.kiro/specs/*/tasks.md` for both CLI (`str_replace`, `fs_write` including `command: "str_replace"`, `fs_append`) and IDE (`edit_file`, `write_file`) tools in-process, rejects direct writes targeting `.speccoven/out/`, `task-policy.json`, or `.kiro/hooks/`, enforces staged-vs-worktree byte consistency on in-scope files, and blocks obfuscated shell commands (`execute_bash`, `bash`, `shell`) on managed targets or parent directories (`exit 2`, including through symlinked or nested `.kiro/` working directories). Verified live on `kiro-cli 3.8.1` (`SPIKE_LOG.md`). Exits `2` if `dist/` is missing.
- **`PostFileSave` report and steering:** Writes save diagnostics to `.speccoven/out/last-save-report.json` paired with [`epistemic-rules.md`](.kiro/steering/epistemic-rules.md) (`always`) and [`security-and-csp.md`](.kiro/steering/security-and-csp.md) (`fileMatch: "web/**"`).
- **Zero-dep stdio MCP server ([`.kiro/settings/mcp.json`](.kiro/settings/mcp.json), [`src/mcp.ts`](src/mcp.ts)):** Provides 7 tools (`speccoven_list_tasks`, `speccoven_verify`, `speccoven_snapshot`, `speccoven_amend`, `speccoven_handoff`, `speccoven_replay`, `speccoven_last_save_report`) and 2 resources (`speccoven://tasks`, `speccoven://last-save-report`).
- **Property tests and self-proofs:** Run `npm run test:properties` (`5,000` `fast-check` runs). Fourteen archived self-verification pairs across Phases 2–5 live under [`.kiro/specs/speccoven-core/evidence/`](.kiro/specs/speccoven-core/evidence/) and load inside **Verifier -> Dogfood**.

---

## Engineering Notes

1. **Suppressed `PostFileSave` output in headless Kiro:** Live runs on `kiro-cli 3.7.1` swallowed `PostFileSave` stdout even on non-zero exit codes (`SPIKE_LOG.md`). Writing `.speccoven/out/last-save-report.json` and exposing it over steering + MCP turned silent hook runs into inspectable state.
2. **Closing shell and Git index bypasses:** `git status` alone ignores `--assume-unchanged` and `--skip-worktree`, and file-edit hooks miss `sed` in bash. Checking `git ls-files -v -z` (`flag !== 'H'`) and inspecting shell tool calls in `PreToolUse` closed both routes.
3. **Browser property speed and `CompressionStream` backpressure:** Hashing inside each loop iteration exceeded `200 ms` across 1,250 cases, and writing synchronously into `CompressionStream('deflate-raw')` before reading deadlocked WebKit/Chromium streams. Pre-hashing a mutation corpus and piping via `new Response(new Blob([bytes]).stream().pipeThrough(...))` kept browser suite runs well under budget.

---

## Next Steps and Local Static Build

- Next milestones: Sigstore / GitHub OIDC CI attestations on exported `.svg` seals and `CODEOWNERS`-protected test paths.
- Build the browser app locally with `npm run build:web` (`npm run fixtures` regenerates the five fixture pairs into `web/fixtures/`), then serve `.speccoven/out/site`.

Built for **Kiroween 2026** (Frankenstein category). Released under the [MIT License](LICENSE).
