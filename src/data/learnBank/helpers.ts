import { resolveCanonicalArchetypeId } from '../archetypes.ts';
import type {
  Difficulty,
  LearnDifficulty,
  LearnQuestion,
  QuestionFormat,
  VisualSpec,
} from '../../types/sat.ts';

function mapLegacyDifficulty(d: LearnDifficulty): Difficulty {
  if (d === 'easy') return 'foundations';
  if (d === 'medium') return 'medium';
  return 'advanced';
}

function defaultSeconds(subject: 'math' | 'rw', d: LearnDifficulty): number {
  if (subject === 'math') {
    return d === 'easy' ? 55 : d === 'medium' ? 85 : d === 'hard' ? 115 : 140;
  }
  return d === 'easy' ? 45 : d === 'medium' ? 65 : d === 'hard' ? 85 : 100;
}

export interface LearnMcqInput {
  id: string;
  subject: 'math' | 'rw';
  domainId: string;
  topicId: string;
  skillId: string;
  subskill: string;
  learnDifficulty: LearnDifficulty;
  passage?: string;
  questionText: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  distractorExplanations: [string, string, string]; // in order of wrong options (excluding correctIndex)
  whyCorrect: string;
  verify: string;
  conceptSummary: string;
  satStrategy: string;
  mistakeExplanation: string;
  visualSpec?: VisualSpec;
  grammarRule?: string;
  textualEvidence?: string;
  misconceptionTags?: string[];
  prerequisiteSkillId?: string;
}

const KEYS = ['A', 'B', 'C', 'D'] as const;

export function makeMcq(inp: LearnMcqInput): LearnQuestion {
  const options: Record<string, string> = {
    A: inp.options[0],
    B: inp.options[1],
    C: inp.options[2],
    D: inp.options[3],
  };
  const correctAnswer = KEYS[inp.correctIndex];
  const wrongKeys = KEYS.filter((_, i) => i !== inp.correctIndex);
  const distractorExplanations: Record<string, string> = {};
  wrongKeys.forEach((k, idx) => {
    distractorExplanations[k] = inp.distractorExplanations[idx];
  });

  return {
    id: inp.id,
    subject: inp.subject,
    domainId: inp.domainId,
    topicId: inp.topicId,
    skillId: inp.skillId,
    subskill: inp.subskill,
    archetypeId: resolveCanonicalArchetypeId({
      skillId: inp.skillId,
      domainId: inp.domainId,
      subskill: inp.subskill,
      questionText: inp.questionText,
      passage: inp.passage,
    }),
    difficulty: mapLegacyDifficulty(inp.learnDifficulty),
    learnDifficulty: inp.learnDifficulty,
    format: 'multiple_choice' as QuestionFormat,
    passage: inp.passage,
    questionText: inp.questionText,
    options,
    visualSpec: inp.visualSpec,
    testedConcepts: [inp.subskill],
    misconceptionTags: inp.misconceptionTags ?? [`${inp.skillId}_error`],
    estimatedSeconds: defaultSeconds(inp.subject, inp.learnDifficulty),
    provenance: 'SAT QUEST Original Learn Question Bank',
    validationStatus: 'verified',
    correctAnswer,
    solutionSteps: [
      {
        title: 'Key reasoning',
        explanation: inp.whyCorrect,
      },
      {
        title: 'Check & confirm',
        explanation: inp.verify,
      },
    ],
    verificationStep: inp.verify,
    distractorExplanations,
    conceptSummary: inp.conceptSummary,
    satStrategy: inp.satStrategy,
    mistakeExplanation: inp.mistakeExplanation,
    grammarRule: inp.grammarRule,
    textualEvidence: inp.textualEvidence,
    prerequisiteSkillId: inp.prerequisiteSkillId,
    foundationRecommendationSkillId: inp.prerequisiteSkillId,
  };
}

export interface LearnSprInput {
  id: string;
  domainId: string;
  topicId: string;
  skillId: string;
  subskill: string;
  learnDifficulty: LearnDifficulty;
  questionText: string;
  correctAnswer: string;
  equivalentAnswers?: string[];
  numericTolerance?: number;
  whyCorrect: string;
  verify: string;
  conceptSummary: string;
  satStrategy: string;
  mistakeExplanation: string;
  visualSpec?: VisualSpec;
  misconceptionTags?: string[];
  prerequisiteSkillId?: string;
}

export function makeSpr(inp: LearnSprInput): LearnQuestion {
  return {
    id: inp.id,
    subject: 'math',
    domainId: inp.domainId,
    topicId: inp.topicId,
    skillId: inp.skillId,
    subskill: inp.subskill,
    archetypeId: resolveCanonicalArchetypeId({
      skillId: inp.skillId,
      domainId: inp.domainId,
      subskill: inp.subskill,
      questionText: inp.questionText,
    }),
    difficulty: mapLegacyDifficulty(inp.learnDifficulty),
    learnDifficulty: inp.learnDifficulty,
    format: 'student_produced_response' as QuestionFormat,
    questionText: inp.questionText,
    visualSpec: inp.visualSpec,
    testedConcepts: [inp.subskill],
    misconceptionTags: inp.misconceptionTags ?? [`${inp.skillId}_error`],
    estimatedSeconds: defaultSeconds('math', inp.learnDifficulty),
    provenance: 'SAT QUEST Original Learn Question Bank',
    validationStatus: 'verified',
    correctAnswer: inp.correctAnswer,
    equivalentAnswers: inp.equivalentAnswers,
    numericTolerance: inp.numericTolerance,
    solutionSteps: [
      {
        title: 'Key reasoning',
        explanation: inp.whyCorrect,
      },
      {
        title: 'Check & confirm',
        explanation: inp.verify,
      },
    ],
    verificationStep: inp.verify,
    distractorExplanations: {},
    conceptSummary: inp.conceptSummary,
    satStrategy: inp.satStrategy,
    mistakeExplanation: inp.mistakeExplanation,
    prerequisiteSkillId: inp.prerequisiteSkillId,
    foundationRecommendationSkillId: inp.prerequisiteSkillId,
  };
}
