// Water Sort rules, puzzle maker and solver. A tube is a list of colour numbers from the bottom up. No page code in here.
export const SIZE = 4;
export const LEVELS = {
  easy: { name: 'Easy', about: 'A gentle start', colours: 5 },
  medium: { name: 'Medium', about: 'A little planning', colours: 7 },
  hard: { name: 'Hard', about: 'Think a few pours ahead', colours: 9 },
  expert: { name: 'Expert', about: 'Every colour at once', colours: 12 },
};
export const full = t => t.length === SIZE && t.every(c => c === t[0]);
export const solved = tubes => tubes.every(t => !t.length || full(t));
export function run(t) { let n = 0; while (n < t.length && t[t.length - 1 - n] === t.at(-1)) n++; return n }

// How many units would pour from one tube to another, or 0 if they can't.
export function fits(tubes, from, to) {
  const a = tubes[from], b = tubes[to];
  if (from === to || !a.length || b.length === SIZE || full(a) || b.length && b.at(-1) !== a.at(-1)) return 0;
  return Math.min(run(a), SIZE - b.length);
}
export function pour(tubes, from, to, n = fits(tubes, from, to)) {
  return tubes.map((t, i) => i === from ? t.slice(0, t.length - n) : i === to ? [...t, ...tubes[from].slice(-n)] : t);
}
// Pours that change something. Moving a whole colour between empty tubes doesn't.
function useful(tubes) {
  const out = [], empty = tubes.findIndex(t => !t.length);
  tubes.forEach((a, from) => {
    if (!a.length || full(a)) return;
    const r = run(a);
    tubes.forEach((b, to) => {
      const n = fits(tubes, from, to);
      if (!n) return;
      if (!b.length) { if (to === empty && r < a.length) out.push([from, to, 0]) }
      else out.push([from, to, n === r ? (b.length + n === SIZE ? 3 : 2) : -1]);
    });
  });
  return out.sort((x, y) => y[2] - x[2]);
}
export const stuck = tubes => !solved(tubes) && !useful(tubes).length;

// Finds a list of pours that finishes the puzzle. null means there is none, undefined that it took too long to tell.
export function solve(tubes, limit = 60000) {
  const key = t => t.map(x => x.join()).sort().join('|'), seen = new Set([key(tubes)]), path = [], stack = [[tubes, useful(tubes), 0]];
  if (solved(tubes)) return [];
  while (stack.length) {
    const top = stack.at(-1), move = top[1][top[2]++];
    if (!move) { stack.pop(); path.pop(); continue }
    const next = pour(top[0], move[0], move[1]), k = key(next);
    if (seen.has(k)) continue;
    if (seen.size >= limit) return undefined;
    seen.add(k); path.push([move[0], move[1]]);
    if (solved(next)) return path;
    stack.push([next, useful(next), 0]);
  }
  return null;
}
export function generate(level) {
  const { colours } = LEVELS[level];
  for (;;) {
    const all = Array.from({ length: colours * SIZE }, (_, i) => i / SIZE | 0);
    for (let i = all.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [all[i], all[j]] = [all[j], all[i]] }
    const tubes = Array.from({ length: colours + 2 }, (_, i) => all.slice(i * SIZE, i * SIZE + SIZE));
    if (!tubes.some(t => t.length && run(t) > 2) && solve(tubes)) return tubes;
  }
}
