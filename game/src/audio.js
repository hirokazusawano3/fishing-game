// audio.js — small synthesized sounds: no assets, just an oscillator
// and a noise buffer shaped per occasion. The AudioContext is created
// lazily on the first user gesture (browsers insist), and every call
// is safe before that — it simply stays silent.

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function tone(freqFrom, freqTo, seconds, type = "sine", gain = 1, delay = 0) {
  if (!ctx || muted) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), start + seconds);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(amp).connect(master);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noise(seconds, gain = 0.7, delay = 0, sweepTo = 400) {
  if (!ctx || muted) return;
  const start = ctx.currentTime + delay;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1800, start);
  filter.frequency.exponentialRampToValueAtTime(sweepTo, start + seconds);
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  src.connect(filter).connect(amp).connect(master);
  src.start(start);
}

export const sfx = {
  cast() { noise(0.28, 0.4, 0, 500); },
  splash() { noise(0.22, 0.6); },
  bite() { tone(880, 660, 0.09, "square", 0.5); tone(1174, 880, 0.1, "square", 0.5, 0.1); },
  hooked() { tone(300, 720, 0.22, "sawtooth", 0.35); },
  snap() { tone(160, 60, 0.3, "sawtooth", 0.8); noise(0.15, 0.7); },
  escaped() { tone(520, 240, 0.3, "sine", 0.5); },
  land() { tone(523, 523, 0.1, "triangle", 0.6); tone(659, 659, 0.1, "triangle", 0.6, 0.09); tone(784, 784, 0.16, "triangle", 0.6, 0.18); },
  coin() { tone(1320, 1320, 0.07, "square", 0.35); tone(1760, 1760, 0.12, "square", 0.35, 0.06); },
  quest() { tone(784, 784, 0.1, "triangle", 0.5); tone(1046, 1046, 0.18, "triangle", 0.5, 0.1); },
  click() { tone(660, 660, 0.05, "sine", 0.3); },
};
