import React from 'react';
import { BrainCircuit } from 'lucide-react';
import type { QuestionEvaluation, RankedCandidate } from '../types';

interface BrainInspectorProps {
  ranked: RankedCandidate[];
  entropy: number;
  topQuestions: QuestionEvaluation[];
}

export const BrainInspector: React.FC<BrainInspectorProps> = ({
  ranked,
  entropy,
  topQuestions,
}) => {
  const top5 = ranked.slice(0, 5);

  return (
    <div className="pedal-card rounded-2xl p-4 text-xs space-y-3 animate-slide-up border-amber-500/20">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div className="flex items-center gap-2 font-bold text-amber-300 min-w-0">
          <BrainCircuit className="w-4 h-4 shrink-0" />
          <span className="truncate">AMP-9000 解析回路（ベイズ事後確率 & 情報エントロピー）</span>
        </div>
        <span className="font-mono-tech text-zinc-400 whitespace-nowrap shrink-0">
          H = <strong className="text-emerald-400">{entropy.toFixed(2)}</strong> bits
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Candidates */}
        <div className="space-y-1.5">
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
        <div className="space-y-1.5">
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
