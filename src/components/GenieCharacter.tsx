import React from 'react';

export type GenieMood = 'idle' | 'thinking' | 'confident' | 'eureka' | 'shocked' | 'defeated';

interface GenieCharacterProps {
  mood: GenieMood;
  confidence?: number;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * ギター＆エフェクターの魔人「GEAR-INATOR」SVGキャラクター
 * 真空管オーラ・ピック型ジュエリー・表情変化でアキネーターらしい臨場感を演出
 */
export const GenieCharacter: React.FC<GenieCharacterProps> = ({
  mood,
  confidence = 0,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-24 h-24' : size === 'lg' ? 'w-44 h-44' : 'w-32 h-32';

  const auraColor =
    mood === 'eureka'
      ? '#f59e0b'
      : mood === 'confident'
        ? '#10b981'
        : mood === 'shocked' || mood === 'defeated'
          ? '#ef4444'
          : '#8b5cf6';

  return (
    <div className={`relative flex items-center justify-center ${dim} select-none`}>
      {/* Ambient Tube Glow */}
      <div
        className="absolute inset-1 rounded-full blur-2xl opacity-35 transition-colors duration-500 animate-pulse-glow"
        style={{ backgroundColor: auraColor }}
      />

      <svg
        viewBox="0 0 180 180"
        className="relative z-10 w-full h-full animate-float drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]"
        aria-label="機材魔人ギアネイター"
      >
        <defs>
          <linearGradient id="turbanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b2667" />
            <stop offset="50%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="skinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
          <linearGradient id="smokeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={auraColor} stopOpacity="0.65" />
            <stop offset="100%" stopColor={auraColor} stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="pickGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>

        {/* Swirling Lamp Smoke Base */}
        <path
          d="M52 146 Q90 176 128 146 Q114 168 90 172 Q66 168 52 146 Z"
          fill="url(#smokeGrad)"
        />
        <ellipse cx="90" cy="148" rx="40" ry="12" fill="#181824" stroke={auraColor} strokeWidth="2" />

        {/* Collar / Pedalboard Cape */}
        <path
          d="M44 146 C48 118, 66 112, 90 112 C114 112, 132 118, 136 146 Z"
          fill="#1e1b4b"
          stroke="#fbbf24"
          strokeWidth="2"
        />
        {/* Golden Guitar Cable Necklace */}
        <path d="M68 122 Q90 136 112 122" fill="none" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="90" cy="130" r="5" fill="#ef4444" />

        {/* Ears with Amp Jack Earrings */}
        <ellipse cx="48" cy="88" rx="7" ry="11" fill="#f59e0b" />
        <ellipse cx="132" cy="88" rx="7" ry="11" fill="#f59e0b" />
        <circle cx="46" cy="99" r="3.5" fill="none" stroke="#fef08a" strokeWidth="2" />
        <circle cx="134" cy="99" r="3.5" fill="none" stroke="#fef08a" strokeWidth="2" />

        {/* Head */}
        <ellipse cx="90" cy="86" rx="40" ry="38" fill="url(#skinGrad)" stroke="#92400e" strokeWidth="1.8" />

        {/* Turban styled like an Amp Head / Mystic Crown */}
        <path
          d="M42 74 C38 38, 62 18, 90 18 C118 18, 142 38, 138 74 C122 60, 58 60, 42 74 Z"
          fill="url(#turbanGrad)"
          stroke="#f59e0b"
          strokeWidth="2.5"
        />
        {/* Turban Folds */}
        <path d="M52 52 Q90 36 128 52" fill="none" stroke="#6366f1" strokeWidth="2.2" opacity="0.7" />
        <path d="M58 38 Q90 26 122 38" fill="none" stroke="#818cf8" strokeWidth="1.8" opacity="0.55" />

        {/* Guitar Pick Jewel on Turban */}
        <path
          d="M90 28 C100 28, 105 38, 101 48 C98 55, 93 60, 90 62 C87 60, 82 55, 79 48 C75 38, 80 28, 90 28 Z"
          fill="url(#pickGold)"
          stroke="#fffbeb"
          strokeWidth="1.5"
        />
        <circle cx="90" cy="43" r="4.5" fill={auraColor} />

        {/* Tuning Peg Antennae on Turban */}
        <line x1="54" y1="30" x2="43" y2="18" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="41" cy="16" r="4" fill="#fbbf24" />
        <line x1="126" y1="30" x2="137" y2="18" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="139" cy="16" r="4" fill="#fbbf24" />

        {/* Eyebrows */}
        {mood === 'confident' || mood === 'eureka' ? (
          <>
            <path d="M64 74 Q74 68 82 74" fill="none" stroke="#27272a" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M98 74 Q106 68 116 74" fill="none" stroke="#27272a" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : mood === 'shocked' || mood === 'defeated' ? (
          <>
            <path d="M64 70 Q73 64 82 72" fill="none" stroke="#27272a" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M98 72 Q107 64 116 70" fill="none" stroke="#27272a" strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M65 73 L82 76" fill="none" stroke="#27272a" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M115 73 L98 76" fill="none" stroke="#27272a" strokeWidth="3.5" strokeLinecap="round" />
          </>
        )}

        {/* Eyes */}
        {mood === 'eureka' ? (
          <>
            <circle cx="74" cy="84" r="7" fill="#18181b" />
            <circle cx="106" cy="84" r="7" fill="#18181b" />
            <path d="M74 79 L76 84 L74 89 L72 84 Z" fill="#fef08a" />
            <path d="M106 79 L108 84 L106 89 L104 84 Z" fill="#fef08a" />
          </>
        ) : mood === 'shocked' || mood === 'defeated' ? (
          <>
            <circle cx="74" cy="84" r="8" fill="#ffffff" stroke="#18181b" strokeWidth="2" />
            <circle cx="106" cy="84" r="8" fill="#ffffff" stroke="#18181b" strokeWidth="2" />
            <circle cx="74" cy="84" r="2.5" fill="#18181b" />
            <circle cx="106" cy="84" r="2.5" fill="#18181b" />
          </>
        ) : (
          <>
            <ellipse cx="74" cy="84" rx="6.5" ry={mood === 'thinking' ? 4.5 : 6} fill="#18181b" />
            <ellipse cx="106" cy="84" rx="6.5" ry={mood === 'thinking' ? 4.5 : 6} fill="#18181b" />
            <circle cx="76" cy="82" r="2.2" fill="#fde047" />
            <circle cx="108" cy="82" r="2.2" fill="#fde047" />
          </>
        )}

        {/* Stylish Goatee / Mustache */}
        <path
          d="M72 103 Q90 96 108 103 Q100 109 90 106 Q80 109 72 103 Z"
          fill="#18181b"
        />
        <path d="M84 116 L90 126 L96 116 Z" fill="#18181b" />

        {/* Mouth */}
        {mood === 'eureka' || mood === 'confident' ? (
          <path d="M78 106 Q90 116 102 106" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        ) : mood === 'shocked' || mood === 'defeated' ? (
          <ellipse cx="90" cy="110" rx="7" ry="5" fill="#7f1d1d" stroke="#18181b" strokeWidth="1.5" />
        ) : (
          <path d="M82 109 Q90 111 98 108" fill="none" stroke="#18181b" strokeWidth="2.5" strokeLinecap="round" />
        )}

        {/* Floating Sparkles when confidence is high */}
        {(confidence >= 60 || mood === 'eureka') && (
          <g fill="#fef08a">
            <path d="M24 58 L27 50 L30 58 L38 61 L30 64 L27 72 L24 64 L16 61 Z" />
            <path d="M150 48 L152 42 L154 48 L160 50 L154 52 L152 58 L150 52 L144 50 Z" />
          </g>
        )}
      </svg>
    </div>
  );
};
