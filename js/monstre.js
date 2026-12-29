/* Jeu « Le monstre » : complète la phrase juridique avant qu'il ne la mange lettre par lettre. */
(() => {
  const VAGUE_TAILLE = 5;
  const VIES_MAX = 3;
  const STOP = new Set([
    'alors', 'ainsi', 'après', 'aucun', 'aucune', 'aussi', 'autre', 'autres', 'avant', 'avec', 'avoir',
    'celle', 'celles', 'celui', 'ceux', 'cette', 'comme', 'contre', 'dans', 'depuis', 'deux', 'donc',
    'elle', 'elles', 'encore', 'entre', 'envers', 'était', 'étant', 'faire', 'faut', 'hors', 'jusqu',
    'leur', 'leurs', 'lorsque', 'mais', 'même', 'moins', 'notamment', 'nous', 'parce', 'parmi', 'pendant',
    'peut', 'peuvent', 'plus', 'plusieurs', 'pour', 'pourquoi', 'quand', 'quant', 'quel', 'quelle', 'quelles',
    'quels', 'sans', 'sauf', 'selon', 'sera', 'seront', 'seulement', 'soit', 'sont', 'sous', 'souvent',
    'tandis', 'tous', 'tout', 'toute', 'toutes', 'très', 'trois', 'vers', 'voire', 'votre', 'vous',
    'applique', 'désigne', 'permet', 'signifie', 'correspond', 'constitue', 'représente', 'concerne',
  ]);
  const CURATED = [
    { matiere: 'Introduction au droit', notion: 'Règle supplétive', avant: '', mot: 'règle', apres: "qui s'applique seulement si les parties n'ont rien prévu", distracteurs: ['écarter', 'solution'] },
    { matiere: 'Introduction au droit', notion: 'Règle impérative', avant: "Règle d'ordre public à laquelle les parties ne peuvent pas", mot: 'déroger', apres: 'par contrat', distracteurs: ['consentir', 'réparer'] },
    { matiere: 'Droit civil', notion: 'Personnalité juridique', avant: 'Aptitude à être titulaire de droits et à répondre d’', mot: 'obligations', apres: '', distracteurs: ['audiences', 'amendes'] },
    { matiere: 'Droit civil', notion: 'Infans conceptus', avant: "L'enfant simplement conçu est réputé né chaque fois qu'il y va de son", mot: 'intérêt', apres: '', distracteurs: ['domicile', 'salaire'] },
    { matiere: 'Droit constitutionnel', notion: 'Séparation des pouvoirs', avant: 'Principe qui empêche la concentration des pouvoirs entre les mains d’un seul', mot: 'organe', apres: '', distracteurs: ['tribunal', 'greffier'] },
    { matiere: 'Droit constitutionnel', notion: 'Motion de censure', avant: "Acte par lequel le Parlement met en cause la responsabilité du", mot: 'gouvernement', apres: '', distracteurs: ['préfet', 'notaire'] },
    { matiere: 'Droit des obligations', notion: 'Force obligatoire', avant: 'Les conventions légalement formées tiennent lieu de', mot: 'loi', apres: 'à ceux qui les ont faites', distracteurs: ['conseil', 'preuve'] },
    { matiere: 'Droit des obligations', notion: 'Dol', avant: 'Manœuvre frauduleuse destinée à', mot: 'tromper', apres: 'une partie pour la pousser à contracter', distracteurs: ['protéger', 'indemniser'] },
    { matiere: 'Procédure civile', notion: 'Appel', avant: 'Voie de recours qui permet de faire', mot: 'rejuger', apres: 'une affaire par une juridiction supérieure', distracteurs: ['classer', 'archiver'] },
    { matiere: 'Droit pénal', notion: 'Présomption d’innocence', avant: 'Toute personne poursuivie est considérée innocente jusqu’à sa', mot: 'condamnation', apres: 'définitive', distracteurs: ['convocation', 'plaidoirie'] },
  ];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const melanger = (t) => {
    const a = [...t];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const propre = (s) => String(s || '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  const min1 = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);

  function svg(cls = '') {
    return `<svg class="m-svg ${cls}" viewBox="0 0 120 110" aria-hidden="true">
      <ellipse class="m-ombre" cx="56" cy="101" rx="30" ry="6"/>
      <polygon class="m-corne" points="30,30 22,8 42,22"/>
      <polygon class="m-corne" points="66,22 76,6 78,28"/>
      <rect class="m-pied" x="34" y="84" width="14" height="16" rx="7"/>
      <rect class="m-pied p2" x="62" y="84" width="14" height="16" rx="7"/>
      <path class="m-corps" d="M22 54 C22 25, 86 25, 92 50 L62 56 L92 64 C88 89, 22 91, 22 54 Z"/>
      <g class="m-machoire">
        <path class="m-levre" d="M58 55 L92 50 L92 64 L58 58 Z"/>
        <polygon class="m-dent" points="65,54 69,62 73,53"/>
        <polygon class="m-dent" points="75,53 79,61 83,52"/>
        <polygon class="m-dent" points="84,52 87,59 90,51"/>
        <polygon class="m-dent bas" points="70,60 74,54 78,61"/>
        <polygon class="m-dent bas" points="80,62 84,55 88,63"/>
      </g>
      <circle class="m-oeil" cx="49" cy="40" r="8.5"/>
      <circle class="m-oeil" cx="68" cy="39" r="8"/>
      <circle class="m-pupille" cx="52" cy="40" r="4"/>
      <circle class="m-pupille" cx="71" cy="39" r="3.8"/>
      <circle class="m-reflet" cx="50.5" cy="38" r="1.4"/>
      <circle class="m-reflet" cx="69.5" cy="37" r="1.4"/>
    </svg>`;
  }

  function construireBanque(E) {
    const banque = [...CURATED];
    const motsGlobal = [];
    for (const t of (E.lexique?.termes || [])) {
      const def = propre(t.definition).split(/(?<=[.!?])\s+/)[0].replace(/\.$/, '');
      if (def.length < 28 || def.length > 105) continue;
      const candidats = [...def.matchAll(/\b([a-zàâäéèêëîïôöùûüç]{5,15})\b/gi)]
        .map((m) => ({ mot: m[1], index: m.index }))
        .filter((x) => !STOP.has(x.mot.toLowerCase()));
      for (const c of candidats) motsGlobal.push(c.mot.toLowerCase());
      if (!candidats.length) continue;
      const cible = candidats[Math.floor(candidats.length / 2)];
      banque.push({
        matiere: 'Lexique juridique',
        notion: t.terme,
        avant: def.slice(0, cible.index).trimEnd(),
        mot: cible.mot,
        apres: def.slice(cible.index + cible.mot.length).trimStart(),
        candidatsMots: true,
      });
    }
    const pool = [...new Set(motsGlobal.length ? motsGlobal : ['contrat', 'sanction', 'tribunal', 'obligation', 'patrimoine', 'procédure', 'dommage', 'capacité', 'nullité', 'jugement'])];
    return banque.map((item) => {
      if (item.distracteurs) return item;
      const cibleMin = item.mot.toLowerCase();
      const proches = melanger(pool.filter((w) => w !== cibleMin && Math.abs(w.length - cibleMin.length) <= 4)).slice(0, 2);
      const secours = pool.filter((w) => w !== cibleMin && !proches.includes(w)).slice(0, 2 - proches.length);
      return { ...item, distracteurs: [...proches, ...secours] };
    });
  }

  function decouperLettres(texte, debutIdx) {
    if (!texte) return '';
    // On regroupe chaque mot dans .m-mot pour éviter de couper un mot entre deux lignes,
    // tout en gardant chaque caractère dans .m-l pour le manger lettre par lettre.
    const morceaux = texte.split(/(\s+)/);
    let idx = debutIdx;
    return morceaux.map((part) => {
      if (!part) return '';
      if (/^\s+$/.test(part)) {
        const spans = [...part].map((ch) => `<span class="m-l m-esp" data-i="${idx++}">${ch === ' ' ? ' ' : esc(ch)}</span>`).join('');
        return spans;
      }
      const spans = [...part].map((ch) => `<span class="m-l" data-i="${idx++}">${esc(ch)}</span>`).join('');
      return `<span class="m-mot">${spans}</span>`;
    }).join('');
  }

  const G = {
    mode: 'intro', // intro | jeu | vague | fin
    vague: 1,
    index: 0,
    vies: VIES_MAX,
    score: 0,
    xp: 0,
    banque: [],
    serie: [],
    raf: 0,
    t0: 0,
    pause: false,
    avance: 0,
    duree: 11500,
    dentsRatio: 0.78, // position horizontale des dents dans le SVG (en fraction de sa largeur)
    resolu: false,
    etat: null,
  };

  const nomMatiere = (E, id) => E.matieres.find((m) => m.id === id)?.nom || id;

  function piocherVague(E) {
    if (!G.banque.length) G.banque = construireBanque(E);
    const melange = melanger(G.banque);
    G.serie = melange.slice(0, VAGUE_TAILLE).map((p) => {
      const m = p.matiere && E.matieres?.some((x) => x.id === p.matiere) ? nomMatiere(E, p.matiere) : p.matiere;
      return {
        ...p,
        matiere: m,
        options: melanger([min1(p.mot), ...p.distracteurs.slice(0, 2).map(min1)]),
      };
    });
  }

  function record() { return Number(localStorage.getItem('droitci_monstre_record') || 0); }
  function sauverRecord(v) { if (v > record()) localStorage.setItem('droitci_monstre_record', String(v)); }

  function stopperBoucle() {
    if (G.raf) cancelAnimationFrame(G.raf);
    G.raf = 0;
  }

  function particules(zone, x, y, couleurs, n = 4) {
    if (!zone || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i');
      d.className = 'm-miette';
      const a = (Math.random() - 0.5) * Math.PI * 1.4 - Math.PI * 0.2;
      const dist = 14 + Math.random() * 28;
      d.style.left = `${x}px`;
      d.style.top = `${y}px`;
      d.style.background = couleurs[Math.floor(Math.random() * couleurs.length)];
      d.style.setProperty('--dx', `${Math.cos(a) * dist}px`);
      d.style.setProperty('--dy', `${Math.sin(a) * dist - 10}px`);
      zone.append(d);
      setTimeout(() => d.remove(), 520);
    }
  }

  function mesurerLignes(texteEl) {
    const base = texteEl.getBoundingClientRect();
    const items = [...texteEl.querySelectorAll('.m-l, .m-trou')];
    const lignes = [];
    for (const el of items) {
      const r = el.getBoundingClientRect();
      if (!r.width && !el.classList.contains('m-esp')) continue;
      const yMid = r.top - base.top + r.height / 2;
      const left = r.left - base.left;
      const right = r.right - base.left;
      let ligne = lignes.find((l) => Math.abs(l.y - yMid) < Math.max(10, r.height * 0.55));
      if (!ligne) {
        ligne = { y: yMid, minX: left, maxX: right, els: [] };
        lignes.push(ligne);
      } else {
        ligne.minX = Math.min(ligne.minX, left);
        ligne.maxX = Math.max(ligne.maxX, right);
      }
      ligne.els.push({ el, left, right, y: yMid, estTrou: el.classList.contains('m-trou'), mange: false });
    }
    lignes.sort((a, b) => a.y - b.y);
    lignes.forEach((l, li) => l.els.forEach((item) => { item.ligne = li; }));
    const totalLen = Math.max(1, lignes.reduce((s, l) => s + Math.max(24, l.maxX - l.minX), 0));
    let acc = 0;
    for (const l of lignes) {
      const w = Math.max(24, l.maxX - l.minX);
      l.t0 = acc / totalLen;
      acc += w;
      l.t1 = acc / totalLen;
    }
    return { lignes, plats: lignes.flatMap((l) => l.els) };
  }

  function lancerAnimation(E) {
    stopperBoucle();
    const texteEl = document.getElementById('m-texte');
    const bestiole = document.getElementById('m-bestiole');
    const partEl = document.getElementById('m-particules');
    if (!texteEl || !bestiole) return;

    const duree = Math.max(5500, 12500 - (G.vague - 1) * 1200);
    G.duree = duree;
    let plan = mesurerLignes(texteEl);
    const surResize = () => { if (texteEl.isConnected) plan = mesurerLignes(texteEl); };
    addEventListener('resize', surResize, { once: true });

    let dernierT = performance.now();
    const CROUSTILLES = ['#a855f7', '#22d3ee', '#fbbf24', '#f472b6', '#34d399'];

    const pas = (now) => {
      if (!texteEl.isConnected || G.mode !== 'jeu' || G.resolu) return;
      const dt = Math.min(80, now - dernierT);
      dernierT = now;

      if (!G.pause) G.avance = Math.min(1, G.avance + dt / G.duree);

      const { lignes, plats } = plan;
      if (!lignes.length) { G.raf = requestAnimationFrame(pas); return; }

      const li = Math.max(0, lignes.findIndex((l) => G.avance <= l.t1));
      const L = lignes[li] || lignes[lignes.length - 1];
      const frac = L.t1 > L.t0 ? Math.max(0, Math.min(1, (G.avance - L.t0) / (L.t1 - L.t0))) : 1;
      const dentsX = L.minX + (L.maxX - L.minX + 14) * frac;
      const y = L.y;

      // Positionne la bestiole de sorte que le bord des dents soit exactement à dentsX
      const bw = bestiole.offsetWidth || 56;
      const bh = bestiole.offsetHeight || 52;
      bestiole.style.transform = `translate3d(${dentsX - bw * G.dentsRatio}px, ${y - bh * 0.56}px, 0)`;

      // Dès que les dents touchent une lettre (ou sur une ligne déjà dépassée), la lettre disparaît aussitôt
      // On garde .m-trou visible pour que le joueur voie toujours où placer le mot.
      for (const item of plats) {
        if (item.mange || item.estTrou) continue;
        const touche = item.ligne < li || (item.ligne === li && dentsX >= item.left + 1);
        if (touche) {
          item.mange = true;
          item.el.classList.add('m-mange');
          if (!item.el.classList.contains('m-esp')) {
            particules(partEl, item.left + 3, item.y, CROUSTILLES, 2);
          }
        }
      }

      if (G.avance >= 1) {
        rate(E, 'trop-tard');
        return;
      }
      G.raf = requestAnimationFrame(pas);
    };
    G.raf = requestAnimationFrame(pas);
  }

  async function gagnerXp(n) {
    if (typeof DB === 'undefined') return;
    await DB.modifier('stats', { xp: 0, serie: 0, record: 0, dernierJour: '', total: 0, justes: 0, jours: {} }, (s) => {
      s.xp = (s.xp || 0) + n;
      return s;
    });
  }

  async function rate(E, raison, btn) {
    if (G.resolu) return;
    G.vies = Math.max(0, G.vies - 1);
    const bestiole = document.getElementById('m-bestiole');
    const partEl = document.getElementById('m-particules');

    if (raison === 'erreur' && G.vies > 0) {
      if (btn) { btn.classList.add('faux'); btn.disabled = true; }
      if (bestiole) {
        bestiole.classList.remove('m-furieux');
        void bestiole.offsetWidth;
        bestiole.classList.add('m-furieux');
        setTimeout(() => bestiole.classList.remove('m-furieux'), 700);
      }
      // Une erreur le fait bondir en avant
      G.avance = Math.min(0.95, G.avance + 0.18);
      const coeurs = document.getElementById('m-coeurs');
      if (coeurs) coeurs.innerHTML = rendreCoeurs();
      return;
    }

    // Plus de temps ou plus de vies sur cette phrase
    G.resolu = true;
    stopperBoucle();
    if (btn) btn.classList.add('faux');
    const p = G.serie[G.index];
    const trou = document.querySelector('#m-texte .m-trou');
    if (trou) {
      trou.textContent = min1(p.mot);
      trou.classList.add('m-rate');
      trou.classList.remove('m-mange');
    }
    if (bestiole && partEl) {
      bestiole.classList.add('m-furieux');
      particules(partEl, 120, 40, ['#fb7185', '#f43f5e', '#fbbf24'], 10);
    }

    await new Promise((r) => setTimeout(r, 950));
    if (G.vies <= 0) {
      G.mode = 'fin';
      sauverRecord(G.vague);
      G.rafraichir();
      return;
    }
    avancerPhrase(E);
  }

  async function reussir(E, btn) {
    if (G.resolu) return;
    G.resolu = true;
    stopperBoucle();
    btn.classList.add('bon');
    const p = G.serie[G.index];
    const trou = document.querySelector('#m-texte .m-trou');
    if (trou) {
      trou.textContent = min1(p.mot);
      trou.classList.add('m-juste');
      trou.classList.remove('m-mange');
    }
    const bestiole = document.getElementById('m-bestiole');
    const partEl = document.getElementById('m-particules');
    if (bestiole) bestiole.classList.add('m-repousse');
    if (partEl && trou) {
      const r = trou.getBoundingClientRect();
      const base = document.getElementById('m-carte')?.getBoundingClientRect();
      if (base) particules(partEl, r.left - base.left + r.width / 2, r.top - base.top + r.height / 2, ['#34d399', '#22d3ee', '#fbbf24', '#a78bfa'], 14);
    }
    G.score += 1;
    G.xp += 5;
    await gagnerXp(5);
    await new Promise((r) => setTimeout(r, 780));
    avancerPhrase(E);
  }

  async function avancerPhrase(E) {
    if (G.index + 1 < G.serie.length) {
      G.index += 1;
      G.avance = 0;
      G.resolu = false;
      G.rafraichir();
      requestAnimationFrame(() => lancerAnimation(E));
    } else {
      G.xp += 15;
      await gagnerXp(15);
      sauverRecord(G.vague);
      G.mode = 'vague';
      G.rafraichir();
    }
  }

  const rendreCoeurs = () => [...Array(VIES_MAX)].map((_, i) => `<span class="m-coeur ${i < G.vies ? 'on' : ''}" aria-hidden="true">♥</span>`).join('');

  function ecran(E) {
    if (G.mode === 'intro') {
      const rec = record();
      return `<div class="tete"><a class="rond" href="#/quiz" aria-label="Retour"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></a><h1>Le monstre</h1></div>
        <section class="m-carte m-intro">
          <div class="m-vitrine">${svg('m-flotte')}</div>
          <h2>Il mange tes phrases</h2>
          <p class="chapo">Remets les mots qui manquent avant qu'il ait tout avalé. Une erreur le fait bondir. À chaque vague, il va plus vite.</p>
          ${rec ? `<p class="m-record">Record : Vague ${rec}</p>` : ''}
          <button class="btn m-jouer large" data-m="jouer">Jouer</button>
        </section>`;
    }

    if (G.mode === 'vague') {
      return `<div class="tete"><button class="rond" data-m="quitter" aria-label="Retour"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h1>Le monstre</h1></div>
        <section class="m-carte m-intro">
          <div class="m-vitrine">${svg('m-saute')}</div>
          <h2>Vague ${G.vague} réussie !</h2>
          <p class="chapo">Le monstre accélère pour la vague ${G.vague + 1}. Tu as déjà gagné +${G.xp} XP.</p>
          <button class="btn m-jouer large" data-m="suivante">Vague ${G.vague + 1}</button>
        </section>`;
    }

    if (G.mode === 'fin') {
      return `<div class="tete"><a class="rond" href="#/quiz" aria-label="Retour"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></a><h1>Le monstre</h1></div>
        <section class="m-carte m-intro">
          <div class="m-vitrine">${svg('m-furieux')}</div>
          <h2>Le monstre a tout mangé !</h2>
          <p class="chapo">Vague atteinte : <b>${G.vague}</b> • ${G.score} phrase${G.score > 1 ? 's' : ''} complétée${G.score > 1 ? 's' : ''} • <b>+${G.xp} XP</b></p>
          <div class="rangee" style="width:100%"><button class="btn m-jouer" data-m="jouer">Rejouer</button><a class="btn" href="#/quiz">Retour</a></div>
        </section>`;
    }

    const p = G.serie[G.index];
    const htmlAvant = decouperLettres(p.avant, 0);
    const htmlApres = decouperLettres(p.apres, (p.avant || '').length + 1);
    const points = [...Array(VAGUE_TAILLE)].map((_, i) => `<i class="${i < G.index ? 'fait' : i === G.index ? 'actif' : ''}"></i>`).join('');

    return `<div class="m-ecran" data-vague="${((G.vague - 1) % 4) + 1}">
      <div class="tete"><button class="rond" data-m="quitter" aria-label="Quitter"><svg class="i" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h1>Le monstre</h1></div>
      <div class="m-barre">
        <b class="m-vague">Vague ${G.vague}</b>
        <div class="m-points" aria-label="Phrase ${G.index + 1} sur ${VAGUE_TAILLE}">${points}</div>
        <div class="m-coeurs" id="m-coeurs" aria-label="${VIES_MAX} vies">${rendreCoeurs()}</div>
      </div>
      <section class="m-carte" id="m-carte">
        <div class="m-particules" id="m-particules" aria-hidden="true"></div>
        <span class="m-matiere">${esc(p.matiere)}</span>
        <h2 class="m-notion">${esc(p.notion)}</h2>
        <div class="m-zone">
          <div class="m-texte" id="m-texte">${htmlAvant ? `${htmlAvant} ` : ''}<span class="m-trou" aria-label="Mot manquant">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>${htmlApres ? ` ${htmlApres}` : ''}</div>
          <div class="m-bestiole" id="m-bestiole">${svg()}</div>
        </div>
      </section>
      <div class="m-choix" role="group" aria-label="Choisis le mot manquant">
        ${p.options.map((o) => `<button class="m-btn" data-m="choisir" data-v="${esc(o)}">${esc(o)}</button>`).join('')}
      </div>
    </div>`;
  }

  function demarrerVague(E, vague = 1) {
    G.vague = vague;
    G.index = 0;
    G.avance = 0;
    G.resolu = false;
    if (vague === 1) { G.vies = VIES_MAX; G.score = 0; G.xp = 0; }
    piocherVague(E);
    G.mode = 'jeu';
    G.rafraichir();
    requestAnimationFrame(() => lancerAnimation(E));
  }

  function attacher(E, rafraichir) {
    G.etat = E;
    G.rafraichir = rafraichir;
    if (G._ecoute) return;
    G._ecoute = true;
    document.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-m]');
      if (!b) return;
      ev.preventDefault();
      const act = b.dataset.m;
      if (act === 'jouer') demarrerVague(G.etat, 1);
      else if (act === 'suivante') demarrerVague(G.etat, G.vague + 1);
      else if (act === 'quitter') { stopperBoucle(); G.mode = 'intro'; location.hash = '#/quiz'; }
      else if (act === 'choisir') {
        const p = G.serie[G.index];
        if (!p || G.resolu) return;
        if (b.dataset.v.toLowerCase() === p.mot.toLowerCase()) reussir(G.etat, b);
        else rate(G.etat, 'erreur', b);
      }
    });
  }

  function vue(E, rafraichir) {
    stopperBoucle();
    G.mode = 'intro';
    attacher(E, rafraichir);
    return ecran(E);
  }

  self.Monstre = { vue, rendu: () => ecran(G.etat), stopper: stopperBoucle, icone: () => svg('m-mini') };
})();
