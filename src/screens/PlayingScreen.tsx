import { ChevronDown, ChevronUp, HelpCircle, History, Home, Undo2 } from 'lucide-react';
import type { AnswerValue } from '../types';
import { AmpMascot } from '../components/AmpMascot';
import { BrainInspector } from '../components/BrainInspector';
import type { Game } from '../hooks/useGame';

const ANSWER_OPTIONS: {
  value: AnswerValue;
  label: string;
  keyHint: string;
  style: string;
}[] = [
  {
    value: 'yes',
    label: 'はい',
    keyHint: '1',
    style:
      'bg-emerald-500/15 hover:bg-emerald-500/28 border-emerald-500/45 text-emerald-200 hover:border-emerald-400',
  },
  {
    value: 'probably_yes',
    label: 'たぶんはい',
    keyHint: '2',
    style:
      'bg-teal-500/12 hover:bg-teal-500/24 border-teal-500/35 text-teal-200 hover:border-teal-400',
  },
  {
    value: 'unknown',
    label: 'わからない',
    keyHint: '3',
    style:
      'bg-zinc-800/70 hover:bg-zinc-700/80 border-white/15 text-zinc-200 hover:border-white/30',
  },
  {
    value: 'probably_no',
    label: 'たぶんいいえ',
    keyHint: '4',
    style:
      'bg-orange-500/12 hover:bg-orange-500/24 border-orange-500/35 text-orange-200 hover:border-orange-400',
  },
  {
    value: 'no',
    label: 'いいえ',
    keyHint: '5',
    style:
      'bg-rose-500/15 hover:bg-rose-500/28 border-rose-500/45 text-rose-200 hover:border-rose-400',
  },
];

export function PlayingScreen({ game }: { game: Game }) {
  const {
    activeQuestion,
    aiStatus,
    ampMood,
    ampSpeech,
    confidence,
    diagnostics,
    entropy,
    goHome,
    handleAnswer,
    handleUndo,
    history,
    phase,
    questionEvaluations,
    ranked,
    setShowHistory,
    showBrain,
    showHistory,
    undoStack,
  } = game;
  return (
    phase === 'playing' &&
    activeQuestion && (
      <div className="space-y-4 animate-slide-up">
        {/* Top Status / VU Confidence Meter */}
        <div className="pedal-card rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono-tech font-black text-sm px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40">
              Q.{String(history.length + 1).padStart(2, '0')}
            </span>
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border whitespace-nowrap ${
                diagnostics.strategy === 'top_k_duel'
                  ? 'bg-sky-500/15 border-sky-500/35 text-sky-200'
                  : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
              }`}
            >
              {diagnostics.strategy === 'top_k_duel' ? '🎯 TOP-3 直接対決' : '⚡ ローカル推論'}
            </span>
          </div>

          {/* LED Confidence Bar */}
          <div className="flex items-center gap-2.5 flex-1 min-w-[180px] max-w-xs">
            <span className="text-[11px] font-mono-tech text-zinc-400 shrink-0">VU 確信度</span>
            <div className="flex-1 flex gap-1 h-3 items-center">
              {Array.from({ length: 12 }).map((_, i) => {
                const threshold = ((i + 1) / 12) * 100;
                const active = confidence >= threshold - 4;
                const colorClass =
                  i >= 9
                    ? active
                      ? 'bg-red-500 led-red'
                      : 'bg-zinc-800'
                    : i >= 6
                      ? active
                        ? 'bg-amber-400 led-amber'
                        : 'bg-zinc-800'
                      : active
                        ? 'bg-emerald-400 led-emerald'
                        : 'bg-zinc-800';
                return (
                  <div
                    key={i}
                    className={`flex-1 h-full rounded-sm transition-all duration-300 ${colorClass}`}
                  />
                );
              })}
            </div>
            <span className="font-mono-tech text-xs font-bold text-amber-300 w-9 text-right">
              {confidence}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="min-h-[40px] px-3 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 disabled:opacity-35 disabled:pointer-events-none border border-white/10 text-zinc-300 flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              title="1つ前の質問に戻る (Zキー)"
            >
              <Undo2 className="w-4 h-4" />
              戻る
            </button>
            <button
              onClick={goHome}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-white transition cursor-pointer"
              title="トップへ戻る"
              aria-label="トップへ戻る"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Question Card + Amp Mascot */}
        <div className="pedal-card rounded-3xl p-5 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <AmpMascot mood={ampMood} confidence={confidence} size="md" />
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="inline-block text-xs font-medium text-amber-300/90 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full">
                {ampSpeech}
              </div>
              <h2
                key={activeQuestion.id}
                className="text-xl sm:text-2xl font-black text-white leading-snug animate-slide-up"
              >
                {activeQuestion.text}
              </h2>
              {activeQuestion.hint && (
                <p className="text-xs text-zinc-400 flex items-center justify-center sm:justify-start gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  {activeQuestion.hint}
                </p>
              )}
            </div>
          </div>

          {/* 5 Answer Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {ANSWER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleAnswer(opt.value)}
                className={`relative min-h-[48px] py-3 sm:py-4 px-4 sm:px-2 rounded-2xl border font-bold transition active:scale-[0.97] cursor-pointer flex sm:flex-col items-center justify-center gap-1 ${opt.style}`}
              >
                <span className="text-sm md:text-base font-black whitespace-nowrap">
                  {opt.label}
                </span>
                <span className="hidden sm:inline-block font-mono-tech text-[10px] opacity-60 px-1.5 py-0.5 rounded bg-black/25">
                  KEY {opt.keyHint}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Collapsible Answer History Timeline */}
        {history.length > 0 && (
          <div className="pedal-card rounded-2xl px-4 py-1.5">
            <button
              onClick={() => setShowHistory((v) => !v)}
              className="w-full min-h-[44px] flex items-center justify-between text-xs font-bold text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-amber-400" />
                ここまでの回答履歴（{history.length} 問）
              </span>
              {showHistory ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
            {showHistory && (
              <div className="mt-3 flex flex-wrap gap-1.5 animate-slide-up">
                {history.map((rec, idx) => {
                  const ansLabel =
                    ANSWER_OPTIONS.find((o) => o.value === rec.answer)?.label ?? rec.answer;
                  const badgeTone =
                    rec.answer === 'yes' || rec.answer === 'probably_yes'
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                      : rec.answer === 'no' || rec.answer === 'probably_no'
                        ? 'bg-rose-500/15 border-rose-500/35 text-rose-200'
                        : 'bg-zinc-800 border-white/10 text-zinc-300';
                  return (
                    <span
                      key={`${rec.questionId}-${idx}`}
                      className={`text-[11px] px-2.5 py-1 rounded-lg border ${badgeTone}`}
                    >
                      <span className="font-mono-tech opacity-65 mr-1">Q{idx + 1}</span>
                      {rec.questionText.slice(0, 18)}
                      {rec.questionText.length > 18 ? '…' : ''} → <strong>{ansLabel}</strong>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Optional Brain Inspector */}
        {showBrain && (
          <BrainInspector
            ranked={ranked}
            entropy={entropy}
            topQuestions={questionEvaluations}
            diagnostics={diagnostics}
            aiStatus={aiStatus}
          />
        )}
      </div>
    )
  );
}
