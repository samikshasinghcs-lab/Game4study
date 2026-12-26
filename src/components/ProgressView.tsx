import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileJson,
  History,
  Info,
  ShieldCheck,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, BASE_STUDY_PLAN, DOMAINS, SKILLS } from '../data/curriculum.ts';
import { ARCHETYPES } from '../data/archetypes.ts';
import { QualityAuditPanel } from './QualityAuditPanel.tsx';
import {
  computeCurriculumCoverage,
  getEstimatedScoresFromMastery,
  validateImportedDataset,
} from '../lib/adaptive.ts';
import {
  DAILY_MINUTES_PRESETS,
  TARGET_SCORE_PRESETS,
  TIMELINE_PRESETS_MONTHS,
  assessFeasibility,
  clampTargetScore,
  getDomainWorld,
} from '../lib/studyPlan.ts';
import type { QuestionItem, ScoreHistoryPoint, StudentState, ValidationStatus } from '../types/sat.ts';

type ProgressSubTab = 'overview' | 'plan' | 'mistakes' | 'bank';
type PlanLevelTab = 'phases' | 'monthly' | 'weekly' | 'daily' | 'skills';

interface ProgressViewProps {
  state: StudentState;
  allQuestions: QuestionItem[];
  openEditGoal?: boolean;
  onClearOpenEditGoal?: () => void;
  openPlanTab?: boolean;
  onClearOpenPlanTab?: () => void;
  onUpdateGoalAndPlan: (params: {
    targetScore: number;
    timelineWeeks: number;
    dailyMinutes: number;
    reason: string;
  }) => void;
  onToggleMistakeReviewed: (id: string) => void;
  onUpdateMistakeNote: (id: string, note: string) => void;
  onImportQuestions: (items: QuestionItem[]) => void;
  onUpdateQuestionStatus: (id: string, status: ValidationStatus) => void;
  onUpdateWeekCompletion: (weekNumber: number, pct: number) => void;
  onLaunchSkillPractice: (skillId: string, domainId: string) => void;
}

const SAMPLE_IMPORT_TEMPLATE = `[
  {
    "id": "MATH-ALG-CUSTOM-001",
    "subject": "math",
    "domain": "algebra",
    "skill": "linear_equations",
    "archetype": "fraction_linear_equation",
    "difficulty": "foundations",
    "format": "multiple_choice",
    "question": "If (x + 8) / 2 = 6, what is x?",
    "options": { "A": "2", "B": "4", "C": "6", "D": "12" },
    "correct_answer": "B",
    "tested_concepts": ["fractions", "inverse_operations", "linear_equations"],
    "solution_steps": [
      "Multiply both sides by 2 to clear the denominator.",
      "Simplify to x + 8 = 12.",
      "Subtract 8 from both sides to obtain x = 4.",
      "Verify: (4 + 8) / 2 = 12 / 2 = 6."
    ],
    "misconception_tags": ["incorrect_inverse_operation", "fraction_confusion"],
    "provenance": "original_sat_quest_question"
  }
]`;

function ScoreProgressionChart({
  points,
  targetScore,
}: {
  points: ScoreHistoryPoint[];
  targetScore: number;
}) {
  const width = 640;
  const height = 220;
  const padL = 44;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const yScale = (score: number, minVal: number, maxVal: number) =>
    padT + innerH - ((score - minVal) / Math.max(1, maxVal - minVal)) * innerH;

  if (points.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#D9CFC2] bg-[#FFFDF9] p-6 text-center text-xs text-[#6C6E8A]">
        Complete the diagnostic or a simulated exam to plot your baseline and estimated score journey here.
      </div>
    );
  }

  const xAt = (idx: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + (idx / (points.length - 1)) * innerW;

  const totalLine = points.map((p, i) => `${xAt(i)},${yScale(p.total, 400, 1600)}`).join(' ');
  const mathLine = points.map((p, i) => `${xAt(i)},${yScale(p.math, 200, 800)}`).join(' ');
  const rwLine = points.map((p, i) => `${xAt(i)},${yScale(p.rw, 200, 800)}`).join(' ');
  const targetY = yScale(targetScore, 400, 1600);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-[#4B4E6D]">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="h-2.5 w-2.5 rounded-full bg-[#6B57D8]" /> Total (400–1600)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" /> Math (200–800)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#EC4899]" /> RW (200–800)
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#0E6A4E]">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-[#0E6A4E]" /> Target ({targetScore})
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[340px]"
          role="img"
          aria-label="Estimated SAT score progression chart"
        >
          {[400, 800, 1200, 1600].map((tick) => {
            const y = yScale(tick, 400, 1600);
            return (
              <g key={tick}>
                <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#EDE4D8" strokeWidth="1" />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#6C6E8A] text-[10px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Target dashed line */}
          <line
            x1={padL}
            y1={targetY}
            x2={width - padR}
            y2={targetY}
            stroke="#0E6A4E"
            strokeWidth="1.5"
            strokeDasharray="6 5"
          />

          {/* Lines */}
          {points.length > 1 && (
            <>
              <polyline fill="none" stroke="#0284C7" strokeWidth="2" strokeOpacity="0.65" points={mathLine} />
              <polyline fill="none" stroke="#EC4899" strokeWidth="2" strokeOpacity="0.65" points={rwLine} />
              <polyline fill="none" stroke="#6B57D8" strokeWidth="3" points={totalLine} />
            </>
          )}

          {/* Points & X labels */}
          {points.map((p, i) => {
            const cx = xAt(i);
            const cyTotal = yScale(p.total, 400, 1600);
            const cyMath = yScale(p.math, 200, 800);
            const cyRw = yScale(p.rw, 200, 800);
            return (
              <g key={`${p.date}_${i}`}>
                <circle cx={cx} cy={cyMath} r="3" fill="#0284C7" />
                <circle cx={cx} cy={cyRw} r="3" fill="#EC4899" />
                <circle cx={cx} cy={cyTotal} r="5" fill="#6B57D8" stroke="#FFFFFF" strokeWidth="2" />
                <text
                  x={cx}
                  y={Math.max(12, cyTotal - 10)}
                  textAnchor="middle"
                  className="fill-[#26234C] text-[10px] font-bold"
                >
                  {p.total}
                </text>
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  className="fill-[#6C6E8A] text-[10px]"
                >
                  {p.label.length > 14 ? p.label.slice(0, 14) : p.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function ProgressView({
  state,
  allQuestions,
  openEditGoal,
  onClearOpenEditGoal,
  openPlanTab,
  onClearOpenPlanTab,
  onUpdateGoalAndPlan,
  onToggleMistakeReviewed,
  onUpdateMistakeNote,
  onImportQuestions,
  onUpdateQuestionStatus,
  onUpdateWeekCompletion,
  onLaunchSkillPractice,
}: ProgressViewProps) {
  const [subTab, setSubTab] = useState<ProgressSubTab>('overview');
  const [planTab, setPlanTab] = useState<PlanLevelTab>('phases');
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{
    message: string;
    errors: Array<{ index: number; id?: string; reasons: string[] }>;
    isError?: boolean;
  } | null>(null);
  const [bankFilter, setBankFilter] = useState<'coverage' | 'quality' | 'archetypes' | 'import' | 'review'>('coverage');

  // Edit Goal & Availability Modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [draftTarget, setDraftTarget] = useState(state.targetScore || 1400);
  const [draftWeeks, setDraftWeeks] = useState(state.timelineWeeks || 20);
  const [draftDailyMins, setDraftDailyMins] = useState(state.dailyMinutes || 60);
  const [draftReason, setDraftReason] = useState('Adjusted goal or daily availability');

  useEffect(() => {
    if (openEditGoal) {
      setDraftTarget(state.targetScore || 1400);
      setDraftWeeks(state.timelineWeeks || 20);
      setDraftDailyMins(state.dailyMinutes || 60);
      setDraftReason('Adjusted goal or daily availability');
      setGoalModalOpen(true);
      onClearOpenEditGoal?.();
    }
  }, [openEditGoal, onClearOpenEditGoal, state.targetScore, state.timelineWeeks, state.dailyMinutes]);

  useEffect(() => {
    if (openPlanTab) {
      setSubTab('plan');
      onClearOpenPlanTab?.();
    }
  }, [openPlanTab, onClearOpenPlanTab]);

  const scores = getEstimatedScoresFromMastery(state);
  const coverage = computeCurriculumCoverage(allQuestions);

  const baselineMath = state.baselineMathEstimate ?? state.baselineDiagnostic?.estimatedMathScore;
  const baselineRw = state.baselineRwEstimate ?? state.baselineDiagnostic?.estimatedRwScore;
  const baselineTotal =
    baselineMath !== undefined && baselineRw !== undefined
      ? baselineMath + baselineRw
      : state.baselineDiagnostic?.estimatedTotalScore;

  const liveFeasibility = useMemo(
    () =>
      assessFeasibility({
        currentScore: baselineTotal ?? scores.total,
        targetScore: clampTargetScore(draftTarget),
        timelineWeeks: Math.max(2, draftWeeks),
        dailyMinutes: Math.max(15, draftDailyMins),
      }),
    [baselineTotal, scores.total, draftTarget, draftWeeks, draftDailyMins]
  );

  const weeklyPlanSource = state.studyPlan?.weeklyPlan ?? BASE_STUDY_PLAN;

  const skillListWithScores = SKILLS.map((skill) => ({
    skill,
    domain: DOMAINS.find((d) => d.id === skill.domainId),
    mastery: state.mastery[skill.id],
  }));
  const practicedSkills = skillListWithScores.filter((item) => (item.mastery?.attemptsCount ?? 0) > 0);
  const strongest = [...practicedSkills]
    .sort((a, b) => (b.mastery?.score ?? 0) - (a.mastery?.score ?? 0))
    .slice(0, 3);
  const weakest = [...practicedSkills]
    .sort((a, b) => (a.mastery?.score ?? 0) - (b.mastery?.score ?? 0))
    .slice(0, 3);

  const handleValidateImport = () => {
    setImportStatus(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(importText);
    } catch {
      setImportStatus({
        message: 'Invalid JSON syntax. Check brackets, quotes, and commas.',
        errors: [],
        isError: true,
      });
      return;
    }

    const existingIds = new Set(allQuestions.map((q) => q.id));
    const result = validateImportedDataset(parsed, existingIds);
    if (result.valid.length > 0) {
      onImportQuestions(result.valid);
      setImportText('');
    }
    setImportStatus({
      message: `Validated ${result.valid.length} question(s) queued as Pending Review. ${result.errors.length} rejected.`,
      errors: result.errors,
      isError: result.valid.length === 0 && result.errors.length > 0,
    });
  };

  const openGoalEditor = () => {
    setDraftTarget(state.targetScore || 1400);
    setDraftWeeks(state.timelineWeeks || 20);
    setDraftDailyMins(state.dailyMinutes || 60);
    setDraftReason('Adjusted goal or daily availability');
    setGoalModalOpen(true);
  };

  const handleSaveGoal = () => {
    onUpdateGoalAndPlan({
      targetScore: clampTargetScore(draftTarget),
      timelineWeeks: Math.max(2, Math.min(104, Math.round(draftWeeks))),
      dailyMinutes: Math.max(15, Math.min(360, Math.round(draftDailyMins))),
      reason: draftReason.trim() || 'Updated goal and timeline',
    });
    setGoalModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-20 md:pb-12">
      {/* Header & sub-nav */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EDE4D8] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#26234C]">
            Progress, Plan &amp; Coverage
          </h1>
          <p className="text-sm text-[#4B4E6D]">
            Your immutable baseline, estimated score growth, multi-level roadmap, and question bank.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openGoalEditor}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CFFA] bg-[#F2EDFF] px-3.5 py-2 text-xs font-bold text-[#352275] hover:bg-[#E7DDFC]"
          >
            <Edit3 className="h-3.5 w-3.5" /> Edit Goal &amp; Availability
          </button>

          <div className="flex gap-1 overflow-x-auto rounded-2xl border border-[#EDE4D8] bg-white p-1 shadow-xs">
            {[
              { id: 'overview', label: 'Analytics' },
              { id: 'plan', label: 'Study Plan' },
              { id: 'mistakes', label: `Mistakes (${state.mistakes.length})` },
              { id: 'bank', label: 'Question Bank' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as ProgressSubTab)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  subTab === tab.id
                    ? 'bg-[#6B57D8] text-white'
                    : 'text-[#6C6E8A] hover:text-[#26234C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TAB 1: ANALYTICS & SCORE PROGRESSION */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          {/* Baseline vs Latest vs Target (strictly separate from XP) */}
          <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#352275]">
                  <TrendingUp className="h-4 w-4" /> Estimated SAT Score Journey
                </div>
                <p className="mt-0.5 text-xs text-[#6C6E8A]">
                  Separate from Quest XP/streaks. Estimates are practice benchmarks, not official College Board scores.
                </p>
              </div>
              <button
                type="button"
                onClick={openGoalEditor}
                className="text-xs font-bold text-[#5B45B8] hover:underline"
              >
                Adjust Target ({state.targetScore})
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFF9F2] p-4">
                <div className="text-xs font-semibold text-[#6C6E8A]">Starting Baseline (Locked)</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                  {baselineTotal !== undefined ? `${baselineTotal} / 1600` : 'Not taken'}
                </div>
                <div className="mt-1 text-xs text-[#6C6E8A] tabular-nums">
                  {baselineMath !== undefined && baselineRw !== undefined
                    ? `Math ${baselineMath} · RW ${baselineRw}`
                    : 'Run onboarding diagnostic'}
                  {state.baselineDiagnostic
                    ? ` · ±${state.baselineDiagnostic.confidenceMargin} (${state.baselineDiagnostic.confidenceLevel})`
                    : ''}
                </div>
              </div>

              <div className="rounded-2xl border border-[#D8CFFA] bg-[#F2EDFF] p-4">
                <div className="text-xs font-semibold text-[#352275]">Latest Estimated Score</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                  {scores.total} / 1600
                </div>
                <div className="mt-1 text-xs text-[#4B4E6D] tabular-nums">
                  Math {scores.math} · RW {scores.rw}
                </div>
              </div>

              <div className="rounded-2xl border border-[#B2E8CF] bg-[#E2FAEE] p-4">
                <div className="text-xs font-semibold text-[#0E6A4E]">Target Score &amp; Pace</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                  {state.targetScore} / 1600
                </div>
                <div className="mt-1 text-xs text-[#0E6A4E] tabular-nums">
                  {state.timelineWeeks} weeks · {state.dailyMinutes} min/day
                </div>
              </div>
            </div>

            <ScoreProgressionChart points={state.scoreHistory} targetScore={state.targetScore} />
          </div>

          {/* Separate Quest Activity Stats */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#B2E8CF] bg-[#E2FAEE]/60 p-4">
              <div className="text-xs font-semibold text-[#0E6A4E]">Lessons Completed</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                {state.lessonsCompleted.length}
              </div>
              <div className="mt-0.5 text-[11px] text-[#4B4E6D]">Guided concept studio</div>
            </div>
            <div className="rounded-2xl border border-[#B9DDFB] bg-[#E0F2FE]/60 p-4">
              <div className="text-xs font-semibold text-[#0F4C81]">Questions Practised</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                {state.recentAttempts.length}
              </div>
              <div className="mt-0.5 text-[11px] text-[#4B4E6D]">Tracked by archetype</div>
            </div>
            <div className="rounded-2xl border border-[#F3D27A] bg-[#FFF7D6]/70 p-4">
              <div className="text-xs font-semibold text-[#5C3806]">Boss Battles Won</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                {state.bossesDefeated}
              </div>
              <div className="mt-0.5 text-[11px] text-[#5C3806]">Quest activity only</div>
            </div>
            <div className="rounded-2xl border border-[#F5CBD8] bg-[#FFE4EC]/60 p-4">
              <div className="text-xs font-semibold text-[#8A2346]">Quest XP · Level {state.level}</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                {state.xp}
              </div>
              <div className="mt-0.5 text-[11px] text-[#8A2346]">Separate from SAT score</div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-base font-bold text-[#26234C]">Strongest Concepts</h2>
              {strongest.length === 0 ? (
                <p className="text-xs text-[#6C6E8A]">
                  Complete practice questions or the diagnostic to reveal your strongest skills.
                </p>
              ) : (
                strongest.map((item) => {
                  const world = getDomainWorld(item.skill.domainId);
                  return (
                    <div
                      key={item.skill.id}
                      className="flex items-center justify-between gap-4 border-t border-[#EDE4D8] pt-3 first:border-t-0 first:pt-0 text-sm"
                    >
                      <div>
                        <div className="font-semibold text-[#26234C]">{item.skill.name}</div>
                        <div className="text-xs text-[#6C6E8A]">
                          {world.worldName} · {item.mastery?.status.replace('_', ' ')}
                        </div>
                      </div>
                      <span className="math-expr rounded-xl bg-[#E2FAEE] px-2.5 py-1 text-xs font-bold tabular-nums text-[#0E6A4E]">
                        {item.mastery?.score}%
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6 space-y-4 shadow-xs">
              <h2 className="font-display text-base font-bold text-[#26234C]">Priority Focus Areas</h2>
              {weakest.length === 0 ? (
                <p className="text-xs text-[#6C6E8A]">
                  Any skill where you miss questions will automatically appear here for gentle targeted practice.
                </p>
              ) : (
                weakest.map((item) => {
                  const world = getDomainWorld(item.skill.domainId);
                  return (
                    <div
                      key={item.skill.id}
                      className="flex items-center justify-between gap-4 border-t border-[#EDE4D8] pt-3 first:border-t-0 first:pt-0 text-sm"
                    >
                      <div>
                        <div className="font-semibold text-[#26234C]">{item.skill.name}</div>
                        <div className="text-xs text-[#6C6E8A]">
                          {world.worldName} · {item.mastery?.attemptsCount}{' '}
                          {item.mastery?.attemptsCount === 1 ? 'attempt' : 'attempts'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchSkillPractice(item.skill.id, item.skill.domainId)}
                        className="rounded-xl bg-[#F2EDFF] px-3 py-1.5 text-xs font-bold text-[#352275] hover:bg-[#E6DCFB]"
                      >
                        Practice ({item.mastery?.score}%)
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Achievements */}
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#26234C]">Adventure Badges</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = state.unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-2xl border p-4 space-y-1.5 ${
                      unlocked
                        ? 'border-[#F3D27A] bg-[#FFF7D6]/80'
                        : 'border-[#EDE4D8] bg-white opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <Award className={`h-4 w-4 ${unlocked ? 'text-[#8C5A08]' : 'text-[#9CA3AF]'}`} />
                      <span className="math-expr text-[11px] font-semibold text-[#6C6E8A]">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#26234C]">{ach.title}</div>
                    <p className="text-xs leading-relaxed text-[#4B4E6D]">{ach.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-LEVEL PERSONALIZED STUDY PLAN */}
      {subTab === 'plan' && (
        <div className="space-y-5">
          {/* Plan header card */}
          <div className="rounded-3xl border border-[#EDE4D8] bg-gradient-to-br from-[#F2EDFF] via-[#FFF9F2] to-[#E2FAEE] p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#352275]">
                  <Target className="h-4 w-4" /> Personalized Multi-Level Roadmap
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-[#26234C]">
                  {baselineTotal ?? scores.total} → {state.targetScore} in {state.timelineWeeks} weeks ({state.dailyMinutes} min/day)
                </h2>
                {state.studyPlan?.feasibility && (
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#4B4E6D]">
                    <strong>{state.studyPlan.feasibility.headline}:</strong>{' '}
                    {state.studyPlan.feasibility.explanation}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={openGoalEditor}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#6B57D8] px-4 py-2 text-xs font-bold text-white hover:bg-[#5B45B8]"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Goal &amp; Recalculate
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'phases', label: 'Roadmap Phases' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'daily', label: 'Daily Blocks' },
                { id: 'skills', label: 'Skill Progression' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPlanTab(t.id as PlanLevelTab)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    planTab === t.id
                      ? 'bg-[#26234C] text-white'
                      : 'border border-[#EDE4D8] bg-white text-[#4B4E6D] hover:text-[#26234C]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Official 8 SAT Content Domains Split (Math & RW) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {(['math', 'rw'] as const).map((subj) => {
              const sectionDomains = DOMAINS.filter((d) => d.subject === subj);
              const isMath = subj === 'math';
              return (
                <div
                  key={subj}
                  className={`rounded-3xl border p-5 space-y-3 shadow-xs ${
                    isMath ? 'border-[#9FC8FA] bg-[#F5FAFF]' : 'border-[#F0A4C8] bg-[#FFF5FA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className={`text-xs font-bold ${isMath ? 'text-[#1D4ED8]' : 'text-[#B8336F]'}`}>
                        {isMath ? 'Math Preparation · 4 Official Domains' : 'Reading & Writing Preparation · 4 Official Domains'}
                      </div>
                      <div className="text-xs text-[#6C6E8A]">
                        {isMath
                          ? `Current est. ${scores.math}/800 → Target ${state.targetMath || 800}`
                          : `Current est. ${scores.rw}/800 → Target ${state.targetRw || 800}`}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {sectionDomains.map((dom) => {
                      const domSkills = SKILLS.filter((s) => s.domainId === dom.id);
                      const practiced = domSkills.filter((s) => (state.mastery[s.id]?.attemptsCount ?? 0) > 0);
                      const pct =
                        practiced.length > 0
                          ? Math.round(
                              practiced.reduce((acc, s) => acc + (state.mastery[s.id]?.score ?? 0), 0) /
                                practiced.length
                            )
                          : null;
                      const firstSkill = domSkills[0];
                      return (
                        <div
                          key={dom.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#26234C]">{dom.name}</div>
                            <div className="text-[11px] text-[#6C6E8A]">
                              {dom.officialWeight} · {domSkills.length} skills
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="math-expr font-bold tabular-nums text-[#26234C]">
                              {pct !== null ? `${pct}%` : '—'}
                            </span>
                            {firstSkill && (
                              <button
                                type="button"
                                onClick={() => onLaunchSkillPractice(firstSkill.id, dom.id)}
                                className={`rounded-xl px-2.5 py-1 text-[11px] font-bold text-white ${
                                  isMath ? 'bg-[#2563EB] hover:bg-[#1D4ED8]' : 'bg-[#B8336F] hover:bg-[#99255A]'
                                }`}
                              >
                                Practice
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Phases */}
          {planTab === 'phases' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(state.studyPlan?.overallPhases ?? []).length === 0 ? (
                <div className="col-span-full rounded-2xl border border-[#EDE4D8] bg-white p-6 text-sm text-[#6C6E8A]">
                  Save a target score via “Edit Goal &amp; Recalculate” to generate your personalized phase roadmap.
                </div>
              ) : (
                state.studyPlan!.overallPhases.map((phase) => (
                  <div
                    key={phase.phaseIndex}
                    className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-2 shadow-xs"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-[#5B45B8]">
                      <span>Phase {phase.phaseIndex}</span>
                      <span>{phase.weeksLabel}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#26234C]">{phase.title}</h3>
                    <p className="text-xs leading-relaxed text-[#4B4E6D]">{phase.goal}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Monthly milestones */}
          {planTab === 'monthly' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(state.studyPlan?.monthlyMilestones ?? []).length === 0 ? (
                <div className="col-span-full rounded-2xl border border-[#EDE4D8] bg-white p-6 text-sm text-[#6C6E8A]">
                  No monthly milestones yet — click “Edit Goal &amp; Recalculate” to generate yours.
                </div>
              ) : (
                state.studyPlan!.monthlyMilestones.map((m) => (
                  <div key={m.monthNumber} className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-[#0F4C81]">
                      <span>{m.label}</span>
                      <span>{m.targetSkillsCount} focus skills</span>
                    </div>
                    <p className="text-xs text-[#26234C] font-medium">{m.focusSummary}</p>
                    <p className="rounded-xl bg-[#FFF9F2] px-3 py-2 text-xs text-[#4B4E6D]">
                      <strong>Checkpoint:</strong> {m.checkpoint}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Weekly plan with interactive completion sliders */}
          {planTab === 'weekly' && (
            <div className="space-y-5">
              {Array.from(new Set(weeklyPlanSource.map((w) => w.monthNumber))).map((month) => {
                const monthWeeks = weeklyPlanSource.filter((w) => w.monthNumber === month);
                return (
                  <div key={month} className="space-y-3">
                    <h3 className="font-display text-lg font-bold text-[#26234C]">
                      {monthWeeks[0]?.monthLabel}
                    </h3>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {monthWeeks.map((week) => {
                        const pct = state.weekCompletions[week.weekNumber] ?? week.completionPct;
                        return (
                          <div
                            key={week.weekNumber}
                            className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-3 shadow-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-bold text-[#5B45B8]">
                                  Week {week.weekNumber}
                                </div>
                                <div className="font-display text-base font-bold text-[#26234C]">
                                  {week.phaseTitle}
                                </div>
                              </div>
                              <span className="math-expr rounded-xl bg-[#F2EDFF] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#352275]">
                                {pct}%
                              </span>
                            </div>
                            <ul className="space-y-1 text-xs text-[#4B4E6D]">
                              {week.objectives.map((obj) => (
                                <li key={obj}>• {obj}</li>
                              ))}
                            </ul>
                            <div className="flex items-center gap-3 pt-1">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={25}
                                value={pct}
                                aria-label={`Week ${week.weekNumber} completion percentage`}
                                onChange={(e) => onUpdateWeekCompletion(week.weekNumber, Number(e.target.value))}
                                className="flex-1 accent-[#6B57D8]"
                              />
                              <span className="text-[11px] font-semibold text-[#6C6E8A]">
                                {pct === 100 ? 'Complete' : pct > 0 ? 'Active' : 'Planned'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Daily Schedule */}
          {planTab === 'daily' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(state.studyPlan?.dailySchedule ?? []).length === 0 ? (
                <div className="col-span-full rounded-2xl border border-[#EDE4D8] bg-white p-6 text-sm text-[#6C6E8A]">
                  Save your study plan to view your daily {state.dailyMinutes}-minute session blocks.
                </div>
              ) : (
                state.studyPlan!.dailySchedule.map((block, i) => (
                  <div
                    key={`${block.label}_${i}`}
                    className="rounded-2xl border border-[#EDE4D8] bg-white p-4 space-y-2 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold capitalize text-[#5B45B8]">
                        {block.activityType}
                      </span>
                      <span className="inline-flex items-center gap-1 math-expr rounded-lg bg-[#FFF7D6] px-2 py-0.5 text-xs font-bold text-[#5C3806]">
                        <Clock className="h-3 w-3" /> {block.minutes}m
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#26234C]">{block.label}</h3>
                    <p className="text-xs leading-relaxed text-[#4B4E6D]">{block.description}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Skill progression */}
          {planTab === 'skills' && (
            <div className="space-y-2.5">
              {(state.studyPlan?.skillProgression ?? []).length === 0 ? (
                <div className="rounded-2xl border border-[#EDE4D8] bg-white p-6 text-sm text-[#6C6E8A]">
                  Recalculate your plan to see skills sequenced from prerequisite foundations to stretch mastery.
                </div>
              ) : (
                state.studyPlan!.skillProgression.slice(0, 18).map((step) => {
                  const world = getDomainWorld(step.domainId);
                  return (
                    <div
                      key={step.skillId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EDE4D8] bg-white px-4 py-3 text-xs shadow-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl font-bold"
                          style={{ backgroundColor: world.softHex, color: world.deepTextHex }}
                        >
                          {step.order}
                        </span>
                        <div>
                          <div className="font-bold text-[#26234C]">{step.skillName}</div>
                          <div className="text-[#6C6E8A]">
                            {world.worldName} · {step.reason}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchSkillPractice(step.skillId, step.domainId)}
                        className="rounded-xl bg-[#F2EDFF] px-3 py-1.5 font-bold text-[#352275] hover:bg-[#E7DDFC]"
                      >
                        Practice
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Plan Revision History */}
          {state.studyPlanRevisions.length > 0 && (
            <div className="rounded-3xl border border-[#EDE4D8] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#26234C]">
                <History className="h-4 w-4 text-[#5B45B8]" /> Plan Revision History
              </div>
              <div className="space-y-2">
                {state.studyPlanRevisions.slice(0, 6).map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFF9F2] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#26234C]">
                        Target {rev.targetScore}
                      </span>{' '}
                      · {rev.timelineWeeks} weeks · {rev.dailyMinutes} min/day
                      <span className="ml-2 text-[#6C6E8A]">({rev.reason})</span>
                    </div>
                    <span className="text-[#6C6E8A] tabular-nums">{rev.createdAt.slice(0, 10)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MISTAKE HISTORY */}
      {subTab === 'mistakes' && (
        <div className="space-y-3.5">
          {state.mistakes.length === 0 ? (
            <div className="rounded-3xl border border-[#EDE4D8] bg-white p-10 text-center text-sm text-[#6C6E8A]">
              No logged mistakes yet. Whenever you slip on a practice question, Shiko saves it here gently with its misconception clue so you can turn it into a win later!
            </div>
          ) : (
            state.mistakes.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-3 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#A02C52]">
                      Clue: {m.misconceptionTag.replace(/_/g, ' ')} · Your answer: {m.submittedAnswer} · Correct: {m.correctAnswer}
                    </div>
                    <div className="text-sm font-bold text-[#26234C]">{m.questionText}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleMistakeReviewed(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                      m.reviewed
                        ? 'bg-[#E2FAEE] text-[#0E6A4E]'
                        : 'border border-[#EDE4D8] bg-[#FFF9F2] text-[#26234C]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {m.reviewed ? 'Reviewed' : 'Mark Reviewed'}
                  </button>
                </div>
                <input
                  type="text"
                  value={m.studentNote ?? ''}
                  onChange={(e) => onUpdateMistakeNote(m.id, e.target.value)}
                  placeholder="Write your takeaway note (what Signal will you spot next time?)..."
                  className="w-full rounded-xl border border-[#EDE4D8] bg-[#FFFDF9] px-3.5 py-2 text-xs text-[#26234C] placeholder:text-[#8E90A6] focus:border-[#6B57D8] focus:outline-none"
                />
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: QUESTION BANK, ARCHETYPES, COVERAGE & JSON IMPORT */}
      {subTab === 'bank' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'coverage', label: 'Coverage Report' },
              { id: 'quality', label: 'Quality Audit' },
              { id: 'archetypes', label: `Archetype Library (${ARCHETYPES.length})` },
              { id: 'import', label: 'Import JSON Dataset' },
              { id: 'review', label: `Review Queue (${coverage.totalPendingQuestions})` },
            ].map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBankFilter(b.id as typeof bankFilter)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                  bankFilter === b.id
                    ? 'bg-[#26234C] text-white'
                    : 'border border-[#EDE4D8] bg-white text-[#4B4E6D] hover:text-[#26234C]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {bankFilter === 'coverage' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#EDE4D8] bg-white p-4">
                  <div className="text-xs font-semibold text-[#6C6E8A]">Official SAT Skills</div>
                  <div className="mt-1 font-display text-xl font-bold tabular-nums text-[#26234C]">
                    {coverage.totalOfficialSkills}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#D8CFFA] bg-[#F2EDFF] p-4">
                  <div className="text-xs font-semibold text-[#352275]">Skills with Archetypes</div>
                  <div className="mt-1 font-display text-xl font-bold tabular-nums text-[#26234C]">
                    {coverage.skillsWithArchetypes} / {coverage.totalSkillsIncludingFoundations}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#B2E8CF] bg-[#E2FAEE] p-4">
                  <div className="text-xs font-semibold text-[#0E6A4E]">Verified Original Qs</div>
                  <div className="mt-1 font-display text-xl font-bold tabular-nums text-[#26234C]">
                    {coverage.totalVerifiedQuestions}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#F3D27A] bg-[#FFF7D6] p-4">
                  <div className="text-xs font-semibold text-[#5C3806]">Expandable Skills</div>
                  <div className="mt-1 font-display text-xl font-bold tabular-nums text-[#26234C]">
                    {coverage.skillsWithInsufficientPractice}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#EDE4D8] bg-white shadow-xs">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EDE4D8] bg-[#FFF9F2] text-[#4B4E6D]">
                      <th className="px-4 py-3 font-bold">Domain</th>
                      <th className="px-4 py-3 font-bold">Skill</th>
                      <th className="px-4 py-3 font-bold">Archetypes</th>
                      <th className="px-4 py-3 font-bold">Verified Qs</th>
                      <th className="px-4 py-3 font-bold">Lesson</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coverage.rows.map((row) => (
                      <tr key={row.skillId} className="border-b border-[#F2EAE0] last:border-b-0">
                        <td className="px-4 py-3 text-[#6C6E8A] whitespace-nowrap">{row.domainName}</td>
                        <td className="px-4 py-3 font-semibold text-[#26234C]">{row.skillName}</td>
                        <td className="px-4 py-3 tabular-nums text-[#26234C]">{row.archetypesCount}</td>
                        <td className="px-4 py-3 tabular-nums text-[#26234C]">
                          {row.verifiedQuestionsCount}{' '}
                          {row.needsMoreQuestions && (
                            <span className="font-semibold text-[#8C5A08]">· expandable</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[#6C6E8A]">
                          {row.hasCompleteLesson ? 'Full Interactive' : 'Guide + Tutor'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[#6C6E8A]">
                Aligned to official Digital SAT structure, reference formulas, SPR rules, and original Signal &amp; Response pedagogy — zero copyrighted test items redistributed.
              </p>
            </div>
          )}

          {bankFilter === 'quality' && <QualityAuditPanel />}

          {bankFilter === 'archetypes' && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {ARCHETYPES.map((arch) => (
                <div
                  key={arch.id}
                  className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-2 shadow-xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#6C6E8A]">
                    <span className="math-expr font-semibold text-[#5B45B8]">{arch.id}</span>
                    <span className="capitalize font-semibold">{arch.expectedDifficulty}</span>
                  </div>
                  <div className="font-display text-sm font-bold text-[#26234C]">{arch.title}</div>
                  <p className="text-xs leading-relaxed text-[#4B4E6D]">{arch.reasoningObjective}</p>
                  <div className="text-[11px] text-[#6C6E8A]">Structure: {arch.questionStructure}</div>
                  <div className="text-[11px] font-semibold text-[#0F4C81]">
                    Required: {arch.requiredKnowledge.join(' · ')}
                  </div>
                </div>
              ))}
            </div>
          )}

          {bankFilter === 'import' && (
            <div className="rounded-3xl border border-[#EDE4D8] bg-white p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileJson className="h-4 w-4 text-[#0F4C81]" />
                  <h3 className="font-display text-base font-bold text-[#26234C]">
                    Import &amp; Validate JSON Question Dataset
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setImportText(SAMPLE_IMPORT_TEMPLATE)}
                  className="text-xs font-bold text-[#5B45B8] hover:underline"
                >
                  Load Example Template
                </button>
              </div>
              <p className="text-xs text-[#4B4E6D]">
                Validates required fields, curriculum mapping, unique IDs, answer options, solution steps, and provenance. Newly imported items enter the Review Queue first.
              </p>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={10}
                placeholder="Paste a JSON question or array of questions..."
                aria-label="JSON dataset input"
                className="math-expr w-full rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4 text-xs text-[#26234C] focus:border-[#6B57D8] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleValidateImport}
                className="rounded-xl bg-[#6B57D8] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5B45B8]"
              >
                Validate &amp; Import
              </button>

              {importStatus && (
                <div
                  className={`rounded-2xl border p-4 text-xs space-y-1.5 ${
                    importStatus.isError
                      ? 'border-[#F5CBD8] bg-[#FFE4EC] text-[#8A2346]'
                      : 'border-[#B2E8CF] bg-[#E2FAEE] text-[#0E6A4E]'
                  }`}
                >
                  <div className="font-bold">{importStatus.message}</div>
                  {importStatus.errors.map((err, i) => (
                    <div key={i} className="text-[#8A2346]">
                      Item #{err.index + 1} {err.id ? `(${err.id})` : ''}: {err.reasons.join('; ')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {bankFilter === 'review' && (
            <div className="space-y-3">
              {allQuestions.filter((q) => q.validationStatus !== 'verified').length === 0 ? (
                <div className="rounded-3xl border border-[#EDE4D8] bg-white p-8 text-center text-sm text-[#6C6E8A]">
                  Review queue is empty. All active items are verified.
                </div>
              ) : (
                allQuestions
                  .filter((q) => q.validationStatus !== 'verified')
                  .map((q) => (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-[#8C5A08]">
                            {q.id} · {q.validationStatus} · {q.provenance}
                          </div>
                          <div className="mt-1 text-sm font-bold text-[#26234C]">{q.questionText}</div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateQuestionStatus(q.id, 'verified')}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#117A5A] px-3 py-1.5 text-xs font-bold text-white"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateQuestionStatus(q.id, 'rejected')}
                            className="rounded-xl border border-[#F5CBD8] bg-[#FFE4EC] px-3 py-1.5 text-xs font-bold text-[#8A2346]"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          )}
        </div>
      )}

      {/* EDIT GOAL & AVAILABILITY MODAL */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#26234C]/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Goal and Study Availability"
          onClick={() => setGoalModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#EDE4D8] bg-[#FFF9F2] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#EDE4D8] pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#26234C]">
                  Edit Goal &amp; Availability
                </h2>
                <p className="mt-1 text-xs text-[#6C6E8A]">
                  Updates your personalized roadmap while keeping your starting baseline ({baselineTotal ?? scores.total}) permanently intact.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                aria-label="Close goal editor"
                className="rounded-full p-2 text-[#6C6E8A] hover:bg-[#F0E8DE] hover:text-[#26234C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Target Score */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="edit-target-score" className="text-xs font-bold text-[#26234C]">
                  Target Score (400–1600)
                </label>
                <input
                  id="edit-target-score"
                  type="number"
                  min={400}
                  max={1600}
                  step={10}
                  value={draftTarget}
                  onChange={(e) => setDraftTarget(Number(e.target.value))}
                  className="math-expr w-24 rounded-xl border border-[#D9CFC2] bg-white px-2.5 py-1 text-right text-sm font-bold text-[#26234C]"
                />
              </div>
              <input
                type="range"
                min={400}
                max={1600}
                step={10}
                value={clampTargetScore(draftTarget)}
                onChange={(e) => setDraftTarget(Number(e.target.value))}
                className="w-full accent-[#6B57D8]"
              />
              <div className="flex flex-wrap gap-1.5">
                {TARGET_SCORE_PRESETS.map((preset) => (
                  <button
                    key={preset.score}
                    type="button"
                    onClick={() => setDraftTarget(preset.score)}
                    className={`rounded-xl px-2.5 py-1 text-xs font-bold tabular-nums ${
                      clampTargetScore(draftTarget) === preset.score
                        ? 'bg-[#6B57D8] text-white'
                        : 'border border-[#EDE4D8] bg-white text-[#4B4E6D]'
                    }`}
                  >
                    {preset.score}
                  </button>
                ))}
              </div>
            </div>

            {/* Timeline */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="edit-timeline-weeks" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#26234C]">
                  <Calendar className="h-3.5 w-3.5 text-[#5B45B8]" /> Timeline (weeks)
                </label>
                <input
                  id="edit-timeline-weeks"
                  type="number"
                  min={2}
                  max={104}
                  value={draftWeeks}
                  onChange={(e) => setDraftWeeks(Number(e.target.value))}
                  className="math-expr w-20 rounded-xl border border-[#D9CFC2] bg-white px-2.5 py-1 text-right text-sm font-bold text-[#26234C]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TIMELINE_PRESETS_MONTHS.map((mo) => {
                  const wks = Math.round(mo * 4.33);
                  return (
                    <button
                      key={mo}
                      type="button"
                      onClick={() => setDraftWeeks(wks)}
                      className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                        Math.abs(draftWeeks - wks) <= 1
                          ? 'bg-[#26234C] text-white'
                          : 'border border-[#EDE4D8] bg-white text-[#4B4E6D]'
                      }`}
                    >
                      {mo} mo
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Daily Availability */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="edit-daily-mins" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#26234C]">
                  <Clock className="h-3.5 w-3.5 text-[#0F4C81]" /> Daily Study Minutes
                </label>
                <input
                  id="edit-daily-mins"
                  type="number"
                  min={15}
                  max={360}
                  step={5}
                  value={draftDailyMins}
                  onChange={(e) => setDraftDailyMins(Number(e.target.value))}
                  className="math-expr w-20 rounded-xl border border-[#D9CFC2] bg-white px-2.5 py-1 text-right text-sm font-bold text-[#26234C]"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DAILY_MINUTES_PRESETS.map((m) => (
                  <button
                    key={m.minutes}
                    type="button"
                    onClick={() => setDraftDailyMins(m.minutes)}
                    className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                      draftDailyMins === m.minutes
                        ? 'bg-[#0F4C81] text-white'
                        : 'border border-[#EDE4D8] bg-white text-[#4B4E6D]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Feasibility Preview */}
            <div
              className={`rounded-2xl border p-4 text-xs space-y-1.5 ${
                liveFeasibility.level === 'extreme' || liveFeasibility.level === 'very_ambitious'
                  ? 'border-[#F3D27A] bg-[#FFF7D6] text-[#5C3806]'
                  : 'border-[#B2E8CF] bg-[#E2FAEE] text-[#0E6A4E]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                {liveFeasibility.level === 'realistic' ? (
                  <Info className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                {liveFeasibility.headline}
              </div>
              <p className="leading-relaxed">{liveFeasibility.explanation}</p>
              <p className="font-semibold">{liveFeasibility.recommendation}</p>
            </div>

            {/* Reason note */}
            <div className="space-y-1">
              <label htmlFor="edit-plan-reason" className="text-xs font-bold text-[#26234C]">
                Revision note (optional)
              </label>
              <input
                id="edit-plan-reason"
                type="text"
                value={draftReason}
                onChange={(e) => setDraftReason(e.target.value)}
                placeholder="e.g., Moving exam date earlier or busy school week"
                className="w-full rounded-xl border border-[#D9CFC2] bg-white px-3 py-2 text-xs text-[#26234C]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="rounded-xl border border-[#EDE4D8] bg-white px-4 py-2.5 text-xs font-bold text-[#4B4E6D]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveGoal}
                className="rounded-xl bg-[#6B57D8] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#5B45B8]"
              >
                Save &amp; Recalculate Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
