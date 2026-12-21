import type { GearItem, Question } from '../types';
import { JAPAN_QUESTIONS } from './fenderJapan.ts';

export const DETAIL_QUESTIONS: Question[] = [
  ...JAPAN_QUESTIONS,
  {
    id: 'detail_screws',
    text: 'ブリッジの前縁を固定するネジは、横に6本並んでいますか？',
    shortLabel: '6点支持ブリッジ',
    hint: '太い支柱が左右に1本ずつなら「いいえ」。弦ごとのサドルのネジは数えません。',
    scope: 'guitar',
    defaultValue: 0.5,
    strictness: 'hard',
    ease: 1.35,
  },
  {
    id: 'detail_mexico',
    text: 'ヘッド裏などに「Made in Mexico」とありますか？',
    shortLabel: 'メキシコ製',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_push',
    text: 'トーンノブを押し込むプッシュ・プッシュスイッチ付きですか？',
    shortLabel: 'プッシュ・プッシュ',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_noiseless',
    text: '純正ピックアップに「Noiseless」の表記がありますか？',
    shortLabel: 'Noiseless',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_rolled',
    text: '工場出荷時から指板の縁を丸めたロールドエッジ仕様ですか？',
    shortLabel: 'ロールドエッジ',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_bridge',
    text: 'リアのピックアップは2列のハムバッカー（HSS構成）ですか？',
    shortLabel: 'リアハム',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_cunife',
    text: '復刻されたCuNiFeマグネットのワイドレンジPUを搭載していますか？',
    shortLabel: 'CuNiFe',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_nylon',
    text: 'サイレントギターの弦はナイロンですか？',
    shortLabel: 'ナイロン弦',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_st',
    text: 'ボディは両側がえぐれたST型ですか？',
    shortLabel: 'ST型',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_p90',
    text: 'P-90タイプを3基搭載していますか？',
    shortLabel: 'P-90 × 3',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_cv',
    text: 'ペグは弦の先を軸の上から差し込むヴィンテージ式ですか？',
    shortLabel: 'ヴィンテージ式ペグ',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_pac',
    text: 'ヘッド裏に「Made in Japan」の表記がありますか？',
    shortLabel: '日本製',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_tree',
    text: '指板に蔓と葉が伸びるツリー・オブ・ライフのインレイがありますか？',
    shortLabel: 'ツリーインレイ',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_grx',
    text: '指板は22フレット仕様ですか？',
    shortLabel: '22フレット',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_goldguard',
    text: '純正ピックガードは金色のアルミ製ですか？',
    shortLabel: '金色のピックガード',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_mustang',
    text: 'ブリッジの後ろにビブラートアーム用のユニットがありますか？',
    shortLabel: 'ビブラート',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_zebra',
    text: '工場出荷時に白黒2色のゼブラ柄のピックアップが見えていますか？',
    shortLabel: 'ゼブラPU',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_faded',
    text: 'ピックアップは金属カバーがなく、黒いコイルが露出していますか？',
    shortLabel: 'オープンコイル',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_muse',
    text: 'ノブを引くとピックアップをシングルに切り替えられますか？',
    shortLabel: 'コイルスプリット',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_fan',
    text: '低音弦側ほど長くなるようフレットが扇状に並びますか？',
    shortLabel: 'ファンフレット',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_ssh',
    text: 'フロントはシングルコイル（SSH配列）ですか？',
    shortLabel: 'SSH',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_hh',
    text: '中央にピックアップがなくハムバッカー2基ですか？',
    shortLabel: 'HH',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_lx',
    text: '出荷時からピックアップが内蔵されていますか？',
    shortLabel: 'PU内蔵',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_small',
    text: '胴はドレッドノートより小ぶりなフォーク・コンサートサイズですか？',
    shortLabel: '小型ボディ',
    scope: 'guitar',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
  {
    id: 'detail_plastic',
    text: 'ワウの筐体は金属ではなく樹脂製ですか？',
    shortLabel: '樹脂筐体',
    scope: 'effector',
    strictness: 'hard',
    defaultValue: 0.5,
    ease: 1.3,
  },
];

const details: Record<string, Record<string, number>> = {
  extra_g_fender_strat_70s: {
    detail_screws: 1,
    detail_mexico: 0,
    detail_bridge: 0,
    detail_push: 0,
    detail_noiseless: 0,
  },
  extra_g_fender_strat_60s: {
    detail_screws: 1,
    detail_mexico: 0,
    detail_bridge: 0,
    detail_push: 0,
    detail_noiseless: 0,
  },
  extra_g_fender_strat_50s: {
    detail_screws: 1,
    detail_mexico: 0,
    detail_bridge: 0,
    detail_push: 0,
    detail_noiseless: 0,
  },
  exp_g_fender_player_strat: {
    detail_mexico: 1,
    detail_rolled: 0,
    detail_screws: 0,
    detail_bridge: 0,
  },
  exp_g_fender_player_tele: {
    detail_mexico: 1,
    detail_rolled: 0,
  },
  'player-hss': {
    detail_mexico: 1,
    detail_rolled: 0,
    detail_screws: 0,
    detail_bridge: 1,
  },
  'player-ii-sss': {
    detail_mexico: 1,
    detail_rolled: 1,
    detail_screws: 0,
    detail_bridge: 0,
  },
  'player-ii-hss': {
    detail_mexico: 1,
    detail_rolled: 1,
    detail_screws: 0,
    detail_bridge: 1,
  },
  'player-ii-tele': {
    detail_mexico: 1,
    detail_rolled: 1,
  },
  'fender-stratocaster': {
    detail_mexico: 0,
    detail_push: 1,
    detail_noiseless: 0,
    detail_screws: 0,
    detail_bridge: 0,
  },
  'fender-telecaster': {
    detail_mexico: 0,
    detail_push: 1,
    detail_noiseless: 0,
  },
  exp_g_fender_strat_hss: {
    detail_mexico: 0,
    detail_push: 1,
    detail_noiseless: 0,
    detail_screws: 0,
    detail_bridge: 1,
  },
  exp_g_fender_strat_ultra: {
    detail_mexico: 0,
    detail_push: 0,
    detail_noiseless: 1,
    detail_screws: 0,
    detail_bridge: 0,
  },
  exp_g_fender_tele_ultra: {
    detail_mexico: 0,
    detail_push: 0,
    detail_noiseless: 1,
  },
  'std-strat-2012': {
    detail_mexico: 0,
    detail_push: 0,
    detail_noiseless: 0,
    detail_screws: 0,
    detail_bridge: 0,
  },
  'std-tele-2012': {
    detail_mexico: 0,
    detail_push: 0,
    detail_noiseless: 0,
  },
  'fender-avii-72-thinline': {
    detail_cunife: 1,
  },
  exp_g_fender_tele_thinline_72: {
    detail_cunife: 0,
  },
  slg200n: {
    detail_nylon: 1,
  },
  'yamaha-slg200': {
    detail_nylon: 0,
  },
  'g-studio': {
    detail_st: 1,
  },
  extra_g_bacchus_handmade: {
    detail_st: 0,
  },
  'jetstream-390': {
    detail_p90: 1,
  },
  extra_g_reverend_charger: {
    detail_p90: 0,
  },
  'cv-strat-60': {
    detail_cv: 1,
  },
  extra_g_squier_tele: {
    detail_cv: 1,
  },
  extra_g_squier_strat: {
    detail_cv: 0,
  },
  'affinity-tele': {
    detail_cv: 0,
  },
  extra_g_yamaha_pacifica_pro: {
    detail_pac: 1,
  },
  pacs12m: {
    detail_pac: 0,
  },
  'rg-jcustom': {
    detail_tree: 1,
  },
  extra_g_ibanez_rg_prestige: {
    detail_tree: 0,
  },
  grx70qa: {
    detail_grx: 1,
  },
  extra_g_ibanez_gio: {
    detail_grx: 0,
  },
  'j-mascis': {
    detail_goldguard: 1,
  },
  exp_g_squier_jazzmaster: {
    detail_goldguard: 0,
  },
  'cv-mustang': {
    detail_mustang: 1,
  },
  exp_g_squier_mustang: {
    detail_mustang: 0,
  },
  'lp-classic': {
    detail_zebra: 1,
  },
  exp_g_gibson_lp_traditional: {
    detail_zebra: 0,
  },
  'lp-faded': {
    detail_faded: 1,
  },
  exp_g_gibson_lp_tribute: {
    detail_faded: 0,
  },
  'sg-muse': {
    detail_muse: 1,
  },
  exp_g_epiphone_sg_custom: {
    detail_muse: 0,
  },
  rgd71alms: {
    detail_fan: 1,
  },
  exp_g_ibanez_rg8: {
    detail_fan: 0,
  },
  'bh-1-std': {
    detail_ssh: 1,
  },
  exp_g_schecter_bh1: {
    detail_ssh: 0,
  },
  'dk24-hh': {
    detail_hh: 1,
  },
  exp_g_charvel_dk24: {
    detail_hh: 0,
  },
  exp_g_martin_lx1: {
    detail_lx: 1,
  },
  lx1: {
    detail_lx: 0,
  },
  fs5: {
    detail_small: 1,
  },
  'hf-415': {
    detail_small: 1,
  },
  exp_g_yamaha_fg5: {
    detail_small: 0,
  },
  exp_g_headway_hd: {
    detail_small: 0,
  },
  'wh10-v1': {
    detail_plastic: 1,
  },
  extra_e_ibanez_wh10: {
    detail_plastic: 0,
  },
};

const variants: Array<
  Pick<GearItem, 'id' | 'name' | 'description' | 'features'> & { baseId: string }
> = [
  {
    baseId: 'fender-stratocaster',
    id: 'std-strat-2012',
    name: 'Fender American Standard Stratocaster SSS (2012)',
    description: '2012年仕様。Custom Shop Fat ’50sシングルコイルを3基搭載。',
    features: {},
  },
  {
    baseId: 'fender-telecaster',
    id: 'std-tele-2012',
    name: 'Fender American Standard Telecaster (2012)',
    description: '2012年仕様。Twisted TeleとBroadcasterピックアップを搭載。',
    features: {},
  },
  {
    baseId: 'exp_g_fender_player_strat',
    id: 'player-hss',
    name: 'Fender Player Stratocaster HSS',
    description: 'メキシコ製の初代Player。リアにハムバッカーを搭載。',
    features: {
      g_pu_humbucker: 1,
    },
  },
  {
    baseId: 'exp_g_fender_player_strat',
    id: 'player-ii-sss',
    name: 'Fender Player II Stratocaster SSS',
    description: '指板のエッジを丸めた第2世代Player。シングルコイル3基。',
    features: {},
  },
  {
    baseId: 'exp_g_fender_player_strat',
    id: 'player-ii-hss',
    name: 'Fender Player II Stratocaster HSS',
    description: '指板のエッジを丸めた第2世代Player。リアはハムバッカー。',
    features: {
      g_pu_humbucker: 1,
    },
  },
  {
    baseId: 'exp_g_fender_player_tele',
    id: 'player-ii-tele',
    name: 'Fender Player II Telecaster',
    description: '丸めた指板エッジを採用するメキシコ製Player II。',
    features: {},
  },
  {
    baseId: 'yamaha-slg200',
    id: 'slg200n',
    name: 'Yamaha SLG200N',
    description: '着脱式フレームを採用する、ナイロン弦仕様のサイレントギター。',
    features: {
      g_nylon: 1,
    },
  },
  {
    baseId: 'extra_g_bacchus_handmade',
    id: 'g-studio',
    name: 'Bacchus G-STUDIO ASH',
    description: 'ダブルカッタウェイのSTスタイル。',
    features: {
      g_tele_twang: 0,
      g_double_cut: 1,
      g_single_cut: 0,
      g_tremolo: 1,
      g_pu_3pu: 1,
      g_pu_p90: 0,
    },
  },
  {
    baseId: 'extra_g_reverend_charger',
    id: 'jetstream-390',
    name: 'Reverend Jetstream 390',
    description: 'P-90を3基搭載。ベースコンターで低域を調整できる。',
    features: {
      g_pu_p90: 1,
      g_pu_3pu: 1,
      g_pu_single: 1,
      g_pu_humbucker: 0,
    },
  },
  {
    baseId: 'extra_g_squier_strat',
    id: 'cv-strat-60',
    name: "Squier Classic Vibe '60s Stratocaster",
    description: '60年代風のヘッドロゴと色の濃い指板を備えたClassic Vibe。',
    features: {
      g_60s_slim_spec: 1,
      g_maple_fingerboard: 0,
    },
  },
  {
    baseId: 'extra_g_squier_tele',
    id: 'affinity-tele',
    name: 'Squier Affinity Telecaster',
    description: '6連サドルを搭載するAffinityのテレキャスター。',
    features: {
      g_50s_vintage_spec: 0,
    },
  },
  {
    baseId: 'extra_g_yamaha_pacifica_pro',
    id: 'pacs12m',
    name: 'Yamaha Pacifica Standard Plus PACS+12M',
    description: 'メイプル指板とHSS構成を採用したStandard Plus。',
    features: {
      is_high_end: 0.3,
    },
  },
  {
    baseId: 'extra_g_ibanez_rg_prestige',
    id: 'rg-jcustom',
    name: 'Ibanez RG8570Z j.custom',
    description: 'ツリー・オブ・ライフの指板インレイとHSH配列を採用。',
    features: {
      g_pu_3pu: 1,
      g_pu_single: 1,
      g_maple_fingerboard: 0,
      g_rosewood_fingerboard: 1,
    },
  },
  {
    baseId: 'extra_g_ibanez_gio',
    id: 'grx70qa',
    name: 'Ibanez GRX70QA',
    description: 'キルトメイプル模様のトップと22フレットを採用したGIO。',
    features: {
      g_floyd_24f: 0,
    },
  },
  {
    baseId: 'exp_g_squier_jazzmaster',
    id: 'j-mascis',
    name: 'Squier J Mascis Jazzmaster',
    description: 'J Mascisのシグネチャー。ゴールドのピックガードが目印。',
    features: {},
  },
  {
    baseId: 'exp_g_squier_mustang',
    id: 'cv-mustang',
    name: "Squier Classic Vibe '60s Mustang",
    description: '2基のシングルコイルとビブラートユニットを搭載。',
    features: {
      g_pu_single: 1,
      g_pu_humbucker: 0,
      g_tremolo: 1,
    },
  },
  {
    baseId: 'exp_g_gibson_lp_traditional',
    id: 'lp-classic',
    name: 'Gibson Les Paul Classic',
    description: 'スリムテーパーのネックとオープンコイルのゼブラPUを備えた仕様。',
    features: {},
  },
  {
    baseId: 'exp_g_gibson_lp_tribute',
    id: 'lp-faded',
    name: 'Gibson Les Paul Faded T (2017)',
    description: 'サテン仕上げの2017年型Faded T。',
    features: {},
  },
  {
    baseId: 'exp_g_epiphone_sg_custom',
    id: 'sg-muse',
    name: 'Epiphone SG Muse',
    description: 'メタリック仕上げとコイルスプリットを採用したSG。',
    features: {},
  },
  {
    baseId: 'exp_g_ibanez_rg8',
    id: 'rgd71alms',
    name: 'Ibanez RGD71ALMS',
    description: 'マルチスケールの7弦モデル。斜めに並ぶフレットが目印。',
    features: {
      g_special_mechanism: 1,
    },
  },
  {
    baseId: 'exp_g_schecter_bh1',
    id: 'bh-1-std',
    name: 'Schecter BH-1-STD-24',
    description: 'SSH配列の24フレットモデル。',
    features: {},
  },
  {
    baseId: 'exp_g_charvel_dk24',
    id: 'dk24-hh',
    name: 'Charvel Pro-Mod DK24 HH 2PT CM',
    description: 'ハムバッカー2基のDK24。2点支持トレモロを装備。',
    features: {
      g_pu_3pu: 0,
      g_pu_single: 0,
    },
  },
  {
    baseId: 'exp_g_martin_lx1',
    id: 'lx1',
    name: 'Martin LX1',
    description: '小型のLittle Martin。標準ではピックアップを搭載しない。',
    features: {
      g_ele_aco: 0,
    },
  },
  {
    baseId: 'exp_g_yamaha_fg5',
    id: 'fs5',
    name: 'Yamaha FS5',
    description: 'FG5よりも小ぶりなコンサートボディのRed Label。',
    features: {
      g_dreadnought: 0,
    },
  },
  {
    baseId: 'exp_g_headway_hd',
    id: 'hf-415',
    name: 'Headway HF-415 ATB',
    description: '小型のフォークボディを採用した飛鳥工場製モデル。',
    features: {
      g_dreadnought: 0,
    },
  },
  {
    baseId: 'extra_e_ibanez_wh10',
    id: 'wh10-v1',
    name: 'Ibanez WH10 V1',
    description: '初代の樹脂筐体を備えたワウペダル。',
    features: {
      e_color_green: 0.7,
    },
  },
];

// Attach edition-specific clues after copying general traits.
export function expandVariants(base: GearItem[]): GearItem[] {
  const byId = new Map(base.map((item) => [item.id, item]));
  const extra = variants.map(({ baseId, ...variant }) => {
    const source = byId.get(baseId);
    if (!source) throw new Error('Missing model: ' + baseId);
    return {
      ...source,
      ...variant,
      subCategoryLabel:
        source.category === 'effector'
          ? 'ワウペダル'
          : source.subCategory === 'acoustic'
            ? 'アコースティック'
            : source.subCategoryLabel.startsWith('サイレント')
              ? 'サイレントギター'
              : 'エレキギター',
      features: { ...source.features, ...variant.features },
      priceRange: '販売時期・仕様による',
      era: variant.name.match(/20[12]\d\b/)?.[0] ?? '不明',
      trivia: '',
      famousUsers: [],
    };
  });
  return [...base, ...extra].map((item) =>
    details[item.id] ? { ...item, features: { ...item.features, ...details[item.id] } } : item,
  );
}
