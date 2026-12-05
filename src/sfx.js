// Tiny synthesized sound effects and music (no audio files needed).
let ctx = null;
let master = null;
let sfxBus = null;
let musicBus = null;
let muted = localStorage.getItem("muted") === "1";

function ac() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 1;
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.55;
    musicBus.connect(master);
  }
  return ctx;
}

// Browsers only allow audio after a key press or click: unlock on every gesture until it works.
const unlock = () => {
  const a = ac();
  if (a.state !== "running") a.resume();
};
window.addEventListener("keydown", unlock);
window.addEventListener("pointerdown", unlock);
window.addEventListener("touchstart", unlock);

export function toggleMute() {
  muted = !muted;
  localStorage.setItem("muted", muted ? "1" : "0");
  ac();
  master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02);
  return muted;
}
export const isMuted = () => muted;

function tone({ type = "square", from = 440, to = from, dur = 0.1, vol = 0.15, delay = 0, at = null, bus = null }) {
  const a = ac();
  const t = at ?? a.currentTime + delay;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(bus || sfxBus);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.12, delay = 0, freq = 1200, at = null, bus = null }) {
  const a = ac();
  const t = at ?? a.currentTime + delay;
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
  src.connect(filter).connect(gain).connect(bus || sfxBus);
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

// ---------------------------------------------------------------
// Music: a small original chiptune loop, scheduled ahead of time.
// Notes are MIDI numbers, one per eighth note. 0 = rest, -1 = hold the previous note.
// ---------------------------------------------------------------
const LEAD = [
  76, 79, 84, 79, 76, 79, 81, 79, // C
  76, 81, 84, 81, 76, 81, 83, 81, // Am
  77, 81, 84, 81, 77, 81, 86, 84, // F
  74, 79, 83, 79, 86, 83, 79, 83, // G
  79, -1, 76, 79, 84, -1, 83, 81, // C
  81, -1, 76, 81, 84, -1, 88, 86, // Am
  84, -1, 81, 77, 81, -1, 84, 86, // F
  83, -1, 79, 83, 86, -1, -1, 0, //  G
];
const ROOTS = [48, 45, 41, 43, 48, 45, 41, 43];
const SONGS = {
  main: { bpm: 124, lead: "square", leadVol: 0.05, drums: true },
  soft: { bpm: 84, lead: "triangle", leadVol: 0.09, drums: false },
};
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

let current = null;
let timer = null;
let step = 0;
let nextTime = 0;

function scheduleStep(song, i, t) {
  const eighth = 60 / song.bpm / 2;
  const note = LEAD[i % LEAD.length];
  if (note > 0) {
    let len = 1;
    while (LEAD[(i + len) % LEAD.length] === -1) len++;
    tone({ type: song.lead, from: hz(note), dur: eighth * len * 0.9, vol: song.leadVol, at: t, bus: musicBus });
  }
  const bar = Math.floor(i / 8) % ROOTS.length;
  if (i % 2 === 0) {
    const root = ROOTS[bar] + (i % 4 === 2 ? 12 : 0);
    tone({ type: "triangle", from: hz(root), dur: eighth * 1.8, vol: 0.12, at: t, bus: musicBus });
  }
  if (song.drums) {
    if (i % 4 === 0) tone({ type: "sine", from: 140, to: 45, dur: 0.12, vol: 0.18, at: t, bus: musicBus });
    if (i % 2 === 1) noise({ dur: 0.04, vol: 0.05, freq: 7000, at: t, bus: musicBus });
    if (i % 8 === 4) noise({ dur: 0.1, vol: 0.07, freq: 1800, at: t, bus: musicBus });
  }
}

export function playMusic(name) {
  if (current === name) return;
  stopMusic();
  current = name;
  const song = SONGS[name];
  step = 0;
  nextTime = 0;
  timer = setInterval(() => {
    const a = ac();
    if (a.state !== "running") return; // wait for the first key press
    if (nextTime < a.currentTime) nextTime = a.currentTime + 0.05;
    const eighth = 60 / song.bpm / 2;
    while (nextTime < a.currentTime + 0.2) {
      scheduleStep(song, step++, nextTime);
      nextTime += eighth;
    }
  }, 50);
}

export function stopMusic() {
  clearInterval(timer);
  timer = null;
  current = null;
}
