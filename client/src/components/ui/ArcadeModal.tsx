import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface ArcadeModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
  /** Optional sticky footer pinned below the scrollable body (ideal for Save/Cancel bars). */
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Responsive Neo-Brutalist modal: slides up as a sheet on mobile phones,
 * centers cleanly on tablets and desktops, with pinned header and optional sticky footer.
 */
export function ArcadeModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'sm:max-w-lg',
  footer,
  children,
}: ArcadeModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose; // keep the effect stable when callers pass an inline onClose

  // Escape closes; focus moves into the dialog, loops on Tab, and returns to the opener on close.
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])'
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className={`flex w-full ${maxWidthClass} max-h-[90dvh] flex-col overflow-hidden outline-none rounded-t-2xl sm:rounded-2xl border-t-[3px] sm:border-[3px] border-[#111111] bg-[#FFFDF5] shadow-[0_-4px_0_#111] sm:shadow-[8px_8px_0_#111]`}
          >
            {/* Pinned Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b-2 border-[#111]/15 px-5 pt-5 pb-3.5 sm:px-6 sm:pt-5">
              <div className="min-w-0">
                {title && <h3 id={titleId} className="font-display text-xl font-extrabold leading-tight">{title}</h3>}
                {subtitle && <p className="mt-0.5 text-xs text-[#555]">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#111111] bg-white cursor-pointer hover:bg-[#FFE866]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>

            {/* Optional Sticky Footer */}
            {footer && (
              <div className="shrink-0 border-t-2 border-[#111] bg-[#FFFDF5] px-5 py-3.5 sm:px-6">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
