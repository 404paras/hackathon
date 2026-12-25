import { CheckCircle2, LogOut, Sparkles, Timer } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { ArcadeBadge } from '../../../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../../../components/ui/ArcadeCard';
import { useCountdown } from '../../../../hooks/useCountdown';
import type { TopicGame } from '../../../../types';
import type { ArcadeGameProps, GameExplanationRow } from '../arcadeTypes';

type MemoryGame = Extract<TopicGame, { format: 'memory-pairs' }>;

interface DeckCard {
  uid: string;
  pairId: number;
  kind: 'term' | 'definition';
  text: string;
}

function shuffleDeck(items: DeckCard[]): DeckCard[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Memory Pairs: flip cards to match each concept term with its matching definition.
 * Win condition: all pairs matched within `pairs.length * 3` moves before time runs out.
 */
export function MemoryPairsGame({ game, sfx, onFinish, onQuit }: ArcadeGameProps) {
  const memoryGame = game as MemoryGame;
  const { pairs } = memoryGame.payload;
  const maxWinMoves = pairs.length * 3;

  const deck = useMemo<DeckCard[]>(() => {
    const cards: DeckCard[] = [];
    pairs.forEach((p, idx) => {
      cards.push({ uid: `t-${idx}`, pairId: idx, kind: 'term', text: p.term });
      cards.push({ uid: `d-${idx}`, pairId: idx, kind: 'definition', text: p.definition });
    });
    return shuffleDeck(cards);
  }, [pairs]);

  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<Record<number, boolean>>({});
  const [moves, setMoves] = useState(0);
  const [lockedBoard, setLockedBoard] = useState(false);
  const [finished, setFinished] = useState(false);
  const finishedRef = useRef(false);

  const matchedCount = Object.values(matchedPairs).filter(Boolean).length;

  const finish = (finalMatched: Record<number, boolean>, finalMoves: number, expired: boolean) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFinished(true);

    const matchedTotal = Object.values(finalMatched).filter(Boolean).length;
    const allMatched = matchedTotal === pairs.length;
    const won = allMatched && finalMoves <= maxWinMoves;
    if (won) sfx.playWin();

    const explanations: GameExplanationRow[] = pairs.map((p, idx) => ({
      label: p.term,
      text: p.definition,
      correct: Boolean(finalMatched[idx]),
    }));

    onFinish({
      won,
      scoreText: expired
        ? `Time! ${matchedTotal}/${pairs.length} pairs in ${finalMoves} moves`
        : won
          ? `Matched all ${pairs.length} pairs in ${finalMoves} moves!`
          : `All ${pairs.length} matched in ${finalMoves} moves (target ≤ ${maxWinMoves})`,
      explanations,
    });
  };

  const { remaining, isUrgent } = useCountdown({
    seconds: memoryGame.timeLimitSec,
    running: !finished,
    onExpire: () => finish(matchedPairs, moves, true),
  });

  const handleCardTap = (card: DeckCard) => {
    if (finished || lockedBoard || matchedPairs[card.pairId] || flippedUids.includes(card.uid)) {
      return;
    }

    sfx.playTap();
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length < 2) return;

    const firstCard = deck.find((c) => c.uid === nextFlipped[0]);
    const secondCard = card;
    if (!firstCard) return;

    const nextMoves = moves + 1;
    setMoves(nextMoves);

    if (firstCard.pairId === secondCard.pairId && firstCard.kind !== secondCard.kind) {
      sfx.playCorrect();
      const nextMatched = { ...matchedPairs, [card.pairId]: true };
      setMatchedPairs(nextMatched);
      setFlippedUids([]);

      if (Object.keys(nextMatched).length === pairs.length) {
        window.setTimeout(() => finish(nextMatched, nextMoves, false), 550);
      }
    } else {
      sfx.playWrong();
      setLockedBoard(true);
      window.setTimeout(() => {
        setFlippedUids([]);
        setLockedBoard(false);
      }, 720);
    }
  };

  return (
    <div className="space-y-4">
      <ArcadeCard compact tone="white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <ArcadeBadge tone="ink">🃏 {memoryGame.title}</ArcadeBadge>
            <p className="mt-1.5 text-xs sm:text-sm text-[#222]">
              {memoryGame.payload.instructions}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-xl border-2 border-[#111] px-3 py-1.5 font-mono text-sm font-extrabold shadow-[2px_2px_0_#111] ${
                isUrgent ? 'bg-[#FFE1D9] animate-pulse' : 'bg-white'
              }`}
            >
              <Timer className="h-4 w-4" />
              {remaining}s
            </span>
            <ArcadeButton variant="white" onClick={onQuit} className="!px-2.5 !py-1.5 text-xs">
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </ArcadeButton>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-extrabold uppercase text-[#555]">
          <span>
            Pairs: {matchedCount}/{pairs.length}
          </span>
          <span className={moves > maxWinMoves ? 'text-[#B91C1C]' : ''}>
            Moves: {moves} (Win ≤ {maxWinMoves})
          </span>
        </div>
      </ArcadeCard>

      {/* Flip-Card Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
        {deck.map((card, idx) => {
          const isMatched = Boolean(matchedPairs[card.pairId]);
          const isFlipped = isMatched || flippedUids.includes(card.uid);

          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardTap(card)}
              disabled={isMatched || finished}
              aria-label={isFlipped ? card.text : `Hidden card ${idx + 1}`}
              className={`flip-card h-32 sm:h-36 w-full cursor-pointer text-left disabled:cursor-default ${
                isFlipped ? 'flipped' : ''
              }`}
            >
              <div className="flip-card-inner relative h-full w-full">
                {/* Front (Hidden) */}
                <div className="flip-card-face absolute inset-0 flex flex-col items-center justify-center rounded-xl border-[2.5px] border-[#111] bg-[#FFE866] p-3 shadow-[3px_3px_0_#111] hover:bg-[#FFF099]">
                  <Sparkles className="h-5 w-5 text-[#111] mb-1" />
                  <span className="font-mono text-xs font-extrabold uppercase">
                    #{idx + 1}
                  </span>
                </div>

                {/* Back (Revealed) */}
                <div
                  className={`flip-card-face flip-card-back absolute inset-0 flex flex-col justify-between overflow-y-auto rounded-xl border-[2.5px] border-[#111] p-2.5 shadow-[3px_3px_0_#111] ${
                    isMatched
                      ? 'bg-[#A7F3D0]'
                      : card.kind === 'term'
                        ? 'bg-[#DDD6FE]'
                        : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[9px] font-extrabold uppercase text-[#444]">
                      {card.kind}
                    </span>
                    {isMatched && <CheckCircle2 className="h-3.5 w-3.5 text-[#047857]" />}
                  </div>
                  <p className="my-auto text-[11px] sm:text-xs font-bold leading-snug text-[#111] break-words">
                    {card.text}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
