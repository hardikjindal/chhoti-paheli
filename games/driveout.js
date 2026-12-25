// Level: { g: grid size, cars: [[x, y, dx, dy, length]] } where x,y is the front and dx,dy the way it faces.
// State: the level plus left, the numbers of the cars still parked.
import { car } from '../art.js';

export const id = 'driveout';
export const start = (level) => ({ ...level, left: level.cars.map((_, i) => i) });
export const solved = (s) => s.left.length === 0;
export const squares = ([x, y, dx, dy, len]) => Array.from({ length: len }, (_, k) => [x - dx * k, y - dy * k]);

// Looks along the road ahead. Returns the empty squares before the first car, and that car (or -1).
export function ahead(s, i) {
  const [x, y, dx, dy] = s.cars[i];
  let gap = 0;
  for (let a = x + dx, b = y + dy; a >= 0 && b >= 0 && a < s.g && b < s.g; a += dx, b += dy) {
    const hit = s.left.find((n) => squares(s.cars[n]).some(([p, q]) => p === a && q === b));
    if (hit !== undefined) return { gap, hit };
    gap++;
  }
  return { gap, hit: -1 };
}

export const go = (s, i) =>
  s.left.includes(i) && ahead(s, i).hit < 0 ? { ...s, left: s.left.filter((n) => n !== i) } : null;

// A car that leaves never blocks another, so any free car is a right move.
export function solve(s) {
  const moves = [];
  while (!solved(s)) {
    const i = s.left.find((n) => ahead(s, n).hit < 0);
    if (i === undefined) return null;
    moves.push(i);
    s = go(s, i);
  }
  return moves;
}

// More cars, more blocked cars and longer chains of blocked cars are harder.
export function effort(level) {
  let s = start(level), rounds = 0, blocked = 0;
  while (s.left.length) {
    const free = s.left.filter((i) => ahead(s, i).hit < 0);
    if (!free.length) return null;
    if (!rounds++) blocked = s.left.length - free.length;
    s = { ...s, left: s.left.filter((i) => !free.includes(i)) };
  }
  return level.cars.length + 2 * rounds + blocked;
}

export function view(board, level, { t, move, point, say, sound, animate }) {
  let state;
  const lot = document.createElement('div');
  lot.className = 'lot';
  lot.dataset.g = level.g;
  board.append(lot);
  const pc = (n) => `${(n * 100) / level.g}%`;

  const buttons = level.cars.map(([x, y, dx, dy, len], i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'car';
    el.style.left = pc(Math.min(x, x - dx * (len - 1)));
    el.style.top = pc(Math.min(y, y - dy * (len - 1)));
    el.style.width = pc(dx ? len : 1);
    el.style.height = pc(dy ? len : 1);
    el.innerHTML = car({ dx, dy, len, paint: i % 6, arrow: true });
    el.setAttribute('aria-label', t('carFacing', i + 1, t(dx > 0 ? 'right' : dx ? 'left' : dy > 0 ? 'down' : 'up')));
    el.onclick = () => tap(i);
    lot.append(el);
    return el;
  });

  // Distances are in squares. A percentage in translate() is of the car's own size.
  const shift = ([, , dx, dy, len], n) => `translate(${(dx * n * 100) / len}%, ${(dy * n * 100) / len}%)`;

  function smoke([x, y, dx, dy, len]) {
    for (let k = 0; k < 4; k++) {
      const puff = document.createElement('span');
      puff.className = 'puff';
      puff.style.left = pc(x - dx * (len - 1) + 0.3);
      puff.style.top = pc(y - dy * (len - 1) + 0.3);
      const drift = `translate(${-dx * 60 + (k % 2 ? 40 : -40)}%, ${-dy * 60 + (k < 2 ? 40 : -40)}%)`;
      const run = animate(puff, [{ transform: 'scale(.4)', opacity: 0.9 }, { transform: `${drift} scale(1.7)`, opacity: 0 }], 520 + k * 70);
      if (!run) return;
      lot.append(puff);
      run.onfinish = run.oncancel = () => puff.remove();
    }
  }

  function tap(i) {
    const { gap, hit } = ahead(state, i);
    const el = buttons[i], spec = level.cars[i];
    if (hit >= 0) {
      say(t('blocked'));
      sound('bump', i);
      const near = shift(spec, gap + 0.14);
      animate(el, [{ transform: 'none' }, { transform: near, offset: 0.45 }, { transform: shift(spec, gap * 0.5), offset: 0.7 }, { transform: 'none' }], 320 + gap * 60);
      animate(buttons[hit], [0, 0, 5, -5, 3, 0].map((d) => ({ transform: `rotate(${d}deg)` })), 460);
      return;
    }
    const ghost = el.cloneNode(true);
    ghost.inert = true;
    ghost.removeAttribute('aria-label');
    ghost.classList.add('ghost');
    ghost.querySelector('.pointer')?.remove();
    lot.append(ghost);
    // It rolls back a little, then speeds away.
    const run = animate(ghost, [{ transform: 'none', easing: 'ease-out' }, { transform: shift(spec, -0.16), offset: 0.2, easing: 'ease-in' },
      { transform: shift(spec, gap + 1), opacity: 1, offset: 0.8 }, { transform: shift(spec, gap + 3), opacity: 0 }], 640);
    if (run) run.onfinish = run.oncancel = () => ghost.remove();
    else ghost.remove();
    smoke(spec);
    const focused = document.activeElement === el;
    sound('drive', level.cars.length - state.left.length);
    move(go(state, i));
    if (focused && state.left.length) buttons[state.left.find((n) => n > i) ?? state.left[0]].focus();
  }

  return {
    draw(s) {
      state = s;
      buttons.forEach((el, i) => { el.hidden = !s.left.includes(i); });
    },
    hint() {
      const path = solve(state);
      point(buttons[path[0]]);
      say(t('driveHint', path[0] + 1));
      return true;
    },
  };
}
