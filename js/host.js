// المقدّم: إنشاء اللعبة، عرض الأسئلة، حساب النقاط (من أوقات الخادم)، لوحة الصدارة، حفظ النتائج
import {
  LETTERS, READY_MS, esc, fmt, sec, view, $, $$, on, later, termBar, icon, Sound, netStatus, confetti, countUp,
  timerHTML, runTimer, tilesHTML, explainHTML, scoreFor, downloadCSV, today, loading, toast, segHTML, boardHTML, animateBoard, boardStep
} from "./core.js?v=11";
import { R, ROOT, get, set, update, remove, listen, serverTimestamp, serverNow, me, authError } from "./fb.js?v=11";

const H = { pin: "", quizId: "", quiz: null, players: {}, sc: {}, qi: -1, phase: "idle", dur: 20, hints: true, qStart: 0, totalMs: 20000, answers: {}, unsubs: [], ansUnsub: null, stop: null };
let back = () => {};
export const setBack = (f) => { back = f; };

const g = () => `games/${H.pin}`;
const QS = () => H.quiz.questions;
const live = () => Object.entries(H.players).filter(([, p]) => p && p.online).map(([u]) => u);
const ranked = () => Object.entries(H.sc).map(([uid, s]) => ({ uid, ...s }))
  .sort((a, b) => b.score - a.score || (a.totalMs || 0) - (b.totalMs || 0));

function stopAll() {
  H.unsubs.forEach((u) => u()); H.unsubs = [];
  if (H.ansUnsub) { H.ansUnsub(); H.ansUnsub = null; }
  if (H.stop) { H.stop(); H.stop = null; }
}
const fail = (e) => { console.error(e); toast(authError(e), true); };

// للرجوع للرئيسية: هل توجد لعبة شغّالة؟ وإيقاف المتابعة (اللعبة تبقى محفوظة ويمكن استئنافها من اللوحة)
export const hostBusy = () => ["lobby", "ready", "question", "closed"].includes(H.phase);
export function leaveHost() { stopAll(); H.phase = "idle"; netStatus(null); }

window.addEventListener("beforeunload", (e) => {
  if (["ready", "question", "closed"].includes(H.phase) || (H.phase === "lobby" && live().length)) { e.preventDefault(); e.returnValue = ""; }
});

function attach(pin, quizId, quiz, sc) {
  stopAll();
  Object.assign(H, { pin, quizId, quiz, sc: sc || {}, players: {}, answers: {}, qi: -1, phase: "lobby" });
  H.unsubs.push(listen(`${g()}/players`, (v) => { H.players = v || {}; refresh(); }));
  H.unsubs.push(listen(".info/connected", (c) => netStatus(c ? "on" : "off")));
}

export async function createGame(quizId, quiz) {
  loading("جاري إنشاء اللعبة…");
  try {
    let pin = "";
    for (let i = 0; i < 10 && !pin; i++) {
      const p = String(100000 + Math.floor(Math.random() * 900000));
      if (!(await get(R(`games/${p}/host`))).exists()) pin = p;
    }
    if (!pin) throw new Error("no free pin");
    await set(R(`games/${pin}`), {
      host: me().uid, quizId, quizTitle: quiz.title, createdAt: serverTimestamp(),
      status: { phase: "lobby", qi: -1, qid: "-1", total: quiz.questions.length }
    });
    attach(pin, quizId, quiz, {});
    lobby();
  } catch (e) { fail(e); back(); }
}

export async function resumeGame(pin) {
  loading("جاري استئناف اللعبة…");
  try {
    const s = (await get(R(`games/${pin}`))).val();
    const quiz = s && (await get(R(`quizzes/${s.quizId}`))).val();
    if (!quiz) { toast("الاختبار المرتبط بهذه اللعبة لم يعد موجودًا.", true); return back(); }
    attach(pin, s.quizId, quiz, (s.secret && s.secret.scores) || {});
    const st = s.status || { phase: "lobby", qi: -1 };
    H.qi = st.qi;
    if (st.duration) H.dur = Math.round(st.duration / 1000);
    if (st.phase === "lobby") lobby();
    else if (st.phase === "ready" || st.phase === "question") { H.qi = st.qi - 1; nextQuestion(); }
    else if (st.phase === "closed") { nextQuestion(); }
    else final(true);
  } catch (e) { fail(e); back(); }
}

function refresh() {
  if (H.phase === "lobby") renderPlayers();
  const ac = $("#ansCount"); if (ac) ac.textContent = Object.keys(H.answers).length;
  const pc = $("#plCount"); if (pc) pc.textContent = live().length;
}

/* ------------------------------------------------------------ lobby */
function lobby() {
  H.phase = "lobby";
  const url = location.origin + location.pathname + "?pin=" + H.pin;
  const withHints = QS().filter((q) => q.hint).length;
  let qr = "";
  try { const q = qrcode(0, "M"); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 5, margin: 1, scalable: true }); } catch (e) { qr = ""; }
  view(`
    <div class="lobby">
      <div class="term pin-card">${termBar("game --pin")}
        <div class="term-body">
          <p class="pin-label">ادخل من جوالك وأدخل الرمز</p>
          <div class="pin">${H.pin}</div>
          ${qr ? `<div class="qr">${qr}</div>` : ""}
          <p class="join-url">${esc(url)}</p>
        </div>
      </div>
      <div class="term">${termBar("players --waiting")}
        <div class="term-body">
          <div class="players-head">
            <h2 class="h2">${esc(H.quiz.title)}</h2>
            <span class="count-badge">${icon("users")}<span id="lc">0</span></span>
          </div>
          <div class="players" id="pl"></div>
          <div class="settings">
            <div class="set-row"><span class="set-lbl">وقت كل سؤال <small>(بالثواني)</small></span>${segHTML("dur", [10, 15, 20, 30, 45, 60], H.dur)}</div>
            <div class="set-row"><span class="set-lbl">التلميحات للمشاركين</span>${segHTML("hints", ["on", "off"], H.hints ? "on" : "off", (v) => (v === "on" ? "💡 مفعّلة" : "مقفلة"))}
              <small class="muted">${withHints ? `${withHints} من ${QS().length} أسئلة لها تلميح` : "لا توجد تلميحات في هذا الاختبار. أضفها من محرّر الأسئلة."}</small></div>
            <span class="muted">${QS().length} أسئلة</span>
          </div>
          <div class="btn-row" style="justify-content:flex-start;margin-top:22px">
            <button class="block-btn" id="start" type="button" disabled>ابدأ اللعبة ←</button>
            <button class="link-btn" id="cancel" type="button">إلغاء اللعبة</button>
          </div>
        </div>
      </div>
    </div>`);
  on('input[name="dur"]', "change", (e) => { H.dur = Number(e.target.value); });
  on('input[name="hints"]', "change", (e) => { H.hints = e.target.value === "on"; });
  on("#start", "click", () => { Sound.go(); H.qi = -1; nextQuestion(); });
  on("#cancel", "click", async () => {
    if (!confirm("إلغاء اللعبة وحذفها؟")) return;
    H.phase = "idle"; stopAll();
    try { await remove(R(g())); } catch (e) { fail(e); }
    netStatus(null); back();
  });
  renderPlayers();
}

function renderPlayers() {
  const box = $("#pl"); if (!box) return;
  const list = Object.entries(H.players).filter(([, p]) => p);
  $("#lc").textContent = live().length;
  $("#start").disabled = !live().length;
  box.innerHTML = list.length
    ? list.map(([uid, p]) => `<span class="chip ${p.online ? "" : "off"}" data-u="${esc(uid)}" title="اضغط للإزالة">${esc(p.name)}</span>`).join("")
    : `<p class="muted" style="font-size:18px">بانتظار اللاعبين<span class="waiting-dots"></span></p>`;
  box.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => kick(c.dataset.u)));
}

async function kick(uid) {
  const p = H.players[uid];
  if (!p || !confirm(`إزالة "${p.name}" من اللعبة؟`)) return;
  delete H.sc[uid];
  try { await update(R(g()), { [`banned/${uid}`]: true, [`players/${uid}`]: null, [`scores/${uid}`]: null }); } catch (e) { fail(e); }
}

/* ------------------------------------------------------------ question */
async function nextQuestion() {
  H.qi++;
  if (H.qi >= QS().length) return final();
  H.phase = "ready";
  const q = QS()[H.qi];
  view(`
    <div class="progress"><i style="width:${(H.qi / QS().length) * 100}%"></i></div>
    <div class="screen center ready">
      <span class="q-num">QUESTION ${H.qi + 1} / ${QS().length}</span>
      <p class="q-text">${fmt(q.q)}</p>
      <div class="ready-bar"><i style="animation-duration:${READY_MS}ms"></i></div>
    </div>`);
  Sound.reveal();
  try {
    await update(R(g()), {
      status: { phase: "ready", qi: H.qi, qid: String(H.qi), total: QS().length },
      current: { i: H.qi, q: q.q, options: q.options, ...(H.hints && q.hint ? { hint: q.hint } : {}) },
      reveal: null
    });
  } catch (e) { fail(e); }
  later(openAnswers, READY_MS);
}

async function openAnswers() {
  const q = QS()[H.qi];
  H.phase = "question"; H.answers = {}; H.totalMs = (Number(q.time) || H.dur) * 1000;
  view(`
    <div class="progress"><i style="width:${((H.qi + 1) / QS().length) * 100}%"></i></div>
    <div class="term q-card">${termBar(`question ${H.qi + 1}/${QS().length}`)}<div class="term-body"><p class="q-text">${fmt(q.q)}</p></div></div>
    <div class="q-mid">
      ${timerHTML()}
      <span class="q-num">PIN ${H.pin}</span>
      <div class="stat"><b><span id="ansCount">0</span>/<span id="plCount">${live().length}</span></b><span>أجابوا</span></div>
    </div>
    ${tilesHTML(q)}
    <div class="btn-row" style="justify-content:flex-start"><button class="link-btn" id="skip" type="button">إنهاء الوقت الآن</button></div>`);
  Sound.go();
  on("#skip", "click", endQuestion);
  try {
    await update(R(`${g()}/status`), { phase: "question", qStart: serverTimestamp(), duration: H.totalMs });
    H.qStart = (await get(R(`${g()}/status/qStart`))).val() || serverNow();
  } catch (e) { fail(e); H.qStart = serverNow(); }
  if (H.phase !== "question") return;
  const left = Math.max(0, H.qStart + H.totalMs - serverNow());
  const t = $("#timer");
  if (t) H.stop = runTimer(t, H.totalMs, left, () => { const s = $("#skip"); if (s) s.remove(); later(endQuestion, 1200); });
  H.ansUnsub = listen(`${g()}/answers/${H.qi}`, (v) => {
    H.answers = v || {};
    refresh();
    const l = live();
    if (l.length && l.every((u) => H.answers[u])) endQuestion();
  });
}

async function endQuestion() {
  if (H.phase !== "question") return;
  H.phase = "closed";
  if (H.stop) { H.stop(); H.stop = null; }
  if (H.ansUnsub) { H.ansUnsub(); H.ansUnsub = null; }
  const q = QS()[H.qi];
  loading("انتهى الوقت…");
  let answers = H.answers;
  try {
    await update(R(`${g()}/status`), { phase: "closed" }); // يقفل الإجابات على الخادم
    answers = (await get(R(`${g()}/answers/${H.qi}`))).val() || {};
  } catch (e) { fail(e); }

  const counts = q.options.map(() => 0);
  const uids = new Set([...Object.keys(H.players), ...Object.keys(H.sc)]);
  uids.forEach((uid) => {
    const prev = H.sc[uid] || { score: 0, streak: 0, correct: 0, totalMs: 0 };
    const a = answers[uid];
    const valid = a && Number.isInteger(a.choice) && a.choice < counts.length;
    let streak = prev.streak || 0, correct = prev.correct || 0, totalMs = prev.totalMs || 0, pts = 0;
    const ms = valid ? Math.max(0, Math.min(H.totalMs, a.at - H.qStart)) : 0;
    if (valid) counts[a.choice]++;
    const ok = !!(valid && a.choice === q.answer);
    if (ok) { streak++; correct++; pts = scoreFor(ms, H.totalMs, streak); totalMs += ms; } else streak = 0;
    const log = {};
    if (prev.log) Object.entries(prev.log).forEach(([k, v]) => { if (v) log[k] = v; });
    log[H.qi] = { c: valid ? a.choice : -1, ms, p: pts };
    const name = (H.players[uid] && H.players[uid].name) || prev.name || "?";
    H.sc[uid] = { name, qi: H.qi, score: (prev.score || 0) + pts, last: pts, streak, correct, totalMs, ok, answered: !!valid, log };
  });
  const order = ranked();
  order.forEach((p, i) => { H.sc[p.uid].rank = i + 1; });

  // بعد انتهاء الوقت فقط: الإجابة الصحيحة ولوحة الصدارة تظهر للجميع، ونتيجة كل لاعب في scores/{uid}
  const top = order.slice(0, 5).map((p) => ({ u: p.uid, n: p.name, s: p.score, d: p.last || 0 }));
  const upd = {};
  Object.entries(H.sc).forEach(([uid, sc]) => {
    upd[`secret/scores/${uid}`] = sc;
    upd[`scores/${uid}`] = { qi: H.qi, score: sc.score, last: sc.last, ok: !!sc.ok, rank: sc.rank, players: order.length, streak: sc.streak || 0 };
  });
  upd.reveal = { qi: H.qi, answer: q.answer, explain: q.explain || "", top, players: order.length };
  try { await update(R(g()), upd); } catch (e) { fail(e); }

  const answered = counts.reduce((a, b) => a + b, 0);
  const last = H.qi >= QS().length - 1;
  view(`
    <div class="progress"><i style="width:${((H.qi + 1) / QS().length) * 100}%"></i></div>
    <div class="term q-card">${termBar(`question ${H.qi + 1}/${QS().length} // answer`)}<div class="term-body"><p class="q-text">${fmt(q.q)}</p></div></div>
    ${tilesHTML(q, { correct: q.answer, counts })}
    ${explainHTML(q.explain)}
    <div class="btn-row"><span class="pill-stat">${answered}/${order.length} أجابوا</span><button class="block-btn" id="lb" type="button">لوحة الصدارة 🏆</button></div>`);
  Sound.reveal();
  $("#lb").focus();
  on("#lb", "click", () => { Sound.pop(); leaderboard(order, last); });
}

function leaderboard(order, last) {
  const top = order.slice(0, 5).map((p) => ({ u: p.uid, n: p.name, s: p.score, d: p.last || 0 }));
  view(`
    <div class="progress"><i style="width:${((H.qi + 1) / QS().length) * 100}%"></i></div>
    <div class="screen center" style="flex:0;gap:6px"><span class="q-num">LEADERBOARD // ${H.qi + 1} / ${QS().length}</span><h2 class="h2">لوحة الصدارة</h2></div>
    ${top.length ? boardHTML(top) : `<p class="muted" style="text-align:center">لا يوجد لاعبون بعد.</p>`}
    <div class="btn-row"><button class="block-btn" id="nx" type="button">${last ? "النتائج النهائية 🏆" : "السؤال التالي ←"}</button></div>`);
  animateBoard();
  later(() => { Sound.fanfare(); if (top.length) confetti(70); }, Math.max(0, top.length - 1) * boardStep + 350);
  $("#nx").focus();
  on("#nx", "click", () => { Sound.go(); nextQuestion(); });
}

/* ------------------------------------------------------------ final */
async function final(already = false) {
  H.phase = "end";
  stopAll();
  const order = ranked();
  order.forEach((p, i) => { p.rank = i + 1; H.sc[p.uid].rank = i + 1; });
  if (!already) {
    const upd = {};
    upd[`${g()}/status/phase`] = "end";
    order.forEach((p) => { upd[`${g()}/scores/${p.uid}`] = { qi: H.qi, score: p.score, last: p.last || 0, ok: !!p.ok, rank: p.rank, players: order.length, streak: p.streak || 0 }; });
    upd[`results/${H.pin}`] = {
      title: H.quiz.title, quizId: H.quizId, at: serverTimestamp(), host: me().uid, total: QS().length,
      questions: QS().map((q) => ({ q: q.q, answer: q.answer, options: q.options })),
      players: Object.fromEntries(order.map((p) => [p.uid, { name: p.name, score: p.score, correct: p.correct || 0, rank: p.rank, totalMs: p.totalMs || 0, log: p.log || {} }]))
    };
    order.forEach((p) => {
      upd[`users/${p.uid}/history/${H.pin}`] = { title: H.quiz.title, score: p.score, rank: p.rank, correct: p.correct || 0, total: QS().length, players: order.length, at: serverTimestamp() };
    });
    try { await update(ROOT(), upd); toast("تم حفظ النتائج في قاعدة البيانات ✓"); } catch (e) { fail(e); }
  }
  const pod = (p, n) => (p ? `<div class="pod p${n}"><div class="who">${esc(p.name)}</div><div class="pts">${p.score}</div><div class="stand">${n === 1 ? icon("trophy") : n}</div></div>` : `<div class="pod p${n}"></div>`);
  view(`
    <div class="screen center" style="flex:0;gap:6px"><span class="q-num">FINAL RESULTS</span><h2 class="h2">الفائزون 🏆</h2></div>
    <div class="podium">${pod(order[1], 2)}${pod(order[0], 1)}${pod(order[2], 3)}</div>
    <div class="term">${termBar("results --all")}
      <div class="term-body" style="overflow-x:auto">${resultsTable(order, QS().length)}</div>
    </div>
    <div class="btn-row">
      <button class="block-btn" id="csv" type="button">${icon("download").replace("<svg", '<svg style="width:22px;height:22px"')} تصدير النتائج (Excel)</button>
      <button class="block-btn ghost" id="dash" type="button">لوحة التحكم</button>
    </div>`);
  if (!already) later(() => { confetti(220); Sound.fanfare(); }, 2300);
  on("#csv", "click", () => exportResults(H.quiz.title, QS(), order));
  on("#dash", "click", () => { H.phase = "idle"; netStatus(null); back(); });
}

export function resultsTable(order, total) {
  return `<table class="results">
    <thead><tr><th>#</th><th>الاسم</th><th>النقاط</th><th>صحيحة</th><th>متوسط زمن الإجابة الصحيحة</th></tr></thead>
    <tbody>${order.map((p) => `<tr><td class="n">${p.rank}</td><td>${esc(p.name)}</td><td class="n">${p.score}</td><td class="n">${p.correct || 0}/${total}</td><td class="n">${p.correct ? sec((p.totalMs || 0) / p.correct) + "s" : "—"}</td></tr>`).join("")}</tbody>
  </table>`;
}

export function exportResults(title, questions, order) {
  const head = ["الترتيب", "الاسم", "النقاط", "الإجابات الصحيحة", ...questions.map((_, i) => `س${i + 1}`)];
  const rows = order.map((p) => [p.rank, p.name, p.score, `${p.correct || 0}/${questions.length}`,
    ...questions.map((q, i) => {
      const a = p.log && p.log[i];
      if (!a || a.c < 0) return "—";
      return `${LETTERS[a.c]} ${a.c === q.answer ? "✓" : "✗"} (${sec(a.ms)}ث) +${a.p}`;
    })]);
  downloadCSV(`${title}-${today()}.csv`, [head, ...rows]);
}
