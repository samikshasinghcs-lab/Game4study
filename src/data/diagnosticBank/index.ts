import { resolveCanonicalArchetypeId } from '../archetypes.ts';
import type { QuestionItem } from '../../types/sat.ts';
import { RW_MODULE_1_QUESTIONS as RAW_RW_M1 } from './rwModule1.ts';
import { RW_MODULE_2A_QUESTIONS as RAW_RW_M2A } from './rwModule2A.ts';
import { RW_MODULE_2B_QUESTIONS as RAW_RW_M2B } from './rwModule2B.ts';
import { MATH_MODULE_1_QUESTIONS as RAW_MATH_M1 } from './mathModule1.ts';
import { MATH_MODULE_2A_QUESTIONS as RAW_MATH_M2A } from './mathModule2A.ts';
import { MATH_MODULE_2B_QUESTIONS as RAW_MATH_M2B } from './mathModule2B.ts';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

/**
 * Deterministically balances multiple-choice answer key positions (A/B/C/D)
 * across each module and links each item to a canonical ARCH-* archetype ID
 * while remapping option text and distractorExplanations losslessly.
 */
function balanceModuleAnswerKeys(items: QuestionItem[], offset: number): QuestionItem[] {
  let mcqIndex = 0;
  return items.map((raw) => {
    const q: QuestionItem = {
      ...raw,
      archetypeId: resolveCanonicalArchetypeId({
        archetypeId: raw.archetypeId,
        skillId: raw.skillId,
        domainId: raw.domainId,
        subskill: raw.subskill,
        questionText: raw.questionText,
        passage: raw.passage,
      }),
    };
    if (q.format !== 'multiple_choice' || !q.options) return q;
    const targetLetter = LETTERS[(mcqIndex + offset) % 4];
    mcqIndex += 1;
    const currentKey = q.correctAnswer;
    if (!LETTERS.includes(currentKey as (typeof LETTERS)[number]) || currentKey === targetLetter) {
      return q;
    }

    // Swap currentKey <-> targetLetter cleanly so non-key distractors keep their relative order
    const oldOptions = q.options;
    const oldDistractors = q.distractorExplanations;
    const newOptions: Record<string, string> = { ...oldOptions };
    const newDistractors: Record<string, string> = { ...oldDistractors };

    const keyText = oldOptions[currentKey];
    const targetText = oldOptions[targetLetter];
    newOptions[targetLetter] = keyText;
    newOptions[currentKey] = targetText;

    const targetDistractorText = oldDistractors[targetLetter];
    if (targetDistractorText !== undefined) {
      newDistractors[currentKey] = targetDistractorText;
    } else {
      delete newDistractors[currentKey];
    }
    delete newDistractors[targetLetter];

    return {
      ...q,
      options: newOptions,
      correctAnswer: targetLetter,
      distractorExplanations: newDistractors,
    };
  });
}

export const RW_MODULE_1_QUESTIONS = balanceModuleAnswerKeys(RAW_RW_M1, 0);
export const RW_MODULE_2A_QUESTIONS = balanceModuleAnswerKeys(RAW_RW_M2A, 1);
export const RW_MODULE_2B_QUESTIONS = balanceModuleAnswerKeys(RAW_RW_M2B, 2);
export const MATH_MODULE_1_QUESTIONS = balanceModuleAnswerKeys(RAW_MATH_M1, 3);
export const MATH_MODULE_2A_QUESTIONS = balanceModuleAnswerKeys(RAW_MATH_M2A, 0);
export const MATH_MODULE_2B_QUESTIONS = balanceModuleAnswerKeys(RAW_MATH_M2B, 1);

/**
 * Complete dedicated 147-question original Digital SAT adaptive diagnostic bank:
 * - RW Module 1 (27) + RW Module 2A (27) + RW Module 2B (27) = 81 RW items
 * - Math Module 1 (22) + Math Module 2A (22) + Math Module 2B (22) = 66 Math items
 * Each student sitting sees 98 unique questions (27+27 RW, 22+22 Math).
 * Kept separate from the practice bank so diagnostic items remain unspoiled.
 */
export const ALL_DIAGNOSTIC_QUESTIONS: QuestionItem[] = [
  ...RW_MODULE_1_QUESTIONS,
  ...RW_MODULE_2A_QUESTIONS,
  ...RW_MODULE_2B_QUESTIONS,
  ...MATH_MODULE_1_QUESTIONS,
  ...MATH_MODULE_2A_QUESTIONS,
  ...MATH_MODULE_2B_QUESTIONS,
];

const DIAGNOSTIC_QUESTION_MAP = new Map<string, QuestionItem>(
  ALL_DIAGNOSTIC_QUESTIONS.map((q) => [q.id, q])
);

export function getDiagnosticQuestionById(id: string): QuestionItem | undefined {
  return DIAGNOSTIC_QUESTION_MAP.get(id);
}

export function getDiagnosticModulePool(
  section: 'rw' | 'math',
  module: 1 | '2a' | '2b'
): QuestionItem[] {
  if (section === 'rw') {
    if (module === 1) return RW_MODULE_1_QUESTIONS;
    return module === '2a' ? RW_MODULE_2A_QUESTIONS : RW_MODULE_2B_QUESTIONS;
  }
  if (module === 1) return MATH_MODULE_1_QUESTIONS;
  return module === '2a' ? MATH_MODULE_2A_QUESTIONS : MATH_MODULE_2B_QUESTIONS;
}

export const DIAGNOSTIC_BANK_META = {
  totalBankItems: ALL_DIAGNOSTIC_QUESTIONS.length,
  questionsPerSitting: 98,
  rwTotalPerSitting: 54,
  mathTotalPerSitting: 44,
  testingMinutes: 134,
  breakMinutes: 10,
  provenance: 'SAT QUEST Original Diagnostic Bank (uncalibrated)',
} as const;
