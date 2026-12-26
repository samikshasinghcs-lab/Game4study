import { DAILY_CHALLENGE_BANK } from '../data/dailyChallengeBank/index.ts';
import type {
  DailyChallengeAttemptRecord,
  DailyChallengeSessionRecord,
  LearnQuestion,
} from '../types/sat.ts';

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReadableDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededSort<T extends { id: string }>(items: T[], seed: string): T[] {
  return [...items].sort((a, b) => hashSeed(`${seed}:${a.id}`) - hashSeed(`${seed}:${b.id}`));
}

const MATH_DOMAINS = ['math_algebra', 'math_advanced', 'math_data', 'math_geometry'] as const;
const RW_DOMAINS = ['rw_info_ideas', 'rw_craft_structure', 'rw_expression', 'rw_conventions'] as const;

function dayIndexFromKey(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return 0;
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export interface DailyChallengeSet {
  dateKey: string;
  title: string;
  questions: LearnQuestion[];
  domainsCovered: string[];
  targetSeconds: number;
  hasSpr: boolean;
}

/**
 * Generates a deterministic date-seeded Daily Hard SAT Challenge set (6 questions:
 * 3 Math + 3 Reading & Writing, strictly hard/very_hard, guaranteed SPR inclusion).
 * Consecutive days rotate cleanly across all 8 official domains so all domains are
 * covered every 2 days with minimal immediate repetition.
 */
export function getDailyChallengeSet(
  dateKey: string = getTodayDateKey(),
  bank: LearnQuestion[] = DAILY_CHALLENGE_BANK,
): DailyChallengeSet {
  const dayIdx = Math.abs(dayIndexFromKey(dateKey));
  const picked: LearnQuestion[] = [];
  const usedIds = new Set<string>();

  // Pick 3 rotating Math domains (cycles all 4 domains cleanly every 2 days)
  const chosenMathDomains = [0, 1, 2].map((offset) => MATH_DOMAINS[(dayIdx * 2 + offset) % 4]);
  const chosenRwDomains = [0, 1, 2].map((offset) => RW_DOMAINS[(dayIdx * 2 + offset) % 4]);

  for (const domId of chosenMathDomains) {
    const pool = seededSort(
      bank.filter((q) => q.domainId === domId && !usedIds.has(q.id)),
      `${dateKey}-m-${domId}`,
    );
    const chosen = pool[dayIdx % Math.max(1, pool.length)];
    if (chosen) {
      picked.push(chosen);
      usedIds.add(chosen.id);
    }
  }

  // Guarantee at least one Math SPR item in every daily challenge when available
  if (!picked.some((q) => q.format === 'student_produced_response')) {
    const sprPool = seededSort(
      bank.filter((q) => q.format === 'student_produced_response' && !usedIds.has(q.id)),
      `${dateKey}-spr`,
    );
    if (sprPool[0] && picked.length > 0) {
      usedIds.delete(picked[picked.length - 1].id);
      picked[picked.length - 1] = sprPool[0];
      usedIds.add(sprPool[0].id);
    }
  }

  for (const domId of chosenRwDomains) {
    const pool = seededSort(
      bank.filter((q) => q.domainId === domId && !usedIds.has(q.id)),
      `${dateKey}-rw-${domId}`,
    );
    const chosen = pool[dayIdx % Math.max(1, pool.length)];
    if (chosen) {
      picked.push(chosen);
      usedIds.add(chosen.id);
    }
  }

  // Interleave Math and RW so learners switch cognitive gears like test day
  const interleaved: LearnQuestion[] = [];
  const mathItems = picked.filter((q) => q.subject === 'math');
  const rwItems = picked.filter((q) => q.subject === 'rw');
  for (let i = 0; i < Math.max(mathItems.length, rwItems.length); i += 1) {
    if (mathItems[i]) interleaved.push(mathItems[i]);
    if (rwItems[i]) interleaved.push(rwItems[i]);
  }

  const domainsCovered = Array.from(new Set(interleaved.map((q) => q.domainId)));
  const targetSeconds = interleaved.reduce((sum, q) => sum + (q.estimatedSeconds ?? 110), 0);

  return {
    dateKey,
    title: `Daily Hard SAT Challenge · ${formatReadableDateKey(dateKey)}`,
    questions: interleaved,
    domainsCovered,
    targetSeconds,
    hasSpr: interleaved.some((q) => q.format === 'student_produced_response'),
  };
}

export function buildDailyChallengeRecord(
  dateKey: string,
  attempts: DailyChallengeAttemptRecord[],
): DailyChallengeSessionRecord {
  const totalQuestions = attempts.length;
  const correctCount = attempts.filter((a) => a.isCorrect).length;
  const accuracyPct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const totalTimeSeconds = attempts.reduce((sum, a) => sum + a.responseTimeSeconds, 0);
  const avgTimeSeconds = totalQuestions > 0 ? Math.round(totalTimeSeconds / totalQuestions) : 0;
  const domainsCovered = Array.from(new Set(attempts.map((a) => a.domainId)));
  const tagCounts: Record<string, number> = {};
  for (const a of attempts) {
    if (!a.isCorrect && a.misconceptionTag) {
      tagCounts[a.misconceptionTag] = (tagCounts[a.misconceptionTag] ?? 0) + 1;
    }
  }
  const recurringMistakeTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag);

  // XP strictly separate from mastery
  const xpEarned = correctCount * 35 + (totalQuestions - correctCount) * 10 + 50;

  return {
    dateKey,
    completedAt: new Date().toISOString(),
    attempts,
    totalQuestions,
    correctCount,
    accuracyPct,
    totalTimeSeconds,
    avgTimeSeconds,
    domainsCovered,
    recurringMistakeTags,
    xpEarned,
  };
}

export interface DailyChallengeAggregateStats {
  completedToday: boolean;
  totalDaysCompleted: number;
  currentStreak: number;
  bestStreak: number;
  overallAccuracyPct: number | null;
  avgSecondsPerQuestion: number | null;
  domainsCoveredRecently: string[];
  topRecurringMistakes: Array<{ tag: string; count: number }>;
}

export function computeDailyChallengeStats(
  history: DailyChallengeSessionRecord[] = [],
  todayKey: string = getTodayDateKey(),
): DailyChallengeAggregateStats {
  if (history.length === 0) {
    return {
      completedToday: false,
      totalDaysCompleted: 0,
      currentStreak: 0,
      bestStreak: 0,
      overallAccuracyPct: null,
      avgSecondsPerQuestion: null,
      domainsCoveredRecently: [],
      topRecurringMistakes: [],
    };
  }

  const uniqueDates = Array.from(new Set(history.map((h) => h.dateKey))).sort();
  const completedToday = uniqueDates.includes(todayKey);

  // Compute current & best streak from consecutive day indices
  const dayNums = uniqueDates.map(dayIndexFromKey).sort((a, b) => a - b);
  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < dayNums.length; i += 1) {
    if (dayNums[i] === dayNums[i - 1] + 1) {
      running += 1;
      bestStreak = Math.max(bestStreak, running);
    } else if (dayNums[i] !== dayNums[i - 1]) {
      running = 1;
    }
  }

  const todayNum = dayIndexFromKey(todayKey);
  const lastNum = dayNums[dayNums.length - 1];
  let currentStreak = 0;
  if (lastNum === todayNum || lastNum === todayNum - 1) {
    currentStreak = 1;
    for (let i = dayNums.length - 2; i >= 0; i -= 1) {
      if (dayNums[i] === dayNums[i + 1] - 1) currentStreak += 1;
      else break;
    }
  }

  const totalQs = history.reduce((sum, h) => sum + h.totalQuestions, 0);
  const totalCorrect = history.reduce((sum, h) => sum + h.correctCount, 0);
  const totalTime = history.reduce((sum, h) => sum + h.totalTimeSeconds, 0);

  const recentSet = new Set<string>();
  const mistakeCounts: Record<string, number> = {};
  for (const h of history.slice(0, 14)) {
    h.domainsCovered.forEach((d) => recentSet.add(d));
    for (const a of h.attempts) {
      if (!a.isCorrect && a.misconceptionTag) {
        mistakeCounts[a.misconceptionTag] = (mistakeCounts[a.misconceptionTag] ?? 0) + 1;
      }
    }
  }

  const topRecurringMistakes = Object.entries(mistakeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag, count]) => ({ tag, count }));

  return {
    completedToday,
    totalDaysCompleted: uniqueDates.length,
    currentStreak,
    bestStreak,
    overallAccuracyPct: totalQs > 0 ? Math.round((totalCorrect / totalQs) * 100) : null,
    avgSecondsPerQuestion: totalQs > 0 ? Math.round(totalTime / totalQs) : null,
    domainsCoveredRecently: Array.from(recentSet),
    topRecurringMistakes,
  };
}
