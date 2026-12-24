/* Service Worker de Cortex : hors-ligne + réponses depuis la notification.
   Si tu AJOUTES un fichier à l'app, mets-le dans FICHIERS et change VERSION.
   Pour modifier un fichier existant, rien à faire : il se met à jour tout seul. */
const VERSION = 'v1';
importScripts('js/config.js', 'js/db.js', 'js/moteur.js', 'js/core.js');

const CACHE = 'cortex-' + VERSION;
const FICHIERS = [
  './', 'manifest.json', 'css/app.css', 'js/config.js', 'js/db.js', 'js/moteur.js', 'js/core.js', 'js/orbe.js', 'js/ouverture.js', 'js/cours.js', 'js/clavier.js', 'js/app.js', 'fonts/display.woff2', 'fonts/sans.woff2',
  'data/questions.json', 'data/fiches.json', 'data/ateliers.json', 'data/lexique.json', 'data/examens.json',
  'icons/logo.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/badge-96.png',
];
const racine = new URL('./', self.location).href;
const connus = new Set(FICHIERS.map((f) => new URL(f, racine).href));

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('cortex-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

/* Réponse immédiate depuis le cache, puis mise à jour en arrière-plan pour la prochaine ouverture. */
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  let url = u.origin + u.pathname;
  if (url === racine + 'index.html') url = racine;
  if (!connus.has(url)) return;
  const reseau = (async () => {
    const r = await fetch(url, { cache: 'no-cache' });
    if (r.ok) await (await caches.open(CACHE)).put(url, r.clone());
    return r;
  })();
  reseau.catch(() => {});
  e.waitUntil(reseau.catch(() => {}));
  e.respondWith((async () => (await (await caches.open(CACHE)).match(url)) || reseau)());
});

/* ---------- Déclencheurs ---------- */
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    const etat = await Core.notifier(self.registration, 'push');
    // Remet le relais à jour si l'abonnement Premium vient d'expirer, ou si l'étudiant a tout coupé.
    if (etat !== 'envoyee') await Core.synchroniserRelais(self.registration);
  })());
});
self.addEventListener('pushsubscriptionchange', (e) => e.waitUntil(Core.synchroniserRelais(self.registration)));
self.addEventListener('periodicsync', (e) => { if (e.tag === 'droitci-qcm') e.waitUntil(Core.tic(self.registration)); });

/* ---------- Le quiz « zéro clic » ---------- */
self.addEventListener('notificationclick', (e) => {
  const { data = {} } = e.notification;
  e.notification.close();
  e.waitUntil(traiter(e.action, data || {}));
});

async function traiter(action, d) {
  if (d.type === 'premium' || action === 'premium') return ouvrir('#/premium');
  if (d.type === 'qcm' && (action === 'A' || action === 'B')) return corriger(action, d);
  if (action === 'suivante') return Core.notifier(self.registration, 'suite');
  const q = d.qid && await Core.question(d.qid);
  if (action === 'defi' && q) return self.clients.openWindow(Core.lienWhatsApp(Core.texteDefi(q)));
  return ouvrir(q ? `#/flash/${d.qid}/${d.jeton}` : '#/');
}

async function corriger(action, d) {
  const q = await Core.question(d.qid);
  if (!q) return ouvrir('#/');
  const juste = d.choix[action] === q.bonne;
  const lettre = d.choix.A === q.bonne ? 'A' : 'B';
  const { stats, gain } = await Core.repondre({ qid: q.id, juste, source: 'notification', jeton: d.jeton });
  const { premium } = await Core.licence();
  const fini = Core.quotaAtteint(await Core.notifs(), premium);
  const serie = `Série : ${stats.serie} jour${stats.serie > 1 ? 's' : ''}`;
  await self.registration.showNotification(
    juste ? `✅ Exact ! +${gain} XP | ${serie}` : `❌ Raté ! La bonne réponse était ${lettre}`, {
      ...Core.image,
      body: juste ? q.explication : `${q.options[q.bonne]}. Touche ici pour le rappel express.`,
      tag: 'droitci-qcm', renotify: false, silent: true,
      actions: Core.boutonsPossibles() >= 2 ? [
        { action: 'voir', title: 'Voir le rappel' },
        premium ? { action: 'suivante', title: 'Question suivante' }
          : fini ? { action: 'premium', title: 'Continuer en Premium' }
          : { action: 'defi', title: 'Défier un ami' },
      ] : [],
      data: { type: 'correction', qid: q.id, jeton: d.jeton },
    });
  for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type: 'maj' });
}

async function ouvrir(hash) {
  const url = racine + hash;
  for (const c of await self.clients.matchAll({ type: 'window' })) {
    if (!c.url.startsWith(racine) || c.url.startsWith(racine + 'admin')) continue;
    try { await c.focus(); c.postMessage({ type: 'aller', hash }); return; } catch {}
  }
  return self.clients.openWindow(url);
}
