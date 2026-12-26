import { ALL_LEARN_QUESTIONS } from './learnBank/index.ts';
import { MATH_QUESTIONS } from './questionsMath.ts';
import { RW_QUESTIONS } from './questionsRw.ts';
import {
  classifyQuestionForSatBank,
  FOUNDATIONS_ONLY_QUESTION_IDS,
  isEligibleForDefaultSatFeed,
} from '../lib/satAuthenticity.ts';
import type { LearnDifficulty, LearnQuestion, QuestionItem } from '../types/sat.ts';

function inferLearnDifficulty(q: QuestionItem): LearnDifficulty {
  if (q.satDifficulty === 'hard' || q.difficulty === 'advanced') return 'hard';
  if (q.difficulty === 'foundations') return 'easy';
  if (q.satDifficulty === 'easy') return 'easy';
  return 'medium';
}

function defaultSatStrategy(q: QuestionItem): string {
  if (q.subject === 'math') {
    if (q.format === 'student_produced_response') {
      return 'Double-check what the stem asks for and substitute your final value back into the original equation.';
    }
    return 'Read the target quantity first, eliminate sign or unit traps, and verify your choice by substitution.';
  }
  if (q.domainId === 'rw_conventions') {
    return 'Find the main subject and finite verb first, then test clause boundaries around the blank.';
  }
  if (q.domainId === 'rw_expression') {
    return 'State the logical relationship between the ideas before checking the answer choices.';
  }
  return 'Stay strictly within the claims and scope directly supported by the passage.';
}

function toLearnQuestion(q: QuestionItem): LearnQuestion {
  const firstStep = q.solutionSteps?.[0]?.explanation ?? 'Apply the core SAT principle for this skill.';
  const enriched: LearnQuestion = {
    ...q,
    learnDifficulty: inferLearnDifficulty(q),
    conceptSummary: q.grammarRule ?? firstStep,
    satStrategy: defaultSatStrategy(q),
    prerequisiteSkillId: q.foundationRecommendationSkillId,
    prerequisiteTags: q.testedConcepts,
  };
  const classified = classifyQuestionForSatBank(enriched);
  return {
    ...enriched,
    ...classified,
  };
}

function enrichLearnQuestion(q: LearnQuestion): LearnQuestion {
  const enriched: LearnQuestion = {
    ...q,
    prerequisiteTags: q.prerequisiteTags ?? q.testedConcepts,
  };
  const classified = classifyQuestionForSatBank(enriched);
  return {
    ...enriched,
    ...classified,
  };
}

const ALL_SEED_ENRICHED: LearnQuestion[] = [...MATH_QUESTIONS, ...RW_QUESTIONS].map(toLearnQuestion);
const ALL_LEARN_ENRICHED: LearnQuestion[] = ALL_LEARN_QUESTIONS.map(enrichLearnQuestion);

/**
 * Foundations-only questions quarantined from default Learn & Drill feeds.
 * Available for progressive practice inside Foundations Lab.
 */
export const FOUNDATIONS_PRACTICE_BANK: LearnQuestion[] = ALL_SEED_ENRICHED.filter(
  (q) => FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id) || q.contentClassification === 'foundations_learning',
);

/**
 * Deduplicated, authenticity-verified SAT Question Bank shared by BOTH Learn and Drill.
 * Contains zero elementary arithmetic, zero flashcards, and zero unverified items.
 */
function buildVerifiedSharedBank(): LearnQuestion[] {
  const seen = new Set<string>();
  const result: LearnQuestion[] = [];

  for (const item of [...ALL_LEARN_ENRICHED, ...ALL_SEED_ENRICHED]) {
    if (seen.has(item.id)) continue;
    if (!isEligibleForDefaultSatFeed(item)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export const SHARED_SAT_QUESTION_BANK: LearnQuestion[] = buildVerifiedSharedBank();

export const SHARED_SAT_BY_ID: Record<string, LearnQuestion> = Object.fromEntries(
  SHARED_SAT_QUESTION_BANK.map((q) => [q.id, q]),
);

/**
 * Merges user-imported questions ONLY if they pass the strict SAT authenticity gate
 * and are explicitly marked verified/sat_aligned.
 */
export function getSharedSatBankWithImports(imported: QuestionItem[] = []): LearnQuestion[] {
  const extras: LearnQuestion[] = [];
  const seen = new Set(SHARED_SAT_QUESTION_BANK.map((q) => q.id));

  for (const raw of imported) {
    if (seen.has(raw.id)) continue;
    const candidate = toLearnQuestion(raw);
    if (isEligibleForDefaultSatFeed(candidate)) {
      seen.add(candidate.id);
      extras.push(candidate);
    }
  }
  return extras.length > 0 ? [...SHARED_SAT_QUESTION_BANK, ...extras] : SHARED_SAT_QUESTION_BANK;
}
