// أسانيد — the narrator network drawn as concentric generations around the Prophet ﷺ.
// Angles come from the data (a narrator sits beside his teacher), computed once in net_layout.json.
import { getJSON, personIndex, ar } from "./app.js";

export const BANDS = [
  { id: 1, name: "الصحابة", color: "#d9a84e" },
  { id: 2, name: "التابعون", color: "#4fae8c" },
  { id: 3, name: "أتباع التابعين", color: "#5f93d8" },
  { id: 4, name: "من بعدهم", color: "#a98bd8" },
  { id: 5, name: "غير محددة الطبقة", color: "#9ca3af" }
];
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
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
  let seq = 0;
  for (const pid in layout) {
    const [ang, band, par] = layout[pid];
    nodes.push({ pid: +pid, ang, band, par, j: seq++ });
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
    showBooks: true, bookHits: [], lastBand: 5, colorBy: "band"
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

  // Zoom spreads the dots, it does not blow up the picture: the rim stays the rim,
  // and inner rings are pushed outward so dots that sat on top of each other separate.
  const RMAX = () => R_RATIO[5];
  // Map-style zoom: the picture scales with the zoom, panning moves it, and the dot
  // itself keeps the same size on screen so a crowded ring opens up instead of
  // turning into huge empty circles.
  const ringScale = () => state.zoom;
  const ringR = id => R_RATIO[id] * R() * state.zoom;
  function dataXY(n) {
    const jitter = n.j ? (((n.j % 3) - 1) * 3.2) : 0;
    const r = R_RATIO[n.band] * R() + jitter;
    return [Math.cos(n.ang) * r, Math.sin(n.ang) * r];
  }
  function pos(n) {
    const [dx, dy] = dataXY(n);
    return [CX() + dx * state.zoom, CY() + dy * state.zoom];
  }

  function bandColor(b) { return (BANDS.find(x => x.id === b) || BANDS[4]).color; }

  // colouring by what the critics said about the narrator (تقريب التهذيب),
  // next to the default colouring by generation
  const RELIAB = [
    { id: 0, name: "ثقة", color: "#38bdf8" },
    { id: 1, name: "صدوق أو مختلف فيه", color: "#fbbf24" },
    { id: 2, name: "ضعيف", color: "#fb923c" },
    { id: 3, name: "متهم أو كذاب", color: "#f87171" },
    { id: 4, name: "غير مذكور", color: "#9ca3af" }
  ];
  let reliab = null;
  getJSON("reliab.json").then(d => { reliab = d; if (state.colorBy === "reliab") draw(); }).catch(() => {});
  function relColor(pid) {
    const b = reliab ? reliab[String(pid)] : 4;
    return (RELIAB.find(x => x.id === (b == null ? 4 : b)) || RELIAB[4]).color;
  }
  function colorOf(n) { return state.colorBy === "reliab" ? relColor(n.pid) : bandColor(n.band); }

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
    canvas.style.touchAction = "none";
    // rings
    ctx.strokeStyle = "rgba(217,168,78,.10)";
    ctx.lineWidth = 1;
    for (const b of BANDS) {
      if (!state.visible.has(b.id)) continue;
      if (ringR(b.id) > Math.max(w, h) * 2.2) continue;
      ctx.beginPath();
      ctx.arc(CX(), CY(), ringR(b.id), 0, 6.2832);
      ctx.stroke();
    }
    // generation rings drawn as continuous arcs between neighbouring narrators
    for (const b of BANDS) {
      if (!state.visible.has(b.id)) continue;
      const angs = bandAngles[b.id] || [];
      if (angs.length < 2) continue;
      const rr = ringR(b.id);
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

    // books on the rim (drawn before the names so the names avoid them)
    let bookBoxes = [];
    if (state.showBooks && state.zoom <= 1.6) {
      const rBase = ringR(5);
      const rr = rBase + (w < 520 ? Math.max(22, R() * 0.10) : Math.max(26, R() * 0.11));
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

    // nodes: one path per generation and opacity, so a few thousand dots cost a few fills
    const groups = new Map();
    let hot = null, hotR = 0;
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const p = idx[String(n.pid)];
      if (!p) continue;
      const [x, y] = pos(n);
      if (x < -16 || y < -16 || x > w + 16 || y > h + 16) continue;
      const d = deg.get(n.pid) || 0;
      const grow = 1 / Math.pow(state.zoom, 1);   // 4-5px on screen at every zoom
      const r = 2.4 + Math.sqrt(d / maxDeg) * 2.2;   // 2.4px .. 4.6px, fixed
      const dim = (state.cls && String(p[5] || 0) !== state.cls) ||
                  (state.book && !state.bookSet.has(n.pid));
      const a = dim ? 0.12 : (state.mode === "top" && d < maxDeg * 0.12 ? 0.25 : 0.95);
      const key = colorOf(n) + "|" + a;
      let arr = groups.get(key);
      if (!arr) groups.set(key, arr = []);
      arr.push(x, y, r);
      if (state.selected === n.pid || state.hover === n.pid) { hot = [x, y]; hotR = r; }
    }
    for (const [key, arr] of groups) {
      const bar = key.indexOf("|");
      ctx.globalAlpha = +key.slice(bar + 1);
      ctx.fillStyle = key.slice(0, bar);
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


    // generation names: all at 12 o'clock, each on its own ring, pushed apart so they
    // can never touch, with a dark plate so dots do not show through the text
    if (state.zoom <= 2.2) {
      const SHORT = { 1: "الصحابة", 2: "التابعون", 3: "أتباع التابعين", 4: "من بعدهم", 5: "غير محددة" };
      const items = [];
      BANDS.forEach(b => {
        if (!state.visible.has(b.id)) return;
        const rr = ringR(b.id);
        if (rr > Math.max(w, h) * 0.95) return;
        items.push({ b, rr });
      });
      items.sort((a, b) => a.rr - b.rr);   // innermost first, then step outward
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.font = "11.5px 'Noto Naskh Arabic', sans-serif";
      // a fixed column down the left edge: outermost ring's name first, 19px apart, so
      // the names never touch each other and never run off the canvas
      items.sort((a, b) => a.rr - b.rr);          // innermost first, stacking upward
      ctx.textAlign = "left";
      let y = h - 14;
      for (const it of items) {
        const label = SHORT[it.b.id] || it.b.name;
        const tw = ctx.measureText(label).width;
        const bx = 10, by = y - 9, bw = tw + 14, bh = 18, r = 9;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, r);
        else { ctx.moveTo(bx + r, by); ctx.arcTo(bx + bw, by, bx + bw, by + bh, r); ctx.arcTo(bx + bw, by + bh, bx, by + bh, r); ctx.arcTo(bx, by + bh, bx, by, r); ctx.arcTo(bx, by, bx + bw, by, r); }
        ctx.fillStyle = "rgba(10,12,18,.9)";
        ctx.fill();
        ctx.strokeStyle = it.b.color; ctx.globalAlpha = 0.75; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = it.b.color;
        ctx.fillText(label, bx + 7, y);
        y -= 19;
      }
      ctx.textBaseline = "alphabetic";
    }

    if (false) canvas.setAttribute("data-dbg", `w=${w} h=${h} R=${R().toFixed(0)} cx=${CX().toFixed(0)} cy=${CY().toFixed(0)} z=${state.zoom} n=${nodes.length} vis=${[...state.visible].join(",")}`);
    const hint = app.querySelector("#net-hint");
    if (hint) {
      const shown = nodes.filter(n => state.visible.has(n.band)).length;
      hint.textContent = w < 520
        ? `${ar(shown)} راويًا · اضغط على أي نقطة يطلع اسمها.`
        : `${ar(shown)} راويًا ظاهرًا و${ar(net.length)} صلة في البيانات. اضغط على أي نقطة أو اسم كتاب، وقرّب بعجلة الفأرة أو بإصبعين.`;
    }
  }

  // ----- names -----
  // a few entries in the source are recorded only as a relation ("أبيه", "جده"),
  // so a label falls back to the first words of the full recorded name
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

  // one draw per frame, so a continuous pinch stays smooth on a phone
  let rafPending = false, zoomAnim = 0;
  function requestDraw() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => { rafPending = false; draw(); });
  }
  const clampZoom = z => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
  // keep the point under the finger (or the middle of the screen) where it is
  function zoomAt(z2, ax, ay) {
    const z1 = state.zoom, next = clampZoom(z2);
    if (next === z1) return;
    const w = GEO.w, h = GEO.h;
    const px = ax == null ? w / 2 : ax, py = ay == null ? h / 2 : ay;
    const k = next / z1;
    state.ox = px - w / 2 - (px - w / 2 - state.ox) * k;
    state.oy = py - h / 2 - (py - h / 2 - state.oy) * k;
    state.zoom = next;
  }
  function animateZoom(target) {
    const from = state.zoom, to = clampZoom(target), t0 = performance.now(), dur = 200;
    const ox0 = state.ox, oy0 = state.oy, w = GEO.w, h = GEO.h;
    cancelAnimationFrame(zoomAnim);
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);          // ease-out: no jump, no snap at the limit
      const z = from + (to - from) * e, q = z / from;
      state.ox = ox0 * q;                        // buttons zoom around the middle of the screen
      state.oy = oy0 * q;
      state.zoom = z;
      draw();
      if (k < 1) zoomAnim = requestAnimationFrame(step);
    };
    zoomAnim = requestAnimationFrame(step);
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
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: state.zoom,
                mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, ox: state.ox, oy: state.oy };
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
      if (pinch.d > 12) {
        const z = clampZoom(pinch.zoom * (d / pinch.d));
        // a couple of pixels of finger wobble must not move the zoom
        if (Math.abs(z - state.zoom) > state.zoom * 0.008) {
          const q = z / pinch.zoom, w = GEO.w, h = GEO.h;
          state.ox = pinch.mx - w / 2 - (pinch.mx - w / 2 - pinch.ox) * q;
          state.oy = pinch.my - h / 2 - (pinch.my - h / 2 - pinch.oy) * q;
          state.zoom = z;
          requestDraw();
        }
      }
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
    const step = Math.min(0.25, Math.abs(e.deltaY) / 480 + 0.03);
    const [mx, my] = local(e);
    zoomAt(state.zoom * (e.deltaY < 0 ? 1 + step : 1 - step), mx, my);
    requestDraw();
  }, { passive: false });

  // the compatibility click that follows a tap must not land on the card that just opened
  const frameEl = app.querySelector(".net-frame");
  if (frameEl) frameEl.addEventListener("click", e => {
    if (performance.now() - tapGuard < 450) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // a finger needs a much bigger target than a mouse: 44px across, as the guideline says
  // a finger rarely lands exactly on a dot: take the nearest one within reach
  const TAP_R = () => (GEO.w < 520 ? 24 : 18);
  // the reader wanted to get much closer than before
  const MAX_ZOOM = 20, MIN_ZOOM = 0.5;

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

  // every dot must be reachable: a finger gets every narrator inside the touch
  // radius, and when several are there it asks which one instead of guessing.
  function tap(mx, my) {
    tapGuard = performance.now();
    hideTapList();
    const hitBook = (state.bookHits || []).find(b => Math.hypot(b.x - mx, b.y - my) < 30);
    if (hitBook) { applyBook(BOOK_IDS[hitBook.i]); return; }
    const R0 = TAP_R(), near = [];
    for (const n of nodes) {
      if (!state.visible.has(n.band)) continue;
      const [x, y] = pos(n);
      const d = Math.hypot(x - mx, y - my);
      if (d <= R0) near.push([d, n]);
    }
    if (!near.length) return;     // empty space: nothing opens
    near.sort((a, b) => a[0] - b[0]);
    const top = near.slice(0, 30);
    // one dot: just its name. Several: pick which name, then its name. The name is the
    // only thing that opens a page — tapping a dot never moves you off the network.
    if (top.length === 1) { state.selected = top[0][1].pid; draw(); showNameTag(top[0][1].pid, mx, my); return; }
    showTapList(top.map(x => x[1].pid), mx, my, near.length);
  }

  function hideTapList() {
    const old = app.querySelector(".tap-list");
    if (old) old.remove();
    const tag = app.querySelector(".name-tag");
    if (tag) tag.remove();
  }

  // a small name bubble next to the dot; the name itself is the link to the narrator page
  function showNameTag(pid, mx, my) {
    const frame = app.querySelector(".net-frame");
    if (!frame) return;
    const old = app.querySelector(".name-tag");
    if (old) old.remove();
    const nd = byId.get(pid);
    const [x, y] = nd ? pos(nd) : [mx, my];
    const tag = document.createElement("a");
    tag.className = "name-tag";
    tag.href = `#/narrator/${pid}`;
    tag.innerHTML = `<span class="np-dot" style="background:${nd ? colorOf(nd) : "#9ca3af"}"></span>${esc(nameOf(pid) || "بلا اسم في البيانات")}<span class="nt-go">الصفحة ›</span>`;
    const w = GEO.w || frame.clientWidth, h = GEO.h || frame.clientHeight;
    tag.style.left = Math.max(6, Math.min(x + 10, w - 170)) + "px";
    tag.style.top = Math.max(6, Math.min(y - 34, h - 46)) + "px";
    frame.appendChild(tag);
  }

  function showTapList(pids, mx, my, total) {
    const frame = app.querySelector(".net-frame");
    if (!frame) return;
    const box = document.createElement("div");
    box.className = "tap-list";
    box.innerHTML = `<div class="tl-head">${ar(total || pids.length)} رواة في دائرة اللمس — اختر واحدًا</div>` +
      pids.map(pid => {
        const nd = byId.get(pid);
        const col = nd ? colorOf(nd) : "#9ca3af";
        const nm = nameOf(pid) || "بلا اسم في البيانات";
        return `<button class="tl-item" data-pick="${pid}"><span class="np-dot" style="background:${col}"></span>${esc(nm)}</button>`;
      }).join("");
    const left = Math.max(8, Math.min(mx - 90, (GEO.w || frame.clientWidth) - 190));
    const top = Math.max(8, Math.min(my + 8, (GEO.h || frame.clientHeight) - 200));
    box.style.left = left + "px";
    box.style.top = top + "px";
    frame.appendChild(box);
    box.querySelectorAll("[data-pick]").forEach(b => b.onclick = ev2 => {
      ev2.stopPropagation();
      const pid = b.dataset.pick;
      const nd = byId.get(pid);
      hideTapList();
      state.selected = pid; draw();
      showNameTag(pid, nd ? pos(nd)[0] : mx, nd ? pos(nd)[1] : my);
    });
    setTimeout(() => {
      const off = e => {
        if (box.contains(e.target)) return;
        hideTapList();
        document.removeEventListener("pointerdown", off, true);
      };
      document.addEventListener("pointerdown", off, true);
    }, 0);
  }

  // the card that opens when a narrator is tapped
  function nameOf(pid) { return labelOf(idx[String(pid)]); }

  function recenter(pid) {
    const nd = byId.get(pid);
    if (!nd) return;
    if (!state.visible.has(nd.band)) { state.visible.add(nd.band); syncBands(); }
    const [dx, dy] = dataXY(nd);
    state.ox = -dx * state.zoom;
    state.oy = -dy * state.zoom;
  }

  function listHTML(pid, dir) {
    const rows = (dir === "up" ? studentOf.get(pid) : teacherOf.get(pid)) || [];
    if (!rows.length) return `<div class="np-empty">${dir === "up" ? "لا يوجد شيخ معروف في البيانات" : "لا يوجد تلميذ مسجَّل"}</div>`;
    const top = rows.slice().sort((a, b) => b[1] - a[1]).slice(0, 8);
    return top.map(([o, w]) => {
      const od = byId.get(o);
      const col = od ? colorOf(od) : "#9ca3af";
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
      <div class="np-meta"><span class="np-dot" style="background:${state.colorBy === "reliab" ? relColor(pid) : band.color}"></span>${band.name}${p[1] ? " · ت " + ar(p[1]) + "هـ" : ""}</div>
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
  app.querySelector("#zoom-in").onclick = () => animateZoom(state.zoom * 1.6);
  app.querySelector("#zoom-out").onclick = () => animateZoom(state.zoom / 1.6);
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
      ["متوسط الرواة في السند", String(stats.avgChainLen), "راوٍ لكل سند في المتوسط"],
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
  function paintLegend() {
    if (!lg) return;
    if (state.colorBy === "reliab") {
      const counts = {};
      for (const n of nodes) { const b = reliab ? reliab[String(n.pid)] : 4; counts[b == null ? 4 : b] = (counts[b == null ? 4 : b] || 0) + 1; }
      lg.innerHTML = RELIAB.map(r => `<div class="lrow"><span class="swatch" style="background:${r.color}"></span>${r.name}
        <span class="small muted">(${ar(counts[r.id] || 0)})</span></div>`).join("") +
        `<p class="small muted" style="margin:6px 0 0">التوثيق من ألفاظ تقريب التهذيب لابن حجر كما هي في البيانات، والموقع ناقل لا حاكم.</p>`;
    } else {
      lg.innerHTML = BANDS.map(b => `<button class="lrow" data-band="${b.id}">
        <span class="swatch" style="background:${b.color}"></span>${b.name}</button>`).join("") +
        `<div class="lrow"><span class="swatch" style="background:rgba(220,215,200,.5)"></span>الصلات (شيخ ← تلميذ)</div>
         <div class="lrow"><span class="swatch" style="background:#f3e2b8"></span>الكتب الستة على الطرف</div>`;
    }
    app.querySelectorAll("[data-band]").forEach(el => el.onclick = () => {
      const b = +el.dataset.band;
      if (state.visible.has(b)) state.visible.delete(b); else { state.visible.add(b); state.lastBand = b; }
      draw(); syncBands();
    });
  }
  paintLegend();
  app.querySelectorAll("[data-colorby]").forEach(el => el.onclick = () => {
    state.colorBy = el.dataset.colorby;
    app.querySelectorAll("[data-colorby]").forEach(x => x.classList.toggle("on", x === el));
    paintLegend(); draw();
  });
  // rebind band toggles after legend render
  app.querySelectorAll("[data-band]").forEach(el => el.onclick = () => {
    const b = +el.dataset.band;
    if (state.visible.has(b)) state.visible.delete(b); else { state.visible.add(b); state.lastBand = b; }
    draw(); syncBands();
  });
  syncBands();
  window.__net = { draw, pos, nodes, state, ringR, labelOf, idx, zoomAt, dataXY,
    setZoom: z => { state.zoom = clampZoom(z); draw(); } };
  requestAnimationFrame(() => { resize(); draw(); });
  setTimeout(() => { resize(); draw(); }, 120);
  return () => window.removeEventListener("resize", onResize);
}
