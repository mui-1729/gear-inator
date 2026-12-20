import React from 'react';

export type AmpMood = 'idle' | 'thinking' | 'confident' | 'eureka' | 'shocked' | 'defeated';

interface AmpMascotProps {
  mood: AmpMood;
  confidence?: number;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * 喋るヴィンテージ真空管ギターアンプ型AIマスコット「AMP-9000」
 * 魔人・精霊の枠を脱却し、100%ギター＆音楽スタジオ世界観のオリジナルキャラクター
 * - 頭上：発光する2本の真空管（12AX7）
 * - 両耳：スタジオモニターヘッドホン＆L字ギターシールドプラグ
 * - 顔：オシロスコープ＆アナログVUメーター（確信度・感情でリアルタイム変化）
 * - 下部：ヴィンテージアンプのコントロールノブ＆赤いパイロットランプ
 */
export const AmpMascot: React.FC<AmpMascotProps> = ({ mood, confidence = 0, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-24 h-24' : size === 'lg' ? 'w-44 h-44' : 'w-32 h-32';

  const glowColor =
    mood === 'eureka'
      ? '#f59e0b'
      : mood === 'confident'
        ? '#10b981'
        : mood === 'shocked' || mood === 'defeated'
          ? '#ef4444'
          : '#fb923c';

  const tubeCore =
    mood === 'defeated' || mood === 'shocked'
      ? '#71717a'
      : mood === 'eureka' || confidence >= 70
        ? '#fef08a'
        : '#fb923c';

  const screenWave =
    mood === 'eureka'
      ? 'M42 96 L52 78 L62 114 L74 74 L86 116 L98 76 L110 112 L120 82 L130 96 L138 96'
      : mood === 'confident'
        ? 'M42 96 Q54 74 66 96 T90 96 T114 96 T138 96'
        : mood === 'thinking'
          ? 'M42 96 Q50 84 58 96 T74 96 T90 96 T106 96 T122 96 T138 96'
          : mood === 'shocked' || mood === 'defeated'
            ? 'M42 102 L64 102 L72 90 L80 110 L90 98 L138 98'
            : 'M42 96 Q66 86 90 96 T138 96';

  return (
    <div className={`relative flex items-center justify-center ${dim} select-none`}>
      {/* Warm Tube Backglow */}
      <div
        className="absolute inset-2 rounded-full blur-2xl opacity-35 transition-colors duration-500 animate-pulse-glow"
        style={{ backgroundColor: glowColor }}
      />

      <svg
        viewBox="0 0 180 180"
        className="relative z-10 w-full h-full animate-float drop-shadow-[0_14px_22px_rgba(0,0,0,0.72)]"
        aria-label="ギターアンプ型AIマスコット AMP-9000"
      >
        <defs>
          <linearGradient id="ampTolex" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#27272f" />
            <stop offset="55%" stopColor="#17171d" />
            <stop offset="100%" stopColor="#0d0d12" />
          </linearGradient>
          <linearGradient id="goldFaceplate" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="tubeGlass" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#fef3c7" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id="screenBg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#06141a" />
            <stop offset="100%" stopColor="#0c1d24" />
          </linearGradient>
        </defs>

        {/* Studio Headphone Band arching over the amp */}
        <path
          d="M24 98 C22 36, 52 16, 90 16 C128 16, 158 36, 156 98"
          fill="none"
          stroke="#3f3f46"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M36 68 C46 32, 66 20, 90 20 C114 20, 134 32, 144 68"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Vacuum Tubes (2x 12AX7 on top) */}
        {[66, 114].map((cx, idx) => (
          <g key={cx}>
            {/* Metal base */}
            <rect x={cx - 10} y="48" width="20" height="8" rx="2" fill="#52525b" />
            {/* Glass bulb */}
            <path
              d={`M${cx - 9} 48 L${cx - 9} 30 C${cx - 9} 22, ${cx + 9} 22, ${cx + 9} 30 L${cx + 9} 48 Z`}
              fill="url(#tubeGlass)"
              stroke="#a1a1aa"
              strokeWidth="1.5"
            />
            {/* Filament glow */}
            <rect x={cx - 4} y="32" width="8" height="14" rx="2" fill={tubeCore} opacity="0.92" />
            <circle cx={cx} cy="36" r="6" fill={glowColor} opacity={mood === 'defeated' ? 0.08 : 0.4} />
            {/* Smoke puff if defeated */}
            {(mood === 'defeated' || mood === 'shocked') && (
              <path
                d={`M${cx} 20 Q${cx + (idx === 0 ? -6 : 6)} 12 ${cx + (idx === 0 ? -2 : 2)} 5`}
                fill="none"
                stroke="#9ca3af"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.75"
              />
            )}
          </g>
        ))}

        {/* Top Amp Handle */}
        <path
          d="M78 52 Q90 44 102 52"
          fill="none"
          stroke="#71717a"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Guitar Shield Cable plugging into bottom-right */}
        <path
          d="M154 134 C170 134, 174 154, 160 166"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <rect x="148" y="129" width="11" height="10" rx="2" fill="#d4d4d8" stroke="#52525b" strokeWidth="1.2" />

        {/* Left & Right Headphone Ear Cups */}
        <rect x="14" y="80" width="14" height="44" rx="7" fill="#18181f" stroke="#f59e0b" strokeWidth="2" />
        <rect x="152" y="80" width="14" height="44" rx="7" fill="#18181f" stroke="#f59e0b" strokeWidth="2" />

        {/* Main Vintage Amp Head Cabinet */}
        <rect
          x="26"
          y="54"
          width="128"
          height="104"
          rx="16"
          fill="url(#ampTolex)"
          stroke="#52525b"
          strokeWidth="2.5"
        />
        {/* Metallic Corner Protectors */}
        <path d="M26 68 L26 60 Q26 54 32 54 L40 54" fill="none" stroke="#d4d4d8" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M140 54 L148 54 Q154 54 154 60 L154 68" fill="none" stroke="#d4d4d8" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M26 144 L26 152 Q26 158 32 158 L40 158" fill="none" stroke="#d4d4d8" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M140 158 L148 158 Q154 158 154 152 L154 144" fill="none" stroke="#d4d4d8" strokeWidth="3.5" strokeLinecap="round" />

        {/* Rubber Amp Feet */}
        <rect x="42" y="158" width="18" height="7" rx="3" fill="#09090b" stroke="#3f3f46" />
        <rect x="120" y="158" width="18" height="7" rx="3" fill="#09090b" stroke="#3f3f46" />

        {/* Face / Oscilloscope Grille Screen */}
        <rect
          x="36"
          y="64"
          width="108"
          height="58"
          rx="10"
          fill="url(#screenBg)"
          stroke={glowColor}
          strokeWidth="2"
        />

        {/* Subtle Oscilloscope Grid */}
        <line x1="38" y1="96" x2="142" y2="96" stroke="#164e63" strokeWidth="1" opacity="0.6" />
        <line x1="90" y1="66" x2="90" y2="120" stroke="#164e63" strokeWidth="1" opacity="0.4" />

        {/* Live Soundwave / Mouth Line */}
        <path
          d={screenWave}
          fill="none"
          stroke={glowColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Expressive LED Eyes inside Oscilloscope */}
        {mood === 'eureka' ? (
          <>
            {/* Starburst / Lightning eyes */}
            <path d="M62 74 L65 81 L72 82 L66 86 L68 92 L62 88 L56 92 L58 86 L52 82 L59 81 Z" fill="#fef08a" />
            <path d="M118 74 L121 81 L128 82 L122 86 L124 92 L118 88 L112 92 L114 86 L108 82 L115 81 Z" fill="#fef08a" />
          </>
        ) : mood === 'shocked' || mood === 'defeated' ? (
          <>
            {/* Clipping X X eyes */}
            <path d="M56 75 L68 87 M68 75 L56 87" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M112 75 L124 87 M124 75 L112 87" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" />
          </>
        ) : mood === 'confident' ? (
          <>
            {/* Sharp confident glowing eyes */}
            <path d="M54 83 Q62 74 70 83" fill="none" stroke="#34d399" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M110 83 Q118 74 126 83" fill="none" stroke="#34d399" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : mood === 'thinking' ? (
          <>
            {/* Analyzing scanner eyes */}
            <rect x="54" y="77" width="16" height="8" rx="4" fill="#fbbf24" />
            <rect x="110" y="77" width="16" height="8" rx="4" fill="#fbbf24" />
            <circle cx="65" cy="81" r="2.2" fill="#09090b" />
            <circle cx="121" cy="81" r="2.2" fill="#09090b" />
          </>
        ) : (
          <>
            {/* Friendly studio idle eyes */}
            <path d="M55 83 Q62 76 69 83" fill="none" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M111 83 Q118 76 125 83" fill="none" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" />
          </>
        )}

        {/* Gold Control Faceplate (Marshall/Fender style) */}
        <rect x="36" y="128" width="108" height="22" rx="5" fill="url(#goldFaceplate)" />

        {/* Pilot Jewel Lamp */}
        <circle cx="48" cy="139" r="4.5" fill={mood === 'defeated' ? '#7f1d1d' : '#ef4444'} stroke="#18181b" strokeWidth="1.2" />
        <circle cx="46.5" cy="137.5" r="1.4" fill="#fecaca" />

        {/* 4 Mini Amp Knobs (GAIN / T / M / B) */}
        {[70, 88, 106, 124].map((kx, i) => (
          <g key={kx}>
            <circle cx={kx} cy="139" r="6" fill="#18181b" stroke="#fef3c7" strokeWidth="1" />
            <line
              x1={kx}
              y1="139"
              x2={kx + (i % 2 === 0 ? 3 : -3)}
              y2="134.5"
              stroke="#fbbf24"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        ))}

        {/* Floating Musical Notes when confident or eureka */}
        {(confidence >= 55 || mood === 'eureka') && (
          <g fill="#fef08a" fontWeight="900" fontSize="16">
            <text x="8" y="54">♪</text>
            <text x="158" y="48">♫</text>
          </g>
        )}
      </svg>
    </div>
  );
};
