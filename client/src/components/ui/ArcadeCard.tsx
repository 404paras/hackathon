import type { HTMLAttributes, ReactNode } from 'react';

export type CardTone = 'white' | 'yellow' | 'mint' | 'lavender' | 'coral' | 'paper';

const TONE_CLASSES: Record<CardTone, string> = {
  white: 'bg-white',
  yellow: 'bg-[#FFE866]',
  mint: 'bg-[#A7F3D0]',
  lavender: 'bg-[#DDD6FE]',
  coral: 'bg-[#FFE1D9]',
  paper: 'bg-[#FFFDF5]',
};

interface ArcadeCardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  compact?: boolean;
  children: ReactNode;
}

/**
 * Reusable BrainArcade Neo-Brutalist card primitive with crisp ink border and hard offset shadow.
 */
export function ArcadeCard({
  tone = 'white',
  compact = false,
  className = '',
  children,
  ...rest
}: ArcadeCardProps) {
  return (
    <div
      className={`${compact ? 'arcade-card-sm p-4' : 'arcade-card p-4 sm:p-6'} ${TONE_CLASSES[tone]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
