// Every game on the site. To add one: make a folder for it, add an entry here, and follow README.md.
// The service worker saves its files for offline play.
//   id     folder name, also used for saved progress ("<id>:game" in localStorage)
//   files  what the game needs offline, relative to its folder ("" is its index.html)
self.GAMES = [
  { id: 'sudoku', files: ['', 'sudoku.css', 'sudoku.js', 'engine.js', 'worker.js', 'cover.svg'] },
  { id: 'minesweeper', files: ['', 'minesweeper.css', 'minesweeper.js', 'engine.js', 'cover.svg'] },
  { id: '2048', files: ['', '2048.css', '2048.js', 'engine.js', 'cover.svg'] },
  { id: 'word', files: ['', 'word.css', 'word.js', 'engine.js', 'words.js', 'cover.svg'] },
  { id: 'water', files: ['', 'water.css', 'water.js', 'engine.js', 'cover.svg'] },
];
