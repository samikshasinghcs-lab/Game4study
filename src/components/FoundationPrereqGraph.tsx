import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, GitBranch } from 'lucide-react';
import {
  ALL_FOUNDATION_LESSONS,
  FOUNDATION_DAG_EDGES,
  FOUNDATION_LESSON_BY_ID,
  getDependentLessons,
  getPrereqLessons,
} from '../data/foundations/graph.ts';
import type { FoundationLessonProgress } from '../types/sat.ts';

interface FoundationPrereqGraphProps {
  progressMap: Record<string, FoundationLessonProgress>;
  onSelectLesson: (lessonId: string) => void;
}

const MATH_TIERS: Array<{ title: string; subtitle: string; lessonIds: string[] }> = [
  {
    title: 'Tier 1 · Core Foundations',
    subtitle: 'Fractions, decimals, variables, and exponents',
    lessonIds: ['fnd_A1_frac_meaning', 'fnd_C1_variables_terms', 'fnd_E1_exponent_laws'],
  },
  {
    title: 'Tier 2 · Operations & Ratios',
    subtitle: 'Operations, ratios, distribution, and evaluating',
    lessonIds: [
      'fnd_A2_frac_ops',
      'fnd_B1_ratios_rates',
      'fnd_C2_distributive_props',
      'fnd_C3_translating_eval',
      'fnd_E2_fractional_radicals',
      'fnd_E3_scientific_notation',
    ],
  },
  {
    title: 'Tier 3 · Equations & Polynomials',
    subtitle: 'Linear solving, percents, complex fractions, polynomials, and functions',
    lessonIds: [
      'fnd_A3_complex_decimals',
      'fnd_B2_percents_change',
      'fnd_D1_linear_solving',
      'fnd_F1_poly_ops',
      'fnd_G1_function_basics',
      'fnd_I1_center_spread',
    ],
  },
  {
    title: 'Tier 4 · SAT Bridge Concepts',
    subtitle: 'Formulas, inequalities, factoring, graphs, geometry, and statistics',
    lessonIds: [
      'fnd_B3_interest_scale',
      'fnd_D2_literal_formulas',
      'fnd_D3_ineq_absvalue',
      'fnd_F2_factoring',
      'fnd_G2_coordinate_slope',
      'fnd_H1_angles_polygons',
    ],
  },
  {
    title: 'Tier 5 · Advanced SAT Readiness',
    subtitle: 'Rationals, transformations, area/volume, trig, tables, and probability',
    lessonIds: [
      'fnd_F3_rational_expr',
      'fnd_G3_transformations',
      'fnd_H2_area_volume_pythag',
      'fnd_H3_similarity_trig',
      'fnd_I2_tables_scatter',
      'fnd_I3_probability_claims',
    ],
  },
];

export function FoundationPrereqGraph({
  progressMap,
  onSelectLesson,
}: FoundationPrereqGraphProps) {
  const [selectedId, setSelectedId] = useState<string>('fnd_D1_linear_solving');
  const [track, setTrack] = useState<'math' | 'rw'>('math');

  const selectedLesson = FOUNDATION_LESSON_BY_ID[selectedId] ?? ALL_FOUNDATION_LESSONS[0];
  const upstream = useMemo(() => getPrereqLessons(selectedLesson.id), [selectedLesson.id]);
  const downstream = useMemo(() => getDependentLessons(selectedLesson.id), [selectedLesson.id]);

  const upstreamIds = useMemo(() => new Set(upstream.map((l) => l.id)), [upstream]);
  const downstreamIds = useMemo(() => new Set(downstream.map((l) => l.id)), [downstream]);

  const rwLessons = useMemo(
    () => ALL_FOUNDATION_LESSONS.filter((l) => l.track === 'rw'),
    [],
  );

  const renderNode = (id: string) => {
    const lesson = FOUNDATION_LESSON_BY_ID[id];
    if (!lesson) return null;
    const isSelected = selectedLesson.id === id;
    const isUp = upstreamIds.has(id);
    const isDown = downstreamIds.has(id);
    const mastered = progressMap[id]?.masteryCheckPassed;

    let styleCls = 'border-[#EDE4D8] bg-white text-[#26234C] hover:border-[#6344C6]';
    if (isSelected) {
      styleCls = 'border-[#6344C6] bg-[#6344C6] text-white shadow-sm';
    } else if (isUp) {
      styleCls = 'border-[#15805D] bg-[#E6FBF3] text-[#0F4C3A]';
    } else if (isDown) {
      styleCls = 'border-[#2563EB] bg-[#E8F4FF] text-[#1A3A78]';
    }

    return (
      <button
        key={id}
        type="button"
        onClick={() => setSelectedId(id)}
        className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition-colors ${styleCls}`}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="opacity-70 shrink-0">[{lesson.categoryCode}]</span>
          <span className="truncate">{lesson.shortTitle}</span>
        </span>
        {mastered && (
          <CheckCircle2
            className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-[#15805D]'}`}
            aria-hidden="true"
          />
        )}
      </button>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[#4B4E6D]">
          <GitBranch className="h-4 w-4 text-[#6344C6]" aria-hidden="true" />
          <span>Click any lesson to inspect upstream prerequisites &amp; what it unlocks next (no lessons are locked).</span>
        </div>
        <div className="flex rounded-xl border border-[#DFD5C8] bg-white p-1">
          <button
            type="button"
            onClick={() => {
              setTrack('math');
              setSelectedId('fnd_D1_linear_solving');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              track === 'math' ? 'bg-[#6344C6] text-white' : 'text-[#6C6E8A]'
            }`}
          >
            Math A–I Map
          </button>
          <button
            type="button"
            onClick={() => {
              setTrack('rw');
              setSelectedId('fnd_RW3_clauses_boundaries');
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
              track === 'rw' ? 'bg-[#B8336F] text-white' : 'text-[#6C6E8A]'
            }`}
          >
            Reading &amp; Writing Map
          </button>
        </div>
      </div>

      {/* Selected node details card */}
      <div className="rounded-2xl border border-[#C2B1FA] bg-[#F0EBFF]/70 p-4 sm:p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs font-bold text-[#6344C6]">
            Selected · {selectedLesson.track === 'math' ? `Category ${selectedLesson.categoryCode}` : 'RW Foundations'}
          </div>
          <h3 className="font-display text-lg font-extrabold text-[#26234C]">
            {selectedLesson.title}
          </h3>
          <div className="flex flex-wrap gap-3 text-xs text-[#4B4E6D]">
            <span>
              <strong className="text-[#15805D]">Recommended first:</strong>{' '}
              {upstream.length > 0 ? upstream.map((u) => u.shortTitle).join(', ') : 'Entry point (start right here)'}
            </span>
            <span>
              <strong className="text-[#2563EB]">Leads into:</strong>{' '}
              {downstream.length > 0 ? downstream.map((d) => d.shortTitle).join(', ') : 'SAT Mastery Ready'}
            </span>
          </div>
          {upstream.length > 0 && (
            <p className="text-[11px] text-[#4B4E6D]">
              {FOUNDATION_DAG_EDGES.find((e) => e.toId === selectedLesson.id)?.reason}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onSelectLesson(selectedLesson.id)}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#6344C6] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#5235B0]"
        >
          <span>Open Lesson</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-[11px] font-semibold text-[#4B4E6D]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[#6344C6]" /> Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[#E6FBF3] border border-[#15805D]" /> Recommended First (Upstream)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-[#E8F4FF] border border-[#2563EB]" /> Builds Into (Downstream)
        </span>
      </div>

      {track === 'math' ? (
        <div className="space-y-4">
          {MATH_TIERS.map((tier) => (
            <div key={tier.title} className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4 space-y-3">
              <div>
                <h4 className="font-display text-sm font-extrabold text-[#26234C]">{tier.title}</h4>
                <p className="text-[11px] text-[#6C6E8A]">{tier.subtitle}</p>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {tier.lessonIds.map((id) => renderNode(id))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-4 space-y-3">
          <div>
            <h4 className="font-display text-sm font-extrabold text-[#26234C]">
              Reading &amp; Writing Prerequisite Chain
            </h4>
            <p className="text-[11px] text-[#6C6E8A]">
              Grammar &amp; clause mechanics feed punctuation; context vocabulary feeds comprehension and evidence inference.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {rwLessons.map((l) => renderNode(l.id))}
          </div>
        </div>
      )}
    </div>
  );
}
