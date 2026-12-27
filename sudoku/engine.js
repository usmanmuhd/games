// Sudoku puzzles: making them, grading them and explaining the next step. No page code in here.
const range = n => [...Array(n).keys()];
export const rowOf = i => i / 9 | 0, colOf = i => i % 9, boxOf = i => (i / 27 | 0) * 3 + (i % 9 / 3 | 0);
const units = [rowOf, colOf, boxOf].flatMap(of => range(9).map(n => range(81).filter(i => of(i) === n)));
export const unitsOf = range(81).map(i => units.filter(u => u.includes(i)));
export const peers = range(81).map(i => [...new Set(unitsOf[i].flat())].filter(j => j !== i));
const ALL = 0x1ff, bits = range(512).map(m => range(9).filter(d => m >> d & 1));
const shuffle = a => { for (let i = a.length; i-- > 1;) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a };

const candidates = grid => grid.map((v, i) => v ? 0 : peers[i].reduce((m, j) => grid[j] ? m & ~(1 << grid[j] - 1) : m, ALL));

// Counts solutions up to `limit`. The last one found is left in `grid` when keep is true.
function search(grid, limit, keep) {
  const r = Array(9).fill(ALL), c = Array(9).fill(ALL), b = Array(9).fill(ALL);
  grid.forEach((v, i) => { if (v) { const k = ~(1 << v - 1); r[rowOf(i)] &= k; c[colOf(i)] &= k; b[boxOf(i)] &= k } });
  let found = 0;
  (function go() {
    let at = -1, opts = 0, least = 10;
    for (let i = 0; i < 81; i++) if (!grid[i]) {
      const m = r[rowOf(i)] & c[colOf(i)] & b[boxOf(i)], n = bits[m].length;
      if (n < least) { at = i; opts = m; least = n; if (n < 2) break }
    }
    if (at < 0) return ++found >= limit;
    if (!least) return false;
    const R = rowOf(at), C = colOf(at), B = boxOf(at);
    for (const d of keep ? shuffle([...bits[opts]]) : bits[opts]) {
      const k = 1 << d;
      grid[at] = d + 1; r[R] ^= k; c[C] ^= k; b[B] ^= k;
      if (go()) { if (!keep) grid[at] = 0; return true }
      grid[at] = 0; r[R] ^= k; c[C] ^= k; b[B] ^= k;
    }
    return false;
  })();
  return found;
}
export const countSolutions = (grid, limit = 2) => search([...grid], limit, false);

// The simplest number that logic can place: one place left in a box, row or column, or one number left for a cell.
const KINDS = ['row', 'column', 'box'];
function single(cand) {
  for (const k of [2, 0, 1]) for (const u of units.slice(k * 9, k * 9 + 9)) {
    let once = 0, more = 0;
    for (const i of u) { more |= once & cand[i]; once |= cand[i] }
    const only = once & ~more;
    if (only) { const d = bits[only][0]; return { cell: u.find(i => cand[i] >> d & 1), value: d + 1, kind: KINDS[k] } }
  }
  const cell = cand.findIndex(m => bits[m].length === 1);
  return cell < 0 ? null : { cell, value: bits[cand[cell]][0] + 1, kind: 'cell' };
}
const strike = (cand, cells, mask) => { let hit = false; for (const i of cells) if (cand[i] & mask) { cand[i] &= ~mask; hit = true } return hit };

// Numbers locked to one line of a box, and groups of `size` cells that share the same `size` numbers.
function locked(cand) {
  for (const u of units) for (let d = 0; d < 9; d++) {
    const at = u.filter(i => cand[i] >> d & 1);
    if (at.length < 2 || at.length > 3) continue;
    for (const v of unitsOf[at[0]]) if (v !== u && at.every(i => v.includes(i)) && strike(cand, v.filter(i => !at.includes(i)), 1 << d)) return true;
  }
  return false;
}
function groups(cand, size) {
  for (const u of units) {
    const open = u.filter(i => cand[i]);
    const pick = (from, chosen, mask) => {
      if (chosen.length === size) return bits[mask].length === size && strike(cand, open.filter(i => !chosen.includes(i)), mask);
      for (let k = from; k < open.length; k++) {
        const m = mask | cand[open[k]];
        if (bits[m].length <= size && pick(k + 1, [...chosen, open[k]], m)) return true;
      }
      return false;
    };
    if (open.length > size && pick(0, [], 0)) return true;
    // The same idea from the other side: `size` numbers that fit only `size` cells.
    if (size === 2) for (let a = 0; a < 8; a++) for (let b = a + 1; b < 9; b++) {
      const m = 1 << a | 1 << b, A = open.filter(i => cand[i] >> a & 1), B = open.filter(i => cand[i] >> b & 1);
      if (A.length === 2 && B.length === 2 && A[0] === B[0] && A[1] === B[1] && strike(cand, A, ALL & ~m)) return true;
    }
  }
  return false;
}
function xwing(cand) {
  for (const [along, across, start] of [[rowOf, colOf, 0], [colOf, rowOf, 9]]) for (let d = 0; d < 9; d++) {
    const two = units.slice(start, start + 9).map(u => u.filter(i => cand[i] >> d & 1)).filter(a => a.length === 2);
    for (const p of two) for (const q of two) if (p !== q && across(p[0]) === across(q[0]) && across(p[1]) === across(q[1])) {
      const cells = range(81).filter(i => [across(p[0]), across(p[1])].includes(across(i)) && ![along(p[0]), along(q[0])].includes(along(i)));
      if (strike(cand, cells, 1 << d)) return true;
    }
  }
  return false;
}
const RULES = [[2, locked], [2, c => groups(c, 2)], [3, c => groups(c, 3)], [3, xwing]];
const eliminate = (cand, max) => { for (const [tier, rule] of RULES) if (tier <= max && rule(cand)) return tier; return 0 };

// How hard a puzzle is to solve by logic: 1 singles, 2 pairs and locked numbers, 3 triples and X-wings, 0 not solvable with these.
export function grade(grid, max = 3) {
  const cand = candidates(grid);
  let left = grid.filter(v => !v).length, hardest = 1;
  while (left) {
    const s = single(cand);
    if (s) { cand[s.cell] = 0; strike(cand, peers[s.cell], 1 << s.value - 1); left--; continue }
    const t = eliminate(cand, max);
    if (!t) return 0;
    hardest = Math.max(hardest, t);
  }
  return hardest;
}

// The next cell a person could work out, and why. `grid` holds only correct numbers.
export function nextStep(grid) {
  const cand = candidates(grid);
  let deep = false, s;
  while (!(s = single(cand))) { if (!eliminate(cand, 3)) return null; deep = true }
  return { ...s, deep };
}

export const LEVELS = {
  easy: { name: 'Easy', about: 'A relaxed start', points: 10, clues: 40, tier: 1 },
  medium: { name: 'Medium', about: 'Fewer numbers to begin with', points: 20, clues: 31, tier: 1 },
  hard: { name: 'Hard', about: 'Needs pairs and elimination', points: 30, clues: 26, tier: 2 },
  expert: { name: 'Expert', about: 'Needs advanced techniques', points: 40, clues: 22, tier: 3 },
};

// Every puzzle has one solution and can be solved by logic alone, at the level's difficulty.
export function generate(level) {
  const { clues, tier } = LEVELS[level];
  for (;;) {
    const solution = Array(81).fill(0);
    search(solution, 1, true);
    const puzzle = [...solution];
    let n = 81;
    for (const i of shuffle(range(81))) {
      const j = tier < 3 ? 80 - i : i;
      if (!puzzle[i] || n - (i === j ? 1 : 2) < clues && tier < 3 || n <= clues) continue;
      puzzle[i] = puzzle[j] = 0;
      if (countSolutions(puzzle) === 1) n -= i === j ? 1 : 2;
      else { puzzle[i] = solution[i]; puzzle[j] = solution[j] }
    }
    if ((tier > 1 || n <= clues + 1) && grade(puzzle) === tier) return { puzzle, solution };
  }
}
