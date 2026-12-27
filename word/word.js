import { mark, daily, dayNumber, random } from './engine.js';
import { isWord } from './words.js';
import { load, save } from '/shared/shell.js';

const $ = id => document.getElementById(id), board = $('board'), ROWS = 6;
const stats = load('word:stats') || { played: 0, won: 0, streak: 0, best: 0, last: 0, spread: [0, 0, 0, 0, 0, 0] };
const PRAISE = ['First try. Incredible.', 'Brilliant.', 'Great work.', 'Well done.', 'Nicely solved.', 'Just in time.'];
let mode = 'daily', game, typing = '', busy = false, timer = 0;
const say = t => { $('say').textContent = t };
const won = () => game.guesses.at(-1) === game.answer, over = () => won() || game.guesses.length === ROWS;
for (let r = 0; r < ROWS; r++) { const row = board.appendChild(document.createElement('div')); row.setAttribute('role', 'img'); for (let c = 0; c < 5; c++) { const b = row.appendChild(document.createElement('div')); b.className = 'box'; b.style.setProperty('--n', c) } }

function draw(turn) {
  [...board.children].forEach((row, r) => {
    const word = game.guesses[r], marks = word && mark(word, game.answer), now = !word && r === game.guesses.length ? typing : '';
    row.classList.remove('shake');
    [...row.children].forEach((b, c) => {
      b.textContent = (word || now)[c] || '';
      b.className = 'box' + (word ? ` m${marks[c]}${turn === r ? ' turn' : ''}` : now[c] ? ' full' : '');
    });
    row.setAttribute('aria-label', word ? `Guess ${r + 1}: ${[...word].map((l, c) => `${l} ${['not in the word', 'somewhere else', 'right'][marks[c]]}`).join(', ')}` : now ? `Typing: ${[...now].join(' ')}` : `Guess ${r + 1}, empty`);
  });
  $('daily').setAttribute('aria-pressed', mode === 'daily'); $('random').setAttribute('aria-pressed', mode === 'random');
}
function keyboard() {
  const seen = {};
  for (const g of game.guesses) mark(g, game.answer).forEach((m, i) => { seen[g[i]] = Math.max(seen[g[i]] ?? 0, m) });
  for (const b of $('keys').querySelectorAll('button')) {
    const k = b.dataset.k, m = seen[k]; b.classList.remove('m0', 'm1', 'm2');
    if (k.length === 1) { if (m !== undefined) b.classList.add('m' + m); b.setAttribute('aria-label', k + (m === undefined ? '' : ', ' + ['not in the word', 'in the word', 'right place'][m])) }
  }
  const end = over(); $('after').hidden = !end; $('keys').hidden = end;
  $('results').textContent = mode === 'daily' ? 'See results' : 'Another word'; $('next').hidden = mode !== 'daily';
}
function keep() {
  save('word:' + mode, game);
  const d = load('word:daily'), today = dayNumber();
  save('word:summary', d?.day === today && (d.guesses.at(-1) === d.answer || d.guesses.length === ROWS) ? `Today’s word done. Streak: ${stats.streak}` : null);
}
function open(which, fresh) {
  clearTimeout(timer); busy = false; mode = which; typing = '';
  const saved = load('word:' + which), day = dayNumber();
  if (which === 'daily') game = saved?.day === day ? saved : { day, answer: daily(day), guesses: [] };
  else game = saved?.answer && !fresh ? saved : { answer: random(saved?.answer), guesses: [] };
  if (which === 'random' && fresh) keep();
  draw(); keyboard();
  say(over() ? ending() : game.guesses.length ? 'Welcome back. Carry on where you left off.' : which === 'daily' ? 'Everyone gets the same word today.' : 'Guess the five-letter word.');
}
const ending = () => won() ? PRAISE[game.guesses.length - 1] : `The word was ${game.answer.toUpperCase()}.`;

function press(k) {
  if (busy || over() || document.querySelector('dialog[open]')) return;
  if (mode === 'daily' && game.day !== dayNumber()) return open('daily');
  const row = board.children[game.guesses.length];
  if (k === 'Enter') return guess(row);
  if (k === 'Backspace') typing = typing.slice(0, -1);
  else if (typing.length < 5) typing += k; else return;
  say(''); draw(); if (k.length === 1) row.children[typing.length - 1].classList.add('typed');
}
function guess(row) {
  const no = t => { say(t); void row.offsetWidth; row.classList.add('shake') };
  row.classList.remove('shake');
  if (typing.length < 5) return no('Five letters needed.');
  if (!isWord(typing)) return no('That’s not in the word list.');
  if (game.guesses.includes(typing)) return no('You’ve already tried that.');
  const r = game.guesses.length; game.guesses.push(typing); typing = ''; busy = true;
  if (over() && mode === 'daily') {
    stats.played++; if (won()) { stats.won++; stats.spread[r]++; stats.streak = stats.last === game.day - 1 ? stats.streak + 1 : 1; stats.last = game.day; stats.best = Math.max(stats.best, stats.streak) } else stats.streak = 0;
    save('word:stats', stats);
  }
  keep(); draw(r);
  timer = setTimeout(() => {
    busy = false; keyboard();
    if (!over()) return;
    say(ending()); if (won()) [...row.children].forEach(b => { b.classList.remove('turn'); b.classList.add('hop') });
    if (mode === 'daily') timer = setTimeout(results, 1200);
  }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1450);
}
function results() {
  $('end-title').textContent = won() ? `Solved in ${game.guesses.length}` : 'Not this time';
  $('end-more').textContent = `${won() ? '' : ending() + ' '}The next daily word arrives at midnight.`;
  $('stats').innerHTML = [['Played', stats.played], ['Won', Math.round(stats.won / stats.played * 100) + '%'], ['Streak', stats.streak], ['Best', stats.best]].map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('');
  const most = Math.max(1, ...stats.spread);
  $('spread').innerHTML = stats.spread.map((n, i) => `<li${won() && i === game.guesses.length - 1 ? ' class="now"' : ''}><span>${i + 1}</span><i style="width:${n / most * 100}%">${n}</i></li>`).join('');
  $('share').textContent = 'Share result'; $('end').showModal();
}
// Shares the pattern of colours only, never the word.
async function share() {
  const text = `Word Guess ${game.day}: ${won() ? game.guesses.length : 'X'}/${ROWS}\n${game.guesses.map(g => mark(g, game.answer).map(m => ['⬜', '🟡', '🟩'][m]).join('')).join('\n')}\nhttps://games.usmanmuhd.dev/word/`;
  try {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) return await navigator.share({ text });
    await navigator.clipboard.writeText(text); $('share').textContent = 'Copied';
  } catch (e) { if (e.name !== 'AbortError') $('share').textContent = 'Couldn’t copy' }
}

$('keys').onclick = e => { const b = e.target.closest('button'); if (b) press(b.dataset.k) };
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  // Enter still works on a focused button, except the letter keys, where it submits the guess.
  if (k === 'Enter' && e.target.closest?.('button,a') && !e.target.closest('#keys')) return;
  if (/^[a-z]$/.test(k) || k === 'Enter' || k === 'Backspace') { e.preventDefault(); press(k) }
});
$('daily').onclick = () => open('daily'); $('random').onclick = () => open('random', mode === 'random' && over());
$('results').onclick = () => mode === 'daily' ? results() : open('random', true);
$('next').onclick = $('another').onclick = () => { $('end').close(); const r = load('word:random'); open('random', !r || r.guesses.at(-1) === r.answer || r.guesses.length === ROWS) };
$('share').onclick = share; $('close').onclick = () => $('end').close();
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'daily' && game.day !== dayNumber()) { $('end').close(); open('daily') } });
open('daily');
