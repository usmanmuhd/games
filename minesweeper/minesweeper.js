import { LEVELS, neighbours, numbers, openFrom, generate, hint as findHint } from './engine.js';
import { load, save, clock } from '/shared/shell.js';

const $ = id => document.getElementById(id), board = $('board'), best = load('minesweeper:best') || {};
const icon = (p, w) => `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${p}</svg>`;
const FLAG = icon('<path d="M7 21V4l11 5-11 5"/>', 2), MINE = icon('<circle cx="12" cy="12" r="6"/><path d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3L5.3 18.7"/>', 1.6);
let game = null, near, nums, cells = [], sel = 0, flagging = false, held = null, skipClick = false;
const W = () => LEVELS[game.level].w, live = () => game?.state === 'new' || game?.state === 'play';
const say = t => { $('say').textContent = t };

function build() {
  const { w, h } = LEVELS[game.level];
  near = neighbours(w, h); nums = game.mines ? numbers(game.mines, near) : [];
  board.className = ''; board.innerHTML = ''; cells = [];
  for (const el of [board, board.parentNode]) { el.style.setProperty('--w', w); el.style.setProperty('--h', h); el.style.setProperty('--ratio', w / h) }
  for (let y = 0; y < h; y++) {
    const row = board.appendChild(document.createElement('div')); row.setAttribute('role', 'row');
    for (let x = 0; x < w; x++) {
      const b = row.appendChild(document.createElement('button'));
      b.type = 'button'; b.setAttribute('role', 'gridcell'); b.dataset.i = cells.length; cells.push(b);
    }
  }
  sel = Math.min(sel, w * h - 1); draw();
}
const far = (a, b) => Math.hypot(a % W() - b % W(), (a / W() | 0) - (b / W() | 0)).toFixed(1);
function draw(fresh = [], from = 0) {
  const over = !live();
  cells.forEach((b, i) => {
    const open = game.open[i], flag = game.flag[i], mine = over && game.mines[i], wrong = game.state === 'lost' && flag && !mine, h = game.hint;
    const kind = game.hit === i ? 'mine hit' : wrong ? 'flag wrong' : flag ? 'flag' : mine ? 'mine' : open ? `open${nums[i] ? ' n' + nums[i] : ''}` : '';
    b.className = `cell ${kind}${h?.cell === i ? ' safe' : h?.from.includes(i) ? ' why' : ''}${fresh.includes(i) ? ' new' : ''}`;
    b.style.setProperty('--d', fresh.length || game.state === 'won' ? far(i, from) : 0);
    const html = flag ? FLAG : mine ? MINE : open && nums[i] ? nums[i] : '';
    if (b.innerHTML !== String(html)) b.innerHTML = html;
    b.tabIndex = i === sel ? 0 : -1;
    b.setAttribute('aria-label', `Row ${(i / W() | 0) + 1}, column ${i % W() + 1}, ${wrong ? 'wrong flag' : flag ? 'flagged' : mine ? 'mine' : open ? nums[i] ? `${nums[i]} nearby` : 'clear' : 'closed'}${h?.cell === i ? ', hint: safe' : ''}`);
  });
  $('left').textContent = LEVELS[game.level].mines - game.flag.filter(Boolean).length;
  $('time').textContent = clock(game.secs); $('best').textContent = best[game.level] ? clock(best[game.level]) : '–';
  $('level').textContent = LEVELS[game.level].name; $('new').setAttribute('aria-label', `${LEVELS[game.level].name}. New game`);
  $('flag').setAttribute('aria-pressed', flagging); $('flag').disabled = $('hint').disabled = over;
}
function keep() {
  save('minesweeper:game', game.state === 'play' ? game : null);
  const top = Object.keys(LEVELS).filter(k => best[k]).at(-1);
  save('minesweeper:summary', game.state === 'play' ? `Continue: ${LEVELS[game.level].name}, ${clock(game.secs)}` : top ? `Best on ${LEVELS[top].name}: ${clock(best[top])}` : null);
}

function dig(i) {
  if (!live() || game.flag[i]) return;
  if (game.state === 'new') { game.mines = generate(game.level, i); game.first = i; game.state = 'play'; nums = numbers(game.mines, near) }
  let go = [i];
  if (game.open[i]) {
    // Tapping an open number opens its other neighbours once enough mines are flagged.
    if (!nums[i] || near[i].filter(j => game.flag[j]).length !== nums[i]) return;
    go = near[i].filter(j => !game.open[j] && !game.flag[j]);
    if (!go.length) return;
  }
  game.hint = null; say('');
  const hit = go.find(j => game.mines[j]);
  if (hit !== undefined) return lose(hit);
  const opened = go.flatMap(j => openFrom(j, game.open, nums, near, game.flag));
  if (game.open.every((o, j) => o || game.mines[j])) return win(i);
  draw(opened, i); keep();
}
function mark(i) {
  if (game?.state !== 'play') { if (live()) say('Open a cell first. Your first one is always safe.'); return }
  if (game.open[i]) return;
  game.flag[i] ^= 1; navigator.vibrate?.(15);
  if (game.hint?.cell === i) game.hint = null;
  draw(); keep();
}
function hint() {
  if (!live()) return;
  if (game.state === 'new') return say('Open any cell to begin. Your first one is always safe.');
  if (game.hint) return;
  const h = findHint(game.open, nums, near, LEVELS[game.level].mines);
  game.hints++; game.secs += 10; game.hint = { cell: h.cell, from: h.from }; sel = h.cell;
  const why = { number: 'The mines around the highlighted number are all accounted for', pair: 'Compare the two highlighted numbers', count: 'Every remaining mine is accounted for' }[h.why];
  say(game.flag[h.cell] ? `${why}: this flagged cell is actually safe. Remove the flag.` : `${why}${h.why === 'pair' ? ': together they show' : ', so'} this cell is safe.`);
  draw(); keep();
}
function done(title, more) {
  keep(); $('end-title').textContent = title; $('end-time').textContent = clock(game.secs); $('end-more').textContent = more;
  $('retry').hidden = game.state === 'won';
  setTimeout(() => { if (!live()) $('end').showModal() }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1100);
}
function lose(i) {
  game.state = 'lost'; game.hit = i; navigator.vibrate?.(120); say('That was a mine.'); draw();
  const total = game.open.length - LEVELS[game.level].mines, n = game.open.filter(Boolean).length;
  done('That was a mine', `You cleared ${Math.floor(n / total * 100)}% of the board. It can be solved without guessing, so try it again or take a new one.`);
}
function win(i) {
  game.state = 'won'; game.flag = [...game.mines]; draw(); for (const c of cells) c.style.setProperty('--d', far(+c.dataset.i, i)); board.classList.add('won');
  const b = best[game.level], top = !b || game.secs < b;
  if (top) { best[game.level] = game.secs; save('minesweeper:best', best) }
  draw(); say('Board cleared.');
  done('Board cleared', `${LEVELS[game.level].name}, with ${game.hints || 'no'} hint${game.hints === 1 ? '' : 's'}. ${top ? b ? 'That’s your new best time.' : '' : `Your best is ${clock(b)}.`}`);
}

function start(level, again) {
  save('minesweeper:level', level);
  $('start').close(); $('end').close(); flagging = false;
  const n = LEVELS[level].w * LEVELS[level].h, { mines, first } = again || {};
  game = { v: 1, level, mines: mines || null, first, open: Array(n).fill(0), flag: Array(n).fill(0), secs: 0, hints: 0, state: 'new', hit: null, hint: null };
  if (again) { sel = first; build(); game.state = 'play'; const opened = openFrom(first, game.open, nums, near); draw(opened, first); say('Same board, with your first cell opened again.'); keep() }
  else { sel = (LEVELS[level].h >> 1) * LEVELS[level].w + (LEVELS[level].w >> 1); build(); say('Open any cell to begin. Your first one is always safe.'); keep() }
}
function choose() {
  const on = game?.state === 'play';
  $('warn').hidden = !on; $('keep').hidden = !game;
  $('levels').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<li><button type="button" data-level="${k}"><b>${l.name}</b><span>${l.mines} mines</span><span>${l.about}</span><span>${best[k] ? 'Best ' + clock(best[k]) : ''}</span></button></li>`).join('');
  $('start').showModal();
}

/* Touch: hold to flag. Mouse: right-click. The Flag button swaps what a tap does. */
const at = e => { const b = e.target.closest?.('.cell'); return b ? +b.dataset.i : -1 };
const drop = () => { clearTimeout(held?.timer); held = null };
board.addEventListener('pointerdown', e => {
  skipClick = false; const i = at(e);
  if (e.pointerType === 'mouse' || i < 0) return;
  drop(); held = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { held = null; skipClick = true; sel = i; mark(i) }, 350) };
});
board.addEventListener('pointermove', e => { if (held && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 10) drop() });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) board.addEventListener(t, drop);
board.addEventListener('contextmenu', e => { e.preventDefault(); if (e.pointerType === 'touch' || e.pointerType === 'pen') return; const i = at(e); if (i >= 0) { sel = i; mark(i) } });
board.addEventListener('click', e => {
  const i = at(e); if (i < 0 || !game) return;
  if (skipClick) { skipClick = false; return }
  sel = i; if (flagging && !game.open[i]) mark(i); else dig(i);
  cells.forEach((b, k) => { b.tabIndex = k === sel ? 0 : -1 });
});
addEventListener('keydown', e => {
  if (!game || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const w = W(), h = LEVELS[game.level].h, move = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (move) { sel = ((sel / w | 0) + move[1] + h) % h * w + (sel % w + move[0] + w) % w; cells.forEach((b, k) => { b.tabIndex = k === sel ? 0 : -1 }); cells[sel].focus() }
  else if (e.key === 'f' || e.key === 'F') mark(sel);
  else if (e.key === 'h' || e.key === 'H') hint();
  else return;
  e.preventDefault();
});
$('flag').onclick = () => { flagging = !flagging; $('flag').setAttribute('aria-pressed', flagging); say(flagging ? 'Tap a cell to flag it. Tap Flag again to go back to opening cells.' : '') };
$('hint').onclick = hint;
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) start(b.dataset.level) };
$('new').onclick = choose; $('change').onclick = () => { $('end').close(); choose() };
$('again').onclick = () => start(game.level); $('retry').onclick = () => start(game.level, game);
$('keep').onclick = () => $('start').close();
// Closing the picker without choosing starts the last level played, so there is always a game on screen.
$('start').addEventListener('close', () => { if (!game) start(load('minesweeper:level') || 'easy') });

// The clock starts with the first cell and stops while the page is hidden or a dialog is open.
setInterval(() => {
  if (game?.state !== 'play' || document.hidden || document.querySelector('dialog[open]')) return;
  game.secs++; $('time').textContent = clock(game.secs); if (game.secs % 5 === 0) keep();
}, 1000);
addEventListener('pagehide', () => { if (game) keep() });

const saved = load('minesweeper:game');
if (saved?.v === 1 && saved.mines?.length === LEVELS[saved.level]?.w * LEVELS[saved.level]?.h) { game = saved; build(); say('Welcome back. Your game is where you left it.') } else choose();
