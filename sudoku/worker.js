// Makes puzzles in the background so the page stays responsive.
import { generate } from './engine.js';
onmessage = e => postMessage(generate(e.data));
