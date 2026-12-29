// AMSSS Video AI — Gradio Space client bridge.
// The public Space ID is configuration, not a secret. Never put HF access tokens here.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const spaceInput = $("vaiSpace");
  if (!spaceInput) return;
  const savedSpace = localStorage.getItem("amsss-video-ai-space") || "amsss-studio/amsss-video-ai";
  spaceInput.value = savedSpace;
  $("vaiSteps").addEventListener("input", () => $("vaiStepsOut").textContent = $("vaiSteps").value);
  spaceInput.addEventListener("change", () => {
    const value = spaceInput.value.trim();
    localStorage.setItem("amsss-video-ai-space", value);
  });
  $("vaiGenerate").addEventListener("click", async () => {
    const spaceId = spaceInput.value.trim();
    const prompt = $("vaiPrompt").value.trim();
    const file = $("vaiImage").files[0] || null;
    const status = $("vaiStatus");
    const button = $("vaiGenerate");
    const match = spaceId.match(/^([a-zA-Z0-9-]+)\/([a-zA-Z0-9-]+)$/);
    if (!match) {
      status.textContent = "Renseigne l’identifiant du Space au format utilisateur/amsss-video-ai.";
      return;
    }
    if (prompt.length < 8) {
      status.textContent = "Décris la vidéo avec au moins quelques mots.";
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      status.textContent = "L’image doit faire 10 Mo maximum.";
      return;
    }
    button.disabled = true;
    status.textContent = "Connexion au moteur AMSSS Video AI…";
    $("vaiVideo").hidden = true;
    $("vaiDownload").hidden = true;
    $("vaiEmpty").hidden = false;
    try {
      const { Client, handle_file } = await import("https://cdn.jsdelivr.net/npm/@gradio/client/+esm");
      const client = await Client.connect(spaceId);
      const image = file ? await handle_file(file) : null;
      status.textContent = "Demande envoyée. Le moteur prépare la génération…";
      const result = await client.predict("/generate_video", [
        prompt,
        image,
        $("vaiAspect").value,
        Number($("vaiSteps").value),
        -1
      ]);
      const output = result?.data?.[0];
      const rawUrl = typeof output === "string" ? output : (output?.url || output?.path || "");
      if (!rawUrl) throw new Error("Le Space n’a pas renvoyé de fichier vidéo.");
      const base = "https://" + match[1] + "-" + match[2] + ".hf.space/";
      const videoUrl = new URL(rawUrl, base).href;
      const video = $("vaiVideo");
      video.src = videoUrl;
      video.hidden = false;
      $("vaiEmpty").hidden = true;
      const download = $("vaiDownload");
      download.href = videoUrl;
      download.download = "AMSSS-video-ai.mp4";
      download.hidden = false;
      status.textContent = result?.data?.[1] || "Vidéo générée. Tu peux la prévisualiser et la télécharger.";
      localStorage.setItem("amsss-video-ai-space", spaceId);
    } catch (error) {
      console.error("AMSSS Video AI:", error);
      status.textContent = "Génération indisponible : " + (error?.message || "vérifie le Space et son quota GPU.");
    } finally {
      button.disabled = false;
    }
  });
})();
