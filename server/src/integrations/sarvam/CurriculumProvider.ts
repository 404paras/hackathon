import { LANGUAGE_CONFIG, SARVAM_MODELS, TUTOR_MODEL_CONFIG } from '../../config/constants.js';
import type {
  IDailySpark,
  ILearningPath,
  ITopicBrief,
  ITopicDeepDive,
  ITopicGame,
  ITopicQuiz,
  ITutorMessage,
  ITutorReply,
  IVoiceGradeResult,
  IZinePage,
  GameFormat,
  LearningStyle,
  SkillLevel,
  SupportedLang,
  TutorModelId,
} from '../../types/domain.js';
import { AppError } from '../../utils/AppError.js';
import { sanitizeDeepDive } from './deepDiveSanitizer.js';
import { extractJson } from '../../utils/jsonExtractor.js';
import { toSlug } from '../../utils/slug.js';
import { sanitizeTopicGame, sanitizeZinePage } from './gameSanitizers.js';
import type { ICurriculumProvider } from './interfaces.js';
import { promptTemplates } from './promptTemplates.js';
import { getSarvamClient, mapSarvamError } from './sarvamClient.js';

/**
 * Sarvam LLM adapter implementing `ICurriculumProvider` (SRP + ISP).
 * Uses `sarvam-105b` (`reasoning_effort: "none"` + `json_object`) for structured curriculum/quiz JSON
 * and `sarvam-105b-conversations` for sub-second inline tutoring.
 */
export class SarvamCurriculumProvider implements ICurriculumProvider {
  private async requestJson<T>(
    userPrompt: string,
    context: string,
    maxTokens = 2000,
    timeoutSec?: number,
    temperature = 0.45
  ): Promise<T> {
    const client = getSarvamClient();
    const runOnce = async (
      model: typeof SARVAM_MODELS.CURRICULUM | typeof SARVAM_MODELS.CONVERSATIONS
    ): Promise<T> => {
      const response = await client.chat.completionsV2(
        {
          model,
          messages: [
            {
              role: 'system',
              content:
                'You are BrainArcade, an engaging, visual AI tutor. Output ONLY a single valid, complete JSON object with no markdown fences.',
            },
            { role: 'user', content: userPrompt },
          ],
          temperature,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
          ...(model === SARVAM_MODELS.CURRICULUM ? { reasoning_effort: 'none' as const } : {}),
        },
        timeoutSec ? { timeoutInSeconds: timeoutSec, maxRetries: 0 } : undefined
      );

      const content = response.choices?.[0]?.message?.content ?? '';
      return extractJson<T>(content);
    };

    try {
      return await runOnce(SARVAM_MODELS.CURRICULUM);
    } catch (firstErr) {
      // Single clean fallback retry with sarvam-105b-conversations if JSON was malformed
      try {
        return await runOnce(SARVAM_MODELS.CONVERSATIONS);
      } catch {
        throw mapSarvamError(firstErr, context);
      }
    }
  }

  async generateDailySpark(params: {
    fieldOfStudy: string;
    level: SkillLevel;
    goal: string;
    excludeTitles: string[];
    shuffle?: boolean;
  }): Promise<IDailySpark> {
    const raw = await this.requestJson<{
      title: string;
      teaser: string;
      estimatedSeconds?: number;
      tags?: string[];
    }>(
      promptTemplates.dailySpark(params),
      'daily spark generation',
      500,
      undefined,
      params.shuffle ? 0.8 : 0.45
    );

    const title = (raw.title || 'Systems Thinking Fundamentals').trim();
    return {
      title,
      slug: toSlug(title),
      teaser: raw.teaser || 'Explore a core mental model in 60 seconds with visuals and audio.',
      estimatedSeconds: raw.estimatedSeconds || 60,
      tags: Array.isArray(raw.tags) && raw.tags.length > 0 ? raw.tags.slice(0, 3) : [params.fieldOfStudy, 'Visual Brief'],
    };
  }

  async generateLearningPath(params: {
    fieldsOfStudy: string[];
    level: SkillLevel;
    goals: string[];
  }): Promise<ILearningPath> {
    const cleanFields = params.fieldsOfStudy.length > 0 ? params.fieldsOfStudy : ['General Science'];
    const cleanGoals = params.goals.length > 0 ? params.goals : ['Build strong conceptual mastery'];

    const raw = await this.requestJson<{
      title?: string;
      description?: string;
      completionCriteria?: string;
      modules?: Array<{
        order?: number;
        title?: string;
        summary?: string;
        estimatedMinutes?: number;
      }>;
    }>(
      promptTemplates.learningPath({
        fieldsOfStudy: cleanFields,
        level: params.level,
        goals: cleanGoals,
      }),
      'learning path generation',
      1100
    );

    const seenSlugs = new Set<string>();
    const rawModules = Array.isArray(raw.modules) ? raw.modules : [];
    const modules = rawModules
      .map((m, idx) => {
        const title = String(m.title || '').trim();
        const slug = toSlug(title);
        if (!title || !slug || seenSlugs.has(slug)) return null;
        seenSlugs.add(slug);
        const mins = Math.max(3, Math.min(10, Math.round(Number(m.estimatedMinutes) || 5)));
        return {
          order: idx + 1,
          slug,
          title,
          summary: String(m.summary || `Master the core mental model behind ${title}.`).trim(),
          estimatedMinutes: mins,
        };
      })
      .filter((m): m is NonNullable<typeof m> => m !== null)
      .slice(0, 6)
      .map((m, idx) => ({ ...m, order: idx + 1 }));

    const primaryField = cleanFields[0];
    const finalModules =
      modules.length >= 3
        ? modules
        : [
            {
              order: 1,
              slug: toSlug(`${primaryField} First Principles`),
              title: `${primaryField} First Principles`,
              summary: 'Build rock-solid intuition on the foundational building blocks.',
              estimatedMinutes: 4,
            },
            {
              order: 2,
              slug: toSlug(`Core ${primaryField} Mechanics`),
              title: `Core ${primaryField} Mechanics`,
              summary: 'Trace how key components interact step by step in practice.',
              estimatedMinutes: 5,
            },
            {
              order: 3,
              slug: toSlug(`${primaryField} Trade-Offs`),
              title: `${primaryField} Trade-Offs`,
              summary: 'Compare competing approaches and spot where each one shines.',
              estimatedMinutes: 5,
            },
            {
              order: 4,
              slug: toSlug(`Applied ${primaryField} Mastery`),
              title: `Applied ${primaryField} Mastery`,
              summary: 'Bring everything together on real-world scenarios and edge cases.',
              estimatedMinutes: 6,
            },
          ];

    const estimatedMinutes = finalModules.reduce((acc, m) => acc + m.estimatedMinutes, 0);
    const title = (raw.title || `${primaryField} Mastery Track`).trim();

    return {
      id: toSlug(title) || 'recommended-track',
      title,
      description: (
        raw.description ||
        `A step-by-step ${params.level} track tailored to ${cleanFields.join(' & ')}.`
      ).trim(),
      completionCriteria: (
        raw.completionCriteria ||
        `Master all ${finalModules.length} modules sequentially (2/3 MCQ or Voice Teach-Back) to complete this track.`
      ).trim(),
      estimatedMinutes,
      recommended: true,
      focusTag: 'Recommended',
      modules: finalModules,
      generatedAt: new Date().toISOString(),
    };
  }

  async generateLearningPaths(params: {
    fieldsOfStudy: string[];
    level: SkillLevel;
    goals: string[];
    excludeTitles?: string[];
  }): Promise<ILearningPath[]> {
    const cleanFields = params.fieldsOfStudy.filter(Boolean);
    if (cleanFields.length === 0) cleanFields.push('Core Concepts');
    const cleanGoals = params.goals.filter(Boolean);
    if (cleanGoals.length === 0) cleanGoals.push('Build strong conceptual mastery');

    const raw = await this.requestJson<{
      paths?: Array<{
        title?: string;
        focusTag?: string;
        description?: string;
        completionCriteria?: string;
        recommended?: boolean;
        modules?: Array<{
          order?: number;
          title?: string;
          summary?: string;
          estimatedMinutes?: number;
        }>;
      }>;
    }>(
      promptTemplates.learningPathsCatalog({
        fieldsOfStudy: cleanFields,
        level: params.level,
        goals: cleanGoals,
        excludeTitles: params.excludeTitles,
      }),
      'learning paths catalog generation',
      2400
    );

    const rawPaths = Array.isArray(raw.paths) ? raw.paths.slice(0, 3) : [];
    const seenPathIds = new Set<string>();
    const generatedAt = new Date().toISOString();

    const parsed: ILearningPath[] = rawPaths
      .map((p, pIdx): ILearningPath | null => {
        const title = String(p.title || `${cleanFields[0]} Track ${pIdx + 1}`).trim();
        let id = toSlug(title) || `track-${pIdx + 1}`;
        if (seenPathIds.has(id)) id = `${id}-${pIdx + 1}`;
        seenPathIds.add(id);

        const seenSlugs = new Set<string>();
        const mods = (Array.isArray(p.modules) ? p.modules : [])
          .map((m, idx) => {
            const mTitle = String(m.title || '').trim();
            const slug = toSlug(mTitle);
            if (!mTitle || !slug || seenSlugs.has(slug)) return null;
            seenSlugs.add(slug);
            return {
              order: idx + 1,
              slug,
              title: mTitle,
              summary: String(m.summary || `Master the core mental model behind ${mTitle}.`).trim(),
              estimatedMinutes: Math.max(3, Math.min(10, Math.round(Number(m.estimatedMinutes) || 5))),
            };
          })
          .filter((m): m is NonNullable<typeof m> => m !== null)
          .slice(0, 6)
          .map((m, idx) => ({ ...m, order: idx + 1 }));

        if (mods.length < 3) return null;

        return {
          id,
          title,
          focusTag: String(p.focusTag || (pIdx === 0 ? 'Recommended' : 'Tailored Track')).trim(),
          description: String(
            p.description || `A structured ${params.level} path tailored to ${cleanFields.join(' & ')}.`
          ).trim(),
          completionCriteria: String(
            p.completionCriteria ||
              `Master all ${mods.length} modules sequentially (2/3 MCQ or Voice Teach-Back) to complete this track.`
          ).trim(),
          estimatedMinutes: mods.reduce((acc, m) => acc + m.estimatedMinutes, 0),
          recommended: pIdx === 0,
          modules: mods,
          generatedAt,
        };
      })
      .filter((p): p is ILearningPath => p !== null);

    if (parsed.length >= 2) {
      return parsed;
    }

    const single = await this.generateLearningPath(params);
    return [single];
  }

  async generateTopicBrief(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
    style: LearningStyle;
  }): Promise<ITopicBrief> {
    const raw = await this.requestJson<ITopicBrief>(
      promptTemplates.topicBrief(params),
      'visual brief generation',
      2200
    );

    const validLayouts = new Set(['flow', 'cycle', 'compare']);
    const validRoles = new Set(['start', 'process', 'highlight', 'outcome']);

    const nodes =
      Array.isArray(raw.diagram?.nodes) && raw.diagram.nodes.length >= 2
        ? raw.diagram.nodes.slice(0, 6).map((n, idx) => ({
            id: String(n.id || `n${idx + 1}`),
            label: String(n.label || `Step ${idx + 1}`),
            detail: String(n.detail || ''),
            role: (validRoles.has(n.role) ? n.role : idx === 0 ? 'start' : 'process') as
              | 'start'
              | 'process'
              | 'highlight'
              | 'outcome',
            ...(typeof n.sampleState === 'string' && n.sampleState.trim()
              ? { sampleState: n.sampleState.trim() }
              : {}),
            ...(typeof n.whatIfBroken === 'string' && n.whatIfBroken.trim()
              ? { whatIfBroken: n.whatIfBroken.trim() }
              : {}),
          }))
        : [
            { id: 'n1', label: 'Core Input', detail: `Starting point of ${params.topicTitle}.`, role: 'start' as const },
            { id: 'n2', label: 'Key Mechanism', detail: 'How the core idea transforms the problem.', role: 'highlight' as const },
            { id: 'n3', label: 'Real Impact', detail: 'Why practitioners rely on this pattern.', role: 'outcome' as const },
          ];

    const edges =
      Array.isArray(raw.diagram?.edges) && raw.diagram.edges.length > 0
        ? raw.diagram.edges
        : nodes.slice(0, -1).map((n, idx) => ({
            from: n.id,
            to: nodes[idx + 1].id,
            label: 'next',
          }));

    return {
      subtitle: raw.subtitle || `Master ${params.topicTitle} in 60 seconds`,
      estimatedSeconds: raw.estimatedSeconds || 60,
      analogyTitle: raw.analogyTitle || 'Intuitive Analogy',
      analogy: raw.analogy || `Think of ${params.topicTitle} as a smart shortcut that keeps complex work simple.`,
      diagram: {
        layout: (validLayouts.has(raw.diagram?.layout) ? raw.diagram.layout : 'flow') as
          | 'flow'
          | 'cycle'
          | 'compare',
        caption: raw.diagram?.caption || 'Step through the live simulation to see how data transforms',
        ...(typeof raw.diagram?.exampleInput === 'string' && raw.diagram.exampleInput.trim()
          ? { exampleInput: raw.diagram.exampleInput.trim() }
          : {}),
        nodes,
        edges,
      },
      realWorldHook: raw.realWorldHook || `Used widely across modern ${params.fieldOfStudy} systems.`,
      audioScript: raw.audioScript || `${raw.analogy} ${raw.realWorldHook}`,
      relatedTopics:
        Array.isArray(raw.relatedTopics) && raw.relatedTopics.length > 0
          ? raw.relatedTopics.slice(0, 3)
          : [`Advanced ${params.topicTitle}`, `${params.fieldOfStudy} Patterns`],
    };
  }

  async generateTopicDeepDive(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
    style: LearningStyle;
  }): Promise<ITopicDeepDive> {
    // ~2x the old output size: give the model more tokens and a longer single attempt (no retry storm).
    const raw = await this.requestJson<unknown>(
      promptTemplates.topicDeepDive(params),
      'deep dive generation',
      5000,
      80
    );
    return sanitizeDeepDive(raw);
  }

  async generateTopicQuiz(params: {
    topicTitle: string;
    level: SkillLevel;
    style: LearningStyle;
    questionCount?: number;
    excludeQuestions?: string[];
  }): Promise<ITopicQuiz> {
    const targetCount = Math.max(3, Math.min(10, Math.round(params.questionCount ?? 3)));
    const maxTokens = Math.min(4200, 1400 + targetCount * 300);
    const raw = await this.requestJson<ITopicQuiz>(
      promptTemplates.topicQuiz({
        ...params,
        questionCount: targetCount,
      }),
      'mastery quiz generation',
      maxTokens
    );

    const uniqueSalt = Date.now().toString(36).slice(-4);
    const questions = Array.isArray(raw.questions)
      ? raw.questions.slice(0, targetCount).map((q, idx) => {
          const opts = Array.isArray(q.options) && q.options.length === 4
            ? (q.options.map(String) as [string, string, string, string])
            : (['Option A', 'Option B', 'Option C', 'Option D'] as [string, string, string, string]);
          const ci = Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3
            ? q.correctIndex
            : 0;
          return {
            id: `${q.id || `q${idx + 1}`}-${uniqueSalt}`,
            scenario: q.scenario || `Scenario question ${idx + 1} on ${params.topicTitle}`,
            options: opts,
            correctIndex: ci,
            explanation: q.explanation || 'Review the core mechanism from the Brief.',
          };
        })
      : [];

    return {
      questions,
      feynmanPrompt:
        raw.feynmanPrompt ||
        `In 15 seconds (English, Hindi, or Hinglish), explain the core idea behind ${params.topicTitle} in your own words!`,
      expectedConcepts: Array.isArray(raw.expectedConcepts)
        ? raw.expectedConcepts.slice(0, 4)
        : [`Core intuition of ${params.topicTitle}`],
    };
  }

  async generateTopicGame(params: {
    topicTitle: string;
    level: SkillLevel;
    style: LearningStyle;
    format: GameFormat;
  }): Promise<ITopicGame> {
    try {
      const raw = await this.requestJson<unknown>(
        promptTemplates.miniGame({ topicTitle: params.topicTitle, level: params.level, format: params.format }),
        `${params.format} game generation`,
        1600
      );
      const sanitized = sanitizeTopicGame(params.format, raw);
      if (sanitized) return sanitized;

      // Structurally unusable payload → one clean fallback attempt as Memory Pairs
      // (always constructible from any topic).
      const fallbackRaw = await this.requestJson<unknown>(
        promptTemplates.miniGame({ topicTitle: params.topicTitle, level: params.level, format: 'memory-pairs' }),
        'memory pairs fallback game generation',
        1200
      );
      const fallback = sanitizeTopicGame('memory-pairs', fallbackRaw);
      if (fallback) return fallback;

      throw new Error('Unusable mini-game payload after fallback.');
    } catch (err) {
      throw mapSarvamError(err, `${params.format} game generation`);
    }
  }

  async generateZinePage(params: {
    topicTitle: string;
    fieldOfStudy: string;
    level: SkillLevel;
  }): Promise<IZinePage> {
    try {
      const raw = await this.requestJson<unknown>(
        promptTemplates.zinePage(params),
        'study zine page generation',
        1200
      );
      // The zine sanitizer always returns a usable page (fallback panels when AI output is broken).
      return sanitizeZinePage(raw, params.topicTitle);
    } catch (err) {
      throw mapSarvamError(err, 'study zine page generation');
    }
  }

  async chatWithTutor(params: {
    topicTitle: string;
    level: SkillLevel;
    language: SupportedLang;
    history: ITutorMessage[];
    question: string;
    modelId?: TutorModelId;
  }): Promise<ITutorReply> {
    const selectedId: TutorModelId = params.modelId && TUTOR_MODEL_CONFIG[params.modelId]
      ? params.modelId
      : 'sarvam-105b';
    const meta = TUTOR_MODEL_CONFIG[selectedId];

    try {
      const client = getSarvamClient();
      const langMeta = LANGUAGE_CONFIG[params.language];
      const langLock =
        params.language === 'hinglish'
          ? 'IMPORTANT: Reply strictly in natural Roman-script Hinglish.'
          : params.language === 'en-IN'
            ? 'IMPORTANT: Reply strictly in clear English.'
            : `IMPORTANT: Regardless of any earlier message language in history, reply STRICTLY in pure, fluent ${langMeta.label} (${langMeta.nativeLabel}) native script for "reply", "followUpQuestion", and every item in "options".`;

      const response = await client.chat.completionsV2({
        model: meta.sdkModel,
        messages: [
          { role: 'system', content: promptTemplates.tutorSystem(params) },
          ...params.history.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          {
            role: 'user',
            content: `${params.question}\n\n[${langLock}]`,
          },
        ],
        temperature: 0.25,
        max_tokens: meta.reasoningEffort === 'low' ? 950 : 480,
        response_format: { type: 'json_object' },
        ...(meta.reasoningEffort ? { reasoning_effort: meta.reasoningEffort } : {}),
      });

      const rawText = response.choices?.[0]?.message?.content?.trim() ?? '';
      try {
        const parsed = extractJson<{
          reply?: string;
          followUpQuestion?: string;
          options?: unknown;
        }>(rawText);

        const options = Array.isArray(parsed.options)
          ? parsed.options
              .map((o) => String(o).trim())
              .filter(Boolean)
              .slice(0, 3)
          : [];

        return {
          reply:
            parsed.reply?.trim() ||
            rawText ||
            'Great question! Try breaking the concept down into input → core mechanism → output.',
          followUpQuestion: parsed.followUpQuestion?.trim() || undefined,
          options,
          modelUsed: selectedId,
        };
      } catch {
        return {
          reply:
            rawText ||
            'Great question! Try breaking the concept down into input → core mechanism → output.',
          options: [],
          modelUsed: selectedId,
        };
      }
    } catch (err) {
      throw mapSarvamError(err, 'inline tutor chat');
    }
  }

  async gradeVoiceExplanation(params: {
    topicTitle: string;
    feynmanPrompt: string;
    expectedConcepts: string[];
    transcript: string;
    detectedLanguage: string;
  }): Promise<IVoiceGradeResult> {
    if (!params.transcript.trim()) {
      return {
        transcript: '',
        detectedLanguage: params.detectedLanguage,
        score: 0,
        feedback: 'We could not hear speech clearly in that clip. Try speaking closer to the mic for 10–15 seconds!',
        strength: 'Good effort hitting the mic!',
        missingPoint: 'Speak your explanation clearly in English, Hindi, or Hinglish.',
      };
    }

    const raw = await this.requestJson<{
      score: number;
      feedback: string;
      strength: string;
      missingPoint: string;
    }>(promptTemplates.voiceGrader(params), 'voice explanation grading', 500);

    const score = Math.max(0, Math.min(10, Number(raw.score) || 7));
    return {
      transcript: params.transcript,
      detectedLanguage: params.detectedLanguage,
      score: Math.round(score * 10) / 10,
      feedback: raw.feedback || 'Solid conceptual explanation!',
      strength: raw.strength || 'Clear intuition in your own words.',
      missingPoint: raw.missingPoint || 'Keep practicing with real-world examples!',
    };
  }

  async canonicalizeTopicTitle(
    queryText: string,
    context?: { rawQuery?: string; nativeText?: string; detectedLang?: string }
  ): Promise<string> {
    const cleaned = queryText.trim().slice(0, 220);
    if (!cleaned) return '';

    const originalLine =
      context?.nativeText && context.nativeText !== cleaned
        ? `\nOriginal query (${context.detectedLang || 'Indic'}): "${context.nativeText.replace(/"/g, '\\"')}"`
        : '';

    const raw = await this.requestJson<{ title?: string }>(
      `Convert this learner search query into a crisp canonical English educational topic title (1 to 5 words, Title Case, no trailing punctuation).
Rules:
- Strip filler words like "Understanding", "What is", "How does", "Explain", "Introduction to".
- If the original query is a phonetic English technical/academic term written in an Indian script (e.g., Tamil "ரிகர்ஷன்" = "Recursion", Hindi "हैशिंग" = "Hashing"), map it to the standard English term rather than a literal transliteration.
English translation: "${cleaned.replace(/"/g, '\\"')}"${originalLine}
Return ONLY JSON: { "title": "Canonical Topic Title" }`,
      'topic title canonicalization',
      80,
      15
    );

    const title = String(raw.title || '').trim().replace(/[.?!]+$/, '').slice(0, 90);
    return title || cleaned;
  }

  async generateLearningPathFromNotes(params: {
    notesText: string;
    sourceFilename: string;
    level: SkillLevel;
    preferredLang: SupportedLang;
  }): Promise<ILearningPath> {
    const raw = await this.requestJson<{
      title?: string;
      description?: string;
      completionCriteria?: string;
      modules?: Array<{ title?: string; summary?: string; estimatedMinutes?: number }>;
    }>(
      promptTemplates.learningPathFromNotes({
        notesText: params.notesText,
        sourceFilename: params.sourceFilename,
        level: params.level,
      }),
      'notes-to-learning-path generation',
      1100
    );

    const seen = new Set<string>();
    const modules = (Array.isArray(raw.modules) ? raw.modules : [])
      .map((m) => {
        const title = String(m?.title || '').trim().slice(0, 80);
        if (!title) return null;
        const slug = toSlug(title);
        if (!slug || seen.has(slug)) return null;
        seen.add(slug);
        const mins = Math.max(3, Math.min(12, Number(m?.estimatedMinutes) || 5));
        return {
          order: 0,
          slug,
          title,
          summary: String(
            m?.summary || `Master the key concept of ${title} from your notes.`
          )
            .trim()
            .slice(0, 140),
          estimatedMinutes: mins,
        };
      })
      .filter((m): m is NonNullable<typeof m> => m !== null)
      .slice(0, 6)
      .map((m, idx) => ({ ...m, order: idx + 1 }));

    if (modules.length < 2) {
      throw new AppError(
        'Could not extract distinct study concepts from those notes. Try uploading a fuller page of notes.',
        422,
        'NOTES_INSUFFICIENT_CONCEPTS'
      );
    }

    const baseName = params.sourceFilename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    const title = (raw.title || (baseName ? `${baseName} Study Track` : 'My Notes Study Track'))
      .trim()
      .slice(0, 80);
    const salt = Date.now().toString(36).slice(-4);
    const estimatedMinutes = modules.reduce((acc, m) => acc + m.estimatedMinutes, 0);

    return {
      id: `notes-${toSlug(title)}-${salt}`,
      title,
      focusTag: 'From Your Notes',
      description: (
        raw.description ||
        `A personalized ${modules.length}-module study track distilled from your uploaded notes (${params.sourceFilename}).`
      ).trim(),
      completionCriteria: (
        raw.completionCriteria ||
        `Master all ${modules.length} modules from your notes (2/3 MCQ or Voice Teach-Back) to complete this track.`
      ).trim(),
      estimatedMinutes,
      recommended: false,
      modules,
      generatedAt: new Date().toISOString(),
    };
  }
}
