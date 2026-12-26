import { AlertTriangle, RefreshCw } from 'lucide-react';
import { ArcadeButton } from './ArcadeButton';
import { ArcadeCard } from './ArcadeCard';

interface ErrorBlockProps {
  title: string;
  message: string;
  onRetry: () => void;
  /** Localised button label (defaults to English). */
  retryLabel?: string;
}

/**
 * Dead-end-free counterpart to `LoadingBlock`: shows why generation failed with a one-tap retry.
 */
export function ErrorBlock({ title, message, onRetry, retryLabel = 'Try again' }: ErrorBlockProps) {
  return (
    <ArcadeCard
      tone="coral"
      role="alert"
      className="flex flex-col items-center justify-center py-10 sm:py-14 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border-[2.5px] border-[#111] bg-white shadow-[3px_3px_0_#111]">
        <AlertTriangle className="h-7 w-7 text-[#B91C1C]" />
      </div>
      <h3 className="font-display text-xl sm:text-2xl font-bold">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#333]">{message}</p>
      <ArcadeButton variant="yellow" onClick={onRetry} className="mt-5">
        <RefreshCw className="h-4 w-4" />
        {retryLabel}
      </ArcadeButton>
    </ArcadeCard>
  );
}
