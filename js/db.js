/* Base locale IndexedDB, utilisée à la fois par la page et par le Service Worker. */
(() => {
  const NOM = 'droitci', VERSION = 1;
  const MAGASINS = {
    kv: 'cle',            // profil, stats, notifs, licence, appareil…
    questions: 'id',      // copie de data/questions.json
    reponses: 'id',       // historique
    progres: 'qid',       // mémorisation par question (boîtes de Leitner)
    favoris: 'id',
    notes: 'id',          // notes sur les fiches
    brouillons: 'id',     // textes des ateliers
    mesfiches: 'id',
    examens: 'id',        // résultats
  };
  let ouverture;
  const ouvrir = () => ouverture ||= new Promise((ok, ko) => {
    const r = indexedDB.open(NOM, VERSION);
    r.onupgradeneeded = () => {
      for (const [nom, keyPath] of Object.entries(MAGASINS))
        if (!r.result.objectStoreNames.contains(nom)) r.result.createObjectStore(nom, { keyPath });
    };
    r.onsuccess = () => {
      const oublier = () => { ouverture = null; };
      r.result.onversionchange = () => { r.result.close(); oublier(); };
      r.result.onclose = oublier;
      ok(r.result);
    };
    r.onerror = () => { ouverture = null; ko(r.error); };
  });
  const attendre = (req) => new Promise((ok, ko) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ko(req.error);
  });

  /* Exécute fn dans une transaction unique : tout est enregistré, ou rien. */
  async function tx(noms, mode, fn) {
    const t = (await ouvrir()).transaction(noms, mode);
    const fini = new Promise((ok, ko) => {
      t.oncomplete = ok;
      t.onerror = t.onabort = () => ko(t.error);
    });
    fini.catch(() => {});
    let resultat;
    try { resultat = await fn((nom) => t.objectStore(nom), attendre); }
    catch (e) { try { t.abort(); } catch {} throw e; }
    await fini;
    return resultat;
  }

  self.DB = {
    MAGASINS, tx,
    get: (m, id) => tx([m], 'readonly', (s, a) => a(s(m).get(id))),
    all: (m) => tx([m], 'readonly', (s, a) => a(s(m).getAll())),
    put: (m, v) => tx([m], 'readwrite', (s, a) => a(s(m).put(v))),
    del: (m, id) => tx([m], 'readwrite', (s, a) => a(s(m).delete(id))),
    lire: async (cle, defaut) => (await DB.get('kv', cle))?.v ?? defaut,
    ecrire: (cle, v) => DB.put('kv', { cle, v }),
    /* Lecture + modification atomiques d'une clé : la page et le SW ne s'écrasent pas. */
    modifier: (cle, defaut, fn) => tx(['kv'], 'readwrite', async (s, a) => {
      const v = fn({ ...defaut, ...(await a(s('kv').get(cle)))?.v });
      await a(s('kv').put({ cle, v }));
      return v;
    }),
  };
})();
