// أسانيد — views part 2: chains, narrators, search, verify.
import {
  S, getJSON, meta, bookByKey, hadithRecord, personIndex, person, ar, esc, shortName, toast, saveAttempt
} from "./app.js";
import { narrSpan, tx, notFound, showFlagForm } from "./views.js";

const W = inner => `<div class="wrap">${inner}</div>`;

/* ---------------- chains browse ---------------- */
export async function chainsPage({ q }) {
  const key = q.get("b") || "bukhari";
  const b = bookByKey(key);
  if (!b) return notFound();
  const chains = await getJSON(`books/${key}/chains.json`);
  const idx = await personIndex();
  const sorted = [...chains].sort((x, y) => y.n - x.n);
  const opts = meta().books.map(x => `<option value="${x.key}" ${x.key === key ? "selected" : ""}>${esc(x.name)}</option>`).join("");
  const rows = sorted.slice(0, 60).map(c => {
    const names = c.i.map(pid => narrSpan(idx, pid, null, 0)).join(' <span class="tx">←</span> ');
    return `<a href="#/chain/${key}/${encodeURIComponent(c.k)}">
      <div class="r1">${names}</div>
      <div class="r2">${ar(c.n)} حديث بنفس السند، وأولها حديث رقم ${ar(c.h[0])}</div></a>`;
  }).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / تصفح بالسند</div>
    <h1>تصفح بالسند</h1>
    <p class="lead">الأسانيد مجموعة بمعرّفات الرواة: السندان اللذان رجالهما نفس الأشخاص — ولو اختلفت صيغة الاسم — يُجمعان في سند واحد. الحلقة التي لم يُحسم اسمها تُحفظ كموضع فاضٍ، والسندان اللذان فيهما المواضع غير المحسومة نفسها هما اللذان يتطابقان.</p>
    <div class="filters"><select id="chain-book">${opts}</select>
      <span class="chip">${ar(chains.length)} سند في ${esc(b.name)}</span></div>
    <div class="rowlist">${rows}</div>
    <p class="small muted">معروض أكبر ٦٠ سند بعدد الأحاديث. <a href="#/chain/${key}/${encodeURIComponent(sorted[0] ? sorted[0].k : "")}">افتح الأول</a></p>
  `);
}

export async function chainPage({ parts }) {
  const [key, k] = [parts[1], decodeURIComponent(parts[2] || "")];
  const b = bookByKey(key);
  if (!b) return notFound();
  const chains = await getJSON(`books/${key}/chains.json`);
  const c = chains.find(x => x.k === k);
  if (!c) return notFound();
  const idx = await personIndex();
  const list = await getJSON(`books/${key}/list.json`);
  const nums = c.h;
  const flow = c.i.map((pid, i) => {
    const s = narrSpan(idx, pid, null, 0);
    return i === 0 ? s : `<span class="tx">عن</span> ${s}`;
  }).join(" ");
  const men = c.i.filter(Boolean).map(pid => {
    const p = idx[pid] || ["؟"];
    return `<a class="row" href="#/narrator/${pid}" style="display:block;padding:8px 0;border-bottom:1px solid #22252f">
      <span class="narr n${p[5] || 0}">${esc(shortName(p[0]))}</span>
      <span class="small muted">${p[1] ? "ت " + ar(p[1]) + "هـ" : ""} ${p[2] ? "، الطبقة " + ar(p[2]) : ""}</span></a>`;
  }).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/chains?b=${key}">الأسانيد</a> / ${esc(b.name)}</div>
    <h1>سند ${esc(b.name)}</h1>
    <p class="muted">${ar(c.n)} حديث بنفس السند</p>
    <div class="card" style="margin:16px 0">
      <div class="chain-flow" style="font-size:19px;line-height:2.3">${flow}</div>
      <div class="rawtext" style="margin-top:14px">${esc(c.r || "")}</div>
    </div>
    <div class="grid two">
      <div class="card"><h3>رجال السند</h3>${men}</div>
      <div class="card"><h3>أحاديث هذا السند</h3>
        <div class="rowlist" style="box-shadow:none;border:0">
        ${nums.map(n => {
          const it = list.find(x => x.n === n) || {};
          return `<a href="#/hadith/${key}/${n}" style="padding:9px 0"><span class="numtag">${ar(n)}</span>${esc((it.t || "").slice(0, 90))}…</a>`;
        }).join("")}
        </div>
        ${c.n > nums.length ? `<p class="small muted">معروض ${ar(nums.length)} من ${ar(c.n)}.</p>` : ""}
      </div>
    </div>
    <p class="small muted" style="margin-top:14px">التجميع بمعرّفات الرواة المسجَّلة في البيانات، لا بنص الاسم. والموضع غير المحسوم يبقى موضعًا فاضيًا في المفتاح.</p>`);
}

/* ---------------- narrators ---------------- */
export async function narratorsPage({ q }) {
  const idx = await personIndex();
  const ids = Object.keys(idx);
  const total = ids.length;
  const byClass = {};
  ids.forEach(id => { const c = idx[id][5] || 0; byClass[c] = (byClass[c] || 0) + 1; });
  const top = ids.sort((a, b) => idx[b][3] - idx[a][3]).slice(0, 40);
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الرواة</div>
    <h1>الرواة</h1>
    <p class="lead">${ar(total)} راويًا ظهروا في أسانيد الكتب الستة، بتراجمهم من تقريب التهذيب لابن حجر. الحالة اللونية تتبع قول الناقد المسجَّل، لا حكمًا من الموقع.</p>
    <div class="searchbar"><input id="nar-q" type="search" placeholder="ابحث باسم راوٍ أو كنية… مثال: الزهري، أبو حفص"></div>
    <div class="stat-row" style="grid-template-columns:repeat(4,1fr)">
      <div class="stat"><b>${ar(byClass[1] || 0)}</b><span>ثقة</span></div>
      <div class="stat"><b>${ar((byClass[2] || 0) + (byClass[3] || 0))}</b><span>صدوق ومقبول</span></div>
      <div class="stat"><b>${ar((byClass[4] || 0) + (byClass[5] || 0))}</b><span>ضعيف ومتروك</span></div>
      <div class="stat"><b>${ar(byClass[0] || 0)}</b><span>بلا ترجمة</span></div>
    </div>
    <div class="filter-panel adv-only">
      <h3>الحالة — اضغط لتصفية القائمة</h3>
      <div class="fchips" id="cls-chips">
        <button class="fchip on" data-cls="">كل الرواة<b>${ar(total)}</b></button>
        ${[[1, "ثقة"], [2, "صدوق"], [3, "مقبول"], [4, "ضعيف"], [5, "متروك أو متهم"], [6, "مختلف فيه"], [0, "بلا ترجمة"]]
          .map(([c, nm]) => `<button class="fchip" data-cls="${c}">${nm}<b>${ar(byClass[c] || 0)}</b></button>`).join("")}
      </div>
    </div>
    <div id="nar-results"></div>
    <div class="section-head"><h2>الأكثر رواية</h2></div>
    <div class="rowlist" id="nar-top">${top.map(id => {
      const p = idx[id];
      return `<a href="#/narrator/${id}"><div class="r1"><span class="narr n${p[5] || 0}">${esc(shortName(p[0]))}</span></div>
        <div class="r2">${p[1] ? "ت " + ar(p[1]) + "هـ" : ""}، وله ${ar(p[3])} صلة في الشبكة</div></a>`;
    }).join("")}</div>`);
}

export async function narratorPage({ parts, app }) {
  const pid = +parts[1];
  const idx = await personIndex();
  const p = await person(pid);
  if (!p) return notFound();
  const cls = p.c || 0;
  const TASH = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  const topAlias = (p.a || []).find(x => x[1] === "chain");
  const disp = (topAlias ? topAlias[0] : p.n || "").replace(TASH, "").replace(/\s+/g, " ").trim();
  const verdicts = (p.v || []).map(([critic, work, phrase, rank]) =>
    `<div class="grade-row"><span class="grade-val">${esc(phrase)}</span>
     <span class="small muted">— ${esc(critic)}، ${esc(work)}${rank ? " · المرتبة " + ar(rank) : ""}</span></div>`).join("");
  const aliases = (p.a || []).map(([nm, kind, cnt]) => {
    const K = { full: "الاسم الكامل", kunya: "كنية", nisba: "نسبة", laqab: "لقب", variant: "صيغة أخرى", chain: "كما ورد في الأسانيد" };
    return `<tr><td>${esc(nm)}</td><td class="small muted">${K[kind] || kind}</td><td class="small muted">${cnt ? ar(cnt) + " مرة" : ""}</td></tr>`;
  }).join("");
  const net = await getJSON("network.json");
  const teachers = [], students = [];
  net.forEach(([a, b, w]) => { if (a === pid) teachers.push([b, w]); if (b === pid) students.push([a, w]); });
  teachers.sort((x, y) => y[1] - x[1]); students.sort((x, y) => y[1] - x[1]);
  const li = arr => arr.length === 0 ? `<p class="small muted" style="margin:0">لا توجد صلات مسجَّلة لهذا الراوي في البيانات.</p>` : arr.slice(0, 25).map(([id, w]) => {
    const q = idx[id] || ["؟", null, null, 0, null, 0, "؟"];
    return `<a href="#/narrator/${id}" style="display:block;padding:7px 0;border-bottom:1px solid #22252f">
      <span class="narr n${q[5] || 0}">${esc(q[6] || shortName(q[0]))}</span>
      <span class="small muted"> ${q[1] ? "ت " + ar(q[1]) : ""}، و${ar(w)} طريق</span></a>`;
  }).join("");
  const had = (p.h || []).map(([bi, ix]) => {
    const bk = meta().books[bi];
    return `<a href="#/hadith/${bk.key}/${ix + 1}" style="display:block;padding:7px 0;border-bottom:1px solid #22252f">
      <span class="numtag">${ar(bk.name.slice(0, 14))}</span> حديث ${ar(ix + 1)}</a>`;
  }).join("");
  setTimeout(() => {
    const fb = app.querySelector("#nflag");
    if (fb) fb.addEventListener("click", () => {
      const slot = app.querySelector("#flag-slot");
      slot.innerHTML = `<div class="flagbox"><h3>وقفة على ترجمة الراوي</h3>
        <textarea id="fn-note" placeholder="مثال: الكنية في السند غير مطابقة لترجمته"></textarea>
        <button class="btn primary" id="fn-save" style="margin-top:8px">حفظ</button></div>`;
      slot.querySelector("#fn-save").addEventListener("click", () => {
        const note = slot.querySelector("#fn-note").value.trim();
        if (!note) return toast("اكتب الملاحظة");
        import("./app.js").then(({ addFlag }) => {
          addFlag({ page: `#/narrator/${pid}`, target: `narrator:${pid}`, kind: "name", note, where: "narrator page" });
          toast("اتسجلت الوقفة"); slot.innerHTML = `<div class="note">اتسجلت. <a href="#/review">المراجعة</a></div>`;
        });
      });
    });
  });
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/narrators">الرواة</a> / ${esc(shortName(p.n))}</div>
    <div class="hadith-head">
      <div><h1 style="color:var(--n${cls})">${esc(disp)}</h1>
        ${disp !== p.n ? `<p class="small muted" style="max-width:70ch">نص الترجمة: ${esc(p.n)}</p>` : ""}
        <p class="muted">${p.k ? "كنيته: " + esc(p.k) + "، " : ""}${p.s ? "نسبته: " + esc(p.s) + "، " : ""}${p.l ? "لقبه: " + esc(p.l) + "، " : ""}${p.d ? "ت " + ar(p.d) + "هـ" : ""}${p.t ? "، الطبقة " + ar(p.t) : ""}</p></div>
      <button class="btn ghost" id="nflag">علّم وقفة</button>
    </div>
    <div class="grid two" style="margin-top:18px">
      <div class="card"><h3>قول النقاد</h3>${verdicts || `<p class="small muted">لا توجد ترجمة مسجَّلة لهذا الراوي في المصدر — ولذلك يُعرض «غير محسوم».</p>`}
        ${p.dn ? `<p class="small muted" style="margin-top:10px">${esc(p.dn)}</p>` : ""}</div>
      <div class="card"><h3>صيغ اسمه</h3>
        <table class="data"><tbody>${aliases || `<tr><td class="muted">لا توجد صيغ مسجَّلة</td></tr>`}</tbody></table>
        <p class="small muted" style="margin-top:10px">هذه الصيغ هي التي طُوبقت بها الأسانيد؛ والمطابقة تبدأ بالأطول أولًا.</p></div>
    </div>
    <div class="grid two" style="margin-top:14px">
      <div class="card"><h3>شيخه (يروي عنهم)</h3>${li(teachers)}</div>
      <div class="card"><h3>تلاميذه (يروون عنه)</h3>${li(students)}</div>
    </div>
    <div class="card" style="margin-top:14px"><h3>أحاديث ظهر فيها</h3>${had || `<p class="small muted">—</p>`}
      <p class="small muted" style="margin-top:8px">${ar(p.hn || 0)} موضع في الأسانيد. المعروض عينة من أولها.</p></div>
    <div id="flag-slot"></div>`);
}

/* ---------------- search ---------------- */
let IDX = null;
export async function loadIndex() {
  if (IDX) return IDX;
  IDX = await getJSON("search/index.json");
  return IDX;
}
const AR = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
function norm(s) {
  return s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[^\u0621-\u064A\u0660-\u0669 ]+/g, " ").replace(/\s+/g, " ").trim();
}
const STOP = new Set("في من على عن ان أن إن الى إلى مع هذا هذه ذلك التي الذي الذين ما لا لم لن هو هي هم قال قالت كان كانوا قد ثم أو و او بين كل بعض حتى إذا اذا كما وهو وهي به له لها بهم منه منها عليه عليها الي فيها فيه".split(" "));
function decodePost(b64) {
  const bin = atob(b64); const out = []; let v = 0, shift = 0;
  for (let i = 0; i < bin.length; i++) {
    const b = bin.charCodeAt(i); v |= (b & 0x7f) << shift;
    if (b & 0x80) shift += 7; else { out.push(v); v = 0; shift = 0; }
  }
  let prev = 0; return out.map(d => (prev += d));
}
export async function searchDocs(query, limit = 30) {
  const ix = await loadIndex();
  const toks = norm(query).split(" ").filter(t => t.length > 1 && !STOP.has(t));
  if (!toks.length) return [];
  const score = new Map();
  for (const t of toks) {
    const post = ix.p[t]; if (!post) continue;
    const ids = decodePost(post); const idf = Math.log(1 + ix.n / ids.length);
    for (const d of ids) score.set(d, (score.get(d) || 0) + idf);
  }
  return [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit)
    .map(([d, s]) => ({ d, s, ...docLoc(ix, d) }));
}
export function docLoc(ix, d) {
  let b = ix.books[0];
  for (const x of ix.books) if (d >= x.offset) b = x;
  return { book: b.key, idx: d - b.offset };
}

export async function searchPage({ q }) {
  const query = q.get("q") || "";
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / بحث</div>
    <h1>بحث شامل</h1>
    <p class="lead">بحث واحد في نصوص الكتب الستة، وكذلك في آيات المصحف والأذكار وأسماء الله الحسنى. وتظهر النتائج كلها أدناه.</p>
    <div class="searchbar"><input id="s-q" type="search" value="${esc(query)}" placeholder="اكتب كلمة أو جملة…"><button class="btn primary" id="s-go">ابحث</button></div>
    <div class="filters">
      <select id="s-book"><option value="">كل الكتب</option>${meta().books.map(b => `<option value="${b.key}">${esc(b.name)}</option>`).join("")}</select>
      <span class="small muted" style="align-self:center">البحث في نص الحديث، لا في السند.</span>
    </div>
    <div id="s-res"></div>
    <div id="s-more"></div>`);
}

/* ---------------- verify ---------------- */
export async function verifyPage() {
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / تحقق من حديث</div>
    <h1>تحقق من حديث</h1>
    <p class="lead">ألصق نص حديث تعرفه — أو جزءًا منه — والموقع يبحث عنه في الكتب الستة ويعرض أقرب النصوص ورقمها وسندها. والنتيجة ترتيب تشابه، لا حكم على صحة الحديث.</p>
    <textarea id="v-text" placeholder="مثال: إنما الأعمال بالنيات وإنما لكل امرئ ما نوى" style="min-height:120px;font-size:18px"></textarea>
    <div style="display:flex;gap:10px;margin-top:12px"><button class="btn primary" id="v-go">دوّر</button>
      <span class="small muted" style="align-self:center">التشابه بيتجاهل التشكيل واختلاف رسم الحروف.</span></div>
    <div id="v-res" style="margin-top:18px"></div>`);
}
