import type { ConceptLesson } from '../types/sat.ts';

export const LESSONS: ConceptLesson[] = [
  {
    id: 'lesson_fractions_core',
    skillId: 'found_fractions_core',
    domainId: 'foundations_math',
    subject: 'foundations',
    title: 'Fractions from First Principles',
    subtitle: 'Why 1/2 + 1/3 is never 2/5 — understanding equal parts, denominators, and equivalence visually.',
    estimatedMinutes: 10,
    prerequisites: [],
    whyItMatters:
      'Fractions appear everywhere on the Digital SAT: linear equations, slope, ratios, probability, circle arcs, and rational expressions. Once you see a denominator as the SIZE of each slice rather than a number to add, every fraction rule becomes obvious.',
    modes: {
      intuitive:
        'Imagine two identical chocolate bars. You cut the first bar into 2 equal pieces and take 1 piece (that is 1/2). You cut the second bar into 3 equal pieces and take 1 piece (that is 1/3). You cannot say you have "2/5" of a bar because the two pieces are DIFFERENT sizes! First, cut both bars into 6 equal-sized pieces: 1/2 becomes 3 sixths, and 1/3 becomes 2 sixths. Now every piece is the exact same size, so 3 sixths + 2 sixths = 5 sixths (5/6).',
      visualCaption:
        'Use the interactive Fraction Lab on the left to adjust both fractions and toggle common-denominator subdivision. Watch how the slice widths align once both bars share the same denominator.',
      visualType: 'fraction_lab',
      mathematical:
        'A fraction a/b (with b ≠ 0) represents a copies of the unit fraction 1/b. Multiplying both numerator and denominator by the same nonzero integer k multiplies by k/k = 1, so (a·k)/(b·k) = a/b preserves value. Therefore: a/b + c/d = (ad)/(bd) + (cb)/(bd) = (ad + bc)/(bd).',
      practical:
        'In carpentry, cooking, and probability: mixing 1/2 cup of flour with 1/3 cup of sugar gives 5/6 cup total — clearly MORE than 1/2 cup! Notice that 2/5 = 0.40 is SMALLER than 1/2 = 0.50, proving immediately that adding denominators is impossible.',
      satApplication:
        'On the SAT, fractions appear inside equations like (x + 6)/2 = 5, slope calculations (y₂ − y₁)/(x₂ − x₁), conditional probability tables, and rational expressions like 2/x + 3/(x + 1).',
    },
    keyRules: [
      {
        name: 'Numerator vs. Denominator',
        statement: 'Denominator = how many equal parts make 1 whole. Numerator = how many of those parts you have.',
        whyItWorks: 'Because the denominator defines the unit size, changing it changes the size of each piece.',
      },
      {
        name: 'Equivalent Fractions',
        statement: 'a/b = (a × k) / (b × k) for any nonzero k.',
        whyItWorks: 'Cutting every slice into k smaller pieces multiplies the number of pieces by k while making each piece k times smaller, keeping total amount identical.',
      },
      {
        name: 'Addition & Subtraction Rule',
        statement: 'Only add or subtract numerators AFTER denominators match; keep the shared denominator.',
        whyItWorks: 'You count how many same-sized units you have total — the unit name ("sixths") does not get added together.',
      },
    ],
    commonTraps: [
      {
        wrongIdea: 'Adding straight across: 1/2 + 1/3 = 2/5',
        whyItFails: '2/5 (0.40) is smaller than 1/2 (0.50). You cannot add a positive piece and end up with less!',
        fix: 'Convert to a common denominator first (6): 3/6 + 2/6 = 5/6 (≈ 0.833).',
      },
      {
        wrongIdea: 'Multiplying only the denominator: 1/2 = 1/6',
        whyItFails: 'That shrinks the fraction to a third of its value instead of preserving equality.',
        fix: 'Multiply BOTH top and bottom by the exact same factor: (1 × 3)/(2 × 3) = 3/6.',
      },
    ],
    workedExample: {
      prompt: 'Evaluate 1/2 + 1/3 and explain why it cannot equal 2/5.',
      steps: [
        {
          title: 'Step 1 — Understand what each fraction means',
          expression: '1/2 and 1/3',
          explanation: '1/2 means 1 piece when a whole is cut into 2 equal pieces. 1/3 means 1 piece when the same whole is cut into 3 equal pieces.',
        },
        {
          title: 'Step 2 — Check why direct addition fails',
          expression: '2/5 = 0.40 < 0.50 = 1/2',
          explanation: 'If we added tops and bottoms to get 2/5, the sum would be smaller than 1/2 alone — mathematically impossible when adding a positive amount.',
        },
        {
          title: 'Step 3 — Find a shared piece size (Common Denominator)',
          expression: 'LCM(2, 3) = 6',
          explanation: 'Both 2 and 3 divide evenly into 6, so sixths are the simplest common slice size.',
          whyValid: 'Both halves and thirds partition cleanly into sixths.',
        },
        {
          title: 'Step 4 — Rewrite each fraction as an equivalent fraction over 6',
          expression: '1/2 = (1×3)/(2×3) = 3/6   and   1/3 = (1×2)/(3×2) = 2/6',
          explanation: 'Multiplying numerator and denominator by the same number multiplies by 1, preserving the value of each fraction.',
          whyValid: '3/3 = 1 and 2/2 = 1.',
        },
        {
          title: 'Step 5 — Combine the same-sized parts',
          expression: '3/6 + 2/6 = (3 + 2)/6 = 5/6',
          explanation: 'Now that all pieces are sixths, we simply count 3 sixths plus 2 sixths to get 5 sixths.',
        },
      ],
      verification: 'Decimal check: 1/2 = 0.50, 1/3 ≈ 0.333, sum ≈ 0.833. Check 5/6 = 0.833. Exact match!',
    },
  },
  {
    id: 'lesson_linear_equations',
    skillId: 'alg_linear_equations',
    domainId: 'math_algebra',
    subject: 'math',
    title: 'Solving Linear Equations with Balance & Inverse Operations',
    subtitle: 'Complete first-principles walkthrough of (x + 6) / 2 = 5 — why every single transformation preserves equality.',
    estimatedMinutes: 12,
    prerequisites: ['found_fractions_core', 'found_signed_ops'],
    whyItMatters:
      'Linear equations are the backbone of the Digital SAT Math section. Almost every advanced topic — systems, word problems, functions, and circle geometry — reduces to isolating an unknown step by step.',
    modes: {
      intuitive:
        'Think of an equation like a perfectly balanced scale. The equals sign (=) is the center pivot. Whatever is sitting on the left weighs the exact same as what is sitting on the right. If you double the left side, it tilts unless you double the right side too. Solving for x simply means unwrapping the operations around x in reverse order while keeping the scale level.',
      visualCaption:
        'Step through the Equation Balance Lab on the left. Watch the expression (x + 6) / 2 unwrap into x + 6 and finally x = 4 while both sides stay balanced.',
      visualType: 'equation_balance',
      mathematical:
        'Equality obeys the Properties of Equality: if A = B, then A·k = B·k (for k ≠ 0) and A − c = B − c. Multiplication undoes division because (A / c)·c = A·(c/c) = A·1 = A. Subtraction undoes addition because (x + c) − c = x + 0 = x.',
      practical:
        'Suppose two friends split a bill plus a $6 tip evenly, and each pays $5. What was the bill x? Equation: (x + 6) / 2 = 5. Doubling each share recovers the full bill+tip ($10). Subtracting the $6 tip leaves the original bill: $4.',
      satApplication:
        'SAT problems often hide the same structure inside word problems, formulas solved for another variable (like solving F = (9/5)C + 32 for C), or questions asking for 3x + 2 instead of x.',
    },
    keyRules: [
      {
        name: 'Reverse-Order Unwrapping',
        statement: 'Undo the outermost operation affecting x first.',
        whyItWorks: 'In (x + 6)/2, the +6 happens inside the fraction, then ÷2 wraps the whole top. So you must undo ÷2 before undoing +6.',
      },
      {
        name: 'Same Operation on Both Sides',
        statement: 'Every arithmetic step must apply to the entire left side and entire right side.',
        whyItWorks: 'Applying identical operations to equal quantities guarantees the new quantities remain equal.',
      },
      {
        name: 'Always Verify by Substitution',
        statement: 'Plug your final value back into the ORIGINAL equation.',
        whyItWorks: 'If both sides simplify to the same number, your solution is mathematically proven right — catching sign or arithmetic slips instantly.',
      },
    ],
    commonTraps: [
      {
        wrongIdea: 'Subtracting 6 first: x/2 = 5 − 6',
        whyItFails: 'The 6 is trapped inside the numerator divided by 2, so its real value is 6/2 = 3, not 6.',
        fix: 'Multiply both sides by 2 first to clear the denominator cleanly.',
      },
      {
        wrongIdea: 'Multiplying only the left side by 2: x + 6 = 5',
        whyItFails: 'That breaks equality — the left side doubled while the right side stayed the same.',
        fix: 'Multiply the right side by 2 as well: x + 6 = 10.',
      },
    ],
    workedExample: {
      prompt: 'Solve for x: (x + 6) / 2 = 5',
      steps: [
        {
          title: 'Step 1 — Understand the expression',
          expression: '(x + 6) / 2 = 5',
          explanation: 'Here, x is an unknown number. x + 6 means adding 6 to that unknown number. The entire expression (x + 6) is divided by 2, and the result equals 5.',
        },
        {
          title: 'Step 2 — Understand what we want',
          expression: 'Goal: x = ?',
          explanation: 'We want to isolate x on one side of the equals sign so we can read its exact numerical value.',
        },
        {
          title: 'Step 3 — Remove the division',
          expression: '((x + 6) / 2) × 2 = 5 × 2',
          explanation: 'To undo dividing by 2, multiply both sides by 2. We multiply BOTH sides so equality remains balanced.',
          whyValid: 'Multiplication Property of Equality: if A = B, then 2A = 2B.',
        },
        {
          title: 'Step 4 — Simplify both sides',
          expression: 'x + 6 = 10',
          explanation: 'On the left, dividing by 2 and multiplying by 2 are inverse operations, so they cancel to leave 1·(x + 6) = x + 6. On the right, 5 × 2 = 10.',
          whyValid: '(2/2) = 1, the multiplicative identity.',
        },
        {
          title: 'Step 5 — Isolate x',
          expression: '(x + 6) − 6 = 10 − 6',
          explanation: 'Now 6 is added to x. To undo adding 6, subtract 6 from BOTH sides to preserve balance.',
          whyValid: 'Subtraction Property of Equality.',
        },
        {
          title: 'Step 6 — Final result',
          expression: 'x = 4',
          explanation: 'Adding 6 and subtracting 6 cancel to 0 on the left, leaving x. On the right, 10 − 6 = 4.',
        },
      ],
      verification: 'Substitute x = 4 into original equation: (4 + 6) / 2 = 10 / 2 = 5. Since 5 = 5 is TRUE, x = 4 is verified!',
    },
  },
  {
    id: 'lesson_linear_functions',
    skillId: 'alg_linear_functions',
    domainId: 'math_algebra',
    subject: 'math',
    title: 'Slope, Intercepts & Linear Models',
    subtitle: 'Connecting constant rate of change, graphs, tables, and real-world units.',
    estimatedMinutes: 10,
    prerequisites: ['alg_linear_equations'],
    whyItMatters:
      'Linear functions account for the single highest volume of questions in SAT Algebra. Nearly every graph interpretation and modeling word problem boils down to distinguishing rate of change (slope) from starting value (y-intercept).',
    modes: {
      intuitive:
        'Slope answers: "Every time the input ticks up by 1, how much does the output jump (or drop)?" The y-intercept answers: "Where do we start when the input is 0?" Together they trace a perfectly straight line.',
      visualCaption: 'Explore how changing slope m tilts the line and changing y-intercept b shifts it vertically without altering steepness.',
      visualType: 'slope_line',
      mathematical: 'f(x) = mx + b, where m = (y₂ − y₁)/(x₂ − x₁) = Δy/Δx (units: output per 1 unit of input) and b = f(0).',
      practical: 'A water tank starts with 120 liters (b) and drains 8 liters per minute (m = −8): V(t) = 120 − 8t.',
      satApplication: 'Watch for questions asking to interpret the meaning of a number inside a formula, or tables where x does NOT start at 0.',
    },
    keyRules: [
      { name: 'Slope Formula', statement: 'm = (y₂ − y₁) / (x₂ − x₁)', whyItWorks: 'Measures vertical rise divided by horizontal run; consistent across any two points on a line.' },
      { name: 'Intercept Check', statement: 'Set x = 0 to find y-intercept; set y = 0 to find x-intercept.', whyItWorks: 'Points on the y-axis have x = 0; points on the x-axis have y = 0.' },
    ],
    commonTraps: [
      { wrongIdea: 'Flipping slope to Δx / Δy', whyItFails: 'Gives run per unit rise instead of rise per unit run.', fix: 'Always put the dependent variable (y) in the numerator.' },
    ],
    workedExample: {
      prompt: 'A line passes through (2, 7) and (6, 19). Find its equation.',
      steps: [
        { title: 'Step 1 — Compute slope m', expression: 'm = (19 − 7) / (6 − 2) = 12 / 4 = 3', explanation: 'Output rises by 12 while input increases by 4, so the constant rate is 3 per unit of x.' },
        { title: 'Step 2 — Substitute a point into y = mx + b', expression: '7 = 3(2) + b  →  7 = 6 + b  →  b = 1', explanation: 'Using (2, 7) forces the line to pass through that exact point.' },
        { title: 'Step 3 — Write the model', expression: 'y = 3x + 1', explanation: 'Every 1-unit increase in x adds 3 to y, starting from 1 at x = 0.' },
      ],
      verification: 'Plug in the second point (6, 19): 3(6) + 1 = 18 + 1 = 19. Confirmed!',
    },
  },
  {
    id: 'lesson_quadratics',
    skillId: 'adv_quadratics',
    domainId: 'math_advanced',
    subject: 'math',
    title: 'Quadratic Equations, Roots & the Discriminant',
    subtitle: 'Understanding why parabolas cross the x-axis 0, 1, or 2 times and how to choose the cleanest solving method.',
    estimatedMinutes: 14,
    prerequisites: ['adv_equivalent_expr', 'found_signed_ops'],
    whyItMatters:
      'Quadratics dominate Advanced Math. Mastering factoring, vertex form, and the discriminant b² − 4ac turns multi-minute problems into 30-second wins.',
    modes: {
      intuitive:
        'A parabola is a symmetric U-shape. Imagine raising or lowering it across the horizon (the x-axis). If its bottom dips below the horizon, it cuts through twice (2 real solutions). If it just kisses the horizon, there is 1 real solution. If it floats entirely above, there are 0 real solutions.',
      visualCaption: 'Notice how the axis of symmetry always sits dead center between the two roots, right at x = −b / (2a).',
      visualType: 'quadratic_curve',
      mathematical:
        'For ax² + bx + c = 0 (a ≠ 0), the quadratic formula x = (−b ± √(b² − 4ac)) / (2a) shows that the sign of Δ = b² − 4ac controls the number of real roots: Δ > 0 → 2, Δ = 0 → 1, Δ < 0 → 0.',
      practical:
        'Modeling projectile trajectories, maximum profit pricing, and rectangular area constraints all produce quadratic equations.',
      satApplication:
        'The Digital SAT heavily tests "for what value of c does the equation have exactly one real solution?" — set b² − 4ac = 0 immediately.',
    },
    keyRules: [
      { name: 'Zero-Product Property', statement: 'If A·B = 0, then A = 0 or B = 0.', whyItWorks: 'The only way two real numbers multiply to zero is if at least one factor is zero. This ONLY works when RHS = 0!' },
      { name: 'Discriminant Test', statement: 'Δ = b² − 4ac determines real solution count.', whyItWorks: 'The square root of a positive number gives ± (2 answers), √0 gives 0 (1 answer), and √negative has no real value (0 answers).' },
    ],
    commonTraps: [
      { wrongIdea: 'Factoring when the right side is NOT zero', whyItFails: 'If A·B = 12, A does not have to be 12.', fix: 'Always move all terms to one side so the equation equals 0 first.' },
    ],
    workedExample: {
      prompt: 'For what value of c does x² − 10x + c = 0 have exactly one real solution?',
      steps: [
        { title: 'Step 1 — Read coefficients a, b, c', expression: 'a = 1, b = −10, c = c', explanation: 'Equation is already set equal to 0 in standard form ax² + bx + c = 0.' },
        { title: 'Step 2 — Set discriminant equal to zero', expression: 'b² − 4ac = 0', explanation: 'Exactly one real solution happens when the ±√Δ part collapses to ±0.' },
        { title: 'Step 3 — Substitute and solve', expression: '(−10)² − 4(1)(c) = 0  →  100 − 4c = 0  →  c = 25', explanation: 'Square −10 to get positive 100, then isolate c by adding 4c and dividing by 4.' },
      ],
      verification: 'Substitute c = 25: x² − 10x + 25 = (x − 5)² = 0, yielding only one solution: x = 5.',
    },
  },
  {
    id: 'lesson_rw_boundaries',
    skillId: 'rw_boundaries',
    domainId: 'rw_conventions',
    subject: 'rw',
    title: 'Sentence Boundaries, Clauses & Punctuation',
    subtitle: 'A mechanical, fail-safe system for semicolons, colons, dashes, and comma splices.',
    estimatedMinutes: 10,
    prerequisites: ['rw_form_structure_sense'],
    whyItMatters:
      'Standard English Conventions makes up roughly a quarter of Reading & Writing. Once you stop punctuating "by ear" and start labeling Independent vs. Dependent clauses, these become the most reliable points on the exam.',
    modes: {
      intuitive:
        'An Independent Clause (IC) is a complete sentence that can stand alone ("The comet brightened."). A Dependent Clause (DC) or phrase leans on another clause ("Although the comet brightened..."). Think of a comma alone as glue too weak to hold two heavy bricks (IC + IC) together.',
      visualCaption: 'Identify whether each side of the boundary mark can stand alone as a full sentence before choosing punctuation.',
      visualType: 'clause_diagram',
      mathematical:
        'Exact rules: IC . IC | IC ; IC | IC , FANBOYS IC | IC : (explanation/list/IC) | DC , IC | Nonessential info must be wrapped in matching pairs ( , ... ,  or  — ... — ).',
      practical:
        'Precision punctuation prevents ambiguity in technical writing, legal documents, and scientific arguments.',
      satApplication:
        'If two choices offer a period (.) and a semicolon (;) in the exact same spot with identical wording, BOTH create IC + IC — so usually neither is right! Look for an alternative boundary.',
    },
    keyRules: [
      { name: 'Zero Comma Splices', statement: 'Never join two independent clauses with only a comma.', whyItWorks: 'A lone comma lacks grammatical strength to separate two complete thoughts.' },
      { name: 'Colon Rule', statement: 'What comes BEFORE a colon must be a complete independent clause.', whyItWorks: 'The colon announces that what follows defines, lists, or proves the preceding statement.' },
    ],
    commonTraps: [
      { wrongIdea: 'Placing a comma wherever you pause to breathe', whyItFails: 'Spoken pauses do not always match written clause boundaries.', fix: 'Always locate subject + main verb on both sides of the punctuation mark.' },
    ],
    workedExample: {
      prompt: 'Choose the right boundary: "The rover recorded faint seismic tremors ____ engineers immediately extended the monitoring schedule."',
      steps: [
        { title: 'Step 1 — Test the left side', expression: '"The rover recorded faint seismic tremors" → IC', explanation: 'Has subject (rover), finite verb (recorded), and expresses a complete thought.' },
        { title: 'Step 2 — Test the right side', expression: '"engineers immediately extended the monitoring schedule" → IC', explanation: 'Has subject (engineers), finite verb (extended), and stands alone cleanly.' },
        { title: 'Step 3 — Apply boundary rule for IC + IC', expression: 'Use period (.), semicolon (;), or comma + FANBOYS (, so)', explanation: 'A lone comma would create a comma splice error; a semicolon or ", so" links the two complete sentences correctly.' },
      ],
      verification: 'Verify: "The rover recorded faint seismic tremors; engineers immediately extended the monitoring schedule." Both sides stand independently.',
    },
  },
  {
    id: 'lesson_rw_transitions',
    skillId: 'rw_transitions',
    domainId: 'rw_expression',
    subject: 'rw',
    title: 'Logical Transitions & Argument Flow',
    subtitle: 'Stop guessing by how words sound — map the exact logical arrow between sentences.',
    estimatedMinutes: 8,
    prerequisites: [],
    whyItMatters:
      'Transitions appear 3–5 times on every Digital SAT. They test whether you can classify the exact logical bridge between Idea A and Idea B.',
    modes: {
      intuitive:
        'Imagine walking across stepping stones. If Idea A says "Sales dropped" and Idea B says "Profit rose", the bridge MUST say "opposite!" (However / Nevertheless). If Idea B says "The firm cut hours", the bridge says "as a result!" (Therefore / Consequently).',
      visualCaption: 'Classify the arrow between sentences as Continuation (+/+), Contrast (+/−), Cause-Effect (→), or Example (e.g.) before peeking at options.',
      visualType: 'transition_bridge',
      mathematical:
        'Core buckets: Continuation (Moreover, Similarly, Additionally) · Contrast (However, Nevertheless, By contrast) · Cause/Effect (Therefore, Consequently, Thus) · Exemplification (For instance, Specifically) · Concession (Even so, Still).',
      practical:
        'Clear transition signals guide readers effortlessly through research papers and analytical essays.',
      satApplication:
        'Read the two sentences WITHOUT the transition first. Remember: if two answer choices belong to the exact same logical bucket (e.g., "Moreover" and "Furthermore"), eliminate both unless one has a subtle distinction.',
    },
    keyRules: [
      { name: 'Blind Classification First', statement: 'Label the relationship before reading the 4 options.', whyItWorks: 'Prevents tempting, smooth-sounding wrong connectors from hijacking your intuition.' },
    ],
    commonTraps: [
      { wrongIdea: 'Always picking "However" because it sounds academic', whyItFails: 'Only valid when the second sentence genuinely opposes or qualifies the first.', fix: 'Confirm explicit contrast between the two claims.' },
    ],
    workedExample: {
      prompt: 'Choose the transition: "Early prototypes overheated within twenty minutes. ____ the redesigned cooling fins kept temperatures stable for six hours."',
      steps: [
        { title: 'Step 1 — Summarize Idea A', explanation: 'Old prototype failed quickly (overheated — negative).' },
        { title: 'Step 2 — Summarize Idea B', explanation: 'New design succeeded for hours (stable — positive).' },
        { title: 'Step 3 — Classify relationship', expression: 'Negative → Positive = Contrast', explanation: 'Pick a contrast transition such as "However" or "By contrast" — never "Therefore" or "Furthermore".' },
      ],
      verification: 'Verify: The redesigned version reversed the overheating failure, confirming a direct contrast.',
    },
  },
];

export const getLessonForSkill = (skillId: string): ConceptLesson | undefined =>
  LESSONS.find((l) => l.skillId === skillId);
