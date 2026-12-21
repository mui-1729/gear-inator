import { Check, ExternalLink, XCircle } from 'lucide-react';
import { AmpMascot } from '../components/AmpMascot';
import { GearPhotoShowcase } from '../components/GearPhotoShowcase';
import { formatGearDisplayName } from '../utils/shareCard';
import type { Game } from '../hooks/useGame';

export function GuessScreen({ game }: { game: Game }) {
  const {
    aiProvider,
    aiReasoning,
    ampSpeech,
    confidence,
    currentGuess,
    currentGuessFromAi,
    guessAttempts,
    handleGuessCorrect,
    handleGuessWrong,
    history,
    inferenceReasons,
    phase,
  } = game;
  return (
    phase === 'guessing' &&
    currentGuess && (
      <div className="pedal-card rounded-3xl p-6 sm:p-8 space-y-6 animate-slide-up border-amber-500/35">
        <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <AmpMascot mood="eureka" confidence={100} size="sm" />
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2 flex-wrap justify-center sm:justify-start">
              <span>
                ⚡ {currentGuessFromAi ? '追加推理' : '候補 #' + (guessAttempts + 1)} •{' '}
                {history.length} 問の回答から推定
              </span>
              {currentGuessFromAi && (
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-200 text-[10px]">
                  {aiProvider === 'fallback'
                    ? '図鑑の仕様と照合'
                    : aiProvider === 'gemini'
                      ? 'Gemini'
                      : 'Workers AI'}
                </span>
              )}
            </div>
            <p className="text-base sm:text-lg font-bold text-zinc-200 mt-0.5">{ampSpeech}</p>
          </div>
        </div>

        {/* Gear Reveal Showcase */}
        <div className="rounded-2xl bg-zinc-950/80 border border-white/10 p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div
            className="flex flex-col items-center justify-center p-5 rounded-2xl border border-white/10 relative overflow-hidden"
            style={{
              background: `radial-gradient(circle at center, ${currentGuess.colorHex}33 0%, rgba(12,12,18,0.95) 75%)`,
            }}
          >
            <GearPhotoShowcase gear={currentGuess} className="w-44 h-48 drop-shadow-2xl" />
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-black/50 border border-white/15 text-zinc-200">
                {currentGuess.era}
              </span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-black/50 border border-white/15 text-zinc-200">
                {currentGuess.priceRange}
              </span>
            </div>
            <a
              href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(formatGearDisplayName(currentGuess))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition"
            >
              実物写真を見る
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>

          <div className="md:col-span-2 space-y-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {currentGuess.brand} • {currentGuess.subCategoryLabel}
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-white mt-1">
                {formatGearDisplayName(currentGuess)}
              </h2>
            </div>
            {inferenceReasons.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-emerald-400 mr-0.5">
                  🔍 推理の決め手:
                </span>
                {inferenceReasons.map((reason) => (
                  <span
                    key={reason}
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-200"
                  >
                    {reason}
                  </span>
                ))}
              </div>
            )}
            {currentGuessFromAi && aiReasoning && (
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-xs text-purple-200/90 leading-relaxed">
                <strong className="text-purple-300 mr-1">🤖 AI推理メモ:</strong>
                {aiReasoning}
              </div>
            )}
            <p className="text-sm text-zinc-300 leading-relaxed">{currentGuess.description}</p>
            {currentGuess.famousUsers.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-zinc-500 mr-1">愛用者:</span>
                {currentGuess.famousUsers.map((u) => (
                  <span
                    key={u}
                    className="text-xs px-2.5 py-0.5 rounded-lg bg-white/5 border border-white/10 text-zinc-200"
                  >
                    {u}
                  </span>
                ))}
              </div>
            )}
            {currentGuess.trivia && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 leading-relaxed">
                <strong className="text-amber-400 mr-1">💡 ギターテックの豆知識:</strong>
                {currentGuess.trivia}
              </div>
            )}
          </div>
        </div>

        {/* Confirmation Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={handleGuessCorrect}
            className="py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-zinc-950 font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition active:scale-[0.98] cursor-pointer"
          >
            <Check className="w-5 h-5 stroke-[3]" />
            モデルまで正解！
          </button>
          <button
            onClick={handleGuessWrong}
            className="py-4 px-5 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 font-black text-base flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
          >
            <XCircle className="w-5 h-5" />
            別のモデルです
          </button>
        </div>
      </div>
    )
  );
}
