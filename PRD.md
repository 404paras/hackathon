# PRD — BrainArcade (Functional Product Specification)

**Version:** 2.0 (Shipped Production Release)  
**Track:** Sarvam Year-End Hackathon — Resolution 04 (*Learn a New Skill*)  
**Live App:** https://brain-arcade-sigma.vercel.app · **Showcase & Docs:** https://404paras.github.io/hackathon/  
**Design Theme:** **BrainArcade** — Neo-Brutalist Study Zine  
**AI Core:** 9 Sarvam AI Models via official `sarvamai@1.1.25` SDK

---

## 1. Executive Summary & Product Vision

Most AI learning tools fail learners in the same predictable way: they dump a wall of passive text and tack on 5 rote trivia questions. **BrainArcade** turns daily skill-building into an energetic, high-retention **60-second active mastery studio** built specifically for how Indian students and builders learn.

BrainArcade centers around a **5-stage active learning loop**:
1. **Zero-Friction Entry:** Jump straight in with a **1-Click Live Demo** (*Aarav Sharma*, 6-day streak, 420 XP, 4 mastered modules, cached *Consistent Hashing*) or create a tailored multi-field, multi-goal profile in 2 steps.
2. **One Clear Next Action (`NextActionHero`):** Instead of overwhelming the learner with competing cards, the Home Hub prioritizes the single highest-leverage action (`Resume unfinished topic → Today's Daily Spark → Active Learning Path module`), paired with a visual **`PathTrail`** and **3-day Spaced-Repetition `MemoryCheckCard`**.
3. **60-Second Visual Brief + Live Simulator:** Every topic opens with an analogy, a real interactive **Mental-Model Diagram Simulator** (with concrete running-example state and *"what breaks if removed"* inspection), `1x–2x` **Bulbul v4 Flash** Audio Sparks, and **1-click 12-language Indian switching (`mayura:v1` across 10 native Indian languages + English & Hinglish)**.
4. **Adaptive Deep Dive v2 + 5 Playable Arcade Cabinets + Study Zines:** Go deeper with a versioned 3–6 step interactive study deck (worked examples, code snippets, **inline 3-option self-check checkpoints**, misconceptions, tradeoffs, per-step `1x–2x` voice narration + Auto-Next), reinforce concepts across **5 playable mini-games**, and export **4-panel Study Zine Comics** & **3-theme Shareable Learner Cards** as crisp HiDPI PNGs.
5. **Prove Mastery to Stamp It:** Pass a dynamic **3 / 5 / 7 / 10 scenario MCQ quiz** (with proportional pass thresholds & non-repeating retries) **or** explain the concept aloud in **15–25s of English, Hindi, or Hinglish (`saaras:v4`)** to slam a collectible **`★ MASTERED ★`** circular seal, grow XP, and—when mastering Today's Daily Spark—extend your Daily Streak.
   *Why stamps and Teach-Back:* a stamp is proof you understood a topic, not just viewed it, and it feeds XP, streaks and later memory checks. Teach-Back exists because explaining from memory is a stronger test than choosing from options, and it works in your own language.

---

## 2. Target Users & Personas

| Persona | Primary Needs | How BrainArcade Serves Them |
| --- | --- | --- |
| **Indian College Students & Self-Learners** | Conceptual intuition without textbook fatigue; natural switching between English, Hinglish, and regional mother tongues. | 60s Visual Briefs, 10 Indian languages plus English and Hinglish (`mayura:v1` pure native script), Hinglish Voice Feynman (`saaras:v4`), and 5 Arcade mini-games. |
| **Working Professionals** | 5–10 min daily skill rituals during commutes or breaks; interview readiness. | `1x–2x` podcast-style Bulbul Audio Sparks, `Interview` learning style, Deep Dive v2 tradeoffs/cheat-sheets, and 3-day spaced-repetition Memory Checks. |
| **Hackathon Judges & Evaluators** | Fast, reliable evaluation of full product depth without signup friction or quota lockouts. | 1-Click Live Demo persona, pre-warmed demo lesson, live production deployment on Vercel + Render, and Encrypted BYOK fallback in `/settings`. |

---

## 3. Functional Requirements & User Journeys

### 3.1 Onboarding & Session Management
- **1-Click Live Demo:** Pre-seeded persona (**Aarav Sharma**) with Reset Demo capability right from Home Hub.
- **Custom Profile Onboarding:** Captures Name, Email, multiple Fields of Study, Skill Level (`beginner | intermediate | advanced`), multiple Goals, and Comfort Language (`8` languages).
- **Returning Sign-In:** Email lookup (`POST /api/auth/login`) issuing an `HttpOnly` signed `ba_session` cookie (`14-day` TTL).

### 3.2 Home Hub (`/`) — Decision & Retention Engine
- **Search + Voice Topic Search:** Type any topic or record speech via **`saaras:v4`** (`codemix`) to launch its Topic Studio immediately.
- **`NextActionHero` Priority Algorithm (`pickNextAction`):**
  1. Unfinished last-opened topic from resilient local progress (`studyProgress.ts`, suppressed once mastered).
  2. Today's **Daily Spark** (if not yet completed today; includes **AI Shuffle** with `excludeTitles`).
  3. The active sequential module of the learner's current Learning Path.
  - Overlapping candidates for the same topic automatically merge into one card displaying combined reasons (e.g., streak impact + track progress).
- **`PathTrail`:** Visual progress trail across the active sequential Learning Path (`mastered` → `active` → `locked`).
- **`MemoryCheckCard` (Spaced Repetition):** Surfaces the oldest mastered topic mastered `>= 3 days ago` that has not been re-quizzed in the last 3 days, prompting a quick Mastery Quiz recall refresh.
- **`CollectionShelf`:** Compact showcase of earned circular Mastery Seals, collected Study Zine comic issues, secondary Learning Path previews, and the **3-Theme Shareable Learner Card Studio**.

### 3.3 Multi-Track Learning Paths (`/paths` & `/paths/:id`)
- Every learner receives **3 AI-tailored Learning Paths** (`Recommended` + 2 focused tracks) based on their Fields, Level, and Goals.
- Learners can inspect full module syllabi (`/paths/:id`), switch active tracks anytime, or trigger **Generate New Learning Paths** (`POST /api/dashboard/:userId/regenerate-paths`, passing previous titles via `excludeTitles` to prevent repetition).
- **Invariant:** Updating Fields/Level/Goals, switching tracks, or regenerating paths **never** erases earned XP, Daily Streaks, or Mastery Seals.

### 3.4 Topic Studio (`/topic/:title?tab=brief|deepDive|arcade|quiz`)
- **URL Tab Sync & Keyboard Shortcuts:** Active studio tab syncs with `?tab=`, and typing-safe keyboard shortcuts (`keyboard.ts`) accelerate tab switching, Deep Dive stepping, and quiz answering.
- **Tab 1 — 60-Second Visual Brief:**
  - `ELI12 | Practical | Interview` style switcher.
  - **The Analogy**, **Real-World Hook**, and **Live Mental-Model Diagram Simulator** (`flow | cycle | compare`, tracing a concrete `exampleInput` through clickable nodes with `sampleState` and `whatIfBroken` failure analysis).
  - **Bulbul v4 Flash Audio Spark** (`1x / 1.25x / 1.5x / 1.75x / 2x`).
  - **1-Click 12-Language Switcher:** Pure native script (`mayura:v1`) across 10 native Indian languages (Hindi, Tamil, Telugu, Bengali, Marathi, Kannada, Gujarati, Malayalam, Punjabi, Odia) plus English & conversational Hinglish (`sarvam-105b`), alongside Multilingual Query Understanding (`identifyLanguage` + `transliterate`) and **Sarvam Vision ("Study My Notes")** PDF/photo Learning Path creation.
- **Tab 2 — Deep Dive v2 (`DEEP_DIVE_VERSION = 2`):**
  - **Primer:** Why it matters, up to 3 prerequisite definitions, and learning objectives.
  - **3–6 Interactive Steps:** Explanation, real-world example, key takeaway, ordered `workedExample` sub-steps, non-translated syntax `code` blocks (when applicable), and **unscored 3-option inline `checkpoint` self-checks** with instant explanations.
  - **Per-Step `1x–2x` Bulbul Voice Narration + Auto-Next** & persisted step progress (`studyProgress.ts`).
  - **Summary Deck:** Myth → Truth `misconceptions`, Use-When / Avoid-When `tradeoffs`, `cheatSheet`, and `explainItBack` prompt.
- **Tab 3 — Arcade Floor (5 Mini-Games) + Study Zine Studio:**
  - **5 Playable Cabinets** (`+15 XP` per newly won cabinet per topic, with timers, streaks, and Web Audio SFX):
    1. **Sort Rush** — Categorize concepts into buckets against the clock.
    2. **Myth Buster** — Rapid-fire Fact vs. Myth verification.
    3. **Pipeline Builder** — Reconstruct a shuffled process into the exact order.
    4. **Memory Pairs** — Flip-card term ↔ definition matching.
    5. **Cloze Blitz** — Fill contextual paragraph blanks from a word bank.
  - **Study Zine Comic:** 4-panel illustrated recap minted per topic (`+15 XP` first collection) with one-tap PNG download. *Why:* a comic is a quick way to revise the topic and a shareable keepsake; it is optional and never required to pass.
- **Tab 4 — Dynamic Mastery Quiz + Voice Feynman (`saaras:v4`):**
  - **Configurable Quiz Length:** `3`, `5`, `7`, or `10` scenario MCQs with proportional pass thresholds (`2/3`, `4/5`, `5/7`, `7/10`) and **non-repeating fresh retries** (`forceFresh: true`, `excludeQuestions`).
  - **15–25s Voice "Teach It Back" Rescue & Bonus:** Record in English, Hindi, or Hinglish → `saaras:v4` (`codemix`) transcribes → `sarvam-105b` scores conceptual clarity (`0–10`) with covered/missed concept feedback. Scoring **`>= 7/10`** passes mastery even if MCQ score fell short!
  - **Mastery Reward & Strict Streak Rule:** Passing awards XP (`+20/MCQ` + `+30` mastery bonus + up to `+40` voice bonus) and triggers the animated **`★ MASTERED ★`** seal + confetti. **Daily Streak increments strictly when mastering Today's Daily Spark.**
- **Inline 6-Model *"Wait, why?"* Micro-Tutor Drawer:** Available from any Studio tab, letting learners switch live between `sarvam-105b`, `sarvam-105b-think`, `sarvam-105b-conversations`, `deepseekv4.1-flash-1214`, `gemma4`, and `qwen38-27b`, with clickable follow-up chips and mid-chat translation.

### 3.5 Settings & Encrypted BYOK Vault (`/settings?tab=track|experience|aiKey`)
- **Track Tab:** Edit Fields of Study, Skill Level, and Learning Goals (triggers fresh paths/spark while preserving XP & Seals).
- **Experience Tab:** Comfort Language & default Mastery Quiz MCQ count (`3 | 5 | 7 | 10`).
- **AI Key (BYOK) Tab:** Live-test, encrypt (AES-256-GCM `HttpOnly` cookie), inspect masked status (`sk_••••xxxx`), or remove a personal Sarvam AI API key.

---

## 4. Non-Functional Summary

For full engineering depth, see [`docs/NON_FUNCTIONAL.md`](./docs/NON_FUNCTIONAL.md). Key commitments:
- **Security:** HMAC-SHA256 `HttpOnly` sessions, IDOR ownership guards, AES-256-GCM AAD-bound BYOK vault, Helmet, strict CORS, tiered rate limits, Multer v2 audio validation (`5 MB`), and zero secret leakage.
- **Performance:** Multi-tier server caching (MongoDB + `BoundedCache(60)` audio + `BoundedCache(4000)` translations + `mapLimit(..., 6)`), route code-splitting (`React.lazy`), and pure `<canvas>` PNG rendering.
- **Resilience:** `ErrorBlock` one-tap retries, deterministic Deep Dive v2 & Arcade sanitizers, explicit SDK timeouts, resilient `localStorage`, and automatic MongoDB → In-Memory fallback.
- **Accessibility & Responsiveness:** Mobile-first (`360px`–`1280px+`) zero horizontal overflow, `>= 44px` tap targets, typing-safe keyboard shortcuts, and zero raw OS `<select>` inputs.
