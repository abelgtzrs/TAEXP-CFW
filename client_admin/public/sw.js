// Check-in reminders only. There is no fetch handler, so this never caches or changes page loads.
self.addEventListener("push", (event) => {
  const { title, body } = event.data.json();
  // The shared tag replaces an older reminder instead of stacking them.
  event.waitUntil(self.registration.showNotification(title, { body, tag: "check-in", renotify: true }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(([open]) => (open ? open.focus() : self.clients.openWindow("/"))),
  );
});
