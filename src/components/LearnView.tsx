import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Brain,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flag,
  Lightbulb,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  Strikethrough,
  X,
  XCircle,
} from 'lucide-react';
import { DOMAINS, SKILLS } from '../data/curriculum.ts';
import { getOfficialTopicsForDomain } from '../data/satTaxonomy.ts';
import { SHARED_SAT_QUESTION_BANK } from '../data/sharedSatBank.ts';
import { stripAnswerKey } from '../data/questions.ts';
import { evaluateSafeArithmetic } from '../lib/diagnosticEngine.ts';
import { evaluateAnswer } from '../lib/evaluator.ts';
import {
  filterLearnQuestions,
  getAccuracyPct,
  getAggregateStatsForDifficulty,
  getLearnDifficultyMeta,
  getPrerequisiteGapRecommendation,
  getRecommendedDifficulty,
  getSkillDifficultyStats,
  LEARN_DIFFICULTIES,
  LEARN_DIFFICULTY_ORDER,
  OFFICIAL_SAT_DOMAIN_IDS,
} from '../lib/learnEngine.ts';
import { getDomainWorld } from '../lib/studyPlan.ts';
import { useShiko } from '../context/ShikoContext.tsx';
import type {
  LearnDifficulty,
  LearnQuestion,
  LearnReturnContext,
  PublicQuestion,
  StudentState,
} from '../types/sat.ts';
import { MathFormulaModal } from './MathFormulaModal.tsx';
import { MathText } from './MathText.tsx';
import { VisualDataTable } from './VisualLabs.tsx';

interface LearnViewProps {
  state: StudentState;
  questions?: LearnQuestion[];
  initialDomainId?: string | null;
  initialSkillId?: string | null;
  restoreContext?: LearnReturnContext | null;
  onConsumeRestoreContext?: () => void;
  onRecordLearnAttempt: (params: {
    question: LearnQuestion;
    submittedAnswer: string;
    isCorrect: boolean;
    responseTimeSeconds: number;
  }) => void;
  onToggleFlag: (questionId: string) => void;
  onOpenFoundationLab: (
    prerequisiteSkillId?: string,
    returnContext?: LearnReturnContext
  ) => void;
  onOpenTutorForQuestion: (
    question: PublicQuestion,
    studentAttempt: string
  ) => void;
}

const OFFICIAL_DOMAINS = DOMAINS.filter((d) =>
  (OFFICIAL_SAT_DOMAIN_IDS as readonly string[]).includes(d.id)
);

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function LearnView({
  state,
  questions,
  initialDomainId,
  initialSkillId,
  restoreContext,
  onConsumeRestoreContext,
  onRecordLearnAttempt,
  onToggleFlag,
  onOpenFoundationLab,
  onOpenTutorForQuestion,
}: LearnViewProps) {
  const questionPool = questions ?? SHARED_SAT_QUESTION_BANK;
  const shiko = useShiko();

  const resolveInitialDomain = (): string => {
    if (restoreContext?.domainId) return restoreContext.domainId;
    if (initialDomainId && OFFICIAL_DOMAINS.some((d) => d.id === initialDomainId)) {
      return initialDomainId;
    }
    if (initialSkillId) {
      const sk = SKILLS.find((s) => s.id === initialSkillId);
      if (sk && OFFICIAL_DOMAINS.some((d) => d.id === sk.domainId)) {
        return sk.domainId;
      }
    }
    return 'all';
  };

  const resolveInitialSkill = (): string => {
    if (restoreContext?.skillId) return restoreContext.skillId;
    if (initialSkillId) {
      const sk = SKILLS.find((s) => s.id === initialSkillId);
      if (sk && OFFICIAL_DOMAINS.some((d) => d.id === sk.domainId)) {
        return sk.id;
      }
    }
    return 'all';
  };

  const resolveInitialSubject = (): 'all' | 'math' | 'rw' => {
    if (restoreContext?.subject) return restoreContext.subject;
    const domId = resolveInitialDomain();
    if (domId !== 'all') {
      const d = OFFICIAL_DOMAINS.find((x) => x.id === domId);
      if (d?.subject === 'math' || d?.subject === 'rw') return d.subject;
    }
    return 'all';
  };

  const [selectedSubject, setSelectedSubject] = useState<'all' | 'math' | 'rw'>(
    resolveInitialSubject
  );
  const [selectedDomainId, setSelectedDomainId] = useState<string>(
    resolveInitialDomain
  );
  const [selectedSkillId, setSelectedSkillId] =
    useState<string>(resolveInitialSkill);
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    LearnDifficulty | 'all'
  >(restoreContext?.difficulty ?? 'all');
  const [flaggedOnly, setFlaggedOnly] = useState<boolean>(
    Boolean(restoreContext?.flaggedOnly)
  );

  // Active question navigation & submission state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [selectedChoice, setSelectedChoice] = useState<string>('');
  const [sprValue, setSprValue] = useState<string>('');
  const [eliminatedMap, setEliminatedMap] = useState<Record<string, boolean>>(
    {}
  );
  const [eliminatorMode, setEliminatorMode] = useState<boolean>(false);
  const [submittedState, setSubmittedState] = useState<{
    questionId: string;
    submittedAnswer: string;
    isCorrect: boolean;
    normalizedSubmitted: string;
  } | null>(null);

  // Optional timer & Math tools
  const [timerEnabled, setTimerEnabled] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [timerPaused, setTimerPaused] = useState<boolean>(false);
  const [showReferenceSheet, setShowReferenceSheet] = useState<boolean>(false);
  const [showCalculator, setShowCalculator] = useState<boolean>(false);
  const [calcExpr, setCalcExpr] = useState<string>('');
  const [calcResult, setCalcResult] = useState<string>('');

  // Sync external navigation props (e.g. clicking a domain on Dashboard or returning from Foundations)
  useEffect(() => {
    if (restoreContext) {
      setSelectedSubject(restoreContext.subject);
      setSelectedDomainId(restoreContext.domainId);
      setSelectedSkillId(restoreContext.skillId);
      setSelectedDifficulty(restoreContext.difficulty);
      setFlaggedOnly(Boolean(restoreContext.flaggedOnly));

      const nextList = filterLearnQuestions(questionPool, {
        subject: restoreContext.subject,
        domainId: restoreContext.domainId,
        skillId: restoreContext.skillId,
        difficulty: restoreContext.difficulty,
        flaggedOnly: Boolean(restoreContext.flaggedOnly),
        flaggedIds: state.learnFlaggedIds ?? [],
      });
      if (restoreContext.questionId) {
        const foundIdx = nextList.findIndex(
          (q) => q.id === restoreContext.questionId
        );
        setCurrentQuestionIndex(foundIdx >= 0 ? foundIdx : 0);
      } else {
        setCurrentQuestionIndex(0);
      }
      setSelectedChoice('');
      setSprValue('');
      setEliminatedMap({});
      setSubmittedState(null);
      setElapsedSeconds(0);
      onConsumeRestoreContext?.();
      return;
    }

    if (initialSkillId) {
      const sk = SKILLS.find((s) => s.id === initialSkillId);
      if (sk && OFFICIAL_DOMAINS.some((d) => d.id === sk.domainId)) {
        const dom = OFFICIAL_DOMAINS.find((d) => d.id === sk.domainId);
        setSelectedSubject(dom?.subject === 'rw' ? 'rw' : 'math');
        setSelectedDomainId(sk.domainId);
        setSelectedSkillId(sk.id);
        setFlaggedOnly(false);
        setCurrentQuestionIndex(0);
        setSubmittedState(null);
        setSelectedChoice('');
        setSprValue('');
      }
    } else if (
      initialDomainId &&
      OFFICIAL_DOMAINS.some((d) => d.id === initialDomainId)
    ) {
      const dom = OFFICIAL_DOMAINS.find((d) => d.id === initialDomainId);
      setSelectedSubject(dom?.subject === 'rw' ? 'rw' : 'math');
      setSelectedDomainId(initialDomainId);
      setSelectedSkillId('all');
      setFlaggedOnly(false);
      setCurrentQuestionIndex(0);
      setSubmittedState(null);
      setSelectedChoice('');
      setSprValue('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDomainId, initialSkillId, restoreContext]);

  const flaggedIds = useMemo(
    () => state.learnFlaggedIds ?? [],
    [state.learnFlaggedIds]
  );

  const visibleDomains = useMemo(() => {
    if (selectedSubject === 'all') return OFFICIAL_DOMAINS;
    return OFFICIAL_DOMAINS.filter((d) => d.subject === selectedSubject);
  }, [selectedSubject]);

  const visibleSkills = useMemo(() => {
    if (selectedDomainId === 'all') {
      const domainIds = new Set(visibleDomains.map((d) => d.id));
      return SKILLS.filter((s) => s.isOfficialSat && domainIds.has(s.domainId));
    }
    return SKILLS.filter(
      (s) => s.isOfficialSat && s.domainId === selectedDomainId
    );
  }, [selectedDomainId, visibleDomains]);

  const scopeSkillIds = useMemo(() => {
    if (selectedSkillId !== 'all') return new Set([selectedSkillId]);
    if (selectedDomainId !== 'all') {
      return new Set(
        SKILLS.filter(
          (s) => s.isOfficialSat && s.domainId === selectedDomainId
        ).map((s) => s.id)
      );
    }
    if (selectedSubject !== 'all') {
      return new Set(
        SKILLS.filter(
          (s) => s.isOfficialSat && s.subject === selectedSubject
        ).map((s) => s.id)
      );
    }
    return undefined;
  }, [selectedSubject, selectedDomainId, selectedSkillId]);

  const filteredQuestions = useMemo(
    () =>
      filterLearnQuestions(questionPool, {
        subject: selectedSubject,
        domainId: selectedDomainId,
        skillId: selectedSkillId,
        difficulty: selectedDifficulty,
        flaggedOnly,
        flaggedIds,
      }),
    [
      questionPool,
      selectedSubject,
      selectedDomainId,
      selectedSkillId,
      selectedDifficulty,
      flaggedOnly,
      flaggedIds,
    ]
  );

  const safeIndex =
    filteredQuestions.length > 0
      ? Math.min(currentQuestionIndex, filteredQuestions.length - 1)
      : 0;
  const activeQuestion: LearnQuestion | null =
    filteredQuestions[safeIndex] ?? null;

  // Per-tier counts under current Subject/Domain/Skill/Flagged scope
  const tierCounts = useMemo(() => {
    const base = filterLearnQuestions(questionPool, {
      subject: selectedSubject,
      domainId: selectedDomainId,
      skillId: selectedSkillId,
      difficulty: 'all',
      flaggedOnly,
      flaggedIds,
    });
    const counts: Record<LearnDifficulty | 'all', number> = {
      all: base.length,
      easy: 0,
      medium: 0,
      hard: 0,
      very_hard: 0,
    };
    for (const q of base) {
      counts[q.learnDifficulty] += 1;
    }
    return counts;
  }, [
    questionPool,
    selectedSubject,
    selectedDomainId,
    selectedSkillId,
    flaggedOnly,
    flaggedIds,
  ]);

  const overallStats = useMemo(
    () =>
      getAggregateStatsForDifficulty(state.learnProgress, 'all', scopeSkillIds),
    [state.learnProgress, scopeSkillIds]
  );

  const recommendedForSelectedSkill = useMemo(() => {
    if (selectedSkillId === 'all') return null;
    return getRecommendedDifficulty(state.learnProgress, selectedSkillId);
  }, [state.learnProgress, selectedSkillId]);

  // Question timer effect (runs only when user toggles timer on and question not yet submitted)
  useEffect(() => {
    if (
      !timerEnabled ||
      timerPaused ||
      !activeQuestion ||
      submittedState?.questionId === activeQuestion.id
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerEnabled, timerPaused, activeQuestion, submittedState]);

  const resetQuestionInput = () => {
    setSelectedChoice('');
    setSprValue('');
    setEliminatedMap({});
    setSubmittedState(null);
    setElapsedSeconds(0);
    setTimerPaused(false);
  };

  const handleSelectSubject = (subj: 'all' | 'math' | 'rw') => {
    setSelectedSubject(subj);
    setSelectedDomainId('all');
    setSelectedSkillId('all');
    setCurrentQuestionIndex(0);
    resetQuestionInput();
  };

  const handleSelectDomain = (domainId: string) => {
    setSelectedDomainId(domainId);
    setSelectedSkillId('all');
    if (domainId !== 'all') {
      const dom = OFFICIAL_DOMAINS.find((d) => d.id === domainId);
      if (dom?.subject === 'math' || dom?.subject === 'rw') {
        setSelectedSubject(dom.subject);
      }
    }
    setCurrentQuestionIndex(0);
    resetQuestionInput();
  };

  const handleSelectSkill = (skillId: string) => {
    setSelectedSkillId(skillId);
    if (skillId !== 'all') {
      const sk = SKILLS.find((s) => s.id === skillId);
      if (sk) {
        setSelectedDomainId(sk.domainId);
        setSelectedSubject(sk.subject === 'rw' ? 'rw' : 'math');
      }
    }
    setCurrentQuestionIndex(0);
    resetQuestionInput();
  };

  const handleSelectDifficulty = (diff: LearnDifficulty | 'all') => {
    setSelectedDifficulty(diff);
    setCurrentQuestionIndex(0);
    resetQuestionInput();
  };

  const handleNavigateQuestion = (nextIdx: number) => {
    if (filteredQuestions.length === 0) return;
    const clamped =
      (nextIdx + filteredQuestions.length) % filteredQuestions.length;
    setCurrentQuestionIndex(clamped);
    resetQuestionInput();
  };

  const handleToggleEliminate = (choiceKey: string) => {
    if (submittedState?.questionId === activeQuestion?.id) return;
    setEliminatedMap((prev) => ({
      ...prev,
      [choiceKey]: !prev[choiceKey],
    }));
    if (!eliminatedMap[choiceKey] && selectedChoice === choiceKey) {
      setSelectedChoice('');
    }
  };

  const currentDraftAnswer = activeQuestion
    ? activeQuestion.format === 'multiple_choice'
      ? selectedChoice
      : sprValue.trim()
    : '';

  const handleSubmit = () => {
    if (!activeQuestion || !currentDraftAnswer) return;
    const result = evaluateAnswer(activeQuestion, currentDraftAnswer);

    setSubmittedState({
      questionId: activeQuestion.id,
      submittedAnswer: currentDraftAnswer,
      isCorrect: result.isCorrect,
      normalizedSubmitted: result.normalizedSubmitted,
    });

    onRecordLearnAttempt({
      question: activeQuestion,
      submittedAnswer: currentDraftAnswer,
      isCorrect: result.isCorrect,
      responseTimeSeconds: timerEnabled ? elapsedSeconds : 0,
    });

    if (result.isCorrect) {
      shiko.celebrate('Nice reasoning! Ready for the next one?');
    }
  };

  const handleCalcEvaluate = () => {
    if (!calcExpr.trim()) return;
    setCalcResult(evaluateSafeArithmetic(calcExpr));
  };

  const buildReturnContext = (): LearnReturnContext => ({
    subject: selectedSubject,
    domainId: selectedDomainId,
    skillId: selectedSkillId,
    difficulty: selectedDifficulty,
    questionId: activeQuestion?.id,
    flaggedOnly,
  });

  const isCurrentSubmitted =
    Boolean(activeQuestion) && submittedState?.questionId === activeQuestion?.id;
  const isCurrentFlagged = activeQuestion
    ? flaggedIds.includes(activeQuestion.id)
    : false;
  const activeDomain = activeQuestion
    ? OFFICIAL_DOMAINS.find((d) => d.id === activeQuestion.domainId)
    : null;
  const activeDomainWorld = getDomainWorld(
    activeDomain?.id ?? (selectedDomainId !== 'all' ? selectedDomainId : 'math_algebra')
  );
  const activeSkillObj = activeQuestion
    ? SKILLS.find((s) => s.id === activeQuestion.skillId)
    : null;
  const activeDiffMeta = activeQuestion
    ? getLearnDifficultyMeta(activeQuestion.learnDifficulty)
    : null;
  const skillRecForActive = activeQuestion
    ? getRecommendedDifficulty(state.learnProgress, activeQuestion.skillId)
    : null;
  const foundationGapPrompt =
    activeQuestion && isCurrentSubmitted
      ? getPrerequisiteGapRecommendation(
          activeQuestion,
          state.learnProgress,
          state.mastery
        )
      : null;

  return (
    <div className="space-y-6 pb-24 md:pb-12">
      {/* Header */}
      <section className="rounded-3xl border border-[#DFD5C8] bg-gradient-to-br from-[#F0F7FF] via-[#FFF9F2] to-[#F3ECFF] p-5 sm:p-7 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-bold text-[#1D4ED8]">
              Learn · SAT Question Practice Centre
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#26234C] sm:text-3xl">
              Practise real SAT-style questions by difficulty.
            </h1>
            <p className="text-sm leading-relaxed text-[#4B4E6D]">
              All eight official Digital SAT domains and all four difficulty levels are open from the start. Choose your domain, skill, and level — or visit Foundations Lab whenever you want concept lessons from scratch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="text-left sm:text-right">
              <div className="text-[11px] font-semibold text-[#6C6E8A]">
                Attempts · Accuracy
              </div>
              <div className="font-display text-xl font-extrabold tabular-nums text-[#26234C]">
                {overallStats.attempts} ·{' '}
                {overallStats.accuracyPct !== null
                  ? `${overallStats.accuracyPct}%`
                  : '—'}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenFoundationLab(undefined, buildReturnContext())
              }
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#9ADEC5] bg-[#E6FBF3] px-4 py-2 text-xs font-bold text-[#0F4C3A] transition-colors hover:bg-[#D1F5E6]"
            >
              <Brain className="h-4 w-4" aria-hidden="true" />
              <span>Foundations Lab</span>
            </button>
          </div>
        </div>
      </section>

      {/* Four Difficulty Tiers (always visible, never locked) */}
      <section aria-label="Difficulty levels" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#4B4E6D]">
            Choose Difficulty Level (All levels open)
          </div>
          <button
            type="button"
            onClick={() => handleSelectDifficulty('all')}
            className={`min-h-[36px] rounded-xl border px-3 py-1 text-xs font-semibold transition-colors tabular-nums ${
              selectedDifficulty === 'all'
                ? 'border-[#26234C] bg-[#26234C] text-white'
                : 'border-[#DFD5C8] bg-white text-[#4B4E6D] hover:border-[#6344C6]'
            }`}
          >
            All Levels ({tierCounts.all})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LEARN_DIFFICULTIES.map((tier) => {
            const active = selectedDifficulty === tier.id;
            const agg = getAggregateStatsForDifficulty(
              state.learnProgress,
              tier.id,
              scopeSkillIds
            );
            const isRecommended =
              recommendedForSelectedSkill?.difficulty === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectDifficulty(tier.id)}
                className="flex min-h-[116px] flex-col justify-between gap-2 rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6344C6]"
                style={{
                  backgroundColor: tier.bgHex,
                  borderColor: active ? tier.accentHex : tier.borderHex,
                  boxShadow: active ? `0 0 0 2px ${tier.accentHex}` : undefined,
                }}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-bold"
                      style={{ color: tier.accentHex }}
                    >
                      Level {tier.level}
                    </span>
                    <span
                      className="text-[11px] font-semibold tabular-nums"
                      style={{ color: tier.deepTextHex }}
                    >
                      {tierCounts[tier.id]} Qs
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-extrabold text-[#26234C]">
                      {tier.label}
                    </span>
                    {isRecommended && (
                      <span className="text-[11px] font-bold text-[#6344C6]">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#4B4E6D]">
                    {tier.description}
                  </p>
                </div>

                <div
                  className="text-[11px] font-semibold tabular-nums"
                  style={{ color: tier.deepTextHex }}
                >
                  {agg.attempts > 0
                    ? `${agg.accuracyPct}% accuracy · ${agg.attempts} tried`
                    : 'Not started yet'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Subject -> Official 8 SAT Domains -> Skill Selector */}
      <section className="space-y-4 rounded-3xl border border-[#EDE4D8] bg-[#FFFFFF] p-4 sm:p-5 shadow-xs">
        {/* Subject Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Subjects' },
                { id: 'math', label: 'Math' },
                { id: 'rw', label: 'Reading & Writing' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                aria-pressed={selectedSubject === s.id}
                onClick={() => handleSelectSubject(s.id)}
                className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedSubject === s.id
                    ? 'border-[#6344C6] bg-[#6344C6] text-white'
                    : 'border-[#EDE4D8] bg-[#FFF9F2] text-[#4B4E6D] hover:border-[#6344C6]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={flaggedOnly}
            onClick={() => {
              setFlaggedOnly((prev) => !prev);
              setCurrentQuestionIndex(0);
              resetQuestionInput();
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors tabular-nums ${
              flaggedOnly
                ? 'border-[#B4690E] bg-[#FFF7D6] text-[#5C3806]'
                : 'border-[#EDE4D8] bg-white text-[#4B4E6D] hover:border-[#B4690E]'
            }`}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Flagged ({flaggedIds.length})</span>
          </button>
        </div>

        {/* 8 Official SAT Domains */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectDomain('all')}
            className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedDomainId === 'all'
                ? 'border-[#26234C] bg-[#26234C] text-white'
                : 'border-[#EDE4D8] bg-[#FFFDF9] text-[#4B4E6D] hover:border-[#6344C6]'
            }`}
          >
            All 8 Domains
          </button>
          {visibleDomains.map((domain) => {
            const w = getDomainWorld(domain.id);
            const active = selectedDomainId === domain.id;
            return (
              <button
                key={domain.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectDomain(domain.id)}
                className="min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                style={
                  active
                    ? {
                        backgroundColor: w.accentHex,
                        borderColor: w.accentHex,
                        color: '#FFFFFF',
                      }
                    : {
                        backgroundColor: w.surfaceTint,
                        borderColor: w.borderHex,
                        color: w.deepTextHex,
                      }
                }
              >
                {domain.shortName}
              </button>
            );
          })}
        </div>

        {/* Skill Selector */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[#F2EAE0] pt-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <label
              htmlFor="learn-skill-select"
              className="text-xs font-bold text-[#4B4E6D] shrink-0"
            >
              Skill
            </label>
            <select
              id="learn-skill-select"
              value={selectedSkillId}
              onChange={(e) => handleSelectSkill(e.target.value)}
              className="min-h-[44px] max-w-full rounded-xl border border-[#DFD5C8] bg-[#FFFDF9] px-3 py-2 text-xs font-semibold text-[#26234C] focus:border-[#6344C6] focus:outline-none"
            >
              <option value="all">
                All Skills ({visibleSkills.length} official skills)
              </option>
              {visibleSkills.map((sk) => (
                <option key={sk.id} value={sk.id}>
                  {sk.name}
                </option>
              ))}
            </select>
          </div>

          {/* Per-skill progression indicator */}
          {selectedSkillId !== 'all' && recommendedForSelectedSkill && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#4B4E6D]">
              <div className="flex items-center gap-2 tabular-nums">
                {LEARN_DIFFICULTY_ORDER.map((tier) => {
                  const st = getSkillDifficultyStats(
                    state.learnProgress,
                    selectedSkillId,
                    tier
                  );
                  const pct = getAccuracyPct(st);
                  const meta = getLearnDifficultyMeta(tier);
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleSelectDifficulty(tier)}
                      className="underline-offset-2 hover:underline"
                      style={{ color: meta.deepTextHex }}
                    >
                      L{meta.level}: {pct !== null ? `${pct}%` : '—'}
                    </button>
                  );
                })}
              </div>
              <span className="text-[#6C6E8A]">
                · Next: {getLearnDifficultyMeta(recommendedForSelectedSkill.difficulty).label}
              </span>
            </div>
          )}
        </div>

        {/* Official 30-Topic Curriculum Focus Strip */}
        {selectedDomainId !== 'all' && (() => {
          const domainTopics = getOfficialTopicsForDomain(selectedDomainId);
          const relevantTopics =
            selectedSkillId !== 'all'
              ? domainTopics.filter((t) => t.parentSkillId === selectedSkillId)
              : domainTopics;
          if (relevantTopics.length === 0) return null;
          return (
            <div className="border-t border-[#F2EAE0] pt-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#5046C7]">
                Official Digital SAT Topics ({relevantTopics.length} of 30) · Subskills &amp; Focus
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {relevantTopics.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleSelectSkill(topic.parentSkillId)}
                    className={`rounded-2xl border p-3 text-left transition-colors ${
                      selectedSkillId === topic.parentSkillId
                        ? 'border-[#6344C6] bg-[#F4F0FF]'
                        : 'border-[#EDE4D8] bg-[#FFFDF9] hover:border-[#C2B1FA]'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#26234C]">{topic.title}</div>
                    <div className="mt-1 text-[11px] leading-snug text-[#4B4E6D]">
                      {topic.subskills.slice(0, 2).join(' · ')}
                    </div>
                    <div className="mt-1 text-[10px] font-semibold text-[#6344C6]">
                      {topic.satFocusNote}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* Main Question Practice Workspace */}
      {!activeQuestion ? (
        <section className="rounded-3xl border border-[#EDE4D8] bg-white p-8 text-center space-y-3 shadow-xs">
          <div className="font-display text-lg font-extrabold text-[#26234C]">
            {flaggedOnly
              ? 'No flagged questions match these filters yet.'
              : 'No questions match this filter combination.'}
          </div>
          <p className="text-sm text-[#6C6E8A]">
            {flaggedOnly
              ? 'Flag any question while practising to revisit it here.'
              : 'Clear a filter to keep practising across all 176 SAT-style questions.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setFlaggedOnly(false);
              setSelectedDifficulty('all');
              setSelectedDomainId('all');
              setSelectedSkillId('all');
              setSelectedSubject('all');
              setCurrentQuestionIndex(0);
              resetQuestionInput();
            }}
            className="min-h-[44px] rounded-2xl bg-[#6344C6] px-5 py-2 text-sm font-semibold text-white hover:bg-[#5235B0]"
          >
            Show All Questions
          </button>
        </section>
      ) : (
        <section className="rounded-3xl border border-[#DFD5C8] bg-[#FFFFFF] shadow-sm overflow-hidden">
          {/* Clean Unboxed Metadata & Controls Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE4D8] bg-[#FFFDF9] px-4 py-3.5 sm:px-6">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#6C6E8A]">
              <span
                className="font-bold"
                style={{ color: activeDomainWorld.accentHex }}
              >
                {activeDomain?.shortName ?? 'SAT'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#26234C]">
                {activeSkillObj?.name ?? activeQuestion.subskill}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className="font-bold"
                style={{ color: activeDiffMeta?.accentHex }}
              >
                Level {activeDiffMeta?.level} ({activeDiffMeta?.label})
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {activeQuestion.format === 'multiple_choice'
                  ? 'Multiple Choice'
                  : 'Student-Produced Response'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeQuestion.subject === 'math' && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowReferenceSheet(true)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DFD5C8] bg-white px-3 py-2 text-xs font-semibold text-[#26234C] hover:border-[#2563EB]"
                  >
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reference</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={showCalculator}
                    onClick={() => setShowCalculator((prev) => !prev)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                      showCalculator
                        ? 'border-[#2563EB] bg-[#E8F4FF] text-[#1A3A78]'
                        : 'border-[#DFD5C8] bg-white text-[#26234C] hover:border-[#2563EB]'
                    }`}
                  >
                    <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Calculator</span>
                  </button>
                </>
              )}

              {/* Optional Timer Toggle */}
              <button
                type="button"
                aria-pressed={timerEnabled}
                onClick={() => {
                  if (timerEnabled) {
                    setTimerEnabled(false);
                    setTimerPaused(false);
                  } else {
                    setTimerEnabled(true);
                    setElapsedSeconds(0);
                    setTimerPaused(false);
                  }
                }}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold tabular-nums ${
                  timerEnabled
                    ? 'border-[#6344C6] bg-[#F0EBFF] text-[#352275]'
                    : 'border-[#DFD5C8] bg-white text-[#4B4E6D] hover:border-[#6344C6]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {timerEnabled ? formatTimer(elapsedSeconds) : 'Timer'}
                </span>
              </button>

              {timerEnabled && !isCurrentSubmitted && (
                <button
                  type="button"
                  onClick={() => setTimerPaused((p) => !p)}
                  aria-label={timerPaused ? 'Resume timer' : 'Pause timer'}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#DFD5C8] bg-white text-[#4B4E6D] hover:border-[#6344C6]"
                >
                  {timerPaused ? (
                    <Play className="h-3.5 w-3.5" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                </button>
              )}

              {/* Flag for Review */}
              <button
                type="button"
                aria-pressed={isCurrentFlagged}
                onClick={() => onToggleFlag(activeQuestion.id)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  isCurrentFlagged
                    ? 'border-[#B4690E] bg-[#FFF7D6] text-[#5C3806]'
                    : 'border-[#DFD5C8] bg-white text-[#4B4E6D] hover:border-[#B4690E]'
                }`}
              >
                <Flag
                  className={`h-3.5 w-3.5 ${isCurrentFlagged ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                <span>{isCurrentFlagged ? 'Flagged' : 'Flag'}</span>
              </button>
            </div>
          </div>

          {/* Optional Compact Arithmetic Calculator */}
          {showCalculator && activeQuestion.subject === 'math' && (
            <div className="border-b border-[#EDE4D8] bg-[#F0F7FF] px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <label
                  htmlFor="learn-calc-input"
                  className="text-xs font-bold text-[#1A3A78] shrink-0"
                >
                  Calc
                </label>
                <input
                  id="learn-calc-input"
                  type="text"
                  value={calcExpr}
                  onChange={(e) => setCalcExpr(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCalcEvaluate();
                  }}
                  placeholder="e.g. (12.5 * 4) / 5"
                  className="min-h-[40px] flex-1 min-w-[160px] rounded-xl border border-[#9FC8FA] bg-white px-3 py-1.5 font-mono text-sm text-[#26234C] focus:border-[#2563EB] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCalcEvaluate}
                  className="min-h-[40px] rounded-xl bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  =
                </button>
                {calcResult && (
                  <span className="math-expr text-sm font-bold tabular-nums text-[#1A3A78]">
                    {calcResult}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowCalculator(false)}
                  aria-label="Close calculator"
                  className="ml-auto inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#4B4E6D] hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Question Body: Split on desktop when passage/table present, single column on mobile */}
          <div
            className={`grid grid-cols-1 ${
              activeQuestion.passage || activeQuestion.visualSpec
                ? 'lg:grid-cols-2 lg:divide-x lg:divide-[#EDE4D8]'
                : ''
            }`}
          >
            {(activeQuestion.passage || activeQuestion.visualSpec) && (
              <div className="p-5 sm:p-7 space-y-4 bg-[#FFFDF9]">
                {activeQuestion.passage && (
                  <div className="max-w-prose text-[15px] leading-[1.7] text-[#26234C]">
                    <MathText text={activeQuestion.passage} />
                  </div>
                )}
                {activeQuestion.visualSpec && (
                  <VisualDataTable spec={activeQuestion.visualSpec} />
                )}
              </div>
            )}

            <div className="p-5 sm:p-7 space-y-5">
              {/* Progress index + Question Stem */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#6C6E8A] tabular-nums">
                  <span>
                    Question {safeIndex + 1} of {filteredQuestions.length}
                  </span>
                  {activeQuestion.format === 'multiple_choice' && (
                    <button
                      type="button"
                      aria-pressed={eliminatorMode}
                      onClick={() => setEliminatorMode((prev) => !prev)}
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        eliminatorMode
                          ? 'bg-[#F0EBFF] text-[#352275]'
                          : 'text-[#6C6E8A] hover:bg-[#F5EFE6] hover:text-[#26234C]'
                      }`}
                    >
                      <Strikethrough className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Eliminator</span>
                    </button>
                  )}
                </div>

                <div className="text-[16px] font-medium leading-[1.6] text-[#26234C]">
                  <MathText text={activeQuestion.questionText} />
                </div>
              </div>

              {/* Answer Input: MCQ or Math SPR */}
              {activeQuestion.format === 'multiple_choice' &&
              activeQuestion.options ? (
                <div className="space-y-2.5">
                  {(['A', 'B', 'C', 'D'] as const).map((key) => {
                    const text = activeQuestion.options?.[key];
                    if (text === undefined) return null;
                    const isSelected = selectedChoice === key;
                    const isEliminated = Boolean(eliminatedMap[key]);
                    const isCorrectKey =
                      isCurrentSubmitted && key === activeQuestion.correctAnswer;
                    const isWrongPicked =
                      isCurrentSubmitted &&
                      isSelected &&
                      key !== activeQuestion.correctAnswer;

                    let cardCls =
                      'border-[#DFD5C8] bg-[#FFFFFF] hover:border-[#6344C6] text-[#26234C]';
                    if (isCorrectKey) {
                      cardCls =
                        'border-[#15805D] bg-[#E6FBF3] text-[#0F4C3A]';
                    } else if (isWrongPicked) {
                      cardCls =
                        'border-[#C24D2C] bg-[#FFECE4] text-[#6B2714]';
                    } else if (isSelected) {
                      cardCls =
                        'border-[#6344C6] bg-[#F0EBFF] text-[#352275]';
                    } else if (isEliminated) {
                      cardCls =
                        'border-[#EDE4D8] bg-[#FAF6F0] text-[#8E89A3] opacity-65';
                    }

                    return (
                      <div key={key} className="flex items-stretch gap-2">
                        <button
                          type="button"
                          disabled={isCurrentSubmitted}
                          onClick={() => {
                            if (isCurrentSubmitted) return;
                            setEliminatedMap((prev) => ({
                              ...prev,
                              [key]: false,
                            }));
                            setSelectedChoice(key);
                          }}
                          className={`flex min-h-[50px] flex-1 items-start gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${cardCls}`}
                        >
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                            {key}
                          </span>
                          <span
                            className={`flex-1 text-left text-sm leading-relaxed ${
                              isEliminated && !isCurrentSubmitted
                                ? 'line-through'
                                : ''
                            }`}
                          >
                            <MathText inline text={text} />
                          </span>
                          {isCorrectKey && (
                            <CheckCircle2
                              className="mt-0.5 h-5 w-5 shrink-0 text-[#15805D]"
                              aria-hidden="true"
                            />
                          )}
                          {isWrongPicked && (
                            <XCircle
                              className="mt-0.5 h-5 w-5 shrink-0 text-[#C24D2C]"
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        {eliminatorMode && !isCurrentSubmitted && (
                          <button
                            type="button"
                            aria-label={
                              isEliminated
                                ? `Restore choice ${key}`
                                : `Eliminate choice ${key}`
                            }
                            onClick={() => handleToggleEliminate(key)}
                            className={`min-h-[44px] w-11 shrink-0 rounded-xl border text-xs font-bold transition-colors ${
                              isEliminated
                                ? 'border-[#6344C6] bg-[#F0EBFF] text-[#352275]'
                                : 'border-[#EDE4D8] bg-white text-[#6C6E8A] hover:border-[#6344C6]'
                            }`}
                          >
                            {isEliminated ? '↺' : '×'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2 rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4">
                  <label
                    htmlFor="learn-spr-input"
                    className="block text-xs font-bold text-[#4B4E6D]"
                  >
                    Enter your answer (integer, decimal, or fraction like 3/4)
                  </label>
                  <input
                    id="learn-spr-input"
                    type="text"
                    disabled={isCurrentSubmitted}
                    value={sprValue}
                    onChange={(e) => setSprValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && currentDraftAnswer && !isCurrentSubmitted) {
                        handleSubmit();
                      }
                    }}
                    placeholder="Type answer here"
                    className="math-expr min-h-[48px] w-full max-w-[240px] rounded-xl border border-[#DFD5C8] bg-white px-4 py-2 text-base font-bold text-[#26234C] focus:border-[#6344C6] focus:outline-none disabled:opacity-75"
                  />
                  <p className="text-[11px] text-[#6C6E8A]">
                    No $, %, or commas. Mixed numbers should be written as improper fractions (7/2) or decimals (3.5).
                  </p>
                </div>
              )}

              {/* Primary Action Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateQuestion(safeIndex - 1)}
                    disabled={filteredQuestions.length <= 1}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#DFD5C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#26234C] hover:border-[#6344C6] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateQuestion(safeIndex + 1)}
                    disabled={filteredQuestions.length <= 1}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-[#DFD5C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#26234C] hover:border-[#6344C6] disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenTutorForQuestion(
                        stripAnswerKey(activeQuestion),
                        currentDraftAnswer
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#C2B1FA] bg-[#F0EBFF] px-3.5 py-2 text-xs font-semibold text-[#352275] hover:bg-[#E0D6FE]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ask AI Tutor</span>
                  </button>

                  {!isCurrentSubmitted ? (
                    <button
                      type="button"
                      disabled={!currentDraftAnswer}
                      onClick={handleSubmit}
                      className="min-h-[44px] rounded-xl bg-[#6344C6] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#5235B0] disabled:opacity-45"
                    >
                      Submit Answer
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => resetQuestionInput()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#DFD5C8] bg-white px-4 py-2 text-xs font-semibold text-[#26234C] hover:border-[#6344C6]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Retry</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Concise Post-Answer Feedback */}
              {isCurrentSubmitted && submittedState && (
                <div className="space-y-4 border-t border-[#EDE4D8] pt-5">
                  <div
                    className={`rounded-2xl border p-4 ${
                      submittedState.isCorrect
                        ? 'border-[#9ADEC5] bg-[#E6FBF3] text-[#0F4C3A]'
                        : 'border-[#F5B096] bg-[#FFECE4] text-[#6B2714]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-display text-base font-extrabold">
                        {submittedState.isCorrect ? (
                          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <XCircle className="h-5 w-5" aria-hidden="true" />
                        )}
                        <span>
                          {submittedState.isCorrect
                            ? 'Correct!'
                            : `Not quite — Correct answer: ${activeQuestion.correctAnswer}`}
                        </span>
                      </div>
                      <span className="text-xs font-semibold tabular-nums">
                        Your answer: {submittedState.submittedAnswer}
                      </span>
                    </div>

                    {!submittedState.isCorrect &&
                      activeQuestion.mistakeExplanation && (
                        <div className="mt-2 text-xs leading-relaxed">
                          <MathText
                            inline
                            text={activeQuestion.mistakeExplanation}
                          />
                        </div>
                      )}
                  </div>

                  {/* Why Correct */}
                  <div className="space-y-2 rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4">
                    <div className="text-xs font-bold text-[#15805D]">
                      Why {activeQuestion.correctAnswer} is correct
                    </div>
                    <ol className="space-y-2 text-sm leading-relaxed text-[#26234C]">
                      {activeQuestion.solutionSteps.map((st, idx) => (
                        <li key={idx}>
                          <span className="font-bold text-[#26234C]">
                            {idx + 1}. {st.title}:{' '}
                          </span>
                          <MathText inline text={st.explanation} />
                          {st.expression && (
                            <span className="math-expr ml-1.5 font-semibold text-[#1A3A78]">
                              <MathText inline text={st.expression} />
                            </span>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Why Other Choices Are Wrong (MCQ) */}
                  {activeQuestion.format === 'multiple_choice' &&
                    Object.keys(activeQuestion.distractorExplanations).length >
                      0 && (
                      <div className="space-y-2 rounded-2xl border border-[#EDE4D8] bg-white p-4">
                        <div className="text-xs font-bold text-[#4B4E6D]">
                          Why the other options are wrong
                        </div>
                        <ul className="space-y-1.5 text-xs leading-relaxed text-[#4B4E6D]">
                          {(['A', 'B', 'C', 'D'] as const)
                            .filter(
                              (k) =>
                                k !== activeQuestion.correctAnswer &&
                                Boolean(activeQuestion.distractorExplanations[k])
                            )
                            .map((k) => (
                              <li key={k}>
                                <strong className="text-[#26234C]">{k}:</strong>{' '}
                                <MathText
                                  inline
                                  text={activeQuestion.distractorExplanations[k]}
                                />
                              </li>
                            ))}
                        </ul>
                      </div>
                    )}

                  {/* Concept Summary & SAT Strategy */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1 rounded-2xl border border-[#9FC8FA] bg-[#F0F7FF] p-4">
                      <div className="text-xs font-bold text-[#1D4ED8]">
                        Concept Summary
                      </div>
                      <div className="text-xs leading-relaxed text-[#1A3A78]">
                        <MathText
                          inline
                          text={activeQuestion.conceptSummary}
                        />
                      </div>
                    </div>
                    <div className="space-y-1 rounded-2xl border border-[#F3D27A] bg-[#FFFBEB] p-4">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#B4690E]">
                        <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>SAT Strategy</span>
                      </div>
                      <div className="text-xs leading-relaxed text-[#5C3806]">
                        <MathText inline text={activeQuestion.satStrategy} />
                      </div>
                    </div>
                  </div>

                  {/* Difficulty Progression Nudge */}
                  {skillRecForActive && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EDE4D8] bg-[#FFF9F2] px-4 py-3 text-xs text-[#4B4E6D]">
                      <span>{skillRecForActive.reason}</span>
                      {skillRecForActive.difficulty !==
                        activeQuestion.learnDifficulty && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectDifficulty(skillRecForActive.difficulty)
                          }
                          className="font-bold text-[#6344C6] hover:underline whitespace-nowrap"
                        >
                          Switch to{' '}
                          {getLearnDifficultyMeta(skillRecForActive.difficulty).label}{' '}
                          →
                        </button>
                      )}
                    </div>
                  )}

                  {/* Contextual Foundations Lab Prerequisite Card (ONLY after repeated misses) */}
                  {foundationGapPrompt && (
                    <div className="rounded-2xl border border-[#9ADEC5] bg-[#E6FBF3] p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F766E]">
                            <Brain className="h-4 w-4" aria-hidden="true" />
                            <span>
                              Prerequisite Review ·{' '}
                              {foundationGapPrompt.triggerLabel}
                            </span>
                          </div>
                          <div className="font-display text-sm font-extrabold text-[#0F4C3A]">
                            Refresh {foundationGapPrompt.prerequisiteName} in Foundations Lab
                          </div>
                          <p className="text-xs leading-relaxed text-[#15634B]">
                            {foundationGapPrompt.reason}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onOpenFoundationLab(
                              foundationGapPrompt.prerequisiteSkillId,
                              buildReturnContext()
                            )
                          }
                          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#15805D] px-4 py-2 text-xs font-bold text-white hover:bg-[#10664A]"
                        >
                          <span>Open in Foundations Lab</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <MathFormulaModal
        open={showReferenceSheet}
        onClose={() => setShowReferenceSheet(false)}
      />
    </div>
  );
}
