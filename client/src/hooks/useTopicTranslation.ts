import { useEffect, useRef, useState } from 'react';
import { sarvamApi } from '../services/api/sarvamApi';
import type {
  DashboardData,
  SupportedLang,
  TopicBrief,
  TopicDeepDive,
  TopicQuiz,
} from '../types';

// Module scope: translations survive navigating between tabs/pages (content-keyed, not user-specific).
const briefCache = new Map<string, { title: string; brief: TopicBrief }>();
const deepDiveCache = new Map<string, TopicDeepDive>();
const quizCache = new Map<string, TopicQuiz>();

export interface TranslatedBriefBundle {
  title: string;
  brief: TopicBrief | undefined;
  translating: boolean;
}

/**
 * Translates an entire 60-Second Visual Brief (title, subtitle, analogy title + body,
 * real-world hook, diagram caption, diagram node labels + details, edge labels,
 * and related topics) in native reading script (`fully-native`),
 * PLUS translates `audioScript` in parallel with `purpose: 'audio'` (`spoken-form-in-native`)
 * so Bulbul v4 speaks 100% fluent native regional speech!
 */
export function useBriefTranslation(
  topicTitle: string,
  brief: TopicBrief | undefined,
  targetLang: SupportedLang
): TranslatedBriefBundle {
  const [bundle, setBundle] = useState<{ title: string; brief: TopicBrief | undefined }>({
    title: topicTitle,
    brief,
  });
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    if (!brief) {
      setBundle({ title: topicTitle, brief: undefined });
      setTranslating(false);
      return;
    }

    if (targetLang === 'en-IN') {
      setBundle({ title: topicTitle, brief });
      setTranslating(false);
      return;
    }

    const cacheKey = `${targetLang}::${topicTitle}::${brief.subtitle.slice(0, 40)}`;
    const cached = briefCache.get(cacheKey);
    if (cached) {
      setBundle(cached);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    const nodeLabels = brief.diagram.nodes.map((n) => n.label);
    const nodeDetails = brief.diagram.nodes.map((n) => n.detail);
    const nodeSamples = brief.diagram.nodes.map((n) => n.sampleState || '');
    const nodeBroken = brief.diagram.nodes.map((n) => n.whatIfBroken || '');
    const edgeLabels = brief.diagram.edges.map((e) => e.label || '');
    const related = brief.relatedTopics || [];

    const readingPayload = [
      topicTitle,
      brief.subtitle,
      brief.analogyTitle,
      brief.analogy,
      brief.realWorldHook,
      brief.diagram.caption,
      brief.diagram.exampleInput || '',
      ...nodeLabels,
      ...nodeDetails,
      ...nodeSamples,
      ...nodeBroken,
      ...edgeLabels,
      ...related,
    ];

    Promise.all([
      sarvamApi.translate(readingPayload, targetLang, { sourceLang: 'en-IN', purpose: 'reading' }),
      sarvamApi.translate([brief.audioScript], targetLang, { sourceLang: 'en-IN', purpose: 'audio' }),
    ])
      .then(([readRes, audioRes]) => {
        if (cancelled) return;
        const t = readRes.translatedTexts;
        const nLen = brief.diagram.nodes.length;
        const eLen = brief.diagram.edges.length;
        const rLen = related.length;

        let cursor = 0;
        const nextTitle = t[cursor++] || topicTitle;
        const nextSubtitle = t[cursor++] || brief.subtitle;
        const nextAnalogyTitle = t[cursor++] || brief.analogyTitle;
        const nextAnalogy = t[cursor++] || brief.analogy;
        const nextHook = t[cursor++] || brief.realWorldHook;
        const nextCaption = t[cursor++] || brief.diagram.caption;
        const nextExampleInput = t[cursor++] || brief.diagram.exampleInput;

        const nextNodeLabels = t.slice(cursor, cursor + nLen);
        cursor += nLen;
        const nextNodeDetails = t.slice(cursor, cursor + nLen);
        cursor += nLen;
        const nextNodeSamples = t.slice(cursor, cursor + nLen);
        cursor += nLen;
        const nextNodeBroken = t.slice(cursor, cursor + nLen);
        cursor += nLen;
        const nextEdgeLabels = t.slice(cursor, cursor + eLen);
        cursor += eLen;
        const nextRelated = t.slice(cursor, cursor + rLen);

        const nextAudioScript = audioRes.translatedTexts[0] || brief.audioScript;

        const nextBrief: TopicBrief = {
          ...brief,
          subtitle: nextSubtitle,
          analogyTitle: nextAnalogyTitle,
          analogy: nextAnalogy,
          realWorldHook: nextHook,
          audioScript: nextAudioScript,
          relatedTopics: related.map((rt, i) => nextRelated[i] || rt),
          diagram: {
            ...brief.diagram,
            caption: nextCaption,
            ...(brief.diagram.exampleInput
              ? { exampleInput: nextExampleInput || brief.diagram.exampleInput }
              : {}),
            nodes: brief.diagram.nodes.map((node, i) => ({
              ...node,
              label: nextNodeLabels[i] || node.label,
              detail: nextNodeDetails[i] || node.detail,
              ...(node.sampleState
                ? { sampleState: nextNodeSamples[i] || node.sampleState }
                : {}),
              ...(node.whatIfBroken
                ? { whatIfBroken: nextNodeBroken[i] || node.whatIfBroken }
                : {}),
            })),
            edges: brief.diagram.edges.map((edge, i) => ({
              ...edge,
              label: edge.label ? nextEdgeLabels[i] || edge.label : edge.label,
            })),
          },
        };

        const nextBundle = { title: nextTitle, brief: nextBrief };
        briefCache.set(cacheKey, nextBundle);
        setBundle(nextBundle);
      })
      .catch(() => {
        if (!cancelled) setBundle({ title: topicTitle, brief });
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [topicTitle, brief, targetLang]);

  return { ...bundle, translating };
}

/**
 * Applies `fn` to every human-readable string of a Deep Dive, in a fixed order, and returns the rebuilt object.
 * Used twice: once to collect strings for translation, once to put the translated ones back.
 * Code snippets, languages and answer indexes are deliberately left alone.
 */
function mapDeepDiveText(dd: TopicDeepDive, fn: (text: string) => string): TopicDeepDive {
  const list = (items: string[] | undefined) => items?.map(fn);
  return {
    ...dd,
    primer: dd.primer && {
      whyItMatters: fn(dd.primer.whyItMatters),
      prerequisites: dd.primer.prerequisites.map((p) => ({ term: fn(p.term), meaning: fn(p.meaning) })),
      objectives: dd.primer.objectives.map(fn),
    },
    steps: dd.steps.map((s) => ({
      ...s,
      title: fn(s.title),
      explanation: fn(s.explanation),
      example: fn(s.example),
      keyTakeaway: fn(s.keyTakeaway),
      workedExample: s.workedExample?.map((w) => ({ label: fn(w.label), detail: fn(w.detail) })),
      checkpoint: s.checkpoint && {
        ...s.checkpoint,
        question: fn(s.checkpoint.question),
        options: s.checkpoint.options.map(fn),
        explanation: fn(s.checkpoint.explanation),
      },
    })),
    commonPitfalls: dd.commonPitfalls.map(fn),
    misconceptions: dd.misconceptions?.map((m) => ({ myth: fn(m.myth), truth: fn(m.truth) })),
    tradeoffs: dd.tradeoffs && { useWhen: list(dd.tradeoffs.useWhen) ?? [], avoidWhen: list(dd.tradeoffs.avoidWhen) ?? [] },
    cheatSheet: dd.cheatSheet.map(fn),
    explainItBack: dd.explainItBack && fn(dd.explainItBack),
  };
}

/**
 * Translates an Adaptive Full Deep Dive (`steps[]`, `commonPitfalls[]`, `cheatSheet[]`)
 * into the active Comfort Language with in-memory caching.
 */
export function useDeepDiveTranslation(
  deepDive: TopicDeepDive | undefined,
  targetLang: SupportedLang
) {
  const [translatedDeepDive, setTranslatedDeepDive] = useState<TopicDeepDive | undefined>(deepDive);
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    if (!deepDive) {
      setTranslatedDeepDive(undefined);
      setTranslating(false);
      return;
    }

    if (targetLang === 'en-IN') {
      setTranslatedDeepDive(deepDive);
      setTranslating(false);
      return;
    }

    const cacheKey = `${targetLang}::dd${deepDive.version ?? 1}::${deepDive.steps.length}::${deepDive.steps[0]?.title.slice(0, 35) || ''}::${deepDive.steps[0]?.explanation.slice(0, 30) || ''}`;
    const cached = deepDiveCache.get(cacheKey);
    if (cached) {
      setTranslatedDeepDive(cached);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    const payload: string[] = [];
    mapDeepDiveText(deepDive, (t) => {
      payload.push(t);
      return t;
    });

    sarvamApi
      .translate(payload, targetLang, { sourceLang: 'en-IN', purpose: 'reading' })
      .then(({ translatedTexts }) => {
        if (cancelled) return;
        let cursor = 0;
        const next = mapDeepDiveText(deepDive, (t) => translatedTexts[cursor++] || t);
        deepDiveCache.set(cacheKey, next);
        setTranslatedDeepDive(next);
      })
      .catch(() => {
        if (!cancelled) setTranslatedDeepDive(deepDive);
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [deepDive, targetLang]);

  return { deepDive: translatedDeepDive ?? deepDive, translating };
}

/**
 * Translates Mastery Quiz scenarios, MCQ options, explanations, and the Feynman voice prompt
 * into the user's selected Comfort Language.
 */
export function useQuizTranslation(quiz: TopicQuiz | undefined, targetLang: SupportedLang) {
  const [translatedQuiz, setTranslatedQuiz] = useState<TopicQuiz | undefined>(quiz);
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    if (!quiz) {
      setTranslatedQuiz(undefined);
      setTranslating(false);
      return;
    }

    if (targetLang === 'en-IN') {
      setTranslatedQuiz(quiz);
      setTranslating(false);
      return;
    }

    const cacheKey = `${targetLang}::quiz::${quiz.questions[0]?.scenario.slice(0, 40) || ''}`;
    const cached = quizCache.get(cacheKey);
    if (cached) {
      setTranslatedQuiz(cached);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    const payload: string[] = [];
    quiz.questions.forEach((q) => {
      payload.push(q.scenario);
      q.options.forEach((o) => payload.push(o));
      payload.push(q.explanation);
    });
    const feynmanIdx = payload.length;
    payload.push(quiz.feynmanPrompt);

    sarvamApi
      .translate(payload, targetLang, { sourceLang: 'en-IN', purpose: 'reading' })
      .then(({ translatedTexts }) => {
        if (cancelled) return;
        let cursor = 0;
        const nextQuestions = quiz.questions.map((q) => {
          const scenario = translatedTexts[cursor++] || q.scenario;
          const opts: [string, string, string, string] = [
            translatedTexts[cursor++] || q.options[0],
            translatedTexts[cursor++] || q.options[1],
            translatedTexts[cursor++] || q.options[2],
            translatedTexts[cursor++] || q.options[3],
          ];
          const explanation = translatedTexts[cursor++] || q.explanation;
          return { ...q, scenario, options: opts, explanation };
        });

        const next: TopicQuiz = {
          ...quiz,
          questions: nextQuestions,
          feynmanPrompt: translatedTexts[feynmanIdx] || quiz.feynmanPrompt,
        };
        quizCache.set(cacheKey, next);
        setTranslatedQuiz(next);
      })
      .catch(() => {
        if (!cancelled) setTranslatedQuiz(quiz);
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [quiz, targetLang]);

  return { quiz: translatedQuiz ?? quiz, translating };
}

/**
 * Translates Home Hub dynamic content (Daily Spark title/teaser/tags, Skill Map node titles,
 * Stamp Book titles, and quick topic suggestion labels) into the active Comfort Language,
 * while preserving original English slugs/titles for topic lookup!
 */
export function useDashboardTranslation(
  dashboard: DashboardData | null,
  quickTopics: readonly string[],
  targetLang: SupportedLang
) {
  const [translatedDashboard, setTranslatedDashboard] = useState<DashboardData | null>(dashboard);
  const [translatedQuickTopics, setTranslatedQuickTopics] = useState<string[]>([...quickTopics]);
  const [translating, setTranslating] = useState(false);
  const cacheRef = useRef<
    Map<string, { dashboard: DashboardData; quickTopics: string[] }>
  >(new Map());

  useEffect(() => {
    if (!dashboard) {
      setTranslatedDashboard(null);
      setTranslatedQuickTopics([...quickTopics]);
      setTranslating(false);
      return;
    }

    if (targetLang === 'en-IN') {
      setTranslatedDashboard(dashboard);
      setTranslatedQuickTopics([...quickTopics]);
      setTranslating(false);
      return;
    }

    const cacheKey = `${targetLang}::dash::${dashboard.dailySpark.slug}::${dashboard.activeLearningPathId}::${dashboard.learningPath.completedCount}::${dashboard.progress.length}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setTranslatedDashboard(cached.dashboard);
      setTranslatedQuickTopics(cached.quickTopics);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    const otherPaths = (dashboard.learningPaths ?? []).filter(
      (p) => p.id !== dashboard.learningPath.id
    );

    const payload: string[] = [
      dashboard.dailySpark.title,
      dashboard.dailySpark.teaser,
      ...dashboard.dailySpark.tags,
      dashboard.learningPath.title,
      dashboard.learningPath.description,
      dashboard.learningPath.completionCriteria,
      ...dashboard.learningPath.modules.map((m) => m.title),
      ...dashboard.learningPath.modules.map((m) => m.summary),
      ...otherPaths.map((p) => p.title),
      ...otherPaths.map((p) => p.description),
      ...dashboard.skillMap.nodes.map((n) => n.title),
      ...dashboard.progress.map((p) => p.topicTitle),
      ...quickTopics,
    ];

    sarvamApi
      .translate(payload, targetLang, { sourceLang: 'en-IN', purpose: 'reading' })
      .then(({ translatedTexts }) => {
        if (cancelled) return;
        let cursor = 0;
        const sparkTitle = translatedTexts[cursor++] || dashboard.dailySpark.title;
        const sparkTeaser = translatedTexts[cursor++] || dashboard.dailySpark.teaser;
        const sparkTags = dashboard.dailySpark.tags.map(
          (tag) => translatedTexts[cursor++] || tag
        );
        const pathTitle = translatedTexts[cursor++] || dashboard.learningPath.title;
        const pathDesc = translatedTexts[cursor++] || dashboard.learningPath.description;
        const pathCriteria =
          translatedTexts[cursor++] || dashboard.learningPath.completionCriteria;
        const modTitles = dashboard.learningPath.modules.map(
          (m) => translatedTexts[cursor++] || m.title
        );
        const modSummaries = dashboard.learningPath.modules.map(
          (m) => translatedTexts[cursor++] || m.summary
        );
        const translatedModules = dashboard.learningPath.modules.map((m, idx) => ({
          ...m,
          title: modTitles[idx],
          summary: modSummaries[idx],
        }));
        const translatedActive = dashboard.learningPath.activeModule
          ? translatedModules.find((m) => m.slug === dashboard.learningPath.activeModule?.slug) ??
            null
          : null;

        const translatedActivePath = {
          ...dashboard.learningPath,
          title: pathTitle,
          description: pathDesc,
          completionCriteria: pathCriteria,
          modules: translatedModules,
          activeModule: translatedActive,
        };

        const otherTitles = otherPaths.map((p) => translatedTexts[cursor++] || p.title);
        const otherDescs = otherPaths.map((p) => translatedTexts[cursor++] || p.description);
        const translatedOtherMap = new Map(
          otherPaths.map((p, i) => [p.id, { ...p, title: otherTitles[i], description: otherDescs[i] }])
        );

        const translatedLearningPaths = (dashboard.learningPaths ?? [dashboard.learningPath]).map(
          (p) =>
            p.id === translatedActivePath.id
              ? translatedActivePath
              : translatedOtherMap.get(p.id) ?? p
        );

        const nodes = dashboard.skillMap.nodes.map((node) => ({
          ...node,
          title: translatedTexts[cursor++] || node.title,
        }));
        const progress = dashboard.progress.map((item) => ({
          ...item,
          topicTitle: translatedTexts[cursor++] || item.topicTitle,
        }));
        const nextQuick = quickTopics.map((qt) => translatedTexts[cursor++] || qt);

        const nextDash: DashboardData = {
          ...dashboard,
          dailySpark: {
            ...dashboard.dailySpark,
            title: sparkTitle,
            teaser: sparkTeaser,
            tags: sparkTags,
          },
          learningPath: translatedActivePath,
          learningPaths: translatedLearningPaths,
          skillMap: {
            ...dashboard.skillMap,
            nodes,
          },
          progress,
        };
        cacheRef.current.set(cacheKey, { dashboard: nextDash, quickTopics: nextQuick });
        setTranslatedDashboard(nextDash);
        setTranslatedQuickTopics(nextQuick);
      })
      .catch(() => {
        if (!cancelled) {
          setTranslatedDashboard(dashboard);
          setTranslatedQuickTopics([...quickTopics]);
        }
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dashboard, quickTopics, targetLang]);

  return {
    dashboard: translatedDashboard ?? dashboard,
    quickTopics: translatedQuickTopics,
    translating,
  };
}
