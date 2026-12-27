// Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, generate, countSolutions, grade, nextStep, unitsOf } from '../sudoku/engine.js';

const COUNT = +process.env.COUNT || 25;
for (const level of Object.keys(LEVELS)) test(`${level} puzzles`, () => {
  const ms = [], clues = [];
  for (let n = 0; n < COUNT; n++) {
    const t = performance.now(), { puzzle, solution } = generate(level);
    ms.push(performance.now() - t); clues.push(puzzle.filter(Boolean).length);
    assert.equal(countSolutions(puzzle), 1, 'has one solution');
    assert.equal(grade(puzzle), LEVELS[level].tier, 'has the right difficulty');
    solution.forEach((v, i) => unitsOf[i].forEach(u => assert.equal(new Set(u.map(j => solution[j])).size, 9)));
    puzzle.forEach((v, i) => assert.ok(!v || v === solution[i]));
    // Following the hints alone must finish the puzzle, and every hint must be right.
    const g = [...puzzle];
    while (g.includes(0)) { const s = nextStep(g); assert.ok(s, 'has a next step'); assert.equal(s.value, solution[s.cell]); assert.equal(g[s.cell], 0); g[s.cell] = s.value }
  }
  ms.sort((a, b) => a - b);
  console.log(level, 'clues', Math.min(...clues), '-', Math.max(...clues), 'ms median', ms[COUNT >> 1].toFixed(0), 'max', ms.at(-1).toFixed(0));
});
test('a grid with two solutions is spotted', () => assert.equal(countSolutions(Array(81).fill(0)), 2));
