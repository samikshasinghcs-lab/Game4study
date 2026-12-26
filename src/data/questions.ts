import { MATH_QUESTIONS } from './questionsMath.ts';
import { RW_QUESTIONS } from './questionsRw.ts';
import type { PublicQuestion, QuestionItem } from '../types/sat.ts';

export const SEED_QUESTIONS: QuestionItem[] = [...MATH_QUESTIONS, ...RW_QUESTIONS];

export function stripAnswerKey(q: QuestionItem): PublicQuestion {
  return {
    id: q.id,
    subject: q.subject,
    domainId: q.domainId,
    topicId: q.topicId,
    skillId: q.skillId,
    subskill: q.subskill,
    archetypeId: q.archetypeId,
    difficulty: q.difficulty,
    format: q.format,
    passage: q.passage,
    questionText: q.questionText,
    options: q.options,
    visualSpec: q.visualSpec,
    testedConcepts: q.testedConcepts,
    misconceptionTags: q.misconceptionTags,
    estimatedSeconds: q.estimatedSeconds,
    provenance: q.provenance,
    validationStatus: q.validationStatus,
  };
}
