import { DOMAINS, PREREQUISITES, SKILLS } from '../data/curriculum.ts';
import type {
  DailyStudyBlock,
  DiagnosticConfidence,
  DiagnosticDomainSummary,
  DiagnosticSnapshot,
  FeasibilityAssessment,
  FeasibilityLevel,
  GeneratedStudyPlan,
  MonthlyMilestone,
  QuestionItem,
  SkillMasteryRecord,
  SkillProgressionStep,
  StudyPlanRevision,
  StudyWeek,
} from '../types/sat.ts';

export interface DomainWorldTheme {
  domainId: string;
  worldName: string;
  tagline: string;
  bgClass: string;
  surfaceTint: string;
  accentHex: string;
  softHex: string;
  deepTextHex: string;
  borderHex: string;
  iconKey: 'sprout' | 'castle' | 'telescope' | 'compass' | 'flower' | 'book' | 'feather' | 'quill' | 'crown';
}

export const DOMAIN_WORLDS: Record<string, DomainWorldTheme> = {
  foundations_math: {
    domainId: 'foundations_math',
    worldName: 'Foundations Meadow',
    tagline: 'Fractions, signs & warm number roots',
    bgClass: 'bg-[#E6FBF3]',
    surfaceTint: '#E6FBF3',
    accentHex: '#15805D',
    softHex: '#CCF5E5',
    deepTextHex: '#0F4C3A',
    borderHex: '#9ADEC5',
    iconKey: 'sprout',
  },
  math_algebra: {
    domainId: 'math_algebra',
    worldName: 'Algebra Kingdom',
    tagline: 'Lines, balances & equation quests',
    bgClass: 'bg-[#E8F4FF]',
    surfaceTint: '#E8F4FF',
    accentHex: '#2563EB',
    softHex: '#D0E8FF',
    deepTextHex: '#1A3A78',
    borderHex: '#9FC8FA',
    iconKey: 'castle',
  },
  math_advanced: {
    domainId: 'math_advanced',
    worldName: 'Advanced Math Observatory',
    tagline: 'Parabolas, powers & curving stars',
    bgClass: 'bg-[#F0EBFF]',
    surfaceTint: '#F0EBFF',
    accentHex: '#6344C6',
    softHex: '#E0D6FE',
    deepTextHex: '#352275',
    borderHex: '#C2B1FA',
    iconKey: 'telescope',
  },
  math_data: {
    domainId: 'math_data',
    worldName: 'Data Detective Town',
    tagline: 'Tables, odds & clue-hunting charts',
    bgClass: 'bg-[#FFF7D6]',
    surfaceTint: '#FFF7D6',
    accentHex: '#B4690E',
    softHex: '#FCECAE',
    deepTextHex: '#5C3806',
    borderHex: '#F3D27A',
    iconKey: 'compass',
  },
  math_geometry: {
    domainId: 'math_geometry',
    worldName: 'Geometry Garden',
    tagline: 'Triangles, circles & sunny angles',
    bgClass: 'bg-[#E7F9F4]',
    surfaceTint: '#E7F9F4',
    accentHex: '#0F7B78',
    softHex: '#C8F0E5',
    deepTextHex: '#0D4A49',
    borderHex: '#8ED6C4',
    iconKey: 'flower',
  },
  rw_info_ideas: {
    domainId: 'rw_info_ideas',
    worldName: 'Reading Library',
    tagline: 'Main ideas, clues & quiet evidence',
    bgClass: 'bg-[#FFECE4]',
    surfaceTint: '#FFECE4',
    accentHex: '#C24D2C',
    softHex: '#FDD6C5',
    deepTextHex: '#6B2714',
    borderHex: '#F5B096',
    iconKey: 'book',
  },
  rw_craft_structure: {
    domainId: 'rw_craft_structure',
    worldName: 'Craft Courtyard',
    tagline: 'Word shades, purpose & paired texts',
    bgClass: 'bg-[#FCE8F2]',
    surfaceTint: '#FCE8F2',
    accentHex: '#B8336F',
    softHex: '#F8CEE2',
    deepTextHex: '#66183D',
    borderHex: '#F0A4C8',
    iconKey: 'feather',
  },
  rw_expression: {
    domainId: 'rw_expression',
    worldName: 'Writing Studio',
    tagline: 'Transitions & sharp note synthesis',
    bgClass: 'bg-[#FFF2DE]',
    surfaceTint: '#FFF2DE',
    accentHex: '#B85A17',
    softHex: '#FDE0B6',
    deepTextHex: '#632E08',
    borderHex: '#F5C484',
    iconKey: 'quill',
  },
  rw_conventions: {
    domainId: 'rw_conventions',
    worldName: 'Grammar Castle',
    tagline: 'Clauses, punctuation & clean sense',
    bgClass: 'bg-[#EDE9FE]',
    surfaceTint: '#EDE9FE',
    accentHex: '#5046C7',
    softHex: '#DBD3FC',
    deepTextHex: '#2C2473',
    borderHex: '#B8ADF5',
    iconKey: 'crown',
  },
};

export function getDomainWorld(domainId: string): DomainWorldTheme {
  return DOMAIN_WORLDS[domainId] ?? DOMAIN_WORLDS.math_algebra;
}

export const TARGET_SCORE_PRESETS = [
  { score: 1600, label: 'Perfect score' },
  { score: 1550, label: 'Elite' },
  { score: 1500, label: 'Highly competitive' },
  { score: 1450, label: 'Excellent' },
  { score: 1400, label: 'Strong' },
  { score: 1350, label: 'Competitive' },
];

export const TIMELINE_PRESETS_MONTHS = [1, 2, 3, 4, 5, 6, 9, 12];

export const DAILY_MINUTES_PRESETS = [
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 hr' },
  { minutes: 120, label: '2 hr' },
  { minutes: 180, label: '3 hr' },
  { minutes: 240, label: '4 hr' },
];

export function clampTargetScore(value: number): number {
  if (!Number.isFinite(value)) return 1450;
  return Math.max(400, Math.min(1600, Math.round(value)));
}

export function splitTargetScore(
  targetTotal: number,
  baselineMath = 520,
  baselineRw = 540
): { targetTotal: number; targetMath: number; targetRw: number } {
  const clamped = clampTargetScore(targetTotal);
  if (clamped === 1600) return { targetTotal: 1600, targetMath: 800, targetRw: 800 };
  if (clamped === 400) return { targetTotal: 400, targetMath: 200, targetRw: 200 };

  const baseSum = Math.max(400, baselineMath + baselineRw);
  const delta = clamped - baseSum;
  // Slightly favor raising whichever section currently has more headroom
  const mathHeadroom = Math.max(10, 800 - baselineMath);
  const rwHeadroom = Math.max(10, 800 - baselineRw);
  const mathShare = delta >= 0 ? mathHeadroom / (mathHeadroom + rwHeadroom) : baselineMath / baseSum;

  let targetMath = Math.round((baselineMath + delta * mathShare) / 10) * 10;
  targetMath = Math.max(200, Math.min(800, targetMath));
  let targetRw = clamped - targetMath;
  if (targetRw > 800) {
    targetMath += targetRw - 800;
    targetRw = 800;
  } else if (targetRw < 200) {
    targetMath -= 200 - targetRw;
    targetRw = 200;
  }
  targetMath = Math.max(200, Math.min(800, targetMath));
  targetRw = Math.max(200, Math.min(800, clamped - targetMath));

  return { targetTotal: targetMath + targetRw, targetMath, targetRw };
}

export interface DiagnosticResponseRecord {
  questionId: string;
  isCorrect: boolean;
  responseTimeSeconds: number;
  misconceptionTag: string | null;
}

export function analyzeDiagnosticResults(params: {
  responses: DiagnosticResponseRecord[];
  questions: QuestionItem[];
  takenAt?: string;
}): DiagnosticSnapshot {
  const takenAt = params.takenAt ?? new Date().toISOString();
  const qMap = new Map(params.questions.map((q) => [q.id, q]));

  let mathCorrect = 0;
  let mathTotal = 0;
  let rwCorrect = 0;
  let rwTotal = 0;
  let totalTime = 0;
  let rapidGuessCount = 0;
  let slowItemCount = 0;

  const domainAcc: Record<string, { correct: number; total: number; time: number }> = {};
  const skillAcc: Record<string, { correct: number; total: number }> = {};
  const miscCount: Record<string, number> = {};

  for (const r of params.responses) {
    const q = qMap.get(r.questionId);
    if (!q) continue;

    const secs = Math.max(1, Math.round(r.responseTimeSeconds || 0));
    totalTime += secs;
    if (secs < 8) rapidGuessCount += 1;
    if (secs > 120) slowItemCount += 1;

    if (q.subject === 'math') {
      mathTotal += 1;
      if (r.isCorrect) mathCorrect += 1;
    } else {
      rwTotal += 1;
      if (r.isCorrect) rwCorrect += 1;
    }

    if (!domainAcc[q.domainId]) domainAcc[q.domainId] = { correct: 0, total: 0, time: 0 };
    domainAcc[q.domainId].total += 1;
    domainAcc[q.domainId].time += secs;
    if (r.isCorrect) domainAcc[q.domainId].correct += 1;

    if (!skillAcc[q.skillId]) skillAcc[q.skillId] = { correct: 0, total: 0 };
    skillAcc[q.skillId].total += 1;
    if (r.isCorrect) skillAcc[q.skillId].correct += 1;

    if (!r.isCorrect && r.misconceptionTag) {
      miscCount[r.misconceptionTag] = (miscCount[r.misconceptionTag] ?? 0) + 1;
    }
  }

  const totalQuestions = mathTotal + rwTotal;
  const totalCorrect = mathCorrect + rwCorrect;

  // Conservative practice estimate (never assumes raw % = official score equating)
  const estimateFromCounts = (correct: number, total: number, fallback: number) => {
    if (total <= 0) return fallback;
    const ratio = correct / total;
    // Slightly pull extremes toward center because short diagnostics have wider variance
    const smoothed = ratio * 0.85 + 0.5 * 0.15;
    const score = 260 + smoothed * 490;
    return Math.max(200, Math.min(800, Math.round(score / 10) * 10));
  };

  const estimatedMathScore = estimateFromCounts(mathCorrect, mathTotal, 500);
  const estimatedRwScore = estimateFromCounts(rwCorrect, rwTotal, 510);
  const estimatedTotalScore = estimatedMathScore + estimatedRwScore;

  // Confidence level based explicitly on sample size & guessing rate
  let confidenceLevel: DiagnosticConfidence = 'low';
  let confidenceMargin = 110;
  if (totalQuestions >= 16 && rapidGuessCount <= 2) {
    confidenceLevel = 'high';
    confidenceMargin = 55;
  } else if (totalQuestions >= 9 && rapidGuessCount <= Math.ceil(totalQuestions * 0.25)) {
    confidenceLevel = 'medium';
    confidenceMargin = 80;
  }

  const domainSummaries: DiagnosticDomainSummary[] = Object.entries(domainAcc)
    .map(([domainId, agg]) => {
      const dom = DOMAINS.find((d) => d.id === domainId);
      return {
        domainId,
        domainName: dom?.shortName ?? domainId,
        subject: dom?.subject ?? 'math',
        correct: agg.correct,
        total: agg.total,
        accuracyPct: Math.round((agg.correct / Math.max(1, agg.total)) * 100),
        avgSeconds: Math.round(agg.time / Math.max(1, agg.total)),
      };
    })
    .sort((a, b) => a.accuracyPct - b.accuracyPct);

  const weakestDomains = domainSummaries.filter((d) => d.accuracyPct < 70).map((d) => d.domainId);
  const strongestDomains = [...domainSummaries]
    .sort((a, b) => b.accuracyPct - a.accuracyPct)
    .filter((d) => d.accuracyPct >= 70)
    .map((d) => d.domainId);

  const prioritySkills = Object.entries(skillAcc)
    .filter(([, agg]) => agg.correct / Math.max(1, agg.total) < 0.7)
    .map(([skillId]) => skillId);

  // If math foundations missed, ensure prerequisites are surfaced early
  if (prioritySkills.includes('alg_linear_equations') && !prioritySkills.includes('found_fractions_core')) {
    prioritySkills.unshift('found_fractions_core');
  }

  const topMisconceptions = Object.entries(miscCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([tag, count]) => ({ tag, count }));

  return {
    id: `diag_snap_${Date.parse(takenAt) || Date.now()}`,
    takenAt,
    estimatedTotalScore,
    estimatedMathScore,
    estimatedRwScore,
    confidenceLevel,
    confidenceMargin,
    totalQuestions,
    totalCorrect,
    avgSecondsPerQuestion: totalQuestions > 0 ? Math.round(totalTime / totalQuestions) : 0,
    rapidGuessCount,
    slowItemCount,
    domainSummaries,
    strongestDomains,
    weakestDomains: weakestDomains.length > 0 ? weakestDomains : domainSummaries.slice(0, 2).map((d) => d.domainId),
    prioritySkills,
    topMisconceptions,
    honestNote:
      'This is an estimated diagnostic score for study planning only — not an official College Board score. Real Digital SAT scoring uses adaptive module difficulty and statistical equating.',
    bluebookNote:
      'For the most reliable official benchmark, we also recommend taking a free full-length practice test in the College Board Bluebook app.',
  };
}

export function assessFeasibility(params: {
  currentScore: number;
  targetScore: number;
  timelineWeeks: number;
  dailyMinutes: number;
}): FeasibilityAssessment {
  const weeks = Math.max(1, Math.min(52, Math.round(params.timelineWeeks)));
  const dailyMinutes = Math.max(15, Math.min(480, Math.round(params.dailyMinutes)));
  const scoreGap = Math.max(0, params.targetScore - params.currentScore);
  // Assume ~6 study days/week to protect rest and prevent burnout
  const studyDaysPerWeek = dailyMinutes >= 180 ? 6 : 5;
  const totalStudyHours = Math.round((weeks * studyDaysPerWeek * dailyMinutes) / 60);

  // Conservative rule of thumb for planning honesty (NOT a guarantee!):
  // roughly 1 hour per 2.2 points gained near middle range, harder near 1500+
  const difficultyFactor = params.targetScore >= 1520 ? 1.35 : params.targetScore >= 1400 ? 1.15 : 1.0;
  const hoursNeededConservative = scoreGap === 0 ? 0 : Math.round((scoreGap / 2.2) * difficultyFactor);

  let level: FeasibilityLevel = 'realistic';
  let headline = 'A well-paced, achievable plan';
  let explanation = `With about ${totalStudyHours} focused study hours across ${weeks} weeks (${dailyMinutes} min/day), you have enough breathing room to build genuine understanding, review mistakes, and run timed mock exams.`;
  let recommendation = 'Stick to steady daily blocks, keep one rest day per week, and revisit your baseline after your first full practice exam.';

  if (scoreGap === 0) {
    level = 'realistic';
    headline = 'Focus on locking in consistency';
    explanation = `Your estimated starting score is already at or above your ${params.targetScore} goal. We'll focus on closing remaining blind spots and building calm test-day accuracy.`;
    recommendation = 'Use shorter timed practice sets and periodic full mock tests to keep your skills sharp.';
  } else if (weeks <= 4 && scoreGap >= 300) {
    level = 'extreme';
    headline = 'Very ambitious timeline — please read honestly';
    explanation = `Raising an estimated ${params.currentScore} to ${params.targetScore} (+${scoreGap} pts) in ${weeks} weeks with ~${totalStudyHours} study hours is extremely ambitious and cannot be guaranteed. Meaningful SAT growth usually takes steady conceptual rebuilding rather than cramming.`;
    recommendation = 'You can still follow this sprint focusing strictly on the highest-yield skills, or adjust your timeline anytime if you want a calmer pace.';
  } else if (totalStudyHours < hoursNeededConservative * 0.55) {
    level = 'very_ambitious';
    headline = 'Ambitious target for this timeframe';
    explanation = `A +${scoreGap} point jump typically benefits from roughly ${hoursNeededConservative}+ hours of deep practice, while this schedule fits about ${totalStudyHours} hours. We'll prioritize your highest-impact gaps first, though hitting ${params.targetScore} on this timeline isn't guaranteed.`;
    recommendation = 'Pair every short session with focused error review, and consider adding extra weeks or checking in with a Bluebook test halfway through.';
  } else if (totalStudyHours < hoursNeededConservative * 0.85) {
    level = 'ambitious';
    headline = 'Challenging but within reach with focus';
    explanation = `Aiming for +${scoreGap} points in ${weeks} weeks (~${totalStudyHours} hrs) will take consistent effort and honest mistake analysis, especially near the higher score bands.`;
    recommendation = 'Prioritize understanding why an answer works before moving on to speed drills.';
  }

  return {
    level,
    scoreGap,
    totalStudyHours,
    hoursNeededConservative,
    headline,
    explanation,
    recommendation,
  };
}

export function buildDailySchedule(dailyMinutes: number): DailyStudyBlock[] {
  const mins = Math.max(15, Math.min(480, Math.round(dailyMinutes)));
  if (mins <= 35) {
    const lesson = Math.round(mins * 0.35);
    const challenge = Math.round(mins * 0.3);
    const review = Math.max(5, mins - lesson - challenge);
    return [
      { label: 'Concept Lesson', minutes: lesson, activityType: 'lesson', description: 'Study one official SAT topic in Learn with worked examples.' },
      { label: 'Daily Hard Challenge', minutes: challenge, activityType: 'daily_challenge', description: 'Tackle today’s date-seeded Hard/Very Hard SAT mini-set.' },
      { label: 'Error Review', minutes: review, activityType: 'review', description: 'Check explanations and note recurring misconceptions.' },
    ];
  }
  if (mins <= 75) {
    const lesson = Math.round(mins * 0.28);
    const practice = Math.round(mins * 0.32);
    const challenge = Math.round(mins * 0.2);
    const review = Math.max(8, mins - lesson - practice - challenge);
    return [
      { label: 'Structured Learn', minutes: lesson, activityType: 'lesson', description: 'Build one official skill across Easy → Hard with strategies.' },
      { label: 'Dedicated Drill', minutes: practice, activityType: 'practice', description: 'Practice fresh non-Learn questions in Weakness or Topic Drill.' },
      { label: 'Daily Hard Challenge', minutes: challenge, activityType: 'daily_challenge', description: 'Complete today’s rotating Hard & Very Hard SAT set.' },
      { label: 'Mistake Check', minutes: review, activityType: 'review', description: 'Log slips and inspect weak domains in your Plan.' },
    ];
  }
  const lesson = Math.round(mins * 0.22);
  const practice = Math.round(mins * 0.26);
  const challenge = Math.round(mins * 0.16);
  const mock = Math.round(mins * 0.24);
  const review = Math.max(10, mins - lesson - practice - challenge - mock);
  return [
    { label: 'Structured Learn', minutes: lesson, activityType: 'lesson', description: 'Deep topic study across all 4 difficulty levels.' },
    { label: 'Dedicated Drill', minutes: practice, activityType: 'practice', description: 'Adaptive, Mixed Math/RW, or Hard SAT drill session.' },
    { label: 'Daily Hard Challenge', minutes: challenge, activityType: 'daily_challenge', description: 'Fresh daily Hard/Very Hard cross-domain challenge.' },
    { label: 'Daily Mock Exam', minutes: mock, activityType: 'mock_exam', description: 'Run a timed adaptive Digital SAT module or full daily mock.' },
    { label: 'Error & Delta Review', minutes: review, activityType: 'review', description: 'Track score deltas, pacing, and misconception patterns.' },
  ];
}

export function buildSkillProgression(params: {
  prioritySkills: string[];
  masteryMap: Record<string, SkillMasteryRecord>;
}): SkillProgressionStep[] {
  const prioritySet = new Set(params.prioritySkills);
  const needed = new Set<string>();

  // Always include foundational prerequisites for any priority skill
  for (const sId of prioritySet) {
    needed.add(sId);
    for (const edge of PREREQUISITES) {
      if (edge.skillId === sId) needed.add(edge.prerequisiteSkillId);
    }
  }

  const ordered = [...SKILLS].sort((a, b) => {
    const scoreA = params.masteryMap[a.id]?.score ?? (prioritySet.has(a.id) ? 20 : 50);
    const scoreB = params.masteryMap[b.id]?.score ?? (prioritySet.has(b.id) ? 20 : 50);
    const tier = (skill: typeof a) => {
      if (skill.subject === 'foundations' && (needed.has(skill.id) || scoreA < 60)) return 0;
      if (prioritySet.has(skill.id)) return 1;
      if (skill.isOfficialSat) return 2;
      return 3;
    };
    const tA = tier(a);
    const tB = tier(b);
    if (tA !== tB) return tA - tB;
    if (scoreA !== scoreB) return scoreA - scoreB;
    return a.orderIndex - b.orderIndex;
  });

  return ordered.map((s, idx) => {
    const prereqs = PREREQUISITES.filter((e) => e.skillId === s.id).map((e) => e.prerequisiteSkillId);
    const masteryScore = params.masteryMap[s.id]?.score;
    const isFoundation = s.subject === 'foundations';
    const isPriority = prioritySet.has(s.id);
    const priority: SkillProgressionStep['priority'] = isFoundation
      ? 'foundation'
      : isPriority
      ? 'priority_gap'
      : masteryScore && masteryScore >= 75
      ? 'stretch'
      : 'core';
    const reason = isFoundation
      ? 'Builds core intuition needed before higher-level SAT problems.'
      : isPriority
      ? 'Flagged as a high-impact gap in your diagnostic snapshot.'
      : masteryScore && masteryScore >= 75
      ? 'Already steady — maintain with periodic spaced review and harder items.'
      : 'Core official Digital SAT skill sequenced after its prerequisites.';

    return {
      order: idx + 1,
      skillId: s.id,
      skillName: s.name,
      domainId: s.domainId,
      reason,
      priority,
      prerequisites: prereqs,
    };
  });
}

export function generatePersonalizedStudyPlan(params: {
  baselineMath: number;
  baselineRw: number;
  targetScore: number;
  timelineWeeks: number;
  dailyMinutes: number;
  weakestDomains?: string[];
  prioritySkills?: string[];
  masteryMap?: Record<string, SkillMasteryRecord>;
  reason?: string;
  createdAt?: string;
}): GeneratedStudyPlan {
  const createdAt = params.createdAt ?? new Date().toISOString();
  const timelineWeeks = Math.max(1, Math.min(52, Math.round(params.timelineWeeks)));
  const dailyMinutes = Math.max(15, Math.min(480, Math.round(params.dailyMinutes)));
  const baselineTotal = params.baselineMath + params.baselineRw;
  const targets = splitTargetScore(params.targetScore, params.baselineMath, params.baselineRw);
  const feasibility = assessFeasibility({
    currentScore: baselineTotal,
    targetScore: targets.targetTotal,
    timelineWeeks,
    dailyMinutes,
  });

  const skillProgression = buildSkillProgression({
    prioritySkills: params.prioritySkills ?? [],
    masteryMap: params.masteryMap ?? {},
  });

  const weakDomainOrder = params.weakestDomains?.length
    ? params.weakestDomains
    : ['foundations_math', 'math_algebra', 'rw_conventions', 'rw_info_ideas'];

  const allDomainIds = [
    ...weakDomainOrder,
    ...DOMAINS.map((d) => d.id).filter((id) => !weakDomainOrder.includes(id)),
  ];

  // Overall phase allocation scaling smoothly to any timeline (1 to 52 weeks)
  const phaseSpecs = [
    { title: 'Foundations & Priority Gaps', goal: 'Rebuild prerequisite confidence and close the highest-impact gaps from your diagnostic.' },
    { title: 'Core Curriculum Mastery', goal: 'Cover every official Digital SAT domain using Signal & Response strategies.' },
    { title: 'Timed Practice & Mixed Sets', goal: 'Combine accuracy with steady module pacing and active error review.' },
    { title: 'Dress Rehearsals & Calm Polish', goal: 'Take modular/Bluebook simulations, review lightly, and arrive rested.' },
  ];

  const overallPhases = phaseSpecs.map((p, idx) => {
    const startW = Math.max(1, Math.floor((idx * timelineWeeks) / 4) + 1);
    const endW = Math.max(startW, Math.floor(((idx + 1) * timelineWeeks) / 4));
    const weeksLabel =
      timelineWeeks < 4
        ? `Sprint stage ${idx + 1}`
        : startW === endW
        ? `Week ${startW}`
        : `Weeks ${startW}–${endW}`;
    return { phaseIndex: idx + 1, title: p.title, weeksLabel, goal: p.goal };
  });

  const totalMonths = Math.max(1, Math.ceil(timelineWeeks / 4));
  const monthlyMilestones: MonthlyMilestone[] = Array.from({ length: totalMonths }, (_, mIdx) => {
    const monthNumber = mIdx + 1;
    const focusDomains = allDomainIds.slice((mIdx * 2) % allDomainIds.length, ((mIdx * 2) % allDomainIds.length) + 2);
    const domainNames = focusDomains.map((id) => DOMAINS.find((d) => d.id === id)?.shortName ?? id).join(' & ');
    return {
      monthNumber,
      label: `Month ${monthNumber}`,
      focusSummary:
        monthNumber === 1
          ? `Foundations & ${domainNames}`
          : monthNumber === totalMonths
          ? `Mock review, weak-spot polish & test-day calm`
          : `Deepen ${domainNames} + spaced review`,
      targetSkillsCount: Math.max(2, Math.round(SKILLS.length / totalMonths)),
      checkpoint:
        monthNumber === totalMonths
          ? 'Full Bluebook or modular simulation + calm debrief'
          : `Checkpoint quiz after Week ${Math.min(timelineWeeks, monthNumber * 4)}`,
    };
  });

  const weeklyPlan: StudyWeek[] = Array.from({ length: timelineWeeks }, (_, idx) => {
    const weekNumber = idx + 1;
    const monthNumber = Math.min(totalMonths, Math.floor(idx / 4) + 1);
    const phaseIdx = Math.min(3, Math.floor((idx / timelineWeeks) * 4));
    const d1 = allDomainIds[(idx * 2) % allDomainIds.length];
    const d2 = allDomainIds[(idx * 2 + 1) % allDomainIds.length];
    const sliceStart = (idx * 2) % Math.max(1, skillProgression.length - 1);
    const recSkills = skillProgression.slice(sliceStart, sliceStart + 2).map((s) => s.skillId);
    const d1Name = DOMAINS.find((d) => d.id === d1)?.shortName ?? d1;
    const d2Name = DOMAINS.find((d) => d.id === d2)?.shortName ?? d2;
    const isMockWeek = weekNumber === timelineWeeks || (timelineWeeks >= 6 && weekNumber % 4 === 0);

    return {
      weekNumber,
      monthNumber,
      monthLabel: `Month ${monthNumber} · ${overallPhases[phaseIdx].title.split(' ')[0]}`,
      phaseTitle: isMockWeek
        ? `Checkpoint & ${d1Name}`
        : `${d1Name} + ${d2Name}`,
      focusDomains: [d1, d2],
      objectives: [
        `Complete ${dailyMinutes >= 90 ? '2' : '1'} first-principles lesson on ${d1Name}`,
        `Practice mixed ${d2Name} items with Signal & Response check`,
        isMockWeek
          ? 'Take a timed modular or Bluebook checkpoint and log slips gently'
          : 'Spaced review of last week’s mistake log (zero guilt, just clarity)',
      ],
      recommendedSkills: recSkills,
      status: weekNumber === 1 ? 'active' : 'planned',
      completionPct: 0,
    };
  });

  return {
    id: `plan_${Date.parse(createdAt) || Date.now()}`,
    createdAt,
    reason: params.reason ?? 'Initial personalized plan from diagnostic',
    baselineTotal,
    targetScore: targets.targetTotal,
    targetMath: targets.targetMath,
    targetRw: targets.targetRw,
    timelineWeeks,
    dailyMinutes,
    feasibility,
    overallPhases,
    monthlyMilestones,
    weeklyPlan,
    dailySchedule: buildDailySchedule(dailyMinutes),
    skillProgression,
  };
}

export function createPlanRevision(plan: GeneratedStudyPlan): StudyPlanRevision {
  return {
    id: `rev_${plan.id}`,
    createdAt: plan.createdAt,
    reason: plan.reason,
    targetScore: plan.targetScore,
    timelineWeeks: plan.timelineWeeks,
    dailyMinutes: plan.dailyMinutes,
    baselineTotal: plan.baselineTotal,
    feasibilityLevel: plan.feasibility.level,
  };
}
