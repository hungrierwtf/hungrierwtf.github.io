"use strict";

// Gem Seeker rules, map codes and solver. Nothing in here touches the page.
//
// A board is { height, width, cells }, where cells is a row by row string of:
//   .  empty    w  wall    t  target    x  bat    g  gem
const GemSeeker = (() => {
  const MAX_SIZE = 12;
  const MOVES = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };

  /* ---------- Rules ---------- */

  // Slides every gem and bat as far as it can go.
  // Returns { status, board }, where status is one of:
  //   "normal"
  //   "won"      no gems left
  //   "lost"     a bat hit the target, even if the last gem was absorbed too
  //   "blocked"  nothing could move
  function applyMove(board, move) {
    const { height, width } = board;
    const [dr, dc] = MOVES[move];
    const cells = [...board.cells];
    let changed = false;
    let lost = false;

    // Start from the edge the pieces move towards, so that each piece only
    // meets pieces that have already settled.
    for (let i = 0; i < cells.length; i++) {
      const start = dr > 0 || dc > 0 ? cells.length - 1 - i : i;
      const piece = cells[start];
      if (piece !== "g" && piece !== "x") continue;

      cells[start] = ".";
      let row = Math.floor(start / width);
      let col = start % width;
      let next;
      for (;;) {
        const inside = row + dr >= 0 && row + dr < height && col + dc >= 0 && col + dc < width;
        next = inside ? cells[(row + dr) * width + col + dc] : "w";
        if (next !== ".") break;
        row += dr;
        col += dc;
      }

      if (next === "t") {
        changed = true;
        if (piece === "x") lost = true;
      } else {
        const end = row * width + col;
        cells[end] = piece;
        if (end !== start) changed = true;
      }
    }

    if (!changed) return { status: "blocked", board };
    const status = lost ? "lost" : cells.includes("g") ? "normal" : "won";
    return { status, board: { height, width, cells: cells.join("") } };
  }

  // What stops a map from being played, or "" if it's fine.
  function findProblem(board) {
    if (!board.cells.includes("t")) return "Add a target to play this map.";
    if (!board.cells.includes("g")) return "Add at least one gem to play this map.";
    return "";
  }

  /* ---------- Map codes ---------- */

  // A map code is a hexadecimal number written in base 36, followed by one check
  // character. The hex digits are:
  //   height, width, then the cells row by row:
  //   0    wall
  //   1-C  that many empty cells (runs continue across rows, longer ones are split)
  //   D    target
  //   E    bat
  //   F    gem
  const PIECE_TO_HEX = { w: "0", t: "d", x: "e", g: "f" };
  const HEX_TO_PIECE = { 0: "w", d: "t", e: "x", f: "g" };

  // The ISO 7064 MOD 37,36 check character. It catches any single wrong character
  // and nearly all swapped neighbours.
  function checkCharacter(text) {
    let check = 36;
    for (const ch of text) {
      check = ((check + parseInt(ch, 36)) % 36 || 36) * 2 % 37;
    }
    return ((37 - check) % 36).toString(36);
  }

  function encode({ height, width, cells }) {
    const body = cells.replace(/\.{1,12}|[wtxg]/g, (part) =>
      PIECE_TO_HEX[part] ?? part.length.toString(16));
    const text = BigInt("0x" + height.toString(16) + width.toString(16) + body).toString(36);
    return (text + checkCharacter(text)).toUpperCase();
  }

  // Throws an Error with a readable message if the code isn't a valid map.
  function decode(code) {
    const text = code.trim().toLowerCase();
    if (!text) throw new Error("Enter a map code first.");
    if (!/^[0-9a-z]+$/.test(text)) throw new Error("Map codes only contain letters and numbers.");
    if (text.length > 120) throw new Error("That code is too long to be a map.");

    const number = text.slice(0, -1);
    if (!number || checkCharacter(number) !== text.at(-1)) {
      throw new Error("That code has a typo or is incomplete.");
    }

    let value = 0n;
    for (const ch of number) value = value * 36n + BigInt(parseInt(ch, 36));
    const [height, width, ...body] = [...value.toString(16)].map((digit) => parseInt(digit, 16));
    const cells = body.map((digit) =>
      HEX_TO_PIECE[digit.toString(16)] ?? ".".repeat(digit)).join("");

    const sizeOk = height >= 1 && height <= MAX_SIZE && width >= 1 && width <= MAX_SIZE;
    if (!sizeOk || cells.length !== height * width) {
      throw new Error("That isn't a valid map code.");
    }
    if (cells.split("t").length > 2) throw new Error("That map has more than one target.");
    return { height, width, cells };
  }

  /* ---------- Solver ---------- */

  const SLICE_MS = 25;

  // For each move, lists the lanes pieces slide along. A lane is a line of cells
  // with nothing fixed in between, ordered from the end pieces slide towards.
  // Pieces in an absorbing lane all reach the target.
  function findLanes({ height, width, cells }, openIndex) {
    return Object.values(MOVES).map(([dr, dc]) => {
      const lanes = [];
      const lines = dr ? width : height;
      const length = dr ? height : width;
      for (let line = 0; line < lines; line++) {
        let lane = { absorbs: false, cells: [] };
        lanes.push(lane);
        for (let step = 0; step < length; step++) {
          const along = dr + dc > 0 ? length - 1 - step : step;
          const cell = dr ? along * width + line : line * width + along;
          if (cells[cell] === "w" || cells[cell] === "t") {
            lane = { absorbs: cells[cell] === "t", cells: [] };
            lanes.push(lane);
          } else {
            lane.cells.push(openIndex[cell]);
          }
        }
      }
      return lanes.filter((l) => l.cells.length);
    });
  }

  // Finds a solution with the fewest moves by checking every reachable position,
  // in order of how many moves it takes to get there. It works in short slices so
  // the page stays responsive.
  //
  // Options: limit (positions to check before giving up), onProgress(positions, moves),
  // and isCancelled().
  // Resolves to { status, moves, positions }, where status is one of:
  //   "solved"      moves is an array such as ["u", "l"]
  //   "impossible"  every position was checked
  //   "limit"       gave up, so a solution may still exist
  //   "cancelled"
  async function solve(board, { limit = 2000000, onProgress = () => {}, isCancelled = () => false } = {}) {
    const moveNames = Object.keys(MOVES);
    const openIndex = [];
    let open = 0;
    for (const ch of board.cells) openIndex.push(ch === "w" || ch === "t" ? -1 : open++);
    const lanesByMove = findLanes(board, openIndex);

    // Positions are packed into short strings, with 2 bits per open cell.
    const EMPTY = 0, GEM = 1, BAT = 2;
    const chars = new Array(Math.ceil(open / 8));
    const pack = (position) => {
      chars.fill(0);
      for (let i = 0; i < open; i++) chars[i >> 3] |= position[i] << ((i & 7) * 2);
      return String.fromCharCode(...chars);
    };
    const unpack = (key, position) => {
      for (let i = 0; i < open; i++) position[i] = (key.charCodeAt(i >> 3) >> ((i & 7) * 2)) & 3;
    };

    const current = new Uint8Array(open);
    const next = new Uint8Array(open);
    [...board.cells].forEach((ch, cell) => {
      if (ch === "g") current[openIndex[cell]] = GEM;
      if (ch === "x") current[openIndex[cell]] = BAT;
    });

    const positions = [pack(current)];
    const seen = new Set(positions);
    const cameFrom = [-1]; // previous position * 4 + move
    const pathTo = (index) => {
      const moves = [];
      for (let from = cameFrom[index]; from >= 0; from = cameFrom[from >> 2]) moves.unshift(moveNames[from & 3]);
      return moves;
    };

    let depth = 0;
    let depthEnd = 1; // where the positions at the current depth stop
    let sliceEnd = performance.now() + SLICE_MS;

    for (let index = 0; index < positions.length; index++) {
      if (index === depthEnd) {
        depth++;
        depthEnd = positions.length;
      }
      if ((index & 255) === 0 && performance.now() > sliceEnd) {
        onProgress(positions.length, depth);
        await new Promise((resolve) => setTimeout(resolve));
        if (isCancelled()) return { status: "cancelled", moves: [], positions: positions.length };
        sliceEnd = performance.now() + SLICE_MS;
      }

      unpack(positions[index], current);
      for (let move = 0; move < 4; move++) {
        next.fill(EMPTY);
        let gemsLeft = false;
        let lost = false;
        for (const lane of lanesByMove[move]) {
          const cells = lane.cells;
          let settled = 0;
          for (let i = 0; i < cells.length; i++) {
            const piece = current[cells[i]];
            if (piece === EMPTY) continue;
            if (lane.absorbs) {
              if (piece === BAT) lost = true;
            } else {
              next[cells[settled++]] = piece;
              if (piece === GEM) gemsLeft = true;
            }
          }
          if (lost) break;
        }
        if (lost) continue;
        if (!gemsLeft) {
          return { status: "solved", moves: [...pathTo(index), moveNames[move]], positions: positions.length };
        }
        const key = pack(next);
        if (seen.has(key)) continue;
        if (positions.length >= limit) return { status: "limit", moves: [], positions: positions.length };
        seen.add(key);
        positions.push(key);
        cameFrom.push(index * 4 + move);
      }
    }
    return { status: "impossible", moves: [], positions: positions.length };
  }

  return { MAX_SIZE, applyMove, findProblem, encode, decode, solve };
})();
