import { EquationBalanceLab, FractionLab, SlopeExplorer } from './VisualLabs.tsx';
import type { FoundationVisualKind } from '../data/foundations/types.ts';

interface FoundationVisualDiagramProps {
  kind: FoundationVisualKind;
  caption: string;
}

export function FoundationVisualDiagram({ kind, caption }: FoundationVisualDiagramProps) {
  if (kind === 'none') return null;

  if (kind === 'fraction_lab') {
    return (
      <div className="space-y-2">
        <FractionLab />
        <p className="text-xs text-[#6C6E8A]">{caption}</p>
      </div>
    );
  }

  if (kind === 'equation_balance') {
    return (
      <div className="space-y-2">
        <EquationBalanceLab />
        <p className="text-xs text-[#6C6E8A]">{caption}</p>
      </div>
    );
  }

  if (kind === 'slope_explorer') {
    return (
      <div className="space-y-2">
        <SlopeExplorer />
        <p className="text-xs text-[#6C6E8A]">{caption}</p>
      </div>
    );
  }

  return (
    <figure className="rounded-2xl border border-[#DFD5C8] bg-[#FFFDF9] p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-center overflow-x-auto">
        {kind === 'number_line' && (
          <svg viewBox="0 0 480 110" className="w-full max-w-[460px] h-auto" role="img" aria-label="Number line showing distance from zero">
            <line x1="28" y1="62" x2="452" y2="62" stroke="#26234C" strokeWidth="2.5" strokeLinecap="round" />
            <polygon points="22,62 32,56 32,68" fill="#26234C" />
            <polygon points="458,62 448,56 448,68" fill="#26234C" />
            {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((n) => {
              const x = 240 + n * 48;
              return (
                <g key={n}>
                  <line x1={x} y1={n === 0 ? 50 : 56} x2={x} y2={n === 0 ? 74 : 68} stroke={n === 0 ? '#6344C6' : '#4B4E6D'} strokeWidth={n === 0 ? 3 : 2} />
                  <text x={x} y="92" textAnchor="middle" fontSize="13" fontWeight={n === 0 ? '700' : '500'} fill={n === 0 ? '#6344C6' : '#26234C'}>
                    {n < 0 ? `−${Math.abs(n)}` : String(n)}
                  </text>
                </g>
              );
            })}
            <path d="M240 44 Q168 10 96 44" fill="none" stroke="#C24D2C" strokeWidth="2.5" strokeDasharray="5 4" />
            <circle cx="96" cy="62" r="6" fill="#C24D2C" />
            <text x="168" y="20" textAnchor="middle" fontSize="12" fontWeight="700" fill="#C24D2C">|−3| = 3 units</text>
            <path d="M240 44 Q312 10 384 44" fill="none" stroke="#15805D" strokeWidth="2.5" strokeDasharray="5 4" />
            <circle cx="384" cy="62" r="6" fill="#15805D" />
            <text x="312" y="20" textAnchor="middle" fontSize="12" fontWeight="700" fill="#15805D">|3| = 3 units</text>
          </svg>
        )}

        {kind === 'ratio_bar' && (
          <svg viewBox="0 0 480 120" className="w-full max-w-[460px] h-auto" role="img" aria-label="Proportional ratio bar model">
            <text x="20" y="26" fontSize="13" fontWeight="700" fill="#26234C">Part A (3 parts)</text>
            {[0, 1, 2].map((i) => (
              <rect key={`a-${i}`} x={20 + i * 70} y="34" width="66" height="28" rx="8" fill="#E8F4FF" stroke="#2563EB" strokeWidth="2" />
            ))}
            <text x="120" y="53" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1D4ED8">12 total → 4 each</text>
            <text x="20" y="80" fontSize="13" fontWeight="700" fill="#26234C">Part B (5 parts)</text>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={`b-${i}`} x={20 + i * 70} y="88" width="66" height="28" rx="8" fill="#E6FBF3" stroke="#15805D" strokeWidth="2" />
            ))}
            <text x="190" y="107" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F4C3A">5 × 4 = 20 total</text>
            <rect x="382" y="34" width="84" height="82" rx="14" fill="#F0EBFF" stroke="#7C5CE6" strokeWidth="2" />
            <text x="424" y="64" textAnchor="middle" fontSize="12" fontWeight="700" fill="#352275">Ratio</text>
            <text x="424" y="84" textAnchor="middle" fontSize="16" fontWeight="800" fill="#6344C6">3 : 5</text>
            <text x="424" y="103" textAnchor="middle" fontSize="11" fontWeight="600" fill="#4B4E6D">= 12 : 20</text>
          </svg>
        )}

        {kind === 'exponent_tree' && (
          <svg viewBox="0 0 480 140" className="w-full max-w-[460px] h-auto" role="img" aria-label="Power growth and root inverse structure">
            <rect x="190" y="10" width="100" height="32" rx="10" fill="#F0EBFF" stroke="#6344C6" strokeWidth="2" />
            <text x="240" y="31" textAnchor="middle" fontSize="13" fontWeight="800" fill="#352275">2⁵ = 32</text>
            <line x1="215" y1="42" x2="135" y2="66" stroke="#6344C6" strokeWidth="2" />
            <line x1="265" y1="42" x2="345" y2="66" stroke="#6344C6" strokeWidth="2" />
            <rect x="85" y="66" width="100" height="30" rx="10" fill="#E8F4FF" stroke="#2563EB" strokeWidth="2" />
            <text x="135" y="86" textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D4ED8">2² = 4</text>
            <rect x="295" y="66" width="100" height="30" rx="10" fill="#E6FBF3" stroke="#15805D" strokeWidth="2" />
            <text x="345" y="86" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0F4C3A">2³ = 8</text>
            <text x="240" y="86" textAnchor="middle" fontSize="18" fontWeight="800" fill="#26234C">×</text>
            <rect x="40" y="106" width="400" height="26" rx="8" fill="#FFF7D6" stroke="#E5BE5C" strokeWidth="1.5" />
            <text x="240" y="123" textAnchor="middle" fontSize="12" fontWeight="700" fill="#5C3806">
              Same base → add exponents: aᵐ · aⁿ = aᵐ⁺ⁿ   |   Root link: a^(1/n) = ⁿ√a
            </text>
          </svg>
        )}

        {kind === 'area_model' && (
          <svg viewBox="0 0 460 155" className="w-full max-w-[440px] h-auto" role="img" aria-label="Area model for distributing and factoring binomials">
            <text x="175" y="22" textAnchor="middle" fontSize="14" fontWeight="800" fill="#352275">x</text>
            <text x="315" y="22" textAnchor="middle" fontSize="14" fontWeight="800" fill="#15805D">+3</text>
            <text x="78" y="66" textAnchor="end" fontSize="14" fontWeight="800" fill="#2563EB">x</text>
            <text x="78" y="118" textAnchor="end" fontSize="14" fontWeight="800" fill="#B8336F">+2</text>
            <rect x="92" y="34" width="166" height="54" rx="8" fill="#F0EBFF" stroke="#6344C6" strokeWidth="2" />
            <text x="175" y="66" textAnchor="middle" fontSize="15" fontWeight="800" fill="#352275">x²</text>
            <rect x="262" y="34" width="110" height="54" rx="8" fill="#E6FBF3" stroke="#15805D" strokeWidth="2" />
            <text x="317" y="66" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0F4C3A">3x</text>
            <rect x="92" y="92" width="166" height="48" rx="8" fill="#E8F4FF" stroke="#2563EB" strokeWidth="2" />
            <text x="175" y="121" textAnchor="middle" fontSize="15" fontWeight="800" fill="#1D4ED8">2x</text>
            <rect x="262" y="92" width="110" height="48" rx="8" fill="#FCE8F2" stroke="#B8336F" strokeWidth="2" />
            <text x="317" y="121" textAnchor="middle" fontSize="15" fontWeight="800" fill="#6E183F">6</text>
            <text x="415" y="84" textAnchor="middle" fontSize="12" fontWeight="700" fill="#26234C">Sum:</text>
            <text x="415" y="102" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#6344C6">x² + 5x + 6</text>
          </svg>
        )}

        {kind === 'triangle_diagram' && (
          <svg viewBox="0 0 460 150" className="w-full max-w-[440px] h-auto" role="img" aria-label="Right triangle showing Pythagorean relation and trig sides">
            <polygon points="85,122 285,122 85,28" fill="#E8F4FF" stroke="#2563EB" strokeWidth="2.5" strokeLinejoin="round" />
            <rect x="85" y="106" width="16" height="16" fill="none" stroke="#2563EB" strokeWidth="2" />
            <text x="68" y="80" textAnchor="end" fontSize="13" fontWeight="800" fill="#1D4ED8">a (opp)</text>
            <text x="185" y="142" textAnchor="middle" fontSize="13" fontWeight="800" fill="#0F4C3A">b (adj)</text>
            <text x="200" y="66" fontSize="13" fontWeight="800" fill="#C24D2C">c (hyp)</text>
            <text x="255" y="114" fontSize="12" fontWeight="700" fill="#6344C6">θ</text>
            <rect x="315" y="34" width="130" height="84" rx="12" fill="#FFF7D6" stroke="#E5BE5C" strokeWidth="1.5" />
            <text x="380" y="57" textAnchor="middle" fontSize="12" fontWeight="800" fill="#5C3806">a² + b² = c²</text>
            <text x="380" y="79" textAnchor="middle" fontSize="11" fontWeight="600" fill="#26234C">sin θ = opp / hyp</text>
            <text x="380" y="96" textAnchor="middle" fontSize="11" fontWeight="600" fill="#26234C">cos θ = adj / hyp</text>
            <text x="380" y="113" textAnchor="middle" fontSize="11" fontWeight="600" fill="#26234C">tan θ = opp / adj</text>
          </svg>
        )}

        {kind === 'data_distribution' && (
          <svg viewBox="0 0 460 135" className="w-full max-w-[440px] h-auto" role="img" aria-label="Right-skewed data distribution showing median vs mean">
            <line x1="30" y1="106" x2="430" y2="106" stroke="#26234C" strokeWidth="2" />
            {[
              { x: 55, h: 42 },
              { x: 95, h: 74 },
              { x: 135, h: 66 },
              { x: 175, h: 46 },
              { x: 215, h: 28 },
              { x: 255, h: 16 },
              { x: 295, h: 10 },
              { x: 375, h: 14 },
            ].map((b, i) => (
              <rect
                key={i}
                x={b.x}
                y={106 - b.h}
                width="30"
                height={b.h}
                rx="5"
                fill={i === 7 ? '#FFECE4' : '#E6FBF3'}
                stroke={i === 7 ? '#C24D2C' : '#15805D'}
                strokeWidth="2"
              />
            ))}
            <line x1="128" y1="22" x2="128" y2="106" stroke="#2563EB" strokeWidth="2.5" strokeDasharray="4 3" />
            <text x="128" y="16" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#1D4ED8">Median</text>
            <line x1="184" y1="22" x2="184" y2="106" stroke="#C24D2C" strokeWidth="2.5" strokeDasharray="4 3" />
            <text x="196" y="16" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#C24D2C">Mean (pulled)</text>
            <text x="390" y="84" textAnchor="middle" fontSize="11" fontWeight="700" fill="#C24D2C">Outlier</text>
            <text x="230" y="126" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#4B4E6D">
              High outliers pull the mean upward far more than the median.
            </text>
          </svg>
        )}

        {kind === 'clause_bridge' && (
          <svg viewBox="0 0 480 120" className="w-full max-w-[460px] h-auto" role="img" aria-label="Joining independent clauses correctly">
            <rect x="16" y="24" width="166" height="46" rx="12" fill="#E8F4FF" stroke="#2563EB" strokeWidth="2" />
            <text x="99" y="45" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1D4ED8">Independent Clause</text>
            <text x="99" y="61" textAnchor="middle" fontSize="10.5" fill="#4B4E6D">Subject + Finite Verb</text>
            <rect x="198" y="26" width="84" height="42" rx="10" fill="#E6FBF3" stroke="#15805D" strokeWidth="2" />
            <text x="240" y="45" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#0F4C3A">.  |  ;  |  :  </text>
            <text x="240" y="60" textAnchor="middle" fontSize="10" fontWeight="700" fill="#15805D">, + FANBOYS</text>
            <rect x="298" y="24" width="166" height="46" rx="12" fill="#F0EBFF" stroke="#6344C6" strokeWidth="2" />
            <text x="381" y="45" textAnchor="middle" fontSize="12" fontWeight="800" fill="#352275">Independent Clause</text>
            <text x="381" y="61" textAnchor="middle" fontSize="10.5" fill="#4B4E6D">Complete thought</text>
            <rect x="112" y="84" width="256" height="26" rx="8" fill="#FFECE4" stroke="#C24D2C" strokeWidth="1.5" />
            <text x="240" y="101" textAnchor="middle" fontSize="11" fontWeight="700" fill="#6B2714">
              Never join two complete sentences with a lone comma!
            </text>
          </svg>
        )}

        {kind === 'evidence_map' && (
          <svg viewBox="0 0 480 120" className="w-full max-w-[460px] h-auto" role="img" aria-label="Claim directly linked to textual evidence">
            <rect x="18" y="26" width="132" height="58" rx="12" fill="#FCE8F2" stroke="#B8336F" strokeWidth="2" />
            <text x="84" y="51" textAnchor="middle" fontSize="12" fontWeight="800" fill="#6E183F">1. Central Claim</text>
            <text x="84" y="69" textAnchor="middle" fontSize="10.5" fill="#4B4E6D">What must be proved?</text>
            <line x1="152" y1="55" x2="176" y2="55" stroke="#26234C" strokeWidth="2.5" />
            <polygon points="178,55 170,50 170,60" fill="#26234C" />
            <rect x="180" y="26" width="132" height="58" rx="12" fill="#E8F4FF" stroke="#2563EB" strokeWidth="2" />
            <text x="246" y="51" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1D4ED8">2. Passage Proof</text>
            <text x="246" y="69" textAnchor="middle" fontSize="10.5" fill="#4B4E6D">Exact line or data</text>
            <line x1="314" y1="55" x2="338" y2="55" stroke="#26234C" strokeWidth="2.5" />
            <polygon points="340,55 332,50 332,60" fill="#26234C" />
            <rect x="342" y="26" width="120" height="58" rx="12" fill="#E6FBF3" stroke="#15805D" strokeWidth="2" />
            <text x="402" y="51" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0F4C3A">3. Logical Match</text>
            <text x="402" y="69" textAnchor="middle" fontSize="10.5" fill="#4B4E6D">Zero extra leaps</text>
            <text x="240" y="106" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#4B4E6D">
              Reject choices that add outside assumptions or exaggerate scope.
            </text>
          </svg>
        )}
      </div>
      <figcaption className="text-center text-xs text-[#6C6E8A]">{caption}</figcaption>
    </figure>
  );
}
