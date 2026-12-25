import { useEffect, useRef, useState } from 'react';
import { sarvamApi } from '../services/api/sarvamApi';
import type { SupportedLang, TopicBrief } from '../types';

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
