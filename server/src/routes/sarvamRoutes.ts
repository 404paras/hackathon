import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import type { SarvamController } from '../controllers/SarvamController.js';
import { requireAuth } from '../middleware/sessionAuth.js';
import { validateBody } from '../middleware/validate.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  translateRequestSchema,
  ttsRequestSchema,
  understandQueryRequestSchema,
} from '../validators/sarvamValidators.js';

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/aac',
  'audio/flac',
  'audio/x-m4a',
  'video/webm', // Some browsers tag MediaRecorder WebM audio blobs as video/webm
]);

const ALLOWED_AUDIO_EXTS = new Set([
  '.webm',
  '.ogg',
  '.mp3',
  '.mp4',
  '.m4a',
  '.wav',
  '.aac',
  '.flac',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB cap for 25s voice clips
    files: 1,
    fields: 10,
  },
  fileFilter: (_req, file, cb) => {
    const baseMime = (file.mimetype || '').split(';')[0].trim().toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mimeOk = ALLOWED_AUDIO_MIMES.has(baseMime);
    const extOk = !ext || ALLOWED_AUDIO_EXTS.has(ext);
    if (!mimeOk || !extOk) {
      return cb(
        new AppError(
          'Unsupported file type. Please upload a valid audio recording.',
          400,
          'INVALID_AUDIO_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

export function createSarvamRoutes(controller: SarvamController): Router {
  const router = Router();
  router.post('/tts', requireAuth, validateBody(ttsRequestSchema), asyncHandler(controller.tts));
  router.post(
    '/translate',
    requireAuth,
    validateBody(translateRequestSchema),
    asyncHandler(controller.translate)
  );
  router.post(
    '/understand-query',
    requireAuth,
    validateBody(understandQueryRequestSchema),
    asyncHandler(controller.understandQuery)
  );
  router.post('/stt-topic', requireAuth, upload.single('audio'), asyncHandler(controller.sttTopic));
  router.post('/stt-grade', requireAuth, upload.single('audio'), asyncHandler(controller.sttGrade));
  return router;
}
