import { z } from 'zod';
import { stripControlChars } from '../utils/sanitize.js';
import { gameFormatEnum } from './topicValidators.js';

const safeId = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid identifier');

const safeSlug = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9-]+$/, 'Invalid topic slug');

const cleanTitle = z
  .string()
  .transform(stripControlChars)
  .pipe(z.string().min(1).max(140));

export const completeProgressSchema = z
  .object({
    userId: safeId,
    topicSlug: safeSlug,
    topicTitle: cleanTitle,
    mcqScore: z.number().int().min(0).max(10),
    mcqTotal: z.number().int().min(1).max(10).default(3),
    voiceScore: z.number().min(0).max(10).nullable().optional().default(null),
    voiceTranscript: z
      .string()
      .transform(stripControlChars)
      .pipe(z.string().max(2000))
      .nullable()
      .optional()
      .default(null),
    voiceFeedback: z
      .string()
      .transform(stripControlChars)
      .pipe(z.string().max(1000))
      .nullable()
      .optional()
      .default(null),
  })
  .refine((data) => data.mcqScore <= data.mcqTotal, {
    message: 'MCQ score cannot exceed total questions.',
    path: ['mcqScore'],
  });

export const gameCompleteSchema = z.object({
  userId: safeId,
  topicSlug: safeSlug,
  topicTitle: cleanTitle,
  format: gameFormatEnum,
  won: z.boolean(),
});

export const zineCollectSchema = z.object({
  userId: safeId,
  topicSlug: safeSlug,
  topicTitle: cleanTitle,
});
