import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface ArcadeModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/**
 * Responsive Neo-Brutalist modal: slides up as a sheet on mobile phones,
 * centers cleanly on tablets and desktops.
 */
export function ArcadeModal({ open, onClose, title, children }: ArcadeModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border-t-[3px] sm:border-[3px] border-[#111111] bg-[#FFFDF5] p-5 sm:p-6 shadow-[0_-4px_0_#111] sm:shadow-[8px_8px_0_#111]"
          >
            <div className="flex items-center justify-between gap-3 mb-4">
              {title ? <h3 className="font-display text-xl font-bold">{title}</h3> : <div />}
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111111] bg-white cursor-pointer hover:bg-[#FFE866]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
