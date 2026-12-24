/* Interface de Cortex. Chaque écran est une fonction de VUES ; chaque bouton data-a appelle ACTIONS. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const riche = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
  const simple = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const TRACES = {
    accueil: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', livre: 'M12 6c-2-1.6-5-2-8-1.6v14c3-.4 6 0 8 1.6 2-1.6 5-2 8-1.6v-14C17 4 14 4.4 12 6zm0 0v14',
    cible: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', plume: 'M4 20l1-5L16 4l4 4L9 19zM13.500 6.500l4 4', loupe: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 4.500 4.500',
    feu: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 2-2 1-6 2-9.500z', cloche: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4', profil: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.500 20c1-4 4-5 7.500-5s6.500 1 7.500 5',
    suite: 'M9 5l7 7-7 7', retour: 'M15 5l-7 7 7 7', croix: 'M6 6l12 12M18 6 6 18', signet: 'M7 4h10v16l-5-4-5 4z', partage: 'M12 15V4m-4 4 4-4 4 4M5 13v6h14v-6', chrono: 'M12 6a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15zm0 3.500V14l3 2M9.500 3h5',
    ok: 'M5 12.500l4.500 4.500L19 7.500', cadenas: 'M6 11h12v9H6zm2.500 0V8a3.500 3.500 0 0 1 7 0v3', plus: 'M12 5v14M5 12h14', etoile: 'M12 4l2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.700-5 2.700 1.100-5.500L4 9.700 9.600 9z',
  };
  const ico = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACES[n]}"/></svg>`;
  const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); };

  const E = { matieres: [], questions: [], fiches: [], ateliers: [], lexique: {}, examens: [], prem: { premium: false }, session: null, flash: null, combo: 0, filtre: {}, achat: { formule: 'mois' } };
  const nomMatiere = (id) => E.matieres.find((m) => m.id === id)?.nom || id;
  const refaites = new Map(); // questions recomposées par le moteur, gardées le temps de la visite
  const question = (id) => { if (!refaites.has(id)) refaites.set(id, Core.retrouver(id, E.questions)); return refaites.get(id); };
  const maClasse = () => E.questions.filter((q) => Core.deMaClasse(q, E.classe));
  const mesMatieres = () => { const m = new Set(maClasse().map((q) => q.matiere)); return [E.matieres.filter((x) => m.has(x.id) && (!E.classe || x.niveau === E.classe)), E.matieres.filter((x) => m.has(x.id) && E.classe && x.niveau !== E.classe), E.matieres.filter((x) => !m.has(x.id))]; };
  const nomClasse = () => ({ L1: 'L1', L2: 'L2', L3: 'L3', M: 'Master' }[E.classe] || 'Toutes les classes');
  const reg = async () => ('serviceWorker' in navigator ? navigator.serviceWorker.ready : null);
  const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const permission = () => (typeof Notification === 'undefined' ? 'absente' : Notification.permission);
  const tete = (titre, retour, droite = '') => `<div class="tete">${retour ? `<a class="rond" href="${retour}" aria-label="Retour">${ico('retour')}</a>` : ''}<h1>${esc(titre)}</h1>${droite}</div>`;
  const item = (href, titre, detail, icone = 'suite') => `<a class="item" href="${href}"><span><b>${esc(titre)}</b>${detail ? `<small>${esc(detail)}</small>` : ''}</span>${ico(icone)}</a>`;
  const puces = (action, options, actif) => options.map(([id, nom]) => `<button class="puce" data-a="${action}" data-v="${esc(id)}" aria-pressed="${Array.isArray(actif) ? actif.includes(id) : id === actif}">${esc(nom)}</button>`).join('');

  /* ---------- Boule vivante (js/orbe.js) et petits plaisirs ---------- */
  const vivant = () => '<button class="vivant" data-a="orbe" aria-label="Toucher la boule Cortex"></button>';
  const saluts = () => `<p class="saluts" data-saluts aria-hidden="true"><b lang="bci">Akwaba</b><small>baoulé</small></p>`;
  const BRAVOS = ['En plein dans le mille', 'Tes neurones applaudissent', 'Trop facile pour toi', 'Le jury est debout', 'Maître, chapeau', 'Une synapse de plus'];
  const RANGS = [[0, 'Neurone curieux'], [100, 'Synapse agile'], [300, 'Matière grise'], [800, 'Cerveau en feu'], [2000, 'Génie du campus'], [5000, 'Légende Cortex']];
  const rang = (xp) => { const i = RANGS.findLastIndex(([m]) => xp >= m), suite = RANGS[i + 1]; return { nom: RANGS[i][1], reste: suite ? suite[0] - xp : 0, suivant: suite?.[1], pct: suite ? 100 * (xp - RANGS[i][0]) / (suite[0] - RANGS[i][0]) : 100 }; };
  function humeur(h, b) {
    clearTimeout(humeur.t); delete document.body.dataset.humeur; void document.body.offsetWidth;
    document.body.dataset.humeur = h; humeur.t = setTimeout(() => { delete document.body.dataset.humeur; }, 1500);
    Orbe.humeur(h);
    if (h === 'juste') { const r = b?.getBoundingClientRect?.(); Bienvenue.gouttes(r ? r.x + r.width / 2 : innerWidth / 2, r ? r.y + r.height / 2 : innerHeight / 2, 22 + 8 * Math.min(6, E.combo)); if (!Orbe.calme) navigator.vibrate?.(E.combo > 2 ? [15, 40, 15] : 15); }
  }

  /* ---------- Carte question, commune à tous les modes ---------- */
  const poser = (q) => ({ qid: q.id, ordre: Core.melanger(q.options.map((_, i) => i)), choix: null });
  function carteQuestion(it, { haut = '', bas = '', examen = false, jauge = null } = {}) {
    const q = question(it.qid), fait = !examen && it.choix !== null;
    return `<section class="qcm" aria-live="polite">
      <div class="haut"><span>${esc(nomMatiere(q.matiere))}</span><span>${haut}</span></div>
      ${jauge === null ? '' : `<div class="jauge"><i style="width:${jauge}%"></i></div>`}
      <h2>${esc(q.question.replace(/« /g, '«\u00a0').replace(/ ([»?!:])/g, '\u00a0$1'))}</h2>
      <div class="choix">${it.ordre.map((o, i) => {
        const c = fait ? (o === q.bonne ? 'bon' : o === it.choix ? 'faux' : '') : it.choix === o ? 'choisi' : '';
        return `<button class="opt ${c}" data-a="repondre" data-v="${o}" ${fait ? 'disabled' : ''} ${examen ? `aria-pressed="${it.choix === o}"` : ''}><b>${'ABCD'[i]}</b><span>${esc(q.options[o])}</span></button>`;
      }).join('')}</div>
      ${fait ? `<div class="verdict"><strong>${it.choix === q.bonne ? `Exact !${it.gain ? ` +${it.gain} XP` : ''}` : 'Raté, voici le rappel'}${it.combo > 1 ? ` <span class="combo">${it.combo} d'affilée 🔥</span>` : ''}</strong>${it.bravo ? `<em>${it.bravo}</em>` : ''}<p>${esc(q.explication)}</p></div>` : ''}
      ${bas}</section>`;
  }

  function capsule() { // un cours inédit par jour
    const l = E.fiches.filter((f) => f.nouveau); if (!l.length) return '';
    const f = l[Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5) % l.length];
    return `<a class="capsule" href="#/fiche/${f.id}"><small>Le savais-tu ?</small><b>${esc(f.resume)}</b><span>${esc(f.titre)} ${ico('suite')}</span></a>`;
  }
  async function avaler(texte, titre) {
    const id = Date.now().toString(36), defs = Cours.definitions(texte), qs = Cours.questions(defs, id, titre, E.lexique.termes.map((t) => t.terme));
    if (!qs.length) return toast('Aucune définition trouvée. Écris-les comme ceci : « Terme : définition ».');
    for (let i = 0; i < 4; i++) setTimeout(() => Orbe.cahier(.8), i * 170);
    await new Promise((ok) => setTimeout(ok, Orbe.calme ? 0 : 1150)); E.cours = { id, titre, texte, qs }; await afficher();
  }

  /* ---------- Écrans ---------- */
  const VUES = {
    async accueil() {
      const [st, n, profil, prog] = await Promise.all([Core.stats(), Core.notifs(), DB.lire('profil', {}), DB.all('progres')]);
      if (!E.flash || E.flash.jeton) E.flash = poser((await Core.choisir([], 1))[0]);
      const f = E.flash;
      const sem = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const c = st.jours[Core.cleJour(d)] || 0;
        return `<div class="${c ? 'fait' : ''} ${i === 6 ? 'auj' : ''}">${'DLMMJVS'[d.getDay()]}<i>${c || ''}</i></div>`; }).join('');
      E.classe = Core.classe(profil.niveau); const miennes = maClasse(), ids = new Set(miennes.map((q) => q.id)), vues = prog.filter((x) => ids.has(x.qid)), total = miennes.length, pas = Math.ceil(total / 7), etape = Math.min(7, Math.floor(vues.length / pas) + 1), auj = st.jours[Core.cleJour()] || 0;
      const niveaux = mesMatieres().slice(0, 2).flat().map((m) => { const qs = E.questions.filter((q) => q.matiere === m.id); const pts = qs.reduce((s, q) => s + (prog.find((p) => p.qid === q.id)?.boite || 0), 0);
        return { ...m, pct: Math.round(100 * Math.min(1, pts / (qs.length * 3))) }; });
      document.body.classList.add('double');
      return `<div class="col"><section class="trajet">
          ${saluts()}<h1>${profil.prenom ? `Salut ${esc(profil.prenom)}` : 'Prêt à réviser ?'}</h1>
          <div class="champ-neuro"><canvas id="neuro" role="img" aria-label="${vues.length} notions vues sur ${total}, une lumière par notion"></canvas><div>${vivant()}</div></div>
          <p class="compte"><b>${vues.length}</b> sur ${total} notions vues</p>
          <div class="route" aria-hidden="true">${[...Array(7)].map((_, i) => `<i style="--p:${Math.max(0, Math.min(100, 100 * (vues.length - i * pas) / pas))}%"></i>`).join('')}</div>
          <div class="ligne"><b>${vues.length >= total ? 'Trajet terminé' : `Étape ${etape} sur 7`}</b><span class="doux">${auj ? `Aujourd'hui : ${pl(auj, 'réponse')}` : nomClasse()}</span></div>
          <button class="btn plein large" data-a="quiz" data-v="${vues.length >= total ? '' : 'trajet'}">${vues.length >= total ? 'Consolider mes acquis' : vues.length ? 'Continuer le trajet' : 'Commencer le trajet'}</button></section>
        ${carteNotifs(n)}
        <section class="carte"><div class="ligne"><h2 class="pousse">${st.serie ? `Série de ${pl(st.serie, 'jour')}` : 'Ta semaine'}</h2><span class="doux">${st.xp} XP</span></div><div class="semaine">${sem}</div><div class="rang"><b>${rang(st.xp).nom}</b><div class="jauge" aria-hidden="true"><i style="width:${rang(st.xp).pct}%"></i></div><small>${rang(st.xp).suivant ? `Encore ${rang(st.xp).reste} XP pour devenir « ${rang(st.xp).suivant} »` : 'Tu es tout en haut. Respect.'}</small></div></section></div>
        <div class="col">${carteQuestion(f, { haut: 'Question flash', bas: f.choix === null ? '' : `<div class="rangee"><button class="btn" data-a="flashSuivante">Question suivante</button><button class="btn second" data-a="defi" data-v="${f.qid}">Défier sur WhatsApp</button></div>` })}
        ${capsule()}
        ${bandeauInstall()}
        <section class="groupe"><h2>Ta maîtrise par matière</h2><div class="liste">${niveaux.map((m) => `<button class="item" data-a="quiz" data-v="${m.id}"><span><b>${esc(m.nom)}</b><div class="jauge" style="margin-top:8px" role="img" aria-label="Maîtrise ${m.pct} %"><i style="width:${m.pct}%"></i></div></span><small>${m.pct} %</small></button>`).join('')}</div></section></div>`;
    },

    async flash(qid, jeton) {
      const q = question(qid);
      if (!q) return `${tete('Question introuvable', '#/')}<p class="chapo">Elle a peut-être été retirée. Il en reste ${E.questions.length} autres.</p><a class="btn plein" href="#/">Retour à l'accueil</a>`;
      if (E.flash?.qid !== qid || E.flash.jeton !== (jeton || 'lien')) {
        E.flash = { ...poser(q), jeton: jeton || 'lien' };
        const r = jeton && await DB.get('reponses', jeton);
        if (r) E.flash.choix = r.juste ? q.bonne : -1;
      }
      const f = E.flash;
      document.body.classList.add('focus');
      $('#vue').classList.add('plein-ecran');
      return `<div class="tete"><a class="rond" href="#/" aria-label="Fermer">${ico('croix')}</a><span class="chapo">Question flash</span></div>
        ${vivant()}
        ${carteQuestion(f, { bas: f.choix === null ? '' : `<div class="rangee"><button class="btn" data-a="flashSuivante">Question suivante</button><button class="btn second" data-a="defi" data-v="${qid}">Défier sur WhatsApp</button></div>` })}
        ${f.choix === null ? `<button class="btn" data-a="defi" data-v="${qid}">${ico('partage')}Partager le défi sur WhatsApp</button>` : ''}`;
    },

    async fiches() {
      const [fav, miennes] = [await DB.all('favoris'), await DB.all('mesfiches')];
      E.fav = new Set(fav.map((f) => f.id)); E.miennes = miennes.sort((a, b) => b.le - a.le);
      const m = [['', 'Toutes'], ['fav', 'Favoris'], ['moi', 'Mes fiches'], ...E.matieres.filter((x) => E.fiches.some((f) => f.matiere === x.id)).map((x) => [x.id, x.nom])];
      return `${tete('Révision express', '', `<a class="btn" href="#/ecrire">${ico('plus')}Écrire</a>`)}
        <a class="arrivee importe" href="#/importer"><span><b>Transforme ton cours en QCM</b>Word ou texte. Tout se passe sur ton téléphone.</span>${ico('suite')}</a>
        <input type="search" data-i="chercheFiche" placeholder="Chercher dans les fiches" aria-label="Chercher dans les fiches" value="${esc(E.filtre.fiche)}">
        <div class="puces">${puces('filtreFiche', m, E.filtre.matiere || '')}</div><div id="res">${resFiches()}</div>`;
    },
    async fiche(id) {
      const perso = await DB.get('mesfiches', id), f = perso || E.fiches.find((x) => x.id === id);
      if (!f) return tete('Fiche introuvable', '#/fiches');
      const [fav, note] = [await DB.get('favoris', id), await DB.get('notes', id)];
      return `${tete(f.titre, '#/fiches', `<button class="rond ${fav ? 'on' : ''}" data-a="favori" data-v="${esc(id)}" aria-pressed="${!!fav}" aria-label="Favori">${ico('signet')}</button>`)}
        <article class="lecture"><p class="chapo">${esc(nomMatiere(f.matiere))}, ${esc(f.niveau || 'fiche perso')}${f.resume ? '. ' + esc(f.resume) : ''}</p>
        ${perso ? `<p style="white-space:pre-wrap">${riche(f.texte)}</p>` : `${f.sections.map((s) => `<section><h2>${esc(s.titre)}</h2><ul>${s.points.map((p) => `<li>${riche(p)}</li>`).join('')}</ul></section>`).join('')}
        <p class="retenir"><b>À retenir.</b> ${riche(f.retenir)}</p>${f.source ? `<p class="chapo petit"><b>Sources.</b> ${esc(f.source)}. Cours inédit, à vérifier avec ton enseignant.</p>` : ''}`}</article>
        ${perso ? '' : `<label class="champ">Mes notes<textarea data-i="note" data-v="${esc(id)}" placeholder="Ce que ton prof a ajouté, un arrêt, un moyen mnémotechnique…">${esc(note?.texte)}</textarea></label>`}
        <div class="rangee"><button class="btn plein" data-a="quiz" data-v="${esc(f.matiere)}">M'interroger sur cette matière</button><button class="btn" data-a="partagerFiche" data-v="${esc(id)}">${ico('partage')}Partager</button></div>
        ${perso ? `<div class="rangee"><a class="btn" href="#/ecrire/${esc(id)}">Modifier</a><button class="btn danger" data-a="supprimerFiche" data-v="${esc(id)}">Supprimer</button></div>` : ''}`;
    },
    async ecrire(id) {
      const f = (id && await DB.get('mesfiches', id)) || {};
      return `${tete(id ? 'Modifier la fiche' : 'Nouvelle fiche', '#/fiches')}<form data-f="enregistrerFiche" data-v="${esc(id || '')}" class="groupe">
        <label class="champ">Titre<input type="text" name="titre" required maxlength="120" value="${esc(f.titre)}"></label>
        <label class="champ">Matière<select name="matiere">${E.matieres.map((m) => `<option value="${m.id}" ${m.id === f.matiere ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</select></label>
        <label class="champ">Contenu<textarea name="texte" required rows="12" placeholder="Entoure un mot de **deux étoiles** pour le mettre en gras.">${esc(f.texte)}</textarea></label>
        <button class="btn plein">Enregistrer</button></form>`;
    },

    async importer() {
      const d = E.cours;
      if (d) return `${tete('Ton cours est avalé', '#/fiches')}${vivant()}
        <section class="carte"><h2>${pl(d.qs.length, 'question')} ${d.qs.length > 1 ? 'fabriquées' : 'fabriquée'}</h2><p class="chapo">Relis-les et retire celles qui sonnent faux. Elles arriveront aussi dans tes questions automatiques.</p></section>
        <form class="groupe" data-f="garderCours"><label class="champ">Nom du cours<input type="text" name="titre" required maxlength="80" value="${esc(d.titre)}"></label><button class="btn plein large">Garder ce cours</button></form>
        <div class="liste">${d.qs.map((q, i) => `<div class="item"><span><b>${esc(q.options[0])}</b><small>${esc(q.question)}</small></span><button class="rond" data-a="retirerQcm" data-v="${i}" aria-label="Retirer cette question">${ico('croix')}</button></div>`).join('')}</div>
        <button class="btn" data-a="annulerCours">Recommencer</button>`;
      return `${tete('Nourris la boule', '#/fiches')}${vivant()}
        <p class="chapo centre">Donne-lui ton cours. Elle repère les définitions et en fait des QCM, sans rien envoyer sur Internet.</p>
        <label class="depot">${ico('livre')}<b>Choisir un fichier</b><small>Word (.docx) ou texte (.txt)</small><input type="file" data-c="cours" accept=".docx,.txt,.md,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" class="invisible"></label>
        <form class="groupe" data-f="collerCours"><label class="champ">Ou colle ton cours<textarea name="texte" rows="7" required placeholder="Usufruit : droit d'utiliser un bien et d'en percevoir les revenus.&#10;Le dol est une manœuvre destinée à tromper…"></textarea></label><button class="btn plein">Fabriquer mes QCM</button></form>`;
    },

    async quiz() {
      const s = E.session;
      if (s && !s.fini) { if (s.type === 'quiz') return vueSerie(s); return VUES.examen(s.id); }
      if (s?.fini && s.type === 'quiz') return resultat(s);
      E.classe = Core.classe((await DB.lire('profil', {})).niveau); const groupes = mesMatieres();
      const erreurs = (await DB.all('progres')).filter((p) => p.dernier === false && question(p.qid)).length;
      return `${tete("S'entraîner")}
        <section class="groupe"><h2>Série de 10 questions</h2>
          <div class="liste"><button class="item phare" data-a="quiz" data-v="trajet"><span><b>Continuer le trajet</b><small>Uniquement des questions jamais vues</small></span>${ico('suite')}</button><button class="item" data-a="quiz" data-v=""><span><b>Mélange intelligent</b><small>Tes erreurs d'abord, puis du nouveau</small></span>${ico('suite')}</button>
          ${erreurs ? `<button class="item" data-a="quiz" data-v="erreurs"><span><b>Revoir mes erreurs</b><small>${pl(erreurs, 'question')} à corriger</small></span>${ico('suite')}</button>` : ''}
          </div></section>
        ${[E.classe ? `Ta classe : ${nomClasse()}` : 'Toutes les matières', 'Pour tout le monde', 'Les autres classes'].map((t, i) => (groupes[i].length ? `<section class="groupe"><h2>${t}</h2><div class="liste">${groupes[i].map((m) => `<button class="item" data-a="quiz" data-v="${m.id}"><span><b>${esc(m.nom)}</b><small>${pl(E.questions.filter((q) => q.matiere === m.id).length, 'notion')}</small></span>${ico('suite')}</button>`).join('')}</div></section>` : '')).join('')}
        <section class="groupe"><h2>Examens blancs chronométrés</h2><div class="liste">${await listeExamens()}</div></section>`;
    },
    async examen(id) {
      const x = E.examens.find((e) => e.id === id), s = E.session;
      if (!x) return tete('Examen introuvable', '#/quiz');
      if (s?.type === 'examen' && s.id === id) return s.fini ? resultat(s) : vueSerie(s);
      if (x.premium && !E.prem.premium) { location.replace('#/premium'); return ''; }
      return `${tete(x.titre, '#/quiz')}<div class="carte"><p>${esc(x.detail)}.</p><ul class="points">
        <li>${ico('chrono')}<span>${x.minutes} minutes pour ${x.nombre} questions</span></li><li>${ico('cible')}<span>Pas de correction pendant l'épreuve, tu peux revenir en arrière</span></li><li>${ico('livre')}<span>Correction détaillée à la fin</span></li></ul>
        <button class="btn plein large" data-a="lancerExamen" data-v="${x.id}">Commencer</button></div>`;
    },

    async methodo(id) {
      const at = E.ateliers.find((a) => a.id === id);
      if (!at) return `${tete('Méthodologie')}<p class="chapo">Tu rédiges étape par étape, puis tu compares avec une proposition de corrigé. Ton brouillon reste sur ton téléphone.</p>
        <div class="liste">${E.ateliers.map((a) => item('#/methodo/' + a.id, a.titre, `${a.etapes.length} étapes, environ ${a.duree}`)).join('')}</div>
        <section class="groupe"><h2>Les méthodes en fiche</h2><div class="liste">${E.fiches.filter((f) => f.matiere === 'methodo').map((f) => item('#/fiche/' + f.id, f.titre, f.resume)).join('')}</div></section>`;
      const br = Object.fromEntries((await DB.all('brouillons')).map((b) => [b.id, b.texte]));
      return `${tete(at.titre, '#/methodo')}<section class="carte"><h2>${esc(at.sujet.titre)}</h2><p>${esc(at.sujet.texte)}</p><a href="#/fiche/${at.fiche}">Relire la méthode</a></section>
        ${at.etapes.map((e, i) => `<section class="carte"><h2>${i + 1}. ${esc(e.titre)}</h2><p class="chapo">${esc(e.consigne)}</p>
          <textarea data-i="brouillon" data-v="${at.id}/${i}" aria-label="${esc(e.titre)}" placeholder="Ta réponse">${esc(br[`${at.id}/${i}`])}</textarea>
          <details><summary>Comparer avec le corrigé</summary><p class="modele">${esc(e.modele)}</p></details></section>`).join('')}
        <button class="btn" data-a="partagerCopie" data-v="${at.id}">${ico('partage')}Partager ma copie</button>`;
    },

    async lexique() {
      return `${tete('Lexique')}<input type="search" data-i="chercheMot" placeholder="Dol, pourvoi, nemo auditur…" aria-label="Chercher un mot" value="${esc(E.filtre.mot)}">
        <div class="puces">${puces('filtreMot', [['', 'Tout'], ['adages', 'Latin juridique'], ['grecs', 'Racines grecques'], ['termes', 'Termes'], ['anglais', 'Anglais'], ['dates', 'Dates']], E.filtre.sorte || '')}</div><div id="res">${resMots()}</div>`;
    },

    async notifs() {
      const n = await Core.notifs(), P = E.prem.premium, rel = await DB.lire('relais');
      const heures = (min, max, val, nom) => `<select data-c="heure" data-v="${nom}" aria-label="${nom === 'de' ? 'Début' : 'Fin'}">${[...Array(max - min + 1)].map((_, i) => `<option value="${min + i}" ${min + i === val ? 'selected' : ''}>${min + i} h</option>`).join('')}</select>`;
      return `${tete('Questions automatiques', '#/profil')}
        <section class="carte"><button class="bascule" role="switch" aria-checked="${n.actif}" data-a="activerNotifs"><span>Recevoir des questions</span><i></i></button>
          ${n.actif ? `<p class="chapo">${prochaineTexte(n)}</p><button class="btn plein" data-a="maintenant">M'envoyer une question maintenant</button>` : `<p class="chapo">Une question s'affiche sur ton écran verrouillé, tu réponds avec les boutons A ou B.</p>`}</section>
        <section class="groupe"><h2>Horaires</h2><div class="duo"><label class="champ">De${heures(5, 18, n.de, 'de')}</label><label class="champ">À${heures(Math.max(8, n.de + 3), 23, n.a, 'a')}</label></div></section>
        <section class="groupe"><div class="ligne"><h2 class="pousse">Fréquence</h2>${P ? '' : `<a class="jeton feu" href="#/premium">${ico('cadenas')}Premium</a>`}</div>
          <div class="puces libre">${puces('freq', [[30, '30 min'], [60, '1 h'], [120, '2 h']], P ? n.freq : 0)}</div>${P ? '' : `<p class="chapo petit">En gratuit : ${CONFIG.QUOTA_GRATUIT} questions par jour, réparties sur tes horaires.</p>`}</section>
        <section class="groupe"><h2>Matières ciblées</h2><div class="puces libre">${puces('cibler', [['', `Ma classe (${nomClasse()})`], ...mesMatieres().flat().map((m) => [m.id, m.nom])], P && n.matieres.length ? n.matieres : [''])}</div></section>
        <section class="groupe"><h2>État sur ce téléphone</h2><ul class="points">${diagnostic(rel).map(([ok, t]) => `<li class="${ok ? '' : 'non'}">${ico(ok ? 'ok' : 'croix')}<span>${t}</span></li>`).join('')}</ul></section>`;
    },

    async premium() {
      const id = await Core.appareil(), a = E.achat, p = E.prem;
      if (p.premium) return `${tete('Révision Intensive', '#/profil')}<section class="offre"><h2>Ton accès Premium est actif</h2><p>${p.vie ? 'Accès à vie.' : `Jusqu'au ${dateFr(p.expire)}.`}</p><a class="btn orange" href="#/notifs">Régler mes questions</a></section>
        ${p.vie ? '' : `<button class="btn" data-a="acheter">Prolonger sur WhatsApp</button>${champCode()}`}`;
      return `${tete('Révision Intensive', '#/')}
        ${p.expire ? `<p class="avis ko">Ton accès a pris fin le ${dateFr(p.expire)}. Ta progression est intacte.</p>` : ''}
        <section class="offre"><p class="prix">${CONFIG.PRIX_MENSUEL} FCFA</p><p>pour 30 jours</p><h2>${CONFIG.RELAIS_URL ? "Une question toutes les 30 minutes, sans ouvrir l'app." : 'Révise sans limite, à ton rythme.'}</h2><p>Environ ${Math.max(1, Math.round(CONFIG.PRIX_MENSUEL / 30))} FCFA par jour. Tu ne paies que si tu renouvelles.</p></section>
        <ul class="points"><li>${ico('cloche')}<span><b>Questions illimitées</b>, fabriquées à partir de ${E.questions.length} notions et questions, au lieu de ${CONFIG.QUOTA_GRATUIT} par jour</span></li><li>${ico('chrono')}<span><b>Ton rythme</b> : 30 min, 1 h ou 2 h</span></li><li>${ico('cible')}<span><b>Tes matières</b> : cible celle du prochain partiel</span></li><li>${ico('plume')}<span><b>Tous les examens blancs</b>, avec correction détaillée</span></li></ul>
        <section class="groupe"><h2>1. Choisis et paie</h2>
          <div class="duo" role="radiogroup" aria-label="Formule">${[['mois', '30 jours', `${CONFIG.PRIX_MENSUEL} FCFA`], ['vie', 'À vie', CONFIG.PRIX_VIE ? `${CONFIG.PRIX_VIE} FCFA` : 'Prix sur demande']].map(([v, t, d]) => `<button class="radio" role="radio" aria-checked="${a.formule === v}" data-a="formule" data-v="${v}">${t}<small>${d}</small></button>`).join('')}</div>
          <p>Envoie ${a.formule === 'vie' ? (CONFIG.PRIX_VIE ? `<b>${CONFIG.PRIX_VIE} FCFA</b>` : 'le montant convenu') : `<b>${CONFIG.PRIX_MENSUEL} FCFA</b>`} par <b>Wave</b> au numéro <b style="white-space:nowrap">${CONFIG.WAVE}</b>, puis demande ton code.</p>
          <button class="btn" data-a="copierwave">Copier le numéro Wave</button>
          <button class="btn orange large" data-a="acheter">Demander mon code sur WhatsApp</button>
          <p class="chapo petit">Ton identifiant <span class="code" style="font-size:1rem">${id.slice(0, 4)}-${id.slice(4)}</span> est déjà dans le message.</p></section>
        ${champCode('2. Active ton code')}`;
    },
    async activer(code) {
      const r = await Core.activer(decodeURIComponent(code || ''));
      if (r.premium) { await apresLicence(); toast('Premium activé'); location.replace('#/premium'); return ''; }
      return `${tete('Activation impossible', '#/premium')}<p class="avis ko">${esc(r.erreur)}</p><a class="btn" href="#/premium">Retour</a>`;
    },

    async profil() {
      const [st, p, id] = [await Core.stats(), await DB.lire('profil', {}), await Core.appareil()];
      const theme = document.documentElement.dataset.theme;
      return `${tete('Mon profil')}
        <section class="carte"><div class="chiffres"><div><b>${st.xp}</b><span>XP</span></div><div><b>${st.record}</b><span>record de série</span></div><div><b>${st.total ? Math.round(100 * st.justes / st.total) : 0} %</b><span>de réussite</span></div></div></section>
        <div class="liste">${item('#/notifs', 'Questions automatiques', 'Horaires, fréquence, matières')}${item('#/premium', E.prem.premium ? 'Premium actif' : 'Passer en Premium', E.prem.premium ? (E.prem.vie ? 'Accès à vie' : `Jusqu'au ${dateFr(E.prem.expire)}`) : `${CONFIG.PRIX_MENSUEL} FCFA pour 30 jours`)}${item('#/historique', 'Mon historique', pl(st.total, 'réponse'))}</div>
        <form class="groupe" data-f="profil"><label class="champ">Prénom<input type="text" name="prenom" maxlength="40" autocomplete="given-name" value="${esc(p.prenom)}"></label>
          <label class="champ">Niveau<select name="niveau">${['L1 Droit', 'L2 Droit', 'L3 Droit', 'Master', 'Concours'].map((n) => `<option ${n === p.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="btn">Enregistrer</button></form>
        <section class="groupe"><h2>Apparence</h2><div class="puces libre">${puces('theme', [['dark', 'Sombre'], ['light', 'Clair'], ['auto', 'Automatique']], theme)}</div></section>
        ${Clavier.tactile ? `<section class="carte"><button class="bascule" role="switch" aria-checked="${Clavier.actif()}" data-a="clavier"><span>Clavier en verre</span><i></i></button><p class="doux petit">Pour les recherches et les champs courts. Il propose des mots de droit.</p></section>` : ''}
        <section class="groupe"><h2>Changer de téléphone</h2><p class="chapo">Exporte ta progression, tes notes et ton accès Premium, puis importe le fichier sur le nouvel appareil.</p>
          <label class="champ">Mot de passe (facultatif)<input type="password" id="mdp" autocomplete="new-password" placeholder="Pour chiffrer le fichier"></label>
          <div class="rangee"><button class="btn" data-a="exporter">Exporter</button><label class="btn">Importer<input type="file" id="fichier" data-c="importer" accept=".json,application/json" hidden></label></div></section>
        ${bandeauInstall()}
        <p class="chapo petit">Identifiant de l'appareil : ${id.slice(0, 4)}-${id.slice(4)}. Tes données restent sur ce téléphone. Les contenus aident à réviser : vérifie toujours les textes en vigueur et ton cours. Développé par Othniel Atsin.</p>`;
    },
    async historique() {
      const r = (await DB.all('reponses')).sort((a, b) => b.le - a.le).slice(0, 100), ex = (await DB.all('examens')).sort((a, b) => b.le - a.le);
      return `${tete('Mon historique', '#/profil')}
        ${ex.length ? `<section class="groupe"><h2>Examens blancs</h2><div class="liste">${ex.map((e) => `<div class="item"><span><b>${esc(e.titre)}</b><small>${dateFr(e.le)}</small></span><b>${note20(e.justes, e.total)}/20</b></div>`).join('')}</div></section>` : ''}
        ${r.length ? `<section class="groupe"><h2>Dernières réponses</h2><div class="liste">${r.map((x) => { const q = question(x.qid); return q ? `<a class="item" href="#/flash/${x.qid}/${esc(x.id)}"><span><b>${esc(q.question)}</b><small>${dateFr(x.le)}${x.source === 'notification' ? ', depuis une notification' : ''}</small></span><small style="color:var(--${x.juste ? 'ok' : 'ko'})">${x.juste ? 'Juste' : 'Faux'}</small></a>` : ''; }).join('')}</div></section>` : `<div class="vide"><p>Tes réponses s'afficheront ici.</p><a class="btn plein" href="#/quiz">Faire une série</a></div>`}`;
    },
    async bienvenue() {
      document.body.classList.add('focus');
      return `<div class="ligne" style="padding-top:16px"><b style="font:500 1.3rem var(--titre)">Cortex</b></div>
        ${vivant()}
        ${saluts()}
        <h1 style="font-size:2.5rem">Révise ton droit depuis l'écran verrouillé</h1>
        <div class="qcm"><div class="demo"><div class="de"><img src="icons/icon-192.png" alt="">Cortex, maintenant</div><b>Un tribunal rend un arrêt ou un jugement ?</b><div class="duo"><button data-a="demo" data-v="0">Un arrêt</button><button data-a="demo" data-v="1">Un jugement</button></div></div><p id="demo">Essaie : c'est exactement ce que tu recevras dans la journée.</p></div>
        <form class="groupe" data-f="demarrer"><label class="champ">Ton prénom<input type="text" name="prenom" maxlength="40" autocomplete="given-name" required></label>
          <label class="champ">Ton niveau<select name="niveau"><option>L1 Droit</option><option>L2 Droit</option><option>L3 Droit</option><option>Master</option><option>Concours</option></select></label>
          <button class="btn plein large">Activer mes questions et commencer</button><button class="btn large" name="sans" value="1">Commencer sans notifications</button></form>
        <p class="chapo petit">Pas de compte. Ton prénom et tes scores restent sur ton téléphone.</p>`;
    },
  };

  /* ---------- Morceaux d'écran ---------- */
  const dateFr = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const note20 = (j, t) => (Math.round(j / t * 40) / 2).toLocaleString('fr-FR');
  const champCode = (titre = 'Activer un code') => `<form class="groupe" data-f="activerCode"><h2>${titre}</h2><textarea name="code" required rows="3" style="min-height:84px" placeholder="Colle ici le message reçu (DCI1.…)" aria-label="Code d'activation" autocapitalize="off" spellcheck="false"></textarea><button class="btn plein">Activer</button><p id="err" role="alert"></p></form>`;
  function prochaineTexte(n) {
    if (Core.quotaAtteint(n, E.prem.premium)) return `Tes ${CONFIG.QUOTA_GRATUIT} questions du jour sont parties. Suite demain, ou tout de suite en Premium.`;
    const d = new Date(n.prochaine), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `Prochaine question vers ${h}${Core.cleJour(d) === Core.cleJour() ? '' : ' demain'}.${E.prem.premium ? '' : ` ${n.jour === Core.cleJour() ? n.compte : 0} sur ${CONFIG.QUOTA_GRATUIT} reçues aujourd'hui.`}`;
  }
  const dans = (t) => { const m = Math.max(0, Math.ceil((t - Date.now()) / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
  /* Une lumière par question, chaque matière occupe un secteur du disque. */
  async function dessiner(anime) {
    const c = $('#neuro');
    if (!c) return;
    const prog = Object.fromEntries((await DB.all('progres')).map((p) => [p.qid, p])), css = getComputedStyle(document.documentElement), k = (n) => css.getPropertyValue(n).trim();
    const miennes = maClasse(), N = Orbe.nb = miennes.length, cote = c.clientWidth, d = Math.min(3, devicePixelRatio || 1), R = cote / 2;
    c.width = c.height = cote * d;
    const x = c.getContext('2d'); x.scale(d, d);
    const rang = Object.fromEntries(E.matieres.map((m, i) => [m.id, i]));
    const qs = [...miennes].sort((a, b) => rang[a.matiere] - rang[b.matiere]);
    const pts = Orbe.points(N);
    const couleurs = { vide: k('--point'), juste: k('--or'), sur: k('--lumiere'), faux: k('--ko') };
    const image = (t) => {
      x.clearRect(0, 0, cote, cote);
      pts.forEach((p, i) => {
        const v = prog[qs[i].id], avance = Math.max(0, Math.min(1, t * 1.6 - p.r * .6)), ray = p.r * (R - 6) * (.9 + .1 * avance);
        x.globalAlpha = avance; x.fillStyle = !v ? couleurs.vide : !v.dernier ? couleurs.faux : v.boite >= 3 ? couleurs.sur : couleurs.juste;
        x.shadowColor = couleurs.juste; x.shadowBlur = v?.dernier ? 6 * d : 0;
        x.beginPath(); x.arc(R + Math.cos(p.a - Math.PI / 2) * ray, R + Math.sin(p.a - Math.PI / 2) * ray, cote / 400 * (v ? 3.4 : 2.1), 0, 7); x.fill();
      });
    };
    if (!anime || matchMedia('(prefers-reduced-motion: reduce)').matches) return image(1);
    const t0 = performance.now(), pas = (t) => { const p = Math.min(1, (t - t0) / 700); if (!c.isConnected) return; image(p); if (p < 1) requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
  }
  function carteNotifs(n) {
    if (n.actif && permission() === 'granted') {
      const quota = Core.quotaAtteint(n, E.prem.premium);
      return `<a class="arrivee" href="#/notifs"><b ${quota ? '' : `id="eta" data-t="${n.prochaine}"`}>${quota ? `${CONFIG.QUOTA_GRATUIT}/${CONFIG.QUOTA_GRATUIT}` : dans(n.prochaine)}</b><span>${quota ? 'Questions du jour reçues. Suite demain, ou tout de suite en Premium' : 'avant ta prochaine question automatique'}</span>${ico('suite')}</a>`;
    }
    return `<section class="carte"><h2>Reçois tes questions toute seules</h2><p class="chapo">${CONFIG.QUOTA_GRATUIT} fois par jour, une question arrive et tu réponds sans ouvrir l'app.</p><button class="btn plein" data-a="activerNotifs">${ico('cloche')}Activer les questions</button></section>`;
  }
  function bandeauInstall() {
    if (installee()) return '';
    if (E.invite) return `<section class="carte"><h2>Installe Cortex</h2><p class="chapo">Les questions automatiques sont plus fiables une fois l'app installée.</p><button class="btn" data-a="installer">Installer sur mon téléphone</button></section>`;
    if (iOS) return `<section class="carte"><h2>Installe Cortex sur ton iPhone</h2><p class="chapo">Dans Safari, touche Partager puis « Sur l'écran d'accueil ». iOS n'autorise les notifications qu'après cette étape.</p></section>`;
    return '';
  }
  function diagnostic(rel) {
    const l = [[permission() === 'granted', permission() === 'granted' ? 'Notifications autorisées' : permission() === 'denied' ? "Notifications bloquées : ouvre les paramètres du navigateur, puis autorise ce site" : permission() === 'absente' ? "Notifications indisponibles : installe d'abord l'app sur l'écran d'accueil" : 'Notifications pas encore autorisées']];
    l.push(Core.boutonsPossibles() >= 2 ? [true, "Réponse directe depuis la notification"] : [false, 'Pas de boutons sur cet appareil : la question s\'ouvre en plein écran en un geste']);
    l.push([installee(), installee() ? 'App installée' : "App non installée : ajoute-la à l'écran d'accueil"]);
    if (CONFIG.RELAIS_URL) l.push([!!rel?.ok, rel?.ok ? "Questions reçues même quand l'app est fermée" : "Réveil à distance pas encore actif : ouvre l'app avec une connexion"]);
    else l.push([false, "App fermée : les questions peuvent arriver en retard. Laisse Cortex ouverte en arrière-plan"]);
    return l;
  }
  const surligner = (t, q) => { // compare sans accents, affiche avec
    if (!q) return esc(t);
    const i = simple(t).indexOf(simple(q));
    return i < 0 || simple(t).length !== t.length ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`;
  };
  function resFiches() {
    const q = simple((E.filtre.fiche || '').trim()), m = E.filtre.matiere || '';
    let l = m === 'moi' ? E.miennes : [...E.miennes, ...E.fiches];
    if (m === 'fav') l = l.filter((f) => E.fav.has(f.id)); else if (m && m !== 'moi') l = l.filter((f) => f.matiere === m);
    if (q) l = l.filter((f) => q.split(/\s+/).every((mot) => simple(JSON.stringify(f) + nomMatiere(f.matiere)).includes(mot)));
    if (l.length) return `<div class="liste">${l.map((f) => item('#/fiche/' + encodeURIComponent(f.id), f.titre, `${nomMatiere(f.matiere)}${f.niveau ? `, ${f.niveau}` : ', fiche perso'}`, E.fav.has(f.id) ? 'signet' : 'suite')).join('')}</div>`;
    return `<div class="vide"><p>${q ? 'Aucune fiche ne correspond. Essaie un autre mot.' : m === 'fav' ? 'Touche le signet en haut d\'une fiche pour la retrouver ici.' : 'Écris ta première fiche : elle restera sur ton téléphone.'}</p>${m === 'moi' && !q ? '<a class="btn plein" href="#/ecrire">Écrire une fiche</a>' : ''}</div>`;
  }
  function resMots() {
    const brut = (E.filtre.mot || '').trim(), q = simple(brut), s = E.filtre.sorte || '';
    const ok = (o) => !q || simple(Object.values(o).join(' ')).includes(q);
    const de = (n) => (!s || s === n ? E.lexique[n].filter(ok) : []), parNom = (l) => l.sort((a, b) => (!!q && simple(b.terme).startsWith(q) - simple(a.terme).startsWith(q)) || a.terme.localeCompare(b.terme, 'fr'));
    const ligne = (x) => `<div><dt>${surligner(x.terme, brut)}</dt><dd>${esc(x.definition)}${x.matiere && x.matiere !== 'vocabulaire' ? ` <small class="doux">${esc(nomMatiere(x.matiere))}</small>` : ''}</dd></div>`;
    const blocs = [
      ['Latin juridique', de('adages').sort((a, b) => a.latin.localeCompare(b.latin, 'fr')), (x) => `<div><dt lang="la">${surligner(x.latin, brut)}</dt><dd><em>${surligner(x.traduction, brut)}.</em> ${esc(x.explication)}</dd></div>`],
      ['Racines grecques', parNom(de('grecs')), (x) => `<div><dt>${surligner(x.terme, brut)}</dt><dd><em>${esc(x.racines)}.</em> ${esc(x.definition)}</dd></div>`],
      ['Termes', parNom(de('termes')), ligne], ['Anglais juridique', parNom(de('anglais')), ligne], ['Dates à connaître', de('dates'), ligne],
    ].filter((b) => b[1].length);
    if (!blocs.length) return `<div class="vide"><p>Rien pour « ${esc(brut)} ». Vérifie l'orthographe ou essaie un synonyme.</p></div>`;
    const max = s || q ? 1e4 : 12; // sans recherche ni filtre, on montre un aperçu de chaque partie
    const cle = { 'Latin juridique': 'adages', 'Racines grecques': 'grecs', Termes: 'termes', 'Anglais juridique': 'anglais', 'Dates à connaître': 'dates' };
    return `<div class="groupe">${blocs.map(([t, l, f]) => `<h2>${t} <small class="doux">${l.length}</small></h2><dl class="carte lexique">${l.slice(0, max).map(f).join('')}</dl>${l.length > max ? `<button class="btn" data-a="filtreMot" data-v="${cle[t]}">Tout voir (${l.length})</button>` : ''}`).join('')}</div>`;
  }
  async function listeExamens() {
    const res = await DB.all('examens');
    return E.examens.map((x) => { const best = Math.max(-1, ...res.filter((r) => r.examen === x.id).map((r) => r.justes / r.total));
      const bloque = x.premium && !E.prem.premium;
      return item(bloque ? '#/premium' : '#/examen/' + x.id, x.titre, `${x.nombre} questions, ${x.minutes} min${best >= 0 ? `. Meilleure note : ${note20(best, 1)}/20` : ''}${bloque ? '. Premium' : ''}`, bloque ? 'cadenas' : 'suite'); }).join('');
  }

  /* ---------- Séries et examens ---------- */
  const reste = (s) => { const r = Math.max(0, Math.ceil((s.fin - Date.now()) / 1000)); return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; };
  function vueSerie(s) {
    const it = s.items[s.i], ex = s.type === 'examen', der = s.i === s.items.length - 1;
    document.body.classList.add('focus');
    const bas = ex ? `<div class="rangee">${s.i ? '<button class="btn second" data-a="avant">Précédente</button>' : ''}<button class="btn" data-a="${der ? 'rendre' : 'apres'}">${der ? 'Rendre ma copie' : it.choix === null ? 'Passer' : 'Suivante'}</button></div>`
      : it.choix === null ? '' : `<button class="btn" data-a="apres">${der ? 'Voir mon score' : 'Question suivante'}</button>`;
    return `<div class="tete"><button class="rond" data-a="quitter" aria-label="Quitter">${ico('croix')}</button><h2 style="flex:1">${esc(s.titre)}</h2>${ex ? `<span class="jeton">${ico('chrono')}<span id="chrono">${reste(s)}</span></span>` : ''}</div>
      ${ex ? '' : vivant()}
      ${carteQuestion(it, { haut: `${s.i + 1} sur ${s.items.length}`, bas, examen: ex, jauge: 100 * (s.i + (it.choix !== null)) / s.items.length })}`;
  }
  function resultat(s) {
    const justes = s.items.filter((i) => i.choix === question(i.qid).bonne).length, t = s.items.length, r = justes / t;
    const defi = `🧠 J'ai eu ${note20(justes, t)}/20 à « ${s.titre} » sur Cortex. Tu fais mieux ? ${Core.lien('')}`;
    return `${tete(s.titre, '')}<section class="offre"><p class="prix">${note20(justes, t)}<small>/20</small></p><h2>${r >= .8 ? 'Très solide.' : r >= .5 ? 'La moyenne est là, consolide.' : 'Relis les rappels ci-dessous, puis recommence.'}</h2><p>${justes} sur ${t} de juste.</p></section>
      <div class="rangee"><button class="btn plein" data-a="refaire">${s.type === 'quiz' ? 'Nouvelle série' : 'Recommencer'}</button><a class="btn" target="_blank" rel="noopener" href="${esc(Core.lienWhatsApp(defi))}">Défier sur WhatsApp</a></div>
      <section class="groupe"><h2>Correction détaillée</h2>${s.items.map((i, k) => { const q = question(i.qid), ok = i.choix === q.bonne; return `<div class="carte"><h3>${k + 1}. ${esc(q.question)}</h3>${ok ? '' : `<p style="color:var(--ko)">${i.choix === null ? 'Sans réponse' : `Ta réponse : ${esc(q.options[i.choix])}`}</p>`}<p style="color:var(--ok);font-weight:650">${esc(q.options[q.bonne])}</p><p class="chapo">${esc(q.explication)}</p></div>`; }).join('')}</section>`;
  }
  async function rendreCopie() {
    const s = E.session;
    if (!s || s.fini) return;
    s.fini = true; // avant tout await : le chrono et le bouton ne rendent qu'une copie
    for (const i of s.items) if (i.choix !== null) await Core.repondre({ qid: i.qid, juste: i.choix === question(i.qid).bonne, source: 'examen' });
    await DB.put('examens', { id: 'e' + Date.now(), examen: s.id, titre: s.titre, le: Date.now(), total: s.items.length, justes: s.items.filter((i) => i.choix === question(i.qid).bonne).length });
    if (['examen', 'quiz'].includes(route()[0])) await afficher(); else toast('Temps écoulé : ta copie est rendue');
  }

  /* ---------- Notifications ---------- */
  async function activerNotifs() {
    if (permission() === 'absente') { toast(iOS ? "Ajoute d'abord Cortex à l'écran d'accueil" : 'Ce navigateur ne gère pas les notifications'); return false; }
    const p = await Notification.requestPermission();
    if (p !== 'granted') { toast(p === 'denied' ? 'Notifications bloquées dans les réglages du navigateur' : 'Autorisation non accordée'); return false; }
    await Core.regler({ actif: true });
    await brancher();
    return true;
  }
  async function premiereQuestion() {
    if (await DB.lire('premiere')) return;
    await DB.ecrire('premiere', true);
    await Core.notifier(await reg(), 'manuel');
    if (route()[0] === 'accueil') await afficher(true);
  }
  /* Branche tous les mécanismes de réveil disponibles sur cet appareil. */
  async function brancher() {
    const r = await reg(), n = await Core.notifs();
    if (!r) return;
    if (r.periodicSync) try {
      if (n.actif) await r.periodicSync.register('droitci-qcm', { minInterval: Core.intervalle(n, E.prem.premium) * Core.MIN });
      else await r.periodicSync.unregister('droitci-qcm');
    } catch { /* refusé tant que l'app n'est pas installée */ }
    await Core.synchroniserRelais(r);
  }
  async function apresLicence() {
    E.prem = await Core.licence();
    if ((await Core.notifs()).actif) { await Core.regler({}); brancher(); }
    entourage();
  }

  /* ---------- Sauvegarde ---------- */
  const PERSO = ['reponses', 'progres', 'favoris', 'notes', 'brouillons', 'mesfiches', 'examens'], CLES = ['profil', 'stats', 'notifs', 'licence', 'appareil', 'mesqcm'];
  async function cleDe(mdp, sel) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sel, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function exporter() {
    const d = { kv: {} };
    for (const m of PERSO) d[m] = await DB.all(m);
    for (const c of CLES) d.kv[c] = await DB.lire(c);
    let f = { format: 'droitci-sauvegarde', version: 1, le: new Date().toISOString() };
    const mdp = $('#mdp').value;
    if (mdp) {
      const sel = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const octets = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cleDe(mdp, sel), new TextEncoder().encode(JSON.stringify(d))));
      let txt = ''; for (let i = 0; i < octets.length; i += 8192) txt += String.fromCharCode(...octets.subarray(i, i + 8192));
      f = { ...f, sel: Core.b64.ecrire(sel), iv: Core.b64.ecrire(iv), chiffre: btoa(txt) };
    } else f.donnees = d;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(f)], { type: 'application/json' }));
    a.download = `cortex-${Core.cleJour()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    toast('Sauvegarde téléchargée');
  }
  async function importer(fichier) {
    let f, d;
    try { f = JSON.parse(await fichier.text()); } catch { return toast("Ce fichier n'est pas une sauvegarde Cortex"); }
    if (f?.format !== 'droitci-sauvegarde') return toast("Ce fichier n'est pas une sauvegarde Cortex");
    if (f.chiffre) {
      const mdp = $('#mdp').value;
      if (!mdp) return toast("Saisis d'abord le mot de passe, puis importe");
      try { d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: Core.b64.lire(f.iv) }, await cleDe(mdp, Core.b64.lire(f.sel)), Core.b64.lire(f.chiffre)))); } catch { return toast('Mot de passe incorrect'); }
    } else d = f.donnees;
    if (!d?.kv || !PERSO.every((m) => Array.isArray(d[m]))) return toast('Sauvegarde incomplète, rien n\'a été modifié');
    if (!confirm('Remplacer la progression de ce téléphone par celle du fichier ?')) return;
    try {
      await DB.tx(['kv', ...PERSO], 'readwrite', async (s) => {
        for (const m of PERSO) { s(m).clear(); for (const x of d[m]) s(m).put(x); }
        for (const c of CLES) if (d.kv[c]) s('kv').put({ cle: c, v: d.kv[c] });
      });
    } catch { return toast("Sauvegarde abîmée, rien n'a été modifié"); }
    // L'autorisation de notifier ne se transfère pas : il faut la redonner sur ce téléphone.
    if (permission() !== 'granted') await Core.regler({ actif: false });
    await DB.ecrire('empreinte', ''); await recharger(); // recharge aussi les QCM de ses cours
    await apresLicence(); await brancher();
    toast('Progression restaurée'); location.hash = '#/';
  }

  /* ---------- Actions ---------- */
  const partager = async (texte) => {
    if (navigator.share) try { await navigator.share({ text: texte }); return; } catch (e) { if (e.name === 'AbortError') return; }
    window.open(Core.lienWhatsApp(texte), '_blank', 'noopener');
  };
  async function recharger() { const q = await Core.chargerQuestions(); E.matieres = q.matieres; E.questions = q.questions; refaites.clear(); }
  const allerA = (h) => (location.hash === h ? afficher() : (location.hash = h));
  const ACTIONS = {
    async repondre(v, b) {
      const o = Number(v), r = route()[0], s = E.session, serie = (r === 'quiz' || r === 'examen') && s && !s.fini;
      const it = serie ? s.items[s.i] : E.flash, ex = serie && s.type === 'examen';
      if (ex) { it.choix = o; return afficher(true); }
      if (it.choix !== null) return;
      it.choix = o;
      const jeton = !serie && it.jeton && it.jeton !== 'lien' ? it.jeton : undefined;
      it.gain = (await Core.repondre({ qid: it.qid, juste: o === question(it.qid).bonne, source: serie ? 'quiz' : 'flash', jeton })).gain;
      if (o === question(it.qid).bonne) { it.combo = ++E.combo; it.bravo = BRAVOS[Math.floor(Math.random() * BRAVOS.length)]; } else E.combo = 0;
      humeur(it.combo ? 'juste' : 'faux', b);
      await afficher(true);
    },
    async flashSuivante() { const [q] = await Core.choisir([], 1, [E.flash.qid]); E.flash = poser(q); if (route()[0] === 'flash') { E.flash.jeton = 'lien'; location.replace('#/flash/' + q.id); } else afficher(true); },
    defi: (v) => window.open(Core.lienWhatsApp(Core.texteDefi(question(v))), '_blank', 'noopener'),
    async quiz(v) {
      let qs;
      if (v === 'trajet') { const vus = new Set((await DB.all('progres')).map((x) => x.qid)); qs = Core.melanger(maClasse().filter((q) => !vus.has(q.id))).slice(0, 10).map((q) => Moteur.varier(q, E.questions)); if (!qs.length) return ACTIONS.quiz(''); }
      else if (v === 'erreurs') { const p = await DB.all('progres'); qs = Core.melanger(p.filter((x) => x.dernier === false && question(x.qid))).slice(0, 10).map((x) => Moteur.varier(E.questions.find((q) => q.id === x.qid), E.questions)); }
      else qs = await Core.choisir(v ? [v] : [], 10);
      if (!qs.length) return toast('Plus aucune erreur à revoir');
      E.session = { type: 'quiz', id: v, titre: v === 'trajet' ? 'Trajet' : v === 'erreurs' ? 'Mes erreurs' : v ? nomMatiere(v) : 'Mélange intelligent', items: Core.melanger(qs).map(poser), i: 0 };
      allerA('#/quiz');
    },
    lancerExamen(v) {
      const x = E.examens.find((e) => e.id === v);
      if (x.premium && !E.prem.premium) return allerA('#/premium');
      const qs = Core.melanger(E.questions.filter((q) => !x.matieres.length || x.matieres.includes(q.matiere))).slice(0, x.nombre).map((q) => Moteur.varier(q, E.questions));
      E.session = { type: 'examen', id: v, titre: x.titre, items: qs.map(poser), i: 0, fin: Date.now() + x.minutes * 60000 };
      afficher();
    },
    async apres() { const s = E.session; if (s.i < s.items.length - 1) s.i++; else s.fini = true; await afficher(!s.fini); },
    async avant() { E.session.i--; await afficher(true); },
    rendre() { const v = E.session.items.filter((i) => i.choix === null).length; if (!v || confirm(`${pl(v, 'question')} sans réponse. Rendre quand même ?`)) return rendreCopie(); },
    quitter() { const s = E.session; if (s.type === 'examen' && !confirm('Abandonner cet examen ? Tes réponses seront perdues.')) return; E.session = null; allerA('#/quiz'); },
    refaire() { const s = E.session; E.session = null; if (s.type === 'quiz') return ACTIONS.quiz(s.id); afficher(); },
    async activerNotifs() {
      const n = await Core.notifs();
      if (n.actif && permission() === 'granted') { await Core.regler({ actif: false }); await brancher(); toast('Questions automatiques coupées'); }
      else if (await activerNotifs()) { toast('Questions activées'); await premiereQuestion(); }
      afficher(true);
    },
    async maintenant() {
      const etat = await Core.notifier(await reg(), 'manuel');
      if (etat === 'quota') { toast(`Tes ${CONFIG.QUOTA_GRATUIT} questions gratuites du jour sont parties`); return allerA('#/premium'); }
      toast('Regarde tes notifications'); afficher(true);
    },
    async freq(v) { if (!E.prem.premium) return allerA('#/premium'); await Core.regler({ freq: Number(v) }); brancher(); afficher(true); },
    async cibler(v) {
      if (!E.prem.premium) return allerA('#/premium');
      const m = (await Core.notifs()).matieres;
      await Core.regler({ matieres: !v ? [] : m.includes(v) ? m.filter((x) => x !== v) : [...m, v] }); afficher(true);
    },
    filtreFiche(v) { E.filtre.matiere = v; afficher(true); },
    filtreMot(v) { E.filtre.sorte = v; afficher(true); },
    async favori(v) { if (await DB.get('favoris', v)) await DB.del('favoris', v); else { await DB.put('favoris', { id: v, le: Date.now() }); toast('Ajoutée à tes favoris'); } afficher(true); },
    async partagerFiche(v) {
      const p = await DB.get('mesfiches', v), f = p || E.fiches.find((x) => x.id === v);
      partager(p ? `${f.titre}\n\n${f.texte}\n\n${Core.lien('')}` : `📘 ${f.titre}\n${f.retenir.replace(/\*/g, '')}\n\nLa fiche complète : ${Core.lien('#/fiche/' + f.id)}`);
    },
    async supprimerFiche(v) { if (!confirm('Supprimer cette fiche définitivement ?')) return; await DB.del('mesfiches', v); await DB.del('favoris', v); if (v[0] === 'c') { const l = (await DB.lire('mesqcm')) || [], id = v.slice(1); for (const q of l) if (q.cours === id) await DB.del('questions', q.id); await DB.ecrire('mesqcm', l.filter((q) => q.cours !== id)); await recharger(); } allerA('#/fiches'); },
    async partagerCopie(v) {
      const at = E.ateliers.find((a) => a.id === v), br = Object.fromEntries((await DB.all('brouillons')).map((b) => [b.id, b.texte]));
      const t = at.etapes.map((e, i) => [e.titre, br[`${v}/${i}`]]).filter((x) => x[1]?.trim()).map((x) => `${x[0]}\n${x[1]}`).join('\n\n');
      if (!t) return toast("Écris d'abord une étape"); partager(`${at.titre} : ${at.sujet.titre}\n\n${t}`);
    },
    formule(v) { E.achat.formule = v; afficher(true); }, async copierwave() { try { await navigator.clipboard.writeText(CONFIG.WAVE.replace(/\D/g, '')); toast('Numéro Wave copié'); } catch { toast(`Numéro Wave : ${CONFIG.WAVE}`); } },
    async acheter() {
      const id = await Core.appareil(), p = await DB.lire('profil', {}), vie = E.achat.formule === 'vie';
      const t = `Bonjour${p.prenom ? `, c'est ${p.prenom}` : ''}. Je veux Cortex Premium ${vie ? 'à vie' : 'pour 30 jours'}${vie && !CONFIG.PRIX_VIE ? ' (quel est le prix ?)' : ` (${vie ? CONFIG.PRIX_VIE : CONFIG.PRIX_MENSUEL} FCFA)`}. Je paie par Wave.\nMon identifiant : ${id.slice(0, 4)}-${id.slice(4)}`;
      window.open(Core.lienWhatsApp(t, CONFIG.WHATSAPP.replace(/\D/g, '')), '_blank', 'noopener');
    },
    theme(v) { localStorage.setItem('droitci_theme', v); document.documentElement.dataset.theme = v; afficher(true); },
    exporter,
    async installer() { E.invite.prompt(); await E.invite.userChoice; E.invite = null; afficher(true); },
    retirerQcm(v) { E.cours.qs.splice(+v, 1); if (!E.cours.qs.length) E.cours = null; afficher(true); },
    annulerCours() { E.cours = null; afficher(); },
    clavier(v, b) { const oui = b.getAttribute('aria-checked') !== 'true'; Clavier.regler(oui); b.setAttribute('aria-checked', oui); },
    orbe() { if (Orbe.calme) return; Orbe.eclater(); const [t, n] = Bienvenue.hasard(); toast(`${t} (${n})`); },
    demo(v, b) { humeur(v === '1' ? 'juste' : 'faux', b); $('#demo').innerHTML = v === '1' ? '<b>Exact ! +10 XP.</b> Un tribunal rend un jugement, une cour rend un arrêt.' : '<b>Raté !</b> Un tribunal rend un jugement. L\'arrêt vient d\'une cour.'; },
  };
  const FORMULAIRES = {
    collerCours: (d) => avaler(d.texte, 'Mon cours'),
    async garderCours(d) {
      const c = E.cours, titre = d.titre.trim(); if (!c) return;
      for (const q of c.qs) q.explication = q.explication.replace(/Tiré de ton cours « .* »\.$/, () => `Tiré de ton cours « ${titre} ».`);
      await DB.put('mesfiches', { id: 'c' + c.id, titre, matiere: 'moi', texte: c.texte.slice(0, 200000), le: Date.now() });
      await DB.ecrire('mesqcm', [...((await DB.lire('mesqcm')) || []), ...c.qs]); await recharger(); E.cours = null; toast(`${pl(c.qs.length, 'question')} dans « Mes cours »`); location.hash = '#/fiche/c' + c.id;
    },
    async demarrer(d, f, bouton) {
      await DB.ecrire('profil', { prenom: d.prenom.trim(), niveau: d.niveau });
      navigator.storage?.persist?.(); // demande au navigateur de ne pas effacer la base
      const active = bouton?.name !== 'sans' && await activerNotifs();
      allerA(E.apresAccueil || '#/'); // d'abord entrer dans l'app : une notification refusée ne doit pas bloquer
      if (active) await premiereQuestion();
    },
    async profil(d) { await DB.ecrire('profil', { ...(await DB.lire('profil', {})), prenom: d.prenom.trim(), niveau: d.niveau }); E.classe = Core.classe(d.niveau); toast('Profil enregistré'); },
    async enregistrerFiche(d, f) { const id = f.dataset.v || 'p' + Date.now(); await DB.put('mesfiches', { id, titre: d.titre.trim(), matiere: d.matiere, texte: d.texte, le: Date.now() }); location.replace('#/fiche/' + id); },
    async activerCode(d) {
      const r = await Core.activer(d.code);
      if (!r.premium) { const e = $('#err'); e.className = 'avis ko'; e.textContent = r.erreur; return; }
      await apresLicence(); toast('Premium activé. Bonne révision !'); afficher();
    },
  };
  const attente = {};
  const noter = (magasin, id, texte) => { clearTimeout(attente[id]?.t); const f = () => { delete attente[id]; return texte.trim() ? DB.put(magasin, { id, texte, le: Date.now() }) : DB.del(magasin, id); }; attente[id] = { t: setTimeout(f, 400), f }; };
  const viderAttente = () => Promise.all(Object.values(attente).map((a) => { clearTimeout(a.t); return a.f(); }));
  const SAISIES = {
    chercheFiche(e) { E.filtre.fiche = e.value; $('#res').innerHTML = resFiches(); },
    chercheMot(e) { E.filtre.mot = e.value; $('#res').innerHTML = resMots(); },
    note: (e) => noter('notes', e.dataset.v, e.value), brouillon: (e) => noter('brouillons', e.dataset.v, e.value),
  };
  const CHANGEMENTS = {
    async heure(e) { const n = await Core.notifs(); n[e.dataset.v] = Number(e.value); await Core.regler({ de: n.de, a: Math.max(n.a, n.de + 3) }); brancher(); afficher(true); },
    async cours(e) { const f = e.files[0]; e.value = ''; if (!f) return; let t; try { t = await Cours.lire(f); } catch (x) { return toast(x.message); } await avaler(t, f.name.replace(/\.\w+$/, '')); },
    async importer(e) { const f = e.files[0]; e.value = ''; if (f) await importer(f); },
  };

  /* ---------- Navigation ---------- */
  const route = () => { const [v, ...p] = location.hash.replace(/^#\/?/, '').split('/'); return [v || 'accueil', ...p.map((x) => { try { return decodeURIComponent(x); } catch { return x; } })]; };
  const ONGLETS = [['', 'Accueil', 'accueil', ['accueil']], ['fiches', 'Fiches', 'livre', ['fiches', 'fiche', 'ecrire']], ['quiz', "S'entraîner", 'cible', ['quiz', 'examen']], ['methodo', 'Méthodo', 'plume', ['methodo']], ['lexique', 'Lexique', 'loupe', ['lexique']]];
  async function entourage() {
    const st = await Core.stats(), v = route()[0];
    $('#haut').innerHTML = `<a class="marque" href="#/"><img src="icons/logo.svg" alt="">Cortex</a>${st.serie ? `<a class="jeton feu" href="#/historique" aria-label="Série de ${pl(st.serie, 'jour')}">${ico('feu')}${st.serie}</a>` : ''}${E.prem.premium ? '' : `<a class="jeton" href="#/premium">${ico('etoile')}Premium</a>`}<a class="rond" href="#/profil" aria-label="Mon profil">${ico('profil')}</a><span class="barre" aria-hidden="true"><i style="width:${Math.min(100, 100 * (st.jours[Core.cleJour()] || 0) / Math.ceil(E.questions.length / 7))}%"></i></span>`;
    $('#bas').innerHTML = ONGLETS.map(([h, t, i, vs]) => `<a href="#/${h}" ${vs.includes(v) ? 'aria-current="page"' : ''}>${ico(i)}${t}</a>`).join('');
  }
  let tour = 0;
  /* sobre = même écran mis à jour : ni animation, ni retour en haut */
  async function afficher(sobre = false) {
    const moi = ++tour;
    await viderAttente();
    let [v, ...p] = route();
    // Un ami qui ouvre un défi répond tout de suite ; l'inscription vient après.
    if (!(await DB.lire('profil')) && !['flash', 'activer'].includes(v)) { if (v !== 'accueil' && v !== 'bienvenue') E.apresAccueil = location.hash; v = 'bienvenue'; }
    document.body.classList.remove('focus', 'double'); $('#vue').classList.remove('plein-ecran');
    const html = await (Object.hasOwn(VUES, v) ? VUES[v] : VUES.accueil)(...p);
    if (moi !== tour || !html) return;
    const vue = $('#vue');
    vue.innerHTML = html;
    if (sobre !== true) { scrollTo(0, 0); vue.classList.remove('entre'); void vue.offsetWidth; vue.classList.add('entre'); vue.focus({ preventScroll: true }); }
    Orbe.placer(); entourage(); dessiner(sobre !== true);
  }
  const proteger = (p) => Promise.resolve(p).catch((e) => { console.error(e); toast("Quelque chose n'a pas marché. Réessaie."); });
  addEventListener('hashchange', () => { if (E.session?.fini) E.session = null; proteger(afficher()); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { e.preventDefault(); proteger((async () => ACTIONS[b.dataset.a](b.dataset.v, b))()); } });
  document.addEventListener('submit', (e) => { const f = e.target; if (!f.dataset.f) return; e.preventDefault(); proteger(FORMULAIRES[f.dataset.f](Object.fromEntries(new FormData(f)), f, e.submitter)); });
  document.addEventListener('input', (e) => SAISIES[e.target.dataset?.i]?.(e.target));
  document.addEventListener('change', (e) => { const f = CHANGEMENTS[e.target.dataset?.c]; if (f) proteger(f(e.target)); });
  let largeur = innerWidth; addEventListener('resize', () => { if (innerWidth !== largeur) { largeur = innerWidth; dessiner(); } });
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); E.invite = e; if (['accueil', 'profil'].includes(route()[0])) afficher(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) viderAttente(); });

  /* ---------- Démarrage ---------- */
  async function reprendreAncienneVersion() { // fiches enregistrées par la première version de Cortex
    if (await DB.lire('ancienne')) return; // même origine que l'ancien site : on copie une fois, sans rien lui retirer
    let l; try { l = JSON.parse(localStorage.getItem('droitci_submissions') || '[]'); } catch { l = []; }
    for (const x of l) await DB.put('mesfiches', { id: 'p' + x.id, titre: x.title, matiere: { 'Introduction au droit': 'intro', 'Droit civil': 'personnes', 'Histoire du droit': 'histoire', 'Droit constitutionnel': 'consti', 'Relations internationales': 'ri', 'Anglais juridique': 'anglais' }[x.subject] || 'methodo', texte: x.content || `Fichier : ${x.fileName}`, le: x.id });
    await DB.ecrire('ancienne', 1);
  }
  async function battre() { // minuteur local, tant que l'app vit (premier plan ou arrière-plan)
    const s = E.session;
    if (s?.type === 'examen' && !s.fini) { const c = $('#chrono'); if (c) c.textContent = reste(s); if (Date.now() >= s.fin) await rendreCopie(); }
    const eta = $('#eta'); if (eta && eta.textContent !== dans(+eta.dataset.t)) eta.textContent = dans(+eta.dataset.t);
    if (Date.now() - (battre.t || 0) > 15000) { battre.t = Date.now(); const r = await reg(); if (r?.active && await Core.tic(r) === 'envoyee' && ['accueil', 'notifs'].includes(route()[0]) && !document.hidden) { humeur('question'); afficher(true); } }
  }
  async function demarrer() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch((e) => console.error('Service Worker', e));
      navigator.serviceWorker.addEventListener('message', (e) => {
        if (e.data?.type === 'aller') allerA(e.data.hash);
        if (e.data?.type === 'maj' && ['accueil', 'historique', 'profil'].includes(route()[0])) afficher(true);
      });
    }
    const json = (f) => fetch(`data/${f}.json`).then((r) => r.json());
    const [q, f, a, l, x] = await Promise.all([Core.chargerQuestions(), json('fiches'), json('ateliers'), json('lexique'), json('examens')]);
    Object.assign(E, { classe: Core.classe((await DB.lire('profil', {})).niveau), matieres: q.matieres, questions: q.questions, fiches: f.fiches, ateliers: a.ateliers, lexique: l, examens: x.examens, prem: await Core.licence() });
    Clavier.mots = l.termes.map((t) => t.terme);
    await reprendreAncienneVersion();
    // Question en retard à l'ouverture : on la décale de 2 min pour ne pas notifier quelqu'un qui est déjà là.
    if ((await Core.notifs()).actif) await DB.modifier('notifs', {}, (n) => { if (n.prochaine < Date.now()) n.prochaine = Date.now() + 2 * Core.MIN; return n; });
    await afficher();
    setInterval(() => battre().catch(console.error), 1000);
    if (await DB.lire('profil')) brancher().catch(console.error);
  }
  demarrer().catch((e) => { console.error(e); $('#vue').innerHTML = `<div class="vide"><h1>Cortex n'a pas pu démarrer</h1><p>Vérifie ta connexion puis recharge la page. En navigation privée, le stockage local peut être bloqué.</p><button class="btn plein" onclick="location.reload()">Recharger</button></div>`; });
})();
