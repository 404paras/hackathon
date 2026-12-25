import { Award, Mic } from 'lucide-react';

export interface StampSealProps {
  title: string;
  xpEarned?: number;
  mcqLabel?: string;
  voiceScore?: number | null;
  zineCollected?: boolean;
  index?: number;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

const SEAL_PALETTES = [
  { bg: 'bg-[#A7F3D0]', ink: 'text-[#065F46]', ring: 'border-[#065F46]' },
  { bg: 'bg-[#FFE866]', ink: 'text-[#78350F]', ring: 'border-[#78350F]' },
  { bg: 'bg-[#DDD6FE]', ink: 'text-[#5B21B6]', ring: 'border-[#5B21B6]' },
  { bg: 'bg-[#FFE1D9]', ink: 'text-[#9A3412]', ring: 'border-[#9A3412]' },
];

const ROTATIONS = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2'];

/**
 * Tactile circular/double-ring Neo-Brutalist Mastery Rubber Seal.
 * Replaces plain rectangular chips across Stamp Book, Profile Modal, and Mastery celebration.
 */
export function StampSeal({
  title,
  xpEarned,
  mcqLabel,
  voiceScore,
  zineCollected = false,
  index = 0,
  size = 'md',
  onClick,
}: StampSealProps) {
  const palette = SEAL_PALETTES[index % SEAL_PALETTES.length];
  const tilt = ROTATIONS[index % ROTATIONS.length];

  const sizeClass =
    size === 'lg'
      ? 'h-40 w-40 p-2.5'
      : size === 'sm'
        ? 'h-28 w-28 p-1.5'
        : 'h-32 w-32 sm:h-36 sm:w-36 p-2';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group relative flex flex-col items-center justify-center rounded-full border-[2.5px] border-[#111] ${palette.bg} ${sizeClass} ${tilt} shadow-[3px_3px_0_#111] transition ${
        onClick ? 'cursor-pointer hover:scale-105 hover:rotate-0 hover:shadow-[4px_4px_0_#111]' : ''
      }`}
    >
      {/* Inner dashed ink ring */}
      <div
        className={`flex h-full w-full flex-col items-center justify-between rounded-full border-2 border-dashed ${palette.ring} px-2 py-2 text-center`}
      >
        <span
          className={`inline-flex items-center gap-0.5 font-mono text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider ${palette.ink}`}
        >
          ★ MASTERED ★
        </span>

        <div className="my-auto px-1">
          <div
            className={`font-display font-extrabold leading-[1.12] text-[#111] line-clamp-2 ${
              size === 'sm' ? 'text-[11px]' : size === 'lg' ? 'text-sm' : 'text-xs'
            }`}
          >
            {title}
          </div>
          {(mcqLabel || voiceScore !== undefined) && size !== 'sm' && (
            <div className="mt-1 flex items-center justify-center gap-1 font-mono text-[9px] font-bold text-[#333]">
              {mcqLabel && <span>{mcqLabel}</span>}
              {voiceScore !== null && voiceScore !== undefined && (
                <span className="inline-flex items-center gap-0.5 text-[#5B21B6]">
                  <Mic className="h-2.5 w-2.5" />
                  {voiceScore}
                </span>
              )}
            </div>
          )}
        </div>

        <span className="inline-flex items-center gap-0.5 rounded-full border border-[#111] bg-white px-2 py-0.5 font-mono text-[9px] font-extrabold text-[#111]">
          <Award className="h-2.5 w-2.5 text-[#FF6B4A]" />
          {xpEarned !== undefined ? `+${xpEarned} XP` : 'SEALED'}
        </span>
      </div>

      {/* Zine Collected Corner Sticker */}
      {zineCollected && (
        <span
          title="Comic Page Collected in Study Zine"
          className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#111] bg-white text-[11px] shadow-[1px_1px_0_#111]"
        >
          🖼
        </span>
      )}
    </Tag>
  );
}
