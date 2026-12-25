// Every sound is made in code, so there are no audio files to download or license.
// bus = { audio, out, hiss }: the audio context, where to send sound, and a second of noise.

// A note that slides from one pitch to another.
function tone(bus, at, length, from, to, loud, wave = 'sine', attack = 0.012) {
  const { audio, out } = bus, t = audio.currentTime + at, note = audio.createOscillator(), volume = audio.createGain();
  note.type = wave;
  note.frequency.setValueAtTime(from, t);
  note.frequency.exponentialRampToValueAtTime(to, t + length);
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(loud, t + attack);
  volume.gain.exponentialRampToValueAtTime(0.0005, t + length);
  note.connect(volume).connect(out);
  note.start(t);
  note.stop(t + length);
}
// Filtered noise: water, tyres, leaves.
function hiss(bus, at, length, from, to, loud, sharp = 1.2) {
  const { audio, out } = bus, t = audio.currentTime + at, noise = audio.createBufferSource(), filter = audio.createBiquadFilter(), volume = audio.createGain();
  noise.buffer = bus.hiss;
  noise.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = sharp;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + length);
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(loud, t + length * 0.25);
  volume.gain.linearRampToValueAtTime(0, t + length);
  noise.connect(filter).connect(volume).connect(out);
  noise.start(t);
  noise.stop(t + length);
}
// Instruments
const marimba = (bus, at, hz, loud = 0.3) => { tone(bus, at, 0.45, hz, hz, loud, 'sine', 0.004); tone(bus, at, 0.1, hz * 4, hz * 4, loud * 0.3, 'sine', 0.002); };
const bell = (bus, at, hz, loud = 0.16) => { tone(bus, at, 0.8, hz, hz, loud, 'sine', 0.003); tone(bus, at, 0.4, hz * 2.76, hz * 2.76, loud * 0.35, 'sine', 0.002); };
const horn = (bus, at, length, hz, loud = 0.07) => { tone(bus, at, length, hz, hz, loud, 'sawtooth', 0.02); tone(bus, at, length, hz * 1.26, hz * 1.26, loud, 'square', 0.02); };

// Notes that sound good in any order, rising with each step.
const scale = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
const up = (n) => scale[Math.min(Math.max(n, 0), scale.length - 1)];
// Climbs, then comes down again, for long walks.
const wander = (n) => { const k = n % (2 * scale.length - 6); return up(k < scale.length ? k : 2 * scale.length - 6 - k + 2); };
const tune = (bus, play, notes, gap, from = 0.15) => notes.forEach((hz, i) => hz && play(bus, from + i * gap, hz));

// Each takes the bus and how far along the player is, or which thing was touched.
export const sounds = {
  tap: (b) => marimba(b, 0, 660, 0.18),
  back: (b) => { tone(b, 0, 0.2, 620, 300, 0.16, 'triangle'); hiss(b, 0, 0.18, 1800, 500, 0.1); },
  help: (b) => [784, 988, 1319].forEach((hz, i) => bell(b, i * 0.08, hz, 0.11)),
  // Colour bottles: glass, then water that rises in pitch as the bottle fills, then a cork.
  clink: (b, n = 0) => { bell(b, 0, 1320 + (n % 4) * 160, 0.12); bell(b, 0.03, 1980 + (n % 4) * 160, 0.05); },
  putDown: (b) => { tone(b, 0, 0.12, 320, 190, 0.2, 'triangle'); bell(b, 0, 1100, 0.04); },
  pour: (b, n = 1) => {
    hiss(b, 0.24, 0.5, 700 + n * 120, 1300 + n * 260, 0.22, 2.5);
    for (let i = 0; i < 6; i++) tone(b, 0.28 + i * 0.07, 0.07, 300 + n * 70 + i * 45, 480 + n * 100 + i * 60, 0.13);
  },
  cork: (b) => { tone(b, 0.8, 0.07, 260, 900, 0.3, 'sine', 0.003); [784, 988, 1175].forEach((hz, i) => bell(b, 0.88 + i * 0.06, hz, 0.1)); },
  // Drive out: an engine pulling away, and one more note of the scale for every car that leaves.
  drive: (b, n = 0) => {
    tone(b, 0, 0.16, 90, 150, 0.09, 'sawtooth');
    tone(b, 0.12, 0.5, 130, 420, 0.08, 'sawtooth', 0.05);
    hiss(b, 0.1, 0.5, 400, 1600, 0.09);
    marimba(b, 0.05, up(n), 0.26);
  },
  bump: (b, n = 0) => { const hz = 370 + (n % 3) * 50; tone(b, 0.1, 0.16, 170, 70, 0.32, 'triangle', 0.004); horn(b, 0.24, 0.1, hz); horn(b, 0.38, 0.16, hz); },
  // Clear the way: longer cars sound lower. The rickshaw has a squeeze horn.
  slide: (b, len = 2) => { hiss(b, 0, 0.2, len === 3 ? 500 : 900, len === 3 ? 300 : 600, 0.2); tone(b, 0.13, 0.14, len === 3 ? 180 : 260, len === 3 ? 120 : 190, 0.26, 'triangle', 0.004); },
  rickshaw: (b) => {
    for (let i = 0; i < 8; i++) tone(b, i * 0.07, 0.06, 150 + i * 22, 120 + i * 22, 0.1, 'sawtooth');
    [0.1, 0.34].forEach((at) => { tone(b, at, 0.09, 480, 760, 0.12, 'square'); tone(b, at + 0.09, 0.09, 700, 420, 0.1, 'square'); });
  },
  // Bunny maze: every hop is a note of a little tune.
  hop: (b, n = 0) => marimba(b, 0, wander(n), 0.2),
  rustle: (b) => { hiss(b, 0, 0.1, 2600, 1800, 0.2, 0.8); hiss(b, 0.09, 0.13, 2100, 1400, 0.16, 0.8); },
  // Animal sudoku: each animal has its own voice.
  animal: (b, n = 1) => [
    () => { tone(b, 0, 0.16, 620, 920, 0.13, 'triangle', 0.04); tone(b, 0.15, 0.24, 920, 540, 0.13, 'triangle'); }, // cat
    () => { for (let i = 0; i < 5; i++) tone(b, i * 0.045, 0.04, 190, 260, 0.2, 'square', 0.004); }, // frog
    () => { marimba(b, 0, 330, 0.28); marimba(b, 0.12, 262, 0.28); }, // panda
    () => { for (let i = 0; i < 2; i++) { tone(b, i * 0.16, 0.13, 210, 150, 0.14, 'sawtooth'); hiss(b, i * 0.16, 0.12, 700, 400, 0.14); } }, // pig
    () => { tone(b, 0, 0.42, 330, 620, 0.09, 'sawtooth', 0.05); tone(b, 0, 0.42, 335, 640, 0.07, 'square', 0.05); }, // elephant
    () => { for (let i = 0; i < 3; i++) tone(b, i * 0.1, 0.08, 1900, 2700, 0.12, 'sine', 0.006); }, // chick
  ][n - 1]?.(),
  oops: (b) => { tone(b, 0, 0.16, 300, 240, 0.2, 'triangle'); tone(b, 0.15, 0.26, 230, 150, 0.22, 'triangle'); },
  line: (b) => [659, 784, 988, 1319].forEach((hz, i) => bell(b, 0.12 + i * 0.07, hz, 0.12)),
  // A winning tune for each game.
  bottlesWin: (b) => tune(b, bell, [523, 659, 784, 1047, 784, 1047, 1319], 0.11, 1),
  driveoutWin: (b) => { tune(b, marimba, [392, 392, 523, 659, 523, 659, 784], 0.12, 0.35); horn(b, 1.25, 0.1, 523); horn(b, 1.4, 0.25, 523); },
  freecarWin: (b) => tune(b, marimba, [440, 554, 659, 0, 659, 880, 0, 1109], 0.11, 0.6),
  mazeWin: (b) => { for (let i = 0; i < 4; i++) hiss(b, 0.05 + i * 0.12, 0.07, 1500, 900, 0.3); tune(b, marimba, [523, 587, 659, 784, 1047], 0.12, 0.6); },
  sudokuWin: (b) => { tune(b, marimba, [659, 523, 659, 784, 0, 880, 784, 1047], 0.11); [0.4, 0.62, 0.84].forEach((at) => bell(b, at + 0.3, 2093, 0.05)); },
};

export function connect(audio) {
  // A soft echo gives the notes some room, and a limiter keeps busy moments gentle.
  const out = audio.createGain(), echo = audio.createDelay(0.5), back = audio.createGain(), limit = audio.createDynamicsCompressor();
  echo.delayTime.value = 0.13;
  back.gain.value = 0.2;
  limit.threshold.value = -14;
  out.connect(limit);
  out.connect(echo).connect(back).connect(limit);
  back.connect(echo);
  limit.connect(audio.destination);
  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return { audio, out, hiss: noise };
}

let bus;
export function play(name, n) {
  try {
    // Browsers allow sound only after a tap, so this starts with the first move.
    bus ??= connect(new AudioContext());
    if (bus.audio.state !== 'running') bus.audio.resume().catch(() => {});
    sounds[name](bus, n);
  } catch {} // The games work without sound.
}
