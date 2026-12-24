// Fabrique et contrôle le catalogue de QCM du moteur local.  node tests/moteur.test.mjs
import fs from 'node:fs'; import assert from 'node:assert/strict';
globalThis.self = globalThis;
const lire = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
(0, eval)(lire('js/moteur.js'));
const base = JSON.parse(lire('data/questions.json')), notions = Moteur.notions(JSON.parse(lire('data/lexique.json')));
const tous = [...base.questions, ...notions], uniques = new Set(), parForme = {}, parNom = new Map();
for (const n of notions) { const k = n.matiere + '|' + n.n; assert.ok(!parNom.has(k), k); parNom.set(k, n); }
const maj = (s) => s[0].toUpperCase() + s.slice(1);
for (const n of notions) for (const f of ['1', '2', '3', '4', ...(n.r ? ['5'] : [])]) for (let g = 0; g < 12; g++) {
  const id = `${n.id}.${f}.${g}`, q = Moteur.composer(n, tous, id), o = q.options;
  assert.equal(o.length, 4, id); assert.equal(new Set(o).size, 4, id); assert.ok(o.every((x) => x && !/undefined/.test(x)), id); assert.deepEqual(q, Moteur.composer(n, tous, id));
  const juste = (x) => { const i = notions.filter((m) => m.matiere === n.matiere && x.startsWith(m.n + ' : ')); return i.some((m) => x === `${m.n} : ${m.d}`); }; // la paire est-elle vraie dans la base ?
  if (f === '3') assert.deepEqual(o.map(juste), [true, false, false, false], id);
  if (f === '4') assert.deepEqual(o.map(juste), [false, true, true, true], id);
  if (f === '1') for (const x of o.slice(1)) assert.ok(!Moteur.proches(n, parNom.get(n.matiere + '|' + x)), id);
  if (f === '2') assert.ok(!o.slice(1).includes(maj(n.d)), id);
  const cle = q.question + '|' + [...o].sort().join('|'); if (!uniques.has(cle)) { uniques.add(cle); parForme[f] = (parForme[f] || 0) + 1; }
}
for (const q of base.questions) { assert.equal(new Set(q.options).size, 4, q.id); uniques.add(q.question + '|' + [...q.options].sort().join('|')); }
const parNiveau = {}; for (const q of tous) parNiveau[q.niveau] = (parNiveau[q.niveau] || 0) + 1;
console.log(`${notions.length} notions + ${base.questions.length} QCM rédigés`, parNiveau);
console.log(`QCM différents, tous contrôlés : ${uniques.size}`, parForme); assert.ok(uniques.size > 40000); console.log('moteur : OK');
