import { Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeModal } from '../../components/ui/ArcadeModal';
import { LanguagePicker } from '../../components/ui/LanguagePicker';
import { FIELD_PRESETS, GOAL_PRESETS, SKILL_LEVELS } from '../../config/constants';
import { useApp } from '../../context/AppContext';
import { authApi } from '../../services/api/authApi';
import type { SkillLevel, SupportedLang } from '../../types';

interface PreferencesModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * BrainArcade Learning Preferences modal accessible anytime from the Navbar.
 * Allows editing Field of Study, Skill Level, Goal, and Comfort Language without logging out.
 */
export function PreferencesModal({ open, onClose }: PreferencesModalProps) {
  const { user, setSessionUser, refreshDashboard, showToast } = useApp();

  const [fieldOfStudy, setFieldOfStudy] = useState(user?.fieldOfStudy || FIELD_PRESETS[0]);
  const [level, setLevel] = useState<SkillLevel>(user?.level || 'intermediate');
  const [goal, setGoal] = useState(user?.goal || GOAL_PRESETS[0]);
  const [preferredLang, setPreferredLang] = useState<SupportedLang>(user?.preferredLang || 'en-IN');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && user) {
      setFieldOfStudy(user.fieldOfStudy);
      setLevel(user.level);
      setGoal(user.goal);
      setPreferredLang(user.preferredLang);
    }
  }, [open, user]);

  if (!user) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const { user: updated } = await authApi.updateProfile(user.id, {
        fieldOfStudy: fieldOfStudy.trim() || FIELD_PRESETS[0],
        level,
        goal: goal.trim() || GOAL_PRESETS[0],
        preferredLang,
      });
      setSessionUser(updated);
      await refreshDashboard(updated.id);
      showToast('Learning preferences updated!', 'success');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update preferences', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ArcadeModal open={open} onClose={onClose} title="Learning Preferences">
      <form onSubmit={handleSave} className="space-y-4">
        <p className="text-xs text-[#444]">
          Signed in as <strong>{user.name}</strong> ({user.email}). Changes take effect immediately
          across your Daily Spark, Deep Dives, and Tutor.
        </p>

        {/* Field of Study */}
        <div>
          <label className="block font-display text-sm font-bold mb-1.5" htmlFor="pref-field">
            Field of Study or Curiosity
          </label>
          <input
            id="pref-field"
            type="text"
            required
            value={fieldOfStudy}
            onChange={(e) => setFieldOfStudy(e.target.value)}
            className="arcade-input w-full px-3.5 py-2.5 text-sm"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {FIELD_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setFieldOfStudy(preset)}
                className={`rounded-lg border-2 border-[#111] px-2.5 py-1 text-xs font-bold cursor-pointer transition ${
                  fieldOfStudy === preset ? 'bg-[#FFE866]' : 'bg-white hover:bg-[#FFE866]/45'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Skill Level */}
        <div>
          <span className="block font-display text-sm font-bold mb-1.5">Skill Level</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SKILL_LEVELS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setLevel(item.value)}
                className={`rounded-xl border-2 border-[#111] p-2.5 text-left cursor-pointer transition ${
                  level === item.value
                    ? 'bg-[#A7F3D0] shadow-[2px_2px_0_#111]'
                    : 'bg-white hover:bg-[#FFFDF5]'
                }`}
              >
                <div className="font-display text-sm font-bold">{item.label}</div>
                <div className="text-[11px] text-[#444] leading-tight mt-0.5">{item.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Primary Goal */}
        <div>
          <span className="block font-display text-sm font-bold mb-1.5">Main Goal</span>
          <div className="flex flex-wrap gap-1.5">
            {GOAL_PRESETS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGoal(g)}
                className={`rounded-lg border-2 border-[#111] px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                  goal === g ? 'bg-[#DDD6FE]' : 'bg-white hover:bg-[#DDD6FE]/40'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Comfort Language */}
        <div>
          <span className="block font-display text-sm font-bold mb-1.5">Comfort Language</span>
          <LanguagePicker
            value={preferredLang}
            onChange={setPreferredLang}
            fullWidth
            align="left"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
          <ArcadeButton type="button" variant="white" onClick={onClose}>
            Cancel
          </ArcadeButton>
          <ArcadeButton type="submit" variant="coral" fullWidth disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </ArcadeButton>
        </div>
      </form>
    </ArcadeModal>
  );
}
