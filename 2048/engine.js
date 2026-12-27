// 2048 rules on a list of 16 numbers, with 0 for empty. No page code in here.
const LINES = {
  left: [0, 4, 8, 12].map(i => [i, i + 1, i + 2, i + 3]), right: [0, 4, 8, 12].map(i => [i + 3, i + 2, i + 1, i]),
  up: [0, 1, 2, 3].map(i => [i, i + 4, i + 8, i + 12]), down: [0, 1, 2, 3].map(i => [i + 12, i + 8, i + 4, i]),
};
// Slides everything one way. `steps` says where each tile went and whether it merged into the one already there.
export function slide(board, way) {
  const next = Array(16).fill(0), steps = []; let gained = 0, moved = false;
  for (const line of LINES[way]) {
    let k = 0, last = 0;
    for (const from of line) {
      const v = board[from];
      if (!v) continue;
      const merge = v === last, to = merge ? line[k - 1] : line[k++];
      next[to] = merge ? v * 2 : v; if (merge) gained += v * 2;
      last = merge ? 0 : v;
      steps.push({ from, to, merge }); moved ||= from !== to;
    }
  }
  return { board: next, steps, gained, moved };
}
// Adds a 2, or a 4 one time in ten, to an empty cell. Returns where it went.
export function spawn(board) {
  const empty = board.flatMap((v, i) => v ? [] : i), at = empty[Math.random() * empty.length | 0];
  if (at !== undefined) board[at] = Math.random() < .9 ? 2 : 4;
  return at;
}
export const stuck = board => Object.keys(LINES).every(way => !slide(board, way).moved);
