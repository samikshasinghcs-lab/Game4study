import assert from 'node:assert/strict';
import test from 'node:test';
import { SHARED_SAT_QUESTION_BANK, FOUNDATIONS_PRACTICE_BANK } from '../data/sharedSatBank.ts';
import { SEED_QUESTIONS } from '../data/questions.ts';
import {
  evaluateSatAuthenticity,
  FOUNDATIONS_ONLY_QUESTION_IDS,
  isEligibleForDefaultSatFeed,
  OFFICIAL_SAT_DOMAINS,
} from './satAuthenticity.ts';

test('authenticity gate rejects quarantined foundations-only IDs and domains', () => {
  const quarantined = SEED_QUESTIONS.filter((q) => FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id));
  assert.ok(quarantined.length > 0, 'Expected quarantined seed IDs to exist');
  for (const q of quarantined) {
    const score = evaluateSatAuthenticity(q);
    assert.equal(score.passedMandatoryGates, false, `Expected ${q.id} to fail mandatory gates`);
    assert.equal(isEligibleForDefaultSatFeed(q), false, `Expected ${q.id} to be ineligible`);
  }

  const fakeFoundationsItem = {
    ...SEED_QUESTIONS[0],
    id: 'TEST-FOUND-999',
    domainId: 'foundations_math',
    skillId: 'found_fractions_core',
    contentClassification: 'foundations_learning' as const,
  };
  assert.equal(isEligibleForDefaultSatFeed(fakeFoundationsItem), false);
});

test('authenticity gate enforces mandatory answerCorrectness === 100 and alignment >= 75', () => {
  const sampleSat = SHARED_SAT_QUESTION_BANK[0];
  assert.ok(sampleSat, 'Expected at least one shared SAT question');

  const missingAnswer = { ...sampleSat, id: 'TEST-NO-ANS', correctAnswer: '' };
  assert.equal(evaluateSatAuthenticity(missingAnswer).answerCorrectness, 0);
  assert.equal(isEligibleForDefaultSatFeed(missingAnswer), false);

  const dupOptions = {
    ...sampleSat,
    id: 'TEST-DUP-OPT',
    format: 'multiple_choice' as const,
    options: {
      A: 'Same choice',
      B: 'same choice',
      C: 'Other choice',
      D: 'Final choice',
    },
    correctAnswer: 'A',
  };
  assert.equal(evaluateSatAuthenticity(dupOptions).answerCorrectness < 100, true);
  assert.equal(isEligibleForDefaultSatFeed(dupOptions), false);

  const flashcardItem = {
    ...sampleSat,
    id: 'TEST-FLASH',
    questionText: 'Define the word empirical.',
    format: 'multiple_choice' as const,
  };
  assert.equal(evaluateSatAuthenticity(flashcardItem).curriculumAlignment < 75, true);
  assert.equal(isEligibleForDefaultSatFeed(flashcardItem), false);
});

test('100% of SHARED_SAT_QUESTION_BANK passes mandatory SAT gates with zero quarantined IDs', () => {
  assert.ok(SHARED_SAT_QUESTION_BANK.length >= 100, `Expected rich shared bank, got ${SHARED_SAT_QUESTION_BANK.length}`);
  const seen = new Set<string>();
  for (const q of SHARED_SAT_QUESTION_BANK) {
    assert.equal(seen.has(q.id), false, `Duplicate ID in shared bank: ${q.id}`);
    seen.add(q.id);
    assert.equal(FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id), false, `Quarantined ID leaked: ${q.id}`);
    assert.equal(OFFICIAL_SAT_DOMAINS.has(q.domainId), true, `Non-official domain leaked: ${q.domainId} on ${q.id}`);
    assert.equal(isEligibleForDefaultSatFeed(q), true, `Failed authenticity gate: ${q.id}`);
  }
  // Foundations practice bank stays distinct from official SAT bank
  assert.ok(FOUNDATIONS_PRACTICE_BANK.length >= 0);
  for (const fq of FOUNDATIONS_PRACTICE_BANK) {
    assert.equal(seen.has(fq.id), false, `Foundations item ${fq.id} should not appear in SHARED_SAT_QUESTION_BANK`);
  }
});
