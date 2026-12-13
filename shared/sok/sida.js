/*
 * Sidram för kunskapsbedömningarna om sökalgoritmer: flikar, exempelkörning i teorin,
 * kontrollfrågor, övningar (rapporteras som eget material) och kunskapsbedömningen.
 * Sidan sätter window.SOKSIDA = { algo, material, title, demo: {T}, checks: [...] } före det här skriptet.
 */
(function () {
"use strict";
const S = window.SOK, C = window.SOKSIDA, A = C.algo, $ = (id) => document.getElementById(id);
const { Q, ORDER, PRACTICE } = window.SOKQ.build(A);
const N = ORDER.length, MATERIAL = C.material, OVA = C.material.replace(/-bedomning$/, "") + "-ova";
const seedFor = (code, nick) => C.material + "|v1|" + String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "") + "|" + String(nick || "").replace(/\s+/g, " ").trim().toLowerCase();
function makeTest(code, nick) { const base = seedFor(code, nick); return ORDER.map((id) => ({ id, data: Q[id].gen(S.rng(base + "|" + id)) })); }
function gradeAll(test, answers) { return test.map(({ id, data }) => { const g = Q[id].grade(data, answers[id] || Q[id].blank()); return { id, score: g.score, max: Q[id].pts, parts: g.parts }; }); }
function answered(id, a) { if (!a) return false; const b = Q[id].blank(); return JSON.stringify({ ...a, sel: null, act: null }) !== JSON.stringify({ ...b, sel: null, act: null }); }
window.SOKSIDA.api = { Q, ORDER, PRACTICE, makeTest, gradeAll, seedFor };
if (C.teacher) return; // lärarsidan använder bara api:t

/* ================= Skelett ================= */
$("ova").innerHTML = `<h2>Öva</h2>
  <p class="lead">Här är samma sorters uppgifter som i kunskapsbedömningen, men med nya träd varje gång. Tryck <b>Rätta</b> för att se hur det gick och <b>Visa lösning</b> om du kör fast. Det som räknas är om du får full poäng utan att först titta på lösningen.</p>
  <p class="status" id="ovaNote"></p><div id="practice"></div>`;
$("bedomning").innerHTML = `<div id="test"></div>`;
document.body.insertAdjacentHTML("beforeend", `<div class="bar" id="bar" hidden><div class="wrap"><span id="barTxt"></span><span class="meter" aria-hidden="true"><i id="barMeter"></i></span><button class="btn primary" id="submitBtn" type="button">Lämna in</button></div></div>
<dialog class="confirm" id="confirm"><h3>Lämna in?</h3><p id="confirmTxt"></p><p>När du har lämnat in kan du inte ändra dina svar.</p>
  <div class="tools" style="justify-content:flex-end"><button class="btn" type="button" id="cNo">Fortsätt svara</button><button class="btn primary" type="button" id="cYes">Lämna in</button></div></dialog>`);

/* ================= Flikar ================= */
function showTab() {
  const t = (location.hash || "#teori").slice(1), tab = ["teori", "ova", "bedomning"].includes(t) ? t : "teori";
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== tab));
  document.querySelectorAll(".tabs a").forEach((a) => (a.getAttribute("data-tab") === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (tab === "ova") renderPractice();
  if (tab === "bedomning") renderTest();
  $("bar").hidden = !(tab === "bedomning" && T.state === "running");
  if (location.hash && ["#teori", "#ova", "#bedomning"].includes(location.hash)) window.scrollTo({ top: 0 });
}
addEventListener("hashchange", showTab);

/* ================= Teori: exempelkörning ================= */
const DRAW = { w: A !== "dfs", h: A === "greedy" || A === "astar" };
if (C.demo && $("player")) {
  const G = S.treeG(C.demo.T), RUN = S.search(G, A), F = S.FRONT[A], V = S.VAL[A];
  const valTxt = (x) => (V ? ` (${V} = ${S.valOf(G, A, x)})` : "");
  let step = 0;
  const path = (n) => { const p = []; for (let c = n; c; c = G.par[c]) p.unshift(c); return p; };
  const drawPlayer = () => {
    const opened = RUN.order.slice(0, step), front = step ? S.fids(RUN.steps[step - 1].front) : [G.root], cur = step ? RUN.order[step - 1] : null;
    const cls = {}, badge = {};
    G.nodes.forEach(({ id }) => { cls[id] = opened.includes(id) ? "done" : front.includes(id) ? "inq" : "undisc"; if (V && (opened.includes(id) || front.includes(id))) badge[id] = S.valOf(G, A, id); });
    if (!V) opened.forEach((x, i) => (badge[x] = i + 1));
    if (cur) cls[cur] += " cur";
    const done = cur && cur === RUN.found, P = done ? path(cur) : [];
    $("pGraph").innerHTML = S.graphSVG(G, { ...DRAW, cls, badge, pathEdges: new Set(P.slice(1).map((x, i) => P[i] + "-" + x)) });
    $("pQueue").innerHTML = front.length ? front.map((x) => `<span>${x}${V ? `<small>${S.valOf(G, A, x)}</small>` : ""}</span>`).join("") : `<span class="empty">tom</span>`;
    let msg;
    if (!step) msg = `Start: roten <b>${G.root}</b> läggs i ${F}.`;
    else {
      const s = RUN.steps[step - 1];
      msg = `Steg ${step}: <b>${s.taken}</b>${valTxt(s.taken)} tas ut. `;
      msg += done ? `Det är målet! Vägen är <b>${P.join(" → ")}</b>${DRAW.w ? `, och den kostar ${G.gc[cur]}` : ""}.`
        : s.added.length ? `Det är inte målet. ${s.added.length > 1 ? "Barnen" : "Barnet"} ${s.added.map((x) => `<b>${x}</b>${valTxt(x)}`).join(" och ")} läggs ${A === "dfs" ? "på stacken" + (s.added.length > 1 ? ", med det vänstra överst" : "") : "in i fronten"}.`
        : `Det är inte målet, och ${s.taken} har inga barn. Inget läggs in.`;
    }
    $("pLog").innerHTML = msg;
    $("pNo").textContent = `Steg ${step} av ${RUN.steps.length}`;
    $("pBack").disabled = !step; $("pNext").disabled = $("pAll").disabled = step === RUN.steps.length;
  };
  $("pNext").onclick = () => { step++; drawPlayer(); };
  $("pBack").onclick = () => { step--; drawPlayer(); };
  $("pAll").onclick = () => { step = RUN.steps.length; drawPlayer(); };
  $("pReset").onclick = () => { step = 0; drawPlayer(); };
  drawPlayer();
  document.querySelectorAll("[data-fig]").forEach((el) => { const o = JSON.parse(el.dataset.fig || "{}");
    if (o.orderBadge) { o.badge = {}; S.search(G, A, { goals: [] }).order.forEach((x, i) => (o.badge[x] = i + 1)); }
    if (o.lvBadge) o.badge = G.lv;
    if (o.valBadge) o.badge = Object.fromEntries(G.nodes.map(({ id }) => [id, S.valOf(G, o.valBadge, id)]));
    if (o.noGoals) o.goals = false;
    el.innerHTML = S.graphSVG(G, { ...DRAW, ...o }) + (o.noLegend ? "" : S.legendGoal(G)); });
}
document.querySelectorAll("[data-check]").forEach((el) => {
  const [q, opts, right, why] = C.checks[+el.dataset.check]; let val = null;
  const draw = () => { el.innerHTML = `<p>Kolla att du förstått: ${q}</p>${S.mcHTML("c", opts.map(S.esc), val)}${val == null ? "" : `<p class="fb ${val === right ? "ok" : "bad"}">${val === right ? "Rätt! " : "Inte riktigt. "}${why}</p>`}`; };
  el.onclick = (e) => { const b = e.target.closest("[data-a=c]"); if (!b) return; val = +b.dataset.v; draw(); el.querySelector(`[data-v="${val}"]`).focus(); };
  draw();
});

/* ================= Öva ================= */
const ident = () => (window.Framsteg && Framsteg.identity()) || null;
const OKEY = OVA + "-framsteg";
const oLoad = () => { try { return JSON.parse(localStorage.getItem(OKEY)) || {}; } catch (e) { return {}; } };
const oSave = (v) => { try { localStorage.setItem(OKEY, JSON.stringify(v)); } catch (e) { /* ingen lagring */ } };
const OMANIFEST = () => ({ id: OVA, title: `${C.title} – övningar`, url: location.origin + location.pathname + "#ova",
  items: PRACTICE.map((id, i) => ({ id, title: `${i + 1}. ${Q[id].title}`, kind: "exercise" })) });
// Panelens färger: c = klar direkt (grön), s = klar efter flera försök (gul), v = fel eller tittat på lösningen (röd).
const oStatus = (r) => (r.full ? (r.clean ? "c" : "s") : "v");
function reportPractice() {
  if (!window.Framsteg || !ident()) return;
  const P = oLoad(), items = {};
  Object.entries(P).forEach(([id, r]) => { if (Q[id]) items[id] = { s: oStatus(r), score: r.best || 0, max: Q[id].pts }; });
  if (Object.keys(items).length) Framsteg.report(OVA, items, OMANIFEST());
}
function oRecord(id, f) { const P = oLoad(); P[id] = P[id] || { best: 0, tries: 0 }; f(P[id]); oSave(P); reportPractice(); updPracticeNote(); }
function updPracticeNote() {
  const el = $("ovaNote"); if (!el) return;
  const P = oLoad(), n = PRACTICE.filter((id) => P[id] && P[id].full).length;
  el.innerHTML = `<b>${n} av ${PRACTICE.length}</b> övningar klara (full poäng utan att titta på lösningen). ` +
    (ident() ? "Din lärare ser hur det går för dig." : `Koppla dig till klassen, så ser din lärare vilka övningar du har gjort. <button class="btn sm" type="button" id="ovaConnect">Koppla till klassen</button>`);
  const c = $("ovaConnect"); if (c) c.onclick = () => Framsteg.openDialog(() => { reportPractice(); updPracticeNote(); });
}
let practiceDone = false;
function renderPractice() {
  updPracticeNote();
  if (practiceDone) return; practiceDone = true;
  const box = $("practice");
  PRACTICE.forEach((id, i) => {
    const card = document.createElement("article"); card.className = "task"; box.appendChild(card);
    let data, ans, locked = false;
    const fresh = () => { data = Q[id].gen(S.rng(Math.random() * 4294967296)); ans = Q[id].blank(); locked = false; draw(); };
    function draw(res) {
      const done = (oLoad()[id] || {}).full;
      card.innerHTML = `<header><span class="no">Övning ${i + 1}</span><h3>${Q[id].title}</h3>${done ? `<span class="pts">✓ Klar</span>` : ""}</header><div class="body"></div>
        ${res ? `<div class="result ${res.score === Q[id].pts ? "ok" : "bad"}"><b>${res.score} av ${Q[id].pts} poäng.</b>${locked ? " (Du har tittat på lösningen, så det räknas inte.)" : ""}<ul>${res.parts.map(([ok, t]) => `<li>${ok ? "✓" : "✗"} ${S.esc(t)}</li>`).join("")}</ul></div>` : ""}
        <div class="tools"><button class="btn primary" type="button" data-t="check">Rätta</button><button class="btn" type="button" data-t="show">Visa lösning</button><button class="btn" type="button" data-t="new">Ny uppgift</button></div>`;
      Q[id].view(card.querySelector(".body"), data, ans, { locked, onChange() {} });
      card.querySelector(".tools").onclick = (e) => { const t = e.target.closest("[data-t]"); if (!t) return;
        if (t.dataset.t === "check") { const g = Q[id].grade(data, ans);
          if (!locked) oRecord(id, (r) => { r.tries++; r.best = Math.max(r.best, g.score); if (g.score === Q[id].pts && !r.full) { r.full = true; r.clean = r.tries === 1 && !r.shown; } });
          draw(g); }
        if (t.dataset.t === "show") { ans = Q[id].solution(data); locked = true; oRecord(id, (r) => (r.shown = true)); draw(); }
        if (t.dataset.t === "new") fresh(); };
    }
    fresh();
  });
}

/* ================= Kunskapsbedömning ================= */
const T = { state: "gate" };
const store = {
  key: (id) => seedFor(id.classCode, id.nick),
  load(id) { try { return JSON.parse(localStorage.getItem(this.key(id))) || null; } catch (e) { return null; } },
  save(id, v) { try { localStorage.setItem(this.key(id), JSON.stringify(v)); } catch (e) { /* ingen lagring */ } },
};
const MANIFEST = () => ({ id: MATERIAL, title: `${C.title} – kunskapsbedömning`, url: location.origin + location.pathname,
  groups: [{ id: "E", title: "E-nivå" }, { id: "C", title: "C-nivå" }, { id: "A", title: "A-nivå" }, { id: "inl", title: "Inlämning" }],
  items: ORDER.map((id, i) => ({ id, title: `${i + 1}. ${Q[id].title}`, group: Q[id].level, kind: "quiz" })).concat([{ id: "inlamnad", title: "Inlämnad", group: "inl", kind: "chapter" }]) });
function report(results) {
  if (!window.Framsteg) return;
  const items = { inlamnad: { s: "c" } };
  results.forEach((r) => (items[r.id] = { s: r.score === r.max ? "c" : "v", score: r.score, max: r.max }));
  Framsteg.report(MATERIAL, items, MANIFEST());
}
const RULES = `${S.RULE[A]} Målet testas när en nod tas ut ur ${S.FRONT[A]}.`;
function renderTest() {
  const box = $("test"), id = ident();
  if (!id) {
    T.state = "gate";
    box.innerHTML = `<div class="gate"><h2>Kunskapsbedömning: ${C.title}</h2>
      <p>Bedömningen lämnas in digitalt till din lärare. Koppla dig först till din klass med klasskoden från läraren och ditt smeknamn.</p>
      <p><button class="btn primary" type="button" id="connect">Koppla till klassen</button></p>
      <p class="status">Använd samma smeknamn som i resten av kursen. Din lärare vet vem som är vem.</p></div>`;
    $("connect").onclick = () => Framsteg.openDialog(renderTest);
    return;
  }
  T.id = id; T.test = makeTest(id.classCode, id.nick);
  T.saved = store.load(id) || { answers: {}, started: false, submitted: false };
  if (T.saved.submitted) return renderResult();
  if (!T.saved.started) {
    T.state = "gate";
    box.innerHTML = `<div class="gate"><h2>Kunskapsbedömning: ${C.title}</h2>
      <p>Du är kopplad som <b>${S.esc(id.nick)}</b>${id.className ? " i <b>" + S.esc(id.className) + "</b>" : ""}.</p>
      <ul><li>Bedömningen har <b>${N} uppgifter</b> och tar ungefär 40 minuter.</li>
        <li>Träden är gjorda just för dig, så dina grannar har andra träd.</li>
        <li>${RULES}</li>
        <li>Dina svar sparas i webbläsaren medan du arbetar. Använd samma dator hela tiden.</li>
        <li>Du får inget facit under tiden. När du är klar trycker du på <b>Lämna in</b> – sedan går svaren inte att ändra.</li></ul>
      <p><button class="btn primary" type="button" id="start">Starta kunskapsbedömningen</button></p></div>`;
    $("start").onclick = () => { T.saved.started = true; T.saved.startedAt = Date.now(); store.save(T.id, T.saved); renderTest(); };
    return;
  }
  T.state = "running";
  box.innerHTML = `<h2>Kunskapsbedömning: ${C.title}</h2><p class="lead">Svara på alla ${N} uppgifter. ${RULES}</p><div id="tasks"></div>`;
  const tasks = $("tasks");
  T.test.forEach(({ id: qid, data }, i) => {
    const q = Q[qid], card = document.createElement("article"); card.className = "task"; card.id = "u" + (i + 1);
    card.innerHTML = `<header><span class="no">Uppgift ${i + 1}</span><h3>${q.title}</h3><span class="pts">${q.pts} poäng</span></header><div class="body"></div>`;
    tasks.appendChild(card);
    const ans = T.saved.answers[qid] || (T.saved.answers[qid] = q.blank());
    q.view(card.querySelector(".body"), data, ans, { locked: false, onChange: () => { store.save(T.id, T.saved); updateBar(); } });
  });
  updateBar();
  $("bar").hidden = false;
}
function updateBar() {
  const n = T.test.filter(({ id }) => answered(id, T.saved.answers[id])).length;
  $("barTxt").textContent = `${n} av ${N} uppgifter påbörjade`;
  $("barMeter").style.width = (n / N) * 100 + "%";
  T.started = n;
}
$("submitBtn").onclick = () => {
  const left = N - (T.started || 0);
  $("confirmTxt").textContent = left ? `Du har inte börjat på ${left} ${left === 1 ? "uppgift" : "uppgifter"}. De ger 0 poäng.` : "Du har svarat på alla uppgifter.";
  $("confirm").showModal();
};
$("cNo").onclick = () => $("confirm").close();
$("cYes").onclick = () => {
  $("confirm").close();
  const results = gradeAll(T.test, T.saved.answers);
  T.saved.submitted = true; T.saved.submittedAt = Date.now(); T.saved.results = results.map(({ id, score, max }) => ({ id, score, max }));
  store.save(T.id, T.saved);
  renderResult();
  window.scrollTo({ top: 0 });
};
function renderResult() {
  T.state = "done"; $("bar").hidden = true;
  const r = T.saved.results, sum = r.reduce((s, x) => s + x.score, 0), max = r.reduce((s, x) => s + x.max, 0), d = new Date(T.saved.submittedAt);
  $("test").innerHTML = `<div class="gate"><h2>Inlämnad</h2>
    <p><b>${S.esc(T.id.nick)}</b>${T.id.className ? " · " + S.esc(T.id.className) : ""} · ${d.toLocaleDateString("sv-SE")} kl. ${d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" })}</p>
    <p class="score">${sum} <span style="font-size:.45em;color:var(--muted)">av ${max} poäng</span></p>
    <p class="status" id="sendStatus">Skickar till läraren …</p>
    <table class="restable"><thead><tr><th>Uppgift</th><th>Poäng</th></tr></thead><tbody>
    ${r.map((x, i) => `<tr><td>${i + 1}. ${Q[x.id].title}</td><td>${x.score} / ${x.max}</td></tr>`).join("")}</tbody></table>
    <div class="tools"><button class="btn" type="button" onclick="print()">Spara kvitto som PDF</button></div></div>`;
  report(r);
}
if (window.Framsteg) {
  Framsteg.widget($("fsSlot"));
  Framsteg.onConnect(() => { reportPractice(); updPracticeNote(); if (location.hash === "#bedomning") renderTest(); });
  Framsteg.onStatus((s) => { const el = $("sendStatus"); if (!el) return; el.textContent = s === "ok" ? "✓ Läraren har fått ditt resultat." : s === "pending" ? "Skickar till läraren …" : s === "no-class" ? "Klasskoden gäller inte längre. Prata med din lärare." : "Kunde inte skicka just nu. Låt sidan vara öppen eller öppna den igen senare, så skickas resultatet automatiskt."; });
}
showTab();
})();
