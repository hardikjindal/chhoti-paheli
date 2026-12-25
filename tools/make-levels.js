// Makes the files in levels/. Run: npm run levels (or add a game name to make just one)
// Random boards from a fixed seed, checked by the solvers, repeats removed, easiest first.
import { writeFileSync } from 'node:fs';
import * as bottles from '../games/bottles.js';
import * as driveout from '../games/driveout.js';
import * as freecar from '../games/freecar.js';
import * as maze from '../games/maze.js';
import * as sudoku from '../games/sudoku.js';

let seed;
function random() { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}
const pick = (n) => Math.floor(random() * n);
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = pick(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Each tier: how many levels, the effort of its first and last one, how many boards to try, and a maker.
function build({ effort }, key, tiers) {
  const list = [];
  for (const [count, from, to, tries, make] of tiers) {
    const pool = new Map();
    for (let n = 0; n < tries; n++) {
      const level = make(), e = level && effort(level);
      if (e >= from && e <= to && !pool.has(key(level))) pool.set(key(level), { level, e });
    }
    const left = [...pool.values()];
    if (left.length < count) throw new Error(`Only ${left.length} of ${count} levels found for effort ${from} to ${to}`);
    const tier = Array.from({ length: count }, (_, i) => {
      const want = from + ((to - from) * i) / (count - 1);
      let best = 0;
      left.forEach((x, n) => { if (Math.abs(x.e - want) < Math.abs(left[best].e - want)) best = n; });
      return left.splice(best, 1)[0];
    });
    list.push(...tier.sort((a, b) => a.e - b.e).map((x) => x.level));
  }
  return list;
}

function makeBottles(colours, empty) {
  const h = 4, units = shuffle(Array.from({ length: colours * h }, (_, i) => Math.floor(i / h)));
  const b = Array.from({ length: colours }, (_, i) => units.slice(i * h, i * h + h).join(''));
  if (b.some((x) => x === x[0].repeat(h))) return null;
  // Use a different set of colours each time.
  const paint = shuffle([0, 1, 2, 3, 4, 5]);
  return { h, b: [...b.map((x) => x.replace(/\d/g, (c) => paint[c])), ...Array(empty).fill('')] };
}
// Two boards are the same if only the colours or the bottle order differ.
function sameBottles({ b }) {
  const names = {};
  let n = 0;
  return [...b].sort().join('|').replace(/\d/g, (c) => (names[c] ??= n++));
}

function makeDriveout(g, count) {
  const cars = [], taken = new Set();
  // Built backwards: each new car has a clear road past the cars already there.
  for (let n = 0; n < 500 && cars.length < count; n++) {
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][pick(4)];
    const spec = [pick(g), pick(g), dx, dy, g > 4 && random() < 0.25 ? 3 : 2], own = driveout.squares(spec);
    if (own.some(([x, y]) => x < 0 || y < 0 || x >= g || y >= g || taken.has(`${x},${y}`))) continue;
    if (driveout.ahead(driveout.start({ g, cars: [...cars, spec] }), cars.length).hit >= 0) continue;
    own.forEach((q) => taken.add(q.join()));
    cars.push(spec);
  }
  return cars.length === count ? { g, cars: shuffle(cars) } : null;
}

function makeFreecar(g, count) {
  const row = Math.floor((g - 1) / 2), cars = [], taken = new Set();
  const add = (x, y, len, v) => {
    const cells = Array.from({ length: len }, (_, k) => (v ? [x, y + k] : [x + k, y]));
    if (cells.some(([a, b]) => a >= g || b >= g || taken.has(b * g + a))) return;
    cells.forEach(([a, b]) => taken.add(b * g + a));
    cars.push([x, y, len, v]);
  };
  add(0, row, 2, 0);
  for (let n = 0; n < 200 && cars.length < count; n++) {
    const v = random() < 0.6 ? 1 : 0, y = pick(g);
    if (v || y !== row) add(pick(g), y, g > 4 && random() < 0.3 ? 3 : 2, v);
  }
  return cars.length === count ? { g, cars } : null;
}

function makeMaze(g) {
  const w = Array(g * g).fill(0), seen = new Set([0]), stack = [0];
  while (stack.length) {
    const a = stack.at(-1);
    const ways = [a % g < g - 1 && a + 1, a % g && a - 1, a + g < g * g && a + g, a >= g && a - g].filter((b) => b !== false && b !== 0 && !seen.has(b));
    if (!ways.length) { stack.pop(); continue; }
    const b = ways[pick(ways.length)];
    w[Math.min(a, b)] |= Math.abs(a - b) === 1 ? 1 : 2;
    seen.add(b);
    stack.push(b);
  }
  // The carrot goes to the far side: the bottom row or the right column.
  const k = pick(Math.ceil(g / 2));
  return { g, w: w.join(''), goal: random() < 0.5 ? g * g - 1 - k : g * (g - k) - 1 };
}

function makeSudoku(g, blanks) {
  const empty = { g, q: '0'.repeat(g * g), c: Array(g * g).fill(0) };
  let s = empty;
  for (const i of shuffle([...Array(g * g).keys()])) { // a random full board
    for (const a of shuffle(sudoku.choices(s, i))) {
      const t = { ...s, c: s.c.with(i, a) };
      if (sudoku.answers(t, 1).length) { s = t; break; }
    }
  }
  for (const i of shuffle([...Array(g * g).keys()])) {
    if (s.c.filter((a) => !a).length === blanks) break;
    const t = { ...s, c: s.c.with(i, 0) };
    if (sudoku.answers(t).length === 1) s = t;
  }
  return { g, q: s.c.join('') };
}

const text = JSON.stringify;
const makers = {
  bottles: () => build(bottles, sameBottles, [
    [4, 4, 5, 400, () => makeBottles(2, 1)],
    [10, 6, 10, 800, () => makeBottles(3, 2)],
    [14, 10, 13, 800, () => makeBottles(4, 2)],
    [16, 13, 17, 700, () => makeBottles(5, 2)],
    [16, 17, 22, 500, () => makeBottles(6, 2)],
  ]),
  driveout: () => build(driveout, (l) => l.cars.map(String).sort().join('|'), [
    [8, 7, 13, 1500, () => makeDriveout(4, 3 + pick(3))],
    [14, 13, 19, 2500, () => makeDriveout(5, 6 + pick(3))],
    [18, 20, 28, 3500, () => makeDriveout(6, 9 + pick(4))],
    [20, 28, 42, 6000, () => makeDriveout(7, 12 + pick(6))],
  ]),
  freecar: () => build(freecar, (l) => text([l.cars[0], ...l.cars.slice(1).map(String).sort()]), [
    [8, 2, 3, 600, () => makeFreecar(4, 4)],
    [12, 3, 5, 900, () => makeFreecar(5, 6)],
    [18, 5, 9, 1300, () => makeFreecar(6, 9 + pick(2))],
    [22, 9, 16, 4000, () => makeFreecar(6, 10 + pick(3))],
  ]),
  maze: () => build(maze, text, [
    [6, 9, 15, 600, () => makeMaze(5)],
    [8, 15, 23, 800, () => makeMaze(6)],
    [8, 23, 31, 1200, () => makeMaze(7)],
    [9, 31, 41, 1500, () => makeMaze(8)],
    [9, 41, 53, 1500, () => makeMaze(9)],
    [10, 53, 70, 1500, () => makeMaze(10)],
    [10, 70, 95, 2000, () => makeMaze(12)],
  ]),
  sudoku: () => build(sudoku, text, [
    [6, 4, 6, 100, () => makeSudoku(4, 4 + pick(3))],
    [12, 7, 11, 300, () => makeSudoku(4, 7 + pick(5))],
    [20, 12, 17, 200, () => makeSudoku(6, 12 + pick(6))],
    [22, 18, 24, 300, () => makeSudoku(6, 18 + pick(7))],
  ]),
};

for (const name of process.argv[2] ? [process.argv[2]] : Object.keys(makers)) {
  seed = 20261225;
  const list = makers[name]();
  writeFileSync(new URL(`../levels/${name}.js`, import.meta.url),
    `// Made by tools/make-levels.js. Do not edit by hand.\nexport default [\n${list.map((l) => `  ${text(l)},`).join('\n')}\n];\n`);
}
