import { Download, Home, RotateCcw, Share2 } from 'lucide-react';
import { AmpMascot } from '../components/AmpMascot';
import { buildXShareUrl, downloadResultCardPng, formatGearDisplayName } from '../utils/shareCard';
import type { Game } from '../hooks/useGame';

export function WinScreen({ game }: { game: Game }) {
  const {
    ampSpeech,
    confidence,
    currentGuess,
    currentGuessFromAi,
    goHome,
    history,
    inferenceReasons,
    mode,
    phase,
    showToast,
    startGame,
  } = game;
  return (
    phase === 'genie_won' &&
    currentGuess && (
      <div className="pedal-card rounded-3xl p-6 sm:p-8 space-y-6 animate-slide-up border-emerald-500/35">
        <div className="flex flex-col items-center text-center space-y-3">
          <AmpMascot mood="eureka" confidence={100} size="md" />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black">
            ⚡ {currentGuessFromAi ? '追加推理成功（対戦はあなたの勝利）' : 'TONE LOCKED'} •{' '}
            {history.length} 問で特定！
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            {formatGearDisplayName(currentGuess)}
          </h2>
          <p className="text-sm text-zinc-300 max-w-xl">{ampSpeech}</p>
        </div>

        {/* Share Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
          <a
            href={buildXShareUrl({
              gear: currentGuess,
              genieWon: true,
              questionCount: history.length,
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="py-3.5 px-4 rounded-2xl bg-white hover:bg-zinc-200 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition"
          >
            <Share2 className="w-4 h-4" />X (Twitter) で結果をシェア
          </a>
          <button
            onClick={() => {
              downloadResultCardPng({
                gear: currentGuess,
                genieWon: true,
                questionCount: history.length,
                confidence,
                reasons: inferenceReasons,
              });
              showToast('X投稿用リザルトカード画像を保存しました！');
            }}
            className="py-3.5 px-4 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            結果カード画像を保存 (PNG)
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            onClick={() => startGame(mode)}
            className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-sm flex items-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            もう1回あそぶ
          </button>
          <button
            onClick={goHome}
            className="px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 font-bold text-sm flex items-center gap-2 transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            モード選択へ
          </button>
        </div>
      </div>
    )
  );
}
