import { z } from 'zod';
import { stripControlChars } from '../utils/sanitize.js';
import { supportedLangEnum } from './authValidators.js';

export const ttsRequestSchema = z.object({
  text: z
    .string()
    .transform(stripControlChars)
    .pipe(z.string().min(1, 'Text is required').max(2200)),
  languageCode: supportedLangEnum.default('en-IN'),
});

export const translateRequestSchema = z.object({
  texts: z
    .array(z.string().transform(stripControlChars).pipe(z.string().max(1800)))
    .min(1)
    .max(60),
  targetLang: supportedLangEnum,
  sourceLang: supportedLangEnum.optional().default('en-IN'),
  purpose: z.enum(['reading', 'audio']).optional().default('reading'),
});

export const understandQueryRequestSchema = z.object({
  query: z
    .string()
    .transform(stripControlChars)
    .pipe(z.string().min(1, 'Query is required').max(200)),
});

export const sttGradeFormSchema = z.object({
  topicTitle: z
    .string()
    .transform(stripControlChars)
    .pipe(z.string().min(1, 'topicTitle is required').max(140)),
  feynmanPrompt: z
    .string()
    .transform(stripControlChars)
    .pipe(z.string().max(600))
    .default(''),
  expectedConcepts: z
    .array(z.string().transform(stripControlChars).pipe(z.string().max(120)))
    .max(12)
    .default([]),
});
