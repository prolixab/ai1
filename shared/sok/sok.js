/*
 * Sökalgoritmer i träd – gemensam motor för kunskapsbedömningarna om
 * djupet först, Dijkstra, girig sökning och A*.
 * Träd, sökning, ritning och små vyer. Uppgifterna finns i uppgifter.js.
 */
(function () {
"use strict";

/* ================= Slump med frö ================= */
function hash(s) { let h = 2166136261 >>> 0; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }
function rng(seed) {
  let a = typeof seed === "number" ? seed >>> 0 : hash(seed);
  return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
function shuffle(r, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LETTERS = "ABCDEFGHIJKLMNOP".split("");

/* ================= Algoritmerna ================= */
const CAP = { bfs: "Bredden först", dfs: "Djupet först", dijkstra: "Dijkstra", greedy: "Girig sökning", astar: "A*" };
const NAME = { bfs: "bredden först", dfs: "djupet först", dijkstra: "Dijkstra", greedy: "girig sökning", astar: "A*" };
const RULE = {
  bfs: "Bredden först tar ut noderna nivå för nivå, från vänster till höger.",
  dfs: "Barnen läggs på stacken så att det vänstra barnet hamnar överst.",
  dijkstra: "Den nod i fronten som har lägst g tas ut först. Talen på kanterna är kostnader.",
  greedy: "Den nod i fronten som har lägst h tas ut först. Talet under en nod är dess h.",
  astar: "Den nod i fronten som har lägst f = g + h tas ut först. Talen på kanterna är kostnader och talet under en nod är dess h.",
};
const FRONT = { bfs: "kön", dfs: "stacken", dijkstra: "fronten", greedy: "fronten", astar: "fronten" };
const VAL = { dijkstra: "g", greedy: "h", astar: "f" };
const isPrio = (A) => A in VAL;

/* ================= Träd ================= */
// T = { root, ch: {nod: [barn från vänster till höger]}, w: {barn: kostnad}, h: {nod: h}, goals: [..] }
function treeG(T) {
  const ch = {}, lv = { [T.root]: 0 }, par = { [T.root]: null }, order = [T.root], gc = { [T.root]: 0 };
  const w = T.w || null, h = T.h || null;
  for (let i = 0; i < order.length; i++) { const p = order[i]; ch[p] = (T.ch[p] || []).slice(); ch[p].forEach((c) => { lv[c] = lv[p] + 1; par[c] = p; gc[c] = gc[p] + (w ? w[c] : 1); order.push(c); }); }
  const leaves = []; (function walk(n) { if (!ch[n].length) leaves.push(n); else ch[n].forEach(walk); })(T.root);
  const step = leaves.length > 1 ? Math.min(78, 344 / (leaves.length - 1)) : 0, x = {};
  leaves.forEach((l, i) => (x[l] = 200 + (i - (leaves.length - 1) / 2) * step));
  (function place(n) { if (!ch[n].length) return x[n]; const xs = ch[n].map(place); return (x[n] = (xs[0] + xs[xs.length - 1]) / 2); })(T.root);
  const nodes = order.map((id) => ({ id, x: Math.round(x[id]), y: 40 + lv[id] * 74 }));
  const edges = []; order.forEach((p) => ch[p].forEach((c) => edges.push([p, c])));
  const goals = (T.goals || []).slice();
  // h* = billigaste kostnaden nedåt till ett mål (oändligt om det inte finns något mål under noden)
  const hs = {}; (function down(n) { let best = goals.includes(n) ? 0 : Infinity; ch[n].forEach((c) => { down(c); best = Math.min(best, (w ? w[c] : 1) + hs[c]); }); hs[n] = best; })(T.root);
  return { T: { root: T.root, ch, w, h, goals }, root: T.root, nodes, adj: ch, edges, lv, par, gc, w, h, goals, hs, bfsOrder: order,
    pos: Object.fromEntries(nodes.map((n) => [n.id, n])), depth: Math.max(...Object.values(lv)) };
}
const ids = (G) => G.nodes.map((n) => n.id).sort();
const cloneT = (G) => ({ root: G.root, ch: Object.fromEntries(Object.entries(G.T.ch).map(([k, v]) => [k, v.slice()])), w: G.w ? { ...G.w } : null, h: G.h ? { ...G.h } : null, goals: G.goals.slice() });
function withChild(G, p, x, c, hx) { const T = cloneT(G); T.ch[p].push(x); T.ch[x] = []; if (T.w) T.w[x] = c; if (T.h) T.h[x] = hx; return treeG(T); }

function genShape(r, D, nMin, nMax) {
  for (;;) {
    const ch = { 0: [] }; let cnt = 1, level = [0];
    for (let L = 0; L < D; L++) {
      const next = [];
      for (const p of level) { const k = L === 0 ? ri(r, 2, 3) : pick(r, [0, 0, 1, 1, 2, 2, 3]); for (let i = 0; i < k; i++) { ch[p].push(cnt); ch[cnt] = []; next.push(cnt++); } }
      level = next;
    }
    if (cnt >= nMin && cnt <= nMax && level.length) return { ch, cnt };
  }
}
// o: n [min,max], depth, w [lo,hi] (kostnader), goals (antal), goalLv, h ("adm" | "over"), check [algoritmer utan lika värden], ok(G)
function genTree(r, o = {}) {
  const [nMin, nMax] = o.n || [9, 12], D = o.depth || 3;
  for (let tries = 0; tries < 20000; tries++) {
    const { ch, cnt } = genShape(r, D, nMin, nMax);
    const L = shuffle(r, LETTERS.slice(0, cnt)), T = { root: L[0], ch: {}, goals: [] };
    Object.keys(ch).forEach((k) => (T.ch[L[k]] = ch[k].map((c) => L[c])));
    if (o.w) { T.w = {}; L.slice(1).forEach((x) => (T.w[x] = ri(r, o.w[0], o.w[1]))); }
    let G = treeG(T);
    if (G.nodes.filter((n) => !G.adj[n.id].length).length > 8) continue;
    if (o.goals) {
      const cand = G.nodes.filter((n) => G.lv[n.id] >= (o.goalLv || 2)).map((n) => n.id);
      if (cand.length < o.goals) continue;
      T.goals = shuffle(r, cand).slice(0, o.goals);
      G = treeG(T);
    }
    if (o.h) {
      T.h = {};
      const fin = Object.values(G.hs).filter((v) => isFinite(v)), top = fin.length ? Math.max(...fin) : 10;
      G.nodes.forEach(({ id }) => { const s = G.hs[id]; T.h[id] = s === 0 ? 0 : isFinite(s) ? Math.max(1, s - ri(r, 0, 2)) : ri(r, 3, Math.max(6, top + 2)); });
      if (o.h === "over") {
        const c = G.nodes.filter(({ id }) => id !== G.root && isFinite(G.hs[id]) && G.hs[id] >= 2).map((n) => n.id);
        if (!c.length) continue;
        const x = pick(r, c); T.h[x] = G.hs[x] + ri(r, 3, 6); T.over = x;
      }
      G = treeG(T); if (T.over) G.over = T.over;
    }
    if ((o.check || []).some((A) => search(G, A).tie || search(G, A, { goals: [] }).tie)) continue;
    if (!o.ok || o.ok(G)) return G;
  }
  throw new Error("Kunde inte skapa ett träd");
}

/* ================= Sökning ================= */
// Målet testas när en nod tas ut ur fronten (onInsert: när den läggs in). Vid lika värde tas den som lades in först.
// Krokar för felaktiga körningar: pick(steg, poster, rättIndex) -> index, kids(steg, barn) -> barn.
function valOf(G, A, n, g) { if (g == null) g = G.gc[n]; return A === "dijkstra" ? g : A === "greedy" ? G.h[n] : A === "astar" ? g + G.h[n] : 0; }
function search(G, A, o = {}) {
  const goals = new Set(o.goals !== undefined ? o.goals : G.goals);
  const ef = []; let ord = 0, tie = false, found = null, maxFront = 1;
  const mk = (n) => ({ n, p: valOf(G, A, n), o: ord++ });
  const view = () => A === "bfs" ? ef.slice() : A === "dfs" ? ef.slice().reverse() : ef.slice().sort((a, b) => a.p - b.p || a.o - b.o);
  ef.push(mk(G.root));
  const order = [], steps = [], lim = o.limit ?? Infinity;
  while (ef.length) {
    let i = 0;
    if (A === "dfs") i = ef.length - 1;
    else if (isPrio(A)) { for (let j = 1; j < ef.length; j++) if (ef[j].p < ef[i].p || (ef[j].p === ef[i].p && ef[j].o < ef[i].o)) i = j; if (ef.some((e, j) => j !== i && e.p === ef[i].p)) tie = true; }
    if (o.pick) { const k = o.pick(steps.length, ef, i); if (k != null) i = k; }
    const [cur] = ef.splice(i, 1);
    order.push(cur.n);
    if (goals.has(cur.n) && !o.onInsert) { found = cur.n; steps.push({ taken: cur.n, added: [], front: view() }); break; }
    let kids = G.lv[cur.n] < lim ? G.adj[cur.n].slice() : [];
    if (o.kids) kids = o.kids(steps.length, kids);
    const push = A === "dfs" && !o.rightTop ? kids.slice().reverse() : kids, added = [];
    for (const c of push) { ef.push(mk(c)); added.push(c); if (o.onInsert && goals.has(c)) { found = c; break; } }
    maxFront = Math.max(maxFront, ef.length);
    steps.push({ taken: cur.n, added: A === "dfs" ? kids : added, front: view() });
    if (found) break;
    if (o.max && steps.length >= o.max) break;
  }
  return { order, steps, found, tie, maxFront, cost: found ? G.gc[found] : null };
}
const fids = (front) => front.map((e) => e.n);
const cheapest = (G) => G.goals.slice().sort((a, b) => G.gc[a] - G.gc[b])[0];

/* ================= Rita ================= */
// o: cls{}, badge{}, tag{}, label{}, pathEdges Set("a-b"), click, w (visa kostnader), h (visa h), goals (dubbel ring), qEdge (kant med ?)
function graphSVG(G, o = {}) {
  const cls = o.cls || {}, badge = o.badge || {}, tag = o.tag || {}, lab = o.label || {}, pe = o.pathEdges || new Set();
  const showW = o.w && G.w, showH = o.h && G.h, goals = new Set(o.goals === false ? [] : G.goals);
  // Med h under noderna behövs mer luft mellan nivåerna, och kostnaden flyttas närmare barnet.
  const P = showH ? Object.fromEntries(G.nodes.map((n) => [n.id, { x: n.x, y: 40 + G.lv[n.id] * 90 }])) : G.pos, tw = showH ? 0.62 : 0.5;
  const H = Math.max(200, Math.max(...G.nodes.map((n) => P[n.id].y)) + (showH ? 50 : 44));
  let e = "", wl = "", nd = "";
  for (const [a, b] of G.edges) {
    const A = P[a], B = P[b], onPath = pe.has(a + "-" + b);
    e += `<line class="edge${onPath ? " path" : ""}${cls[b] && cls[b].includes("new") ? " new" : ""}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
    if (showW) { const mx = A.x + (B.x - A.x) * tw, my = A.y + (B.y - A.y) * tw, t = o.qEdge === b ? "?" : G.w[b]; wl += `<g class="wt${o.qEdge === b ? " q" : ""}" transform="translate(${mx} ${my})"><rect x="-10" y="-9" width="20" height="18" rx="5"/><text y="4.5">${t}</text></g>`; }
  }
  for (const n of G.nodes) {
    const c = cls[n.id] || "", t = tag[n.id], text = n.id in lab ? lab[n.id] : n.id, hb = badge[n.id] != null && badge[n.id] !== "";
    const extra = [goals.has(n.id) ? "mål" : "", showH ? "h " + G.h[n.id] : "", hb ? String(badge[n.id]) : ""].filter(Boolean).join(", ");
    nd += `<g class="node ${c}" data-a="node" data-v="${n.id}"${o.click ? ` tabindex="0" role="button" aria-label="Nod ${esc(text)}${extra ? ", " + esc(extra) : ""}"` : ""} transform="translate(${n.x} ${P[n.id].y})">
      <circle r="18"/>${goals.has(n.id) ? `<circle class="gring" r="22.5"/>` : ""}<text class="lt" y="6">${esc(text)}</text>
      ${hb ? `<circle class="bd" cx="16" cy="-16" r="10"/><text class="bdt" x="16" y="-11.5">${esc(badge[n.id])}</text>` : ""}
      ${showH ? `<text class="hv" y="${goals.has(n.id) ? 39 : 35}">h ${G.h[n.id]}</text>` : t ? `<text class="tg" y="37">${esc(t)}</text>` : ""}</g>`;
  }
  const desc = `Träd med roten ${G.root}${G.goals.length ? (G.goals.length > 1 ? " och målen " : " och målet ") + G.goals.slice().sort().join(", ") : ""}`;
  return `<svg class="graph${o.click ? " click" : ""}" viewBox="0 0 400 ${H}" role="img" aria-label="${desc}">${e}${wl}${nd}</svg>`;
}
const legendGoal = (G) => (G.goals.length ? `<div class="legend"><span><i class="lg goal"></i>${G.goals.length > 1 ? "Mål" : "Målet"} (dubbel ring)</span></div>` : "");

/* ================= Små vyer ================= */
// Fronten skrivs alltid i den ordning noderna kommer att tas ut: den som tas ut först står till vänster.
const HEAD = { bfs: "UT ←", dfs: "ÖVERST →", dijkstra: "TAS UT FÖRST →", greedy: "TAS UT FÖRST →", astar: "TAS UT FÖRST →" };
function frontHTML(A, q, o = {}) {
  const v = o.vals || {};
  return `<div class="qrow${o.active ? " active" : ""}"${o.row != null ? ` data-a="row" data-v="${o.row}"` : ""}><span class="qend">${HEAD[A]}</span><span class="chips">${q.length ? q.map((x, i) => `<button type="button" class="chip${x in v ? " v" : ""}" data-a="${o.removable ? "unq" : "noop"}" data-v="${i}"${o.row != null ? ` data-r="${o.row}"` : ""}>${x}${x in v ? `<small>${v[x]}</small>` : ""}</button>`).join("") : `<span class="empty">tom</span>`}</span>${A === "bfs" ? `<span class="qend">← IN</span>` : ""}</div>`;
}
const palette = (letters, act = "pal") => `<div class="palette" aria-label="Bokstäver">${letters.map((l) => `<button type="button" data-a="${act}" data-v="${l}">${l}</button>`).join("")}</div>`;
const pickHTML = (name, letters, val) => `<div class="palette" role="radiogroup">${letters.map((l) => `<button type="button" class="${val === l ? "on" : ""}" data-a="${name}" data-v="${l}" role="radio" aria-checked="${val === l}">${l}</button>`).join("")}</div>`;
const mcHTML = (name, opts, val, multi) => `<div class="mc">${opts.map((t, i) => { const on = multi ? (val || []).includes(i) : val === i; return `<button type="button" class="opt${on ? " on" : ""}" data-a="${name}" data-v="${i}" aria-pressed="${on}"><span class="box">${multi ? (on ? "✓" : "") : on ? "●" : ""}</span><span>${t}</span></button>`; }).join("")}</div>`;
const segHTML = (name, opts, val) => `<div class="seg pick" role="radiogroup">${opts.map((t, i) => `<button type="button" class="${val === i ? "on" : ""}" data-a="${name}" data-v="${i}" role="radio" aria-checked="${val === i}">${esc(t)}</button>`).join("")}</div>`;
const numHTML = (name, val, label, unit) => `<label class="num"><span>${label}</span><input inputmode="numeric" autocomplete="off" data-i="${name}" value="${esc(val ?? "")}">${unit ? `<span class="unit">${unit}</span>` : ""}</label>`;
const part = (label, html) => `<div class="part"><p class="pq">${label}</p>${html}</div>`;
const legend = (items) => `<div class="legend">${items.map(([c, t]) => `<span><i class="lg ${c}"></i>${t}</span>`).join("")}</div>`;
function seqBar(seq) { return `<div class="seqbar"><span>${seq.length ? seq.join(" → ") : "Inga noder valda än."}</span><button type="button" class="btn sm" data-a="undo">Ångra</button><button type="button" class="btn sm" data-a="clear">Rensa</button></div>`; }

// Kopplar klick och inmatning till en uppgift. Ritar om efter klick; inmatningsfält ritas inte om, så att markören stannar.
function on(el, ctx, H, draw) {
  draw();
  if (ctx.locked) { el.querySelectorAll("input,select").forEach((x) => (x.disabled = true)); el.classList.add("locked"); return; }
  const fire = (t) => { const a = t.dataset.a || t.dataset.i?.split(":")[0], v = t.dataset.v ?? t.dataset.i?.split(":")[1]; if (H[a]) H[a](v, t); };
  el.onclick = (e) => { const t = e.target.closest("[data-a]"); if (!t || !el.contains(t) || !H[t.dataset.a]) return; fire(t); redraw(); };
  el.onkeydown = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("g[data-a]")) { e.preventDefault(); const id = e.target.dataset.v; fire(e.target); redraw(); el.querySelector(`g[data-v="${id}"]`)?.focus(); } };
  el.oninput = (e) => { const t = e.target.closest("[data-i]"); if (!t) return; fire(t); ctx.onChange && ctx.onChange(); };
  function redraw() { draw(); ctx.onChange && ctx.onChange(); }
}

/* ================= Poäng ================= */
const byFrac = (k, n, max) => (k >= n ? max : max === 2 ? (k / n >= 0.75 ? 1 : 0) : k / n >= 2 / 3 ? max - 1 : k / n >= 1 / 3 ? max - 2 : 0);
const eqArr = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const sameSet = (a, b) => a.length === b.length && b.every((x) => a.includes(x));
const numVal = (s) => String(s ?? "").replace(/\s/g, "");

window.SOK = { hash, rng, ri, pick, shuffle, esc, LETTERS, CAP, NAME, RULE, FRONT, VAL, isPrio, treeG, genTree, ids, withChild, search, fids, valOf, cheapest,
  graphSVG, legendGoal, frontHTML, palette, pickHTML, mcHTML, segHTML, numHTML, part, legend, seqBar, on, byFrac, eqArr, sameSet, numVal };
})();
