import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Brain,
  CheckCircle2,
  GitBranch,
  Layers,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  ALL_FOUNDATION_LESSONS,
  FOUNDATION_LESSON_BY_ID,
  getFoundationLessonsByCategory,
  MATH_FOUNDATION_CATEGORIES,
  recommendFoundationForSkillGap,
} from '../data/foundations/graph.ts';
import { RW_FOUNDATION_CATEGORY, RW_FOUNDATION_LESSONS } from '../data/foundations/rwFoundations.ts';
import type {
  DrillReturnContext,
  LearnReturnContext,
  StudentState,
} from '../types/sat.ts';
import { FoundationPrereqGraph } from './FoundationPrereqGraph.tsx';
import { FoundationsReferencePanel } from './FoundationsReferencePanel.tsx';
import { FoundationUnitLesson } from './FoundationUnitLesson.tsx';

interface FoundationsLabViewProps {
  state: StudentState;
  initialSkillId?: string | null;
  initialUnitLessonId?: string | null;
  onConsumeInitialSkill?: () => void;
  onConsumeInitialUnitLesson?: () => void;
  learnReturnContext?: LearnReturnContext | null;
  drillReturnContext?: DrillReturnContext | null;
  onReturnToLearn?: () => void;
  onReturnToDrill?: () => void;
  onSaveFoundationProgress: (lessonId: string, passed: boolean, scorePct: number) => void;
  onPracticeSkill: (skillId: string, domainId: string) => void;
  onOpenLearnPractice: (skillId: string, domainId: string) => void;
  onOpenTutorWithContext: (topic: string, skillName: string, prompt?: string) => void;
}

type LabTab = 'math' | 'rw' | 'map' | 'reference';

export function FoundationsLabView({
  state,
  initialSkillId,
  initialUnitLessonId,
  onConsumeInitialSkill,
  onConsumeInitialUnitLesson,
  learnReturnContext,
  drillReturnContext,
  onReturnToLearn,
  onReturnToDrill,
  onSaveFoundationProgress,
  onPracticeSkill,
  onOpenLearnPractice,
  onOpenTutorWithContext,
}: FoundationsLabViewProps) {
  const [activeTab, setActiveTab] = useState<LabTab>('math');
  const [activeUnitLessonId, setActiveUnitLessonId] = useState<string | null>(
    initialUnitLessonId ?? null,
  );

  const progressMap = state.foundationProgress ?? {};

  useEffect(() => {
    if (initialUnitLessonId && FOUNDATION_LESSON_BY_ID[initialUnitLessonId]) {
      setActiveUnitLessonId(initialUnitLessonId);
      setActiveTab(FOUNDATION_LESSON_BY_ID[initialUnitLessonId].track);
      onConsumeInitialUnitLesson?.();
    }
  }, [initialUnitLessonId, onConsumeInitialUnitLesson]);

  useEffect(() => {
    if (initialSkillId) {
      const mapped = recommendFoundationForSkillGap(initialSkillId);
      if (mapped) {
        setActiveUnitLessonId(mapped.lesson.id);
        setActiveTab(mapped.lesson.track);
      } else {
        const directMatch = ALL_FOUNDATION_LESSONS.find((l) =>
          l.satSkillsSupported.includes(initialSkillId),
        );
        if (directMatch) {
          setActiveUnitLessonId(directMatch.id);
          setActiveTab(directMatch.track);
        }
      }
      onConsumeInitialSkill?.();
    }
  }, [initialSkillId, onConsumeInitialSkill]);

  const activeLesson = activeUnitLessonId ? FOUNDATION_LESSON_BY_ID[activeUnitLessonId] : null;

  const recommendedLessons = useMemo(() => {
    const prioritySkills = new Set<string>(state.baselineDiagnostic?.prioritySkills ?? []);
    for (const [skillId, m] of Object.entries(state.mastery)) {
      if (m.attemptsCount > 0 && m.score < 65) prioritySkills.add(skillId);
    }
    const seen = new Set<string>();
    const results: Array<{ lessonId: string; title: string; code: string; reason: string }> = [];
    for (const skillId of prioritySkills) {
      const rec = recommendFoundationForSkillGap(skillId);
      if (rec && !seen.has(rec.lesson.id)) {
        seen.add(rec.lesson.id);
        results.push({
          lessonId: rec.lesson.id,
          title: rec.lesson.title,
          code: rec.lesson.track === 'math' ? `Category ${rec.lesson.categoryCode}` : 'RW',
          reason: rec.reason,
        });
      }
    }
    return results.slice(0, 4);
  }, [state.baselineDiagnostic?.prioritySkills, state.mastery]);

  const mathMasteredCount = ALL_FOUNDATION_LESSONS.filter(
    (l) => l.track === 'math' && progressMap[l.id]?.masteryCheckPassed,
  ).length;
  const rwMasteredCount = RW_FOUNDATION_LESSONS.filter(
    (l) => progressMap[l.id]?.masteryCheckPassed,
  ).length;

  return (
    <div className="space-y-7 pb-20 md:pb-12">
      {/* Return to Drill banner */}
      {drillReturnContext && onReturnToDrill && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#9FC8FA] bg-[#E8F4FF] px-4 py-3 sm:px-5">
          <div className="text-xs font-semibold text-[#1A3A78]">
            Reviewing a prerequisite gap from your Drill session — jump right back when ready.
          </div>
          <button
            type="button"
            onClick={onReturnToDrill}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white hover:bg-[#1D4ED8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Drill</span>
          </button>
        </div>
      )}

      {/* Return to Learn Practice banner */}
      {learnReturnContext && onReturnToLearn && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C2B1FA] bg-[#F0EBFF] px-4 py-3 sm:px-5">
          <div className="text-xs font-semibold text-[#352275]">
            Reviewing prerequisite concept before returning to your SAT practice question.
          </div>
          <button
            type="button"
            onClick={onReturnToLearn}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#6344C6] px-4 py-2 text-xs font-bold text-white hover:bg-[#5235B0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return to Learn Practice</span>
          </button>
        </div>
      )}

      {activeLesson ? (
        <FoundationUnitLesson
          lesson={activeLesson}
          progressMap={progressMap}
          onSelectLesson={(nextId) => setActiveUnitLessonId(nextId)}
          onBackToOverview={() => setActiveUnitLessonId(null)}
          onSaveProgress={onSaveFoundationProgress}
          onOpenSatPractice={onOpenLearnPractice}
          onOpenTutorWithContext={onOpenTutorWithContext}
        />
      ) : (
        <>
          {/* Hero Header */}
          <section className="rounded-3xl border border-[#C2B1FA] bg-gradient-to-br from-[#F0EBFF] via-[#FFF9F2] to-[#E6FBF3] p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2.5 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#5046C7]">
                  <Brain className="h-4 w-4" aria-hidden="true" />
                  <span>Foundations Lab · Learn Concepts From Scratch</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#26234C]">
                  Master Every Prerequisite Before Advanced SAT Questions
                </h1>
                <p className="text-sm leading-relaxed text-[#4B4E6D]">
                  Explore 9 structured Math categories (A–I), 19 Reading &amp; Writing foundations, and a visual dependency map. Every lesson includes intuitive reasoning, worked examples, misconceptions, and progressive mastery checks — with zero locked lessons.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('math');
                    setActiveUnitLessonId('fnd_A1_frac_meaning');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#6344C6] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#5235B0]"
                >
                  <Layers className="h-4 w-4" aria-hidden="true" />
                  <span>Start Fraction Lab</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('math');
                    setActiveUnitLessonId('fnd_D1_linear_solving');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#9FC8FA] bg-white px-4 py-2.5 text-xs font-bold text-[#1A3A78] shadow-xs hover:bg-[#E8F4FF]"
                >
                  <Scale className="h-4 w-4" aria-hidden="true" />
                  <span>Equation Balance Lab</span>
                </button>
              </div>
            </div>

            {/* Compact mastery summary */}
            <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/80 pt-4 text-xs font-semibold text-[#4B4E6D]">
              <span>
                Math A–I: <strong className="text-[#26234C] tabular-nums">{mathMasteredCount} / 27</strong> lessons mastered
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Reading &amp; Writing: <strong className="text-[#26234C] tabular-nums">{rwMasteredCount} / {RW_FOUNDATION_LESSONS.length}</strong> lessons mastered
              </span>
            </div>
          </section>

          {/* Diagnostic-driven Recommendations */}
          {recommendedLessons.length > 0 && (
            <section className="space-y-3">
              <div className="inline-flex items-center gap-2 font-display text-lg font-extrabold text-[#26234C]">
                <Sparkles className="h-5 w-5 text-[#6344C6]" aria-hidden="true" />
                <span>Recommended from your diagnostics &amp; practice</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {recommendedLessons.map((rec) => (
                  <button
                    key={rec.lessonId}
                    type="button"
                    onClick={() => setActiveUnitLessonId(rec.lessonId)}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-[#C2B1FA] bg-white p-4 text-left shadow-xs hover:border-[#6344C6] transition-colors"
                  >
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-[#6344C6]">{rec.code}</span>
                      <div className="font-display text-sm font-extrabold text-[#26234C]">
                        {rec.title}
                      </div>
                      <p className="text-xs leading-relaxed text-[#6C6E8A]">{rec.reason}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6344C6]">
                      Review now <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Track Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[#EDE4D8] pb-3">
            <button
              type="button"
              onClick={() => setActiveTab('math')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold transition-colors ${
                activeTab === 'math'
                  ? 'bg-[#6344C6] text-white'
                  : 'bg-white border border-[#DFD5C8] text-[#4B4E6D] hover:text-[#26234C]'
              }`}
            >
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>Math Foundations (A–I)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rw')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold transition-colors ${
                activeTab === 'rw'
                  ? 'bg-[#B8336F] text-white'
                  : 'bg-white border border-[#DFD5C8] text-[#4B4E6D] hover:text-[#26234C]'
              }`}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Reading &amp; Writing (19 Topics)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('map')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold transition-colors ${
                activeTab === 'map'
                  ? 'bg-[#15805D] text-white'
                  : 'bg-white border border-[#DFD5C8] text-[#4B4E6D] hover:text-[#26234C]'
              }`}
            >
              <GitBranch className="h-4 w-4" aria-hidden="true" />
              <span>Dependency Map</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reference')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-bold transition-colors ${
                activeTab === 'reference'
                  ? 'bg-[#26234C] text-white'
                  : 'bg-white border border-[#DFD5C8] text-[#4B4E6D] hover:text-[#26234C]'
              }`}
            >
              <BookMarked className="h-4 w-4" aria-hidden="true" />
              <span>Warm-Up Drills &amp; Reference</span>
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === 'math' && (
            <section className="space-y-4">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {MATH_FOUNDATION_CATEGORIES.map((cat) => {
                  const lessons = getFoundationLessonsByCategory(cat.id);
                  const mastered = lessons.filter((l) => progressMap[l.id]?.masteryCheckPassed).length;
                  const pct = Math.round((mastered / Math.max(1, lessons.length)) * 100);

                  return (
                    <article
                      key={cat.id}
                      className="flex flex-col justify-between gap-4 rounded-3xl border p-5 shadow-xs"
                      style={{
                        backgroundColor: cat.softHex,
                        borderColor: cat.borderHex,
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white font-display text-base font-extrabold shadow-xs"
                            style={{ color: cat.accentHex }}
                          >
                            {cat.code}
                          </span>
                          <span
                            className="text-xs font-extrabold tabular-nums"
                            style={{ color: cat.deepTextHex }}
                          >
                            {mastered}/{lessons.length} mastered
                          </span>
                        </div>

                        <div>
                          <h2 className="font-display text-lg font-extrabold text-[#26234C]">
                            {cat.code}. {cat.title}
                          </h2>
                          <p className="mt-1 text-xs leading-relaxed text-[#4B4E6D]">
                            {cat.subtitle}
                          </p>
                        </div>

                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.max(4, pct)}%`,
                              backgroundColor: cat.accentHex,
                            }}
                          />
                        </div>

                        <p className="text-[11px] leading-relaxed" style={{ color: cat.deepTextHex }}>
                          <strong>Why it matters:</strong> {cat.whyItMatters}
                        </p>

                        {/* Lessons list inside category */}
                        <div className="space-y-1.5 pt-1">
                          {lessons.map((lesson) => {
                            const done = progressMap[lesson.id]?.masteryCheckPassed;
                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() => setActiveUnitLessonId(lesson.id)}
                                className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/90 bg-white/90 px-3 py-2 text-left text-xs font-bold text-[#26234C] hover:bg-white transition-colors"
                              >
                                <span className="truncate">{lesson.shortTitle}</span>
                                {done ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15805D]" aria-hidden="true" />
                                ) : (
                                  <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="border-t border-white/80 pt-2.5 text-[11px] text-[#4B4E6D]">
                        {cat.subtopics.length} foundational topics covered
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'rw' && (
            <section className="space-y-5">
              <div
                className="rounded-3xl border p-5 sm:p-6 space-y-2"
                style={{
                  backgroundColor: RW_FOUNDATION_CATEGORY.softHex,
                  borderColor: RW_FOUNDATION_CATEGORY.borderHex,
                }}
              >
                <h2 className="font-display text-xl font-extrabold text-[#26234C]">
                  {RW_FOUNDATION_CATEGORY.title}
                </h2>
                <p className="text-sm text-[#4B4E6D]">{RW_FOUNDATION_CATEGORY.subtitle}</p>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {RW_FOUNDATION_CATEGORY.subtopics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#6E183F]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {RW_FOUNDATION_LESSONS.map((lesson, idx) => {
                  const done = progressMap[lesson.id]?.masteryCheckPassed;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      onClick={() => setActiveUnitLessonId(lesson.id)}
                      className="flex flex-col justify-between gap-3 rounded-3xl border border-[#F0A4C8] bg-white p-5 text-left shadow-xs hover:border-[#B8336F] transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#B8336F]">
                          <span>Unit {idx + 1}</span>
                          {done && (
                            <CheckCircle2 className="h-4 w-4 text-[#15805D]" aria-hidden="true" />
                          )}
                        </div>
                        <h3 className="font-display text-base font-extrabold text-[#26234C]">
                          {lesson.shortTitle}
                        </h3>
                        <p className="text-xs leading-relaxed text-[#4B4E6D]">
                          {lesson.subtopicsCovered.join(' · ')}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-xs font-bold text-[#B8336F]">
                        <span>~{lesson.estimatedMinutes} min</span>
                        <span className="inline-flex items-center gap-1">
                          Open <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'map' && (
            <FoundationPrereqGraph
              progressMap={progressMap}
              onSelectLesson={(lessonId) => setActiveUnitLessonId(lessonId)}
            />
          )}

          {activeTab === 'reference' && <FoundationsReferencePanel />}
        </>
      )}
    </div>
  );
}
