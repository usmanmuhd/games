import { LEVELS, nextStep, peers, unitsOf, rowOf, colOf, boxOf } from './engine.js';
import { load, save, clock } from '/shared/shell.js';

const $ = id => document.getElementById(id), board = $('board'), pad = $('pad');
const best = load('sudoku:best') || {};
let game = null, sel = 0, noting = false, job = 0;
const correct = i => game.vals[i] === game.solution[i];
const points = () => LEVELS[game.level].points, half = () => points() / 2;
const signed = n => (n < 0 ? '−' : '') + Math.abs(n);

/* ---------- Building the page ---------- */
const cells = [];
for (let r = 0; r < 9; r++) {
  const row = board.appendChild(document.createElement('div')); row.setAttribute('role', 'row');
  for (let c = 0; c < 9; c++) {
    const b = row.appendChild(document.createElement('button')), i = r * 9 + c;
    b.type = 'button'; b.className = 'cell'; b.setAttribute('role', 'gridcell'); b.tabIndex = -1;
    b.onclick = () => pick(i);
    cells.push(b);
  }
}
for (let n = 1; n <= 9; n++) { const b = pad.appendChild(document.createElement('button')); b.type = 'button'; b.onclick = () => enter(n) }

/* ---------- Drawing ---------- */
function draw() {
  if (!game) return;
  const at = game.vals[sel], h = game.hint, unit = h && h.kind !== 'cell' && { row: rowOf, column: colOf, box: boxOf }[h.kind];
  cells.forEach((b, i) => {
    const v = game.vals[i], given = game.puzzle[i], bad = v && !correct(i), notes = game.notes[i];
    b.classList.toggle('mine', !!v && !given); b.classList.toggle('bad', !!bad);
    b.classList.toggle('near', peers[sel].includes(i)); b.classList.toggle('same', !!v && v === at && i !== sel);
    b.classList.toggle('unit', !!unit && unit(i) === unit(h.cell)); b.classList.toggle('hint', !!h && h.cell === i);
    b.classList.toggle('sel', i === sel && h?.cell !== i);
    b.tabIndex = i === sel ? 0 : -1; b.setAttribute('aria-selected', i === sel);
    const html = v ? `<span>${v}</span>` : notes ? `<span class="marks">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<i style="font-style:normal">${notes >> n & 1 ? n === at ? `<b>${n}</b>` : n : ''}</i>`).join('')}</span>` : '';
    if (b.innerHTML !== html) b.innerHTML = html;
    const list = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => notes >> n & 1).join(', ');
    b.setAttribute('aria-label', `Row ${rowOf(i) + 1}, column ${colOf(i) + 1}, ${v ? v + (bad ? ', wrong' : given ? ', given' : '') : list ? 'notes ' + list : 'empty'}`);
  });
  [...pad.children].forEach((b, k) => {
    const left = 9 - game.vals.filter((v, i) => v === k + 1 && correct(i)).length;
    b.innerHTML = `${k + 1}<small>${left || ''}</small>`; b.disabled = !left || game.done;
    b.setAttribute('aria-label', `${noting ? 'Note ' : ''}${k + 1}, ${left} left`);
  });
  $('score').textContent = signed(game.score); $('wrong').textContent = game.wrong; $('time').textContent = clock(game.secs);
  $('level').textContent = LEVELS[game.level].name; $('new').setAttribute('aria-label', `${LEVELS[game.level].name}. New game`);
  $('notes').setAttribute('aria-pressed', noting); document.body.classList.toggle('noting', noting);
  $('hint').lastElementChild.textContent = h ? 'Fill it in' : 'Hint';
  $('erase').disabled = game.done || !!correct(sel) || !(at || game.notes[sel]); $('hint').disabled = $('notes').disabled = game.done;
  $('rules').textContent = `Right +${points()}. Wrong −${half()}. Hint −${half()}, and −${half()} more to fill it in.`;
}
function keep() {
  save('sudoku:game', game && !game.done ? game : null);
  const b = Object.entries(best).at(-1);
  save('sudoku:summary', game && !game.done ? `Continue: ${LEVELS[game.level].name}, ${signed(game.score)} points` : b ? `Best on ${LEVELS[b[0]].name}: ${signed(b[1].score)} points` : null);
}
const say = t => { $('say').textContent = t };
const replay = (el, name) => { el.classList.remove(name); void el.offsetWidth; el.classList.add(name) };
function pop(i, n) {
  const p = document.createElement('div'), c = colOf(i);
  p.className = 'pop' + (n < 0 ? ' minus' : ''); p.textContent = (n < 0 ? '−' : '+') + Math.abs(n); p.setAttribute('aria-hidden', true);
  p.style.left = `${Math.min(92, Math.max(8, (c + .5) / 9 * 100))}%`; p.style.top = `${Math.max(14, (rowOf(i) + .2) / 9 * 100)}%`;
  board.parentNode.append(p); p.onanimationend = () => p.remove(); setTimeout(() => p.remove(), 1500);
}
function wave(list, from) {
  list.forEach(i => { cells[i].style.setProperty('--d', Math.hypot(rowOf(i) - rowOf(from), colOf(i) - colOf(from)).toFixed(1)); replay(cells[i], 'done') });
}

/* ---------- Playing ---------- */
function pick(i, focus) { sel = i; draw(); if (focus) cells[i].focus() }
function award(i, n) { game.score += n; pop(i, n) }
function enter(n) {
  if (!game || game.done || correct(sel)) return;
  if (noting) {
    if (game.vals[sel]) game.vals[sel] = 0;
    game.notes[sel] ^= 1 << n; draw(); return keep();
  }
  if (game.vals[sel] === n) return;
  if (n === game.solution[sel]) { award(sel, points()); say(''); return place(sel) }
  game.vals[sel] = n; game.wrong++; award(sel, -half());
  say(`${n} doesn’t go there. Try another number.`);
  draw(); replay(cells[sel], 'shake'); keep();
}
function place(i) {
  const n = game.solution[i];
  game.vals[i] = n; game.notes[i] = 0; game.hint = null;
  for (const p of peers[i]) game.notes[p] &= ~(1 << n);
  draw(); replay(cells[i], 'placed');
  if (game.vals.every((v, k) => correct(k))) return finish(i);
  for (const u of unitsOf[i]) if (u.every(correct)) wave(u, i);
  keep();
}
function erase() {
  if (!game || game.done || correct(sel)) return;
  game.vals[sel] = 0; game.notes[sel] = 0; say(''); draw(); keep();
}
// First press shows where to look and why. The second fills the number in.
function hint() {
  if (!game || game.done) return;
  game.hints++;
  if (game.hint) { const { cell } = game.hint; sel = cell; award(cell, -half()); say(`It’s ${game.solution[cell]}.`); return place(cell) }
  const s = nextStep(game.vals.map((v, i) => correct(i) ? v : 0));
  game.hint = { cell: s.cell, kind: s.kind }; sel = s.cell; award(s.cell, -half());
  say(s.kind === 'cell' ? `${s.deep ? 'Use elimination first. Then only' : 'Only'} one number can go in this cell.`
    : `${s.deep ? 'Use elimination first. Then one' : 'One'} number has only one place left in this ${s.kind}, and it’s this cell.`);
  draw(); keep();
}
function finish(i) {
  game.done = true; draw(); wave(cells.map((_, k) => k), i);
  const b = best[game.level], top = !b || game.score > b.score || game.score === b.score && game.secs < b.secs;
  if (top) { delete best[game.level]; best[game.level] = { score: game.score, secs: game.secs }; save('sudoku:best', best) }
  keep();
  $('end-score').textContent = signed(game.score);
  const count = (n, w) => `${n || 'no'} ${w}${n === 1 ? '' : 's'}`;
  $('end-more').textContent = `${LEVELS[game.level].name} in ${clock(game.secs)}, with ${count(game.wrong, 'mistake')} and ${count(game.hints, 'hint')}. ${top ? b ? 'That’s your new best.' : '' : `Your best is ${signed(b.score)}.`}`;
  setTimeout(() => $('end').showModal(), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1000);
}

/* ---------- Starting ---------- */
function choose() {
  const live = game && !game.done;
  $('warn').hidden = $('keep').hidden = !live;
  $('levels').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<li><button type="button" data-level="${k}"><b>${l.name}</b><span>+${l.points} each</span><span>${l.about}</span><span>${best[k] ? 'Best ' + signed(best[k].score) : ''}</span></button></li>`).join('');
  $('start').showModal();
}
function start(level) {
  save('sudoku:level', level);
  $('start').close(); $('end').close();
  const id = ++job, worker = new Worker('/sudoku/worker.js', { type: 'module' });
  board.classList.add('wait'); say('Making your puzzle…');
  const fail = () => { worker.terminate(); if (id === job) { board.classList.remove('wait'); say('That puzzle couldn’t be made. Please try again.') } };
  worker.onerror = fail;
  worker.onmessage = ({ data }) => {
    worker.terminate();
    if (id !== job) return;
    game = { v: 1, level, ...data, vals: [...data.puzzle], notes: Array(81).fill(0), score: 0, wrong: 0, hints: 0, secs: 0, done: false, hint: null };
    noting = false; sel = game.vals.indexOf(0);
    board.classList.remove('wait'); say('Choose a cell, then a number.'); draw(); keep();
  };
  worker.postMessage(level);
}
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) start(b.dataset.level) };
$('new').onclick = $('change').onclick = () => { $('end').close(); choose() };
$('again').onclick = () => start(game.level);
$('keep').onclick = () => $('start').close();
// Closing the picker without choosing starts the last level played, so there is always a game on screen.
$('start').addEventListener('close', () => { if (!game && !job) start(load('sudoku:level') || 'easy') });
$('notes').onclick = () => { noting = !noting; draw() };
$('erase').onclick = erase; $('hint').onclick = hint;

addEventListener('keydown', e => {
  if (!game || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (move) pick((rowOf(sel) + move[0] + 9) % 9 * 9 + (colOf(sel) + move[1] + 9) % 9, true);
  else if (/^[1-9]$/.test(e.key)) enter(+e.key);
  else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') erase();
  else if (e.key === 'n' || e.key === 'N') { if (!game.done) $('notes').click() }
  else if (e.key === 'h' || e.key === 'H') hint();
  else return;
  e.preventDefault();
});

// The clock stops while the page is hidden or a dialog is open.
setInterval(() => {
  if (!game || game.done || document.hidden || document.querySelector('dialog[open]') || board.classList.contains('wait')) return;
  game.secs++; $('time').textContent = clock(game.secs); if (game.secs % 5 === 0) keep();
}, 1000);
addEventListener('pagehide', () => { if (game) keep() });

const saved = load('sudoku:game');
if (saved?.v === 1 && LEVELS[saved.level]) { game = saved; sel = game.hint?.cell ?? game.vals.findIndex((v, i) => !correct(i)); say('Welcome back. Your game is where you left it.'); draw() }
else choose();
