import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, logOut, optionalAuthFetch, signInWithGoogle } from './lib/firebase.ts';
import { SEED_QUESTIONS } from './data/questions.ts';
import { getDrillBankWithVerifiedImports } from './data/drillBank/index.ts';
import { getSharedSatBankWithImports } from './data/sharedSatBank.ts';
import { SKILLS } from './data/curriculum.ts';
import { calculateLevelFromXp, updateSkillMastery } from './lib/adaptive.ts';
import { updateMistakeQueueAfterAttempt } from './lib/drillEngine.ts';
import { recordLearnAttempt } from './lib/learnEngine.ts';
import { loadLocalStudentState, saveLocalStudentState } from './lib/storage.ts';
import {
  createPlanRevision,
  generatePersonalizedStudyPlan,
  splitTargetScore,
} from './lib/studyPlan.ts';
import { ShikoProvider } from './context/ShikoContext.tsx';
import { ShikoCompanion } from './components/ShikoCompanion.tsx';
import { OnboardingFlow } from './components/OnboardingFlow.tsx';
import type {
  DailyChallengeSessionRecord,
  DiagnosticSnapshot,
  DrillAttemptRecord,
  DrillErrorType,
  DrillModeId,
  DrillReturnContext,
  DrillSessionSummary,
  ExamSessionSummary,
  GameMode,
  GeneratedStudyPlan,
  LearnQuestion,
  LearnReturnContext,
  PublicQuestion,
  QuestionItem,
  StudentState,
  ValidationStatus,
} from './types/sat.ts';
import { TopNav, type NavTab } from './components/TopNav.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { DailyChallengeView } from './components/DailyChallengeView.tsx';
import { FoundationsLabView } from './components/FoundationsLabView.tsx';
import { LearnView } from './components/LearnView.tsx';
import { PracticeView } from './components/PracticeView.tsx';
import { ExamSimulatorView } from './components/ExamSimulatorView.tsx';
import { ProgressView } from './components/ProgressView.tsx';
import { TutorDrawer } from './components/TutorDrawer.tsx';

function hasAutostartFlag(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [state, setState] = useState<StudentState>(() => loadLocalStudentState());
  const [user, setUser] = useState<User | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [practiceMode, setPracticeMode] = useState<GameMode>('practice');
  const [practiceDomainId, setPracticeDomainId] = useState<string | undefined>(undefined);
  const [practiceSkillId, setPracticeSkillId] = useState<string | undefined>(undefined);
  const [learnDomainId, setLearnDomainId] = useState<string | null>(null);
  const [learnSkillId, setLearnSkillId] = useState<string | null>(null);
  const [foundationSkillId, setFoundationSkillId] = useState<string | null>(null);
  const [foundationUnitLessonId, setFoundationUnitLessonId] = useState<string | null>(null);
  const [pendingLearnRestore, setPendingLearnRestore] = useState<LearnReturnContext | null>(null);
  const [initialDrillMode, setInitialDrillMode] = useState<DrillModeId | null>(null);
  const [pendingDrillRestore, setPendingDrillRestore] = useState<DrillReturnContext | null>(null);
  const [skipOnboarding, setSkipOnboarding] = useState<boolean>(() => hasAutostartFlag());
  const [showOnboardingOverlay, setShowOnboardingOverlay] = useState(false);
  const [openEditGoalModal, setOpenEditGoalModal] = useState(false);
  const [openPlanTab, setOpenPlanTab] = useState(false);

  // Tutor Drawer State
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorTopic, setTutorTopic] = useState<string | undefined>(undefined);
  const [tutorSkillName, setTutorSkillName] = useState<string | undefined>(undefined);
  const [tutorQuestion, setTutorQuestion] = useState<PublicQuestion | null>(null);
  const [tutorAttempt, setTutorAttempt] = useState<string>('');
  const [tutorInitialPrompt, setTutorInitialPrompt] = useState<string | undefined>(undefined);

  // Persist local state on every update
  useEffect(() => {
    saveLocalStudentState(state);
  }, [state]);

  // Listen to Firebase Auth for optional Cloud SQL PostgreSQL sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const resp = await optionalAuthFetch('/api/progress');
          if (resp.ok) {
            const data = await resp.json();
            if (data.game || data.profile) {
              setState((prev) => ({
                ...prev,
                xp: Math.max(prev.xp, data.game?.xp ?? 0),
                level: Math.max(prev.level, data.game?.level ?? 1),
                estimatedMathScore: data.profile?.estimatedMathScore ?? prev.estimatedMathScore,
                estimatedRwScore: data.profile?.estimatedRwScore ?? prev.estimatedRwScore,
                targetScore: data.profile?.targetTotalScore ?? prev.targetScore,
                timelineWeeks: data.profile?.targetTimelineWeeks ?? prev.timelineWeeks,
                dailyMinutes: data.profile?.dailyGoalMinutes ?? prev.dailyMinutes,
              }));
            }
          }
        } catch {
          // Keep working offline with local state
        }
      }
    });
    return () => unsub();
  }, []);

  const allQuestions: QuestionItem[] = useMemo(() => {
    const merged = [...SEED_QUESTIONS, ...state.importedQuestions];
    return merged.map((q) => ({
      ...q,
      validationStatus: state.customQuestionStatuses[q.id] ?? q.validationStatus,
    }));
  }, [state.importedQuestions, state.customQuestionStatuses]);

  const learnBank: LearnQuestion[] = useMemo(
    () => getSharedSatBankWithImports(state.importedQuestions),
    [state.importedQuestions],
  );

  // Dedicated original Drill Bank — strictly separate from Learn (0 overlap)
  const drillBank: LearnQuestion[] = useMemo(
    () => getDrillBankWithVerifiedImports(state.importedQuestions),
    [state.importedQuestions],
  );

  const handleSignIn = async () => {
    setAuthMessage(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthMessage(err instanceof Error ? err.message : 'Unable to sign in right now.');
    }
  };

  const handleSignOut = async () => {
    await logOut();
    setAuthMessage(null);
  };

  const unlockAchievement = (prev: StudentState, achId: string, bonusXp: number): StudentState => {
    if (prev.unlockedAchievements.includes(achId)) return prev;
    const nextXp = prev.xp + bonusXp;
    return {
      ...prev,
      xp: nextXp,
      level: calculateLevelFromXp(nextXp).level,
      unlockedAchievements: [...prev.unlockedAchievements, achId],
    };
  };

  const handleCompleteOnboarding = async (payload: {
    snapshot: DiagnosticSnapshot;
    targetScore: number;
    targetMath: number;
    targetRw: number;
    timelineWeeks: number;
    dailyMinutes: number;
    studyPlan: GeneratedStudyPlan;
  }) => {
    const revision = createPlanRevision(payload.studyPlan);
    setState((prev) => {
      // Preserve existing baseline immutably once recorded
      const hasBaseline =
        prev.baselineMathEstimate !== undefined && prev.baselineRwEstimate !== undefined;
      const baselineMath = hasBaseline
        ? prev.baselineMathEstimate!
        : payload.snapshot.estimatedMathScore;
      const baselineRw = hasBaseline
        ? prev.baselineRwEstimate!
        : payload.snapshot.estimatedRwScore;
      const baselineDiag = prev.baselineDiagnostic ?? payload.snapshot;

      const hasBaselinePoint = prev.scoreHistory.some((p) => p.kind === 'baseline');
      const nextScoreHistory = hasBaselinePoint
        ? prev.scoreHistory
        : [
            {
              date: payload.snapshot.takenAt.slice(0, 10),
              label: 'Baseline',
              math: baselineMath,
              rw: baselineRw,
              total: baselineMath + baselineRw,
              kind: 'baseline' as const,
            },
            ...prev.scoreHistory,
          ];

      let next: StudentState = {
        ...prev,
        onboardingCompleted: true,
        diagnosticCompleted: true,
        baselineMathEstimate: baselineMath,
        baselineRwEstimate: baselineRw,
        baselineDiagnostic: baselineDiag,
        estimatedMathScore: payload.snapshot.estimatedMathScore,
        estimatedRwScore: payload.snapshot.estimatedRwScore,
        targetScore: payload.targetScore,
        targetMath: payload.targetMath,
        targetRw: payload.targetRw,
        timelineWeeks: payload.timelineWeeks,
        dailyMinutes: payload.dailyMinutes,
        studyPlan: payload.studyPlan,
        studyPlanRevisions: [revision, ...prev.studyPlanRevisions],
        scoreHistory: nextScoreHistory,
      };
      next = unlockAchievement(next, 'diagnostic_complete', 200);
      return next;
    });

    setSkipOnboarding(true);
    setShowOnboardingOverlay(false);
    setActiveTab('dashboard');

    // Best-effort sync to backend when signed in
    if (user) {
      try {
        await optionalAuthFetch('/api/onboarding/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch {
        // Local state already persisted
      }
    }
  };

  const handleUpdateGoalAndPlan = async (params: {
    targetScore: number;
    timelineWeeks: number;
    dailyMinutes: number;
    reason: string;
  }) => {
    const baselineMath =
      state.baselineMathEstimate ??
      state.baselineDiagnostic?.estimatedMathScore ??
      state.estimatedMathScore;
    const baselineRw =
      state.baselineRwEstimate ??
      state.baselineDiagnostic?.estimatedRwScore ??
      state.estimatedRwScore;
    const split = splitTargetScore(params.targetScore, baselineMath, baselineRw);

    const plan = generatePersonalizedStudyPlan({
      baselineMath,
      baselineRw,
      targetScore: params.targetScore,
      timelineWeeks: params.timelineWeeks,
      dailyMinutes: params.dailyMinutes,
      weakestDomains: state.baselineDiagnostic?.weakestDomains,
      prioritySkills: state.baselineDiagnostic?.prioritySkills,
      masteryMap: state.mastery,
      reason: params.reason,
    });
    const revision = createPlanRevision(plan);

    setState((prev) => ({
      ...prev,
      targetScore: params.targetScore,
      targetMath: split.targetMath,
      targetRw: split.targetRw,
      timelineWeeks: params.timelineWeeks,
      dailyMinutes: params.dailyMinutes,
      studyPlan: plan,
      studyPlanRevisions: [revision, ...prev.studyPlanRevisions],
    }));

    if (user) {
      try {
        await optionalAuthFetch('/api/study-plan/recalculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetScore: params.targetScore,
            timelineWeeks: params.timelineWeeks,
            dailyMinutes: params.dailyMinutes,
            reason: params.reason,
            plan,
          }),
        });
      } catch {
        // Local state already persisted
      }
    }
  };

  const handleRecordAttempt = (params: {
    question: QuestionItem;
    submittedAnswer: string;
    isCorrect: boolean;
    mode: GameMode;
    responseTimeSeconds: number;
    hintLevelUsed: number;
    misconceptionTag: string | null;
  }) => {
    setState((prev) => {
      const updatedMastery = updateSkillMastery(prev.mastery[params.question.skillId], {
        skillId: params.question.skillId,
        domainId: params.question.domainId,
        archetypeId: params.question.archetypeId,
        isCorrect: params.isCorrect,
        difficulty: params.question.difficulty,
        misconceptionTag: params.misconceptionTag,
      });

      const xpGain = params.isCorrect ? (params.mode === 'boss' ? 80 : 40) : 10;
      const nextXp = prev.xp + xpGain;
      const recentAttempts = [
        {
          questionId: params.question.id,
          skillId: params.question.skillId,
          domainId: params.question.domainId,
          isCorrect: params.isCorrect,
          mode: params.mode,
          responseTimeSeconds: params.responseTimeSeconds,
          timestamp: new Date().toISOString(),
        },
        ...prev.recentAttempts,
      ].slice(0, 120);

      const mistakes = params.isCorrect
        ? prev.mistakes
        : [
            {
              id: `mst_${Date.now()}_${params.question.id}`,
              questionId: params.question.id,
              questionText: params.question.questionText,
              skillId: params.question.skillId,
              domainId: params.question.domainId,
              submittedAnswer: params.submittedAnswer,
              correctAnswer: params.question.correctAnswer,
              misconceptionTag: params.misconceptionTag ?? 'concept_review_needed',
              explanationSummary: params.question.verificationStep,
              reviewed: false,
              createdAt: new Date().toISOString(),
            },
            ...prev.mistakes,
          ].slice(0, 60);

      let next: StudentState = {
        ...prev,
        xp: nextXp,
        level: calculateLevelFromXp(nextXp).level,
        bossesDefeated:
          params.mode === 'boss' && params.isCorrect ? prev.bossesDefeated + 1 : prev.bossesDefeated,
        mastery: {
          ...prev.mastery,
          [params.question.skillId]: updatedMastery,
        },
        recentAttempts,
        mistakes,
      };

      let consecutive = 0;
      for (const a of next.recentAttempts) {
        if (a.isCorrect) consecutive += 1;
        else break;
      }
      if (consecutive >= 5) next = unlockAchievement(next, 'streak_5', 150);
      if (params.mode === 'detective') next = unlockAchievement(next, 'detective_eye', 180);
      if (params.mode === 'boss' && params.isCorrect) next = unlockAchievement(next, 'boss_slayer', 250);

      return next;
    });
  };

  const handleRecordLearnAttempt = (params: {
    question: LearnQuestion;
    submittedAnswer: string;
    isCorrect: boolean;
    responseTimeSeconds: number;
  }) => {
    setState((prev) => {
      const nextLearnProgress = recordLearnAttempt(prev.learnProgress, {
        skillId: params.question.skillId,
        difficulty: params.question.learnDifficulty,
        isCorrect: params.isCorrect,
      });

      const updatedMastery = updateSkillMastery(prev.mastery[params.question.skillId], {
        skillId: params.question.skillId,
        domainId: params.question.domainId,
        archetypeId: params.question.archetypeId,
        isCorrect: params.isCorrect,
        difficulty: params.question.difficulty,
        misconceptionTag: params.isCorrect ? null : (params.question.misconceptionTags[0] ?? 'concept_review_needed'),
      });

      const xpGain = params.isCorrect ? 45 : 10;
      const nextXp = prev.xp + xpGain;
      const recentAttempts = [
        {
          questionId: params.question.id,
          skillId: params.question.skillId,
          domainId: params.question.domainId,
          isCorrect: params.isCorrect,
          mode: 'practice' as GameMode,
          responseTimeSeconds: params.responseTimeSeconds,
          timestamp: new Date().toISOString(),
        },
        ...prev.recentAttempts,
      ].slice(0, 120);

      const mistakes = params.isCorrect
        ? prev.mistakes
        : [
            {
              id: `mst_${Date.now()}_${params.question.id}`,
              questionId: params.question.id,
              questionText: params.question.questionText,
              skillId: params.question.skillId,
              domainId: params.question.domainId,
              submittedAnswer: params.submittedAnswer,
              correctAnswer: params.question.correctAnswer,
              misconceptionTag: params.question.misconceptionTags[0] ?? 'concept_review_needed',
              explanationSummary: params.question.conceptSummary || params.question.verificationStep,
              reviewed: false,
              createdAt: new Date().toISOString(),
            },
            ...prev.mistakes,
          ].slice(0, 60);

      let next: StudentState = {
        ...prev,
        xp: nextXp,
        level: calculateLevelFromXp(nextXp).level,
        mastery: {
          ...prev.mastery,
          [params.question.skillId]: updatedMastery,
        },
        recentAttempts,
        mistakes,
        learnProgress: nextLearnProgress,
      };

      let consecutive = 0;
      for (const a of next.recentAttempts) {
        if (a.isCorrect) consecutive += 1;
        else break;
      }
      if (consecutive >= 5) next = unlockAchievement(next, 'streak_5', 150);

      return next;
    });
  };

  const handleToggleLearnFlag = (questionId: string) => {
    setState((prev) => {
      const existing = prev.learnFlaggedIds ?? [];
      const has = existing.includes(questionId);
      return {
        ...prev,
        learnFlaggedIds: has
          ? existing.filter((id) => id !== questionId)
          : [...existing, questionId],
      };
    });
  };

  const handleOpenFoundationFromLearn = (
    prerequisiteSkillId?: string,
    returnContext?: LearnReturnContext
  ) => {
    if (returnContext) {
      setState((prev) => ({
        ...prev,
        learnReturnContext: returnContext,
      }));
    }
    setFoundationSkillId(prerequisiteSkillId ?? null);
    setActiveTab('foundations');
  };

  const handleReturnToLearn = () => {
    const ctx = state.learnReturnContext;
    if (ctx) {
      setPendingLearnRestore(ctx);
      setState((prev) => ({
        ...prev,
        learnReturnContext: null,
      }));
    }
    setActiveTab('learn');
  };

  const handleOpenFoundationFromDrill = (lessonId: string, returnCtx: DrillReturnContext) => {
    setState((prev) => ({
      ...prev,
      drillReturnContext: returnCtx,
    }));
    setFoundationUnitLessonId(lessonId);
    setFoundationSkillId(null);
    setActiveTab('foundations');
  };

  const handleReturnToDrill = () => {
    const ctx = state.drillReturnContext;
    if (ctx) {
      setPendingDrillRestore(ctx);
      setState((prev) => ({
        ...prev,
        drillReturnContext: null,
      }));
    }
    setActiveTab('practice');
  };

  const handleSaveFoundationProgress = (lessonId: string, passed: boolean, scorePct: number) => {
    setState((prev) => {
      const existingMap = prev.foundationProgress ?? {};
      const existing = existingMap[lessonId];
      const previouslyPassed = Boolean(existing?.masteryCheckPassed);
      const nextPassed = previouslyPassed || passed;
      const bestScore = Math.max(existing?.masteryCheckScorePct ?? 0, scorePct);
      const nowIso = new Date().toISOString();
      const awardedXp = !previouslyPassed && passed ? 60 : 0;
      const nextXp = prev.xp + awardedXp;

      let next: StudentState = {
        ...prev,
        xp: nextXp,
        level: calculateLevelFromXp(nextXp).level,
        lessonsCompleted:
          passed && !prev.lessonsCompleted.includes(lessonId)
            ? [...prev.lessonsCompleted, lessonId]
            : prev.lessonsCompleted,
        foundationProgress: {
          ...existingMap,
          [lessonId]: {
            lessonId,
            completedAt: nextPassed ? (existing?.completedAt ?? nowIso) : existing?.completedAt,
            practiceAttempts: (existing?.practiceAttempts ?? 0) + 1,
            practiceCorrect: (existing?.practiceCorrect ?? 0) + (passed ? 1 : 0),
            masteryCheckScorePct: bestScore,
            masteryCheckPassed: nextPassed,
            lastVisitedAt: nowIso,
          },
        },
      };
      if (passed) next = unlockAchievement(next, 'first_step', 100);
      return next;
    });
  };

  const handleRecordDrillAttempt = (attempt: DrillAttemptRecord) => {
    setState((prev) => {
      const q = drillBank.find((item) => item.id === attempt.questionId);
      const nextDrillAttempts = [attempt, ...(prev.drillAttempts ?? [])].slice(0, 300);
      const nextQueue = updateMistakeQueueAfterAttempt(prev.drillMistakeQueue ?? [], attempt);

      const updatedMastery = updateSkillMastery(prev.mastery[attempt.skillId], {
        skillId: attempt.skillId,
        domainId: attempt.domainId,
        archetypeId: q?.archetypeId ?? attempt.skillId,
        isCorrect: attempt.isCorrect,
        difficulty: q?.difficulty ?? 'medium',
        misconceptionTag: attempt.isCorrect
          ? null
          : (q?.misconceptionTags[0] ?? attempt.errorType ?? 'concept_review_needed'),
      });

      const recentAttempts = [
        {
          questionId: attempt.questionId,
          skillId: attempt.skillId,
          domainId: attempt.domainId,
          isCorrect: attempt.isCorrect,
          mode: 'practice' as GameMode,
          responseTimeSeconds: attempt.responseTimeSeconds,
          timestamp: attempt.timestamp,
        },
        ...prev.recentAttempts,
      ].slice(0, 120);

      const mistakes = attempt.isCorrect || !q
        ? prev.mistakes
        : [
            {
              id: `mst_${Date.now()}_${q.id}`,
              questionId: q.id,
              questionText: q.questionText,
              skillId: q.skillId,
              domainId: q.domainId,
              submittedAnswer: attempt.submittedAnswer,
              correctAnswer: q.correctAnswer,
              misconceptionTag: attempt.errorType ?? q.misconceptionTags[0] ?? 'concept_review_needed',
              explanationSummary: q.conceptSummary || q.verificationStep,
              reviewed: false,
              createdAt: attempt.timestamp,
            },
            ...prev.mistakes,
          ].slice(0, 60);

      let next: StudentState = {
        ...prev,
        mastery: {
          ...prev.mastery,
          [attempt.skillId]: updatedMastery,
        },
        recentAttempts,
        mistakes,
        drillAttempts: nextDrillAttempts,
        drillMistakeQueue: nextQueue,
      };

      let consecutive = 0;
      for (const a of next.recentAttempts) {
        if (a.isCorrect) consecutive += 1;
        else break;
      }
      if (consecutive >= 5) next = unlockAchievement(next, 'streak_5', 150);

      return next;
    });
  };

  const handleUpdateDrillAttemptErrorType = (
    questionId: string,
    timestamp: string,
    errorType: DrillErrorType,
  ) => {
    setState((prev) => ({
      ...prev,
      drillAttempts: (prev.drillAttempts ?? []).map((a) =>
        a.questionId === questionId && a.timestamp === timestamp ? { ...a, errorType } : a,
      ),
      drillMistakeQueue: (prev.drillMistakeQueue ?? []).map((entry) =>
        entry.questionId === questionId ? { ...entry, errorType } : entry,
      ),
    }));
  };

  const handleCompleteDrillSession = (summary: DrillSessionSummary) => {
    setState((prev) => {
      const nextXp = prev.xp + summary.xpEarned;
      return {
        ...prev,
        xp: nextXp,
        level: calculateLevelFromXp(nextXp).level,
        drillHistory: [summary, ...(prev.drillHistory ?? [])].slice(0, 50),
      };
    });
  };

  const handleSaveDailyChallenge = (record: DailyChallengeSessionRecord) => {
    setState((prev) => {
      const existing = (prev.dailyChallengeHistory ?? []).filter(
        (h) => h.dateKey !== record.dateKey,
      );
      const nextHistory = [record, ...existing].slice(0, 60);
      const nextXp = prev.xp + record.xpEarned;
      const newRecent = record.attempts.map((a) => ({
        questionId: a.questionId,
        skillId: a.skillId,
        domainId: a.domainId,
        isCorrect: a.isCorrect,
        mode: 'practice' as GameMode,
        responseTimeSeconds: a.responseTimeSeconds,
        timestamp: record.completedAt,
      }));
      const nextMastery = { ...prev.mastery };
      for (const a of record.attempts) {
        nextMastery[a.skillId] = updateSkillMastery(nextMastery[a.skillId], {
          skillId: a.skillId,
          domainId: a.domainId,
          archetypeId: a.skillId,
          isCorrect: a.isCorrect,
          difficulty: 'advanced',
          misconceptionTag: a.misconceptionTag,
        });
      }
      const nextMistakes = [
        ...record.attempts
          .filter((a) => !a.isCorrect)
          .map((a) => ({
            id: `mst_dch_${Date.now()}_${a.questionId}`,
            questionId: a.questionId,
            questionText: `Daily Hard Challenge (${record.dateKey}) — ${a.questionId}`,
            skillId: a.skillId,
            domainId: a.domainId,
            submittedAnswer: a.submittedAnswer,
            correctAnswer: a.correctAnswer,
            misconceptionTag: a.misconceptionTag ?? 'reasoning_check_needed',
            explanationSummary: 'Review this Daily Hard Challenge item inside Daily history.',
            reviewed: false,
            createdAt: record.completedAt,
          })),
        ...prev.mistakes,
      ].slice(0, 60);

      return {
        ...prev,
        xp: nextXp,
        level: calculateLevelFromXp(nextXp).level,
        mastery: nextMastery,
        recentAttempts: [...newRecent, ...prev.recentAttempts].slice(0, 120),
        mistakes: nextMistakes,
        dailyChallengeHistory: nextHistory,
      };
    });
  };

  const handleCompleteDiagnostic = (estMath: number, estRw: number) => {
    setState((prev) => {
      const hasBaseline =
        prev.baselineMathEstimate !== undefined && prev.baselineRwEstimate !== undefined;
      const nextHistory = prev.scoreHistory.some((p) => p.kind === 'baseline')
        ? prev.scoreHistory
        : [
            {
              date: new Date().toISOString().slice(0, 10),
              label: 'Baseline',
              math: estMath,
              rw: estRw,
              total: estMath + estRw,
              kind: 'baseline' as const,
            },
            ...prev.scoreHistory,
          ];
      let next: StudentState = {
        ...prev,
        diagnosticCompleted: true,
        baselineMathEstimate: hasBaseline ? prev.baselineMathEstimate : estMath,
        baselineRwEstimate: hasBaseline ? prev.baselineRwEstimate : estRw,
        estimatedMathScore: estMath,
        estimatedRwScore: estRw,
        scoreHistory: nextHistory,
      };
      next = unlockAchievement(next, 'diagnostic_complete', 200);
      return next;
    });
  };

  const handleSaveExamResult = (summary: ExamSessionSummary) => {
    setState((prev) => {
      let next: StudentState = {
        ...prev,
        estimatedMathScore: summary.mathEstimatedScore,
        estimatedRwScore: summary.rwEstimatedScore,
        examHistory: [summary, ...prev.examHistory],
        scoreHistory: [
          ...prev.scoreHistory,
          {
            date: summary.completedAt.slice(0, 10),
            label: `Exam #${prev.examHistory.length + 1}`,
            math: summary.mathEstimatedScore,
            rw: summary.rwEstimatedScore,
            total: summary.totalEstimatedScore,
            kind: 'exam',
          },
        ],
      };
      next = unlockAchievement(next, 'exam_pioneer', 300);
      return next;
    });
  };

  const handleToggleMistakeReviewed = (id: string) => {
    setState((prev) => {
      const mistakes = prev.mistakes.map((m) => (m.id === id ? { ...m, reviewed: !m.reviewed } : m));
      let next: StudentState = { ...prev, mistakes };
      if (mistakes.filter((m) => m.reviewed).length >= 3) {
        next = unlockAchievement(next, 'mistake_reviewer', 120);
      }
      return next;
    });
  };

  const handleUpdateMistakeNote = (id: string, note: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, studentNote: note } : m)),
    }));
  };

  const handleImportQuestions = (items: QuestionItem[]) => {
    setState((prev) => ({
      ...prev,
      importedQuestions: [...prev.importedQuestions, ...items],
    }));
  };

  const handleUpdateQuestionStatus = (id: string, status: ValidationStatus) => {
    setState((prev) => ({
      ...prev,
      customQuestionStatuses: {
        ...prev.customQuestionStatuses,
        [id]: status,
      },
    }));
  };

  const handleUpdateWeekCompletion = (weekNumber: number, pct: number) => {
    setState((prev) => ({
      ...prev,
      weekCompletions: {
        ...prev.weekCompletions,
        [weekNumber]: pct,
      },
    }));
  };

  const launchPractice = (mode: GameMode, domainId?: string, skillId?: string) => {
    setPracticeMode(mode);
    setPracticeDomainId(domainId);
    setPracticeSkillId(skillId);
    setActiveTab('practice');
  };

  const shouldShowOnboarding =
    showOnboardingOverlay || (!state.onboardingCompleted && !skipOnboarding);

  return (
    <ShikoProvider>
      <div className="min-h-screen bg-[#FFF9F2] text-[#26234C]">
        {shouldShowOnboarding ? (
          <OnboardingFlow
            state={state}
            allQuestions={allQuestions}
            onComplete={handleCompleteOnboarding}
            onSkipToDashboard={() => {
              setSkipOnboarding(true);
              setShowOnboardingOverlay(false);
            }}
          />
        ) : (
          <>
            <TopNav
              activeTab={activeTab}
              onNavigate={(tab) => setActiveTab(tab)}
              onStartDiagnostic={() => setShowOnboardingOverlay(true)}
            />

            <main className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 lg:px-8">
              {authMessage && (
                <div className="mb-6 rounded-2xl border border-[#F5CBD8] bg-[#FFE4EC] px-4 py-3 text-xs font-medium text-[#8A2346]">
                  {authMessage}
                </div>
              )}

              {activeTab === 'dashboard' && (
                <DashboardView
                  state={state}
                  userEmail={user?.email ?? null}
                  onSignIn={handleSignIn}
                  onSignOut={handleSignOut}
                  onNavigate={setActiveTab}
                  onOpenRoadmap={() => {
                    setOpenPlanTab(true);
                    setActiveTab('progress');
                  }}
                  onLaunchMode={(mode, domId) => launchPractice(mode, domId)}
                  onLaunchDrillMode={(drillMode) => {
                    setInitialDrillMode(drillMode);
                    setActiveTab('practice');
                  }}
                  onOpenLessonSkill={(skillId) => {
                    const sk = SKILLS.find((s) => s.id === skillId);
                    if (sk?.domainId === 'foundations_math') {
                      setFoundationSkillId(skillId);
                      setActiveTab('foundations');
                    } else {
                      setLearnDomainId(sk?.domainId ?? null);
                      setLearnSkillId(skillId);
                      setActiveTab('learn');
                    }
                  }}
                  onOpenTutor={() => {
                    setTutorTopic(undefined);
                    setTutorSkillName(undefined);
                    setTutorQuestion(null);
                    setTutorAttempt('');
                    setTutorInitialPrompt(undefined);
                    setTutorOpen(true);
                  }}
                  onOpenOnboarding={() => setShowOnboardingOverlay(true)}
                  onOpenEditGoal={() => {
                    setActiveTab('progress');
                    setOpenEditGoalModal(true);
                  }}
                />
              )}

              {activeTab === 'foundations' && (
                <FoundationsLabView
                  state={state}
                  initialSkillId={foundationSkillId}
                  initialUnitLessonId={foundationUnitLessonId}
                  onConsumeInitialSkill={() => setFoundationSkillId(null)}
                  onConsumeInitialUnitLesson={() => setFoundationUnitLessonId(null)}
                  learnReturnContext={state.learnReturnContext}
                  drillReturnContext={state.drillReturnContext}
                  onReturnToLearn={handleReturnToLearn}
                  onReturnToDrill={handleReturnToDrill}
                  onSaveFoundationProgress={handleSaveFoundationProgress}
                  onPracticeSkill={(skillId, domainId) => launchPractice('quest', domainId, skillId)}
                  onOpenLearnPractice={(skillId, domainId) => {
                    setLearnDomainId(domainId);
                    setLearnSkillId(skillId);
                    setActiveTab('learn');
                  }}
                  onOpenTutorWithContext={(topic, skillName, prompt) => {
                    setTutorTopic(topic);
                    setTutorSkillName(skillName);
                    setTutorQuestion(null);
                    setTutorAttempt('');
                    setTutorInitialPrompt(prompt);
                    setTutorOpen(true);
                  }}
                />
              )}

              {activeTab === 'learn' && (
                <LearnView
                  state={state}
                  questions={learnBank}
                  initialDomainId={learnDomainId}
                  initialSkillId={learnSkillId}
                  restoreContext={pendingLearnRestore}
                  onConsumeRestoreContext={() => setPendingLearnRestore(null)}
                  onRecordLearnAttempt={handleRecordLearnAttempt}
                  onToggleFlag={handleToggleLearnFlag}
                  onOpenFoundationLab={handleOpenFoundationFromLearn}
                  onOpenTutorForQuestion={(q, attempt) => {
                    setTutorQuestion(q);
                    setTutorAttempt(attempt);
                    const skName = SKILLS.find((s) => s.id === q.skillId)?.name;
                    setTutorTopic(skName);
                    setTutorSkillName(skName);
                    setTutorInitialPrompt(undefined);
                    setTutorOpen(true);
                  }}
                />
              )}

              {activeTab === 'practice' && (
                <PracticeView
                  state={state}
                  mode={practiceMode}
                  initialDrillMode={initialDrillMode}
                  initialDomainId={practiceDomainId}
                  initialSkillId={practiceSkillId}
                  allQuestions={allQuestions}
                  drillBank={drillBank}
                  restoreDrillContext={pendingDrillRestore}
                  onConsumeRestoreDrillContext={() => setPendingDrillRestore(null)}
                  onConsumeInitialDrillMode={() => setInitialDrillMode(null)}
                  onRecordAttempt={handleRecordAttempt}
                  onRecordDrillAttempt={handleRecordDrillAttempt}
                  onUpdateDrillAttemptErrorType={handleUpdateDrillAttemptErrorType}
                  onCompleteDrillSession={handleCompleteDrillSession}
                  onOpenFoundationFromDrill={handleOpenFoundationFromDrill}
                  onCompleteDiagnostic={handleCompleteDiagnostic}
                  onChangeMode={setPracticeMode}
                  onOpenTutorForQuestion={(q, attempt) => {
                    setTutorQuestion(q);
                    setTutorAttempt(attempt);
                    setTutorTopic(SKILLS.find((s) => s.id === q.skillId)?.name);
                    setTutorSkillName(SKILLS.find((s) => s.id === q.skillId)?.name);
                    setTutorOpen(true);
                  }}
                />
              )}

              {activeTab === 'daily' && (
                <DailyChallengeView
                  state={state}
                  onSaveDailyChallenge={handleSaveDailyChallenge}
                  onNavigateToDrill={() => setActiveTab('practice')}
                  onNavigateToExam={() => setActiveTab('simulator')}
                  onOpenTutorForQuestion={(q, attempt) => {
                    setTutorQuestion(q);
                    setTutorAttempt(attempt);
                    const skName = SKILLS.find((s) => s.id === q.skillId)?.name;
                    setTutorTopic(skName);
                    setTutorSkillName(skName);
                    setTutorInitialPrompt(undefined);
                    setTutorOpen(true);
                  }}
                />
              )}

              {activeTab === 'simulator' && (
                <ExamSimulatorView
                  state={state}
                  allQuestions={allQuestions}
                  onSaveExamResult={handleSaveExamResult}
                />
              )}

              {activeTab === 'progress' && (
                <ProgressView
                  state={state}
                  allQuestions={allQuestions}
                  openEditGoal={openEditGoalModal}
                  onClearOpenEditGoal={() => setOpenEditGoalModal(false)}
                  openPlanTab={openPlanTab}
                  onClearOpenPlanTab={() => setOpenPlanTab(false)}
                  onUpdateGoalAndPlan={handleUpdateGoalAndPlan}
                  onToggleMistakeReviewed={handleToggleMistakeReviewed}
                  onUpdateMistakeNote={handleUpdateMistakeNote}
                  onImportQuestions={handleImportQuestions}
                  onUpdateQuestionStatus={handleUpdateQuestionStatus}
                  onUpdateWeekCompletion={handleUpdateWeekCompletion}
                  onLaunchSkillPractice={(skillId, domainId) =>
                    launchPractice('practice', domainId, skillId)
                  }
                />
              )}
            </main>

            <TutorDrawer
              isOpen={tutorOpen}
              onClose={() => {
                setTutorOpen(false);
                setTutorInitialPrompt(undefined);
              }}
              activeTopic={tutorTopic}
              activeSkillName={tutorSkillName}
              activeQuestion={tutorQuestion}
              studentAttempt={tutorAttempt}
              initialPrompt={tutorInitialPrompt}
              onConsumeInitialPrompt={() => setTutorInitialPrompt(undefined)}
              masteryScore={tutorQuestion ? state.mastery[tutorQuestion.skillId]?.score : undefined}
            />
          </>
        )}

        <ShikoCompanion />
      </div>
    </ShikoProvider>
  );
}
