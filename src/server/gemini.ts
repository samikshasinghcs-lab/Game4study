import { GoogleGenAI } from '@google/genai';
import type { TutorMode } from '../types/sat.ts';
import {
  classifyTutorDepth,
  thinkingLevelForDepth,
  type TutorDepth,
} from '../lib/mathFormat.ts';

let client: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('AI tutor is not configured yet. Please ensure GEMINI_API_KEY is set in Settings > Secrets.');
  }
  if (!client) {
    client = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return client;
}

export interface TutorHistoryTurn {
  role: 'student' | 'tutor';
  text: string;
}

export interface TutorRequestContext {
  mode: TutorMode;
  topic?: string;
  skillName?: string;
  questionText?: string;
  passage?: string;
  options?: Record<string, string>;
  studentAttempt?: string;
  studentMessage: string;
  hintLevel?: number;
  masteryScore?: number;
  prerequisites?: string[];
  difficulty?: string;
  history?: TutorHistoryTurn[];
}

const MATH_STYLE_RULE = `Formatting: Write clean readable math using plain symbols (=, +, −, ×, ÷, ≤, ≥, ≠, √, π) and simple fractions like 1/2 or (x + 6)/2. Never wrap math in $, $$, \\(, \\), \\[, or \\]. Never use LaTeX backslash commands.`;

const DEPTH_RULES: Record<TutorDepth, string> = {
  simple:
    'Length rule: Reply in 1–3 short, direct sentences (under 65 words) in plain everyday English. Answer only what was asked. No intro, no conclusion, no repeating the question, no history, no axioms, no Peano axioms, no "successor" jargon, no philosophy, and no extra mini-lessons.',
  foundational:
    'Length rule: Explain in 3–6 very short numbered steps or sentences (under 110 words). Answer only the question asked with one quick concrete example if helpful. No intro, no conclusion, no repeating the question, no history, no Peano axioms, and no tangents.',
  sat_problem:
    'Length rule: Show 4–8 concise numbered steps (under 140 words) with the final answer clearly stated on its own line. Explain why each step works in a few words. No filler intro, no long outro, no repeating the question verbatim.',
  comprehensive:
    'Length rule: The student explicitly asked for a full lesson. Give a clear, structured lesson with intuition, key steps, a worked example, and a quick practice check.',
};

const FAST_TUTOR_MODEL = 'gemini-3.5-flash-lite';

function buildSystemInstruction(mode: TutorMode, depth: TutorDepth): string {
  if (mode === 'hint') {
    return [
      'You are SAT QUEST Hint Guide — warm, brief, encouraging.',
      'Give ONLY ONE hint matching the requested level (1 = concept nudge, 2 = first step, 3 = setup without solving).',
      'Strictly do NOT reveal the final answer letter or number. End with 1 short guiding question.',
      'Max 2–3 short sentences.',
      MATH_STYLE_RULE,
    ].join('\n');
  }

  if (mode === 'detective') {
    return [
      'You are SAT QUEST Detective — kind, direct error-diagnosis coach.',
      'Pinpoint the single exact mistake in the student attempt, why it breaks the rule, and 1 quick self-check rule.',
      DEPTH_RULES[depth],
      MATH_STYLE_RULE,
    ].join('\n');
  }

  if (mode === 'challenge') {
    return [
      'You are SAT QUEST Challenge Architect.',
      'Generate ONE original, unambiguous Digital SAT-style question matching the requested skill and difficulty.',
      'Output valid JSON ONLY matching the provided schema. Do not copy copyrighted College Board passages or questions.',
    ].join('\n');
  }

  return [
    'You are SAT QUEST Tutor — warm, crystal-clear, direct Digital SAT teacher.',
    'Always match the complexity of the question. Never add unrelated history, axioms, philosophy, fluff, greetings, or sign-offs.',
    DEPTH_RULES[depth],
    MATH_STYLE_RULE,
  ].join('\n');
}

function buildInputPrompt(ctx: TutorRequestContext): string {
  const parts: string[] = [];

  if (ctx.skillName) parts.push(`Skill: ${ctx.skillName}`);
  else if (ctx.topic) parts.push(`Topic: ${ctx.topic}`);

  if (ctx.passage) parts.push(`Passage: ${ctx.passage.slice(0, 1200)}`);
  if (ctx.questionText) parts.push(`Problem: ${ctx.questionText.slice(0, 600)}`);
  if (ctx.options) {
    parts.push(`Options: ${Object.entries(ctx.options).map(([k, v]) => `${k}) ${v}`).join(' | ')}`);
  }
  if (ctx.studentAttempt) parts.push(`Student attempt: ${ctx.studentAttempt.slice(0, 300)}`);
  if (ctx.mode === 'hint') parts.push(`Hint level: ${ctx.hintLevel ?? 1} of 3`);
  if (ctx.mode === 'challenge' && ctx.difficulty) parts.push(`Difficulty: ${ctx.difficulty}`);

  // Keep only the last 2 conversation turns max for snappy follow-ups
  if (Array.isArray(ctx.history) && ctx.history.length > 0) {
    const recent = ctx.history.slice(-2);
    const historyBlock = recent
      .map((t) => `${t.role === 'student' ? 'Student' : 'Tutor'}: ${t.text.slice(0, 400)}`)
      .join('\n');
    parts.push(`Recent context:\n${historyBlock}`);
  }

  parts.push(`Question: ${ctx.studentMessage}`);
  return parts.join('\n\n');
}

export async function streamTutorInteraction(
  ctx: TutorRequestContext,
  onDelta: (text: string) => void,
  signal?: AbortSignal,
): Promise<{
  reply: string;
  mode: TutorMode;
  depth: TutorDepth;
  thinkingLevel: 'minimal' | 'low';
  ttftMs: number;
  totalMs: number;
}> {
  const ai = getAiClient();
  const hasProblemContext = Boolean(ctx.questionText || ctx.passage);
  const depth = classifyTutorDepth(ctx.studentMessage, ctx.mode, hasProblemContext);
  const thinkingLevel = thinkingLevelForDepth(depth);
  const systemInstruction = buildSystemInstruction(ctx.mode, depth);
  const input = buildInputPrompt(ctx);

  const startedAt = Date.now();
  let ttftMs = 0;
  let fullText = '';

  const stream = await ai.interactions.create({
    model: FAST_TUTOR_MODEL,
    system_instruction: systemInstruction,
    input,
    store: false,
    stream: true,
    generation_config: {
      thinking_level: thinkingLevel,
    },
  });

  for await (const event of stream) {
    if (signal?.aborted) break;
    if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
      if (ttftMs === 0) {
        ttftMs = Date.now() - startedAt;
      }
      fullText += event.delta.text;
      onDelta(event.delta.text);
    }
  }

  const totalMs = Date.now() - startedAt;
  const trimmed = fullText.trim();
  if (!trimmed && !signal?.aborted) {
    throw new Error('The AI tutor returned an empty response. Please try again.');
  }

  return {
    reply: trimmed,
    mode: ctx.mode,
    depth,
    thinkingLevel,
    ttftMs: ttftMs || totalMs,
    totalMs,
  };
}

export async function runTutorInteraction(
  ctx: TutorRequestContext,
): Promise<{ reply: string; mode: TutorMode; depth: TutorDepth; thinkingLevel: 'minimal' | 'low' }> {
  const ai = getAiClient();
  const hasProblemContext = Boolean(ctx.questionText || ctx.passage);
  const depth = classifyTutorDepth(ctx.studentMessage, ctx.mode, hasProblemContext);
  const thinkingLevel = thinkingLevelForDepth(depth);

  const interaction = await ai.interactions.create({
    model: FAST_TUTOR_MODEL,
    system_instruction: buildSystemInstruction(ctx.mode, depth),
    input: buildInputPrompt(ctx),
    store: false,
    generation_config: {
      thinking_level: thinkingLevel,
    },
    ...(ctx.mode === 'challenge'
      ? {
          response_format: {
            type: 'text' as const,
            mime_type: 'application/json' as const,
            schema: {
              type: 'object',
              properties: {
                questionText: { type: 'string' },
                passage: { type: 'string' },
                options: {
                  type: 'object',
                  properties: {
                    A: { type: 'string' },
                    B: { type: 'string' },
                    C: { type: 'string' },
                    D: { type: 'string' },
                  },
                  required: ['A', 'B', 'C', 'D'],
                },
                correctAnswer: { type: 'string' },
                solutionSteps: { type: 'array', items: { type: 'string' } },
                verificationStep: { type: 'string' },
                misconceptionTags: { type: 'array', items: { type: 'string' } },
              },
              required: ['questionText', 'options', 'correctAnswer', 'solutionSteps', 'verificationStep'],
            },
          },
        }
      : {}),
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI tutor returned an empty response. Please try again.');
  }

  return { reply: text, mode: ctx.mode, depth, thinkingLevel };
}
