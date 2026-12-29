// أسانيد — the narrator network: force layout on canvas.
import { getJSON, personIndex, shortName, ar, esc } from "./app.js";

const COLORS = ["#8b857a", "#17724a", "#1f6f8b", "#9a6b12", "#b45a09", "#a32020", "#6b4b8a"];

export async function drawGraph(app, parts, q) {
  const canvas = app.querySelector("#graph");
  if (!canvas) return;
  const [net, idx] = await Promise.all([getJSON("network.json"), personIndex()]);
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // node set: every narrator that has an edge
  const nodes = new Map();
  for (const [a, b, w] of net) {
    if (!nodes.has(a)) nodes.set(a, { id: a, x: 0, y: 0, vx: 0, vy: 0, d: 0 });
    if (!nodes.has(b)) nodes.set(b, { id: b, x: 0, y: 0, vx: 0, vy: 0, d: 0 });
    nodes.get(a).d += w; nodes.get(b).d += w;
  }
  const N = [...nodes.values()];
  const W = () => canvas.clientWidth, H = () => canvas.clientHeight;

  function resize() {
    const w = W(), h = H();
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", () => { resize(); draw(); });

  // seed positions in a spiral around the centre
  const cx = () => W() / 2, cy = () => H() / 2;
  N.forEach((n, i) => {
    const a = i * 2.399963, r = Math.sqrt(i) * 9;
    n.x = cx() + Math.cos(a) * r; n.y = cy() + Math.sin(a) * r;
  });

  const maxD = Math.max(...N.map(n => n.d));
  const byId = new Map(N.map(n => [n.id, n]));
  let alpha = 1;
  let focus = null;
  const showLabels = () => app.querySelector("#g-labels") && app.querySelector("#g-labels").checked;

  function step() {
    const w = W(), h = H(), cxx = w / 2, cyy = h / 2;
    // repulsion (sampled for speed)
    for (let i = 0; i < N.length; i++) {
      const a = N[i];
      for (let j = i + 1; j < N.length; j++) {
        const b = N[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 > 40000 || d2 === 0) continue;
        const f = 900 / Math.max(d2, 60);
        dx *= f; dy *= f;
        a.vx -= dx; a.vy -= dy; b.vx += dx; b.vy += dy;
      }
    }
    // springs
    for (const [a, b, wgt] of net) {
      const A = byId.get(a), B = byId.get(b);
      if (!A || !B) continue;
      const dx = B.x - A.x, dy = B.y - A.y;
      const d = Math.hypot(dx, dy) || 1;
      const k = 0.004 * Math.min(3, 1 + Math.log(1 + wgt));
      const f = (d - 60) * k;
      A.vx += dx / d * f; A.vy += dy / d * f;
      B.vx -= dx / d * f; B.vy -= dy / d * f;
    }
    // centre pull + integrate
    for (const n of N) {
      n.vx += (cxx - n.x) * 0.0016;
      n.vy += (cyy - n.y) * 0.0016;
      n.vx *= 0.86; n.vy *= 0.86;
      n.x += n.vx * alpha; n.y += n.vy * alpha;
    }
    alpha = Math.max(alpha * 0.995, 0.25);
  }

  function draw() {
    const w = W(), h = H();
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = focus ? 1.1 : 0.35;
    ctx.strokeStyle = focus ? "rgba(60,50,35,.5)" : "rgba(60,50,35,.08)";
    ctx.beginPath();
    for (const [a, b] of net) {
      const A = byId.get(a), B = byId.get(b);
      if (!A || !B) continue;
      ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
    }
    ctx.stroke();
    for (const n of N) {
      const p = idx[n.id] || ["؟", null, null, 0, null, 0, "؟"];
      const r = 2.2 + Math.sqrt(n.d / maxD) * 7;
      ctx.beginPath();
      ctx.fillStyle = COLORS[p[5] || 0];
      ctx.globalAlpha = focus && focus !== n.id ? 0.28 : 0.92;
      ctx.arc(n.x, n.y, r, 0, 6.2832);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (showLabels() && (n.d > maxD * 0.25 || focus === n.id)) {
        ctx.fillStyle = "#3d3a33";
        ctx.font = "11px 'Noto Naskh Arabic', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p[6] || "", n.x, n.y - r - 4);
      }
    }
  }

  let running = true, frame = 0;
  function loop() {
    if (!running) return;
    for (let i = 0; i < 2; i++) step();
    draw();
    if (++frame < 900) requestAnimationFrame(loop); else { running = false; draw(); }
  }
  loop();

  // click to open a narrator
  canvas.addEventListener("click", e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    let best = null, bd = 20;
    for (const n of N) {
      const d = Math.hypot(n.x - mx, n.y - my);
      if (d < bd) { bd = d; best = n; }
    }
    if (best) location.hash = `#/narrator/${best.id}`;
  });

  // focus by name
  const input = app.querySelector("#g-q");
  app.querySelector("#g-focus").addEventListener("click", () => {
    const v = input.value.trim(); if (!v) return;
    const hit = Object.entries(idx).find(([, p]) => p[0] && p[0].includes(v));
    if (!hit) return;
    const n = byId.get(+hit[0]);
    if (n) {
      focus = n.id;
      alpha = 0.9; running = true; frame = 0; loop();
      app.querySelector("#g-info").textContent = shortName(idx[n.id][0]) + " — " + ar(n.d) + " صلة";
    }
  });
  app.querySelector("#g-info").textContent = `${ar(N.length)} راويًا · ${ar(net.length)} صلة`;
}
