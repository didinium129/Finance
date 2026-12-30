// Display-only service worker. No fetch handler, cache or workout data.
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(tabs=>{
  const tab=tabs.find(t=>t.url.startsWith(self.registration.scope));
  return tab?tab.focus():clients.openWindow(self.registration.scope);
 }));
});
