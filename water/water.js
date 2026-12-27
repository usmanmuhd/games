import { LEVELS, SIZE, full, solved, run, fits, pour, stuck, solve, generate } from './engine.js';
import { load, save } from '/shared/shell.js';

const $ = id => document.getElementById(id), board = $('board'), canvas = board.querySelector('canvas'), ctx = canvas.getContext('2d');
const COLOURS = [['red', '#e5484d'], ['blue', '#3a6fe0'], ['yellow', '#f7d04a'], ['green', '#2f9e62'], ['orange', '#f58a2c'], ['purple', '#8a5bd6'], ['sky blue', '#6cc3f5'],
  ['pink', '#f59ac6'], ['lime', '#a9d443'], ['brown', '#8f5a3c'], ['teal', '#23a9a0'], ['grey', '#a3adb2']];
const calm = matchMedia('(prefers-reduced-motion:reduce)'), wins = load('water:wins') || {}, EDGE = 60;
let game = null, buttons = [], spots = [], w = 40, h = 180, unit = 38, cols = 1, sel = -1, goal = -1, plan = null, letters = load('water:letters') || false;
let pours = [], lift = [], caps = [], shake = null, winAt = 0, frame = 0, last = 0, ink = '#fff';
const live = () => game && !solved(game.tubes), name = c => COLOURS[c][0];
const say = t => { $('say').textContent = t };

/* Layout: as few rows as give the largest tubes. */
function layout() {
  if (!game) return;
  const W = board.clientWidth, H = board.clientHeight, n = game.tubes.length;
  if (!W) return;
  let best = { w: 0 };
  for (let rows = 1; rows < 4; rows++) { const c = Math.ceil(n / rows), t = Math.min(W / c * .7, H / rows * .84 / 4.3, 62); if (t > best.w) best = { w: t, rows, c } }
  w = best.w; unit = w * .94; h = unit * SIZE + w * .5; cols = best.c;
  const pitchY = H / best.rows;
  spots = game.tubes.map((_, i) => {
    const row = i / cols | 0, inRow = Math.min(cols, n - row * cols), px = Math.min(W / cols, w * 1.9);
    return { x: W / 2 + (i % cols - (inRow - 1) / 2) * px, y: pitchY * row + (pitchY - h) / 2 + w * .16, px };
  });
  buttons.forEach((b, i) => { const s = spots[i]; b.style.cssText = `left:${s.x - s.px / 2}px;top:${s.y - w * .5}px;width:${s.px}px;height:${h + w * .75}px` });
  const d = Math.min(devicePixelRatio || 1, 3);
  canvas.width = (W + EDGE * 2) * d; canvas.height = (H + EDGE * 2) * d;
  canvas.style.cssText = `left:${-EDGE}px;top:${-EDGE}px;width:${W + EDGE * 2}px;height:${H + EDGE * 2}px`;
  ctx.setTransform(d, 0, 0, d, EDGE * d, EDGE * d);
  wake();
}

/* Drawing. A tube turns about its lip, and its liquid is filled to whatever height holds the right amount, so the surface stays level. */
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, layers = t => { const out = []; for (const c of t) out.at(-1)?.c === c ? out.at(-1).v++ : out.push({ c, v: 1 }); return out };
function below(poly, y) { // area of the shape lower than y
  let area = 0, p = [];
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (a[1] >= y) p.push(a); if (a[1] >= y !== b[1] >= y) { const k = (y - a[1]) / (b[1] - a[1]); p.push([a[0] + (b[0] - a[0]) * k, y]) } });
  p.forEach((a, i) => { const b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1] });
  return Math.abs(area / 2);
}
function surface(poly, amount) { let lo = Math.min(...poly.map(p => p[1])), hi = Math.max(...poly.map(p => p[1])); for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; below(poly, m) > amount ? lo = m : hi = m } return (lo + hi) / 2 }
// The tilt at which this much liquid just reaches the lip.
function tilt(v) { const a = v * w * unit, t = 2 * (w * h - a) / w ** 2; return Math.min(1.5, Math.atan(w * t <= h ? t : h * h / (2 * Math.max(a, .001)))) }
function shape(grow = 0) { const r = w * .44, x = w / 2 + grow; ctx.beginPath(); ctx.moveTo(-x, 0); ctx.lineTo(-x, h - r); ctx.quadraticCurveTo(-x, h + grow, -x + r, h + grow); ctx.lineTo(x - r, h + grow); ctx.quadraticCurveTo(x, h + grow, x, h - r); ctx.lineTo(x, 0) }
function tube(liquid, lipX, lipY, angle, side, o = {}) {
  const cx = -side * w / 2, cos = Math.cos(angle * side), sin = Math.sin(angle * side);
  const poly = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => [lipX + (x + cx) * cos - y * sin, lipY + (x + cx) * sin + y * cos]);
  const enter = () => { ctx.save(); ctx.translate(lipX, lipY); ctx.rotate(angle * side); ctx.translate(cx, 0) };
  enter(); shape(); ctx.globalAlpha = .07; ctx.fillStyle = ink; ctx.fill(); ctx.globalAlpha = 1; ctx.restore();
  let sum = liquid.reduce((n, l) => n + l.v, 0);
  if (sum > .001) {
    ctx.save(); enter(); shape(); ctx.restore(); ctx.clip(); // the path keeps the turn, the clip is used unturned
    const minX = Math.min(...poly.map(p => p[0])), maxX = Math.max(...poly.map(p => p[0])), end = Math.max(...poly.map(p => p[1])) + 4;
    for (let i = liquid.length; i--;) {
      const y = surface(poly, sum * w * unit), top = i === liquid.length - 1;
      ctx.fillStyle = COLOURS[liquid[i].c][1]; ctx.beginPath(); ctx.moveTo(minX - 2, end);
      for (let x = minX - 2; x <= maxX + 4; x += 3) ctx.lineTo(x, y + (top && o.wave ? Math.sin(x / w * 7 + o.wave.t) * o.wave.size : 0));
      ctx.lineTo(maxX + 4, end); ctx.fill();
      if (top) { ctx.fillStyle = '#ffffff40'; ctx.fillRect(minX, y, maxX - minX, Math.max(2, w * .06)) }
      sum -= liquid[i].v;
    }
    ctx.restore();
  }
  enter();
  ctx.globalAlpha = .2; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(-w * .34, w * .3, w * .1, h - w * .85, w * .05); ctx.fill(); ctx.globalAlpha = 1;
  if (o.letters) {
    ctx.font = `700 ${w * .42}px "Schibsted Grotesk",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    o.letters.forEach((c, i) => { ctx.fillStyle = [0, 1, 3, 5, 9, 10].includes(c) ? '#fff' : '#10211c'; ctx.fillText(String.fromCharCode(65 + c), 0, h - unit * (i + .5)) });
  }
  ctx.strokeStyle = o.glow || ink; ctx.lineWidth = o.glow ? 3.5 : 2; ctx.globalAlpha = o.glow ? 1 : .55; ctx.lineCap = 'round';
  shape(1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-w / 2 - w * .09, 0); ctx.lineTo(-w / 2 - 1, 0); ctx.moveTo(w / 2 + 1, 0); ctx.lineTo(w / 2 + w * .09, 0); ctx.stroke(); ctx.globalAlpha = 1;
  if (o.cap) { // a stopper in the tube's own colour drops in once it's sorted
    ctx.globalAlpha = Math.min(1, o.cap * 2); ctx.translate(0, -(1 - ease(o.cap)) * w * .7);
    ctx.fillStyle = COLOURS[liquid[0].c][1]; ctx.beginPath(); ctx.roundRect(-w * .6, -w * .2, w * 1.2, w * .26, w * .09); ctx.fill(); ctx.beginPath(); ctx.roundRect(-w * .42, 0, w * .84, w * .2, [0, 0, w * .08, w * .08]); ctx.fill();
  }
  ctx.restore();
}
function step(now) {
  frame = 0; const dt = Math.min(50, now - last || 16); last = now; let busy = false;
  ctx.clearRect(-EDGE, -EDGE, canvas.width, canvas.height);
  pours = pours.filter(p => now < p.start + p.time);
  const view = game.tubes.map(t => layers(t)), wave = {}, out = new Set();
  for (const p of pours) {
    busy = true; out.add(p.from);
    p.q = Math.max(0, Math.min(1, (now - p.start - p.go) / p.flow));
    view[p.from] = layers(p.a); view[p.from].at(-1).v -= p.n * p.q; if (view[p.from].at(-1).v < .001) view[p.from].pop();
    view[p.to] = layers(p.b); if (p.q) { if (view[p.to].at(-1)?.c === p.c) view[p.to].at(-1).v += p.n * p.q; else view[p.to].push({ c: p.c, v: p.n * p.q }) }
    const since = now - p.start - p.go; if (since > 0) wave[p.to] = { t: now / 55, size: w * .035 * Math.min(1, (p.time - p.go - since) / p.back) };
  }
  game.tubes.forEach((t, i) => {
    const up = sel === i ? 1 : 0; lift[i] += (up - lift[i]) * (calm.matches ? 1 : 1 - Math.exp(-dt / 55)); if (Math.abs(up - lift[i]) > .002) busy = true; else lift[i] = up;
    const pouring = pours.some(p => p.from === i || p.to === i), shut = full(t) && !pouring ? 1 : 0;
    if (shut > caps[i]) { caps[i] = calm.matches ? 1 : Math.min(1, caps[i] + dt / 320); busy = true } else if (!shut) caps[i] = 0;
    if (out.has(i)) return;
    let x = 0, y = -lift[i] * w * .42;
    if (shake?.i === i) { const k = (now - shake.t) / 320; if (k < 1) { x = Math.sin(k * 19) * (1 - k) * w * .12; busy = true } else shake = null }
    if (winAt) { const k = (now - winAt - i * 55) / 480; if (k < 1) busy = true; if (k > 0 && k < 1) y -= Math.sin(k * Math.PI) * w * .5 }
    tube(view[i], spots[i].x + w / 2 + x, spots[i].y + y, 0, 1, { cap: caps[i], wave: wave[i], glow: goal === i && !pouring ? '#f0512d' : null, letters: letters && !pouring && t });
  });
  for (const p of pours) {
    const t = now - p.start, a = spots[p.from], b = spots[p.to], side = p.side, sum = p.a.length;
    const rest = [a.x + side * w / 2, a.y - p.lift * w * .42], at = [b.x - side * w * .1, b.y - w * .22];
    const near = t < p.go ? ease(t / p.go) : t < p.go + p.flow ? 1 : 1 - ease((t - p.go - p.flow) / p.back);
    const angle = t < p.go + p.flow ? tilt(sum - p.n * p.q) * (t < p.go ? near : 1) : tilt(sum - p.n) * near, back = t > p.go + p.flow;
    const from = back ? [rest[0], a.y] : rest, x = from[0] + (at[0] - from[0]) * near, y = from[1] + (at[1] - from[1]) * near - Math.sin(near * Math.PI) * w * .3;
    if (p.q > 0 && p.q < 1) { // the stream falls to the surface of the other tube
      const s = b.y + h - Math.min(SIZE, p.b.length + p.n * p.q) * unit, wide = w * .15;
      ctx.fillStyle = COLOURS[p.c][1]; ctx.beginPath(); ctx.roundRect(x - wide / 2 + side * wide * .3, y - wide * .2, wide, s - y + wide * .6, wide / 2); ctx.fill();
    }
    tube(view[p.from], x, y, angle, side);
  }
  if (busy) wake();
}
const wake = () => { if (!frame && game) frame = requestAnimationFrame(step) };
function tint() { ink = getComputedStyle(board).color; wake() }

/* Playing */
function status() {
  const done = game.tubes.filter(full).length;
  $('moves').textContent = game.past.length + game.undone; $('sorted').textContent = `${done}/${LEVELS[game.level].colours}`; $('wins').textContent = wins[game.level] || 0;
  $('level').textContent = LEVELS[game.level].name; $('new').setAttribute('aria-label', `${LEVELS[game.level].name}. New game`);
  $('undo').disabled = $('restart').disabled = !game.past.length || !live(); $('hint').disabled = !live(); $('letters').setAttribute('aria-pressed', letters);
  buttons.forEach((b, i) => {
    const t = game.tubes[i], text = t.map(name).reverse().join(', ');
    b.setAttribute('aria-label', `Tube ${i + 1}: ${!t.length ? 'empty' : full(t) ? `finished, ${name(t[0])}` : `${text}${t.length < SIZE ? `, ${SIZE - t.length} free` : ''}`}${goal === i ? ', hint: pour here' : ''}`);
    b.setAttribute('aria-pressed', sel === i);
  });
  save('water:game', live() ? game : null);
  const total = Object.values(wins).reduce((a, b) => a + b, 0);
  save('water:summary', live() && game.past.length ? `Continue: ${LEVELS[game.level].name}, ${done} of ${LEVELS[game.level].colours} sorted` : total ? `${total} puzzle${total === 1 ? '' : 's'} solved` : null);
}
function move(from, to) {
  const n = fits(game.tubes, from, to), now = performance.now(), a = game.tubes[from], b = game.tubes[to];
  // A tube still mid-pour finishes at once, so quick players never wait.
  pours = pours.filter(p => ![p.from, p.to].some(i => i === from || i === to));
  const W = board.clientWidth, x = spots[to].x, side = x - h < -EDGE / 2 ? -1 : x + h > W + EDGE / 2 ? 1 : spots[from].x <= x ? 1 : -1;
  if (!calm.matches) { const go = 300, flow = 150 + n * 130, back = 280; pours.push({ from, to, n, c: a.at(-1), a, b, side, lift: lift[from], start: now, go, flow, back, time: go + flow + back, q: 0 }) }
  lift[from] = 0;
  plan = plan?.length && plan[0][0] === from && plan[0][1] === to ? plan.slice(1) : null;
  game.past.push([from, to, n]); game.tubes = pour(game.tubes, from, to, n); sel = goal = -1; say('');
  const wait = pours.at(-1)?.time || 0;
  if (solved(game.tubes)) win(wait);
  else if (stuck(game.tubes)) say('No useful pours left. Undo a few, or restart the puzzle.');
  else if (full(game.tubes[to])) say(`${name(game.tubes[to][0])[0].toUpperCase() + name(game.tubes[to][0]).slice(1)} is sorted.`);
  status(); wake();
}
function tap(i) {
  if (!live()) return;
  const t = game.tubes[i];
  if (sel < 0) { if (t.length && !full(t)) { sel = i; if (goal >= 0) { goal = -1; plan = null } } }
  else if (sel === i) sel = goal = -1;
  else if (fits(game.tubes, sel, i)) return move(sel, i);
  else {
    shake = { i: sel, t: performance.now() }; navigator.vibrate?.(20);
    say(full(t) ? 'That tube is finished.' : t.length === SIZE ? 'That tube is full.' : 'You can only pour onto the same colour, or into an empty tube.');
    if (t.length && !full(t)) { sel = i; shake = null; goal = -1 }
  }
  status(); wake();
}
function hint() {
  if (!live()) return;
  if (!plan?.length) plan = solve(game.tubes);
  if (!plan) {
    // Look back for the last position that could still be finished.
    let tubes = game.tubes, n = 0; const past = [...game.past];
    while (past.length) { const [a, b, k] = past.pop(); tubes = pour(tubes, b, a, k); n++; if (solve(tubes)) break }
    sel = goal = -1; say(`This can’t be finished from here. Undo ${n} pour${n === 1 ? '' : 's'} to get back on track.`);
  } else {
    const [a, b] = plan[0], t = game.tubes[a], n = run(t), under = t[t.length - n - 1], to = game.tubes[b];
    sel = a; goal = b; game.hints++;
    say(to.length + fits(game.tubes, a, b) === SIZE && to.every(c => c === t.at(-1)) ? `Pour the ${name(t.at(-1))} into the outlined tube to finish that colour.`
      : `Pour the ${name(t.at(-1))} into the outlined tube${under !== undefined && n === fits(game.tubes, a, b) ? `. That uncovers the ${name(under)}` : n === t.length ? '. That empties a tube' : ''}.`);
  }
  status(); wake();
}
function undo() {
  const m = game.past.pop(); if (!m) return;
  pours = []; plan = null; sel = goal = -1; game.tubes = pour(game.tubes, m[1], m[0], m[2]); game.undone++; say(''); status(); wake();
}
function reset(text) {
  pours = []; plan = null; sel = goal = -1; shake = null; winAt = 0; lift = game.tubes.map(() => 0); caps = game.tubes.map(t => full(t) ? 1 : 0); say(text); status(); layout();
}
function build() {
  board.querySelectorAll('button').forEach(b => b.remove());
  buttons = game.tubes.map((_, i) => { const b = board.appendChild(document.createElement('button')); b.type = 'button'; b.dataset.i = i; return b });
}
function start(level) {
  save('water:level', level);
  $('start').close(); $('end').close();
  game = { v: 1, level, tubes: generate(level), past: [], undone: 0, hints: 0 };
  build(); reset('Tap a tube, then tap where to pour it.');
}
function win(wait) {
  wins[game.level] = (wins[game.level] || 0) + 1; save('water:wins', wins); const g = game, n = game.past.length + game.undone;
  setTimeout(() => { if (game === g) { winAt = performance.now(); say('All sorted.'); wake() } }, wait + 250);
  $('end-moves').textContent = n; $('end-more').textContent = `pours on ${LEVELS[g.level].name}, with ${g.hints || 'no'} hint${g.hints === 1 ? '' : 's'}.`;
  setTimeout(() => { if (game === g) $('end').showModal() }, calm.matches ? 0 : wait + 1500);
}
function choose() {
  $('warn').hidden = !(live() && game.past.length); $('keep').hidden = !live();
  $('levels').innerHTML = Object.entries(LEVELS).map(([k, l]) => `<li><button type="button" data-level="${k}"><b>${l.name}</b><span>${l.colours} colours</span><span>${l.about}</span><span>${wins[k] ? wins[k] + ' solved' : ''}</span></button></li>`).join('');
  $('start').showModal();
}

board.addEventListener('click', e => { const b = e.target.closest('button'); if (b) tap(+b.dataset.i) });
addEventListener('keydown', e => {
  if (!game || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key], i = buttons.indexOf(document.activeElement);
  if (d) { (buttons[i < 0 ? 0 : i + d] || buttons[i]).focus() }
  else if (e.key === 'u' || e.key === 'U') { if (live()) undo() } else if (e.key === 'h' || e.key === 'H') hint();
  else if (e.key === 'Escape') { sel = goal = -1; status(); wake() } else return;
  e.preventDefault();
});
$('hint').onclick = hint; $('undo').onclick = undo;
$('restart').onclick = () => { while (game.past.length) { const [a, b, n] = game.past.pop(); game.tubes = pour(game.tubes, b, a, n) } game.undone = 0; reset('Back to the start of this puzzle.') };
$('letters').onclick = () => { letters = !letters; save('water:letters', letters); status(); wake() };
$('levels').onclick = e => { const b = e.target.closest('button'); if (b) start(b.dataset.level) };
$('new').onclick = choose; $('change').onclick = () => { $('end').close(); choose() }; $('again').onclick = () => start(game.level); $('keep').onclick = () => $('start').close();
// Closing the picker without choosing starts the last level played, so there is always a game on screen.
$('start').addEventListener('close', () => { if (!game) start(load('water:level') || 'easy') });
new ResizeObserver(layout).observe(board);
new MutationObserver(tint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', tint);

tint();
const saved = load('water:game');
if (saved?.v === 1 && saved.tubes?.length === LEVELS[saved.level]?.colours + 2) { game = saved; build(); reset('Welcome back. Your game is where you left it.') } else choose();
