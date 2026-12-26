import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Brain,
  Calculator,
  CheckCircle2,
  Clock,
  Crosshair,
  Flame,
  Gauge,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  SlidersHorizontal,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import { DOMAINS, SKILLS } from '../data/curriculum.ts';
import { OFFICIAL_SAT_TOPICS_30 } from '../data/satTaxonomy.ts';
import { stripAnswerKey } from '../data/questions.ts';
import { evaluateSafeArithmetic } from '../lib/diagnosticEngine.ts';
import { evaluateAnswer } from '../lib/evaluator.ts';
import {
  buildDrillSessionSummary,
  classifyDefaultErrorType,
  detectDrillPrerequisiteGap,
  DRILL_MODE_BY_ID,
  DRILL_MODES,
  getOfficialSatSkills,
  rankWeakestSatSkills,
  selectAdaptiveTrainingNext,
  selectHardSatSet,
  selectMistakeHunterSet,
  selectMixedPracticeSet,
  selectMixedSubjectSet,
  selectPrecisionTrainingSet,
  selectTimedSprintSet,
  selectWeaknessHunterSet,
} from '../lib/drillEngine.ts';
import { getDomainWorld } from '../lib/studyPlan.ts';
import { useShiko } from '../context/ShikoContext.tsx';
import type {
  DrillAttemptRecord,
  DrillErrorType,
  DrillModeId,
  DrillReturnContext,
  DrillSessionConfig,
  DrillSessionSummary,
  GameMode,
  LearnDifficulty,
  LearnQuestion,
  PublicQuestion,
  QuestionItem,
  StudentState,
} from '../types/sat.ts';
import { DrillResultsDashboard } from './DrillResultsDashboard.tsx';
import { MathFormulaModal } from './MathFormulaModal.tsx';
import { MathText } from './MathText.tsx';
import { VisualDataTable } from './VisualLabs.tsx';

interface PracticeViewProps {
  state: StudentState;
  mode: GameMode;
  initialDrillMode?: DrillModeId | null;
  initialDomainId?: string;
  initialSkillId?: string;
  allQuestions: QuestionItem[];
  drillBank: LearnQuestion[];
  restoreDrillContext?: DrillReturnContext | null;
  onConsumeRestoreDrillContext?: () => void;
  onConsumeInitialDrillMode?: () => void;
  onRecordAttempt: (params: {
    question: QuestionItem;
    submittedAnswer: string;
    isCorrect: boolean;
    mode: GameMode;
    responseTimeSeconds: number;
    hintLevelUsed: number;
    misconceptionTag: string | null;
  }) => void;
  onRecordDrillAttempt: (attempt: DrillAttemptRecord) => void;
  onUpdateDrillAttemptErrorType: (questionId: string, timestamp: string, errorType: DrillErrorType) => void;
  onCompleteDrillSession: (summary: DrillSessionSummary) => void;
  onOpenFoundationFromDrill: (lessonId: string, returnCtx: DrillReturnContext) => void;
  onCompleteDiagnostic: (estMath: number, estRw: number) => void;
  onChangeMode: (mode: GameMode) => void;
  onOpenTutorForQuestion: (q: PublicQuestion, attempt: string) => void;
}

const MODE_ICONS: Record<DrillModeId, typeof Crosshair> = {
  weakness_hunter: ShieldAlert,
  timed_sprint: Timer,
  mixed_practice: Shuffle,
  mixed_math: Calculator,
  mixed_rw: BookOpen,
  hard_sat: Flame,
  mistake_hunter: RotateCcw,
  precision_training: Crosshair,
  adaptive_training: Gauge,
};

function drillModeToLegacyGameMode(id: DrillModeId): GameMode {
  if (id === 'timed_sprint') return 'speedrun';
  if (id === 'mistake_hunter') return 'detective';
  if (id === 'weakness_hunter') return 'quest';
  if (id === 'mixed_practice' || id === 'mixed_math' || id === 'mixed_rw') return 'puzzle';
  if (id === 'precision_training' || id === 'hard_sat') return 'boss';
  return 'practice';
}

function formatClock(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PracticeView({
  state,
  initialDrillMode,
  initialDomainId,
  initialSkillId,
  drillBank,
  restoreDrillContext,
  onConsumeRestoreDrillContext,
  onConsumeInitialDrillMode,
  onRecordAttempt,
  onRecordDrillAttempt,
  onUpdateDrillAttemptErrorType,
  onCompleteDrillSession,
  onOpenFoundationFromDrill,
  onOpenTutorForQuestion,
}: PracticeViewProps) {
  const shiko = useShiko();
  const officialSkills = useMemo(() => getOfficialSatSkills(), []);
  const weakestSkills = useMemo(() => rankWeakestSatSkills(state).slice(0, 4), [state]);

  const [phase, setPhase] = useState<'hub' | 'running' | 'results'>('hub');
  const [selectedMode, setSelectedMode] = useState<DrillModeId>('weakness_hunter');
  const [sprintCount, setSprintCount] = useState<number>(5);
  const [customCountInput, setCustomCountInput] = useState<string>('12');
  const [sprintSubject, setSprintSubject] = useState<'all' | 'math' | 'rw'>('all');
  const [mixedSubjectCount, setMixedSubjectCount] = useState<number>(8);
  const [hardSubject, setHardSubject] = useState<'all' | 'math' | 'rw'>('all');
  const [precisionSkillId, setPrecisionSkillId] = useState<string>(
    initialSkillId && officialSkills.some((s) => s.id === initialSkillId)
      ? initialSkillId
      : weakestSkills[0]?.skillId ?? officialSkills[0]?.id ?? 'alg_linear_equations',
  );

  // Active session state
  const [sessionConfig, setSessionConfig] = useState<DrillSessionConfig | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<LearnQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sessionAttempts, setSessionAttempts] = useState<DrillAttemptRecord[]>([]);
  const [adaptiveDiff, setAdaptiveDiff] = useState<LearnDifficulty>('medium');
  const [adaptiveNote, setAdaptiveNote] = useState<string>('Calibrating smoothly across a rolling window.');
  const [sessionSummary, setSessionSummary] = useState<DrillSessionSummary | null>(null);

  // Current question state
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    correctAnswer: string;
    misconceptionTag: string | null;
    timestamp: string;
    errorType: DrillErrorType;
  } | null>(null);
  const [qSeconds, setQSeconds] = useState(0);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  // Utility tools
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');
  const [calcOut, setCalcOut] = useState<string | null>(null);

  const mistakeQueuePreview = useMemo(() => {
    return selectMistakeHunterSet(drillBank, state, 6);
  }, [drillBank, state]);

  // Restore active drill session when returning from Foundations Lab
  useEffect(() => {
    if (restoreDrillContext) {
      const restoredQs = restoreDrillContext.questionIds
        .map((id) => drillBank.find((q) => q.id === id))
        .filter((q): q is LearnQuestion => Boolean(q));
      if (restoredQs.length > 0) {
        setSelectedMode(restoreDrillContext.mode);
        setSessionConfig(restoreDrillContext.config);
        setSessionQuestions(restoredQs);
        setCurrentIndex(Math.min(restoreDrillContext.questionIndex, restoredQs.length - 1));
        setFeedback(null);
        setSelectedAnswer('');
        setValidationMsg(null);
        setQSeconds(0);
        setPhase('running');
      }
      onConsumeRestoreDrillContext?.();
    }
  }, [restoreDrillContext, drillBank, onConsumeRestoreDrillContext]);

  // Auto-select initial drill mode when launched from Dashboard
  useEffect(() => {
    if (initialDrillMode) {
      setSelectedMode(initialDrillMode);
      setPhase('hub');
      onConsumeInitialDrillMode?.();
    }
  }, [initialDrillMode, onConsumeInitialDrillMode]);

  useEffect(() => {
    if (initialSkillId && officialSkills.some((s) => s.id === initialSkillId)) {
      setPrecisionSkillId(initialSkillId);
    }
  }, [initialSkillId, officialSkills]);

  // Timers
  useEffect(() => {
    if (phase !== 'running' || feedback) return;
    const t = setInterval(() => {
      setQSeconds((s) => s + 1);
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [phase, feedback]);

  const startSession = (modeId: DrillModeId, customSkillId?: string) => {
    const seed = `${modeId}-${Date.now()}`;
    let qs: LearnQuestion[] = [];
    let cfg: DrillSessionConfig = {
      mode: modeId,
      questionCount: DRILL_MODE_BY_ID[modeId].defaultCount,
      subject: sprintSubject,
      domainId: initialDomainId,
    };

    if (modeId === 'weakness_hunter') {
      qs = selectWeaknessHunterSet(drillBank, state, 8, seed);
      cfg.questionCount = qs.length;
    } else if (modeId === 'timed_sprint') {
      const sprint = selectTimedSprintSet(drillBank, sprintCount, sprintSubject, initialDomainId, seed);
      qs = sprint.questions;
      cfg.questionCount = qs.length;
      cfg.timeLimitSeconds = sprint.timeLimitSeconds;
    } else if (modeId === 'mixed_practice') {
      qs = selectMixedPracticeSet(drillBank, 10, seed);
      cfg.questionCount = qs.length;
    } else if (modeId === 'mixed_math') {
      qs = selectMixedSubjectSet(drillBank, 'math', mixedSubjectCount, seed);
      cfg.subject = 'math';
      cfg.questionCount = qs.length;
    } else if (modeId === 'mixed_rw') {
      qs = selectMixedSubjectSet(drillBank, 'rw', mixedSubjectCount, seed);
      cfg.subject = 'rw';
      cfg.questionCount = qs.length;
    } else if (modeId === 'hard_sat') {
      qs = selectHardSatSet(drillBank, 8, hardSubject, seed);
      cfg.subject = hardSubject;
      cfg.questionCount = qs.length;
    } else if (modeId === 'mistake_hunter') {
      const mh = selectMistakeHunterSet(drillBank, state, 6, new Date().toISOString(), seed);
      qs = mh.questions;
      cfg.questionCount = qs.length;
    } else if (modeId === 'precision_training') {
      const targetSkill = customSkillId ?? precisionSkillId;
      qs = selectPrecisionTrainingSet(drillBank, targetSkill, 6, seed);
      cfg.skillId = targetSkill;
      cfg.questionCount = qs.length;
    } else if (modeId === 'adaptive_training') {
      const startDiff: LearnDifficulty =
        state.estimatedMathScore + state.estimatedRwScore >= 1300
          ? 'hard'
          : state.estimatedMathScore + state.estimatedRwScore >= 1000
            ? 'medium'
            : 'easy';
      const first = selectAdaptiveTrainingNext({
        bank: drillBank,
        answeredIds: [],
        sessionHistory: [],
        currentDifficulty: startDiff,
        state,
      });
      setAdaptiveDiff(first.nextDifficulty);
      setAdaptiveNote(first.reason);
      qs = first.question ? [first.question] : [];
      cfg.questionCount = 8;
    }

    if (qs.length === 0) return;
    setSelectedMode(modeId);
    setSessionConfig(cfg);
    setSessionQuestions(qs);
    setCurrentIndex(0);
    setSessionAttempts([]);
    setSessionSummary(null);
    setFeedback(null);
    setSelectedAnswer('');
    setValidationMsg(null);
    setQSeconds(0);
    setSessionSeconds(0);
    setPhase('running');
  };

  const currentQuestion = sessionQuestions[currentIndex] ?? null;

  const handleSubmit = () => {
    if (!currentQuestion || !sessionConfig) return;
    if (!selectedAnswer.trim()) {
      setValidationMsg('Select an option or enter a response before checking.');
      return;
    }
    setValidationMsg(null);

    const ev = evaluateAnswer(currentQuestion, selectedAnswer);
    const targetSec =
      sessionConfig.timeLimitSeconds && sessionConfig.questionCount > 0
        ? Math.round(sessionConfig.timeLimitSeconds / sessionConfig.questionCount)
        : 85;
    const defaultErr = classifyDefaultErrorType(ev.isCorrect, qSeconds, targetSec);
    const timestamp = new Date().toISOString();

    const attempt: DrillAttemptRecord = {
      questionId: currentQuestion.id,
      skillId: currentQuestion.skillId,
      domainId: currentQuestion.domainId,
      subject: currentQuestion.subject === 'rw' ? 'rw' : 'math',
      difficulty: currentQuestion.learnDifficulty,
      isCorrect: ev.isCorrect,
      submittedAnswer: selectedAnswer,
      correctAnswer: ev.correctAnswer,
      responseTimeSeconds: qSeconds,
      errorType: defaultErr,
      misconceptionTag: ev.misconceptionTag,
      timestamp,
      mode: sessionConfig.mode,
    };

    setFeedback({
      isCorrect: ev.isCorrect,
      correctAnswer: ev.correctAnswer,
      misconceptionTag: ev.misconceptionTag,
      timestamp,
      errorType: defaultErr,
    });
    setSessionAttempts((prev) => [...prev, attempt]);

    onRecordDrillAttempt(attempt);
    onRecordAttempt({
      question: currentQuestion,
      submittedAnswer: selectedAnswer,
      isCorrect: ev.isCorrect,
      mode: drillModeToLegacyGameMode(sessionConfig.mode),
      responseTimeSeconds: qSeconds,
      hintLevelUsed: 0,
      misconceptionTag: ev.misconceptionTag,
    });

    if (ev.isCorrect) shiko.celebrate();
    else shiko.comfort();
  };

  const handleTagError = (errType: DrillErrorType) => {
    if (!feedback || !currentQuestion) return;
    setFeedback((prev) => (prev ? { ...prev, errorType: errType } : null));
    setSessionAttempts((prev) =>
      prev.map((a) =>
        a.questionId === currentQuestion.id && a.timestamp === feedback.timestamp
          ? { ...a, errorType: errType }
          : a,
      ),
    );
    onUpdateDrillAttemptErrorType(currentQuestion.id, feedback.timestamp, errType);
  };

  const handleNext = () => {
    if (!sessionConfig) return;

    if (sessionConfig.mode === 'adaptive_training') {
      if (sessionAttempts.length >= sessionConfig.questionCount) {
        const summary = buildDrillSessionSummary(sessionConfig.mode, sessionAttempts);
        setSessionSummary(summary);
        onCompleteDrillSession(summary);
        setPhase('results');
        return;
      }
      const next = selectAdaptiveTrainingNext({
        bank: drillBank,
        answeredIds: sessionQuestions.map((q) => q.id),
        sessionHistory: sessionAttempts,
        currentDifficulty: adaptiveDiff,
        state,
      });
      if (!next.question) {
        const summary = buildDrillSessionSummary(sessionConfig.mode, sessionAttempts);
        setSessionSummary(summary);
        onCompleteDrillSession(summary);
        setPhase('results');
        return;
      }
      setAdaptiveDiff(next.nextDifficulty);
      setAdaptiveNote(next.reason);
      setSessionQuestions((prev) => [...prev, next.question!]);
      setCurrentIndex((i) => i + 1);
      setFeedback(null);
      setSelectedAnswer('');
      setValidationMsg(null);
      setQSeconds(0);
      return;
    }

    if (currentIndex + 1 >= sessionQuestions.length) {
      const summary = buildDrillSessionSummary(
        sessionConfig.mode,
        sessionAttempts,
        sessionConfig.timeLimitSeconds,
      );
      setSessionSummary(summary);
      onCompleteDrillSession(summary);
      setPhase('results');
      return;
    }

    setCurrentIndex((i) => i + 1);
    setFeedback(null);
    setSelectedAnswer('');
    setValidationMsg(null);
    setQSeconds(0);
  };

  const handleEvalCalc = () => {
    const val = evaluateSafeArithmetic(calcExpr);
    setCalcOut(!val || val === 'Error' ? 'Invalid expression' : val);
  };

  const gapRecommendation = useMemo(() => {
    if (!currentQuestion || !feedback || feedback.isCorrect) return null;
    return detectDrillPrerequisiteGap(sessionAttempts, currentQuestion.skillId);
  }, [currentQuestion, feedback, sessionAttempts]);

  if (phase === 'results' && sessionSummary) {
    return (
      <DrillResultsDashboard
        summary={sessionSummary}
        onStartMode={(m) => startSession(m)}
        onRunAgain={() => startSession(selectedMode)}
        onBackToHub={() => setPhase('hub')}
        onOpenFoundationLesson={(lessonId) =>
          onOpenFoundationFromDrill(lessonId, {
            mode: selectedMode,
            config: sessionConfig ?? { mode: selectedMode, questionCount: sessionQuestions.length },
            questionIndex: 0,
            questionIds: sessionQuestions.map((q) => q.id),
            recommendedFoundationId: lessonId,
            skillId: sessionSummary.weakestSkills[0]?.skillId ?? 'alg_linear_equations',
          })
        }
      />
    );
  }

  if (phase === 'hub') {
    const activeMeta = DRILL_MODE_BY_ID[selectedMode];
    const customParsed = Number(customCountInput);

    return (
      <div className="space-y-7 pb-20 md:pb-12">
        {/* Hero */}
        <section className="rounded-3xl border border-[#DFD5C8] bg-gradient-to-br from-[#FFF9F2] via-[#E8F4FF]/70 to-[#F0EBFF] p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#2563EB]">
                <Crosshair className="h-4 w-4" aria-hidden="true" />
                <span>Drill · Deliberate SAT Skill Training</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#26234C]">
                Nine Focused Ways to Train Like Test Day
              </h1>
              <p className="text-sm leading-relaxed text-[#4B4E6D]">
                Every mode pulls exclusively from the Dedicated Drill Bank ({drillBank.length} original items, separate from Learn) with zero elementary filler. Pick a mode based on what you need to sharpen right now.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setFormulaOpen(true)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-[#C2B1FA] bg-white px-4 py-2 text-[#352275] hover:bg-[#F0EBFF]"
              >
                <BookMarked className="h-4 w-4" aria-hidden="true" />
                <span>Formula Sheet</span>
              </button>
            </div>
          </div>
        </section>

        {/* 9 Distinct Mode Cards */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DRILL_MODES.map((m) => {
            const Icon = MODE_ICONS[m.id];
            const isSelected = selectedMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMode(m.id)}
                className={`flex flex-col justify-between gap-4 rounded-3xl border-2 p-5 text-left transition-all ${
                  isSelected ? 'shadow-md -translate-y-0.5' : 'shadow-xs hover:-translate-y-0.5'
                }`}
                style={{
                  backgroundColor: m.softHex,
                  borderColor: isSelected ? m.accentHex : m.borderHex,
                }}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white shadow-xs"
                      style={{ color: m.accentHex }}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    {isSelected && (
                      <span
                        className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-extrabold"
                        style={{ color: m.accentHex }}
                      >
                        Selected
                      </span>
                    )}
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-[#26234C]">
                      {m.title}
                    </h2>
                    <div className="text-xs font-bold" style={{ color: m.accentHex }}>
                      {m.tagline}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[#4B4E6D]">{m.description}</p>
                </div>
              </button>
            );
          })}
        </section>

        {/* Focused Configuration Drawer for Selected Mode */}
        <section
          className="rounded-3xl border-2 bg-white p-6 shadow-xs space-y-5"
          style={{ borderColor: activeMeta.borderHex }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: activeMeta.accentHex }}>
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Configure {activeMeta.title}</span>
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#26234C]">
                {activeMeta.tagline}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => startSession(selectedMode)}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold text-white shadow-xs hover:opacity-95"
              style={{ backgroundColor: activeMeta.accentHex }}
            >
              <span>Start {activeMeta.title}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {selectedMode === 'timed_sprint' && (
            <div className="flex flex-wrap items-center gap-4 border-t border-[#EDE4D8] pt-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-[#4B4E6D]">Question count</div>
                <div className="flex flex-wrap items-center gap-2">
                  {[5, 10, 15].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setSprintCount(cnt)}
                      className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-bold ${
                        sprintCount === cnt
                          ? 'border-[#15805D] bg-[#E6FBF3] text-[#0F4C3A]'
                          : 'border-[#DFD5C8] bg-white text-[#4B4E6D]'
                      }`}
                    >
                      {cnt} Qs
                    </button>
                  ))}
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={40}
                      aria-label="Custom question count"
                      value={customCountInput}
                      onChange={(e) => {
                        setCustomCountInput(e.target.value);
                        const n = Number(e.target.value);
                        if (Number.isFinite(n) && n >= 1 && n <= 40) {
                          setSprintCount(Math.round(n));
                        }
                      }}
                      className="w-16 rounded-xl border border-[#DFD5C8] px-2.5 py-1.5 text-xs font-bold text-[#26234C]"
                    />
                    <span className="text-xs text-[#6C6E8A]">
                      {Number.isFinite(customParsed) && customParsed >= 1 && customParsed <= 40
                        ? 'custom'
                        : '1–40'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-[#4B4E6D]">Subject focus</div>
                <div className="flex items-center gap-1.5">
                  {(['all', 'math', 'rw'] as const).map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSprintSubject(sub)}
                      className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold ${
                        sprintSubject === sub
                          ? 'border-[#15805D] bg-[#E6FBF3] text-[#0F4C3A]'
                          : 'border-[#DFD5C8] bg-white text-[#4B4E6D]'
                      }`}
                    >
                      {sub === 'all' ? 'Balanced' : sub === 'math' ? 'Math' : 'Reading & Writing'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedMode === 'precision_training' && (
            <div className="border-t border-[#EDE4D8] pt-4 space-y-3">
              <label htmlFor="precision-skill-select" className="block text-xs font-bold text-[#4B4E6D]">
                Select exact SAT skill to master (ramps difficulty upward step by step)
              </label>
              <select
                id="precision-skill-select"
                value={precisionSkillId}
                onChange={(e) => setPrecisionSkillId(e.target.value)}
                className="w-full max-w-md rounded-xl border border-[#DFD5C8] bg-[#FFFDF9] px-3.5 py-2.5 text-xs font-bold text-[#26234C] focus:border-[#B4690E] focus:outline-none"
              >
                {officialSkills.map((sk) => {
                  const dom = DOMAINS.find((d) => d.id === sk.domainId);
                  return (
                    <option key={sk.id} value={sk.id}>
                      {dom?.shortName} · {sk.name}
                    </option>
                  );
                })}
              </select>
              {(() => {
                const matchingTopics = OFFICIAL_SAT_TOPICS_30.filter(
                  (t) => t.parentSkillId === precisionSkillId,
                );
                if (matchingTopics.length === 0) return null;
                return (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {matchingTopics.map((topic) => (
                      <div
                        key={topic.id}
                        className="rounded-xl border border-[#F3D27A] bg-[#FFF7D6]/45 px-3 py-2 text-xs"
                      >
                        <div className="font-bold text-[#5C3806]">{topic.title}</div>
                        <div className="mt-0.5 text-[11px] text-[#4B4E6D]">
                          {topic.subskills.slice(0, 2).join(' · ')}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {(selectedMode === 'mixed_math' || selectedMode === 'mixed_rw') && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EDE4D8] pt-4 text-xs text-[#4B4E6D]">
              <div>
                Rotates evenly across all 4 official{' '}
                <strong>{selectedMode === 'mixed_math' ? 'Math' : 'Reading & Writing'}</strong>{' '}
                domains using dedicated Drill questions.
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold">Set size:</span>
                {[8, 12].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setMixedSubjectCount(cnt)}
                    className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-bold ${
                      mixedSubjectCount === cnt
                        ? 'border-[#26234C] bg-[#26234C] text-white'
                        : 'border-[#DFD5C8] bg-white text-[#4B4E6D]'
                    }`}
                  >
                    {cnt} Qs
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedMode === 'hard_sat' && (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EDE4D8] pt-4 text-xs text-[#4B4E6D]">
              <div>
                Strictly <strong>Hard &amp; Very Hard</strong> multi-step Digital SAT items only—no Easy or Medium filler.
              </div>
              <div className="flex items-center gap-1.5">
                {(['all', 'math', 'rw'] as const).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setHardSubject(sub)}
                    className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-bold ${
                      hardSubject === sub
                        ? 'border-[#9F1239] bg-[#FFE4EC] text-[#6E0D28]'
                        : 'border-[#DFD5C8] bg-white text-[#4B4E6D]'
                    }`}
                  >
                    {sub === 'all' ? 'Mixed Math + RW' : sub === 'math' ? 'Hard Math' : 'Hard RW'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedMode === 'weakness_hunter' && (
            <div className="border-t border-[#EDE4D8] pt-4 space-y-2">
              <div className="text-xs font-bold text-[#4B4E6D]">Top priority skills right now</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {weakestSkills.map((w) => (
                  <div
                    key={w.skillId}
                    className="rounded-xl border border-[#F5B096] bg-[#FFECE4]/60 px-3 py-2 text-xs"
                  >
                    <div className="font-bold text-[#26234C] truncate">{w.skillName}</div>
                    <div className="text-[11px] text-[#6B2714]">
                      {w.accuracyPct !== null ? `${w.accuracyPct}% acc` : 'Needs baseline'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedMode === 'mistake_hunter' && (
            <div className="border-t border-[#EDE4D8] pt-4 text-xs text-[#4B4E6D]">
              {mistakeQueuePreview.activeQueueCount > 0 ? (
                <span>
                  <strong className="text-[#B8336F]">{mistakeQueuePreview.activeQueueCount}</strong> active missed concept(s) queued for fresh-question verification ({mistakeQueuePreview.dueNowCount} due now).
                </span>
              ) : (
                <span>
                  Your mistake queue is clear! Starting Mistake Hunter will test your weakest official SAT skills with fresh questions.
                </span>
              )}
            </div>
          )}

          {selectedMode === 'mixed_practice' && (
            <div className="border-t border-[#EDE4D8] pt-4 text-xs text-[#4B4E6D]">
              Blends <strong>10 questions</strong> evenly across Math &amp; Reading and Writing spanning all 8 official SAT domains in randomized order.
            </div>
          )}

          {selectedMode === 'adaptive_training' && (
            <div className="border-t border-[#EDE4D8] pt-4 text-xs text-[#4B4E6D]">
              Multi-signal calibration across <strong>8 questions</strong>: tracks mastery, rolling accuracy window, response time, and retention. Difficulty never swings after a single wrong answer.
            </div>
          )}
        </section>

        <MathFormulaModal open={formulaOpen} onClose={() => setFormulaOpen(false)} />
      </div>
    );
  }

  // Active Running Session
  const activeMeta = DRILL_MODE_BY_ID[sessionConfig?.mode ?? selectedMode];
  const remainingSec = sessionConfig?.timeLimitSeconds
    ? sessionConfig.timeLimitSeconds - sessionSeconds
    : null;
  const domainObj = currentQuestion ? DOMAINS.find((d) => d.id === currentQuestion.domainId) : null;
  const worldTheme = currentQuestion ? getDomainWorld(currentQuestion.domainId) : null;
  const skillObj = currentQuestion ? SKILLS.find((s) => s.id === currentQuestion.skillId) : null;
  const totalLabel = sessionConfig?.questionCount ?? sessionQuestions.length;

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-20 md:pb-12">
      {/* Compact Session Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EDE4D8] bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPhase('hub')}
            className="inline-flex items-center gap-1 rounded-xl border border-[#DFD5C8] px-3 py-1.5 text-xs font-bold text-[#4B4E6D] hover:text-[#26234C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exit</span>
          </button>
          <div className="text-xs font-extrabold" style={{ color: activeMeta.accentHex }}>
            {activeMeta.title} · Q{currentIndex + 1} of {totalLabel}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {remainingSec !== null ? (
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold tabular-nums ${
                remainingSec < 30 ? 'bg-[#FFECE4] text-[#C24D2C]' : 'bg-[#E6FBF3] text-[#0F4C3A]'
              }`}
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              {formatClock(remainingSec)} left
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF9F2] px-2.5 py-1 font-semibold text-[#4B4E6D] tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {qSeconds}s
            </span>
          )}
          <button
            type="button"
            onClick={() => setCalcOpen((o) => !o)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DFD5C8] bg-[#FFFDF9] px-2.5 py-1 font-semibold text-[#26234C] hover:bg-[#FFF9F2]"
          >
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Calc</span>
          </button>
          <button
            type="button"
            onClick={() => setFormulaOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#C2B1FA] bg-[#F0EBFF] px-2.5 py-1 font-semibold text-[#352275]"
          >
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Formulas</span>
          </button>
        </div>
      </div>

      {sessionConfig?.mode === 'adaptive_training' && (
        <div className="rounded-xl border border-[#C2B1FA] bg-[#F0EBFF]/60 px-4 py-2 text-xs text-[#352275]">
          <strong>Adaptive calibration:</strong> <span className="capitalize font-bold">{adaptiveDiff.replace('_', ' ')}</span> · {adaptiveNote}
        </div>
      )}

      {/* Optional compact calculator */}
      {calcOpen && (
        <div className="rounded-2xl border border-[#DFD5C8] bg-white p-4 flex flex-wrap items-center gap-2 shadow-xs">
          <input
            type="text"
            aria-label="Calculator expression"
            value={calcExpr}
            onChange={(e) => setCalcExpr(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleEvalCalc()}
            placeholder="e.g. (12 + 18) / 5"
            className="math-expr flex-1 min-w-[180px] rounded-xl border border-[#DFD5C8] px-3 py-2 text-xs text-[#26234C]"
          />
          <button
            type="button"
            onClick={handleEvalCalc}
            className="rounded-xl bg-[#26234C] px-3.5 py-2 text-xs font-bold text-white"
          >
            =
          </button>
          {calcOut !== null && (
            <span className="math-expr rounded-xl bg-[#E8F4FF] px-3 py-2 text-xs font-extrabold text-[#1A3A78]">
              {calcOut}
            </span>
          )}
          <button
            type="button"
            aria-label="Close calculator"
            onClick={() => setCalcOpen(false)}
            className="p-1 text-[#6C6E8A] hover:text-[#26234C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {!currentQuestion ? (
        <div className="rounded-2xl border border-[#EDE4D8] bg-white p-8 text-center text-sm text-[#6C6E8A]">
          No questions available for this configuration.
        </div>
      ) : (
        <div className="rounded-3xl border border-[#DFD5C8] bg-white p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE4D8] pb-3 text-xs text-[#6C6E8A]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold" style={{ color: worldTheme?.accentHex ?? '#6344C6' }}>
                {worldTheme?.worldName ?? domainObj?.shortName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{skillObj?.name}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{currentQuestion.learnDifficulty.replace('_', ' ')}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                shiko.curious();
                onOpenTutorForQuestion(stripAnswerKey(currentQuestion), selectedAnswer);
              }}
              className="inline-flex items-center gap-1 font-bold text-[#2563EB] hover:underline"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hint / Tutor</span>
            </button>
          </div>

          {currentQuestion.passage && (
            <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-5 text-[15px] leading-relaxed text-[#26234C] whitespace-pre-line">
              {currentQuestion.passage}
            </div>
          )}

          {currentQuestion.visualSpec && <VisualDataTable spec={currentQuestion.visualSpec} />}

          <h2 className="font-display text-lg font-bold leading-snug text-[#26234C] sm:text-xl">
            <MathText text={currentQuestion.questionText} inline />
          </h2>

          {currentQuestion.format === 'multiple_choice' && currentQuestion.options ? (
            <div className="space-y-2.5">
              {Object.entries(currentQuestion.options).map(([key, value]) => {
                const chosen = selectedAnswer === key;
                const isRightOpt = feedback && feedback.correctAnswer === key;
                const isWrongChosen = feedback && chosen && !feedback.isCorrect;

                let cls = 'border-[#DFD5C8] bg-[#FFFDF9] hover:border-[#6344C6] text-[#26234C]';
                if (isRightOpt) cls = 'border-[#15805D] bg-[#E6FBF3] text-[#0F4C3A]';
                else if (isWrongChosen) cls = 'border-[#C24D2C] bg-[#FFECE4] text-[#6B2714]';
                else if (chosen) cls = 'border-[#6344C6] bg-[#F0EBFF] text-[#26234C]';

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => {
                      setSelectedAnswer(key);
                      setValidationMsg(null);
                    }}
                    className={`flex w-full items-start gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm transition-colors ${cls}`}
                  >
                    <span className="math-expr flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-current/30 text-xs font-bold">
                      {key}
                    </span>
                    <span className="pt-0.5 leading-relaxed">
                      <MathText text={value} inline />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <label htmlFor="drill-spr-input" className="block text-xs font-semibold text-[#4B4E6D]">
                Student-Produced Response (integer, decimal, or fraction like 3/8)
              </label>
              <input
                id="drill-spr-input"
                type="text"
                disabled={Boolean(feedback)}
                value={selectedAnswer}
                onChange={(e) => {
                  setSelectedAnswer(e.target.value);
                  setValidationMsg(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && !feedback && handleSubmit()}
                placeholder="Type your exact answer..."
                className="math-expr w-full max-w-xs rounded-xl border-2 border-[#DFD5C8] bg-[#FFFDF9] px-4 py-3 text-base text-[#26234C] focus:border-[#6344C6] focus:outline-none"
              />
            </div>
          )}

          {validationMsg && <p className="text-xs font-semibold text-[#C24D2C]">{validationMsg}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-[#6C6E8A]">Verified SAT-aligned bank</span>
            {!feedback ? (
              <button
                type="button"
                onClick={handleSubmit}
                className="min-h-[44px] rounded-2xl bg-[#6344C6] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#5235B0]"
              >
                Check Answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1D4ED8]"
              >
                <span>
                  {sessionConfig?.mode === 'adaptive_training'
                    ? sessionAttempts.length >= sessionConfig.questionCount
                      ? 'View Summary'
                      : 'Next Question'
                    : currentIndex + 1 >= sessionQuestions.length
                      ? 'View Summary'
                      : 'Next Question'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Feedback & Error Reflection */}
      {feedback && currentQuestion && (
        <div className="rounded-3xl border border-[#DFD5C8] bg-white p-6 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE4D8] pb-3">
            <div className="flex items-center gap-2.5">
              {feedback.isCorrect ? (
                <CheckCircle2 className="h-6 w-6 text-[#15805D]" aria-hidden="true" />
              ) : (
                <XCircle className="h-6 w-6 text-[#C24D2C]" aria-hidden="true" />
              )}
              <div>
                <div className="font-display text-base font-extrabold text-[#26234C]">
                  {feedback.isCorrect ? 'Correct!' : `Correct answer: ${feedback.correctAnswer}`}
                </div>
                {!feedback.isCorrect && (
                  <div className="text-xs text-[#6C6E8A]">
                    Added to Mistake Hunter queue for fresh-question verification.
                  </div>
                )}
              </div>
            </div>

            {!feedback.isCorrect && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="font-bold text-[#4B4E6D]">Tag why:</span>
                {(
                  [
                    { id: 'careless', label: 'Careless' },
                    { id: 'conceptual', label: 'Conceptual' },
                    { id: 'time_pressure', label: 'Time Pressure' },
                  ] as const
                ).map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => handleTagError(tag.id)}
                    className={`rounded-lg border px-2.5 py-1 font-bold ${
                      feedback.errorType === tag.id
                        ? 'border-[#B8336F] bg-[#FCE8F2] text-[#6E183F]'
                        : 'border-[#DFD5C8] bg-white text-[#6C6E8A]'
                    }`}
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {gapRecommendation && (
            <div className="rounded-2xl border border-[#9ADEC5] bg-[#E6FBF3] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-[#0F4C3A]">
                <Brain className="mt-0.5 h-5 w-5 shrink-0 text-[#15805D]" aria-hidden="true" />
                <div>
                  <strong>Repeated misses on this concept.</strong> Revisit{' '}
                  <strong>{gapRecommendation.title}</strong> in Foundations Lab — your exact Drill session will be waiting when you return.
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenFoundationFromDrill(gapRecommendation.lessonId, {
                    mode: sessionConfig?.mode ?? selectedMode,
                    config: sessionConfig ?? { mode: selectedMode, questionCount: sessionQuestions.length },
                    questionIndex: currentIndex,
                    questionIds: sessionQuestions.map((q) => q.id),
                    recommendedFoundationId: gapRecommendation.lessonId,
                    skillId: currentQuestion.skillId,
                  })
                }
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-[#15805D] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#11694C]"
              >
                <span>Open Lesson</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="space-y-2.5">
            {currentQuestion.solutionSteps.map((st, idx) => (
              <div key={idx} className="rounded-xl border border-[#EDE4D8] bg-[#FFFDF9] p-3.5 text-xs space-y-1">
                <div className="font-bold text-[#6344C6]">{st.title}</div>
                {st.expression && (
                  <div className="math-expr font-semibold text-[#2563EB]">
                    <MathText text={st.expression} inline />
                  </div>
                )}
                <p className="text-[#26234C] leading-relaxed">
                  <MathText text={st.explanation} inline />
                </p>
              </div>
            ))}
          </div>

          {Object.keys(currentQuestion.distractorExplanations).length > 0 && (
            <div className="border-t border-[#EDE4D8] pt-3 space-y-1.5 text-xs text-[#4B4E6D]">
              <div className="font-bold text-[#26234C]">Why distractors fail</div>
              {Object.entries(currentQuestion.distractorExplanations).map(([opt, exp]) => (
                <div key={opt}>
                  <strong className="text-[#26234C]">{opt}:</strong>{' '}
                  <MathText text={exp} inline />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <MathFormulaModal open={formulaOpen} onClose={() => setFormulaOpen(false)} />
    </div>
  );
}
