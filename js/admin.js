// لوحة تحكم المقدّم: تسجيل الدخول، الاختبارات، النتائج، قاعدة بيانات اللاعبين
import { LETTERS, esc, fmt, fmtDate, view, $, $$, on, termBar, icon, loading, toast, downloadCSV, downloadBlob, today, segHTML, segVal } from "./core.js?v=11";
import { R, ROOT, get, set, update, remove, serverTimestamp, me, ready, adminLogin, isAdmin, logout, authError, EMU } from "./fb.js?v=11";
import { createGame, resumeGame, setBack, resultsTable, exportResults } from "./host.js?v=11";

let goHome = () => {};
export const setHome = (f) => { goHome = f; };
setBack(() => dashboard());

let tab = "quizzes";
const small = (n) => icon(n).replace("<svg", '<svg style="width:18px;height:18px"');

export async function adminEntry() {
  loading("جاري التحقق…");
  await ready();
  const u = me();
  if (u && !u.isAnonymous && (await isAdmin(u.uid))) return dashboard();
  loginScreen(u && !u.isAnonymous ? notAdminMsg(u) : "");
}

const notAdminMsg = (u) => `هذا الحساب ليس مشرفًا. أضف المعرّف التالي في قاعدة البيانات تحت admins بالقيمة true:\n${u.uid}`;

function loginScreen(msg = "") {
  view(`
    <div class="term narrow">${termBar("sudo login")}
      <form class="term-body form" id="lf">
        <div style="display:flex;align-items:center;gap:10px">${icon("lock").replace("<svg", '<svg style="width:28px;height:28px;color:var(--teal)"')}<h2 class="h2" style="font-size:26px">دخول المقدّم</h2></div>
        <label for="em">البريد الإلكتروني</label>
        <input id="em" class="input" type="email" autocomplete="username" dir="ltr" required>
        <label for="pw">كلمة المرور</label>
        <input id="pw" class="input" type="password" autocomplete="current-password" dir="ltr" required>
        <p class="err" id="err" style="white-space:pre-line;word-break:break-all">${esc(msg)}</p>
        <button class="block-btn solid" type="submit" id="go">دخول ←</button>
        ${EMU ? `<p class="muted mono" style="font-size:12px">EMULATOR MODE</p>` : ""}
      </form>
    </div>
    <button class="link-btn" type="button" data-back>رجوع للرئيسية</button>`, "center");
  $("#em").focus();
  on("[data-back]", "click", goHome);
  $("#lf").addEventListener("submit", async (e) => {
    e.preventDefault();
    const go = $("#go"), err = $("#err");
    go.disabled = true; go.textContent = "جاري الدخول…"; err.textContent = "";
    try {
      const u = await adminLogin($("#em").value.trim(), $("#pw").value);
      if (await isAdmin(u.uid)) return dashboard();
      err.textContent = notAdminMsg(u);
    } catch (ex) { err.textContent = authError(ex); }
    go.disabled = false; go.textContent = "دخول ←";
  });
}

function shell(content) {
  const u = me();
  const tabs = [["quizzes", "الاختبارات", "edit"], ["results", "النتائج", "trophy"], ["players", "اللاعبون", "users"]];
  view(`
    <div class="dash-head">
      <div class="tabs" role="tablist">${tabs.map(([k, t, i]) => `<button class="tab ${tab === k ? "on" : ""}" data-tab="${k}" role="tab" aria-selected="${tab === k}" type="button">${small(i)} ${t}</button>`).join("")}</div>
      <div class="who-am-i"><span class="mono" dir="ltr">${esc(u && u.email)}</span><button class="icon-btn" id="out" type="button" title="تسجيل الخروج">${icon("logout")}</button></div>
    </div>
    <div id="dash">${content}</div>`);
  on("[data-tab]", "click", (e) => { tab = e.currentTarget.dataset.tab; dashboard(); });
  on("#out", "click", async () => { await logout(); goHome(); });
}

export async function dashboard() {
  shell(`<div class="screen center"><div class="spinner"></div></div>`);
  try {
    if (tab === "quizzes") await quizzesTab();
    else if (tab === "results") await resultsTab();
    else await playersTab();
  } catch (e) { $("#dash").innerHTML = `<p class="err">${esc(authError(e))}</p>`; }
}

/* ================================================================ QUIZZES */
async function quizzesTab() {
  const uid = me().uid;
  const [qs, gs] = await Promise.all([get(R("quizzes")), get(R("games"))]);
  const quizzes = Object.entries(qs.val() || {}).sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
  const games = Object.entries(gs.val() || {});
  const active = games.filter(([, gm]) => gm.host === uid && gm.status && gm.status.phase !== "end");
  const ended = games.filter(([, gm]) => gm.status && gm.status.phase === "end");
  $("#dash").innerHTML = `
    ${active.length ? `<div class="term">${termBar("games --active")}<div class="term-body list">${active.map(([pin, gm]) => `
      <div class="li"><div><b>${esc(gm.quizTitle)}</b><small class="mono" dir="ltr">PIN ${pin} · ${esc(gm.status.phase)} · Q${(gm.status.qi ?? -1) + 1}</small></div>
      <div class="acts"><button class="block-btn small" data-resume="${pin}" type="button">${small("play")} استئناف</button><button class="icon-btn" data-delgame="${pin}" type="button" title="حذف">${icon("trash")}</button></div></div>`).join("")}</div></div>` : ""}
    <div class="dash-tools">
      <button class="block-btn small" id="new" type="button">${small("plus")} اختبار جديد</button>
      <label class="block-btn small ghost" style="cursor:pointer">${small("upload")} استيراد ملف JSON<input type="file" id="imp" accept=".json,application/json" hidden></label>
      ${ended.length ? `<button class="link-btn" id="clean" type="button">حذف ${ended.length} لعبة منتهية (النتائج محفوظة)</button>` : ""}
    </div>
    <div class="cards">${quizzes.map(([id, q]) => `
      <div class="term qcard">${termBar(id)}<div class="term-body">
        <h3>${fmt(q.title)}</h3>
        <p class="muted">${(q.questions || []).length} أسئلة · آخر تعديل ${fmtDate(q.updatedAt)}</p>
        <label class="switch"><input type="checkbox" data-practice="${id}" ${q.practice ? "checked" : ""}><span></span> متاح للتدريب المنفرد <small class="muted">(يكشف الإجابات للاعبين)</small></label>
        <div class="acts">
          <button class="block-btn small" data-play="${id}" type="button">${small("play")} ابدأ لعبة</button>
          <button class="icon-btn" data-edit="${id}" type="button" title="تعديل">${icon("edit")}</button>
          <button class="icon-btn" data-export="${id}" type="button" title="تصدير JSON">${icon("download")}</button>
          <button class="icon-btn" data-del="${id}" type="button" title="حذف">${icon("trash")}</button>
        </div>
      </div></div>`).join("") || `<p class="muted">لا توجد اختبارات بعد. أنشئ اختبارًا أو استورد ملف الأسئلة.</p>`}
    </div>`;
  const Q = Object.fromEntries(quizzes);
  on("[data-play]", "click", (e) => createGame(e.currentTarget.dataset.play, Q[e.currentTarget.dataset.play]));
  on("[data-resume]", "click", (e) => resumeGame(e.currentTarget.dataset.resume));
  on("[data-edit]", "click", (e) => editor(e.currentTarget.dataset.edit, Q[e.currentTarget.dataset.edit]));
  on("[data-export]", "click", (e) => {
    const q = Q[e.currentTarget.dataset.export];
    downloadBlob(`${q.title}.json`, new Blob([JSON.stringify({ title: q.title, questions: q.questions }, null, 2)], { type: "application/json" }));
  });
  on("[data-del]", "click", async (e) => {
    const id = e.currentTarget.dataset.del;
    if (!confirm(`حذف الاختبار "${Q[id].title}" نهائيًا؟`)) return;
    try { await update(ROOT(), { [`quizzes/${id}`]: null, [`practiceIndex/${id}`]: null }); toast("تم الحذف"); dashboard(); } catch (ex) { toast(authError(ex), true); }
  });
  on("[data-delgame]", "click", async (e) => {
    if (!confirm("حذف هذه اللعبة؟")) return;
    try { await remove(R(`games/${e.currentTarget.dataset.delgame}`)); dashboard(); } catch (ex) { toast(authError(ex), true); }
  });
  on("[data-practice]", "change", async (e) => {
    const box = e.currentTarget, id = box.dataset.practice, v = box.checked, q = Q[id];
    try {
      await update(ROOT(), { [`quizzes/${id}/practice`]: v, [`practiceIndex/${id}`]: v ? { title: q.title, count: (q.questions || []).length } : null });
      toast(v ? "أصبح الاختبار متاحًا للتدريب" : "أُوقف التدريب على هذا الاختبار");
    } catch (ex) { box.checked = !v; toast(authError(ex), true); }
  });
  on("#new", "click", () => editor(null, { title: "", questions: [blankQ()] }));
  on("#clean", "click", async () => {
    if (!confirm(`حذف ${ended.length} لعبة منتهية؟ النتائج تبقى في تبويب النتائج.`)) return;
    try { await update(ROOT(), Object.fromEntries(ended.map(([pin]) => [`games/${pin}`, null]))); toast("تم التنظيف"); dashboard(); } catch (ex) { toast(authError(ex), true); }
  });
  $("#imp").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const quiz = normalize(data);
      const err = validate(quiz);
      if (err) return toast(err, true);
      await set(R(`quizzes/${newId()}`), { ...quiz, practice: false, updatedAt: serverTimestamp() });
      toast(`تم استيراد "${quiz.title}" (${quiz.questions.length} سؤال)`);
      dashboard();
    } catch (ex) { toast(ex instanceof SyntaxError ? "الملف ليس JSON صالحًا." : authError(ex), true); }
  });
}

const newId = () => "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const blankQ = () => ({ q: "", options: ["", "", "", ""], answer: 0, explain: "" });
function normalize(d) {
  return {
    title: String(d.title || "اختبار بدون عنوان").slice(0, 120),
    questions: (d.questions || []).map((x) => {
      const o = { q: String(x.q || "").trim(), options: (x.options || []).map((s) => String(s).trim()).slice(0, 4), answer: Number(x.answer) || 0, explain: String(x.explain || "").trim() };
      const hint = String(x.hint || "").trim().slice(0, 200);
      if (hint) o.hint = hint;
      if (x.time) o.time = Number(x.time);
      return o;
    })
  };
}
function validate(q) {
  if (!q.title.trim()) return "اكتب عنوان الاختبار.";
  if (!q.questions.length) return "أضف سؤالًا واحدًا على الأقل.";
  for (let i = 0; i < q.questions.length; i++) {
    const x = q.questions[i];
    if (!x.q) return `السؤال ${i + 1}: النص فارغ.`;
    if (x.options.length < 2 || x.options.length > 4) return `السؤال ${i + 1}: يجب أن يكون له من 2 إلى 4 خيارات.`;
    if (x.options.some((o) => !o)) return `السؤال ${i + 1}: يوجد خيار فارغ.`;
    if (!(x.answer >= 0 && x.answer < x.options.length)) return `السؤال ${i + 1}: اختر الإجابة الصحيحة.`;
  }
  return "";
}

/* ------------------------------------------------------------ editor */
function editor(id, quiz) {
  const st = JSON.parse(JSON.stringify(quiz));
  st.questions = st.questions || [];
  const draw = () => {
    $("#dash").innerHTML = `
      <div class="term">${termBar(id ? `edit ${id}` : "new quiz")}<div class="term-body form">
        <label for="t">عنوان الاختبار</label>
        <input id="t" class="input" maxlength="120" value="${esc(st.title)}">
      </div></div>
      ${st.questions.map((x, i) => `
      <div class="term qedit" data-q="${i}">${termBar(`question ${i + 1}`)}<div class="term-body form">
        <div class="qe-head"><label>السؤال ${i + 1}</label><span class="acts">
          <button class="icon-btn" data-mv="${i},-1" type="button" title="أعلى" ${i === 0 ? "disabled" : ""}>${icon("up")}</button>
          <button class="icon-btn" data-mv="${i},1" type="button" title="أسفل" ${i === st.questions.length - 1 ? "disabled" : ""}>${icon("down")}</button>
          <button class="icon-btn" data-rmq="${i}" type="button" title="حذف السؤال">${icon("trash")}</button></span></div>
        <textarea class="input qq" rows="2">${esc(x.q)}</textarea>
        <label>الخيارات (اختر الصحيح)</label>
        ${x.options.map((o, j) => `<div class="opt-row">
          <input type="radio" name="a${i}" value="${j}" ${x.answer === j ? "checked" : ""} aria-label="الإجابة الصحيحة">
          <span class="tile-mini c${j}">${LETTERS[j]}</span>
          <input class="input qo" value="${esc(o)}" placeholder="الخيار ${LETTERS[j]}">
          ${x.options.length > 2 ? `<button class="icon-btn" data-rmo="${i},${j}" type="button" title="حذف الخيار">${icon("x")}</button>` : ""}
        </div>`).join("")}
        ${x.options.length < 4 ? `<button class="link-btn" data-addo="${i}" type="button" style="align-self:flex-start">+ خيار</button>` : ""}
        <label>💡 التلميح (اختياري، يظهر للمشارك إذا ضغط زر التلميح)</label>
        <input class="input qh" maxlength="200" value="${esc(x.hint || "")}" placeholder="مثال: فكّر في الشيء الذي يبقى بعد إعادة التشغيل">
        <label>الشرح بعد الإجابة (اختياري)</label>
        <input class="input qx" value="${esc(x.explain || "")}">
        <label>وقت السؤال <small>(بالثواني)</small></label>
        ${segHTML(`qt${i}`, [0, 10, 15, 20, 30, 45, 60], x.time || 0, (s) => (s ? s : "حسب اللعبة"))}
      </div></div>`).join("")}
      <div class="dash-tools">
        <button class="block-btn small ghost" id="addq" type="button">${small("plus")} سؤال (٤ خيارات)</button>
        <button class="block-btn small ghost" id="addtf" type="button">${small("plus")} صح أم خطأ</button>
      </div>
      <p class="err" id="err"></p>
      <div class="dash-tools">
        <button class="block-btn" id="save" type="button">حفظ الاختبار</button>
        <button class="link-btn" id="cancel" type="button">إلغاء</button>
      </div>`;
    bind();
  };
  const sync = () => {
    st.title = $("#t").value;
    $$(".qedit").forEach((el) => {
      const i = +el.dataset.q, x = st.questions[i];
      x.q = el.querySelector(".qq").value.trim();
      x.options = [...el.querySelectorAll(".qo")].map((n) => n.value.trim());
      const r = el.querySelector(`input[name="a${i}"]:checked`);
      x.answer = r ? +r.value : 0;
      x.explain = el.querySelector(".qx").value.trim();
      const h = el.querySelector(".qh").value.trim();
      if (h) x.hint = h; else delete x.hint;
      const t = +segVal(el, `qt${i}`);
      if (t) x.time = t; else delete x.time;
    });
  };
  const act = (fn) => () => { sync(); fn(); draw(); };
  function bind() {
    $$("[data-mv]").forEach((b) => b.addEventListener("click", act(() => {
      const [i, d] = b.dataset.mv.split(",").map(Number);
      const a = st.questions; [a[i], a[i + d]] = [a[i + d], a[i]];
    })));
    $$("[data-rmq]").forEach((b) => b.addEventListener("click", () => { if (confirm("حذف هذا السؤال؟")) act(() => st.questions.splice(+b.dataset.rmq, 1))(); }));
    $$("[data-rmo]").forEach((b) => b.addEventListener("click", act(() => {
      const [i, j] = b.dataset.rmo.split(",").map(Number), x = st.questions[i];
      x.options.splice(j, 1);
      if (x.answer === j) x.answer = 0; else if (x.answer > j) x.answer--;
    })));
    $$("[data-addo]").forEach((b) => b.addEventListener("click", act(() => st.questions[+b.dataset.addo].options.push(""))));
    on("#addq", "click", act(() => st.questions.push(blankQ())));
    on("#addtf", "click", act(() => st.questions.push({ q: "صح أم خطأ: ", options: ["صح", "خطأ"], answer: 0, explain: "" })));
    on("#cancel", "click", () => dashboard());
    on("#save", "click", async () => {
      sync();
      const quiz = normalize(st);
      const err = validate(quiz);
      if (err) { $("#err").textContent = err; return; }
      const key = id || newId();
      const practice = !!st.practice;
      try {
        await update(ROOT(), {
          [`quizzes/${key}`]: { ...quiz, practice, updatedAt: serverTimestamp() },
          ...(practice ? { [`practiceIndex/${key}`]: { title: quiz.title, count: quiz.questions.length } } : {})
        });
        toast("تم الحفظ ✓");
        dashboard();
      } catch (ex) { $("#err").textContent = authError(ex); }
    });
  }
  draw();
}

/* ================================================================ RESULTS */
async function resultsTab() {
  const rs = Object.entries((await get(R("results"))).val() || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  const box = $("#dash");
  box.innerHTML = rs.length ? `<div class="term">${termBar("results --list")}<div class="term-body list">${rs.map(([pin, r]) => {
    const ps = Object.values(r.players || {});
    const win = ps.find((p) => p.rank === 1);
    return `<div class="li"><div><b>${esc(r.title)}</b><small>${fmtDate(r.at)} · ${ps.length} لاعب${win ? ` · الفائز: ${esc(win.name)} (${win.score})` : ""}</small></div>
      <div class="acts"><button class="block-btn small" data-view="${pin}" type="button">عرض</button><button class="icon-btn" data-csv="${pin}" type="button" title="تصدير">${icon("download")}</button><button class="icon-btn" data-del="${pin}" type="button" title="حذف">${icon("trash")}</button></div></div>`;
  }).join("")}</div></div>` : `<p class="muted">لا توجد نتائج محفوظة بعد. تُحفظ النتائج تلقائيًا عند نهاية كل لعبة.</p>`;
  const M = Object.fromEntries(rs);
  const order = (r) => Object.entries(r.players || {}).map(([uid, p]) => ({ uid, ...p })).sort((a, b) => a.rank - b.rank);
  on("[data-csv]", "click", (e) => { const r = M[e.currentTarget.dataset.csv]; exportResults(r.title, r.questions || [], order(r)); });
  on("[data-del]", "click", async (e) => {
    if (!confirm("حذف هذه النتائج نهائيًا؟")) return;
    try { await remove(R(`results/${e.currentTarget.dataset.del}`)); dashboard(); } catch (ex) { toast(authError(ex), true); }
  });
  on("[data-view]", "click", (e) => {
    const pin = e.currentTarget.dataset.view, r = M[pin];
    box.innerHTML = `<div class="term">${termBar(`results ${pin}`)}<div class="term-body" style="overflow-x:auto">
      <h3 style="margin-top:0">${fmt(r.title)}</h3><p class="muted">${fmtDate(r.at)}</p>${resultsTable(order(r), r.total)}</div></div>
      <div class="dash-tools"><button class="block-btn small" id="csv" type="button">${small("download")} تصدير (Excel)</button><button class="link-btn" id="bk" type="button">رجوع</button></div>`;
    on("#csv", "click", () => exportResults(r.title, r.questions || [], order(r)));
    on("#bk", "click", () => dashboard());
  });
}

/* ================================================================ PLAYERS */
async function playersTab() {
  const users = Object.entries((await get(R("users"))).val() || {}).map(([uid, u]) => {
    const h = Object.values(u.history || {});
    return {
      uid, name: (u.profile && u.profile.name) || "—", last: u.profile && u.profile.lastSeen,
      games: h.length, total: h.reduce((s, x) => s + (x.score || 0), 0),
      best: h.length ? Math.min(...h.map((x) => x.rank || 99)) : null,
      correct: h.reduce((s, x) => s + (x.correct || 0), 0), asked: h.reduce((s, x) => s + (x.total || 0), 0),
      practice: Object.keys(u.practice || {}).length, history: h
    };
  }).sort((a, b) => b.total - a.total || (b.last || 0) - (a.last || 0));
  $("#dash").innerHTML = users.length ? `
    <div class="dash-tools"><span class="count-badge">${icon("users")} ${users.length}</span><button class="block-btn small" id="csv" type="button">${small("download")} تصدير اللاعبين (Excel)</button></div>
    <div class="term">${termBar("db --users")}<div class="term-body" style="overflow-x:auto"><table class="results">
      <thead><tr><th>الاسم</th><th>الألعاب</th><th>مجموع النقاط</th><th>أفضل مركز</th><th>الدقة</th><th>آخر ظهور</th></tr></thead>
      <tbody>${users.map((u) => `<tr><td>${esc(u.name)}</td><td class="n">${u.games}</td><td class="n">${u.total}</td><td class="n">${u.best ?? "—"}</td><td class="n">${u.asked ? Math.round((u.correct / u.asked) * 100) + "%" : "—"}</td><td>${fmtDate(u.last)}</td></tr>`).join("")}</tbody>
    </table></div></div>` : `<p class="muted">لا يوجد لاعبون مسجلون بعد.</p>`;
  on("#csv", "click", () => downloadCSV(`players-${today()}.csv`, [
    ["الاسم", "المعرّف", "عدد الألعاب", "مجموع النقاط", "أفضل مركز", "إجابات صحيحة", "مجموع الأسئلة", "آخر ظهور", "الألعاب"],
    ...users.map((u) => [u.name, u.uid, u.games, u.total, u.best ?? "", u.correct, u.asked, fmtDate(u.last),
      u.history.map((h) => `${h.title}: ${h.score} (المركز ${h.rank}/${h.players})`).join(" | ")])
  ]));
}
