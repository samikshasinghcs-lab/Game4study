/**
 * Structured Resource Blueprint encoding transferable rules, distractor mechanics,
 * legacy paper-SAT exclusions, and Foundations Lab reference material extracted from
 * the workspace reference PDFs (including Barron's SAT Study Guide Premium 2023).
 *
 * Architecture rule: Resources influence question construction structurally through
 * archetypes, validation gates, metadata, and Foundations reference material —
 * not by dumping raw text into a single large prompt.
 */

export interface ResourceSourceMeta {
  id: string;
  fileName: string;
  assetPath: string;
  title: string;
  formatEra: 'digital_sat' | 'legacy_paper_sat';
  role: string;
  keyConstraints: string[];
}

export interface LegacyExclusionRule {
  id: string;
  label: string;
  appliesTo: 'math' | 'rw' | 'both';
  reason: string;
  destination: 'foundations_lab' | 'exclude_from_sat';
  sourceRef: string;
}

export interface DistractorPatternDef {
  id: string;
  subject: 'math' | 'rw';
  domainId: string;
  label: string;
  trapMechanism: string;
  detectionHint: string;
  sourceRef: string;
}

export interface FoundationVocabEntry {
  word: string;
  category: 'question_stem' | 'academic_passage';
  meaning: string;
  satCue: string;
}

export interface ConfusedGrammarPair {
  pair: string;
  rule: string;
  quickCheck: string;
}

export const RESOURCE_SOURCES: ResourceSourceMeta[] = [
  {
    id: 'SRC-BARRONS-2023',
    fileName: 'sat_book_49mb_514032f5.pdf',
    assetPath: '/assets/aistudio/sat_book_49mb_514032f5.pdf',
    title: "Barron's SAT Study Guide Premium 2023",
    formatEra: 'legacy_paper_sat',
    role: 'Transferable math/grammar strategies, distractor traps, prerequisite foundations, and academic stem vocabulary (filtered strictly for Digital SAT).',
    keyConstraints: [
      'Legacy paper SAT source — never emit long 500–750w passages, line numbers, paired evidence questions, or "NO CHANGE" options.',
      'Exclude imaginary/complex numbers (i = √−1) from Digital SAT Math feeds.',
      'Convert high-value trap patterns and prerequisite concepts into reusable archetypes and Foundations Lab references.',
    ],
  },
  {
    id: 'SRC-DIGITAL-PT10',
    fileName: 'sat-practice-test-10-digital_4dda8203.pdf',
    assetPath: '/assets/aistudio/sat-practice-test-10-digital_4dda8203.pdf',
    title: 'Digital SAT Practice Test 10',
    formatEra: 'digital_sat',
    role: 'Digital SAT pacing, single-passage micro-item structure, two-stage adaptive difficulty spread, and SPR conventions.',
    keyConstraints: [
      'Every Reading & Writing item uses one short discrete passage (under ~185 words) or structured bullet notes.',
      'Two-stage adaptive module weighting across the 8 official Digital SAT domains.',
    ],
  },
  {
    id: 'SRC-WORKBOOK-2025',
    fileName: 'SAT-Workbook-Aug2025_30417501.pdf',
    assetPath: '/assets/aistudio/SAT-Workbook-Aug2025_30417501.pdf',
    title: 'Digital SAT Workbook (Aug 2025)',
    formatEra: 'digital_sat',
    role: 'Modern Digital SAT question taxonomy across easy/medium/hard/very-hard cognitive complexity.',
    keyConstraints: [
      'Align stems directly to the 22 official Digital SAT skills across 4 Math and 4 RW domains.',
    ],
  },
  {
    id: 'SRC-SUPPLEMENT-REF',
    fileName: '1745576027_3c469133.pdf',
    assetPath: '/assets/aistudio/1745576027_3c469133.pdf',
    title: 'SAT Reference Supplement',
    formatEra: 'digital_sat',
    role: 'Reference sheet formulas, geometry invariants, and supplemental skill definitions.',
    keyConstraints: [
      'Use standard reference formulas (special right triangles, volume, circles, radians) without redundant formula recall prompts.',
    ],
  },
];

export const LEGACY_EXCLUSION_RULES: LegacyExclusionRule[] = [
  {
    id: 'LEG-MATH-COMPLEX',
    label: 'Imaginary & complex numbers (i = √−1)',
    appliesTo: 'math',
    reason: "Covered in Barron's 2023 Math (pp. 971–975) for the paper SAT, but removed from the Digital SAT Math syllabus.",
    destination: 'exclude_from_sat',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'LEG-RW-NO-CHANGE',
    label: '"NO CHANGE" answer choices',
    appliesTo: 'rw',
    reason: 'Legacy paper Writing & Language format. Digital SAT Conventions always use four direct textual options.',
    destination: 'exclude_from_sat',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'LEG-RW-LINE-REFS',
    label: 'Line-number references (e.g., "As used in line 30")',
    appliesTo: 'rw',
    reason: 'Digital SAT presents short discrete passages with no numbered lines.',
    destination: 'exclude_from_sat',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'LEG-RW-PAIRED-EVIDENCE',
    label: 'Two-part paired evidence ("previous question")',
    appliesTo: 'rw',
    reason: 'Every Digital SAT RW item is self-contained; paired questions do not exist on the adaptive digital exam.',
    destination: 'exclude_from_sat',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'LEG-RW-LONG-PASSAGE',
    label: 'Long multi-paragraph passages (> 185 words)',
    appliesTo: 'rw',
    reason: 'Paper SAT passages ran 500–750 words for 10–11 questions; Digital SAT passages are short single-item texts.',
    destination: 'exclude_from_sat',
    sourceRef: 'SRC-DIGITAL-PT10',
  },
  {
    id: 'LEG-RW-PLACEMENT',
    label: 'Sentence placement / Keep-or-Delete prompts',
    appliesTo: 'rw',
    reason: 'Prompts like "after sentence 3" or "Should the writer keep or delete" belong to legacy paper Writing & Language.',
    destination: 'exclude_from_sat',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'LEG-FND-PREREQ',
    label: 'Single-step arithmetic, PEMDAS, fractions, and flashcard vocabulary',
    appliesTo: 'both',
    reason: 'Essential building blocks for learners, so they are preserved and practiced inside Foundations Lab rather than mixed into official SAT feeds.',
    destination: 'foundations_lab',
    sourceRef: 'SRC-BARRONS-2023',
  },
];

export const DISTRACTOR_PATTERN_LIBRARY: DistractorPatternDef[] = [
  {
    id: 'DIST-MATH-TARGET',
    subject: 'math',
    domainId: 'math_algebra',
    label: 'Intermediate variable instead of target expression',
    trapMechanism: 'Solving for x accurately when the prompt asks for x + 4, 2x − 1, or the decrease amount rather than the new value.',
    detectionHint: 'Underline the exact target quantity before solving.',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'DIST-MATH-SIGN-FLIP',
    subject: 'math',
    domainId: 'math_algebra',
    label: 'Missing inequality sign flip or sign distribution',
    trapMechanism: 'Dividing by a negative without reversing the inequality direction or dropping a negative across parentheses.',
    detectionHint: 'Test a concrete boundary value in the original inequality.',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'DIST-MATH-PCT-BASE',
    subject: 'math',
    domainId: 'math_data',
    label: 'Additive or wrong-base percent change',
    trapMechanism: 'Adding +20% and −20% to claim 0%, or dividing by the original base instead of the updated base.',
    detectionHint: 'Chain multiplicative factors (1 ± r) sequentially.',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'DIST-MATH-COND-DENOM',
    subject: 'math',
    domainId: 'math_data',
    label: 'Grand total instead of conditional denominator',
    trapMechanism: 'Using the entire table total when the prompt says "given" or "of those who".',
    detectionHint: 'Circle the conditioning row or column total first.',
    sourceRef: 'SRC-DIGITAL-PT10',
  },
  {
    id: 'DIST-MATH-RADIUS-DIAMETER',
    subject: 'math',
    domainId: 'math_geometry',
    label: 'Diameter vs. radius or r² vs. r confusion',
    trapMechanism: 'Reporting r² directly from a circle equation or plugging diameter into πr² / (4/3)πr³.',
    detectionHint: 'Always take √ of the constant term and verify whether the stem asks for r or 2r.',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'DIST-MATH-EXTRANEOUS',
    subject: 'math',
    domainId: 'math_advanced',
    label: 'Unchecked extraneous or excluded root',
    trapMechanism: 'Keeping a squared-equation root that yields a negative under an even radical or zeroes a denominator.',
    detectionHint: 'Substitute every candidate root back into the original equation.',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'DIST-RW-SURFACE-MATCH',
    subject: 'rw',
    domainId: 'rw_info_ideas',
    label: 'Exact-wording surface match or true-but-irrelevant row',
    trapMechanism: 'Repeats exact nouns or accurate table numbers that do not logically support the stated claim.',
    detectionHint: 'Check both factual truth and logical relevance to the claim.',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'DIST-RW-EXTREME',
    subject: 'rw',
    domainId: 'rw_info_ideas',
    label: 'Extreme or out-of-scope generalization',
    trapMechanism: 'Replaces measured language with "always", "never", "only", or unproven causal leaps.',
    detectionHint: 'Match certainty level directly to the passage wording.',
    sourceRef: 'SRC-DIGITAL-PT10',
  },
  {
    id: 'DIST-RW-SYNONYM-CANCEL',
    subject: 'rw',
    domainId: 'rw_expression',
    label: 'Synonymous transition pair / wrong polarity',
    trapMechanism: 'Includes a transition echoing the wrong logical charge (e.g., contrast instead of cause-effect).',
    detectionHint: 'Label the logical bridge before peeking at answer choices; two identical-function options eliminate each other.',
    sourceRef: 'SRC-BARRONS-2023',
  },
  {
    id: 'DIST-RW-NEAREST-NOUN',
    subject: 'rw',
    domainId: 'rw_conventions',
    label: 'Nearest-noun agreement or comma splice',
    trapMechanism: 'Matches a finite verb to an intervening prepositional noun, or joins two independent clauses with only a comma.',
    detectionHint: 'Cross out prepositional phrases and test IC vs. DC on both sides of punctuation.',
    sourceRef: 'SRC-BARRONS-2023',
  },
];

/**
 * Curated Foundations Lab reference: high-frequency SAT question-stem terms and
 * academic vocabulary distilled from Barron's 2023 appendix, kept strictly inside
 * Foundations Lab (never turned into flashcard items inside SAT-aligned feeds).
 */
export const FOUNDATIONS_VOCAB_REFERENCE: FoundationVocabEntry[] = [
  { word: 'attribute', category: 'question_stem', meaning: 'Assign a cause, quality, or source to something.', satCue: 'Check who or what the passage credits for an effect.' },
  { word: 'concede', category: 'question_stem', meaning: 'Acknowledge that a point or objection is partly valid.', satCue: 'Signals a partial shift before the author’s main claim.' },
  { word: 'convey', category: 'question_stem', meaning: 'Communicate an idea, tone, or feeling.', satCue: 'Avoid literal word swaps; summarize the overall effect.' },
  { word: 'explicit', category: 'question_stem', meaning: 'Stated clearly and directly in the text.', satCue: 'Requires direct textual phrasing, not inference.' },
  { word: 'implicit', category: 'question_stem', meaning: 'Suggested by premises without being directly stated.', satCue: 'Must still be logically forced by the passage.' },
  { word: 'infer', category: 'question_stem', meaning: 'Draw a strictly supported conclusion from given facts.', satCue: 'Reject leaps relying on outside assumptions.' },
  { word: 'postulate', category: 'question_stem', meaning: 'Put forward a hypothesis or assumption as a basis for reasoning.', satCue: 'Distinguish a hypothesis from a proven finding.' },
  { word: 'quantify', category: 'question_stem', meaning: 'Measure or express a concept as a numeric value.', satCue: 'Common in table, graph, and experimental claims.' },
  { word: 'undermine', category: 'question_stem', meaning: 'Weaken the validity or force of an argument or theory.', satCue: 'Look for counterevidence contradicting a premise.' },
  { word: 'qualify', category: 'question_stem', meaning: 'Limit or narrow a broad statement with conditions.', satCue: 'Often signals a middle-ground thesis, not a full rejection.' },
  { word: 'empirical', category: 'academic_passage', meaning: 'Based on observation or experiment rather than theory alone.', satCue: 'Paired with fieldwork, measurements, or trials.' },
  { word: 'corroborate', category: 'academic_passage', meaning: 'Confirm or add independent support to a claim or finding.', satCue: 'Opposite of refute or contradict.' },
  { word: 'ameliorate', category: 'academic_passage', meaning: 'Make a difficult condition or problem better.', satCue: 'Positive shift word in policy and ecology texts.' },
  { word: 'ubiquitous', category: 'academic_passage', meaning: 'Present or encountered everywhere.', satCue: 'Signals widespread adoption or distribution.' },
  { word: 'mitigate', category: 'academic_passage', meaning: 'Reduce the severity or harm of something.', satCue: 'Often used for climate, risk, or bias controls.' },
  { word: 'check (v.)', category: 'academic_passage', meaning: 'Secondary meaning: restrain, slow, or hold in control.', satCue: 'Classic Words-in-Context trap — test secondary sense.' },
  { word: 'material (adj.)', category: 'academic_passage', meaning: 'Secondary meaning: significant, relevant, or consequential.', satCue: 'Not always "physical fabric" in formal prose.' },
  { word: 'sanction (v.)', category: 'academic_passage', meaning: 'Secondary meaning: authorize/approve (or penalize, by context).', satCue: 'Polarity depends completely on surrounding clues.' },
];

export const FOUNDATIONS_CONFUSED_PAIRS: ConfusedGrammarPair[] = [
  { pair: 'its / it’s / its’', rule: 'its = possessive; it’s = it is / it has; its’ is never standard English.', quickCheck: 'Try replacing with "it is".' },
  { pair: 'whose / who’s', rule: 'whose = possessive; who’s = who is / who has.', quickCheck: 'Try replacing with "who is".' },
  { pair: 'their / there / they’re', rule: 'their = possessive; there = location/existence; they’re = they are.', quickCheck: 'Swap in "they are" or "here".' },
  { pair: 'affect / effect', rule: 'affect = usually verb (influence); effect = usually noun (result).', quickCheck: 'Does it take "the" or "an"? Usually effect.' },
  { pair: 'than / then', rule: 'than = comparison; then = sequence in time.', quickCheck: 'Use "than" after -er adjectives or "more/less".' },
  { pair: 'assure / ensure / insure', rule: 'assure = reassure a person; ensure = make certain; insure = financial policy.', quickCheck: 'Check whether the object is a person, outcome, or asset.' },
];
