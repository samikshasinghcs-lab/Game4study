import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { explainFractionAddition } from '../lib/evaluator.ts';
import type { VisualSpec } from '../types/sat.ts';

/**
 * Interactive Fraction Lab proving visually why 1/2 + 1/3 ≠ 2/5
 * and how common denominators create equal-sized parts.
 */
export function FractionLab() {
  const [n1, setN1] = useState(1);
  const [d1, setD1] = useState(2);
  const [n2, setN2] = useState(1);
  const [d2, setD2] = useState(3);
  const [showCommon, setShowCommon] = useState(false);

  const calc = explainFractionAddition(n1, d1, n2, d2);
  const maxShow = Math.min(24, calc.commonDenominator);

  const renderBar = (num: number, den: number, color: string, label: string, subLabel: string) => {
    const clampedNum = Math.min(num, den);
    return (
      <div className="space-y-2">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-semibold text-[#26234C]">{label}</span>
          <span className="math-expr tabular-nums text-[#6C6E8A]">{subLabel}</span>
        </div>
        <div className="flex h-10 w-full overflow-hidden rounded-xl border border-[#DFD5C8] bg-[#FFFDF9]">
          {Array.from({ length: den }).map((_, i) => (
            <div
              key={i}
              className="h-full flex-1 border-r border-white last:border-r-0 transition-colors"
              style={{
                backgroundColor: i < clampedNum ? color : 'transparent',
                opacity: i < clampedNum ? 0.92 : 1,
              }}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-[#C2B1FA] bg-[#FFFFFF] p-5 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-display text-base font-bold text-[#26234C]">
            Interactive Fraction Lab
          </h4>
          <p className="text-xs text-[#6C6E8A]">
            Compare slice sizes directly before and after splitting into a common denominator.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCommon((prev) => !prev)}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            showCommon
              ? 'bg-[#2563EB] text-white'
              : 'border border-[#C2B1FA] bg-[#F0EBFF] text-[#352275] hover:bg-[#E0D6FE]'
          }`}
        >
          {showCommon ? 'Showing Equal-Sized Parts' : 'Align to Common Denominator'}
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-xl border border-[#E0D6FE] bg-[#F8F5FF] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#5046C7]">First Fraction</span>
            <span className="math-expr tabular-nums text-sm font-bold text-[#26234C]">
              {n1}/{d1}
            </span>
          </div>
          <label className="block text-[11px] font-medium text-[#4B4E6D]">
            Numerator: {n1}
            <input
              type="range"
              min={1}
              max={d1}
              value={n1}
              onChange={(e) => setN1(Number(e.target.value))}
              className="mt-1 w-full accent-[#6344C6]"
            />
          </label>
          <label className="block text-[11px] font-medium text-[#4B4E6D]">
            Denominator (equal parts in 1 whole): {d1}
            <input
              type="range"
              min={2}
              max={8}
              value={d1}
              onChange={(e) => {
                const next = Number(e.target.value);
                setD1(next);
                if (n1 > next) setN1(next);
              }}
              className="mt-1 w-full accent-[#6344C6]"
            />
          </label>
        </div>

        <div className="space-y-2 rounded-xl border border-[#BFDBFE] bg-[#F0F7FF] p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#1D4ED8]">Second Fraction</span>
            <span className="math-expr tabular-nums text-sm font-bold text-[#26234C]">
              {n2}/{d2}
            </span>
          </div>
          <label className="block text-[11px] font-medium text-[#4B4E6D]">
            Numerator: {n2}
            <input
              type="range"
              min={1}
              max={d2}
              value={n2}
              onChange={(e) => setN2(Number(e.target.value))}
              className="mt-1 w-full accent-[#2563EB]"
            />
          </label>
          <label className="block text-[11px] font-medium text-[#4B4E6D]">
            Denominator (equal parts in 1 whole): {d2}
            <input
              type="range"
              min={2}
              max={8}
              value={d2}
              onChange={(e) => {
                const next = Number(e.target.value);
                setD2(next);
                if (n2 > next) setN2(next);
              }}
              className="mt-1 w-full accent-[#2563EB]"
            />
          </label>
        </div>
      </div>

      {/* Live Visual Comparison */}
      <div className="space-y-4">
        {!showCommon ? (
          <>
            {renderBar(n1, d1, '#7C5CE6', `Fraction A (${n1}/${d1})`, `${((n1 / d1) * 100).toFixed(1)}% of 1 whole`)}
            {renderBar(n2, d2, '#3B82F6', `Fraction B (${n2}/${d2})`, `${((n2 / d2) * 100).toFixed(1)}% of 1 whole`)}
          </>
        ) : (
          <>
            {renderBar(
              calc.leftScaledNum,
              maxShow,
              '#7C5CE6',
              `Equivalent A: ${n1}/${d1} = ${calc.leftScaledNum}/${calc.commonDenominator}`,
              `${calc.leftScaledNum} pieces of size 1/${calc.commonDenominator}`
            )}
            {renderBar(
              calc.rightScaledNum,
              maxShow,
              '#3B82F6',
              `Equivalent B: ${n2}/${d2} = ${calc.rightScaledNum}/${calc.commonDenominator}`,
              `${calc.rightScaledNum} pieces of size 1/${calc.commonDenominator}`
            )}
          </>
        )}

        {/* Result Comparison */}
        <div className="grid grid-cols-1 gap-3 border-t border-[#EDE4D8] pt-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[#9ADEC5] bg-[#E6FBF3] p-3.5">
            <div className="text-xs font-bold text-[#0F4C3A]">Valid Sum (Same-Sized Parts)</div>
            <div className="mt-1 math-expr tabular-nums text-lg font-bold text-[#26234C]">
              {calc.leftScaledNum}/{calc.commonDenominator} + {calc.rightScaledNum}/{calc.commonDenominator} ={' '}
              {calc.simplifiedNum}/{calc.simplifiedDen}
            </div>
            <div className="mt-1 text-xs text-[#0F4C3A] tabular-nums">
              Decimal value: {calc.decimalValue}
            </div>
          </div>

          <div className="rounded-xl border border-[#F5B096] bg-[#FFECE4] p-3.5">
            <div className="text-xs font-bold text-[#9A3412]">Common Trap (Adding Denominators)</div>
            <div className="mt-1 math-expr tabular-nums text-lg font-bold text-[#26234C]">
              {n1}/{d1} + {n2}/{d2} ≠ {calc.naiveWrongNum}/{calc.naiveWrongDen}
            </div>
            <div className="mt-1 text-xs text-[#6B2714] tabular-nums">
              Naive result {calc.naiveWrongDecimal} is{' '}
              {calc.naiveWrongDecimal < Math.max(n1 / d1, n2 / d2)
                ? 'smaller than a single starting fraction!'
                : 'wrong because piece sizes differed.'}
            </div>
          </div>
        </div>
      </div>

      {/* Number Line Comparison */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[#4B4E6D]">Number line (0 to 1.5)</div>
        <div className="relative h-9 w-full rounded-xl border border-[#EDE4D8] bg-[#FFF9F2] px-3">
          <div className="absolute inset-x-3 top-1/2 h-[2px] bg-[#C9BEB0]" />
          {[0, 0.5, 1, 1.5].map((tick) => (
            <div
              key={tick}
              className="absolute top-1/2 -translate-x-1/2"
              style={{ left: `calc(${(tick / 1.5) * 94}% + 3%)` }}
            >
              <div className="mx-auto h-2.5 w-[2px] -translate-y-1.5 bg-[#8E89A3]" />
              <div className="mt-0.5 text-[10px] font-semibold tabular-nums text-[#6C6E8A]">{tick}</div>
            </div>
          ))}
          <div
            title={`True sum: ${calc.simplifiedNum}/${calc.simplifiedDen}`}
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#15805D] ring-2 ring-white"
            style={{ left: `calc(${(Math.min(1.5, calc.decimalValue) / 1.5) * 94}% + 3%)` }}
          />
          <div
            title={`Naive wrong sum: ${calc.naiveWrongNum}/${calc.naiveWrongDen}`}
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#C24D2C] bg-white"
            style={{ left: `calc(${(Math.min(1.5, calc.naiveWrongDecimal) / 1.5) * 94}% + 3%)` }}
          />
        </div>
        <div className="flex flex-wrap gap-4 text-[11px] text-[#4B4E6D]">
          <span>Solid green dot = true sum ({calc.simplifiedNum}/{calc.simplifiedDen})</span>
          <span>Hollow coral dot = wrong sum ({calc.naiveWrongNum}/{calc.naiveWrongDen})</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive Equation Balance Lab stepping through (x + 6) / 2 = 5
 */
const BALANCE_STEPS = [
  {
    label: 'Original Equation',
    left: '(x + 6) / 2',
    right: '5',
    operation: 'Starting balance',
    why: 'Both sides represent the exact same number. x is tucked inside (x + 6) divided by 2.',
  },
  {
    label: 'Clear Division',
    left: '((x + 6) / 2) × 2',
    right: '5 × 2',
    operation: 'Multiply BOTH sides by 2',
    why: 'Multiplying both sides by 2 keeps the scale perfectly level and prepares to cancel ÷ 2.',
  },
  {
    label: 'Simplified',
    left: 'x + 6',
    right: '10',
    operation: 'Cancel ÷ 2 and × 2',
    why: 'Division and multiplication by 2 are inverse operations, leaving 1·(x + 6) = x + 6.',
  },
  {
    label: 'Isolate Variable',
    left: '(x + 6) − 6',
    right: '10 − 6',
    operation: 'Subtract 6 from BOTH sides',
    why: 'Undoing + 6 with − 6 on both sides preserves equality.',
  },
  {
    label: 'Solved & Verified',
    left: 'x',
    right: '4',
    operation: 'Check: (4 + 6) / 2 = 10 / 2 = 5 ✓',
    why: 'Substituting x = 4 back into the original equation gives 5 = 5, proving our answer is exact.',
  },
];

export function EquationBalanceLab() {
  const [step, setStep] = useState(0);
  const current = BALANCE_STEPS[step];

  return (
    <div className="rounded-2xl border border-[#9FC8FA] bg-[#FFFFFF] p-5 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-display text-base font-bold text-[#26234C]">
            Equation Balance Visualizer
          </h4>
          <p className="text-xs text-[#6C6E8A]">
            Step {step + 1} of {BALANCE_STEPS.length} · {current.label}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            aria-label="Previous equation step"
            className="rounded-xl border border-[#DFD5C8] bg-[#FFF9F2] p-2 text-[#26234C] disabled:opacity-40 hover:border-[#6344C6]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setStep((s) => Math.min(BALANCE_STEPS.length - 1, s + 1))}
            disabled={step === BALANCE_STEPS.length - 1}
            aria-label="Next equation step"
            className="flex items-center gap-1 rounded-xl bg-[#6344C6] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 hover:bg-[#5235B0]"
          >
            <span>Next Step</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setStep(0)}
            aria-label="Reset equation lab"
            className="rounded-xl border border-[#DFD5C8] bg-[#FFF9F2] p-2 text-[#6C6E8A] hover:text-[#26234C]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Balance Scale SVG */}
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#EDE4D8] bg-[#FFF9F2] px-4 py-6">
        <div className="mb-3 text-xs font-bold text-[#2563EB]">{current.operation}</div>
        <div className="flex w-full max-w-md items-end justify-between gap-4">
          <div className="flex-1 rounded-xl border-2 border-[#C2B1FA] bg-[#FFFFFF] px-3 py-4 text-center shadow-sm">
            <div className="math-expr text-lg font-bold text-[#352275] sm:text-xl">{current.left}</div>
          </div>
          <div className="pb-4 font-display text-2xl font-extrabold text-[#B4690E]">=</div>
          <div className="flex-1 rounded-xl border-2 border-[#9FC8FA] bg-[#FFFFFF] px-3 py-4 text-center shadow-sm">
            <div className="math-expr text-lg font-bold text-[#1A3A78] sm:text-xl">{current.right}</div>
          </div>
        </div>
        <div className="mt-2 h-1.5 w-full max-w-md rounded-full bg-[#C9BEB0]" />
        <div className="h-0 w-0 border-x-[14px] border-b-[16px] border-x-transparent border-b-[#B5A898]" />
      </div>

      <p className="text-sm leading-relaxed text-[#4B4E6D]">{current.why}</p>
    </div>
  );
}

/**
 * Interactive Slope & Intercept Explorer for Linear Functions
 */
export function SlopeExplorer() {
  const [m, setM] = useState(2);
  const [b, setB] = useState(1);

  const toX = (x: number) => 110 + x * 18;
  const toY = (y: number) => 110 - y * 14;
  const x1 = -5;
  const y1 = m * x1 + b;
  const x2 = 5;
  const y2 = m * x2 + b;

  return (
    <div className="rounded-2xl border border-[#9FC8FA] bg-[#FFFFFF] p-5 shadow-sm">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[240px_1fr] items-center">
        <svg viewBox="0 0 220 220" className="mx-auto w-full max-w-[240px] rounded-xl border border-[#DFD5C8] bg-[#FFFDF9]">
          {[-4, -2, 0, 2, 4].map((v) => (
            <g key={v}>
              <line x1={toX(v)} y1={10} x2={toX(v)} y2={210} stroke={v === 0 ? '#6C6E8A' : '#ECE4D8'} strokeWidth={v === 0 ? 1.5 : 1} />
              <line x1={10} y1={toY(v)} x2={210} y2={toY(v)} stroke={v === 0 ? '#6C6E8A' : '#ECE4D8'} strokeWidth={v === 0 ? 1.5 : 1} />
            </g>
          ))}
          <line x1={toX(x1)} y1={toY(y1)} x2={toX(x2)} y2={toY(y2)} stroke="#2563EB" strokeWidth={3} strokeLinecap="round" />
          <circle cx={toX(0)} cy={toY(b)} r={6} fill="#D97706" stroke="white" strokeWidth={2} />
        </svg>

        <div className="space-y-4">
          <div>
            <h4 className="font-display text-base font-bold text-[#26234C]">
              Slope-Intercept Explorer
            </h4>
            <div className="mt-1 math-expr text-xl font-bold text-[#2563EB]">
              y = {m}x {b >= 0 ? `+ ${b}` : `− ${Math.abs(b)}`}
            </div>
          </div>
          <label className="block text-xs font-medium text-[#4B4E6D]">
            Slope m (rise per +1 run): <strong className="tabular-nums text-[#26234C]">{m}</strong>
            <input type="range" min={-4} max={4} step={0.5} value={m} onChange={(e) => setM(Number(e.target.value))} className="mt-1.5 w-full accent-[#2563EB]" />
          </label>
          <label className="block text-xs font-medium text-[#4B4E6D]">
            y-intercept b (starting height at x = 0): <strong className="tabular-nums text-[#B4690E]">{b}</strong>
            <input type="range" min={-4} max={4} step={1} value={b} onChange={(e) => setB(Number(e.target.value))} className="mt-1.5 w-full accent-[#D97706]" />
          </label>
          <p className="text-xs leading-relaxed text-[#6C6E8A]">
            Changing <strong>m</strong> tilts the steepness. Changing <strong>b</strong> shifts the amber dot on the y-axis straight up or down without changing the angle.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Clean accessible data table renderer for SAT questions with quantitative tables.
 */
export function VisualDataTable({ spec }: { spec: VisualSpec }) {
  if (spec.type !== 'table' || !spec.headers || !spec.rows) return null;
  return (
    <div className="my-4 overflow-x-auto rounded-xl border border-[#DFD5C8] bg-[#FFFFFF]">
      {spec.title && (
        <div className="border-b border-[#EDE4D8] bg-[#FFF9F2] px-4 py-2.5 text-xs font-bold text-[#26234C]">
          {spec.title}
        </div>
      )}
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-[#EDE4D8] bg-[#FAF4EC]">
            {spec.headers.map((h) => (
              <th key={h} className="px-4 py-2.5 text-xs font-bold text-[#4B4E6D]">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {spec.rows.map((row, rIdx) => (
            <tr key={rIdx} className="border-b border-[#F2EAE0] last:border-b-0">
              {row.map((cell, cIdx) => (
                <td key={cIdx} className={`px-4 py-2.5 tabular-nums ${cIdx === 0 ? 'font-semibold text-[#26234C]' : 'text-[#4B4E6D]'}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
