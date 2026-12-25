// A korábbi oldal offline módja minden oldalt elmentett a látogatók böngészőjébe.
// Ez a fájl a régi helyén törli azt a mentést, és kikapcsolja magát, hogy mindenki az új oldalt lássa.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k);
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: "window" })) c.navigate(c.url).catch(() => {});
})()));
