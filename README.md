# BrainArcade — AI-Native Daily Micro-Learning & Skill Mastery Studio

> **Built for the Sarvam Year-End Hackathon (Dec 25–30) · Track: Resolution 04 — Learn a New Skill**  
> **Live Showcase Landing Page:** https://404paras.github.io/hackathon/

**BrainArcade** turns daily scrolling into a joyful **60-second skill-building habit**. Pick your field or jump into the **1-Click Live Demo**, explore any topic through an interactive **60-Second Visual Brief** (Analogy + Interactive Concept Diagram + Bulbul Audio Spark + 8 Indian Comfort Languages), optionally unlock a **4-Step Full Deep Dive** with an inline *"Wait, why?"* tutor, and seal your knowledge with a **Mastery Quiz + Hinglish/Regional Voice Feynman Teach-Back** to earn your **`★ MASTERED ★`** stamp, XP, and Daily Streak.

---

## Powered by 5 Sarvam AI Models

| Sarvam AI Model | Role in BrainArcade |
| --- | --- |
| **`sarvam-105b`** | Generates Daily Sparks, 60-Second Visual Briefs + typed Interactive Concept Diagrams, 4-Step Full Deep Dives, Scenario Mastery Quizzes, and Voice Feynman conceptual grading (`0–10`). |
| **`sarvam-105b-conversations`** | Powers the low-latency inline **“Wait, why?” Micro-Tutor** in English, Hinglish, or regional Indian languages. |
| **`bulbul:v4-flash`** | Synthesizes crisp Indian-accent **MP3 Audio Sparks** matching the user's selected Comfort Language. |
| **`saaras:v4`** (`codemix`) | Transcribes 15–25s English / Hinglish / regional voice recordings for both **Voice Feynman Teach-Back** and **Home Hub Voice Topic Search**. |
| **`mayura:v1`** (`modern-colloquial`) | Translates Visual Briefs into Hindi, Tamil, Telugu, Bengali, Marathi, and Kannada on the fly while preserving technical terms. |

---

## Key Features

- **1-Click Live Demo Mode:** Explore instantly as **Aarav Sharma** (`6-day streak`, `420 XP`, `4 mastered stamps`, pre-cached *Consistent Hashing* lesson) or create a custom profile in 2 quick steps.
- **Home Hub + Voice Search + Skill Constellation:** Daily Spark with AI Shuffle, type or **speak any topic** (`saaras:v4`), interactive Skill Map, and Stamp Book.
- **60-Second Visual Brief:** Intuitive analogy + tappable **Interactive Concept Diagram** (`flow` / `cycle` / `compare`) + Real-World Hook + `ELI12 | Practical | Interview` style switcher + **Bulbul v4 Audio Spark** (`1x` / `1.25x`).
- **4-Step Full Deep Dive + Inline Tutor:** Interactive progress deck with worked examples, Common Pitfalls, Quick Cheat-Sheet, and an always-available *"Wait, why?"* tutor drawer.
- **Mastery Quiz + Voice Teach-Back Rescue:** 3 scenario-based MCQs + 15–25s Voice Feynman explanation (`saaras:v4`) → animated **`★ MASTERED ★`** stamp slam + confetti + XP & Streak persistence.
- **Mobile-First, Tablet-Native, Desktop-Crisp:** Neo-Brutalist Study Zine theme verified with zero horizontal overflow at `375px`, `768px`, and `1280px`.

---

## Tech Stack & SOLID Architecture

- **Frontend (`client/`):** React 19 · TypeScript (strict) · Vite · Tailwind CSS v4 · Framer Motion · Lucide React · `canvas-confetti`
- **Backend (`server/`):** Node.js · Express · TypeScript (strict) · Mongoose (MongoDB + automatic In-Memory fallback) · Zod · Multer · Official `sarvamai` SDK
- **Architecture:** Strict **SOLID** layered design (`routes → validators → controllers → services → repositories & segregated Sarvam providers`), wired via `server/src/container.ts`.

### Project Documentation
- [Product Requirements Document (`PRD.md`)](./PRD.md)
- [Technical Specification (`SPEC.md`)](./SPEC.md)
- [Implementation Plan & Progress Tracker (`plan.md`)](./plan.md)
- [System Architecture & SOLID Design (`docs/ARCHITECTURE.md`)](./docs/ARCHITECTURE.md)
- [REST API Reference (`docs/API.md`)](./docs/API.md)

---

## Local Quickstart

### 1. Prerequisites
- Node.js `v20+`
- A Sarvam AI API key (`SARVAM_API_KEY`)
- Optional: MongoDB Atlas URI (`MONGODB_URI`) — if omitted, BrainArcade automatically boots with an identical pre-seeded In-Memory repository!

### 2. Configure Environment
```bash
cp .env.example .env
# Fill in SARVAM_API_KEY (and optionally MONGODB_URI)
```

### 3. Install & Run
```bash
npm install
npm run dev
```
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:4000/api/health`

### 4. Production Build Check
```bash
npm run build
```
