import { json, isSameOrigin, getSpaceBase } from "./_shared.mjs";

export async function onRequestGet({ request, env }) {
  if (!isSameOrigin(request)) return json({ error: "Origine non autorisée." }, 403);
  const space = getSpaceBase(env);
  const configured = Boolean(space && env.HF_TOKEN);
  return json({
    configured,
    engine: "Wan 2.2 TI2V-5B",
    space: space?.id || null,
    message: configured
      ? "Le backend AMSSS est configuré."
      : "Le moteur est préparé, mais le secret HF_TOKEN doit encore être configuré dans Cloudflare."
  });
}
