import { useEffect, useRef, useState } from 'react';
import { sarvamApi } from '../services/api/sarvamApi';
import type {
  DashboardData,
  SupportedLang,
  TopicBrief,
  TopicDeepDive,
  TopicQuiz,
} from '../types';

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
  const cacheRef = useRef<Map<string, { title: string; brief: TopicBrief }>>(new Map());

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
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setBundle(cached);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    const nodeLabels = brief.diagram.nodes.map((n) => n.label);
    const nodeDetails = brief.diagram.nodes.map((n) => n.detail);
    const edgeLabels = brief.diagram.edges.map((e) => e.label || '');
    const related = brief.relatedTopics || [];

    const readingPayload = [
      topicTitle,
      brief.subtitle,
      brief.analogyTitle,
      brief.analogy,
      brief.realWorldHook,
      brief.diagram.caption,
      ...nodeLabels,
      ...nodeDetails,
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

        const nextNodeLabels = t.slice(cursor, cursor + nLen);
        cursor += nLen;
        const nextNodeDetails = t.slice(cursor, cursor + nLen);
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
            nodes: brief.diagram.nodes.map((node, i) => ({
              ...node,
              label: nextNodeLabels[i] || node.label,
              detail: nextNodeDetails[i] || node.detail,
            })),
            edges: brief.diagram.edges.map((edge, i) => ({
              ...edge,
              label: edge.label ? nextEdgeLabels[i] || edge.label : edge.label,
            })),
          },
        };

        const nextBundle = { title: nextTitle, brief: nextBrief };
        cacheRef.current.set(cacheKey, nextBundle);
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
 * Translates an Adaptive Full Deep Dive (`steps[]`, `commonPitfalls[]`, `cheatSheet[]`)
 * into the active Comfort Language with in-memory caching.
 */
export function useDeepDiveTranslation(
  deepDive: TopicDeepDive | undefined,
  targetLang: SupportedLang
) {
  const [translatedDeepDive, setTranslatedDeepDive] = useState<TopicDeepDive | undefined>(deepDive);
  const [translating, setTranslating] = useState(false);
  const cacheRef = useRef<Map<string, TopicDeepDive>>(new Map());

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

    const cacheKey = `${targetLang}::dd::${deepDive.steps.length}::${deepDive.steps[0]?.title.slice(0, 35) || ''}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setTranslatedDeepDive(cached);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    const payload: string[] = [];
    deepDive.steps.forEach((s) => {
      payload.push(s.title, s.explanation, s.example, s.keyTakeaway);
    });
    const pitfallsOffset = payload.length;
    deepDive.commonPitfalls.forEach((p) => payload.push(p));
    const cheatOffset = payload.length;
    deepDive.cheatSheet.forEach((c) => payload.push(c));

    sarvamApi
      .translate(payload, targetLang, { sourceLang: 'en-IN', purpose: 'reading' })
      .then(({ translatedTexts }) => {
        if (cancelled) return;
        const next: TopicDeepDive = {
          steps: deepDive.steps.map((s, idx) => {
            const base = idx * 4;
            return {
              ...s,
              title: translatedTexts[base] || s.title,
              explanation: translatedTexts[base + 1] || s.explanation,
              example: translatedTexts[base + 2] || s.example,
              keyTakeaway: translatedTexts[base + 3] || s.keyTakeaway,
            };
          }),
          commonPitfalls: deepDive.commonPitfalls.map(
            (p, idx) => translatedTexts[pitfallsOffset + idx] || p
          ),
          cheatSheet: deepDive.cheatSheet.map((c, idx) => translatedTexts[cheatOffset + idx] || c),
        };
        cacheRef.current.set(cacheKey, next);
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
  const cacheRef = useRef<Map<string, TopicQuiz>>(new Map());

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
    const cached = cacheRef.current.get(cacheKey);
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
        cacheRef.current.set(cacheKey, next);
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

    const cacheKey = `${targetLang}::dash::${dashboard.dailySpark.slug}::${dashboard.skillMap.nodes.length}::${dashboard.progress.length}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setTranslatedDashboard(cached.dashboard);
      setTranslatedQuickTopics(cached.quickTopics);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    const payload: string[] = [
      dashboard.dailySpark.title,
      dashboard.dailySpark.teaser,
      ...dashboard.dailySpark.tags,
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
