import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Lock,
  Play,
} from 'lucide-react';
import { DOMAINS, PREREQUISITES, SKILLS } from '../data/curriculum.ts';
import { getLessonForSkill, LESSONS } from '../data/lessons.ts';
import { SIGNAL_RESPONSE_TIPS } from '../data/signalResponse.ts';
import { getUnmetPrerequisites } from '../lib/adaptive.ts';
import { getDomainWorld } from '../lib/studyPlan.ts';
import { useShiko } from '../context/ShikoContext.tsx';
import type { StudentState } from '../types/sat.ts';
import {
  EquationBalanceLab,
  FractionLab,
  SlopeExplorer,
} from './VisualLabs.tsx';

type ExplanationMode =
  | 'intuitive'
  | 'visual'
  | 'mathematical'
  | 'practical'
  | 'satApplication';

const MODE_LABELS: Array<{ id: ExplanationMode; label: string }> = [
  { id: 'intuitive', label: 'Intuitive' },
  { id: 'visual', label: 'Visual' },
  { id: 'mathematical', label: 'Mathematical' },
  { id: 'practical', label: 'Practical' },
  { id: 'satApplication', label: 'SAT Style' },
];

interface FoundationLessonPanelProps {
  state: StudentState;
  skillId: string;
  onSelectSkill: (nextSkillId: string) => void;
  onBackToOverview: () => void;
  onCompleteLesson: (lessonId: string, skillId: string) => void;
  onPracticeSkill: (skillId: string, domainId: string) => void;
  onOpenLearnPractice?: (skillId: string, domainId: string) => void;
  onOpenTutorWithContext: (
    topic: string,
    skillName: string,
    prompt?: string
  ) => void;
}

export function FoundationLessonPanel({
  state,
  skillId,
  onSelectSkill,
  onBackToOverview,
  onCompleteLesson,
  onPracticeSkill,
  onOpenLearnPractice,
  onOpenTutorWithContext,
}: FoundationLessonPanelProps) {
  const shiko = useShiko();
  const [explanationMode, setExplanationMode] =
    useState<ExplanationMode>('intuitive');

  const activeSkill = SKILLS.find((s) => s.id === skillId) ?? SKILLS[0];
  const activeLesson = getLessonForSkill(activeSkill.id) ?? LESSONS[0];
  const activeWorld = getDomainWorld(activeSkill.domainId);
  const unmetPrereqs = getUnmetPrerequisites(activeSkill.id, state.mastery);
  const allPrereqs = PREREQUISITES.filter((p) => p.skillId === activeSkill.id).map(
    (p) => ({
      ...p,
      name:
        SKILLS.find((s) => s.id === p.prerequisiteSkillId)?.name ??
        p.prerequisiteSkillId,
    })
  );
  const hasDirectLesson = Boolean(getLessonForSkill(activeSkill.id));
  const isCompleted =
    hasDirectLesson && state.lessonsCompleted.includes(activeLesson.id);

  const activeSubject =
    DOMAINS.find((d) => d.id === activeSkill.domainId)?.subject === 'rw'
      ? 'rw'
      : 'math';
  const domainTips = SIGNAL_RESPONSE_TIPS.filter(
    (t) => t.domainId === activeSkill.domainId
  );
  const shownTips =
    domainTips.length > 0
      ? domainTips
      : SIGNAL_RESPONSE_TIPS.filter((t) => t.subject === activeSubject).slice(
          0,
          3
        );

  return (
    <article className="space-y-6 rounded-3xl border border-[#DFD5C8] bg-[#FFFFFF] p-5 sm:p-8 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToOverview}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#EDE4D8] bg-[#FFF9F2] px-3.5 py-2 text-xs font-semibold text-[#4B4E6D] hover:border-[#6344C6] hover:text-[#26234C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>All Foundations Modules</span>
        </button>

        <div className="text-xs font-semibold text-[#6C6E8A] tabular-nums">
          {state.lessonsCompleted.length} lessons completed
        </div>
      </div>

      {/* Prerequisite Readiness Banner */}
      {unmetPrereqs.length > 0 && (
        <div className="rounded-2xl border border-[#F3D27A] bg-[#FFF7D6] p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#B4690E]"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <div className="text-sm font-bold text-[#5C3806]">
                Helpful warm-up skills first
              </div>
              <p className="text-xs text-[#6B4A14]">
                Checking these foundations first makes this concept click faster.
              </p>
              <div className="flex flex-wrap gap-2">
                {unmetPrereqs.map((p) => (
                  <button
                    key={p.prerequisiteSkillId}
                    type="button"
                    onClick={() => onSelectSkill(p.prerequisiteSkillId)}
                    className="min-h-[40px] rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#5C3806] shadow-xs hover:bg-[#FCECAE]"
                  >
                    Review: {p.name} ({p.score}%)
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lesson Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EDE4D8] pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6C6E8A]">
            <span style={{ color: activeWorld.accentHex }} className="font-bold">
              {DOMAINS.find((d) => d.id === activeSkill.domainId)?.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {hasDirectLesson
                ? `${activeLesson.estimatedMinutes} min concept lab`
                : 'Concept guide'}
            </span>
          </div>
          <h2 className="font-display text-2xl font-extrabold text-[#26234C]">
            {hasDirectLesson ? activeLesson.title : activeSkill.name}
          </h2>
          <p className="max-w-2xl text-sm text-[#4B4E6D]">
            {hasDirectLesson
              ? activeLesson.subtitle
              : activeSkill.learningObjective}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onOpenTutorWithContext(
                activeSkill.name,
                `Foundations · ${activeSkill.name}`,
                `Teach me ${activeSkill.name} clearly from first principles with one simple example.`
              )
            }
            className="min-h-[44px] rounded-xl border border-[#C2B1FA] bg-[#F0EBFF] px-3.5 py-2 text-xs font-semibold text-[#352275] hover:bg-[#E0D6FE]"
          >
            Ask Tutor Why
          </button>

          {activeSkill.isOfficialSat && onOpenLearnPractice ? (
            <button
              type="button"
              onClick={() =>
                onOpenLearnPractice(activeSkill.id, activeSkill.domainId)
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#6344C6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5235B0]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Practice in Learn</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onPracticeSkill(activeSkill.id, activeSkill.domainId)
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#6344C6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5235B0]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Practise Warm-Up</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Visual Labs live exclusively in Foundations Lab */}
      {activeSkill.id === 'found_fractions_core' && <FractionLab />}
      {activeSkill.id === 'alg_linear_equations' && <EquationBalanceLab />}
      {activeSkill.id === 'alg_linear_functions' && <SlopeExplorer />}

      {hasDirectLesson ? (
        <>
          {/* 5 Explanation Mode Selector */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#EDE4D8] bg-[#FFF9F2] p-1">
              {MODE_LABELS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExplanationMode(tab.id)}
                  className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    explanationMode === tab.id
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#6C6E8A] hover:text-[#26234C]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border border-[#BFDBFE] bg-[#F0F7FF] p-5">
              <div className="mb-1.5 text-xs font-bold text-[#1D4ED8]">
                {MODE_LABELS.find((m) => m.id === explanationMode)?.label}{' '}
                Explanation
              </div>
              <p className="text-sm leading-relaxed text-[#26234C]">
                {explanationMode === 'visual'
                  ? activeLesson.modes.visualCaption
                  : activeLesson.modes[explanationMode]}
              </p>
            </div>
          </div>

          {/* Step-by-Step Worked Example */}
          <div className="space-y-4">
            <h3 className="font-display text-lg font-extrabold text-[#26234C]">
              Step-by-Step Worked Example
            </h3>
            <div className="space-y-4 rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-5">
              <div className="text-sm font-bold text-[#26234C]">
                {activeLesson.workedExample.prompt}
              </div>
              <ol className="space-y-3">
                {activeLesson.workedExample.steps.map((st, idx) => (
                  <li
                    key={idx}
                    className="space-y-1.5 rounded-2xl border border-[#EDE4D8] bg-[#FFFFFF] p-4"
                  >
                    <div className="text-xs font-bold text-[#6344C6]">
                      {st.title}
                    </div>
                    {st.expression && (
                      <div className="math-expr rounded-xl bg-[#F0F7FF] px-3 py-2 text-sm font-semibold text-[#1A3A78]">
                        {st.expression}
                      </div>
                    )}
                    <p className="text-sm leading-relaxed text-[#26234C]">
                      {st.explanation}
                    </p>
                    {st.whyValid && (
                      <p className="text-xs text-[#6C6E8A]">
                        Why valid: {st.whyValid}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
              <div className="rounded-2xl border border-[#9ADEC5] bg-[#E6FBF3] p-3.5 text-xs font-semibold text-[#0F4C3A]">
                {activeLesson.workedExample.verification}
              </div>
            </div>
          </div>

          {/* Core Principles & Common Traps */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-[#9FC8FA] bg-[#F0F7FF] p-5">
              <h4 className="font-display text-sm font-extrabold text-[#1A3A78]">
                Core Principles
              </h4>
              {activeLesson.keyRules.map((rule) => (
                <div
                  key={rule.name}
                  className="space-y-1 border-t border-[#D0E8FF] pt-3 first:border-t-0 first:pt-0"
                >
                  <div className="text-xs font-bold text-[#2563EB]">
                    {rule.name}
                  </div>
                  <p className="text-xs text-[#26234C]">{rule.statement}</p>
                  <p className="text-[11px] text-[#4B4E6D]">
                    Why: {rule.whyItWorks}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-3 rounded-2xl border border-[#F5B096] bg-[#FFECE4] p-5">
              <h4 className="font-display text-sm font-extrabold text-[#6B2714]">
                Common Traps
              </h4>
              {activeLesson.commonTraps.map((trap) => (
                <div
                  key={trap.wrongIdea}
                  className="space-y-1 border-t border-[#FDD6C5] pt-3 first:border-t-0 first:pt-0"
                >
                  <div className="text-xs font-bold text-[#C24D2C]">
                    {trap.wrongIdea}
                  </div>
                  <p className="text-[11px] text-[#6B2714]">
                    {trap.whyItFails}
                  </p>
                  <p className="text-xs font-semibold text-[#0F4C3A]">
                    Fix: {trap.fix}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Completion CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EDE4D8] pt-5">
            <div className="text-xs text-[#6C6E8A]">
              {isCompleted
                ? 'Concept lab complete! Head to Learn when you are ready for SAT-style questions.'
                : 'Finished reading every step? Mark this concept lab complete (+100 XP).'}
            </div>
            <button
              type="button"
              onClick={() => {
                onCompleteLesson(activeLesson.id, activeSkill.id);
                shiko.celebrate('Woohoo! You finished a Foundations Lab lesson!');
              }}
              disabled={isCompleted}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#15805D] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#10664A] disabled:opacity-55"
            >
              {isCompleted && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
              <span>{isCompleted ? 'Lesson Completed' : 'Mark Lesson Complete'}</span>
            </button>
          </div>
        </>
      ) : (
        <div className="space-y-4 rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6C6E8A]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Interactive walkthrough coming soon — AI Teacher &amp; SAT practice available now
            </span>
          </div>
          <p className="text-sm leading-relaxed text-[#26234C]">
            Learning Objective: {activeSkill.learningObjective}
          </p>
          {allPrereqs.length > 0 && (
            <div className="text-xs text-[#6C6E8A]">
              Prerequisites: {allPrereqs.map((p) => p.name).join(' · ')}
            </div>
          )}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                onOpenTutorWithContext(
                  activeSkill.name,
                  `Foundations · ${activeSkill.name}`,
                  `Teach me ${activeSkill.name} clearly from first principles with one simple example.`
                )
              }
              className="min-h-[44px] rounded-2xl bg-[#6344C6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5235B0]"
            >
              Ask AI Tutor for First-Principles Lesson
            </button>
            {activeSkill.isOfficialSat && onOpenLearnPractice ? (
              <button
                type="button"
                onClick={() =>
                  onOpenLearnPractice(activeSkill.id, activeSkill.domainId)
                }
                className="min-h-[44px] rounded-2xl border border-[#DFD5C8] bg-white px-4 py-2 text-xs font-semibold text-[#26234C]"
              >
                Practise in Learn
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onPracticeSkill(activeSkill.id, activeSkill.domainId)
                }
                className="min-h-[44px] rounded-2xl border border-[#DFD5C8] bg-white px-4 py-2 text-xs font-semibold text-[#26234C]"
              >
                Jump to Warm-Up Practice
              </button>
            )}
          </div>
        </div>
      )}

      {/* Signal & Response Strategy Cards */}
      <div className="space-y-3 border-t border-[#EDE4D8] pt-6">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-[#B4690E]" aria-hidden="true" />
          <h3 className="font-display text-base font-extrabold text-[#26234C]">
            Signal &amp; Response Strategy Cards
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {shownTips.map((tip) => (
            <div
              key={tip.id}
              className="space-y-2 rounded-2xl border border-[#F3D27A] bg-[#FFFBEB] p-4"
            >
              <div className="font-display text-sm font-bold text-[#5C3806]">
                {tip.title}
              </div>
              <p className="text-xs text-[#26234C]">
                <strong className="text-[#B4690E]">Signal:</strong> {tip.signal}
              </p>
              <p className="text-xs text-[#26234C]">
                <strong className="text-[#15805D]">Response:</strong>{' '}
                {tip.response}
              </p>
              <p className="text-[11px] text-[#6C6E8A]">
                Quick check: {tip.quickCheck}
              </p>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
