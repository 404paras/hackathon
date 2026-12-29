import { GAME_FORMAT_CONFIG, LANGUAGE_CONFIG, STYLE_CONFIG } from '../../config/constants.js';
import type { GameFormat, LearningStyle, SkillLevel, SupportedLang } from '../../types/domain.js';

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
    shuffle?: boolean;
  }): string {
    const excludeList = params.excludeTitles.length
      ? `STRICT EXCLUSION — DO NOT pick or lightly rename ANY of these already-seen topics: ${params.excludeTitles.join(', ')}.`
      : '';
    const noveltyHint = params.shuffle
      ? 'The learner clicked "Different spark" — pick a fresh, surprising, clearly different sub-topic angle.'
      : '';
    return `Pick ONE super-interesting, specific, learn-in-5-minutes topic for a ${params.level} learner studying "${params.fieldOfStudy}" whose goal is "${params.goal}".
${excludeList}
${noveltyHint}
Return ONLY valid JSON with these exact keys:
{
  "title": "Concise, punchy 2-5 word topic name",
  "teaser": "1-2 exciting curiosity-sparking sentences (max 150 chars)",
  "estimatedSeconds": 60,
  "tags": ["Tag1", "Tag2", "Tag3"]
}`;
  },

  learningPathsCatalog(params: {
    fieldsOfStudy: string[];
    level: SkillLevel;
    goals: string[];
    excludeTitles?: string[];
  }): string {
    const fieldsStr = params.fieldsOfStudy.join(', ');
    const goalsStr = params.goals.join(' & ');
    const excluded = (params.excludeTitles ?? []).filter(Boolean).slice(0, 10);
    const excludeClause = excluded.length
      ? `\nIMPORTANT — FRESH PATHS: Do NOT repeat or lightly rename these previous tracks: ${excluded.join(', ')}. Propose 3 fresh, distinct learning angles for "${fieldsStr}".\n`
      : '';
    return `Design 3 distinct, tightly sequenced 5-module Learning Paths for a ${params.level} learner focused on "${fieldsStr}" with goal(s): "${goalsStr}".${excludeClause}
- Path 1 (recommended: true): Best-fit flagship track directly targeting their primary field & goal.
- Path 2 (recommended: false): Deep Foundations or Secondary-Field focus track.
- Path 3 (recommended: false): Practical Applied / Real-World Problem-Solving Sprint track.

Return ONLY valid JSON with this exact structure:
{
  "paths": [
    {
      "title": "Short motivating track name (3-6 words)",
      "focusTag": "2-3 word label (e.g., 'Recommended · Core', 'Deep Foundations', 'Applied Sprint')",
      "description": "1 crisp sentence describing what the learner will master",
      "completionCriteria": "Master all 5 modules sequentially (2/3 MCQ or Voice Teach-Back) to complete this track.",
      "recommended": true,
      "modules": [
        {
          "order": 1,
          "title": "Concise 2-4 word topic name",
          "summary": "1 vivid sentence (max 110 chars)",
          "estimatedMinutes": 5
        }
      ]
    }
  ]
}
Rules:
- Return EXACTLY 3 distinct paths, each with 5 concrete ordered modules (estimatedMinutes 3-7).`;
  },

  learningPath(params: {
    fieldsOfStudy: string[];
    level: SkillLevel;
    goals: string[];
  }): string {
    const fieldsStr = params.fieldsOfStudy.join(', ');
    const goalsStr = params.goals.join(' & ');
    return `Design a tightly sequenced 5-module Learning Path for a ${params.level} learner focused on "${fieldsStr}" with goal(s): "${goalsStr}".
Each module must build naturally on the previous one (foundation -> core mechanics -> practical trade-offs -> real-world mastery).

Return ONLY valid JSON with these exact keys:
{
  "title": "Short motivating track name (3-6 words, e.g., 'Math & AI Intuition Track')",
  "description": "1 crisp sentence describing what the learner will master by finishing this track",
  "completionCriteria": "Master all 5 modules via the Mastery Quiz (2/3 MCQ or Voice Teach-Back) to complete this track.",
  "modules": [
    {
      "order": 1,
      "title": "Concise 2-4 word topic name",
      "summary": "1 vivid sentence (max 110 chars) explaining what unlocks in this module",
      "estimatedMinutes": 4
    }
  ]
}
Rules:
- Return EXACTLY 5 distinct, concrete, learnable modules ordered from foundational (1) to applied (5).
- estimatedMinutes per module must be an integer between 3 and 7.
- If multiple fields are selected (e.g., Math + AI), weave them cohesively across the 5 modules.`;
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
    "exampleInput": "A concrete real-world input traced step-by-step (e.g., Sentence: 'The cat sat' or Request: user_42)",
    "nodes": [
      {
        "id": "n1",
        "label": "Short 2-3 word label",
        "detail": "1 crisp sentence explaining what happens here",
        "role": "start",
        "sampleState": "Compact concrete snapshot of exampleInput at this stage (max 55 chars)",
        "whatIfBroken": "1 concrete sentence explaining what goes wrong if you skip or break this step"
      }
    ],
    "edges": [
      { "from": "n1", "to": "n2", "label": "1-2 words" }
    ]
  },
  "realWorldHook": "2 compelling sentences naming real companies, products, or real-world cases where this shines",
  "audioScript": "80-100 words spoken like a friendly podcast host explaining this topic smoothly with ZERO markdown, bullet points, or special symbols",
  "relatedTopics": ["Next Topic 1", "Next Topic 2", "Next Topic 3"]
}
Notes:
- diagram.layout must be one of "flow", "cycle", or "compare" (use "cycle" for circular/loop concepts, "compare" for A vs B, "flow" for pipelines).
- Provide 4 or 5 nodes in diagram.nodes; each node role must be one of "start", "process", "highlight", "outcome".
- Every node MUST include a concrete, specific sampleState and whatIfBroken tied directly to diagram.exampleInput.`;
  },

  topicDeepDive(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
    style: LearningStyle;
  }): string {
    const styleGuide = STYLE_CONFIG[params.style].promptInstruction;
    return `Create a complete, self-contained Deep Dive lesson on "${params.topicTitle}" for a ${params.level} learner in "${params.fieldOfStudy}". After finishing it, the learner should be able to explain the topic to someone else and apply it.
Teaching Style (${params.style}): ${styleGuide}

Structure: choose the NATURAL number of steps (3 to 5) for this topic's real complexity: 3 for a focused concept, 4 for a multi-stage mechanism, 5 only for rich systems with distinct moving parts. No padding.
Every claim must be 100% technically accurate — never invent performance numbers, APIs, or misleading analogies. Worked examples must use concrete numbers/values and be internally consistent (re-check any arithmetic).

Return ONLY valid JSON with these exact keys:
{
  "primer": {
    "whyItMatters": "2-3 sentences: the real problem this solves and what goes wrong without it",
    "prerequisites": [{ "term": "term the learner should already know", "meaning": "1 plain sentence" }],
    "objectives": ["By the end you can ... (concrete, testable)", "...", "..."]
  },
  "steps": [
    {
      "stepNumber": 1,
      "title": "Clear step title",
      "explanation": "5-7 sentences that build the idea from first principles: what it is, why it works, and how it connects to the previous step",
      "example": "1-2 sentences of real-world context where this step matters",
      "workedExample": [
        { "label": "Short sub-step name", "detail": "What happens here with concrete numbers or values" }
      ],
      "code": { "language": "python", "snippet": "short runnable snippet (max ~12 lines)" },
      "checkpoint": {
        "question": "One question that checks understanding of THIS step (apply it, don't recite it)",
        "options": ["Option A", "Option B", "Option C"],
        "correctIndex": 0,
        "explanation": "1-2 sentences on why the right option is right and the best distractor is wrong"
      },
      "keyTakeaway": "1 memorable line"
    }
  ],
  "misconceptions": [{ "myth": "A belief learners commonly have", "truth": "The accurate correction in 1-2 sentences" }],
  "tradeoffs": { "useWhen": ["situation where it is the right tool"], "avoidWhen": ["situation where something else is better"] },
  "cheatSheet": ["High-signal takeaway 1", "High-signal takeaway 2", "High-signal takeaway 3", "High-signal takeaway 4"],
  "explainItBack": "One sentence asking the learner to explain the core idea to a friend in their own words"
}
Rules:
- stepNumber increments from 1. Provide 3-4 workedExample sub-steps per step, ordered, using the SAME running scenario across steps where possible.
- Include "code" ONLY when the topic is programming/technical and a snippet genuinely helps; otherwise OMIT the "code" key entirely.
- checkpoint.options has EXACTLY 3 options; correctIndex is 0, 1 or 2 and should vary across steps.
- Provide 1-3 prerequisites, exactly 3 objectives, 2-3 misconceptions, 2-3 useWhen and 2-3 avoidWhen items.`;
  },

  topicQuiz(params: {
    topicTitle: string;
    level: SkillLevel;
    style: LearningStyle;
    questionCount?: number;
    excludeQuestions?: string[];
  }): string {
    const count = Math.max(3, Math.min(10, Math.round(params.questionCount ?? 3)));
    const excluded = (params.excludeQuestions ?? []).filter(Boolean).slice(0, 15);
    const exclusionNote =
      excluded.length > 0
        ? `\nIMPORTANT — FRESH RETRY QUESTIONS: The learner already attempted these scenarios. You MUST write ${count} COMPLETELY NEW scenarios testing different angles, edge cases, trade-offs, or debugging situations. NEVER repeat or lightly paraphrase any of:\n${excluded.map((q, i) => `${i + 1}. "${q}"`).join('\n')}\n`
        : '';

    const expectedIds = Array.from({ length: count }, (_, i) => `"q${i + 1}"`).join(', ');
    return `Create a Mastery Quiz for "${params.topicTitle}" tailored to a ${params.level} learner (${params.style} style).
CRITICAL REQUIREMENT: Generate EXACTLY ${count} distinct, realistic scenario-based multiple-choice questions (NOT 3 unless ${count} is 3). Test real applied understanding, debugging, and trade-offs — never rote definitions.${exclusionNote}

Return ONLY valid JSON with these exact keys:
{
  "questions": [
    {
      "id": "q1",
      "scenario": "Realistic 1-2 sentence scenario question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 1,
      "explanation": "1-2 clear sentences explaining why the right option works"
    }
  ],
  "feynmanPrompt": "1-sentence voice challenge asking the learner to explain the core idea in 15 seconds in their own words (English, Hindi, or Hinglish)",
  "expectedConcepts": ["Core idea 1", "Core idea 2", "Core idea 3"]
}
Strict Rules:
- "questions" array MUST have length === ${count} with ids: ${expectedIds}.
- Every question MUST have 4 distinct options and a strict integer correctIndex (0, 1, 2, or 3).
- Vary correctIndex across questions and ensure every explanation is 100% technically accurate.`;
  },

  /** BrainArcade mini-game cabinet prompts — one per playable format. */
  miniGame(params: { topicTitle: string; level: SkillLevel; format: GameFormat }): string {
    const base = `You are designing a playable arcade cabinet about "${params.topicTitle}" for a ${params.level} learner.
Every fact, claim, and answer must be 100% technically accurate — never invent fake performance numbers or misleading statements.
Return ONLY valid JSON with these exact keys:`;

    switch (params.format) {
      case 'sort-rush':
        return `${base}
{
  "title": "2-4 word punchy cabinet title",
  "instructions": "One sentence telling the player to tap each term into the bucket it belongs to",
  "buckets": [
    { "name": "Short bucket name A (e.g. a mechanism or approach)", "hint": "1 crisp sentence about what belongs here" },
    { "name": "Short bucket name B", "hint": "1 crisp sentence about what belongs here" }
  ],
  "items": [
    { "term": "A short factual statement or property (max 70 chars)", "bucket": "EXACTLY one bucket name from above", "explanation": "1 sentence why this term belongs in that bucket" }
  ]
}
Rules:
- Provide exactly 2 or 3 buckets and exactly 6 to 8 items.
- Every item's "bucket" MUST exactly match one of the provided bucket "name" strings.
- Items must genuinely belong to exactly ONE bucket (no ambiguous dual membership).
- Give a short "explanation" for every item.`;
      case 'pipeline-builder':
        return `${base}
{
  "title": "2-4 word punchy cabinet title",
  "instructions": "One sentence telling the player to rebuild the shuffled process into the correct order",
  "steps": [
    { "id": "s1", "text": "One step of the real process (max 80 chars)", "hint": "1 sentence about when/why this step happens" }
  ],
  "correctOrder": ["s1", "s2", "s3", "s4"]
}
Rules:
- Provide exactly 4 to 6 steps. The "steps" array MUST be in SHUFFLED (non-correct) order.
- "correctOrder" MUST list every step id exactly once, in the true real-world order.
- Each step's id must be unique ("s1", "s2", ...).`;
      case 'myth-buster':
        return `${base}
{
  "title": "2-4 word punchy cabinet title",
  "instructions": "One sentence telling the player to rapid-fire judge each statement as FACT or CAP",
  "statements": [
    { "claim": "A punchy statement about the topic that is clearly true or clearly false (max 110 chars)", "isTrue": true, "explanation": "1-2 crisp sentences with the real fact" }
  ]
}
Rules:
- Provide exactly 5 or 6 statements.
- Mix true and false statements roughly half-and-half and vary their order.
- Every false statement must be a real misconception people actually believe — never a strawman.
- "isTrue" must be a strict boolean.`;
      case 'cloze-blitz':
        return `${base}
{
  "title": "2-4 word punchy cabinet title",
  "instructions": "One sentence telling the player to fill each blank from the word bank before time runs out",
  "segments": ["Text before blank 1.", "Text between blank 1 and blank 2.", "Text after the final blank."],
  "blanks": [
    { "answer": "The exact missing keyword", "options": ["answer keyword", "plausible distractor 1", "plausible distractor 2"], "explanation": "1 sentence why this keyword fits here" }
  ]
}
Rules:
- "segments" must contain exactly (blanks.length + 1) strings so blanks sit between them.
- Provide exactly 3 or 4 blanks, each with the correct answer first plus exactly 2 tricky-but-wrong distractors.
- Distractors must be from the same domain so guessing is non-trivial.`;
      case 'memory-pairs':
        return `${base}
{
  "title": "2-4 word punchy cabinet title",
  "instructions": "One sentence telling the player to match each term card with its definition card",
  "pairs": [
    { "term": "A key term of the topic (max 40 chars)", "definition": "Its crisp definition (max 90 chars)" }
  ]
}
Rules:
- Provide exactly 4 or 5 term-definition pairs.
- Definitions must be unambiguous enough that only ONE term matches them.`;
    }
  },

  /** Study Zine comic page prompt (minted when a topic is mastered). */
  zinePage(params: { topicTitle: string; fieldOfStudy: string; level: SkillLevel }): string {
    return `Create a fun 4-panel comic-strip recap page for a learner who just MASTERED "${params.topicTitle}" (a ${params.level} learner in "${params.fieldOfStudy}").
Use an everyday-metaphor story (characters, a small drama, a punchline). Humor is welcome — technical accuracy is SACRED: every claim in the dialogue must be correct.

Return ONLY valid JSON with these exact keys:
{
  "zineTitle": "3-5 word comic strip title",
  "stripSummary": "One-line logline of the strip (max 90 chars)",
  "panels": [
    {
      "panelTitle": "2-3 word panel name",
      "visualDirection": "One sentence describing the illustrated scene (everyday metaphor, vivid and drawable)",
      "speechBubble": "The character's dialogue for this panel (max 110 chars, punchy, technically accurate)",
      "takeawayLine": "Max 60 chars sticker-style takeaway of this panel"
    },
    { "panelTitle": "...", "visualDirection": "...", "speechBubble": "...", "takeawayLine": "..." },
    { "panelTitle": "...", "visualDirection": "...", "speechBubble": "...", "takeawayLine": "..." },
    { "panelTitle": "...", "visualDirection": "...", "speechBubble": "...", "takeawayLine": "..." }
  ]
}
Provide EXACTLY 4 panels forming a mini story: setup → problem → mechanism → payoff.`;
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

  learningPathFromNotes(params: {
    notesText: string;
    sourceFilename: string;
    level: SkillLevel;
  }): string {
    return `You are a master curriculum designer turning a learner's uploaded study notes into a focused, progressive BrainArcade Learning Path.

Learner level: ${params.level}
Source file: ${params.sourceFilename}

Extracted notes text (may be in English, Hinglish, or an Indian language, and may contain OCR artifacts):
"""
${params.notesText.slice(0, 9000)}
"""

Task:
Distill these notes into 1 cohesive, ordered Learning Path with 4 to 6 distinct, concrete micro-lesson modules progressing from foundational ideas in the notes to deeper applications/trade-offs.

Rules:
- Write the path title, description, and every module title/summary in crisp, clean English (so our shared brief/game/quiz engine and multi-language translation layer work seamlessly).
- Every module title MUST be a concise, specific educational concept title (2 to 6 words, Title Case) directly grounded in the uploaded notes — NEVER generic placeholders like "Module 1" or "Notes Summary".
- Avoid duplicate or overlapping module titles.
- Keep each module summary to 1 crisp sentence (max 110 chars) highlighting what the learner will master from their notes.

Return ONLY valid JSON:
{
  "title": "Concise Track Title (3–6 words)",
  "description": "1–2 motivating sentences describing what this personal notes track covers",
  "completionCriteria": "Master all modules sequentially via 60s Briefs, Arcade games, and Mastery Quizzes.",
  "modules": [
    {
      "title": "Specific Concept Title",
      "summary": "Crisp 1-sentence learning outcome grounded in the notes.",
      "estimatedMinutes": 5
    }
  ]
}`;
  },
};
