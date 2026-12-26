import { z } from 'zod';
import { ARCHETYPES } from '../data/archetypes.ts';
import { DOMAINS, PREREQUISITES, SKILLS } from '../data/curriculum.ts';
import { LESSONS } from '../data/lessons.ts';
import type {
  Difficulty,
  MasteryStatus,
  QuestionItem,
  SkillMasteryRecord,
  StudentState,
} from '../types/sat.ts';

/**
 * Transparent Mastery + Bayesian Knowledge Tracing (BKT) update.
 * Never declares mastery after a single correct answer: requires repeated success across distinct archetypes.
 */
export function updateSkillMastery(
  existing: SkillMasteryRecord | undefined,
  params: {
    skillId: string;
    domainId: string;
    archetypeId: string;
    isCorrect: boolean;
    difficulty: Difficulty;
    misconceptionTag?: string | null;
    timestamp?: string;
  }
): SkillMasteryRecord {
  const now = params.timestamp ?? new Date().toISOString();
  const base: SkillMasteryRecord = existing
    ? {
        ...existing,
        distinctArchetypesCorrect: [...existing.distinctArchetypesCorrect],
        recentMistakeTags: [...existing.recentMistakeTags],
      }
    : {
        skillId: params.skillId,
        domainId: params.domainId,
        score: 0,
        bktProbability: 0.15,
        attemptsCount: 0,
        correctCount: 0,
        distinctArchetypesCorrect: [],
        streakCount: 0,
        status: 'not_started',
        recentMistakeTags: [],
      };

  const pLearn = params.difficulty === 'advanced' ? 0.2 : 0.16;
  const pSlip = 0.08;
  const pGuess = 0.22;

  const prior = base.bktProbability;
  const posterior = params.isCorrect
    ? (prior * (1 - pSlip)) / (prior * (1 - pSlip) + (1 - prior) * pGuess)
    : (prior * pSlip) / (prior * pSlip + (1 - prior) * (1 - pGuess));
  const updatedBkt = Math.min(0.99, Math.max(0.05, posterior + (1 - posterior) * pLearn));

  base.attemptsCount += 1;
  base.bktProbability = Number(updatedBkt.toFixed(4));
  base.lastPracticedAt = now;

  if (params.isCorrect) {
    base.correctCount += 1;
    base.streakCount += 1;
    if (!base.distinctArchetypesCorrect.includes(params.archetypeId)) {
      base.distinctArchetypesCorrect.push(params.archetypeId);
    }
  } else {
    base.streakCount = 0;
    if (params.misconceptionTag && !base.recentMistakeTags.includes(params.misconceptionTag)) {
      base.recentMistakeTags = [params.misconceptionTag, ...base.recentMistakeTags].slice(0, 5);
    }
  }

  // Transparent composite score combining BKT probability + observed accuracy + difficulty weight
  const accuracy = base.correctCount / Math.max(1, base.attemptsCount);
  const diffBonus = params.difficulty === 'advanced' && params.isCorrect ? 4 : 0;
  base.score = Math.round(Math.min(100, Math.max(0, updatedBkt * 65 + accuracy * 35 + diffBonus)));

  // Schedule next spaced-repetition review based on streak
  const daysUntilReview = params.isCorrect ? Math.min(21, Math.pow(2, Math.min(4, base.streakCount))) : 1;
  const nextDate = new Date(Date.parse(now) + daysUntilReview * 86400 * 1000);
  base.nextReviewAt = nextDate.toISOString();

  // Mastery Gate: require >= 3 attempts, >= 80% score, AND streak >= 2 (never after 1 correct!)
  const hasMultipleReps = base.attemptsCount >= 3 && base.correctCount >= 3;
  let status: MasteryStatus = 'practicing';
  if (!params.isCorrect && base.score < 60) {
    status = 'needs_review';
  } else if (hasMultipleReps && base.score >= 82 && base.streakCount >= 2) {
    status = 'mastered';
  } else if (base.attemptsCount <= 1) {
    status = 'learning';
  }
  base.status = status;

  return base;
}

export function getUnmetPrerequisites(skillId: string, masteryMap: Record<string, SkillMasteryRecord>) {
  return PREREQUISITES.filter((edge) => edge.skillId === skillId)
    .map((edge) => {
      const m = masteryMap[edge.prerequisiteSkillId];
      const skill = SKILLS.find((s) => s.id === edge.prerequisiteSkillId);
      const score = m?.score ?? 0;
      return {
        prerequisiteSkillId: edge.prerequisiteSkillId,
        name: skill?.name ?? edge.prerequisiteSkillId,
        reason: edge.reason,
        score,
        isGap: score < 55,
      };
    })
    .filter((item) => item.isGap);
}

export function selectAdaptiveNextQuestion(params: {
  questions: QuestionItem[];
  masteryMap: Record<string, SkillMasteryRecord>;
  recentQuestionIds: string[];
  preferredDomainId?: string;
  preferredSkillId?: string;
  preferredSubject?: 'math' | 'rw';
  mode?: 'practice' | 'boss' | 'detective' | 'puzzle' | 'speedrun' | 'quest' | 'diagnostic';
}): QuestionItem | null {
  let pool = params.questions.filter((q) => q.validationStatus === 'verified');
  if (params.preferredSubject) {
    pool = pool.filter((q) => q.subject === params.preferredSubject);
  }
  if (params.preferredDomainId) {
    const domainPool = pool.filter((q) => q.domainId === params.preferredDomainId);
    if (domainPool.length > 0) pool = domainPool;
  }
  if (params.preferredSkillId) {
    const skillPool = pool.filter((q) => q.skillId === params.preferredSkillId);
    if (skillPool.length > 0) pool = skillPool;
  }
  if (params.mode === 'boss') {
    const hard = pool.filter((q) => q.difficulty === 'advanced' || q.difficulty === 'medium');
    if (hard.length > 0) pool = hard;
  }
  if (pool.length === 0) return null;

  // Never immediately repeat the exact same question when alternatives exist
  const avoidLast = params.recentQuestionIds.slice(-3);
  const unseen = pool.filter((q) => !avoidLast.includes(q.id));
  const candidates = unseen.length > 0 ? unseen : pool;

  // Rank candidates by weakest mastery first, matching difficulty to current proficiency
  candidates.sort((a, b) => {
    const mA = params.masteryMap[a.skillId]?.score ?? 25;
    const mB = params.masteryMap[b.skillId]?.score ?? 25;
    if (mA !== mB) return mA - mB;
    const diffRank = (d: Difficulty) => (d === 'foundations' ? 0 : d === 'medium' ? 1 : 2);
    const targetRank = mA < 45 ? 0 : mA < 75 ? 1 : 2;
    return Math.abs(diffRank(a.difficulty) - targetRank) - Math.abs(diffRank(b.difficulty) - targetRank);
  });

  return candidates[0];
}

/**
 * Calibrated Digital SAT Second-Module Routing Policy.
 * Routes to 'higher' difficulty Module 2 if Module 1 accuracy >= 67% (comparable to College Board adaptive threshold range).
 */
export function routeAdaptiveModule2(correct: number, total: number): 'higher' | 'lower' {
  if (total <= 0) return 'lower';
  return correct / total >= 0.67 ? 'higher' : 'lower';
}

/**
 * Produces a conservative calibrated PRACTICE score estimate (200–800 per section).
 * Explicitly NOT an official College Board equating curve.
 */
export function estimateSectionScore(params: {
  module1Correct: number;
  module1Total: number;
  module2Correct: number;
  module2Total: number;
  module2Route: 'higher' | 'lower';
}): number {
  const m1Ratio = params.module1Total > 0 ? params.module1Correct / params.module1Total : 0;
  const m2Ratio = params.module2Total > 0 ? params.module2Correct / params.module2Total : 0;
  const blended = m1Ratio * 0.45 + m2Ratio * 0.55;

  // Lower route caps ceiling around ~620; higher route scales smoothly up to 800
  const floor = 200;
  const ceiling = params.module2Route === 'higher' ? 800 : 620;
  const raw = floor + Math.round((blended * (ceiling - floor)) / 10) * 10;
  return Math.max(200, Math.min(ceiling, raw));
}

export function calculateLevelFromXp(xp: number): { level: number; xpInLevel: number; xpNeeded: number } {
  const perLevel = 400;
  const level = Math.floor(Math.max(0, xp) / perLevel) + 1;
  const xpInLevel = Math.max(0, xp) % perLevel;
  return { level, xpInLevel, xpNeeded: perLevel };
}

export function computeCurriculumCoverage(allQuestions: QuestionItem[]) {
  const officialSkills = SKILLS.filter((s) => s.isOfficialSat);
  const allSkills = SKILLS;

  const skillRows = allSkills.map((skill) => {
    const archetypesCount = ARCHETYPES.filter((a) => a.skillId === skill.id).length;
    const verifiedCount = allQuestions.filter((q) => q.skillId === skill.id && q.validationStatus === 'verified').length;
    const pendingCount = allQuestions.filter((q) => q.skillId === skill.id && q.validationStatus === 'pending_review').length;
    const hasLesson = LESSONS.some((l) => l.skillId === skill.id) || skill.hasCompleteLesson;
    const domain = DOMAINS.find((d) => d.id === skill.domainId);
    return {
      skillId: skill.id,
      skillName: skill.name,
      domainId: skill.domainId,
      domainName: domain?.shortName ?? skill.domainId,
      isOfficialSat: skill.isOfficialSat,
      archetypesCount,
      verifiedQuestionsCount: verifiedCount,
      pendingQuestionsCount: pendingCount,
      hasCompleteLesson: LESSONS.some((l) => l.skillId === skill.id),
      needsMoreQuestions: verifiedCount < 3,
      lessonPlanned: hasLesson && !LESSONS.some((l) => l.skillId === skill.id),
    };
  });

  return {
    totalOfficialSkills: officialSkills.length,
    totalSkillsIncludingFoundations: allSkills.length,
    skillsWithArchetypes: skillRows.filter((r) => r.archetypesCount > 0).length,
    skillsWithVerifiedQuestions: skillRows.filter((r) => r.verifiedQuestionsCount > 0).length,
    skillsWithInteractiveLessons: skillRows.filter((r) => r.hasCompleteLesson).length,
    skillsWithInsufficientPractice: skillRows.filter((r) => r.needsMoreQuestions).length,
    totalVerifiedQuestions: allQuestions.filter((q) => q.validationStatus === 'verified').length,
    totalPendingQuestions: allQuestions.filter((q) => q.validationStatus === 'pending_review').length,
    totalArchetypes: ARCHETYPES.length,
    rows: skillRows,
  };
}

const ImportQuestionSchema = z.object({
  id: z.string().min(3),
  subject: z.enum(['math', 'rw']),
  domainId: z.string().optional(),
  domain: z.string().optional(),
  topicId: z.string().optional(),
  skillId: z.string().optional(),
  skill: z.string().optional(),
  subskill: z.string().optional(),
  archetypeId: z.string().optional(),
  archetype: z.string().optional(),
  difficulty: z.enum(['foundations', 'medium', 'advanced']),
  format: z.enum(['multiple_choice', 'student_produced_response']),
  passage: z.string().optional(),
  questionText: z.string().optional(),
  question: z.string().optional(),
  options: z.record(z.string(), z.string()).optional(),
  correctAnswer: z.string().optional(),
  correct_answer: z.string().optional(),
  equivalentAnswers: z.array(z.string()).optional(),
  testedConcepts: z.array(z.string()).optional(),
  tested_concepts: z.array(z.string()).optional(),
  misconceptionTags: z.array(z.string()).optional(),
  misconception_tags: z.array(z.string()).optional(),
  solutionSteps: z
    .array(
      z.union([
        z.string(),
        z.object({
          title: z.string(),
          expression: z.string().optional(),
          explanation: z.string(),
          whyValid: z.string().optional(),
        }),
      ])
    )
    .optional(),
  solution_steps: z.array(z.string()).optional(),
  verificationStep: z.string().optional(),
  distractorExplanations: z.record(z.string(), z.string()).optional(),
  provenance: z.string().optional(),
  validationStatus: z.enum(['verified', 'pending_review', 'rejected']).optional(),
  validation_status: z.enum(['verified', 'pending_review', 'rejected']).optional(),
  estimatedSeconds: z.number().int().positive().optional(),
});

export interface DatasetValidationResult {
  valid: QuestionItem[];
  errors: Array<{ index: number; id?: string; reasons: string[] }>;
}

/**
 * Validates imported JSON question datasets (accepts both camelCase and user's snake_case example schema!).
 */
export function validateImportedDataset(rawJson: unknown, existingIds: Set<string>): DatasetValidationResult {
  const arr = Array.isArray(rawJson) ? rawJson : [rawJson];
  const valid: QuestionItem[] = [];
  const errors: Array<{ index: number; id?: string; reasons: string[] }> = [];
  const seen = new Set(existingIds);

  arr.forEach((entry, index) => {
    const parsed = ImportQuestionSchema.safeParse(entry);
    if (!parsed.success) {
      errors.push({
        index,
        reasons: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
      });
      return;
    }

    const d = parsed.data;
    const reasons: string[] = [];
    if (seen.has(d.id)) {
      reasons.push(`Duplicate question ID "${d.id}"`);
    }

    const qText = (d.questionText ?? d.question ?? '').trim();
    if (qText.length < 8) reasons.push('Question text is missing or too short.');

    const correct = (d.correctAnswer ?? d.correct_answer ?? '').trim();
    if (!correct) reasons.push('Missing correctAnswer / correct_answer.');

    if (d.format === 'multiple_choice') {
      if (!d.options || Object.keys(d.options).length < 2) {
        reasons.push('Multiple-choice question must include options object.');
      } else if (!(correct in d.options)) {
        reasons.push(`Correct answer "${correct}" does not exist in options keys.`);
      }
    }

    const rawSteps = d.solutionSteps ?? d.solution_steps ?? [];
    if (rawSteps.length === 0) {
      reasons.push('Solution steps are required for complete first-principles teaching.');
    }

    const rawDomain = d.domainId ?? d.domain ?? '';
    const matchedDomain = DOMAINS.find(
      (dom) => dom.id === rawDomain || dom.shortName.toLowerCase() === rawDomain.toLowerCase() || dom.name.toLowerCase() === rawDomain.toLowerCase() || dom.id.endsWith(`_${rawDomain.toLowerCase()}`)
    );
    const domainId = matchedDomain?.id ?? (d.subject === 'math' ? 'math_algebra' : 'rw_info_ideas');

    const rawSkill = d.skillId ?? d.skill ?? '';
    const matchedSkill = SKILLS.find(
      (s) => s.id === rawSkill || s.id.includes(rawSkill.toLowerCase()) || s.name.toLowerCase().includes(rawSkill.toLowerCase())
    );
    const skillId = matchedSkill?.id ?? (d.subject === 'math' ? 'alg_linear_equations' : 'rw_central_ideas');
    const topicId = d.topicId ?? matchedSkill?.topicId ?? (d.subject === 'math' ? 't_alg_linear_1v' : 't_rw_central');

    if (reasons.length > 0) {
      errors.push({ index, id: d.id, reasons });
      return;
    }

    seen.add(d.id);
    const normalizedSteps = rawSteps.map((st, idx) =>
      typeof st === 'string'
        ? { title: `Step ${idx + 1}`, explanation: st }
        : st
    );

    valid.push({
      id: d.id,
      subject: d.subject,
      domainId,
      topicId,
      skillId,
      subskill: d.subskill ?? matchedSkill?.subskill ?? 'Imported subskill',
      archetypeId: d.archetypeId ?? d.archetype ?? 'ARCH-IMPORTED',
      difficulty: d.difficulty,
      format: d.format,
      passage: d.passage,
      questionText: qText,
      options: d.options,
      testedConcepts: d.testedConcepts ?? d.tested_concepts ?? [],
      misconceptionTags: d.misconceptionTags ?? d.misconception_tags ?? [],
      estimatedSeconds: d.estimatedSeconds ?? 70,
      provenance: d.provenance ?? 'imported_unverified_dataset',
      // Force pending_review on unverified imports unless explicitly marked verified
      validationStatus: d.validationStatus ?? d.validation_status ?? 'pending_review',
      correctAnswer: correct,
      equivalentAnswers: d.equivalentAnswers ?? [],
      solutionSteps: normalizedSteps,
      verificationStep: d.verificationStep ?? 'Independently verify by substituting or checking textual evidence before approving.',
      distractorExplanations: d.distractorExplanations ?? {},
    });
  });

  return { valid, errors };
}

export function getEstimatedScoresFromMastery(state: StudentState): {
  math: number;
  rw: number;
  total: number;
} {
  const mathSkills = SKILLS.filter((s) => s.subject === 'math' || s.subject === 'foundations');
  const rwSkills = SKILLS.filter((s) => s.subject === 'rw');

  const estimateFromDomain = (list: typeof SKILLS, baseline: number) => {
    const practiced = list.filter((s) => (state.mastery[s.id]?.attemptsCount ?? 0) > 0);
    if (practiced.length === 0) return baseline;
    const sum = practiced.reduce((acc, s) => acc + (state.mastery[s.id]?.score ?? 0), 0);
    const observedRatio = sum / (practiced.length * 100);
    const observedScore = 300 + observedRatio * 500;
    // Weight observed performance by coverage (reaches 100% weight once 6+ skills in section are practiced)
    const confidence = Math.min(1, practiced.length / 6);
    const blended = baseline * (1 - confidence) + observedScore * confidence;
    return Math.max(200, Math.min(800, Math.round(blended / 10) * 10));
  };

  const math = estimateFromDomain(mathSkills, state.estimatedMathScore);
  const rw = estimateFromDomain(rwSkills, state.estimatedRwScore);
  return { math, rw, total: math + rw };
}
