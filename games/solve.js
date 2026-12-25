// Finds the shortest list of moves, or null if there is no way.
// next(state) returns [move, newState] pairs. least(state) may give a number of moves that
// is never too high; it makes the search look at promising states first.
export function solve(start, next, solved, key, { limit = Infinity, least = () => 0 } = {}) {
  const best = new Map([[key(start), 0]]);
  const queue = []; // queue[n]: states whose whole solution needs at least n moves
  const add = (step) => (queue[step.count + least(step.state)] ??= []).push(step);
  add({ state: start, count: 0 });
  for (let n = 0; n < queue.length; n++) {
    while (queue[n]?.length) {
      const from = queue[n].pop();
      if (best.get(key(from.state)) < from.count) continue;
      if (solved(from.state)) {
        const moves = [];
        for (let s = from; s.from; s = s.from) moves.unshift(s.move);
        return moves;
      }
      for (const [move, state] of next(from.state)) {
        const k = key(state), count = from.count + 1;
        if (best.has(k) && best.get(k) <= count) continue;
        if (best.size >= limit) return null;
        best.set(k, count);
        add({ state, move, from, count });
      }
    }
  }
  return null;
}
