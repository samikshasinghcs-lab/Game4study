export interface OfficialSatTopicSpec {
  id: string;
  orderNumber: number;
  subject: 'math' | 'rw';
  domainId: string;
  parentSkillId: string;
  title: string;
  subskills: string[];
  archetypeIds: string[];
  prerequisiteSkillIds: string[];
  keywords: string[];
  satFocusNote: string;
}

/**
 * Complete 30-topic Official Digital SAT Curriculum Taxonomy:
 * - 19 Math topics across Algebra (5), Advanced Math (3), Data Analysis (7), Geometry & Trig (4)
 * - 11 Reading & Writing topics across Info & Ideas (4), Craft & Structure (3), Expression (2), Conventions (2)
 * Maps cleanly onto the existing 22 official skillIds without breaking stored mastery or progress data.
 */
export const OFFICIAL_SAT_TOPICS_30: OfficialSatTopicSpec[] = [
  // ===================== MATH — ALGEBRA (5) =====================
  {
    id: 'sat_math_01_lin1v',
    orderNumber: 1,
    subject: 'math',
    domainId: 'math_algebra',
    parentSkillId: 'alg_linear_equations',
    title: 'Linear equations in one variable',
    subskills: [
      'Multi-step linear isolation & distribution',
      'Fractional & decimal coefficients',
      'Constant parameters for zero or infinite solutions',
      'Translating verbal relationships into equations',
    ],
    archetypeIds: ['ARCH-ALG-LIN1-01', 'ARCH-ALG-LIN1-02'],
    prerequisiteSkillIds: ['found_fractions_core', 'found_signed_ops'],
    keywords: ['one variable', 'no solution', 'infinite', 'solve for', 'ax + b'],
    satFocusNote: 'Expect target expressions (e.g., find 3x − 2) and parameter-matching questions.',
  },
  {
    id: 'sat_math_02_lin2v',
    orderNumber: 2,
    subject: 'math',
    domainId: 'math_algebra',
    parentSkillId: 'alg_linear_functions',
    title: 'Linear equations in two variables',
    subskills: [
      'Standard form Ax + By = C to slope-intercept',
      'Parallel & perpendicular line equations',
      'x- and y-intercept interpretation in context',
      'Graphing & identifying solutions (x, y)',
    ],
    archetypeIds: ['ARCH-ALG-FUNC-01', 'ARCH-ALG-FUNC-03'],
    prerequisiteSkillIds: ['alg_linear_equations'],
    keywords: ['two variables', 'parallel', 'perpendicular', 'standard form', 'intercept'],
    satFocusNote: 'Slope from standard form is −A/B, never A; check perpendicular negative reciprocals.',
  },
  {
    id: 'sat_math_03_linfunc',
    orderNumber: 3,
    subject: 'math',
    domainId: 'math_algebra',
    parentSkillId: 'alg_linear_functions',
    title: 'Linear functions',
    subskills: [
      'Function notation f(x) evaluation & inverse lookup',
      'Building linear rules from tables or two points',
      'Interpreting rate of change and initial value with units',
      'Piecewise or shifted linear models',
    ],
    archetypeIds: ['ARCH-ALG-FUNC-01', 'ARCH-ALG-FUNC-02'],
    prerequisiteSkillIds: ['alg_linear_equations'],
    keywords: ['f(x)', 'slope', 'rate of change', 'table', 'initial value'],
    satFocusNote: 'Watch for tables where x does not start at 0 before claiming the first y is the intercept.',
  },
  {
    id: 'sat_math_04_systems',
    orderNumber: 4,
    subject: 'math',
    domainId: 'math_algebra',
    parentSkillId: 'alg_systems',
    title: 'Systems of two linear equations',
    subskills: [
      'Strategic substitution and elimination',
      'Direct combination targets (e.g., x + y, 2x − y)',
      'Parameter conditions for parallel (0) or coincident (∞) lines',
      'Two-variable word problem modeling',
    ],
    archetypeIds: ['ARCH-ALG-SYS-01'],
    prerequisiteSkillIds: ['alg_linear_equations'],
    keywords: ['system', 'elimination', 'substitution', 'no solution', 'intersect'],
    satFocusNote: 'Check ratio proportionality a1/a2 = b1/b2 ≠ c1/c2 for parallel lines.',
  },
  {
    id: 'sat_math_05_ineq',
    orderNumber: 5,
    subject: 'math',
    domainId: 'math_algebra',
    parentSkillId: 'alg_inequalities',
    title: 'Linear inequalities',
    subskills: [
      'One-variable inequality reversal with negatives',
      'Compound inequalities & absolute value distance',
      'Systems of linear inequalities & feasible regions',
      'Modeling minimum/maximum verbal constraints',
    ],
    archetypeIds: ['ARCH-ALG-INEQ-01', 'ARCH-ALG-INEQ-02'],
    prerequisiteSkillIds: ['alg_linear_equations'],
    keywords: ['inequalit', 'at least', 'at most', 'feasible', 'absolute value', '≤', '≥'],
    satFocusNote: 'Verify shaded half-planes using a concrete test point such as (0, 0).',
  },

  // ===================== MATH — ADVANCED MATH (3) =====================
  {
    id: 'sat_math_06_equiv',
    orderNumber: 6,
    subject: 'math',
    domainId: 'math_advanced',
    parentSkillId: 'adv_equivalent_expr',
    title: 'Equivalent expressions',
    subskills: [
      'Factoring quadratics, grouping & difference of squares',
      'Adding, subtracting & simplifying rational expressions',
      'Radicals & rational exponents conversion',
      'Polynomial division & remainder structure',
    ],
    archetypeIds: ['ARCH-ADV-EQV-01', 'ARCH-ADV-EQV-02'],
    prerequisiteSkillIds: ['found_exponents_roots', 'found_signed_ops'],
    keywords: ['equivalent', 'factor', 'rational', 'exponent', 'radical', 'polynomial'],
    satFocusNote: 'Test expressions with a clean non-trivial value (e.g., x = 2) when double-checking equivalence.',
  },
  {
    id: 'sat_math_07_nonlin_eq',
    orderNumber: 7,
    subject: 'math',
    domainId: 'math_advanced',
    parentSkillId: 'adv_quadratics',
    title: 'Nonlinear equations and systems',
    subskills: [
      'Factoring, completing the square & quadratic formula',
      'Discriminant (b² − 4ac) for solution counts',
      'Radical & rational equations with extraneous roots',
      'Linear-quadratic & circle-line intersection systems',
    ],
    archetypeIds: ['ARCH-ADV-QUAD-01', 'ARCH-ADV-QUAD-03'],
    prerequisiteSkillIds: ['adv_equivalent_expr', 'found_signed_ops'],
    keywords: ['discriminant', 'quadratic', 'extraneous', 'radical', 'nonlinear system', 'real solution'],
    satFocusNote: 'Always substitute candidate roots of radical or rational equations back into the original.',
  },
  {
    id: 'sat_math_08_nonlin_func',
    orderNumber: 8,
    subject: 'math',
    domainId: 'math_advanced',
    parentSkillId: 'adv_exponentials_funcs',
    title: 'Nonlinear functions',
    subskills: [
      'Quadratic vertex form, axis of symmetry & extrema',
      'Exponential growth/decay base multipliers & periods',
      'Function transformations f(x − h) + k & reflections',
      'Polynomial end behavior, zeros & multiplicity',
    ],
    archetypeIds: ['ARCH-ADV-QUAD-02', 'ARCH-ADV-EXP-01', 'ARCH-ADV-EXP-02'],
    prerequisiteSkillIds: ['found_exponents_roots', 'adv_quadratics'],
    keywords: ['exponential', 'vertex', 'parabola', 'transform', 'growth', 'decay', 'shift'],
    satFocusNote: 'Rewrite exponents to isolate the requested time interval before reading the percent rate.',
  },

  // ===================== MATH — DATA ANALYSIS (7) =====================
  {
    id: 'sat_math_09_ratios',
    orderNumber: 9,
    subject: 'math',
    domainId: 'math_data',
    parentSkillId: 'data_ratios_percents',
    title: 'Ratios, rates, proportions and units',
    subskills: [
      'Part-to-part vs. part-to-whole ratios',
      'Multi-step unit rates & dimensional analysis',
      'Squared and cubed unit conversions (m² ↔ cm²)',
      'Direct proportional scaling',
    ],
    archetypeIds: ['ARCH-DATA-PCT-02'],
    prerequisiteSkillIds: ['found_fractions_core'],
    keywords: ['ratio', 'rate', 'proportion', 'unit', 'convert', 'per hour', 'per second'],
    satFocusNote: 'Square or cube linear conversion factors when converting area or volume units.',
  },
  {
    id: 'sat_math_10_percents',
    orderNumber: 10,
    subject: 'math',
    domainId: 'math_data',
    parentSkillId: 'data_ratios_percents',
    title: 'Percentages',
    subskills: [
      'Percent increase & decrease multipliers',
      'Successive percentage changes on updated bases',
      'Working backward to find original base value',
      'Comparing percentage points vs. relative percent change',
    ],
    archetypeIds: ['ARCH-DATA-PCT-01'],
    prerequisiteSkillIds: ['found_fractions_core'],
    keywords: ['percent', '%', 'markup', 'discount', 'original value', 'increase', 'decrease'],
    satFocusNote: 'Never add successive percent changes directly; multiply factors (1 ± r) sequentially.',
  },
  {
    id: 'sat_math_11_onevar',
    orderNumber: 11,
    subject: 'math',
    domainId: 'math_data',
    parentSkillId: 'data_distributions',
    title: 'One-variable data',
    subskills: [
      'Mean, median, mode & weighted averages',
      'Range, IQR & standard deviation comparison',
      'Effect of outliers on center and spread',
      'Reading dot plots, histograms & box plots',
    ],
    archetypeIds: ['ARCH-DATA-STAT-01', 'ARCH-DATA-STAT-02'],
    prerequisiteSkillIds: ['found_signed_ops'],
    keywords: ['mean', 'median', 'standard deviation', 'outlier', 'dot plot', 'histogram', 'box plot'],
    satFocusNote: 'Standard deviation tracks distance from the mean, never the magnitude of the mean itself.',
  },
  {
    id: 'sat_math_12_twovar',
    orderNumber: 12,
    subject: 'math',
    domainId: 'math_data',
    parentSkillId: 'data_distributions',
    title: 'Two-variable data and scatterplots',
    subskills: [
      'Line of best fit equation & slope interpretation',
      'Predicted vs. observed values (residuals)',
      'Linear vs. exponential vs. quadratic trend selection',
      'Extrapolation limits & correlation strength',
    ],
    archetypeIds: ['ARCH-DATA-STAT-01', 'ARCH-ALG-FUNC-01'],
    prerequisiteSkillIds: ['alg_linear_functions'],
    keywords: ['scatterplot', 'line of best fit', 'residual', 'predicted', 'correlation'],
    satFocusNote: 'Residual = actual value − predicted value; positive means the point sits above the model.',
  },
  {
    id: 'sat_math_13_prob',
    orderNumber: 13,
    subject: 'math',
    domainId: 'math_data',
    parentSkillId: 'data_probability_inference',
    title: 'Probability',
    subskills: [
      'Simple & complementary event probability',
      'Two-way contingency table reading',
      'Conditional probability P(A | B) with restricted totals',
      'Joint vs. marginal relative frequency',
    ],
    archetypeIds: ['ARCH-DATA-PROB-01'],
    prerequisiteSkillIds: ['data_ratios_percents'],
    keywords: ['probability', 'given that', 'two-way', 'randomly selected', 'of those who'],
    satFocusNote: 'Circle the exact conditioning group first—that row or column total is your denominator.',
  },
  {
    id: 'sat_math_14_inference',
    orderNumber: 14,
    subject: 'math',
    domainId: 'math_data',
    parentSkillId: 'data_probability_inference',
    title: 'Inference and margin of error',
    subskills: [
      'Confidence interval bounds (estimate ± MOE)',
      'Effect of sample size on margin of error',
      'Scaling sample proportions to target populations',
      'Plausible population parameter checks',
    ],
    archetypeIds: ['ARCH-DATA-PROB-02'],
    prerequisiteSkillIds: ['data_ratios_percents'],
    keywords: ['margin of error', 'plausible', 'confidence', 'estimate', 'population'],
    satFocusNote: 'Margin of error accounts for sampling variation, not poor survey wording or bias.',
  },
  {
    id: 'sat_math_15_claims',
    orderNumber: 15,
    subject: 'math',
    domainId: 'math_data',
    parentSkillId: 'data_probability_inference',
    title: 'Evaluating statistical claims',
    subskills: [
      'Random sampling (generalizability)',
      'Random assignment (causal inference)',
      'Observational studies vs. controlled experiments',
      'Confounding variables & selection bias',
    ],
    archetypeIds: ['ARCH-DATA-PROB-02'],
    prerequisiteSkillIds: ['data_probability_inference'],
    keywords: ['random sample', 'random assignment', 'caus', 'generaliz', 'experiment', 'survey', 'bias'],
    satFocusNote: 'Random selection lets you generalize; random assignment lets you claim causation.',
  },

  // ===================== MATH — GEOMETRY & TRIG (4) =====================
  {
    id: 'sat_math_16_area_vol',
    orderNumber: 16,
    subject: 'math',
    domainId: 'math_geometry',
    parentSkillId: 'geo_circles_volume',
    title: 'Area and volume',
    subskills: [
      'Composite 2D area & surface area',
      'Prisms, cylinders, cones, pyramids & spheres',
      'Similarity scaling: length k, area k², volume k³',
      'Density & cross-sectional geometry',
    ],
    archetypeIds: ['ARCH-GEO-CIRC-02', 'ARCH-GEO-SIM-02'],
    prerequisiteSkillIds: ['found_exponents_roots'],
    keywords: ['volume', 'surface area', 'cylinder', 'cone', 'sphere', 'prism', 'pyramid', 'scaled'],
    satFocusNote: 'Scaling every edge by factor k multiplies area by k² and volume by k³.',
  },
  {
    id: 'sat_math_17_angles_tri',
    orderNumber: 17,
    subject: 'math',
    domainId: 'math_geometry',
    parentSkillId: 'geo_lines_triangles',
    title: 'Lines, angles and triangles',
    subskills: [
      'Parallel lines cut by a transversal',
      'Exterior angle & triangle angle-sum theorems',
      'AA / SAS / SSS triangle similarity & congruence',
      'Isosceles, equilateral & polygon angle sums',
    ],
    archetypeIds: ['ARCH-GEO-SIM-01', 'ARCH-GEO-SIM-02'],
    prerequisiteSkillIds: ['alg_linear_equations'],
    keywords: ['parallel', 'transversal', 'similar', 'congruent', 'exterior angle', 'isosceles'],
    satFocusNote: 'Match corresponding triangle vertices by equal angle before writing any side ratio.',
  },
  {
    id: 'sat_math_18_trig',
    orderNumber: 18,
    subject: 'math',
    domainId: 'math_geometry',
    parentSkillId: 'geo_right_trig',
    title: 'Right triangles and trigonometry',
    subskills: [
      'Pythagorean theorem & Pythagorean triples',
      'Special right triangles (30-60-90 & 45-45-90)',
      'SOH-CAH-TOA ratios from side lengths',
      'Cofunction identity sin(x) = cos(90° − x)',
    ],
    archetypeIds: ['ARCH-GEO-TRIG-01'],
    prerequisiteSkillIds: ['found_exponents_roots', 'geo_lines_triangles'],
    keywords: ['sin', 'cos', 'tan', 'right triangle', 'pythagorean', '30-60-90', '45-45-90', 'hypotenuse'],
    satFocusNote: 'If acute angles A and B sum to 90°, sin(A) = cos(B) immediately without a calculator.',
  },
  {
    id: 'sat_math_19_circles',
    orderNumber: 19,
    subject: 'math',
    domainId: 'math_geometry',
    parentSkillId: 'geo_circles_volume',
    title: 'Circles',
    subskills: [
      'Standard circle equation (x − h)² + (y − k)² = r²',
      'Completing the square from general form',
      'Arc length, sector area & central vs. inscribed angles',
      'Degree–radian conversion & tangent-radius perpendicularity',
    ],
    archetypeIds: ['ARCH-GEO-CIRC-01', 'ARCH-GEO-CIRC-02'],
    prerequisiteSkillIds: ['adv_quadratics'],
    keywords: ['circle', 'radius', 'diameter', 'arc', 'sector', 'radian', 'chord', 'tangent'],
    satFocusNote: 'Read whether the prompt asks for radius r, diameter 2r, or r² on the RHS.',
  },

  // ===================== RW — INFORMATION & IDEAS (4) =====================
  {
    id: 'sat_rw_01_central',
    orderNumber: 1,
    subject: 'rw',
    domainId: 'rw_info_ideas',
    parentSkillId: 'rw_central_ideas',
    title: 'Central ideas and details',
    subskills: [
      'Main thesis vs. overly narrow detail',
      'Tracking subtle shifts in short literary/scientific passages',
      'Direct detail verification without distortion',
      'Avoiding extreme or out-of-scope claims',
    ],
    archetypeIds: ['ARCH-RW-CENT-01'],
    prerequisiteSkillIds: [],
    keywords: ['main idea', 'central idea', 'best states', 'according to the text'],
    satFocusNote: 'Eliminate options that are factually true in isolation but miss the core shift of the text.',
  },
  {
    id: 'sat_rw_02_evid_text',
    orderNumber: 2,
    subject: 'rw',
    domainId: 'rw_info_ideas',
    parentSkillId: 'rw_command_evidence',
    title: 'Command of evidence: textual',
    subskills: [
      'Matching literary quotations to thematic claims',
      'Identifying findings that support or weaken hypotheses',
      'Distinguishing direct logical support from keyword overlap',
      'Evaluating counterfactuals and control evidence',
    ],
    archetypeIds: ['ARCH-RW-EVID-01'],
    prerequisiteSkillIds: ['rw_central_ideas'],
    keywords: ['quotation', 'most directly supports', 'weaken', 'claim', 'hypothesis', 'finding'],
    satFocusNote: 'Predict what a supporting quote or study result MUST say before checking the four options.',
  },
  {
    id: 'sat_rw_03_evid_quant',
    orderNumber: 3,
    subject: 'rw',
    domainId: 'rw_info_ideas',
    parentSkillId: 'rw_command_evidence',
    title: 'Command of evidence: quantitative',
    subskills: [
      'Reading multi-column tables and bar/line graphs',
      'Rejecting factually true rows irrelevant to the claim',
      'Comparing rates, ratios, and directional trends',
      'Detecting swapped labels or inverted comparisons',
    ],
    archetypeIds: ['ARCH-RW-EVID-01'],
    prerequisiteSkillIds: ['rw_central_ideas'],
    keywords: ['table', 'graph', 'chart', 'data from', 'percentage'],
    satFocusNote: 'First strike false numbers; second strike true numbers that fail to address the claim.',
  },
  {
    id: 'sat_rw_04_inferences',
    orderNumber: 4,
    subject: 'rw',
    domainId: 'rw_info_ideas',
    parentSkillId: 'rw_inferences',
    title: 'Inferences',
    subskills: [
      'Chaining 2–3 premises into an entailed completion',
      'Matching careful hedging language ("may", "suggests")',
      'Rejecting speculative leaps and reversed causation',
      'Resolving paradoxes or experimental constraints',
    ],
    archetypeIds: ['ARCH-RW-INF-01'],
    prerequisiteSkillIds: ['rw_central_ideas'],
    keywords: ['most logically completes', 'therefore', 'implies', 'suggests that'],
    satFocusNote: 'Digital SAT inferences are airtight deductions—not creative guesses.',
  },

  // ===================== RW — CRAFT & STRUCTURE (3) =====================
  {
    id: 'sat_rw_05_words',
    orderNumber: 5,
    subject: 'rw',
    domainId: 'rw_craft_structure',
    parentSkillId: 'rw_words_context',
    title: 'Words in context',
    subskills: [
      'Using colons, semicolons, and contrast words as clues',
      'Calibrating connotation/charge and academic register',
      'Distinguishing nuanced secondary meanings',
      'Predicting meaning before inspecting answer options',
    ],
    archetypeIds: ['ARCH-RW-VOC-01'],
    prerequisiteSkillIds: [],
    keywords: ['most logical and precise word', 'phrase', 'context', 'blank'],
    satFocusNote: 'A familiar word with the wrong polarity or degree is the #1 Digital SAT trap.',
  },
  {
    id: 'sat_rw_06_structure',
    orderNumber: 6,
    subject: 'rw',
    domainId: 'rw_craft_structure',
    parentSkillId: 'rw_structure_purpose',
    title: 'Text structure and purpose',
    subskills: [
      'Function of an underlined sentence in the paragraph',
      'Overall architectural flow (claim → objection → revision)',
      'Authorial purpose (illustrate, challenge, qualify, trace)',
      'Separating what a sentence says from what it DOES',
    ],
    archetypeIds: ['ARCH-RW-STR-01'],
    prerequisiteSkillIds: [],
    keywords: ['overall structure', 'main purpose', 'function of the underlined'],
    satFocusNote: 'Check the exact action verb of each choice (refutes vs. concedes vs. contextualizes).',
  },
  {
    id: 'sat_rw_07_crosstext',
    orderNumber: 7,
    subject: 'rw',
    domainId: 'rw_craft_structure',
    parentSkillId: 'rw_structure_purpose',
    title: 'Cross-text connections',
    subskills: [
      'Comparing claims across paired Text 1 & Text 2',
      'Distinguishing partial qualification from outright rejection',
      'Tracking speaker attribution without flipping texts',
      'Evaluating methodological critiques between researchers',
    ],
    archetypeIds: ['ARCH-RW-STR-02'],
    prerequisiteSkillIds: ['rw_central_ideas'],
    keywords: ['text 1', 'text 2', 'author of text 2', 'respond to'],
    satFocusNote: 'Most paired texts show nuance or scope limits rather than cartoonish total disagreement.',
  },

  // ===================== RW — EXPRESSION OF IDEAS (2) =====================
  {
    id: 'sat_rw_08_synthesis',
    orderNumber: 8,
    subject: 'rw',
    domainId: 'rw_expression',
    parentSkillId: 'rw_rhetorical_synthesis',
    title: 'Rhetorical synthesis',
    subskills: [
      'Extracting every constraint from the writer’s goal',
      'Selecting only note facts required for emphasis/contrast',
      'Audience adaptation (unfamiliar vs. specialist readers)',
      'Verifying exact attribution, dates, and quantities',
    ],
    archetypeIds: ['ARCH-RW-SYN-01'],
    prerequisiteSkillIds: [],
    keywords: ['student wants to', 'notes', 'most effectively uses'],
    satFocusNote: 'Split the prompt goal into a checklist; reject accurate sentences missing any clause.',
  },
  {
    id: 'sat_rw_09_transitions',
    orderNumber: 9,
    subject: 'rw',
    domainId: 'rw_expression',
    parentSkillId: 'rw_transitions',
    title: 'Transitions',
    subskills: [
      'Contrast vs. concession vs. cause-effect vs. exemplification',
      'Eliminating synonymous transition distractors',
      'Reading through paragraphs without the blank first',
      'Handling subtle restriction ("specifically", "granted", "conversely")',
    ],
    archetypeIds: ['ARCH-RW-TRN-01'],
    prerequisiteSkillIds: [],
    keywords: ['logical transition', 'however', 'therefore', 'moreover', 'similarly'],
    satFocusNote: 'If two options perform the exact same logical move (e.g., Thus / Therefore), neither can be uniquely right.',
  },

  // ===================== RW — STANDARD ENGLISH CONVENTIONS (2) =====================
  {
    id: 'sat_rw_10_boundaries',
    orderNumber: 10,
    subject: 'rw',
    domainId: 'rw_conventions',
    parentSkillId: 'rw_boundaries',
    title: 'Boundaries',
    subskills: [
      'Joining independent clauses (period, semicolon, comma+FANBOYS)',
      'Eliminating comma splices and sentence fragments',
      'Colon and paired em-dash rules',
      'Restrictive vs. nonrestrictive appositives & clauses',
    ],
    archetypeIds: ['ARCH-RW-BND-01'],
    prerequisiteSkillIds: ['rw_form_structure_sense'],
    keywords: ['boundaries', 'semicolon', 'colon', 'dash', 'comma splice', 'clause'],
    satFocusNote: 'Classify left side and right side of the blank as IC (complete) or DC/phrase before picking punctuation.',
  },
  {
    id: 'sat_rw_11_form',
    orderNumber: 11,
    subject: 'rw',
    domainId: 'rw_conventions',
    parentSkillId: 'rw_form_structure_sense',
    title: 'Form, structure and sense',
    subskills: [
      'Long-distance subject-verb agreement',
      'Verb tense consistency & finite vs. nonfinite forms',
      'Pronoun-antecedent agreement & possessives/apostrophes',
      'Dangling modifiers, parallelism & logical comparisons',
    ],
    archetypeIds: ['ARCH-RW-FRM-01', 'ARCH-RW-FRM-02'],
    prerequisiteSkillIds: [],
    keywords: ['conforms to the conventions', 'agreement', 'modifier', 'possessive', 'tense', 'pronoun'],
    satFocusNote: 'Cross out intervening prepositional phrases to reveal the true subject or modified noun.',
  },
];

export const OFFICIAL_MATH_TOPICS_19 = OFFICIAL_SAT_TOPICS_30.filter((t) => t.subject === 'math');
export const OFFICIAL_RW_TOPICS_11 = OFFICIAL_SAT_TOPICS_30.filter((t) => t.subject === 'rw');

export function getOfficialTopicsForDomain(domainId: string): OfficialSatTopicSpec[] {
  return OFFICIAL_SAT_TOPICS_30.filter((t) => t.domainId === domainId);
}

export function getOfficialTopicById(topicId: string): OfficialSatTopicSpec | undefined {
  return OFFICIAL_SAT_TOPICS_30.find((t) => t.id === topicId);
}

export function questionMatchesOfficialTopic(
  q: { domainId: string; skillId: string; subskill?: string; questionText?: string; passage?: string; archetypeId?: string },
  topic: OfficialSatTopicSpec,
): boolean {
  if (q.domainId !== topic.domainId) return false;
  if (q.skillId === topic.parentSkillId) {
    // Disambiguate topics sharing a parentSkillId via keywords or archetype
    const siblings = OFFICIAL_SAT_TOPICS_30.filter((t) => t.parentSkillId === topic.parentSkillId);
    if (siblings.length === 1) return true;
    const hay = `${q.subskill ?? ''} ${q.questionText ?? ''} ${q.passage ?? ''}`.toLowerCase();
    if (topic.keywords.some((kw) => hay.includes(kw.toLowerCase()))) return true;
    if (q.archetypeId && topic.archetypeIds.includes(q.archetypeId)) return true;
    return false;
  }
  return false;
}
