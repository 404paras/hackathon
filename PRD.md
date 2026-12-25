# PRD — Brain Arcade (Working Title)
**Track:** Resolution 04 — *Learn a New Skill*  
**Event:** Sarvam Year-End Hackathon (Dec 25 – Dec 30, 5-Day Sprint)  
**Design Theme:** **Brain Arcade** — Neo-Brutalist Study Zine  
**Core Stack:** AI-Native, powered end-to-end by **Sarvam AI (`sarvamai` SDK)**

---

## 1. Executive Summary & Vision

Most AI learning apps fail in the same way: they dump a wall of text and slap on 5 generic MCQs. **Brain Arcade** turns learning any new skill into an irresistible, creative daily habit built for how Indian students and curious builders actually learn.

Instead of forcing a learner to commit to a 30-minute lecture, Brain Arcade uses a **"Taste Test → Deep Dive → Prove It"** loop:
1. **Frictionless Start (or Instant Demo):** Quick profile setup (Name, Email, Field of Study, Level, Goal) — or a **1-click "Try Live Demo"** mode pre-loaded with a realistic learner persona, active streak, and skill map so judges and first-time visitors experience the full product in 5 seconds.
2. **Daily Spark or Any Topic:** Get a personalized daily topic card tailored to your field, OR type any custom topic you're curious about.
3. **60-Second Visual Brief ("The Taste Test"):** Every topic opens with a visual, creative bite—an analogy mapped to your field, an **AI-generated visual diagram**, a real-world hook, a **60-second Audio Spark (`bulbul:v4-flash`)**, and a **1-click Indian Language / Hinglish Switcher (`mayura:v1`)**.
4. **Choose Your Depth:** Feel hooked? Dive into an interactive **4-Step Full Study Mode** (with an inline *"Wait, why?"* AI tutor). Already confident from the Brief? Jump straight to the **Mastery Quiz**.
5. **Prove Mastery to Stamp It:** Completing a topic requires passing an adaptive **Mastery Quiz** (scenario MCQs + optional **15-second Voice "Teach It Back" Feynman Challenge** via **`saaras:v4`**). Passing awards a collectible **MASTERED Stamp**, XP, updates your **Daily Streak**, and unlocks connected nodes on your **Skill Map**.

---

## 2. Why This Wins the Sarvam Year-End Hackathon

| Hackathon Criteria / Leaderboard Signal | How Brain Arcade Maximizes It |
| --- | --- |
| **Multiple Sarvam AI Products** | Uses **5 Sarvam models** meaningfully: `sarvam-105b`, `sarvam-105b-conversations`, `bulbul:v4-flash` (TTS), `saaras:v4` (STT), `mayura:v1` / `sarvam-translate:v1` (Translate), + optional `sarvam-vision-v1` (Document AI) as Day 4–5 stretch. |
| **Indian Language & Code-Mix Strength** | One-click learning in **English, Hinglish, Hindi, Tamil, Telugu, Bengali, Marathi, Kannada**—plus **code-mixed Voice Feynman grading** where learners explain concepts naturally in Hinglish/regional speech. |
| **Creative & Memorable Visual Identity** | **Brain Arcade** Neo-Brutalist Study Zine aesthetic (chunky ink borders, bright sticker badges, visual diagrams, collectible Mastery Stamps) stands out immediately in demo videos and X/LinkedIn build-in-public posts. |
| **Zero-Friction Judge Review** | 1-Click **"Try Live Demo"** persona with pre-populated 6-day streak, 4 mastered topics, and an interactive Skill Map right on the landing page. |

---

## 3. Target Users & Personas

1. **College Students & Self-Learners (Primary):** Learning CS, Finance, Design, AI/ML, Biology, or Business; want bite-sized conceptual clarity instead of dry textbooks, often thinking in English + Hindi/regional code-mix.
2. **Working Professionals Picking Up a New Skill (Secondary):** Have 5–10 minutes daily to stay sharp via audio + visual briefs and quick mastery checks.
3. **Hackathon Judges / Evaluators (Demo Persona):** Want to test onboarding, AI generation, Sarvam voice/translation, and quiz mastery in under 2 minutes without hitting a login wall.

---

## 4. End-to-End User Flows

### Flow 1: Landing & Onboarding (Real + Dummy Demo Mode)
- **Entry Screen:** Split hero card:
  - **Left:** *"Start Your Brain Arcade"* — lightweight onboarding (no password wall for hackathon):
    - Step 1: Name + Email
    - Step 2: Field of Study (chip selector + custom input: e.g., Computer Science, Finance, Medicine, Product Design, Data Science, Custom)
    - Step 3: Current Level (`Beginner`, `Intermediate`, `Advanced`), Learning Goal (e.g., *Crack interviews*, *Build projects*, *Pure curiosity*), Preferred Language (`English`, `Hinglish`, `Hindi`, `Tamil`, `Telugu`, etc.)
  - **Right (Highlighted Yellow Sticker CTA):** **"🎮 Try Live Demo (No Signup)"**
    - Instantly logs in as **"Aarav Sharma — CS Student · System Design & AI"** with a **6-Day Streak**, **420 XP**, **4 Mastered Topics**, and **Today's Daily Spark** ready to explore.
    - Displays a subtle top banner: `Demo Mode · Switch to Your Own Profile` so users can reset or create their own account anytime.

### Flow 2: Home Hub (The Arcade Dashboard)
- **Top Bar:** Brand mark, **🌐 Comfort Language Switcher**, **🔥 Streak & XP Pill**, User Profile / Reset Demo button.
- **"Teach Me Anything" Bar:** Free-text input (*"Type any topic... e.g., Consistent Hashing, Options Greeks, CRISPR"*), plus quick-pick field chips and *(Stretch)* **"📄 Upload Notes/PDF"** button.
- **Today's Daily Spark Card:** Personalized topic generated for the user's field + history, with **"Open Visual Brief →"** and **"↻ Shuffle Spark"** actions.
- **Skill Map & Stamp Book:**
  - Interactive node graph showing mastered topics (Mint Green stamps), today's active spark (Coral), and suggested next topics (Dashed outline).
  - Compact stats: `Mastered Topics`, `Quiz Accuracy %`, `Current Streak`, `Total XP`.

### Flow 3: The 60-Second Visual Brief ("Curiosity Taste Test")
Generated via **`sarvam-105b`** in strict structured JSON:
1. **Header:** Topic title, estimated read time (`60s`), difficulty badge, and **Style Toggle** (`ELI12` / `Practical` / `Interview-Ready`).
2. **🎧 60-Second Audio Spark (`bulbul:v4-flash`):** Interactive audio bar with animated waveform that plays a friendly, podcast-style spoken summary in the user's selected language.
3. **3-Part Visual Bite:**
   - **💡 The Analogy Card:** Explains the concept using an everyday or field-familiar metaphor.
   - **◈ Auto-Generated Visual Diagram:** Rendered interactively on the page using **Mermaid.js** (flowcharts, sequence diagrams, mindmaps, timelines) or **structured SVG concept visuals** produced by `sarvam-105b` with a clean fallback renderer so diagrams never break.
   - **⚡ Real-World Hook:** One surprising industry story or practical use case.
4. **Decision Bar (Two Explicit Paths):**
   - **`📖 Study in Full (4 Interactive Steps)`** — for learners who want deep mastery.
   - **`✓ I'm Confident → Take Mastery Quiz`** — lets learners jump straight to proving mastery from the Brief.

### Flow 4: Full Deep Dive (Interactive Study Mode)
For learners who choose to study the topic in full:
- **4 Bite-Sized Interactive Steps** (not a single wall of text) with a chunky Neo-Brutalist progress bar:
  1. *How It Actually Works (Core Mechanics)*
  2. *Step-by-Step Visual Walkthrough* (diagram / code / worked example)
  3. *Common Pitfalls & Mental Models*
  4. *Mini Cheat-Sheet (Key Takeaways)*
- **Inline `"Wait, why?"` Micro-Tutor Drawer:** Floating button powered by **`sarvam-105b-conversations`** (fast, non-reasoning conversational model) so learners can ask follow-up doubts in context without leaving the page.
- **Completion CTA:** **"Ready to Stamp This Topic → Take Mastery Quiz ✓"**

### Flow 5: Mastery Quiz + Voice "Teach It Back" (Feynman Mode)
To officially complete a topic, the learner must pass the Mastery Quiz:
- **Part A — 3 Adaptive Scenario MCQs (`sarvam-105b`):**
  - Application-based questions tailored to the user's level (not rote definitions).
  - Instant visual feedback explaining *why* an option is right or wrong.
- **Part B — Optional Bonus: 🎤 Voice "Teach It Back" (`saaras:v4` + `sarvam-105b`):**
  - Prompt: *"Explain this concept in 15–20 seconds in your own words (English, Hindi, or Hinglish)!"*
  - Browser records mic audio → sent to **`saaras:v4`** (`mode="codemix"` / `"transcribe"`) → transcript displayed live → **`sarvam-105b`** scores conceptual clarity (`0–10`) and gives 2 lines of crisp, encouraging feedback + **+40 Bonus XP**.
- **Completion & Reward Screen:**
  - Passing score (`>= 2/3` MCQs or `>= 7/10` Voice score) stamps the topic with a bold Neo-Brutalist **`★ MASTERED ★`** sticker animation + confetti!
  - Updates **Daily Streak** (if first topic mastered today), adds **XP**, records **Quiz Score**, and lights up the new node on the **Skill Map** along with **2 suggested next topics**.

---

## 5. Sarvam AI Architecture & Model Mapping

All calls go through the official **`sarvamai`** SDK using `SARVAM_API_KEY` on the server side (never exposed to the browser).

| Feature | Sarvam Product & Exact Model ID | SDK / API Role | Priority |
| --- | --- | --- | --- |
| **Personalized Daily Spark, Visual Brief (Analogy + Diagram Spec + Hook), Full Deep Dive, Adaptive Quiz & Voice Grading** | **Token Factory Chat v2** — `sarvam-105b` | Structured JSON outputs for curriculum, Mermaid diagram generation, lesson steps, scenario MCQs, and Feynman rubric scoring. | **P0 (MVP)** |
| **Inline "Wait, Why?" Micro-Tutor Chat** | **Token Factory Chat v2** — `sarvam-105b-conversations` | Low-latency contextual Q&A drawer inside Brief & Deep Dive lessons. | **P1 (MVP)** |
| **60-Second Audio Spark** | **Text to Speech** — `bulbul:v4-flash` | Generates spoken summary audio for any topic Brief in English, Indian languages, or English–Hindi code-mix. | **P0 (MVP)** |
| **Voice "Teach It Back" Feynman Bonus** | **Speech to Text** — `saaras:v4` | Transcribes 15–20s learner voice explanations (`mode: "codemix"` or `"transcribe"`) across 23 languages. | **P0 (MVP)** |
| **Comfort Language Switcher** | **Translate** — `mayura:v1` (11 langs, casual/code-mix) & `sarvam-translate:v1` (23 langs) | Translates Brief cards, Deep Dive steps, and Quiz prompts on demand while preserving core technical terms. | **P0 (MVP)** |
| **Upload Notes / PDF → Visual Brief** | **Document AI** — `sarvam-vision-v1` | Extracts text/structure from an uploaded PDF or photo of handwritten/printed notes and converts it into a Brain Arcade Brief + Quiz. | **P2 (Stretch)** |

> **Engineering Guardrails (from Sarvam Docs):**
> - Always pass `model` explicitly (`sarvam-105b`, `bulbul:v4-flash`, `saaras:v4`, `mayura:v1`). Never use removed/deprecated models (`sarvam-m`, `sarvam-30b`, `saarika:v2.5`).
> - Authenticate via `api-subscription-key` header (handled automatically by the `sarvamai` SDK).
> - Handle `402` (credits exhausted), `429` (rate limit with backoff), and `401/403` cleanly with graceful UI messages and cached demo fallbacks so a live demo never crashes.
> - Cache generated Briefs, Audio clips, and Translations by `(topicSlug, level, language, style)` to save credits and make repeat views instantaneous.

---

## 6. Visual Design System — "Brain Arcade" (Neo-Brutalist Study Zine)

### Design Tokens
- **Canvas Background:** `#FFFDF5` (Warm Off-White) with subtle `28px × 28px` notebook graph-grid lines (`rgba(17,17,17,0.05)`).
- **Card Surfaces:** `#FFFFFF` (Crisp White), `#FFE866` (Electric Yellow highlight cards).
- **Primary Ink & Borders:** `#111111` — solid `2.5px` borders + hard offset drop shadows (`5px 5px 0px #111111` on cards, `3px 3px 0px #111111` on buttons).
- **Accent Palette:**
  - **Spark Coral:** `#FF6B4A` (Primary CTAs, Active Sparks, Mic Button)
  - **Arcade Yellow:** `#FFE866` (Daily Spark highlight, Streak badge, Stickers)
  - **Mastery Mint:** `#A7F3D0` / `#059669` (Correct answers, Mastered Skill Nodes, Stamp badges)
  - **Tutor Lavender:** `#DDD6FE` / `#7C3AED` (Language switcher, Audio Spark bar, Deep Dive drawer)
- **Typography:**
  - **Display / Headings:** `Space Grotesk` (700 Bold, tight tracking `-0.02em`)
  - **Body / UI:** `DM Sans` (400/500/700)
  - **Badges / Streaks / Scores:** `JetBrains Mono` (600/700)

### Signature Creative Micro-Interactions
- **Tactile Press:** Buttons shift `translate(2px, 2px)` and collapse shadow on click like physical arcade keys.
- **Mastery Stamp Slam:** Passing a quiz triggers a rotated `"★ MASTERED ★"` rubber-stamp animation + burst of confetti.
- **Live Audio Waveform:** Bars bounce in sync when playing the Sarvam `bulbul:v4-flash` Audio Spark or recording `saaras:v4` voice answers.
- **Interactive Diagram Stage:** Clean zoomable Mermaid/SVG visual box inside every Brief with a `"Regenerate Visual"` fallback.

---

## 7. Tech Stack & Architecture

Clean full-stack **MERN + TypeScript** architecture with zero self-hosted ML infra (all AI models are hosted by Sarvam AI and called securely from the Node.js backend via the official `sarvamai` SDK):

### Frontend (`client/`)
- **Framework:** **React + TypeScript (Vite)**
- **Styling & Motion:** **Tailwind CSS** + **Framer Motion** (stamp slam, card transitions, drawers) + **Lucide React** icons
- **Visual Diagrams:** **Mermaid.js** (Neo-Brutalist themed concept diagrams) + custom interactive SVG Skill Map
- **Deployment:** **Vercel** or **Netlify** (free live link)

### Backend (`server/`)
- **Runtime & Framework:** **Node.js + Express + TypeScript**
- **AI Integration:** Official **`sarvamai`** npm SDK (keeps `SARVAM_API_KEY` private on the server — no model deployment required!)
- **File / Audio Handling:** `multer` (in-memory buffer for 15-sec voice clips sent to `saaras:v4` STT, and optional PDF/image uploads for `sarvam-vision-v1`)
- **Validation & Security:** `zod`, `cors`, `dotenv`, rate-limit & credit-safe caching
- **Deployment:** **Render** or **Railway** (free tier web service)

### Database
- **MongoDB + Mongoose** (**MongoDB Atlas** free M0 cloud cluster in production; local MongoDB or Atlas URI in dev)
- Stores user profiles, streaks, XP, quiz history, and **cached Sarvam generations** (Briefs, Deep Dives, Quizzes, Translations) to keep responses fast and save Sarvam API credits.

### Backend REST API Map (`/api/...`)
- `POST /api/auth/onboard` — Create/lookup user profile (Name, Email, Field, Level, Goal, Language)
- `POST /api/auth/demo` — Return/reset the pre-seeded **Demo Persona ("Aarav")** with 6-day streak & 4 mastered topics
- `GET /api/dashboard/:userId` — Fetch user stats, streak, XP, Skill Map nodes, and Today's Daily Spark
- `POST /api/topics/daily` — Generate/shuffle personalized Daily Spark via `sarvam-105b`
- `POST /api/topics/brief` — Generate (or return cached) Visual Brief JSON (analogy, Mermaid diagram, hook, audioScript) via `sarvam-105b`
- `POST /api/topics/deep-dive` — Generate 4-step interactive Deep Dive via `sarvam-105b`
- `POST /api/topics/quiz` — Generate 3 adaptive scenario MCQs + Feynman voice prompt via `sarvam-105b`
- `POST /api/tutor/chat` — Inline *"Wait, why?"* Q&A via `sarvam-105b-conversations`
- `POST /api/sarvam/tts` — Convert Brief summary to base64 audio via `bulbul:v4-flash`
- `POST /api/sarvam/stt-grade` — Upload voice clip → transcribe via `saaras:v4` → grade conceptual clarity via `sarvam-105b`
- `POST /api/sarvam/translate` — Translate topic content on demand via `mayura:v1` / `sarvam-translate:v1`
- `POST /api/progress/complete` — Record quiz score, award XP, update daily streak, unlock Skill Map node
- *(Stretch)* `POST /api/sarvam/doc-to-brief` — Parse uploaded PDF/image notes via `sarvam-vision-v1` → generate Visual Brief + Quiz

---

## 8. MongoDB Collections (Mongoose Schemas)

```text
users
- _id, name, email (unique), isDemo (bool)
- fieldOfStudy, level (beginner|intermediate|advanced), goal, preferredLang
- streakCount, lastActiveDate, totalXp, createdAt

topics (cached AI generations by slug + level + style)
- _id, slug, title, field, level, style
- brief: { analogy, mermaidCode, visualFallback, hook, audioScript }
- deepDive: { steps: [{ title, body, example }], pitfalls: [], cheatSheet: [] }
- quiz: { questions: [{ prompt, options, correctIndex, explanation }], feynmanPrompt }
- translations: Map<langCode, translatedPayload>
- createdAt

userProgress
- _id, userId (ref: users), topicId (ref: topics), topicTitle
- status (brief_viewed | deep_dive_viewed | mastered)
- mcqScore, voiceScore, voiceTranscript, voiceFeedback, xpEarned
- masteredAt, updatedAt
```

---

## 9. Scope: MVP vs. Stretch Goals

### Must-Have MVP (Ships by Day 3–4)
- [x] **Onboarding + 1-Click Live Demo Mode** (pre-loaded Aarav persona with streak & Skill Map)
- [x] **Home Hub** with Daily Spark (shuffleable), *"Teach Me Anything"* custom topic search, Streak/XP HUD, and interactive **Skill Map**
- [x] **60-Second Visual Brief** with Analogy + Mermaid/SVG Visual Diagram + Hook + **Sarvam `bulbul:v4-flash` Audio Spark**
- [x] **Comfort Language Switcher** (English, Hinglish, Hindi, Tamil, Telugu) powered by **Sarvam `mayura:v1`**
- [x] **Full Deep Dive Mode** (4 interactive steps + Style Switcher + inline *"Wait, why?"* tutor powered by `sarvam-105b-conversations`)
- [x] **Mastery Quiz** (3 scenario MCQs + **Sarvam `saaras:v4` Voice "Teach It Back"** Feynman bonus)
- [x] **Completion Loop:** Neo-Brutalist `MASTERED` Stamp animation, Streak increment, XP tracking, and Skill Map node unlock

### High-Impact Stretch Goals (Day 4–5 if ahead of schedule)
- [ ] **Snap Your Notes / Upload PDF (`sarvam-vision-v1`):** Turn any study PDF or lecture slide image into a Visual Brief + Quiz.
- [ ] **Shareable Stamp Card:** 1-click download of your Brain Arcade `"MASTERED"` badge + streak card for X/LinkedIn.
- [ ] **Custom Topic Roadmaps:** Turn a broad skill (e.g., *"Learn Rust"* or *"Personal Finance"*) into a 5-node mini arcade path.

---

## 10. 5-Day Hackathon Build & Commit Plan (Dec 25 – Dec 30)

*(Designed to earn full daily-commit build streak points & leaderboard updates!)*

| Day | Focus & Milestones | Hackathon Checklist |
| --- | --- | --- |
| **Day 1 (Dec 25)** | Monorepo setup (`client/` React+TS+Vite + `server/` Node+Express+TS+MongoDB), **Brain Arcade** Tailwind design system, Onboarding + **1-Click Demo Mode**, Home Hub + Skill Map UI, `sarvamai` SDK wrapper & `.env` setup. | Public GitHub repo, Day 1 commits, first leaderboard update + kickoff social post. |
| **Day 2 (Dec 26)** | **Visual Brief Engine** (`sarvam-105b` structured JSON + Mermaid diagram renderer with Neo-Brutalist theme + fallback), Daily Spark & Custom Topic search, **Audio Spark (`bulbul:v4-flash`)**. | Commit + share a short clip of Brief + Audio Spark playing on X/LinkedIn. |
| **Day 3 (Dec 27)** | **Full Deep Dive** (4 interactive steps + `"Wait, why?"` tutor via `sarvam-105b-conversations`) + **Comfort Language Switcher (`mayura:v1`)** across 5+ Indian languages. | Commit + post multilingual switching demo + leaderboard update. |
| **Day 4 (Dec 28)** | **Mastery Quiz** (scenario MCQs + **`saaras:v4` Voice "Teach It Back"** mic recorder + `sarvam-105b` conceptual grader) + **MASTERED Stamp animation**, Streak & XP persistence. | Commit + post Hinglish voice-quiz demo clip! |
| **Day 5 (Dec 29–30)** | Polish edge cases, pre-cache demo topics in MongoDB for instant judge speed, *(Stretch: `sarvam-vision-v1` PDF/Notes upload)*, deploy **Frontend (Vercel) + Backend (Render) + MongoDB Atlas**, write crisp `README.md`, record **2-minute Demo Video**, submit Sarvam product feedback (+10 pts) & final submission. | Live link, Demo video, README, Product feedback, Final submission! |

---

## 11. App Name Suggestions (Brain Arcade Vibe)

Pick one before we scaffold the codebase:
1. **BrainArcade** *(direct, punchy, matches the Neo-Brutalist theme 100%)*
2. **SparkZine** *(playful editorial + daily spark energy)*
3. **GyanArcade** *(Indian-rooted + playful arcade twist)*
4. **Chingaari / SparkLab** *(bold spark of curiosity)*
5. **StampIt AI** *(ties directly into the "Master & Stamp Every Topic" mechanic)*
