export type GearCategory = 'guitar' | 'effector';

export type GameMode = 'all' | 'guitar' | 'effector';

export type AnswerValue = 'yes' | 'probably_yes' | 'unknown' | 'probably_no' | 'no';

export type QuestionScope = 'all' | 'guitar' | 'effector';

export interface QuestionRequirement {
  featureId: string;
  /** 'yes' means current candidates likely have this feature (>0.65); 'no' means likely lack it (<0.35) */
  expected: 'yes' | 'no';
}

export type QuestionStrictness = 'absolute' | 'hard' | 'medium' | 'soft';

export interface Question {
  id: string;
  text: string;
  hint?: string;
  scope: QuestionScope;
  /** Default feature value when omitted in a GearItem's features map (usually 0) */
  defaultValue: number;
  /** Optional prerequisite conditions so questions stay contextually natural */
  requires?: QuestionRequirement[];
  /** Optional priority boost for broad opening questions */
  priority?: number;
  /** Mutually exclusive group: if user answers 'yes' to one, skip others on 1st attempt */
  exclusiveGroup?: string;
  /** Objective answerability weight (>1 = easy/objective, <1 = subjective/debatable) */
  ease?: number;
  /** Likelihood strictness: prevents subjective mismatches from killing the true target */
  strictness?: QuestionStrictness;
  /** Short badge label shown in "why the genie guessed this" summary */
  shortLabel?: string;
}

export type GearSubCategory =
  // Guitar subcategories
  | 'electric_solid'
  | 'electric_hollow'
  | 'electric_modern'
  | 'electric_radical'
  | 'acoustic'
  | 'classical'
  | 'extended_special'
  // Effector subcategories
  | 'overdrive'
  | 'distortion'
  | 'fuzz'
  | 'booster_preamp'
  | 'delay'
  | 'reverb'
  | 'modulation'
  | 'wah_filter'
  | 'pitch_octave'
  | 'dynamics_utility'
  | 'multi_amp_sim';

export interface GearItem {
  id: string;
  name: string;
  brand: string;
  category: GearCategory;
  subCategory: GearSubCategory;
  subCategoryLabel: string;
  era: string;
  priceRange: string;
  /** Primary visual color hex for SVG rendering & card styling */
  colorHex: string;
  /** Secondary accent color hex */
  accentHex: string;
  /** Visual shape key for custom SVG rendering */
  visualType:
    | 'strat'
    | 'tele'
    | 'lespaul'
    | 'sg'
    | 'hollow'
    | 'offset'
    | 'v_shape'
    | 'explorer'
    | 'headless'
    | 'superstrat'
    | 'acoustic'
    | 'classical'
    | 'compact_boss'
    | 'compact_stomp'
    | 'mini_pedal'
    | 'big_box'
    | 'round_fuzz'
    | 'klon_box'
    | 'wah_treadle'
    | 'multi_floor'
    | 'eq_slider'
    | 'rack_unit';
  description: string;
  famousUsers: string[];
  trivia: string;
  /** Feature scores from 0.0 (definitely no) to 1.0 (definitely yes) */
  features: Record<string, number>;
  /** Whether this item was taught by the user */
  isCustom?: boolean;
}

export interface AnswerRecord {
  questionId: string;
  questionText: string;
  answer: AnswerValue;
  /** Optional implied answers applied atomically by a multi-choice shortcut */
  implied?: { questionId: string; answer: AnswerValue }[];
}

export interface RankedCandidate {
  item: GearItem;
  probability: number;
}

export interface QuestionEvaluation {
  question: Question;
  informationGain: number;
  expectedYesProb: number;
}

export interface InferenceSnapshot {
  aiExcludedNames: string[];
  probabilities: Record<string, number>;
  excludedIds: string[];
  history: AnswerRecord[];
  guessAttempts: number;
}

export type InferenceStrategy = 'multi_choice' | 'info_gain' | 'top_k_duel' | 'llm_open_world';

/** 絶対一致度メトリクス（偽の確信＆収録外 OOD 検知用） */
export interface MatchDiagnostics {
  topItemId: string | null;
  /** 0.0〜1.0: 1位候補の回答との絶対一致率 */
  absoluteMatchScore: number;
  /** 1位候補に対する強い矛盾回答の数 */
  hardContradictions: number;
  /** 有効候補数 (2^Entropy) */
  effectiveCandidates: number;
  /** 収録外（OOD）と推定されるか */
  isLikelyOutOfCatalog: boolean;
  /** 現在の探索戦略 */
  strategy: InferenceStrategy;
}

export interface MultiChoiceOption {
  id: string;
  label: string;
  subLabel?: string;
  accent?: string;
  impliedAnswers: { questionId: string; answer: AnswerValue }[];
}

export interface MultiChoiceQuestion {
  id: string;
  text: string;
  hint?: string;
  options: MultiChoiceOption[];
}

export interface AiGuessRequest {
  mode: GameMode;
  history: { question: string; answer: AnswerValue }[];
  excludedNames: string[];
  topBayesCandidates: { name: string; brand: string; score: number }[];
  turnCount: number;
}

export interface AiGuessPayload {
  name: string;
  brand: string;
  category: GearCategory;
  subCategory: GearSubCategory;
  subCategoryLabel: string;
  era: string;
  priceRange: string;
  colorHex: string;
  description: string;
  famousUsers: string[];
  trivia: string;
  confidence: number;
}

export interface AiGuessResponse {
  action: 'ask' | 'guess';
  question?: string;
  hint?: string;
  guess?: AiGuessPayload;
  provider: 'cloudflare-workers-ai' | 'gemini' | 'fallback';
  reasoning?: string;
}
