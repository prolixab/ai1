/*
 * Sökkampen – gemensam kod för tavlan (ledare.html) och elevens sida (index.html).
 * API mot lärarpanelen, tidssynk, figurer (svarssymboler, gubbar, träd) och ljud.
 */
(function () {
  "use strict";

  /* ---------- API ---------- */
  const API = (window.Framsteg ? Framsteg.api : "https://exitticket.teed.se/api/progress").replace(/\/progress$/, "/live");
  let offset = 0; // serverns klocka minus vår
  function sync(now, sent) {
    if (!now) return;
    const mid = (sent + Date.now()) / 2;
    const o = now - mid;
    offset = offset === 0 ? o : offset * 0.7 + o * 0.3;
  }
  const serverNow = () => Date.now() + offset;
  async function post(body) {
    const sent = Date.now();
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body), cache: "no-store" });
    const j = await r.json().catch(() => ({ error: "offline" }));
    sync(j.now, sent);
    if (!r.ok && !j.error) j.error = "offline";
    return j;
  }
  async function get(params) {
    const sent = Date.now();
    const r = await fetch(API + "?" + new URLSearchParams(params), { cache: "no-store" });
    const j = await r.json().catch(() => ({ error: "offline" }));
    sync(j.now, sent);
    if (!r.ok && !j.error) j.error = "offline";
    return j;
  }
  const normNick = (n) => String(n || "").trim().replace(/\s+/g, " ").toLowerCase();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- Svarssymboler ---------- */
  const COLORS = ["#e8503f", "#2f7ff0", "#f0a417", "#1f9d63"];
  const ICON_PATHS = [
    // stjärna
    '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z"/>',
    // måne
    '<path d="M15.5 3a9 9 0 1 0 5.5 13.6A7.5 7.5 0 0 1 15.5 3z"/>',
    // hjärta
    '<path d="M12 21s-8.5-5.3-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3.2C20.5 15.7 12 21 12 21z"/>',
    // blixt
    '<path d="M13.5 2L4.5 13.5h6L9.5 22l10-12.5h-6.2z"/>',
  ];
  const icon = (i, cls = "") => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${ICON_PATHS[i]}</svg>`;
  const LETTER = ["A", "B", "C", "D"];

  /* ---------- Gubbar: en rolig figur per smeknamn ---------- */
  function hash(s) {
    let h = 2166136261;
    for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  }
  const BODY = ["#ff7a59", "#ffb703", "#8ecae6", "#90e0a0", "#c77dff", "#ff8fab", "#4cc9f0", "#f4d35e", "#a3b18a", "#ff9e00", "#80ffdb", "#f28482"];
  function avatar(nick, opts = {}) {
    const h = hash(normNick(nick));
    const pick = (n, shift) => (h >>> shift) % n;
    const col = BODY[pick(BODY.length, 0)];
    const shape = pick(4, 4);
    const eyes = pick(4, 7);
    const mouth = pick(4, 10);
    const hat = opts.crown ? 99 : pick(7, 13);
    const dark = "#1c1633";
    let body;
    if (shape === 0) body = `<circle cx="50" cy="58" r="34" fill="${col}"/>`;
    else if (shape === 1) body = `<rect x="18" y="26" width="64" height="64" rx="22" fill="${col}"/>`;
    else if (shape === 2) body = `<path d="M16 90V56a34 34 0 0 1 68 0v34l-11-8-11 8-11-8-12 8-12-8z" fill="${col}"/>`;
    else body = `<path d="M50 22c22 0 36 18 34 40-2 20-16 30-34 30S16 82 16 62c-2-22 12-40 34-40z" fill="${col}"/><path d="M30 26l-6-12 14 8M70 26l6-12-14 8" fill="${col}"/>`;
    let e;
    if (eyes === 0) e = `<circle cx="38" cy="54" r="7" fill="#fff"/><circle cx="62" cy="54" r="7" fill="#fff"/><circle cx="40" cy="55" r="3.5" fill="${dark}"/><circle cx="64" cy="55" r="3.5" fill="${dark}"/>`;
    else if (eyes === 1) e = `<path d="M31 54q7-6 14 0M55 54q7-6 14 0" stroke="${dark}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    else if (eyes === 2) e = `<circle cx="37" cy="53" r="9" fill="#fff"/><circle cx="64" cy="55" r="6" fill="#fff"/><circle cx="34" cy="51" r="4" fill="${dark}"/><circle cx="66" cy="57" r="3" fill="${dark}"/>`;
    else e = `<circle cx="50" cy="52" r="11" fill="#fff"/><circle cx="52" cy="53" r="5" fill="${dark}"/>`;
    let m;
    if (mouth === 0) m = `<path d="M40 70q10 9 20 0" stroke="${dark}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    else if (mouth === 1) m = `<ellipse cx="50" cy="72" rx="7" ry="6" fill="${dark}"/><ellipse cx="50" cy="75" rx="4" ry="2.5" fill="#ff6b81"/>`;
    else if (mouth === 2) m = `<path d="M40 69h20" stroke="${dark}" stroke-width="3.5" stroke-linecap="round"/><path d="M53 69v6a3 3 0 0 0 6 0v-6" fill="#ff6b81"/>`;
    else m = `<path d="M38 68q12 14 24 0z" fill="${dark}"/><path d="M43 69h4v4h-4zM53 69h4v4h-4z" fill="#fff"/>`;
    let top = "";
    if (hat === 99) top = `<path d="M30 30l6-18 9 12 5-16 5 16 9-12 6 18z" fill="#ffd23f" stroke="#c98a00" stroke-width="2"/><circle cx="50" cy="14" r="3" fill="#e8503f"/>`;
    else if (hat === 0) top = `<path d="M36 28l14-26 14 26z" fill="#e8503f"/><circle cx="50" cy="3" r="4" fill="#ffd23f"/><path d="M40 20l10 2 8-4" stroke="#fff" stroke-width="2.5" fill="none"/>`;
    else if (hat === 1) top = `<path d="M50 24V8" stroke="${dark}" stroke-width="3"/><circle cx="50" cy="7" r="5" fill="#ff4d6d"/>`;
    else if (hat === 2) top = `<path d="M36 22l-10-8 2 14zM64 22l10-8-2 14z" fill="#ff8fab"/><circle cx="50" cy="22" r="5" fill="#ff8fab"/>`;
    else if (hat === 3) top = `<rect x="26" y="45" width="22" height="16" rx="6" fill="none" stroke="${dark}" stroke-width="3"/><rect x="53" y="45" width="22" height="16" rx="6" fill="none" stroke="${dark}" stroke-width="3"/><path d="M48 51h5" stroke="${dark}" stroke-width="3"/>`;
    else if (hat === 4) top = `<path d="M30 30q-4-16 6-20q-2 10 6 14zM70 30q4-16-6-20q2 10-6 14z" fill="#fff4e6"/>`;
    else if (hat === 5) top = `<path d="M28 30h44l-4-10H32z" fill="${dark}"/><rect x="36" y="6" width="28" height="16" rx="3" fill="${dark}"/><rect x="36" y="16" width="28" height="4" fill="#e8503f"/>`;
    const cheeks = `<circle cx="30" cy="66" r="5" fill="#ff6b81" opacity=".35"/><circle cx="70" cy="66" r="5" fill="#ff6b81" opacity=".35"/>`;
    return `<svg class="ava ${opts.cls || ""}" viewBox="0 0 100 100" aria-hidden="true">${body}${cheeks}${e}${m}${top}</svg>`;
  }

  /* ---------- Sökis: maskoten med förstoringsglas ---------- */
  const SOKIS = `<svg class="sokis" viewBox="0 0 120 120" aria-hidden="true">
    <rect x="30" y="34" width="56" height="50" rx="16" fill="#e9e4ff"/><rect x="38" y="44" width="40" height="22" rx="10" fill="#1c1633"/>
    <circle cx="50" cy="55" r="5" fill="#7cf0c5"/><circle cx="66" cy="55" r="5" fill="#7cf0c5"/>
    <path d="M58 34V22" stroke="#e9e4ff" stroke-width="4"/><circle cx="58" cy="19" r="5" fill="#ffd23f"/>
    <rect x="40" y="84" width="10" height="16" rx="4" fill="#e9e4ff"/><rect x="66" y="84" width="10" height="16" rx="4" fill="#e9e4ff"/>
    <path d="M86 62l12-10" stroke="#e9e4ff" stroke-width="7" stroke-linecap="round"/>
    <circle cx="102" cy="44" r="12" fill="rgba(124,240,197,.25)" stroke="#ffd23f" stroke-width="5"/>
    <path d="M30 62l-12 8" stroke="#e9e4ff" stroke-width="7" stroke-linecap="round"/></svg>`;

  /* ---------- Träd ---------- */
  // T = { root, ch: {A:["B","C"]}, w: {B:2}, goals: ["H"], mark: {A:"done"} }
  function tree(T, opts = {}) {
    const W = opts.w || 520, H0 = 60, LV = opts.lv || 78;
    const pos = {}, kids = (n) => T.ch[n] || [];
    let leaf = 0;
    (function place(n, d) {
      const c = kids(n);
      if (!c.length) pos[n] = { x: leaf++, d };
      else { c.forEach((k) => place(k, d + 1)); pos[n] = { x: (pos[c[0]].x + pos[c[c.length - 1]].x) / 2, d }; }
    })(T.root, 0);
    const maxD = Math.max(...Object.values(pos).map((p) => p.d));
    const step = Math.min(90, (W - 80) / Math.max(1, leaf - 1));
    const x0 = (W - step * (leaf - 1)) / 2;
    const P = (n) => ({ x: x0 + pos[n].x * step, y: 40 + pos[n].d * LV });
    let s = "";
    for (const [p, cs] of Object.entries(T.ch)) for (const c of cs) {
      const a = P(p), b = P(c);
      s += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="te"/>`;
      if (T.w && T.w[c] != null) {
        const mx = a.x + (b.x - a.x) * 0.55, my = a.y + (b.y - a.y) * 0.55;
        s += `<rect x="${mx - 13}" y="${my - 12}" width="26" height="22" rx="7" class="twb"/><text x="${mx}" y="${my + 4}" class="tw">${T.w[c]}</text>`;
      }
    }
    for (const n of Object.keys(pos)) {
      const { x, y } = P(n);
      const g = (T.goals || []).includes(n);
      const m = (T.mark || {})[n] || "";
      if (g) s += `<circle cx="${x}" cy="${y}" r="27" class="tg"/>`;
      s += `<circle cx="${x}" cy="${y}" r="21" class="tn ${m}"/><text x="${x}" y="${y + 7}" class="tl">${n}</text>`;
    }
    return `<svg class="tree" viewBox="0 0 ${W} ${40 + maxD * LV + H0 - 20}" role="img" aria-label="Träd">${s}</svg>`;
  }

  /* ---------- Ljud (syntes, inga ljudfiler) ---------- */
  const Sound = (() => {
    let ac = null, master = null, muted = false, loop = null;
    const ensure = () => {
      if (!ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        ac = new C();
        master = ac.createGain();
        master.gain.value = 0.5;
        master.connect(ac.destination);
      }
      if (ac.state === "suspended") ac.resume();
      return ac;
    };
    function tone(f, t, d, type = "square", v = 0.12, slide) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + d + 0.05);
    }
    function noise(t, d, v = 0.08, hp = 6000) {
      const len = Math.max(1, Math.floor(ac.sampleRate * d));
      const b = ac.createBuffer(1, len, ac.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = b; f.type = "highpass"; f.frequency.value = hp;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f).connect(g).connect(master);
      s.start(t);
    }
    const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
    // Låtar: varje steg är en åttondel; null = paus.
    const SONGS = {
      lobby: {
        bpm: 118,
        bass: [45, null, 52, null, 45, 45, 52, null, 41, null, 48, null, 43, null, 50, null],
        lead: [69, 72, 76, 72, 74, null, 72, 69, 65, 69, 72, null, 67, 71, 74, 71],
        hat: true,
      },
      think: {
        bpm: 140,
        bass: [40, 40, 47, 40, 43, 43, 50, 43, 38, 38, 45, 38, 42, 42, 47, 45],
        lead: [null, 64, null, 67, null, 71, null, 67, null, 62, null, 66, null, 69, null, 71],
        hat: true,
      },
      board: {
        bpm: 104,
        bass: [48, null, 55, null, 53, null, 55, null, 50, null, 57, null, 55, null, 59, null],
        lead: [72, 76, 79, null, 77, 76, 74, null, 74, 77, 81, null, 79, 77, 76, 74],
        hat: false,
      },
    };
    function play(name) {
      stop();
      if (muted || !ensure()) return;
      const S = SONGS[name];
      const stepT = 60 / S.bpm / 2;
      let i = 0, next = ac.currentTime + 0.05;
      const id = setInterval(() => {
        while (next < ac.currentTime + 0.2) {
          const k = i % S.bass.length;
          if (S.bass[k] != null) tone(midi(S.bass[k]), next, stepT * 0.9, "triangle", 0.18);
          if (S.lead[k] != null) tone(midi(S.lead[k]), next, stepT * 0.8, "square", 0.05);
          if (S.hat && i % 2 === 1) noise(next, 0.04, 0.05);
          if (i % 4 === 0) tone(110, next, 0.12, "sine", 0.25, 45);
          i++;
          next += stepT;
        }
      }, 50);
      loop = { id };
    }
    function stop() {
      if (loop) clearInterval(loop.id);
      loop = null;
    }
    const fx = {
      tick: (t, urgent) => tone(urgent ? 1320 : 990, t, 0.05, "square", urgent ? 0.1 : 0.05),
      join: (t) => { tone(784, t, 0.08, "square", 0.08); tone(1175, t + 0.07, 0.12, "square", 0.08); },
      gong: (t) => { tone(98, t, 1.6, "sine", 0.4); tone(196, t, 1.2, "triangle", 0.15); noise(t, 0.3, 0.1, 2000); },
      reveal: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.3, "square", 0.08)),
      boing: (t) => tone(220, t, 0.35, "sine", 0.3, 660),
      drumroll: (t, d = 2) => { for (let x = 0; x < d; x += 0.045) noise(t + x, 0.04, 0.03 + 0.06 * (x / d), 1500); },
      fanfare: (t) => [[60, 0], [64, 0.15], [67, 0.3], [72, 0.45], [67, 0.75], [72, 0.9]].forEach(([n, o]) => {
        tone(midi(n), t + o, o === 0.9 ? 0.9 : 0.16, "square", 0.1);
        tone(midi(n - 12), t + o, o === 0.9 ? 0.9 : 0.16, "triangle", 0.15);
      }),
      ding: (t) => { tone(1047, t, 0.2, "sine", 0.2); tone(1568, t + 0.1, 0.35, "sine", 0.2); },
      buzz: (t) => tone(110, t, 0.4, "sawtooth", 0.12, 80),
    };
    function sfx(name, ...a) {
      if (muted || !ensure()) return;
      fx[name](ac.currentTime + 0.01, ...a);
    }
    return {
      unlock: ensure,
      play, stop, sfx,
      get muted() { return muted; },
      set muted(m) { muted = m; if (m) stop(); },
    };
  })();

  /* ---------- Konfetti ---------- */
  function confetti(host, n = 120) {
    const box = document.createElement("div");
    box.className = "confetti";
    const cols = ["#e8503f", "#2f7ff0", "#f0a417", "#1f9d63", "#c77dff", "#fff"];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "%";
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = Math.random() * 1.2 + "s";
      p.style.animationDuration = 2.4 + Math.random() * 2 + "s";
      p.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      p.style.setProperty("--x", (Math.random() * 160 - 80) + "px");
      box.appendChild(p);
    }
    host.appendChild(box);
    setTimeout(() => box.remove(), 6000);
  }

  window.KAMPEN = { API, post, get, serverNow, normNick, esc, COLORS, icon, LETTER, avatar, SOKIS, tree, Sound, confetti };
})();
