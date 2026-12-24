/* Moteur de Cortex, partagé par la page et le Service Worker : score, licence, notifications. */
(() => {
  const MIN = 60e3, JOUR = 864e5;
  const NOTIFS = { actif: false, freq: 60, matieres: [], de: 8, a: 21, prochaine: 0, derniere: 0, jour: '', compte: 0 };
  const STATS = { xp: 0, serie: 0, record: 0, dernierJour: '', total: 0, justes: 0, jours: {} };
  const XP_JUSTE = 10, XP_FAUX = 2;

  const cleJour = (t = Date.now()) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const hier = () => { const d = new Date(); d.setDate(d.getDate() - 1); return cleJour(d); };
  const b64 = {
    lire: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
    ecrire: (o) => btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  };
  const melanger = (t) => {
    t = [...t];
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  };

  /* ---------- Licence Premium ----------
     Un code est signé (ECDSA P-256 + SHA-256) pour UN appareil et UNE date de fin.
     L'app ne contient que la clé publique : lire le code source ne permet pas d'en fabriquer. */
  const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
  async function appareil() {
    const neuf = [...crypto.getRandomValues(new Uint8Array(8))].map((o) => ALPHABET[o % ALPHABET.length]).join('');
    return (await DB.modifier('appareil', { id: neuf }, (v) => v)).id;
  }
  const messageLicence = (id, type, fin) => new TextEncoder().encode(`droitci|1|${id}|${type}|${fin}`);
  async function verifierCode(code) {
    const brut = String(code || '').replace(/\s+/g, '').match(/DCI1\.([\w-]{90})/);
    if (!brut) return { erreur: 'Ce code est incomplet. Copie-le en entier, à partir de « DCI1. ».' };
    try {
      const o = b64.lire(brut[1]);
      const type = o[0], fin = o[1] * 256 + o[2];
      const cle = await crypto.subtle.importKey('raw', b64.lire(CONFIG.LICENCE_CLE_PUBLIQUE), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      const bon = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, cle, o.slice(3), messageLicence(await appareil(), type, fin));
      if (!bon) return { erreur: "Ce code ne correspond pas à cet appareil. Vérifie l'identifiant envoyé au vendeur." };
      const expire = fin ? fin * JOUR : 0;
      if (expire && Date.now() >= expire) return { erreur: 'Ce code a expiré.', expire };
      return { premium: true, vie: !fin, expire, code: brut[0] };
    } catch { return { erreur: 'Ce code est illisible. Copie-le à nouveau.' }; }
  }
  async function activer(code) {
    const r = await verifierCode(code);
    if (r.premium) await DB.ecrire('licence', { code: r.code });
    return r;
  }
  async function licence() {
    const l = await DB.lire('licence');
    return { premium: false, ...(l && await verifierCode(l.code)) };
  }

  /* ---------- Questions ---------- */
  async function chargerQuestions() {
    const [txt, lex] = await Promise.all(['data/questions.json', 'data/lexique.json'].map(async (f) => (await fetch(f)).text()));
    const empreinte = b64.ecrire(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt + lex)));
    const j = JSON.parse(txt), mes = (await DB.lire('mesqcm')) || []; // questions tirées des cours importés
    j.questions.push(...Moteur.notions(JSON.parse(lex)));
    if ((await DB.lire('empreinte')) !== empreinte) {
      await DB.tx(['questions', 'kv'], 'readwrite', async (s, a) => {
        await a(s('questions').clear());
        for (const q of j.questions) s('questions').put(q);
        s('kv').put({ cle: 'empreinte', v: empreinte });
      });
    }
    if (mes.length) { j.matieres.push({ id: 'moi', nom: 'Mes cours', niveau: 'T' }); j.questions.push(...mes); }
    await DB.tx(['questions', 'kv'], 'readwrite', async (s) => { for (const q of mes) s('questions').put(q); s('kv').put({ cle: 'matieres', v: j.matieres }); });
    return j;
  }
  /* Retrouve une question par son identifiant ; une notion est recomposée à l'identique. */
  function retrouver(id, tous) {
    const q = tous.find((x) => x.id === Moteur.socle(id));
    return q && (q.n ? Moteur.composer(q, tous, id) : q);
  }
  const question = async (id) => retrouver(id, await DB.all('questions'));

  /* ---------- Le tirage ----------
     1. La classe : L1, L2, L3 ou Master, plus les matières communes (latin, vocabulaire…). « Concours » ouvre tout.
     2. Les ratés : dès qu'une question ratée est à revoir, elle a une chance sur deux de tomber.
     3. Sinon une matière au hasard, puis une notion au hasard, surtout parmi celles jamais vues ou à revoir. */
  const classe = (niveau) => (/^(L[123]|M)/.exec(niveau || '') || [''])[0];
  const deMaClasse = (q, c) => !c || !['L1', 'L2', 'L3', 'M'].includes(q.niveau) || q.niveau === c;
  function auSort(l) { let x = Math.random() * l.reduce((s, y) => s + y[0], 0); for (const [p, v] of l) if ((x -= p) < 0) return v; return l[l.length - 1][1]; }
  async function choisir(matieres = [], n = 1, exclure = [], courtes = false) {
    let tous = await DB.all('questions');
    if (!tous.length) { await chargerQuestions(); tous = await DB.all('questions'); }
    const prog = Object.fromEntries((await DB.all('progres')).map((p) => [p.qid, p])), t = Date.now(), c = classe((await DB.lire('profil'))?.niveau);
    let lot = tous.filter((q) => (matieres.length ? matieres.includes(q.matiere) : deMaClasse(q, c)));
    if (!lot.length) lot = tous;
    const non = new Set(exclure.map(Moteur.socle)), choisies = [];
    const rate = (q) => { const p = prog[q.id]; return p && !p.dernier && p.due <= t; };
    const poids = (q) => { const p = prog[q.id]; return !p ? 6 : p.due <= t ? 8 : 1; };
    const ratees = melanger((matieres.length ? lot : tous).filter(rate)), parMatiere = {};
    for (const q of lot) (parMatiere[q.matiere] ||= []).push(q);
    while (choisies.length < n) {
      let q, i = ratees.findIndex((x) => !non.has(x.id));
      if (i >= 0 && Math.random() < .5) q = ratees[i];
      else {
        const ms = Object.entries(parMatiere).map(([m, l]) => [m, l.filter((x) => !non.has(x.id))]).filter(([, l]) => l.length);
        if (!ms.length) { if (!choisies.length) choisies.push(lot[Math.floor(Math.random() * lot.length)]); break; }
        const l = auSort(ms.map(([, l]) => [l[0].niveau === c ? 3 : 1, l])); // sa classe passe avant les matières communes
        q = auSort(l.map((x) => [poids(x), x]));
      }
      non.add(q.id); choisies.push(q);
    }
    return choisies.map((q) => Moteur.varier(q, tous, courtes));
  }

  /* ---------- Réponses, XP, série ---------- */
  const DELAIS = [10 * MIN, JOUR, 3 * JOUR, 7 * JOUR, 21 * JOUR];
  function repondre({ qid, juste, source, jeton }) {
    const socle = Moteur.socle(qid); // on mémorise la notion, quelle que soit la forme de la question
    const id = jeton || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    return DB.tx(['kv', 'reponses', 'progres'], 'readwrite', async (s, a) => {
      const stats = { ...STATS, ...(await a(s('kv').get('stats')))?.v };
      const deja = await a(s('reponses').get(id));
      if (deja) return { stats, deja, juste: deja.juste, gain: 0 }; // une notification ne compte qu'une fois
      const j = cleJour(), gain = juste ? XP_JUSTE : XP_FAUX;
      if (stats.dernierJour !== j) stats.serie = stats.dernierJour === hier() ? stats.serie + 1 : 1;
      stats.dernierJour = j;
      stats.record = Math.max(stats.record, stats.serie);
      stats.xp += gain; stats.total++; stats.justes += juste ? 1 : 0;
      stats.jours = { ...stats.jours, [j]: (stats.jours[j] || 0) + 1 };
      const p = (await a(s('progres').get(socle))) || { qid: socle, boite: 0, vues: 0, justes: 0 };
      p.boite = juste ? Math.min(p.boite + 1, 4) : 0;
      p.vues++; p.justes += juste ? 1 : 0; p.dernier = juste; p.due = Date.now() + DELAIS[p.boite];
      s('progres').put(p);
      s('reponses').put({ id, qid, juste, source, le: Date.now() });
      s('kv').put({ cle: 'stats', v: stats });
      return { stats, juste, gain };
    });
  }
  async function stats() {
    const s = { ...STATS, ...(await DB.lire('stats')) };
    if (s.dernierJour !== cleJour() && s.dernierJour !== hier()) s.serie = 0;
    return s;
  }

  /* ---------- Planification ---------- */
  const notifs = async () => ({ ...NOTIFS, ...(await DB.lire('notifs')) });
  /* Gratuit : la plage horaire est divisée en 3. Premium : la fréquence choisie. */
  const intervalle = (n, premium) => premium ? n.freq : Math.floor((n.a - n.de) * 60 / CONFIG.QUOTA_GRATUIT);
  function calculerProchaine(n, premium, depuis) {
    const iv = intervalle(n, premium) * MIN;
    const borne = (t, h, plus = 0) => { const d = new Date(t); d.setDate(d.getDate() + plus); d.setHours(h, 0, 0, 0); return d.getTime(); };
    const ouverture = (t, plus) => borne(t, n.de, plus) + iv / 2;
    let t = depuis + iv;
    if (t < borne(t, n.de)) t = ouverture(t, 0);
    else if (t >= borne(t, n.a)) t = ouverture(t, 1);
    return t;
  }
  const quotaAtteint = (n, premium) => !premium && n.jour === cleJour() && n.compte >= CONFIG.QUOTA_GRATUIT;

  async function regler(modifs) {
    const { premium } = await licence();
    return DB.modifier('notifs', NOTIFS, (n) => {
      Object.assign(n, modifs);
      n.prochaine = n.actif ? calculerProchaine(n, premium, Date.now()) : 0;
      return n;
    });
  }

  /* ---------- Envoi d'une question ---------- */
  const lien = (h) => new URL('./' + h, self.registration?.scope || document.baseURI).href;
  const court = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  const boutonsPossibles = () => typeof Notification !== 'undefined' && 'actions' in Notification.prototype ? (Notification.maxActions ?? 2) : 0;
  const image = { icon: lien('icons/icon-192.png'), badge: lien('icons/badge-96.png'), lang: 'fr' };

  async function afficherQuestion(reg, q) {
    const matieres = await DB.lire('matieres', []);
    const nom = matieres.find((m) => m.id === q.matiere)?.nom || 'Question flash';
    const faux = melanger(q.options.map((_, i) => i).filter((i) => i !== q.bonne))[0];
    const [A, B] = melanger([q.bonne, faux]);
    const n = boutonsPossibles();
    const lisible = [A, B].every((i) => q.options[i].length <= 20);
    const actions = n >= 2 ? [
      { action: 'A', title: lisible ? `A. ${q.options[A]}` : 'Réponse A' },
      { action: 'B', title: lisible ? `B. ${q.options[B]}` : 'Réponse B' },
    ] : [];
    if (n >= 3) actions.push({ action: 'voir', title: "Voir l'explication" });
    await reg.showNotification(`🧠 ${nom}`, {
      ...image,
      body: `${q.question}\nA. ${q.options[A]}\nB. ${q.options[B]}${n < 2 ? '\nTouche pour répondre' : ''}`,
      tag: 'droitci-qcm', renotify: true, requireInteraction: true, vibrate: [80, 40, 80],
      actions, data: { type: 'qcm', qid: q.id, choix: { A, B }, jeton: `n${Date.now()}` },
    });
  }

  /* source : 'push' (relais), 'manuel' (bouton), 'suite' (Premium), 'local' (minuteur ou synchro) */
  async function notifier(reg, source) {
    const { premium } = await licence();
    let etat = 'envoyee';
    const n = await DB.modifier('notifs', NOTIFS, (n) => {
      const t = Date.now(), j = cleJour();
      if (n.jour !== j) { n.jour = j; n.compte = 0; }
      if (!n.actif && source !== 'manuel') { etat = 'inactif'; return n; }
      if (source === 'local' && t < n.prochaine) { etat = 'trop-tot'; return n; }
      if (quotaAtteint(n, premium)) etat = 'quota';
      else { n.compte++; n.derniere = t; }
      if (n.actif) n.prochaine = calculerProchaine(n, premium, t);
      return n;
    });
    if (etat === 'envoyee') {
      const recentes = await DB.lire('recentes', []);
      const [q] = await choisir(premium ? n.matieres : [], 1, recentes, true);
      await DB.ecrire('recentes', [q.id, ...recentes].slice(0, 40));
      await afficherQuestion(reg, q);
    } else if (etat === 'quota' && source === 'push') {
      // Un push reçu doit toujours afficher quelque chose, sinon le navigateur coupe l'abonnement.
      await reg.showNotification('Tes 3 questions du jour sont faites 👏', {
        ...image, tag: 'droitci-qcm', silent: true, data: { type: 'premium' },
        body: `Pour continuer aujourd'hui, passe en Révision Intensive : ${CONFIG.PRIX_MENSUEL} FCFA pour 30 jours.`,
      });
    }
    return etat;
  }

  /* Minuteur local. Si le relais est actif il passe en secours, 20 min après l'heure prévue. */
  async function tic(reg) {
    const n = await notifs();
    if (!n.actif || typeof Notification === 'undefined' || Notification.permission !== 'granted') return 'inactif';
    const marge = CONFIG.RELAIS_URL && (await DB.lire('relais'))?.ok ? 20 * MIN : 0;
    if (Date.now() < n.prochaine + marge) return 'trop-tot';
    return notifier(reg, 'local');
  }

  /* ---------- Relais de réveil (facultatif) ----------
     Envoie seulement : l'adresse push anonyme, l'intervalle, la plage horaire et le fuseau. */
  const poster = (chemin, corps) => fetch(CONFIG.RELAIS_URL.replace(/\/$/, '') + chemin, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps),
  }).then((r) => { if (!r.ok) throw new Error('Relais : ' + r.status); });

  async function synchroniserRelais(reg) {
    if (!CONFIG.RELAIS_URL || !reg.pushManager) return false;
    const [n, { premium }, avant] = [await notifs(), await licence(), await DB.lire('relais')];
    let abo = await reg.pushManager.getSubscription();
    try {
      if (!n.actif) {
        if (abo) { await poster('/desabonner', { endpoint: abo.endpoint }).catch(() => {}); await abo.unsubscribe(); }
        await DB.del('kv', 'relais');
        return false;
      }
      abo ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64.lire(CONFIG.RELAIS_CLE_PUBLIQUE) });
      const corps = { endpoint: abo.endpoint, intervalle: intervalle(n, premium), de: n.de, a: n.a, fuseau: -new Date().getTimezoneOffset() };
      const signature = JSON.stringify(corps);
      if (avant?.ok && avant.signature === signature && Date.now() - avant.le < 7 * JOUR) return true;
      await poster('/abonner', corps);
      await DB.ecrire('relais', { ok: true, signature, le: Date.now() });
      return true;
    } catch (e) {
      await DB.ecrire('relais', { ok: false, erreur: String(e?.message || e), le: Date.now() });
      return false;
    }
  }

  const texteDefi = (q) => `🧠 Défi Cortex : ${q.question}\n\n${melanger(q.options).map((o, i) => `${'ABCD'[i]}. ${o}`).join('\n')}\n\nRéponds ici sans tricher 👉 ${lien('#/flash/' + q.id)}`;
  const lienWhatsApp = (texte, numero = '') => `https://wa.me/${numero}?text=${encodeURIComponent(texte)}`;

  self.Core = {
    MIN, JOUR, XP_JUSTE, b64, cleJour, melanger, court, image, lien, boutonsPossibles,
    appareil, messageLicence, verifierCode, activer, licence,
    chargerQuestions, choisir, retrouver, question, classe, deMaClasse, repondre, stats,
    notifs, regler, intervalle, calculerProchaine, quotaAtteint, notifier, tic, synchroniserRelais,
    texteDefi, lienWhatsApp,
  };
})();
