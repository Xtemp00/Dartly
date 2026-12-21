# Dartly · route vers la version 1.0

L'application en français sert les joueurs sur cible traditionnelle. La journée de référence est celle de Paris. Les nouveautés gardent la navigation tactile, le violet, le vert citron et les illustrations en relief. Les achats restent virtuels et cosmétiques.

## État de départ

- [x] 0.9.0 en production sur https://dartly-spk9.netlify.app/ avec 81 succès, calendrier, duels et course du week-end.
- [x] 0.10.0 sur main (a06ee29) avec modification du pseudo protégée par mot de passe.
- [x] 0.11.0 publiée avec le pseudo (6cf60ad). 21 tests, parcours Chromium locaux et vérification mobile de la boutique en production. Le compte utilisé pour les essais privés était fictif et local.

- [x] 0.12.0 (33b1027), 0.13.0 (f670b90) et 0.14.0 (08343ec) déployées ensemble sur le site existant. Les 30 tests et les parcours navigateur de la 0.14 ont réussi en CI. Script public, 6 emblèmes, 8 blasons, boutique, finition 1001 et cache revérifiés en session invitée.

## 0.11 · Boutique et récompenses

- [x] Calculer côté serveur les DartCoins issus de l'historique, 50 par défi, 100 par succès, 300 par victoire du week-end, 500 par tranche de sept jours consécutifs. Conserver les 250 XP et les fléchettes dorées.
- [x] Permettre l'achat, l'aperçu et l'équipement de 15 modèles de fléchettes et 10 cibles, de cadres, d'avatars, de titres et d'effets. Garantir l'unicité des achats sur deux appareils.
- [x] Animer le déblocage de coffres gratuits bronze, argent, or, épique et légendaire. Enregistrer les lots avant de les révéler et compenser les doublons.

- [x] Relier les droits au coffre épique au classement définitif des saisons en 0.14.

## 0.12 · Statistiques et entraînement

- [x] Analyser moyennes, zones, dispersion, doubles, triples, Bull, finitions et records sur 7, 30 et 90 jours avec comparaison de périodes et carte thermique interactive. Séparer cible visée, impact, raté et score sans position.
- [x] Proposer des exercices de cinq minutes, saisir la zone visée, adapter les finitions au niveau et aux fléchettes restantes. Ajouter 1001, entraînements triples et Bull, défis chronométrés et personnalisés, options de règles. Vérifier les modes et tournois existants.

## 0.13 · Vie du club

- [x] Profils, mot de passe, préférences et confidentialité, statut volontaire, palmarès, fil d'amis, réactions, duels, revanche, historique des confrontations, invitations, groupes privés avec logos et classements.

## 0.14 · Compétition

- [x] Saisons mensuelles, six divisions de Bronze à Légende avec emblèmes, promotions, relégations, récompenses du top 10 %, trophées et archives. Records par mode, classements global, amis, hebdomadaire et mensuel.
- [x] Fantôme volée par volée intégré au club en 0.13, sur les défis personnels ou partagés par les amis.
- [x] Rival de niveau similaire et pronostics gratuits.
- [x] Course du week-end avec compte à rebours, écarts, évolution du meilleur score, podium, alertes facultatives, historique et formats variés. Calendrier avec médailles, records, statistiques, récompenses et rattrapage à J−2.

## 0.15 · Collection et événements

- [x] 200 succès illustrés avec rareté et progression, dont des secrets, rétroactivité selon les données disponibles, identifiants historiques préservés.
- [x] Halloween, Noël et Avent, Saint-Patrick, week-ends double XP, championnats communautaires, collections limitées et défis collectifs configurables.

## 0.16 · Expérience de jeu

- [x] Optimiser installation mobile, paysage, commandes à une main, notifications facultatives, hors ligne, reprise et synchronisation.
- [x] Mode TV par code temporaire ou QR sécurisé, saisie et annonces vocales si disponibles. Partage de cartes de résultats illustrées incluant pseudo, avatar, statistiques, records et succès en formats portrait et story.

- [x] 0.15.0 (52231c4) et 0.16.0 (22406f4) intégrées et publiées sur GitHub. Lot Netlify commun avec Vision et la 1.0.

## 0.17 à 0.19 · Dartly Vision

- [x] Caméra arrière sur support stable hors des trajectoires. Guide animé, calibration automatique et ajustement manuel, homographie, centre, 20, doubles, triples et rayons réglementaires. Superposition vérifiable et enregistrable.
- [x] Traitement différé et local uniquement, référence stabilisée, localisation des pointes, confiance, détection des retraits, ratés, rebonds, doublons, occultations, ombres et mouvements. Modes assisté et automatique avec validation des doutes, correction tactile et zones voisines.
- [x] Respecter busts et fins anticipées. Arrêter la caméra en quittant. Diagnostic, économie de batterie, plein écran, combinaison TV et voix. Parcours sur simulations et vidéo synthétique automatisés. Aucune séquence réelle autorisée disponible dans ce dépôt. Rester en bêta tant que la fiabilité sur cible physique ne peut être mesurée.

- [x] 0.19.0 (2c79598) intégrée et publiée sur GitHub pour les trois étapes Vision.

## 0.20 et 1.0 · Finitions et livraison

- [x] Trajectoires, vibrations, impacts, 180, Bull, cible fissurée, records, victoires, niveaux, coffres, podium et flamme évolutive. Réglages pour les animations, le son et les vibrations.
- [x] Pour chaque lot, compléter les tests unitaires, PostgreSQL, SQLite et les parcours Chromium. Examiner les captures mobile et ordinateur. Vérifier performances, accessibilité, confidentialité et conservation des comptes. Sauvegarder avant migration.
- [x] Tenir à jour README et CHANGELOG, branches, revues, tags et versions GitHub. Grouper les publications Netlify sur le site existant, vérifier la production et documenter les validations physiques restantes. Aucune dépense supplémentaire sans accord.


## Contrôles de livraison de la 1.0

- Lancer `npm run check` sur la branche de livraison et sur le commit intégré. Conserver les résultats du contrôle public `npm run verify:production` dans les notes de la version GitHub. Voir [le guide de publication](docs/versions.md).
- Les essais de comptes et de récompenses utilisent des bases isolées. Les migrations PostgreSQL n’ont pas changé depuis la 0.10.0. La démo SQLite sauvegarde la base existante avant la création de la table des achats.
- Vision reste expérimentale. Le [protocole de validation](README.md#validation) décrit les mesures à relever sur des cibles physiques. Les essais de la dictée et des rappels sont simulés. Les services de reconnaissance, les notifications et les vibrations dépendent du navigateur et du téléphone.

## 1.0.1 · Retours sur iPhone

- [x] Éviter la reconnaissance vocale du navigateur sur iOS, accepter la dictée du clavier, confirmer la zone et isoler les erreurs de l’annonce sonore.
- [x] Reproduire le blocage de stabilisation avec du bruit de capteur simulé. Filtrer les petites variations d’éclairage et de position, conserver la confirmation dans le doute et permettre la prise de référence et l’analyse à la demande.
- [x] Tester les erreurs du moteur vocal, le profil iPhone simulé, les changements d’image, les rebonds et les corrections tactiles. Vérifier la production en invité avec un flux synthétique.
- [ ] Mesurer sur un iPhone physique avec des lancers réels, la dictée système et les différentes conditions d’éclairage. Garder Vision en bêta jusque-là.
