import React, { useId } from 'react';
import type { GearItem } from '../types';

interface GearVisualProps {
  gear: Pick<GearItem, 'name' | 'brand' | 'colorHex' | 'accentHex' | 'visualType' | 'category'> & {
    features?: Record<string, number>;
  };
  className?: string;
}

const FRET_YS = [41, 47.5, 53.5, 59, 64, 68.5, 72.5, 76.5, 80, 83.5, 86.5, 89.5, 92.2, 94.8, 97.2];
const DOT_INLAY_YS = [50.5, 61.5, 70.5, 78.2, 88, 96];

function parseHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Ensures dark bodies remain clearly legible against dark card backgrounds
 * while keeping bright finishes tasteful and crisp.
 */
function resolveBodyStroke(colorHex: string, accentHex: string): string {
  const bodyLum = parseHexLuminance(colorHex);
  const accentLum = parseHexLuminance(accentHex);
  if (bodyLum < 0.14 && accentLum < 0.2) {
    return 'rgba(255,255,255,0.28)';
  }
  if (bodyLum < 0.08) {
    return 'rgba(228,228,231,0.34)';
  }
  return accentHex;
}

function renderStrings(
  bridgeY: number,
  nutY = 34,
  nutLeft = 86.2,
  nutRight = 93.8,
  bridgeLeft = 81.2,
  bridgeRight = 98.8
) {
  return (
    <g pointerEvents="none">
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const t = i / 5;
        const x1 = nutLeft + (nutRight - nutLeft) * t;
        const x2 = bridgeLeft + (bridgeRight - bridgeLeft) * t;
        const width = 0.78 - t * 0.34;
        const opacity = 0.62 - t * 0.12;
        return (
          <line
            key={i}
            x1={x1}
            y1={nutY}
            x2={x2}
            y2={bridgeY}
            stroke="#f4f4f5"
            strokeWidth={width}
            opacity={opacity}
          />
        );
      })}
    </g>
  );
}

function renderFretboard(
  fbColor: string,
  isMapleBoard: boolean,
  inlayStyle: 'dot' | 'trapezoid' = 'dot',
  endY = 100
) {
  const inlayColor = isMapleBoard ? '#4a3520' : '#e4e4e7';
  const fretStroke = isMapleBoard ? 'rgba(92,67,40,0.55)' : 'rgba(212,212,216,0.55)';
  return (
    <g>
      {/* Tapered fretboard */}
      <polygon
        points={`85,34 95,34 97.4,${endY} 82.6,${endY}`}
        fill={fbColor}
        stroke={isMapleBoard ? '#9a7440' : '#18181b'}
        strokeWidth="0.6"
      />
      {/* Subtle maple wood edge */}
      {!isMapleBoard && (
        <>
          <line x1="85" y1="34" x2="82.6" y2={endY} stroke="rgba(228,228,231,0.22)" strokeWidth="0.6" />
          <line x1="95" y1="34" x2="97.4" y2={endY} stroke="rgba(228,228,231,0.22)" strokeWidth="0.6" />
        </>
      )}
      {/* Nut */}
      <rect x="84.7" y="32.5" width="10.6" height="2" rx="0.5" fill="#f5f0e1" stroke="#3f3f46" strokeWidth="0.3" />
      {/* Fret wires */}
      {FRET_YS.filter((y) => y < endY - 1).map((y) => {
        const t = (y - 34) / (endY - 34);
        const halfW = 5 + t * 2.3;
        return (
          <line
            key={y}
            x1={90 - halfW}
            y1={y}
            x2={90 + halfW}
            y2={y}
            stroke={fretStroke}
            strokeWidth="0.55"
          />
        );
      })}
      {/* Inlays */}
      {inlayStyle === 'trapezoid'
        ? DOT_INLAY_YS.filter((y) => y < endY - 2).map((y, idx) => {
            const w = idx === 4 ? 7.2 : 5.8 - idx * 0.15;
            const h = idx >= 4 ? 2.1 : 2.6;
            return (
              <polygon
                key={y}
                points={`${90 - w / 2},${y - h / 2} ${90 + w / 2},${y - h / 2} ${90 + w / 2 - 0.5},${y + h / 2} ${90 - w / 2 + 0.5},${y + h / 2}`}
                fill="#ede8dc"
                opacity="0.88"
              />
            );
          })
        : DOT_INLAY_YS.filter((y) => y < endY - 2).map((y, idx) =>
            idx === 4 ? (
              <g key={y}>
                <circle cx="87.2" cy={y} r="1" fill={inlayColor} opacity="0.88" />
                <circle cx="92.8" cy={y} r="1" fill={inlayColor} opacity="0.88" />
              </g>
            ) : (
              <circle key={y} cx="90" cy={y} r="1.05" fill={inlayColor} opacity="0.85" />
            )
          )}
    </g>
  );
}

function renderPegs6Inline(pegYs: number[], postX = 83.2, buttonX = 78.6) {
  return (
    <g>
      {pegYs.map((y, idx) => {
        const px = postX - idx * 0.08;
        return (
          <g key={y}>
            <line x1={buttonX + 1.5} y1={y} x2={px} y2={y} stroke="#a1a1aa" strokeWidth="1" />
            <ellipse cx={buttonX} cy={y} rx="1.8" ry="1.2" fill="#e4e4e7" stroke="#52525b" strokeWidth="0.45" />
          </g>
        );
      })}
    </g>
  );
}

function renderPosts6Inline(pegYs: number[], postX = 85.2) {
  return (
    <g>
      {pegYs.map((y, idx) => (
        <circle
          key={y}
          cx={postX - idx * 0.08}
          cy={y}
          r="1.15"
          fill="#d4d4d8"
          stroke="#3f3f46"
          strokeWidth="0.45"
        />
      ))}
    </g>
  );
}

function renderPegs3x3(ys: [number, number, number]) {
  return (
    <g>
      {ys.map((y) => (
        <g key={y}>
          {/* Left tuner */}
          <line x1="78.8" y1={y} x2="83.6" y2={y} stroke="#a1a1aa" strokeWidth="1" />
          <rect x="76.5" y={y - 1.5} width="2.8" height="3" rx="0.9" fill="#e4e4e7" stroke="#52525b" strokeWidth="0.45" />
          <circle cx="85" cy={y} r="1.1" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="0.4" />
          {/* Right tuner */}
          <line x1="96.4" y1={y} x2="101.2" y2={y} stroke="#a1a1aa" strokeWidth="1" />
          <rect x="100.7" y={y - 1.5} width="2.8" height="3" rx="0.9" fill="#e4e4e7" stroke="#52525b" strokeWidth="0.45" />
          <circle cx="95" cy={y} r="1.1" fill="#d4d4d8" stroke="#3f3f46" strokeWidth="0.4" />
        </g>
      ))}
    </g>
  );
}

function renderHumbucker(
  x: number,
  y: number,
  opts: {
    ringFill?: string;
    coverFill?: string;
    openCoil?: boolean;
    gold?: boolean;
    wideRange?: boolean;
    w?: number;
    h?: number;
  } = {}
) {
  const w = opts.w ?? 24;
  const h = opts.h ?? 11.5;
  const ringFill = opts.ringFill ?? '#efe6d5';
  const coverFill = opts.gold ? '#e0be62' : opts.coverFill ?? '#d4d4d8';
  const poleCount = 6;
  const poleSpacing = (w - 6) / (poleCount - 1);

  return (
    <g>
      {/* Mounting ring */}
      <rect
        x={x - 1.8}
        y={y - 1.8}
        width={w + 3.6}
        height={h + 3.6}
        rx="1.5"
        fill={ringFill}
        stroke="#27272a"
        strokeWidth="0.6"
      />
      {opts.openCoil ? (
        <>
          <rect x={x} y={y} width={w} height={h} rx="1.6" fill="#18181b" stroke="#3f3f46" strokeWidth="0.5" />
          <rect x={x + 0.8} y={y + 0.9} width={w - 1.6} height={h / 2 - 1.2} rx="1.2" fill="#27272a" />
          <rect x={x + 0.8} y={y + h / 2 + 0.3} width={w - 1.6} height={h / 2 - 1.2} rx="1.2" fill="#27272a" />
          {Array.from({ length: poleCount }).map((_, i) => (
            <g key={i}>
              <circle cx={x + 3 + i * poleSpacing} cy={y + h * 0.27} r="0.85" fill="#d4d4d8" />
              <circle cx={x + 3 + i * poleSpacing} cy={y + h * 0.73} r="0.85" fill="#d4d4d8" />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x={x} y={y} width={w} height={h} rx="1.6" fill={coverFill} stroke="#3f3f46" strokeWidth="0.6" />
          <rect x={x + 1.5} y={y + 1.2} width={w - 3} height="2.2" rx="1" fill="#ffffff" opacity="0.28" />
          {opts.wideRange ? (
            <>
              {[0, 1, 2].map((i) => (
                <circle key={`t-${i}`} cx={x + 3.5 + i * 3.1} cy={y + h * 0.3} r="0.9" fill="#52525b" />
              ))}
              {[0, 1, 2].map((i) => (
                <circle key={`b-${i}`} cx={x + w - 9.7 + i * 3.1} cy={y + h * 0.7} r="0.9" fill="#52525b" />
              ))}
            </>
          ) : (
            Array.from({ length: poleCount }).map((_, i) => (
              <circle key={i} cx={x + 3 + i * poleSpacing} cy={y + h * 0.62} r="0.85" fill="#52525b" />
            ))
          )}
        </>
      )}
    </g>
  );
}

function renderSingleCoil(
  cx: number,
  cy: number,
  opts: {
    w?: number;
    h?: number;
    fill?: string;
    stroke?: string;
    angle?: number;
    poleFill?: string;
  } = {}
) {
  const w = opts.w ?? 22;
  const h = opts.h ?? 6.8;
  const fill = opts.fill ?? '#f5f0e6';
  const stroke = opts.stroke ?? '#27272a';
  const poleFill = opts.poleFill ?? '#9ca3af';
  const angle = opts.angle ?? 0;
  const poleSpacing = (w - 6) / 5;
  return (
    <g transform={angle ? `rotate(${angle} ${cx} ${cy})` : undefined}>
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        rx={h / 2}
        fill={fill}
        stroke={stroke}
        strokeWidth="0.65"
      />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={cx - w / 2 + 3 + i * poleSpacing} cy={cy} r="0.85" fill={poleFill} />
      ))}
    </g>
  );
}

function renderP90(
  cx: number,
  cy: number,
  opts: { w?: number; h?: number; fill?: string; dogEar?: boolean } = {}
) {
  const w = opts.w ?? 25;
  const h = opts.h ?? 9.5;
  const fill = opts.fill ?? '#efe6d2';
  const poleSpacing = (w - 8) / 5;
  return (
    <g>
      {opts.dogEar && (
        <>
          <polygon
            points={`${cx - w / 2},${cy - h / 2} ${cx - w / 2 - 4.5},${cy} ${cx - w / 2},${cy + h / 2}`}
            fill={fill}
            stroke="#18181b"
            strokeWidth="0.65"
          />
          <polygon
            points={`${cx + w / 2},${cy - h / 2} ${cx + w / 2 + 4.5},${cy} ${cx + w / 2},${cy + h / 2}`}
            fill={fill}
            stroke="#18181b"
            strokeWidth="0.65"
          />
          <circle cx={cx - w / 2 - 2.2} cy={cy} r="0.7" fill="#71717a" />
          <circle cx={cx + w / 2 + 2.2} cy={cy} r="0.7" fill="#71717a" />
        </>
      )}
      <rect
        x={cx - w / 2}
        y={cy - h / 2}
        width={w}
        height={h}
        rx="2.6"
        fill={fill}
        stroke="#18181b"
        strokeWidth="0.75"
      />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={cx - w / 2 + 4 + i * poleSpacing} cy={cy} r="0.95" fill="#52525b" />
      ))}
    </g>
  );
}

function renderTuneOMatic(yBridge: number, yTail: number, metalFill = '#d4d4d8') {
  return (
    <g>
      {/* Tune-o-matic bridge */}
      <rect x="76" y={yBridge} width="28" height="5.5" rx="1.6" fill={metalFill} stroke="#3f3f46" strokeWidth="0.6" />
      <circle cx="77.8" cy={yBridge + 2.75} r="1.4" fill="#a1a1aa" stroke="#27272a" strokeWidth="0.45" />
      <circle cx="102.2" cy={yBridge + 2.75} r="1.4" fill="#a1a1aa" stroke="#27272a" strokeWidth="0.45" />
      {[81.5, 84.9, 88.3, 91.7, 95.1, 98.5].map((sx) => (
        <line key={sx} x1={sx} y1={yBridge + 1} x2={sx} y2={yBridge + 4.5} stroke="#3f3f46" strokeWidth="0.65" />
      ))}
      {/* Stopbar tailpiece */}
      <rect x="75.5" y={yTail} width="29" height="5.8" rx="2.9" fill={metalFill} stroke="#3f3f46" strokeWidth="0.6" />
      <circle cx="77.6" cy={yTail + 2.9} r="1.6" fill="#a1a1aa" stroke="#27272a" strokeWidth="0.45" />
      <circle cx="102.4" cy={yTail + 2.9} r="1.6" fill="#a1a1aa" stroke="#27272a" strokeWidth="0.45" />
    </g>
  );
}

function renderKnob(cx: number, cy: number, r = 3.4, fill = '#27272a', ring = '#d4d4d8') {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={fill} stroke={ring} strokeWidth="0.7" />
      <circle cx={cx} cy={cy} r={r * 0.56} fill={ring} opacity="0.22" />
      <line x1={cx} y1={cy} x2={cx + r * 0.45} y2={cy - r * 0.5} stroke="#f4f4f5" strokeWidth="0.65" strokeLinecap="round" opacity="0.75" />
    </g>
  );
}

/**
 * ギター・エフェクターの形状とイメージカラーをカスタムSVGでリアル＆ポップに描画
 */
export const GearVisual: React.FC<GearVisualProps> = ({ gear, className = 'w-40 h-40' }) => {
  const uid = useId().replace(/:/g, '');
  const { colorHex, accentHex, visualType, brand, name } = gear;
  const shortCode = name.split(' ')[0].slice(0, 7).toUpperCase();

  // ================= EFFECTOR SHAPES =================
  if (visualType === 'compact_boss') {
    return (
      <svg viewBox="0 0 160 190" className={className} aria-label={name}>
        <defs>
          <linearGradient id={`chassis-${uid}`} x1="0" y1="0" x2="1" y2="1">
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

  // ================= NON-STANDARD GUITAR SHAPES =================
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

  // ================= SPEC-AWARE ELECTRIC GUITAR HELPERS =================
  const f = gear.features ?? {};
  const mapleExplicit = (f.g_maple_fingerboard ?? 0) >= 0.6;
  const rosewoodExplicit = (f.g_rosewood_fingerboard ?? 0) >= 0.6;
  const isMapleBoard =
    mapleExplicit || (!rosewoodExplicit && (visualType === 'tele' || visualType === 'strat'));
  const is70sLargeHead = (f.g_70s_large_head_spec ?? 0) >= 0.6;
  const is60sSmallGuard = (f.g_60s_slim_spec ?? 0) >= 0.6;
  const isHollowBody = (f.g_hollow ?? 0) >= 0.6 || visualType === 'hollow';
  const hasHumbucker = (f.g_pu_humbucker ?? 0) >= 0.65;
  const hasP90 = (f.g_pu_p90 ?? 0) >= 0.65;
  const has3PU = (f.g_pu_3pu ?? 0) >= 0.6;
  const isSinglePU = (f.g_single_pu ?? 0) >= 0.65;
  const fbColor = isMapleBoard ? '#e3c088' : '#3a261d';
  const bodyStroke = resolveBodyStroke(colorHex, accentHex);
  const bodyLum = parseHexLuminance(colorHex);
  const pickguardStroke = parseHexLuminance(accentHex) > 0.72 ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.2)';
  const isGoldHardware =
    accentHex.toLowerCase() === '#d4af37' ||
    accentHex.toLowerCase() === '#d9b14a' ||
    accentHex.toLowerCase() === '#e0b954' ||
    accentHex.toLowerCase() === '#e0b94a';

  const chromeGradId = `chrome-${uid}`;
  const sheenGradId = `sheen-${uid}`;

  const sharedDefs = (
    <defs>
      <linearGradient id={chromeGradId} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={isGoldHardware ? '#f5dc82' : '#f4f4f5'} />
        <stop offset="48%" stopColor={isGoldHardware ? '#cfa038' : '#b4b4bd'} />
        <stop offset="100%" stopColor={isGoldHardware ? '#8c691e' : '#71717a'} />
      </linearGradient>
      <linearGradient id={sheenGradId} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={bodyLum < 0.15 ? '0.16' : '0.2'} />
        <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
      </linearGradient>
    </defs>
  );

  // ================= TELECASTER =================
  if (visualType === 'tele') {
    const isDeluxe = hasHumbucker && (f.g_pu_single ?? 0) < 0.5;
    const isNeckWideHum = hasHumbucker && (f.g_pu_single ?? 0) < 0.85;
    const bodyPath =
      'M83 94 C68 92, 56 99, 55 113 C54 123, 59 129, 58 136 C56 144, 48 154, 49 169 C50 184, 67 190, 90 190 C113 190, 130 184, 131 168 C132 151, 121 140, 120 130 C119 122, 123 114, 118 106 C115 101, 108 103, 104 109 C101 113, 98 111, 97 96 Z';

    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        {sharedDefs}
        {/* 6-in-line tuning pegs */}
        {renderPegs6Inline([11, 14.5, 18, 21.5, 25, 28.5], 83.2, 78.6)}
        {/* Iconic slim Fender Telecaster maple headstock */}
        <path
          d="M84.8 34 L82.2 31.5 C81.2 24.5, 80.6 16.5, 82 10 C83 6.2, 88.2 5.4, 92.5 7.4 C95.6 8.9, 96.2 13, 93.4 16 C91.4 18.2, 92.5 23.5, 95 34 Z"
          fill="#e3c088"
          stroke="#9a7440"
          strokeWidth="0.9"
        />
        {renderPosts6Inline([11, 14.5, 18, 21.5, 25, 28.5], 85.4)}
        {/* String tree */}
        <circle cx="88.5" cy="18.5" r="0.9" fill="#d4d4d8" stroke="#52525b" strokeWidth="0.3" />
        {/* Fretboard */}
        {renderFretboard(fbColor, isMapleBoard, 'dot', 100)}
        {/* Slab single-cut Telecaster body */}
        <path d={bodyPath} fill={colorHex} stroke={bodyStroke} strokeWidth="2" />
        <path d={bodyPath} fill={`url(#${sheenGradId})`} pointerEvents="none" />
        {/* Pickguard */}
        {isDeluxe ? (
          <path
            d="M83 96 C69 95, 59 104, 59 119 C59 133, 64 146, 70 156 L112 156 C118 150, 120 138, 117 125 C115 117, 119 111, 116 106 C114 103, 108 104, 105 110 C102 115, 99 112, 97 98 Z"
            fill={accentHex}
            stroke={pickguardStroke}
            strokeWidth="0.8"
          />
        ) : (
          <path
            d="M83 96 C71 95, 62 103, 62 117 C62 130, 66 141, 72 146 L108 146 C109 136, 109 128, 110 122 C112 116, 117 114, 117 108 C115 104, 109 105, 105 110 C102 114, 99 112, 97 98 Z"
            fill={accentHex}
            stroke={pickguardStroke}
            strokeWidth="0.8"
          />
        )}
        {/* Thinline f-hole */}
        {isHollowBody && (
          <g>
            <path
              d="M65.5 119 C60.5 123, 66.5 136, 61.5 147 C59.5 151.5, 61 155, 64 154"
              fill="none"
              stroke="#140d09"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle cx="65.8" cy="119.2" r="2.2" fill="#140d09" />
            <circle cx="63.5" cy="154" r="2.2" fill="#140d09" />
            <line x1="61" y1="135" x2="66.2" y2="133.5" stroke="#140d09" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        )}
        {/* Pickups & Bridge */}
        {isDeluxe ? (
          <>
            {renderHumbucker(77, 106, {
              ringFill: accentHex,
              coverFill: `url(#${chromeGradId})`,
              wideRange: true,
              w: 26,
              h: 13.5,
            })}
            {renderHumbucker(77, 134, {
              ringFill: accentHex,
              coverFill: `url(#${chromeGradId})`,
              wideRange: true,
              w: 26,
              h: 13.5,
            })}
            {/* Hardtail Strat-style bridge */}
            <rect x="75" y="156" width="30" height="12" rx="2" fill={`url(#${chromeGradId})`} stroke="#3f3f46" strokeWidth="0.6" />
            {[78.5, 83.1, 87.7, 92.3, 96.9, 101.5].map((sx) => (
              <rect key={sx} x={sx - 1.4} y="158.5" width="2.8" height="6.8" rx="0.6" fill="#e4e4e7" stroke="#52525b" strokeWidth="0.35" />
            ))}
            {/* Upper-left toggle switch */}
            <circle cx="67" cy="109" r="3" fill="#e4e4e7" stroke="#27272a" strokeWidth="0.5" />
            <circle cx="67" cy="109" r="1.4" fill="#18181b" />
            {/* 4 Witch-hat knobs */}
            {renderKnob(110, 163.5, 3.2, '#18181b', '#e4e4e7')}
            {renderKnob(121.5, 158, 3.2, '#18181b', '#e4e4e7')}
            {renderKnob(109, 176, 3.2, '#18181b', '#e4e4e7')}
            {renderKnob(120.5, 170, 3.2, '#18181b', '#e4e4e7')}
            {renderStrings(161)}
          </>
        ) : (
          <>
            {/* Neck pickup (omitted for single-PU Esquire) */}
            {!isSinglePU &&
              (isNeckWideHum ? (
                renderHumbucker(77, 106.5, {
                  ringFill: '#18181b',
                  coverFill: `url(#${chromeGradId})`,
                  wideRange: true,
                  w: 26,
                  h: 13.5,
                })
              ) : (
                /* Iconic chrome-covered Tele lipstick neck single-coil */
                <g>
                  <rect
                    x="78.5"
                    y="108"
                    width="23"
                    height="7.6"
                    rx="3.8"
                    fill={`url(#${chromeGradId})`}
                    stroke="#27272a"
                    strokeWidth="0.65"
                  />
                  <line x1="81" y1="110.2" x2="99" y2="110.2" stroke="#ffffff" strokeWidth="0.9" opacity="0.55" strokeLinecap="round" />
                </g>
              ))}
            {/* Iconic Telecaster ashtray bridge plate */}
            <rect
              x="71.5"
              y="138"
              width="37"
              height="36"
              rx="3.2"
              fill={`url(#${chromeGradId})`}
              stroke="#3f3f46"
              strokeWidth="0.9"
            />
            <rect x="74" y="140.5" width="32" height="31" rx="2" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
            {/* Corner mounting screws */}
            <circle cx="75" cy="141.5" r="0.8" fill="#52525b" />
            <circle cx="105" cy="141.5" r="0.8" fill="#52525b" />
            <circle cx="75" cy="170.5" r="0.8" fill="#52525b" />
            <circle cx="105" cy="170.5" r="0.8" fill="#52525b" />
            {/* Slanted bridge single-coil inside ashtray */}
            {renderSingleCoil(90, 148.5, {
              w: 25,
              h: 7.4,
              fill: '#141417',
              stroke: '#3f3f46',
              angle: -8.5,
              poleFill: '#d4d4d8',
            })}
            {/* 3 Brass barrel saddles */}
            {[80.5, 90, 99.5].map((sx) => (
              <g key={sx}>
                <line x1={sx} y1="162" x2={sx} y2="171" stroke="#3f3f46" strokeWidth="0.8" />
                <rect
                  x={sx - 3.6}
                  y="159.5"
                  width="7.2"
                  height="3.8"
                  rx="1.6"
                  fill="#d4a84b"
                  stroke="#6b511b"
                  strokeWidth="0.45"
                />
              </g>
            ))}
            {/* Vertical chrome control plate */}
            <rect
              x="109.5"
              y="138"
              width="11.5"
              height="40"
              rx="5.75"
              fill={`url(#${chromeGradId})`}
              stroke="#3f3f46"
              strokeWidth="0.8"
            />
            <circle cx="115.25" cy="140.2" r="0.65" fill="#52525b" />
            <circle cx="115.25" cy="175.8" r="0.65" fill="#52525b" />
            {/* Slanted blade switch slot + black barrel tip */}
            <line x1="112.2" y1="145" x2="118.2" y2="148.5" stroke="#18181b" strokeWidth="1.3" strokeLinecap="round" />
            <rect x="113.7" y="144" width="3" height="4.8" rx="0.9" fill="#18181b" transform="rotate(-30 115.2 146.4)" />
            {/* 2 chrome dome knobs */}
            {renderKnob(115.25, 157.5, 3.4, '#b4b4bd', '#3f3f46')}
            {renderKnob(115.25, 169, 3.4, '#b4b4bd', '#3f3f46')}
            {renderStrings(161.5)}
          </>
        )}
      </svg>
    );
  }

  // ================= STRATOCASTER =================
  if (visualType === 'strat') {
    const bodyPath =
      'M74 84 C65 76, 56 84, 57 98 C58 112, 61 124, 56 136 C49 149, 47 166, 54 180 C61 191, 77 192, 91 191 C108 190, 127 186, 132 170 C136 154, 124 140, 121 129 C119 120, 124 111, 122 100 C120 91, 113 89, 108 97 C104 103, 100 107, 97 96 L83 96 C80 101, 77 92, 74 84 Z';
    const isP90Hum = hasP90 && hasHumbucker && !has3PU;

    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        {sharedDefs}
        {/* 6-in-line tuning pegs */}
        {renderPegs6Inline([11, 14.5, 18, 21.5, 25, 28.5], is70sLargeHead ? 82.8 : 83.2, is70sLargeHead ? 77.8 : 78.6)}
        {/* Fender Stratocaster headstock (CBS large when 70s spec) */}
        <path
          d={
            is70sLargeHead
              ? 'M84.8 34 L81.8 31 C80.2 23, 80.5 14, 82.2 8 C84 3.5, 92 2.5, 97.5 6.5 C102.5 10.5, 100 16.5, 95 19.5 C92.2 21.2, 93 26, 95 34 Z'
              : 'M84.8 34 L82.2 31.2 C81.2 24.5, 81 16, 82.4 10 C83.8 5.2, 90.2 4.5, 94.8 7.6 C99.2 10.5, 97.8 15.5, 94.2 18 C92 19.6, 92.8 24.5, 95 34 Z'
          }
          fill="#e3c088"
          stroke="#9a7440"
          strokeWidth="0.9"
        />
        {renderPosts6Inline([11, 14.5, 18, 21.5, 25, 28.5], is70sLargeHead ? 85 : 85.4)}
        <circle cx="88.8" cy="17.5" r="0.9" fill="#d4d4d8" stroke="#52525b" strokeWidth="0.3" />
        {/* Fretboard */}
        {renderFretboard(fbColor, isMapleBoard, 'dot', 100)}
        {/* Contoured double-cut Stratocaster body */}
        <path d={bodyPath} fill={colorHex} stroke={bodyStroke} strokeWidth="2" />
        <path d={bodyPath} fill={`url(#${sheenGradId})`} pointerEvents="none" />
        {/* Sculpted Strat pickguard */}
        <path
          d="M83 96 C75 94, 65 92, 63 102 C61 114, 67 125, 65 137 C63 145, 70 152, 78 152 L98 152 C102 162, 105 170, 114 170 C123 170, 127 161, 124 150 C121 139, 115 131, 115 120 C115 111, 118 103, 115 99 C112 96, 108 102, 104 107 C100 111, 98 106, 97 96 Z"
          fill={accentHex}
          stroke={pickguardStroke}
          strokeWidth="0.8"
        />
        {/* Pickups */}
        {isSinglePU ? (
          renderHumbucker(78, 138, { ringFill: 'transparent', openCoil: true, w: 24, h: 11 })
        ) : isP90Hum ? (
          <>
            {renderP90(90, 111, { w: 24, h: 9, fill: '#f3ede0' })}
            {renderHumbucker(78, 137, { ringFill: '#18181b', openCoil: true, w: 24, h: 11 })}
          </>
        ) : hasHumbucker ? (
          /* HSS configuration */
          <>
            {renderSingleCoil(90, 109.5, { w: 22, h: 6.4, fill: '#f4efe6', poleFill: '#a1a1aa' })}
            {renderSingleCoil(90, 125.5, { w: 22, h: 6.4, fill: '#f4efe6', poleFill: '#a1a1aa' })}
            {renderHumbucker(78, 137, { ringFill: '#18181b', openCoil: true, w: 24, h: 11.2 })}
          </>
        ) : (
          /* Classic SSS with slanted bridge single-coil */
          <>
            {renderSingleCoil(90, 109.5, { w: 22, h: 6.4, fill: '#f4efe6', poleFill: '#a1a1aa' })}
            {renderSingleCoil(90, 126, { w: 22, h: 6.4, fill: '#f4efe6', poleFill: '#a1a1aa' })}
            {renderSingleCoil(90, 143, { w: 23, h: 6.5, fill: '#f4efe6', poleFill: '#a1a1aa', angle: -11 })}
          </>
        )}
        {/* Synchronized tremolo bridge */}
        <rect
          x="74"
          y="155"
          width="32"
          height="13.5"
          rx="1.8"
          fill={`url(#${chromeGradId})`}
          stroke="#3f3f46"
          strokeWidth="0.7"
        />
        {[78, 82.8, 87.6, 92.4, 97.2, 102].map((sx) => (
          <rect key={sx} x={sx - 1.5} y="158" width="3" height="7" rx="0.5" fill="#e4e4e7" stroke="#52525b" strokeWidth="0.35" />
        ))}
        {/* Whammy bar */}
        <path
          d="M103.5 162 C108 164, 113 170, 111 177"
          fill="none"
          stroke="#d4d4d8"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line x1="111.3" y1="176" x2="109.5" y2="180" stroke="#f5f0e6" strokeWidth="2.4" strokeLinecap="round" />
        {/* 5-way switch slot */}
        <line x1="103" y1="146" x2="110" y2="152" stroke="#18181b" strokeWidth="1.3" strokeLinecap="round" />
        <rect x="104.2" y="146.5" width="3.2" height="3.2" rx="0.8" fill="#f5f0e6" stroke="#27272a" strokeWidth="0.4" />
        {/* 3 Strat knobs */}
        {renderKnob(111, 154, 2.9, '#f4efe6', '#3f3f46')}
        {renderKnob(114.5, 162, 2.9, '#f4efe6', '#3f3f46')}
        {renderKnob(109.5, 169, 2.9, '#f4efe6', '#3f3f46')}
        {/* Output jack boat */}
        <ellipse
          cx="119.5"
          cy="177.5"
          rx="4.6"
          ry="2.3"
          fill={`url(#${chromeGradId})`}
          stroke="#3f3f46"
          strokeWidth="0.55"
          transform="rotate(-38 119.5 177.5)"
        />
        <circle cx="119.5" cy="177.5" r="1" fill="#18181b" />
        {renderStrings(161.5)}
      </svg>
    );
  }

  // ================= LES PAUL =================
  if (visualType === 'lespaul') {
    const bodyPath =
      'M83 95 C67 93, 55 102, 55 117 C55 127, 61 134, 59 142 C56 150, 48 160, 50 172 C53 186, 70 192, 90 192 C110 192, 128 186, 130 170 C132 156, 122 146, 120 137 C118 128, 125 116, 120 105 C116 98, 108 102, 104 111 C101 116, 98 112, 97 96 Z';
    const isLightBody = bodyLum > 0.55;
    const ringFill = isLightBody ? '#231a15' : '#efe6d2';
    const knobFill = isLightBody ? '#231a15' : '#c9942f';

    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        {sharedDefs}
        {/* 3x3 tuning pegs */}
        {renderPegs3x3([13, 19.5, 26])}
        {/* Classic Gibson 3x3 open-book headstock */}
        <path
          d="M84.6 34 L82.8 31 L81.8 10 C84.2 8.2, 87 8.5, 90 10.6 C93 8.5, 95.8 8.2, 98.2 10 L97.2 31 L95.4 34 Z"
          fill="#161619"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="0.8"
        />
        {/* Subtle headstock inlay motif */}
        <line x1="87.5" y1="14" x2="92.5" y2="14" stroke="#e4e4e7" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
        {/* Fretboard with trapezoid inlays */}
        {renderFretboard(fbColor, isMapleBoard, 'trapezoid', 100)}
        {/* Carved single-cut Les Paul body */}
        <path d={bodyPath} fill={colorHex} stroke={bodyStroke} strokeWidth="2.2" />
        <path d={bodyPath} fill={`url(#${sheenGradId})`} pointerEvents="none" />
        {/* Cream/accent pickguard on lower-right */}
        <path
          d="M104 126 C113 125, 118 131, 118 142 C118 149, 112 152, 105 151 L104 134 Z"
          fill={isSinglePU ? '#1f1b18' : '#efe6d2'}
          stroke="#27272a"
          strokeWidth="0.55"
          opacity="0.92"
        />
        {/* Upper-left Rhythm/Treble toggle switch (omitted for LP Junior) */}
        {!isSinglePU && (
          <g>
            <circle cx="67" cy="110" r="4.2" fill="#efe6d2" stroke="#3f3f46" strokeWidth="0.5" />
            <circle cx="67" cy="110" r="2" fill="#a1a1aa" />
            <circle cx="67" cy="110" r="1.2" fill="#f5e6c8" />
          </g>
        )}
        {/* Pickups */}
        {isSinglePU ? (
          renderP90(90, 141, { w: 23, h: 9.2, fill: '#1f1b18', dogEar: true })
        ) : hasP90 ? (
          <>
            {renderP90(90, 110, { w: 24, h: 9.2, fill: '#efe6d2' })}
            {renderP90(90, 138, { w: 24, h: 9.2, fill: '#efe6d2' })}
          </>
        ) : (
          <>
            {renderHumbucker(78, 108, { ringFill, coverFill: `url(#${chromeGradId})`, gold: isGoldHardware, w: 24, h: 11.5 })}
            {renderHumbucker(78, 136, { ringFill, coverFill: `url(#${chromeGradId})`, gold: isGoldHardware, w: 24, h: 11.5 })}
          </>
        )}
        {/* Bridge & Tailpiece */}
        {isSinglePU ? (
          <rect x="75.5" y="155" width="29" height="6.2" rx="3.1" fill={`url(#${chromeGradId})`} stroke="#3f3f46" strokeWidth="0.65" />
        ) : (
          renderTuneOMatic(154, 166.5, `url(#${chromeGradId})`)
        )}
        {/* Knobs */}
        {isSinglePU ? (
          <>
            {renderKnob(109, 164, 3.6, '#18181b', '#d4d4d8')}
            {renderKnob(117, 174, 3.6, '#18181b', '#d4d4d8')}
          </>
        ) : (
          <>
            {renderKnob(108.5, 160, 3.3, knobFill, '#e4e4e7')}
            {renderKnob(120.5, 154.5, 3.3, knobFill, '#e4e4e7')}
            {renderKnob(107.5, 174, 3.3, knobFill, '#e4e4e7')}
            {renderKnob(119.5, 168.5, 3.3, knobFill, '#e4e4e7')}
          </>
        )}
        {renderStrings(158)}
      </svg>
    );
  }

  // ================= SG =================
  if (visualType === 'sg') {
    const bodyPath =
      'M73 84 L62 94 C57 104, 62 117, 63 125 C64 132, 54 146, 51 163 C49 178, 63 190, 90 190 C117 190, 131 178, 129 163 C126 146, 116 132, 117 125 C118 117, 123 104, 118 94 L107 84 C103 94, 99 102, 97 96 L83 96 C81 102, 77 94, 73 84 Z';

    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        {sharedDefs}
        {/* 3x3 tuning pegs */}
        {renderPegs3x3([13, 19.5, 26])}
        {/* 3x3 Gibson open-book headstock */}
        <path
          d="M84.6 34 L82.8 31 L81.8 10 C84.2 8.2, 87 8.5, 90 10.6 C93 8.5, 95.8 8.2, 98.2 10 L97.2 31 L95.4 34 Z"
          fill="#161619"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="0.8"
        />
        <line x1="87.5" y1="14" x2="92.5" y2="14" stroke="#e4e4e7" strokeWidth="1" strokeLinecap="round" opacity="0.6" />
        {/* Fretboard with trapezoid inlays */}
        {renderFretboard(fbColor, isMapleBoard, 'trapezoid', 100)}
        {/* Sharp symmetric double-cut "devil horns" SG body */}
        <path d={bodyPath} fill={colorHex} stroke={bodyStroke} strokeWidth="2.1" />
        <path d={bodyPath} fill={`url(#${sheenGradId})`} pointerEvents="none" />
        {/* Pickguard: classic batwing vs smaller '61 guard */}
        {is60sSmallGuard ? (
          <path
            d="M104 125 L117 128 C119 138, 117 148, 108 150 L104 146 Z"
            fill="#141417"
            stroke="rgba(255,255,255,0.2)"
            strokeWidth="0.7"
          />
        ) : (
          <path
            d="M73 99 C67 104, 65 113, 66 122 C67 132, 69 143, 74 148 L106 148 C111 143, 114 132, 114 122 C115 113, 112 104, 107 99 L103 107 L97 104 L83 104 L77 107 Z"
            fill="#141417"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="0.75"
          />
        )}
        {/* Pickups */}
        {hasP90 && !hasHumbucker ? (
          <>
            {renderP90(90, 110, { w: 24, h: 9, fill: '#18181b' })}
            {renderP90(90, 136, { w: 24, h: 9, fill: '#18181b' })}
          </>
        ) : (
          <>
            {renderHumbucker(78, 108, {
              ringFill: is60sSmallGuard ? '#18181b' : '#27272a',
              coverFill: `url(#${chromeGradId})`,
              gold: isGoldHardware,
              w: 24,
              h: 11.2,
            })}
            {renderHumbucker(78, 134, {
              ringFill: is60sSmallGuard ? '#18181b' : '#27272a',
              coverFill: `url(#${chromeGradId})`,
              gold: isGoldHardware,
              w: 24,
              h: 11.2,
            })}
          </>
        )}
        {/* Tune-o-matic + stopbar */}
        {renderTuneOMatic(152, 165, `url(#${chromeGradId})`)}
        {/* 4 knobs + toggle switch */}
        {renderKnob(108.5, 159, 3.2, '#18181b', '#d4d4d8')}
        {renderKnob(120.5, 154, 3.2, '#18181b', '#d4d4d8')}
        {renderKnob(107.5, 173, 3.2, '#18181b', '#d4d4d8')}
        {renderKnob(119.5, 168, 3.2, '#18181b', '#d4d4d8')}
        <circle cx="101" cy="180" r="2.2" fill="#d4d4d8" stroke="#27272a" strokeWidth="0.4" />
        <circle cx="101" cy="180" r="1.1" fill="#efe6d2" />
        {renderStrings(156)}
      </svg>
    );
  }

  // ================= SUPERSTRAT =================
  if (visualType === 'superstrat') {
    const bodyPath =
      'M72 80 L61 91 C56 102, 62 117, 61 128 C59 138, 49 150, 52 169 C55 186, 73 191, 90 191 C108 191, 126 186, 129 168 C132 150, 120 137, 119 126 C118 116, 125 103, 120 92 L110 85 C105 93, 100 102, 97 96 L83 96 C80 101, 76 89, 72 80 Z';
    const headFill = bodyLum < 0.16 ? '#17191f' : colorHex;

    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        {sharedDefs}
        {/* 6-in-line shred pegs */}
        {renderPegs6Inline([8, 12, 16, 20, 24, 28], 83.2, 78.6)}
        {/* Pointed 6-in-line shred headstock */}
        <path
          d="M84.6 34 L82.6 30 L82.2 6 L93 1.5 L92.6 15.5 L95.2 34 Z"
          fill={headFill}
          stroke={bodyStroke}
          strokeWidth="0.95"
        />
        {renderPosts6Inline([8, 12, 16, 20, 24, 28], 85.4)}
        {/* Fretboard (rosewood/ebony by default) */}
        {renderFretboard(mapleExplicit ? '#e3c088' : '#1f1d24', mapleExplicit, 'dot', 100)}
        {/* Sleek modern double-cut body */}
        <path d={bodyPath} fill={colorHex} stroke={bodyStroke} strokeWidth="2" />
        <path d={bodyPath} fill={`url(#${sheenGradId})`} pointerEvents="none" />
        {/* Pickups: HSH when has3PU else HH */}
        {has3PU ? (
          <>
            {renderHumbucker(78, 106, { ringFill: 'transparent', openCoil: true, w: 24, h: 11 })}
            {renderSingleCoil(90, 125.5, { w: 22, h: 6, fill: '#18181b', stroke: '#52525b', poleFill: '#d4d4d8' })}
            {renderHumbucker(78, 136.5, { ringFill: 'transparent', openCoil: true, w: 24, h: 11 })}
          </>
        ) : (
          <>
            {renderHumbucker(78, 108, { ringFill: '#18181b', openCoil: true, w: 24, h: 11.2 })}
            {renderHumbucker(78, 135, { ringFill: '#18181b', openCoil: true, w: 24, h: 11.2 })}
          </>
        )}
        {/* Locking/modern tremolo bridge */}
        <rect x="74" y="153.5" width="32" height="15" rx="1.5" fill="#18181b" stroke="#71717a" strokeWidth="0.8" />
        <rect x="76.5" y="155" width="27" height="4" rx="0.8" fill="#52525b" />
        {[78.5, 83.1, 87.7, 92.3, 96.9, 101.5].map((sx) => (
          <circle key={sx} cx={sx} cy="164.8" r="1" fill="#d4d4d8" />
        ))}
        {/* Sleek tremolo arm */}
        <path d="M104 161 L115 178" stroke="#d4d4d8" strokeWidth="1.5" strokeLinecap="round" />
        {/* 2 knobs + blade switch */}
        {renderKnob(113, 155, 3.2, '#18181b', '#d4d4d8')}
        {renderKnob(118, 168, 3.2, '#18181b', '#d4d4d8')}
        <line x1="108" y1="176" x2="113" y2="181" stroke="#09090b" strokeWidth="1.5" strokeLinecap="round" />
        {renderStrings(159)}
      </svg>
    );
  }

  // ================= HOLLOW / SEMI-HOLLOW (ES-335) =================
  if (visualType === 'hollow') {
    const bodyPath =
      'M72 90 C57 90, 47 104, 52 120 C56 130, 40 144, 42 164 C44 185, 65 192, 90 192 C115 192, 136 185, 138 164 C140 144, 124 130, 128 120 C133 104, 123 90, 108 90 C102 90, 100 100, 97 96 L83 96 C80 100, 78 90, 72 90 Z';
    const isHollowSingle = (f.g_pu_single ?? 0) >= 0.65 && !hasHumbucker;

    return (
      <svg viewBox="0 0 180 200" className={className} aria-label={name}>
        {sharedDefs}
        {/* 3x3 tuning pegs */}
        {renderPegs3x3([13, 19.5, 26])}
        {/* 3x3 dark open-book headstock */}
        <path
          d="M84.6 34 L82.8 31 L81.8 10 C84.2 8.2, 87 8.5, 90 10.6 C93 8.5, 95.8 8.2, 98.2 10 L97.2 31 L95.4 34 Z"
          fill="#1b1817"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="0.8"
        />
        {/* Fretboard */}
        {renderFretboard(fbColor, isMapleBoard, 'trapezoid', 100)}
        {/* Wide ES-335 double-cut hollow body */}
        <path d={bodyPath} fill={colorHex} stroke={bodyStroke} strokeWidth="2.4" />
        <path d={bodyPath} fill={`url(#${sheenGradId})`} pointerEvents="none" />
        {/* Dual elegant f-holes */}
        <g>
          <path
            d="M62.5 123 C56 128, 64 142, 57 156 C55 160, 57 164, 60.5 162.5"
            fill="none"
            stroke="#120c09"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="62.8" cy="123" r="2.2" fill="#120c09" />
          <circle cx="60" cy="162.5" r="2.2" fill="#120c09" />
          <line x1="56.8" y1="142" x2="63.2" y2="140.5" stroke="#120c09" strokeWidth="1.4" strokeLinecap="round" />

          <path
            d="M117.5 123 C124 128, 116 142, 123 156 C125 160, 123 164, 119.5 162.5"
            fill="none"
            stroke="#120c09"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="117.2" cy="123" r="2.2" fill="#120c09" />
          <circle cx="120" cy="162.5" r="2.2" fill="#120c09" />
          <line x1="116.8" y1="140.5" x2="123.2" y2="142" stroke="#120c09" strokeWidth="1.4" strokeLinecap="round" />
        </g>
        {/* Small floating pickguard */}
        <path
          d="M103 125 C109 124.5, 113 129, 112.5 141 C111 144, 106 144.5, 103 142 Z"
          fill="#18181b"
          stroke={accentHex}
          strokeWidth="0.65"
          opacity="0.92"
        />
        {/* Pickups */}
        {hasP90 && !hasHumbucker ? (
          <>
            {renderP90(90, 110, { w: 23, h: 9, fill: '#18181b', dogEar: true })}
            {renderP90(90, 138, { w: 23, h: 9, fill: '#18181b', dogEar: true })}
          </>
        ) : isHollowSingle ? (
          <>
            {renderSingleCoil(90, 112, { w: 23, h: 7.2, fill: `url(#${chromeGradId})`, stroke: '#3f3f46', poleFill: '#52525b' })}
            {renderSingleCoil(90, 138, { w: 23, h: 7.2, fill: `url(#${chromeGradId})`, stroke: '#3f3f46', poleFill: '#52525b' })}
          </>
        ) : (
          <>
            {renderHumbucker(78, 108, {
              ringFill: '#18181b',
              coverFill: `url(#${chromeGradId})`,
              gold: isGoldHardware,
              w: 24,
              h: 11.4,
            })}
            {renderHumbucker(78, 136, {
              ringFill: '#18181b',
              coverFill: `url(#${chromeGradId})`,
              gold: isGoldHardware,
              w: 24,
              h: 11.4,
            })}
          </>
        )}
        {/* Tune-o-matic + stopbar */}
        {renderTuneOMatic(154, 167, `url(#${chromeGradId})`)}
        {/* 4 knobs + toggle switch */}
        {renderKnob(110, 162, 3.2, '#18181b', isGoldHardware ? '#e0b954' : '#d4d4d8')}
        {renderKnob(123, 156, 3.2, '#18181b', isGoldHardware ? '#e0b954' : '#d4d4d8')}
        {renderKnob(109, 175, 3.2, '#18181b', isGoldHardware ? '#e0b954' : '#d4d4d8')}
        {renderKnob(122, 169, 3.2, '#18181b', isGoldHardware ? '#e0b954' : '#d4d4d8')}
        <circle cx="102" cy="181" r="2.2" fill="#e4e4e7" stroke="#27272a" strokeWidth="0.4" />
        <circle cx="102" cy="181" r="1" fill="#f5e6c8" />
        {renderStrings(158)}
      </svg>
    );
  }

  // ================= OFFSET (Jazzmaster / Jaguar / Mustang) =================
  const offsetBodyPath =
    'M73 84 C63 77, 54 87, 56 104 C58 119, 62 128, 57 139 C51 151, 46 168, 55 182 C64 194, 84 192, 99 187 C116 181, 134 172, 133 153 C132 137, 120 128, 122 115 C124 103, 120 93, 113 94 C108 95, 104 103, 97 96 L83 96 C79 101, 77 89, 73 84 Z';

  return (
    <svg viewBox="0 0 180 200" className={className} aria-label={name}>
      {sharedDefs}
      {/* 6-in-line tuning pegs */}
      {renderPegs6Inline([11, 14.5, 18, 21.5, 25, 28.5], 83.2, 78.6)}
      {/* Fender 6-in-line headstock */}
      <path
        d="M84.8 34 L82.2 31.2 C81.2 24.5, 81 16, 82.4 10 C83.8 5.2, 90.2 4.5, 94.8 7.6 C99.2 10.5, 97.8 15.5, 94.2 18 C92 19.6, 92.8 24.5, 95 34 Z"
        fill="#e3c088"
        stroke="#9a7440"
        strokeWidth="0.9"
      />
      {renderPosts6Inline([11, 14.5, 18, 21.5, 25, 28.5], 85.4)}
      <circle cx="88.8" cy="17.5" r="0.9" fill="#d4d4d8" stroke="#52525b" strokeWidth="0.3" />
      {/* Fretboard (default rosewood for offset icons unless explicitly maple) */}
      {renderFretboard(mapleExplicit ? '#e3c088' : '#3a261d', mapleExplicit, 'dot', 100)}
      {/* Asymmetric offset waist body */}
      <path d={offsetBodyPath} fill={colorHex} stroke={bodyStroke} strokeWidth="2.1" />
      <path d={offsetBodyPath} fill={`url(#${sheenGradId})`} pointerEvents="none" />
      {/* Large sweeping offset pickguard */}
      <path
        d="M83 96 C73 94, 63 91, 61 103 C60 116, 67 127, 65 141 C63 149, 73 156, 82 155 L108 155 C115 154, 121 146, 120 134 C119 124, 117 115, 116 105 C115 99, 108 102, 104 107 C100 111, 98 106, 97 96 Z"
        fill={accentHex}
        stroke={pickguardStroke}
        strokeWidth="0.85"
      />
      {/* Upper-left chrome rhythm circuit plate */}
      <path
        d="M64 98 L72 100 L70 119 L62 117 Z"
        fill={`url(#${chromeGradId})`}
        stroke="#3f3f46"
        strokeWidth="0.55"
      />
      <rect x="65.8" y="102" width="2.4" height="4.2" rx="0.6" fill="#18181b" />
      <circle cx="66.2" cy="110.5" r="1.2" fill="#18181b" />
      <circle cx="65.8" cy="114.5" r="1.2" fill="#18181b" />
      {/* Lower-left slide switch plate */}
      <rect
        x="67"
        y="134"
        width="6.5"
        height="13.5"
        rx="2"
        fill={`url(#${chromeGradId})`}
        stroke="#3f3f46"
        strokeWidth="0.5"
        transform="rotate(-12 70 141)"
      />
      <line x1="69.2" y1="136.5" x2="70.8" y2="144.5" stroke="#18181b" strokeWidth="1.2" strokeLinecap="round" />
      {/* Pickups */}
      {isSinglePU ? (
        renderHumbucker(78, 136, { ringFill: '#18181b', coverFill: `url(#${chromeGradId})`, w: 24, h: 11 })
      ) : hasP90 ? (
        /* Wide cream Jazzmaster pickups */
        <>
          {renderP90(90, 110, { w: 27, h: 10.5, fill: '#f4efe2' })}
          {renderP90(90, 138, { w: 27, h: 10.5, fill: '#f4efe2' })}
        </>
      ) : (
        /* Wide chrome-clawed Jaguar/offset single-coils */
        <>
          <rect x="76.5" y="106.5" width="27" height="8" rx="3.2" fill={`url(#${chromeGradId})`} stroke="#3f3f46" strokeWidth="0.6" />
          {renderSingleCoil(90, 110.5, { w: 22.5, h: 5.4, fill: '#f5f0e6', stroke: '#27272a', poleFill: '#71717a' })}
          <rect x="76.5" y="134.5" width="27" height="8" rx="3.2" fill={`url(#${chromeGradId})`} stroke="#3f3f46" strokeWidth="0.6" />
          {renderSingleCoil(90, 138.5, { w: 22.5, h: 5.4, fill: '#f5f0e6', stroke: '#27272a', poleFill: '#71717a' })}
        </>
      )}
      {/* Floating offset bridge */}
      <rect x="76.5" y="151.5" width="27" height="5" rx="1.6" fill={`url(#${chromeGradId})`} stroke="#3f3f46" strokeWidth="0.6" />
      {/* Offset vibrato tailpiece plate */}
      <rect x="74.5" y="164" width="31" height="17" rx="4" fill={`url(#${chromeGradId})`} stroke="#3f3f46" strokeWidth="0.7" />
      <circle cx="90" cy="172.5" r="2.1" fill="#52525b" />
      <path d="M98 175 C104 176, 111 171, 114 162" fill="none" stroke="#d4d4d8" strokeWidth="1.4" strokeLinecap="round" />
      {/* Angled lower-right chrome control plate */}
      <path
        d="M111 146 L121 143 C124 152, 124 161, 120 170 L110 168 Z"
        fill={`url(#${chromeGradId})`}
        stroke="#3f3f46"
        strokeWidth="0.6"
      />
      {renderKnob(116.5, 152.5, 3.1, '#18181b', '#d4d4d8')}
      {renderKnob(115, 162.5, 3.1, '#18181b', '#d4d4d8')}
      {renderStrings(166)}
    </svg>
  );
};
