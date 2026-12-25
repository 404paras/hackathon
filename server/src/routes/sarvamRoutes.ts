import { Router } from 'express';
import multer from 'multer';
import type { SarvamController } from '../controllers/SarvamController.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { translateRequestSchema, ttsRequestSchema } from '../validators/sarvamValidators.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB cap
});

export function createSarvamRoutes(controller: SarvamController): Router {
  const router = Router();
  router.post('/tts', validateBody(ttsRequestSchema), asyncHandler(controller.tts));
  router.post('/translate', validateBody(translateRequestSchema), asyncHandler(controller.translate));
  router.post('/stt-topic', upload.single('audio'), asyncHandler(controller.sttTopic));
  router.post('/stt-grade', upload.single('audio'), asyncHandler(controller.sttGrade));
  return router;
}
