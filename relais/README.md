# Relais de réveil

Aucun navigateur ne laisse une app web fermée se réveiller seule à heure fixe. Ce petit service envoie un signal **vide** à l'heure prévue. Le téléphone choisit alors la question et la corrige lui-même.

**Il stocke** l'adresse push anonyme donnée par le navigateur, l'intervalle, la plage horaire et le fuseau. **Il ne stocke pas** le prénom, les réponses, le score ou le statut Premium.

## Installation

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mhyre94/droitci/tree/main/relais)

1. Touche le bouton, puis crée un compte Cloudflare gratuit ou connecte-toi.
2. Relie ton compte GitHub quand la page le demande : Cloudflare y copie ce dossier dans un nouveau dépôt.
3. Dans `VAPID_PRIVEE`, colle le contenu de `cle-relais-SECRET.txt`. Ne change rien d'autre, puis lance le déploiement.
4. Ouvre l'adresse obtenue (`https://relais-qcm.….workers.dev`) : elle doit afficher « Relais en marche. Tout est bon. »
5. Mets cette adresse dans `RELAIS_URL`, dans `js/config.js`. Les étudiants sont raccordés à leur prochaine ouverture de l'app.

En ligne de commande : supprime `database_id` de `wrangler.jsonc`, puis `npm install`, `npx wrangler login`, `npx wrangler deploy` et `npx wrangler secret put VAPID_PRIVEE`.

Vérification : Profil, puis Questions automatiques, doit afficher « Questions reçues même quand l'app est fermée ».

## Limites

L'offre gratuite permet 45 envois par minute. En moyenne, c'est environ 1 350 étudiants à 30 min, ou bien plus en gratuit (3 par jour). Prévois une marge, car les créneaux sont tirés au hasard : au-delà, certains envois sautent. Il faut alors passer à l'offre payante et augmenter `PAR_MINUTE` dans `src/index.js`.
