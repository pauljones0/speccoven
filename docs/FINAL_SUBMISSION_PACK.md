# SpecCoven — Final Kiroween 2026 Submission Pack

> **Deadline:** Friday, Dec 4, 2026 at 4:00 PM CST (`22:00 UTC`)
> **Primary Track:** Frankenstein (`$5,000`) · **Target Bonuses:** Best Demo (`$1,000`), Bonus Blog (`2,000 credits`), Social Blitz (`3 mo Kiro Pro+`)
> **Explicit No-Go:** Best Kiro Crew App (`No-Go` recorded in [SUBMISSION_CHECKLIST.md](../SUBMISSION_CHECKLIST.md)).

---

## 1. Verified URLs

| Resource | URL |
| --- | --- |
| **Live Browser Lab & Verifier** | `https://pauljones0.github.io/speccoven/` |
| **Preloaded Stale Auth `#proof=` Link** | `https://pauljones0.github.io/speccoven/#proof=z.7VXbbuQ2DP2VBZ-dGcm6-zv2qYvAoERq7J3xpZYnbRHMvxd2kiLddq_oQxfIm0GTPDrUOdQjPEAjK4jQPEJJHQ_YPvBS-mnc4yuWc2lzf2Fo4HDul-lYZk7liNe1uztdcaHjnnMYCJ7S256ggfd3Qr4E1j_mrTxNxFDBqV_biIXbNA1Dv0ID0ocslRTKoCZjskfB7JWWQVktjJCOpUSpoALidMGFqS1p2pp-gBnTGU98-FimESooSzpuuFzWI9xXgPO8TA8vBS0OPNLA41qg-XBfwcK_XvutX-o4nbfgI-yfTyy2NlDBdlIct8A4D-_24O2-ek5cruNz3c6nLR1-H6ffpuXcj6d2XZj3Ubcdlo6fms64dt80-tJhbSw0ELS20nnjUAj2mil7S4HQZ2uU8MQkU6rZGm8VqyzYuVBb5a1GHYJ0UMGw3VQDUgir9RP_GZe-TGP738Hcqr_YfXqHLxhRRp9IsDHCuNqmGFUdUyS22pigjUJpbFKkIyuLKnKUXttkHbIPydt_UHmFuQllm-ThY3kNmYNwUjL6hN4zZ6dT9skER8GlOqMykqJIjshTdjH6QCHZyN6rpDjkL0HuovwXTJGiTD4HwyKS0C4LZziyr50SwirpLXGyOXgRhK-tjEkZ4cg6gSGp3WefYO7ixPHE1G7Yz2LfzbiLlgmajJfC1bepvYKy4rIytbgZtha1vZP1nVDv67rRvtHuEGr1C1SQ-7Ev3RcTtdkS-fd-bfeV0IgKSn8a8QLNeL1ctn-crms_jS0vy7S8hL_iZcwrL9seezPimxF_NiPeKkg4r9eFX2v-dn-rYHh7m3_gbX7bAT__DjDeiETkco1sQ6RaKLJKBGKVyQVyFhUhm8hBGlXbrA2pKL3BiMJp_7_dAX8j_JmFcPsT` |
| **Public GitHub Repo (MIT)** | `https://github.com/pauljones0/speccoven` |
| **Kiro EARS Spec Root** | `https://github.com/pauljones0/speccoven/blob/main/.kiro/specs/speccoven-core/requirements.md` |

---

## 2. Visual & Video Assets

| Asset | Purpose | Path |
| --- | --- | --- |
| **Devpost Cover (`1200x800`)** | Primary Devpost cover / OpenGraph (`og-cover.png`) | `docs/images/devpost-cover-1200x800.png` |
| **YouTube Thumbnail (`1280x720`)** | Custom 16:9 YouTube thumbnail | `docs/images/youtube-thumbnail-1280x720.png` |
| **Lab Screenshot** | Devpost gallery slide | `docs/images/chimera-lab.png` |
| **Verifier Screenshot** | Devpost gallery slide | `docs/images/forensic-verifier.png` |
| **1080p Demo Video (`1:54` Voiced Director's Cut)** | 30fps YouTube demo with 14-beat Roger voiceover | `.speccoven/out/final-demo/SpecCoven-Kiroween-Demo-1080p-VOICED.mp4` |
| **12s Social Blitz Clip (`MP4`)** | X / LinkedIn upload | `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.mp4` |
| **12s Social Blitz Clip (`GIF`, `<8 MB`)** | Inline GIF embed fallback | `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.gif` |
| **Closed Captions** | Upload `.srt` directly to YouTube Studio | `.speccoven/out/final-demo/captions.srt` |
| **Voiceover Script + Muxer** | Single-track or per-cue ElevenLabs script + FFmpeg `-14 LUFS` muxer | `.speccoven/out/final-demo/narration-script-elevenlabs.txt` + `.speccoven/out/final-demo/mux_voiceover.sh` |

---

## 3. Publishing Checklist

1. **Voiceover & Mux (Done):**
   - 14 story beats (`cues-story-paced/`) muxed onto `113.8s` master (`SpecCoven-Kiroween-Demo-1080p-VOICED.mp4`), re-runnable via:
     ```bash
     .speccoven/out/final-demo/mux_voiceover.sh .speccoven/out/final-demo/cues-story-paced/
     ```
2. **YouTube Upload:**
   - Upload `SpecCoven-Kiroween-Demo-1080p-VOICED.mp4` as **Public**, attach `docs/images/youtube-thumbnail-1280x720.png` and `.speccoven/out/final-demo/captions.srt`, and copy metadata from `docs/YOUTUBE_PACKAGING.md`.
3. **Bonus Blog Post:**
   - Publish `docs/BONUS_BLOG_DRAFT.md` on AWS Builder Center (or Dev.to / Medium — mentions "Kiroween 2026" and includes live URLs) with `docs/images/devpost-cover-1200x800.png`.
4. **Social Blitz Post:**
   - Publish the primary, compact (`<= 280` X chars), or 4-tweet thread from `docs/SOCIAL_BLITZ_DRAFT.md` (starts verbatim with `#KiroweenHackathon26`) with `.speccoven/out/final-demo/SpecCoven-Social-Blitz-12s.mp4` or `.gif`.
5. **Devpost Entry (before 4:00 PM CST Friday Dec 4):**
   - Copy sections from `DEVPOST_DRAFT.md`, upload `docs/images/devpost-cover-1200x800.png`, `docs/images/chimera-lab.png`, and `docs/images/forensic-verifier.png`, verify links in Incognito, and submit under *Frankenstein*, *Best Demo*, and eligible bonuses.
6. **Redeem Kiro Credits:**
   - Follow [SUBMISSION_CHECKLIST.md](../SUBMISSION_CHECKLIST.md) before the Dec 4 deadline.
