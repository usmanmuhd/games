import test from 'node:test';
import assert from 'node:assert/strict';
import * as mines from '../minesweeper/engine.js';
import { slide, spawn, stuck } from '../2048/engine.js';
import { mark, daily, dayNumber } from '../word/engine.js';
import { ANSWERS, isWord } from '../word/words.js';

const COUNT = +process.env.COUNT || 40;
for (const level of Object.keys(mines.LEVELS)) test(`${level} minesweeper boards never need a guess`, () => {
  const { w, h, mines: count } = mines.LEVELS[level], near = mines.neighbours(w, h), ms = [];
  for (let n = 0; n < COUNT; n++) {
    const first = Math.random() * w * h | 0, t = performance.now(), board = mines.generate(level, first);
    ms.push(performance.now() - t);
    assert.equal(board.filter(Boolean).length, count);
    assert.ok([first, ...near[first]].every(i => !board[i]));
    // Follow hints, mixed with other safe moves, to the end. A hint must always exist and never be a mine.
    const nums = mines.numbers(board, near), open = board.map(() => 0);
    mines.openFrom(first, open, nums, near);
    while (open.some((o, i) => !o && !board[i])) {
      const s = mines.hint(open, nums, near, count);
      assert.ok(s, 'has a hint'); assert.ok(!board[s.cell] && !open[s.cell], 'hint is safe');
      mines.openFrom(s.cell, open, nums, near);
      const safe = open.flatMap((o, i) => !o && !board[i] ? i : []);
      if (safe.length && Math.random() < .3) mines.openFrom(safe[Math.random() * safe.length | 0], open, nums, near);
    }
  }
  ms.sort((a, b) => a - b); console.log(level, 'ms median', ms[COUNT >> 1].toFixed(0), 'max', ms.at(-1).toFixed(0));
});

const row = (...r) => slide([...r, ...Array(12).fill(0)], 'left');
test('2048 merging', () => {
  assert.deepEqual(row(2, 2, 2, 2).board.slice(0, 4), [4, 4, 0, 0]); assert.equal(row(2, 2, 2, 2).gained, 8);
  assert.deepEqual(row(4, 2, 2, 0).board.slice(0, 4), [4, 4, 0, 0]);
  assert.deepEqual(row(2, 0, 2, 4).board.slice(0, 4), [4, 4, 0, 0]);
  assert.deepEqual(slide([2, 2, 2, 0, ...Array(12).fill(0)], 'right').board.slice(0, 4), [0, 0, 2, 4]);
  assert.equal(row(2, 4, 8, 16).moved, false);
  assert.ok(stuck([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2])); assert.ok(!stuck([2, 2, ...Array(14).fill(4)]));
});
test('2048 games keep their total', () => {
  for (let g = 0; g < 50; g++) {
    let b = Array(16).fill(0); spawn(b); spawn(b);
    while (!stuck(b)) for (const way of ['left', 'down', 'right', 'up']) {
      const s = slide(b, way), sum = a => a.reduce((x, y) => x + y);
      assert.equal(sum(s.board), sum(b));
      if (s.moved) { b = s.board; assert.ok(spawn(b) >= 0); break }
    }
  }
});
test('word marking handles repeated letters', () => {
  assert.deepEqual(mark('apple', 'apple'), [2, 2, 2, 2, 2]);
  assert.deepEqual(mark('allow', 'level'), [0, 1, 1, 0, 0]);
  assert.deepEqual(mark('eerie', 'level'), [1, 2, 0, 0, 0]);
  assert.deepEqual(mark('speed', 'erase'), [1, 0, 1, 1, 0]);
});
test('daily words', () => {
  assert.equal(dayNumber(new Date(2026, 11, 27, 23, 59)), 1); assert.equal(dayNumber(new Date(2026, 11, 28)), 2); assert.equal(dayNumber(new Date(2027, 6, 1)), 187);
  assert.equal(new Set(ANSWERS.map((_, i) => daily(i + 1))).size, ANSWERS.length);
  assert.ok(ANSWERS.every(w => /^[a-z]{5}$/.test(w) && isWord(w))); assert.ok(isWord('cakes') && isWord('hoped') && !isWord('zzzzz'));
});
