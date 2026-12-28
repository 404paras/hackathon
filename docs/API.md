# BrainArcade — REST API Reference

> **Production Same-Origin Proxy (Recommended):** `https://brain-arcade-sigma.vercel.app/api` *(rewritten at Vercel edge to Render)*  
> **Direct API Origin (Render):** `https://brainarcade-api.onrender.com/api`  
> **Local Development:** `http://localhost:4000/api` *(proxied automatically by Vite on `http://localhost:5173/api`)*

---

## Authentication, Cookies & Rate Limiting

- **Session Cookie (`ba_session`):** HMAC-SHA256 signed `HttpOnly` cookie (`14-day` TTL). Uses `SameSite=None; Secure` in production (`SameSite=Lax` in local dev) and is served **same-origin** via Vercel's `/api/:path*` rewrite so Safari, Brave, Firefox, and Incognito never block auth cookies.
- **Encrypted BYOK Cookie (`ba_byok`):** Optional user-supplied Sarvam API key encrypted with **AES-256-GCM** (AAD-bound to `uid:${userId}`), stored strictly in an `HttpOnly` cookie and injected per-request via Node `AsyncLocalStorage`.
- **Ownership Protection (IDOR Guard):** Routes marked **🔒** require a valid `ba_session` cookie (`401 UNAUTHENTICATED`). User-scoped routes additionally verify that `:userId` or `body.userId` matches the authenticated session user (`403 FORBIDDEN`).
- **Payload Caps:** JSON request bodies are capped at **`100kb`**; audio `multipart/form-data` uploads are capped at **`5 MB`** (1 file, strict audio MIME + extension allowlist); study notes `multipart/form-data` uploads (`POST /api/notes/parse`) are capped at **`10 MB`** (strict `PDF / JPG / PNG` MIME + extension allowlist).
- **Tiered Rate Limits (`draft-7` standard headers, error code `429 RATE_LIMITED`):**
  - **General (`/api/*`):** `240` requests / `15 min`
  - **Auth (`/api/auth/login`, `/onboard`, `/demo`, `/sarvam-key` POST):** `40` requests / `15 min`
  - **AI, Speech & Vision (`/api/dashboard/:id/regenerate-paths`, `/api/topics/*`, `/api/tutor/*`, `/api/sarvam/*`, `/api/notes/*`):** `90` requests / `15 min`

### Uniform Sanitized Error Envelope
All errors return a consistent JSON structure (never leaking `.env` variable names, file paths, DB modes, or raw credentials):
```json
{
  "error": "Human-readable message",
  "code": "ERROR_CODE",
  "details": {}
}
```

---

## 1. Health

### `GET /api/health`
Minimal liveness probe used by Render health checks (`healthCheckPath: /api/health`).
```json
{
  "status": "ok",
  "timestamp": "2026-12-26T10:30:00.000Z"
}
```

---

## 2. Auth, Profile & Encrypted BYOK Vault (`/api/auth`)

### `POST /api/auth/login` *(Auth Rate Limited)*
Signs in a returning learner by email and sets `ba_session`.
- **Body:** `{ "email": "aarav@example.com" }`
- **Response (`200`):** `{ "found": true, "user": IUser }` *(or `{ "found": false, "user": null }`)*

### `POST /api/auth/onboard` *(Auth Rate Limited)*
Creates a new learner profile (`409 EMAIL_ALREADY_EXISTS` on duplicate email) and sets `ba_session`.
- **Body:**
  ```json
  {
    "name": "Priya Nair",
    "email": "priya@example.com",
    "fieldOfStudy": "System Design",
    "fieldsOfStudy": ["System Design", "AI & LLMs"],
    "level": "intermediate",
    "goal": "Crack technical interviews",
    "goals": ["Crack technical interviews", "Build production projects"],
    "preferredLang": "hinglish"
  }
  ```
- **Response (`200`):** `{ "user": IUser }`

### `POST /api/auth/demo` *(Auth Rate Limited)*
Enters or resets the pre-seeded Demo Persona (**Aarav Sharma** — 6-day streak, 420 XP, 4 mastered modules, cached *Consistent Hashing* lesson) and sets `ba_session`.
- **Body:** `{ "reset": false }` *(optional)*
- **Response (`200`):** `{ "user": IUser }`

### `GET /api/auth/me` 🔒
Returns the currently authenticated learner from `ba_session` (`401 UNAUTHENTICATED` if absent/expired).
- **Response (`200`):** `{ "user": IUser }`

### `POST /api/auth/logout`
Clears both `ba_session` and `ba_byok` cookies.
- **Response (`200`):** `{ "ok": true }`

### `PATCH /api/auth/profile/:userId` 🔒 *(Param Ownership Guard)*
Updates learner preferences (`preferredLang`, `level`, `fieldOfStudy`, `fieldsOfStudy`, `goal`, `goals`). Changing Fields, Level, or Goals clears cached Learning Paths and resets `dailySparkTitle`/`Teaser`/`Date` so fresh tracks generate immediately while **preserving XP, Streak & Mastery Seals**.
- **Response (`200`):** `{ "user": IUser }`

### `PATCH /api/auth/learning-path` 🔒
Switches the learner's active Learning Path from their 3-track catalog while preserving XP, Streak & Mastery Seals.
- **Body:** `{ "userId": "...", "pathId": "path_..." }`
- **Response (`200`):** `{ "user": IUser }`

### `GET /api/auth/sarvam-key` 🔒
Returns BYOK status without ever returning the plaintext key.
- **Response (`200`):** `{ "configured": true, "hint": "sk_••••a9f2", "keyHashPrefix": "4f8c9a12" }`

### `POST /api/auth/sarvam-key` 🔒 *(Auth Rate Limited)*
Live-tests a candidate Sarvam API key via a 1-token `sarvam-105b` verification call (`15s` timeout, `0` retries; rejects invalid keys with `400 INVALID_API_KEY`). Seals valid keys with **AES-256-GCM** (AAD `uid:${userId}`) inside `HttpOnly` `ba_byok`.
- **Body:** `{ "apiKey": "sk_..." }`
- **Response (`200`):** `{ "configured": true, "hint": "sk_••••xxxx", "keyHashPrefix": "..." }`

### `DELETE /api/auth/sarvam-key` 🔒
Clears `ba_byok` and restores the default server AI key.
- **Response (`200`):** `{ "configured": false, "hint": null, "keyHashPrefix": null }`

---

## 3. Dashboard & Multi-Track Learning Paths (`/api/dashboard`)

### `GET /api/dashboard/:userId` 🔒 *(Param Ownership Guard)*
Returns the complete Home Hub payload:
- `user`: Learner profile
- `dailySpark`: `{ title, slug, teaser, estimatedSeconds, completedToday, streakEligible }`
- `learningPath`: Active sequential `IDashboardLearningPath` (`modules` enriched with `mastered | active | locked` status + `activeModule`)
- `learningPaths`: Full 3-track catalog (`IDashboardLearningPath[]`)
- `activeLearningPathId`: Active track ID
- `progress`: `IUserProgress[]` history (including `masteredAt` for client-side 3-day spaced-repetition Memory Checks)
- `stats`: `{ masteredCount, totalXp, streakCount, avgMcqAccuracy }`

### `POST /api/dashboard/:userId/regenerate-paths` 🔒 *(Param Ownership + AI Rate Limited)*
Generates **3 brand-new, non-repeating Learning Paths** tailored to the learner's current Fields, Level, and Goals (passing prior track titles via `excludeTitles`), sets the new Recommended track active, preserves all XP/Streaks/Mastery Seals, and returns the refreshed dashboard payload.

---

## 4. Topics, Deep Dive v2, Arcade Mini-Games & Study Zines (`/api/topics`, AI Rate Limited)

All `/api/topics/*` routes require `requireAuth` + `requireBodyUserOwnership`. Valid `style` values: `"eli12" | "practical" | "interview"` (default `"practical"`).

### `POST /api/topics/daily` 🔒
Generates or shuffles Today's Daily Spark (`sarvam-105b`).
- **Body:** `{ "userId": "...", "shuffle": true, "excludeTitles": ["Consistent Hashing"] }`
- **Response (`200`):** `{ "dailySpark": { "title", "slug", "teaser", "estimatedSeconds" } }`

### `POST /api/topics/brief` 🔒
Returns a cached or newly generated **60-Second Visual Brief** including Analogy, interactive `IConceptDiagram` (`layout: "flow"|"cycle"|"compare"`, `exampleInput`, `nodes` with `sampleState` & `whatIfBroken`, `edges`), Real-World Hook, Bulbul `audioScript`, and `relatedTopics`.
- **Body:** `{ "userId": "...", "topicTitle": "Consistent Hashing", "style": "practical", "forceRegenerate": false }`
- **Response (`200`):** `{ "topic": ITopic, "cached": boolean }`

### `POST /api/topics/deep-dive` 🔒
Returns a sanitized **Deep Dive v2** (`version: 2`, validated via `deepDiveSanitizer.ts`). Cached v1 documents automatically upgrade on next view.
- **Body:** `{ "userId": "...", "topicTitle": "Consistent Hashing", "style": "practical", "forceRegenerate": false }`
- **Response (`200`):** `{ "topic": ITopic, "cached": boolean }` where `topic.deepDive` contains:
  - `version`: `2`
  - `primer`: `{ whyItMatters, prerequisites: [{ term, meaning }], objectives: string[] }`
  - `steps` (up to 6): `{ stepNumber, title, explanation, example, keyTakeaway, workedExample?: [{ label, detail }], code?: { language, snippet }, checkpoint?: { question, options[3], correctIndex, explanation } }`
  - `misconceptions`: `[{ myth, truth }]` + `commonPitfalls` (v1 fallback list)
  - `tradeoffs`: `{ useWhen: string[], avoidWhen: string[] }`
  - `cheatSheet`: `string[]` (up to 6) + `explainItBack` prompt

### `POST /api/topics/quiz` 🔒
Returns a **Dynamic Mastery Quiz** (`3`–`10` scenario MCQs + Voice Feynman prompt + `expectedConcepts`). Supports non-repeating fresh retries.
- **Body:**
  ```json
  {
    "userId": "...",
    "topicTitle": "Consistent Hashing",
    "style": "practical",
    "questionCount": 5,
    "excludeQuestions": ["Server S2 crashes..."],
    "forceFresh": true
  }
  ```
- **Response (`200`):** `{ "topic": ITopic, "cached": boolean }`

### `POST /api/topics/game` 🔒
Generates and sanitizes (`gameSanitizers.ts`) any of the **5 playable Arcade Mini-Game cabinets**.
- **Body:** `{ "userId": "...", "topicTitle": "Consistent Hashing", "style": "practical", "format": "sort-rush" | "pipeline-builder" | "myth-buster" | "cloze-blitz" | "memory-pairs" }`
- **Response (`200`):** `{ "game": ITopicGame, "cached": boolean }`

### `POST /api/topics/zine` 🔒
Generates a 4-panel **Study Zine Comic** (`zineTitle`, `stripSummary`, `panels[4]`) ready for HiDPI HTML5 `<canvas>` PNG export.
- **Body:** `{ "userId": "...", "topicTitle": "Consistent Hashing", "style": "practical" }`
- **Response (`200`):** `{ "zine": IZinePage, "cached": boolean }`

---

## 5. Inline 6-Model Micro-Tutor (`/api/tutor`, AI Rate Limited)

### `POST /api/tutor/chat` 🔒
Contextual *"Wait, why?"* tutor supporting 6 live Sarvam v2 chat models.
- **Body:**
  ```json
  {
    "topicTitle": "Consistent Hashing",
    "level": "intermediate",
    "language": "hinglish",
    "history": [{ "role": "user", "content": "Why virtual nodes?" }],
    "question": "How many virtual nodes per server is typical?",
    "modelId": "sarvam-105b"
  }
  ```
  - Valid `modelId`: `"sarvam-105b"` (default) | `"sarvam-105b-think"` | `"sarvam-105b-conversations"` | `"deepseekv4.1-flash-1214"` | `"gemma4"` | `"qwen38-27b"`.
  - Max `history`: `12` messages (`<= 1500` chars each); max `question`: `600` chars.
- **Response (`200`):** `{ "answer": string, "followUps": string[], "modelId": string }`

---

## 6. Sarvam Speech & Multilingual AI (`/api/sarvam`, AI Rate Limited)

### `POST /api/sarvam/tts` 🔒 (`bulbul:v4-flash`)
Synthesizes MP3 narration cached server-side in `BoundedCache(60)` by `${languageCode}:${sha1(text)}`.
- **Body:** `{ "text": "..." (1..2200 chars), "languageCode": "en-IN" | "hinglish" | "hi-IN" | "ta-IN" | "te-IN" | "bn-IN" | "mr-IN" | "kn-IN" | "gu-IN" | "ml-IN" | "pa-IN" | "od-IN" }`
- **Response (`200`):** `{ "audioBase64": string, "mimeType": "audio/mpeg" }`

### `POST /api/sarvam/translate` 🔒 (`mayura:v1` + `sarvam-105b` Hinglish adapter)
Translates up to `60` strings (`<= 1800` chars each) using `mayura:v1` (`classic-colloquial`, `BoundedCache(4000)`, `mapLimit(..., 6)`) across 10 native Indian languages or `sarvam-105b` when Hinglish is source or target.
- **Body:**
  ```json
  {
    "texts": ["Imagine a circular dinner table..."],
    "targetLang": "hi-IN",
    "sourceLang": "en-IN",
    "purpose": "reading"
  }
  ```
  - `purpose: "reading"` emits `output_script: "fully-native"`; `purpose: "audio"` emits `output_script: "spoken-form-in-native"` for natural Bulbul TTS pronunciation.
- **Response (`200`):** `{ "translatedTexts": string[] }`

### `POST /api/sarvam/understand-query` 🔒 (`identifyLanguage` + `transliterate` + `mayura:v1` + `sarvam-105b`)
Resolves any native-script or Romanized Indic topic query (e.g. `"recursion kya hota hai"` or `"ரிகர்ஷன்"`) into a clean canonical English lesson title while preserving detected language and native text (`BoundedCache(1000)`, English fast-path, fail-open fallback).
- **Body:** `{ "query": "recursion kya hota hai" }` (`1..200` chars)
- **Response (`200`):**
  ```json
  {
    "canonicalTitle": "Recursion",
    "detectedLang": "hi-IN",
    "script": "Latn",
    "nativeText": "रिकर्ज़न क्या होता है",
    "rawQuery": "recursion kya hota hai",
    "wasTransformed": true
  }
  ```

### `POST /api/sarvam/stt-topic` 🔒 (`saaras:v4`, `mode: "codemix"` + `QueryUnderstandingService`)
Transcribes a spoken custom topic query (`multipart/form-data`, field `audio`, max `5 MB`, strict audio MIME + extension check) and resolves it via `QueryUnderstandingService`.
- **Response (`200`):** `{ "transcript": string, "languageCode": string, "understanding"?: IQueryUnderstandingResult }`

### `POST /api/sarvam/stt-grade` 🔒 (`saaras:v4` + `sarvam-105b`)
Transcribes a 15–25s Voice Feynman explanation (`multipart/form-data`: `audio` file + `topicTitle`, `feynmanPrompt`, `expectedConcepts`) and grades conceptual clarity on a `0–10` scale.
- **Response (`200`):** `{ "transcript": string, "detectedLanguage": string, "score": number, "feedback": string, "strength": string, "missingPoint": string }`

---

## 7. Study My Notes — Sarvam Vision / DocAI (`/api/notes`, AI Rate Limited)

### `POST /api/notes/parse` 🔒 (`docAi.parse` → `getStatus` → `getResults` + `sarvam-105b`)
Digitizes an uploaded PDF, JPG, or PNG of lecture slides, textbook pages, or handwritten notes (`multipart/form-data`, field `file`, max `10 MB`, optional `language` and `contentType: "mixed" | "handwritten" | "printed"`), polls DocAI within a `50s` edge-safe budget, stitches blocks in reading order, and generates a personal 4–6 module Learning Path (`focusTag: "From Your Notes"`), setting it as the learner's active track while preserving all existing paths, XP, and streaks.
- **Response (`201`):** `{ "path": ILearningPath, "dashboard": IDashboardData, "pageCount": number, "charCount": number }`
- **Error Codes:** `400 INVALID_NOTES_TYPE`, `422 NOTES_UNREADABLE`, `422 NOTES_PARSE_FAILED`, `422 NOTES_INSUFFICIENT_CONCEPTS`, `504 NOTES_PARSE_TIMEOUT`.

---

## 8. Mastery Progress & Gamification (`/api/progress`)

All `/api/progress/*` routes require `requireAuth` + `requireBodyUserOwnership`.

### `POST /api/progress/complete` 🔒
Evaluates Mastery Quiz pass criteria (`mcqScore >= getMinMcqToPass(mcqTotal)` — `2/3`, `4/5`, `5/7`, `7/10` — **OR** `voiceScore >= 7`, with Zod invariant `mcqScore <= mcqTotal`). Awards XP, marks topic `mastered`, and **increments the Daily Streak strictly when mastering Today's Daily Spark**.
- **Body:** `{ "userId", "topicSlug", "topicTitle", "mcqScore", "mcqTotal", "voiceScore"?, "voiceTranscript"?, "voiceFeedback"? }`
- **Response (`200`):** `{ "passed": boolean, "xpAwarded": number, "streakUpdated": boolean, "user": IUser, "progress": IUserProgress }`

### `POST /api/progress/game-complete` 🔒
Records Arcade mini-game completion (`+15 XP` per newly conquered cabinet format per topic).
- **Body:** `{ "userId", "topicSlug", "topicTitle", "format": GameFormat, "won": boolean }`
- **Response (`200`):** `{ "xpAwarded": number, "user": IUser, "progress": IUserProgress }`

### `POST /api/progress/zine-collect` 🔒
Collects a topic's 4-panel Study Zine issue into the learner's `CollectionShelf` (`+15 XP` on first collection).
- **Body:** `{ "userId", "topicSlug", "topicTitle" }`
- **Response (`200`):** `{ "xpAwarded": number, "user": IUser, "progress": IUserProgress }`

---

## 9. Standard Error Code Reference

| HTTP Status | Error Code | Trigger |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` | Zod schema or cross-field validation failed (`details` lists fields). |
| `400` | `INVALID_AUDIO_TYPE` | Uploaded file failed strict audio MIME or extension allowlist. |
| `400` | `INVALID_API_KEY` | Live 1-token Sarvam verification rejected a submitted BYOK key. |
| `401` | `UNAUTHENTICATED` | Missing, tampered, or expired `ba_session` cookie. |
| `403` | `FORBIDDEN` | Authenticated user attempted to access/modify another `userId` (IDOR guard). |
| `403` | `CORS_FORBIDDEN` | Request `Origin` is not in `CLIENT_URL` allowlist. |
| `404` | `NOT_FOUND` | Unknown API route or missing user/path resource. |
| `409` | `EMAIL_ALREADY_EXISTS` | Onboarding attempted with an already-registered email. |
| `429` | `RATE_LIMITED` | Express tiered rate limit exceeded (`general`, `auth`, or `ai`). |
| `429` | `AI_RATE_LIMITED` | Upstream Sarvam API returned `429`; triggers client BYOK fallback event. |
| `502` | `AI_UPSTREAM_ERROR` | Transient upstream AI failure; triggers retryable `ErrorBlock` / BYOK banner. |
| `503` | `AI_SERVICE_UNAVAILABLE` | Upstream Sarvam auth/quota unavailable; guides user to `/settings?tab=aiKey`. |
