// audio.js — tiny WebAudio synth: no assets, oscillators + noise only.
let ctx = null;
let master = null;
let musicTimer = null;
let step = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.12, freq = 1200) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start();
}

export const sfx = {
  swing() { noise(0.12, 0.10, 2400); },
  hit() { tone(180, 0.12, 'square', 0.14, 70); noise(0.08, 0.08, 700); },
  hurt() { tone(320, 0.2, 'sawtooth', 0.14, 110); },
  coin() { tone(988, 0.09, 'square', 0.08); tone(1319, 0.16, 'square', 0.08, null, 0.07); },
  pickup() { tone(660, 0.1, 'sine', 0.14); tone(880, 0.14, 'sine', 0.14, null, 0.08); },
  shard() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, null, i * 0.09)); },
  levelup() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, null, i * 0.1)); },
  quest() { tone(784, 0.18, 'triangle', 0.16); tone(1047, 0.3, 'triangle', 0.16, null, 0.14); },
  talk() { tone(520, 0.07, 'sine', 0.08, 620); },
  death() { tone(392, 0.5, 'triangle', 0.16, 98); },
  victory() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, null, i * 0.14)); },
  splash() { noise(0.2, 0.06, 500); },
};

// Gentle pentatonic wander-melody; biome shifts the root note.
const SCALE = [0, 2, 4, 7, 9, 12, 9, 7, 4, 2];
export function startMusic(getBiome) {
  if (!ctx || musicTimer) return;
  const roots = { forest: 262, plains: 294, desert: 330, snow: 349, coast: 262 };
  musicTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    const root = roots[getBiome()] || 262;
    const semis = SCALE[step % SCALE.length];
    step++;
    if (step % 2 === 0) tone(root * Math.pow(2, semis / 12), 0.55, 'triangle', 0.045);
    if (step % 8 === 0) tone(root / 2, 1.4, 'sine', 0.05);
  }, 420);
}
