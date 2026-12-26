// =========================================================================
// BANK OF MIROBYTE — Конфигурация безопасности, FCM, Turnstile и App Check
// =========================================================================
// ВАЖНО: Этот файл содержит ТОЛЬКО публичные клиентские идентификаторы.
// НИКОГДА не помещайте сюда Firebase Admin SDK private key,
// Cloudflare Turnstile Secret Key или другие серверные секреты!
// =========================================================================

const runtimeOverrides = (typeof window !== 'undefined' && window.MIROBYTE_SECURITY_CONFIG)
  ? window.MIROBYTE_SECURITY_CONFIG
  : {};

export const SECURITY_CONFIG = {
  // Базовый URL развёрнутых Firebase Cloud Functions (пример: 'https://us-central1-mirobyte-bank.cloudfunctions.net/api')
  // Пока пусто — сайт работает в совместимом клиентском режиме с RTDB-сессиями.
  apiBaseUrl: 'https://bank-of-mirobyte-api.vercel.app',

  // Дополнительные публичные параметры веб-приложения Firebase (из Firebase Console -> Project Settings -> Web App)
  // Необходимы для активации Firebase Auth, Firebase Cloud Messaging (Push) и Firebase App Check.
  firebaseExtraConfig: {
    apiKey: '',
    authDomain: '',
    projectId: 'mirobyte-bank',
    messagingSenderId: '',
    appId: ''
  },

  // Cloudflare Turnstile — ПУБЛИЧНЫЙ Site Key (получите в Cloudflare Dashboard -> Turnstile -> Add widget).
  // Вставьте ваш настоящий Site Key ниже. Secret Key НИКОГДА сюда не добавляйте —
  // сохраняйте его только на сервере командой: firebase functions:secrets:set TURNSTILE_SECRET_KEY
  turnstileSiteKey: '',

  // Firebase Cloud Messaging — публичный Web Push VAPID ключ (Firebase Console -> Cloud Messaging -> Web Push certificates)
  fcmVapidKey: '',

  // Firebase App Check — публичный Site Key reCAPTCHA v3 / Enterprise
  appCheckSiteKey: '',

  // Политика сохранённых аккаунтов и сессий
  maxSavedAccounts: 5,
  sessionTtlMs: 30 * 24 * 60 * 60 * 1000, // 30 дней
  suspiciousFailThreshold: 2,             // Показывать CAPTCHA при >= 2 неудачных попытках входа
  sessionHeartbeatMs: 5 * 60 * 1000,      // Обновление lastActiveAt не чаще раза в 5 минут

  ...runtimeOverrides
};

export function isBackendApiConfigured() {
  return typeof SECURITY_CONFIG.apiBaseUrl === 'string' && SECURITY_CONFIG.apiBaseUrl.trim().startsWith('https://');
}

export function isTurnstileConfigured() {
  return typeof SECURITY_CONFIG.turnstileSiteKey === 'string' && SECURITY_CONFIG.turnstileSiteKey.trim().length > 8;
}

export function isFcmConfigured() {
  return Boolean(
    SECURITY_CONFIG.firebaseExtraConfig?.apiKey &&
    SECURITY_CONFIG.firebaseExtraConfig?.messagingSenderId &&
    SECURITY_CONFIG.firebaseExtraConfig?.appId &&
    SECURITY_CONFIG.fcmVapidKey
  );
}

export function isAppCheckConfigured() {
  return Boolean(
    SECURITY_CONFIG.firebaseExtraConfig?.apiKey &&
    SECURITY_CONFIG.appCheckSiteKey
  );
}

export function getBackendModeInfo() {
  const configured = isBackendApiConfigured();
  return {
    mode: configured ? 'cloud-functions' : 'rtdb-only',
    apiConfigured: configured,
    apiBaseUrl: configured ? SECURITY_CONFIG.apiBaseUrl.trim().replace(/\/+$/, '') : '',
    label: configured ? 'Cloud Functions API подключён' : 'RTDB-режим (Cloud Functions API не настроен)'
  };
}
