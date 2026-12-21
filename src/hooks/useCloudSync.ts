import { useState, useRef, useCallback, useEffect } from 'react';
import type { GearItem } from '../types';
import {
  fetchCommunityCustomGears,
  fetchCommunityFeatureVotes,
  fetchGlobalStats,
  fetchLearningTelemetry,
  fetchTrendingGears,
  pushCommunityCustomGear,
  type CommunityVoteMap,
  type GlobalStats,
  type TrendingGearEntry,
} from '../engine/cloudSync';
import { isSupabaseConfigured } from '../lib/supabase';
import { checkAiEngineStatus } from '../engine/aiFallback';

export function useCloudSync(showToast: (message: string) => void) {
  const [cloudGears, setCloudGears] = useState<GearItem[]>([]);
  const [cloudVotes, setCloudVotes] = useState<CommunityVoteMap>({});
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [trendingGears, setTrendingGears] = useState<TrendingGearEntry[]>([]);
  const [telemetry, setTelemetry] = useState<{
    unknownRates: Record<string, number>;
    popularityBoost: Record<string, number>;
  }>({ unknownRates: {}, popularityBoost: {} });
  const [aiStatus, setAiStatus] = useState<{ available: boolean; provider: string }>({
    available: false,
    provider: 'none',
  });
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'synced' | 'offline'>(
    isSupabaseConfigured ? 'idle' : 'offline',
  );
  const [syncVersion, setSyncVersion] = useState(0);
  const markOffline = useCallback(() => setCloudStatus('offline'), []);

  // Hydrate crowdsourced data, telemetry, and AI engine availability on mount
  useEffect(() => {
    let cancelled = false;
    void checkAiEngineStatus().then((status) => {
      if (!cancelled) setAiStatus(status);
    });
    if (!isSupabaseConfigured)
      return () => {
        cancelled = true;
      };
    Promise.all([
      fetchCommunityCustomGears(),
      fetchCommunityFeatureVotes(),
      fetchGlobalStats(),
      fetchTrendingGears(),
      fetchLearningTelemetry(),
    ])
      .then(([gears, votes, gStats, trends, nextTelemetry]) => {
        if (cancelled) return;
        setCloudGears(gears);
        setCloudVotes(votes);
        if (gStats) setGlobalStats(gStats);
        setTrendingGears(trends);
        setTelemetry(nextTelemetry);
        setCloudStatus('synced');
      })
      .catch(() => {
        if (!cancelled) setCloudStatus('offline');
      });
    return () => {
      cancelled = true;
    };
  }, [syncVersion]);

  const uploading = useRef(new Set<string>());
  const [failedUploads, setFailedUploads] = useState<GearItem[]>([]);
  const uploadGear = async (gear: GearItem) => {
    if (uploading.current.has(gear.id)) return;
    uploading.current.add(gear.id);
    const ok = await pushCommunityCustomGear(gear).catch(() => false);
    uploading.current.delete(gear.id);
    setFailedUploads((prev) => {
      const rest = prev.filter((g) => g.id !== gear.id);
      return ok ? rest : [...rest, gear];
    });
    if (ok) {
      setCloudGears((prev) => [gear, ...prev.filter((g) => g.id !== gear.id)]);
      setSyncVersion((v) => v + 1);
      showToast('クラウドに機材を保存しました');
    } else {
      setCloudStatus('offline');
    }
  };
  return {
    cloudGears,
    cloudVotes,
    setCloudVotes,
    globalStats,
    setGlobalStats,
    trendingGears,
    setTrendingGears,
    telemetry,
    aiStatus,
    cloudStatus,
    setSyncVersion,
    markOffline,
    failedUploads,
    setFailedUploads,
    uploadGear,
  };
}
