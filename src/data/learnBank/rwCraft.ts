import type { LearnQuestion } from '../../types/sat.ts';
import { makeMcq } from './helpers.ts';

/**
 * SAT Reading & Writing — Craft and Structure (2 skills × 4 difficulties × 2 items = 16 questions)
 */
export const LEARN_RW_CRAFT: LearnQuestion[] = [
  // ======================== rw_words_context ========================
  makeMcq({
    id: 'LRN-RWC-WC-E1',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_vocab',
    skillId: 'rw_words_context',
    subskill: 'High-frequency academic word in context',
    learnDifficulty: 'easy',
    passage:
      'Although the initial bridge blueprint looked promising on paper, structural engineers soon noticed a ______ flaw: the proposed cables could not withstand high winter winds without vibrating dangerously.',
    questionText:
      'Which choice completes the text with the most logical and precise word or phrase?',
    options: ['serious', 'harmless', 'temporary', 'decorative'],
    correctIndex: 0,
    distractorExplanations: [
      'Dangerous vibration contradicts "harmless."',
      'Nothing suggests the wind vulnerability disappears over time.',
      'Structural cable strength is functional, not decorative.',
    ],
    whyCorrect:
      'The colon explains the flaw: cables vibrating dangerously in winter winds. That is a "serious" flaw.',
    verify: 'Contrast cue "Although ... promising" requires a negative modifier matching "dangerously."',
    conceptSummary: 'Use context clues right after a colon or semicolon to predict the exact tone and meaning before scanning choices.',
    satStrategy: 'Cover the answer choices and fill the blank with your own simple word first ("big/bad").',
    mistakeExplanation: 'Skipping the colon explanation and picking a word that sounds neutral.',
  }),
  makeMcq({
    id: 'LRN-RWC-WC-E2',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_vocab',
    skillId: 'rw_words_context',
    subskill: 'Context-driven verb choice',
    learnDifficulty: 'easy',
    passage:
      'The new town ordinance seeks to ______ water consumption during summer droughts by offering rebates to households that install low-flow showerheads and rain barrels.',
    questionText:
      'Which choice completes the text with the most logical and precise word or phrase?',
    options: ['reduce', 'ignore', 'expand', 'predict'],
    correctIndex: 0,
    distractorExplanations: [
      'Offering rebates actively addresses usage rather than ignoring it.',
      'Low-flow fixtures lower water use, not expand it.',
      'Rebates aim to change behavior, not forecast it.',
    ],
    whyCorrect: 'Low-flow showerheads and rain barrels directly lower ("reduce") water consumption.',
    verify: 'Re-read: "seeks to reduce water consumption during summer droughts" fits logically and idiomatically.',
    conceptSummary: 'Match the verb to the concrete action described later in the sentence ("low-flow" → lower).',
    satStrategy: 'Always check whether the context calls for an increase, decrease, or neutral action.',
    mistakeExplanation: 'Misreading the purpose of rebates during a drought.',
  }),
  makeMcq({
    id: 'LRN-RWC-WC-M1',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_vocab',
    skillId: 'rw_words_context',
    subskill: 'Secondary precision of academic adjectives',
    learnDifficulty: 'medium',
    passage:
      'Biographers often describe chemist Rosalind Franklin as unusually ______, noting that she preferred letting rigorously verified X-ray diffraction data speak for itself rather than publishing speculative claims prematurely.',
    questionText:
      'Which choice completes the text with the most logical and precise word or phrase?',
    options: ['circumspect', 'impulsive', 'boastful', 'indifferent'],
    correctIndex: 0,
    distractorExplanations: [
      '"Impulsive" means acting without care — the opposite of verifying data rigorously.',
      'She avoided speculative self-promotion, so "boastful" clashes.',
      'Caring about verified accuracy is not indifference.',
    ],
    whyCorrect:
      '"Circumspect" means cautious, careful, and unwilling to take unnecessary risks—matching someone who refuses to publish premature speculation.',
    verify: 'Latin roots: circum (around) + spect (look) = looking around carefully before acting.',
    conceptSummary: 'Tone-check each option against the explanation clause ("rather than publishing speculative claims").',
    satStrategy: 'Even if a word feels unfamiliar, eliminate the three choices whose meanings definitely contradict the passage.',
    mistakeExplanation: 'Eliminating the right word simply because it is less common than "impulsive."',
  }),
  makeMcq({
    id: 'LRN-RWC-WC-M2',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_vocab',
    skillId: 'rw_words_context',
    subskill: 'Distinguishing near-synonyms in prose',
    learnDifficulty: 'medium',
    passage:
      'After years of debate, the committee finally managed to ______ the two competing neighborhood proposals by preserving the playground from Plan A while adopting the bike-path layout from Plan B.',
    questionText:
      'Which choice completes the text with the most logical and precise word or phrase?',
    options: ['reconcile', 'discard', 'postpone', 'intensify'],
    correctIndex: 0,
    distractorExplanations: [
      'Both proposals were partially kept, not discarded.',
      'The committee reached a solution rather than delaying it.',
      '"Intensify" would escalate the debate instead of uniting the plans.',
    ],
    whyCorrect: '"Reconcile" means bringing two conflicting ideas into harmony by combining compatible elements.',
    verify: 'Keeping a feature from Plan A AND a feature from Plan B is literally reconciling the two.',
    conceptSummary: 'Words describing compromise ("reconcile," "synthesize," "harmonize") appear frequently on Digital SAT Craft items.',
    satStrategy: 'Look for the "while" balance clause showing both sides contributed.',
    mistakeExplanation: 'Confusing settling a conflict with rejecting both plans.',
  }),
  makeMcq({
    id: 'LRN-RWC-WC-H1',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_vocab',
    skillId: 'rw_words_context',
    subskill: 'Subtle contrast with scholarly vocabulary',
    learnDifficulty: 'hard',
    passage:
      'Far from being a ______ artifact sealed off from outside influence, the Silk Road mural blends pigments mined in Afghanistan with brushwork conventions borrowed from Tang dynasty painters and Hellenistic drapery folds.',
    questionText:
      'Which choice completes the text with the most logical and precise word or phrase?',
    options: ['monolithic', 'cosmopolitan', 'hybrid', 'ornate'],
    correctIndex: 0,
    distractorExplanations: [
      '"Cosmopolitan" matches a blend of cultures, which clashes with "Far from being..."',
      '"Hybrid" describes the mural itself, not the opposite negated by "Far from."',
      '"Ornate" addresses visual detail rather than cultural isolation.',
    ],
    whyCorrect:
      '"Far from being" demands the OPPOSITE of blended/multicultural. "Monolithic" means uniform, singular, and unchanging—directly opposite to Afghan + Tang + Hellenistic.',
    verify: 'Check polarity: Far from [uniform/single-origin], the mural [blends 3 traditions].',
    conceptSummary: 'Negation phrases ("far from," "scarcely," "hardly") flip the required meaning of the blank.',
    satStrategy: 'Always label the blank (+) or (−) relative to the rest of the sentence before choosing.',
    mistakeExplanation: 'Picking "hybrid" or "cosmopolitan" because they match the second half while forgetting "Far from."',
  }),
  makeMcq({
    id: 'LRN-RWC-WC-H2',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_vocab',
    skillId: 'rw_words_context',
    subskill: 'Precise meaning of a verb in literary criticism',
    learnDifficulty: 'hard',
    passage:
      'In her novels, Elena Ferrante refuses to ______ the messy contradictions of friendship; rather than smoothing over jealousy or resentment, she places those friction points squarely at the center of each scene.',
    questionText:
      'Which choice completes the text with the most logical and precise word or phrase?',
    options: ['ameliorate', 'catalog', 'expose', 'accentuate'],
    correctIndex: 0,
    distractorExplanations: [
      '"Catalog" means list systematically — opposite of refusing to confront.',
      'Placing friction at the center IS exposing it, not refusing to.',
      '"Accentuate" means emphasize — again, what she does rather than refuses to do.',
    ],
    whyCorrect:
      'The parallel phrase after the semicolon ("rather than smoothing over") directly defines the blank: "ameliorate" means soften or make less harsh.',
    verify: 'Plug in "soften" or "smooth over" — "ameliorate" is the only option matching that meaning.',
    conceptSummary: 'Paraphrase clues after "rather than" act as an exact mirror for the word behind "refuses to."',
    satStrategy: 'Double-check double negatives ("refuses to" + "rather than"). Both refer to the same rejected action.',
    mistakeExplanation: 'Picking "expose" or "accentuate" by matching what Ferrante DOES instead of what she refuses to do.',
  }),
  makeMcq({
    id: 'LRN-RWC-WC-VH1',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_vocab',
    skillId: 'rw_words_context',
    subskill: 'High-precision SAT tier-3 vocabulary',
    learnDifficulty: 'very_hard',
    passage:
      'Early reviewers dismissed the composer’s dissonant string quartet as merely ______, assuming its jagged harmonies were meant solely to shock polite concertgoers; later musicologists, however, showed the score followed a rigorous mathematical symmetry.',
    questionText:
      'Which choice completes the text with the most logical and precise word or phrase?',
    options: ['provocative', 'derivative', 'reverent', 'lucid'],
    correctIndex: 0,
    distractorExplanations: [
      '"Derivative" means unoriginal/copied, unrelated to shocking audiences.',
      '"Reverent" means deeply respectful — clashes with "jagged harmonies" and shocking polite guests.',
      '"Lucid" means clear and easy to understand — contradicts why reviewers dismissed it as jarring.',
    ],
    whyCorrect:
      'The appositive clause "assuming its jagged harmonies were meant solely to shock polite concertgoers" defines "provocative" (designed to stir a strong reaction or shock).',
    verify: 'Check contrast with "rigorous mathematical symmetry": reviewers thought it was only shocking (provocative).',
    conceptSummary: 'Very Hard vocabulary questions often test exact alignment with the explanatory clause even when words feel dramatic.',
    satStrategy: 'Plug each word directly into the sentence and test it right next to its defining phrase ("meant solely to shock").',
    mistakeExplanation: 'Choosing "derivative" simply because it sounds like a common negative art critique.',
  }),
  makeMcq({
    id: 'LRN-RWC-WC-VH2',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_vocab',
    skillId: 'rw_words_context',
    subskill: 'Discriminating subtle academic adjectives',
    learnDifficulty: 'very_hard',
    passage:
      'Although public excitement around the fossil discovery was intense, paleontologists remained ______ about its evolutionary significance, emphasizing that a single fragmented jawbone could not yet anchor a new branch on the primate family tree.',
    questionText:
      'Which choice completes the text with the most logical and precise word or phrase?',
    options: ['sanguine', 'agnostic', 'belligerent', 'credulous'].slice(0, 4) as [string, string, string, string],
    correctIndex: 1,
    distractorExplanations: [
      '"Sanguine" means optimistically confident — contradicts withholding judgment due to limited evidence.',
      '"Belligerent" means hostile/aggressive, not scientifically cautious.',
      '"Credulous" means overly gullible/eager to believe — the opposite of demanding more evidence.',
    ],
    whyCorrect:
      '"Agnostic" in scientific prose means noncommittal or suspending judgment until decisive evidence arrives—fitting "could not yet anchor a new branch."',
    verify: 'Re-read: public excitement vs. scientists remaining noncommittal ("agnostic").',
    conceptSummary: 'Many SAT words carry a precise scholarly secondary meaning (e.g., "agnostic" = uncommitted/undecided; "sanguine" = optimistic; "credulous" = gullible).',
    satStrategy: 'Beware attractive-sounding traps like "sanguine" (sounds calm, actually means optimistic!) and "credulous" (sounds credible, actually means gullible!).',
    mistakeExplanation: 'Misreading "sanguine" as neutral or "credulous" as skeptical.',
  }),

  // ======================== rw_structure_purpose ========================
  makeMcq({
    id: 'LRN-RWC-SP-E1',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_structure',
    skillId: 'rw_structure_purpose',
    subskill: 'Identifying the main purpose of a short paragraph',
    learnDifficulty: 'easy',
    passage:
      'Most people assume honey spoils after a few months like other sweeteners. Yet archaeologists have uncovered sealed clay jars of honey in ancient tombs that remain chemically stable after three thousand years. Honey’s low moisture content and natural acidity create an environment in which bacteria simply cannot multiply.',
    questionText: 'Which choice best states the main purpose of the text?',
    options: [
      'To explain why honey lasts for an extraordinarily long time without spoiling.',
      'To instruct readers on how to build clay storage jars for kitchen use.',
      'To argue that ancient tomb builders preferred honey over every other food.',
      'To warn consumers that modern honey contains harmful levels of acid.',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'No instructions for making jars appear.',
      'Preferences among ancient foods are not compared.',
      'Acidity is praised as a preservative, never labeled harmful.',
    ],
    whyCorrect:
      'The paragraph refutes the myth that honey spoils quickly and explains the chemical traits (low moisture, natural acidity) that preserve it.',
    verify: 'Opening myth + tomb example + chemical explanation = purpose is explaining honey’s shelf life.',
    conceptSummary: 'Purpose asks WHY the author wrote the passage — usually stated with an infinitive verb ("To explain," "To critique," "To compare").',
    satStrategy: 'Test the leading infinitive verb first; eliminate any mismatch ("instruct," "warn," "argue").',
    mistakeExplanation: 'Confusing a single supporting example (clay jars) with the overall purpose.',
  }),
  makeMcq({
    id: 'LRN-RWC-SP-E2',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_structure',
    skillId: 'rw_structure_purpose',
    subskill: 'Function of a concluding sentence',
    learnDifficulty: 'easy',
    passage:
      'During the 1920s, many city libraries stayed open until ten at night to serve factory and retail workers who finished shifts after dusk. Librarians offered reading lamps, foreign-language newspapers, and quiet study tables for evening learners. In this way, the neighborhood branch functioned as much more than a warehouse for books.',
    questionText: 'Which choice best describes the function of the final sentence in the text?',
    options: [
      'It summarizes the broader social role illustrated by the library’s evening services.',
      'It criticizes city libraries for spending money on extra lighting.',
      'It introduces a new problem that librarians failed to solve.',
      'It proves that workers no longer wanted to borrow printed books.',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'The tone is appreciative, not critical of spending.',
      'No unsolved problem is introduced.',
      'The sentence expands the library’s role rather than claiming books were unwanted.',
    ],
    whyCorrect:
      '"In this way" signals a concluding synthesis highlighting how late hours and study spaces made libraries vibrant community hubs.',
    verify: 'Check the transition "In this way" — it ties directly back to the previous examples.',
    conceptSummary: 'Function questions ask what JOB one specific sentence performs inside the whole paragraph.',
    satStrategy: 'Read the opening words of the target sentence ("In this way," "However," "For example") to spot its exact job.',
    mistakeExplanation: 'Choosing an option that contradicts the passage’s tone.',
  }),
  makeMcq({
    id: 'LRN-RWC-SP-M1',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_structure',
    skillId: 'rw_structure_purpose',
    subskill: 'Overall organizational flow of a text',
    learnDifficulty: 'medium',
    passage:
      'Astronomers long struggled to detect small, rocky exoplanets because the glare of host stars washes out faint planetary reflections. In the 1990s, teams turned to the transit method, monitoring tiny, periodic dips in a star’s brightness whenever a planet crosses in front of it. That indirect strategy has since revealed thousands of distant worlds without requiring direct photographs.',
    questionText: 'Which choice best describes the overall structure of the text?',
    options: [
      'It identifies a detection obstacle, describes an alternative method developed to bypass it, and notes the success of that method.',
      'It compares two rival astronomers, traces a personal dispute between them, and concludes that neither view is proven.',
      'It lists three types of distant stars, predicts when they will burn out, and recommends building larger telescopes.',
      'It argues that indirect astronomy is unreliable and proposes replacing it with direct photography.',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'No personal dispute between astronomers appears.',
      'No stellar life-cycle predictions or telescope proposals are made.',
      'The text praises the transit method’s success rather than calling it unreliable.',
    ],
    whyCorrect:
      'Sentence 1: obstacle (star glare). Sentence 2: solution (transit method). Sentence 3: outcome (thousands of worlds discovered).',
    verify: 'Map 3 beats: Problem → Method → Result.',
    conceptSummary: 'Outline the passage sentence by sentence (Beat 1 → Beat 2 → Beat 3) before reading long structure choices.',
    satStrategy: 'Cross out any choice immediately if Beat 1 doesn’t match Sentence 1.',
    mistakeExplanation: 'Reading fast and missing that the ending celebrates rather than criticizes the method.',
  }),
  makeMcq({
    id: 'LRN-RWC-SP-M2',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_structure',
    skillId: 'rw_structure_purpose',
    subskill: 'Cross-text connection (agreement)',
    learnDifficulty: 'medium',
    passage:
      'Text 1:\nPublic transit planners argue that expanding dedicated bus lanes delivers faster commuter relief than building subway tunnels, because paint and curb dividers cost a fraction of underground excavation and can be deployed within months.\n\nText 2:\nAfter studying twelve mid-sized cities, economist Nadia Okafor observes that bus rapid transit corridors achieved travel-time reductions comparable to new rail lines at less than one-sixth the capital expense, allowing cities to upgrade multiple neighborhoods simultaneously.',
    questionText:
      'Based on the texts, how would Okafor (Text 2) most likely respond to the planners’ claim in Text 1?',
    options: [
      'She would agree, providing empirical cost-and-speed data from twelve cities that reinforce their argument.',
      'She would disagree, arguing that underground subway tunnels are always cheaper to construct.',
      'She would dismiss the comparison because bus lanes cannot serve more than one neighborhood.',
      'She would caution that buses never improve travel times compared with private cars.',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'Text 2 explicitly says bus corridors cost less than one-sixth of rail lines.',
      'Text 2 says lower cost lets cities upgrade MULTIPLE neighborhoods simultaneously.',
      'Text 2 reports travel-time reductions comparable to new rail lines.',
    ],
    whyCorrect:
      'Both texts favor dedicated bus lanes over expensive rail excavation due to lower cost and faster impact; Okafor’s data directly substantiate Text 1.',
    verify: 'Text 1 = planners’ claim. Text 2 = empirical proof from 12 cities confirming the same claim.',
    conceptSummary: 'Cross-text items test the relationship between two authors: support, qualify, or refute.',
    satStrategy: 'Label each author’s stance in 3 words ("pro-bus," "pro-bus") before scanning options.',
    mistakeExplanation: 'Picking a disagreement option when both passages point in the exact same direction.',
  }),
  makeMcq({
    id: 'LRN-RWC-SP-H1',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_structure',
    skillId: 'rw_structure_purpose',
    subskill: 'Role of a concession clause inside a nuanced argument',
    learnDifficulty: 'hard',
    passage:
      'Digitizing historic newspapers undeniably expands public access, allowing students anywhere to search century-old headlines in seconds. Yet optical character recognition (OCR) software frequently misreads smudged ink and ornate typefaces, quietly burying relevant articles behind garbled spelling errors. Researchers relying solely on keyword searches therefore risk overlooking primary sources that only careful page-by-page browsing would uncover.',
    questionText:
      'Which choice best describes the function of the first sentence in the overall structure of the text?',
    options: [
      'It concedes a genuine benefit of digitization before introducing a technical limitation that narrows its reliability.',
      'It argues that students should abandon printed books in favor of digital archives.',
      'It establishes the historical origin of ornate newspaper typefaces.',
      'It refutes the claim that optical character recognition software makes spelling mistakes.',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'No recommendation to abandon printed books appears.',
      'Typeface history is never traced.',
      'The passage explicitly confirms OCR makes errors rather than refuting them.',
    ],
    whyCorrect:
      'Sentence 1 acknowledges the undeniable upside ("expands public access"), setting up the "Yet" pivot to OCR errors and blind spots.',
    verify: 'Pattern: Concession ("undeniably...") → Pivot ("Yet...") → Risk ("therefore risk...").',
    conceptSummary: 'Authors often open with a concession to acknowledge an obvious strength before unveiling a subtle caveat.',
    satStrategy: 'Notice "Yet" in Sentence 2 — it almost always turns Sentence 1 into a concession.',
    mistakeExplanation: 'Assuming the author’s main point is simply praising digitization.',
  }),
  makeMcq({
    id: 'LRN-RWC-SP-H2',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_structure',
    skillId: 'rw_structure_purpose',
    subskill: 'Cross-text tension (methodological qualification)',
    learnDifficulty: 'hard',
    passage:
      'Text 1:\nMarine ecologist David Chen argues that establishing strict no-fishing reserves immediately restores predator fish populations inside reserve borders, citing biomass counts that doubled within four years at his Pacific study sites.\n\nText 2:\nFisheries analyst Sofia Morales notes that inside reserve boundaries predator biomass often rebounds rapidly, but argues that total ocean health cannot be judged inside the borders alone: if displaced fishing fleets simply concentrate heavily along the reserve’s outer edge, overall regional populations may remain stagnant.',
    questionText:
      'Based on the texts, how would Morales (Text 2) most likely characterize Chen’s conclusion in Text 1?',
    options: [
      'As incomplete, because gains inside reserve boundaries may not translate into regional recovery if fishing pressure shifts outside them.',
      'As fabricated, because predator fish populations can never double within four years anywhere.',
      'As irrelevant, because fishing fleets only operate in deep open ocean far from reserves.',
      'As outdated, because Morales argues that no-fishing reserves always cause predator populations to collapse inside the borders.',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'Morales actually AGREES biomass often rebounds rapidly inside reserves.',
      'Text 2 warns fleets concentrate along the reserve’s outer edge, not far away.',
      'Text 2 confirms rebound inside the borders rather than collapse.',
    ],
    whyCorrect:
      'Morales accepts Chen’s inside-the-border observation but argues it is incomplete because it omits displaced fishing pressure right outside the boundary.',
    verify: 'Text 2 uses "rebounds rapidly, but..." — the textbook signal of a qualified critique ("incomplete").',
    conceptSummary: 'Cross-text disagreements on Hard/Very Hard SAT items are usually partial qualifications ("true, but incomplete"), not total rejections.',
    satStrategy: 'Eliminate harsh words like "fabricated" or "always cause collapse" when Text 2 agrees with part of Text 1.',
    mistakeExplanation: 'Confusing a scope qualification with an outright contradiction.',
  }),
  makeMcq({
    id: 'LRN-RWC-SP-VH1',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_structure',
    skillId: 'rw_structure_purpose',
    subskill: 'Rhetorical function of an analogy inside literary analysis',
    learnDifficulty: 'very_hard',
    passage:
      'Translating poetry resembles tuning an acoustic guitar built from slightly different wood: adjusting one string to hit a pitch accurately inevitably pulls neighboring tension slightly out of place. In the same way, when a translator preserves a poem’s strict rhyme scheme in a new language, subtle shifts in rhythm or imagery almost always ripple across the stanza.',
    questionText:
      'Which choice best describes the function of the opening clause about tuning a guitar?',
    options: [
      'It supplies a concrete analogy showing why satisfying one formal constraint in translation forces trade-offs in others.',
      'It demonstrates that ancient poets frequently performed their verses while playing stringed instruments.',
      'It proves that literal word-for-word translation preserves musical pitch better than poetic translation.',
      'It shifts the passage’s focus from literary translation to the physics of timber acoustics.',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'The guitar is a figurative comparison, not historical proof of musical performance.',
      'The text never claims literal translation preserves pitch.',
      'The passage immediately returns to poetry via "In the same way."',
    ],
    whyCorrect:
      'Pulling one string shifts neighboring strings — mirroring how preserving rhyme shifts rhythm or imagery.',
    verify: 'Check phrase "In the same way" explicitly linking guitar tuning to translation trade-offs.',
    conceptSummary: 'Analogies clarify abstract mechanisms by mapping an unfamiliar relationship onto a familiar physical one.',
    satStrategy: 'Map the two halves side by side: tuning pitch ↔ rhyme; neighboring tension ↔ rhythm/imagery.',
    mistakeExplanation: 'Treating the analogy literally as a claim about guitars or historical performance.',
  }),
  makeMcq({
    id: 'LRN-RWC-SP-VH2',
    subject: 'rw',
    domainId: 'rw_craft_structure',
    topicId: 't_rw_structure',
    skillId: 'rw_structure_purpose',
    subskill: 'Distinguishing two researchers’ underlying premises across texts',
    learnDifficulty: 'very_hard',
    passage:
      'Text 1:\nLegal scholar Martin Hayes argues that historical diaries should be judged primarily by the moral standards of their own eras, warning that condemning past authors by contemporary norms obscures how differently those individuals understood their choices.\n\nText 2:\nHistorian Amara Boateng counters that treating "era standards" as uniform erases dissenters who lived at the very same time: in nearly every period criticized today, contemporaries were already protesting the very injustices later excused as "normal for their day."',
    questionText:
      'Which choice best identifies the core point of disagreement between Hayes (Text 1) and Boateng (Text 2)?',
    options: [
      'Whether past societies held sufficiently unified moral norms to serve as a fair benchmark for evaluating historical figures.',
      'Whether historical diaries should ever be preserved inside public university archives.',
      'Whether contemporary readers are capable of reading eighteenth-century handwriting accurately.',
      'Whether modern moral standards are identical in every respect to those of ancient civilizations.',
    ],
    correctIndex: 0,
    distractorExplanations: [
      'Neither author questions archival preservation.',
      'Handwriting legibility is never discussed.',
      'Both acknowledge moral standards differ across time; they disagree on whether past eras were internally uniform.',
    ],
    whyCorrect:
      'Hayes treats an era’s moral standard as a cohesive context for judgment; Boateng attacks that very premise by pointing to contemporaneous dissenters.',
    verify: 'Text 2 quotes "era standards" directly to challenge Hayes’s assumption of uniformity.',
    conceptSummary: 'On Very Hard cross-text items, identify the hidden PREMISE the second author challenges inside the first author’s argument.',
    satStrategy: 'Find the quoted phrase in Text 2 — it usually pinpoints the exact point of contention.',
    mistakeExplanation: 'Picking a generic statement about "diaries" instead of the clash over unified era standards.',
  }),
];
