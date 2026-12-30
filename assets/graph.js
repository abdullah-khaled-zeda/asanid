// أسانيد — the narrator network drawn as concentric generations around the Prophet ﷺ.
// Angles come from the data (a narrator sits beside his teacher), computed once in net_layout.json.
import { getJSON, personIndex, ar } from "./app.js";

export const BANDS = [
  { id: 1, name: "الصحابة", color: "#d9a84e" },
  { id: 2, name: "التابعون", color: "#4fae8c" },
  { id: 3, name: "أتباع التابعين", color: "#5f93d8" },
  { id: 4, name: "من بعدهم", color: "#a98bd8" },
  { id: 5, name: "غير محددة الطبقة", color: "#8b857a" }
];
const R_RATIO = { 1: 0.30, 2: 0.50, 3: 0.68, 4: 0.84, 5: 0.93 };
const BOOKS = ["البخاري", "مسلم", "أبو داود", "الترمذي", "النسائي", "ابن ماجه"];
const BOOK_IDS = ["bukhari", "muslim", "abudawud", "tirmidhi", "nasai", "ibnmajah"];

export async function drawRadialGraph(app, opts) {
  const canvas = app.querySelector("#graph");
  if (!canvas) return;
  const [net, idx, layout, stats, narrByBook] = await Promise.all([
    getJSON("network.json"), personIndex(), getJSON("net_layout.json"), getJSON("netstats.json"),
    getJSON("narrators_by_book.json").catch(() => ({}))
  ]);
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // nodes
  const nodes = [];
  for (const pid in layout) {
    const [ang, band, par] = layout[pid];
    nodes.push({ pid: +pid, ang, band, par });
  }
  const byId = new Map(nodes.map(n => [n.pid, n]));
  const deg = new Map();
  for (const [a, b, w] of net) {
    deg.set(a, (deg.get(a) || 0) + w); deg.set(b, (deg.get(b) || 0) + w);
  }
  const maxDeg = Math.max(...deg.values());

  const state = {
    visible: new Set([1, 2, 3, 4, 5]),       // bands currently drawn
    zoom: 1, ox: 0, oy: 0,
    hover: null, selected: null,
    book: "", cls: "", mode: "narrators", query: "",
    showBooks: true
  };

  const W = () => canvas.clientWidth, H = () => canvas.clientHeight;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  const onResize = () => { if (resize()) draw(); };
  window.addEventListener("resize", onResize);
  if (window.ResizeObserver) new ResizeObserver(onResize).observe(canvas);

  const size = () => {
    const r = canvas.getBoundingClientRect();
    return { w: Math.round(r.width) || 1, h: Math.round(r.height) || 1 };
  };
  const R = () => Math.min(size().w, size().h) / 2 - (size().w < 520 ? 44 : 22);
  const CX = () => size().w / 2 + state.ox, CY = () => size().h / 2 + state.oy;

  function pos(n) {
    const r = R_RATIO[n.band] * R() * state.zoom;
    const a = n.ang;
    return [CX() + Math.cos(a) * r, CY() + Math.sin(a) * r];
  }

  function bandColor(b) { return (BANDS.find(x => x.id === b) || BANDS[4]).color; }

  // each book label sits at the mean angle of that book's own narrators;
  // the six books share most narrators, so the angles bunch and labels are
  // staggered outward instead of being pushed away from the data.
  function bookAngles() {
    const raw = BOOK_IDS.map(bid => {
      let sx = 0, sy = 0, n = 0;
      for (const pid of (narrByBook[bid] || [])) {
        const nd = byId.get(+pid);
        if (!nd) continue;
        sx += Math.cos(nd.ang); sy += Math.sin(nd.ang); n++;
      }
      return n ? Math.atan2(sy / n, sx / n) : null;
    });
    raw.forEach((a, i) => { if (a === null) raw[i] = -Math.PI / 2 + (2 * Math.PI * i) / BOOKS.length; });
    const order = raw.map((a, i) => [a, i]).sort((p, q) => p[0] - q[0]);
    const out = new Array(raw.length);
    let run = 0;
    for (let k = 0; k < order.length; k++) {
      if (k > 0 && order[k][0] - order[k - 1][0] < 0.30) run++; else run = 0;
      out[order[k][1]] = { a: order[k][0], dr: (run % 3) * 30 };
    }
    return out;
  }

  function draw() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width), h = Math.round(rect.height);
    if (!w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // rings
    ctx.strokeStyle = "rgba(217,168,78,.10)";
    ctx.lineWidth = 1;
    for (const b of BANDS) {
      if (!state.visible.has(b.id)) continue;
      ctx.beginPath();
      ctx.arc(CX(), CY(), R_RATIO[b.id] * R() * state.zoom, 0, 6.2832);
      ctx.stroke();
    }
    // generation rings drawn as continuous arcs between neighbouring narrators
    for (const b of BANDS) {
      if (!state.visible.has(b.id)) continue;
      const angs = nodes.filter(n => n.band === b.id).map(n => n.ang).sort((x, y) => x - y);
      if (angs.length < 2) continue;
      const rr = R_RATIO[b.id] * R() * state.zoom;
      ctx.strokeStyle = b.color + "33"; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < angs.length; i++) {
        const a1 = angs[i], a2 = i + 1 < angs.length ? angs[i + 1] : angs[0] + 6.2832;
        ctx.moveTo(CX() + Math.cos(a1) * rr, CY() + Math.sin(a1) * rr);
        ctx.arc(CX(), CY(), rr, a1, a2);
      }
      ctx.stroke();
    }
    // edges: faint by default, lit only around the hovered or selected narrator
    const focus = state.selected || state.hover;
    const near = new Set();
    if (focus) {
      near.add(focus);
      for (const n of nodes) {
        if (n.pid === focus && n.par) near.add(n.par);
        if (n.par === focus) near.add(n.pid);
      }
    }
    ctx.lineWidth = 0.35;
    ctx.strokeStyle = "rgba(220,215,200,.055)";
    ctx.beginPath();
    for (const n of nodes) {
      if (!n.par || !state.visible.has(n.band) || near.has(n.pid)) continue;
      const A = byId.get(n.pid), B = byId.get(n.par);
      if (!A) continue;
      const [x1, y1] = pos(A);
      const [x2, y2] = B ? pos(B) : [CX(), CY()];
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    if (focus) {
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(240,222,178,.55)";
      ctx.beginPath();
      for (const n of nodes) {
        if (!n.par || !state.visible.has(n.band) || !near.has(n.pid)) continue;
        const A = byId.get(n.pid), B = byId.get(n.par);
        if (!A) continue;
        const [x1, y1] = pos(A);
        const [x2, y2] = B ? pos(B) : [CX(), CY()];
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      }
      ctx.stroke();
    }

    // centre: the Prophet ﷺ
    const cx = CX(), cy = CY();
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
    g.addColorStop(0, "rgba(217,168,78,.55)"); g.addColorStop(1, "rgba(217,168,78,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 26, 0, 6.2832); ctx.fill();
    ctx.fillStyle = "#f3e2b8"; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 6.2832); ctx.fill();
    ctx.fillStyle = "#f3e2b8"; ctx.font = "13px 'Noto Naskh Arabic', sans-serif"; ctx.textAlign = "center";
    ctx.fillText("النبي ﷺ", cx, cy - 14);

    // nodes
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const p = idx[String(n.pid)];
      if (!p) continue;
      const [x, y] = pos(n);
      const d = deg.get(n.pid) || 0;
      const r = 2 + Math.sqrt(d / maxDeg) * 6;
      const dim = (state.cls && String(p[5] || 0) !== state.cls) ||
                  (state.book && !state.bookSet.has(n.pid));
      ctx.globalAlpha = dim ? 0.12 : (state.mode === "top" && d < maxDeg * 0.12 ? 0.25 : 0.95);
      ctx.fillStyle = bandColor(n.band);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
      if (state.selected === n.pid || state.hover === n.pid) {
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 6.2832); ctx.stroke();
        ctx.fillStyle = "#f7f3ea"; ctx.font = "12px 'Noto Naskh Arabic', sans-serif"; ctx.textAlign = "center";
        ctx.fillText(p[6] || "", x, y - r - 6);
      }
    }

    // books on the rim
    if (state.showBooks) {
      const rBase = R_RATIO[5] * R() * state.zoom;
      const rr = rBase + (w < 520 ? Math.max(10, R() * 0.04) : Math.max(16, R() * 0.07));
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      bookAngles().forEach((bA, i) => {
        const name = BOOKS[i], a = bA.a;
        const r2 = rr + bA.dr * (w < 520 ? 0.72 : 1);
        const x = CX() + Math.cos(a) * r2, y = CY() + Math.sin(a) * r2;
        ctx.strokeStyle = "rgba(217,168,78,.45)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(CX() + Math.cos(a) * (rBase + 2), CY() + Math.sin(a) * (rBase + 2));
        ctx.lineTo(CX() + Math.cos(a) * (r2 - 10), CY() + Math.sin(a) * (r2 - 10)); ctx.stroke();
        ctx.fillStyle = "#f3e2b8"; ctx.font = "13px 'Noto Naskh Arabic', sans-serif";
        ctx.fillText(name, x, y);
      });
      ctx.textBaseline = "alphabetic";
    }

    if (false) canvas.setAttribute("data-dbg", `w=${w} h=${h} R=${R().toFixed(0)} cx=${CX().toFixed(0)} cy=${CY().toFixed(0)} z=${state.zoom} n=${nodes.length} vis=${[...state.visible].join(",")}`);
    const hint = app.querySelector("#net-hint");
    if (hint) {
      const shown = nodes.filter(n => state.visible.has(n.band)).length;
      hint.textContent = w < 520
        ? `${ar(shown)} راويًا · ${ar(net.length)} صلة في البيانات`
        : `${ar(shown)} راويًا ظاهرًا و${ar(net.length)} صلة في البيانات. قرّب بعجلة الفأرة، واسحب للتحريك، واضغط على أي راوٍ.`;
    }
  }

  // ----- interactions -----
  let dragging = false, last = null;
  canvas.addEventListener("pointerdown", e => { dragging = true; last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointerup", e => {
    if (dragging && last && Math.abs(e.clientX - last[0]) < 3 && Math.abs(e.clientY - last[1]) < 3) pick(e);
    dragging = false; last = null;
  });
  canvas.addEventListener("pointermove", e => {
    if (dragging && last) {
      state.ox += e.clientX - last[0]; state.oy += e.clientY - last[1];
      last = [e.clientX, e.clientY]; draw(); return;
    }
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let best = null, bd = 10;
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const [x, y] = pos(n);
      const d = Math.hypot(x - mx, y - my);
      if (d < bd) { bd = d; best = n.pid; }
    }
    if (best !== state.hover) { state.hover = best; draw(); }
  });
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    state.zoom = Math.min(6, Math.max(0.5, state.zoom * (e.deltaY < 0 ? 1.12 : 0.89)));
    draw();
  }, { passive: false });

  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let best = null, bd = 12;
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const [x, y] = pos(n);
      const d = Math.hypot(x - mx, y - my);
      if (d < bd) { bd = d; best = n; }
    }
    if (best) { state.selected = best.pid; draw(); location.hash = `#/narrator/${best.pid}`; }
  }

  // ----- controls -----
  app.querySelector("#zoom-in").onclick = () => { state.zoom = Math.min(6, state.zoom * 1.25); draw(); };
  app.querySelector("#zoom-out").onclick = () => { state.zoom = Math.max(0.5, state.zoom / 1.25); draw(); };
  app.querySelector("#zoom-all").onclick = () => {
    state.visible = new Set([1, 2, 3, 4, 5]); state.zoom = 1; state.ox = 0; state.oy = 0; draw(); syncBands();
  };
  app.querySelector("#net-next").onclick = () => {
    const next = [1, 2, 3, 4, 5].find(b => !state.visible.has(b));
    if (next) { state.visible.add(next); draw(); syncBands(); }
  };
  app.querySelectorAll("[data-band]").forEach(el => el.onclick = () => {
    const b = +el.dataset.band;
    if (state.visible.has(b)) state.visible.delete(b); else state.visible.add(b);
    draw(); syncBands();
  });
  function syncBands() {
    app.querySelectorAll("[data-band]").forEach(el => {
      el.classList.toggle("off", !state.visible.has(+el.dataset.band));
    });
    const all = [1, 2, 3, 4, 5].every(b => state.visible.has(b));
    const nb = app.querySelector("#net-next");
    if (nb) nb.disabled = all;
  }

  // ----- panel -----
  const search = app.querySelector("#net-search");
  search.addEventListener("input", () => {
    const v = search.value.trim();
    const box = app.querySelector("#net-results");
    if (!v) { box.innerHTML = ""; return; }
    const hits = Object.entries(idx).filter(([, p]) => p[0] && p[0].includes(v)).slice(0, 12);
    box.innerHTML = hits.map(([pid, p]) =>
      `<a href="#/narrator/${pid}"><b style="color:${bandColor(byId.get(+pid) ? byId.get(+pid).band : 5)}">${p[6] || p[0]}</b>
       <span class="small muted">${p[1] ? "ت " + ar(p[1]) + "هـ" : ""}</span></a>`).join("");
  });

  app.querySelectorAll("[data-mode]").forEach(el => el.onclick = () => {
    state.mode = el.dataset.mode;
    app.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === el));
    draw();
  });
  const clsSel = app.querySelector("#net-cls");
  if (clsSel) clsSel.onchange = () => { state.cls = clsSel.value; draw(); };
  const bookSel = app.querySelector("#net-book");
  let byBook = null;
  if (bookSel) bookSel.onchange = async () => {
    state.book = bookSel.value;
    if (state.book && !byBook) byBook = await getJSON("narrators_by_book.json");
    state.bookSet = new Set(state.book ? (byBook[state.book] || []) : []);
    draw();
  };

  // numbers
  const num = app.querySelector("#net-numbers");
  if (num) {
    num.innerHTML = [
      ["نسبة الأسانيد المسندة للنبي ﷺ", stats.pctToProphet + "٪", `من ${ar(stats.chains)} سندًا`],
      ["عدد الصحابة", ar(stats.sahaba), "طبقة أولى في التقريب"],
      ["متوسط الرواة في السند", String(stats.avgChainLen).replace(".", "٫"), "راوٍ لكل سند في المتوسط"],
      ["إجمالي الرواة والصلات", `${ar(stats.narrators)} / ${ar(stats.edges)}`, "راوٍ / صلة شيخ وتلميذ"]
    ].map(([t, v, s]) => `<div class="num"><span>${t}</span><b>${v}</b><i>${s}</i></div>`).join("");
  }

  // cards
  const cards = app.querySelector("#net-cards");
  if (cards) {
    const C = stats.cards;
    const card = (title, item, note) => `<a class="ncard" href="#/narrator/${item.pid}">
      <span class="ncard-t">${title}</span><b>${item.name}</b><span class="ncard-n">${ar(item.n)}</span>
      <span class="ncard-s">${note}</span></a>`;
    cards.innerHTML =
      card("أكثر الصحابة رواية", C.topSahaba[0], "موضعًا في الأسانيد") +
      card("أكثر الرواة بعدهم", C.topAfter[0], "موضعًا في الأسانيد") +
      card("أكثرهم تلميذًا", C.topTeachers[0], "تلميذًا يروي عنه") +
      card("أكثرهم شيخًا", C.topStudents[0], "شيخًا يروي عنه");
  }

  // legend
  const lg = app.querySelector("#net-legend");
  if (lg) {
    lg.innerHTML = BANDS.map(b => `<button class="lrow" data-band="${b.id}">
      <span class="swatch" style="background:${b.color}"></span>${b.name}</button>`).join("") +
      `<div class="lrow"><span class="swatch" style="background:rgba(220,215,200,.5)"></span>الصلات (شيخ ← تلميذ)</div>
       <div class="lrow"><span class="swatch" style="background:#f3e2b8"></span>الكتب الستة على الطرف</div>`;
  }
  // rebind band toggles after legend render
  app.querySelectorAll("[data-band]").forEach(el => el.onclick = () => {
    const b = +el.dataset.band;
    if (state.visible.has(b)) state.visible.delete(b); else state.visible.add(b);
    draw(); syncBands();
  });
  syncBands();
  requestAnimationFrame(() => { resize(); draw(); });
  setTimeout(() => { resize(); draw(); }, 120);
  return () => window.removeEventListener("resize", onResize);
}
