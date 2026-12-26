import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Eye,
  EyeOff,
  Flag,
  Grid3X3,
  Info,
  Lock,
  LogOut,
  X,
} from 'lucide-react';
import {
  MATH_MODULE_1_QUESTIONS,
  MATH_MODULE_2A_QUESTIONS,
  MATH_MODULE_2B_QUESTIONS,
  RW_MODULE_1_QUESTIONS,
  RW_MODULE_2A_QUESTIONS,
  RW_MODULE_2B_QUESTIONS,
  getDiagnosticQuestionById,
} from '../data/diagnosticBank/index.ts';
import {
  EXAM_MODULE_SPECS,
  clearExamSession,
  computeRemainingSeconds,
  createInitialExamSession,
  evaluateSafeArithmetic,
  getNextModuleDuration,
  saveExamSession,
  scoreFullDiagnostic,
  selectModule2Route,
} from '../lib/diagnosticEngine.ts';
import { useShiko } from '../context/ShikoContext.tsx';
import type { DailyMockPlan } from '../lib/dailyMockEngine.ts';
import type {
  DiagnosticSessionState,
  DiagnosticSnapshot,
  FullExamStage,
  QuestionItem,
} from '../types/sat.ts';
import { VisualDataTable } from './VisualLabs.tsx';
import { MathFormulaModal } from './MathFormulaModal.tsx';
import { MathText } from './MathText.tsx';
import { ShikoAvatar } from './ShikoCompanion.tsx';

interface FullSatExamProps {
  mode: 'diagnostic' | 'simulator';
  dailyMockPlan?: DailyMockPlan;
  initialSession?: DiagnosticSessionState | null;
  onComplete: (snapshot: DiagnosticSnapshot) => void;
  onExit?: () => void;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Renders an RW passage preserving line breaks and highlighting [Underlined: ...] spans cleanly.
 */
function PassageDisplay({ text }: { text: string }) {
  const paragraphs = text.split('\n');
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-[#26234C] sm:text-base">
      {paragraphs.map((para, pIdx) => {
        if (!para.trim()) return null;
        const parts = para.split(/(\[Underlined:\s*[^\]]+\])/g);
        const isHeading = para === 'Text 1' || para === 'Text 2';
        if (isHeading) {
          return (
            <p key={pIdx} className="pt-1 font-display text-xs font-extrabold uppercase tracking-wider text-[#5235B0]">
              {para}
            </p>
          );
        }
        return (
          <p key={pIdx} className="break-words">
            {parts.map((part, idx) => {
              const match = part.match(/^\[Underlined:\s*([^\]]+)\]$/);
              if (match) {
                return (
                  <span
                    key={idx}
                    className="underline decoration-[#5235B0] decoration-2 underline-offset-4"
                  >
                    {match[1]}
                  </span>
                );
              }
              return <span key={idx}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

const CALC_KEYS = [
  ['(', ')', '^', 'C'],
  ['7', '8', '9', '÷'],
  ['4', '5', '6', '×'],
  ['1', '2', '3', '−'],
  ['0', '.', '√(', '+'],
];

export function FullSatExam({
  mode,
  dailyMockPlan,
  initialSession,
  onComplete,
  onExit,
}: FullSatExamProps) {
  const shiko = useShiko();

  const [session, setSession] = useState<DiagnosticSessionState>(() => {
    if (initialSession && initialSession.version === 1) {
      return initialSession;
    }
    const fresh = createInitialExamSession({
      mode,
      rwModule1QuestionIds:
        mode === 'simulator' && dailyMockPlan
          ? dailyMockPlan.rwModule1Ids
          : RW_MODULE_1_QUESTIONS.map((q) => q.id),
      mathModule1QuestionIds:
        mode === 'simulator' && dailyMockPlan
          ? dailyMockPlan.mathModule1Ids
          : MATH_MODULE_1_QUESTIONS.map((q) => q.id),
    });
    saveExamSession(fresh);
    return fresh;
  });

  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (
      session.stage === 'rw_transition' ||
      session.stage === 'math_transition'
    ) {
      return 0;
    }
    return computeRemainingSeconds(session.moduleEndsAtMs);
  });
  const [hideTimer, setHideTimer] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [showReviewScreen, setShowReviewScreen] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [showFormula, setShowFormula] = useState(false);
  const [showDirections, setShowDirections] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [eliminatedByQ, setEliminatedByQ] = useState<Record<string, Record<string, boolean>>>({});
  const [calcExpr, setCalcExpr] = useState('');
  const [calcResult, setCalcResult] = useState('');

  // Track exact time spent per question without causing rerenders every tick
  const questionEnteredAtRef = useRef<number>(Date.now());
  const sessionRef = useRef<DiagnosticSessionState>(session);
  sessionRef.current = session;

  const isActiveModule =
    session.stage === 'rw1' ||
    session.stage === 'rw2' ||
    session.stage === 'math1' ||
    session.stage === 'math2';
  const isMathModule = session.stage === 'math1' || session.stage === 'math2';
  const isRwModule = session.stage === 'rw1' || session.stage === 'rw2';

  // Resolve current module questions deterministically from saved IDs
  const resolveQuestions = useCallback((ids: string[]): QuestionItem[] => {
    return ids
      .map((id) => getDiagnosticQuestionById(id))
      .filter((q): q is QuestionItem => Boolean(q));
  }, []);

  const rw1Items = useMemo(
    () => resolveQuestions(session.rwModule1QuestionIds),
    [resolveQuestions, session.rwModule1QuestionIds]
  );
  const rw2Items = useMemo(
    () => resolveQuestions(session.rwModule2QuestionIds),
    [resolveQuestions, session.rwModule2QuestionIds]
  );
  const math1Items = useMemo(
    () => resolveQuestions(session.mathModule1QuestionIds),
    [resolveQuestions, session.mathModule1QuestionIds]
  );
  const math2Items = useMemo(
    () => resolveQuestions(session.mathModule2QuestionIds),
    [resolveQuestions, session.mathModule2QuestionIds]
  );

  const activeItems: QuestionItem[] = useMemo(() => {
    if (session.stage === 'rw1') return rw1Items;
    if (session.stage === 'rw2') return rw2Items;
    if (session.stage === 'math1') return math1Items;
    if (session.stage === 'math2') return math2Items;
    return [];
  }, [session.stage, rw1Items, rw2Items, math1Items, math2Items]);

  const safeIndex = Math.max(0, Math.min(session.questionIndex, Math.max(0, activeItems.length - 1)));
  const currentQuestion = activeItems[safeIndex];

  // Auto-tuck Shiko during active testing modules for distraction-free focus
  useEffect(() => {
    shiko.setExamMode(isActiveModule);
    return () => {
      shiko.setExamMode(false);
    };
  }, [isActiveModule, shiko.setExamMode]);

  // Persist every session update cleanly
  const updateAndPersist = useCallback(
    (updater: (prev: DiagnosticSessionState) => DiagnosticSessionState) => {
      setSession((prev) => {
        const next = { ...updater(prev), updatedAt: new Date().toISOString() };
        saveExamSession(next);
        return next;
      });
    },
    []
  );

  // Flush elapsed seconds for the currently visible question into timings
  const flushCurrentQuestionTime = useCallback((base: DiagnosticSessionState): DiagnosticSessionState => {
    const now = Date.now();
    const deltaSec = Math.max(0, Math.round((now - questionEnteredAtRef.current) / 1000));
    questionEnteredAtRef.current = now;
    if (deltaSec <= 0) return base;
    if (
      base.stage !== 'rw1' &&
      base.stage !== 'rw2' &&
      base.stage !== 'math1' &&
      base.stage !== 'math2'
    ) {
      return base;
    }
    const poolIds =
      base.stage === 'rw1'
        ? base.rwModule1QuestionIds
        : base.stage === 'rw2'
        ? base.rwModule2QuestionIds
        : base.stage === 'math1'
        ? base.mathModule1QuestionIds
        : base.mathModule2QuestionIds;
    const qId = poolIds[base.questionIndex];
    if (!qId) return base;
    return {
      ...base,
      timings: {
        ...base.timings,
        [qId]: (base.timings[qId] ?? 0) + Math.min(deltaSec, 600),
      },
      totalTestingSeconds: base.totalTestingSeconds + Math.min(deltaSec, 600),
    };
  }, []);

  // Reset question entry timer whenever stage or index changes
  useEffect(() => {
    questionEnteredAtRef.current = Date.now();
  }, [session.stage, session.questionIndex]);

  // Lock active module & move to next stage (never shows solutions during exam)
  const lockAndAdvanceModule = useCallback(() => {
    const prev = flushCurrentQuestionTime(sessionRef.current);
    setShowReviewScreen(false);
    setShowNavigator(false);
    setShowDirections(false);

    const nowMs = Date.now();

    if (prev.stage === 'rw1') {
      const m1 = resolveQuestions(prev.rwModule1QuestionIds);
      const routing = selectModule2Route(m1, prev.answers);
      const m2Ids =
        mode === 'simulator' && dailyMockPlan
          ? routing.route === 'higher'
            ? dailyMockPlan.rwModule2BIds
            : dailyMockPlan.rwModule2AIds
          : (routing.route === 'higher' ? RW_MODULE_2B_QUESTIONS : RW_MODULE_2A_QUESTIONS).map((q) => q.id);
      const next: DiagnosticSessionState = {
        ...prev,
        stage: 'rw_transition',
        questionIndex: 0,
        rwRoute: routing.route,
        rwModule2QuestionIds: m2Ids,
        moduleEndsAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      };
      saveExamSession(next);
      setSession(next);
      setSecondsLeft(0);
      return;
    }

    if (prev.stage === 'rw2') {
      setShowCalc(false);
      setShowFormula(false);
      const breakSec = getNextModuleDuration('break');
      const next: DiagnosticSessionState = {
        ...prev,
        stage: 'break',
        questionIndex: 0,
        moduleEndsAtMs: nowMs + breakSec * 1000,
        updatedAt: new Date(nowMs).toISOString(),
      };
      saveExamSession(next);
      setSession(next);
      setSecondsLeft(breakSec);
      return;
    }

    if (prev.stage === 'math1') {
      const m1 = resolveQuestions(prev.mathModule1QuestionIds);
      const routing = selectModule2Route(m1, prev.answers);
      const m2Ids =
        mode === 'simulator' && dailyMockPlan
          ? routing.route === 'higher'
            ? dailyMockPlan.mathModule2BIds
            : dailyMockPlan.mathModule2AIds
          : (routing.route === 'higher' ? MATH_MODULE_2B_QUESTIONS : MATH_MODULE_2A_QUESTIONS).map((q) => q.id);
      const next: DiagnosticSessionState = {
        ...prev,
        stage: 'math_transition',
        questionIndex: 0,
        mathRoute: routing.route,
        mathModule2QuestionIds: m2Ids,
        moduleEndsAtMs: nowMs,
        updatedAt: new Date(nowMs).toISOString(),
      };
      saveExamSession(next);
      setSession(next);
      setSecondsLeft(0);
      return;
    }

    if (prev.stage === 'math2') {
      setShowCalc(false);
      setShowFormula(false);
      const snapshot = scoreFullDiagnostic({
        rwModule1: resolveQuestions(prev.rwModule1QuestionIds),
        rwModule2: resolveQuestions(prev.rwModule2QuestionIds),
        rwRoute: prev.rwRoute,
        mathModule1: resolveQuestions(prev.mathModule1QuestionIds),
        mathModule2: resolveQuestions(prev.mathModule2QuestionIds),
        mathRoute: prev.mathRoute,
        answers: prev.answers,
        timings: prev.timings,
        totalDurationSeconds: Math.max(prev.totalTestingSeconds, 1),
      });
      clearExamSession(mode);
      onComplete(snapshot);
    }
  }, [dailyMockPlan, flushCurrentQuestionTime, mode, onComplete, resolveQuestions]);

  // Start next timed module after transition / break
  const startStage = useCallback((nextStage: FullExamStage) => {
    const dur = getNextModuleDuration(nextStage);
    const nowMs = Date.now();
    questionEnteredAtRef.current = nowMs;
    setShowReviewScreen(false);
    setShowNavigator(false);
    setShowCalc(false);
    setShowFormula(false);
    setShowDirections(false);
    const next: DiagnosticSessionState = {
      ...sessionRef.current,
      stage: nextStage,
      questionIndex: 0,
      moduleEndsAtMs: nowMs + dur * 1000,
      updatedAt: new Date(nowMs).toISOString(),
    };
    saveExamSession(next);
    setSession(next);
    setSecondsLeft(dur);
  }, []);

  // Timestamp-anchored countdown timer (immune to reload/tab throttling)
  useEffect(() => {
    if (session.stage === 'rw_transition' || session.stage === 'math_transition') {
      return;
    }
    const tick = () => {
      const rem = computeRemainingSeconds(sessionRef.current.moduleEndsAtMs);
      setSecondsLeft(rem);
      if (rem <= 0) {
        if (sessionRef.current.stage === 'break') {
          startStage('math1');
        } else {
          lockAndAdvanceModule();
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [session.stage, lockAndAdvanceModule, startStage]);

  // Flush timing on tab close / reload so pacing stats persist too
  useEffect(() => {
    const handleBeforeUnload = () => {
      const flushed = flushCurrentQuestionTime(sessionRef.current);
      saveExamSession(flushed);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [flushCurrentQuestionTime]);

  const setAnswer = (questionId: string, value: string) => {
    updateAndPersist((prev) => ({
      ...prev,
      answers: {
        ...prev.answers,
        [questionId]: value,
      },
    }));
  };

  const toggleFlag = (questionId: string) => {
    updateAndPersist((prev) => ({
      ...prev,
      flagged: {
        ...prev.flagged,
        [questionId]: !prev.flagged[questionId],
      },
    }));
  };

  const toggleEliminate = (questionId: string, optionKey: string) => {
    setEliminatedByQ((prev) => ({
      ...prev,
      [questionId]: {
        ...(prev[questionId] ?? {}),
        [optionKey]: !(prev[questionId]?.[optionKey] ?? false),
      },
    }));
  };

  const goToIndex = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= activeItems.length) return;
    setShowReviewScreen(false);
    setShowNavigator(false);
    updateAndPersist((prev) => {
      const flushed = flushCurrentQuestionTime(prev);
      return { ...flushed, questionIndex: targetIdx };
    });
  };

  const handleCalcPress = (key: string) => {
    if (key === 'C') {
      setCalcExpr('');
      setCalcResult('');
      return;
    }
    if (key === '=') {
      setCalcResult(evaluateSafeArithmetic(calcExpr));
      return;
    }
    setCalcExpr((prev) => prev + key);
  };

  const moduleMeta =
    session.stage === 'rw1'
      ? EXAM_MODULE_SPECS.rw1
      : session.stage === 'rw2'
      ? EXAM_MODULE_SPECS.rw2
      : session.stage === 'math1'
      ? EXAM_MODULE_SPECS.math1
      : EXAM_MODULE_SPECS.math2;

  const answeredInModule = activeItems.filter((q) => (session.answers[q.id] ?? '').trim() !== '').length;
  const flaggedInModule = activeItems.filter((q) => session.flagged[q.id]).length;
  const unansweredInModule = activeItems.length - answeredInModule;
  const lowTime = secondsLeft > 0 && secondsLeft < 300;

  // === TRANSITION SCREENS (RW1 -> RW2, Math1 -> Math2) ===
  if (session.stage === 'rw_transition' || session.stage === 'math_transition') {
    const isRw = session.stage === 'rw_transition';
    const route = isRw ? session.rwRoute : session.mathRoute;
    const nextLabel = isRw ? 'Reading & Writing · Module 2' : 'Math · Module 2';
    const nextStage: FullExamStage = isRw ? 'rw2' : 'math2';
    const nextCount = isRw ? 27 : 22;
    const nextMins = isRw ? 32 : 35;

    return (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <div className="rounded-3xl border border-[#DFD5C8] bg-white p-6 text-center shadow-sm sm:p-9">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFE9FF] text-[#5235B0]">
            <Lock className="h-7 w-7" />
          </div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#5235B0]">
            Adaptive Stage Locked
          </p>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-[#26234C] sm:text-3xl">
            {isRw ? 'Reading & Writing Module 1 Complete' : 'Math Module 1 Complete'}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#4B4E6D]">
            Your responses from Module 1 have been saved and locked. Based on your overall Module 1 performance, your next stage has been routed to{' '}
            <strong className="text-[#26234C]">
              {route === 'higher' ? 'Module 2B (Higher-Difficulty Path)' : 'Module 2A (Foundational-to-Standard Path)'}
            </strong>
            .
          </p>
          <div className="mt-6 grid grid-cols-2 gap-3 text-left sm:mx-auto sm:max-w-sm">
            <div className="rounded-2xl border border-[#ECE4D8] bg-[#FFF9F2] p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#6C6E8A]">Next Module</div>
              <div className="mt-1 font-display text-sm font-bold text-[#26234C]">{nextLabel}</div>
            </div>
            <div className="rounded-2xl border border-[#ECE4D8] bg-[#FFF9F2] p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#6C6E8A]">Questions &amp; Time</div>
              <div className="mt-1 font-display text-sm font-bold text-[#26234C]">
                {nextCount} Qs · {nextMins} min
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-[#6C6E8A]">
            Correctness and detailed explanations stay hidden until all 98 questions are submitted.
          </p>
          <button
            onClick={() => startStage(nextStage)}
            className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#5235B0] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#43299A] sm:w-auto sm:min-w-[240px]"
          >
            Start {nextLabel} <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  // === SCHEDULED 10-MINUTE BREAK ===
  if (session.stage === 'break') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <div className="rounded-3xl border border-[#BCE9CF] bg-white p-6 text-center shadow-sm sm:p-9">
          <div className="mx-auto mb-3 flex w-fit items-center justify-center">
            <ShikoAvatar mood="nap" size={108} />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAFBF0] px-3 py-1 text-xs font-bold text-[#147A46]">
            <Coffee className="h-3.5 w-3.5" /> Scheduled Break
          </div>
          <h2 className="mt-3 font-display text-2xl font-extrabold text-[#26234C] sm:text-3xl">
            Take a breather!
          </h2>
          <p className="mt-2 text-sm text-[#4B4E6D]">
            Both Reading &amp; Writing modules are locked in. Stretch, sip water, and rest your eyes before Math begins (44 questions · 70 minutes total).
          </p>
          <div className="mt-6 font-display text-5xl font-extrabold tabular-nums text-[#26234C]">
            {formatClock(secondsLeft)}
          </div>
          <p className="mt-1 text-xs text-[#6C6E8A]">
            Math Module 1 starts automatically when the break timer ends.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={() => startStage('math1')}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#1D4ED8] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1E40AF]"
            >
              Skip break &amp; start Math Module 1 <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // === ACTIVE TIMED MODULE ===
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#FFFBF5]">
      {/* Bluebook-inspired distraction-free top toolbar */}
      <header className="sticky top-0 z-30 border-b border-[#E5DACC] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          {/* Module Label */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate font-display text-sm font-extrabold text-[#26234C] sm:text-base">
                {moduleMeta.shortLabel}
              </span>
              {session.stage === 'rw2' && (
                <span className="hidden rounded-md bg-[#EFE9FF] px-1.5 py-0.5 text-[10px] font-bold text-[#5235B0] sm:inline">
                  {session.rwRoute === 'higher' ? '2B' : '2A'}
                </span>
              )}
              {session.stage === 'math2' && (
                <span className="hidden rounded-md bg-[#DBEAFE] px-1.5 py-0.5 text-[10px] font-bold text-[#1D4ED8] sm:inline">
                  {session.mathRoute === 'higher' ? '2B' : '2A'}
                </span>
              )}
            </div>
            <button
              onClick={() => setShowDirections((v) => !v)}
              className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#6C6E8A] hover:text-[#26234C]"
            >
              <Info className="h-3 w-3" /> Directions
            </button>
          </div>

          {/* Center Timer */}
          <div className="flex flex-col items-center">
            <div
              className={`flex items-center gap-1.5 font-display text-base font-extrabold tabular-nums sm:text-lg ${
                lowTime ? 'text-[#B91C1C]' : 'text-[#26234C]'
              }`}
              data-testid="exam-timer"
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>{hideTimer && !lowTime ? 'Hidden' : formatClock(secondsLeft)}</span>
            </div>
            <button
              onClick={() => setHideTimer((v) => !v)}
              className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#6C6E8A] hover:text-[#26234C]"
              aria-label={hideTimer ? 'Show timer' : 'Hide timer'}
            >
              {hideTimer ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              {hideTimer ? 'Show' : 'Hide'}
            </button>
          </div>

          {/* Right Tools */}
          <div className="flex flex-1 items-center justify-end gap-1.5 sm:gap-2">
            {isMathModule && (
              <>
                <button
                  onClick={() => setShowCalc((v) => !v)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition sm:px-3 ${
                    showCalc
                      ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#DFD5C8] bg-white text-[#26234C] hover:bg-[#FAF4EC]'
                  }`}
                  aria-label="Toggle calculator"
                >
                  <Calculator className="h-4 w-4" />
                  <span className="hidden sm:inline">Calculator</span>
                </button>
                <button
                  onClick={() => setShowFormula(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD5C8] bg-white px-2.5 text-xs font-bold text-[#26234C] transition hover:bg-[#FAF4EC] sm:px-3"
                  aria-label="Open math reference sheet"
                >
                  <BookOpen className="h-4 w-4" />
                  <span className="hidden sm:inline">Reference</span>
                </button>
              </>
            )}
            {onExit && (
              <button
                onClick={() => setShowExitConfirm(true)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#DFD5C8] bg-white px-2.5 text-xs font-bold text-[#6C6E8A] transition hover:bg-[#FAF4EC] hover:text-[#26234C]"
                aria-label="Save and exit exam"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden md:inline">Save &amp; Exit</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress hairline */}
        <div className="h-1 w-full bg-[#F1E8DC]">
          <div
            className={`h-full transition-all duration-300 ${isMathModule ? 'bg-[#1D4ED8]' : 'bg-[#5235B0]'}`}
            style={{ width: `${activeItems.length > 0 ? (answeredInModule / activeItems.length) * 100 : 0}%` }}
          />
        </div>
      </header>

      {/* Collapsible Directions Strip */}
      {showDirections && (
        <div className="border-b border-[#E5DACC] bg-[#FAF5FF] px-4 py-3 text-xs leading-relaxed text-[#4B4E6D]">
          <div className="mx-auto flex max-w-5xl items-start justify-between gap-3">
            <p>
              <strong className="text-[#26234C]">{moduleMeta.label}:</strong>{' '}
              {isRwModule
                ? 'Each passage has one multiple-choice question. Read carefully and select the single best answer. Flag any question to revisit before locking this module.'
                : 'You may use the built-in calculator and reference sheet on every question. For student-produced responses (SPR), enter an integer, decimal, or reduced fraction (e.g., 3/5 or 2.25).'}
            </p>
            <button
              onClick={() => setShowDirections(false)}
              className="shrink-0 rounded-lg p-1 text-[#6C6E8A] hover:bg-white"
              aria-label="Close directions"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 sm:px-5 sm:py-6">
        {showReviewScreen ? (
          /* Pre-Lock Module Check-Your-Work Screen */
          <div className="mx-auto max-w-3xl rounded-3xl border border-[#DFD5C8] bg-white p-5 shadow-sm sm:p-8">
            <h2 className="font-display text-2xl font-extrabold text-[#26234C]">
              Check Your Work — {moduleMeta.shortLabel}
            </h2>
            <p className="mt-1.5 text-sm text-[#4B4E6D]">
              Review any unanswered or flagged questions before locking this module. Once locked, you cannot return.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-4">
              <div className="rounded-2xl border border-[#BCE9CF] bg-[#EAFBF0] p-3 text-center">
                <div className="font-display text-2xl font-extrabold text-[#147A46]">{answeredInModule}</div>
                <div className="text-[11px] font-bold text-[#147A46]">Answered</div>
              </div>
              <div className="rounded-2xl border border-[#FAD698] bg-[#FFF7E6] p-3 text-center">
                <div className="font-display text-2xl font-extrabold text-[#B45309]">{flaggedInModule}</div>
                <div className="text-[11px] font-bold text-[#B45309]">Flagged</div>
              </div>
              <div className="rounded-2xl border border-[#F3B6C6] bg-[#FFF0F4] p-3 text-center">
                <div className="font-display text-2xl font-extrabold text-[#BE123C]">{unansweredInModule}</div>
                <div className="text-[11px] font-bold text-[#BE123C]">Unanswered</div>
              </div>
            </div>

            {unansweredInModule > 0 && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-[#F3B6C6] bg-[#FFF5F7] p-3 text-xs text-[#9F1239]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  There is no guessing penalty on the Digital SAT. Consider selecting your best answer for the {unansweredInModule} remaining question{unansweredInModule === 1 ? '' : 's'} before locking.
                </span>
              </div>
            )}

            <div className="mt-6 grid grid-cols-6 gap-2 sm:grid-cols-9">
              {activeItems.map((q, idx) => {
                const isAns = (session.answers[q.id] ?? '').trim() !== '';
                const isFlag = Boolean(session.flagged[q.id]);
                return (
                  <button
                    key={q.id}
                    onClick={() => goToIndex(idx)}
                    className={`relative flex min-h-[44px] items-center justify-center rounded-xl border text-sm font-bold tabular-nums transition ${
                      isAns
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-dashed border-[#C7BCAE] bg-[#FFFDF9] text-[#6C6E8A]'
                    }`}
                    aria-label={`Jump to question ${idx + 1}`}
                  >
                    {idx + 1}
                    {isFlag && (
                      <Flag className="absolute right-1 top-1 h-2.5 w-2.5 fill-[#D97706] text-[#D97706]" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-between">
              <button
                onClick={() => setShowReviewScreen(false)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border border-[#DFD5C8] bg-white px-5 py-3 text-sm font-bold text-[#26234C] hover:bg-[#FAF4EC]"
              >
                <ChevronLeft className="h-4 w-4" /> Return to Questions
              </button>
              <button
                onClick={lockAndAdvanceModule}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#5235B0] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#43299A]"
              >
                {session.stage === 'math2' ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Submit Full Test
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" /> Lock Module &amp; Continue
                  </>
                )}
              </button>
            </div>
          </div>
        ) : currentQuestion ? (
          <div className={`grid grid-cols-1 gap-4 ${isRwModule ? 'lg:grid-cols-2 lg:gap-6' : 'mx-auto max-w-3xl'}`}>
            {/* Passage / Visual Card (RW always splits; Math shows only when passage/table present) */}
            {(isRwModule || currentQuestion.passage || currentQuestion.visualSpec) && (
              <section className="rounded-2xl border border-[#DFD5C8] bg-white p-4 shadow-sm sm:p-6">
                {currentQuestion.passage && (
                  isRwModule ? (
                    <PassageDisplay text={currentQuestion.passage} />
                  ) : (
                    <MathText text={currentQuestion.passage} />
                  )
                )}
                {currentQuestion.visualSpec && (
                  <VisualDataTable spec={currentQuestion.visualSpec} />
                )}
              </section>
            )}

            {/* Question & Answer Pane */}
            <section className="flex flex-col rounded-2xl border border-[#DFD5C8] bg-white p-4 shadow-sm sm:p-6">
              {/* Item Header Bar */}
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#EFE6DA] pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#26234C] font-display text-sm font-extrabold text-white tabular-nums">
                    {safeIndex + 1}
                  </span>
                  <button
                    onClick={() => toggleFlag(currentQuestion.id)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                      session.flagged[currentQuestion.id]
                        ? 'border-[#F59E0B] bg-[#FFF7E6] text-[#B45309]'
                        : 'border-[#E5DACC] bg-white text-[#6C6E8A] hover:text-[#26234C]'
                    }`}
                  >
                    <Flag
                      className={`h-3.5 w-3.5 ${
                        session.flagged[currentQuestion.id] ? 'fill-[#F59E0B] text-[#F59E0B]' : ''
                      }`}
                    />
                    {session.flagged[currentQuestion.id] ? 'Flagged' : 'Mark for Review'}
                  </button>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wide text-[#8A8CA5]">
                  {currentQuestion.format === 'student_produced_response' ? 'SPR Input' : 'Multiple Choice'}
                </span>
              </div>

              {/* Question Stem */}
              <div className="mb-5 text-[15px] font-semibold leading-relaxed text-[#26234C] sm:text-base">
                <MathText text={currentQuestion.questionText} className="text-[15px] sm:text-base" />
              </div>

              {/* Answer Input */}
              {currentQuestion.format === 'multiple_choice' && currentQuestion.options ? (
                <div className="space-y-2.5">
                  {(['A', 'B', 'C', 'D'] as const).map((key) => {
                    const text = currentQuestion.options?.[key];
                    if (!text) return null;
                    const selected = session.answers[currentQuestion.id] === key;
                    const eliminated = Boolean(eliminatedByQ[currentQuestion.id]?.[key]);
                    return (
                      <div key={key} className="flex items-stretch gap-2">
                        <button
                          onClick={() => {
                            if (eliminated) toggleEliminate(currentQuestion.id, key);
                            setAnswer(currentQuestion.id, key);
                          }}
                          className={`flex min-h-[52px] flex-1 items-start gap-3 rounded-2xl border p-3 text-left transition ${
                            selected
                              ? 'border-[#5235B0] bg-[#F4F0FF] ring-2 ring-[#5235B0]/20'
                              : eliminated
                              ? 'border-[#EAE2D7] bg-[#FAF8F5] opacity-55'
                              : 'border-[#DFD5C8] bg-white hover:border-[#B8A7E8] hover:bg-[#FCF9FF]'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold ${
                              selected
                                ? 'border-[#5235B0] bg-[#5235B0] text-white'
                                : 'border-[#C9BFAF] bg-white text-[#4B4E6D]'
                            }`}
                          >
                            {key}
                          </span>
                          <span
                            className={`min-w-0 flex-1 text-sm leading-snug text-[#26234C] break-words ${
                              eliminated ? 'line-through' : ''
                            }`}
                          >
                            {text}
                          </span>
                        </button>
                        <button
                          onClick={() => toggleEliminate(currentQuestion.id, key)}
                          className={`flex min-h-[48px] w-11 shrink-0 items-center justify-center rounded-2xl border text-[11px] font-bold transition ${
                            eliminated
                              ? 'border-[#26234C] bg-[#26234C] text-white'
                              : 'border-[#E5DACC] bg-[#FFFDF9] text-[#8A8CA5] hover:text-[#26234C]'
                          }`}
                          title={eliminated ? `Restore choice ${key}` : `Eliminate choice ${key}`}
                          aria-label={eliminated ? `Restore choice ${key}` : `Cross out choice ${key}`}
                        >
                          <span className={eliminated ? '' : 'line-through'}>{key}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#DCE5F7] bg-[#F7FAFF] p-4">
                  <label
                    htmlFor="spr-answer-input"
                    className="block text-xs font-bold uppercase tracking-wide text-[#1D4ED8]"
                  >
                    Student-Produced Response
                  </label>
                  <p className="mt-1 text-xs text-[#4B4E6D]">
                    Enter a single exact number or fraction (e.g., <strong>7</strong>, <strong>3/5</strong>, <strong>2.25</strong>). No commas, %, or units.
                  </p>
                  <input
                    id="spr-answer-input"
                    type="text"
                    inputMode="decimal"
                    value={session.answers[currentQuestion.id] ?? ''}
                    onChange={(e) => setAnswer(currentQuestion.id, e.target.value)}
                    placeholder="Type your answer..."
                    className="mt-3 min-h-[48px] w-full rounded-xl border border-[#BFD2F5] bg-white px-4 py-2.5 font-display text-lg font-bold text-[#26234C] outline-none transition focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
              )}
            </section>
          </div>
        ) : null}
      </main>

      {/* Bottom Exam Navigation Bar */}
      <footer className="sticky bottom-0 z-30 border-t border-[#E5DACC] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
          <button
            onClick={() => goToIndex(safeIndex - 1)}
            disabled={safeIndex === 0 || showReviewScreen}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#DFD5C8] bg-white px-3 text-xs font-bold text-[#26234C] transition hover:bg-[#FAF4EC] disabled:opacity-40 sm:px-4 sm:text-sm"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <button
            onClick={() => setShowNavigator((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#26234C] px-3.5 text-xs font-bold text-white transition hover:bg-[#1A1738] sm:px-4 sm:text-sm"
            aria-label="Open question navigator"
          >
            <Grid3X3 className="h-4 w-4" />
            <span className="tabular-nums">
              {showReviewScreen
                ? `Review · ${activeItems.length} Qs`
                : `Question ${safeIndex + 1} of ${activeItems.length}`}
            </span>
          </button>

          {showReviewScreen ? (
            <button
              onClick={lockAndAdvanceModule}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#5235B0] px-3.5 text-xs font-bold text-white transition hover:bg-[#43299A] sm:px-4 sm:text-sm"
            >
              <span>{session.stage === 'math2' ? 'Submit' : 'Lock'}</span>
              <Lock className="h-3.5 w-3.5" />
            </button>
          ) : safeIndex < activeItems.length - 1 ? (
            <button
              onClick={() => goToIndex(safeIndex + 1)}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-[#5235B0] px-3.5 text-xs font-bold text-white transition hover:bg-[#43299A] sm:px-4 sm:text-sm"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                updateAndPersist(flushCurrentQuestionTime);
                setShowReviewScreen(true);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#147A46] px-3.5 text-xs font-bold text-white transition hover:bg-[#0F6137] sm:px-4 sm:text-sm"
            >
              <span>Review</span>
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </footer>

      {/* Question Navigator Palette Modal */}
      {showNavigator && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F1C3D]/40 p-3 sm:items-center"
          onClick={() => setShowNavigator(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-[#DFD5C8] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFE6DA] pb-3">
              <div>
                <h3 className="font-display text-base font-extrabold text-[#26234C]">
                  {moduleMeta.shortLabel} Navigator
                </h3>
                <p className="text-xs text-[#6C6E8A]">
                  {answeredInModule}/{activeItems.length} answered · {flaggedInModule} flagged
                </p>
              </div>
              <button
                onClick={() => setShowNavigator(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6C6E8A] hover:bg-[#FAF4EC]"
                aria-label="Close navigator"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid max-h-[55vh] grid-cols-6 gap-2 overflow-y-auto p-0.5 sm:grid-cols-7">
              {activeItems.map((q, idx) => {
                const isAns = (session.answers[q.id] ?? '').trim() !== '';
                const isFlag = Boolean(session.flagged[q.id]);
                const isCur = idx === safeIndex && !showReviewScreen;
                return (
                  <button
                    key={q.id}
                    onClick={() => goToIndex(idx)}
                    className={`relative flex min-h-[44px] items-center justify-center rounded-xl border text-sm font-bold tabular-nums transition ${
                      isCur
                        ? 'border-[#26234C] bg-[#26234C] text-white'
                        : isAns
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-dashed border-[#C7BCAE] bg-[#FFFDF9] text-[#6C6E8A]'
                    }`}
                  >
                    {idx + 1}
                    {isFlag && (
                      <Flag className="absolute right-1 top-1 h-2.5 w-2.5 fill-[#F59E0B] text-[#F59E0B]" />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                setShowNavigator(false);
                updateAndPersist(flushCurrentQuestionTime);
                setShowReviewScreen(true);
              }}
              className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#5235B0] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#43299A]"
            >
              Go to Check Your Work Page
            </button>
          </div>
        </div>
      )}

      {/* Safe Built-in Calculator Drawer (Zero eval / Function) */}
      {showCalc && isMathModule && (
        <div className="fixed bottom-16 right-3 z-40 w-[290px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#BFD2F5] bg-white p-3.5 shadow-2xl sm:right-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1D4ED8]">
              <Calculator className="h-3.5 w-3.5" /> Safe Calculator
            </span>
            <button
              onClick={() => setShowCalc(false)}
              className="rounded-lg p-1 text-[#6C6E8A] hover:bg-[#F1F5F9]"
              aria-label="Close calculator"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <input
            type="text"
            value={calcExpr}
            onChange={(e) => setCalcExpr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setCalcResult(evaluateSafeArithmetic(calcExpr));
              }
            }}
            placeholder="e.g. sqrt(81) + 3^2"
            aria-label="Calculator expression"
            className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-right font-mono text-sm font-semibold text-[#1E293B] outline-none focus:border-[#1D4ED8]"
          />
          <div className="mt-1.5 min-h-[24px] px-1 text-right font-display text-lg font-extrabold tabular-nums text-[#26234C]">
            {calcResult || ' '}
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {CALC_KEYS.flat().map((key) => (
              <button
                key={key}
                onClick={() => handleCalcPress(key)}
                className={`flex min-h-[42px] items-center justify-center rounded-xl text-sm font-bold transition ${
                  key === 'C'
                    ? 'bg-[#FFE4E6] text-[#BE123C] hover:bg-[#FECDD3]'
                    : ['+', '−', '×', '÷', '^', '√(', '(', ')'].includes(key)
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                    : 'bg-[#F8F5F0] text-[#26234C] hover:bg-[#EDE6DC]'
                }`}
              >
                {key}
              </button>
            ))}
            <button
              onClick={() => setCalcExpr((p) => p.slice(0, -1))}
              className="col-span-2 flex min-h-[42px] items-center justify-center rounded-xl bg-[#F1F5F9] text-xs font-bold text-[#475569] hover:bg-[#E2E8F0]"
            >
              ⌫ Back
            </button>
            <button
              onClick={() => handleCalcPress('=')}
              className="col-span-2 flex min-h-[42px] items-center justify-center rounded-xl bg-[#1D4ED8] text-sm font-bold text-white hover:bg-[#1E40AF]"
            >
              = Evaluate
            </button>
          </div>
        </div>
      )}

      {/* Official Math Reference Modal */}
      {showFormula && isMathModule && (
        <MathFormulaModal open={true} onClose={() => setShowFormula(false)} />
      )}

      {/* Safe Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1C3D]/45 p-4">
          <div className="w-full max-w-sm rounded-3xl border border-[#DFD5C8] bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-extrabold text-[#26234C]">
              Save &amp; leave this exam?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#4B4E6D]">
              Your answers and progress are auto-saved in this browser. Note that the module countdown keeps tracking real elapsed time while you are away.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#DFD5C8] bg-white px-4 text-sm font-bold text-[#26234C] hover:bg-[#FAF4EC]"
              >
                Keep Testing
              </button>
              <button
                onClick={() => {
                  const flushed = flushCurrentQuestionTime(sessionRef.current);
                  saveExamSession(flushed);
                  onExit?.();
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-[#26234C] px-4 text-sm font-bold text-white hover:bg-[#1A1738]"
              >
                Save &amp; Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
