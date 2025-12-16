// Service Worker for Enhanced Notifications
// Inspired by modern DeFi platforms

const CACHE_NAME = 'lottery-platform-v1';
const NOTIFICATION_CACHE = 'notifications-v1';

// Install event
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll([
        '/lottery-icon-192.svg',
        '/lottery-favicon.svg',
        '/lottery-logo.svg'
      ]);
    })
  );
  
  self.skipWaiting();
});

// Activate event
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== NOTIFICATION_CACHE) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  
  self.clients.claim();
});

// Push event for push notifications (future enhancement)
self.addEventListener('push', (event) => {
  console.log('Push event received:', event);
  
  if (event.data) {
    const data = event.data.json();
    
    const options = {
      body: data.body,
      icon: data.icon || '/lottery-icon-192.svg',
      badge: '/lottery-favicon.svg',
      tag: data.tag || 'lottery-notification',
      data: data.data || {},
      requireInteraction: data.requireInteraction || false,
      actions: data.actions || []
    };
    
    event.waitUntil(
      self.registration.showNotification(data.title, options)
    );
  }
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event.notification);
  
  event.notification.close();
  
  const data = event.notification.data;
  const action = event.action;
  
  // Send message to main thread
  event.waitUntil(
    self.clients.matchAll().then((clients) => {
      if (clients.length > 0) {
        clients[0].postMessage({
          type: 'notification_click',
          data: { ...data, action }
        });
      } else {
        // Open new window if no clients are available
        return self.clients.openWindow('/');
      }
    })
  );
});

// Notification close event
self.addEventListener('notificationclose', (event) => {
  console.log('Notification closed:', event.notification);
  
  const data = event.notification.data;
  
  // Send message to main thread
  self.clients.matchAll().then((clients) => {
    if (clients.length > 0) {
      clients[0].postMessage({
        type: 'notification_close',
        data
      });
    }
  });
});

// Background sync for offline notifications (future enhancement)
self.addEventListener('sync', (event) => {
  console.log('Background sync:', event.tag);
  
  if (event.tag === 'lottery-notifications') {
    event.waitUntil(
      // Process queued notifications when back online
      processQueuedNotifications()
    );
  }
});

// Fetch event for caching (basic implementation)
self.addEventListener('fetch', (event) => {
  // Only handle GET requests for static assets
  if (event.request.method === 'GET' && 
      (event.request.url.includes('/lottery-') || 
       event.request.url.includes('.svg') ||
       event.request.url.includes('.png'))) {
    
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request);
      })
    );
  }
});

// Helper function to process queued notifications
async function processQueuedNotifications() {
  try {
    const cache = await caches.open(NOTIFICATION_CACHE);
    const requests = await cache.keys();
    
    for (const request of requests) {
      const response = await cache.match(request);
      if (response) {
        const notificationData = await response.json();
        
        // Show the notification
        await self.registration.showNotification(notificationData.title, {
          body: notificationData.body,
          icon: notificationData.icon || '/lottery-icon-192.svg',
          badge: '/lottery-favicon.svg',
          tag: notificationData.tag,
          data: notificationData.data
        });
        
        // Remove from cache after showing
        await cache.delete(request);
      }
    }
  } catch (error) {
    console.error('Error processing queued notifications:', error);
  }
}

// Message handler for communication with main thread
self.addEventListener('message', (event) => {
  console.log('Service Worker received message:', event.data);
  
  const { type, data } = event.data;
  
  switch (type) {
    case 'QUEUE_NOTIFICATION':
      // Queue notification for later (when offline)
      queueNotification(data);
      break;
    case 'CLEAR_NOTIFICATIONS':
      // Clear notifications with specific tag
      clearNotificationsByTag(data.tag);
      break;
    case 'GET_NOTIFICATIONS':
      // Get active notifications
      getActiveNotifications().then((notifications) => {
        event.ports[0].postMessage({
          type: 'NOTIFICATIONS_RESPONSE',
          data: notifications
        });
      });
      break;
  }
});

// Queue notification for offline processing
async function queueNotification(notificationData) {
  try {
    const cache = await caches.open(NOTIFICATION_CACHE);
    const request = new Request(`/notifications/${Date.now()}`);
    const response = new Response(JSON.stringify(notificationData));
    
    await cache.put(request, response);
    console.log('Notification queued for offline processing');
  } catch (error) {
    console.error('Error queueing notification:', error);
  }
}

// Clear notifications by tag
async function clearNotificationsByTag(tag) {
  try {
    const notifications = await self.registration.getNotifications({ tag });
    notifications.forEach(notification => notification.close());
    console.log(`Cleared ${notifications.length} notifications with tag: ${tag}`);
  } catch (error) {
    console.error('Error clearing notifications:', error);
  }
}

// Get active notifications
async function getActiveNotifications() {
  try {
    const notifications = await self.registration.getNotifications();
    return notifications.map(notification => ({
      title: notification.title,
      body: notification.body,
      tag: notification.tag,
      data: notification.data,
      timestamp: notification.timestamp
    }));
  } catch (error) {
    console.error('Error getting active notifications:', error);
    return [];
  }
}
