import { z } from 'zod';

export const completeProgressSchema = z.object({
  userId: z.string().trim().min(1),
  topicSlug: z.string().trim().min(1),
  topicTitle: z.string().trim().min(1).max(140),
  mcqScore: z.number().int().min(0).max(10),
  mcqTotal: z.number().int().min(1).max(10).default(3),
  voiceScore: z.number().min(0).max(10).nullable().optional().default(null),
  voiceTranscript: z.string().max(2000).nullable().optional().default(null),
  voiceFeedback: z.string().max(1000).nullable().optional().default(null),
});
