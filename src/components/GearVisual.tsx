import React from 'react';
import type { GearItem } from '../types';

interface GearVisualProps {
  gear: Pick<GearItem, 'name' | 'brand' | 'colorHex' | 'accentHex' | 'visualType' | 'category'>;
  className?: string;
}

/**
 * ギター・エフェクターの形状とイメージカラーをカスタムSVGでリアル＆ポップに描画
 */
export const GearVisual: React.FC<GearVisualProps> = ({ gear, className = 'w-40 h-40' }) => {
  const { colorHex, accentHex, visualType, brand, name } = gear;
  const shortCode = name.split(' ')[0].slice(0, 7).toUpperCase();

  // ================= EFFECTOR SHAPES =================
  if (visualType === 'compact_boss') {
    return (
      <svg viewBox="0 0 160 190" className={className} aria-label={name}>
        <defs>
          <linearGradient id={`chassis-${shortCode}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={colorHex} />
            <stop offset="100%" stopColor="#111118" stopOpacity="0.95" />
          </linearGradient>
        </defs>
        {/* Main BOSS style enclosure */}
        <rect x="26" y="14" width="108" height="162" rx="14" fill={colorHex} stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
        {/* Top recessed knob panel */}
        <rect x="33" y="22" width="94" height="58" rx="8" fill="#18181f" opacity="0.88" />
        {/* Check LED */}
        <circle cx="80" cy="30" r="3.5" fill="#ef4444" />
        {/* Knobs */}
        {[49, 80, 111].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="56" r="11" fill="#101014" stroke="#71717a" strokeWidth="1.5" />
            <circle cx={cx} cy="56" r="7" fill={accentHex} opacity="0.9" />
            <line x1={cx} y1="56" x2={cx} y2="47" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          </g>
        ))}
        {/* Middle label bar */}
        <text x="80" y="96" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900" opacity="0.95">
          {brand.slice(0, 10).toUpperCase()}
        </text>
        {/* Rubber Footswitch Plate */}
        <rect x="33" y="105" width="94" height="63" rx="8" fill="#141419" stroke="#27272a" strokeWidth="2" />
        <rect x="41" y="114" width="78" height="36" rx="4" fill="#1f1f27" />
        <text x="80" y="136" textAnchor="middle" fill={accentHex} fontSize="10" fontWeight="800">
          {shortCode}
        </text>
        {/* Thumbscrew */}
        <circle cx="80" cy="159" r="5" fill="#52525b" stroke="#a1a1aa" strokeWidth="1.2" />
      </svg>
    );
  }

  if (visualType === 'round_fuzz') {
    return (
      <svg viewBox="0 0 180 180" className={className} aria-label={name}>
        <circle cx="90" cy="90" r="72" fill={colorHex} stroke="rgba(255,255,255,0.28)" strokeWidth="3" />
        <circle cx="90" cy="90" r="64" fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth="2" />
        {/* Two eye knobs */}
        <circle cx="62" cy="70" r="15" fill="#18181b" stroke="#d4d4d8" strokeWidth="2" />
        <line x1="62" y1="70" x2="62" y2="57" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx="118" cy="70" r="15" fill="#18181b" stroke="#d4d4d8" strokeWidth="2" />
        <line x1="118" y1="70" x2="118" y2="57" stroke="#ffffff" strokeWidth="2.5" />
        {/* Smile plate */}
        <path d="M52 102 Q90 120 128 102 L120 122 Q90 135 60 122 Z" fill="#111116" />
        <text x="90" y="119" textAnchor="middle" fill={accentHex} fontSize="11" fontWeight="900">
          FUZZ
        </text>
        {/* Stomp switch */}
        <circle cx="90" cy="142" r="9" fill="#d4d4d8" stroke="#52525b" strokeWidth="2.5" />
      </svg>
    );
  }

  if (visualType === 'wah_treadle') {
    return (
      <svg viewBox="0 0 180 190" className={className} aria-label={name}>
        {/* Side base */}
        <path d="M56 18 L124 18 L132 168 L48 168 Z" fill="#18181f" stroke="#52525b" strokeWidth="2.5" />
        {/* Treadle rubber */}
        <path d="M62 24 L118 24 L124 160 L56 160 Z" fill={colorHex} stroke={accentHex} strokeWidth="2" />
        {/* Grip ridges */}
        {[42, 58, 74, 90, 106, 122, 138].map((y) => (
          <line key={y} x1="68" y1={y} x2="112" y2={y} stroke="rgba(255,255,255,0.22)" strokeWidth="3" strokeLinecap="round" />
        ))}
        <circle cx="90" cy="90" r="16" fill="#111116" stroke={accentHex} strokeWidth="2" />
        <text x="90" y="94" textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="900">
          WAH
        </text>
      </svg>
    );
  }

  if (visualType === 'multi_floor' || visualType === 'rack_unit') {
    return (
      <svg viewBox="0 0 210 150" className={className} aria-label={name}>
        <rect x="10" y="20" width="190" height="110" rx="12" fill={colorHex} stroke="rgba(255,255,255,0.22)" strokeWidth="2.5" />
        {/* LCD Screen */}
        <rect x="26" y="34" width="106" height="44" rx="6" fill="#091520" stroke={accentHex} strokeWidth="2" />
        <text x="79" y="54" textAnchor="middle" fill={accentHex} fontSize="10" fontWeight="800">
          {brand.slice(0, 12).toUpperCase()}
        </text>
        <text x="79" y="68" textAnchor="middle" fill="#e2e8f0" fontSize="8">
          DSP ENGINE ACTIVE
        </text>
        {/* Expression pedal or encoder area */}
        <rect x="144" y="32" width="44" height="84" rx="6" fill="#14141b" stroke="#3f3f46" strokeWidth="1.5" />
        {/* Footswitch row */}
        {[34, 62, 90, 118].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="92" r="3" fill={accentHex} />
            <circle cx={cx} cy="108" r="8" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="2" />
          </g>
        ))}
      </svg>
    );
  }

  if (visualType === 'eq_slider') {
    return (
      <svg viewBox="0 0 160 190" className={className} aria-label={name}>
        <rect x="24" y="14" width="112" height="162" rx="14" fill={colorHex} stroke="rgba(255,255,255,0.25)" strokeWidth="2.5" />
        <rect x="34" y="24" width="92" height="68" rx="6" fill="#18181f" />
        {[44, 56, 68, 80, 92, 104, 116].map((x, i) => {
          const yOff = [46, 38, 52, 60, 44, 36, 50][i];
          return (
            <g key={x}>
              <line x1={x} y1="32" x2={x} y2="84" stroke="#52525b" strokeWidth="2.5" strokeLinecap="round" />
              <rect x={x - 4} y={yOff} width="8" height="10" rx="2" fill={accentHex} />
            </g>
          );
        })}
        <rect x="34" y="106" width="92" height="60" rx="8" fill="#141419" />
        <text x="80" y="140" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">
          {shortCode}
        </text>
      </svg>
    );
  }

  if (
    visualType === 'compact_stomp' ||
    visualType === 'mini_pedal' ||
    visualType === 'big_box' ||
    visualType === 'klon_box'
  ) {
    const isMini = visualType === 'mini_pedal';
    const isBig = visualType === 'big_box' || visualType === 'klon_box';
    const x = isMini ? 44 : isBig ? 14 : 28;
    const w = isMini ? 72 : isBig ? 132 : 104;
    return (
      <svg viewBox="0 0 160 190" className={className} aria-label={name}>
        <rect x={x} y="16" width={w} height="158" rx="14" fill={colorHex} stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" />
        {/* LED */}
        <circle cx="80" cy="30" r="4" fill="#ef4444" />
        {/* Knobs */}
        {(isMini ? [80] : isBig ? [42, 67, 93, 118] : [52, 80, 108]).map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="56" r={isMini ? 13 : 11} fill="#141419" stroke="#e4e4e7" strokeWidth="1.5" />
            <line x1={cx} y1="56" x2={cx} y2="46" stroke={accentHex} strokeWidth="2.5" strokeLinecap="round" />
          </g>
        ))}
        {/* Graphic center */}
        <rect x={x + 10} y="82" width={w - 20} height="34" rx="6" fill="rgba(0,0,0,0.34)" />
        <text x="80" y="97" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="900">
          {brand.slice(0, 12).toUpperCase()}
        </text>
        <text x="80" y="110" textAnchor="middle" fill={accentHex} fontSize="8.5" fontWeight="700">
          {shortCode}
        </text>
        {/* Footswitch(es) */}
        {(isBig ? [50, 110] : [80]).map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="144" r="11" fill="#a1a1aa" stroke="#27272a" strokeWidth="2" />
            <circle cx={cx} cy="144" r="6" fill="#f4f4f5" />
          </g>
        ))}
      </svg>
    );
  }

  // ================= GUITAR SHAPES =================
  if (visualType === 'acoustic' || visualType === 'classical') {
    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        {/* Neck & Headstock */}
        <rect x="83" y="8" width="14" height="26" rx="3" fill="#451a03" />
        <rect x="85" y="30" width="10" height="68" fill="#292524" />
        {/* Acoustic Body */}
        <path
          d="M90 88 C62 88, 52 106, 58 122 C63 132, 46 144, 48 164 C50 184, 70 190, 90 190 C110 190, 130 184, 132 164 C134 144, 117 132, 122 122 C128 106, 118 88, 90 88 Z"
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="3"
        />
        {/* Soundhole */}
        <circle cx="90" cy="122" r="14" fill="#18100c" stroke={accentHex} strokeWidth="2.5" />
        {/* Pickguard for steel acoustic */}
        {visualType === 'acoustic' && (
          <path d="M103 118 Q118 128 112 146 Q102 142 103 118 Z" fill="#451a03" opacity="0.85" />
        )}
        {/* Bridge */}
        <rect x="74" y="156" width="32" height="7" rx="2" fill="#1c1917" />
        {/* Strings */}
        <line x1="87" y1="30" x2="87" y2="156" stroke="#f5f5f4" strokeWidth="0.8" opacity="0.7" />
        <line x1="90" y1="30" x2="90" y2="156" stroke="#f5f5f4" strokeWidth="0.8" opacity="0.7" />
        <line x1="93" y1="30" x2="93" y2="156" stroke="#f5f5f4" strokeWidth="0.8" opacity="0.7" />
      </svg>
    );
  }

  if (visualType === 'v_shape') {
    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        <polygon points="82,8 98,8 95,30 85,30" fill={colorHex} />
        <rect x="85" y="30" width="10" height="72" fill="#1c1917" />
        {/* V Body */}
        <polygon
          points="90,94 142,186 118,186 90,136 62,186 38,186"
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="3"
        />
        <rect x="80" y="106" width="20" height="8" rx="1.5" fill="#d4d4d8" />
        <rect x="80" y="120" width="20" height="8" rx="1.5" fill="#d4d4d8" />
      </svg>
    );
  }

  if (visualType === 'explorer') {
    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        <polygon points="84,8 102,16 95,32 85,32" fill={colorHex} />
        <rect x="85" y="30" width="10" height="70" fill="#1c1917" />
        {/* Explorer jagged body */}
        <polygon
          points="72,96 114,92 146,164 114,174 102,154 64,186 42,158 64,132"
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="2.5"
        />
        <rect x="80" y="108" width="20" height="8" rx="1.5" fill="#e4e4e7" />
        <rect x="80" y="124" width="20" height="8" rx="1.5" fill="#e4e4e7" />
      </svg>
    );
  }

  if (visualType === 'headless') {
    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        {/* Headless neck top */}
        <rect x="84" y="22" width="12" height="74" rx="2" fill="#27272a" stroke="#71717a" strokeWidth="1" />
        {/* Ergonomic Boden-like body */}
        <path
          d="M72 90 L98 92 L126 116 L124 166 L104 182 L88 172 L66 184 L54 156 L62 124 Z"
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="2.5"
        />
        <rect x="78" y="112" width="24" height="9" rx="2" fill="#18181b" transform="rotate(-6 90 116)" />
        <rect x="78" y="136" width="24" height="9" rx="2" fill="#18181b" transform="rotate(-6 90 140)" />
        <rect x="77" y="156" width="26" height="8" rx="1" fill="#d4d4d8" />
      </svg>
    );
  }

  // Default Electric Guitar Silhouette (Strat, Tele, Les Paul, SG, Hollow, Offset, Superstrat)
  const isSingleCut = visualType === 'lespaul' || visualType === 'tele';
  const isHollow = visualType === 'hollow';
  const isOffset = visualType === 'offset';

  return (
    <svg viewBox="0 0 180 200" className={className} aria-label={name}>
      {/* Headstock */}
      <path
        d={isSingleCut ? 'M82 8 L98 8 L96 30 L84 30 Z' : 'M84 8 C96 8, 102 18, 95 30 L84 30 Z'}
        fill={isSingleCut ? '#1c1917' : '#d6b482'}
        stroke="rgba(255,255,255,0.2)"
      />
      {/* Neck */}
      <rect x="85" y="30" width="10" height="68" fill={visualType === 'strat' || visualType === 'tele' ? '#d6b482' : '#292524'} />

      {/* Body */}
      {isSingleCut ? (
        <path
          d="M90 92 C66 90, 56 108, 60 124 C63 136, 48 150, 52 168 C56 186, 74 190, 90 190 C106 190, 126 186, 130 166 C134 148, 118 134, 122 122 C125 112, 118 102, 110 106 C105 108, 104 94, 90 92 Z"
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="2.5"
        />
      ) : isOffset ? (
        <path
          d="M72 88 C62 94, 58 112, 64 128 C68 138, 48 158, 54 176 C60 190, 82 190, 96 186 C114 182, 132 172, 130 154 C128 138, 114 130, 118 116 C122 104, 114 92, 106 96 L96 102 L84 96 Z"
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="2.5"
        />
      ) : (
        <path
          d="M70 86 C60 94, 56 112, 62 126 C66 136, 48 150, 52 170 C56 188, 74 190, 90 190 C106 190, 124 188, 128 170 C132 150, 114 136, 118 126 C124 112, 120 96, 110 90 C104 88, 102 100, 96 100 L84 100 C78 100, 76 84, 70 86 Z"
          fill={colorHex}
          stroke={accentHex}
          strokeWidth="2.5"
        />
      )}

      {/* Hollow f-holes */}
      {isHollow && (
        <>
          <path d="M68 128 Q62 142 70 156" fill="none" stroke="#09090b" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M112 128 Q118 142 110 156" fill="none" stroke="#09090b" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}

      {/* Pickups */}
      <rect x="78" y="108" width="24" height="8" rx="2" fill={accentHex} stroke="#18181b" strokeWidth="1" />
      <rect x="78" y="124" width="24" height="8" rx="2" fill={accentHex} stroke="#18181b" strokeWidth="1" />
      <rect x="78" y="140" width="24" height="8" rx="2" fill={accentHex} stroke="#18181b" strokeWidth="1" />

      {/* Bridge */}
      <rect x="76" y="156" width="28" height="9" rx="2" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="1" />

      {/* Strings */}
      <line x1="88" y1="30" x2="88" y2="156" stroke="#ffffff" strokeWidth="0.7" opacity="0.65" />
      <line x1="92" y1="30" x2="92" y2="156" stroke="#ffffff" strokeWidth="0.7" opacity="0.65" />
    </svg>
  );
};
