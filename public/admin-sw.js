// Service worker for the dashboard's notifications (task 3.6, D-26). It only shows what the server pushes and
// opens the dashboard when the doctor taps it. No caching: the dashboard always loads fresh.

self.addEventListener("push", (event) => {
  let data = { title: "عيادة الدكتورة نبال محاسنة", body: "", url: "/admin" };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    // an empty or plain-text push still shows something
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.tag,
      dir: "rtl",
      lang: "ar",
      icon: "/icon.svg",
      badge: "/icon.svg",
      data: { url: data.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/admin", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.location.origin));
      if (open) return open.navigate(url).then((w) => (w || open).focus());
      return self.clients.openWindow(url);
    }),
  );
});
