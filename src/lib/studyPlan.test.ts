import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeDiagnosticResults,
  assessFeasibility,
  buildDailySchedule,
  clampTargetScore,
  generatePersonalizedStudyPlan,
  splitTargetScore,
} from './studyPlan';
import { SEED_QUESTIONS } from '../data/questions';

test('target score supports any integer between 400 and 1600 and splits cleanly', () => {
  assert.equal(clampTargetScore(200), 400);
  assert.equal(clampTargetScore(1750), 1600);
  assert.equal(clampTargetScore(1485), 1485);

  const s1 = splitTargetScore(1600, 500, 550);
  assert.equal(s1.targetMath, 800);
  assert.equal(s1.targetRw, 800);

  const s2 = splitTargetScore(1420, 480, 600);
  assert.equal(s2.targetMath + s2.targetRw, 1420);
  assert.ok(s2.targetMath >= 200 && s2.targetMath <= 800);
  assert.ok(s2.targetRw >= 200 && s2.targetRw <= 800);
});

test('diagnostic analyzer computes estimates, confidence level, guessing detection, and Bluebook note', () => {
  const sampleQs = SEED_QUESTIONS.slice(0, 10);
  const responses = sampleQs.map((q, idx) => ({
    questionId: q.id,
    isCorrect: idx % 2 === 0,
    responseTimeSeconds: idx === 1 ? 4 : 55,
    misconceptionTag: idx % 2 === 0 ? null : q.misconceptionTags[0] ?? 'careless',
  }));
  const snap = analyzeDiagnosticResults({ responses, questions: sampleQs });
  assert.ok(snap.estimatedTotalScore >= 400 && snap.estimatedTotalScore <= 1600);
  assert.equal(snap.confidenceLevel, 'medium');
  assert.equal(snap.rapidGuessCount, 1);
  assert.ok(snap.honestNote.toLowerCase().includes('estimated'));
  assert.ok(snap.bluebookNote.toLowerCase().includes('bluebook'));
  assert.ok(snap.domainSummaries.length > 0);
});

test('feasibility honesty warns respectfully on extreme short timeline jumps', () => {
  const extreme = assessFeasibility({
    currentScore: 1050,
    targetScore: 1600,
    timelineWeeks: 4,
    dailyMinutes: 60,
  });
  assert.equal(extreme.level, 'extreme');
  assert.ok(extreme.explanation.toLowerCase().includes('cannot be guaranteed'));

  const calm = assessFeasibility({
    currentScore: 1200,
    targetScore: 1350,
    timelineWeeks: 20,
    dailyMinutes: 90,
  });
  assert.equal(calm.level, 'realistic');
});

test('daily schedule matches requested daily minutes exactly', () => {
  for (const mins of [30, 60, 120, 180, 240]) {
    const blocks = buildDailySchedule(mins);
    const total = blocks.reduce((acc, b) => acc + b.minutes, 0);
    assert.equal(total, mins, `Expected daily schedule blocks to sum to ${mins}`);
    assert.ok(blocks.length >= 3);
  }
});

test('personalized study plan scales to any timeline and preserves immutable baseline on recalculation', () => {
  const plan1 = generatePersonalizedStudyPlan({
    baselineMath: 500,
    baselineRw: 540,
    targetScore: 1400,
    timelineWeeks: 12,
    dailyMinutes: 60,
    weakestDomains: ['math_algebra', 'rw_conventions'],
    prioritySkills: ['alg_linear_equations', 'rw_boundaries'],
  });
  assert.equal(plan1.weeklyPlan.length, 12);
  assert.equal(plan1.monthlyMilestones.length, 3);
  assert.equal(plan1.baselineTotal, 1040);
  assert.equal(plan1.weeklyPlan[0].focusDomains[0], 'math_algebra');
  // Prerequisite should appear before dependent skill
  const fracIdx = plan1.skillProgression.findIndex((s) => s.skillId === 'found_fractions_core');
  const algIdx = plan1.skillProgression.findIndex((s) => s.skillId === 'alg_linear_equations');
  assert.ok(fracIdx >= 0 && algIdx > fracIdx);

  const plan2 = generatePersonalizedStudyPlan({
    baselineMath: 500,
    baselineRw: 540,
    targetScore: 1520,
    timelineWeeks: 24,
    dailyMinutes: 120,
    weakestDomains: ['math_advanced'],
    prioritySkills: ['adv_quadratics'],
    reason: 'Updated target and timeline',
  });
  assert.equal(plan2.baselineTotal, 1040);
  assert.equal(plan2.weeklyPlan.length, 24);
  assert.equal(plan2.targetScore, 1520);
});
