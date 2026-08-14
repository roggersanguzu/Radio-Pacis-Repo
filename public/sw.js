self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));

self.addEventListener("activate", event => {
  event.waitUntil(Promise.all([
    self.clients.claim(),
    caches.keys().then(keys => Promise.all(keys.map(key => caches.delete(key)))),
  ]));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/") || url.pathname.endsWith(".js") || url.pathname.endsWith(".css")) {
    event.respondWith(fetch(request, { cache: "no-store" }));
  }
});

self.addEventListener("push", event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { body: event.data?.text() || "" }; }
  const sponsored = Boolean(payload.sponsored);
  event.waitUntil(self.registration.showNotification(payload.title || "Radio Pacis", {
    body: `${sponsored ? "Sponsored · " : ""}${payload.body || ""}`,
    icon: payload.icon || "/brand/radio-pacis-app-icon-192.png",
    badge: "/brand/radio-pacis-favicon.png",
    tag: payload.tag || (sponsored ? "radio-pacis-sponsored" : "radio-pacis-breaking-news"),
    renotify: true,
    data: { url: payload.url || "/en", sponsored },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/en", self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(windows => {
    const existing = windows.find(client => client.url === target);
    return existing ? existing.focus() : clients.openWindow(target);
  }));
});
