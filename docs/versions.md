# Publier une version de Dartly

La branche `main` contient les changements intégrés. Pour chaque évolution, créer une branche courte, par exemple `fix/finition-501` ou `feat/profil`, puis ouvrir une pull request vers `main`. Regrouper les changements liés et inclure un test pour chaque règle de jeu modifiée.

## Choisir le numéro

Dartly utilise trois nombres et des tags préfixés par `v`. Pendant la phase de test 0.x, incrémenter le dernier nombre pour une correction et le deuxième pour une fonctionnalité ou un changement incompatible. Documenter explicitement les migrations nécessaires. Réserver 1.0.0 à la première version stable.

## Préparer la livraison

1. Ajouter les notes de version dans [CHANGELOG.md](../CHANGELOG.md).
2. Exécuter `npm version patch --no-git-tag-version` ou `npm version minor --no-git-tag-version`. Vérifier que le numéro est identique dans les deux fichiers npm et le journal.
3. Depuis une copie de travail isolée, lancer `npm ci` et `npm run check`. Cette commande reconstruit le client, vérifie les scores, teste le mail en local et parcourt les écrans dans Chromium.
4. Intégrer le changement dans `main`. Vérifier le commit final, puis publier son tag annoté et la release GitHub correspondante.

```sh
git switch main
git pull --ff-only
version="v$(node -p 'require("./package.json").version')"
git tag -a "$version" -m "Dartly $version"
git push origin "$version"
gh release create "$version" --verify-tag --prerelease --title "Dartly $version" --notes-file notes.md
```

Préparer `notes.md` à partir de la section correspondante du journal avant la commande GitHub. Retirer `--prerelease` pour une version stable. Conserver les tags publiés. En cas de régression, faire une correction ou un commit d’annulation et publier une nouvelle version. Sauvegarder la base avant toute migration.
