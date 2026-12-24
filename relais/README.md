# Relais de réveil

Aucun navigateur ne laisse une app web fermée se réveiller seule à heure fixe. Ce petit service envoie un signal **vide** à l'heure prévue. Le téléphone choisit alors la question et la corrige lui-même.

**Il stocke** l'adresse push anonyme donnée par le navigateur, l'intervalle, la plage horaire et le fuseau. **Il ne stocke pas** le prénom, les réponses, le score ou le statut Premium.

## Installation

1. Crée un compte gratuit sur [Cloudflare](https://dash.cloudflare.com/sign-up).
2. Sur un ordinateur avec Node.js, dans ce dossier `relais/` :
   ```
   npm install
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put VAPID_PRIVEE
   ```
   À la dernière commande, colle le contenu de `cle-relais-SECRET.txt`.
3. Copie l'adresse affichée (`https://droitci-relais.….workers.dev`) dans `RELAIS_URL`, dans `js/config.js`. Les étudiants sont raccordés à leur prochaine ouverture de l'app.

Vérification : Profil, puis Questions automatiques, doit afficher « Questions reçues même quand l'app est fermée ».

## Limites

L'offre gratuite permet 45 envois par minute. En moyenne, c'est environ 1 350 étudiants à 30 min, ou bien plus en gratuit (3 par jour). Prévois une marge, car les créneaux sont tirés au hasard : au-delà, certains envois sautent. Il faut alors passer à l'offre payante et augmenter `PAR_MINUTE` dans `src/index.js`.
