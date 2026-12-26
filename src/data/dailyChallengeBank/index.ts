import type { LearnQuestion } from '../../types/sat.ts';
import { validateQuestionForSystem } from '../../lib/questionQualityGate.ts';
import { DAILY_CHALLENGE_MATH_HARD } from './mathHard.ts';
import { DAILY_CHALLENGE_RW_HARD } from './rwHard.ts';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

function balanceKeys(items: LearnQuestion[]): LearnQuestion[] {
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

const RAW_DAILY_CHALLENGE_BANK: LearnQuestion[] = [
  ...DAILY_CHALLENGE_MATH_HARD,
  ...DAILY_CHALLENGE_RW_HARD,
];

/**
 * Dedicated 32-question Hard / Very Hard Daily SAT Challenge Bank:
 * - Zero overlap with Learn, Drill, or Diagnostic banks.
 * - Strictly validated through validateQuestionForSystem(q, 'daily_challenge').
 * - Covers all 8 official Digital SAT domains with MCQ + SPR mix.
 */
export const DAILY_CHALLENGE_BANK: LearnQuestion[] = balanceKeys(RAW_DAILY_CHALLENGE_BANK).filter(
  (q) => validateQuestionForSystem(q, 'daily_challenge').passed,
);

export const DAILY_CHALLENGE_BY_ID: Record<string, LearnQuestion> = Object.fromEntries(
  DAILY_CHALLENGE_BANK.map((q) => [q.id, q]),
);
