# SpecCoven — Final Kiroween 2026 Submission Pack

> **Deadline:** Friday, Dec 4, 2026 at 4:00 PM CST (`22:00 UTC`)
> **Primary Track:** Frankenstein (`$5,000`) · **Target Bonuses:** Best Demo (`$1,000`), Bonus Blog (`2,000 credits`), Social Blitz (`3 mo Kiro Pro+`)
> **Explicit No-Go:** Best Kiro Crew App (`No-Go` logged in [SUBMISSION_CHECKLIST.md](../SUBMISSION_CHECKLIST.md) so focus stays 100% on Frankenstein + Best Demo).

---

## 1. Verified URLs & Quick Links (Zero Account Barriers)

| Resource | URL |
| --- | --- |
| **Live Working App (GitHub Pages)** | `https://pauljones0.github.io/speccoven/` |
| **1-Click Stale Auth `#proof=` Judge Link** | `https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT` |
| **Public GitHub Repo (MIT)** | `https://github.com/pauljones0/speccoven` |
| **Kiro EARS Spec Root** | `https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/requirements.md` |

---

## 2. Visual & Video Assets Ready on Disk

| Asset | Purpose | Path |
| --- | --- | --- |
| **Devpost Cover (`1200×800`)** | Primary Devpost thumbnail / OpenGraph (`og-cover.png`) | `docs/images/devpost-cover-1200x800.png` |
| **YouTube Thumbnail (`1280×720`)** | Custom 16:9 YouTube thumbnail | `docs/images/youtube-thumbnail-1280x720.png` |
| **Chimera Lab Screenshot** | Devpost gallery slide | `docs/images/chimera-lab.png` |
| **Forensic Verifier Screenshot** | Devpost gallery slide | `docs/images/forensic-verifier.png` |
| **1080p Demo Video Master (`2:20`)** | Full 30fps animated YouTube demo master | `.speccoven/out/final-demo/SpecCoven-Kiroween-Demo-1080p-master.mp4` |
| **12s Social Blitz Clip (`MP4`)** | X / LinkedIn video upload | `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.mp4` |
| **12s Social Blitz Clip (`GIF`, `<8 MB`)** | Devpost / GitHub / Bluesky inline GIF | `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.gif` |
| **YouTube Closed Captions** | Upload `.srt` directly to YouTube Studio | `.speccoven/out/final-demo/captions.srt` |
| **Voiceover Narration + 1-Command Muxer** | ElevenLabs voice IDs (`VcxG3gS9LOeusVhjV6fs` / `hpp4J3VqNfWAUOO0d1Us`) + FFmpeg `-14 LUFS` muxer | `.speccoven/out/final-demo/narration-script-elevenlabs.txt` + `.speccoven/out/final-demo/mux_voiceover.sh` |

---

## 3. Exact Copy-Paste Workflow for Paul (~15 min total)

1. **Voiceover & Mux (optional if recording human narration, recommended for Best Demo):**
   - Generate voiceover in ElevenLabs from `.speccoven/out/final-demo/narration-script-elevenlabs.txt` (or record your own 2:20 audio) and run:
     ```bash
     .speccoven/out/final-demo/mux_voiceover.sh /path/to/voiceover.mp3
     ```
2. **YouTube Upload:**
   - Upload `SpecCoven-Kiroween-Demo-1080p-VOICED.mp4` (or `...-master.mp4`), set visibility **Public**, attach `docs/images/youtube-thumbnail-1280x720.png` + `.speccoven/out/final-demo/captions.srt`, and paste title, chapters, links, and tags from `docs/YOUTUBE_PACKAGING.md`.
3. **Bonus Blog Post (2,000 AWS credits):**
   - Publish `docs/BONUS_BLOG_DRAFT.md` on AWS Builder Center (ensure "Kiroween 2026" is explicitly mentioned and `https://pauljones0.github.io/speccoven/` + GitHub link are live), and attach `docs/images/devpost-cover-1200x800.png` as cover.
4. **Social Blitz Post (3 months Kiro Pro+):**
   - Copy the primary post (`636` chars — X Premium / LinkedIn / Dev.to) or the `277`-char compact variant (`261` X-weighted, `<= 280` classic X / `<= 300` Bluesky) or the 4-tweet thread from `docs/SOCIAL_BLITZ_DRAFT.md` (must begin **verbatim** with `#KiroweenHackathon26`), attach `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.mp4` or `.gif`, post publicly, and save the URL.
5. **Devpost Entry (submit at least 2h before 4:00 PM CST Friday Dec 4):**
   - Copy every section cleanly from `DEVPOST_DRAFT.md`.
   - Upload `docs/images/devpost-cover-1200x800.png`, `docs/images/chimera-lab.png`, and `docs/images/forensic-verifier.png`.
   - Fill in YouTube URL, live `https://pauljones0.github.io/speccoven/` URL, GitHub MIT URL, Blog URL, and Social Blitz post URL; check *Frankenstein*, *Best Demo*, and applicable bonuses; submit and test all links in Incognito!
6. **Redeem Kiro Credits:**
   - Redeem approved credits before the Dec 4 deadline per [SUBMISSION_CHECKLIST.md](../SUBMISSION_CHECKLIST.md).
