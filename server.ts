import express from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { eq, and, desc } from 'drizzle-orm';

import { DOMAINS, TOPICS, SKILLS, PREREQUISITES, ACHIEVEMENTS, BASE_STUDY_PLAN } from './src/data/curriculum.ts';
import { ARCHETYPES } from './src/data/archetypes.ts';
import { LESSONS, getLessonForSkill } from './src/data/lessons.ts';
import { SEED_QUESTIONS, stripAnswerKey } from './src/data/questions.ts';
import { RESOURCE_SOURCES, LEGACY_EXCLUSION_RULES } from './src/data/resourceBlueprint.ts';
import { runFullBankQualityAudit } from './src/lib/qualityTest.ts';
import { evaluateAnswer } from './src/lib/evaluator.ts';
import {
  computeCurriculumCoverage,
  estimateSectionScore,
  routeAdaptiveModule2,
  selectAdaptiveNextQuestion,
  updateSkillMastery,
  validateImportedDataset,
} from './src/lib/adaptive.ts';
import {
  analyzeDiagnosticResults,
  clampTargetScore,
  createPlanRevision,
  generatePersonalizedStudyPlan,
  splitTargetScore,
} from './src/lib/studyPlan.ts';
import { runTutorInteraction, streamTutorInteraction, type TutorHistoryTurn } from './src/server/gemini.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { ensureReferenceDataSeeded, getOrCreateUserRecord, loadUserSnapshot } from './src/server/seed.ts';
import { db, isDatabaseConfigured } from './src/db/index.ts';
import {
  attempts,
  examResponses,
  examSessions,
  gameProgress,
  mastery,
  mistakeHistory,
  profiles,
  studyPlanRevisions,
  studySessions,
} from './src/db/schema.ts';
import type { QuestionItem, TutorMode } from './src/types/sat.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Simple in-memory rate limit bucket for AI tutor route
const tutorHits = new Map<string, { count: number; resetAt: number }>();
function checkTutorRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = tutorHits.get(ip);
  if (!entry || entry.resetAt < now) {
    tutorHits.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 25) return false;
  entry.count += 1;
  return true;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: 'SAT QUEST' });
});

// Public Curriculum & Reference Endpoints
app.get('/api/curriculum', (_req, res) => {
  res.json({
    domains: DOMAINS,
    topics: TOPICS,
    skills: SKILLS,
    prerequisites: PREREQUISITES,
    achievements: ACHIEVEMENTS,
  });
});

app.get('/api/domains', (_req, res) => {
  res.json({ domains: DOMAINS });
});

app.get('/api/archetypes', (_req, res) => {
  res.json({ archetypes: ARCHETYPES });
});

app.get('/api/skills/:id', (req, res) => {
  const skill = SKILLS.find((s) => s.id === req.params.id);
  if (!skill) {
    res.status(404).json({ error: 'Skill not found' });
    return;
  }
  const lesson = getLessonForSkill(skill.id) ?? null;
  const skillArchetypes = ARCHETYPES.filter((a) => a.skillId === skill.id);
  const prereqs = PREREQUISITES.filter((p) => p.skillId === skill.id).map((p) => ({
    ...p,
    skillName: SKILLS.find((s) => s.id === p.prerequisiteSkillId)?.name ?? p.prerequisiteSkillId,
  }));
  res.json({ skill, lesson, archetypes: skillArchetypes, prerequisites: prereqs });
});

app.get('/api/coverage', (_req, res) => {
  res.json(computeCurriculumCoverage(SEED_QUESTIONS));
});

app.get('/api/quality-report', (_req, res) => {
  res.json({
    ...runFullBankQualityAudit(),
    resourceSources: RESOURCE_SOURCES,
    legacyExclusionRules: LEGACY_EXCLUSION_RULES,
  });
});

app.get('/api/study-plan', (_req, res) => {
  res.json({ weeks: BASE_STUDY_PLAN });
});

app.get('/api/lessons', (_req, res) => {
  res.json({ lessons: LESSONS });
});

// Question retrieval (answer keys strictly stripped from /api/questions/next)
app.post('/api/questions/next', (req, res) => {
  const { domainId, skillId, subject, mode, recentQuestionIds = [], masteryMap = {} } = req.body ?? {};
  const next = selectAdaptiveNextQuestion({
    questions: SEED_QUESTIONS,
    masteryMap,
    recentQuestionIds: Array.isArray(recentQuestionIds) ? recentQuestionIds : [],
    preferredDomainId: domainId,
    preferredSkillId: skillId,
    preferredSubject: subject,
    mode,
  });
  if (!next) {
    res.status(404).json({ error: 'No matching verified question found.' });
    return;
  }
  res.json({ question: stripAnswerKey(next) });
});

app.get('/api/questions/bank', (_req, res) => {
  // Returns safe public metadata + validation status (keeps official answer keys protected in /attempts/submit)
  res.json({ questions: SEED_QUESTIONS.map(stripAnswerKey) });
});

// Deterministic answer evaluation endpoint (answer keys stay server-side)
app.post('/api/attempts/submit', async (req, res) => {
  const { questionId, submittedAnswer, mode = 'practice', responseTimeSeconds = 0, hintLevelUsed = 0 } = req.body ?? {};
  const question = SEED_QUESTIONS.find((q) => q.id === questionId);
  if (!question) {
    res.status(404).json({ error: 'Question not found.' });
    return;
  }
  if (typeof submittedAnswer !== 'string' || !submittedAnswer.trim()) {
    res.status(400).json({ error: 'Please select or enter an answer before submitting.' });
    return;
  }

  const evaluation = evaluateAnswer(question, submittedAnswer);
  const explanationPayload = {
    isCorrect: evaluation.isCorrect,
    correctAnswer: evaluation.correctAnswer,
    misconceptionTag: evaluation.misconceptionTag,
    solutionSteps: question.solutionSteps,
    verificationStep: question.verificationStep,
    distractorExplanations: question.distractorExplanations,
    grammarRule: question.grammarRule ?? null,
    textualEvidence: question.textualEvidence ?? null,
  };

  // Optional DB persistence if authenticated via Firebase Bearer token
  const authHeader = req.headers.authorization;
  if (isDatabaseConfigured && authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const { adminAuth } = await import('./src/lib/firebase-admin.ts');
      const token = authHeader.slice('Bearer '.length).trim();
      const decoded = await adminAuth.verifyIdToken(token);
      await ensureReferenceDataSeeded();
      const user = await getOrCreateUserRecord(decoded.uid, decoded.email ?? '', decoded.name);

      await db.insert(attempts).values({
        userId: user.id,
        questionId: question.id,
        skillId: question.skillId,
        domainId: question.domainId,
        mode,
        submittedAnswer: evaluation.normalizedSubmitted,
        isCorrect: evaluation.isCorrect,
        responseTimeSeconds: Math.max(0, Math.round(Number(responseTimeSeconds) || 0)),
        hintLevelUsed: Math.max(0, Math.round(Number(hintLevelUsed) || 0)),
        misconceptionTag: evaluation.misconceptionTag,
      });

      const [existingMastery] = await db
        .select()
        .from(mastery)
        .where(and(eq(mastery.userId, user.id), eq(mastery.skillId, question.skillId)));

      const updated = updateSkillMastery(
        existingMastery
          ? {
              skillId: existingMastery.skillId,
              domainId: existingMastery.domainId,
              score: existingMastery.score,
              bktProbability: existingMastery.bktProbability,
              attemptsCount: existingMastery.attemptsCount,
              correctCount: existingMastery.correctCount,
              distinctArchetypesCorrect: [],
              streakCount: existingMastery.streakCount,
              status: existingMastery.status as any,
              recentMistakeTags: [],
            }
          : undefined,
        {
          skillId: question.skillId,
          domainId: question.domainId,
          archetypeId: question.archetypeId,
          isCorrect: evaluation.isCorrect,
          difficulty: question.difficulty,
          misconceptionTag: evaluation.misconceptionTag,
        }
      );

      await db
        .insert(mastery)
        .values({
          userId: user.id,
          skillId: updated.skillId,
          domainId: updated.domainId,
          score: updated.score,
          bktProbability: updated.bktProbability,
          attemptsCount: updated.attemptsCount,
          correctCount: updated.correctCount,
          distinctArchetypesCorrect: Math.max(existingMastery?.distinctArchetypesCorrect ?? 0, updated.distinctArchetypesCorrect.length),
          streakCount: updated.streakCount,
          status: updated.status,
          lastPracticedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [mastery.userId, mastery.skillId],
          set: {
            score: updated.score,
            bktProbability: updated.bktProbability,
            attemptsCount: updated.attemptsCount,
            correctCount: updated.correctCount,
            streakCount: updated.streakCount,
            status: updated.status,
            lastPracticedAt: new Date(),
          },
        });

      if (!evaluation.isCorrect) {
        await db.insert(mistakeHistory).values({
          userId: user.id,
          questionId: question.id,
          skillId: question.skillId,
          domainId: question.domainId,
          submittedAnswer: evaluation.normalizedSubmitted,
          correctAnswer: evaluation.correctAnswer,
          misconceptionTag: evaluation.misconceptionTag ?? 'concept_review_needed',
          reviewed: false,
        });
      }

      const [gp] = await db.select().from(gameProgress).where(eq(gameProgress.userId, user.id));
      const xpGain = evaluation.isCorrect ? (mode === 'boss' ? 80 : 40) : 10;
      const newXp = (gp?.xp ?? 0) + xpGain;
      await db
        .update(gameProgress)
        .set({ xp: newXp, level: Math.floor(newXp / 400) + 1 })
        .where(eq(gameProgress.userId, user.id));
    } catch (error) {
      console.error('Optional DB attempt sync skipped:', error);
    }
  }

  res.json(explanationPayload);
});

// Diagnostic endpoints
app.post('/api/diagnostic/start', (_req, res) => {
  const diagnosticIds = [
    'MATH-FND-001',
    'MATH-ALG-001',
    'MATH-ALG-003',
    'MATH-ADV-001',
    'MATH-DATA-001',
    'MATH-GEO-002',
    'RW-INF-001',
    'RW-CRF-001',
    'RW-EXP-001',
    'RW-CNV-001',
  ];
  const items = diagnosticIds
    .map((id) => SEED_QUESTIONS.find((q) => q.id === id))
    .filter((q): q is QuestionItem => Boolean(q))
    .map(stripAnswerKey);
  res.json({ sessionId: `diag_${Date.now()}`, questions: items });
});

app.post('/api/diagnostic/submit', async (req, res) => {
  const { answers = {}, timings = {} } = req.body ?? {};
  const results: Array<{ questionId: string; domainId: string; skillId: string; isCorrect: boolean; correctAnswer: string; misconceptionTag: string | null }> = [];
  const responses: Array<{ questionId: string; isCorrect: boolean; responseTimeSeconds: number; misconceptionTag: string | null }> = [];

  for (const [qId, ans] of Object.entries(answers as Record<string, string>)) {
    const q = SEED_QUESTIONS.find((item) => item.id === qId);
    if (!q) continue;
    const ev = evaluateAnswer(q, String(ans ?? ''));
    const secs = Math.max(1, Math.round(Number((timings as Record<string, number>)[qId]) || 45));
    results.push({
      questionId: q.id,
      domainId: q.domainId,
      skillId: q.skillId,
      isCorrect: ev.isCorrect,
      correctAnswer: ev.correctAnswer,
      misconceptionTag: ev.misconceptionTag,
    });
    responses.push({
      questionId: q.id,
      isCorrect: ev.isCorrect,
      responseTimeSeconds: secs,
      misconceptionTag: ev.misconceptionTag,
    });
  }

  const snapshot = analyzeDiagnosticResults({ responses, questions: SEED_QUESTIONS });

  // Persist immutable baseline if authenticated and not already recorded
  const authHeader = req.headers.authorization;
  if (isDatabaseConfigured && authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const { adminAuth } = await import('./src/lib/firebase-admin.ts');
      const decoded = await adminAuth.verifyIdToken(authHeader.slice('Bearer '.length).trim());
      await ensureReferenceDataSeeded();
      const user = await getOrCreateUserRecord(decoded.uid, decoded.email ?? '', decoded.name);
      const [existingProfile] = await db.select().from(profiles).where(eq(profiles.userId, user.id));
      await db
        .update(profiles)
        .set({
          diagnosticCompleted: true,
          baselineMathEstimate: existingProfile?.baselineMathEstimate ?? snapshot.estimatedMathScore,
          baselineRwEstimate: existingProfile?.baselineRwEstimate ?? snapshot.estimatedRwScore,
          baselineConfidence: existingProfile?.baselineConfidence ?? snapshot.confidenceLevel,
          baselineTakenAt: existingProfile?.baselineTakenAt ?? snapshot.takenAt,
          baselineDetailsJson: (existingProfile?.baselineDetailsJson ?? snapshot) as unknown as Record<string, unknown>,
          estimatedMathScore: snapshot.estimatedMathScore,
          estimatedRwScore: snapshot.estimatedRwScore,
          updatedAt: new Date(),
        })
        .where(eq(profiles.userId, user.id));
    } catch (error) {
      console.error('Optional diagnostic baseline sync skipped:', error);
    }
  }

  res.json({
    baselineMathEstimate: snapshot.estimatedMathScore,
    baselineRwEstimate: snapshot.estimatedRwScore,
    totalEstimate: snapshot.estimatedTotalScore,
    snapshot,
    results,
    disclaimer: snapshot.honestNote,
  });
});

// Deterministic personalized study plan & onboarding endpoints
app.post('/api/study-plan/generate', (req, res) => {
  const {
    baselineMath = 520,
    baselineRw = 540,
    targetScore = 1450,
    timelineWeeks = 20,
    dailyMinutes = 60,
    weakestDomains = [],
    prioritySkills = [],
    masteryMap = {},
    reason,
  } = req.body ?? {};
  const plan = generatePersonalizedStudyPlan({
    baselineMath: Number(baselineMath) || 520,
    baselineRw: Number(baselineRw) || 540,
    targetScore: clampTargetScore(Number(targetScore) || 1450),
    timelineWeeks: Math.max(1, Math.min(52, Number(timelineWeeks) || 20)),
    dailyMinutes: Math.max(15, Math.min(480, Number(dailyMinutes) || 60)),
    weakestDomains: Array.isArray(weakestDomains) ? weakestDomains : [],
    prioritySkills: Array.isArray(prioritySkills) ? prioritySkills : [],
    masteryMap: typeof masteryMap === 'object' && masteryMap ? masteryMap : {},
    reason,
  });
  res.json({ plan, revision: createPlanRevision(plan) });
});

app.post('/api/onboarding/save', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureReferenceDataSeeded();
    const user = await getOrCreateUserRecord(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const {
      targetScore = 1450,
      timelineWeeks = 20,
      dailyMinutes = 60,
      baselineSnapshot,
      masteryMap = {},
    } = req.body ?? {};

    const [existing] = await db.select().from(profiles).where(eq(profiles.userId, user.id));
    const baseMath = existing?.baselineMathEstimate ?? Number(baselineSnapshot?.estimatedMathScore) ?? 520;
    const baseRw = existing?.baselineRwEstimate ?? Number(baselineSnapshot?.estimatedRwScore) ?? 540;
    const targets = splitTargetScore(Number(targetScore) || 1450, baseMath, baseRw);
    const safeWeeks = Math.max(1, Math.min(52, Math.round(Number(timelineWeeks) || 20)));
    const safeMins = Math.max(15, Math.min(480, Math.round(Number(dailyMinutes) || 60)));

    const plan = generatePersonalizedStudyPlan({
      baselineMath: baseMath,
      baselineRw: baseRw,
      targetScore: targets.targetTotal,
      timelineWeeks: safeWeeks,
      dailyMinutes: safeMins,
      weakestDomains: Array.isArray(baselineSnapshot?.weakestDomains) ? baselineSnapshot.weakestDomains : [],
      prioritySkills: Array.isArray(baselineSnapshot?.prioritySkills) ? baselineSnapshot.prioritySkills : [],
      masteryMap,
      reason: 'Initial onboarding plan',
    });
    const revision = createPlanRevision(plan);

    await db
      .update(profiles)
      .set({
        onboardingCompleted: true,
        diagnosticCompleted: Boolean(baselineSnapshot) || Boolean(existing?.diagnosticCompleted),
        targetScore: targets.targetTotal,
        targetMath: targets.targetMath,
        targetRw: targets.targetRw,
        targetTimelineWeeks: safeWeeks,
        dailyGoalMinutes: safeMins,
        baselineMathEstimate: existing?.baselineMathEstimate ?? baseMath,
        baselineRwEstimate: existing?.baselineRwEstimate ?? baseRw,
        baselineConfidence: existing?.baselineConfidence ?? (baselineSnapshot?.confidenceLevel ?? null),
        baselineTakenAt: existing?.baselineTakenAt ?? (baselineSnapshot?.takenAt ?? null),
        baselineDetailsJson: (existing?.baselineDetailsJson ?? baselineSnapshot ?? null) as Record<string, unknown> | null,
        estimatedMathScore: existing?.estimatedMathScore ?? baseMath,
        estimatedRwScore: existing?.estimatedRwScore ?? baseRw,
        updatedAt: new Date(),
      })
      .where(eq(profiles.userId, user.id));

    await db
      .insert(studyPlanRevisions)
      .values({
        id: revision.id,
        userId: user.id,
        reason: revision.reason,
        targetScore: revision.targetScore,
        timelineWeeks: revision.timelineWeeks,
        dailyMinutes: revision.dailyMinutes,
        baselineTotal: revision.baselineTotal,
        feasibilityLevel: revision.feasibilityLevel,
        planJson: plan as unknown as Record<string, unknown>,
      })
      .onConflictDoNothing();

    res.json({ ok: true, plan, revision, targets });
  } catch (error) {
    console.error('Failed to save onboarding:', error);
    res.status(500).json({ error: 'Could not save onboarding profile.' });
  }
});

app.post('/api/study-plan/recalculate', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureReferenceDataSeeded();
    const user = await getOrCreateUserRecord(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const [existing] = await db.select().from(profiles).where(eq(profiles.userId, user.id));
    const {
      targetScore = existing?.targetScore ?? 1450,
      timelineWeeks = existing?.targetTimelineWeeks ?? 20,
      dailyMinutes = existing?.dailyGoalMinutes ?? 60,
      weakestDomains = [],
      prioritySkills = [],
      masteryMap = {},
      reason = 'Updated target & availability',
    } = req.body ?? {};

    // Always preserve the immutable baseline when recalculating
    const baseMath = existing?.baselineMathEstimate ?? existing?.estimatedMathScore ?? 520;
    const baseRw = existing?.baselineRwEstimate ?? existing?.estimatedRwScore ?? 540;
    const targets = splitTargetScore(Number(targetScore) || 1450, baseMath, baseRw);
    const safeWeeks = Math.max(1, Math.min(52, Math.round(Number(timelineWeeks) || 20)));
    const safeMins = Math.max(15, Math.min(480, Math.round(Number(dailyMinutes) || 60)));

    const plan = generatePersonalizedStudyPlan({
      baselineMath: baseMath,
      baselineRw: baseRw,
      targetScore: targets.targetTotal,
      timelineWeeks: safeWeeks,
      dailyMinutes: safeMins,
      weakestDomains: Array.isArray(weakestDomains) ? weakestDomains : [],
      prioritySkills: Array.isArray(prioritySkills) ? prioritySkills : [],
      masteryMap,
      reason: String(reason || 'Updated target & availability'),
    });
    const revision = createPlanRevision(plan);

    await db
      .update(profiles)
      .set({
        targetScore: targets.targetTotal,
        targetMath: targets.targetMath,
        targetRw: targets.targetRw,
        targetTimelineWeeks: safeWeeks,
        dailyGoalMinutes: safeMins,
        updatedAt: new Date(),
      })
      .where(eq(profiles.userId, user.id));

    await db
      .insert(studyPlanRevisions)
      .values({
        id: revision.id,
        userId: user.id,
        reason: revision.reason,
        targetScore: revision.targetScore,
        timelineWeeks: revision.timelineWeeks,
        dailyMinutes: revision.dailyMinutes,
        baselineTotal: revision.baselineTotal,
        feasibilityLevel: revision.feasibilityLevel,
        planJson: plan as unknown as Record<string, unknown>,
      })
      .onConflictDoNothing();

    res.json({ ok: true, plan, revision, targets });
  } catch (error) {
    console.error('Failed to recalculate study plan:', error);
    res.status(500).json({ error: 'Could not recalculate study plan.' });
  }
});

app.get('/api/study-plan/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureReferenceDataSeeded();
    const user = await getOrCreateUserRecord(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const revisions = await db
      .select()
      .from(studyPlanRevisions)
      .where(eq(studyPlanRevisions.userId, user.id))
      .orderBy(desc(studyPlanRevisions.createdAt));
    res.json({ revisions });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load study plan history.' });
  }
});

// Dataset JSON Import Validation Pipeline
app.post('/api/questions/import', (req, res) => {
  const { dataset, existingIds = [] } = req.body ?? {};
  const idSet = new Set<string>([...SEED_QUESTIONS.map((q) => q.id), ...(Array.isArray(existingIds) ? existingIds : [])]);
  const validation = validateImportedDataset(dataset, idSet);
  res.json(validation);
});

// Exam simulator endpoints
app.post('/api/exams/start', (_req, res) => {
  const rwItems = SEED_QUESTIONS.filter((q) => q.subject === 'rw').map(stripAnswerKey);
  const mathItems = SEED_QUESTIONS.filter((q) => q.subject === 'math').map(stripAnswerKey);
  res.json({
    examId: `exam_${Date.now()}`,
    structure: {
      rwOfficialSpec: '54 questions · 64 minutes · 2 adaptive modules',
      mathOfficialSpec: '44 questions · 70 minutes · 2 adaptive modules',
      breakOfficialSpec: '10 minutes',
      note: 'This interactive session runs original verified questions from your SAT QUEST bank using the exact adaptive routing policy.',
    },
    rwModule1: rwItems.slice(0, 5),
    rwModule2: rwItems.slice(5),
    mathModule1: mathItems.slice(0, 6),
    mathModule2: mathItems.slice(6),
  });
});

app.post('/api/exams/submit', async (req, res) => {
  const {
    title = 'Digital SAT Modular Simulation',
    rwModule1Ids = [],
    rwModule2Ids = [],
    mathModule1Ids = [],
    mathModule2Ids = [],
    answers = {},
    durationSeconds = 0,
  } = req.body ?? {};

  const gradeIds = (ids: string[]) => {
    let correct = 0;
    const detail: Array<{ q: QuestionItem; submitted: string; isCorrect: boolean }> = [];
    for (const id of ids) {
      const q = SEED_QUESTIONS.find((item) => item.id === id);
      if (!q) continue;
      const submitted = String((answers as Record<string, string>)[id] ?? '');
      const ev = evaluateAnswer(q, submitted);
      if (ev.isCorrect) correct += 1;
      detail.push({ q, submitted, isCorrect: ev.isCorrect });
    }
    return { correct, total: detail.length, detail };
  };

  const rw1 = gradeIds(rwModule1Ids);
  const rwRoute = routeAdaptiveModule2(rw1.correct, rw1.total);
  const rw2 = gradeIds(rwModule2Ids);
  const math1 = gradeIds(mathModule1Ids);
  const mathRoute = routeAdaptiveModule2(math1.correct, math1.total);
  const math2 = gradeIds(mathModule2Ids);

  const rwEst = estimateSectionScore({
    module1Correct: rw1.correct,
    module1Total: rw1.total,
    module2Correct: rw2.correct,
    module2Total: rw2.total,
    module2Route: rwRoute,
  });
  const mathEst = estimateSectionScore({
    module1Correct: math1.correct,
    module1Total: math1.total,
    module2Correct: math2.correct,
    module2Total: math2.total,
    module2Route: mathRoute,
  });

  const domainBreakdown: Record<string, { correct: number; total: number }> = {};
  for (const row of [...rw1.detail, ...rw2.detail, ...math1.detail, ...math2.detail]) {
    if (!domainBreakdown[row.q.domainId]) domainBreakdown[row.q.domainId] = { correct: 0, total: 0 };
    domainBreakdown[row.q.domainId].total += 1;
    if (row.isCorrect) domainBreakdown[row.q.domainId].correct += 1;
  }

  // Persist to Cloud SQL when authenticated
  const authHeader = req.headers.authorization;
  if (isDatabaseConfigured && authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const { adminAuth } = await import('./src/lib/firebase-admin.ts');
      const decoded = await adminAuth.verifyIdToken(authHeader.slice('Bearer '.length).trim());
      await ensureReferenceDataSeeded();
      const user = await getOrCreateUserRecord(decoded.uid, decoded.email ?? '', decoded.name);
      const [session] = await db
        .insert(examSessions)
        .values({
          userId: user.id,
          title,
          status: 'completed',
          rwModule1Correct: rw1.correct,
          rwModule2Route: rwRoute,
          rwEstimatedScore: rwEst,
          mathModule1Correct: math1.correct,
          mathModule2Route: mathRoute,
          mathEstimatedScore: mathEst,
          totalEstimatedScore: rwEst + mathEst,
          totalDurationSeconds: Math.round(Number(durationSeconds) || 0),
        })
        .returning();

      for (const [modId, list] of [
        ['rw1', rw1.detail],
        ['rw2', rw2.detail],
        ['math1', math1.detail],
        ['math2', math2.detail],
      ] as const) {
        for (const item of list) {
          await db.insert(examResponses).values({
            examSessionId: session.id,
            moduleId: modId,
            questionId: item.q.id,
            submittedAnswer: item.submitted,
            isCorrect: item.isCorrect,
          });
        }
      }
    } catch (error) {
      console.error('Optional exam DB save skipped:', error);
    }
  }

  res.json({
    id: `exam_${Date.now()}`,
    title,
    rwModule1Correct: rw1.correct,
    rwModule1Total: rw1.total,
    rwModule2Route: rwRoute,
    rwModule2Correct: rw2.correct,
    rwModule2Total: rw2.total,
    rwEstimatedScore: rwEst,
    mathModule1Correct: math1.correct,
    mathModule1Total: math1.total,
    mathModule2Route: mathRoute,
    mathModule2Correct: math2.correct,
    mathModule2Total: math2.total,
    mathEstimatedScore: mathEst,
    totalEstimatedScore: rwEst + mathEst,
    totalDurationSeconds: Math.round(Number(durationSeconds) || 0),
    completedAt: new Date().toISOString(),
    disclaimer: 'Calibrated SAT QUEST practice estimate — distinct from official College Board equating.',
    domainBreakdown,
  });
});

// Authenticated User Database Sync Endpoints (Cloud SQL PostgreSQL)
app.get('/api/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureReferenceDataSeeded();
    const user = await getOrCreateUserRecord(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const snapshot = await loadUserSnapshot(user.id);
    res.json({ user: { email: user.email, displayName: user.displayName }, ...snapshot });
  } catch (error) {
    console.error('Failed to load progress:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load progress.' });
  }
});

app.get('/api/mastery', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureReferenceDataSeeded();
    const user = await getOrCreateUserRecord(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const rows = await db.select().from(mastery).where(eq(mastery.userId, user.id));
    res.json({ mastery: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load mastery records.' });
  }
});

app.get('/api/exams/history', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureReferenceDataSeeded();
    const user = await getOrCreateUserRecord(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const rows = await db.select().from(examSessions).where(eq(examSessions.userId, user.id));
    res.json({ exams: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load exam history.' });
  }
});

app.post('/api/study-session/start', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureReferenceDataSeeded();
    const user = await getOrCreateUserRecord(req.user!.uid, req.user!.email ?? '', req.user!.name);
    const { mode = 'practice', domainId, skillId } = req.body ?? {};
    const [session] = await db
      .insert(studySessions)
      .values({ userId: user.id, mode, domainId: domainId ?? null, skillId: skillId ?? null })
      .returning();
    await db
      .update(profiles)
      .set({ updatedAt: new Date() })
      .where(eq(profiles.userId, user.id));
    res.json({ session });
  } catch (error) {
    res.status(500).json({ error: 'Failed to start study session.' });
  }
});

// AI Tutor Routes (server-side @google/genai Interactions API)
const sanitizeTutorHistory = (raw: unknown): TutorHistoryTurn[] | undefined => {
  if (!Array.isArray(raw)) return undefined;
  const cleaned: TutorHistoryTurn[] = [];
  for (const item of raw.slice(-2)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const text = (item as { text?: unknown }).text;
    if ((role === 'student' || role === 'tutor') && typeof text === 'string' && text.trim()) {
      cleaned.push({ role, text: text.trim().slice(0, 500) });
    }
  }
  return cleaned.length > 0 ? cleaned : undefined;
};

const createTutorHandler = (defaultMode: TutorMode) => async (req: express.Request, res: express.Response) => {
  const ip = req.ip ?? 'local';
  if (!checkTutorRateLimit(ip)) {
    res.status(429).json({ error: 'Too many tutor requests. Please wait a moment and try again.' });
    return;
  }

  const {
    mode = defaultMode,
    topic,
    skillName,
    questionText,
    passage,
    options,
    studentAttempt,
    studentMessage,
    hintLevel,
    masteryScore,
    prerequisites,
    difficulty,
    history,
  } = req.body ?? {};

  if (typeof studentMessage !== 'string' || !studentMessage.trim()) {
    res.status(400).json({ error: 'Please type a question for the tutor.' });
    return;
  }

  try {
    const result = await runTutorInteraction({
      mode: ['teacher', 'hint', 'detective', 'challenge'].includes(mode) ? mode : defaultMode,
      topic,
      skillName,
      questionText,
      passage,
      options,
      studentAttempt,
      studentMessage: studentMessage.trim(),
      hintLevel: Number(hintLevel) || 1,
      masteryScore: typeof masteryScore === 'number' ? masteryScore : undefined,
      prerequisites: Array.isArray(prerequisites) ? prerequisites : undefined,
      difficulty,
      history: sanitizeTutorHistory(history),
    });
    res.json(result);
  } catch (error) {
    console.error('AI tutor request failed:', error);
    const message = error instanceof Error ? error.message : 'Unable to reach AI tutor right now.';
    res.status(503).json({ error: message });
  }
};

app.post('/api/tutor/stream', async (req: express.Request, res: express.Response) => {
  const ip = req.ip ?? 'local';
  if (!checkTutorRateLimit(ip)) {
    res.status(429).json({ error: 'Too many tutor requests. Please wait a moment and try again.' });
    return;
  }

  const {
    mode = 'teacher',
    topic,
    skillName,
    questionText,
    passage,
    options,
    studentAttempt,
    studentMessage,
    hintLevel,
    masteryScore,
    prerequisites,
    difficulty,
    history,
  } = req.body ?? {};

  if (typeof studentMessage !== 'string' || !studentMessage.trim()) {
    res.status(400).json({ error: 'Please type a question for the tutor.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    const resolvedMode: TutorMode = ['teacher', 'hint', 'detective'].includes(mode) ? mode : 'teacher';
    const result = await streamTutorInteraction(
      {
        mode: resolvedMode,
        topic,
        skillName,
        questionText,
        passage,
        options,
        studentAttempt,
        studentMessage: studentMessage.trim(),
        hintLevel: Number(hintLevel) || 1,
        masteryScore: typeof masteryScore === 'number' ? masteryScore : undefined,
        prerequisites: Array.isArray(prerequisites) ? prerequisites : undefined,
        difficulty,
        history: sanitizeTutorHistory(history),
      },
      (delta) => {
        sendEvent({ type: 'delta', text: delta });
      },
      controller.signal,
    );

    if (!controller.signal.aborted) {
      sendEvent({
        type: 'done',
        reply: result.reply,
        mode: result.mode,
        depth: result.depth,
        thinkingLevel: result.thinkingLevel,
        ttftMs: result.ttftMs,
        totalMs: result.totalMs,
      });
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      console.error('AI tutor stream failed:', error);
      const message = error instanceof Error ? error.message : 'Unable to reach AI tutor right now.';
      sendEvent({ type: 'error', error: message });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
});

app.post('/api/tutor/explain', createTutorHandler('teacher'));
app.post('/api/tutor/hint', createTutorHandler('hint'));
app.post('/api/tutor/analyse', createTutorHandler('detective'));
app.post('/api/tutor/challenge', createTutorHandler('challenge'));

// Mount Vite middlewares in dev, static build in prod
const isProd = process.env.NODE_ENV === 'production';

async function start() {
  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`SAT QUEST server listening on http://0.0.0.0:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
