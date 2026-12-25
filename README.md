# BrainArcade — Sarvam Year-End Hackathon

> **Track:** Resolution 04 — *Learn a New Skill*  
> **Live Showcase (GitHub Pages):** [https://404paras.github.io/hackathon/](https://404paras.github.io/hackathon/)  
> **Theme:** BrainArcade (Neo-Brutalist Study Zine)  
> **Stack:** React + TypeScript (Vite) · Node.js + Express + TypeScript · MongoDB (Mongoose) · Official `sarvamai` SDK

BrainArcade is an AI-native creative learning app that turns picking up any new skill into a daily visual & voice habit:

1. **Zero-Friction Start + 1-Click Live Demo Mode** — Onboard with your field/level/goal or jump straight in as a pre-built demo learner.
2. **60-Second Visual Brief ("Taste Test")** — Analogy + AI-generated visual diagram + real-world hook + **60s Audio Spark (`bulbul:v4-flash`)** + **1-click Indian Language / Hinglish Switcher (`mayura:v1`)**.
3. **Branching Depth** — Dive into an interactive **4-Step Full Deep Dive** (with an inline *"Wait, why?"* tutor powered by **`sarvam-105b-conversations`**) OR jump straight to proving mastery.
4. **Mastery Quiz + Voice "Teach It Back"** — Scenario MCQs + optional 15-second Hinglish/regional voice explanation graded via **`saaras:v4`** + **`sarvam-105b`** → earn **`★ MASTERED ★`** stamps, XP, and daily streaks!

## Documentation
- [`PRD.md`](./PRD.md) — Product Requirements Document
- [`SPEC.md`](./SPEC.md) — Technical Specification & API Contracts
- [`plan.md`](./plan.md) — SOLID Architecture & Phased Implementation Checkpoints

## Setup
```bash
cp .env.example .env
# Add your SARVAM_API_KEY (and optional MONGODB_URI) to .env
npm run install:all
npm run dev
```
