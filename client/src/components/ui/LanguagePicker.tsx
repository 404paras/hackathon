import { Globe } from 'lucide-react';
import { LANGUAGES } from '../../config/constants';
import type { SupportedLang } from '../../types';
import { ArcadeDropdown, type DropdownItem } from './ArcadeDropdown';

const LANGUAGE_ITEMS: DropdownItem<SupportedLang>[] = LANGUAGES.map((l) => ({
  value: l.code,
  label: l.label,
  shortLabel: l.shortLabel,
  badge: l.poweredBy,
}));

interface LanguagePickerProps {
  value: SupportedLang;
  onChange: (lang: SupportedLang) => void;
  compact?: boolean;
  fullWidth?: boolean;
  align?: 'left' | 'right';
  direction?: 'down' | 'up';
}

/**
 * BrainArcade Neo-Brutalist Comfort Language selector powered by Sarvam Mayura & 105B.
 */
export function LanguagePicker({
  value,
  onChange,
  compact = false,
  fullWidth = false,
  align = 'right',
  direction = 'down',
}: LanguagePickerProps) {
  return (
    <ArcadeDropdown
      value={value}
      items={LANGUAGE_ITEMS}
      onChange={onChange}
      ariaLabel="Comfort Language"
      icon={<Globe className="h-3.5 w-3.5 shrink-0" />}
      triggerTone={compact ? 'lavender' : 'white'}
      compact={compact}
      fullWidth={fullWidth}
      align={align}
      direction={direction}
      menuWidthClass="w-64"
    />
  );
}
