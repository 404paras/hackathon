import type { Request, Response } from 'express';
import type { ProgressService } from '../services/ProgressService.js';

export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  complete = async (req: Request, res: Response): Promise<void> => {
    const result = await this.progressService.completeTopicQuiz(req.body);
    res.status(200).json(result);
  };

  completeGame = async (req: Request, res: Response): Promise<void> => {
    const result = await this.progressService.completeGame(req.body);
    res.status(200).json(result);
  };

  collectZine = async (req: Request, res: Response): Promise<void> => {
    const result = await this.progressService.collectZine(req.body);
    res.status(200).json(result);
  };
}
