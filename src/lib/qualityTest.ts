import { ARCHETYPES, ARCHETYPE_BY_ID } from '../data/archetypes.ts';
import { DOMAINS } from '../data/curriculum.ts';
import { FOUNDATIONS_PRACTICE_BANK, SHARED_SAT_QUESTION_BANK } from '../data/sharedSatBank.ts';
import {
  FOUNDATIONS_ONLY_QUESTION_IDS,
  OFFICIAL_SAT_DOMAINS,
  evaluateSatAuthenticity,
} from './satAuthenticity.ts';
import type { LearnDifficulty, LearnQuestion, QuestionFormat } from '../types/sat.ts';

export const REPRESENTATIVE_DOMAINS = Array.from(OFFICIAL_SAT_DOMAINS);
export const REPRESENTATIVE_DIFFICULTIES: LearnDifficulty[] = [
  'easy',
  'medium',
  'hard',
  'very_hard',
];

export interface QualityGateCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface QualityDomainMatrixRow {
  domainId: string;
  domainName: string;
  subject: 'math' | 'rw';
  counts: Record<LearnDifficulty, number>;
  avgScore: number;
  failedCount: number;
}

export interface QualitySampledItemSummary {
  id: string;
  domainId: string;
  subject: 'math' | 'rw';
  learnDifficulty: LearnDifficulty;
  archetypeId: string;
  format: QuestionFormat;
  overallScore: number;
  passed: boolean;
  gateFailures: string[];
}

export interface QualityTestReport {
  approved: boolean;
  verdict: 'APPROVED' | 'REJECTED';
  sampleSize: number;
  passedCount: number;
  failedCount: number;
  meanOverallScore: number;
  minOverallScore: number;
  legacyArtifactCount: number;
  archetypeLinkagePct: number;
  distinctArchetypesUsed: number;
  totalOfficialArchetypes: number;
  subjectCounts: { math: number; rw: number };
  formatCounts: { multiple_choice: number; student_produced_response: number };
  mcqKeyDistribution: Record<string, number>;
  blockers: string[];
  checks: QualityGateCheck[];
  domainMatrix: QualityDomainMatrixRow[];
  failedItems: QualitySampledItemSummary[];
  sampledItems: QualitySampledItemSummary[];
}

export interface AdversarialCheckCase {
  id: string;
  label: string;
  expectedRejected: boolean;
  actuallyRejected: boolean;
  reasons: string[];
}

export interface FullQualityAuditPayload {
  generatedAt: string;
  representativeReport: QualityTestReport;
  fullBankSummary: {
    verifiedSatCount: number;
    quarantinedFoundationsCount: number;
    quarantinedIds: string[];
    totalArchetypes: number;
    officialArchetypesUsed: number;
    totalOfficialArchetypes: number;
    legacyArtifactsInVerifiedBank: number;
    allVerifiedPassGates: boolean;
  };
  adversarialChecks: {
    totalCases: number;
    caughtCount: number;
    allRejectedAsExpected: boolean;
    cases: AdversarialCheckCase[];
  };
}

/**
 * Deterministically selects a representative Digital SAT quality test set spanning:
 * - All 8 official Digital SAT domains
 * - All 4 difficulty levels (easy, medium, hard, very_hard)
 * - Both Math and Reading & Writing
 * - Maximized diversity of registered canonical archetypes + both MCQ & SPR formats
 */
export function buildRepresentativeQualityTestSet(
  bank: LearnQuestion[] = SHARED_SAT_QUESTION_BANK,
): LearnQuestion[] {
  const selected: LearnQuestion[] = [];
  const usedIds = new Set<string>();
  const usedArchetypes = new Set<string>();
  let sprSelected = 0;

  for (const domainId of REPRESENTATIVE_DOMAINS) {
    for (const diff of REPRESENTATIVE_DIFFICULTIES) {
      const candidates = bank.filter(
        (q) =>
          !usedIds.has(q.id) &&
          q.domainId === domainId &&
          q.learnDifficulty === diff,
      );
      if (candidates.length === 0) continue;

      // Rank candidates to maximize distinct archetypes, visual variety, and SPR inclusion
      const ranked = [...candidates].sort((a, b) => {
        const aNewArch = usedArchetypes.has(a.archetypeId) ? 0 : 1;
        const bNewArch = usedArchetypes.has(b.archetypeId) ? 0 : 1;
        if (aNewArch !== bNewArch) return bNewArch - aNewArch;

        const aPreferSpr =
          a.subject === 'math' && sprSelected < 4 && a.format === 'student_produced_response' ? 1 : 0;
        const bPreferSpr =
          b.subject === 'math' && sprSelected < 4 && b.format === 'student_produced_response' ? 1 : 0;
        if (aPreferSpr !== bPreferSpr) return bPreferSpr - aPreferSpr;

        const aVis = a.visualSpec ? 1 : 0;
        const bVis = b.visualSpec ? 1 : 0;
        if (aVis !== bVis) return bVis - aVis;

        return a.id.localeCompare(b.id);
      });

      const pick = ranked[0];
      selected.push(pick);
      usedIds.add(pick.id);
      usedArchetypes.add(pick.archetypeId);
      if (pick.format === 'student_produced_response') sprSelected += 1;
    }
  }

  return selected;
}

/**
 * Evaluates a candidate question test set against Digital SAT quality gates.
 * Crucially, approval is NEVER granted merely because item count meets a target.
 */
export function assessRepresentativeQualitySet(
  items: LearnQuestion[],
  options?: {
    minMeanScore?: number;
    minItemScore?: number;
    minDistinctArchetypes?: number;
  },
): QualityTestReport {
  const minMeanScore = options?.minMeanScore ?? 85;
  const minItemScore = options?.minItemScore ?? 78;
  const minDistinctArchetypes = options?.minDistinctArchetypes ?? 20;

  const totalOfficialArchetypes = ARCHETYPES.filter((a) =>
    OFFICIAL_SAT_DOMAINS.has(a.domainId),
  ).length;

  const sampledItems: QualitySampledItemSummary[] = [];
  const failedItems: QualitySampledItemSummary[] = [];
  const distinctArchetypes = new Set<string>();
  const domainsCovered = new Set<string>();
  const difficultiesCovered = new Set<LearnDifficulty>();
  const subjectCounts = { math: 0, rw: 0 };
  const formatCounts = { multiple_choice: 0, student_produced_response: 0 };
  const mcqKeyDistribution: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };

  let scoreSum = 0;
  let minOverallScore = items.length > 0 ? 100 : 0;
  let legacyArtifactCount = 0;
  let archetypeLinkedCount = 0;
  let quarantinedLeakCount = 0;

  const matrixMap = new Map<
    string,
    {
      counts: Record<LearnDifficulty, number>;
      scoreSum: number;
      itemCount: number;
      failedCount: number;
    }
  >();

  for (const domainId of REPRESENTATIVE_DOMAINS) {
    matrixMap.set(domainId, {
      counts: { easy: 0, medium: 0, hard: 0, very_hard: 0 },
      scoreSum: 0,
      itemCount: 0,
      failedCount: 0,
    });
  }

  for (const q of items) {
    const evalScore = evaluateSatAuthenticity(q);
    const passed =
      evalScore.passedMandatoryGates &&
      evalScore.overallScore >= minItemScore &&
      !FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id);

    const summary: QualitySampledItemSummary = {
      id: q.id,
      domainId: q.domainId,
      subject: q.subject,
      learnDifficulty: q.learnDifficulty,
      archetypeId: q.archetypeId,
      format: q.format,
      overallScore: evalScore.overallScore,
      passed,
      gateFailures: evalScore.gateFailures,
    };

    sampledItems.push(summary);
    if (!passed) failedItems.push(summary);

    scoreSum += evalScore.overallScore;
    minOverallScore = Math.min(minOverallScore, evalScore.overallScore);
    legacyArtifactCount += evalScore.legacyArtifactsDetected?.length ?? 0;

    if (evalScore.archetypeLinked && ARCHETYPE_BY_ID[q.archetypeId]) {
      archetypeLinkedCount += 1;
      distinctArchetypes.add(q.archetypeId);
    }

    if (FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id) || q.contentClassification === 'foundations_learning') {
      quarantinedLeakCount += 1;
    }

    if (OFFICIAL_SAT_DOMAINS.has(q.domainId)) {
      domainsCovered.add(q.domainId);
    }
    difficultiesCovered.add(q.learnDifficulty);

    if (q.subject === 'math') subjectCounts.math += 1;
    else if (q.subject === 'rw') subjectCounts.rw += 1;

    if (q.format === 'multiple_choice') {
      formatCounts.multiple_choice += 1;
      if (q.correctAnswer in mcqKeyDistribution) {
        mcqKeyDistribution[q.correctAnswer] += 1;
      }
    } else {
      formatCounts.student_produced_response += 1;
    }

    const row = matrixMap.get(q.domainId);
    if (row) {
      row.counts[q.learnDifficulty] += 1;
      row.scoreSum += evalScore.overallScore;
      row.itemCount += 1;
      if (!passed) row.failedCount += 1;
    }
  }

  const sampleSize = items.length;
  const passedCount = sampledItems.filter((i) => i.passed).length;
  const failedCount = sampleSize - passedCount;
  const meanOverallScore = sampleSize > 0 ? Math.round((scoreSum / sampleSize) * 10) / 10 : 0;
  const archetypeLinkagePct =
    sampleSize > 0 ? Math.round((archetypeLinkedCount / sampleSize) * 100) : 0;

  const mcqTotal = Object.values(mcqKeyDistribution).reduce((acc, v) => acc + v, 0);
  const maxKeyShare =
    mcqTotal > 0 ? Math.max(...Object.values(mcqKeyDistribution)) / mcqTotal : 0;

  const checks: QualityGateCheck[] = [
    {
      id: 'all_mandatory_gates',
      label: 'All sampled items pass mandatory authenticity & correctness gates',
      passed: sampleSize > 0 && failedCount === 0,
      detail: `${passedCount} / ${sampleSize} items passed all mandatory gates (min score ${minOverallScore}).`,
    },
    {
      id: 'zero_legacy_artifacts',
      label: 'Zero legacy paper-SAT artifacts detected',
      passed: legacyArtifactCount === 0,
      detail:
        legacyArtifactCount === 0
          ? 'No imaginary numbers, "NO CHANGE", line refs, paired evidence, or >185w passages found.'
          : `Detected ${legacyArtifactCount} legacy paper-SAT artifact violation(s).`,
    },
    {
      id: 'zero_foundations_leak',
      label: 'Zero Foundations-only items leaked into SAT sample',
      passed: quarantinedLeakCount === 0,
      detail:
        quarantinedLeakCount === 0
          ? 'All prerequisite drills remain quarantined in Foundations Lab.'
          : `${quarantinedLeakCount} Foundations-only item(s) leaked into SAT sample.`,
    },
    {
      id: 'canonical_archetype_linkage',
      label: '100% canonical archetype linkage',
      passed: sampleSize > 0 && archetypeLinkagePct === 100,
      detail: `${archetypeLinkedCount} / ${sampleSize} items link to verified domain-matched ARCH-* archetypes.`,
    },
    {
      id: 'all_8_domains',
      label: 'All 8 official Digital SAT domains covered',
      passed: domainsCovered.size === 8,
      detail: `${domainsCovered.size} / 8 domains represented.`,
    },
    {
      id: 'all_4_difficulties',
      label: 'All 4 difficulty tiers covered',
      passed: difficultiesCovered.size === 4,
      detail: `${difficultiesCovered.size} / 4 difficulty levels represented (easy, medium, hard, very_hard).`,
    },
    {
      id: 'both_subjects_and_formats',
      label: 'Both Math & RW plus MCQ & SPR formats represented',
      passed:
        subjectCounts.math > 0 &&
        subjectCounts.rw > 0 &&
        formatCounts.multiple_choice > 0 &&
        formatCounts.student_produced_response > 0,
      detail: `Math: ${subjectCounts.math}, RW: ${subjectCounts.rw} · MCQ: ${formatCounts.multiple_choice}, SPR: ${formatCounts.student_produced_response}.`,
    },
    {
      id: 'archetype_diversity',
      label: `Archetype diversity (>= ${minDistinctArchetypes} distinct archetypes)`,
      passed: distinctArchetypes.size >= minDistinctArchetypes,
      detail: `${distinctArchetypes.size} distinct official archetypes represented (out of ${totalOfficialArchetypes} available).`,
    },
    {
      id: 'authenticity_score_bar',
      label: `Authenticity score bar (mean >= ${minMeanScore}, min >= ${minItemScore})`,
      passed:
        sampleSize > 0 && meanOverallScore >= minMeanScore && minOverallScore >= minItemScore,
      detail: `Mean score: ${meanOverallScore} · Minimum item score: ${minOverallScore}.`,
    },
    {
      id: 'answer_key_balance',
      label: 'MCQ answer keys balanced (no option > 45%)',
      passed: mcqTotal === 0 || maxKeyShare <= 0.45,
      detail: `A:${mcqKeyDistribution.A} B:${mcqKeyDistribution.B} C:${mcqKeyDistribution.C} D:${mcqKeyDistribution.D}.`,
    },
  ];

  const blockers = checks.filter((c) => !c.passed).map((c) => `${c.label}: ${c.detail}`);
  const approved = blockers.length === 0;

  const domainMatrix: QualityDomainMatrixRow[] = REPRESENTATIVE_DOMAINS.map((domainId) => {
    const def = DOMAINS.find((d) => d.id === domainId);
    const data = matrixMap.get(domainId)!;
    return {
      domainId,
      domainName: def?.name ?? domainId,
      subject: def?.subject === 'rw' ? 'rw' : 'math',
      counts: data.counts,
      avgScore: data.itemCount > 0 ? Math.round((data.scoreSum / data.itemCount) * 10) / 10 : 0,
      failedCount: data.failedCount,
    };
  });

  return {
    approved,
    verdict: approved ? 'APPROVED' : 'REJECTED',
    sampleSize,
    passedCount,
    failedCount,
    meanOverallScore,
    minOverallScore,
    legacyArtifactCount,
    archetypeLinkagePct,
    distinctArchetypesUsed: distinctArchetypes.size,
    totalOfficialArchetypes,
    subjectCounts,
    formatCounts,
    mcqKeyDistribution,
    blockers,
    checks,
    domainMatrix,
    failedItems,
    sampledItems,
  };
}

/**
 * Runs adversarial negative cases through the validator to prove it rejects
 * legacy paper-SAT items, broken archetypes, duplicate choices, and elementary drills
 * instead of rubber-stamping them.
 */
export function runAdversarialValidationChecks(
  bank: LearnQuestion[] = SHARED_SAT_QUESTION_BANK,
): AdversarialCheckCase[] {
  const mathSeed = bank.find((q) => q.subject === 'math') ?? bank[0];
  const rwSeed = bank.find((q) => q.subject === 'rw') ?? bank[0];

  const cases: Array<{ id: string; label: string; candidate: LearnQuestion }> = [
    {
      id: 'ADV-LEGACY-COMPLEX',
      label: 'Legacy paper-SAT imaginary number item (i = √−1)',
      candidate: {
        ...mathSeed,
        id: 'ADV-TEST-COMPLEX',
        questionText: 'For i = √−1, what is the sum (3 + 2i) + (4 − 5i)?',
      },
    },
    {
      id: 'ADV-LEGACY-NOCHANGE',
      label: 'Legacy paper Writing "NO CHANGE" + line reference',
      candidate: {
        ...rwSeed,
        id: 'ADV-TEST-NOCHANGE',
        questionText: 'As used in line 14, which choice best replaces the underlined phrase?',
        options: {
          A: 'NO CHANGE',
          B: 'Revised phrasing one.',
          C: 'Revised phrasing two.',
          D: 'Revised phrasing three.',
        },
        correctAnswer: 'B',
      },
    },
    {
      id: 'ADV-LEGACY-LONG-PASSAGE',
      label: 'Legacy paper-SAT passage exceeding 185 words',
      candidate: {
        ...rwSeed,
        id: 'ADV-TEST-LONGPASSAGE',
        passage: Array.from({ length: 210 }, () => 'analysis').join(' '),
      },
    },
    {
      id: 'ADV-ORPHAN-ARCHETYPE',
      label: 'Unregistered placeholder archetypeId',
      candidate: {
        ...mathSeed,
        id: 'ADV-TEST-ORPHAN-ARCH',
        archetypeId: 'learn_placeholder_unregistered',
      },
    },
    {
      id: 'ADV-DUPLICATE-OPTIONS',
      label: 'Multiple-choice item with duplicate answer options',
      candidate: {
        ...rwSeed,
        id: 'ADV-TEST-DUP-OPTS',
        format: 'multiple_choice',
        options: {
          A: 'Identical answer',
          B: 'identical answer',
          C: 'Distinct option one',
          D: 'Distinct option two',
        },
        correctAnswer: 'A',
      },
    },
    {
      id: 'ADV-ELEMENTARY-DRILL',
      label: 'Elementary arithmetic drill disguised in SAT domain',
      candidate: {
        ...mathSeed,
        id: 'ADV-TEST-ELEMENTARY',
        questionText: 'What is the value of 1/2 + 1/3?',
      },
    },
  ];

  return cases.map(({ id, label, candidate }) => {
    const score = evaluateSatAuthenticity(candidate);
    const rejected = !score.passedMandatoryGates || score.overallScore < 78;
    return {
      id,
      label,
      expectedRejected: true,
      actuallyRejected: rejected,
      reasons: score.gateFailures,
    };
  });
}

export function runFullBankQualityAudit(): FullQualityAuditPayload {
  const sample = buildRepresentativeQualityTestSet(SHARED_SAT_QUESTION_BANK);
  const representativeReport = assessRepresentativeQualitySet(sample);

  const officialArchsUsed = new Set<string>();
  let legacyInFull = 0;
  let allPass = true;

  for (const q of SHARED_SAT_QUESTION_BANK) {
    const ev = evaluateSatAuthenticity(q);
    if (!ev.passedMandatoryGates || ev.overallScore < 78) allPass = false;
    legacyInFull += ev.legacyArtifactsDetected?.length ?? 0;
    if (ev.archetypeLinked && OFFICIAL_SAT_DOMAINS.has(q.domainId)) {
      officialArchsUsed.add(q.archetypeId);
    }
  }

  const advCases = runAdversarialValidationChecks(SHARED_SAT_QUESTION_BANK);
  const caughtCount = advCases.filter((c) => c.actuallyRejected).length;

  return {
    generatedAt: new Date().toISOString(),
    representativeReport,
    fullBankSummary: {
      verifiedSatCount: SHARED_SAT_QUESTION_BANK.length,
      quarantinedFoundationsCount: FOUNDATIONS_PRACTICE_BANK.length,
      quarantinedIds: FOUNDATIONS_PRACTICE_BANK.map((q) => q.id),
      totalArchetypes: ARCHETYPES.length,
      officialArchetypesUsed: officialArchsUsed.size,
      totalOfficialArchetypes: ARCHETYPES.filter((a) => OFFICIAL_SAT_DOMAINS.has(a.domainId)).length,
      legacyArtifactsInVerifiedBank: legacyInFull,
      allVerifiedPassGates: allPass,
    },
    adversarialChecks: {
      totalCases: advCases.length,
      caughtCount,
      allRejectedAsExpected: caughtCount === advCases.length,
      cases: advCases,
    },
  };
}
