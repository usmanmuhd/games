import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, SIZE, generate, solve, solved, stuck, fits, pour } from '../water/engine.js';
const COUNT = +process.env.COUNT || 40;

test('pouring', () => {
  const t = [[0, 1, 1], [2, 1], [], [3, 3, 3, 3], [1, 1, 1]];
  assert.equal(fits(t, 0, 1), 2); assert.equal(fits(t, 0, 4), 1); assert.equal(fits(t, 1, 2), 1);
  assert.equal(fits(t, 3, 2), 0, 'finished tubes stay put'); assert.equal(fits(t, 2, 0), 0); assert.equal(fits(t, 0, 0), 0);
  assert.deepEqual(pour(t, 0, 4).slice(0, 1).concat(pour(t, 0, 4).slice(4)), [[0, 1], [1, 1, 1, 1]]);
  assert.ok(stuck([[0, 1, 0, 1], [1, 0, 1, 0]])); assert.equal(solve([[0, 1, 0, 1], [1, 0, 1, 0]]), null);
});
for (const level of Object.keys(LEVELS)) test(`${level} water puzzles can always be finished`, () => {
  const make = [], think = []; let dead = 0, unsure = 0, steps = 0;
  for (let g = 0; g < COUNT; g++) {
    let t = performance.now(); const tubes = generate(level); make.push(performance.now() - t);
    const { colours } = LEVELS[level]; assert.equal(tubes.length, colours + 2);
    for (let c = 0; c < colours; c++) assert.equal(tubes.flat().filter(x => x === c).length, SIZE);
    let s = tubes; const path = solve(s); steps += path.length;
    for (const [a, b] of path) { assert.ok(fits(s, a, b)); s = pour(s, a, b) }
    assert.ok(solved(s));
    // Play at random, then ask the solver from wherever that ends up.
    s = tubes;
    for (let i = 0; i < 12; i++) { const m = s.flatMap((_, a) => s.flatMap((_, b) => fits(s, a, b) ? [[a, b]] : [])); if (!m.length) break; s = pour(s, ...m[Math.random() * m.length | 0]) }
    t = performance.now(); const p = solve(s); think.push(performance.now() - t);
    if (p === null) dead++; else if (p === undefined) unsure++; else { for (const [a, b] of p) s = pour(s, a, b); assert.ok(solved(s)) }
  }
  console.log(level, 'make max', Math.max(...make).toFixed(0), 'ms, hint max', Math.max(...think).toFixed(0), 'ms, dead', dead, 'unsure', unsure, 'pours', (steps / COUNT).toFixed(0));
});
