/* 등식 만들기 — 규칙(화면과 분리). 브라우저에서는 window.EQ, node 시험에서는 module.exports.
   숫자 블록 몇 개와 목표 수가 나옴. 블록 두 개를 + − × ÷ 로 합치면 새 블록 하나가 됨.
   블록을 모두 써서 마지막 한 개가 목표 수가 되면 성공.
   계산 중간값은 0 이상의 정수만(빼서 음수가 되거나 나누어떨어지지 않으면 못 합침).
   문제는 늘 풀 수 있는 것만 냄. '오늘의 문제'는 날짜로 정해져서 하루 동안 같음. */
(function (root) {
  const OPS = ["+", "−", "×", "÷"];
  const LEVELS = {
    easy: { n: 3, min: 5, max: 30, name: "쉬움" },
    mid: { n: 4, min: 10, max: 60, name: "보통" },
    hard: { n: 5, min: 20, max: 150, name: "어려움" },
  };
  const DAILY = ["easy", "mid", "mid", "hard", "hard"]; // 오늘의 문제 5개

  function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // 두 수 계산. 안 되면 { error }
  function apply(a, op, b) {
    if (op === "+") return { v: a + b };
    if (op === "×") return { v: a * b };
    if (op === "−") return a - b < 0 ? { error: "빼면 0보다 작아져요. 큰 수를 먼저 골라요" } : { v: a - b };
    if (op === "÷") {
      if (b === 0) return { error: "0으로는 나눌 수 없어요" };
      return a % b ? { error: `${a} ÷ ${b}는 나누어떨어지지 않아요` } : { v: a / b };
    }
    return { error: "모르는 기호예요" };
  }

  // 수 묶음으로 만들 수 있는 모든 값 → 그 값을 만드는 순서(steps: [a, op, b, 결과]...)
  // 같은 수 묶음은 다시 계산하지 않음(정렬한 값을 열쇠로 기억)
  const MEMO = new Map();
  function reach(vals) {
    const key = vals.slice().sort((x, y) => x - y).join(",");
    if (MEMO.has(key)) return MEMO.get(key);
    const out = new Map();
    if (vals.length === 1) out.set(vals[0], []);
    for (let i = 0; i < vals.length; i++) for (let j = i + 1; j < vals.length; j++) {
      const rest = vals.filter((_, k) => k !== i && k !== j);
      const a = vals[i], b = vals[j];
      const tries = [[a, "+", b], [a, "×", b], a >= b ? [a, "−", b] : [b, "−", a]];
      if (b && a % b === 0) tries.push([a, "÷", b]);
      if (a && b % a === 0 && a !== b) tries.push([b, "÷", a]);
      for (const [x, op, y] of tries) {
        const r = apply(x, op, y).v;
        for (const [v, steps] of reach(rest.concat(r))) if (!out.has(v)) out.set(v, [[x, op, y, r], ...steps]);
      }
    }
    if (MEMO.size > 50000) MEMO.clear();
    MEMO.set(key, out);
    return out;
  }
  // 지금 블록 값들로 목표를 만드는 순서. 못 만들면 null
  function solve(vals, target) { const s = reach(vals).get(target); return s ? s : null; }

  // 문제 하나: 1~9 숫자 n개 + 범위 안의 목표(모두 더하기만으로 되는 목표는 보통·어려움에서 뺌)
  function newPuzzle(level, rand = Math.random) {
    const L = LEVELS[level] || LEVELS.mid;
    for (let guard = 0; guard < 200; guard++) {
      const nums = Array.from({ length: L.n }, () => 1 + Math.floor(rand() * 9));
      const sum = nums.reduce((s, x) => s + x, 0);
      const map = reach(nums);
      const cands = [...map.keys()].filter((v) => v >= L.min && v <= L.max && !nums.includes(v) && (level === "easy" || v !== sum)).sort((x, y) => x - y);
      if (cands.length < 3) continue;
      const target = cands[Math.floor(rand() * cands.length)];
      return { level: level in LEVELS ? level : "mid", nums, target };
    }
    return { level: "easy", nums: [2, 3, 4], target: 14 };
  }
  function dailyPuzzles(day) {
    const rand = seeded(hash("blockcamp-eq-" + day));
    return DAILY.map((lv) => newPuzzle(lv, rand));
  }

  // 판: 블록(id, v, e=식, t=맨 바깥 기호), 되돌리기용 기록
  function newBoard(p) {
    return { nums: p.nums.slice(), target: p.target, level: p.level, next: p.nums.length,
      blocks: p.nums.map((v, i) => ({ id: i, v, e: String(v), t: "" })), hist: [], done: false };
  }
  // 식 글자: 안쪽 식이 더 약한 계산이면 괄호
  function wrap(b, op, right) {
    if (!b.t) return b.e;
    const weak = b.t === "+" || b.t === "−";
    const need = ((op === "×" || op === "÷") && weak) || (right && op === "−" && weak) || (right && op === "÷" && !weak);
    return need ? `(${b.e})` : b.e;
  }
  function combine(st, idA, op, idB) {
    if (st.done) return { error: "이미 끝났어요" };
    if (idA === idB) return { error: "다른 블록을 골라요" };
    const A = st.blocks.find((b) => b.id === idA), B = st.blocks.find((b) => b.id === idB);
    if (!A || !B) return { error: "블록이 없어요" };
    const r = apply(A.v, op, B.v);
    if (r.error) return { error: r.error };
    st.hist.push(st.blocks.map((b) => ({ ...b })));
    const nb = { id: st.next++, v: r.v, e: `${wrap(A, op, false)}${op}${wrap(B, op, true)}`, t: op };
    const at = st.blocks.indexOf(A);
    st.blocks = st.blocks.filter((b) => b !== A && b !== B);
    st.blocks.splice(Math.min(at, st.blocks.length), 0, nb);
    const win = st.blocks.length === 1 && nb.v === st.target;
    if (win) st.done = true;
    return { block: nb, win, stuck: st.blocks.length === 1 && !win };
  }
  function undo(st) { if (st.done || !st.hist.length) return false; st.blocks = st.hist.pop(); return true; }
  function reset(st) { if (st.done || !st.hist.length) return false; st.blocks = st.hist[0]; st.hist = []; return true; }
  // 힌트: 지금 블록으로 할 수 있는 다음 한 걸음. 못 만들면 null
  function hint(st) {
    const steps = solve(st.blocks.map((b) => b.v), st.target);
    if (!steps) return null;
    if (!steps.length) return { done: true };
    const [a, op, b, r] = steps[0];
    const A = st.blocks.find((x) => x.v === a), B = st.blocks.find((x) => x.v === b && x !== A);
    return { a, op, b, r, idA: A.id, idB: B.id, steps };
  }
  // 답 식 한 줄(처음 숫자로)
  function answerText(p) {
    const st = newBoard(p);
    const steps = solve(p.nums, p.target) || [];
    for (const [a, op, b] of steps) {
      const A = st.blocks.find((x) => x.v === a), B = st.blocks.find((x) => x.v === b && x !== A);
      combine(st, A.id, op, B.id);
    }
    return st.blocks[0].e;
  }

  const api = { OPS, LEVELS, DAILY, hash, seeded, apply, reach, solve, newPuzzle, dailyPuzzles, newBoard, combine, undo, reset, hint, answerText };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.EQ = api;
})(this);
