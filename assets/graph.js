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

let saved = null;   // graph state survives a route change (open a narrator, press back)

export async function drawRadialGraph(app, opts) {
  const canvas = app.querySelector("#graph");
  if (!canvas) return;
  const [net, idx, layout, stats] = await Promise.all([
    getJSON("network.json"), personIndex(), getJSON("net_layout.json"), getJSON("netstats.json"),
  ]);
  const ctx = canvas.getContext("2d");
  window.__asanidNet = () => ({ nodes, pos, canvas, state });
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
  const bandAngles = {};
  for (const n of nodes) (bandAngles[n.band] || (bandAngles[n.band] = [])).push(n.ang);
  for (const k in bandAngles) bandAngles[k].sort((x, y) => x - y);
  const tCount = new Map(), sCount = new Map();
  const teacherOf = new Map(), studentOf = new Map();   // pid -> [[otherPid, weight], ...]
  for (const [a, b, w] of net) {
    if (!studentOf.has(a)) studentOf.set(a, []);
    studentOf.get(a).push([b, w]);
    if (!teacherOf.has(b)) teacherOf.set(b, []);
    teacherOf.get(b).push([a, w]);
  }
  for (const [a, b, w] of net) {
    tCount.set(a, (tCount.get(a) || 0) + 1);
    sCount.set(b, (sCount.get(b) || 0) + 1);
  }

  const state = {
    visible: new Set([1, 2, 3, 4, 5]),       // bands currently drawn
    zoom: 1, ox: 0, oy: 0,
    hover: null, selected: null,
    book: "", cls: "", mode: "narrators", query: "",
    showBooks: true, bookHits: [], lastBand: 5
  };
  if (saved) {
    state.zoom = saved.zoom; state.ox = saved.ox; state.oy = saved.oy;
    state.selected = saved.selected; state.lastBand = saved.lastBand;
    state.book = saved.book || ""; state.visible = new Set(saved.visible || [1, 2, 3, 4, 5]);
  }

  const W = () => canvas.clientWidth, H = () => canvas.clientHeight;
  // geometry is read once per draw: calling getBoundingClientRect per node forced
  // a layout on every point and made every redraw take a couple of hundred ms
  const GEO = { w: 1, h: 1, R: 1 };
  function syncGeo() {
    const r = canvas.getBoundingClientRect();
    const w = Math.round(r.width) || 1, h = Math.round(r.height) || 1;
    GEO.w = w; GEO.h = h;
    GEO.R = Math.min(w, h) / 2 - (w < 520 ? 44 : 22);
    return GEO;
  }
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

  const R = () => GEO.R;
  const CX = () => GEO.w / 2 + state.ox, CY = () => GEO.h / 2 + state.oy;

  function pos(n) {
    const r = R_RATIO[n.band] * R() * state.zoom;
    const a = n.ang;
    return [CX() + Math.cos(a) * r, CY() + Math.sin(a) * r];
  }

  function bandColor(b) { return (BANDS.find(x => x.id === b) || BANDS[4]).color; }

  // the six books are marks on the rim, not data: even 60° apart, each with a short tick.
  function bookAngles() {
    return BOOKS.map((_, i) => ({ a: -Math.PI / 2 + (2 * Math.PI * i) / BOOKS.length, dr: 0 }));
  }

  function draw() {
    saved = { zoom: state.zoom, ox: state.ox, oy: state.oy, selected: state.selected,
              lastBand: state.lastBand, book: state.book, visible: [...state.visible] };
    const { w, h } = syncGeo();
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
      const angs = bandAngles[b.id] || [];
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

    // nodes: one path per generation and opacity, so a few thousand dots cost a few fills
    const groups = new Map();
    let hot = null, hotR = 0;
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const p = idx[String(n.pid)];
      if (!p) continue;
      const [x, y] = pos(n);
      const d = deg.get(n.pid) || 0;
      const r = 2 + Math.sqrt(d / maxDeg) * 6;
      const dim = (state.cls && String(p[5] || 0) !== state.cls) ||
                  (state.book && !state.bookSet.has(n.pid));
      const a = dim ? 0.12 : (state.mode === "top" && d < maxDeg * 0.12 ? 0.25 : 0.95);
      const key = n.band + "|" + a;
      let arr = groups.get(key);
      if (!arr) groups.set(key, arr = []);
      arr.push(x, y, r);
      if (state.selected === n.pid || state.hover === n.pid) { hot = [x, y]; hotR = r; }
    }
    for (const [key, arr] of groups) {
      const bar = key.indexOf("|");
      ctx.globalAlpha = +key.slice(bar + 1);
      ctx.fillStyle = bandColor(+key.slice(0, bar));
      ctx.beginPath();
      for (let i = 0; i < arr.length; i += 3) {
        ctx.moveTo(arr[i] + arr[i + 2], arr[i + 1]);
        ctx.arc(arr[i], arr[i + 1], arr[i + 2], 0, 6.2832);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (hot) {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(hot[0], hot[1], hotR + 3, 0, 6.2832); ctx.stroke();
    }

    // books on the rim (drawn before the names so the names avoid them)
    let bookBoxes = [];
    if (state.showBooks) {
      const rBase = R_RATIO[5] * R() * state.zoom;
      const rr = rBase + (w < 520 ? Math.max(14, R() * 0.05) : Math.max(16, R() * 0.07));
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const hits = [];
      bookAngles().forEach((bA, i) => {
        const name = BOOKS[i], a = bA.a;
        const r2 = rr + bA.dr;
        const x = CX() + Math.cos(a) * r2, y = CY() + Math.sin(a) * r2;
        ctx.strokeStyle = "rgba(217,168,78,.45)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(CX() + Math.cos(a) * (rBase + 2), CY() + Math.sin(a) * (rBase + 2));
        ctx.lineTo(CX() + Math.cos(a) * (r2 - 10), CY() + Math.sin(a) * (r2 - 10)); ctx.stroke();
        ctx.fillStyle = "#f3e2b8"; ctx.font = "13px 'Noto Naskh Arabic', sans-serif";
        ctx.fillText(name, x, y);
        const bm = ctx.measureText(name);
        const bw = bm.width, bh = 13 * 1.4;
        bookBoxes.push({ x: x - bw / 2 - 4, y: y - bh / 2 - 3, w: bw + 8, h: bh + 6 });
        hits.push({ i, x, y });
      });
      ctx.textBaseline = "alphabetic";
      state.bookHits = hits;
    }

    // narrator names, drawn on the graph itself
    drawLabels(w, h, bookBoxes);

    if (false) canvas.setAttribute("data-dbg", `w=${w} h=${h} R=${R().toFixed(0)} cx=${CX().toFixed(0)} cy=${CY().toFixed(0)} z=${state.zoom} n=${nodes.length} vis=${[...state.visible].join(",")}`);
    const hint = app.querySelector("#net-hint");
    if (hint) {
      const shown = nodes.filter(n => state.visible.has(n.band)).length;
      hint.textContent = w < 520
        ? `${ar(shown)} راويًا · ${ar(net.length)} صلة · اضغط على أي راوٍ`
        : `${ar(shown)} راويًا ظاهرًا و${ar(net.length)} صلة في البيانات. اضغط على أي راوٍ أو اسم كتاب، وقرّب بعجلة الفأرة أو بإصبعين.`;
    }
  }

  // ----- names on the graph -----
  // a few entries in the source are recorded only as a relation ("أبيه", "جده"),
  // so the label falls back to the first words of the full recorded name
  const RELATION = new Set(["أبيه", "أبي", "جده", "جده.", "ابنه", "عمه", "أمه", "جدهـ"]);
  function labelOf(p) {
    if (!p) return "";
    let s = (p[6] || p[0] || "").trim();
    if (RELATION.has(s)) {
      const full = (p[0] || "").trim().split(/\s+/).slice(0, 3).join(" ");
      if (full && full.length > s.length) s = full;
    }
    return s.replace(/\s+(بن|ابن|بنت|ابنة)$/, "").trim();
  }

  // text is measured once at a reference size and scaled: shaped Arabic widths grow
  // linearly with the font size, so this keeps every zoom step from re-measuring
  const widthCache = new Map();
  const REF = 16;
  function metrics(txt, fs) {
    let base = widthCache.get(txt);
    if (base === undefined) {
      ctx.font = REF + 'px "Noto Naskh Arabic", sans-serif';
      const m = ctx.measureText(txt);
      const asc = m.actualBoundingBoxAscent || REF * 0.95;
      const desc = m.actualBoundingBoxDescent || REF * 0.3;
      base = { w: m.width, asc: asc * 1.18 + 1, desc: desc * 1.15 + 1 };
      widthCache.set(txt, base);
    }
    const k = fs / REF;
    return { w: base.w * k, asc: base.asc * k, desc: base.desc * k };
  }

  const labelCache = new Map();
  function drawLabels(w, h, seed) {
    if (window.__noLabels) return;
    const fs = Math.max(9, Math.min(22, 10 * Math.pow(state.zoom, 0.7)));
    const font = fs + 'px "Noto Naskh Arabic", sans-serif';
    ctx.font = font;
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    const narrow = w < 520;
    // how many names fit: few at rest, more as the reader zooms in
    const budget = Math.round((narrow ? 42 : 80) * Math.pow(state.zoom, 0.85));
    const pad = 4;
    const cell = 40;
    const grid = new Map();
    const span = (r, fn) => {
      const x0 = Math.floor(r.x / cell), x1 = Math.floor((r.x + r.w) / cell);
      const y0 = Math.floor(r.y / cell), y1 = Math.floor((r.y + r.h) / cell);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) fn(cx + ":" + cy);
    };
    const put = (r) => span(r, k => {
      const a = grid.get(k); if (a) a.push(r); else grid.set(k, [r]);
    });
    const fits = (r) => {
      let ok = true;
      span(r, k => {
        if (!ok) return;
        const a = grid.get(k);
        if (!a) return;
        for (const o of a) if (r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h) { ok = false; return; }
      });
      return ok;
    };
    for (const b of (seed || [])) put(b);

    // priority: the narrator you picked, then the one under the cursor, then the
    // generation you just opened, then the busiest narrators
    const openBand = state.lastBand || 5;
    const list = [];
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const p = idx[String(n.pid)];
      if (!p) continue;
      let name = labelCache.get(n.pid);
      if (name === undefined) { name = labelOf(p); labelCache.set(n.pid, name); }
      if (name.length < 2) continue;
      const [x, y] = pos(n);
      if (x < -60 || y < -60 || x > w + 60 || y > h + 60) continue;
      const pri = (n.pid === state.selected ? 1e9 : 0) + (n.pid === state.hover ? 1e8 : 0)
        + (n.band === openBand ? 5e6 : 0) + (deg.get(n.pid) || 0) * 1000 - n.band;
      list.push([pri, n, name, x, y]);
    }
    list.sort((a, b) => b[0] - a[0]);
    const drawnBoxes = [];
    let drawn = 0;
    for (const [, n, name, x, y] of list) {
      if (drawn >= budget) break;
      const mm = metrics(name, fs);
      if (mm.w < 14) continue;
      const baseY = y - 9;
      const r = { x: x - mm.w / 2 - pad, y: baseY - mm.asc - pad, w: mm.w + pad * 2, h: mm.asc + mm.desc + pad * 2 };
      // keep the whole name inside the frame
      if (r.x < 1 || r.y < 1 || r.x + r.w > w - 1 || r.y + r.h > h - 1) {
        if (!(n.pid === state.selected || n.pid === state.hover)) continue;
      }
      if (!fits(r)) continue;
      put(r); drawnBoxes.push(r);
      ctx.font = font;
      ctx.lineWidth = Math.max(3, fs * 0.3); ctx.strokeStyle = "rgba(8,17,14,.92)";
      ctx.strokeText(name, x, baseY);
      const hot = n.pid === state.selected || n.pid === state.hover;
      ctx.fillStyle = hot ? "#ffffff" : (n.band === openBand ? "#f0e2c0" : "rgba(233,228,214,.85)");
      ctx.fillText(name, x, baseY);
      drawn++;
    }
    state.labelCount = drawn;
    state.labelBoxes = drawnBoxes;
  }

  // the font may load after the first draw; measured widths taken before that are wrong
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      widthCache.clear();
      if (app.querySelector("#graph")) draw();
    });
  }

  // ----- interactions (mouse + touch) -----
  const ptrs = new Map();
  let startPt = null, dragging = false, pinch = null, last = null;

  function local(e) {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }

  canvas.addEventListener("pointerdown", e => {
    ptrs.set(e.pointerId, local(e));
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: state.zoom };
      dragging = false; startPt = null;
      return;
    }
    startPt = local(e); last = startPt; dragging = false;
  });

  canvas.addEventListener("pointermove", e => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, local(e));
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch.d > 10) { state.zoom = Math.min(6, Math.max(0.5, pinch.zoom * d / pinch.d)); draw(); }
      return;
    }
    if (startPt) {
      const p = local(e);
      const moved = Math.hypot(p[0] - startPt[0], p[1] - startPt[1]);
      if (!dragging && moved > 8) {
        dragging = true;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      if (dragging) {
        state.ox += p[0] - last[0]; state.oy += p[1] - last[1];
        last = p; draw(); return;
      }
    }
    // hover only for a real mouse, never while a finger is down
    if (e.pointerType !== "mouse") return;
    const [mx, my] = local(e);
    let best = null, bd = 12;
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const [x, y] = pos(n);
      const d = Math.hypot(x - mx, y - my);
      if (d < bd) { bd = d; best = n.pid; }
    }
    if (best !== state.hover) { state.hover = best; draw(); }
  });

  function endPointer(e) {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = null;
    if (!startPt) { return; }
    const p = local(e);
    const moved = Math.hypot(p[0] - startPt[0], p[1] - startPt[1]);
    const wasDrag = dragging;
    startPt = null; dragging = false; last = null;
    if (!wasDrag && moved <= 8) tap(p[0], p[1]);
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", e => { ptrs.delete(e.pointerId); pinch = null; startPt = null; dragging = false; last = null; });

  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    state.zoom = Math.min(6, Math.max(0.5, state.zoom * (e.deltaY < 0 ? 1.12 : 0.89)));
    draw();
  }, { passive: false });

  // the compatibility click that follows a tap must not land on the card that just opened
  const frameEl = app.querySelector(".net-frame");
  if (frameEl) frameEl.addEventListener("click", e => {
    if (performance.now() - tapGuard < 450) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // a finger needs a much bigger target than a mouse: 44px across, as the guideline says
  const TAP_R = 22;

  function nearestNode(mx, my, radius) {
    let best = null, bd = radius;
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const [x, y] = pos(n);
      const d = Math.hypot(x - mx, y - my);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  let tapGuard = 0;
  function tap(mx, my) {
    tapGuard = performance.now();
    const hitBook = (state.bookHits || []).find(b => Math.hypot(b.x - mx, b.y - my) < 30);
    if (hitBook) { applyBook(BOOK_IDS[hitBook.i]); return; }
    const n = nearestNode(mx, my, TAP_R);
    if (!n) { state.selected = null; hidePick(); draw(); return; }
    state.selected = n.pid; draw(); showPick(n.pid);
  }

  // the card that opens when a narrator is tapped
  function nameOf(pid) { return labelOf(idx[String(pid)]); }

  function recenter(pid) {
    const nd = byId.get(pid);
    if (!nd) return;
    if (!state.visible.has(nd.band)) { state.visible.add(nd.band); syncBands(); }
    const r = R_RATIO[nd.band] * R() * state.zoom;
    state.ox = -Math.cos(nd.ang) * r;
    state.oy = -Math.sin(nd.ang) * r;
  }

  function listHTML(pid, dir) {
    const rows = (dir === "up" ? studentOf.get(pid) : teacherOf.get(pid)) || [];
    if (!rows.length) return `<div class="np-empty">${dir === "up" ? "مفيش شيخ معروف في البيانات" : "مفيش تلميذ مسجَّل"}</div>`;
    const top = rows.slice().sort((a, b) => b[1] - a[1]).slice(0, 8);
    return top.map(([o, w]) => {
      const od = byId.get(o);
      const col = od ? bandColor(od.band) : "#8b857a";
      return `<button class="np-link" data-go="${o}"><span class="np-dot" style="background:${col}"></span>
        <span class="np-lname">${nameOf(o)}</span><span class="np-w">${ar(w)} موضع</span></button>`;
    }).join("") + (rows.length > 8 ? `<div class="np-empty">و${ar(rows.length - 8)} غيرهم</div>` : "");
  }

  function showPick(pid) {
    const box = app.querySelector("#net-pick");
    if (!box) return;
    const p = idx[String(pid)];
    if (!p) { box.hidden = true; return; }
    const nd = byId.get(pid);
    const band = BANDS.find(b => b.id === (nd ? nd.band : 5)) || BANDS[4];
    const pos = deg.get(pid) || 0;
    const ups = (studentOf.get(pid) || []).length, downs = (teacherOf.get(pid) || []).length;
    box.innerHTML = `
      <button class="np-x" aria-label="إغلاق">×</button>
      <a class="np-name" href="#/narrator/${pid}">${labelOf(p)}</a>
      <div class="np-meta"><span class="np-dot" style="background:${band.color}"></span>${band.name}${p[1] ? " · ت " + ar(p[1]) + "هـ" : ""}</div>
      <div class="np-nums"><span>${ar(pos)} موضعًا</span><span>${ar(ups)} شيخًا</span><span>${ar(downs)} تلميذًا</span></div>
      <div class="np-sec">شيوخه — روى عنهم</div>
      <div class="np-list">${listHTML(pid, "up")}</div>
      <div class="np-sec">تلاميذه — رووا عنه</div>
      <div class="np-list">${listHTML(pid, "down")}</div>
      <a class="np-open" href="#/narrator/${pid}">افتح صفحته كاملة ←</a>`;
    box.hidden = false;
    box.querySelector(".np-x").onclick = () => { hidePick(); draw(); };
    box.querySelectorAll("[data-go]").forEach(el => el.onclick = () => {
      const id = +el.dataset.go;
      state.selected = id; recenter(id); draw(); showPick(id);
    });
  }
  function hidePick() { const b = app.querySelector("#net-pick"); if (b) b.hidden = true; }

  // a wide screen puts the card in the side panel instead of over the graph
  const pickEl = app.querySelector("#net-pick");
  const panelEl = app.querySelector(".net-panel");
  const wide = window.matchMedia("(min-width: 561px)");
  function placePick() {
    if (!pickEl || !panelEl || !frameEl) return;
    if (wide.matches) {
      if (pickEl.parentElement !== panelEl) {
        const head = panelEl.querySelector("h3");
        panelEl.insertBefore(pickEl, head || null);
      }
    } else if (pickEl.parentElement !== frameEl) {
      frameEl.appendChild(pickEl);
    }
  }
  placePick();
  if (wide.addEventListener) wide.addEventListener("change", placePick);

  function setLastBand(b) { state.lastBand = b; }

  function applyBook(bid) {
    state.book = bid;
    const sel = app.querySelector("#net-book");
    if (sel) sel.value = bid;
    if (bid && !byBook) getJSON("narrators_by_book.json").then(d => { byBook = d; applyBook(bid); }).catch(() => {});
    state.bookSet = new Set(bid && byBook ? (byBook[bid] || []) : []);
    draw();
  }

  // ----- controls -----
  app.querySelector("#zoom-in").onclick = () => { state.zoom = Math.min(6, state.zoom * 1.25); draw(); };
  app.querySelector("#zoom-out").onclick = () => { state.zoom = Math.max(0.5, state.zoom / 1.25); draw(); };
  app.querySelector("#zoom-all").onclick = () => {
    state.visible = new Set([1, 2, 3, 4, 5]); state.zoom = 1; state.ox = 0; state.oy = 0; draw(); syncBands();
  };
  app.querySelector("#net-next").onclick = () => {
    const next = [1, 2, 3, 4, 5].find(b => !state.visible.has(b));
    if (next) { state.visible.add(next); state.lastBand = next; draw(); syncBands(); }
  };
  app.querySelectorAll("[data-band]").forEach(el => el.onclick = () => {
    const b = +el.dataset.band;
    if (state.visible.has(b)) state.visible.delete(b); else { state.visible.add(b); state.lastBand = b; }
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
    if (state.visible.has(b)) state.visible.delete(b); else { state.visible.add(b); state.lastBand = b; }
    draw(); syncBands();
  });
  syncBands();
  requestAnimationFrame(() => { resize(); draw(); });
  setTimeout(() => { resize(); draw(); }, 120);
  return () => window.removeEventListener("resize", onResize);
}
