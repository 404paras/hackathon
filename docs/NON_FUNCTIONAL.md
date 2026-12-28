# BrainArcade — Non-Functional Requirements & Engineering Quality Specification

> This document specifies the **non-functional architecture** of BrainArcade across **Security & Privacy, Performance & Cost Efficiency, Reliability & Resilience, Scalability & Caching, Accessibility & UX Ergonomics, Observability & Hygiene, Maintainability**, and **Automated Verification**.

---

## 1. Security & Privacy Architecture

BrainArcade is engineered with **defense-in-depth** so credentials, user sessions, and upstream AI keys are protected across every trust boundary.

### 1.1 Threat Model & Implemented Controls

| Threat Vector | Control Implemented | Source Location |
| --- | --- | --- |
| **Session Hijacking / XSS Cookie Theft** | `ba_session` is stored strictly in an `HttpOnly` cookie (`SameSite=None; Secure` in production, `SameSite=Lax` locally), signed with **HMAC-SHA256** and verified via constant-time **`crypto.timingSafeEqual`**. Token lifetime is bounded to **14 days** (`1,209,600s`). | `server/src/middleware/sessionAuth.ts` |
| **Third-Party Cookie Blocking (Safari / Brave / Firefox / Incognito)** | Production Vercel edge rewrites (`/api/:path* → https://brainarcade-api.onrender.com/api/:path*`) serve API traffic on the **same origin** as the SPA, keeping `HttpOnly` cookies reliable across all browsers without exposing `VITE_API_BASE_URL`. | `client/vercel.json` |
| **Broken Object Level Authorization (IDOR)** | Every user-scoped route enforces `requireAuth` plus `requireParamOwnership('userId')` or `requireBodyUserOwnership`, rejecting cross-user access with `403 FORBIDDEN`. | `server/src/middleware/sessionAuth.ts`, `server/src/routes/*.ts` |
| **Plaintext Exposure of User BYOK API Keys** | User-supplied Sarvam keys are live-tested via a 1-token `sarvam-105b` verification call before acceptance, encrypted with **AES-256-GCM** (12-byte random IV, domain-separated SHA-256 key derived from `brainarcade:byok:v1:${SESSION_SECRET}`, **AAD bound to `uid:${userId}`** so a stolen cookie cannot be replayed under another account), stored only in an `HttpOnly` `ba_byok` cookie with a non-reversible **SHA-256** fingerprint & masked hint (`sk_••••xxxx`), and isolated per-request via Node **`AsyncLocalStorage`**. Keys are **never** written to MongoDB or returned to the browser. | `server/src/utils/keyVault.ts`, `server/src/integrations/sarvam/sarvamClient.ts` |
| **Credential / Path / Vendor Billing Leakage** | `logRedactor.ts` strips API keys, bearer tokens, cookies, file paths, and sensitive env names from logs. `mapSarvamError` maps upstream `401/402/403` to generic safe `503 AI_SERVICE_UNAVAILABLE` responses without revealing `.env` variable names, DB modes, or vendor billing state. | `server/src/utils/logRedactor.ts`, `server/src/middleware/errorHandler.ts`, `server/src/integrations/sarvam/sarvamClient.ts` |
| **Cross-Origin Abuse & Header Hardening** | `app.disable('x-powered-by')`, `helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })`, and strict `CLIENT_URL` origin allowlist (`403 CORS_FORBIDDEN` for unknown origins). | `server/src/app.ts` |
| **DoS / Quota Exhaustion / Oversized Payloads** | `express.json({ limit: '100kb' })` + 3-tier `express-rate-limit` (`draft-7` standard headers, returning `429 RATE_LIMITED`): **General** `240 req / 15 min`, **Auth** `40 req / 15 min`, **AI & Speech** `90 req / 15 min`. | `server/src/app.ts`, `server/src/middleware/rateLimiters.ts` |
| **Malicious File / Audio Uploads** | `multer` v2 in-memory storage capped at **`5 MB`**, `1` file max, `10` form fields max, with strict dual validation on both **MIME allowlist** (`audio/webm`, `audio/ogg`, `audio/mpeg`, `audio/mp3`, `audio/mp4`, `audio/wav`, `audio/aac`, `audio/flac`, `video/webm`) and **file extension allowlist** (`400 INVALID_AUDIO_TYPE`). | `server/src/routes/sarvamRoutes.ts` |
| **Injection & Control-Character Pollution** | Every route validates inputs via strict **Zod** schemas (`validateBody`) with `stripControlChars` sanitization, strict identifier regexes (`/^[a-zA-Z0-9_-]+$/`), slug regexes (`/^[a-z0-9-]+$/`), and cross-field invariants (e.g., `mcqScore <= mcqTotal`). | `server/src/validators/*.ts`, `server/src/utils/sanitize.ts` |

### 1.2 Data Privacy & Client Storage Boundaries
- **Server-Side Persistence:** Only non-secret learner metadata (name, email, learning preferences, streaks, XP, mastery progress) and reusable topic curriculum caches are persisted in MongoDB.
- **Browser `localStorage`:** Stores *only* non-sensitive, per-learner study convenience state (Deep Dive step index, in-flight quiz selections, last-opened topic, spaced-repetition recall timestamps via `studyProgress.ts`). No auth tokens or API keys ever touch `localStorage` or `sessionStorage`.

---

## 2. Performance & AI Cost Efficiency

```mermaid
flowchart LR
    Req["Incoming Request"] --> M1{"MongoDB Topic Cache<br/>(slug, level, style, v2)"}
    M1 -->|"Hit"| Fast1["Instant JSON (~20ms)"]
    M1 -->|"Miss"| LLM["sarvam-105b<br/>reasoning_effort: none"] --> San["deepDiveSanitizer v2 /<br/>gameSanitizers"] --> Save["Persist to MongoDB"]

    TTS["TTS Request"] --> C1{"BoundedCache(60)<br/>lang:sha1(text)"}
    C1 -->|"Hit"| Fast2["Cached MP3"]
    C1 -->|"Miss"| Bulbul["bulbul:v4-flash (mp3)"]

    TR["Translate Array (≤60)"] --> Pool["mapLimit(texts, 6)"] --> C2{"BoundedCache(4000)<br/>pair:script:text"}
    C2 -->|"Hit"| Fast3["Cached Native String"]
    C2 -->|"Miss"| Mayura["mayura:v1 (15s timeout)"]

    style M1 fill:#A7F3D0,stroke:#111,stroke-width:2px,color:#111
    style C1 fill:#FFE866,stroke:#111,stroke-width:2px,color:#111
    style C2 fill:#DDD6FE,stroke:#111,stroke-width:2px,color:#111
    style Pool fill:#FFE1D9,stroke:#111,stroke-width:2px,color:#111
```

### 2.1 Multi-Tier Caching Strategy

| Cache Layer | Backing Store | Capacity / Keying | Purpose & Savings |
| --- | --- | --- | --- |
| **Topic Curriculum Cache** | MongoDB `topics` collection (or Memory repo) | Keyed by `(slug, level, style)` (+ `DEEP_DIVE_VERSION = 2` check) | Eliminates redundant `sarvam-105b` generations for Visual Briefs, Deep Dives, Quizzes, Arcade Games, and Study Zines across repeat visits and learners. |
| **TTS Audio Spark Cache** | `BoundedCache` in `SpeechService` | **60 entries** (FIFO eviction), keyed by `${languageCode}:${sha1(text)}` | Prevents repeated `bulbul:v4-flash` calls for identical narrations while bounding RAM usage from base64 MP3 blobs. |
| **Translation String Cache** | `BoundedCache` in `SarvamTranslationProvider` | **4,000 entries** (FIFO eviction), keyed by `${sourceLang}>${targetLang}:${outputScript}:${trimmed}` | Makes repeated language switching and hub revisits near-instant without re-calling `mayura:v1`. |
| **Bounded Concurrency Pool** | `mapLimit(texts, 6, ...)` | Max **6 parallel** upstream translation requests | Prevents large Deep Dive translations from spiking upstream rate limits or saturating event-loop sockets while keeping latency low. |
| **Client Translation & Audio Memoization** | React hooks (`useTopicTranslation`, `useAudioSpark`) | Per-session in-memory client map | Instant toggle between languages and replay of already-fetched MP3 blobs at `1x`–`2x` speed. |

### 2.2 Frontend Bundle & Rendering Performance
- **Route & Modal Code-Splitting (`React.lazy`):** Heavy feature views are split into on-demand Vite chunks so initial Home Hub load stays lean:
  - Core shell (`index-*.js`): ~`161 kB` gzipped
  - `TopicStudioPage`: ~`33.2 kB` gzipped (loaded only on `/topic/:title`)
  - `ProfileModal`: ~`6.7 kB` gzipped (loaded only when opening Share Card Studio)
  - `SettingsPage`: ~`4.4 kB` gzipped (loaded only on `/settings`)
  - `StampSeal`: ~`1.1 kB` gzipped
- **Zero-Overhead PNG Exports:** Shareable Learner Cards (`profileCardCanvas.ts`) and 4-panel Study Zines (`exportZinePng.ts`) render directly onto HiDPI HTML5 `<canvas>` — avoiding heavy DOM-cloning libraries (`html2canvas`) and Tailwind v4 `oklch()` color parsing bugs.
- **Fast Sarvam Model Configuration:**
  - `sarvam-105b` uses `reasoning_effort: "none"` + `response_format: { type: "json_object" }` for fast (~2s) structured JSON without wasted thinking tokens (reserving `reasoning_effort: "low"` strictly for opt-in `sarvam-105b-think` tutor queries).
  - `bulbul:v4-flash` outputs compressed **`mp3`** (~3.5× smaller than WAV) for fast mobile streaming.

---

## 3. Reliability, Resilience & Fault Tolerance

| Failure Scenario | Engineered Recovery Behavior |
| --- | --- |
| **Upstream Sarvam Timeout or Transient Failure** | Explicit SDK budgets: **`45s` timeout + `1` retry** for curriculum generation (preventing ~2.5-min hangs), **`15s` timeout + `1` retry** for Mayura translation, and **`15s` timeout + `0` retries** for BYOK key verification. |
| **Shared Server AI Quota Exhausted (`401/402/403/429`)** | `httpClient.ts` dispatches a global `brainarcade:ai-unavailable` custom event; the UI displays an immediate guided banner routing to `/settings?tab=aiKey` so learners can plug in their own encrypted Sarvam API key without losing progress. |
| **Expired or Cleared Session Cookie (`401`)** | `httpClient.ts` dispatches `brainarcade:session-expired` (excluding public auth endpoints) so `AppContext` gracefully resets UI state without stuck screens. |
| **Malformed / Hallucinated LLM JSON** | Every AI response passes through `extractJson` (`jsonExtractor.ts`) plus deterministic structural sanitizers: **`deepDiveSanitizer.ts`** (clamps lengths, drops malformed checkpoints unless `options.length === 3` and `0 <= correctIndex <= 2`, backfills `commonPitfalls` for v1 compatibility) and **`gameSanitizers.ts`** (enforces valid items/buckets/order/pairs across all 5 Arcade cabinets). |
| **Version Skew on Cached Deep Dives** | `DEEP_DIVE_VERSION = 2` stamps every sanitized Deep Dive; cached v1 documents are automatically upgraded on next visit while remaining render-safe. |
| **Studio Tab Generation Failure** | Dead-end-free **`ErrorBlock.tsx`** (`role="alert"`) displays a clear localized reason with a one-tap **Try Again** retry button across Brief, Deep Dive, Arcade, and Mastery Quiz. |
| **MongoDB Unavailable or Unconfigured Locally** | `connectDB()` detects missing/unreachable `MONGODB_URI` and transparently substitutes LSP-identical `MemoryRepositories` pre-seeded with the Aarav demo persona. |
| **Private Browsing / Full `localStorage` Quota** | All `studyProgress.ts` helpers (`readStored`, `writeStored`, `clearStored`) wrap storage I/O in `try/catch` and degrade silently to stateless operation. |

---

## 4. Usability, Accessibility & Internationalization (i18n)

- **Mobile-First, Tablet-Native, Desktop-Crisp (`360px`–`1280px+`):**
  - Zero horizontal overflow (`overflow-x: hidden`), `viewport-fit=cover` safe-area support, `grid-cols-2 sm:grid-cols-4` Studio tab bar, and full-screen mobile bottom-sheet `TutorDrawer` (`sm:max-w-md` side drawer on desktop).
  - Minimum **`44px × 44px`** touch targets on interactive controls, cards, audio players, and quiz options.
- **Custom Accessible Controls:** Zero raw OS `<select>` dropdowns anywhere in the app — replaced by Neo-Brutalist `ArcadeDropdown` and `LanguagePicker` popovers with consistent cross-OS typography and focus styling.
- **Typing-Safe Keyboard Navigation (`client/src/utils/keyboard.ts`):** Keyboard shortcuts accelerate Topic Studio, Deep Dive step traversal, and Mastery Quiz answering while `isTypingTarget()` automatically suppresses shortcuts whenever focus is inside `<input>`, `<textarea>`, `<select>`, or `contentEditable` elements.
- **Extensible 8-Language Localization (`i18n.ts` + `i18nExtras.ts`):**
  - Supports **12 Comfort Languages**: English, Hinglish, and **10 native Indian languages** — Hindi (`हिन्दी`), Tamil (`தமிழ்`), Telugu (`తెలుగు`), Bengali (`বাংলা`), Marathi (`मराठी`), Kannada (`ಕನ್ನಡ`), Gujarati (`ગુજરાતી`), Malayalam (`മലയാളം`), Punjabi (`ਪੰਜਾਬੀ`), and Odia (`ଓଡ଼ିଆ`).
  - `getUi(lang)` merges strict per-language dictionaries with `UiExtras` English defaults and optional per-language overrides so new product copy never blocks shipping or breaks any language.
  - Pure native reading (`fully-native`) vs. natural TTS pronunciation (`spoken-form-in-native`) are cleanly separated in `SarvamTranslationProvider`.

---

## 5. Maintainability, Observability & Deployment Operations

- **Strict Type Safety:** `strict: true` across both `server/tsconfig.json` and `client/tsconfig.json` with **zero `any`** types and discriminated unions (`ITopicGame`, `StudioTab`, `AppRoute`).
- **SOLID & Modularity:** Single composition root (`server/src/container.ts`) decouples Express routes from services, persistence, and AI adapters.
- **Production Infrastructure as Code:**
  - `render.yaml` defines the Render Web Service (`rootDir: server`, `buildCommand: npm install --include=dev && npm run build` so `@types/*` compile cleanly even when `NODE_ENV=production`, `/api/health` liveness probe, auto-generated `SESSION_SECRET`).
  - `client/vercel.json` defines same-origin `/api/:path*` edge proxying and SPA fallback routing.
  - *Operational Note:* Render's free tier spins down after ~15 minutes of inactivity; the first request after idle incurs a cold-start wake-up (~20–40s), after which requests hit warm Node + bounded caches.
- **Safe Structured Logging:** Server error logs emit compact redacted summaries (`summarizeSafeError`) with status codes and operation context while strictly excluding raw request bodies, cookies, headers, and API keys.

---

## 6. Automated Test & Verification Matrix

Verified via `npm test --prefix server` (**`55/55` tests passing across 10 Vitest suites**) and `npm run build` (strict `tsc` + `vite build`):

| Test Suite | File | Scope Verified |
| --- | --- | --- |
| **Security & BYOK Suite** | `server/src/security/security.test.ts` | HMAC-SHA256 `ba_session` signing/tamper rejection, `401` unauthenticated & `403` IDOR ownership guards, `403 CORS_FORBIDDEN`, AES-256-GCM BYOK AAD user-binding & tamper rejection, secret redaction in logs/responses, Multer audio MIME/ext filtering. |
| **Gamification & Streak Suite** | `server/src/services/ProgressService.test.ts` | Dynamic MCQ pass thresholds (`2/3`, `4/5`, `5/7`, `7/10`), Voice Feynman rescue (`>= 7/10`), XP calculation, Daily Spark strict streak gating, Arcade game & Study Zine XP idempotency. |
| **Learning Paths Suite** | `server/src/services/LearningPath.test.ts` | Sequential module unlocking (`mastered` → `active` → `locked`), multi-track switching, non-repeating path regeneration (`excludeTitles`), and XP/Streak/Seal preservation across track switches. |
| **Arcade Sanitizers Suite** | `server/src/integrations/sarvam/gameSanitizers.test.ts` | Structural validation & sanitization across all 5 Arcade game payloads (`sort-rush`, `myth-buster`, `pipeline-builder`, `memory-pairs`, `cloze-blitz`). |
| **Deep Dive v2 Sanitizer Suite** | `server/src/integrations/sarvam/deepDiveSanitizer.test.ts` | Length clamping, invalid 3-option checkpoint pruning, `DEEP_DIVE_VERSION = 2` tagging, and v1 `commonPitfalls` backfill. |
| **Bounded Cache & Concurrency Suite** | `server/src/utils/boundedCache.test.ts` | `BoundedCache` FIFO capacity eviction and `mapLimit` bounded-concurrency ordering guarantees. |
