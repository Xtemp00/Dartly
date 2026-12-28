# Historique des versions

## [1.1.1] — Défis quotidiens MyBeer

- En 301, 501 et 701, les défis du jour et les rattrapages passent automatiquement en **MyBeer**. Le cœur et l’anneau extérieur valent 50 points et permettent de finir à 50. La finition reste libre au 301 et en double au 501 et au 701.
- Les succès et les classements prennent en compte les défis MyBeer. En partie libre, la case **Bull à 50 points** reste facultative. Les autres défis gardent leurs règles.
- Les résultats validés sont conservés. Les anciens défis classiques encore ouverts passent en MyBeer si aucune volée n’est enregistrée. Avec des volées déjà saisies, la reprise ou la synchronisation se fait en partie libre pour préserver les scores. Aucune migration de données.

## [1.1.0] — Bull à 50 points et sorties en une fléchette

- La case **Bull à 50 points** est disponible en 301, 501 et 701 libres ainsi que dans les tournois locaux en 301. Les deux anneaux permettent de finir à 50, même en double obligatoire. La règle classique reste sélectionnée par défaut.
- **Sortie en 1** indique chaque zone gagnante sur la cible et dans Dartly Vision. Les repères suivent les corrections et les annulations. La finition double exclut les simples et les triples.
- Le clavier, la dictée, la TV et l’historique tiennent compte de la variante. Les défis classés et les anciennes parties gardent leurs règles. Aucune migration de données.

## [1.0.2] — Cible de Cricket et feuille de marques

- En Cricket, les secteurs à fermer apparaissent en violet. Le vert et le signe « + » signalent les secteurs qui rapportent des points. Une fois fermés par tous, ils deviennent gris et hachurés. Ces repères couvrent aussi le Bull.
- La cible et le tableau suivent le joueur actif après chaque fléchette, correction et changement de tour. Chaque lancer distingue les marques des points gagnés. En solo, le compteur indique les secteurs fermés sur sept.
- Les règles de score restent identiques. Les parties en cours sont compatibles et aucune migration de données n’est nécessaire.

## [1.0.1] — Dictée iOS et stabilisation de Vision

- **Dictée sur iPhone et iPad.** Touche « Dicter un lancer », utilise le micro du clavier, puis vérifie la zone et le score avant de confirmer. Dartly n’ouvre plus le moteur de reconnaissance vocale du navigateur sur ces appareils. Une panne de l’annonce sonore ne bloque plus la validation de la volée.
- **Dartly Vision en bêta.** Le filtre distingue mieux le bruit vidéo du mouvement et compense de petits décalages de la caméra. Le score reste à confirmer si l’image a dû être corrigée. La détection se met en pause pendant la dictée.
- **En cas de blocage.** Confirme « Cible vide » uniquement si aucune fléchette n’est plantée. Après un lancer, « Analyser » compare l’image à la référence et te laisse vérifier ou déplacer la pointe.
- Les contrôles utilisent Chromium avec un profil iPhone simulé et des séquences synthétiques. La dictée iOS, les performances et la précision sur cible réelle restent à vérifier sur appareil. Aucun changement de schéma ni envoi d’image.

## [1.0.0] — Première version stable

- Les étapes 0.20 et 1.0 sont réunies. La cible se fissure à l’arrivée de la fléchette. Le record, la progression de niveau et le podium ont chacun une animation. La flamme et sa jauge suivent les défis consécutifs.
- Une correction tactile reste disponible juste après un retrait ou un rebond. Même une brève occultation suspend la validation automatique. Vision reste en bêta jusqu’aux essais sur cible physique.
- Les contrôles couvrent les préférences de mouvement réduit, les corrections successives de lancers et la libération de la caméra. Ajout du contrôle explicite du site via `npm run verify:production`.
- Publication groupée sur Netlify avec les 200 succès, les événements, la TV, la voix et Vision. Aucun changement du schéma PostgreSQL existant.

## [0.19.0] — Dartly Vision en bêta

- Dans une partie, **Dartly Vision** ouvre un guide de placement du téléphone pour les cibles classiques. Détection des anneaux, calibration manuelle de quatre repères et correction de perspective.
- Les modes Assisté et Auto proposent un score à partir de la pointe détectée. Confirme les situations ambiguës et les impacts proches d’un fil. Corrige au toucher, dicte une zone ou reviens à la saisie manuelle.
- La vidéo est traitée sur l’appareil, sans envoi ni sauvegarde. La caméra s’arrête en quittant l’écran. Seuls les repères peuvent être mémorisés avec ton accord.
- Les étapes 0.17 à 0.19 sont regroupées. Aucun changement de schéma. Les essais utilisent des images et un flux synthétiques. **Vision reste en bêta** en attendant des mesures sur cible physique.

## [0.16.0] — Mode TV, voix et cartes de score

- Diffuse une partie sur un second écran avec un QR ou un code à usage unique, valable trois minutes. Le spectateur n’a pas besoin de compte. La diffusion en lecture seule expire après deux heures au plus.
- Dicte une zone ou un total en français sur navigateur compatible. Les annonces vocales restent réglables. La reconnaissance du navigateur peut utiliser son service en ligne et demande un accord avant la première écoute.
- Partage une carte PNG en portrait ou en story. Aperçu et téléchargement fonctionnent hors connexion après mise en cache des ressources.
- Sur téléphone, joue en paysage, déplace les commandes pour le pouce gauche et active si tu le souhaites la conservation locale de 40 parties récentes au maximum.
- Essais automatisés avec deux navigateurs locaux, microphone simulé et base PostgreSQL isolée. Aucun changement de schéma.

## [0.15.0] — 200 succès et événements

- La collection passe de 81 à 200 succès illustrés, avec cinq raretés et neuf secrets. Les anciennes médailles conservent leurs identifiants. L’historique des parties compte, selon les informations effectivement saisies.
- Les défis de la Saint-Patrick, d’Halloween, de l’Avent et de Noël débloquent dix avatars saisonniers. Une fois obtenus, ils restent équipables après l’événement.
- Suis l’objectif de la communauté et les dix premiers du championnat. Le premier week-end de chaque mois, le défi quotidien vaut 150 XP. Les pièces ne sont pas multipliées.
- Les récompenses sont calculées depuis les parties validées, sans migration. Les nouveaux tests couvrent les conditions secrètes, les changements d’année, les avatars et le rendu sur téléphone.

## [0.14.0] — Saisons, calendrier et courses

- Les défis quotidiens alimentent six divisions mensuelles illustrées, de Bronze à Légende. Suis ton rival, tes records classés, les podiums et tes trophées depuis **Classement**.
- Le classement mondial se fige le 3 du mois suivant, une fois les rattrapages terminés. Le top 10 % gagne un coffre épique. Le filtre entre amis conserve la place mondiale.
- Les courses du week-end alternent entre le Bull, le 20 et la descente du 20 au 16. Compare ton meilleur essai, suis les écarts et pronostique le vainqueur entre amis. Les alertes du week-end sont facultatives.
- Le calendrier repère les records, les victoires et les pièces gagnées en défi. Les deux jours de rattrapage restent disponibles.
- Publication Netlify groupée prévue avec les versions 0.12 et 0.13. Les archives de saison utilisent le stockage privé existant, sans migration.

## [0.13.0] — Club, profils et fantômes

- Choisis qui peut consulter ton profil, publier tes défis dans le fil ou affronter ton fantôme. La présence en ligne et le partage des volées sont désactivés par défaut.
- Retrouve les records de tes amis, tes réactions, le bilan de vos duels et une revanche en un geste. Les ligues privées proposent huit blasons originaux.
- Rejoue un défi terminé contre ton fantôme depuis le classement. Depuis le fil, joue contre un ami qui partage ses scores. Les parties restent libres.
- Modifie ton mot de passe dans le profil. Les autres sessions sont fermées et l’ancien code de secours est invalidé. Pense à en générer un nouveau.
- Ces ajouts utilisent les tables existantes sur Netlify. Les tests vérifient les autorisations, les appareils déconnectés et la conservation des équipements.

## [0.12.0] — Coach et entraînements

- Le 1001 rejoint les modes classiques. En partie libre, choisis une finition sur double ou une finition libre en 301, 501, 701 et 1001. Les défis classés gardent leurs règles.
- Travaille les triples, le centre ou la zone de ton choix sur 3 à 20 volées. Le contre-la-montre propose des séances de 1, 3 ou 5 minutes. Les suggestions de finition se simplifient pour les premiers niveaux.
- Le coach compare tes résultats sur 7, 30 ou 90 jours, mesure ta précision sur les cibles imposées et propose un exercice de cinq minutes. Touche un secteur pour isoler tes impacts.
- Les exercices et leur durée sont enregistrés avec les parties. Aucun changement de schéma de base de données.

## [0.11.0] — Boutique, DartCoins et coffres

- La boutique propose 40 objets cosmétiques, dont 15 fléchettes et 10 cibles. Prévisualise une pièce, achète-la avec les DartCoins du jeu et équipe-la depuis ton inventaire.
- Les défis, les succès, les séries et les victoires du week-end déjà enregistrés comptent. Touche ton solde pour consulter le détail.
- Les coffres bronze, argent, or et légendaire sont accessibles en jouant. Le coffre épique rejoindra les récompenses du top 10 % à l’arrivée des saisons.
- Les achats et les lots sont enregistrés côté serveur. Les doublons sont compensés. Les effets sonores et les vibrations sont facultatifs, les animations peuvent être réduites.
- Cette publication comprend aussi la modification du pseudo de la version 0.10.0. Aucun changement de schéma sur PostgreSQL.

## [0.10.0] — Pseudo modifiable

- Dans le profil, change ton pseudo en confirmant ton mot de passe actuel. Le nouveau pseudo sert aussi à la connexion et à la récupération du compte sur Netlify.
- Les scores, les succès, les liens d’amitié et les parties restent associés au même compte. Le pseudo se met à jour dans les classements, même pour les défis déjà joués.

## [0.9.0] — Collection et course entre amis

- 81 succès en neuf séries. Les 72 nouvelles illustrations servent aussi d’avatars. Les filtres séparent les médailles obtenues de celles à débloquer.
- Course du week-end classée sur le meilleur essai en solo, avec vues Monde et Entre amis. Les résultats des éditions précédentes restent consultables.
- 250 XP par victoire entre amis et fléchettes dorées permanentes dès la première. Les égalités en tête sont récompensées.
- Migration PostgreSQL `20261220153000_weekend.sql` et mise à jour automatique du schéma de la démo SQLite. Les parties libres existantes ne sont pas publiées.

## [0.8.0] — Calendrier mensuel

- Vue par mois, semaines du lundi au dimanche, navigation tactile et au clavier, retour direct à aujourd’hui.
- Compteur de réussites, repères pour les défis à rattraper, résultats et aperçu des défis à venir.
- Lancement et reprise de partie depuis le jour choisi. Consultation des classements antérieurs aux 30 derniers jours.
- Tests des années bissextiles, des changements de mois et du passage à la nouvelle année.

## [0.7.0] — Mobile et comptes

- Installation sur l’écran d’accueil, cache de l’application et synchronisation des résultats au retour du réseau.
- Rappel facultatif à 9 h, 13 h ou 19 h à Paris si le défi reste à jouer. Code de secours à usage unique et suppression du compte.
- Animation d’impact affinée, correction du décompte en Cricket solo, reprise des tournois et accès direct à une ligue après invitation.
- Migration PostgreSQL `20261220123000_mobile.sql` pour la récupération des comptes et les abonnements aux notifications.

## [0.6.0] — Entraînement et tournois

- Cricket, Shanghai, Killer, Around the Clock, Bob’s 27, Tour des doubles, Finitions et défi du week-end.
- Tableau local à élimination directe en 301 pour quatre ou huit joueurs.

## [0.5.0] — Club

- Profils publics facultatifs, comparaison des statistiques, activité des amis et réactions.
- Duels de 24 h, ligues privées, invitations par lien ou QR code, classements de la semaine et du mois.
- Migration PostgreSQL `20261220120000_club.sql` pour les préférences et les fonctions sociales.

## [0.4.0] — Progression

- Expérience, sept rangs, neuf succès illustrés, avatars et personnalisation des fléchettes, de la cible et de la victoire.
- Carte des impacts, réussite sur les doubles, filtres sur 7, 30 ou 90 jours et carte de score partageable.

## [0.3.0] — Cible tactile

- Cible vectorielle avec animation de chaque fléchette, loupe, correction par impact et historique détaillé.
- Scores rapides, suggestions de finition, annonces vocales, vibration et maintien de l’écran allumé selon le navigateur.

## [0.2.0] — Hébergement sur Netlify

- Client mobile et API sur le même domaine Netlify, avec base PostgreSQL distincte de la démo.
- Parties invité locales et comptes persistants par pseudo et mot de passe. Aucune récupération de mot de passe pour le moment.
- Vérification par code disponible lorsque le fournisseur SMTP est configuré. Le code de démonstration reste réservé à la version locale.
- Tests des sessions, de la confidentialité des scores, des amis et des classements avec PostgreSQL embarqué.

## [0.1.0] — Première version de test

- Défi quotidien, rattrapage des deux jours précédents et série de jours réussis.
- Parties libres en 301, 501, 701, Count Up et Sprint, en solo ou à deux ou trois sur le même appareil.
- Saisie par volée, vérification des finitions, correction et reprise de partie.
- Comptes, transfert des résultats invités, demandes d’amitié et classements.
- Statistiques, historique, illustrations et animation de victoire.

### À savoir

Le mode démo affiche le code de validation sur l’écran. Utiliser des identifiants fictifs. L’envoi réel nécessite un service SMTP. Seul le premier joueur enregistre son résultat sur son compte.

[0.1.0]: https://github.com/Xtemp00/Dartly/releases/tag/v0.1.0

[0.2.0]: https://github.com/Xtemp00/Dartly/releases/tag/v0.2.0

[0.3.0]: https://github.com/Xtemp00/Dartly/tree/v0.3.0
[0.4.0]: https://github.com/Xtemp00/Dartly/tree/v0.4.0
[0.5.0]: https://github.com/Xtemp00/Dartly/tree/v0.5.0
[0.6.0]: https://github.com/Xtemp00/Dartly/tree/v0.6.0
[0.7.0]: https://github.com/Xtemp00/Dartly/releases/tag/v0.7.0

[0.8.0]: https://github.com/Xtemp00/Dartly/releases/tag/v0.8.0

[0.9.0]: https://github.com/Xtemp00/Dartly/releases/tag/v0.9.0
