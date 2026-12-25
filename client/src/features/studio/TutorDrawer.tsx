import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, MessageCircleQuestion, Send, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArcadeBadge } from '../../components/ui/ArcadeBadge';
import { LANGUAGES } from '../../config/constants';
import { topicApi } from '../../services/api/topicApi';
import type { SkillLevel, SupportedLang, TutorMessage } from '../../types';

interface TutorDrawerProps {
  open: boolean;
  topicTitle: string;
  level: SkillLevel;
  language: SupportedLang;
  prefillQuestion?: string;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Give me a simpler everyday analogy',
  'What is the #1 interview trap here?',
  'Explain this in crisp Hinglish!',
];

/**
 * Inline "Wait, why?" Micro-Tutor powered by sarvam-105b-conversations.
 * Renders as a full-width bottom sheet on mobile phones and a right-hand drawer on tablet/desktop.
 */
export function TutorDrawer({
  open,
  topicTitle,
  level,
  language,
  prefillQuestion,
  onClose,
}: TutorDrawerProps) {
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([]);
  }, [topicTitle]);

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
    if (!trimmed || sending) return;

    const nextHistory: TutorMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const { reply } = await topicApi.chatWithTutor({
        topicTitle,
        level,
        language,
        history: messages.slice(-6),
        question: trimmed,
      });
      setMessages([...nextHistory, { role: 'assistant', content: reply }]);
    } catch {
      setMessages([
        ...nextHistory,
        {
          role: 'assistant',
          content: 'Oops — the tutor hit a brief snag. Try asking that again!',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const langLabel = LANGUAGES.find((l) => l.code === language)?.shortLabel ?? 'EN';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/50 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.aside
            initial={{ y: '100%', opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.7 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[88dvh] sm:h-full w-full sm:max-w-md flex-col rounded-t-2xl sm:rounded-none border-t-[3px] sm:border-t-0 sm:border-l-[3px] border-[#111] bg-[#FFFDF5]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b-[2.5px] border-[#111] bg-[#DDD6FE] px-4 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <MessageCircleQuestion className="h-5 w-5 shrink-0" />
                  <h3 className="font-display text-lg font-extrabold truncate">
                    “Wait, why?” Tutor
                  </h3>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <ArcadeBadge tone="white" className="text-[10px] py-0.5">
                    sarvam-105b · {langLabel}
                  </ArcadeBadge>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Tutor"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#111] bg-white cursor-pointer hover:bg-[#FFE866]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Chat Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="rounded-xl border-2 border-dashed border-[#111]/40 bg-white p-4 space-y-3">
                  <p className="text-sm font-medium text-[#222]">
                    Ask me anything about <strong>{topicTitle}</strong> — I’ll reply in crisp{' '}
                    <strong>{langLabel}</strong> with zero fluff.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendQuestion(q)}
                        className="rounded-lg border-2 border-[#111] bg-[#FFE866] px-2.5 py-1.5 text-xs font-bold cursor-pointer hover:bg-[#A7F3D0]"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl border-2 border-[#111] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap shadow-[2px_2px_0_#111] ${
                      msg.role === 'user' ? 'bg-[#FFE866]' : 'bg-white'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#111] bg-white px-3.5 py-2 text-xs font-mono font-bold">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Tutor is thinking...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t-[2.5px] border-[#111] bg-white p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a doubt..."
                className="arcade-input flex-1 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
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
