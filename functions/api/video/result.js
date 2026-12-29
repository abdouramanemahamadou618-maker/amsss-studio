import { json, isSameOrigin, getSpaceBase, authHeaders, validEventId } from "./_shared.mjs";

export async function onRequestGet({ request, env }) {
  if (!isSameOrigin(request)) return json({ error: "Origine non autorisée." }, 403);
  const space = getSpaceBase(env);
  if (!space || !env.HF_TOKEN) return json({ error: "Le backend vidéo n'est pas encore configuré." }, 503);

  const eventId = new URL(request.url).searchParams.get("event_id");
  if (!validEventId(eventId)) return json({ error: "Identifiant de génération invalide." }, 400);

  let upstream;
  try {
    upstream = await fetch(
      space.url + "/gradio_api/call/generate_video/" + encodeURIComponent(eventId),
      { headers: authHeaders(env.HF_TOKEN) }
    );
  } catch {
    return json({ error: "Impossible de récupérer le résultat du moteur." }, 502);
  }
  if (!upstream.ok || !upstream.body) return json({ error: "Résultat vidéo indisponible côté moteur." }, 502);

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": upstream.headers.get("Content-Type") || "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Accel-Buffering": "no"
    }
  });
}
