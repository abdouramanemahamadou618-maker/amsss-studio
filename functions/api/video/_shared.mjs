const WINDOW_MS = 30_000;
const recentRequests = new Map();

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer"
    }
  });
}

export function isSameOrigin(request) {
  const targetOrigin = new URL(request.url).origin;
  const origin = request.headers.get("Origin");
  if (origin) return origin === targetOrigin;
  const referer = request.headers.get("Referer");
  if (referer) {
    try { return new URL(referer).origin === targetOrigin; } catch { return false; }
  }
  return request.headers.get("Sec-Fetch-Site") === "same-origin";
}

export function getSpaceBase(env) {
  const id = String(env.HF_SPACE_ID || "amsss-studio/amsss-video-ai").trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9][a-zA-Z0-9-]{0,95}$/.test(id)) {
    return null;
  }
  const [owner, space] = id.split("/");
  return { id, url: `https://${owner}-${space}.hf.space` };
}

export function isRateLimited(ip, now = Date.now()) {
  if (!ip) return true;
  const last = recentRequests.get(ip) || 0;
  if (now - last < WINDOW_MS) return true;
  recentRequests.set(ip, now);
  if (recentRequests.size > 500) {
    for (const [key, time] of recentRequests) {
      if (now - time > WINDOW_MS) recentRequests.delete(key);
    }
  }
  return false;
}

export function validEventId(value) {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{8,128}$/.test(value);
}

export function authHeaders(token) {
  return {
    "Authorization": `Bearer ${token}`,
    "X-HF-Authorization": `Bearer ${token}`
  };
}
