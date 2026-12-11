// Service Worker for Push Notifications
// This file must be served from the root of your domain

const CACHE_NAME = 'curehive-push-v1';

// Install event
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Push event - handle incoming push notifications
self.addEventListener('push', (event) => {
  console.log('Push received:', event);

  let data = {
    title: 'Cure Hive Nepal',
    message: 'You have a new notification',
    icon: '/favicon.png',
    url: '/',
    data: {}
  };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (error) {
      console.error('Error parsing push data:', error);
    }
  }

  const options = {
    body: data.message,
    icon: data.icon || '/favicon.png',
    badge: '/favicon.png',
    data: {
      ...(data.data || {}),
      url: data.url || '/'
    },
    actions: [
      { action: 'open', title: 'Open App' },
      { action: 'close', title: 'Close' }
    ],
    requireInteraction: false,
    silent: false,
    tag: data.tag || ('curehive-' + Date.now()),
    timestamp: Date.now()
  };

  event.waitUntil(
    Promise.all([
      // Show system notification (works when app is in background / closed)
      self.registration.showNotification(data.title, options),

      // Notify all open foreground clients so they can show an in-app toast
      Promise.resolve().then(() => {
        const channel = new BroadcastChannel('push-notifications');
        channel.postMessage({
          type: 'PUSH_RECEIVED',
          notification: {
            title: data.title,
            message: data.message,
            url: data.url || '/',
            icon: data.icon || '/favicon.png'
          }
        });
      })
    ])
  );
});


// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);

  event.notification.close();

  if (event.action === 'close') {
    return;
  }

  // Default action or 'open' action — navigate to the embedded URL
  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If there's an existing window/tab for this origin, focus it and navigate
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.focus();
          client.postMessage({
            type: 'NOTIFICATION_CLICK',
            url: urlToOpen
          });
          return;
        }
      }

      // Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Background sync — placeholder (must return a real Promise inside waitUntil)
self.addEventListener('sync', (event) => {
  console.log('Background sync:', event.tag);

  if (event.tag === 'push-subscription-sync') {
    event.waitUntil(
      Promise.resolve().then(() => {
        console.log('Syncing push subscriptions...');
      })
    );
  }
});

// Message event - handle messages from main thread
self.addEventListener('message', (event) => {
  console.log('Service Worker received message:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Error handling
self.addEventListener('error', (event) => {
  console.error('Service Worker error:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('Service Worker unhandled rejection:', event.reason);
});
