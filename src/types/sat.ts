export type Subject = 'math' | 'rw' | 'foundations';
export type Difficulty = 'foundations' | 'medium' | 'advanced';
export type LearnDifficulty = 'easy' | 'medium' | 'hard' | 'very_hard';
export type QuestionFormat = 'multiple_choice' | 'student_produced_response';
export type ValidationStatus = 'verified' | 'pending_review' | 'rejected';
export type MasteryStatus =
  | 'not_started'
  | 'learning'
  | 'practicing'
  | 'mastered'
  | 'needs_review';
export type GameMode =
  | 'quest'
  | 'puzzle'
  | 'detective'
  | 'boss'
  | 'speedrun'
  | 'diagnostic'
  | 'practice';
export type TutorMode = 'teacher' | 'hint' | 'detective' | 'challenge';

export type ContentClassification =
  | 'foundations_learning'
  | 'sat_aligned'
  | 'unverified_generated';

export type SatAlignmentStatus =
  | 'verified_sat_aligned'
  | 'needs_revision'
  | 'foundations_only'
  | 'rejected';

export interface SatAuthenticityScore {
  curriculumAlignment: number; // 0-100 (MANDATORY GATE >= 75)
  reasoningComplexity: number; // 0-100
  satStyleWording: number; // 0-100
  distractorQuality: number; // 0-100
  difficultyAccuracy: number; // 0-100
  answerCorrectness: number; // 0-100 (MANDATORY GATE === 100)
  overallScore: number; // weighted average (only meaningful if mandatory gates pass)
  passedMandatoryGates: boolean;
  gateFailures: string[];
  legacyArtifactsDetected?: string[];
  archetypeLinked?: boolean;
}

export type DrillModeId =
  | 'weakness_hunter'
  | 'timed_sprint'
  | 'mixed_practice'
  | 'mixed_math'
  | 'mixed_rw'
  | 'hard_sat'
  | 'mistake_hunter'
  | 'precision_training'
  | 'adaptive_training';

export type DrillErrorType = 'careless' | 'conceptual' | 'time_pressure' | 'unclassified';

export interface DrillSessionConfig {
  mode: DrillModeId;
  questionCount: number;
  subject?: 'all' | 'math' | 'rw';
  domainId?: string;
  skillId?: string;
  timeLimitSeconds?: number;
  reassessOnly?: boolean;
}

export interface DrillReturnContext {
  mode: DrillModeId;
  config: DrillSessionConfig;
  questionIndex: number;
  questionIds: string[];
  recommendedFoundationId: string;
  skillId: string;
}

export interface DrillAttemptRecord {
  questionId: string;
  skillId: string;
  domainId: string;
  subject: 'math' | 'rw';
  difficulty: LearnDifficulty;
  isCorrect: boolean;
  submittedAnswer: string;
  correctAnswer: string;
  responseTimeSeconds: number;
  errorType?: DrillErrorType;
  misconceptionTag?: string | null;
  timestamp: string;
  mode: DrillModeId;
}

export interface DrillMistakeQueueEntry {
  questionId: string;
  skillId: string;
  domainId: string;
  misconceptionTag: string | null;
  errorType: DrillErrorType;
  missedAt: string;
  reviewAfter: string;
  attemptsOnConceptSince: number;
  correctedOnNewQuestion: boolean;
  resolvedAt?: string;
}

export interface DrillSkillBreakdown {
  skillId: string;
  skillName: string;
  domainId: string;
  attempted: number;
  correct: number;
  accuracyPct: number;
  avgTimeSeconds: number;
  carelessErrors: number;
  conceptualErrors: number;
}

export interface DrillSessionSummary {
  id: string;
  mode: DrillModeId;
  completedAt: string;
  totalAttempted: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPct: number;
  totalTimeSeconds: number;
  avgTimeSeconds: number;
  timeLimitSeconds?: number;
  strongestSkills: DrillSkillBreakdown[];
  weakestSkills: DrillSkillBreakdown[];
  mistakesIdentified: DrillAttemptRecord[];
  skillsRequiringRevision: string[];
  recommendedNextMode: DrillModeId;
  recommendedNextReason: string;
  recommendedFoundationLessonId?: string;
  recommendedFoundationReason?: string;
  xpEarned: number;
}

export interface FoundationLessonProgress {
  lessonId: string;
  completedAt?: string;
  practiceAttempts: number;
  practiceCorrect: number;
  masteryCheckScorePct?: number;
  masteryCheckPassed?: boolean;
  lastVisitedAt: string;
}

export interface Domain {
  id: string;
  subject: Subject;
  name: string;
  shortName: string;
  officialWeight: string;
  description: string;
  orderIndex: number;
}

export interface Topic {
  id: string;
  domainId: string;
  name: string;
  description: string;
  orderIndex: number;
}

export interface Skill {
  id: string;
  topicId: string;
  domainId: string;
  subject: Subject;
  name: string;
  subskill: string;
  learningObjective: string;
  isOfficialSat: boolean;
  hasCompleteLesson: boolean;
  orderIndex: number;
}

export interface PrerequisiteEdge {
  skillId: string;
  prerequisiteSkillId: string;
  reason: string;
}

export interface QuestionArchetype {
  id: string;
  subject: 'math' | 'rw';
  domainId: string;
  skillId: string;
  subskill: string;
  title: string;
  reasoningObjective: string;
  questionStructure: string;
  requiredKnowledge: string[];
  testedConcepts: string[];
  expectedDifficulty: Difficulty;
  commonMisconceptions: string[];
  permittedFormats: QuestionFormat[];
  expectedSolutionMethod: string;
  distractorPatterns: string[];
  sourceRefs?: string[];
  satFormatNotes?: string;
}

export interface SolutionStep {
  title: string;
  expression?: string;
  explanation: string;
  whyValid?: string;
}

export interface VisualSpec {
  type: 'table' | 'bar_chart' | 'coordinate_line' | 'triangle' | 'fraction_bars' | 'circle';
  title?: string;
  caption?: string;
  headers?: string[];
  rows?: string[][];
  labels?: string[];
  values?: number[];
  data?: Record<string, unknown>;
}

export interface QuestionItem {
  id: string;
  subject: 'math' | 'rw';
  domainId: string;
  topicId: string;
  skillId: string;
  subskill: string;
  archetypeId: string;
  difficulty: Difficulty;
  format: QuestionFormat;
  passage?: string;
  questionText: string;
  options?: Record<string, string>;
  visualSpec?: VisualSpec;
  testedConcepts: string[];
  misconceptionTags: string[];
  estimatedSeconds: number;
  provenance: string;
  validationStatus: ValidationStatus;
  // Answer key metadata (kept in separate server structure for protected calls; included in seed bank)
  correctAnswer: string;
  equivalentAnswers?: string[];
  numericTolerance?: number;
  solutionSteps: SolutionStep[];
  verificationStep: string;
  distractorExplanations: Record<string, string>;
  grammarRule?: string;
  textualEvidence?: string;
  // Calibrated diagnostic & IRT metadata (optional for non-diagnostic items)
  satDifficulty?: 'easy' | 'medium' | 'hard';
  irtA?: number; // discrimination parameter
  irtB?: number; // difficulty logit (-2.5 to +2.5)
  irtC?: number; // pseudo-guessing (0.25 for 4-choice MCQ, 0.0 for SPR)
  diagnosticPool?: 'rw_m1' | 'rw_m2a' | 'rw_m2b' | 'math_m1' | 'math_m2a' | 'math_m2b';
  foundationRecommendationSkillId?: string;
  // Authenticity & classification metadata
  contentClassification?: ContentClassification;
  satAlignmentStatus?: SatAlignmentStatus;
  satAuthenticityScore?: SatAuthenticityScore;
  prerequisiteTags?: string[];
}

export interface LearnQuestion extends QuestionItem {
  learnDifficulty: LearnDifficulty;
  conceptSummary: string;
  satStrategy: string;
  mistakeExplanation?: string;
  prerequisiteSkillId?: string;
}

export interface LearnSkillDifficultyStat {
  attempts: number;
  correct: number;
  recentMissStreak: number;
  lastAttemptAt?: string;
}

export type LearnProgressMap = Record<
  string,
  Partial<Record<LearnDifficulty, LearnSkillDifficultyStat>>
>;

export interface LearnReturnContext {
  subject: 'all' | 'math' | 'rw';
  domainId: string;
  skillId: string;
  difficulty: LearnDifficulty | 'all';
  questionId?: string;
  flaggedOnly?: boolean;
}

export interface PublicQuestion {
  id: string;
  subject: 'math' | 'rw';
  domainId: string;
  topicId: string;
  skillId: string;
  subskill: string;
  archetypeId: string;
  difficulty: Difficulty;
  format: QuestionFormat;
  passage?: string;
  questionText: string;
  options?: Record<string, string>;
  visualSpec?: VisualSpec;
  testedConcepts: string[];
  misconceptionTags: string[];
  estimatedSeconds: number;
  provenance: string;
  validationStatus: ValidationStatus;
}

export interface FiveModeExplanation {
  intuitive: string;
  visualCaption: string;
  visualType: 'fraction_lab' | 'equation_balance' | 'slope_line' | 'quadratic_curve' | 'triangle_trig' | 'clause_diagram' | 'transition_bridge';
  mathematical: string;
  practical: string;
  satApplication: string;
}

export interface WorkedExample {
  prompt: string;
  steps: SolutionStep[];
  verification: string;
}

export interface ConceptLesson {
  id: string;
  skillId: string;
  domainId: string;
  subject: Subject;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  prerequisites: string[];
  whyItMatters: string;
  modes: FiveModeExplanation;
  keyRules: Array<{ name: string; statement: string; whyItWorks: string }>;
  commonTraps: Array<{ wrongIdea: string; whyItFails: string; fix: string }>;
  workedExample: WorkedExample;
}

export interface SkillMasteryRecord {
  skillId: string;
  domainId: string;
  score: number; // 0..100
  bktProbability: number; // 0..1
  attemptsCount: number;
  correctCount: number;
  distinctArchetypesCorrect: string[];
  streakCount: number;
  status: MasteryStatus;
  lastPracticedAt?: string;
  nextReviewAt?: string;
  recentMistakeTags: string[];
}

export interface MistakeEntry {
  id: string;
  questionId: string;
  questionText: string;
  skillId: string;
  domainId: string;
  submittedAnswer: string;
  correctAnswer: string;
  misconceptionTag: string;
  explanationSummary: string;
  reviewed: boolean;
  studentNote?: string;
  createdAt: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  category: 'foundations' | 'mastery' | 'consistency' | 'exam' | 'detective';
}

export interface StudyWeek {
  weekNumber: number;
  monthNumber: number;
  monthLabel: string;
  phaseTitle: string;
  focusDomains: string[];
  objectives: string[];
  recommendedSkills: string[];
  status: 'completed' | 'active' | 'planned';
  completionPct: number;
}

export interface ExamSessionSummary {
  id: string;
  title: string;
  rwModule1Correct: number;
  rwModule1Total: number;
  rwModule2Route: 'higher' | 'lower';
  rwModule2Correct: number;
  rwModule2Total: number;
  rwEstimatedScore: number;
  mathModule1Correct: number;
  mathModule1Total: number;
  mathModule2Route: 'higher' | 'lower';
  mathModule2Correct: number;
  mathModule2Total: number;
  mathEstimatedScore: number;
  totalEstimatedScore: number;
  totalDurationSeconds: number;
  completedAt: string;
  disclaimer: string;
  domainBreakdown: Record<string, { correct: number; total: number }>;
  isFullLength?: boolean;
  rwTheta?: number;
  rwSe?: number;
  mathTheta?: number;
  mathSe?: number;
  unansweredCount?: number;
  mockDate?: string;
  accuracyPct?: number;
  avgSecondsPerQuestion?: number;
  examKind?: 'diagnostic' | 'daily_mock';
}

export type DiagnosticConfidence = 'low' | 'medium' | 'high';

export type FeasibilityLevel = 'realistic' | 'ambitious' | 'very_ambitious' | 'extreme';

export interface DiagnosticDomainSummary {
  domainId: string;
  domainName: string;
  subject: 'math' | 'rw' | 'foundations';
  correct: number;
  total: number;
  accuracyPct: number;
  avgSeconds: number;
}

export interface DiagnosticDifficultySummary {
  difficulty: 'easy' | 'medium' | 'hard';
  correct: number;
  total: number;
  accuracyPct: number;
}

export interface FoundationRecommendation {
  skillId: string;
  title: string;
  domainId: string;
  reason: string;
}

export interface DiagnosticResponseRecord {
  questionId: string;
  submittedAnswer: string;
  isCorrect: boolean;
  responseTimeSeconds: number;
  misconceptionTag: string | null;
}

export interface DiagnosticSnapshot {
  id: string;
  takenAt: string;
  estimatedTotalScore: number;
  estimatedMathScore: number;
  estimatedRwScore: number;
  confidenceLevel: DiagnosticConfidence;
  confidenceMargin: number; // +/- points
  totalQuestions: number;
  totalCorrect: number;
  avgSecondsPerQuestion: number;
  rapidGuessCount: number; // responses < 8 seconds
  slowItemCount: number; // responses > 120 seconds
  domainSummaries: DiagnosticDomainSummary[];
  strongestDomains: string[];
  weakestDomains: string[];
  prioritySkills: string[];
  topMisconceptions: Array<{ tag: string; count: number }>;
  honestNote: string;
  bluebookNote: string;
  // Extended full-length two-stage adaptive fields
  isFullLength?: boolean;
  unansweredCount?: number;
  rwModule1Correct?: number;
  rwModule1Total?: number;
  rwModule2Route?: 'lower' | 'higher';
  rwModule2Correct?: number;
  rwModule2Total?: number;
  rwTheta?: number;
  rwSe?: number;
  mathModule1Correct?: number;
  mathModule1Total?: number;
  mathModule2Route?: 'lower' | 'higher';
  mathModule2Correct?: number;
  mathModule2Total?: number;
  mathTheta?: number;
  mathSe?: number;
  totalDurationSeconds?: number;
  difficultyBreakdown?: DiagnosticDifficultySummary[];
  foundationsRecommendations?: FoundationRecommendation[];
  methodologyNote?: string;
  responseRecords?: DiagnosticResponseRecord[];
}

export type FullExamStage =
  | 'rw1'
  | 'rw_transition'
  | 'rw2'
  | 'break'
  | 'math1'
  | 'math_transition'
  | 'math2';

export interface DiagnosticSessionState {
  version: 1;
  mode: 'diagnostic' | 'simulator';
  stage: FullExamStage;
  questionIndex: number;
  rwRoute: 'lower' | 'higher';
  mathRoute: 'lower' | 'higher';
  rwModule1QuestionIds: string[];
  rwModule2QuestionIds: string[];
  mathModule1QuestionIds: string[];
  mathModule2QuestionIds: string[];
  answers: Record<string, string>;
  flagged: Record<string, boolean>;
  timings: Record<string, number>;
  moduleEndsAtMs: number;
  moduleElapsedBeforePauseSec: number;
  totalTestingSeconds: number;
  startedAt: string;
  updatedAt: string;
}

export interface FeasibilityAssessment {
  level: FeasibilityLevel;
  scoreGap: number;
  totalStudyHours: number;
  hoursNeededConservative: number;
  headline: string;
  explanation: string;
  recommendation: string;
}

export interface DailyStudyBlock {
  label: string;
  minutes: number;
  activityType: 'warmup' | 'lesson' | 'practice' | 'review' | 'timed' | 'daily_challenge' | 'mock_exam';
  description: string;
}

export interface MonthlyMilestone {
  monthNumber: number;
  label: string;
  focusSummary: string;
  targetSkillsCount: number;
  checkpoint: string;
}

export interface SkillProgressionStep {
  order: number;
  skillId: string;
  skillName: string;
  domainId: string;
  reason: string;
  priority: 'foundation' | 'priority_gap' | 'core' | 'stretch';
  prerequisites: string[];
}

export interface GeneratedStudyPlan {
  id: string;
  createdAt: string;
  reason: string;
  baselineTotal: number;
  targetScore: number;
  targetMath: number;
  targetRw: number;
  timelineWeeks: number;
  dailyMinutes: number;
  feasibility: FeasibilityAssessment;
  overallPhases: Array<{
    phaseIndex: number;
    title: string;
    weeksLabel: string;
    goal: string;
  }>;
  monthlyMilestones: MonthlyMilestone[];
  weeklyPlan: StudyWeek[];
  dailySchedule: DailyStudyBlock[];
  skillProgression: SkillProgressionStep[];
}

export interface StudyPlanRevision {
  id: string;
  createdAt: string;
  reason: string;
  targetScore: number;
  timelineWeeks: number;
  dailyMinutes: number;
  baselineTotal: number;
  feasibilityLevel: FeasibilityLevel;
}

export interface ScoreHistoryPoint {
  date: string;
  label: string;
  math: number;
  rw: number;
  total: number;
  kind: 'baseline' | 'exam' | 'milestone';
}

export interface StudentState {
  onboardingCompleted: boolean;
  targetScore: number;
  targetMath: number;
  targetRw: number;
  timelineWeeks: number;
  dailyMinutes: number;
  estimatedMathScore: number;
  estimatedRwScore: number;
  baselineMathEstimate?: number;
  baselineRwEstimate?: number;
  baselineDiagnostic?: DiagnosticSnapshot;
  studyPlan?: GeneratedStudyPlan;
  studyPlanRevisions: StudyPlanRevision[];
  scoreHistory: ScoreHistoryPoint[];
  diagnosticCompleted: boolean;
  xp: number;
  level: number;
  streakDays: number;
  lastStudyDate: string;
  bossesDefeated: number;
  lessonsCompleted: string[];
  unlockedAchievements: string[];
  mastery: Record<string, SkillMasteryRecord>;
  mistakes: MistakeEntry[];
  recentAttempts: Array<{
    questionId: string;
    skillId: string;
    domainId: string;
    isCorrect: boolean;
    mode: GameMode;
    responseTimeSeconds: number;
    timestamp: string;
  }>;
  examHistory: ExamSessionSummary[];
  importedQuestions: QuestionItem[];
  customQuestionStatuses: Record<string, ValidationStatus>;
  weekCompletions: Record<number, number>;
  learnProgress?: LearnProgressMap;
  learnFlaggedIds?: string[];
  learnReturnContext?: LearnReturnContext | null;
  // Drill & Foundations Lab extensions (backward-compatible)
  drillHistory?: DrillSessionSummary[];
  drillAttempts?: DrillAttemptRecord[];
  drillMistakeQueue?: DrillMistakeQueueEntry[];
  drillReturnContext?: DrillReturnContext | null;
  foundationProgress?: Record<string, FoundationLessonProgress>;
  dailyChallengeHistory?: DailyChallengeSessionRecord[];
}

export interface DailyChallengeAttemptRecord {
  questionId: string;
  subject: 'math' | 'rw';
  domainId: string;
  skillId: string;
  difficulty: LearnDifficulty;
  format: QuestionFormat;
  submittedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  responseTimeSeconds: number;
  misconceptionTag: string | null;
}

export interface DailyChallengeSessionRecord {
  dateKey: string; // YYYY-MM-DD
  completedAt: string;
  attempts: DailyChallengeAttemptRecord[];
  totalQuestions: number;
  correctCount: number;
  accuracyPct: number;
  totalTimeSeconds: number;
  avgTimeSeconds: number;
  domainsCovered: string[];
  recurringMistakeTags: string[];
  xpEarned: number;
}

