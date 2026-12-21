import type {
  AnswerRecord,
  AnswerValue,
  GameMode,
  GearItem,
  InferenceSnapshot,
  InferenceStrategy,
  MatchDiagnostics,
  MultiChoiceOption,
  MultiChoiceQuestion,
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
  'yamaha-c40',
  'extra_g_squier_strat',
  'extra_g_epiphone_lp_standard',
  'extra_g_gibson_lp_studio',
  'extra_g_fender_tele_50s',
  'extra_g_fender_tele_60s',
  'extra_g_fender_strat_50s',
  'extra_g_fender_strat_60s',
  'extra_g_fender_strat_70s',
  'extra_g_yamaha_pacifica_612',
  'extra_g_yamaha_pacifica_611',
  'extra_g_gibson_lp_standard_60s',
  'extra_g_gibson_sg_61',
  'extra_g_prs_se_custom_24',
  'extra_g_squier_tele',
  'extra_g_epiphone_sg_standard',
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
  // Japan ultra-staple effectors
  'jp_e_boss_gt1',
  'jp_e_boss_ms3',
  'jp_e_boss_bd2w',
  'jp_e_zoom_ms70cdr',
  'jp_e_digitech_drop',
  'jp_e_xotic_rc_booster',
  'jp_e_xotic_sp_comp',
  'jp_e_xotic_sl_drive',
  'jp_e_vemuram_myriad_fuzz',
  'jp_e_limetone_jackal',
  'jp_e_limetone_focus',
  'jp_e_madprof_shod',
  'jp_e_maxon_od808',
  'jp_e_maxon_sd9',
  'jp_e_ehx_nano_bigmuff',
  // Expansion staples (500-gear catalog)
  'exp_g_fender_strat_hss',
  'exp_g_epiphone_lp_custom',
  'exp_g_yamaha_pacifica_012',
  'exp_g_martin_lx1',
  'exp_g_taylor_214ce',
  'exp_e_boss_gx100',
  'exp_e_boss_gt1000core',
  'exp_e_fender_tone_master_pro',
  'exp_e_neural_nano_cortex',
  'exp_e_ik_tonex_one',
  'exp_e_limetone_jackal_midnight',
  'exp_e_vemuram_butter_machine',
  'exp_e_ehx_green_russian',
  'exp_e_mxr_duke_of_tone',
  'exp_e_dunlop_crybaby_mini',
  // New-gen JP boutique staples (540-gear catalog)
  'jpb_e_petla_noa',
  'jpb_e_petla_ive',
  'jpb_e_yos_smoggy',
  'jpb_e_virtues_lander',
  'jpb_e_virtues_stella',
  'jpb_e_cult_ray',
  'jpb_e_vemuram_tsv808',
  'jpb_g_saito_s622',
  'jpb_g_black_smoker_sigma',
  'jpb_g_freedom_hydra',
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

function isItemInQuestionDomain(item: GearItem, question: Question): boolean {
  if (question.scope === 'guitar' && item.category !== 'guitar') {
    return false;
  }
  if (question.scope === 'effector' && item.category !== 'effector') {
    return false;
  }

  if (question.requires && question.requires.length > 0) {
    for (const req of question.requires) {
      const reqQ = QUESTION_MAP[req.featureId];
      if (!reqQ) continue;
      const reqVal = getFeatureValue(item, reqQ);
      if (req.expected === 'yes' && reqVal < 0.35) return false;
      if (req.expected === 'no' && reqVal > 0.65) return false;
    }
  }

  return true;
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
  if (!isItemInQuestionDomain(item, question)) {
    return 0.5;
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
  popularityBoost?: Record<string, number>,
): Record<string, number> {
  const excluded = new Set(excludedIds);
  const probs: Record<string, number> = {};
  let totalWeight = 0;

  for (const item of items) {
    if (excluded.has(item.id)) {
      probs[item.id] = 0;
    } else {
      const rawBoost = popularityBoost?.[item.id];
      const boost =
        typeof rawBoost === 'number' && Number.isFinite(rawBoost)
          ? Math.max(0.5, Math.min(3.0, rawBoost))
          : 1;
      const w = getItemPriorWeight(item) * boost;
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
  is_modern_2000s: ['is_vintage_classic', 'g_50s_vintage_spec', 'g_60s_slim_spec', 'g_70s_large_head_spec'],
  is_vintage_classic: ['is_modern_2000s'],
  g_50s_vintage_spec: ['g_60s_slim_spec', 'g_70s_large_head_spec', 'is_modern_2000s'],
  g_60s_slim_spec: ['g_50s_vintage_spec', 'g_70s_large_head_spec', 'is_modern_2000s'],
  g_70s_large_head_spec: ['g_50s_vintage_spec', 'g_60s_slim_spec', 'is_modern_2000s'],
  // 指板（相互矛盾）
  g_maple_fingerboard: ['g_rosewood_fingerboard'],
  g_rosewood_fingerboard: ['g_maple_fingerboard'],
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
  g_brand_fender: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal', 'g_brand_jp_boutique'],
  g_brand_gibson: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_bolt_on', 'g_brand_fender', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal', 'g_brand_jp_boutique'],
  g_brand_prs: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal', 'g_brand_jp_boutique'],
  g_brand_ibanez: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal', 'g_brand_jp_boutique'],
  g_brand_yamaha: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal', 'g_brand_jp_boutique'],
  g_brand_martin_taylor: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_gretsch_rick', 'g_brand_boutique_metal', 'g_brand_jp_boutique'],
  g_brand_gretsch_rick: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_boutique_metal', 'g_brand_jp_boutique'],
  g_brand_jp_boutique: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'g_brand_fender', 'g_brand_gibson', 'g_brand_prs', 'g_brand_ibanez', 'g_brand_yamaha', 'g_brand_martin_taylor', 'g_brand_gretsch_rick', 'g_brand_boutique_metal'],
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
  e_brand_boss: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_boss_pedal_switch', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique', 'e_brand_jp_boutique'],
  e_brand_ehx: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique', 'e_brand_jp_boutique'],
  e_brand_mxr_dunlop: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique', 'e_brand_jp_boutique'],
  e_brand_ibanez_maxon: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique', 'e_brand_jp_boutique'],
  e_brand_strymon: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique', 'e_brand_jp_boutique'],
  e_brand_zoom_korg: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_boutique', 'e_brand_jp_boutique'],
  e_brand_tc_digitech_line6: ['e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_zoom_korg', 'e_brand_boutique', 'e_brand_jp_boutique'],
  e_brand_jp_boutique: ['origin_usa', 'origin_japan', 'origin_uk_eu', 'e_brand_boss', 'e_brand_ehx', 'e_brand_mxr_dunlop', 'e_brand_ibanez_maxon', 'e_brand_strymon', 'e_brand_tc_digitech_line6', 'e_brand_zoom_korg', 'e_brand_boutique'],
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

const OPENING_GUITAR_MULTI_CHOICE: MultiChoiceQuestion = {
  id: 'opening_guitar_type',
  text: '思い浮かべているギターはどのタイプですか？',
  hint: '最初に大分類を選ぶと一気に絞り込めます（迷ったら「わからない／迷う」でOK）',
  options: [
    {
      id: 'guitar_solid',
      label: 'エレキ・ソリッド',
      subLabel: 'ストラト / テレキャス / レスポール / SG 等',
      accent: '#f59e0b',
      impliedAnswers: [
        { questionId: 'g_electric', answer: 'yes' },
        { questionId: 'g_hollow', answer: 'no' },
        { questionId: 'g_pointy_radical', answer: 'probably_no' },
        { questionId: 'g_headless', answer: 'no' },
      ],
    },
    {
      id: 'guitar_hollow',
      label: 'セミアコ・フルアコ',
      subLabel: 'ES-335 / ES-175 / Gretsch 等',
      accent: '#d97706',
      impliedAnswers: [
        { questionId: 'g_electric', answer: 'yes' },
        { questionId: 'g_hollow', answer: 'yes' },
      ],
    },
    {
      id: 'guitar_radical',
      label: '変形・ヘッドレス・多弦',
      subLabel: 'V / Explorer / Strandberg / 7弦・12弦 等',
      accent: '#ef4444',
      impliedAnswers: [
        { questionId: 'g_electric', answer: 'yes' },
        { questionId: 'g_hollow', answer: 'probably_no' },
      ],
    },
    {
      id: 'guitar_acoustic',
      label: 'アコギ（スチール弦）',
      subLabel: 'Martin / Gibson J-45 / Taylor / エレアコ 等',
      accent: '#10b981',
      impliedAnswers: [
        { questionId: 'g_electric', answer: 'no' },
        { questionId: 'g_acoustic', answer: 'yes' },
        { questionId: 'g_nylon', answer: 'no' },
      ],
    },
    {
      id: 'guitar_classical',
      label: 'クラシック・ガット弦',
      subLabel: 'ナイロン弦・フラメンコ系',
      accent: '#06b6d4',
      impliedAnswers: [
        { questionId: 'g_electric', answer: 'no' },
        { questionId: 'g_acoustic', answer: 'no' },
        { questionId: 'g_nylon', answer: 'yes' },
      ],
    },
    {
      id: 'guitar_unknown',
      label: 'わからない／迷う',
      subLabel: '通常の質問で進める',
      accent: '#64748b',
      impliedAnswers: [],
    },
  ],
};

const OPENING_EFFECTOR_MULTI_CHOICE: MultiChoiceQuestion = {
  id: 'opening_effector_type',
  text: '思い浮かべているエフェクターはどの系統ですか？',
  hint: '最初に系統を選ぶと一気に絞り込めます（複合機や迷う場合は「わからない／迷う」でOK）',
  options: [
    {
      id: 'eff_drive',
      label: '歪み系',
      subLabel: 'OD / DIST / ファズ / ブースター',
      accent: '#f97316',
      impliedAnswers: [{ questionId: 'e_cat_drive', answer: 'yes' }],
    },
    {
      id: 'eff_spatial',
      label: '空間系',
      subLabel: 'ディレイ / リバーブ / エコー',
      accent: '#3b82f6',
      impliedAnswers: [
        { questionId: 'e_cat_drive', answer: 'no' },
        { questionId: 'e_cat_spatial', answer: 'yes' },
      ],
    },
    {
      id: 'eff_mod',
      label: 'モジュレーション系',
      subLabel: 'コーラス / フェイザー / トレモロ 等',
      accent: '#8b5cf6',
      impliedAnswers: [
        { questionId: 'e_cat_drive', answer: 'no' },
        { questionId: 'e_cat_spatial', answer: 'no' },
        { questionId: 'e_cat_mod', answer: 'yes' },
      ],
    },
    {
      id: 'eff_wah_pitch',
      label: 'ワウ・ピッチ・シンセ系',
      subLabel: 'ワウ / ワーミー / オクターバー / シンセ',
      accent: '#ec4899',
      impliedAnswers: [
        { questionId: 'e_cat_drive', answer: 'no' },
        { questionId: 'e_cat_spatial', answer: 'no' },
        { questionId: 'e_cat_mod', answer: 'no' },
        { questionId: 'e_cat_dynamics_util', answer: 'no' },
        { questionId: 'e_cat_multi_amp', answer: 'no' },
      ],
    },
    {
      id: 'eff_dynamics_util',
      label: '補助・ダイナミクス系',
      subLabel: 'コンプ / EQ / チューナー / ルーパー 等',
      accent: '#10b981',
      impliedAnswers: [
        { questionId: 'e_cat_drive', answer: 'no' },
        { questionId: 'e_cat_spatial', answer: 'no' },
        { questionId: 'e_cat_mod', answer: 'no' },
        { questionId: 'e_cat_dynamics_util', answer: 'yes' },
      ],
    },
    {
      id: 'eff_multi_amp',
      label: 'マルチ・アンシミュ',
      subLabel: 'マルチエフェクター / モデラー / プロファイラー',
      accent: '#eab308',
      impliedAnswers: [{ questionId: 'e_cat_multi_amp', answer: 'yes' }],
    },
    {
      id: 'eff_unknown',
      label: 'わからない／迷う',
      subLabel: '通常の質問で進める',
      accent: '#64748b',
      impliedAnswers: [],
    },
  ],
};

/**
 * 序盤の1問多択ショートカット（線形探索の撲滅）
 */
export function getOpeningMultiChoice(
  mode: GameMode,
  history: AnswerRecord[],
  _probabilities: Record<string, number>,
  _items: GearItem[],
): MultiChoiceQuestion | null {
  const answeredGuitarOpening = history.some((h) => h.questionId === 'opening_guitar_type');
  const answeredEffectorOpening = history.some((h) => h.questionId === 'opening_effector_type');

  if (
    !answeredGuitarOpening &&
    ((mode === 'guitar' && history.length === 0) ||
      (mode === 'all' &&
        history.some(
          (h) => h.questionId === 'is_guitar' && (h.answer === 'yes' || h.answer === 'probably_yes'),
        )))
  ) {
    return OPENING_GUITAR_MULTI_CHOICE;
  }

  if (
    !answeredEffectorOpening &&
    ((mode === 'effector' && history.length === 0) ||
      (mode === 'all' &&
        history.some(
          (h) => h.questionId === 'is_guitar' && (h.answer === 'no' || h.answer === 'probably_no'),
        )))
  ) {
    return OPENING_EFFECTOR_MULTI_CHOICE;
  }

  return null;
}

/**
 * 多択ショートカットの選択結果を原子的にベイズ更新し、Undoしやすい1件の履歴レコードとして返す
 */
export function applyMultiChoiceOption(
  items: GearItem[],
  probabilities: Record<string, number>,
  mcQuestion: MultiChoiceQuestion,
  option: MultiChoiceOption,
  history: AnswerRecord[],
  excludedIds: string[] = [],
): { nextProbs: Record<string, number>; nextHistory: AnswerRecord[] } {
  let nextProbs = probabilities;
  for (const imp of option.impliedAnswers) {
    nextProbs = updateProbabilities(items, nextProbs, imp.questionId, imp.answer, excludedIds);
  }
  const record: AnswerRecord = {
    questionId: mcQuestion.id,
    questionText: mcQuestion.text,
    answer: option.impliedAnswers.length > 0 ? 'yes' : 'unknown',
    implied: option.impliedAnswers.map((imp) => ({ ...imp })),
  };
  return {
    nextProbs,
    nextHistory: [...history, record],
  };
}

/**
 * history の各レコード（および多択ショートカットの implied）を展開する
 */
function expandAnswerRecords(
  history: AnswerRecord[],
): Array<{ questionId: string; answer: AnswerValue }> {
  const expanded: Array<{ questionId: string; answer: AnswerValue }> = [];
  for (const rec of history) {
    if (rec.implied && rec.implied.length > 0) {
      for (const imp of rec.implied) {
        expanded.push({ questionId: imp.questionId, answer: imp.answer });
      }
    } else if (!rec.implied) {
      expanded.push({ questionId: rec.questionId, answer: rec.answer });
    }
  }
  return expanded;
}

/**
 * 絶対一致度メトリクスを計算し、偽の確信・収録外（OOD）および探索戦略を判定する
 */
export function computeMatchDiagnostics(
  items: GearItem[],
  probabilities: Record<string, number>,
  history: AnswerRecord[],
  guessAttempts: number,
): MatchDiagnostics {
  const ranked = getRankedCandidates(items, probabilities);
  const topCandidate = ranked[0];
  const effectiveCandidates = Math.pow(2, calculateEntropy(probabilities));

  if (!topCandidate) {
    return {
      topItemId: null,
      absoluteMatchScore: 0,
      hardContradictions: 0,
      effectiveCandidates: 0,
      isLikelyOutOfCatalog: guessAttempts >= 2,
      strategy: guessAttempts >= 2 ? 'llm_open_world' : 'info_gain',
    };
  }

  const topItem = topCandidate.item;
  const topProb = topCandidate.probability;
  const expanded = expandAnswerRecords(history);

  let scoreSum = 0;
  let scoreCount = 0;
  let hardContradictions = 0;

  for (const entry of expanded) {
    if (entry.answer === 'unknown') continue;
    const q = QUESTION_MAP[entry.questionId];
    if (!q) continue;
    if (!isItemInQuestionDomain(topItem, q)) continue;

    const strictness = q.strictness ?? 'medium';
    const { yesMin, probMin } = getStrictnessParams(strictness);
    const actual = computeItemLikelihood(topItem, q, entry.answer);
    const minL = entry.answer === 'yes' || entry.answer === 'no' ? yesMin : probMin;
    const maxL = 1 - minL;
    const normalized = Math.max(0, Math.min(1, (actual - minL) / Math.max(1e-6, maxL - minL)));

    scoreSum += normalized;
    scoreCount += 1;

    if (
      (strictness === 'absolute' || strictness === 'hard' || strictness === 'medium') &&
      (entry.answer === 'yes' || entry.answer === 'no') &&
      normalized < 0.25
    ) {
      hardContradictions += 1;
    }
  }

  const absoluteMatchScore = scoreCount > 0 ? Number((scoreSum / scoreCount).toFixed(3)) : 1;
  const isLikelyOutOfCatalog =
    (history.length >= 6 && (absoluteMatchScore < 0.58 || hardContradictions >= 2)) ||
    guessAttempts >= 2;

  const strategy: InferenceStrategy = isLikelyOutOfCatalog
    ? 'llm_open_world'
    : effectiveCandidates <= 5.5 && topProb < 0.78 && history.length >= 4
      ? 'top_k_duel'
      : 'info_gain';

  return {
    topItemId: topItem.id,
    absoluteMatchScore,
    hardContradictions,
    effectiveCandidates: Number(effectiveCandidates.toFixed(2)),
    isLikelyOutOfCatalog,
    strategy,
  };
}

/**
 * 期待情報利得（Expected Information Gain）× 答えやすさ重み × 実測unknown率 で最適な次の質問を選定する
 */
export function evaluateCandidateQuestions(
  items: GearItem[],
  probs: Record<string, number>,
  mode: GameMode,
  history: AnswerRecord[],
  excludedIds: string[] = [],
  relaxExclusive = false,
  options?: { unknownRates?: Record<string, number> },
): QuestionEvaluation[] {
  const askedIds = new Set<string>();
  const confirmedExclusiveGroups = new Set<string>();
  const logicallySkippedIds = new Set<string>();

  for (const rec of history) {
    askedIds.add(rec.questionId);
  }

  for (const entry of expandAnswerRecords(history)) {
    askedIds.add(entry.questionId);
    // yes / probably_yes のいずれでも包含・矛盾質問は確実にブロック（年代・価格・ノブ数・ブランド→国籍等）
    if (entry.answer === 'yes' || entry.answer === 'probably_yes') {
      const implied = IMPLIES_SKIP_ON_YES[entry.questionId];
      if (implied) {
        for (const skipId of implied) logicallySkippedIds.add(skipId);
      }
      if (!relaxExclusive) {
        const q = QUESTION_MAP[entry.questionId];
        if (q?.exclusiveGroup) {
          confirmedExclusiveGroups.add(q.exclusiveGroup);
        }
      }
    }
  }

  const currentEntropy = calculateEntropy(probs);
  const effectiveCandidates = Math.pow(2, currentEntropy);
  const isTopKDuel = effectiveCandidates <= 5.5 && history.length >= 4;
  const excluded = new Set(excludedIds);

  const activeItems = items.filter((it) => !excluded.has(it.id) && (probs[it.id] ?? 0) > 1e-6);
  if (activeItems.length <= 1) return [];

  const top3 = isTopKDuel
    ? [...activeItems].sort((a, b) => (probs[b.id] ?? 0) - (probs[a.id] ?? 0)).slice(0, 3)
    : [];

  const evaluations: QuestionEvaluation[] = [];
  const japan = history.find(h => h.questionId === 'detail_mij')?.answer;
  const mexico = history.find(h => h.questionId === 'detail_mexico')?.answer;
  const sixScrew = history.find(h => h.questionId === 'detail_screws')?.answer;
  const answered = new Set(history.filter(h => h.answer !== 'unknown').map(h => h.questionId));
  const previous = QUESTION_MAP[history.at(-1)?.questionId ?? ''];
  const leader = activeItems.reduce((a,b) => probs[a.id] > probs[b.id] ? a : b);
  for (const question of QUESTIONS) {
    if (question.id === 'g_pu_humbucker' && answered.has('detail_bridge')) continue;
    if (sixScrew === 'no' && question.exclusiveGroup === 'guitar_decade_spec' && !relaxExclusive) continue;
    if (question.id === 'g_nylon' && answered.has('detail_nylon')) continue;
    if (question.id.startsWith('detail_')) {
      if (question.id === 'detail_mij' && mexico === 'yes') continue;
      if (question.id === 'detail_mexico' && japan === 'yes') continue;
      if (!(question.id in leader.features)) continue;
      if (question.id === 'detail_mij') {
        if (!history.some(h => h.questionId === 'g_brand_fender' && h.answer.includes('yes')) && probs[leader.id] < 0.15) continue;
      } else if (probs[leader.id] < 0.08) continue;
      if (question.id === 'detail_bridge' && answered.has('g_pu_humbucker')) continue;
      if (question.id === 'detail_nylon' && askedIds.has('g_nylon')) continue;
    }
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

    let top3Separation = 0;
    if (isTopKDuel && top3.length >= 2) {
      let sepSum = 0;
      let pairWeightSum = 0;
      for (let i = 0; i < top3.length; i++) {
        for (let j = i + 1; j < top3.length; j++) {
          const w = (probs[top3[i].id] ?? 0) * (probs[top3[j].id] ?? 0);
          if (w <= 1e-12) continue;
          const lA = computeItemLikelihood(top3[i], question, 'yes');
          const lB = computeItemLikelihood(top3[j], question, 'yes');
          sepSum += w * Math.abs(lA - lB);
          pairWeightSum += w;
        }
      }
      if (pairWeightSum > 1e-12) {
        top3Separation = sepSum / pairWeightSum;
      }
    }

    if (rawIG < 0.002 && (!isTopKDuel || top3Separation < 0.05)) continue;

    const baseIG = isTopKDuel ? 0.45 * rawIG + 0.55 * top3Separation : rawIG;

    // 序盤は大分類を優先しつつ、情報利得の高い質問が埋もれないよう重みを抑える
    const earlyWeight =
      history.length < 5 && question.priority
        ? 1 + 0.25 * (question.priority - 1) * (1 - history.length / 5)
        : 1;
    const easeWeight = Math.sqrt(question.ease ?? 1.0);
    const unknownFactor = 1 - Math.min(0.65, (options?.unknownRates?.[question.id] ?? 0) * 0.75);

    // Avoid runs of brand/era guesses and prefer observable traits to genre associations.
    const repeatWeight = question.exclusiveGroup && question.exclusiveGroup === previous?.exclusiveGroup ? 0.55 : 1;
    const genreWeight = question.id.startsWith('used_by_') ? 0.65 : 1;
    const detailWeight = question.id === 'detail_screws' ? 1.9 : question.id.startsWith('detail_') ? 1.45 : 1;
    evaluations.push({
      question,
      informationGain: baseIG * earlyWeight * easeWeight * unknownFactor * repeatWeight * genreWeight * detailWeight,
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
  options?: { unknownRates?: Record<string, number> },
): QuestionEvaluation | null {
  const evals = evaluateCandidateQuestions(items, probs, mode, history, excludedIds, false, options);
  return evals.length > 0 ? evals[0] : null;
}

/**
 * AMP-9000が「これだ！」と推測を提示すべきタイミングか判定
 */
export function shouldMakeGuess(
  ranked: RankedCandidate[],
  questionCount: number,
  guessAttempts: number,
  hasNextQuestion: boolean,
  diagnostics?: MatchDiagnostics,
): boolean {
  if (ranked.length === 0) return false;
  if (!hasNextQuestion) return true;
  if (diagnostics?.isLikelyOutOfCatalog && questionCount < 16) return false;

  const top = ranked[0].probability;
  const second = ranked.length > 1 ? ranked[1].probability : 0;
  const ratio = second > 1e-9 ? top / second : 999;

  const minQuestions = guessAttempts === 0 ? 5 : 2;
  const maxQuestions = guessAttempts === 0 ? 18 : 24;

  if (questionCount >= maxQuestions) return true;
  if (questionCount < minQuestions && top < 0.92) return false;

  // 先頭候補が過半数を占め、次点に十分な差があれば早めに推理する。
  if (top >= 0.55 && ratio >= 2.3) return true;
  if (questionCount >= 10 && top >= 0.45 && ratio >= 1.9) return true;

  return false;
}

/**
 * AMP-9000の確信度（0〜100%）を計算（UIのゲージ・表情連動用）
 */
export function computeConfidencePercent(ranked: RankedCandidate[], totalCount: number): number {
  if (ranked.length === 0 || totalCount <= 1) return 0;
  const top = ranked[0].probability;
  const base = 1 / totalCount;
  const normalized = Math.max(0, Math.min(1, (top - base) / (0.82 - base)));
  return Math.round(Math.pow(normalized, 0.72) * 100);
}

/**
 * AMP-9000がなぜこの機材だと推理したか、回答履歴と強く一致した特徴ラベルを抽出する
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
  aiExcludedNames: string[],
): InferenceSnapshot {
  return {
    aiExcludedNames: [...aiExcludedNames],
    probabilities: { ...probabilities },
    excludedIds: [...excludedIds],
    history: [...history],
    guessAttempts,
  };
}

export const MAX_GUESS_ATTEMPTS = 3;

export function decideTurn(
  items: GearItem[], probs: Record<string, number>, mode: GameMode,
  history: AnswerRecord[], excluded: string[], attempts: number,
  unknownRates: Record<string, number> = {}, afterMiss = false,
) {
  const ranked = getRankedCandidates(items, probs);
  if (!ranked.length || attempts >= MAX_GUESS_ATTEMPTS) return { action: 'end' } as const;
  const questions = evaluateCandidateQuestions(items, probs, mode, history, excluded,
    attempts > 0, { unknownRates });
  const diagnostics = computeMatchDiagnostics(items, probs, history, attempts);
  if (!questions.length || (!afterMiss && shouldMakeGuess(
    ranked, history.length, attempts, true, diagnostics,
  ))) return { action: 'guess', item: ranked[0].item } as const;
  return { action: 'ask', question: questions[0].question } as const;
}
