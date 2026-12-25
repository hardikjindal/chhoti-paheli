// State: { h: units per bottle, b: one string per bottle, bottom to top, one digit per unit }
import { solve as search } from './solve.js';
import { symbol } from '../art.js';

export const id = 'bottles';
export const start = (level) => level;

export function pour(s, from, to) {
  const a = s.b[from], b = s.b[to];
  if (from === to || !a || b.length === s.h || (b && b.at(-1) !== a.at(-1))) return null;
  let run = 1;
  while (run < a.length && a[a.length - 1 - run] === a.at(-1)) run++;
  const n = Math.min(run, s.h - b.length);
  const bottles = s.b.slice();
  bottles[from] = a.slice(0, a.length - n);
  bottles[to] = b + a.at(-1).repeat(n);
  return { h: s.h, b: bottles };
}

const full = (s, b) => b.length === s.h && b === b[0].repeat(s.h);
export const solved = (s) => s.b.every((b) => !b || full(s, b));

function next(s) {
  const out = [];
  s.b.forEach((a, i) => s.b.forEach((b, j) => {
    // Moving a one-colour bottle into an empty one changes nothing.
    if (!b && a && a === a[0].repeat(a.length)) return;
    const n = pour(s, i, j);
    if (n) out.push([[i, j], n]);
  }));
  return out;
}

// Each pour can remove at most one colour change, or join at most one pair of bottles.
function least(s) {
  let n = 0;
  const bottoms = new Set();
  for (const b of s.b) {
    for (let i = 1; i < b.length; i++) if (b[i] !== b[i - 1]) n++;
    if (b && bottoms.has(b[0])) n++;
    if (b) bottoms.add(b[0]);
  }
  return n;
}

export const solve = (s) => search(s, next, solved, (x) => [...x.b].sort().join(), { least });
export const effort = (level) => solve(level)?.length ?? null;

export function view(board, level, { t, move, point, picked, say, sound, animate }) {
  let state, chosen = -1, last = null, tidy = () => {};
  const row = document.createElement('div');
  row.className = 'rack';
  row.dataset.many = level.b.length > 4;
  board.append(row);

  const buttons = level.b.map((_, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'bottle';
    el.innerHTML = '<span class="neck"></span><span class="glass"></span><span class="shine"></span>';
    for (let u = 0; u < level.h; u++) el.children[1].append(document.createElement('i'));
    el.onclick = () => tap(i);
    row.append(el);
    return el;
  });
  const units = (i) => [...buttons[i].children[1].children];

  function choose(i) {
    chosen = i;
    buttons.forEach((el, n) => el.setAttribute('aria-pressed', n === i));
  }

  function tap(i) {
    if (solved(state)) return;
    if (chosen === i) {
      choose(-1);
      sound('putDown');
    } else if (chosen >= 0) {
      const to = pour(state, chosen, i);
      if (to) {
        last = { from: chosen, to: i };
        sound('pour', to.b[i].length);
        if (full(to, to.b[i])) sound('cork');
        move(to);
        return;
      }
      if (state.b[i]) choose(i);
      sound(state.b[i] ? 'clink' : 'putDown', i);
      animate(buttons[i], [0, -4, 4, -2, 0].map((x) => ({ translate: `${x}px 0` })), 260);
    } else if (state.b[i]) {
      choose(i);
      sound('clink', i);
    }
    picked();
  }

  function paint(i, b) {
    units(i).forEach((unit, u) => {
      const c = b[u] ?? '';
      if (unit.dataset.c === c) return;
      unit.dataset.c = c;
      unit.innerHTML = c && symbol(c);
    });
  }

  // The state has already changed. This only shows the liquid moving, and any new move ends it early.
  function showPour(before, { from, to }) {
    const n = state.b[to].length - before.b[to].length, colour = before.b[from].at(-1);
    const a = buttons[from].getBoundingClientRect(), b = buttons[to].getBoundingClientRect();
    const side = b.left + b.width / 2 < innerWidth / 2 ? -1 : 1; // lean over the emptier side
    const there = `translate(${b.left - a.left + side * -6}px, ${b.top - a.top - 20}px)`;
    const T = 760, run = [];
    const lift = animate(buttons[from], [
      { transform: 'translateY(-16px) rotate(4deg)' },
      { transform: `${there} rotate(${side * 60}deg)`, offset: 0.3 },
      { transform: `${there} rotate(${side * 98}deg)`, offset: 0.42 },
      { transform: `${there} rotate(${side * 104}deg)`, offset: 0.76 },
      { transform: 'none' },
    ], T);
    if (!lift) return false;
    buttons[from].classList.add('pouring');
    run.push(lift);
    paint(to, state.b[to]);
    units(to).slice(before.b[to].length, state.b[to].length).forEach((el, k) => run.push(el.animate(
      [{ transform: 'scaleY(0)' }, { transform: 'none' }],
      { delay: T * 0.4 + (k * T * 0.36) / n, duration: (T * 0.36) / n, fill: 'backwards' })));
    units(from).slice(state.b[from].length, before.b[from].length).reverse().forEach((el, k) => run.push(el.animate(
      [{ transform: 'none' }, { transform: 'scaleY(0)' }],
      { delay: T * 0.38 + (k * T * 0.36) / n, duration: (T * 0.36) / n, fill: 'forwards' })));
    const stream = document.createElement('span');
    stream.className = 'stream';
    stream.dataset.c = colour;
    buttons[to].append(stream);
    run.push(stream.animate([{ transform: 'scaleY(0)', opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.2 }, { transform: 'none', opacity: 1, offset: 0.85 }, { transform: 'none', opacity: 0 }],
      { delay: T * 0.36, duration: T * 0.44, fill: 'both' }));
    const timer = setTimeout(() => tidy(), T);
    tidy = () => {
      tidy = () => {};
      clearTimeout(timer);
      run.forEach((x) => x.cancel());
      stream.remove();
      buttons[from].classList.remove('pouring');
      buttons.forEach((_, i) => finish(i));
    };
    return true;
  }

  function finish(i) {
    paint(i, state.b[i]);
    buttons[i].classList.toggle('full', Boolean(state.b[i]) && full(state, state.b[i]));
  }

  return {
    draw(s) {
      tidy();
      const before = state, poured = last;
      state = s;
      last = null;
      choose(-1);
      buttons.forEach((el, i) => {
        const colours = [...s.b[i]].reverse().map((c) => t('colours')[c]).join(', ');
        el.setAttribute('aria-label', `${t('bottle', i + 1)}: ${colours || t('empty')}`);
      });
      if (!poured || !showPour(before, poured)) buttons.forEach((_, i) => finish(i));
    },
    hint() {
      const path = solve(state);
      if (!path) return false;
      const [from, to] = path[0];
      point(buttons[chosen === from ? to : from]);
      if (chosen !== from) say(t('pourHint', from + 1, to + 1));
      return true;
    },
  };
}
