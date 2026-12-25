import type { TopicGame } from '../../../types';
import type { GameExplanation } from './GameResultCard';

/** Alias of the result-card explanation row, kept local to the arcade module. */
export type GameExplanationRow = GameExplanation;

/** Synth SFX actions owned by the Arcade floor and passed down to cabinets. */
export interface SfxActions {
  playTap: () => void;
  playCorrect: () => void;
  playWrong: () => void;
  playWin: () => void;
}

/** Result payload every cabinet reports to the floor on completion. */
export interface ArcadeGameResult {
  won: boolean;
  scoreText: string;
  explanations: GameExplanation[];
}

/** Common props contract for every playable cabinet component. */
export interface ArcadeGameProps {
  game: TopicGame;
  sfx: SfxActions;
  onFinish: (result: ArcadeGameResult) => void;
  onQuit: () => void;
}

/** Friendly win threshold: 60% of items correct clears the cabinet. */
export const WIN_RATIO = 0.6;

/** Shared cabinet header: title chip, instructions, and live countdown. */
export function cabinetHeaderMeta(title: string, instructions: string): { title: string; instructions: string } {
  return { title, instructions };
}
