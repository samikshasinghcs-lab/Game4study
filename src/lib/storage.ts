import type { StudentState } from '../types/sat.ts';

const STORAGE_KEY = 'sat_quest_student_state_v1';

export function createInitialStudentState(): StudentState {
  return {
    onboardingCompleted: false,
    targetScore: 1450,
    targetMath: 730,
    targetRw: 720,
    timelineWeeks: 20,
    dailyMinutes: 60,
    estimatedMathScore: 520,
    estimatedRwScore: 540,
    studyPlanRevisions: [],
    scoreHistory: [],
    diagnosticCompleted: false,
    xp: 0,
    level: 1,
    streakDays: 1,
    lastStudyDate: new Date().toISOString().slice(0, 10),
    bossesDefeated: 0,
    lessonsCompleted: [],
    unlockedAchievements: [],
    mastery: {},
    mistakes: [],
    recentAttempts: [],
    examHistory: [],
    importedQuestions: [],
    customQuestionStatuses: {},
    weekCompletions: { 1: 0 },
    learnProgress: {},
    learnFlaggedIds: [],
    learnReturnContext: null,
    drillHistory: [],
    drillAttempts: [],
    drillMistakeQueue: [],
    drillReturnContext: null,
    foundationProgress: {},
    dailyChallengeHistory: [],
  };
}

export function loadLocalStudentState(): StudentState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialStudentState();
    const parsed = JSON.parse(raw) as Partial<StudentState>;
    return {
      ...createInitialStudentState(),
      ...parsed,
      studyPlanRevisions: Array.isArray(parsed.studyPlanRevisions) ? parsed.studyPlanRevisions : [],
      scoreHistory: Array.isArray(parsed.scoreHistory) ? parsed.scoreHistory : [],
      learnProgress:
        parsed.learnProgress && typeof parsed.learnProgress === 'object'
          ? parsed.learnProgress
          : {},
      learnFlaggedIds: Array.isArray(parsed.learnFlaggedIds) ? parsed.learnFlaggedIds : [],
      learnReturnContext: parsed.learnReturnContext ?? null,
      drillHistory: Array.isArray(parsed.drillHistory) ? parsed.drillHistory : [],
      drillAttempts: Array.isArray(parsed.drillAttempts) ? parsed.drillAttempts : [],
      drillMistakeQueue: Array.isArray(parsed.drillMistakeQueue) ? parsed.drillMistakeQueue : [],
      drillReturnContext: parsed.drillReturnContext ?? null,
      foundationProgress:
        parsed.foundationProgress && typeof parsed.foundationProgress === 'object'
          ? parsed.foundationProgress
          : {},
      dailyChallengeHistory: Array.isArray(parsed.dailyChallengeHistory)
        ? parsed.dailyChallengeHistory
        : [],
    };
  } catch {
    return createInitialStudentState();
  }
}

export function saveLocalStudentState(state: StudentState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors silently
  }
}

