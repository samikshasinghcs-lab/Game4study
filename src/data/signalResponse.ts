export interface SignalResponseTip {
  id: string;
  subject: 'math' | 'rw';
  domainId: string;
  title: string;
  signal: string;
  response: string;
  quickCheck: string;
}

/**
 * Original SAT QUEST "Signal & Response" strategy reference cards.
 * Structured pedagogically around spotting question clues and choosing the clearest strategy.
 */
export const SIGNAL_RESPONSE_TIPS: SignalResponseTip[] = [
  {
    id: 'sr_math_plug',
    subject: 'math',
    domainId: 'math_algebra',
    title: 'Test the Answer Choices',
    signal: 'A single-variable equation asks for the value of x (or a system asks for an ordered pair) and choices are simple numbers.',
    response: 'Substitute choices directly (start with the middle choice!) to see which one balances both sides cleanly.',
    quickCheck: 'Verify both equations when testing a coordinate pair in a system.',
  },
  {
    id: 'sr_math_pick',
    subject: 'math',
    domainId: 'math_advanced',
    title: 'Pick Friendly Numbers',
    signal: 'The prompt says "equivalent," "must be true," or uses unknown constants like a, b, or c.',
    response: 'Choose small, distinct values (avoid 0 or 1 at first) that obey the problem rules, evaluate the original expression, and match the choice.',
    quickCheck: 'If two choices match your number, try a second friendly number (like a negative or fraction).',
  },
  {
    id: 'sr_math_in_terms',
    subject: 'math',
    domainId: 'math_algebra',
    title: '"In Terms Of" Isolation',
    signal: 'The stem asks for one variable "in terms of" the others, and each choice starts with that variable isolated.',
    response: 'Clear denominators first, undo operations in reverse order, and check sign flips when multiplying or dividing by a negative.',
    quickCheck: 'Plug simple numbers into the original equation and your rearranged formula to confirm agreement.',
  },
  {
    id: 'sr_math_prob',
    subject: 'math',
    domainId: 'math_data',
    title: 'Denominator First in Probability',
    signal: 'Two-way table with words like "of those who," "given that," or "if selected from..."',
    response: 'Lock the restricted subgroup total as your denominator before counting favorable outcomes for the numerator.',
    quickCheck: 'Never default to the grand total when the prompt narrows the group.',
  },
  {
    id: 'sr_math_circles',
    subject: 'math',
    domainId: 'math_geometry',
    title: 'Circle & Radian Quick Decode',
    signal: 'Circle equations in (x − h)² + (y − k)² = r² form, or angles given with π radians.',
    response: 'Flip the signs inside parentheses for center (h, k), take the square root of the right side for r, and swap π = 180° for radians.',
    quickCheck: 'Also check whether a geometry diagram says "Note: Figure not drawn to scale."',
  },
  {
    id: 'sr_rw_verbs',
    subject: 'rw',
    domainId: 'rw_conventions',
    title: 'Verb Subject-Cross-Out',
    signal: 'Answer choices vary the same verb across singular/plural forms or tenses.',
    response: 'Cross out prepositional or comma phrases between subject and verb, match with the "he/she vs. they" test, then check surrounding tense.',
    quickCheck: 'Watch for singular words like "each," "everyone," or gerund ("-ing") subjects.',
  },
  {
    id: 'sr_rw_boundaries',
    subject: 'rw',
    domainId: 'rw_conventions',
    title: 'Independent Clause Check',
    signal: 'Choices swap commas, semicolons, periods, colons, or FANBOYS between clauses.',
    response: 'Test whether both sides can stand as complete sentences. Use a period, semicolon, or comma + FANBOYS for two complete clauses — never just a comma.',
    quickCheck: 'A colon must always come after a complete independent clause.',
  },
  {
    id: 'sr_rw_cp',
    subject: 'rw',
    domainId: 'rw_conventions',
    title: 'Comma-Pair Cross-Out',
    signal: 'A descriptive phrase sits in the middle of a sentence surrounded by commas, dashes, or parentheses.',
    response: 'Read the sentence with that middle phrase removed. If it stays complete and clear, wrap it in a MATCHING pair of punctuation marks.',
    quickCheck: 'Never mix one comma with one dash; "that" essential clauses take no commas.',
  },
  {
    id: 'sr_rw_modifiers',
    subject: 'rw',
    domainId: 'rw_conventions',
    title: 'Opening Modifier Target',
    signal: 'A sentence starts with a descriptive phrase followed by a comma, and choices reorder the second half.',
    response: 'Ask who or what the opening phrase describes — that exact noun must appear immediately after the comma.',
    quickCheck: 'Make sure inanimate objects aren’t accidentally performing human actions.',
  },
  {
    id: 'sr_rw_transitions',
    subject: 'rw',
    domainId: 'rw_expression',
    title: 'Bridge Logic Before Choices',
    signal: 'Choices offer transition words such as "However," "Therefore," "Similarly," or "For example."',
    response: 'Cover the choices, summarize Sentence 1 and Sentence 2 in plain words, name the relationship (contrast, cause, example, continuation), then pick the match.',
    quickCheck: 'If two choices mean the exact same transition (e.g., "thus" and "therefore"), both are usually distractors.',
  },
  {
    id: 'sr_rw_claims',
    subject: 'rw',
    domainId: 'rw_info_ideas',
    title: 'Literal Evidence & Scope',
    signal: 'Prompts ask which finding supports a hypothesis, matches a chart, or logically completes the text.',
    response: 'Match the exact cause, subject, and trend in the passage or graphic. Eliminate choices that drift off-topic or claim exact numbers from a sample.',
    quickCheck: 'Inferences stay strictly inside what the text forces — avoid big leaps.',
  },
];

export const MATH_REFERENCE_FORMULAS = [
  { name: 'Circle Area & Circumference', formula: 'A = πr²  ·  C = 2πr' },
  { name: 'Rectangle Area', formula: 'A = lw' },
  { name: 'Triangle Area', formula: 'A = ½bh' },
  { name: 'Pythagorean Theorem', formula: 'c² = a² + b²' },
  { name: '30°–60°–90° Triangle', formula: 'sides: x : x√3 : 2x' },
  { name: '45°–45°–90° Triangle', formula: 'sides: s : s : s√2' },
  { name: 'Rectangular Prism Volume', formula: 'V = lwh' },
  { name: 'Cylinder Volume', formula: 'V = πr²h' },
  { name: 'Sphere Volume', formula: 'V = ⁴⁄₃πr³' },
  { name: 'Cone & Pyramid Volume', formula: 'V = ⅓πr²h  ·  V = ⅓lwh' },
  { name: 'Angles & Radians', formula: 'Circle = 360° = 2π rad  ·  Triangle = 180°' },
];

export const SPR_FORMATTING_TIPS = [
  'Enter up to 5 characters for positive answers (6 including the − sign for negative answers).',
  'Do not include symbols like $, %, or commas.',
  'Convert mixed numbers like 3 ½ to an improper fraction (7/2) or decimal (3.5).',
  'If a repeating decimal does not fit, round or truncate at the fourth digit (e.g., 2/3 or .6667).',
];
