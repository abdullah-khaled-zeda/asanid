// الكنيات والألقاب — أرقام محسوبة من تراجم الرواة، والقاعدة: الكنية المجردة ما بتتحسمش بالاسم لوحدها.
const W = inner => `<div class="wrap">${inner}</div>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ar = n => Number(n).toLocaleString("ar-EG").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

export async function kunyasPage() {
  const d = await (await fetch("data/kunyas.json")).json();
  const t = d.totals;
  const pct = (a, b) => ar(Math.round((a / b) * 1000) / 10);
  const rows = d.top.map((r, i) => `<tr>
      <td class="k-idx">${ar(i + 1)}</td>
      <td class="k-name">${esc(r.k)}</td>
      <td class="k-n">${ar(r.n)}</td>
      <td class="k-s">${r.s.map(x => `<span dir="rtl">${esc(x)}</span>`).join(" <span class=\"muted\">/</span> ")}</td>
    </tr>`).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الكنيات والألقاب</div>
    <h1>الكنيات والألقاب</h1>
    <p class="lead">${ar(t.narrators)} راويًا في الشبكة، منهم ${ar(t.withKunya)} (${pct(t.withKunya, t.narrators)}٪) اسمهم فيه كنية، و${ar(t.distinct)} كنية مختلفة. والكنية لوحدها ما بتحددش شخصًا: ${ar(t.shared)} كنية يشترك فيها أكثر من راوٍ، و${ar(t.sharedNarrators)} راويًا داخلين في هذا الاشتراك.</p>
    <div class="note"><b>القاعدة:</b> الكنية المجردة مثل «أبو حفص» غامضة فعلًا، ولا تُحسم بالاسم وحدها أبدًا. والربط يبدأ من البيانات: أطول صيغة معروفة للراوي أولًا، ولو كان هناك أكثر من احتمال بقيت «غير محسومة» وغير مربوطة. وفي البيانات ${ar(t.unresolvedLinks)} حلقة سند باسم ما اتحسمش لراوي واحد، معروضة بنصها ومكتوب عليها إنها غير محسومة.</div>
    <div class="section-head"><h2>أكثر الكنيات اشتراكًا</h2><span class="small muted">${ar(d.top.length)} كنية من ${ar(t.shared)}</span></div>
    <div class="k-wrap">
      <table class="data k-table">
        <thead><tr><th>#</th><th>الكنية</th><th>كم راويًا</th><th>نماذج من الأسماء الكاملة (ناس مختلفين)</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <p class="small muted" style="margin-top:14px">الأرقام محسوبة من تراجم الرواة في البيانات (تقريب التهذيب) ومن أسماء الأسانيد كما وردت. والقاعدة مشروحة أيضًا في <a href="#/ontology">بنية البيانات</a>.</p>`);
}
