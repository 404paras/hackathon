import type { Request, Response } from 'express';
import { verifySarvamApiKey } from '../integrations/sarvam/sarvamClient.js';
import {
  clearByokCookie,
  clearSessionCookie,
  readByokStatus,
  setByokCookie,
  setSessionCookie,
  type AuthenticatedRequest,
} from '../middleware/sessionAuth.js';
import type { AuthService } from '../services/AuthService.js';
import { AppError } from '../utils/AppError.js';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.loginByEmail(req.body.email);
    if (result.found && result.user) {
      setSessionCookie(res, result.user.id);
    }
    res.status(200).json(result);
  };

  onboard = async (req: Request, res: Response): Promise<void> => {
    const user = await this.authService.onboardUser(req.body);
    setSessionCookie(res, user.id);
    res.status(200).json({ user });
  };

  demo = async (req: Request, res: Response): Promise<void> => {
    const user = await this.authService.getOrCreateDemoUser(Boolean(req.body?.reset));
    setSessionCookie(res, user.id);
    res.status(200).json({ user });
  };

  me = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const user = await this.authService.getUserById(req.authUserId!);
    res.status(200).json({ user });
  };

  logout = async (_req: Request, res: Response): Promise<void> => {
    clearSessionCookie(res);
    clearByokCookie(res);
    res.status(200).json({ ok: true });
  };

  getSarvamKeyStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const status = readByokStatus(req, req.authUserId!);
    res.status(200).json(status);
  };

  saveSarvamKey = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const candidateKey = String(req.body.apiKey || '').trim();
    const isValid = await verifySarvamApiKey(candidateKey);
    if (!isValid) {
      throw new AppError(
        'That Sarvam API key failed live verification. Please double-check the key and try again.',
        400,
        'INVALID_API_KEY'
      );
    }

    const { fingerprint, hint } = setByokCookie(res, req.authUserId!, candidateKey);
    res.status(200).json({
      configured: true,
      hint,
      keyHashPrefix: fingerprint.slice(0, 16),
    });
  };

  removeSarvamKey = async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
    clearByokCookie(res);
    res.status(200).json({
      configured: false,
      hint: null,
      keyHashPrefix: null,
    });
  };

  updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const user = await this.authService.updateProfile(req.authUserId!, req.body);
    res.status(200).json({ user });
  };

  switchLearningPath = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const user = await this.authService.switchActiveLearningPath(
      req.authUserId!,
      req.body.pathId
    );
    res.status(200).json({ user });
  };
}
