// Writes a fingerprint of the app's files into sw.js, so devices know when to fetch a new copy.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (f) => new URL(`../${f}`, import.meta.url);
export const source = () => readFileSync(at('sw.js'), 'utf8');
export const files = () => [...source().match(/FILES = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './');

export function stamped() {
  const hash = createHash('sha256');
  // Line endings are ignored: Git may change them between computers.
  const add = (name, bytes) => hash.update(name).update(name.endsWith('.png') ? bytes : bytes.toString('utf8').replaceAll('\r\n', '\n'));
  for (const f of files()) add(f, readFileSync(at(f)));
  add('sw.js', Buffer.from(source().replace(/VERSION = '[^']*'/, '')));
  return source().replace(/VERSION = '[^']*'/, `VERSION = '${hash.digest('hex').slice(0, 12)}'`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(at('sw.js'), stamped());
