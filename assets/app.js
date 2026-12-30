// أسانيد — core: config, state, data access, router, shell.
import * as V from "./views.js";
import * as Q from "./quran.js";
import * as WP from "./worship.js";
import * as SR from "./seerah.js";
import * as HZ from "./hijri.js";
import * as WK from "./weak.js";
import * as FQ from "./fiqh.js";
import * as KN from "./kunyas.js";

export const VERSION = "v1.3";        // يظهر في الفوتر عشان تعرف الصفحة شغالة على أنهي نسخة
export const BUILD = "2026-12-30";

export const CONFIG = {
  PUBLIC: true,                  // open site: no gate, indexed
  PASS_SHA: "03d864d7a4e2ce26c75e61bca6f41e66319162b26ac62925a61a0d4d0b01968e",
  PASS_HINT: "كلمة الدخول عند صاحب الموقع"
};

export const S = {
  meta: null, personsIndex: null, mode: "ready", level: "simple", flags: [], attempts: {},
  dataDir: "data/", cache: new Map()
};

const $ = (sel, root = document) => root.querySelector(sel);
export const el = (tag, attrs = {}, html) => {
  const n = document.createElement(tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (html != null) n.innerHTML = html;
  return n;
};

/* ---------------- data ---------------- */
export async function getJSON(path) {
  if (S.cache.has(path)) return S.cache.get(path);
  const p = fetch(S.dataDir + path).then(r => { if (!r.ok) throw new Error(path + " " + r.status); return r.json(); });
  S.cache.set(path, p);
  return p;
}
export const meta = () => S.meta;
export const bookByKey = k => S.meta.books.find(b => b.key === k);

export async function hadithRecord(bookKey, num) {
  const b = bookByKey(bookKey); if (!b) return null;
  const list = await getJSON(`books/${bookKey}/list.json`);
  const ix = list.findIndex(x => x.n === num);
  if (ix < 0) return null;
  const ci = Math.floor(ix / b.chunk);
  const [chunk, chains, fixes] = await Promise.all([
    getJSON(`books/${bookKey}/c${String(ci).padStart(3, "0")}.json`),
    getJSON(`books/${bookKey}/s${String(ci).padStart(3, "0")}.json`),
    getJSON("fixes.json").catch(() => null)
  ]);
  const raw = chunk[ix % b.chunk];
  const fixed = fixes && fixes[bookKey] && raw ? fixes[bookKey][String(raw.n)] : null;
  return { book: b, item: fixed ? { ...raw, t: fixed } : raw, chains: chains[ix % b.chunk] || [], ix, list };
}

export async function personIndex() {
  if (!S.personsIndex) S.personsIndex = await getJSON("persons/index.json");
  return S.personsIndex;
}
export async function person(pid) {
  const shard = Math.floor(pid / 500);
  const d = await getJSON(`persons/s${String(shard).padStart(2, "0")}.json`);
  return d[pid] || null;
}
export const pName = (idx, pid) => (pid && idx[pid]) ? idx[pid][0] : null;
export const pClass = (idx, pid) => (pid && idx[pid]) ? idx[pid][5] : 0;

/* ---------------- formatting ---------------- */
const AR_DIGITS = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
export const ar = n => String(n).replace(/\d/g, d => AR_DIGITS[+d]);
export const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const shortName = n => {
  if (!n) return "";
  let s = n.split(" بن ")[0];
  if (s.length > 42) s = s.slice(0, 40) + "…";
  return s;
};

/* ---------------- modes ---------------- */
export function setMode(m) {
  S.mode = m; localStorage.setItem("asanid.mode", m);
  document.body.dataset.mode = m;
  const b = $("#mode-btn");
  b.dataset.mode = m;
  b.querySelector(".mode-label").textContent = m === "ready" ? "الوضع الجاهز" : "وضع البحث";
}
export function toggleMode() {
  setMode(S.mode === "ready" ? "research" : "ready");
  toast(S.mode === "ready" ? "الوضع الجاهز: الخلاصة والأحكام ظاهرة" : "وضع البحث: الخلاصة مقفولة لحد ما تحاول");
  route();
}

/* ---------------- simple / advanced ---------------- */
export function setLevel(l) {
  S.level = l; localStorage.setItem("asanid.level", l);
  document.body.dataset.level = l;
  const b = $("#level-btn");
  if (b) { b.dataset.level = l; b.querySelector(".level-label").textContent = l === "simple" ? "بسيط" : "متقدم"; }
}
export function toggleLevel() {
  setLevel(S.level === "simple" ? "advanced" : "simple");
  toast(S.level === "simple" ? "الوضع البسيط: الأساسي بس" : "الوضع المتقدم: الفلاتر والإحصاءات");
  route();
}

/* ---------------- flags (review) ---------------- */
export function loadFlags() { try { S.flags = JSON.parse(localStorage.getItem("asanid.flags") || "[]"); } catch { S.flags = []; } }
export function saveFlags() { localStorage.setItem("asanid.flags", JSON.stringify(S.flags)); }
export function addFlag(f) {
  S.flags.push({ ...f, at: new Date().toISOString(), id: "f" + Date.now() + Math.random().toString(36).slice(2, 6) });
  saveFlags();
}
export function openFlags() { return S.flags.filter(f => f.status !== "closed"); }

/* ---------------- attempts (research mode) ---------------- */
export function loadAttempts() { try { S.attempts = JSON.parse(localStorage.getItem("asanid.attempts") || "{}"); } catch { S.attempts = {}; } }
export function saveAttempt(k, v) { S.attempts[k] = v; localStorage.setItem("asanid.attempts", JSON.stringify(S.attempts)); }

/* ---------------- toast ---------------- */
let toastT;
export function toast(msg) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = el("div", { class: "toast" }, esc(msg));
  document.body.appendChild(t);
  clearTimeout(toastT);
  toastT = setTimeout(() => t.remove(), 3200);
}

/* ---------------- legend ---------------- */
export const CLASSES = [
  [1, "ثقة", "قال الناقد فيه: ثقة أو ثبت أو حافظ."],
  [2, "صدوق", "قال فيه: صدوق أو لا بأس به."],
  [3, "مقبول", "قال فيه: مقبول — يُقبل عند المتابعة."],
  [4, "ضعيف", "قال فيه: ضعيف أو لين أو مجهول الحال."],
  [5, "متروك أو متهم", "قال فيه: متروك أو متهم أو كذاب."],
  [6, "مختلف فيه", "نصّت ترجمته على اختلاف وقع فيه."],
  [0, "غير محسوم أو بلا ترجمة", "مالوش ترجمة في المصدر، أو اسمه في السند ما اتحسمش لراوي واحد."]
];
export function renderLegend() {
  $("#legend-list").innerHTML = CLASSES.map(([c, name, why]) =>
    `<li><span class="swatch" style="background:var(--n${c})"></span><div><b>${name}</b><div class="small muted">${why}</div></div></li>`
  ).join("");
}
export function openLegend() { $("#legend").hidden = false; $("#scrim").hidden = false; }
export function closeLegend() { $("#legend").hidden = true; $("#scrim").hidden = true; }

/* ---------------- gate ---------------- */
async function sha256(t) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function gateCheck() {
  if (CONFIG.PUBLIC) { $("#gate").hidden = true; return true; }
  if (localStorage.getItem("asanid.gate") === CONFIG.PASS_SHA) { $("#gate").hidden = true; return true; }
  $("#gate").hidden = false;
  return false;
}
async function gateSubmit() {
  const v = $("#gate-input").value.trim();
  const h = await sha256(v);
  if (h === CONFIG.PASS_SHA) {
    localStorage.setItem("asanid.gate", h);
    $("#gate").hidden = true;
    route();
  } else {
    $("#gate-err").hidden = false;
  }
}

/* ---------------- router ---------------- */
export function parseHash() {
  const h = location.hash.replace(/^#/, "") || "/";
  const [path, qs] = h.split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  return { parts, q: new URLSearchParams(qs || "") };
}

const ROUTES = [
  [["books"], V.booksPage], [["book", ":b"], V.bookPage],
  [["hadith", ":b", ":n"], V.hadithPage], [["chains"], V.chainsPage],
  [["chain", ":b", ":k"], V.chainPage],
  [["narrators"], V.narratorsPage], [["narrator", ":p"], V.narratorPage],
  [["network"], V.networkPage], [["search"], V.searchPage], [["verify"], V.verifyPage],
  [["prayer"], V.prayerPage], [["learn"], V.learnPage], [["quiz"], V.quizPage], [["sources"], V.sourcesPage],
  [["quran"], Q.quranPage], [["surah", ":n"], Q.surahPage],
  [["wudu"], WP.wuduPage], [["salah"], WP.salahPage], [["tasbih"], WP.tasbihPage], [["arkan"], WP.arkanPage], [["adhkar"], WP.adhkarPage], [["adhkar-am-pm"], WP.adhkarDailyPage], [["asma"], WP.asmaPage],
  [["seerah"], SR.seerahPage], [["hijri"], HZ.hijriPage], [["weak"], WK.weakPage], [["fiqh"], FQ.fiqhPage], [["kunyas"], KN.kunyasPage], [["ontology"], V.ontologyPage], [["roadmap"], V.roadmapPage], [["review"], V.reviewPage]
];

export async function route() {
  const app = $("#app");
  const { parts, q } = parseHash();
  document.body.classList.toggle("page-dark", (parts[0] || "") === "network");
  window.scrollTo(0, 0);
  document.querySelectorAll(".nav a").forEach(a => a.classList.remove("on"));
  const sec = parts[0] || "";
  const navA = document.querySelector(`.nav a[href="#/${sec}"]`);
  if (navA) navA.classList.add("on");
  const main = parts[0] || "";
  const m = ROUTES.find(([pat]) => pat[0] === main || (pat[0] === "books" && main === ""));
  try {
    if (!m) { app.innerHTML = V.notFound(); return; }
    const html = await m[1]({ parts, q, app });
    if (typeof html === "string") app.innerHTML = html;
    V.afterRender && V.afterRender({ parts, q, app });
    if (main === "hijri") HZ.wireHijri(app);
    if (main === "quran" || main === "surah") {
      Q.wireQuranSearch(app);
      if (!parts[1]) { const box = document.querySelector("#qs-input"); if (box) box.focus({ preventScroll: true }); }
    }
  } catch (e) {
    console.error(e);
    app.innerHTML = `<div class="wrap"><h1>حصل خطأ</h1><p class="muted">${esc(e.message)}</p><p><a href="#/">الرجوع للرئيسية</a></p></div>`;
  }
}

/* ---------------- install (PWA) ---------------- */
function wireInstall() {
  const btn = $("#install-btn");
  if (!btn) return;
  let deferred = null;
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); deferred = e; btn.hidden = false;
  });
  btn.addEventListener("click", async () => {
    if (!deferred) { toast("التثبيت متاح من قائمة المتصفح: «إضافة إلى الشاشة الرئيسية»."); return; }
    deferred.prompt();
    try { await deferred.userChoice; } catch (_) {}
    deferred = null; btn.hidden = true;
  });
  window.addEventListener("appinstalled", () => { btn.hidden = true; deferred = null; });
}

/* ---------------- menu drawer ---------------- */
function wireMenu() {
  const btn = $("#menu-btn"), panel = $("#menu-panel"), scrim = $("#menu-scrim");
  if (!btn || !panel) return;
  const open = () => { panel.hidden = false; scrim.hidden = false; btn.setAttribute("aria-expanded", "true"); document.body.classList.add("menu-open"); };
  const close = () => { panel.hidden = true; scrim.hidden = true; btn.setAttribute("aria-expanded", "false"); document.body.classList.remove("menu-open"); };
  btn.addEventListener("click", e => { e.stopPropagation(); panel.hidden ? open() : close(); });
  scrim.addEventListener("click", close);
  const mc = $("#menu-close"); if (mc) mc.addEventListener("click", close);
  panel.addEventListener("click", e => { if (e.target.closest("a")) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  document.addEventListener("click", e => {
    if (panel.hidden) return;
    if (!panel.contains(e.target) && !btn.contains(e.target)) close();
  });
}

/* ---------------- boot ---------------- */
async function boot() {
  S.meta = await getJSON("meta.json");
  loadFlags(); loadAttempts();
  setMode(localStorage.getItem("asanid.mode") || "ready");
  setLevel(localStorage.getItem("asanid.level") || "simple");
  renderLegend();
  wireMenu();
  wireInstall();
  $("#mode-btn").addEventListener("click", toggleMode);
  $("#level-btn").addEventListener("click", toggleLevel);
  $("#legend-btn").addEventListener("click", openLegend);
  $("#legend-close").addEventListener("click", closeLegend);
  $("#scrim").addEventListener("click", closeLegend);
  $("#gate-btn").addEventListener("click", gateSubmit);
  $("#gate-input").addEventListener("keydown", e => { if (e.key === "Enter") gateSubmit(); });
  const rb = $("#ribbon"); if (rb) rb.hidden = CONFIG.PUBLIC;
  const ver = $("#ver"); if (ver) ver.textContent = `${VERSION} · ${BUILD}`;
  const ok = await gateCheck();
  window.addEventListener("hashchange", route);
  if (ok) route();
}
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(reg => {
      reg.update().catch(() => {});
      // a new deploy must land without the reader clearing anything: ask often,
      // and reload once when the new worker takes over
      setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update().catch(() => {}); });
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloaded) return; reloaded = true; location.reload();
      });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reg.update().catch(() => {});
      });
    }).catch(() => {});
    let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloaded) return;
      reloaded = true;
      location.reload();
    });
  });
}
boot();
