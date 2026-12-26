import type {
  ContentClassification,
  LearnDifficulty,
  LearnQuestion,
  QuestionItem,
  SatAlignmentStatus,
  SatAuthenticityScore,
} from '../types/sat.ts';

export const OFFICIAL_SAT_DOMAINS = new Set([
  'math_algebra',
  'math_advanced',
  'math_data',
  'math_geometry',
  'rw_info_ideas',
  'rw_craft_structure',
  'rw_expression',
  'rw_conventions',
]);

/**
 * Explicit quarantine set for elementary / prerequisite-only items.
 * These remain useful inside Foundations Lab progressive practice,
 * and are STRICTLY excluded from default Learn and Drill SAT feeds.
 */
export const FOUNDATIONS_ONLY_QUESTION_IDS = new Set([
  'MATH-FND-001', // 1/2 + 1/3
  'MATH-FND-002', // 12 - 3(2 - 6)
  'MATH-ALG-001', // (x + 6) / 2 = 5 (single-step foundational isolation)
]);

const ELEMENTARY_PROMPT_PATTERNS: RegExp[] = [
  /^what is the value of\s+\d+\s*\/\s*\d+\s*[+\-−×÷]\s*\d+\s*\/\s*\d+\??$/i,
  /^what is the value of\s+\d+\s*[+\-−×÷]\s*\d+\s*\(\s*\d+\s*[+\-−]\s*\d+\s*\)\??$/i,
  /^what is\s+\d+\s*[+\-−×÷]\s*\d+\??$/i,
  /^define the word\b/i,
  /^what is a synonym for\b/i,
  /^what is an antonym for\b/i,
];

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function isNonEmpty(s: string | undefined): boolean {
  return typeof s === 'string' && s.trim().length > 0;
}

/**
 * Evaluates a question against the 6-dimension SAT Authenticity Rubric.
 * Answer correctness & curriculum alignment are MANDATORY gates and can never
 * be averaged away by high wording or distractor scores.
 */
export function evaluateSatAuthenticity(
  q: QuestionItem & { learnDifficulty?: LearnDifficulty },
): SatAuthenticityScore {
  const gateFailures: string[] = [];

  // 1. Answer Correctness (MANDATORY GATE === 100)
  let answerCorrectness = 100;
  if (!isNonEmpty(q.correctAnswer)) {
    answerCorrectness = 0;
    gateFailures.push('Missing correct answer key.');
  } else if (q.format === 'multiple_choice') {
    const opts = q.options ?? {};
    const keys = Object.keys(opts);
    if (keys.length !== 4) {
      answerCorrectness = Math.min(answerCorrectness, 40);
      gateFailures.push(`Multiple-choice item must have exactly 4 options (found ${keys.length}).`);
    }
    if (!isNonEmpty(opts[q.correctAnswer])) {
      answerCorrectness = 0;
      gateFailures.push(`Correct answer "${q.correctAnswer}" does not map to a valid option.`);
    }
    const normalizedOptions = keys
      .map((k) => (opts[k] ?? '').trim().toLowerCase())
      .filter(Boolean);
    if (new Set(normalizedOptions).size < normalizedOptions.length) {
      answerCorrectness = Math.min(answerCorrectness, 60);
      gateFailures.push('Duplicate answer choices detected.');
    }
  } else if (q.format === 'student_produced_response') {
    const trimmed = q.correctAnswer.trim();
    const numericLike = /^-?\d+(\.\d+)?(\/\d+)?$/.test(trimmed);
    if (!numericLike) {
      answerCorrectness = 0;
      gateFailures.push(`SPR correct answer "${trimmed}" is not a valid numeric/fraction response.`);
    }
  }

  if (!Array.isArray(q.solutionSteps) || q.solutionSteps.length === 0) {
    answerCorrectness = Math.min(answerCorrectness, 70);
    gateFailures.push('Missing step-by-step solution explanation.');
  }

  // 2. Curriculum Alignment (MANDATORY GATE >= 75)
  let curriculumAlignment = 100;
  if (FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id)) {
    curriculumAlignment = 20;
    gateFailures.push('Item is classified as prerequisite Foundations practice, not SAT-aligned.');
  }
  if (q.contentClassification === 'foundations_learning') {
    curriculumAlignment = Math.min(curriculumAlignment, 25);
    gateFailures.push('Explicitly tagged as foundations_learning.');
  }
  if (!OFFICIAL_SAT_DOMAINS.has(q.domainId)) {
    curriculumAlignment = 15;
    gateFailures.push(`Domain "${q.domainId}" is not one of the 8 official Digital SAT domains.`);
  }
  if (q.subject !== 'math' && q.subject !== 'rw') {
    curriculumAlignment = 10;
    gateFailures.push(`Subject "${q.subject}" is not SAT Math or Reading & Writing.`);
  }
  const stem = (q.questionText ?? '').trim();
  if (ELEMENTARY_PROMPT_PATTERNS.some((re) => re.test(stem))) {
    curriculumAlignment = Math.min(curriculumAlignment, 30);
    gateFailures.push('Prompt matches an elementary arithmetic or flashcard vocabulary pattern.');
  }
  if (q.provenance === 'unverified_generated' || q.contentClassification === 'unverified_generated') {
    curriculumAlignment = Math.min(curriculumAlignment, 55);
    gateFailures.push('Unverified generated content must pass review before entering default feeds.');
  }

  // 3. Reasoning Complexity (0–100)
  let reasoningComplexity = 75;
  if (q.subject === 'rw') {
    const passageWords = (q.passage ?? '').trim().split(/\s+/).filter(Boolean).length;
    if (passageWords >= 30 && passageWords <= 185) reasoningComplexity += 20;
    else if (passageWords >= 15) reasoningComplexity += 8;
    else reasoningComplexity -= 40;
  } else {
    const stepsCount = q.solutionSteps?.length ?? 0;
    if (stepsCount >= 3) reasoningComplexity += 20;
    else if (stepsCount >= 2) reasoningComplexity += 10;
    else reasoningComplexity -= 20;
    if (q.visualSpec) reasoningComplexity += 5;
  }
  if (q.difficulty === 'advanced' || q.learnDifficulty === 'hard' || q.learnDifficulty === 'very_hard') {
    reasoningComplexity += 5;
  }

  // 4. SAT-Style Wording (0–100)
  let satStyleWording = 82;
  if (stem.length >= 28) satStyleWording += 10;
  else if (stem.length < 18) satStyleWording -= 25;
  if (
    /which choice|which of the following|best states|most logically|what is the value|what value of|satisfies|best interpretation|equivalent to|most effectively|completes the text|conforms to the conventions/i.test(
      stem,
    )
  ) {
    satStyleWording += 8;
  }
  if (/\?$|______|_+$|\bvalue\b/i.test(stem)) {
    satStyleWording += 2;
  }

  // 5. Distractor Quality (0–100)
  let distractorQuality = 88;
  if (q.format === 'multiple_choice') {
    const wrongKeys = Object.keys(q.options ?? {}).filter((k) => k !== q.correctAnswer);
    const explained = wrongKeys.filter((k) => isNonEmpty(q.distractorExplanations?.[k])).length;
    if (explained === 3) distractorQuality = 95;
    else if (explained >= 2) distractorQuality = 82;
    else if (explained === 1) distractorQuality = 65;
    else distractorQuality = 45;
  } else {
    distractorQuality = 90; // SPR has no distractors; graded on precision + verification
  }

  // 6. Difficulty Accuracy (0–100)
  let difficultyAccuracy = 85;
  const est = q.estimatedSeconds ?? 0;
  if (est >= 40 && est <= 165) difficultyAccuracy += 10;
  else difficultyAccuracy -= 15;
  if (q.difficulty === 'foundations' && OFFICIAL_SAT_DOMAINS.has(q.domainId)) {
    // Allow valid SAT Easy items tagged 'foundations' legacy difficulty (e.g. RW-EXP-001)
    // as long as their learnDifficulty is set cleanly and prompt passes curriculum gate.
    difficultyAccuracy -= 10;
  }

  const cAlign = clampScore(curriculumAlignment);
  const rComp = clampScore(reasoningComplexity);
  const wStyle = clampScore(satStyleWording);
  const dQual = clampScore(distractorQuality);
  const dAcc = clampScore(difficultyAccuracy);
  const aCorr = clampScore(answerCorrectness);

  const passedMandatoryGates =
    aCorr === 100 && cAlign >= 75 && gateFailures.length === 0;

  const overallScore = clampScore(
    cAlign * 0.25 +
      aCorr * 0.25 +
      rComp * 0.15 +
      wStyle * 0.15 +
      dQual * 0.12 +
      dAcc * 0.08,
  );

  return {
    curriculumAlignment: cAlign,
    reasoningComplexity: rComp,
    satStyleWording: wStyle,
    distractorQuality: dQual,
    difficultyAccuracy: dAcc,
    answerCorrectness: aCorr,
    overallScore,
    passedMandatoryGates,
    gateFailures,
  };
}

export function classifyQuestionForSatBank(
  q: QuestionItem & { learnDifficulty?: LearnDifficulty },
): {
  contentClassification: ContentClassification;
  satAlignmentStatus: SatAlignmentStatus;
  satAuthenticityScore: SatAuthenticityScore;
} {
  const score = evaluateSatAuthenticity(q);

  if (
    FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id) ||
    q.domainId === 'foundations_math' ||
    q.subject !== 'math' && q.subject !== 'rw' ||
    q.contentClassification === 'foundations_learning'
  ) {
    return {
      contentClassification: 'foundations_learning',
      satAlignmentStatus: 'foundations_only',
      satAuthenticityScore: score,
    };
  }

  if (q.contentClassification === 'unverified_generated' || q.validationStatus === 'pending_review') {
    return {
      contentClassification: 'unverified_generated',
      satAlignmentStatus: 'needs_revision',
      satAuthenticityScore: score,
    };
  }

  if (q.validationStatus === 'rejected') {
    return {
      contentClassification: 'unverified_generated',
      satAlignmentStatus: 'rejected',
      satAuthenticityScore: score,
    };
  }

  if (score.passedMandatoryGates && score.overallScore >= 78) {
    return {
      contentClassification: 'sat_aligned',
      satAlignmentStatus: 'verified_sat_aligned',
      satAuthenticityScore: score,
    };
  }

  return {
    contentClassification: 'unverified_generated',
    satAlignmentStatus: 'needs_revision',
    satAuthenticityScore: score,
  };
}

export function isEligibleForDefaultSatFeed(q: LearnQuestion | QuestionItem): boolean {
  if (FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id)) return false;
  if (q.contentClassification && q.contentClassification !== 'sat_aligned') return false;
  if (q.satAlignmentStatus && q.satAlignmentStatus !== 'verified_sat_aligned') return false;
  if (!OFFICIAL_SAT_DOMAINS.has(q.domainId)) return false;
  if (q.validationStatus === 'rejected') return false;
  const evaluation = evaluateSatAuthenticity(q);
  return evaluation.passedMandatoryGates && evaluation.overallScore >= 78;
}
