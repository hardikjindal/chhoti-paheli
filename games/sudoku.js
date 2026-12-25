// Level: { g: 4 or 6, q: one digit per square, 0 for empty }. State: the level plus c, the squares now.
// A 4x4 board has 2x2 boxes. A 6x6 board has boxes 3 wide and 2 high.
import { animal } from '../art.js';

export const id = 'sudoku';
export const start = (level) => ({ ...level, c: [...level.q].map(Number) });

const seen = {};
// Every square that shares a row, column or box, as lists of groups.
export function groups(g) {
  if (seen[g]) return seen[g];
  const wide = g === 4 ? 2 : 3, out = [];
  for (let n = 0; n < g; n++) {
    const all = [...Array(g * g).keys()];
    out.push(all.filter((i) => Math.floor(i / g) === n), all.filter((i) => i % g === n),
      all.filter((i) => Math.floor(i / g / 2) * (g / wide) + Math.floor((i % g) / wide) === n));
  }
  return (seen[g] = out);
}
const near = {};
const peers = (g, i) => ((near[g] ??= [])[i] ??= [...new Set(groups(g).filter((x) => x.includes(i)).flat())].filter((n) => n !== i));

export const clashes = (s, i, a) => (a ? peers(s.g, i).filter((n) => s.c[n] === a) : []);
export const choices = (s, i) => Array.from({ length: s.g }, (_, k) => k + 1).filter((a) => !clashes(s, i, a).length);
export const solved = (s) => s.c.every((a, i) => a && !clashes(s, i, a).length);

// Puts animal a in square i, or clears it when a is 0.
export function place(s, i, a) {
  if (s.q[i] !== '0' || s.c[i] === a || clashes(s, i, a).length) return null;
  return { ...s, c: s.c.with(i, a) };
}

// Every full board that fits, up to max.
export function answers(s, max = 2) {
  let at = -1, few;
  for (let i = 0; i < s.c.length; i++) {
    if (s.c[i]) continue;
    const can = choices(s, i);
    if (at < 0 || can.length < few.length) [at, few] = [i, can];
  }
  if (at < 0) return [s.c];
  const out = [];
  for (const a of few) {
    out.push(...answers({ ...s, c: s.c.with(at, a) }, max - out.length));
    if (out.length >= max) break;
  }
  return out;
}

// Takes wrong animals off first, then fills the square with the fewest choices.
export function solve(s) {
  const [right] = answers(start(s), 1), moves = [];
  s.c.forEach((a, i) => { if (a && a !== right[i]) moves.push([i, 0]); });
  let now = { ...s, c: s.c.map((a, i) => (a === right[i] ? a : 0)) };
  while (now.c.includes(0)) {
    const [i] = now.c.map((a, n) => [n, a ? 99 : choices(now, n).length]).sort((a, b) => a[1] - b[1])[0];
    moves.push([i, right[i]]);
    now = place(now, i, right[i]);
  }
  return moves;
}
export const effort = (level) => level.q.split('0').length - 1;

export function view(board, level, { t, move, point, picked, say, sound, animate }) {
  const { g } = level;
  let state, chosen = -1;
  const wrap = document.createElement('div');
  wrap.className = 'table';
  wrap.innerHTML = '<div class="grid" role="group"></div><div class="tray" role="group"></div>';
  const [grid, tray] = wrap.children;
  grid.dataset.g = tray.dataset.g = g;
  grid.setAttribute('aria-label', t('gridLabel'));
  tray.setAttribute('aria-label', t('trayLabel'));
  board.append(wrap);

  const cells = state0().map((_, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'cell';
    el.classList.toggle('given', level.q[i] !== '0');
    const [, , box] = groups(g).filter((x) => x.includes(i));
    el.classList.toggle('tint', (Math.floor(i / g / 2) + Math.floor((i % g) / (g === 4 ? 2 : 3))) % 2 === 1 && Boolean(box));
    el.onclick = () => {
      if (solved(state)) return;
      if (level.q[i] !== '0') {
        sound('animal', state.c[i]);
        animate(el.firstElementChild, wiggle, 380);
        return;
      }
      choose(i);
      sound('tap');
      picked();
    };
    el.onkeydown = (e) => {
      const by = { ArrowRight: 1, ArrowDown: g, ArrowLeft: -1, ArrowUp: -g }[e.key];
      const to = i + by;
      if (by && cells[to] && (Math.abs(by) > 1 || Math.floor(to / g) === Math.floor(i / g))) {
        e.preventDefault();
        cells[to].focus();
      } else if (e.key >= '1' && e.key <= String(g) && level.q[i] === '0') {
        choose(i);
        put(Number(e.key));
      }
    };
    grid.append(el);
    return el;
  });
  function state0() { return [...level.q]; }

  const pets = Array.from({ length: g }, (_, k) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pet';
    el.innerHTML = animal(k + 1);
    el.setAttribute('aria-label', t('animals')[k]);
    el.onclick = () => put(k + 1);
    tray.append(el);
    return el;
  });
  const wiggle = [0, -10, 10, -6, 0].map((d) => ({ transform: `rotate(${d}deg)` }));

  function choose(i) {
    chosen = i;
    cells.forEach((el, n) => {
      el.classList.toggle('chosen', n === i);
      el.classList.toggle('line', i >= 0 && n !== i && peers(g, i).includes(n));
      if (level.q[n] === '0') el.setAttribute('aria-pressed', n === i);
    });
  }

  function put(a) {
    if (solved(state)) return;
    if (chosen < 0) {
      say(t('pickSquare'));
      sound('animal', a);
      return;
    }
    const i = chosen;
    // The same animal again takes it off.
    const s = place(state, i, state.c[i] === a ? 0 : a);
    if (!s) {
      say(t('animalClash', t('animals')[a - 1]));
      sound('oops');
      for (const n of clashes(state, i, a)) {
        animate(cells[n].firstElementChild, wiggle, 420);
        animate(cells[n], [{ backgroundColor: '#ff8f9c' }, { backgroundColor: '#ff8f9c', offset: 0.6 }, {}], 900);
      }
      return;
    }
    if (s.c[i]) sound('animal', a);
    else sound('putDown');
    const made = s.c[i] ? groups(g).filter((x) => x.includes(i) && x.every((n) => s.c[n])) : [];
    move(s);
    animate(cells[i].firstElementChild, [{ transform: 'scale(.2)' }, { transform: 'scale(1.25)', offset: 0.6 }, { transform: 'none' }], 300);
    if (made.length && !solved(s)) sound('line');
    for (const line of made) line.forEach((n, k) => animate(cells[n].firstElementChild, [{ transform: 'none' }, { transform: 'translateY(-14%) scale(1.12)' }, { transform: 'none' }], 320, 'none', 120 + k * 60));
  }

  return {
    draw(s) {
      const first = !state;
      state = s;
      cells.forEach((el, i) => {
        if (el.dataset.a !== String(s.c[i])) {
          el.dataset.a = s.c[i];
          el.innerHTML = s.c[i] ? animal(s.c[i]) : '';
        }
        el.setAttribute('aria-label', t('square', Math.floor(i / g) + 1, (i % g) + 1, s.c[i] ? t('animals')[s.c[i] - 1] : t('empty')));
      });
      // Move on to the next empty square by itself.
      if (first || solved(s)) choose(-1);
      else if (chosen >= 0 && s.c[chosen]) choose(-1);
    },
    hint() {
      const [[i, a]] = solve(state);
      if (chosen !== i) {
        point(cells[i]);
        say(t(a ? 'sudokuHint' : 'sudokuWrong', Math.floor(i / g) + 1, (i % g) + 1));
      } else {
        point(pets[(a || state.c[i]) - 1]);
        say(t(a ? 'petHint' : 'petOff', t('animals')[(a || state.c[i]) - 1]));
      }
      return true;
    },
  };
}
