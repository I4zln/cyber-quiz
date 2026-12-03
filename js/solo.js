// التدريب المنفرد: يعمل فقط على الاختبارات التي فعّل المقدّم خيار "متاح للتدريب" لها
import {
  LETTERS, esc, fmt, cleanName, isFullName, FULLNAME_MSG, pick, view, $, on, later, termBar, icon, bigIcon, Sound, buzz, confetti, countUp,
  timerHTML, runTimer, tilesHTML, explainHTML, scoreFor, loading
} from "./core.js?v=7";
import { R, get, set, serverTimestamp, ensureUser, authError } from "./fb.js?v=7";

let goHome = () => {};
export const setHome = (f) => { goHome = f; };
const S = { id: "", quiz: null, name: "", qi: 0, score: 0, streak: 0, correct: 0, log: [], dur: 20, uid: "" };
const QS = () => S.quiz.questions;

export async function practiceList() {
  loading("جاري تحميل الاختبارات…");
  let list = [];
  try {
    const u = await ensureUser(); S.uid = u.uid;
    list = Object.entries((await get(R("practiceIndex"))).val() || {});
  } catch (e) {
    view(`<div class="screen center"><p class="err">${esc(authError(e))}</p><button class="link-btn" data-back type="button">الرئيسية</button></div>`);
    on("[data-back]", "click", goHome);
    return;
  }
  view(`
    <div class="term narrow">${termBar("practice --list")}
      <form class="term-body form" id="sf" autocomplete="off">
        ${list.length ? `
          <label>اختر الاختبار</label>
          <div class="pick-list">${list.map(([id, q], i) => `<label class="pick"><input type="radio" name="qz" value="${esc(id)}" ${i === 0 ? "checked" : ""}><span><b>${fmt(q.title)}</b><small>${q.count} أسئلة</small></span></label>`).join("")}</div>
          <label for="nm">اسمك الثلاثي</label>
          <input id="nm" class="input" maxlength="40" placeholder="الاسم الأول + الأب + العائلة" value="${esc(localStorage.getItem("cq_name") || "")}">
          <label for="dur">وقت كل سؤال</label>
          <select id="dur" class="input">${[10, 15, 20, 30].map((s) => `<option value="${s}" ${s === 20 ? "selected" : ""}>${s} ثانية</option>`).join("")}</select>
          <p class="err" id="err"></p>
          <button class="block-btn solid" type="submit" id="go">ابدأ ←</button>`
        : `<div class="center" style="display:flex;flex-direction:column;align-items:center;gap:12px">${bigIcon("lock")}<p style="font-size:19px">لا توجد اختبارات متاحة للتدريب حاليًا.</p><p class="muted">ستُفتح بعد انتهاء الاختبار المباشر.</p></div>`}
      </form>
    </div>
    <button class="link-btn" type="button" data-back>رجوع للرئيسية</button>`, "center");
  on("[data-back]", "click", goHome);
  const f = $("#sf");
  if (!list.length) return;
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = cleanName($("#nm").value);
    if (!isFullName(n)) { $("#err").textContent = FULLNAME_MSG; return; }
    const id = f.querySelector('input[name="qz"]:checked').value;
    const go = $("#go"); go.disabled = true;
    try {
      const quiz = (await get(R(`quizzes/${id}`))).val();
      if (!quiz) throw new Error("not available");
      localStorage.setItem("cq_name", n);
      set(R(`users/${S.uid}/profile`), { name: n, lastSeen: serverTimestamp() }).catch(() => {});
      Object.assign(S, { id, quiz, name: n, qi: 0, score: 0, streak: 0, correct: 0, log: [], dur: Number($("#dur").value) });
      Sound.go();
      ready();
    } catch (ex) { go.disabled = false; $("#err").textContent = "هذا الاختبار غير متاح للتدريب الآن."; }
  });
}

const bar = () => `<div class="player-bar"><span>${esc(S.name)}</span><span class="pb-end"><span class="sc" id="psc">${S.score}</span><button class="exit-btn" id="sx" type="button">خروج ↩</button></span></div>`;

// خروج للرئيسية أثناء الاختبار التجريبي: ضغطة للتأكيد ثم ضغطة للخروج
let exitArm = 0;
document.addEventListener("click", (e) => {
  const b = e.target.closest("#sx");
  if (!b) return;
  if (Date.now() - exitArm > 3000) {
    exitArm = Date.now();
    b.textContent = "متأكد؟ اضغط مرة ثانية"; b.classList.add("armed");
    setTimeout(() => { if (b.isConnected) { b.textContent = "خروج ↩"; b.classList.remove("armed"); } }, 3000);
    return;
  }
  exitArm = 0;
  history.replaceState(null, "", location.pathname);
  goHome();
});
const progress = (k) => `<div class="progress"><i style="width:${(k / QS().length) * 100}%"></i></div>`;

function ready() {
  if (S.qi >= QS().length) return final();
  const q = QS()[S.qi], ms = 2500;
  view(`${bar()}${progress(S.qi)}
    <div class="screen center ready">
      <span class="q-num">QUESTION ${S.qi + 1} / ${QS().length}</span>
      <p class="q-text">${fmt(q.q)}</p>
      <div class="ready-bar"><i style="animation-duration:${ms}ms"></i></div>
    </div>`);
  Sound.reveal();
  later(question, ms);
}

function question() {
  const q = QS()[S.qi], total = (Number(q.time) || S.dur) * 1000, t0 = Date.now();
  view(`${bar()}${progress(S.qi + 1)}
    <div class="term q-card">${termBar(`question ${S.qi + 1}/${QS().length}`)}<div class="term-body"><p class="q-text">${fmt(q.q)}</p></div></div>
    <div class="q-mid">${timerHTML()}<span class="q-num">STREAK ×${S.streak}</span><div class="stat"><b>${S.correct}</b><span>صحيحة</span></div></div>
    ${tilesHTML(q, { clickable: true })}`);
  Sound.go();
  const stop = runTimer($("#timer"), total, total, () => answer(null, total, total));
  on(".tile", "click", (e) => { stop(); answer(Number(e.currentTarget.dataset.i), Date.now() - t0, total); });
}

function answer(choice, ms, total) {
  const q = QS()[S.qi];
  const ok = choice === q.answer;
  let pts = 0;
  if (ok) { S.streak++; S.correct++; pts = scoreFor(ms, total, S.streak); } else S.streak = 0;
  const prev = S.score; S.score += pts;
  S.log.push({ choice, ok, ms, pts });
  const kind = ok ? "ok" : choice === null ? "late" : "bad";
  view(`${bar()}${progress(S.qi + 1)}
    <div class="feedback ${kind}" style="width:100%;padding:18px">
      <h2 style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap">${icon(ok ? "check" : choice === null ? "clock" : "x").replace("<svg", '<svg style="width:44px;height:44px"')}
        ${ok ? pick(["إجابة صحيحة!", "ممتاز!", "أحسنت!"]) : choice === null ? "انتهى الوقت!" : "إجابة خاطئة"}
        <span class="mono" style="direction:ltr">+<span id="gain">0</span></span></h2>
      ${S.streak >= 2 ? `<span class="streak">${icon("flame")} سلسلة ×${S.streak}</span>` : ""}
    </div>
    <p class="q-text" style="font-size:clamp(18px,2.4vw,28px)">${fmt(q.q)}</p>
    ${tilesHTML(q, { correct: q.answer, picked: choice })}
    ${explainHTML(q.explain)}
    <div class="btn-row" style="justify-content:flex-start"><button class="block-btn" id="nx" type="button">${S.qi >= QS().length - 1 ? "النتيجة النهائية 🏆" : "السؤال التالي ←"}</button></div>`);
  countUp($("#gain"), 0, pts, 700);
  countUp($("#psc"), prev, S.score, 900);
  if (ok) { Sound.correct(); buzz([40, 40, 40]); } else { Sound.wrong(); buzz(200); }
  $("#nx").focus();
  on("#nx", "click", () => { S.qi++; ready(); });
}

async function final() {
  const pct = Math.round((S.correct / QS().length) * 100);
  let best = S.score, isBest = true;
  try {
    const old = (await get(R(`users/${S.uid}/practice/${S.id}/best`))).val();
    if (old != null && old >= S.score) { best = old; isBest = false; }
    else await set(R(`users/${S.uid}/practice/${S.id}`), { best: S.score, at: serverTimestamp() });
  } catch (e) { /* التدريب يعمل حتى لو فشل الحفظ */ }
  view(`
    <div class="screen center" style="flex:0;gap:8px">
      <span class="q-num">RESULTS // ${esc(S.name)}</span>
      <h2 class="h2">${pct >= 80 ? "أداء ممتاز! 🔐" : pct >= 50 ? "أداء جيد 👏" : "تحتاج مراجعة 📚"}</h2>
    </div>
    <div class="summary">
      <div class="stat"><b id="fs">0</b><span>النقاط</span></div>
      <div class="stat"><b>${S.correct}/${QS().length}</b><span>صحيحة</span></div>
      <div class="stat"><b>${pct}%</b><span>الدقة</span></div>
      <div class="stat"><b>${best}</b><span>${isBest ? "رقمك القياسي الجديد!" : "أفضل نتيجة لك"}</span></div>
    </div>
    <div class="term">${termBar("review --answers")}<div class="term-body review">${QS().map((q, i) => {
      const l = S.log[i] || {};
      return `<div class="it"><span class="${l.ok ? "ok" : "bad"}">${icon(l.ok ? "check" : "x")}</span><div><p>${fmt(q.q)}</p>
        <small>${l.ok ? "إجابتك صحيحة" : `إجابتك: ${l.choice == null ? "لم تُجب" : LETTERS[l.choice] + ") " + fmt(q.options[l.choice])}`} — الصحيحة: ${LETTERS[q.answer]}) ${fmt(q.options[q.answer])}</small></div></div>`;
    }).join("")}</div></div>
    <div class="btn-row">
      <button class="block-btn" id="again" type="button">العب مرة أخرى</button>
      <button class="block-btn ghost" id="hm" type="button">الرئيسية</button>
    </div>`);
  countUp($("#fs"), 0, S.score, 1400);
  if (pct >= 50) { confetti(); Sound.fanfare(); } else Sound.reveal();
  on("#again", "click", practiceList);
  on("#hm", "click", goHome);
}
