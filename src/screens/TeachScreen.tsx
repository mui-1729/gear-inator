import { Download, Home, Loader2, RotateCcw, Share2, Sparkles } from 'lucide-react';
import { AmpMascot } from '../components/AmpMascot';
import { TeachGearForm } from '../components/TeachGearForm';
import { buildXShareUrl, downloadResultCardPng } from '../utils/shareCard';
import type { Game } from '../hooks/useGame';

export function TeachScreen({ game }: { game: Game }) {
  const {
    followUp,
    followUpHint,
    unresolved,
    aiLoading,
    aiStatus,
    allGears,
    ampSpeech,
    confidence,
    goHome,
    handleAskAi,
    handleRegisterNewGear,
    handleSelectExistingTaught,
    history,
    inferredCategory,
    mode,
    phase,
    ranked,
    showToast,
    startGame,
    taughtGearName,
  } = game;
  return (
    phase === 'player_won' && (
      <div className="pedal-card rounded-3xl p-6 sm:p-8 space-y-6 animate-slide-up border-sky-500/35">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <AmpMascot mood="defeated" confidence={0} size="md" />
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-black">
              🏆 OVERLOAD! あなたの勝利（{history.length} 問）
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              AMP-9000 を撃破しました！
            </h2>
            <p className="text-sm text-zinc-300">{ampSpeech}</p>
          </div>
        </div>

        {taughtGearName ? (
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-center space-y-1">
            <div className="text-sm font-black text-emerald-300">
              ✅ 「{taughtGearName}」を AMP-9000 のメモリに刻み込みました！
            </div>
            <p className="text-xs text-zinc-300">
              次回からはこの回答パターンを学習してさらに的確に特定できるようになります！
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {unresolved ? (
              <p role="status">
                シリーズや仕様を特定できませんでした。下のフォームで正確なモデルを教えてください。
              </p>
            ) : followUp ? (
              <div className="space-y-3 text-center">
                <p className="text-sm text-purple-300">モデルを絞り込む追加質問</p>
                <p className="font-bold">{followUp}</p>
                {followUpHint && <p className="text-sm text-zinc-300">{followUpHint}</p>}
                <div className="flex flex-wrap gap-3 justify-center">
                  {(
                    [
                      ['yes', 'はい'],
                      ['no', 'いいえ'],
                      ['unknown', 'わからない'],
                    ] as const
                  ).map(([answer, label]) => (
                    <button
                      key={answer}
                      className="rounded-xl px-5 py-3 bg-indigo-700 font-bold"
                      onClick={() => void handleAskAi(answer)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              aiStatus.available && (
                <button
                  onClick={() => void handleAskAi()}
                  disabled={aiLoading}
                  className="w-full min-h-[48px] py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-600/90 to-indigo-600/90 hover:brightness-110 disabled:opacity-60 disabled:cursor-wait border border-purple-400/40 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-500/20 transition active:scale-[0.98] cursor-pointer"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      AIがモデルを絞り込み中…
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 shrink-0" />
                      戦績に影響しない追加推理（
                      {aiStatus.provider === 'gemini' ? 'Gemini' : 'Cloudflare Workers AI'}）
                    </>
                  )}
                </button>
              )
            )}
            <TeachGearForm
              allItems={allGears}
              suggestedItems={ranked.slice(0, 8).map((r) => r.item)}
              history={history}
              defaultCategory={inferredCategory}
              onSelectExisting={handleSelectExistingTaught}
              onRegisterNew={handleRegisterNewGear}
            />
          </div>
        )}

        {/* Share Victory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={buildXShareUrl({
              gear: null,
              genieWon: false,
              questionCount: history.length,
              customName: taughtGearName ?? undefined,
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="py-3 px-4 rounded-2xl bg-white hover:bg-zinc-200 text-zinc-950 font-black text-sm flex items-center justify-center gap-2 transition"
          >
            <Share2 className="w-4 h-4" />
            Xで「AMP-9000撃破」を自慢する
          </a>
          <button
            onClick={() => {
              downloadResultCardPng({
                gear: null,
                genieWon: false,
                questionCount: history.length,
                confidence: 0,
                customName: taughtGearName ?? undefined,
              });
              showToast('勝利カードを保存しました！');
            }}
            className="py-3 px-4 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/40 text-sky-200 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            勝利カード画像を保存 (PNG)
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => startGame(mode)}
            className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-sm flex items-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            もう一度勝負する
          </button>
          <button
            onClick={goHome}
            className="px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 font-bold text-sm flex items-center gap-2 transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            トップへ戻る
          </button>
        </div>
      </div>
    )
  );
}
