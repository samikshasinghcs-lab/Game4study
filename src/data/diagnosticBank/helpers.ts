import type { QuestionItem, VisualSpec } from '../../types/sat.ts';

export type DiagnosticPoolId =
  | 'rw_m1'
  | 'rw_m2a'
  | 'rw_m2b'
  | 'math_m1'
  | 'math_m2a'
  | 'math_m2b';

const TOPIC_BY_DOMAIN: Record<string, string> = {
  rw_info_ideas: 'top_rw_info',
  rw_craft_structure: 'top_rw_craft',
  rw_expression: 'top_rw_expr',
  rw_conventions: 'top_rw_conv',
  math_algebra: 'top_math_alg',
  math_advanced: 'top_math_adv',
  math_data: 'top_math_data',
  math_geometry: 'top_math_geo',
};

const APP_DIFFICULTY: Record<'easy' | 'medium' | 'hard', 'foundations' | 'medium' | 'advanced'> = {
  easy: 'foundations',
  medium: 'medium',
  hard: 'advanced',
};

export function makeRwItem(spec: {
  id: string;
  pool: 'rw_m1' | 'rw_m2a' | 'rw_m2b';
  domainId: 'rw_info_ideas' | 'rw_craft_structure' | 'rw_expression' | 'rw_conventions';
  skillId: string;
  subskill: string;
  satDifficulty: 'easy' | 'medium' | 'hard';
  irtB: number;
  irtA?: number;
  estimatedSeconds?: number;
  passage: string;
  visualSpec?: VisualSpec;
  questionText: string;
  options: Record<'A' | 'B' | 'C' | 'D', string>;
  correctAnswer: 'A' | 'B' | 'C' | 'D';
  whyCorrect: string;
  evidenceOrRule: string;
  distractors: Record<'A' | 'B' | 'C' | 'D', string>;
  misconceptionTag: string;
  concepts?: string[];
}): QuestionItem {
  const distractorExplanations: Record<string, string> = {};
  for (const key of ['A', 'B', 'C', 'D'] as const) {
    if (key !== spec.correctAnswer) {
      distractorExplanations[key] = spec.distractors[key];
    }
  }
  return {
    id: spec.id,
    subject: 'rw',
    domainId: spec.domainId,
    topicId: TOPIC_BY_DOMAIN[spec.domainId],
    skillId: spec.skillId,
    subskill: spec.subskill,
    archetypeId: `arch_${spec.skillId}`,
    difficulty: APP_DIFFICULTY[spec.satDifficulty],
    satDifficulty: spec.satDifficulty,
    format: 'multiple_choice',
    passage: spec.passage,
    visualSpec: spec.visualSpec,
    questionText: spec.questionText,
    options: spec.options,
    testedConcepts: spec.concepts ?? [spec.subskill],
    misconceptionTags: [spec.misconceptionTag],
    estimatedSeconds: spec.estimatedSeconds ?? 70,
    provenance: 'SAT QUEST Original Diagnostic Bank (uncalibrated)',
    validationStatus: 'verified',
    correctAnswer: spec.correctAnswer,
    irtA: spec.irtA ?? (spec.satDifficulty === 'hard' ? 1.25 : spec.satDifficulty === 'medium' ? 1.05 : 0.92),
    irtB: spec.irtB,
    irtC: 0.25,
    diagnosticPool: spec.pool,
    solutionSteps: [
      {
        title: 'Identify the key clue or rule',
        explanation: spec.evidenceOrRule,
      },
      {
        title: `Select choice ${spec.correctAnswer}`,
        explanation: spec.whyCorrect,
      },
    ],
    verificationStep: `Re-read the passage with choice ${spec.correctAnswer} in mind and confirm no unsupported assumption or grammar error remains.`,
    distractorExplanations,
    grammarRule: spec.domainId === 'rw_conventions' ? spec.evidenceOrRule : undefined,
    textualEvidence: spec.domainId !== 'rw_conventions' ? spec.evidenceOrRule : undefined,
  };
}

export function makeMathItem(spec: {
  id: string;
  pool: 'math_m1' | 'math_m2a' | 'math_m2b';
  domainId: 'math_algebra' | 'math_advanced' | 'math_data' | 'math_geometry';
  skillId: string;
  subskill: string;
  satDifficulty: 'easy' | 'medium' | 'hard';
  format: 'multiple_choice' | 'student_produced_response';
  irtB: number;
  irtA?: number;
  estimatedSeconds?: number;
  passage?: string;
  visualSpec?: VisualSpec;
  questionText: string;
  options?: Record<'A' | 'B' | 'C' | 'D', string>;
  correctAnswer: string;
  equivalentAnswers?: string[];
  numericTolerance?: number;
  steps: Array<{ title: string; expression?: string; explanation: string }>;
  verificationStep: string;
  distractors?: Partial<Record<'A' | 'B' | 'C' | 'D', string>>;
  misconceptionTag: string;
  concepts?: string[];
  foundationRecommendationSkillId?: string;
}): QuestionItem {
  const distractorExplanations: Record<string, string> = {};
  if (spec.format === 'multiple_choice' && spec.distractors) {
    for (const key of ['A', 'B', 'C', 'D'] as const) {
      if (key !== spec.correctAnswer && spec.distractors[key]) {
        distractorExplanations[key] = spec.distractors[key]!;
      }
    }
  }
  return {
    id: spec.id,
    subject: 'math',
    domainId: spec.domainId,
    topicId: TOPIC_BY_DOMAIN[spec.domainId],
    skillId: spec.skillId,
    subskill: spec.subskill,
    archetypeId: `arch_${spec.skillId}`,
    difficulty: APP_DIFFICULTY[spec.satDifficulty],
    satDifficulty: spec.satDifficulty,
    format: spec.format,
    passage: spec.passage,
    visualSpec: spec.visualSpec,
    questionText: spec.questionText,
    options: spec.options,
    testedConcepts: spec.concepts ?? [spec.subskill],
    misconceptionTags: [spec.misconceptionTag],
    estimatedSeconds: spec.estimatedSeconds ?? (spec.satDifficulty === 'hard' ? 115 : spec.satDifficulty === 'medium' ? 95 : 75),
    provenance: 'SAT QUEST Original Diagnostic Bank (uncalibrated)',
    validationStatus: 'verified',
    correctAnswer: spec.correctAnswer,
    equivalentAnswers: spec.equivalentAnswers,
    numericTolerance: spec.numericTolerance ?? 0.001,
    irtA: spec.irtA ?? (spec.satDifficulty === 'hard' ? 1.3 : spec.satDifficulty === 'medium' ? 1.1 : 0.95),
    irtB: spec.irtB,
    irtC: spec.format === 'multiple_choice' ? 0.25 : 0.0,
    diagnosticPool: spec.pool,
    solutionSteps: spec.steps,
    verificationStep: spec.verificationStep,
    distractorExplanations,
    foundationRecommendationSkillId: spec.foundationRecommendationSkillId,
  };
}
