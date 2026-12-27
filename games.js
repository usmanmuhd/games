// Every game on the site. To add one: make a folder for it, then add an entry here.
// The home page lists it and the service worker saves its files for offline play.
//   id     folder name, also used for saved progress ("<id>:game" in localStorage)
//   files  what the game needs offline, relative to its folder ("" is its index.html)
self.GAMES = [
  {
    id: 'sudoku',
    name: 'Sudoku',
    about: 'A new random puzzle every time. Four levels, with hints that explain the next step.',
    files: ['', 'sudoku.css', 'sudoku.js', 'engine.js', 'worker.js', 'cover.svg'],
  },
];
