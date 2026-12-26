export type MathFoundationCategoryCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I';
export type FoundationTrack = 'math' | 'rw';

export type FoundationVisualKind =
  | 'fraction_lab'
  | 'equation_balance'
  | 'slope_explorer'
  | 'number_line'
  | 'ratio_bar'
  | 'exponent_tree'
  | 'area_model'
  | 'triangle_diagram'
  | 'data_distribution'
  | 'clause_bridge'
  | 'evidence_map'
  | 'none';

export interface FoundationWorkedExample {
  title: string;
  problem: string;
  steps: string[];
  check: string;
}

export interface FoundationPracticeQuestion {
  id: string;
  tier: 'guided' | 'standard' | 'stretch';
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface FoundationMisconception {
  wrongIdea: string;
  whyItFails: string;
  fix: string;
}

export interface FoundationCategory {
  id: string;
  code: MathFoundationCategoryCode | 'RW';
  track: FoundationTrack;
  title: string;
  subtitle: string;
  whyItMatters: string;
  accentHex: string;
  softHex: string;
  borderHex: string;
  deepTextHex: string;
  subtopics: string[];
  lessonIds: string[];
  satSkillsSupported: string[];
}

export interface FoundationLessonUnit {
  id: string;
  track: FoundationTrack;
  categoryId: string;
  categoryCode: MathFoundationCategoryCode | 'RW';
  title: string;
  shortTitle: string;
  estimatedMinutes: number;
  subtopicsCovered: string[];
  prerequisiteLessonIds: string[];
  satSkillsSupported: string[];
  linkedInteractiveLessonSkillId?: string;
  intuitiveExplanation: string;
  definitionAndMeaning: string;
  whyItWorks: string;
  visualKind: FoundationVisualKind;
  visualCaption: string;
  workedExamples: FoundationWorkedExample[];
  progressivePractice: FoundationPracticeQuestion[];
  commonMisconceptions: FoundationMisconception[];
  masteryCheck: FoundationPracticeQuestion[];
}

export interface FoundationDagEdge {
  fromId: string; // prerequisite lesson id
  toId: string;   // downstream lesson id
  reason: string;
}
