# AMSSS Creative Suite

Studio graphique et motion design de **AMSSS Technological Innovation**.

## Fonctionnalités

- Création de visuels avec Fabric.js : texte, formes, images et couleurs.
- Formats carré, story, affiche et bannière.
- Annulation / rétablissement, sauvegarde locale et export PNG HD.
- Partage natif des visuels lorsque le navigateur le permet.
- Modèles personnalisables.
- Prévisualisation d’animations au défilement et génération de code HTML/CSS.
- Bibliothèque d’effets CSS avec favoris.
- PWA installable et cache hors connexion.

## Déploiement

Projet statique, sans compilation :

- Fichier d’entrée : `index.html`.
- Répertoire de sortie : `/` (racine du dépôt).
- Manifeste : `manifest.webmanifest`.
- Service worker : `sw.js`.

Le site est publié sur Cloudflare Pages à l’adresse https://amsss-studio.pages.dev. Les commits sur `main` déclenchent les déploiements de production.

Le site doit être servi en HTTPS pour activer l’installation PWA et le service worker.

## Ressources externes

Fabric.js 5.3.1 est chargé depuis cdnjs. Après un premier chargement réussi, le navigateur peut conserver la bibliothèque dans le cache du service worker. Une première ouverture avec connexion Internet est donc nécessaire pour garantir l’accès complet au studio hors ligne.

## Données et confidentialité

Aucun compte ni backend n’est requis. Les projets et favoris sont stockés dans le stockage local du navigateur. Effacer les données du site efface ces projets : exporte les créations importantes.

## Identité

AMSSS Technological Innovation · Niamey, Niger  
« La technologie au service de vos ambitions. »
