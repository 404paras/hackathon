import type { Request, Response } from 'express';
import type { TutorService } from '../services/TutorService.js';

export class TutorController {
  constructor(private readonly tutorService: TutorService) {}

  chat = async (req: Request, res: Response): Promise<void> => {
    const result = await this.tutorService.reply(req.body);
    res.status(200).json(result);
  };
}
