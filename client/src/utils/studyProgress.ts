import type { StudioTab } from '../hooks/useAppRouter';

/**
 * Tiny localStorage helpers for per-learner study progress (Deep Dive step, in-flight quiz answers,
 * last-opened topic). Every failure — private mode, quota, corrupt JSON — degrades to "nothing saved".
 */

export interface LastTopic {
  title: string;
  slug: string;
  tab: StudioTab;
}

export function readStored<T>(key: string | null): T | null {
  if (!key) return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeStored(key: string | null, value: unknown): void {
  if (!key) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable — progress simply isn't saved */
  }
}

export function clearStored(key: string | null): void {
  if (!key) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Base key for one learner's progress on one topic in one learning style. */
export const studyKey = (userId: string, slug: string, style: string) =>
  `brainarcade_study:${userId}:${slug}:${style}`;

/**
 * Quiz answers are only valid for the exact question set they were given on. Question ids carry a
 * per-generation salt (and are language-independent), so a fresh retry can never match old answers.
 */
export const quizAnswersKey = (base: string | null, questionIds: string[]) =>
  base ? `${base}:quiz:${questionIds.join(',')}` : null;

export const lastTopicKey = (userId: string) => `brainarcade_last_topic:${userId}`;

/** Last time the learner took a recall quiz on an already-mastered topic (powers the Home memory check). */
export const recallKey = (userId: string, slug: string) => `brainarcade_recall:${userId}:${slug}`;
