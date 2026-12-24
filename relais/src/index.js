/* Relais de réveil (Cloudflare Workers + D1).
   Il envoie un push VIDE à l'heure choisie. Le téléphone réveille alors l'app, qui choisit et corrige
   la question en local. Le relais ne connaît ni prénom, ni réponses, ni score, ni statut Premium. */
const HOTES = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)+push\.apple\.com|([\w-]+\.)+notify\.windows\.com)$/;
const PAR_MINUTE = 45; // l'offre gratuite de Cloudflare autorise 50 requêtes sortantes par exécution

const b64 = (o) => btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const octets = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function preparer(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS abonnes (
    endpoint TEXT PRIMARY KEY, intervalle INTEGER NOT NULL, creneau INTEGER NOT NULL,
    de INTEGER NOT NULL, a INTEGER NOT NULL, fuseau INTEGER NOT NULL)`).run();
}

async function jeton(env, origine) {
  const pub = octets(env.VAPID_PUBLIQUE);
  const cle = await crypto.subtle.importKey('jwk',
    { kty: 'EC', crv: 'P-256', x: b64(pub.slice(1, 33)), y: b64(pub.slice(33, 65)), d: env.VAPID_PRIVEE.trim() },
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = (o) => b64(new TextEncoder().encode(JSON.stringify(o)));
  const corps = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud: origine, exp: Math.floor(Date.now() / 1000) + 3600 * 12, sub: env.SITE })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cle, new TextEncoder().encode(corps));
  return `vapid t=${corps}.${b64(sig)}, k=${env.VAPID_PUBLIQUE}`;
}

// Dit en clair, à l'ouverture de l'adresse dans un navigateur, si l'installation est bonne.
async function etat(env) {
  try { await preparer(env.DB); } catch { return "PROBLÈME : la base de données n'est pas reliée."; }
  try {
    const [, t, k] = (await jeton(env, 'https://test')).match(/t=(.+), k=(.+)/), i = t.lastIndexOf('.');
    const pub = await crypto.subtle.importKey('raw', octets(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    if (await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, octets(t.slice(i + 1)), new TextEncoder().encode(t.slice(0, i)))) return 'Relais en marche. Tout est bon.';
  } catch { /* clé absente ou illisible */ }
  return "PROBLÈME : la clé VAPID_PRIVEE est absente ou incorrecte.";
}

export function valider(c) {
  const entier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  let u; try { u = new URL(c.endpoint); } catch { return false; }
  return u.protocol === 'https:' && !u.port && HOTES.test(u.hostname) && c.endpoint.length < 1000
    && entier(c.intervalle, 30, 1440) && entier(c.de, 0, 23) && entier(c.a, 1, 24) && c.de < c.a && entier(c.fuseau, -720, 840);
}

export default {
  async fetch(req, env) {
    const cors = { 'Content-Type': 'text/plain; charset=utf-8', 'Access-Control-Allow-Origin': new URL(env.SITE).origin, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST' };
    const rep = (statut, texte) => new Response(texte, { status: statut, headers: cors });
    if (req.method === 'OPTIONS') return rep(204, null);
    const { pathname } = new URL(req.url);
    if (req.method !== 'POST') return rep(200, await etat(env));
    const c = await req.json().catch(() => null);
    if (!c) return rep(400, 'JSON invalide');
    await preparer(env.DB);
    if (pathname === '/abonner') {
      if (!valider(c)) return rep(400, 'Abonnement invalide');
      // Un créneau au hasard étale les envois sur toutes les minutes de l'intervalle.
      const creneau = Math.floor(Math.random() * c.intervalle);
      await env.DB.prepare(`INSERT INTO abonnes VALUES (?1,?2,?3,?4,?5,?6) ON CONFLICT(endpoint) DO UPDATE SET
        creneau = CASE WHEN intervalle = ?2 THEN creneau ELSE ?3 END, intervalle=?2, de=?4, a=?5, fuseau=?6`)
        .bind(c.endpoint, c.intervalle, creneau, c.de, c.a, c.fuseau).run();
      return rep(200, 'ok');
    }
    if (pathname === '/desabonner') {
      await env.DB.prepare('DELETE FROM abonnes WHERE endpoint = ?').bind(String(c.endpoint)).run();
      return rep(200, 'ok');
    }
    return rep(404, 'Introuvable');
  },

  async scheduled(evt, env) {
    await preparer(env.DB);
    const t = new Date(evt.scheduledTime), utc = t.getUTCHours() * 60 + t.getUTCMinutes();
    const { results } = await env.DB.prepare(`SELECT endpoint FROM (SELECT *, ((?1 + fuseau + 1440) % 1440) AS m FROM abonnes)
      WHERE m >= de * 60 AND m < a * 60 AND (m - de * 60) % intervalle = creneau ORDER BY random() LIMIT ?2`).bind(utc, PAR_MINUTE).all();
    const jetons = {}, morts = [];
    await Promise.all(results.map(async ({ endpoint }) => {
      const { origin } = new URL(endpoint);
      try {
        const r = await fetch(endpoint, { method: 'POST', headers: { Authorization: await (jetons[origin] ||= jeton(env, origin)), TTL: '1500', Urgency: 'high' } });
        if (r.status === 404 || r.status === 410) morts.push(endpoint); // app désinstallée
        else if (!r.ok) console.error('push', r.status, await r.text());
      } catch (e) { console.error('push', String(e)); }
    }));
    if (morts.length) await env.DB.batch(morts.map((m) => env.DB.prepare('DELETE FROM abonnes WHERE endpoint = ?').bind(m)));
  },
};
