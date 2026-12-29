# BrainArcade: learn one concept in 5 minutes, then prove you know it

> Built for the Sarvam Year-End Hackathon · Track: Resolution 04, *Learn a New Skill*
> **Live app:** https://brain-arcade-sigma.vercel.app · **Demo video:** https://youtu.be/hSqk5FIPpUI · **Docs site:** https://404paras.github.io/hackathon/ · **API health:** https://brainarcade-api.onrender.com/api/health

**The problem:** people want to learn a new skill, but long courses are easy to quit and passive videos don't stick. **BrainArcade** turns any topic (typed, spoken, or from your own notes) into a short lesson you actually do: a 60-second visual brief, a deeper study pass, five quick games, and a quiz. You finish with proof that you understood it. Lessons and narration work in English, Hinglish and 10 Indian languages.

## Demo video (3m 43s)

[![Watch BrainArcade Full Demo](https://i.ytimg.com/vi/hSqk5FIPpUI/hqdefault.jpg)](https://youtu.be/hSqk5FIPpUI)

Watch the live full-feature walkthrough (English + Hinglish narration): https://youtu.be/hSqk5FIPpUI

## Try it in 2 minutes (no signup)

| Step | What to click | What you should see |
| --- | --- | --- |
| 1 | Open the live app, click **Try the full demo as Aarav** | Home screen for a learner with a 6-day streak and a 6-module *System Design Interview Track* (4 done) |
| 2 | Click **Start 60-Second Brief** | *Consistent Hashing*: an analogy, a step-by-step trace you can click through, and a 45-second audio version |
| 3 | Open the **Arcade** tab, then **Play** on *Myth Buster* | 6 FACT or CAP statements. Each answer explains why. Finishing shows your score and +15 XP |
| 4 | Open the **Mastery Quiz** tab, answer the 3 questions | Each answer explains why. 2 of 3 correct earns your stamp |
| 5 | Click **Claim ★ MASTERED ★ Stamp** | A stamp, XP, +1 day streak, and a 4-panel comic recap of the topic |

You can also type any topic on Home (for example "How does Raft consensus work?"), or press **Speak** and ask out loud. If the free-tier server has been idle, the first load can take about 30 seconds and a banner says so.

## How a topic works: Brief, Study, Play, Prove

1. **Brief (about 60 seconds):** one analogy, a diagram you step through, and an audio version.
2. **Study (5-8 minutes):** a deep dive with worked examples and quick self-checks.
3. **Play (optional):** five mini-games (Sort Rush, Pipeline Builder, Myth Buster, Cloze Blitz, Memory Pairs), +15 XP each.
4. **Prove:** pass a 3, 5, 7 or 10 question quiz, or explain the topic out loud.

## What the extras are for

- **Stamp:** your proof of learning. You earn it by passing the quiz or the spoken Teach-Back. It goes into your stamp book on Home, adds XP, and if the topic was today's pick, extends your daily streak. Topics you stamped come back later as a quick memory check, because recall fades fastest in the first week.
- **Teach-Back:** you explain the topic out loud for 15-25 seconds, in English, Hindi or Hinglish. Sarvam speech-to-text transcribes it and the AI scores it from 0 to 10. A score of 7 or more passes and gives bonus XP. Explaining from memory is a stronger test than picking from options.
- **Study zine:** a 4-panel comic recap of the topic, collected under *Zines* on Home and downloadable as an image to share. It is a revision aid, not required to pass.
- **Wait, why? tutor:** ask a follow-up question at any point and choose which of 6 AI models answers.

## Where Sarvam AI is used

All AI calls run on the server through the `sarvamai` SDK; the API key never reaches the browser. Learners can also add their own key in Settings (stored encrypted).

| Capability | Model | What the learner gets |
| --- | --- | --- |
| Chat and reasoning | `sarvam-105b` (plus 5 more models for the tutor) | Learning paths, briefs, deep dives, games, quizzes, comics, and scoring of Teach-Back |
| Speech to text | `saaras:v4` | Speak a topic or your Teach-Back answer, including mixed Hindi-English |
| Text to speech | `bulbul:v4-flash` | Audio version of every brief and deep-dive step |
| Translation | `mayura:v1` | Lessons in 10 Indian languages |
| Language ID, transliteration | Sarvam text APIs | Type "recursion kya hota hai" or in native script and still get the right lesson |
| Document parsing | Sarvam Vision / DocAI | Upload a PDF or photo of your notes and get a personal learning path |

## Verified facts

| Claim | How to check |
| --- | --- |
| 57 automated server tests pass (11 suites) | `npm test --prefix server` |
| 12 language options: English, Hinglish, and 10 Indian languages (Hindi, Tamil, Telugu, Bengali, Marathi, Kannada, Gujarati, Malayalam, Punjabi, Odia) | `LANGUAGES` in `client/src/config/constants.ts` |
| Six tutor configurations plus speech, translation, text and document capabilities | [AI workflows](https://404paras.github.io/hackathon/#ai-workflows/models); the Think option is a reasoning configuration, not a distinct model |
| Sign-in uses a signed `HttpOnly` cookie; personal API keys are encrypted in an `HttpOnly` cookie | [Security and privacy](https://404paras.github.io/hackathon/#security) |

## Known limitations

- **Cold start:** the free-tier server sleeps when idle, so the first request can take about 30 seconds.
- **Shared demo account:** the demo learner's progress is saved on the server and shared by everyone who clicks the demo, so you may see games already cleared. Use **Reset Demo State** on Home to start fresh.
- **AI-written content:** lessons and quiz questions are generated by AI and cached, so they can contain mistakes. Teach-Back scores are AI judgments, not exams.
- **Account and assessment integrity:** email sign-in does not verify ownership; scores and game wins are submitted by the client. Do not use the app for sensitive accounts or high-stakes certification.
- **Microphone:** Teach-Back and Speak need browser microphone permission.
- **Audio player:** brief and deep-dive audio preloads automatically on page entry; the time display shows `--:--` until synthesis completes.

## Run it locally

Needs Node 20 or newer and a Sarvam API key. MongoDB is optional; without `MONGODB_URI` the app uses an in-memory store that resets on restart.

```bash
cp .env.example .env     # set SARVAM_API_KEY (optional: MONGODB_URI, SESSION_SECRET)
npm run install:all
npm run dev              # app: http://localhost:5173, API health: http://localhost:4000/api/health
npm run build            # type-check and build server and client
npm test --prefix server # 57 tests
```

Deploying: `render.yaml` defines the backend on Render. The frontend deploys from `client/` on Vercel, whose `vercel.json` proxies `/api` to Render so the sign-in cookie works.

## More documentation

| Read this | If you want |
| --- | --- |
| [User guide](https://404paras.github.io/hackathon/#user-guide) | Screens, demo walkthrough, languages, notes, and recovery |
| [Architecture](https://404paras.github.io/hackathon/#architecture) | System, deployment, frontend, and backend diagrams |
| [AI workflows](https://404paras.github.io/hackathon/#ai-workflows) | Generation, translation, speech, notes, and model configuration |
| [Data and learning](https://404paras.github.io/hackathon/#data-learning) | Domain relationships, caching, mastery, XP, and streaks |
| [API reference](https://404paras.github.io/hackathon/#api-reference) | Every registered endpoint, validation limits, responses, and caveats |
| [Security](https://404paras.github.io/hackathon/#security) | Implemented protections, privacy boundaries, and known gaps |
| [Engineering decisions](https://404paras.github.io/hackathon/#decisions) | Technology rationale and tradeoffs |
| [Development](https://404paras.github.io/hackathon/#development) / [Operations](https://404paras.github.io/hackathon/#operations) | Setup, tests, extension patterns, deployment, and rollback |
| [Limitations](https://404paras.github.io/hackathon/#limitations) | Current constraints and clearly labeled proposals |
| [PRD.md](./PRD.md) / [SPEC.md](./SPEC.md) | Historical product/technical specifications; some details differ from current code |

### Preview and publish the documentation

The site source is in `docs/site/` and reuses the client React/TypeScript/Vite dependencies. It builds independently of the application and requires no AI credentials. Use Node 24 for the documentation tests.

```bash
npm ci --prefix client
npm run docs:dev          # open the displayed Vite URL at /hackathon/
npm run docs:test         # content, links, diagrams, navigation, and API route coverage
npm run docs:build        # output: dist/docs/
npm run docs:smoke        # requires installed Chrome; optional CHROME_PATH override
```

In GitHub repository **Settings → Pages**, choose **GitHub Actions**. After merging into `main`, the Documentation Pages workflow builds and publishes the site at https://404paras.github.io/hackathon/. Pull requests run checks without deploying. The old `docs.html` entry redirects to the overview. Publishing does not change the Vercel/Render application.
