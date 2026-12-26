import assert from 'node:assert/strict';
import test from 'node:test';
import { SKILLS } from '../data/curriculum.ts';
import { ALL_DIAGNOSTIC_QUESTIONS } from '../data/diagnosticBank/index.ts';
import {
  ALL_LEARN_QUESTIONS,
  LEARN_BANK_BY_DOMAIN,
  LEARN_BANK_META,
} from '../data/learnBank/index.ts';
import { evaluateAnswer } from './evaluator.ts';
import {
  filterLearnQuestions,
  getPrerequisiteGapRecommendation,
  getRecommendedDifficulty,
  LEARN_DIFFICULTY_ORDER,
  OFFICIAL_SAT_DOMAIN_IDS,
  recordLearnAttempt,
} from './learnEngine.ts';

const OFFICIAL_SKILLS = SKILLS.filter((s) => s.isOfficialSat);

test('Learn question bank covers all 8 official domains, 22 skills, and 4 difficulties', () => {
  assert.equal(OFFICIAL_SAT_DOMAIN_IDS.length, 8);
  assert.equal(OFFICIAL_SKILLS.length, 22);
  assert.equal(ALL_LEARN_QUESTIONS.length, 176);
  assert.equal(LEARN_BANK_META.total, 176);
  assert.equal(LEARN_BANK_META.byDifficulty.easy, 44);
  assert.equal(LEARN_BANK_META.byDifficulty.medium, 44);
  assert.equal(LEARN_BANK_META.byDifficulty.hard, 44);
  assert.equal(LEARN_BANK_META.byDifficulty.very_hard, 44);

  for (const domainId of OFFICIAL_SAT_DOMAIN_IDS) {
    assert.ok(
      (LEARN_BANK_BY_DOMAIN[domainId]?.length ?? 0) > 0,
      `Missing Learn items for domain ${domainId}`
    );
  }

  for (const skill of OFFICIAL_SKILLS) {
    for (const diff of LEARN_DIFFICULTY_ORDER) {
      const matches = ALL_LEARN_QUESTIONS.filter(
        (q) => q.skillId === skill.id && q.learnDifficulty === diff
      );
      assert.ok(
        matches.length >= 2,
        `Expected >= 2 items for ${skill.id} @ ${diff}, got ${matches.length}`
      );
    }
  }
});

test('Learn bank excludes foundations_math and has no duplicate IDs/stems or diagnostic collisions', () => {
  const seenIds = new Set<string>();
  const seenStems = new Set<string>();
  const diagIds = new Set(ALL_DIAGNOSTIC_QUESTIONS.map((q) => q.id));
  const diagStems = new Set(
    ALL_DIAGNOSTIC_QUESTIONS.map((q) =>
      `${q.passage ?? ''}|${q.questionText}`.trim().toLowerCase()
    )
  );

  for (const q of ALL_LEARN_QUESTIONS) {
    assert.notEqual(
      q.domainId,
      'foundations_math',
      `foundations_math item leaked into Learn: ${q.id}`
    );
    assert.ok(!seenIds.has(q.id), `Duplicate Learn ID: ${q.id}`);
    seenIds.add(q.id);

    const normStem = `${q.passage ?? ''}|${q.questionText}`.trim().toLowerCase();
    assert.ok(!seenStems.has(normStem), `Duplicate Learn stem: ${q.id}`);
    seenStems.add(normStem);

    assert.ok(!diagIds.has(q.id), `ID collision with diagnosticBank: ${q.id}`);
    assert.ok(
      !diagStems.has(normStem),
      `Passage+stem collision with diagnosticBank: ${q.id}`
    );
  }
});

test('All 176 Learn questions self-grade, include required pedagogy fields, and contain no draft scratch notes', () => {
  const scratchRegex = /\b(WAIT|Good catch|let us verify|Actually,|TODO|FIXME)\b/;

  for (const q of ALL_LEARN_QUESTIONS) {
    const grade = evaluateAnswer(q, q.correctAnswer);
    assert.equal(
      grade.isCorrect,
      true,
      `Self-grade failed for ${q.id} (answer=${q.correctAnswer}, normalized=${grade.normalizedSubmitted}, tag=${grade.misconceptionTag})`
    );

    assert.ok(
      q.conceptSummary.trim().length > 10,
      `Missing conceptSummary on ${q.id}`
    );
    assert.ok(
      q.satStrategy.trim().length > 10,
      `Missing satStrategy on ${q.id}`
    );
    assert.ok(
      q.solutionSteps.length >= 1,
      `Missing solutionSteps on ${q.id}`
    );

    if (q.format === 'multiple_choice') {
      assert.ok(q.options, `Missing options on MCQ ${q.id}`);
      const keys = ['A', 'B', 'C', 'D'] as const;
      for (const k of keys) {
        assert.ok(q.options[k], `Missing option ${k} on ${q.id}`);
        if (k !== q.correctAnswer) {
          assert.ok(
            q.distractorExplanations[k]?.trim().length > 5,
            `Missing distractorExplanation for ${k} on ${q.id}`
          );
        }
      }
    }

    const combinedText = [
      q.passage ?? '',
      q.questionText,
      q.conceptSummary,
      q.satStrategy,
      q.mistakeExplanation ?? '',
      q.verificationStep,
      ...q.solutionSteps.map((s) => `${s.title} ${s.explanation} ${s.expression ?? ''}`),
      ...Object.values(q.distractorExplanations),
    ].join('\n');

    assert.ok(
      !scratchRegex.test(combinedText),
      `Draft scratch prose detected in ${q.id}: ${combinedText.match(scratchRegex)?.[0]}`
    );
  }
});

test('MCQ answer keys are balanced across A/B/C/D within each official domain', () => {
  for (const domainId of OFFICIAL_SAT_DOMAIN_IDS) {
    const mcqs = LEARN_BANK_BY_DOMAIN[domainId].filter(
      (q) => q.format === 'multiple_choice'
    );
    const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
    for (const q of mcqs) {
      counts[q.correctAnswer] = (counts[q.correctAnswer] ?? 0) + 1;
    }
    const vals = Object.values(counts);
    const spread = Math.max(...vals) - Math.min(...vals);
    assert.ok(
      spread <= 1,
      `Unbalanced keys in ${domainId}: ${JSON.stringify(counts)}`
    );
  }
});

test('Learn difficulty recommendation advances cleanly without locking tiers', () => {
  let progress = recordLearnAttempt(undefined, {
    skillId: 'alg_linear_equations',
    difficulty: 'easy',
    isCorrect: true,
  });
  assert.equal(
    getRecommendedDifficulty(progress, 'alg_linear_equations').difficulty,
    'easy'
  );

  progress = recordLearnAttempt(progress, {
    skillId: 'alg_linear_equations',
    difficulty: 'easy',
    isCorrect: true,
  });
  assert.equal(
    getRecommendedDifficulty(progress, 'alg_linear_equations').difficulty,
    'medium'
  );

  // Two strong medium attempts advance to hard
  progress = recordLearnAttempt(progress, {
    skillId: 'alg_linear_equations',
    difficulty: 'medium',
    isCorrect: true,
  });
  progress = recordLearnAttempt(progress, {
    skillId: 'alg_linear_equations',
    difficulty: 'medium',
    isCorrect: true,
  });
  assert.equal(
    getRecommendedDifficulty(progress, 'alg_linear_equations').difficulty,
    'hard'
  );
});

test('Foundations Lab prerequisite prompt triggers only after repeated misses', () => {
  const sampleQ = ALL_LEARN_QUESTIONS.find(
    (q) => q.skillId === 'alg_linear_equations'
  )!;
  assert.ok(sampleQ);

  // Single miss must NOT trigger
  const afterOneMiss = recordLearnAttempt(undefined, {
    skillId: sampleQ.skillId,
    difficulty: sampleQ.learnDifficulty,
    isCorrect: false,
  });
  assert.equal(
    getPrerequisiteGapRecommendation(sampleQ, afterOneMiss),
    null
  );

  // Second consecutive miss MUST trigger
  const afterTwoMisses = recordLearnAttempt(afterOneMiss, {
    skillId: sampleQ.skillId,
    difficulty: sampleQ.learnDifficulty,
    isCorrect: false,
  });
  const rec = getPrerequisiteGapRecommendation(sampleQ, afterTwoMisses);
  assert.ok(rec, 'Expected prerequisite prompt after 2 consecutive misses');
  assert.ok(rec.prerequisiteSkillId.length > 0);
  assert.ok(rec.prerequisiteName.length > 0);
});

test('filterLearnQuestions supports subject, domain, skill, difficulty, and flagged-only filters', () => {
  const mathVeryHard = filterLearnQuestions(ALL_LEARN_QUESTIONS, {
    subject: 'math',
    domainId: 'all',
    skillId: 'all',
    difficulty: 'very_hard',
  });
  assert.equal(mathVeryHard.length, 26);

  const sampleIds = mathVeryHard.slice(0, 2).map((q) => q.id);
  const flaggedOnly = filterLearnQuestions(ALL_LEARN_QUESTIONS, {
    subject: 'all',
    domainId: 'all',
    skillId: 'all',
    difficulty: 'all',
    flaggedOnly: true,
    flaggedIds: sampleIds,
  });
  assert.equal(flaggedOnly.length, 2);
});
