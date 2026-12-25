// Keeps a copy of the whole app, so it opens without the internet after the first visit.
// VERSION changes with the files. Run "npm run stamp" after any change; a test checks it.
const VERSION = '71abe33e5470';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'art.js', 'text.js', 'levels.js', 'sound.js',
  'levels/bottles.js', 'levels/driveout.js', 'levels/freecar.js', 'levels/maze.js', 'levels/sudoku.js',
  'games/solve.js', 'games/bottles.js', 'games/driveout.js', 'games/freecar.js', 'games/maze.js', 'games/sudoku.js',
  'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const PREFIX = 'chhoti-paheli-', CACHE = PREFIX + VERSION;

self.addEventListener('install', (e) => {
  // All or nothing: a half-finished download is thrown away and tried again on the next visit.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

// A new version takes over once the app is closed, so files from two versions never mix.
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Other projects can share this web address, so remove only our own old copies.
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
