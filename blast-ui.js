/* 블록 맞추기 — 화면·조작. index.html 의 공통 도구($, SAVE, store, block, setCanvas, SFX, tone, DPR, COLORS, BOARD_BG, GRID)를 씀.
   탭 전환(setMode)도 여기 있음. 바꾸면 떨어지는 블록 게임은 '잠깐 쉬어요'로 멈춰 두고, 블록 맞추기는 판을 저장해 둠. */
const PAL = Object.values(COLORS);
let B = null;                 // 블록 맞추기 상태(blast.js)
let BCELL = 32, TRAY_H = 120;
let DRAG = null;              // { i, x, y, gx, gy, ok, lines }
let FLASH = [], flashT = 0;   // 지워지는 칸 반짝임
const bboard = $("bboard"), bbx = bboard.getContext("2d");
const btray = $("btray"), btx = btray.getContext("2d");
const bdrag = $("bdrag"), bdx = bdrag.getContext("2d");

/* ---------- 크기 ---------- */
function blastLayout() {
  const app = $("app");
  const wide = innerWidth / innerHeight > 0.7;
  app.classList.toggle("wide", wide);
  const availH = app.clientHeight - $("tabs").offsetHeight - app.querySelector("header").offsetHeight - $("binfo").offsetHeight - 70;
  const availW = Math.min(app.clientWidth, wide ? 760 : 520) - 24 - 24;
  // 판(8칸) + 아래 조각 칸(판의 0.42배)이 화면에 들어가게
  BCELL = Math.max(16, Math.floor(Math.min(availW, availH / 1.42) / BB.N));
  const side = BCELL * BB.N;
  TRAY_H = Math.max(90, Math.round(side * 0.42));
  setCanvas(bboard, side, side);
  setCanvas(btray, Math.min(availW + 24, Math.round(side * 1.15)), TRAY_H);
  $("binfo").style.width = side + "px";
  bdraw();
}

/* ---------- 그리기 ---------- */
function pieceSize(p, s) { return [p.w * s, p.h * s]; }
function drawPiece(ctx, p, x, y, s, color, alpha = 1) {
  ctx.globalAlpha = alpha;
  p.cells.forEach(([cx, cy]) => block(ctx, x + cx * s, y + cy * s, s, color));
  ctx.globalAlpha = 1;
}
function bdraw() {
  if (!B) return;
  const c = bbx, s = BCELL, W = s * BB.N;
  c.fillStyle = BOARD_BG; c.fillRect(0, 0, W, W);
  // 빈칸: 살짝 밝은 네모 + 가는 줄
  c.fillStyle = "rgba(255,255,255,.035)";
  for (let y = 0; y < BB.N; y++) for (let x = 0; x < BB.N; x++) if (!B.board[y][x]) c.fillRect(x * s + 2, y * s + 2, s - 4, s - 4);
  c.fillStyle = GRID;
  for (let i = 1; i < BB.N; i++) { c.fillRect(i * s, 0, 1, W); c.fillRect(0, i * s, W, 1); }
  // 놓으면 지워질 줄은 들고 있는 조각 색으로 미리 보여줌
  const hl = DRAG && DRAG.ok ? DRAG.lines : null;
  const dragColor = DRAG ? PAL[B.tray[DRAG.i].color] : null;
  const lit = (x, y) => hl && (hl.rows.includes(y) || hl.cols.includes(x));
  for (let y = 0; y < BB.N; y++) for (let x = 0; x < BB.N; x++) {
    const v = B.board[y][x]; if (!v) continue;
    block(c, x * s, y * s, s, B.over ? "#6a6396" : lit(x, y) ? dragColor : PAL[v - 1]);
  }
  if (DRAG && DRAG.ok) {
    const p = B.tray[DRAG.i];
    drawPiece(c, p, DRAG.gx * s, DRAG.gy * s, s, dragColor, hl.rows.length + hl.cols.length ? 0.9 : 0.45);
    if (hl.rows.length + hl.cols.length) for (let y = 0; y < BB.N; y++) for (let x = 0; x < BB.N; x++) if (!B.board[y][x] && lit(x, y)) {
      const inPiece = p.cells.some(([cx, cy]) => cx + DRAG.gx === x && cy + DRAG.gy === y);
      if (!inPiece) block(c, x * s, y * s, s, dragColor, true);
    }
  }
  // 지워지는 칸: 하얗게 번쩍했다 사라짐
  if (FLASH.length) {
    const k = Math.min(1, flashT / 320);
    c.globalAlpha = 1 - k;
    FLASH.forEach(([x, y]) => block(c, x * s, y * s, s, "#ffffff"));
    c.globalAlpha = 1;
  }
  // 아래 조각 칸 3개
  const tw = btray.width / DPR, th = TRAY_H, slot = tw / 3;
  btx.clearRect(0, 0, tw, th);
  B.tray.forEach((p, i) => {
    btx.fillStyle = "rgba(255,255,255,.04)"; btx.fillRect(i * slot + 4, 4, slot - 8, th - 8);
    if (!p || (DRAG && DRAG.i === i)) return;
    const ts = Math.min(Math.floor(BCELL * 0.6), Math.floor((slot - 16) / 5), Math.floor((th - 16) / 5));
    const [pw, ph] = pieceSize(p, ts);
    const can = B.over || BB.canPlace(B.board, p);
    drawPiece(btx, p, i * slot + (slot - pw) / 2, (th - ph) / 2, ts, can ? PAL[p.color] : "#6a6396", can ? 1 : 0.6);
  });
  $("score").textContent = B.score.toLocaleString();
  const best = Math.max(B.score, SAVE.branks[0] ? SAVE.branks[0].score : 0);
  $("bbest").textContent = best.toLocaleString();
  $("blines").textContent = B.lines;
  $("bcombo").textContent = B.combo > 1 ? "연속 ×" + B.combo : B.placed === 0 ? "조각을 끌어다 놓아요" : "";
  $("bcombo").classList.toggle("hot", B.combo > 1);
}
function bpop(text) { const p = $("bpop"); p.textContent = text; p.classList.remove("show"); void p.offsetWidth; p.classList.add("show"); }
function flashLoop(ts0) {
  let last = ts0;
  const step = (ts) => {
    flashT += ts - last; last = ts; bdraw();
    if (flashT < 320) requestAnimationFrame(step); else { FLASH = []; bdraw(); }
  };
  requestAnimationFrame(step);
}

/* ---------- 끌어다 놓기 ---------- */
// 손가락으로 끌면 조각을 손가락 위로 띄워서(가리지 않게), 마우스는 커서 가운데에 보여줌
function dragAt(e) {
  const p = B.tray[DRAG.i], s = BCELL, [pw, ph] = pieceSize(p, s);
  const left = e.clientX - pw / 2;
  const top = DRAG.mouse ? e.clientY - ph / 2 : e.clientY - ph - s * 1.1;
  bdrag.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  const r = bboard.getBoundingClientRect();
  const gx = Math.round((left - r.left) / s), gy = Math.round((top - r.top) / s);
  const ok = BB.fits(B.board, p, gx, gy);
  if (ok !== DRAG.ok || gx !== DRAG.gx || gy !== DRAG.gy) {
    DRAG.ok = ok; DRAG.gx = gx; DRAG.gy = gy;
    DRAG.lines = ok ? BB.fullLines(B.board, p, gx, gy) : null;
    bdraw();
  }
}
btray.addEventListener("pointerdown", (e) => {
  if (MODE !== "blast" || !B || B.over || DRAG || FLASH.length) return;
  const r = btray.getBoundingClientRect(), i = Math.floor(((e.clientX - r.left) / r.width) * 3);
  const p = B.tray[i]; if (!p) return;
  e.preventDefault(); try { btray.setPointerCapture(e.pointerId); } catch (err) {}
  DRAG = { i, id: e.pointerId, ok: false, gx: -9, gy: -9, lines: null, mouse: e.pointerType === "mouse" };
  const [pw, ph] = pieceSize(p, BCELL);
  setCanvas(bdrag, pw, ph); bdx.clearRect(0, 0, pw, ph);
  drawPiece(bdx, p, 0, 0, BCELL, PAL[p.color]);
  bdrag.style.display = "block";
  tone(330, 0.04, "triangle", 0.04);
  dragAt(e); bdraw();
});
btray.addEventListener("pointermove", (e) => { if (DRAG && e.pointerId === DRAG.id) dragAt(e); });
function endDrag(e, cancel) {
  if (!DRAG || (e && e.pointerId !== DRAG.id)) return;
  const d = DRAG; DRAG = null; bdrag.style.display = "none";
  if (!cancel && d.ok) placeAt(d.i, d.gx, d.gy); else bdraw();
}
btray.addEventListener("pointerup", (e) => endDrag(e, false));
btray.addEventListener("pointercancel", (e) => endDrag(e, true));

function placeAt(i, x, y) {
  const p = B.tray[i];
  const { rows, cols } = BB.fullLines(B.board, p, x, y);
  const r = BB.place(B, i, x, y); if (!r) { bdraw(); return; }
  if (r.n) {
    const set = new Set();
    rows.forEach((yy) => { for (let xx = 0; xx < BB.N; xx++) set.add(xx + "," + yy); });
    cols.forEach((xx) => { for (let yy = 0; yy < BB.N; yy++) set.add(xx + "," + yy); });
    FLASH = [...set].map((k) => k.split(",").map(Number)); flashT = 0;
    flashLoop(performance.now());
    SFX.clear(Math.min(4, r.n));
    if (navigator.vibrate) navigator.vibrate(r.n >= 3 ? [40, 40, 60] : 25);
    if (r.perfect) bpop("싹 비웠다!");
    else if (r.combo > 1) bpop((r.n > 1 ? r.n + "줄! " : "") + "연속 " + r.combo);
    else if (r.n > 1) bpop(r.n + "줄!");
  } else SFX.lock();
  SAVE.blast = B.over ? null : BB.save(B); store();
  bdraw();
  if (B.over) blastOver();
}

/* ---------- 흐름 ---------- */
function blastStart() {
  B = BB.newGame(); SAVE.blast = BB.save(B); store();
  ["s-bmenu", "s-bover"].forEach((id) => $(id).classList.remove("on"));
  bdraw();
}
function blastRankHTML(newIdx) {
  if (!SAVE.branks.length) return '<li style="justify-content:center;color:var(--dim)">아직 기록이 없어요</li>';
  return SAVE.branks.map((r, i) => `<li class="${i === newIdx ? "new" : ""}"><b>${i + 1}</b>${r.lines}줄 <em>${r.day}</em><span>${r.score.toLocaleString()}</span></li>`).join("");
}
function blastOver() {
  SFX.over();
  const rec = { score: B.score, lines: B.lines, day: today(), at: Date.now() };
  SAVE.branks.push(rec); SAVE.branks.sort((a, b) => b.score - a.score || a.at - b.at); SAVE.branks = SAVE.branks.slice(0, 5);
  SAVE.blast = null; store();
  const idx = SAVE.branks.indexOf(rec);
  $("bo-score").textContent = B.score.toLocaleString();
  $("bo-lines").textContent = B.lines + "줄";
  $("bo-new").innerHTML = idx === 0 && B.score > 0 ? '<span class="tag">★ NEW RECORD ★</span>' : "";
  $("bo-ranks").innerHTML = blastRankHTML(idx);
  setTimeout(() => { if (MODE === "blast" && B && B.over) $("s-bover").classList.add("on"); }, 800);
}
function openBMenu() {
  if (!B) return;
  if (B.over) { $("s-bover").classList.add("on"); return; }
  $("bm-score").textContent = B.score.toLocaleString() + "점"; $("bm-lines").textContent = B.lines + "줄";
  $("bm-ranks").innerHTML = blastRankHTML(-1);
  $("s-bmenu").classList.add("on");
}
$("bm-resume").onclick = () => $("s-bmenu").classList.remove("on");
$("bm-restart").onclick = blastStart;
$("bo-again").onclick = blastStart;
$("bm-set").onclick = () => { $("s-bmenu").classList.remove("on"); openSettings(); };

/* ---------- 탭 ---------- */
// 떨어지는 블록(fall) · 블록 맞추기(blast) · 숫자 추리(guess, guess-ui.js) · 등식 만들기(eq, eq-ui.js).
// 떨어지는 블록을 떠나면 '잠깐 쉬어요'로 멈추고, 돌아오면 그때 떠 있던 화면을 다시 띄움.
const MODES = ["fall", "blast", "guess", "eq"];
const MODE_SHEETS = { fall: ["s-pause", "s-over"], blast: ["s-bmenu", "s-bover"], guess: ["s-gmenu", "s-gover"], eq: ["s-emenu", "s-eover"] };
let fallOn = [];
function setMode(m) {
  if (!MODES.includes(m)) m = "fall";
  if (m === MODE) return;
  $("s-set").classList.remove("on");
  if (MODE === "fall") {
    if (running) togglePause();                       // 떨어지는 블록은 멈춰 둠
    fallOn = MODE_SHEETS.fall.filter((id) => $(id).classList.contains("on"));
  }
  if (MODE === "blast") endDrag(null, true);
  MODE_SHEETS[MODE].forEach((id) => $(id).classList.remove("on"));
  MODE = m; SAVE.mode = m; store();
  document.body.classList.toggle("mode-blast", m === "blast");
  document.body.classList.toggle("mode-guess", m === "guess");
  document.body.classList.toggle("mode-eq", m === "eq");
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
  if (m === "fall") {
    fallOn.forEach((id) => $(id).classList.add("on"));
    $("score").textContent = S ? S.score.toLocaleString() : "0";
    if (!fallOn.length) { if (S && !S.over) { running = true; togglePause(); } else start(); } // 하던 판은 '잠깐 쉬어요', 없으면 새 판
  } else if (m === "blast") {
    if (!B || B.over) { B = SAVE.blast ? BB.load(SAVE.blast) : null; if (!B || B.over) blastStart(); }
  } else if (m === "guess") guessEnter();
  else eqEnter();
  applySettings();
}
// 멈춤 버튼·Esc: 탭마다 자기 메뉴
function modeMenu() { if (MODE === "blast") openBMenu(); else if (MODE === "guess") openGMenu(); else if (MODE === "eq") openEMenu(); else togglePause(); }
document.querySelectorAll("#tabs button").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));

/* ---------- 첫 화면: 게임 고르기 ---------- */
// 어느 게임에서든 '게임 고르기'로 열 수 있음. 하던 판은 그대로 두고(떨어지는 블록은 멈춘 채), 고르면 그 게임으로.
function pickerInfo() {
  const best = (r) => (r && r[0] ? r[0].score.toLocaleString() : "");
  $("pk-fall").innerHTML = best(SAVE.ranks) && "최고<br>" + best(SAVE.ranks);
  $("pk-blast").innerHTML = best(SAVE.branks) && "최고<br>" + best(SAVE.branks);
  const d = typeof dailyDone === "function" ? dailyDone() : null;
  $("pk-guess").innerHTML = d ? (d.win ? `오늘 ✓<br>${d.tries}번` : "오늘<br>내일 다시") : "오늘의<br>문제";
  if (typeof eqPickInfo === "function") eqPickInfo();
}
function openPicker() {
  if (MODE === "fall" && running) togglePause();
  MODE_SHEETS[MODE].forEach((id) => $(id).classList.remove("on"));
  pickerInfo(); $("s-start").classList.add("on");
}
function pickGame(m) {
  $("s-start").classList.remove("on");
  if (m !== MODE) { setMode(m); return; }
  if (m === "fall") { if (S && !S.over) { if (!running) { running = true; togglePause(); } } else start(); }
}
$("b-start").onclick = () => pickGame("fall");
$("b-blast").onclick = () => pickGame("blast");
$("b-home").onclick = openPicker; $("b-home2").onclick = openPicker;
document.querySelectorAll(".pick-open").forEach((el) => (el.onclick = openPicker));

if (!Array.isArray(SAVE.branks)) SAVE.branks = [];
if (SAVE.mode === "blast") setMode("blast");
