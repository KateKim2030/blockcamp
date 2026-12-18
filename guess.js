/* 숫자 추리 — 규칙(화면과 분리). 브라우저에서는 window.NG, node 시험에서는 module.exports.
   컴퓨터가 숫자가 겹치지 않는 3·4자리 수를 숨김(0으로 시작해도 됨). 수를 넣을 때마다
   ● = 숫자와 자리까지 맞음, ○ = 숫자는 있는데 자리가 다름. 정해진 횟수 안에 맞히면 성공.
   '오늘의 문제'는 날짜로 정해져서 하루 동안 같은 문제. */
(function (root) {
  const MAX = { 3: 9, 4: 10 };   // 자릿수별 기회
  const LENS = [3, 4];

  // 날짜 글자 → 같은 날엔 늘 같은 난수
  function hash(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function seeded(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function makeSecret(len, rand) {
    const d = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (let i = 9; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    return d.slice(0, len).join("");
  }
  // 맞춰 보기: s = ●(자리까지), b = ○(숫자만)
  function check(secret, guess) {
    let s = 0, b = 0;
    for (let i = 0; i < guess.length; i++) {
      if (guess[i] === secret[i]) s++; else if (secret.includes(guess[i])) b++;
    }
    return { s, b };
  }
  // 넣은 수가 규칙에 맞는지. 맞으면 null, 아니면 알림 문구
  function invalid(guess, len) {
    if (!/^\d+$/.test(guess) || guess.length !== len) return `숫자 ${len}개를 넣어요`;
    if (new Set(guess).size !== len) return "같은 숫자는 한 번만 써요";
    return null;
  }

  function newGame(opts = {}) {
    const len = LENS.includes(opts.len) ? opts.len : 4;
    const daily = opts.day || null;
    const rand = daily ? seeded(hash("blockcamp-guess-" + daily)) : opts.rand || Math.random;
    return { len, max: MAX[len], secret: makeSecret(len, rand), tries: [], over: false, win: false, daily };
  }
  // 한 번 넣기. 잘못된 수는 { error }만 돌려주고 기회를 쓰지 않음
  function guess(st, g) {
    if (st.over) return { error: "이미 끝났어요" };
    const bad = invalid(g, st.len); if (bad) return { error: bad };
    if (st.tries.some((t) => t.g === g)) return { error: "이미 넣어 본 수예요" };
    const r = check(st.secret, g);
    st.tries.push({ g, s: r.s, b: r.b });
    if (r.s === st.len) { st.over = true; st.win = true; }
    else if (st.tries.length >= st.max) st.over = true;
    return { ...r, win: st.win, over: st.over };
  }

  // 지금까지의 힌트와 모두 맞는 후보(답이 될 수 있는 수)
  function allCodes(len) {
    const out = [];
    const rec = (pre) => { if (pre.length === len) { out.push(pre); return; } for (let d = 0; d <= 9; d++) if (!pre.includes(d)) rec(pre + d); };
    rec(""); return out;
  }
  const CODES = { 3: allCodes(3), 4: allCodes(4) };
  function candidates(st) {
    return CODES[st.len].filter((c) => st.tries.every((t) => { const r = check(c, t.g); return r.s === t.s && r.b === t.b; }));
  }

  function save(st) { return JSON.parse(JSON.stringify(st)); }
  function load(o) {
    if (!o || !LENS.includes(o.len) || typeof o.secret !== "string" || !Array.isArray(o.tries)) return null;
    return { ...o, max: MAX[o.len] };
  }

  const api = { MAX, LENS, hash, seeded, makeSecret, check, invalid, newGame, guess, candidates, allCodes, save, load };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.NG = api;
})(this);
