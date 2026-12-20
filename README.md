# Dartly

Application web de défis quotidiens de fléchettes en français. L’horloge de référence est celle de Paris.

[Versions](CHANGELOG.md) · [Guide de publication](docs/versions.md) · [Aperçu mobile](docs/mobile.png)

![Écran d’accueil de Dartly avec le défi et les statistiques](docs/desktop.png)

## Déploiement Netlify

Le site de production utilise Vite, Netlify Functions et PostgreSQL. La configuration se trouve dans `netlify.toml`. Netlify sert uniquement le contenu compilé de `dist`. Les routes `/api/*` vont à `netlify/functions/dartly.mjs`, qui vérifie les sessions et les parties côté serveur. Les migrations ordonnées de `netlify/database/migrations` sont appliquées par Netlify au déploiement.

- Un invité peut jouer sans créer de compte. Les parties invité restent propres au navigateur et au domaine.
- Sans SMTP, la création de compte utilise un pseudo public et un mot de passe. Aucun e-mail n’est recueilli. La récupération de mot de passe n’est pas disponible.
- Pour demander une adresse vérifiée aux nouvelles inscriptions, configurer les deux variables secrètes `SMTP_URL` et `MAIL_FROM` pour les fonctions Netlify puis redéployer. Les anciens comptes pourront toujours utiliser leur pseudo.
- La démo locale et le site Netlify utilisent des bases séparées. Ne jamais téléverser le dossier `data`, les fichiers SQLite ou les fichiers de secrets.
- La version initiale est déployée manuellement pour maîtriser les crédits. Les tests GitHub Actions et les tags Git ne publient pas une nouvelle version sur Netlify.

## Lancement local

Utiliser Node.js 24 et npm. Exécuter les commandes depuis la racine du dépôt.

```sh
npm ci
npm run build
npm run preview
```

Ouvrir http://localhost:3000. Le serveur écoute sur toutes les interfaces. Réserver la démonstration à un réseau privé. Elle affiche le code de confirmation dans l'interface et utilise une base SQLite distincte dans data/demo.sqlite. Utiliser uniquement des identifiants fictifs. Lancer à nouveau la compilation après avoir modifié les sources du client.

## Hébergement autonome avec SQLite et vérification par e-mail

Prévoir un serveur Node.js, HTTPS et un volume persistant. Une seule instance suffit pour cette version. Définir les variables d'environnement ci-dessous dans le gestionnaire de secrets de l'hébergeur et démarrer avec `npm start` après compilation.

| Variable | Rôle |
| --- | --- |
| NODE_ENV | Utiliser `production` pour activer les cookies sécurisés et désactiver la démonstration |
| DATA_DIR | Répertoire privé et persistant pour dartly.sqlite et ses journaux, par défaut data |
| SMTP_URL | URL Nodemailer fournie par le service d'envoi, par exemple `smtps://utilisateur:mot-de-passe@smtp.example.org:465` avec les identifiants encodés pour une URL |
| MAIL_FROM | Adresse d'envoi autorisée chez le fournisseur SMTP |
| PORT | Port HTTP interne, par défaut 3000 |

Sur le serveur autonome, les inscriptions sont bloquées hors démonstration sans configuration SMTP. Les mots de passe sont dérivés avec scrypt et un sel individuel. Le code expire au bout de dix minutes ou de cinq essais. Les sessions durent trente jours. Les demandes de confirmation en attente sont conservées en mémoire. Un redémarrage impose de recommencer l'inscription en cours.

Avant une ouverture au public, prévoir les sauvegardes SQLite, une politique de confidentialité et de conservation, la suppression de compte, la récupération de mot de passe, des limites de trafic adaptées au proxy et un dispositif de modération. Vérifier la disponibilité commerciale du nom. Ne pas exposer le répertoire data.

## Fonctionnement

- Les trois défis disponibles sont ceux d'aujourd'hui, d'hier et d'avant-hier. La rotation associe à chaque date un mode parmi 501, 701, 301, Count Up et Sprint.
- Le 501 et le 701 se terminent sur un double. Le 301 accepte la sortie libre. Entrer le total de chaque volée et le nombre de fléchettes de la finition. Une volée annulée compte pour trois fléchettes. Une saisie est déclarative, le serveur vérifie la cohérence des totaux et des fins de partie.
- Le Count Up dure huit volées par joueur et le Sprint cinq. Le total le plus élevé gagne. Pour les formats à décompte, le classement privilégie le moins de fléchettes.
- De un à trois joueurs se relaient sur un appareil. Le compte du premier joueur reçoit les statistiques. En décompte, ce joueur doit gagner pour valider son défi. Les autres joueurs sont des invités locaux. Chaque compte peut enregistrer un seul résultat par date de défi. Les parties libres sont indépendantes.
- La partie en pause et les résultats invités sont conservés dans le navigateur. Après connexion, le joueur peut transférer ses résultats vers son compte. Les défis expirés ou déjà validés deviennent des parties libres. Les dates de ces parties correspondent au transfert.
- Le classement affiche les pseudos et résultats des 100 premiers et ta position si elle est au-delà. Les demandes d'amitié se font par pseudo exact. La comparaison entre amis nécessite une invitation acceptée.

## Vérification

```sh
npm run check
```

Cette commande lance les tests de règles et de l’API cloud sur PostgreSQL embarqué, la compilation, le test SMTP et le parcours navigateur. Le test SMTP utilise un serveur de réception local et une base temporaire. Le test navigateur demande une compilation préalable et Chromium sous /usr/bin/chromium ou un chemin fourni via CHROMIUM. Il utilise un serveur séparé et trois comptes fictifs. Les ports 3717 et 3718 doivent être disponibles.

## Structure

- server.js gère les sessions, l'inscription, la persistance et les classements.
- src/game.js porte les règles communes au client et à l'API.
- src/main.jsx, src/ui.jsx et src/match.jsx contiennent l'interface React.
- artwork conserve les illustrations sources en PNG.
- public contient le logo SVG, les illustrations WebP créées pour le projet, les icônes et le manifeste.
- Les polices Inter et Barlow Condensed sont servies localement via Fontsource. Les icônes d'interface proviennent de Lucide.
