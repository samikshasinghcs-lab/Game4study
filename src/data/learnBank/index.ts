import { balanceLearnAnswerKeys } from '../../lib/learnEngine.ts';
import type { LearnDifficulty, LearnQuestion } from '../../types/sat.ts';
import { LEARN_MATH_ADVANCED } from './mathAdvanced.ts';
import { LEARN_MATH_ALGEBRA } from './mathAlgebra.ts';
import { LEARN_MATH_DATA } from './mathData.ts';
import { LEARN_MATH_GEOMETRY } from './mathGeometry.ts';
import { LEARN_RW_CONVENTIONS } from './rwConventions.ts';
import { LEARN_RW_CRAFT } from './rwCraft.ts';
import { LEARN_RW_EXPRESSION } from './rwExpression.ts';
import { LEARN_RW_INFO } from './rwInfo.ts';

/**
 * Balanced SAT Question Practice Bank for the Learn section.
 * 176 original Digital SAT-style questions across all 8 official domains,
 * all 22 official skills, and 4 difficulty levels (Easy, Medium, Hard, Very Hard).
 * Separate from the diagnostic bank and free of copied College Board items.
 */
export const LEARN_BANK_BY_DOMAIN: Record<string, LearnQuestion[]> = {
  math_algebra: balanceLearnAnswerKeys(LEARN_MATH_ALGEBRA, 0),
  math_advanced: balanceLearnAnswerKeys(LEARN_MATH_ADVANCED, 1),
  math_data: balanceLearnAnswerKeys(LEARN_MATH_DATA, 2),
  math_geometry: balanceLearnAnswerKeys(LEARN_MATH_GEOMETRY, 3),
  rw_info_ideas: balanceLearnAnswerKeys(LEARN_RW_INFO, 0),
  rw_craft_structure: balanceLearnAnswerKeys(LEARN_RW_CRAFT, 1),
  rw_expression: balanceLearnAnswerKeys(LEARN_RW_EXPRESSION, 2),
  rw_conventions: balanceLearnAnswerKeys(LEARN_RW_CONVENTIONS, 3),
};

export const ALL_LEARN_QUESTIONS: LearnQuestion[] = [
  ...LEARN_BANK_BY_DOMAIN.math_algebra,
  ...LEARN_BANK_BY_DOMAIN.math_advanced,
  ...LEARN_BANK_BY_DOMAIN.math_data,
  ...LEARN_BANK_BY_DOMAIN.math_geometry,
  ...LEARN_BANK_BY_DOMAIN.rw_info_ideas,
  ...LEARN_BANK_BY_DOMAIN.rw_craft_structure,
  ...LEARN_BANK_BY_DOMAIN.rw_expression,
  ...LEARN_BANK_BY_DOMAIN.rw_conventions,
];

const BY_ID_MAP = new Map<string, LearnQuestion>(
  ALL_LEARN_QUESTIONS.map((q) => [q.id, q])
);

export function getLearnQuestionById(id: string): LearnQuestion | undefined {
  return BY_ID_MAP.get(id);
}

export const LEARN_BANK_META = {
  total: ALL_LEARN_QUESTIONS.length,
  mathCount: ALL_LEARN_QUESTIONS.filter((q) => q.subject === 'math').length,
  rwCount: ALL_LEARN_QUESTIONS.filter((q) => q.subject === 'rw').length,
  byDifficulty: {
    easy: ALL_LEARN_QUESTIONS.filter((q) => q.learnDifficulty === 'easy').length,
    medium: ALL_LEARN_QUESTIONS.filter((q) => q.learnDifficulty === 'medium').length,
    hard: ALL_LEARN_QUESTIONS.filter((q) => q.learnDifficulty === 'hard').length,
    very_hard: ALL_LEARN_QUESTIONS.filter((q) => q.learnDifficulty === 'very_hard').length,
  } satisfies Record<LearnDifficulty, number>,
};
