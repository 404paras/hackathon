import type { Request, Response } from 'express';
import type { AuthService } from '../services/AuthService.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.loginByEmail(req.body.email);
    res.status(200).json(result);
  };

  onboard = async (req: Request, res: Response): Promise<void> => {
    const user = await this.authService.onboardUser(req.body);
    res.status(200).json({ user });
  };

  demo = async (req: Request, res: Response): Promise<void> => {
    const user = await this.authService.getOrCreateDemoUser(Boolean(req.body?.reset));
    res.status(200).json({ user });
  };

  updateProfile = async (req: Request, res: Response): Promise<void> => {
    const user = await this.authService.updateProfile(String(req.params.userId), req.body);
    res.status(200).json({ user });
  };
}
