import { z } from 'zod';
import { stripControlChars } from '../utils/sanitize.js';

const cleanText = (min: number, max: number, msg?: string) =>
  z.string().transform(stripControlChars).pipe(z.string().min(min, msg).max(max));

export const skillLevelEnum = z.enum(['beginner', 'intermediate', 'advanced']);
export const supportedLangEnum = z.enum([
  'en-IN',
  'hinglish',
  'hi-IN',
  'ta-IN',
  'te-IN',
  'bn-IN',
  'mr-IN',
  'kn-IN',
  'gu-IN',
  'ml-IN',
  'pa-IN',
  'od-IN',
]);

export const onboardSchema = z.object({
  name: cleanText(1, 80, 'Name is required'),
  email: z.string().trim().email('Please enter a valid email').max(160),
  fieldOfStudy: cleanText(2, 240, 'Field of study is required'),
  fieldsOfStudy: z.array(cleanText(1, 60)).min(1).max(3).optional(),
  level: skillLevelEnum.default('beginner'),
  goal: cleanText(2, 240).default('Build strong conceptual mastery'),
  goals: z.array(cleanText(1, 100)).min(1).max(2).optional(),
  preferredLang: supportedLangEnum.default('en-IN'),
});

export const loginByEmailSchema = z.object({
  email: z.string().trim().email('Please enter a valid email').max(160),
});

export const demoAuthSchema = z.object({
  reset: z.boolean().optional().default(false),
});

export const updateProfileSchema = z.object({
  preferredLang: supportedLangEnum.optional(),
  level: skillLevelEnum.optional(),
  fieldOfStudy: cleanText(2, 240).optional(),
  fieldsOfStudy: z.array(cleanText(1, 60)).min(1).max(3).optional(),
  goal: cleanText(2, 240).optional(),
  goals: z.array(cleanText(1, 100)).min(1).max(2).optional(),
});

export const switchLearningPathSchema = z.object({
  pathId: z
    .string()
    .trim()
    .min(1, 'Learning path ID is required')
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid learning path ID'),
});

export const sarvamKeySchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(12, 'Please enter a valid Sarvam API key')
    .max(200, 'API key is too long')
    .regex(/^[^\s\x00-\x1F\x7F]+$/, 'API key contains invalid characters'),
});
