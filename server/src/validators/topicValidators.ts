import { z } from 'zod';
import { skillLevelEnum, supportedLangEnum } from './authValidators.js';

export const learningStyleEnum = z.enum(['eli12', 'practical', 'interview']);

export const tutorModelEnum = z.enum([
  'sarvam-105b',
  'sarvam-105b-think',
  'sarvam-105b-conversations',
  'deepseekv4.1-flash-1214',
  'gemma4',
  'qwen38-27b',
]);

export const dailySparkSchema = z.object({
  userId: z.string().trim().min(1),
  shuffle: z.boolean().optional().default(false),
  excludeTitles: z.array(z.string()).optional().default([]),
});

export const topicRequestSchema = z.object({
  userId: z.string().trim().min(1),
  topicTitle: z.string().trim().min(2, 'Please enter a topic title').max(140),
  style: learningStyleEnum.optional().default('practical'),
  forceRegenerate: z.boolean().optional().default(false),
});

export const tutorChatSchema = z.object({
  topicTitle: z.string().trim().min(1).max(140),
  level: skillLevelEnum.default('intermediate'),
  language: supportedLangEnum.default('en-IN'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1500),
      })
    )
    .max(12)
    .default([]),
  question: z.string().trim().min(1, 'Ask a question first').max(600),
  modelId: tutorModelEnum.optional().default('sarvam-105b'),
});
