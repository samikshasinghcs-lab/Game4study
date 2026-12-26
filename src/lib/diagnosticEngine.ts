import { DOMAINS } from '../data/curriculum.ts';
import type {
  DiagnosticConfidence,
  DiagnosticDifficultySummary,
  DiagnosticDomainSummary,
  DiagnosticResponseRecord,
  DiagnosticSessionState,
  DiagnosticSnapshot,
  ExamSessionSummary,
  FoundationRecommendation,
  FullExamStage,
  QuestionItem,
} from '../types/sat.ts';
import { evaluateAnswer } from './evaluator.ts';

export const DIAGNOSTIC_STORAGE_KEY = 'sat_quest_full_diag_session_v1';
export const SIMULATOR_STORAGE_KEY = 'sat_quest_full_sim_session_v1';

export const EXAM_MODULE_SPECS = {
  rw1: {
    id: 'rw1' as const,
    label: 'Reading & Writing · Module 1',
    shortLabel: 'RW · Module 1',
    questionCount: 27,
    durationSeconds: 32 * 60,
    targetSecondsPerQuestion: Math.round((32 * 60) / 27),
  },
  rw2: {
    id: 'rw2' as const,
    label: 'Reading & Writing · Module 2',
    shortLabel: 'RW · Module 2',
    questionCount: 27,
    durationSeconds: 32 * 60,
    targetSecondsPerQuestion: Math.round((32 * 60) / 27),
  },
  break: {
    id: 'break' as const,
    label: 'Scheduled Break',
    shortLabel: 'Break',
    questionCount: 0,
    durationSeconds: 10 * 60,
    targetSecondsPerQuestion: 0,
  },
  math1: {
    id: 'math1' as const,
    label: 'Math · Module 1',
    shortLabel: 'Math · Module 1',
    questionCount: 22,
    durationSeconds: 35 * 60,
    targetSecondsPerQuestion: Math.round((35 * 60) / 22),
  },
  math2: {
    id: 'math2' as const,
    label: 'Math · Module 2',
    shortLabel: 'Math · Module 2',
    questionCount: 22,
    durationSeconds: 35 * 60,
    targetSecondsPerQuestion: Math.round((35 * 60) / 22),
  },
} as const;

export const TOTAL_EXAM_QUESTIONS = 98;
export const TOTAL_TESTING_SECONDS =
  EXAM_MODULE_SPECS.rw1.durationSeconds +
  EXAM_MODULE_SPECS.rw2.durationSeconds +
  EXAM_MODULE_SPECS.math1.durationSeconds +
  EXAM_MODULE_SPECS.math2.durationSeconds; // 8040s = 2h 14m

/**
 * Foundations Lab mapping for post-diagnostic prerequisite recommendations ONLY.
 * Foundational modules are never included inside the full SAT diagnostic itself.
 */
const FOUNDATION_RECS_BY_SIGNAL: Record<string, { skillId: string; title: string; domainId: string; reason: string }> = {
  math_algebra: {
    skillId: 'found_signed_ops',
    title: 'Signed Numbers & Multi-Step Equations',
    domainId: 'foundations_math',
    reason: 'Strengthens sign discipline and variable isolation needed across Algebra systems and inequalities.',
  },
  math_advanced: {
    skillId: 'found_exponents_roots',
    title: 'Exponents, Radicals & Factoring Basics',
    domainId: 'foundations_math',
    reason: 'Builds automatic fluency with powers, roots, and algebraic rewriting behind Quadratics and Exponentials.',
  },
  math_data: {
    skillId: 'found_fractions_core',
    title: 'Fractions, Ratios & Proportional Fluency',
    domainId: 'foundations_math',
    reason: 'Sharpens fraction-decimal-percent conversions used in rates, probability tables, and data modeling.',
  },
  math_geometry: {
    skillId: 'found_exponents_roots',
    title: 'Square Roots, Pythagorean & Scaling Ratios',
    domainId: 'foundations_math',
    reason: 'Reinforces radical simplification and proportional scaling used in triangles, circles, and volume.',
  },
  rw_conventions: {
    skillId: 'rw_boundaries',
    title: 'Clause Structure & Punctuation Essentials',
    domainId: 'rw_conventions',
    reason: 'Clarifies independent vs. dependent clauses so punctuation and modifier choices stay effortless.',
  },
  rw_info_ideas: {
    skillId: 'rw_central_ideas',
    title: 'Active Claim & Evidence Reading',
    domainId: 'rw_info_ideas',
    reason: 'Practices spotting core claims and separating supported inferences from plausible traps.',
  },
  rw_craft_structure: {
    skillId: 'rw_words_context',
    title: 'Academic Vocabulary in Context',
    domainId: 'rw_craft_structure',
    reason: 'Builds contextual clue reading to pick precise academic words and map passage structure.',
  },
  rw_expression: {
    skillId: 'rw_transitions',
    title: 'Logical Bridges & Sentence Synthesis',
    domainId: 'rw_expression',
    reason: 'Strengthens contrast, causation, and evidence-selection reasoning across writing tasks.',
  },
};

/**
 * 3-Parameter Logistic (3PL) Item Response Theory probability.
 * Scaling constant D = 1.7 aligns logistic metric with normal ogive.
 */
export function irt3plProbability(theta: number, a: number, b: number, c: number): number {
  const exponent = -1.7 * a * (theta - b);
  // Clamp exponent to guard against floating-point overflow
  const clamped = Math.max(-30, Math.min(30, exponent));
  return c + (1 - c) / (1 + Math.exp(clamped));
}

export interface AbilityEstimate {
  theta: number;
  se: number;
  scaledScore: number;
  marginPoints: number;
  rawCorrect: number;
  rawTotal: number;
}

/**
 * Bayesian Expected A Posteriori (EAP) ability estimation on a 71-point quadrature grid
 * theta in [-3.5, +3.5] with standard normal prior N(0, 1).
 * Unanswered items are treated as incorrect (matching Digital SAT scoring rules).
 */
export function estimateSectionAbilityEAP(
  items: QuestionItem[],
  correctFlags: boolean[],
  options?: { priorMean?: number; priorSd?: number; route?: 'lower' | 'higher' }
): AbilityEstimate {
  const gridMin = -3.5;
  const gridMax = 3.5;
  const gridCount = 71;
  const step = (gridMax - gridMin) / (gridCount - 1);
  const priorMean = options?.priorMean ?? 0;
  const priorSd = options?.priorSd ?? 1;

  const logPosteriors: number[] = [];
  const thetas: number[] = [];

  for (let i = 0; i < gridCount; i++) {
    const theta = gridMin + i * step;
    thetas.push(theta);
    // Gaussian log prior (up to additive constant)
    let logP = -0.5 * Math.pow((theta - priorMean) / priorSd, 2);

    for (let j = 0; j < items.length; j++) {
      const q = items[j];
      const a = q.irtA ?? (q.difficulty === 'advanced' ? 1.25 : q.difficulty === 'medium' ? 1.05 : 0.9);
      const b =
        q.irtB ??
        (q.satDifficulty === 'hard'
          ? 0.9
          : q.satDifficulty === 'easy'
          ? -0.8
          : q.difficulty === 'advanced'
          ? 0.9
          : q.difficulty === 'foundations'
          ? -0.9
          : 0.0);
      const c = q.irtC ?? (q.format === 'multiple_choice' ? 0.25 : 0.0);
      const p = Math.max(1e-6, Math.min(1 - 1e-6, irt3plProbability(theta, a, b, c)));
      logP += correctFlags[j] ? Math.log(p) : Math.log(1 - p);
    }
    logPosteriors.push(logP);
  }

  const maxLog = Math.max(...logPosteriors);
  const weights = logPosteriors.map((lp) => Math.exp(lp - maxLog));
  const sumW = weights.reduce((acc, w) => acc + w, 0) || 1;
  const normalized = weights.map((w) => w / sumW);

  const theta = normalized.reduce((acc, w, idx) => acc + w * thetas[idx], 0);
  const variance = normalized.reduce((acc, w, idx) => acc + w * Math.pow(thetas[idx] - theta, 2), 0);
  const se = Math.sqrt(Math.max(0.04, variance));

  const rawCorrect = correctFlags.filter(Boolean).length;
  const rawTotal = items.length;

  // Map theta [-2.6, +2.6] -> [200, 800] smoothly via scaled linear+logistic anchor, rounded to 10.
  // Anchor: theta = 0 -> ~500, theta = +1.0 -> ~615, theta = +2.0 -> ~730, theta = +2.6 -> 800.
  const rawScaled = 500 + theta * 115;
  // Two-stage adaptive routing ceiling: lower route items cannot reliably measure above ~660
  // because hard discrimination items were not administered.
  const routeCeiling = options?.route === 'lower' ? 660 : 800;
  const clampedScaled = Math.max(200, Math.min(routeCeiling, Math.round(rawScaled / 10) * 10));
  const marginPoints = Math.max(20, Math.min(80, Math.round((se * 115) / 10) * 10));

  return {
    theta: Number(theta.toFixed(3)),
    se: Number(se.toFixed(3)),
    scaledScore: clampedScaled,
    marginPoints,
    rawCorrect,
    rawTotal,
  };
}

/**
 * Defensible two-stage adaptive Module 2 routing rule.
 * Uses full Module 1 item-response ability estimate (never routes from a single item).
 * Routes to 'higher' (Module 2B) when EAP theta >= 0.35 (roughly >= 67% calibrated weighted performance).
 */
export function selectModule2Route(
  module1Items: QuestionItem[],
  answers: Record<string, string>
): { route: 'lower' | 'higher'; theta: number; se: number; correct: number; total: number } {
  if (module1Items.length === 0) {
    return { route: 'lower', theta: 0, se: 1, correct: 0, total: 0 };
  }
  const flags = module1Items.map((q) => {
    const sub = answers[q.id] ?? '';
    return sub.trim() ? evaluateAnswer(q, sub).isCorrect : false;
  });
  const correct = flags.filter(Boolean).length;
  const total = module1Items.length;
  const est = estimateSectionAbilityEAP(module1Items, flags);

  // Guard against tiny test sets: require both reasonable weighted ability and >= 60% raw accuracy
  // (or >= 18/27 RW, >= 15/22 Math, equivalently >= 65% weighted EAP theta >= 0.35).
  const rawPct = total > 0 ? correct / total : 0;
  const route: 'lower' | 'higher' =
    total >= 10 && est.theta >= 0.35 && rawPct >= 0.59
      ? 'higher'
      : total < 10 && rawPct >= 0.67
      ? 'higher'
      : 'lower';

  return { route, theta: est.theta, se: est.se, correct, total };
}

export function getItemSatDifficulty(q: QuestionItem): 'easy' | 'medium' | 'hard' {
  if (q.satDifficulty) return q.satDifficulty;
  if (q.difficulty === 'foundations') return 'easy';
  if (q.difficulty === 'advanced') return 'hard';
  return 'medium';
}

export function scoreFullDiagnostic(params: {
  rwModule1: QuestionItem[];
  rwModule2: QuestionItem[];
  rwRoute: 'lower' | 'higher';
  mathModule1: QuestionItem[];
  mathModule2: QuestionItem[];
  mathRoute: 'lower' | 'higher';
  answers: Record<string, string>;
  timings: Record<string, number>;
  totalDurationSeconds: number;
}): DiagnosticSnapshot {
  const {
    rwModule1,
    rwModule2,
    rwRoute,
    mathModule1,
    mathModule2,
    mathRoute,
    answers,
    timings,
    totalDurationSeconds,
  } = params;

  const evalList = (items: QuestionItem[]): { records: DiagnosticResponseRecord[]; flags: boolean[] } => {
    const records: DiagnosticResponseRecord[] = [];
    const flags: boolean[] = [];
    for (const q of items) {
      const sub = (answers[q.id] ?? '').trim();
      const ev = sub
        ? evaluateAnswer(q, sub)
        : { isCorrect: false, normalizedSubmitted: '', correctAnswer: q.correctAnswer, misconceptionTag: 'unanswered_skipped' as string | null };
      flags.push(ev.isCorrect);
      records.push({
        questionId: q.id,
        submittedAnswer: sub,
        isCorrect: ev.isCorrect,
        responseTimeSeconds: Math.max(0, Math.round(timings[q.id] ?? 0)),
        misconceptionTag: ev.isCorrect ? null : ev.misconceptionTag,
      });
    }
    return { records, flags };
  };

  const rw1Eval = evalList(rwModule1);
  const rw2Eval = evalList(rwModule2);
  const math1Eval = evalList(mathModule1);
  const math2Eval = evalList(mathModule2);

  const rwAllItems = [...rwModule1, ...rwModule2];
  const rwAllFlags = [...rw1Eval.flags, ...rw2Eval.flags];
  const mathAllItems = [...mathModule1, ...mathModule2];
  const mathAllFlags = [...math1Eval.flags, ...math2Eval.flags];

  const rwEst = estimateSectionAbilityEAP(rwAllItems, rwAllFlags, { route: rwRoute });
  const mathEst = estimateSectionAbilityEAP(mathAllItems, mathAllFlags, { route: mathRoute });

  const allItems = [...rwAllItems, ...mathAllItems];
  const allRecords = [
    ...rw1Eval.records,
    ...rw2Eval.records,
    ...math1Eval.records,
    ...math2Eval.records,
  ];
  const recordById = new Map(allRecords.map((r) => [r.questionId, r]));

  const totalQuestions = allItems.length;
  const totalCorrect = allRecords.filter((r) => r.isCorrect).length;
  const unansweredCount = allRecords.filter((r) => !r.submittedAnswer).length;

  const answeredRecords = allRecords.filter((r) => r.submittedAnswer && r.responseTimeSeconds > 0);
  const totalRecordedTime = answeredRecords.reduce((acc, r) => acc + r.responseTimeSeconds, 0);
  const avgSecondsPerQuestion =
    answeredRecords.length > 0
      ? Math.round(totalRecordedTime / answeredRecords.length)
      : totalQuestions > 0
      ? Math.round(totalDurationSeconds / totalQuestions)
      : 0;
  const rapidGuessCount = answeredRecords.filter((r) => r.responseTimeSeconds < 8).length;
  const slowItemCount = answeredRecords.filter((r) => r.responseTimeSeconds > 120).length;

  // Domain summaries across all 8 official SAT domains
  const domainSummaries: DiagnosticDomainSummary[] = [];
  const satDomainOrder = [
    'rw_info_ideas',
    'rw_craft_structure',
    'rw_expression',
    'rw_conventions',
    'math_algebra',
    'math_advanced',
    'math_data',
    'math_geometry',
  ];

  for (const domainId of satDomainOrder) {
    const dItems = allItems.filter((q) => q.domainId === domainId);
    if (dItems.length === 0) continue;
    const domMeta = DOMAINS.find((d) => d.id === domainId);
    const correct = dItems.filter((q) => recordById.get(q.id)?.isCorrect).length;
    const timeSum = dItems.reduce((acc, q) => acc + (recordById.get(q.id)?.responseTimeSeconds ?? 0), 0);
    domainSummaries.push({
      domainId,
      domainName: domMeta?.name ?? domainId,
      subject: domMeta?.subject ?? (domainId.startsWith('math') ? 'math' : 'rw'),
      correct,
      total: dItems.length,
      accuracyPct: Math.round((correct / dItems.length) * 100),
      avgSeconds: Math.round(timeSum / dItems.length),
    });
  }

  // Difficulty breakdown
  const difficultyBreakdown: DiagnosticDifficultySummary[] = (['easy', 'medium', 'hard'] as const).map(
    (level) => {
      const items = allItems.filter((q) => getItemSatDifficulty(q) === level);
      const correct = items.filter((q) => recordById.get(q.id)?.isCorrect).length;
      return {
        difficulty: level,
        correct,
        total: items.length,
        accuracyPct: items.length > 0 ? Math.round((correct / items.length) * 100) : 0,
      };
    }
  );

  const sortedByAccuracy = [...domainSummaries].sort((a, b) => a.accuracyPct - b.accuracyPct);
  const weakestDomains = sortedByAccuracy.filter((d) => d.accuracyPct < 75).slice(0, 4).map((d) => d.domainId);
  if (weakestDomains.length === 0 && sortedByAccuracy.length > 0) {
    weakestDomains.push(...sortedByAccuracy.slice(0, 2).map((d) => d.domainId));
  }
  const strongestDomains = [...domainSummaries]
    .sort((a, b) => b.accuracyPct - a.accuracyPct)
    .filter((d) => d.accuracyPct >= 75)
    .slice(0, 3)
    .map((d) => d.domainId);

  // Priority skills: skills with most misses
  const skillMissMap: Record<string, number> = {};
  for (const q of allItems) {
    if (!recordById.get(q.id)?.isCorrect) {
      skillMissMap[q.skillId] = (skillMissMap[q.skillId] ?? 0) + 1;
    }
  }
  const prioritySkills = Object.entries(skillMissMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([skillId]) => skillId);

  // Top misconceptions
  const miscCounts: Record<string, number> = {};
  for (const r of allRecords) {
    if (!r.isCorrect && r.misconceptionTag) {
      miscCounts[r.misconceptionTag] = (miscCounts[r.misconceptionTag] ?? 0) + 1;
    }
  }
  const topMisconceptions = Object.entries(miscCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([tag, count]) => ({ tag, count }));

  // Post-diagnostic Foundations Lab recommendations (only when real gaps appear)
  const foundationsRecommendations: FoundationRecommendation[] = [];
  const seenSkillIds = new Set<string>();
  const easyAccuracy = difficultyBreakdown.find((d) => d.difficulty === 'easy')?.accuracyPct ?? 100;

  for (const dom of sortedByAccuracy) {
    if (dom.accuracyPct < 65 || (easyAccuracy < 65 && dom.accuracyPct < 75)) {
      const rec = FOUNDATION_RECS_BY_SIGNAL[dom.domainId];
      if (rec && !seenSkillIds.has(rec.skillId)) {
        seenSkillIds.add(rec.skillId);
        foundationsRecommendations.push({
          ...rec,
          reason: `${dom.domainName} was ${dom.accuracyPct}%. ${rec.reason}`,
        });
      }
    }
  }

  // Confidence reflects total length & combined SE
  const combinedSe = Math.sqrt(Math.pow(rwEst.se, 2) + Math.pow(mathEst.se, 2));
  const confidenceMargin = Math.max(40, Math.min(120, Math.round((combinedSe * 115) / 10) * 10));
  const confidenceLevel: DiagnosticConfidence =
    totalQuestions >= 90 && unansweredCount <= 10 && rapidGuessCount <= 8
      ? 'medium'
      : 'low';

  const rw1Correct = rw1Eval.flags.filter(Boolean).length;
  const rw2Correct = rw2Eval.flags.filter(Boolean).length;
  const math1Correct = math1Eval.flags.filter(Boolean).length;
  const math2Correct = math2Eval.flags.filter(Boolean).length;

  return {
    id: `diag_full_${Date.now()}`,
    takenAt: new Date().toISOString(),
    estimatedTotalScore: rwEst.scaledScore + mathEst.scaledScore,
    estimatedMathScore: mathEst.scaledScore,
    estimatedRwScore: rwEst.scaledScore,
    confidenceLevel,
    confidenceMargin,
    totalQuestions,
    totalCorrect,
    avgSecondsPerQuestion,
    rapidGuessCount,
    slowItemCount,
    domainSummaries,
    strongestDomains,
    weakestDomains,
    prioritySkills,
    topMisconceptions,
    isFullLength: totalQuestions >= 90,
    unansweredCount,
    rwModule1Correct: rw1Correct,
    rwModule1Total: rwModule1.length,
    rwModule2Route: rwRoute,
    rwModule2Correct: rw2Correct,
    rwModule2Total: rwModule2.length,
    rwTheta: rwEst.theta,
    rwSe: rwEst.se,
    mathModule1Correct: math1Correct,
    mathModule1Total: mathModule1.length,
    mathModule2Route: mathRoute,
    mathModule2Correct: math2Correct,
    mathModule2Total: mathModule2.length,
    mathTheta: mathEst.theta,
    mathSe: mathEst.se,
    totalDurationSeconds,
    difficultyBreakdown,
    foundationsRecommendations,
    methodologyNote:
      'Estimated via a two-stage adaptive Bayesian EAP Item Response Theory (3PL) model using SAT QUEST’s original item parameters (discrimination a, difficulty b, guessing c = 0.25 for MCQ / 0.0 for SPR). Module 2 routing uses full Module 1 ability estimation rather than single-item branching.',
    honestNote:
      'Because these are original SAT-style questions that have not been statistically equated against a national test-taking cohort, treat this score (± margin) as a directional practice baseline — not an official College Board score.',
    bluebookNote:
      'For an officially equated benchmark, take a full-length practice test inside College Board’s free Bluebook app and compare domain patterns side by side.',
    responseRecords: allRecords,
  };
}

export function snapshotToExamSummary(
  snapshot: DiagnosticSnapshot,
  runNumber: number
): ExamSessionSummary {
  const domainBreakdown: Record<string, { correct: number; total: number }> = {};
  for (const d of snapshot.domainSummaries) {
    domainBreakdown[d.domainId] = { correct: d.correct, total: d.total };
  }
  return {
    id: `exam_${Date.now()}`,
    title: `Digital SAT Full Adaptive Run #${runNumber}`,
    rwModule1Correct: snapshot.rwModule1Correct ?? 0,
    rwModule1Total: snapshot.rwModule1Total ?? 27,
    rwModule2Route: snapshot.rwModule2Route === 'lower' ? 'lower' : 'higher',
    rwModule2Correct: snapshot.rwModule2Correct ?? 0,
    rwModule2Total: snapshot.rwModule2Total ?? 27,
    rwEstimatedScore: snapshot.estimatedRwScore,
    mathModule1Correct: snapshot.mathModule1Correct ?? 0,
    mathModule1Total: snapshot.mathModule1Total ?? 22,
    mathModule2Route: snapshot.mathModule2Route === 'lower' ? 'lower' : 'higher',
    mathModule2Correct: snapshot.mathModule2Correct ?? 0,
    mathModule2Total: snapshot.mathModule2Total ?? 22,
    mathEstimatedScore: snapshot.estimatedMathScore,
    totalEstimatedScore: snapshot.estimatedTotalScore,
    totalDurationSeconds: snapshot.totalDurationSeconds ?? 0,
    completedAt: snapshot.takenAt,
    disclaimer:
      'Practice estimate from SAT QUEST’s original 98-question adaptive IRT model — not an official College Board equated score.',
    domainBreakdown,
    isFullLength: snapshot.isFullLength,
    rwTheta: snapshot.rwTheta,
    rwSe: snapshot.rwSe,
    mathTheta: snapshot.mathTheta,
    mathSe: snapshot.mathSe,
    unansweredCount: snapshot.unansweredCount,
  };
}

/**
 * Pure recursive-descent arithmetic evaluator (zero eval / zero Function constructor).
 * Supports +, -, *, /, ^, parentheses, unary minus, decimals, sqrt().
 */
export function evaluateSafeArithmetic(rawExpr: string): string {
  const expr = rawExpr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');
  if (!expr) return '';
  if (!/^[0-9+\-*/^().sqrt]+$/i.test(expr)) return 'Error';

  let pos = 0;

  const peek = () => expr[pos] ?? '';
  const consume = () => expr[pos++] ?? '';

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parsePower();
      if (op === '/') {
        if (right === 0) return NaN;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    if (expr.slice(pos, pos + 4).toLowerCase() === 'sqrt') {
      pos += 4;
      if (peek() === '(') {
        consume();
        const val = parseExpression();
        if (consume() !== ')') return NaN;
        return val < 0 ? NaN : Math.sqrt(val);
      }
      const val = parseUnary();
      return val < 0 ? NaN : Math.sqrt(val);
    }
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') return NaN;
      return val;
    }
    const start = pos;
    let hasDot = false;
    while (/[0-9.]/.test(peek())) {
      if (peek() === '.') {
        if (hasDot) return NaN;
        hasDot = true;
      }
      pos++;
    }
    if (pos === start) return NaN;
    return Number(expr.slice(start, pos));
  }

  const result = parseExpression();
  if (pos !== expr.length || !Number.isFinite(result)) return 'Error';
  // Clean floating noise like 0.30000000000000004
  const rounded = Number(result.toPrecision(12));
  return String(rounded);
}

/**
 * Timestamp-anchored remaining seconds helper so refreshing never loses or resets timer accuracy.
 */
export function computeRemainingSeconds(moduleEndsAtMs: number, nowMs: number = Date.now()): number {
  return Math.max(0, Math.ceil((moduleEndsAtMs - nowMs) / 1000));
}

export function createInitialExamSession(params: {
  mode: 'diagnostic' | 'simulator';
  rwModule1QuestionIds: string[];
  mathModule1QuestionIds: string[];
  nowMs?: number;
}): DiagnosticSessionState {
  const nowMs = params.nowMs ?? Date.now();
  return {
    version: 1,
    mode: params.mode,
    stage: 'rw1',
    questionIndex: 0,
    rwRoute: 'lower',
    mathRoute: 'lower',
    rwModule1QuestionIds: params.rwModule1QuestionIds,
    rwModule2QuestionIds: [],
    mathModule1QuestionIds: params.mathModule1QuestionIds,
    mathModule2QuestionIds: [],
    answers: {},
    flagged: {},
    timings: {},
    moduleEndsAtMs: nowMs + EXAM_MODULE_SPECS.rw1.durationSeconds * 1000,
    moduleElapsedBeforePauseSec: 0,
    totalTestingSeconds: 0,
    startedAt: new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString(),
  };
}

export function getStageStorageKey(mode: 'diagnostic' | 'simulator'): string {
  return mode === 'diagnostic' ? DIAGNOSTIC_STORAGE_KEY : SIMULATOR_STORAGE_KEY;
}

export function saveExamSession(session: DiagnosticSessionState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(getStageStorageKey(session.mode), JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadExamSession(mode: 'diagnostic' | 'simulator'): DiagnosticSessionState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(getStageStorageKey(mode));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DiagnosticSessionState;
    if (parsed?.version !== 1 || !parsed.stage || !Array.isArray(parsed.rwModule1QuestionIds)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearExamSession(mode: 'diagnostic' | 'simulator'): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(getStageStorageKey(mode));
  } catch {
    // Ignore
  }
}

export function getNextModuleDuration(stage: FullExamStage): number {
  if (stage === 'rw1') return EXAM_MODULE_SPECS.rw1.durationSeconds;
  if (stage === 'rw2') return EXAM_MODULE_SPECS.rw2.durationSeconds;
  if (stage === 'break') return EXAM_MODULE_SPECS.break.durationSeconds;
  if (stage === 'math1') return EXAM_MODULE_SPECS.math1.durationSeconds;
  if (stage === 'math2') return EXAM_MODULE_SPECS.math2.durationSeconds;
  return 0;
}
