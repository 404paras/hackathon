# Technical Specification — BrainArcade

**Version:** 2.0 (Shipped Production Architecture)  
**Track:** Sarvam Year-End Hackathon — Resolution 04 (*Learn a New Skill*)  
**Stack:** React 19 + TypeScript (Vite 6, Tailwind CSS v4, Framer Motion) · Node.js + Express + TypeScript (Mongoose, Zod, Multer v2, Helmet, express-rate-limit, Vitest) · Official `sarvamai@1.1.25` SDK  
**Related Docs:** [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) · [`docs/API.md`](./docs/API.md) · [`docs/NON_FUNCTIONAL.md`](./docs/NON_FUNCTIONAL.md) · [`PRD.md`](./PRD.md)

---

## 1. Repository Structure (Verified Actual Layout)

```text
sarvan-hackathon/
├── .env.example                    # Template for SARVAM_API_KEY, MONGODB_URI, SESSION_SECRET, CLIENT_URL
├── package.json                    # Workspace scripts (`npm run dev`, `npm run build`)
├── render.yaml                     # Render Blueprint IaC (`brainarcade-api`, `/api/health`)
├── README.md · PRD.md · SPEC.md · plan.md
├── docs/
│   ├── index.html                  # GitHub Pages interactive showcase landing page
│   ├── docs.html                   # GitHub Pages searchable full documentation portal
│   ├── favicon.svg                 # Custom Neo-Brutalist BrainArcade SVG icon
│   ├── ARCHITECTURE.md             # System blueprint, SOLID map & extension guide
│   ├── API.md                      # Complete verified REST API specification
│   └── NON_FUNCTIONAL.md           # Security, Performance, Reliability, Accessibility & Test specs
├── server/
│   ├── package.json                # Node ESM TypeScript + Vitest (`npm test`)
│   ├── tsconfig.json               # Strict TypeScript (zero `any`, ESM `.js` imports)
│   └── src/
│       ├── index.ts                # HTTP bootstrap & graceful shutdown
│       ├── app.ts                  # Express app factory (Helmet, strict CORS, 100kb cap, rate limiters)
│       ├── container.ts            # Single SOLID Dependency Injection composition root
│       ├── config/
│       │   ├── env.ts              # Root `.env` loader & config defaults
│       │   ├── db.ts               # Mongoose Atlas connector + automatic Memory fallback detector
│       │   └── constants.ts        # SARVAM_MODELS, TUTOR_MODEL_CONFIG (6), LANGUAGE_CONFIG (8), XP/MCQ rules
│       ├── types/domain.ts         # Pure domain interfaces (IUser, ILearningPath, ITopic, Deep Dive v2, ITopicGame, IZinePage)
│       ├── middleware/
│       │   ├── sessionAuth.ts      # HMAC-SHA256 `ba_session`, `requireAuth`, IDOR ownership guards, `ba_byok` ALS wiring
│       │   ├── rateLimiters.ts     # 3-tier rate limiters (240/15m general, 40/15m auth, 90/15m AI)
│       │   ├── validate.ts         # Generic Zod `validateBody` middleware
│       │   └── errorHandler.ts     # Centralized sanitized JSON error responder
│       ├── validators/             # Zod schemas (`authValidators`, `topicValidators`, `sarvamValidators`, `progressValidators`)
│       ├── models/                 # Mongoose schemas (`UserModel`, `TopicModel`, `UserProgressModel`)
│       ├── repositories/
│       │   ├── interfaces.ts       # `IUserRepository`, `ITopicRepository`, `IProgressRepository`
│       │   ├── demoSeed.ts         # Pre-seeded Aarav Sharma demo persona & Consistent Hashing topic
│       │   ├── mongo/MongoRepositories.ts
│       │   └── memory/MemoryRepositories.ts
│       ├── integrations/sarvam/
│       │   ├── interfaces.ts       # `ICurriculumProvider`, `ISpeechProvider`, `ITranslationProvider`
│       │   ├── sarvamClient.ts     # Singleton + `AsyncLocalStorage` BYOK client, `verifySarvamApiKey`, `mapSarvamError`
│       │   ├── promptTemplates.ts  # Structured JSON prompt builders (Deep Dive v2, 5 Games, Zines, Paths, Quizzes)
│       │   ├── CurriculumProvider.ts
│       │   ├── SpeechProvider.ts   # `bulbul:v4-flash` MP3 TTS + `saaras:v4` codemix STT
│       │   ├── TranslationProvider.ts # `mayura:v1` (`BoundedCache(4000)`, `mapLimit(6)`) + Hinglish LLM adapter
│       │   ├── deepDiveSanitizer.ts (+ .test.ts) # `DEEP_DIVE_VERSION = 2` structural sanitizer
│       │   └── gameSanitizers.ts (+ .test.ts)    # 5 Arcade cabinet payload sanitizers
│       ├── services/               # `AuthService`, `DashboardService`, `TopicService`, `TutorService`, `SpeechService` (`BoundedCache(60)`), `ProgressService` (+ unit tests)
│       ├── controllers/            # Thin HTTP controllers (`Auth`, `Dashboard`, `Topic`, `Tutor`, `Sarvam`, `Progress`)
│       ├── routes/                 # Modular Express routers (`index`, `auth`, `dashboard`, `topic`, `tutor`, `sarvam`, `progress` + Multer v2 audio filter)
│       ├── security/security.test.ts # Auth, IDOR, CORS, AES-256-GCM BYOK & redaction tests
│       └── utils/                  # `AppError`, `asyncHandler`, `boundedCache` (+ .test.ts), `date`, `jsonExtractor`, `keyVault`, `logRedactor`, `sanitize`, `slug`
└── client/
    ├── vercel.json                 # Same-origin `/api/:path*` proxy to Render + SPA fallback
    ├── vite.config.ts              # Local `/api` proxy to `http://localhost:4000`
    ├── public/favicon.svg          # Brand icon
    └── src/
        ├── App.tsx                 # History API router + `React.lazy` code-split views
        ├── index.css               # BrainArcade Neo-Brutalist Study Zine tokens & graph-grid canvas
        ├── config/                 # `constants.ts`, `i18n.ts` (12 languages), `i18nExtras.ts` (fallback-merged strings)
        ├── context/AppContext.tsx  # Auth session, dashboard state, BYOK & session-expiry event listeners, toasts
        ├── hooks/                  # `useAppRouter`, `useAudioSpark`, `useVoiceRecorder`, `useTopicTranslation`, `useGameSfx`
        ├── services/api/           # `httpClient` (`credentials: 'include'`), `authApi`, `dashboardApi`, `topicApi`, `sarvamApi`, `progressApi`
        ├── utils/                  # `exportZinePng` (HiDPI canvas), `profileCardCanvas` (3-theme HiDPI canvas), `keyboard`, `studyProgress`
        ├── components/ui/          # `ArcadeCard`, `ArcadeButton`, `ArcadeBadge`, `ArcadeDropdown`, `ArcadeModal`, `BrandIcon`, `ErrorBlock`, `LanguagePicker`, `LoadingBlock`, `MultiTagSelector`, `StampSeal`
        └── features/
            ├── onboarding/OnboardingPage.tsx
            ├── layout/             # `Navbar.tsx`, `ProfileModal.tsx` (lazy)
            ├── settings/SettingsPage.tsx (lazy)
            ├── dashboard/          # `HomeHubPage`, `NextActionHero`, `PathTrail`, `MemoryCheckCard`, `CollectionShelf`, `DashboardPending`, `ExplorePathsPage`, `LearningPathDetailPage`
            └── studio/             # `TopicStudioPage` (lazy), `VisualBriefView`, `DiagramRenderer`, `AudioSparkPlayer`, `DeepDiveView`, `MasteryQuizView`, `VoiceFeynmanCard`, `MasteryStampModal`, `TutorDrawer`, `zine/ZinePageView`, `arcade/` (`ArcadeFloorView`, `GameResultCard`, 5 games)
```

---

## 2. Environment Variables & Production Configuration

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `SARVAM_API_KEY` | Yes (for shared server AI) | `""` | Server-side Sarvam AI key (never exposed to browser; users can also provide personal keys via encrypted BYOK). |
| `MONGODB_URI` | Recommended in prod; optional in dev | `""` | MongoDB Atlas URI (`/hackathon`). If omitted/unreachable locally, automatically uses LSP-identical `MemoryRepositories`. |
| `SESSION_SECRET` | Yes in prod (auto-generated in `render.yaml`) | Dev fallback | Secret key driving HMAC-SHA256 `ba_session` signing and SHA-256 derived AES-256-GCM BYOK encryption. |
| `CLIENT_URL` | Yes in prod | `http://localhost:5173` | Comma-separated CORS origin allowlist (e.g. `https://brain-arcade-sigma.vercel.app`). |
| `NODE_ENV` | Set to `production` on Render | `development` | Switches cookies to `SameSite=None; Secure` in production. |
| `PORT` | No | `4000` | Backend HTTP listening port. |

### Production IaC Files
- **`render.yaml`:** Configures `brainarcade-api` (`rootDir: server`, `buildCommand: npm install --include=dev && npm run build` so `@types/*` are installed under `NODE_ENV=production`, `startCommand: npm start`, `healthCheckPath: /api/health`).
- **`client/vercel.json`:** Rewrites `/api/:path*` → `https://brainarcade-api.onrender.com/api/:path*` before the `/(.*) → /index.html` SPA fallback, guaranteeing same-origin `HttpOnly` cookie delivery across all browsers.

---

## 3. Core Domain Schemas (`server/src/types/domain.ts`)

### 3.1 `IUser` & Multi-Track `ILearningPath`
- `IUser` stores `id`, `name`, `email` (unique, lowercased), `isDemo`, `fieldOfStudy`, `fieldsOfStudy[]`, `level`, `goal`, `goals[]`, `preferredLang` (`8` supported languages), `streakCount`, `lastActiveDate` (`YYYY-MM-DD`), `totalXp`, `learningPaths[]` (3 tracks), `activeLearningPathId`, and `dailySparkTitle`/`Teaser`/`Date`.
- `ILearningPath` holds `id`, `title`, `description`, `completionCriteria`, `estimatedMinutes`, `recommended`, `focusTag`, and ordered `modules[]` (`order`, `slug`, `title`, `summary`, `estimatedMinutes`). `DashboardService` enriches each module with server-computed sequential state (`mastered | active | locked`).

### 3.2 `ITopic` (Cached by `(slug, level, style)`)
- **`brief: ITopicBrief`:** `subtitle`, `estimatedSeconds`, `analogyTitle`, `analogy`, `diagram: IConceptDiagram` (`layout: 'flow'|'cycle'|'compare'`, `caption`, `exampleInput?`, `nodes[]` with `sampleState?` & `whatIfBroken?`, `edges[]`), `realWorldHook`, `audioScript`, `relatedTopics[]`.
- **`deepDive: ITopicDeepDive` (Version 2 — `DEEP_DIVE_VERSION = 2`):**
  - `primer?`: `{ whyItMatters, prerequisites: { term, meaning }[], objectives: string[] }`
  - `steps[]` (up to 6): `{ stepNumber, title, explanation, example, keyTakeaway, workedExample?: { label, detail }[], code?: { language, snippet }, checkpoint?: { question, options[3], correctIndex, explanation } }`
  - `misconceptions?`: `{ myth, truth }[]` + `commonPitfalls: string[]` (v1 compatibility)
  - `tradeoffs?`: `{ useWhen: string[], avoidWhen: string[] }`
  - `cheatSheet: string[]` + `explainItBack?`
- **`quiz: ITopicQuiz`:** `questions[]` (`3`–`10` scenario MCQs), `feynmanPrompt`, `expectedConcepts[]`.
- **`games?: Partial<Record<GameFormat, ITopicGame>>`:** Discriminated union keyed by `format` (`sort-rush | pipeline-builder | myth-buster | cloze-blitz | memory-pairs`).
- **`zine?: IZinePage`:** `zineTitle`, `stripSummary`, `panels[4]` (`panelNumber`, `panelTitle`, `visualDirection`, `speechBubble`, `takeawayLine`).

### 3.3 `IUserProgress`
- Keyed by `(userId, topicSlug)`: `status` (`brief_viewed | deep_dive_viewed | mastered`), `mcqScore`, `mcqTotal`, `voiceScore`, `voiceTranscript`, `voiceFeedback`, `gamesWon: GameFormat[]`, `zineCollected: boolean`, `xpEarned`, `masteredAt` (ISO timestamp powering 3-day spaced-repetition `MemoryCheckCard`), `updatedAt`.

---

## 4. Gamification & Mastery Math

- **Dynamic MCQ Pass Threshold (`getMinMcqToPass(total)`):** `2/3`, `4/5`, `5/7`, `7/10` (proportional ~67–80%).
- **Mastery Pass Rule:** `mcqScore >= getMinMcqToPass(mcqTotal)` **OR** `(voiceScore !== null && voiceScore >= 7)`.
- **XP Awards:** `+20 XP` per correct MCQ + `+30 XP` first-time mastery bonus + up to `+40 XP` scaled Voice Feynman bonus + `+15 XP` per newly won Arcade cabinet + `+15 XP` first Study Zine collection.
- **Streak Invariant:** `streakCount` increments strictly when mastering **Today's Daily Spark** (once per calendar day).

---

## 5. Verification Commands

```bash
npm run build              # Server TypeScript build + Client strict tsc & Vite production bundle
npm test --prefix server   # 10 Vitest suites — 55/55 automated tests
```
