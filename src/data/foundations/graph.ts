import { MATH_CATEGORIES_A_TO_E, MATH_LESSONS_A_TO_E } from './mathAtoE.ts';
import { MATH_CATEGORIES_F_TO_I, MATH_LESSONS_F_TO_I } from './mathFtoI.ts';
import { RW_FOUNDATION_CATEGORY, RW_FOUNDATION_LESSONS } from './rwFoundations.ts';
import type { FoundationCategory, FoundationDagEdge, FoundationLessonUnit } from './types.ts';

export const MATH_FOUNDATION_CATEGORIES: FoundationCategory[] = [
  ...MATH_CATEGORIES_A_TO_E,
  ...MATH_CATEGORIES_F_TO_I,
];

export const ALL_FOUNDATION_CATEGORIES: FoundationCategory[] = [
  ...MATH_FOUNDATION_CATEGORIES,
  RW_FOUNDATION_CATEGORY,
];

export const ALL_FOUNDATION_LESSONS: FoundationLessonUnit[] = [
  ...MATH_LESSONS_A_TO_E,
  ...MATH_LESSONS_F_TO_I,
  ...RW_FOUNDATION_LESSONS,
];

export const FOUNDATION_LESSON_BY_ID: Record<string, FoundationLessonUnit> = Object.fromEntries(
  ALL_FOUNDATION_LESSONS.map((lesson) => [lesson.id, lesson]),
);

const EDGE_REASONS: Record<string, string> = {
  'fnd_A1_frac_meaning->fnd_A2_frac_ops': 'Operations rely on equivalent fractions and slice-size intuition.',
  'fnd_A2_frac_ops->fnd_A3_complex_decimals': 'Complex fractions simplify via fraction division rules.',
  'fnd_A1_frac_meaning->fnd_B1_ratios_rates': 'Ratios and proportions generalize equivalent fractions.',
  'fnd_A3_complex_decimals->fnd_B2_percents_change': 'Percent multipliers convert directly between fractions and decimals.',
  'fnd_B1_ratios_rates->fnd_B2_percents_change': 'Percentages are part-to-whole ratios out of 100.',
  'fnd_B2_percents_change->fnd_B3_interest_scale': 'Compound interest chains repeated percent multipliers.',
  'fnd_C1_variables_terms->fnd_C2_distributive_props': 'Distribution expands products over like and unlike terms.',
  'fnd_C1_variables_terms->fnd_C3_translating_eval': 'Evaluating expressions requires recognizing terms and coefficients.',
  'fnd_A2_frac_ops->fnd_D1_linear_solving': 'Clearing denominators uses common multiples and fraction rules.',
  'fnd_C2_distributive_props->fnd_D1_linear_solving': 'Multi-step equations use distribution and inverse properties.',
  'fnd_D1_linear_solving->fnd_D2_literal_formulas': 'Rearranging formulas mirrors solving one-variable equations.',
  'fnd_D1_linear_solving->fnd_D3_ineq_absvalue': 'Inequalities use linear steps with sign-flip awareness.',
  'fnd_C1_variables_terms->fnd_E1_exponent_laws': 'Exponent notation acts directly on variables and coefficients.',
  'fnd_E1_exponent_laws->fnd_E2_fractional_radicals': 'Fractional exponents extend product and power rules to roots.',
  'fnd_A1_frac_meaning->fnd_E2_fractional_radicals': 'Reading numerator/denominator maps powers and roots.',
  'fnd_E1_exponent_laws->fnd_E3_scientific_notation': 'Scientific notation multiplies and divides powers of 10.',
  'fnd_C2_distributive_props->fnd_F1_poly_ops': 'Polynomial multiplication extends the distributive property.',
  'fnd_E1_exponent_laws->fnd_F1_poly_ops': 'Multiplying terms adds variable exponents.',
  'fnd_F1_poly_ops->fnd_F2_factoring': 'Factoring reverses polynomial expansion.',
  'fnd_A2_frac_ops->fnd_F3_rational_expr': 'Rational expressions obey numeric fraction rules.',
  'fnd_F2_factoring->fnd_F3_rational_expr': 'Simplifying rational expressions requires factoring first.',
  'fnd_C3_translating_eval->fnd_G1_function_basics': 'Function notation formalizes substitution and outputs.',
  'fnd_G1_function_basics->fnd_G2_coordinate_slope': 'Graphing plots (input, output) pairs across the coordinate plane.',
  'fnd_D1_linear_solving->fnd_G2_coordinate_slope': 'Finding intercepts and standard-form slope uses linear solving.',
  'fnd_G2_coordinate_slope->fnd_G3_transformations': 'Shifting lines and curves builds on intercepts and coordinates.',
  'fnd_D1_linear_solving->fnd_H1_angles_polygons': 'Angle-sum equations are solved as linear equations.',
  'fnd_H1_angles_polygons->fnd_H2_area_volume_pythag': 'Polygon and circle geometry lead into area, volume, and Pythagoras.',
  'fnd_E2_fractional_radicals->fnd_H2_area_volume_pythag': 'Pythagorean theorem requires simplifying square roots.',
  'fnd_H2_area_volume_pythag->fnd_H3_similarity_trig': 'Right-triangle trig uses hypotenuse and legs cleanly.',
  'fnd_B1_ratios_rates->fnd_H3_similarity_trig': 'Similarity and trig ratios are fixed side proportions.',
  'fnd_A1_frac_meaning->fnd_I1_center_spread': 'Averages and weighted means use fractional division.',
  'fnd_G2_coordinate_slope->fnd_I2_tables_scatter': 'Lines of best fit use slope and intercept intuition.',
  'fnd_I1_center_spread->fnd_I2_tables_scatter': 'Frequency tables organize values for mean and median.',
  'fnd_A1_frac_meaning->fnd_I3_probability_claims': 'Probability expresses favorable outcomes as a fraction.',
  'fnd_I2_tables_scatter->fnd_I3_probability_claims': 'Two-way tables supply restricted conditional denominators.',
  'fnd_RW1_grammar_core->fnd_RW2_verbs_pronouns': 'Agreement checks verbs against the true subject.',
  'fnd_RW1_grammar_core->fnd_RW3_clauses_boundaries': 'Clauses require recognizing subject + finite verb.',
  'fnd_RW3_clauses_boundaries->fnd_RW4_punctuation_mechanics': 'Semicolons, colons, and commas enforce clause boundaries.',
  'fnd_RW1_grammar_core->fnd_RW5_modifiers_parallel': 'Modifier checks verify the grammatical subject matches the action.',
  'fnd_RW6_vocab_context->fnd_RW7_reading_comprehension': 'Context precision unlocks main ideas and flow.',
  'fnd_RW7_reading_comprehension->fnd_RW8_evidence_inference': 'Evaluating evidence builds on understanding the central claim.',
};

export const FOUNDATION_DAG_EDGES: FoundationDagEdge[] = ALL_FOUNDATION_LESSONS.flatMap((lesson) =>
  lesson.prerequisiteLessonIds.map((prereqId) => ({
    fromId: prereqId,
    toId: lesson.id,
    reason:
      EDGE_REASONS[`${prereqId}->${lesson.id}`] ??
      'Builds prerequisite fluency used in this concept.',
  })),
);

/**
 * Verifies the prerequisite graph is a valid acyclic DAG with zero dangling IDs.
 */
export function verifyDagIntegrity(): {
  valid: boolean;
  hasCycle: boolean;
  missingRefs: string[];
} {
  const missingRefs: string[] = [];
  const adjacency = new Map<string, string[]>();

  for (const lesson of ALL_FOUNDATION_LESSONS) {
    adjacency.set(lesson.id, []);
  }
  for (const edge of FOUNDATION_DAG_EDGES) {
    if (!FOUNDATION_LESSON_BY_ID[edge.fromId]) missingRefs.push(edge.fromId);
    if (!FOUNDATION_LESSON_BY_ID[edge.toId]) missingRefs.push(edge.toId);
    adjacency.get(edge.fromId)?.push(edge.toId);
  }

  const state = new Map<string, 0 | 1 | 2>(); // 0 unvisited, 1 visiting, 2 done
  let hasCycle = false;

  const dfs = (node: string) => {
    state.set(node, 1);
    for (const next of adjacency.get(node) ?? []) {
      const s = state.get(next) ?? 0;
      if (s === 1) {
        hasCycle = true;
        return;
      }
      if (s === 0) dfs(next);
      if (hasCycle) return;
    }
    state.set(node, 2);
  };

  for (const lesson of ALL_FOUNDATION_LESSONS) {
    if ((state.get(lesson.id) ?? 0) === 0) dfs(lesson.id);
    if (hasCycle) break;
  }

  return {
    valid: !hasCycle && missingRefs.length === 0,
    hasCycle,
    missingRefs,
  };
}

export function getPrereqLessons(lessonId: string): FoundationLessonUnit[] {
  const lesson = FOUNDATION_LESSON_BY_ID[lessonId];
  if (!lesson) return [];
  return lesson.prerequisiteLessonIds
    .map((id) => FOUNDATION_LESSON_BY_ID[id])
    .filter((u): u is FoundationLessonUnit => Boolean(u));
}

export function getDependentLessons(lessonId: string): FoundationLessonUnit[] {
  return FOUNDATION_DAG_EDGES.filter((e) => e.fromId === lessonId)
    .map((e) => FOUNDATION_LESSON_BY_ID[e.toId])
    .filter((u): u is FoundationLessonUnit => Boolean(u));
}

const SKILL_TO_FOUNDATION_MAP: Record<string, { lessonId: string; reason: string }> = {
  found_fractions_core: {
    lessonId: 'fnd_A2_frac_ops',
    reason: 'Strengthen common denominators and fraction operations before tackling multi-step equations.',
  },
  found_signed_ops: {
    lessonId: 'fnd_C2_distributive_props',
    reason: 'Review signed distribution and inverse properties to eliminate sign-drop slips.',
  },
  found_exponents_roots: {
    lessonId: 'fnd_E2_fractional_radicals',
    reason: 'Revisit exponent rules, radicals, and fractional exponents from first principles.',
  },
  alg_linear_equations: {
    lessonId: 'fnd_D1_linear_solving',
    reason: 'Rebuild multi-step linear solving with fractions, parentheses, and variables on both sides.',
  },
  alg_linear_functions: {
    lessonId: 'fnd_G2_coordinate_slope',
    reason: 'Connect slope, intercepts, and tables visually on the coordinate plane.',
  },
  alg_systems: {
    lessonId: 'fnd_D1_linear_solving',
    reason: 'Systems reduce to one-variable equations — strengthen core isolation fluency.',
  },
  alg_inequalities: {
    lessonId: 'fnd_D3_ineq_absvalue',
    reason: 'Practice inequality sign-flip rules, compound ranges, and absolute-value distance.',
  },
  adv_equivalent_expr: {
    lessonId: 'fnd_F1_poly_ops',
    reason: 'Master polynomial expansion, special products, and algebraic rewriting.',
  },
  adv_quadratics: {
    lessonId: 'fnd_F2_factoring',
    reason: 'Factoring GCF, trinomials, and difference of squares unlocks quadratic solutions.',
  },
  adv_exponentials_funcs: {
    lessonId: 'fnd_E1_exponent_laws',
    reason: 'Exponential growth/decay relies directly on exponent rules and multipliers.',
  },
  data_ratios_percents: {
    lessonId: 'fnd_B2_percents_change',
    reason: 'Clarify ratio multipliers, percent change bases, and reverse percentages.',
  },
  data_distributions: {
    lessonId: 'fnd_I1_center_spread',
    reason: 'Review mean, median, weighted averages, and outlier resistance.',
  },
  data_probability_inference: {
    lessonId: 'fnd_I3_probability_claims',
    reason: 'Lock down restricted denominators in two-way tables and valid survey claims.',
  },
  geo_lines_triangles: {
    lessonId: 'fnd_H1_angles_polygons',
    reason: 'Rebuild parallel-line angle pairs, triangle sums, and polygon fundamentals.',
  },
  geo_right_trig: {
    lessonId: 'fnd_H3_similarity_trig',
    reason: 'Refresh Pythagorean theorem, similarity ratios, and SOH-CAH-TOA basics.',
  },
  geo_circles_volume: {
    lessonId: 'fnd_H2_area_volume_pythag',
    reason: 'Solidify circle, area, surface area, and 3D volume formulas.',
  },
  rw_central_ideas: {
    lessonId: 'fnd_RW7_reading_comprehension',
    reason: 'Map sentence relationships and scope control before answering main-idea questions.',
  },
  rw_command_evidence: {
    lessonId: 'fnd_RW8_evidence_inference',
    reason: 'Distinguish direct comparative evidence from true-but-irrelevant details.',
  },
  rw_inferences: {
    lessonId: 'fnd_RW8_evidence_inference',
    reason: 'Practice strict text-bounded inferences with zero outside assumptions.',
  },
  rw_words_context: {
    lessonId: 'fnd_RW6_vocab_context',
    reason: 'Predict simple words from contrast/reinforcement context clues first.',
  },
  rw_structure_purpose: {
    lessonId: 'fnd_RW7_reading_comprehension',
    reason: 'Identify how each sentence contributes to the paragraph’s overall arc.',
  },
  rw_transitions: {
    lessonId: 'fnd_RW7_reading_comprehension',
    reason: 'Classify contrast, continuation, causation, and exemplification bridges.',
  },
  rw_rhetorical_synthesis: {
    lessonId: 'fnd_RW8_evidence_inference',
    reason: 'Select only the notes that match the prompt’s exact rhetorical goal.',
  },
  rw_boundaries: {
    lessonId: 'fnd_RW3_clauses_boundaries',
    reason: 'Practice spotting independent vs. dependent clauses and eliminating comma splices.',
  },
  rw_form_structure_sense: {
    lessonId: 'fnd_RW2_verbs_pronouns',
    reason: 'Review subject-verb agreement across phrases, verb tense shifts, and pronouns.',
  },
};

export function recommendFoundationForSkillGap(
  skillId: string,
): { lesson: FoundationLessonUnit; reason: string } | null {
  const mapped = SKILL_TO_FOUNDATION_MAP[skillId];
  if (mapped && FOUNDATION_LESSON_BY_ID[mapped.lessonId]) {
    return { lesson: FOUNDATION_LESSON_BY_ID[mapped.lessonId], reason: mapped.reason };
  }
  return null;
}

export function getFoundationLessonsByCategory(categoryId: string): FoundationLessonUnit[] {
  return ALL_FOUNDATION_LESSONS.filter((l) => l.categoryId === categoryId);
}
