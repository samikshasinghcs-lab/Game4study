import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS } from '../data/curriculum.ts';
import { ARCHETYPE_BY_ID } from '../data/archetypes.ts';
import {
  OFFICIAL_MATH_TOPICS_19,
  OFFICIAL_RW_TOPICS_11,
  OFFICIAL_SAT_TOPICS_30,
  getOfficialTopicsForDomain,
} from '../data/satTaxonomy.ts';
import { SHARED_SAT_QUESTION_BANK } from '../data/sharedSatBank.ts';
import { ALL_DIAGNOSTIC_QUESTIONS } from '../data/diagnosticBank/index.ts';
import { DRILL_QUESTION_BANK } from '../data/drillBank/index.ts';
import { DAILY_CHALLENGE_BANK } from '../data/dailyChallengeBank/index.ts';
import {
  auditBankDuplicates,
  validateQuestionForSystem,
} from './questionQualityGate.ts';
import {
  buildDailyChallengeRecord,
  computeDailyChallengeStats,
  getDailyChallengeSet,
} from './dailyChallenge.ts';
import {
  buildDailyMockPlan,
  computeMockDeltas,
  getExamAccuracyPct,
  getExamAvgSecondsPerQuestion,
} from './dailyMockEngine.ts';
import {
  DRILL_MODES,
  selectHardSatSet,
  selectMixedSubjectSet,
} from './drillEngine.ts';
import { OFFICIAL_SAT_DOMAINS } from './satAuthenticity.ts';
import type { ExamSessionSummary } from '../types/sat.ts';

test('Official 30-topic SAT curriculum maps cleanly to valid skills and archetypes', () => {
  assert.equal(OFFICIAL_SAT_TOPICS_30.length, 30);
  assert.equal(OFFICIAL_MATH_TOPICS_19.length, 19);
  assert.equal(OFFICIAL_RW_TOPICS_11.length, 11);

  const skillIds = new Set(SKILLS.map((s) => s.id));
  for (const topic of OFFICIAL_SAT_TOPICS_30) {
    assert.ok(OFFICIAL_SAT_DOMAINS.has(topic.domainId), `Invalid domain on ${topic.id}`);
    assert.ok(skillIds.has(topic.parentSkillId), `Missing parentSkillId on ${topic.id}`);
    assert.ok(topic.subskills.length >= 3, `Topic ${topic.id} should have >=3 subskills`);
    assert.ok(topic.archetypeIds.length >= 1, `Topic ${topic.id} should map archetypeIds`);
    for (const archId of topic.archetypeIds) {
      assert.ok(Boolean(ARCHETYPE_BY_ID[archId]), `Unknown archetype ${archId} on ${topic.id}`);
    }
  }
  assert.equal(getOfficialTopicsForDomain('math_algebra').length, 5);
  assert.equal(getOfficialTopicsForDomain('math_data').length, 7);
  assert.equal(getOfficialTopicsForDomain('rw_info_ideas').length, 4);
  assert.equal(getOfficialTopicsForDomain('rw_conventions').length, 2);
});

test('Diagnostic/Mock bank passes canonical authenticity and mock quality gate', () => {
  assert.ok(ALL_DIAGNOSTIC_QUESTIONS.length >= 147);
  for (const q of ALL_DIAGNOSTIC_QUESTIONS) {
    const res = validateQuestionForSystem(q, 'mock');
    assert.equal(res.passed, true, `Mock gate failed on ${q.id}: ${res.reasons.join('; ')}`);
  }
});

test('Dedicated Drill Bank covers 8 domains x 4 difficulties with zero overlap vs Learn/Diagnostic', () => {
  assert.equal(DRILL_QUESTION_BANK.length, 64);

  const counts = new Map<string, number>();
  const keyDist: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const q of DRILL_QUESTION_BANK) {
    const res = validateQuestionForSystem(q, 'drill');
    assert.equal(res.passed, true, `Drill gate failed on ${q.id}: ${res.reasons.join('; ')}`);
    const k = `${q.domainId}:${q.learnDifficulty}`;
    counts.set(k, (counts.get(k) ?? 0) + 1);
    if (q.format === 'multiple_choice') keyDist[q.correctAnswer] = (keyDist[q.correctAnswer] ?? 0) + 1;
  }

  for (const dom of OFFICIAL_SAT_DOMAINS) {
    for (const diff of ['easy', 'medium', 'hard', 'very_hard']) {
      assert.ok((counts.get(`${dom}:${diff}`) ?? 0) >= 2, `Expected >=2 items for ${dom}:${diff}`);
    }
  }

  const maxKey = Math.max(...Object.values(keyDist));
  const minKey = Math.min(...Object.values(keyDist));
  assert.ok(maxKey - minKey <= 2, `Unbalanced Drill MCQ keys: ${JSON.stringify(keyDist)}`);

  const internalAudit = auditBankDuplicates(DRILL_QUESTION_BANK);
  assert.deepEqual(internalAudit.exactDuplicates, []);
  assert.deepEqual(internalAudit.templateClones, []);
  assert.deepEqual(internalAudit.idCollisions, []);

  const vsLearn = auditBankDuplicates(DRILL_QUESTION_BANK, SHARED_SAT_QUESTION_BANK);
  assert.deepEqual(vsLearn.exactDuplicates, []);
  assert.deepEqual(vsLearn.templateClones, []);
  assert.deepEqual(vsLearn.idCollisions, []);

  const vsDiag = auditBankDuplicates(DRILL_QUESTION_BANK, ALL_DIAGNOSTIC_QUESTIONS);
  assert.deepEqual(vsDiag.exactDuplicates, []);
  assert.deepEqual(vsDiag.templateClones, []);
  assert.deepEqual(vsDiag.idCollisions, []);
});

test('Daily Challenge Bank is strictly Hard/Very Hard with zero overlap vs Learn/Drill/Diagnostic', () => {
  assert.equal(DAILY_CHALLENGE_BANK.length, 32);

  for (const q of DAILY_CHALLENGE_BANK) {
    const res = validateQuestionForSystem(q, 'daily_challenge');
    assert.equal(res.passed, true, `Daily Challenge gate failed on ${q.id}: ${res.reasons.join('; ')}`);
    assert.ok(q.learnDifficulty === 'hard' || q.learnDifficulty === 'very_hard');
  }

  const internal = auditBankDuplicates(DAILY_CHALLENGE_BANK);
  assert.deepEqual(internal.exactDuplicates, []);
  assert.deepEqual(internal.templateClones, []);
  assert.deepEqual(internal.idCollisions, []);

  assert.deepEqual(auditBankDuplicates(DAILY_CHALLENGE_BANK, SHARED_SAT_QUESTION_BANK).idCollisions, []);
  assert.deepEqual(auditBankDuplicates(DAILY_CHALLENGE_BANK, DRILL_QUESTION_BANK).idCollisions, []);
  assert.deepEqual(auditBankDuplicates(DAILY_CHALLENGE_BANK, ALL_DIAGNOSTIC_QUESTIONS).idCollisions, []);
});

test('Daily Challenge rotation yields 6 interleaved Qs (3 Math + 3 RW, >=1 SPR) covering all 8 domains over 2 days', () => {
  const day1 = getDailyChallengeSet('2026-12-26');
  const day2 = getDailyChallengeSet('2026-12-27');

  assert.equal(day1.questions.length, 6);
  assert.equal(day1.questions.filter((q) => q.subject === 'math').length, 3);
  assert.equal(day1.questions.filter((q) => q.subject === 'rw').length, 3);
  assert.equal(day1.hasSpr, true);
  assert.ok(day1.questions.every((q) => q.learnDifficulty === 'hard' || q.learnDifficulty === 'very_hard'));

  const unionDomains = new Set([...day1.domainsCovered, ...day2.domainsCovered]);
  assert.equal(unionDomains.size, 8);
});

test('Daily Challenge stats compute streaks, accuracy, pace, and recurring mistakes', () => {
  const dayA = buildDailyChallengeRecord('2026-12-24', [
    {
      questionId: 'DCH-ALG-H1',
      domainId: 'math_algebra',
      skillId: 'alg_systems',
      subject: 'math',
      difficulty: 'hard',
      format: 'multiple_choice',
      isCorrect: true,
      submittedAnswer: 'A',
      correctAnswer: 'A',
      responseTimeSeconds: 90,
      misconceptionTag: null,
    },
    {
      questionId: 'DCH-RW-H1',
      domainId: 'rw_info_ideas',
      skillId: 'rw_inferences',
      subject: 'rw',
      difficulty: 'very_hard',
      format: 'multiple_choice',
      isCorrect: false,
      submittedAnswer: 'B',
      correctAnswer: 'C',
      responseTimeSeconds: 120,
      misconceptionTag: 'scope_overreach',
    },
  ]);

  const dayB = buildDailyChallengeRecord('2026-12-25', [
    {
      questionId: 'DCH-ADV-H1',
      domainId: 'math_advanced',
      skillId: 'adv_quadratics',
      subject: 'math',
      difficulty: 'very_hard',
      format: 'student_produced_response',
      isCorrect: true,
      submittedAnswer: '6',
      correctAnswer: '6',
      responseTimeSeconds: 100,
      misconceptionTag: null,
    },
    {
      questionId: 'DCH-RW-H2',
      domainId: 'rw_conventions',
      skillId: 'rw_boundaries',
      subject: 'rw',
      difficulty: 'hard',
      format: 'multiple_choice',
      isCorrect: false,
      submittedAnswer: 'D',
      correctAnswer: 'A',
      responseTimeSeconds: 80,
      misconceptionTag: 'scope_overreach',
    },
  ]);

  const stats = computeDailyChallengeStats([dayB, dayA], '2026-12-25');
  assert.equal(stats.completedToday, true);
  assert.equal(stats.totalDaysCompleted, 2);
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.bestStreak, 2);
  assert.equal(stats.overallAccuracyPct, 50);
  assert.equal(stats.avgSecondsPerQuestion, 98);
  assert.equal(stats.topRecurringMistakes[0].tag, 'scope_overreach');
  assert.equal(stats.topRecurringMistakes[0].count, 2);
});

test('Daily Mock Engine produces 98-question date-varied blueprints and accurate deltas', () => {
  const m1 = buildDailyMockPlan('2026-12-26');
  const m2 = buildDailyMockPlan('2026-12-27');

  assert.equal(m1.rwModule1Ids.length, 27);
  assert.equal(m1.mathModule1Ids.length, 22);
  assert.equal(m1.totalQuestionsPerSitting, 98);
  assert.notEqual(m1.mockId, m2.mockId);
  assert.notDeepEqual(m1.rwModule1Ids, m2.rwModule1Ids);
  assert.notDeepEqual(m1.mathModule1Ids, m2.mathModule1Ids);

  const prev: ExamSessionSummary = {
    id: 'e1',
    title: 'Daily Full Mock · Dec 25',
    completedAt: '2026-12-25T10:00:00Z',
    rwModule1Correct: 18,
    rwModule1Total: 27,
    rwModule2Route: 'lower',
    rwModule2Correct: 17,
    rwModule2Total: 27,
    mathModule1Correct: 15,
    mathModule1Total: 22,
    mathModule2Route: 'lower',
    mathModule2Correct: 14,
    mathModule2Total: 22,
    rwEstimatedScore: 560,
    mathEstimatedScore: 540,
    totalEstimatedScore: 1100,
    totalDurationSeconds: 7840,
    domainBreakdown: {
      math_algebra: { correct: 6, total: 10 },
    },
    disclaimer: 'Practice estimate only.',
  };

  const curr: ExamSessionSummary = {
    ...prev,
    id: 'e2',
    title: 'Daily Full Mock · Dec 26',
    completedAt: '2026-12-26T10:00:00Z',
    rwModule1Correct: 21,
    mathModule1Correct: 18,
    rwEstimatedScore: 610,
    mathEstimatedScore: 600,
    totalEstimatedScore: 1210,
    totalDurationSeconds: 6860,
    domainBreakdown: {
      math_algebra: { correct: 8, total: 10 },
    },
  };

  assert.equal(getExamAccuracyPct(curr), Math.round((70 / 98) * 100));
  assert.equal(getExamAvgSecondsPerQuestion(curr), 70);
  const delta = computeMockDeltas(curr, prev);
  assert.ok(delta);
  assert.equal(delta.totalDelta, 110);
  assert.equal(delta.rwDelta, 50);
  assert.equal(delta.mathDelta, 60);
  assert.equal(delta.domainDeltas.math_algebra, 20);
  assert.equal(delta.avgSecDelta, -10);
});

test('Drill includes 9 modes and Mixed Math / Mixed RW / Hard SAT selectors obey strict filters', () => {
  assert.equal(DRILL_MODES.length, 9);

  const mixedMath = selectMixedSubjectSet(DRILL_QUESTION_BANK, 'math', 8, 'test-mm');
  assert.equal(mixedMath.length, 8);
  assert.ok(mixedMath.every((q) => q.subject === 'math'));
  assert.equal(new Set(mixedMath.map((q) => q.domainId)).size, 4);

  const mixedRw = selectMixedSubjectSet(DRILL_QUESTION_BANK, 'rw', 8, 'test-mrw');
  assert.equal(mixedRw.length, 8);
  assert.ok(mixedRw.every((q) => q.subject === 'rw'));
  assert.equal(new Set(mixedRw.map((q) => q.domainId)).size, 4);

  const hardAll = selectHardSatSet(DRILL_QUESTION_BANK, 10, 'all', 'test-hard');
  assert.equal(hardAll.length, 10);
  assert.ok(hardAll.every((q) => q.learnDifficulty === 'hard' || q.learnDifficulty === 'very_hard'));
});
