// نقطة البداية: الصفحة الرئيسية والتوجيه
import { esc, view, on, icon, Sound, netStatus, termBar } from "./core.js?v=6";
import { configured, EMU } from "./fb.js?v=6";
import * as player from "./player.js?v=6";
import * as admin from "./admin.js?v=6";
import * as solo from "./solo.js?v=6";

const TITLE = "اختبار الأمن السيبراني";
const SUB = "Persistence · Lateral Movement · Credential Reuse · Network Segmentation";

function home() {
  netStatus(null);
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  view(`
    <div class="hero">
      <p class="kicker">WORKSHOP [04] // PERSISTENCE &amp; LATERAL MOVEMENT</p>
      <h1 class="title">${TITLE}</h1>
      <p class="sub">${SUB.split(" · ").map((s) => `<bdi class="en">${esc(s)}</bdi>`).join(" · ")}</p>
    </div>
    <div class="menu">
      <button class="block-btn" data-go="join" type="button"><span class="ico">${icon("join")}</span><span><b>انضم للعبة</b><small>عندك رمز اللعبة؟ ادخل من جوالك</small></span></button>
      <button class="block-btn ghost" data-go="solo" type="button"><span class="ico">${icon("solo")}</span><span><b>اختبار تجريبي</b><small>جرّب بنفسك في أي وقت، بدون رمز</small></span></button>
    </div>
    <p class="meta mono">LIVE QUIZ // TIMER // LEADERBOARD // SECURED DATABASE${EMU ? " // EMULATOR" : ""}</p>`);
  on("[data-go]", "click", (e) => {
    Sound.pop();
    const go = e.currentTarget.dataset.go;
    if (go === "join") player.joinScreen();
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

// رابط المقدّم سرّي: لا يوجد زر له، ويُفتح فقط بالرابط الخاص (نخزّن بصمته فقط، لا الرابط نفسه)
const HOST_KEY = "5a7109e50124bb4e6c97b1a46f6c27f0aabd5b4e84d2e7ddd89a08f96b268d4a";
async function isHostLink() {
  const h = location.hash.slice(1);
  if (!h || !crypto.subtle) return false;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(h));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("") === HOST_KEY;
}

async function boot() {
  if (!configured) return setupNeeded();
  const pin = new URLSearchParams(location.search).get("pin");
  if (await isHostLink()) return admin.adminEntry();
  // روابط مباشرة: #join للدخول برمز، #trial للاختبار التجريبي
  if (location.hash === "#join") return player.joinScreen();
  if (location.hash === "#trial") return solo.practiceList();
  const saved = JSON.parse(sessionStorage.getItem("cq_session") || "null");
  if (saved && (!pin || pin === saved.pin) && (await player.resumePlayer())) return;
  if (pin && /^\d{6}$/.test(pin)) return player.joinScreen(pin);
  home();
}
boot();
