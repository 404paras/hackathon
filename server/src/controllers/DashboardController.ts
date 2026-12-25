import type { Request, Response } from 'express';
import type { DashboardService } from '../services/DashboardService.js';

export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  getDashboard = async (req: Request, res: Response): Promise<void> => {
    const data = await this.dashboardService.getDashboard(String(req.params.userId));
    res.status(200).json(data);
  };

  regeneratePaths = async (req: Request, res: Response): Promise<void> => {
    const data = await this.dashboardService.regenerateLearningPaths(String(req.params.userId));
    res.status(200).json(data);
  };
}
