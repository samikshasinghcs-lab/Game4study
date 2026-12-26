import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { DOMAINS } from '../data/curriculum.ts';
import { getDiagnosticQuestionById } from '../data/diagnosticBank/index.ts';
import {
  EXAM_MODULE_SPECS,
  TOTAL_EXAM_QUESTIONS,
  clearExamSession,
  computeRemainingSeconds,
  loadExamSession,
} from '../lib/diagnosticEngine.ts';
import {
  DAILY_MINUTES_PRESETS,
  TARGET_SCORE_PRESETS,
  TIMELINE_PRESETS_MONTHS,
  analyzeDiagnosticResults,
  assessFeasibility,
  clampTargetScore,
  generatePersonalizedStudyPlan,
  getDomainWorld,
  splitTargetScore,
} from '../lib/studyPlan.ts';
import { FullSatExam } from './FullSatExam.tsx';
import { MathText } from './MathText.tsx';
import { ShikoAvatar } from './ShikoCompanion.tsx';
import { useShiko } from '../context/ShikoContext.tsx';
import type {
  DiagnosticSessionState,
  DiagnosticSnapshot,
  FullExamStage,
  GeneratedStudyPlan,
  QuestionItem,
  StudentState,
} from '../types/sat.ts';

interface OnboardingFlowProps {
  state: StudentState;
  allQuestions: QuestionItem[];
  onComplete: (payload: {
    snapshot: DiagnosticSnapshot;
    targetScore: number;
    targetMath: number;
    targetRw: number;
    timelineWeeks: number;
    dailyMinutes: number;
    studyPlan: GeneratedStudyPlan;
  }) => void;
  onSkipToDashboard: () => void;
}

const FEASIBILITY_STYLES: Record<string, { bg: string; border: string; text: string; label: string }> = {
  realistic: { bg: 'bg-[#E6FBF3]', border: 'border-[#9ADEC5]', text: 'text-[#0F4C3A]', label: 'Realistic pace' },
  ambitious: { bg: 'bg-[#FFF7D6]', border: 'border-[#F3D27A]', text: 'text-[#5C3806]', label: 'Ambitious pace' },
  very_ambitious: { bg: 'bg-[#FFECE4]', border: 'border-[#F5B096]', text: 'text-[#6B2714]', label: 'Very ambitious' },
  extreme: { bg: 'bg-[#FFE4E6]', border: 'border-[#FDA4AF]', text: 'text-[#881337]', label: 'Extreme sprint' },
};

function formatResumeStage(stage: FullExamStage): string {
  if (stage === 'rw1') return EXAM_MODULE_SPECS.rw1.shortLabel;
  if (stage === 'rw_transition') return 'RW Module 2 Transition';
  if (stage === 'rw2') return EXAM_MODULE_SPECS.rw2.shortLabel;
  if (stage === 'break') return 'Scheduled 10-Min Break';
  if (stage === 'math1') return EXAM_MODULE_SPECS.math1.shortLabel;
  if (stage === 'math_transition') return 'Math Module 2 Transition';
  return EXAM_MODULE_SPECS.math2.shortLabel;
}

function formatClockBrief(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function OnboardingFlow({
  state,
  allQuestions,
  onComplete,
  onSkipToDashboard,
}: OnboardingFlowProps) {
  const shiko = useShiko();
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);

  // Saved session resume support
  const [savedSession, setSavedSession] = useState<DiagnosticSessionState | null>(null);
  const [activeResumeSession, setActiveResumeSession] = useState<DiagnosticSessionState | null>(null);

  // Diagnostic snapshot + review UI state
  const [snapshot, setSnapshot] = useState<DiagnosticSnapshot | null>(state.baselineDiagnostic ?? null);
  const [showReview, setShowReview] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed' | 'correct'>('missed');

  // Target, Timeline, Availability
  const [targetScore, setTargetScore] = useState<number>(state.targetScore || 1450);
  const [targetInputText, setTargetInputText] = useState<string>(String(state.targetScore || 1450));
  const [timelineWeeks, setTimelineWeeks] = useState<number>(state.timelineWeeks || 20);
  const [dailyMinutes, setDailyMinutes] = useState<number>(state.dailyMinutes || 60);
  const [planTab, setPlanTab] = useState<'phases' | 'monthly' | 'weekly' | 'daily' | 'skills'>('phases');

  useEffect(() => {
    setSavedSession(loadExamSession('diagnostic'));
  }, [step]);

  const baselineMath = snapshot?.estimatedMathScore ?? 520;
  const baselineRw = snapshot?.estimatedRwScore ?? 540;
  const baselineTotal = baselineMath + baselineRw;
  const splitTargets = useMemo(
    () => splitTargetScore(targetScore, baselineMath, baselineRw),
    [targetScore, baselineMath, baselineRw]
  );

  const feasibility = useMemo(
    () =>
      assessFeasibility({
        currentScore: baselineTotal,
        targetScore: splitTargets.targetTotal,
        timelineWeeks,
        dailyMinutes,
      }),
    [baselineTotal, splitTargets.targetTotal, timelineWeeks, dailyMinutes]
  );

  const generatedPlan = useMemo(
    () =>
      generatePersonalizedStudyPlan({
        baselineMath,
        baselineRw,
        targetScore: splitTargets.targetTotal,
        timelineWeeks,
        dailyMinutes,
        weakestDomains: snapshot?.weakestDomains ?? [],
        prioritySkills: snapshot?.prioritySkills ?? [],
        masteryMap: state.mastery,
        reason: 'Initial personalized roadmap',
      }),
    [baselineMath, baselineRw, splitTargets.targetTotal, timelineWeeks, dailyMinutes, snapshot, state.mastery]
  );

  const handleSetTarget = (val: number) => {
    const clamped = clampTargetScore(val);
    setTargetScore(clamped);
    setTargetInputText(String(clamped));
  };

  const handleStartFresh = () => {
    clearExamSession('diagnostic');
    setSavedSession(null);
    setActiveResumeSession(null);
    setStep(1);
    shiko.curious('Take steady breaths! I’ll tuck away while each timed module runs.');
  };

  const handleResume = () => {
    if (!savedSession) return;
    setActiveResumeSession(savedSession);
    setStep(1);
  };

  // Step 1 gets the full distraction-free viewport with zero outer padding or ribbon
  if (step === 1) {
    return (
      <FullSatExam
        mode="diagnostic"
        initialSession={activeResumeSession}
        onComplete={(snap) => {
          clearExamSession('diagnostic');
          setSavedSession(null);
          setActiveResumeSession(null);
          setSnapshot(snap);
          setStep(2);
          shiko.celebrate('Full adaptive diagnostic complete! Here is your detailed baseline report.');
        }}
        onExit={() => {
          setSavedSession(loadExamSession('diagnostic'));
          setStep(0);
        }}
      />
    );
  }

  const savedAnsweredCount = savedSession
    ? Object.values(savedSession.answers).filter((v) => v.trim() !== '').length
    : 0;
  const savedRemainingSec = savedSession
    ? computeRemainingSeconds(savedSession.moduleEndsAtMs)
    : 0;

  return (
    <div
      className={`min-h-screen bg-[#FFF9F2] px-4 py-8 text-[#26234C] sm:px-6 lg:px-8 ${
        step === 0 ? 'flex items-center justify-center' : ''
      }`}
    >
      <div className="mx-auto w-full max-w-4xl">
        {/* Progress ribbon */}
        {step > 0 && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EDE4D8] bg-white px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#352275]">
              <Sparkles className="h-4 w-4 text-[#7C5CE6]" />
              <span>Setup Journey · Step {step} of 5</span>
            </div>
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`h-2 w-8 rounded-full transition-colors ${
                    n <= step ? 'bg-[#6344C6]' : 'bg-[#EDE9FE]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 0: Warm Welcome with Shiko */}
        {step === 0 && (
          <section className="relative overflow-hidden rounded-[2rem] border border-[#EDE4D8] bg-gradient-to-br from-[#F4EEFF] via-[#FFF9F2] to-[#E8F4FF] p-8 shadow-[0_18px_48px_-16px_rgba(53,34,117,0.16)] sm:p-12">
            {/* Soft cozy decorative clouds & stars */}
            <svg
              className="pointer-events-none absolute -top-6 right-8 h-32 w-48 opacity-70"
              viewBox="0 0 200 100"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M35 72 H155 C172 72 182 60 178 46 C175 34 162 28 150 32 C144 16 122 12 108 24 C96 10 68 14 62 32 C42 28 24 40 24 56 C24 66 29 72 35 72 Z"
                fill="#FFFFFF"
                fillOpacity="0.85"
              />
              <path d="M170 22 L173 14 L176 22 L184 25 L176 28 L173 36 L170 28 L162 25 Z" fill="#FBBF24" />
              <circle cx="34" cy="24" r="4" fill="#F472B6" />
            </svg>

            <div className="relative z-10 grid grid-cols-1 items-center gap-8 md:grid-cols-[1.2fr_0.8fr]">
              <div>
                <p className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5B45B8]">
                  <Sparkles className="h-3.5 w-3.5" />
                  SAT QUEST · Cozy Adventure
                </p>
                <h1 className="font-display text-3xl font-extrabold leading-tight text-[#26234C] sm:text-4xl">
                  Let’s discover where you stand right now!
                </h1>
                <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4B4E6D]">
                  Ready for a true starting benchmark? Take a full-length, two-stage adaptive Digital SAT
                  diagnostic with 98 original questions across Reading &amp; Writing and Math, then pick
                  your target score (400–1600) and build a study plan around your real schedule.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2.5 text-center sm:max-w-lg">
                  <div className="rounded-2xl border border-[#D8CFFA] bg-white/85 px-3 py-2.5">
                    <div className="font-display text-sm font-extrabold text-[#26234C] tabular-nums">54 Qs</div>
                    <div className="text-[11px] font-semibold text-[#5B45B8]">RW · 2 × 32m</div>
                  </div>
                  <div className="rounded-2xl border border-[#F3D27A] bg-white/85 px-3 py-2.5">
                    <div className="font-display text-sm font-extrabold text-[#26234C] tabular-nums">10 min</div>
                    <div className="text-[11px] font-semibold text-[#8C5A08]">Mid Break</div>
                  </div>
                  <div className="rounded-2xl border border-[#B9DDFB] bg-white/85 px-3 py-2.5">
                    <div className="font-display text-sm font-extrabold text-[#26234C] tabular-nums">44 Qs</div>
                    <div className="text-[11px] font-semibold text-[#0F4C81]">Math · 2 × 35m</div>
                  </div>
                </div>

                {savedSession && (
                  <div className="mt-5 rounded-2xl border border-[#9FC8FA] bg-[#EFF6FF] p-4 text-xs text-[#1A3A78]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold">In-progress diagnostic found</p>
                        <p className="mt-0.5 tabular-nums">
                          {formatResumeStage(savedSession.stage)} · {savedAnsweredCount}/{TOTAL_EXAM_QUESTIONS} answered ·{' '}
                          {savedSession.stage === 'rw_transition' || savedSession.stage === 'math_transition'
                            ? 'Ready to continue'
                            : `${formatClockBrief(savedRemainingSec)} left`}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleResume}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E40AF]"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Resume diagnostic
                        </button>
                        <button
                          type="button"
                          onClick={handleStartFresh}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#9FC8FA] bg-white px-3 py-2 text-xs font-semibold text-[#1A3A78] hover:bg-[#DBEAFE]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Start fresh
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {!savedSession && (
                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#5B45B8] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#4B36A3]"
                    >
                      Start Full Diagnostic (98 Qs)
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSkipToDashboard}
                    className="min-h-[48px] rounded-2xl border border-[#DDD6FE] bg-white/80 px-5 py-3.5 text-sm font-semibold text-[#352275] transition hover:bg-white"
                  >
                    Explore dashboard first
                  </button>
                </div>
                <p className="mt-5 text-xs text-[#6C6E8A]">
                  2h 14m testing time + 10m break · Two-stage adaptive Module 2 · Built-in safe calculator &amp; reference sheet · Auto-saved after every answer
                </p>
              </div>

              <div className="flex flex-col items-center justify-center">
                <div className="relative flex h-52 w-52 items-center justify-center bg-transparent">
                  <ShikoAvatar mood="happy" size={168} showShadow={false} />
                </div>
                <div className="mt-4 rounded-2xl border border-[#EDE4D8] bg-white px-4 py-2 text-center text-xs font-semibold text-[#352275] shadow-sm">
                  Hi! I’m Shiko. You can drag me anywhere on screen!
                </div>
              </div>
            </div>
          </section>
        )}

        {/* STEP 2: Full Diagnostic Results Dashboard */}
        {step === 2 && snapshot && (
          <section className="space-y-5">
            <div className="rounded-[2rem] border border-[#EDE4D8] bg-gradient-to-br from-[#FFF7D6] via-[#FFF9F2] to-[#FCE7F3] p-6 shadow-md sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5B45B8]">
                    {snapshot.isFullLength ? 'Full 98-Question Adaptive Diagnostic Report' : 'Your Starting Map'}
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-extrabold text-[#26234C] sm:text-3xl">
                    Estimated Baseline: <span className="tabular-nums">{snapshot.estimatedTotalScore}</span>{' '}
                    <span className="text-base font-bold text-[#6C6E8A] tabular-nums">/ 1600</span>
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#4B4E6D]">
                    Math {snapshot.estimatedMathScore} · Reading &amp; Writing {snapshot.estimatedRwScore} ·
                    Confidence: <strong className="capitalize">{snapshot.confidenceLevel}</strong> (±{snapshot.confidenceMargin} pts)
                  </p>
                </div>
                <ShikoAvatar mood="celebrate" size={90} />
              </div>

              {(snapshot.rwModule2Route || snapshot.mathModule2Route) && (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#D8CFFA] bg-white/90 p-4 text-xs">
                    <p className="font-bold text-[#352275]">Reading &amp; Writing Adaptive Path</p>
                    <p className="mt-1 text-[#26234C] tabular-nums">
                      Module 1: <strong>{snapshot.rwModule1Correct ?? 0}/{snapshot.rwModule1Total ?? 27}</strong> → Routed to{' '}
                      <strong>{snapshot.rwModule2Route === 'higher' ? 'Module 2B (Higher)' : 'Module 2A (Standard)'}</strong>{' '}
                      ({snapshot.rwModule2Correct ?? 0}/{snapshot.rwModule2Total ?? 27})
                    </p>
                    {snapshot.rwTheta !== undefined && snapshot.rwSe !== undefined && (
                      <p className="mt-0.5 text-[11px] text-[#6C6E8A] tabular-nums">
                        IRT ability estimate θ = {snapshot.rwTheta.toFixed(2)} (SE = {snapshot.rwSe.toFixed(2)})
                      </p>
                    )}
                  </div>
                  <div className="rounded-2xl border border-[#B9DDFB] bg-white/90 p-4 text-xs">
                    <p className="font-bold text-[#0F4C81]">Math Adaptive Path</p>
                    <p className="mt-1 text-[#26234C] tabular-nums">
                      Module 1: <strong>{snapshot.mathModule1Correct ?? 0}/{snapshot.mathModule1Total ?? 22}</strong> → Routed to{' '}
                      <strong>{snapshot.mathModule2Route === 'higher' ? 'Module 2B (Higher)' : 'Module 2A (Standard)'}</strong>{' '}
                      ({snapshot.mathModule2Correct ?? 0}/{snapshot.mathModule2Total ?? 22})
                    </p>
                    {snapshot.mathTheta !== undefined && snapshot.mathSe !== undefined && (
                      <p className="mt-0.5 text-[11px] text-[#6C6E8A] tabular-nums">
                        IRT ability estimate θ = {snapshot.mathTheta.toFixed(2)} (SE = {snapshot.mathSe.toFixed(2)})
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#EDE4D8] bg-white/90 p-3.5">
                  <p className="text-[11px] font-semibold text-[#6C6E8A]">Correct / Unanswered</p>
                  <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#26234C]">
                    {snapshot.totalCorrect}/{snapshot.totalQuestions}
                    {snapshot.unansweredCount ? (
                      <span className="ml-1 text-xs font-bold text-[#BE123C]">({snapshot.unansweredCount} blank)</span>
                    ) : null}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EDE4D8] bg-white/90 p-3.5">
                  <p className="text-[11px] font-semibold text-[#6C6E8A]">Avg pace</p>
                  <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#26234C]">
                    {snapshot.avgSecondsPerQuestion}s/Q
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EDE4D8] bg-white/90 p-3.5">
                  <p className="text-[11px] font-semibold text-[#6C6E8A]">Rapid answers (&lt;8s)</p>
                  <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#26234C]">
                    {snapshot.rapidGuessCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#EDE4D8] bg-white/90 p-3.5">
                  <p className="text-[11px] font-semibold text-[#6C6E8A]">Slow items (&gt;2m)</p>
                  <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#26234C]">
                    {snapshot.slowItemCount}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6">
                <h3 className="font-display text-base font-bold text-[#26234C]">8-Domain Breakdown</h3>
                <div className="mt-4 space-y-3">
                  {snapshot.domainSummaries.map((d) => {
                    const world = getDomainWorld(d.domainId);
                    return (
                      <div key={d.domainId}>
                        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#26234C]">{d.domainName}</span>
                          <span className="shrink-0 font-bold tabular-nums" style={{ color: world.deepTextHex }}>
                            {d.correct}/{d.total} ({d.accuracyPct}%) · {d.avgSeconds}s/Q
                          </span>
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-[#F5EFE6]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${Math.max(4, d.accuracyPct)}%`, backgroundColor: world.accentHex }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                {snapshot.difficultyBreakdown && snapshot.difficultyBreakdown.length > 0 && (
                  <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6">
                    <h3 className="font-display text-base font-bold text-[#26234C]">Performance by Difficulty</h3>
                    <div className="mt-3 space-y-3">
                      {snapshot.difficultyBreakdown.map((tier) => {
                        const color =
                          tier.difficulty === 'easy'
                            ? '#147A46'
                            : tier.difficulty === 'medium'
                            ? '#1D4ED8'
                            : '#5B45B8';
                        return (
                          <div key={tier.difficulty}>
                            <div className="mb-1 flex items-center justify-between text-xs">
                              <span className="font-bold capitalize text-[#26234C]">{tier.difficulty}</span>
                              <span className="tabular-nums font-bold text-[#4B4E6D]">
                                {tier.correct}/{tier.total} ({tier.accuracyPct}%)
                              </span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-full bg-[#F5EFE6]">
                              <div
                                className="h-full rounded-full"
                                style={{ width: `${Math.max(4, tier.accuracyPct)}%`, backgroundColor: color }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6">
                  <h3 className="font-display text-base font-bold text-[#26234C]">Strengths &amp; Priority Gaps</h3>
                  <div className="mt-3 space-y-2 text-xs leading-relaxed text-[#4B4E6D]">
                    <p>
                      <strong className="text-[#0F7657]">Strongest areas:</strong>{' '}
                      {snapshot.strongestDomains.length > 0
                        ? snapshot.strongestDomains.map((id) => DOMAINS.find((d) => d.id === id)?.shortName ?? id).join(', ')
                        : 'Still warming up — we’ll build steady roots together!'}
                    </p>
                    <p>
                      <strong className="text-[#B8336F]">Focus first:</strong>{' '}
                      {snapshot.weakestDomains.map((id) => DOMAINS.find((d) => d.id === id)?.shortName ?? id).join(', ')}
                    </p>
                    {snapshot.topMisconceptions.length > 0 && (
                      <p>
                        <strong className="text-[#5B45B8]">Patterns spotted:</strong>{' '}
                        {snapshot.topMisconceptions.map((m) => m.tag.replace(/_/g, ' ')).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {snapshot.foundationsRecommendations && snapshot.foundationsRecommendations.length > 0 && (
              <div className="rounded-3xl border border-[#F3D27A] bg-[#FFFBEB] p-6">
                <h3 className="font-display text-base font-bold text-[#5C3806]">
                  Optional Foundations Lab Recommendations
                </h3>
                <p className="mt-1 text-xs text-[#7C4D0E]">
                  These prerequisite modules are kept separate from the Digital SAT exam. Based on missed patterns in your baseline, brushing up on these can speed up your SAT progress:
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {snapshot.foundationsRecommendations.map((rec) => (
                    <div key={`${rec.skillId}-${rec.title}`} className="rounded-2xl border border-[#F5DF9A] bg-white p-4 text-xs">
                      <p className="font-bold text-[#26234C]">{rec.title}</p>
                      <p className="mt-1 text-[#4B4E6D]">{rec.reason}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-3xl border border-[#BFDBFE] bg-[#EFF6FF] p-5 text-xs leading-relaxed text-[#1A3A78]">
              <div className="mb-1.5 flex items-center gap-1.5 font-bold">
                <Info className="h-4 w-4" />
                Honest Scoring &amp; Methodology Note
              </div>
              {snapshot.methodologyNote && <p className="mb-2">{snapshot.methodologyNote}</p>}
              <p>{snapshot.honestNote}</p>
              <p className="mt-2 font-semibold">{snapshot.bluebookNote}</p>
            </div>

            {snapshot.responseRecords && snapshot.responseRecords.length > 0 && (
              <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6">
                <button
                  type="button"
                  onClick={() => setShowReview((v) => !v)}
                  className="flex w-full items-center justify-between text-left"
                >
                  <div>
                    <h3 className="font-display text-base font-bold text-[#26234C]">
                      Post-Exam Solution Review ({snapshot.responseRecords.length} items)
                    </h3>
                    <p className="mt-0.5 text-xs text-[#6C6E8A]">
                      Solutions and distractor notes are only unlocked after completing the exam.
                    </p>
                  </div>
                  {showReview ? (
                    <ChevronUp className="h-5 w-5 text-[#5B45B8]" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-[#5B45B8]" />
                  )}
                </button>

                {showReview && (
                  <div className="mt-4 space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          ['missed', 'Missed Only'],
                          ['correct', 'Correct Only'],
                          ['all', 'All Items'],
                        ] as const
                      ).map(([fKey, label]) => (
                        <button
                          key={fKey}
                          type="button"
                          onClick={() => setReviewFilter(fKey)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                            reviewFilter === fKey
                              ? 'bg-[#5B45B8] text-white'
                              : 'border border-[#EDE4D8] bg-[#FFFBF6] text-[#4B4E6D] hover:bg-[#F5F3FF]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
                      {snapshot.responseRecords
                        .filter((rec) =>
                          reviewFilter === 'all'
                            ? true
                            : reviewFilter === 'missed'
                            ? !rec.isCorrect
                            : rec.isCorrect
                        )
                        .map((rec) => {
                          const q = getDiagnosticQuestionById(rec.questionId);
                          if (!q) return null;
                          const domName = DOMAINS.find((d) => d.id === q.domainId)?.shortName ?? q.domainId;
                          return (
                            <div
                              key={rec.questionId}
                              className={`rounded-2xl border p-4 text-xs ${
                                rec.isCorrect
                                  ? 'border-[#BCE9CF] bg-[#F4FDF7]'
                                  : 'border-[#F3B6C6] bg-[#FFF7F9]'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 font-bold">
                                  {rec.isCorrect ? (
                                    <CheckCircle2 className="h-4 w-4 text-[#147A46]" />
                                  ) : (
                                    <XCircle className="h-4 w-4 text-[#BE123C]" />
                                  )}
                                  <span className="text-[#26234C]">{q.id} · {domName}</span>
                                </div>
                                <span className="tabular-nums text-[#6C6E8A]">
                                  {rec.responseTimeSeconds}s · Your answer:{' '}
                                  <strong className="text-[#26234C]">{rec.submittedAnswer || 'Blank'}</strong> · Key:{' '}
                                  <strong className="text-[#147A46]">{q.correctAnswer}</strong>
                                </span>
                              </div>
                              <div className="mt-2 font-medium text-[#26234C]">
                                <MathText text={q.questionText} />
                              </div>
                              {q.solutionSteps.length > 0 && (
                                <ol className="mt-2 list-decimal space-y-1 pl-4 text-[#4B4E6D]">
                                  {q.solutionSteps.map((s, sIdx) => (
                                    <li key={sIdx}>
                                      <strong className="text-[#26234C]">{s.title}:</strong>{' '}
                                      <MathText text={s.explanation} />
                                    </li>
                                  ))}
                                </ol>
                              )}
                              {!rec.isCorrect &&
                                rec.submittedAnswer &&
                                q.distractorExplanations[rec.submittedAnswer] && (
                                  <p className="mt-2 rounded-xl bg-white/80 p-2.5 text-[#9F1239]">
                                    <strong>Why choice {rec.submittedAnswer} is a trap:</strong>{' '}
                                    {q.distractorExplanations[rec.submittedAnswer]}
                                  </p>
                                )}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setStep(3);
                  shiko.excited('Pick any goal between 400 and 1600 — whatever fits your dreams!');
                }}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#5B45B8] px-6 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#4B36A3]"
              >
                Choose my target score
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 3: Target Score Selection */}
        {step === 3 && (
          <section className="rounded-[2rem] border border-[#EDE4D8] bg-white p-6 shadow-md sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#5B45B8]">Target Score</p>
                <h2 className="font-display mt-1 text-2xl font-extrabold text-[#26234C]">
                  What SAT score are you aiming for?
                </h2>
                <p className="mt-1 text-sm text-[#4B4E6D]">
                  Enter any number between 400 and 1600 — every goal gets a custom plan.
                </p>
              </div>
              <Target className="h-9 w-9 text-[#B8336F]" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4 rounded-3xl border border-[#EDE4D8] bg-[#FFFBF6] p-5">
              <div>
                <label htmlFor="target-score-number" className="block text-xs font-semibold text-[#6C6E8A]">
                  Your target (400–1600)
                </label>
                <input
                  id="target-score-number"
                  type="number"
                  min={400}
                  max={1600}
                  value={targetInputText}
                  onChange={(e) => {
                    setTargetInputText(e.target.value);
                    const n = Number(e.target.value);
                    if (Number.isFinite(n) && n >= 400 && n <= 1600) {
                      setTargetScore(Math.round(n));
                    }
                  }}
                  onBlur={() => handleSetTarget(Number(targetInputText))}
                  className="tabular-nums mt-1 w-36 rounded-2xl border-2 border-[#DDD6FE] bg-white px-4 py-2 font-display text-2xl font-extrabold text-[#26234C] focus:border-[#5B45B8] focus:outline-none"
                />
              </div>
              <div className="min-w-[200px] flex-1">
                <input
                  type="range"
                  min={400}
                  max={1600}
                  step={10}
                  value={targetScore}
                  aria-label="Target score slider"
                  onChange={(e) => handleSetTarget(Number(e.target.value))}
                  className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-[#EDE9FE] accent-[#5B45B8]"
                />
                <div className="mt-2 flex justify-between text-xs font-medium text-[#6C6E8A]">
                  <span>400</span>
                  <span>Math {splitTargets.targetMath} + RW {splitTargets.targetRw}</span>
                  <span>1600</span>
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {TARGET_SCORE_PRESETS.map((p) => {
                const active = targetScore === p.score;
                return (
                  <button
                    key={p.score}
                    type="button"
                    onClick={() => handleSetTarget(p.score)}
                    className={`rounded-2xl border-2 px-4 py-3 text-left transition ${
                      active
                        ? 'border-[#5B45B8] bg-[#F4EEFF] text-[#26234C]'
                        : 'border-[#EDE4D8] bg-[#FFFDFB] text-[#4B4E6D] hover:border-[#C4B5FD]'
                    }`}
                  >
                    <p className="tabular-nums font-display text-lg font-extrabold text-[#26234C]">
                      {p.score}
                    </p>
                    <p className="text-xs">{p.label}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-[#F2EAE0] pt-5">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDE4D8] px-4 py-2.5 text-xs font-semibold text-[#4B4E6D] hover:bg-[#FFF5E9]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#5B45B8] px-6 py-3 text-sm font-bold text-white hover:bg-[#4B36A3]"
              >
                Set timeline &amp; daily time
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 4: Flexible Timeline & Daily Availability */}
        {step === 4 && (
          <section className="rounded-[2rem] border border-[#EDE4D8] bg-white p-6 shadow-md sm:p-8">
            <p className="text-xs font-bold uppercase tracking-wider text-[#5B45B8]">
              Schedule &amp; Feasibility
            </p>
            <h2 className="font-display mt-1 text-2xl font-extrabold text-[#26234C]">
              How much time do you have?
            </h2>

            <div className="mt-6">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#26234C]">
                <Calendar className="h-4 w-4 text-[#1D4ED8]" />
                Preparation timeline
              </div>
              <div className="flex flex-wrap gap-2">
                {TIMELINE_PRESETS_MONTHS.map((m) => {
                  const weeks = m * 4;
                  const active = timelineWeeks === weeks;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTimelineWeeks(weeks)}
                      className={`rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-[#1D4ED8] bg-[#E8F4FF] text-[#1A3A78]'
                          : 'border-[#EDE4D8] bg-[#FFFDFB] text-[#4B4E6D] hover:border-[#9FC8FA]'
                      }`}
                    >
                      {m} {m === 1 ? 'month' : 'months'}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-3 text-xs text-[#4B4E6D]">
                <label htmlFor="custom-weeks" className="font-semibold">
                  Or custom weeks:
                </label>
                <input
                  id="custom-weeks"
                  type="number"
                  min={1}
                  max={52}
                  value={timelineWeeks}
                  onChange={(e) => setTimelineWeeks(Math.max(1, Math.min(52, Number(e.target.value) || 1)))}
                  className="tabular-nums w-20 rounded-xl border border-[#DDD6FE] bg-[#FFFDFB] px-3 py-1.5 font-bold text-[#26234C]"
                />
                <span>weeks</span>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#26234C]">
                <Clock className="h-4 w-4 text-[#0F7657]" />
                Daily study time
              </div>
              <div className="flex flex-wrap gap-2">
                {DAILY_MINUTES_PRESETS.map((p) => {
                  const active = dailyMinutes === p.minutes;
                  return (
                    <button
                      key={p.minutes}
                      type="button"
                      onClick={() => setDailyMinutes(p.minutes)}
                      className={`rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'border-[#0F7657] bg-[#E6FBF3] text-[#0F4C3A]'
                          : 'border-[#EDE4D8] bg-[#FFFDFB] text-[#4B4E6D] hover:border-[#9ADEC5]'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-3 text-xs text-[#4B4E6D]">
                <label htmlFor="custom-mins" className="font-semibold">
                  Or custom minutes/day:
                </label>
                <input
                  id="custom-mins"
                  type="number"
                  min={15}
                  max={480}
                  step={5}
                  value={dailyMinutes}
                  onChange={(e) => setDailyMinutes(Math.max(15, Math.min(480, Number(e.target.value) || 15)))}
                  className="tabular-nums w-20 rounded-xl border border-[#DDD6FE] bg-[#FFFDFB] px-3 py-1.5 font-bold text-[#26234C]"
                />
                <span>min/day</span>
              </div>
            </div>

            {/* Live Honest Feasibility Card */}
            {(() => {
              const st = FEASIBILITY_STYLES[feasibility.level] ?? FEASIBILITY_STYLES.realistic;
              return (
                <div className={`mt-6 rounded-3xl border ${st.border} ${st.bg} p-5 ${st.text}`}>
                  <div className="flex items-start gap-3">
                    {feasibility.level === 'realistic' ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                    )}
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider">
                        {st.label} · ~{feasibility.totalStudyHours} study hours planned
                      </p>
                      <h3 className="font-display mt-1 text-base font-bold">{feasibility.headline}</h3>
                      <p className="mt-1 text-xs leading-relaxed">{feasibility.explanation}</p>
                      <p className="mt-2 text-xs font-semibold">{feasibility.recommendation}</p>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="mt-8 flex items-center justify-between border-t border-[#F2EAE0] pt-5">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDE4D8] px-4 py-2.5 text-xs font-semibold text-[#4B4E6D] hover:bg-[#FFF5E9]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep(5);
                  shiko.celebrate('Your custom study roadmap is ready! You can adjust it anytime.');
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#5B45B8] px-6 py-3 text-sm font-bold text-white hover:bg-[#4B36A3]"
              >
                Preview my study plan
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}

        {/* STEP 5: Multi-Level Personalized Study Plan Reveal */}
        {step === 5 && (
          <section className="space-y-5">
            <div className="rounded-[2rem] border border-[#EDE4D8] bg-gradient-to-br from-[#E8F4FF] via-[#FFF9F2] to-[#E6FBF3] p-6 shadow-md sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5B45B8]">
                    Your Personalized SAT QUEST Plan
                  </p>
                  <h2 className="font-display mt-1 text-2xl font-extrabold text-[#26234C]">
                    <span className="tabular-nums">{baselineTotal}</span> →{' '}
                    <span className="tabular-nums">{splitTargets.targetTotal}</span> in{' '}
                    {timelineWeeks} weeks
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#4B4E6D]">
                    {dailyMinutes} min/day · Math target {splitTargets.targetMath} · RW target{' '}
                    {splitTargets.targetRw} · Editable anytime without losing your baseline
                  </p>
                </div>
                <ShikoAvatar mood="happy" size={82} />
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {(
                  [
                    ['phases', 'Roadmap Phases'],
                    ['monthly', 'Monthly Milestones'],
                    ['weekly', 'Weekly Plan'],
                    ['daily', 'Daily Blocks'],
                    ['skills', 'Skill Order'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPlanTab(key)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      planTab === key
                        ? 'bg-[#5B45B8] text-white'
                        : 'border border-[#EDE4D8] bg-white text-[#4B4E6D] hover:bg-[#F5F3FF]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6">
              {planTab === 'phases' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {generatedPlan.overallPhases.map((p) => (
                    <div key={p.phaseIndex} className="rounded-2xl border border-[#EDE4D8] bg-[#FFFBF6] p-4">
                      <p className="text-xs font-bold text-[#5B45B8]">
                        Phase {p.phaseIndex} · {p.weeksLabel}
                      </p>
                      <h3 className="font-display mt-1 text-base font-bold text-[#26234C]">{p.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B4E6D]">{p.goal}</p>
                    </div>
                  ))}
                </div>
              )}

              {planTab === 'monthly' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {generatedPlan.monthlyMilestones.map((m) => (
                    <div key={m.monthNumber} className="rounded-2xl border border-[#EDE4D8] bg-[#FFFBF6] p-4">
                      <p className="text-xs font-bold text-[#1D4ED8]">{m.label}</p>
                      <p className="mt-1 font-display text-sm font-bold text-[#26234C]">{m.focusSummary}</p>
                      <p className="mt-1 text-xs text-[#4B4E6D]">{m.checkpoint}</p>
                    </div>
                  ))}
                </div>
              )}

              {planTab === 'weekly' && (
                <div className="max-h-[340px] space-y-2.5 overflow-y-auto pr-1">
                  {generatedPlan.weeklyPlan.map((w) => (
                    <div key={w.weekNumber} className="rounded-2xl border border-[#EDE4D8] bg-[#FFFBF6] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#26234C]">
                          Week {w.weekNumber} · {w.phaseTitle}
                        </span>
                        <span className="text-xs font-medium text-[#6C6E8A]">{w.monthLabel}</span>
                      </div>
                      <ul className="mt-2 space-y-1 text-xs text-[#4B4E6D]">
                        {w.objectives.map((o) => (
                          <li key={o}>• {o}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {planTab === 'daily' && (
                <div className="space-y-2.5">
                  {generatedPlan.dailySchedule.map((block) => (
                    <div
                      key={block.label}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EDE4D8] bg-[#FFFBF6] px-4 py-3"
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-[#26234C]">{block.label}</p>
                        <p className="text-xs text-[#4B4E6D]">{block.description}</p>
                      </div>
                      <span className="tabular-nums rounded-xl bg-[#EDE9FE] px-3 py-1 text-xs font-bold text-[#352275]">
                        {block.minutes} min
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {planTab === 'skills' && (
                <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {generatedPlan.skillProgression.slice(0, 14).map((s) => (
                    <div
                      key={s.skillId}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#EDE4D8] bg-[#FFFBF6] px-4 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#5B45B8]">{s.order}.</span>{' '}
                        <span className="font-bold text-[#26234C]">{s.skillName}</span>
                        <p className="mt-0.5 text-[#6C6E8A]">{s.reason}</p>
                      </div>
                      <span className="capitalize text-[#4B4E6D]">{s.priority.replace('_', ' ')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDE4D8] bg-white px-4 py-2.5 text-xs font-semibold text-[#4B4E6D] hover:bg-[#FFF5E9]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Adjust timeline
              </button>
              <button
                type="button"
                onClick={() => {
                  clearExamSession('diagnostic');
                  const snap: DiagnosticSnapshot =
                    snapshot ??
                    analyzeDiagnosticResults({
                      responses: [],
                      questions: allQuestions,
                    });
                  onComplete({
                    snapshot: snap,
                    targetScore: splitTargets.targetTotal,
                    targetMath: splitTargets.targetMath,
                    targetRw: splitTargets.targetRw,
                    timelineWeeks,
                    dailyMinutes,
                    studyPlan: generatedPlan,
                  });
                }}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#0F7657] px-6 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#0D6248]"
              >
                <BookOpen className="h-4 w-4" />
                Save plan &amp; enter World Map
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
