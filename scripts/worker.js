self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("dartly-") && key !== CACHE)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const req = e.request,
    url = new URL(req.url);
  if (
    req.method !== "GET" ||
    url.origin !== location.origin ||
    !FILES.includes(url.pathname)
  )
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (req.mode === "navigate") {
        try {
          const res = await fetch(req);
          if (res.ok || res.status < 500) return res;
        } catch {}
        return cache.match("/");
      }
      return (await cache.match(url.pathname)) || fetch(req);
    })(),
  );
});
self.addEventListener("push", (e) =>
  e.waitUntil(
    self.registration.showNotification("Dartly", {
      body: e.data?.text() || "Ton défi du jour est disponible !",
      tag: "daily",
      icon: "/icon192.png",
    }),
  ),
);
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow("/"));
});
