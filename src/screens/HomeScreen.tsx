import {
  ChevronRight,
  Cloud,
  Dice5,
  Flame,
  Globe,
  Guitar,
  Sliders,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { AmpMascot } from '../components/AmpMascot';
import { GearVisual } from '../components/GearVisual';
import type { Game } from '../hooks/useGame';

export function HomeScreen({ game }: { game: Game }) {
  const {
    aiStatus,
    allGears,
    cloudStatus,
    discoveredPct,
    effectorCount,
    globalStats,
    guitarCount,
    phase,
    randomPromptGear,
    rollRandomGear,
    setCatalogInitialGearId,
    setShowCatalog,
    setSyncVersion,
    showRandomPrompt,
    startGame,
    stats,
    trendingGears,
  } = game;
  return (
    phase === 'home' && (
      <div className="space-y-6 animate-slide-up">
        {/* Hero Pedal Card */}
        <div className="pedal-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          {/* Top Amp Pilot Lamp */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tech text-zinc-400">
              <span
                className={`w-2.5 h-2.5 rounded-full inline-block ${
                  cloudStatus === 'synced' ? 'bg-emerald-400 led-emerald' : 'bg-red-500 led-red'
                }`}
              />
              {cloudStatus === 'synced' ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <Cloud className="w-3.5 h-3.5" />
                  SUPABASE CLOUD LEARNING
                </span>
              ) : isSupabaseConfigured && cloudStatus === 'offline' ? (
                <button onClick={() => setSyncVersion((v) => v + 1)}>同期失敗・再試行</button>
              ) : (
                'BAYESIAN ENGINE READY'
              )}
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 text-[10px]">
                <Zap className="w-3 h-3" />
                ローカル推論
              </span>
              {aiStatus.available && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/35 text-[10px]"
                  title={`ON-DEMAND AI (${aiStatus.provider === 'gemini' ? 'Gemini' : 'Cloudflare Workers AI'})`}
                >
                  <Sparkles className="w-3 h-3" />
                  敗北時AI推論可
                </span>
              )}
            </div>
            <div className="text-xs font-mono-tech px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              全 {allGears.length} 機種収録
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-6">
            <AmpMascot mood="idle" size="lg" />
            <div className="flex-1 text-center md:text-left space-y-3">
              <h1 className="text-xl sm:text-4xl font-black tracking-tight text-white leading-snug sm:leading-tight">
                頭の中の
                <span className="text-amber-400 inline-block whitespace-nowrap">
                  ギター＆エフェクター
                </span>
                、
                <br />
                <span className="inline-block whitespace-nowrap">真空管AIがズバリ特定。</span>
              </h1>
              <p className="text-sm text-zinc-300 leading-relaxed text-pretty">
                エレキ・アコギ・クラシック・変形ギターをはじめ、定番オーバードライブや変態ファズ、空間系、最新マルチ＆プロファイラーまで
                <strong className="text-white">全 {allGears.length} 機種</strong>
                を網羅。ベイズ推定と情報エントロピーで、あなたの脳内ペダルボードを読み解きます！
              </p>

              {/* Category Stats Pills */}
              <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                  <Guitar className="w-3.5 h-3.5 text-amber-400" />
                  ギター {guitarCount} 機種
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                  エフェクター {effectorCount} 機種
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  学習・新機種登録対応
                </span>
              </div>
            </div>
          </div>

          {/* Mode Selection Buttons (Guitar / Effector only) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-7">
            <button
              onClick={() => startGame('guitar')}
              className="group relative p-5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-zinc-950 text-left transition hover:brightness-110 active:scale-[0.98] shadow-xl shadow-amber-500/20 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider bg-zinc-950/20 px-2.5 py-0.5 rounded-full">
                  <Guitar className="w-3.5 h-3.5" />
                  GUITAR
                </span>
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition" />
              </div>
              <div className="text-xl font-black mt-2.5">ギターを当てる</div>
              <div className="text-xs font-semibold text-zinc-900/80 mt-0.5">
                エレキ・アコギ・ホロウ等 {guitarCount} 機種
              </div>
            </button>

            <button
              onClick={() => startGame('effector')}
              className="group relative p-5 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-zinc-950 text-left transition hover:brightness-110 active:scale-[0.98] shadow-xl shadow-emerald-500/20 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider bg-zinc-950/20 px-2.5 py-0.5 rounded-full">
                  <Sliders className="w-3.5 h-3.5" />
                  EFFECTOR
                </span>
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition" />
              </div>
              <div className="text-xl font-black mt-2.5">エフェクターを当てる</div>
              <div className="text-xs font-semibold text-zinc-900/80 mt-0.5">
                歪み・空間・マルチ等 {effectorCount} 機種
              </div>
            </button>
          </div>
        </div>

        {/* Bottom Utility Row: Random Prompt + Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Random Idea Helper */}
          <div className="pedal-card rounded-2xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Dice5 className="w-4 h-4 text-amber-400" />
                お題に迷ったら（ランダムお題ガチャ）
              </div>
              <button
                onClick={rollRandomGear}
                className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition cursor-pointer whitespace-nowrap"
              >
                1つ引く
              </button>
            </div>
            {showRandomPrompt && randomPromptGear ? (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-950/70 border border-white/10">
                <GearVisual gear={randomPromptGear} className="w-11 h-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-zinc-400">
                    {randomPromptGear.brand} • {randomPromptGear.subCategoryLabel}
                  </div>
                  <div className="text-sm font-black text-white truncate">
                    {randomPromptGear.name}
                  </div>
                </div>
                <button
                  onClick={() => startGame(randomPromptGear.category)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-black shrink-0 cursor-pointer hover:bg-emerald-400"
                >
                  これで挑戦
                </button>
              </div>
            ) : (
              <p className="text-xs text-zinc-500 leading-relaxed">
                自分の愛機や憧れのペダルを思い浮かべてスタート！思い浮かばない時は「1つ引く」でテスト用のお題を出せます。
              </p>
            )}
          </div>

          {/* Stats Card */}
          <div className="pedal-card rounded-2xl p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-400" />
                AMP-9000 とのセッション戦績
              </div>
              {globalStats && (
                <span className="text-[10px] font-mono-tech text-emerald-300 flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/25">
                  <Globe className="w-3 h-3" />
                  全体 {globalStats.totalGames} 戦
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-xl bg-zinc-950/70 border border-white/5">
                <div className="text-[10px] text-zinc-500">AI的中</div>
                <div className="text-base font-black font-mono-tech text-amber-400">
                  {stats.genieWins}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-zinc-950/70 border border-white/5">
                <div className="text-[10px] text-zinc-500">あなた勝利</div>
                <div className="text-base font-black font-mono-tech text-emerald-400">
                  {stats.playerWins}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-zinc-950/70 border border-white/5">
                <div className="text-[10px] text-zinc-500">最短的中</div>
                <div className="text-base font-black font-mono-tech text-sky-400">
                  {stats.bestQuestions ? `${stats.bestQuestions}問` : '--'}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-zinc-950/70 border border-white/5">
                <div className="text-[10px] text-zinc-500">図鑑率</div>
                <div className="text-base font-black font-mono-tech text-purple-400">
                  {discoveredPct}%
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Live Trending Gears from Supabase */}
        {trendingGears.length > 0 && (
          <div className="pedal-card rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-orange-400" />
                最近みんなが思い浮かべた機材（Live）
              </div>
              <span className="text-[10px] font-mono-tech text-zinc-500">
                Supabase Realtime Archive
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {trendingGears.map((t) => (
                <button
                  key={t.gearId}
                  onClick={() => {
                    setCatalogInitialGearId(t.gearId);
                    setShowCatalog(true);
                  }}
                  className="min-h-[40px] text-xs px-3 py-1.5 rounded-xl bg-zinc-950/75 hover:bg-amber-500/15 border border-white/10 hover:border-amber-500/40 text-zinc-200 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <span className="font-bold">{t.gearName}</span>
                  <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-amber-300">
                    {t.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  );
}
