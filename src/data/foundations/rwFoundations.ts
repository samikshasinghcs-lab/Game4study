import type { FoundationCategory, FoundationLessonUnit } from './types.ts';

export const RW_FOUNDATION_CATEGORY: FoundationCategory = {
  id: 'cat_RW_foundations',
  code: 'RW',
  track: 'rw',
  title: 'Reading & Writing Foundations',
  subtitle: 'All 19 core grammar, sentence mechanics, vocabulary & comprehension pillars',
  whyItMatters: 'Direct prerequisite backbone for all four Digital SAT Reading & Writing domains (800 points).',
  accentHex: '#B8336F',
  softHex: '#FCE8F2',
  borderHex: '#F3B0CE',
  deepTextHex: '#6E183F',
  subtopics: [
    'Parts of speech',
    'Subject and predicate',
    'Subject-verb agreement',
    'Verb tenses',
    'Pronouns and antecedents',
    'Independent and dependent clauses',
    'Sentence structure',
    'Fragments and run-on sentences',
    'Commas, semicolons and colons',
    'Apostrophes',
    'Modifier placement',
    'Parallel structure',
    'Vocabulary development',
    'Context clues',
    'Main ideas',
    'Supporting evidence',
    'Inference',
    'Sentence relationships',
    'Basic passage comprehension',
  ],
  lessonIds: [
    'fnd_RW1_grammar_core',
    'fnd_RW2_verbs_pronouns',
    'fnd_RW3_clauses_boundaries',
    'fnd_RW4_punctuation_mechanics',
    'fnd_RW5_modifiers_parallel',
    'fnd_RW6_vocab_context',
    'fnd_RW7_reading_comprehension',
    'fnd_RW8_evidence_inference',
  ],
  satSkillsSupported: [
    'rw_form_structure_sense',
    'rw_boundaries',
    'rw_words_context',
    'rw_central_ideas',
    'rw_command_evidence',
    'rw_inferences',
    'rw_transitions',
  ],
};

export const RW_FOUNDATION_LESSONS: FoundationLessonUnit[] = [
  {
    id: 'fnd_RW1_grammar_core',
    track: 'rw',
    categoryId: 'cat_RW_foundations',
    categoryCode: 'RW',
    title: 'Parts of Speech, Subject & Predicate',
    shortTitle: 'Parts of Speech & Subject',
    estimatedMinutes: 10,
    subtopicsCovered: ['Parts of speech', 'Subject and predicate'],
    prerequisiteLessonIds: [],
    satSkillsSupported: ['rw_form_structure_sense', 'rw_boundaries'],
    intuitiveExplanation:
      'Every complete sentence tells a tiny story with two essential parts: *who/what* it is about (the subject) and *what it does or is* (the predicate containing a finite verb). Remember: a verb ending in -ing by itself ("running") or "to + verb" ("to run") is NOT a complete predicate verb!',
    definitionAndMeaning:
      'Nouns name things; pronouns replace nouns; verbs show action/state; adjectives modify nouns; adverbs modify verbs/adjectives/adverbs; prepositions connect noun phrases (e.g., "in the lab"); conjunctions link words or clauses.',
    whyItWorks:
      'Once you strip away prepositional phrases and modifiers, finding the bare subject + finite verb exposes nearly every SAT grammar trap immediately.',
    visualKind: 'clause_bridge',
    visualCaption: '[Subject: The migration of cranes] + [Predicate: begins each October]. Cross out "of cranes"!',
    workedExamples: [
      {
        title: 'Strip prepositional phrases to find the subject',
        problem: 'Find the true subject and finite verb in: "A collection of rare bronze coins from Rome lies inside the vault."',
        steps: [
          'Cross out prepositional phrases: "of rare bronze coins" and "from Rome".',
          'Remaining core: "A collection ... lies inside the vault."',
          'Subject = "collection" (singular) · Finite verb = "lies" (singular).',
        ],
        check: 'A collection lies (not "coins lie"!).',
      },
    ],
    progressivePractice: [
      {
        id: 'p_RW1_1',
        tier: 'guided',
        prompt: 'Which word functions as the main finite verb in: "The engineers reviewing the bridge blueprints approved the final beam."?',
        options: ['reviewing', 'blueprints', 'approved', 'final'],
        correctIndex: 2,
        explanation: '"approved" is the finite action verb; "reviewing" is a participle modifying "engineers."',
      },
      {
        id: 'p_RW1_2',
        tier: 'standard',
        prompt: 'Which phrase is NOT a complete subject + predicate?',
        options: ['Birds migrate.', 'The team resting quietly.', 'She spoke clearly.', 'Ice melts.'],
        correctIndex: 1,
        explanation: '"resting" lacks a helping verb (like "is resting"), so it has no finite predicate verb.',
      },
    ],
    commonMisconceptions: [
      {
        wrongIdea: 'Treating the noun right before the verb as the subject.',
        whyItFails: 'Prepositional phrases ("of the students", "in the archives") often wedge a plural noun in front of a singular verb.',
        fix: 'Cross out phrases starting with prepositions (of, in, at, for, by, with) before checking the verb.',
      },
    ],
    masteryCheck: [
      {
        id: 'm_RW1_1',
        tier: 'standard',
        prompt: 'Identify the true subject of: "Each of the newly calibrated microscopes requires a protective cover."',
        options: ['microscopes', 'Each', 'calibrated', 'cover'],
        correctIndex: 1,
        explanation: '"of the newly calibrated microscopes" is a prepositional phrase; the subject is singular "Each."',
      },
      {
        id: 'm_RW1_2',
        tier: 'standard',
        prompt: 'Which word class describes *how* an action happens ("spoke softly")?',
        options: ['Adjective', 'Adverb', 'Preposition', 'Pronoun'],
        correctIndex: 1,
        explanation: 'Adverbs modify verbs, adjectives, or other adverbs.',
      },
    ],
  },
  {
    id: 'fnd_RW2_verbs_pronouns',
    track: 'rw',
    categoryId: 'cat_RW_foundations',
    categoryCode: 'RW',
    title: 'Subject-Verb Agreement, Verb Tenses & Pronouns',
    shortTitle: 'Verbs & Pronouns',
    estimatedMinutes: 12,
    subtopicsCovered: ['Subject-verb agreement', 'Verb tenses', 'Pronouns and antecedents'],
    prerequisiteLessonIds: ['fnd_RW1_grammar_core'],
    satSkillsSupported: ['rw_form_structure_sense'],
    intuitiveExplanation:
      'Subjects and verbs must match in number (singular → usually ends in -s in present tense: "she writes", plural → "they write"). Verb tense should stay consistent with surrounding verbs unless the timeline clearly shifts. Every pronoun must point unambiguously to one matching noun (its antecedent).',
    definitionAndMeaning:
      'Singular indefinite pronouns: each, everyone, neither, either. Past perfect ("had + past participle") marks the earlier of two past events. Pronoun-antecedent agreement checks number, person, and clarity.',
    whyItWorks:
      'Consistency signals clear timeline and reference so readers never wonder *who* did *what* or *when*.',
    visualKind: 'clause_bridge',
    visualCaption: 'Use the He/She vs. They test: singular verb matches "she"; plural verb matches "they."',
    workedExamples: [
      {
        title: 'Resolve tense + agreement together',
        problem: '"By the time the rescue boat arrived, the tide ___ completely." (receded / had receded / recedes)',
        steps: [
          'Two past actions: (1) tide receded FIRST, (2) boat arrived SECOND.',
          'Use past perfect ("had receded") for the earlier completed past action.',
        ],
        check: 'Timeline fits cleanly: receded → boat arrived.',
      },
    ],
    progressivePractice: [
      {
        id: 'p_RW2_1',
        tier: 'guided',
        prompt: 'The cluster of distant galaxies ___ faint under standard optics.',
        options: ['appear', 'appears', 'have appeared', 'are appearing'],
        correctIndex: 1,
        explanation: 'Subject is singular "cluster" (not "galaxies"), so choose singular "appears."',
      },
      {
        id: 'p_RW2_2',
        tier: 'standard',
        prompt: 'Neither the curator nor the tour guides could locate ___ misplaced notes.',
        options: ['its', 'his', 'their', 'it'],
        correctIndex: 2,
        explanation: 'With "neither…nor," the pronoun matches the closer antecedent ("guides" → plural "their").',
      },
    ],
    commonMisconceptions: [
      {
        wrongIdea: 'Adding -s makes a verb plural (confusing nouns with verbs).',
        whyItFails: 'For nouns, -s is usually plural ("books"); for present-tense verbs, -s is SINGULAR ("runs").',
        fix: 'Test with "he/she ___" (singular) vs. "they ___" (plural).',
      },
    ],
    masteryCheck: [
      {
        id: 'm_RW2_1',
        tier: 'standard',
        prompt: 'In modern ecology, preserving coastal wetlands ___ vital for storm resilience.',
        options: ['are', 'were', 'is', 'have been'],
        correctIndex: 2,
        explanation: 'Gerund subject "preserving" is singular → "is."',
      },
      {
        id: 'm_RW2_2',
        tier: 'standard',
        prompt: 'Before the museum opened in 1998, the architect ___ three separate drafts.',
        options: ['sketches', 'will sketch', 'had sketched', 'is sketching'],
        correctIndex: 2,
        explanation: 'Completed before a past event ("opened in 1998") → past perfect "had sketched."',
      },
    ],
  },
  {
    id: 'fnd_RW3_clauses_boundaries',
    track: 'rw',
    categoryId: 'cat_RW_foundations',
    categoryCode: 'RW',
    title: 'Clauses, Sentence Structure, Fragments & Run-Ons',
    shortTitle: 'Clauses & Boundaries',
    estimatedMinutes: 12,
    subtopicsCovered: [
      'Independent and dependent clauses',
      'Sentence structure',
      'Fragments and run-on sentences',
    ],
    prerequisiteLessonIds: ['fnd_RW1_grammar_core'],
    satSkillsSupported: ['rw_boundaries'],
    linkedInteractiveLessonSkillId: 'rw_boundaries',
    intuitiveExplanation:
      'An Independent Clause (IC) can stand alone as a full sentence. A Dependent Clause (DC) begins with a subordinator (because, although, when, while, if) and leaves you hanging until attached to an IC. Joining two ICs with *only a comma* creates a comma splice — always wrong on the SAT!',
    definitionAndMeaning:
      'Legal ways to join two ICs: (1) IC. IC · (2) IC; IC · (3) IC, FANBOYS IC · (4) IC: IC (explanation) · (5) turn one into a DC or modifier. Legal DC orders: DC, IC or IC DC.',
    whyItWorks:
      'Clear clause boundaries prevent readers from crashing two unrelated complete thoughts together or stopping mid-thought on a fragment.',
    visualKind: 'clause_bridge',
    visualCaption: 'IC | IC needs a period, semicolon, or ", FANBOYS" — NEVER a lone comma!',
    workedExamples: [
      {
        title: 'Fix a comma splice',
        problem: 'Fix: "The soil stayed damp, the seeds germinated quickly."',
        steps: [
          'Check left side: "The soil stayed damp" → IC.',
          'Check right side: "the seeds germinated quickly" → IC.',
          'Fix with semicolon, period, or ", so": "The soil stayed damp; the seeds germinated quickly."',
        ],
        check: 'Both sides are complete sentences flanking a semicolon.',
      },
    ],
    progressivePractice: [
      {
        id: 'p_RW3_1',
        tier: 'guided',
        prompt: 'Which choice is a sentence fragment?',
        options: [
          'The experiment concluded early.',
          'Although the weather remained calm.',
          'Rain fell; streams rose.',
          'Data confirmed her theory.',
        ],
        correctIndex: 1,
        explanation: 'Starts with subordinator "Although," making it a dependent clause with no independent clause.',
      },
      {
        id: 'p_RW3_2',
        tier: 'standard',
        prompt: 'The telescope drifted slightly ___ engineers quickly recalibrated its mirrors.',
        options: ['slightly, engineers', 'slightly engineers', 'slightly, so engineers', 'slightly; so engineers'],
        correctIndex: 2,
        explanation: 'Two ICs join cleanly with ", FANBOYS" (", so"). Never combine semicolon + FANBOYS.',
      },
    ],
    commonMisconceptions: [
      {
        wrongIdea: 'Treating "however" as a FANBOYS word that can join two ICs with only a comma.',
        whyItFails: '"However" is a conjunctive adverb — "IC, however, IC" is a comma splice!',
        fix: 'Use "IC; however, IC" or "IC. However, IC."',
      },
    ],
    masteryCheck: [
      {
        id: 'm_RW3_1',
        tier: 'standard',
        prompt: 'Which sentence punctuates two independent clauses CORRECTLY?',
        options: [
          'The reef recovered, however, temperatures stayed high.',
          'The reef recovered; however, temperatures stayed high.',
          'The reef recovered, temperatures stayed high.',
          'The reef recovered; and temperatures stayed high.',
        ],
        correctIndex: 1,
        explanation: 'Semicolon before "however," followed by a comma separates two ICs properly.',
      },
      {
        id: 'm_RW3_2',
        tier: 'standard',
        prompt: 'While coastal fog slowed visibility ___ ferries continued operating on schedule.',
        options: ['visibility; ferries', 'visibility. Ferries', 'visibility, ferries', 'visibility ferries'],
        correctIndex: 2,
        explanation: 'Introductory dependent clause ("While...") must be followed by a comma before the IC.',
      },
    ],
  },
  {
    id: 'fnd_RW4_punctuation_mechanics',
    track: 'rw',
    categoryId: 'cat_RW_foundations',
    categoryCode: 'RW',
    title: 'Commas, Semicolons, Colons & Apostrophes',
    shortTitle: 'Punctuation & Apostrophes',
    estimatedMinutes: 11,
    subtopicsCovered: ['Commas, semicolons and colons', 'Apostrophes'],
    prerequisiteLessonIds: ['fnd_RW3_clauses_boundaries'],
    satSkillsSupported: ['rw_boundaries', 'rw_form_structure_sense'],
    intuitiveExplanation:
      'Think of punctuation as strict traffic signs: a semicolon equals a period (IC; IC); a colon follows a full sentence (IC: list/explanation); matching pairs of commas/dashes/parentheses act like scissors around nonessential phrases. Apostrophes show possession for nouns — NEVER for possessive pronouns like *its* or *their*!',
    definitionAndMeaning:
      'Colon requires an IC on the left. Nonessential modifiers require matching delimiters (comma…comma or dash…dash). Singular possessive: dog’s; plural possessive: dogs’ (no extra s). Contractions: it’s = it is, they’re = they are.',
    whyItWorks:
      'Matching delimiters let the reader delete the side note mentally and verify the remaining sentence stays completely grammatical.',
    visualKind: 'clause_bridge',
    visualCaption: 'Apply the Cross-Out Test: if removing a phrase leaves a broken sentence, omit the commas!',
    workedExamples: [
      {
        title: 'Its vs. it’s and plural possessive',
        problem: 'Choose: "The orchestra tuned ___ instruments before the conductor raised ___ baton."',
        steps: [
          'Replace with "it is": "tuned it is instruments" makes zero sense → possessive "its."',
          'Singular conductor → "his/her" (or "the conductor’s").',
        ],
        check: 'Zero apostrophe on possessive pronouns (its, whose, their, your).',
      },
    ],
    progressivePractice: [
      {
        id: 'p_RW4_1',
        tier: 'guided',
        prompt: 'Choose the correct punctuation: "The expedition packed three essentials ___ water, maps, and flares."',
        options: ['essentials: water', 'essentials, such as: water', 'essentials; water', 'essentials water'],
        correctIndex: 0,
        explanation: 'Complete clause on the left introduces a list cleanly with a colon.',
      },
      {
        id: 'p_RW4_2',
        tier: 'standard',
        prompt: 'The ___ burrows remained sealed beneath winter frost.',
        options: ["fox's", 'foxes', "foxes'", "foxes's"],
        correctIndex: 2,
        explanation: 'Multiple foxes sharing burrows → plural possessive "foxes’."',
      },
    ],
    commonMisconceptions: [
      {
        wrongIdea: 'Placing a colon after "including," "such as," or a verb ("are:").',
        whyItFails: 'A colon must follow an *independent clause* that can stand completely alone.',
        fix: 'Delete everything after the colon and ask: "Is this a full sentence?"',
      },
    ],
    masteryCheck: [
      {
        id: 'm_RW4_1',
        tier: 'standard',
        prompt: 'The glacier ___ which scientists monitored for decades ___ shrank rapidly.',
        options: [', which ... —', ', which ... ,', '— which ... ,', 'which ... ,'],
        correctIndex: 1,
        explanation: 'Nonessential "which" clause must be wrapped in matching punctuation (two commas or two dashes).',
      },
      {
        id: 'm_RW4_2',
        tier: 'standard',
        prompt: 'The violin lost ___ resonance once ___ bridge cracked.',
        options: ["it's / its", "its / it's", 'its / its', "its' / its"],
        correctIndex: 2,
        explanation: 'Both are possessive pronouns showing ownership — no apostrophe in either.',
      },
    ],
  },
  {
    id: 'fnd_RW5_modifiers_parallel',
    track: 'rw',
    categoryId: 'cat_RW_foundations',
    categoryCode: 'RW',
    title: 'Modifier Placement & Parallel Structure',
    shortTitle: 'Modifiers & Parallelism',
    estimatedMinutes: 10,
    subtopicsCovered: ['Modifier placement', 'Parallel structure'],
    prerequisiteLessonIds: ['fnd_RW1_grammar_core'],
    satSkillsSupported: ['rw_form_structure_sense'],
    intuitiveExplanation:
      'An introductory descriptive phrase ALWAYS describes the very first noun immediately after the comma ("Exhausted from the climb, *the hikers* rested" — not "*their tents* rested"!). Parallel structure keeps items in a list or comparison in the exact same grammatical shape.',
    definitionAndMeaning:
      'Dangling/misplaced modifier: subject right after introductory comma must be the logical actor. Parallelism: match noun/noun/noun, gerund/gerund/gerund, or clause/clause.',
    whyItWorks:
      'Matching structure and adjacent placement remove double-takes and logical absurdities.',
    visualKind: 'clause_bridge',
    visualCaption: '[Descriptive Phrase], [Exact Actor It Describes] ... — check that pairing literally!',
    workedExamples: [
      {
        title: 'Fix a dangling modifier',
        problem: 'Fix: "Walking through the archive, the faded manuscripts fascinated Maya."',
        steps: [
          'Ask: Can manuscripts walk through an archive? NO!',
          'Place Maya right after the comma: "Walking through the archive, Maya was fascinated by the faded manuscripts."',
        ],
        check: 'Actor right after comma matches the opening action.',
      },
    ],
    progressivePractice: [
      {
        id: 'p_RW5_1',
        tier: 'guided',
        prompt: 'The lab values precision, speed, and ___ .',
        options: ['being thorough', 'thoroughness', 'to be thorough', 'thoroughly'],
        correctIndex: 1,
        explanation: 'Matches nouns "precision" and "speed" with noun "thoroughness."',
      },
      {
        id: 'p_RW5_2',
        tier: 'standard',
        prompt: 'Powered entirely by sunlight, ___ operated continuously for six days.',
        options: [
          'engineers tested the rover',
          'the rover',
          'the rover’s batteries',
          'scientists saw the rover',
        ],
        correctIndex: 1,
        explanation: 'Only "the rover" is powered by sunlight and operates continuously.',
      },
    ],
    commonMisconceptions: [
      {
        wrongIdea: 'Placing a possessive noun ("Maya’s telescope") right after a modifier describing Maya.',
        whyItFails: 'Grammatically the subject is *telescope*, NOT Maya!',
        fix: 'Choose the version where the real actor itself is the grammatical subject.',
      },
    ],
    masteryCheck: [
      {
        id: 'm_RW5_1',
        tier: 'standard',
        prompt: 'Select the properly parallel comparison:',
        options: [
          'Her paintings are more vivid than her brother.',
          'Her paintings are more vivid than her brother’s.',
          'Her paintings are more vivid than painting by her brother.',
          'Her paintings are more vivid than him.',
        ],
        correctIndex: 1,
        explanation: 'Compares paintings to paintings ("her brother’s [paintings]"), not paintings to a person.',
      },
      {
        id: 'm_RW5_2',
        tier: 'standard',
        prompt: 'Known for its volcanic cliffs, ___ attracts thousands of geologists each year.',
        options: ['tourism on the island', 'the island', 'geologists visit the island', 'many photos of the island'],
        correctIndex: 1,
        explanation: '"the island" is what has volcanic cliffs.',
      },
    ],
  },
  {
    id: 'fnd_RW6_vocab_context',
    track: 'rw',
    categoryId: 'cat_RW_foundations',
    categoryCode: 'RW',
    title: 'Vocabulary Development & Context Clues',
    shortTitle: 'Vocabulary & Context Clues',
    estimatedMinutes: 10,
    subtopicsCovered: ['Vocabulary development', 'Context clues'],
    prerequisiteLessonIds: [],
    satSkillsSupported: ['rw_words_context'],
    intuitiveExplanation:
      'Strong SAT readers never guess from vibes — they treat a blank like a puzzle piece shaped by the *rest* of the sentence. Predict your own simple word first using contrast words (yet, although) or reinforcement words (indeed, because), then pick the exact match!',
    definitionAndMeaning:
      'Five major context clues: definition/restatement, synonym/reinforcement, antonym/contrast, cause-and-effect, and specific example. Focus on secondary academic meanings (e.g., "qualified" = limited, "sound" = logically valid).',
    whyItWorks:
      'The passage itself always supplies logical proof of the exact tone and direction required in the blank.',
    visualKind: 'evidence_map',
    visualCaption: 'Cover the choices → spot the clue phrase → write a 1-word prediction → match the closest choice.',
    workedExamples: [
      {
        title: 'Contrast signal drives the blank',
        problem: '"Unlike the novelist’s notoriously ornate early prose, her final book adopts a remarkably ___ style."',
        steps: [
          'Signal: "Unlike" flips "ornate" (elaborate/decorated) to its opposite.',
          'Prediction: plain, simple, restrained.',
          'Select the choice matching sparse/plain tone (e.g., "sparing" or "austere").',
        ],
        check: 'Confirm tone fits the entire sentence neutrally.',
      },
    ],
    progressivePractice: [
      {
        id: 'p_RW6_1',
        tier: 'guided',
        prompt: '"Because the sensor readings fluctuated wildly, engineers regarded the initial results as ___ rather than definitive."',
        options: ['tentative', 'permanent', 'flawless', 'identical'],
        correctIndex: 0,
        explanation: '"Rather than definitive" requires a word meaning provisional or uncertain → "tentative."',
      },
      {
        id: 'p_RW6_2',
        tier: 'standard',
        prompt: 'In academic writing, a claim that is "qualified" means it is:',
        options: ['proven completely true', 'narrowed with specific conditions', 'rejected immediately', 'copied from notes'],
        correctIndex: 1,
        explanation: 'Secondary meaning: adding caveats or limits rather than absolute certainty.',
      },
    ],
    commonMisconceptions: [
      {
        wrongIdea: 'Picking the fanciest-sounding vocabulary word you recognize.',
        whyItFails: 'SAT frequently hides exact simple words beside flashy wrong distractors.',
        fix: 'Choose precision of meaning over complexity.',
      },
    ],
    masteryCheck: [
      {
        id: 'm_RW6_1',
        tier: 'standard',
        prompt: '"Though early critics dismissed the alloy as impractical, aerospace firms quickly ___ it for its lightness."',
        options: ['abandoned', 'embraced', 'delayed', 'concealed'],
        correctIndex: 1,
        explanation: '"Though … dismissed" signals contrast → firms adopted/accepted it ("embraced").',
      },
      {
        id: 'm_RW6_2',
        tier: 'standard',
        prompt: 'Which strategy prevents trap answers on Words in Context questions?',
        options: [
          'Read the choices before the sentence',
          'Predict a simple word from context clues first',
          'Always choose the longest word',
          'Ignore transition words like "however"',
        ],
        correctIndex: 1,
        explanation: 'Predicting first anchors your choice directly to textual clues.',
      },
    ],
  },
  {
    id: 'fnd_RW7_reading_comprehension',
    track: 'rw',
    categoryId: 'cat_RW_foundations',
    categoryCode: 'RW',
    title: 'Main Ideas, Sentence Relationships & Basic Comprehension',
    shortTitle: 'Main Ideas & Flow',
    estimatedMinutes: 11,
    subtopicsCovered: ['Main ideas', 'Sentence relationships', 'Basic passage comprehension'],
    prerequisiteLessonIds: ['fnd_RW6_vocab_context'],
    satSkillsSupported: ['rw_central_ideas', 'rw_transitions', 'rw_structure_purpose'],
    linkedInteractiveLessonSkillId: 'rw_transitions',
    intuitiveExplanation:
      'Every short SAT passage has a miniature plot: Claim → Evidence, Old View → New Finding, or Problem → Proposed Solution. Spotting how Sentence 2 relates to Sentence 1 instantly solves both Main Idea and Transition questions!',
    definitionAndMeaning:
      'Main idea summarizes the WHOLE paragraph accurately — not too narrow (single detail) and not too broad/extreme ("always," "proves"). Sentence relationships: continuation (moreover), contrast (however), cause/effect (therefore), exemplification (for instance).',
    whyItWorks:
      'Scope control eliminates 80% of wrong reading answers before you even compare subtle phrasing.',
    visualKind: 'evidence_map',
    visualCaption: 'Map each sentence in 3 words: [Setup] → [Twist/Evidence] → [Conclusion].',
    workedExamples: [
      {
        title: 'Choose the right logical transition',
        problem: '"Pollinators declined in urban strips. ___ city planners planted native wildflower corridors."',
        steps: [
          'Relationship: problem caused a response/effect.',
          'Transition: "Consequently," / "Therefore," (NOT "In contrast,").',
        ],
        check: 'Replace blank with "so" — matches cause→effect.',
      },
    ],
    progressivePractice: [
      {
        id: 'p_RW7_1',
        tier: 'guided',
        prompt: 'Which transition signals an *exception or contrast*?',
        options: ['Furthermore,', 'Consequently,', 'Nevertheless,', 'Specifically,'],
        correctIndex: 2,
        explanation: '"Nevertheless" concedes the previous point and pivots in contrast.',
      },
      {
        id: 'p_RW7_2',
        tier: 'standard',
        prompt: 'A winning main-idea answer should AVOID:',
        options: [
          'Matching the author’s scope',
          'Extreme words unsupported by the text',
          'Summarizing the central shift',
          'Paraphrasing accurately',
        ],
        correctIndex: 1,
        explanation: 'Extreme modifiers ("never," "only," "proves universally") usually overstate the text.',
      },
    ],
    commonMisconceptions: [
      {
        wrongIdea: 'Picking a true sentence from the passage as the Main Idea even though it covers only one detail.',
        whyItFails: 'Main idea must cover the full arc of the passage, not just one supporting fact.',
        fix: 'Ask: "Does this choice leave out the passage’s main twist or conclusion?"',
      },
    ],
    masteryCheck: [
      {
        id: 'm_RW7_1',
        tier: 'standard',
        prompt: 'Sentence 1 introduces a general principle. Sentence 2 describes one laboratory trial showing it. Best transition:',
        options: ['Conversely,', 'For example,', 'Therefore,', 'Previously,'],
        correctIndex: 1,
        explanation: 'Moving from general rule to a concrete case requires exemplification ("For example,").',
      },
      {
        id: 'm_RW7_2',
        tier: 'standard',
        prompt: 'Which clue word most strongly signals a cause-and-effect relationship?',
        options: ['Likewise', 'Hence', 'Meanwhile', 'Granted'],
        correctIndex: 1,
        explanation: '"Hence" means "as a result / therefore."',
      },
    ],
  },
  {
    id: 'fnd_RW8_evidence_inference',
    track: 'rw',
    categoryId: 'cat_RW_foundations',
    categoryCode: 'RW',
    title: 'Supporting Evidence & Logical Inference',
    shortTitle: 'Evidence & Inference',
    estimatedMinutes: 12,
    subtopicsCovered: ['Supporting evidence', 'Inference'],
    prerequisiteLessonIds: ['fnd_RW7_reading_comprehension'],
    satSkillsSupported: ['rw_command_evidence', 'rw_inferences'],
    intuitiveExplanation:
      'Think like a courtroom judge: an inference is NOT a creative guess — it is the *smallest logical step* forced by the facts already written in the passage. Strong evidence directly addresses the *exact comparison or mechanism* stated in the claim.',
    definitionAndMeaning:
      'Supporting evidence strengthens a claim by linking directly to both halves of the hypothesis (or showing a full data comparison). Valid inference follows strictly from stated premises with zero outside assumptions.',
    whyItWorks:
      'Rejecting choices that add unmentioned variables or reverse causation keeps your reasoning rock-solid on the hardest SAT Reading questions.',
    visualKind: 'evidence_map',
    visualCaption: 'Draw a line from the winning choice straight back to the exact sentence that proves it.',
    workedExamples: [
      {
        title: 'Weaken vs. Strengthen distinction',
        problem: 'Claim: "Longer daylight hours caused higher tomato yields." What directly weakens it?',
        steps: [
          'Find an alternative cause OR a counter-example where longer daylight failed to increase yield.',
          'Irrelevant fact (e.g., tomato color preference) neither strengthens nor weakens.',
        ],
        check: 'Check directly whether the finding pushes the claim UP or DOWN.',
      },
    ],
    progressivePractice: [
      {
        id: 'p_RW8_1',
        tier: 'guided',
        prompt: 'A passage states: "All samples kept below 4°C stayed fresh; those kept at 20°C spoiled within two days." What can be safely inferred?',
        options: [
          'Temperature influenced spoilage rate in these samples',
          'Bacteria cannot survive anywhere on Earth below 4°C',
          'Heating samples to 50°C makes them last longer',
          'Samples cost less to store at 4°C',
        ],
        correctIndex: 0,
        explanation: 'Only A stays strictly inside the stated facts without generalizing wildly.',
      },
      {
        id: 'p_RW8_2',
        tier: 'standard',
        prompt: 'To support a claim that "Method A outperforms Method B," table evidence must:',
        options: [
          'Report only Method A’s highest score',
          'Compare Method A directly against Method B across relevant rows',
          'State how old the table is',
          'Pick the largest single number anywhere in the table',
        ],
        correctIndex: 1,
        explanation: 'Comparative claims require comparative data showing both methods.',
      },
    ],
    commonMisconceptions: [
      {
        wrongIdea: 'Selecting a choice because it sounds true in the real world.',
        whyItFails: 'On the SAT, a choice must be supported strictly by *this* passage — not general knowledge.',
        fix: 'Point your finger at the exact words in the text proving each part of the choice.',
      },
    ],
    masteryCheck: [
      {
        id: 'm_RW8_1',
        tier: 'standard',
        prompt: 'Which answer choice type is most often a trap on Evidence questions?',
        options: [
          'Directly supports the claim',
          'States a true data value that fails to address the claim',
          'Quotes the central comparison',
          'Matches units accurately',
        ],
        correctIndex: 1,
        explanation: 'SAT loves true-but-irrelevant data distractors.',
      },
      {
        id: 'm_RW8_2',
        tier: 'standard',
        prompt: 'A researcher finds that taller trees also receive more sunlight, making it unclear which increases fruit count. This describes:',
        options: ['A confounding variable', 'A valid proof', 'A simple average', 'A punctuation error'],
        correctIndex: 0,
        explanation: 'Two overlapping factors prevent isolating a single cause.',
      },
    ],
  },
];
