import type {
  AiGuessPayload,
  AiGuessRequest,
  AiGuessResponse,
  AnswerRecord,
  GearCategory,
  GearItem,
  GearSubCategory,
} from '../types';
import { inferFeaturesFromHistory } from './inference.ts';

export class AiError extends Error {}

const STATUS_TIMEOUT_MS = 3000;
const GUESS_TIMEOUT_MS = 14000;

const VALID_SUBCATEGORIES = new Set<GearSubCategory>([
  'electric_solid',
  'electric_hollow',
  'electric_modern',
  'electric_radical',
  'acoustic',
  'classical',
  'extended_special',
  'overdrive',
  'distortion',
  'fuzz',
  'booster_preamp',
  'delay',
  'reverb',
  'modulation',
  'wah_filter',
  'pitch_octave',
  'dynamics_utility',
  'multi_amp_sim',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

function computeAccentHex(hex: string): string {
  if (!isValidHexColor(hex)) return '#e2e8f0';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  const mixTarget = luminance > 0.6 ? 32 : 240;
  const factor = 0.42;
  const nr = Math.round(r + (mixTarget - r) * factor);
  const ng = Math.round(g + (mixTarget - g) * factor);
  const nb = Math.round(b + (mixTarget - b) * factor);

  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
}

function mapVisualType(
  category: GearCategory,
  subCategory: GearSubCategory,
): GearItem['visualType'] {
  switch (subCategory) {
    case 'acoustic':
      return 'acoustic';
    case 'classical':
      return 'classical';
    case 'electric_hollow':
      return 'hollow';
    case 'electric_radical':
      return 'v_shape';
    case 'wah_filter':
      return 'wah_treadle';
    case 'multi_amp_sim':
      return 'multi_floor';
    case 'fuzz':
      return 'big_box';
    default:
      return category === 'guitar' ? 'strat' : 'compact_stomp';
  }
}

function toSafeSlug(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24)
    .replace(/_+$/g, '');
  return slug || 'gear';
}

function validateAiGuessResponse(data: unknown): AiGuessResponse | null {
  if (!isRecord(data)) return null;

  const provider =
    data.provider === 'gemini' ||
    data.provider === 'cloudflare-workers-ai' ||
    data.provider === 'fallback'
      ? data.provider
      : 'fallback';
  const reasoning = typeof data.reasoning === 'string' ? data.reasoning : undefined;

  if (data.action === 'ask') {
    if (typeof data.question !== 'string' || !data.question.trim()) {
      return null;
    }
    return {
      action: 'ask',
      question: data.question.trim(),
      hint: typeof data.hint === 'string' && data.hint.trim() ? data.hint.trim() : undefined,
      provider,
      reasoning,
    };
  }

  if (data.action === 'guess') {
    if (!isRecord(data.guess)) return null;
    const g = data.guess;
    if (
      typeof g.name !== 'string' ||
      !g.name.trim() ||
      typeof g.brand !== 'string' ||
      !g.brand.trim()
    ) {
      return null;
    }
    if (g.category !== 'guitar' && g.category !== 'effector') {
      return null;
    }
    if (
      typeof g.subCategory !== 'string' ||
      !VALID_SUBCATEGORIES.has(g.subCategory as GearSubCategory)
    ) {
      return null;
    }

    const subCategory = g.subCategory as GearSubCategory;
    const colorHex =
      typeof g.colorHex === 'string' && isValidHexColor(g.colorHex.trim())
        ? g.colorHex.trim()
        : g.category === 'guitar'
          ? '#b45309'
          : '#4f46e5';

    const payload: AiGuessPayload = {
      name: g.name.trim(),
      brand: g.brand.trim(),
      category: g.category,
      subCategory,
      subCategoryLabel:
        typeof g.subCategoryLabel === 'string' && g.subCategoryLabel.trim()
          ? g.subCategoryLabel.trim()
          : subCategory,
      era: typeof g.era === 'string' && g.era.trim() ? g.era.trim() : '不明',
      priceRange:
        typeof g.priceRange === 'string' && g.priceRange.trim() ? g.priceRange.trim() : '不明',
      colorHex,
      description: typeof g.description === 'string' ? g.description.trim() : '',
      famousUsers: Array.isArray(g.famousUsers)
        ? g.famousUsers.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
        : [],
      trivia: typeof g.trivia === 'string' ? g.trivia.trim() : '',
      confidence:
        typeof g.confidence === 'number' && Number.isFinite(g.confidence)
          ? Math.max(0, Math.min(1, g.confidence))
          : 0.78,
    };

    return {
      action: 'guess',
      guess: payload,
      provider,
      reasoning,
    };
  }

  return null;
}

/**
 * Worker 側の AI 推論エンジン利用可否を確認する（3秒タイムアウト）。
 * Vite 単体開発環境など /api/ai-status が存在しない場合でも例外を投げず unavailable を返す。
 */
export async function checkAiEngineStatus(): Promise<{ available: boolean; provider: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), STATUS_TIMEOUT_MS);

  try {
    const response = await fetch('/api/ai-status', {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      return { available: false, provider: 'none' };
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return { available: false, provider: 'none' };
    }

    const data: unknown = await response.json();
    if (
      isRecord(data) &&
      typeof data.available === 'boolean' &&
      typeof data.provider === 'string'
    ) {
      return { available: data.available, provider: data.provider };
    }
    return { available: false, provider: 'none' };
  } catch {
    return { available: false, provider: 'none' };
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * オープンワールド AI に次の質問または最終推測をリクエストする（14秒タイムアウト）。
 * 中断・無効な回答は null、通信エラーは表示用の AiError を返す。
 */
export async function requestAiOpenWorldStep(
  req: AiGuessRequest,
  signal?: AbortSignal,
): Promise<AiGuessResponse | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GUESS_TIMEOUT_MS);

  try {
    const response = await fetch('/api/ai-guess', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(req),
      signal: signal ? AbortSignal.any([controller.signal, signal]) : controller.signal,
    });

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const code = isRecord(data) ? data.error : null;
      if (code === 'AI_DAILY_LIMIT') throw new AiError('AIの本日分の利用枠に達しました。');
      if (code === 'AI_RATE_LIMIT' || response.status === 429)
        throw new AiError('AIへのリクエストが集中しています。少し待って再試行してください。');
      if (code === 'AI_TIMEOUT') throw new AiError('AIの応答がタイムアウトしました。');
      if (code === 'AI_INVALID_OUTPUT') return null;
      throw new AiError('AIサービスを利用できません。時間をおいて再試行してください。');
    }
    return validateAiGuessResponse(data);
  } catch (error) {
    if (signal?.aborted) return null;
    if (controller.signal.aborted)
      throw new AiError('AIが14秒以内に応答しませんでした。再試行できます。');
    if (error instanceof AiError) throw error;
    throw new AiError('AIに接続できません。ネットワークを確認してください。');
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * LLM が特定した未収録機材を、推測カード表示 & Supabase custom_gears 保存に使える GearItem に変換する。
 */
export function buildGearItemFromAiGuess(
  payload: AiGuessPayload,
  history: AnswerRecord[],
): GearItem {
  const slug = toSafeSlug(`${payload.brand}_${payload.name}`);
  const id = `ai_${slug}_${Date.now().toString(36)}`;
  const colorHex = isValidHexColor(payload.colorHex)
    ? payload.colorHex
    : payload.category === 'guitar'
      ? '#b45309'
      : '#4f46e5';

  return {
    id,
    name: payload.name,
    brand: payload.brand,
    category: payload.category,
    subCategory: payload.subCategory,
    subCategoryLabel: payload.subCategoryLabel,
    era: payload.era,
    priceRange: payload.priceRange,
    colorHex,
    accentHex: computeAccentHex(colorHex),
    visualType: mapVisualType(payload.category, payload.subCategory),
    description: payload.description,
    famousUsers: payload.famousUsers,
    trivia: payload.trivia,
    features: inferFeaturesFromHistory(payload.category, history),
    isCustom: true,
  };
}
