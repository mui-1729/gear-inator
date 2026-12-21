import type { AnswerRecord, GearItem } from '../types';

const CUSTOM_GEARS_KEY = 'gear_inator_custom_gears_v1';
const DISCOVERED_IDS_KEY = 'gear_inator_discovered_v1';
const FEATURE_LEARN_KEY = 'gear_inator_feature_adjustments_v1';
const STATS_KEY = 'gear_inator_stats_v1';

export interface PlayStats {
  totalGames: number;
  genieWins: number;
  playerWins: number;
  bestQuestions: number | null;
}

export function loadCustomGears(): GearItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_GEARS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomGear(gear: GearItem) {
  const current = loadCustomGears();
  const next = [gear, ...current.filter((g) => g.id !== gear.id)];
  try {
    localStorage.setItem(CUSTOM_GEARS_KEY, JSON.stringify(next));
  } catch {
    return { items: next, saved: false };
  }
  return { items: next, saved: true };
}

export function deleteCustomGear(id: string): GearItem[] {
  const current = loadCustomGears();
  const next = current.filter((g) => g.id !== id);
  try {
    localStorage.setItem(CUSTOM_GEARS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadDiscoveredIds(): string[] {
  try {
    const raw = localStorage.getItem(DISCOVERED_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markDiscovered(gearId: string): string[] {
  const current = loadDiscoveredIds();
  if (current.includes(gearId)) return current;
  const next = [...current, gearId];
  try {
    localStorage.setItem(DISCOVERED_IDS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadStats(): PlayStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) {
      return { totalGames: 0, genieWins: 0, playerWins: 0, bestQuestions: null };
    }
    return JSON.parse(raw) as PlayStats;
  } catch {
    return { totalGames: 0, genieWins: 0, playerWins: 0, bestQuestions: null };
  }
}

export function recordGameResult(genieWon: boolean, questionCount: number): PlayStats {
  const current = loadStats();
  const next: PlayStats = {
    totalGames: current.totalGames + 1,
    genieWins: current.genieWins + (genieWon ? 1 : 0),
    playerWins: current.playerWins + (genieWon ? 0 : 1),
    bestQuestions:
      genieWon
        ? current.bestQuestions === null
          ? questionCount
          : Math.min(current.bestQuestions, questionCount)
        : current.bestQuestions,
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

type FeatureAdjustments = Record<string, Record<string, number>>;

export function loadFeatureAdjustments(): FeatureAdjustments {
  try {
    const raw = localStorage.getItem(FEATURE_LEARN_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as FeatureAdjustments;
  } catch {
    return {};
  }
}

/**
 * 正解した回答履歴から特徴量をゆるやかにオンライン学習し、次回以降の精度を強化する
 */
export function learnFromVerifiedSession(gear: GearItem, history: AnswerRecord[]): void {
  const adjustments = loadFeatureAdjustments();
  const gearAdj = adjustments[gear.id] ?? {};
  const learningRate = 0.15;

  for (const rec of history) {
    if (rec.answer === 'unknown') continue;
    const target =
      rec.answer === 'yes'
        ? 1
        : rec.answer === 'probably_yes'
          ? 0.8
          : rec.answer === 'probably_no'
            ? 0.2
            : 0;
    const current = gearAdj[rec.questionId] ?? gear.features[rec.questionId] ?? 0;
    gearAdj[rec.questionId] = Number((current + (target - current) * learningRate).toFixed(3));
  }

  adjustments[gear.id] = gearAdj;
  try {
    localStorage.setItem(FEATURE_LEARN_KEY, JSON.stringify(adjustments));
  } catch {
    // ignore
  }
}

export function applyLearnedAdjustments(items: GearItem[]): GearItem[] {
  const adjustments = loadFeatureAdjustments();
  return items.map((item) => {
    const adj = adjustments[item.id];
    if (!adj) return item;
    return {
      ...item,
      features: {
        ...item.features,
        ...adj,
      },
    };
  });
}
