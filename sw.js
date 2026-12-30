const CACHE_NAME = "amsss-creative-v10";
const CACHE_PREFIX = "amsss-";
const SCOPE_URL = new URL(self.registration.scope);
const INDEX_URL = new URL("./index.html", SCOPE_URL).href;

const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./motion-studio.js",
  "./motion-studio.css",
  "./video-ai.css",
  "./video-ai.js"
];

const STALE_WHILE_REVALIDATE = [
  "./motion-studio.js",
  "./motion-studio.css",
  "./video-ai.js",
  "./video-ai.css"
].map((path) => new URL(path, SCOPE_URL).pathname);

const OFFLINE_RESPONSE = () => new Response(
  "AMSSS Creative Suite est momentanément indisponible hors connexion.",
  {
    status: 503,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  }
);

async function cacheSuccessfulResponse(cache, request, response) {
  if (!response || !response.ok || response.type === "opaque") return;
  const cacheControl = response.headers.get("Cache-Control") || "";
  if (/\bno-store\b/i.test(cacheControl)) return;
  await cache.put(request, response.clone());
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    // The HTML entry point is essential; fail installation if it cannot be cached.
    await cache.add(new Request(INDEX_URL, { cache: "reload" }));

    // Optional shell assets are cached independently so one missing file
    // cannot prevent the whole PWA from being installed.
    await Promise.allSettled(
      APP_SHELL
        .filter((path) => path !== "./index.html")
        .map(async (path) => {
          const url = new URL(path, SCOPE_URL);
          const response = await fetch(new Request(url.href, { cache: "reload" }));
          if (response.ok) await cache.put(url.href, response);
        })
    );

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;

  // Video generation/API calls must always reach the server and are never cached.
  if (isSameOrigin && url.pathname.startsWith("/api/video")) {
    event.respondWith(fetch(request));
    return;
  }

  // Navigation: network first, then the last known app shell when offline.
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const contentType = response.headers.get("Content-Type") || "";
        if (
          response.ok &&
          response.type !== "opaque" &&
          contentType.includes("text/html")
        ) {
          const cache = await caches.open(CACHE_NAME);
          event.waitUntil(cache.put(INDEX_URL, response.clone()));
        }
        return response;
      } catch {
        return (await caches.match(INDEX_URL)) || OFFLINE_RESPONSE();
      }
    })());
    return;
  }

  // External libraries (including the pinned Fabric.js CDN build): cache first.
  if (!isSameOrigin) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok || response.type === "opaque") {
        const cache = await caches.open(CACHE_NAME);
        event.waitUntil(cache.put(request, response.clone()));
      }
      return response;
    })());
    return;
  }

  // Frequently updated local JS/CSS: serve cache immediately and refresh in background.
  if (STALE_WHILE_REVALIDATE.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);

      const refresh = fetch(request).then(async (response) => {
        await cacheSuccessfulResponse(cache, request, response);
        return response;
      });

      if (cached) {
        event.waitUntil(refresh.catch(() => undefined));
        return cached;
      }

      try {
        return await refresh;
      } catch {
        return OFFLINE_RESPONSE();
      }
    })());
    return;
  }

  // Other same-origin assets: cache first, then network and cache valid responses.
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      event.waitUntil(cacheSuccessfulResponse(cache, request, response));
    }
    return response;
  })());
});
