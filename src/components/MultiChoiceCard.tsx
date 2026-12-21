import React from 'react';
import { HelpCircle, Zap } from 'lucide-react';
import type { MultiChoiceOption, MultiChoiceQuestion } from '../types';

interface MultiChoiceCardProps {
  question: MultiChoiceQuestion;
  onSelect: (option: MultiChoiceOption) => void;
  disabled?: boolean;
}

const isCssColor = (value?: string): value is string =>
  typeof value === 'string' && /^(#|rgb\(|rgba\(|hsl\(|hsla\()/i.test(value.trim());

export const MultiChoiceCard: React.FC<MultiChoiceCardProps> = ({
  question,
  onSelect,
  disabled = false,
}) => {
  return (
    <div className="pedal-card rounded-2xl p-4 sm:p-5 border-white/10 space-y-4 animate-slide-up overflow-hidden">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-bold tracking-wider uppercase text-amber-300 font-mono-tech">
          <Zap className="w-3 h-3 shrink-0" />
          <span>1問多択ショートカット</span>
        </div>
        <h2 className="text-base sm:text-lg font-bold text-zinc-100 leading-snug break-words">
          {question.text}
        </h2>
        {question.hint && (
          <p className="text-xs text-zinc-400 leading-relaxed break-words">{question.hint}</p>
        )}
      </div>

      {/* Options Grid */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 ${
          disabled ? 'opacity-50 pointer-events-none' : ''
        }`}
      >
        {question.options.map((option, index) => {
          const isUnknown = option.impliedAnswers.length === 0;
          const accentColor = isCssColor(option.accent) ? option.accent : '#f59e0b';

          return (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(option)}
              className={`group relative w-full min-h-[52px] min-w-0 text-left rounded-xl p-3.5 border transition-all duration-150 flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 active:scale-[0.98] ${
                disabled ? 'opacity-50 pointer-events-none cursor-not-allowed' : 'cursor-pointer'
              } ${
                isUnknown
                  ? 'bg-zinc-900/45 border-white/10 text-zinc-300 hover:bg-zinc-800/65 hover:border-zinc-500/45 focus-visible:ring-zinc-400/50'
                  : 'bg-zinc-900/80 border-white/10 text-zinc-100 hover:bg-zinc-800/90 hover:border-amber-400/50 hover:shadow-[0_0_20px_-6px_rgba(245,158,11,0.45)] focus-visible:ring-amber-400/60'
              }`}
            >
              {/* Top row: LED/icon + label + desktop shortcut badge */}
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="flex items-start gap-2.5 min-w-0">
                  {isUnknown ? (
                    <HelpCircle className="w-4 h-4 mt-0.5 shrink-0 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
                  ) : (
                    <span
                      className="w-2.5 h-2.5 mt-1.5 rounded-full shrink-0 ring-2 ring-white/10 transition-transform duration-150 group-hover:scale-110"
                      style={{
                        backgroundColor: accentColor,
                        boxShadow: `0 0 10px ${accentColor}99`,
                      }}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`font-bold text-sm leading-snug break-words min-w-0 ${
                      isUnknown
                        ? 'text-zinc-300 group-hover:text-zinc-100'
                        : 'text-zinc-100 group-hover:text-amber-200'
                    } transition-colors`}
                  >
                    {option.label}
                  </span>
                </div>

                <span
                  className={`hidden sm:inline-block shrink-0 whitespace-nowrap font-mono-tech text-[10px] tracking-wider px-1.5 py-0.5 rounded border ${
                    isUnknown
                      ? 'bg-zinc-950/60 border-white/10 text-zinc-500 group-hover:text-zinc-300'
                      : 'bg-zinc-950/70 border-amber-500/25 text-amber-300/80 group-hover:border-amber-400/50 group-hover:text-amber-200'
                  }`}
                >
                  KEY {index + 1}
                </span>
              </div>

              {/* Sub label */}
              {option.subLabel && (
                <div
                  className={`text-[11px] leading-relaxed break-words pl-[18px] sm:pl-5 ${
                    isUnknown ? 'text-zinc-500 group-hover:text-zinc-400' : 'text-zinc-400 group-hover:text-zinc-300'
                  } transition-colors`}
                >
                  {option.subLabel}
                </div>
              )}

              {/* Subtle bottom accent bar on active category cards */}
              {!isUnknown && (
                <span
                  className="pointer-events-none absolute inset-x-3 bottom-0 h-[2px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-150 bg-gradient-to-r from-amber-500/0 via-amber-400/80 to-emerald-400/80"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
