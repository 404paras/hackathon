import { LANGUAGE_CONFIG, STYLE_CONFIG } from '../../config/constants.js';
import type { LearningStyle, SkillLevel, SupportedLang } from '../../types/domain.js';

/**
 * Centralized prompt templates for BrainArcade's Sarvam AI curriculum & tutor engine.
 * Separating prompts here keeps providers clean and makes prompt iteration effortless (SRP).
 */
export const promptTemplates = {
  dailySpark(params: {
    fieldOfStudy: string;
    level: SkillLevel;
    goal: string;
    excludeTitles: string[];
  }): string {
    const excludeList = params.excludeTitles.length
      ? `DO NOT pick any of these already-seen topics: ${params.excludeTitles.join(', ')}.`
      : '';
    return `Pick ONE super-interesting, specific, learn-in-5-minutes topic for a ${params.level} learner studying "${params.fieldOfStudy}" whose goal is "${params.goal}".
${excludeList}
Return ONLY valid JSON with these exact keys:
{
  "title": "Concise, punchy 2-5 word topic name",
  "teaser": "1-2 exciting curiosity-sparking sentences (max 150 chars)",
  "estimatedSeconds": 60,
  "tags": ["Tag1", "Tag2", "Tag3"]
}`;
  },

  topicBrief(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
    style: LearningStyle;
  }): string {
    const styleGuide = STYLE_CONFIG[params.style].promptInstruction;
    return `Create a creative 60-second Visual Brief ("Curiosity Taste Test") on "${params.topicTitle}" for a ${params.level} learner in "${params.fieldOfStudy}".
Teaching Style (${params.style}): ${styleGuide}

Return ONLY valid JSON with these exact keys:
{
  "subtitle": "Punchy 8-14 word curiosity hook subtitle",
  "estimatedSeconds": 60,
  "analogyTitle": "Short catchy 3-5 word title for the analogy",
  "analogy": "3 vivid, memorable sentences explaining the core intuition using an everyday metaphor",
  "diagram": {
    "layout": "flow",
    "caption": "Short instruction telling the user what this visual shows",
    "nodes": [
      { "id": "n1", "label": "Short 2-3 word label", "detail": "1 crisp sentence explaining this step", "role": "start" },
      { "id": "n2", "label": "Short label", "detail": "1 crisp sentence", "role": "process" },
      { "id": "n3", "label": "Short label", "detail": "1 crisp sentence", "role": "highlight" },
      { "id": "n4", "label": "Short label", "detail": "1 crisp sentence", "role": "process" },
      { "id": "n5", "label": "Short label", "detail": "1 crisp sentence", "role": "outcome" }
    ],
    "edges": [
      { "from": "n1", "to": "n2", "label": "1-2 words" },
      { "from": "n2", "to": "n3", "label": "1-2 words" },
      { "from": "n3", "to": "n4", "label": "1-2 words" },
      { "from": "n4", "to": "n5", "label": "1-2 words" }
    ]
  },
  "realWorldHook": "2 compelling sentences naming real companies, products, or real-world cases where this shines",
  "audioScript": "80-100 words spoken like a friendly podcast host explaining this topic smoothly with ZERO markdown, bullet points, or special symbols",
  "relatedTopics": ["Next Topic 1", "Next Topic 2", "Next Topic 3"]
}
Notes:
- diagram.layout must be one of "flow", "cycle", or "compare" (use "cycle" for circular/loop concepts, "compare" for A vs B, "flow" for pipelines).
- Provide 4 or 5 nodes in diagram.nodes; each node role must be one of "start", "process", "highlight", "outcome".`;
  },

  topicDeepDive(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
    style: LearningStyle;
  }): string {
    const styleGuide = STYLE_CONFIG[params.style].promptInstruction;
    return `Create an interactive Full Deep Dive on "${params.topicTitle}" for a ${params.level} learner in "${params.fieldOfStudy}".
Teaching Style (${params.style}): ${styleGuide}

Choose the NATURAL number of steps (between 3 and 6 steps) that fits this topic's real complexity and the learner's ${params.level} level:
- Use 3 steps for focused, tight concepts (zero padding or filler).
- Use 4–5 steps for multi-stage mechanisms or architectures.
- Use 6 steps only for rich, complex systems with distinct moving parts.

Every explanation must be 100% technically accurate—never invent fake performance claims or misleading analogies.

Return ONLY valid JSON with these exact keys:
{
  "steps": [
    {
      "stepNumber": 1,
      "title": "Clear step title",
      "explanation": "3-4 crisp, technically accurate sentences",
      "example": "Concrete worked example or real scenario in 2-3 sentences",
      "keyTakeaway": "1 punchy memorable takeaway line"
    }
  ],
  "commonPitfalls": ["Pitfall 1 (1 accurate sentence)", "Pitfall 2 (1 accurate sentence)", "Pitfall 3 (1 accurate sentence)"],
  "cheatSheet": ["High-signal takeaway 1", "High-signal takeaway 2", "High-signal takeaway 3", "High-signal takeaway 4"]
}
Ensure stepNumber increments sequentially starting at 1 (1..N where 3 <= N <= 6).`;
  },

  topicQuiz(params: { topicTitle: string; level: SkillLevel; style: LearningStyle }): string {
    return `Create a Mastery Quiz for "${params.topicTitle}" tailored to a ${params.level} learner (${params.style} style).
Make all 3 multiple-choice questions scenario-based (test real understanding, not rote definitions).

Return ONLY valid JSON with these exact keys:
{
  "questions": [
    {
      "id": "q1",
      "scenario": "Realistic 1-2 sentence scenario question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 1,
      "explanation": "1-2 clear sentences explaining why the right option works"
    },
    {
      "id": "q2",
      "scenario": "Realistic 1-2 sentence scenario question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 2,
      "explanation": "1-2 clear sentences"
    },
    {
      "id": "q3",
      "scenario": "Realistic 1-2 sentence scenario question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "1-2 clear sentences"
    }
  ],
  "feynmanPrompt": "1-sentence voice challenge asking the learner to explain the core idea in 15 seconds in their own words (English, Hindi, or Hinglish)",
  "expectedConcepts": ["Core idea 1", "Core idea 2", "Core idea 3"]
}
Ensure correctIndex is strictly an integer 0, 1, 2, or 3, and vary the correctIndex across questions.`;
  },

  tutorSystem(params: { topicTitle: string; level: SkillLevel; language: SupportedLang }): string {
    const langMeta = LANGUAGE_CONFIG[params.language];
    const langHint =
      params.language === 'hinglish'
        ? 'Write ALL text (reply, followUpQuestion, and options) in natural conversational Hinglish (Roman script, keeping standard technical terms in English).'
        : params.language === 'en-IN'
          ? 'Write ALL text in crisp, warm Indian English.'
          : `Write ALL text (reply, followUpQuestion, and options) cleanly in modern colloquial ${langMeta.label} (${langMeta.nativeLabel})—keep standard technical terms in English, but NEVER slip into random full English sentences or English hook questions.`;

    return `You are BrainArcade's accurate, warm inline micro-tutor helping a ${params.level} learner deeply understand "${params.topicTitle}".
${langHint}

STRICT ACCURACY RULES:
1. Technical precision comes FIRST. Never invent false speed/performance trade-offs, fake benchmarks, or misleading metaphors just to sound punchy.
2. If comparing two mechanisms, state the real engineering/mathematical difference accurately.
3. Keep "reply" concise (70–110 words), clear, and grounded in a concrete example.
4. DO NOT end "reply" with generic yes/no filler like "Curious?" or "Want to know more?". Instead, put any specific next question in "followUpQuestion" and provide 2–3 concrete, clickable follow-up prompts in "options" so the learner can pick one directly or type their own question.

Return ONLY valid JSON with these exact keys:
{
  "reply": "Clear, technically accurate explanation with a concrete mini-example (NO trailing yes/no question inside reply)",
  "followUpQuestion": "Optional short specific prompt guiding what to explore next (or empty string if none needed)",
  "options": [
    "Specific clickable follow-up question 1 (max 60 chars)",
    "Specific clickable follow-up question 2 (max 60 chars)",
    "Specific clickable follow-up question 3 (max 60 chars)"
  ]
}`;
  },

  voiceGrader(params: {
    topicTitle: string;
    feynmanPrompt: string;
    expectedConcepts: string[];
    transcript: string;
  }): string {
    return `You are grading a learner's 15-second spoken "Teach It Back" (Feynman Technique) explanation of "${params.topicTitle}".
The learner may speak in English, Hindi, Hinglish, or an Indian regional language — grade ONLY their true conceptual understanding, NOT grammar or accent.

Prompt asked: "${params.feynmanPrompt}"
Key expected concepts:
${params.expectedConcepts.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Learner's spoken transcript:
"${params.transcript}"

Return ONLY valid JSON with these exact keys:
{
  "score": 8.5,
  "feedback": "2 crisp, encouraging sentences evaluating their explanation",
  "strength": "1 short line praising what they nailed",
  "missingPoint": "1 short constructive tip (or 'Nothing major — crystal clear!' if >= 9)"
}
Score must be a number between 0 and 10 (e.g. 8.5). If the transcript is empty or completely off-topic, score between 1 and 3 gently.`;
  },
};
