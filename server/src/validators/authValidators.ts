import { z } from 'zod';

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
]);

export const onboardSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email: z.string().trim().email('Please enter a valid email'),
  fieldOfStudy: z.string().trim().min(2, 'Field of study is required').max(100),
  level: skillLevelEnum.default('beginner'),
  goal: z.string().trim().min(2).max(160).default('Build strong conceptual mastery'),
  preferredLang: supportedLangEnum.default('en-IN'),
});

export const loginByEmailSchema = z.object({
  email: z.string().trim().email('Please enter a valid email'),
});

export const demoAuthSchema = z.object({
  reset: z.boolean().optional().default(false),
});

export const updateProfileSchema = z.object({
  preferredLang: supportedLangEnum.optional(),
  level: skillLevelEnum.optional(),
  fieldOfStudy: z.string().trim().min(2).max(100).optional(),
  goal: z.string().trim().min(2).max(160).optional(),
});
