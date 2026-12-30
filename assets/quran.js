// أسانيد — المصحف: فهرس السور، قراءة السورة، تفسير الميسر لكل آية.
import { getJSON, ar, esc } from "./app.js";

const W = inner => `<div class="wrap">${inner}</div>`;
let QURAN = null, TAFSIR = null;

async function loadQuran() {
  if (!QURAN) QURAN = await getJSON("quran/quran.json");
  return QURAN;
}
async function loadTafsir() {
  if (!TAFSIR) TAFSIR = await getJSON("quran/tafsir_muyassar.json");
  return TAFSIR;
}

// search compares letters only: no harakat, no alef variants, no tatweel
const norm = s => (s || "")
  .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, "")
  .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
  .replace(/\s+/g, " ").trim();

export async function quranPage() {
  const q = await loadQuran();
  const last = JSON.parse(localStorage.getItem("asanid.quran.pos") || "null");
  const total = q.reduce((a, s) => a + s.count, 0);
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / المصحف</div>
    <h1>المصحف كاملًا</h1>
    <p class="lead">${ar(q.length)} سورة و${ar(total)} آية بالرسم العثماني، مع تفسير الميسر لكل آية. النص من مصدر منشور كما هو، من غير أي تعديل.</p>
    ${last ? `<p><a class="btn" href="#/surah/${last.n}">تابع من حيث وقفت — ${esc(q[last.n - 1].name)} ${ar(last.a)}</a></p>` : ""}
    <div class="filters" style="margin-top:10px">
      <input id="qs-input" type="search" placeholder="ابحث في نص المصحف — كلمة أو جزء آية" style="flex:1;min-width:220px">
    </div>
    <div id="qs-results" class="qres"></div>
    <div class="qgrid" id="qgrid">
      ${q.map(s => `<a class="qcard" href="#/surah/${s.n}">
        <span class="qn">${ar(s.n)}</span>
        <span class="qname">${esc(s.name)}</span>
        <span class="qmeta">${s.type} · ${ar(s.count)} آية</span>
      </a>`).join("")}
    </div>`);
}

export async function surahPage({ parts, app }) {
  const n = Math.max(1, Math.min(114, +parts[1] || 1));
  const q = await loadQuran();
  const s = q[n - 1];
  setTimeout(() => wireSurah(app, q, n), 0);
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/quran">المصحف</a> / ${esc(s.name)}</div>
    <div class="surah-head">
      <h1>${esc(s.name)}</h1>
      <p class="muted">${s.type} · ${ar(s.count)} آية · السورة ${ar(s.n)} من ${ar(114)}</p>
    </div>
    <div class="surah-nav">
      ${n > 1 ? `<a class="btn ghost" href="#/surah/${n - 1}">← ${esc(q[n - 2].name)}</a>` : "<span></span>"}
      <a class="btn ghost" href="#/quran">فهرس السور</a>
      ${n < 114 ? `<a class="btn ghost" href="#/surah/${n + 1}">${esc(q[n].name)} →</a>` : "<span></span>"}
    </div>
    <div class="qtext" id="qtext">
      ${s.ayahs.map((a, i) => `<span class="ayah" data-a="${i + 1}"><span class="ayah-t">${a}</span> <span class="ayah-n">﴿${ar(i + 1)}﴾</span><button class="taf-btn" data-a="${i + 1}" title="تفسير">تفسير</button></span>`).join(" ")}
    </div>
    <div class="tafbox" id="tafbox" hidden>
      <div class="taf-head"><strong id="taf-title"></strong><button class="taf-x" aria-label="إغلاق">×</button></div>
      <p id="taf-body"></p>
    </div>
    <p class="small muted" style="margin-top:14px">التفسير: تفسير الميسر (مجمع الملك فهد لطباعة المصحف الشريف) كما هو منشور في مصدر مفتوح، بدون تعديل. النص العثماني من مصحف المدينة كما هو منشور.</p>`);
}

async function wireSurah(app, q, n) {
  const s = q[n - 1];
  const box = app.querySelector("#tafbox");
  const title = app.querySelector("#taf-title");
  const body = app.querySelector("#taf-body");
  const close = () => { box.hidden = true; };
  app.querySelectorAll(".taf-btn").forEach(b => {
    b.onclick = async () => {
      const a = +b.dataset.a;
      b.disabled = true;
      try {
        const t = await loadTafsir();
        title.textContent = `${s.name} — الآية ${ar(a)}`;
        body.textContent = (t[n - 1] && t[n - 1][a - 1]) || "التفسير غير متاح لهذه الآية في المصدر.";
        box.hidden = false;
        box.scrollIntoView({ block: "nearest", behavior: "smooth" });
      } finally { b.disabled = false; }
    };
  });
  if (box.querySelector(".taf-x")) box.querySelector(".taf-x").onclick = close;
  // remember where the reader stopped
  const save = () => {
    const el = [...app.querySelectorAll(".ayah")].find(e => {
      const r = e.getBoundingClientRect();
      return r.top <= 140 && r.bottom > 100;
    });
    if (el) localStorage.setItem("asanid.quran.pos", JSON.stringify({ n, a: +el.dataset.a }));
  };
  let t = null;
  window.addEventListener("scroll", () => { if (t) return; t = setTimeout(() => { t = null; save(); }, 400); }, { passive: true });
  localStorage.setItem("asanid.quran.pos", JSON.stringify({ n, a: 1 }));
}

// search across the whole text
export function wireQuranSearch(app) {
  const input = app.querySelector("#qs-input");
  const out = app.querySelector("#qs-results");
  const grid = app.querySelector("#qgrid");
  if (!input || !out) return;
  let q = null;
  loadQuran().then(x => { q = x; });
  input.oninput = () => {
    const term = norm(input.value);
    if (!q) return;
    if (term.length < 2) { out.innerHTML = ""; if (grid) grid.hidden = false; return; }
    const hits = [];
    for (const s of q) {
      for (let i = 0; i < s.ayahs.length; i++) {
        if (norm(s.ayahs[i]).includes(term)) {
          hits.push({ n: s.n, name: s.name, a: i + 1, text: s.ayahs[i] });
          if (hits.length >= 60) break;
        }
      }
      if (hits.length >= 60) break;
    }
    if (grid) grid.hidden = hits.length > 0;
    out.innerHTML = hits.length
      ? `<p class="small muted">${ar(hits.length)} نتيجة</p>` + hits.map(h =>
          `<a class="qhit" href="#/surah/${h.n}"><span class="qhit-loc">${esc(h.name)} · ${ar(h.a)}</span><span class="qhit-t">${h.text}</span></a>`).join("")
      : `<p class="muted">مفيش آية فيها «${esc(input.value)}».</p>`;
  };
}
