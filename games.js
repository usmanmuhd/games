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
  {
    id: 'minesweeper',
    name: 'Minesweeper',
    about: 'Four levels, and no board ever needs a guess.',
    files: ['', 'minesweeper.css', 'minesweeper.js', 'engine.js', 'cover.svg'],
  },
  {
    id: '2048',
    name: '2048',
    about: 'Slide and merge matching tiles until you reach 2048.',
    files: ['', '2048.css', '2048.js', 'engine.js', 'cover.svg'],
  },
  {
    id: 'word',
    name: 'Word Guess',
    about: 'Find the five-letter word in six tries. A new word every day, plus random ones.',
    files: ['', 'word.css', 'word.js', 'engine.js', 'words.js', 'cover.svg'],
  },
];
