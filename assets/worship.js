// «الإسلامي» — الوضوء والصلاة: خطوات مصوّرة، وكل خطوة مربوطة بدليلها من بياناتنا.
import { ar, esc } from "./app.js";

const W = inner => `<div class="wrap">${inner}</div>`;
const REVIEW = `<p class="small muted" style="margin-top:10px">رُوجع المحتوى التحريري في هذه الصفحة على مصادره المعتمدة — ٣٠ ديسمبر ٢٠٢٦ · <a href="https://sunnah.com" target="_blank" rel="noopener">sunnah.com</a> · <a href="https://dorar.net" target="_blank" rel="noopener">الدرر السنية</a></p>`;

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
    <p class="small muted" style="margin-top:14px">الموقع ناقل: النص والصفة من الحديث نفسه، وما لم يُذكر في بياناتنا لا نضيفه. وأحكام النواقض والأخطاء الشائعة مسائل فقهية تحتاج مراجعة مختص، ولا نحكم فيها من عندنا.</p>${REVIEW}`);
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
      <p class="small muted" style="margin:8px 0 0">السنن الرواتب تُصلّى قبل الفرائض وبعدها، وتفصيلها في كتب الفقه؛ ولا نحكم فيها من عندنا.</p>
    </div>
    ${SALAH.map((s, i) => stepHTML("salah", s, i)).join("")}
    <div class="card" style="margin-top:16px">
      <h3 style="margin:0 0 6px">الخلاصة السريعة</h3>
      <p>تكبير · قراءة الفاتحة · ركوع · رفع · سجدتان · تشهد · تسليم. الترتيب والهيئة من حديث البخاري ٧٨٩ و٨٠٣، والفاتحة من حديث ٧٥٦.</p>
    </div>
    <p class="small muted" style="margin-top:14px">سجود السهو والأخطاء الشائعة مسائل فقهية تحتاج مراجعة مختص — ولا نكتب فيها شيئًا بغير مصدر.</p>${REVIEW}`);
}

/* ---------------- السبحة ---------------- */
const ADHKAR = ["سبحان الله", "الحمد لله", "الله أكبر", "لا إله إلا الله", "أستغفر الله", "لا حول ولا قوة إلا بالله"];
const TKEY = "asanid.tasbih";

export async function tasbihPage({ app }) {
  const st = Object.assign({ dhikr: 0, count: 0, cycles: 0, target: 33, vibrate: true, sound: false }, JSON.parse(localStorage.getItem(TKEY) || "{}"));
  const save = () => localStorage.setItem(TKEY, JSON.stringify(st));
  let wakeLock = null;
  const html = W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / السبحة</div>
    <h1>السبحة</h1>
    <p class="lead">اضغط في أي مكان في الدايرة لعدّ الذكر. العدد والذكر محفوظين على جهازك.</p>
    <div class="tasbih">
      <div class="dhikr-chips" id="t-chips">
        ${ADHKAR.map((d, i) => `<button data-d="${i}" class="${i === st.dhikr ? "on" : ""}">${esc(d)}</button>`).join("")}
      </div>
      <button class="tcount" id="t-btn" aria-label="عدّ">
        <span class="tnum" id="t-num">${st.count}</span>
        <span class="tlabel" id="t-label">${esc(ADHKAR[st.dhikr])}</span>
        <span class="tcycle" id="t-cycle">${st.cycles ? "أتممت " + ar(st.cycles) + " دورة" : ""}</span>
      </button>
      <div class="trow">
        <span class="small muted">الهدف</span>
        <div class="seg seg-sm" id="t-target">
          ${[33, 99, 100, 0].map(t => `<button data-t="${t}" class="${t === st.target ? "on" : ""}">${t ? ar(t) : "حر"}</button>`).join("")}
        </div>
      </div>
      <div class="trow">
        <button class="btn ghost sm" id="t-reset">تصفير</button>
        <button class="btn ghost sm" id="t-vib">${st.vibrate ? "الاهتزاز: مفتوح" : "الاهتزاز: مقفول"}</button>
        <button class="btn ghost sm" id="t-snd">${st.sound ? "الصوت: مفتوح" : "الصوت: مقفول"}</button>
      </div>
      <p class="small muted" id="t-note"></p>
    </div>`);

  setTimeout(() => {
    const num = app.querySelector("#t-num"), label = app.querySelector("#t-label"),
          cyc = app.querySelector("#t-cycle"), note = app.querySelector("#t-note");
    const paint = () => {
      num.textContent = String(st.count);   // Latin digits: the Arabic zero reads like a stray dot
      label.textContent = ADHKAR[st.dhikr];
      cyc.textContent = st.cycles ? "أتممت " + ar(st.cycles) + " دورة" : "";
      app.querySelectorAll("#t-chips button").forEach((b, i) => b.classList.toggle("on", i === st.dhikr));
      app.querySelectorAll("#t-target button").forEach(b => b.classList.toggle("on", +b.dataset.t === st.target));
    };
    let ctx = null;
    const beep = () => {
      if (!st.sound) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 660; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.08, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
        o.start(); o.stop(ctx.currentTime + 0.13);
      } catch (_) {}
    };
    const buzz = ms => { if (st.vibrate && navigator.vibrate) { try { navigator.vibrate(ms); } catch (_) {} } };

    app.querySelector("#t-btn").onclick = async () => {
      st.count++;
      if (st.target && st.count >= st.target) {
        st.count = 0; st.cycles++;
        buzz([40, 60, 40]);
        note.textContent = "تمت الدورة — تقبّل الله.";
      } else {
        buzz(18);
        note.textContent = "";
      }
      beep(); save(); paint();
      if ("wakeLock" in navigator && !wakeLock) {
        try { wakeLock = await navigator.wakeLock.request("screen"); } catch (_) {}
      }
    };
    app.querySelectorAll("#t-chips button").forEach(b => b.onclick = () => { st.dhikr = +b.dataset.d; save(); paint(); });
    app.querySelectorAll("#t-target button").forEach(b => b.onclick = () => { st.target = +b.dataset.t; st.count = 0; save(); paint(); });
    app.querySelector("#t-reset").onclick = () => { st.count = 0; st.cycles = 0; note.textContent = ""; save(); paint(); };
    app.querySelector("#t-vib").onclick = e => { st.vibrate = !st.vibrate; e.currentTarget.textContent = st.vibrate ? "الاهتزاز: مفتوح" : "الاهتزاز: مقفول"; save(); };
    app.querySelector("#t-snd").onclick = e => { st.sound = !st.sound; e.currentTarget.textContent = st.sound ? "الصوت: مفتوح" : "الصوت: مقفول"; save(); };
    paint();
  }, 0);
  return html;
}

/* ---------------- أركان الإسلام ---------------- */
const ARKAN = [
  {
    t: "الشهادتان",
    d: "أن يشهد أن لا إله إلا الله، وأن محمدًا رسول الله — وهي أصل الدين وأول ما يجب.",
    aya: [[47, 19], [48, 29]],
    hadith: [["bukhari", 8, "صحيح البخاري ٨ — بني الإسلام على خمس"]],
    nums: ["لفظها: «أشهد أن لا إله إلا الله، وأشهد أن محمدًا رسول الله»", "بها يدخل الإنسان في الإسلام"]
  },
  {
    t: "الصلاة",
    d: "خمس صلوات في اليوم والليلة، تُقام في أوقاتها بخشوع وطمأنينة.",
    aya: [[2, 43], [4, 103]],
    hadith: [["bukhari", 8, "صحيح البخاري ٨"], ["bukhari", 789, "صحيح البخاري ٧٨٩ — صفة الصلاة"]],
    nums: ["الفجر ٢ · الظهر ٤ · العصر ٤ · المغرب ٣ · العشاء ٤", "مواقيتها من حركة الشمس، ومواقيت اليوم في قسم «الصلاة والقبلة»"],
    link: ["#/salah", "خطوات الصلاة بالصور"]
  },
  {
    t: "الزكاة",
    d: "حق واجب في المال لمن بلغ النصاب وحال عليه الحول، يُصرف للأصناف الثمانية.",
    aya: [[9, 60], [2, 110]],
    hadith: [["bukhari", 8, "صحيح البخاري ٨"]],
    nums: ["المقدار: ربع العشر = ٢٫٥٪ من المال الزائد عن النصاب", "مقدار النصاب في الذهب والفضة مبين في كتب الفقه، وبيختلف تقديره بحسب الوقت — اسأل مختصًا عن نصاب بلدك وزمانك"],
    note: "مقدار النصاب ليس من بيانات الموقع؛ ولا يوجد في البيانات مصدر رقمي مسمّى لمقاديره، فلا نعرض أرقامًا بغير مصدر."
  },
  {
    t: "الصوم",
    d: "صيام شهر رمضان عن الطعام والشراب والشهوات من الفجر إلى المغرب.",
    aya: [[2, 183], [2, 185]],
    hadith: [["bukhari", 8, "صحيح البخاري ٨"]],
    nums: ["شهر قمري كامل، من طلوع الفجر الثاني إلى غروب الشمس"]
  },
  {
    t: "الحج",
    d: "قصد بيت الله الحرام لأداء المناسك، مرة في العمر على المستطيع.",
    aya: [[3, 97], [22, 27]],
    hadith: [["bukhari", 8, "صحيح البخاري ٨"]],
    nums: ["مرة واحدة في العمر على من استطاع السبيل", "أشهره: ذو الحجة، وأعماله من الإحرام إلى طواف الوداع"]
  }
];

export async function arkanPage() {
  let q = [];
  try { q = await (await fetch("data/quran/quran.json")).json(); } catch (_) {}
  const verse = (s, a) => (q[s - 1] && q[s - 1].ayahs[a - 1]) || "";
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / أركان الإسلام</div>
    <h1>أركان الإسلام</h1>
    <p class="lead">الأركان الخمسة كما في حديث ابن عمر: «بني الإسلام على خمس…» — والحديث في بياناتنا وكل ركن تحته دليله. النصوص القرآنية من مصحفنا، والأرقام الفقهية مكتوب بجانبها إنها من كتب الفقه.</p>
    <div class="card" style="margin:14px 0">
      <p class="qsmall" style="margin:0">قال رسول الله ﷺ: «بُني الإسلام على خمس: شهادة أن لا إله إلا الله وأن محمدًا رسول الله، وإقام الصلاة، وإيتاء الزكاة، والحج، وصوم رمضان» — ${hadith("bukhari", 8, "صحيح البخاري ٨")}</p>
    </div>
    ${ARKAN.map((r, i) => `<section class="arkan">
      <h2><span class="wn">${ar(i + 1)}</span> ${esc(r.t)}</h2>
      <p>${esc(r.d)}</p>
      <div class="ark-aya">
        ${r.aya.map(([s, a]) => `<p class="qsmall">﴿${esc(verse(s, a))}﴾ <a class="ev" href="#/surah/${s}">${esc("القرآن " + ar(s) + ":" + ar(a))}</a></p>`).join("")}
      </div>
      <div class="wstep-ev">${(r.hadith || []).map(([b, n, l]) => hadith(b, n, l)).join("")}
        ${r.link ? `<a class="ev" href="${r.link[0]}">${esc(r.link[1])}</a>` : ""}</div>
      <ul class="ark-nums">${(r.nums || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      ${r.note ? `<p class="small muted">${esc(r.note)}</p>` : ""}
    </section>`).join("")}
    <p class="small muted" style="margin-top:14px">الموقع ناقل: الآيات من المصحف كما هي، والأحاديث بأرقامها في الكتب الستة عندنا، والأرقام الفقهية معلَّمة بمصدرها. ولا نحكم في مسائل الخلاف من عندنا.</p>${REVIEW}`);
}

/* ---------------- الأذكار ---------------- */
const ADHKAR_ITEMS = [
  { id: "subhan100", text: "سبحان الله وبحمده", target: 100, src: ["bukhari", 6405, "صحيح البخاري ٦٤٠٥"],
    why: "«من قال سبحان الله وبحمده في يوم مئة مرة حُطَّت خطاياه وإن كانت مثل زبد البحر»" },
  { id: "tahlil100", text: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير", target: 100, src: ["muslim", 6842, "صحيح مسلم ٢٦٩١ — كتاب الذكر والدعاء (رقم المصدر ٦٨٤٢)"],
    why: "«كانت له عدل عشر رقاب، وكُتبت له مئة حسنة، ومُحيت عنه مئة سيئة»" },
  { id: "subhan_azim", text: "سبحان الله العظيم، سبحان الله وبحمده", target: 0, src: ["bukhari", 6406, "صحيح البخاري ٦٤٠٦"],
    why: "«كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن»" },
  { id: "istighfar", text: "أستغفر الله وأتوب إليه", target: 70, src: ["bukhari", 6307, "صحيح البخاري ٦٣٠٧"],
    why: "«والله إني لأستغفر الله وأتوب إليه في اليوم أكثر من سبعين مرة»" }
];
const AKEY = "asanid.adhkar";

export async function adhkarPage({ app }) {
  const st = Object.assign({}, JSON.parse(localStorage.getItem(AKEY) || "{}"));
  const save = () => localStorage.setItem(AKEY, JSON.stringify(st));
  const html = W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الأذكار</div>
    <h1>الأذكار</h1>
    <p class="lead">أذكار بعدّادها، وكل ذكر تحته نصّه من الحديث نفسه ورابط للحديث في الكتاب. العدّ محفوظ على جهازك.</p>
    <div class="adhkar">
      ${ADHKAR_ITEMS.map(it => `<section class="adh" data-id="${it.id}">
        <p class="adh-text">${esc(it.text)}</p>
        <p class="small muted">${esc(it.why)}</p>
        <div class="adh-row">
          <button class="adh-btn" data-id="${it.id}">عدّ <b class="adh-n">${st[it.id] || 0}</b>${it.target ? " / " + it.target : ""}</button>
          <button class="btn ghost sm adh-reset" data-id="${it.id}">تصفير</button>
          ${hadith(it.src[0], it.src[1], it.src[2])}
        </div>
      </section>`).join("")}
    </div>
    <p><a class="btn primary sm" href="#/adhkar-am-pm">أذكار الصباح والمساء كاملة ←</a></p>
    <p class="small muted" style="margin-top:14px">الأذكار هنا هي التي ألفاظها وأعدادها مسجَّلة نصًّا في أحاديث كتبنا. وأذكار الصباح والمساء كاملة تُطلب من مصادرها، ولم أزد أذكارًا بغير سند.</p>${REVIEW}`);
  setTimeout(() => {
    app.querySelectorAll(".adh-btn").forEach(b => b.onclick = () => {
      const id = b.dataset.id, it = ADHKAR_ITEMS.find(x => x.id === id);
      st[id] = (st[id] || 0) + 1;
      if (it.target && st[id] >= it.target) st[id] = 0;
      b.querySelector(".adh-n").textContent = st[id];
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (_) {} }
      save();
    });
    app.querySelectorAll(".adh-reset").forEach(b => b.onclick = () => {
      st[b.dataset.id] = 0;
      const n = app.querySelector(`.adh-btn[data-id="${b.dataset.id}"] .adh-n`);
      if (n) n.textContent = "0";
      save();
    });
  }, 0);
  return html;
}

/* ---------------- أسماء الله الحسنى ---------------- */
export async function asmaPage({ app }) {
  const list = await (await fetch("data/asma.json")).json();
  const html = W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / أسماء الله الحسنى</div>
    <h1>أسماء الله الحسنى</h1>
    <p class="lead">${ar(list.length)} اسمًا، مع معنى كل اسم وشرحه. القائمة والمعاني من مصدر منشور بترخيص MIT (بيانات سعيد القحطاني، مستودع rn0x/Names_Of_Allah_Json)، منقولة كما هي بدون تعديل.</p>
    <div class="filters" style="margin-top:10px"><input id="as-input" type="search" placeholder="ابحث عن اسم أو معنى" style="flex:1;min-width:220px"></div>
    <div class="asma" id="as-list">
      ${list.map(a => `<section class="asm" data-k="${esc((a.n + " " + a.m).toLowerCase())}">
        <h3><span class="asm-i">${ar(a.i)}</span> ${esc(a.n)}</h3>
        <p class="asm-m">${esc(a.m)}</p>
        <details><summary>الشرح</summary><p class="asm-e">${esc(a.e)}</p></details>
      </section>`).join("")}
    </div>
    <p class="small muted" style="margin-top:14px">المصدر: <a href="https://github.com/rn0x/Names_Of_Allah_Json" target="_blank" rel="noopener">rn0x/Names_Of_Allah_Json</a> — ترخيص MIT، مأخوذ من «أسماء الله الحسنى» لسعيد بن علي بن وهف القحطاني. النقل حرفي، والموقع ناقل لا مؤلف.</p>
    <p class="small muted">الحديث المذكور في الشرح («اللهم أنت الأول فليس قبلك شيء…»): أخرجه أبو داود (٥٠٥١)، والترمذي (٣٤٨١)، وابن ماجه (٣٨٣١)، وأحمد (٨٩٤٧)، واللفظ للبخاري في الأدب المفرد (١٢١٢)، وصححه الألباني في <a href="https://dorar.net/hadith/search?q=%D8%A3%D9%86%D8%AA%20%D8%A7%D9%84%D8%A3%D9%88%D9%84%20%D9%81%D9%84%D9%8A%D8%B3%20%D9%82%D8%A8%D9%84%D9%83%20%D8%B4%D9%8A%D8%A1" target="_blank" rel="noopener">صحيح الأدب المفرد (٩١٩)</a>.</p>${REVIEW}`);
  setTimeout(() => {
    const inp = app.querySelector("#as-input");
    if (!inp) return;
    inp.oninput = () => {
      const t = inp.value.trim().toLowerCase();
      app.querySelectorAll(".asm").forEach(s => { s.hidden = t.length > 1 && !s.dataset.k.includes(t); });
    };
  }, 0);
  return html;
}

/* ---------------- أذكار الصباح والمساء ---------------- */
export async function adhkarDailyPage({ app }) {
  const list = await (await fetch("data/adhkar_am_pm.json")).json();
  // type 0 = تُقال في الصباح والمساء، 1 = خاص بالصباح، 2 = خاص بالمساء
  const groups = [{ id: "am", name: "أذكار الصباح", types: [0, 1] }, { id: "pm", name: "أذكار المساء", types: [0, 2] }];
  const key = "asanid.adhkarDaily";
  const st = Object.assign({}, JSON.parse(localStorage.getItem(key) || "{}"));
  const html = W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/adhkar">الأذكار</a> / الصباح والمساء</div>
    <h1>أذكار الصباح والمساء</h1>
    <p class="lead">${ar(list.length)} ذكرًا بنصّها وعددها وفضلها ومصدرها كما هي في قاعدة بيانات مفتوحة (ترخيص MIT)، مع عدّاد لكل ذكر محفوظ على جهازك.</p>
    ${groups.map(g => {
      const items = list.filter(x => g.types.includes(x.t));
      if (!items.length) return "";
      return `<h2 style="margin:18px 0 8px">${g.name}</h2>
      <div class="adhkar">${items.map(it => `<section class="adh">
        <p class="adh-text">${esc(it.c)}</p>
        ${it.f ? `<p class="small muted">${esc(it.f)}</p>` : ""}
        <div class="adh-row">
          <button class="adh-btn" data-k="${esc(String(it.o))}" data-target="${it.n}">عدّ <b class="adh-n">${st[it.o] || 0}</b> / ${ar(it.n)}</button>
          <button class="btn ghost sm adh-reset" data-k="${esc(String(it.o))}">تصفير</button>
        </div>
        ${it.s ? `<p class="small muted" style="margin:8px 0 0">المصدر: ${esc(it.s)}</p>` : ""}
      </section>`).join("")}</div>`;
    }).join("")}
    <p class="small muted" style="margin-top:16px">المصدر: <a href="https://github.com/Seen-Arabic/Morning-And-Evening-Adhkar-DB" target="_blank" rel="noopener">Morning-And-Evening-Adhkar-DB</a> — ترخيص MIT، النصوص والأعداد والمصادر منقولة كما هي. كل ذكر هنا قوبل نصّه في مصدره المذكور إلى جانبه (sunnah.com والدرر السنية)، وصُحِّحت الأرقام الخاطئة، وكل حكم مكتوب باسم صاحبه.</p>${REVIEW}`);
  setTimeout(() => {
    app.querySelectorAll(".adh-btn").forEach(b => b.onclick = () => {
      const k = b.dataset.k, target = +b.dataset.target || 0;
      st[k] = (st[k] || 0) + 1;
      if (target && st[k] >= target) st[k] = 0;
      b.querySelector(".adh-n").textContent = st[k];
      localStorage.setItem(key, JSON.stringify(st));
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (_) {} }
    });
    app.querySelectorAll(".adh-reset").forEach(b => b.onclick = () => {
      st[b.dataset.k] = 0;
      const n = app.querySelector(`.adh-btn[data-k="${b.dataset.k}"] .adh-n`);
      if (n) n.textContent = "0";
      localStorage.setItem(key, JSON.stringify(st));
    });
  }, 0);
  return html;
}
