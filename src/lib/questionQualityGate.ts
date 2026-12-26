import { evaluateSatAuthenticity, FOUNDATIONS_ONLY_QUESTION_IDS, OFFICIAL_SAT_DOMAINS } from './satAuthenticity.ts';
import type { LearnDifficulty, LearnQuestion, QuestionItem } from '../types/sat.ts';

export type QuestionSystemType = 'learn' | 'drill' | 'daily_challenge' | 'mock';

export interface QuestionSystemValidationResult {
  passed: boolean;
  system: QuestionSystemType;
  reasons: string[];
  overallScore: number;
}

/**
 * Centralized non-negotiable validation gate enforced across Learn, Drill,
 * Daily Hard SAT Challenge, and Daily Full-Length Mock Exam.
 * Rejects legacy paper-SAT artifacts, Foundations leaks, invalid answer keys,
 * missing explanations, unlinked archetypes, and difficulty mismatches.
 */
export function validateQuestionForSystem(
  q: QuestionItem & { learnDifficulty?: LearnDifficulty; conceptSummary?: string },
  system: QuestionSystemType,
): QuestionSystemValidationResult {
  const reasons: string[] = [];
  const auth = evaluateSatAuthenticity(q);

  if (FOUNDATIONS_ONLY_QUESTION_IDS.has(q.id)) {
    reasons.push('Foundations prerequisite item cannot enter SAT practice or mock systems.');
  }
  if (!OFFICIAL_SAT_DOMAINS.has(q.domainId)) {
    reasons.push(`Domain "${q.domainId}" is outside the 8 official Digital SAT domains.`);
  }
  if (!auth.passedMandatoryGates) {
    reasons.push(...auth.gateFailures);
  }
  if (auth.overallScore < 78) {
    reasons.push(`Authenticity score ${auth.overallScore} is below required 78 threshold.`);
  }

  // Explanation & distractor completeness
  if (!q.verificationStep || q.verificationStep.trim().length < 10) {
    reasons.push('Missing meaningful verification/explanation summary.');
  }
  if (q.format === 'multiple_choice') {
    const wrongKeys = Object.keys(q.options ?? {}).filter((k) => k !== q.correctAnswer);
    const explainedCount = wrongKeys.filter(
      (k) => typeof q.distractorExplanations?.[k] === 'string' && q.distractorExplanations[k].trim().length >= 8,
    ).length;
    if (explainedCount < 3) {
      reasons.push(`Expected 3 detailed distractor explanations (found ${explainedCount}).`);
    }
  }

  // Strict system-level difficulty rules
  if (system === 'daily_challenge') {
    const isHard =
      q.learnDifficulty === 'hard' ||
      q.learnDifficulty === 'very_hard' ||
      q.difficulty === 'advanced' ||
      q.satDifficulty === 'hard';
    if (!isHard) {
      reasons.push('Daily Hard SAT Challenge only accepts hard or very_hard SAT questions.');
    }
  }

  if (system === 'drill' && (!q.misconceptionTags || q.misconceptionTags.length === 0)) {
    reasons.push('Drill questions must carry at least one misconception tag.');
  }

  return {
    passed: reasons.length === 0,
    system,
    reasons,
    overallScore: auth.overallScore,
  };
}

function normalizeFingerprint(q: QuestionItem): string {
  const passage = (q.passage ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const stem = (q.questionText ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return `${passage}||${stem}`;
}

function normalizeTemplateSignature(q: QuestionItem): string {
  // Replace numbers with # to detect clone templates with only numbers swapped
  const passage = (q.passage ?? '')
    .toLowerCase()
    .replace(/\d+(\.\d+)?/g, '#')
    .replace(/[^a-z0-9#]+/g, ' ')
    .trim();
  const stem = (q.questionText ?? '')
    .toLowerCase()
    .replace(/\d+(\.\d+)?/g, '#')
    .replace(/[^a-z0-9#]+/g, ' ')
    .trim();
  return `${passage}||${stem}`;
}

export interface DuplicateAuditResult {
  exactDuplicates: Array<[string, string]>;
  templateClones: Array<[string, string]>;
  idCollisions: string[];
}

/**
 * Checks for ID collisions, exact passage+question duplicates, and number-swapped template clones
 * within a bank or across two distinct system banks.
 */
export function auditBankDuplicates(
  primary: Array<QuestionItem | LearnQuestion>,
  secondary: Array<QuestionItem | LearnQuestion> = [],
): DuplicateAuditResult {
  const exactDuplicates: Array<[string, string]> = [];
  const templateClones: Array<[string, string]> = [];
  const idCollisions: string[] = [];

  if (secondary.length === 0) {
    const seenIds = new Set<string>();
    const seenExact = new Map<string, string>();
    const seenTemplate = new Map<string, string>();
    for (const q of primary) {
      if (seenIds.has(q.id)) idCollisions.push(q.id);
      seenIds.add(q.id);

      const fp = normalizeFingerprint(q);
      const prevExact = seenExact.get(fp);
      if (prevExact) {
        exactDuplicates.push([prevExact, q.id]);
      } else {
        seenExact.set(fp, q.id);
      }

      const tpl = normalizeTemplateSignature(q);
      // Only flag template clones for math items (RW items often share standard stems without passages? passages differ so safe!)
      if (tpl.length > 40) {
        const prevTpl = seenTemplate.get(tpl);
        if (prevTpl && prevTpl !== prevExact) {
          templateClones.push([prevTpl, q.id]);
        } else if (!prevTpl) {
          seenTemplate.set(tpl, q.id);
        }
      }
    }
    return { exactDuplicates, templateClones, idCollisions };
  }

  const pIds = new Set(primary.map((q) => q.id));
  const pExact = new Map(primary.map((q) => [normalizeFingerprint(q), q.id]));
  const pTemplate = new Map<string, string>(
    primary
      .map((q): [string, string] => [normalizeTemplateSignature(q), q.id])
      .filter(([tpl]) => tpl.length > 40),
  );

  for (const q of secondary) {
    if (pIds.has(q.id)) idCollisions.push(q.id);
    const fp = normalizeFingerprint(q);
    if (pExact.has(fp)) exactDuplicates.push([pExact.get(fp)!, q.id]);
    const tpl = normalizeTemplateSignature(q);
    if (tpl.length > 40 && pTemplate.has(tpl) && pTemplate.get(tpl) !== pExact.get(fp)) {
      templateClones.push([pTemplate.get(tpl)!, q.id]);
    }
  }

  return { exactDuplicates, templateClones, idCollisions };
}
