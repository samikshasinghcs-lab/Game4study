import {
  MATH_MODULE_1_QUESTIONS,
  MATH_MODULE_2A_QUESTIONS,
  MATH_MODULE_2B_QUESTIONS,
  RW_MODULE_1_QUESTIONS,
  RW_MODULE_2A_QUESTIONS,
  RW_MODULE_2B_QUESTIONS,
} from '../data/diagnosticBank/index.ts';
import { formatReadableDateKey, getTodayDateKey } from './dailyChallenge.ts';
import type { ExamSessionSummary, QuestionItem } from '../types/sat.ts';

function deterministicOrder<T extends { id: string }>(items: T[], seed: string): T[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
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

export interface DailyMockPlan {
  mockDate: string;
  mockId: string;
  title: string;
  rwModule1Ids: string[];
  rwModule2AIds: string[];
  rwModule2BIds: string[];
  mathModule1Ids: string[];
  mathModule2AIds: string[];
  mathModule2BIds: string[];
  totalQuestionsPerSitting: 98;
  rwMinutes: 64;
  mathMinutes: 70;
  breakMinutes: 10;
}

/**
 * Generates a fresh date-seeded full-length adaptive Digital SAT Mock Exam blueprint.
 * - Preserves official 98-question structure (RW 2×27 / 32m, 10m break, Math 2×22 / 35m).
 * - Preserves canonical IRT calibration and module difficulty bands.
 * - Delivers a distinct date-seeded sequence every day (different mockDate/order).
 */
export function buildDailyMockPlan(dateKey: string = getTodayDateKey()): DailyMockPlan {
  const sortModule = (pool: QuestionItem[], tag: string) =>
    deterministicOrder(pool, `daily-mock-${dateKey}-${tag}`).map((q) => q.id);

  return {
    mockDate: dateKey,
    mockId: `MOCK-${dateKey}`,
    title: `Daily Full Mock · ${formatReadableDateKey(dateKey)}`,
    rwModule1Ids: sortModule(RW_MODULE_1_QUESTIONS, 'rw1'),
    rwModule2AIds: sortModule(RW_MODULE_2A_QUESTIONS, 'rw2a'),
    rwModule2BIds: sortModule(RW_MODULE_2B_QUESTIONS, 'rw2b'),
    mathModule1Ids: sortModule(MATH_MODULE_1_QUESTIONS, 'm1'),
    mathModule2AIds: sortModule(MATH_MODULE_2A_QUESTIONS, 'm2a'),
    mathModule2BIds: sortModule(MATH_MODULE_2B_QUESTIONS, 'm2b'),
    totalQuestionsPerSitting: 98,
    rwMinutes: 64,
    mathMinutes: 70,
    breakMinutes: 10,
  };
}

export function getExamAccuracyPct(ex: ExamSessionSummary): number {
  const totalCorrect =
    ex.rwModule1Correct + ex.rwModule2Correct + ex.mathModule1Correct + ex.mathModule2Correct;
  const totalQs =
    ex.rwModule1Total + ex.rwModule2Total + ex.mathModule1Total + ex.mathModule2Total;
  if (typeof ex.accuracyPct === 'number') return ex.accuracyPct;
  return totalQs > 0 ? Math.round((totalCorrect / totalQs) * 100) : 0;
}

export function getExamAvgSecondsPerQuestion(ex: ExamSessionSummary): number {
  const totalQs =
    ex.rwModule1Total + ex.rwModule2Total + ex.mathModule1Total + ex.mathModule2Total;
  if (typeof ex.avgSecondsPerQuestion === 'number') return ex.avgSecondsPerQuestion;
  return totalQs > 0 ? Math.round(ex.totalDurationSeconds / totalQs) : 0;
}

export interface MockScoreDelta {
  totalDelta: number;
  mathDelta: number;
  rwDelta: number;
  accuracyDeltaPct: number;
  avgSecDelta: number;
  domainDeltas: Record<string, number>;
}

/**
 * Computes score, accuracy, timing, and domain-level accuracy changes from a previous mock exam.
 */
export function computeMockDeltas(
  current: ExamSessionSummary,
  previous?: ExamSessionSummary | null,
): MockScoreDelta | null {
  if (!previous) return null;

  const domainDeltas: Record<string, number> = {};
  for (const [domId, cur] of Object.entries(current.domainBreakdown)) {
    const prev = previous.domainBreakdown[domId];
    if (!prev || cur.total === 0 || prev.total === 0) continue;
    const curPct = Math.round((cur.correct / cur.total) * 100);
    const prevPct = Math.round((prev.correct / prev.total) * 100);
    domainDeltas[domId] = curPct - prevPct;
  }

  return {
    totalDelta: current.totalEstimatedScore - previous.totalEstimatedScore,
    mathDelta: current.mathEstimatedScore - previous.mathEstimatedScore,
    rwDelta: current.rwEstimatedScore - previous.rwEstimatedScore,
    accuracyDeltaPct: getExamAccuracyPct(current) - getExamAccuracyPct(previous),
    avgSecDelta: getExamAvgSecondsPerQuestion(current) - getExamAvgSecondsPerQuestion(previous),
    domainDeltas,
  };
}
