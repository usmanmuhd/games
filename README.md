# Games

Puzzle games at [games.usmanmuhd.dev](https://games.usmanmuhd.dev). It installs as an app and works offline. Plain HTML, CSS and JavaScript, with no build step.

## Add a game

1. Make a folder with an `index.html`, a `cover.svg` (3:2) and a `preview.png` (1200x630, shown when the link is shared). Copy the `<head>` from `sudoku/index.html` and change the wording. `shared/game.css` has the common layout, buttons and dialogs.
2. Add an entry to `games.js`, listing the files it needs offline.
3. Add a card to `index.html` and the address to `sitemap.xml`.

`node --test tests/` checks that nothing was missed. `shared/` has the colours, buttons, light and dark mode, and saving. A game can show its progress on the home page by saving a line of text as `<id>:summary`.

## Run and test

```sh
python3 -m http.server 4174
node --test tests/
```
