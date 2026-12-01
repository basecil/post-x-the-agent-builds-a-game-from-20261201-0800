// Snake — a tiny browser game built from one prompt.
// Pure game logic: no DOM, no network, no dependencies.
// The same code runs in the browser (game.html) and headlessly in Node,
// where render() draws the game into an RGB pixel buffer for video frames.

'use strict';

// ---------------------------------------------------------------------------
// Tiny 5x7 bitmap font (digits + the letters of SCORE), used to draw the
// score strip inside the pixel buffer so the score is part of the game.
// Each glyph is 7 rows of 5 bits, written as strings of '0' and '1'.
// ---------------------------------------------------------------------------
const GLYPHS = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  'C': ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
};

// ---------------------------------------------------------------------------
// Deterministic RNG (mulberry32) so a scripted playthrough is reproducible.
// ---------------------------------------------------------------------------
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLS = 18;
const ROWS = 30; // tall board, so it fills a 9:16 phone frame
const START_LEN = 3;
const POINTS_PER_FOOD = 10;

// Directions as {x, y} steps; opposite directions are refused in step().
const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function createGame(seed) {
  const rand = mulberry32(typeof seed === 'number' ? seed : 1337);
  const cy = Math.floor(ROWS / 2);
  const cx = Math.floor(COLS / 2);
  const snake = [];
  for (let i = 0; i < START_LEN; i++) {
    snake.push({ x: cx - i, y: cy });
  }
  const state = {
    cols: COLS,
    rows: ROWS,
    snake,
    dir: 'right',
    food: { x: 0, y: 0 },
    score: 0,
    foodsEaten: 0,
    alive: true,
    tick: 0,
    rand,
  };
  placeFood(state);
  return state;
}

function isOnSnake(state, x, y) {
  for (const seg of state.snake) {
    if (seg.x === x && seg.y === y) return true;
  }
  return false;
}

function placeFood(state) {
  // Pick a random empty cell. The board is never full in a tiny game,
  // but guard the loop anyway so a full board cannot hang.
  for (let tries = 0; tries < 500; tries++) {
    const x = Math.floor(state.rand() * state.cols);
    const y = Math.floor(state.rand() * state.rows);
    if (!isOnSnake(state, x, y)) {
      state.food = { x, y };
      return;
    }
  }
  state.food = { x: -1, y: -1 }; // board full: no more food
}

// Advance the game one tick. `input` is 'up' | 'down' | 'left' | 'right' | null.
// Returns the state, for chaining.
function step(state, input) {
  if (!state.alive) return state;
  if (input && DIRS[input]) {
    const cur = DIRS[state.dir];
    const next = DIRS[input];
    // No reversing straight into your own neck.
    if (!(next.x === -cur.x && next.y === -cur.y)) {
      state.dir = input;
    }
  }
  const d = DIRS[state.dir];
  const head = state.snake[0];
  const nx = head.x + d.x;
  const ny = head.y + d.y;

  // Walls kill.
  if (nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows) {
    state.alive = false;
    state.tick++;
    return state;
  }
  // Eating the food grows the snake, so the tail stays this tick; the
  // tail cell is safe to move into only when we are not growing.
  const eating = nx === state.food.x && ny === state.food.y;
  const body = eating ? state.snake : state.snake.slice(0, -1);
  for (const seg of body) {
    if (seg.x === nx && seg.y === ny) {
      state.alive = false;
      state.tick++;
      return state;
    }
  }

  state.snake.unshift({ x: nx, y: ny });
  if (eating) {
    state.score += POINTS_PER_FOOD;
    state.foodsEaten++;
    placeFood(state);
  } else {
    state.snake.pop();
  }
  state.tick++;
  return state;
}

// ---------------------------------------------------------------------------
// Rendering: draw the game into a plain RGB pixel buffer (Uint8Array).
// Layout: a score strip at the top, then the board with a border.
// ---------------------------------------------------------------------------
function drawGlyph(buf, width, x0, y0, scale, ch, color) {
  const glyph = GLYPHS[ch];
  if (!glyph) return;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      if (glyph[row][col] !== '1') continue;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const px = x0 + col * scale + dx;
          const py = y0 + row * scale + dy;
          const i = (py * width + px) * 3;
          buf[i] = color[0];
          buf[i + 1] = color[1];
          buf[i + 2] = color[2];
        }
      }
    }
  }
}

function drawText(buf, width, x0, y0, scale, text, color) {
  let x = x0;
  for (const ch of text) {
    drawGlyph(buf, width, x, y0, scale, ch, color);
    x += 6 * scale; // 5px glyph + 1px gap
  }
}

function fillRect(buf, width, x0, y0, w, h, color) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const i = (y * width + x) * 3;
      buf[i] = color[0];
      buf[i + 1] = color[1];
      buf[i + 2] = color[2];
    }
  }
}

function render(state, width, height) {
  const buf = new Uint8Array(width * height * 3);
  const BG = [13, 17, 23]; // near-black blue
  const PANEL = [22, 27, 34]; // score strip
  const GRID = [30, 41, 59]; // faint board lines
  const BORDER = [74, 222, 128]; // green border
  const SNAKE = [74, 222, 128]; // green body
  const HEAD = [187, 247, 208]; // pale green head
  const FOOD = [248, 113, 113]; // red food
  const TEXT = [226, 232, 240]; // off-white score text
  const DIM = [100, 116, 139]; // grey hint text

  fillRect(buf, width, 0, 0, width, height, BG);

  // Score strip.
  const stripH = Math.floor(height * 0.09);
  fillRect(buf, width, 0, 0, width, stripH, PANEL);
  const scale = Math.max(4, Math.floor(stripH / 14));
  const textY = Math.floor((stripH - 7 * scale) / 2);
  drawText(buf, width, Math.floor(width * 0.05), textY, scale, 'SCORE', TEXT);
  const scoreStr = String(state.score);
  const digitsW = scoreStr.length * 6 * scale;
  drawText(buf, width, width - Math.floor(width * 0.05) - digitsW, textY, scale, scoreStr, SNAKE);

  // Board geometry: centred, square cells.
  const margin = Math.floor(width * 0.06);
  const boardTop = stripH + margin;
  const boardH = height - boardTop - margin;
  const cell = Math.floor(Math.min((width - margin * 2) / state.cols, boardH / state.rows));
  const boardW = cell * state.cols;
  const boardX = Math.floor((width - boardW) / 2);
  const boardY = boardTop + Math.floor((boardH - cell * state.rows) / 2);

  // Board background + faint grid.
  fillRect(buf, width, boardX, boardY, boardW, cell * state.rows, [17, 24, 39]);
  for (let c = 1; c < state.cols; c++) {
    fillRect(buf, width, boardX + c * cell, boardY, 1, cell * state.rows, GRID);
  }
  for (let r = 1; r < state.rows; r++) {
    fillRect(buf, width, boardX, boardY + r * cell, boardW, 1, GRID);
  }
  // Border.
  fillRect(buf, width, boardX - 3, boardY - 3, boardW + 6, 3, BORDER);
  fillRect(buf, width, boardX - 3, boardY + cell * state.rows, boardW + 6, 3, BORDER);
  fillRect(buf, width, boardX - 3, boardY - 3, 3, cell * state.rows + 6, BORDER);
  fillRect(buf, width, boardX + boardW, boardY - 3, 3, cell * state.rows + 6, BORDER);

  // Food: a filled red square with a small margin inside its cell.
  if (state.food.x >= 0) {
    const fx = boardX + state.food.x * cell;
    const fy = boardY + state.food.y * cell;
    const pad = Math.max(2, Math.floor(cell * 0.18));
    fillRect(buf, width, fx + pad, fy + pad, cell - pad * 2, cell - pad * 2, FOOD);
  }

  // Snake: head pale, body green, each segment slightly inset.
  const pad = Math.max(1, Math.floor(cell * 0.08));
  state.snake.forEach((seg, i) => {
    const sx = boardX + seg.x * cell + pad;
    const sy = boardY + seg.y * cell + pad;
    fillRect(buf, width, sx, sy, cell - pad * 2, cell - pad * 2, i === 0 ? HEAD : SNAKE);
  });

  // Game over: a red band under the score strip signals the end.
  // (The HTML page shows the GAME OVER text in the DOM.)
  if (!state.alive) {
    fillRect(buf, width, 0, stripH - 6, width, 6, FOOD);
  }

  return { data: buf, width, height };
}

// Expose for both environments.
const SnakeGame = { createGame, step, render, COLS, ROWS, POINTS_PER_FOOD };
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SnakeGame;
}
if (typeof window !== 'undefined') {
  window.SnakeGame = SnakeGame;
}
