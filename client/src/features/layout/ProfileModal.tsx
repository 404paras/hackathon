import {
  Award,
  Check,
  Download,
  Flame,
  Image,
  Share2,
  SlidersHorizontal,
  Target,
  User as UserIcon,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeModal } from '../../components/ui/ArcadeModal';
import { StampSeal } from '../../components/ui/StampSeal';
import { LANGUAGES } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { useApp } from '../../context/AppContext';
import {
  computeLearnerRank,
  downloadProfileCardPng,
  renderProfileCardDataUrl,
  shareProfileCard,
  type ProfileCardData,
  type ProfileCardFormat,
  type ProfileCardTheme,
} from '../../utils/profileCardCanvas';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onOpenPreferences: () => void;
}

const THEME_OPTIONS: Array<{ id: ProfileCardTheme; label: string; swatch: string }> = [
  { id: 'midnight', label: 'Midnight', swatch: 'bg-[#121215] border-[#FFE866]' },
  { id: 'zine', label: 'Zine Paper', swatch: 'bg-[#FFFDF5] border-[#111]' },
  { id: 'mint', label: 'Mint Studio', swatch: 'bg-[#A7F3D0] border-[#111]' },
];

/**
 * Clean 2-tab BrainArcade Learner Profile modal:
 * - Tab 1 ("Overview & Seals"): Identity, Rank + XP Bar, 4 crisp stats, circular Mastery Seals
 * - Tab 2 ("Share Card Studio"): 3-theme x 2-format collectible PNG Player Pass studio
 */
export function ProfileModal({ open, onClose, onOpenPreferences }: ProfileModalProps) {
  const { user, dashboard, showToast } = useApp();
  const [tab, setTab] = useState<'overview' | 'share'>('overview');
  const [cardTheme, setCardTheme] = useState<ProfileCardTheme>('midnight');
  const [cardFormat, setCardFormat] = useState<ProfileCardFormat>('landscape');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const activeLang = user?.preferredLang ?? 'en-IN';
  const ui = getUi(activeLang);
  const langLabel = LANGUAGES.find((l) => l.code === activeLang)?.shortLabel ?? 'EN';

  const masteredItems = useMemo(
    () => (dashboard?.progress ?? []).filter((p) => p.status === 'mastered'),
    [dashboard?.progress]
  );

  const zinesCollected = useMemo(
    () => (dashboard?.progress ?? []).filter((p) => p.zineCollected).length,
    [dashboard?.progress]
  );

  const cardData = useMemo<ProfileCardData | null>(() => {
    if (!user) return null;
    return {
      name: user.name,
      fieldOfStudy: user.fieldOfStudy,
      level: user.level,
      streakCount: dashboard?.stats.streakCount ?? user.streakCount,
      totalXp: dashboard?.stats.totalXp ?? user.totalXp,
      masteredCount: dashboard?.stats.masteredCount ?? masteredItems.length,
      quizAccuracy: dashboard?.stats.quizAccuracy ?? 0,
      stamps: masteredItems.map((m) => m.topicTitle),
      zinesCollected,
      trackTitle: dashboard?.learningPath?.title,
      trackCompleted: dashboard?.learningPath?.completedCount,
      trackTotal: dashboard?.learningPath?.totalCount,
    };
  }, [user, dashboard, masteredItems, zinesCollected]);

  useEffect(() => {
    if (!open || !cardData) return;
    setPreviewUrl(renderProfileCardDataUrl(cardData, cardFormat, cardTheme));
  }, [open, cardData, cardFormat, cardTheme]);

  if (!user || !cardData) return null;

  const rank = computeLearnerRank(cardData.totalXp, cardData.masteredCount);
  const xpPct =
    rank.nextRankTitle === null
      ? 100
      : Math.max(
          8,
          Math.min(
            100,
            Math.round(((cardData.totalXp - rank.minXp) / Math.max(1, rank.nextXp - rank.minXp)) * 100)
          )
        );

  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('') || 'B';

  const handleDownload = () => {
    downloadProfileCardPng(cardData, cardFormat, cardTheme);
    showToast('Player Pass PNG downloaded!', 'success');
  };

  const handleShare = async () => {
    try {
      const outcome = await shareProfileCard(cardData, cardFormat, cardTheme);
      if (outcome === 'shared') {
        showToast('Player Pass shared!', 'success');
      } else {
        setCopied(true);
        showToast('Stats copied — paste anywhere or attach your PNG!', 'success');
        window.setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      showToast('Could not share card. Try downloading the PNG instead.', 'error');
    }
  };

  return (
    <ArcadeModal
      open={open}
      onClose={onClose}
      title={ui.learnerProfile}
      maxWidthClass="sm:max-w-2xl"
      footer={
        tab === 'share' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ArcadeButton type="button" variant="coral" fullWidth onClick={handleDownload}>
              <Download className="h-4 w-4" />
              {ui.downloadCard}
            </ArcadeButton>
            <ArcadeButton
              type="button"
              variant="yellow"
              fullWidth
              onClick={() => void handleShare()}
            >
              {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
              {copied ? 'Copied!' : ui.shareCard}
            </ArcadeButton>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <ArcadeButton
              type="button"
              variant="white"
              onClick={() => {
                onClose();
                onOpenPreferences();
              }}
              className="w-full sm:w-auto"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Open Settings
            </ArcadeButton>
            <ArcadeButton
              type="button"
              variant="ink"
              onClick={() => setTab('share')}
              className="w-full sm:w-auto"
            >
              <Image className="h-4 w-4" />
              Open Share Card Studio →
            </ArcadeButton>
          </div>
        )
      }
    >
      <div className="space-y-5">
        {/* Clean 2-Tab Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#111] bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 font-display text-xs sm:text-sm font-extrabold cursor-pointer transition ${
              tab === 'overview'
                ? 'border-2 border-[#111] bg-[#FFE866] shadow-[2px_2px_0_#111]'
                : 'hover:bg-[#FFFDF5]'
            }`}
          >
            <UserIcon className="h-4 w-4" />
            Overview & Seals
          </button>
          <button
            type="button"
            onClick={() => setTab('share')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 font-display text-xs sm:text-sm font-extrabold cursor-pointer transition ${
              tab === 'share'
                ? 'border-2 border-[#111] bg-[#DDD6FE] shadow-[2px_2px_0_#111]'
                : 'hover:bg-[#FFFDF5]'
            }`}
          >
            <Image className="h-4 w-4" />
            Share Card Studio
          </button>
        </div>

        {tab === 'overview' ? (
          <>
            {/* Identity + Rank XP Bar */}
            <div className="rounded-2xl border-[2.5px] border-[#111] bg-white p-4 shadow-[4px_4px_0_#111] space-y-3.5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-[2.5px] border-[#111] bg-[#FF6B4A] font-display text-xl font-extrabold shadow-[3px_3px_0_#111]">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h4 className="font-display text-xl font-extrabold truncate">{user.name}</h4>
                    <ArcadeBadge tone="yellow">
                      {rank.emoji} {rank.title}
                    </ArcadeBadge>
                  </div>
                  <p className="text-xs text-[#555] truncate">{user.email}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10px] font-bold">
                    {(user.fieldsOfStudy ?? [user.fieldOfStudy]).map((f) => (
                      <span
                        key={f}
                        className="rounded-md border border-[#111] bg-[#FFFDF5] px-1.5 py-0.5"
                      >
                        {f}
                      </span>
                    ))}
                    <span className="rounded-md border border-[#111] bg-[#DDD6FE] px-1.5 py-0.5 uppercase">
                      {user.level}
                    </span>
                    <span className="rounded-md border border-[#111] bg-[#FFE866] px-1.5 py-0.5">
                      {langLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* XP Progress toward Next Rank */}
              <div className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[11px] font-bold text-[#444]">
                  <span>
                    {rank.nextRankTitle
                      ? `Next Rank: ${rank.nextRankTitle}`
                      : 'Max Arcade Rank Unlocked!'}
                  </span>
                  <span>
                    {cardData.totalXp} / {rank.nextXp} XP
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full border-2 border-[#111] bg-[#FFFDF5]">
                  <div className="h-full bg-[#A7F3D0]" style={{ width: `${xpPct}%` }} />
                </div>
              </div>
            </div>

            {/* Clean Single Editorial Stat Strip */}
            <div className="grid grid-cols-4 divide-x-2 divide-[#111] rounded-2xl border-[2.5px] border-[#111] bg-white shadow-[4px_4px_0_#111] text-center">
              <div className="py-3 px-1">
                <div className="flex items-center justify-center gap-1 font-display text-lg sm:text-xl font-extrabold">
                  <Flame className="h-4 w-4 text-[#FF6B4A] fill-[#FF6B4A]" />
                  {cardData.streakCount}d
                </div>
                <div className="font-mono text-[9px] font-bold uppercase text-[#555]">
                  {ui.streak}
                </div>
              </div>
              <div className="py-3 px-1">
                <div className="flex items-center justify-center gap-1 font-display text-lg sm:text-xl font-extrabold">
                  <Zap className="h-4 w-4 fill-[#FFE866]" />
                  {cardData.totalXp}
                </div>
                <div className="font-mono text-[9px] font-bold uppercase text-[#555]">XP</div>
              </div>
              <div className="py-3 px-1">
                <div className="flex items-center justify-center gap-1 font-display text-lg sm:text-xl font-extrabold">
                  <Award className="h-4 w-4 text-[#047857]" />
                  {cardData.masteredCount}
                </div>
                <div className="font-mono text-[9px] font-bold uppercase text-[#555]">Seals</div>
              </div>
              <div className="py-3 px-1">
                <div className="flex items-center justify-center gap-1 font-display text-lg sm:text-xl font-extrabold">
                  <Target className="h-4 w-4 text-[#6D28D9]" />
                  {cardData.quizAccuracy}%
                </div>
                <div className="font-mono text-[9px] font-bold uppercase text-[#555]">
                  {ui.accuracy}
                </div>
              </div>
            </div>

            {/* Tactile Circular Mastery Seals Passport */}
            <div className="rounded-2xl border-[2.5px] border-[#111] bg-white p-4 shadow-[4px_4px_0_#111] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display text-base font-extrabold">Mastery Seals Passport</h4>
                <span className="font-mono text-xs font-extrabold text-[#047857]">
                  ★ {masteredItems.length}
                </span>
              </div>

              {masteredItems.length === 0 ? (
                <p className="rounded-xl border-2 border-dashed border-[#111]/35 bg-[#FFFDF5] p-5 text-center text-xs font-medium text-[#555]">
                  {ui.noStampsYet}
                </p>
              ) : (
                <div className="flex flex-wrap justify-center gap-3.5 py-2">
                  {masteredItems.map((item, idx) => (
                    <StampSeal
                      key={item.id}
                      title={item.topicTitle}
                      xpEarned={item.xpEarned}
                      mcqLabel={
                        item.mcqScore !== null ? `${item.mcqScore}/${item.mcqTotal}` : undefined
                      }
                      voiceScore={item.voiceScore}
                      zineCollected={Boolean(item.zineCollected)}
                      index={idx}
                      size="sm"
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Tab 2: Collectible Share Card Studio */
          <div className="space-y-4">
            {/* Theme + Format Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* 3 Theme Swatches */}
              <div className="flex items-center gap-1.5">
                {THEME_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCardTheme(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#111] px-2.5 py-1.5 font-mono text-[11px] font-extrabold cursor-pointer transition ${
                      cardTheme === t.id
                        ? 'bg-[#FFE866] shadow-[2px_2px_0_#111]'
                        : 'bg-white hover:bg-[#FFFDF5]'
                    }`}
                  >
                    <span className={`h-3.5 w-3.5 rounded-full border-2 ${t.swatch}`} />
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Post vs Story Toggle */}
              <div className="flex items-center gap-1 rounded-xl border-2 border-[#111] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setCardFormat('landscape')}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-extrabold cursor-pointer ${
                    cardFormat === 'landscape'
                      ? 'border border-[#111] bg-[#A7F3D0]'
                      : 'hover:bg-[#FFFDF5]'
                  }`}
                >
                  {ui.formatPost}
                </button>
                <button
                  type="button"
                  onClick={() => setCardFormat('story')}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-extrabold cursor-pointer ${
                    cardFormat === 'story'
                      ? 'border border-[#111] bg-[#A7F3D0]'
                      : 'hover:bg-[#FFFDF5]'
                  }`}
                >
                  {ui.formatStory}
                </button>
              </div>
            </div>

            {/* Crisp Full-Width Live Poster Preview */}
            {previewUrl && (
              <div className="flex justify-center rounded-2xl border-2 border-dashed border-[#111]/35 bg-[#111]/5 p-3">
                <img
                  src={previewUrl}
                  alt={`${user.name} BrainArcade Player Pass`}
                  className={`rounded-xl border-2 border-[#111] shadow-[4px_4px_0_#111] object-contain ${
                    cardFormat === 'story' ? 'max-h-[420px]' : 'w-full'
                  }`}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </ArcadeModal>
  );
}
