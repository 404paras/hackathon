# BrainArcade — System Architecture & Technical Blueprint

> **Stack:** Full-Stack MERN + Strict TypeScript (`React 19 · Vite 6 · Tailwind CSS v4 · Framer Motion · Lucide` · `Node.js · Express · Mongoose · Multer v2 · Zod · Helmet · express-rate-limit · Vitest · sarvamai@1.1.25`)  
> **Live Production:** Vercel SPA + Edge Proxy (`https://brain-arcade-sigma.vercel.app`) → Render API (`https://brainarcade-api.onrender.com`) → MongoDB Atlas (`/hackathon`) + Sarvam AI Cloud  
> **Engineering Standard:** Strict **SOLID** layered architecture, zero `any`, defense-in-depth security, bounded memory/concurrency, and **`55/55` automated Vitest tests passing** across 10 suites.  
> **Related Docs:** [`docs/API.md`](./API.md) · [`docs/NON_FUNCTIONAL.md`](./NON_FUNCTIONAL.md) · [`SPEC.md`](../SPEC.md) · [`PRD.md`](../PRD.md)

---

## 1. Production Deployment & Request Lifecycle

```mermaid
flowchart TB
    subgraph Client["🖥️ Browser — React 19 Code-Split SPA (client/)"]
        SPA["History API Router (useAppRouter.ts)<br/>/ · /paths · /paths/:id · /topic/:title?tab=.. · /settings"]
        Hub["Home Hub<br/>NextActionHero · PathTrail · MemoryCheckCard · CollectionShelf"]
        Studio["Topic Studio (React.lazy)<br/>60s Brief + Simulator · Deep Dive v2 · 5 Arcade Games + Zine · Quiz + Voice · 6-Model Tutor"]
        SPA --> Hub
        SPA --> Studio
    end

    subgraph Vercel["▲ Vercel Edge Network (client/vercel.json)"]
        Proxy["Same-Origin Rewrite<br/>/api/:path* → Render API<br/>/(.*) → /index.html"]
    end

    subgraph Render["⚡ Render Web Service — Express Gateway (server/src/app.ts)"]
        GW["Security Middleware<br/>Helmet (CORP) · Strict CORS · 100kb Cap · Tiered Rate Limits (240 / 40 / 90)"]
        Auth["sessionAuth Middleware<br/>HMAC-SHA256 ba_session · IDOR Guards<br/>AES-256-GCM ba_byok → AsyncLocalStorage"]
        Val["Zod validateBody + stripControlChars<br/>Multer v2 Strict Audio Filter (5 MB)"]
        Ctrl["Thin Controllers → Domain Services (container.ts)<br/>Auth · Dashboard · Topic · Tutor · Speech · Progress"]
        Cache["Resilience & Bounded Caching<br/>BoundedCache(60) TTS · BoundedCache(4000) + mapLimit(6) Translate<br/>deepDiveSanitizer (v2) · gameSanitizers (5 cabinets)"]
        GW --> Auth --> Val --> Ctrl --> Cache
    end

    subgraph Data["🗄️ Persistence Layer (LSP Repositories)"]
        Mongo[("MongoDB Atlas M0<br/>/hackathon<br/>users · topics · userprogresses")]
        Mem[("MemoryRepositories<br/>Automatic Local Fallback")]
    end

    subgraph Sarvam["🇮🇳 Sarvam AI Cloud (sarvamai@1.1.25)"]
        LLM["Curriculum & 6-Model Tutor<br/>sarvam-105b · 105b-think · 105b-conversations<br/>deepseekv4.1-flash · gemma4 · qwen38-27b"]
        Speech["Voice AI<br/>bulbul:v4-flash (MP3 TTS)<br/>saaras:v4 (codemix STT)"]
        Trans["Multilingual AI<br/>mayura:v1 (10 Native Scripts)<br/>sarvam-105b (Hinglish)"]
    end

    Client -->|"Same-Origin HTTPS /api/*<br/>(credentials: include)"| Proxy
    Proxy --> GW
    Ctrl --> Mongo
    Ctrl -.->|"If MONGODB_URI unset"| Mem
    Cache --> LLM
    Cache --> Speech
    Cache --> Trans

    style Client fill:#FFFDF5,stroke:#111111,stroke-width:2.5px,color:#111111
    style Vercel fill:#FFE866,stroke:#111111,stroke-width:2.5px,color:#111111
    style Render fill:#FFFFFF,stroke:#111111,stroke-width:2.5px,color:#111111
    style Data fill:#A7F3D0,stroke:#111111,stroke-width:2.5px,color:#111111
    style Sarvam fill:#DDD6FE,stroke:#111111,stroke-width:2.5px,color:#111111
```

### Learner Active-Mastery Flow (Functional Loop)

```mermaid
flowchart LR
    Start(["1-Click Demo or<br/>2-Step Onboard"]) --> Hero["Home Hub<br/>NextActionHero + PathTrail"]
    Hero --> Brief["60s Visual Brief<br/>Diagram Simulator + Bulbul 1x-2x<br/>+ 10 Indian Languages"]
    Brief --> Dive["Deep Dive v2<br/>Primer · Worked Steps · Code<br/>Inline 3-Opt Checkpoints"]
    Brief --> Quiz
    Dive --> Arcade["5 Arcade Mini-Games<br/>+ 4-Panel Study Zine PNG"]
    Arcade --> Quiz["Mastery Quiz (3-10 MCQs)<br/>+ Saaras v4 Hinglish Voice"]
    Quiz -->|"Pass MCQ or Voice ≥ 7/10"| Seal["★ MASTERED SEAL ★<br/>+XP · Daily Spark Streak"]
    Seal -->|"After ≥ 3 Days"| Recall["MemoryCheckCard<br/>Spaced-Repetition Recall"]
    Recall --> Quiz

    style Start fill:#FFE866,stroke:#111,stroke-width:2px,color:#111
    style Hero fill:#FFFFFF,stroke:#111,stroke-width:2px,color:#111
    style Brief fill:#DDD6FE,stroke:#111,stroke-width:2px,color:#111
    style Dive fill:#FFFDF5,stroke:#111,stroke-width:2px,color:#111
    style Arcade fill:#FFE1D9,stroke:#111,stroke-width:2px,color:#111
    style Quiz fill:#FFE866,stroke:#111,stroke-width:2px,color:#111
    style Seal fill:#A7F3D0,stroke:#111,stroke-width:2.5px,color:#111
    style Recall fill:#DDD6FE,stroke:#111,stroke-width:2px,color:#111
```

---

## 2. SOLID Principles & Layer Boundaries

| Principle | Concrete Implementation in BrainArcade |
| --- | --- |
| **S — Single Responsibility** | Backend splits cleanly into `routes/` (HTTP binding & middleware), `validators/` (Zod contracts), `controllers/` (HTTP I/O), `services/` (domain rules), `repositories/` (storage), `integrations/sarvam/` (AI SDK + output sanitizers), and `utils/` (crypto, bounded cache, redaction). Frontend separates primitives (`components/ui/`), domain features (`features/`), stateful hooks (`hooks/`), utilities (`utils/`), and typed API modules (`services/api/`). |
| **O — Open/Closed** | Supported Indian languages (`LANGUAGE_CONFIG`), 6 Tutor chat models (`TUTOR_MODEL_CONFIG`), Sarvam model IDs (`SARVAM_MODELS`), dynamic MCQ pass thresholds (`getMinMcqToPass`), XP/Streak rules (`GAMIFICATION_CONFIG`), and quick-start skill presets are declarative config registries — adding a language or tutor model requires zero service rewrites. |
| **L — Liskov Substitution** | `MongoUserRepository`/`MemoryUserRepository`, `MongoTopicRepository`/`MemoryTopicRepository`, and `MongoProgressRepository`/`MemoryProgressRepository` satisfy identical async repository contracts (`repositories/interfaces.ts`). |
| **I — Interface Segregation** | Sarvam AI is divided into three narrow provider interfaces (`ICurriculumProvider`, `ISpeechProvider`, `ITranslationProvider`). `TutorService` only depends on `ICurriculumProvider`; `ProgressService` depends on no AI providers at all. |
| **D — Dependency Inversion** | Every service accepts interfaces through its constructor and is assembled in a single composition root (`server/src/container.ts`), enabling fast, isolated Vitest unit tests (`55/55` passing without network calls). |

---

## 3. Nine Sarvam AI Models & SDK Configurations

All upstream calls run through `getSarvamClient()` (`server/src/integrations/sarvam/sarvamClient.ts`), which checks Node's `AsyncLocalStorage` for a user's decrypted BYOK key before falling back to the server's singleton `SarvamAIClient` (`timeoutInSeconds: 45`, `maxRetries: 1`):

| # | Model ID | SDK Method & Key Options | Role in BrainArcade |
| --- | --- | --- | --- |
| 1 | **`sarvam-105b`** | `chat.completionsV2` (`reasoning_effort: "none"`, `response_format: { type: "json_object" }`) | 3-Track Learning Paths, Daily Sparks, 60s Visual Briefs + `IConceptDiagram`, Deep Dive v2, 5 Arcade Mini-Games, 4-panel Study Zines, dynamic 3–10 MCQs, Hinglish translation, and Voice Feynman 0–10 grading. |
| 2 | **`sarvam-105b-think`** | `chat.completionsV2` (`model: "sarvam-105b"`, `reasoning_effort: "low"`) | Selectable deep-reasoning mode inside the inline *"Wait, why?"* Micro-Tutor. |
| 3 | **`sarvam-105b-conversations`** | `chat.completionsV2` | Conversational Indic chat model in the Micro-Tutor drawer. |
| 4 | **`deepseekv4.1-flash-1214`** | `chat.completionsV2` (`reasoning_effort: "none"`) | CS & math-sharp tutor option in the Micro-Tutor drawer. |
| 5 | **`gemma4`** | `chat.completionsV2` | Ultra-fast concise tutor option in the Micro-Tutor drawer. |
| 6 | **`qwen38-27b`** | `chat.completionsV2` (`reasoning_effort: "none"`) | Fast structured technical tutor option in the Micro-Tutor drawer. |
| 7 | **`bulbul:v4-flash`** | `textToSpeech.convert` (`output_audio_codec: "mp3"`, per-language speaker) | Indian-accent Audio Sparks for Visual Briefs and per-step Deep Dive narration (`1x`–`2x` playback + Auto-Next), cached in `BoundedCache(60)`. |
| 8 | **`saaras:v4`** | `speechToText.transcribe` (`mode: "codemix"`) | Transcribes 15–25s browser WebM/MP4 voice clips for Home Hub Voice Topic Search & Voice Feynman Teach-It-Back. |
| 9 | **`mayura:v1`** | `text.translate` (`mode: "classic-colloquial"`, `output_script: "fully-native"` or `"spoken-form-in-native"`, `timeoutInSeconds: 15`) | Pure native script translation across **10 native Indian languages** (Hindi, Tamil, Telugu, Bengali, Marathi, Kannada, Gujarati, Malayalam, Punjabi & Odia), backed by `BoundedCache(4000)` and `mapLimit(..., 6)`. |
| 10 | **Language ID & Transliteration** | `text.identifyLanguage` + `text.transliterate` (`timeoutInSeconds: 12`) | Powers `QueryUnderstandingService` so Romanized Indic & native-script searches resolve to shared canonical English lessons with a one-tap opt-in language suggestion. |
| 11 | **Sarvam Vision / DocAI** | `docAi.parse` → `getStatus` → `getResults` (`output_format: "json"`, `50s` polling budget) | Powers **"Study My Notes"** (`POST /api/notes/parse`) — digitizes uploaded PDF/JPG/PNG study notes in reading order and turns them into a personal 4–6 module Learning Path. |

---

## 4. Key Backend Pipelines

### 4.1 Deterministic LLM Output Sanitization
LLMs can occasionally omit fields, oversize strings, or emit broken quiz indices. BrainArcade never trusts raw AI JSON directly:
1. **`extractJson` (`utils/jsonExtractor.ts`):** Strips markdown fences and isolates balanced JSON objects cleanly.
2. **`sanitizeDeepDive` (`integrations/sarvam/deepDiveSanitizer.ts`):**
   - Stamps `version: DEEP_DIVE_VERSION` (`2`). Cached topics with an older version automatically regenerate on next visit.
   - Clamps every field to safe display lengths (`explanation <= 1600`, `code.snippet <= 1500`, `steps <= 6`, `workedExample <= 6`).
   - Validates inline step `checkpoint` self-checks — **only keeps a checkpoint if it has a non-empty question, exactly 3 non-empty options, and integer `0 <= correctIndex <= 2`**.
   - Backfills legacy `commonPitfalls` from `misconceptions` so audio narration and v1 renderers remain backward-compatible.
3. **`gameSanitizers.ts`:** Validates all 5 discriminated-union `ITopicGame` payloads (`sort-rush`, `pipeline-builder`, `myth-buster`, `cloze-blitz`, `memory-pairs`), guaranteeing every cabinet is playable and scoreable.

### 4.2 Bounded Caching & Concurrency (`utils/boundedCache.ts`)
- **`BoundedCache<V>`:** Insertion-order FIFO bounded cache preventing unbounded memory growth on long-running Render instances:
  - `SpeechService.audioCache`: `max = 60` (keyed by `${languageCode}:${sha1(text)}`).
  - `SarvamTranslationProvider.cache`: `max = 4000` (keyed by `${sourceLang}>${targetLang}:${outputScript}:${text}`).
- **`mapLimit<T, R>(items, limit, fn)`:** Worker-pool concurrency limiter (`limit = 6` in `SarvamTranslationProvider`) preserving exact output array order while preventing upstream request storms.

### 4.3 Per-Request Encrypted BYOK Key Context

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser SPA (/settings?tab=aiKey)
    participant V as Vercel Edge (/api/*)
    participant E as Express (sessionAuth + keyVault)
    participant S as Sarvam AI Cloud

    B->>V: POST /api/auth/sarvam-key { apiKey }
    V->>E: Forward same-origin + ba_session cookie
    E->>S: 1-token sarvam-105b live check (15s, 0 retries)
    S-->>E: 200 OK (Key Valid)
    E->>E: AES-256-GCM seal (12B IV, AAD = "uid:{userId}") + SHA-256 fp
    E-->>B: Set-Cookie: ba_byok (HttpOnly; Secure; SameSite=None)<br/>JSON: { configured: true, hint: "sk_••••xxxx" }

    Note over B,S: Subsequent AI Request (e.g., Visual Brief / Deep Dive / TTS)
    B->>V: POST /api/topics/brief (cookies: ba_session, ba_byok)
    V->>E: Forward request
    E->>E: Verify HMAC ba_session → Unseal ba_byok with AAD "uid:{userId}"
    E->>E: runWithSarvamApiKey(key) via Node AsyncLocalStorage
    E->>S: sarvam-105b call scoped strictly to this request
    S-->>B: 200 OK (Topic JSON — key never persisted or logged)
```

---

## 5. Key Frontend Architecture Patterns

### 5.1 URL Routing & Code-Splitting (`useAppRouter.ts`, `App.tsx`)
- Lightweight History API router supporting `/`, `/paths`, `/paths/:pathId`, `/topic/:topicTitle?tab=brief|deepDive|arcade|quiz`, and `/settings?tab=track|experience|aiKey`.
- Heavy feature bundles (`TopicStudioPage`, `SettingsPage`, `ProfileModal`, `StampSeal`) are dynamically imported via `React.lazy` + `Suspense`, trimming initial load to ~`161 kB` gzipped.

### 5.2 Streamlined Home Hub Decision Architecture (`features/dashboard/`)
- **`NextActionHero` (`pickNextAction`):** Replaces competing dashboard banners with one priority-ranked next step (`unfinished local topic > Today's Daily Spark > active Learning Path module`), merging overlapping topic candidates so learners see combined reasons (e.g., *"Secures your 6d streak + Module 3 of 6"*).
- **`PathTrail`:** Visual sequential module progression for the active Learning Path.
- **`MemoryCheckCard` (`pickMemoryCheck`):** Spaced-repetition trigger surfacing the oldest mastered topic (`>= 3 days` old) not re-quizzed in the last 3 days (`recallKey` in `studyProgress.ts`).
- **`CollectionShelf`:** Unified shelf for earned circular Mastery Seals, collected Study Zine comics, and Shareable Learner Card export.

### 5.3 Resilient UX Utilities
- **`ErrorBlock.tsx`:** Consistent Neo-Brutalist retry card (`role="alert"`) across every Studio tab so transient API errors never dead-end a learner.
- **`studyProgress.ts`:** Fault-tolerant `localStorage` helpers persisting Deep Dive step index, in-flight quiz selections, last-opened topic, and spaced-repetition recall timestamps (silently degrading in private mode / quota limits).
- **`keyboard.ts`:** Typing-safe keyboard shortcut guard (`isTypingTarget`) enabling fast keyboard navigation across Studio tabs, Deep Dive steps, and Quiz options without interfering with text inputs.
- **Pure HiDPI `<canvas>` Exporters:** `profileCardCanvas.ts` (3-theme Learner Cards) and `exportZinePng.ts` (4-panel Study Zines) render vector-sharp PNGs natively without `html2canvas`.
- **Global Event Bus (`httpClient.ts` → `AppContext.tsx`):** Automatically dispatches `brainarcade:ai-unavailable` (opens BYOK guidance banner) and `brainarcade:session-expired` (cleanly resets expired sessions).

---

## 6. Design Decisions & Tradeoffs

| Decision | Why | What it costs |
| --- | --- | --- |
| All Sarvam calls run on the server | The API key never reaches the browser; a learner's own key (BYOK) is decrypted per request and scoped with `AsyncLocalStorage`, so it cannot leak between requests. | Every AI action needs a network hop to Render. |
| Vercel proxies `/api/*` to Render (same origin) | Browsers block third-party cookies, which would break the signed `HttpOnly` session cookie. | One more hop, and `vercel.json` must stay in sync with the Render URL. |
| Topics cached by `(slug, level, style)` in MongoDB | The same lesson is generated once and reused, which cuts AI cost and latency for repeat topics. | A cached lesson can be wrong for every learner until its cache entry is regenerated. `DEEP_DIVE_VERSION` forces regeneration when the format changes. |
| Deterministic sanitizers on LLM output (`deepDiveSanitizer.ts`, `gameSanitizers.ts`) | Model output is JSON that can be malformed or off-schema; sanitizing keeps the UI from crashing on it. | Bad content that is well-formed still passes through; sanitizers check shape, not truth. |
| Bounded caches and concurrency limits (`BoundedCache`, `mapLimit`) | Caps memory and parallel Sarvam calls on a small free-tier instance. | Cold entries are evicted, so popular audio can be regenerated. |
| In-memory repositories when `MONGODB_URI` is unset | Anyone can run the app locally with only a Sarvam key. | Data resets on restart; not for production. |
| Free-tier hosting (Render, Atlas M0) | Zero cost for a hackathon. | About 30 seconds of cold start after idle time; the UI shows a banner while it wakes. |

---

## 7. How to Extend BrainArcade

1. **Add a New Indian Language:**
   - Add the language code to `SupportedLang` in `server/src/types/domain.ts` and `client/src/types/index.ts`.
   - Register metadata in `LANGUAGE_CONFIG` (`server/src/config/constants.ts`) and `LANGUAGES` (`client/src/config/constants.ts`).
   - Add translations to `client/src/config/i18n.ts` (optional extra overrides in `i18nExtras.ts` automatically fall back to English).
2. **Add a New Tutor Model:**
   - Add the model ID to `TutorModelId` (`domain.ts`), `tutorModelEnum` (`topicValidators.ts`), and `TUTOR_MODEL_CONFIG` (`server/src/config/constants.ts` + client list).
3. **Add a New Arcade Mini-Game Cabinet:**
   - Add a discriminated union variant to `ITopicGame` (`domain.ts`), add its validator/sanitizer in `gameSanitizers.ts`, add its prompt schema in `promptTemplates.ts`, and mount its React component under `client/src/features/studio/arcade/games/` (note: UI primitives import 4 levels up `../../../../components/ui/...`).
4. **Swap the Persistence Backend (e.g., PostgreSQL / DynamoDB):**
   - Implement `IUserRepository`, `ITopicRepository`, and `IProgressRepository` from `server/src/repositories/interfaces.ts` and wire them in `server/src/container.ts` — zero changes needed in any service or controller.
