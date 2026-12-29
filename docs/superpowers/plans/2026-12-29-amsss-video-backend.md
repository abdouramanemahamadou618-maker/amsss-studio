# AMSSS Video AI — sécurisation du backend

## Objectif
Faire passer les requêtes de génération vidéo par une fonction serveur Cloudflare Pages, afin que le jeton Hugging Face ne soit jamais livré au navigateur.

## Choix d'architecture
- Approche retenue : Cloudflare Pages Functions sur le domaine existant.
- Écarté : appel direct depuis le navigateur, qui ne permet pas de protéger le jeton ; Worker séparé, inutile alors que Pages Functions est déjà activé par le dépôt.
- Le navigateur envoie le formulaire à `/api/video/generate`.
- La fonction serveur valide l'origine, les champs, les tailles et le format, puis transmet l'appel au Space Gradio avec le secret `HF_TOKEN`.
- Le navigateur récupère le flux SSE par `/api/video/result`.
- `/api/video/status` indique si le secret est configuré sans jamais en révéler la valeur.

## Contraintes et limites
- Le secret `HF_TOKEN` doit être ajouté dans Cloudflare Pages > Settings > Variables and Secrets > Add > Encrypt.
- L'identifiant du Space reste une variable non secrète : `HF_SPACE_ID=amsss-studio/amsss-video-ai`.
- L'API refuse les origines différentes, valide les entrées et applique une limitation mémoire best-effort par IP. Ce mécanisme n'est pas un rate limiter distribué ; une règle Cloudflare dédiée sera nécessaire avant un usage public à grande échelle.
- La génération réelle reste dépendante de la disponibilité et du quota GPU Hugging Face ZeroGPU.
- Le test GPU réel ne peut pas être simulé par les tests locaux.

## Fichiers
- `functions/api/video/_shared.mjs` : validation, origine, configuration Space et limite locale.
- `functions/api/video/status.js` : état non sensible.
- `functions/api/video/generate.js` : validation et soumission Gradio.
- `functions/api/video/result.js` : relais du flux SSE.
- `video-ai.js` : client même origine.
- `sw.js` : invalidation du cache PWA.
- `tests/video-api-shared.test.mjs` : tests des validations partagées.

## Vérification
Exécuter `node --test tests/video-api-shared.test.mjs`, puis vérifier le déploiement Pages et la réponse de `/api/video/status`. La génération reste en attente de la configuration du secret et du Space ZeroGPU.
