# BrainArcade — System Architecture

> **Stack:** MERN + TypeScript (`React 19 + Vite + Tailwind CSS v4 + Framer Motion` · `Node.js + Express + Mongoose + Multer v2 + Zod + Helmet + Rate-Limit + Vitest + sarvamai@1.1.25`)  
> **Design Principles:** Clean layered architecture following **SOLID** principles, strict TypeScript (zero `any`), defense-in-depth security, and mobile/tablet/desktop responsiveness.

---

## 1. High-Level Request Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  React 19 SPA with History API URL Routing (`useAppRouter.ts`)              │
│  `/` Home Hub · `/paths` Explore & Regenerate · `/paths/:id` Track Syllabus │
│  `/topic/:title` Topic Studio (Brief, Simulator, Deep Dive 1x-2x Audio,     │
│      5 Arcade Mini-Games, Study Zine PNG, Dynamic 3-10 MCQ + Voice Quiz,    │
│      6-Model Tutor Drawer) · `/settings` Profile, Language/Quiz & BYOK Key  │
└───────────────────────────────┬─────────────────────────────────────────────┘
                                │ REST JSON / multipart/form-data (`credentials: 'include'`)
                                ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  Hardened Express API Gateway (`server/src/app.ts`)                         │
│  Helmet · Strict CLIENT_URL CORS · 100kb JSON cap · Tiered Rate Limiters    │
│  HMAC-SHA256 `ba_session` Auth · AES-256-GCM `ba_byok` ALS Key Context      │
│  Zod Request Validators (`validators/`) · Multer v2 Strict Audio Filter     │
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
│  IUserRepository                   │   │  ICurriculumProvider (`sarvam-105b`│
│  ITopicRepository                  │   │    + 6 Tutor v2 models)            │
│  IProgressRepository               │   │  ISpeechProvider (`bulbul:v4-flash`│
│                                    │   │    MP3 TTS, `saaras:v4` codemix)   │
│  Implementations:                  │   │  ITranslationProvider (`mayura:v1` │
│  • MongoRepositories (Atlas)       │   │    pure native + Hinglish adapter) │
│  • MemoryRepositories (fallback)   │   │                                    │
└────────────────────────────────────┘   └────────────────────────────────────┘
```

---

## 2. How SOLID Principles Are Enforced

| Principle | Implementation in BrainArcade |
| --- | --- |
| **S — Single Responsibility** | Every backend layer has one strict job: `routes/` map HTTP paths, `middleware/` enforce auth/rate limits/redaction, `validators/` enforce Zod contracts, `controllers/` handle `req`/`res`, `services/` run business logic, `repositories/` handle persistence, and `integrations/sarvam/` encapsulate Sarvam SDK calls. On the frontend, custom hooks (`useAppRouter`, `useAudioSpark`, `useVoiceRecorder`, `useTopicTranslation`, `useGameSfx`) isolate routing, audio, and caching from UI components. |
| **O — Open/Closed** | Languages, Sarvam model IDs, TTS speaker overrides, dynamic MCQ thresholds (`getMinMcqToPass`), XP/Streak scoring rules, and preset skills live in declarative registries (`server/src/config/constants.ts`, `client/src/config/constants.ts`). |
| **L — Liskov Substitution** | `MongoUserRepository`/`MemoryUserRepository`, `MongoTopicRepository`/`MemoryTopicRepository`, and `MongoProgressRepository`/`MemoryProgressRepository` implement identical interfaces (`repositories/interfaces.ts`). |
| **I — Interface Segregation** | Sarvam AI capabilities are split into three focused contracts (`ICurriculumProvider`, `ISpeechProvider`, `ITranslationProvider`) rather than one monolithic service. |
| **D — Dependency Inversion** | All services receive interfaces via constructor injection and are assembled in one composition root (`server/src/container.ts`), enabling clean unit tests (`33/33` Vitest passing). |

---

## 3. Nine Sarvam AI Models in Action

| Sarvam Model | Provider | Role in BrainArcade |
| --- | --- | --- |
| **`sarvam-105b`** | `SarvamCurriculumProvider` | Generates 3-Track Learning Paths, Daily Sparks, 60s Visual Briefs + interactive `IConceptDiagram`, dynamic 3–6 Step Deep Dives, 5 Arcade Mini-Games, Study Zine comics, dynamic 3–10 MCQs, Hinglish adaptation, and Voice Feynman grading. |
| **`sarvam-105b-think`** | `SarvamCurriculumProvider` | Deep step-by-step reasoning mode inside the inline Micro-Tutor. |
| **`sarvam-105b-conversations`** | `SarvamCurriculumProvider` | Ultra-fast low-latency default for the *"Wait, why?"* Micro-Tutor. |
| **`deepseekv4.1-flash-1214`** | `SarvamCurriculumProvider` | Selectable fast coding/math tutor model. |
| **`gemma4`** | `SarvamCurriculumProvider` | Selectable concise conceptual tutor model. |
| **`qwen38-27b`** | `SarvamCurriculumProvider` | Selectable structured analytical tutor model. |
| **`bulbul:v4-flash`** | `SarvamSpeechProvider` | Synthesizes crisp Indian-accent MP3 narration for Visual Briefs & Deep Dive steps (`1x`–`2x` playback with Auto-Next). |
| **`saaras:v4`** | `SarvamSpeechProvider` | Transcribes WebM/MP4 voice recordings in `codemix` mode for Voice Feynman Teach-Back and Voice Topic Search. |
| **`mayura:v1`** | `SarvamTranslationProvider` | Pure native script translation across Hindi, Tamil, Telugu, Bengali, Marathi, and Kannada. |

---

## 4. Security & Architectural Highlights

1. **Defense-in-Depth Auth & Zero Secret Leakage:** Signed `HttpOnly` `ba_session` cookies (HMAC-SHA256), strict ownership guards (`requireParamOwnership` / `requireBodyUserOwnership`) preventing IDOR, `helmet` security headers, strict `CLIENT_URL` CORS (`403 CORS_FORBIDDEN`), tiered `express-rate-limit` policies, `multer` v2 strict audio MIME/extension filtering (`5MB`), and log/error redaction (`logRedactor.ts`) so env vars, paths, or vendor credentials are never exposed.
2. **Encrypted BYOK Sarvam Key Vault (`keyVault.ts`):** If the shared server key is ever down or rate-limited, learners can add their own Sarvam API key under `/settings?tab=aiKey`. Keys are live-tested before acceptance, encrypted with **AES-256-GCM** (AAD-bound to `userId` + canonical base64url check) alongside a **SHA-256** fingerprint inside an `HttpOnly` `ba_byok` cookie, and scoped per-request via Node `AsyncLocalStorage` (`runWithSarvamApiKey`).
3. **Pure HiDPI HTML5 `<canvas>` PNG Exports:** Both the **3-Theme Shareable Learner Card Studio** (`profileCardCanvas.ts`) and **Study Zine Comic PNG Exporter** (`exportZinePng.ts`) render directly on HiDPI `<canvas>` (avoiding `html2canvas` Tailwind v4 `oklch()` issues).
4. **Daily Spark Streak Gating & Multi-Track Paths:** Completing Today's Daily Spark strictly drives the Daily Streak, while learners freely inspect (`/paths/:id`), switch, or regenerate (`/paths`) 3 tailored sequential Learning Paths without losing earned XP, Streaks, or Mastery Seals.
