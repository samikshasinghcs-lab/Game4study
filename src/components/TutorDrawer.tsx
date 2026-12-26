import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Send, X } from 'lucide-react';
import type { PublicQuestion, TutorMode } from '../types/sat.ts';
import { ShikoAvatar } from './ShikoCompanion.tsx';
import { MathText } from './MathText.tsx';

interface TutorMessage {
  id: string;
  role: 'student' | 'tutor';
  mode: TutorMode;
  text: string;
  isError?: boolean;
  streaming?: boolean;
}

interface TutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTopic?: string;
  activeSkillName?: string;
  activeQuestion?: PublicQuestion | null;
  studentAttempt?: string;
  masteryScore?: number;
  prerequisites?: string[];
  onHintUsed?: (level: number) => void;
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
}

const TUTOR_MODES: Array<{ id: TutorMode; label: string; desc: string; activeCls: string }> = [
  { id: 'teacher', label: 'Teacher', desc: 'Clear, concise explanations that match the question', activeCls: 'bg-[#6344C6] text-white' },
  { id: 'hint', label: 'Hint', desc: 'Quick nudge without giving the answer away', activeCls: 'bg-[#2563EB] text-white' },
  { id: 'detective', label: 'Detective', desc: 'Spot the exact reasoning or grammar slip', activeCls: 'bg-[#B4690E] text-white' },
  { id: 'challenge', label: 'Challenge', desc: 'Generate a fresh original draft problem', activeCls: 'bg-[#15805D] text-white' },
];

const STARTER_QUESTIONS = [
  'Why is 1/2 + 1/3 not 2/5?',
  'Solve (x+6)/2 = 5.',
  'What is the difference between mean and median?',
  'Why is this grammar choice correct?',
];

export function TutorDrawer({
  isOpen,
  onClose,
  activeTopic,
  activeSkillName,
  activeQuestion,
  studentAttempt,
  masteryScore,
  prerequisites,
  onHintUsed,
  initialPrompt,
  onConsumeInitialPrompt,
}: TutorDrawerProps) {
  const [mode, setMode] = useState<TutorMode>('teacher');
  const [hintLevel, setHintLevel] = useState(1);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [awaitingFirstToken, setAwaitingFirstToken] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<TutorMessage[]>([]);

  useEffect(() => {
    messagesRef.current = messages;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, awaitingFirstToken]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = useCallback(
    async (textToSend?: string, overrideMode?: TutorMode) => {
      const selectedMode = overrideMode ?? mode;
      const messageText = (textToSend ?? input).trim();
      if (!messageText || loading) return;

      if (overrideMode) {
        setMode(overrideMode);
      }

      const historyPayload = messagesRef.current
        .filter((m) => !m.isError && m.text.trim().length > 0)
        .slice(-2)
        .map((m) => ({ role: m.role, text: m.text }));

      const studentMsgId = `s-${Date.now()}`;
      const tutorMsgId = `t-${Date.now() + 1}`;

      setInput('');
      setMessages((prev) => [
        ...prev,
        { id: studentMsgId, role: 'student', mode: selectedMode, text: messageText },
      ]);
      setLoading(true);
      setAwaitingFirstToken(true);

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const requestBody = {
        mode: selectedMode,
        topic: activeTopic,
        skillName: activeSkillName,
        questionText: activeQuestion?.questionText,
        passage: activeQuestion?.passage,
        options: activeQuestion?.options,
        studentAttempt,
        studentMessage: messageText,
        hintLevel,
        masteryScore,
        prerequisites,
        difficulty: activeQuestion?.difficulty ?? 'medium',
        history: historyPayload,
      };

      try {
        if (selectedMode === 'challenge') {
          const resp = await fetch('/api/tutor/challenge', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
            signal: controller.signal,
          });
          const data = await resp.json();
          if (!resp.ok) {
            throw new Error(data.error || 'Tutor request failed.');
          }

          let formattedReply = String(data.reply ?? '');
          try {
            const parsed = JSON.parse(formattedReply);
            formattedReply = [
              `Draft Original Question`,
              parsed.passage ? `\nPassage:\n${parsed.passage}` : '',
              `\n${parsed.questionText}`,
              parsed.options
                ? '\n' + Object.entries(parsed.options).map(([k, v]) => `${k}) ${v}`).join('\n')
                : '',
              `\nProposed Answer: ${parsed.correctAnswer}`,
              Array.isArray(parsed.solutionSteps)
                ? `\nSolution Steps:\n${parsed.solutionSteps.map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')}`
                : '',
              parsed.verificationStep ? `\nCheck: ${parsed.verificationStep}` : '',
            ]
              .filter(Boolean)
              .join('\n');
          } catch {
            // Fall back to displaying formatted text directly
          }

          setMessages((prev) => [
            ...prev,
            { id: tutorMsgId, role: 'tutor', mode: selectedMode, text: formattedReply },
          ]);
          return;
        }

        // Real SSE streaming endpoint for teacher, hint, and detective modes
        const resp = await fetch('/api/tutor/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        if (!resp.ok) {
          const errPayload = await resp.json().catch(() => ({ error: 'Tutor request failed.' }));
          throw new Error(errPayload.error || 'Tutor request failed.');
        }

        if (!resp.body) {
          throw new Error('Streaming is not supported in this browser.');
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let insertedTutorBubble = false;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const rawEvent of events) {
            const line = rawEvent
              .split('\n')
              .find((l) => l.startsWith('data:'));
            if (!line) continue;

            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;

            let event: { type?: string; text?: string; reply?: string; error?: string };
            try {
              event = JSON.parse(jsonStr);
            } catch {
              continue;
            }

            if (event.type === 'delta' && event.text) {
              accumulated += event.text;
              setAwaitingFirstToken(false);
              if (!insertedTutorBubble) {
                insertedTutorBubble = true;
                setMessages((prev) => [
                  ...prev,
                  { id: tutorMsgId, role: 'tutor', mode: selectedMode, text: accumulated, streaming: true },
                ]);
              } else {
                setMessages((prev) =>
                  prev.map((m) => (m.id === tutorMsgId ? { ...m, text: accumulated, streaming: true } : m)),
                );
              }
            } else if (event.type === 'done') {
              const finalReply = event.reply ?? accumulated;
              setAwaitingFirstToken(false);
              if (!insertedTutorBubble) {
                insertedTutorBubble = true;
                setMessages((prev) => [
                  ...prev,
                  { id: tutorMsgId, role: 'tutor', mode: selectedMode, text: finalReply, streaming: false },
                ]);
              } else {
                setMessages((prev) =>
                  prev.map((m) => (m.id === tutorMsgId ? { ...m, text: finalReply, streaming: false } : m)),
                );
              }
            } else if (event.type === 'error') {
              throw new Error(event.error || 'Unable to reach AI tutor right now.');
            }
          }
        }

        if (selectedMode === 'hint' && insertedTutorBubble) {
          onHintUsed?.(hintLevel);
          setHintLevel((lvl) => Math.min(3, lvl + 1));
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        const message = err instanceof Error ? err.message : 'Unable to reach the AI tutor right now.';
        setMessages((prev) => {
          const withoutPartial = prev.filter((m) => m.id !== tutorMsgId);
          return [
            ...withoutPartial,
            {
              id: tutorMsgId,
              role: 'tutor',
              mode: selectedMode,
              isError: true,
              text: message,
            },
          ];
        });
      } finally {
        setAwaitingFirstToken(false);
        setLoading(false);
      }
    },
    [
      activeQuestion,
      activeSkillName,
      activeTopic,
      hintLevel,
      input,
      loading,
      masteryScore,
      mode,
      onHintUsed,
      prerequisites,
      studentAttempt,
    ],
  );

  // Auto-send initialPrompt when opened from Foundations Lab or Dashboard links
  useEffect(() => {
    if (isOpen && initialPrompt && initialPrompt.trim() && !loading) {
      const prompt = initialPrompt.trim();
      onConsumeInitialPrompt?.();
      void sendMessage(prompt, 'teacher');
    }
  }, [isOpen, initialPrompt, loading, onConsumeInitialPrompt, sendMessage]);

  if (!isOpen) return null;

  const activeMeta = TUTOR_MODES.find((m) => m.id === mode)!;

  return (
    <div
      className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[#EDE4D8] bg-[#FFFDF9] shadow-2xl"
      role="dialog"
      aria-label="Personal AI Tutor"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#EDE4D8] bg-[#FAF5FF] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-transparent">
            <ShikoAvatar mood={loading ? 'curious' : 'happy'} pose="sit" size={38} showShadow={false} />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#26234C]">Personal AI Tutor</h3>
            <p className="text-xs text-[#6C6E8A]">
              {activeSkillName ? `${activeSkillName}` : 'Fast, clear step-by-step help'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Tutor"
          className="rounded-xl p-2 text-[#6C6E8A] transition-colors hover:bg-white hover:text-[#26234C]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="border-b border-[#EDE4D8] bg-[#FFFFFF] px-5 py-3">
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#EDE4D8] bg-[#FFF9F2] p-1">
          {TUTOR_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === m.id ? m.activeCls : 'text-[#6C6E8A] hover:text-[#26234C]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-[#6C6E8A]">{activeMeta.desc}</p>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 sm:px-5 py-4 bg-[#FFFDF9]">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#4B4E6D]">Quick questions to start:</p>
            <div className="space-y-2">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q, 'teacher')}
                  className="block w-full rounded-xl border border-[#EDE4D8] bg-[#FFFFFF] px-3.5 py-2.5 text-left text-xs font-medium text-[#26234C] transition-colors hover:border-[#C2B1FA] hover:bg-[#FAF5FF]"
                >
                  {q}
                </button>
              ))}
            </div>
            {activeQuestion && (
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => sendMessage('Give me a gentle hint for this problem without revealing the answer.', 'hint')}
                  className="rounded-xl border border-[#9FC8FA] bg-[#E8F4FF] px-3 py-2 text-xs font-semibold text-[#1A3A78] hover:bg-[#D0E8FF]"
                >
                  Request Hint {hintLevel}/3
                </button>
                {studentAttempt && (
                  <button
                    type="button"
                    onClick={() =>
                      sendMessage(`I answered "${studentAttempt}". Identify where my reasoning went wrong.`, 'detective')
                    }
                    className="rounded-xl border border-[#F3D27A] bg-[#FFF7D6] px-3 py-2 text-xs font-semibold text-[#5C3806] hover:bg-[#FCECAE]"
                  >
                    Diagnose My Attempt
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
              msg.role === 'student'
                ? 'ml-8 border border-[#D7C8FA] bg-[#F0EBFF] text-[#26234C] break-words'
                : msg.isError
                ? 'border border-[#F5B096] bg-[#FFECE4] text-[#9A3412] break-words'
                : 'mr-2 sm:mr-4 border border-[#EDE4D8] bg-[#FFFFFF] text-[#26234C] shadow-sm'
            }`}
          >
            <div className="mb-1.5 text-[11px] font-bold text-[#6C6E8A]">
              {msg.role === 'student' ? 'You' : `Tutor · ${msg.mode.charAt(0).toUpperCase() + msg.mode.slice(1)}`}
            </div>
            {msg.role === 'student' || msg.isError ? (
              <div className="whitespace-pre-wrap break-words">{msg.text}</div>
            ) : (
              <MathText text={msg.text} />
            )}
          </div>
        ))}

        {awaitingFirstToken && (
          <div className="flex items-center gap-2 text-xs font-medium text-[#6C6E8A]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#6344C6]" />
            <span>Thinking...</span>
          </div>
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="border-t border-[#EDE4D8] bg-[#FFFFFF] p-4"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'challenge'
                ? 'Describe skill & difficulty for a draft problem...'
                : 'Ask a quick math or English question...'
            }
            aria-label="Ask the AI tutor"
            className="flex-1 rounded-xl border border-[#DFD5C8] bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#26234C] placeholder:text-[#8E89A3] focus:border-[#6344C6] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message to tutor"
            className="rounded-xl bg-[#6344C6] p-2.5 text-white transition-colors hover:bg-[#5235B0] disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
