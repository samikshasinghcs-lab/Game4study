import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { DOMAINS } from '../data/curriculum.ts';
import { getDiagnosticQuestionById } from '../data/diagnosticBank/index.ts';
import { formatReadableDateKey } from '../lib/dailyChallenge.ts';
import {
  buildDailyMockPlan,
  computeMockDeltas,
  getExamAccuracyPct,
  getExamAvgSecondsPerQuestion,
} from '../lib/dailyMockEngine.ts';
import {
  EXAM_MODULE_SPECS,
  TOTAL_EXAM_QUESTIONS,
  clearExamSession,
  computeRemainingSeconds,
  loadExamSession,
  snapshotToExamSummary,
} from '../lib/diagnosticEngine.ts';
import { getDomainWorld } from '../lib/studyPlan.ts';
import { useShiko } from '../context/ShikoContext.tsx';
import type {
  DiagnosticSessionState,
  DiagnosticSnapshot,
  ExamSessionSummary,
  FullExamStage,
  QuestionItem,
  StudentState,
} from '../types/sat.ts';
import { FullSatExam } from './FullSatExam.tsx';
import { MathText } from './MathText.tsx';
import { ShikoAvatar } from './ShikoCompanion.tsx';

type SimulatorStage = 'intro' | 'exam' | 'results';

interface ExamSimulatorViewProps {
  state: StudentState;
  allQuestions?: QuestionItem[];
  onSaveExamResult: (summary: ExamSessionSummary) => void;
}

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

function formatDelta(val: number, suffix = ''): string {
  if (val === 0) return `0${suffix}`;
  return `${val > 0 ? '+' : ''}${val}${suffix}`;
}

export function ExamSimulatorView({ state, onSaveExamResult }: ExamSimulatorViewProps) {
  const shiko = useShiko();
  const dailyMock = useMemo(() => buildDailyMockPlan(), []);
  const [stage, setStage] = useState<SimulatorStage>('intro');
  const [savedSession, setSavedSession] = useState<DiagnosticSessionState | null>(null);
  const [activeResumeSession, setActiveResumeSession] = useState<DiagnosticSessionState | null>(null);
  const [lastSnapshot, setLastSnapshot] = useState<DiagnosticSnapshot | null>(null);
  const [result, setResult] = useState<ExamSessionSummary | null>(null);
  const [previousForResult, setPreviousForResult] = useState<ExamSessionSummary | null>(null);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    if (stage === 'intro') {
      setSavedSession(loadExamSession('simulator'));
    }
  }, [stage]);

  const startFreshExam = () => {
    clearExamSession('simulator');
    setSavedSession(null);
    setActiveResumeSession(null);
    setResult(null);
    setPreviousForResult(null);
    setLastSnapshot(null);
    setStage('exam');
    shiko.curious('Full 98-question adaptive simulation started! I’ll rest quietly while each timer runs.');
  };

  const resumeExam = () => {
    if (!savedSession) return;
    setActiveResumeSession(savedSession);
    setStage('exam');
  };

  if (stage === 'exam') {
    return (
      <FullSatExam
        mode="simulator"
        dailyMockPlan={dailyMock}
        initialSession={activeResumeSession}
        onComplete={(snapshot) => {
          clearExamSession('simulator');
          const base = snapshotToExamSummary(snapshot, state.examHistory.length + 1);
          const totalCorrect =
            base.rwModule1Correct +
            base.rwModule2Correct +
            base.mathModule1Correct +
            base.mathModule2Correct;
          const totalQs =
            base.rwModule1Total +
            base.rwModule2Total +
            base.mathModule1Total +
            base.mathModule2Total;
          const summary: ExamSessionSummary = {
            ...base,
            title: dailyMock.title,
            mockDate: dailyMock.mockDate,
            examKind: 'daily_mock',
            accuracyPct: totalQs > 0 ? Math.round((totalCorrect / totalQs) * 100) : 0,
            avgSecondsPerQuestion: totalQs > 0 ? Math.round(base.totalDurationSeconds / totalQs) : 0,
          };
          setPreviousForResult(state.examHistory[0] ?? null);
          setSavedSession(null);
          setActiveResumeSession(null);
          setLastSnapshot(snapshot);
          setResult(summary);
          onSaveExamResult(summary);
          setStage('results');
          shiko.celebrate('You finished the full 98-question adaptive Digital SAT simulation! So proud of your focus.');
        }}
        onExit={() => {
          setSavedSession(loadExamSession('simulator'));
          setStage('intro');
        }}
      />
    );
  }

  if (stage === 'results' && result) {
    const resultDelta = computeMockDeltas(result, previousForResult);
    const resultAcc = getExamAccuracyPct(result);
    const resultAvgSec = getExamAvgSecondsPerQuestion(result);

    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-20 md:pb-12">
        <div className="space-y-6 rounded-3xl border border-[#EDE4D8] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EDE4D8] pb-5">
            <div className="flex items-center gap-4">
              <ShikoAvatar mood="celebrate" size={76} className="hidden sm:block" />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#0E6A4E]">
                  {result.title} Complete · Practice Estimate
                </div>
                <h2 className="mt-1 font-display text-3xl font-bold tabular-nums text-[#26234C]">
                  Estimated Score: {result.totalEstimatedScore} / 1600
                  {resultDelta && (
                    <span
                      className={`ml-2.5 text-lg font-extrabold ${
                        resultDelta.totalDelta >= 0 ? 'text-[#15805D]' : 'text-[#BE123C]'
                      }`}
                    >
                      ({formatDelta(resultDelta.totalDelta)} vs prev)
                    </span>
                  )}
                </h2>
                <p className="mt-1 text-xs text-[#6C6E8A] tabular-nums">
                  Accuracy: {resultAcc}%
                  {resultDelta ? ` (${formatDelta(resultDelta.accuracyDeltaPct, '%')})` : ''} · Avg time:{' '}
                  {resultAvgSec}s/Q
                  {resultDelta ? ` (${formatDelta(resultDelta.avgSecDelta, 's')})` : ''} ·{' '}
                  {result.disclaimer}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStage('intro')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#EDE4D8] bg-[#FFF9F2] px-4 py-2 text-xs font-semibold text-[#26234C] hover:bg-[#F5ECE1]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Back to Simulator Home
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#D8CFFA] bg-[#F2EDFF] p-5">
              <div className="text-xs font-bold text-[#352275]">Reading &amp; Writing Practice Estimate</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                {result.rwEstimatedScore} / 800
                {resultDelta && (
                  <span
                    className={`ml-2 text-sm font-extrabold ${
                      resultDelta.rwDelta >= 0 ? 'text-[#15805D]' : 'text-[#BE123C]'
                    }`}
                  >
                    ({formatDelta(resultDelta.rwDelta)})
                  </span>
                )}
              </div>
              <div className="mt-2 text-xs tabular-nums text-[#4B4E6D]">
                Mod 1: {result.rwModule1Correct}/{result.rwModule1Total} · Routed to{' '}
                {result.rwModule2Route === 'higher' ? 'Mod 2B (Higher)' : 'Mod 2A (Standard)'} · Mod 2:{' '}
                {result.rwModule2Correct}/{result.rwModule2Total}
              </div>
              {result.rwTheta !== undefined && result.rwSe !== undefined && (
                <div className="mt-1 text-[11px] tabular-nums text-[#6C6E8A]">
                  IRT θ = {result.rwTheta.toFixed(2)} (SE = {result.rwSe.toFixed(2)})
                </div>
              )}
            </div>
            <div className="rounded-2xl border border-[#B9DDFB] bg-[#E0F2FE] p-5">
              <div className="text-xs font-bold text-[#0F4C81]">Math Practice Estimate</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#26234C]">
                {result.mathEstimatedScore} / 800
                {resultDelta && (
                  <span
                    className={`ml-2 text-sm font-extrabold ${
                      resultDelta.mathDelta >= 0 ? 'text-[#15805D]' : 'text-[#BE123C]'
                    }`}
                  >
                    ({formatDelta(resultDelta.mathDelta)})
                  </span>
                )}
              </div>
              <div className="mt-2 text-xs tabular-nums text-[#4B4E6D]">
                Mod 1: {result.mathModule1Correct}/{result.mathModule1Total} · Routed to{' '}
                {result.mathModule2Route === 'higher' ? 'Mod 2B (Higher)' : 'Mod 2A (Standard)'} · Mod 2:{' '}
                {result.mathModule2Correct}/{result.mathModule2Total}
              </div>
              {result.mathTheta !== undefined && result.mathSe !== undefined && (
                <div className="mt-1 text-[11px] tabular-nums text-[#6C6E8A]">
                  IRT θ = {result.mathTheta.toFixed(2)} (SE = {result.mathSe.toFixed(2)})
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#F3D27A] bg-[#FFF7D6] p-4 text-xs leading-relaxed text-[#5C3806]">
            <strong>Next step for accuracy:</strong> This run uses SAT QUEST’s original uncalibrated IRT item bank. Pair it with an official full-length practice test in College Board’s free <strong>Bluebook</strong> app to verify your officially equated score.
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-[#26234C]">Domain-Level Performance</h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {Object.entries(result.domainBreakdown).map(([domId, stats]) => {
                const dom = DOMAINS.find((d) => d.id === domId);
                const world = getDomainWorld(domId);
                const pct = Math.round((stats.correct / Math.max(1, stats.total)) * 100);
                const domDelta = resultDelta?.domainDeltas[domId];
                return (
                  <div
                    key={domId}
                    className="flex items-center justify-between rounded-2xl border px-4 py-3 text-xs"
                    style={{ backgroundColor: world.surfaceTint, borderColor: world.borderHex }}
                  >
                    <div>
                      <div className="font-bold text-[#26234C]">{dom?.name ?? domId}</div>
                      <div className="text-[11px]" style={{ color: world.deepTextHex }}>
                        {world.worldName}
                      </div>
                    </div>
                    <span className="math-expr font-bold tabular-nums text-[#26234C]">
                      {stats.correct}/{stats.total} ({pct}%)
                      {domDelta !== undefined && (
                        <span
                          className={`ml-1.5 text-[11px] font-extrabold ${
                            domDelta >= 0 ? 'text-[#15805D]' : 'text-[#BE123C]'
                          }`}
                        >
                          {formatDelta(domDelta, '%')}
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {lastSnapshot?.responseRecords && lastSnapshot.responseRecords.length > 0 && (
            <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFFBF6] p-4">
              <button
                type="button"
                onClick={() => setShowReview((v) => !v)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="font-display text-sm font-bold text-[#26234C]">
                  Post-Exam Solution Review ({lastSnapshot.responseRecords.length} items)
                </span>
                {showReview ? (
                  <ChevronUp className="h-4 w-4 text-[#5B45B8]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#5B45B8]" />
                )}
              </button>

              {showReview && (
                <div className="mt-3 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                  {lastSnapshot.responseRecords.map((rec) => {
                    const q = getDiagnosticQuestionById(rec.questionId);
                    if (!q) return null;
                    return (
                      <div
                        key={rec.questionId}
                        className={`rounded-xl border p-3 text-xs ${
                          rec.isCorrect
                            ? 'border-[#BCE9CF] bg-[#F4FDF7]'
                            : 'border-[#F3B6C6] bg-[#FFF7F9]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#26234C]">
                            {rec.isCorrect ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#147A46]" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 text-[#BE123C]" />
                            )}
                            {q.id}
                          </span>
                          <span className="tabular-nums text-[#6C6E8A]">
                            Your answer: <strong>{rec.submittedAnswer || 'Blank'}</strong> · Key:{' '}
                            <strong className="text-[#147A46]">{q.correctAnswer}</strong>
                          </span>
                        </div>
                        <div className="mt-1.5 font-medium text-[#26234C]">
                          <MathText text={q.questionText} />
                        </div>
                        {q.solutionSteps.length > 0 && (
                          <p className="mt-1.5 text-[#4B4E6D]">
                            <strong>{q.solutionSteps[0].title}:</strong>{' '}
                            <MathText text={q.solutionSteps[0].explanation} />
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const savedAnsweredCount = savedSession
    ? Object.values(savedSession.answers).filter((v) => v.trim() !== '').length
    : 0;
  const savedRemainingSec = savedSession
    ? computeRemainingSeconds(savedSession.moduleEndsAtMs)
    : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20 md:pb-12">
      <div className="relative space-y-6 overflow-hidden rounded-3xl border border-[#EDE4D8] bg-gradient-to-br from-[#F4EEFF] via-[#FFF9F2] to-[#E6F4FF] p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5B45B8]">
              <Sparkles className="h-3.5 w-3.5" /> {dailyMock.title} · {dailyMock.mockId}
            </div>
            <h1 className="font-display text-2xl font-bold text-[#26234C] sm:text-3xl">
              Daily Full-Length Adaptive SAT Mock
            </h1>
            <p className="text-sm leading-relaxed text-[#4B4E6D]">
              Fresh date-seeded 98-question rotation for {formatReadableDateKey(dailyMock.mockDate)}. Follows official Digital SAT timing and two-stage adaptive structure: 2 Reading &amp; Writing modules, a 10-minute intermission break, and 2 Math modules with built-in safe calculator, official reference sheet, choice eliminator, and review flags.
            </p>
          </div>
          <div className="hidden shrink-0 sm:block">
            <ShikoAvatar mood="curious" size={88} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#D8CFFA] bg-[#F2EDFF]/80 p-4">
            <div className="text-xs font-bold text-[#352275]">Reading &amp; Writing</div>
            <div className="mt-1 font-display text-lg font-bold tabular-nums text-[#26234C]">
              54 Qs · 64 min
            </div>
            <div className="mt-1 text-xs text-[#4B4E6D]">
              Module 1 (27 Qs, 32m) + adaptive Module 2A/2B (27 Qs, 32m)
            </div>
          </div>
          <div className="rounded-2xl border border-[#F3D27A] bg-[#FFF7D6]/90 p-4">
            <div className="text-xs font-bold text-[#5C3806]">Intermission Break</div>
            <div className="mt-1 font-display text-lg font-bold tabular-nums text-[#26234C]">
              10 min
            </div>
            <div className="mt-1 text-xs text-[#5C3806]">
              Stretch, hydrate, or skip ahead during practice
            </div>
          </div>
          <div className="rounded-2xl border border-[#B9DDFB] bg-[#E0F2FE]/85 p-4">
            <div className="text-xs font-bold text-[#0F4C81]">Mathematics</div>
            <div className="mt-1 font-display text-lg font-bold tabular-nums text-[#26234C]">
              44 Qs · 70 min
            </div>
            <div className="mt-1 text-xs text-[#4B4E6D]">
              Module 1 (22 Qs, 35m) + adaptive Module 2A/2B (22 Qs, 35m) · MCQ + SPR
            </div>
          </div>
        </div>

        {savedSession && (
          <div className="rounded-2xl border border-[#9FC8FA] bg-[#EFF6FF] p-4 text-xs text-[#1A3A78]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">In-progress exam simulation saved</p>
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
                  onClick={resumeExam}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E40AF]"
                >
                  <Play className="h-3.5 w-3.5" /> Resume Exam
                </button>
                <button
                  type="button"
                  onClick={startFreshExam}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#9FC8FA] bg-white px-4 py-2 text-xs font-semibold text-[#1A3A78] hover:bg-[#DBEAFE]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Start Fresh
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-start gap-3 rounded-2xl border border-[#EDE4D8] bg-white/90 p-4 text-xs leading-relaxed text-[#4B4E6D]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5B45B8]" />
          <div>
            <strong className="text-[#26234C]">Adaptive Routing &amp; Honest Scores:</strong> Module 2 routes using full Module 1 Bayesian EAP ability estimation (3PL IRT) — never single-item branching. All scores shown here are directional estimates from original uncalibrated items; pair with College Board’s <strong>Bluebook</strong> app for an officially equated score.
          </div>
        </div>

        <button
          type="button"
          onClick={startFreshExam}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#6B57D8] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#5B45B8]"
        >
          <Play className="h-4 w-4" /> Start Full 98-Question Exam
        </button>
      </div>

      {state.examHistory.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#26234C]">Previous Simulated Exams</h2>
            <span className="text-xs text-[#6C6E8A]">All scores are practice estimates (changes shown vs prior mock)</span>
          </div>
          <div className="space-y-2.5">
            {state.examHistory.map((ex, idx) => {
              const prevEx = state.examHistory[idx + 1] ?? null;
              const delta = computeMockDeltas(ex, prevEx);
              const accPct = getExamAccuracyPct(ex);
              const avgSec = getExamAvgSecondsPerQuestion(ex);
              return (
                <div
                  key={ex.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#EDE4D8] bg-white px-5 py-4 text-sm shadow-xs"
                >
                  <div>
                    <div className="font-bold text-[#26234C]">{ex.title}</div>
                    <div className="text-xs text-[#6C6E8A] tabular-nums">
                      {(ex.mockDate ?? ex.completedAt.slice(0, 10))} · Acc {accPct}% · Avg {avgSec}s/Q · RW {ex.rwModule2Route === 'higher' ? '2B' : '2A'} · Math {ex.mathModule2Route === 'higher' ? '2B' : '2A'}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-display text-lg font-bold text-[#352275]">
                      {ex.totalEstimatedScore} / 1600
                      {delta && (
                        <span
                          className={`ml-2 text-xs font-extrabold ${
                            delta.totalDelta >= 0 ? 'text-[#15805D]' : 'text-[#BE123C]'
                          }`}
                        >
                          ({formatDelta(delta.totalDelta)})
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#6C6E8A]">
                      Est. RW {ex.rwEstimatedScore}
                      {delta ? ` (${formatDelta(delta.rwDelta)})` : ''} · Math {ex.mathEstimatedScore}
                      {delta ? ` (${formatDelta(delta.mathDelta)})` : ''}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
