// «الإسلامي» — الوضوء والصلاة: خطوات مصوّرة، وكل خطوة مربوطة بدليلها من بياناتنا.
import { ar, esc } from "./app.js";

const W = inner => `<div class="wrap">${inner}</div>`;

const hadith = (book, n, label) =>
  `<a class="ev" href="#/hadith/${book}/${n}">${esc(label || "صحيح البخاري " + ar(n))}</a>`;
const aya = (s, a, label) => `<a class="ev" href="#/surah/${s}">${esc(label || "القرآن " + ar(s) + ":" + ar(a))}</a>`;

const WUDU = [
  { t: "غسل الكفين", d: "يغسل كفيه ثلاث مرات قبل أن يغمس يده في الإناء.", img: "wudu-1-hands", ev: [["bukhari", 159], ["bukhari", 186]] },
  { t: "المضمضة", d: "يدخل الماء في فمه ويحرّكه ثم يمجه، ثلاث مرات.", img: "wudu-2-mouth", ev: [["bukhari", 159], ["bukhari", 186]] },
  { t: "الاستنشاق والاستنثار", d: "يجذب الماء إلى أنفه ثم ينثره، ثلاث مرات.", img: "wudu-3-nose", ev: [["bukhari", 161], ["bukhari", 186]] },
  { t: "غسل الوجه", d: "من منبت الشعر إلى الذقن، ومن الأذن إلى الأذن، ثلاث مرات.", img: "wudu-4-face", ev: [["bukhari", 159], ["bukhari", 186]] },
  { t: "غسل الذراعين", d: "من أطراف الأصابع إلى المرفقين، اليمين ثم اليسار، ثلاث مرات.", img: "wudu-5-arms", ev: [["bukhari", 159], ["bukhari", 186]] },
  { t: "مسح الرأس", d: "يمسح رأسه مرة واحدة، يُقبل بيديه ويُدبر.", img: "wudu-6-head", ev: [["bukhari", 186], ["bukhari", 191]] },
  { t: "مسح الأذنين", d: "يمسح أذنيه مع الرأس، والرأس كلّه ممسوح مرة واحدة.", img: "wudu-7-ears", ev: [["bukhari", 186]] },
  { t: "غسل الرجلين", d: "إلى الكعبين، اليمين ثم اليسار، ثلاث مرات.", img: "wudu-8-feet", ev: [["bukhari", 159], ["bukhari", 186]] },
];

const SALAH = [
  { t: "القيام والقراءة", d: "يقوم مستقبلًا القبلة، يكبّر ثم يقرأ الفاتحة وما تيسّر.", img: "salah-1-qiyam", ev: [["bukhari", 756], ["bukhari", 789]] },
  { t: "الركوع", d: "يركع وظهره مستوٍ ويداه على ركبتيه، ويقول: سبحان ربي العظيم.", img: "salah-2-ruku", ev: [["bukhari", 789], ["bukhari", 794]] },
  { t: "الرفع من الركوع", d: "يرفع صلبه ويقول: سمع الله لمن حمده، ربنا ولك الحمد.", img: "salah-3-rafa", ev: [["bukhari", 789], ["bukhari", 803]] },
  { t: "السجود", d: "يسجد على أعضائه السبعة، ويقول: سبحان ربي الأعلى.", img: "salah-4-sujud", ev: [["bukhari", 789], ["bukhari", 794]] },
  { t: "الجلوس بين السجدتين", d: "يجلس مطمئنًا بين السجدتين، ويقول: رب اغفر لي.", img: "salah-5-julus", ev: [["bukhari", 789]] },
  { t: "التشهد", d: "يجلس للتشهد ويقرأ التحيات، ويشير بالسبابة عند الدعاء.", img: "salah-6-tashahhud", ev: [["bukhari", 828]] },
  { t: "التسليم", d: "يُسلّم عن يمينه ثم عن شماله: السلام عليكم ورحمة الله.", img: "salah-7-taslim", ev: [["bukhari", 828]] },
];

const RAKAT = [["الفجر", 2], ["الظهر", 4], ["العصر", 4], ["المغرب", 3], ["العشاء", 4]];

function stepHTML(folder, s, i) {
  const ev = (s.ev || []).map(([b, n]) => hadith(b, n)).join("");
  return `<section class="wstep" id="step-${i + 1}">
    <div class="wstep-txt">
      <h3><span class="wn">${ar(i + 1)}</span> ${esc(s.t)}</h3>
      <p>${esc(s.d)}</p>
      <div class="wstep-ev">${ev}</div>
    </div>
    <button class="wimg" data-src="assets/img/${folder}/${s.img}.svg" aria-label="تكبير صورة ${esc(s.t)}">
      <img src="assets/img/${folder}/${s.img}.svg" alt="${esc(s.t)}" loading="lazy">
    </button>
  </section>`;
}

function wireZoom(app) {
  const box = document.createElement("div");
  box.className = "lightbox";
  box.hidden = true;
  box.innerHTML = `<button class="lb-x" aria-label="إغلاق">×</button><img alt="">`;
  document.body.appendChild(box);
  const img = box.querySelector("img");
  app.querySelectorAll(".wimg").forEach(b => b.onclick = () => {
    img.src = b.dataset.src;
    box.hidden = false;
  });
  const close = () => { box.hidden = true; img.src = ""; };
  box.querySelector(".lb-x").onclick = close;
  box.onclick = e => { if (e.target === box) close(); };
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
}

export async function wuduPage({ app }) {
  setTimeout(() => wireZoom(app), 0);
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الوضوء</div>
    <h1>الوضوء خطوة خطوة</h1>
    <p class="lead">صفة وضوء النبي ﷺ كما وصفها عثمان بن عفان وعبد الله بن زيد رضي الله عنهما، من روايات البخاري في بياناتنا. اضغط على أي صورة لتكبيرها.</p>
    <div class="card" style="margin:14px 0">
      <h3 style="margin:0 0 6px">الأصل من القرآن</h3>
      <p class="qsmall">﴿يَٰٓأَيُّهَا ٱلَّذِينَ آمَنُوٓا۟ إِذَا قُمْتُمْ إِلَى ٱلصَّلَوٰةِ فَٱغْسِلُوا۟ وُجُوهَكُمْ وَأَيْدِيَكُمْ إِلَى ٱلْمَرَافِقِ وَٱمْسَحُوا۟ بِرُءُوسِكُمْ وَأَرْجُلَكُمْ إِلَى ٱلْكَعْبَيْنِ﴾ ${aya(5, 6, "المائدة ٦")}</p>
    </div>
    ${WUDU.map((s, i) => stepHTML("wudu", s, i)).join("")}
    <div class="card" style="margin-top:16px">
      <h3 style="margin:0 0 6px">الخلاصة السريعة</h3>
      <p>كفان · مضمضة · استنشاق · وجه · ذراعان إلى المرفقين · مسح الرأس والأذنين · رجلان إلى الكعبين. كلها من رواية واحدة في صحيح البخاري (١٥٩، ١٨٦، ١٩١).</p>
    </div>
    <p class="small muted" style="margin-top:14px">الموقع ناقل: النص والصفة من الحديث نفسه، وما لم يُذكر في بياناتنا لا نضيفه. أحكام النواقض والأخطاء الشائعة مسائل فقهية تحتاج مراجعة مختص، وما بنحكمش فيها من عندنا.</p>`);
}

export async function salahPage({ app }) {
  setTimeout(() => wireZoom(app), 0);
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الصلاة</div>
    <h1>الصلاة خطوة خطوة</h1>
    <p class="lead">صفة الصلاة من حديث أبي هريرة في صحيح البخاري (٧٨٩ و٨٠٣): كان النبي ﷺ يكبّر إذا قام، ثم يكبّر حين يركع، ويقول: سمع الله لمن حمده… الحديث في بياناتنا وكل خطوة مربوطة به.</p>
    <div class="card" style="margin:14px 0">
      <h3 style="margin:0 0 8px">ركعات الفروض</h3>
      <div class="rakat">${RAKAT.map(([n, c]) => `<div><span>${esc(n)}</span><b>${ar(c)}</b></div>`).join("")}</div>
      <p class="small muted" style="margin:8px 0 0">السنن الرواتب تُصلّى قبل وبعد الفرائض، وتفصيلها في كتب الفقه؛ ما بنحكمش فيها من عندنا.</p>
    </div>
    ${SALAH.map((s, i) => stepHTML("salah", s, i)).join("")}
    <div class="card" style="margin-top:16px">
      <h3 style="margin:0 0 6px">الخلاصة السريعة</h3>
      <p>تكبير · قراءة الفاتحة · ركوع · رفع · سجدتان · تشهد · تسليم. الترتيب والهيئة من حديث البخاري ٧٨٩ و٨٠٣، والفاتحة من حديث ٧٥٦.</p>
    </div>
    <p class="small muted" style="margin-top:14px">سجود السهو والأخطاء الشائعة مسائل فقهية تحتاج مراجعة مختص — ما بنكتبش فيها شيئًا من غير مصدر.</p>`);
}
