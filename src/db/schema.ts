import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('SAT Scholar'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  targetScore: integer('target_score').notNull().default(1600),
  targetMath: integer('target_math').notNull().default(800),
  targetRw: integer('target_rw').notNull().default(800),
  baselineMathEstimate: integer('baseline_math_estimate'),
  baselineRwEstimate: integer('baseline_rw_estimate'),
  baselineConfidence: text('baseline_confidence'),
  baselineTakenAt: text('baseline_taken_at'),
  baselineDetailsJson: jsonb('baseline_details_json').$type<Record<string, unknown>>(),
  estimatedMathScore: integer('estimated_math_score').notNull().default(500),
  estimatedRwScore: integer('estimated_rw_score').notNull().default(520),
  diagnosticCompleted: boolean('diagnostic_completed').notNull().default(false),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  targetTimelineWeeks: integer('target_timeline_weeks').notNull().default(20),
  studyStartDate: text('study_start_date').notNull().default('2026-12-24'),
  dailyGoalMinutes: integer('daily_goal_minutes').notNull().default(60),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const domains = pgTable('domains', {
  id: text('id').primaryKey(), // e.g., 'math_algebra'
  subject: text('subject').notNull(), // 'math' | 'rw' | 'foundations'
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  officialWeight: text('official_weight').notNull(),
  description: text('description').notNull(),
  orderIndex: integer('order_index').notNull(),
});

export const topics = pgTable('topics', {
  id: text('id').primaryKey(),
  domainId: text('domain_id')
    .references(() => domains.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  orderIndex: integer('order_index').notNull(),
});

export const skills = pgTable('skills', {
  id: text('id').primaryKey(),
  topicId: text('topic_id')
    .references(() => topics.id, { onDelete: 'cascade' })
    .notNull(),
  domainId: text('domain_id')
    .references(() => domains.id, { onDelete: 'cascade' })
    .notNull(),
  subject: text('subject').notNull(),
  name: text('name').notNull(),
  subskill: text('subskill').notNull(),
  learningObjective: text('learning_objective').notNull(),
  isOfficialSat: boolean('is_official_sat').notNull().default(true),
  hasCompleteLesson: boolean('has_complete_lesson').notNull().default(true),
  orderIndex: integer('order_index').notNull(),
});

export const prerequisites = pgTable(
  'prerequisites',
  {
    id: serial('id').primaryKey(),
    skillId: text('skill_id')
      .references(() => skills.id, { onDelete: 'cascade' })
      .notNull(),
    prerequisiteSkillId: text('prerequisite_skill_id')
      .references(() => skills.id, { onDelete: 'cascade' })
      .notNull(),
    reason: text('reason').notNull(),
  },
  (table) => [
    uniqueIndex('prereq_skill_pair_idx').on(table.skillId, table.prerequisiteSkillId),
  ]
);

export const archetypes = pgTable('archetypes', {
  id: text('id').primaryKey(),
  subject: text('subject').notNull(),
  domainId: text('domain_id')
    .references(() => domains.id, { onDelete: 'cascade' })
    .notNull(),
  skillId: text('skill_id')
    .references(() => skills.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  reasoningObjective: text('reasoning_objective').notNull(),
  questionStructure: text('question_structure').notNull(),
  requiredKnowledge: jsonb('required_knowledge').$type<string[]>().notNull(),
  testedConcepts: jsonb('tested_concepts').$type<string[]>().notNull(),
  expectedDifficulty: text('expected_difficulty').notNull(),
  commonMisconceptions: jsonb('common_misconceptions').$type<string[]>().notNull(),
  permittedFormats: jsonb('permitted_formats').$type<string[]>().notNull(),
  expectedSolutionMethod: text('expected_solution_method').notNull(),
  distractorPatterns: jsonb('distractor_patterns').$type<string[]>().notNull(),
});

export const questions = pgTable('questions', {
  id: text('id').primaryKey(),
  subject: text('subject').notNull(), // 'math' | 'rw'
  domainId: text('domain_id').notNull(),
  topicId: text('topic_id').notNull(),
  skillId: text('skill_id').notNull(),
  subskill: text('subskill').notNull(),
  archetypeId: text('archetype_id').notNull(),
  difficulty: text('difficulty').notNull(), // 'foundations' | 'medium' | 'advanced'
  format: text('format').notNull(), // 'multiple_choice' | 'student_produced_response'
  passage: text('passage'),
  questionText: text('question_text').notNull(),
  options: jsonb('options').$type<Record<string, string>>(),
  visualSpec: jsonb('visual_spec').$type<Record<string, unknown>>(),
  testedConcepts: jsonb('tested_concepts').$type<string[]>().notNull(),
  misconceptionTags: jsonb('misconception_tags').$type<string[]>().notNull(),
  estimatedSeconds: integer('estimated_seconds').notNull().default(75),
  provenance: text('provenance').notNull(),
  validationStatus: text('validation_status').notNull().default('verified'), // 'verified' | 'pending_review' | 'rejected'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const answerKeys = pgTable('answer_keys', {
  questionId: text('question_id')
    .references(() => questions.id, { onDelete: 'cascade' })
    .primaryKey(),
  correctAnswer: text('correct_answer').notNull(),
  equivalentAnswers: jsonb('equivalent_answers').$type<string[]>().notNull().default([]),
  numericTolerance: doublePrecision('numeric_tolerance').notNull().default(0.001),
  solutionSteps: jsonb('solution_steps').$type<Array<{ title: string; expression?: string; explanation: string; whyValid?: string }>>().notNull(),
  verificationStep: text('verification_step').notNull(),
  distractorExplanations: jsonb('distractor_explanations').$type<Record<string, string>>().notNull(),
  grammarRule: text('grammar_rule'),
  textualEvidence: text('textual_evidence'),
});

export const attempts = pgTable('attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  questionId: text('question_id').notNull(),
  skillId: text('skill_id').notNull(),
  domainId: text('domain_id').notNull(),
  mode: text('mode').notNull().default('practice'),
  submittedAnswer: text('submitted_answer').notNull(),
  isCorrect: boolean('is_correct').notNull(),
  responseTimeSeconds: integer('response_time_seconds').notNull().default(0),
  hintLevelUsed: integer('hint_level_used').notNull().default(0),
  misconceptionTag: text('misconception_tag'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mastery = pgTable(
  'mastery',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    skillId: text('skill_id').notNull(),
    domainId: text('domain_id').notNull(),
    score: doublePrecision('score').notNull().default(0), // 0..100
    bktProbability: doublePrecision('bkt_probability').notNull().default(0.15),
    attemptsCount: integer('attempts_count').notNull().default(0),
    correctCount: integer('correct_count').notNull().default(0),
    distinctArchetypesCorrect: integer('distinct_archetypes_correct').notNull().default(0),
    streakCount: integer('streak_count').notNull().default(0),
    status: text('status').notNull().default('not_started'), // 'not_started' | 'learning' | 'practicing' | 'mastered' | 'needs_review'
    lastPracticedAt: timestamp('last_practiced_at'),
    nextReviewAt: timestamp('next_review_at'),
  },
  (table) => [uniqueIndex('mastery_user_skill_idx').on(table.userId, table.skillId)]
);

export const studySessions = pgTable('study_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  mode: text('mode').notNull(),
  domainId: text('domain_id'),
  skillId: text('skill_id'),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  endedAt: timestamp('ended_at'),
  questionsAttempted: integer('questions_attempted').notNull().default(0),
  questionsCorrect: integer('questions_correct').notNull().default(0),
  xpEarned: integer('xp_earned').notNull().default(0),
});

export const gameProgress = pgTable('game_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  xp: integer('xp').notNull().default(0),
  level: integer('level').notNull().default(1),
  streakDays: integer('streak_days').notNull().default(1),
  lastStudyDate: text('last_study_date').notNull().default('2026-12-24'),
  bossesDefeated: integer('bosses_defeated').notNull().default(0),
  lessonsCompleted: jsonb('lessons_completed').$type<string[]>().notNull().default([]),
});

export const achievements = pgTable('achievements', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  xpReward: integer('xp_reward').notNull().default(100),
  category: text('category').notNull(),
});

export const userAchievements = pgTable(
  'user_achievements',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    achievementId: text('achievement_id')
      .references(() => achievements.id, { onDelete: 'cascade' })
      .notNull(),
    unlockedAt: timestamp('unlocked_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('user_achievement_idx').on(table.userId, table.achievementId)]
);

export const examSessions = pgTable('exam_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  status: text('status').notNull().default('completed'),
  rwModule1Correct: integer('rw_module_1_correct').notNull().default(0),
  rwModule2Route: text('rw_module_2_route').notNull().default('standard'), // 'higher' | 'lower' | 'standard'
  rwEstimatedScore: integer('rw_estimated_score').notNull().default(0),
  mathModule1Correct: integer('math_module_1_correct').notNull().default(0),
  mathModule2Route: text('math_module_2_route').notNull().default('standard'),
  mathEstimatedScore: integer('math_estimated_score').notNull().default(0),
  totalEstimatedScore: integer('total_estimated_score').notNull().default(0),
  totalDurationSeconds: integer('total_duration_seconds').notNull().default(0),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at').defaultNow(),
});

export const examResponses = pgTable('exam_responses', {
  id: serial('id').primaryKey(),
  examSessionId: integer('exam_session_id')
    .references(() => examSessions.id, { onDelete: 'cascade' })
    .notNull(),
  moduleId: text('module_id').notNull(), // 'rw1' | 'rw2' | 'math1' | 'math2'
  questionId: text('question_id').notNull(),
  submittedAnswer: text('submitted_answer').notNull(),
  isCorrect: boolean('is_correct').notNull(),
  markedForReview: boolean('marked_for_review').notNull().default(false),
  timeSpentSeconds: integer('time_spent_seconds').notNull().default(0),
});

export const studySchedule = pgTable('study_schedule', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  weekNumber: integer('week_number').notNull(), // 1..20
  monthNumber: integer('month_number').notNull(), // 1..5
  phaseTitle: text('phase_title').notNull(),
  focusDomains: jsonb('focus_domains').$type<string[]>().notNull(),
  objectives: jsonb('objectives').$type<string[]>().notNull(),
  status: text('status').notNull().default('planned'), // 'completed' | 'active' | 'planned'
  completionPct: integer('completion_pct').notNull().default(0),
});

export const mistakeHistory = pgTable('mistake_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  questionId: text('question_id').notNull(),
  skillId: text('skill_id').notNull(),
  domainId: text('domain_id').notNull(),
  submittedAnswer: text('submitted_answer').notNull(),
  correctAnswer: text('correct_answer').notNull(),
  misconceptionTag: text('misconception_tag').notNull(),
  reviewed: boolean('reviewed').notNull().default(false),
  studentNote: text('student_note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studyPlanRevisions = pgTable('study_plan_revisions', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  reason: text('reason').notNull(),
  targetScore: integer('target_score').notNull(),
  timelineWeeks: integer('timeline_weeks').notNull(),
  dailyMinutes: integer('daily_minutes').notNull(),
  baselineTotal: integer('baseline_total').notNull(),
  feasibilityLevel: text('feasibility_level').notNull(),
  planJson: jsonb('plan_json').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
