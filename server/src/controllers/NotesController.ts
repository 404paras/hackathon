import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/sessionAuth.js';
import type { DashboardService } from '../services/DashboardService.js';
import type { SupportedLang } from '../types/domain.js';
import { AppError } from '../utils/AppError.js';
import { supportedLangEnum } from '../validators/authValidators.js';

const notesMetaSchema = z.object({
  language: supportedLangEnum.optional(),
  contentType: z.enum(['mixed', 'handwritten', 'printed']).optional().default('mixed'),
});

/**
 * HTTP controller for Sarvam Vision / DocAI "Study My Notes" endpoints (SRP).
 */
export class NotesController {
  constructor(private readonly dashboardService: DashboardService) {}

  parse = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.authUserId;
    if (!userId) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }
    const file = req.file;
    if (!file) {
      throw new AppError(
        'Please upload a PDF, JPG, or PNG file of your notes (max 10 MB).',
        400,
        'FILE_REQUIRED'
      );
    }

    const parsedMeta = notesMetaSchema.safeParse({
      language: req.body?.language || undefined,
      contentType: req.body?.contentType || undefined,
    });
    if (!parsedMeta.success) {
      throw new AppError('Invalid notes upload options.', 400, 'VALIDATION_ERROR');
    }

    const result = await this.dashboardService.createLearningPathFromNotes({
      userId,
      buffer: file.buffer,
      filename: file.originalname || 'notes.pdf',
      mimeType: file.mimetype || 'application/pdf',
      language: parsedMeta.data.language as SupportedLang | undefined,
      contentType: parsedMeta.data.contentType,
    });

    res.status(201).json(result);
  };
}
