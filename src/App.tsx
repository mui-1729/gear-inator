import { BookOpen, BrainCircuit, Volume2, VolumeX, Zap } from 'lucide-react';
import { CatalogModal } from './components/CatalogModal';
import { useGame } from './hooks/useGame';
import { HomeScreen } from './screens/HomeScreen';
import { PlayingScreen } from './screens/PlayingScreen';
import { GuessScreen } from './screens/GuessScreen';
import { WinScreen } from './screens/WinScreen';
import { TeachScreen } from './screens/TeachScreen';

export default function App() {
  const game = useGame();
  const {
    allGears,
    catalogInitialGearId,
    discoveredIds,
    failedUploads,
    goHome,
    handleDeleteCustom,
    phase,
    setCatalogInitialGearId,
    setShowBrain,
    setShowCatalog,
    showBrain,
    showCatalog,
    soundMuted,
    toast,
    toggleSound,
    uploadGear,
  } = game;
  return (
    <div className="min-h-screen flex flex-col text-zinc-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0b0b0f]/85 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <button
            onClick={goHome}
            className="flex items-center gap-2 sm:gap-2.5 group cursor-pointer shrink-0 min-h-[40px]"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-zinc-950 font-black shadow-lg shadow-amber-500/20 shrink-0">
              <Zap className="w-5 h-5 fill-zinc-950" />
            </div>
            <div className="text-left">
              <div className="font-display font-black tracking-wider text-sm sm:text-base text-white group-hover:text-amber-300 transition whitespace-nowrap">
                GEAR-INATOR
              </div>
              <div className="text-[10px] text-zinc-400 -mt-0.5 hidden sm:block whitespace-nowrap">
                ギター＆エフェクター特定アンプAI
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {phase === 'playing' && (
              <button
                onClick={() => setShowBrain((v) => !v)}
                className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  showBrain
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-zinc-900 border-white/10 text-zinc-400 hover:text-white'
                }`}
                title="ベイズ推論と情報エントロピーをリアルタイム表示"
                aria-label="解析回路をのぞく"
              >
                <BrainCircuit className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">解析回路</span>
              </button>
            )}
            <button
              onClick={toggleSound}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-amber-300 transition cursor-pointer shrink-0"
              title={soundMuted ? '効果音ONにする' : '効果音をミュート'}
              aria-label={soundMuted ? '効果音ONにする' : '効果音をミュート'}
            >
              {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                setCatalogInitialGearId(null);
                setShowCatalog(true);
              }}
              className="min-h-[40px] px-2.5 sm:px-3 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
              aria-label="収録機材図鑑を開く"
            >
              <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="hidden sm:inline">図鑑</span>
              <span className="font-mono-tech text-[11px] text-amber-300">
                {discoveredIds.length}/{allGears.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-amber-500 text-zinc-950 font-bold text-xs shadow-2xl animate-slide-up">
          {toast}
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-8 flex flex-col justify-center">
        <HomeScreen game={game} />
        <PlayingScreen game={game} />
        <GuessScreen game={game} />
        <WinScreen game={game} />
        <TeachScreen game={game} />
      </main>

      {failedUploads.map((gear) => (
        <button key={gear.id} className="p-3 text-amber-300" onClick={() => void uploadGear(gear)}>
          {gear.name} のクラウド保存に失敗しました。再試行
        </button>
      ))}

      {/* Footer */}
      <footer className="border-t border-white/5 py-4 text-center text-[11px] text-zinc-500">
        GEAR-INATOR (AMP-9000) • ベイズ推定 & 情報エントロピー推論エンジン • ギター＆エフェクター全{' '}
        {allGears.length} 機種
      </footer>

      {/* Catalog Modal */}
      <CatalogModal
        open={showCatalog}
        onClose={() => {
          setShowCatalog(false);
          setCatalogInitialGearId(null);
        }}
        items={allGears}
        discoveredIds={discoveredIds}
        initialGearId={catalogInitialGearId}
        onDeleteCustom={handleDeleteCustom}
      />
    </div>
  );
}
