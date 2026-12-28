# Dartly 1.1

Application web de défis quotidiens de fléchettes en français. L’horloge de référence est celle de Paris.

[Jouer sur Netlify](https://dartly-spk9.netlify.app/) · [Versions](CHANGELOG.md) · [Guide de publication](docs/versions.md) · [Aperçu mobile](docs/mobile.png)

![Écran d’accueil de Dartly avec le défi et les statistiques](docs/desktop.png)

## Bull à 50 points et sorties en une fléchette

Les **défis quotidiens 301, 501 et 701** se jouent automatiquement en **MyBeer**, y compris les rattrapages. Le cœur et l’anneau extérieur valent chacun 50 points. À 50 restants, toute la zone centrale s’allume pour finir en une fléchette. La finition reste libre au 301 et en double au 501 et au 701.

<img src="docs/defi-mybeer.png" width="270" alt="Défi quotidien 501 MyBeer avec Bull à 50 points pour tous les joueurs">

Dans **Jouer**, choisis le 301, le 501 ou le 701 et coche **Bull à 50 points** avant de commencer. Cette option d’entraînement pour les tournois MyBeer donne 50 points au cœur comme à l’anneau extérieur. Les deux permettent de sortir sur un double. Sans la case, l’anneau extérieur vaut 25 et seul le cœur à 50 compte comme double.

Le choix s’applique à tous les joueurs et se conserve à la reprise de la partie. Il existe aussi au début du tournoi local en 301. Les statistiques distinguent les variantes. Au clavier, indique le total réel de la volée, par exemple 150 pour trois Bulls à 50.

**Sortie en 1** apparaît dès qu’une seule fléchette peut suffire. La cible tactile et la grille de Dartly Vision indiquent toutes les possibilités en vert. Avec 12 points restants, la finition libre autorise le simple 12, le double 6 et le triple 4. En double obligatoire, seul le double 6 s’allume. Les repères se mettent à jour après un lancer, une annulation ou une correction.

<img src="docs/bull-option.png" width="270" alt="Case Bull à 50 points activée en 301 double"> <img src="docs/bull-50.png" width="270" alt="Le centre complet s’allume pour finir à 50 en mode Bull à 50 points"> <img src="docs/sortie-12.png" width="270" alt="Les deux parties du simple 12, le double 6 et le triple 4 en surbrillance">

## Cricket

Dans **Jouer → Cricket**, la cible et la feuille de marques suivent le joueur actif, dès chaque lancer. Les doubles et triples restent visibles grâce aux bandes claires.

- **Violet** — Il te manque encore des marques pour fermer ce secteur. Il en faut trois. Le Bull extérieur compte pour une marque, le cœur pour deux.
- **Vert avec un +** — Tu as fermé ce secteur et au moins un adversaire doit encore le fermer. Tu peux y marquer des points.
- **Gris hachuré** — Tout le monde a fermé ce secteur. Il reste possible d’y saisir un impact. Les autres numéros hors jeu restent sombres.

Sur cet exemple à trois, Lucie a déjà une marque sur le 18. Son triple lui donne les deux marques restantes et 18 points, car Nina peut encore fermer le 18. Son simple 19 rapporte 19 points de plus. En solo, le compteur indique combien de secteurs tu as fermés sur sept.

<img src="docs/cricket.png" width="320" alt="Cricket à trois. Le 20 est fermé pour tous. Le 19 et le 18 rapportent des points. Les autres zones violettes restent à fermer.">

## Dartly Vision · bêta

1. Lance une partie et ouvre **Dartly Vision** sous la cible. Si tu utilises le clavier, repasse par **Afficher la cible**. Active d’abord le mode TV ou les annonces vocales si tu les souhaites.
2. Place le téléphone sur un support fixe **à l’écart des lancers et des rebonds**, sans personne près de la cible. Prévois un bon éclairage et un léger angle de vue pour distinguer chaque pointe. La caméra arrière est privilégiée. L’accès nécessite HTTPS ou localhost.
3. Cadre la cible vide avec le 20 en haut. Essaie **Détecter** sur les anneaux rouges et verts. Le motif se répétant tous les 36°, vérifie le 20. Déplace la grille et ses quatre points sur le bord extérieur des doubles 20, 6, 3 et 11. Contrôle le centre et les triples avant de confirmer. L’option **Mémoriser** conserve seulement les quatre positions normalisées. Décoche-la puis confirme pour les effacer.
4. Attends le point vert **Prêt pour le lancer**. Si la stabilisation reste bloquée, le bouton **Cible vide** apparaît après quelques secondes. Appuie dessus uniquement si la cible est vide et la grille alignée. Vision prend cette image comme référence et demande une confirmation pour les tirs de la volée. Lance une fléchette à la fois. En mode **Assisté**, vérifie chaque proposition. En **Auto**, les pointes nettes et stables sont ajoutées directement. Un doute ou un fil proche impose une intervention. Le pourcentage indique la qualité des indices visuels, sans garantie statistique.
5. Si le message **Analyse du mouvement** persiste après un lancer, laisse la fléchette en place et touche **Analyser**. Ce bouton relance la comparaison sur l’image courante, sans valider le score. Si aucun impact n’est visible, vérifie le cadrage. Pour corriger, touche la pointe ou sélectionne une zone voisine. Pour changer un tir déjà ajouté, touche son numéro, puis sa position sur la vidéo. Un rebond peut passer inaperçu. Vérifie les scores et saisis **Raté** si nécessaire. Un échec hors champ ne peut pas être détecté. Valide la volée, même en cas de dépassement ou de finition anticipée, puis retire les fléchettes en toute sécurité.
6. Si le téléphone bouge ou si la lumière change, utilise **Recaler** avec la cible vide. Des pointes cachées, deux lancers rapprochés, une main devant la cible, la compression vidéo et les ombres peuvent empêcher la détection. Reviens à la saisie tactile à tout moment. En mode économie le traitement passe de huit à quatre images par seconde au maximum.

Le navigateur utilise une image carrée de 800 px de côté au plus. Les images de référence et de travail sont temporaires et locales. Elles sont abandonnées à la fermeture ou au passage en arrière-plan. Le score et les positions de jeu suivent les mêmes règles que la saisie au toucher. Le mode TV ne reçoit aucune image. La dictée est indépendante et requiert un consentement distinct.

<img src="docs/vision-calibration.png" width="300" alt="Repères de calibration sur une cible simulée"> <img src="docs/vision-fil.png" width="300" alt="Proposition de triple près du fil dans un essai synthétique">

<img src="docs/vision-analyse.png" width="300" alt="Indicateur vert et analyse à la demande sur cible simulée"> <img src="docs/dictee-ios.png" width="300" alt="Prévisualisation du score proposé après la saisie sur iPhone">

### Validation

`npm run build && npm run vision` teste le parcours Chromium avec un flux simulé. `npm test` couvre notamment dimensions réglementaires, perspective, lancers, retraits et mouvements. Les tests incluent huit séquences avec divers niveaux de bruit, de scintillement et de déplacement de l’image, ainsi qu’une stabilisation forcée. Les captures ci-dessus utilisent des simulations. Aucun enregistrement réel autorisé n’était disponible dans le projet pour cette version.

Pour mesurer la fiabilité, comparer les propositions **avant correction** au score relevé à la main. Séparer chaque configuration de téléphone, angle et éclairage. Noter les lancers manqués, doublons, erreurs automatiques, demandes de confirmation, pointes masquées et rebonds sur iPhone et Android. Vérifier aussi la coupure de la caméra en arrière-plan. Ne partager aucune vidéo sans consentement.

## Coach et entraînements

Ouvre **Statistiques**, choisis une période et touche une zone de la carte pour l’isoler. Les écarts comparent les deux périodes consécutives de même durée, selon la date de jeu à Paris. Les finitions comptent les volées classiques où il était possible de terminer en trois fléchettes ou moins. Les totaux saisis au clavier contribuent aux moyennes. Ils ne fournissent aucune position sur la cible.

Le coach connaît les zones visées uniquement dans les exercices avec une consigne. Il mesure la dispersion à partir de trois impacts localisés. Dès six essais sur une zone, il propose de travailler celle qui a le plus faible taux de réussite. Essaie **S’entraîner** pour lancer cinq volées en cinq minutes. La saisie et les pauses comptent dans le délai. Tu peux terminer à ton rythme une fois le temps écoulé.

Dans **Jouer**, choisis la finition libre ou sur double en 301, 501, 701 ou 1001. Les règles des défis restent fixes. Essaie aussi les triples, le centre ou une zone personnalisée.

<img src="docs/coach.png" width="300" alt="Coach et exercice conseillé"> <img src="docs/timed.png" width="300" alt="Entraînement chronométré sur le triple 20">

## Boutique et inventaire

Depuis l’accueil ou ton profil, ouvre **Boutique**. Les invités peuvent parcourir le catalogue. Connecte-toi pour acheter avec les pièces du jeu et équiper tes objets. Touche le solde pour consulter tes gains et tes dépenses.

| Action | DartCoins |
| --- | ---: |
| Valider un défi quotidien | 50 |
| Obtenir un succès | 100 |
| Gagner la course du week-end entre amis | 300 |
| Valider sept jours consécutifs, par tranche complète | 500 |

Les jours rattrapés et les anciennes parties enregistrées comptent. Une victoire du week-end conserve aussi ses 250 XP et ses fléchettes en or. Un coffre bronze se débloque tous les trois défis et un argent tous les sept. Chaque victoire entre amis donne un coffre or. Le 501 en neuf fléchettes et trois doubles Bull dans une volée offrent chacun un coffre légendaire. Le coffre épique récompense le top 10 % de chaque saison mensuelle.

Les coffres contiennent un équipement et des pièces. Un doublon donne en plus la moitié du prix de l’objet. Les reçus sont privés et conservés dans le champ JSONB existant du joueur sur PostgreSQL. Le serveur recalcule les gains et effectue une écriture conditionnelle, y compris si plusieurs appareils sont connectés. La démo SQLite effectue une copie locale de sauvegarde avant de créer sa table de reçus sur une base peuplée. `npm run atelier` régénère les fléchettes, les avatars et la pièce SVG.

<img src="docs/boutique.png" width="300" alt="Catalogue de fléchettes"> <img src="docs/coffres.png" width="300" alt="Coffres et conditions d’obtention">

## Club et confidentialité

Dans **Amis → Mon club**, consulte les réactions et les records du fil, crée une ligue privée avec son blason et lance un duel en 24 h. Touche le nom de ton adversaire pour voir votre bilan ou choisis **Revanche** pour défier à nouveau un ami. Les deux participants voient leurs duels communs même si les profils sont privés. Les ligues se rejoignent avec un code privé, un lien ou son QR. Ne transmets l’invitation qu’aux membres souhaités.

Dans le profil, déplie **Confidentialité et activité**. Les statistiques sont privées par défaut. Tu peux les réserver aux amis ou les ouvrir à tous les joueurs connectés. Les résultats des défis sont publics et apparaissent par défaut dans le fil de tes amis. Tu peux couper la publication dans le fil et les réactions. L’indicateur de présence est facultatif. Il signale les trois dernières minutes d’activité, sans révéler l’heure de ta dernière visite.

Depuis le classement d’un défi terminé, choisis **Affronter mon fantôme**. Pour proposer ton fantôme à tes amis depuis leur fil, active le partage des défis et **Fantôme entre amis**. L’autre joueur reçoit uniquement les scores de tes volées, ton pseudo, le mode et le résultat. Cette copie reste utilisable pendant la partie, y compris si elle est en pause. Le serveur vérifie l’amitié et les réglages à chaque nouveau départ. Les coordonnées et les coéquipiers restent privés.

Dans **Sécurité et code de secours**, le changement de mot de passe demande le mot de passe actuel et déconnecte les autres appareils. Génère ensuite un nouveau code de secours, car l’ancien est invalidé. Ces services de compte et de club utilisent l’API Netlify.

<img src="docs/club.png" width="300" alt="Choix du blason dans le club">

## Modifier son pseudo

Ouvre ton profil en touchant ton avatar, puis **Modifier mon pseudo**. Indique un pseudo disponible de 3 à 18 caractères (lettres sans accent, chiffres, tiret ou tiret bas), confirme avec ton mot de passe actuel et touche **Enregistrer**. Sur le site, utilise ensuite ce nouveau pseudo pour te connecter ou récupérer ton compte. Les amis et les classements affichent le nouveau nom à leur prochaine actualisation. Les feuilles des parties terminées conservent les noms de l’époque.

## Calendrier des défis

Ouvrir **Calendrier** depuis l’accueil, la série en cours ou le classement. Balayer les dates horizontalement ou utiliser les boutons pour changer de mois. Le bouton **Aujourd’hui** revient au défi du jour. Une fois la grille sélectionnée, les flèches du clavier changent la date et les touches Page précédente et Page suivante changent le mois.

Le compteur indique les défis réussis dans le mois affiché. Choisir une date pour jouer, reprendre une partie, consulter un résultat ou voir le classement. Les défis à venir sont consultables et s’ouvrent à minuit, heure de Paris.

<img src="docs/calendrier.png" width="325" alt="Calendrier de décembre et défi du jour sur téléphone">

## Saisir une volée

Dans **Jouer**, sélectionne un mode. Touche chaque zone atteinte ou maintiens le doigt et glisse pour viser avec la loupe. Relâche pour inscrire la fléchette. Touche sa case sous la cible pour la corriger avant validation. Le clavier accepte aussi les totaux de volée pour les parties classiques. La carte de précision utilise les impacts positionnés au toucher ou avec Vision. Un total, une zone dictée ou une zone voisine choisie sans position exacte ne crée aucun point artificiel.

<img src="docs/saisie.png" width="325" alt="Cible tactile avec trois fléchettes et décompte en direct du 501">

- Les statistiques se filtrent par période et par mode. Ouvre la jauge de niveau pour consulter les 200 succès et changer de cible ou de fléchettes.
- Les entraînements comprennent Cricket, Shanghai, Killer, Around the Clock, Bob’s 27, les doubles, les finitions et le défi du week-end. Un tournoi en 301 accepte quatre ou huit personnes et reste sur cet appareil.
- Sur Netlify, **Amis** regroupe les duels de 24 h, les ligues privées et les réactions. Les invitations fonctionnent par code, lien et QR code. Les classements des défis restent publics.
- Les points de classement périodique valent 5, 3 et 2 pour les trois premières places de chaque défi et 1 pour les autres. Le classement d’une ligue se calcule entre ses membres.

## Records et séries

À la fin d’une partie, la fléchette vient fissurer la cible avant de laisser place au trophée. Le meilleur résultat apparaît sur la carte de victoire. Depuis l’accueil, **Installation, effets et rappels** permet de réduire les animations et de choisir les sons et les vibrations sur les appareils compatibles. Le réglage de réduction des animations du système est aussi respecté.

Touche la flamme en haut de l’écran pour connaître ta progression vers le prochain bonus de 500 DartCoins. Son apparence change après 3, 7, 14 et 30 jours consécutifs.

<img src="docs/impact.png" width="300" alt="Fléchette et éclats de cible au moment de l’impact"> <img src="docs/victoire.png" width="300" alt="Trophée et record personnel de 750 points sur une partie simulée">

## Saisons et records

Connecte-toi sur Netlify puis ouvre **Classement → Divisions et records**. Chaque mois, tes points des défis mondiaux déterminent ta division. Les seuils de Bronze, Argent, Or, Platine, Diamant et Légende sont respectivement 0, 10, 20, 35, 60 et 90 points. Chaque mois commence à zéro. Ta nouvelle division finale est comparée à celle du mois précédent. Ton rival est le joueur dont les points et le nombre de participations sont les plus proches des tiens. Filtre sur tes amis pour trouver un rival dans ton cercle. Le rang affiché reste mondial.

Le 3 du mois suivant à minuit à Paris, tous les jours sont clos, y compris les deux derniers jours en rattrapage. La première consultation des saisons ou de la boutique après la clôture enregistre les résultats définitifs de tous les participants. Cette opération est également effectuée avant la suppression d’un compte. Chaque participant dans les 10 % de tête, arrondis au supérieur et ex æquo compris, gagne un coffre épique unique. Les trophées restent visibles dans les archives.

Les records comparent les meilleures parties classées de chaque format. Les parties libres restent privées. Le calendrier indique les records personnels par ordre des jours de défi et les victoires du week-end. Le bilan mensuel inclut les pièces issues des défis, des séries complètes de sept jours et des courses remportées.

<img src="docs/saisons.png" width="300" alt="Six divisions et leurs emblèmes">

## Course du week-end et collection

Ouvre **Défi du week-end** depuis l’accueil, le classement ou les amis. La course classée est en solo avec un compte. Joue cinq volées de trois fléchettes du samedi à 0 h au dimanche à 23 h 59, heure de Paris. Les formats alternent dès le 26 décembre 2026. **Défi du 20** compte les simples, doubles et triples 20. **La descente** demande un secteur par volée du 20 au 16. **Course au bull** compte 25 pour le centre extérieur et 50 pour le cœur. Les essais sont illimités. Ton meilleur score est affiché avec ton pseudo. Synchronise tes parties avant la clôture. Les parties libres et les anciennes séances d’entraînement ne sont pas classées.

Du lundi au samedi inclus, dans **Entre amis**, pronostique le vainqueur de la prochaine clôture. Tu peux modifier ton choix jusqu’à la fin du samedi. Aucune mise ni récompense. Dans ton profil, coche **Course du week-end** puis enregistre ton rappel pour recevoir aussi les alertes du samedi et du dimanche.

Le classement mondial est séparé de la course entre amis. Chacun concourt avec ses amis acceptés à la clôture. Il faut au moins un ami participant pour gagner un cadeau. En cas d’égalité pour la première place, chaque premier reçoit 250 XP et débloque définitivement les fléchettes en or. La récompense apparaît dans la course et dans **Mes succès → Équipement**. Les résultats entre amis sont enregistrés à la première consultation après la clôture ou avant une modification des amitiés ou une suppression de compte. Les récompenses s’appliquent automatiquement une seule fois par édition.

Les 21 séries regroupent 200 succès, avec cinq raretés et neuf secrets dont le nom et la condition restent cachés jusqu’à leur obtention. Chaque succès donne un avatar, 100 XP et 100 DartCoins. Les huit premiers succès restent les seuls prérequis de Collectionneur. Les statistiques d’impact nécessitent une position sur la cible tactile ou une pointe localisée dans Vision. `npm run awards` régénère les 191 illustrations SVG de la collection à partir des emblèmes Lucide. Leur licence se trouve dans `artwork/LUCIDE-LICENSE.txt`.

<img src="docs/course.png" width="300" alt="Exemple de course entre amis"> <img src="docs/succes.png" width="300" alt="Collection de succès du week-end">

## Événements

La carte **Événement** de l’accueil ouvre le championnat en cours. Les participants contribuent une fois par défi quotidien. Les compteurs de la communauté et les dix premières places sont accessibles aux joueurs connectés sur Netlify. Les jours de rattrapage restent attribués à leur événement d’origine.

La Saint-Patrick se joue du 14 au 20 mars, Halloween du 25 au 31 octobre, l’Avent du 1er au 24 décembre et Noël du 25 au 31 décembre. En dehors de ces périodes, la coupe mensuelle rassemble les défis du mois. La collection limitée compte dix avatars à obtenir lors de ces événements. Le cumul de participations repart à zéro à chaque édition. Les avatars gagnés restent disponibles dans **Équipement**. Une édition commencée après l’ouverture de l’application peut être partielle.

Le premier samedi du mois et le dimanche qui suit, chaque défi quotidien donne 150 XP au lieu de 75. Les points des succès et les autres récompenses restent inchangés. Les dates, seuils et objectifs se configurent dans `src/events.js`. Les jours personnels sont ceux de la date du défi à Paris. Les succès horaires utilisent la date de réception du score par le serveur pour un compte connecté. Les parties hors ligne peuvent donc compter à l’heure de la synchronisation.

<img src="docs/evenement.png" width="300" alt="Collection de l’Avent"> <img src="docs/medailles.png" width="300" alt="Succès du coach">

## Mode TV, voix et cartes

En partie sur un compte Netlify, touche **Mode TV → Créer un code privé**. Ouvre [l’écran TV](https://dartly-spk9.netlify.app/#tv) sur ton second appareil et saisis le code, ou scanne le QR. Un seul spectateur peut rejoindre dans les trois minutes. Ne diffuse le code qu’à la personne de ton choix. La TV reçoit les noms, lancers et scores, sans accès à ton compte. L’affichage se rafraîchit environ toutes les cinq secondes quand l’écran est visible. Le mode consomme des requêtes réseau pendant son utilisation.

Touche **En diffusion → Arrêter la diffusion** pour couper le partage. Il se coupe aussi au retour à l’accueil, à la mise en pause et à l’ouverture d’un nouveau partage. Si le réseau se coupe brusquement, le dernier affichage peut rester accessible jusqu’à l’expiration de la session de deux heures. Les données temporaires expirées sont nettoyées lors du passage suivant de la fonction de rappel. Les clés d’accès sont aléatoires et conservées sous forme d’empreintes sur le serveur.

**Sur iPhone et iPad**, touche **Dicter un lancer** ou **Dicter le total**, puis le micro du clavier iOS. Vérifie le résultat proposé et touche **Confirmer la dictée**. Tu peux aussi écrire ta réponse si le micro du clavier est désactivé. Dartly ne demande pas le micro du navigateur dans ce parcours. Les réglages de dictée du système s’appliquent. L’analyse vidéo attend la fin de la saisie pour éviter les doublons.

Sur les autres appareils compatibles avec la reconnaissance vocale, touche **Dicter un lancer** puis dis « triple vingt », « double seize », « bull » ou « raté ». Au clavier, **Dicter le total** remplit la saisie. Vérifie avant de valider. Chaque écoute est ponctuelle. Dartly ne stocke aucun son. Le moteur du navigateur peut envoyer l’audio à son fournisseur. Les zones dictées contribuent au score et à la précision par zone. La carte et la dispersion les excluent car leur position exacte est inconnue.

Après une partie, **Partager mon score** crée une carte avec ton pseudo, ton avatar, tes résultats et les succès éventuels. Le portrait mesure 1 080 × 1 350 pixels et la story 1 080 × 1 920. Vérifie l’aperçu puis télécharge ou partage la carte.

<img src="docs/television.png" width="510" alt="Score du 501 sur grand écran">

## Sur téléphone

Utiliser le menu de Chrome sur Android ou **Partager → Sur l’écran d’accueil** dans Safari sur iPhone. Après une première visite en ligne et la mise en cache, la cible fonctionne sans réseau. Les résultats restent sur cet appareil en attendant une reconnexion au même compte. Un défi expiré ou déjà validé passe en partie libre. L’historique complet et les fonctions sociales nécessitent le réseau. Dans les réglages de ton profil, tu peux conserver jusqu’à 40 parties récentes sur cet appareil, activer les commandes pour gaucher et choisir tes effets.

Les rappels nécessitent un compte, un navigateur compatible et une autorisation explicite. Sur iPhone, ouvrir l’application depuis son icône. La fonction planifiée vérifie les défis à 9 h, 13 h et 19 h à Paris. Les tests simulent l’envoi.

## Déploiement Netlify

Le site de production utilise Vite, Netlify Functions et PostgreSQL. La configuration se trouve dans `netlify.toml`. Netlify sert uniquement le contenu compilé de `dist`. Les routes `/api/*` vont à `netlify/functions/dartly.mjs`, qui vérifie les sessions et les parties côté serveur. Les migrations ordonnées de `netlify/database/migrations` sont appliquées par Netlify au déploiement.

- Un invité peut jouer sans créer de compte. Les parties invité restent propres au navigateur et au domaine.
- Sans SMTP, la création de compte utilise un pseudo public et un mot de passe. Aucun e-mail n’est recueilli. Générer un code de secours dans **Profil → Sécurité et code de secours** et le conserver en lieu sûr. Chaque code remplace le précédent et fonctionne une seule fois. La suppression du compte est aussi disponible ici.
- Pour demander une adresse vérifiée aux nouvelles inscriptions, configurer les deux variables secrètes `SMTP_URL` et `MAIL_FROM` pour les fonctions Netlify puis redéployer. Les anciens comptes pourront toujours utiliser leur pseudo.
- La démo locale et le site Netlify utilisent des bases séparées. Ne jamais téléverser le dossier `data`, les fichiers SQLite ou les fichiers de secrets.
- La version de production est déployée manuellement pour maîtriser les crédits. Les tests GitHub Actions et les tags Git ne publient pas une nouvelle version sur Netlify.

## Lancement local

Utiliser Node.js 24 et npm. Exécuter les commandes depuis la racine du dépôt.

```sh
npm ci
npm run build
npm run preview
```

Ouvrir http://localhost:3000. Le serveur écoute sur toutes les interfaces. Réserver la démonstration à un réseau privé. Les fonctions de club, de sécurité du compte et de rappel sont propres à la version Netlify. La démo affiche le code de confirmation dans l'interface et utilise une base SQLite distincte dans data/demo.sqlite. Utiliser uniquement des identifiants fictifs. Lancer à nouveau la compilation après avoir modifié les sources du client.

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
- Le 501 et le 701 se terminent sur un double. Le 301 accepte la sortie libre. La cible calcule le total et le nombre de fléchettes. Au clavier, renseigner la volée et le nombre de fléchettes de la finition. Une volée annulée compte pour trois fléchettes. Une saisie est déclarative, le serveur vérifie la cohérence des totaux et des fins de partie.
- Le Count Up dure huit volées par joueur et le Sprint cinq. Le total le plus élevé gagne. Pour les formats à décompte, le classement privilégie le moins de fléchettes.
- De un à trois joueurs se relaient sur un appareil. Le compte du premier joueur reçoit les statistiques. En décompte, ce joueur doit gagner pour valider son défi. Les autres joueurs sont des invités locaux. Chaque compte peut enregistrer un seul résultat par date de défi. Les parties libres sont indépendantes.
- La partie en pause et les résultats invités sont conservés dans le navigateur. Après connexion, le joueur peut transférer ses résultats vers son compte. Les défis expirés ou déjà validés deviennent des parties libres. Les dates de ces parties correspondent au transfert.
- Le classement affiche les pseudos et résultats des 100 premiers et ta position si elle est au-delà. Les demandes d'amitié se font par pseudo exact. La comparaison entre amis nécessite une invitation acceptée.

## Vérification

```sh
npm run check
```

Cette commande lance les tests de règles et de l’API cloud sur PostgreSQL embarqué, la compilation, le test SMTP et les parcours navigateur sur SQLite et PostgreSQL embarqué. Le test SMTP utilise un serveur de réception local et une base temporaire. La vérification publique facultative est décrite dans [le guide de publication](docs/versions.md). Le test navigateur demande une compilation préalable et Chromium sous /usr/bin/chromium ou un chemin fourni via CHROMIUM. Il utilise un serveur séparé et trois comptes fictifs. Les ports 3717 et 3718 doivent être disponibles.

## Structure

- server.js gère les sessions, l'inscription, la persistance et les classements.
- api contient les routes de la version Netlify. Les fonctions sont dans netlify/functions.
- src/game.js, src/practice.js et src/darts.js portent les règles communes au client et à l’API.
- src/Board.jsx dessine la cible et src/Scorer.jsx gère la saisie.
- scripts/offline.mjs génère le service worker à partir des fichiers compilés et de scripts/worker.js.
- src/main.jsx, src/ui.jsx et src/match.jsx contiennent l'interface React.
- artwork conserve les illustrations sources en PNG.
- public contient le logo SVG, les illustrations WebP créées pour le projet, les icônes et le manifeste.
- Les polices Inter et Barlow Condensed sont servies localement via Fontsource. Les icônes d'interface proviennent de Lucide.
