// أدوات مشتركة: عرض الشاشات، الأيقونات، الصوت، المؤقت، المؤثرات
export const LETTERS = ["أ", "ب", "ج", "د"];
export const READY_MS = 4000;

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// يعزل الكلمات الإنجليزية داخل النص العربي حتى لا تنقلب علامات الترقيم
export const fmt = (s) => String(s ?? "").split(/([A-Za-z][A-Za-z0-9_.\-]*(?: [A-Za-z0-9_.\-()]+)*)/)
  .map((part, i) => (i % 2 ? `<bdi class="en">${esc(part)}</bdi>` : esc(part))).join("");
export const cleanName = (s) => String(s || "").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
// الاسم الثلاثي: ٣ كلمات على الأقل، كل كلمة حرفان أو أكثر
export const isFullName = (n) => { const w = n.split(" ").filter(Boolean); return w.length >= 3 && w.every((x) => x.length >= 2); };
export const FULLNAME_MSG = "اكتب اسمك الثلاثي كاملًا (مثال: محمد أحمد العتيبي).";
export const sec = (ms) => (ms / 1000).toFixed(1);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const fmtDate = (t) => (t ? new Date(t).toLocaleString("ar-SA-u-nu-latn", { dateStyle: "medium", timeStyle: "short" }) : "—");

const $app = document.getElementById("app");
let cleanup = [];
export function view(html, cls = "") {
  cleanup.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
  cleanup = [];
  $app.innerHTML = `<section class="screen ${cls}">${html}</section>`;
  const hb = document.getElementById("homeBtn");
  if (hb) { hb.hidden = false; hb.textContent = "⌂ الرئيسية"; hb.classList.remove("armed"); }
  window.scrollTo(0, 0);
}
export const onCleanup = (f) => cleanup.push(f);
export const $ = (sel) => $app.querySelector(sel);
export const $$ = (sel) => [...$app.querySelectorAll(sel)];
export const on = (sel, ev, fn) => $app.querySelectorAll(sel).forEach((el) => el.addEventListener(ev, fn));
export const later = (fn, ms) => { const t = setTimeout(fn, ms); cleanup.push(() => clearTimeout(t)); return t; };
export const termBar = (title) => `<div class="term-bar"><i></i><i></i><i></i><span>${esc(title)}</span></div>`;
export const loading = (msg) => view(`<div class="screen center"><div class="spinner"></div><p class="muted">${esc(msg)}</p></div>`);

export function toast(msg, bad = false) {
  const t = document.createElement("div");
  t.className = "toast" + (bad ? " bad" : "");
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add("out"), 2600);
  setTimeout(() => t.remove(), 3100);
}

/* ------------------------------------------------------------ icons */
const P = {
  join: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
  host: '<rect x="2" y="3" width="20" height="14"/><path d="M8 21h8M12 17v4"/><path d="m7 11 3-3 3 3 4-4"/>',
  solo: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/>',
  vol: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  mute: '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m23 9-6 6M17 9l6 6"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>',
  wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/>',
  lock: '<rect x="3" y="11" width="18" height="11"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  play: '<path d="m6 3 14 9-14 9V3z"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>'
};
export const icon = (n, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
export const bigIcon = (n, color = "var(--teal)", size = 68) => icon(n).replace("<svg", `<svg style="width:${size}px;height:${size}px;color:${color}"`);

/* ------------------------------------------------------------ sound */
export const Sound = {
  on: localStorage.getItem("cq_mute") !== "1",
  ctx: null,
  beep(freq, dur = 0.12, type = "sine", vol = 0.15, when = 0) {
    if (!this.on) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === "suspended") this.ctx.resume();
      const t = this.ctx.currentTime + when;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* no audio */ }
  },
  tick() { this.beep(900, 0.05, "square", 0.04); },
  pop() { this.beep(660, 0.08, "sine", 0.12); this.beep(990, 0.09, "sine", 0.1, 0.06); },
  go() { this.beep(523, 0.12, "square", 0.06); this.beep(784, 0.2, "square", 0.06, 0.12); },
  correct() { [523, 659, 784, 1047].forEach((f, i) => this.beep(f, 0.2, "triangle", 0.14, i * 0.08)); },
  wrong() { this.beep(240, 0.25, "sawtooth", 0.08); this.beep(170, 0.4, "sawtooth", 0.08, 0.16); },
  reveal() { this.beep(392, 0.15, "triangle", 0.12); this.beep(587, 0.3, "triangle", 0.12, 0.13); },
  fanfare() { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.beep(f, 0.24, "triangle", 0.13, i * 0.14)); }
};
const $sound = document.getElementById("sound");
const paintSound = () => { $sound.innerHTML = icon(Sound.on ? "vol" : "mute"); $sound.setAttribute("aria-pressed", String(!Sound.on)); };
$sound.addEventListener("click", () => { Sound.on = !Sound.on; localStorage.setItem("cq_mute", Sound.on ? "0" : "1"); paintSound(); Sound.pop(); });
paintSound();
export const buzz = (p) => { try { if (navigator.userActivation?.hasBeenActive && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* */ } };

const $net = document.getElementById("net");
export function netStatus(state) {
  if (!state) { $net.hidden = true; return; }
  $net.hidden = false;
  $net.classList.toggle("off", state !== "on");
  $net.textContent = state === "on" ? "متصل" : state === "wait" ? "جاري الاتصال" : "غير متصل";
}

/* ------------------------------------------------------------ effects */
export function confetti(n = 160) {
  const c = document.createElement("canvas"); c.id = "fx"; document.body.appendChild(c);
  const x = c.getContext("2d"); c.width = innerWidth; c.height = innerHeight;
  const cols = ["#54d7d0", "#a78bff", "#ff7eb6", "#ffc94d", "#ffffff"];
  const ps = Array.from({ length: n }, () => ({
    x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, w: 6 + Math.random() * 8, h: 8 + Math.random() * 10,
    vx: -2 + Math.random() * 4, vy: 2 + Math.random() * 4, r: Math.random() * 6, vr: -0.2 + Math.random() * 0.4, col: cols[(Math.random() * cols.length) | 0]
  }));
  const t0 = performance.now();
  (function f(t) {
    x.clearRect(0, 0, c.width, c.height);
    ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.col; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); });
    if (t - t0 < 4200) requestAnimationFrame(f); else c.remove();
  })(t0);
}
export function countUp(el, from, to, ms = 900) {
  if (!el) return;
  const t0 = performance.now();
  (function f(t) { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
}

/* binary rain background (like the slides) */
(function rain() {
  const c = document.getElementById("rain"), x = c.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cols = [];
  const fs = 18;
  const size = () => { c.width = innerWidth; c.height = innerHeight; cols = Array.from({ length: Math.ceil(c.width / (fs * 1.6)) }, () => Math.random() * -c.height / fs); };
  size(); addEventListener("resize", size);
  let last = 0;
  function draw(t) {
    if (t - last > 90) {
      last = t;
      x.fillStyle = "rgba(20, 12, 45, 0.16)"; x.globalCompositeOperation = "destination-out"; x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = "source-over"; x.font = `${fs}px JetBrains Mono, monospace`;
      cols.forEach((y, i) => {
        x.fillStyle = `rgba(201, 195, 230, ${0.10 + Math.random() * 0.12})`;
        x.fillText(Math.random() > 0.5 ? "1" : "0", i * fs * 1.6, y * fs);
        cols[i] = y * fs > c.height && Math.random() > 0.975 ? 0 : y + 1;
      });
    }
    if (!still) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();

/* ------------------------------------------------------------ timer */
export const timerHTML = () => `<div class="timer" id="timer"><svg viewBox="0 0 100 100"><circle class="ring-bg" cx="50" cy="50" r="45"/><circle class="ring-fg" cx="50" cy="50" r="45" style="stroke-dasharray:282.74"/></svg><span class="timer-num"></span></div>`;
// عدّاد تنازلي على عنصر .timer أو .timebar — يستدعي onEnd عند الانتهاء
export function runTimer(el, totalMs, leftMs, onEnd) {
  const end = Date.now() + leftMs;
  const ring = el.querySelector(".ring-fg"), num = el.querySelector(".timer-num"), bar = el.querySelector("i");
  let lastS = null, done = false;
  const step = () => {
    if (done) return;
    const left = Math.max(0, end - Date.now()), frac = left / totalMs, s = Math.ceil(left / 1000);
    if (ring) ring.style.strokeDashoffset = String(282.74 * (1 - frac));
    if (bar) bar.style.width = (frac * 100).toFixed(2) + "%";
    if (s !== lastS) {
      lastS = s;
      if (num) num.textContent = s;
      if (s <= 5 && s > 0) { el.classList.add("urgent"); Sound.tick(); }
    }
    if (left <= 0) { done = true; clearInterval(iv); onEnd && onEnd(); }
  };
  const iv = setInterval(step, 100); step();
  const stop = () => { done = true; clearInterval(iv); };
  cleanup.push(stop);
  return stop;
}

/* ------------------------------------------------------------ answer tiles */
export function tilesHTML(q, opt = {}) {
  const { clickable = false, correct = null, picked = null, counts = null } = opt;
  const revealed = correct !== null && correct !== undefined;
  const tag = clickable ? "button" : "div";
  return `<div class="tiles ${revealed ? "revealed" : ""}">${q.options.map((o, i) => {
    const cls = [`tile c${i}`, revealed && i === correct ? "right" : "", i === picked ? "picked" : "", revealed && i === picked && i !== correct ? "wrong" : ""].join(" ");
    const mark = revealed && i === correct ? icon("check", "mark") : revealed && i === picked ? icon("x", "mark") : "";
    return `<${tag} class="${cls}" data-i="${i}" ${clickable ? 'type="button"' : ""}><span class="letter">${LETTERS[i]}</span><span class="txt">${fmt(o)}</span>${mark}${counts ? `<span class="cnt">${counts[i] || 0}</span>` : ""}</${tag}>`;
  }).join("")}</div>`;
}
export const explainHTML = (text) => (text ? `<div class="term">${termBar("explain")}<div class="term-body explain">${icon("terminal")}<span>${fmt(text)}</span></div></div>` : "");

export function scoreFor(ms, totalMs, streak) {
  const base = Math.round(1000 * (1 - Math.max(0, Math.min(ms, totalMs)) / totalMs / 2)); // 500..1000 حسب السرعة
  const bonus = streak >= 2 ? Math.min(streak - 1, 5) * 100 : 0;                          // مكافأة السلسلة
  return base + bonus;
}

export function downloadCSV(name, rows) {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  downloadBlob(name, new Blob([csv], { type: "text/csv;charset=utf-8" }));
}
export function downloadBlob(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const today = () => new Date().toISOString().slice(0, 10);

/* ------------------------------------------------------------ segmented choice (بديل القوائم المنسدلة) */
// أزرار اختيار متجاورة بدل <select>: name فريد، values قائمة، label يحوّل القيمة لنص
export function segHTML(name, values, selected, label = (v) => v) {
  return `<div class="seg" role="radiogroup">${values.map((v) => `<label class="seg-it"><input type="radio" name="${esc(name)}" value="${esc(v)}" ${String(v) === String(selected) ? "checked" : ""}><span>${label(v)}</span></label>`).join("")}</div>`;
}
export const segVal = (root, name) => { const r = root.querySelector(`input[name="${name}"]:checked`); return r ? r.value : null; };

/* ------------------------------------------------------------ hint */
// زر تلميح + صندوق يظهر عند الضغط (مجاني وبدون حد)
export const hintHTML = (text) => (text ? `<div class="hint-wrap"><button class="hint-btn" type="button" aria-expanded="false">💡 تلميح</button><div class="hint-box" hidden>${fmt(text)}</div></div>` : "");
export function bindHint(root) {
  const b = root.querySelector(".hint-btn"); if (!b) return;
  b.addEventListener("click", () => {
    const box = b.nextElementSibling, open = box.hidden;
    box.hidden = !open; b.setAttribute("aria-expanded", String(open));
    b.classList.toggle("on", open);
    if (open) Sound.pop();
  });
}

/* ------------------------------------------------------------ leaderboard */
// top: [{n: الاسم, s: النقاط, d: نقاط السؤال الأخير, u: المعرّف}]
// الظهور من الأخير إلى الأول، والأول يدخل أخيرًا بتاج 👑
const CROWN = `<svg class="crown" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 21h26l2-15-8 6-7-10-7 10-8-6z" fill="#ffc94d" stroke="#1a1033" stroke-width="2" stroke-linejoin="round"/><rect x="3" y="19" width="26" height="3" fill="#e0a52c" stroke="#1a1033" stroke-width="2"/><circle cx="16" cy="13" r="2.2" fill="#ff7eb6" stroke="#1a1033" stroke-width="1.4"/><circle cx="9" cy="15" r="1.5" fill="#54d7d0"/><circle cx="23" cy="15" r="1.5" fill="#54d7d0"/></svg>`;
export const boardStep = 380; // ms بين ظهور كل صف
export function boardHTML(top, meUid = "") {
  if (!top || !top.length) return "";
  const n = top.length;
  return `<div class="board fancy">${top.map((p, i) => {
    const delay = (n - 1 - i) * boardStep + (i === 0 ? 350 : 0);
    return `<div class="row ${i === 0 ? "first" : ""} ${p.u === meUid ? "me" : ""}" style="--d:${delay}ms">
      <span class="rk">${i === 0 ? CROWN : ""}<b>${i + 1}</b></span><span class="nm">${esc(p.n)}${p.u === meUid ? ` <small class="you">أنت</small>` : ""}</span>
      <span class="sc">${p.d ? `<small>+${p.d}</small>` : ""}<b data-from="${p.s - (p.d || 0)}" data-to="${p.s}" data-d="${delay}">${p.s}</b></span></div>`;
  }).join("")}</div>`;
}
// عدّاد النقاط لكل صف بعد ظهوره
export function animateBoard(root = $app) {
  root.querySelectorAll(".board.fancy .sc b[data-to]").forEach((el) => {
    const from = +el.dataset.from, to = +el.dataset.to;
    if (from === to) return;
    el.textContent = from;
    later(() => countUp(el, from, to, 900), +el.dataset.d + 250);
  });
}
