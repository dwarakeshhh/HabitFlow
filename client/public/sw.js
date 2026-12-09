self.addEventListener("push", event => {
  let data = {};
  try { data = event.data.json(); } catch { data = { title: "HabitFlow", body: event.data?.text() || "A habit reminder is waiting." }; }
  event.waitUntil(self.registration.showNotification(data.title || "HabitFlow reminder", {
    body: data.body || "It's time to complete your habit.",
    icon: "/habit-icon.svg",
    badge: "/habit-icon.svg",
    tag: `habit-${data.habitId}-${data.date}`,
    renotify: true,
    data: { habitId: data.habitId, date: data.date, url: data.url || "/" },
    actions: [
      { action: "completed", title: "Completed" },
      { action: "ok", title: "OK" }
    ]
  }));
});

self.addEventListener("notificationclick", event => {
  const data = event.notification.data || {};
  event.notification.close();
  event.waitUntil((async () => {
    if (event.action === "completed" && data.habitId) {
      try {
        await fetch(`/api/habits/${encodeURIComponent(data.habitId)}/complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: data.date })
        });
      } catch (error) { console.error("Could not complete habit from notification", error); }
    }
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) { await client.focus(); client.postMessage({ type: "HABIT_UPDATED" }); return; }
    }
    if (clients.openWindow) await clients.openWindow("/");
  })());
});
