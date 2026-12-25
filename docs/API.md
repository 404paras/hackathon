# BrainArcade — REST API Reference

Base URL (local development): `http://localhost:4000/api` (proxied automatically by Vite on `http://localhost:5173/api`).

All JSON error responses follow one consistent structure:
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
Returns server status, database mode (`mongodb` | `memory`), and whether `SARVAM_API_KEY` is configured.
```json
{
  "status": "ok",
  "service": "brainarcade-server",
  "sarvamConfigured": true,
  "dbMode": "mongodb",
  "timestamp": "2026-12-25T09:08:10.584Z"
}
```

---

## 2. Auth & Onboarding

### `POST /api/auth/login`
Checks whether an email already has a saved Study Pass so returning learners jump straight into their Home Hub without re-entering preferences.
- **Body:** `{ email }`
- **Response (`200`):** `{ found: boolean, user: User | null }`

### `POST /api/auth/onboard`
Creates or updates a learner profile by email.
- **Body:** `{ name, email, fieldOfStudy, level: "beginner"|"intermediate"|"advanced", goal, preferredLang }`
- **Response (`200`):** `{ user }`

### `POST /api/auth/demo`
Returns or resets the pre-seeded Demo Persona (**Aarav Sharma**, 6-day streak, 420 XP, 4 mastered topics, pre-cached *Consistent Hashing* brief/deep dive/quiz).
- **Body:** `{ reset?: boolean }`
- **Response (`200`):** `{ user }`

### `PATCH /api/auth/profile/:userId`
Updates user preferences (`preferredLang`, `level`, `fieldOfStudy`, `goal`).
- **Response (`200`):** `{ user }`

---

## 3. Dashboard

### `GET /api/dashboard/:userId`
Returns the Home Hub payload: user profile, today's Daily Spark, mastered progress history, interactive Skill Map nodes/edges, and aggregate stats.
- **Response (`200`):**
```json
{
  "user": { "...": "..." },
  "dailySpark": {
    "title": "Consistent Hashing",
    "slug": "consistent-hashing",
    "teaser": "...",
    "estimatedSeconds": 60,
    "tags": ["system-design", "caching", "scalability"]
  },
  "progress": [],
  "skillMap": { "nodes": [], "edges": [] },
  "stats": { "masteredCount": 4, "quizAccuracy": 92, "streakCount": 6, "totalXp": 420 }
}
```

---

## 4. Topics & Curriculum (`sarvam-105b`)

### `POST /api/topics/daily`
Generates or shuffles a personalized Daily Spark for the learner.
- **Body:** `{ userId, shuffle?: boolean, excludeTitles?: string[] }`
- **Response (`200`):** `{ dailySpark }`

### `POST /api/topics/brief`
Returns a cached or freshly generated **60-Second Visual Brief** (Analogy + typed `IConceptDiagram` + Real-World Hook + Audio Script + Related Topics).
- **Body:** `{ userId, topicTitle, style: "eli12"|"practical"|"interview", forceRegenerate?: boolean }`
- **Response (`200`):** `{ topic, progress }`

### `POST /api/topics/deep-dive`
Returns a cached or freshly generated **4-Step Full Deep Dive** with worked examples, common pitfalls, and quick cheat-sheet.
- **Body:** `{ userId, topicTitle, style }`
- **Response (`200`):** `{ deepDive }`

### `POST /api/topics/quiz`
Returns a cached or freshly generated **Mastery Quiz** (3 scenario-based MCQs + Voice Feynman prompt & expected concepts).
- **Body:** `{ userId, topicTitle, style }`
- **Response (`200`):** `{ quiz }`

---

## 5. Inline Micro-Tutor (Multi-Model Sarvam v2)

### `POST /api/tutor/chat`
Answers a learner's inline *"Wait, why?"* question in their selected Comfort Language using any of 6 live-verified Sarvam v2 chat models (`sarvam-105b`, `sarvam-105b-think`, `sarvam-105b-conversations`, `deepseekv4.1-flash-1214`, `gemma4`, `qwen38-27b`) and returns structured clickable follow-up options.
- **Body:** `{ topicTitle, level, language, history: [{ role, content }], question, modelId? }`
- **Response (`200`):** `{ reply: string, followUpQuestion?: string, options: string[], modelUsed: TutorModelId }`

---

## 6. Sarvam Speech & Multilingual AI

### `POST /api/sarvam/tts` (`bulbul:v4-flash`)
Synthesizes a spoken MP3 Audio Spark in the requested Indian language.
- **Body:** `{ text, languageCode }`
- **Response (`200`):** `{ audioBase64: string, mimeType: "audio/mpeg" }`

### `POST /api/sarvam/translate` (`mayura:v1` + Hinglish adapter)
Translates an array of UI/brief text strings into the learner's Comfort Language while preserving technical terms.
- **Body:** `{ texts: string[], targetLang }`
- **Response (`200`):** `{ translatedTexts: string[] }`

### `POST /api/sarvam/stt-topic` (`saaras:v4`)
Transcribes a spoken custom topic query (`multipart/form-data`, field `audio`, up to 10 MB / 25s).
- **Response (`200`):** `{ transcript: string, languageCode: string }`

### `POST /api/sarvam/stt-grade` (`saaras:v4` + `sarvam-105b`)
Transcribes a 15–25s Voice Feynman explanation (`multipart/form-data`, fields: `audio`, `topicTitle`, `feynmanPrompt`, `expectedConcepts` JSON string) and grades conceptual mastery on a 0–10 scale.
- **Response (`200`):**
```json
{
  "transcript": "...",
  "detectedLanguage": "en-IN",
  "score": 8.5,
  "feedback": "...",
  "strength": "...",
  "missingPoint": "..."
}
```

---

## 7. Mastery Progress & Gamification

### `POST /api/progress/complete`
Evaluates quiz completion (`mcqScore >= 2` OR `voiceScore >= 7`), awards XP (`+25` per MCQ + `+50` Mastery bonus + up to `+50` Voice bonus), updates Daily Streak, and stamps the topic as `mastered`.
- **Body:** `{ userId, topicSlug, topicTitle, mcqScore, mcqTotal, voiceScore?, voiceTranscript?, voiceFeedback? }`
- **Response (`200`):** `{ passed, xpEarned, streakIncremented, user, progress }`
