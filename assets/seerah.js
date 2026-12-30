// السيرة النبوية — خط زمني. كل حدث مربوط بمقاله في ويكيبيديا العربية (CC BY-SA 4.0)،
// والتواريخ والملخصات منقولة من المقال نفسه، ومفيش تاريخ من عند الموقع.
const W = inner => `<div class="wrap">${inner}</div>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const PHASES = [
  { id: "makkah", name: "المرحلة المكية", sub: "من مولده ﷺ إلى الهجرة" },
  { id: "madinah", name: "المرحلة المدنية", sub: "من الهجرة إلى وفاته ﷺ" }
];

export async function seerahPage() {
  const list = await (await fetch("data/seerah.json")).json();
  const total = list.length;
  const body = PHASES.map(ph => {
    const items = list.filter(e => e.ph === ph.id);
    if (!items.length) return "";
    return `<div class="tl-phase"><h2>${esc(ph.name)}</h2><span class="small muted">${esc(ph.sub)} · ${items.length} حدثًا</span></div>
    <div class="tl">${items.map(e => `<article class="tl-item">
      <span class="tl-date">${esc(e.d)}</span>
      <h3>${esc(e.t)}</h3>
      <p>${esc(e.x)}</p>
      ${e.v.map(v => `<div class="tl-ayah"><span class="small muted">قال الله تعالى (${esc(ayahName(v.s))}: ${v.a})</span><p class="ayah">${esc(v.text)}</p></div>`).join("")}
      <p class="tl-src">المصدر: <a href="${esc(e.w)}" target="_blank" rel="noopener">${esc(e.wa)} — ويكيبيديا العربية</a></p>
    </article>`).join("")}</div>`;
  }).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / السيرة النبوية</div>
    <h1>السيرة النبوية</h1>
    <p class="lead">${total} حدثًا في خط زمني، من عام الفيل إلى وفاته ﷺ. كل حدث مكتوب إلى جانبه تاريخه ورابط مقاله الذي أُخذ منه.</p>
    <div class="note">التواريخ والملخصات منقولة باختصار من مقالات ويكيبيديا العربية (رخصة CC BY-SA 4.0)، والرابط عند كل حدث. والموقع لا يضيف تاريخًا من عنده، ولو اختلفت المصادر في شهر غزوة (مثل خيبر) نذكر أنها اختلفت. والسيرة ليست سند حديث: والأحاديث وأحكامها في قسم الكتب الستة بمصادرها.</div>
    ${body}
    <p class="small muted" style="margin-top:18px">المصدر العام: <a href="https://ar.wikipedia.org/" target="_blank" rel="noopener">ويكيبيديا العربية</a> — رخصة CC BY-SA 4.0. نص الآيات من المصحف بالرسم العثماني المنشور في <a href="#/quran">قسم المصحف</a>.</p>`);
}

const NAMES = { 3: "آل عمران", 9: "التوبة", 17: "الإسراء", 33: "الأحزاب" };
function ayahName(n) { return NAMES[n] || ("سورة " + n); }
