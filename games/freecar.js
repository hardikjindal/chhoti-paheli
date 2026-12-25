// Level: { g: grid size, cars: [[x, y, length, 1 if it moves up and down]] }. Car 0 is the rickshaw.
// State: the level plus at, how far along its own line each car is.
import { solve as search } from './solve.js';
import { car, rickshaw } from '../art.js';

export const id = 'freecar';
export const start = (level) => ({ ...level, at: level.cars.map(([x, y, , v]) => (v ? y : x)) });
export const solved = (s) => s.at[0] === s.g - s.cars[0][2];

function grid(s) {
  const taken = new Uint8Array(s.g * s.g);
  s.cars.forEach(([x, y, len, v], i) => {
    for (let k = 0; k < len; k++) taken[v ? (s.at[i] + k) * s.g + x : y * s.g + s.at[i] + k] = 1;
  });
  return taken;
}

// The lowest and highest place car i can slide to.
export function range(s, i, taken = grid(s)) {
  const [x, y, len, v] = s.cars[i];
  const free = (p) => p >= 0 && p < s.g && !taken[v ? p * s.g + x : y * s.g + p];
  let min = s.at[i], max = s.at[i];
  while (free(min - 1)) min--;
  while (free(max + len)) max++;
  return [min, max];
}

export function slide(s, i, to) {
  const [min, max] = range(s, i);
  if (to < min || to > max || to === s.at[i]) return null;
  return { ...s, at: s.at.with(i, to) };
}

function next(s) {
  const taken = grid(s), out = [];
  s.cars.forEach((_, i) => {
    const [min, max] = range(s, i, taken);
    for (let to = min; to <= max; to++) if (to !== s.at[i]) out.push([[i, to], { ...s, at: s.at.with(i, to) }]);
  });
  return out;
}

export const solve = (s) => search(s, next, solved, (x) => x.at.join());
// Boards with very many positions are left out, so Help stays quick on a slow phone.
export const effort = (level) => search(start(level), next, solved, (x) => x.at.join(), { limit: 8000 })?.length ?? null;

export function view(board, level, { t, move, point, say, sound, animate }) {
  let state, drag = null, dragged = false;
  const lot = document.createElement('div');
  lot.className = 'lot walled';
  lot.dataset.g = level.g;
  const gate = document.createElement('span');
  gate.className = 'gate';
  gate.innerHTML = '<i></i><i></i>';
  gate.style.top = `${(level.cars[0][1] * 100) / level.g}%`;
  gate.style.height = `${100 / level.g}%`;
  lot.append(gate);
  board.append(lot);
  const pc = (n) => `${(n * 100) / level.g}%`;

  const buttons = level.cars.map(([x, y, len, v], i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'car slides';
    el.style.left = pc(x);
    el.style.top = pc(y);
    el.style.width = pc(v ? 1 : len);
    el.style.height = pc(v ? len : 1);
    el.innerHTML = i ? car({ dx: v ? 0 : 1, dy: v ? -1 : 0, len, paint: [0, 3, 4, 5][i % 4] }) : rickshaw();
    el.setAttribute('aria-label', i ? t(v ? 'carUpDown' : 'carLeftRight', i) : t('rickshaw'));
    el.onpointerdown = (e) => {
      if (drag || solved(state) || e.button) return;
      dragged = false;
      const [min, max] = range(state, i);
      drag = { i, id: e.pointerId, from: v ? e.clientY : e.clientX, cell: lot.clientWidth / level.g, min, max, by: 0 };
      el.setPointerCapture(e.pointerId);
      el.classList.add('held');
    };
    el.onpointermove = (e) => {
      if (drag?.id !== e.pointerId || drag.i !== i) return;
      const px = (v ? e.clientY : e.clientX) - drag.from;
      if (Math.abs(px) > 6) dragged = true;
      if (!dragged) return;
      drag.by = Math.min(drag.max - state.at[i], Math.max(drag.min - state.at[i], px / drag.cell));
      el.style.translate = v ? `0 ${drag.by * drag.cell}px` : `${drag.by * drag.cell}px 0`;
    };
    const drop = (e) => {
      if (drag?.id !== e.pointerId || drag.i !== i) return;
      const to = state.at[i] + Math.round(drag.by);
      drag = null;
      el.classList.remove('held');
      el.style.translate = '';
      const s = e.type === 'pointerup' && slide(state, i, to);
      if (s) go(s);
    };
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = drop;
    // A tap, or Enter, sends the car as far as it can go: a way to play without dragging.
    el.onclick = (e) => {
      if ((dragged && e.detail) || solved(state)) return;
      const [min, max] = range(state, i);
      const s = slide(state, i, state.at[i] < max ? max : min);
      if (s) go(s);
      else stuck(el);
    };
    el.onkeydown = (e) => {
      const step = (v ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 })[e.key];
      if (!step || solved(state)) return;
      e.preventDefault();
      const s = slide(state, i, state.at[i] + step);
      if (s) go(s);
      else stuck(el);
    };
    lot.append(el);
    return el;
  });

  function go(s) {
    if (solved(s)) sound('rickshaw');
    else sound('slide', s.cars[s.at.findIndex((p, i) => p !== state.at[i])][2]);
    move(s);
  }
  function stuck(el) {
    say(t('blocked'));
    sound('bump', 3);
    animate(el, [0, 2, -2, 0].map((d) => ({ transform: `rotate(${d}deg)` })), 260);
  }

  return {
    draw(s) {
      state = s;
      buttons.forEach((el, i) => { el.style[level.cars[i][3] ? 'top' : 'left'] = pc(s.at[i]); });
      if (solved(s)) animate(buttons[0], [{ transform: 'none' }, { transform: 'translateX(-6%) rotate(-3deg)', offset: 0.2 }, { transform: 'translateX(70%) rotate(2deg)', opacity: 1, offset: 0.7 }, { transform: 'translateX(160%)', opacity: 0 }], 900, 'forwards');
    },
    hint() {
      const path = solve(state);
      if (!path) return false;
      const [i, to] = path[0], [, , len, v] = level.cars[i], by = to - state.at[i];
      // Percentages here are of the car's own box.
      point(buttons[i], v ? [0, (by / len) * 100] : [(by / len) * 100, 0]);
      say(t('slideHint', buttons[i].getAttribute('aria-label'), t(v ? (by > 0 ? 'down' : 'up') : by > 0 ? 'right' : 'left')));
      return true;
    },
  };
}
