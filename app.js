import levels from './levels.js';
import text from './text.js';
import { hand, icon, scenery, scenes } from './art.js';
import { play as playSound } from './sound.js';
import * as bottles from './games/bottles.js';
import * as driveout from './games/driveout.js';
import * as freecar from './games/freecar.js';
import * as maze from './games/maze.js';
import * as sudoku from './games/sudoku.js';

const games = [bottles, driveout, freecar, maze, sudoku];
const page = document.querySelector('main');
const live = document.querySelector('#say');
const win = document.querySelector('dialog');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Progress stays on this device. Saved data can be missing, damaged or blocked, so never trust it.
// Change the number if the levels change, because old progress would mark the wrong ones.
const store = 'chhoti-paheli-2';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(store)) || {}; } catch {}
let loud = saved.sound !== false;
const done = Object.fromEntries(games.map(({ id }) => {
  const list = Array.isArray(saved.done?.[id]) ? saved.done[id] : [];
  return [id, new Set(list.filter((n) => Number.isInteger(n) && n >= 1 && n <= levels[id].length))];
}));
function save() {
  const lists = Object.fromEntries(Object.entries(done).map(([id, set]) => [id, [...set]]));
  try { localStorage.setItem(store, JSON.stringify({ sound: loud, done: lists })); } catch {}
}

const t = (key, ...values) => (typeof text[key] === 'function' ? text[key](...values) : text[key]);
const sound = (name, n) => { if (loud) playSound(name, n); };
const say = (words) => { live.textContent = words; };
const animate = (el, frames, duration, fill = 'none', delay = 0) =>
  calm.matches || !el ? null : el.animate(frames, { duration, fill, delay, easing: 'ease-in-out' });

const nextLevel = (id) => levels[id].findIndex((_, i) => !done[id].has(i + 1)) + 1 || 1;
let winTimer;

function home() {
  page.className = 'home';
  page.innerHTML = `${scenery('home')}
    <header><div><h1>${t('title')}</h1><p>${t('tagline')}</p></div>
      <button type="button" id="sound" class="tool" aria-pressed="${loud}" aria-label="${t('sound')}">${icon('sound')}</button></header>
    <nav>${games.map(({ id }) => `
      <a class="card ${id}" href="#${id}/${nextLevel(id)}">${scenes[id]}
        <strong>${t(id)}</strong>
        <progress max="${levels[id].length}" value="${done[id].size}" aria-label="${t('progress', done[id].size, levels[id].length)}"></progress>
      </a>`).join('')}</nav>`;
  page.querySelector('#sound').onclick = (e) => {
    loud = !loud;
    e.currentTarget.setAttribute('aria-pressed', loud);
    save();
    sound('help');
  };
}

function list({ id }) {
  const all = levels[id].map((_, i) => i + 1), size = all.length / t('groups').length;
  const link = (n) => {
    const ok = done[id].has(n);
    return `<li><a href="#${id}/${n}" class="${ok ? 'done' : ''}" aria-label="${t(ok ? 'solvedLevel' : 'level', n)}">${n}${ok ? icon('tick') : ''}</a></li>`;
  };
  page.className = `list ${id}`;
  page.innerHTML = `
    <header><a class="tool" href="#" aria-label="${t('home')}">${icon('home')}</a><h1>${t(id)}</h1></header>
    ${t('groups').map((name, k) => `<section><h2>${name}</h2><ol start="${k * size + 1}">${all.slice(k * size, (k + 1) * size).map(link).join('')}</ol></section>`).join('')}`;
}

function play(game, n) {
  const { id } = game, level = levels[id][n - 1], first = game.start(level);
  const tool = (name) => `<button type="button" class="tool" id="${name}">${icon(name)}<span>${t(name)}</span></button>`;
  page.className = `play ${id}`;
  page.innerHTML = `${scenery(id)}
    <header>
      <a class="tool" href="#" aria-label="${t('home')}">${icon('home')}</a>
      <h1>${t('level', n)}</h1>
      <a class="tool" href="#${id}" aria-label="${t('levels')}">${icon('levels')}</a>
    </header>
    <p>${t(`${id}How`)}</p>
    <div class="board"></div>
    <footer>${tool('undo')}${tool('restart')}${tool('help')}</footer>`;
  const [undo, restart, help] = page.querySelectorAll('footer button');

  let state = first, finished = false;
  const past = [];
  // Level 1 shows every move. Later levels show one when asked.
  const lesson = n === 1;
  let helping = lesson;
  const pointer = document.createElement('span');
  pointer.className = 'pointer';
  pointer.innerHTML = hand();

  function point(el, by) {
    el.append(pointer);
    pointer.getAnimations().forEach((a) => a.cancel());
    pointer.style.translate = '';
    if (by && calm.matches) pointer.style.translate = `${by[0]}% ${by[1]}%`;
    pointer.classList.toggle('taps', !by);
    if (by && !calm.matches) {
      pointer.animate([{ translate: '0 0', offset: 0.2 }, { translate: `${by[0]}% ${by[1]}%`, offset: 0.75 }, { translate: `${by[0]}% ${by[1]}%` }],
        { duration: 1500, iterations: Infinity, easing: 'ease-in-out' });
    }
  }
  function showHelp() {
    pointer.remove();
    if (!helping || finished) return;
    if (!view.hint()) {
      point(undo);
      say(t('goBack'));
    }
  }
  function draw() {
    view.draw(state);
    undo.disabled = !past.length;
    restart.disabled = state === first;
    showHelp();
  }
  // same: true adds to the move before, so both are undone together.
  function move(next, same) {
    if (finished) return;
    if (!same) past.push(state);
    state = next;
    helping = lesson;
    finished = game.solved(state);
    say('');
    draw();
    if (!finished) return;
    sound(`${id}Win`);
    undo.disabled = restart.disabled = help.disabled = true;
    done[id].add(n);
    save();
    winTimer = setTimeout(() => celebrate(id, n), calm.matches ? 150 : 1150);
  }

  const view = game.view(page.querySelector('.board'), level, { t, move, point, picked: showHelp, say, sound, animate });
  undo.onclick = () => {
    sound('back');
    state = past.pop();
    helping = lesson;
    say('');
    draw();
    if (undo.disabled) help.focus();
  };
  restart.onclick = () => { sound('back'); move(first); help.focus(); };
  help.onclick = () => { sound('help'); helping = true; showHelp(); };
  draw();
}

function celebrate(id, n) {
  const last = n === levels[id].length, cheers = t('cheers');
  win.className = id;
  win.innerHTML = `<div class="confetti">${'<i></i>'.repeat(24)}</div>
    <div class="mascot">${scenes[id]}</div>
    <h2 id="well-done">${cheers[n % cheers.length]}</h2>
    <button type="button" class="big" autofocus>${icon(last ? 'home' : 'next')}<span>${t(last ? 'home' : 'next')}</span></button>
    <a href="#${id}">${t('levels')}</a>`;
  // Replacing the address keeps the phone's Back button pointing home, not at old levels.
  win.querySelector('button').onclick = () => { sound('tap'); location.replace(last ? '#' : `#${id}/${n + 1}`); };
  win.oncancel = (e) => { e.preventDefault(); location.replace(`#${id}`); };
  win.showModal();
}

function show() {
  clearTimeout(winTimer);
  if (win.open) win.close();
  say('');
  const [id, number] = location.hash.slice(1).split('/');
  const game = games.find((g) => g.id === id), n = Number(number);
  if (!game) home();
  else if (Number.isInteger(n) && n >= 1 && n <= levels[id].length) play(game, n);
  else list(game);
  scrollTo(0, 0);
}
addEventListener('hashchange', () => { show(); page.focus(); });
show();

// Offline play. Needs https or localhost; without it the app still works online.
navigator.serviceWorker?.register('sw.js').catch(() => {});
