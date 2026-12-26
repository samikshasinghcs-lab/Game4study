import assert from 'node:assert/strict';
import test from 'node:test';
import { SHARED_SAT_QUESTION_BANK, FOUNDATIONS_PRACTICE_BANK } from '../data/sharedSatBank.ts';
import {
  RESOURCE_SOURCES,
  LEGACY_EXCLUSION_RULES,
  DISTRACTOR_PATTERN_LIBRARY,
  FOUNDATIONS_VOCAB_REFERENCE,
} from '../data/resourceBlueprint.ts';
import {
  assessRepresentativeQualitySet,
  buildRepresentativeQualityTestSet,
  runAdversarialValidationChecks,
  runFullBankQualityAudit,
} from './qualityTest.ts';
import { detectLegacyPaperSatArtifacts, evaluateSatAuthenticity } from './satAuthenticity.ts';

test('representative quality test set spans all 8 domains, 4 difficulties, both subjects, and diverse archetypes', () => {
  const sample = buildRepresentativeQualityTestSet(SHARED_SAT_QUESTION_BANK);
  assert.equal(sample.length, 32, 'Expected 8 domains x 4 difficulties = 32 representative items');

  const report = assessRepresentativeQualitySet(sample);
  assert.equal(report.approved, true, `Expected approval, got blockers: ${report.blockers.join('; ')}`);
  assert.equal(report.verdict, 'APPROVED');
  assert.equal(report.legacyArtifactCount, 0);
  assert.equal(report.archetypeLinkagePct, 100);
  assert.equal(report.subjectCounts.math, 16);
  assert.equal(report.subjectCounts.rw, 16);
  assert.ok(report.formatCounts.student_produced_response >= 1, 'Expected SPR representation');
  assert.ok(report.distinctArchetypesUsed >= 20, `Expected >= 20 distinct archetypes, got ${report.distinctArchetypesUsed}`);
});

test('quality gate rejects bank even when count is met if legacy or invalid items are present', () => {
  const sample = buildRepresentativeQualityTestSet(SHARED_SAT_QUESTION_BANK);
  const poisoned = [...sample];
  // Replace one RW item with a legacy "NO CHANGE" + line reference item while keeping count = 32
  const rwIdx = poisoned.findIndex((q) => q.subject === 'rw');
  poisoned[rwIdx] = {
    ...poisoned[rwIdx],
    id: 'POISON-LEGACY-RW',
    questionText: 'As used in line 22, which choice best completes the sentence?',
    options: { A: 'NO CHANGE', B: 'one', C: 'two', D: 'three' },
    correctAnswer: 'B',
  };

  const report = assessRepresentativeQualitySet(poisoned);
  assert.equal(report.sampleSize, 32, 'Item count still meets 32');
  assert.equal(report.approved, false, 'Must NOT approve solely because count reached 32');
  assert.equal(report.verdict, 'REJECTED');
  assert.ok(report.legacyArtifactCount > 0, 'Expected legacy artifact count > 0');
  assert.ok(report.blockers.length > 0, 'Expected explicit rejection blockers');
});

test('quality gate rejects low archetype diversity even if all items individually pass', () => {
  const baseMath = SHARED_SAT_QUESTION_BANK.find((q) => q.domainId === 'math_algebra')!;
  const cloned = Array.from({ length: 8 }, (_, idx) => ({
    ...baseMath,
    id: `CLONE-${idx}`,
  }));
  const report = assessRepresentativeQualitySet(cloned);
  assert.equal(report.approved, false);
  assert.ok(report.blockers.some((b) => b.includes('8 official Digital SAT domains')));
  assert.ok(report.blockers.some((b) => b.includes('Archetype diversity')));
});

test('adversarial negative suite rejects 100% of legacy paper-SAT and malformed items', () => {
  const cases = runAdversarialValidationChecks(SHARED_SAT_QUESTION_BANK);
  assert.ok(cases.length >= 5);
  for (const c of cases) {
    assert.equal(c.actuallyRejected, true, `Expected adversarial case "${c.label}" to be rejected`);
    assert.ok(c.reasons.length > 0, `Expected explicit failure reasons for "${c.label}"`);
  }

  // Verify detectLegacyPaperSatArtifacts directly on complex numbers & paired evidence
  const mathSeed = SHARED_SAT_QUESTION_BANK.find((q) => q.subject === 'math')!;
  const rwSeed = SHARED_SAT_QUESTION_BANK.find((q) => q.subject === 'rw')!;
  assert.ok(
    detectLegacyPaperSatArtifacts({ ...mathSeed, questionText: 'If i = √−1, evaluate (2 + 3i)(1 − i).' }).length > 0,
  );
  assert.ok(
    detectLegacyPaperSatArtifacts({
      ...rwSeed,
      questionText: 'Which choice provides the best evidence for the answer to the previous question?',
    }).length > 0,
  );
  assert.equal(
    evaluateSatAuthenticity({
      ...mathSeed,
      id: 'BAD-ARCH',
      archetypeId: 'not_in_library',
    }).passedMandatoryGates,
    false,
  );
});

test('full bank audit preserves Foundations quarantine and confirms resource blueprint integrity', () => {
  const audit = runFullBankQualityAudit();
  assert.equal(audit.representativeReport.approved, true);
  assert.equal(audit.fullBankSummary.allVerifiedPassGates, true);
  assert.equal(audit.fullBankSummary.legacyArtifactsInVerifiedBank, 0);
  assert.equal(audit.fullBankSummary.officialArchetypesUsed, audit.fullBankSummary.totalOfficialArchetypes);
  assert.ok(FOUNDATIONS_PRACTICE_BANK.length >= 3);
  assert.equal(audit.adversarialChecks.allRejectedAsExpected, true);

  assert.ok(RESOURCE_SOURCES.some((s) => s.id === 'SRC-BARRONS-2023'));
  assert.ok(LEGACY_EXCLUSION_RULES.length >= 6);
  assert.ok(DISTRACTOR_PATTERN_LIBRARY.length >= 8);
  assert.ok(FOUNDATIONS_VOCAB_REFERENCE.length >= 12);
});
