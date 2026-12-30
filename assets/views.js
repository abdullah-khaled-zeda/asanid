// أسانيد — views part 1: home, books, hadith, chains.
import {
  S, CONFIG, getJSON, meta, bookByKey, hadithRecord, personIndex, person, ar, esc, shortName,
  toast, addFlag, saveAttempt, S as _S
} from "./app.js";

export { chainsPage, chainPage, narratorsPage, narratorPage, searchPage, verifyPage, searchDocs, docLoc, loadIndex } from "./views2.js";
export { prayerPage, networkPage, learnPage, quizPage, sourcesPage, ontologyPage, roadmapPage, reviewPage, afterRender } from "./views3.js";

const W = (inner) => `<div class="wrap">${inner}</div>`;
const IC = {
  quran: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 5.5V20.5"/><path d="M8.5 8h7M8.5 11.5h7"/></svg>',
  water: '<svg viewBox="0 0 24 24"><path d="M12 3s6 6.4 6 10.2A6 6 0 0 1 6 13.2C6 9.4 12 3 12 3z"/><path d="M9.5 13.5a2.6 2.6 0 0 0 2.5 2.6"/></svg>',
  mosque: '<svg viewBox="0 0 24 24"><path d="M4 20V11a8 8 0 0 1 16 0v9"/><path d="M4 20h16"/><path d="M12 3v3"/><path d="M9 20v-4a3 3 0 0 1 6 0v4"/></svg>',
  compass: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 10 10l-1.5 5.5L14 14z"/></svg>',
  hands: '<svg viewBox="0 0 24 24"><path d="M8 21v-6l-2.5-3a1.6 1.6 0 0 1 2.4-2.1L10 12V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M13 11V6.5a1.5 1.5 0 0 1 3 0V13"/><path d="M16 13V9.5a1.5 1.5 0 0 1 3 0V16a5 5 0 0 1-5 5z"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
  beads: '<svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="1.6"/><circle cx="18.5" cy="7.5" r="1.6"/><circle cx="20" cy="14" r="1.6"/><circle cx="15" cy="19.5" r="1.6"/><circle cx="8.5" cy="19" r="1.6"/><circle cx="4.5" cy="13.5" r="1.6"/><circle cx="6" cy="7.5" r="1.6"/><path d="M12 4.5c3 1 5 3.4 5.6 6.2"/></svg>',
  kaaba: '<svg viewBox="0 0 24 24"><path d="M12 3 20 7v10l-8 4-8-4V7z"/><path d="M4 7l8 4 8-4M12 11v10"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.5 13.9 9l5.6.3-4.4 3.5 1.5 5.4-4.6-3.1-4.6 3.1 1.5-5.4L4.5 9.3 10.1 9z"/></svg>',
  books: '<svg viewBox="0 0 24 24"><path d="M4 4h5v16H4z"/><path d="M11 4h4v16h-4z"/><path d="M17 5.5 21 4l3 15-4 1.5z" transform="translate(-1 0)"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M9.5 14.5 14.5 9.5"/><path d="M7.5 12 5.6 13.9a3.4 3.4 0 0 0 4.8 4.8L12.3 17"/><path d="M16.5 12l1.9-1.9a3.4 3.4 0 0 0-4.8-4.8L11.7 7"/></svg>',
  person: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
  nodes: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="4" r="1.8"/><circle cx="19" cy="16" r="1.8"/><circle cx="5" cy="16" r="1.8"/><path d="M12 6.2v3.6M13.8 13.4l3.7 1.9M10.2 13.4l-3.7 1.9"/></svg>',
  check: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  scroll: '<svg viewBox="0 0 24 24"><path d="M6 4h11a2 2 0 0 1 2 2v13a2 2 0 0 0 2-2V6"/><path d="M6 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13"/><path d="M8 8h7M8 12h7"/></svg>',
  cap: '<svg viewBox="0 0 24 24"><path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6 11v4.5c0 1.6 2.7 3 6 3s6-1.4 6-3V11"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1.2"/><circle cx="4" cy="12" r="1.2"/><circle cx="4" cy="18" r="1.2"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 4 21 19H3z"/><path d="M12 9.5v4.5M12 16.6v.6"/></svg>',
  scales: '<svg viewBox="0 0 24 24"><path d="M12 4v16M7 20h10"/><path d="M4 8h16"/><path d="M4 8l-2 4h4z"/><path d="M20 8l-2 4h4z"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.3"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>'
};

export const notFound = () => W(`<h1>الصفحة غير موجودة</h1><p><a href="#/">الرجوع للرئيسية</a></p>`);

/* ---------------- shared bits ---------------- */
const TASH = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
export function chainName(raw) {
  if (!raw) return "";
  let s = raw.replace(TASH, "").replace(/\s+/g, " ").trim();
  if (s.length > 38) s = s.slice(0, 36) + "…";
  return s;
}
export function narrSpan(idx, pid, raw, cands) {
  if (!pid) {
    const t = raw ? chainName(raw) : "؟";
    const c = cands && cands > 1 ? ` (${ar(cands)} احتمالات)` : "";
    return `<span class="narr unk" title="غير محسوم">${esc(t)}<span class="small">${c}</span></span>`;
  }
  const p = idx[pid] || ["؟", null, null, 0, null, 0, "؟"];
  const cls = p[5] || 0;
  const label = raw && !raw.includes("\uFFFD") ? chainName(raw) : shortName(p[0]);
  return `<span class="narr n${cls}" data-pid="${pid}" role="link" tabindex="0">${esc(label)}</span>`;
}

const TX_LABEL = {
  haddathana: "حدثنا", haddathani: "حدثني", akhbarana: "أخبرنا", akhbarani: "أخبرني",
  "an": "عن", "sami'a": "سمعت", "sami'tu": "سمعت", anbaana: "أنبأنا", "w": "و", "qala": "قال"
};
export const tx = t => (t && TX_LABEL[t]) ? `<span class="tx">${TX_LABEL[t]}</span>` : "";

export function chainHTML(ch, idx, i, same) {
  const links = (ch.l || []).map((l, j) => {
    const name = narrSpan(idx, l[1], l[0], l[3]);
    const before = j === 0 ? tx(l[4]) : tx(l[4]);
    return `${before}${name}`;
  }).join(" ");
  const prob = ch.p ? `<span class="badge warn">${esc(ch.p)}</span>` : "";
  const unres = (ch.l || []).filter(l => !l[1]).length;
  const sameLink = "";
  return `<div class="chain">
    <div class="chain-head">
      <span class="cn">السند <b>${ar(i + 1)}</b> — عدد رجاله <b>${ar((ch.l || []).length)}</b> ${(ch.l || []).length === 1 ? "راوٍ" : "رجال"}${unres ? `، منهم <b>${ar(unres)}</b> غير محسوم` : ""}</span>
      <span>${prob} ${sameLink} <button class="btn ghost small rawtoggle" data-i="${i}">النص كما في الأصل</button></span>
    </div>
    <div class="chain-flow">${links}</div>
    <div class="rawtext" data-raw="${i}" hidden>${esc(ch.r || "")}</div>
  </div>`;
}

export function gradesHTML(item) {
  const g = item.g || [];
  if (!g.length) return `<div class="note">لا يوجد حكم مسجَّل على هذا الحديث في المصدر.${["bukhari", "muslim"].includes(S.curBook) ? " الصحيحان حكمهما مقبول بالإجماع، والمصدر ما بيسجلش حكمًا لكل حديث." : ""}</div>`;
  return `<div class="card">${g.map(([grade, by]) =>
    `<div class="grade-row"><span class="grade-val">${esc(grade)}</span><span class="small muted">— قاله ${esc(by)}</span></div>`).join("")}
    <p class="small muted" style="margin:10px 0 0">الحكم منقول باسم صاحبه من المصدر، والموقع ناقل لا حاكم.</p></div>`;
}

/* ---------------- home ---------------- */
export async function booksPage() { return homePage(); }

export async function homePage() {
  const m = meta();
  const t = m.totals;
  const cards = m.books.map((b, i) => `
    <a class="book-card" href="#/book/${b.key}">
      <div class="bnum">${ar(i + 1)}</div>
      <h3>${esc(b.name)}</h3>
      <div class="bmeta"><span class="chip">${ar(b.count)} حديث</span><span class="chip">${ar(b.chains)} سند</span></div>
    </a>`).join("");
  const flags = S.flags.filter(f => f.status !== "closed").length;
  const SECTS = [
    { g: "العبادة", items: [
      ["#/quran", "📖", "المصحف", "١١٤ سورة وتفسير الميسر"],
      ["#/wudu", "💧", "الوضوء", "خطوات بالصور"],
      ["#/salah", "🕌", "الصلاة", "خطوات بالصور"],
      ["#/prayer", "🧭", "المواقيت والقبلة", "مواقيت اليوم"],
      ["#/adhkar", "📿", "الأذكار", "أذكار مأثورة"],
      ["#/adhkar-am-pm", "🌅", "أذكار الصباح والمساء", "بعدّاد لكل ذكر"],
      ["#/tasbih", "🧮", "السبحة", "عدّاد تسبيح"],
      ["#/arkan", "🕋", "أركان الإسلام", "الخمسة بأدلتها"],
      ["#/asma", "✨", "أسماء الله الحسنى", "٩٩ اسمًا بمعانيها"]
    ]},
    { g: "الحديث والعلم", items: [
      ["#/books", "📚", "الكتب الستة", `${ar(t.hadiths)} حديث`],
      ["#/chains", "🔗", "الأسانيد", `${ar(t.chains)} سند`],
      ["#/narrators", "👤", "الرواة", `${ar(t.narrators)} راويًا`],
      ["#/network", "🕸", "شبكة الرواة", "شيخ وتلميذ"],
      ["#/verify", "✅", "تحقق من حديث", "من نص الحديث"],
      ["#/search", "🔍", "البحث الشامل", "في النصوص والأسانيد"],
      ["#/seerah", "📜", "السيرة النبوية", "خط زمني بمصادره"],
      ["#/learn", "🎓", "تعلّم", "مصطلح الحديث"],
      ["#/sources", "📑", "المصادر والمنهج", "كل مصدر وترخيصه"]
    ]},
    { g: "الفقه والتقويم", items: [
      ["#/fiqh", "⚖️", "الفقه", "أبواب من المصدر"],
      ["#/kunyas", "🏷", "الكنيات والألقاب", "الأسماء الغامضة"],
      ["#/hijri", "📅", "التقويم الهجري", "المناسبات الجاية"],
      ["#/weak", "⚠️", "الضعيف والموضوع", "أحكام المصدر"]
    ]}
  ];
  const sectHTML = SECTS.map(sec => `
    <div class="sect-head"><h3>${sec.g}</h3></div>
    <div class="sect-grid">${sec.items.map(([href, ico, name, sub]) => href
      ? `<a class="sect" href="${href}"><span class="sect-ico">${ico}</span><b>${name}</b><span class="sect-sub">${sub}</span></a>`
      : `<span class="sect off"><span class="sect-ico">${ico}</span><b>${name}</b><span class="sect-sub">${sub}</span></span>`).join("")}</div>`).join("");
  return W(`
  <section class="hero">
    <div class="hero-top">
      <div class="eyebrow">القرآن، والكتب الستة بأسانيدها، ورجالها</div>
      <h1>كل حديث بسنده، وكل راوٍ بترجمته، وكل قول بصاحبه</h1>
      <p class="lead">تصفَّح الكتب الستة بالسند لا بالحديث وحده: تختار الكتاب، فترى أسانيده، وتضغط على سند فترى كل أحاديثه ورجاله. وكل حكم وكل ترجمة معروضين بمصدرهما، وما لم يُحسم معروض على أنه غير محسوم.</p>
      <div class="searchbar">
        <input id="home-q" type="search" placeholder="ابحث في نص الأحاديث… مثال: إنما الأعمال بالنيات">
        <button class="btn primary" id="home-go">بحث</button>
      </div>
    </div>
  </section>

  <div class="section-head"><h2>الأقسام</h2><span class="small muted">اضغط على أي قسم ليُفتح</span></div>
  ${sectHTML}

  <div class="section-head"><h2>أرقام الموقع</h2></div>
  <div class="card">
    <div class="kv">
      <dt>الأحاديث</dt><dd>${ar(t.hadiths)}</dd>
      <dt>الأسانيد</dt><dd>${ar(t.chains)}</dd>
      <dt>حلقات الأسانيد</dt><dd>${ar(t.links)}</dd>
      <dt>مربوطة براوٍ معيَّن</dt><dd>${ar(t.resolved)} <span class="small muted">(${ar(Math.round(t.resolved / t.links * 100))}٪)</span></dd>
      <dt>غير محسومة</dt><dd>${ar(t.unresolved)}</dd>
      <dt>الرواة</dt><dd>${ar(t.narrators)}</dd>
      <dt>صلات الشيخ والتلميذ</dt><dd>${ar(t.edges)}</dd>
    </div>
    ${S.mode === "research" ? `<p class="small muted" style="margin-top:12px">وضع البحث شغّال: حاولت في ${ar(Object.keys(S.attempts).length)} حديث.</p>` : ""}
    ${!CONFIG.PUBLIC && flags ? `<p class="small" style="margin-top:12px"><a href="#/review">${ar(flags)} وقفة مفتوحة في المراجعة</a></p>` : ""}
  </div>
  <div class="stat-row">
    <div class="stat"><b>${ar(t.hadiths)}</b><span>حديث في الكتب الستة</span></div>
    <div class="stat"><b>${ar(t.chains)}</b><span>سند مسرود</span></div>
    <div class="stat"><b>${ar(t.narrators)}</b><span>راويًا في الشبكة</span></div>
    <div class="stat"><b>${ar(t.edges)}</b><span>صلة شيخ وتلميذ</span></div>
  </div>

  <div class="section-head"><h2>الكتب الستة</h2><a class="small" href="#/books">كل التفاصيل</a></div>
  <div class="book-grid">${cards}</div>`);
}

/* ---------------- book page ---------------- */
export async function bookPage({ parts }) {
  const key = parts[1];
  const b = bookByKey(key);
  if (!b) return notFound();
  const [list, sections] = await Promise.all([getJSON(`books/${key}/list.json`), getJSON(`books/${key}/sections.json`)]);
  const secMap = new Map(sections);
  const q = new URLSearchParams(location.hash.split("?")[1] || "");
  const sec = q.get("s");
  const page = +(q.get("p") || 0);
  const PAGE = 80;
  let rows = list.map((x, i) => ({ ...x, i })).sort((a, b) => parseFloat(a.n) - parseFloat(b.n));
  if (sec) rows = rows.filter(x => String(x.s) === String(sec));
  const slice = rows.slice(page * PAGE, page * PAGE + PAGE);
  const secOpts = sections.map(([n, t]) => `<option value="${n}" ${String(n) === String(sec) ? "selected" : ""}>${esc(t).slice(0, 70)}</option>`).join("");
  const counts = new Map();
  list.forEach(x => counts.set(x.s, (counts.get(x.s) || 0) + 1));
  const chips = [[0, "كل الأبواب", list.length]].concat(
    sections.map(([n, t]) => [n, t, counts.get(n) || 0]).filter(x => x[2] > 0)
  ).map(([n, t, c]) => `<button class="fchip ${String(n) === String(sec) || (!sec && n === 0) ? "on" : ""}" data-sec="${n === 0 ? "" : n}">${esc(String(t).slice(0, 58))}<b>${ar(c)}</b></button>`).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / ${esc(b.name)}</div>
    <h1>${esc(b.name)}</h1>
    <p class="muted">${ar(b.count)} حديث، و${ar(b.chains)} سند، و${ar(b.sections)} باب</p>
    <div class="filters">
      <select id="sec-filter" class="simple-only"><option value="">كل الأبواب</option>${secOpts}</select>
      <a class="btn" href="#/chains?b=${key}">أسانيد الكتاب</a>
    </div>
    <div class="filter-panel adv-only">
      <h3>الأبواب — اضغط لتصفية القائمة</h3>
      <div class="fchips" id="sec-chips">${chips}</div>
    </div>
    <div class="rowlist">
      ${slice.map(x => `<a href="#/hadith/${key}/${x.n}">
        <div class="r1"><span class="numtag">${ar(x.n)}</span>${esc(x.t)}…</div>
        <div class="r2">${x.s ? esc((secMap.get(x.s) || "").slice(0, 80)) : ""} ${x.c ? `، ${ar(x.c)} سند` : "، بدون سند"} ${x.g ? `، ${esc(x.g[0])}` : ""}</div>
      </a>`).join("")}
    </div>
    <div class="loadmore">
      ${page > 0 ? `<a class="btn" href="#/book/${key}?${sec ? "s=" + sec + "&" : ""}p=${page - 1}">السابق</a>` : ""}
      <span class="small muted" style="align-self:center">${ar(page * PAGE + 1)}–${ar(Math.min(rows.length, (page + 1) * PAGE))} من ${ar(rows.length)}</span>
      ${(page + 1) * PAGE < rows.length ? `<a class="btn" href="#/book/${key}?${sec ? "s=" + sec + "&" : ""}p=${page + 1}">التالي</a>` : ""}
    </div>`);
}

/* ---------------- hadith page ---------------- */
const TASHRE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
function stripMap(str) {
  let out = "", map = [];
  for (let i = 0; i < str.length; i++) {
    if (TASHRE.test(str[i])) continue;
    out += str[i]; map.push(i);
  }
  return { out, map };
}
export function inlineChainHTML(text, links, idx) {
  const { out, map } = stripMap(text);
  let cursor = 0, html = "", last = 0;
  for (const l of links) {
    const nm = stripMap(l[0] || "").out.trim();
    if (!nm) continue;
    const at = out.indexOf(nm, cursor);
    if (at < 0) continue;
    const s = map[at], e = map[at + nm.length - 1] + 1;
    const pid = l[1];
    const cls = pid && idx[pid] ? (idx[pid][5] || 0) : 0;
    html += esc(text.slice(last, s));
    if (pid) {
      html += `<span class="narr n${cls} intext" data-pid="${pid}" role="link" tabindex="0">${esc(text.slice(s, e))}</span>`;
    } else {
      html += `<span class="narr unk intext" title="غير محسوم">${esc(text.slice(s, e))}</span>`;
    }
    last = e; cursor = at + nm.length;
  }
  html += esc(text.slice(last));
  return html;
}

export async function hadithPage({ parts, app }) {
  const [key, num] = [parts[1], parts[2]];
  const rec = await hadithRecord(key, num);
  if (!rec) return notFound();
  const idx = await personIndex();
  S.curBook = key;
  const { book, item, chains, ix } = rec;
  let sameK = null;
  try { const sc = await getJSON(`books/${key}/samechain.json`); sameK = sc[String(num)] || null; } catch (_) {}
  const ak = `${key}:${num}`;
  const attempted = S.attempts[ak];
  const research = S.mode === "research";
  const sections = await getJSON(`books/${key}/sections.json`);
  let pageRef = null;
  try {
    const pg = await getJSON("pages.json");
    if (pg[key] && pg[key].pages && pg[key].pages[num]) pageRef = { page: pg[key].pages[num], ed: pg[key].book };
  } catch (e) { pageRef = null; }
  const secTitle = (sections.find(s => s[0] === item.s) || [])[1] || "";
  const isLatin = /[A-Za-z]/.test(secTitle || "");
  const edLine = pageRef ? `${esc(pageRef.ed.name)} — ${esc(pageRef.ed.dar)}، الطبعة ${esc(pageRef.ed.tabaa)}، ص ${ar(pageRef.page)}` : "";
  const refLine = `${book.name}${secTitle ? " — " + secTitle + (isLatin ? " (اسم الباب كما في المصدر)" : "") : ""} — حديث ${ar(num)}`;
  const bodyHTML = chains.length && chains[0].l ? inlineChainHTML(item.t, chains[0].l, idx) : esc(item.t);
  const summary = `
    <div class="card">
      <h3 style="margin-bottom:6px">الخلاصة</h3>
      ${gradesHTML(item)}
      <p class="small muted" style="margin-top:12px">عدد الطرق: ${ar(chains.length)}.${chains.some(c => c.p) ? " بعض الطرق في المصدر مذكور عنها سبب عدم اتصالها." : ""}</p>
    </div>`;
  const locked = research && !attempted ? `
    <div class="lock" id="lockbox">
      <h3>الخلاصة مغلقة — وضع البحث</h3>
      <p class="small muted">اقرأ الأسانيد والطرق أولًا، وحدِّد أقوى طريق في نظرك، ثم افتح الخلاصة.</p>
      <div class="attempt">
        <label for="pick">أقوى طريق عندك</label>
        <select id="pick">${chains.map((c, i) => `<option value="${i}">السند ${ar(i + 1)} — ${ar((c.l || []).length)} رجل</option>`).join("")}</select>
        <label for="note" style="margin-top:10px">ملاحظتك (اختياري)</label>
        <textarea id="note" placeholder="لماذا اخترت هذا الطريق؟ وما الذي توقفت عنده؟"></textarea>
        <button class="btn primary" id="unlock" style="margin-top:10px">فتح الخلاصة</button>
      </div>
    </div>` : summary;

  const html = W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/book/${key}">${esc(book.name)}</a> / حديث ${ar(num)}</div>
    <div class="hadith-head">
      <h1>${esc(book.name)} — حديث ${ar(num)}</h1>
      <div class="actions">
        <button class="btn ghost sm" id="act-copy">انسخ مع المصدر</button>
        <button class="btn ghost sm" id="act-compare">قارن الروايات</button>
        <button class="btn ghost sm" id="act-img">احفظ صورة</button>
        <button class="btn ghost sm" id="flag-btn">علّم وقفة</button>
      </div>
    </div>
    <div class="hadith-body" id="hadith-text">${bodyHTML}</div>
    <div class="ref-line">${esc(refLine)} <span class="badge">المصدر: isnady-data (Unlicense)</span>${edLine ? ` <span class="badge">${edLine}</span>` : ""}</div>
    <div class="tabs" id="tabs">
      <button data-tab="isnad" class="on">الأسانيد (${ar(chains.length)})</button>
      <button data-tab="hukm">الحكم والخلاصة</button>
      <button data-tab="src">المصدر</button>
    </div>
    <div id="tab-isnad">
      ${sameK ? `<div class="card" style="margin:0 0 14px"><b>أحاديث بنفس السند في ${esc(book.name)}</b>
        <p class="small muted" style="margin:6px 0 8px">هذا السند ورد في أحاديث أخرى في الكتاب نفسه — وهو أسهل للحفظ والمقارنة.</p>
        <a class="btn primary sm" href="#/chain/${key}/${encodeURIComponent(sameK)}">افتح كل الأحاديث بنفس السند ←</a></div>` : ""}
      ${chains.length ? chains.map((c, i) => chainHTML(c, idx, i, null)).join("") : `<div class="note">لا يوجد سند مسرود لهذا الحديث في المصدر: النص مذكور دون سلسلة رجال.</div>`}
      ${chains.length ? `<p class="small muted">الأسماء الملوَّنة في النص والسند تتبع قول الناقد المسجَّل في ترجمة الراوي. <button class="btn ghost sm" id="open-legend">دليل الألوان</button></p>` : ""}
    </div>
    <div id="tab-hukm" hidden>${locked}</div>
    <div id="tab-src" hidden>
      <div class="card">
        <dl class="kv">
          <dt>الكتاب</dt><dd>${esc(book.name)}</dd>
          <dt>الباب</dt><dd>${esc(secTitle || "—")}</dd>
          <dt>رقم الحديث</dt><dd>${ar(num)}</dd>
          <dt>المصدر الرقمي</dt><dd>isnady-data — ${esc(book.name)} (Unlicense)</dd>
          <dt>التراجم</dt><dd>تقريب التهذيب لابن حجر العسقلاني</dd>
          <dt>الطبعة والصفحة</dt><dd>${edLine ? edLine : "غير معروفة لهذا الحديث — المطابقة مع طبعة مطبوعة ما اتأكدتش، فما بنعرضش رقمًا"}</dd>
        </dl>
        <p class="small muted" style="margin-top:12px">النص منقول كما هو. أي فراغ في البيانات معلن في <a href="#/sources">صفحة المصادر</a>.</p>
      </div>
    </div>
    <div id="compare-slot"></div>
    <div id="flag-slot"></div>
  `);
  setTimeout(() => wireHadith(app, key, num, item, chains, ak, refLine, bodyHTML, idx));
  return html;
}

function wireHadith(app, key, num, item, chains, ak, refLine, bodyHTML, idx) {
  const tabs = app.querySelectorAll("#tabs button");
  tabs.forEach(b => b.addEventListener("click", () => {
    tabs.forEach(x => x.classList.remove("on")); b.classList.add("on");
    ["isnad", "hukm", "src"].forEach(t => { const n = app.querySelector("#tab-" + t); if (n) n.hidden = t !== b.dataset.tab; });
  }));
  app.querySelectorAll(".rawtoggle").forEach(b => b.addEventListener("click", () => {
    const r = app.querySelector(`.rawtext[data-raw="${b.dataset.i}"]`);
    r.hidden = !r.hidden;
    b.textContent = r.hidden ? "النص كما في الأصل" : "إخفاء النص";
  }));
  app.querySelectorAll(".narr[data-pid]").forEach(n => n.addEventListener("click", () => { location.hash = `#/narrator/${n.dataset.pid}`; }));
  const cp = app.querySelector("#act-copy");
  if (cp) cp.addEventListener("click", () => {
    const txt = `${item.t}\n\n${refLine}\nرابط: ${location.href}`;
    navigator.clipboard.writeText(txt).then(() => toast("اتنسخ مع المصدر والرابط"), () => toast("المتصفح منع النسخ"));
  });
  const cmp = app.querySelector("#act-compare");
  if (cmp) cmp.addEventListener("click", () => {
    const slot = app.querySelector("#compare-slot");
    if (slot.dataset.on) { slot.innerHTML = ""; delete slot.dataset.on; return; }
    slot.dataset.on = "1";
    slot.innerHTML = `<div class="section-head"><h2>مقارنة الطرق (${ar(chains.length)})</h2></div>` +
      chains.map((c, i) => `<div class="chain"><div class="chain-head"><span class="cn">الطريق ${ar(i + 1)}</span><span class="small muted">${ar((c.l || []).length)} رجل</span></div>
        <div class="chain-flow">${(c.l || []).map(l => narrSpan(idx, l[1], l[0], l[3])).join(" <span class=\"tx\">←</span> ")}</div></div>`).join("") +
      `<p class="small muted">الطرق معروضة جانب بعضها للمقارنة؛ الحكم على الترجيح لأهل العلم.</p>`;
  });
  const img = app.querySelector("#act-img");
  if (img) img.addEventListener("click", () => saveImage(item.t, refLine));
  const lg = app.querySelector("#open-legend"); if (lg) lg.addEventListener("click", () => { document.querySelector("#legend").hidden = false; document.querySelector("#scrim").hidden = false; });
  const unlock = app.querySelector("#unlock");
  if (unlock) unlock.addEventListener("click", () => {
    const pick = app.querySelector("#pick").value, note = app.querySelector("#note").value.trim();
    saveAttempt(ak, { pick: +pick, note, at: new Date().toISOString() });
    toast("سُجِّلت محاولتك — فُتحت الخلاصة");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
  const fb = app.querySelector("#flag-btn");
  if (fb) fb.addEventListener("click", () => showFlagForm(app, key, num));
}

export function saveImage(text, refLine) {
  const W = 900, pad = 40, fs = 26, lh = 46;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  ctx.font = `${fs}px "Noto Naskh Arabic", serif`;
  const words = text.split(" ");
  const lines = []; let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (ctx.measureText(t).width > W - pad * 2) { lines.push(cur); cur = w; } else cur = t;
  }
  lines.push(cur);
  c.width = W; c.height = pad * 2 + lines.length * lh + 90;
  const g = c.getContext("2d");
  g.fillStyle = "#faf7f0"; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = "#1b1a17"; g.font = `${fs}px "Noto Naskh Arabic", serif`; g.direction = "rtl"; g.textAlign = "right";
  lines.forEach((l, i) => g.fillText(l, W - pad, pad + fs + i * lh));
  g.fillStyle = "#6d6559"; g.font = "20px 'Noto Naskh Arabic', sans-serif";
  g.fillText(refLine, W - pad, pad + lines.length * lh + 46);
  g.fillText("أسانيد — " + location.host, W - pad, pad + lines.length * lh + 76);
  const a = document.createElement("a");
  a.download = "hadith.png"; a.href = c.toDataURL("image/png"); a.click();
  toast("اتحفظت الصورة");
}

export function showFlagForm(app, key, num) {
  const slot = app.querySelector("#flag-slot");
  slot.innerHTML = `<div class="flagbox">
    <h3 style="margin-bottom:8px">وقفة على الحديث</h3>
    <p class="small muted">تُسجَّل باسمك ووقتها ومكانها في الصفحة، وتبقى المراجعة ظاهرة بعد أي تعديل.</p>
    <label class="small muted">الملاحظة</label>
    <textarea id="fl-note" placeholder="مثال: اسم الراوي في السند الثاني مختلف عن الترجمة"></textarea>
    <div style="display:flex;gap:8px;margin-top:10px">
      <select id="fl-kind" style="max-width:200px">
        <option value="isnad">في السند</option><option value="grade">في الحكم</option>
        <option value="name">في اسم راوٍ أو لقبه</option><option value="text">في نص الحديث</option>
      </select>
      <button class="btn primary" id="fl-save">حفظ الوقفة</button>
      <button class="btn ghost" id="fl-cancel">إلغاء</button>
    </div>
  </div>`;
  slot.querySelector("#fl-cancel").addEventListener("click", () => slot.innerHTML = "");
  slot.querySelector("#fl-save").addEventListener("click", () => {
    const note = slot.querySelector("#fl-note").value.trim();
    if (!note) { toast("اكتب الملاحظة الأول"); return; }
    addFlag({ page: `#/hadith/${key}/${num}`, target: `hadith:${key}:${num}`, kind: slot.querySelector("#fl-kind").value, note, where: "hadith page", owner: localStorage.getItem("asanid.reviewer") || "مراجع" });
    slot.innerHTML = `<div class="note">اتسجلت الوقفة. <a href="#/review">انظرها في صفحة المراجعة</a>.</div>`;
    toast("اتسجلت الوقفة");
  });
}
