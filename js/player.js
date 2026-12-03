// اللاعب: الدخول باللعبة، الإجابة، ردود الفعل، إعادة الاتصال
import {
  LETTERS, esc, fmt, cleanName, isFullName, FULLNAME_MSG, pick, view, $, on, termBar, icon, bigIcon, Sound, buzz, netStatus,
  confetti, runTimer, tilesHTML, explainHTML, loading, hintHTML, bindHint, boardHTML, animateBoard, countUp
} from "./core.js?v=11";
import { R, get, set, update, onDisconnect, serverTimestamp, listen, ensureUser, serverNow, authError } from "./fb.js?v=11";

const S = { pin: "", name: "", uid: "", unsubs: [], status: null, current: null, me: null, reveal: null, lastKey: "", joined: false, stop: null, answered: {} };
let goHome = () => {};
export const setHome = (f) => { goHome = f; };
export const inGame = () => S.joined;

function leave() {
  S.unsubs.forEach((u) => u()); S.unsubs = [];
  S.joined = false; S.lastKey = "";
  if (S.stop) S.stop();
  sessionStorage.removeItem("cq_session");
  netStatus(null);
}

export function joinScreen(pin = "", errMsg = "") {
  view(`
    <div class="term narrow">${termBar("join --game")}
      <form class="term-body form" id="jf" autocomplete="off">
        <label for="pin">رمز اللعبة (PIN)</label>
        <input id="pin" class="input big" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="000000" value="${esc(pin)}">
        <label for="nm">اسمك الثلاثي</label>
        <input id="nm" class="input" maxlength="40" placeholder="الاسم الأول + الأب + العائلة" value="${esc(localStorage.getItem("cq_name") || "")}">
        <p class="err" id="err">${esc(errMsg)}</p>
        <button class="block-btn solid" type="submit" id="go">دخول ←</button>
      </form>
    </div>
    <button class="link-btn" type="button" data-back>رجوع للرئيسية</button>`, "center");
  on("[data-back]", "click", () => { history.replaceState(null, "", location.pathname); goHome(); });
  const $pin = $("#pin"), $nm = $("#nm"), $err = $("#err"), $go = $("#go");
  (pin ? $nm : $pin).focus();
  $pin.addEventListener("input", () => { $pin.value = $pin.value.replace(/\D/g, "").slice(0, 6); });
  $("#jf").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p = $pin.value.trim(), n = cleanName($nm.value);
    if (!/^\d{6}$/.test(p)) { $err.textContent = "اكتب رمز اللعبة المكوّن من ٦ أرقام."; $pin.focus(); return; }
    if (!isFullName(n)) { $err.textContent = FULLNAME_MSG; $nm.focus(); return; }
    localStorage.setItem("cq_name", n);
    $go.disabled = true; $go.textContent = "جاري الدخول…"; $err.textContent = "";
    const err = await joinGame(p, n);
    if (err) { $go.disabled = false; $go.textContent = "دخول ←"; $err.textContent = err; Sound.wrong(); }
  });
}

// يعيد رسالة خطأ أو null عند النجاح
export async function joinGame(pin, name) {
  leave();
  netStatus("wait");
  try {
    const user = await ensureUser();
    const g = `games/${pin}`;
    S.uid = user.uid; S.pin = pin; S.name = name;
    const host = await get(R(`${g}/host`));
    if (!host.exists()) { netStatus(null); return "رمز اللعبة غير صحيح، أو أن اللعبة لم تبدأ بعد."; }
    const [st, banned, players] = await Promise.all([get(R(`${g}/status`)), get(R(`${g}/banned/${user.uid}`)), get(R(`${g}/players`))]);
    if (banned.exists()) { netStatus(null); return "لا يمكنك الدخول إلى هذه اللعبة."; }
    if ((st.val() || {}).phase === "end") { netStatus(null); return "انتهت هذه اللعبة. اطلب من المقدّم رمزًا جديدًا، أو جرّب الاختبار التجريبي من الصفحة الرئيسية."; }
    const all = players.val() || {};
    const taken = Object.entries(all).some(([uid, p]) => uid !== user.uid && (p.name || "").toLowerCase() === name.toLowerCase());
    if (taken) { netStatus(null); return "هذا الاسم مستخدم في اللعبة، اختر اسمًا آخر."; }
    if (all[user.uid]) await update(R(`${g}/players/${user.uid}`), { name, online: true });
    else await set(R(`${g}/players/${user.uid}`), { name, online: true, joinedAt: serverTimestamp() });
    update(R(`users/${user.uid}/profile`), { name, lastSeen: serverTimestamp() }).catch(() => {});
    sessionStorage.setItem("cq_session", JSON.stringify({ pin, name }));
    S.answered = JSON.parse(sessionStorage.getItem("cq_answered_" + pin) || "{}");
    S.joined = true;
    subscribe(g);
    Sound.pop();
    return null;
  } catch (e) {
    netStatus("off");
    return authError(e);
  }
}

// تتأخر قليلًا حتى تصل كل أجزاء التحديث (الحالة + النتيجة) معًا
let rt = 0;
const schedule = () => { clearTimeout(rt); rt = setTimeout(render, 80); };

function subscribe(g) {
  const uid = S.uid;
  const onlineRef = R(`${g}/players/${uid}/online`);
  S.unsubs.push(listen(".info/connected", (c) => {
    netStatus(c ? "on" : "off");
    if (c && S.joined) { onDisconnect(onlineRef).set(false).catch(() => {}); set(onlineRef, true).catch(() => {}); }
  }));
  S.unsubs.push(listen(`${g}/status`, (v) => { S.status = v; schedule(); }));
  S.unsubs.push(listen(`${g}/current`, (v) => { S.current = v; schedule(); }));
  S.unsubs.push(listen(`${g}/scores/${uid}`, (v) => { S.me = v; schedule(); }));
  S.unsubs.push(listen(`${g}/reveal`, (v) => { S.reveal = v; schedule(); }));
  S.unsubs.push(listen(`${g}/players/${uid}`, (v) => {
    if (!v && S.joined) { const pin = S.pin; leave(); joinScreen(pin, "تمت إزالتك من اللعبة."); }
  }));
}

const playerBar = () => `<div class="player-bar"><span>${esc(S.name)}</span><span class="mono muted">PIN ${esc(S.pin)}</span></div>`;

// زر الخروج للرئيسية: ضغطة للتأكيد ثم ضغطة للخروج (بدون نوافذ منبثقة)
let exitArm = 0;
document.addEventListener("click", (e) => {
  const b = e.target.closest("#px");
  if (!b) return;
  if (Date.now() - exitArm > 3000) {
    exitArm = Date.now();
    b.textContent = "متأكد؟ اضغط مرة ثانية";
    b.classList.add("armed");
    setTimeout(() => { if (b.isConnected) { b.textContent = "خروج ↩"; b.classList.remove("armed"); } }, 3000);
    return;
  }
  exitArm = 0;
  exitToHome();
});

export function exitToHome() {
  if (S.joined && S.pin && S.uid) {
    const onlineRef = R(`games/${S.pin}/players/${S.uid}/online`);
    onDisconnect(onlineRef).cancel().catch(() => {});
    set(onlineRef, false).catch(() => {});
  }
  sessionStorage.removeItem("cq_answered_" + S.pin);
  leave();
  history.replaceState(null, "", location.pathname);
  goHome();
}

function render() {
  const st = S.status;
  if (!S.joined || !st) return;
  const qi = st.qi;
  let key;
  switch (st.phase) {
    case "lobby": key = "lobby"; break;
    case "ready": key = S.current && S.current.i === qi ? `ready:${qi}` : "wait"; break;
    case "question":
      if (!S.current || S.current.i !== qi || !st.qStart) key = "wait";
      else key = S.answered[st.qid] !== undefined ? `sent:${qi}` : `q:${qi}`;
      break;
    case "closed": {
      // تظهر النتيجة بعد أن ينشر المقدّم الإجابة الصحيحة (reveal) ونتيجتك لهذا السؤال
      const r = S.reveal && S.reveal.qi === qi ? 1 : 0, m = S.me && S.me.qi === qi ? 1 : 0;
      key = `closed:${qi}:${r}${m}`; break;
    }
    case "end": key = S.me ? "end" : "end0"; break;
    default: key = "wait";
  }
  if (key === S.lastKey) return;
  // لا نعيد رسم شاشة "تم الإرسال" أو "انتهى الوقت" إلى السؤال
  if (key.startsWith("q:") && (S.lastKey === `late:${qi}`)) return;
  S.lastKey = key;
  if (S.stop) { S.stop(); S.stop = null; }
  const k = key.split(":")[0];
  if (k === "lobby") waitScreen(true);
  else if (k === "wait") waitScreen(false);
  else if (k === "ready") readyScreen();
  else if (k === "q") questionScreen();
  else if (k === "sent") sentScreen(S.answered[st.qid]);
  else if (k === "closed") closedScreen(S.answered[st.qid], key.split(":")[2][0] === "1");
  else if (k === "end") finalScreen();
  else if (k === "end0") waitScreen(false, "انتهت اللعبة — شكرًا لمشاركتك!");
}

function waitScreen(lobby, msg) {
  view(`
    ${playerBar()}
    <div class="screen center" style="gap:18px">
      ${bigIcon(lobby ? "check" : "terminal")}
      <p class="big-name">${lobby ? "أنت داخل!" : "أنت في اللعبة"}</p>
      <p class="muted" style="font-size:19px">${esc(msg || (lobby ? "شاهد اسمك على الشاشة — اللعبة ستبدأ قريبًا" : "انظر إلى الشاشة واستعد"))}<span class="waiting-dots"></span></p>
    </div>`);
}

function readyScreen() {
  const st = S.status, c = S.current;
  view(`
    ${playerBar()}
    <div class="screen center ready">
      <span class="q-num">QUESTION ${st.qi + 1} / ${st.total}</span>
      <p class="q-text">${fmt(c.q)}</p>
      <div class="ready-bar"><i style="animation-duration:4000ms"></i></div>
      <p class="muted">استعد…</p>
    </div>`);
}

function questionScreen() {
  const st = S.status, c = S.current;
  const left = Math.max(0, st.qStart + st.duration - serverNow());
  view(`
    ${playerBar()}
    <div class="timebar" id="tb"><i></i></div>
    <div class="q-top"><span class="q-num">Q ${st.qi + 1}/${st.total}</span></div>
    <p class="q-text" style="font-size:clamp(19px,3vw,30px)">${fmt(c.q)}</p>
    ${hintHTML(c.hint)}
    ${tilesHTML({ options: c.options }, { clickable: true })}`);
  bindHint(document.getElementById("app"));
  Sound.go();
  S.stop = runTimer($("#tb"), st.duration, left, () => lateScreen());
  on(".tile", "click", (e) => answer(st, c, Number(e.currentTarget.dataset.i)));
}

function answer(st, c, choice) {
  if (S.stop) { S.stop(); S.stop = null; }
  S.answered[st.qid] = choice;
  sessionStorage.setItem("cq_answered_" + S.pin, JSON.stringify(S.answered));
  S.lastKey = `sent:${st.qi}`;
  buzz(30); Sound.pop();
  sentScreen(choice, c);
  set(R(`games/${S.pin}/answers/${st.qid}/${S.uid}`), { choice, at: serverTimestamp() }).catch(() => {
    delete S.answered[st.qid];
    if (S.lastKey === `sent:${st.qi}`) lateScreen("لم تُسجَّل إجابتك — انتهى الوقت.");
  });
}

function sentScreen(choice, c = S.current) {
  view(`
    ${playerBar()}
    <div class="screen center" style="gap:20px">
      <div class="tile c${choice}" style="min-height:120px;width:min(420px,100%);justify-content:center;font-size:24px"><span class="letter">${LETTERS[choice]}</span><span class="txt">${fmt(c.options[choice])}</span></div>
      <div class="spinner"></div>
      <p style="font-size:20px">تم إرسال إجابتك ✓</p>
    </div>`);
}

function lateScreen(msg = "انتظر السؤال التالي…") {
  if (S.status) S.lastKey = `late:${S.status.qi}`;
  view(`${playerBar()}<div class="screen center"><div class="feedback late">${icon("clock", "big-ico")}<h2>انتهى الوقت!</h2><p>${esc(msg)}</p></div></div>`);
}

function closedScreen(choice, revealed) {
  const answered = choice !== undefined;
  const st = S.status, rv = S.reveal, c = S.current;
  if (!revealed || !rv || !c) {
    view(`
      ${playerBar()}
      <div class="screen center" style="gap:18px">
        ${bigIcon(answered ? "check" : "clock", answered ? "var(--teal)" : "var(--c3)")}
        <p class="big-name" style="font-size:clamp(26px,6vw,40px)">${answered ? "تم تسجيل إجابتك" : "لم تُجب على هذا السؤال"}</p>
        <p class="muted" style="font-size:19px">جاري التصحيح<span class="waiting-dots"></span></p>
      </div>`);
    return;
  }
  const m = S.me && S.me.qi === st.qi ? S.me : null;
  const ok = answered && choice === rv.answer;
  const kind = ok ? "ok" : answered ? "bad" : "late";
  const pts = m ? m.last || 0 : 0;
  view(`
    ${playerBar()}
    <div class="feedback ${kind}" style="width:100%;padding:18px">
      <h2 style="display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap">${icon(ok ? "check" : answered ? "x" : "clock").replace("<svg", '<svg style="width:40px;height:40px"')}
        ${ok ? pick(["إجابة صحيحة!", "ممتاز!", "أحسنت!"]) : answered ? "إجابة خاطئة" : "لم تُجب"}
        <span class="mono" style="direction:ltr">+<span id="gain">0</span></span></h2>
      ${m ? `<p>المركز <b>${m.rank}</b> من ${m.players} · مجموعك <b class="mono">${m.score}</b></p>` : ""}
      ${m && m.streak >= 2 ? `<span class="streak">${icon("flame")} سلسلة ×${m.streak}</span>` : ""}
    </div>
    <p class="sec-lbl">الإجابة الصحيحة</p>
    ${tilesHTML({ options: c.options }, { correct: rv.answer, picked: answered ? choice : null })}
    ${explainHTML(rv.explain)}
    ${rv.top && rv.top.length ? `<p class="sec-lbl">لوحة الصدارة</p>${boardHTML(rv.top, S.uid)}` : ""}
    <p class="muted" style="text-align:center">استعد للسؤال التالي<span class="waiting-dots"></span></p>`);
  countUp($("#gain"), 0, pts, 700);
  animateBoard();
  if (ok) { Sound.correct(); buzz([40, 40, 40]); } else { Sound.wrong(); buzz(200); }
}

function finalScreen() {
  const m = S.me, st = S.status;
  const medal = m.rank === 1 ? "🥇" : m.rank === 2 ? "🥈" : m.rank === 3 ? "🥉" : "";
  view(`
    <div class="screen center" style="gap:20px">
      <span class="q-num">GAME OVER</span>
      <p class="big-name">${medal} المركز ${m.rank || "—"}</p>
      <p class="muted" style="font-size:19px">${esc(S.name)}</p>
      <div class="summary">
        <div class="stat"><b>${m.score}</b><span>النقاط</span></div>
        <div class="stat"><b>${m.players || "—"}</b><span>عدد اللاعبين</span></div>
      </div>
      <p style="font-size:20px">${m.rank && m.rank <= 3 ? "أداء رائع! 🔐" : "شكرًا لمشاركتك — راجع المصطلحات وحاول مجددًا!"}</p>
      <button class="block-btn small" type="button" id="hm">الرئيسية</button>
    </div>`);
  if (m.rank && m.rank <= 3) { confetti(); Sound.fanfare(); } else Sound.reveal();
  on("#hm", "click", () => exitToHome());
}

// إعادة الاتصال تلقائيًا بعد تحديث الصفحة
export async function resumePlayer() {
  const saved = JSON.parse(sessionStorage.getItem("cq_session") || "null");
  if (!saved || !saved.pin) return false;
  loading(`جاري إعادة الاتصال باللعبة ${saved.pin}…`);
  const err = await joinGame(saved.pin, saved.name);
  if (err) joinScreen(saved.pin, err);
  return true;
}
