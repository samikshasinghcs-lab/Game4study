import type { LearnQuestion, QuestionItem } from '../../types/sat.ts';
import { validateQuestionForSystem } from '../../lib/questionQualityGate.ts';
import { DRILL_MATH_ALGEBRA_ADV } from './mathAlgebraAdv.ts';
import { DRILL_MATH_DATA_GEO } from './mathDataGeo.ts';
import { DRILL_RW_INFO_CRAFT } from './rwInfoCraft.ts';
import { DRILL_RW_EXPR_CONV } from './rwExprConv.ts';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

/**
 * Deterministically balances MCQ answer key positions across the dedicated Drill bank
 * while preserving option text and distractorExplanations alignment.
 */
function balanceDrillKeys(items: LearnQuestion[]): LearnQuestion[] {
  let mcqIndex = 0;
  return items.map((q) => {
    if (q.format !== 'multiple_choice' || !q.options) return q;
    const targetLetter = LETTERS[mcqIndex % 4];
    mcqIndex += 1;
    const currentKey = q.correctAnswer;
    if (!LETTERS.includes(currentKey as (typeof LETTERS)[number]) || currentKey === targetLetter) {
      return q;
    }

    const newOptions = { ...q.options };
    const newDistractors = { ...q.distractorExplanations };
    newOptions[targetLetter] = q.options[currentKey];
    newOptions[currentKey] = q.options[targetLetter];

    const prevTargetDist = q.distractorExplanations[targetLetter];
    if (prevTargetDist !== undefined) newDistractors[currentKey] = prevTargetDist;
    else delete newDistractors[currentKey];
    delete newDistractors[targetLetter];

    return {
      ...q,
      options: newOptions,
      correctAnswer: targetLetter,
      distractorExplanations: newDistractors,
    };
  });
}

const RAW_DRILL_BANK: LearnQuestion[] = [
  ...DRILL_MATH_ALGEBRA_ADV,
  ...DRILL_MATH_DATA_GEO,
  ...DRILL_RW_INFO_CRAFT,
  ...DRILL_RW_EXPR_CONV,
];

/**
 * Dedicated 64-question original Digital SAT Drill Bank:
 * - Strictly separate from Learn Bank (0 overlap) and Diagnostic Bank (0 overlap).
 * - Covers all 8 official Digital SAT domains × 4 genuine difficulty tiers.
 * - Filtered through validateQuestionForSystem(q, 'drill').
 */
export const DRILL_QUESTION_BANK: LearnQuestion[] = balanceDrillKeys(RAW_DRILL_BANK).filter(
  (q) => validateQuestionForSystem(q, 'drill').passed,
);

export const DRILL_BANK_BY_ID: Record<string, LearnQuestion> = Object.fromEntries(
  DRILL_QUESTION_BANK.map((q) => [q.id, q]),
);

export function getDrillBankWithVerifiedImports(imported: QuestionItem[] = []): LearnQuestion[] {
  const seen = new Set(DRILL_QUESTION_BANK.map((q) => q.id));
  const extras: LearnQuestion[] = [];
  for (const raw of imported) {
    if (seen.has(raw.id)) continue;
    const candidate: LearnQuestion = {
      ...raw,
      learnDifficulty:
        raw.satDifficulty === 'hard' || raw.difficulty === 'advanced'
          ? 'hard'
          : raw.difficulty === 'foundations'
            ? 'easy'
            : 'medium',
      conceptSummary: raw.grammarRule ?? raw.solutionSteps?.[0]?.explanation ?? '',
      satStrategy: 'Apply the core SAT principle and verify every constraint before finalizing.',
      prerequisiteSkillId: raw.foundationRecommendationSkillId,
    };
    if (validateQuestionForSystem(candidate, 'drill').passed) {
      seen.add(raw.id);
      extras.push(candidate);
    }
  }
  return extras.length > 0 ? [...DRILL_QUESTION_BANK, ...extras] : DRILL_QUESTION_BANK;
}
