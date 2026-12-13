/*
 * Uppgiftstyper för kunskapsbedömningarna om sökalgoritmer i träd.
 * Varje byggare tar algoritmen (dfs, dijkstra, greedy, astar) och ger en uppgift med
 * gen(r), blank(), solution(d), view(el, d, ans, ctx) och grade(d, a).
 * SOKQ.build(algoritm) ger uppgifterna, ordningen och övningarna för en sida.
 */
(function () {
"use strict";
const S = window.SOK;
const { ri, pick, shuffle, esc, LETTERS, CAP, NAME, RULE, FRONT, VAL, isPrio, genTree, ids, withChild, search, fids, valOf, cheapest,
  graphSVG, legendGoal, frontHTML, palette, pickHTML, mcHTML, segHTML, numHTML, part, legend, seqBar, on, byFrac, eqArr, sameSet, numVal } = S;

/* ================= Hjälp ================= */
const TP = { bfs: {}, dfs: {}, dijkstra: { w: [1, 9] }, greedy: { w: [1, 9], h: "adm" }, astar: { w: [1, 9], h: "adm" } };
const DR = (A) => ({ w: A !== "dfs" && A !== "bfs", h: A === "greedy" || A === "astar" });
// Träd för algoritmen A. Prioritetsalgoritmerna har ett mål om inget annat sägs; DFS har inget mål.
function tree(A, r, o = {}) { return genTree(r, { ...TP[A], goals: isPrio(A) ? 1 : 0, check: isPrio(A) ? [A] : [], ...o }); }
const vals = (A, G, list) => (isPrio(A) ? Object.fromEntries(list.map((n) => [n, valOf(G, A, n)])) : {});
const frontOf = (A, G, front, o = {}) => frontHTML(A, fids(front), { ...o, vals: vals(A, G, fids(front)) });
function intro(A, G, extra = "") {
  const goal = !G.goals.length ? ` Det finns inget mål, så ${NAME[A]} söker igenom hela trädet.` : G.goals.length > 1 ? " Det finns flera mål (dubbel ring). Sökningen stannar när ett mål tas ut." : " Målet har dubbel ring. Målet testas när en nod tas ut.";
  return `<p>${CAP[A]} startar i roten <b>${G.root}</b>. ${RULE[A]}${goal}${extra}</p>`;
}
const fig = (A, G, o = {}) => graphSVG(G, { ...DR(A), ...o }) + (o.noLegend ? "" : legendGoal(G));
const orderTxt = (A) => (A === "dfs" ? "Skriv stacken med den översta noden först." : "Skriv fronten i den ordning noderna kommer att tas ut, den första till vänster.");
const res = (ok, good, bad) => [ok ? 1 : 0, ok ? good : bad];
const scoreParts = (p) => p.reduce((s, x) => s + x[0], 0);

/* ================= Gemensamma uppgiftstyper ================= */
// 1. Ett steg i fronten
function frontStep(A) {
  return {
    pts: 2, title: A === "dfs" ? "Stacken" : "Fronten",
    gen(r) {
      for (;;) {
        const L = shuffle(r, LETTERS.slice(0, 10)), q0 = L.slice(0, 3), kids = L.slice(3, 5), d = { q0, kids, vals: {}, kc: {}, kh: {} };
        if (A === "dfs") { d.ans = kids.concat(q0.slice(1)); return d; }
        const v = shuffle(r, Array.from({ length: 13 }, (_, i) => i + 3)).slice(0, 3).sort((a, b) => a - b);
        q0.forEach((x, i) => (d.vals[x] = v[i]));
        if (A === "dijkstra") kids.forEach((k) => { d.kc[k] = ri(r, 1, 9); d.vals[k] = v[0] + d.kc[k]; });
        if (A === "greedy") kids.forEach((k) => { d.kh[k] = ri(r, 1, 16); d.vals[k] = d.kh[k]; });
        if (A === "astar") { d.g0 = ri(r, 1, v[0] - 1); kids.forEach((k) => { d.kc[k] = ri(r, 1, 7); d.kh[k] = ri(r, 0, 9); d.vals[k] = d.g0 + d.kc[k] + d.kh[k]; }); }
        const rest = q0.slice(1).concat(kids), vs = rest.map((x) => d.vals[x]);
        if (new Set(vs).size < vs.length) continue;
        d.ans = rest.slice().sort((a, b) => d.vals[a] - d.vals[b]);
        const pos = kids.map((k) => d.ans.indexOf(k));
        if (pos.every((p) => p >= 2) || pos.every((p) => p <= 1)) continue; // barnen ska hamna på olika ställen
        return d;
      }
    },
    blank: () => ({ q: [] }),
    solution: (d) => ({ q: d.ans.slice() }),
    view(el, d, ans, ctx) {
      const [t, ...rest] = d.q0, [k0, k1] = d.kids, letters = d.q0.concat(d.kids).sort();
      const kidTxt = A === "dfs" ? `Den har två barn: <b>${k0}</b> till vänster och <b>${k1}</b> till höger.`
        : A === "dijkstra" ? `Den har två barn: <b>${k0}</b>, dit kanten kostar ${d.kc[k0]}, och <b>${k1}</b>, dit kanten kostar ${d.kc[k1]}.`
        : A === "greedy" ? `Den har två barn: <b>${k0}</b> med h = ${d.kh[k0]} och <b>${k1}</b> med h = ${d.kh[k1]}.`
        : `${t} har g = ${d.g0}. Den har två barn: <b>${k0}</b>, dit kanten kostar ${d.kc[k0]} och som har h = ${d.kh[k0]}, och <b>${k1}</b>, dit kanten kostar ${d.kc[k1]} och som har h = ${d.kh[k1]}.`;
      const head = A === "dfs" ? "<p>Stacken ser ut så här. Den översta noden står först.</p>" : `<p>Fronten ser ut så här. Talet efter bokstaven är nodens ${VAL[A]}${A === "astar" ? " = g + h" : ""}, och den med lägst ${VAL[A]} står först.</p>`;
      const draw = () => {
        el.innerHTML = `${head}${frontHTML(A, d.q0, { vals: Object.fromEntries(d.q0.map((x) => [x, d.vals[x]])) })}
          <p>${CAP[A]} tar ut <b>${t}</b>. ${kidTxt}</p>
          ${part(`Hur ser ${FRONT[A]} ut efteråt? ${orderTxt(A)} Klicka på bokstäverna i rätt ordning. Klicka på en bokstav i ${FRONT[A]} för att ta bort den.`, frontHTML(A, ans.q, { removable: true }) + palette(letters))}`;
      };
      on(el, ctx, { pal: (v) => { if (!ans.q.includes(v)) ans.q.push(v); }, unq: (i) => ans.q.splice(+i, 1) }, draw);
    },
    grade(d, a) {
      if (eqArr(a.q, d.ans)) return { score: 2, parts: [[1, "Rätt."]] };
      const same = sameSet(a.q, d.ans);
      return { score: same ? 1 : 0, parts: [[0, `${same ? "Rätt noder men fel ordning." : "Fel."} Rätt: ${d.ans.join(" ")}.`]] };
    },
  };
}

// 2. Ordningen noderna tas ut
function order(A) {
  return {
    pts: 3, title: "Ordningen",
    gen(r) { return { G: tree(A, r, { ok: (G) => { const n = search(G, A).order.length; return isPrio(A) ? n >= 6 && n <= 10 : true; } }) }; },
    blank: () => ({ seq: [] }),
    solution: (d) => ({ seq: search(d.G, A).order }),
    view(el, d, ans, ctx) {
      const draw = () => {
        const badge = {}; ans.seq.forEach((x, i) => (badge[x] = i + 1));
        el.innerHTML = `${intro(A, d.G)}${part(`Klicka på noderna i den ordning som ${NAME[A]} tar ut dem ur ${FRONT[A]}${d.G.goals.length ? ", tills målet tas ut" : ""}. Börja med roten.`,
          fig(A, d.G, { click: !ctx.locked, badge, cls: Object.fromEntries(ans.seq.map((x) => [x, "done"])) }) + seqBar(ans.seq))}`;
      };
      on(el, ctx, { node: (v) => { if (!ans.seq.includes(v)) ans.seq.push(v); }, undo: () => ans.seq.pop(), clear: () => (ans.seq.length = 0) }, draw);
    },
    grade(d, a) { const s = this.solution(d).seq; let k = 0; while (k < s.length && a.seq[k] === s[k]) k++; const sc = byFrac(k, s.length, 3) - (a.seq.length > s.length && k === s.length ? 1 : 0);
      return { score: sc, parts: [[sc === 3 ? 1 : 0, sc === 3 ? "Rätt ordning." : `De ${k} första är rätt. Rätt ordning: ${s.join(" ")}.`]] }; },
  };
}

// 3. Vem tas ut som nummer k, och vem tas ut direkt efter X?
function who(A) {
  return {
    pts: 2, title: "Vem står på tur?",
    gen(r) {
      for (;;) {
        const G = tree(A, r, { ok: (G) => search(G, A).order.length >= 7 }), o = search(G, A).order, n = o.length;
        const k = ri(r, 4, n - 1), j = ri(r, 2, n - 3);
        if (o[k - 1] === o[j + 1] || j + 1 === k - 1) continue;
        return { G, k, x: o[j] };
      }
    },
    blank: () => ({ a: null, b: null }),
    solution(d) { const o = search(d.G, A).order; return { a: o[d.k - 1], b: o[o.indexOf(d.x) + 1] }; },
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `${intro(A, d.G)}${fig(A, d.G)}
          ${part(`a) Vilken nod tas ut ur ${FRONT[A]} som nummer <b>${d.k}</b>? Roten är nummer 1.`, pickHTML("a", ids(d.G), ans.a))}
          ${part(`b) Vilken nod tas ut direkt efter <b>${d.x}</b>?`, pickHTML("b", ids(d.G), ans.b))}`;
      };
      on(el, ctx, { a: (v) => (ans.a = v), b: (v) => (ans.b = v) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.a === s.a, "a) Rätt.", `a) Fel. Rätt: ${s.a}.`), res(a.b === s.b, "b) Rätt.", `b) Fel. Rätt: ${s.b}.`)]; return { score: scoreParts(p), parts: p }; },
  };
}

// 4. Läget efter k steg
function state(A) {
  const F = A === "dfs" ? "S" : "F", Ft = A === "dfs" ? "ligger på stacken" : "ligger i fronten";
  return {
    pts: 2, title: "Läget mitt i sökningen",
    gen(r) { return { G: tree(A, r, { ok: (G) => search(G, A).order.length >= 6 }), k: 4 }; },
    blank: () => ({ v: {} }),
    solution(d) { const s = search(d.G, A), opened = s.order.slice(0, d.k), q = fids(s.steps[d.k - 1].front), v = {}; ids(d.G).forEach((x) => (v[x] = opened.includes(x) ? "Ö" : q.includes(x) ? F : "–")); return { v }; },
    view(el, d, ans, ctx) {
      const cyc = ["", "Ö", F, "–"], cm = { "Ö": "done", [F]: "inq", "–": "undisc" };
      const draw = () => {
        el.innerHTML = `${intro(A, d.G, ` Nu har ${NAME[A]} tagit ut <b>${d.k}</b> noder och lagt in deras barn.`)}
          ${part(`Markera varje nod: <b>Ö</b> = öppnad (har tagits ut), <b>${F}</b> = ${Ft}, <b>–</b> = inte upptäckt än. Klicka på en nod för att byta.`,
          fig(A, d.G, { click: !ctx.locked, badge: ans.v, cls: Object.fromEntries(Object.entries(ans.v).map(([k, x]) => [k, cm[x] || ""])), noLegend: true }) + legend([["done", "Ö – öppnad"], ["inq", `${F} – ${Ft}`], ["undisc", "– inte upptäckt"]]))}`;
      };
      on(el, ctx, { node: (v) => { const cur = ans.v[v] || ""; ans.v[v] = cyc[(cyc.indexOf(cur) + 1) % cyc.length]; } }, draw);
    },
    grade(d, a) { const s = this.solution(d).v, keys = Object.keys(s), k = keys.filter((x) => a.v[x] === s[x]).length, sc = byFrac(k, keys.length, 2); return { score: sc, parts: [[sc === 2 ? 1 : 0, `${k} av ${keys.length} rätt.`]] }; },
  };
}

// 5. Sant eller falskt
function tf(list, n = 5, pts = 2, title = "Sant eller falskt") {
  return {
    pts, title,
    gen(r) { return { items: shuffle(r, list.map((_, i) => i)).slice(0, n) }; },
    blank: () => ({ v: Array(n).fill(null) }),
    solution: (d) => ({ v: d.items.map((i) => list[i][1]) }),
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `<p>Är påståendena sanna eller falska?</p><div class="tf">${d.items.map((it, j) => `<div class="tfrow"><span>${esc(list[it][0])}</span><span class="tfb">
          <button type="button" class="opt sm${ans.v[j] === true ? " on" : ""}" data-a="tf" data-v="${j}:1" aria-pressed="${ans.v[j] === true}">Sant</button>
          <button type="button" class="opt sm${ans.v[j] === false ? " on" : ""}" data-a="tf" data-v="${j}:0" aria-pressed="${ans.v[j] === false}">Falskt</button></span></div>`).join("")}</div>`;
      };
      on(el, ctx, { tf: (v) => { const [j, b] = v.split(":"); ans.v[+j] = b === "1"; } }, draw);
    },
    grade(d, a) { const s = this.solution(d).v, k = s.filter((x, i) => a.v[i] === x).length, sc = k === n ? pts : k === n - 1 ? pts - 1 : 0; return { score: sc, parts: [[k === n ? 1 : 0, `${k} av ${n} rätt.`]] }; },
  };
}

// 6. Fronten efter vart och ett av de fyra första stegen
function run(A) {
  return {
    pts: 3, title: A === "dfs" ? "Kör stacken" : "Kör fronten",
    gen(r) { return { G: tree(A, r, { ok: (G) => { const s = search(G, A); return s.order.length >= 6 && s.steps.slice(0, 4).every((x) => x.front.length); } }), k: 4 }; },
    blank: () => ({ rows: [[], [], [], []], act: 0 }),
    solution(d) { return { rows: search(d.G, A).steps.slice(0, d.k).map((s) => fids(s.front)), act: 0 }; },
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `${intro(A, d.G)}${fig(A, d.G)}
          ${part(`Hur ser ${FRONT[A]} ut efter vart och ett av de ${d.k} första stegen? Ett steg = en nod tas ut och dess barn läggs in. ${orderTxt(A)} Klicka på en rad för att välja den, och sedan på bokstäverna.`,
          `<div class="qtable"><div class="qlab">Från början</div>${frontHTML(A, [d.G.root])}
          ${ans.rows.map((q, i) => `<div class="qlab">Efter steg ${i + 1}</div>${frontHTML(A, q, { removable: true, row: i, active: !ctx.locked && ans.act === i })}`).join("")}</div>${ctx.locked ? "" : palette(ids(d.G))}`)}`;
      };
      on(el, ctx, { row: (v) => (ans.act = +v), pal: (v) => { const q = ans.rows[ans.act]; if (!q.includes(v)) q.push(v); }, unq: (i, t) => { ans.act = +t.dataset.r; ans.rows[ans.act].splice(+i, 1); } }, draw);
    },
    grade(d, a) { const s = this.solution(d).rows, k = s.filter((q, i) => eqArr(a.rows[i] || [], q)).length; return { score: [0, 0, 1, 2, 3][k], parts: [[k === 4 ? 1 : 0, `${k} av 4 rader rätt.`]] }; },
  };
}

// 7. Hitta målet: antal uttagna och fronten när målet tas ut
function find(A) {
  return {
    pts: 3, title: "Hitta målet",
    gen(r) { return { G: tree(A, r, { goals: 1, check: [A], ok: (G) => { const s = search(G, A); return s.found && s.order.length >= 5 && s.steps[s.steps.length - 1].front.length >= 2; } }) }; },
    blank: () => ({ n: "", q: [] }),
    solution(d) { const s = search(d.G, A); return { n: String(s.order.length), q: fids(s.steps[s.steps.length - 1].front) }; },
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `${intro(A, d.G)}${fig(A, d.G)}
          ${part(`a) Hur många noder har tagits ut ur ${FRONT[A]} när ${NAME[A]} hittar målet? Räkna med roten och målet.`, numHTML("n", ans.n, "Svar:", "noder"))}
          ${part(`b) Vilka noder finns kvar i ${FRONT[A]} precis när målet tas ut? ${orderTxt(A)}`, frontHTML(A, ans.q, { removable: true }) + palette(ids(d.G)))}`;
      };
      on(el, ctx, { n: (v, t) => (ans.n = numVal(t.value)), pal: (v) => { if (!ans.q.includes(v)) ans.q.push(v); }, unq: (i) => ans.q.splice(+i, 1) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p1 = a.n === s.n, p2 = eqArr(a.q, s.q) ? 2 : sameSet(a.q, s.q) ? 1 : 0;
      return { score: +p1 + p2, parts: [res(p1, "a) Rätt.", `a) Fel. Rätt: ${s.n} noder.`), [p2 === 2 ? 1 : 0, p2 === 2 ? "b) Rätt." : `b) ${p2 ? "Rätt noder men fel ordning." : "Fel."} Rätt: ${s.q.join(" ")}.`]] }; },
  };
}

// 8. Hitta felet i en elevs körning
const WHY = {
  oldest: (A) => `Eleven tog den nod som har legat längst i ${FRONT[A]}, som i en kö.`,
  miss: (A) => `Eleven glömde att lägga in ett av barnen i ${FRONT[A]}.`,
  order: () => "Eleven lade barnen i fel ordning, så att det högra barnet hamnade överst.",
  edge: () => "Eleven tog den nod vars senaste kant var billigast, i stället för den med lägst g.",
  lowg: (A) => A === "astar" ? "Eleven tog den nod som har lägst g och glömde h." : "Eleven tog den nod som har lägst g, i stället för lägst h.",
  lowh: () => "Eleven tog den nod som har lägst h och glömde g.",
  stop: () => "Eleven slutade söka för tidigt.",
};
const WTYPES = { dfs: ["oldest", "miss", "order"], dijkstra: ["edge", "oldest", "miss"], greedy: ["lowg", "oldest", "miss"], astar: ["lowh", "lowg", "miss"] };
const PICKS = ["oldest", "edge", "lowg", "lowh"];
function altPick(G, ef, type) {
  const key = (e) => type === "oldest" ? e.o : type === "edge" ? G.w[e.n] : type === "lowg" ? G.gc[e.n] : G.h[e.n];
  let best = 0; for (let j = 1; j < ef.length; j++) if (key(ef[j]) < key(ef[best])) best = j;
  if (type !== "oldest" && ef.some((e, j) => j !== best && key(e) === key(ef[best]))) return -1; // oklart val
  return best;
}
function faulty(G, A, type, err) {
  let bad = false;
  const o = { max: err + 3 };
  if (PICKS.includes(type)) o.pick = (s, ef, i) => {
    if (s !== err) return null;
    const k = altPick(G, ef, type);
    const others = WTYPES[A].filter((t) => t !== type && PICKS.includes(t)).map((t) => altPick(G, ef, t));
    if (k < 0 || k === i || others.includes(k)) bad = true;
    return k < 0 ? null : k;
  };
  if (type === "miss") o.kids = (s, kids) => { if (s !== err) return kids; if (!kids.length) bad = true; return kids.slice(0, -1); };
  if (type === "order") o.kids = (s, kids) => { if (s !== err) return kids; if (kids.length < 2) bad = true; return kids.slice().reverse(); };
  const run = search(G, A, o);
  if (bad || run.found || run.steps.length < err + 3) return null;
  return run.steps.map((s) => ({ taken: s.taken, added: s.added, front: fids(s.front) }));
}
function fault(A) {
  const types = WTYPES[A], opts = types.concat(["stop"]);
  return {
    pts: 2, title: "Hitta felet",
    gen(r) { for (;;) { const G = tree(A, r); for (const type of shuffle(r, types)) for (const err of shuffle(r, [1, 2, 3])) { const rows = faulty(G, A, type, err); if (rows) return { G, rows, err, type }; } } },
    blank: () => ({ row: null, why: null }),
    solution: (d) => ({ row: d.err, why: types.indexOf(d.type) }),
    view(el, d, ans, ctx) {
      const v = (x) => (isPrio(A) ? `${x}<small> ${valOf(d.G, A, x)}</small>` : x);
      const draw = () => {
        el.innerHTML = `<p>En elev har kört ${NAME[A]} på trädet nedan, från roten <b>${d.G.root}</b>. ${RULE[A]} I ett av stegen blev det fel. (Stegen efter felet följer reglerna igen, men utgår från elevens felaktiga ${FRONT[A]}.)</p>
          ${fig(A, d.G)}
          ${part("a) Klicka på det steg där det första felet görs.", `<div class="trace" role="radiogroup"><div class="tr th"><span>Steg</span><span>Tas ut</span><span>Läggs in</span><span>${A === "dfs" ? "Stacken efteråt (överst först)" : `Fronten efteråt (${isPrio(A) ? VAL[A] + " efter bokstaven" : "UT … IN"})`}</span></div>
            ${d.rows.map((x, i) => `<button type="button" class="tr${ans.row === i ? " on" : ""}" data-a="row" data-v="${i}" role="radio" aria-checked="${ans.row === i}"><span>${i + 1}</span><span>${x.taken}</span><span>${x.added.join(", ") || "–"}</span><span>${x.front.map(v).join(" ") || "tom"}</span></button>`).join("")}</div>`)}
          ${part("b) Vad gjorde eleven fel?", mcHTML("why", opts.map((t) => esc(WHY[t](A))), ans.why))}`;
      };
      on(el, ctx, { row: (v) => (ans.row = +v), why: (v) => (ans.why = +v) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.row === s.row, "a) Rätt steg.", `a) Fel. Felet görs i steg ${s.row + 1}.`), res(a.why === s.why, "b) Rätt förklaring.", "b) Fel förklaring.")]; return { score: scoreParts(p), parts: p }; },
  };
}

// 9. Jämför två algoritmer på samma träd: antal uttagna noder eller vilket mål de hittar
const SHORT = { bfs: "Bredden först tar ut noderna nivå för nivå, från vänster till höger.", dfs: "Djupet först tar alltid den nod som ligger överst på stacken, och det vänstra barnet läggs överst.",
  dijkstra: "Dijkstra tar den nod i fronten som har lägst g.", greedy: "Girig sökning tar den nod i fronten som har lägst h.", astar: "A* tar den nod i fronten som har lägst f = g + h." };
function compare(A, B, mode) {
  return {
    pts: 2, title: mode === "goal" ? `${CAP[B]} eller ${NAME[A]}?` : `${CAP[B]} mot ${NAME[A]}`,
    gen(r) {
      return { G: tree(A, r, { goals: mode === "goal" ? 2 : 1, check: [A, B].filter(isPrio), ok: (G) => { const a = search(G, A), b = search(G, B); return a.found && b.found && (mode === "goal" ? a.found !== b.found : a.order.length !== b.order.length); } }) };
    },
    blank: () => ({ a: mode === "goal" ? null : "", b: mode === "goal" ? null : "" }),
    solution(d) { const a = search(d.G, B), b = search(d.G, A); return mode === "goal" ? { a: a.found, b: b.found } : { a: String(a.order.length), b: String(b.order.length) }; },
    view(el, d, ans, ctx) {
      const goals = d.G.goals.slice().sort();
      const draw = () => {
        el.innerHTML = `<p>Både ${NAME[B]} och ${NAME[A]} söker i trädet nedan från roten <b>${d.G.root}</b>. ${SHORT[B]} ${SHORT[A]} ${goals.length > 1 ? "Målen har dubbel ring, och sökningen stannar när ett mål tas ut." : "Målet har dubbel ring och testas när en nod tas ut."}</p>${fig(A, d.G)}
          ${mode === "goal"
            ? part(`a) Vilket mål hittar ${NAME[B]}?`, pickHTML("a", goals, ans.a)) + part(`b) Vilket mål hittar ${NAME[A]}?`, pickHTML("b", goals, ans.b))
            : part(`a) Hur många noder tar ${NAME[B]} ut, med roten och målet?`, numHTML("a", ans.a, "Svar:", "noder")) + part(`b) Hur många noder tar ${NAME[A]} ut, med roten och målet?`, numHTML("b", ans.b, "Svar:", "noder"))}`;
      };
      on(el, ctx, mode === "goal" ? { a: (v) => (ans.a = v), b: (v) => (ans.b = v) } : { a: (v, t) => (ans.a = numVal(t.value)), b: (v, t) => (ans.b = numVal(t.value)) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.a === s.a, "a) Rätt.", `a) Fel. Rätt: ${s.a}.`), res(a.b === s.b, "b) Rätt.", `b) Fel. Rätt: ${s.b}.`)]; return { score: scoreParts(p), parts: p }; },
  };
}

// 10. Flera mål: vilket hittas, vad kostar det, hur många tas ut (eller varför, för DFS)
const WHYDFS = ["DFS går så djupt den kan i den vänstra delen av trädet innan den tittar längre till höger.", "DFS hittar alltid det mål som ligger närmast roten.", "DFS väljer det mål som har lägst bokstav.", "DFS tar alltid det högra barnet först."];
function goals2(A) {
  const parts = A === "dfs" ? ["goal", "count", "mc"] : ["goal", "cost", "count"];
  return {
    pts: 3, title: "Två mål",
    gen(r) {
      const ok = (G) => { const s = search(G, A); if (!s.found) return false;
        if (A === "dfs") return s.found !== search(G, "bfs").found && G.lv[s.found] > G.lv[G.goals.find((x) => x !== s.found)];
        if (A === "dijkstra") return s.found !== search(G, "bfs").found;
        return s.found !== cheapest(G); };
      return { G: tree(A, r, { goals: 2, check: isPrio(A) ? [A] : [], ok }) };
    },
    blank: () => ({ g: null, c: "", n: "", mc: null }),
    solution(d) { const s = search(d.G, A); return { g: s.found, c: String(s.cost), n: String(s.order.length), mc: 0 }; },
    view(el, d, ans, ctx) {
      const goals = d.G.goals.slice().sort(), L = "abc";
      const draw = () => {
        el.innerHTML = `${intro(A, d.G)}${fig(A, d.G)}` + parts.map((p, i) => p === "goal" ? part(`${L[i]}) Vilket mål hittar ${NAME[A]}?`, pickHTML("g", goals, ans.g))
          : p === "cost" ? part(`${L[i]}) Vad kostar vägen från roten till det mål som ${NAME[A]} hittar?`, numHTML("c", ans.c, "Svar:"))
          : p === "count" ? part(`${L[i]}) Hur många noder har tagits ut när ${NAME[A]} stannar? Räkna med roten och målet.`, numHTML("n", ans.n, "Svar:", "noder"))
          : part(`${L[i]}) Varför hittar DFS just det målet?`, mcHTML("mc", WHYDFS, ans.mc))).join("");
      };
      on(el, ctx, { g: (v) => (ans.g = v), c: (v, t) => (ans.c = numVal(t.value)), n: (v, t) => (ans.n = numVal(t.value)), mc: (v) => (ans.mc = +v) }, draw);
    },
    grade(d, a) {
      const s = this.solution(d), L = "abc";
      const p = parts.map((k, i) => k === "goal" ? res(a.g === s.g, `${L[i]}) Rätt.`, `${L[i]}) Fel. ${CAP[A]} hittar ${s.g}.`) : k === "cost" ? res(a.c === s.c, `${L[i]}) Rätt.`, `${L[i]}) Fel. Rätt: ${s.c}.`)
        : k === "count" ? res(a.n === s.n, `${L[i]}) Rätt.`, `${L[i]}) Fel. Rätt: ${s.n}.`) : res(a.mc === s.mc, `${L[i]}) Rätt.`, `${L[i]}) Fel.`));
      return { score: scoreParts(p), parts: p };
    },
  };
}

// 11. Vilken algoritm? Tre körningar på samma träd
function which(A, known, none) {
  const names = known.map((k) => CAP[k]).concat(none ? ["Ingen av dem"] : []);
  return {
    pts: 3, title: "Vilken algoritm?",
    gen(r) {
      for (;;) {
        const G = tree(A, r, { goals: 0, check: known.filter(isPrio) });
        const seqOf = (k) => k === "none" ? (() => { const o = [G.root]; for (let i = 0; i < o.length; i++) o.push(...G.adj[o[i]].slice().reverse()); return o; })().slice(0, 7) : search(G, k, { goals: [], max: 7 }).order;
        const use = [A].concat(shuffle(r, known.filter((k) => k !== A).concat(none ? ["none"] : [])).slice(0, 2));
        const seqs = shuffle(r, use).map((k) => ({ k, s: seqOf(k) }));
        if (new Set(seqs.map((x) => x.s.join(""))).size < 3) continue;
        if (seqs.some((x) => known.some((k) => k !== x.k && search(G, k, { goals: [], max: 7 }).order.join("") === x.s.join("")))) continue;
        if (seqs.some((x) => x.k === "none" && known.some((k) => search(G, k, { goals: [], max: 7 }).order.join("") === x.s.join("")))) continue;
        return { G, seqs: seqs.map((x) => ({ s: x.s, k: x.k === "none" ? names.length - 1 : known.indexOf(x.k) })) };
      }
    },
    blank: () => ({ v: [null, null, null] }),
    solution: (d) => ({ v: d.seqs.map((x) => x.k) }),
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `<p>Tre elever har sökt i trädet nedan från roten <b>${d.G.root}</b>, med var sin algoritm. Det finns inget mål, så de söker igenom trädet. Här är de sju första noderna som var och en tog ut.${DR(A).w ? " Talen på kanterna är kostnader." : ""}${DR(A).h ? " Talet under en nod är dess h." : ""} Barnen tas från vänster till höger${known.includes("dfs") ? ", och i djupet först hamnar det vänstra barnet överst på stacken" : ""}.</p>${graphSVG(d.G, DR(A))}
          ${d.seqs.map((x, i) => part(`${"abc"[i]}) <span class="mono">${x.s.join(" ")}</span> – vilken algoritm?`, segHTML("p" + i, names, ans.v[i]))).join("")}`;
      };
      on(el, ctx, { p0: (v) => (ans.v[0] = +v), p1: (v) => (ans.v[1] = +v), p2: (v) => (ans.v[2] = +v) }, draw);
    },
    grade(d, a) { const p = d.seqs.map((x, i) => res(a.v[i] === x.k, `${"abc"[i]}) Rätt.`, `${"abc"[i]}) Fel. Rätt: ${names[x.k]}.`)); return { score: scoreParts(p), parts: p }; },
  };
}

// 12. Häng in en ny nod så att den tas ut som nummer k
function hang(A) {
  const posOf = (d, p) => { const G2 = withChild(d.G, p, d.x, d.c, d.hx); return search(G2, A).order.indexOf(d.x) + 1; };
  return {
    pts: 2, title: "Häng in en ny nod",
    gen(r) {
      for (;;) {
        const G = tree(A, r, { n: [8, 11] }), x = LETTERS[G.nodes.length], d = { G, x, c: ri(r, 1, 9), hx: ri(r, 1, 10) };
        const ok = ids(G).filter((p) => !G.goals.includes(p) && !search(withChild(G, p, x, d.c, d.hx), A).tie);
        const pos = [...new Set(ok.map((p) => posOf(d, p)))].filter((k) => k > 1 && k <= G.nodes.length - 1);
        if (pos.length >= 2) { d.k = pick(r, pos); return d; }
      }
    },
    blank: () => ({ p: null }),
    solution(d) { return { p: ids(d.G).find((p) => !d.G.goals.includes(p) && posOf(d, p) === d.k) }; },
    view(el, d, ans, ctx) {
      const extra = A === "dijkstra" ? ` Kanten till ${d.x} kostar <b>${d.c}</b>.` : A === "greedy" ? ` ${d.x} har h = <b>${d.hx}</b>.` : A === "astar" ? ` Kanten till ${d.x} kostar <b>${d.c}</b>, och ${d.x} har h = <b>${d.hx}</b>.` : "";
      const draw = () => {
        const G2 = ans.p ? withChild(d.G, ans.p, d.x, d.c, d.hx) : d.G;
        el.innerHTML = `<p>En ny nod <b>${d.x}</b> ska hängas in i trädet. Den blir det <b>sista</b> (högra) barnet till den nod du väljer.${extra} ${d.x} är inget mål.</p>
          ${part(`Välj föräldern så att ${NAME[A]} tar ut <b>${d.x}</b> som nummer <b>${d.k}</b>. Roten är nummer 1. ${RULE[A]} Klicka på en nod för att hänga in ${d.x} under den.`,
          fig(A, G2, { click: !ctx.locked, cls: ans.p ? { [d.x]: "new", [ans.p]: "sel" } : {} }) + `<div class="seqbar"><span>${ans.p ? `${d.x} hänger under ${ans.p}` : `${d.x} är inte inhängd än`}</span></div>`)}`;
      };
      on(el, ctx, { node: (v) => { if (v !== d.x && !d.G.goals.includes(v)) ans.p = ans.p === v ? null : v; } }, draw);
    },
    grade(d, a) { if (!a.p) return { score: 0, parts: [[0, "Ingen förälder vald."]] }; const k = posOf(d, a.p); return k === d.k ? { score: 2, parts: [[1, `Rätt – ${d.x} tas ut som nummer ${k}.`]] } : { score: 0, parts: [[0, k ? `Under ${a.p} tas ${d.x} ut som nummer ${k}, inte ${d.k}.` : `Under ${a.p} hinner målet tas ut före ${d.x}.`]] }; },
  };
}

// 13. Flervalsfrågor om begrepp
function concept(pool, n, title) {
  return {
    pts: n, title,
    gen(r) { return { items: shuffle(r, pool.map((_, i) => i)).slice(0, n).map((i) => ({ i, ord: shuffle(r, pool[i][1].map((_, j) => j)) })) }; },
    blank: () => ({ v: Array(n).fill(null) }),
    solution: (d) => ({ v: d.items.map((it) => it.ord.indexOf(0)) }),
    view(el, d, ans, ctx) {
      const H = {}; d.items.forEach((_, j) => (H["m" + j] = (v) => (ans.v[j] = +v)));
      const draw = () => { el.innerHTML = d.items.map((it, j) => part(`${"abc"[j]}) ${pool[it.i][0]}`, mcHTML("m" + j, it.ord.map((k) => esc(pool[it.i][1][k])), ans.v[j]))).join(""); };
      on(el, ctx, H, draw);
    },
    grade(d, a) { const s = this.solution(d).v, p = s.map((x, j) => res(a.v[j] === x, `${"abc"[j]}) Rätt.`, `${"abc"[j]}) Fel. Rätt: ${pool[d.items[j].i][1][0]}`)); return { score: scoreParts(p), parts: p }; },
  };
}

/* ================= Uppgifter för en algoritm ================= */
// DFS: sätt ut bokstäverna
function labels() {
  return {
    pts: 3, title: "Sätt ut bokstäverna",
    gen(r) { return { G: tree("dfs", r) }; },
    blank: () => ({ v: {}, sel: null }),
    solution: (d) => ({ v: Object.fromEntries(ids(d.G).map((x) => [x, x])), sel: null }),
    view(el, d, ans, ctx) {
      const ord = search(d.G, "dfs").order;
      const draw = () => {
        const label = {}; ids(d.G).forEach((x) => (label[x] = ans.v[x] || "?"));
        el.innerHTML = `<p>Djupet först har sökt igenom ett träd och tagit ut noderna i den här ordningen:</p><p class="mono" style="font-size:1.15rem;font-weight:700;letter-spacing:.12em">${ord.join(" ")}</p>
          <p>Här är trädets form, men bokstäverna saknas. ${RULE.dfs}</p>
          ${part("Klicka på en nod och sedan på den bokstav som ska stå där.", graphSVG(d.G, { click: !ctx.locked, label, cls: ans.sel ? { [ans.sel]: "sel" } : {} }) + (ctx.locked ? "" : palette(ids(d.G))))}`;
      };
      on(el, ctx, { node: (v) => (ans.sel = ans.sel === v ? null : v), pal: (l) => { if (!ans.sel) return; Object.keys(ans.v).forEach((k) => ans.v[k] === l && delete ans.v[k]); ans.v[ans.sel] = l; ans.sel = null; } }, draw);
    },
    grade(d, a) { const keys = ids(d.G), k = keys.filter((x) => a.v[x] === x).length, sc = byFrac(k, keys.length, 3); return { score: sc, parts: [[sc === 3 ? 1 : 0, `${k} av ${keys.length} noder rätt.`]] }; },
  };
}
// DFS: minne i ett fullt träd
const FULL = S.treeG({ root: "A", ch: { A: ["B", "C"], B: ["D", "E"], C: ["F", "G"] } });
function memory() {
  return {
    pts: 2, title: "Stacken eller kön?",
    gen(r) { return { b: ri(r, 2, 4), d: ri(r, 3, 5) }; },
    blank: () => ({ a: "", b: "" }),
    solution: (d) => ({ a: String((d.b - 1) * d.d + 1), b: String(d.b ** d.d) }),
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `<p>I ett <b>fullt träd</b> har varje nod lika många barn, ända ned till den sista nivån. Här är ett fullt träd där varje nod har 2 barn och nivåerna är 0, 1 och 2:</p>${graphSVG(FULL, { badge: FULL.lv })}
          <p>Tänk dig nu ett fullt träd där varje nod har <b>${d.b}</b> barn och den sista nivån är nivå <b>${d.d}</b>. Det finns inget mål, så sökningen går igenom hela trädet.</p>
          ${part(`a) Djupet först: hur många noder ligger som mest på stacken samtidigt? Tips: tänk på läget när DFS för första gången har nått ned till nivå ${d.d}.`, numHTML("a", ans.a, "Svar:", "noder"))}
          ${part("b) Bredden först: hur många noder står som mest i kön samtidigt?", numHTML("b", ans.b, "Svar:", "noder"))}`;
      };
      on(el, ctx, { a: (v, t) => (ans.a = numVal(t.value)), b: (v, t) => (ans.b = numVal(t.value)) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.a === s.a, "a) Rätt.", `a) Fel. Rätt: ${s.a} (${d.b - 1} syskon på varje nivå från 1 till ${d.d}, plus 1).`), res(a.b === s.b, "b) Rätt.", `b) Fel. Rätt: ${d.b} upphöjt till ${d.d} = ${s.b}.`)]; return { score: scoreParts(p), parts: p }; },
  };
}
// DFS: oändliga grenar och djupbegränsning
const INF_A = ["DFS går ned i den vänstra grenen och kommer aldrig tillbaka, så den hittar aldrig målet.", "DFS hittar målet, men det tar lite längre tid.", "DFS märker att grenen är oändlig och hoppar över den.", "DFS backar efter tio nivåer."];
const INF_B = ["BFS hittar målet, eftersom den tar en nivå i taget och kommer till nivå 2 efter ett ändligt antal steg.", "BFS fastnar också i den vänstra grenen.", "BFS hittar inte målet, eftersom grenen är oändlig.", "Det går inte att veta."];
function infinite() {
  return {
    pts: 3, title: "Grenar utan slut",
    gen(r) { const G = tree("dfs", r, { goals: 1, goalLv: 2, ok: (G) => G.depth >= 3 && search(G, "dfs", { limit: 2 }).found && search(G, "dfs", { limit: 2 }).order.length !== search(G, "dfs").order.length }); return { G, oa: shuffle(r, [0, 1, 2, 3]), ob: shuffle(r, [0, 1, 2, 3]) }; },
    blank: () => ({ a: null, b: null, n: "" }),
    solution: (d) => ({ a: d.oa.indexOf(0), b: d.ob.indexOf(0), n: String(search(d.G, "dfs", { limit: 2 }).order.length) }),
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `<p>Tänk dig ett träd där den vänstra grenen aldrig tar slut: varje nod längst till vänster har alltid ett nytt barn under sig. Målet ligger på nivå 2 i den högra delen av trädet.</p>
          ${part("a) Vad händer med djupet först?", mcHTML("a", d.oa.map((i) => esc(INF_A[i])), ans.a))}
          ${part("b) Vad händer med bredden först?", mcHTML("b", d.ob.map((i) => esc(INF_B[i])), ans.b))}
          <p style="margin-top:14px">Ett sätt att rädda DFS är en <b>djupgräns</b>: noder på gränsen tas ut och testas som vanligt, men deras barn läggs inte på stacken. Här är ett vanligt träd. ${RULE.dfs}</p>${graphSVG(d.G, { badge: d.G.lv })}${legendGoal(d.G)}<p class="mini">Talet vid noden är dess nivå.</p>
          ${part("c) DFS söker med djupgränsen 2. Hur många noder har tagits ut när målet hittas? Räkna med roten och målet.", numHTML("n", ans.n, "Svar:", "noder"))}`;
      };
      on(el, ctx, { a: (v) => (ans.a = +v), b: (v) => (ans.b = +v), n: (v, t) => (ans.n = numVal(t.value)) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.a === s.a, "a) Rätt.", "a) Fel."), res(a.b === s.b, "b) Rätt.", "b) Fel."), res(a.n === s.n, "c) Rätt.", `c) Fel. Rätt: ${s.n}.`)]; return { score: scoreParts(p), parts: p }; },
  };
}
// Dijkstra: räkna g / A*: räkna f
function values(A) {
  const V = A === "astar" ? "f" : "g";
  return {
    pts: 2, title: A === "astar" ? "Räkna f" : "Räkna g",
    gen(r) { const G = tree(A, r, { goals: 0, check: [] }); const c = shuffle(r, G.nodes.filter((n) => G.lv[n.id] >= 2).map((n) => n.id)).slice(0, 2); return { G, c }; },
    blank: () => ({ a: "", b: "" }),
    solution: (d) => { const f = (x) => String(A === "astar" ? d.G.gc[x] + d.G.h[x] : d.G.gc[x]); return { a: f(d.c[0]), b: f(d.c[1]) }; },
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `<p>${A === "astar" ? "<b>g</b> är kostnaden för vägen från roten till noden. <b>h</b> står under noden. <b>f = g + h</b>." : "<b>g</b> är kostnaden för hela vägen från roten ned till noden: summan av kostnaderna på kanterna längs vägen."} Roten har g = 0.</p>${graphSVG(d.G, DR(A))}
          ${part(`a) Vad är ${V} för <b>${d.c[0]}</b>?`, numHTML("a", ans.a, `${V}(${d.c[0]}) =`))}${part(`b) Vad är ${V} för <b>${d.c[1]}</b>?`, numHTML("b", ans.b, `${V}(${d.c[1]}) =`))}`;
      };
      on(el, ctx, { a: (v, t) => (ans.a = numVal(t.value)), b: (v, t) => (ans.b = numVal(t.value)) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.a === s.a, "a) Rätt.", `a) Fel. Rätt: ${s.a}.`), res(a.b === s.b, "b) Rätt.", `b) Fel. Rätt: ${s.b}.`)]; return { score: scoreParts(p), parts: p }; },
  };
}
// Dijkstra: vilken kostnad gör att det andra målet hittas?
function setCost() {
  return {
    pts: 2, title: "Ändra en kostnad",
    gen(r) {
      for (;;) {
        const G = tree("dijkstra", r, { goals: 2, ok: (G) => !!search(G, "dijkstra").found });
        const X = search(G, "dijkstra").found, Y = G.goals.find((g) => g !== X);
        const anc = (n) => { const a = []; for (let c = n; c; c = G.par[c]) a.push(c); return a; };
        const ax = anc(X), cand = anc(Y).filter((n) => n !== G.root && !ax.includes(n));
        if (!cand.length) continue;
        const q = pick(r, cand), s = G.gc[Y] - G.w[q], lim = G.gc[X] - s - 1; // Y hittas om ? ≤ lim
        if (lim < 1 || G.w[q] <= lim) continue;
        const good = ri(r, 1, lim), badv = shuffle(r, Array.from({ length: 12 }, (_, i) => lim + 2 + i)).slice(0, 3);
        const T2 = { ...G.T, w: { ...G.w, [q]: good } }, G2 = S.treeG(T2), s2 = search(G2, "dijkstra");
        if (s2.found !== Y || s2.tie) continue;
        const opts = shuffle(r, [good].concat(badv));
        return { G, X, Y, q, opts, good, cost: s + good };
      }
    },
    blank: () => ({ v: null, c: "" }),
    solution: (d) => ({ v: d.opts.indexOf(d.good), c: String(d.cost) }),
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `<p>Dijkstra söker från roten <b>${d.G.root}</b>. Det finns två mål, <b>${d.X}</b> och <b>${d.Y}</b>. Kostnaden på kanten till <b>${d.q}</b> är okänd (?).</p>${graphSVG(d.G, { w: true, qEdge: d.q })}${legendGoal(d.G)}
          ${part(`a) Vilket värde på ? gör att Dijkstra hittar <b>${d.Y}</b> i stället för ${d.X}?`, segHTML("v", d.opts.map(String), ans.v))}
          ${part(`b) Vad kostar då vägen från roten till ${d.Y}?`, numHTML("c", ans.c, "Svar:"))}`;
      };
      on(el, ctx, { v: (v) => (ans.v = +v), c: (v, t) => (ans.c = numVal(t.value)) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.v === s.v, "a) Rätt.", `a) Fel. Rätt: ${d.good}.`), res(a.c === s.c, "b) Rätt.", `b) Fel. Rätt: ${s.c}.`)]; return { score: scoreParts(p), parts: p }; },
  };
}
// Dijkstra och A*: testa målet när det tas ut eller när det läggs in
const GT = ["När ett mål tas ut vet man att inget billigare mål finns kvar i fronten. När det läggs in kan en billigare väg till ett annat mål fortfarande finnas.", "Det går snabbare att testa när noden tas ut.", "Det spelar ingen roll – båda sätten hittar alltid samma mål.", "När noden läggs in vet man inte vad den heter än."];
function goalTest(A) {
  return {
    pts: 3, title: "När testas målet?",
    gen(r) { return { G: tree(A, r, { goals: 2, ok: (G) => { const a = search(G, A), b = search(G, A, { onInsert: true }); return a.found && b.found && a.found !== b.found; } }), ord: shuffle(r, [0, 1, 2, 3]) }; },
    blank: () => ({ a: null, b: null, mc: null }),
    solution: (d) => ({ a: search(d.G, A).found, b: search(d.G, A, { onInsert: true }).found, mc: d.ord.indexOf(0) }),
    view(el, d, ans, ctx) {
      const goals = d.G.goals.slice().sort();
      const draw = () => {
        el.innerHTML = `<p>${CAP[A]} söker från roten <b>${d.G.root}</b>. ${RULE[A]} Det finns två mål.</p>${fig(A, d.G)}
          ${part(`a) Som vanligt testas målet när en nod <b>tas ut</b>. Vilket mål hittar ${NAME[A]}?`, pickHTML("a", goals, ans.a))}
          ${part(`b) Nu testas målet i stället när en nod <b>läggs in</b> i fronten, och sökningen stannar direkt. Vilket mål hittar ${NAME[A]} då?`, pickHTML("b", goals, ans.b))}
          ${part("c) Varför ska målet testas när noden tas ut?", mcHTML("mc", d.ord.map((i) => esc(GT[i])), ans.mc))}`;
      };
      on(el, ctx, { a: (v) => (ans.a = v), b: (v) => (ans.b = v), mc: (v) => (ans.mc = +v) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.a === s.a, "a) Rätt.", `a) Fel. Rätt: ${s.a}.`), res(a.b === s.b, "b) Rätt.", `b) Fel. Rätt: ${s.b}.`), res(a.mc === s.mc, "c) Rätt.", "c) Fel.")]; return { score: scoreParts(p), parts: p }; },
  };
}
// Girig: vad kostar vägen den hittar, jämfört med den billigaste?
const GWHY = ["Girig sökning tittar bara på h och struntar i vad vägen hittills har kostat.", "Girig sökning tar alltid den billigaste kanten.", "Girig sökning går nivå för nivå.", "h är fel räknat i trädet."];
function greedyCost() {
  return {
    pts: 3, title: "Vad kostade det?",
    gen(r) { return { G: tree("greedy", r, { goals: 2, check: ["greedy"], ok: (G) => { const s = search(G, "greedy"); return s.found && s.found !== cheapest(G); } }), ord: shuffle(r, [0, 1, 2, 3]) }; },
    blank: () => ({ a: "", b: "", mc: null }),
    solution: (d) => ({ a: String(search(d.G, "greedy").cost), b: String(d.G.gc[cheapest(d.G)]), mc: d.ord.indexOf(0) }),
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `${intro("greedy", d.G)}${fig("greedy", d.G)}
          ${part("a) Vad kostar vägen från roten till det mål som girig sökning hittar?", numHTML("a", ans.a, "Svar:"))}
          ${part("b) Vad kostar vägen till det billigaste målet?", numHTML("b", ans.b, "Svar:"))}
          ${part("c) Varför hittar girig sökning inte alltid det billigaste målet?", mcHTML("mc", d.ord.map((i) => esc(GWHY[i])), ans.mc))}`;
      };
      on(el, ctx, { a: (v, t) => (ans.a = numVal(t.value)), b: (v, t) => (ans.b = numVal(t.value)), mc: (v) => (ans.mc = +v) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.a === s.a, "a) Rätt.", `a) Fel. Rätt: ${s.a}.`), res(a.b === s.b, "b) Rätt.", `b) Fel. Rätt: ${s.b}.`), res(a.mc === s.mc, "c) Rätt.", "c) Fel.")]; return { score: scoreParts(p), parts: p }; },
  };
}
// A*: girig mot A* med två mål
function greedyVsAstar() {
  return {
    pts: 3, title: "Girig mot A*",
    gen(r) { return { G: tree("astar", r, { goals: 2, check: ["astar", "greedy"], ok: (G) => { const a = search(G, "astar"), g = search(G, "greedy"); return a.found && g.found && a.found !== g.found; } }) }; },
    blank: () => ({ g: null, a: null, c: "" }),
    solution: (d) => { const a = search(d.G, "astar"); return { g: search(d.G, "greedy").found, a: a.found, c: String(a.cost) }; },
    view(el, d, ans, ctx) {
      const goals = d.G.goals.slice().sort();
      const draw = () => {
        el.innerHTML = `<p>Både girig sökning och A* söker från roten <b>${d.G.root}</b>. ${SHORT.greedy} ${SHORT.astar} Det finns två mål (dubbel ring), och sökningen stannar när ett mål tas ut.</p>${fig("astar", d.G)}
          ${part("a) Vilket mål hittar girig sökning?", pickHTML("g", goals, ans.g))}${part("b) Vilket mål hittar A*?", pickHTML("a", goals, ans.a))}
          ${part("c) Vad kostar vägen till det mål som A* hittar?", numHTML("c", ans.c, "Svar:"))}`;
      };
      on(el, ctx, { g: (v) => (ans.g = v), a: (v) => (ans.a = v), c: (v, t) => (ans.c = numVal(t.value)) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.g === s.g, "a) Rätt.", `a) Fel. Rätt: ${s.g}.`), res(a.a === s.a, "b) Rätt.", `b) Fel. Rätt: ${s.a}.`), res(a.c === s.c, "c) Rätt.", `c) Fel. Rätt: ${s.c}.`)]; return { score: scoreParts(p), parts: p }; },
  };
}
// A*: hitta noden där h överskattar
const ADM = ["h är aldrig större än den verkliga billigaste kostnaden från noden till ett mål.", "h är alltid större än den verkliga kostnaden.", "h är lika med antalet steg till målet.", "h är 0 för alla noder utom roten."];
function admissible() {
  return {
    pts: 3, title: "Överskattar h?",
    gen(r) { return { G: tree("astar", r, { goals: 2, h: "over", check: ["astar"], ok: (G) => !!search(G, "astar").found }), ord: shuffle(r, [0, 1, 2, 3]) }; },
    blank: () => ({ n: null, mc: null, yn: null }),
    solution: (d) => { const s = search(d.G, "astar"); return { n: d.G.over, mc: d.ord.indexOf(0), yn: s.cost === d.G.gc[cheapest(d.G)] ? 0 : 1 }; },
    view(el, d, ans, ctx) {
      const draw = () => {
        el.innerHTML = `<p>En heuristik <b>överskattar</b> i en nod om h är större än vad det verkligen kostar som billigast att gå från noden ned till ett mål. (En nod som inte har något mål under sig kan inte överskatta.) I trädet nedan överskattar h i <b>en</b> nod.</p>${fig("astar", d.G, { click: !ctx.locked, cls: ans.n ? { [ans.n]: "sel" } : {} })}
          ${part("a) Klicka på noden där h överskattar.", `<div class="seqbar"><span>${ans.n ? "Vald: " + ans.n : "Ingen nod vald än."}</span></div>`)}
          ${part("b) När hittar A* alltid det billigaste målet?", mcHTML("mc", d.ord.map((i) => esc(ADM[i])), ans.mc))}
          ${part("c) A* söker från roten i trädet ovan. Hittar A* ändå det billigaste målet här?", segHTML("yn", ["Ja", "Nej"], ans.yn))}`;
      };
      on(el, ctx, { node: (v) => (ans.n = ans.n === v ? null : v), mc: (v) => (ans.mc = +v), yn: (v) => (ans.yn = +v) }, draw);
    },
    grade(d, a) { const s = this.solution(d), p = [res(a.n === s.n, "a) Rätt.", `a) Fel. Det är ${s.n}.`), res(a.mc === s.mc, "b) Rätt.", "b) Fel."), res(a.yn === s.yn, "c) Rätt.", `c) Fel. Rätt: ${s.yn ? "Nej" : "Ja"}.`)]; return { score: scoreParts(p), parts: p }; },
  };
}

/* ================= Påståenden och begreppsfrågor ================= */
const TF = {
  dfs: [["DFS tar alltid ut den nod som lades in senast.", true], ["DFS hittar alltid det mål som ligger närmast roten.", false], ["DFS går så långt ned som möjligt innan den backar.", true],
    ["DFS använder en kö där den som har väntat längst tas ut först.", false], ["Stacken i DFS blir oftast mycket mindre än kön i BFS.", true], ["När DFS kommer till ett löv tar den ut den nod som ligger överst på stacken.", true],
    ["DFS tar ut alla noder på nivå 1 innan någon nod på nivå 2.", false], ["I ett träd där en gren aldrig tar slut kan DFS fastna.", true], ["DFS och BFS tar alltid ut noderna i samma ordning.", false]],
  dijkstra: [["Dijkstra tar alltid ut den nod i fronten som har lägst g.", true], ["g är kostnaden för hela vägen från roten till noden.", true], ["Dijkstra tar ut den nod vars senaste kant är billigast.", false],
    ["Om det finns flera mål hittar Dijkstra det som är billigast att nå.", true], ["Dijkstra hittar alltid det mål som har minst antal steg från roten.", false], ["Dijkstra behöver en uppskattning av hur långt det är kvar till målet.", false],
    ["En nod med lågt g kan ligga djupare i trädet än en nod med högt g.", true], ["Dijkstra testar målet när noden läggs in i fronten.", false], ["Om alla kanter kostar lika mycket tar Dijkstra ut noderna som bredden först.", true]],
  greedy: [["Girig sökning tar ut den nod i fronten som har lägst h.", true], ["Girig sökning hittar alltid det billigaste målet.", false], ["h är en uppskattning av kostnaden från noden till närmaste mål.", true],
    ["Girig sökning räknar med hur mycket vägen hittills har kostat.", false], ["Ett mål har h = 0.", true], ["Girig sökning tar ofta ut färre noder än Dijkstra.", true],
    ["Girig sökning tar ut noderna nivå för nivå.", false], ["En dålig heuristik kan locka girig sökning åt fel håll.", true], ["Girig sökning tittar på kostnaderna på kanterna när den väljer nod.", false]],
  astar: [["A* tar ut den nod i fronten som har lägst f = g + h.", true], ["Om h aldrig överskattar hittar A* det billigaste målet.", true], ["A* struntar i hur mycket vägen hittills har kostat.", false],
    ["f är kostnaden hittills plus en uppskattning av resten.", true], ["A* tar alltid ut fler noder än Dijkstra.", false], ["Om h = 0 för alla noder blir A* samma sak som Dijkstra.", true],
    ["En heuristik som överskattar kan få A* att hitta ett dyrare mål.", true], ["A* testar målet när noden läggs in i fronten.", false], ["A* tar ut den nod som har lägst h.", false]],
};
const TF_GREEDY2 = [["Girig sökning kan hitta ett dyrare mål än Dijkstra.", true], ["Girig sökning och A* tar alltid ut noderna i samma ordning.", false], ["Om alla noder har samma h tar girig sökning ut noderna i den ordning de lades in.", true],
  ["Girig sökning tar alltid ut fler noder än bredden först.", false], ["En heuristik som alltid är 0 hjälper inte girig sökning alls.", true], ["Girig sökning hittar alltid målet om det finns i trädet.", true]];
const C_DIJ = [
  ["Vad är g för en nod?", ["Kostnaden för vägen från roten till noden.", "Kostnaden för den senaste kanten.", "Antalet steg från roten.", "En uppskattning av kostnaden kvar till målet."]],
  ["Om alla kanter kostar 1, i vilken ordning tar Dijkstra ut noderna?", ["I samma ordning som bredden först.", "I samma ordning som djupet först.", "I bokstavsordning.", "I omvänd ordning mot bredden först."]],
  ["Varför hittar Dijkstra det billigaste målet?", ["Noderna tas ut i ordning efter g, så när ett mål tas ut finns inget billigare kvar i fronten.", "Dijkstra provar alla vägar och jämför dem på slutet.", "Dijkstra tar alltid den billigaste kanten.", "Det gör den inte alltid."]],
  ["Vilket mål hittar Dijkstra om det finns flera?", ["Det som är billigast att nå.", "Det som ligger närmast roten i antal steg.", "Det som ligger längst till vänster.", "Det som har lägst bokstav."]],
  ["Vad ligger i fronten hos Dijkstra?", ["Noder som har upptäckts men inte tagits ut än, var och en med sitt g.", "Alla noder som har tagits ut.", "Bara målen.", "Noderna på den nivå som undersöks."]],
];
const C_GREEDY = [
  ["Vad är h?", ["En uppskattning av hur mycket det kostar från noden till närmaste mål.", "Kostnaden för vägen från roten till noden.", "Nodens nivå i trädet.", "Antalet barn noden har."]],
  ["Vad tittar girig sökning på när den väljer nästa nod?", ["Bara h – hur nära ett mål noden verkar vara.", "Bara g – hur mycket vägen hittills har kostat.", "Både g och h.", "Vilken nod som lades in först."]],
  ["Hittar girig sökning alltid det billigaste målet?", ["Nej, den struntar i vad vägen hittills har kostat.", "Ja, alltid.", "Ja, om trädet är litet.", "Nej, den hittar aldrig det billigaste."]],
  ["Varför tar girig sökning ofta ut få noder?", ["Den går rakt mot det som verkar vara närmast ett mål.", "Den hoppar över alla löv.", "Den tittar bara på nivå 1.", "Den tar alltid den billigaste kanten."]],
  ["Vad händer om h är lika för alla noder?", ["Alla noder ser lika bra ut, så den tar dem i den ordning de lades in – som bredden först.", "Den hittar inget mål.", "Den blir samma sak som A*.", "Den tar alltid det högra barnet."]],
];
const C_ASTAR = [
  ["Om h = 0 för alla noder blir A* samma sak som …", ["Dijkstra", "Girig sökning", "Djupet först", "Bredden först"]],
  ["Om A* struntar i g och bara använder h blir den samma sak som …", ["Girig sökning", "Dijkstra", "Djupet först", "Bredden först"]],
  ["Varför tar A* ofta ut färre noder än Dijkstra?", ["h styr sökningen mot målet, så noder som leder bort tas ut senare eller inte alls.", "A* hoppar över noder med högt g.", "A* testar målet när det läggs in.", "A* söker bara på en nivå."]],
];

/* ================= Sidornas uppgifter ================= */
function build(A) {
  const L = (lv, q) => ({ ...q, level: lv });
  const spec = {
    dfs: [["e1", "E", frontStep("dfs")], ["e2", "E", order("dfs")], ["e3", "E", who("dfs")], ["e4", "E", state("dfs")], ["e5", "E", tf(TF.dfs)],
      ["c1", "C", run("dfs")], ["c2", "C", find("dfs")], ["c3", "C", labels()], ["c4", "C", fault("dfs")], ["c5", "C", compare("dfs", "bfs", "count")],
      ["a1", "A", goals2("dfs")], ["a2", "A", memory()], ["a3", "A", infinite()], ["a4", "A", which("dfs", ["bfs", "dfs"], true)], ["a5", "A", hang("dfs")]],
    dijkstra: [["e1", "E", frontStep("dijkstra")], ["e2", "E", values("dijkstra")], ["e3", "E", order("dijkstra")], ["e4", "E", who("dijkstra")], ["e5", "E", tf(TF.dijkstra)],
      ["c1", "C", run("dijkstra")], ["c2", "C", find("dijkstra")], ["c3", "C", goals2("dijkstra")], ["c4", "C", fault("dijkstra")], ["c5", "C", compare("dijkstra", "bfs", "goal")],
      ["a1", "A", which("dijkstra", ["bfs", "dfs", "dijkstra"])], ["a2", "A", setCost()], ["a3", "A", goalTest("dijkstra")], ["a4", "A", hang("dijkstra")], ["a5", "A", concept(C_DIJ, 3, "Begrepp")]],
    greedy: [["e1", "E", frontStep("greedy")], ["e2", "E", order("greedy")], ["e3", "E", who("greedy")], ["e4", "E", state("greedy")], ["e5", "E", tf(TF.greedy)],
      ["c1", "C", run("greedy")], ["c2", "C", find("greedy")], ["c3", "C", goals2("greedy")], ["c4", "C", fault("greedy")], ["c5", "C", compare("greedy", "dijkstra", "count")],
      ["a1", "A", which("greedy", ["bfs", "dfs", "dijkstra", "greedy"])], ["a2", "A", greedyCost()], ["a3", "A", hang("greedy")], ["a4", "A", concept(C_GREEDY, 3, "Begrepp")], ["a5", "A", tf(TF_GREEDY2, 4, 2, "Girig jämfört med andra")]],
    astar: [["e1", "E", values("astar")], ["e2", "E", frontStep("astar")], ["e3", "E", order("astar")], ["e4", "E", who("astar")], ["e5", "E", tf(TF.astar)],
      ["c1", "C", run("astar")], ["c2", "C", find("astar")], ["c3", "C", greedyVsAstar()], ["c4", "C", fault("astar")], ["c5", "C", compare("astar", "dijkstra", "count")],
      ["a1", "A", admissible()], ["a2", "A", which("astar", ["bfs", "dfs", "dijkstra", "greedy", "astar"])], ["a3", "A", goalTest("astar")], ["a4", "A", hang("astar")], ["a5", "A", concept(C_ASTAR, 2, "Släktskap")]],
  }[A];
  const Q = {}; spec.forEach(([id, lv, q]) => (Q[id] = L(lv, q)));
  const ORDER = spec.map((x) => x[0]);
  const PRACTICE = { dfs: ["e1", "e2", "e3", "e4", "c1", "c2", "c3", "c4", "a1", "a5"], dijkstra: ["e1", "e2", "e3", "e4", "c1", "c2", "c3", "c4", "a2", "a3"],
    greedy: ["e1", "e2", "e3", "e4", "c1", "c2", "c3", "c4", "a2", "a3"], astar: ["e1", "e2", "e3", "e4", "c1", "c2", "c3", "c4", "a1", "a3"] }[A];
  return { Q, ORDER, PRACTICE };
}
window.SOKQ = { build, frontStep, order, who, state, tf, run, find, fault, compare, goals2, which, hang, concept, faulty };
})();
