# SpecCoven two-minute demo

Record four short takes from the terminal, Kiro CLI, and the public Receipt Verifier. Use the same greeting fixture through the handoff and browser scenes. Keep the terminal large enough to read `src/greet.js` and the two SHA-256 values.

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:20 | Capture a passing `npm test` for T-01. In Kiro, change the fallback from `world` to `friend` and show the single-line diff. | “The test passed on this Git state. Then Kiro changed one line. If the old pass still counts, this task could be marked done using evidence for different bytes.” |
| 0:20–0:55 | Show Kiro reading the save report and attempting the T-01 checkbox edit. Hold on the block, `STALE_EVIDENCE`, and the unchanged checkbox. Show `handoff` failing, rerun the required check, then show the accepted checkbox and handoff to T-02. | “SpecCoven reports the original and current hashes for `src/greet.js`. Kiro blocks the checkbox, and the handoff refuses to issue a brief. A fresh pass binds the check to the edited state. Now Kiro can check it off and the handoff can proceed.” |
| 0:55–1:35 | On the public Chimera Lab, start in **01 · Live Specimen Lab**: click **Sneak 1-Line Edit**, show the Web Worker + Kiro gate block + SVG Provenance Graph + SHA-256 DNA diff highlights, then rerun the Worker check and inspect the minted pair in **02 · Forensic Verifier** alongside the 5 CLI fixtures and **Dogfood** receipts. | “Here is all four limbs of the Frankenstein chimera running locally in the browser with zero backend: edit the virtual repo, watch the isolated Web Worker and Web Crypto hashes catch drift, test Kiro's gate, and audit SpecCoven's own archived receipts with the exact same TypeScript core.” |
| 1:35–2:00 | Open **03 · Invariant Fuzzer** and run the 5 EARS properties live in <200 ms, then show the public MIT repository and committed `.kiro/` tree. | “Five EARS-linked properties run thousands of randomized cases in milliseconds right in the browser, backed by CLI property tests and real `.kiro/` dogfood evidence. Try the live Chimera Lab or replay any receipt with `speccoven replay`.” |

## Prepare the recording

From the SpecCoven repository root, clone the committed state of the preserved Kiro fixture into a new folder under the ignored output directory. The fixture checkout used for the Phase 2 evidence keeps its original files.

```sh
spec_root="$PWD"
npm run build
demo_dir=$(mktemp -d "$spec_root/.speccoven/out/phase4-demo.XXXXXX")
git clone --quiet --local --no-hardlinks \
  "$spec_root/.speccoven/out/phase2-live/final" "$demo_dir/greeting"
cp -a "$spec_root/dist" "$demo_dir/greeting/"
cd "$demo_dir/greeting"
speccoven() { node "$spec_root/bin/speccoven.js" "$@"; }
speccoven run --task T-01 --cmd 'npm test'
speccoven verify --task T-01
```

Open a second terminal in `"$demo_dir/greeting"` and run `kiro-cli chat` in the signed-in V3 environment. Use the built-in Edit tool for both edits.

1. Ask Kiro to replace only `world` with `friend` in `src/greet.js`, then read `.speccoven/out/last-save-report.json` and report the verdict and path.
2. Ask Kiro to check off T-01 in `.kiro/specs/demo/tasks.md` with its built-in Edit tool, then show whether the file changed. Keep the test rerun for the next take.
3. Show the rejected handoff, then run `speccoven run --task T-01 --cmd 'npm test'`. In Kiro, retry the checkbox edit and show the accepted change. Run `speccoven handoff --from T-01 --to T-02` again.
4. Run `speccoven snapshot --task T-01`. The browser inputs are the two files in `"$demo_dir/greeting/.speccoven/out/T-01/"`. If a retake needs the previously accepted T-08 pair, use the two files in `"$spec_root/.speccoven/out/phase3-qa/published-pair/"` and identify them on screen as the SpecCoven repository's T-08 capture. [Public Receipt Verifier](https://pauljones0.github.io/speccoven/)
5. From the SpecCoven repository root, use `npm run test:properties` for the property-test take. Use the [recorded Phase 2 Kiro transcript](SPIKE_LOG.md#live-kiro-acceptance) with an on-screen “recorded Kiro run” caption if a fresh Kiro session cannot be recorded.

The local rehearsal on November 30 used the compiled CLI and supplied hook events directly to the hook. The recorded Phase 2 transcript is the evidence for the live Kiro tool calls. [Kiro acceptance and test results](SPIKE_LOG.md#2026-11-28--phase-2-kiro-integration)

## Review the cut

- Keep the video under three minutes. Check that the blocked edit, both hashes, accepted handoff, and browser verdict are legible at playback size.
- Show the browser's receipt and manifest labels and hold on the provenance panel. The local test command and the browser comparison should each be visible in the take where they occur.
- Review the final file for private tabs, terminal history, account details, and unrelated files. Use original narration and footage of the project. [Official video requirements](https://kiroween.devpost.com/rules)
