---
title: AMSSS Video AI
emoji: 🎬
colorFrom: blue
colorTo: green
sdk: gradio
sdk_version: 5.49.0
python_version: "3.10"
app_file: app.py
license: apache-2.0
short_description: AMSSS text and image to video generator
tags:
  - video-generation
  - text-to-video
  - image-to-video
  - wan
  - zero-gpu
---

# AMSSS Video AI

Premier moteur expérimental de génération vidéo d'AMSSS Studio, basé sur Wan 2.2 TI2V-5B (licence Apache-2.0).

## Fonctions

- Texte vers vidéo
- Image vers vidéo
- Clips courts de test (2 secondes par défaut)
- Formats paysage, portrait et carré
- Export MP4

## Déploiement sans abonnement

1. Créer un Space Hugging Face nommé `amsss-video-ai`.
2. Choisir le SDK **Gradio** et la visibilité **Public**.
3. Ajouter ces fichiers du dossier `hf-space/` à la racine du Space.
4. Dans **Settings → Hardware**, choisir **ZeroGPU** si le compte y est éligible.
5. Attendre la construction du Space, puis tester une génération courte.

Un compte personnel gratuit doit être en règle, avec e-mail vérifié et avoir plus de 30 jours, pour héberger un Space ZeroGPU. Le quota gratuit ZeroGPU est limité à 5 minutes de GPU par jour. Une génération peut être mise en attente ou échouer si le temps disponible ne suffit pas.

## Modèle et licence

- Modèle : `Wan-AI/Wan2.2-TI2V-5B-Diffusers`
- Licence du modèle : Apache-2.0
- Le code de ce Space est fourni comme prototype AMSSS.

## Limites connues

Ce prototype vise des clips courts et une démonstration contrôlée. Il ne promet ni génération illimitée ni disponibilité permanente. Ne jamais publier un jeton Hugging Face dans le code du navigateur.
