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
    return d === 'easy' ? 60 : d === 'medium' ? 88 : d === 'hard' ? 118 : 145;
  }
  return d === 'easy' ? 50 : d === 'medium' ? 68 : d === 'hard' ? 88 : 105;
}

const KEYS = ['A', 'B', 'C', 'D'] as const;

export interface DrillMcqInput {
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
  distractorExplanations: [string, string, string];
  whyCorrect: string;
  verify: string;
  conceptSummary: string;
  satStrategy: string;
  mistakeExplanation?: string;
  misconceptionTags: string[];
  visualSpec?: VisualSpec;
  grammarRule?: string;
  textualEvidence?: string;
  prerequisiteSkillId?: string;
  provenance?: string;
}

export function makeDrillMcq(inp: DrillMcqInput): LearnQuestion {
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
    misconceptionTags: inp.misconceptionTags,
    estimatedSeconds: defaultSeconds(inp.subject, inp.learnDifficulty),
    provenance: inp.provenance ?? 'SAT QUEST Original Drill Question Bank',
    validationStatus: 'verified',
    correctAnswer,
    solutionSteps: [
      { title: 'Step-by-step reasoning', explanation: inp.whyCorrect },
      { title: 'Verify your result', explanation: inp.verify },
    ],
    verificationStep: inp.verify,
    distractorExplanations,
    conceptSummary: inp.conceptSummary,
    satStrategy: inp.satStrategy,
    mistakeExplanation: inp.mistakeExplanation ?? inp.distractorExplanations[0],
    grammarRule: inp.grammarRule,
    textualEvidence: inp.textualEvidence,
    prerequisiteSkillId: inp.prerequisiteSkillId,
    foundationRecommendationSkillId: inp.prerequisiteSkillId,
    contentClassification: 'sat_aligned',
    satAlignmentStatus: 'verified_sat_aligned',
  };
}

export interface DrillSprInput {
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
  mistakeExplanation?: string;
  misconceptionTags: string[];
  visualSpec?: VisualSpec;
  prerequisiteSkillId?: string;
  provenance?: string;
}

export function makeDrillSpr(inp: DrillSprInput): LearnQuestion {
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
    misconceptionTags: inp.misconceptionTags,
    estimatedSeconds: defaultSeconds('math', inp.learnDifficulty),
    provenance: inp.provenance ?? 'SAT QUEST Original Drill Question Bank',
    validationStatus: 'verified',
    correctAnswer: inp.correctAnswer,
    equivalentAnswers: inp.equivalentAnswers,
    numericTolerance: inp.numericTolerance,
    solutionSteps: [
      { title: 'Step-by-step reasoning', explanation: inp.whyCorrect },
      { title: 'Verify your result', explanation: inp.verify },
    ],
    verificationStep: inp.verify,
    distractorExplanations: {},
    conceptSummary: inp.conceptSummary,
    satStrategy: inp.satStrategy,
    mistakeExplanation: inp.mistakeExplanation ?? inp.verify,
    prerequisiteSkillId: inp.prerequisiteSkillId,
    foundationRecommendationSkillId: inp.prerequisiteSkillId,
    contentClassification: 'sat_aligned',
    satAlignmentStatus: 'verified_sat_aligned',
  };
}
