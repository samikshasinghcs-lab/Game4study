import type { QuestionItem } from '../types/sat.ts';

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  const x = Math.abs(Math.round(a));
  const y = Math.abs(Math.round(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcd(x, y)) * y;
}

export interface FractionSumResult {
  commonDenominator: number;
  leftScaledNum: number;
  rightScaledNum: number;
  rawNumerator: number;
  simplifiedNum: number;
  simplifiedDen: number;
  decimalValue: number;
  naiveWrongNum: number;
  naiveWrongDen: number;
  naiveWrongDecimal: number;
}

export function explainFractionAddition(n1: number, d1: number, n2: number, d2: number): FractionSumResult {
  if (d1 <= 0 || d2 <= 0) {
    throw new Error('Denominators must be positive integers.');
  }
  const common = lcm(d1, d2);
  const leftScaled = n1 * (common / d1);
  const rightScaled = n2 * (common / d2);
  const rawNum = leftScaled + rightScaled;
  const g = gcd(rawNum, common);
  const simplifiedNum = rawNum / g;
  const simplifiedDen = common / g;
  const naiveNum = n1 + n2;
  const naiveDen = d1 + d2;
  return {
    commonDenominator: common,
    leftScaledNum: leftScaled,
    rightScaledNum: rightScaled,
    rawNumerator: rawNum,
    simplifiedNum,
    simplifiedDen,
    decimalValue: Number((simplifiedNum / simplifiedDen).toFixed(4)),
    naiveWrongNum: naiveNum,
    naiveWrongDen: naiveDen,
    naiveWrongDecimal: Number((naiveNum / naiveDen).toFixed(4)),
  };
}

/**
 * Safely parse numeric or fractional user responses such as "4", "-3.5", "5/6", "18/48".
 * Avoids eval() for security and determinism.
 */
export function parseNumericExpression(raw: string): number | null {
  const cleaned = raw.trim().replace(/−/g, '-').replace(/,/g, '').replace(/%/g, '');
  if (!cleaned) return null;

  // Mixed number e.g. "1 1/2"
  const mixedMatch = cleaned.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den === 0) return null;
    const sign = whole < 0 ? -1 : 1;
    return whole + sign * (num / den);
  }

  // Fraction e.g. "-5/6"
  const fracMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    return num / den;
  }

  // Plain decimal / integer
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }

  return null;
}

export interface EvaluationResult {
  isCorrect: boolean;
  normalizedSubmitted: string;
  correctAnswer: string;
  misconceptionTag: string | null;
}

export function evaluateAnswer(
  question: Pick<
    QuestionItem,
    'format' | 'correctAnswer' | 'equivalentAnswers' | 'numericTolerance' | 'misconceptionTags'
  >,
  submittedRaw: string
): EvaluationResult {
  const submitted = submittedRaw.trim();
  const correct = question.correctAnswer.trim();

  if (!submitted) {
    return {
      isCorrect: false,
      normalizedSubmitted: '',
      correctAnswer: correct,
      misconceptionTag: question.misconceptionTags[0] ?? 'unanswered',
    };
  }

  if (question.format === 'multiple_choice') {
    const normSub = submitted.toUpperCase();
    const normCorrect = correct.toUpperCase();
    const isCorrect = normSub === normCorrect;
    return {
      isCorrect,
      normalizedSubmitted: normSub,
      correctAnswer: normCorrect,
      misconceptionTag: isCorrect ? null : question.misconceptionTags[0] ?? 'concept_review_needed',
    };
  }

  // Student-produced response: exact match, equivalent list, or numeric equivalence (e.g. 18/48 === 3/8 === 0.375)
  const tolerance = question.numericTolerance ?? 0.001;
  const subLower = submitted.toLowerCase().replace(/\s+/g, '');
  const eqList = [correct, ...(question.equivalentAnswers ?? [])].map((e) => e.toLowerCase().replace(/\s+/g, ''));
  if (eqList.includes(subLower)) {
    return { isCorrect: true, normalizedSubmitted: submitted, correctAnswer: correct, misconceptionTag: null };
  }

  const parsedSub = parseNumericExpression(submitted);
  const parsedCorrect = parseNumericExpression(correct);
  if (parsedSub !== null && parsedCorrect !== null) {
    if (Math.abs(parsedSub - parsedCorrect) <= tolerance) {
      return { isCorrect: true, normalizedSubmitted: submitted, correctAnswer: correct, misconceptionTag: null };
    }
  }

  for (const eq of question.equivalentAnswers ?? []) {
    const parsedEq = parseNumericExpression(eq);
    if (parsedSub !== null && parsedEq !== null && Math.abs(parsedSub - parsedEq) <= tolerance) {
      return { isCorrect: true, normalizedSubmitted: submitted, correctAnswer: correct, misconceptionTag: null };
    }
  }

  return {
    isCorrect: false,
    normalizedSubmitted: submitted,
    correctAnswer: correct,
    misconceptionTag: question.misconceptionTags[0] ?? 'calculation_or_setup_error',
  };
}

/**
 * Verifies a linear equation transformation of the form (x + b)/c = d for a given candidate solution x.
 */
export function verifyGroupedLinearEquation(b: number, c: number, d: number, candidateX: number): {
  step1Rhs: number;
  expectedX: number;
  lhsCheck: number;
  isValid: boolean;
} {
  if (c === 0) throw new Error('Divisor cannot be zero.');
  const step1Rhs = d * c;
  const expectedX = step1Rhs - b;
  const lhsCheck = (candidateX + b) / c;
  return {
    step1Rhs,
    expectedX,
    lhsCheck,
    isValid: Math.abs(lhsCheck - d) < 1e-9,
  };
}
