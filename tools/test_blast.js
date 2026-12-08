// 블록 맞추기 규칙 시험: node tools/test_blast.js
const BB = require("../blast.js");
let n = 0, bad = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log("실패:", msg); } };
const P = (id, k = 0) => ({ ...BB.PIECES.filter((p) => p.id === id)[k], color: 0 });

// 1. 조각 모양: 돌린 모양이 겹치지 않게 만들어짐
ok(BB.PIECES.filter((p) => p.id === "o2").length === 1, "2×2는 한 가지");
ok(BB.PIECES.filter((p) => p.id === "i3").length === 2, "1×3은 가로·세로");
ok(BB.PIECES.filter((p) => p.id === "l4").length === 8, "L은 8가지");
ok(BB.PIECES.filter((p) => p.id === "t4").length === 4, "T는 4가지");
ok(BB.PIECES.every((p) => p.w <= 5 && p.h <= 5 && p.cells.every(([x, y]) => x >= 0 && y >= 0)), "모양이 0부터 5칸 안");
// 2. 새 게임: 조각 3개, 빈 판
{ const s = BB.newGame(); ok(s.tray.length === 3 && s.tray.every(Boolean), "조각 3개"); ok(s.board.flat().every((v) => !v), "빈 판"); ok(!s.over, "시작은 안 끝남"); }
// 3. 놓기: 판 밖·겹침은 안 됨, 놓으면 칸 수만큼 점수
{ const s = BB.newGame(); s.tray = [P("o2"), P("dot"), P("i5")];
  ok(BB.place(s, 0, 7, 0) === null, "판 밖은 못 놓음");
  const r = BB.place(s, 0, 0, 0); ok(r && s.score === 4, "2×2 놓으면 4점");
  ok(s.tray[0] === null, "놓은 조각은 빠짐");
  ok(BB.place(s, 1, 1, 1) === null, "겹치면 못 놓음"); }
// 4. 가로줄 지우기: 1줄 = 칸 수 + 80
{ const s = BB.newGame(); s.tray = [P("i3"), P("dot"), P("dot")];
  for (let x = 0; x < 5; x++) s.board[7][x] = 1;
  const r = BB.place(s, 0, 5, 7); ok(r.n === 1 && r.rows[0] === 7, "가로줄 찾음"); ok(s.board[7].every((v) => !v), "가로줄 지움");
  ok(s.score === 3 + 80 + 500, "1줄 + 판 비우기 점수 " + s.score); }
// 5. 세로줄 지우기
{ const s = BB.newGame(); s.tray = [P("i3", 1), P("dot"), P("dot")]; ok(s.tray[0].h === 3, "세로 1×3");
  for (let y = 3; y < 8; y++) s.board[y][2] = 1; s.board[0][0] = 1;
  const r = BB.place(s, 0, 2, 0); ok(r.n === 1 && r.cols[0] === 2, "세로줄 찾음"); ok(s.board.every((row) => !row[2]), "세로줄 지움"); ok(s.board[0][0] === 1, "다른 칸은 그대로"); }
// 6. 가로+세로 동시에 = 2줄, 40×2×3=240
{ const s = BB.newGame(); s.tray = [P("dot"), P("dot"), P("dot")];
  for (let i = 0; i < 8; i++) { if (i !== 4) { s.board[4][i] = 1; s.board[i][4] = 1; } } s.board[0][0] = 1;
  const r = BB.place(s, 0, 4, 4); ok(r.n === 2, "십자 2줄"); ok(r.gained === 1 + 240, "2줄 점수 " + r.gained); }
// 7. 판 비우기 +500
{ const s = BB.newGame(); s.tray = [P("dot"), P("dot"), P("dot")]; for (let x = 1; x < 8; x++) s.board[0][x] = 1;
  const r = BB.place(s, 0, 0, 0); ok(r.perfect && r.gained === 1 + 80 + 500, "판 비우기 " + r.gained); }
// 8. 연속: 두 번째 지우기는 +50, 세 번 못 지우면 0으로
{ const s = BB.newGame(); s.tray = [P("dot"), P("dot"), P("dot")]; s.board[7][7] = 1;
  for (let x = 1; x < 8; x++) s.board[0][x] = 1; BB.place(s, 0, 0, 0); ok(s.combo === 1, "연속 1");
  for (let x = 1; x < 8; x++) s.board[1][x] = 1; const r = BB.place(s, 1, 0, 1); ok(s.combo === 2 && r.gained === 1 + 80 + 50, "연속 2 보너스 " + r.gained);
  s.tray = [P("dot"), P("dot"), P("dot")]; BB.place(s, 0, 3, 3); BB.place(s, 1, 3, 4); ok(s.combo === 2, "두 번 못 지워도 유지"); BB.place(s, 2, 3, 5); ok(s.combo === 0, "세 번째에 끊김"); }
// 9. 3개 다 놓으면 새로 3개
{ const s = BB.newGame(); s.tray = [P("dot"), P("dot"), P("dot")]; BB.place(s, 0, 0, 0); BB.place(s, 1, 2, 0); ok(s.tray.filter(Boolean).length === 1, "1개 남음");
  BB.place(s, 2, 4, 0); ok(s.tray.length === 3 && s.tray.every(Boolean), "새로 3개"); }
// 10. 끝: 남은 조각을 어디에도 못 놓으면
{ const s = BB.newGame(); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s.board[y][x] = (x + y) % 2 ? 1 : 0;
  s.tray = [P("o2"), P("i2"), P("dot")]; BB.place(s, 2, 0, 0); ok(s.over, "1칸을 놓고 나니 2×2·1×2 놓을 곳 없음 = 끝");
  const t = BB.newGame(); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) t.board[y][x] = (x + y) % 2 ? 1 : 0;
  t.tray = [P("o2"), P("i2"), P("dot")]; t.board[0][0] = 1; t.board[1][1] = 1; ok(BB.canPlace(t.board, P("dot")), "1칸은 놓을 곳 있음");
  t.tray = [P("o2"), P("i2"), null]; ok(BB.checkOver(t), "체크무늬에 2×2·1×2는 끝"); }
// 11. 새 묶음은 되도록 놓을 수 있는 조각을 포함
{ const s = BB.newGame(); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s.board[y][x] = 1; s.board[3][3] = 0;
  let good = 0; for (let i = 0; i < 20; i++) { BB.deal(s); if (s.tray.some((p) => BB.canPlace(s.board, p))) good++; } ok(good >= 18, "1칸 빈 판에도 1칸 조각을 줌 " + good); }
// 12. 저장·불러오기
{ const s = BB.newGame(); BB.place(s, 0, 0, 0) || BB.place(s, 0, 3, 3); const j = JSON.stringify(BB.save(s)); const t = BB.load(JSON.parse(j));
  ok(t.score === s.score && JSON.stringify(t.board) === JSON.stringify(s.board) && t.tray.length === 3, "저장 후 그대로"); ok(typeof t.rand === "function", "rand 다시 붙음"); }
// 13. 미리 보기: 놓기 전에 지워질 줄을 알려줌
{ const b = BB.emptyBoard(); for (let x = 0; x < 6; x++) b[2][x] = 1; const r = BB.fullLines(b, P("i2"), 6, 2); ok(r.rows.length === 1 && r.rows[0] === 2 && !r.cols.length, "미리 보기 가로줄"); ok(!b[2][6], "미리 보기는 판을 안 바꿈"); }
// 14. 아무렇게나 많이 두어도 규칙이 깨지지 않음
{ let games = 0, maxScore = 0;
  for (let g = 0; g < 40; g++) { const s = BB.newGame(); let guard = 0;
    while (!s.over && guard++ < 500) { const i = s.tray.findIndex((p) => p && BB.canPlace(s.board, p)); const p = s.tray[i]; let done = false;
      for (let y = 0; y <= 8 - p.h && !done; y++) for (let x = 0; x <= 8 - p.w && !done; x++) if (BB.fits(s.board, p, x, y)) { BB.place(s, i, x, y); done = true; } }
    games++; maxScore = Math.max(maxScore, s.score); ok(s.board.every((r) => r.every((v) => v >= 0 && v <= 7)), "칸 값 정상"); }
  ok(games === 40 && maxScore > 0, "40판 끝까지 감"); }

console.log(`${n - bad}/${n} 통과`);
process.exit(bad ? 1 : 0);
