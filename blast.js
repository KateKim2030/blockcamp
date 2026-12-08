/* 블록 맞추기 — 규칙(화면과 분리). 브라우저에서는 window.BB, node 시험에서는 module.exports.
   8×8 판에 조각 3개를 끌어다 놓음. 가로줄·세로줄이 꽉 차면 사라짐. 돌리기 없음.
   조각 3개를 다 놓으면 새로 3개. 남은 조각을 어디에도 못 놓으면 끝. */
(function (root) {
  const N = 8;

  // 조각 기본 모양([x, y] 칸 목록)과 나오는 비율. 돌린·뒤집은 모양은 아래에서 만들어 따로 셈.
  const BASE = [
    { id: "dot", w: 3, cells: [[0, 0]] },
    { id: "i2", w: 5, cells: [[0, 0], [1, 0]] },
    { id: "i3", w: 6, cells: [[0, 0], [1, 0], [2, 0]] },
    { id: "i4", w: 5, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
    { id: "i5", w: 3, cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]] },
    { id: "o2", w: 6, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
    { id: "o3", w: 2, cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]] },
    { id: "r23", w: 3, cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
    { id: "v3", w: 6, cells: [[0, 0], [0, 1], [1, 1]] },
    { id: "l4", w: 6, cells: [[0, 0], [0, 1], [0, 2], [1, 2]] },
    { id: "t4", w: 5, cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
    { id: "s4", w: 4, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    { id: "v5", w: 3, cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] },
  ];
  const norm = (cs) => {
    const mx = Math.min(...cs.map((c) => c[0])), my = Math.min(...cs.map((c) => c[1]));
    return cs.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  };
  const key = (cs) => cs.map((c) => c.join(",")).join(" ");
  const PIECES = [];
  BASE.forEach((b, bi) => {
    const seen = new Set(), forms = [];
    let cs = b.cells;
    for (let flip = 0; flip < 2; flip++) {
      for (let r = 0; r < 4; r++) {
        const n = norm(cs), k = key(n);
        if (!seen.has(k)) { seen.add(k); forms.push(n); }
        cs = cs.map(([x, y]) => [-y, x]); // 90도 돌림
      }
      cs = b.cells.map(([x, y]) => [-x, y]); // 좌우 뒤집음
    }
    // 모양마다 나오는 비율 b.w를 돌린 가짓수로 나눠, 많이 돌아가는 모양이 너무 자주 나오지 않게
    forms.forEach((cells) => PIECES.push({
      id: b.id, cells, color: bi % 7,
      w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1, weight: b.w / forms.length,
    }));
  });
  const TOTAL = PIECES.reduce((a, p) => a + p.weight, 0);

  function emptyBoard() { return Array.from({ length: N }, () => Array(N).fill(0)); }
  function pick(rand) {
    let r = rand() * TOTAL;
    for (const p of PIECES) { r -= p.weight; if (r < 0) return p; }
    return PIECES[PIECES.length - 1];
  }
  function fits(board, p, x, y) {
    return p.cells.every(([cx, cy]) => { const X = x + cx, Y = y + cy; return X >= 0 && Y >= 0 && X < N && Y < N && !board[Y][X]; });
  }
  function canPlace(board, p) {
    for (let y = 0; y <= N - p.h; y++) for (let x = 0; x <= N - p.w; x++) if (fits(board, p, x, y)) return true;
    return false;
  }
  // 놓으면 꽉 차는 줄(미리 보기·지우기 둘 다 씀)
  function fullLines(board, p, x, y) {
    const b = board.map((r) => r.slice());
    if (p) p.cells.forEach(([cx, cy]) => (b[y + cy][x + cx] = 1));
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) {
      if (b[i].every(Boolean)) rows.push(i);
      if (b.every((r) => r[i])) cols.push(i);
    }
    return { rows, cols };
  }

  // 새 조각 3개. 판에 놓을 수 있는 조각이 하나도 없는 묶음은 되도록 피함(30번까지 다시 뽑음).
  function deal(s) {
    let tray;
    for (let i = 0; i < 30; i++) {
      tray = [pick(s.rand), pick(s.rand), pick(s.rand)];
      if (tray.some((p) => canPlace(s.board, p))) break;
    }
    s.tray = tray.map((p) => ({ ...p, color: Math.floor(s.rand() * 7) }));
  }

  function newGame(opts = {}) {
    const s = { board: emptyBoard(), tray: [], score: 0, lines: 0, combo: 0, sinceClear: 0, placed: 0, over: false, rand: opts.rand || Math.random };
    deal(s);
    return s;
  }

  function checkOver(s) { s.over = !s.tray.some((p) => p && canPlace(s.board, p)); return s.over; }

  // 점수: 놓은 칸 수 + 줄 지우기 40×n×(n+1) + 연속 보너스 50×(연속−1)×n + 판 비우기 500.
  // 연속: 줄을 지울 때마다 1씩 오르고, 세 번 연달아 못 지우면 0으로.
  function place(s, i, x, y) {
    const p = s.tray[i];
    if (s.over || !p || !fits(s.board, p, x, y)) return null;
    p.cells.forEach(([cx, cy]) => (s.board[y + cy][x + cx] = p.color + 1));
    s.tray[i] = null; s.placed++;
    let gained = p.cells.length;
    const { rows, cols } = fullLines(s.board, null);
    const n = rows.length + cols.length;
    let perfect = false;
    if (n) {
      rows.forEach((r) => s.board[r].fill(0));
      cols.forEach((c) => s.board.forEach((row) => (row[c] = 0)));
      s.combo++; s.sinceClear = 0; s.lines += n;
      gained += 40 * n * (n + 1) + (s.combo > 1 ? 50 * (s.combo - 1) * n : 0);
      if (s.board.every((r) => r.every((v) => !v))) { gained += 500; perfect = true; }
    } else if (++s.sinceClear >= 3) s.combo = 0;
    s.score += gained;
    if (s.tray.every((t) => !t)) deal(s);
    checkOver(s);
    return { rows, cols, n, gained, perfect, combo: s.combo };
  }

  // 저장(localStorage)용: 함수(rand)는 빼고, 불러올 때 다시 붙임
  function save(s) { const { rand, ...rest } = s; return JSON.parse(JSON.stringify(rest)); }
  function load(o, rand) { const s = { ...o, rand: rand || Math.random }; checkOver(s); return s; }

  const api = { N, PIECES, BASE, emptyBoard, fits, canPlace, fullLines, deal, newGame, place, checkOver, save, load };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BB = api;
})(this);
