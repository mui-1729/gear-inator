import React from 'react';
import { AlertTriangle, BrainCircuit, Sparkles } from 'lucide-react';
import type {
  InferenceStrategy,
  MatchDiagnostics,
  QuestionEvaluation,
  RankedCandidate,
} from '../types';

interface BrainInspectorProps {
  ranked: RankedCandidate[];
  entropy: number;
  topQuestions: QuestionEvaluation[];
  diagnostics?: MatchDiagnostics | null;
  aiStatus?: { available: boolean; provider: string };
}

const STRATEGY_BADGE: Record<InferenceStrategy, { label: string; className: string }> = {
  multi_choice: {
    label: '⚡ 1問多択ショートカット',
    className: 'bg-amber-500/15 border-amber-500/35 text-amber-200',
  },
  info_gain: {
    label: '📊 ベイズ情報利得',
    className: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
  },
  top_k_duel: {
    label: '🎯 TOP-3 直接対決',
    className: 'bg-sky-500/15 border-sky-500/35 text-sky-200',
  },
  llm_open_world: {
    label: '🤖 LLM オープン推論',
    className: 'bg-violet-500/15 border-violet-500/35 text-violet-200',
  },
};

const formatAiProvider = (provider: string): string => {
  switch (provider) {
    case 'gemini':
      return 'Gemini';
    case 'cloudflare-workers-ai':
      return 'Workers AI';
    default:
      return provider && provider !== 'fallback' ? provider : 'AI 接続中';
  }
};

export const BrainInspector: React.FC<BrainInspectorProps> = ({
  ranked,
  entropy,
  topQuestions,
  diagnostics,
  aiStatus,
}) => {
  const top5 = ranked.slice(0, 5);
  const matchPct = diagnostics ? Math.round(diagnostics.absoluteMatchScore * 100) : null;
  const isOutOfCatalogAlert = Boolean(
    diagnostics && (diagnostics.isLikelyOutOfCatalog || (matchPct !== null && matchPct < 60)),
  );
  const strategyMeta = diagnostics ? STRATEGY_BADGE[diagnostics.strategy] : null;
  const showMetricsRow = Boolean(diagnostics || aiStatus);

  return (
    <div className="pedal-card rounded-2xl p-4 text-xs space-y-3 animate-slide-up border-amber-500/20 overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex items-center gap-2 font-bold text-amber-300 min-w-0">
          <BrainCircuit className="w-4 h-4 shrink-0" />
          <span className="truncate">AMP-9000 解析回路（ベイズ事後確率 & 情報エントロピー）</span>
        </div>
        <span className="font-mono-tech text-zinc-400 whitespace-nowrap shrink-0">
          H = <strong className="text-emerald-400">{entropy.toFixed(2)}</strong> bits
        </span>
      </div>

      {/* Dual-core diagnostics metrics row */}
      {showMetricsRow && (
        <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-white/5 text-[11px]">
          {strategyMeta && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap ${strategyMeta.className}`}
            >
              {strategyMeta.label}
            </span>
          )}

          {diagnostics && matchPct !== null && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border whitespace-nowrap ${
                isOutOfCatalogAlert
                  ? 'bg-rose-500/10 border-rose-500/35 text-rose-300'
                  : matchPct >= 80
                    ? 'bg-zinc-900/75 border-white/10 text-emerald-300'
                    : 'bg-zinc-900/75 border-white/10 text-amber-300'
              }`}
            >
              <span className="text-zinc-400">絶対一致度</span>
              <strong className="font-mono-tech font-bold">{matchPct}%</strong>
            </span>
          )}

          {isOutOfCatalogAlert && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border bg-rose-500/15 border-rose-400/40 text-rose-300 font-bold whitespace-nowrap">
              <AlertTriangle className="w-3 h-3 shrink-0" />
              収録外の疑い
            </span>
          )}

          {diagnostics && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border bg-zinc-900/75 border-white/10 text-zinc-300 whitespace-nowrap">
              <span className="text-zinc-400">強い矛盾</span>
              <strong
                className={`font-mono-tech font-bold ${
                  diagnostics.hardContradictions > 0 ? 'text-rose-300' : 'text-zinc-200'
                }`}
              >
                {diagnostics.hardContradictions} 件
              </strong>
            </span>
          )}

          {diagnostics && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border bg-zinc-900/75 border-white/10 text-zinc-300 whitespace-nowrap">
              <span className="text-zinc-400">有効候補</span>
              <strong className="font-mono-tech font-bold text-zinc-200">
                約 {Math.max(1, Math.round(diagnostics.effectiveCandidates))} 機種
              </strong>
            </span>
          )}

          {aiStatus?.available ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border bg-emerald-500/15 border-emerald-500/35 text-emerald-300 font-semibold whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 led-emerald shrink-0" aria-hidden="true" />
              <Sparkles className="w-3 h-3 shrink-0" />
              {formatAiProvider(aiStatus.provider)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border bg-zinc-900/60 border-white/10 text-zinc-400 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 shrink-0" aria-hidden="true" />
              ローカルベイズのみ
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Candidates */}
        <div className="space-y-1.5 min-w-0">
          <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
            現在の有力候補 TOP 5
          </div>
          {top5.map((c, idx) => {
            const pct = (c.probability * 100).toFixed(1);
            return (
              <div key={c.item.id} className="space-y-1">
                <div className="flex justify-between items-center text-zinc-200">
                  <span className="truncate pr-2">
                    <span className="text-zinc-500 font-mono-tech mr-1">#{idx + 1}</span>
                    {c.item.name.toLowerCase().startsWith(c.item.brand.toLowerCase())
                      ? c.item.name
                      : `${c.item.brand} ${c.item.name}`}
                  </span>
                  <span className="font-mono-tech font-bold text-amber-300 shrink-0">{pct}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, c.probability * 100)}%`,
                      backgroundColor: idx === 0 ? '#f59e0b' : '#52525b',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Top Questions by Information Gain */}
        <div className="space-y-1.5 min-w-0">
          <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
            期待情報利得（IG）上位の質問候補
          </div>
          {topQuestions.slice(0, 4).map((q, idx) => (
            <div
              key={q.question.id}
              className={`p-2 rounded-lg border ${
                idx === 0
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-100'
                  : 'bg-zinc-900/60 border-white/5 text-zinc-400'
              }`}
            >
              <div className="flex justify-between gap-2">
                <span className="line-clamp-1">{q.question.text}</span>
                <span className="font-mono-tech shrink-0 text-emerald-400">
                  +{q.informationGain.toFixed(3)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
