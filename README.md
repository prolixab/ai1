# AI 1 — Kursmaterial

Digitalt kursmaterial för **AI 1** på Teknikprogrammet vid Erik Dahlbergsgymnasiet, Jönköping.

## Filstruktur

```
/
├── index.html          ← Startsida: ett kort per moment
├── moment/
│   ├── historia/       ← 01 AI:s historia och vem som bestämmer
│   ├── agenter/        ← 02 Agenter och miljöer
│   ├── algoritmer/     ← 03 Algoritmer och sökning
│   ├── maskininlarning/      ← 04 Maskininlärning
│   ├── neurala-natverk/      ← 05 Neurala nätverk
│   ├── samhallet/            ← 06 AI och samhället
│   └── python-och-matematik/ ← 07 Python och matematik
│                       (varje mapp har en index.html med momentets material och provomfattning)
├── oversikt.html       ← Allt material på en sida, sorterat efter typ
├── assembler/
│   └── index.html      ← Assembler-simulator (maskinspråk)
├── data-i-datorn/
│   └── index.html      ← Så lagras data (bitar, byte, text, bilder, minne)
├── algoritmer/
│   └── index.html      ← Algoritmer (fem krav, byggstenar, pseudokod, Ordo)
├── grafer/
│   └── index.html      ← Grafer och träd (bygg grafer, BFS, DFS, Dijkstra, trädgenomgångar)
├── herrgarden/
│   └── index.html      ← Gråskogs herrgård (textäventyr om sökalgoritmer)
├── bfs-bedomning/
│   ├── index.html      ← Bredden först: teori, övningar och kunskapsbedömning (lämnas in via Framsteg)
│   └── larare.html     ← Lärarhandledning och facit per elev
├── dfs-bedomning/      ← Djupet först: teori, övningar och kunskapsbedömning (+ larare.html)
├── dijkstra-bedomning/ ← Dijkstra: teori, övningar och kunskapsbedömning (+ larare.html)
├── girig-bedomning/    ← Girig sökning: teori, övningar och kunskapsbedömning (+ larare.html)
├── astar-bedomning/    ← A*: teori, övningar och kunskapsbedömning (+ larare.html)
├── shared/sok/         ← Gemensam motor för de fyra sidorna ovan (träd, sökning, uppgifter, sidram)
├── triz/               ← TRIZ workbench (fristående, engelska): lär dig TRIZ, motsägelsematrisen, skapa och klassificera idéer
├── sokkampen/          ← Sökkampen: frågespel live (ledare.html på tavlan, index.html för eleverna, via lärarpanelens /api/live)
├── spokjakten/
│   └── index.html      ← Spökjakten (pappersspel om sökalgoritmer, att skriva ut)
├── bias/
│   ├── index.html      ← Bias i AI (skev data, proxyer, rättvisemått, återkopplingsloopar)
│   └── larare.html     ← Lärarhandledning till Bias i AI
├── provomfattning-agenter-och-miljoer/
│   └── index.html      ← Provomfattning: Agenter och miljöer (PEAS, miljöns egenskaper, agenttyper)
├── sokning/
│   └── index.html      ← Sökning (BFS, DFS, Dijkstra, girig sökning, A*)
├── sokalgoritmer/
│   └── index.html      ← Presentation: Sökalgoritmer (animerade bilder, piltangenter)
├── forstarkt-inlarning/
│   └── index.html      ← Förstärkt inlärning (Q-learning i ett 3D-rum)
├── beslutstrad/
│   └── index.html      ← Beslutsträd (lekplats, överanpassning, random forest, ID3)
├── beslutstrad-presentation/
│   └── index.html      ← Presentation: Beslutsträd (animerade bilder, piltangenter)
├── defcon/
│   ├── index.html      ← Spelet DEFCON 1 (pseudokod och flödesscheman, kalla kriget)
│   └── js/             ← tolk.js (kör pseudokod/flödesscheman), uppdrag.js, flode.js, spel.js
└── README.md
```

## Publicera på GitHub Pages

1. Skapa ett nytt GitHub-repository (t.ex. `ai1-material`)
2. Ladda upp alla filer — behåll mappstrukturen
3. Gå till **Settings → Pages**
4. Under *Source*: välj **Deploy from a branch** → `main` → `/ (root)`
5. Klicka **Save** — sidan är live på `https://<användarnamn>.github.io/ai1-material/`

Ge varje sida `<meta charset="utf-8">` och använd relativa länkar mellan sidorna
(t.ex. `../perceptron/`), så fungerar materialet även lokalt och på en annan domän.

## Lägg till nytt material

Skapa en ny mapp, t.ex. `talsystem/`, med en `index.html` inuti.
Lägg sedan till ett kort på rätt momentsida i `moment/<moment>/index.html` och under rätt typ i `oversikt.html`.
Startsidans kort visar antal material och ikoner för varje moment – uppdatera dem också.

## Python för AI – övning och lärarvy

`python-for-ai/` innehåller en övning (index.html) där eleven anger namn och
framstegen sparas i webbläsaren, samt en lärarvy (`larare.html`, inte länkad
från startsidan). Uppgifterna ligger i `python-for-ai/ovningar.js`.

GitHub Pages kan inte köra serverkod, så framstegen skickas till en
Vercel-funktion (`api/progress.js` i repot `prolixab/courses`). Adressen står i
`api` överst i `ovningar.js`. Är den tom fungerar övningen ändå, och läraren kan
samla in framstegen via elevernas *framstegskoder*.
