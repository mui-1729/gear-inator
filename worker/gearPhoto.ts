export interface GearPhotoEnv {
  RAKUTEN_APP_ID?: string;
  RAKUTEN_AFFILIATE_ID?: string;
}

export type GearPhotoCategory = 'guitar' | 'effector';

export interface GearPhotoResponse {
  found: boolean;
  source: 'rakuten' | 'wikimedia' | 'none';
  imageUrl?: string;
  pageUrl?: string;
  attribution?: string;
  license?: string;
  title?: string;
  isSeriesPhoto?: boolean;
  rakutenConfigured?: boolean;
}

export type LogEventFn = (
  level: 'log' | 'warn' | 'error',
  event: string,
  fields: Record<string, unknown>,
) => void;

interface CloudflareCacheStorage {
  default?: Cache;
}

interface WikiSeriesHint {
  pattern: RegExp;
  wikiTitle: string;
  basePattern?: RegExp;
  isSeriesPhoto?: boolean;
}

interface CleanedGearQuery {
  cleaned: string;
  englishTokens: string[];
  queryTokens: string[];
  brandTokens: string[];
  combinedSearch: string;
}

interface RakutenItem {
  itemName?: unknown;
  itemUrl?: unknown;
  shopName?: unknown;
  mediumImageUrls?: unknown;
  smallImageUrls?: unknown;
}

interface WikiPageImage {
  pageid?: number;
  title?: string;
  fullurl?: string;
  pageimage?: string;
  description?: string;
  thumbnail?: {
    source?: string;
    width?: number;
    height?: number;
  };
}

interface CommonsExtMetadataValue {
  value?: unknown;
}

interface CommonsImageInfo {
  url?: string;
  thumburl?: string;
  descriptionurl?: string;
  mime?: string;
  width?: number;
  height?: number;
  extmetadata?: {
    Artist?: CommonsExtMetadataValue;
    LicenseShortName?: CommonsExtMetadataValue;
    ImageDescription?: CommonsExtMetadataValue;
  };
}

interface CommonsPage {
  pageid?: number;
  missing?: unknown;
  title?: string;
  imageinfo?: CommonsImageInfo[];
}

const UPSTREAM_TIMEOUT_MS = 4500;
const HIT_CACHE_MAX_AGE = 86400;
const MISS_CACHE_MAX_AGE = 3600;
const MAX_QUERY_LEN = 120;
const MAX_BRAND_LEN = 80;
const MAX_ATTRIBUTION_LEN = 80;

const RAKUTEN_ENDPOINT =
  'https://app.rakuten.co.jp/services/api/IchibaItem/Search/20220601';
const RAKUTEN_INSTRUMENT_GENRE_ID = '112493';
const WIKI_USER_AGENT =
  'GEAR-INATOR/1.0 (https://github.com/mui-1729/gear-inator)';

const RAKUTEN_REJECT_RE =
  /ケース|バッグ|ギグバッグ|弦|ピック|ケーブル|シールド|ステッカー|シール|(?<![日一二三四五六七八九十\d])本(?![体格来日物])|雑誌|スコア|教則|譜|ミニチュア|フィギュア|ストラップ|スタンド|ノブ|つまみ|ピックガード|カバー|ジャック|スイッチ|パーツ|アダプター|電源|中古.*ジャンク/i;

const WIKI_IMAGE_REJECT_RE =
  /logo|icon|flag|diagram|schematic|patent|map|portrait|signature|wordmark|silhouette/i;

const COMMONS_REJECT_RE =
  /logo|diagram|schematic|circuit|pcb|inside|guts|concert|live|stage|playing|band|portrait|face|patent|flag|map|chart|graph|manual|box|packaging|shirt|mug|sticker|drawing|vector/i;

const WIKI_NON_GEAR_DESC_RE =
  /\b(album|song|single|ep|film|movie|novel|book|band|duo|trio|musician|guitarist|singer|vocalist|drummer|bassist|composer|city|town|county|village|river|lake|mountain|school|university|actor|actress|politician|football|soccer|television|tv series|episode|video game|fictional|person|manufacturer|company)\b/i;

const WIKI_GEAR_DESC_RE =
  /\b(guitar|pedal|effect|effector|synthesizer|processor|modeler|modeller|amplifier|echo|delay|reverb|fuzz|overdrive|distortion|wah|chorus|flanger|phaser|compressor|tuner|looper|instrument|musical)\b/i;

const CC_PD_LICENSE_RE = /cc|public domain|pd|gfdl|attribution/i;
const NON_FREE_LICENSE_RE = /fair\s*use|non-free|copyrighted\s*no/i;

const ALLOWED_COMMONS_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const STOP_TOKENS = new Set([
  'the',
  'and',
  'for',
  'with',
  'series',
  'edition',
  'version',
  'ver',
  'model',
  'type',
  'new',
  'vintage',
  'reissue',
  'custom',
  'standard',
  'electric',
  'acoustic',
  'guitar',
  'effector',
  'pedal',
  'effects',
  'effect',
  'special',
  'classic',
  'signature',
  'limited',
  'japan',
  'usa',
  'mex',
  'mexico',
  'american',
]);

const VARIANT_QUALIFIER_RE =
  /\b(19\d\d|20\d\d|\d0s|reissue|custom\s*shop|masterbuilt|vintera|player|professional|performer|ultra|deluxe|elite|studio|traditional|tribute|historic|modern|standard|classic|pro|plus|ii|iii|iv|vii|fm|qm|waza|craft|mod|keeley|analogman|mini|micro|nano|junior|jr|special)\b|'\d{2}s?|\d{3,}[a-z]+|[a-z]*\d+w\b/i;

// Ordered from most specific to broader series articles.
const WIKI_SERIES_HINTS: readonly WikiSeriesHint[] = [
  // Guitars - specific variants before broader series
  {
    pattern: /\b(les paul junior|lp junior|lp jr)\b/i,
    wikiTitle: 'Gibson Les Paul Junior',
    basePattern: /^(\s*gibson)?\s*les paul junior\s*$/i,
  },
  {
    pattern: /\b(les paul special|lp special)\b/i,
    wikiTitle: 'Gibson Les Paul Special',
    basePattern: /^(\s*gibson)?\s*les paul special\s*$/i,
  },
  {
    pattern: /\bles paul\b/i,
    wikiTitle: 'Gibson Les Paul',
    basePattern: /^(\s*gibson)?\s*les paul\s*$/i,
  },
  {
    pattern: /\btelecaster\b/i,
    wikiTitle: 'Fender Telecaster',
    basePattern: /^(\s*fender)?\s*telecaster\s*$/i,
  },
  {
    pattern: /\bstratocaster\b/i,
    wikiTitle: 'Fender Stratocaster',
    basePattern: /^(\s*fender)?\s*stratocaster\s*$/i,
  },
  {
    pattern: /\bjazzmaster\b/i,
    wikiTitle: 'Fender Jazzmaster',
    basePattern: /^(\s*fender)?\s*jazzmaster\s*$/i,
  },
  {
    pattern: /\bjaguar\b/i,
    wikiTitle: 'Fender Jaguar',
    basePattern: /^(\s*fender)?\s*jaguar\s*$/i,
  },
  {
    pattern: /\bmustang\b/i,
    wikiTitle: 'Fender Mustang',
    basePattern: /^(\s*fender)?\s*mustang\s*$/i,
  },
  {
    pattern: /\bstarcaster\b/i,
    wikiTitle: 'Fender Starcaster',
    basePattern: /^(\s*fender)?\s*starcaster\s*$/i,
  },
  {
    pattern: /\bgibson\s+sg\b|\bsg\b/i,
    wikiTitle: 'Gibson SG',
    basePattern: /^(\s*gibson)?\s*sg\s*$/i,
  },
  {
    pattern: /\bes-?335\b/i,
    wikiTitle: 'Gibson ES-335',
    basePattern: /^(\s*gibson)?\s*es-?335\s*$/i,
  },
  {
    pattern: /\bes-?175\b/i,
    wikiTitle: 'Gibson ES-175',
    basePattern: /^(\s*gibson)?\s*es-?175\s*$/i,
  },
  {
    pattern: /\bflying\s*v\b/i,
    wikiTitle: 'Gibson Flying V',
    basePattern: /^(\s*gibson)?\s*flying\s*v\s*$/i,
  },
  {
    pattern: /\bgibson\s+explorer\b|\bexplorer\b/i,
    wikiTitle: 'Gibson Explorer',
    basePattern: /^(\s*gibson)?\s*explorer\s*$/i,
  },
  {
    pattern: /\bfirebird\b/i,
    wikiTitle: 'Gibson Firebird',
    basePattern: /^(\s*gibson)?\s*firebird\s*$/i,
  },
  {
    pattern: /\bcustom\s*24\b/i,
    wikiTitle: 'PRS Custom 24',
    basePattern: /^(\s*prs|paul reed smith)?\s*custom\s*24\s*$/i,
  },
  {
    pattern: /\bibanez\s+jem\b|\bjem\s*\d+/i,
    wikiTitle: 'Ibanez JEM',
    basePattern: /^(\s*ibanez)?\s*jem\s*$/i,
  },
  {
    pattern: /\bibanez\s+rg\b|\brg\s*\d{3,4}/i,
    wikiTitle: 'Ibanez RG',
    basePattern: /^(\s*ibanez)?\s*rg\s*$/i,
  },
  {
    pattern: /\bpacifica\b/i,
    wikiTitle: 'Yamaha Pacifica',
    basePattern: /^(\s*yamaha)?\s*pacifica\s*$/i,
  },
  {
    pattern: /\bd-?28\b/i,
    wikiTitle: 'Martin D-28',
    basePattern: /^(\s*martin)?\s*d-?28\s*$/i,
  },
  {
    pattern: /\bd-?18\b/i,
    wikiTitle: 'Martin D-18',
    basePattern: /^(\s*martin)?\s*d-?18\s*$/i,
  },
  {
    pattern: /\b000-?28\b/i,
    wikiTitle: 'Martin 000-28',
    basePattern: /^(\s*martin)?\s*000-?28\s*$/i,
  },
  {
    pattern: /\bj-?45\b/i,
    wikiTitle: 'Gibson J-45',
    basePattern: /^(\s*gibson)?\s*j-?45\s*$/i,
  },
  {
    pattern: /\bhummingbird\b/i,
    wikiTitle: 'Gibson Hummingbird',
    basePattern: /^(\s*gibson)?\s*hummingbird\s*$/i,
  },
  {
    pattern: /\bsj-?200\b|\bj-?200\b/i,
    wikiTitle: 'Gibson J-200',
    basePattern: /^(\s*gibson)?\s*s?j-?200\s*$/i,
  },
  {
    pattern: /\b814ce\b/i,
    wikiTitle: 'Taylor Guitars',
    isSeriesPhoto: true,
  },
  {
    pattern: /\bwhite falcon\b/i,
    wikiTitle: 'Gretsch White Falcon',
    basePattern: /^(\s*gretsch)?\s*white falcon\s*$/i,
  },
  {
    pattern: /\bg6120\b|\b6120\b/i,
    wikiTitle: 'Gretsch 6120',
    basePattern: /^(\s*gretsch)?\s*g?6120\s*$/i,
  },
  {
    pattern: /\brickenbacker\s*330\b|\b330\b/i,
    wikiTitle: 'Rickenbacker 330',
    basePattern: /^(\s*rickenbacker)?\s*330\s*$/i,
  },
  {
    pattern: /\brickenbacker\s*360\b|\b360\b/i,
    wikiTitle: 'Rickenbacker 360',
    basePattern: /^(\s*rickenbacker)?\s*360\s*$/i,
  },
  {
    pattern: /\bdanelectro\s*'?59\b|\b59\s*(m|dc|shorthorn)\b/i,
    wikiTitle: 'Danelectro Shorthorn',
    isSeriesPhoto: true,
  },
  {
    pattern: /\bepiphone\s+casino\b|\bcasino\b/i,
    wikiTitle: 'Epiphone Casino',
    basePattern: /^(\s*epiphone)?\s*casino\s*$/i,
  },

  // Effectors - specific models
  { pattern: /\bds-?1w?\b/i, wikiTitle: 'Boss DS-1' },
  { pattern: /\bsd-?1w?\b/i, wikiTitle: 'Boss SD-1' },
  { pattern: /\bbd-?2w?\b/i, wikiTitle: 'Boss BD-2' },
  { pattern: /\bmt-?2w?\b/i, wikiTitle: 'Boss MT-2' },
  { pattern: /\bhm-?2w?\b/i, wikiTitle: 'Boss HM-2' },
  { pattern: /\bdd-?3t?\b/i, wikiTitle: 'Boss DD-3' },
  { pattern: /\brv-?6\b/i, wikiTitle: 'Boss RV-6', isSeriesPhoto: true },
  { pattern: /\bce-?2w?\b/i, wikiTitle: 'Boss CE-2' },
  { pattern: /\bge-?7\b/i, wikiTitle: 'Boss GE-7' },
  { pattern: /\btu-?3\b/i, wikiTitle: 'Boss TU-3' },
  { pattern: /\bns-?2\b/i, wikiTitle: 'Boss NS-2' },
  { pattern: /\bcs-?3\b/i, wikiTitle: 'Boss CS-3' },
  { pattern: /\bgt-?1000\b/i, wikiTitle: 'Boss GT-1000' },
  { pattern: /\brc-?5\b/i, wikiTitle: 'Boss Loop Station', isSeriesPhoto: true },
  { pattern: /\bts-?9\b/i, wikiTitle: 'Ibanez Tube Screamer' },
  { pattern: /\bts-?808\b/i, wikiTitle: 'Ibanez Tube Screamer' },
  { pattern: /\btube\s*screamer\b/i, wikiTitle: 'Ibanez Tube Screamer' },
  { pattern: /\bpro\s*co\s*rat\b|\brat\s*2\b|\brat\b/i, wikiTitle: 'Pro Co RAT' },
  { pattern: /\bbig\s*muff\b/i, wikiTitle: 'Big Muff' },
  { pattern: /\bsmall\s*clone\b/i, wikiTitle: 'Electro-Harmonix Small Clone' },
  { pattern: /\bdeluxe\s*memory\s*man\b|\bmemory\s*man\b/i, wikiTitle: 'Electro-Harmonix Memory Man' },
  { pattern: /\bholy\s*grail\b/i, wikiTitle: 'Electro-Harmonix Holy Grail' },
  { pattern: /\bfuzz\s*face\b/i, wikiTitle: 'Fuzz Face' },
  { pattern: /\btone\s*bender\b/i, wikiTitle: 'Tone Bender' },
  { pattern: /\bcry\s*baby\b/i, wikiTitle: 'Dunlop Cry Baby' },
  { pattern: /\bv847\b|\bvox\s*wah\b/i, wikiTitle: 'Vox Wah' },
  { pattern: /\bphase\s*90\b/i, wikiTitle: 'MXR Phase 90' },
  { pattern: /\bdyna\s*comp\b/i, wikiTitle: 'MXR Dyna Comp' },
  { pattern: /\bdistortion\s*\+/i, wikiTitle: 'MXR Distortion +' },
  { pattern: /\bcarbon\s*copy\b/i, wikiTitle: 'MXR Carbon Copy' },
  { pattern: /\bklon\s*centaur\b|\bcentaur\b/i, wikiTitle: 'Klon Centaur' },
  { pattern: /\bfulltone\s*ocd\b|\bocd\b/i, wikiTitle: 'Fulltone OCD' },
  { pattern: /\bfuzz\s*factory\b/i, wikiTitle: 'Z.Vex Fuzz Factory' },
  { pattern: /\bwhammy\b/i, wikiTitle: 'DigiTech Whammy' },
  { pattern: /\bre-?201\b|\bspace\s*echo\b/i, wikiTitle: 'Roland Space Echo' },
  { pattern: /\bline\s*6\s*helix\b|\bhelix\b/i, wikiTitle: 'Line 6 Helix' },
  { pattern: /\bline\s*6\s*dl4\b|\bdl4\b/i, wikiTitle: 'Line 6 DL4' },
  { pattern: /\bkemper\b/i, wikiTitle: 'Kemper Profiler' },
  { pattern: /\baxe-?fx\b/i, wikiTitle: 'Fractal Audio Axe-Fx' },
  { pattern: /\bquad\s*cortex\b/i, wikiTitle: 'Neural DSP Quad Cortex' },
  { pattern: /\bstrymon\s*bigsky\b|\bbigsky\b/i, wikiTitle: 'Strymon BigSky' },
  { pattern: /\bstrymon\s*timeline\b|\btimeline\b/i, wikiTitle: 'Strymon TimeLine' },
  { pattern: /\bstrymon\s*bluesky\b|\bbluesky\b/i, wikiTitle: 'Strymon blueSky' },
];

// Brand-sensitive hints that should only match their respective category
const GUITAR_ONLY_HINT_TITLES = new Set([
  'Gibson Les Paul Junior',
  'Gibson Les Paul Special',
  'Gibson Les Paul',
  'Fender Telecaster',
  'Fender Stratocaster',
  'Fender Jazzmaster',
  'Fender Jaguar',
  'Fender Mustang',
  'Fender Starcaster',
  'Gibson SG',
  'Gibson ES-335',
  'Gibson ES-175',
  'Gibson Flying V',
  'Gibson Explorer',
  'Gibson Firebird',
  'PRS Custom 24',
  'Ibanez JEM',
  'Ibanez RG',
  'Yamaha Pacifica',
  'Martin D-28',
  'Martin D-18',
  'Martin 000-28',
  'Gibson J-45',
  'Gibson Hummingbird',
  'Gibson J-200',
  'Taylor Guitars',
  'Gretsch White Falcon',
  'Gretsch 6120',
  'Rickenbacker 330',
  'Rickenbacker 360',
  'Danelectro Shorthorn',
  'Epiphone Casino',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getEdgeCache(): Cache | null {
  if (typeof caches !== 'undefined' && 'default' in caches) {
    const cache = (caches as unknown as CloudflareCacheStorage).default;
    if (cache) return cache;
  }
  return null;
}

function jsonPhotoResponse(
  body: unknown,
  status: number,
  cacheControl: string,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
    },
  });
}

function normalizeWhitespace(value: string): string {
  return value.replace(/[\u3000\s]+/g, ' ').trim();
}

function extractTokens(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9][a-z0-9+'-]*|[\u3040-\u30ff\u4e00-\u9faf]+/g);
  if (!matches) return [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const raw of matches) {
    const token = raw.replace(/^['-]+|['-]+$/g, '');
    if (!token || token.length < 2) continue;
    if (!seen.has(token)) {
      seen.add(token);
      unique.push(token);
    }
  }
  return unique;
}

export function cleanGearQuery(q: string, brand: string): CleanedGearQuery {
  let stripped = q.replace(/\u3000/g, ' ');
  // Remove Japanese/fullwidth and ASCII parenthetical annotations (loop for nested cases).
  let prev = '';
  while (prev !== stripped) {
    prev = stripped;
    stripped = stripped.replace(/\s*[\(（][^\)）]*[\)）]/g, '');
  }
  const cleaned = normalizeWhitespace(stripped) || normalizeWhitespace(q);
  const cleanedBrand = normalizeWhitespace(brand);

  const lowerCleaned = cleaned.toLowerCase();
  const lowerBrand = cleanedBrand.toLowerCase();
  const combinedSearch =
    cleanedBrand && !lowerCleaned.includes(lowerBrand)
      ? `${cleanedBrand} ${cleaned}`
      : cleaned;

  const queryTokens = extractTokens(cleaned);
  const brandTokens = extractTokens(cleanedBrand);
  const englishTokens = extractTokens(combinedSearch).filter((t) =>
    /^[a-z0-9][a-z0-9+'-]*$/.test(t),
  );

  return {
    cleaned,
    englishTokens,
    queryTokens,
    brandTokens,
    combinedSearch,
  };
}

function ensureHttps(rawUrl: string): string | undefined {
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:') {
      parsed.protocol = 'https:';
    }
    if (parsed.protocol !== 'https:') return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function upgradeRakutenImageUrl(rawUrl: string): string | undefined {
  const httpsUrl = ensureHttps(rawUrl);
  if (!httpsUrl) return undefined;
  try {
    const parsed = new URL(httpsUrl);
    if (/_ex=\d+x\d+/i.test(parsed.search)) {
      parsed.search = parsed.search.replace(/_ex=\d+x\d+/gi, '_ex=500x500');
      return parsed.toString();
    }
    if (parsed.hostname === 'thumbnail.image.rakuten.co.jp') {
      parsed.searchParams.set('_ex', '500x500');
      return parsed.toString();
    }
    return parsed.toString();
  } catch {
    return undefined;
  }
}

function stripHtmlAndClamp(raw: unknown, maxLen: number): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const decoded = raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
  const normalized = normalizeWhitespace(decoded);
  if (!normalized) return undefined;
  return normalized.length > maxLen
    ? `${normalized.slice(0, maxLen - 1).trim()}…`
    : normalized;
}

function compactAlphaNum(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf]+/g, '');
}

function tokenMatchesText(token: string, lowerText: string, compactText: string): boolean {
  if (lowerText.includes(token)) return true;
  const compactToken = compactAlphaNum(token);
  return compactToken.length >= 2 && compactText.includes(compactToken);
}

async function fetchJsonWithTimeout(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = UPSTREAM_TIMEOUT_MS,
): Promise<unknown> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`Upstream HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

function extractFirstRakutenImage(item: RakutenItem): string | undefined {
  const lists = [item.mediumImageUrls, item.smallImageUrls];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const entry of list) {
      if (typeof entry === 'string') {
        const upgraded = upgradeRakutenImageUrl(entry);
        if (upgraded) return upgraded;
      } else if (isRecord(entry) && typeof entry.imageUrl === 'string') {
        const upgraded = upgradeRakutenImageUrl(entry.imageUrl);
        if (upgraded) return upgraded;
      }
    }
  }
  return undefined;
}

function scoreRakutenItem(
  itemName: string,
  cleaned: CleanedGearQuery,
): number {
  const lowerName = itemName.toLowerCase();
  const compactName = compactAlphaNum(itemName);
  const queryTokens = cleaned.queryTokens.length > 0 ? cleaned.queryTokens : extractTokens(cleaned.cleaned);
  const brandTokens = cleaned.brandTokens;

  let queryMatches = 0;
  for (const token of queryTokens) {
    if (tokenMatchesText(token, lowerName, compactName)) {
      queryMatches += 1;
    }
  }

  let brandMatches = 0;
  for (const token of brandTokens) {
    if (tokenMatchesText(token, lowerName, compactName)) {
      brandMatches += 1;
    }
  }

  if (queryTokens.length === 0) return -1;

  // Require strong relevance:
  // - If query has 1 token, it must match.
  // - If query has >=2 tokens, require at least 2 matches or brand match + 1 query token match.
  const strongMatch =
    (queryTokens.length === 1 && queryMatches === 1) ||
    (queryTokens.length >= 2 && queryMatches >= 2) ||
    (brandMatches > 0 && queryMatches >= 1);

  if (!strongMatch) return -1;

  let score = queryMatches * 3 + brandMatches * 2;
  const compactCleaned = compactAlphaNum(cleaned.cleaned);
  if (compactCleaned.length >= 3 && compactName.includes(compactCleaned)) {
    score += 4;
  }
  // Prefer primary guitar/pedal listings over generic accessories/bundles that slipped past regex.
  if (/本体|新品|ギター|エフェクター/i.test(itemName)) {
    score += 1;
  }
  return score;
}

async function queryRakutenItems(
  keyword: string,
  appId: string,
  affiliateId: string,
  genreId?: string,
): Promise<RakutenItem[]> {
  const params = new URLSearchParams({
    applicationId: appId,
    formatVersion: '2',
    imageFlag: '1',
    hits: '8',
    keyword,
  });
  if (affiliateId) {
    params.set('affiliateId', affiliateId);
  }
  if (genreId) {
    params.set('genreId', genreId);
  }

  const data = await fetchJsonWithTimeout(`${RAKUTEN_ENDPOINT}?${params.toString()}`, {
    Accept: 'application/json',
  });
  if (!isRecord(data) || !Array.isArray(data.Items)) {
    return [];
  }
  return data.Items.filter((item): item is RakutenItem => isRecord(item));
}

async function fetchRakutenPhoto(
  cleaned: CleanedGearQuery,
  env: GearPhotoEnv,
  logEvent: LogEventFn,
): Promise<GearPhotoResponse | null> {
  const appId = typeof env.RAKUTEN_APP_ID === 'string' ? env.RAKUTEN_APP_ID.trim() : '';
  if (!appId) return null;

  const affiliateId =
    typeof env.RAKUTEN_AFFILIATE_ID === 'string' ? env.RAKUTEN_AFFILIATE_ID.trim() : '';
  const keyword = cleaned.combinedSearch.slice(0, MAX_QUERY_LEN);

  let items = await queryRakutenItems(
    keyword,
    appId,
    affiliateId,
    RAKUTEN_INSTRUMENT_GENRE_ID,
  );
  if (items.length === 0) {
    items = await queryRakutenItems(keyword, appId, affiliateId);
  }

  let bestItem: {
    score: number;
    imageUrl: string;
    pageUrl?: string;
    attribution: string;
    title: string;
  } | null = null;

  for (const item of items) {
    const title = typeof item.itemName === 'string' ? normalizeWhitespace(item.itemName) : '';
    if (!title) continue;
    if (RAKUTEN_REJECT_RE.test(title)) continue;

    const score = scoreRakutenItem(title, cleaned);
    if (score < 0) continue;

    const imageUrl = extractFirstRakutenImage(item);
    if (!imageUrl) continue;

    if (!bestItem || score > bestItem.score) {
      const pageUrl =
        typeof item.itemUrl === 'string' ? ensureHttps(item.itemUrl) : undefined;
      const shopName =
        typeof item.shopName === 'string' && normalizeWhitespace(item.shopName)
          ? normalizeWhitespace(item.shopName)
          : '楽天市場';
      bestItem = {
        score,
        imageUrl,
        pageUrl,
        attribution: shopName.slice(0, MAX_ATTRIBUTION_LEN),
        title,
      };
    }
  }

  if (!bestItem) {
    logEvent('log', 'gear_photo_rakuten_miss', {
      keyword,
      itemCount: items.length,
    });
    return null;
  }

  return {
    found: true,
    source: 'rakuten',
    imageUrl: bestItem.imageUrl,
    pageUrl: bestItem.pageUrl,
    attribution: bestItem.attribution,
    license: 'Rakuten Developers',
    title: bestItem.title,
  };
}

function findWikiSeriesHint(
  cleaned: CleanedGearQuery,
  category?: GearPhotoCategory,
): { wikiTitle: string; isSeriesPhoto: boolean } | null {
  const haystack = cleaned.combinedSearch;
  for (const hint of WIKI_SERIES_HINTS) {
    if (!hint.pattern.test(haystack)) continue;
    const isGuitarHint = GUITAR_ONLY_HINT_TITLES.has(hint.wikiTitle);
    if (category === 'effector' && isGuitarHint) continue;
    if (category === 'guitar' && !isGuitarHint) continue;

    let isSeriesPhoto = Boolean(hint.isSeriesPhoto);
    if (!isSeriesPhoto) {
      if (hint.basePattern && !hint.basePattern.test(cleaned.cleaned)) {
        if (VARIANT_QUALIFIER_RE.test(cleaned.cleaned)) {
          isSeriesPhoto = true;
        }
      } else if (!hint.basePattern && VARIANT_QUALIFIER_RE.test(cleaned.cleaned)) {
        isSeriesPhoto = true;
      }
    }
    if (!isSeriesPhoto && cleaned.brandTokens.length > 0) {
      const firstHintWord = hint.wikiTitle.split(' ')[0].toLowerCase();
      const brandMatchesHint = cleaned.brandTokens.some(
        (bt) => bt === firstHintWord || hint.wikiTitle.toLowerCase().includes(bt),
      );
      if (
        !brandMatchesHint &&
        /^(fender|gibson|prs|ibanez|yamaha|martin|taylor|gretsch|rickenbacker|danelectro|epiphone|boss|mxr|roland|strymon|digitech|fulltone|electro-harmonix|dunlop|vox)$/.test(
          firstHintWord,
        )
      ) {
        isSeriesPhoto = true;
      }
    }

    return {
      wikiTitle: hint.wikiTitle,
      isSeriesPhoto,
    };
  }
  return null;
}

function isUsableWikiImageName(pageimage: string): boolean {
  const trimmed = pageimage.trim();
  if (!trimmed) return false;
  if (/\.svg$/i.test(trimmed)) return false;
  if (WIKI_IMAGE_REJECT_RE.test(trimmed)) return false;
  return true;
}

function isRelevantWikiPage(
  page: WikiPageImage,
  cleaned: CleanedGearQuery,
  category?: GearPhotoCategory,
): boolean {
  const title = page.title ?? '';
  if (!title) return false;

  const desc = page.description ?? '';
  if (desc && WIKI_NON_GEAR_DESC_RE.test(desc) && !WIKI_GEAR_DESC_RE.test(desc)) {
    return false;
  }

  if (category === 'effector' && /\bguitar\b/i.test(desc) && !/\b(pedal|effect)\b/i.test(desc)) {
    return false;
  }
  if (category === 'guitar' && /\b(pedal|effect)\b/i.test(desc) && !/\bguitar\b/i.test(desc)) {
    return false;
  }

  const lowerTitle = title.toLowerCase();
  const compactTitle = compactAlphaNum(title);
  const meaningfulTokens = cleaned.englishTokens.filter((t) => !STOP_TOKENS.has(t));
  const brandSet = new Set(cleaned.brandTokens);
  const modelTokens = meaningfulTokens.filter((t) => !brandSet.has(t));

  let brandHit = false;
  for (const t of cleaned.brandTokens) {
    if (tokenMatchesText(t, lowerTitle, compactTitle)) {
      brandHit = true;
      break;
    }
  }

  let modelHits = 0;
  for (const t of modelTokens) {
    if (tokenMatchesText(t, lowerTitle, compactTitle)) {
      modelHits += 1;
    }
  }

  if (brandHit && modelHits >= 1) return true;
  if (modelTokens.length >= 2 && modelHits >= 2) return true;
  if (modelTokens.length === 1 && modelHits === 1 && WIKI_GEAR_DESC_RE.test(desc)) {
    return true;
  }
  return false;
}

async function fetchCommonsFileMetadata(
  pageimage: string,
): Promise<{
  pageUrl?: string;
  attribution?: string;
  license: string;
} | null> {
  const fileTitle = pageimage.startsWith('File:') ? pageimage : `File:${pageimage}`;
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: fileTitle,
    prop: 'imageinfo',
    iiprop: 'extmetadata|url',
  });

  const data = await fetchJsonWithTimeout(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    {
      Accept: 'application/json',
      'User-Agent': WIKI_USER_AGENT,
    },
  );

  if (!isRecord(data) || !isRecord(data.query) || !isRecord(data.query.pages)) {
    return null;
  }

  const pages = Object.values(data.query.pages);
  for (const rawPage of pages) {
    if (!isRecord(rawPage)) continue;
    const page = rawPage as CommonsPage;
    if (page.missing !== undefined) continue;
    if (!Array.isArray(page.imageinfo) || page.imageinfo.length === 0) continue;

    const info = page.imageinfo[0];
    const ext = info.extmetadata;
    const licenseRaw = stripHtmlAndClamp(ext?.LicenseShortName?.value, 60);
    if (licenseRaw && NON_FREE_LICENSE_RE.test(licenseRaw)) {
      return null;
    }
    if (licenseRaw && !CC_PD_LICENSE_RE.test(licenseRaw)) {
      return null;
    }

    const attribution = stripHtmlAndClamp(ext?.Artist?.value, MAX_ATTRIBUTION_LEN);
    const pageUrl =
      typeof info.descriptionurl === 'string'
        ? ensureHttps(info.descriptionurl)
        : undefined;

    return {
      pageUrl,
      attribution,
      license: licenseRaw || 'CC / Wikimedia',
    };
  }

  return null;
}

async function resolveWikiPages(
  pages: WikiPageImage[],
  cleaned: CleanedGearQuery,
  isHintLookup: boolean,
  isSeriesPhoto: boolean,
  category?: GearPhotoCategory,
): Promise<GearPhotoResponse | null> {
  for (const page of pages) {
    if (!isHintLookup && !isRelevantWikiPage(page, cleaned, category)) {
      continue;
    }
    if (!page.pageimage || !isUsableWikiImageName(page.pageimage)) {
      continue;
    }
    const imageUrl = page.thumbnail?.source ? ensureHttps(page.thumbnail.source) : undefined;
    if (!imageUrl) continue;

    const meta = await fetchCommonsFileMetadata(page.pageimage);
    if (!meta) continue;

    const pageUrl =
      meta.pageUrl || (page.fullurl ? ensureHttps(page.fullurl) : undefined);

    return {
      found: true,
      source: 'wikimedia',
      imageUrl,
      pageUrl,
      attribution: meta.attribution || 'Wikimedia Commons',
      license: meta.license,
      title: page.title,
      ...(isSeriesPhoto ? { isSeriesPhoto: true } : {}),
    };
  }
  return null;
}

function extractWikiPagesFromResponse(data: unknown): WikiPageImage[] {
  if (!isRecord(data) || !isRecord(data.query) || !isRecord(data.query.pages)) {
    return [];
  }
  const pages: WikiPageImage[] = [];
  for (const rawPage of Object.values(data.query.pages)) {
    if (!isRecord(rawPage)) continue;
    pages.push(rawPage as WikiPageImage);
  }
  return pages;
}

async function fetchWikipediaPhoto(
  cleaned: CleanedGearQuery,
  category?: GearPhotoCategory,
): Promise<GearPhotoResponse | null> {
  const hint = findWikiSeriesHint(cleaned, category);

  if (hint) {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      origin: '*',
      redirects: '1',
      titles: hint.wikiTitle,
      prop: 'pageimages|info|description',
      inprop: 'url',
      piprop: 'thumbnail|name',
      pithumbsize: '640',
    });

    const data = await fetchJsonWithTimeout(
      `https://en.wikipedia.org/w/api.php?${params.toString()}`,
      {
        Accept: 'application/json',
        'User-Agent': WIKI_USER_AGENT,
      },
    );
    const pages = extractWikiPagesFromResponse(data);
    const hit = await resolveWikiPages(pages, cleaned, true, hint.isSeriesPhoto, category);
    if (hit) return hit;
  }

  // Only run general Wikipedia search when we have meaningful English/alphanumeric tokens.
  if (cleaned.englishTokens.length === 0) return null;

  const searchParams = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrsearch: cleaned.combinedSearch,
    gsrlimit: '4',
    prop: 'pageimages|info|description',
    inprop: 'url',
    piprop: 'thumbnail|name',
    pithumbsize: '640',
  });

  const searchData = await fetchJsonWithTimeout(
    `https://en.wikipedia.org/w/api.php?${searchParams.toString()}`,
    {
      Accept: 'application/json',
      'User-Agent': WIKI_USER_AGENT,
    },
  );
  const searchPages = extractWikiPagesFromResponse(searchData);
  return await resolveWikiPages(searchPages, cleaned, false, false, category);
}

function cleanCommonsFileTitle(rawTitle: string): string {
  return normalizeWhitespace(
    rawTitle
      .replace(/^File:/i, '')
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/_/g, ' '),
  );
}

function matchesCommonsStrictTitle(
  cleanTitle: string,
  cleaned: CleanedGearQuery,
): boolean {
  const lowerTitle = cleanTitle.toLowerCase();
  const compactTitle = compactAlphaNum(cleanTitle);

  const brandTokens = cleaned.brandTokens;
  const brandSet = new Set(brandTokens);
  const modelTokens = cleaned.englishTokens.filter(
    (t) => !brandSet.has(t) && !STOP_TOKENS.has(t),
  );

  // Exact multi-word model phrase match
  const modelPhrase = modelTokens.join(' ');
  if (modelTokens.length >= 2 && lowerTitle.includes(modelPhrase)) {
    return true;
  }

  let brandMatched = false;
  for (const b of brandTokens) {
    if (tokenMatchesText(b, lowerTitle, compactTitle)) {
      brandMatched = true;
      break;
    }
  }

  let modelMatches = 0;
  for (const m of modelTokens) {
    if (tokenMatchesText(m, lowerTitle, compactTitle)) {
      modelMatches += 1;
    }
  }

  if (brandMatched && modelMatches >= 1) return true;
  if (modelTokens.length >= 2 && modelMatches >= 2) return true;
  return false;
}

async function fetchCommonsDirectPhoto(
  cleaned: CleanedGearQuery,
): Promise<GearPhotoResponse | null> {
  if (cleaned.englishTokens.length === 0) return null;

  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrsearch: cleaned.combinedSearch,
    gsrlimit: '8',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime|size',
    iiurlwidth: '640',
  });

  const data = await fetchJsonWithTimeout(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    {
      Accept: 'application/json',
      'User-Agent': WIKI_USER_AGENT,
    },
  );

  if (!isRecord(data) || !isRecord(data.query) || !isRecord(data.query.pages)) {
    return null;
  }

  let best: { score: number; response: GearPhotoResponse } | null = null;

  for (const rawPage of Object.values(data.query.pages)) {
    if (!isRecord(rawPage)) continue;
    const page = rawPage as CommonsPage;
    const rawTitle = page.title ?? '';
    if (!rawTitle || !Array.isArray(page.imageinfo) || page.imageinfo.length === 0) {
      continue;
    }

    const info = page.imageinfo[0];
    if (!info.mime || !ALLOWED_COMMONS_MIMES.has(info.mime.toLowerCase())) {
      continue;
    }
    if (
      typeof info.width !== 'number' ||
      typeof info.height !== 'number' ||
      info.width < 300 ||
      info.height < 200
    ) {
      continue;
    }

    const cleanTitle = cleanCommonsFileTitle(rawTitle);
    const description =
      stripHtmlAndClamp(info.extmetadata?.ImageDescription?.value, 240) ?? '';
    if (COMMONS_REJECT_RE.test(cleanTitle) || COMMONS_REJECT_RE.test(description)) {
      continue;
    }

    if (!matchesCommonsStrictTitle(cleanTitle, cleaned)) {
      continue;
    }

    const license = stripHtmlAndClamp(
      info.extmetadata?.LicenseShortName?.value,
      60,
    );
    if (!license || NON_FREE_LICENSE_RE.test(license) || !CC_PD_LICENSE_RE.test(license)) {
      continue;
    }

    const imageUrl = ensureHttps(info.thumburl || info.url || '');
    if (!imageUrl) continue;

    const pageUrl =
      typeof info.descriptionurl === 'string'
        ? ensureHttps(info.descriptionurl)
        : undefined;
    const attribution =
      stripHtmlAndClamp(info.extmetadata?.Artist?.value, MAX_ATTRIBUTION_LEN) ||
      'Wikimedia Commons';

    // Score prefers higher match density and landscape/square product framing.
    const lowerTitle = cleanTitle.toLowerCase();
    const compactTitle = compactAlphaNum(cleanTitle);
    let score = 0;
    for (const token of cleaned.englishTokens) {
      if (tokenMatchesText(token, lowerTitle, compactTitle)) {
        score += STOP_TOKENS.has(token) ? 1 : 3;
      }
    }
    if (info.width >= 600) score += 1;

    if (!best || score > best.score) {
      best = {
        score,
        response: {
          found: true,
          source: 'wikimedia',
          imageUrl,
          pageUrl,
          attribution,
          license,
          title: cleanTitle,
        },
      };
    }
  }

  return best ? best.response : null;
}

async function fetchWikimediaPhoto(
  cleaned: CleanedGearQuery,
  category: GearPhotoCategory | undefined,
  logEvent: LogEventFn,
): Promise<GearPhotoResponse | null> {
  try {
    const wikiHit = await fetchWikipediaPhoto(cleaned, category);
    if (wikiHit) return wikiHit;
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'unknown error';
    logEvent('warn', 'gear_photo_wikipedia_error', {
      q: cleaned.combinedSearch,
      reason,
    });
  }

  try {
    const commonsHit = await fetchCommonsDirectPhoto(cleaned);
    if (commonsHit) return commonsHit;
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'unknown error';
    logEvent('warn', 'gear_photo_commons_error', {
      q: cleaned.combinedSearch,
      reason,
    });
  }

  // Fallback: when Wikipedia omits a pageimage (e.g., Fender Telecaster), search Commons by the series title.
  const hint = findWikiSeriesHint(cleaned, category);
  if (hint && hint.wikiTitle.toLowerCase() !== cleaned.cleaned.toLowerCase()) {
    try {
      const hintQuery = cleanGearQuery(hint.wikiTitle, cleaned.brandTokens.join(' '));
      const hintCommonsHit = await fetchCommonsDirectPhoto(hintQuery);
      if (hintCommonsHit) {
        return {
          ...hintCommonsHit,
          isSeriesPhoto: hint.isSeriesPhoto || hintCommonsHit.isSeriesPhoto,
        };
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'unknown error';
      logEvent('warn', 'gear_photo_commons_hint_error', {
        q: hint.wikiTitle,
        reason,
      });
    }
  }

  return null;
}

function buildNormalizedCacheRequest(
  origin: string,
  q: string,
  brand: string,
  category?: GearPhotoCategory,
): Request {
  const cacheUrl = new URL('/api/gear-photo', origin);
  cacheUrl.searchParams.set('q', q.toLowerCase());
  if (brand) {
    cacheUrl.searchParams.set('brand', brand.toLowerCase());
  }
  if (category) {
    cacheUrl.searchParams.set('category', category.toLowerCase());
  }
  return new Request(cacheUrl.toString(), { method: 'GET' });
}

export async function handleGearPhoto(
  request: Request,
  env: GearPhotoEnv,
  logEvent: LogEventFn,
): Promise<Response> {
  const url = new URL(request.url);
  const rawQ = normalizeWhitespace(url.searchParams.get('q') ?? '').slice(
    0,
    MAX_QUERY_LEN,
  );
  if (!rawQ) {
    return jsonPhotoResponse(
      { error: 'INVALID_QUERY', detail: 'Query parameter "q" is required' },
      400,
      'no-store',
    );
  }

  const brand = normalizeWhitespace(url.searchParams.get('brand') ?? '').slice(
    0,
    MAX_BRAND_LEN,
  );
  const rawCategory = (url.searchParams.get('category') ?? '').trim().toLowerCase();
  const category: GearPhotoCategory | undefined =
    rawCategory === 'guitar' || rawCategory === 'effector'
      ? rawCategory
      : undefined;

  const rakutenConfigured = Boolean(
    typeof env.RAKUTEN_APP_ID === 'string' && env.RAKUTEN_APP_ID.trim().length > 0,
  );

  const edgeCache = getEdgeCache();
  const cacheKey = buildNormalizedCacheRequest(url.origin, rawQ, brand, category);

  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        logEvent('log', 'gear_photo_cache_hit', { q: rawQ, brand, category });
        return cached;
      }
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'cache match error';
      logEvent('warn', 'gear_photo_cache_error', { op: 'match', reason });
    }
  }

  const cleaned = cleanGearQuery(rawQ, brand);
  const startMs = Date.now();
  let result: GearPhotoResponse | null = null;

  // Tier 1: Official Rakuten Ichiba Item Search API (when secret configured)
  if (rakutenConfigured) {
    try {
      result = await fetchRakutenPhoto(cleaned, env, logEvent);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'unknown error';
      logEvent('warn', 'gear_photo_rakuten_error', {
        q: rawQ,
        brand,
        reason,
      });
    }
  }

  // Tier 2: Wikimedia Commons + English Wikipedia CC/PD real photos
  if (!result) {
    result = await fetchWikimediaPhoto(cleaned, category, logEvent);
  }

  // Tier 3: Graceful miss
  const finalPayload: GearPhotoResponse = result ?? {
    found: false,
    source: 'none',
    rakutenConfigured,
  };

  const cacheMaxAge = finalPayload.found ? HIT_CACHE_MAX_AGE : MISS_CACHE_MAX_AGE;
  const response = jsonPhotoResponse(
    finalPayload,
    200,
    `public, max-age=${cacheMaxAge}`,
  );

  if (edgeCache) {
    try {
      await edgeCache.put(cacheKey, response.clone());
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'cache put error';
      logEvent('warn', 'gear_photo_cache_error', { op: 'put', reason });
    }
  }

  logEvent('log', 'gear_photo_resolved', {
    q: rawQ,
    brand,
    category,
    found: finalPayload.found,
    source: finalPayload.source,
    isSeriesPhoto: Boolean(finalPayload.isSeriesPhoto),
    rakutenConfigured,
    durationMs: Date.now() - startMs,
  });

  return response;
}
