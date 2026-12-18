// Tiny WebAudio synth for card-table sound effects. No audio assets;
// every sound is a few oscillators / filtered noise. Created lazily on
// the first user gesture so browsers allow it.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}

function tone(freq, dur, { type = 'sine', vol = 0.25, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { vol = 0.2, freq = 1200, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  draw() { noise(0.12, { vol: 0.12, freq: 2400 }); },
  play() { noise(0.16, { vol: 0.2, freq: 900 }); tone(220, 0.18, { type: 'triangle', vol: 0.18, slide: 160 }); },
  summon() { tone(330, 0.22, { type: 'triangle', vol: 0.2, slide: 220 }); tone(660, 0.3, { vol: 0.12, delay: 0.07 }); },
  attack() { noise(0.2, { vol: 0.28, freq: 500 }); tone(140, 0.22, { type: 'sawtooth', vol: 0.14, slide: -70 }); },
  hurt() { tone(180, 0.18, { type: 'square', vol: 0.12, slide: -80 }); },
  death() { noise(0.35, { vol: 0.22, freq: 350 }); tone(320, 0.4, { type: 'triangle', vol: 0.14, slide: -220 }); },
  spell() { tone(880, 0.35, { vol: 0.14, slide: -420 }); noise(0.3, { vol: 0.1, freq: 3200 }); },
  heal() { tone(523, 0.3, { vol: 0.14 }); tone(784, 0.4, { vol: 0.12, delay: 0.1 }); },
  select() { tone(740, 0.07, { type: 'triangle', vol: 0.1 }); },
  error() { tone(160, 0.16, { type: 'square', vol: 0.1 }); },
  turn() { tone(440, 0.16, { type: 'triangle', vol: 0.14 }); tone(587, 0.22, { type: 'triangle', vol: 0.12, delay: 0.09 }); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.18, delay: i * 0.14 })); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, { type: 'triangle', vol: 0.16, delay: i * 0.17 })); },
};
