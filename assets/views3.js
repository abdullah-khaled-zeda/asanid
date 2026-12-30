// أسانيد — views part 3: network, learn, quiz, sources, ontology, roadmap, review, events.
import { S, getJSON, meta, bookByKey, hadithRecord, personIndex, ar, esc, shortName, toast, addFlag, openFlags } from "./app.js";
import { narrSpan, notFound } from "./views.js";
import { searchDocs, docLoc, loadIndex } from "./views2.js";
import { drawRadialGraph } from "./graph.js";

const W = inner => `<div class="wrap">${inner}</div>`;

/* ---------------- network ---------------- */
export async function networkPage() {
  const stats = await getJSON("netstats.json");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / شبكة الرواة</div>
    <div class="net-head">
      <h1>شبكة رواة الكتب الستة</h1>
      <p class="muted">كل راوٍ موضوع إلى جانب شيخه وتلاميذه: النبي ﷺ في المركز، وكل جيل دائرة أوسع. والزوايا محسوبة من الأسانيد نفسها، وليست عشوائية.</p>
    </div>
    <p class="net-total" id="net-total">${ar(meta().totals.narrators)} راويًا · ${ar(meta().totals.edges)} صلة شيخ وتلميذ · ${ar(meta().books.length)} كتب · ٥ طبقات — كلهم على دايرة واحدة حوالين المركز.</p>
    <div class="net-cards" id="net-cards"></div>
    <div class="net-layout">
      <aside class="net-panel" id="net-panel">
        <h2>شبكة رواة الكتب الستة</h2>
        <div class="seg seg-sm" id="net-level">
          <button data-level="simple">بسيط</button>
          <button data-level="pro">متقدم</button>
        </div>
        <div class="seg" role="tablist">
          <button data-mode="narrators" class="on">الرواة</button>
          <button data-mode="chains">الطرق</button>
          <button data-mode="top">الأكثر رواية</button>
        </div>
        <label class="flabel">ابحث عن راوٍ</label>
        <input id="net-search" type="search" placeholder="مثال: الزهري">
        <div id="net-results" class="net-results"></div>
        <div class="frow">
          <select id="net-cls">
            <option value="">كل الدرجات</option>
            <option value="1">ثقة</option><option value="2">صدوق</option><option value="3">مقبول</option>
            <option value="4">ضعيف</option><option value="5">متروك أو متهم</option>
            <option value="6">مختلف فيه</option><option value="0">بلا ترجمة</option>
          </select>
          <select id="net-book">
            <option value="">كل الكتب</option>
            ${meta().books.map(b => `<option value="${b.key}">${esc(b.name)}</option>`).join("")}
          </select>
        </div>
        <h3>أرقام من الشبكة</h3>
        <div class="nums" id="net-numbers"></div>
        <h3>دليل الألوان</h3>
        <div class="seg seg-sm" id="net-colorby">
          <button data-colorby="band" class="on">الطبقة</button>
          <button data-colorby="reliab">التوثيق</button>
        </div>
        <div class="legend-mini" id="net-legend"></div>
        <p class="small muted" style="margin:8px 0 0">كل النقط رواة — اضغط على أي نقطة يفتح كارت باسمها، ومن الكارت تفتح صفحته.</p>
      </aside>
      <div class="net-frame">
        <canvas id="graph"></canvas>
        <div class="net-zoom">
          <button id="zoom-in" title="تكبير">+</button>
          <button id="zoom-out" title="تصغير">−</button>
          <button id="zoom-all" title="اعرض الكل">الكل</button>
          <button id="net-next" title="افتح الجيل التالي">افتح جيل</button>
        </div>
        <div class="net-pick" id="net-pick" hidden></div>
        <div class="net-hint" id="net-hint"></div>
      </div>
    </div>
    <p class="small muted" style="margin-top:14px">المركز «النبي ﷺ» عقدة رمزية للترتيب، وليس راويًا في البيانات. الطبقات من تقريب التهذيب لابن حجر، و${ar(stats.unknownTabaqa)} راويًا بلا طبقة مسجَّلة معروضين في دايرة رمادية.</p>`);
}

/* ---------------- prayer & qibla ---------------- */
export async function prayerPage({ app }) {
  const P = await import("./prayer.js");
  const saved = JSON.parse(localStorage.getItem("asanid.loc") || "null") || { name: "القاهرة", lat: 30.0444, lng: 31.2357, tz: 2 };
  const method = localStorage.getItem("asanid.method") || "egypt";
  const opts = P.CITIES.map(c => `<option value="${c[0]}" ${c[0] === saved.name ? "selected" : ""}>${c[0]}</option>`).join("");
  const meth = Object.entries(P.METHODS).map(([k, m]) => `<option value="${k}" ${k === method ? "selected" : ""}>${m.name}</option>`).join("");
  setTimeout(() => wirePrayer(app, P), 0);
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الصلاة والقبلة</div>
    <h1>مواقيت الصلاة والقبلة</h1>
    <p class="lead">الحساب بيتم على جهازك من إحداثيات المكان، بدون أي طلب لخدمة خارجية وبدون تتبع. المواقيت تقديرية فلكية، والمعتمد في المسجد.</p>
    <div class="filters">
      <select id="pr-city">${opts}</select>
      <select id="pr-method">${meth}</select>
      <button class="btn" id="pr-geo">استخدم موقعي</button>
      <button class="btn ghost" id="pr-adhan">تنبيه الأذان</button>
    </div>
    <div class="grid two" style="margin-top:10px">
      <div class="card"><h3>مواقيت اليوم</h3>
        <p class="small muted" id="pr-place"></p>
        <table class="data"><tbody id="pr-times"></tbody></table>
        <p class="small" id="pr-next" style="margin-top:10px"></p>
      </div>
      <div class="card"><h3>القبلة</h3>
        <p>اتجاه القبلة من مكانك: <b id="pr-qibla">—</b> من الشمال.</p>
        <canvas id="pr-compass" width="260" height="260" style="max-width:100%"></canvas>
        <p class="small muted" id="pr-compass-note"></p>
      </div>
    </div>
    <p class="small muted" style="margin-top:14px">المواقيت محسوبة بمعادلات فلكية معتمدة (زوال الشمس، ارتفاعها، زوايا الفجر والعشاء). اتأكدنا من الحساب بمقارنته بمواقيت مرجعية لنفس اليوم قبل النشر.</p>`);
}

function wirePrayer(app, P) {
  const state = JSON.parse(localStorage.getItem("asanid.loc") || "null") || { name: "القاهرة", lat: 30.0444, lng: 31.2357, tz: 2 };
  let method = localStorage.getItem("asanid.method") || "egypt";
  const draw = () => {
    const now = new Date();
    const t = P.prayerTimes({ lat: state.lat, lng: state.lng, tz: state.tz, date: now, method });
    const names = [["fajr", "الفجر"], ["sunrise", "الشروق"], ["dhuhr", "الظهر"], ["asr", "العصر"], ["maghrib", "المغرب"], ["isha", "العشاء"]];
    app.querySelector("#pr-place").textContent = `${state.name} — ${state.lat.toFixed(3)}، ${state.lng.toFixed(3)}`;
    app.querySelector("#pr-times").innerHTML = names.map(([k, n]) =>
      `<tr><td>${n}</td><td><b>${P.fmtTime(t[k])}</b></td></tr>`).join("");
    const hours = now.getHours() + now.getMinutes() / 60 + state.tz - (-now.getTimezoneOffset() / 60);
    const order = [["fajr", "الفجر"], ["dhuhr", "الظهر"], ["asr", "العصر"], ["maghrib", "المغرب"], ["isha", "العشاء"]];
    let next = null;
    for (const [k, n] of order) {
      const h = ((t[k] % 24) + 24) % 24;
      if (h > hours) { next = [n, h - hours]; break; }
    }
    if (!next) next = ["الفجر", 24 - hours + ((t.fajr % 24) + 24) % 24];
    const hh = Math.floor(next[1]), mm = Math.round((next[1] - hh) * 60);
    app.querySelector("#pr-next").innerHTML = `الصلاة الجاية: <b>${next[0]}</b> بعد ${hh} ساعة و${mm} دقيقة.`;
    // qibla
    const q = P.qiblaBearing(state.lat, state.lng);
    app.querySelector("#pr-qibla").textContent = q.toFixed(1) + "°";
    const cv = app.querySelector("#pr-compass"), g = cv.getContext("2d");
    g.clearRect(0, 0, 260, 260); g.translate(130, 130);
    g.strokeStyle = "#3a3d47"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 110, 0, 6.2832); g.stroke();
    ["ش", "ق", "ج", "غ"].forEach((lab, i) => {
      const a = (i * 90 - 90) * Math.PI / 180;
      g.fillStyle = "#6d6559"; g.font = "14px 'Noto Naskh Arabic', sans-serif"; g.textAlign = "center";
      g.fillText(lab, Math.cos(a) * 92, Math.sin(a) * 92 + 5);
    });
    const ang = (q - 90) * Math.PI / 180;
    g.strokeStyle = "#0f3d2e"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0);
    g.lineTo(Math.cos(ang) * 96, Math.sin(ang) * 96); g.stroke();
    g.fillStyle = "#a67c34"; g.beginPath(); g.arc(Math.cos(ang) * 96, Math.sin(ang) * 96, 7, 0, 6.2832); g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
    app.querySelector("#pr-compass-note").textContent = "السهم الذهبي هو اتجاه القبلة. وعلى الهاتف استخدم تطبيق البوصلة مع تعويض الانحراف المغناطيسي.";
  };
  draw();
  app.querySelector("#pr-city").addEventListener("change", e => {
    const c = P.CITIES.find(x => x[0] === e.target.value);
    const tz = Math.round(c[2] / 15);
    Object.assign(state, { name: c[0], lat: c[1], lng: c[2], tz });
    localStorage.setItem("asanid.loc", JSON.stringify(state));
    draw();
  });
  app.querySelector("#pr-method").addEventListener("change", e => {
    method = e.target.value; localStorage.setItem("asanid.method", method); draw();
  });
  app.querySelector("#pr-geo").addEventListener("click", () => {
    if (!navigator.geolocation) return toast("المتصفح لا يدعم تحديد الموقع");
    navigator.geolocation.getCurrentPosition(pos => {
      Object.assign(state, { name: "موقعي", lat: pos.coords.latitude, lng: pos.coords.longitude, tz: -new Date().getTimezoneOffset() / 60 });
      localStorage.setItem("asanid.loc", JSON.stringify(state));
      draw(); toast("حُدِّد الموقع على جهازك فقط، ولم يُرسَل شيء إلى أي جهة");
    }, () => toast("ما قدرناش ناخد الموقع"), { enableHighAccuracy: false, timeout: 8000 });
  });
  app.querySelector("#pr-adhan").addEventListener("click", async () => {
    if (!("Notification" in window)) return toast("المتصفح لا يدعم التنبيهات");
    const p = await Notification.requestPermission();
    if (p !== "granted") return toast("التنبيهات مرفوضة من المتصفح");
    const t = P.prayerTimes({ lat: state.lat, lng: state.lng, tz: state.tz, date: new Date(), method });
    const now = new Date();
    const hours = now.getHours() + now.getMinutes() / 60;
    for (const [k, n] of [["fajr", "الفجر"], ["dhuhr", "الظهر"], ["asr", "العصر"], ["maghrib", "المغرب"], ["isha", "العشاء"]]) {
      const h = ((t[k] % 24) + 24) % 24;
      if (h > hours) {
        const ms = (h - hours) * 3600 * 1000;
        setTimeout(() => new Notification("أسانيد — " + n, { body: "حان وقت صلاة " + n, icon: "assets/icons/icon-192.png" }), ms);
        toast(`هينبهك لصلاة ${n} وانت فاتح الصفحة`);
        return;
      }
    }
    toast("انتهت مواقيت اليوم — والتنبيه يعمل وأنت فاتح الصفحة");
  });
}

/* ---------------- learn / mustalah ---------------- */
export async function learnPage() {
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / تعلّم</div>
    <h1>مصطلح الحديث</h1>
    <div class="prose">
      <p class="lead">شرح مختصر للمصطلحات التي تقابلها في الصفحات. وهذا الشرح تعريفات متعارف عليها عند أهل المصطلح، وليس فتوى ولا حكمًا على حديث بعينه.</p>
      <div class="note">التعريفات هنا <b>صياغة مختصرة</b> لمصطلحات متعارف عليها، غير منقولة حرفيًا من كتاب، ولا يوجد هنا حكم على حديث بعينه ولا ترجيح بين الأقوال. ومن أراد التوسع فليرجع إلى كتب المصطلح (مثل «نخبة الفكر» و«اختصار علوم الحديث»)، وأحكام الأحاديث في الموقع كلها منقولة من المصدر باسم صاحبها.</div>
      <div class="grid two" style="margin-top:18px">
        <div class="card"><h3>السند والمتن والإسناد</h3>
          <p><b>السند</b>: سلسلة الرجال الموصلة إلى المتن. <b>المتن</b>: كلام النبي ﷺ نفسه. <b>الإسناد</b>: الإخبار عن طريق المتن، ويُطلق على السند أيضًا.</p></div>
        <div class="card"><h3>من حيث الوصول</h3>
          <p><b>مرفوع</b>: ما أُضيف إلى النبي ﷺ. <b>موقوف</b>: ما أُضيف إلى الصحابي. <b>مقطوع</b>: ما أُضيف إلى التابعي.</p></div>
        <div class="card"><h3>من حيث الاتصال</h3>
          <p><b>متصل</b>: سنده متصل. <b>مرسل</b>: يرفعه التابعي مباشرة. <b>منقطع</b>: سقط من أثنائه راوٍ. <b>معضل</b>: سقط منه اثنان. <b>معلّق</b>: حُذف من أوله راوٍ أو أكثر.</p></div>
        <div class="card"><h3>من حيث القوة</h3>
          <p><b>صحيح</b>: إسناده متصل، رواته ثقات، بلا شذوذ ولا علة. <b>حسن</b>: قريب منه مع خفة ضبط. <b>ضعيف</b>: فقد شرطًا من شروط الصحيح أو الحسن.</p></div>
        <div class="card"><h3>الشذوذ والعلة</h3>
          <p><b>الشاذ</b>: مخالفة الثقة لمن هو أوثق منه. <b>العلة</b>: سبب خفي يقدح في صحة الحديث مع أن الظاهر السلامة.</p></div>
        <div class="card"><h3>المتابعة والشاهد</h3>
          <p><b>المتابعة</b>: حديث لراوٍ آخر يشارك الراوي المتفرد في روايته عن شيخه. <b>الشاهد</b>: حديث آخر بمعناه من طريق صحابي آخر. <span class="badge warn">الموقع لا يعرض متابعات أو شواهد محسوبة</span></p></div>
        <div class="card"><h3>الجرح والتعديل</h3>
          <p>ألفاظ التعديل: ثقة، ثبت، حافظ. وألفاظ الجرح: لين، ضعيف، متروك، متهم. والألوان في الموقع تتبع اللفظ المسجَّل لصاحب الترجمة (تقريب التهذيب) — وهذا التصنيف ترتيب للألفاظ، وليس حكمًا جديدًا من الموقع.</p></div>
        <div class="card"><h3>ألفاظ التحمل</h3>
          <p><b>حدثنا / أخبرنا</b>: صيغ صريحة في السماع. <b>عن</b>: قد تكون سماعًا أو تدليسًا. <b>سمعت</b>: صريحة. الموقع بيعرض اللفظ زي ما هو في السند.</p></div>
      </div>
      <h2>اختبار</h2>
      <p>جرّب نفسك في أسئلة مولّدة من البيانات نفسها: <a class="btn primary" href="#/quiz">ابدأ الاختبار</a></p>
    </div>`);
}

/* ---------------- quiz ---------------- */
export async function quizPage() {
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/learn">تعلّم</a> / اختبار</div>
    <h1>اختبار</h1>
    <p class="muted">الأسئلة مولّدة من البيانات: السند من الكتاب، والإجابة من الراوي المسجَّل في البيانات.</p>
    <div id="quiz"></div>
    <button class="btn" id="q-next" style="margin-top:14px">سؤال تاني</button>`);
}

/* ---------------- sources ---------------- */
export async function sourcesPage() {
  const m = meta(); const t = m.totals;
  const rows = m.books.map(b => `<tr><td>${esc(b.name)}</td><td>${ar(b.count)}</td><td>${ar(b.chains)}</td><td>${ar(b.links)}</td><td>${ar(b.resolved)}</td></tr>`).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / المصادر والمنهج</div>
    <h1>المصادر والمنهج</h1>
    <div class="note"><b>للزائر:</b> هذا الموقع ينقل نصوص الأحاديث وأسانيدها وتراجم الرواة وأقوال النقاد من مصادر رقمية مفتوحة مكتوب اسمها ورخصتها أدناه، ويعرضها كما هي. ولا يفتي، ولا يصدر أحكامًا من عنده، ولا يعرض رأيًا مولَّدًا آليًا. ولم تجرِ عليه بعد مراجعة بشرية خارجية، فاعتبره فهرسًا للمراجعة والوصول إلى المصادر لا بديلًا عن أهل العلم.</div>
    <div class="note">الموقع جامع للطرق والأقوال بمصادرها. والحكم في الأحاديث والرجال لأهل العلم، والموقع ناقل لا حاكم، ولا يعرض حكمًا بغير اسم صاحبه ومصدره.</div>
    <h2>مصادر البيانات</h2>
    <div class="card">
      <dl class="kv">
        <dt>نصوص الكتب الستة</dt><dd>isnady-data (فرع من Open Hadith Data) — موسومة Unlicense</dd>
        <dt>المصحف والتفسير</dt><dd>api.alquran.cloud — نسخة quran-uthmani للنص و ar.muyassar لتفسير الميسر، تُحمَّل كما هي (٣٠ ديسمبر ٢٠٢٦)</dd>
        <dt>أسماء الله الحسنى</dt><dd>rn0x/Names_Of_Allah_Json — ترخيص MIT، بيانات سعيد القحطاني، منقولة حرفيًا</dd>
        <dt>توثيق الرواة</dt><dd>تقريب التهذيب لابن حجر — ألفاظ التوثيق كما هي في البيانات، والموقع ناقل</dd>
        <dt>الأسانيد</dt><dd>مقروءة من نص الحديث نفسه بفاصل isnady، ومخزَّنة كما وردت</dd>
        <dt>السيرة النبوية</dt><dd>مقالات ويكيبيديا العربية — رخصة CC BY-SA 4.0، التواريخ والملخصات منقولة باختصار مع رابط كل مقال</dd>
        <dt>التراجم</dt><dd>تقريب التهذيب لابن حجر العسقلاني (ت ٨٥٢هـ)</dd>
        <dt>الأحكام</dt><dd>منقولة بأسماء أصحابها: الألباني، شعيب الأرنؤوط، زبير علي زئي، وغيرهم</dd>
        <dt>الطبعات وأرقام الصفحات</dt><dd>hadith-kg لـ emadjumaah — رخصة CC BY 4.0 (بتنسب هنا). منها: اسم الطبعة ودار النشر ورقم الصفحة</dd>
      </dl>
    </div>
    <h2>الأرقام</h2>
    <table class="data"><thead><tr><th>الكتاب</th><th>أحاديث</th><th>أسانيد</th><th>حلقات</th><th>مربوطة</th></tr></thead><tbody>${rows}</tbody>
      <tfoot><tr><th>الإجمالي</th><th>${ar(t.hadiths)}</th><th>${ar(t.chains)}</th><th>${ar(t.links)}</th><th>${ar(t.resolved)}</th></tr></tfoot></table>

    <h2>الترقيم والمراجعة</h2>
    <div class="note">
      <p><b>نصوص الكتب الستة:</b> الـ٣٤١٥٣ حديث قوبلت آليًا مع نسخة sunnah.com الرقمية المفتوحة (وهي المصدر الذي أُخذت منه البيانات) — والنص مطابق في ٣٤١٥٣ من ٣٤١٥٣ بعد تجاهل التشكيل، ورقم الحديث مطابق لترقيم المصدر نفسه. أي لا يوجد نص محرَّف ولا رقم مبدَّل.</p>
      <p><b>ملاحظة عن مسلم:</b> نسخة sunnah.com الرقمية مرقّمة مسلم ١–٧٥٦٣ (وهو الترقيم المعتمد عندنا)، لكن موقع sunnah.com يعرض ترقيمًا آخر يتوقف عند ٣٠٣٣. فإذا قارنت حديث مسلم على موقعهم فابحث عنه بنصه لا برقمه. والبخاري والسنن الأربعة أرقامها واحدة في الموضعين.</p>
    </div>
    <div class="note">
      <p><b>المراجعة التحريرية:</b> الأذكار (٣٤ ذكر الصباح والمساء + ٤ أذكار بعدّاد)، وأركان الإسلام، وخطوات الوضوء والصلاة، وأسماء الله الحسنى — اتراجعوا حديثًا حديثًا على <a href="https://sunnah.com" target="_blank" rel="noopener">sunnah.com</a> و<a href="https://dorar.net" target="_blank" rel="noopener">الدرر السنية</a> — ٣٠ ديسمبر ٢٠٢٦: اتصحّح رقم مصدر غلط، واتضاف حكم الألباني لذكر ضعيف، وتنبيهات على زيادات وإسناد، وتخريج حديث كان بلا مصدر.</p>
      <p>مطابقة النصوص تثبت أن النقل من المصدر سليم؛ لكنها ليست حكمًا على صحة الحديث. والأحكام كلها منقولة باسم صاحبها من المصدر، والموقع ناقل لا حاكم.</p>
    </div>
    <h2>ما هو ناقص — بالنص</h2>
    <div class="card">
      <ul>
        <li><b>${ar(t.unresolved)} حلقة</b> (${ar(Math.round(t.unresolved / t.links * 100))}٪) اسمها في السند ما اتحسمش لراوي واحد. معروضة بنصها و«غير محسومة»، ومش داخلة في الشبكة ولا في تجميع الأسانيد.</li>
        <li><b>البخاري ومسلم</b>: لا يوجد في المصدر حكم مسجَّل لكل حديث، لأن الكتابين أصحّ الكتب؛ والأحكام المسجَّلة في المصدر للسنن الأربعة.</li>
        <li><b>المتابعات والشواهد</b>: هذه العلاقة غير محسوبة في البيانات. والموقع لا يعرض متابعة ولا شاهدًا، ولا يخمّنهما.</li>
        <li><b>الجزء والصفحة</b>: المصدر الرقمي لا يحمل الجزء والصفحة لكل حديث، فليسا معروضين. والمرجع المعروض هو الكتاب ورقم الحديث والباب.</li>
        <li><b>أرقام الصفحات</b>: بتتعرض لـ<b>${ar(6547)}</b> حديثًا فقط (١٩٪ من الأحاديث) — وهي الأحاديث التي تأكدت مطابقتها على نصها وسندها وطول السند من أكثر من وجه مع طبعة مطبوعة محددة. والباقي لا تُعرض له صفحة أصلًا، وليس معنى ذلك أنه غير موجود.</li>
        <li><b>أسماء الأبواب</b>: المصدر الرقمي يحملها بالإنجليزية لكل الكتب الستة، فمعروضة كما هي ومكتوب إلى جانبها أنها كما في المصدر. ولا توجد ترجمة من الموقع.</li>
        <li><b>الأسانيد المقروءة آليًا</b>: السند متقطَّع من النص بفاصل، وفيه أسانيد ما اتقسمتش (مذكور سببها في صفحتها).</li>
        <li><b>الحكم على الراوي</b>: في البيانات ناقد واحد لكل راوٍ (ابن حجر)، فـ«مختلف فيه» ما بتظهرش إلا لو الترجمة نفسها نصّت على اختلاف.</li>
      </ul>
    </div>
    <h2>قاعدة الربط</h2>
    <div class="card"><p>الربط يبدأ من البيانات لا من التخمين: يُطابق أطول صيغة معروفة للراوي أولًا، والكنية المجردة مثل «أبو حفص» لا تُحسم بالاسم وحدها؛ وإذا كان هناك أكثر من احتمال بقيت غير محسومة. والتفاصيل في <a href="#/ontology">بنية البيانات</a>.</p></div>`);
}

/* ---------------- ontology ---------------- */
export async function ontologyPage() {
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / بنية البيانات</div>
    <h1>بنية البيانات (Ontology)</h1>
    <p class="lead">الكيانات التي بُني عليها الجراف، والعلاقات بينها، وقواعد الربط. هذا هو الملف المرجعي لأي جهة ستبني على البيانات نفسها.</p>
    <div class="card" style="margin-top:16px">
      <h3>الكيانات</h3>
      <table class="data"><thead><tr><th>الكيان</th><th>المفتاح</th><th>أهم الحقول</th></tr></thead><tbody>
        <tr><td>كتاب</td><td>book.key</td><td>الاسم، المخرِّج، عدد الأحاديث، الأبواب</td></tr>
        <tr><td>حديث</td><td>book.key + رقم</td><td>النص، الباب، رقم الحديث، الأحكام</td></tr>
        <tr><td>سند</td><td>isnad.id</td><td>النص كما ورد، ترتيبه في الحديث، هل يصل للنبي ﷺ، سبب عدم الاتصال</td></tr>
        <tr><td>حلقة</td><td>isnad.id + موضع</td><td>الاسم كما في السند، الراوي المطابَق، درجة الثقة، عدد الاحتمالات، لفظ التحمل</td></tr>
        <tr><td>راوي</td><td>person.id</td><td>الاسم الكامل، الكنية، النسبة، اللقب، الطبقة، سنة الوفاة، صيغ الاسم</td></tr>
        <tr><td>ترجمة</td><td>person.id</td><td>قول الناقد بنصه، العمل، المرتبة</td></tr>
        <tr><td>حكم</td><td>hadith.id + صاحب الحكم</td><td>اللفظ، صاحب الحكم، المصدر</td></tr>
        <tr><td>مصدر</td><td>source.key</td><td>الاسم، الرخصة، الطبقة (A/B/C)</td></tr>
      </tbody></table>
    </div>
    <div class="card" style="margin-top:14px">
      <h3>العلاقات</h3>
      <table class="data"><thead><tr><th>العلاقة</th><th>من → إلى</th><th>الاشتقاق</th></tr></thead><tbody>
        <tr><td>له سند</td><td>حديث → سند</td><td>من المصدر مباشرة</td></tr>
        <tr><td>فيه حلقة</td><td>سند → حلقة</td><td>تقطيع النص بألفاظ التحمل</td></tr>
        <tr><td>يشير إلى</td><td>حلقة → راوي</td><td>مطابقة الاسم بصيغه، مع درجة ثقة وعدد احتمالات</td></tr>
        <tr><td>يروي عن (شيخ)</td><td>راوي → راوي</td><td>حلقتان متتاليتان مربوطتان</td></tr>
        <tr><td>يروي عنه (تلميذ)</td><td>راوي → راوي</td><td>عكس العلاقة السابقة</td></tr>
        <tr><td>حُكم عليه</td><td>حديث → حكم</td><td>من المصدر باسم صاحبه</td></tr>
        <tr><td>وُصف بـ</td><td>راوي → ترجمة</td><td>من التقريب بنصه</td></tr>
        <tr><td class="muted">متابعة / شاهد</td><td class="muted">حديث → حديث</td><td class="muted">غير محسوبة — غير موجودة في البيانات</td></tr>
      </tbody></table>
    </div>
    <div class="card" style="margin-top:14px">
      <h3>قواعد الربط</h3>
      <ol>
        <li>المطابقة بتبدأ بالأطول: الاسم الكامل، ثم النسبة، ثم الاسم المفرد، ثم الكنية.</li>
        <li>الكنية المجردة («أبو حفص») لا تُحسم بالاسم وحدها: وإذا كان هناك أكثر من راوٍ بالكنية نفسها بقيت غير محسومة، ولا يوجد ربط بالسياق في النسخة الحالية.</li>
        <li>كل حلقة بتحمل عدد الاحتمالات؛ أكتر من واحد = غير محسومة.</li>
        <li>الشبكة وتجميع الأسانيد يعتمدان على المعرّفات فقط، لا على نص الاسم.</li>
        <li>أي راوٍ غير مربوط يُعرض باسمه كما ورد، ومكتوب إلى جانبه «غير محسوم».</li>
      </ol>
      <p class="small muted">الـAI ما بيولّدش إسنادًا ولا لقبًا ولا حكمًا؛ كل معلومة معروضة مصدرها حقل في البيانات.</p>
    </div>`);
}

/* ---------------- roadmap ---------------- */
export async function roadmapPage() {
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / الخطة</div>
    <h1>الخطة</h1>
    <p class="lead">ما أُنجز وما هو قادم. ولا توجد مواعيد — كل بند يُذكر عند تشغيله.</p>
    <div class="grid two" style="margin-top:16px">
      <div class="card"><h3>خلص</h3><ul>
        <li>الكتب الستة بنصوصها وأسانيدها</li><li>الرواة وتراجمهم وصيغ أسمائهم</li>
        <li>تصفح بالسند وتجميع الأسانيد بمعرّفات الرواة</li><li>شبكة الرواة</li>
        <li>بحث وتحقّق من حديث</li><li>بوابة مراجعة قبل النشر</li>
      </ul></div>
      <div class="card"><h3>جاي</h3><ul>
        <li>«معالم السنة النبوية» للشامي: ربط كل حديث بأصله في الكتب الستة والمسانيد — الربط فقط، لا نص الكتاب (كتاب معاصر ومحمي بحقوق)</li>
        <li>توقيت الصلاة وبوصلة القبلة وتنبيه الأذان — حساب محلي بدون تتبع، شغّال أوفلاين</li>
        <li>تثبيت الموقع كتطبيق (PWA) وقراءة أوفلاين</li>
        <li>متابعات وشواهد محسوبة من البيانات لو اتوفّرت</li>
      </ul></div>
    </div>`);
}

/* ---------------- review ---------------- */
export async function reviewPage({ app }) {
  const flags = openFlags();
  const all = S.flags;
  setTimeout(() => {
    const nameIn = app.querySelector("#rv-name");
    if (nameIn) {
      nameIn.value = localStorage.getItem("asanid.reviewer") || "";
      nameIn.addEventListener("change", () => localStorage.setItem("asanid.reviewer", nameIn.value.trim()));
    }
    const ex = app.querySelector("#rv-export");
    if (ex) ex.addEventListener("click", () => {
      const d = new Date();
      const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const blob = new Blob([JSON.stringify({ site: "asanid", exported: d.toISOString(), reviewer: localStorage.getItem("asanid.reviewer") || "", flags: S.flags }, null, 1)], { type: "application/json" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = `asanid-review-flags-${stamp}.json`; a.click();
      toast("اتصدّر الملف — ابعته للمراجعة");
    });
    const impBtn = app.querySelector("#rv-import-btn"), impFile = app.querySelector("#rv-import");
    if (impBtn && impFile) {
      impBtn.addEventListener("click", () => impFile.click());
      impFile.addEventListener("change", async () => {
        const f = impFile.files && impFile.files[0];
        if (!f) return;
        try {
          const data = JSON.parse(await f.text());
          const incoming = Array.isArray(data) ? data : (data.flags || []);
          let added = 0, merged = 0;
          for (const f2 of incoming) {
            if (!f2 || !f2.id) continue;
            const cur = S.flags.find(x => x.id === f2.id);
            if (!cur) { S.flags.push(f2); added++; }
            else if (cur.status !== "closed" && f2.status === "closed") { Object.assign(cur, f2); merged++; }
          }
          localStorage.setItem("asanid.flags", JSON.stringify(S.flags));
          toast(`اتضافت ${added} وقفة${merged ? ` واتقفلت ${merged}` : ""}`);
          window.dispatchEvent(new HashChangeEvent("hashchange"));
        } catch (e) { toast("الملف غير مقروء"); }
      });
    }
    app.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => {
      const id = b.dataset.close;
      const reason = prompt("سبب الإغلاق (تصحيح أو إزالة):");
      if (!reason) return;
      const f = S.flags.find(x => x.id === id);
      f.status = "closed"; f.closedAt = new Date().toISOString(); f.reason = reason;
      localStorage.setItem("asanid.flags", JSON.stringify(S.flags));
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }));
  });
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / المراجعة</div>
    <h1>بوابة المراجعة</h1>
    <p class="lead">صفحة داخلية للمتخصص: يتصفَّح الأسانيد والأقوال بمصادرها، ويعلّم على أي حديث أو حكم أو لقب راوٍ عنده وقفة. والنشر للعامة لا يحدث حتى تُغلق كل الوقفات.</p>
    <div class="card" style="margin-top:14px">
      <label class="small muted">اسم المراجع (بيتسجل مع كل وقفة)</label>
      <input id="rv-name" type="text" placeholder="اسمك" style="max-width:320px">
      <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
        <button class="btn" id="rv-export">تصدير الوقفات (JSON)</button>
        <button class="btn ghost" id="rv-import-btn">استورد وقفات</button>
        <input type="file" id="rv-import" accept="application/json,.json" hidden>
        <span class="chip">${ar(flags.length)} مفتوحة</span><span class="chip g">${ar(all.length - flags.length)} مقفولة</span>
      </div>
      <div class="note" style="margin-top:12px">
        <b>الوقفات محفوظة في هذا المتصفح فقط.</b> لما تخلص، اضغط «تصدير الوقفات» وابعت الملف. ولو راجعت من جهاز تاني، صدّر من هناك واستورد الملف هنا — الاستيراد بيدمج بالمعرّف من غير تكرار.
      </div>
      <p class="small muted" style="margin-top:10px">كل وقفة مربوطة بمعرّف الحديث أو الراوي، فتبقى ظاهرة بعد أي تعديل في الصفحة.</p>
    </div>
    <div class="section-head"><h2>الوقفات المفتوحة</h2></div>
    ${flags.length ? `<ul class="flaglist">${flags.map(f => `<li>
      <div><b>${({isnad:"في السند",grade:"في الحكم",name:"في اسم راوٍ",text:"في نص الحديث"})[f.kind] || esc(f.kind)}</b> — ${esc(f.note)}</div>
      <div class="flagmeta">${esc(f.owner || "مراجع")} · ${new Date(f.at).toLocaleString("ar-EG")} · <a href="${esc(f.page)}">مكانها في الصفحة</a> · ${esc(f.target)}</div>
      <button class="btn ghost small" data-close="${f.id}" style="margin-top:8px">إغلاق الوقفة</button></li>`).join("")}</ul>` : `<div class="note">لا توجد وقفات مفتوحة.</div>`}
    ${all.length - flags.length ? `<div class="section-head"><h2>مقفولة</h2></div><ul class="flaglist">${all.filter(f => f.status === "closed").map(f => `<li><div>${esc(f.note)}</div><div class="flagmeta">اتقفلت: ${esc(f.reason)} · ${new Date(f.closedAt).toLocaleString("ar-EG")}</div></li>`).join("")}</ul>` : ""}`);
}

/* ---------------- after render wiring ---------------- */
// بحث موحّد: نفس البحث على المصحف والأذكار والأسماء الحسنى
let __quran = null, __adhkar = null, __asma = null;
function nrm(s) {
  return String(s).replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/[^\u0621-\u064A\u0660-\u0669 ]+/g, " ").replace(/\s+/g, " ").trim();
}
async function otherHits(v) {
  const needle = nrm(v);
  if (needle.length < 3) return "";
  try {
    if (!__quran) __quran = await (await fetch("data/quran/quran.json")).json();
    if (!__adhkar) __adhkar = await (await fetch("data/adhkar_am_pm.json")).json();
    if (!__asma) __asma = await (await fetch("data/asma.json")).json();
  } catch (_) { return ""; }
  const ay = [];
  for (const s of __quran) {
    for (let i = 0; i < s.ayahs.length; i++) {
      if (nrm(s.ayahs[i]).includes(needle)) { ay.push({ s: s.n, name: s.name, a: i + 1, t: s.ayahs[i] }); if (ay.length >= 20) break; }
    }
    if (ay.length >= 20) break;
  }
  const dh = (__adhkar || []).filter(x => nrm(x.c || "").includes(needle) || nrm(x.f || "").includes(needle)).slice(0, 10);
  const nm = (__asma || []).filter(x => nrm(x.n || "").includes(needle) || nrm(x.m || "").includes(needle)).slice(0, 10);
  const blocks = [];
  if (ay.length) blocks.push(`<div class="section-head"><h2>آيات (${ar(ay.length)})</h2><a class="small" href="#/quran">المصحف</a></div>
    <div class="rowlist">${ay.map(x => `<a href="#/surah/${x.s}"><div class="r1 qhit-t">${esc(x.t.slice(0, 160))}…</div>
      <div class="r2">${esc(x.name)} · الآية ${ar(x.a)}</div></a>`).join("")}</div>`);
  if (dh.length) blocks.push(`<div class="section-head"><h2>أذكار (${ar(dh.length)})</h2><a class="small" href="#/adhkar-am-pm">أذكار الصباح والمساء</a></div>
    <div class="rowlist">${dh.map(x => `<a href="#/adhkar-am-pm"><div class="r1">${esc((x.c || "").slice(0, 140))}…</div>
      <div class="r2">${esc(x.s || "")}</div></a>`).join("")}</div>`);
  if (nm.length) blocks.push(`<div class="section-head"><h2>أسماء الله الحسنى (${ar(nm.length)})</h2><a class="small" href="#/asma">الأسماء</a></div>
    <div class="rowlist">${nm.map(x => `<a href="#/asma"><div class="r1">${esc(x.n || "")}</div><div class="r2">${esc((x.m || "").slice(0, 120))}</div></a>`).join("")}</div>`);
  return blocks.length ? blocks.join("") : `<div class="note">لا توجد نتائج في المصحف ولا الأذكار ولا الأسماء.</div>`;
}

function wireNetLevel(app) {
  const panel = app.querySelector("#net-panel"), seg = app.querySelector("#net-level");
  if (!panel || !seg) return;
  const apply = lv => {
    panel.classList.toggle("simple", lv !== "pro");
    seg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.level === lv));
  };
  apply(localStorage.getItem("asanid.netlevel") || "simple");
  seg.querySelectorAll("button").forEach(b => b.onclick = () => {
    localStorage.setItem("asanid.netlevel", b.dataset.level);
    apply(b.dataset.level);
  });
}

export async function afterRender({ parts, q, app }) {
  if (parts[0] === "network") wireNetLevel(app);
  const main = parts[0] || "";
  if (main === "" || main === "books") {
    const go = app.querySelector("#home-go");
    if (go) {
      const fire = () => { const v = app.querySelector("#home-q").value.trim(); if (v) location.hash = `#/search?q=${encodeURIComponent(v)}`; };
      go.addEventListener("click", fire);
      app.querySelector("#home-q").addEventListener("keydown", e => { if (e.key === "Enter") fire(); });
    }
  }
  if (main === "book") {
    const chips = app.querySelectorAll("#sec-chips .fchip");
    chips.forEach(ch => ch.addEventListener("click", () => {
      const s = ch.dataset.sec;
      location.hash = s ? `#/book/${parts[1]}?s=${s}` : `#/book/${parts[1]}`;
    }));
    const sel = app.querySelector("#sec-filter");
    if (sel) sel.addEventListener("change", () => {
      const key = parts[1];
      location.hash = sel.value ? `#/book/${key}?s=${sel.value}` : `#/book/${key}`;
    });
  }
  if (main === "chains") {
    const sel = app.querySelector("#chain-book");
    if (sel) sel.addEventListener("change", () => { location.hash = `#/chains?b=${sel.value}`; });
  }
  if (main === "narrators") {
    const idx = await personIndex();
    const chips = app.querySelectorAll("#cls-chips .fchip");
    chips.forEach(ch => ch.addEventListener("click", () => {
      chips.forEach(c => c.classList.remove("on")); ch.classList.add("on");
      const want = ch.dataset.cls;
      const ids = Object.entries(idx).filter(([, p]) => want === "" || String(p[5] || 0) === want)
        .sort((a, b) => b[1][3] - a[1][3]).slice(0, 40);
      app.querySelector("#nar-top").innerHTML = ids.map(([id, p]) =>
        `<a href="#/narrator/${id}"><div class="r1"><span class="narr n${p[5] || 0}">${esc(p[6] || shortName(p[0]))}</span></div>
         <div class="r2">${p[1] ? "ت " + ar(p[1]) + "هـ" : ""}، و${ar(p[3])} صلة</div></a>`).join("") || `<div class="note">لا توجد نتائج.</div>`;
    }));
    const input = app.querySelector("#nar-q"), res = app.querySelector("#nar-results");
    let t;
    input.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        const v = input.value.trim();
        if (!v) { res.innerHTML = ""; return; }
        const nv = v.replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
        const hits = Object.entries(idx).filter(([, p]) => p[0] && p[0].replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").includes(nv)).slice(0, 30);
        res.innerHTML = `<div class="section-head"><h2>نتائج (${ar(hits.length)})</h2></div><div class="rowlist">${hits.map(([id, p]) =>
          `<a href="#/narrator/${id}"><div class="r1"><span class="narr n${p[5] || 0}">${esc(p[6] || shortName(p[0]))}</span></div>
           <div class="r2">${p[1] ? "ت " + ar(p[1]) + "هـ" : ""}، و${ar(p[3])} صلة</div></a>`).join("")}</div>`;
      }, 140);
    });
  }
  if (main === "search") {
    const more = app.querySelector("#s-more");
    const input = app.querySelector("#s-q"), res = app.querySelector("#s-res"), bk = app.querySelector("#s-book");
    const run = async () => {
      const v = input.value.trim(); if (!v) return;
      res.innerHTML = `<p class="muted">جارٍ البحث…</p>`;
      const hits = await searchDocs(v, 40);
      const idx = await personIndex();
      const filtered = bk.value ? hits.filter(h => h.book === bk.value) : hits;
      res.innerHTML = `<p class="small muted">${ar(filtered.length)} نتيجة</p>` + (filtered.length ? `<div class="rowlist">${filtered.map(h => {
        const b = bookByKey(h.book);
        return `<a href="#/hadith/${h.book}/${h.idx + 1}"><div class="r1"><span class="numtag">${ar(h.idx + 1)}</span>${esc(b.name)}</div></a>`;
      }).join("")}</div>` : `<div class="note">لا توجد نتائج.</div>`);
      // fill snippets from chunks
      for (const h of filtered) {
        const rec = await hadithRecord(h.book, String(h.idx + 1));
        const a = res.querySelector(`a[href="#/hadith/${h.book}/${h.idx + 1}"] .r1`);
        if (rec && a) a.innerHTML = `<span class="numtag">${ar(h.idx + 1)}</span>${esc(rec.item.t.slice(0, 150))}… <span class="small muted">${esc(bk.value ? "" : bookByKey(h.book).name)}</span>`;
      }
    };
    const runAll = async () => {
      await run();
      if (more) { more.innerHTML = `<p class="small muted">جارٍ البحث في المصحف والأذكار والأسماء…</p>`; more.innerHTML = await otherHits(input.value.trim()); }
    };
    app.querySelector("#s-go").addEventListener("click", runAll);
    input.addEventListener("keydown", e => { if (e.key === "Enter") runAll(); });
    if (q.get("q")) { input.value = q.get("q"); runAll(); }
  }
  if (main === "verify") {
    const ta = app.querySelector("#v-text"), res = app.querySelector("#v-res");
    const run = async () => {
      const v = ta.value.trim(); if (v.length < 8) { res.innerHTML = `<div class="note">اكتب نصًا أطول شوية.</div>`; return; }
      res.innerHTML = `<p class="muted">جارٍ البحث…</p>`;
      const hits = await searchDocs(v, 8);
      if (!hits.length) { res.innerHTML = `<div class="note">ما لقيتش نصًا قريب. جرّب كلمات أقل أو أوضح.</div>`; return; }
      let html = "";
      for (const h of hits) {
        const rec = await hadithRecord(h.book, String(h.idx + 1));
        if (!rec) continue;
        html += `<div class="chain"><div class="chain-head"><span class="cn">${esc(bookByKey(h.book).name)} — حديث ${ar(h.idx + 1)}</span>
          <a class="small" href="#/hadith/${h.book}/${h.idx + 1}">افتح الصفحة</a></div>
          <div style="font-size:17.5px;line-height:2">${esc(rec.item.t.slice(0, 400))}${rec.item.t.length > 400 ? "…" : ""}</div></div>`;
      }
      res.innerHTML = html;
    };
    app.querySelector("#v-go").addEventListener("click", run);
  }
  if (main === "network") { drawRadialGraph(app, { parts, q }); }
  if (main === "quiz") { nextQuestion(app); app.querySelector("#q-next").addEventListener("click", () => nextQuestion(app)); }
}

/* ---------------- quiz engine ---------------- */
let QN = 0;
async function nextQuestion(app) {
  const m = meta();
  const b = m.books[Math.floor(Math.random() * m.books.length)];
  const rec = await hadithRecord(b.key, String(1 + Math.floor(Math.random() * b.count)));
  const idx = await personIndex();
  const box = app.querySelector("#quiz");
  if (!rec || !rec.chains.length) return nextQuestion(app);
  const chain = rec.chains[0];
  const links = chain.l || [];
  const targets = links.map((l, i) => i).filter(i => links[i][1]);
  if (!targets.length) return nextQuestion(app);
  const ti = targets[Math.floor(Math.random() * targets.length)];
  const right = links[ti][1];
  const others = Object.keys(idx).filter(id => +id !== right && (idx[id][5] || 0) === (idx[right][5] || 0));
  const opts = [right, ...others.sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5);
  QN++;
  box.innerHTML = `<div class="card">
    <p class="small muted">سؤال ${ar(QN)} — من ${esc(b.name)}، حديث ${ar(rec.item.n)}</p>
    <div class="chain-flow" style="font-size:18px">${links.map((l, i) =>
      i === ti ? `<span class="badge warn">؟</span>` : narrSpan(idx, l[1], l[0], l[3])).join(" ")}</div>
    <p style="margin-top:12px">مَن الراوي في الموضع المعلَّم؟</p>
    <div style="display:grid;gap:8px">${opts.map(id => `<button class="btn opt" data-id="${id}">${esc(shortName(idx[id][0]))}</button>`).join("")}</div>
    <p id="q-fb" class="small" style="margin-top:10px"></p></div>`;
  box.querySelectorAll(".opt").forEach(btn => btn.addEventListener("click", () => {
    const ok = +btn.dataset.id === right;
    box.querySelector("#q-fb").innerHTML = ok ? `<span style="color:var(--n1)">صح — ${esc(shortName(idx[right][0]))}</span>`
      : `<span style="color:var(--n5)">لأ — الصح ${esc(shortName(idx[right][0]))}</span> · <a href="#/hadith/${b.key}/${rec.item.n}">اعرض الحديث</a>`;
    box.querySelectorAll(".opt").forEach(x => x.disabled = true);
  }));
}
