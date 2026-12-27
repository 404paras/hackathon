import type { IDeepDiveStep, ITopicDeepDive } from '../../types/domain.js';

/** Current Deep Dive content version; cached dives with any other version are regenerated on next view. */
export const DEEP_DIVE_VERSION = 2;

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const list = <T>(v: unknown, max: number, pick: (item: unknown) => T | null): T[] =>
  (Array.isArray(v) ? v : [])
    .map(pick)
    .filter((x): x is T => x !== null)
    .slice(0, max);

const strings = (v: unknown, max: number, maxLen: number): string[] =>
  list(v, max, (x) => str(x, maxLen) || null);

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : {};

function sanitizeStep(raw: unknown, idx: number): IDeepDiveStep {
  const s = obj(raw);

  const workedExample = list(s.workedExample, 6, (x) => {
    const w = obj(x);
    const label = str(w.label, 80);
    const detail = str(w.detail, 400);
    return label && detail ? { label, detail } : null;
  });

  const code = obj(s.code);
  const snippet = typeof code.snippet === 'string' ? code.snippet.slice(0, 1500) : '';

  // A checkpoint is only useful if it can be answered: exactly 3 options and a valid answer index.
  const cp = obj(s.checkpoint);
  const options = Array.isArray(cp.options) ? cp.options.map((o) => str(o, 200)) : [];
  const validCheckpoint =
    str(cp.question, 300) &&
    options.length === 3 &&
    options.every(Boolean) &&
    Number.isInteger(cp.correctIndex) &&
    (cp.correctIndex as number) >= 0 &&
    (cp.correctIndex as number) <= 2;

  return {
    stepNumber: idx + 1,
    title: str(s.title, 120) || `Step ${idx + 1}`,
    explanation: str(s.explanation, 1600),
    example: str(s.example, 600),
    keyTakeaway: str(s.keyTakeaway, 240),
    ...(workedExample.length > 0 ? { workedExample } : {}),
    ...(snippet.trim() ? { code: { language: str(code.language, 20) || 'text', snippet } } : {}),
    ...(validCheckpoint
      ? {
          checkpoint: {
            question: str(cp.question, 300),
            options,
            correctIndex: cp.correctIndex as number,
            explanation: str(cp.explanation, 500),
          },
        }
      : {}),
  };
}

/** Clamps every Deep Dive field to safe sizes/shapes and drops anything unusable (bad checkpoints, empty lists). */
export function sanitizeDeepDive(rawInput: unknown): ITopicDeepDive {
  const raw = obj(rawInput);
  const steps = (Array.isArray(raw.steps) ? raw.steps : []).slice(0, 6).map(sanitizeStep);

  const primerRaw = obj(raw.primer);
  const whyItMatters = str(primerRaw.whyItMatters, 600);
  const prerequisites = list(primerRaw.prerequisites, 3, (x) => {
    const p = obj(x);
    const term = str(p.term, 60);
    const meaning = str(p.meaning, 240);
    return term && meaning ? { term, meaning } : null;
  });
  const objectives = strings(primerRaw.objectives, 4, 200);

  const misconceptions = list(raw.misconceptions, 4, (x) => {
    const m = obj(x);
    const myth = str(m.myth, 240);
    const truth = str(m.truth, 400);
    return myth && truth ? { myth, truth } : null;
  });

  const tradeRaw = obj(raw.tradeoffs);
  const useWhen = strings(tradeRaw.useWhen, 4, 200);
  const avoidWhen = strings(tradeRaw.avoidWhen, 4, 200);

  const explainItBack = str(raw.explainItBack, 240);
  const legacyPitfalls = strings(raw.commonPitfalls, 4, 300);

  return {
    version: DEEP_DIVE_VERSION,
    ...(whyItMatters ? { primer: { whyItMatters, prerequisites, objectives } } : {}),
    steps,
    // Keep the flat list populated (derived from myth→truth) so audio and v1 renderers still work.
    commonPitfalls: legacyPitfalls.length > 0 ? legacyPitfalls : misconceptions.map((m) => m.truth).slice(0, 4),
    ...(misconceptions.length > 0 ? { misconceptions } : {}),
    ...(useWhen.length + avoidWhen.length > 0 ? { tradeoffs: { useWhen, avoidWhen } } : {}),
    cheatSheet: strings(raw.cheatSheet, 6, 300),
    ...(explainItBack ? { explainItBack } : {}),
  };
}
