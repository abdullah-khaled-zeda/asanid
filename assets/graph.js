// أسانيد — the narrator network: an ego graph around one narrator, with a full-graph option.
import { getJSON, personIndex, shortName, ar } from "./app.js";

const COLORS = ["#8b857a", "#17724a", "#1f6f8b", "#9a6b12", "#b45a09", "#a32020", "#6b4b8a"];

export async function drawGraph(app, parts, q) {
  const canvas = app.querySelector("#graph");
  if (!canvas) return;
  const [net, idx] = await Promise.all([getJSON("network.json"), personIndex()]);
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const adj = new Map();
  const deg = new Map();
  for (const [a, b, w] of net) {
    if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push([b, w]); adj.get(b).push([a, w]);
    deg.set(a, (deg.get(a) || 0) + w); deg.set(b, (deg.get(b) || 0) + w);
  }
  const top = [...deg.entries()].sort((x, y) => y[1] - x[1]).slice(0, 24);

  // seed selector
  const bar = app.querySelector(".graph-bar");
  bar.innerHTML = `
    <select id="g-seed" style="max-width:320px">
      ${top.map(([id, d]) => `<option value="${id}">${idx[id] ? (idx[id][6] || "") : id} — ${ar(d)} صلة</option>`).join("")}
    </select>
    <input id="g-q" type="search" placeholder="أو ابحث باسم راوٍ…">
    <label class="small muted"><input type="checkbox" id="g-full"> الجراف الكامل</label>
    <span class="small muted" id="g-info"></span>`;

  let seed = +(q.get("n") || top[0][0]);
  let full = false;
  let nodes = [], edges = [], alpha = 1, running = false, frame = 0;

  function build() {
    const cap = 140;
    if (full) {
      nodes = [...adj.keys()].map(id => ({ id }));
      edges = net.map(([a, b, w]) => [a, b, w]);
    } else {
      const seen = new Map([[seed, 0]]);
      let frontier = [seed];
      for (let depth = 1; depth <= 2 && seen.size < cap; depth++) {
        const next = [];
        for (const id of frontier) {
          for (const [nb] of adj.get(id) || []) {
            if (!seen.has(nb) && seen.size < cap) { seen.set(nb, depth); next.push(nb); }
          }
        }
        frontier = next;
      }
      nodes = [...seen.keys()].map(id => ({ id, d: seen.get(id) }));
      const idset = new Set(seen.keys());
      edges = net.filter(([a, b]) => idset.has(a) && idset.has(b));
    }
    nodes.forEach(n => n.depth = n.depth || 0);
    const N = nodes.length;
    nodes.forEach((n, i) => {
      const a = i * 2.399963, r = Math.sqrt(i) * 14;
      n.x = canvas.clientWidth / 2 + Math.cos(a) * r;
      n.y = canvas.clientHeight / 2 + Math.sin(a) * r;
      n.vx = 0; n.vy = 0;
    });
    byId = new Map(nodes.map(n => [n.id, n]));
    maxD = Math.max(1, ...nodes.map(n => deg.get(n.id) || 1));
    app.querySelector("#g-info").textContent = full
      ? `${ar(nodes.length)} راويًا · ${ar(edges.length)} صلة (الجراف الكامل)`
      : `${ar(nodes.length)} راويًا حول ${idx[seed] ? (idx[seed][6] || "") : seed} · ${ar(edges.length)} صلة`;
  }

  let byId = new Map(), maxD = 1;
  const W = () => canvas.clientWidth, H = () => canvas.clientHeight;
  function resize() {
    canvas.width = W() * dpr; canvas.height = H() * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", () => { resize(); build(); start(); });

  function step() {
    const cxx = W() / 2, cyy = H() / 2;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 30000 || d2 === 0) continue;
        const f = 700 / Math.max(d2, 80);
        a.vx -= dx * f; a.vy -= dy * f; b.vx += dx * f; b.vy += dy * f;
      }
    }
    for (const [a, b, w] of edges) {
      const A = byId.get(a), B = byId.get(b);
      if (!A || !B) continue;
      const dx = B.x - A.x, dy = B.y - A.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - 90) * 0.006;
      A.vx += dx / d * f; A.vy += dy / d * f;
      B.vx -= dx / d * f; B.vy -= dy / d * f;
    }
    for (const n of nodes) {
      n.vx += (cxx - n.x) * 0.004; n.vy += (cyy - n.y) * 0.004;
      n.vx *= 0.85; n.vy *= 0.85;
      n.x += n.vx * alpha; n.y += n.vy * alpha;
    }
    alpha = Math.max(alpha * 0.99, 0.15);
  }

  function draw() {
    ctx.clearRect(0, 0, W(), H());
    ctx.lineWidth = full ? 0.3 : 0.9;
    ctx.strokeStyle = full ? "rgba(60,50,35,.07)" : "rgba(60,50,35,.28)";
    ctx.beginPath();
    for (const [a, b] of edges) {
      const A = byId.get(a), B = byId.get(b);
      if (!A || !B) continue;
      ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
    }
    ctx.stroke();
    for (const n of nodes) {
      const p = idx[n.id] || ["؟", null, null, 0, null, 0, "؟"];
      const isSeed = n.id === seed && !full;
      const r = (isSeed ? 9 : 3) + Math.sqrt((deg.get(n.id) || 1) / maxD) * 6;
      ctx.beginPath();
      ctx.fillStyle = COLORS[p[5] || 0];
      ctx.arc(n.x, n.y, r, 0, 6.2832);
      ctx.fill();
      if (isSeed) { ctx.lineWidth = 2.5; ctx.strokeStyle = "#0f3d2e"; ctx.stroke(); }
      if (!full || isSeed) {
        ctx.fillStyle = "#3d3a33";
        ctx.font = "12px 'Noto Naskh Arabic', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p[6] || "", n.x, n.y - r - 5);
      }
    }
  }

  function start() { alpha = 0.9; running = true; frame = 0; loop(); }
  function loop() {
    if (!running) return;
    for (let i = 0; i < 2; i++) step();
    draw();
    if (++frame < 700) requestAnimationFrame(loop); else { running = false; draw(); }
  }

  build(); start();

  app.querySelector("#g-seed").addEventListener("change", e => { seed = +e.target.value; build(); start(); });
  app.querySelector("#g-full").addEventListener("change", e => { full = e.target.checked; build(); start(); });
  app.querySelector("#g-q").addEventListener("keydown", e => {
    if (e.key !== "Enter") return;
    const v = e.target.value.trim(); if (!v) return;
    const hit = Object.entries(idx).find(([, p]) => p[0] && p[0].includes(v));
    if (!hit) return;
    seed = +hit[0]; full = false; build(); start();
  });

  canvas.addEventListener("click", e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let best = null, bd = 18;
    for (const n of nodes) {
      const d = Math.hypot(n.x - mx, n.y - my);
      if (d < bd) { bd = d; best = n; }
    }
    if (best) { if (best.id === seed) location.hash = `#/narrator/${best.id}`; else { seed = best.id; build(); start(); } }
  });
}
