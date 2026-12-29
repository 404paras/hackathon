import { AlertTriangle, LogOut, Sparkles } from 'lucide-react';
import { type ReactNode } from 'react';
import { ArcadeButton } from './ArcadeButton';
import { ArcadeModal } from './ArcadeModal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  description: ReactNode;
  note?: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'coral' | 'yellow' | 'ink';
  icon?: 'logout' | 'warning' | 'sparkles';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const ICON_TONE: Record<NonNullable<ConfirmDialogProps['tone']>, string> = {
  coral: 'bg-[#FFE1D9] text-[#B91C1C]',
  yellow: 'bg-[#FFE866] text-[#111111]',
  ink: 'bg-[#DDD6FE] text-[#111111]',
};

/**
 * Branded Neo-Brutalist confirmation modal replacing native `window.confirm()` alerts.
 * Renders over `ArcadeModal` with Escape / backdrop dismissal and safe Cancel + Confirm actions.
 */
export function ConfirmDialog({
  open,
  title,
  subtitle,
  description,
  note,
  confirmLabel,
  cancelLabel,
  tone = 'coral',
  icon = 'warning',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const Icon = icon === 'logout' ? LogOut : icon === 'sparkles' ? Sparkles : AlertTriangle;

  return (
    <ArcadeModal
      open={open}
      onClose={() => {
        if (!busy) onCancel();
      }}
      title={title}
      subtitle={subtitle}
      maxWidthClass="sm:max-w-md"
      footer={
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <ArcadeButton
            type="button"
            variant="white"
            disabled={busy}
            onClick={onCancel}
            className="min-h-[44px] sm:min-w-[130px]"
          >
            {cancelLabel}
          </ArcadeButton>
          <ArcadeButton
            type="button"
            variant={tone}
            disabled={busy}
            onClick={onConfirm}
            className="min-h-[44px] sm:min-w-[130px]"
          >
            {confirmLabel}
          </ArcadeButton>
        </div>
      }
    >
      <div role="alertdialog" aria-label={title} className="space-y-3.5">
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#111111] shadow-[2px_2px_0_#111] ${ICON_TONE[tone]}`}
          >
            <Icon className="h-5 w-5" />
          </span>
          <div className="text-sm leading-relaxed text-[#222] font-medium">{description}</div>
        </div>

        {note && (
          <div className="rounded-xl border-2 border-dashed border-[#111111]/30 bg-white px-3.5 py-2.5 font-mono text-xs font-bold text-[#444]">
            {note}
          </div>
        )}
      </div>
    </ArcadeModal>
  );
}
