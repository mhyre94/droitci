// node tests/relais.test.mjs : planification, filtrage et signature du relais, sans réseau.
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { webcrypto as c } from 'node:crypto';
import relais, { valider } from '../relais/src/index.js';

const sql = new DatabaseSync(':memory:');
const prep = (q, args = []) => ({
  bind: (...a) => prep(q, a),
  run: async () => sql.prepare(q).run(...args),
  all: async () => ({ results: sql.prepare(q).all(...args) }),
});
const DB = { prepare: (q) => prep(q), batch: (l) => Promise.all(l.map((x) => x.run())) };
const paire = await c.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pub = Buffer.from(await c.subtle.exportKey('raw', paire.publicKey)).toString('base64url');
const env = { DB, SITE: 'https://exemple.test/app/', VAPID_PUBLIQUE: pub, VAPID_PRIVEE: (await c.subtle.exportKey('jwk', paire.privateKey)).d };

const abo = (n, plus) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, intervalle: 260, de: 8, a: 21, fuseau: 0, ...plus });
const post = (chemin, corps) => relais.fetch(new Request('https://r.test' + chemin, { method: 'POST', body: JSON.stringify(corps) }), env);
for (const e of ['https://evil.com/', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://169.254.169.254/'])
  assert.equal(valider(abo(0, { endpoint: e })), false, e);
assert.equal(valider({ ...abo(1), endpoint: 'https://web.push.apple.com/abc' }), true);

await post('/abonner', abo('gratuit'));
await post('/abonner', abo('premium', { intervalle: 30 }));
await post('/abonner', abo('decale', { fuseau: 60 }));
const recus = {}; let entete;
globalThis.fetch = async (u, o) => { const n = u.split('/').pop(); (recus[n] ||= []).push(minute); entete = o.headers.Authorization; return new Response('', { status: n === 'mort' ? 410 : 201 }); };
let minute;
const debut = Date.UTC(2026, 0, 5);
for (minute = 0; minute < 1440; minute++) await relais.scheduled({ scheduledTime: debut + minute * 6e4 }, env);
assert.equal(recus.gratuit.length, 3, 'gratuit : 3 par jour exactement');
assert.equal(recus.premium.length, 26, 'premium 30 min de 8 h à 21 h');
assert.ok(recus.premium.every((m, i, t) => m >= 480 && m < 1260 && (!i || m - t[i - 1] === 30)));
assert.ok(recus.decale.every((m) => m >= 420 && m < 1200), 'fuseau respecté');

const [, t] = entete.match(/^vapid t=(.+), k=/), [h, p, s] = t.split('.');
assert.ok(await c.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, paire.publicKey, Buffer.from(s, 'base64url'), Buffer.from(`${h}.${p}`)));
assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://fcm.googleapis.com');

await post('/abonner', abo('mort', { intervalle: 30 }));
for (minute = 480; minute < 511; minute++) await relais.scheduled({ scheduledTime: debut + minute * 6e4 }, env);
assert.equal(recus.mort.length, 1, 'un abonnement mort est supprimé au premier refus');
await post('/desabonner', { endpoint: abo('premium').endpoint });
assert.equal(sql.prepare('SELECT count(*) n FROM abonnes').get().n, 2);
console.log('relais : OK');
