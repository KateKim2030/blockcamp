// 숫자 추리 규칙 시험: node tools/test_guess.js
const NG = require("../guess.js");
let n = 0, bad = 0;
const ok = (c, msg) => { n++; if (!c) { bad++; console.log("실패:", msg); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 1. 맞춰 보기
ok(eq(NG.check("1234", "1234"), { s: 4, b: 0 }), "다 맞음");
ok(eq(NG.check("1234", "4321"), { s: 0, b: 4 }), "자리만 다 다름");
ok(eq(NG.check("1234", "1243"), { s: 2, b: 2 }), "2자리 + 2숫자");
ok(eq(NG.check("1234", "5678"), { s: 0, b: 0 }), "하나도 없음");
ok(eq(NG.check("0123", "0918"), { s: 1, b: 1 }), "0으로 시작");
ok(eq(NG.check("987", "789"), { s: 1, b: 2 }), "3자리");
// 2. 규칙에 맞는 수
ok(NG.invalid("1234", 4) === null, "맞는 수");
ok(NG.invalid("123", 4), "자릿수 모자람");
ok(NG.invalid("1123", 4), "같은 숫자");
ok(NG.invalid("12a4", 4), "숫자 아님");
ok(NG.invalid("0123", 4) === null, "0으로 시작해도 됨");
// 3. 숨긴 수: 자릿수 맞고 숫자 안 겹침
for (let i = 0; i < 200; i++) { const len = i % 2 ? 3 : 4, s = NG.newGame({ len }).secret; if (s.length !== len || new Set(s).size !== len) { ok(false, "숨긴 수 " + s); break; } }
ok(true, "숨긴 수 200개 검사");
{ const g = NG.newGame({ len: 3 }); ok(g.max === 9 && g.len === 3, "3자리는 9번"); const h = NG.newGame(); ok(h.max === 10 && h.len === 4, "기본은 4자리 10번"); }
{ const s = new Set(); for (let i = 0; i < 300; i++) s.add(NG.newGame().secret[0]); ok(s.size === 10, "첫 자리에 0~9가 다 나옴"); }
// 4. 오늘의 문제: 같은 날은 같고 다른 날은 (거의) 다름
{ const a = NG.newGame({ day: "2026-12-19" }), b = NG.newGame({ day: "2026-12-19" }), c = NG.newGame({ day: "2026-12-20" });
  ok(a.secret === b.secret && a.daily === "2026-12-19", "같은 날 같은 문제"); ok(a.secret !== c.secret, "다음 날은 다른 문제");
  const days = new Set(); for (let d = 1; d <= 28; d++) days.add(NG.newGame({ day: "2027-02-" + d }).secret); ok(days.size >= 27, "한 달 문제가 거의 안 겹침 " + days.size); }
// 5. 넣기 흐름: 잘못된 수는 기회를 안 씀, 같은 수 두 번 안 됨, 맞히면 끝
{ const st = NG.newGame(); st.secret = "1234";
  ok(NG.guess(st, "1123").error && st.tries.length === 0, "잘못된 수는 기회 안 씀");
  const r = NG.guess(st, "5678"); ok(r.s === 0 && r.b === 0 && st.tries.length === 1, "한 번 넣음");
  ok(NG.guess(st, "5678").error && st.tries.length === 1, "같은 수 다시 안 됨");
  const w = NG.guess(st, "1234"); ok(w.win && st.over && st.win, "맞히면 성공");
  ok(NG.guess(st, "4321").error, "끝난 뒤엔 못 넣음"); }
// 6. 기회를 다 쓰면 실패
{ const st = NG.newGame({ len: 3 }); st.secret = "012";
  ["345", "346", "347", "348", "349", "356", "357", "358", "359"].forEach((g) => NG.guess(st, g));
  ok(st.over && !st.win && st.tries.length === 9, "9번 다 쓰면 실패"); }
// 7. 후보: 처음엔 전부, 힌트마다 줄고 답은 늘 남음
ok(NG.allCodes(4).length === 5040 && NG.allCodes(3).length === 720, "후보 수 5040·720");
{ const st = NG.newGame(); st.secret = "5079"; ok(NG.candidates(st).length === 5040, "처음엔 5040");
  NG.guess(st, "0123"); const c1 = NG.candidates(st); ok(c1.length < 5040 && c1.includes("5079"), "한 번에 줄고 답 포함 " + c1.length);
  NG.guess(st, "4567"); const c2 = NG.candidates(st); ok(c2.length < c1.length && c2.includes("5079"), "두 번째도 줄어듦 " + c2.length); }
// 8. 저장·불러오기
{ const st = NG.newGame({ len: 3 }); NG.guess(st, st.secret[2] + st.secret[0] + st.secret[1]);
  const t = NG.load(JSON.parse(JSON.stringify(NG.save(st)))); ok(t && t.secret === st.secret && eq(t.tries, st.tries) && t.max === 9, "저장 후 그대로");
  ok(NG.load({ len: 7 }) === null && NG.load(null) === null, "깨진 저장은 버림"); }
// 9. 힌트만으로 풀 수 있음: '후보 중 첫 번째' 넣기로 정해진 기회 안에 다 풀림
for (const len of [3, 4]) {
  let worst = 0, sum = 0; const N = len === 3 ? 720 : 600;
  const codes = NG.allCodes(len);
  for (let i = 0; i < N; i++) {
    const st = NG.newGame({ len }); st.secret = codes[Math.floor((i * codes.length) / N)];
    while (!st.over) NG.guess(st, NG.candidates(st)[0]);
    ok(st.win, `${len}자리 ${st.secret} 풀림`); worst = Math.max(worst, st.tries.length); sum += st.tries.length;
  }
  console.log(`  ${len}자리: 평균 ${(sum / N).toFixed(2)}번, 가장 많이 ${worst}번 (기회 ${NG.MAX[len]})`);
}

console.log(`${n - bad}/${n} 통과`);
process.exit(bad ? 1 : 0);
