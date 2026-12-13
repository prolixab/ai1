/*
 * Lärarsida för en kunskapsbedömning om sökalgoritmer: upplägg, inlämning, poäng och facit per elev.
 * Sidan sätter window.SOKSIDA = { algo, material, title, teacher: true, about } före sok.js, uppgifter.js och sida.js.
 */
(function () {
"use strict";
const S = window.SOK, C = window.SOKSIDA, { Q, ORDER, makeTest } = C.api, $ = (id) => document.getElementById(id);
const lv = { E: 0, C: 0, A: 0 }; ORDER.forEach((id) => (lv[Q[id].level] += Q[id].pts));
const normCode = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
$("main").innerHTML = `
  <section class="sec"><h2>Upplägg</h2>${C.about}
    <p>Sidan har tre delar. <b>Teori</b> går igenom algoritmen med en exempelkörning att stega igenom och en kontrollfråga per avsnitt. <b>Öva</b> har tio uppgiftstyper med nya träd varje gång, rättning och lösning. <b>Kunskapsbedömningen</b> har ${ORDER.length} uppgifter som rättas automatiskt när eleven lämnar in. Räkna med en lektion för teori och övning och 40 minuter för bedömningen.</p></section>
  <section class="sec"><h2>Inlämning</h2><ol>
    <li>Skapa en klass i lärarpanelen (<a href="https://exitticket.teed.se/teacher/progress">exitticket.teed.se</a>) och ge eleverna klasskoden.</li>
    <li>Eleven kopplar sig med klasskod och smeknamn, startar bedömningen och lämnar in.</li>
    <li>Resultatet syns i panelen under materialet <i>${C.title} – kunskapsbedömning</i>, uppdelat på E-, C- och A-nivå, med poäng per uppgift. Punkten <i>Inlämnad</i> visar vem som är klar. Eleverna ser inte nivåerna.</li>
    <li>Övningarna syns som ett eget material, <i>${C.title} – övningar</i>, med en punkt per övningstyp. En övning räknas som klar när eleven får full poäng utan att först ha tittat på lösningen. Grön = klar på första försöket, gul = klar efter flera försök, röd = inte klar än. Övningarna räknas inte in i bedömningen.</li></ol>
    <p>Svaren låses i elevens webbläsare när hen lämnar in. Varje elev får egna träd, skapade utifrån klasskoden och smeknamnet, så det går inte att skriva av grannen. Allt körs i webbläsaren, så bedömningen bör göras under uppsikt. Kommer eleven inte åt servern sparas resultatet och skickas automatiskt nästa gång sidan öppnas.</p>
    <p>Ska en elev göra om bedömningen: ta bort eleven i panelen och låt hen använda ett nytt smeknamn – då blir det nya träd.</p></section>
  <section class="sec"><h2>Uppgifter och poäng</h2><div class="scroll"><table class="ptab"><thead><tr><th>Nr</th><th>Uppgift</th><th>Nivå</th><th>Poäng</th></tr></thead><tbody>
    ${ORDER.map((id, i) => `<tr><td class="c">${i + 1}</td><td>${Q[id].title}</td><td class="c">${Q[id].level}</td><td class="c">${Q[id].pts}</td></tr>`).join("")}
    <tr><th colspan="2">Summa</th><th class="c">E ${lv.E} · C ${lv.C} · A ${lv.A}</th><th class="c">${lv.E + lv.C + lv.A}</th></tr></tbody></table></div>
    <p>Förslag på gränser (justera efter klassen): <b>E</b> – minst 7 av E-poängen. <b>C</b> – E-kravet och minst 8 av C-poängen. <b>A</b> – C-kravet och minst 8 av A-poängen.</p></section>
  <section class="sec"><h2>Facit för en elev</h2>
    <p>Skriv klasskoden och elevens smeknamn exakt som eleven använde dem (stora och små bokstäver spelar ingen roll). Då visas elevens egna uppgifter med rätt svar.</p>
    <form class="form" id="f"><label>Klasskod<input class="code" id="fc" maxlength="12" autocomplete="off" required></label><label>Smeknamn<input id="fn" maxlength="24" autocomplete="off" required></label><button class="btn primary" type="submit">Visa facit</button></form>
    <div id="key" style="margin-top:18px"></div></section>`;
$("f").onsubmit = (e) => {
  e.preventDefault();
  const code = $("fc").value, nick = $("fn").value, box = $("key");
  if (!normCode(code) || !nick.trim()) return;
  box.innerHTML = `<p class="status">Facit för <b>${S.esc(nick.trim())}</b> i klass <b>${S.esc(normCode(code))}</b>.</p>`;
  makeTest(code, nick).forEach(({ id, data }, i) => {
    const q = Q[id], card = document.createElement("article"); card.className = "task";
    card.innerHTML = `<header><span class="no">Uppgift ${i + 1}</span><h3>${q.title}</h3><span class="lvl">${q.level}</span><span class="pts">${q.pts} poäng</span></header><div class="body"></div>`;
    box.appendChild(card);
    q.view(card.querySelector(".body"), data, q.solution(data), { locked: true });
  });
};
})();
