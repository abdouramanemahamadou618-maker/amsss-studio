// AMSSS Video AI — same-origin Cloudflare Pages Functions client.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const spaceInput = $("vaiSpace");
  if (!spaceInput) return;

  const SPACE_ID = "amsss-studio/amsss-video-ai";
  const $button = $("vaiGenerate");
  const $status = $("vaiStatus");
  spaceInput.value = SPACE_ID;
  spaceInput.readOnly = true;
  spaceInput.setAttribute("aria-readonly", "true");

  $("vaiSteps").addEventListener("input", () => {
    $("vaiStepsOut").textContent = $("vaiSteps").value;
  });

  function showError(message) {
    $status.textContent = message;
  }

  async function checkBackend() {
    try {
      const response = await fetch("/api/video/status", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "État du backend indisponible.");
      $button.disabled = !data.configured;
      showError(data.configured
        ? "Backend AMSSS connecté. Le moteur attend la disponibilité du Space GPU."
        : "Backend sécurisé préparé. Il reste à ajouter le secret HF_TOKEN dans Cloudflare.");
      return data.configured;
    } catch (error) {
      $button.disabled = true;
      showError("Connexion au backend AMSSS indisponible : " + (error.message || "réessaie plus tard."));
      return false;
    }
  }

  function readCompletedEvent(sseText) {
    const blocks = sseText.split(/\r?\n\r?\n/);
    for (const block of blocks) {
      const event = (block.match(/^event:\s*(.+)$/m) || [])[1] || "";
      const data = block.split(/\r?\n/).filter(line => line.startsWith("data:"))
        .map(line => line.slice(5).trim()).join("\n");
      if (!data) continue;
      if (event === "error") throw new Error("Le moteur a signalé une erreur de génération.");
      if (event === "complete") {
        try { return JSON.parse(data); }
        catch { throw new Error("Le résultat du moteur est illisible."); }
      }
    }
    throw new Error("Le moteur n'a pas renvoyé de résultat final.");
  }

  $button.addEventListener("click", async () => {
    const prompt = $("vaiPrompt").value.trim();
    const file = $("vaiImage").files[0] || null;
    if (prompt.length < 8) return showError("Décris la vidéo avec au moins quelques mots.");
    if (file && file.size > 10 * 1024 * 1024) return showError("L’image doit faire 10 Mo maximum.");

    $button.disabled = true;
    $("vaiVideo").hidden = true;
    $("vaiDownload").hidden = true;
    $("vaiEmpty").hidden = false;
    showError("Envoi sécurisé de la demande au backend AMSSS…");

    try {
      const form = new FormData();
      form.append("prompt", prompt);
      form.append("aspect", $("vaiAspect").value);
      form.append("steps", $("vaiSteps").value);
      if (file) form.append("image", file, file.name);

      const start = await fetch("/api/video/generate", {
        method: "POST",
        body: form,
        credentials: "same-origin"
      });
      const startData = await start.json();
      if (!start.ok) throw new Error(startData.error || "La demande n'a pas pu être envoyée.");
      if (!startData.event_id) throw new Error("Le backend n'a pas fourni d'identifiant de génération.");

      showError("Génération en cours sur le moteur AMSSS. Cela peut prendre plusieurs minutes…");
      const resultResponse = await fetch(
        "/api/video/result?event_id=" + encodeURIComponent(startData.event_id),
        { cache: "no-store", credentials: "same-origin" }
      );
      if (!resultResponse.ok) {
        const failure = await resultResponse.json().catch(() => ({}));
        throw new Error(failure.error || "Impossible de récupérer la vidéo.");
      }

      const sseText = await resultResponse.text();
      const result = readCompletedEvent(sseText);
      const output = Array.isArray(result) ? result[0] : result;
      const rawUrl = typeof output === "string" ? output : (output?.url || "");
      if (!rawUrl) throw new Error("Le moteur n'a pas renvoyé de fichier vidéo.");

      const [owner, space] = SPACE_ID.split("/");
      const base = "https://" + owner + "-" + space + ".hf.space/";
      const videoUrl = new URL(rawUrl, base).href;
      $("vaiVideo").src = videoUrl;
      $("vaiVideo").hidden = false;
      $("vaiEmpty").hidden = true;
      const download = $("vaiDownload");
      download.href = videoUrl;
      download.download = "AMSSS-video-ai.mp4";
      download.hidden = false;
      showError("Vidéo générée. Tu peux la prévisualiser et la télécharger.");
    } catch (error) {
      console.error("AMSSS Video AI:", error);
      showError("Génération indisponible : " + (error.message || "vérifie le Space et son quota GPU."));
    } finally {
      $button.disabled = false;
      await checkBackend();
    }
  });

  checkBackend();
})();
