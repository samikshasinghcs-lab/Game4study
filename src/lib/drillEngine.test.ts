import assert from 'node:assert/strict';
import test from 'node:test';
import { SHARED_SAT_QUESTION_BANK } from '../data/sharedSatBank.ts';
import { createInitialStudentState } from './storage.ts';
import type { DrillAttemptRecord, DrillMistakeQueueEntry, StudentState } from '../types/sat.ts';
import {
  buildDrillSessionSummary,
  detectDrillPrerequisiteGap,
  DRILL_MODES,
  selectAdaptiveTrainingNext,
  selectMistakeHunterSet,
  selectMixedPracticeSet,
  selectPrecisionTrainingSet,
  selectTimedSprintSet,
  selectWeaknessHunterSet,
  updateMistakeQueueAfterAttempt,
} from './drillEngine.ts';

function makeState(overrides: Partial<StudentState> = {}): StudentState {
  return {
    ...createInitialStudentState(),
    ...overrides,
  };
}

function makeAttempt(overrides: Partial<DrillAttemptRecord>): DrillAttemptRecord {
  return {
    questionId: 'q_default',
    skillId: 'alg_linear_equations',
    domainId: 'math_algebra',
    subject: 'math',
    difficulty: 'medium',
    mode: 'mixed_practice',
    submittedAnswer: 'wrong',
    correctAnswer: 'A',
    isCorrect: false,
    responseTimeSeconds: 45,
    errorType: 'conceptual',
    timestamp: new Date().toISOString(),
    ...overrides,
  };
}

test('Drill studio defines exactly 9 distinct deliberate-training modes', () => {
  assert.equal(DRILL_MODES.length, 9);
  const ids = new Set(DRILL_MODES.map((m) => m.id));
  assert.deepEqual(
    ids,
    new Set([
      'weakness_hunter',
      'timed_sprint',
      'mixed_practice',
      'mixed_math',
      'mixed_rw',
      'hard_sat',
      'mistake_hunter',
      'precision_training',
      'adaptive_training',
    ]),
  );
});

test('Timed Sprint honors configurable counts and Mixed Practice balances Math & RW', () => {
  const sprint5 = selectTimedSprintSet(SHARED_SAT_QUESTION_BANK, 5, 'all');
  const sprint15 = selectTimedSprintSet(SHARED_SAT_QUESTION_BANK, 15, 'all');
  assert.equal(sprint5.questions.length, 5);
  assert.equal(sprint15.questions.length, 15);
  assert.ok(sprint5.timeLimitSeconds > 0);

  const mixed = selectMixedPracticeSet(SHARED_SAT_QUESTION_BANK, 12);
  assert.equal(mixed.length, 12);
  const mathCount = mixed.filter((q) => q.subject === 'math').length;
  const rwCount = mixed.filter((q) => q.subject === 'rw').length;
  assert.ok(mathCount >= 4 && rwCount >= 4, `Expected balanced mix, got math=${mathCount}, rw=${rwCount}`);
  const distinctDomains = new Set(mixed.map((q) => q.domainId));
  assert.ok(distinctDomains.size >= 4, `Expected >=4 domains in mixed set, got ${distinctDomains.size}`);
});

test('Weakness Hunter prioritizes missed skills and Precision locks onto one skill', () => {
  const targetSkill = SHARED_SAT_QUESTION_BANK.find((q) => q.subject === 'math')!.skillId;
  const attempts: DrillAttemptRecord[] = Array.from({ length: 4 }, (_, i) =>
    makeAttempt({
      questionId: `miss_${i}`,
      skillId: targetSkill,
      isCorrect: false,
      errorType: 'conceptual',
      timestamp: new Date(Date.now() - i * 1000).toISOString(),
    }),
  );

  const weakSet = selectWeaknessHunterSet(
    SHARED_SAT_QUESTION_BANK,
    makeState({ drillAttempts: attempts }),
    6,
  );
  assert.ok(weakSet.some((q) => q.skillId === targetSkill), 'Expected Weakness Hunter to prioritize weak skill');

  const precision = selectPrecisionTrainingSet(SHARED_SAT_QUESTION_BANK, targetSkill, 5);
  assert.ok(precision.length >= 1);
  assert.ok(precision.every((q) => q.skillId === targetSkill), 'Expected Precision to stay on chosen skill');
});

test('Mistake Hunter serves fresh questions for missed skill and resolves entry on mastery', () => {
  const missedQ = SHARED_SAT_QUESTION_BANK.find((q) => q.subject === 'math')!;
  let queue: DrillMistakeQueueEntry[] = updateMistakeQueueAfterAttempt(
    [],
    makeAttempt({
      questionId: missedQ.id,
      skillId: missedQ.skillId,
      domainId: missedQ.domainId,
      difficulty: missedQ.learnDifficulty,
      mode: 'timed_sprint',
      isCorrect: false,
      correctAnswer: missedQ.correctAnswer,
      errorType: 'conceptual',
      timestamp: '2026-12-25T00:00:00Z',
    }),
  );
  assert.equal(queue.length, 1);
  assert.equal(queue[0].correctedOnNewQuestion, false);

  const hunter = selectMistakeHunterSet(
    SHARED_SAT_QUESTION_BANK,
    makeState({ drillMistakeQueue: queue }),
    5,
  );
  assert.ok(hunter.questions.length >= 1);
  const freshSameSkill = hunter.questions.find(
    (q) => q.skillId === missedQ.skillId && q.id !== missedQ.id,
  );
  const hasOtherWithSkill = SHARED_SAT_QUESTION_BANK.some(
    (q) => q.skillId === missedQ.skillId && q.id !== missedQ.id,
  );
  if (hasOtherWithSkill) {
    assert.ok(freshSameSkill, 'Expected Mistake Hunter to prefer fresh item for the same missed skill');
  }

  queue = updateMistakeQueueAfterAttempt(
    queue,
    makeAttempt({
      questionId: freshSameSkill ? freshSameSkill.id : missedQ.id,
      skillId: missedQ.skillId,
      domainId: missedQ.domainId,
      difficulty: missedQ.learnDifficulty,
      mode: 'mistake_hunter',
      submittedAnswer: missedQ.correctAnswer,
      correctAnswer: missedQ.correctAnswer,
      isCorrect: true,
      responseTimeSeconds: 30,
      timestamp: '2026-12-25T00:05:00Z',
    }),
  );
  if (freshSameSkill) {
    assert.equal(queue[0].correctedOnNewQuestion, true);
  }
});

test('Adaptive Training never changes difficulty from a single answer', () => {
  const baseState = makeState();
  const singleCorrect = selectAdaptiveTrainingNext({
    bank: SHARED_SAT_QUESTION_BANK,
    answeredIds: [],
    sessionHistory: [makeAttempt({ isCorrect: true, responseTimeSeconds: 30 })],
    currentDifficulty: 'medium',
    state: baseState,
  });
  assert.equal(singleCorrect.nextDifficulty, 'medium', 'Single correct answer must NOT jump difficulty');

  const singleWrong = selectAdaptiveTrainingNext({
    bank: SHARED_SAT_QUESTION_BANK,
    answeredIds: [],
    sessionHistory: [makeAttempt({ isCorrect: false, responseTimeSeconds: 60 })],
    currentDifficulty: 'medium',
    state: baseState,
  });
  assert.equal(singleWrong.nextDifficulty, 'medium', 'Single wrong answer must NOT drop difficulty');

  const streakCorrect = selectAdaptiveTrainingNext({
    bank: SHARED_SAT_QUESTION_BANK,
    answeredIds: [],
    sessionHistory: [
      makeAttempt({ isCorrect: true, responseTimeSeconds: 30 }),
      makeAttempt({ isCorrect: true, responseTimeSeconds: 35 }),
      makeAttempt({ isCorrect: true, responseTimeSeconds: 28 }),
    ],
    currentDifficulty: 'medium',
    state: baseState,
  });
  assert.equal(streakCorrect.nextDifficulty, 'hard', 'Sustained accuracy should promote difficulty');
});

test('Prerequisite gap detection and session summary compute accurately', () => {
  const sampleQ = SHARED_SAT_QUESTION_BANK.find((q) => q.subject === 'math')!;
  const repeatedMisses: DrillAttemptRecord[] = [0, 1].map((i) =>
    makeAttempt({
      questionId: `q_${i}`,
      skillId: sampleQ.skillId,
      domainId: sampleQ.domainId,
      isCorrect: false,
      errorType: 'conceptual',
      responseTimeSeconds: 45,
      timestamp: `2026-12-25T00:0${i}:00Z`,
    }),
  );
  const gap = detectDrillPrerequisiteGap(repeatedMisses, sampleQ.skillId);
  assert.ok(gap !== null, 'Expected prerequisite gap after 2 conceptual misses');

  const summary = buildDrillSessionSummary(
    'timed_sprint',
    [
      ...repeatedMisses,
      makeAttempt({
        questionId: 'q_2',
        skillId: sampleQ.skillId,
        domainId: sampleQ.domainId,
        isCorrect: true,
        submittedAnswer: 'ok',
        responseTimeSeconds: 30,
        timestamp: '2026-12-25T00:03:00Z',
      }),
    ],
    240,
  );
  assert.equal(summary.totalAttempted, 3);
  assert.equal(summary.correctCount, 1);
  assert.equal(summary.accuracyPct, 33);
  assert.ok(summary.xpEarned > 0);
  assert.equal(summary.avgTimeSeconds, 40);
});
