# Implementation Plan & Checkpoints — BrainArcade

**Project:** BrainArcade — AI-Native Creative Learning Arcade  
**Hackathon:** Sarvam Year-End Hackathon (Dec 25 – Dec 30 · Track: Resolution 04 — *Learn a New Skill*)  
**References:** `PRD.md` (Product Requirements) · `SPEC.md` (Technical Specification)  
**Stack:** React + TypeScript (Vite) · Node.js + Express + TypeScript · MongoDB (Mongoose + In-Memory Fallback) · Official `sarvamai` SDK

---

## Engineering Principles & Architecture Standards

BrainArcade is designed to be **scalable, maintainable, reusable, and easy for any developer to understand** while shipping fast for the hackathon:

### 1. SOLID Principles Applied Practically
- **S — Single Responsibility Principle (SRP):**
  - **Backend layers strictly separated:** `routes/` (wiring) → `validators/` (Zod schemas) → `controllers/` (HTTP I/O) → `services/` (business rules) → `repositories/` (persistence) & `integrations/sarvam/` (AI SDK adapters).
  - **Frontend split into:** reusable UI primitives (`components/ui/`), domain features (`features/`), reusable stateful hooks (`hooks/`), and modular API clients (`services/api/`).
- **O — Open/Closed Principle (OCP):**
  - Learning styles (`eli12`, `practical`, `interview`), supported Indian languages (`LANGUAGE_CONFIG`), and XP/mastery rules (`GAMIFICATION_CONFIG`) live in declarative config maps. Adding a new language, style, or bonus requires adding one config entry—not editing core service logic.
- **L — Liskov Substitution Principle (LSP):**
  - `MongoUserRepository` / `InMemoryUserRepository` (and Topic/Progress equivalents) strictly honor the same repository interfaces. Switching from In-Memory dev mode to MongoDB Atlas changes zero business logic.
- **I — Interface Segregation Principle (ISP):**
  - Small, focused interfaces instead of god-classes:
    - Storage: `IUserRepository`, `ITopicRepository`, `IProgressRepository`
    - AI Providers: `ICurriculumProvider`, `ISpeechProvider`, `ITranslationProvider`
  - Each service receives *only* the exact interface(s) it needs.
- **D — Dependency Inversion Principle (DIP):**
  - Services depend on TypeScript interfaces, injected via constructors and wired in a single composition root (`server/src/container.ts`). Makes mocking, testing, and future swaps effortless.

### 2. Clean Code, Responsive & Reliability Best Practices
- **Mobile-First, Tablet-Native, Desktop-Crisp Responsive Design:**
  - Every page & component is engineered mobile-first across **Phones (`360px–639px`)**, **Tablets (`640px–1023px`)**, and **Desktops (`1024px+`)** with **zero horizontal overflow** (`overflow-x: hidden`).
  - **Touch-Native Ergonomics:** Minimum `44px × 44px` tap targets on all buttons, option cards, pills, and audio/mic controls (`viewport-fit=cover` safe-area support for iOS/Android).
  - **Adaptive Navigation & Drawers:** Compact mobile Navbar (scrollable/clean quick switcher), sticky bottom CTA Decision Bar on mobile Brief & Quiz screens, and full-screen bottom-sheet `TutorDrawer` on phones (`sm:max-w-md` side drawer on tablet/desktop).
  - **Responsive Concept Diagrams & Skill Map:** Structured interactive `IConceptDiagram` renders as a vertical touch-tappable card flow on phones and an interactive multi-column / ring diagram on tablets & desktops (zero tiny unreadable text or broken Mermaid syntax).
- **Zero `any`:** Strict TypeScript (`strict: true`) across both `server/` and `client/`.
- **Declarative Validation:** Every API request validated with Zod via reusable `validateRequest(schema)` middleware.
- **Centralized Error Handling:** Custom `AppError` hierarchy + `asyncHandler` wrapper + single Express `errorHandler` middleware returning uniform `{ error, code, details? }` payloads.
- **Verified Live Sarvam Parameters:**
  - `sarvam-105b` uses `reasoning_effort: "none"` + `response_format: { type: "json_object" }` (~2s fast structured JSON, 0 wasted reasoning tokens).
  - `bulbul:v4-flash` uses `output_audio_codec: "mp3"` (~1s, 3.5× smaller than WAV, auto-speaks in chosen Comfort Language).
  - `saaras:v4` uses `mode: "codemix"` (accepts browser WebM/MP4/WAV; UI caps recordings at 25s safely under the 30s REST limit).
- **Credit-Safe AI Caching:** Topic Briefs, Deep Dives, Quizzes, and Translations are cached in the repository by `(slug, level, style)` before invoking Sarvam APIs.
- **Security Hygiene:** `SARVAM_API_KEY` stays strictly server-side; `.env` is gitignored; `multer` enforces audio file size limits (max 10 MB) and MIME checks.

### 3. Codebase Documentation Standards
- **JSDoc comments** on all public interfaces, service methods, reusable UI components, and custom hooks explaining *purpose, params, and return contracts*.
- **`README.md`** — Onboarding guide, features, Sarvam AI stack table, local setup, deployment guide.
- **`docs/ARCHITECTURE.md`** — System diagram, SOLID module boundaries, request lifecycle, and *"How to extend"* guide (adding a language, style, or Sarvam model).
- **`docs/API.md`** — Complete REST API reference with request/response JSON examples and error codes.

---

## Modular Directory Blueprint

### Backend (`server/src/`)
```text
server/src/
├── index.ts                        # App bootstrap & graceful shutdown
├── app.ts                          # Express app factory (testable)
├── container.ts                    # Dependency Injection composition root (DIP)
├── config/
│   ├── env.ts                      # Validated env config (loads root .env)
│   ├── db.ts                       # MongoDB Mongoose connector + fallback detector
│   └── constants.ts                # LANGUAGE_CONFIG, STYLE_CONFIG, GAMIFICATION_CONFIG (OCP)
├── types/
│   └── domain.ts                   # Pure domain types (IUser, ITopic, IUserProgress, etc.)
├── utils/
│   ├── AppError.ts                 # Typed operational error classes
│   ├── asyncHandler.ts             # Express async error forwarder
│   ├── jsonExtractor.ts            # Robust LLM JSON extractor & sanitizer
│   ├── slug.ts                     # Deterministic topic slug helper
│   └── date.ts                     # YYYY-MM-DD streak date utilities
├── middleware/
│   ├── validate.ts                 # Generic Zod validation middleware
│   └── errorHandler.ts             # Central HTTP error responder
├── validators/
│   ├── authValidators.ts
│   ├── topicValidators.ts
│   ├── sarvamValidators.ts
│   └── progressValidators.ts
├── models/                         # Mongoose schemas (MongoDB layer only)
│   ├── UserModel.ts
│   ├── TopicModel.ts
│   └── UserProgressModel.ts
├── repositories/                   # Data access layer (ISP + LSP)
│   ├── interfaces.ts               # IUserRepository, ITopicRepository, IProgressRepository
│   ├── demoSeed.ts                 # Pre-built Aarav demo persona & starter topic
│   ├── memory/
│   │   └── MemoryRepositories.ts   # In-memory implementation (when MONGODB_URI unset)
│   └── mongo/
│       └── MongoRepositories.ts    # Mongoose implementation (when MONGODB_URI set)
├── integrations/sarvam/            # Segregated Sarvam SDK adapters (SRP + ISP)
│   ├── interfaces.ts               # ICurriculumProvider, ISpeechProvider, ITranslationProvider
│   ├── sarvamClient.ts             # Singleton SarvamAIClient + error mapper
│   ├── promptTemplates.ts          # Clean, reusable prompt builders
│   ├── CurriculumProvider.ts       # sarvam-105b + sarvam-105b-conversations
│   ├── SpeechProvider.ts           # bulbul:v4-flash (TTS) + saaras:v4 (STT)
│   └── TranslationProvider.ts      # mayura:v1 + conversational Hinglish
├── services/                       # Pure business logic (DIP)
│   ├── AuthService.ts
│   ├── DashboardService.ts
│   ├── TopicService.ts
│   ├── TutorService.ts
│   ├── SpeechService.ts
│   └── ProgressService.ts
├── controllers/                    # Thin HTTP controllers (SRP)
│   ├── AuthController.ts
│   ├── DashboardController.ts
│   ├── TopicController.ts
│   ├── TutorController.ts
│   ├── SarvamController.ts
│   └── ProgressController.ts
└── routes/                         # Route registration
    ├── index.ts
    ├── authRoutes.ts
    ├── dashboardRoutes.ts
    ├── topicRoutes.ts
    ├── tutorRoutes.ts
    ├── sarvamRoutes.ts
    └── progressRoutes.ts
```

### Frontend (`client/src/`)
```text
client/src/
├── main.tsx
├── App.tsx                         # Top-level view orchestrator
├── index.css                       # BrainArcade Neo-Brutalist Study Zine tokens
├── types/
│   └── index.ts                    # Shared frontend domain contracts
├── config/
│   └── constants.ts                # Languages, fields, learning styles, topic chips
├── services/api/                   # Modular API client layer (SRP)
│   ├── httpClient.ts               # Base fetch wrapper + typed ApiError
│   ├── authApi.ts
│   ├── dashboardApi.ts
│   ├── topicApi.ts
│   ├── sarvamApi.ts
│   └── progressApi.ts
├── context/
│   └── AppContext.tsx              # Session, user profile, language & toast state
├── hooks/                          # Reusable stateful logic (SRP)
│   ├── useAudioSpark.ts            # Sarvam Bulbul TTS fetch + Web Audio playback
│   ├── useVoiceRecorder.ts         # Browser MediaRecorder + timer + blob capture
│   └── useTopicTranslation.ts      # Cached on-demand Mayura translation hook
├── components/ui/                  # Reusable BrainArcade design primitives
│   ├── ArcadeCard.tsx
│   ├── ArcadeButton.tsx
│   ├── ArcadeBadge.tsx
│   ├── ArcadeModal.tsx
│   └── LoadingBlock.tsx
└── features/                       # Domain-scoped feature modules
    ├── layout/
    │   └── Navbar.tsx
    ├── onboarding/
    │   └── OnboardingPage.tsx
    ├── dashboard/
    │   ├── HomeHubPage.tsx
    │   ├── DailySparkCard.tsx
    │   ├── SkillMap.tsx
    │   └── StampBook.tsx
    └── studio/
        ├── TopicStudioPage.tsx
        ├── VisualBriefView.tsx
        ├── DiagramRenderer.tsx
        ├── AudioSparkPlayer.tsx
        ├── DeepDiveView.tsx
        ├── MasteryQuizView.tsx
        ├── VoiceFeynmanCard.tsx
        ├── TutorDrawer.tsx
        └── MasteryStampModal.tsx
```

---

## Overview of Phases & Checkpoints

| Phase | Milestone | Key Deliverable | Checkpoint Gate |
| --- | --- | --- | --- |
| **Phase 1** | Foundation, Config & Core Utilities | Monorepo installed, `config/`, `types/`, `utils/`, `middleware/`, `validators/` | **CP-1:** Packages installed; base server & client TypeScript configs compile |
| **Phase 2** | Repositories (LSP/ISP) & Demo Seed | Mongoose models, `interfaces.ts`, `MongoRepositories`, `MemoryRepositories`, Aarav Demo Seed | **CP-2:** Both repository implementations satisfy strict TS interfaces; health check reports active DB mode |
| **Phase 3** | Segregated Sarvam AI Providers | `sarvamClient`, `promptTemplates`, `CurriculumProvider`, `SpeechProvider`, `TranslationProvider` | **CP-3:** Live smoke tests pass against `sarvam-105b`, `sarvam-105b-conversations`, `bulbul:v4-flash`, `mayura:v1` |
| **Phase 4** | Services, Controllers, DI Container & Routes | All 6 services, 6 controllers, `container.ts`, Express routes | **CP-4:** `tsc` passes with 0 errors; `curl` smoke tests verify every REST endpoint |
| **Phase 5** | Reusable BrainArcade UI Kit, Onboarding & Home Hub | `components/ui/`, `services/api/`, `AppContext`, `Navbar`, `OnboardingPage`, `HomeHubPage`, `SkillMap`, `StampBook` | **CP-5:** Demo Mode & custom signup render Home Hub, Skill Map, and Daily Spark cleanly |
| **Phase 6** | Topic Studio (Brief, Audio, Translate, Deep Dive & Tutor) | Custom hooks (`useAudioSpark`, `useTopicTranslation`), `DiagramRenderer`, `VisualBriefView`, `DeepDiveView`, `TutorDrawer` | **CP-6:** End-to-end Brief + Diagram + Audio Spark + Language Switch + 4-Step Deep Dive + Tutor working live |
| **Phase 7** | Mastery Quiz, Voice Feynman & Stamp Rewards | `useVoiceRecorder`, `VoiceFeynmanCard`, `MasteryQuizView`, `MasteryStampModal` + confetti | **CP-7:** Full quiz + voice grading stamps topic `★ MASTERED ★`, increments streak/XP, and updates Skill Map |
| **Phase 8** | Documentation, Quality Audit & Deployment Prep | `README.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, full production build check & MongoDB Atlas readiness | **CP-8:** Clean builds (`server` + `client`), complete docs, zero leaked secrets, ready for live deploy & demo video |

---

## Detailed Tasks & Checkpoints

### Phase 1: Foundation, Config & Core Utilities
- [x] **1.1** Create `.gitignore`, `.env.example`, root `package.json`, `server/package.json`, `server/tsconfig.json`, `client/package.json`.
- [ ] **1.2** Create `client/tsconfig.json`, `client/vite.config.ts` (with `/api` proxy & `@tailwindcss/vite`), `client/index.html`.
- [ ] **1.3** Run `npm run install:all` and inspect `node_modules/sarvamai` TypeScript types.
- [ ] **1.4** Implement `server/src/config/env.ts`, `db.ts`, and `constants.ts` (`LANGUAGE_CONFIG`, `STYLE_CONFIG`, `GAMIFICATION_CONFIG`).
- [ ] **1.5** Implement `server/src/types/domain.ts` with JSDoc-documented domain contracts.
- [ ] **1.6** Implement `server/src/utils/` (`AppError.ts`, `asyncHandler.ts`, `jsonExtractor.ts`, `slug.ts`, `date.ts`).
- [ ] **1.7** Implement `server/src/middleware/` (`validate.ts`, `errorHandler.ts`) and `server/src/validators/` (Zod schemas for all endpoints).

**✅ Checkpoint CP-1:** All dependencies installed cleanly; `server` and `client` base configs valid.  
*Suggested Commit:* `chore: initialize monorepo, strict TS configs, constants, utilities, and Zod validators`

---

### Phase 2: Repository Layer (ISP + LSP) & Demo Seed
- [ ] **2.1** Create Mongoose schemas: `UserModel.ts`, `TopicModel.ts`, `UserProgressModel.ts` with proper indexes (`email`, `(slug, level, style)`, `(userId, topicSlug)`).
- [ ] **2.2** Define segregated contracts in `server/src/repositories/interfaces.ts` (`IUserRepository`, `ITopicRepository`, `IProgressRepository`).
- [ ] **2.3** Create `server/src/repositories/demoSeed.ts` with pre-seeded **Aarav Sharma** persona (6-day streak, 420 XP, 4 mastered topics, pre-cached `Consistent Hashing` Brief/DeepDive/Quiz).
- [ ] **2.4** Implement `server/src/repositories/memory/MemoryRepositories.ts` (zero-config local dev mode).
- [ ] **2.5** Implement `server/src/repositories/mongo/MongoRepositories.ts` (production MongoDB Atlas mode).

**✅ Checkpoint CP-2:** Both `Memory*` and `Mongo*` repositories strictly implement the identical interfaces; compiling passes with zero TS errors.  
*Suggested Commit:* `feat(data): add Mongoose models, segregated repository interfaces, Mongo & in-memory adapters, and demo seed`

---

### Phase 3: Segregated Sarvam AI Providers (`integrations/sarvam/`)
- [ ] **3.1** Define `ICurriculumProvider`, `ISpeechProvider`, `ITranslationProvider` in `integrations/sarvam/interfaces.ts`.
- [ ] **3.2** Implement `sarvamClient.ts` (singleton `SarvamAIClient` + structured HTTP status error mapper for `401/402/403/429`).
- [ ] **3.3** Implement `promptTemplates.ts` (centralized, clean, extensible prompt builders for Daily Spark, Brief + Mermaid, Deep Dive, Quiz, Tutor, and Feynman Grader).
- [ ] **3.4** Implement `CurriculumProvider.ts` (`sarvam-105b` + `sarvam-105b-conversations`) with strict JSON extraction & 1 automatic retry.
- [ ] **3.5** Implement `SpeechProvider.ts` (`bulbul:v4-flash` TTS returning base64 WAV + `saaras:v4` STT in `codemix` mode).
- [ ] **3.6** Implement `TranslationProvider.ts` (`mayura:v1` with `modern-colloquial` mode + conversational Hinglish keeping technical terms intact).

**✅ Checkpoint CP-3:** Live smoke test script verifies real responses from `sarvam-105b`, `sarvam-105b-conversations`, `bulbul:v4-flash`, and `mayura:v1` using your `.env` `SARVAM_API_KEY`.  
*Suggested Commit:* `feat(sarvam): implement SOLID Sarvam SDK adapters for 5 models with prompt templates and error mapping`

---

### Phase 4: Business Services, Thin Controllers, DI Container & Routes
- [ ] **4.1** Implement services with constructor dependency injection (`AuthService`, `DashboardService`, `TopicService`, `TutorService`, `SpeechService`, `ProgressService`).
- [ ] **4.2** Implement thin HTTP controllers (`AuthController`, `DashboardController`, `TopicController`, `TutorController`, `SarvamController`, `ProgressController`).
- [ ] **4.3** Implement `server/src/container.ts` wiring repositories + Sarvam providers → services → controllers.
- [ ] **4.4** Implement route files under `server/src/routes/` (including `multer` 10 MB memory upload for `/api/sarvam/stt-grade`), `app.ts`, and `index.ts`.

**✅ Checkpoint CP-4:**
- `npm run build --prefix server` passes with 0 errors.
- Live `curl` tests pass against `/api/health`, `/api/auth/demo`, `/api/dashboard/:id`, `/api/topics/brief`, `/api/sarvam/tts`, `/api/sarvam/translate`, and `/api/progress/complete`.  
*Suggested Commit:* `feat(server): wire DI container, services, controllers, and Express REST API routes`

---

### Phase 5: BrainArcade UI Primitives, API Layer, Onboarding & Home Hub
- [ ] **5.1** Implement `client/src/index.css` with **BrainArcade** Neo-Brutalist Study Zine tokens & graph-grid canvas.
- [ ] **5.2** Implement `client/src/types/index.ts`, `config/constants.ts`, and modular `services/api/*` clients.
- [ ] **5.3** Build reusable UI primitives in `client/src/components/ui/`: `ArcadeCard`, `ArcadeButton`, `ArcadeBadge`, `ArcadeModal`, `LoadingBlock` (with JSDoc props).
- [ ] **5.4** Implement `AppContext.tsx` (session hydration, language switching, global toast alerts) and `Navbar.tsx`.
- [ ] **5.5** Build `OnboardingPage.tsx` (2-step signup + highlighted Yellow **1-Click Live Demo** card).
- [ ] **5.6** Build `HomeHubPage.tsx`, `DailySparkCard.tsx`, interactive `SkillMap.tsx`, and `StampBook.tsx`.

**✅ Checkpoint CP-5:** `npm run build --prefix client` passes; Demo Mode & custom onboarding render the full Home Hub with Streak, XP, Skill Map, and Stamp Book cleanly across **mobile (`375px`), tablet (`768px`), and desktop (`1280px`)** viewports with zero horizontal scroll.  
*Suggested Commit:* `feat(client): add BrainArcade responsive UI kit, API layer, onboarding, demo mode, and home hub`

---

### Phase 6: Topic Studio — Brief, Interactive Diagram, Audio Spark, Language Switch, Deep Dive & Tutor
- [ ] **6.1** Build reusable hooks: `useAudioSpark.ts` (MP3 TTS fetch + audio element lifecycle) and `useTopicTranslation.ts` (client-side cache per `(topicSlug, targetLang)`).
- [ ] **6.2** Build `DiagramRenderer.tsx` (responsive interactive BrainArcade Concept Diagram: vertical tappable flow on mobile, horizontal/cycle visual on tablet & desktop—100% zero syntax failures).
- [ ] **6.3** Build `AudioSparkPlayer.tsx` (`bulbul:v4-flash` MP3 playback + animated waveform bars + speed toggle `1x/1.25x` + mobile-compact layout).
- [ ] **6.4** Build `VisualBriefView.tsx` (Style switcher, Audio Spark, Analogy + Interactive Diagram + Hook, sticky mobile Decision Bar: Deep Dive vs Mastery Quiz).
- [ ] **6.5** Build `DeepDiveView.tsx` (4 interactive touch-friendly steps + progress meter + Pitfalls + Cheat-Sheet) and `TutorDrawer.tsx` (`sarvam-105b-conversations`, full-screen mobile sheet / side drawer on tablet & desktop).

**✅ Checkpoint CP-6:** Custom & daily topics generate full Visual Briefs with interactive responsive diagrams, playable Sarvam Bulbul MP3 audio, instant Hindi/Hinglish/Tamil Mayura translation, 4-step Deep Dive, and working `"Wait, why?"` Tutor Drawer—verified on mobile, tablet, and desktop.  
*Suggested Commit:* `feat(studio): implement responsive Visual Brief, interactive diagrams, Bulbul audio, Mayura translation, Deep Dive, and Tutor`

---

### Phase 7: Mastery Quiz, Voice Feynman Bonus, Voice Topic Search & Stamp Rewards
- [ ] **7.1** Build `useVoiceRecorder.ts` (clean `MediaRecorder` lifecycle supporting Chrome WebM & Safari MP4, mic permission handling, **25-second auto-cap**, stream cleanup).
- [ ] **7.2** Wire 🎤 **"Speak Any Topic"** voice search into `HomeHubPage` using `useVoiceRecorder` + `saaras:v4`.
- [ ] **7.3** Build `VoiceFeynmanCard.tsx` (record 5–25s explanation → `/api/sarvam/stt-grade` → Hinglish/regional transcript + `/10` score + Strength & Missing Point feedback).
- [ ] **7.4** Build `MasteryQuizView.tsx` (3 touch-friendly scenario MCQs with instant explanations + optional Voice Feynman bonus + Quiz Rescue path if MCQ < 2/3).
- [ ] **7.5** Build `MasteryStampModal.tsx` (responsive Framer Motion rotated `★ MASTERED ★` slam + `canvas-confetti` + XP breakdown + Streak update + 2 clickable next topics) and assemble `TopicStudioPage.tsx` & `App.tsx`.

**✅ Checkpoint CP-7:** End-to-end quiz completion stamps topics `★ MASTERED ★`, increments Streak & XP, lights up the Skill Map node in Mint Green, and works cleanly on phone (`375px`), tablet (`768px`), and desktop (`1280px`).  
*Suggested Commit:* `feat(quiz): add scenario MCQs, Saaras v4 voice Feynman bonus, and mastery stamp reward loop`

---

### Phase 8: Codebase Documentation, Quality Audit & Deployment Readiness
- [ ] **8.1** Write **`README.md`** (project story, screenshots/feature overview, Sarvam AI models table, quickstart, env vars, deployment instructions for Vercel + Render + MongoDB Atlas).
- [ ] **8.2** Write **`docs/ARCHITECTURE.md`** (layered diagram, SOLID design breakdown, dependency graph, and *"How to Extend"* guide).
- [ ] **8.3** Write **`docs/API.md`** (every REST endpoint with request/response payloads, status codes, and `curl` examples).
- [ ] **8.4** Run full production build (`npm run build`) and verify zero TypeScript/Vite errors and zero leaked secrets.
- [ ] **8.5** *(When ready to deploy)* Plug in `MONGODB_URI` (MongoDB Atlas), deploy Backend (Render) + Frontend (Vercel), record 2-minute Demo Video, and submit before Dec 30!

**✅ Checkpoint CP-8:** Complete, documented, production-buildable codebase ready for any engineer or hackathon judge to understand, run, and extend in minutes.  
*Suggested Commit:* `docs: add comprehensive README, ARCHITECTURE.md, and API.md documentation`
