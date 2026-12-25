import { Sparkles } from 'lucide-react';
import { ArcadeCard } from './ArcadeCard';

interface LoadingBlockProps {
  title: string;
  subtitle?: string;
}

/**
 * Playful Neo-Brutalist loading indicator while Sarvam AI generates structured learning content.
 */
export function LoadingBlock({ title, subtitle }: LoadingBlockProps) {
  return (
    <ArcadeCard tone="yellow" className="flex flex-col items-center justify-center py-10 sm:py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-[2.5px] border-[#111111] bg-white shadow-[3px_3px_0_#111] animate-bounce">
        <Sparkles className="h-7 w-7 text-[#FF6B4A]" />
      </div>
      <h3 className="font-display text-xl sm:text-2xl font-bold">{title}</h3>
      {subtitle && <p className="mt-1.5 max-w-md text-sm text-[#333]">{subtitle}</p>}
      <div className="mt-5 flex gap-2">
        <span className="h-3 w-3 rounded-full border-2 border-[#111] bg-[#FF6B4A] animate-pulse" />
        <span className="h-3 w-3 rounded-full border-2 border-[#111] bg-[#A7F3D0] animate-pulse [animation-delay:150ms]" />
        <span className="h-3 w-3 rounded-full border-2 border-[#111] bg-[#DDD6FE] animate-pulse [animation-delay:300ms]" />
      </div>
    </ArcadeCard>
  );
}
