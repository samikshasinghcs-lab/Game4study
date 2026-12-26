import { SKILLS } from '../data/curriculum.ts';
import { recommendFoundationForSkillGap } from '../data/foundations/graph.ts';
import { OFFICIAL_SAT_DOMAINS } from './satAuthenticity.ts';
import type {
  DrillAttemptRecord,
  DrillErrorType,
  DrillMistakeQueueEntry,
  DrillModeId,
  DrillSessionSummary,
  DrillSkillBreakdown,
  LearnDifficulty,
  LearnQuestion,
  StudentState,
} from '../types/sat.ts';

export interface DrillModeMeta {
  id: DrillModeId;
  title: string;
  tagline: string;
  description: string;
  defaultCount: number;
  accentHex: string;
  softHex: string;
  borderHex: string;
  deepTextHex: string;
}

export const DRILL_MODES: DrillModeMeta[] = [
  {
    id: 'weakness_hunter',
    title: 'Weakness Hunter',
    tagline: 'Targets your weakest SAT skills first',
    description:
      'Ranks official SAT skills by your real accuracy, low mastery, and repeated errors, scaling up as your accuracy improves.',
    defaultCount: 8,
    accentHex: '#C24D2C',
    softHex: '#FFECE4',
    borderHex: '#F5B096',
    deepTextHex: '#6B2714',
  },
  {
    id: 'timed_sprint',
    title: 'Timed Sprint',
    tagline: 'Sharp pacing under real exam pressure',
    description:
      'Choose 5, 10, 15, or a custom question count against realistic Digital SAT pacing targets.',
    defaultCount: 5,
    accentHex: '#15805D',
    softHex: '#E6FBF3',
    borderHex: '#9ADEC5',
    deepTextHex: '#0F4C3A',
  },
  {
    id: 'mixed_practice',
    title: 'Mixed Practice',
    tagline: 'Exam-realistic blended rotation',
    description:
      'Balances Math and Reading & Writing across all 8 official SAT domains in randomized order so you must spot the concept yourself.',
    defaultCount: 10,
    accentHex: '#2563EB',
    softHex: '#E8F4FF',
    borderHex: '#9FC8FA',
    deepTextHex: '#1A3A78',
  },
  {
    id: 'mixed_math',
    title: 'Mixed Math',
    tagline: 'All four official SAT Math domains',
    description:
      'Blends Algebra, Advanced Math, Data Analysis, and Geometry & Trig with both MCQ and Student-Produced Response items.',
    defaultCount: 8,
    accentHex: '#0F7B78',
    softHex: '#E7F9F4',
    borderHex: '#8ED6C4',
    deepTextHex: '#0D4A49',
  },
  {
    id: 'mixed_rw',
    title: 'Mixed Reading & Writing',
    tagline: 'All four official SAT RW domains',
    description:
      'Blends Information & Ideas, Craft & Structure, Expression of Ideas, and Standard English Conventions in randomized order.',
    defaultCount: 8,
    accentHex: '#7C3AED',
    softHex: '#F3EEFF',
    borderHex: '#C9B6FA',
    deepTextHex: '#3B1878',
  },
  {
    id: 'hard_sat',
    title: 'Hard SAT Practice',
    tagline: 'Hard & Very Hard multi-step reasoning',
    description:
      'Draws strictly from Hard and Very Hard verified Digital SAT problems requiring multi-step deduction, interpretation, and precision.',
    defaultCount: 8,
    accentHex: '#9F1239',
    softHex: '#FFE4EC',
    borderHex: '#F5B0C4',
    deepTextHex: '#6E0D28',
  },
  {
    id: 'mistake_hunter',
    title: 'Mistake Hunter',
    tagline: 'Proves you fixed past mistakes',
    description:
      'Returns to missed concepts using fresh SAT questions (no verbatim memorization) and schedules delayed re-checks.',
    defaultCount: 6,
    accentHex: '#B8336F',
    softHex: '#FCE8F2',
    borderHex: '#F0A4C8',
    deepTextHex: '#6E183F',
  },
  {
    id: 'precision_training',
    title: 'Topic & Skill Practice',
    tagline: 'Deep targeted topic accuracy ladder',
    description:
      'Focuses strictly on one chosen SAT skill or official topic, ramping gradually from Easy SAT items up to Very Hard.',
    defaultCount: 6,
    accentHex: '#B4690E',
    softHex: '#FFF7D6',
    borderHex: '#F3D27A',
    deepTextHex: '#5C3806',
  },
  {
    id: 'adaptive_training',
    title: 'Adaptive Training',
    tagline: 'Smooth multi-signal mastery calibration',
    description:
      'Adjusts question difficulty across a rolling window of answers (never flipping after a single miss) using mastery, timing, and retention.',
    defaultCount: 8,
    accentHex: '#6344C6',
    softHex: '#F0EBFF',
    borderHex: '#C2B1FA',
    deepTextHex: '#352275',
  },
];

export const DRILL_MODE_BY_ID: Record<DrillModeId, DrillModeMeta> = Object.fromEntries(
  DRILL_MODES.map((m) => [m.id, m]),
) as Record<DrillModeId, DrillModeMeta>;

const DIFFICULTY_RANK: Record<LearnDifficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
  very_hard: 3,
};

const RANK_TO_DIFFICULTY: LearnDifficulty[] = ['easy', 'medium', 'hard', 'very_hard'];

export interface RankedWeakSkill {
  skillId: string;
  skillName: string;
  domainId: string;
  weaknessScore: number; // higher = weaker
  accuracyPct: number | null;
  recentMisses: number;
  attempts: number;
}

function deterministicShuffle<T>(items: T[], seedInput: string): T[] {
  let hash = 2166136261;
  for (let i = 0; i < seedInput.length; i += 1) {
    hash ^= seedInput.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    hash = Math.imul(hash ^ (i + 1), 16777619);
    const j = Math.abs(hash) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function getOfficialSatSkills() {
  return SKILLS.filter((s) => OFFICIAL_SAT_DOMAINS.has(s.domainId));
}

export function rankWeakestSatSkills(state: StudentState): RankedWeakSkill[] {
  const officialSkills = getOfficialSatSkills();
  const prioritySet = new Set(state.baselineDiagnostic?.prioritySkills ?? []);
  const drillAttempts = state.drillAttempts ?? [];
  const queue = state.drillMistakeQueue ?? [];

  const statsMap = new Map<string, { attempts: number; correct: number; recentMisses: number }>();

  for (const s of officialSkills) {
    statsMap.set(s.id, { attempts: 0, correct: 0, recentMisses: 0 });
  }

  // Merge mastery map
  for (const [skillId, m] of Object.entries(state.mastery)) {
    const entry = statsMap.get(skillId);
    if (!entry) continue;
    entry.attempts += m.attemptsCount;
    entry.correct += m.correctCount;
  }

  // Merge recent general attempts & drill attempts
  for (const a of state.recentAttempts) {
    const entry = statsMap.get(a.skillId);
    if (!entry) continue;
    if (!a.isCorrect) entry.recentMisses += 1;
  }
  for (const a of drillAttempts) {
    const entry = statsMap.get(a.skillId);
    if (!entry) continue;
    entry.attempts += 1;
    if (a.isCorrect) entry.correct += 1;
    else entry.recentMisses += 1.5;
  }

  // Merge Learn progress misses
  if (state.learnProgress) {
    for (const [skillId, diffMap] of Object.entries(state.learnProgress)) {
      const entry = statsMap.get(skillId);
      if (!entry || !diffMap) continue;
      for (const stat of Object.values(diffMap)) {
        if (!stat) continue;
        entry.attempts += stat.attempts;
        entry.correct += stat.correct;
        entry.recentMisses += stat.recentMissStreak * 1.25;
      }
    }
  }

  // Unresolved mistakes boost weakness
  for (const m of queue) {
    if (!m.correctedOnNewQuestion) {
      const entry = statsMap.get(m.skillId);
      if (entry) entry.recentMisses += 2;
    }
  }
  for (const m of state.mistakes) {
    if (!m.reviewed) {
      const entry = statsMap.get(m.skillId);
      if (entry) entry.recentMisses += 1.5;
    }
  }

  return officialSkills
    .map((skill) => {
      const st = statsMap.get(skill.id)!;
      const accuracyPct = st.attempts > 0 ? Math.round((st.correct / st.attempts) * 100) : null;
      const errorPenalty = accuracyPct === null ? 25 : 100 - accuracyPct;
      const priorityBoost = prioritySet.has(skill.id) ? 20 : 0;
      const masteryScore = state.mastery[skill.id]?.score;
      const masteryPenalty = masteryScore !== undefined ? (100 - masteryScore) * 0.4 : 15;
      const weaknessScore =
        errorPenalty * 0.65 + st.recentMisses * 9 + priorityBoost + masteryPenalty;

      return {
        skillId: skill.id,
        skillName: skill.name,
        domainId: skill.domainId,
        weaknessScore: Math.round(weaknessScore * 10) / 10,
        accuracyPct,
        recentMisses: Math.round(st.recentMisses),
        attempts: st.attempts,
      };
    })
    .sort((a, b) => b.weaknessScore - a.weaknessScore);
}

/**
 * 1. Weakness Hunter — prioritizes weakest skills using real error history,
 * scaling difficulty slightly up for skills recovering above 70% accuracy.
 */
export function selectWeaknessHunterSet(
  bank: LearnQuestion[],
  state: StudentState,
  count: number,
  seed = 'wh',
): LearnQuestion[] {
  const ranked = rankWeakestSatSkills(state);
  const topWeakSkillIds = ranked.slice(0, 6).map((r) => r.skillId);
  const accuracyBySkill = Object.fromEntries(ranked.map((r) => [r.skillId, r.accuracyPct]));

  const selected: LearnQuestion[] = [];
  const used = new Set<string>();

  for (const skillId of topWeakSkillIds) {
    if (selected.length >= count) break;
    const acc = accuracyBySkill[skillId];
    const targetRank = acc !== null && acc >= 75 ? 2 : acc !== null && acc >= 50 ? 1 : 0;
    const candidates = deterministicShuffle(
      bank.filter((q) => q.skillId === skillId && !used.has(q.id)),
      `${seed}-${skillId}`,
    ).sort(
      (a, b) =>
        Math.abs(DIFFICULTY_RANK[a.learnDifficulty] - targetRank) -
        Math.abs(DIFFICULTY_RANK[b.learnDifficulty] - targetRank),
    );

    const take = Math.min(2, count - selected.length, candidates.length);
    for (let i = 0; i < take; i += 1) {
      selected.push(candidates[i]);
      used.add(candidates[i].id);
    }
  }

  // Fill remainder from remaining ranked skills
  if (selected.length < count) {
    for (const q of deterministicShuffle(bank, `${seed}-fill`)) {
      if (selected.length >= count) break;
      if (used.has(q.id)) continue;
      selected.push(q);
      used.add(q.id);
    }
  }

  return selected.slice(0, Math.max(1, count));
}

/**
 * 2. Timed Sprint — supports 5, 10, 15, or custom count (1..40).
 */
export function selectTimedSprintSet(
  bank: LearnQuestion[],
  count: number,
  subject: 'all' | 'math' | 'rw' = 'all',
  domainId?: string,
  seed = 'sprint',
): { questions: LearnQuestion[]; timeLimitSeconds: number; targetSecondsPerQuestion: number } {
  const clamped = Math.max(1, Math.min(40, Math.round(count)));
  let pool = bank.filter((q) => {
    if (subject !== 'all' && q.subject !== subject) return false;
    if (domainId && domainId !== 'all' && q.domainId !== domainId) return false;
    return true;
  });
  if (pool.length === 0) pool = bank;

  const shuffled = deterministicShuffle(pool, `${seed}-${clamped}-${subject}`);
  const picked: LearnQuestion[] = [];
  const used = new Set<string>();

  if (subject === 'all' && (!domainId || domainId === 'all')) {
    const mathPool = shuffled.filter((q) => q.subject === 'math');
    const rwPool = shuffled.filter((q) => q.subject === 'rw');
    let m = 0;
    let r = 0;
    while (picked.length < clamped && (m < mathPool.length || r < rwPool.length)) {
      if (m < mathPool.length && picked.length < clamped) {
        picked.push(mathPool[m++]);
        used.add(picked[picked.length - 1].id);
      }
      if (r < rwPool.length && picked.length < clamped) {
        picked.push(rwPool[r++]);
        used.add(picked[picked.length - 1].id);
      }
    }
  }

  for (const q of shuffled) {
    if (picked.length >= clamped) break;
    if (!used.has(q.id)) {
      picked.push(q);
      used.add(q.id);
    }
  }

  const targetSecondsPerQuestion =
    subject === 'rw' ? 71 : subject === 'math' ? 95 : 83;
  return {
    questions: picked,
    timeLimitSeconds: picked.length * targetSecondsPerQuestion,
    targetSecondsPerQuestion,
  };
}

/**
 * 3. Mixed Practice — balances Math & RW across all 8 official domains with unpredictable skill order.
 */
export function selectMixedPracticeSet(
  bank: LearnQuestion[],
  count: number,
  seed = 'mixed',
): LearnQuestion[] {
  const clamped = Math.max(1, Math.min(40, Math.round(count)));
  const byDomain = new Map<string, LearnQuestion[]>();

  for (const domId of OFFICIAL_SAT_DOMAINS) {
    const domItems = deterministicShuffle(
      bank.filter((q) => q.domainId === domId),
      `${seed}-${domId}`,
    );
    if (domItems.length > 0) byDomain.set(domId, domItems);
  }

  const domainList = [...OFFICIAL_SAT_DOMAINS];
  const mathDomains = domainList.slice(0, 4).filter((d) => byDomain.has(d));
  const rwDomains = domainList.slice(4).filter((d) => byDomain.has(d));
  const orderedDomains: string[] = [];

  for (let i = 0; i < Math.max(mathDomains.length, rwDomains.length); i += 1) {
    if (mathDomains[i]) orderedDomains.push(mathDomains[i]);
    if (rwDomains[i]) orderedDomains.push(rwDomains[i]);
  }

  const picked: LearnQuestion[] = [];
  const used = new Set<string>();
  let round = 0;

  while (picked.length < clamped && round < 20) {
    let addedThisRound = false;
    for (const domId of orderedDomains) {
      if (picked.length >= clamped) break;
      const list = byDomain.get(domId) ?? [];
      const item = list[round];
      if (item && !used.has(item.id)) {
        picked.push(item);
        used.add(item.id);
        addedThisRound = true;
      }
    }
    if (!addedThisRound) break;
    round += 1;
  }

  // Final shuffle so sequence of skills is never predictable
  return deterministicShuffle(picked, `${seed}-order-${picked.length}`);
}

/**
 * 3b. Mixed Math / Mixed RW — rotates evenly across all 4 official domains of one section.
 */
export function selectMixedSubjectSet(
  bank: LearnQuestion[],
  subject: 'math' | 'rw',
  count: number,
  seed = `mixed-${subject}`,
): LearnQuestion[] {
  const clamped = Math.max(1, Math.min(40, Math.round(count)));
  const subjectDomains = [...OFFICIAL_SAT_DOMAINS].filter((d) =>
    subject === 'math' ? d.startsWith('math_') : d.startsWith('rw_'),
  );
  const byDomain = subjectDomains.map((domId) =>
    deterministicShuffle(
      bank.filter((q) => q.subject === subject && q.domainId === domId),
      `${seed}-${domId}`,
    ),
  );
  const picked: LearnQuestion[] = [];
  const used = new Set<string>();
  let round = 0;
  while (picked.length < clamped && round < 20) {
    let added = false;
    for (const list of byDomain) {
      if (picked.length >= clamped) break;
      const item = list[round];
      if (item && !used.has(item.id)) {
        picked.push(item);
        used.add(item.id);
        added = true;
      }
    }
    if (!added) break;
    round += 1;
  }
  return deterministicShuffle(picked, `${seed}-final-${picked.length}`);
}

/**
 * 3c. Hard SAT Practice — strictly hard and very_hard verified SAT questions only.
 */
export function selectHardSatSet(
  bank: LearnQuestion[],
  count: number,
  subject: 'all' | 'math' | 'rw' = 'all',
  seed = 'hard-sat',
): LearnQuestion[] {
  const clamped = Math.max(1, Math.min(40, Math.round(count)));
  const hardPool = bank.filter(
    (q) =>
      (q.learnDifficulty === 'hard' || q.learnDifficulty === 'very_hard') &&
      (subject === 'all' || q.subject === subject),
  );
  const shuffled = deterministicShuffle(hardPool, `${seed}-${subject}`);
  if (subject !== 'all') return shuffled.slice(0, clamped);

  const mathHard = shuffled.filter((q) => q.subject === 'math');
  const rwHard = shuffled.filter((q) => q.subject === 'rw');
  const picked: LearnQuestion[] = [];
  const used = new Set<string>();
  for (let i = 0; i < Math.max(mathHard.length, rwHard.length) && picked.length < clamped; i += 1) {
    if (mathHard[i] && !used.has(mathHard[i].id) && picked.length < clamped) {
      picked.push(mathHard[i]);
      used.add(mathHard[i].id);
    }
    if (rwHard[i] && !used.has(rwHard[i].id) && picked.length < clamped) {
      picked.push(rwHard[i]);
      used.add(rwHard[i].id);
    }
  }
  return picked.slice(0, clamped);
}

/**
 * 4. Mistake Hunter — pulls active missed concepts using FRESH questions sharing the same skillId
 * (never relies on verbatim question repetition). Respects delayed reviewAfter timestamps.
 */
export function selectMistakeHunterSet(
  bank: LearnQuestion[],
  state: StudentState,
  count: number,
  nowIso = new Date().toISOString(),
  seed = 'mh',
): { questions: LearnQuestion[]; activeQueueCount: number; dueNowCount: number } {
  const queue = state.drillMistakeQueue ?? [];
  const unresolvedQueue = queue.filter((e) => !e.correctedOnNewQuestion);
  const dueQueue = unresolvedQueue.filter((e) => e.reviewAfter <= nowIso);

  const missedQuestionIds = new Set<string>([
    ...queue.map((e) => e.questionId),
    ...state.mistakes.map((m) => m.questionId),
  ]);

  const targetSkills: string[] = [];
  const seenSkills = new Set<string>();

  for (const entry of [...dueQueue, ...unresolvedQueue]) {
    if (!seenSkills.has(entry.skillId)) {
      seenSkills.add(entry.skillId);
      targetSkills.push(entry.skillId);
    }
  }
  for (const m of state.mistakes) {
    if (!m.reviewed && !seenSkills.has(m.skillId)) {
      seenSkills.add(m.skillId);
      targetSkills.push(m.skillId);
    }
  }

  const picked: LearnQuestion[] = [];
  const used = new Set<string>();

  for (const skillId of targetSkills) {
    if (picked.length >= count) break;
    // Prefer NEW questions on the same missed skill before ever falling back to same item
    const freshSameSkill = deterministicShuffle(
      bank.filter((q) => q.skillId === skillId && !missedQuestionIds.has(q.id) && !used.has(q.id)),
      `${seed}-fresh-${skillId}`,
    );
    const anySameSkill = deterministicShuffle(
      bank.filter((q) => q.skillId === skillId && !used.has(q.id)),
      `${seed}-any-${skillId}`,
    );
    const candidate = freshSameSkill[0] ?? anySameSkill[0];
    if (candidate) {
      picked.push(candidate);
      used.add(candidate.id);
    }
  }

  // Fallback to weakest skills when mistake queue is empty/small
  if (picked.length < Math.min(count, 4) && targetSkills.length === 0) {
    return {
      questions: selectWeaknessHunterSet(bank, state, count, `${seed}-fallback`),
      activeQueueCount: unresolvedQueue.length + state.mistakes.filter((m) => !m.reviewed).length,
      dueNowCount: dueQueue.length,
    };
  }

  return {
    questions: picked.slice(0, count),
    activeQueueCount: unresolvedQueue.length + state.mistakes.filter((m) => !m.reviewed).length,
    dueNowCount: dueQueue.length,
  };
}

export function updateMistakeQueueAfterAttempt(
  queue: DrillMistakeQueueEntry[],
  attempt: DrillAttemptRecord,
  nowMs = Date.now(),
): DrillMistakeQueueEntry[] {
  const next = queue.map((e) => ({ ...e }));

  if (attempt.isCorrect) {
    // Resolve matching unresolved entries when solved on a DIFFERENT question of the same skill
    for (const entry of next) {
      if (
        entry.skillId === attempt.skillId &&
        !entry.correctedOnNewQuestion &&
        entry.questionId !== attempt.questionId
      ) {
        entry.attemptsOnConceptSince += 1;
        entry.correctedOnNewQuestion = true;
        entry.resolvedAt = new Date(nowMs).toISOString();
      }
    }
    return next;
  }

  // Incorrect attempt: schedule delayed spaced re-check (4 hours later)
  const reviewAfter = new Date(nowMs + 4 * 60 * 60 * 1000).toISOString();
  const existing = next.find(
    (e) => e.questionId === attempt.questionId && !e.correctedOnNewQuestion,
  );
  if (existing) {
    existing.missedAt = new Date(nowMs).toISOString();
    existing.reviewAfter = reviewAfter;
    existing.errorType = attempt.errorType ?? existing.errorType;
    existing.misconceptionTag = attempt.misconceptionTag ?? existing.misconceptionTag;
  } else {
    next.unshift({
      questionId: attempt.questionId,
      skillId: attempt.skillId,
      domainId: attempt.domainId,
      misconceptionTag: attempt.misconceptionTag ?? null,
      errorType: attempt.errorType ?? 'unclassified',
      missedAt: new Date(nowMs).toISOString(),
      reviewAfter,
      attemptsOnConceptSince: 0,
      correctedOnNewQuestion: false,
    });
  }
  return next.slice(0, 60);
}

/**
 * 5. Precision Training — drills one chosen skill, ramping difficulty upward gradually.
 */
export function selectPrecisionTrainingSet(
  bank: LearnQuestion[],
  skillId: string,
  count: number,
  seed = 'precision',
): LearnQuestion[] {
  const skillItems = deterministicShuffle(
    bank.filter((q) => q.skillId === skillId),
    `${seed}-${skillId}`,
  ).sort((a, b) => DIFFICULTY_RANK[a.learnDifficulty] - DIFFICULTY_RANK[b.learnDifficulty]);

  if (skillItems.length >= count) {
    return skillItems.slice(0, count);
  }

  // Top up gently from same domain if skill bank has fewer items than requested
  const targetDomain = SKILLS.find((s) => s.id === skillId)?.domainId;
  const used = new Set(skillItems.map((q) => q.id));
  const sameDomainExtras = targetDomain
    ? deterministicShuffle(
        bank.filter((q) => q.domainId === targetDomain && !used.has(q.id)),
        `${seed}-dom-${targetDomain}`,
      ).sort((a, b) => DIFFICULTY_RANK[a.learnDifficulty] - DIFFICULTY_RANK[b.learnDifficulty])
    : [];

  return [...skillItems, ...sameDomainExtras].slice(0, count);
}

/**
 * 6. Adaptive Training — selects next question using multi-signal mastery + rolling window.
 * CRITICAL RULE: Never changes difficulty from a single answer. Requires >= 2 consecutive
 * answers in a rolling window of the last 3 attempts before stepping up or down.
 */
export function selectAdaptiveTrainingNext(params: {
  bank: LearnQuestion[];
  answeredIds: string[];
  sessionHistory: DrillAttemptRecord[];
  currentDifficulty: LearnDifficulty;
  state: StudentState;
}): { question: LearnQuestion | null; nextDifficulty: LearnDifficulty; reason: string } {
  const { bank, answeredIds, sessionHistory, currentDifficulty, state } = params;
  const answeredSet = new Set(answeredIds);
  let targetRank = DIFFICULTY_RANK[currentDifficulty];
  let reason = 'Calibrating using your current mastery baseline.';

  // Rolling window hysteresis (never flip on 1 answer!)
  if (sessionHistory.length >= 2) {
    const window = sessionHistory.slice(-3);
    const correctInWindow = window.filter((a) => a.isCorrect).length;
    const avgTime =
      window.reduce((sum, a) => sum + a.responseTimeSeconds, 0) / Math.max(1, window.length);

    if (window.length >= 2 && correctInWindow === window.length && avgTime <= 105 && targetRank < 3) {
      targetRank += 1;
      reason = 'Stepping up after consistent accuracy and steady pacing.';
    } else if (window.length >= 2 && correctInWindow === 0 && targetRank > 0) {
      targetRank -= 1;
      reason = 'Adjusting down slightly after consecutive misses to rebuild momentum.';
    } else {
      reason = 'Holding current difficulty while gathering a stable performance signal.';
    }
  } else if (sessionHistory.length === 1) {
    reason = 'Keeping difficulty steady after your first answer — one question never swings calibration.';
  }

  const nextDifficulty = RANK_TO_DIFFICULTY[targetRank];
  const weakSkills = rankWeakestSatSkills(state).slice(0, 8).map((r) => r.skillId);
  const available = bank.filter((q) => !answeredSet.has(q.id));
  if (available.length === 0) {
    return { question: null, nextDifficulty, reason };
  }

  // Score available candidates by difficulty proximity, weakness priority, and avoiding repeating same skill back-to-back
  const lastSkillId = sessionHistory[sessionHistory.length - 1]?.skillId;
  const scored = available.map((q) => {
    const diffGap = Math.abs(DIFFICULTY_RANK[q.learnDifficulty] - targetRank);
    const weakBonus = weakSkills.includes(q.skillId) ? -0.8 : 0;
    const repeatPenalty = q.skillId === lastSkillId ? 1.5 : 0;
    return { q, score: diffGap * 2 + weakBonus + repeatPenalty };
  });
  scored.sort((a, b) => a.score - b.score);

  return {
    question: scored[0].q,
    nextDifficulty,
    reason,
  };
}

/**
 * Suggests a Foundations Lab lesson ONLY after repeated errors on a skill
 * (never silently swaps SAT questions for elementary questions).
 */
export function detectDrillPrerequisiteGap(
  attempts: DrillAttemptRecord[],
  skillId: string,
): { lessonId: string; title: string; reason: string } | null {
  const onSkill = attempts.filter((a) => a.skillId === skillId && !a.isCorrect);
  const conceptualCount = onSkill.filter((a) => a.errorType === 'conceptual').length;

  if (onSkill.length >= 2 || conceptualCount >= 2) {
    const rec = recommendFoundationForSkillGap(skillId);
    if (rec) {
      return {
        lessonId: rec.lesson.id,
        title: rec.lesson.title,
        reason: rec.reason,
      };
    }
  }
  return null;
}

export function classifyDefaultErrorType(
  isCorrect: boolean,
  responseTimeSeconds: number,
  targetSeconds = 85,
): DrillErrorType {
  if (isCorrect) return 'unclassified';
  if (responseTimeSeconds > targetSeconds * 1.25) return 'time_pressure';
  if (responseTimeSeconds < 12) return 'careless';
  return 'conceptual';
}

export function buildDrillSessionSummary(
  mode: DrillModeId,
  attempts: DrillAttemptRecord[],
  timeLimitSeconds?: number,
): DrillSessionSummary {
  const totalAttempted = attempts.length;
  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const incorrectCount = totalAttempted - correctCount;
  const accuracyPct =
    totalAttempted > 0 ? Math.round((correctCount / totalAttempted) * 100) : 0;
  const totalTimeSeconds = attempts.reduce((s, a) => s + a.responseTimeSeconds, 0);
  const avgTimeSeconds =
    totalAttempted > 0 ? Math.round(totalTimeSeconds / totalAttempted) : 0;

  const grouped = new Map<string, DrillAttemptRecord[]>();
  for (const a of attempts) {
    const list = grouped.get(a.skillId) ?? [];
    list.push(a);
    grouped.set(a.skillId, list);
  }

  const breakdowns: DrillSkillBreakdown[] = [...grouped.entries()].map(([skillId, list]) => {
    const skillObj = SKILLS.find((s) => s.id === skillId);
    const right = list.filter((a) => a.isCorrect).length;
    return {
      skillId,
      skillName: skillObj?.name ?? skillId,
      domainId: list[0].domainId,
      attempted: list.length,
      correct: right,
      accuracyPct: Math.round((right / list.length) * 100),
      avgTimeSeconds: Math.round(
        list.reduce((sum, a) => sum + a.responseTimeSeconds, 0) / list.length,
      ),
      carelessErrors: list.filter((a) => !a.isCorrect && a.errorType === 'careless').length,
      conceptualErrors: list.filter((a) => !a.isCorrect && a.errorType === 'conceptual').length,
    };
  });

  const strongestSkills = [...breakdowns]
    .filter((b) => b.accuracyPct >= 70)
    .sort((a, b) => b.accuracyPct - a.accuracyPct || b.attempted - a.attempted)
    .slice(0, 3);

  const weakestSkills = [...breakdowns]
    .filter((b) => b.accuracyPct < 80)
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.attempted - a.attempted)
    .slice(0, 3);

  const mistakesIdentified = attempts.filter((a) => !a.isCorrect);
  const skillsRequiringRevision = weakestSkills
    .filter((w) => w.accuracyPct < 70)
    .map((w) => w.skillName);

  // Recommend next mode logically
  let recommendedNextMode: DrillModeId = 'mixed_practice';
  let recommendedNextReason =
    'Your accuracy looks solid — blend Math and RW domains in Mixed Practice to simulate exam switching.';

  if (mistakesIdentified.length >= 2) {
    recommendedNextMode = 'mistake_hunter';
    recommendedNextReason =
      'Run Mistake Hunter next to prove you can solve fresh questions on the concepts you missed.';
  } else if (weakestSkills[0] && weakestSkills[0].accuracyPct < 60) {
    recommendedNextMode = 'precision_training';
    recommendedNextReason = `Target ${weakestSkills[0].skillName} in Precision Training to lock down accuracy step by step.`;
  } else if (mode !== 'timed_sprint' && avgTimeSeconds > 95) {
    recommendedNextMode = 'timed_sprint';
    recommendedNextReason =
      'Accuracy is on track — use a 5-question Timed Sprint to tighten your per-question pacing.';
  } else if (mode === 'mixed_practice') {
    recommendedNextMode = 'adaptive_training';
    recommendedNextReason =
      'Move into Adaptive Training to push toward harder SAT questions with steady calibration.';
  }

  // Recommend a Foundations Lab lesson ONLY on repeated misses
  let recommendedFoundationLessonId: string | undefined;
  let recommendedFoundationReason: string | undefined;
  for (const w of weakestSkills) {
    const gap = detectDrillPrerequisiteGap(attempts, w.skillId);
    if (gap) {
      recommendedFoundationLessonId = gap.lessonId;
      recommendedFoundationReason = gap.reason;
      break;
    }
  }

  // XP strictly separate from academic mastery
  const xpEarned = correctCount * 15 + incorrectCount * 5;

  return {
    id: `drill-${Date.now()}`,
    mode,
    completedAt: new Date().toISOString(),
    totalAttempted,
    correctCount,
    incorrectCount,
    accuracyPct,
    totalTimeSeconds,
    avgTimeSeconds,
    timeLimitSeconds,
    strongestSkills,
    weakestSkills,
    mistakesIdentified,
    skillsRequiringRevision,
    recommendedNextMode,
    recommendedNextReason,
    recommendedFoundationLessonId,
    recommendedFoundationReason,
    xpEarned,
  };
}
