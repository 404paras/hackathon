import type { Request, Response } from 'express';
import type { SpeechService } from '../services/SpeechService.js';
import { AppError } from '../utils/AppError.js';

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
    const topicTitle = String(req.body.topicTitle || '').trim();
    const feynmanPrompt = String(req.body.feynmanPrompt || '').trim();
    if (!topicTitle) {
      throw new AppError('topicTitle is required.', 400, 'VALIDATION_ERROR');
    }

    let expectedConcepts: string[] = [];
    if (typeof req.body.expectedConcepts === 'string') {
      try {
        const parsed = JSON.parse(req.body.expectedConcepts);
        if (Array.isArray(parsed)) expectedConcepts = parsed.map(String);
      } catch {
        expectedConcepts = [req.body.expectedConcepts];
      }
    }

    const result = await this.speechService.transcribeAndGradeFeynman({
      audioBuffer: req.file.buffer,
      filename: req.file.originalname || 'feynman.webm',
      mimeType: req.file.mimetype || 'audio/webm',
      topicTitle,
      feynmanPrompt,
      expectedConcepts,
    });
    res.status(200).json(result);
  };
}
