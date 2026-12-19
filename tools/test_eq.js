// 등식 만들기 규칙 시험: node tools/test_eq.js
const EQ = require("../eq.js");
let ok = 0, bad = 0;
const t = (cond, msg) => { if (cond) ok++; else { bad++; console.log("✗", msg); } };
const calc = (e) => Function(`return (${e.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-")})`)();

// 계산 규칙
t(EQ.apply(3, "+", 4).v === 7, "더하기");
t(EQ.apply(3, "−", 4).error, "음수 금지");
t(EQ.apply(8, "÷", 3).error, "나누어떨어지지 않음");
t(EQ.apply(8, "÷", 0).error, "0으로 나누기");
t(EQ.apply(8, "÷", 4).v === 2, "나누기");
t(EQ.apply(6, "×", 7).v === 42, "곱하기");

// 풀이 찾기
t(EQ.solve([8, 2, 4], 24), "8 2 4 → 24");
t(EQ.solve([1, 1, 1], 24) === null, "1 1 1 → 24 없음");
t(EQ.solve([3, 3, 8, 8], 24) === null, "3 3 8 8 → 24는 분수가 필요해서 없음");
t(EQ.solve([5], 5).length === 0, "한 개면 그대로");

// 문제 만들기: 범위·숫자 개수·풀이가 맞는지
const rand = EQ.seeded(42);
for (const lv of Object.keys(EQ.LEVELS)) {
  const L = EQ.LEVELS[lv];
  for (let k = 0; k < 150; k++) {
    const p = EQ.newPuzzle(lv, rand);
    t(p.nums.length === L.n && p.nums.every((x) => x >= 1 && x <= 9), `${lv} 숫자`);
    t(p.target >= L.min && p.target <= L.max, `${lv} 목표 범위 ${p.target}`);
    t(!p.nums.includes(p.target), `${lv} 목표가 숫자 그대로가 아님`);
    // 풀이대로 판에서 합치면 목표가 됨
    const st = EQ.newBoard(p);
    for (const [a, op, b] of EQ.solve(p.nums, p.target)) {
      const A = st.blocks.find((x) => x.v === a), B = st.blocks.find((x) => x.v === b && x !== A);
      t(A && B && !EQ.combine(st, A.id, op, B.id).error, `${lv} 풀이 걸음`);
    }
    t(st.done && st.blocks.length === 1 && st.blocks[0].v === p.target, `${lv} 풀이 끝`);
    t(calc(st.blocks[0].e) === p.target, `${lv} 식 글자 계산 ${st.blocks[0].e}=${p.target}`);
    t(calc(EQ.answerText(p)) === p.target, `${lv} 답 식`);
  }
}

// 오늘의 문제: 같은 날은 같고, 날이 다르면 다름
const d1 = EQ.dailyPuzzles("2026-12-19"), d2 = EQ.dailyPuzzles("2026-12-19"), d3 = EQ.dailyPuzzles("2026-12-20");
t(JSON.stringify(d1) === JSON.stringify(d2), "오늘의 문제 같음");
t(JSON.stringify(d1) !== JSON.stringify(d3), "다른 날 다름");
t(d1.length === 5 && d1.map((p) => p.level).join() === EQ.DAILY.join(), "오늘의 문제 5개·난이도");

// 판 조작: 합치기·되돌리기·처음으로·막힘·힌트
const st = EQ.newBoard({ level: "mid", nums: [8, 2, 4, 1], target: 25 });
t(EQ.combine(st, 1, "−", 0).error, "2−8 금지");
t(st.blocks.length === 4 && !st.hist.length, "실패하면 그대로");
let r = EQ.combine(st, 0, "−", 1); // 8−2=6
t(r.block.v === 6 && st.blocks.length === 3 && st.blocks[0].id === r.block.id, "합치면 앞 자리에 새 블록");
r = EQ.combine(st, r.block.id, "×", 2); // 6×4=24
t(r.block.e === "(8−2)×4", "괄호 " + r.block.e);
t(EQ.undo(st) && st.blocks.length === 3, "되돌리기");
t(EQ.reset(st) && st.blocks.length === 4 && st.hist.length === 0, "처음으로");
const h = EQ.hint(st);
t(h && h.idA !== h.idB && st.blocks.some((b) => b.id === h.idA), "힌트");
const r1 = EQ.combine(st, h.idA, h.op, h.idB);
t(!r1.error && r1.block.v === h.r, "힌트대로 합치기");
// 막힘: 8+2+4+1=15 ≠ 25
const s2 = EQ.newBoard({ level: "mid", nums: [8, 2, 4, 1], target: 25 });
let x = EQ.combine(s2, 0, "+", 1).block; x = EQ.combine(s2, x.id, "+", 2).block; const last = EQ.combine(s2, x.id, "+", 3);
t(last.stuck && !last.win && !s2.done, "다 합쳤는데 목표가 아님");
t(EQ.hint(s2) === null, "막힌 상태 힌트 없음");
t(EQ.undo(s2) && s2.blocks.length === 2, "막힌 뒤 되돌리기");
// 식 괄호 여러 경우
const s3 = EQ.newBoard({ level: "mid", nums: [9, 3, 2, 1], target: 1 });
let a = EQ.combine(s3, 1, "−", 2).block;          // 3−2
let b = EQ.combine(s3, 0, "−", a.id).block;       // 9−(3−2)
t(b.e === "9−(3−2)" && calc(b.e) === b.v, "빼기 괄호 " + b.e);
const s4 = EQ.newBoard({ level: "mid", nums: [8, 4, 2, 1], target: 1 });
a = EQ.combine(s4, 1, "×", 2).block;               // 4×2
b = EQ.combine(s4, 0, "÷", a.id).block;            // 8÷(4×2)
t(b.e === "8÷(4×2)" && calc(b.e) === 1, "나누기 괄호 " + b.e);
const s5 = EQ.newBoard({ level: "mid", nums: [8, 4, 2, 1], target: 1 });
a = EQ.combine(s5, 0, "÷", 1).block;               // 8÷4
b = EQ.combine(s5, a.id, "×", 2).block;            // 8÷4×2
t(b.e === "8÷4×2" && calc(b.e) === 4, "괄호 없음 " + b.e);

console.log(`${ok}/${ok + bad} 통과`);
process.exit(bad ? 1 : 0);
