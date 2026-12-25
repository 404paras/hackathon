import { useEffect, useRef, useState } from 'react';
import { sarvamApi } from '../services/api/sarvamApi';
import type { SupportedLang, TopicBrief, TopicDeepDive } from '../types';

/**
 * Translates a TopicBrief's core fields on demand via Sarvam Mayura / Hinglish
 * with client-side memoization to avoid redundant API calls.
 */
export function useBriefTranslation(
  brief: TopicBrief | undefined,
  cachePrefix: string,
  targetLang: SupportedLang
) {
  const [translatedBrief, setTranslatedBrief] = useState<TopicBrief | undefined>(brief);
  const [translating, setTranslating] = useState(false);
  const cacheRef = useRef<Map<string, TopicBrief>>(new Map());

  useEffect(() => {
    if (!brief) {
      setTranslatedBrief(undefined);
      return;
    }

    if (targetLang === 'en-IN') {
      setTranslatedBrief(brief);
      setTranslating(false);
      return;
    }

    const key = `${cachePrefix}::${targetLang}`;
    const hit = cacheRef.current.get(key);
    if (hit) {
      setTranslatedBrief(hit);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    const texts = [
      brief.subtitle,
      brief.analogyTitle,
      brief.analogy,
      brief.realWorldHook,
      brief.audioScript,
      brief.diagram.caption,
      ...brief.diagram.nodes.map((n) => n.detail),
    ];

    sarvamApi
      .translate(texts, targetLang)
      .then(({ translatedTexts }) => {
        if (cancelled) return;
        const [subtitle, analogyTitle, analogy, realWorldHook, audioScript, caption, ...nodeDetails] =
          translatedTexts;
        const next: TopicBrief = {
          ...brief,
          subtitle: subtitle || brief.subtitle,
          analogyTitle: analogyTitle || brief.analogyTitle,
          analogy: analogy || brief.analogy,
          realWorldHook: realWorldHook || brief.realWorldHook,
          audioScript: audioScript || brief.audioScript,
          diagram: {
            ...brief.diagram,
            caption: caption || brief.diagram.caption,
            nodes: brief.diagram.nodes.map((node, i) => ({
              ...node,
              detail: nodeDetails[i] || node.detail,
            })),
          },
        };
        cacheRef.current.set(key, next);
        setTranslatedBrief(next);
      })
      .catch(() => {
        if (!cancelled) setTranslatedBrief(brief);
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [brief, cachePrefix, targetLang]);

  return { brief: translatedBrief, translating };
}

/**
 * Translates a TopicDeepDive's steps, examples, pitfalls & cheat-sheet on demand
 * with client-side memoization per `(cachePrefix, targetLang)`.
 */
export function useDeepDiveTranslation(
  deepDive: TopicDeepDive | null | undefined,
  cachePrefix: string,
  targetLang: SupportedLang
) {
  const [translated, setTranslated] = useState<TopicDeepDive | null | undefined>(deepDive);
  const [translating, setTranslating] = useState(false);
  const cacheRef = useRef<Map<string, TopicDeepDive>>(new Map());

  useEffect(() => {
    if (!deepDive) {
      setTranslated(deepDive);
      return;
    }

    if (targetLang === 'en-IN') {
      setTranslated(deepDive);
      setTranslating(false);
      return;
    }

    const key = `${cachePrefix}::dd::${targetLang}`;
    const hit = cacheRef.current.get(key);
    if (hit) {
      setTranslated(hit);
      setTranslating(false);
      return;
    }

    let cancelled = false;
    setTranslating(true);

    // Flatten step fields + pitfalls + cheatSheet into one batched translation call
    const flat: string[] = [];
    deepDive.steps.forEach((s) => {
      flat.push(s.title, s.explanation, s.example, s.keyTakeaway);
    });
    const pitfallStart = flat.length;
    flat.push(...deepDive.commonPitfalls);
    const cheatStart = flat.length;
    flat.push(...deepDive.cheatSheet);

    sarvamApi
      .translate(flat, targetLang)
      .then(({ translatedTexts }) => {
        if (cancelled) return;
        const steps = deepDive.steps.map((s, idx) => {
          const base = idx * 4;
          return {
            ...s,
            title: translatedTexts[base] || s.title,
            explanation: translatedTexts[base + 1] || s.explanation,
            example: translatedTexts[base + 2] || s.example,
            keyTakeaway: translatedTexts[base + 3] || s.keyTakeaway,
          };
        });
        const commonPitfalls = deepDive.commonPitfalls.map(
          (p, i) => translatedTexts[pitfallStart + i] || p
        );
        const cheatSheet = deepDive.cheatSheet.map(
          (c, i) => translatedTexts[cheatStart + i] || c
        );

        const next: TopicDeepDive = { steps, commonPitfalls, cheatSheet };
        cacheRef.current.set(key, next);
        setTranslated(next);
      })
      .catch(() => {
        if (!cancelled) setTranslated(deepDive);
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [deepDive, cachePrefix, targetLang]);

  return { deepDive: translated, translating };
}
