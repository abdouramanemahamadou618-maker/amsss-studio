import { json, isSameOrigin, getSpaceBase, authHeaders, isRateLimited } from "./_shared.mjs";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export async function onRequestPost({ request, env }) {
  if (!isSameOrigin(request)) return json({ error: "Origine non autorisée." }, 403);

  const space = getSpaceBase(env);
  if (!space || !env.HF_TOKEN) {
    return json({ error: "Le backend vidéo n'est pas encore configuré dans Cloudflare." }, 503);
  }

  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (isRateLimited(ip)) return json({ error: "Patiente 30 secondes avant une nouvelle génération." }, 429);

  const declaredLength = Number(request.headers.get("Content-Length") || 0);
  if (declaredLength > MAX_IMAGE_BYTES + 100_000) {
    return json({ error: "La requête dépasse la taille autorisée." }, 413);
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Formulaire de génération invalide." }, 400);
  }

  const prompt = String(form.get("prompt") || "").trim();
  const aspect = String(form.get("aspect") || "Paysage 16:9");
  const steps = Number(form.get("steps") || 16);
  const allowedAspects = ["Paysage 16:9", "Portrait 9:16", "Carré 1:1"];

  if (prompt.length < 8 || prompt.length > 1200) {
    return json({ error: "Le prompt doit contenir entre 8 et 1 200 caractères." }, 400);
  }
  if (!allowedAspects.includes(aspect)) return json({ error: "Format vidéo invalide." }, 400);
  if (!Number.isInteger(steps) || steps < 10 || steps > 24 || steps % 2 !== 0) {
    return json({ error: "Nombre d'étapes invalide." }, 400);
  }

  const headers = authHeaders(env.HF_TOKEN);
  let imageData = null;
  const image = form.get("image");
  if (image && typeof image === "object" && typeof image.arrayBuffer === "function" && image.size > 0) {
    if (image.size > MAX_IMAGE_BYTES) return json({ error: "L'image doit faire 10 Mo maximum." }, 413);
    if (!["image/png", "image/jpeg", "image/webp"].includes(image.type)) {
      return json({ error: "Format d'image non pris en charge." }, 415);
    }
    const upload = new FormData();
    upload.append("files", image, image.name || "reference-image");
    let uploadResponse;
    try {
      uploadResponse = await fetch(space.url + "/gradio_api/upload", {
        method: "POST",
        headers,
        body: upload
      });
    } catch {
      return json({ error: "Le service d'import d'image est indisponible." }, 502);
    }
    if (!uploadResponse.ok) return json({ error: "L'import de l'image a échoué côté moteur." }, 502);
    let uploadedPaths;
    try { uploadedPaths = await uploadResponse.json(); } catch {
      return json({ error: "Réponse d'import d'image invalide." }, 502);
    }
    if (!Array.isArray(uploadedPaths) || typeof uploadedPaths[0] !== "string") {
      return json({ error: "Le moteur n'a pas accepté l'image." }, 502);
    }
    imageData = {
      path: uploadedPaths[0],
      orig_name: image.name || "reference-image",
      meta: { _type: "gradio.FileData" }
    };
  }

  let upstream;
  try {
    upstream = await fetch(space.url + "/gradio_api/call/generate_video", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ data: [prompt, imageData, aspect, steps, -1] })
    });
  } catch {
    return json({ error: "Impossible de joindre le moteur vidéo." }, 502);
  }
  if (!upstream.ok) return json({ error: "Le moteur vidéo a refusé la demande." }, 502);

  let payload;
  try { payload = await upstream.json(); } catch {
    return json({ error: "Réponse du moteur vidéo invalide." }, 502);
  }
  if (!payload?.event_id || typeof payload.event_id !== "string") {
    return json({ error: "Le moteur n'a pas fourni d'identifiant de génération." }, 502);
  }
  return json({ event_id: payload.event_id });
}
