// Tiny synthesized sound effects (no audio files needed). Replace with real sounds later if you like.
let ctx = null;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// Browsers only allow audio after a key press or click.
window.addEventListener("keydown", () => ac(), { once: true });
window.addEventListener("pointerdown", () => ac(), { once: true });

function tone({ type = "square", from = 440, to = from, dur = 0.1, vol = 0.15, delay = 0 }) {
  const a = ac();
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.12, delay = 0, freq = 1200 }) {
  const a = ac();
  const t = a.currentTime + delay;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const gain = a.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(t);
}

export const sfx = {
  jump: () => tone({ from: 300, to: 600, dur: 0.12, vol: 0.08 }),
  heart: () => {
    tone({ type: "triangle", from: 880, dur: 0.07, vol: 0.12 });
    tone({ type: "triangle", from: 1320, dur: 0.1, vol: 0.12, delay: 0.06 });
  },
  candle: () => {
    [660, 830, 990, 1320].forEach((f, i) => tone({ type: "triangle", from: f, dur: 0.09, vol: 0.12, delay: i * 0.06 }));
  },
  boop: () => {
    tone({ type: "sine", from: 520, to: 180, dur: 0.18, vol: 0.3 });
    tone({ type: "sine", from: 900, to: 400, dur: 0.08, vol: 0.12, delay: 0.02 });
  },
  bumpLand: () => {
    tone({ type: "sine", from: 200, to: 60, dur: 0.2, vol: 0.35 });
    noise({ dur: 0.15, vol: 0.1, freq: 400 });
  },
  boxBreak: () => noise({ dur: 0.25, vol: 0.18, freq: 900 }),
  spring: () => tone({ type: "sine", from: 200, to: 900, dur: 0.25, vol: 0.15 }),
  hurt: () => tone({ type: "square", from: 300, to: 90, dur: 0.3, vol: 0.1 }),
  checkpoint: () => {
    tone({ type: "triangle", from: 523, dur: 0.1, vol: 0.12 });
    tone({ type: "triangle", from: 784, dur: 0.15, vol: 0.12, delay: 0.1 });
  },
  door: () => [523, 659, 784, 1047].forEach((f, i) => tone({ type: "triangle", from: f, dur: 0.15, vol: 0.12, delay: i * 0.09 })),
  talk: () => tone({ type: "square", from: 700 + Math.random() * 200, dur: 0.03, vol: 0.03 }),
  blow: () => noise({ dur: 0.6, vol: 0.15, freq: 2500 }),
  mwah: () => {
    tone({ type: "sine", from: 600, to: 1200, dur: 0.12, vol: 0.2 });
    tone({ type: "sine", from: 1400, to: 900, dur: 0.1, vol: 0.15, delay: 0.12 });
  },
  fanfare: () =>
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
      tone({ type: "triangle", from: f, dur: 0.22, vol: 0.12, delay: i * 0.15 }),
    ),
};
