// All pictures are drawn here as SVG text. Colours come from style.css where they are shared.
const svg = (w, h, inside, name = '') =>
  `<svg viewBox="0 0 ${w} ${h}" class="${name}" aria-hidden="true" focusable="false">${inside}</svg>`;
const place = (x, y, w, h, picture) => picture.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);

// One shape per colour, so colour is never the only clue.
const shapes = [
  '<circle cx="20" cy="20" r="9"/>',
  '<path d="M20 9 31 29H9Z"/>',
  '<rect x="11.5" y="11.5" width="17" height="17" rx="2"/>',
  '<path d="M20 7 32 20 20 33 8 20Z"/>',
  '<path d="m20 7 4 8.6 9.3 1.2-6.9 6.4 1.8 9.3L20 27.9l-8.2 4.6 1.8-9.3-6.9-6.4 9.3-1.2Z"/>',
  '<path d="M20 32C5 21 8 9 15 9q4 0 5 5 1-5 5-5c7 0 10 12-5 23Z"/>',
];
export const symbol = (c) => svg(40, 40, shapes[c]);

// Vehicles are drawn facing right, then turned.
function turned(len, dx, dy, inside) {
  const w = len * 100;
  if (dy) return svg(100, w, `<g transform="${dy < 0 ? `translate(0 ${w}) rotate(-90)` : 'translate(100 0) rotate(90)'}">${inside}</g>`);
  return svg(w, 100, dx < 0 ? `<g transform="rotate(180 ${w / 2} 50)">${inside}</g>` : inside);
}
const eyes = (x) => `<circle fill="#fff" cx="${x}" cy="37" r="8.5"/><circle fill="#fff" cx="${x}" cy="63" r="8.5"/>
  <circle fill="#1d2340" cx="${x + 2.5}" cy="37" r="4.2"/><circle fill="#1d2340" cx="${x + 2.5}" cy="63" r="4.2"/>`;

export function car({ dx, dy, len = 2, paint, arrow }) {
  const w = len * 100;
  const wheels = [30, w - 64].map((x) => `<rect class="tyre" x="${x}" y="7" width="34" height="86" rx="9"/>`).join('');
  const roof = len === 2
    ? `<rect class="light" x="42" y="25" width="${w - 122}" height="50" rx="14"/>`
    : `<rect class="light" x="36" y="22" width="${w - 116}" height="56" rx="10"/><path class="rib" d="M${[70, 104, 138].map((x) => `${x} 28v44`).join('M')}"/>`;
  return turned(len, dx, dy, `<rect class="shadow" x="4" y="11" width="${w - 6}" height="80" rx="26"/>${wheels}
    <rect class="paint-${paint}" x="7" y="14" width="${w - 14}" height="72" rx="25"/>
    <path class="dark" d="M12 66q2 20 20 20h${w - 64}q18 0 20-20-6 12-20 12H32q-14 0-20-12Z"/>
    <path class="gleam" d="M34 21h${w - 84}"/>
    <path class="window" d="M${w - 74} 24h14q24 6 24 26t-24 26h-14q8-26 0-52Z"/>
    <path class="window" d="M31 30q-9 20 0 40l7-5V35Z"/>${roof}
    ${arrow ? eyes(w - 52) : `<path class="gleam" d="M${w - 58} 34q9 6 10 14"/>`}
    <circle class="lamp" cx="${w - 16}" cy="29" r="6"/><circle class="lamp" cx="${w - 16}" cy="71" r="6"/>
    ${arrow ? `<path class="arrow" transform="translate(${len === 2 ? 0 : 38} 0)" d="M46 42h26V27l36 23-36 23V58H46Z"/>` : ''}`);
}

export const rickshaw = () => svg(200, 100, `<rect class="shadow" x="6" y="9" width="184" height="84" rx="30"/>
  <rect class="tyre" x="26" y="5" width="36" height="90" rx="9"/><rect class="tyre" x="158" y="42" width="36" height="16" rx="7"/>
  <path fill="#15a05a" d="M26 13h100q58 8 58 37t-58 37H26q-16 0-16-16V29q0-16 16-16Z"/>
  <path class="dark" d="M10 66q0 21 16 21h100q42-6 54-26-16 16-54 18H26q-12 0-16-13Z"/>
  <rect fill="#ffd21f" x="17" y="20" width="100" height="60" rx="15"/>
  <path fill="none" stroke="#e8a900" stroke-width="4" d="M42 23v54M67 23v54M92 23v54"/><path class="gleam" d="M30 27h74"/>
  <path class="window" d="M122 21q38 6 38 29t-38 29Z"/>${eyes(137)}
  <path fill="none" stroke="#1d2340" stroke-width="3.5" stroke-linecap="round" d="M152 44q4 6 0 12"/>`);

export const hand = () => svg(60, 72, '<path class="hand" d="M21 8a6 6 0 0 1 12 0v22l15 4q8 2 7 11l-3 17q-1 7-8 7H26q-5 0-8-5L6 45q-3-6 2-8t9 3l4 5Z"/>');

// Animal faces for sudoku. Each has its own outline as well as its own colour.
const look = (l, r, y, size = 6) => [l, r].map((x) => `<circle fill="#2a2440" cx="${x}" cy="${y}" r="${size}"/><circle fill="#fff" cx="${x + 2}" cy="${y - 2}" r="${size / 3}"/>`).join('');
const blush = (l, r, y) => `<g fill="#ff7d94" opacity=".55"><ellipse cx="${l}" cy="${y}" rx="7" ry="4.5"/><ellipse cx="${r}" cy="${y}" rx="7" ry="4.5"/></g>`;
const smile = (y, w = 7) => `<path fill="none" stroke="#2a2440" stroke-width="3.2" stroke-linecap="round" d="M${50 - w} ${y}q${w} ${w} ${w * 2} 0"/>`;
const faces = [
  // cat
  `<path fill="#f98a2b" d="M16 12 40 25h20L84 12q6 24 4 42 0 34-38 34T12 54q-2-18 4-42Z"/><path fill="#ffd3ad" d="m22 22 12 8-11 9ZM78 22l-12 8 11 9Z"/>
   <path stroke="#c95e0c" stroke-width="5" stroke-linecap="round" d="M50 27v11M39 29l2 8M61 29l-2 8"/><ellipse fill="#fff1e0" cx="50" cy="70" rx="19" ry="14"/>${look(33, 67, 54)}
   <path fill="#ff5f7a" d="M44 62h12l-6 7Z"/><path fill="none" stroke="#2a2440" stroke-width="3" stroke-linecap="round" d="M50 69q-5 8-11 3m11-3q5 8 11 3M8 62l13 2M8 73l13-3M92 62l-13 2m13 9-13-3"/>`,
  // frog
  `<path fill="#3fc256" d="M50 88C18 88 8 72 8 56c0-8 3-14 8-19a17 17 0 1 1 28-10h12a17 17 0 1 1 28 10c5 5 8 11 8 19 0 16-10 32-42 32Z"/><path fill="#a9ec8e" d="M50 82c-20 0-30-8-32-18q32 10 64 0c-2 10-12 18-32 18Z"/>
   <circle fill="#fff" cx="28" cy="25" r="11"/><circle fill="#fff" cx="72" cy="25" r="11"/>${look(29, 71, 26, 6.5)}${blush(22, 78, 54)}<path fill="none" stroke="#1d5c2b" stroke-width="4" stroke-linecap="round" d="M26 60q24 14 48 0"/>`,
  // panda
  `<circle fill="#2a2440" cx="20" cy="24" r="16"/><circle fill="#2a2440" cx="80" cy="24" r="16"/><ellipse fill="#fff" stroke="#d5d3e6" stroke-width="2" cx="50" cy="54" rx="41" ry="36"/>
   <ellipse fill="#2a2440" cx="32" cy="52" rx="11" ry="14" transform="rotate(25 32 52)"/><ellipse fill="#2a2440" cx="68" cy="52" rx="11" ry="14" transform="rotate(-25 68 52)"/>
   <g fill="#fff"><circle cx="34" cy="50" r="5"/><circle cx="66" cy="50" r="5"/></g><g fill="#2a2440"><circle cx="35" cy="51" r="2.6"/><circle cx="65" cy="51" r="2.6"/><ellipse cx="50" cy="66" rx="6" ry="4.5"/></g>${smile(73)}${blush(22, 78, 70)}`,
  // pig
  `<path fill="#f26d9e" d="M12 10q20 0 28 14L22 42Q10 30 12 10ZM88 10Q68 10 60 24l18 18q12-12 10-32Z"/><ellipse fill="#ff9dc0" cx="50" cy="55" rx="41" ry="35"/>${look(29, 71, 46)}
   <ellipse fill="#f26d9e" cx="50" cy="62" rx="19" ry="14"/><g fill="#8f2650"><ellipse cx="43" cy="62" rx="4" ry="6"/><ellipse cx="57" cy="62" rx="4" ry="6"/></g>${smile(80, 6)}`,
  // elephant
  `<ellipse fill="#4d95e0" cx="17" cy="42" rx="16" ry="25"/><ellipse fill="#4d95e0" cx="83" cy="42" rx="16" ry="25"/><g fill="#b9dcff"><ellipse cx="17" cy="43" rx="8" ry="15"/><ellipse cx="83" cy="43" rx="8" ry="15"/></g>
   <path fill="#6db3f7" d="M50 10c22 0 31 15 31 32 0 15-8 24-18 27v11q0 12-13 12-10 0-11-9 0-5 5-5t5 5V70C27 69 19 58 19 42c0-17 9-32 31-32Z"/>${look(34, 66, 40)}${blush(28, 72, 53)}
   <path fill="none" stroke="#3d7fc4" stroke-width="3" stroke-linecap="round" d="M43 60h14M44 69h13M50 78h12"/>`,
  // chick
  `<path fill="none" stroke="#f5a400" stroke-width="6" stroke-linecap="round" d="M50 20q-2-10-10-12M50 20q2-12 11-13"/><circle fill="#ffd42e" cx="50" cy="55" r="37"/><path fill="#ffe98a" d="M20 60q30 22 60 0-3 28-30 28T20 60Z"/>
   ${look(33, 67, 48)}${blush(24, 76, 60)}<path fill="#ff8a1f" d="M36 58q14-8 28 0-14 16-28 0Z"/><path stroke="#c95e0c" stroke-width="2.5" d="M37 58.5h26"/>`,
];
export const animal = (n) => svg(100, 100, faces[n - 1]);

// The maze. One square is 20 units.
export function hedges(level, open) {
  const { g } = level, size = g * 20, walls = [`M0 0H${size}V${size}H0Z`], petals = [];
  for (let a = 0; a < g * g; a++) {
    const x = (a % g) * 20, y = Math.floor(a / g) * 20;
    if (a % g < g - 1 && !open(level, a, a + 1)) walls.push(`M${x + 20} ${y}v20`);
    if (y + 20 < size && !open(level, a, a + g)) walls.push(`M${x} ${y + 20}h20`);
    if (a % g && y && (a * 7) % 11 < 2) petals.push(`<g transform="translate(${x} ${y})"><circle fill="${a % 2 ? '#ff86b3' : '#fff'}" r="1.9"/><circle fill="#ffc921" r=".8"/></g>`);
  }
  const d = walls.join('');
  return svg(size, size, `<rect class="lawn" width="${size}" height="${size}"/><path class="hedge-shade" d="${d}"/><path class="hedge" d="${d}"/><path class="hedge-top" d="${d}"/>${petals.join('')}`, 'hedges');
}
// These two are centred on 0,0.
export const rabbit = () => `<ellipse class="shadow" cy="7.5" rx="6" ry="1.6"/>
  <path fill="#fff" stroke="#8c86ab" stroke-width=".7" d="M-3.6-3C-6-10-3-11-1.5-9q1 2 1 5h1q0-3 1-5C3-11 6-10 3.6-3 7-1 7 7 0 7S-7-1-3.6-3Z"/>
  <path fill="#ffa9c1" d="M-3-4.5q-1-4 .6-4 1 1 .9 4ZM3-4.5q1-4-.6-4-1 1-.9 4Z"/>
  <circle fill="#2a2440" cx="-2.3" cy=".6" r=".95"/><circle fill="#2a2440" cx="2.3" cy=".6" r=".95"/><path fill="#ff5f7a" d="M-.9 2.4h1.8L0 3.5Z"/>
  <g fill="#ffa9c1"><ellipse cx="-3.9" cy="3" rx="1.2" ry=".8"/><ellipse cx="3.9" cy="3" rx="1.2" ry=".8"/></g>`;
export const carrot = () => `<g class="bob"><path fill="#36b24a" d="M0-3q-5-3-3-6 2 0 3 3 0-5 2-5 2 1 0 5 3-3 4-1 0 3-6 4Z"/><path fill="#ff8a1f" stroke="#d9640a" stroke-width=".6" d="M-3.6-3q3.6-2 7.2 0Q4 4 0 8.5-4 4-3.6-3Z"/><path stroke="#d9640a" stroke-width=".8" stroke-linecap="round" d="M-3-.5h2.5M3 2H.8"/></g>`;

const icons = {
  home: '<path d="M5 19 20 6l15 13v15H24V24h-8v10H5Z"/>',
  levels: '<path d="M6 6h12v12H6ZM22 6h12v12H22ZM6 22h12v12H6ZM22 22h12v12H22Z"/>',
  undo: '<path d="M16 6v8h7a11 11 0 0 1 0 22H10v-6h13a5 5 0 0 0 0-10h-7v8L4 17Z"/>',
  restart: '<path d="M20 6a14 14 0 1 0 14 14h-6a8 8 0 1 1-8-8v6l12-9L20 0Z"/>',
  help: '<path d="M20 4a11 11 0 0 0-6 20v4h12v-4a11 11 0 0 0-6-20ZM14 31h12v3l-3 3h-6l-3-3Z"/>',
  next: '<path d="M10 5 33 20 10 35Z"/>',
  sound: '<path d="M4 14h8l10-9v30l-10-9H4Z"/><path class="waves" d="M27 14q5 6 0 12M31 9q10 11 0 22"/><path class="cross" d="m28 15 9 10m0-10-9 10"/>',
  tick: '<path d="m5 21 6-6 7 7L30 8l6 6-18 19Z"/>',
};
export const icon = (name) => svg(40, 40, icons[name], 'icon');

// Pictures on the front page and the winning message.
const flask = (x, units) => `<g transform="translate(${x} 0)">
  <path fill="#fff" opacity=".55" d="M11 8h30v12l7 10v92q0 10-10 10H14q-10 0-10-10V30l7-10Z"/>
  ${units.map((c, i) => `<path class="paint-${c}" d="${i ? `M6 ${104 - i * 26}h40v27H6Z` : 'M6 104h40v18q0 8-8 8H14q-8 0-8-8Z'}"/>${place(13, 104.5 - i * 26, 26, 26, svg(40, 40, shapes[c], `mark mark-${c}`))}`).join('')}
  <path fill="none" stroke="#1d2340" stroke-width="5" stroke-linejoin="round" d="M11 8h30v12l7 10v92q0 10-10 10H14q-10 0-10-10V30l7-10Z"/><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8" d="M13 38v46"/></g>`;
const smallMaze = { g: 4, w: '1230212230221110' };
const mazeOpen = ({ g, w }, a, b) => Boolean(w[Math.min(a, b)] & (Math.abs(a - b) === 1 ? 1 : 2) && g);
export const scenes = {
  bottles: svg(240, 140, flask(24, [0, 0, 1]) + flask(94, [3, 3, 3]) + flask(164, [2, 5])),
  driveout: svg(240, 140, place(8, 6, 124, 62, car({ dx: 1, dy: 0, paint: 0, arrow: true })) + place(166, 8, 62, 124, car({ dx: 0, dy: -1, paint: 3, arrow: true })) + place(30, 74, 124, 62, car({ dx: -1, dy: 0, paint: 4, arrow: true }))),
  freecar: svg(240, 140, place(4, 36, 136, 68, rickshaw()) + place(154, 4, 66, 132, car({ dx: 0, dy: -1, paint: 0 }))),
  maze: svg(240, 140, `${place(50, 0, 140, 140, hedges(smallMaze, mazeOpen))}<g transform="translate(67 18) scale(1.7)">${rabbit()}</g><g transform="translate(172 122) scale(1.6)">${carrot()}</g>`),
  sudoku: svg(240, 140, [[52, 0, 1], [122, 0, 2], [52, 70, 3], [122, 70, 6]].map(([x, y, n]) => `<rect x="${x}" y="${y + 2}" width="66" height="66" rx="16" fill="#fff"/>${place(x + 7, y + 9, 52, 52, animal(n))}`).join('')),
};

// Things that move behind each screen.
const cloud = (n) => svg(200, 90, '<path fill="#fff" d="M45 85a30 30 0 0 1-3-60 45 45 0 0 1 83-8 34 34 0 0 1 38 68Z"/>', `cloud cloud-${n}`);
const hills = (n) => svg(400, 100, '<path d="M0 60Q60 10 130 45T270 35t130 20v45H0Z"/>', `hills hills-${n}`).replace('<svg ', '<svg preserveAspectRatio="none" ');
const sun = svg(200, 200, `<g class="rays">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 100 100)" d="M94 6h12l-3 28h-6Z"/>`).join('')}</g><circle cx="100" cy="100" r="54"/>`, 'sun');
const tower = (x, w, h) => `<path d="M${x} 200V${200 - h}h${w}v${h}Z"/><path class="panes" d="${[...Array(Math.floor((h - 20) / 22))].map((_, r) => [0.22, 0.58].map((f) => `M${x + w * f} ${212 - h + r * 22}h${w * 0.2}v10h${-w * 0.2}Z`).join('')).join('')}"/>`;
const city = svg(800, 200, [[0, 70, 90], [76, 54, 140], [136, 80, 70], [222, 60, 120], [288, 90, 84], [384, 56, 160], [446, 74, 100], [526, 60, 132], [592, 88, 76], [686, 56, 148], [748, 52, 96]].map((x) => tower(...x)).join(''), 'city').replace('<svg ', '<svg preserveAspectRatio="xMidYMax slice" ');
const butterfly = (n) => svg(60, 50, '<g class="wings"><path d="M29 25C10-4-4 12 6 24q-8 14 6 18 12 0 17-17ZM31 25C50-4 64 12 54 24q8 14-6 18-12 0-17-17Z"/></g><path stroke="#2a2440" stroke-width="4" stroke-linecap="round" d="M30 14v24"/>', `butterfly butterfly-${n}`);
const paw = (n) => svg(60, 60, '<ellipse cx="30" cy="40" rx="14" ry="12"/><circle cx="11" cy="26" r="6.5"/><circle cx="23" cy="14" r="7"/><circle cx="38" cy="14" r="7"/><circle cx="50" cy="26" r="6.5"/>', `paw paw-${n}`);
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i + 1)).join('');
const views = {
  home: `${sun}${many(3, cloud)}${hills(1)}<span class="driver">${rickshaw()}</span>${hills(2)}`,
  bottles: many(9, (n) => `<i class="bubble bubble-${n}"></i>`),
  driveout: `${many(3, cloud)}${city}`,
  freecar: `${sun}${city}`,
  maze: `${many(2, cloud)}${hills(1)}${hills(2)}${many(2, butterfly)}`,
  sudoku: many(6, paw),
};
export const scenery = (name) => `<div class="scenery" aria-hidden="true">${views[name]}</div>`;
