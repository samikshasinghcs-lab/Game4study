import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateAnswer,
  explainFractionAddition,
  parseNumericExpression,
  verifyGroupedLinearEquation,
} from './evaluator';
import {
  computeCurriculumCoverage,
  estimateSectionScore,
  routeAdaptiveModule2,
  selectAdaptiveNextQuestion,
  updateSkillMastery,
  validateImportedDataset,
} from './adaptive';
import { SEED_QUESTIONS } from '../data/questions';

test('fraction addition explains common denominators and exposes naive error', () => {
  const res = explainFractionAddition(1, 2, 1, 3);
  assert.equal(res.commonDenominator, 6);
  assert.equal(res.leftScaledNum, 3);
  assert.equal(res.rightScaledNum, 2);
  assert.equal(res.simplifiedNum, 5);
  assert.equal(res.simplifiedDen, 6);
  assert.equal(res.naiveWrongNum, 2);
  assert.equal(res.naiveWrongDen, 5);
  assert.ok(res.naiveWrongDecimal < 0.5, '2/5 must be smaller than 1/2');
  assert.ok(res.decimalValue > 0.83, '5/6 must be ~0.8333');
});

test('grouped linear equation (x + 6) / 2 = 5 solves and verifies equality', () => {
  const check = verifyGroupedLinearEquation(6, 2, 5, 4);
  assert.equal(check.step1Rhs, 10);
  assert.equal(check.expectedX, 4);
  assert.equal(check.lhsCheck, 5);
  assert.equal(check.isValid, true);
  assert.equal(verifyGroupedLinearEquation(6, 2, 5, 2).isValid, false);
});

test('deterministic answer evaluator handles MCQ and equivalent fraction/decimal SPR', () => {
  const algQ = SEED_QUESTIONS.find((q) => q.id === 'MATH-ALG-001')!;
  assert.equal(evaluateAnswer(algQ, 'B').isCorrect, true);
  assert.equal(evaluateAnswer(algQ, 'b').isCorrect, true);
  assert.equal(evaluateAnswer(algQ, 'A').isCorrect, false);
  assert.equal(evaluateAnswer(algQ, 'A').misconceptionTag, 'incorrect_inverse_operation');

  const probSpr = {
    format: 'student_produced_response' as const,
    correctAnswer: '3/8',
    equivalentAnswers: ['18/48', '0.375'],
    numericTolerance: 0.001,
    misconceptionTags: ['fraction_error'],
  };
  assert.equal(evaluateAnswer(probSpr, '0.375').isCorrect, true);
  assert.equal(evaluateAnswer(probSpr, '18/48').isCorrect, true);
  assert.equal(evaluateAnswer(probSpr, '9/24').isCorrect, true);
  assert.equal(evaluateAnswer(probSpr, '0.4').isCorrect, false);
  assert.equal(parseNumericExpression('1 1/2'), 1.5);
  assert.equal(parseNumericExpression('5/0'), null);
});

test('every seed question answer key matches valid options or numeric value and has steps', () => {
  for (const q of SEED_QUESTIONS) {
    assert.ok(q.solutionSteps.length >= 2, `${q.id} must have >= 2 solution steps`);
    assert.ok(q.verificationStep.length >= 10, `${q.id} must have verification step`);
    if (q.format === 'multiple_choice') {
      assert.ok(q.options && q.correctAnswer in q.options, `${q.id} correctAnswer must exist in options`);
    } else {
      assert.notEqual(parseNumericExpression(q.correctAnswer), null, `${q.id} SPR must parse numerically`);
    }
  }
});

test('mastery tracking never declares mastery after one correct answer', () => {
  const first = updateSkillMastery(undefined, {
    skillId: 'alg_linear_equations',
    domainId: 'math_algebra',
    archetypeId: 'ARCH-ALG-LIN1-01',
    isCorrect: true,
    difficulty: 'foundations',
  });
  assert.notEqual(first.status, 'mastered');

  const second = updateSkillMastery(first, {
    skillId: 'alg_linear_equations',
    domainId: 'math_algebra',
    archetypeId: 'ARCH-ALG-LIN1-01',
    isCorrect: true,
    difficulty: 'medium',
  });
  assert.notEqual(second.status, 'mastered');

  const third = updateSkillMastery(second, {
    skillId: 'alg_linear_equations',
    domainId: 'math_algebra',
    archetypeId: 'ARCH-ALG-LIN1-02',
    isCorrect: true,
    difficulty: 'medium',
  });
  assert.ok(third.correctCount === 3);
  assert.ok(third.distinctArchetypesCorrect.length === 2);
});

test('adaptive selection avoids repeating recent question when alternatives exist', () => {
  const first = selectAdaptiveNextQuestion({
    questions: SEED_QUESTIONS,
    masteryMap: {},
    recentQuestionIds: ['MATH-ALG-001'],
    preferredDomainId: 'math_algebra',
  });
  assert.ok(first && first.id !== 'MATH-ALG-001');
});

test('exam module routing and score estimation stay bounded and calibrated', () => {
  assert.equal(routeAdaptiveModule2(7, 10), 'higher');
  assert.equal(routeAdaptiveModule2(6, 10), 'lower');

  const lowerScore = estimateSectionScore({
    module1Correct: 5,
    module1Total: 10,
    module2Correct: 10,
    module2Total: 10,
    module2Route: 'lower',
  });
  assert.ok(lowerScore <= 620 && lowerScore >= 200);

  const perfectHigher = estimateSectionScore({
    module1Correct: 10,
    module1Total: 10,
    module2Correct: 10,
    module2Total: 10,
    module2Route: 'higher',
  });
  assert.equal(perfectHigher, 800);
});

test('JSON dataset validator accepts user schema and rejects duplicate or invalid items', () => {
  const res = validateImportedDataset(
    [
      {
        id: 'MATH-ALG-IMP-001',
        subject: 'math',
        domain: 'algebra',
        skill: 'linear_equations',
        archetype: 'fraction_linear_equation',
        difficulty: 'foundations',
        format: 'multiple_choice',
        question: 'If (x + 8) / 2 = 6, what is x?',
        options: { A: '2', B: '4', C: '6', D: '12' },
        correct_answer: 'B',
        tested_concepts: ['fractions', 'linear_equations'],
        solution_steps: ['Multiply both sides by 2.', 'Subtract 8 to get x = 4.'],
        misconception_tags: ['fraction_confusion'],
        provenance: 'original_sat_quest_question',
      },
      {
        id: 'MATH-ALG-001', // Duplicate existing ID
        subject: 'math',
        difficulty: 'foundations',
        format: 'multiple_choice',
        question: 'Duplicate check',
        options: { A: '1', B: '2' },
        correct_answer: 'A',
        solution_steps: ['step'],
      },
    ],
    new Set(['MATH-ALG-001'])
  );

  assert.equal(res.valid.length, 1);
  assert.equal(res.valid[0].validationStatus, 'pending_review');
  assert.equal(res.errors.length, 1);
  assert.ok(computeCurriculumCoverage(SEED_QUESTIONS).totalOfficialSkills >= 20);
});
