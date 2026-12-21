// Preserve product codes containing slashes such as 360/12 and 9/9.
const families = new Set([
  'strat',
  'stratocaster',
  'ストラト',
  'ストラトキャスター',
  'tele',
  'telecaster',
  'テレキャスター',
  'jazzmaster',
  'jaguar',
  'mustang',
  'duosonic',
  'esquire',
  'starcaster',
  'coronado',
  'lespaul',
  'レスポール',
  'lespaulstandard',
  'sg',
  'flyingv',
  'explorer',
  'firebird',
  'pacifica',
  'revstar',
  'az',
  'rg',
  'grg',
  'gio',
  'jem',
  'エレアコ',
  'アコギ',
  'ガットギター',
  'アコースティック',
  'classicguitar',
  'electric',
  'acoustic',
  'nylonstring',
  'レスポールスタンダード',
  'テレキャス',
  'ジャズマスター',
  'ジャガー',
  'ムスタング',
  'パシフィカ',
  'player',
  'playerii',
  'americanprofessional',
  'americanprofessionalii',
  'americanstandard',
  'americanultra',
  'affinity',
  'classicvibe',
  'mustanghh',
  'tubeamp',
  'multieffect',
  'multieffector',
  'マルチエフェクター',
  'digitaldelay',
  'analogdelay',
  'wahpedal',
  'wahwah',
  'phaser',
  'flanger',
  'boost',
  'booster',
  'tuner',
  'equalizer',
  'looper',
  'delaypedal',
  'チューナー',
  'コーラス',
  'コンプレッサー',
  'コンプ',
  'ブースター',
  'フェイザー',
  'ディストーションペダル',
  'q',
  'ar',
  'dmp',
  'slg200',
  'loverock',
  'neoclassic',
  'mst',
  'mtl',
  'boden',
  'soloist',
  'rhoads',
  'kingv',
  'hellraiser',
  'sandimas',
  'horizon',
  'eclipse',
  'viper',
  'snapper',
  'mockingbird',
  'warlock',
  'wolfgang',
  'majesty',
  'vader',
  'regius',
  'larada',
  'charger',
  'jetstream',
  'excalibur',
  'adamas',
  'gsmini',
  'profiler',
  'helix',
  'cali76',
  'wh10',
  'whammy',
  'tubescreamer',
  'bigmuff',
  'bigmuffpi',
  'rat',
  'crybaby',
  'fuzzface',
  'pedal',
  'guitar',
  'electricguitar',
  'acousticguitar',
  'classicalguitar',
  'flamencoguitar',
  'resonatorguitar',
  'クラシックギター',
  'フラメンコギター',
  'リゾネーターギター',
  'アコースティックギター',
  'ギター',
  'エレキギター',
  'エフェクター',
  'オーバードライブ',
  'ディストーション',
  'ファズ',
  'ワウ',
  'ディレイ',
  'リバーブ',
  'overdrive',
  'distortion',
  'fuzz',
  'delay',
  'chorus',
  'reverb',
  'wah',
  'compressor',
  'multieffects',
]);

export function modelKey(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function needsModelDetail(brand: string, name: string): boolean {
  const label = name.replace(/[®™]/g, '').normalize('NFKC').trim();
  if (
    /^(?:Fender|Gibson|Squier|Epiphone|Yamaha|Ibanez|BOSS|PRS|MXR|Strymon|Taylor|Martin|Gretsch|ESP|Schecter|Jackson|Kemper)$/i.test(
      label,
    )
  )
    return true;
  if (/^(?:[A-Za-z]+ )?(?:electric |acoustic )?guitar(?:s)?$/i.test(label)) return true;
  if (
    /^(?:Fender )?(?:Stratocaster|Telecaster|Jazzmaster|Jaguar|Mustang)\s*\((?:SSS|HSS|USA|Mexico|Maple|Rosewood|Sunburst|Black|White)\)$/i.test(
      label,
    )
  )
    return true;
  if (
    /^(?:Fender |Gibson |Yamaha |Ibanez |Squier )?(?:Stratocaster|Telecaster|Mustang|Les Paul|RG|Pacifica)\s*\//i.test(
      label,
    )
  )
    return true;
  if (
    /^(?:Abasi Concepts )?Larada 8 Master Series$|^(?:EVH )?Wolfgang USA$|^(?:MXR )?Distortion\+$/i.test(
      label,
    )
  )
    return false;
  if (
    !label ||
    /\s+[/／]\s+|\s+or\s+|シリーズ(?:全般)?$|(?:タイプ|系|各種|など|全般)$|\bseries$/i.test(label)
  )
    return true;
  const regionless = modelKey(label).replace(
    /^(?:fender)?(?:madeinjapan|mij|日本製|フェンダージャパン)/,
    '',
  );
  if (
    !regionless ||
    families.has(regionless) ||
    /^(?:hybridii|traditional|heritage|japan|traditional[567]0s|heritage[567]0s)$/.test(regionless)
  )
    return true;
  const maker = modelKey(brand);
  const raw = modelKey(label);
  const key = maker && raw.startsWith(maker) ? raw.slice(maker.length) : raw;
  const base = key
    .replace(/^(?:fender|squier|gibson|ibanez|yamaha|フェンダー|ギブソン)/, '')
    .replace(/(?:sss|hss|ssh|hsh|hh|ss|usa|mim|mij|mexico|タイプ|モデル)$/, '');
  return (
    !key ||
    families.has(key) ||
    families.has(base) ||
    /^(?:stratocaster|telecaster)(?:standard|deluxe|thinline|custom|50s|60s|70s)?$/.test(base) ||
    /^(?:50s|60s|70s)(?:stratocaster|telecaster)$/.test(base)
  );
}
