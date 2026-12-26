import type { LearnQuestion } from '../../types/sat.ts';
import { makeMcq } from './helpers.ts';

/**
 * SAT Reading & Writing — Standard English Conventions (2 skills × 4 difficulties × 2 items = 16 questions)
 */
export const LEARN_RW_CONVENTIONS: LearnQuestion[] = [
  // ======================== rw_boundaries ========================
  makeMcq({
    id: 'LRN-RWG-BD-E1',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_boundaries',
    skillId: 'rw_boundaries',
    subskill: 'Fixing a comma splice between independent clauses',
    learnDifficulty: 'easy',
    passage:
      'Marine ecologists mapped the kelp forest every ______ the underwater canopy grew nearly twice as tall during cooler La Niña years.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['autumn; ', 'autumn, ', 'autumn ', 'autumn, and; '],
    correctIndex: 0,
    distractorExplanations: [
      'A comma alone creates a comma splice between two complete independent clauses.',
      'Zero punctuation creates a run-on (fused) sentence.',
      'Never place a semicolon after a coordinating conjunction like "and."',
    ],
    whyCorrect:
      'Both halves can stand alone as full sentences (IC; IC), so a semicolon properly separates them.',
    verify: 'Left: "Marine ecologists mapped the kelp forest every autumn." (IC). Right: "The underwater canopy grew..." (IC).',
    conceptSummary: 'Two independent clauses may be joined by a period (.), semicolon (;), or comma + FANBOYS (, and). Never by a comma alone.',
    satStrategy: 'Test whether BOTH sides of the blank can stand alone as complete sentences first.',
    mistakeExplanation: 'Relying on ear/pause rhythm instead of checking for two independent clauses.',
    grammarRule: 'IC; IC (no comma splice)',
  }),
  makeMcq({
    id: 'LRN-RWG-BD-E2',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_boundaries',
    skillId: 'rw_boundaries',
    subskill: 'Dependent clause followed by independent clause',
    learnDifficulty: 'easy',
    passage:
      'Although the ceramic vessel cracked during its final ______ the museum conservator repaired the rim seamlessly with archival resin.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['firing,', 'firing;', 'firing.', 'firing:'],
    correctIndex: 0,
    distractorExplanations: [
      'A semicolon requires an independent clause on BOTH sides, but "Although..." is dependent.',
      'A period creates a sentence fragment.',
      'A colon must be preceded by a complete independent clause.',
    ],
    whyCorrect:
      'An introductory dependent clause ("Although...") MUST be followed by a comma before the main independent clause.',
    verify: 'Rule DC, IC: only a comma works cleanly between a dependent opener and the main clause.',
    conceptSummary: 'Never use a period, semicolon, or colon after a subordinating clause starting with "although," "because," "when," or "while."',
    satStrategy: 'Eliminate period/semicolon/colon right away when the left side starts with "Although."',
    mistakeExplanation: 'Treating "Although the ceramic vessel cracked during its final firing" as a full sentence.',
    grammarRule: 'DC, IC',
  }),
  makeMcq({
    id: 'LRN-RWG-BD-M1',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_boundaries',
    skillId: 'rw_boundaries',
    subskill: 'Using a colon to introduce an explanation',
    learnDifficulty: 'medium',
    passage:
      'Biologist Dr. Samuel Osei noticed one unmistakable pattern across every drought ______ the deepest-rooted shrubs recovered three times faster than shallow-rooted grasses.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['plot:', 'plot,', 'plot, and:', 'plot; and'],
    correctIndex: 0,
    distractorExplanations: [
      'A comma alone creates a comma splice between two independent clauses.',
      'Never pair a comma + FANBOYS with a colon.',
      'A semicolon cannot be followed by a FANBOYS conjunction ("and").',
    ],
    whyCorrect:
      'The left side is a complete clause introducing a specific pattern; the right side explains what that pattern is—the exact job of a colon (IC: explanation).',
    verify: 'Left side ends cleanly as a full thought: "Biologist Dr. Samuel Osei noticed one unmistakable pattern across every drought plot."',
    conceptSummary: 'A colon must follow a complete independent clause and may introduce a word, phrase, list, or explaining clause.',
    satStrategy: 'Look for setup words like "one pattern," "one goal," or "two reasons" before the blank — they signal a colon!',
    mistakeExplanation: 'Rejecting a colon because another full sentence follows it (colons happily precede full sentences!).',
    grammarRule: 'IC: IC (explanation)',
  }),
  makeMcq({
    id: 'LRN-RWG-BD-M2',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_boundaries',
    skillId: 'rw_boundaries',
    subskill: 'Matching paired dashes around nonessential info',
    learnDifficulty: 'medium',
    passage:
      'The observatory’s primary mirror—nearly four meters across and polished over eighteen ______ captures faint infrared light from distant star-forming nebulae.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['months—', 'months,', 'months', 'months;'],
    correctIndex: 0,
    distractorExplanations: [
      'Mixing an opening dash with a closing comma breaks punctuation symmetry.',
      'Omitting the closing dash leaves the parenthetical phrase unclosed.',
      'A semicolon cannot close a nonessential interrupting modifier.',
    ],
    whyCorrect:
      'Because the nonessential phrase begins with an em dash ("mirror—nearly four meters..."), it MUST close with a matching em dash ("months—").',
    verify: 'Cross-out test: "The observatory’s primary mirror captures faint infrared light..." — clean complete sentence!',
    conceptSummary: 'Paired nonessential modifiers MUST use matching bookends: comma–comma, dash–dash, or parentheses–parentheses.',
    satStrategy: 'Scan leftward from the blank for an opening dash or parenthesis before checking anything else.',
    mistakeExplanation: 'Mixing a dash with a comma.',
    grammarRule: 'I—nonessential—C (matched pair)',
  }),
  makeMcq({
    id: 'LRN-RWG-BD-H1',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_boundaries',
    skillId: 'rw_boundaries',
    subskill: 'Essential vs. nonessential relative clause punctuation',
    learnDifficulty: 'hard',
    passage:
      'Archaeologists determined that the bronze tablets ______ bore royal tax decrees rather than personal letters, clarifying the palace’s administrative reach.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: [
      'that were excavated beneath the eastern courtyard',
      ', that were excavated beneath the eastern courtyard,',
      '—that were excavated beneath the eastern courtyard—',
      'that were excavated beneath the eastern courtyard,',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'Restrictive clauses beginning with "that" identify which tablets are meant and are never set off with commas.',
      'Paired dashes wrongly treat an essential "that" clause as removable parenthetical info.',
      'A single trailing comma improperly separates the subject phrase from its main verb "bore."',
    ],
    whyCorrect:
      'Restrictive "that" clauses essential to identifying the noun take NO separating commas or dashes before or after.',
    verify: 'Test removing it: "the bronze tablets bore royal tax decrees" loses which specific tablets are referenced.',
    conceptSummary: 'Relative clauses beginning with "that" are almost always essential — keep NO punctuation around them.',
    satStrategy: 'Never split a subject from its main verb with a single lone comma.',
    mistakeExplanation: 'Putting a breathing comma before the verb "bore" after a long subject phrase.',
    grammarRule: 'Restrictive "that" clause takes zero commas',
  }),
  makeMcq({
    id: 'LRN-RWG-BD-H2',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_boundaries',
    skillId: 'rw_boundaries',
    subskill: 'Punctuating conjunctive adverbs between clauses',
    learnDifficulty: 'hard',
    passage:
      'Urban planners initially feared the new pedestrian plaza would hurt delivery ______ local bakeries reported record foot traffic within two months.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: [
      'trucks; however,',
      'trucks, however,',
      'trucks, however;',
      'trucks however,',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'Using commas around "however" leaves two independent clauses joined only by commas (a comma splice!).',
      'Putting the semicolon AFTER "however" wrongly attaches "however" to the first clause (contradicting logic).',
      'Omitting punctuation before "however" creates a run-on sentence.',
    ],
    whyCorrect:
      '"However" is a conjunctive adverb, NOT a FANBOYS conjunction. Joining two full clauses with it requires a semicolon BEFORE and a comma AFTER (IC; however, IC).',
    verify: 'Check both clauses: Left = feared it would hurt trucks. Right = HOWEVER, bakeries saw record traffic.',
    conceptSummary: 'Use IC; transition, IC for words like "however," "therefore," "consequently," and "moreover."',
    satStrategy: 'Remember: FANBOYS get comma before; transitions like "however" get period or semicolon before!',
    mistakeExplanation: 'Treating "however" as if it worked like "but."',
    grammarRule: 'IC; however, IC',
  }),
  makeMcq({
    id: 'LRN-RWG-BD-VH1',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_boundaries',
    skillId: 'rw_boundaries',
    subskill: 'Semicolons separating complex list items containing internal commas',
    learnDifficulty: 'very_hard',
    passage:
      'The botanical expedition cataloged rare orchids in Chiang Mai, ______ Quito, Ecuador; and Bergen, Norway, noting how elevation shaped bloom timing.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['Thailand;', 'Thailand,', 'Thailand:', 'Thailand—'],
    correctIndex: 0,
    distractorExplanations: [
      'A comma between items that already hold internal commas ("City, Country") creates ambiguity; notice the next divider is already "Ecuador;".',
      'A colon cannot split items mid-list.',
      'A single dash conflicts with the established semicolon separator "Ecuador;".',
    ],
    whyCorrect:
      'When list items themselves contain commas ("Chiang Mai, Thailand"), semicolons serve as "super-commas" separating the top-level items cleanly.',
    verify: 'Match the existing parallel divider right after Ecuador ("Quito, Ecuador; and Bergen, Norway").',
    conceptSummary: 'Match parallel list separators: if one top-level divider in a complex list is a semicolon, use semicolons between all top-level items.',
    satStrategy: 'Always scan past the blank for an existing ";" in the list — it gives the answer away immediately!',
    mistakeExplanation: 'Eliminating a semicolon reflexively because both sides aren’t independent clauses (super-comma list exception!).',
    grammarRule: 'Complex list super-semicolons',
  }),
  makeMcq({
    id: 'LRN-RWG-BD-VH2',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_boundaries',
    skillId: 'rw_boundaries',
    subskill: 'Boundary with nominative absolute / participial closing modifier',
    learnDifficulty: 'very_hard',
    passage:
      'During the lunar eclipse, the observatory logged continuous brightness ______ each spectrum confirming that Earth’s atmosphere refracts longer red wavelengths across the shadow.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['curves,', 'curves;', 'curves.', 'curves, and'],
    correctIndex: 0,
    distractorExplanations: [
      '"each spectrum confirming..." is a participial phrase (NOT an independent clause because "confirming" has no finite verb), so a semicolon creates a fragment.',
      'A period turns the trailing participial phrase into a sentence fragment.',
      'Adding "and" requires an independent clause after it, yet "confirming" lacks a helping verb.',
    ],
    whyCorrect:
      'An independent clause followed by a trailing participial phrase ("each spectrum confirming...") takes a comma, never a semicolon or period.',
    verify: 'Replace "confirming" mentally with "confirmed" — only then would it be an IC. Here it is a modifier phrase.',
    conceptSummary: 'An "-ing" participle alone ("each spectrum confirming...") is NEVER a finite main verb — it cannot stand alone as a sentence.',
    satStrategy: 'Check for a TRUE finite verb ("confirms," "confirmed," "was confirming") before ever allowing a period or semicolon.',
    mistakeExplanation: 'Assuming a noun ("each spectrum") + "-ing" word forms a complete independent clause.',
    grammarRule: 'IC, participial phrase (no period/semicolon)',
  }),

  // ======================== rw_form_structure_sense ========================
  makeMcq({
    id: 'LRN-RWG-FS-E1',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_form',
    skillId: 'rw_form_structure_sense',
    subskill: 'Basic subject-verb agreement across prepositional phrase',
    learnDifficulty: 'easy',
    passage:
      'A collection of rare botanical drawings painted by nineteenth-century travelers ______ on display in the museum’s west wing through October.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['is', 'are', 'were', 'have been'],
    correctIndex: 0,
    distractorExplanations: [
      '"Are" is plural, mistakenly matching "drawings" or "travelers" inside the prepositional phrase.',
      '"Were" is both plural and past tense, clashing with "through October."',
      '"Have been" is plural.',
    ],
    whyCorrect:
      'Cross out the intervening phrases ("of rare botanical drawings painted by nineteenth-century travelers"). The true subject is singular: "A collection." So use singular "is."',
    verify: '"A collection is on display through October." — clean!',
    conceptSummary: 'Ignore prepositional phrases sitting between the subject and verb when checking singular vs. plural agreement.',
    satStrategy: 'Use the He/She vs. They test: "A collection" = It → It IS (not It are).',
    mistakeExplanation: 'Matching the verb to the closest plural noun ("travelers") instead of the main subject ("collection").',
    grammarRule: 'Singular subject + singular verb',
  }),
  makeMcq({
    id: 'LRN-RWG-FS-E2',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_form',
    skillId: 'rw_form_structure_sense',
    subskill: 'Consistent verb tense with surrounding clues',
    learnDifficulty: 'easy',
    passage:
      'When architect Maya Lin entered the national design competition in 1981, she submitted a minimalist granite concept and ______ first place ahead of more than 1,400 entries.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['won', 'wins', 'will win', 'has been winning'],
    correctIndex: 0,
    distractorExplanations: [
      'Present tense "wins" breaks consistency with 1981, "entered," and "submitted."',
      'Future tense "will win" contradicts the 1981 historical event.',
      'Present perfect continuous implies an ongoing contest today.',
    ],
    whyCorrect: 'Both surrounding verbs ("entered," "submitted") are simple past tense for 1981, so pair them with "won."',
    verify: '"she submitted ... and won first place" — parallel simple past.',
    conceptSummary: 'Default to keeping verb tense consistent with the surrounding verbs unless a clear time shift occurs.',
    satStrategy: 'Circle the nearest fixed verb ("submitted") and match its tense.',
    mistakeExplanation: 'Picking present tense out of habit when talking about a famous historical event.',
    grammarRule: 'Consistent simple past tense',
  }),
  makeMcq({
    id: 'LRN-RWG-FS-M1',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_form',
    skillId: 'rw_form_structure_sense',
    subskill: 'Possessive noun vs. plural noun vs. contraction',
    learnDifficulty: 'medium',
    passage:
      'After studying the desert fox’s nocturnal habits for three winters, the research team published ______ findings in an open-access ecology journal.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['its', 'it’s', 'their', 'they’re'],
    correctIndex: 0,
    distractorExplanations: [
      '"It’s" means "it is" ("published it is findings" makes no sense).',
      '"Their" is plural, whereas the collective noun "the research team" takes singular agreement in formal SAT conventions.',
      '"They’re" means "they are."',
    ],
    whyCorrect:
      '"The research team" acts as one singular unit ("it"), so its possessive pronoun is "its" (no apostrophe!).',
    verify: 'Expand contractions mentally: "it is findings" ✗, "they are findings" ✗. Only singular possessive "its" fits.',
    conceptSummary: 'Possessive pronouns ("its," "their," "whose") NEVER take an apostrophe. Always expand contractions ("it’s" = it is).',
    satStrategy: 'Always replace "it’s" with "it is" and "they’re" with "they are" to test them instantly.',
    mistakeExplanation: 'Adding an apostrophe to "its" to show possession.',
    grammarRule: 'Its (possessive) vs. it’s (it is)',
  }),
  makeMcq({
    id: 'LRN-RWG-FS-M2',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_form',
    skillId: 'rw_form_structure_sense',
    subskill: 'Fixing a dangling introductory modifier',
    learnDifficulty: 'medium',
    passage:
      'Carefully calibrated to detect microscopic shifts in air pressure, ______ warned coastal residents hours before the hurricane reached land.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: [
      'the island’s weather buoys',
      'coastal residents received alerts from',
      'alerts from the island’s weather buoys',
      'warnings were transmitted by',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'Residents are NOT calibrated to detect air pressure shifts.',
      'Alerts themselves aren’t calibrated sensors — the buoys are!',
      'Warnings aren’t calibrated instruments either.',
    ],
    whyCorrect:
      'An introductory descriptive phrase ("Carefully calibrated...") MUST be immediately followed by the exact noun it describes: "the island’s weather buoys."',
    verify: 'Ask: "Who/what was carefully calibrated?" → the island’s weather buoys!',
    conceptSummary: 'Rule of proximity: the noun right after an introductory modifier comma must logically perform or possess that modifier.',
    satStrategy: 'Ask "WHO or WHAT is doing the opening phrase?" and place that noun directly after the comma.',
    mistakeExplanation: 'Choosing a passive voice option that delays "weather buoys" to the end of the sentence.',
    grammarRule: 'Introductory modifier placement',
  }),
  makeMcq({
    id: 'LRN-RWG-FS-H1',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_form',
    skillId: 'rw_form_structure_sense',
    subskill: 'Gerund subject agreement with intervening plural noun',
    learnDifficulty: 'hard',
    passage:
      'Restoring coastal marshes that absorb storm surges and shelter juvenile fish ______ become a central priority for municipal engineers across the region.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['has', 'have', 'were', 'are'],
    correctIndex: 0,
    distractorExplanations: [
      '"Have" is plural, mistakenly agreeing with "marshes" or "fish."',
      '"Were" is plural and clashes with "become."',
      '"Are" is plural and grammatically incompatible with "become."',
    ],
    whyCorrect:
      'The true subject is the singular gerund action "Restoring" (NOT the plural noun "marshes"). A singular action takes singular "has."',
    verify: 'Swap gerund for "It": "It has become a central priority."',
    conceptSummary: 'When a gerund phrase ("Restoring marshes...") serves as the subject, it is ALWAYS grammatically singular.',
    satStrategy: 'Whenever a sentence starts with an "-ing" word followed by a long phrase, immediately test "IT has/is."',
    mistakeExplanation: 'Agreeing the verb with "juvenile fish" right next to the blank.',
    grammarRule: 'Gerund subject is singular',
  }),
  makeMcq({
    id: 'LRN-RWG-FS-H2',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_form',
    skillId: 'rw_form_structure_sense',
    subskill: 'Plural vs. singular possessive apostrophes with dual nouns',
    learnDifficulty: 'hard',
    passage:
      'During the conservation audit, archivists inspected several ______ bindings and replaced brittle thread with linen cord.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: [
      'centuries-old manuscripts’',
      'centuries-old manuscript’s',
      'centuries-old manuscripts',
      'century-old’s manuscripts',
    ],
    correctIndex: 0,
    distractorExplanations: [
      '"Several" requires the plural noun "manuscripts," not singular "manuscript’s."',
      'Omits the possessive apostrophe needed before "bindings" (the bindings belonging to the manuscripts).',
      'Misplaces the apostrophe on the compound adjective "century-old."',
    ],
    whyCorrect:
      '"Several" signals plural "manuscripts," and the bindings belong to those manuscripts → plural possessive "manuscripts’."',
    verify: '"several manuscripts’ bindings" = the bindings of several manuscripts.',
    conceptSummary: 'Determine plural first ("several" → manuscripts), then add possession (s → s’).',
    satStrategy: 'Split every apostrophe question into two checks: (1) Singular or plural? (2) Does it own the next noun?',
    mistakeExplanation: 'Putting the apostrophe BEFORE the "s" even when "several" signals multiple manuscripts.',
    grammarRule: 'Plural possessive (s’)',
  }),
  makeMcq({
    id: 'LRN-RWG-FS-VH1',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_form',
    skillId: 'rw_form_structure_sense',
    subskill: 'Inverted subject-verb agreement after a prepositional phrase',
    learnDifficulty: 'very_hard',
    passage:
      'Beneath the floorboard tiles of the restored seventeenth-century apothecary ______ three sealed cobalt glass bottles still containing traces of lavender oil.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['rest', 'rests', 'is resting', 'has rested'],
    correctIndex: 0,
    distractorExplanations: [
      '"Rests" is singular, wrongly matching "apothecary" or "floorboard."',
      '"Is resting" is singular.',
      '"Has rested" is singular.',
    ],
    whyCorrect:
      'The sentence flips normal word order! The true subject comes AFTER the verb: "three sealed cobalt glass bottles" (plural). Un-invert it: "Three bottles rest beneath the floorboard tiles."',
    verify: '3 options are singular (rests / is resting / has rested) and ONLY 1 is plural (rest)!',
    conceptSummary: 'When a sentence opens with a location phrase ("Beneath the floorboard tiles..."), look AFTER the verb to find the true subject.',
    satStrategy: 'Use the odd-one-out check on verb forms: three singular vs. one plural almost always points to checking subject position carefully.',
    mistakeExplanation: 'Assuming the noun right before the blank ("apothecary") is the subject.',
    grammarRule: 'Inverted subject-verb agreement',
  }),
  makeMcq({
    id: 'LRN-RWG-FS-VH2',
    subject: 'rw',
    domainId: 'rw_conventions',
    topicId: 't_rw_form',
    skillId: 'rw_form_structure_sense',
    subskill: 'Logical parallel comparisons with demonstrative pronouns',
    learnDifficulty: 'very_hard',
    passage:
      'Studies of coastal erosion reveal that the annual rate of shoreline retreat along Barrier Island A is significantly faster than ______ along Barrier Island B.',
    questionText:
      'Which choice completes the text so that it conforms to the conventions of Standard English?',
    options: ['that', 'those', 'it', 'them'],
    correctIndex: 0,
    distractorExplanations: [
      '"Those" is plural, but the noun being compared ("annual rate") is singular.',
      '"It" would refer back to Island A’s exact rate rather than the parallel rate on Island B.',
      '"Them" is an object plural pronoun and makes no logical comparison.',
    ],
    whyCorrect:
      'Compare rate to rate (singular → singular): "the annual rate ... along Island A is faster than THAT [= the annual rate] along Island B."',
    verify: 'Substitute "the annual rate" for "that": "...faster than the annual rate along Barrier Island B."',
    conceptSummary: 'In formal comparisons, use "that of / that [prep]" to stand for a singular noun and "those of / those [prep]" for a plural noun.',
    satStrategy: 'Circle the exact noun after "the" at the start of the comparison ("the annual rate" = singular → "that").',
    mistakeExplanation: 'Choosing "those" by mistakenly matching plural "studies" instead of singular "rate."',
    grammarRule: 'Parallel comparison ("that" vs. "those")',
  }),
];
