// 규칙 시험: node tools/test.js
const BC = require("../game.js");
let n = 0, bad = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log("실패:", msg); } };
const seq = (s) => { let i = 0; return () => ((i++ * 0.37) % 1); };

// 1. 봉지: 처음 7개는 7종류가 하나씩
{ const s = BC.newGame({ rand: Math.random }); const first = [s.cur.t, ...s.queue.slice(0, 6)]; ok(new Set(first).size === 7, "첫 봉지 7종"); }
// 2. 시작 위치는 판 가운데 맨 위
{ const s = BC.newGame(); const xs = BC.cells(s.cur).map(c => c[0]); ok(Math.min(...xs) >= 3 && Math.max(...xs) <= 6, "가운데 시작"); ok(BC.cells(s.cur).every(c => c[1] >= 0 && c[1] <= 1), "맨 위 시작"); }
// 3. 벽 막힘
{ const s = BC.newGame(); for (let i = 0; i < 12; i++) BC.move(s, -1, 0); ok(Math.min(...BC.cells(s.cur).map(c => c[0])) === 0, "왼쪽 벽"); ok(!BC.move(s, -1, 0), "벽 밖으로 못 감"); }
// 4. 돌리기 4번이면 제자리
{ const s = BC.newGame(); s.cur = { t: "T", r: 0, x: 4, y: 5 }; for (let i = 0; i < 4; i++) BC.rotate(s, 1); ok(s.cur.r === 0 && s.cur.x === 4 && s.cur.y === 5, "4번 돌리면 제자리"); }
// 5. 벽에 붙어서 돌려도 밀려 나와 돌아감 (I 세운 것을 오른쪽 벽에서)
{ const s = BC.newGame(); s.cur = { t: "I", r: 1, x: 7, y: 5 }; ok(BC.fits(s.board, s.cur), "I 세움"); ok(BC.rotate(s, 1), "벽 옆 I 돌리기 성공"); ok(BC.cells(s.cur).every(([x]) => x >= 0 && x < 10), "판 안"); }
// 6. 바로 내리기 = 바닥까지, 2점씩
{ const s = BC.newGame(); s.cur = { t: "O", r: 0, x: 4, y: 0 }; const d = BC.hardDrop(s); ok(d === 18, "O 18칸 내려감 " + d); ok(s.score === 36, "바로 내리기 점수"); ok(s.board[19][4] === "O" && s.board[18][5] === "O", "바닥에 붙음"); }
// 7. 한 줄 지우기 + 점수
{ const s = BC.newGame(); for (let x = 0; x < 9; x++) s.board[19][x] = "L"; s.board[18][0] = "J";
  s.cur = { t: "I", r: 1, x: 7, y: 0 }; BC.hardDrop(s); ok(s.clearing && s.clearing.length === 1 && s.clearing[0] === 19, "꽉 찬 줄 찾음");
  const sc = s.score; BC.finishClear(s); ok(s.lines === 1 && s.score - sc === 100, "1줄 100점"); ok(s.board[19][0] === "J", "윗줄이 내려옴"); ok(s.cur, "다음 조각 나옴"); }
// 8. 네 줄 = 800점 × 단계
{ const s = BC.newGame({ level: 2 }); for (let y = 16; y < 20; y++) for (let x = 0; x < 9; x++) s.board[y][x] = "S"; s.board[15][0] = "T";
  s.cur = { t: "I", r: 1, x: 7, y: 0 }; BC.hardDrop(s); const sc = s.score; BC.finishClear(s); ok(s.score - sc === 1600, "4줄×2단계=1600 " + (s.score - sc)); }
// 9. 싹 비우기 보너스
{ const s = BC.newGame(); for (let x = 0; x < 6; x++) s.board[19][x] = "L"; s.cur = { t: "I", r: 0, x: 6, y: -1 }; BC.hardDrop(s); const sc = s.score; BC.finishClear(s); ok(s.score - sc === 1100, "싹 비우기 +1000"); }
// 10. 연속 지우기 보너스
{ const s = BC.newGame(); s.combo = 0; for (let x = 0; x < 9; x++) s.board[19][x] = "L"; s.board[18][0] = "J"; s.cur = { t: "I", r: 1, x: 7, y: 0 }; BC.hardDrop(s); const sc = s.score; BC.finishClear(s); ok(s.score - sc === 150, "연속 2번째 +50"); }
// 11. 10줄마다 단계 오름
{ const s = BC.newGame(); s.lines = 9; for (let x = 0; x < 9; x++) s.board[19][x] = "L"; s.board[18][0] = "J"; s.cur = { t: "I", r: 1, x: 7, y: 0 }; BC.hardDrop(s); BC.finishClear(s); ok(s.level === 2, "10줄 → 2단계"); }
// 12. 보관: 한 조각에 한 번만
{ const s = BC.newGame(); const t = s.cur.t; ok(BC.holdPiece(s), "보관"); ok(s.hold === t, "보관함에 들어감"); ok(!BC.holdPiece(s), "두 번은 안 됨"); BC.hardDrop(s); if (s.clearing) BC.finishClear(s); ok(BC.holdPiece(s) && s.cur.t === t, "다음 조각에서 꺼내기"); }
// 13. 꽉 차면 끝
{ const s = BC.newGame(); for (let y = 0; y < 20; y++) for (let x = 0; x < 10; x++) if (x !== 0) s.board[y][x] = "Z"; s.cur = { t: "O", r: 0, x: 0, y: -3 }; s.cur.t = "O"; BC.lock(s); ok(s.over, "판 위로 넘치면 끝"); }
{ const s = BC.newGame(); for (let y = 0; y < 3; y++) for (let x = 2; x < 8; x++) s.board[y][x] = "Z"; BC.spawn(s, "T"); ok(s.over, "나올 자리 없으면 끝"); }
// 14. 속도: 단계가 오를수록 빨라짐
ok(BC.gravityMs(1) === 1000 && BC.gravityMs(5) < BC.gravityMs(4) && BC.gravityMs(15) > 0, "떨어지는 속도");
// 15. 아무렇게나 1000판 떨어뜨려도 판이 깨지지 않음
{ let r = 1; const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let g = 0; g < 50; g++) { const s = BC.newGame({ rand }); let k = 0;
    while (!s.over && k++ < 500) { const a = Math.floor(rand() * 6); if (a === 0) BC.move(s, -1, 0); else if (a === 1) BC.move(s, 1, 0); else if (a === 2) BC.rotate(s, 1); else if (a === 3) BC.holdPiece(s); else BC.hardDrop(s); if (s.clearing) BC.finishClear(s); }
    ok(s.board.length === 20 && s.board.every(row => row.length === 10), "판 크기 유지"); } }
console.log(`${n - bad}/${n} 통과`); process.exit(bad ? 1 : 0);
