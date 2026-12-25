import { BookImage, Download, Loader2, Sparkles } from 'lucide-react';
import { useRef, useState } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { ArcadeModal } from '../../components/ui/ArcadeModal';
import { useApp } from '../../context/AppContext';
import { topicApi } from '../../services/api/topicApi';
import type { UserProgress, ZinePage } from '../../types';
import { exportZinePng } from '../../utils/exportZinePng';
import { ZinePageView } from '../studio/zine/ZinePageView';

interface StudyZineBookProps {
  progress: UserProgress[];
  canonicalProgress: UserProgress[];
}

/**
 * Right-rail collectible Study Zine flipbook.
 * Lists every topic whose comic page the learner collected (`zineCollected === true`),
 * and lazily opens the 4-panel Zine inside a modal with one-click PNG export.
 */
export function StudyZineBook({ progress, canonicalProgress }: StudyZineBookProps) {
  const { user, showToast } = useApp();
  const [openTopic, setOpenTopic] = useState<{ title: string; canonicalTitle: string } | null>(
    null
  );
  const [activeZine, setActiveZine] = useState<ZinePage | null>(null);
  const [loading, setLoading] = useState(false);
  const cacheRef = useRef<Map<string, ZinePage>>(new Map());

  const canonicalMap = new Map(canonicalProgress.map((p) => [p.id, p.topicTitle]));
  const collected = progress.filter((p) => p.zineCollected);

  const handleOpenIssue = async (item: UserProgress) => {
    if (!user) return;
    const canonicalTitle = canonicalMap.get(item.id) || item.topicTitle;
    setOpenTopic({ title: item.topicTitle, canonicalTitle });

    const cached = cacheRef.current.get(item.topicSlug);
    if (cached) {
      setActiveZine(cached);
      return;
    }

    setActiveZine(null);
    setLoading(true);
    try {
      const { zine } = await topicApi.getZine({
        userId: user.id,
        topicTitle: canonicalTitle,
        style: 'practical',
      });
      cacheRef.current.set(item.topicSlug, zine);
      setActiveZine(zine);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load zine page', 'error');
      setOpenTopic(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ArcadeCard tone="white">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <ArcadeBadge tone="coral">Study Zine</ArcadeBadge>
            <h2 className="mt-1.5 font-display text-xl font-extrabold">Comic Flipbook</h2>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#111] bg-[#FFE1D9] font-mono text-sm font-extrabold shadow-[2px_2px_0_#111]">
            {collected.length}
          </div>
        </div>

        {collected.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-[#111]/40 bg-[#FFFDF5] p-5 text-center">
            <BookImage className="mx-auto h-7 w-7 text-[#6D28D9] mb-2" />
            <p className="font-display font-bold text-sm">Mint your first comic issue!</p>
            <p className="text-xs text-[#555] mt-1">
              Pass a Mastery Quiz to mint and collect a 4-panel Study Zine page here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            {collected.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleOpenIssue(item)}
                className="zine-halftone flex items-center justify-between gap-3 rounded-xl border-2 border-[#111] bg-[#FFE866]/55 p-3 text-left cursor-pointer transition hover:bg-[#FFE866] shadow-[2px_2px_0_#111]"
              >
                <div className="min-w-0">
                  <div className="font-mono text-[10px] font-extrabold uppercase text-[#555]">
                    Issue #0{idx + 1}
                  </div>
                  <div className="font-display text-sm font-extrabold truncate">
                    {item.topicTitle}
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 rounded-lg border-2 border-[#111] bg-white px-2 py-1 font-mono text-[10px] font-extrabold">
                  <Sparkles className="h-3 w-3 text-[#FF6B4A]" />
                  Read
                </span>
              </button>
            ))}
          </div>
        )}
      </ArcadeCard>

      <ArcadeModal
        open={Boolean(openTopic)}
        onClose={() => setOpenTopic(null)}
        title={openTopic ? `Study Zine · ${openTopic.title}` : 'Study Zine'}
        maxWidthClass="sm:max-w-2xl"
      >
        {loading || !activeZine ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#FF6B4A]" />
            <p className="font-display font-bold text-sm">Opening your comic issue...</p>
          </div>
        ) : (
          <div className="space-y-4">
            <ZinePageView topicTitle={openTopic?.title || ''} zine={activeZine} />
            <ArcadeButton
              type="button"
              variant="coral"
              fullWidth
              onClick={() => {
                exportZinePng(openTopic?.canonicalTitle || 'study-zine', activeZine);
                showToast('Zine PNG downloaded!', 'success');
              }}
            >
              <Download className="h-4 w-4" />
              Download Comic Page (PNG)
            </ArcadeButton>
          </div>
        )}
      </ArcadeModal>
    </>
  );
}
