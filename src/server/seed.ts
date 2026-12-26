import { desc, eq } from 'drizzle-orm';
import { db, isDatabaseConfigured } from '../db/index.ts';
import {
  achievements,
  answerKeys,
  archetypes,
  domains,
  gameProgress,
  mastery,
  mistakeHistory,
  prerequisites,
  profiles,
  questions,
  skills,
  studyPlanRevisions,
  studySchedule,
  topics,
  users,
} from '../db/schema.ts';
import { ACHIEVEMENTS, BASE_STUDY_PLAN, DOMAINS, PREREQUISITES, SKILLS, TOPICS } from '../data/curriculum.ts';
import { ARCHETYPES } from '../data/archetypes.ts';
import { SEED_QUESTIONS } from '../data/questions.ts';

let seedPromise: Promise<void> | null = null;

/**
 * Idempotently seeds shared curriculum, archetypes, achievements, and verified original questions into PostgreSQL.
 * Called lazily on first DB-backed request (never runs eager connection probes at server boot).
 */
export async function ensureReferenceDataSeeded(): Promise<void> {
  if (!isDatabaseConfigured) return;
  if (seedPromise) return seedPromise;
  seedPromise = (async () => {
    try {
      for (const d of DOMAINS) {
        await db.insert(domains).values(d).onConflictDoNothing();
      }
      for (const t of TOPICS) {
        await db.insert(topics).values(t).onConflictDoNothing();
      }
      for (const s of SKILLS) {
        await db.insert(skills).values(s).onConflictDoNothing();
      }
      for (const p of PREREQUISITES) {
        await db.insert(prerequisites).values(p).onConflictDoNothing();
      }
      for (const a of ARCHETYPES) {
        await db
          .insert(archetypes)
          .values({
            id: a.id,
            subject: a.subject,
            domainId: a.domainId,
            skillId: a.skillId,
            title: a.title,
            reasoningObjective: a.reasoningObjective,
            questionStructure: a.questionStructure,
            requiredKnowledge: a.requiredKnowledge,
            testedConcepts: a.testedConcepts,
            expectedDifficulty: a.expectedDifficulty,
            commonMisconceptions: a.commonMisconceptions,
            permittedFormats: a.permittedFormats,
            expectedSolutionMethod: a.expectedSolutionMethod,
            distractorPatterns: a.distractorPatterns,
          })
          .onConflictDoNothing();
      }
      for (const ach of ACHIEVEMENTS) {
        await db.insert(achievements).values(ach).onConflictDoNothing();
      }
      for (const q of SEED_QUESTIONS) {
        await db
          .insert(questions)
          .values({
            id: q.id,
            subject: q.subject,
            domainId: q.domainId,
            topicId: q.topicId,
            skillId: q.skillId,
            subskill: q.subskill,
            archetypeId: q.archetypeId,
            difficulty: q.difficulty,
            format: q.format,
            passage: q.passage ?? null,
            questionText: q.questionText,
            options: q.options ?? null,
            visualSpec: (q.visualSpec as unknown as Record<string, unknown>) ?? null,
            testedConcepts: q.testedConcepts,
            misconceptionTags: q.misconceptionTags,
            estimatedSeconds: q.estimatedSeconds,
            provenance: q.provenance,
            validationStatus: q.validationStatus,
          })
          .onConflictDoNothing();

        await db
          .insert(answerKeys)
          .values({
            questionId: q.id,
            correctAnswer: q.correctAnswer,
            equivalentAnswers: q.equivalentAnswers ?? [],
            numericTolerance: q.numericTolerance ?? 0.001,
            solutionSteps: q.solutionSteps,
            verificationStep: q.verificationStep,
            distractorExplanations: q.distractorExplanations,
            grammarRule: q.grammarRule ?? null,
            textualEvidence: q.textualEvidence ?? null,
          })
          .onConflictDoNothing();
      }
    } catch (error) {
      seedPromise = null;
      console.error('Reference data seed failed:', error);
      throw new Error('Failed to initialize curriculum data.', { cause: error });
    }
  })();
  return seedPromise;
}

export async function getOrCreateUserRecord(uid: string, email: string, displayName?: string) {
  if (!isDatabaseConfigured) {
    return { id: 1, uid, email, displayName: displayName ?? 'SAT Scholar', createdAt: new Date() };
  }
  try {
    const [user] = await db
      .insert(users)
      .values({ uid, email, displayName: displayName ?? 'SAT Scholar' })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();

    await db.insert(profiles).values({ userId: user.id }).onConflictDoNothing();
    await db.insert(gameProgress).values({ userId: user.id }).onConflictDoNothing();

    const existingSchedule = await db
      .select({ id: studySchedule.id })
      .from(studySchedule)
      .where(eq(studySchedule.userId, user.id))
      .limit(1);

    if (existingSchedule.length === 0) {
      for (const week of BASE_STUDY_PLAN) {
        await db.insert(studySchedule).values({
          userId: user.id,
          weekNumber: week.weekNumber,
          monthNumber: week.monthNumber,
          phaseTitle: week.phaseTitle,
          focusDomains: week.focusDomains,
          objectives: week.objectives,
          status: week.status,
          completionPct: week.completionPct,
        });
      }
    }

    return user;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database request failed. Please try again later.', { cause: error });
  }
}

export async function loadUserSnapshot(userId: number) {
  if (!isDatabaseConfigured) {
    return {
      profile: undefined,
      game: undefined,
      masteryRows: [],
      mistakeRows: [],
      scheduleRows: [],
      planRevisions: [],
    };
  }
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  const [game] = await db.select().from(gameProgress).where(eq(gameProgress.userId, userId));
  const masteryRows = await db.select().from(mastery).where(eq(mastery.userId, userId));
  const mistakeRows = await db.select().from(mistakeHistory).where(eq(mistakeHistory.userId, userId));
  const scheduleRows = await db.select().from(studySchedule).where(eq(studySchedule.userId, userId));
  const planRevisions = await db
    .select()
    .from(studyPlanRevisions)
    .where(eq(studyPlanRevisions.userId, userId))
    .orderBy(desc(studyPlanRevisions.createdAt));
  return { profile, game, masteryRows, mistakeRows, scheduleRows, planRevisions };
}
