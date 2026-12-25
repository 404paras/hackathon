import { z } from 'zod';
import { stripControlChars } from '../utils/sanitize.js';
import { skillLevelEnum, supportedLangEnum } from './authValidators.js';

const cleanText = (min: number, max: number, msg?: string) =>
  z.string().transform(stripControlChars).pipe(z.string().min(min, msg).max(max));

export const learningStyleEnum = z.enum(['eli12', 'practical', 'interview']);

export const gameFormatEnum = z.enum([
  'sort-rush',
  'pipeline-builder',
  'myth-buster',
  'cloze-blitz',
  'memory-pairs',
]);

export const tutorModelEnum = z.enum([
  'sarvam-105b',
  'sarvam-105b-think',
  'sarvam-105b-conversations',
  'deepseekv4.1-flash-1214',
  'gemma4',
  'qwen38-27b',
]);

const safeId = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid identifier');

export const dailySparkSchema = z.object({
  userId: safeId,
  shuffle: z.boolean().optional().default(false),
  excludeTitles: z.array(cleanText(1, 140)).max(25).optional().default([]),
});

export const topicRequestSchema = z.object({
  userId: safeId,
  topicTitle: cleanText(2, 140, 'Please enter a topic title'),
  style: learningStyleEnum.optional().default('practical'),
  forceRegenerate: z.boolean().optional().default(false),
});

export const quizRequestSchema = z.object({
  userId: safeId,
  topicTitle: cleanText(2, 140, 'Please enter a topic title'),
  style: learningStyleEnum.optional().default('practical'),
  questionCount: z.number().int().min(3).max(10).optional().default(3),
  excludeQuestions: z.array(cleanText(1, 800)).max(25).optional().default([]),
  forceFresh: z.boolean().optional().default(false),
});

export const gameRequestSchema = z.object({
  userId: safeId,
  topicTitle: cleanText(2, 140, 'Please enter a topic title'),
  style: learningStyleEnum.optional().default('practical'),
  format: gameFormatEnum,
});

export const tutorChatSchema = z.object({
  topicTitle: cleanText(1, 140),
  level: skillLevelEnum.default('intermediate'),
  language: supportedLangEnum.default('en-IN'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().transform(stripControlChars).pipe(z.string().max(1500)),
      })
    )
    .max(12)
    .default([]),
  question: cleanText(1, 600, 'Ask a question first'),
  modelId: tutorModelEnum.optional().default('sarvam-105b'),
});
