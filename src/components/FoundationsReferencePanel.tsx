import { useState } from 'react';
import { BookMarked, CheckCircle2, Info, Sparkles, XCircle } from 'lucide-react';
import { FOUNDATIONS_PRACTICE_BANK } from '../data/sharedSatBank.ts';
import {
  FOUNDATIONS_CONFUSED_PAIRS,
  FOUNDATIONS_VOCAB_REFERENCE,
  LEGACY_EXCLUSION_RULES,
} from '../data/resourceBlueprint.ts';

export function FoundationsReferencePanel() {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [vocabFilter, setVocabFilter] = useState<'all' | 'question_stem' | 'academic_passage'>('all');

  const filteredVocab = FOUNDATIONS_VOCAB_REFERENCE.filter(
    (entry) => vocabFilter === 'all' || entry.category === vocabFilter,
  );

  return (
    <div className="space-y-8">
      {/* Quarantined Foundations Warm-Up Drills */}
      <section className="space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#6344C6]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Preserved Prerequisite Practice · Quarantined from Official SAT Feeds</span>
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#26234C]">
            Foundational Warm-Up Drills ({FOUNDATIONS_PRACTICE_BANK.length})
          </h2>
          <p className="text-xs leading-relaxed text-[#4B4E6D] max-w-2xl">
            These core fraction, signed-operation, and single-step equation items are kept here in Foundations Lab so learners can build fluency without mixing elementary drills into Digital SAT practice or timed drills.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {FOUNDATIONS_PRACTICE_BANK.map((q) => {
            const chosen = selectedAnswers[q.id];
            const isAnswered = Boolean(chosen);
            const isCorrect = chosen === q.correctAnswer;
            const optionEntries = Object.entries(q.options ?? {});

            return (
              <article
                key={q.id}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-[#EDE4D8] bg-white p-5 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#6C6E8A]">
                    <span className="math-expr shrink-0 whitespace-nowrap text-[#5B45B8]">{q.id}</span>
                    <span className="truncate text-right" title={q.subskill}>{q.subskill}</span>
                  </div>
                  <h3 className="font-display text-base font-extrabold text-[#26234C]">
                    {q.questionText}
                  </h3>

                  <div className="space-y-2">
                    {optionEntries.map(([key, label]) => {
                      const picked = chosen === key;
                      const rightChoice = key === q.correctAnswer;
                      let stateClasses =
                        'border-[#EDE4D8] bg-[#FFFDF9] text-[#26234C] hover:border-[#6344C6]';
                      if (isAnswered) {
                        if (rightChoice) {
                          stateClasses = 'border-[#7DD3B0] bg-[#E2FAEE] text-[#0E6A4E]';
                        } else if (picked) {
                          stateClasses = 'border-[#F5B7C9] bg-[#FFE4EC] text-[#8A2346]';
                        } else {
                          stateClasses = 'border-[#EDE4D8] bg-[#FAFAFA] text-[#6C6E8A]';
                        }
                      }

                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: key }))
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors ${stateClasses}`}
                        >
                          <span>
                            <span className="mr-2 font-mono">{key}.</span>
                            {label}
                          </span>
                          {isAnswered && rightChoice && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0E6A4E]" aria-hidden="true" />
                          )}
                          {isAnswered && picked && !rightChoice && (
                            <XCircle className="h-4 w-4 shrink-0 text-[#8A2346]" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isAnswered && (
                  <div className="rounded-2xl border border-[#EDE4D8] bg-[#FFF9F2] p-3.5 text-xs space-y-1.5">
                    <div
                      className={`font-bold ${isCorrect ? 'text-[#0E6A4E]' : 'text-[#8A2346]'}`}
                    >
                      {isCorrect
                        ? 'Correct!'
                        : `Not quite — correct answer is ${q.correctAnswer}.`}
                    </div>
                    {!isCorrect && q.distractorExplanations[chosen] && (
                      <p className="text-[#4B4E6D]">{q.distractorExplanations[chosen]}</p>
                    )}
                    <p className="text-[#4B4E6D]">{q.verificationStep}</p>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedAnswers((prev) => {
                          const next = { ...prev };
                          delete next[q.id];
                          return next;
                        })
                      }
                      className="text-[11px] font-bold text-[#6344C6] hover:underline"
                    >
                      Try again
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Academic & Question-Stem Vocabulary Reference */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#B8336F]">
              <BookMarked className="h-4 w-4" aria-hidden="true" />
              <span>Study Guide Reference · Kept Out of SAT Flashcard Feeds</span>
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#26234C]">
              High-Frequency Stem &amp; Academic Words
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Terms' },
              { id: 'question_stem', label: 'Question-Stem Words' },
              { id: 'academic_passage', label: 'Passage Words' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setVocabFilter(tab.id as typeof vocabFilter)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  vocabFilter === tab.id
                    ? 'bg-[#26234C] text-white'
                    : 'border border-[#EDE4D8] bg-white text-[#4B4E6D] hover:text-[#26234C]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filteredVocab.map((entry) => (
            <div
              key={entry.word}
              className="rounded-2xl border border-[#EDE4D8] bg-white p-4 space-y-1.5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-extrabold text-[#26234C]">
                  {entry.word}
                </span>
                <span className="text-[11px] font-semibold text-[#6C6E8A]">
                  {entry.category === 'question_stem' ? 'Stem term' : 'Academic'}
                </span>
              </div>
              <p className="text-xs text-[#4B4E6D]">{entry.meaning}</p>
              <p className="text-[11px] font-semibold text-[#5B45B8]">{entry.satCue}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Confused Grammar Pairs & Legacy Scope Guide */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-[#EDE4D8] bg-white p-5 space-y-3 shadow-xs">
          <h3 className="font-display text-base font-extrabold text-[#26234C]">
            Commonly Confused Grammar Pairs
          </h3>
          <div className="space-y-2.5">
            {FOUNDATIONS_CONFUSED_PAIRS.map((item) => (
              <div
                key={item.pair}
                className="rounded-2xl bg-[#FFF9F2] p-3 text-xs space-y-1"
              >
                <div className="font-bold text-[#26234C]">{item.pair}</div>
                <p className="text-[#4B4E6D]">{item.rule}</p>
                <p className="text-[11px] font-semibold text-[#0E6A4E]">
                  Quick check: {item.quickCheck}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl border border-[#EDE4D8] bg-white p-5 space-y-3 shadow-xs">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-[#0F4C81]" aria-hidden="true" />
            <h3 className="font-display text-base font-extrabold text-[#26234C]">
              Digital SAT Scope &amp; Quarantine Guide
            </h3>
          </div>
          <p className="text-xs text-[#4B4E6D]">
            Reference rules extracted from legacy paper-SAT guides are filtered automatically so only modern Digital SAT formats appear in Learn, Drills, and Diagnostics.
          </p>
          <div className="space-y-2.5">
            {LEGACY_EXCLUSION_RULES.map((rule) => (
              <div
                key={rule.id}
                className="rounded-2xl border border-[#EDE4D8] bg-[#FFFDF9] p-3 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#26234C]">{rule.label}</span>
                  <span
                    className={`text-[11px] font-bold ${
                      rule.destination === 'foundations_lab'
                        ? 'text-[#5B45B8]'
                        : 'text-[#8A2346]'
                    }`}
                  >
                    {rule.destination === 'foundations_lab'
                      ? 'Moved to Foundations Lab'
                      : 'Excluded from Digital SAT'}
                  </span>
                </div>
                <p className="text-[#4B4E6D]">{rule.reason}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
