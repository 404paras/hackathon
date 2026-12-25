import { LANGUAGE_CONFIG, SARVAM_MODELS, TUTOR_MODEL_CONFIG } from '../../config/constants.js';
import type {
  IDailySpark,
  ITopicBrief,
  ITopicDeepDive,
  ITopicQuiz,
  ITutorMessage,
  ITutorReply,
  IVoiceGradeResult,
  LearningStyle,
  SkillLevel,
  SupportedLang,
  TutorModelId,
} from '../../types/domain.js';
import { extractJson } from '../../utils/jsonExtractor.js';
import { toSlug } from '../../utils/slug.js';
import type { ICurriculumProvider } from './interfaces.js';
import { promptTemplates } from './promptTemplates.js';
import { getSarvamClient, mapSarvamError } from './sarvamClient.js';

/**
 * Sarvam LLM adapter implementing `ICurriculumProvider` (SRP + ISP).
 * Uses `sarvam-105b` (`reasoning_effort: "none"` + `json_object`) for structured curriculum/quiz JSON
 * and `sarvam-105b-conversations` for sub-second inline tutoring.
 */
export class SarvamCurriculumProvider implements ICurriculumProvider {
  private async requestJson<T>(userPrompt: string, context: string, maxTokens = 2000): Promise<T> {
    const client = getSarvamClient();
    const runOnce = async (
      model: typeof SARVAM_MODELS.CURRICULUM | typeof SARVAM_MODELS.CONVERSATIONS
    ): Promise<T> => {
      const response = await client.chat.completionsV2({
        model,
        messages: [
          {
            role: 'system',
            content:
              'You are BrainArcade, an engaging, visual AI tutor. Output ONLY a single valid, complete JSON object with no markdown fences.',
          },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.45,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
        ...(model === SARVAM_MODELS.CURRICULUM ? { reasoning_effort: 'none' as const } : {}),
      });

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
  }): Promise<IDailySpark> {
    const raw = await this.requestJson<{
      title: string;
      teaser: string;
      estimatedSeconds?: number;
      tags?: string[];
    }>(promptTemplates.dailySpark(params), 'daily spark generation', 500);

    const title = (raw.title || 'Systems Thinking Fundamentals').trim();
    return {
      title,
      slug: toSlug(title),
      teaser: raw.teaser || 'Explore a core mental model in 60 seconds with visuals and audio.',
      estimatedSeconds: raw.estimatedSeconds || 60,
      tags: Array.isArray(raw.tags) && raw.tags.length > 0 ? raw.tags.slice(0, 3) : [params.fieldOfStudy, 'Visual Brief'],
    };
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
      1800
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
        caption: raw.diagram?.caption || 'Tap any node to inspect how each piece connects',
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
    const raw = await this.requestJson<ITopicDeepDive>(
      promptTemplates.topicDeepDive(params),
      'deep dive generation',
      2600
    );

    const steps = Array.isArray(raw.steps)
      ? raw.steps.slice(0, 6).map((s, idx) => ({
          stepNumber: idx + 1,
          title: s.title || `Step ${idx + 1}`,
          explanation: s.explanation || '',
          example: s.example || '',
          keyTakeaway: s.keyTakeaway || '',
        }))
      : [];

    return {
      steps,
      commonPitfalls: Array.isArray(raw.commonPitfalls) ? raw.commonPitfalls.slice(0, 4) : [],
      cheatSheet: Array.isArray(raw.cheatSheet) ? raw.cheatSheet.slice(0, 5) : [],
    };
  }

  async generateTopicQuiz(params: {
    topicTitle: string;
    level: SkillLevel;
    style: LearningStyle;
  }): Promise<ITopicQuiz> {
    const raw = await this.requestJson<ITopicQuiz>(
      promptTemplates.topicQuiz(params),
      'mastery quiz generation',
      1800
    );

    const questions = Array.isArray(raw.questions)
      ? raw.questions.slice(0, 3).map((q, idx) => {
          const opts = Array.isArray(q.options) && q.options.length === 4
            ? (q.options.map(String) as [string, string, string, string])
            : (['Option A', 'Option B', 'Option C', 'Option D'] as [string, string, string, string]);
          const ci = Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3
            ? q.correctIndex
            : 0;
          return {
            id: q.id || `q${idx + 1}`,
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
}
