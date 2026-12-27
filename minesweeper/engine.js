// Minesweeper boards that never need a guess, and the reasoning behind each hint. No page code in here.
export const LEVELS = {
  easy: { name: 'Easy', about: 'A gentle start', w: 8, h: 10, mines: 10 },
  medium: { name: 'Medium', about: 'A bigger board', w: 10, h: 13, mines: 22 },
  hard: { name: 'Hard', about: 'More mines, closer together', w: 11, h: 15, mines: 32 },
  expert: { name: 'Expert', about: 'The largest board', w: 11, h: 21, mines: 48 },
};
const around = {};
export function neighbours(w, h) {
  return around[`${w}x${h}`] ||= Array.from({ length: w * h }, (_, i) => {
    const x = i % w, y = i / w | 0, out = [];
    for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++)
      if ((dx || dy) && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) out.push(i + dy * w + dx);
    return out;
  });
}
export const numbers = (mines, near) => near.map(n => n.filter(j => mines[j]).length);

// Opens a cell, and everything around it when it touches no mines. Flagged cells stay closed.
export function openFrom(cell, open, nums, near, flags = []) {
  const todo = [cell], opened = [];
  while (todo.length) {
    const i = todo.pop();
    if (open[i] || flags[i]) continue;
    open[i] = 1; opened.push(i);
    if (!nums[i]) todo.push(...near[i]);
  }
  return opened;
}

// One deduction from the open numbers. `known` marks cells already worked out: 1 safe, 2 mine.
function deduce(open, nums, near, known, total) {
  const facts = [];
  for (let i = 0; i < open.length; i++) if (open[i] && nums[i]) {
    const cells = []; let need = nums[i];
    for (const j of near[i]) if (!open[j]) { if (known[j] === 2) need--; else if (!known[j]) cells.push(j) }
    if (!cells.length) continue;
    if (!need) return { safe: cells, mines: [], why: 'number', from: [i] };
    if (need === cells.length) return { safe: [], mines: cells, why: 'number', from: [i] };
    facts.push({ i, cells, need });
  }
  for (const a of facts) for (const b of facts) if (a !== b && a.need >= b.need) {
    const only = a.cells.filter(c => !b.cells.includes(c));
    if (only.length === a.cells.length || a.need - b.need !== only.length) continue;
    const safe = b.cells.filter(c => !a.cells.includes(c));
    if (only.length || safe.length) return { safe, mines: only, why: 'pair', from: [a.i, b.i] };
  }
  const rest = []; let left = total;
  for (let i = 0; i < open.length; i++) if (!open[i]) { if (known[i] === 2) left--; else if (!known[i]) rest.push(i) }
  if (rest.length && !left) return { safe: rest, mines: [], why: 'count', from: [] };
  if (rest.length && left === rest.length) return { safe: [], mines: rest, why: 'count', from: [] };
  return null;
}

export function solvable(mines, first, near) {
  const nums = numbers(mines, near), open = mines.map(() => 0), known = mines.map(() => 0), total = mines.filter(Boolean).length;
  openFrom(first, open, nums, near);
  let left = mines.length - total - open.filter(Boolean).length;
  while (left) {
    const d = deduce(open, nums, near, known, total);
    if (!d) return false;
    d.mines.forEach(i => { known[i] = 2 });
    d.safe.forEach(i => { left -= openFrom(i, open, nums, near).length });
  }
  return true;
}

// A cell that is certainly safe, with the numbers that prove it.
export function hint(open, nums, near, total) {
  const known = open.map(() => 0);
  for (let d; d = deduce(open, nums, near, known, total);) {
    if (d.safe.length) return { cell: d.safe[0], why: d.why, from: d.from };
    d.mines.forEach(i => { known[i] = 2 });
  }
  return null;
}

// The first cell and everything around it are always clear.
export function generate(level, first) {
  const { w, h, mines: count } = LEVELS[level], near = neighbours(w, h), clear = new Set([first, ...near[first]]);
  const free = Array.from({ length: w * h }, (_, i) => i).filter(i => !clear.has(i));
  for (;;) {
    for (let i = 0; i < count; i++) { const j = i + (Math.random() * (free.length - i) | 0); [free[i], free[j]] = [free[j], free[i]] }
    const mines = Array(w * h).fill(0);
    for (let i = 0; i < count; i++) mines[free[i]] = 1;
    if (solvable(mines, first, near)) return mines;
  }
}
