// الضعيف والموضوع — تصفية على أحكام المصدر نفسه. الموقع ناقل: عبارة الحكم الأصلية
// (بالإنجليزية كما في المصدر) معروضة مع كل حديث، والتصنيف العربي ترجمة لها مش حكم جديد.
const W = inner => `<div class="wrap">${inner}</div>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ar = n => Number(n).toLocaleString("ar-EG", { useGrouping: true }).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

const CATS = [
  { id: "all", name: "الكل", why: "" },
  { id: "daif", name: "ضعيف", why: "الحكم في المصدر: Daif أو Very Daif أو Daif Isnaad." },
  { id: "mawdu", name: "موضوع", why: "الحكم في المصدر: Mawdu." },
  { id: "munkar", name: "منكر", why: "الحكم في المصدر: Munkar." },
  { id: "batil", name: "باطل", why: "الحكم في المصدر: Batil." },
  { id: "shadh", name: "شاذ", why: "الحكم في المصدر: Shadh." }
];
const CATNAME = Object.fromEntries(CATS.map(c => [c.id, c.name]));

export async function weakPage({ app, q }) {
  const d = await (await fetch("data/weak.json")).json();
  const cat = q.get("c") || "all";
  const book = q.get("b") || "all";
  const items = d.items.filter(x => (cat === "all" || x.c === cat) && (book === "all" || x.b === book));
  const totals = CATS.filter(c => c.id !== "all").map(c => [c.id, d.items.filter(x => x.c === c.id).length]);
  const bookRows = Object.keys(d.books).filter(b => d.counts[b] && Object.values(d.counts[b]).some(v => v > 0));
  const chips = CATS.map(c => `<a class="fchip${c.id === cat ? " on" : ""}" href="#/weak?c=${c.id}&b=${book}">${c.name}${c.id === "all" ? ` <b>${ar(d.items.length)}</b>` : ` <b>${ar(d.items.filter(x => x.c === c.id).length)}</b>`}</a>`).join("");
  const bookChips = [`<a class="fchip${book === "all" ? " on" : ""}" href="#/weak?c=${cat}">كل الكتب</a>`]
    .concat(bookRows.map(b => `<a class="fchip${book === b ? " on" : ""}" href="#/weak?c=${cat}&b=${b}">${esc(d.books[b])} <b>${ar(Object.values(d.counts[b]).reduce((a, c) => a + c, 0))}</b></a>`)).join("");
  const shown = items.slice(0, 200);
  const rows = shown.map(x => `<a class="wrow" href="#/hadith/${x.b}/${x.n}">
      <span class="wrow-n">${esc(x.b === "bukhari" ? "خ" : x.b === "muslim" ? "م" : x.b === "abudawud" ? "د" : x.b === "tirmidhi" ? "ت" : x.b === "nasai" ? "س" : "ج")} ${esc(x.n)}</span>
      <span class="wrow-g"><span class="wtag w-${x.c}">${CATNAME[x.c]}</span><span style="display:block;margin-top:2px">${(x.g2 || x.g.map(g => [g, ""])).map(([gr, by]) => `<span class="small muted" style="display:block;overflow-wrap:anywhere"><span dir="ltr">${esc(gr)}</span>${by ? ` — ${esc(by)}` : ""}</span>`).join("")}</span></span>
    </a>`).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الضعيف والموضوع</div>
    <h1>الضعيف والموضوع</h1>
    <p class="lead">${ar(d.items.length)} حديثًا في الكتب الستة حكم المصدر عليها بضعف أو وضع أو نكارة أو شذوذ. كل سطر معروض بكل عبارات الحكم اللي في المصدر ومعاها اسم صاحب كل حكم، والدوس عليه يفتح الحديث بسنده.</p>
    <div class="note">الموقع ناقل لا حاكم: عبارة الحكم الإنجليزية منقولة حرفيًا من المصدر ومعه اسم صاحبه، والتصنيف العربي إلى جانبها ترجمة لها. ولو كان للحديث أكثر من حكم عند أكثر من عالم، عُرض كله — لا الأضعف وحده. والبخاري ومسلم لا توجد لهما أحكام مسجَّلة في المصدر (وهما أصحّ الكتب)، فلا يظهران هنا — وهذا نقص في البيانات لا حكم عليهما. والحكم النهائي لأهل العلم.</div>
    <div class="section-head"><h2>التصنيف</h2><span class="small muted">${ar(items.length)} في التصفية الحالية</span></div>
    <div class="chips">${chips}</div>
    <div class="chips" style="margin-top:8px">${bookChips}</div>
    <div class="wlist">${rows || `<p class="muted">لا توجد أحاديث في هذا التصنيف.</p>`}</div>
    ${items.length > shown.length ? `<p class="small muted">معروض ${ar(shown.length)} من ${ar(items.length)}. ضيّق التصفية بالكتاب أو التصنيف تشوف الباقي.</p>` : ""}
    <p class="small muted" style="margin-top:16px">مصدر الأحكام: isnady-data (موسومة Unlicense) — نفس عبارات الحكم المعروضة في صفحة كل حديث. لا يوجد حكم مولَّد من الموقع ولا من الذكاء الاصطناعي.</p>`);
}
