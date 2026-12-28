import type { Diagram } from './types.ts';

const node = (id: string, title: string, detail: string) => ({ id, title, detail });
const edge = (from: string, to: string, label: string) => ({ from, to, label });

export const diagrams: Diagram[] = [
  {
    id: 'context', title: 'System context',
    caption: 'A learner uses BrainArcade to study and demonstrate understanding. The application delegates AI capabilities to Sarvam and stores profiles, content, and progress. The documentation site is a separate, read-only system.',
    nodes: [node('learner', 'Learner', 'Topics, notes, speech'), node('app', 'BrainArcade', 'Active learning studio'), node('ai', 'Sarvam AI', 'Language, voice, documents'), node('docs', 'GitHub Pages', 'Public documentation'), node('db', 'Persistence', 'Profiles, topics, progress')],
    edges: [edge('learner', 'app', 'Learn'), edge('app', 'ai', 'Server SDK'), edge('learner', 'docs', 'Read'), edge('app', 'db', 'Save / load')],
  },
  {
    id: 'deployment', title: 'Deployment and trust boundaries',
    caption: 'The browser calls /api on the Vercel application origin. Vercel rewrites those requests to Render. Render alone accesses the database and Sarvam. GitHub Pages does not proxy API calls or hold application secrets.',
    nodes: [node('browser', 'Browser', 'React SPA + cookies'), node('vercel', 'Vercel', 'Static client + /api rewrite'), node('render', 'Render', 'Express Node service'), node('pages', 'GitHub Pages', 'Static docs artifact'), node('mongo', 'MongoDB', 'Mongoose repositories'), node('sarvam', 'Sarvam', 'Server-side SDK calls')],
    edges: [edge('browser', 'vercel', 'HTTPS /api'), edge('vercel', 'render', 'Rewrite'), edge('browser', 'pages', 'Docs only'), edge('render', 'mongo', 'Persistence'), edge('render', 'sarvam', 'AI requests')],
  },
  {
    id: 'backend', title: 'Backend component boundaries',
    caption: 'Routes select middleware and controllers; controllers adapt HTTP to services. Services depend on repository/provider interfaces. container.ts selects concrete repositories once at startup and injects the providers.',
    nodes: [node('routes', 'Routes + middleware', 'Auth, ownership, validation'), node('controllers', 'Controllers', 'HTTP inputs and envelopes'), node('services', 'Services', 'Learning and reward rules'), node('container', 'Composition root', 'Dependency injection'), node('repos', 'Repositories', 'MongoDB or memory'), node('providers', 'AI providers', 'Curriculum / speech / text / docs')],
    edges: [edge('routes', 'controllers', 'Dispatch'), edge('controllers', 'services', 'Delegate'), edge('container', 'repos', 'Choose implementation'), edge('services', 'repos', 'Interface'), edge('services', 'providers', 'Interface')],
  },
  {
    id: 'frontend', title: 'Frontend state and feature boundaries',
    caption: 'The application shell combines session state and a History API router. Feature screens use shared hooks and API adapters. The HTTP client sends cookies; local study position is distinct from server mastery records.',
    nodes: [node('shell', 'App shell', 'AppProvider + router'), node('features', 'Feature screens', 'Home / paths / studio / settings'), node('hooks', 'Shared hooks', 'Voice, audio, translation'), node('context', 'AppContext', 'Session, dashboard, toasts'), node('api', 'API adapters', 'Credentialed fetch'), node('local', 'Local study state', 'Last topic and step position')],
    edges: [edge('shell', 'features', 'Route'), edge('features', 'hooks', 'Reuse'), edge('shell', 'context', 'Provider'), edge('features', 'api', 'Request'), edge('features', 'local', 'Resume')],
  },
  {
    id: 'topic', title: 'Topic generation: cache before AI',
    caption: 'After authentication and validation, TopicService looks up (slug, level, style). A usable cached payload is returned immediately. A miss invokes the curriculum provider, parses/sanitizes the response, persists content, and returns the controller envelope. Generated games are also keyed by format inside the topic.',
    nodes: [node('request', 'Topic request', 'userId, title, style'), node('service', 'TopicService', 'Load user + derive slug'), node('cache', 'Topic repository', 'Hit → return cached content'), node('response', 'Response', 'Topic payload / progress'), node('save', 'Sanitize + save', 'Structured domain payload'), node('generate', 'Curriculum provider', 'Miss → prompt + SDK')],
    edges: [edge('request', 'service', 'Validate'), edge('service', 'cache', 'Lookup'), edge('cache', 'generate', 'Miss'), edge('generate', 'save', 'Parse'), edge('save', 'response', 'Return')],
  },
  {
    id: 'speech', title: 'Speech and Teach-Back workflows',
    caption: 'Speech recognition and narration are separate flows. Topic speech is transcribed, then optionally canonicalized. Teach-Back speech is transcribed and graded by the curriculum model. The UI separately submits completion to ProgressService; a grading response does not itself award mastery.',
    nodes: [node('mic', 'Microphone', 'Browser records audio'), node('stt', 'Saaras STT', 'Transcript + language'), node('grade', 'Curriculum model', 'Teach-Back grade / feedback'), node('ttsrequest', 'Narration text', 'Text + selected language'), node('tts', 'Bulbul TTS', 'Bounded cache → MP3'), node('progress', 'Progress API', 'Client submits completion')],
    edges: [edge('mic', 'stt', 'Audio upload'), edge('stt', 'grade', 'Explain-back'), edge('grade', 'progress', 'UI submission'), edge('ttsrequest', 'tts', 'Synthesize')],
  },
  {
    id: 'notes', title: 'Study My Notes pipeline',
    caption: 'An authenticated multipart upload is validated before DocAI submission. The document provider polls the job and orders pages/blocks. Extracted text is truncated to 12,000 characters and passed to curriculum generation. DashboardService prepends the new path, selects it, and returns a refreshed dashboard.',
    nodes: [node('upload', 'PDF / JPG / PNG', 'One file, maximum 10 MB'), node('docai', 'DocAI job', 'Submit + status polling'), node('extract', 'Extract text', 'Reading order, 40+ characters'), node('dashboard', 'Updated dashboard', '201 response + metadata'), node('persist', 'Save active path', 'Prepend, retain up to 12'), node('curriculum', 'Curriculum generation', 'Notes → ordered modules')],
    edges: [edge('upload', 'docai', 'Validate'), edge('docai', 'extract', 'Results'), edge('extract', 'curriculum', '≤12k chars'), edge('curriculum', 'persist', 'New path'), edge('persist', 'dashboard', 'Refresh')],
  },
  {
    id: 'session', title: 'Session and personal-key request flow',
    caption: 'Email lookup, onboarding, or demo entry issues a signed 14-day session cookie. On protected requests, middleware verifies its signature and expiry. An optional BYOK cookie is decrypted with user-bound additional authenticated data and applied through AsyncLocalStorage. Email ownership is not verified.',
    nodes: [node('login', 'Entry endpoint', 'Email / onboard / demo'), node('cookie', 'ba_session', 'HMAC signed, HttpOnly'), node('auth', 'requireAuth', 'Verify signature + expiry'), node('sdk', 'Sarvam client', 'Personal or shared API key'), node('als', 'Request context', 'AsyncLocalStorage'), node('byok', 'ba_byok', 'User-bound AES-256-GCM')],
    edges: [edge('login', 'cookie', 'Issue'), edge('cookie', 'auth', 'Request'), edge('auth', 'byok', 'Optional decrypt'), edge('byok', 'als', 'Bind key'), edge('als', 'sdk', 'Select client')],
  },
  {
    id: 'domain', title: 'Domain relationships (not SQL tables)',
    caption: 'Learning paths and their ordered modules are embedded in a user. Topics are shared cached content keyed by slug, skill level, and style. Progress records reference a user ID and topic slug, not a specific topic variant. These logical references are not database-enforced foreign keys.',
    nodes: [node('user', 'User', 'Profile, XP, streak, preferences'), node('paths', 'Embedded paths', 'Active path ID + catalog'), node('modules', 'Embedded modules', 'Order, slug, title, summary'), node('progress', 'UserProgress', 'Unique userId + topicSlug'), node('topic', 'Topic cache', 'Unique slug + level + style'), node('payloads', 'Embedded content', 'Brief, dive, quiz, games, zine')],
    edges: [edge('user', 'paths', 'Contains'), edge('paths', 'modules', 'Contains'), edge('user', 'progress', 'User ID'), edge('progress', 'topic', 'Slug reference'), edge('topic', 'payloads', 'Contains')],
  },
  {
    id: 'learning', title: 'The active-learning loop',
    caption: 'Brief and study build understanding; games reinforce it but do not grant mastery. A passing quiz or Teach-Back can earn the mastery stamp. Only completing today’s Daily Spark can extend the daily streak. Home later offers a memory-check quiz for eligible mastered topics.',
    nodes: [node('home', 'Home Hub', 'Resume / spark / path'), node('brief', 'Visual Brief', 'Analogy + trace + narration'), node('study', 'Study + optional arcade', 'Examples, checkpoints, games'), node('recall', 'Memory check', 'Eligible after ≥3 days'), node('mastery', 'Mastery stamp', 'XP + eligible daily streak'), node('prove', 'Prove understanding', 'Quiz OR voice score ≥7')],
    edges: [edge('home', 'brief', 'Start'), edge('brief', 'study', 'Explore'), edge('study', 'prove', 'Assess'), edge('prove', 'mastery', 'Pass'), edge('mastery', 'recall', 'Revisit')],
  },
];