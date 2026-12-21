import type { GearItem } from '../types';

export function formatGearDisplayName(gear: Pick<GearItem, 'brand' | 'name'>): string {
  const b = gear.brand.trim();
  const n = gear.name.trim();
  const maker = b.split(' (')[0].toLowerCase();
  if (!b || n.toLowerCase().includes(maker) || b.toLowerCase().startsWith(n.split(' ')[0].toLowerCase() + ' ')) {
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
  const shareOrigin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const urlLine = shareOrigin ? `${shareOrigin}\n` : '';
  let text = '';

  if (genieWon && gear) {
    text =
      `🎸 ギアネイター（AMP-9000）に脳内の機材を見抜かれた！\n\n` +
      `【${formatGearDisplayName(gear)}】をわずか ${questionCount} 問でズバリ特定！⚡\n` +
      `真空管AIの機材スキャンがヤバすぎる…！\n\n` +
      `${urlLine}` +
      `#ギアネイター #ギター #エフェクター #機材沼`;
  } else {
    const label = customName || gear?.name || '秘密の機材';
    text =
      `🏆 ギアネイター（AMP-9000）をオーバーロードさせた！\n\n` +
      `【${label}】を ${questionCount} 問かけても特定できなかったぞ！🔥\n` +
      `新たな機材データをアンプAIに叩き込んでおいた！\n\n` +
      `${urlLine}` +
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
  reasons?: string[];
  customName?: string;
}): void {
  const { gear, genieWon, questionCount, confidence, reasons = [], customName } = params;
  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#09090e');
  bg.addColorStop(0.55, '#161321');
  bg.addColorStop(1, '#090d12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Accent radial glow
  const accent = gear?.colorHex || (genieWon ? '#f59e0b' : '#10b981');
  const glow = ctx.createRadialGradient(
    width * 0.8,
    height * 0.44,
    30,
    width * 0.8,
    height * 0.44,
    430,
  );
  glow.addColorStop(0, `${accent}55`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle pedalboard dot grid
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 24; x < width; x += 28) {
    for (let y = 24; y < height; y += 28) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Outer pedal chassis frame + corner screws
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.38)';
  ctx.lineWidth = 3;
  roundRect(ctx, 26, 26, width - 52, height - 52, 24);
  ctx.stroke();

  const screws = [
    [52, 52],
    [width - 52, 52],
    [52, height - 52],
    [width - 52, height - 52],
  ];
  for (const [sx, sy] of screws) {
    ctx.fillStyle = '#27272a';
    ctx.beginPath();
    ctx.arc(sx, sy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#52525b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Status badge with glowing LED
  ctx.fillStyle = genieWon ? 'rgba(245, 158, 11, 0.16)' : 'rgba(16, 185, 129, 0.16)';
  roundRect(ctx, 74, 62, 390, 44, 22);
  ctx.fill();
  ctx.strokeStyle = genieWon ? '#f59e0b' : '#10b981';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = genieWon ? '#ef4444' : '#10b981';
  ctx.beginPath();
  ctx.arc(98, 84, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = genieWon ? '#fbbf24' : '#34d399';
  ctx.font = 'bold 19px "Noto Sans JP", sans-serif';
  ctx.fillText(genieWon ? 'AMP-9000 LOCKED YOUR TONE!' : 'OVERLOAD! PLAYER VICTORY!', 116, 91);

  // Brand + Subcategory
  ctx.fillStyle = '#a1a1aa';
  ctx.font = 'bold 24px "Noto Sans JP", sans-serif';
  ctx.fillText(
    gear ? `${gear.brand}  •  ${gear.subCategoryLabel}` : 'CUSTOM GEAR CHALLENGE',
    74,
    158,
  );

  // Main Gear Name
  const mainTitle = gear ? formatGearDisplayName(gear) : customName || '未知の機材';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px "Noto Sans JP", sans-serif';
  const lines = wrapText(ctx, mainTitle, 720);
  lines.slice(0, 2).forEach((line, idx) => {
    ctx.fillText(line, 74, 226 + idx * 66);
  });

  // Reasoning tags pill row
  const tagY = lines.length > 1 ? 320 : 264;
  if (reasons.length > 0) {
    let cursorX = 74;
    ctx.font = 'bold 17px "Noto Sans JP", sans-serif';
    for (const r of reasons.slice(0, 4)) {
      const label = `#${r}`;
      const tw = ctx.measureText(label).width + 26;
      if (cursorX + tw > 820) break;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(ctx, cursorX, tagY, tw, 34, 17);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#e4e4e7';
      ctx.fillText(label, cursorX + 13, tagY + 23);
      cursorX += tw + 10;
    }
  }

  // Stats boxes
  const statsY = reasons.length > 0 ? tagY + 54 : tagY + 12;
  drawStatBox(ctx, 74, statsY, 210, 94, 'QUESTIONS', `${questionCount} 問`, '#f59e0b');
  drawStatBox(
    ctx,
    304,
    statsY,
    240,
    94,
    genieWon ? 'MATCH RATE' : 'RESULT',
    genieWon ? `${Math.max(85, confidence)}%` : 'AIを撃破',
    genieWon ? '#10b981' : '#38bdf8',
  );
  if (gear) {
    drawStatBox(ctx, 564, statsY, 240, 94, 'ERA', gear.era.slice(0, 12), '#c084fc');
  }

  // Right visual pedal/guitar emblem card
  ctx.save();
  ctx.translate(990, 285);
  ctx.fillStyle = '#14141c';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  roundRect(ctx, -124, -155, 248, 310, 28);
  ctx.fill();
  ctx.stroke();

  // Inner accent glow circle
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.2;
  ctx.beginPath();
  ctx.arc(0, -18, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Pedal LED & knobs decoration
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(0, -125, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(gear?.category === 'guitar' ? '🎸' : '🎛️', 0, -16);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = 'bold 17px "Noto Sans JP", sans-serif';
  ctx.fillText(gear?.category === 'guitar' ? 'GUITAR ARCHIVE' : 'PEDAL ARCHIVE', 0, 96);

  ctx.fillStyle = accent;
  ctx.font = '900 15px sans-serif';
  ctx.fillText('VERIFIED BY GEAR-INATOR', 0, 124);
  ctx.restore();

  // Footer
  ctx.fillStyle = '#71717a';
  ctx.font = 'bold 21px "Noto Sans JP", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GEAR-INATOR  |  ギター＆エフェクター特定アンプAI（300機種収録）', 74, 566);

  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 20px "Noto Sans JP", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('#ギアネイター #ギター #エフェクター', width - 74, 566);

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
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#a1a1aa';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(label, x + 20, y + 30);

  ctx.fillStyle = accent;
  ctx.font = '900 32px "Noto Sans JP", sans-serif';
  ctx.fillText(value, x + 20, y + 74);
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
