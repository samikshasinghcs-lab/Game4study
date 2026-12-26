import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_DIAGNOSTIC_QUESTIONS,
  MATH_MODULE_1_QUESTIONS,
  MATH_MODULE_2A_QUESTIONS,
  MATH_MODULE_2B_QUESTIONS,
  RW_MODULE_1_QUESTIONS,
  RW_MODULE_2A_QUESTIONS,
  RW_MODULE_2B_QUESTIONS,
  getDiagnosticQuestionById,
} from '../data/diagnosticBank/index.ts';
import {
  EXAM_MODULE_SPECS,
  TOTAL_EXAM_QUESTIONS,
  TOTAL_TESTING_SECONDS,
  computeRemainingSeconds,
  estimateSectionAbilityEAP,
  evaluateSafeArithmetic,
  scoreFullDiagnostic,
  selectModule2Route,
} from './diagnosticEngine.ts';
import { evaluateAnswer } from './evaluator.ts';
import type { QuestionItem } from '../types/sat.ts';

function countByDomain(items: QuestionItem[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const q of items) {
    out[q.domainId] = (out[q.domainId] ?? 0) + 1;
  }
  return out;
}

function answerValue(id: string): string {
  const q = getDiagnosticQuestionById(id);
  assert.ok(q, `Missing question ${id}`);
  if (q.format === 'student_produced_response') return q.correctAnswer;
  assert.ok(q.options, `MCQ missing options: ${id}`);
  return q.options[q.correctAnswer];
}

test('official Digital SAT structure and timing constants match specification', () => {
  assert.equal(EXAM_MODULE_SPECS.rw1.questionCount, 27);
  assert.equal(EXAM_MODULE_SPECS.rw1.durationSeconds, 32 * 60);
  assert.equal(EXAM_MODULE_SPECS.rw2.questionCount, 27);
  assert.equal(EXAM_MODULE_SPECS.rw2.durationSeconds, 32 * 60);
  assert.equal(EXAM_MODULE_SPECS.break.durationSeconds, 10 * 60);
  assert.equal(EXAM_MODULE_SPECS.math1.questionCount, 22);
  assert.equal(EXAM_MODULE_SPECS.math1.durationSeconds, 35 * 60);
  assert.equal(EXAM_MODULE_SPECS.math2.questionCount, 22);
  assert.equal(EXAM_MODULE_SPECS.math2.durationSeconds, 35 * 60);
  assert.equal(TOTAL_EXAM_QUESTIONS, 98);
  assert.equal(TOTAL_TESTING_SECONDS, 134 * 60);
});

test('147-question diagnostic bank has exact pool sizes and official domain distributions', () => {
  assert.equal(ALL_DIAGNOSTIC_QUESTIONS.length, 147);
  assert.equal(RW_MODULE_1_QUESTIONS.length, 27);
  assert.equal(RW_MODULE_2A_QUESTIONS.length, 27);
  assert.equal(RW_MODULE_2B_QUESTIONS.length, 27);
  assert.equal(MATH_MODULE_1_QUESTIONS.length, 22);
  assert.equal(MATH_MODULE_2A_QUESTIONS.length, 22);
  assert.equal(MATH_MODULE_2B_QUESTIONS.length, 22);

  // RW Module 1 + Module 2 (either route) = 54 items: Craft 15 (27.8%), Info 14 (25.9%), Conv 14 (25.9%), Expr 11 (20.4%)
  assert.deepEqual(countByDomain(RW_MODULE_1_QUESTIONS), {
    rw_craft_structure: 8,
    rw_info_ideas: 7,
    rw_conventions: 7,
    rw_expression: 5,
  });
  for (const rw2 of [RW_MODULE_2A_QUESTIONS, RW_MODULE_2B_QUESTIONS]) {
    assert.deepEqual(countByDomain(rw2), {
      rw_craft_structure: 7,
      rw_info_ideas: 7,
      rw_conventions: 7,
      rw_expression: 6,
    });
  }

  // Math Module 1 + Module 2 (either route) = 44 items: Algebra 15 (34.1%), Advanced 15 (34.1%), Data 7 (15.9%), Geo 7 (15.9%)
  assert.deepEqual(countByDomain(MATH_MODULE_1_QUESTIONS), {
    math_algebra: 8,
    math_advanced: 8,
    math_data: 3,
    math_geometry: 3,
  });
  for (const m2 of [MATH_MODULE_2A_QUESTIONS, MATH_MODULE_2B_QUESTIONS]) {
    assert.deepEqual(countByDomain(m2), {
      math_algebra: 7,
      math_advanced: 7,
      math_data: 4,
      math_geometry: 4,
    });
  }

  // Each Math module has 6 SPR items (~27.3%)
  for (const pool of [MATH_MODULE_1_QUESTIONS, MATH_MODULE_2A_QUESTIONS, MATH_MODULE_2B_QUESTIONS]) {
    const sprCount = pool.filter((q) => q.format === 'student_produced_response').length;
    assert.equal(sprCount, 6);
  }
});

test('every question passes structural, hygiene, IRT, uniqueness, and self-grading checks', () => {
  const seenIds = new Set<string>();
  const seenStems = new Set<string>();

  for (const q of ALL_DIAGNOSTIC_QUESTIONS) {
    assert.ok(!seenIds.has(q.id), `Duplicate ID: ${q.id}`);
    seenIds.add(q.id);

    // No elementary foundations items inside diagnostic
    assert.ok(!q.id.includes('FND'), `Foundations item leaked into diagnostic: ${q.id}`);
    assert.ok(!q.domainId.includes('foundations'), `Foundations domain leaked: ${q.id}`);

    const stemKey = `${q.passage ?? ''}|${q.questionText}`.trim().toLowerCase();
    assert.ok(!seenStems.has(stemKey), `Duplicate question stem: ${q.id}`);
    seenStems.add(stemKey);

    assert.equal(q.validationStatus, 'verified', `Unverified question: ${q.id}`);
    assert.ok(q.solutionSteps.length >= 2, `Need >=2 solution steps: ${q.id}`);

    // No raw LaTeX delimiters or author scratch notes
    const combinedText = [
      q.passage ?? '',
      q.questionText,
      q.verificationStep,
      ...q.solutionSteps.map((s) => `${s.title} ${s.expression ?? ''} ${s.explanation}`),
      ...Object.values(q.distractorExplanations),
    ].join(' ');
    assert.ok(!/Wait —|Wait:|Note:|Let's |\\\(|\\\[|\$[a-zA-Z]/.test(combinedText), `Scratch or LaTeX text in ${q.id}`);

    // Valid IRT parameters
    assert.ok(typeof q.irtA === 'number' && q.irtA > 0, `Invalid irtA on ${q.id}`);
    assert.ok(typeof q.irtB === 'number' && q.irtB >= -2.5 && q.irtB <= 2.5, `Invalid irtB on ${q.id}`);

    if (q.format === 'multiple_choice') {
      assert.equal(q.irtC, 0.25, `MCQ irtC should be 0.25 on ${q.id}`);
      assert.ok(q.options, `MCQ missing options: ${q.id}`);
      assert.deepEqual(Object.keys(q.options).sort(), ['A', 'B', 'C', 'D']);
      assert.ok(['A', 'B', 'C', 'D'].includes(q.correctAnswer), `Invalid key on ${q.id}`);
      // Distractor explanations exist for all 3 non-key letters and NOT for key
      const wrongKeys = ['A', 'B', 'C', 'D'].filter((k) => k !== q.correctAnswer);
      for (const wk of wrongKeys) {
        assert.ok(
          (q.distractorExplanations[wk] ?? '').trim().length > 5,
          `Missing distractor explanation ${wk} on ${q.id}`
        );
      }
      assert.equal(q.distractorExplanations[q.correctAnswer], undefined, `Key ${q.correctAnswer} should not have distractor explanation on ${q.id}`);
      // Options must be unique strings
      const uniqueOpts = new Set(Object.values(q.options).map((o) => o.trim().toLowerCase()));
      assert.equal(uniqueOpts.size, 4, `Duplicate option text on ${q.id}`);
    } else {
      assert.equal(q.irtC, 0, `SPR irtC should be 0 on ${q.id}`);
    }

    // Evaluator agrees with the question's own answer key
    const ev = evaluateAnswer(q, q.correctAnswer);
    assert.equal(ev.isCorrect, true, `Self-grading failed for ${q.id} with key ${q.correctAnswer}`);
  }
});

test('MCQ answer keys are balanced across A/B/C/D in every module pool', () => {
  for (const [label, pool] of [
    ['RW1', RW_MODULE_1_QUESTIONS],
    ['RW2A', RW_MODULE_2A_QUESTIONS],
    ['RW2B', RW_MODULE_2B_QUESTIONS],
    ['MATH1', MATH_MODULE_1_QUESTIONS],
    ['MATH2A', MATH_MODULE_2A_QUESTIONS],
    ['MATH2B', MATH_MODULE_2B_QUESTIONS],
  ] as const) {
    const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
    for (const q of pool) {
      if (q.format === 'multiple_choice') counts[q.correctAnswer] += 1;
    }
    const vals = Object.values(counts);
    const spread = Math.max(...vals) - Math.min(...vals);
    assert.ok(spread <= 1, `Answer key bias detected in ${label}: ${JSON.stringify(counts)}`);
  }
});

test('independent numeric verification of Math diagnostic answers', () => {
  // === MATH MODULE 1 ===
  // 01: 5x - 7 = 2x + 14 => x = 7, 3x + 2 = 23
  assert.equal(answerValue('DIAG-MATH1-01'), String(3 * ((14 + 7) / (5 - 2)) + 2));
  // 03: 4(2x - 3) = 5x + 9 => 3x = 21 => x = 7
  assert.equal(Number(answerValue('DIAG-MATH1-03')), 7);
  assert.equal(4 * (2 * 7 - 3), 5 * 7 + 9);
  // 06: 3x - 2y = 11, x + 4y = -1 => x=3, y=-1 => x - y = 4
  assert.equal(3 * 3 - 2 * -1, 11);
  assert.equal(3 + 4 * -1, -1);
  assert.equal(answerValue('DIAG-MATH1-06'), String(3 - -1));
  // 07: kx - 8y = 14, 6x - 12y = 25 => k/6 = -8/-12 => k = 4
  assert.equal(Number(answerValue('DIAG-MATH1-07')), (6 * 8) / 12);
  // 08: perp to 3x + 5y = 15 (slope -3/5 => perp slope 5/3) through (6,4): y = (5/3)(x-6)+4 = (5/3)x - 6
  assert.equal(answerValue('DIAG-MATH1-08'), 'y = (5/3)x − 6');
  // 11: x^2 - 6x - 27 = 0 => (x-9)(x+3)=0 => positive x = 9
  assert.equal(Number(answerValue('DIAG-MATH1-11')), 9);
  assert.equal(9 * 9 - 6 * 9 - 27, 0);
  // 14: g(0)=12, g(1)=18, g(2)=27 => r=1.5 => g(3)=40.5
  assert.equal(Number(answerValue('DIAG-MATH1-14')), 12 * Math.pow(1.5, 3));
  // 15: 4x^2 - 12x + c = 0 => b^2 - 4ac = 0 => 144 - 16c = 0 => c = 9
  assert.equal(Number(answerValue('DIAG-MATH1-15')), 144 / 16);
  // 16: x^2 - 5x + 6 = x - 2 => x^2 - 6x + 8 = 0 => x=4 (>3), y=2, x+y=6
  assert.equal(Number(answerValue('DIAG-MATH1-16')), 4 + (4 - 2));
  // 17: $80 * 0.75 * 1.08 = $64.80
  assert.equal(answerValue('DIAG-MATH1-17'), `$${(80 * 0.75 * 1.08).toFixed(2)}`);
  // 18: 42 / 70 = 3/5
  assert.equal(answerValue('DIAG-MATH1-18'), '3/5');
  assert.equal(42 / 70, 3 / 5);
  // 19: 6*86 - 5*84 = 96
  assert.equal(Number(answerValue('DIAG-MATH1-19')), 6 * 86 - 5 * 84);
  // 20: 9-12-15 triangle, sin(A) = 9/15 = 3/5
  assert.equal(Math.hypot(9, 12), 15);
  assert.equal(answerValue('DIAG-MATH1-20'), '3/5');
  // 21: r = sqrt(36) = 6 => C = 12π
  assert.equal(answerValue('DIAG-MATH1-21'), `${2 * Math.sqrt(36)}π`);
  // 22: cos(90-x) = sin(x) = 3/5
  assert.equal(answerValue('DIAG-MATH1-22'), '3/5');

  // === MATH MODULE 2A ===
  // 01: 3x + 5 = 20 => x = 5
  assert.equal(Number(answerValue('DIAG-MATH2A-01')), (20 - 5) / 3);
  // 02: f(6) = 4(6) - 7 = 17
  assert.equal(Number(answerValue('DIAG-MATH2A-02')), 4 * 6 - 7);
  // 03: 2(x + 4) = 18 => x = 5
  assert.equal(Number(answerValue('DIAG-MATH2A-03')), 5);
  // 05: slope (11-3)/(5-1) = 2
  assert.equal(Number(answerValue('DIAG-MATH2A-05')), (11 - 3) / (5 - 1));
  // 06: x+y=14, x-y=4 => y = 5
  assert.equal(Number(answerValue('DIAG-MATH2A-06')), (14 - 4) / 2);
  // 10: h(4) = 3 * 2^4 = 48
  assert.equal(Number(answerValue('DIAG-MATH2A-10')), 3 * Math.pow(2, 4));
  // 13: x^2=121, x>0 => x=11, 2x-5=17
  assert.equal(Number(answerValue('DIAG-MATH2A-13')), 2 * Math.sqrt(121) - 5);
  // 15: 36 yd/min * 3 = 108 ft/min
  assert.equal(Number(answerValue('DIAG-MATH2A-15')), 36 * 3);
  // 16: median {12, 15, 19, 22, 28} = 19
  assert.equal(Number(answerValue('DIAG-MATH2A-16')), 19);
  // 17: 0.18 * 250 = 45
  assert.equal(Number(answerValue('DIAG-MATH2A-17')), 0.18 * 250);
  // 19: 180 - 48 - 73 = 59
  assert.equal(answerValue('DIAG-MATH2A-19'), `${180 - 48 - 73}°`);
  // 20: P=34, w=7 => L=10, Area=70
  assert.equal(Number(answerValue('DIAG-MATH2A-20')), (34 / 2 - 7) * 7);
  // 21: r=3, h=5 => V = r^2 * h * pi = 45pi
  assert.equal(Number(answerValue('DIAG-MATH2A-21')), 3 * 3 * 5);
  // 22: 6-8-10 scaled by 12/8 = 1.5 => hyp = 15
  assert.equal(Number(answerValue('DIAG-MATH2A-22')), Math.hypot(6, 8) * (12 / 8));

  // === MATH MODULE 2B ===
  // 01: 0.4(5x - 15) = 1.2x + 6 => 2x - 6 = 1.2x + 6 => 0.8x = 12 => x = 15
  assert.equal(Number(answerValue('DIAG-MATH2B-01')), 15);
  assert.equal(0.4 * (5 * 15 - 15), 1.2 * 15 + 6);
  // 02: linear f(2)=11, f(6)=23 => slope 3 => f(10)=35
  assert.equal(Number(answerValue('DIAG-MATH2B-02')), 23 + ((23 - 11) / (6 - 2)) * 4);
  // 03: ax + 6y = 18 and 5x + 15y = b infinitely many => ratio 6/15 = 0.4 => a = 2, b = 45 => a+b = 47
  assert.equal(Number(answerValue('DIAG-MATH2B-03')), 2 + 45);
  // 06: 4x - 3y = 12 => slope 4/3, x-int (3,0), perp slope -3/4 => 0 = (-3/4)(3) + b => b = 9/4
  assert.equal(answerValue('DIAG-MATH2B-06'), '9/4');
  // 07: 2x + 3y = 7, -4x + py = 10 no sol => p = -6
  assert.equal(answerValue('DIAG-MATH2B-07'), '−6');
  // 10: 2x^2 - 16x + 11 = 0 => discriminant 256 - 88 = 168 > 0 => sum = 16/2 = 8
  assert.ok(16 * 16 - 4 * 2 * 11 > 0);
  assert.equal(Number(answerValue('DIAG-MATH2B-10')), 16 / 2);
  // 13: sqrt(5x + 1) = x - 1 => x=7 (since sqrt(36)=6=7-1; x=0 extraneous)
  assert.equal(Number(answerValue('DIAG-MATH2B-13')), 7);
  assert.equal(Math.sqrt(5 * 7 + 1), 7 - 1);
  // 14: x^2 - 8x + k = 2x - 11 => x^2 - 10x + (k + 11) = 0 => 100 - 4(k+11) = 0 => k = 14
  assert.equal(Number(answerValue('DIAG-MATH2B-14')), 100 / 4 - 11);
  // 15: q * (1 + 2.5) = 560 => q = 160
  assert.equal(Number(answerValue('DIAG-MATH2B-15')), 560 / 3.5);
  // 17: start * 1.20 * 0.75 = 180 => start = 200
  assert.ok(Math.abs(Number(answerValue('DIAG-MATH2B-17')) - 180 / (1.2 * 0.75)) < 1e-9);
  // 19: x^2 - 6x + y^2 + 8y = 11 => (x-3)^2 + (y+4)^2 = 11 + 9 + 16 = 36 => r = 6
  assert.equal(Number(answerValue('DIAG-MATH2B-19')), Math.sqrt(11 + 9 + 16));
  // 20: s = r * theta = 12 * 5π/6 = 10π
  assert.equal(answerValue('DIAG-MATH2B-20'), `${(12 * 5) / 6}π`);
  // 21: V_large = 40 * (15/6)^3 = 625
  assert.equal(Number(answerValue('DIAG-MATH2B-21')), 40 * Math.pow(15 / 6, 3));
  // 22: right angle Y, cos(X)=5/13 => XY=5, YZ=12, XZ=13 => tan(Z)=5/12
  assert.equal(answerValue('DIAG-MATH2B-22'), '5/12');
});

test('two-stage adaptive routing never upgrades to higher module from one correct answer', () => {
  const m1 = MATH_MODULE_1_QUESTIONS;
  const makeAnswers = (countCorrect: number): Record<string, string> => {
    const out: Record<string, string> = {};
    m1.forEach((q, idx) => {
      if (idx < countCorrect) {
        out[q.id] = q.correctAnswer;
      } else {
        out[q.id] = q.format === 'multiple_choice' ? (q.correctAnswer === 'A' ? 'B' : 'A') : '999999';
      }
    });
    return out;
  };

  assert.equal(selectModule2Route(m1, makeAnswers(1)).route, 'lower');
  assert.equal(selectModule2Route(m1, makeAnswers(11)).route, 'lower');
  assert.equal(selectModule2Route(m1, makeAnswers(17)).route, 'higher');
});

test('IRT EAP scoring is monotonic, enforces lower-route ceiling, and includes honest + Bluebook notes', () => {
  const lowFlags = MATH_MODULE_1_QUESTIONS.map((_, i) => i < 4);
  const highFlags = MATH_MODULE_1_QUESTIONS.map((_, i) => i < 20);
  const lowEst = estimateSectionAbilityEAP(MATH_MODULE_1_QUESTIONS, lowFlags);
  const highEst = estimateSectionAbilityEAP(MATH_MODULE_1_QUESTIONS, highFlags);
  assert.ok(highEst.theta > lowEst.theta);

  // Full sitting: all wrong
  const answersAllWrong: Record<string, string> = {};
  for (const q of [...RW_MODULE_1_QUESTIONS, ...RW_MODULE_2A_QUESTIONS, ...MATH_MODULE_1_QUESTIONS, ...MATH_MODULE_2A_QUESTIONS]) {
    answersAllWrong[q.id] = q.format === 'multiple_choice'
      ? (q.correctAnswer === 'A' ? 'B' : 'A')
      : '999999';
  }
  const snapLow = scoreFullDiagnostic({
    rwModule1: RW_MODULE_1_QUESTIONS,
    rwModule2: RW_MODULE_2A_QUESTIONS,
    rwRoute: 'lower',
    mathModule1: MATH_MODULE_1_QUESTIONS,
    mathModule2: MATH_MODULE_2A_QUESTIONS,
    mathRoute: 'lower',
    answers: answersAllWrong,
    timings: {},
    totalDurationSeconds: 7000,
  });

  // Lower route ceiling (even with perfect M2A!) must stay <= 660 per section
  const answersPerfectLower: Record<string, string> = {};
  for (const q of [...RW_MODULE_1_QUESTIONS, ...RW_MODULE_2A_QUESTIONS, ...MATH_MODULE_1_QUESTIONS, ...MATH_MODULE_2A_QUESTIONS]) {
    answersPerfectLower[q.id] = q.correctAnswer;
  }
  const snapLowerCap = scoreFullDiagnostic({
    rwModule1: RW_MODULE_1_QUESTIONS,
    rwModule2: RW_MODULE_2A_QUESTIONS,
    rwRoute: 'lower',
    mathModule1: MATH_MODULE_1_QUESTIONS,
    mathModule2: MATH_MODULE_2A_QUESTIONS,
    mathRoute: 'lower',
    answers: answersPerfectLower,
    timings: {},
    totalDurationSeconds: 7000,
  });
  assert.ok(snapLowerCap.estimatedRwScore <= 660);
  assert.ok(snapLowerCap.estimatedMathScore <= 660);

  // Full sitting: all right on higher route
  const answersAllRight: Record<string, string> = {};
  for (const q of [...RW_MODULE_1_QUESTIONS, ...RW_MODULE_2B_QUESTIONS, ...MATH_MODULE_1_QUESTIONS, ...MATH_MODULE_2B_QUESTIONS]) {
    answersAllRight[q.id] = q.correctAnswer;
  }
  const snapHigh = scoreFullDiagnostic({
    rwModule1: RW_MODULE_1_QUESTIONS,
    rwModule2: RW_MODULE_2B_QUESTIONS,
    rwRoute: 'higher',
    mathModule1: MATH_MODULE_1_QUESTIONS,
    mathModule2: MATH_MODULE_2B_QUESTIONS,
    mathRoute: 'higher',
    answers: answersAllRight,
    timings: {},
    totalDurationSeconds: 7500,
  });

  assert.ok(snapHigh.estimatedTotalScore > snapLowerCap.estimatedTotalScore);
  assert.ok(snapLowerCap.estimatedTotalScore > snapLow.estimatedTotalScore);
  assert.equal(snapLow.totalQuestions, 98);
  assert.equal(snapHigh.totalQuestions, 98);
  assert.equal(snapLow.estimatedTotalScore % 10, 0);
  assert.equal(snapHigh.estimatedTotalScore % 10, 0);
  assert.ok(snapLow.foundationsRecommendations && snapLow.foundationsRecommendations.length > 0);
  assert.match(snapLow.bluebookNote, /Bluebook/i);
  assert.match(snapLow.honestNote, /not an official/i);
  assert.equal(snapLow.responseRecords?.length, 98);
});

test('evaluateSafeArithmetic handles math safely and blocks code injection', () => {
  assert.equal(evaluateSafeArithmetic('2 + 3 * 4'), '14');
  assert.equal(evaluateSafeArithmetic('(2 + 3) * 4'), '20');
  assert.equal(evaluateSafeArithmetic('sqrt(81) + 3^2'), '18');
  assert.equal(evaluateSafeArithmetic('-5 + 12 ÷ 3'), '-1');
  assert.equal(evaluateSafeArithmetic('10 / 0'), 'Error');
  assert.equal(evaluateSafeArithmetic('process.exit(1)'), 'Error');
  assert.equal(evaluateSafeArithmetic('constructor.constructor("return 1")()'), 'Error');
});

test('computeRemainingSeconds anchors accurately to deadline timestamp', () => {
  const now = 1_700_000_000_000;
  assert.equal(computeRemainingSeconds(now + 120_000, now), 120);
  assert.equal(computeRemainingSeconds(now + 120_000, now + 45_000), 75);
  assert.equal(computeRemainingSeconds(now + 10_000, now + 50_000), 0);
});
