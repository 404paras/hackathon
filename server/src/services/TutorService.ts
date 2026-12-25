import type { ICurriculumProvider } from '../integrations/sarvam/interfaces.js';
import type { ITutorMessage, SkillLevel, SupportedLang } from '../types/domain.js';

/**
 * Handles inline "Wait, why?" micro-tutor conversations (SRP + DIP).
 */
export class TutorService {
  constructor(private readonly curriculumAI: ICurriculumProvider) {}

  async reply(params: {
    topicTitle: string;
    level: SkillLevel;
    language: SupportedLang;
    history: ITutorMessage[];
    question: string;
  }): Promise<{ reply: string }> {
    const reply = await this.curriculumAI.chatWithTutor(params);
    return { reply };
  }
}
