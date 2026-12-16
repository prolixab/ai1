/*
 * Sökkampen – frågor om bredden först, djupet först och Dijkstra.
 * Första alternativet är alltid det rätta; ordningen blandas när spelet skapas.
 * fig: ett träd som visas på tavlan (se KAMPEN.tree).
 */
(function () {
  const T1 = { root: "A", ch: { A: ["B", "C"], B: ["D", "E"], C: ["F", "G"] } };
  const T2 = { root: "A", ch: { A: ["B", "C"], B: ["D", "E"], D: ["H"] }, goals: ["C"] };
  const W = { root: "A", ch: { A: ["B", "C"], B: ["D", "E"], C: ["F", "G"], E: ["H"] }, w: { B: 2, C: 5, D: 6, E: 2, F: 4, G: 1, H: 3 } };

  window.FRAGOR = [
    /* ---------- Bredden först ---------- */
    { topic: "bfs", time: 20, text: "Vilken datastruktur använder bredden först för fronten?",
      options: ["Kö – först in, först ut", "Stack – sist in, först ut", "Prioritetskö", "En lista sorterad i bokstavsordning"] },
    { topic: "bfs", time: 30, fig: T1, text: "I vilken ordning tar bredden först ut noderna? Barnen tas från vänster till höger.",
      options: ["A B C D E F G", "A B D E C F G", "A C B G F E D", "A B D C E F G"] },
    { topic: "bfs", time: 25, fig: { ...T1, goals: ["F"] }, text: "Bredden först söker efter F. Hur många noder tas ut, F inräknad?",
      options: ["6", "3", "4", "7"] },
    { topic: "bfs", time: 25, text: "Kön är  UT ← B C ← IN. BFS tar ut B, som har barnen D och E. Hur ser kön ut nu?",
      options: ["C D E", "D E C", "C E D", "D E"] },
    { topic: "bfs", time: 20, text: "Vad är bredden först säker på att hitta?",
      options: ["Det mål som ligger närmast roten i antal steg", "Den billigaste vägen när kanterna kostar olika", "Målet med minst minnesanvändning", "Målet snabbare än alla andra algoritmer"] },
    { topic: "bfs", time: 20, text: "I ett träd har varje nod 3 barn. Hur många noder finns på nivå 2? (Roten är nivå 0.)",
      options: ["9", "6", "3", "27"] },
    { topic: "bfs", time: 20, text: "När kontrollerar sökalgoritmerna i kursen om en nod är målet?",
      options: ["När noden tas ut ur fronten", "När noden läggs in i fronten", "När föräldern läggs in", "Först när hela trädet är genomsökt"] },

    /* ---------- Djupet först ---------- */
    { topic: "dfs", time: 20, text: "Vilken datastruktur använder djupet först för fronten?",
      options: ["Stack – sist in, först ut", "Kö – först in, först ut", "Prioritetskö", "Två köer"] },
    { topic: "dfs", time: 30, fig: T1, text: "I vilken ordning tar djupet först ut noderna? Den går till vänster först.",
      options: ["A B D E C F G", "A B C D E F G", "A C G F B E D", "A B D C E F G"] },
    { topic: "dfs", time: 25, text: "Stacken är B C, där B ligger överst. DFS tar ut B, som har barnen D och E. Vilken nod ligger överst nu?",
      options: ["D", "E", "C", "B"] },
    { topic: "dfs", time: 25, fig: T2, text: "Djupet först söker efter C. Hur många noder tas ut, C inräknad?",
      options: ["6", "3", "4", "5"] },
    { topic: "dfs", time: 20, text: "Vad kan hända om djupet först söker i ett oändligt djupt träd?",
      options: ["Den kan gå ner i en gren för alltid", "Den hittar alltid målet till slut", "Den byter till bredden först", "Ingenting – den stannar på nivå 10"] },
    { topic: "dfs", time: 25, text: "Varför behöver djupet först ofta mindre minne än bredden först?",
      options: ["Den sparar bara en gren i taget plus syskonen längs vägen", "Den hoppar över hälften av noderna", "Den tar aldrig bort något ur fronten", "Den använder en kö i stället för en stack"] },
    { topic: "dfs", time: 15, text: "Hittar djupet först alltid den kortaste vägen till målet?",
      options: ["Nej", "Ja, alltid", "Bara i binära träd", "Bara om målet är ett löv"] },

    /* ---------- Dijkstra ---------- */
    { topic: "dijkstra", time: 20, text: "Vilken nod tar Dijkstra ut ur fronten?",
      options: ["Den med lägst g – billigast att nå från starten", "Den som lades in först", "Den som lades in sist", "Den som ser ut att ligga närmast målet"] },
    { topic: "dijkstra", time: 15, text: "Fronten är  C 5 · D 8 · E 4  (nod och g). Vilken nod tar Dijkstra ut härnäst?",
      options: ["E", "C", "D", "Den som står först i alfabetet"] },
    { topic: "dijkstra", time: 25, fig: { ...W, goals: ["H"] }, text: "Talen på kanterna är kostnader. Vad är g för H – kostnaden från A?",
      options: ["7", "3", "5", "9"] },
    { topic: "dijkstra", time: 30, fig: { ...W, goals: ["F", "H"] }, text: "Det finns två mål, F och H. Vilket mål hittar Dijkstra?",
      options: ["H, som kostar 7", "F, som kostar 9", "F, som ligger närmast i antal steg", "Båda samtidigt"] },
    { topic: "dijkstra", time: 25, text: "Varför testar Dijkstra målet när noden tas ut, inte när den läggs in?",
      options: ["Då finns ingen billigare väg kvar i fronten", "Det går snabbare", "Fronten blir kortare", "Det spelar ingen roll"] },
    { topic: "dijkstra", time: 20, text: "Om alla kanter kostar 1 – vilken algoritm beter sig Dijkstra då som?",
      options: ["Bredden först", "Djupet först", "Girig sökning", "Ingen av dem"] },
    { topic: "dijkstra", time: 20, text: "Är Dijkstra en girig algoritm?",
      options: ["Ja – den tar alltid lägst g just nu och ångrar sig aldrig", "Nej – den tittar flera steg framåt", "Nej – bara girig sökning är girig", "Ja – den tar alltid lägst h"] },
    { topic: "dijkstra", time: 15, text: "Vad gör en prioritetskö?",
      options: ["Tar alltid ut den med lägst värde först", "Först in, först ut", "Sist in, först ut", "Tar ut i slumpvis ordning"] },
  ];
  window.FRAGOR_AMNEN = { bfs: "Bredden först", dfs: "Djupet först", dijkstra: "Dijkstra" };
})();
