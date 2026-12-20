import type { AnswerValue } from '../types';

/**
 * 外部音声ファイルゼロの Web Audio API サウンドエフェクトエンジン
 * エフェクターのフットスイッチ音やギターコードを軽量合成する
 */
let audioCtx: AudioContext | null = null;
let muted = false;

const SOUND_PREF_KEY = 'gear_inator_sound_muted_v1';

try {
  muted = localStorage.getItem(SOUND_PREF_KEY) === '1';
} catch {
  muted = false;
}

export function isSoundMuted(): boolean {
  return muted;
}

export function setSoundMuted(nextMuted: boolean): void {
  muted = nextMuted;
  try {
    localStorage.setItem(SOUND_PREF_KEY, nextMuted ? '1' : '0');
  } catch {
    // ignore
  }
}

function getContext(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) {
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

/**
 * 3PDTフットスイッチを踏み込んだ時の「カチッ」音
 */
export function playStompClick(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.045);

  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.055);
}

/**
 * 5択回答時の心地よい音色フィードバック
 */
export function playAnswerTone(answer: AnswerValue): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const freqMap: Record<AnswerValue, number> = {
    yes: 659.25, // E5
    probably_yes: 587.33, // D5
    unknown: 440.0, // A4
    probably_no: 392.0, // G4
    no: 329.63, // E4
  };

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freqMap[answer], now);

  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/**
 * 魔人が見抜いた瞬間のエレキギター Eadd9 アルペジオコード
 */
export function playEurekaChord(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [164.81, 246.94, 329.63, 415.3, 493.88, 739.99]; // E3 B3 E4 G#4 B4 F#5

  notes.forEach((freq, i) => {
    const start = now + i * 0.048;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, start);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, start);
    filter.frequency.exponentialRampToValueAtTime(480, start + 0.65);

    gain.gain.setValueAtTime(0.055, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.72);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.75);
  });
}

/**
 * 魔人が外した・敗北した時の下降トーン
 */
export function playDefeatTone(): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(145, now + 0.32);

  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.38);
}
