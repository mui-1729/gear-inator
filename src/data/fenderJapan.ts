import type { GearItem, Question } from '../types';

// Manufacturing country is independent of the historical origin of the brand.
export const JAPAN_QUESTIONS: Question[] = [
  {
    id: 'detail_mij',
    text: 'ヘッド裏やネックの付け根に「Made in Japan」とありますか？',
    hint: 'ブランドの発祥国ではなく、そのギターの製造国です。確認できなければ「わからない」でOKです。',
    shortLabel: '日本製 Fender',
    scope: 'guitar',
    defaultValue: 0.5,
    strictness: 'hard',
    ease: 1.4,
  },
  {
    id: 'detail_lacquer',
    text: 'ボディはラッカーフィニッシュですか？',
    hint: '仕様表で確認できなければ「わからない」を選んでください。見た目だけでは判断が難しい項目です。',
    shortLabel: 'ラッカー仕上げ',
    scope: 'guitar',
    defaultValue: 0.5,
    strictness: 'hard',
    ease: 0.65,
  },
  {
    id: 'detail_fourway',
    text: 'ピックアップ切替レバーは4か所で止まりますか？',
    shortLabel: '4段切替',
    scope: 'guitar',
    defaultValue: 0.5,
    strictness: 'hard',
    ease: 1.35,
  },
  {
    id: 'detail_locking',
    text: '純正のペグに弦を固定するロック機構がありますか？',
    hint: 'ヴィンテージ外観のロック式ペグも含みます。',
    shortLabel: 'ロック式ペグ',
    scope: 'guitar',
    defaultValue: 0.5,
    strictness: 'hard',
    ease: 1.05,
  },
];

// Reference: https://jp.fender.com/products/made-in-japan-<series>-<model>
type Edition = [base: string, model: string, description: string, traits: Record<string, number>];
const editions: Edition[] = [
  [
    'extra_g_fender_strat_50s',
    'Traditional 50s Stratocaster',
    '明るいメイプル指板、21本のヴィンテージスタイルフレット、6点支持トレモロを備えた50年代仕様。',
    { detail_screws: 1 },
  ],
  [
    'extra_g_fender_strat_60s',
    'Traditional 60s Stratocaster',
    'ローズウッド指板と21フレット、9.5インチの指板ラジアスを組み合わせた60年代仕様。',
    { detail_screws: 1, detail_lacquer: 0 },
  ],
  [
    'extra_g_fender_strat_70s',
    'Traditional 70s Stratocaster',
    '大きく張り出したラージヘッドが目印の70年代仕様。21フレットのUシェイプネックを採用。',
    { detail_screws: 1 },
  ],
  [
    'extra_g_fender_strat_60s',
    'Heritage 60s Stratocaster',
    'ボディのラッカー仕上げと7.25インチの指板ラジアスが特徴。60年代の仕様を追求したHeritage。',
    { detail_screws: 1, detail_lacquer: 1, is_high_end: 0.85 },
  ],
  [
    'fender-stratocaster',
    'Hybrid II Stratocaster SSS',
    '2点支持トレモロと22フレットのModern Cネック、シングルコイル3基を組み合わせたモデル。',
    { detail_screws: 0, detail_bridge: 0 },
  ],
  [
    'extra_g_fender_tele_50s',
    'Traditional 50s Telecaster',
    'メイプル指板と21フレット、3サドルのブリッジを備えた50年代仕様。',
    { detail_fourway: 0 },
  ],
  [
    'extra_g_fender_tele_60s',
    'Traditional 60s Telecaster',
    'ローズウッド指板と21フレット、3サドルのブリッジを備えた60年代仕様。',
    { detail_fourway: 0 },
  ],
  [
    'fender-telecaster',
    'Hybrid II Telecaster',
    '2基のシングルコイルに4段のセレクターを組み合わせ、直列配線も選べるテレキャスター。',
    { detail_fourway: 1 },
  ],
  [
    'fender-jazzmaster',
    'Traditional 60s Jazzmaster',
    '21フレットのUシェイプネックとフローティングトレモロを備えた日本製ジャズマスター。',
    { detail_locking: 0 },
  ],
  [
    'fender-jazzmaster',
    'Hybrid II Jazzmaster',
    'ヴィンテージスタイルのロック式ペグとサテン仕上げのModern Cネックを採用。',
    { detail_locking: 1, g_jaguar_switches: 0, is_modern_2000s: 1, is_vintage_classic: 0 },
  ],
  [
    'fender-jaguar',
    'Traditional 60s Jaguar',
    '22フレットのショートスケールと金属プレート、スライドスイッチが目印の日本製ジャガー。',
    {},
  ],
  [
    'fender-mustang',
    'Traditional 60s Mustang',
    '短いスケールと22フレット、2基のシングルコイルとダイナミックビブラートを備えたムスタング。',
    {},
  ],
];

export function withFenderJapan(catalog: GearItem[]): GearItem[] {
  const byId = new Map(catalog.map((item) => [item.id, item]));
  const extra = editions.map(([id, model, description, traits]): GearItem => {
    const base = byId.get(id);
    if (!base) throw new Error('Missing Fender base: ' + id);
    const shared = Object.fromEntries(
      Object.entries(base.features).filter(([k]) => !k.startsWith('detail_')),
    );
    return {
      ...base,
      id: 'mij-' + model.toLowerCase().replaceAll(' ', '-'),
      name: 'Fender Made in Japan ' + model,
      description,
      subCategoryLabel: 'エレキ（日本製）',
      era: '現代の日本製モデル',
      priceRange: '販売時期・仕様による',
      famousUsers: [],
      trivia: '',
      features: {
        ...shared,
        is_high_end: 0.25,
        is_budget_friendly: 0.25,
        detail_mij: 1,
        ...traits,
      },
    };
  });
  return [
    ...catalog.map((item) =>
      item.brand === 'Fender' && item.features.g_electric === 1
        ? { ...item, features: { ...item.features, detail_mij: 0 } }
        : item,
    ),
    ...extra,
  ];
}
