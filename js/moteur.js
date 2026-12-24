/* Le mini moteur local : il fabrique des QCM à partir des notions du lexique, sans Internet et sans IA.
   Une notion = un nom, une définition juste, une matière. Chaque question est recomposée :
   4 formes possibles, et des pièges tirés au hasard dans la même matière.
   Son identifiant (« voc-dol.2.k3f ») suffit à refaire exactement la même question sur un autre téléphone. */
(() => {
  const FORMES = {
    terme: { nom: (n) => `Quel terme désigne : « ${masquer(n)} » ?`, def: (n) => `Que désigne « ${n.n} » ?`, vrai: 'Quelle définition est exacte ?', faux: 'Quelle définition est FAUSSE ?' },
    adages: { nom: (n) => `Quelle formule latine signifie « ${n.d} » ?`, def: (n) => `Que veut dire « ${n.n} » ?`, vrai: 'Quelle traduction est exacte ?', faux: 'Quelle traduction est FAUSSE ?' },
    grec: { nom: (n) => `Quel mot venu du grec correspond à : « ${masquer(n)} » ?`, def: (n) => `Que désigne « ${n.n} » ?`, vrai: 'Quelle définition est exacte ?', faux: 'Quelle définition est FAUSSE ?', racine: (n) => `De quelles racines grecques vient « ${n.n} » ?` },
    anglais: { nom: (n) => `Comment dit-on « ${n.d} » en anglais juridique ?`, def: (n) => `Que veut dire « ${n.n} » ?`, vrai: 'Quelle traduction est exacte ?', faux: 'Quelle traduction est FAUSSE ?' },
    dates: { nom: (n) => `Quel événement correspond à cette date : ${n.d} ?`, def: (n) => `De quand date ceci : ${n.n} ?`, vrai: 'Quelle date est exacte ?', faux: 'Quelle date est FAUSSE ?' },
  };
  const COURANTS = /^(droits?|regles?|biens?|person|public|action|contra|proced|autori|etat)/;
  const nu = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const maj = (s) => s[0].toUpperCase() + s.slice(1);
  const forme = (n) => FORMES[n.matiere] || FORMES.terme;
  // La définition ne doit pas contenir la réponse.
  function masquer(n) {
    const bouts = nu(n.n).split(/[^a-z]+/).filter((m) => m.length > 4 && !COURANTS.test(m)).map((m) => m.slice(0, 6));
    return n.d.replace(/[\p{L}]+/gu, (m) => (bouts.some((b) => nu(m).startsWith(b)) ? '…' : m));
  }
  // Suite de nombres au hasard, mais toujours la même pour une même graine.
  function hasard(graine) {
    let h = 2166136261; for (const c of graine) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0; let t = Math.imul(h ^ (h >>> 13), 3266489909); return ((t ^= t >>> 16) >>> 0) / 4294967296; };
  }
  const proches = (a, b) => a.id === b.id || a.d === b.d || nu(a.n) === nu(b.n) || (a.g && b.g && a.g.some((x) => b.g.includes(x))) || (a.r && a.r === b.r);
  const tirer = (l, k, alea) => { l = [...l]; const r = []; while (r.length < k && l.length) r.push(l.splice(Math.floor(alea() * l.length), 1)[0]); return r; };

  /* n : notion ; tous : toutes les questions ; id : « notion.forme.graine » */
  function composer(n, tous, id) {
    const [, f = '1', graine = '0'] = id.split('.'), F = forme(n), alea = hasard(n.id + f + graine);
    const voisins = tous.filter((x) => x.n && x.matiere === n.matiere && !proches(n, x));
    const q = { id, notion: n.id, matiere: n.matiere, niveau: n.niveau, bonne: 0, explication: n.explication };
    if (f === '2') return { ...q, question: F.def(n), options: [n.d, ...tirer(voisins, 3, alea).map((x) => x.d)].map(maj) };
    if (f === '5' && n.r) return { ...q, question: F.racine(n), options: [n.r, ...tirer(voisins, 3, alea).map((x) => x.r)] };
    const paire = (a, b) => `${a.n} : ${b.d}`;
    if (f === '3') { // une bonne paire, trois paires croisées : chaque piège reçoit la définition d'un autre
      const l = tirer(voisins, 3, alea), pieges = l.map((x) => paire(x, tirer(voisins.filter((y) => !proches(x, y) && !l.includes(y)), 1, alea)[0]));
      return { ...q, question: F.vrai, options: [paire(n, n), ...pieges] };
    }
    if (f === '4') { // une mauvaise paire (celle à trouver) parmi trois bonnes
      const l = tirer(voisins, 3, alea), autre = tirer(voisins.filter((y) => !l.includes(y)), 1, alea)[0];
      return { ...q, question: F.faux, options: [paire(n, autre), ...l.map((x) => paire(x, x))] };
    }
    return { ...q, question: F.nom(n), options: [n.n, ...tirer(voisins, 3, alea).map((x) => x.n)] };
  }
  const formes = (n, courtes) => (courtes ? ['1', '2'] : ['1', '1', '2', '2', '3', '4']).concat(n.r ? '5' : []);
  /* Habille une notion avec une forme et des pièges tirés au sort. Une question rédigée reste telle quelle. */
  function varier(q, tous, courtes) {
    if (!q.n) return q;
    const l = formes(q, courtes), f = l[Math.floor(Math.random() * l.length)];
    return composer(q, tous, `${q.id}.${f}.${Math.floor(Math.random() * 46656).toString(36)}`);
  }
  const minuscule = (d) => (/^[A-ZÉÈÀ]{2}/.test(d) ? d : d[0].toLowerCase() + d.slice(1));
  /* Lexique → notions prêtes à ranger à côté des questions rédigées. */
  function notions(lex) {
    // Les précisions d'une définition (2e phrase) vont dans l'explication, pas dans la question.
    const t = (x, matiere, niveau, plus = {}) => { const d = minuscule(x.definition.split(/\. (?=[A-ZÉÀ])/)[0].replace(/\.$/, '')); return { id: x.id, matiere, niveau, n: x.terme, d, explication: `${x.terme} : ${minuscule(x.definition)}`, ...(x.g && { g: x.g }), ...plus }; };
    return [
      ...lex.termes.map((x) => t(x, x.matiere, x.niveau)),
      ...lex.grecs.map((x) => t(x, 'grec', 'T', { r: x.racines, explication: `${x.terme}, du grec ${x.racines} : ${minuscule(x.definition)}` })),
      ...lex.adages.map((x) => ({ id: x.id, matiere: 'adages', niveau: 'T', n: x.latin, d: minuscule(x.traduction), explication: `« ${x.latin} » : ${minuscule(x.traduction)}. ${x.explication}`, ...(x.g && { g: x.g }) })),
      ...lex.anglais.map((x) => ({ id: x.id, matiere: 'anglais', niveau: 'T', n: x.terme, d: x.definition, explication: `${x.terme} : ${x.definition}.`, ...(x.g && { g: x.g }) })),
      ...lex.dates.map((x) => ({ id: x.id, matiere: 'dates', niveau: 'T', n: x.terme, d: x.definition, explication: `${x.terme} : ${x.definition}.`, ...(x.g && { g: x.g }) })),
    ];
  }
  self.Moteur = { composer, varier, notions, proches, socle: (id) => String(id).split('.')[0] };
})();
