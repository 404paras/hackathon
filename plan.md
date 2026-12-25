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

### Phase 1: Foundation, Config & Core Utilities ✅ COMPLETE
- [x] **1.1** Create `.gitignore`, `.env.example`, root `package.json`, `server/package.json`, `server/tsconfig.json`, `client/package.json`.
- [x] **1.2** Create `client/tsconfig.json`, `client/vite.config.ts` (with `/api` proxy & `@tailwindcss/vite`), `client/index.html`.
- [x] **1.3** Run `npm run install:all` and inspect `node_modules/sarvamai` TypeScript types.
- [x] **1.4** Implement `server/src/config/env.ts`, `db.ts`, and `constants.ts` (`LANGUAGE_CONFIG`, `STYLE_CONFIG`, `GAMIFICATION_CONFIG`).
- [x] **1.5** Implement `server/src/types/domain.ts` with JSDoc-documented domain contracts.
- [x] **1.6** Implement `server/src/utils/` (`AppError.ts`, `asyncHandler.ts`, `jsonExtractor.ts`, `slug.ts`, `date.ts`).
- [x] **1.7** Implement `server/src/middleware/` (`validate.ts`, `errorHandler.ts`) and `server/src/validators/` (Zod schemas for all endpoints).

**✅ Checkpoint CP-1 (PASSED):** All dependencies installed cleanly; `server` and `client` base configs valid.

---

### Phase 2: Repository Layer (ISP + LSP) & Demo Seed ✅ COMPLETE
- [x] **2.1** Create Mongoose schemas: `UserModel.ts`, `TopicModel.ts`, `UserProgressModel.ts` with proper indexes (`email`, `(slug, level, style)`, `(userId, topicSlug)`).
- [x] **2.2** Define segregated contracts in `server/src/repositories/interfaces.ts` (`IUserRepository`, `ITopicRepository`, `IProgressRepository`).
- [x] **2.3** Create `server/src/repositories/demoSeed.ts` with pre-seeded **Aarav Sharma** persona (6-day streak, 420 XP, 4 mastered topics, pre-cached `Consistent Hashing` Brief/DeepDive/Quiz).
- [x] **2.4** Implement `server/src/repositories/memory/MemoryRepositories.ts` (zero-config local dev mode).
- [x] **2.5** Implement `server/src/repositories/mongo/MongoRepositories.ts` (production MongoDB Atlas mode — verified live against MongoDB!).

**✅ Checkpoint CP-2 (PASSED):** Both `Memory*` and `Mongo*` repositories strictly implement the identical interfaces; live MongoDB connection verified.

---

### Phase 3: Segregated Sarvam AI Providers (`integrations/sarvam/`) ✅ COMPLETE
- [x] **3.1** Define `ICurriculumProvider`, `ISpeechProvider`, `ITranslationProvider` in `integrations/sarvam/interfaces.ts`.
- [x] **3.2** Implement `sarvamClient.ts` (singleton `SarvamAIClient` + structured HTTP status error mapper for `401/402/403/429`).
- [x] **3.3** Implement `promptTemplates.ts` (centralized, clean, extensible prompt builders for Daily Spark, Brief + `IConceptDiagram`, Deep Dive, Quiz, Tutor, and Feynman Grader).
- [x] **3.4** Implement `CurriculumProvider.ts` (`sarvam-105b` + `sarvam-105b-conversations`) with strict JSON extraction & 1 automatic retry.
- [x] **3.5** Implement `SpeechProvider.ts` (`bulbul:v4-flash` TTS returning base64 MP3 + `saaras:v4` STT in `codemix` mode).
- [x] **3.6** Implement `TranslationProvider.ts` (`mayura:v1` with `modern-colloquial` mode + conversational Hinglish keeping technical terms intact).

**✅ Checkpoint CP-3 (PASSED):** Live smoke tests verified real responses from all 5 Sarvam AI models using `.env` `SARVAM_API_KEY`.

---

### Phase 4: Business Services, Thin Controllers, DI Container & Routes ✅ COMPLETE
- [x] **4.1** Implement services with constructor dependency injection (`AuthService`, `DashboardService`, `TopicService`, `TutorService`, `SpeechService`, `ProgressService`).
- [x] **4.2** Implement thin HTTP controllers (`AuthController`, `DashboardController`, `TopicController`, `TutorController`, `SarvamController`, `ProgressController`).
- [x] **4.3** Implement `server/src/container.ts` wiring repositories + Sarvam providers → services → controllers.
- [x] **4.4** Implement route files under `server/src/routes/` (including `multer` 10 MB memory upload for `/api/sarvam/stt-grade` and `/api/sarvam/stt-topic`), `app.ts`, and `index.ts`.

**✅ Checkpoint CP-4 (PASSED — commit `7517e70`):**
- `npm run build --prefix server` passed with 0 errors.
- Live `curl` tests passed against `/api/health`, `/api/auth/demo`, `/api/dashboard/:id`, `/api/topics/brief` (live custom topic `JWT Authentication`), `/api/sarvam/tts`, `/api/sarvam/translate`, `/api/tutor/chat`, and `/api/progress/complete` on real MongoDB!

---

### Phase 5: BrainArcade UI Primitives, API Layer, Onboarding & Home Hub ✅ COMPLETE
- [x] **5.1** Implement `client/src/index.css` with **BrainArcade** Neo-Brutalist Study Zine tokens & graph-grid canvas.
- [x] **5.2** Implement `client/src/types/index.ts`, `config/constants.ts`, and modular `services/api/*` clients.
- [x] **5.3** Build reusable UI primitives in `client/src/components/ui/`: `ArcadeCard`, `ArcadeButton`, `ArcadeBadge`, `ArcadeModal`, `LoadingBlock` (with JSDoc props).
- [x] **5.4** Implement `AppContext.tsx` (session hydration, language switching, global toast alerts) and `Navbar.tsx`.
- [x] **5.5** Build `OnboardingPage.tsx` (2-step signup + highlighted Yellow **1-Click Live Demo** card).
- [x] **5.6** Build `HomeHubPage.tsx`, `DailySparkCard.tsx`, interactive `SkillMap.tsx`, and `StampBook.tsx`.

**✅ Checkpoint CP-5 (PASSED):** Verified in headless Chrome across **mobile (`375px`), tablet (`768px`), and desktop (`1280px`)** with zero horizontal scroll (`scrollWidth === innerWidth`) and zero runtime errors.

---

### Phase 6: Topic Studio — Brief, Interactive Diagram, Audio Spark, Language Switch, Deep Dive & Tutor ✅ COMPLETE
- [x] **6.1** Build reusable hooks: `useAudioSpark.ts` (MP3 TTS fetch + audio element lifecycle) and `useTopicTranslation.ts` (client-side cache per `(topicSlug, targetLang)`).
- [x] **6.2** Build `DiagramRenderer.tsx` (responsive interactive BrainArcade Concept Diagram: vertical tappable flow on mobile, horizontal/cycle visual on tablet & desktop—100% zero syntax failures).
- [x] **6.3** Build `AudioSparkPlayer.tsx` (`bulbul:v4-flash` MP3 playback + animated waveform bars + speed toggle `1x/1.25x` + mobile-compact layout).
- [x] **6.4** Build `VisualBriefView.tsx` (Style switcher, Audio Spark, Analogy + Interactive Diagram + Hook, sticky mobile Decision Bar: Deep Dive vs Mastery Quiz).
- [x] **6.5** Build `DeepDiveView.tsx` (4 interactive touch-friendly steps + progress meter + Pitfalls + Cheat-Sheet) and `TutorDrawer.tsx` (`sarvam-105b-conversations`, full-screen mobile sheet / side drawer on tablet & desktop).

**✅ Checkpoint CP-6 (PASSED):** Verified live end-to-end in headless Chrome across mobile, tablet, and desktop (Visual Brief, Interactive Diagram, Audio Spark, Deep Dive Step 1–4, Pitfalls, Cheat-Sheet, and inline `"Wait, why?"` Tutor Drawer).

---

### Phase 7: Mastery Quiz, Voice Feynman Bonus, Voice Topic Search & Stamp Rewards ✅ COMPLETE
- [x] **7.1** Build `useVoiceRecorder.ts` (clean `MediaRecorder` lifecycle supporting Chrome WebM & Safari MP4, mic permission handling, **25-second auto-cap**, stream cleanup).
- [x] **7.2** Wire 🎤 **"Speak Any Topic"** voice search into `HomeHubPage` using `useVoiceRecorder` + `saaras:v4`.
- [x] **7.3** Build `VoiceFeynmanCard.tsx` (record 5–25s explanation → `/api/sarvam/stt-grade` → Hinglish/regional transcript + `/10` score + Strength & Missing Point feedback).
- [x] **7.4** Build `MasteryQuizView.tsx` (3 touch-friendly scenario MCQs with instant explanations + optional Voice Feynman bonus + Quiz Rescue path if MCQ < 2/3).
- [x] **7.5** Build `MasteryStampModal.tsx` (responsive Framer Motion rotated `★ MASTERED ★` slam + `canvas-confetti` + XP breakdown + Streak update + clickable next topics) and assemble `TopicStudioPage.tsx` & `App.tsx`.

**✅ Checkpoint CP-7 (PASSED):** End-to-end Chrome test verified answering 3 MCQs → claiming `★ MASTERED ★` Stamp Modal → awarding XP & Streak → persisting to MongoDB (also caught & fixed `loadBrief` dependency reset bug!).

---

### Phase 8: Codebase Documentation, Quality Audit & Deployment Readiness (In Progress — Ready for Deploy!)
- [x] **8.1** Write **`README.md`** (project story, feature overview, Sarvam AI 5-model table, quickstart, env vars, doc links).
- [x] **8.2** Write **`docs/ARCHITECTURE.md`** (layered diagram, SOLID design breakdown, 5-model Sarvam integration map, key architectural decisions).
- [x] **8.3** Write **`docs/API.md`** (every REST endpoint with request/response payloads and error format).
- [x] **8.4** Run full production build (`npm run build`) and verify zero TypeScript/Vite errors and zero leaked secrets.
- [ ] **8.5** *(Final Launch Step)* Deploy Backend (Render) + Frontend (Vercel) with MongoDB Atlas, record 2-minute Demo Video, and submit before Dec 30!

**✅ Checkpoint CP-8 (LOCAL MVP COMPLETE):** Clean production builds for both `server` and `client`, complete SOLID documentation, live MongoDB (`hackathon` DB) + Sarvam AI models verified!

---

### Phase 9: UX Polish, Accuracy Guardrails & Multi-Model Tutor ✅ COMPLETE
- [x] **9.1** Replace all native `<select>` dropdowns with reusable Neo-Brutalist `ArcadeDropdown.tsx` & `LanguagePicker.tsx` (`2.5px` ink borders, offset shadows, `#FFE866` selection, model badges).
- [x] **9.2** Smart Returning User Login (`POST /api/auth/login`): existing emails skip onboarding Step 2 and restore preferences/streak immediately.
- [x] **9.3** Add Navbar **Preferences** button (`SlidersHorizontal`) opening `PreferencesModal.tsx` to edit Field of Study, Skill Level, Goal, and Comfort Language anytime without signing out.
- [x] **9.4** Upgrade Full Deep Dive to **dynamic natural step count (`3–6 steps`)** based on topic complexity & skill level + add `useDeepDiveTranslation` for seamless Comfort Language switching.
- [x] **9.5** Upgrade inline **“Wait, why?” Tutor** with accuracy-first prompt guardrails (lower temperature `0.25`, strict language consistency), structured **clickable Follow-Up Option Chips** (pick an option OR type your own), and a custom BrainArcade **Model Switcher** exposing 6 live-verified Sarvam v2 models (`sarvam-105b`, `sarvam-105b-think`, `sarvam-105b-conversations`, `deepseekv4.1-flash-1214`, `gemma4`, `qwen38-27b`).
- [x] **9.6** **Fixed Navbar + Full 8-Language Consistency & Pure Native Audio:**
  - Replaced `overflow-x: hidden` on `html/body` with `overflow-x: clip` and pinned `Navbar` (`fixed top-0 left-0 right-0 z-40` + matching page offset).
  - Built complete zero-latency 8-language UI dictionary (`client/src/config/i18n.ts`) across `en-IN`, `hinglish`, `hi-IN`, `bn-IN`, `ta-IN`, `te-IN`, `mr-IN`, and `kn-IN` covering Navbar, Home Hub, Topic Studio, Deep Dive, Mastery Quiz, Voice Feynman, Tutor Drawer, and Stamp Modal.
  - Upgraded `TranslationProvider` (`mayura:v1`) from half-English `modern-colloquial` to `classic-colloquial` + `fully-native` (for reading) and `spoken-form-in-native` (for Audio Sparks), plus arbitrary `sourceLang -> targetLang` translation.
  - Extended client translation hooks (`useDashboardTranslation`, `useBriefTranslation`, `useDeepDiveTranslation`, `useQuizTranslation`) to cover Daily Spark, Skill Map, Stamp Book, diagram node/edge labels, related topics, and Mastery Quiz.
  - Fixed `AudioSparkPlayer` race condition by blocking Play until native audio translation completes; verified all 8 languages live with `bulbul:v4-flash`.
  - Upgraded `TutorDrawer` + `CurriculumProvider` to auto-translate existing chat messages/option chips on mid-chat language switch (`বাংলা → हिन्दी`) and lock new replies strictly to the active language.
- [x] **9.7** **Arcade Mini-Games, Study Zine Comic Recap, Shareable Profile Card & Vitest Suite:**
  - Completed all 5 playable mini-game cabinets (`SortRushGame`, `PipelineBuilderGame`, `MythBusterGame`, `ClozeBlitzGame`, `MemoryPairsGame`) and `ArcadeFloorView` orchestrator wired as the 4th tab (`grid-cols-2 sm:grid-cols-4`) in `TopicStudioPage` + quick link in `VisualBriefView`, backed by Web Audio SFX (`useGameSfx`) and one-time `+15 XP` cabinet bonuses (`POST /api/progress/game-complete`).
  - Built 4-panel **Study Zine** comic recap (`ZinePageView`), HiDPI HTML5 Canvas PNG exporter (`exportZinePng.ts`), post-mastery minting/collection inside `MasteryStampModal`, and right-rail `StudyZineBook` flipbook + `🖼` badge in `StampBook`.
  - Built **Profile Modal & Shareable Learner Card** (`ProfileModal.tsx`, `profileCardCanvas.ts`) supporting `1200×675` Post and `1080×1350` Story PNG downloads + Web Share / clipboard fallback, and removed `LanguagePicker` from `Navbar.tsx` (keeping Comfort Language cleanly inside `PreferencesModal.tsx`).
  - Aligned all XP & pass-threshold copy across `MasteryQuizView`, `VoiceFeynmanCard`, and `SkillMap` with `GAMIFICATION_RULES`.
  - Added `vitest` to `server/` with 12 passing unit tests covering `gameSanitizers` (all 5 formats + zine fallback) and `ProgressService.completeGame`/`collectZine` (one-time XP dedupe, loss = 0 XP, multi-format).

**✅ Checkpoint CP-9 (PASSED):** 12/12 server Vitest unit tests, clean production builds (`server` + `client`, 0 errors), and live MongoDB Atlas + headless Chrome `375px` verification passed.
