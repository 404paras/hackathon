import { Plus, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';

interface MultiTagSelectorProps {
  label: string;
  selected: string[];
  presets: string[];
  maxSelected: number;
  placeholder: string;
  accentTone?: 'yellow' | 'lavender';
  onChange: (next: string[]) => void;
}

const ACCENT_CLASS = {
  yellow: 'bg-[#FFE866]',
  lavender: 'bg-[#DDD6FE]',
};

/**
 * Reusable Neo-Brutalist multi-select + custom tag picker.
 * Lets learners pick multiple preset chips AND add their own custom topics/goals.
 */
export function MultiTagSelector({
  label,
  selected,
  presets,
  maxSelected,
  placeholder,
  accentTone = 'yellow',
  onChange,
}: MultiTagSelectorProps) {
  const [draft, setDraft] = useState('');

  const isSelected = (val: string) =>
    selected.some((item) => item.toLowerCase() === val.toLowerCase());

  const togglePreset = (preset: string) => {
    if (isSelected(preset)) {
      if (selected.length <= 1) return; // Always keep at least 1 selected
      onChange(selected.filter((item) => item.toLowerCase() !== preset.toLowerCase()));
      return;
    }
    if (selected.length >= maxSelected) return;
    onChange([...selected, preset]);
  };

  const addCustom = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (isSelected(clean)) {
      setDraft('');
      return;
    }
    if (selected.length >= maxSelected) {
      // Replace the oldest selection if already at max so user input is never ignored
      onChange([...selected.slice(1), clean]);
    } else {
      onChange([...selected, clean]);
    }
    setDraft('');
  };

  const removeTag = (tag: string) => {
    if (selected.length <= 1) return;
    onChange(selected.filter((item) => item !== tag));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addCustom();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-sm font-bold">{label}</span>
        <span className="font-mono text-[10px] font-extrabold uppercase text-[#555]">
          {selected.length}/{maxSelected} selected
        </span>
      </div>

      {/* Selected Chips Tray */}
      <div className="flex flex-wrap gap-1.5">
        {selected.map((tag) => (
          <span
            key={tag}
            className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#111] ${ACCENT_CLASS[accentTone]} px-2.5 py-1 text-xs font-extrabold shadow-[2px_2px_0_#111]`}
          >
            <span>{tag}</span>
            {selected.length > 1 && (
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remove ${tag}`}
                className="ml-0.5 rounded p-0.5 hover:bg-black/10 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}
      </div>

      {/* Add Custom Tag Input */}
      <div className="flex gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="arcade-input flex-1 px-3 py-2 text-xs sm:text-sm"
        />
        <button
          type="button"
          onClick={addCustom}
          disabled={!draft.trim()}
          className="inline-flex items-center gap-1 rounded-xl border-2 border-[#111] bg-white px-3 py-2 font-mono text-xs font-extrabold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866] disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      {/* Preset Chips */}
      <div className="flex flex-wrap gap-1.5 pt-0.5">
        {presets.map((preset) => {
          const active = isSelected(preset);
          const atLimit = !active && selected.length >= maxSelected;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => togglePreset(preset)}
              disabled={atLimit}
              className={`rounded-lg border-2 border-[#111] px-2.5 py-1 text-xs font-bold transition ${
                active
                  ? `${ACCENT_CLASS[accentTone]} shadow-[1px_1px_0_#111] cursor-pointer`
                  : atLimit
                    ? 'bg-white/60 text-[#888] border-[#111]/30 cursor-not-allowed'
                    : 'bg-white hover:bg-[#FFFDF5] cursor-pointer'
              }`}
            >
              {active ? `✓ ${preset}` : `+ ${preset}`}
            </button>
          );
        })}
      </div>
    </div>
  );
}
