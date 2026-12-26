import { PREREQUISITES, SKILLS } from '../data/curriculum.ts';
import type {
  LearnDifficulty,
  LearnProgressMap,
  LearnQuestion,
  LearnSkillDifficultyStat,
  SkillMasteryRecord,
} from '../types/sat.ts';

export interface LearnDifficultyMeta {
  id: LearnDifficulty;
  level: 1 | 2 | 3 | 4;
  label: string;
  shortLabel: string;
  description: string;
  bgHex: string;
  borderHex: string;
  accentHex: string;
  deepTextHex: string;
  targetAccuracyPct: number;
}

export const LEARN_DIFFICULTY_ORDER: LearnDifficulty[] = [
  'easy',
  'medium',
  'hard',
  'very_hard',
];

export const LEARN_DIFFICULTIES: LearnDifficultyMeta[] = [
  {
    id: 'easy',
    level: 1,
    label: 'Easy',
    shortLabel: 'L1 Easy',
    description:
      'Basic SAT-tested concepts, straightforward applications and introductory question structures.',
    bgHex: '#E6FBF3',
    borderHex: '#9ADEC5',
    accentHex: '#15805D',
    deepTextHex: '#0F4C3A',
    targetAccuracyPct: 75,
  },
  {
    id: 'medium',
    level: 2,
    label: 'Medium',
    shortLabel: 'L2 Medium',
    description:
      'Multi-step reasoning, moderate complexity, interpretation and real-world application.',
    bgHex: '#E8F4FF',
    borderHex: '#9FC8FA',
    accentHex: '#1D4ED8',
    deepTextHex: '#1A3A78',
    targetAccuracyPct: 75,
  },
  {
    id: 'hard',
    level: 3,
    label: 'Hard',
    shortLabel: 'L3 Hard',
    description:
      'Complex reasoning, challenging distractors, unfamiliar representations and advanced applications.',
    bgHex: '#FFF7D6',
    borderHex: '#F3D27A',
    accentHex: '#B4690E',
    deepTextHex: '#5C3806',
    targetAccuracyPct: 75,
  },
  {
    id: 'very_hard',
    level: 4,
    label: 'Very Hard',
    shortLabel: 'L4 Very Hard',
    description:
      'The most challenging SAT-style problems, requiring sophisticated reasoning, multiple concepts and careful interpretation.',
    bgHex: '#FCE8F2',
    borderHex: '#F0A4C8',
    accentHex: '#B8336F',
    deepTextHex: '#6E183F',
    targetAccuracyPct: 75,
  },
];

export const OFFICIAL_SAT_DOMAIN_IDS = [
  'math_algebra',
  'math_advanced',
  'math_data',
  'math_geometry',
  'rw_info_ideas',
  'rw_craft_structure',
  'rw_expression',
  'rw_conventions',
] as const;

export function getLearnDifficultyMeta(diff: LearnDifficulty): LearnDifficultyMeta {
  return LEARN_DIFFICULTIES.find((d) => d.id === diff) ?? LEARN_DIFFICULTIES[0];
}

export function getSkillDifficultyStats(
  progressMap: LearnProgressMap | undefined,
  skillId: string,
  difficulty: LearnDifficulty
): LearnSkillDifficultyStat {
  const existing = progressMap?.[skillId]?.[difficulty];
  if (existing) return existing;
  return { attempts: 0, correct: 0, recentMissStreak: 0 };
}

export function getAccuracyPct(stat: { attempts: number; correct: number }): number | null {
  if (stat.attempts <= 0) return null;
  return Math.round((stat.correct / stat.attempts) * 100);
}

export function recordLearnAttempt(
  progressMap: LearnProgressMap | undefined,
  params: {
    skillId: string;
    difficulty: LearnDifficulty;
    isCorrect: boolean;
    timestamp?: string;
  }
): LearnProgressMap {
  const base = progressMap ?? {};
  const skillBucket = base[params.skillId] ?? {};
  const prev = skillBucket[params.difficulty] ?? {
    attempts: 0,
    correct: 0,
    recentMissStreak: 0,
  };

  const nextStat: LearnSkillDifficultyStat = {
    attempts: prev.attempts + 1,
    correct: prev.correct + (params.isCorrect ? 1 : 0),
    recentMissStreak: params.isCorrect ? 0 : prev.recentMissStreak + 1,
    lastAttemptAt: params.timestamp ?? new Date().toISOString(),
  };

  return {
    ...base,
    [params.skillId]: {
      ...skillBucket,
      [params.difficulty]: nextStat,
    },
  };
}

/**
 * Recommends the next SAT difficulty level based on mastery without ever locking others.
 * Advances Easy -> Medium -> Hard -> Very Hard when >= 2 attempts and >= 75% accuracy.
 */
export function getRecommendedDifficulty(
  progressMap: LearnProgressMap | undefined,
  skillId: string
): {
  difficulty: LearnDifficulty;
  reason: string;
  allMastered: boolean;
} {
  for (let i = 0; i < LEARN_DIFFICULTY_ORDER.length; i += 1) {
    const tier = LEARN_DIFFICULTY_ORDER[i];
    const stat = getSkillDifficultyStats(progressMap, skillId, tier);
    const acc = getAccuracyPct(stat);
    if (stat.attempts < 2 || acc === null || acc < 75) {
      if (i === 0) {
        return {
          difficulty: 'easy',
          reason:
            stat.attempts === 0
              ? 'Start at Easy (Level 1) to calibrate fluency, or jump straight to any level.'
              : 'Aim for 75%+ across 2+ attempts to move up to Medium.',
          allMastered: false,
        };
      }
      const prevMeta = getLearnDifficultyMeta(LEARN_DIFFICULTY_ORDER[i - 1]);
      const currMeta = getLearnDifficultyMeta(tier);
      return {
        difficulty: tier,
        reason: `Solid work on ${prevMeta.label} — ${currMeta.label} (Level ${currMeta.level}) is recommended next.`,
        allMastered: false,
      };
    }
  }
  return {
    difficulty: 'very_hard',
    reason: '75%+ mastery across all four levels. Keep sharpening Very Hard problems.',
    allMastered: true,
  };
}

export interface AggregateStats {
  attempts: number;
  correct: number;
  accuracyPct: number | null;
}

export function getAggregateStatsForDifficulty(
  progressMap: LearnProgressMap | undefined,
  difficulty: LearnDifficulty | 'all',
  allowedSkillIds?: Set<string>
): AggregateStats {
  let attempts = 0;
  let correct = 0;
  if (!progressMap) return { attempts: 0, correct: 0, accuracyPct: null };

  for (const [skillId, bucket] of Object.entries(progressMap)) {
    if (allowedSkillIds && !allowedSkillIds.has(skillId)) continue;
    const tiers = difficulty === 'all' ? LEARN_DIFFICULTY_ORDER : [difficulty];
    for (const tier of tiers) {
      const stat = bucket[tier];
      if (!stat) continue;
      attempts += stat.attempts;
      correct += stat.correct;
    }
  }

  return {
    attempts,
    correct,
    accuracyPct: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
  };
}

export interface SkillMissSummary {
  attempts: number;
  correct: number;
  misses: number;
  maxMissStreak: number;
  accuracyPct: number | null;
}

export function getSkillOverallStats(
  progressMap: LearnProgressMap | undefined,
  skillId: string
): SkillMissSummary {
  const bucket = progressMap?.[skillId];
  if (!bucket) {
    return { attempts: 0, correct: 0, misses: 0, maxMissStreak: 0, accuracyPct: null };
  }
  let attempts = 0;
  let correct = 0;
  let maxMissStreak = 0;
  for (const tier of LEARN_DIFFICULTY_ORDER) {
    const stat = bucket[tier];
    if (!stat) continue;
    attempts += stat.attempts;
    correct += stat.correct;
    if (stat.recentMissStreak > maxMissStreak) {
      maxMissStreak = stat.recentMissStreak;
    }
  }
  return {
    attempts,
    correct,
    misses: attempts - correct,
    maxMissStreak,
    accuracyPct: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
  };
}

export interface FoundationGapPrompt {
  prerequisiteSkillId: string;
  prerequisiteName: string;
  prerequisiteDomainId: string;
  reason: string;
  isFoundationLabSkill: boolean;
  triggerLabel: string;
}

/**
 * Surfaces a specific Foundations Lab review prompt ONLY after repeated misses/struggles
 * on a skill (>= 2 consecutive misses, or >= 2 total misses with accuracy <= 50%).
 * Never triggers on a single isolated miss.
 */
export function getPrerequisiteGapRecommendation(
  question: LearnQuestion,
  progressMap: LearnProgressMap | undefined,
  masteryMap?: Record<string, SkillMasteryRecord>
): FoundationGapPrompt | null {
  const overall = getSkillOverallStats(progressMap, question.skillId);
  const struggled =
    overall.maxMissStreak >= 2 ||
    (overall.misses >= 2 && overall.accuracyPct !== null && overall.accuracyPct <= 50);

  if (!struggled) return null;

  const directPrereqId =
    question.prerequisiteSkillId ?? question.foundationRecommendationSkillId;
  const curriculumEdges = PREREQUISITES.filter((p) => p.skillId === question.skillId);

  // Prefer a Foundations Lab prerequisite if available, otherwise fall back to explicit or first edge
  const foundationEdge = curriculumEdges.find(
    (e) => SKILLS.find((s) => s.id === e.prerequisiteSkillId)?.domainId === 'foundations_math'
  );

  const chosenSkillId =
    directPrereqId ??
    foundationEdge?.prerequisiteSkillId ??
    curriculumEdges[0]?.prerequisiteSkillId ??
    null;

  if (!chosenSkillId) {
    // Reading & Writing skills without an explicit edge in PREREQUISITES map to the matching RW foundation
    const rwFallbackMap: Record<string, { id: string; reason: string }> = {
      rw_central_ideas: {
        id: 'rw_central_ideas',
        reason: 'Revisit core main-claim and scope control strategies in Foundations Lab.',
      },
      rw_command_evidence: {
        id: 'rw_central_ideas',
        reason: 'Stronger claim-tracking makes matching evidence against distractors much faster.',
      },
      rw_inferences: {
        id: 'rw_central_ideas',
        reason: 'Tightening main-idea scope helps avoid extreme inference traps.',
      },
      rw_words_context: {
        id: 'rw_words_context',
        reason: 'Refresh tone clues and blank-prediction habits in Foundations Lab.',
      },
      rw_structure_purpose: {
        id: 'rw_central_ideas',
        reason: 'Mapping the main claim first makes each sentence’s rhetorical role clear.',
      },
      rw_transitions: {
        id: 'rw_boundaries',
        reason: 'Review how clause relationships signal contrast, cause, and continuation.',
      },
      rw_rhetorical_synthesis: {
        id: 'rw_central_ideas',
        reason: 'Filtering key ideas against a stated goal is easier with claim-control fundamentals.',
      },
      rw_boundaries: {
        id: 'rw_boundaries',
        reason: 'Review independent vs. dependent clauses and valid joining punctuation.',
      },
      rw_form_structure_sense: {
        id: 'rw_boundaries',
        reason: 'Identifying true subjects and main verbs clarifies tense, agreement, and clauses.',
      },
    };
    const fb = rwFallbackMap[question.skillId];
    if (!fb) return null;
    const skillObj = SKILLS.find((s) => s.id === fb.id);
    if (!skillObj) return null;
    return {
      prerequisiteSkillId: skillObj.id,
      prerequisiteName: skillObj.name,
      prerequisiteDomainId: skillObj.domainId,
      reason: fb.reason,
      isFoundationLabSkill: true,
      triggerLabel: `${overall.misses} missed attempts in this skill`,
    };
  }

  const skillObj = SKILLS.find((s) => s.id === chosenSkillId);
  if (!skillObj) return null;

  const matchingEdge = curriculumEdges.find((e) => e.prerequisiteSkillId === chosenSkillId);
  const prereqMastery = masteryMap?.[chosenSkillId]?.score;
  const masteryNote =
    prereqMastery !== undefined && prereqMastery < 65
      ? ` (current mastery ${prereqMastery}%)`
      : '';

  return {
    prerequisiteSkillId: skillObj.id,
    prerequisiteName: skillObj.name,
    prerequisiteDomainId: skillObj.domainId,
    reason:
      (matchingEdge?.reason ??
        `Refreshing ${skillObj.name} strengthens the exact building block behind this SAT skill.`) +
      masteryNote,
    isFoundationLabSkill: skillObj.domainId === 'foundations_math' || skillObj.subject === 'rw',
    triggerLabel:
      overall.maxMissStreak >= 2
        ? `${overall.maxMissStreak} misses in a row on this skill`
        : `${overall.misses} missed attempts on this skill`,
  };
}

export interface LearnFilterOptions {
  subject: 'all' | 'math' | 'rw';
  domainId: string; // 'all' or official domain id
  skillId: string; // 'all' or skill id
  difficulty: LearnDifficulty | 'all';
  flaggedOnly?: boolean;
  flaggedIds?: string[];
}

export function filterLearnQuestions(
  questions: LearnQuestion[],
  opts: LearnFilterOptions
): LearnQuestion[] {
  const flaggedSet = opts.flaggedOnly ? new Set(opts.flaggedIds ?? []) : null;
  return questions.filter((q) => {
    if (opts.subject !== 'all' && q.subject !== opts.subject) return false;
    if (opts.domainId !== 'all' && q.domainId !== opts.domainId) return false;
    if (opts.skillId !== 'all' && q.skillId !== opts.skillId) return false;
    if (opts.difficulty !== 'all' && q.learnDifficulty !== opts.difficulty) return false;
    if (flaggedSet && !flaggedSet.has(q.id)) return false;
    return true;
  });
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

/**
 * Losslessly rotates A/B/C/D answer-key positions across a Learn question list
 * while keeping option text and distractorExplanations perfectly synchronized.
 */
export function balanceLearnAnswerKeys(items: LearnQuestion[], offset = 0): LearnQuestion[] {
  let mcqIndex = 0;
  return items.map((q) => {
    if (q.format !== 'multiple_choice' || !q.options) return q;
    const targetLetter = LETTERS[(mcqIndex + offset) % 4];
    mcqIndex += 1;
    const currentKey = q.correctAnswer;
    if (!LETTERS.includes(currentKey as (typeof LETTERS)[number]) || currentKey === targetLetter) {
      return q;
    }

    const newOptions: Record<string, string> = { ...q.options };
    const newDistractors: Record<string, string> = { ...q.distractorExplanations };

    const keyText = q.options[currentKey];
    const targetText = q.options[targetLetter];
    newOptions[targetLetter] = keyText;
    newOptions[currentKey] = targetText;

    const targetDistractorText = q.distractorExplanations[targetLetter];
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
