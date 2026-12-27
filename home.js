import { load } from '/shared/shell.js';
const list = document.getElementById('list');
for (const g of GAMES) {
  const li = document.createElement('li'), now = load(`${g.id}:summary`);
  li.innerHTML = `<a href="/${g.id}/"><img src="/${g.id}/cover.svg" alt="" width="900" height="600"><div><h2></h2><p></p></div></a>`;
  li.querySelector('h2').textContent = g.name;
  li.querySelector('p').textContent = g.about;
  if (now) { const p = document.createElement('p'); p.className = 'now'; p.textContent = now; li.querySelector('div').append(p) }
  list.append(li);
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
