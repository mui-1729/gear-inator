import { QUESTION_MAP } from '../data/questions';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AnswerRecord, GameMode, GearItem } from '../types';

export interface GlobalStats {
  totalGames: number;
  genieWins: number;
  playerWins: number;
  bestQuestions: number | null;
}

export interface TrendingGearEntry {
  gearId: string;
  gearName: string;
  count: number;
}

/**
 * 最近みんなが思い浮かべた人気機材 TOP5 を取得
 */
export async function fetchTrendingGears(): Promise<TrendingGearEntry[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('play_sessions')
    .select('gear_id, gear_name')
    .order('created_at', { ascending: false })
    .limit(120);

  if (error || !data) throw error ?? new Error('Missing cloud data');

  const counts = new Map<string, TrendingGearEntry>();
  for (const row of data) {
    const id = String(row.gear_id);
    const prev = counts.get(id);
    if (prev) {
      prev.count += 1;
    } else {
      counts.set(id, { gearId: id, gearName: String(row.gear_name), count: 1 });
    }
  }
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

export interface CommunityVoteMap {
  [gearId: string]: Record<string, { scoreSum: number; voteCount: number }>;
}

/**
 * Supabase から世界中のプレイヤーが追加したカスタム機材を取得
 */
export async function fetchCommunityCustomGears(): Promise<GearItem[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('custom_gears')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (error || !data) throw error ?? new Error('Missing cloud data');

  return data.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    brand: String(row.brand),
    category: row.category === 'guitar' ? 'guitar' : 'effector',
    subCategory: row.sub_category,
    subCategoryLabel: String(row.sub_category_label),
    era: String(row.era || 'ユーザー登録'),
    priceRange: String(row.price_range || 'カスタム'),
    colorHex: String(row.color_hex || '#f59e0b'),
    accentHex: String(row.accent_hex || '#fef08a'),
    visualType: row.visual_type || (row.category === 'guitar' ? 'strat' : 'compact_stomp'),
    description: String(row.description || ''),
    famousUsers: Array.isArray(row.famous_users) ? row.famous_users.map(String) : [],
    trivia: String(row.trivia || ''),
    features:
      row.features && typeof row.features === 'object'
        ? (row.features as Record<string, number>)
        : {},
    isCustom: true,
  }));
}

/**
 * 新しいカスタム機材を Supabase に共有保存
 */
export async function pushCommunityCustomGear(gear: GearItem): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  const { error } = await supabase.from('custom_gears').insert({
    id: gear.id,
    name: gear.name,
    brand: gear.brand,
    category: gear.category,
    sub_category: gear.subCategory,
    sub_category_label: gear.subCategoryLabel,
    era: gear.era,
    price_range: gear.priceRange,
    color_hex: gear.colorHex,
    accent_hex: gear.accentHex,
    visual_type: gear.visualType,
    description: gear.description,
    famous_users: gear.famousUsers,
    trivia: gear.trivia,
    features: gear.features,
  });
  return !error;
}

/**
 * グローバル戦績（全プレイヤー合算）を取得
 */
export async function fetchGlobalStats(): Promise<GlobalStats | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.from('global_play_stats').select('*').single();
  if (error || !data) throw error ?? new Error('Missing cloud data');
  return {
    totalGames: Number(data.total_games ?? 0),
    genieWins: Number(data.genie_wins ?? 0),
    playerWins: Number(data.player_wins ?? 0),
    bestQuestions: data.best_questions !== null ? Number(data.best_questions) : null,
  };
}

/**
 * プレイ結果を Supabase に記録
 */
export async function logPlaySession(params: {
  mode: GameMode;
  gearId: string;
  gearName: string;
  genieWon: boolean;
  questionCount: number;
  answers: AnswerRecord[];
}): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  const { error } = await supabase.from('play_sessions').insert({
    mode: params.mode,
    gear_id: params.gearId,
    gear_name: params.gearName,
    genie_won: params.genieWon,
    question_count: params.questionCount,
    answers: params.answers.map((a) => ({ q: a.questionId, a: a.answer })),
  });
  return !error;
}

/**
 * 集合知による特徴投票マップを取得
 */
export async function fetchCommunityFeatureVotes(): Promise<CommunityVoteMap> {
  if (!isSupabaseConfigured || !supabase) return {};
  const { data, error } = await supabase
    .from('gear_feature_votes')
    .select('gear_id, question_id, score_sum, vote_count')
    .limit(5000);

  if (error || !data) throw error ?? new Error('Missing cloud data');

  const map: CommunityVoteMap = {};
  for (const row of data) {
    if (!map[row.gear_id]) map[row.gear_id] = {};
    map[row.gear_id][row.question_id] = {
      scoreSum: Number(row.score_sum),
      voteCount: Number(row.vote_count),
    };
  }
  return map;
}

/**
 * 正解確認された回答履歴を集合知投票へ原子的に反映する（同時アクセスでも競合しない RPC 使用）
 */
export async function submitCommunityFeatureVotes(
  gearId: string,
  history: AnswerRecord[],
  _existingVotes?: CommunityVoteMap,
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;

  const votes: { question_id: string; score: number }[] = [];
  for (const rec of history) {
    if (rec.answer === 'unknown') continue;
    const score =
      rec.answer === 'yes'
        ? 1
        : rec.answer === 'probably_yes'
          ? 0.78
          : rec.answer === 'probably_no'
            ? 0.22
            : 0;
    votes.push({ question_id: rec.questionId, score });
  }

  if (votes.length === 0) return;

  const { error } = await supabase.rpc('record_feature_votes', {
    p_gear_id: gearId,
    p_votes: votes,
  });
  if (error) throw error;
}

/**
 * 集合知の投票データをベース特徴量に緩やかにブレンド（事前重み=4票分）
 * 悪意ある1票だけで壊れないよう堅牢なベイズ平滑化を使用。
 */
export function applyCommunityVotes(items: GearItem[], votes: CommunityVoteMap): GearItem[] {
  const priorWeight = 4;
  return items.map((item) => {
    const itemVotes = votes[item.id];
    if (!itemVotes) return item;
    const merged = { ...item.features };
    for (const [qId, stat] of Object.entries(itemVotes)) {
      if (stat.voteCount <= 0) continue;
      const strictness = QUESTION_MAP[qId]?.strictness;
      if (strictness === 'absolute' || strictness === 'hard') continue;
      const base = merged[qId] ?? 0;
      const blended = (base * priorWeight + stat.scoreSum) / (priorWeight + stat.voteCount);
      merged[qId] = Number(Math.max(0, Math.min(1, blended)).toFixed(3));
    }
    return { ...item, features: merged };
  });
}

/**
 * 直近のプレイセッションから質問別の実測 unknown 率と機材の動的人気度ブーストを集計する
 */
export async function fetchLearningTelemetry(): Promise<{
  unknownRates: Record<string, number>;
  popularityBoost: Record<string, number>;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { unknownRates: {}, popularityBoost: {} };
  }
  const { data, error } = await supabase
    .from('play_sessions')
    .select('gear_id, answers')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error || !data) throw error ?? new Error('Missing telemetry');
  const gearCounts = new Map<string, number>();
  const qStats = new Map<string, { total: number; unknown: number }>();
  for (const row of data) {
    if (row.gear_id) {
      const id = String(row.gear_id);
      gearCounts.set(id, (gearCounts.get(id) ?? 0) + 1);
    }
    if (Array.isArray(row.answers)) {
      for (const entry of row.answers) {
        if (!entry || typeof entry !== 'object') continue;
        const q = (entry as { q?: unknown }).q;
        const a = (entry as { a?: unknown }).a;
        if (typeof q !== 'string' || typeof a !== 'string') continue;
        const prev = qStats.get(q) ?? { total: 0, unknown: 0 };
        prev.total += 1;
        if (a === 'unknown') prev.unknown += 1;
        qStats.set(q, prev);
      }
    }
  }
  const unknownRates: Record<string, number> = {};
  for (const [qId, stat] of qStats.entries()) {
    if (stat.total >= 5) {
      unknownRates[qId] = Number((stat.unknown / stat.total).toFixed(3));
    }
  }
  const popularityBoost: Record<string, number> = {};
  for (const [gearId, count] of gearCounts.entries()) {
    popularityBoost[gearId] = Number(Math.min(2.2, 1 + Math.log1p(count) * 0.35).toFixed(3));
  }
  return { unknownRates, popularityBoost };
}
