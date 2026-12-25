import type { Request, Response } from 'express';
import type { TopicService } from '../services/TopicService.js';

export class TopicController {
  constructor(private readonly topicService: TopicService) {}

  dailySpark = async (req: Request, res: Response): Promise<void> => {
    const dailySpark = await this.topicService.getOrGenerateDailySpark(req.body);
    res.status(200).json({ dailySpark });
  };

  brief = async (req: Request, res: Response): Promise<void> => {
    const result = await this.topicService.getOrGenerateBrief(req.body);
    res.status(200).json(result);
  };

  deepDive = async (req: Request, res: Response): Promise<void> => {
    const deepDive = await this.topicService.getOrGenerateDeepDive(req.body);
    res.status(200).json({ deepDive });
  };

  quiz = async (req: Request, res: Response): Promise<void> => {
    const quiz = await this.topicService.getOrGenerateQuiz(req.body);
    res.status(200).json({ quiz });
  };
}
