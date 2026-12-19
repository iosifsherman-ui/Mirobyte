/* =========================================================================
 * BANK OF MIROBYTE v5.2 — Firebase Cloud Messaging Service Worker
 * =========================================================================
 * Обрабатывает фоновые push-уведомления (сообщения Телеграфа, переводы,
 * торговля, достижения, системные события и безопасность).
 * Исправлен холодный запуск через персистентное кэширование публичного
 * конфига Firebase в CacheStorage и расширена поддержка deep-link.
 * Рекламные рассылки строго запрещены.
 * ========================================================================= */

/* global importScripts, firebase, self, clients, caches, Response */

importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js');

const FCM_CONFIG_CACHE = 'mirobyte-fcm-config-v1';
const FCM_CONFIG_URL = '/__mb_fcm_public_config__.json';

let messagingInstance = null;

async function persistPublicConfig(cfg) {
  try {
    if (!cfg || !cfg.messagingSenderId || !cfg.apiKey || !cfg.projectId || !cfg.appId) return;
    const cache = await caches.open(FCM_CONFIG_CACHE);
    const safeCfg = {
      apiKey: cfg.apiKey,
      authDomain: cfg.authDomain || `${cfg.projectId}.firebaseapp.com`,
      databaseURL: cfg.databaseURL || 'https://mirobyte-bank-default-rtdb.firebaseio.com',
      projectId: cfg.projectId,
      messagingSenderId: cfg.messagingSenderId,
      appId: cfg.appId
    };
    await cache.put(FCM_CONFIG_URL, new Response(JSON.stringify(safeCfg), {
      headers: { 'Content-Type': 'application/json' }
    }));
  } catch (e) {}
}

async function restorePublicConfig() {
  try {
    const cache = await caches.open(FCM_CONFIG_CACHE);
    const resp = await cache.match(FCM_CONFIG_URL);
    if (!resp) return null;
    return await resp.json();
  } catch (e) {
    return null;
  }
}

function buildDeepLinkUrl(data) {
  const route = typeof data.route === 'string' && data.route.startsWith('/') ? data.route : '/';
  const params = new URLSearchParams();
  if (data.tab) params.set('tab', String(data.tab));
  if (data.subTab) params.set('subTab', String(data.subTab));
  if (data.profileUser) params.set('profileUser', String(data.profileUser));
  const qs = params.toString();
  const hashPart = route === '/' && !qs ? '' : `#${route}${qs ? `?${qs}` : ''}`;
  return data.url || new URL(`./${hashPart}`, self.registration.scope).href;
}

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
        // Если сервер уже прислал top-level notification, браузер сам покажет уведомление — избегаем дубля
        if (payload?.notification && (payload.notification.title || payload.notification.body)) {
          return;
        }
        const data = payload?.data || {};
        const category = String(data.category || 'system');

        // Блокируем любые непредусмотренные рекламные категории
        if (category === 'ads' || category === 'promo' || category === 'marketing') {
          return;
        }

        const title = data.title || 'BANK OF MIROBYTE';
        const body = data.body || 'Новое событие в вашем аккаунте.';
        const route = typeof data.route === 'string' && data.route.startsWith('/') ? data.route : '/';
        const tag = data.dedupeKey || data.tag || `mirobyte-${category}-${Date.now()}`;

        const options = {
          body,
          icon: data.icon || undefined,
          badge: data.badge || undefined,
          tag,
          renotify: false,
          data: {
            route,
            tab: data.tab || '',
            subTab: data.subTab || '',
            profileUser: data.profileUser || '',
            category,
            url: data.url || ''
          },
          requireInteraction: category === 'security' || category === 'newDevice'
        };

        return self.registration.showNotification(title, options);
      });
    }
  } catch (e) {
    // Ошибка конфигурации не должна ломать жизненный цикл Service Worker
  }
}

// 1. Получение конфигурации от открытой вкладки + сохранение для холодного старта
self.addEventListener('message', (event) => {
  if (event?.data?.type === 'MIROBYTE_INIT_FCM' && event.data.config) {
    persistPublicConfig(event.data.config);
    initMessagingWithConfig(event.data.config);
  }
});

// 2. Инициализация из query-строки регистрации SW + сохранение в CacheStorage
try {
  const swUrl = new URL(self.location.href);
  const encodedCfg = swUrl.searchParams.get('cfg');
  if (encodedCfg) {
    const parsedCfg = JSON.parse(decodeURIComponent(encodedCfg));
    persistPublicConfig(parsedCfg);
    initMessagingWithConfig(parsedCfg);
  } else {
    // 3. Холодный старт без открытой вкладки — восстанавливаем конфиг из CacheStorage
    restorePublicConfig().then((cachedCfg) => {
      if (cachedCfg) initMessagingWithConfig(cachedCfg);
    });
  }
} catch (e) {}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    restorePublicConfig().then((cachedCfg) => {
      if (cachedCfg) initMessagingWithConfig(cachedCfg);
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification?.data || {};
  const route = typeof data.route === 'string' && data.route.startsWith('/') ? data.route : '/';
  const payload = {
    type: 'MIROBYTE_NAVIGATE_DEEP',
    route,
    tab: data.tab || '',
    subTab: data.subTab || '',
    profileUser: data.profileUser || ''
  };
  const targetUrl = buildDeepLinkUrl(data);

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
          client.postMessage(payload);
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
