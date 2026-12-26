"use strict";

const PIECES = { w: "Wall", g: "Gem", x: "Bat", t: "Target", ".": "Empty" };
const ARROWS = { u: "↑", d: "↓", l: "←", r: "→" };
const MOVE_NAMES = { u: "up", d: "down", l: "left", r: "right" };
const KEYS = {
  ArrowUp: "u", ArrowDown: "d", ArrowLeft: "l", ArrowRight: "r",
  w: "u", s: "d", a: "l", d: "r",
};

// Map codes, in the order they appear in the menu. The format is described in gemseeker-engine.js.
const SAMPLES = [
  "2X0EFUJ9AUPCL",
  "KPO4NB2VBZMYQC",
  "KRRQ8PCIXJ6JL4",
  "KQ5G0G3S0PJPHT",
  "1KY5LYPWZPFNJ8",
  "MDKSPLFHTDP77E6YWS1SX",
  "326FHUTPF7I21941J42M",
];

const STORAGE_KEY = "totm-gem-seeker-map";
const AUTOPLAY_MS = 450;
const SWIPE_PX = 24;

const $ = (id) => document.getElementById(id);
const canvas = $("board");

/* ---------- State ---------- */

let mode = "edit";
let brush = "w";
let linkError = ""; // why the map in the page's address couldn't be loaded

// Every version of the map since the page opened, for undo in the editor.
const edits = { maps: [loadMap()], index: 0 };
const currentMap = () => edits.maps[edits.index];

// The moves played on the current map. boards[i] is the board after i moves, and
// index is where you are now. Moves past index are ones you can redo, which is
// also where a found solution goes.
let game = newGame(currentMap());

let preview = null; // unfinished edit: a brush stroke or a size slider being dragged
let solving = null; // the running search, if any
let autoplayTimer = 0;

function newGame(map) {
  return { moves: [], boards: [map], statuses: ["normal"], index: 0 };
}

// The map comes from the page's address if it has one (gemseeker.html#CODE),
// then from the last visit.
function loadMap() {
  const linked = location.hash.slice(1);
  try {
    if (linked) return GemSeeker.decode(linked);
  } catch (err) {
    linkError = err.message;
  }
  try {
    const code = localStorage.getItem(STORAGE_KEY);
    if (code) return GemSeeker.decode(code);
  } catch (err) {
    // Storage is blocked or the saved map is damaged, so start from a sample.
  }
  return GemSeeker.decode(SAMPLES[0]);
}

// Keeps the address in step with the map, without filling up the Back button.
function updateAddress() {
  history.replaceState(null, "", `#${GemSeeker.encode(currentMap())}`);
}

function mapChanged() {
  stopEverything();
  game = newGame(currentMap());
  $("solveMessage").textContent = "";
  $("codeMessage").textContent = "";
  updateAddress();
  try {
    localStorage.setItem(STORAGE_KEY, GemSeeker.encode(currentMap()));
  } catch (err) {
    // Without storage the map just isn't remembered.
  }
  render();
}

function commitMap(map) {
  preview = null;
  const old = currentMap();
  if (map.cells === old.cells && map.height === old.height && map.width === old.width) return render();
  edits.maps.length = edits.index + 1;
  edits.maps.push(map);
  edits.index++;
  mapChanged();
}

function setMode(newMode) {
  if (newMode === "play" && GemSeeker.findProblem(currentMap())) return;
  stopEverything();
  mode = newMode;
  render();
}

/* ---------- Editing ---------- */

function withPiece(map, cell, piece) {
  let cells = map.cells;
  if (piece === "t") cells = cells.replace("t", "."); // there's only ever one target
  return { ...map, cells: cells.slice(0, cell) + piece + cells.slice(cell + 1) };
}

function resized(map, height, width) {
  let cells = "";
  for (let row = 0; row < height; row++) {
    const old = row < map.height ? map.cells.slice(row * map.width, (row + 1) * map.width) : "";
    cells += old.slice(0, width).padEnd(width, ".");
  }
  return { height, width, cells };
}

function previewSize() {
  preview = resized(currentMap(), Number($("height").value), Number($("width").value));
  render();
}

function loadCode() {
  try {
    commitMap(GemSeeker.decode($("code").value));
    $("codeMessage").textContent = "";
    $("code").value = GemSeeker.encode(currentMap());
  } catch (err) {
    $("codeMessage").textContent = err.message;
  }
}

async function copyCode() {
  const code = GemSeeker.encode(currentMap());
  $("code").value = code;
  try {
    await navigator.clipboard.writeText(code);
    $("codeMessage").textContent = "Copied.";
  } catch (err) {
    $("code").select();
    $("codeMessage").textContent = "Couldn't copy automatically. The code is selected, so copy it from there.";
  }
}

/* ---------- Playing ---------- */

const isOver = () => game.statuses[game.index] !== "normal";

function play(move) {
  if (mode !== "play" || isOver()) return;
  stopEverything();
  if (game.moves[game.index] === move) return goTo(game.index + 1); // follows the moves already listed
  const { status, board } = GemSeeker.applyMove(game.boards[game.index], move);
  if (status === "blocked") return;
  dropFutureMoves();
  addMove(move, status, board);
  $("solveMessage").textContent = "";
  goTo(game.index + 1);
}

function dropFutureMoves() {
  game.moves.length = game.index;
  game.boards.length = game.statuses.length = game.index + 1;
}

function addMove(move, status, board) {
  game.moves.push(move);
  game.statuses.push(status);
  game.boards.push(board);
}

function goTo(index) {
  game.index = index;
  render();
}

function step(by) {
  stopEverything();
  const history = mode === "edit" ? edits : game;
  const last = (mode === "edit" ? edits.maps : game.boards).length - 1;
  const index = history.index + by;
  if (index < 0 || index > last) return;
  history.index = index;
  if (mode === "edit") {
    preview = null;
    mapChanged();
  } else render();
}

function toggleAutoplay() {
  if (autoplayTimer) {
    stopEverything();
    return render();
  }
  autoplayTimer = setInterval(() => {
    game.index++;
    if (game.index >= game.moves.length) stopAutoplay();
    render();
  }, AUTOPLAY_MS);
  render();
}

function stopAutoplay() {
  clearInterval(autoplayTimer);
  autoplayTimer = 0;
}

// Any manual action interrupts autoplay and cancels a running search.
function stopEverything() {
  stopAutoplay();
  if (solving) {
    solving.cancelled = true;
    solving = null;
    $("solveMessage").textContent = "Search cancelled.";
  }
}

async function solve() {
  if (solving) {
    stopEverything();
    return render();
  }
  stopEverything();
  const search = { cancelled: false };
  solving = search;
  $("solveMessage").textContent = "Searching…";
  render();

  const result = await GemSeeker.solve(game.boards[game.index], {
    isCancelled: () => search.cancelled,
    onProgress: (positions, moves) => {
      if (!search.cancelled) {
        $("solveMessage").textContent = `Searching… ${positions.toLocaleString()} positions, ${moves} moves deep`;
      }
    },
  });
  if (search.cancelled) return;
  solving = null;

  const checked = result.positions.toLocaleString();
  if (result.status === "solved") {
    dropFutureMoves();
    for (const move of result.moves) {
      const { status, board } = GemSeeker.applyMove(game.boards[game.boards.length - 1], move);
      addMove(move, status, board);
    }
    const count = result.moves.length;
    $("solveMessage").textContent =
      `Solved in ${count} move${count === 1 ? "" : "s"}, the fewest possible. Step through with Redo, or press Play moves.`;
  } else if (result.status === "impossible") {
    $("solveMessage").textContent = `No solution from here. Every reachable position was checked (${checked}).`;
  } else {
    $("solveMessage").textContent = `Gave up after ${checked} positions. There may still be a solution.`;
  }
  render();
}

/* ---------- Drawing ---------- */

const COLORS = {
  floor: "#0d0b14", line: "#2a2439", wall: "#5d5282", wallEdge: "#8679b3",
  g: "#ff8f6b", x: "#25e6cf", t: "#ffd92e",
};

const shownBoard = () => (mode === "edit" ? preview ?? currentMap() : game.boards[game.index]);

function drawBoard() {
  const { height, width, cells } = shownBoard();
  canvas.style.aspectRatio = `${width} / ${height}`;
  canvas.style.setProperty("--ratio", width / height);
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);

  // From here on, one unit is one cell.
  const ctx = canvas.getContext("2d");
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 0.02;
  ctx.beginPath();
  for (let col = 1; col < width; col++) { ctx.moveTo(col, 0); ctx.lineTo(col, height); }
  for (let row = 1; row < height; row++) { ctx.moveTo(0, row); ctx.lineTo(width, row); }
  ctx.stroke();

  [...cells].forEach((piece, cell) => {
    if (piece === ".") return;
    ctx.save();
    ctx.translate(cell % width, Math.floor(cell / width));
    drawPiece(ctx, piece);
    ctx.restore();
  });
}

function drawPiece(ctx, piece) {
  const shape = (points) => {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
  };
  ctx.fillStyle = ctx.strokeStyle = COLORS[piece];
  if (piece === "w") {
    ctx.fillStyle = COLORS.wall;
    ctx.fillRect(0, 0, 1, 1);
    ctx.strokeStyle = COLORS.wallEdge;
    ctx.lineWidth = 0.05;
    ctx.strokeRect(0.08, 0.08, 0.84, 0.84);
  } else if (piece === "g") {
    shape([[0.28, 0.24], [0.72, 0.24], [0.88, 0.44], [0.5, 0.84], [0.12, 0.44]]);
    ctx.fill();
    ctx.strokeStyle = COLORS.floor;
    ctx.lineWidth = 0.04;
    ctx.beginPath();
    ctx.moveTo(0.12, 0.44); ctx.lineTo(0.88, 0.44);
    ctx.moveTo(0.38, 0.44); ctx.lineTo(0.5, 0.84); ctx.lineTo(0.62, 0.44);
    ctx.stroke();
  } else if (piece === "x") {
    shape([[0.06, 0.3], [0.34, 0.42], [0.38, 0.24], [0.5, 0.34], [0.62, 0.24], [0.66, 0.42], [0.94, 0.3],
      [0.84, 0.66], [0.68, 0.6], [0.5, 0.8], [0.32, 0.6], [0.16, 0.66]]);
    ctx.fill();
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0.41, 0.44, 0.06, 0.08);
    ctx.fillRect(0.53, 0.44, 0.06, 0.08);
  } else if (piece === "t") {
    ctx.lineWidth = 0.1;
    ctx.beginPath();
    ctx.arc(0.5, 0.5, 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.5, 0.5, 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ---------- Page ---------- */

function statusText() {
  if (mode === "edit") return GemSeeker.findProblem(shownBoard()) || "Click or drag on the map to place pieces.";
  const status = game.statuses[game.index];
  const count = `${game.index} move${game.index === 1 ? "" : "s"}`;
  if (status === "won") return `Solved in ${count}!`;
  if (status === "lost") return "A bat hit the target. Undo or reset to try again.";
  return count;
}

function renderMoves() {
  $("moves").replaceChildren(...game.moves.map((move, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = ARROWS[move];
    button.className = i < game.index ? "done" : "";
    button.setAttribute("aria-label", `Go to move ${i + 1}, ${MOVE_NAMES[move]}`);
    if (i === game.index - 1) button.setAttribute("aria-current", "step");
    button.addEventListener("click", () => {
      stopEverything();
      goTo(i + 1);
      $("moves").children[i].firstChild.focus();
    });
    const item = document.createElement("li");
    item.append(button);
    return item;
  }));
}

function render() {
  const editing = mode === "edit";
  document.body.dataset.mode = mode;
  $("editMode").setAttribute("aria-pressed", String(editing));
  $("playMode").setAttribute("aria-pressed", String(!editing));
  $("playMode").disabled = Boolean(GemSeeker.findProblem(shownBoard()));
  $("status").textContent = statusText();

  $("undo").disabled = (editing ? edits : game).index === 0;
  $("redo").disabled = editing ? edits.index === edits.maps.length - 1 : game.index === game.moves.length;

  if (editing) {
    const board = shownBoard();
    $("height").value = $("heightValue").value = board.height;
    $("width").value = $("widthValue").value = board.width;
    const code = GemSeeker.encode(board);
    // Leave the box alone while someone is typing in it.
    if (document.activeElement !== $("code")) $("code").value = code;
    $("samples").value = SAMPLES.includes(code) ? code : "";
    for (const chip of $("pieces").children) {
      chip.setAttribute("aria-pressed", String(chip.dataset.piece === brush));
    }
  } else {
    $("reset").disabled = game.index === 0;
    $("solve").textContent = solving ? "Cancel search" : "Solve from here";
    $("solve").disabled = isOver();
    $("autoplay").textContent = autoplayTimer ? "Pause" : "Play moves";
    $("autoplay").disabled = Boolean(solving) || game.index === game.moves.length;
    renderMoves();
  }
  drawBoard();
}

/* ---------- Board input ---------- */

let stroke = null; // the piece being painted
let swipe = null;  // where a swipe started

function cellAt(event) {
  const { height, width } = shownBoard();
  const box = canvas.getBoundingClientRect();
  const col = Math.floor(((event.clientX - box.left) / box.width) * width);
  const row = Math.floor(((event.clientY - box.top) / box.height) * height);
  return row >= 0 && row < height && col >= 0 && col < width ? row * width + col : -1;
}

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  if (mode === "play") {
    swipe = { x: event.clientX, y: event.clientY };
    return;
  }
  const cell = cellAt(event);
  if (cell < 0) return;
  // Starting on a matching piece erases instead.
  stroke = { piece: currentMap().cells[cell] === brush ? "." : brush, last: -1 };
  preview = currentMap();
  paint(cell);
});

canvas.addEventListener("pointermove", (event) => {
  if (stroke) paint(cellAt(event));
});

function paint(cell) {
  if (cell < 0 || cell === stroke.last) return;
  stroke.last = cell;
  preview = withPiece(preview, cell, stroke.piece);
  render();
}

canvas.addEventListener("pointerup", (event) => {
  if (stroke) {
    stroke = null;
    commitMap(preview);
  } else if (swipe) {
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
    if (Math.abs(dx) > Math.abs(dy)) play(dx > 0 ? "r" : "l");
    else play(dy > 0 ? "d" : "u");
  }
});

canvas.addEventListener("pointercancel", () => {
  stroke = swipe = preview = null;
  render();
});

/* ---------- Setup ---------- */

document.addEventListener("keydown", (event) => {
  if (stroke || event.target.closest("input:not([type=range]), select, textarea")) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (event.ctrlKey || event.metaKey) {
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    step(key === "y" || event.shiftKey ? 1 : -1);
  } else if (mode === "play" && !event.altKey && KEYS[key]) {
    event.preventDefault(); // stops the arrow keys from scrolling
    play(KEYS[key]);
  }
});

for (const [piece, label] of Object.entries(PIECES)) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.textContent = label;
  chip.dataset.piece = piece;
  chip.addEventListener("click", () => {
    brush = piece;
    render();
  });
  $("pieces").append(chip);
}

$("samples").append(new Option("Choose a map", ""), ...SAMPLES.map((code, i) => {
  const { height, width } = GemSeeker.decode(code);
  return new Option(`Map ${i + 1} (${width} wide, ${height} high)`, code);
}));
$("samples").addEventListener("change", () => {
  if ($("samples").value) commitMap(GemSeeker.decode($("samples").value));
});

$("editMode").addEventListener("click", () => setMode("edit"));
$("playMode").addEventListener("click", () => setMode("play"));
$("undo").addEventListener("click", () => step(-1));
$("redo").addEventListener("click", () => step(1));
$("reset").addEventListener("click", () => {
  stopEverything();
  goTo(0);
});
$("clear").addEventListener("click", () => {
  const { height, width } = currentMap();
  commitMap({ height, width, cells: ".".repeat(height * width) });
});
for (const id of ["height", "width"]) {
  $(id).addEventListener("input", previewSize);
  $(id).addEventListener("change", () => { if (preview) commitMap(preview); });
}
$("codeForm").addEventListener("submit", (event) => {
  event.preventDefault();
  loadCode();
});
$("copy").addEventListener("click", copyCode);
for (const button of document.querySelectorAll("[data-move]")) {
  button.addEventListener("click", () => play(button.dataset.move));
}
$("solve").addEventListener("click", solve);
$("autoplay").addEventListener("click", toggleAutoplay);
window.addEventListener("resize", drawBoard);

// Someone pasted another map's link into this tab, or edited the address.
window.addEventListener("hashchange", () => {
  setMode("edit");
  $("code").value = location.hash.slice(1);
  if ($("code").value) loadCode();
  updateAddress();
});

render();
updateAddress();
if (linkError) $("codeMessage").textContent = `Couldn't load the map in the link. ${linkError}`;
