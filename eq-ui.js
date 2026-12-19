/* 등식 만들기 — 화면·조작. 규칙은 eq.js(EQ), 공통 도구($, SAVE, store, tone, SFX, MODE, setMode, openSettings, pickGame, dayKey)는 앞 파일들.
   놀이 세 가지: 오늘의 문제(5문제, 시간 재기, 힌트 +20초) · 연습(시간 제한 없음) · 90초 도전(시간 안에 몇 문제).
   저장: SAVE.eq(하던 판), SAVE.edailyPending(풀다 만 오늘의 문제), SAVE.edaily(오늘 결과), SAVE.estats, SAVE.elv(난이도) */
let ES = null;        // { kind: daily|practice|attack, level, board, puzzles, idx, ms, hints, solved, day, over, wait }
let ESEL = null, EOP = null, emsgT = 0, eSaveT = 0, eLastTick = 0;
const ATTACK_MS = 90000, HINT_PENALTY = 20000;

if (!SAVE.estats || typeof SAVE.estats !== "object") SAVE.estats = {};
if (!["easy", "mid", "hard"].includes(SAVE.elv)) SAVE.elv = "mid";
const est = () => Object.assign(SAVE.estats, { solved: SAVE.estats.solved || 0, attack: SAVE.estats.attack || {}, days: SAVE.estats.days || 0 });
const eDailyDone = () => (SAVE.edaily && SAVE.edaily.day === dayKey() ? SAVE.edaily : null);
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const lvName = (lv) => EQ.LEVELS[lv].name;
function ekindText() { return !ES ? "" : ES.kind === "daily" ? "오늘의 문제" : ES.kind === "attack" ? `90초 도전 · ${lvName(ES.level)}` : `연습 · ${lvName(ES.level)}`; }
function esave() { SAVE.eq = ES && !ES.over ? JSON.parse(JSON.stringify({ ...ES, wait: false })) : null; store(); }

/* ---------- 크기 ---------- */
function eqLayout() {
  $("app").classList.remove("wide", "tight", "tight2");
  erender();
}
// 블록 크기: 남은 블록이 한 줄에 들어가게(줄어들수록 커짐)
function etileSize() {
  const n = ES.board.blocks.length, w = $("etiles").clientWidth || Math.min($("app").clientWidth - 24, 460);
  $("etiles").style.setProperty("--et", Math.max(52, Math.min(96, Math.floor((w - 10 * (n - 1)) / n) - 4)) + "px");
}

/* ---------- 그리기 ---------- */
function erender(newId, hintIds) {
  if (!ES) return;
  const bd = ES.board;
  etileSize();
  $("ekind").textContent = ekindText();
  $("etarget").textContent = bd.target;
  $("etarget").parentElement.classList.toggle("win", bd.done);
  $("etiles").innerHTML = bd.blocks.map((b) => {
    const cls = ["etile", b.t ? "made" : "d" + (b.v % 10), b.id === ESEL ? "sel" : "", b.id === newId ? "new" : "", hintIds && hintIds.includes(b.id) ? "hint" : ""].join(" ");
    return `<button class="${cls}" data-id="${b.id}"><b>${b.v}</b>${b.t ? `<small>${b.e}</small>` : ""}</button>`;
  }).join("");
  document.querySelectorAll("#eops button").forEach((b) => b.classList.toggle("on", b.dataset.op === EOP));
  $("eops").classList.toggle("off", ESEL === null);
  $("e-undo").disabled = bd.done || !bd.hist.length;
  $("e-reset").disabled = bd.done || !bd.hist.length;
  $("e-hint").disabled = bd.done || ES.over;
  $("e-skip").style.display = ES.kind === "daily" ? "none" : "";
  $("e-skip").disabled = bd.done || ES.over;
  $("e-hint").textContent = ES.kind === "daily" ? "힌트 +20초" : ES.kind === "attack" ? "힌트 −5초" : "힌트";
  eTimeText();
}
function eTimeText() {
  if (!ES) return;
  let t;
  if (ES.kind === "daily") { t = `<b>${Math.min(ES.idx + 1, 5)}</b>/5 · ⏱ <b>${mmss(ES.ms)}</b>`; $("score").textContent = `${ES.idx}/5`; }
  else if (ES.kind === "attack") { const left = ATTACK_MS - ES.ms; t = `<b>${ES.solved}</b>개 · 남은 <b class="${left < 10500 ? "hot" : ""}">${mmss(left)}</b>`; $("score").textContent = ES.solved; }
  else { t = `푼 문제 <b>${ES.solved}</b>`; $("score").textContent = ES.solved; }
  $("eleft").innerHTML = t;
}
function emsg(t, good, ms = 2200) {
  const m = $("emsg"); m.textContent = t; m.classList.toggle("good", !!good);
  clearTimeout(emsgT); if (ms) emsgT = setTimeout(() => (m.textContent = ""), ms);
}
function epop(t) { const p = $("epop"); p.textContent = t; p.classList.remove("show"); void p.offsetWidth; p.classList.add("show"); }

/* ---------- 누르기 ---------- */
function eready() { return ES && !ES.over && !ES.wait && !ES.board.done; }
function etile(id) {
  if (!eready()) return;
  if (ESEL === null) { ESEL = id; EOP = null; tone(330, 0.04, "triangle", 0.04); }
  else if (ESEL === id) { ESEL = null; EOP = null; tone(200, 0.03, "triangle", 0.03); }
  else if (EOP) { ejoin(ESEL, EOP, id); return; }
  else { ESEL = id; tone(330, 0.04, "triangle", 0.04); }
  erender();
}
function eop(op) {
  if (!eready()) return;
  if (ESEL === null) { emsg("숫자 블록을 먼저 골라요"); tone(150, 0.06, "square", 0.03); return; }
  EOP = EOP === op ? null : op; tone(440, 0.04, "triangle", 0.04); erender();
}
function ejoin(a, op, b) {
  const r = EQ.combine(ES.board, a, op, b);
  if (r.error) { emsg(r.error); tone(150, 0.08, "square", 0.04); EOP = null; erender(); return; }
  ESEL = r.win ? null : r.block.id; EOP = null;
  tone(520 + Math.min(r.block.v, 200) * 2, 0.06, "square", 0.04);
  erender(r.block.id);
  if (r.win) ewin(r.block.e);
  else if (r.stuck) { ESEL = null; erender(); emsg(`${r.block.v}이(가) 나왔어요. 목표는 ${ES.board.target}! ↶ 되돌려 보세요`, false, 0); tone(130, 0.1, "sine", 0.07); }
  esave();
}
function eundo() { if (!eready() || !EQ.undo(ES.board)) return; ESEL = null; EOP = null; $("emsg").textContent = ""; tone(200, 0.04, "triangle", 0.03); erender(); esave(); }
function ereset() { if (!eready() || !EQ.reset(ES.board)) return; ESEL = null; EOP = null; $("emsg").textContent = ""; tone(180, 0.05, "triangle", 0.03); erender(); esave(); }
function ehint() {
  if (!eready()) return;
  const h = EQ.hint(ES.board);
  if (!h) { emsg("지금 블록으로는 못 만들어요. ↶ 되돌려 보세요", false, 3000); tone(150, 0.08, "square", 0.04); return; }
  if (ES.kind === "daily") { ES.ms += HINT_PENALTY; ES.hints++; }
  if (ES.kind === "attack") ES.ms += 5000;
  ESEL = null; EOP = null;
  emsg(`${h.a} ${h.op} ${h.b} = ${h.r} 부터 해 보세요`, true, 4000);
  tone(660, 0.06, "triangle", 0.05);
  erender(null, [h.idA, h.idB]); esave();
}
function eskip() {
  if (!eready() || ES.kind === "daily") return;
  const ans = EQ.answerText(ES.board);
  if (ES.kind === "attack") ES.ms += 10000;
  ESEL = null; EOP = null; ES.wait = true;
  emsg(`답: ${ans} = ${ES.board.target}`, true, 1900);
  tone(200, 0.08, "sine", 0.05);
  setTimeout(() => { if (ES && ES.wait) { ES.wait = false; enext(); } }, 1900);
}

/* ---------- 문제 넘기기·끝 ---------- */
function ewin(expr) {
  ES.wait = true;
  if (ES.kind !== "daily") ES.solved++;
  est().solved++;
  setTimeout(() => SFX.clear(3), 120);
  if (navigator.vibrate) navigator.vibrate([30, 30, 50]);
  epop(["딱 맞았다!", "정답!", "계산 천재!", "좋아요!"][Math.floor(Math.random() * 4)]);
  emsg(`${expr} = ${ES.board.target}`, true, 1300);
  setTimeout(() => { if (!ES || !ES.wait) return; ES.wait = false; if (ES.kind === "daily") ES.idx++; enext(); }, 1200);
}
function enext() {
  if (ES.kind === "daily") {
    if (ES.idx >= ES.puzzles.length) { efinish(); return; }
    ES.board = EQ.newBoard(ES.puzzles[ES.idx]);
  } else ES.board = EQ.newBoard(EQ.newPuzzle(ES.level));
  ESEL = null; EOP = null; esave(); eqLayout();
}
function efinish() {
  ES.over = true; ES.wait = false;
  const st = est();
  $("eo-new").innerHTML = "";
  if (ES.kind === "daily") {
    const first = !SAVE.edaily || SAVE.edaily.day !== ES.day;
    if (first) { SAVE.edaily = { day: ES.day, ms: ES.ms, hints: ES.hints }; st.days++; if (!st.dailyBest || ES.ms < st.dailyBest) { if (st.dailyBest) $("eo-new").innerHTML = '<span class="tag">★ NEW RECORD ★</span>'; st.dailyBest = ES.ms; } }
    $("eo-title").textContent = "완료!";
    $("eo-sub").textContent = "오늘의 문제 5개";
    $("eo-num").textContent = mmss(ES.ms);
    $("eo-msg").textContent = ES.hints ? `힌트 ${ES.hints}번(+${ES.hints * 20}초)을 더한 시간이에요. 내일 또 새 문제가 나와요.` : `힌트 없이 다 풀었어요! 내일 또 새 문제가 나와요.`;
    $("eo-stat").innerHTML = `<span>푼 날 ${st.days}일</span>${st.dailyBest ? `<span>최고 ${mmss(st.dailyBest)}</span>` : ""}`;
    $("eo-again").textContent = "90초 도전";
    $("eo-daily").style.display = "none";
  } else {
    const best = st.attack[ES.level] || 0;
    if (ES.solved > best) { st.attack[ES.level] = ES.solved; if (best) $("eo-new").innerHTML = '<span class="tag">★ NEW RECORD ★</span>'; }
    $("eo-title").textContent = "시간 끝!";
    $("eo-sub").textContent = `90초 도전 · ${lvName(ES.level)}`;
    $("eo-num").textContent = ES.solved + "문제";
    $("eo-msg").textContent = ES.solved >= 8 ? "번개 같은 계산이에요!" : ES.solved >= 4 ? "멋져요! 한 번 더 해 볼까요?" : "연습하면 금방 늘어요.";
    $("eo-stat").innerHTML = ["easy", "mid", "hard"].map((lv) => `<span>${lvName(lv)} 최고 ${st.attack[lv] || 0}</span>`).join("");
    $("eo-again").textContent = "다시 도전";
    eDailyButton($("eo-daily")); $("eo-daily").style.display = "";
  }
  SFX.level(); eTimeText();
  esave(); pickerInfo();
  setTimeout(() => { if (MODE === "eq" && ES && ES.over) $("s-eover").classList.add("on"); }, 500);
}

/* ---------- 시작 ---------- */
function ebegin(st) {
  ES = st; ESEL = null; EOP = null; $("emsg").textContent = "";
  ["s-emenu", "s-eover"].forEach((id) => $(id).classList.remove("on"));
  esave(); eqLayout();
}
function eparkDaily() { if (ES && ES.kind === "daily" && !ES.over) SAVE.edailyPending = JSON.parse(JSON.stringify({ ...ES, wait: false })); }
function eDaily() {
  if (eDailyDone()) return;
  if (ES && ES.kind === "daily" && ES.day === dayKey() && !ES.over) { ebegin(ES); return; }
  const p = SAVE.edailyPending && SAVE.edailyPending.day === dayKey() ? SAVE.edailyPending : null;
  SAVE.edailyPending = null;
  const day = dayKey(), puzzles = EQ.dailyPuzzles(day);
  ebegin(p || { kind: "daily", level: "mid", day, puzzles, idx: 0, board: EQ.newBoard(puzzles[0]), ms: 0, hints: 0, solved: 0, over: false });
}
function ePractice() { eparkDaily(); ebegin({ kind: "practice", level: SAVE.elv, board: EQ.newBoard(EQ.newPuzzle(SAVE.elv)), ms: 0, hints: 0, solved: 0, over: false }); }
function eAttack() { eparkDaily(); ebegin({ kind: "attack", level: SAVE.elv, board: EQ.newBoard(EQ.newPuzzle(SAVE.elv)), ms: 0, hints: 0, solved: 0, over: false }); }
function eqEnter() {
  if (!ES && SAVE.eq && SAVE.eq.board && Array.isArray(SAVE.eq.board.blocks)) ES = SAVE.eq;
  if (ES && ES.kind === "daily" && ES.day !== dayKey()) ES = null; // 어제 문제는 버림
  if (!ES || ES.over) { if (!eDailyDone()) eDaily(); else ePractice(); return; }
  // 판을 넘기던 중에 껐으면 다음 문제로
  if (ES.board.done) { if (ES.kind === "daily") ES.idx++; enext(); return; }
  eqLayout();
}

/* ---------- 메뉴 ---------- */
function eDailyButton(b) {
  const d = eDailyDone();
  b.disabled = !!d;
  b.textContent = d ? `오늘의 문제 ✓ ${mmss(d.ms)}` : "오늘의 문제";
}
function eStatLine() {
  const st = est();
  return `푼 문제 모두 ${st.solved}개 · 오늘의 문제 ${st.days}일${st.dailyBest ? ` (최고 ${mmss(st.dailyBest)})` : ""}<br>90초 도전 최고: ` +
    ["easy", "mid", "hard"].map((lv) => `${lvName(lv)} ${st.attack[lv] || 0}`).join(" · ");
}
function openEMenu() {
  if (!ES) return;
  if (ES.over) { $("s-eover").classList.add("on"); return; }
  $("em-kind").textContent = ekindText();
  $("em-left").textContent = ES.kind === "daily" ? `${ES.idx + 1}/5 · ${mmss(ES.ms)}` : ES.kind === "attack" ? `${ES.solved}개 · ${mmss(ATTACK_MS - ES.ms)}` : `푼 문제 ${ES.solved}`;
  const b = $("em-daily"); eDailyButton(b);
  b.style.display = ES.kind === "daily" ? "none" : "";
  $("em-stat").innerHTML = eStatLine();
  applySettings();
  $("s-emenu").classList.add("on");
}
function eqPickInfo() {
  const d = eDailyDone();
  $("pk-eq").innerHTML = d ? `오늘 ✓<br>${mmss(d.ms)}` : "오늘의<br>문제";
}

/* ---------- 시계: 화면에 문제가 보일 때만 감 ---------- */
setInterval(() => {
  const now = performance.now(), dt = Math.min(1000, now - (eLastTick || now)); eLastTick = now;
  if (MODE !== "eq" || !ES || ES.over || ES.wait || ES.kind === "practice" || document.hidden || document.querySelector(".sheet.on")) return;
  ES.ms += dt;
  if (ES.kind === "attack" && ES.ms >= ATTACK_MS) { ES.ms = ATTACK_MS; ESEL = null; EOP = null; erender(); epop("시간 끝!"); efinish(); return; }
  eTimeText();
  if (now - eSaveT > 2000) { eSaveT = now; esave(); }
}, 200);

/* ---------- 버튼·키 ---------- */
$("etiles").addEventListener("click", (e) => { const b = e.target.closest(".etile"); if (b) etile(Number(b.dataset.id)); });
$("eops").addEventListener("click", (e) => { const b = e.target.closest("button[data-op]"); if (b) eop(b.dataset.op); });
$("e-undo").onclick = eundo; $("e-reset").onclick = ereset; $("e-hint").onclick = ehint; $("e-skip").onclick = eskip;
$("em-resume").onclick = () => $("s-emenu").classList.remove("on");
$("em-daily").onclick = eDaily;
$("em-practice").onclick = ePractice;
$("em-attack").onclick = eAttack;
$("em-set").onclick = () => { $("s-emenu").classList.remove("on"); openSettings(); };
$("eo-again").onclick = eAttack;
$("eo-practice").onclick = ePractice;
$("eo-daily").onclick = eDaily;
$("b-eq").onclick = () => pickGame("eq");

addEventListener("keydown", (e) => {
  if (MODE !== "eq" || document.querySelector(".sheet.on")) return;
  const op = { "+": "+", "-": "−", "*": "×", x: "×", X: "×", "/": "÷" }[e.key];
  if (op) { e.preventDefault(); eop(op); }
  else if (e.key === "Backspace" || e.key === "z" || e.key === "Z") { e.preventDefault(); eundo(); }
  else if (/^[1-5]$/.test(e.key) && ES) { const b = ES.board.blocks[Number(e.key) - 1]; if (b) etile(b.id); } // 1~5 = 왼쪽부터 n번째 블록
});

if (SAVE.mode === "eq") setMode("eq");
pickerInfo();
