import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync as read, existsSync } from 'node:fs';
const self = {}; new Function('self', read('games.js', 'utf8'))(self);
const home = read('index.html', 'utf8'), map = read('sitemap.xml', 'utf8'), base = 'https://games.usmanmuhd.dev/';

test('every game is on the home page, in the sitemap and saved for offline', () => {
  assert.equal(home.match(/data-game=/g).length, self.GAMES.length); assert.equal(map.match(/<loc>/g).length, self.GAMES.length + 1);
  for (const { id, files } of self.GAMES) {
    assert.ok(home.includes(`href="/${id}/"`)); assert.ok(map.includes(`<loc>${base}${id}/</loc>`));
    for (const f of files) assert.ok(existsSync(`${id}/${f || 'index.html'}`), `${id}/${f}`);
  }
});
test('every page has what search engines and link previews need', () => {
  const titles = new Set();
  for (const p of ['', ...self.GAMES.map(g => g.id + '/')]) {
    const s = read(p + 'index.html', 'utf8'), get = r => s.match(r)?.[1];
    const title = get(/<title>(.*?)<\/title>/), desc = get(/name="description" content="([^"]*)/);
    assert.ok(title.length <= 60, title); assert.ok(desc.length > 100 && desc.length <= 160, `${desc.length} ${desc}`); titles.add(title);
    assert.equal(get(/rel="canonical" href="([^"]*)/), base + p); assert.equal(get(/og:url" content="([^"]*)/), base + p);
    assert.ok(existsSync(get(/og:image" content="([^"]*)/).replace(base, ''))); assert.equal(s.match(/<h1/g).length, 1);
    JSON.parse(get(/ld\+json">(.*?)<\/script>/));
  }
  assert.equal(titles.size, self.GAMES.length + 1);
});
