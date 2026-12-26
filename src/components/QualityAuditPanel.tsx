import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, FileText, ShieldCheck, XCircle } from 'lucide-react';
import { runFullBankQualityAudit } from '../lib/qualityTest.ts';
import { DISTRACTOR_PATTERN_LIBRARY, RESOURCE_SOURCES } from '../data/resourceBlueprint.ts';

export function QualityAuditPanel() {
  const audit = useMemo(() => runFullBankQualityAudit(), []);
  const { representativeReport: rep, fullBankSummary: bank, adversarialChecks: adv } = audit;

  return (
    <div className="space-y-6">
      {/* Verdict Banner */}
      <section
        className={`rounded-3xl border p-6 shadow-xs space-y-4 ${
          rep.approved
            ? 'border-[#B2E8CF] bg-[#E2FAEE]'
            : 'border-[#F5CBD8] bg-[#FFE4EC]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div
              className={`inline-flex items-center gap-2 text-xs font-extrabold ${
                rep.approved ? 'text-[#0E6A4E]' : 'text-[#8A2346]'
              }`}
            >
              {rep.approved ? (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Representative Digital SAT Quality Gate · {rep.verdict}</span>
            </div>
            <h3 className="font-display text-xl font-extrabold text-[#26234C]">
              {rep.approved
                ? 'All quality, archetype, and Digital SAT authenticity gates passed.'
                : 'Quality audit blocked release — review failed gates below.'}
            </h3>
            <p className="text-xs leading-relaxed text-[#4B4E6D]">
              Evaluates a stratified {rep.sampleSize}-item sample across all 8 official Digital SAT domains, all 4 difficulty levels, both Math and Reading &amp; Writing, and diverse canonical archetypes — never approving solely by item count.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-white/90 px-4 py-3 border border-white">
              <div className="text-[11px] font-semibold text-[#6C6E8A]">Mean Score</div>
              <div className="font-display text-lg font-extrabold tabular-nums text-[#26234C]">
                {rep.meanOverallScore}
              </div>
            </div>
            <div className="rounded-2xl bg-white/90 px-4 py-3 border border-white">
              <div className="text-[11px] font-semibold text-[#6C6E8A]">Archetypes</div>
              <div className="font-display text-lg font-extrabold tabular-nums text-[#26234C]">
                {rep.distinctArchetypesUsed}/{rep.totalOfficialArchetypes}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
          <div className="rounded-2xl bg-white/85 px-3.5 py-2.5">
            <div className="text-[#6C6E8A]">Verified SAT Bank</div>
            <div className="font-bold tabular-nums text-[#26234C]">{bank.verifiedSatCount} items</div>
          </div>
          <div className="rounded-2xl bg-white/85 px-3.5 py-2.5">
            <div className="text-[#6C6E8A]">Foundations Lab Quarantine</div>
            <div className="font-bold tabular-nums text-[#26234C]">{bank.quarantinedFoundationsCount} items</div>
          </div>
          <div className="rounded-2xl bg-white/85 px-3.5 py-2.5">
            <div className="text-[#6C6E8A]">Official Archetypes Active</div>
            <div className="font-bold tabular-nums text-[#26234C]">
              {bank.officialArchetypesUsed} / {bank.totalOfficialArchetypes}
            </div>
          </div>
          <div className="rounded-2xl bg-white/85 px-3.5 py-2.5">
            <div className="text-[#6C6E8A]">Legacy Checks Caught</div>
            <div className="font-bold tabular-nums text-[#26234C]">
              {adv.caughtCount} / {adv.totalCases} rejected
            </div>
          </div>
        </div>
      </section>

      {/* Mandatory Quality Gate Checklist */}
      <section className="rounded-3xl border border-[#EDE4D8] bg-white p-5 space-y-3 shadow-xs">
        <h4 className="font-display text-base font-extrabold text-[#26234C]">
          Validation Pipeline Checklist ({rep.checks.filter((c) => c.passed).length}/{rep.checks.length})
        </h4>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {rep.checks.map((check) => (
            <div
              key={check.id}
              className="flex items-start gap-2.5 rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-3 text-xs"
            >
              {check.passed ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0E6A4E]" aria-hidden="true" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8A2346]" aria-hidden="true" />
              )}
              <div className="space-y-0.5">
                <div className="font-bold text-[#26234C]">{check.label}</div>
                <div className="text-[#6C6E8A]">{check.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8 Domain x 4 Difficulty Coverage Matrix */}
      <section className="overflow-x-auto rounded-2xl border border-[#EDE4D8] bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#EDE4D8] bg-[#FFF9F2] text-[#4B4E6D]">
              <th className="px-4 py-3 font-bold">Domain</th>
              <th className="px-4 py-3 font-bold">Easy</th>
              <th className="px-4 py-3 font-bold">Medium</th>
              <th className="px-4 py-3 font-bold">Hard</th>
              <th className="px-4 py-3 font-bold">Very Hard</th>
              <th className="px-4 py-3 font-bold">Avg Score</th>
            </tr>
          </thead>
          <tbody>
            {rep.domainMatrix.map((row) => (
              <tr key={row.domainId} className="border-b border-[#F2EAE0] last:border-b-0">
                <td className="px-4 py-3 font-semibold text-[#26234C] whitespace-nowrap">
                  {row.domainName}
                </td>
                <td className="px-4 py-3 tabular-nums">{row.counts.easy}</td>
                <td className="px-4 py-3 tabular-nums">{row.counts.medium}</td>
                <td className="px-4 py-3 tabular-nums">{row.counts.hard}</td>
                <td className="px-4 py-3 tabular-nums">{row.counts.very_hard}</td>
                <td className="px-4 py-3 font-bold tabular-nums text-[#0E6A4E]">
                  {row.avgScore}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Adversarial Legacy Rejection & Resource Provenance */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#EDE4D8] bg-white p-5 space-y-3 shadow-xs">
          <h4 className="font-display text-base font-extrabold text-[#26234C]">
            Adversarial Legacy-Filter Self-Test
          </h4>
          <p className="text-xs text-[#6C6E8A]">
            Confirms the pipeline actively rejects paper-SAT artifacts, placeholder archetypes, duplicate options, and elementary drills instead of rubber-stamping them.
          </p>
          <div className="space-y-2">
            {adv.cases.map((c) => (
              <div
                key={c.id}
                className="flex items-start justify-between gap-3 rounded-2xl bg-[#FFF9F2] px-3.5 py-2.5 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-[#26234C]">{c.label}</div>
                  <div className="text-[11px] text-[#6C6E8A]">{c.reasons[0]}</div>
                </div>
                <span
                  className={`shrink-0 font-bold ${
                    c.actuallyRejected ? 'text-[#0E6A4E]' : 'text-[#8A2346]'
                  }`}
                >
                  {c.actuallyRejected ? 'Rejected' : 'Missed'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#EDE4D8] bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#5B45B8]" aria-hidden="true" />
            <h4 className="font-display text-base font-extrabold text-[#26234C]">
              Structured Resource Blueprint ({RESOURCE_SOURCES.length} Sources)
            </h4>
          </div>
          <p className="text-xs text-[#6C6E8A]">
            Encoded into {bank.totalArchetypes} reusable archetypes, {DISTRACTOR_PATTERN_LIBRARY.length} distractor trap patterns, validation rules, and Foundations Lab reference guides.
          </p>
          <div className="space-y-2">
            {RESOURCE_SOURCES.map((src) => (
              <div
                key={src.id}
                className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-3 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#26234C]">{src.title}</span>
                  <span className="text-[11px] font-semibold text-[#5B45B8]">
                    {src.formatEra === 'digital_sat' ? 'Digital SAT' : 'Legacy (filtered)'}
                  </span>
                </div>
                <p className="text-[#4B4E6D]">{src.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
