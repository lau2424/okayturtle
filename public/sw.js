// Service worker minimal : rend l'application installable.
// Il ne met RIEN en cache : ni questions, ni réponses, ni pages. L'application fonctionne en ligne uniquement.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {
  // Pas de respondWith : le navigateur traite chaque requête normalement, par le réseau.
});
