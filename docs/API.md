# BrainArcade — REST API Reference

Base URL (local development): `http://localhost:4000/api` (proxied automatically by Vite on `http://localhost:5173/api`).

Authenticated endpoints use an **HMAC-SHA256 signed `HttpOnly` session cookie** (`ba_session`, `SameSite=Lax`, `Secure` in production) and enforce ownership checks (`401 UNAUTHENTICATED`, `403 FORBIDDEN`). Tiered rate limits protect auth, AI generation, and voice/upload endpoints (`429 RATE_LIMIT_EXCEEDED`).

All JSON error responses follow one consistent, sanitized structure (zero internal env/path/vendor leakage):
```json
{
  "error": "Human-readable error description",
  "code": "ERROR_CODE",
  "details": {}
}
```

---

## 1. Health

### `GET /api/health`
Returns a minimal liveness payload without exposing internal infrastructure or secrets.
```json
{
  "status": "ok",
  "timestamp": "2026-12-25T11:50:57.332Z"
}
```

---

## 2. Auth, Sessions & Encrypted BYOK Vault

### `GET /api/auth/me`
Hydrates the currently authenticated learner from the signed `ba_session` cookie.
- **Response (`200`):** `{ user: User | null }`

### `POST /api/auth/login`
Signs in a returning learner by email and sets `ba_session`.
- **Body:** `{ email }`
- **Response (`200`):** `{ found: boolean, user: User | null }`

### `POST /api/auth/onboard`
Creates a new learner profile (`409 EMAIL_ALREADY_EXISTS` if email already exists) and sets `ba_session`.
- **Body:** `{ name, email, fieldOfStudy, fieldsOfStudy?: string[], level: "beginner"|"intermediate"|"advanced", goal, goals?: string[], preferredLang }`
- **Response (`200`):** `{ user }`

### `POST /api/auth/demo`
Enters or resets the pre-seeded Demo Persona (**Aarav Sharma**, 6-day streak, 420 XP, 4 mastered modules) and sets `ba_session`.
- **Body:** `{ reset?: boolean }`
- **Response (`200`):** `{ user }`

### `POST /api/auth/logout`
Clears `ba_session` and any custom `ba_byok` cookie.
- **Response (`200`):** `{ ok: true }`

### `PATCH /api/auth/profile/:userId` 🔒
Updates user preferences (`preferredLang`, `level`, `fieldOfStudy`, `fieldsOfStudy`, `goal`, `goals`). Changing Fields, Level, or Goals clears cached Learning Paths & Daily Spark so fresh tracks generate immediately while **preserving XP, Streak & Mastery Seals**.
- **Response (`200`):** `{ user }`

### `PATCH /api/auth/learning-path` 🔒
Switches the learner's active Learning Path from their 3-track catalog while preserving XP, Streak & Mastery Seals.
- **Body:** `{ userId, pathId }`
- **Response (`200`):** `{ user }`

### `GET /api/auth/sarvam-key` 🔒
Returns whether a custom BYOK Sarvam AI key is active (never returns the raw key).
- **Response (`200`):** `{ configured: boolean, hint: string | null, keyHashPrefix: string | null }`

### `POST /api/auth/sarvam-key` 🔒
Live-tests a user-supplied Sarvam API key via a 1-token `sarvam-105b` verification call (`400 INVALID_API_KEY` if invalid). Valid keys are sealed with **AES-256-GCM** (AAD-bound to `userId`) + a **SHA-256** fingerprint inside an `HttpOnly` `ba_byok` cookie.
- **Body:** `{ apiKey: string }`
- **Response (`200`):** `{ configured: true, hint: "sk_••••xxxx", keyHashPrefix: "..." }`

### `DELETE /api/auth/sarvam-key` 🔒
Removes the `ba_byok` cookie and switches back to the server AI key.
- **Response (`200`):** `{ configured: false, hint: null, keyHashPrefix: null }`

---

## 3. Dashboard & Multi-Track Learning Paths

### `GET /api/dashboard/:userId` 🔒
Returns the Home Hub payload: user profile, Today's Daily Spark (`completedToday`, `streakEligible`), active sequential Learning Path, full 3-track `learningPaths[]` catalog, progress history, Skill Map nodes/edges, and aggregate stats.

### `POST /api/dashboard/:userId/regenerate-paths` 🔒
Generates **3 brand-new non-repeating Learning Paths** tailored to the learner's current profile (passing prior track titles via `excludeTitles`), persists them as the new catalog with the Recommended track active, and returns the updated dashboard — preserving XP, Streak & Mastery Seals.

---

## 4. Topics, Arcade Games & Study Zines (`sarvam-105b`)

### `POST /api/topics/daily` 🔒
Generates or shuffles Today's Daily Spark for the learner.
- **Body:** `{ userId, shuffle?: boolean, excludeTitles?: string[] }`

### `POST /api/topics/brief` 🔒
Returns a cached or freshly generated **60-Second Visual Brief** (Analogy + interactive `IConceptDiagram` + Real-World Hook + Audio Script + Related Topics).
- **Body:** `{ userId, topicTitle, style: "eli12"|"practical"|"interview", forceRegenerate?: boolean }`

### `POST /api/topics/deep-dive` 🔒
Returns a dynamic **3–6 Step Full Deep Dive** tailored to topic complexity with worked examples, pitfalls, and a cheat-sheet (each step supports `1x`–`2x` Bulbul voice narration).
- **Body:** `{ userId, topicTitle, style }`

### `POST /api/topics/quiz` 🔒
Returns a **Dynamic Mastery Quiz** (`3`, `5`, `7`, or `10` scenario MCQs + Voice Feynman prompt). Supports non-repeating fresh retries (`forceFresh: true`, `excludeQuestions`).
- **Body:** `{ userId, topicTitle, style, mcqCount?: 3|5|7|10, forceFresh?: boolean, excludeQuestions?: string[] }`

### `POST /api/topics/game` 🔒
Generates sanitized payload for any of the **5 playable Arcade Mini-Games** (`sort-rush`, `myth-buster`, `pipeline-builder`, `memory-pairs`, `cloze-blitz`).
- **Body:** `{ userId, topicTitle, style, gameType }`

### `POST /api/topics/zine` 🔒
Generates a 4-panel **Study Zine Comic** (headline, comic panels, takeaway sticker, field note) ready for HiDPI `<canvas>` PNG export.
- **Body:** `{ userId, topicTitle, style }`

---

## 5. Inline Micro-Tutor (6-Model Sarvam v2 Suite)

### `POST /api/tutor/chat` 🔒
Answers inline *"Wait, why?"* doubts in the learner's Comfort Language using any of 6 Sarvam v2 chat models (`sarvam-105b`, `sarvam-105b-think`, `sarvam-105b-conversations`, `deepseekv4.1-flash-1214`, `gemma4`, `qwen38-27b`) and returns structured follow-up chips.
- **Body:** `{ topicTitle, level, language, history: [{ role, content }], question, modelId? }`

---

## 6. Sarvam Speech & Multilingual AI

### `POST /api/sarvam/tts` 🔒 (`bulbul:v4-flash`)
Synthesizes spoken MP3 audio for Visual Briefs and Deep Dive steps (`1x`–`2x` playback in client).
- **Body:** `{ text, languageCode }`

### `POST /api/sarvam/translate` 🔒 (`mayura:v1` + `sarvam-105b` Hinglish adapter)
Translates UI/topic text arrays into pure native Indian scripts (`mayura:v1`) or natural Hinglish (`sarvam-105b`).
- **Body:** `{ texts: string[], targetLang }`

### `POST /api/sarvam/stt-topic` 🔒 (`saaras:v4`)
Transcribes a spoken custom topic query (`multipart/form-data`, `audio`, strict audio MIME/extension filter, max 5 MB).

### `POST /api/sarvam/stt-grade` 🔒 (`saaras:v4` + `sarvam-105b`)
Transcribes a 15–25s Voice Feynman explanation (`multipart/form-data`, strict audio filter, max 5 MB) and grades conceptual clarity on a 0–10 scale.

---

## 7. Mastery Progress & Gamification

### `POST /api/progress/complete` 🔒
Evaluates dynamic Mastery Quiz pass threshold (`getMinMcqToPass(mcqTotal)`: `2/3`, `4/5`, `5/7`, `7/10` OR `voiceScore >= 7`, enforcing `mcqScore <= mcqTotal`), awards XP (`+20/MCQ` + `+30` Mastery bonus + up to `+40` Voice bonus), stamps the topic as `mastered`, and **increments the Daily Streak strictly when mastering Today's Daily Spark**.

### `POST /api/progress/game` 🔒
Records Arcade mini-game completion (`+15 XP` per new cabinet mastered on a topic).

### `POST /api/progress/zine` 🔒
Collects a topic's Study Zine issue into the learner's Study Zine Shelf (`+15 XP` first collection).
