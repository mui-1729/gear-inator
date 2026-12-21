import { DETAIL_QUESTIONS } from '../src/data/variants';
import { BUILTIN_GEARS } from '../src/data/index';
import { needsModelDetail } from '../src/engine/modelName';
import { handleGearPhoto } from './gearPhoto';

export interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  AI?: { run(model: string, input: unknown): Promise<unknown> };
  GEMINI_API_KEY?: string;
  RAKUTEN_APP_ID?: string;
  RAKUTEN_AFFILIATE_ID?: string;
}

type GearCategory = 'guitar' | 'effector';
type GameMode = 'all' | 'guitar' | 'effector';
type AnswerValue = 'yes' | 'probably_yes' | 'unknown' | 'probably_no' | 'no';

type GearSubCategory =
  | 'electric_solid'
  | 'electric_hollow'
  | 'electric_modern'
  | 'electric_radical'
  | 'acoustic'
  | 'classical'
  | 'extended_special'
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

interface AiGuessRequest {
  mode: GameMode;
  history: { question: string; answer: AnswerValue }[];
  excludedNames: string[];
  topBayesCandidates: { name: string; brand: string; score: number }[];
  turnCount: number;
}

interface AiGuessPayload {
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

interface AiGuessResponse {
  action: 'ask' | 'guess';
  question?: string;
  hint?: string;
  guess?: AiGuessPayload;
  provider: 'cloudflare-workers-ai' | 'gemini' | 'fallback';
  reasoning?: string;
}

const MAX_BODY_BYTES = 32 * 1024;
const MAX_HISTORY_ITEMS = 40;
const MAX_EXCLUDED_ITEMS = 30;
const MAX_TOP_CANDIDATES = 10;
const GEMINI_TIMEOUT_MS = 8500;
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const WORKERS_AI_MODELS = [
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-3.1-8b-instruct',
] as const;

const VALID_MODES = new Set<GameMode>(['all', 'guitar', 'effector']);
const VALID_ANSWERS = new Set<AnswerValue>(['yes', 'probably_yes', 'unknown', 'probably_no', 'no']);

const SUBCATEGORY_LABELS: Record<GearSubCategory, string> = {
  electric_solid: 'ソリッドエレキギター',
  electric_hollow: 'ホロウ／セミアコギター',
  electric_modern: 'モダン／ハイテクエレキ',
  electric_radical: '変形ギター',
  acoustic: 'アコースティックギター',
  classical: 'クラシック／ナイロンギター',
  extended_special: '多弦・特殊ギター',
  overdrive: 'オーバードライブ',
  distortion: 'ディストーション',
  fuzz: 'ファズ',
  booster_preamp: 'ブースター／プリアンプ',
  delay: 'ディレイ',
  reverb: 'リバーブ',
  modulation: 'モジュレーション',
  wah_filter: 'ワウ／フィルター',
  pitch_octave: 'ピッチ／オクターブ',
  dynamics_utility: 'コンプ／EQ／ユーティリティ',
  multi_amp_sim: 'マルチ／アンプシミュレーター',
};

const GUITAR_SUBCATEGORIES = new Set<GearSubCategory>([
  'electric_solid',
  'electric_hollow',
  'electric_modern',
  'electric_radical',
  'acoustic',
  'classical',
  'extended_special',
]);

const VALID_SUBCATEGORIES = new Set<string>(Object.keys(SUBCATEGORY_LABELS));

const ANSWER_LABELS_JA: Record<AnswerValue, string> = {
  yes: 'はい',
  probably_yes: 'たぶんはい',
  unknown: 'わからない',
  probably_no: 'たぶんいいえ',
  no: 'いいえ',
};

class PayloadTooLargeError extends Error {
  constructor() {
    super('REQUEST_BODY_TOO_LARGE');
    this.name = 'PayloadTooLargeError';
  }
}

class InvalidJsonError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidJsonError';
  }
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function logEvent(
  level: 'log' | 'warn' | 'error',
  event: string,
  fields: Record<string, unknown>,
): void {
  const line = JSON.stringify({
    event,
    ts: new Date().toISOString(),
    ...fields,
  });
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function normalizeModelName(name: string): string {
  return name.toLowerCase().replace(/[\s\-_/・()（）]+/g, '');
}

async function readBoundedJson(request: Request, maxBytes: number): Promise<unknown> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader !== null) {
    const declared = Number(contentLengthHeader);
    if (Number.isFinite(declared) && declared > maxBytes) {
      throw new PayloadTooLargeError();
    }
  }

  if (!request.body) {
    throw new InvalidJsonError('Request body is empty');
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new PayloadTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  if (totalBytes === 0) {
    throw new InvalidJsonError('Request body is empty');
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder('utf-8', { fatal: false }).decode(merged);
  try {
    return JSON.parse(text);
  } catch {
    throw new InvalidJsonError('Invalid JSON payload');
  }
}

function validateAiGuessRequest(raw: unknown): AiGuessRequest | string {
  if (!isRecord(raw)) {
    return 'Payload must be a JSON object';
  }

  const mode = raw.mode;
  if (typeof mode !== 'string' || !VALID_MODES.has(mode as GameMode)) {
    return 'mode must be one of "all", "guitar", or "effector"';
  }

  const turnCount = raw.turnCount;
  if (
    typeof turnCount !== 'number' ||
    !Number.isFinite(turnCount) ||
    turnCount < 0 ||
    turnCount > 200
  ) {
    return 'turnCount must be a finite number between 0 and 200';
  }

  if (!Array.isArray(raw.history)) {
    return 'history must be an array';
  }
  const history: AiGuessRequest['history'] = [];
  for (const entry of raw.history.slice(-MAX_HISTORY_ITEMS)) {
    if (!isRecord(entry)) {
      return 'Each history entry must be an object';
    }
    const question = sanitizeText(entry.question, 220);
    const answer = entry.answer;
    if (!question || typeof answer !== 'string' || !VALID_ANSWERS.has(answer as AnswerValue)) {
      return 'Each history entry requires a non-empty question and valid answer';
    }
    history.push({ question, answer: answer as AnswerValue });
  }

  if (!Array.isArray(raw.excludedNames)) {
    return 'excludedNames must be an array';
  }
  const excludedNames: string[] = [];
  for (const entry of raw.excludedNames.slice(0, MAX_EXCLUDED_ITEMS)) {
    if (typeof entry !== 'string') {
      return 'excludedNames entries must be strings';
    }
    const trimmed = sanitizeText(entry, 120);
    if (trimmed) excludedNames.push(trimmed);
  }

  if (!Array.isArray(raw.topBayesCandidates)) {
    return 'topBayesCandidates must be an array';
  }
  const topBayesCandidates: AiGuessRequest['topBayesCandidates'] = [];
  for (const entry of raw.topBayesCandidates.slice(0, MAX_TOP_CANDIDATES)) {
    if (!isRecord(entry)) {
      return 'Each topBayesCandidates entry must be an object';
    }
    const name = sanitizeText(entry.name, 120);
    const brand = sanitizeText(entry.brand, 80);
    const score = entry.score;
    if (!name || !brand || typeof score !== 'number' || !Number.isFinite(score)) {
      return 'Each topBayesCandidates entry requires name, brand, and numeric score';
    }
    topBayesCandidates.push({
      name,
      brand,
      score: Math.max(0, Math.min(1, score)),
    });
  }

  return {
    mode: mode as GameMode,
    history,
    excludedNames,
    topBayesCandidates,
    turnCount: Math.floor(turnCount),
  };
}

function buildSystemPrompt(): string {
  const allowedSubCategories = Object.keys(SUBCATEGORY_LABELS).join(' | ');
  return [
    'あなたは世界最高峰のギター＆エフェクター専門AI「AMP-9000」です。',
    'アキネーター形式で、ユーザーが思い浮かべているギター本体またはエフェクター（既存データベース未収録のマイナーモデル、最新機種、国産ブティック、海外ハンドメイド、シグネチャーモデル、ヴィンテージレア機を含む）をオープンワールド知識でズバリ特定してください。',
    '',
    '【厳守ルール】',
    '1. これまでの Q&A 履歴（history）を熟読し、絶対に過去の質問と重複・包含・矛盾する質問をしないこと。',
    '   - 例：既に特定ブランドと判明しているのに国籍や別ブランドを聞かない。',
    '   - 例：既にエレキと確定しているのにアコギの特徴を聞かない。',
    '   - 例：既に2000年代以降と確定しているのに1980年代以前を聞かない。',
    '   - 例：既に歪み系と確定しているのに空間系やワウの質問をしない。',
    '2. excludedNames に挙げられた機種（既に外れた候補）は絶対に再提案しないこと。',
    '3. topBayesCandidates はローカルベイズ推論の上位参考候補だが、既存DB外の機種の可能性も高く、履歴と矛盾する場合は大胆にDB外の本命を推理すること。',
    '4. 1機種に絞れない場合は action を "ask" にし、ユーザーが「はい／いいえ」で直感的に答えられる鋭い1問を日本語で作ること。',
    '5. 型番またはシリーズ・仕様を含む単一モデルを区別できた場合だけ action="guess"。Stratocaster、Les Paul、Tube Screamer等の総称、複数モデルの併記、根拠のない年式の補完は禁止。',
    `6. subCategory は必ず次のいずれかの文字列のみ使用すること: ${allowedSubCategories}`,
    '7. colorHex はその機材の象徴的なカラーを "#RRGGBB" 形式で返すこと。',
    '9. 質問は外観・スイッチ・端子・搭載PUなど、候補を分ける観察可能な特徴を1つだけ聞くこと。型番やシリーズ名そのものを聞かない。見分けにくい木材、内部の回路、好みのジャンルより、ネジの本数、スイッチやノブの位置、印刷された文字を優先する。',
    '8. 出力は前置きやMarkdownのコードフェンスを一切付けず、厳格なJSONオブジェクト1個のみを返すこと。',
    '',
    '【"ask" 時の出力JSONスキーマ】',
    '{"action":"ask","question":"日本語のはい/いいえで答えやすい1問","hint":"短いヒント","reasoning":"この質問で切り分けたい狙い"}',
    '',
    '【"guess" 時の出力JSONスキーマ】',
    '{"action":"guess","guess":{"name":"正式モデル名","brand":"ブランド名","category":"guitar"|"effector","subCategory":"有効なGearSubCategory","subCategoryLabel":"日本語カテゴリ名","era":"発売年代例: 2010年代","priceRange":"価格帯目安例: 3〜4万円","colorHex":"#RRGGBB","description":"日本語の簡潔な解説(100文字前後)","famousUsers":["代表的な使用ギタリスト"],"trivia":"日本語の通なトリビア(80文字前後)","confidence":0.85},"reasoning":"推理根拠"}',
  ].join('\n');
}

function buildUserPrompt(req: AiGuessRequest): string {
  const modeLabel =
    req.mode === 'guitar'
      ? 'ギター本体のみ'
      : req.mode === 'effector'
        ? 'エフェクターのみ'
        : 'ギターまたはエフェクター';

  const historyLines =
    req.history.length > 0
      ? req.history.map((h, i) => `Q${i + 1}. ${h.question} -> ${ANSWER_LABELS_JA[h.answer]}`)
      : ['（まだ回答履歴なし）'];

  const excludedText = req.excludedNames.length > 0 ? req.excludedNames.join(' / ') : 'なし';

  const candidateLines =
    req.topBayesCandidates.length > 0
      ? req.topBayesCandidates.map(
          (c, i) => `${i + 1}. ${c.brand} ${c.name} (${Math.round(c.score * 100)}%)`,
        )
      : ['（候補なし）'];

  const turnInstruction = '名称の大分類しか分からない場合は追加質問をしてください。';

  return [
    `対象モード: ${modeLabel}`,
    `現在の質問回数 (turnCount): ${req.turnCount}`,
    '',
    '【これまでの Q&A 履歴】',
    ...historyLines,
    '',
    `【既に外した候補 (再提案禁止)】: ${excludedText}`,
    '',
    '【参考ベイズ上位候補】',
    ...candidateLines,
    '',
    turnInstruction,
    '厳格なJSONオブジェクト1個のみで回答してください。',
  ].join('\n');
}

function extractJsonObject(raw: unknown): unknown | null {
  if (isRecord(raw)) {
    return raw;
  }
  if (typeof raw !== 'string') {
    return null;
  }

  let text = raw.trim();
  if (!text) return null;

  // 1. Direct JSON parse
  try {
    return JSON.parse(text);
  } catch {
    // continue to fenced/balanced extraction
  }

  // 2. Markdown code fence extraction
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim());
    } catch {
      text = fenceMatch[1].trim();
    }
  }

  // 3. Balanced brace scan for first valid JSON object
  const start = text.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        const candidate = text.slice(start, i + 1);
        try {
          return JSON.parse(candidate);
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}

// Reuse the catalog's visible discriminators before asking the provider for a model.
function stratClue(req: AiGuessRequest): AiGuessResponse | null {
  const answer = (pattern: RegExp) => req.history.find((h) => pattern.test(h.question))?.answer;
  const yes = (pattern: RegExp) => answer(pattern) === 'yes';
  const layout =
    yes(/ピックアップが3基/) && yes(/トレモロアーム/) && answer(/姉妹ブランド/) === 'no';
  if (
    req.mode === 'effector' ||
    (!yes(/ストラト|Stratocaster/i) && !layout) ||
    !yes(/Fender|フェンダー/i) ||
    yes(/姉妹ブランド/)
  )
    return null;
  const screws = /6点支持|ネジ.*6本|6本.*ネジ/;
  const mexico = /Mexico|メキシコ/i;
  const japan = /Made in Japan|日本製ですか|日本で製造/i;
  const push = /プッシュ|トーンノブ.*押/;
  const prompts: [RegExp, string][] = [[screws, 'screws']];
  if (yes(japan) || yes(screws) || answer(mexico) === 'no') prompts.push([japan, 'mij']);
  if (!yes(screws) && !yes(japan)) {
    prompts.push([mexico, 'mexico']);
    if (yes(mexico)) prompts.push([/エッジ|指板の縁/, 'rolled']);
    else if (answer(mexico) === 'no') {
      prompts.push([push, 'push']);
      prompts.push([/Noiseless|ノイズレス/i, 'noiseless']);
    }
  }
  const clues: Record<string, number> = {};
  for (const [pattern, id] of prompts) {
    const value = answer(pattern);
    if (value === 'yes' || value === 'no') clues['detail_' + id] = Number(value === 'yes');
  }
  if (yes(mexico) && !yes(japan)) clues.detail_mij = 0;
  const bridge = /リアのピックアップは2列|ハムバッカーが1基/;
  if (yes(/シングルコイル3基|シングルコイルが3基/)) clues.detail_bridge = 0;
  else if (yes(bridge)) clues.detail_bridge = 1;
  else if (answer(bridge) === 'no') clues.detail_bridge = 0;
  else if (answer(bridge) === undefined && answer(screws) === 'no')
    prompts.push([bridge, 'bridge']);
  if (yes(japan) && yes(mexico)) return null;
  const vintageJapan = yes(japan) && yes(screws) && clues.detail_bridge !== 1;
  if (vintageJapan || (clues.detail_screws === 0 && clues.detail_bridge !== undefined)) {
    let matches = BUILTIN_GEARS.filter(
      (g) =>
        g.features.detail_screws === 0 &&
        Object.entries(g.features).every(
          ([key, value]) => !key.startsWith('detail_') || clues[key] === value,
        ),
    );
    if (vintageJapan) {
      matches = BUILTIN_GEARS.filter(
        (g) => g.features.detail_mij === 1 && g.features.detail_screws === 1,
      );
      const checks: [RegExp, string, string][] = [
        [
          /ラージヘッド|ヘッド.*大き/,
          'g_70s_large_head_spec',
          'ヘッドの先端が大きく膨らんだラージヘッドですか？',
        ],
        [/メイプル指板|指板.*明る/, 'g_maple_fingerboard', '指板は明るい色のメイプルですか？'],
        [/ラッカー/, 'detail_lacquer', 'ボディはラッカー仕上げですか？'],
      ];
      for (const [pattern, key, question] of checks) {
        const value = answer(pattern);
        if (matches.length <= 1) break;
        if (value === undefined) return { action: 'ask', provider: 'fallback', question };
        if (value === 'yes' || value === 'no')
          matches = matches.filter((g) => (g.features[key] ?? 0) > 0.5 === (value === 'yes'));
      }
    }
    if (matches.length === 1) {
      const model = matches[0];
      if (req.excludedNames.some((n) => normalizeModelName(n) === normalizeModelName(model.name)))
        return null;
      const {
        name,
        brand,
        category,
        subCategory,
        subCategoryLabel,
        era,
        priceRange,
        colorHex,
        description,
        famousUsers,
        trivia,
      } = model;
      return {
        action: 'guess',
        provider: 'fallback',
        reasoning: '製造国、ブリッジと追加の仕様が図鑑の候補に一致しました。',
        guess: {
          name,
          brand,
          category,
          subCategory,
          subCategoryLabel,
          era,
          priceRange,
          colorHex,
          description,
          famousUsers,
          trivia,
          confidence: 0.8,
        },
      };
    }
  }
  const next = prompts.find(([pattern]) => answer(pattern) === undefined);
  const q = next && DETAIL_QUESTIONS.find((item) => item.id === 'detail_' + next[1]);
  return q ? { action: 'ask', provider: 'fallback', question: q.text, hint: q.hint } : null;
}

function validateAiOutput(
  raw: unknown,
  provider: 'gemini' | 'cloudflare-workers-ai',
  req: AiGuessRequest,
): AiGuessResponse | null {
  const parsed = extractJsonObject(raw);
  if (!isRecord(parsed)) return null;

  const action = parsed.action;
  const reasoning = sanitizeText(parsed.reasoning, 260) || undefined;

  if (action === 'ask') {
    const question = sanitizeText(parsed.question, 200);
    if (!question || question.length < 4) return null;
    if (req.history.some((h) => normalizeModelName(h.question) === normalizeModelName(question)))
      return null;
    if (/ボディ.*(?:材質|アルダー|マホガニー|アッシュ)|型番は|モデル名は/.test(question))
      return null;
    const hint = sanitizeText(parsed.hint, 160) || undefined;
    return {
      action: 'ask',
      question,
      hint,
      provider,
      reasoning,
    };
  }

  if (action === 'guess') {
    if (!isRecord(parsed.guess)) return null;
    const g = parsed.guess;

    const name = sanitizeText(g.name, 120);
    const brand = sanitizeText(g.brand, 80);
    if (!name || !brand) return null;

    // Two clues (maker + pickup layout) cannot identify a Stratocaster edition.
    const strat = /stratocaster|ストラト|\bstrat\b/i.test(name);
    const evidence = req.history
      .filter((h) => h.answer !== 'unknown')
      .map((h) => h.question)
      .join(' ');
    const edition =
      /メキシコ|mexico|noiseless|プッシュ|ネック裏|エッジ|製造国|ラージヘッド|ヴィンテージ|ペグ|製造年|日本製|米国製|アメリカ製|USA製|V.Mod/i;
    if (
      strat &&
      req.history.some((h) => /Made in Japan/i.test(h.question) && h.answer === 'yes') &&
      /American |Made in Mexico|Player (II )?Stratocaster/i.test(name)
    )
      return null;
    if (needsModelDetail(brand, name) || (strat && !edition.test(evidence))) {
      const prompts: [RegExp, string][] = strat
        ? [
            [/Mexico|メキシコ/i, 'ヘッド裏などに「Made in Mexico」の表記がありますか？'],
            [/プッシュ|トーンノブ/i, 'トーンノブを押し込むと配線が切り替わりますか？'],
            [/Noiseless/i, 'ピックアップに「Noiseless」の表記がありますか？'],
            [/エッジ/, '指板の縁が工場出荷時から丸く加工されていますか？'],
          ]
        : req.mode === 'guitar' || g.category === 'guitar'
          ? [
              [/ヘッド裏|製造国/, 'ヘッド裏に米国製を示す表記がありますか？'],
              [/ペグ/, 'ペグの背面に弦を固定するダイヤルがありますか？'],
            ]
          : [
              [/モード切替/, '表面にモード切替用の小さなスイッチがありますか？'],
              [/ノブ.*3/, '表面の回転ノブは3個ですか？'],
            ];
      const next = prompts.find(([pattern]) => !req.history.some((h) => pattern.test(h.question)));
      if (!next) return null;
      return { action: 'ask', question: next[1], provider, reasoning: '仕様の違いを確認します。' };
    }

    const normalizedExcluded = new Set(req.excludedNames.map(normalizeModelName));
    if (
      normalizedExcluded.has(normalizeModelName(name)) ||
      normalizedExcluded.has(normalizeModelName(`${brand} ${name}`))
    ) {
      return null;
    }

    const rawSubCategory = sanitizeText(g.subCategory, 40);
    if (!VALID_SUBCATEGORIES.has(rawSubCategory)) {
      return null;
    }
    const subCategory = rawSubCategory as GearSubCategory;

    const expectedCategory: GearCategory = GUITAR_SUBCATEGORIES.has(subCategory)
      ? 'guitar'
      : 'effector';
    const rawCategory = g.category;
    const category: GearCategory =
      rawCategory === 'guitar' || rawCategory === 'effector' ? rawCategory : expectedCategory;
    if (category !== expectedCategory) {
      return null;
    }

    const rawColor = sanitizeText(g.colorHex, 16);
    const colorHex = /^#[0-9a-fA-F]{6}$/.test(rawColor)
      ? rawColor
      : category === 'guitar'
        ? '#b45309'
        : '#4f46e5';

    const famousUsers: string[] = [];
    if (Array.isArray(g.famousUsers)) {
      for (const u of g.famousUsers.slice(0, 5)) {
        const cleaned = sanitizeText(u, 80);
        if (cleaned) famousUsers.push(cleaned);
      }
    }

    const rawConfidence = typeof g.confidence === 'number' ? g.confidence : 0.78;
    const confidence = Number.isFinite(rawConfidence)
      ? Math.max(0.05, Math.min(1, rawConfidence))
      : 0.78;

    return {
      action: 'guess',
      guess: {
        name,
        brand,
        category,
        subCategory,
        subCategoryLabel: sanitizeText(g.subCategoryLabel, 60) || SUBCATEGORY_LABELS[subCategory],
        era: sanitizeText(g.era, 40) || '不明',
        priceRange: sanitizeText(g.priceRange, 60) || '不明',
        colorHex,
        description:
          sanitizeText(g.description, 320) ||
          `${brand} が手がける ${SUBCATEGORY_LABELS[subCategory]}。`,
        famousUsers,
        trivia: sanitizeText(g.trivia, 260) || '回答内容からオープンワールド知識で特定しました。',
        confidence,
      },
      provider,
      reasoning,
    };
  }

  return null;
}

function extractWorkersAiText(result: unknown): unknown {
  if (!isRecord(result)) return result;
  if ('response' in result) {
    return result.response;
  }
  if (Array.isArray(result.choices) && result.choices.length > 0) {
    const first = result.choices[0];
    if (isRecord(first) && isRecord(first.message) && 'content' in first.message) {
      return first.message.content;
    }
  }
  return result;
}

async function callGemini(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string,
  req: AiGuessRequest,
): Promise<AiGuessResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.25,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status}`);
    }

    const data: unknown = await response.json();
    if (!isRecord(data) || !Array.isArray(data.candidates) || data.candidates.length === 0) {
      throw new Error('Gemini returned empty candidates');
    }

    const first = data.candidates[0];
    if (!isRecord(first) || !isRecord(first.content) || !Array.isArray(first.content.parts)) {
      throw new Error('Gemini response content malformed');
    }

    const textPart = first.content.parts.find(
      (part): part is Record<string, unknown> =>
        isRecord(part) && typeof part.text === 'string' && part.text.trim().length > 0,
    );
    if (!textPart) {
      throw new Error('Gemini returned no text part');
    }

    const validated = validateAiOutput(textPart.text, 'gemini', req);
    if (!validated) {
      throw new Error('Gemini JSON failed validation');
    }
    return validated;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function callWorkersAiModel(
  ai: NonNullable<Env['AI']>,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  req: AiGuessRequest,
): Promise<AiGuessResponse> {
  const result = await ai.run(model, {
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.25,
    max_tokens: 700,
  });

  const payload = extractWorkersAiText(result);
  const validated = validateAiOutput(payload, 'cloudflare-workers-ai', req);
  if (!validated) {
    throw new Error(`Workers AI (${model}) output failed validation`);
  }
  return validated;
}

function getAvailableProvider(env: Env): 'gemini' | 'cloudflare-workers-ai' | 'none' {
  if (typeof env.GEMINI_API_KEY === 'string' && env.GEMINI_API_KEY.trim().length > 0) {
    return 'gemini';
  }
  if (env.AI) {
    return 'cloudflare-workers-ai';
  }
  return 'none';
}

async function handleAiGuess(request: Request, env: Env): Promise<Response> {
  const requestId = crypto.randomUUID().slice(0, 8);

  let rawBody: unknown;
  try {
    rawBody = await readBoundedJson(request, MAX_BODY_BYTES);
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      logEvent('warn', 'ai_guess_payload_too_large', { requestId });
      return jsonResponse({ error: 'PAYLOAD_TOO_LARGE', maxBytes: MAX_BODY_BYTES }, 413);
    }
    if (err instanceof InvalidJsonError) {
      return jsonResponse({ error: 'INVALID_JSON', detail: err.message }, 400);
    }
    throw err;
  }

  const validatedReq = validateAiGuessRequest(rawBody);
  if (typeof validatedReq === 'string') {
    return jsonResponse({ error: 'INVALID_REQUEST', detail: validatedReq }, 400);
  }

  logEvent('log', 'ai_guess_start', {
    requestId,
    mode: validatedReq.mode,
    turnCount: validatedReq.turnCount,
    historyCount: validatedReq.history.length,
    excludedCount: validatedReq.excludedNames.length,
  });

  const clue = stratClue(validatedReq);
  if (clue) return jsonResponse(clue, 200);
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(validatedReq);
  const failures: string[] = [];

  // 1. Primary: Gemini REST API (if GEMINI_API_KEY is configured)
  const geminiKey = typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
  if (geminiKey) {
    const startMs = Date.now();
    try {
      const result = await callGemini(geminiKey, systemPrompt, userPrompt, validatedReq);
      logEvent('log', 'ai_provider_ok', {
        requestId,
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        action: result.action,
        durationMs: Date.now() - startMs,
      });
      return jsonResponse(result, 200);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'unknown error';
      failures.push(`gemini: ${reason}`);
      logEvent('warn', 'ai_provider_fail', {
        requestId,
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        reason,
        durationMs: Date.now() - startMs,
      });
    }
  }

  // 2. Fallback: Cloudflare Workers AI (70B -> 8B)
  if (env.AI) {
    for (const model of WORKERS_AI_MODELS) {
      const startMs = Date.now();
      try {
        const result = await callWorkersAiModel(
          env.AI,
          model,
          systemPrompt,
          userPrompt,
          validatedReq,
        );
        logEvent('log', 'ai_provider_ok', {
          requestId,
          provider: 'cloudflare-workers-ai',
          model,
          action: result.action,
          durationMs: Date.now() - startMs,
        });
        return jsonResponse(result, 200);
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'unknown error';
        failures.push(`${model}: ${reason}`);
        // Both models share the account's daily allocation.
        if (/\b3036\b|daily free allocation/i.test(reason)) break;
        logEvent('warn', 'ai_provider_fail', {
          requestId,
          provider: 'cloudflare-workers-ai',
          model,
          reason,
          durationMs: Date.now() - startMs,
        });
      }
    }
  }

  const detail =
    failures.length > 0 ? failures.join(' | ') : 'No AI provider binding or secret configured';
  logEvent('error', 'ai_unavailable', { requestId, detail });
  const error = /\b3036\b|daily free allocation/i.test(detail)
    ? 'AI_DAILY_LIMIT'
    : /\b429\b|rate limit/i.test(detail)
      ? 'AI_RATE_LIMIT'
      : /timed out|timeout|aborted/i.test(detail)
        ? 'AI_TIMEOUT'
        : /failed validation|malformed|empty candidates|no text part/i.test(detail)
          ? 'AI_INVALID_OUTPUT'
          : 'AI_UNAVAILABLE';
  return jsonResponse(
    { error, requestId },
    error === 'AI_DAILY_LIMIT' || error === 'AI_RATE_LIMIT' ? 429 : 503,
  );
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/ai-status') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
      }
      const provider = getAvailableProvider(env);
      const available = provider !== 'none';
      const rakutenPhoto = Boolean(
        typeof env.RAKUTEN_APP_ID === 'string' && env.RAKUTEN_APP_ID.trim().length > 0,
      );
      logEvent('log', 'ai_status', { available, provider, rakutenPhoto });
      return jsonResponse({ available, provider, rakutenPhoto }, 200);
    }

    if (url.pathname === '/api/gear-photo') {
      if (request.method !== 'GET') {
        return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
      }
      try {
        return await handleGearPhoto(request, env, logEvent);
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'unexpected error';
        logEvent('error', 'gear_photo_internal_error', { reason });
        return jsonResponse({ error: 'INTERNAL_ERROR' }, 500);
      }
    }

    if (url.pathname === '/api/ai-guess') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
      }
      try {
        return await handleAiGuess(request, env);
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'unexpected error';
        logEvent('error', 'ai_guess_internal_error', { reason });
        return jsonResponse({ error: 'INTERNAL_ERROR' }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
