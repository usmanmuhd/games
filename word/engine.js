// Word Guess rules. No page code in here.
import { ANSWERS } from './words.js';

// Marks each letter: 2 right place, 1 elsewhere in the word, 0 not in it. Repeated letters are only counted as often as they appear.
export function mark(guess, answer) {
  const out = Array(5).fill(0), left = {};
  for (let i = 0; i < 5; i++) if (guess[i] === answer[i]) out[i] = 2; else left[answer[i]] = (left[answer[i]] || 0) + 1;
  for (let i = 0; i < 5; i++) if (!out[i] && left[guess[i]]) { out[i] = 1; left[guess[i]]-- }
  return out;
}
// Day 1 is 27 December 2026, in the player's own time zone, so everyone gets the same word on the same date.
export const dayNumber = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 27)) / 864e5) + 1;

// The answers in a fixed shuffled order, so no word repeats until all have been used.
const order = ANSWERS.map((_, i) => i);
{ let s = 20261227; const next = () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((s ^ s >>> 13) >>> 0) / 2 ** 32 };
  for (let i = order.length; i-- > 1;) { const j = next() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]] } }
export const daily = day => ANSWERS[order[((day - 1) % order.length + order.length) % order.length]];
export const random = not => { for (;;) { const w = ANSWERS[Math.random() * ANSWERS.length | 0]; if (w !== not) return w } };
