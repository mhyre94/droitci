// node tests/app.test.cjs [chemin/cle-licences-SECRET.json] : parcours complet dans Chromium.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const racine = path.join(__dirname, '..'), CLE = process.argv[2], CAP = process.env.CAPTURES;
const types = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2' };
const serveur = http.createServer((q, r) => { // même sous-dossier que GitHub Pages
  let f = decodeURIComponent(q.url.split('?')[0]).replace(/^\/cortex/, ''); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(path.join(racine, f), (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': types[f.split('.').pop()] || 'text/plain' }); r.end(d); });
});
(async () => {
  await new Promise((ok) => serveur.listen(0, ok));
  const base = `http://localhost:${serveur.address().port}/cortex/`;
  const b = await chromium.launch({ channel: 'chromium' });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['notifications'], deviceScaleFactor: CAP ? 2 : 1, colorScheme: 'light', locale: 'fr-FR' });
  await ctx.addInitScript(() => { window.confirm = () => true; window.open = (u) => { window.__ouvert = u; }; });
  ctx.setDefaultTimeout(6000);
  const p = await ctx.newPage(), erreurs = [];
  p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  globalThis.__e = erreurs;
  const cap = (n, full) => CAP && p.waitForTimeout(300).then(() => p.screenshot({ path: `${CAP}/${n}.png`, fullPage: !!full }));
  const aller = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
  const ok = (n) => console.log('ok  ' + n);

  await p.goto(base); await p.waitForSelector('#ouverture.joue'); await p.waitForSelector('[data-f=demarrer]'); await p.waitForSelector('#ouverture', { state: 'detached', timeout: 9000 });
  assert.ok(await p.evaluate(() => new Set(Bienvenue.SALUTS.map((x) => x[1])).size > 20)); await p.waitForSelector('#vue .vivant .orbe');
  await p.reload(); await p.waitForSelector('[data-f=demarrer]'); assert.equal(await p.locator('#ouverture').count(), 0); ok("animation d'ouverture : une fois par lancement, puis disparaît"); await cap('01-bienvenue');
  await p.click('[data-a=demo][data-v="1"]'); assert.match(await p.textContent('#demo'), /Exact/);
  await p.fill('[name=prenom]', 'Awa <b>'); await p.click('text=Activer mes questions et commencer');
  await p.waitForSelector('text=Salut Awa <b>'); ok('inscription (et échappement HTML)');

  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  const affichees = () => sw.evaluate(async () => (await registration.getNotifications()).map((n) => ({ title: n.title, body: n.body, actions: n.actions.map((a) => a.action), data: n.data })));
  // Playwright ne peut pas toucher une vraie notification : on déclenche l'événement que Chrome envoie.
  const toucher = (action) => sw.evaluate(async (action) => {
    const [n] = await registration.getNotifications(); let fin;
    WindowClient.prototype.focus = async function () { return this; }; // exige un vrai toucher
    const e = new Event('notificationclick'); Object.assign(e, { notification: n, action }); e.waitUntil = (x) => { fin = x; };
    self.dispatchEvent(e); await fin;
  }, action);
  const lire = (k) => sw.evaluate((k) => DB.lire(k), k);
  const push = () => sw.evaluate(async () => { let f; const e = new Event('push'); e.waitUntil = (x) => { f = x; }; self.dispatchEvent(e); await f; });

  let n; for (let i = 0; i < 40 && !n; i++) { [n] = await affichees(); await p.waitForTimeout(100); } assert.deepEqual(n.actions, ['A', 'B']); assert.match(n.body, /\nA\. .+\nB\. /); ok('notification avec boutons A et B');
  const bonne = async (n) => { const q = await sw.evaluate((id) => Core.question(id), n.data.qid); return n.data.choix.A === q.bonne ? 'A' : 'B'; };
  let L = await bonne(n); await toucher(L);
  let st = await lire('stats'); assert.equal(st.xp, 10); assert.equal(st.serie, 1);
  [n] = await affichees(); assert.equal(n.title, '✅ Exact ! +10 XP | Série : 1 jour'); ok('bonne réponse sans ouvrir l\'app');
  await push(); [n] = await affichees(); L = await bonne(n); const jeton = n.data.jeton, qid = n.data.qid;
  await toucher(L === 'A' ? 'B' : 'A'); [n] = await affichees(); assert.equal(n.title, `❌ Raté ! La bonne réponse était ${L}`); ok('mauvaise réponse et correction');
  await toucher(''); await p.waitForFunction((x) => location.hash.includes(x), jeton); await p.waitForSelector('.verdict'); await cap('02-rappel');
  assert.equal((await lire('stats')).total, 2); ok('toucher le corps ouvre le rappel, sans compter deux fois');
  await push(); [n] = await affichees(); await toucher(await bonne(n)); [n] = await affichees(); assert.ok(n.actions.includes('premium'));
  await push(); [n] = await affichees(); assert.match(n.title, /3 questions du jour/); assert.equal((await lire('notifs')).compte, 3); ok('quota gratuit : 3 par jour, puis offre Premium');

  // Minuteur local
  const tic = () => sw.evaluate(() => Core.tic(registration));
  assert.equal(await tic(), 'trop-tot');
  await sw.evaluate(() => DB.modifier('notifs', {}, (n) => ({ ...n, prochaine: 1, compte: 0 }))); 
  const deux = await sw.evaluate(() => Promise.all([Core.tic(registration), Core.tic(registration)])); assert.deepEqual(deux.sort(), ['envoyee', 'trop-tot']); ok('minuteur : une seule notification même si page et SW se déclenchent ensemble');
  const plan = await sw.evaluate(() => { const n = { de: 8, a: 21, freq: 30 }, h = (x) => new Date(2026, 0, 5, x).getTime(), r = (t, pr) => { const d = new Date(Core.calculerProchaine(n, pr, t)); return `${d.getDate()} ${d.getHours()}:${d.getMinutes()}`; }; return [r(h(10), true), r(h(20.9) + 59 * 6e4, true), r(h(3), false)]; });
  assert.deepEqual(plan, ['5 10:30', '6 8:15', '5 10:10']); ok('horaires respectés, nuit comprise');

  // Relais : seules les données d'horaire partent, et l'arrêt désabonne
  const envois = await sw.evaluate(async () => {
    const l = [], vrai = self.fetch; let abo = null; CONFIG.RELAIS_URL = 'https://relais.test/';
    self.fetch = async (u, o) => { l.push([u, JSON.parse(o.body)]); return new Response('ok'); };
    const reg = { pushManager: { getSubscription: async () => abo, subscribe: async () => (abo = { endpoint: 'https://fcm.googleapis.com/x', unsubscribe: async () => { abo = null; } }) } };
    await Core.synchroniserRelais(reg); await Core.synchroniserRelais(reg);
    const n = await DB.lire('notifs'); await DB.ecrire('notifs', { ...n, actif: false }); await Core.synchroniserRelais(reg);
    await DB.ecrire('notifs', n); self.fetch = vrai; CONFIG.RELAIS_URL = ''; return l;
  });
  assert.deepEqual(envois.map((e) => e[0].split('/').pop()), ['abonner', 'desabonner']);
  assert.deepEqual(Object.keys(envois[0][1]), ['endpoint', 'intervalle', 'de', 'a', 'fuseau']); assert.equal(envois[0][1].intervalle, 260); ok('relais : abonnement minimal, puis désabonnement');

  // Série : hier puis aujourd'hui, et rupture
  const serie = (j) => sw.evaluate(async (j) => { const d = new Date(); d.setDate(d.getDate() - j); await DB.modifier('stats', {}, (s) => ({ ...s, serie: 4, dernierJour: Core.cleJour(d) })); return (await Core.repondre({ qid: 'intro-01', juste: true, source: 'x' })).stats.serie; }, j);
  assert.equal(await serie(1), 5); assert.equal(await serie(2), 1); ok('série de jours');

  // Écrans
  await aller('#/'); await cap('03-accueil', true);
  await p.click('.qcm .opt >> nth=0'); await p.waitForSelector('.verdict'); await cap('04-reponse');
  for (const [h, t] of [['#/', 'Étape 1 sur 7'], ['#/fiches', 'Révision express'], ['#/methodo', 'Méthodologie'], ['#/methodo/cas-pratique', 'Yao'], ['#/lexique', 'Racines grecques'], ['#/quiz', 'Examens blancs'], ['#/notifs', 'Horaires'], ['#/premium', '500 FCFA'], ['#/profil', 'Changer de téléphone'], ['#/historique', 'Dernières réponses'], ['#/ecrire', 'Contenu'], ['#/fiche/mariage', 'Régimes matrimoniaux']]) {
    await aller(h); assert.ok((await p.textContent('#vue')).includes(t), h);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'débordement ' + h);
    await p.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth), null, { timeout: 5000 });
    await cap('1-' + h.replace(/\W+/g, '-'), h === '#/premium' || h === '#/notifs');
  } ok('tous les écrans, sans débordement à 390 px');
  await p.fill('[data-i=note]', 'Note du prof'); await aller('#/lexique'); await p.fill('[data-i=chercheMot]', 'émancipation'); assert.match(await p.textContent('#res'), /capacité d'un majeur/);
  await p.fill('[data-i=chercheMot]', 'emancipation'); assert.match(await p.textContent('#res'), /Émancipation/); ok('recherche sans accents');
  await aller('#/fiche/mariage'); assert.equal(await p.inputValue('[data-i=note]'), 'Note du prof'); await p.click('[data-a=favori]'); await p.waitForSelector('[data-a=favori][aria-pressed=true]'); ok('notes et favoris');

  // Trajet : ne propose que des questions jamais vues
  const avant = new Set((await sw.evaluate(() => DB.all('progres'))).map((x) => x.qid));
  await aller('#/'); await p.click('[data-a=quiz][data-v=trajet]'); await p.waitForSelector('text=1 sur 10');
  await p.click('.opt >> nth=0'); await p.waitForSelector('.verdict'); const apres = (await sw.evaluate(() => DB.all('progres'))).map((x) => x.qid);
  assert.equal(apres.filter((x) => !avant.has(x)).length, 1); await p.click('[data-a=quitter]'); ok('trajet de la semaine');

  // Examen
  await aller('#/examen/marathon'); await p.waitForFunction(() => location.hash === '#/premium'); ok('examen Premium verrouillé');
  await aller('#/examen/decouverte'); await p.click('text=Commencer'); await p.waitForSelector('#chrono'); await cap('05-examen');
  for (let i = 0; i < 10; i++) { await p.click('.opt >> nth=1'); await p.waitForTimeout(40); await p.click(i < 9 ? '[data-a=apres]' : '[data-a=rendre]'); await p.waitForTimeout(40); }
  await p.waitForSelector('text=Correction détaillée'); await cap('06-correction'); assert.equal((await sw.evaluate(() => DB.all('examens'))).length, 1); ok('examen chronométré et corrigé');

  // WhatsApp
  await aller('#/premium'); await p.waitForSelector('text=05 02 35 73 12'); assert.equal(await p.locator('text=Orange Money').count(), 0); await p.click('text=Demander mon code'); await p.waitForFunction(() => window.__ouvert);
  const id = await sw.evaluate(() => Core.appareil());
  assert.match(await p.evaluate(() => window.__ouvert), /^https:\/\/wa\.me\/225\d{10}\?text=/);
  assert.ok(decodeURIComponent(await p.evaluate(() => window.__ouvert)).includes(`${id.slice(0, 4)}-${id.slice(4)}`)); ok('demande de code pré-remplie');
  await p.fill('[name=code]', 'DCI1.' + 'A'.repeat(90)); await p.click('text="Activer"'); await p.waitForSelector('#err.avis'); ok('faux code refusé');

  if (CLE) {
    const ad = await ctx.newPage(); ad.on('pageerror', (e) => erreurs.push('admin ' + e.message));
    await ad.goto(base + 'admin/'); await ad.setInputFiles('#cle', CLE); await ad.waitForSelector('#gen:not([hidden])');
    const creer = async (x, j) => { await ad.fill('[name=id]', x); await ad.selectOption('[name=jours]', j); await ad.click('text=Créer le code'); await ad.waitForSelector('#res:not([hidden])'); return ad.inputValue('#texte'); };
    const autre = await creer('Bonjour, c\'est Awa. Mon identifiant : ABCD-EFGH', '30');
    const msg = await creer(`Bonjour. Mon identifiant : ${id.slice(0, 4)}-${id.slice(4)}`, '30');
    if (CAP) await ad.screenshot({ path: CAP + '/07-admin.png' }); await ad.close();
    await p.fill('[name=code]', autre); await p.click('text="Activer"'); await p.waitForSelector('text=ne correspond pas à cet appareil'); ok('code d\'un ami refusé');
    await p.fill('[name=code]', msg); await p.click('text="Activer"'); await p.waitForSelector('text=Ton accès Premium est actif'); ok('message collé en entier : Premium activé');
    await sw.evaluate(() => DB.ecrire('licence', {})); await p.goto('about:blank'); await p.goto(msg.match(/http\S+/)[0]); await p.waitForSelector('text=Ton accès Premium est actif'); ok('activation par lien en 1 clic');
    await aller('#/notifs'); await p.click('[data-a=freq][data-v="30"]'); await p.click('[data-a=cibler][data-v=consti]'); await p.waitForSelector('[data-a=cibler][data-v=consti][aria-pressed=true]');
    for (let i = 0; i < 6; i++) { await push(); [n] = await affichees(); assert.match(n.title, /constitutionnel/); }
    await toucher(await bonne(n)); [n] = await affichees(); assert.ok(n.actions.includes('suivante')); await toucher('suivante'); assert.deepEqual((await affichees())[0].actions, ['A', 'B']); ok('Premium : illimité, matière ciblée, question suivante sans ouvrir l\'app');
    await sw.evaluate(() => { const vrai = Date.now; self.__d = vrai; Date.now = () => vrai() + 32 * 864e5; }); assert.equal(await sw.evaluate(async () => (await Core.licence()).premium), false); await sw.evaluate(() => { Date.now = self.__d; }); ok('expiration après 30 jours');
  } else console.log('--  licence non testée : donne le chemin de la clé secrète en argument');

  await p.evaluate(async () => { const q = Cours.questions(Cours.definitions("Usufruit : droit d'utiliser un bien et d'en percevoir les revenus."), 'sauv', 'Essai', ['Dol', 'Bail', 'Vente']); await DB.ecrire('mesqcm', q); });
  // Sauvegarde chiffrée vers un « nouveau téléphone »
  await aller('#/profil'); await p.fill('#mdp', 'secret'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=exporter]')]);
  const f = path.join(require('os').tmpdir(), `droitci-${process.pid}.json`); await dl.saveAs(f); const clair = fs.readFileSync(f, 'utf8'); assert.ok(JSON.parse(clair).chiffre && !JSON.parse(clair).donnees && !clair.includes('"prenom"'));
  const ctx2 = await b.newContext(); await ctx2.addInitScript(() => { window.confirm = () => true; }); const p2 = await ctx2.newPage();
  await p2.goto(base); await p2.fill('[name=prenom]', 'X'); await p2.click('text=Commencer sans notifications'); await p2.waitForSelector('text=Salut X'); await p2.goto(base + '#/profil'); await p2.waitForSelector('#mdp');
  await p2.fill('#mdp', 'faux'); await p2.setInputFiles('#fichier', f); await p2.waitForSelector('text=Mot de passe incorrect');
  await p2.fill('#mdp', 'secret'); await p2.setInputFiles('#fichier', f); await p2.waitForSelector('text=Salut Awa'); fs.unlinkSync(f);
  if (CLE) { await p2.goto(base + '#/premium'); await p2.waitForSelector('text=Ton accès Premium est actif'); } await p2.waitForFunction(async () => (await DB.all('questions')).some((q) => q.id === 'moi-sauv-0')); await ctx2.close(); await p.evaluate(() => DB.ecrire('mesqcm', [])); ok('sauvegarde chiffrée, restaurée ailleurs');

  // Défi ouvert par un ami sans compte
  // Le tirage : la classe de l'étudiant, toutes ses matières, et les ratés qui reviennent.
  const tir = await p.evaluate(async () => {
    const avant = await DB.lire('profil'), bilan = {}, prog = await DB.all('progres'); for (const x of prog) await DB.del('progres', x.qid);
    for (const [niveau, c] of [['L1 Droit', 'L1'], ['L2 Droit', 'L2'], ['L3 Droit', 'L3'], ['Master', 'M'], ['Concours', '']]) {
      await DB.ecrire('profil', { ...avant, niveau }); const qs = await Core.choisir([], 300);
      bilan[niveau] = { hors: qs.filter((q) => c && !['T', 'perso', c].includes(q.niveau)).length, classe: qs.filter((q) => q.niveau === c).length, matieres: new Set(qs.map((q) => q.matiere)).size, doubles: qs.length - new Set(qs.map((q) => Moteur.socle(q.id))).size };
    }
    await DB.ecrire('profil', { ...avant, niveau: 'L1 Droit' });
    await Core.repondre({ qid: 'consti-n-etat-unitaire.3.abc', juste: false, source: 'quiz' }); const p1 = await DB.get('progres', 'consti-n-etat-unitaire'); await DB.put('progres', { ...p1, due: 0 });
    let rate = 0, formes = new Set(); for (let i = 0; i < 40; i++) { const [q] = await Core.choisir([], 1); if (Moteur.socle(q.id) === 'consti-n-etat-unitaire') { rate++; formes.add(q.id); } }
    const meme = JSON.stringify(await Core.question('voc-dol.4.k3f')) === JSON.stringify(await Core.question('voc-dol.4.k3f'));
    await DB.del('progres', 'consti-n-etat-unitaire'); for (const x of prog) await DB.put('progres', x); await DB.ecrire('profil', avant); return { bilan, rate, formes: formes.size, meme };
  });
  for (const [n, x] of Object.entries(tir.bilan)) { assert.equal(x.hors, 0, n); assert.equal(x.doubles, 0, n); assert.ok(x.matieres >= 12, n + ' ' + x.matieres); if (n !== 'Concours') assert.ok(x.classe > 100, n + ' ' + x.classe); }
  assert.ok(tir.rate >= 8 && tir.formes >= 5 && tir.meme, JSON.stringify(tir)); ok('tirage au sort par classe, ratés plus fréquents, questions toujours différentes');
  await aller('#/lexique'); await p.fill('[data-i=chercheMot]', ''); for (const [v, t] of [['adages', 'Tu patere legem'], ['grecs', 'oligos'], ['termes', 'Concordat'], ['anglais', 'Lease'], ['dates', '1993']]) { await p.click(`[data-a=filtreMot][data-v=${v}]`); await p.waitForFunction((x) => document.querySelector('#res').textContent.includes(x), t); } await p.click('[data-a=filtreMot][data-v=""]'); ok('lexique : latin, grec, termes, anglais, dates');

  // Cours importé (.docx fabriqué ici) : définitions repérées, QCM gardés, supprimés avec la fiche.
  const docx = (() => { const zlib = require('zlib'), par = ["Usufruit : droit d'utiliser un bien et d'en percevoir les revenus.", 'Nue-propriété : droit de disposer d\'un bien sans pouvoir s\'en servir.', 'Le dol est une manœuvre destinée à tromper le cocontractant.', 'Servitude – charge imposée à un immeuble au profit d\'un autre immeuble.', 'Une phrase sans définition.'];
    const nom = Buffer.from('word/document.xml'), brut = Buffer.from(`<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${par.map((t) => `<w:p><w:r><w:t>${t}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`), z = zlib.deflateRawSync(brut);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(8, 8); l.writeUInt32LE(z.length, 18); l.writeUInt32LE(brut.length, 22); l.writeUInt16LE(nom.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(brut.length, 24); c.writeUInt16LE(nom.length, 28);
    const e = Buffer.alloc(22), d = 30 + nom.length + z.length; e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(1, 8); e.writeUInt16LE(1, 10); e.writeUInt32LE(46 + nom.length, 12); e.writeUInt32LE(d, 16); return Buffer.concat([l, nom, z, c, nom, e]); })();
  await aller('#/importer'); await p.setInputFiles('[data-c=cours]', { name: 'Biens L2.docx', mimeType: 'application/octet-stream', buffer: docx }); await p.waitForSelector('text=4 questions fabriquées');
  await p.click('[data-a=retirerQcm][data-v="0"]'); await p.waitForSelector('text=3 questions fabriquées'); await cap('10-cours'); await p.click('text=Garder ce cours'); await p.waitForFunction(() => location.hash.startsWith('#/fiche/c'));
  const mienne = await p.evaluate(async () => (await Core.choisir(['moi'], 1))[0]); assert.equal(mienne.matiere, 'moi'); assert.equal(mienne.options.length, 4); assert.match(mienne.explication, /« Biens L2 »/);
  await p.evaluate(() => { window.confirm = () => true; }); await p.click('text=Supprimer'); await p.waitForFunction(async () => location.hash === '#/fiches' && !(await DB.all('questions')).some((q) => q.matiere === 'moi')); ok('cours Word transformé en QCM, puis supprimé');
  const ctxT = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }), pt = await ctxT.newPage(); await pt.goto(base); await pt.fill('[name=prenom]', 'T'); await pt.click('text=Commencer sans notifications'); await pt.waitForSelector('text=Salut T'); await pt.goto(base + '#/lexique');
  await pt.tap('[data-i=chercheMot]'); await pt.waitForSelector('#clavier'); for (const k of 'usu') await pt.tap(`#clavier [data-k="${k}"]`); assert.equal(await pt.inputValue('[data-i=chercheMot]'), 'usu'); await pt.waitForTimeout(500); if (CAP) await pt.screenshot({ path: path.join(CAP, '11-clavier.png') });
  await pt.tap('#clavier .idees button'); assert.match(await pt.inputValue('[data-i=chercheMot]'), /^Usu\w+ $/); await pt.tap('#clavier [data-k="⌫"]'); await pt.tap('#clavier [data-k="⏎"]'); await pt.waitForTimeout(100); assert.equal(await pt.locator('#clavier').count(), 0); assert.match(pt.url(), /#\/lexique$/); await pt.tap('[data-i=chercheMot]'); await pt.waitForSelector('#clavier'); await pt.waitForTimeout(450); await pt.tap('#clavier [data-k="🌐"]'); await pt.waitForTimeout(150); assert.match(pt.url(), /#\/lexique$/); assert.equal(await pt.locator('#clavier').count(), 0); await pt.tap('h1'); await pt.tap('[data-i=chercheMot]'); assert.equal(await pt.locator('#clavier').count(), 0); await ctxT.close(); ok('clavier en verre : saisie, suggestions, retour au clavier du téléphone');
  const ctx3 = await b.newContext(); const p3 = await ctx3.newPage(); await p3.goto(base + '#/flash/' + qid); assert.equal(await p3.locator('#ouverture').count(), 0); await p3.click('.opt >> nth=0'); await p3.waitForSelector('.verdict'); assert.match(await p3.evaluate(() => document.body.dataset.humeur || ''), /^(juste|faux)$/); await p3.waitForFunction(() => !document.body.dataset.humeur && document.querySelector('.vivant .orbe')); await ctx3.close(); ok('défi WhatsApp jouable sans inscription');

  if (CAP) { await p.emulateMedia({ colorScheme: 'light' }); await aller('#/profil'); await p.click('[data-a=theme][data-v=light]'); await aller('#/'); await p.waitForTimeout(3500); await cap('08-clair', true); await aller('#/profil'); await p.click('[data-a=theme][data-v=dark]'); await aller('#/'); await p.waitForTimeout(800); await p.setViewportSize({ width: 1280, height: 800 }); await cap('09-ordinateur'); await p.setViewportSize({ width: 390, height: 844 }); }
  // Vrai hors-ligne : serveur éteint
  assert.deepEqual(erreurs, []); serveur.closeAllConnections(); await new Promise((r) => serveur.close(r));
  await p.goto(base + '#/lexique'); await p.reload(); await p.waitForSelector('h1:has-text("Lexique")'); await aller('#/fiche/mariage'); await p.waitForSelector('text=Régimes matrimoniaux'); ok('hors-ligne, serveur éteint');
  await b.close(); console.log('app : OK');
})().catch((e) => { console.error(e.stack, globalThis.__e); process.exit(1); });
