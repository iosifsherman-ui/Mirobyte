/* =========================================================================
 * BANK OF MIROBYTE — Firebase Cloud Messaging Service Worker
 * =========================================================================
 * Обрабатывает фоновые push-уведомления (сообщения Телеграфа, переводы Байтов,
 * игровые события, уведомления безопасности и вход с нового устройства).
 * Рекламные рассылки через Push Notifications строго запрещены.
 * ========================================================================= */

/* global importScripts, firebase, self, clients */

importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js');

let messagingInstance = null;

function initMessagingWithConfig(cfg) {
  if (!cfg || !cfg.messagingSenderId || !cfg.apiKey || !cfg.projectId || !cfg.appId) return;
  try {
    if (!firebase.apps.length) {
      firebase.initializeApp({
        apiKey: cfg.apiKey,
        authDomain: cfg.authDomain || `${cfg.projectId}.firebaseapp.com`,
        databaseURL: cfg.databaseURL || 'https://mirobyte-bank-default-rtdb.firebaseio.com',
        projectId: cfg.projectId,
        messagingSenderId: cfg.messagingSenderId,
        appId: cfg.appId
      });
    }
    if (!messagingInstance && firebase.messaging.isSupported()) {
      messagingInstance = firebase.messaging();
      messagingInstance.onBackgroundMessage((payload) => {
        const data = payload?.data || {};
        const notif = payload?.notification || {};
        const title = notif.title || data.title || 'BANK OF MIROBYTE';
        const body = notif.body || data.body || 'Новое событие в вашем аккаунте.';
        const route = data.route || '/';
        const category = data.category || 'system';

        // Блокируем любые непредусмотренные рекламные категории
        if (category === 'ads' || category === 'promo' || category === 'marketing') {
          return;
        }

        const options = {
          body,
          icon: notif.icon || data.icon || undefined,
          badge: notif.badge || undefined,
          tag: data.tag || `mirobyte-${category}-${Date.now()}`,
          data: { route, category, url: data.url || '' },
          requireInteraction: category === 'security' || category === 'newDevice'
        };

        return self.registration.showNotification(title, options);
      });
    }
  } catch (e) {
    // Ошибка конфигурации не должна ломать жизненный цикл Service Worker
  }
}

// Получаем публичную конфигурацию Firebase от основного окна при регистрации SW
self.addEventListener('message', (event) => {
  if (event?.data?.type === 'MIROBYTE_INIT_FCM' && event.data.config) {
    initMessagingWithConfig(event.data.config);
  }
});

// Поддержка прямой передачи параметров через query-строку при регистрации SW
try {
  const swUrl = new URL(self.location.href);
  const encodedCfg = swUrl.searchParams.get('cfg');
  if (encodedCfg) {
    initMessagingWithConfig(JSON.parse(decodeURIComponent(encodedCfg)));
  }
} catch (e) {}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification?.data || {};
  const route = typeof data.route === 'string' && data.route.startsWith('/') ? data.route : '/';
  const targetUrl = data.url || new URL(route === '/' ? './' : `./#${route}`, self.registration.scope).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
          client.postMessage({ type: 'MIROBYTE_NAVIGATE_ROUTE', route });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
