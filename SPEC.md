# Technical Specification — BrainArcade

**Version:** 1.0 (Hackathon MVP)  
**Track:** Sarvam Year-End Hackathon — Resolution 04 (*Learn a New Skill*)  
**Stack:** React + TypeScript (Vite) · Node.js + Express + TypeScript · MongoDB (Mongoose) · Official `sarvamai` SDK  
**Design Theme:** **BrainArcade** (Neo-Brutalist Study Zine)

---

## 1. System Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  CLIENT (React 19 + TypeScript + Vite + Tailwind v4)                    │
│  ├── OnboardingPage (Signup + 1-Click Live Demo Persona)                │
│  ├── HomeHubPage (Daily Spark + Custom Topic Bar + Skill Map + Stamps)  │
│  └── TopicStudioPage                                                    │
│       ├── Visual Brief (Analogy + Mermaid/SVG Diagram + Hook)           │
│       ├── AudioSparkPlayer (Base64 WAV playback + animated waveform)    │
│       ├── Full Deep Dive (4 interactive steps + Style Switcher)         │
│       ├── TutorDrawer ("Wait, why?" contextual chat)                    │
│       └── Mastery Quiz (3 MCQs + MediaRecorder Voice Feynman Bonus)     │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ REST JSON / Multipart Audio (`/api/*`)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  SERVER (Node.js + Express + TypeScript)                                │
│  ├── Express Routes + Zod Request Validation + Multer (Audio buffer)    │
│  ├── SarvamService (`sarvamai` npm SDK — API key strictly server-side)  │
│  │    ├── sarvam-105b                (Brief, Deep Dive, Quiz, Grader)   │
│  │    ├── sarvam-105b-conversations  (Inline "Wait, why?" tutor)        │
│  │    ├── bulbul:v4-flash            (60-Second Audio Spark TTS)        │
│  │    ├── saaras:v4                  (Voice "Teach It Back" STT)        │
│  │    └── mayura:v1 / sarvam-translate:v1 (Comfort Language Switcher)   │
│  └── DataStore Abstraction                                              │
│       ├── Primary: MongoDB Atlas via Mongoose (`MONGODB_URI` set)       │
│       └── Fallback: In-Memory Store (`MONGODB_URI` blank in local dev)  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │
                                    ▼
                  MongoDB Atlas (`users`, `topics`, `userProgress`)
                  + Sarvam AI Cloud (`https://api.sarvam.ai`)
```

### Repository Structure
```text
sarvan-hackathon/
├── .env                    # Root env (SARVAM_API_KEY, MONGODB_URI) — gitignored
├── .env.example            # Template for contributors & deployment
├── .gitignore
├── package.json            # Root scripts (`npm run dev` runs server + client)
├── PRD.md                  # Product Requirements Document
├── SPEC.md                 # This Technical Specification
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── index.ts                # Express app bootstrap & middleware
│       ├── config/
│       │   ├── env.ts              # Loads root `.env` & `server/.env`
│       │   └── db.ts               # Mongoose connection + fallback flag
│       ├── models/
│       │   ├── User.ts             # Mongoose User schema
│       │   ├── Topic.ts            # Mongoose Topic cache schema
│       │   └── UserProgress.ts     # Mongoose Progress/Mastery schema
│       ├── data/
│       │   ├── store.ts            # Unified DB/In-Memory repository
│       │   └── demoSeed.ts         # Pre-built "Aarav Sharma" demo persona
│       ├── services/
│       │   └── sarvamService.ts    # Official `sarvamai` SDK wrapper
│       └── routes/
│           ├── auth.ts
│           ├── dashboard.ts
│           ├── topics.ts
│           ├── tutor.ts
│           ├── sarvam.ts
│           └── progress.ts
└── client/
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts              # Proxies `/api` -> `http://localhost:4000`
    ├── index.html                  # Loads Space Grotesk, DM Sans, JetBrains Mono
    └── src/
        ├── main.tsx
        ├── index.css               # BrainArcade Neo-Brutalist tokens & utilities
        ├── types/index.ts          # Shared frontend TypeScript interfaces
        ├── api/client.ts           # Typed fetch wrapper for `/api/*`
        ├── components/
        │   ├── Navbar.tsx
        │   ├── SkillMap.tsx
        │   ├── DiagramRenderer.tsx
        │   ├── AudioSparkPlayer.tsx
        │   ├── TutorDrawer.tsx
        │   ├── VoiceFeynmanCard.tsx
        │   └── MasteryStampModal.tsx
        └── pages/
            ├── OnboardingPage.tsx
            ├── HomeHubPage.tsx
            └── TopicStudioPage.tsx
```

---

## 2. Environment & Persistence Strategy

### Environment Variables (`server/src/config/env.ts`)
| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `SARVAM_API_KEY` | Yes (for live AI) | `""` | Sarvam AI API subscription key (never sent to client) |
| `MONGODB_URI` | Optional in dev, Recommended in prod | `""` | MongoDB connection string (Atlas or local) |
| `PORT` | No | `4000` | Backend HTTP port |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin for frontend |

### Dual-Mode DataStore (`server/src/data/store.ts`)
- On startup, `connectDB()` checks `MONGODB_URI`:
  - **If non-empty:** Connects via Mongoose (`mongoose.connect(uri)`). All repository reads/writes hit MongoDB collections (`users`, `topics`, `userprogresses`).
  - **If empty or unreachable in local dev:** Logs a clear warning (`[DB] MONGODB_URI not set — running with in-memory store`) and transparently uses in-memory `Map` collections seeded with the Demo Persona.
- Switching from in-memory dev to MongoDB Atlas requires **zero code changes**—just setting `MONGODB_URI` in `.env` and restarting.

---

## 3. Data Schemas (MongoDB / TypeScript Models)

### 3.1 `User`
```ts
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';
export type SupportedLang =
  | 'en-IN'
  | 'hinglish'
  | 'hi-IN'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'kn-IN';

export interface IUser {
  id: string;
  name: string;
  email: string;              // unique, lowercased
  isDemo: boolean;
  fieldOfStudy: string;       // e.g., "Computer Science", "Finance"
  level: SkillLevel;
  goal: string;               // e.g., "Crack interviews", "Build projects"
  preferredLang: SupportedLang;
  streakCount: number;
  lastActiveDate: string | null; // YYYY-MM-DD (IST/UTC date string)
  totalXp: number;
  dailySparkTitle?: string;
  dailySparkDate?: string;    // YYYY-MM-DD
  createdAt: string;
}
```

### 3.2 `Topic` (AI Generation Cache)
Keyed uniquely by `(slug, level, style)` so repeated visits and translations do not burn extra Sarvam credits.
```ts
export type LearningStyle = 'eli12' | 'practical' | 'interview';

export interface IDiagramNode {
  id: string;
  label: string;
  detail: string;
  role: 'start' | 'process' | 'highlight' | 'outcome';
}

export interface IDiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface IConceptDiagram {
  layout: 'flow' | 'cycle' | 'compare';
  caption: string;
  nodes: IDiagramNode[];        // 4-6 interactive clickable nodes
  edges: IDiagramEdge[];
}

export interface ITopicBrief {
  subtitle: string;
  estimatedSeconds: number;     // ~60
  analogyTitle: string;
  analogy: string;
  diagram: IConceptDiagram;     // Zero-failure interactive Neo-Brutalist visual diagram
  realWorldHook: string;
  audioScript: string;          // Crisp 85-100 word spoken script for Bulbul TTS (MP3)
  relatedTopics: string[];      // 2-3 connected Skill Map nodes
}

export interface ITopicDeepDive {
  steps: {
    stepNumber: number;
    title: string;
    explanation: string;
    example: string;
    keyTakeaway: string;
  }[];                          // Always 4 steps
  commonPitfalls: string[];
  cheatSheet: string[];
}

export interface IQuizQuestion {
  id: string;
  scenario: string;
  options: [string, string, string, string];
  correctIndex: number;         // 0-3
  explanation: string;
}

export interface ITopicQuiz {
  questions: IQuizQuestion[];   // Always 3 adaptive scenario MCQs
  feynmanPrompt: string;        // 15-sec voice "Explain it back" prompt
  expectedConcepts: string[];   // 3-4 key concepts used to grade voice answer
}

export interface ITopic {
  id: string;
  slug: string;
  title: string;
  field: string;
  level: SkillLevel;
  style: LearningStyle;
  brief?: ITopicBrief;
  deepDive?: ITopicDeepDive;
  quiz?: ITopicQuiz;
  translations: Record<string, {
    brief?: Partial<ITopicBrief>;
    deepDive?: Partial<ITopicDeepDive>;
  }>;
  createdAt: string;
}
```

### 3.3 `UserProgress`
```ts
export type ProgressStatus = 'brief_viewed' | 'deep_dive_viewed' | 'mastered';

export interface IUserProgress {
  id: string;
  userId: string;
  topicSlug: string;
  topicTitle: string;
  status: ProgressStatus;
  mcqScore: number | null;        // 0..3
  mcqTotal: number;               // 3
  voiceScore: number | null;      // 0..10
  voiceTranscript: string | null;
  voiceFeedback: string | null;
  xpEarned: number;
  masteredAt: string | null;
  updatedAt: string;
}
```

---

## 4. REST API Contract (`/api/*`)

All endpoints return JSON. Error responses follow `{ error: string, code?: string }`.

### 4.1 Auth & Profile
- **`POST /api/auth/onboard`**
  - **Body:** `{ name, email, fieldOfStudy, level, goal, preferredLang }` (validated with Zod)
  - **Behavior:** Upserts user by email; returns `{ user }`.
- **`POST /api/auth/demo`**
  - **Body:** `{ reset?: boolean }`
  - **Behavior:** Ensures the pre-seeded **Aarav Sharma** demo persona exists (6-day streak, 420 XP, 4 mastered System Design topics + pre-cached `"Consistent Hashing"` Daily Spark). If `reset: true`, restores initial demo state. Returns `{ user }`.
- **`PATCH /api/auth/profile/:userId`**
  - **Body:** `{ preferredLang?, level?, fieldOfStudy?, goal? }`
  - **Behavior:** Updates user preferences (e.g., when switching language in Navbar). Returns `{ user }`.

### 4.2 Dashboard & Daily Spark
- **`GET /api/dashboard/:userId`**
  - **Response:**
    ```json
    {
      "user": { "...IUser" },
      "dailySpark": {
        "title": "Consistent Hashing",
        "slug": "consistent-hashing",
        "teaser": "How Spotify & Discord scale servers without wiping cache.",
        "estimatedSeconds": 60,
        "tags": ["System Design", "Visual Brief", "Audio Spark"]
      },
      "progress": [ "...IUserProgress[]" ],
      "skillMap": {
        "nodes": [
          { "slug": "load-balancer", "title": "Load Balancer", "status": "mastered" },
          { "slug": "consistent-hashing", "title": "Consistent Hashing", "status": "active" },
          { "slug": "database-sharding", "title": "Database Sharding", "status": "locked" }
        ],
        "edges": [{ "from": "caching", "to": "consistent-hashing" }]
      },
      "stats": {
        "masteredCount": 4,
        "quizAccuracy": 92,
        "streakCount": 6,
        "totalXp": 420
      }
    }
    ```
- **`POST /api/topics/daily`**
  - **Body:** `{ userId: string, shuffle?: boolean, excludeTitles?: string[] }`
  - **Behavior:** Calls `sarvam-105b` to generate a fresh personalized Daily Spark for the user's `fieldOfStudy`, `level`, and `goal`, avoiding already-mastered topics. Returns `{ dailySpark }`.

### 4.3 Topic Learning Engine
- **`POST /api/topics/brief`**
  - **Body:** `{ userId: string, topicTitle: string, style?: 'eli12' | 'practical' | 'interview', forceRegenerate?: boolean }`
  - **Behavior:**
    1. Checks `Topic` cache by `(slug, user.level, style)`.
    2. If missing, calls `sarvam-105b` to generate strict JSON matching `ITopicBrief` (including clean Mermaid `flowchart LR` / `flowchart TD` code + `visualNodes` fallback + `audioScript`).
    3. Records `brief_viewed` in `UserProgress` if not already `mastered`.
    4. Returns `{ topic, progress }`.
- **`POST /api/topics/deep-dive`**
  - **Body:** `{ userId: string, topicTitle: string, style?: 'eli12' | 'practical' | 'interview' }`
  - **Behavior:** Checks cache; if missing, calls `sarvam-105b` to generate `ITopicDeepDive` (4 interactive steps, pitfalls, cheat-sheet). Updates status to `deep_dive_viewed` (unless already `mastered`). Returns `{ deepDive }`.
- **`POST /api/topics/quiz`**
  - **Body:** `{ userId: string, topicTitle: string, style?: 'eli12' | 'practical' | 'interview' }`
  - **Behavior:** Checks cache; if missing, calls `sarvam-105b` to generate `ITopicQuiz` (3 scenario MCQs + 1 Feynman voice prompt + expected concepts). Returns `{ quiz }`.

### 4.4 Inline Micro-Tutor
- **`POST /api/tutor/chat`**
  - **Body:** `{ topicTitle: string, level: SkillLevel, language: SupportedLang, history: { role: 'user' | 'assistant', content: string }[], question: string }`
  - **Behavior:** Calls `sarvam-105b-conversations` (low-latency conversational variant) with a concise tutor system prompt (max ~120 words, intuitive analogy, supports Hinglish/selected language). Returns `{ reply: string }`.

### 4.5 Sarvam Speech & Translation Endpoints
- **`POST /api/sarvam/tts`**
  - **Body:** `{ text: string, languageCode: SupportedLang }`
  - **Behavior:**
    - Maps `hinglish` → `hi-IN` (or `en-IN` with code-mix default speaker `shubh_enhi_ads`).
    - Calls `client.textToSpeech.convert({ model: "bulbul:v4-flash", text, language_code, speaker })`.
    - Joins `response.audios` base64 chunks and returns `{ audioBase64: string, mimeType: "audio/wav" }`.
- **`POST /api/sarvam/stt-grade`**
  - **Content-Type:** `multipart/form-data`
  - **Fields:** `audio` (file blob from browser `MediaRecorder`), `topicTitle`, `feynmanPrompt`, `expectedConcepts` (JSON array), `language`
  - **Behavior:**
    1. Transcribes audio via `client.speechToText.transcribe({ file, model: "saaras:v4", mode: "codemix" })`.
    2. Passes transcript + `expectedConcepts` to `sarvam-105b` to grade conceptual understanding.
    3. Returns `{ transcript: string, score: number, feedback: string, strength: string, missingPoint: string }`.
- **`POST /api/sarvam/translate`**
  - **Body:** `{ texts: string[], targetLang: SupportedLang }`
  - **Behavior:**
    - If `targetLang === 'en-IN'`, returns original texts.
    - If `targetLang === 'hinglish'`, uses `sarvam-105b-conversations` (or `mayura:v1` with `mode: "code-mixed"`) to produce natural conversational Hinglish keeping technical terms in English.
    - For Indian languages (`hi-IN`, `ta-IN`, `te-IN`, `bn-IN`, `mr-IN`, `kn-IN`), calls `client.text.translate({ input, source_language_code: "en-IN", target_language_code: targetLang, model: "mayura:v1", mode: "modern-colloquial" })` concurrently with `Promise.all` (auto-chunking if any string > 900 chars).
    - Returns `{ translatedTexts: string[] }`.

### 4.6 Quiz Completion & Streak Engine
- **`POST /api/progress/complete`**
  - **Body:** `{ userId, topicSlug, topicTitle, mcqScore, mcqTotal, voiceScore?, voiceTranscript?, voiceFeedback? }`
  - **Mastery Rule:**
    - Passed if `mcqScore >= 2` (out of 3) OR `(voiceScore !== null && voiceScore >= 7)`.
  - **XP Calculation:**
    - Base Mastery XP: `mcqScore * 20` + `30` (completion bonus)
    - Voice Feynman Bonus: `voiceScore ? Math.round(voiceScore * 4) : 0` (up to +40 XP)
  - **Streak Rule:**
    - Compare `user.lastActiveDate` with today (`YYYY-MM-DD`):
      - If same day: keep `streakCount` unchanged.
      - If yesterday: `streakCount += 1`.
      - Otherwise: `streakCount = 1`.
  - **Response:** `{ passed: boolean, xpEarned: number, streakIncremented: boolean, user: IUser, progress: IUserProgress }`.

---

## 5. Sarvam AI SDK Implementation Rules (`sarvamService.ts`)

1. **Client Initialization:**
   ```ts
   import { SarvamAIClient } from 'sarvamai';
   const client = new SarvamAIClient({
     apiSubscriptionKey: env.SARVAM_API_KEY,
     timeoutInSeconds: 45,
     maxRetries: 2,
   });
   ```
2. **Exact Verified Model IDs & Live-Tested Params:**
   - Curriculum / Brief / Deep Dive / Quiz / Grader: `sarvam-105b` via `client.chat.completionsV2(...)` with **`reasoning_effort: "none"`** + **`response_format: { type: "json_object" }`** (~1.8–2.2s, zero wasted reasoning tokens).
   - Inline Micro-Tutor & Romanized Hinglish: `sarvam-105b-conversations` via `client.chat.completionsV2(...)` (~0.6s).
   - Audio Spark (TTS): `bulbul:v4-flash` with **`output_audio_codec: "mp3"`** via `client.textToSpeech.convert(...)` (~1.0s, 3.5× smaller than WAV, narrates in user's selected Comfort Language).
   - Voice Feynman & Voice Topic Search (STT): `saaras:v4` (`mode: "codemix"`) via `client.speechToText.transcribe(...)` (accepts browser WebM/MP4/WAV, capped at 25s in UI safely under 30s REST limit).
   - Language Switcher (Translate): `mayura:v1` (`mode: "modern-colloquial"`) via `client.text.translate(...)` (~0.85s).
3. **Structured JSON Reliability:**
   - Every `sarvam-105b` JSON call uses `reasoning_effort: "none"` + `response_format: { type: "json_object" }`, plus a shared `extractJson<T>(rawContent)` fallback sanitizer with 1 automatic retry.
4. **Interactive Neo-Brutalist Visual Diagrams (Zero Syntax Errors):**
   - Instead of fragile raw Mermaid syntax, `sarvam-105b` outputs a typed `IConceptDiagram` (`layout: "flow" | "cycle" | "compare"`, clickable `nodes[]`, `edges[]`).
   - Rendered as a responsive Neo-Brutalist interactive visual (vertical touch-friendly flow on mobile, horizontal/ring diagram on tablet & desktop) where tapping any node highlights its detail card.
5. **Responsive Mobile-First & Tablet-Native Standards:**
   - All layouts engineered mobile-first across **Phones (`360px–639px`)**, **Tablets (`640px–1023px`)**, and **Desktops (`1024px+`)** with zero horizontal overflow (`overflow-x: hidden`).
   - Touch-friendly interactive targets (`min-height: 44px`), adaptive Navbar (compact mobile header + bottom-friendly drawers), sticky mobile CTA bars on Visual Brief & Quiz, full-screen slide-up `TutorDrawer` on phones (`sm:max-w-md` side drawer on tablet/desktop), and responsive SVG/card visual diagrams.
5. **Error Handling:**
   - `402` → `{ error: "Sarvam AI credits exhausted. Please check your Sarvam dashboard.", code: "SARVAM_CREDITS" }`
   - `401/403` → `{ error: "Invalid Sarvam API key in .env.", code: "SARVAM_AUTH" }`
   - `429` → `{ error: "Sarvam rate limit hit—please retry in a few seconds.", code: "SARVAM_RATE_LIMIT" }`

---

## 6. Frontend UX & Component Specification

### 6.1 Navigation & State
- Single-page React app managed cleanly with lightweight view state (`onboarding` | `home` | `topic`) persisted in `localStorage` (`brainarcade_user_id`), so refreshing the page keeps the user logged in.
- Changing the **Comfort Language** in `Navbar.tsx` updates the user profile AND triggers on-demand translation of the currently visible Brief/Deep Dive cards (cached in state per language).

### 6.2 Core Pages & Components
1. **`OnboardingPage.tsx`:**
   - Split Neo-Brutalist layout:
     - Left white card: 2-step form (Name + Email → Field chips + Custom field + Level + Goal + Language).
     - Right electric-yellow (`#FFE866`) card: **"🎮 Try Live Demo (No Signup)"** showing Aarav's preview stats (`6d Streak`, `420 XP`, `4 Mastered`) and 1-click entry.
2. **`HomeHubPage.tsx`:**
   - Greeting header + `"Teach Me Anything"` chunky search bar with instant topic suggestion pills.
   - **Today's Daily Spark** highlight card (`#FFE866`) with `Open Visual Brief →` and `↻ Shuffle Spark`.
   - **Interactive Skill Map (`SkillMap.tsx`)** showing mastered (Mint `#A7F3D0`), active (Coral `#FF6B4A`), and upcoming suggested nodes (clickable to launch any topic!).
   - **Mastery Stamp Book** listing completed topics with score badges (`3/3 MCQ`, `Voice 9/10`, `★ MASTERED`).
3. **`TopicStudioPage.tsx`:**
   - Top segmented arcade tabs: `1. 60s Visual Brief` · `2. Full Deep Dive (4 Steps)` · `3. Mastery Quiz`.
   - **Stage 1 — Visual Brief:**
     - Style switcher pills (`ELI12`, `Practical`, `Interview`).
     - `AudioSparkPlayer.tsx`: Calls `/api/sarvam/tts`, plays `bulbul:v4-flash` audio with animated bars, play/pause, and progress time.
     - 3-part visual layout: Analogy Card + `DiagramRenderer.tsx` (Mermaid/SVG) + Real-World Hook Card.
     - Sticky Decision Bar: `📖 Study in Full (4 Steps)` vs `✓ I'm Confident → Take Mastery Quiz`.
   - **Stage 2 — Full Deep Dive:**
     - Stepper navigation (`Step 1 / 4` → `Step 4 / 4`) with chunky Neo-Brutalist progress meter, worked examples, Pitfalls card, and Cheat-Sheet card.
     - CTA at Step 4: `Ready to Stamp It → Take Mastery Quiz ✓`.
   - **Stage 3 — Mastery Quiz:**
     - Left column: 3 interactive scenario MCQs with instant explanations & score tally.
     - Right column: `VoiceFeynmanCard.tsx` (Mic recording button → live timer → sends audio to `/api/sarvam/stt-grade` → shows Hinglish/regional transcript + `/10` clarity badge + feedback).
     - Bottom CTA: `Submit & Stamp Mastery ★` → calls `/api/progress/complete` → opens `MasteryStampModal.tsx` with animated `★ MASTERED ★` slam + `canvas-confetti` + next recommended topics.
   - **Floating `TutorDrawer.tsx`:** Always available on Brief & Deep Dive (`"Wait, why? Ask AI Tutor"`) powered by `sarvam-105b-conversations`.

---

## 7. BrainArcade Visual Design Tokens (`client/src/index.css`)

```css
:root {
  --bg: #FFFDF5;
  --surface: #FFFFFF;
  --yellow: #FFE866;
  --coral: #FF6B4A;
  --coral-soft: #FFE1D9;
  --mint: #A7F3D0;
  --mint-dark: #059669;
  --lavender: #DDD6FE;
  --lavender-dark: #7C3AED;
  --ink: #111111;
  --muted: #4A4A4A;
}
```
- **Notebook Grid Canvas:** `28px × 28px` subtle `rgba(17,17,17,0.05)` graph lines over `#FFFDF5`.
- **Neo-Brutalist Utility Classes:**
  - `.arcade-card`: `border: 2.5px solid #111111; box-shadow: 5px 5px 0 #111111; border-radius: 14px;`
  - `.arcade-btn`: `border: 2.5px solid #111111; box-shadow: 3px 3px 0 #111111; border-radius: 10px;` with active press `translate(2px, 2px); box-shadow: 1px 1px 0 #111111;`
  - `.arcade-badge`: `JetBrains Mono`, uppercase, crisp border.

---

## 8. Demo Mode Pre-Seed (`demoSeed.ts`)

Pre-loaded so anyone clicking **"Try Live Demo"** sees a rich, living app immediately:
- **User:** `Aarav Sharma` (`aarav.demo@brainarcade.app`), Field: `Computer Science — System Design`, Level: `intermediate`, Goal: `Crack system design interviews`, Streak: `6 days`, XP: `420`, Language: `en-IN`.
- **4 Mastered Topics:** `Load Balancers`, `Redis Caching`, `CDN Edge Networks`, `Rate Limiting`.
- **Pre-cached Daily Spark:** `Consistent Hashing` (with a full pre-built Brief, Deep Dive, and Quiz cached so first click is instant—while clicking *"Shuffle"* or typing any custom topic calls live `sarvam-105b`!).

---

## 9. Verification & Acceptance Checklist

1. **TypeScript Build:** Both `npm run build --prefix server` and `npm run build --prefix client` succeed with zero errors.
2. **Backend Health:** `GET /api/health` returns `{ status: "ok", sarvamConfigured: true, dbMode: "mongodb" | "memory" }`.
3. **Live Sarvam Smoke Tests:**
   - `POST /api/topics/brief` generates a valid JSON Visual Brief + Mermaid diagram via `sarvam-105b`.
   - `POST /api/sarvam/tts` returns playable base64 WAV audio via `bulbul:v4-flash`.
   - `POST /api/sarvam/translate` translates cards to Hindi (`hi-IN`) / Hinglish via `mayura:v1`.
   - `POST /api/tutor/chat` responds via `sarvam-105b-conversations`.
   - `POST /api/sarvam/stt-grade` transcribes recorded voice via `saaras:v4` and grades via `sarvam-105b`.
4. **End-to-End Flow:** Demo Mode → Open Brief → Play Audio Spark → Switch Language → Study Deep Dive → Ask Tutor → Pass Quiz + Voice Bonus → Stamp `★ MASTERED ★` → Streak & XP increment on Home Hub.
