import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'coral' | 'yellow' | 'mint' | 'lavender' | 'white' | 'ink';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  coral: 'bg-[#FF6B4A] text-[#111111]',
  yellow: 'bg-[#FFE866] text-[#111111]',
  mint: 'bg-[#A7F3D0] text-[#111111]',
  lavender: 'bg-[#DDD6FE] text-[#111111]',
  white: 'bg-white text-[#111111]',
  ink: 'bg-[#111111] text-[#FFFDF5]',
};

interface ArcadeButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  children: ReactNode;
}

/**
 * Touch-friendly (>= 44px) Neo-Brutalist button with tactile arcade press feel.
 */
export function ArcadeButton({
  variant = 'white',
  fullWidth = false,
  className = '',
  disabled,
  children,
  ...rest
}: ArcadeButtonProps) {
  return (
    <button
      disabled={disabled}
      className={`arcade-btn inline-flex items-center justify-center gap-2 px-4 py-2.5 font-display text-sm sm:text-[15px] font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
