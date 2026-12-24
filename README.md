# Cortex

QCM et fiches de droit pour étudiants ivoiriens. PWA hors-ligne, sans compte : prénom, scores, notes et accès Premium restent sur le téléphone.

## Avant de vendre

1. **WhatsApp, numéro Wave et prix** : ils se règlent dans `js/config.js`.
2. **Clé des codes** : garde `cle-licences-SECRET.json` en lieu sûr, avec une copie. Perdue, il faut changer la clé publique et tous les anciens codes cessent de fonctionner. Volée, n'importe qui peut créer des codes.
3. **Relais** : pour que les questions arrivent app fermée, suis [`relais/README.md`](relais/README.md).

## Vendre un accès

L'étudiant touche « Demander mon code sur WhatsApp » : son identifiant est déjà dans le message. Vérifie dans Wave que l'argent est bien arrivé, puis ouvre `https://mhyre94.github.io/cortex/admin/`, charge ta clé (une seule fois), colle son message, choisis la durée, envoie. Il active en touchant le lien. Un code ne marche que sur l'appareil pour lequel il a été créé.

## Quand les questions arrivent-elles ?

| Situation | Sans relais | Avec relais |
|---|---|---|
| App ouverte ou encore en mémoire | À l'heure | À l'heure |
| App fermée, Android, installée | Quand Chrome le décide, au mieux toutes les 12 h environ | À l'heure, avec une connexion |
| App fermée, iPhone (iOS 16.4+, installée) | Jamais | À l'heure ; un geste ouvre la question, iOS n'a pas de boutons |

Chrome limite les notifications à 2 boutons. Elles proposent donc A et B, et toucher le texte ouvre l'explication. La correction affiche ensuite « Voir le rappel ».

## Enrichir le contenu

1 238 notions (`outils/notions.txt`, `outils/langues.txt`) et 521 QCM rédigés, dont 48 inédits à relire (`inedit-`).
Le moteur local (`js/moteur.js`) recompose chaque notion sous 4 ou 5 formes, avec des pièges tirés de la même matière :
`node tests/moteur.test.mjs` fabrique et contrôle 60 671 QCM différents. Ils portent sur ces mêmes notions.
Pour ajouter des notions : écris-les dans `outils/`, puis lance `python3 outils/construire.py`.

Tout est dans `data/`. Une question :

```json
{ "id": "famille-09", "matiere": "famille", "niveau": "L2", "question": "…", "options": ["Bonne réponse", "Piège 1", "Piège 2"], "bonne": 0, "explication": "…" }
```

`bonne` est la position de la bonne option, à partir de 0. L'app mélange l'ordre à l'affichage. Ne réutilise jamais un `id`. Vise 110 caractères pour la question et 45 par option, sinon Android coupe le texte. Les téléphones reçoivent les changements à la deuxième ouverture. Si tu ajoutes un **fichier**, déclare-le dans `sw.js` et change `VERSION`.

## Organisation

- `js/core.js` : score, licence, planification, partagé par la page et `sw.js`
- `js/db.js` : IndexedDB
- `js/app.js` : écrans
- `admin/` : création des codes, inutilisable sans la clé

## Tests

```
node tests/relais.test.mjs
node tests/app.test.cjs chemin/cle-licences-SECRET.json   # demande Playwright
```
