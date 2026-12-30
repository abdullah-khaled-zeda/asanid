// الفقه — مدخل أبوب الفقه من أبواب المصدر نفسه. مفيش فتوى ولا نص فقهي محفوظ الحقوق:
// التجميع بكلمة في اسم الباب كما ورد في المصدر، والأحاديث من الكتب الستة عندنا.
const W = inner => `<div class="wrap">${inner}</div>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ar = n => Number(n).toLocaleString("ar-EG").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

export async function fiqhPage() {
  const d = await (await fetch("data/fiqh.json")).json();
  const totalCh = d.topics.reduce((a, t) => a + t.chapters, 0);
  const totalH = d.topics.reduce((a, t) => a + t.total, 0);
  const cards = d.topics.map(t => `
    <section class="fq-card" id="fq-${t.id}">
      <div class="fq-head"><h3>${esc(t.name)}</h3>
        <span class="fq-num">${ar(t.total)} حديثًا · ${ar(t.chapters)} بابًا</span></div>
      <div class="fq-rows">
        ${t.rows.map(r => `<a class="fq-row" href="#/book/${r.b}">
          <span class="fq-b">${esc(d.books[r.b] || r.b)}</span>
          <span class="fq-name" dir="ltr">${esc(r.n)}</span>
          <span class="fq-c">${ar(r.c)}</span>
        </a>`).join("")}
      </div>
    </section>`).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الفقه</div>
    <h1>الفقه</h1>
    <p class="lead">مدخل لأبواب الفقه من أبواب الكتب الستة نفسها: ${ar(d.topics.length)} بابًا كبيرًا، و${ar(totalCh)} بابًا من أبواب المصدر، و${ar(totalH)} حديثًا. تختار الباب تشوف أبوابه وأحاديثه بسندها.</p>
    <div class="note">ده <b>فهرس</b> ليس فتوى: التجميع بكلمة في اسم الباب كما كتبه أصحاب الكتب (الأسماء معروضة كما وردت في المصدر بالإنجليزية)، والأحاديث تُقرأ بسندها. والموقع لا يصدر حكمًا فقهيًا ولا يفتي، والرجوع في الفتوى إلى أهل العلم. ولا يوجد هنا نص من كتاب فقهي محفوظ الحقوق.</div>
    <div class="fq-grid">${cards}</div>
    <p class="small muted" style="margin-top:16px">أسماء الأبواب من isnady-data (Unlicense) كما هي بالإنجليزية، والتجميع بكلمة مفتاحية عليها. ${ar(d.unmatched.length)} بابًا ما اتطابقش مع أي مجموعة ومعروضة داخل صفحات كتبها زي ما هي.</p>`);
}
