import { z } from 'zod';
import { supportedLangEnum } from './authValidators.js';

export const ttsRequestSchema = z.object({
  text: z.string().trim().min(1, 'Text is required').max(2200),
  languageCode: supportedLangEnum.default('en-IN'),
});

export const translateRequestSchema = z.object({
  texts: z.array(z.string().max(1800)).min(1).max(50),
  targetLang: supportedLangEnum,
  sourceLang: supportedLangEnum.optional().default('en-IN'),
  purpose: z.enum(['reading', 'audio']).optional().default('reading'),
});
