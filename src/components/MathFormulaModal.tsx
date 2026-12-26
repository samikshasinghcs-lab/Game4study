import { X, Compass, Info } from 'lucide-react';
import { MATH_REFERENCE_FORMULAS, SPR_FORMATTING_TIPS } from '../data/signalResponse.ts';

interface MathFormulaModalProps {
  open: boolean;
  onClose: () => void;
}

export function MathFormulaModal({ open, onClose }: MathFormulaModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#26234C]/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Digital SAT Math Reference Sheet"
      onClick={onClose}
    >
      <div
        className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#EDE4D8] bg-[#FFF9F2] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-[#EDE4D8] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#E0F2FE] text-[#1D4ED8]">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#26234C]">Math Reference Sheet</h2>
              <p className="text-xs text-[#6C6E8A]">Available on every Digital SAT Math problem</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reference sheet"
            className="rounded-full p-2 text-[#6C6E8A] hover:bg-[#F0E8DE] hover:text-[#26234C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {MATH_REFERENCE_FORMULAS.map((item) => (
            <div
              key={item.name}
              className="rounded-2xl border border-[#EDE4D8] bg-white px-4 py-3"
            >
              <p className="text-xs font-semibold text-[#4B4E6D]">{item.name}</p>
              <p className="math-expr mt-1 text-sm font-semibold text-[#26234C]">{item.formula}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-2xl border border-[#F3D27A] bg-[#FFF7D6] p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#5C3806]">
            <Info className="h-4 w-4" />
            Student-Produced Response (SPR) Rules
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[#5C3806]">
            {SPR_FORMATTING_TIPS.map((tip) => (
              <li key={tip}>• {tip}</li>
            ))}
          </ul>
        </div>

        <p className="mt-4 text-xs text-[#6C6E8A]">
          Note: Unless a diagram states “Note: Figure not drawn to scale,” figures are drawn to scale. All variables represent real numbers.
        </p>
      </div>
    </div>
  );
}
