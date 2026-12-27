import { slide, spawn, stuck } from './engine.js';
import { load, save } from '/shared/shell.js';

const $ = id => document.getElementById(id), board = $('board'), UNDOS = 3;
const COLOURS = { 2: ['light-dark(#f8faf6,#cfe0d6)'], 4: ['light-dark(#dcefe4,#a9cfbc)'], 8: ['#7dbb9f'], 16: ['#4c9c7c', '#06120e'], 32: ['#2c7a5e', '#fff'], 64: ['#1f5f4a', '#fff'], 128: ['#ffd9a0'], 256: ['#ffbd6b'], 512: ['#ff9a52'], 1024: ['#f9743a'], 2048: ['#f0512d'] };
let best = load('2048:best') || 0, game, tiles = [], shown = 0;
const put = (el, i) => { el.style.setProperty('--x', i % 4); el.style.setProperty('--y', i / 4 | 0) };
const say = t => { $('say').textContent = t };
for (let i = 0; i < 16; i++) { const s = board.appendChild(document.createElement('div')); s.className = 'slot'; put(s, i) }

function face(el, v) {
  const [b, c] = COLOURS[v] || ['#a92c0d', '#fff'];
  el.innerHTML = `<b>${v}</b>`; el.style.setProperty('--b', b); c ? el.style.setProperty('--c', c) : el.style.removeProperty('--c');
  el.style.setProperty('--f', [, 10, 10, 8.4, 6.8, 5.6][Math.min(5, String(v).length)] + 'cqw');
}
function add(i, v, kind = '') { const el = document.createElement('div'); el.className = 'tile ' + kind; put(el, i); face(el, v); board.append(el); tiles[i] = el }
function redraw() { board.querySelectorAll('.tile').forEach(t => t.remove()); tiles = []; game.board.forEach((v, i) => v && add(i, v)); status() }
function status() {
  best = Math.max(best, game.score); save('2048:best', best);
  $('score').textContent = game.score.toLocaleString(); $('best').textContent = best.toLocaleString(); $('top').textContent = Math.max(...game.board);
  $('undo').disabled = !game.past.length || !game.undos; $('undo').lastElementChild.textContent = `Undo (${game.undos} left)`;
  const over = stuck(game.board);
  save('2048:game', over && !game.undos ? null : game);
  save('2048:summary', over ? `Best: ${best.toLocaleString()} points` : `Continue: ${game.score.toLocaleString()} points`);
}
function move(way) {
  if (!game || document.querySelector('dialog[open]')) return;
  const s = slide(game.board, way);
  if (!s.moved) return;
  game.past = [...game.past, { board: game.board, score: game.score }].slice(-UNDOS);
  const won = !game.won && s.board.includes(2048), next = [];
  for (const { from, to, merge } of s.steps) {
    const el = tiles[from]; put(el, to); el.classList.remove('born', 'grow');
    if (merge) {
      const under = next[to], v = s.board[to]; under.classList.add('under');
      setTimeout(() => { under.remove(); face(el, v); el.classList.add('grow') }, 110);
    }
    next[to] = el;
  }
  tiles = next; game.board = s.board; game.score += s.gained; game.won ||= won;
  const at = spawn(game.board); add(at, game.board[at], 'born');
  say(''); status();
  if (won) end('You made 2048', 'Keep going to see how high you can get.', true);
  else if (stuck(game.board)) end('No moves left', game.score === best && best ? 'That’s your best score.' : `Your best is ${best.toLocaleString()}.`, false);
}
function end(title, more, won) {
  $('end-title').textContent = title; $('end-score').textContent = game.score.toLocaleString(); $('end-more').textContent = more;
  $('on').hidden = !won; $('back').hidden = won || !game.undos || !game.past.length;
  const id = ++shown; setTimeout(() => { if (id === shown) $('end').showModal() }, 700);
}
function undo() {
  if (!game.past.length || !game.undos) return;
  shown++; $('end').close(); Object.assign(game, game.past.pop()); game.undos--; if (!game.board.includes(2048) && Math.max(...game.board) < 2048) game.won = false;
  redraw(); say('Last move undone.');
}
function start() {
  shown++; $('start').close(); $('end').close();
  game = { v: 1, board: Array(16).fill(0), score: 0, won: false, undos: UNDOS, past: [] };
  spawn(game.board); spawn(game.board); redraw(); say('Join matching tiles to reach 2048.');
}

const WAYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (WAYS[e.key]) { e.preventDefault(); move(WAYS[e.key]) } else if (e.key === 'u' || e.key === 'U') undo();
});
// A swipe counts as soon as it is long enough, so there is no wait for the finger to lift.
let from = null;
board.addEventListener('pointerdown', e => { if (e.isPrimary) { from = [e.clientX, e.clientY]; board.setPointerCapture(e.pointerId) } });
board.addEventListener('pointermove', e => {
  if (!from || !e.isPrimary) return;
  const x = e.clientX - from[0], y = e.clientY - from[1];
  if (Math.max(Math.abs(x), Math.abs(y)) < 24) return;
  from = null; move(Math.abs(x) > Math.abs(y) ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up');
});
for (const t of ['pointerup', 'pointercancel']) board.addEventListener(t, () => { from = null });
$('undo').onclick = $('back').onclick = undo;
$('new').onclick = () => game.score && !stuck(game.board) ? $('start').showModal() : start();
$('fresh').onclick = $('again').onclick = start; $('keep').onclick = () => $('start').close(); $('on').onclick = () => $('end').close();

const saved = load('2048:game');
if (saved?.v === 1 && saved.board?.length === 16) {
  game = saved; redraw();
  if (stuck(game.board)) end('No moves left', `Your best is ${best.toLocaleString()}.`, false); else if (game.score) say('Welcome back. Your game is where you left it.');
} else start();
