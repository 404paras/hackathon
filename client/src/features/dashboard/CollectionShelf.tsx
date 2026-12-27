import { Award, BookMarked, Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeCard } from '../../components/ui/ArcadeCard';
import { ArcadeModal } from '../../components/ui/ArcadeModal';
import { useApp } from '../../context/AppContext';
import { topicApi } from '../../services/api/topicApi';
import type { UserProgress, ZinePage } from '../../types';
import { exportZinePng } from '../../utils/exportZinePng';
import { ZinePageView } from '../studio/zine/ZinePageView';

const SEAL_BG = ['bg-[#A7F3D0]', 'bg-[#FFE866]', 'bg-[#DDD6FE]', 'bg-[#FFE1D9]'];

interface CollectionShelfProps {
  progress: UserProgress[];
  canonicalProgress: UserProgress[];
  onSelectTopic: (canonicalTitle: string) => void;
}

/**
 * Unified right-rail Collection Card combining the learner's Mastery Stamp Seals
 * and collected Study Zine comic pages into one calm, tabbed workspace.
 */
export function CollectionShelf({
  progress,
  canonicalProgress,
  onSelectTopic,
}: CollectionShelfProps) {
  const { user, showToast } = useApp();
  const [tab, setTab] = useState<'stamps' | 'zines'>('stamps');

  const [openTopic, setOpenTopic] = useState<{ title: string; canonicalTitle: string } | null>(
    null
  );
  const [zine, setZine] = useState<ZinePage | null>(null);
  const [loadingZine, setLoadingZine] = useState(false);

  const canonicalById = new Map(canonicalProgress.map((p) => [p.id, p]));
  const mastered = progress.filter((p) => p.status === 'mastered');
  const collectedZines = progress.filter((p) => p.zineCollected);

  const handleOpenZine = async (item: UserProgress) => {
    if (!user) return;
    const canonicalTitle = canonicalById.get(item.id)?.topicTitle ?? item.topicTitle;
    setOpenTopic({ title: item.topicTitle, canonicalTitle });
    setZine(null);
    setLoadingZine(true);
    try {
      const { zine: fetched } = await topicApi.getZine({
        userId: user.id,
        topicTitle: canonicalTitle,
        style: 'practical',
      });
      setZine(fetched);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load comic page', 'error');
      setOpenTopic(null);
    } finally {
      setLoadingZine(false);
    }
  };

  return (
    <>
      <ArcadeCard tone="white" className="space-y-4">
        {/* Clean 2-Tab Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#111] bg-[#FFFDF5] p-1">
          <button
            type="button"
            onClick={() => setTab('stamps')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 font-mono text-xs font-extrabold cursor-pointer transition ${
              tab === 'stamps'
                ? 'border border-[#111] bg-[#A7F3D0] shadow-[1px_1px_0_#111]'
                : 'hover:bg-white'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            Stamps ({mastered.length})
          </button>

          <button
            type="button"
            onClick={() => setTab('zines')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 font-mono text-xs font-extrabold cursor-pointer transition ${
              tab === 'zines'
                ? 'border border-[#111] bg-[#FFE866] shadow-[1px_1px_0_#111]'
                : 'hover:bg-white'
            }`}
          >
            <BookMarked className="h-3.5 w-3.5" />
            Zines ({collectedZines.length})
          </button>
        </div>

        {/* Tab 1: Tactile Circular Rubber Mastery Seals */}
        {tab === 'stamps' ? (
          mastered.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-[#111]/35 bg-[#FFFDF5] p-5 text-center">
              <p className="font-display text-sm font-bold">No mastery seals yet</p>
              <p className="mt-1 text-xs text-[#555]">
                Complete your first module quiz to earn your ★ MASTERED ★ seal!
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5 py-1">
              {mastered.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  title={`${item.topicTitle} · +${item.xpEarned} XP`}
                  aria-label={item.topicTitle}
                  onClick={() => onSelectTopic(canonicalById.get(item.id)?.topicTitle ?? item.topicTitle)}
                  className={`flex h-16 w-16 items-center justify-center rounded-full border-[2.5px] border-dashed border-[#111] p-1.5 text-center font-display text-[10px] font-extrabold leading-tight cursor-pointer transition hover:scale-105 ${SEAL_BG[idx % SEAL_BG.length]}`}
                >
                  <span className="line-clamp-3">{item.topicTitle}</span>
                </button>
              ))}
            </div>
          )
        ) : /* Tab 2: Study Zine Flipbook */
        collectedZines.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-[#111]/35 bg-[#FFFDF5] p-5 text-center">
            <p className="font-display text-sm font-bold">Your Study Zine is empty</p>
            <p className="mt-1 text-xs text-[#555]">
              Master a topic and click <strong>Mint Comic Page</strong> to collect 4-panel issues!
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {collectedZines.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleOpenZine(item)}
                className="w-full flex items-center justify-between gap-2 rounded-xl border-2 border-[#111] bg-[#FFFDF5] px-3 py-2.5 text-left cursor-pointer shadow-[2px_2px_0_#111] transition hover:bg-[#FFE866]"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] font-extrabold uppercase text-[#6D28D9]">
                    Issue #0{idx + 1}
                  </span>
                  <div className="font-display text-sm font-extrabold truncate">
                    {item.topicTitle}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] font-extrabold">Read →</span>
              </button>
            ))}
          </div>
        )}
      </ArcadeCard>

      {/* Study Zine Issue Modal */}
      <ArcadeModal
        open={openTopic !== null}
        onClose={() => {
          setOpenTopic(null);
          setZine(null);
        }}
        title={openTopic ? `Study Zine · ${openTopic.title}` : 'Study Zine'}
        maxWidthClass="sm:max-w-2xl"
        footer={
          zine && openTopic ? (
            <ArcadeButton
              type="button"
              variant="coral"
              fullWidth
              onClick={() => {
                exportZinePng(openTopic.canonicalTitle, zine);
                showToast('Study Zine PNG downloaded!', 'success');
              }}
            >
              <Download className="h-4 w-4" />
              Download Comic Page PNG
            </ArcadeButton>
          ) : undefined
        }
      >
        {loadingZine || !zine || !openTopic ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B4A]" />
            <p className="font-display text-base font-extrabold">Opening your comic issue...</p>
          </div>
        ) : (
          <ZinePageView topicTitle={openTopic.title} zine={zine} />
        )}
      </ArcadeModal>
    </>
  );
}
