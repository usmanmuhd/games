// Shared by every page: light and dark mode, and offline support.
const root = document.documentElement, dark = matchMedia('(prefers-color-scheme:dark)'), btn = document.getElementById('theme');
const isDark = () => (root.dataset.theme || (dark.matches ? 'dark' : 'light')) === 'dark';
function paint() {
  const d = isDark();
  btn.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${d
    ? '<circle cx="10" cy="10" r="3.6" fill="currentColor"/><path d="M10 1.8v1.6M10 16.6v1.6M1.8 10h1.6M16.6 10h1.6M4.2 4.2l1.1 1.1M14.7 14.7l1.1 1.1M4.2 15.8l1.1-1.1M14.7 5.3l1.1-1.1"/>'
    : '<path d="M16.6 12.2A7 7 0 0 1 7.8 3.4a7 7 0 1 0 8.8 8.8z" fill="currentColor"/>'}</svg>`;
  btn.title = d ? 'Switch to light mode' : 'Switch to dark mode';
  btn.setAttribute('aria-label', btn.title);
  document.querySelector('meta[name=theme-color]').content = d ? '#0b1512' : '#eceee9';
}
btn.onclick = () => { root.dataset.theme = isDark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme) } catch {} paint() };
dark.addEventListener('change', paint);
paint();
navigator.serviceWorker?.register('/sw.js').catch(() => {});

// Saved data. Private browsing can refuse storage, and the games still work without it.
export const load = key => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } };
export const save = (key, value) => { try { value == null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value)) } catch {} };
export const clock = s => `${s >= 3600 ? (s / 3600 | 0) + ':' + String(s / 60 % 60 | 0).padStart(2, '0') : s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;

// Cloudflare Web Analytics: page visits only, without cookies. It runs on the live site alone, so local testing isn't counted.
if (location.hostname === 'games.usmanmuhd.dev') {
  const s = document.createElement('script');
  s.type = 'module'; s.src = 'https://static.cloudflareinsights.com/beacon.min.js'; s.dataset.cfBeacon = '{"token": "d57cd408dbeb45e8acdaedda3817d086"}';
  document.head.append(s);
}
