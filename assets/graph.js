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

  // the six books are marks on the rim, not data: even 60° apart, each with a short tick.
  function bookAngles() {
    return BOOKS.map((_, i) => ({ a: -Math.PI / 2 + (2 * Math.PI * i) / BOOKS.length, dr: 0 }));
  }

  function draw() {
    saved = { zoom: state.zoom, ox: state.ox, oy: state.oy, selected: state.selected,
              lastBand: state.lastBand, book: state.book, visible: [...state.visible] };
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

    // narrator names, drawn on the graph itself
    drawLabels(w, h);

    // books on the rim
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
        hits.push({ i, x, y });
      });
      ctx.textBaseline = "alphabetic";
      state.bookHits = hits;
    }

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
  const widthCache = new Map();
  function measure(txt, fs) {
    const k = fs + "|" + txt;
    let v = widthCache.get(k);
    if (v === undefined) { ctx.font = `${fs}px "Noto Naskh Arabic", sans-serif`; v = ctx.measureText(txt).width; widthCache.set(k, v); }
    return v;
  }

  function drawLabels(w, h) {
    const fs = Math.max(9, Math.min(22, 10 * Math.pow(state.zoom, 0.7)));
    ctx.font = `${fs}px "Noto Naskh Arabic", sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    const budget = Math.round(70 + 150 * state.zoom);
    const pad = 2;
    const cell = 44;
    const grid = new Map();
    const key = (cx, cy) => cx + ":" + cy;
    const fits = (r) => {
      const x0 = Math.floor(r.x / cell), x1 = Math.floor((r.x + r.w) / cell);
      const y0 = Math.floor(r.y / cell), y1 = Math.floor((r.y + r.h) / cell);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
        const arr = grid.get(key(cx, cy));
        if (arr) for (const o of arr) {
          if (r.x < o.x + o.w && o.x < r.x + r.w && r.y < o.y + o.h && o.y < r.y + r.h) return false;
        }
      }
      return true;
    };
    const put = (r) => {
      const x0 = Math.floor(r.x / cell), x1 = Math.floor((r.x + r.w) / cell);
      const y0 = Math.floor(r.y / cell), y1 = Math.floor((r.y + r.h) / cell);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
        const k = key(cx, cy);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(r);
      }
    };

    // priority: the narrator you picked, then the generation you just opened,
    // then the busiest narrators
    const openBand = state.lastBand || 5;
    const list = [];
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const p = idx[String(n.pid)];
      if (!p) continue;
      const name = (p[6] || p[0] || "").trim();
      if (name.length < 2) continue;
      const [x, y] = pos(n);
      if (x < -40 || y < -40 || x > w + 40 || y > h + 40) continue;
      const pri = (n.pid === state.selected ? 1e9 : 0) + (n.pid === state.hover ? 1e8 : 0)
        + (n.band === openBand ? 5e6 : 0) + (deg.get(n.pid) || 0) * 1000 - n.band;
      list.push([pri, n, name, x, y]);
    }
    list.sort((a, b) => b[0] - a[0]);
    let drawn = 0;
    for (const [, n, name, x, y] of list) {
      if (drawn >= budget) break;
      const tw = measure(name, fs);
      if (tw < 12) continue;
      const r = { x: x - tw / 2 - pad, y: y - fs - 8, w: tw + pad * 2, h: fs + 3 };
      if (!fits(r)) continue;
      put(r);
      ctx.font = `${fs}px "Noto Naskh Arabic", sans-serif`;
      ctx.lineWidth = 3; ctx.strokeStyle = "rgba(8,17,14,.85)";
      ctx.strokeText(name, x, y - 8);
      const hot = n.pid === state.selected || n.pid === state.hover;
      ctx.fillStyle = hot ? "#ffffff" : (n.band === openBand ? "#f0e2c0" : "rgba(233,228,214,.82)");
      ctx.fillText(name, x, y - 8);
      drawn++;
    }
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
  function nameOf(pid) { const p = idx[String(pid)]; return p ? (p[6] || p[0] || "") : ""; }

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
      <a class="np-name" href="#/narrator/${pid}">${p[6] || p[0]}</a>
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
