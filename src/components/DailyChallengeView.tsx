import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { DOMAINS, SKILLS } from '../data/curriculum.ts';
import { stripAnswerKey } from '../data/questions.ts';
import {
  buildDailyChallengeRecord,
  computeDailyChallengeStats,
  formatReadableDateKey,
  getDailyChallengeSet,
  getTodayDateKey,
} from '../lib/dailyChallenge.ts';
import { evaluateSafeArithmetic } from '../lib/diagnosticEngine.ts';
import { evaluateAnswer } from '../lib/evaluator.ts';
import { getDomainWorld } from '../lib/studyPlan.ts';
import { useShiko } from '../context/ShikoContext.tsx';
import type {
  DailyChallengeAttemptRecord,
  DailyChallengeSessionRecord,
  PublicQuestion,
  StudentState,
} from '../types/sat.ts';
import { MathFormulaModal } from './MathFormulaModal.tsx';
import { MathText } from './MathText.tsx';
import { VisualDataTable } from './VisualLabs.tsx';

interface DailyChallengeViewProps {
  state: StudentState;
  onSaveDailyChallenge: (record: DailyChallengeSessionRecord) => void;
  onOpenTutorForQuestion: (question: PublicQuestion, attempt: string) => void;
  onNavigateToDrill?: () => void;
  onNavigateToExam?: () => void;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatMistakeTag(tag: string): string {
  return tag
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function DailyChallengeView({
  state,
  onSaveDailyChallenge,
  onOpenTutorForQuestion,
  onNavigateToDrill,
  onNavigateToExam,
}: DailyChallengeViewProps) {
  const shiko = useShiko();
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const challenge = useMemo(() => getDailyChallengeSet(todayKey), [todayKey]);
  const history = useMemo(
    () => state.dailyChallengeHistory ?? [],
    [state.dailyChallengeHistory],
  );
  const stats = useMemo(
    () => computeDailyChallengeStats(history, todayKey),
    [history, todayKey],
  );
  const todayCompletedRecord = useMemo(
    () => history.find((h) => h.dateKey === todayKey) ?? null,
    [history, todayKey],
  );

  const [phase, setPhase] = useState<'hub' | 'running' | 'summary'>('hub');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    isCorrect: boolean;
    correctAnswer: string;
    misconceptionTag: string | null;
  } | null>(null);
  const [attempts, setAttempts] = useState<DailyChallengeAttemptRecord[]>([]);
  const [completedRecord, setCompletedRecord] = useState<DailyChallengeSessionRecord | null>(null);
  const [qSeconds, setQSeconds] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);

  const [formulaOpen, setFormulaOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');
  const [calcOut, setCalcOut] = useState<string | null>(null);

  useEffect(() => {
    if (phase !== 'running' || feedback) return;
    const t = window.setInterval(() => {
      setQSeconds((s) => s + 1);
      setTotalSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, feedback]);

  const currentQuestion = challenge.questions[currentIndex] ?? null;

  const startChallenge = () => {
    setCurrentIndex(0);
    setSelectedAnswer('');
    setValidationMsg(null);
    setFeedback(null);
    setAttempts([]);
    setCompletedRecord(null);
    setQSeconds(0);
    setTotalSeconds(0);
    setPhase('running');
    shiko.curious("Daily Hard SAT Challenge started! Six tough questions—take your time and verify each step.");
  };

  const handleSubmit = () => {
    if (!currentQuestion) return;
    if (!selectedAnswer.trim()) {
      setValidationMsg('Select an option or enter a response before checking.');
      return;
    }
    setValidationMsg(null);

    const ev = evaluateAnswer(currentQuestion, selectedAnswer);
    const attempt: DailyChallengeAttemptRecord = {
      questionId: currentQuestion.id,
      domainId: currentQuestion.domainId,
      skillId: currentQuestion.skillId,
      subject: currentQuestion.subject === 'rw' ? 'rw' : 'math',
      difficulty: currentQuestion.learnDifficulty === 'very_hard' ? 'very_hard' : 'hard',
      format: currentQuestion.format,
      isCorrect: ev.isCorrect,
      submittedAnswer: selectedAnswer,
      correctAnswer: ev.correctAnswer,
      responseTimeSeconds: qSeconds,
      misconceptionTag: ev.isCorrect
        ? null
        : (ev.misconceptionTag ?? currentQuestion.misconceptionTags[0] ?? 'reasoning_check_needed'),
    };

    setAttempts((prev) => [...prev, attempt]);
    setFeedback({
      isCorrect: ev.isCorrect,
      correctAnswer: ev.correctAnswer,
      misconceptionTag: attempt.misconceptionTag,
    });

    if (ev.isCorrect) shiko.celebrate('Sharp reasoning on a tough SAT question!');
    else shiko.comfort('Tough item—check the step-by-step logic below and lock in the trap pattern.');
  };

  const handleNext = () => {
    if (currentIndex + 1 >= challenge.questions.length) {
      const record = buildDailyChallengeRecord(todayKey, attempts);
      setCompletedRecord(record);
      onSaveDailyChallenge(record);
      setPhase('summary');
      return;
    }
    setCurrentIndex((i) => i + 1);
    setSelectedAnswer('');
    setValidationMsg(null);
    setFeedback(null);
    setQSeconds(0);
  };

  const handleEvalCalc = () => {
    const val = evaluateSafeArithmetic(calcExpr);
    setCalcOut(!val || val === 'Error' ? 'Invalid expression' : val);
  };

  // === SUMMARY VIEW ===
  if (phase === 'summary' && completedRecord) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-20 md:pb-12">
        <section className="rounded-3xl border border-[#F5B0C4] bg-gradient-to-br from-[#FFF1F5] via-[#FFF9F2] to-[#F0EBFF] p-6 shadow-sm sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F2D5DF] pb-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#9F1239]">
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span>Challenge Complete · {formatReadableDateKey(completedRecord.dateKey)}</span>
              </div>
              <h1 className="font-display text-2xl font-extrabold text-[#26234C] sm:text-3xl tabular-nums">
                {completedRecord.correctCount} / {completedRecord.totalQuestions} Correct ({completedRecord.accuracyPct}%)
              </h1>
              <p className="text-xs text-[#6C6E8A] tabular-nums">
                Total time: {formatClock(completedRecord.totalTimeSeconds)} · Avg {completedRecord.avgTimeSeconds}s / question · +{completedRecord.xpEarned} Study XP (tracked separately from mastery)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPhase('hub')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#DFD5C8] bg-white px-4 py-2 text-xs font-bold text-[#26234C] hover:bg-[#FFF9F2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Challenge Hub</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[#F5B0C4] bg-white p-4">
              <div className="text-[11px] font-bold text-[#9F1239]">Current Streak</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
                {stats.currentStreak}d
              </div>
            </div>
            <div className="rounded-2xl border border-[#D8CFFA] bg-white p-4">
              <div className="text-[11px] font-bold text-[#5235B0]">Best Streak</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
                {stats.bestStreak}d
              </div>
            </div>
            <div className="rounded-2xl border border-[#9ADEC5] bg-white p-4">
              <div className="text-[11px] font-bold text-[#0F4C3A]">Overall Accuracy</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
                {stats.overallAccuracyPct !== null ? `${stats.overallAccuracyPct}%` : '—'}
              </div>
            </div>
            <div className="rounded-2xl border border-[#B9DDFB] bg-white p-4">
              <div className="text-[11px] font-bold text-[#0F4C81]">Avg Pace</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
                {stats.avgSecondsPerQuestion !== null ? `${stats.avgSecondsPerQuestion}s` : '—'}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h2 className="font-display text-base font-extrabold text-[#26234C]">Question Breakdown</h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {completedRecord.attempts.map((a, idx) => {
                const dom = DOMAINS.find((d) => d.id === a.domainId);
                return (
                  <div
                    key={`${a.questionId}-${idx}`}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs ${
                      a.isCorrect
                        ? 'border-[#BCE9CF] bg-[#F4FDF7]'
                        : 'border-[#F3B6C6] bg-[#FFF5F7]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {a.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15805D]" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-[#BE123C]" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-[#26234C] truncate">
                          Q{idx + 1} · {dom?.shortName ?? a.domainId}
                        </div>
                        <div className="text-[11px] text-[#6C6E8A] capitalize">
                          {a.difficulty.replace('_', ' ')} · {a.format === 'student_produced_response' ? 'SPR' : 'MCQ'}
                        </div>
                      </div>
                    </div>
                    <span className="font-bold tabular-nums text-[#4B4E6D] shrink-0">
                      {a.responseTimeSeconds}s
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {completedRecord.recurringMistakeTags.length > 0 && (
            <div className="rounded-2xl border border-[#F3D27A] bg-[#FFF7D6] p-4 text-xs text-[#5C3806]">
              <strong>Mistake patterns flagged today:</strong>{' '}
              {completedRecord.recurringMistakeTags.map(formatMistakeTag).join(', ')}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            {onNavigateToDrill && (
              <button
                type="button"
                onClick={onNavigateToDrill}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#6344C6] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5235B0]"
              >
                <span>Open Drill Studio</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            {onNavigateToExam && (
              <button
                type="button"
                onClick={onNavigateToExam}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#DFD5C8] bg-white px-5 py-2.5 text-sm font-bold text-[#26234C] hover:bg-[#FFF9F2]"
              >
                <span>Daily Full Mock Exam</span>
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  // === ACTIVE QUESTION RUNNER ===
  if (phase === 'running' && currentQuestion) {
    const dom = DOMAINS.find((d) => d.id === currentQuestion.domainId);
    const world = getDomainWorld(currentQuestion.domainId);
    const skill = SKILLS.find((s) => s.id === currentQuestion.skillId);

    return (
      <div className="mx-auto max-w-4xl space-y-5 pb-20 md:pb-12">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F5B0C4] bg-white px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPhase('hub')}
              className="inline-flex items-center gap-1 rounded-xl border border-[#DFD5C8] px-3 py-1.5 text-xs font-bold text-[#4B4E6D] hover:text-[#26234C]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exit</span>
            </button>
            <div className="text-xs font-extrabold text-[#9F1239] tabular-nums">
              Daily Hard SAT · Q{currentIndex + 1} of {challenge.questions.length}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF1F5] px-2.5 py-1 font-bold text-[#9F1239] tabular-nums">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {qSeconds}s (Total {formatClock(totalSeconds)})
            </span>
            {currentQuestion.subject === 'math' && (
              <>
                <button
                  type="button"
                  onClick={() => setCalcOpen((o) => !o)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DFD5C8] bg-[#FFFDF9] px-2.5 py-1 font-semibold text-[#26234C]"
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
              </>
            )}
          </div>
        </div>

        {calcOpen && currentQuestion.subject === 'math' && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#DFD5C8] bg-white p-4 shadow-xs">
            <input
              type="text"
              aria-label="Calculator expression"
              value={calcExpr}
              onChange={(e) => setCalcExpr(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleEvalCalc()}
              placeholder="e.g. sqrt(144) * 3/2"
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
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="rounded-3xl border border-[#DFD5C8] bg-white p-6 shadow-xs sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDE4D8] pb-3 text-xs text-[#6C6E8A]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold" style={{ color: world.accentHex }}>
                {dom?.shortName ?? currentQuestion.domainId}
              </span>
              <span aria-hidden="true">·</span>
              <span>{skill?.name ?? currentQuestion.subskill}</span>
              <span aria-hidden="true">·</span>
              <span className="font-bold capitalize text-[#9F1239]">
                {currentQuestion.learnDifficulty.replace('_', ' ')}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {currentQuestion.format === 'student_produced_response' ? 'SPR' : 'MCQ'}
              </span>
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

                let cls = 'border-[#DFD5C8] bg-[#FFFDF9] hover:border-[#9F1239] text-[#26234C]';
                if (isRightOpt) cls = 'border-[#15805D] bg-[#E6FBF3] text-[#0F4C3A]';
                else if (isWrongChosen) cls = 'border-[#C24D2C] bg-[#FFECE4] text-[#6B2714]';
                else if (chosen) cls = 'border-[#9F1239] bg-[#FFF1F5] text-[#26234C]';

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
              <label htmlFor="daily-spr-input" className="block text-xs font-semibold text-[#4B4E6D]">
                Student-Produced Response (exact integer, decimal, or fraction like 5/8)
              </label>
              <input
                id="daily-spr-input"
                type="text"
                disabled={Boolean(feedback)}
                value={selectedAnswer}
                onChange={(e) => {
                  setSelectedAnswer(e.target.value);
                  setValidationMsg(null);
                }}
                onKeyDown={(e) => e.key === 'Enter' && !feedback && handleSubmit()}
                placeholder="Type your exact answer..."
                className="math-expr w-full max-w-xs rounded-xl border-2 border-[#DFD5C8] bg-[#FFFDF9] px-4 py-3 text-base text-[#26234C] focus:border-[#9F1239] focus:outline-none"
              />
            </div>
          )}

          {validationMsg && <p className="text-xs font-semibold text-[#C24D2C]">{validationMsg}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-[#6C6E8A]">
              Target pace: ~{currentQuestion.estimatedSeconds ?? 110}s
            </span>
            {!feedback ? (
              <button
                type="button"
                onClick={handleSubmit}
                className="min-h-[44px] rounded-2xl bg-[#9F1239] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#881337]"
              >
                Check Answer
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#26234C] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#191638]"
              >
                <span>
                  {currentIndex + 1 >= challenge.questions.length ? 'Finish Daily Challenge' : 'Next Question'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {feedback && (
          <div className="rounded-3xl border border-[#DFD5C8] bg-white p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2.5 border-b border-[#EDE4D8] pb-3">
              {feedback.isCorrect ? (
                <CheckCircle2 className="h-6 w-6 text-[#15805D]" aria-hidden="true" />
              ) : (
                <XCircle className="h-6 w-6 text-[#BE123C]" aria-hidden="true" />
              )}
              <div>
                <div className="font-display text-base font-extrabold text-[#26234C]">
                  {feedback.isCorrect ? 'Correct!' : `Correct answer: ${feedback.correctAnswer}`}
                </div>
                {!feedback.isCorrect && feedback.misconceptionTag && (
                  <div className="text-xs text-[#6C6E8A]">
                    Pattern to watch: {formatMistakeTag(feedback.misconceptionTag)}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              {currentQuestion.solutionSteps.map((st, idx) => (
                <div key={idx} className="rounded-xl border border-[#EDE4D8] bg-[#FFFDF9] p-3.5 text-xs space-y-1">
                  <div className="font-bold text-[#9F1239]">{st.title}</div>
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

  // === HUB VIEW ===
  return (
    <div className="mx-auto max-w-5xl space-y-7 pb-20 md:pb-12">
      <section className="rounded-3xl border border-[#F5B0C4] bg-gradient-to-br from-[#FFF1F5] via-[#FFF9F2] to-[#F0EBFF] p-6 shadow-sm sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#9F1239]">
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>Daily Hard SAT Challenge · {formatReadableDateKey(todayKey)}</span>
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#26234C] sm:text-3xl">
              Six Tough Digital SAT Questions, Fresh Every Day
            </h1>
            <p className="text-sm leading-relaxed text-[#4B4E6D]">
              Strictly Hard and Very Hard verified items rotating across all eight official domains over time—3 Math and 3 Reading &amp; Writing interleaved, including Student-Produced Response (SPR) formats with zero number-swap clones or overlap with Learn or Drill.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFormulaOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-[#C2B1FA] bg-white px-4 py-2 text-xs font-semibold text-[#352275] hover:bg-[#F0EBFF]"
            >
              <BookMarked className="h-4 w-4" aria-hidden="true" />
              <span>Formula Sheet</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#F5B0C4] bg-white/90 p-4">
            <div className="text-xs font-bold text-[#9F1239]">Today&apos;s Mix</div>
            <div className="mt-1 font-display text-lg font-extrabold text-[#26234C] tabular-nums">
              {challenge.questions.length} Hard Qs · ~{Math.round(challenge.targetSeconds / 60)} min
            </div>
            <div className="mt-1 text-xs text-[#6C6E8A]">
              3 Math (incl. SPR) + 3 Reading &amp; Writing
            </div>
          </div>
          <div className="rounded-2xl border border-[#D8CFFA] bg-white/90 p-4">
            <div className="text-xs font-bold text-[#5235B0]">Domains Today</div>
            <div className="mt-1 text-xs font-semibold leading-relaxed text-[#26234C]">
              {challenge.domainsCovered
                .map((id) => DOMAINS.find((d) => d.id === id)?.shortName ?? id)
                .join(' · ')}
            </div>
          </div>
          <div className="rounded-2xl border border-[#9ADEC5] bg-white/90 p-4">
            <div className="text-xs font-bold text-[#0F4C3A]">Today&apos;s Status</div>
            <div className="mt-1 font-display text-lg font-extrabold text-[#26234C]">
              {todayCompletedRecord
                ? `Completed (${todayCompletedRecord.correctCount}/${todayCompletedRecord.totalQuestions})`
                : 'Ready to Solve'}
            </div>
            <div className="mt-1 text-xs text-[#6C6E8A]">
              {todayCompletedRecord ? 'Come back tomorrow for a new set' : 'New rotation locks in daily'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={startChallenge}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#9F1239] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#881337]"
          >
            {todayCompletedRecord ? (
              <>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Replay Today&apos;s Challenge</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Start Today&apos;s Challenge</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
          {onNavigateToDrill && (
            <button
              type="button"
              onClick={onNavigateToDrill}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-[#DFD5C8] bg-white px-5 py-3 text-sm font-bold text-[#26234C] hover:bg-[#FFF9F2]"
            >
              <span>Practice in Drill Studio</span>
            </button>
          )}
        </div>
      </section>

      {/* Streak & Performance Dashboard */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-3xl border border-[#F5B0C4] bg-white p-5">
          <div className="text-xs font-bold text-[#9F1239]">Current Streak</div>
          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
            {stats.currentStreak} day{stats.currentStreak === 1 ? '' : 's'}
          </div>
          <div className="mt-0.5 text-[11px] text-[#6C6E8A]">Best: {stats.bestStreak}d</div>
        </div>
        <div className="rounded-3xl border border-[#D8CFFA] bg-white p-5">
          <div className="text-xs font-bold text-[#5235B0]">Days Completed</div>
          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
            {stats.totalDaysCompleted}
          </div>
          <div className="mt-0.5 text-[11px] text-[#6C6E8A]">
            {stats.domainsCoveredRecently.length}/8 domains recently
          </div>
        </div>
        <div className="rounded-3xl border border-[#9ADEC5] bg-white p-5">
          <div className="text-xs font-bold text-[#0F4C3A]">Overall Accuracy</div>
          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
            {stats.overallAccuracyPct !== null ? `${stats.overallAccuracyPct}%` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-[#6C6E8A]">Hard &amp; Very Hard items</div>
        </div>
        <div className="rounded-3xl border border-[#B9DDFB] bg-white p-5">
          <div className="text-xs font-bold text-[#0F4C81]">Avg Solving Time</div>
          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#26234C]">
            {stats.avgSecondsPerQuestion !== null ? `${stats.avgSecondsPerQuestion}s` : '—'}
          </div>
          <div className="mt-0.5 text-[11px] text-[#6C6E8A]">Per challenge question</div>
        </div>
      </section>

      {/* Recurring Mistakes */}
      {stats.topRecurringMistakes.length > 0 && (
        <section className="rounded-3xl border border-[#F3D27A] bg-[#FFF7D6]/70 p-5 space-y-2.5">
          <h2 className="font-display text-base font-extrabold text-[#5C3806]">
            Recurring Challenge Mistakes
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {stats.topRecurringMistakes.map((m) => (
              <div
                key={m.tag}
                className="flex items-center justify-between rounded-xl border border-[#F3D27A] bg-white px-3.5 py-2.5 text-xs"
              >
                <span className="font-semibold text-[#26234C]">{formatMistakeTag(m.tag)}</span>
                <span className="font-bold tabular-nums text-[#B45309]">{m.count}×</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Challenge History */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#9F1239]" aria-hidden="true" />
          <h2 className="font-display text-lg font-extrabold text-[#26234C]">
            Daily Challenge History
          </h2>
        </div>
        {history.length === 0 ? (
          <div className="rounded-2xl border border-[#EDE4D8] bg-white p-6 text-center text-sm text-[#6C6E8A]">
            Complete today&apos;s challenge to start building your streak and accuracy log.
          </div>
        ) : (
          <div className="space-y-2.5">
            {history.slice(0, 14).map((rec, idx) => (
              <div
                key={`${rec.dateKey}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#EDE4D8] bg-white px-5 py-4 text-xs shadow-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-display text-sm font-bold text-[#26234C]">
                    {formatReadableDateKey(rec.dateKey)}
                  </div>
                  <div className="text-[#6C6E8A]">
                    {rec.domainsCovered
                      .map((id) => DOMAINS.find((d) => d.id === id)?.shortName ?? id)
                      .join(' · ')}
                  </div>
                </div>
                <div className="flex items-center gap-4 tabular-nums">
                  <div className="text-right">
                    <div className="font-display text-base font-extrabold text-[#9F1239]">
                      {rec.correctCount}/{rec.totalQuestions} ({rec.accuracyPct}%)
                    </div>
                    <div className="text-[11px] text-[#6C6E8A]">
                      Avg {rec.avgTimeSeconds}s / Q · {formatClock(rec.totalTimeSeconds)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <MathFormulaModal open={formulaOpen} onClose={() => setFormulaOpen(false)} />
    </div>
  );
}
