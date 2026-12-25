import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export interface DropdownItem<T extends string> {
  value: T;
  label: string;
  shortLabel?: string;
  badge?: string;
  description?: string;
}

interface ArcadeDropdownProps<T extends string> {
  value: T;
  items: DropdownItem<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  icon?: ReactNode;
  triggerTone?: 'lavender' | 'white' | 'yellow' | 'mint';
  align?: 'left' | 'right';
  direction?: 'down' | 'up';
  compact?: boolean;
  fullWidth?: boolean;
  menuWidthClass?: string;
}

const TRIGGER_TONES = {
  lavender: 'bg-[#DDD6FE]',
  white: 'bg-white',
  yellow: 'bg-[#FFE866]',
  mint: 'bg-[#A7F3D0]',
};

/**
 * Custom BrainArcade Neo-Brutalist dropdown popover replacing native OS `<select>` menus.
 * Supports click-outside, Escape close, badges, descriptions, and >=44px touch targets.
 */
export function ArcadeDropdown<T extends string>({
  value,
  items,
  onChange,
  ariaLabel,
  icon,
  triggerTone = 'white',
  align = 'left',
  direction = 'down',
  compact = false,
  fullWidth = false,
  menuWidthClass = 'w-64',
}: ArcadeDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const active = items.find((i) => i.value === value) ?? items[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (ev: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${fullWidth ? 'w-full' : 'inline-block'}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center justify-between gap-2 rounded-xl border-2 border-[#111111] font-mono font-bold cursor-pointer shadow-[2px_2px_0_#111] transition hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#111] ${
          TRIGGER_TONES[triggerTone]
        } ${compact ? 'h-10 px-2.5 text-xs' : 'min-h-[46px] px-3.5 py-2 text-sm'} ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          {icon}
          <span className="truncate">
            {compact ? active?.shortLabel || active?.label : active?.label}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className={`absolute z-50 max-h-72 overflow-y-auto rounded-2xl border-[2.5px] border-[#111111] bg-[#FFFDF5] p-1.5 shadow-[5px_5px_0_#111] ${
              direction === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
            } ${fullWidth ? 'w-full min-w-[240px]' : menuWidthClass} ${
              align === 'right' ? 'right-0' : 'left-0'
            }`}
          >
            {items.map((item) => {
              const selected = item.value === value;
              return (
                <button
                  key={item.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                  className={`flex w-full min-h-[44px] items-start justify-between gap-2 rounded-xl px-3 py-2 text-left cursor-pointer transition ${
                    selected
                      ? 'border-2 border-[#111] bg-[#FFE866] shadow-[2px_2px_0_#111]'
                      : 'border-2 border-transparent hover:bg-[#FFE866]/35'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display text-sm font-extrabold leading-tight">
                        {item.label}
                      </span>
                      {item.badge && (
                        <span className="rounded-md border border-[#111] bg-white px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p className="mt-0.5 text-[11px] text-[#444] leading-snug">
                        {item.description}
                      </p>
                    )}
                  </div>

                  {selected && (
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#111] bg-[#111] text-[#FFE866]">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
