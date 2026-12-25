import type { ReactNode } from 'react';

export type BadgeTone = 'white' | 'ink' | 'yellow' | 'mint' | 'lavender' | 'coral';

const BADGE_CLASSES: Record<BadgeTone, string> = {
  white: 'bg-white text-[#111111]',
  ink: 'bg-[#111111] text-[#FFE866]',
  yellow: 'bg-[#FFE866] text-[#111111]',
  mint: 'bg-[#A7F3D0] text-[#111111]',
  lavender: 'bg-[#DDD6FE] text-[#111111]',
  coral: 'bg-[#FFE1D9] text-[#111111]',
};

interface ArcadeBadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

/**
 * Compact monospace sticker pill used for eyebrows, model tags, XP, and streaks.
 */
export function ArcadeBadge({ tone = 'white', className = '', children }: ArcadeBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#111111] px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider ${BADGE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
