// Level: { g: grid size, w: one digit per square, goal: square number }.
// Each digit says which ways are open: 1 right + 2 down. The other two come from the neighbours.
// State: the level plus path, the squares walked from the start. Walking back shortens it.
import { carrot, hedges, rabbit } from '../art.js';

export const id = 'maze';
export const start = (level) => ({ ...level, path: [0] });
const here = (s) => s.path.at(-1);
export const solved = (s) => here(s) === s.goal;

export function open({ g, w }, a, b) {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  if (hi - lo === 1 && hi % g) return Boolean(w[lo] & 1);
  return hi - lo === g && Boolean(w[lo] & 2);
}
const around = (s, a) => [a + 1, a + s.g, a - 1, a - s.g].filter((b) => b >= 0 && b < s.g * s.g && open(s, a, b));

export function step(s, to) {
  if (solved(s) || !around(s, here(s)).includes(to)) return null;
  return { ...s, path: s.path.at(-2) === to ? s.path.slice(0, -1) : [...s.path, to] };
}

// The squares to walk from one square to another, without the first.
export function route(s, from, to) {
  const came = new Map([[from, -1]]), queue = [from];
  for (const a of queue) {
    if (a === to) break;
    for (const b of around(s, a)) if (!came.has(b)) { came.set(b, a); queue.push(b); }
  }
  if (!came.has(to)) return null;
  const out = [];
  for (let a = to; a !== from; a = came.get(a)) out.unshift(a);
  return out;
}
export const solve = (s) => route(s, here(s), s.goal);

// Long ways with many wrong turns beside them are harder.
export function effort(level) {
  const way = route(level, 0, level.goal);
  return way && way.length + [0, ...way].filter((a) => around(level, a).length > 2).length;
}

export function view(board, level, { t, move, point, say, sound, animate }) {
  const { g } = level;
  let state, finger = null, facing = 1;
  const lot = document.createElement('div');
  lot.className = 'garden';
  lot.tabIndex = 0;
  lot.setAttribute('role', 'application');
  lot.setAttribute('aria-label', t('mazeLabel'));
  lot.innerHTML = `${hedges(level, open)}<svg class="walk" viewBox="0 0 ${g * 20} ${g * 20}" aria-hidden="true">
    <polyline class="trail"/><g class="goal">${carrot()}</g><g class="rabbit"><g class="hop">${rabbit()}</g></g></svg><span class="spot"></span>`;
  board.append(lot);
  const trail = lot.querySelector('.trail'), pet = lot.querySelector('.rabbit'), hop = lot.querySelector('.hop'), spot = lot.querySelector('.spot');
  const mid = (a) => [(a % g) * 20 + 10, Math.floor(a / g) * 20 + 10];
  lot.querySelector('.goal').setAttribute('transform', `translate(${mid(level.goal).join()})`);
  spot.style.width = spot.style.height = `${100 / g}%`;

  function walk(squares) {
    let s = state;
    for (const a of squares) {
      const to = step(s, a);
      if (!to) break;
      s = to;
      sound('hop', s.path.length);
    }
    if (s === state) return;
    // One drag is one move, so Go back undoes all of it.
    move(s, finger?.moved);
    if (finger) finger.moved = true;
  }

  // Follow a finger to a square that is close by, or straight ahead.
  function follow(to) {
    const from = here(state), way = to === from ? [] : route(state, from, to);
    const straight = way?.every((a) => a % g === from % g) || way?.every((a) => Math.floor(a / g) === Math.floor(from / g));
    if (!way || (!straight && way.length > 4)) return false;
    walk(way);
    return true;
  }
  const square = (x, y) => {
    const box = lot.getBoundingClientRect(), c = Math.floor(((x - box.left) / box.width) * g), r = Math.floor(((y - box.top) / box.height) * g);
    return c < 0 || r < 0 || c >= g || r >= g ? -1 : r * g + c;
  };

  lot.onpointerdown = (e) => {
    if (finger || solved(state) || e.button) return;
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    lot.setPointerCapture(e.pointerId);
    const to = square(e.clientX, e.clientY);
    if (to >= 0 && !follow(to)) bump();
  };
  lot.onpointermove = (e) => {
    if (finger?.id !== e.pointerId) return;
    // A quick finger can jump squares, so look at the points in between too.
    const n = Math.ceil(Math.hypot(e.clientX - finger.x, e.clientY - finger.y) / (lot.clientWidth / g / 2));
    for (let k = 1; k <= n && !solved(state); k++) {
      const to = square(finger.x + ((e.clientX - finger.x) * k) / n, finger.y + ((e.clientY - finger.y) * k) / n);
      if (to >= 0) follow(to);
    }
    Object.assign(finger, { x: e.clientX, y: e.clientY });
  };
  lot.onpointerup = lot.onpointercancel = lot.onlostpointercapture = (e) => { if (finger?.id === e.pointerId) finger = null; };
  lot.onkeydown = (e) => {
    const by = { ArrowRight: 1, ArrowDown: g, ArrowLeft: -1, ArrowUp: -g }[e.key];
    if (!by || solved(state)) return;
    e.preventDefault();
    if (around(state, here(state)).includes(here(state) + by)) {
      walk([here(state) + by]);
      if (!solved(state)) say(t('mazeOpen', ways()));
    } else bump();
  };
  function ways() {
    const a = here(state);
    return around(state, a).map((b) => t({ 1: 'right', [-1]: 'left', [g]: 'down', [-g]: 'up' }[b - a])).join(', ');
  }
  function bump() {
    say(t('hedge', ways()));
    sound('rustle');
    animate(hop, [0, -12, 12, -6, 0].map((d) => ({ transform: `rotate(${d}deg)` })), 300);
  }

  return {
    draw(s) {
      const before = state && here(state);
      state = s;
      const a = here(s), [x, y] = mid(a);
      if (before !== undefined && a % g !== before % g) facing = a % g > before % g ? 1 : -1;
      pet.style.transform = `translate(${x}px, ${y}px) scaleX(${facing})`;
      trail.setAttribute('points', s.path.map((p) => mid(p).join()).join(' '));
      if (before !== undefined && before !== a) animate(hop, [{ transform: 'none' }, { transform: 'translateY(-5px) scale(1.08, .96)' }, { transform: 'none' }], 170);
      if (solved(s)) lot.classList.add('eaten');
    },
    hint() {
      const way = solve(state), from = here(state), by = way[0] - from;
      let n = 1;
      while (way[n] - way[n - 1] === by) n++;
      spot.style.left = `${((from % g) * 100) / g}%`;
      spot.style.top = `${(Math.floor(from / g) * 100) / g}%`;
      const dx = Math.abs(by) === 1 ? by : 0, dy = dx ? 0 : Math.sign(by);
      point(spot, [dx * n * 100, dy * n * 100]);
      say(t('mazeHint', t(dx > 0 ? 'right' : dx ? 'left' : dy > 0 ? 'down' : 'up'), n));
      return true;
    },
  };
}
