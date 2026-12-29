import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, Loader2, MessageCircleQuestion, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { ArcadeDropdown, type DropdownItem } from '../../components/ui/ArcadeDropdown';
import { LANGUAGES, TUTOR_MODELS } from '../../config/constants';
import { getUi } from '../../config/i18n';
import { sarvamApi } from '../../services/api/sarvamApi';
import { topicApi } from '../../services/api/topicApi';
import type { SkillLevel, SupportedLang, TutorMessage, TutorModelId } from '../../types';

interface TutorDrawerProps {
  open: boolean;
  topicTitle: string;
  displayTopicTitle?: string;
  level: SkillLevel;
  language: SupportedLang;
  prefillQuestion?: string;
  onClose: () => void;
}

const MODEL_DROPDOWN_ITEMS: DropdownItem<TutorModelId>[] = TUTOR_MODELS.map((m) => ({
  value: m.id,
  label: m.label,
  shortLabel: m.shortLabel,
  badge: m.badge,
  description: m.description,
}));

/**
 * Accuracy-first Inline "Wait, why?" Micro-Tutor with:
 * - Custom BrainArcade Model Switcher (6 live-verified Sarvam v2 chat models)
 * - Automatic live thread translation whenever Comfort Language switches mid-chat
 *   (e.g. বাংলা → हिन्दी translates existing messages, follow-up prompts, and chips!)
 * - Localized starter prompts & UI strings across all 12 comfort languages (10 Indian languages + English & Hinglish)
 * - Full-height bottom sheet on mobile phones, right-hand drawer on tablet/desktop.
 */
export function TutorDrawer({
  open,
  topicTitle,
  displayTopicTitle,
  level,
  language,
  prefillQuestion,
  onClose,
}: TutorDrawerProps) {
  const ui = getUi(language);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  const [translatingChat, setTranslatingChat] = useState(false);
  const [modelId, setModelId] = useState<TutorModelId>('sarvam-105b');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const messagesLangRef = useRef<SupportedLang>(language);
  const messagesRef = useRef<TutorMessage[]>([]);
  messagesRef.current = messages;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Reset thread when switching topics
  useEffect(() => {
    setMessages([]);
    messagesLangRef.current = language;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicTitle]);

  // Translate existing chat history & option chips automatically when Comfort Language changes!
  useEffect(() => {
    const prevLang = messagesLangRef.current;
    if (prevLang === language) return;

    const currentMessages = messagesRef.current;
    if (currentMessages.length === 0) {
      messagesLangRef.current = language;
      return;
    }

    let cancelled = false;
    setTranslatingChat(true);

    const payload: string[] = [];
    currentMessages.forEach((m) => {
      payload.push(m.content);
      if (m.followUpQuestion) payload.push(m.followUpQuestion);
      if (m.options?.length) {
        m.options.forEach((o) => payload.push(o));
      }
    });

    sarvamApi
      .translate(payload, language, { sourceLang: prevLang, purpose: 'reading' })
      .then(({ translatedTexts }) => {
        if (cancelled) return;
        let cursor = 0;
        const translatedMessages: TutorMessage[] = currentMessages.map((m) => {
          const content = translatedTexts[cursor++] || m.content;
          const followUpQuestion = m.followUpQuestion
            ? translatedTexts[cursor++] || m.followUpQuestion
            : undefined;
          const options = m.options?.length
            ? m.options.map((o) => translatedTexts[cursor++] || o)
            : undefined;
          return { ...m, content, followUpQuestion, options };
        });
        messagesLangRef.current = language;
        setMessages(translatedMessages);
      })
      .catch(() => {
        if (!cancelled) {
          messagesLangRef.current = language;
        }
      })
      .finally(() => {
        if (!cancelled) setTranslatingChat(false);
      });

    return () => {
      cancelled = true;
    };
  }, [language]);

  useEffect(() => {
    if (open && prefillQuestion) {
      setInput(prefillQuestion);
    }
  }, [open, prefillQuestion]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending || translatingChat) return;

    messagesLangRef.current = language;
    const nextHistory: TutorMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setSendError(false);
    setSending(true);

    try {
      const result = await topicApi.chatWithTutor({
        topicTitle,
        level,
        language,
        history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        question: trimmed,
        modelId,
      });

      setMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content: result.reply,
          followUpQuestion: result.followUpQuestion,
          options: result.options,
          modelUsed: result.modelUsed,
        },
      ]);
    } catch {
      // Roll back the optimistic message and restore the question so it can be resent.
      setMessages(messages);
      setInput(trimmed);
      setSendError(true);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const langLabel = LANGUAGES.find((l) => l.code === language)?.shortLabel ?? 'EN';
  const getModelShortLabel = (id?: TutorModelId) =>
    TUTOR_MODELS.find((m) => m.id === id)?.shortLabel ?? 'Sarvam 105B';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/50 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.aside
            role="dialog"
            aria-label="AI tutor"
            initial={{ y: '100%', opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.7 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[90dvh] sm:h-full w-full sm:max-w-md flex-col rounded-t-2xl sm:rounded-none border-t-[3px] sm:border-t-0 sm:border-l-[3px] border-[#111] bg-[#FFFDF5]"
          >
            {/* Header + Model Switcher */}
            <div className="border-b-[2.5px] border-[#111] bg-[#DDD6FE] px-4 py-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MessageCircleQuestion className="h-5 w-5 shrink-0" />
                  <h3 className="font-display text-lg font-extrabold truncate">
                    {ui.tutorTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Tutor"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#111] bg-white cursor-pointer hover:bg-[#FFE866]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Model Picker + Active Comfort Language */}
              <div className="flex items-center justify-between gap-2">
                <ArcadeDropdown
                  value={modelId}
                  items={MODEL_DROPDOWN_ITEMS}
                  onChange={setModelId}
                  ariaLabel="Choose Sarvam AI Tutor Model"
                  icon={<Cpu className="h-3.5 w-3.5 shrink-0 text-[#6D28D9]" />}
                  triggerTone="white"
                  compact
                  align="left"
                  menuWidthClass="w-72"
                />
                <ArcadeBadge tone="yellow" className="text-[10px] py-1 shrink-0">
                  {langLabel}
                </ArcadeBadge>
              </div>
            </div>

            {/* Chat Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {translatingChat && (
                <div className="flex items-center gap-2 rounded-xl border-2 border-[#111] bg-[#DDD6FE] px-3 py-2 font-mono text-xs font-bold shadow-[2px_2px_0_#111]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                  <span>{ui.translatingChat}</span>
                </div>
              )}

              {messages.length === 0 && (
                <div className="rounded-xl border-2 border-dashed border-[#111]/40 bg-white p-4 space-y-3">
                  <p className="text-sm font-medium text-[#222]">
                    {ui.tutorEmptyPrompt(displayTopicTitle || topicTitle)}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ui.tutorStarters.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuestion(q)}
                        className="rounded-xl border-2 border-[#111] bg-[#FFE866] px-3 py-2 text-xs font-bold text-left cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#A7F3D0] transition"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => {
                const isLatestAssistant =
                  msg.role === 'assistant' && i === messages.length - 1;

                return (
                  <div key={i} className="space-y-2">
                    <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[88%] rounded-2xl border-2 border-[#111] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap shadow-[2px_2px_0_#111] ${
                          msg.role === 'user' ? 'bg-[#FFE866]' : 'bg-white'
                        }`}
                      >
                        {msg.role === 'assistant' && msg.modelUsed && (
                          <div className="mb-1.5 flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-[#6D28D9]">
                            <Sparkles className="h-3 w-3" />
                            {getModelShortLabel(msg.modelUsed)}
                          </div>
                        )}
                        <div>{msg.content}</div>
                        {msg.followUpQuestion && (
                          <div className="mt-2 border-t border-[#111]/15 pt-2 font-display text-xs font-bold text-[#333]">
                            {msg.followUpQuestion}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Clickable Follow-Up Option Chips (choose one OR write your own!) */}
                    {msg.role === 'assistant' &&
                      msg.options &&
                      msg.options.length > 0 &&
                      isLatestAssistant &&
                      !sending &&
                      !translatingChat && (
                        <div className="pl-1 space-y-1.5">
                          <div className="font-mono text-[10px] font-bold uppercase text-[#555]">
                            {ui.pickNextStep}
                          </div>
                          <div className="flex flex-col gap-1.5">
                            {msg.options.map((opt, optIdx) => (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => void sendQuestion(opt)}
                                className="w-full rounded-xl border-2 border-[#111] bg-[#FFFDF5] px-3 py-2 text-left text-xs font-bold cursor-pointer shadow-[2px_2px_0_#111] hover:bg-[#FFE866] transition"
                              >
                                → {opt}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#111] bg-white px-3.5 py-2 text-xs font-mono font-bold shadow-[2px_2px_0_#111]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {getModelShortLabel(modelId)} {ui.tutorThinking}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {sendError && (
              <p role="alert" className="border-t-2 border-[#111] bg-[#FFE1D9] px-4 py-2 text-xs font-bold">
                The tutor hit a snag — your question is still below, tap send to try again.
              </p>
            )}

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t-[2.5px] border-[#111] bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={ui.typeOwnQuestion}
                className="arcade-input flex-1 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={sending || translatingChat || !input.trim()}
                aria-label="Send question"
                className="arcade-btn flex h-11 w-11 shrink-0 items-center justify-center bg-[#FF6B4A] cursor-pointer disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
