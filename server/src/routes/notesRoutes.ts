import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import type { NotesController } from '../controllers/NotesController.js';
import { requireAuth } from '../middleware/sessionAuth.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const ALLOWED_NOTES_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
export const ALLOWED_NOTES_EXTS = new Set(['.pdf', '.jpg', '.jpeg', '.png']);
export const MAX_NOTES_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateNotesFile(mimetype: string, originalname: string): boolean {
  const baseMime = (mimetype || '').split(';')[0].trim().toLowerCase();
  const ext = path.extname(originalname || '').toLowerCase();
  const mimeOk = ALLOWED_NOTES_MIMES.has(baseMime);
  const extOk = !ext || ALLOWED_NOTES_EXTS.has(ext);
  return mimeOk && extOk;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_NOTES_BYTES,
    files: 1,
    fields: 6,
  },
  fileFilter: (_req, file, cb) => {
    if (!validateNotesFile(file.mimetype, file.originalname)) {
      return cb(
        new AppError(
          'Unsupported file type. Please upload a PDF, JPG, or PNG image of your notes (max 10 MB).',
          400,
          'INVALID_NOTES_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

export function createNotesRoutes(controller: NotesController): Router {
  const router = Router();
  router.post('/parse', requireAuth, upload.single('file'), asyncHandler(controller.parse));
  return router;
}
