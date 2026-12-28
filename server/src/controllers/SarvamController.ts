import type { Request, Response } from 'express';
import type { SpeechService } from '../services/SpeechService.js';
import { AppError } from '../utils/AppError.js';
import { stripControlChars } from '../utils/sanitize.js';
import { sttGradeFormSchema } from '../validators/sarvamValidators.js';

export class SarvamController {
  constructor(private readonly speechService: SpeechService) {}

  tts = async (req: Request, res: Response): Promise<void> => {
    const result = await this.speechService.generateAudioSpark(req.body.text, req.body.languageCode);
    res.status(200).json(result);
  };

  translate = async (req: Request, res: Response): Promise<void> => {
    const result = await this.speechService.translateTexts(req.body.texts, req.body.targetLang, {
      sourceLang: req.body.sourceLang,
      purpose: req.body.purpose,
    });
    res.status(200).json(result);
  };

  understandQuery = async (req: Request, res: Response): Promise<void> => {
    const result = await this.speechService.understandQuery(req.body.query);
    res.status(200).json(result);
  };

  sttTopic = async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw new AppError('Audio file is required.', 400, 'AUDIO_MISSING');
    }
    const result = await this.speechService.transcribeTopicSearch(
      req.file.buffer,
      req.file.originalname || 'topic.webm',
      req.file.mimetype || 'audio/webm'
    );
    res.status(200).json(result);
  };

  sttGrade = async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw new AppError('Audio recording is required.', 400, 'AUDIO_MISSING');
    }

    let rawConcepts: string[] = [];
    if (typeof req.body.expectedConcepts === 'string' && req.body.expectedConcepts.trim()) {
      try {
        const parsed = JSON.parse(req.body.expectedConcepts);
        if (Array.isArray(parsed)) {
          rawConcepts = parsed.slice(0, 12).map((item) => stripControlChars(String(item)).slice(0, 120));
        }
      } catch {
        rawConcepts = [stripControlChars(req.body.expectedConcepts).slice(0, 120)];
      }
    }

    const parsedForm = sttGradeFormSchema.safeParse({
      topicTitle: req.body.topicTitle,
      feynmanPrompt: req.body.feynmanPrompt ?? '',
      expectedConcepts: rawConcepts.filter(Boolean),
    });

    if (!parsedForm.success) {
      throw new AppError(
        'Invalid voice grading parameters.',
        400,
        'VALIDATION_ERROR',
        parsedForm.error.flatten().fieldErrors
      );
    }

    const result = await this.speechService.transcribeAndGradeFeynman({
      audioBuffer: req.file.buffer,
      filename: req.file.originalname || 'feynman.webm',
      mimeType: req.file.mimetype || 'audio/webm',
      topicTitle: parsedForm.data.topicTitle,
      feynmanPrompt: parsedForm.data.feynmanPrompt,
      expectedConcepts: parsedForm.data.expectedConcepts,
    });
    res.status(200).json(result);
  };
}
