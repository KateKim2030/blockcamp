/* 블록 캠프 — 게임 규칙(화면과 분리). 브라우저에서는 window.BC, node 시험에서는 module.exports.
   판: 가로 10칸 × 세로 20칸. 칸 값은 0(빈칸) 또는 조각 이름("I","O",...). y<0 은 판 위 보이지 않는 줄. */
(function (root) {
  const W = 10, H = 20;
  const SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    O: [[1, 1], [1, 1]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
  };
  const TYPES = Object.keys(SHAPES);

  // 벽 차기(돌릴 때 막히면 옆·위로 살짝 옮겨 보는 순서). [x, y] — y는 아래가 +.
  const K = (a) => a.map(([x, y]) => [x, -y]);
  const KICK = {
    "0>1": K([[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]), "1>0": K([[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]),
    "1>2": K([[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]), "2>1": K([[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]),
    "2>3": K([[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]), "3>2": K([[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]),
    "3>0": K([[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]), "0>3": K([[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]),
  };
  const KICK_I = {
    "0>1": K([[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]), "1>0": K([[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]]),
    "1>2": K([[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]), "2>1": K([[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]),
    "2>3": K([[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]]), "3>2": K([[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]),
    "3>0": K([[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]), "0>3": K([[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]),
  };
  const LINE_PTS = [0, 100, 300, 500, 800];

  function rotCW(m) { const n = m.length; return m.map((row, r) => row.map((_, c) => m[n - 1 - c][r])); }
  function shapeOf(t, rot) { let m = SHAPES[t]; for (let i = 0; i < ((rot % 4) + 4) % 4; i++) m = rotCW(m); return m; }
  function cells(p) {
    const out = [], m = shapeOf(p.t, p.r);
    for (let r = 0; r < m.length; r++) for (let c = 0; c < m.length; c++) if (m[r][c]) out.push([p.x + c, p.y + r]);
    return out;
  }

  function emptyBoard() { return Array.from({ length: H }, () => Array(W).fill(0)); }
  function fits(board, p) {
    return cells(p).every(([x, y]) => x >= 0 && x < W && y < H && (y < 0 || !board[y][x]));
  }

  // 일곱 조각을 한 봉지씩 섞어 꺼냄 — 같은 조각만 오래 안 나오거나 계속 나오는 일이 없음.
  function shuffleBag(rand) {
    const b = TYPES.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    return b;
  }
  function refill(s) { while (s.queue.length < 7) s.queue.push(...shuffleBag(s.rand)); }

  function newGame(opts = {}) {
    const s = {
      board: emptyBoard(), queue: [], hold: null, canHold: true, cur: null,
      score: 0, lines: 0, level: opts.level || 1, startLevel: opts.level || 1,
      over: false, clearing: null, lockResets: 0, lastClear: 0, combo: -1,
      rand: opts.rand || Math.random, pieces: 0,
    };
    refill(s);
    spawn(s);
    return s;
  }

  function spawn(s, t) {
    if (!t) { t = s.queue.shift(); refill(s); }
    const n = SHAPES[t].length;
    const p = { t, r: 0, x: Math.floor((W - n) / 2), y: t === "I" ? -1 : 0 };
    s.cur = p; s.lockResets = 0; s.pieces++;
    if (!fits(s.board, p)) { p.y--; if (!fits(s.board, p)) { s.over = true; } }
    return !s.over;
  }

  function move(s, dx, dy) {
    if (s.over || s.clearing || !s.cur) return false;
    const p = { ...s.cur, x: s.cur.x + dx, y: s.cur.y + dy };
    if (!fits(s.board, p)) return false;
    s.cur = p; return true;
  }

  function rotate(s, dir) {
    if (s.over || s.clearing || !s.cur || s.cur.t === "O") return false;
    const from = s.cur.r, to = (from + dir + 4) % 4;
    const table = (s.cur.t === "I" ? KICK_I : KICK)[from + ">" + to];
    for (const [kx, ky] of table) {
      const p = { ...s.cur, r: to, x: s.cur.x + kx, y: s.cur.y + ky };
      if (fits(s.board, p)) { s.cur = p; return true; }
    }
    return false;
  }

  function ghostY(s) {
    if (!s.cur) return 0;
    let p = { ...s.cur };
    while (fits(s.board, { ...p, y: p.y + 1 })) p.y++;
    return p.y;
  }
  function onGround(s) { return !!s.cur && !fits(s.board, { ...s.cur, y: s.cur.y + 1 }); }

  function softDrop(s) { if (move(s, 0, 1)) { s.score += 1; return true; } return false; }
  function hardDrop(s) {
    if (s.over || s.clearing || !s.cur) return 0;
    const gy = ghostY(s), d = gy - s.cur.y;
    s.cur.y = gy; s.score += 2 * d;
    lock(s);
    return d;
  }

  // 조각을 판에 붙이고 꽉 찬 줄을 찾음. 줄이 있으면 s.clearing 에 담아 두고(화면이 반짝임 효과를 보여줄 시간),
  // finishClear 에서 실제로 지움. 줄이 없으면 바로 다음 조각.
  function lock(s) {
    if (!s.cur) return [];
    let above = false;
    for (const [x, y] of cells(s.cur)) { if (y < 0) above = true; else s.board[y][x] = s.cur.t; }
    s.cur = null; s.canHold = true;
    if (above) { s.over = true; return []; }
    const full = [];
    for (let y = 0; y < H; y++) if (s.board[y].every(Boolean)) full.push(y);
    if (full.length) { s.clearing = full; return full; }
    s.combo = -1; s.lastClear = 0;
    spawn(s);
    return [];
  }

  function finishClear(s) {
    if (!s.clearing) return 0;
    const n = s.clearing.length;
    const rows = new Set(s.clearing);
    s.board = s.board.filter((_, y) => !rows.has(y));
    while (s.board.length < H) s.board.unshift(Array(W).fill(0));
    s.combo++;
    s.score += LINE_PTS[n] * s.level + (s.combo > 0 ? 50 * s.combo * s.level : 0);
    s.lines += n; s.lastClear = n;
    s.level = Math.max(s.startLevel, 1 + Math.floor(s.lines / 10));
    s.clearing = null;
    if (s.board.every((row) => row.every((v) => !v))) s.score += 1000 * s.level; // 판을 싹 비우면 보너스
    spawn(s);
    return n;
  }

  function holdPiece(s) {
    if (s.over || s.clearing || !s.cur || !s.canHold) return false;
    const t = s.cur.t;
    if (s.hold) { const h = s.hold; s.hold = t; spawn(s, h); } else { s.hold = t; spawn(s); }
    s.canHold = false; s.pieces--;
    return true;
  }

  // 한 칸 내려오는 데 걸리는 시간(ms). 단계가 오를수록 빨라짐.
  function gravityMs(level) { return Math.max(1000 * Math.pow(0.8 - (level - 1) * 0.007, level - 1), 16); }

  const api = { W, H, SHAPES, TYPES, shapeOf, cells, fits, newGame, spawn, move, rotate, ghostY, onGround,
    softDrop, hardDrop, lock, finishClear, holdPiece, gravityMs, emptyBoard, LOCK_MS: 500, MAX_RESETS: 15 };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BC = api;
})(this);
