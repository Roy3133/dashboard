"use strict";

/* Bewaart de app zelf op het toestel, zodat ze ook zonder internet opent.
   Met internet krijg je altijd de nieuwste versie. */

const KAST = "dashboard-app-1";
const BESTANDEN = [
  "./", "style.css", "app.js", "manifest.webmanifest",
  "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(KAST)
    .then((kast) => kast.addAll(BESTANDEN.map((b) => new Request(b, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen
      .filter((n) => n.startsWith("dashboard-app-") && n !== KAST)
      .map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

async function antwoord(verzoek) {
  const kast = await caches.open(KAST);
  const stop = new AbortController();
  const wekker = setTimeout(() => stop.abort(), 4000); // traag internet: neem de bewaarde versie
  try {
    const vers = await fetch(verzoek.url, { cache: "no-cache", signal: stop.signal });
    if (vers.ok) await kast.put(verzoek.url, vers.clone());
    return vers;
  } catch (fout) {
    const bewaard = await kast.match(verzoek.url, { ignoreSearch: true })
      || (verzoek.mode === "navigate" && await kast.match("./"));
    if (bewaard) return bewaard;
    throw fout;
  } finally {
    clearTimeout(wekker);
  }
}

self.addEventListener("fetch", (e) => {
  // Alleen onze eigen bestanden; het weer gaat rechtstreeks naar Open-Meteo.
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(antwoord(e.request));
});
