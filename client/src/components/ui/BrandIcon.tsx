interface BrandIconProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandIconProps['size']>, string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

/**
 * Custom Neo-Brutalist BrainArcade App Emblem:
 * Coral & Mint twin brain hemispheres bridged by a sharp lightning spark bolt.
 */
export function BrandIcon({ size = 'md', className = '' }: BrandIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} shrink-0 ${className}`}
    >
      <rect x="8" y="8" width="52" height="52" rx="14" fill="#111111" />
      <rect
        x="4"
        y="4"
        width="52"
        height="52"
        rx="14"
        fill="#FFE866"
        stroke="#111111"
        strokeWidth="4"
      />
      <path
        d="M28 16C20.5 16 15 20.8 15 27.5C15 30.8 16.4 33.4 18.2 35.3C17.4 36.8 17 38.4 17 40C17 44.5 21 48 26.5 48H28V16Z"
        fill="#FF6B4A"
        stroke="#111111"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M32 16C39.5 16 45 20.8 45 27.5C45 30.8 43.6 33.4 41.8 35.3C42.6 36.8 43 38.4 43 40C43 44.5 39 48 33.5 48H32V16Z"
        fill="#A7F3D0"
        stroke="#111111"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M32.5 13L22.5 31.5H30L27.5 50.5L39.5 29.5H32L32.5 13Z"
        fill="#111111"
        stroke="#FFFDF5"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
