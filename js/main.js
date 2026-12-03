// نقطة البداية: الصفحة الرئيسية والتوجيه
import { esc, view, on, icon, Sound, netStatus, termBar } from "./core.js?v=11";
import { configured, EMU } from "./fb.js?v=11";
import * as player from "./player.js?v=11";
import * as admin from "./admin.js?v=11";
import * as solo from "./solo.js?v=11";
import { hostBusy, leaveHost } from "./host.js?v=11";

const TITLE = "كويز حصين";
const TAGLINE = "اختبار مباشر في الأمن السيبراني: جاوب أسرع، واجمع نقاط أكثر";
const SUB = "Persistence · Lateral Movement · Credential Reuse · Network Segmentation";

function home() {
  netStatus(null);
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  view(`
    <div class="hero">
      <p class="kicker">WORKSHOP [04] // PERSISTENCE &amp; LATERAL MOVEMENT</p>
      <h1 class="title">${TITLE}</h1>
      <p class="tagline">${TAGLINE}</p>
      <p class="sub">${SUB.split(" · ").map((s) => `<bdi class="en">${esc(s)}</bdi>`).join(" · ")}</p>
    </div>
    <div class="menu">
      <button class="block-btn" data-go="join" type="button"><span class="ico">${icon("join")}</span><span><b>انضم للعبة</b><small>عندك رمز اللعبة؟ ادخل من جوالك</small></span></button>
      <button class="block-btn ghost" data-go="solo" type="button"><span class="ico">${icon("solo")}</span><span><b>اختبار تجريبي</b><small>جرّب بنفسك في أي وقت، بدون رمز</small></span></button>
      <button class="block-btn ghost" data-go="host" type="button"><span class="ico">${icon("host")}</span><span><b>دخول المقدّم</b><small>للمقدّمين فقط: بالبريد وكلمة المرور</small></span></button>
    </div>
    <p class="meta mono">LIVE QUIZ // TIMER // LEADERBOARD // SECURED DATABASE${EMU ? " // EMULATOR" : ""}</p>`);
  document.getElementById("homeBtn").hidden = true;
  on("[data-go]", "click", (e) => {
    Sound.pop();
    const go = e.currentTarget.dataset.go;
    if (go === "join") player.joinScreen();
    else if (go === "host") { history.replaceState(null, "", "#admin"); admin.adminEntry(); }
    else solo.practiceList();
  });
}

function setupNeeded() {
  view(`
    <div class="term narrow" style="width:min(720px,100%)">${termBar("setup --required")}
      <div class="term-body" style="line-height:1.9">
        <h2 class="h2" style="font-size:26px">قاعدة البيانات غير مربوطة بعد</h2>
        <p class="muted">املأ ملف <bdi class="en">firebase-config.js</bdi> بإعدادات مشروع Firebase ثم أعد رفع الموقع. الخطوات كاملة في ملف <bdi class="en">SETUP.md</bdi>.</p>
      </div>
    </div>`, "center");
}

[player, admin, solo].forEach((m) => m.setHome(home));

// زر "الرئيسية" ثابت أعلى كل الصفحات. أثناء لعبة شغّالة يطلب ضغطة تأكيد ثانية.
let homeArm = 0;
document.getElementById("homeBtn").addEventListener("click", (e) => {
  const b = e.currentTarget;
  const busy = player.inGame() || hostBusy() || document.querySelector("#app .timer, #app .tile");
  if (busy && Date.now() - homeArm > 3000) {
    homeArm = Date.now();
    b.textContent = "متأكد؟ اضغط مرة ثانية"; b.classList.add("armed");
    setTimeout(() => { if (b.classList.contains("armed")) { b.textContent = "⌂ الرئيسية"; b.classList.remove("armed"); } }, 3000);
    return;
  }
  homeArm = 0;
  Sound.pop();
  if (hostBusy()) leaveHost();
  if (player.inGame()) return player.exitToHome();
  home();
});

async function boot() {
  if (!configured) return setupNeeded();
  const pin = new URLSearchParams(location.search).get("pin");
  // روابط مباشرة: #admin للمقدّم، #join للدخول برمز، #trial للاختبار التجريبي
  if (location.hash === "#admin") return admin.adminEntry();
  if (location.hash === "#join") return player.joinScreen();
  if (location.hash === "#trial") return solo.practiceList();
  const saved = JSON.parse(sessionStorage.getItem("cq_session") || "null");
  if (saved && (!pin || pin === saved.pin) && (await player.resumePlayer())) return;
  if (pin && /^\d{6}$/.test(pin)) return player.joinScreen(pin);
  home();
}
boot();
