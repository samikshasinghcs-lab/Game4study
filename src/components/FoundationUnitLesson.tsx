import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Lightbulb,
  MessageCircle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  ALL_FOUNDATION_CATEGORIES,
  getDependentLessons,
  getPrereqLessons,
} from '../data/foundations/graph.ts';
import type { FoundationLessonUnit } from '../data/foundations/types.ts';
import { SKILLS } from '../data/curriculum.ts';
import type { FoundationLessonProgress } from '../types/sat.ts';
import { FoundationVisualDiagram } from './FoundationVisualDiagram.tsx';
import { MathText } from './MathText.tsx';

interface FoundationUnitLessonProps {
  lesson: FoundationLessonUnit;
  progressMap: Record<string, FoundationLessonProgress>;
  onSelectLesson: (lessonId: string) => void;
  onBackToOverview: () => void;
  onSaveProgress: (lessonId: string, passed: boolean, scorePct: number) => void;
  onOpenSatPractice: (skillId: string, domainId: string) => void;
  onOpenTutorWithContext: (topic: string, skillName: string, prompt?: string) => void;
}

export function FoundationUnitLesson({
  lesson,
  progressMap,
  onSelectLesson,
  onBackToOverview,
  onSaveProgress,
  onOpenSatPractice,
  onOpenTutorWithContext,
}: FoundationUnitLessonProps) {
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, number>>({});
  const [masteryAnswers, setMasteryAnswers] = useState<Record<string, number>>({});
  const [masterySubmitted, setMasterySubmitted] = useState(false);

  const category = useMemo(
    () => ALL_FOUNDATION_CATEGORIES.find((c) => c.id === lesson.categoryId),
    [lesson.categoryId],
  );
  const prereqs = useMemo(() => getPrereqLessons(lesson.id), [lesson.id]);
  const dependents = useMemo(() => getDependentLessons(lesson.id), [lesson.id]);
  const saved = progressMap[lesson.id];

  const masteryCorrectCount = lesson.masteryCheck.filter(
    (q) => masteryAnswers[q.id] === q.correctIndex,
  ).length;
  const allMasteryAnswered = lesson.masteryCheck.every((q) => masteryAnswers[q.id] !== undefined);
  const masteryPct = Math.round(
    (masteryCorrectCount / Math.max(1, lesson.masteryCheck.length)) * 100,
  );
  const masteryPassed = masteryPct >= 75 || (lesson.masteryCheck.length === 2 && masteryCorrectCount === 2);

  const primarySkill = SKILLS.find((s) => s.id === lesson.satSkillsSupported[0]);

  const handleSubmitMastery = () => {
    if (!allMasteryAnswered) return;
    setMasterySubmitted(true);
    onSaveProgress(lesson.id, masteryPassed, masteryPct);
  };

  return (
    <div className="space-y-6">
      {/* Top breadcrumb bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToOverview}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#DFD5C8] bg-white px-3.5 py-2 text-xs font-bold text-[#26234C] hover:bg-[#FFF9F2]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All Foundations</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOpenTutorWithContext(
                lesson.title,
                `Foundations · ${lesson.title}`,
                `Walk me through ${lesson.title} gently from first principles with one fresh practice question.`,
              )
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#C2B1FA] bg-[#F0EBFF] px-3.5 py-2 text-xs font-bold text-[#352275] hover:bg-[#E0D6FE]"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ask AI Tutor</span>
          </button>
          {primarySkill && (
            <button
              type="button"
              onClick={() => onOpenSatPractice(primarySkill.id, primarySkill.domainId)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1D4ED8]"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try SAT Questions</span>
            </button>
          )}
        </div>
      </div>

      {/* Lesson Hero */}
      <section
        className="rounded-3xl border p-6 sm:p-8 shadow-xs space-y-4"
        style={{
          backgroundColor: category?.softHex ?? '#F0EBFF',
          borderColor: category?.borderHex ?? '#C2B1FA',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span style={{ color: category?.accentHex ?? '#6344C6' }}>
            {lesson.track === 'math' ? `Category ${lesson.categoryCode}` : 'Reading & Writing'} · {category?.title}
          </span>
          <span className="inline-flex items-center gap-3 text-[#4B4E6D]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              ~{lesson.estimatedMinutes} min
            </span>
            {saved?.masteryCheckPassed && (
              <span className="inline-flex items-center gap-1 text-[#15805D]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Mastered ({saved.masteryCheckScorePct ?? 100}%)
              </span>
            )}
          </span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#26234C]">
          {lesson.title}
        </h1>

        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-[#4B4E6D]">
          {lesson.subtopicsCovered.map((st) => (
            <span key={st} className="rounded-lg bg-white/85 px-2.5 py-1">
              {st}
            </span>
          ))}
        </div>

        {/* Non-blocking Recommended Prerequisites */}
        {prereqs.length > 0 && (
          <div className="border-t border-white/80 pt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-[#4B4E6D]">Recommended first (not locked):</span>
            {prereqs.map((pre) => (
              <button
                key={pre.id}
                type="button"
                onClick={() => onSelectLesson(pre.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-white bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#352275] hover:bg-white"
              >
                <span>{pre.shortTitle}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Core Concept Explanation (Intuition · Definition · Why it works) */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-2 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#6344C6]">
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
            <span>Intuition First</span>
          </div>
          <div className="text-sm leading-relaxed text-[#26234C]">
            <MathText text={lesson.intuitiveExplanation} />
          </div>
        </div>

        <div className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-2 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#2563EB]">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Formal Meaning</span>
          </div>
          <div className="text-sm leading-relaxed text-[#26234C]">
            <MathText text={lesson.definitionAndMeaning} />
          </div>
        </div>

        <div className="rounded-2xl border border-[#EDE4D8] bg-white p-5 space-y-2 shadow-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15805D]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Why It Works</span>
          </div>
          <div className="text-sm leading-relaxed text-[#26234C]">
            <MathText text={lesson.whyItWorks} />
          </div>
        </div>
      </section>

      {/* Visual Intuition Lab / Diagram */}
      <FoundationVisualDiagram kind={lesson.visualKind} caption={lesson.visualCaption} />

      {/* Worked Examples */}
      <section className="rounded-3xl border border-[#DFD5C8] bg-white p-6 space-y-4 shadow-xs">
        <h2 className="font-display text-lg font-extrabold text-[#26234C]">Worked Examples</h2>
        <div className="space-y-4">
          {lesson.workedExamples.map((ex, idx) => (
            <div key={idx} className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4 sm:p-5 space-y-3">
              <div className="text-xs font-bold text-[#6344C6]">
                Example {idx + 1}: {ex.title}
              </div>
              <div className="text-sm font-bold text-[#26234C]">
                <MathText text={ex.problem} />
              </div>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-[#4B4E6D]">
                {ex.steps.map((step, sIdx) => (
                  <li key={sIdx}>
                    <MathText text={step} inline />
                  </li>
                ))}
              </ol>
              <div className="rounded-xl bg-[#E6FBF3] px-3 py-2 text-xs font-semibold text-[#0F4C3A]">
                <strong className="mr-1">Check:</strong>
                <MathText text={ex.check} inline />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Common Misconceptions */}
      <section className="rounded-3xl border border-[#F5B096] bg-[#FFECE4]/60 p-6 space-y-3 shadow-xs">
        <div className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-[#6B2714]">
          <AlertTriangle className="h-5 w-5 text-[#C24D2C]" aria-hidden="true" />
          <span>Common Misconceptions to Avoid</span>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {lesson.commonMisconceptions.map((mc, idx) => (
            <div key={idx} className="rounded-2xl border border-[#F5B096] bg-white p-4 space-y-1.5 text-xs">
              <div className="font-bold text-[#C24D2C]">
                Trap: <MathText text={mc.wrongIdea} inline />
              </div>
              <div className="text-[#4B4E6D]">
                <strong>Why it fails:</strong> <MathText text={mc.whyItFails} inline />
              </div>
              <div className="text-[#0F4C3A]">
                <strong>Better move:</strong> <MathText text={mc.fix} inline />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Progressive Practice (Guided → Standard → Stretch) */}
      <section className="rounded-3xl border border-[#DFD5C8] bg-white p-6 space-y-4 shadow-xs">
        <div>
          <h2 className="font-display text-lg font-extrabold text-[#26234C]">
            Progressive Practice
          </h2>
          <p className="text-xs text-[#6C6E8A]">
            Build confidence step by step with instant conceptual feedback.
          </p>
        </div>

        <div className="space-y-4">
          {lesson.progressivePractice.map((q, idx) => {
            const chosen = practiceAnswers[q.id];
            const answered = chosen !== undefined;
            const correct = chosen === q.correctIndex;
            const tierColor =
              q.tier === 'guided'
                ? 'text-[#15805D] bg-[#E6FBF3]'
                : q.tier === 'standard'
                  ? 'text-[#1D4ED8] bg-[#E8F4FF]'
                  : 'text-[#6344C6] bg-[#F0EBFF]';

            return (
              <div key={q.id} className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#4B4E6D]">Practice {idx + 1}</span>
                  <span className={`rounded-lg px-2 py-0.5 font-bold capitalize ${tierColor}`}>
                    {q.tier}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#26234C]">
                  <MathText text={q.prompt} />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = chosen === optIdx;
                    const isRightOpt = answered && optIdx === q.correctIndex;
                    const isWrongPick = answered && isPicked && !correct;
                    const cls = isRightOpt
                      ? 'border-[#15805D] bg-[#E6FBF3] text-[#0F4C3A]'
                      : isWrongPick
                        ? 'border-[#C24D2C] bg-[#FFECE4] text-[#6B2714]'
                        : isPicked
                          ? 'border-[#6344C6] bg-[#F0EBFF] text-[#26234C]'
                          : 'border-[#DFD5C8] bg-white hover:border-[#6344C6] text-[#26234C]';

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setPracticeAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${cls}`}
                      >
                        <MathText text={opt} inline />
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <div
                    className={`flex items-start gap-2 rounded-xl px-3 py-2 text-xs ${
                      correct
                        ? 'bg-[#E6FBF3] text-[#0F4C3A]'
                        : 'bg-[#FFECE4] text-[#6B2714]'
                    }`}
                  >
                    {correct ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      <strong>{correct ? 'Correct! ' : 'Try checking this: '}</strong>
                      <MathText text={q.explanation} inline />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Mastery Check */}
      <section className="rounded-3xl border border-[#9FC8FA] bg-[#E8F4FF]/60 p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#1A3A78]">
              Mastery Check
            </h2>
            <p className="text-xs text-[#4B4E6D]">
              Verify your understanding before moving to SAT-level questions.
            </p>
          </div>
          {masterySubmitted && (
            <span
              className={`rounded-xl px-3 py-1.5 text-xs font-extrabold ${
                masteryPassed
                  ? 'bg-[#15805D] text-white'
                  : 'bg-[#C24D2C] text-white'
              }`}
            >
              {masteryPassed ? `Passed · ${masteryPct}%` : `Review & Retry · ${masteryPct}%`}
            </span>
          )}
        </div>

        <div className="space-y-4">
          {lesson.masteryCheck.map((q, idx) => {
            const chosen = masteryAnswers[q.id];
            const isCorrect = chosen === q.correctIndex;
            return (
              <div key={q.id} className="rounded-2xl border border-[#9FC8FA] bg-white p-4 space-y-3">
                <div className="text-sm font-bold text-[#26234C]">
                  {idx + 1}. <MathText text={q.prompt} inline />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = chosen === optIdx;
                    const showRight = masterySubmitted && optIdx === q.correctIndex;
                    const showWrong = masterySubmitted && isPicked && !isCorrect;
                    const cls = showRight
                      ? 'border-[#15805D] bg-[#E6FBF3] text-[#0F4C3A]'
                      : showWrong
                        ? 'border-[#C24D2C] bg-[#FFECE4] text-[#6B2714]'
                        : isPicked
                          ? 'border-[#2563EB] bg-[#E8F4FF] text-[#1A3A78]'
                          : 'border-[#DFD5C8] bg-white hover:border-[#2563EB] text-[#26234C]';

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={masterySubmitted && masteryPassed}
                        onClick={() => {
                          setMasterySubmitted(false);
                          setMasteryAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                        }}
                        className={`rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${cls}`}
                      >
                        <MathText text={opt} inline />
                      </button>
                    );
                  })}
                </div>
                {masterySubmitted && (
                  <p className={`text-xs ${isCorrect ? 'text-[#0F4C3A]' : 'text-[#6B2714]'}`}>
                    <MathText text={q.explanation} inline />
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={!allMasteryAnswered}
            onClick={handleSubmitMastery}
            className="min-h-[44px] rounded-2xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-45"
          >
            Check Mastery
          </button>
          {dependents.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-[#4B4E6D]">Builds into:</span>
              {dependents.slice(0, 2).map((dep) => (
                <button
                  key={dep.id}
                  type="button"
                  onClick={() => onSelectLesson(dep.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#DFD5C8] bg-white px-3 py-1.5 font-bold text-[#352275] hover:bg-[#F0EBFF]"
                >
                  <span>{dep.shortTitle}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
