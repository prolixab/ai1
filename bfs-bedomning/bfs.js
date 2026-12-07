/*
 * Bredden först – kunskapsbedömning.
 * Grafer, BFS, uppgifter (generering, visning, rättning, lösning) och delade vyer.
 * Används av index.html (elev) och larare.html (facit).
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
const ek = (a, b) => (a < b ? a + "-" + b : b + "-" + a);

/* ================= Grafer ================= */
// Noderna ligger i ett rutnät 4 × 3 och kanterna går bara mellan närliggande platser, så att inga kanter korsar varandra.
function genGraph(r, o = {}) {
  const n = o.n || ri(r, 8, 9);
  for (let tries = 0; tries < 2000; tries++) {
    let slots = [];
    for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) slots.push({ x, y });
    slots = shuffle(r, slots).slice(0, n);
    if (o.cut && (slots.filter((s) => s.x <= 1).length < 3 || slots.filter((s) => s.x >= 2).length < 3)) continue;
    const at = {}; slots.forEach((s, i) => (at[s.x + "," + s.y] = i));
    const cand = [];
    slots.forEach((s, i) => {
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        const j = at[(s.x + dx) + "," + (s.y + dy)];
        if (j === undefined) continue;
        if (o.cut && (s.x <= 1) !== (s.x + dx <= 1)) continue;
        const sq = dx && dy ? (dx === 1 ? s.x : s.x - 1) + "," + s.y : null;
        cand.push({ i, j, sq });
      }
    });
    const par = slots.map((_, i) => i), find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
    const used = new Set(), sqUsed = new Set(), sh = shuffle(r, cand);
    for (const c of sh) {
      if (c.sq && sqUsed.has(c.sq)) continue;
      const a = find(c.i), b = find(c.j);
      if (a === b) continue;
      par[a] = b; used.add(c); if (c.sq) sqUsed.add(c.sq);
    }
    for (const c of sh) {
      if (used.has(c) || (c.sq && sqUsed.has(c.sq))) continue;
      if (r() < (o.extra ?? 0.3)) { used.add(c); if (c.sq) sqUsed.add(c.sq); }
    }
    const comps = new Set(slots.map((_, i) => find(i))).size;
    if (comps !== (o.cut ? 2 : 1)) continue;
    const letters = shuffle(r, "ABCDEFGHIJ".split("").slice(0, n));
    const nodes = slots.map((s, i) => ({ id: letters[i], x: 52 + s.x * 98 + ri(r, -9, 9), y: 46 + s.y * 96 + ri(r, -9, 9), gx: s.x }));
    const adj = {}; nodes.forEach((nd) => (adj[nd.id] = []));
    const edges = [];
    used.forEach((c) => { const a = nodes[c.i].id, b = nodes[c.j].id; adj[a].push(b); adj[b].push(a); edges.push([a, b]); });
    Object.values(adj).forEach((l) => l.sort());
    const G = { nodes, adj, edges, pos: Object.fromEntries(nodes.map((nd) => [nd.id, nd])) };
    if (!o.ok || o.ok(G)) return G;
  }
  throw new Error("Kunde inte skapa en graf");
}
const ids = (G) => G.nodes.map((n) => n.id).sort();

// Bredden först: målet testas när noden tas ut ur kön (eller när den upptäcks, om discover är satt).
function bfs(G, start, goal, opt = {}) {
  const q = [start], seen = new Set([start]), parent = { [start]: null }, dist = { [start]: 0 }, order = [], steps = [];
  let found = false;
  while (q.length) {
    const cur = q.shift();
    order.push(cur);
    if (cur === goal && !opt.discover) { found = true; steps.push({ taken: cur, added: [], queue: q.slice() }); break; }
    const added = [];
    for (const nb of G.adj[cur]) {
      if (seen.has(nb)) continue;
      seen.add(nb); parent[nb] = cur; dist[nb] = dist[cur] + 1; q.push(nb); added.push(nb);
      if (opt.discover && nb === goal) { found = true; break; }
    }
    steps.push({ taken: cur, added, queue: q.slice() });
    if (found) break;
  }
  return { order, parent, dist, steps, found };
}
function pathTo(parent, goal) { if (!(goal in parent)) return null; const p = []; for (let c = goal; c != null; c = parent[c]) p.unshift(c); return p; }
function farNode(G, start, min, r) { const d = bfs(G, start).dist; const c = Object.keys(d).filter((k) => d[k] >= min); return c.length ? pick(r, c.sort()) : null; }
function validPath(G, p, start, goal) { if (!p || p.length < 2 || p[0] !== start || p[p.length - 1] !== goal) return false; for (let i = 1; i < p.length; i++) if (!G.adj[p[i - 1]].includes(p[i])) return false; return new Set(p).size === p.length; }
function allPaths(G, a, b) { const out = [], seen = new Set([a]); (function go(c, p) { if (c === b) { out.push(p.slice()); return; } for (const nb of G.adj[c]) if (!seen.has(nb)) { seen.add(nb); p.push(nb); go(nb, p); p.pop(); seen.delete(nb); } })(a, [a]); return out; }

/* ================= Rita ================= */
// o: cls{id}, badge{id}, tag{id}, pathEdges Set, weights{}, extra[[a,b]], arrows{child:parent}, click
function graphSVG(G, o = {}) {
  const cls = o.cls || {}, badge = o.badge || {}, tag = o.tag || {}, pe = o.pathEdges || new Set(), arrows = o.arrows || {};
  let e = "", w = "", nd = "";
  for (const [a, b] of G.edges) {
    const A = G.pos[a], B = G.pos[b], k = ek(a, b), dir = arrows[b] === a ? [a, b] : arrows[a] === b ? [b, a] : null;
    const onPath = pe.has(k);
    if (dir) {
      const P = G.pos[dir[0]], C = G.pos[dir[1]], dx = C.x - P.x, dy = C.y - P.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      e += `<line class="edge par${onPath ? " path" : ""}" x1="${P.x + ux * 19}" y1="${P.y + uy * 19}" x2="${C.x - ux * 23}" y2="${C.y - uy * 23}" marker-end="url(#arr)"/>`;
    } else e += `<line class="edge${onPath ? " path" : ""}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
    if (o.weights) { const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2; w += `<g class="wt"><rect x="${mx - 13}" y="${my - 9}" width="26" height="18" rx="9"/><text x="${mx}" y="${my + 4.5}">${o.weights[k]}</text></g>`; }
  }
  for (const [a, b] of o.extra || []) { const A = G.pos[a], B = G.pos[b]; e += `<line class="edge new" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`; }
  for (const n of G.nodes) {
    const c = cls[n.id] || "", t = tag[n.id];
    nd += `<g class="node ${c}" data-a="node" data-v="${n.id}"${o.click ? ` tabindex="0" role="button" aria-label="Nod ${n.id}${badge[n.id] != null && badge[n.id] !== "" ? ", " + esc(badge[n.id]) : ""}"` : ""} transform="translate(${n.x} ${n.y})">
      <circle r="18"/><text class="lt" y="6">${n.id}</text>
      ${badge[n.id] != null && badge[n.id] !== "" ? `<circle class="bd" cx="15" cy="-15" r="10"/><text class="bdt" x="15" y="-10.5">${esc(badge[n.id])}</text>` : ""}
      ${t ? `<text class="tg" y="35">${esc(t)}</text>` : ""}</g>`;
  }
  return `<svg class="graph${o.click ? " click" : ""}" viewBox="0 0 400 296" role="img" aria-label="Graf med noderna ${ids(G).join(", ")}">
    <defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="ah"/></marker></defs>
    ${e}${w}${nd}</svg>`;
}
const queueHTML = (q, o = {}) => `<div class="qrow${o.active ? " active" : ""}"${o.row != null ? ` data-a="row" data-v="${o.row}"` : ""}><span class="qend">UT ←</span><span class="chips">${q.length ? q.map((x, i) => `<button type="button" class="chip" data-a="${o.removable ? "unq" : "noop"}" data-v="${i}"${o.row != null ? ` data-r="${o.row}"` : ""}>${x}</button>`).join("") : `<span class="empty">tom</span>`}</span><span class="qend">← IN</span></div>`;
const palette = (letters, act = "pal") => `<div class="palette" aria-label="Bokstäver">${letters.map((l) => `<button type="button" data-a="${act}" data-v="${l}">${l}</button>`).join("")}</div>`;
const mcHTML = (name, opts, val, multi) => `<div class="mc">${opts.map((t, i) => { const on = multi ? (val || []).includes(i) : val === i; return `<button type="button" class="opt${on ? " on" : ""}" data-a="${name}" data-v="${i}" aria-pressed="${on}"><span class="box">${multi ? (on ? "✓" : "") : on ? "●" : ""}</span><span>${esc(t)}</span></button>`; }).join("")}</div>`;
const numHTML = (name, val, label, unit) => `<label class="num"><span>${label}</span><input inputmode="numeric" autocomplete="off" data-i="${name}" value="${esc(val ?? "")}">${unit ? `<span class="unit">${unit}</span>` : ""}</label>`;
const part = (label, html) => `<div class="part"><p class="pq">${label}</p>${html}</div>`;
const legend = (items) => `<div class="legend">${items.map(([c, t]) => `<span><i class="lg ${c}"></i>${t}</span>`).join("")}</div>`;

/* ================= Poäng ================= */
const byFrac = (k, n, max) => (k >= n ? max : max === 2 ? (k / n >= 0.75 ? 1 : 0) : k / n >= 2 / 3 ? max - 1 : k / n >= 1 / 3 ? max - 2 : 0);
const eqArr = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/* ================= Uppgifter ================= */
const Q = {};

Q.e1 = {
  level: "E", pts: 2, title: "Kön",
  gen(r) { const L = shuffle(r, "ABCDEFGHIJ".split("")); const q0 = L.slice(0, 3), nu = L.slice(3, 5).sort(); return { q0, nu, letters: L.slice(0, 6).sort() }; },
  blank: () => ({ q: [] }),
  solution: (d) => ({ q: d.q0.slice(1).concat(d.nu) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>Kön ser ut så här:</p>${queueHTML(d.q0)}
        <p>BFS tar ut nästa nod ur kön. Den noden har två grannar som inte är upptäckta än: <b>${d.nu[0]}</b> och <b>${d.nu[1]}</b>. Grannarna tas i bokstavsordning.</p>
        ${part("Hur ser kön ut efteråt? Klicka på bokstäverna i rätt ordning. Klicka på en bokstav i kön för att ta bort den.", queueHTML(ans.q, { removable: true }) + palette(d.letters))}`;
    };
    on(el, ctx, { pal: (v) => { if (!ans.q.includes(v)) ans.q.push(v); }, unq: (i) => ans.q.splice(+i, 1) }, draw);
  },
  grade(d, a) { const s = this.solution(d).q; if (eqArr(a.q, s)) return { score: 2, parts: [[1, "Rätt kö."]] }; const same = a.q.length === s.length && s.every((x) => a.q.includes(x)); return { score: same ? 1 : 0, parts: [[0, same ? "Rätt noder men fel ordning. Den som väntat längst står först, nya läggs sist." : "Fel kö. Den första noden tas ut, och de nya läggs sist."]] }; },
};

Q.e2 = {
  level: "E", pts: 3, title: "Ordningen",
  gen(r) { const G = genGraph(r); const start = pick(r, ids(G)); return { G, start }; },
  blank: () => ({ seq: [] }),
  solution: (d) => ({ seq: bfs(d.G, d.start).order }),
  view(el, d, ans, ctx) {
    const draw = () => {
      const badge = {}; ans.seq.forEach((x, i) => (badge[x] = i + 1));
      el.innerHTML = `<p>BFS startar i <b>${d.start}</b> och söker igenom hela grafen. Grannarna tas i bokstavsordning.</p>
        ${part("Klicka på noderna i den ordning som BFS tar ut dem ur kön. Börja med startnoden.", graphSVG(d.G, { click: !ctx.locked, badge, cls: Object.fromEntries(ans.seq.map((x) => [x, "done"])), tag: { [d.start]: "start" } }) + seqBar(ans.seq))}`;
    };
    on(el, ctx, { node: (v) => { if (!ans.seq.includes(v)) ans.seq.push(v); }, undo: () => ans.seq.pop(), clear: () => (ans.seq.length = 0) }, draw);
  },
  grade(d, a) { const s = this.solution(d).seq; let k = 0; while (k < s.length && a.seq[k] === s[k]) k++; const sc = byFrac(k, s.length, 3); return { score: sc, parts: [[sc === 3 ? 1 : 0, sc === 3 ? "Rätt ordning." : `De ${k} första är rätt. Rätt ordning: ${s.join(" ")}.`]] }; },
};

Q.e3 = {
  level: "E", pts: 2, title: "Ringarna",
  gen(r) { const G = genGraph(r); return { G, start: pick(r, ids(G)) }; },
  blank: () => ({ v: {} }),
  solution: (d) => ({ v: Object.fromEntries(Object.entries(bfs(d.G, d.start).dist).map(([k, x]) => [k, String(x)])) }),
  view(el, d, ans, ctx) {
    const vals = ["", "1", "2", "3", "4", "5", "6", "7", "8"];
    const draw = () => {
      const badge = { ...ans.v, [d.start]: "0" }, cls = {};
      Object.entries(badge).forEach(([k, x]) => (cls[k] = x === "" ? "" : "ring" + x));
      el.innerHTML = `<p>Hur många steg från startnoden <b>${d.start}</b> ligger varje nod? Det är ringen som BFS hittar noden i.</p>
        ${part("Klicka på en nod för att ändra talet. Varje klick ökar det med ett.", graphSVG(d.G, { click: !ctx.locked, badge, cls, tag: { [d.start]: "start" } }))}`;
    };
    on(el, ctx, { node: (v) => { if (v === d.start) return; const cur = ans.v[v] || ""; ans.v[v] = vals[(vals.indexOf(cur) + 1) % vals.length]; } }, draw);
  },
  grade(d, a) { const s = this.solution(d).v, keys = Object.keys(s).filter((k) => k !== d.start); const k = keys.filter((x) => a.v[x] === s[x]).length; const sc = byFrac(k, keys.length, 2); return { score: sc, parts: [[sc === 2 ? 1 : 0, `${k} av ${keys.length} rätt.`]] }; },
};

Q.e4 = {
  level: "E", pts: 2, title: "Läget mitt i sökningen",
  gen(r) { const G = genGraph(r, { ok: (G) => G.nodes.length >= 8 }); const start = pick(r, ids(G)); return { G, start, k: 4 }; },
  blank: () => ({ v: {} }),
  solution(d) { const b = bfs(d.G, d.start), opened = b.order.slice(0, d.k), q = b.steps[d.k - 1].queue, v = {}; ids(d.G).forEach((x) => (v[x] = opened.includes(x) ? "Ö" : q.includes(x) ? "K" : "–")); return { v }; },
  view(el, d, ans, ctx) {
    const vals = ["", "Ö", "K", "–"], cm = { "Ö": "done", K: "inq", "–": "undisc" };
    const draw = () => {
      el.innerHTML = `<p>BFS startar i <b>${d.start}</b>, och grannarna tas i bokstavsordning. Nu har BFS tagit ut <b>${d.k}</b> noder ur kön, och lagt in deras nya grannar.</p>
        ${part("Markera varje nod: <b>Ö</b> = öppnad (har tagits ut ur kön), <b>K</b> = ligger i kön, <b>–</b> = inte upptäckt än. Klicka på en nod för att byta.", graphSVG(d.G, { click: !ctx.locked, badge: ans.v, cls: Object.fromEntries(Object.entries(ans.v).map(([k, x]) => [k, cm[x] || ""])), tag: { [d.start]: "start" } }) + legend([["done", "Ö – öppnad"], ["inq", "K – i kön"], ["undisc", "– inte upptäckt"]]))}`;
    };
    on(el, ctx, { node: (v) => { const cur = ans.v[v] || ""; ans.v[v] = vals[(vals.indexOf(cur) + 1) % vals.length]; } }, draw);
  },
  grade(d, a) { const s = this.solution(d).v, keys = Object.keys(s); const k = keys.filter((x) => a.v[x] === s[x]).length; const sc = byFrac(k, keys.length, 2); return { score: sc, parts: [[sc === 2 ? 1 : 0, `${k} av ${keys.length} rätt.`]] }; },
};

const TF = [
  ["BFS hittar alltid en väg till målet om det finns någon väg.", true],
  ["BFS hittar den väg som har minst antal steg.", true],
  ["BFS tar alltid ut den nod som ligger närmast målet.", false],
  ["I BFS kan samma nod läggas in i kön flera gånger.", false],
  ["Alla noder på avstånd 2 från start tas ut innan någon nod på avstånd 3 tas ut.", true],
  ["BFS behöver veta var målet ligger för att kunna söka.", false],
  ["Kön kan bli väldigt lång när varje nod har många grannar.", true],
  ["BFS hittar alltid den kortaste vägen i kilometer på en karta.", false],
  ["En nods förälder är den nod som den upptäcktes från.", true],
];
Q.e5 = {
  level: "E", pts: 2, title: "Sant eller falskt",
  gen(r) { return { items: shuffle(r, TF.map((_, i) => i)).slice(0, 5) }; },
  blank: () => ({ v: [null, null, null, null, null] }),
  solution: (d) => ({ v: d.items.map((i) => TF[i][1]) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>Är påståendena sanna eller falska?</p><div class="tf">${d.items.map((it, j) => `<div class="tfrow"><span>${esc(TF[it][0])}</span><span class="tfb">
        <button type="button" class="opt sm${ans.v[j] === true ? " on" : ""}" data-a="tf" data-v="${j}:1" aria-pressed="${ans.v[j] === true}">Sant</button>
        <button type="button" class="opt sm${ans.v[j] === false ? " on" : ""}" data-a="tf" data-v="${j}:0" aria-pressed="${ans.v[j] === false}">Falskt</button></span></div>`).join("")}</div>`;
    };
    on(el, ctx, { tf: (v) => { const [j, b] = v.split(":"); ans.v[+j] = b === "1"; } }, draw);
  },
  grade(d, a) { const s = this.solution(d).v, k = s.filter((x, i) => a.v[i] === x).length; return { score: k === 5 ? 2 : k === 4 ? 1 : 0, parts: [[k === 5 ? 1 : 0, `${k} av 5 rätt.`]] }; },
};

Q.c1 = {
  level: "C", pts: 3, title: "Kör kön",
  gen(r) { const G = genGraph(r, { ok: (G) => G.nodes.length >= 8 }); return { G, start: pick(r, ids(G)), k: 4 }; },
  blank: () => ({ rows: [[], [], [], []], act: 0 }),
  solution(d) { const b = bfs(d.G, d.start); return { rows: b.steps.slice(0, d.k).map((s) => s.queue.slice()), act: 0 }; },
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>BFS startar i <b>${d.start}</b>, och grannarna tas i bokstavsordning.</p>${graphSVG(d.G, { tag: { [d.start]: "start" } })}
        ${part(`Hur ser kön ut efter vart och ett av de ${d.k} första stegen? Ett steg = en nod tas ut och dess nya grannar läggs in. Klicka på en rad för att välja den, och sedan på bokstäverna.`,
        `<div class="qtable"><div class="qlab">Från början</div>${queueHTML([d.start])}
        ${ans.rows.map((q, i) => `<div class="qlab">Efter steg ${i + 1}</div>${queueHTML(q, { removable: true, row: i, active: !ctx.locked && ans.act === i })}`).join("")}</div>${ctx.locked ? "" : palette(ids(d.G))}`)}`;
    };
    on(el, ctx, { row: (v) => (ans.act = +v), pal: (v) => { const q = ans.rows[ans.act]; if (!q.includes(v)) q.push(v); }, unq: (i, t) => { ans.act = +t.dataset.r; ans.rows[ans.act].splice(+i, 1); } }, draw);
  },
  grade(d, a) { const s = this.solution(d).rows, k = s.filter((q, i) => eqArr(a.rows[i] || [], q)).length; return { score: [0, 0, 1, 2, 3][k], parts: [[k === 4 ? 1 : 0, `${k} av 4 rader rätt.`]] }; },
};

Q.c2 = {
  level: "C", pts: 3, title: "Föräldrar och väg",
  gen(r) { for (;;) { const G = genGraph(r); const start = pick(r, ids(G)); const goal = farNode(G, start, 3, r); if (goal) return { G, start, goal }; } },
  blank: () => ({ par: {}, seq: [] }),
  solution(d) { const b = bfs(d.G, d.start); const par = {}; ids(d.G).forEach((x) => x !== d.start && (par[x] = b.parent[x])); return { par, seq: pathTo(b.parent, d.goal) }; },
  view(el, d, ans, ctx) {
    const draw = () => {
      const pe = new Set(); for (let i = 1; i < ans.seq.length; i++) pe.add(ek(ans.seq[i - 1], ans.seq[i]));
      const arrows = {}; Object.entries(ans.par).forEach(([k, p]) => p && d.G.adj[k].includes(p) && (arrows[k] = p));
      el.innerHTML = `<p>BFS startar i <b>${d.start}</b> och söker igenom hela grafen. Grannarna tas i bokstavsordning. Varje nod får en förälder: den nod som den upptäcktes från (<i>Kom från</i>).</p>
        ${graphSVG(d.G, { click: !ctx.locked, arrows, pathEdges: pe, badge: Object.fromEntries(ans.seq.map((x, i) => [x, i + 1])), tag: { [d.start]: "start", [d.goal]: "mål" } })}
        ${part("a) Välj föräldern för varje nod. Pilarna i grafen visar dina val.", `<div class="pargrid">${ids(d.G).filter((x) => x !== d.start).map((x) => `<label><b>${x}</b> kom från <select data-i="par:${x}"${ctx.locked ? " disabled" : ""}><option value="">–</option>${d.G.adj[x].map((p) => `<option${ans.par[x] === p ? " selected" : ""}>${p}</option>`).join("")}</select></label>`).join("")}</div>`)}
        ${part(`b) Vilken väg hittar BFS från <b>${d.start}</b> till <b>${d.goal}</b>? Klicka på noderna i ordning, från start till mål.`, seqBar(ans.seq))}`;
    };
    on(el, ctx, { node: (v) => { if (!ans.seq.includes(v)) ans.seq.push(v); }, undo: () => ans.seq.pop(), clear: () => (ans.seq.length = 0), par: (v, t) => (ans.par[v] = t.value) }, draw);
  },
  grade(d, a) { const s = this.solution(d), keys = Object.keys(s.par), k = keys.filter((x) => a.par[x] === s.par[x]).length, p1 = byFrac(k, keys.length, 2), p2 = eqArr(a.seq, s.seq) ? 1 : 0;
    return { score: p1 + p2, parts: [[p1 === 2 ? 1 : 0, `a) ${k} av ${keys.length} föräldrar rätt.`], [p2, p2 ? "b) Rätt väg." : `b) Fel väg. Rätt: ${s.seq.join(" → ")}.`]] }; },
};

// Labyrint: rutnät 8 × 6, grannar i ordningen N, Ö, S, V.
function mazeBFS(m) {
  const { W, H, wall, s, g } = m, q = [s], seen = new Set([s]), par = { [s]: null }, order = [];
  while (q.length) { const c = q.shift(); order.push(c); if (c === g) break; const x = c % W, y = Math.floor(c / W);
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const nx = x + dx, ny = y + dy, n = ny * W + nx; if (nx < 0 || ny < 0 || nx >= W || ny >= H || wall[n] || seen.has(n)) continue; seen.add(n); par[n] = c; q.push(n); } }
  return { order, par, found: order[order.length - 1] === g };
}
Q.c3 = {
  level: "C", pts: 3, title: "Labyrinten",
  gen(r) { const W = 8, H = 6;
    for (;;) { const wall = Array.from({ length: W * H }, () => r() < 0.3); const s = ri(r, 0, H - 1) * W, g = ri(r, 0, H - 1) * W + W - 1; wall[s] = wall[g] = false;
      const m = { W, H, wall, s, g }, b = mazeBFS(m); if (!b.found) continue; const len = pathTo(b.par, g).length - 1; if (len < 8 || b.order.length < 14) continue;
      const k = ri(r, 6, Math.min(12, b.order.length - 2)); return { ...m, k }; } },
  blank: () => ({ a: "", b: "", cell: null }),
  solution(d) { const b = mazeBFS(d); return { a: String(pathTo(b.par, d.g).length - 1), b: String(b.order.length), cell: b.order[d.k - 1] }; },
  view(el, d, ans, ctx) {
    const draw = () => {
      let cells = "";
      for (let i = 0; i < d.W * d.H; i++) { const lab = i === d.s ? "S" : i === d.g ? "M" : ""; cells += d.wall[i] ? `<span class="mz wall"></span>` : `<button type="button" class="mz${ans.cell === i ? " on" : ""}${lab ? " end" : ""}" data-a="cell" data-v="${i}" aria-label="Ruta ${i % d.W + 1}, rad ${Math.floor(i / d.W) + 1}${lab ? (lab === "S" ? ", start" : ", mål") : ""}">${lab}</button>`; }
      el.innerHTML = `<p>BFS söker från <b>S</b> till <b>M</b>. Från varje ruta går man ett steg norr, öster, söder eller väster – i den ordningen (N är uppåt). Svarta rutor är väggar. Målet testas när en ruta tas ut ur kön.</p>
        <div class="maze" style="--w:${d.W}">${cells}</div>
        ${part("a) Hur många steg är den kortaste vägen från S till M?", numHTML("a", ans.a, "Svar:", "steg"))}
        ${part("b) Hur många rutor har tagits ut ur kön när BFS tar ut M? Räkna med både S och M.", numHTML("b", ans.b, "Svar:", "rutor"))}
        ${part(`c) Klicka på den ruta som tas ut ur kön som nummer <b>${d.k}</b>. S är nummer 1.`, "")}`;
    };
    on(el, ctx, { cell: (v) => (ans.cell = +v), a: (v, t) => (ans.a = t.value.trim()), b: (v, t) => (ans.b = t.value.trim()) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.a === s.a, a.b === s.b, a.cell === s.cell];
    return { score: p.filter(Boolean).length, parts: [[+p[0], p[0] ? "a) Rätt." : `a) Fel. Rätt: ${s.a} steg.`], [+p[1], p[1] ? "b) Rätt." : `b) Fel. Rätt: ${s.b} rutor.`], [+p[2], p[2] ? "c) Rätt ruta." : "c) Fel ruta."]] }; },
};

const WHY = ["Eleven tog den nod som lades in senast, i stället för den som har väntat längst.", "Eleven lade in en nod som redan var upptäckt.", "Eleven lade in de nya grannarna i fel ordning.", "Eleven slutade söka för tidigt."];
const WTYPE = ["late", "dup", "order"];
function faultyRun(G, start, steps, err, type) {
  const q = [start], seen = new Set([start]), rows = [];
  for (let s = 0; s < steps; s++) {
    if (!q.length) return null;
    if (s === err && type === "late" && q.length < 2) return null;
    const cur = s === err && type === "late" ? q.pop() : q.shift();
    let added = G.adj[cur].filter((nb) => !seen.has(nb));
    if (s === err && type === "dup") { const d = G.adj[cur].filter((nb) => seen.has(nb)); if (!d.length) return null; added = added.concat(d[0]).sort(); }
    if (s === err && type === "order") { if (added.length < 2) return null; added = added.slice().reverse(); }
    added.forEach((nb) => seen.add(nb)); q.push(...added);
    rows.push({ taken: cur, added, queue: q.slice() });
  }
  return rows;
}
Q.c4 = {
  level: "C", pts: 2, title: "Hitta felet",
  gen(r) { for (;;) { const G = genGraph(r); const start = pick(r, ids(G)); for (const type of shuffle(r, WTYPE)) for (const err of shuffle(r, [1, 2, 3])) { const rows = faultyRun(G, start, err + 3, err, type); if (rows) return { G, start, rows, err, type }; } } },
  blank: () => ({ row: null, why: null }),
  solution: (d) => ({ row: d.err, why: WTYPE.indexOf(d.type) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>En elev har kört BFS från <b>${d.start}</b> på grafen nedan, med grannarna i bokstavsordning. I ett av stegen blev det fel. (Stegen efter felet följer reglerna igen, men utgår från elevens felaktiga kö.)</p>
        ${graphSVG(d.G, { tag: { [d.start]: "start" } })}
        ${part("a) Klicka på det steg där det första felet görs.", `<div class="trace" role="radiogroup"><div class="tr th"><span>Steg</span><span>Tas ut</span><span>Läggs in</span><span>Kön efteråt (UT … IN)</span></div>
          ${d.rows.map((x, i) => `<button type="button" class="tr${ans.row === i ? " on" : ""}" data-a="row" data-v="${i}" role="radio" aria-checked="${ans.row === i}"><span>${i + 1}</span><span>${x.taken}</span><span>${x.added.join(", ") || "–"}</span><span>${x.queue.join(" ") || "tom"}</span></button>`).join("")}</div>`)}
        ${part("b) Vad gjorde eleven fel?", mcHTML("why", WHY, ans.why))}`;
    };
    on(el, ctx, { row: (v) => (ans.row = +v), why: (v) => (ans.why = +v) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.row === s.row, a.why === s.why]; return { score: +p[0] + +p[1], parts: [[+p[0], p[0] ? "a) Rätt steg." : `a) Fel. Felet görs i steg ${s.row + 1}.`], [+p[1], p[1] ? "b) Rätt förklaring." : "b) Fel förklaring."]] }; },
};

const NOWAY = ["BFS fortsätter söka i all evighet.", "BFS tar slut på noder i kön och kan då säga säkert att det inte finns någon väg.", "BFS hoppar över till den nod som ligger närmast målet.", "BFS ger tillbaka vägen till den nod som ligger närmast målet."];
Q.c5 = {
  level: "C", pts: 2, title: "Ingen väg",
  gen(r) { for (;;) { const G = genGraph(r, { cut: true, n: ri(r, 9, 10) }); const L = ids(G).filter((x) => G.pos[x].gx <= 1), R = ids(G).filter((x) => G.pos[x].gx >= 2); const left = r() < 0.5; return { G, start: pick(r, left ? L : R), goal: pick(r, left ? R : L) }; } },
  blank: () => ({ mc: null, n: "" }),
  solution: (d) => ({ mc: 1, n: String(bfs(d.G, d.start, d.goal).order.length) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>BFS ska hitta en väg från <b>${d.start}</b> till <b>${d.goal}</b>.</p>${graphSVG(d.G, { tag: { [d.start]: "start", [d.goal]: "mål" } })}
        ${part("a) Vad händer?", mcHTML("mc", NOWAY, ans.mc))}
        ${part("b) Hur många noder tas ut ur kön innan BFS slutar? Räkna med startnoden.", numHTML("n", ans.n, "Svar:", "noder"))}`;
    };
    on(el, ctx, { mc: (v) => (ans.mc = +v), n: (v, t) => (ans.n = t.value.trim()) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.mc === s.mc, a.n === s.n]; return { score: +p[0] + +p[1], parts: [[+p[0], p[0] ? "a) Rätt." : "a) Fel."], [+p[1], p[1] ? "b) Rätt." : `b) Fel. Rätt: ${s.n} noder.`]] }; },
};

const REASONS = [["BFS tar ut noderna i ordning efter hur många steg de ligger från start.", true], ["Alla noder på avstånd d läggs i kön innan någon nod på avstånd d + 1 tas ut.", true], ["Första gången målet tas ut ur kön har det därför kommit dit via så få steg som möjligt.", true],
  ["BFS väljer alltid den granne som ligger närmast målet.", false], ["BFS provar alla vägar och jämför deras längd när sökningen är klar.", false], ["Kön sorteras så att den kortaste vägen alltid står först.", false]];
Q.a1 = {
  level: "A", pts: 2, title: "Varför blir vägen kortast?",
  gen(r) { return { ord: shuffle(r, REASONS.map((_, i) => i)) }; },
  blank: () => ({ sel: [] }),
  solution: (d) => ({ sel: d.ord.map((x, i) => (REASONS[x][1] ? i : -1)).filter((i) => i >= 0) }),
  view(el, d, ans, ctx) {
    const draw = () => { el.innerHTML = `<p>BFS hittar alltid en väg med så få steg som möjligt.</p>${part("Välj de <b>tre</b> påståenden som tillsammans förklarar varför.", mcHTML("sel", d.ord.map((i) => REASONS[i][0]), ans.sel, true))}`; };
    on(el, ctx, { sel: (v) => { const i = +v, j = ans.sel.indexOf(i); if (j >= 0) ans.sel.splice(j, 1); else ans.sel.push(i); } }, draw);
  },
  grade(d, a) { const right = a.sel.filter((i) => REASONS[d.ord[i]][1]).length, wrong = a.sel.length - right, k = right - wrong; return { score: k >= 3 ? 2 : k === 2 ? 1 : 0, parts: [[k >= 3 ? 1 : 0, `${right} rätta och ${wrong} felaktiga val.`]] }; },
};

const KMWHY = ["BFS räknar hur många steg vägen har, inte hur lång den är i kilometer.", "BFS väljer alltid den kortaste vägen först.", "BFS tar slut på noder innan den hittar den kortaste vägen.", "BFS tar alltid vägen åt det håll som målet ligger."];
Q.a2 = {
  level: "A", pts: 3, title: "Steg eller kilometer?",
  gen(r) {
    for (;;) {
      const G = genGraph(r, { extra: 0.45 }); const start = pick(r, ids(G)); const goal = farNode(G, start, 3, r); if (!goal) continue;
      const bp = pathTo(bfs(G, start).parent, goal), onB = new Set(); for (let i = 1; i < bp.length; i++) onB.add(ek(bp[i - 1], bp[i]));
      const weights = {}; G.edges.forEach(([a, b]) => { const k = ek(a, b); weights[k] = onB.has(k) ? ri(r, 6, 9) : ri(r, 1, 4); });
      const paths = allPaths(G, start, goal).map((p) => ({ p, km: p.slice(1).reduce((s, x, i) => s + weights[ek(p[i], x)], 0) }));
      const min = Math.min(...paths.map((x) => x.km)), best = paths.filter((x) => x.km === min);
      const minSteps = Math.min(...paths.map((x) => x.p.length));
      if (best.length !== 1 || best[0].p.length === minSteps) continue;
      return { G, start, goal, weights, km: best[0].p, kmMin: min, steps: minSteps - 1 };
    }
  },
  blank: () => ({ p1: [], p2: [], mc: null, act: 1 }),
  solution(d) { return { p1: pathTo(bfs(d.G, d.start).parent, d.goal), p2: d.km.slice(), mc: 0, act: 1 }; },
  view(el, d, ans, ctx) {
    const draw = () => {
      const cur = ans.act === 1 ? ans.p1 : ans.p2, pe = new Set(); for (let i = 1; i < cur.length; i++) pe.add(ek(cur[i - 1], cur[i]));
      el.innerHTML = `<p>Talen på kanterna är vägarnas längd i kilometer. BFS söker från <b>${d.start}</b> till <b>${d.goal}</b> och bryr sig inte om kilometerna. Grannarna tas i bokstavsordning.</p>
        ${graphSVG(d.G, { click: !ctx.locked, weights: d.weights, pathEdges: pe, badge: Object.fromEntries(cur.map((x, i) => [x, i + 1])), tag: { [d.start]: "start", [d.goal]: "mål" } })}
        <div class="seg" role="tablist">${[1, 2].map((i) => `<button type="button" role="tab" class="${ans.act === i ? "on" : ""}" data-a="act" data-v="${i}" aria-selected="${ans.act === i}">${i === 1 ? "a) Vägen BFS hittar" : "b) Kortaste vägen i km"}</button>`).join("")}</div>
        ${part(ans.act === 1 ? "a) Klicka på den väg som BFS hittar, från start till mål." : "b) Klicka på den väg som är kortast i kilometer, från start till mål.", seqBar(cur))}
        <p class="mini">a) ${ans.p1.join(" → ") || "–"} · b) ${ans.p2.join(" → ") || "–"}</p>
        ${part("c) Varför hittar BFS inte den kortaste vägen i kilometer?", mcHTML("mc", KMWHY, ans.mc))}`;
    };
    const cur = () => (ans.act === 1 ? ans.p1 : ans.p2);
    on(el, ctx, { act: (v) => (ans.act = +v), node: (v) => { if (!cur().includes(v)) cur().push(v); }, undo: () => cur().pop(), clear: () => (cur().length = 0), mc: (v) => (ans.mc = +v) }, draw);
  },
  grade(d, a) { const p1 = validPath(d.G, a.p1, d.start, d.goal) && a.p1.length - 1 === d.steps, p2 = eqArr(a.p2, d.km), p3 = a.mc === 0;
    return { score: +p1 + +p2 + +p3, parts: [[+p1, p1 ? "a) Rätt." : `a) Fel. BFS hittar en väg med ${d.steps} steg.`], [+p2, p2 ? "b) Rätt." : `b) Fel. Kortast: ${d.km.join(" → ")} (${d.kmMin} km).`], [+p3, p3 ? "c) Rätt." : "c) Fel."]] }; },
};

const MEM = ["Ungefär 1 kB", "Ungefär 1 MB", "Ungefär 1 GB", "Ungefär 1 TB"];
const PROB = ["Hitta kortaste vägen mellan två rum i ett hus med 20 rum.", "Hitta hur många byten det är mellan två stationer i tunnelbanan.", "Hitta vägen ut ur en labyrint med 10 × 10 rutor.", "Hitta en lösning som ligger 15 drag bort i ett pussel där varje ställning har 10 möjliga drag."];
Q.a3 = {
  level: "A", pts: 3, title: "Hur stor blir kön?",
  gen(r) { return { b: ri(r, 3, 5), d: ri(r, 4, 6), ord: shuffle(r, [0, 1, 2, 3]) }; },
  blank: () => ({ a: "", m1: null, m2: null }),
  solution: (d) => ({ a: String(d.b ** d.d), m1: 2, m2: d.ord.indexOf(3) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>Tänk dig ett stort sökproblem där varje nod har <b>${d.b}</b> nya grannar. Startnoden har alltså ${d.b} grannar på avstånd 1, och var och en av dem har ${d.b} nya grannar på avstånd 2, och så vidare.</p>
        ${part(`a) Hur många noder ligger på avstånd <b>${d.d}</b> från start?`, numHTML("a", ans.a, "Svar:", "noder"))}
        ${part("b) Nu har varje nod 10 nya grannar. När BFS har kommit till avstånd 6 ligger ungefär alla noder på avstånd 6 i kön samtidigt. Varje nod i kön tar 1 kB minne. Hur mycket minne behöver kön?", mcHTML("m1", MEM, ans.m1))}
        ${part("c) I vilket av problemen är BFS ett dåligt val, för att kön blir för stor?", mcHTML("m2", d.ord.map((i) => PROB[i]), ans.m2))}`;
    };
    on(el, ctx, { a: (v, t) => (ans.a = t.value.replace(/\s/g, "")), m1: (v) => (ans.m1 = +v), m2: (v) => (ans.m2 = +v) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.a === s.a, a.m1 === s.m1, a.m2 === s.m2]; return { score: p.filter(Boolean).length, parts: [[+p[0], p[0] ? "a) Rätt." : `a) Fel. ${d.b} upphöjt till ${d.d} = ${s.a}.`], [+p[1], p[1] ? "b) Rätt." : "b) Fel. 10⁶ = 1 000 000 noder × 1 kB ≈ 1 GB."], [+p[2], p[2] ? "c) Rätt." : "c) Fel."]] }; },
};

const GOALT = ["Ja. Målet upptäcks från en nod som ligger så nära start som möjligt, så vägen blir lika kort.", "Nej. Man missar kortare vägar som skulle ha hittats senare.", "Bara om målet ligger nära starten.", "Nej. Vägen blir alltid ett steg längre."];
Q.a4 = {
  level: "A", pts: 3, title: "När testas målet?",
  gen(r) { for (;;) { const G = genGraph(r); const start = pick(r, ids(G)); const goal = farNode(G, start, 2, r); if (!goal) continue; const n1 = bfs(G, start, goal).order.length, n2 = bfs(G, start, goal, { discover: true }).order.length; if (n1 - n2 >= 2) return { G, start, goal }; } },
  blank: () => ({ a: "", b: "", mc: null }),
  solution: (d) => ({ a: String(bfs(d.G, d.start, d.goal).order.length), b: String(bfs(d.G, d.start, d.goal, { discover: true }).order.length), mc: 0 }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>BFS söker från <b>${d.start}</b> till <b>${d.goal}</b>, med grannarna i bokstavsordning.</p>${graphSVG(d.G, { tag: { [d.start]: "start", [d.goal]: "mål" } })}
        ${part("a) Som vanligt testas målet när en nod <b>tas ut</b> ur kön. Hur många noder har tagits ut när BFS stannar? Räkna med start och mål.", numHTML("a", ans.a, "Svar:", "noder"))}
        ${part("b) Nu testas målet i stället när en nod <b>upptäcks</b> (läggs in i kön). BFS stannar så fort målet upptäcks. Hur många noder har tagits ut ur kön då?", numHTML("b", ans.b, "Svar:", "noder"))}
        ${part("c) Blir vägen fortfarande den med minst antal steg om man testar målet när det upptäcks?", mcHTML("mc", GOALT, ans.mc))}`;
    };
    on(el, ctx, { a: (v, t) => (ans.a = t.value.trim()), b: (v, t) => (ans.b = t.value.trim()), mc: (v) => (ans.mc = +v) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.a === s.a, a.b === s.b, a.mc === s.mc]; return { score: p.filter(Boolean).length, parts: [[+p[0], p[0] ? "a) Rätt." : `a) Fel. Rätt: ${s.a}.`], [+p[1], p[1] ? "b) Rätt." : `b) Fel. Rätt: ${s.b}.`], [+p[2], p[2] ? "c) Rätt." : "c) Fel."]] }; },
};

function distWith(G, start, goal, extra) { const H = { ...G, adj: Object.fromEntries(Object.entries(G.adj).map(([k, v]) => [k, v.slice()])) }; for (const [a, b] of extra) { H.adj[a].push(b); H.adj[b].push(a); } return bfs(H, start).dist[goal]; }
Q.a5 = {
  level: "A", pts: 2, title: "Bygg om grafen",
  gen(r) { for (;;) { const G = genGraph(r, { n: ri(r, 9, 10), extra: 0.15 }); const start = pick(r, ids(G)); const goal = farNode(G, start, 4, r); if (!goal) continue; const D = bfs(G, start).dist[goal], T = D - 2;
    const sols = []; const L = ids(G); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (G.adj[a].includes(b)) continue; if (distWith(G, start, goal, [[a, b]]) === T) sols.push([a, b]); }
    if (sols.length) return { G, start, goal, D, T, sol: sols[0] }; } },
  blank: () => ({ add: [], sel: null }),
  solution: (d) => ({ add: [d.sol.slice()], sel: null }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>Just nu hittar BFS en väg från <b>${d.start}</b> till <b>${d.goal}</b> som är <b>${d.D}</b> steg lång.</p>
        ${part(`Lägg till <b>exakt en</b> ny kant så att den kortaste vägen från ${d.start} till ${d.goal} blir <b>exakt ${d.T}</b> steg. Klicka på två noder för att dra en kant mellan dem. Klicka på samma två noder igen för att ta bort den.`,
        graphSVG(d.G, { click: !ctx.locked, extra: ans.add, cls: ans.sel ? { [ans.sel]: "sel" } : {}, tag: { [d.start]: "start", [d.goal]: "mål" } }) + `<div class="seqbar"><span>Nya kanter: ${ans.add.map(([a, b]) => a + "–" + b).join(", ") || "inga"}</span>${ctx.locked ? "" : `<button type="button" class="btn sm" data-a="clear">Ta bort alla</button>`}</div>`)}`;
    };
    on(el, ctx, {
      node: (v) => { if (!ans.sel) { ans.sel = v; return; } if (ans.sel === v) { ans.sel = null; return; } const a = ans.sel, b = v; ans.sel = null; if (d.G.adj[a].includes(b)) return; const k = ek(a, b), i = ans.add.findIndex(([x, y]) => ek(x, y) === k); if (i >= 0) ans.add.splice(i, 1); else ans.add.push([a, b]); },
      clear: () => { ans.add.length = 0; ans.sel = null; },
    }, draw);
  },
  grade(d, a) { if (a.add.length !== 1) return { score: 0, parts: [[0, a.add.length ? "Du lade till mer än en kant." : "Ingen kant tillagd."]] }; const n = distWith(d.G, d.start, d.goal, a.add);
    return n === d.T ? { score: 2, parts: [[1, `Rätt – nu är vägen ${n} steg.`]] } : { score: n < d.D ? 1 : 0, parts: [[0, `Med din kant blir vägen ${n} steg, inte ${d.T}.`]] }; },
};

const ORDER = ["e1", "e2", "e3", "e4", "e5", "c1", "c2", "c3", "c4", "c5", "a1", "a2", "a3", "a4", "a5"];
const PRACTICE = ["e1", "e2", "e3", "e4", "c1", "c2", "c3", "c4", "a2", "a4"];

/* ================= Delade delar ================= */
function seqBar(seq) { return `<div class="seqbar"><span>${seq.length ? seq.join(" → ") : "Inga noder valda än."}</span><button type="button" class="btn sm" data-a="undo">Ångra</button><button type="button" class="btn sm" data-a="clear">Rensa</button></div>`; }
// Kopplar klick och inmatning till en uppgift. Ritar om efter klick; inmatningsfält ritas inte om, så att markören stannar.
function on(el, ctx, H, draw) {
  draw();
  if (ctx.locked) { el.querySelectorAll("input,select").forEach((x) => (x.disabled = true)); el.classList.add("locked"); return; }
  const fire = (t, ev) => { const a = t.dataset.a || t.dataset.i?.split(":")[0], v = t.dataset.v ?? t.dataset.i?.split(":")[1]; if (!H[a]) return; H[a](v, t, ev); };
  el.onclick = (e) => { const t = e.target.closest("[data-a]"); if (!t || !el.contains(t) || !H[t.dataset.a]) return; fire(t, e); redraw(); };
  el.onkeydown = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("g[data-a]")) { e.preventDefault(); const id = e.target.dataset.v; fire(e.target, e); redraw(); el.querySelector(`g[data-v="${id}"]`)?.focus(); } };
  el.oninput = (e) => { const t = e.target.closest("[data-i]"); if (!t) return; fire(t, e); ctx.onChange && ctx.onChange(); if (t.tagName === "SELECT") redraw(); };
  function redraw() { const f = document.activeElement && el.contains(document.activeElement) && document.activeElement.dataset.v; draw(); if (ctx.locked) return; ctx.onChange && ctx.onChange(); if (f) { const b = el.querySelector(`button[data-v="${CSS.escape(f)}"]`); if (b && document.activeElement === document.body) b.focus({ preventScroll: true }); } }
}

const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const normNick = (n) => String(n || "").replace(/\s+/g, " ").trim().toLowerCase();
const seedFor = (code, nick) => "bfs1|" + normCode(code) + "|" + normNick(nick);
function makeTest(code, nick) { const base = seedFor(code, nick); return ORDER.map((id) => ({ id, data: Q[id].gen(rng(base + "|" + id)) })); }
function gradeAll(test, answers) { return test.map(({ id, data }) => { const a = answers[id] || Q[id].blank(); const g = Q[id].grade(data, a); return { id, score: g.score, max: Q[id].pts, parts: g.parts }; }); }
function answered(id, a) { if (!a) return false; return JSON.stringify(a) !== JSON.stringify(Q[id].blank()); }

window.BFSB = { Q, ORDER, PRACTICE, rng, hash, bfs, pathTo, genGraph, graphSVG, queueHTML, mcHTML, makeTest, gradeAll, answered, seedFor, normCode, normNick, esc };
})();
