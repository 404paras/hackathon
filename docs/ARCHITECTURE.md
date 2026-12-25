# BrainArcade — System Architecture

> **Stack:** MERN + TypeScript (`React 19 + Vite + Tailwind CSS v4 + Framer Motion` · `Node.js + Express + Mongoose + Zod + sarvamai@1.1.25`)  
> **Design Principles:** Clean layered architecture following **SOLID** principles with strict TypeScript (zero `any`).

---

## 1. High-Level Request Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  React Client (Mobile 360px+ · Tablet 640px+ · Desktop 1024px+)             │
│  Onboarding · Home Hub (Daily Spark + Voice Search + Skill Map)             │
│  Topic Studio (60s Brief + Interactive Diagram + Audio Spark + Deep Dive    │
│               + "Wait, why?" Tutor Drawer + Mastery Quiz + Voice Feynman)   │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │ REST JSON / multipart/form-data (`/api/*`)
                                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  Express API Gateway (`server/src/app.ts`)                                  │
│  Routes (`routes/`) ─▶ Zod Middleware (`validators/`, `middleware/`)        │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  Thin Controllers (`controllers/`) ─▶ Business Services (`services/`)       │
│  AuthService · DashboardService · TopicService · TutorService               │
│  SpeechService · ProgressService                                            │
│  (Wired via Composition Root: `server/src/container.ts`)                    │
└───────────────┬───────────────────────────────────────┬─────────────────────┘
                │                                       │
                ▼                                       ▼
┌────────────────────────────────────┐   ┌────────────────────────────────────┐
│  Segregated Repositories (LSP)     │   │  Segregated Sarvam Providers (ISP) │
│  IUserRepository                   │   │  ICurriculumProvider (`105b`,      │
│  ITopicRepository                  │   │    `105b-conversations`)           │
│  IProgressRepository               │   │  ISpeechProvider (`bulbul:v4-flash`│
│                                    │   │    MP3 TTS, `saaras:v4` codemix)   │
│  Implementations:                  │   │  ITranslationProvider (`mayura:v1` │
│  • MongoRepositories (MongoDB)     │   │    + Hinglish adapter)             │
│  • MemoryRepositories (fallback)   │   │                                    │
└────────────────────────────────────┘   └────────────────────────────────────┘
```

---

## 2. How SOLID Principles Are Enforced

| Principle | Implementation in BrainArcade |
| --- | --- |
| **S — Single Responsibility** | Every backend layer has one strict job: `routes/` map HTTP paths, `validators/` enforce Zod contracts, `controllers/` handle `req`/`res`, `services/` run business logic, `repositories/` handle persistence, and `integrations/sarvam/` encapsulate Sarvam SDK calls. On the frontend, custom hooks (`useAudioSpark`, `useVoiceRecorder`, `useTopicTranslation`) isolate browser media & caching concerns from UI components. |
| **O — Open/Closed** | Languages, Sarvam model IDs, TTS speaker overrides, XP/Streak scoring rules, and preset topic skills live in declarative registries (`server/src/config/constants.ts`, `client/src/config/constants.ts`). Adding a new Indian language or learning style requires adding a single config entry without modifying service logic. |
| **L — Liskov Substitution** | `MongoUserRepository`/`MemoryUserRepository`, `MongoTopicRepository`/`MemoryTopicRepository`, and `MongoProgressRepository`/`MemoryProgressRepository` implement identical interfaces (`repositories/interfaces.ts`). Services work identically against MongoDB Atlas or local in-memory storage. |
| **I — Interface Segregation** | Sarvam AI capabilities are split into three focused contracts (`ICurriculumProvider`, `ISpeechProvider`, `ITranslationProvider`) rather than one bloated `SarvamService`. For example, `TutorService` only depends on `ICurriculumProvider`. |
| **D — Dependency Inversion** | All services receive interfaces via constructor injection and are assembled in one composition root (`server/src/container.ts`), keeping business logic decoupled from Mongoose and the `sarvamai` SDK. |

---

## 3. Five Sarvam AI Models in Action

| Sarvam Model | Endpoint / Provider | Role in BrainArcade |
| --- | --- | --- |
| **`sarvam-105b`** | `SarvamCurriculumProvider` (`reasoning_effort: "none"`, `response_format: { type: "json_object" }`) | Generates Daily Sparks, 60-Second Visual Briefs with typed `IConceptDiagram` JSON, 4-Step Deep Dives, Scenario Mastery Quizzes, and Voice Feynman conceptual grading (0–10). |
| **`sarvam-105b-conversations`** | `SarvamCurriculumProvider` | Powers the low-latency (~0.6s) inline *"Wait, why?"* Micro-Tutor in English, Hinglish, or regional Indian languages, and serves as a fallback for structured JSON generation. |
| **`bulbul:v4-flash`** | `SarvamSpeechProvider` (`output_audio_codec: "mp3"`) | Synthesizes crisp, natural 30–45 second Indian-accent Audio Sparks (~60–120 KB MP3) matching the learner's selected language. |
| **`saaras:v4`** | `SarvamSpeechProvider` (`mode: "codemix"`) | Transcribes up to 25-second WebM/MP4 voice recordings in mixed English/Hinglish/regional languages for both **Voice Feynman Teach-Back** and **Home Hub Voice Topic Search**. |
| **`mayura:v1`** | `SarvamTranslationProvider` (`mode: "modern-colloquial"`) | Translates Visual Briefs cleanly into Hindi, Tamil, Telugu, Bengali, Marathi, and Kannada while preserving technical terminology. |

---

## 4. Key Architectural Decisions

1. **Typed Interactive `IConceptDiagram` over Raw Mermaid Strings:** LLM-generated Mermaid text can occasionally break syntax. Instead, `sarvam-105b` outputs a strongly typed `IConceptDiagram` (`layout: 'flow' | 'cycle' | 'compare'`, clickable `nodes[]`, `edges[]`), rendered by `DiagramRenderer.tsx` into a responsive, interactive Neo-Brutalist diagram (vertical tap-to-inspect flow on phones, horizontal/cycle layout on tablet & desktop).
2. **Cache-First Topic Generation:** Every generated Brief, Deep Dive, and Quiz is cached in MongoDB keyed by `(slug, level, style)` so repeat views and Demo Persona topics load instantaneously.
3. **25-Second Voice Recording Cap:** `useVoiceRecorder.ts` supports Chrome/Firefox (`audio/webm`) and Safari (`audio/mp4`) with an automatic 25-second cap so recordings always stay cleanly inside `saaras:v4`'s 30-second REST transcription limit.
4. **Mobile-First, Tablet-Native Responsiveness:** Verified at `375px`, `768px`, and `1280px` with zero horizontal scroll, `>= 44px` touch targets, sticky mobile Decision Bar on Visual Briefs, and a full-height slide-up mobile sheet for `TutorDrawer`.
