# Games

Puzzle games at [games.usmanmuhd.dev](https://games.usmanmuhd.dev). It installs as an app and works offline. Plain HTML, CSS and JavaScript, with no build step.

## Add a game

1. Make a folder with an `index.html` and a `cover.svg` (3:2). Copy the `<head>` from `sudoku/index.html`. `shared/game.css` has the common layout, buttons and dialogs.
2. Add an entry to `games.js`, listing the files it needs offline.

The home page and offline support pick it up from there. `shared/` has the colours, buttons, light and dark mode, and saving. A game can show its progress on the home page by saving a line of text as `<id>:summary`.

## Run and test

```sh
python3 -m http.server 4174
node --test tests/
```
