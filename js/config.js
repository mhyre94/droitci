/* Réglages de DroitCI : c'est le seul fichier de code à modifier au quotidien. */
self.CONFIG = {
  // Ton numéro WhatsApp Business, indicatif compris, chiffres seulement. Ex. : '2250700000000'
  // S'il est vide, WhatsApp s'ouvre mais l'étudiant doit choisir lui-même le contact.
  WHATSAPP: '2250502357312',

  // Numéro Wave qui reçoit les paiements, tel que l'étudiant le tape dans Wave.
  WAVE: '05 02 35 73 12',

  // Prix en FCFA. PRIX_VIE à 0 affiche « prix sur demande ».
  PRIX_MENSUEL: 500,
  PRIX_VIE: 5000,

  // Nombre de questions automatiques par jour en version gratuite.
  QUOTA_GRATUIT: 3,

  // Adresse du relais de réveil (voir relais/README.md). Vide = mode 100 % local.
  // Ex. : 'https://droitci-relais.ton-compte.workers.dev'
  RELAIS_URL: '',

  // Clés publiques. Les clés privées correspondantes ne doivent JAMAIS être dans ce dépôt.
  LICENCE_CLE_PUBLIQUE: 'BORDtrDp8nd13kvy4pjvAXBatSsH53G9GctdFEcU7Sm-HQFPfd0nUBWueSmTaOVUjlqyliD5d7kaMNriSQ_j5ZA',
  RELAIS_CLE_PUBLIQUE: 'BGVwY0VlFni_GZNC9QmvF-s04IUWXRRvSooPKG2gClUaPQSFzQ6FB095P2CWeUhWAKdItHW5l_bS7dEPkD0NWHY',
};
