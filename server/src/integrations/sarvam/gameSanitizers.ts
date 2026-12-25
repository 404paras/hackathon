import { GAME_FORMAT_CONFIG } from '../../config/constants.js';
import type {
  GameFormat,
  IClozeBlitzPayload,
  IMemoryPairsPayload,
  IMythBusterPayload,
  IPipelineBuilderPayload,
  ISortRushPayload,
  ITopicGame,
  IZinePage,
} from '../../types/domain.js';

/**
 * Pure, side-effect-free sanitizers for AI-generated mini-game & zine payloads.
 * Kept separate from the provider so they are trivially unit-testable (SRP).
 * Each game sanitizer returns `null` when the payload is structurally unusable,
 * letting the caller fall back to the always-constructible Memory Pairs format.
 */

/** Coerce an unknown value to a non-empty trimmed string (or null when empty). */
function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Sort Rush: 2-3 buckets + 4-8 items whose bucket exactly matches a bucket name. */
export function sanitizeSortRush(raw: unknown): ISortRushPayload | null {
  if (!isRecord(raw)) return null;
  const instructions = str(raw.instructions) ?? 'Tap each term into the bucket it belongs to!';

  const rawBuckets = Array.isArray(raw.buckets) ? raw.buckets : [];
  const buckets = rawBuckets
    .filter(isRecord)
    .map((b) => ({ name: str(b.name), hint: str(b.hint) ?? '' }))
    .filter((b): b is { name: string; hint: string } => b.name !== null)
    .slice(0, 3);
  if (buckets.length < 2) return null;

  const bucketNames = new Set(buckets.map((b) => b.name));
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems
    .filter(isRecord)
    .map((i) => ({
      term: str(i.term),
      bucket: str(i.bucket),
      explanation: str(i.explanation) ?? '',
    }))
    .filter(
      (i): i is { term: string; bucket: string; explanation: string } =>
        i.term !== null && i.bucket !== null && bucketNames.has(i.bucket)
    )
    .slice(0, 8);

  if (items.length < 4) return null;
  return { instructions, buckets, items };
}

/** Pipeline Builder: 3-6 steps + a correctOrder that is a permutation of every step id. */
export function sanitizePipelineBuilder(raw: unknown): IPipelineBuilderPayload | null {
  if (!isRecord(raw)) return null;
  const instructions = str(raw.instructions) ?? 'Rebuild the shuffled process into the correct order!';

  const rawSteps = Array.isArray(raw.steps) ? raw.steps : [];
  const steps = rawSteps
    .filter(isRecord)
    .map((s, idx) => ({
      id: str(s.id) ?? `s${idx + 1}`,
      text: str(s.text),
      hint: str(s.hint) ?? '',
    }))
    .filter((s): s is { id: string; text: string; hint: string } => s.text !== null)
    .slice(0, 6);
  if (steps.length < 3) return null;

  const ids = steps.map((s) => s.id);
  const uniqueIds = new Set(ids);
  if (uniqueIds.size !== steps.length) return null;

  const rawOrder = Array.isArray(raw.correctOrder) ? raw.correctOrder : [];
  const correctOrder = rawOrder.map((id) => str(id)).filter((id): id is string => id !== null);
  const orderSet = new Set(correctOrder);
  const isPermutation =
    correctOrder.length === steps.length &&
    ids.every((id) => orderSet.has(id)) &&
    correctOrder.every((id) => uniqueIds.has(id));
  if (!isPermutation) return null;

  return { instructions, steps, correctOrder };
}

/** Myth Buster: 4-6 statements with strict boolean truth values. */
export function sanitizeMythBuster(raw: unknown): IMythBusterPayload | null {
  if (!isRecord(raw)) return null;
  const instructions = str(raw.instructions) ?? 'Rapid-fire each statement: FACT or CAP?';

  const rawStatements = Array.isArray(raw.statements) ? raw.statements : [];
  const statements = rawStatements
    .filter(isRecord)
    .map((s) => ({
      claim: str(s.claim),
      isTrue: s.isTrue === true,
      explanation: str(s.explanation) ?? '',
    }))
    .filter((s): s is { claim: string; isTrue: boolean; explanation: string } => s.claim !== null)
    .slice(0, 6);

  if (statements.length < 4) return null;
  return { instructions, statements };
}

/** Cloze Blitz: segments count must be exactly blanks count + 1. */
export function sanitizeClozeBlitz(raw: unknown): IClozeBlitzPayload | null {
  if (!isRecord(raw)) return null;
  const instructions = str(raw.instructions) ?? 'Fill each blank from the word bank before time runs out!';

  const rawBlanks = Array.isArray(raw.blanks) ? raw.blanks : [];
  const blanks = rawBlanks
    .filter(isRecord)
    .map((b) => {
      const answer = str(b.answer);
      if (!answer) return null;
      const rawOptions = Array.isArray(b.options) ? b.options : [];
      const options = rawOptions.map((o) => str(o)).filter((o): o is string => o !== null);
      if (!options.includes(answer)) options.unshift(answer);
      return {
        answer,
        options: options.slice(0, 4),
        explanation: str(b.explanation) ?? '',
      };
    })
    .filter((b): b is { answer: string; options: string[]; explanation: string } => b !== null)
    .slice(0, 4);

  if (blanks.length < 2) return null;

  const rawSegments = Array.isArray(raw.segments) ? raw.segments : [];
  const segments = rawSegments.map((seg) => str(seg) ?? '').slice(0, blanks.length + 1);
  if (segments.length !== blanks.length + 1) return null;

  return { instructions, segments, blanks };
}

/** Memory Pairs: 3-5 unambiguous term/definition pairs. */
export function sanitizeMemoryPairs(raw: unknown): IMemoryPairsPayload | null {
  if (!isRecord(raw)) return null;
  const instructions = str(raw.instructions) ?? 'Flip the cards and match each term with its definition!';

  const rawPairs = Array.isArray(raw.pairs) ? raw.pairs : [];
  const pairs = rawPairs
    .filter(isRecord)
    .map((p) => {
      const term = str(p.term);
      const definition = str(p.definition);
      return term && definition ? { term, definition } : null;
    })
    .filter((p): p is { term: string; definition: string } => p !== null)
    .slice(0, 5);

  if (pairs.length < 3) return null;
  return { instructions, pairs };
}

/** Sanitize an AI mini-game payload for the requested format. Returns null when unusable. */
export function sanitizeTopicGame(format: GameFormat, raw: unknown): ITopicGame | null {
  const title =
    (isRecord(raw) && typeof raw.title === 'string' && raw.title.trim().length > 0
      ? (raw.title as string).trim()
      : null) ?? GAME_FORMAT_CONFIG[format].label;

  const timeLimitSec = GAME_FORMAT_CONFIG[format].timeLimitSec;

  switch (format) {
    case 'sort-rush': {
      const payload = sanitizeSortRush(raw);
      return payload ? { format, title, timeLimitSec, payload } : null;
    }
    case 'pipeline-builder': {
      const payload = sanitizePipelineBuilder(raw);
      return payload ? { format, title, timeLimitSec, payload } : null;
    }
    case 'myth-buster': {
      const payload = sanitizeMythBuster(raw);
      return payload ? { format, title, timeLimitSec, payload } : null;
    }
    case 'cloze-blitz': {
      const payload = sanitizeClozeBlitz(raw);
      return payload ? { format, title, timeLimitSec, payload } : null;
    }
    case 'memory-pairs': {
      const payload = sanitizeMemoryPairs(raw);
      return payload ? { format, title, timeLimitSec, payload } : null;
    }
  }
}

/** Sanitize a Study Zine comic page. Always falls back to a usable 4-panel page. */
export function sanitizeZinePage(raw: unknown, topicTitle: string): IZinePage {
  const fallback: IZinePage = {
    zineTitle: `${topicTitle}: The Comic`,
    stripSummary: `Your ${topicTitle} mastery, in four punchy panels.`,
    panels: [1, 2, 3, 4].map((n) => ({
      panelNumber: n,
      panelTitle: `Panel ${n}`,
      visualDirection: 'A curious learner high-fives a very smug computer.',
      speechBubble: n === 4 ? `${topicTitle}? Nailed it.` : `So that's how ${topicTitle} works!`,
      takeawayLine: n === 4 ? '★ MASTERED ★' : 'Click. Learn. Repeat.',
    })),
  };

  if (!isRecord(raw)) return fallback;
  const zineTitle = str(raw.zineTitle) ?? fallback.zineTitle;
  const stripSummary = str(raw.stripSummary) ?? fallback.stripSummary;

  const rawPanels = Array.isArray(raw.panels) ? raw.panels : [];
  const panels = rawPanels
    .filter(isRecord)
    .map((p) => ({
      panelTitle: str(p.panelTitle) ?? 'Panel',
      visualDirection: str(p.visualDirection) ?? 'A curious learner celebrates a win.',
      speechBubble: str(p.speechBubble) ?? `${topicTitle}, understood!`,
      takeawayLine: str(p.takeawayLine) ?? 'Keep sparking!',
    }))
    .slice(0, 4)
    .map((p, idx) => ({ panelNumber: idx + 1, ...p }));

  if (panels.length < 4) return fallback;
  return { zineTitle, stripSummary, panels };
}


