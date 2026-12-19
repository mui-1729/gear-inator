import type { GearItem } from '../types';

export function formatGearDisplayName(gear: Pick<GearItem, 'brand' | 'name'>): string {
  const b = gear.brand.trim();
  const n = gear.name.trim();
  if (!b || n.toLowerCase().startsWith(b.toLowerCase())) {
    return n;
  }
  return `${b} ${n}`;
}

export function buildXShareUrl(params: {
  gear: GearItem | null;
  genieWon: boolean;
  questionCount: number;
  customName?: string;
}): string {
  const { gear, genieWon, questionCount, customName } = params;
  let text = '';

  if (genieWon && gear) {
    text = `🎸 ギアネイターに頭の中の機材を見抜かれた！\n\n` +
      `【${formatGearDisplayName(gear)}】をわずか ${questionCount} 問でズバリ的中！⚡\n` +
      `魔人の推論力がヤバすぎる…！\n\n` +
      `#ギアネイター #ギター #エフェクター #機材沼`;
  } else {
    const label = customName || gear?.name || '秘密の機材';
    text = `🏆 ギアネイターに完全勝利した！\n\n` +
      `魔人は【${label}】を ${questionCount} 問かけても当てられなかったぞ！🔥\n` +
      `新たな機材を魔人に叩き込んでおいた！\n\n` +
      `#ギアネイター #ギター #エフェクター #機材沼`;
  }

  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

/**
 * X投稿用リザルトカード（1200x630 PNG）をCanvasで生成してダウンロードする
 */
export function downloadResultCardPng(params: {
  gear: GearItem | null;
  genieWon: boolean;
  questionCount: number;
  confidence: number;
  customName?: string;
}): void {
  const { gear, genieWon, questionCount, confidence, customName } = params;
  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0c0c12');
  bg.addColorStop(0.5, '#171420');
  bg.addColorStop(1, '#0b0e13');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Accent radial glow
  const accent = gear?.colorHex || (genieWon ? '#f59e0b' : '#10b981');
  const glow = ctx.createRadialGradient(width * 0.78, height * 0.45, 30, width * 0.78, height * 0.45, 420);
  glow.addColorStop(0, `${accent}44`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle grid dots
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let x = 24; x < width; x += 32) {
    for (let y = 24; y < height; y += 32) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Outer pedal-chassis border
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
  ctx.lineWidth = 3;
  roundRect(ctx, 28, 28, width - 56, height - 56, 24);
  ctx.stroke();

  // Header badge
  ctx.fillStyle = genieWon ? 'rgba(245, 158, 11, 0.18)' : 'rgba(16, 185, 129, 0.18)';
  roundRect(ctx, 70, 68, 360, 46, 23);
  ctx.fill();
  ctx.strokeStyle = genieWon ? '#f59e0b' : '#10b981';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = genieWon ? '#fbbf24' : '#34d399';
  ctx.font = 'bold 20px "Noto Sans JP", sans-serif';
  ctx.fillText(
    genieWon ? '⚡ GENIE READ YOUR MIND!' : '🏆 PLAYER VICTORY!',
    94,
    98,
  );

  // Brand + Title
  ctx.fillStyle = '#a1a1aa';
  ctx.font = 'bold 26px "Noto Sans JP", sans-serif';
  ctx.fillText(gear ? `${gear.brand}  •  ${gear.subCategoryLabel}` : 'CUSTOM GEAR', 70, 175);

  const mainTitle = gear ? gear.name : customName || '未知の機材';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px "Noto Sans JP", sans-serif';
  const lines = wrapText(ctx, mainTitle, 740);
  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, 70, 248 + idx * 70);
  });

  // Stats pills
  const statsY = lines.length > 1 ? 378 : 325;
  drawStatBox(ctx, 70, statsY, 220, 96, 'QUESTIONS', `${questionCount} 問`, '#f59e0b');
  drawStatBox(
    ctx,
    314,
    statsY,
    250,
    96,
    genieWon ? 'MATCH RATE' : 'RESULT',
    genieWon ? `${Math.max(82, confidence)}%` : '魔人を撃破',
    genieWon ? '#10b981' : '#38bdf8',
  );
  if (gear) {
    drawStatBox(ctx, 588, statsY, 240, 96, 'ERA', gear.era, '#a78bfa');
  }

  // Color swatch + visual emblem on right
  ctx.save();
  ctx.translate(985, 295);
  ctx.fillStyle = '#18181f';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.globalAlpha = 0.22;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(gear?.category === 'guitar' ? '🎸' : '🎛️', 0, 4);
  ctx.restore();

  // Footer
  ctx.fillStyle = '#71717a';
  ctx.font = 'bold 22px "Noto Sans JP", sans-serif';
  ctx.fillText('GEAR-INATOR  |  ギター＆エフェクターの魔人', 70, 562);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 20px "Noto Sans JP", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('#ギアネイター #ギター #エフェクター', width - 70, 562);

  const link = document.createElement('a');
  const safeSlug = (gear?.id || 'result').replace(/[^a-z0-9_-]/gi, '_');
  link.download = `gear-inator-${safeSlug}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function drawStatBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  accent: string,
) {
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#a1a1aa';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(label, x + 22, y + 32);

  ctx.fillStyle = accent;
  ctx.font = '900 34px "Noto Sans JP", sans-serif';
  ctx.fillText(value, x + 22, y + 76);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = '';
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}
