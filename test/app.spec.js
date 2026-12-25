import { test, expect } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import levels from '../levels.js';
import * as bottles from '../games/bottles.js';
import * as driveout from '../games/driveout.js';
import * as freecar from '../games/freecar.js';
import * as maze from '../games/maze.js';
import * as sudoku from '../games/sudoku.js';

// Every test also fails on a page error, a blocked resource or a request to another site.
let problems;
test.beforeEach(async ({ page, baseURL }) => {
  problems = [];
  page.on('pageerror', (e) => problems.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('request', (r) => r.url().startsWith(baseURL) || problems.push(`outside request: ${r.url()}`));
});
test.afterEach(() => expect(problems).toEqual([]));

const car = (page, i) => page.locator('.car:not(.ghost)').nth(i);
async function drag(page, el, dx, dy) {
  const b = await el.boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2);
  await page.mouse.move(x + dx, y + dy);
  await page.mouse.up();
}
async function solveBottles(page, n) {
  for (const [from, to] of bottles.solve(levels.bottles[n - 1])) {
    await page.locator('.bottle').nth(from).click();
    await page.locator('.bottle').nth(to).click();
  }
}
const noAudio = process.env.TEST_BROWSER === 'webkit' && process.platform === 'win32';
const won = (page) => expect(page.getByRole('heading', { name: /^(Well done|Super|You did it|Brilliant|Hooray)!$/ })).toBeVisible();

for (const n of [1, 60]) {
  test(`bottles level ${n} can be played to the end`, async ({ page }) => {
    if (n > 1) await page.emulateMedia({ reducedMotion: 'reduce' }); // 22 pours take a while to watch
    await page.goto(`/#bottles/${n}`);
    await solveBottles(page, n);
    await won(page);
  });

  test(`drive out level ${n} can be played to the end`, async ({ page }) => {
    await page.goto(`/#driveout/${n}`);
    for (const i of driveout.solve(driveout.start(levels.driveout[n - 1]))) await car(page, i).click();
    await won(page);
  });

  test(`clear the way level ${n} can be played by dragging`, async ({ page }) => {
    await page.goto(`/#freecar/${n}`);
    const level = levels.freecar[n - 1];
    let s = freecar.start(level);
    const cell = (await page.locator('.lot').boundingBox()).width / level.g;
    for (const [i, to] of freecar.solve(s)) {
      const by = (to - s.at[i]) * cell, v = level.cars[i][3];
      await expect.poll(() => page.evaluate(() => document.getAnimations().filter((a) => a.transitionProperty).length)).toBe(0);
      await drag(page, car(page, i), v ? 0 : by, v ? by : 0);
      s = freecar.slide(s, i, to);
    }
    await won(page);
  });

  test(`maze level ${n} can be walked by dragging`, async ({ page }) => {
    await page.goto(`/#maze/${n}`);
    const { g, goal } = levels.maze[n - 1], box = await page.locator('.garden').boundingBox(), cell = box.width / g;
    const at = (a) => [box.x + ((a % g) + 0.5) * cell, box.y + (Math.floor(a / g) + 0.5) * cell];
    await page.mouse.move(...at(0));
    await page.mouse.down();
    for (const a of maze.route(levels.maze[n - 1], 0, goal)) await page.mouse.move(...at(a));
    await page.mouse.up();
    await won(page);
  });

  test(`sudoku level ${n} can be filled in`, async ({ page }) => {
    await page.goto(`/#sudoku/${n}`);
    for (const [i, a] of sudoku.solve(sudoku.start(levels.sudoku[n - 1]))) {
      await page.locator('.cell').nth(i).click({ force: true });
      await page.locator('.pet').nth(a - 1).click();
    }
    await won(page);
  });
}

test('one drag in the maze is one step back, and hedges stop the bunny', async ({ page }) => {
  await page.goto('/#maze/40');
  const level = levels.maze[39], { g } = level, box = await page.locator('.garden').boundingBox(), cell = box.width / g;
  const at = (a) => [box.x + ((a % g) + 0.5) * cell, box.y + (Math.floor(a / g) + 0.5) * cell];
  const steps = () => page.locator('.trail').evaluate((el) => el.getAttribute('points').split(' ').length);
  await page.mouse.move(...at(0));
  await page.mouse.down();
  for (const a of maze.route(level, 0, level.goal).slice(0, 8)) await page.mouse.move(...at(a));
  await page.mouse.up();
  expect(await steps()).toBe(9);
  await page.getByRole('button', { name: 'Go back' }).click();
  expect(await steps()).toBe(1);
  await expect(page.getByRole('button', { name: 'Go back' })).toBeDisabled();
  await page.mouse.click(...at(level.goal)); // far away: nothing happens
  expect(await steps()).toBe(1);
  await page.locator('.garden').focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('status')).toContainText('A hedge is in the way');
});

test('sudoku: a clash is refused, a wrong animal can come off, and help finds it', async ({ page }) => {
  await page.goto('/#sudoku/60');
  const s = sudoku.start(levels.sudoku[59]), [right] = sudoku.answers(s, 1);
  const i = s.c.findIndex((a, n) => !a && sudoku.choices(s, n).length > 1);
  const wrong = sudoku.choices(s, i).find((a) => a !== right[i]), clash = [1, 2, 3, 4, 5, 6].find((a) => sudoku.clashes(s, i, a).length);
  const cell = page.locator('.cell').nth(i), pet = (a) => page.locator('.pet').nth(a - 1);
  await pet(1).click();
  await expect(page.getByRole('status')).toHaveText('Tap an empty square first.');
  await cell.click();
  await pet(clash).click();
  await expect(page.getByRole('status')).toContainText('There is already one');
  await expect(cell).toHaveAttribute('aria-label', /empty/);
  await pet(wrong).click();
  await expect(cell).not.toHaveAttribute('aria-label', /empty/);
  await page.getByRole('button', { name: 'Help' }).click();
  await expect(cell.locator('.pointer')).toHaveCount(1);
  await cell.click();
  await expect(pet(wrong).locator('.pointer')).toHaveCount(1);
  await pet(wrong).click();
  await expect(cell).toHaveAttribute('aria-label', /empty/);
});

test('fast taps during a pour never lose or mix up liquid', async ({ page }) => {
  await page.goto('/#bottles/40');
  let s = levels.bottles[39];
  const path = bottles.solve(s).slice(0, 8);
  await page.evaluate(async (path) => {
    const all = document.querySelectorAll('.bottle');
    for (const pair of path) { for (const i of pair) all[i].click(); await new Promise((ok) => setTimeout(ok, 120)); }
  }, path);
  for (const [a, b] of path) s = bottles.pour(s, a, b);
  await page.waitForTimeout(1000);
  const seen = await page.locator('.glass').evaluateAll((all) => all.map((g) => [...g.children].map((u) => u.dataset.c || '').join('')));
  expect(seen).toEqual(s.b);
  await expect(page.locator('.stream, .pouring')).toHaveCount(0);
});

test('progress is kept, and the front page moves on to the next level', async ({ page }) => {
  await page.goto('/#bottles/1');
  await solveBottles(page, 1);
  await won(page);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'Level 2' })).toBeVisible();
  await expect(page.locator('dialog')).toBeHidden();
  await page.reload();
  await page.getByRole('link', { name: 'All levels' }).click();
  await expect(page.getByRole('link', { name: 'Level 1, solved' })).toBeVisible();
  await page.getByRole('link', { name: 'Home' }).click();
  await expect(page.getByRole('link', { name: 'Colour bottles' })).toHaveAttribute('href', '#bottles/2');
});

test('the last level leads home', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#bottles/60');
  await solveBottles(page, 60);
  await won(page);
  await page.locator('dialog').getByRole('button', { name: 'Home' }).click();
  await expect(page.getByRole('heading', { name: 'Chhoti Paheli' })).toBeVisible();
});

test('Back goes home after playing on, and Escape opens the level list', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Colour bottles' }).click();
  await solveBottles(page, 1);
  await won(page);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'Level 2' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Chhoti Paheli' })).toBeVisible();
  await page.goto('/#bottles/1');
  await solveBottles(page, 1);
  await won(page);
  await page.keyboard.press('Escape');
  await expect(page.locator('.list')).toBeVisible();
  await expect(page.locator('dialog')).toBeHidden();
});

test('leaving during the winning moment does not open the message later', async ({ page }) => {
  await page.goto('/#bottles/1');
  await solveBottles(page, 1);
  await page.getByRole('link', { name: 'Home' }).click();
  await page.waitForTimeout(1200);
  await expect(page.locator('dialog')).toBeHidden();
});

test('go back and start again', async ({ page }) => {
  await page.goto('/#bottles/5');
  const names = () => page.locator('.bottle').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')).join('|'));
  const undo = page.getByRole('button', { name: 'Go back' }), restart = page.getByRole('button', { name: 'Start again' });
  const before = await names();
  await expect(undo).toBeDisabled();
  await expect(restart).toBeDisabled();
  const [[from, to]] = bottles.solve(levels.bottles[4]);
  const pour = async () => { await page.locator('.bottle').nth(from).click(); await page.locator('.bottle').nth(to).click(); };
  await pour();
  const poured = await names();
  expect(poured).not.toBe(before);
  await undo.click();
  expect(await names()).toBe(before);
  await pour();
  await restart.click();
  expect(await names()).toBe(before);
  await undo.click(); // even Start again can be undone
  expect(await names()).toBe(poured);
});

test('level 1 shows each move, later levels only when asked', async ({ page }) => {
  await page.goto('/#bottles/1');
  for (let i = 0; i < 20 && !(await page.locator('dialog').isVisible()); i++) {
    const target = page.locator('.bottle:has(.pointer)');
    if (!(await target.count())) break;
    await target.click();
  }
  await won(page);
  await page.goto('/#driveout/2');
  await expect(page.locator('.pointer')).toHaveCount(0);
  await page.getByRole('button', { name: 'Help' }).click();
  await expect(page.locator('.car .pointer')).toHaveCount(1);
  await page.goto('/#freecar/2');
  await page.getByRole('button', { name: 'Help' }).click();
  await expect(page.locator('.car .pointer')).toHaveCount(1);
  await expect(page.getByRole('status')).toContainText('Move it');
});

test('help points to Go back when the bottles are stuck', async ({ page }) => {
  // Find a two-colour level and a pour that leads nowhere.
  let found;
  for (const [n, level] of levels.bottles.entries()) {
    for (let i = 0; i < level.b.length && !found; i++) for (let j = 0; j < level.b.length && !found; j++) {
      const s = bottles.pour(level, i, j);
      if (!s) continue;
      if (!bottles.solve(s)) found = { n: n + 1, path: [[i, j]] };
      else for (let a = 0; a < s.b.length && !found; a++) for (let b = 0; b < s.b.length && !found; b++) {
        const u = bottles.pour(s, a, b);
        if (u && !bottles.solve(u)) found = { n: n + 1, path: [[i, j], [a, b]] };
      }
    }
    if (found) break;
  }
  expect(found).toBeTruthy();
  await page.goto(`/#bottles/${found.n}`);
  for (const [i, j] of found.path) { await page.locator('.bottle').nth(i).click(); await page.locator('.bottle').nth(j).click(); }
  await page.getByRole('button', { name: 'Help' }).click();
  await expect(page.locator('#undo .pointer')).toHaveCount(1);
});

test('a blocked car stays', async ({ page }) => {
  await page.goto('/#driveout/20');
  const s = driveout.start(levels.driveout[19]), i = s.left.find((n) => driveout.ahead(s, n).hit >= 0);
  await car(page, i).click();
  await expect(page.getByRole('status')).toHaveText('Another car is in the way.');
  await expect(car(page, i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Go back' })).toBeDisabled();
});

test('cars cannot be dragged through each other, and a tap also moves them', async ({ page }) => {
  await page.goto('/#freecar/60');
  const s = freecar.start(levels.freecar[59]);
  const [, max] = freecar.range(s, 0);
  await drag(page, car(page, 0), 600, 0);
  await expect(page.locator('dialog')).toBeHidden();
  const left = () => car(page, 0).evaluate((el) => parseFloat(el.style.left));
  expect(await left()).toBeCloseTo((max * 100) / 6, 1);
  const i = s.cars.findIndex((_, n) => n && freecar.range(s, n)[0] !== freecar.range(s, n)[1]);
  await page.goto('/#freecar/59');
  await page.goto('/#freecar/60');
  await car(page, i).click();
  await expect(page.getByRole('button', { name: 'Go back' })).toBeEnabled();
});

test('all games work with the keyboard', async ({ page }) => {
  await page.goto('/#driveout/1');
  for (const i of driveout.solve(driveout.start(levels.driveout[0]))) { await car(page, i).focus(); await page.keyboard.press('Enter'); }
  await won(page);
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
  await page.goto('/#bottles/1');
  for (const pair of bottles.solve(levels.bottles[0])) for (const i of pair) { await page.locator('.bottle').nth(i).focus(); await page.keyboard.press('Space'); }
  await won(page);
  await page.goto('/#freecar/1');
  let s = freecar.start(levels.freecar[0]);
  for (const [i, to] of freecar.solve(s)) {
    await car(page, i).focus();
    const by = to - s.at[i], v = s.cars[i][3];
    for (let k = 0; k < Math.abs(by); k++) await page.keyboard.press(v ? (by > 0 ? 'ArrowDown' : 'ArrowUp') : by > 0 ? 'ArrowRight' : 'ArrowLeft');
    s = freecar.slide(s, i, to);
  }
  await won(page);
  await page.goto('/#maze/1');
  const { g } = levels.maze[0];
  await page.locator('.garden').focus();
  let from = 0;
  for (const a of maze.solve(maze.start(levels.maze[0]))) {
    await page.keyboard.press({ 1: 'ArrowRight', [-1]: 'ArrowLeft', [g]: 'ArrowDown', [-g]: 'ArrowUp' }[a - from]);
    from = a;
  }
  await won(page);
  await page.goto('/#sudoku/1');
  for (const [i, a] of sudoku.solve(sudoku.start(levels.sudoku[0]))) { await page.locator('.cell').nth(i).focus(); await page.keyboard.press(String(a)); }
  await won(page);
});

test('damaged saved data and unknown addresses are harmless', async ({ page }) => {
  await page.goto('/');
  for (const bad of ['{', 'null', '5', '{"sound":7,"done":{"bottles":[1,"x",999,-1],"driveout":5}}']) {
    await page.evaluate((v) => localStorage.setItem('chhoti-paheli-2', v), bad);
    await page.reload();
    await expect(page.locator('.card')).toHaveCount(5);
  }
  await expect(page.getByRole('link', { name: 'Colour bottles' })).toHaveAttribute('href', '#bottles/2');
  for (const hash of ['#nope', '#constructor/1']) { await page.goto(`/${hash}`); await expect(page.locator('.card')).toHaveCount(5); }
  for (const hash of ['#bottles/0', '#bottles/61', '#bottles/1.5', '#bottles/<b>']) { await page.goto(`/${hash}`); await expect(page.locator('.list li')).toHaveCount(60); }
});

test('reduced motion still plays to the end', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#driveout/1');
  for (const i of driveout.solve(driveout.start(levels.driveout[0]))) await car(page, i).click();
  await won(page);
  await expect(page.locator('.ghost')).toHaveCount(0);
});

for (const [width, height] of [[320, 568], [360, 640], [412, 915], [667, 375], [800, 1280], [1366, 768]]) {
  for (const wide of [false, true]) test(`everything fits at ${width}x${height}${wide ? ' in a wide font' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const hash of ['', '#bottles', ...['bottles', 'driveout', 'freecar', 'maze', 'sudoku'].flatMap((g) => [`#${g}/1`, `#${g}/60`])]) {
      await page.goto(`/${hash}`);
      // The address changes a moment before the screen does.
      const [id, n] = hash.slice(1).split('/');
      await expect(page.locator('main')).toHaveClass(id ? `${n ? 'play' : 'list'} ${id}` : 'home');
      if (n) await expect(page.locator('h1')).toContainText(` ${n}`);
      // Phones have different fonts, so there must be room for a wide one.
      if (wide) await page.evaluate(() => { document.documentElement.style.fontFamily = 'Verdana, "DejaVu Sans"'; });
      const size = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight, lot: document.querySelector('.lot')?.getBoundingClientRect().toJSON(), foot: document.querySelector('footer')?.getBoundingClientRect().toJSON() }));
      expect(size.w, `${hash} width`).toBeLessThanOrEqual(width);
      if (hash.includes('/') || (!hash && height > width)) expect(size.h, `${hash} height`).toBeLessThanOrEqual(height);
    }
  });
}

test('sounds play with moves, can be turned off, and the choice is kept', async ({ page }) => {
  test.skip(noAudio, 'this WebKit build has no Web Audio');
  await page.addInitScript(() => {
    window.notes = 0;
    const make = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { window.notes++; return make.call(this); };
  });
  const notes = () => page.evaluate(() => window.notes);
  await page.goto('/#bottles/1');
  expect(await notes()).toBe(0);
  await solveBottles(page, 1);
  expect(await notes()).toBeGreaterThan(5);
  await page.goto('/#');
  const button = page.getByRole('button', { name: 'Sound' });
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await page.reload();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await page.goto('/#bottles/1');
  await solveBottles(page, 1);
  await won(page);
  expect(await notes()).toBe(0);
});

test('every sound can be heard and none is too loud', async ({ page }) => {
  test.skip(noAudio, 'this WebKit build has no Web Audio');
  await page.goto('/');
  const peaks = await page.evaluate(async () => {
    const { connect, sounds } = await import('/sound.js');
    const out = {};
    const list = Object.keys(sounds).flatMap((name) => (name === 'animal' ? [1, 2, 3, 4, 5, 6] : [1, 14]).map((n) => [name, n]));
    for (const [name, n] of list) {
      const audio = new OfflineAudioContext(1, 44100 * 2, 44100);
      // Start half a second in, once the limiter has settled, as it has in the app.
      const late = new Proxy(audio, { get: (o, k) => (k === 'currentTime' ? 0.5 : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
      sounds[name]({ ...connect(audio), audio: late }, n);
      out[`${name} ${n}`] = (await audio.startRendering()).getChannelData(0).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    }
    return out;
  });
  for (const [name, peak] of Object.entries(peaks)) {
    expect(peak, name).toBeGreaterThan(0.04);
    expect(peak, name).toBeLessThan(0.6);
  }
});

test('works with no sound support at all', async ({ page }) => {
  await page.addInitScript(() => { delete window.AudioContext; });
  await page.goto('/#bottles/1');
  await solveBottles(page, 1);
  await won(page);
});

test('opens and plays with the server gone, and keeps progress', async ({ page }, info) => {
  const port = Number(process.env.PORT || 8131) + 100 + info.workerIndex;
  const server = spawn(process.execPath, ['serve.js'], { env: { ...process.env, PORT: String(port) } });
  try {
    await new Promise((ok) => server.stdout.once('data', ok));
    const site = `http://localhost:${port}`;
    page.removeAllListeners('request');
    await page.goto(site);
    await page.evaluate(async () => {
      await caches.open('someone-elses-copy');
    });
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    const closed = new Promise((ok) => server.once('exit', ok));
    server.kill();
    await closed;
    await expect(fetch(site)).rejects.toThrow();
    // Firefox reports an error if the tab icon is still loading when the page changes, so let it finish.
    const settle = () => page.waitForTimeout(600);
    await settle();
    await page.goto(`${site}/?from=link#bottles/1`);
    await settle();
    await page.reload();
    await settle();
    await solveBottles(page, 1);
    await won(page);
    await page.goto(site);
    await expect(page.getByRole('link', { name: 'Colour bottles' })).toHaveAttribute('href', '#bottles/2');
    expect(await page.evaluate(() => caches.keys())).toContain('someone-elses-copy');
  } finally {
    server.kill();
  }
});

test('a new version replaces the old offline copy after the app is closed', async ({ context }, info) => {
  const port = Number(process.env.PORT || 8131) + 110 + info.workerIndex, site = `http://localhost:${port}`;
  const dir = info.outputPath('app');
  for (const f of readdirSync('.').filter((n) => !['node_modules', 'test-results', 'test'].includes(n))) cpSync(f, `${dir}/${f}`, { recursive: true });
  const server = spawn(process.execPath, ['serve.js'], { cwd: dir, env: { ...process.env, PORT: String(port) } });
  try {
    await new Promise((ok) => server.stdout.once('data', ok));
    const open = async () => { const p = await context.newPage(); await p.goto(site); await p.evaluate(() => navigator.serviceWorker.ready.then(() => {})); return p; };
    const keep = await context.newPage(); // keeps the browser open; it is not on this site
    await (await open()).close();
    writeFileSync(`${dir}/text.js`, readFileSync(`${dir}/text.js`, 'utf8').replace("title: 'Chhoti Paheli'", "title: 'New version'"));
    execFileSync(process.execPath, ['tools/stamp.js'], { cwd: dir });
    const old = await open();
    await expect(old.locator('h1')).toHaveText('Chhoti Paheli');
    await old.evaluate(async () => { const r = await navigator.serviceWorker.ready; await r.update(); });
    await expect.poll(() => old.evaluate(async () => Boolean((await navigator.serviceWorker.ready).waiting))).toBe(true);
    await old.close();
    await expect(async () => {
      const p = await open();
      const title = await p.locator('h1').textContent();
      const copies = (await p.evaluate(() => caches.keys())).length;
      await p.close();
      expect([title, copies]).toEqual(['New version', 1]);
    }).toPass({ timeout: 10000 });
    await keep.close();
  } finally {
    server.kill();
  }
});
