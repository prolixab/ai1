/*
 * Bredden först i träd – kunskapsbedömning.
 * Träd, BFS, uppgifter (generering, visning, rättning, lösning) och delade vyer.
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
const LETTERS = "ABCDEFGHIJKLMNOP".split("");

/* ================= Träd ================= */
// T = { root, ch: { nod: [barn från vänster till höger] } }. Ritas med roten överst och barnen i ordning från vänster till höger.
function treeG(T) {
  const ch = {}, lv = { [T.root]: 0 }, par = { [T.root]: null }, order = [T.root];
  for (let i = 0; i < order.length; i++) { const p = order[i]; ch[p] = (T.ch[p] || []).slice(); ch[p].forEach((c) => { lv[c] = lv[p] + 1; par[c] = p; order.push(c); }); }
  const leaves = []; (function walk(n) { if (!ch[n].length) leaves.push(n); else ch[n].forEach(walk); })(T.root);
  const step = leaves.length > 1 ? Math.min(78, 344 / (leaves.length - 1)) : 0, x = {};
  leaves.forEach((l, i) => (x[l] = 200 + (i - (leaves.length - 1) / 2) * step));
  (function place(n) { if (!ch[n].length) return x[n]; const xs = ch[n].map(place); return (x[n] = (xs[0] + xs[xs.length - 1]) / 2); })(T.root);
  const nodes = order.map((id) => ({ id, x: Math.round(x[id]), y: 38 + lv[id] * 70 }));
  const edges = []; order.forEach((p) => ch[p].forEach((c) => edges.push([p, c])));
  return { T: { root: T.root, ch }, root: T.root, nodes, adj: ch, edges, lv, par, pos: Object.fromEntries(nodes.map((n) => [n.id, n])), depth: Math.max(...Object.values(lv)) };
}
function genTree(r, o = {}) {
  const [nMin, nMax] = o.n || [9, 12], D = o.depth || 3;
  for (let tries = 0; tries < 5000; tries++) {
    const ch = { 0: [] }, lv = { 0: 0 }; let cnt = 1, level = [0];
    for (let L = 0; L < D; L++) {
      const next = [];
      for (const p of level) { const k = L === 0 ? ri(r, 2, 3) : pick(r, [0, 0, 1, 1, 2, 2, 3]); for (let i = 0; i < k; i++) { ch[p].push(cnt); ch[cnt] = []; lv[cnt] = L + 1; next.push(cnt++); } }
      level = next;
    }
    if (cnt < nMin || cnt > nMax || !level.length) continue;
    const letters = shuffle(r, LETTERS.slice(0, cnt)), T = { root: letters[0], ch: {} };
    Object.keys(ch).forEach((k) => (T.ch[letters[k]] = ch[k].map((c) => letters[c])));
    const G = treeG(T);
    if (G.nodes.filter((n) => !G.adj[n.id].length).length > 8) continue;
    if (!o.ok || o.ok(G)) return G;
  }
  throw new Error("Kunde inte skapa ett träd");
}
const ids = (G) => G.nodes.map((n) => n.id).sort();
const withChild = (G, p, x) => { const ch = {}; Object.entries(G.T.ch).forEach(([k, v]) => (ch[k] = v.slice())); ch[p].push(x); ch[x] = []; return treeG({ root: G.root, ch }); };

// Bredden först: målet testas när noden tas ut ur kön (eller när den upptäcks, om discover är satt).
function bfs(G, start, goal, opt = {}) {
  start = start || G.root;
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

/* ================= Rita ================= */
// o: cls{id}, badge{id}, tag{id}, label{id}, pathEdges Set (nycklar "a-b"), arrows{barn:förälder}, click
function graphSVG(G, o = {}) {
  const cls = o.cls || {}, badge = o.badge || {}, tag = o.tag || {}, lab = o.label || {}, pe = o.pathEdges || new Set(), arrows = o.arrows || {};
  const H = Math.max(200, Math.max(...G.nodes.map((n) => n.y)) + 46);
  let e = "", nd = "";
  for (const [a, b] of G.edges) {
    const A = G.pos[a], B = G.pos[b], onPath = pe.has(a + "-" + b) || pe.has(b + "-" + a);
    if (arrows[b] === a) { const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
      e += `<line class="edge par${onPath ? " path" : ""}" x1="${A.x + ux * 19}" y1="${A.y + uy * 19}" x2="${B.x - ux * 23}" y2="${B.y - uy * 23}" marker-end="url(#arr)"/>`; }
    else e += `<line class="edge${onPath ? " path" : ""}${cls[b] && cls[b].includes("new") ? " new" : ""}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
  }
  for (const n of G.nodes) {
    const c = cls[n.id] || "", t = tag[n.id], text = n.id in lab ? lab[n.id] : n.id, hb = badge[n.id] != null && badge[n.id] !== "";
    nd += `<g class="node ${c}" data-a="node" data-v="${n.id}"${o.click ? ` tabindex="0" role="button" aria-label="Nod ${esc(text)}${hb ? ", " + esc(badge[n.id]) : ""}"` : ""} transform="translate(${n.x} ${n.y})">
      <circle r="18"/><text class="lt" y="6">${esc(text)}</text>
      ${hb ? `<circle class="bd" cx="15" cy="-15" r="10"/><text class="bdt" x="15" y="-10.5">${esc(badge[n.id])}</text>` : ""}
      ${t ? `<text class="tg" y="35">${esc(t)}</text>` : ""}</g>`;
  }
  return `<svg class="graph${o.click ? " click" : ""}" viewBox="0 0 400 ${H}" role="img" aria-label="Träd med roten ${G.root} och noderna ${ids(G).join(", ")}">
    <defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="ah"/></marker></defs>
    ${e}${nd}</svg>`;
}
const queueHTML = (q, o = {}) => `<div class="qrow${o.active ? " active" : ""}"${o.row != null ? ` data-a="row" data-v="${o.row}"` : ""}><span class="qend">UT ←</span><span class="chips">${q.length ? q.map((x, i) => `<button type="button" class="chip" data-a="${o.removable ? "unq" : "noop"}" data-v="${i}"${o.row != null ? ` data-r="${o.row}"` : ""}>${x}</button>`).join("") : `<span class="empty">tom</span>`}</span><span class="qend">← IN</span></div>`;
const palette = (letters, act = "pal") => `<div class="palette" aria-label="Bokstäver">${letters.map((l) => `<button type="button" data-a="${act}" data-v="${l}">${l}</button>`).join("")}</div>`;
const pickHTML = (name, letters, val) => `<div class="palette" role="radiogroup">${letters.map((l) => `<button type="button" class="${val === l ? "on" : ""}" data-a="${name}" data-v="${l}" role="radio" aria-checked="${val === l}">${l}</button>`).join("")}</div>`;
const mcHTML = (name, opts, val, multi) => `<div class="mc">${opts.map((t, i) => { const on = multi ? (val || []).includes(i) : val === i; return `<button type="button" class="opt${on ? " on" : ""}" data-a="${name}" data-v="${i}" aria-pressed="${on}"><span class="box">${multi ? (on ? "✓" : "") : on ? "●" : ""}</span><span>${esc(t)}</span></button>`; }).join("")}</div>`;
const numHTML = (name, val, label, unit) => `<label class="num"><span>${label}</span><input inputmode="numeric" autocomplete="off" data-i="${name}" value="${esc(val ?? "")}">${unit ? `<span class="unit">${unit}</span>` : ""}</label>`;
const part = (label, html) => `<div class="part"><p class="pq">${label}</p>${html}</div>`;
const legend = (items) => `<div class="legend">${items.map(([c, t]) => `<span><i class="lg ${c}"></i>${t}</span>`).join("")}</div>`;
const RULE = "Barnen tas från vänster till höger.";

/* ================= Poäng ================= */
const byFrac = (k, n, max) => (k >= n ? max : max === 2 ? (k / n >= 0.75 ? 1 : 0) : k / n >= 2 / 3 ? max - 1 : k / n >= 1 / 3 ? max - 2 : 0);
const eqArr = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const sameSet = (a, b) => a.length === b.length && b.every((x) => a.includes(x));

/* ================= Uppgifter ================= */
const Q = {};

Q.e1 = {
  level: "E", pts: 2, title: "Kön",
  gen(r) { const L = shuffle(r, LETTERS.slice(0, 10)); const q0 = L.slice(0, 3), nu = L.slice(3, 5); return { q0, nu, letters: L.slice(0, 6).sort() }; },
  blank: () => ({ q: [] }),
  solution: (d) => ({ q: d.q0.slice(1).concat(d.nu) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>Kön ser ut så här:</p>${queueHTML(d.q0)}
        <p>BFS tar ut nästa nod ur kön. Noden har två barn: <b>${d.nu[0]}</b> till vänster och <b>${d.nu[1]}</b> till höger.</p>
        ${part("Hur ser kön ut efteråt? Klicka på bokstäverna i rätt ordning. Klicka på en bokstav i kön för att ta bort den.", queueHTML(ans.q, { removable: true }) + palette(d.letters))}`;
    };
    on(el, ctx, { pal: (v) => { if (!ans.q.includes(v)) ans.q.push(v); }, unq: (i) => ans.q.splice(+i, 1) }, draw);
  },
  grade(d, a) { const s = this.solution(d).q; if (eqArr(a.q, s)) return { score: 2, parts: [[1, "Rätt kö."]] }; const same = sameSet(a.q, s); return { score: same ? 1 : 0, parts: [[0, same ? "Rätt noder men fel ordning. Den som väntat längst står först, nya läggs sist." : "Fel kö. Den första noden tas ut, och barnen läggs sist."]] }; },
};

Q.e2 = {
  level: "E", pts: 3, title: "Ordningen",
  gen(r) { return { G: genTree(r) }; },
  blank: () => ({ seq: [] }),
  solution: (d) => ({ seq: bfs(d.G).order }),
  view(el, d, ans, ctx) {
    const draw = () => {
      const badge = {}; ans.seq.forEach((x, i) => (badge[x] = i + 1));
      el.innerHTML = `<p>BFS startar i roten <b>${d.G.root}</b> och söker igenom hela trädet. ${RULE}</p>
        ${part("Klicka på noderna i den ordning som BFS tar ut dem ur kön. Börja med roten.", graphSVG(d.G, { click: !ctx.locked, badge, cls: Object.fromEntries(ans.seq.map((x) => [x, "done"])) }) + seqBar(ans.seq))}`;
    };
    on(el, ctx, { node: (v) => { if (!ans.seq.includes(v)) ans.seq.push(v); }, undo: () => ans.seq.pop(), clear: () => (ans.seq.length = 0) }, draw);
  },
  grade(d, a) { const s = this.solution(d).seq; let k = 0; while (k < s.length && a.seq[k] === s[k]) k++; const sc = byFrac(k, s.length, 3); return { score: sc, parts: [[sc === 3 ? 1 : 0, sc === 3 ? "Rätt ordning." : `De ${k} första är rätt. Rätt ordning: ${s.join(" ")}.`]] }; },
};

Q.e3 = {
  level: "E", pts: 2, title: "Vem står på tur?",
  gen(r) { const G = genTree(r); const o = bfs(G).order, n = o.length; const k = ri(r, 4, n - 2); let j; do { j = ri(r, 2, n - 3); } while (j + 2 === k || j + 1 === k); return { G, k, x: o[j] }; },
  blank: () => ({ a: null, b: null }),
  solution(d) { const o = bfs(d.G).order; return { a: o[d.k - 1], b: o[o.indexOf(d.x) + 1] }; },
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>BFS startar i roten <b>${d.G.root}</b>. ${RULE}</p>${graphSVG(d.G)}
        ${part(`a) Vilken nod tas ut ur kön som nummer <b>${d.k}</b>? Roten är nummer 1.`, pickHTML("a", ids(d.G), ans.a))}
        ${part(`b) Vilken nod tas ut direkt efter <b>${d.x}</b>?`, pickHTML("b", ids(d.G), ans.b))}`;
    };
    on(el, ctx, { a: (v) => (ans.a = v), b: (v) => (ans.b = v) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.a === s.a, a.b === s.b]; return { score: +p[0] + +p[1], parts: [[+p[0], p[0] ? "a) Rätt." : `a) Fel. Rätt: ${s.a}.`], [+p[1], p[1] ? "b) Rätt." : `b) Fel. Rätt: ${s.b}.`]] }; },
};

Q.e4 = {
  level: "E", pts: 2, title: "Läget mitt i sökningen",
  gen(r) { return { G: genTree(r, { n: [9, 12] }), k: 4 }; },
  blank: () => ({ v: {} }),
  solution(d) { const b = bfs(d.G), opened = b.order.slice(0, d.k), q = b.steps[d.k - 1].queue, v = {}; ids(d.G).forEach((x) => (v[x] = opened.includes(x) ? "Ö" : q.includes(x) ? "K" : "–")); return { v }; },
  view(el, d, ans, ctx) {
    const vals = ["", "Ö", "K", "–"], cm = { "Ö": "done", K: "inq", "–": "undisc" };
    const draw = () => {
      el.innerHTML = `<p>BFS startar i roten <b>${d.G.root}</b>. ${RULE} Nu har BFS tagit ut <b>${d.k}</b> noder ur kön och lagt in deras barn.</p>
        ${part("Markera varje nod: <b>Ö</b> = öppnad (har tagits ut ur kön), <b>K</b> = ligger i kön, <b>–</b> = inte upptäckt än. Klicka på en nod för att byta.", graphSVG(d.G, { click: !ctx.locked, badge: ans.v, cls: Object.fromEntries(Object.entries(ans.v).map(([k, x]) => [k, cm[x] || ""])) }) + legend([["done", "Ö – öppnad"], ["inq", "K – i kön"], ["undisc", "– inte upptäckt"]]))}`;
    };
    on(el, ctx, { node: (v) => { const cur = ans.v[v] || ""; ans.v[v] = vals[(vals.indexOf(cur) + 1) % vals.length]; } }, draw);
  },
  grade(d, a) { const s = this.solution(d).v, keys = Object.keys(s); const k = keys.filter((x) => a.v[x] === s[x]).length; const sc = byFrac(k, keys.length, 2); return { score: sc, parts: [[sc === 2 ? 1 : 0, `${k} av ${keys.length} rätt.`]] }; },
};

const TF = [
  ["BFS hittar alltid målet om det finns i trädet.", true],
  ["BFS tar ut alla noder på nivå 2 innan någon nod på nivå 3 tas ut.", true],
  ["BFS tar alltid ut den nod som ligger närmast målet.", false],
  ["En nods barn läggs först i kön, så att de tas ut direkt.", false],
  ["Om det finns två mål hittar BFS det som ligger närmast roten först.", true],
  ["BFS behöver veta var målet ligger för att kunna söka.", false],
  ["Kön kan bli väldigt lång när varje nod har många barn.", true],
  ["Roten är den första noden som tas ut ur kön.", true],
  ["När en nod tas ut ur kön läggs dess förälder in i kön igen.", false],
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
  gen(r) { return { G: genTree(r, { n: [9, 12] }), k: 4 }; },
  blank: () => ({ rows: [[], [], [], []], act: 0 }),
  solution(d) { const b = bfs(d.G); return { rows: b.steps.slice(0, d.k).map((s) => s.queue.slice()), act: 0 }; },
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>BFS startar i roten <b>${d.G.root}</b>. ${RULE}</p>${graphSVG(d.G)}
        ${part(`Hur ser kön ut efter vart och ett av de ${d.k} första stegen? Ett steg = en nod tas ut och dess barn läggs in. Klicka på en rad för att välja den, och sedan på bokstäverna.`,
        `<div class="qtable"><div class="qlab">Från början</div>${queueHTML([d.G.root])}
        ${ans.rows.map((q, i) => `<div class="qlab">Efter steg ${i + 1}</div>${queueHTML(q, { removable: true, row: i, active: !ctx.locked && ans.act === i })}`).join("")}</div>${ctx.locked ? "" : palette(ids(d.G))}`)}`;
    };
    on(el, ctx, { row: (v) => (ans.act = +v), pal: (v) => { const q = ans.rows[ans.act]; if (!q.includes(v)) q.push(v); }, unq: (i, t) => { ans.act = +t.dataset.r; ans.rows[ans.act].splice(+i, 1); } }, draw);
  },
  grade(d, a) { const s = this.solution(d).rows, k = s.filter((q, i) => eqArr(a.rows[i] || [], q)).length; return { score: [0, 0, 1, 2, 3][k], parts: [[k === 4 ? 1 : 0, `${k} av 4 rader rätt.`]] }; },
};

Q.c2 = {
  level: "C", pts: 3, title: "Hitta målet",
  gen(r) { for (;;) { const G = genTree(r); const o = bfs(G).order; const c = o.filter((x, i) => G.lv[x] >= 2 && i >= 4 && bfs(G, null, x).steps.slice(-1)[0].queue.length >= 2); if (c.length) return { G, goal: pick(r, c) }; } },
  blank: () => ({ n: "", q: [] }),
  solution(d) { const b = bfs(d.G, null, d.goal); return { n: String(b.order.length), q: b.steps[b.steps.length - 1].queue.slice() }; },
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>BFS söker från roten <b>${d.G.root}</b> efter målet <b>${d.goal}</b>. ${RULE} Målet testas när en nod tas ut ur kön.</p>${graphSVG(d.G, { tag: { [d.goal]: "mål" } })}
        ${part("a) Hur många noder har tagits ut ur kön när BFS hittar målet? Räkna med roten och målet.", numHTML("n", ans.n, "Svar:", "noder"))}
        ${part("b) Vilka noder står kvar i kön precis när målet tas ut? Skriv dem i rätt ordning.", queueHTML(ans.q, { removable: true }) + palette(ids(d.G)))}`;
    };
    on(el, ctx, { n: (v, t) => (ans.n = t.value.trim()), pal: (v) => { if (!ans.q.includes(v)) ans.q.push(v); }, unq: (i) => ans.q.splice(+i, 1) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p1 = a.n === s.n, p2 = eqArr(a.q, s.q) ? 2 : sameSet(a.q, s.q) ? 1 : 0;
    return { score: +p1 + p2, parts: [[+p1, p1 ? "a) Rätt." : `a) Fel. Rätt: ${s.n} noder.`], [p2 === 2 ? 1 : 0, p2 === 2 ? "b) Rätt kö." : `b) ${p2 ? "Rätt noder men fel ordning." : "Fel."} Rätt: ${s.q.join(" ")}.`]] }; },
};

Q.c3 = {
  level: "C", pts: 3, title: "Sätt ut bokstäverna",
  gen(r) { return { G: genTree(r) }; },
  blank: () => ({ v: {}, sel: null }),
  solution: (d) => ({ v: Object.fromEntries(ids(d.G).map((x) => [x, x])), sel: null }),
  view(el, d, ans, ctx) {
    const order = bfs(d.G).order;
    const draw = () => {
      const label = {}; ids(d.G).forEach((x) => (label[x] = ans.v[x] || "?"));
      el.innerHTML = `<p>BFS har sökt igenom ett träd och tagit ut noderna i den här ordningen:</p><p class="mono" style="font-size:1.15rem;font-weight:700;letter-spacing:.12em">${order.join(" ")}</p>
        <p>Här är trädets form, men bokstäverna saknas. ${RULE}</p>
        ${part("Klicka på en nod och sedan på den bokstav som ska stå där.", graphSVG(d.G, { click: !ctx.locked, label, cls: ans.sel ? { [ans.sel]: "sel" } : {} }) + (ctx.locked ? "" : palette(ids(d.G))))}`;
    };
    on(el, ctx, { node: (v) => (ans.sel = ans.sel === v ? null : v), pal: (l) => { if (!ans.sel) return; Object.keys(ans.v).forEach((k) => ans.v[k] === l && delete ans.v[k]); ans.v[ans.sel] = l; ans.sel = null; } }, draw);
  },
  grade(d, a) { const keys = ids(d.G), k = keys.filter((x) => a.v[x] === x).length, sc = byFrac(k, keys.length, 3); return { score: sc, parts: [[sc === 3 ? 1 : 0, `${k} av ${keys.length} noder rätt.`]] }; },
};

const WHY = ["Eleven tog den nod som lades in senast, i stället för den som har väntat längst.", "Eleven glömde att lägga in ett av barnen i kön.", "Eleven lade in barnen i fel ordning, från höger till vänster.", "Eleven slutade söka för tidigt."];
const WTYPE = ["late", "miss", "order"];
function faultyRun(G, steps, err, type) {
  const q = [G.root], rows = [];
  for (let s = 0; s < steps; s++) {
    if (!q.length) return null;
    if (s === err && type === "late" && q.length < 2) return null;
    const cur = s === err && type === "late" ? q.pop() : q.shift();
    let added = G.adj[cur].slice();
    if (s === err && type === "miss") { if (!added.length) return null; added.pop(); }
    if (s === err && type === "order") { if (added.length < 2) return null; added.reverse(); }
    q.push(...added);
    rows.push({ taken: cur, added, queue: q.slice() });
  }
  return rows;
}
Q.c4 = {
  level: "C", pts: 2, title: "Hitta felet",
  gen(r) { for (;;) { const G = genTree(r); for (const type of shuffle(r, WTYPE)) for (const err of shuffle(r, [1, 2, 3])) { const rows = faultyRun(G, err + 3, err, type); if (rows) return { G, rows, err, type }; } } },
  blank: () => ({ row: null, why: null }),
  solution: (d) => ({ row: d.err, why: WTYPE.indexOf(d.type) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>En elev har kört BFS på trädet nedan, från roten <b>${d.G.root}</b> och med barnen från vänster till höger. I ett av stegen blev det fel. (Stegen efter felet följer reglerna igen, men utgår från elevens felaktiga kö.)</p>
        ${graphSVG(d.G)}
        ${part("a) Klicka på det steg där det första felet görs.", `<div class="trace" role="radiogroup"><div class="tr th"><span>Steg</span><span>Tas ut</span><span>Läggs in</span><span>Kön efteråt (UT … IN)</span></div>
          ${d.rows.map((x, i) => `<button type="button" class="tr${ans.row === i ? " on" : ""}" data-a="row" data-v="${i}" role="radio" aria-checked="${ans.row === i}"><span>${i + 1}</span><span>${x.taken}</span><span>${x.added.join(", ") || "–"}</span><span>${x.queue.join(" ") || "tom"}</span></button>`).join("")}</div>`)}
        ${part("b) Vad gjorde eleven fel?", mcHTML("why", WHY, ans.why))}`;
    };
    on(el, ctx, { row: (v) => (ans.row = +v), why: (v) => (ans.why = +v) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.row === s.row, a.why === s.why]; return { score: +p[0] + +p[1], parts: [[+p[0], p[0] ? "a) Rätt steg." : `a) Fel. Felet görs i steg ${s.row + 1}.`], [+p[1], p[1] ? "b) Rätt förklaring." : "b) Fel förklaring."]] }; },
};

const NOWAY = ["BFS fortsätter söka i all evighet.", "BFS tar ut alla noder i trädet. När kön är tom vet man säkert att målet inte finns.", "BFS går tillbaka till roten och börjar om.", "BFS stannar när den kommer till det första lövet."];
Q.c5 = {
  level: "C", pts: 2, title: "Målet finns inte",
  gen(r) { const G = genTree(r); return { G, goal: LETTERS[G.nodes.length] }; },
  blank: () => ({ mc: null, n: "" }),
  solution: (d) => ({ mc: 1, n: String(Math.max(1, ...bfs(d.G).steps.map((s) => s.queue.length))) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>BFS söker efter målet <b>${d.goal}</b> i trädet nedan, från roten <b>${d.G.root}</b>. ${RULE} Men ${d.goal} finns inte i trädet.</p>${graphSVG(d.G)}
        ${part("a) Vad händer?", mcHTML("mc", NOWAY, ans.mc))}
        ${part("b) Hur många noder står i kön som mest under sökningen? Titta på kön efter varje steg.", numHTML("n", ans.n, "Svar:", "noder"))}`;
    };
    on(el, ctx, { mc: (v) => (ans.mc = +v), n: (v, t) => (ans.n = t.value.trim()) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.mc === s.mc, a.n === s.n]; return { score: +p[0] + +p[1], parts: [[+p[0], p[0] ? "a) Rätt." : "a) Fel."], [+p[1], p[1] ? "b) Rätt." : `b) Fel. Rätt: ${s.n} noder.`]] }; },
};

const TWO = ["Det mål som ligger närmast roten tas ut först, eftersom BFS tar en nivå i taget.", "Det mål som ligger längst till vänster tas alltid ut först.", "Det mål som har lägst bokstav tas ut först.", "BFS hittar alltid det mål som ligger längst ned i trädet."];
Q.a1 = {
  level: "A", pts: 3, title: "Två mål",
  gen(r) {
    for (;;) {
      const G = genTree(r);
      const pairs = []; G.nodes.forEach((a) => G.nodes.forEach((b) => { if (G.lv[a.id] === 2 && G.lv[b.id] === 3 && b.x < a.x - 30 && b.id < a.id && G.par[b.id] !== a.id) pairs.push([a.id, b.id]); }));
      if (pairs.length) { const [near, far] = pick(r, pairs); return { G, near, far }; }
    }
  },
  blank: () => ({ g: null, n: "", mc: null }),
  solution: (d) => ({ g: d.near, n: String(bfs(d.G, null, d.near).order.length), mc: 0 }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>Det finns två mål i trädet: <b>${[d.near, d.far].sort().join("</b> och <b>")}</b>. BFS startar i roten <b>${d.G.root}</b> och stannar så fort den tar ut ett mål ur kön. ${RULE}</p>
        ${graphSVG(d.G, { tag: { [d.near]: "mål", [d.far]: "mål" } })}
        ${part("a) Vilket mål hittar BFS?", pickHTML("g", [d.near, d.far].sort(), ans.g))}
        ${part("b) Hur många noder har tagits ut ur kön när BFS stannar? Räkna med roten och målet.", numHTML("n", ans.n, "Svar:", "noder"))}
        ${part("c) Vilken regel gäller alltid när BFS söker efter flera mål?", mcHTML("mc", TWO, ans.mc))}`;
    };
    on(el, ctx, { g: (v) => (ans.g = v), n: (v, t) => (ans.n = t.value.trim()), mc: (v) => (ans.mc = +v) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.g === s.g, a.n === s.n, a.mc === s.mc]; return { score: p.filter(Boolean).length, parts: [[+p[0], p[0] ? "a) Rätt." : `a) Fel. BFS hittar ${s.g}.`], [+p[1], p[1] ? "b) Rätt." : `b) Fel. Rätt: ${s.n}.`], [+p[2], p[2] ? "c) Rätt." : "c) Fel."]] }; },
};

const sumPow = (b, d) => { let s = 0; for (let i = 0; i <= d; i++) s += b ** i; return s; };
const FULL = treeG({ root: "A", ch: { A: ["B", "C"], B: ["D", "E"], C: ["F", "G"] } });
Q.a2 = {
  level: "A", pts: 2, title: "Fullt träd",
  gen(r) { return { b: ri(r, 2, 4), d: ri(r, 3, 4) }; },
  blank: () => ({ a: "", b: "" }),
  solution: (d) => ({ a: String(sumPow(d.b, d.d - 1) + 1), b: String(sumPow(d.b, d.d)) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>I ett <b>fullt träd</b> har varje nod lika många barn, ända ned till den sista nivån. Här är ett fullt träd där varje nod har 2 barn och nivåerna är 0, 1 och 2:</p>${graphSVG(FULL, { badge: FULL.lv })}
        <p>Tänk dig nu ett fullt träd där varje nod har <b>${d.b}</b> barn och den sista nivån är nivå <b>${d.d}</b>. BFS startar i roten. ${RULE}</p>
        ${part(`a) Målet är den nod som står längst till <b>vänster</b> på nivå ${d.d}. Hur många noder har tagits ut ur kön när BFS hittar målet? Räkna med roten och målet.`, numHTML("a", ans.a, "Svar:", "noder"))}
        ${part(`b) Målet är i stället den nod som står längst till <b>höger</b> på nivå ${d.d}. Hur många noder har tagits ut då?`, numHTML("b", ans.b, "Svar:", "noder"))}`;
    };
    on(el, ctx, { a: (v, t) => (ans.a = t.value.replace(/\s/g, "")), b: (v, t) => (ans.b = t.value.replace(/\s/g, "")) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.a === s.a, a.b === s.b]; return { score: +p[0] + +p[1], parts: [[+p[0], p[0] ? "a) Rätt." : `a) Fel. Rätt: ${s.a}.`], [+p[1], p[1] ? "b) Rätt." : `b) Fel. Rätt: ${s.b}.`]] }; },
};

const MEM = ["Ungefär 1 kB", "Ungefär 1 MB", "Ungefär 1 GB", "Ungefär 1 TB"];
const PROB = ["Hitta en person i ett släktträd med 50 personer.", "Hitta en fil i en mapp med 5 undermappar i två nivåer.", "Hitta en ruta i en labyrint med 10 × 10 rutor.", "Hitta en lösning som ligger 15 drag bort i ett pussel där varje ställning har 10 möjliga drag."];
Q.a3 = {
  level: "A", pts: 3, title: "Hur stor blir kön?",
  gen(r) { return { b: ri(r, 3, 5), d: ri(r, 4, 6), ord: shuffle(r, [0, 1, 2, 3]) }; },
  blank: () => ({ a: "", m1: null, m2: null }),
  solution: (d) => ({ a: String(d.b ** d.d), m1: 2, m2: d.ord.indexOf(3) }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>Tänk dig ett mycket stort träd där varje nod har <b>${d.b}</b> barn. Roten har alltså ${d.b} barn på nivå 1, och vart och ett av dem har ${d.b} barn på nivå 2, och så vidare.</p>
        ${part(`a) Hur många noder finns det på nivå <b>${d.d}</b>?`, numHTML("a", ans.a, "Svar:", "noder"))}
        ${part("b) Nu har varje nod 10 barn. När BFS har kommit ned till nivå 6 står ungefär alla noder på nivå 6 i kön samtidigt. Varje nod i kön tar 1 kB minne. Hur mycket minne behöver kön?", mcHTML("m1", MEM, ans.m1))}
        ${part("c) I vilket av problemen är BFS ett dåligt val, för att kön blir för stor?", mcHTML("m2", d.ord.map((i) => PROB[i]), ans.m2))}`;
    };
    on(el, ctx, { a: (v, t) => (ans.a = t.value.replace(/\s/g, "")), m1: (v) => (ans.m1 = +v), m2: (v) => (ans.m2 = +v) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.a === s.a, a.m1 === s.m1, a.m2 === s.m2]; return { score: p.filter(Boolean).length, parts: [[+p[0], p[0] ? "a) Rätt." : `a) Fel. ${d.b} upphöjt till ${d.d} = ${s.a}.`], [+p[1], p[1] ? "b) Rätt." : "b) Fel. 10⁶ = 1 000 000 noder × 1 kB ≈ 1 GB."], [+p[2], p[2] ? "c) Rätt." : "c) Fel."]] }; },
};

const GOALT = ["Ja. Målet hittas fortfarande på den nivå där det ligger, och ingen nod på en högre nivå kan vara målet.", "Nej. Man missar mål som skulle ha hittats senare.", "Bara om målet ligger nära roten.", "Nej. Vägen blir alltid ett steg längre."];
Q.a4 = {
  level: "A", pts: 3, title: "När testas målet?",
  gen(r) { for (;;) { const G = genTree(r); const c = ids(G).filter((x) => G.lv[x] >= 2 && bfs(G, null, x).order.length - bfs(G, null, x, { discover: true }).order.length >= 2); if (c.length) return { G, goal: pick(r, c) }; } },
  blank: () => ({ a: "", b: "", mc: null }),
  solution: (d) => ({ a: String(bfs(d.G, null, d.goal).order.length), b: String(bfs(d.G, null, d.goal, { discover: true }).order.length), mc: 0 }),
  view(el, d, ans, ctx) {
    const draw = () => {
      el.innerHTML = `<p>BFS söker från roten <b>${d.G.root}</b> efter målet <b>${d.goal}</b>. ${RULE}</p>${graphSVG(d.G, { tag: { [d.goal]: "mål" } })}
        ${part("a) Som vanligt testas målet när en nod <b>tas ut</b> ur kön. Hur många noder har tagits ut när BFS stannar? Räkna med roten och målet.", numHTML("a", ans.a, "Svar:", "noder"))}
        ${part("b) Nu testas målet i stället när en nod <b>läggs in</b> i kön. BFS stannar så fort målet läggs in. Hur många noder har tagits ut ur kön då?", numHTML("b", ans.b, "Svar:", "noder"))}
        ${part("c) Hittar BFS fortfarande målet med så få steg från roten som möjligt om man testar när målet läggs in?", mcHTML("mc", GOALT, ans.mc))}`;
    };
    on(el, ctx, { a: (v, t) => (ans.a = t.value.trim()), b: (v, t) => (ans.b = t.value.trim()), mc: (v) => (ans.mc = +v) }, draw);
  },
  grade(d, a) { const s = this.solution(d), p = [a.a === s.a, a.b === s.b, a.mc === s.mc]; return { score: p.filter(Boolean).length, parts: [[+p[0], p[0] ? "a) Rätt." : `a) Fel. Rätt: ${s.a}.`], [+p[1], p[1] ? "b) Rätt." : `b) Fel. Rätt: ${s.b}.`], [+p[2], p[2] ? "c) Rätt." : "c) Fel."]] }; },
};

const posOf = (G, p, x) => bfs(withChild(G, p, x)).order.indexOf(x) + 1;
Q.a5 = {
  level: "A", pts: 2, title: "Häng in en ny nod",
  gen(r) { for (;;) { const G = genTree(r, { n: [9, 11] }); const x = LETTERS[G.nodes.length], n = G.nodes.length; const pos = [...new Set(ids(G).map((p) => posOf(G, p, x)))].filter((k) => k <= n - 1); if (pos.length) return { G, x, k: pick(r, pos) }; } },
  blank: () => ({ p: null }),
  solution(d) { return { p: ids(d.G).find((p) => posOf(d.G, p, d.x) === d.k) }; },
  view(el, d, ans, ctx) {
    const draw = () => {
      const G2 = ans.p ? withChild(d.G, ans.p, d.x) : d.G;
      el.innerHTML = `<p>En ny nod <b>${d.x}</b> ska hängas in i trädet. Den blir det <b>sista</b> (högra) barnet till den nod du väljer.</p>
        ${part(`Välj föräldern så att BFS tar ut <b>${d.x}</b> ur kön som nummer <b>${d.k}</b>. Roten är nummer 1. ${RULE} Klicka på en nod för att hänga in ${d.x} under den.`,
        graphSVG(G2, { click: !ctx.locked, cls: ans.p ? { [d.x]: "new", [ans.p]: "sel" } : {} }) + `<div class="seqbar"><span>${ans.p ? `${d.x} hänger under ${ans.p}` : `${d.x} är inte inhängd än`}</span></div>`)}`;
    };
    on(el, ctx, { node: (v) => { if (v !== d.x) ans.p = ans.p === v ? null : v; } }, draw);
  },
  grade(d, a) { if (!a.p) return { score: 0, parts: [[0, "Ingen förälder vald."]] }; const k = posOf(d.G, a.p, d.x); return k === d.k ? { score: 2, parts: [[1, `Rätt – ${d.x} tas ut som nummer ${k}.`]] } : { score: 0, parts: [[0, `Under ${a.p} tas ${d.x} ut som nummer ${k}, inte ${d.k}.`]] }; },
};

const ORDER = ["e1", "e2", "e3", "e4", "e5", "c1", "c2", "c3", "c4", "c5", "a1", "a2", "a3", "a4", "a5"];
const PRACTICE = ["e1", "e2", "e3", "e4", "c1", "c2", "c3", "c4", "a1", "a4"];

/* ================= Delade delar ================= */
function seqBar(seq) { return `<div class="seqbar"><span>${seq.length ? seq.join(" → ") : "Inga noder valda än."}</span><button type="button" class="btn sm" data-a="undo">Ångra</button><button type="button" class="btn sm" data-a="clear">Rensa</button></div>`; }
// Kopplar klick och inmatning till en uppgift. Ritar om efter klick; inmatningsfält ritas inte om, så att markören stannar.
function on(el, ctx, H, draw) {
  draw();
  if (ctx.locked) { el.querySelectorAll("input,select").forEach((x) => (x.disabled = true)); el.classList.add("locked"); return; }
  const fire = (t) => { const a = t.dataset.a || t.dataset.i?.split(":")[0], v = t.dataset.v ?? t.dataset.i?.split(":")[1]; if (H[a]) H[a](v, t); };
  el.onclick = (e) => { const t = e.target.closest("[data-a]"); if (!t || !el.contains(t) || !H[t.dataset.a]) return; fire(t); redraw(); };
  el.onkeydown = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("g[data-a]")) { e.preventDefault(); const id = e.target.dataset.v; fire(e.target); redraw(); el.querySelector(`g[data-v="${id}"]`)?.focus(); } };
  el.oninput = (e) => { const t = e.target.closest("[data-i]"); if (!t) return; fire(t); ctx.onChange && ctx.onChange(); if (t.tagName === "SELECT") redraw(); };
  function redraw() { draw(); ctx.onChange && ctx.onChange(); }
}

const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const normNick = (n) => String(n || "").replace(/\s+/g, " ").trim().toLowerCase();
const seedFor = (code, nick) => "bfs2|" + normCode(code) + "|" + normNick(nick);
function makeTest(code, nick) { const base = seedFor(code, nick); return ORDER.map((id) => ({ id, data: Q[id].gen(rng(base + "|" + id)) })); }
function gradeAll(test, answers) { return test.map(({ id, data }) => { const a = answers[id] || Q[id].blank(); const g = Q[id].grade(data, a); return { id, score: g.score, max: Q[id].pts, parts: g.parts }; }); }
function answered(id, a) { if (!a) return false; const b = Q[id].blank(); return JSON.stringify({ ...a, sel: null, act: null }) !== JSON.stringify({ ...b, sel: null, act: null }); }

window.BFSB = { Q, ORDER, PRACTICE, rng, hash, bfs, pathTo, treeG, genTree, graphSVG, queueHTML, mcHTML, makeTest, gradeAll, answered, seedFor, normCode, normNick, esc };
})();
