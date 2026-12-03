// طبقة الاتصال بـ Firebase (المصادقة + قاعدة البيانات)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth, signInAnonymously, signInWithEmailAndPassword, signOut, connectAuthEmulator
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getDatabase, ref, get, set, update, remove, onValue, serverTimestamp, onDisconnect, connectDatabaseEmulator
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { firebaseConfig } from "../firebase-config.js?v=11";

// وضع الاختبار المحلي: افتح الصفحة على localhost مع ?emu
const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);
if (isLocal && new URLSearchParams(location.search).has("emu")) sessionStorage.setItem("cq_emu", "1");
export const EMU = isLocal && sessionStorage.getItem("cq_emu") === "1";
export const configured = EMU || !!(firebaseConfig && firebaseConfig.apiKey && !/^PASTE/.test(firebaseConfig.apiKey));

let auth = null, db = null;
if (configured) {
  const cfg = EMU
    ? { apiKey: "demo-key", authDomain: "demo-cyberquiz.firebaseapp.com", projectId: "demo-cyberquiz", databaseURL: "https://demo-cyberquiz-default-rtdb.firebaseio.com" }
    : firebaseConfig;
  const app = initializeApp(cfg);
  auth = getAuth(app);
  db = getDatabase(app);
  if (EMU) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    connectDatabaseEmulator(db, "127.0.0.1", 9000);
  }
}
export { auth, db, get, set, update, remove, onValue, serverTimestamp, onDisconnect, signOut };
export const R = (path) => ref(db, path);
export const ROOT = () => ref(db);

let offset = 0;
if (db) onValue(ref(db, ".info/serverTimeOffset"), (s) => { offset = s.val() || 0; });
export const serverNow = () => Date.now() + offset;

// مستمع يُلغى تلقائيًا: يعيد دالة الإلغاء
export const listen = (path, fn) => onValue(R(path), (s) => fn(s.val(), s), (err) => console.warn("listen", path, err.code || err));

export async function ready() { if (auth) await auth.authStateReady(); }
export const me = () => auth && auth.currentUser;

export async function ensureUser() {
  await ready();
  if (auth.currentUser) return auth.currentUser;
  const c = await signInAnonymously(auth);
  return c.user;
}
export async function adminLogin(email, pass) {
  const c = await signInWithEmailAndPassword(auth, email, pass);
  return c.user;
}
export async function isAdmin(uid) {
  try { return (await get(R(`admins/${uid}`))).val() === true; } catch (e) { return false; }
}
export const logout = () => signOut(auth);

export const authError = (e) => {
  const c = (e && e.code) || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found") || c.includes("invalid-email")) return "البريد أو كلمة المرور غير صحيحة.";
  if (c.includes("too-many-requests")) return "محاولات كثيرة. انتظر قليلًا ثم حاول.";
  if (c.includes("network")) return "لا يوجد اتصال بالإنترنت.";
  if (c.includes("operation-not-allowed") || c.includes("admin-restricted")) return "طريقة الدخول غير مفعّلة في Firebase (Authentication ← Sign-in method).";
  if (c.includes("unauthorized-domain")) return "هذا النطاق غير مصرّح به في Firebase (Authentication ← Settings ← Authorized domains).";
  if (c.includes("PERMISSION_DENIED") || c.includes("permission")) return "لا تملك صلاحية لهذه العملية.";
  return "حدث خطأ: " + (c || (e && e.message) || e);
};
