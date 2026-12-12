const CACHE_NAME = "jn-boutique-shell-v1";
const APP_URL = "/jn-boutique/";

// Précharge uniquement la page d'accueil. Aucune requête Supabase/API
// ni ressource externe n'est mise en cache ou interceptée.
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      await cache.add(new Request(APP_URL, { cache: "reload" }));
    } catch (error) {
      // L'installation peut continuer; la page sera mise en cache à la prochaine visite en ligne.
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names.filter((name) => name.startsWith("jn-boutique-") && name !== CACHE_NAME)
           .map((name) => caches.delete(name))
    );
    await self.clients.claim();
  })());
});

// Ne traite que la navigation vers l'application, même origine.
// Les appels Supabase et les autres ressources restent gérés normalement par le navigateur.
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    request.mode !== "navigate"
  ) {
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        await cache.put(APP_URL, response.clone());
      }
      return response;
    } catch (error) {
      return (await cache.match(APP_URL)) ||
             new Response("JN BOUTIQUE est hors connexion. Connectez-vous à Internet puis réessayez.", {
               status: 503,
               headers: { "Content-Type": "text/plain; charset=utf-8" }
             });
    }
  })());
});
