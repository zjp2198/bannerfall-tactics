// Synthesised WebAudio: no audio files, everything is oscillators and noise.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.1, freq = 1200, delay = 0) {
  const c = ac(); if (!c || muted) return;
  const t = c.currentTime + delay, len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t);
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => { noise(0.12, 0.05, 500); tone(220, 0.1, 'triangle', 0.04, 60); },
  sword: () => { noise(0.14, 0.14, 2600); tone(180, 0.12, 'square', 0.05, -90); },
  bow: () => { noise(0.1, 0.1, 1800); tone(900, 0.16, 'sine', 0.05, -500); },
  magic: () => { tone(320, 0.3, 'sawtooth', 0.05, 520); noise(0.3, 0.09, 900); },
  heal: () => { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, 0, 0.1); },
  miss: () => noise(0.12, 0.07, 3200),
  crit: () => { tone(140, 0.25, 'square', 0.12, -60); noise(0.2, 0.16, 1400); },
  death: () => tone(392, 0.4, 'triangle', 0.1, -220),
  levelup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.09, 0, i * 0.09)),
  phase: (enemy) => { tone(enemy ? 196 : 392, 0.22, 'triangle', 0.1); tone(enemy ? 147 : 523, 0.3, 'triangle', 0.1, 0, 0.14); },
  victory: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 0, i * 0.13)),
  defeat: () => [330, 262, 196, 131].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, 0, i * 0.16)),
};
