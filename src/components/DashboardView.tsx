import {
  ArrowRight,
  BookOpen,
  Brain,
  Calculator,
  Castle,
  Compass,
  Crosshair,
  Crown,
  Feather,
  Flame,
  Flower2,
  Gauge,
  PenTool,
  ShieldAlert,
  Shuffle,
  SlidersHorizontal,
  Sprout,
  Target,
  Telescope,
  Timer,
  Zap,
} from 'lucide-react';
import { DOMAINS, SKILLS } from '../data/curriculum.ts';
import { calculateLevelFromXp, getEstimatedScoresFromMastery } from '../lib/adaptive.ts';
import {
  computeDailyChallengeStats,
  formatReadableDateKey,
  getTodayDateKey,
} from '../lib/dailyChallenge.ts';
import { getDomainWorld, type DomainWorldTheme } from '../lib/studyPlan.ts';
import type { DrillModeId, GameMode, StudentState } from '../types/sat.ts';
import type { NavTab } from './TopNav.tsx';

interface DashboardViewProps {
  state: StudentState;
  userEmail: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (tab: NavTab) => void;
  onOpenRoadmap: () => void;
  onLaunchMode: (mode: GameMode, domainId?: string) => void;
  onLaunchDrillMode?: (drillMode: DrillModeId) => void;
  onOpenLessonSkill: (skillId: string) => void;
  onOpenTutor: () => void;
  onOpenOnboarding: () => void;
  onOpenEditGoal: () => void;
}

const WORLD_ICONS: Record<DomainWorldTheme['iconKey'], typeof Sprout> = {
  sprout: Sprout,
  castle: Castle,
  telescope: Telescope,
  compass: Compass,
  flower: Flower2,
  book: BookOpen,
  feather: Feather,
  quill: PenTool,
  crown: Crown,
};

const DRILL_MODE_CARDS: Array<{
  drillMode: DrillModeId;
  title: string;
  desc: string;
  icon: typeof BookOpen;
  cardCls: string;
  iconBg: string;
  iconText: string;
}> = [
  {
    drillMode: 'weakness_hunter',
    title: 'Weakness Hunter',
    desc: 'Targets your weakest official SAT skills from diagnostic and practice history.',
    icon: Crosshair,
    cardCls: 'bg-[#FCE8F2] border-[#F0A4C8] hover:border-[#B8336F]',
    iconBg: 'bg-white',
    iconText: 'text-[#B8336F]',
  },
  {
    drillMode: 'timed_sprint',
    title: 'Timed Sprint',
    desc: 'Configurable 5, 10, 15, or custom timed sets with real pacing feedback.',
    icon: Timer,
    cardCls: 'bg-[#E6FBF3] border-[#9ADEC5] hover:border-[#15805D]',
    iconBg: 'bg-white',
    iconText: 'text-[#15805D]',
  },
  {
    drillMode: 'mixed_practice',
    title: 'Mixed Practice',
    desc: 'Shuffled Math and Reading & Writing questions spanning all eight SAT domains.',
    icon: Shuffle,
    cardCls: 'bg-[#E8F4FF] border-[#B6D8FA] hover:border-[#2563EB]',
    iconBg: 'bg-white',
    iconText: 'text-[#2563EB]',
  },
  {
    drillMode: 'mixed_math',
    title: 'Mixed Math',
    desc: 'All four official Math domains with MCQ and Student-Produced Response items.',
    icon: Calculator,
    cardCls: 'bg-[#E7F9F4] border-[#8ED6C4] hover:border-[#0F7B78]',
    iconBg: 'bg-white',
    iconText: 'text-[#0F7B78]',
  },
  {
    drillMode: 'mixed_rw',
    title: 'Mixed Reading & Writing',
    desc: 'All four official RW domains in randomized exam-style order.',
    icon: BookOpen,
    cardCls: 'bg-[#F3EEFF] border-[#C9B6FA] hover:border-[#7C3AED]',
    iconBg: 'bg-white',
    iconText: 'text-[#7C3AED]',
  },
  {
    drillMode: 'hard_sat',
    title: 'Hard SAT Practice',
    desc: 'Strictly Hard and Very Hard multi-step reasoning problems only.',
    icon: Flame,
    cardCls: 'bg-[#FFE4EC] border-[#F5B0C4] hover:border-[#9F1239]',
    iconBg: 'bg-white',
    iconText: 'text-[#9F1239]',
  },
  {
    drillMode: 'mistake_hunter',
    title: 'Mistake Hunter',
    desc: 'Redemption sets built from fresh items sharing your previously missed skills.',
    icon: ShieldAlert,
    cardCls: 'bg-[#FFECE4] border-[#F5B096] hover:border-[#C24D2C]',
    iconBg: 'bg-white',
    iconText: 'text-[#C24D2C]',
  },
  {
    drillMode: 'precision_training',
    title: 'Topic & Skill Practice',
    desc: 'Focused single-skill mastery reps with instant step-by-step verification.',
    icon: SlidersHorizontal,
    cardCls: 'bg-[#F0EBFF] border-[#D0C2FB] hover:border-[#7C5CE6]',
    iconBg: 'bg-white',
    iconText: 'text-[#6344C6]',
  },
  {
    drillMode: 'adaptive_training',
    title: 'Adaptive Training',
    desc: 'Gradually adjusts difficulty from a rolling performance window without whiplash.',
    icon: Gauge,
    cardCls: 'bg-[#FFF7D6] border-[#F3D27A] hover:border-[#B4690E]',
    iconBg: 'bg-white',
    iconText: 'text-[#B4690E]',
  },
];

const BLOCK_STYLES: Record<string, string> = {
  warmup: 'bg-[#FFF7D6] border-[#F3D27A] text-[#5C3806]',
  lesson: 'bg-[#F0EBFF] border-[#C2B1FA] text-[#352275]',
  practice: 'bg-[#E8F4FF] border-[#9FC8FA] text-[#1A3A78]',
  daily_challenge: 'bg-[#FFE4EC] border-[#F5B0C4] text-[#6E0D28]',
  mock_exam: 'bg-[#FEF3C7] border-[#F59E0B] text-[#78350F]',
  review: 'bg-[#FFECE4] border-[#F5B096] text-[#6B2714]',
  timed: 'bg-[#E6FBF3] border-[#9ADEC5] text-[#0F4C3A]',
};

export function DashboardView({
  state,
  userEmail,
  onSignIn,
  onSignOut,
  onNavigate,
  onOpenRoadmap,
  onLaunchMode,
  onLaunchDrillMode,
  onOpenLessonSkill,
  onOpenTutor,
  onOpenOnboarding,
  onOpenEditGoal,
}: DashboardViewProps) {
  const scores = getEstimatedScoresFromMastery(state);
  const levelInfo = calculateLevelFromXp(state.xp);
  const totalAttempts = state.recentAttempts.length;
  const totalCorrect = state.recentAttempts.filter((a) => a.isCorrect).length;
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
  const unreviewedMistakes = state.mistakes.filter((m) => !m.reviewed).length;

  const baselineTotal =
    state.baselineDiagnostic?.estimatedTotalScore ??
    (state.baselineMathEstimate && state.baselineRwEstimate
      ? state.baselineMathEstimate + state.baselineRwEstimate
      : null);
  const targetTotal = state.targetScore || 1600;
  const timelineMonths = Math.max(1, Math.round((state.timelineWeeks || 20) / 4));
  const dailyBlocks = state.studyPlan?.dailySchedule ?? [];
  const todayKey = getTodayDateKey();
  const dailyStats = computeDailyChallengeStats(state.dailyChallengeHistory ?? [], todayKey);
  const lastMock = state.examHistory[0] ?? null;

  const domainScore = (domainId: string) => {
    const domainSkills = SKILLS.filter((s) => s.domainId === domainId);
    const practiced = domainSkills.filter((s) => (state.mastery[s.id]?.attemptsCount ?? 0) > 0);
    if (practiced.length === 0) return null;
    const sum = practiced.reduce((acc, s) => acc + (state.mastery[s.id]?.score ?? 0), 0);
    return Math.round(sum / practiced.length);
  };

  const progressTowardTarget =
    baselineTotal !== null && targetTotal > baselineTotal
      ? Math.max(0, Math.min(100, Math.round(((scores.total - baselineTotal) / (targetTotal - baselineTotal)) * 100)))
      : Math.max(0, Math.min(100, Math.round((scores.total / Math.max(400, targetTotal)) * 100)));

  return (
    <div className="space-y-9 pb-20 md:pb-12">
      {/* Compact Welcome Hero Banner (Shiko floats freely as transparent companion) */}
      <section className="relative overflow-hidden rounded-3xl border border-[#DFD2F8] bg-gradient-to-br from-[#F3ECFF] via-[#FFF6FA] to-[#E8F4FF] p-5 sm:p-7 shadow-sm">
        {/* Decorative inline SVG clouds & sparkles */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 200"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
          preserveAspectRatio="xMidYMid slice"
        >
          <g fill="#FFFFFF" opacity="0.72">
            <ellipse cx="680" cy="46" rx="48" ry="18" />
            <ellipse cx="652" cy="52" rx="30" ry="14" />
            <ellipse cx="712" cy="52" rx="28" ry="13" />
          </g>
          <path d="M560 32l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#F6C851" />
          <path d="M750 120l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5z" fill="#F48FB1" />
          <path d="M490 165l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#63C7A7" />
          <circle cx="615" cy="148" r="4.5" fill="#C2B1FA" opacity="0.7" />
        </svg>

        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-[#5046C7]">
              <span>
                {state.timelineWeeks && state.timelineWeeks < 8
                  ? `Personal ${state.timelineWeeks}-Week Journey`
                  : `Personal ${timelineMonths}-Month Journey`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Target {targetTotal}</span>
              <span aria-hidden="true">·</span>
              <span>{state.dailyMinutes || 60} min / day</span>
            </div>

            <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-[#26234C] sm:text-3xl lg:text-4xl">
              Your Digital SAT quest, tailored to you.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[#4B4E6D]">
              Diagnose your starting baseline, follow a personalised roadmap across all eight official SAT domains, and build foundations anytime in the Foundations Lab.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[#6C6E8A]">
              <button
                type="button"
                onClick={userEmail ? onSignOut : onSignIn}
                className="underline-offset-4 hover:text-[#352275] hover:underline"
              >
                {userEmail ? `Signed in: ${userEmail} (Sign out)` : 'Sign in to sync across devices'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenEditGoal}
                className="underline-offset-4 hover:text-[#352275] hover:underline"
              >
                Edit target &amp; timeline
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#6344C6] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#5235B0]"
            >
              <Target className="h-4 w-4" aria-hidden="true" />
              <span>{state.diagnosticCompleted ? 'Retake Diagnostic' : 'Take Baseline Diagnostic'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenRoadmap}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#C2B1FA] bg-white/95 px-4 py-2.5 text-sm font-semibold text-[#352275] transition-colors hover:bg-[#F0EBFF]"
            >
              <span>View Roadmap</span>
            </button>
            <button
              type="button"
              onClick={onOpenTutor}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-[#DFD5C8] bg-white/90 px-4 py-2.5 text-sm font-semibold text-[#4B4E6D] transition-colors hover:border-[#6344C6] hover:text-[#26234C]"
            >
              <span>Ask AI Tutor</span>
            </button>
          </div>
        </div>
      </section>

      {/* Score Estimate Journey (strictly separated from Quest XP / Streaks) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-3xl border border-[#EDE4D8] bg-[#FFFFFF] p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#6344C6]">Estimated Practice Score Journey</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
                {baselineTotal !== null ? (
                  <>
                    <span className="text-[#6C6E8A]">{baselineTotal}</span>
                    <span className="mx-2 text-[#9F98B3]">→</span>
                    <span>{scores.total}</span>
                    <span className="mx-2 text-[#9F98B3]">→</span>
                    <span className="text-[#6344C6]">{targetTotal}</span>
                  </>
                ) : (
                  <>
                    <span>{scores.total}</span>
                    <span className="ml-2 text-sm font-semibold text-[#6C6E8A]">est. / {targetTotal} target</span>
                  </>
                )}
              </div>
              <div className="mt-1 text-xs text-[#6C6E8A]">
                Math {scores.math}/800 (target {state.targetMath || 800}) · RW {scores.rw}/800 (target {state.targetRw || 800}) · Practice estimate only
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenEditGoal}
              className="text-xs font-semibold text-[#6344C6] hover:underline"
            >
              Adjust target →
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="h-3 w-full overflow-hidden rounded-full bg-[#F2EAE0]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7C5CE6] via-[#3B82F6] to-[#15805D] transition-all"
                style={{ width: `${Math.max(4, progressTowardTarget)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-[#6C6E8A] tabular-nums">
              <span>{baselineTotal !== null ? `Immutable baseline: ${baselineTotal}` : 'Take diagnostic to lock baseline'}</span>
              <span>{progressTowardTarget}% toward {targetTotal} goal</span>
            </div>
          </div>
        </div>

        {/* Separate Quest Progress Card (XP / Level / Streak / Accuracy) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-3xl border border-[#F3D27A] bg-[#FFF7D6] p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-bold text-[#5C3806]">
              <span>Quest Level</span>
              <Zap className="h-4 w-4 text-[#B4690E]" aria-hidden="true" />
            </div>
            <div className="mt-2">
              <div className="font-display text-2xl font-extrabold tabular-nums text-[#5C3806]">
                Lv. {levelInfo.level}
              </div>
              <div className="mt-0.5 text-xs font-medium text-[#7A4B0C] tabular-nums">
                {state.xp} XP · {state.streakDays}d streak
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#9ADEC5] bg-[#E6FBF3] p-5 flex flex-col justify-between">
            <div className="text-xs font-bold text-[#0F4C3A]">Practice Accuracy</div>
            <div className="mt-2">
              <div className="font-display text-2xl font-extrabold tabular-nums text-[#0F4C3A]">
                {overallAccuracy !== null ? `${overallAccuracy}%` : '—'}
              </div>
              <div className="mt-0.5 text-xs font-medium text-[#15634B] tabular-nums">
                {totalAttempts} Qs · {unreviewedMistakes} slips
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Daily Hard SAT Challenge & Daily Full Mock Hub */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate('daily')}
          className="flex flex-col justify-between gap-4 rounded-3xl border border-[#F5B0C4] bg-gradient-to-br from-[#FFF1F5] via-[#FFF9F2] to-[#FCE8F2] p-5 sm:p-6 text-left shadow-xs transition-transform hover:-translate-y-0.5"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wide text-[#9F1239]">
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-4 w-4" aria-hidden="true" />
                Daily Hard SAT Challenge
              </span>
              <span className="tabular-nums normal-case font-semibold">
                {dailyStats.currentStreak}d streak
              </span>
            </div>
            <div className="font-display text-lg font-extrabold text-[#26234C]">
              {dailyStats.completedToday
                ? `Completed · ${formatReadableDateKey(todayKey)}`
                : `6 Hard Qs · ${formatReadableDateKey(todayKey)}`}
            </div>
            <p className="text-xs leading-relaxed text-[#4B4E6D]">
              Fresh daily rotation across all eight official domains: 3 Math (incl. SPR) and 3 Reading &amp; Writing. Zero overlap with Learn or Drill.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#9F1239]">
            <span>{dailyStats.completedToday ? 'Review / Replay Challenge' : 'Start Daily Challenge'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('simulator')}
          className="flex flex-col justify-between gap-4 rounded-3xl border border-[#F3D27A] bg-gradient-to-br from-[#FFF9E6] via-[#FFFDF7] to-[#E8F4FF] p-5 sm:p-6 text-left shadow-xs transition-transform hover:-translate-y-0.5"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wide text-[#B4690E]">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Daily Full-Length Mock
              </span>
              <span className="tabular-nums normal-case font-semibold">
                {state.examHistory.length} saved
              </span>
            </div>
            <div className="font-display text-lg font-extrabold text-[#26234C]">
              98-Question Adaptive Mock ({formatReadableDateKey(todayKey)})
            </div>
            <p className="text-xs leading-relaxed text-[#4B4E6D]">
              {lastMock
                ? `Latest practice estimate: ${lastMock.totalEstimatedScore}/1600 (RW ${lastMock.rwEstimatedScore} · Math ${lastMock.mathEstimatedScore}). Track deltas against your previous mock.`
                : 'RW 2×27 (32m each), 10m break, Math 2×22 (35m each) with full Module 1 adaptive routing and practice score estimates.'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#5C3806]">
            <span>Open Daily Mock Simulator</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </button>
      </section>

      {/* 3-Step SAT Preparation Roadmap (always visible) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#26234C]">
              Your 3-Step SAT Roadmap
            </h2>
            <p className="text-sm text-[#6C6E8A]">
              Calibrate your baseline, follow your personalised SAT strategy across all eight official domains, then simulate test day.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenRoadmap}
            className="text-xs font-semibold text-[#6344C6] hover:underline"
          >
            View full roadmap →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="flex flex-col justify-between gap-4 rounded-3xl border border-[#C2B1FA] bg-[#F0EBFF] p-5 text-left transition-transform hover:-translate-y-0.5"
          >
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#5046C7]">Step 1 · Calibration</div>
              <div className="font-display text-base font-bold text-[#26234C]">
                Take Baseline Diagnostic
              </div>
              <p className="text-xs leading-relaxed text-[#4B4E6D]">
                Full 98-question two-stage adaptive Digital SAT across Reading &amp; Writing and Math (2h 14m + 10m break, auto-saved).
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#352275]">
              {state.diagnosticCompleted ? 'Review / Retake →' : 'Start Diagnostic →'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenRoadmap}
            className="flex flex-col justify-between gap-4 rounded-3xl border border-[#9FC8FA] bg-[#E8F4FF] p-5 text-left transition-transform hover:-translate-y-0.5"
          >
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#1D4ED8]">Step 2 · SAT Preparation Roadmap</div>
              <div className="font-display text-base font-bold text-[#26234C]">
                Build Your SAT Strategy
              </div>
              <p className="text-xs leading-relaxed text-[#4B4E6D]">
                Your personalised path to your target SAT score. Master all eight SAT content domains, strengthen weak skills, and track your progress through structured practice.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1A3A78]">
              Open Roadmap →
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="flex flex-col justify-between gap-4 rounded-3xl border border-[#F3D27A] bg-[#FFF7D6] p-5 text-left transition-transform hover:-translate-y-0.5"
          >
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#B4690E]">Step 3 · Exam Readiness</div>
              <div className="font-display text-base font-bold text-[#26234C]">
                Digital SAT Modular Run
              </div>
              <p className="text-xs leading-relaxed text-[#4B4E6D]">
                Experience calm distraction-free Reading &amp; Writing and Math modules with adaptive Module 2 routing.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5C3806]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Open Simulator →
            </span>
          </button>
        </div>

        {/* Today's Daily Study Flow strip (complements the 3-step roadmap) */}
        {dailyBlocks.length > 0 && (
          <div className="space-y-2 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#4B4E6D]">
              <span>Today&apos;s Study Flow ({state.dailyMinutes}-min daily rhythm)</span>
              <button
                type="button"
                onClick={() => onLaunchMode('practice')}
                className="font-semibold text-[#6344C6] hover:underline"
              >
                Start adaptive practice →
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {dailyBlocks.map((block, i) => (
                <button
                  key={`${block.label}_${i}`}
                  type="button"
                  onClick={() => {
                    if (block.activityType === 'lesson') onNavigate('learn');
                    else if (block.activityType === 'daily_challenge') onNavigate('daily');
                    else if (block.activityType === 'mock_exam' || block.activityType === 'timed') onNavigate('simulator');
                    else if (block.activityType === 'review') onNavigate('progress');
                    else onLaunchMode('practice');
                  }}
                  className={`flex flex-col justify-between gap-2 rounded-2xl border p-4 text-left transition-transform hover:-translate-y-0.5 ${
                    BLOCK_STYLES[block.activityType] ?? 'bg-white border-[#EDE4D8] text-[#26234C]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{block.label}</span>
                    <span className="tabular-nums opacity-85">{block.minutes}m</span>
                  </div>
                  <p className="text-xs leading-relaxed opacity-90">{block.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Separate Foundations Lab Section (independent prerequisite hub, NOT a roadmap step) */}
      <section className="rounded-3xl border border-[#9ADEC5] bg-gradient-to-r from-[#E6FBF3] via-[#FFFDF9] to-[#F0EBFF] p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#15805D] shadow-xs">
              <Brain className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold text-[#0F766E]">
                Separate Prerequisite Support · Learn Anytime
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#26234C]">
                Foundations Lab 🧠
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[#4B4E6D]">
                Strengthen the fundamentals behind SAT success. Learn concepts from the ground up, fill knowledge gaps and build the mathematical and reading skills needed for advanced SAT questions.
              </p>
              <div className="pt-1 text-[11px] font-medium text-[#0F4C3A]">
                9 Math Categories (A–I) · 19 Reading &amp; Writing Foundations · Visual Dependency Map
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('foundations')}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#15805D] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#11694C]"
          >
            <span>Open Foundations Lab</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* World Map — 9 Colourful Themed Locations */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#26234C]">
              SAT Quest World Map
            </h2>
            <p className="text-sm text-[#6C6E8A]">
              Nine themed realms covering Foundations plus all eight official Digital SAT domains.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('learn')}
            className="text-xs font-semibold text-[#2563EB] hover:underline"
          >
            Practise SAT questions by difficulty →
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DOMAINS.map((domain) => {
            const world = getDomainWorld(domain.id);
            const Icon = WORLD_ICONS[world.iconKey] ?? Compass;
            const pct = domainScore(domain.id);
            const domainSkills = SKILLS.filter((s) => s.domainId === domain.id);
            const firstSkillId = domainSkills[0]?.id;

            return (
              <div
                key={domain.id}
                className="flex flex-col justify-between gap-4 rounded-3xl border p-5 shadow-sm transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: world.surfaceTint,
                  borderColor: world.borderHex,
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm"
                      style={{ color: world.accentHex }}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span
                      className="math-expr text-sm font-extrabold tabular-nums"
                      style={{ color: world.deepTextHex }}
                    >
                      {pct !== null ? `${pct}%` : '—'}
                    </span>
                  </div>

                  <div>
                    <div className="font-display text-base font-extrabold text-[#26234C]">
                      {world.worldName}
                    </div>
                    <div className="text-xs font-semibold" style={{ color: world.accentHex }}>
                      {domain.shortName} · {domain.officialWeight}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#4B4E6D]">{world.tagline}</p>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/80">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct ?? 5}%`,
                        backgroundColor: world.accentHex,
                      }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-medium text-[#4B4E6D]">
                    {domainSkills.length} skills
                  </span>
                  <div className="flex items-center gap-2">
                    {domain.id === 'foundations_math' ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('foundations')}
                        className="rounded-xl bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#26234C] hover:bg-white"
                      >
                        Lab
                      </button>
                    ) : (
                      firstSkillId && (
                        <button
                          type="button"
                          onClick={() => onOpenLessonSkill(firstSkillId)}
                          className="rounded-xl bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#26234C] hover:bg-white"
                        >
                          Learn
                        </button>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        domain.id === 'foundations_math'
                          ? onNavigate('foundations')
                          : onLaunchMode('practice', domain.id)
                      }
                      className="rounded-xl px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      style={{ backgroundColor: world.accentHex }}
                    >
                      Practice
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Drill Studio Modes */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#26234C]">Drill Training Modes</h2>
          <p className="text-sm text-[#6C6E8A]">
            Nine dedicated deliberate-practice engines using an original Drill bank separate from Learn — Study XP is tracked separately from academic mastery.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DRILL_MODE_CARDS.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.drillMode}
                type="button"
                onClick={() => {
                  if (onLaunchDrillMode) onLaunchDrillMode(m.drillMode);
                  else onLaunchMode('practice');
                }}
                className={`flex items-start gap-4 rounded-3xl border p-5 text-left transition-transform hover:-translate-y-0.5 ${m.cardCls}`}
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-sm ${m.iconBg} ${m.iconText}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <div className="font-display text-base font-bold text-[#26234C]">{m.title}</div>
                  <p className="text-xs leading-relaxed text-[#4B4E6D]">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
