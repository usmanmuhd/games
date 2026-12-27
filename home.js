import { load } from '/shared/shell.js';
// The cards are in index.html so search engines can read them. This adds each game's saved progress.
for (const card of document.querySelectorAll('[data-game]')) {
  const now = load(`${card.dataset.game}:summary`);
  if (!now) continue;
  const p = document.createElement('p'); p.className = 'now'; p.textContent = now; card.querySelector('div').append(p);
}

// Installing: a button where the browser offers one, and directions on iPhone and iPad where it doesn't.
const box = document.getElementById('install'), button = box.querySelector('button'), text = box.querySelector('p');
const installed = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
const apple = /iPhone|iPad/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
if (!installed && apple) { box.hidden = false; button.hidden = true; text.textContent = 'To install on iPhone or iPad, tap Share, then Add to Home Screen.' }
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); box.hidden = false;
  button.onclick = async () => { e.prompt(); await e.userChoice; box.hidden = true };
});
