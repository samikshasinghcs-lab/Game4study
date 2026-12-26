import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { SKILLS } from '../data/curriculum.ts';
import { DRILL_MODE_BY_ID } from '../lib/drillEngine.ts';
import { FOUNDATION_LESSON_BY_ID } from '../data/foundations/graph.ts';
import type { DrillModeId, DrillSessionSummary } from '../types/sat.ts';

interface DrillResultsDashboardProps {
  summary: DrillSessionSummary;
  onStartMode: (mode: DrillModeId) => void;
  onRunAgain: () => void;
  onBackToHub: () => void;
  onOpenFoundationLesson: (lessonId: string) => void;
}

export function DrillResultsDashboard({
  summary,
  onStartMode,
  onRunAgain,
  onBackToHub,
  onOpenFoundationLesson,
}: DrillResultsDashboardProps) {
  const modeMeta = DRILL_MODE_BY_ID[summary.mode];
  const nextMeta = DRILL_MODE_BY_ID[summary.recommendedNextMode];
  const foundationLesson = summary.recommendedFoundationLessonId
    ? FOUNDATION_LESSON_BY_ID[summary.recommendedFoundationLessonId]
    : null;

  const targetAvg =
    summary.timeLimitSeconds && summary.totalAttempted > 0
      ? Math.round(summary.timeLimitSeconds / summary.totalAttempted)
      : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20 md:pb-12">
      {/* Summary Header */}
      <section className="rounded-3xl border border-[#DFD5C8] bg-white p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold" style={{ color: modeMeta.accentHex }}>
              {modeMeta.title} · Session Complete
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#26234C]">
              Drill Performance Summary
            </h1>
          </div>
          <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFF9F2] px-4 py-2 text-right">
            <div className="text-[11px] font-bold text-[#6C6E8A]">Study XP (separate from mastery)</div>
            <div className="font-display text-lg font-extrabold text-[#6344C6] tabular-nums">
              +{summary.xpEarned} XP
            </div>
          </div>
        </div>

        {/* Key metrics */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4">
            <div className="text-[11px] font-semibold text-[#6C6E8A]">Accuracy</div>
            <div className="font-display text-2xl font-extrabold text-[#26234C] tabular-nums">
              {summary.accuracyPct}%
            </div>
          </div>
          <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4">
            <div className="text-[11px] font-semibold text-[#6C6E8A]">Correct / Total</div>
            <div className="font-display text-2xl font-extrabold text-[#15805D] tabular-nums">
              {summary.correctCount}/{summary.totalAttempted}
            </div>
          </div>
          <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4">
            <div className="text-[11px] font-semibold text-[#6C6E8A]">Avg Time / Q</div>
            <div className="font-display text-2xl font-extrabold text-[#2563EB] tabular-nums">
              {summary.avgTimeSeconds}s
            </div>
            {targetAvg !== null && (
              <div className="text-[11px] text-[#6C6E8A]">Target: {targetAvg}s</div>
            )}
          </div>
          <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4">
            <div className="text-[11px] font-semibold text-[#6C6E8A]">Total Time</div>
            <div className="font-display text-2xl font-extrabold text-[#26234C] tabular-nums">
              {Math.floor(summary.totalTimeSeconds / 60)}m {summary.totalTimeSeconds % 60}s
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onStartMode(summary.recommendedNextMode)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#6344C6] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#5235B0]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Next: {nextMeta.title}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRunAgain}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#DFD5C8] bg-[#FFF9F2] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#26234C] hover:bg-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Run Again</span>
          </button>
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#DFD5C8] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#4B4E6D] hover:text-[#26234C]"
          >
            All Drill Modes
          </button>
        </div>

        <p className="text-xs text-[#6C6E8A]">
          <strong>Recommended next step:</strong> {summary.recommendedNextReason}
        </p>
      </section>

      {/* Prerequisite Gap CTA (only shown on repeated misses) */}
      {foundationLesson && (
        <section className="rounded-3xl border border-[#9ADEC5] bg-[#E6FBF3] p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Brain className="mt-0.5 h-6 w-6 shrink-0 text-[#15805D]" aria-hidden="true" />
            <div className="space-y-1">
              <div className="text-xs font-extrabold text-[#0F4C3A]">
                Prerequisite Gap Detected · Foundations Lab Recommended
              </div>
              <div className="font-display text-base font-extrabold text-[#26234C]">
                {foundationLesson.title}
              </div>
              <p className="text-xs text-[#0F4C3A]">{summary.recommendedFoundationReason}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenFoundationLesson(foundationLesson.id)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#15805D] px-4 py-2 text-xs font-bold text-white hover:bg-[#11694C]"
          >
            <span>Open Foundations Lesson</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Strongest vs Weakest Skills */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-3xl border border-[#9ADEC5] bg-white p-5 space-y-3 shadow-xs">
          <div className="inline-flex items-center gap-2 font-display text-base font-extrabold text-[#0F4C3A]">
            <TrendingUp className="h-4 w-4 text-[#15805D]" aria-hidden="true" />
            <span>Strongest Skills</span>
          </div>
          {summary.strongestSkills.length === 0 ? (
            <p className="text-xs text-[#6C6E8A]">Keep practicing to highlight your strongest areas.</p>
          ) : (
            <ul className="space-y-2">
              {summary.strongestSkills.map((sk) => (
                <li
                  key={sk.skillId}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#E6FBF3]/70 px-3 py-2 text-xs"
                >
                  <span className="font-bold text-[#26234C]">{sk.skillName}</span>
                  <span className="font-extrabold text-[#15805D] tabular-nums">
                    {sk.accuracyPct}% ({sk.correct}/{sk.attempted})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-[#F5B096] bg-white p-5 space-y-3 shadow-xs">
          <div className="inline-flex items-center gap-2 font-display text-base font-extrabold text-[#6B2714]">
            <TrendingDown className="h-4 w-4 text-[#C24D2C]" aria-hidden="true" />
            <span>Needs Revision</span>
          </div>
          {summary.weakestSkills.length === 0 ? (
            <p className="inline-flex items-center gap-1.5 text-xs text-[#15805D] font-semibold">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              No major weak spots detected in this session.
            </p>
          ) : (
            <ul className="space-y-2">
              {summary.weakestSkills.map((sk) => (
                <li
                  key={sk.skillId}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#FFECE4]/70 px-3 py-2 text-xs"
                >
                  <span className="font-bold text-[#26234C]">{sk.skillName}</span>
                  <span className="font-extrabold text-[#C24D2C] tabular-nums">
                    {sk.accuracyPct}% ({sk.correct}/{sk.attempted})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Mistakes Identified */}
      {summary.mistakesIdentified.length > 0 && (
        <section className="rounded-3xl border border-[#DFD5C8] bg-white p-5 space-y-3 shadow-xs">
          <div className="inline-flex items-center gap-2 font-display text-base font-extrabold text-[#26234C]">
            <Target className="h-4 w-4 text-[#B8336F]" aria-hidden="true" />
            <span>Mistakes Identified ({summary.mistakesIdentified.length})</span>
          </div>
          <div className="space-y-2">
            {summary.mistakesIdentified.map((m, idx) => {
              const skName = SKILLS.find((s) => s.id === m.skillId)?.name ?? m.skillId;
              const errLabel =
                m.errorType === 'careless'
                  ? 'Careless Slip'
                  : m.errorType === 'conceptual'
                    ? 'Conceptual Gap'
                    : m.errorType === 'time_pressure'
                      ? 'Time Pressure'
                      : 'Queued for Review';
              return (
                <div
                  key={`${m.questionId}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EDE4D8] bg-[#FFFDF9] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 shrink-0 text-[#C24D2C]" aria-hidden="true" />
                    <span className="font-bold text-[#26234C]">{skName}</span>
                    <span className="text-[#6C6E8A]">·</span>
                    <span className="text-[#6C6E8A]">
                      You: <strong>{m.submittedAnswer}</strong> · Correct: <strong className="text-[#15805D]">{m.correctAnswer}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-[#6C6E8A] tabular-nums">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {m.responseTimeSeconds}s
                    </span>
                    <span className="rounded-lg bg-[#FCE8F2] px-2 py-0.5 text-[11px] font-bold text-[#6E183F]">
                      {errLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
