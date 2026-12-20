import type {
  AnswerRecord,
  AnswerValue,
  GameMode,
  GearItem,
  InferenceSnapshot,
  Question,
  QuestionEvaluation,
  QuestionStrictness,
  RankedCandidate,
} from '../types';
import { QUESTION_MAP, QUESTIONS } from '../data/questions.ts';

/**
 * 本家アキネーター式の事前確率（人気度／メジャー度）重み
 * 超王道・定番ほど事前確率を高めに設定し、うろ覚え時に無名マニアック機へ誤爆するのを防ぐ。
 * 緩やかな傾斜（最大約5倍）に留めているため、マニアック機も特徴が一致すれば数問で逆転して100%的中する。
 */
const S_TIER_POPULAR_IDS = new Set<string>([
  // Ultra-iconic guitars
  'fender-stratocaster',
  'fender-telecaster',
  'fender-jazzmaster',
  'fender-jaguar',
  'fender-mustang',
  'gibson-les-paul-standard',
  'gibson-les-paul-custom',
  'gibson-sg-standard',
  'gibson-es-335',
  'gibson-flying-v',
  'gibson-explorer',
  'prs-custom-24',
  'prs-silver-sky',
  'ibanez-rg',
  'yamaha-pacifica',
  'martin-d28',
  'gibson-j45',
  'taylor-814ce',
  'classical-guitar',
  'extra_g_squier_strat',
  'extra_g_epiphone_lp_standard',
  'extra_g_gibson_lp_studio',
  // Ultra-iconic effectors
  'eff-ibanez-ts9',
  'eff-ibanez-ts808',
  'eff-boss-sd1',
  'eff-boss-bd2',
  'eff-boss-ds1',
  'eff-boss-mt2',
  'eff-boss-dd3',
  'eff-boss-rv6',
  'eff-boss-ce2',
  'eff-boss-ge7',
  'eff-boss-tu3',
  'eff-boss-rc5',
  'eff-boss-gt1000',
  'eff-proco-rat2',
  'eff-ehx-big-muff',
  'eff-fuzz-face',
  'eff-klon-centaur',
  'eff-fulltone-ocd',
  'eff-vemuram-jan-ray',
  'eff-xotic-ep-booster',
  'eff-mxr-carbon-copy',
  'eff-mxr-phase90',
  'eff-mxr-dyna-comp',
  'eff-ehx-small-clone',
  'eff-strymon-bigsky',
  'eff-strymon-bluesky',
  'eff-strymon-timeline',
  'eff-strymon-iridium',
  'eff-dunlop-crybaby',
  'eff-vox-v847',
  'eff-digitech-whammy',
  'eff-line6-helix',
  'eff-neural-quad-cortex',
  'eff-kemper-profiler',
  'eff-fractal-axefx3',
  'eff-zoom-ms50g',
  'eff-zoom-g1four',
  'eff-tc-ditto',
  'extra_e_boss_ds2',
  'extra_e_boss_dd8',
  'extra_e_boss_rc1',
  'extra_e_boss_me90',
  'extra_e_ibanez_ts_mini',
  'extra_e_ibanez_wh10',
  'extra_e_strymon_flint',
  'extra_e_strymon_cloudburst',
  'extra_e_korg_pitchblack',
  'extra_e_line6_hx_stomp',
  'extra_e_tc_polytune3',
  'extra_e_boss_ce2w',
  'extra_e_boss_od3',
]);

const NICHE_LOW_PRIOR_IDS = new Set<string>([
  'extra_g_gibson_moderne',
  'extra_g_teisco_spectrum5',
  'extra_g_airline_59_2p',
  'extra_g_eastwood_sidejack',
  'extra_g_hagstrom_viking',
  'extra_g_lowden_f32',
  'extra_g_collings_d2h',
  'extra_g_vigier_excalibur',
  'extra_g_caparison_horus',
  'extra_e_beetronics_swarm',
  'extra_e_eqd_data_corrupter',
  'extra_e_dod_fx69_grunge',
  'extra_e_catalinbread_sabbra',
  'extra_e_gamechanger_plus',
  'extra_e_meris_ottobit',
]);

export function getItemPriorWeight(item: GearItem): number {
  if (item.isCustom) return 1.8;
  if (S_TIER_POPULAR_IDS.has(item.id)) return 3.0;
  if (NICHE_LOW_PRIOR_IDS.has(item.id)) return 0.5;
  // Base pack items (core classics) slightly higher prior than extended niche pack
  if (!item.id.startsWith('extra_')) return 1.6;
  return 0.95;
}

/**
 * 質問厳格度別のソフト尤度テーブル
 * 人間が迷いやすい・感覚が割れやすい質問（soft）はペナルティを緩やかに抑え、
 * 2〜3問ズレても本命が落ちないようにする。
 */
function getStrictnessParams(strictness: QuestionStrictness = 'medium'): {
  yesMin: number;
  probMin: number;
} {
  switch (strictness) {
    case 'absolute':
      return { yesMin: 0.03, probMin: 0.18 };
    case 'hard':
      return { yesMin: 0.1, probMin: 0.25 };
    case 'medium':
      return { yesMin: 0.18, probMin: 0.32 };
    case 'soft':
      return { yesMin: 0.28, probMin: 0.38 };
  }
}

export function computeRawLikelihood(
  featureValue: number,
  answer: AnswerValue,
  strictness: QuestionStrictness = 'medium',
): number {
  const f = Math.max(0, Math.min(1, featureValue));
  const { yesMin, probMin } = getStrictnessParams(strictness);
  const yesSpan = 1 - 2 * yesMin;
  const probSpan = 1 - 2 * probMin;

  switch (answer) {
    case 'yes':
      return yesMin + yesSpan * f;
    case 'probably_yes':
      return probMin + probSpan * f;
    case 'unknown':
      return 0.48 + 0.04 * (1 - Math.abs(f - 0.5) * 2);
    case 'probably_no':
      return probMin + probSpan * (1 - f);
    case 'no':
      return yesMin + yesSpan * (1 - f);
  }
}

export function getFeatureValue(item: GearItem, question: Question): number {
  if (Object.prototype.hasOwnProperty.call(item.features, question.id)) {
    return item.features[question.id];
  }
  return question.defaultValue;
}

/**
 * 【重要】条件付き尤度（Conditional Likelihood）
 * scope 外のアイテム（例：エフェクター質問に対するギター）や、
 * requires 前提を満たさないアイテム（例：歪みサブ質問に対する空間系ペダル）には
 * 「いいえ」の一致ボーナスを絶対に与えず中立 (0.5) を返す。
 * これにより「いいえ」連打で別カテゴリが復活するバグを数学的に完全根絶する。
 */
export function computeItemLikelihood(
  item: GearItem,
  question: Question,
  answer: AnswerValue,
): number {
  if (question.scope === 'guitar' && item.category !== 'guitar') {
    return 0.5;
  }
  if (question.scope === 'effector' && item.category !== 'effector') {
    return 0.5;
  }

  if (question.requires && question.requires.length > 0) {
    for (const req of question.requires) {
      const reqQ = QUESTION_MAP[req.featureId];
      if (!reqQ) continue;
      const reqVal = getFeatureValue(item, reqQ);
      if (req.expected === 'yes' && reqVal < 0.35) return 0.5;
      if (req.expected === 'no' && reqVal > 0.65) return 0.5;
    }
  }

  const f = getFeatureValue(item, question);
  return computeRawLikelihood(f, answer, question.strictness ?? 'medium');
}

export function filterItemsByMode(items: GearItem[], mode: GameMode): GearItem[] {
  if (mode === 'all') return items;
  return items.filter((item) => item.category === mode);
}

export function initializeProbabilities(
  items: GearItem[],
  excludedIds: string[] = [],
): Record<string, number> {
  const excluded = new Set(excludedIds);
  const probs: Record<string, number> = {};
  let totalWeight = 0;

  for (const item of items) {
    if (excluded.has(item.id)) {
      probs[item.id] = 0;
    } else {
      const w = getItemPriorWeight(item);
      probs[item.id] = w;
      totalWeight += w;
    }
  }

  if (totalWeight > 0) {
    for (const id in probs) {
      probs[id] /= totalWeight;
    }
  }
  return probs;
}

export function normalizeProbabilities(probs: Record<string, number>): Record<string, number> {
  let total = 0;
  for (const k in probs) {
    total += probs[k];
  }
  const result: Record<string, number> = {};
  if (total <= 0) {
    const keys = Object.keys(probs);
    const u = keys.length > 0 ? 1 / keys.length : 0;
    for (const k of keys) result[k] = u;
    return result;
  }
  for (const k in probs) {
    result[k] = probs[k] / total;
  }
  return result;
}

/**
 * 1問の回答を受けて全アイテムの事後確率をベイズ更新する
 */
export function updateProbabilities(
  items: GearItem[],
  currentProbs: Record<string, number>,
  questionId: string,
  answer: AnswerValue,
  excludedIds: string[] = [],
): Record<string, number> {
  const question = QUESTION_MAP[questionId];
  if (!question) return currentProbs;

  const excluded = new Set(excludedIds);
  const nextProbs: Record<string, number> = {};
  let sum = 0;

  for (const item of items) {
    if (excluded.has(item.id)) {
      nextProbs[item.id] = 0;
      continue;
    }
    const prior = currentProbs[item.id] ?? 0;
    const likelihood = computeItemLikelihood(item, question, answer);
    const posterior = prior * likelihood;
    nextProbs[item.id] = posterior;
    sum += posterior;
  }

  if (sum <= 1e-18) {
    return initializeProbabilities(items, excludedIds);
  }

  for (const id in nextProbs) {
    nextProbs[id] /= sum;
  }
  return nextProbs;
}

export function excludeCandidate(
  currentProbs: Record<string, number>,
  candidateId: string,
): Record<string, number> {
  const next = { ...currentProbs, [candidateId]: 0 };
  return normalizeProbabilities(next);
}

export function calculateEntropy(probs: Record<string, number>): number {
  let h = 0;
  for (const id in probs) {
    const p = probs[id];
    if (p > 1e-12) {
      h -= p * Math.log2(p);
    }
  }
  return h;
}

export function getRankedCandidates(
  items: GearItem[],
  probs: Record<string, number>,
): RankedCandidate[] {
  return items
    .map((item) => ({ item, probability: probs[item.id] ?? 0 }))
    .filter((c) => c.probability > 0)
    .sort((a, b) => b.probability - a.probability);
}

/**
 * 論理的包含・矛盾スキップ表（IMPLIES_SKIP_ON_YES）
 * ある質問に「はい」または「たぶんはい」と答えた時点で、
 * 論理的に矛盾する質問（例：2000年代以降→1980年代以前）や
 * 自明・包含される質問（例：BOSS→日本発祥／米国発祥、マルチ→デジタル）を二度と出さない。
 * これらはリトライ中（2〜3回目推測）でも絶対に出題しない。
 */
const IMPLIES_SKIP_ON_YES: Record<string, string[]> = {
  // 年代（相互矛盾）
  is_modern_2000s: ['is_vintage_classic'],
  is_vintage_classic: ['is_modern_2000s'],
  // 価格帯（相互矛盾）
  is_high_end: ['is_budget_friendly'],
  is_budget_friendly: ['is_high_end'],
  // 国籍（相互矛盾）
  origin_usa: ['origin_japan', 'origin_uk_eu'],
  origin_japan: ['origin_usa', 'origin_uk_eu'],
  origin_uk_eu: ['origin_usa', 'origin_japan'],
  // ギター構造の相互矛盾・包含
  g_electric: ['g_acoustic', 'g_nylon', 'g_dreadnought', 'g_ele_aco', 'g_aco_decorative'],
  g_acoustic: ['g_electric', 'g_nylon'],
  g_nylon: ['g_electric', 'g_acoustic', 'g_dreadnought'],
  g_single_cut: ['g_double_cut'],
  g_double_cut: ['g_single_cut'],
  g_semi_hollow: ['g_full_hollow', 'g_hollow'],
  g_full_hollow: ['g_semi_hollow', 'g_hollow'],
  g_single_pu: ['g_pu_3pu'],
  g_pu_3pu: ['g_single_pu'],
  g_headless: ['g_hollow', 'g_semi_hollow', 'g_full_hollow'],
  // ギターブランド → 国籍・他ブランドは自明/矛盾
  g_brand_fender: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal'],
  g_brand_gibson: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_bolt_on', 'g_brand_fender', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal'],
  g_brand_prs: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal'],
  g_brand_ibanez: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal'],
  g_brand_yamaha: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal'],
  g_brand_martin_taylor: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_gretsch_rick', 'g_brand_boutique_metal'],
  g_brand_gretsch_rick: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_boutique_metal'],
  // エフェクター形状・ノブ数の相互矛盾
  e_simple_knobs: ['e_many_knobs'],
  e_many_knobs: ['e_simple_knobs'],
  e_form_mini: ['e_form_large_multi', 'e_unique_shape', 'e_has_treadle'],
  e_form_large_multi: ['e_form_mini'],
  e_has_treadle: ['e_form_mini'],
  e_cat_multi_amp: ['e_digital', 'e_form_mini'],
  // エフェクター・サブカテゴリの包含・矛盾
  e_sub_od: ['e_sub_fuzz'],
  e_sub_dist: ['e_sub_fuzz'],
  e_sub_fuzz: ['e_sub_od', 'e_sub_dist'],
  e_is_compressor: ['e_is_looper', 'e_has_slider_eq', 'e_is_looper_tuner_eq'],
  e_is_looper: ['e_is_compressor', 'e_has_slider_eq', 'e_is_looper_tuner_eq'],
  e_has_slider_eq: ['e_is_compressor', 'e_is_looper'],
  e_is_flanger: ['e_is_tremolo', 'e_sub_chorus_vib'],
  e_is_tremolo: ['e_is_flanger', 'e_sub_chorus_vib', 'e_sub_phase_flange'],
  e_is_autowah: ['e_has_treadle'],
  // エフェクターブランド → 国籍・他ブランドは自明/矛盾
  e_brand_boss: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_boss_pedal_switch', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique'],
  e_brand_ehx: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique'],
  e_brand_mxr_dunlop: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique'],
  e_brand_ibanez_maxon: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique'],
  e_brand_strymon: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique'],
  e_brand_zoom_korg: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_boutique'],
  e_brand_tc_digitech_line6: ['e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_zoom_korg', 'e_brand_boutique'],
};

/**
 * 質問の前提条件（scope / requires / exclusiveGroup / logicalImplications）が整合しているか確認
 */
function isQuestionEligible(
  question: Question,
  items: GearItem[],
  probs: Record<string, number>,
  mode: GameMode,
  askedIds: Set<string>,
  confirmedExclusiveGroups: Set<string>,
  logicallySkippedIds: Set<string>,
): boolean {
  if (askedIds.has(question.id)) return false;

  if (logicallySkippedIds.has(question.id)) return false;

  if (question.exclusiveGroup && confirmedExclusiveGroups.has(question.exclusiveGroup)) {
    return false;
  }

  if (mode !== 'all' && question.id === 'is_guitar') return false;

  let guitarProb = 0;
  for (const item of items) {
    if (item.category === 'guitar') {
      guitarProb += probs[item.id] ?? 0;
    }
  }
  if (question.scope === 'guitar' && guitarProb < 0.72) return false;
  if (question.scope === 'effector' && guitarProb > 0.28) return false;

  if (question.requires && question.requires.length > 0) {
    for (const req of question.requires) {
      const reqQ = QUESTION_MAP[req.featureId];
      if (!reqQ) continue;
      let expectedMass = 0;
      for (const item of items) {
        const p = probs[item.id] ?? 0;
        if (p <= 1e-6) continue;
        const val = getFeatureValue(item, reqQ);
        expectedMass += p * val;
      }
      if (req.expected === 'yes' && expectedMass < 0.62) return false;
      if (req.expected === 'no' && expectedMass > 0.38) return false;
    }
  }

  return true;
}

/**
 * 期待情報利得（Expected Information Gain）× 答えやすさ重み で最適な次の質問を選定する
 */
export function evaluateCandidateQuestions(
  items: GearItem[],
  probs: Record<string, number>,
  mode: GameMode,
  history: AnswerRecord[],
  excludedIds: string[] = [],
  relaxExclusive = false,
): QuestionEvaluation[] {
  const askedIds = new Set(history.map((h) => h.questionId));
  const confirmedExclusiveGroups = new Set<string>();
  const logicallySkippedIds = new Set<string>();

  for (const rec of history) {
    // yes / probably_yes のいずれでも包含・矛盾質問は確実にブロック（年代・価格・ノブ数・ブランド→国籍等）
    if (rec.answer === 'yes' || rec.answer === 'probably_yes') {
      const implied = IMPLIES_SKIP_ON_YES[rec.questionId];
      if (implied) {
        for (const skipId of implied) logicallySkippedIds.add(skipId);
      }
      if (!relaxExclusive) {
        const q = QUESTION_MAP[rec.questionId];
        if (q?.exclusiveGroup) {
          confirmedExclusiveGroups.add(q.exclusiveGroup);
        }
      }
    }
  }

  const currentEntropy = calculateEntropy(probs);
  const excluded = new Set(excludedIds);

  const activeItems = items.filter((it) => !excluded.has(it.id) && (probs[it.id] ?? 0) > 1e-6);
  if (activeItems.length <= 1) return [];

  const evaluations: QuestionEvaluation[] = [];

  for (const question of QUESTIONS) {
    if (
      !isQuestionEligible(
        question,
        items,
        probs,
        mode,
        askedIds,
        confirmedExclusiveGroups,
        logicallySkippedIds,
      )
    ) {
      continue;
    }

    let pYes = 0;
    let pNo = 0;

    for (const item of activeItems) {
      const p = probs[item.id] ?? 0;
      pYes += p * computeItemLikelihood(item, question, 'yes');
      pNo += p * computeItemLikelihood(item, question, 'no');
    }

    const totalBranch = pYes + pNo;
    if (totalBranch <= 1e-12) continue;

    const normPYes = pYes / totalBranch;
    const normPNo = pNo / totalBranch;

    let hYes = 0;
    let hNo = 0;

    for (const item of activeItems) {
      const p = probs[item.id] ?? 0;

      if (pYes > 1e-12) {
        const postYes = (p * computeItemLikelihood(item, question, 'yes')) / pYes;
        if (postYes > 1e-12) hYes -= postYes * Math.log2(postYes);
      }
      if (pNo > 1e-12) {
        const postNo = (p * computeItemLikelihood(item, question, 'no')) / pNo;
        if (postNo > 1e-12) hNo -= postNo * Math.log2(postNo);
      }
    }

    const expectedEntropy = normPYes * hYes + normPNo * hNo;
    const rawIG = Math.max(0, currentEntropy - expectedEntropy);

    if (rawIG < 0.002) continue;

    // 序盤（0〜5問目）は明確な大分類・見た目・ブランドを強く優先し、主観質問を終盤へ温存
    const earlyWeight =
      history.length < 5 && question.priority
        ? 1 + (question.priority - 1) * (1 - history.length / 5)
        : 1;
    const easeWeight = question.ease ?? 1.0;

    evaluations.push({
      question,
      informationGain: rawIG * earlyWeight * easeWeight,
      expectedYesProb: normPYes,
    });
  }

  evaluations.sort((a, b) => b.informationGain - a.informationGain);
  return evaluations;
}

export function selectNextQuestion(
  items: GearItem[],
  probs: Record<string, number>,
  mode: GameMode,
  history: AnswerRecord[],
  excludedIds: string[] = [],
): QuestionEvaluation | null {
  const evals = evaluateCandidateQuestions(items, probs, mode, history, excludedIds);
  return evals.length > 0 ? evals[0] : null;
}

/**
 * 魔人が「これだ！」と推測を提示すべきタイミングか判定
 */
export function shouldMakeGuess(
  ranked: RankedCandidate[],
  questionCount: number,
  guessAttempts: number,
  hasNextQuestion: boolean,
): boolean {
  if (ranked.length === 0) return false;
  if (!hasNextQuestion) return true;

  const top = ranked[0].probability;
  const second = ranked.length > 1 ? ranked[1].probability : 0;
  const ratio = second > 1e-9 ? top / second : 999;

  const minQuestions = guessAttempts === 0 ? 5 : 2;
  const maxQuestions = guessAttempts === 0 ? 18 : 24;

  if (questionCount >= maxQuestions) return true;
  if (questionCount < minQuestions && top < 0.92) return false;

  // 1位が圧倒的（確率74%以上 かつ 2位の3.0倍以上）
  if (top >= 0.74 && ratio >= 3.0) return true;
  // 10問以上聞いていて確率58%以上 かつ 2位の2.3倍以上
  if (questionCount >= 10 && top >= 0.58 && ratio >= 2.3) return true;
  // 14問以上聞いていて確率45%以上 かつ 2位の1.9倍以上
  if (questionCount >= 14 && top >= 0.45 && ratio >= 1.9) return true;

  return false;
}

/**
 * 魔人の確信度（0〜100%）を計算（UIのゲージ・表情連動用）
 */
export function computeConfidencePercent(ranked: RankedCandidate[], totalCount: number): number {
  if (ranked.length === 0 || totalCount <= 1) return 0;
  const top = ranked[0].probability;
  const base = 1 / totalCount;
  const normalized = Math.max(0, Math.min(1, (top - base) / (0.82 - base)));
  return Math.round(Math.pow(normalized, 0.72) * 100);
}

/**
 * 魔人がなぜこの機材だと推理したか、回答履歴と強く一致した特徴ラベルを抽出する
 */
export function extractInferenceReasons(gear: GearItem, history: AnswerRecord[]): string[] {
  const reasons: { label: string; score: number }[] = [];
  for (const rec of history) {
    if (rec.answer !== 'yes' && rec.answer !== 'probably_yes') continue;
    const q = QUESTION_MAP[rec.questionId];
    if (!q || !q.shortLabel || q.id === 'is_guitar') continue;
    const f = getFeatureValue(gear, q);
    if (f >= 0.6) {
      reasons.push({
        label: q.shortLabel,
        score: f * (rec.answer === 'yes' ? 1.2 : 0.9),
      });
    }
  }
  reasons.sort((a, b) => b.score - a.score);
  return reasons.slice(0, 5).map((r) => r.label);
}

/**
 * ユーザーの回答履歴から、新規登録する機材の初期特徴マップを自動推定する（学習機能）
 */
export function inferFeaturesFromHistory(
  category: 'guitar' | 'effector',
  history: AnswerRecord[],
): Record<string, number> {
  const features: Record<string, number> = {
    is_guitar: category === 'guitar' ? 1 : 0,
  };
  for (const rec of history) {
    switch (rec.answer) {
      case 'yes':
        features[rec.questionId] = 1;
        break;
      case 'probably_yes':
        features[rec.questionId] = 0.75;
        break;
      case 'unknown':
        features[rec.questionId] = 0.5;
        break;
      case 'probably_no':
        features[rec.questionId] = 0.25;
        break;
      case 'no':
        features[rec.questionId] = 0;
        break;
    }
  }
  return features;
}

export function createSnapshot(
  probabilities: Record<string, number>,
  excludedIds: string[],
  history: AnswerRecord[],
  guessAttempts: number,
): InferenceSnapshot {
  return {
    probabilities: { ...probabilities },
    excludedIds: [...excludedIds],
    history: [...history],
    guessAttempts,
  };
}
