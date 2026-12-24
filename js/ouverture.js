/* Bienvenue en plusieurs langues, spectacle d'ouverture et pluie de gouttes.
   À FAIRE RELIRE par des locuteurs : baoulé et dioula (marqués « à vérifier »). */
(() => {
  const SALUTS = [
    ['Akwaba', 'baoulé', 'bci'], // à vérifier
    ['Bienvenue', 'français', 'fr'],
    ['I danse', 'dioula', 'dyu'], // à vérifier
    ['Welcome', 'anglais', 'en'], ['Dalal ak jàmm', 'wolof', 'wo'], ['¡Bienvenidos!', 'espagnol', 'es'], ['Karibu', 'swahili', 'sw'], ['欢迎', 'chinois', 'zh'],
    ['Barka da zuwa', 'haoussa', 'ha'], ['أهلًا وسهلًا', 'arabe', 'ar'], ['Ẹ káàbọ̀', 'yoruba', 'yo'], ['Willkommen', 'allemand', 'de'], ['Woezɔ', 'éwé', 'ee'], ['ようこそ', 'japonais', 'ja'],
    ['Nnọọ', 'igbo', 'ig'], ['Boas-vindas', 'portugais', 'pt'], ['Boyei bolamu', 'lingala', 'ln'], ['환영합니다', 'coréen', 'ko'], ['Akwaaba', 'twi', 'tw'], ['Benvenuti', 'italien', 'it'],
    ['Siyakwamukela', 'zoulou', 'zu'], ['स्वागत है', 'hindi', 'hi'], ['Tonga soa', 'malgache', 'mg'], ['Добро пожаловать', 'russe', 'ru'], ['እንኳን ደህና መጡ', 'amharique', 'am'], ['Hoş geldiniz', 'turc', 'tr'],
    ['Soo dhawoow', 'somali', 'so'], ['Welkom', 'néerlandais', 'nl'], ['Καλώς ήρθατε', 'grec', 'el'], ['Witamy', 'polonais', 'pl'], ['Chào mừng', 'vietnamien', 'vi'], ['Bine ați venit', 'roumain', 'ro'],
  ];
  const calme = self.Orbe.calme;
  const ecrire = (e, [t, n, l], nom = true) => { e.innerHTML = `<b lang="${l}" dir="auto">${t}</b>${nom ? `<small>${n}</small>` : ''}`; };
  let tourSalut = 0;
  setInterval(() => { if (document.hidden) return; const l = document.querySelectorAll('[data-saluts]'); if (!l.length) return; tourSalut = (tourSalut + 1) % SALUTS.length; l.forEach((e) => ecrire(e, SALUTS[tourSalut])); }, 1700);

  /* Toile plein écran, le temps d'un effet. dessin(x, t) reçoit le temps en secondes ; elle disparaît toute seule. */
  function effet(duree, dessin, parent = document.body) {
    if (calme) return Promise.resolve();
    const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1), x = c.getContext('2d'); c.className = 'effet'; c.width = innerWidth * d; c.height = innerHeight * d; parent.append(c);
    return new Promise((ok) => { const t0 = performance.now(); const f = (n) => { const t = Math.max(0, (n - t0) / 1000); if (t > duree || !c.isConnected) { c.remove(); return ok(); } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight); dessin(x, t); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  }
  const COULEURS = ['#F39A55', '#D8B46A', '#FFF6E0', '#7BD8A5', '#5AA9E6', '#EF7FA7'];
  function gouttes(px, py, n = 26) { // gouttes de verre et bouts de papier qui jaillissent d'une bonne réponse
    const l = [...Array(n)].map((_, i) => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.5, v = 260 + Math.random() * 420; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3 + Math.random() * 6, c: COULEURS[i % COULEURS.length], p: i % 3 === 0, w: Math.random() * 9 }; });
    return effet(1.25, (x, t) => { x.globalAlpha = Math.min(1, (1.25 - t) * 2.4);
      for (const g of l) { const X = px + g.vx * t, Y = py + g.vy * t + 520 * t * t; x.fillStyle = g.c;
        if (g.p) { x.save(); x.translate(X, Y); x.rotate(g.w + t * g.w); x.scale(1, Math.cos(t * 9 + g.w)); x.fillRect(-g.r, -g.r * .7, g.r * 2, g.r * 1.4); x.restore(); }
        else { x.beginPath(); x.arc(X, Y, g.r, 0, 7); x.fill(); x.fillStyle = '#ffffffd0'; x.beginPath(); x.arc(X - g.r * .3, Y - g.r * .35, g.r * .28, 0, 7); x.fill(); } } });
  }

  /* ---------- Spectacle ---------- */
  function jouer() {
    const o = document.getElementById('ouverture');
    if (!o?.classList.contains('joue')) { o?.remove(); return; }
    const mot = o.querySelector('.mot'); let fini = false, h;
    const fermer = () => { if (fini) return; fini = true; clearTimeout(h); clearTimeout(fin); self.Orbe.ouvre = false; self.Orbe.renaitre(); self.Orbe.placer(); };
    self.Orbe.ouvre = true; self.Orbe.poser(o.querySelector('.scene'));
    const duree = self.Orbe.spectacle(), t0 = performance.now();
    let i = 1; const suite = () => { const q = (performance.now() - t0) / (duree - 750); if (q >= 1) { o.classList.add('final'); return ecrire(mot, SALUTS[0], false); } ecrire(mot, SALUTS[i++ % SALUTS.length], false); h = setTimeout(suite, 460 * (1 - Math.min(1, q * 1.7)) + 80); }; suite();
    const eclater = () => { // chaque point part de la boule et devient une question sur l'accueil
      const b = self.Orbe.el.getBoundingClientRect(), cx = b.x + b.width / 2, cy = b.y + b.height / 2, n = document.getElementById('neuro')?.getBoundingClientRect(), pts = self.Orbe.points(self.Orbe.nb || 801);
      const R = n ? n.width / 2 - 6 : Math.hypot(innerWidth, innerHeight) * .62, X = n ? n.x + n.width / 2 : cx, Y = n ? n.y + n.height / 2 : cy;
      o.classList.add('part'); fermer();
      effet(.95, (x, t) => { const q = Math.min(1, t / .8), e = 1 - Math.pow(1 - q, 3.2);
        x.strokeStyle = `rgba(255,236,200,${.7 * (1 - q)})`; x.lineWidth = 14 * (1 - q) + 1; x.beginPath(); x.arc(cx, cy, e * R * 1.5, 0, 7); x.stroke();
        pts.forEach((p, k) => { const a = p.a - Math.PI / 2 + (1 - e) * (2.4 + (k % 7) * .12), r = p.r * R * e; x.globalAlpha = q > .82 ? (1 - q) / .18 : 1; x.fillStyle = k % 5 ? '#F39A55' : '#FFF6E0'; x.beginPath(); x.arc(cx + (X - cx) * e + Math.cos(a) * r, cy + (Y - cy) * e + Math.sin(a) * r, 2.6 - e * 1.2, 0, 7); x.fill(); });
      }, o).then(() => o.remove());
      setTimeout(() => o.remove(), 1500);
    };
    const fin = setTimeout(eclater, duree);
    o.addEventListener('pointerdown', () => { if (fini) return; clearTimeout(fin); eclater(); });
  }
  self.Bienvenue = { SALUTS, ecrire, gouttes, hasard: () => SALUTS[Math.floor(Math.random() * SALUTS.length)] };
  jouer();
})();
