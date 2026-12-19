/* 숫자 추리 — 화면·조작. 규칙은 guess.js(NG), 공통 도구($, SAVE, store, tone, SFX, MODE, setMode, openSettings)는 index.html·blast-ui.js.
   저장: SAVE.guess(하던 문제), SAVE.gdailyPending(풀다 만 오늘의 문제), SAVE.gdaily(오늘 문제 결과),
         SAVE.gstats["3"|"4"](판 수·성공·연속 성공·최소 횟수), SAVE.glen("3"|"4"), SAVE.ghint("on"|"off") */
let GS = null;   // 지금 문제
let GIN = "";    // 넣는 중인 수
let gmsgT = 0;

if (!SAVE.gstats || typeof SAVE.gstats !== "object") SAVE.gstats = {};
if (SAVE.glen !== "3") SAVE.glen = "4";
if (SAVE.ghint !== "on") SAVE.ghint = "off";

function dayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function dailyDone() { return SAVE.gdaily && SAVE.gdaily.day === dayKey() ? SAVE.gdaily : null; }
function gstat(len) { return SAVE.gstats[len] || (SAVE.gstats[len] = { played: 0, wins: 0, streak: 0, best: 0 }); }
function gsave() { SAVE.guess = GS && !GS.over ? NG.save(GS) : null; store(); }

/* ---------- 숫자판·메모 칸 만들기 ---------- */
(function buildPad() {
  const pad = $("gpad"), memo = $("gmemo");
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach((d) => {
    const b = document.createElement("button"); b.dataset.d = d; b.textContent = d; pad.appendChild(b);
  });
  pad.insertAdjacentHTML("beforeend", '<button class="del" id="g-del">⌫ 지우기</button><button class="ok" id="g-ok">확인 ▶</button>');
  for (let d = 0; d <= 9; d++) { const b = document.createElement("button"); b.dataset.d = d; b.textContent = d; memo.appendChild(b); }
  pad.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "g-del") gdel(); else if (b.id === "g-ok") gsubmit(); else gpress(b.dataset.d);
  });
  memo.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-d]"); if (!b || !GS) return;
    const m = GS.memo || (GS.memo = Array(10).fill(0));
    m[b.dataset.d] = (m[b.dataset.d] + 1) % 3; tone(260 + m[b.dataset.d] * 120, 0.03, "triangle", 0.03);
    gsave(); grender();
  });
})();

/* ---------- 그리기 ---------- */
const dg = (d, cls = "") => `<span class="dg d${d} ${cls}">${d}</span>`;
function pins(t) {
  if (!t.s && !t.b) return '<span class="none">없음</span>';
  return '<span class="pin s"></span>'.repeat(t.s) + '<span class="pin b"></span>'.repeat(t.b);
}
function guessLayout() {
  const app = $("app");
  app.classList.remove("wide", "tight", "tight2");
  // 한 줄 = 번호 + 숫자 칸 + 힌트 칸 4개 → 숫자 칸 크기를 폭에 맞춤
  const w = Math.min(app.clientWidth - 24, 440) - 30;
  const len = GS ? GS.len : 4;
  const size = Math.max(24, Math.min(40, Math.floor((w - 28 - 4 * 18 - 10) / len) - 5));
  $("glist").style.setProperty("--dg", size + "px");
  grender();
}
function grender(newRow) {
  if (!GS) return;
  const left = GS.max - GS.tries.length;
  $("gkind").textContent = GS.daily ? "오늘의 문제" : `${GS.len}자리 연습`;
  let info = GS.over ? (GS.win ? `<b>${GS.tries.length}번</b> 만에 정답` : "기회를 다 썼어요") : `남은 기회 <b>${left}</b>`;
  if (SAVE.ghint === "on" && !GS.over) info = `후보 <b>${NG.candidates(GS).length}</b> · ` + info;
  $("gleft").innerHTML = info;
  const list = $("glist");
  list.innerHTML = GS.tries.length
    ? GS.tries.map((t, i) => `<div class="grow${newRow && i === GS.tries.length - 1 ? " new" : ""}"><i>${i + 1}</i>${[...t.g].map((d) => dg(d)).join("")}<span class="gres">${pins(t)}</span></div>`).join("")
      + (GS.over ? `<div class="grow"><i>답</i>${[...GS.secret].map((d) => dg(d)).join("")}<span class="gres"><span class="none">${GS.win ? "정답!" : "이 수였어요"}</span></span></div>` : "")
    : `<div class="ghelp"><b>숫자 ${GS.len}개</b>가 숨어 있어요<br>같은 숫자는 없고, 0으로 시작할 수도 있어요<br><span class="pin s"></span>숫자와 자리까지 맞음<br><span class="pin b"></span>숫자는 있는데 자리가 다름<br>${GS.max}번 안에 맞혀 보세요!</div>`;
  list.scrollTop = list.scrollHeight;
  $("gnow").innerHTML = Array.from({ length: GS.len }, (_, i) => (GIN[i] !== undefined ? dg(GIN[i], "big") : '<span class="slot"></span>')).join("");
  const memo = GS.memo || (GS.memo = Array(10).fill(0)), MC = ["", "x", "o"];
  document.querySelectorAll("#gmemo button").forEach((b) => (b.className = MC[memo[b.dataset.d]]));
  document.querySelectorAll("#gpad button[data-d]").forEach((b) => (b.className = MC[memo[b.dataset.d]] + (GIN.includes(b.dataset.d) ? " used" : "")));
  $("g-ok").disabled = GS.over;
  $("score").textContent = `${GS.tries.length}/${GS.max}`;
}
function gmsg(t) { $("gmsg").textContent = t; clearTimeout(gmsgT); gmsgT = setTimeout(() => ($("gmsg").textContent = ""), 1800); }
function gpop(t) { const p = $("gpop"); p.textContent = t; p.classList.remove("show"); void p.offsetWidth; p.classList.add("show"); }

/* ---------- 넣기 ---------- */
function gpress(d) {
  if (!GS || GS.over) return;
  if (GIN.includes(d)) { gmsg("같은 숫자는 한 번만 써요"); tone(150, 0.07, "square", 0.03); return; }
  if (GIN.length >= GS.len) { gmsg("확인을 눌러요"); return; }
  GIN += d; tone(330 + Number(d) * 28, 0.04, "triangle", 0.04); grender();
}
function gdel() { if (GIN) { GIN = GIN.slice(0, -1); tone(200, 0.03, "triangle", 0.03); grender(); } }
function gsubmit() {
  if (!GS || GS.over) return;
  const r = NG.guess(GS, GIN);
  if (r.error) { gmsg(r.error); tone(150, 0.08, "square", 0.04); return; }
  GIN = "";
  // 힌트 소리: ● 높은 음, ○ 낮은 음, 없음은 툭
  if (!r.s && !r.b) tone(130, 0.08, "sine", 0.07);
  else { for (let i = 0; i < r.s; i++) tone(880, 0.07, "square", 0.035, i * 0.09); for (let i = 0; i < r.b; i++) tone(523, 0.07, "triangle", 0.05, (r.s + i) * 0.09); }
  if (r.win) { setTimeout(() => SFX.clear(4), 250); gpop(GS.tries.length <= 4 ? "천재 탐정!" : "정답!"); if (navigator.vibrate) navigator.vibrate([40, 40, 60]); }
  else if (r.over) { setTimeout(() => SFX.over(), 250); gpop("아쉬워요"); }
  else if (GS.max - GS.tries.length === 1) gmsg("마지막 기회예요!");
  gsave(); grender(true);
  if (r.over) gfinish();
}

/* ---------- 흐름 ---------- */
function gbegin(st) { GS = st; GIN = ""; ["s-gmenu", "s-gover"].forEach((id) => $(id).classList.remove("on")); gsave(); guessLayout(); }
// 풀다 만 오늘의 문제는 연습 문제를 시작해도 따로 남겨 둠
function parkDaily() { if (GS && GS.daily && !GS.over) SAVE.gdailyPending = NG.save(GS); }
function gstartNew() { parkDaily(); gbegin(NG.newGame({ len: Number(SAVE.glen) })); }
function gstartDaily() {
  if (dailyDone()) return;
  if (GS && GS.daily === dayKey() && !GS.over) { gbegin(GS); return; }
  const p = SAVE.gdailyPending && SAVE.gdailyPending.daily === dayKey() ? NG.load(SAVE.gdailyPending) : null;
  SAVE.gdailyPending = null;
  gbegin(p && !p.over ? p : NG.newGame({ len: 4, day: dayKey() }));
}
function guessEnter() {
  if (!GS) GS = NG.load(SAVE.guess);
  if (!GS || GS.over) { if (!dailyDone()) gstartDaily(); else gstartNew(); }
}
function statLine(len) {
  const st = gstat(len); if (!st.played) return `${len}자리: 아직 기록이 없어요`;
  return `${len}자리: ${st.played}판 · 성공 ${Math.round((st.wins / st.played) * 100)}% · 연속 성공 ${st.streak}${st.best ? ` · 최소 ${st.best}번` : ""}`;
}
function dailyButton(b) {
  const d = dailyDone();
  b.disabled = !!d;
  b.textContent = d ? (d.win ? `오늘의 문제 ✓ ${d.tries}번 만에 풀었어요` : "오늘의 문제는 내일 다시") : "오늘의 문제";
}
function gfinish() {
  const st = gstat(GS.len); st.played++;
  if (GS.win) { st.wins++; st.streak++; if (!st.best || GS.tries.length < st.best) st.best = GS.tries.length; } else st.streak = 0;
  if (GS.daily === dayKey()) SAVE.gdaily = { day: GS.daily, win: GS.win, tries: GS.tries.length };
  gsave();
  const n = GS.tries.length;
  $("go-title").innerHTML = GS.win ? "정답!" : "아쉬워요";
  $("go-sub").textContent = GS.daily ? "오늘의 문제" : `${GS.len}자리 연습`;
  $("go-ans").innerHTML = [...GS.secret].map((d) => dg(d)).join("");
  $("go-msg").textContent = GS.win ? `${n}번 만에 맞혔어요! ${n <= 3 ? "놀라운 추리예요" : n <= 5 ? "멋진 추리예요" : n <= 7 ? "잘했어요" : "아슬아슬 성공"}` : `기회 ${GS.max}번을 다 썼어요. 숨은 수는 위의 수였어요.`;
  const sp = Math.round((st.wins / st.played) * 100);
  $("go-stat").innerHTML = `<span>${st.played}판</span><span>성공 ${sp}%</span><span>연속 ${st.streak}</span>${st.best ? `<span>최소 ${st.best}번</span>` : ""}`;
  dailyButton($("go-daily"));
  $("go-daily").style.display = GS.daily ? "none" : "";
  setTimeout(() => { if (MODE === "guess" && GS && GS.over) $("s-gover").classList.add("on"); }, 1100);
}
function openGMenu() {
  if (!GS) return;
  if (GS.over) { $("s-gover").classList.add("on"); return; }
  $("gm-kind").textContent = GS.daily ? "오늘의 문제" : `${GS.len}자리 연습`;
  $("gm-left").textContent = `남은 기회 ${GS.max - GS.tries.length}`;
  const b = $("gm-daily"); dailyButton(b);
  b.style.display = GS.daily === dayKey() ? "none" : "";
  $("gm-stat").innerHTML = statLine(3) + "<br>" + statLine(4);
  applySettings();
  $("s-gmenu").classList.add("on");
}
$("gm-resume").onclick = () => $("s-gmenu").classList.remove("on");
$("gm-new").onclick = gstartNew;
$("gm-daily").onclick = gstartDaily;
$("gm-set").onclick = () => { $("s-gmenu").classList.remove("on"); openSettings(); };
$("go-new").onclick = gstartNew;
$("go-daily").onclick = gstartDaily;
$("go-look").onclick = () => $("s-gover").classList.remove("on");
$("b-guess").onclick = () => pickGame("guess");

addEventListener("keydown", (e) => {
  if (MODE !== "guess" || document.querySelector(".sheet.on")) return;
  if (/^\d$/.test(e.key)) gpress(e.key);
  else if (e.key === "Backspace") { e.preventDefault(); gdel(); }
  else if (e.key === "Enter") { e.preventDefault(); gsubmit(); }
});

if (SAVE.mode === "guess") setMode("guess");
pickerInfo();
