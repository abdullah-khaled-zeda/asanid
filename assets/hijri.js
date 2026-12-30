// التقويم الهجري — تحويل حسابي (التقويم الجدولي، دورة ٣٠ سنة) ومناسبات محسوبة من التاريخ الهجري.
// مفيش تواريخ محفوظة باليد: كل تاريخ هنا محسوب من الخوارزمية، والصفحة بتقول إن التأكيد بالرؤية.
const W = inner => `<div class="wrap">${inner}</div>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const EPOCH = 1948440;                       // JDN of 1 Muharram 1 AH in the tabular calendar
const MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
  "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

function gToJDN(y, m, d) {
  const a = Math.floor((14 - m) / 12), y2 = y + 4800 - a, m2 = m + 12 * a - 3;
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) -
    Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
}
function jdnToG(j) {
  const a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
  const d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
  return [100 * b + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10), e - Math.floor((153 * m + 2) / 5) + 1];
}
function iToJDN(y, m, d) { return d + Math.ceil(29.5 * (m - 1)) + (y - 1) * 354 + Math.floor((3 + 11 * y) / 30) + EPOCH - 1; }
function jdnToI(j) {
  const y = Math.floor((30 * (j - EPOCH) + 10646) / 10631);
  const m = Math.min(12, Math.ceil((j - (29 + iToJDN(y, 1, 1))) / 29.5) + 1);
  return [y, m, j - iToJDN(y, m, 1) + 1];
}
const pad = n => String(n).padStart(2, "0");
const gStr = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const hStr = (y, m, d) => `${d} ${MONTHS[m - 1]} ${y}هـ`;
const todayJDN = () => { const t = new Date(); return gToJDN(t.getFullYear(), t.getMonth() + 1, t.getDate()); };
const daysBetween = (a, b) => Math.round(b - a);

// المناسبات: تاريخها الهجري ثابت، والتحويل هو اللي بيتغيّر
const OCCASIONS = [
  [1, 1, "رأس السنة الهجرية", "أول يوم في السنة الهجرية."],
  [1, 10, "عاشوراء", "اليوم العاشر من محرم."],
  [9, 1, "بداية رمضان", "أول يوم من شهر رمضان."],
  [9, 27, "ليلة القدر (الأرجح عند كثير من العلماء)", "ليلة السابعة والعشرين من رمضان، وهو القول الراجح عند كثير من أهل العلم؛ وهي في العشر الأواخر."],
  [10, 1, "عيد الفطر", "أول يوم من شوال."],
  [12, 9, "يوم عرفة", "التاسع من ذي الحجة."],
  [12, 10, "عيد الأضحى", "العاشر من ذي الحجة."]
];

function nextOccasions(tj) {
  const [hy] = jdnToI(tj);
  return OCCASIONS.map(([m, d, name, note]) => {
    let j = iToJDN(hy, m, d);
    if (j < tj) j = iToJDN(hy + 1, m, d);
    const [y, mm, dd] = jdnToI(j);
    const [gy, gm, gd] = jdnToG(j);
    return { name, note, j, hy: y, hm: mm, hd: dd, gy, gm, gd, days: daysBetween(tj, j) };
  }).sort((a, b) => a.j - b.j);
}

export async function hijriPage({ app }) {
  const tj = todayJDN();
  const [hy, hm, hd] = jdnToI(tj);
  const [gy, gm, gd] = jdnToG(tj);
  const wd = DAYS[new Date(gy, gm - 1, gd).getDay()];
  const occ = nextOccasions(tj);
  const next = occ[0];
  const rows = occ.map(o => `<div class="occ">
      <span class="occ-days"><b>${o.days === 0 ? "اليوم" : o.days}</b><span>${o.days === 0 ? "" : "يوم"}</span></span>
      <span class="occ-main"><b>${esc(o.name)}</b><span class="small muted">${hStr(o.hy, o.hm, o.hd)} · ${gStr(o.gy, o.gm, o.gd)}</span></span>
    </div>`).join("");
  return W(`
    <div class="crumbs"><a href="#/">الرئيسية</a> / التقويم الهجري</div>
    <h1>التقويم الهجري والمناسبات</h1>
    <p class="lead">النهارده ${wd} ${gStr(gy, gm, gd)} ميلاديًا، و${hStr(hy, hm, hd)} هجريًا. والمناسبات تحت محسوبة من التاريخ الهجري، والتحويل بيتم بالحساب في المتصفح.</p>
    <div class="note">التواريخ هنا <b>حسابية</b> بالتقويم الجدولي (دورة ٣٠ سنة)، وقد تفترق يومًا واحدًا عن تقويم أم القرى أو عن الرؤية الشرعية. والمعتمد شرعًا هو ثبوت الشهر بالرؤية، فاعتبرها تقديرًا للتنظيم لا إعلانًا رسميًا.</div>

    <div class="grid two" style="margin-top:16px">
      <div class="card">
        <h3>ميلادي ← هجري</h3>
        <input id="hz-g" type="date" value="${gStr(gy, gm, gd)}" style="width:100%">
        <p id="hz-g-out" class="hz-out">—</p>
      </div>
      <div class="card">
        <h3>هجري ← ميلادي</h3>
        <div class="hz-row">
          <input id="hz-hd" type="number" min="1" max="30" value="${hd}" inputmode="numeric">
          <select id="hz-hm">${MONTHS.map((m, i) => `<option value="${i + 1}"${i + 1 === hm ? " selected" : ""}>${m}</option>`).join("")}</select>
          <input id="hz-hy" type="number" min="1" max="1600" value="${hy}" inputmode="numeric">
        </div>
        <p id="hz-h-out" class="hz-out">—</p>
      </div>
    </div>

    <div class="section-head"><h2>المناسبات الجاية</h2><span class="small muted">${esc(next.name)} بعد ${next.days} يوم</span></div>
    <div class="occs">${rows}</div>

    <p class="small muted" style="margin-top:18px">طريقة الحساب: التقويم الهجري الجدولي (سنة قمرية ٣٥٤ يومًا ودورة ٣٠ سنة، كما في الخوارزميات المعروفة لتحويل التقويم). ولا يوجد تاريخ مكتوب يدويًا في الصفحة، ولا تخمين: كل سطر محسوب، ولو خالف الحساب الرؤية فالمعتمد الرؤية.</p>`);
}

export function wireHijri(app) {
  const g = app.querySelector("#hz-g"), hd = app.querySelector("#hz-hd"), hm = app.querySelector("#hz-hm"), hy = app.querySelector("#hz-hy");
  const go = app.querySelector("#hz-g-out"), ho = app.querySelector("#hz-h-out");
  if (!g || !hd) return;
  const gToH = () => {
    const [y, m, d] = (g.value || "").split("-").map(Number);
    if (!y || !m || !d) { go.textContent = "اختار تاريخًا."; return; }
    const [a, b, c] = jdnToI(gToJDN(y, m, d));
    const day = DAYS[new Date(y, m - 1, d).getDay()];
    go.textContent = `${day} ${hStr(a, b, c)}  (${gStr(y, m, d)})`;
  };
  const hToG = () => {
    const y = +hy.value, m = +hm.value, d = +hd.value;
    if (!y || !m || !d || d < 1 || d > 30) { ho.textContent = "اكتب يومًا من ١ إلى ٣٠."; return; }
    const [a, b, c] = jdnToG(iToJDN(y, m, d));
    const day = DAYS[new Date(a, b - 1, c).getDay()];
    ho.textContent = `${day} ${gStr(a, b, c)} ميلاديًا  (${hStr(y, m, d)})`;
  };
  g.onchange = gToH; hd.oninput = hToG; hm.onchange = hToG; hy.oninput = hToG;
  gToH(); hToG();
}
