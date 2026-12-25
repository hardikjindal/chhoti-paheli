import test from 'node:test';
import assert from 'node:assert/strict';
import levels from '../levels.js';
import { sounds } from '../sound.js';
import { scenes } from '../art.js';
import { files, source, stamped } from '../tools/stamp.js';
import { readdirSync } from 'node:fs';
import * as bottles from '../games/bottles.js';
import * as driveout from '../games/driveout.js';
import * as freecar from '../games/freecar.js';
import * as maze from '../games/maze.js';
import * as sudoku from '../games/sudoku.js';

const step = {
  bottles: (s, [from, to]) => bottles.pour(s, from, to),
  driveout: (s, i) => driveout.go(s, i),
  freecar: (s, [i, to]) => freecar.slide(s, i, to),
  maze: (s, to) => maze.step(s, to),
  sudoku: (s, [i, a]) => sudoku.place(s, i, a),
};

const all = [bottles, driveout, freecar, maze, sudoku];
for (const game of all) {
  test(`${game.id}: 60 different levels, each solved by legal moves`, () => {
    const list = levels[game.id];
    assert.equal(list.length, 60);
    assert.equal(new Set(list.map((l) => JSON.stringify(l))).size, 60);
    list.forEach((level, n) => {
      let s = game.start(level);
      assert.ok(!game.solved(s), `level ${n + 1} starts solved`);
      for (const move of game.solve(s)) {
        s = step[game.id](s, move);
        assert.ok(s, `level ${n + 1}: illegal move ${move}`);
      }
      assert.ok(game.solved(s), `level ${n + 1} not solved`);
    });
  });

  test(`${game.id}: levels only get harder`, () => {
    const all = levels[game.id].map(game.effort);
    all.forEach((e, n) => n && assert.ok(e >= all[n - 1], `level ${n + 1} is easier than the one before`));
    assert.ok(all.at(-1) >= all[0] * 4);
  });
}

test('bottles: every level has a full bottle of each colour', () => {
  for (const { h, b } of levels.bottles) {
    const units = b.join('');
    for (const c of new Set(units)) assert.equal(units.split(c).length - 1, h);
  }
});

test('cars never overlap or leave the board', () => {
  const check = (g, squares) => {
    assert.equal(new Set(squares.map(String)).size, squares.length);
    assert.ok(squares.flat().every((n) => n >= 0 && n < g));
  };
  for (const { g, cars } of levels.driveout) check(g, cars.flatMap(driveout.squares));
  for (const { g, cars } of levels.freecar)
    check(g, cars.flatMap(([x, y, len, v]) => Array.from({ length: len }, (_, k) => (v ? [x, y + k] : [x + k, y]))));
});

test('illegal moves are refused', () => {
  const s = { h: 3, b: ['001', '110', ''] };
  assert.equal(bottles.pour(s, 0, 1), null); // full
  assert.equal(bottles.pour(s, 2, 0), null); // nothing to pour
  assert.equal(bottles.pour(s, 0, 0), null);
  assert.equal(bottles.pour({ h: 3, b: ['01', '0'] }, 0, 1), null); // wrong colour
  assert.deepEqual(bottles.pour({ h: 3, b: ['011', '1'] }, 0, 1).b, ['0', '111']);
  assert.deepEqual(bottles.pour({ h: 3, b: ['011', '01'] }, 0, 1).b, ['01', '011']); // only what fits

  const lot = driveout.start({ g: 4, cars: [[1, 0, 1, 0, 2], [3, 1, 0, 1, 2]] });
  assert.equal(driveout.ahead(lot, 0).hit, 1);
  assert.equal(driveout.go(lot, 0), null);
  assert.ok(driveout.solved(driveout.go(driveout.go(lot, 1), 0)));

  const road = freecar.start({ g: 4, cars: [[0, 1, 2, 0], [2, 0, 2, 1]] });
  assert.equal(freecar.slide(road, 0, 1), null);
  assert.equal(freecar.slide(road, 1, 3), null);
  assert.ok(freecar.solved(freecar.slide(freecar.slide(road, 1, 2), 0, 2)));
});

test('a stuck bottle board is reported as stuck', () => {
  assert.equal(bottles.solve({ h: 2, b: ['01', '10'] }), null);
});

test('every maze square can be reached, and there is one way to the carrot', () => {
  for (const level of levels.maze) {
    const n = level.g ** 2;
    for (let a = 0; a < n; a++) assert.ok(maze.route(level, 0, a), `square ${a}`);
    // Connected with n - 1 openings means there are no loops.
    assert.equal([...level.w].reduce((sum, d) => sum + (d & 1) + (d >> 1), 0), n - 1);
  }
});

test('the bunny cannot go through hedges, and walking back shortens the path', () => {
  const s = maze.start({ g: 2, w: '3000', goal: 3 }); // open: right and down from the first square only
  assert.equal(maze.step(s, 3), null);
  const right = maze.step(s, 1);
  assert.deepEqual(right.path, [0, 1]);
  assert.equal(maze.step(right, 3), null);
  assert.deepEqual(maze.step(right, 0).path, [0]);
});

test('every sudoku has exactly one answer', () => {
  for (const level of levels.sudoku) assert.equal(sudoku.answers(sudoku.start(level)).length, 1);
});

test('sudoku refuses clashes and given squares, and help repairs a wrong animal', () => {
  const s = sudoku.start(levels.sudoku.at(-1)), given = s.c.findIndex((a) => a);
  assert.equal(sudoku.place(s, given, 0), null);
  const [right] = sudoku.answers(s, 1);
  const i = s.c.findIndex((a, n) => !a && sudoku.choices(s, n).length > 1);
  const wrong = sudoku.choices(s, i).find((a) => a !== right[i]);
  const clash = [1, 2, 3, 4, 5, 6].find((a) => sudoku.clashes(s, i, a).length);
  assert.equal(sudoku.place(s, i, clash), null);
  let now = sudoku.place(s, i, wrong);
  assert.deepEqual(sudoku.solve(now)[0], [i, 0]);
  for (const [n, a] of sudoku.solve(now)) assert.ok((now = sudoku.place(now, n, a)));
  assert.ok(sudoku.solved(now));
});

test('every game has a picture and a winning tune', () => {
  for (const { id } of all) assert.ok(scenes[id] && sounds[`${id}Win`], id);
});

test('the offline copy is complete and up to date', () => {
  assert.equal(source(), stamped(), 'run "npm run stamp"');
  const root = new URL('../', import.meta.url);
  const app = readdirSync(root).filter((f) => /\.(js|css|html|svg|png|webmanifest)$/.test(f) && !['serve.js', 'sw.js', 'playwright.config.js'].includes(f));
  const inside = ['games', 'levels'].flatMap((d) => readdirSync(new URL(`${d}/`, root)).map((f) => `${d}/${f}`));
  assert.deepEqual(files().sort(), [...app, ...inside].sort());
});
