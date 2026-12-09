// Synthesised wooden "thock" sounds, so no audio files are needed yet.
// Replace with real samples later by swapping the body of `play`.

export type SoundKind = 'move' | 'capture' | 'check' | 'end' | 'select' | 'error';

const KEY = 'chessteros.sound';
let enabled = (() => {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
})();
let ctx: AudioContext | null = null;

export const isSoundOn = () => enabled;

// Whether the player has pressed a sound button this page load (browsers need that click before audio).
let acknowledged = false;
export const isSoundAcknowledged = () => acknowledged;
export const acknowledgeSound = () => {
  acknowledged = true;
};
export function setSoundOn(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* ignore */
  }
}

function knock(ac: AudioContext, at: number, freq: number, dur: number, gain: number) {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq * 4;
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.55, at + dur);
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(filter).connect(g).connect(ac.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

export function play(kind: SoundKind) {
  if (!enabled) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime;
    switch (kind) {
      case 'move':
        knock(ctx, t, 220, 0.09, 0.5);
        break;
      case 'capture':
        knock(ctx, t, 180, 0.08, 0.55);
        knock(ctx, t + 0.05, 260, 0.1, 0.45);
        break;
      case 'check':
        knock(ctx, t, 330, 0.12, 0.45);
        knock(ctx, t + 0.09, 440, 0.15, 0.35);
        break;
      case 'end':
        [262, 330, 392, 523].forEach((f, i) => knock(ctx!, t + i * 0.11, f, 0.25, 0.35));
        break;
      case 'select':
        knock(ctx, t, 520, 0.04, 0.15);
        break;
      case 'error':
        knock(ctx, t, 120, 0.15, 0.4);
        break;
    }
  } catch {
    /* audio not available */
  }
}
