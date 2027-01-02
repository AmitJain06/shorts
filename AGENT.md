# AGENT.md — Story & Dialogue Generation Guide (Doodle Video Studio)

Whenever you are asked to **generate, rewrite, or update a YouTube Short story or dialogue** in this repo, follow these rules strictly.

---

## 1. Core Voice & Language Rules

### Hinglish Track (`-hi.json`)
- **Voice lock:** Always use **`hi-IN-MadhurNeural`** for **all** speakers (`L`, `R`, `narrator`) unless explicitly asked to use another voice.
- **Natural Hinglish — NOT textbook pure Hindi:**
  - **Technical & DSA terms MUST stay in English:** `Brute Force`, `Nested Loop`, `Two Pointers`, `Sliding Window`, `Hash Map`, `Time Limit Exceeded`, `TLE`, `O(n)`, `O(n²)`, `O(1)`, `bottleneck`, `minimum`, `maximum`, `array`, `index`, `pointer`, `tie`, `code`, `interview`, `Google`, `Amazon`, `Meta`.
  - **Obvious everyday nouns stay in English:** `wall`, `walls`, `container`, `water`, `height`, `width`, `area`, `formula`, `rule`, `record`, `step`, `pair`, `loop`.
  - **Numbers stay in English:** write `1`, `2`, `7`, `8`, `9`, `49`, `1 lakh`, `5 billion` (or `seven`, `eight`, `forty-nine`) — **never** *saat*, *aath*, *unanchaas*.
  - Use **Hindi only as conversational glue** (e.g., *"Can you solve LeetCode 11? Agar nahi, toh Google interview ke liye ready nahi ho!"*).
- **Engine note:** Default local engine is **`edge-tts`** (`scripts/generate-voices.py`). Do **not** switch to `Kokoro-82M` for Romanized Hinglish unless explicitly requested (it mispronounces English conjuncts like `र्ड`/`ड`).

### English Track (`-en.json`)
- Default voices: `en-IN-PrabhatNeural` (L / narrator) and `en-IN-NeerjaNeural` (R) unless single-voice is requested.
- Keep sentences punchy, direct, and spoken — avoid essay-style phrasing.

---

## 2. First 2 Seconds Hook Rule (Critical for Retention)

Every Short **must** open immediately with a strong interview/challenge hook in the **first dialogue line (`0.0s–5.3s`)**:
- Directly challenge the viewer: *"Can you solve **LeetCode #X**?"*
- Raise the stakes with real companies: *"Agar nahi, toh **Google / Amazon / Meta** interview ke liye ready nahi ho!"*
- Never open with slow intros like *"Hello guys, welcome back to my channel..."* or *"In this problem we are given an array..."*.

---

## 3. Story Structure (6-Act Arc, 1 to 3 Minutes)

Target duration: **`60s–180s`** (sweet spot **`~110s–125s`**) in **`9:16` (`1080×1920`)**.

| Act | Purpose | Typical Emotion(s) | Doodle Character Acting / Props |
| :--- | :--- | :--- | :--- |
| **Act 1 — Hook** | 2-second interview challenge + visual problem setup | `excited`, `curious` | Walks in carrying prop, points up, `question` head effect |
| **Act 2 — Rule & Formula** | Core constraint + visual analogy (why naive intuition breaks) + formula | `surprised`, `confident`, `happy` | Demonstrates rule (e.g. spill/overflow), holds `level-gauge` / `ruler-tape` |
| **Act 3 — Brute Force Trap** | Why `O(n²)` fails at large `n` (`TLE`) | `panicked`, `crying` | Holding `stopwatch`, `sweat` drop, `grief` slump |
| **Act 4 — "Aha!" Insight & Proof** | Visual proof of *why* the optimal trick safely eliminates work | `excited`, `curious`, `confident` | `lightbulb` head effect, `magnifying-glass`, points to bottleneck |
| **Act 5 — Step-by-Step Dry Run** | Trace key steps + edge cases (ties, record updates, pointer meet) | `happy`, `excited`, `surprised`, `confident` | Pointer buddy/actor moves step by step, `sparkles` on best record |
| **Act 6 — Clean Code & Outro** | Short readable code + `Time`/`Space` complexity + CTA | `confident`, `excited` | Holds `trophy` + `placard`, waves/cheers |

---

## 4. Pacing & Timing Rules (No Rushed Audio)

- Target speaking rate: **`2.0 – 2.3 words per second`**.
  - Example: a `5.0s` slot should hold **10–11 words max**.
  - If a line exceeds `~2.6 words/sec`, shorten the sentence or expand its `endSec` before generating audio (otherwise `ffmpeg atempo` speeds it up toward the `1.45x` cap).
- Leave a **`0.2s – 0.3s`** breathing gap between consecutive lines.
- Allowed emotion IDs (mapped to `edge-tts` prosody & doodle character expressions):
  - `neutral`, `happy`, `excited`, `curious`, `surprised`, `confident`, `panicked`, `crying`

---

## 5. Standard Dialogue JSON Schema

Store scripts under `scripts/dialogue/<problem-slug>-hi.json` and `scripts/dialogue/<problem-slug>-en.json`:

```json
{
  "id": "container-water-hi",
  "title": "LeetCode 11: Container With Most Water (Natural Hinglish)",
  "language": "hi",
  "totalDurationSec": 115,
  "output": "public/audio/container-water-hi.mp3",
  "voices": {
    "edge": {
      "L": "hi-IN-MadhurNeural",
      "R": "hi-IN-MadhurNeural",
      "narrator": "hi-IN-MadhurNeural"
    },
    "gemini": {
      "L": "Puck",
      "R": "Kore",
      "narrator": "Puck"
    }
  },
  "lines": [
    {
      "beatId": "b1-enter",
      "startSec": 0.1,
      "endSec": 5.3,
      "speaker": "L",
      "emotion": "excited",
      "text": "Can you solve LeetCode 11? Agar nahi, toh Google interview ke liye ready nahi ho!"
    }
  ]
}
```

---

## 6. Studio Workflow & Verification Checklist

### Commands
- **Start local TTS / Save / Recorder API (port `4300`):** `npm run recorder`
- **Start Angular Studio (port `4200`):** `npm start`
- **Review / Edit dialogue-by-dialogue & check Madhur voice:** open `http://localhost:4200/story-writer`
- **Audition emotions, rate & pitch:** open `http://localhost:4200/voice-lab`
- **Preview & record `9:16` MP4:** open `http://localhost:4200/yt-short`
- **Generate full timeline-synced MP3 + manifest:**
  ```powershell
  python scripts/generate-voices.py scripts/dialogue/<slug>-hi.json
  ```

### Before Finishing Any Story Update
1. First line hits the **2-second interview hook** (`LeetCode #X` + company stakes).
2. No textbook Hindi replacements for English nouns, tech terms, or numbers.
3. All Hinglish speakers locked to **`hi-IN-MadhurNeural`**.
4. Every line fits cleanly in its `startSec–endSec` slot (prefer `tempo <= 1.25x`).
5. Story beats in `src/app/models/` match the dialogue timestamps and captions.
6. Run `npm run build` and `npx ng test --watch=false` when code/models change.

---

## 7. Two-Agent Pipeline

1. **`story-writer` agent**
   - **Input:** User's idea, LeetCode problem, changes, analogies, or pacing requests.
   - **Output:** Updated 6-act story blueprint & beats (`src/app/models/*-story.ts`) with exact `startSec`/`endSec` slots, captions, props, head effects, and emotion cues.
2. **`dialog-creator` agent**
   - **Input:** Approved beat list from `story-writer`.
   - **Output:** Updated `scripts/dialogue/<slug>-hi.json` (`hi-IN-MadhurNeural` only, strict natural Hinglish, `2.0–2.3 w/s` pacing) and optional `*-en.json`, validated JSON + optional MP3 regeneration via `scripts/generate-voices.py`.
