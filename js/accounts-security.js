// =========================================================================
// BANK OF MIROBYTE — Модуль «Мои аккаунты», «Мои устройства», Push (FCM),
// Cloudflare Turnstile CAPTCHA и Firebase App Check
// =========================================================================
// ВАЖНО:
// - Никаких открытых паролей, их хешей или многоразовых секретов в localStorage/IndexedDB/cookie.
// - Используются исключительно отзывные непрозрачные сессионные токены (SHA-256 хеш хранится в БД).
// - Лимит в 5 аккаунтов действует на уровне локального списка браузера.
// - Push-уведомления предназначены ТОЛЬКО для системных и игровых событий (без рекламы).
// =========================================================================

import {
  normalizeLogin,
  escapeHtml,
  sanitizeImageUrl,
  cleanFirebaseObject
} from './math.js?v=9.4.0';

import {
  SECURITY_CONFIG,
  isBackendApiConfigured,
  isTurnstileConfigured,
  isFcmConfigured,
  isAppCheckConfigured
} from './security-config.js?v=9.4.0';

let Core = null;

const SAVED_ACCOUNTS_KEY = 'mb_saved_accounts_v1';
const ACTIVE_SESSION_KEY = 'mb_active_session_v1';
const DEVICE_ID_KEY = 'mb_device_id_v1';
const NOTIF_PREFS_LOCAL_KEY = 'mb_notif_prefs_v1';

const DEFAULT_NOTIF_PREFS = {
  enabled: false,
  messages: true,
  transfers: true,
  gameEvents: true,
  security: true,
  newDevice: true,
  system: true
};

// Runtime state
let activeSessionListenerRef = null;
let activeSessionListenerCb = null;
let activeRevokedBeforeRef = null;
let activeRevokedBeforeCb = null;
let activeSessionsCache = {};
let sessionsListListenerRef = null;
let sessionsListListenerCb = null;
let sessionHeartbeatTimer = null;
let pendingSaveAccountPrompt = null; // { username, userKey, sessionId, sessionToken }
let previousUserBeforeAddAccount = null;

// Turnstile runtime state
let turnstileScriptPromise = null;
let turnstileWidgetId = null;
let turnstileLastToken = '';
let turnstileVisible = false;

// FCM runtime state
let fcmSwRegistration = null;
let fcmForegroundBound = false;
let fcmCurrentToken = null;

export function bindCoreToAccountsSecurity(coreRef) {
  Core = coreRef;
}

async function buildAuthenticatedHeaders(extraHeaders = {}, includeJsonContentType = true) {
  const headers = includeJsonContentType ? { 'Content-Type': 'application/json', ...extraHeaders } : { ...extraHeaders };
  try {
    if (typeof firebase !== 'undefined' && firebase.auth && firebase.auth().currentUser) {
      const idTok = await firebase.auth().currentUser.getIdToken();
      if (idTok) headers.Authorization = `Bearer ${idTok}`;
    }
  } catch (e) {}
  try {
    const activeSess = getActiveLocalSession();
    if (activeSess && activeSess.userKey && activeSess.sessionId && activeSess.sessionToken) {
      headers['X-Session-User'] = encodeURIComponent(String(activeSess.userKey));
      headers['X-Session-Id'] = String(activeSess.sessionId);
      headers['X-Session-Token'] = String(activeSess.sessionToken);
    }
  } catch (e) {}
  return headers;
}

export async function apiPostAuthenticated(endpoint, payload = {}, extraHeaders = {}) {
  const base = String(SECURITY_CONFIG.apiBaseUrl || '').replace(/\/$/, '');
  if (!base.startsWith('https://')) {
    return { ok: false, status: 0, data: { error: 'Серверный API не настроен.' } };
  }
  const headers = await buildAuthenticatedHeaders(extraHeaders, true);
  try {
    const resp = await fetch(`${base}${endpoint}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload || {})
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: { error: 'Ошибка связи с сервером.' } };
  }
}

export async function apiGetAuthenticated(endpoint, extraHeaders = {}) {
  const base = String(SECURITY_CONFIG.apiBaseUrl || '').replace(/\/$/, '');
  if (!base.startsWith('https://')) {
    return { ok: false, status: 0, data: { error: 'Серверный API не настроен.' } };
  }
  const headers = await buildAuthenticatedHeaders(extraHeaders, false);
  try {
    const resp = await fetch(`${base}${endpoint}`, {
      method: 'GET',
      headers
    });
    const data = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data };
  } catch (e) {
    return { ok: false, status: 0, data: { error: 'Ошибка связи с сервером.' } };
  }
}

// -------------------------------------------------------------------------
// 1. КРИПТОГРАФИЧЕСКИЕ ХЕЛПЕРЫ ДЛЯ СЕССИЙ (БЕЗ ХРАНЕНИЯ ПАРОЛЕЙ)
// -------------------------------------------------------------------------
function generateOpaqueToken(byteLength = 32) {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(text) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder().encode(String(text));
    const buf = await crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback only for non-secure contexts (e.g. file:// local test)
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ('00000000' + (h >>> 0).toString(16)).slice(-8).repeat(8);
}

// -------------------------------------------------------------------------
// 2. ОПРЕДЕЛЕНИЕ УСТРОЙСТВА И БРАУЗЕРА (БЕЗ АГРЕССИВНОГО FINGERPRINTING)
// -------------------------------------------------------------------------
export function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id || id.length < 12) {
      id = 'dev_' + generateOpaqueToken(12);
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch (e) {
    return 'dev_ephemeral_' + generateOpaqueToken(8);
  }
}

export function detectDeviceInfo() {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
  const uaData = (typeof navigator !== 'undefined' && navigator.userAgentData) ? navigator.userAgentData : null;

  let browser = 'Браузер';
  if (/YaBrowser/i.test(ua)) browser = 'Яндекс Браузер';
  else if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet';
  else if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
  else if (/Chromium/i.test(ua)) browser = 'Chromium';

  let os = 'Неизвестная ОС';
  let deviceType = 'desktop';
  let deviceName = 'Устройство / Браузер';

  if (/Android/i.test(ua)) {
    os = 'Android';
    deviceType = /Mobile/i.test(ua) ? 'mobile' : 'tablet';
    if (/SM-|Samsung|Galaxy/i.test(ua)) deviceName = 'Samsung Galaxy / Android';
    else if (/Pixel/i.test(ua)) deviceName = 'Google Pixel / Android';
    else if (/Xiaomi|Redmi|POCO|Mi /i.test(ua)) deviceName = 'Xiaomi / Android';
    else if (/HUAWEI|Honor/i.test(ua)) deviceName = 'Huawei / Android';
    else deviceName = deviceType === 'tablet' ? 'Планшет / Android' : 'Смартфон / Android';
  } else if (/iPhone/i.test(ua)) {
    os = 'iOS';
    deviceType = 'mobile';
    deviceName = 'iPhone / iOS';
  } else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)) {
    os = 'iPadOS';
    deviceType = 'tablet';
    deviceName = 'iPad / iPadOS';
  } else if (/Windows/i.test(ua) || uaData?.platform === 'Windows') {
    os = 'Windows';
    deviceType = 'desktop';
    deviceName = 'Windows / ПК';
  } else if (/Mac OS X|Macintosh/i.test(ua) || uaData?.platform === 'macOS') {
    os = 'macOS';
    deviceType = 'desktop';
    deviceName = 'macOS / ПК';
  } else if (/CrOS/i.test(ua)) {
    os = 'ChromeOS';
    deviceType = 'desktop';
    deviceName = 'Chromebook / ChromeOS';
  } else if (/Linux/i.test(ua) || uaData?.platform === 'Linux') {
    os = 'Linux';
    deviceType = 'desktop';
    deviceName = 'Linux / ПК';
  }

  return {
    deviceId: getOrCreateDeviceId(),
    deviceName,
    deviceType,
    browser,
    os
  };
}

function formatSessionDateTime(ts) {
  if (!ts || !Number.isFinite(Number(ts))) return '—';
  try {
    return new Date(Number(ts)).toLocaleString('ru-RU', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return '—';
  }
}

// -------------------------------------------------------------------------
// 3. ЛОКАЛЬНОЕ ХРАНИЛИЩЕ СОХРАНЁННЫХ АККАУНТОВ (ДО 5, ТОЛЬКО ТОКЕНЫ СЕССИЙ)
// -------------------------------------------------------------------------
export function getSavedAccounts() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVED_ACCOUNTS_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(a => a && typeof a.userKey === 'string' && typeof a.username === 'string' && typeof a.sessionId === 'string')
      .slice(0, SECURITY_CONFIG.maxSavedAccounts);
  } catch (e) {
    return [];
  }
}

function writeSavedAccounts(list) {
  const safe = (Array.isArray(list) ? list : [])
    .slice(0, SECURITY_CONFIG.maxSavedAccounts)
    .map(a => ({
      userKey: normalizeLogin(a.userKey || a.username),
      username: String(a.username || ''),
      sessionId: String(a.sessionId || ''),
      sessionToken: String(a.sessionToken || ''),
      deviceId: String(a.deviceId || getOrCreateDeviceId()),
      savedAt: Number(a.savedAt || Date.now()),
      lastUsedAt: Number(a.lastUsedAt || Date.now()),
      needsReauth: !!a.needsReauth
    }));
  try {
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(safe));
  } catch (e) {}
  return safe;
}

export function getActiveLocalSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(ACTIVE_SESSION_KEY) || sessionStorage.getItem(ACTIVE_SESSION_KEY) || 'null');
    if (raw && typeof raw.sessionId === 'string' && typeof raw.userKey === 'string') return raw;
  } catch (e) {}
  return null;
}

function setActiveLocalSession(sessionObj, persistInLocalStorage = true) {
  try {
    if (!sessionObj) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      sessionStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    const payload = JSON.stringify({
      userKey: normalizeLogin(sessionObj.userKey || sessionObj.username),
      username: String(sessionObj.username || ''),
      sessionId: String(sessionObj.sessionId || ''),
      sessionToken: String(sessionObj.sessionToken || ''),
      createdAt: Number(sessionObj.createdAt || Date.now())
    });
    if (persistInLocalStorage) {
      localStorage.setItem(ACTIVE_SESSION_KEY, payload);
      sessionStorage.setItem(ACTIVE_SESSION_KEY, payload);
    } else {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      sessionStorage.setItem(ACTIVE_SESSION_KEY, payload);
    }
  } catch (e) {}
}

export function isAccountSavedLocally(username) {
  const key = normalizeLogin(username);
  return getSavedAccounts().some(a => a.userKey === key);
}

// -------------------------------------------------------------------------
// 4. СОЗДАНИЕ, ПРОВЕРКА И ОТЗЫВ СЕССИЙ В FIREBASE (+ СЕРВЕРНЫЙ API)
// -------------------------------------------------------------------------
export async function createDeviceSessionOnAuth(username, options = {}) {
  if (!Core || !username || Core.state.isDemoMode) return null;
  const userKey = normalizeLogin(username);
  const dev = detectDeviceInfo();
  const now = Core.getServerTime();
  const sessionId = options.backendSession?.sessionId || ('sess_' + generateOpaqueToken(12));
  const sessionToken = options.backendSession?.sessionToken || generateOpaqueToken(32);
  const tokenHash = await sha256Hex(sessionToken);

  // Проверяем, встречалось ли ранее это устройство у пользователя
  let isNewDevice = false;
  try {
    const existingSnap = await Core.db.ref(`bankSecurity/sessions/${userKey}`).once('value');
    const existingMap = existingSnap.val() || {};
    const existingList = Object.values(existingMap);
    if (existingList.length > 0) {
      isNewDevice = !existingList.some(s => s && s.deviceId === dev.deviceId);
    }
  } catch (e) {}

  const sessionRecord = cleanFirebaseObject({
    sessionId,
    tokenHash,
    userKey,
    deviceId: dev.deviceId,
    deviceName: dev.deviceName,
    deviceType: dev.deviceType,
    browser: dev.browser,
    os: dev.os,
    createdAt: now,
    lastLoginAt: now,
    lastActiveAt: now,
    expiresAt: now + SECURITY_CONFIG.sessionTtlMs,
    status: 'active'
  });

  // Если подключён серверный API (Firebase Cloud Functions), регистрируем также через сервер
  if (isBackendApiConfigured() && options.backendSession) {
    // Сервер уже создал запись, синхронизируем только локальный токен
  } else {
    try {
      await Core.db.ref(`bankSecurity/sessions/${userKey}/${sessionId}`).set(sessionRecord);
    } catch (e) {}
  }

  const localSession = {
    userKey,
    username,
    sessionId,
    sessionToken,
    createdAt: now
  };
  setActiveLocalSession(localSession, true);

  // Если аккаунт уже был в списке «Мои аккаунты», обновляем его сессию
  const saved = getSavedAccounts();
  const idx = saved.findIndex(a => a.userKey === userKey);
  if (idx >= 0) {
    saved[idx] = {
      ...saved[idx],
      username,
      sessionId,
      sessionToken,
      deviceId: dev.deviceId,
      lastUsedAt: now,
      needsReauth: false
    };
    writeSavedAccounts(saved);
  } else if (options.promptToSave !== false) {
    // Предлагаем пользователю сохранить аккаунт на этом устройстве
    pendingSaveAccountPrompt = {
      username,
      userKey,
      sessionId,
      sessionToken,
      deviceId: dev.deviceId
    };
    setTimeout(() => showSaveAccountPromptModal(), 350);
  }

  // Уведомление владельцу при входе с нового устройства
  if (isNewDevice && !options.isRegistration) {
    const timeStr = formatSessionDateTime(now);
    Core.addSystemMessage(
      username,
      '🔐 Вход с нового устройства',
      `Обнаружен вход в ваш аккаунт с нового устройства: ${dev.deviceName} (${dev.browser}, ${dev.os}) — ${timeStr}. Если это были не вы, немедленно завершите сессию в разделе «Настройки → Безопасность → Мои устройства» и смените пароль.`
    );
    Core.logSecurityEvent('Новый вход', `Аккаунт @${username}: вход с нового устройства (${dev.deviceName}, ${dev.browser})`, 'warning');
  }

  previousUserBeforeAddAccount = null;
  watchActiveSession(userKey, sessionId, tokenHash);
  subscribeUserSessionsList(userKey);
  startSessionHeartbeat();
  syncNotificationPrefsFromUser();
  return localSession;
}

export async function verifySessionValidity(userKey, sessionId, sessionToken) {
  if (!Core || !userKey || !sessionId || !sessionToken) return { valid: false, reason: 'missing_session' };
  const normKey = normalizeLogin(userKey);
  try {
    const [sessSnap, metaSnap] = await Promise.all([
      Core.db.ref(`bankSecurity/sessions/${normKey}/${sessionId}`).once('value'),
      Core.db.ref(`bankSecurity/sessionMeta/${normKey}/revokedBefore`).once('value')
    ]);
    const rec = sessSnap.val();
    if (!rec) return { valid: false, reason: 'not_found' };
    if (rec.status !== 'active') return { valid: false, reason: 'revoked' };
    const now = Core.getServerTime();
    if (rec.expiresAt && now > Number(rec.expiresAt)) return { valid: false, reason: 'expired' };
    const revokedBefore = Number(metaSnap.val() || 0);
    if (revokedBefore > 0 && Number(rec.createdAt || 0) < revokedBefore) {
      return { valid: false, reason: 'revoked_all' };
    }
    const computedHash = await sha256Hex(sessionToken);
    if (computedHash !== rec.tokenHash) return { valid: false, reason: 'token_mismatch' };
    return { valid: true, record: rec };
  } catch (e) {
    return { valid: false, reason: 'network_error' };
  }
}

export function stopWatchingActiveSession() {
  if (activeSessionListenerRef && activeSessionListenerCb) {
    try { activeSessionListenerRef.off('value', activeSessionListenerCb); } catch (e) {}
  }
  activeSessionListenerRef = null;
  activeSessionListenerCb = null;

  if (activeRevokedBeforeRef && activeRevokedBeforeCb) {
    try { activeRevokedBeforeRef.off('value', activeRevokedBeforeCb); } catch (e) {}
  }
  activeRevokedBeforeRef = null;
  activeRevokedBeforeCb = null;

  if (sessionsListListenerRef && sessionsListListenerCb) {
    try { sessionsListListenerRef.off('value', sessionsListListenerCb); } catch (e) {}
  }
  sessionsListListenerRef = null;
  sessionsListListenerCb = null;
  activeSessionsCache = {};

  if (sessionHeartbeatTimer) {
    clearInterval(sessionHeartbeatTimer);
    sessionHeartbeatTimer = null;
  }
}

function watchActiveSession(userKey, sessionId, expectedTokenHash) {
  stopWatchingActiveSession();
  if (!Core || !userKey || !sessionId) return;
  const normKey = normalizeLogin(userKey);

  activeSessionListenerRef = Core.db.ref(`bankSecurity/sessions/${normKey}/${sessionId}`);
  activeSessionListenerCb = (snap) => {
    if (!Core.state.currentUser || normalizeLogin(Core.state.currentUser) !== normKey || Core.state.isDemoMode) return;
    const rec = snap.val();
    if (!rec || rec.status !== 'active' || (expectedTokenHash && rec.tokenHash !== expectedTokenHash)) {
      handleRemoteSessionRevocation(normKey, sessionId);
    }
  };
  activeSessionListenerRef.on('value', activeSessionListenerCb);

  const localSess = getActiveLocalSession();
  const createdAt = Number(localSess?.createdAt || 0);
  activeRevokedBeforeRef = Core.db.ref(`bankSecurity/sessionMeta/${normKey}/revokedBefore`);
  activeRevokedBeforeCb = (snap) => {
    if (!Core.state.currentUser || normalizeLogin(Core.state.currentUser) !== normKey || Core.state.isDemoMode) return;
    const revokedBefore = Number(snap.val() || 0);
    if (revokedBefore > 0 && createdAt > 0 && createdAt < revokedBefore) {
      handleRemoteSessionRevocation(normKey, sessionId);
    }
  };
  activeRevokedBeforeRef.on('value', activeRevokedBeforeCb);
}

function handleRemoteSessionRevocation(userKey, sessionId) {
  const saved = getSavedAccounts();
  let changed = false;
  saved.forEach(a => {
    if (a.userKey === userKey && a.sessionId === sessionId) {
      a.needsReauth = true;
      a.sessionToken = '';
      changed = true;
    }
  });
  if (changed) writeSavedAccounts(saved);

  stopWatchingActiveSession();
  setActiveLocalSession(null);
  unregisterCurrentDeviceFcmToken(userKey);

  if (Core && Core.state.currentUser && normalizeLogin(Core.state.currentUser) === userKey) {
    Core.handleLogout({ silent: true, skipSessionRevoke: true });
    Core.showToast('Сессия была завершена (возможно, с другого устройства или после смены пароля). Войдите снова.', 'error');
  }
}

function subscribeUserSessionsList(userKey) {
  if (!Core || !userKey || Core.state.isDemoMode) return;
  const normKey = normalizeLogin(userKey);
  if (sessionsListListenerRef && sessionsListListenerCb) {
    try { sessionsListListenerRef.off('value', sessionsListListenerCb); } catch (e) {}
  }
  sessionsListListenerRef = Core.db.ref(`bankSecurity/sessions/${normKey}`);
  sessionsListListenerCb = (snap) => {
    activeSessionsCache = snap.val() || {};
    if (Core.state.currentRoute === '/settings' || Core.state.currentRoute === '/seting') {
      renderMyDevicesSection();
    }
  };
  sessionsListListenerRef.on('value', sessionsListListenerCb);
}

function startSessionHeartbeat() {
  if (sessionHeartbeatTimer) clearInterval(sessionHeartbeatTimer);
  sessionHeartbeatTimer = setInterval(() => {
    if (!Core || !Core.state.currentUser || Core.state.isDemoMode) return;
    const sess = getActiveLocalSession();
    if (!sess || !sess.sessionId) return;
    const normKey = normalizeLogin(Core.state.currentUser);
    Core.db.ref(`bankSecurity/sessions/${normKey}/${sess.sessionId}/lastActiveAt`)
      .set(Core.getServerTime())
      .catch(() => {});
  }, SECURITY_CONFIG.sessionHeartbeatMs);
}

export async function validateCurrentSessionOnBoot() {
  if (!Core || !Core.state.currentUser || Core.state.isDemoMode) return;
  const userKey = normalizeLogin(Core.state.currentUser);
  const localSess = getActiveLocalSession();

  if (localSess && localSess.userKey === userKey && localSess.sessionId && localSess.sessionToken) {
    const res = await verifySessionValidity(userKey, localSess.sessionId, localSess.sessionToken);
    if (!res.valid && res.reason !== 'network_error') {
      handleRemoteSessionRevocation(userKey, localSess.sessionId);
      return;
    }
    const tokenHash = await sha256Hex(localSess.sessionToken);
    Core.db.ref(`bankSecurity/sessions/${userKey}/${localSess.sessionId}/lastActiveAt`)
      .set(Core.getServerTime())
      .catch(() => {});
    watchActiveSession(userKey, localSess.sessionId, tokenHash);
    subscribeUserSessionsList(userKey);
    startSessionHeartbeat();
    syncNotificationPrefsFromUser();
  } else if (isBackendApiConfigured()) {
    // В строгом серверном режиме запрещено автосоздание сессии по одному localStorage без пароля
    Core.handleLogout({ silent: true, skipSessionRevoke: true });
    Core.showToast('Требуется повторный вход для подтверждения сессии.', 'info');
  } else {
    // Совместимый статический режим до подключения Cloud Functions
    await createDeviceSessionOnAuth(Core.state.currentUser, { promptToSave: false });
  }
}

// -------------------------------------------------------------------------
// 5. УПРАВЛЕНИЕ СОХРАНЁННЫМИ АККАУНТАМИ («МОИ АККАУНТЫ», ДО 5)
// -------------------------------------------------------------------------
export function showSaveAccountPromptModal() {
  if (!pendingSaveAccountPrompt) return;
  const saved = getSavedAccounts();
  if (saved.some(a => a.userKey === pendingSaveAccountPrompt.userKey)) {
    pendingSaveAccountPrompt = null;
    return;
  }
  const modal = document.getElementById('saveAccountPromptModal');
  const nameEl = document.getElementById('saveAccountPromptUsername');
  const limitEl = document.getElementById('saveAccountPromptLimitHint');
  if (!modal) return;
  if (nameEl) nameEl.innerText = `@${pendingSaveAccountPrompt.username}`;
  if (limitEl) {
    limitEl.innerText = `Сохранено в этом браузере: ${saved.length} из ${SECURITY_CONFIG.maxSavedAccounts}. Пароль не сохраняется — используется отзывная сессия.`;
  }
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function closeSaveAccountPromptModal() {
  pendingSaveAccountPrompt = null;
  const modal = document.getElementById('saveAccountPromptModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

export function confirmSaveCurrentAccount() {
  if (!Core) return;
  const target = pendingSaveAccountPrompt || (() => {
    const sess = getActiveLocalSession();
    if (!sess || !Core.state.currentUser) return null;
    return {
      username: Core.state.currentUser,
      userKey: normalizeLogin(Core.state.currentUser),
      sessionId: sess.sessionId,
      sessionToken: sess.sessionToken,
      deviceId: getOrCreateDeviceId()
    };
  })();

  if (!target) {
    closeSaveAccountPromptModal();
    return Core.showToast('Нет активной сессии для сохранения.', 'error');
  }

  const saved = getSavedAccounts();
  const existingIdx = saved.findIndex(a => a.userKey === target.userKey);
  if (existingIdx < 0 && saved.length >= SECURITY_CONFIG.maxSavedAccounts) {
    closeSaveAccountPromptModal();
    return Core.showToast(`Достигнут лимит: максимум ${SECURITY_CONFIG.maxSavedAccounts} сохранённых аккаунтов в этом браузере. Удалите один из них, чтобы добавить новый.`, 'error');
  }

  const now = Core.getServerTime();
  const entry = {
    userKey: target.userKey,
    username: target.username,
    sessionId: target.sessionId,
    sessionToken: target.sessionToken,
    deviceId: target.deviceId || getOrCreateDeviceId(),
    savedAt: now,
    lastUsedAt: now,
    needsReauth: false
  };

  if (existingIdx >= 0) saved[existingIdx] = entry;
  else saved.push(entry);

  writeSavedAccounts(saved);
  closeSaveAccountPromptModal();
  renderMyAccountsSection();
  if (window.renderMobileDrawerContent) window.renderMobileDrawerContent();
  Core.showToast(`Аккаунт @${target.username} добавлен в «Мои аккаунты»!`, 'success');
}

export async function switchToSavedAccount(userKey) {
  if (!Core) return;
  const normKey = normalizeLogin(userKey);
  const saved = getSavedAccounts();
  const entry = saved.find(a => a.userKey === normKey);
  if (!entry) return Core.showToast('Сохранённый аккаунт не найден.', 'error');

  if (Core.state.currentUser && normalizeLogin(Core.state.currentUser) === normKey && !Core.state.isDemoMode) {
    return Core.showToast(`Вы уже находитесь в аккаунте @${entry.username}.`, 'info');
  }

  const targetUser = Core.findUser(entry.username);
  if (!targetUser) {
    return Core.showToast('Аккаунт не найден в базе данных.', 'error');
  }
  if (targetUser.isBlocked && normKey !== 'iosif') {
    return Core.showToast('Этот счёт заблокирован (Долговая Тюрьма)!', 'error');
  }

  if (entry.needsReauth || !entry.sessionToken) {
    openReauthForAccount(entry.username);
    return;
  }

  // Проверяем действительность сессии перед переключением!
  const check = await verifySessionValidity(normKey, entry.sessionId, entry.sessionToken);
  if (!check.valid) {
    entry.needsReauth = true;
    entry.sessionToken = '';
    writeSavedAccounts(saved);
    renderMyAccountsSection();
    if (window.renderMobileDrawerContent) window.renderMobileDrawerContent();
    Core.showToast(`Сессия @${entry.username} недействительна или отозвана. Введите пароль для повторного входа.`, 'error');
    openReauthForAccount(entry.username);
    return;
  }

  // Если подключён backend API с Firebase Custom Auth — обмениваем сессию на свежий Custom Token
  if (isBackendApiConfigured() && SECURITY_CONFIG.firebaseExtraConfig?.apiKey && typeof firebase !== 'undefined' && firebase.auth) {
    try {
      const resp = await fetch(`${SECURITY_CONFIG.apiBaseUrl.replace(/\/$/, '')}/auth/switch-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userKey: normKey,
          sessionId: entry.sessionId,
          sessionToken: entry.sessionToken
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data?.customToken) {
          await firebase.auth().signInWithCustomToken(data.customToken);
        }
      }
    } catch (e) {}
  }

  const now = Core.getServerTime();
  entry.lastUsedAt = now;
  writeSavedAccounts(saved);

  Core.state.isDemoMode = false;
  Core.state.currentUser = targetUser.username;
  localStorage.setItem('mirobyte_active_user', targetUser.username);
  setActiveLocalSession({
    userKey: normKey,
    username: targetUser.username,
    sessionId: entry.sessionId,
    sessionToken: entry.sessionToken,
    createdAt: Number(check.record?.createdAt || now)
  }, true);

  Core.db.ref(`bankSecurity/sessions/${normKey}/${entry.sessionId}/lastActiveAt`).set(now).catch(() => {});
  const tokenHash = await sha256Hex(entry.sessionToken);
  watchActiveSession(normKey, entry.sessionId, tokenHash);
  subscribeUserSessionsList(normKey);
  startSessionHeartbeat();
  syncNotificationPrefsFromUser();

  if (window.closeMobileDrawer) window.closeMobileDrawer();
  closeAccountsModal();
  Core.renderCurrentView();
  if (window.renderMobileDrawerContent) window.renderMobileDrawerContent();
  Core.showToast(`Переключено на аккаунт @${targetUser.username}`, 'success');
}

export async function removeSavedAccount(userKey) {
  if (!Core) return;
  const normKey = normalizeLogin(userKey);
  const saved = getSavedAccounts();
  const entry = saved.find(a => a.userKey === normKey);
  if (!entry) return;

  const isCurrent = Core.state.currentUser && normalizeLogin(Core.state.currentUser) === normKey;
  const confirmed = await Core.askRoyalConfirm({
    title: 'Удалить сохранённый аккаунт?',
    message: `Аккаунт @${entry.username} будет удалён из списка «Мои аккаунты» на этом браузере, а его локальная сессия будет завершена. Остальные сохранённые аккаунты не пострадают.`,
    okText: 'Удалить',
    cancelText: 'Отмена',
    isDanger: true
  });
  if (!confirmed) return;

  // Завершаем ТОЛЬКО локальную сессию удаляемого аккаунта
  if (entry.sessionId) {
    try {
      await Core.db.ref(`bankSecurity/sessions/${normKey}/${entry.sessionId}`).update({
        status: 'revoked',
        revokedAt: Core.getServerTime()
      });
    } catch (e) {}
  }
  await unregisterCurrentDeviceFcmToken(normKey);

  const next = saved.filter(a => a.userKey !== normKey);
  writeSavedAccounts(next);

  if (isCurrent) {
    Core.handleLogout({ silent: true, skipSessionRevoke: true });
    Core.showToast(`Аккаунт @${entry.username} удалён из сохранённых и выполнен выход.`, 'info');
  } else {
    renderMyAccountsSection();
    if (window.renderMobileDrawerContent) window.renderMobileDrawerContent();
    Core.showToast(`Аккаунт @${entry.username} удалён из сохранённых.`, 'info');
  }
}

export function startAddAnotherAccount() {
  if (!Core) return;
  const saved = getSavedAccounts();
  if (saved.length >= SECURITY_CONFIG.maxSavedAccounts) {
    return Core.showToast(`Достигнут лимит: максимум ${SECURITY_CONFIG.maxSavedAccounts} сохранённых аккаунтов в этом браузере. Удалите один из сохранённых, чтобы добавить новый.`, 'error');
  }

  previousUserBeforeAddAccount = Core.state.currentUser || null;
  if (window.closeMobileDrawer) window.closeMobileDrawer();
  closeAccountsModal();

  // Временно показываем экран входа, сохраняя возможность вернуться
  Core.state.isDemoMode = false;
  Core.state.currentUser = null;
  Core.setAuthMode('login');
  Core.renderCurrentView();

  const backBtn = document.getElementById('authReturnToPrevAccountBtn');
  if (backBtn) {
    backBtn.classList.toggle('hidden', !previousUserBeforeAddAccount);
  }
  const userInp = document.getElementById('inputUsername');
  const passInp = document.getElementById('inputPassword');
  if (userInp) { userInp.value = ''; userInp.focus(); }
  if (passInp) passInp.value = '';
}

export function cancelAddAnotherAccount() {
  if (!Core || !previousUserBeforeAddAccount) return;
  Core.state.currentUser = previousUserBeforeAddAccount;
  previousUserBeforeAddAccount = null;
  document.getElementById('authReturnToPrevAccountBtn')?.classList.add('hidden');
  Core.renderCurrentView();
}

function openReauthForAccount(username) {
  previousUserBeforeAddAccount = Core.state.currentUser || null;
  if (window.closeMobileDrawer) window.closeMobileDrawer();
  closeAccountsModal();
  Core.state.isDemoMode = false;
  Core.state.currentUser = null;
  Core.setAuthMode('login');
  Core.renderCurrentView();
  const userInp = document.getElementById('inputUsername');
  const passInp = document.getElementById('inputPassword');
  if (userInp) userInp.value = username;
  if (passInp) { passInp.value = ''; passInp.focus(); }
  const backBtn = document.getElementById('authReturnToPrevAccountBtn');
  if (backBtn) backBtn.classList.toggle('hidden', !previousUserBeforeAddAccount);
}

export function openAccountsModal() {
  renderMyAccountsSection();
  const modal = document.getElementById('accountsManagerModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

export function closeAccountsModal() {
  const modal = document.getElementById('accountsManagerModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

export function updateSavedAccountUsername(oldUsername, newUsername) {
  const oldKey = normalizeLogin(oldUsername);
  const newKey = normalizeLogin(newUsername);
  const saved = getSavedAccounts();
  let changed = false;
  saved.forEach(a => {
    if (a.userKey === oldKey) {
      a.userKey = newKey;
      a.username = newUsername;
      changed = true;
    }
  });
  if (changed) writeSavedAccounts(saved);

  const active = getActiveLocalSession();
  if (active && active.userKey === oldKey) {
    active.userKey = newKey;
    active.username = newUsername;
    setActiveLocalSession(active, true);
  }
}

// -------------------------------------------------------------------------
// 6. УПРАВЛЕНИЕ УСТРОЙСТВАМИ И АКТИВНЫМИ СЕССИЯМИ («МОИ УСТРОЙСТВА»)
// -------------------------------------------------------------------------
export async function revokeDeviceSession(sessionId) {
  if (!Core || !Core.state.currentUser || Core.state.isDemoMode) return;
  const userKey = normalizeLogin(Core.state.currentUser);
  const localSess = getActiveLocalSession();
  const isCurrent = localSess && localSess.sessionId === sessionId;

  const ok = await Core.askRoyalConfirm({
    title: isCurrent ? 'Завершить текущую сессию?' : 'Завершить сессию на устройстве?',
    message: isCurrent
      ? 'Вы будете разлогинены на этом устройстве.'
      : 'Устройство потеряет доступ к вашему аккаунту и потребуется повторный ввод пароля.',
    okText: 'Завершить',
    cancelText: 'Отмена',
    isDanger: true
  });
  if (!ok) return;

  const now = Core.getServerTime();
  try {
    if (isBackendApiConfigured()) {
      const apiRes = await apiPostAuthenticated('/sessions/revoke', {
        userKey,
        sessionId,
        callerSessionId: localSess?.sessionId || '',
        callerSessionToken: localSess?.sessionToken || ''
      });
      if (!apiRes.ok) {
        return Core.showToast(apiRes.data?.error || 'Не удалось завершить сессию на сервере.', 'error');
      }
    } else {
      await Core.db.ref(`bankSecurity/sessions/${userKey}/${sessionId}`).update({
        status: 'revoked',
        revokedAt: now
      });
    }
  } catch (e) {}

  if (isCurrent) {
    Core.handleLogout({ skipSessionRevoke: true });
  } else {
    Core.showToast('Сессия на выбранном устройстве завершена.', 'success');
    renderMyDevicesSection();
  }
}

export async function revokeAllOtherSessions(silent = false) {
  if (!Core || !Core.state.currentUser || Core.state.isDemoMode) return;
  const userKey = normalizeLogin(Core.state.currentUser);
  const localSess = getActiveLocalSession();
  const now = Core.getServerTime();

  try {
    const snap = await Core.db.ref(`bankSecurity/sessions/${userKey}`).once('value');
    const all = snap.val() || {};
    const updates = {};
    Object.entries(all).forEach(([sid, rec]) => {
      if (rec && rec.status === 'active' && sid !== localSess?.sessionId) {
        updates[`${sid}/status`] = 'revoked';
        updates[`${sid}/revokedAt`] = now;
      }
    });
    if (Object.keys(updates).length > 0) {
      await Core.db.ref(`bankSecurity/sessions/${userKey}`).update(updates);
    }
    if (!silent) Core.showToast('Все остальные сессии завершены.', 'success');
    renderMyDevicesSection();
  } catch (e) {
    if (!silent) Core.showToast('Не удалось завершить другие сессии.', 'error');
  }
}

export async function logoutAllDevices() {
  if (!Core || !Core.state.currentUser || Core.state.isDemoMode) return;
  const ok = await Core.askRoyalConfirm({
    title: 'Выйти на всех устройствах?',
    message: 'Все активные сессии вашего аккаунта на всех телефонах, планшетах и компьютерах (включая текущее устройство) будут немедленно отозваны.',
    okText: 'Выйти везде',
    cancelText: 'Отмена',
    isDanger: true
  });
  if (!ok) return;

  const userKey = normalizeLogin(Core.state.currentUser);
  const now = Core.getServerTime();

  try {
    if (isBackendApiConfigured()) {
      const localSessAll = getActiveLocalSession();
      const apiRes = await apiPostAuthenticated('/sessions/revoke-all', {
        userKey,
        callerSessionId: localSessAll?.sessionId || '',
        callerSessionToken: localSessAll?.sessionToken || ''
      });
      if (!apiRes.ok) {
        return Core.showToast(apiRes.data?.error || 'Не удалось завершить все сессии на сервере.', 'error');
      }
    } else {
      await Core.db.ref(`bankSecurity/sessionMeta/${userKey}/revokedBefore`).set(now + 1000);
      const snap = await Core.db.ref(`bankSecurity/sessions/${userKey}`).once('value');
      const all = snap.val() || {};
      const updates = {};
      Object.keys(all).forEach(sid => {
        updates[`${sid}/status`] = 'revoked';
        updates[`${sid}/revokedAt`] = now;
      });
      if (Object.keys(updates).length > 0) {
        await Core.db.ref(`bankSecurity/sessions/${userKey}`).update(updates);
      }
    }
  } catch (e) {}

  // Помечаем локальную сохранённую запись как требующую повторного входа
  const saved = getSavedAccounts();
  saved.forEach(a => {
    if (a.userKey === userKey) {
      a.needsReauth = true;
      a.sessionToken = '';
    }
  });
  writeSavedAccounts(saved);

  await unregisterCurrentDeviceFcmToken(userKey);
  Core.handleLogout({ silent: true, skipSessionRevoke: true });
  Core.showToast('Выполнен выход на всех устройствах.', 'info');
}

export async function revokeCurrentSessionOnLogout(userKey) {
  if (!Core || !userKey) return;
  const normKey = normalizeLogin(userKey);
  const localSess = getActiveLocalSession();
  stopWatchingActiveSession();

  if (localSess && localSess.userKey === normKey && localSess.sessionId) {
    // Если аккаунт НЕ в списке сохранённых, отзываем его сессию в БД при выходе
    if (!isAccountSavedLocally(normKey)) {
      try {
        await Core.db.ref(`bankSecurity/sessions/${normKey}/${localSess.sessionId}`).update({
          status: 'revoked',
          revokedAt: Core.getServerTime()
        });
      } catch (e) {}
    }
  }
  setActiveLocalSession(null);
  await unregisterCurrentDeviceFcmToken(normKey);
}

// -------------------------------------------------------------------------
// 7. PUSH-УВЕДОМЛЕНИЯ (FIREBASE CLOUD MESSAGING) И КАТЕГОРИИ
// -------------------------------------------------------------------------
export function getUserNotificationPrefs() {
  const u = Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null;
  let local = {};
  try { local = JSON.parse(localStorage.getItem(NOTIF_PREFS_LOCAL_KEY) || '{}'); } catch (e) {}
  return { ...DEFAULT_NOTIF_PREFS, ...local, ...(u?.notificationPrefs || {}) };
}

function syncNotificationPrefsFromUser() {
  const prefs = getUserNotificationPrefs();
  try { localStorage.setItem(NOTIF_PREFS_LOCAL_KEY, JSON.stringify(prefs)); } catch (e) {}
}

export async function saveNotificationCategoryPref(key, value) {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const allowed = ['messages', 'transfers', 'gameEvents', 'security', 'newDevice', 'system'];
  if (!allowed.includes(key)) return;
  const prefs = getUserNotificationPrefs();
  prefs[key] = !!value;
  try { localStorage.setItem(NOTIF_PREFS_LOCAL_KEY, JSON.stringify(prefs)); } catch (e) {}
  const userKey = normalizeLogin(Core.state.currentUser);
  try {
    await Core.db.ref(`bankData/users/${userKey}/notificationPrefs`).update(cleanFirebaseObject({ [key]: !!value }));
  } catch (e) {}
  Core.showToast('Настройка уведомлений обновлена.', 'info');
}

async function ensureFcmServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  if (fcmSwRegistration) return fcmSwRegistration;
  try {
    const reg = await navigator.serviceWorker.register('./firebase-messaging-sw.js');
    fcmSwRegistration = reg;
    const sw = reg.active || reg.installing || reg.waiting;
    if (sw && isFcmConfigured()) {
      sw.postMessage({
        type: 'MIROBYTE_INIT_FCM',
        config: {
          ...SECURITY_CONFIG.firebaseExtraConfig,
          databaseURL: 'https://mirobyte-bank-default-rtdb.firebaseio.com'
        }
      });
    }
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event?.data?.type === 'MIROBYTE_NAVIGATE_ROUTE' && Core) {
        Core.navigateRoute(event.data.route || '/');
      }
    });
    return reg;
  } catch (e) {
    return null;
  }
}

export async function enablePushNotifications() {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  if (typeof Notification === 'undefined') {
    return Core.showToast('Ваш браузер не поддерживает Push-уведомления.', 'error');
  }

  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    renderPushNotificationsSection();
    return Core.showToast('Разрешение на уведомления отклонено в браузере.', 'error');
  }

  const reg = await ensureFcmServiceWorker();
  const userKey = normalizeLogin(Core.state.currentUser);
  const dev = detectDeviceInfo();
  const prefs = getUserNotificationPrefs();
  prefs.enabled = true;
  try { localStorage.setItem(NOTIF_PREFS_LOCAL_KEY, JSON.stringify(prefs)); } catch (e) {}
  try {
    await Core.db.ref(`bankData/users/${userKey}/notificationPrefs`).update(cleanFirebaseObject(prefs));
  } catch (e) {}

  if (isFcmConfigured() && typeof firebase !== 'undefined' && firebase.messaging && firebase.messaging.isSupported()) {
    try {
      const messaging = firebase.messaging();
      const token = await messaging.getToken({
        vapidKey: SECURITY_CONFIG.fcmVapidKey,
        serviceWorkerRegistration: reg || undefined
      });
      if (token) {
        fcmCurrentToken = token;
        await Core.db.ref(`bankSecurity/fcmTokens/${userKey}/${dev.deviceId}`).set(cleanFirebaseObject({
          token,
          deviceId: dev.deviceId,
          deviceName: dev.deviceName,
          browser: dev.browser,
          os: dev.os,
          enabled: true,
          updatedAt: Core.getServerTime()
        }));
        if (!fcmForegroundBound) {
          fcmForegroundBound = true;
          messaging.onMessage((payload) => {
            const title = payload?.notification?.title || payload?.data?.title || 'Уведомление';
            const body = payload?.notification?.body || payload?.data?.body || '';
            Core.showToast(`${title}${body ? ': ' + body : ''}`, 'info');
          });
        }
        renderPushNotificationsSection();
        return Core.showToast('Push-уведомления (FCM) успешно включены для этого устройства!', 'success');
      }
    } catch (e) {
      renderPushNotificationsSection();
      return Core.showToast('Разрешение получено, но не удалось получить FCM-токен (проверьте VAPID-ключ в security-config.js).', 'info');
    }
  }

  renderPushNotificationsSection();
  Core.showToast('Разрешение браузера получено! Для фоновой доставки FCM заполните fcmVapidKey и firebaseExtraConfig в js/security-config.js.', 'success');
}

export async function disablePushNotifications() {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const userKey = normalizeLogin(Core.state.currentUser);
  const prefs = getUserNotificationPrefs();
  prefs.enabled = false;
  try { localStorage.setItem(NOTIF_PREFS_LOCAL_KEY, JSON.stringify(prefs)); } catch (e) {}
  try {
    await Core.db.ref(`bankData/users/${userKey}/notificationPrefs/enabled`).set(false);
  } catch (e) {}
  await unregisterCurrentDeviceFcmToken(userKey);
  renderPushNotificationsSection();
  Core.showToast('Push-уведомления отключены для этого устройства.', 'info');
}

async function unregisterCurrentDeviceFcmToken(userKey) {
  if (!Core || !userKey) return;
  const normKey = normalizeLogin(userKey);
  const devId = getOrCreateDeviceId();
  try {
    await Core.db.ref(`bankSecurity/fcmTokens/${normKey}/${devId}`).remove();
    if (fcmCurrentToken && typeof firebase !== 'undefined' && firebase.messaging && firebase.messaging.isSupported()) {
      await firebase.messaging().deleteToken().catch(() => {});
      fcmCurrentToken = null;
    }
  } catch (e) {}
}

// -------------------------------------------------------------------------
// 8. CLOUDFLARE TURNSTILE CAPTCHA И FIREBASE APP CHECK
// -------------------------------------------------------------------------
export function initFirebaseAppCheck() {
  if (!isAppCheckConfigured()) return false;
  if (typeof firebase === 'undefined' || typeof firebase.appCheck !== 'function') return false;
  try {
    const appCheck = firebase.appCheck();
    appCheck.activate(SECURITY_CONFIG.appCheckSiteKey, true);
    return true;
  } catch (e) {
    return false;
  }
}

function loadTurnstileScript() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.turnstile) return Promise.resolve(true);
  if (turnstileScriptPromise) return turnstileScriptPromise;
  turnstileScriptPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.defer = true;
    s.onload = () => {
      if (!window.turnstile) turnstileScriptPromise = null;
      resolve(!!window.turnstile);
    };
    s.onerror = () => {
      turnstileScriptPromise = null;
      resolve(false);
    };
    document.head.appendChild(s);
  });
  return turnstileScriptPromise;
}

export async function refreshAuthTurnstileVisibility(forceShow = false) {
  const container = document.getElementById('authTurnstileWrapper');
  const mount = document.getElementById('authTurnstileMount');
  const note = document.getElementById('authTurnstileNote');
  if (!container || !mount) return;

  const isReg = Core?.state?.authMode === 'register';
  const shouldShow = forceShow || isReg;
  turnstileVisible = shouldShow;

  if (!shouldShow || !isTurnstileConfigured()) {
    container.classList.add('hidden');
    return;
  }

  container.classList.remove('hidden');
  if (note) {
    note.innerHTML = '<i class="fa-solid fa-shield-halved text-emerald-400 mr-1"></i> Подтвердите, что вы не робот (Cloudflare Turnstile).';
  }

  const ok = await loadTurnstileScript();
  if (!ok || !window.turnstile) {
    turnstileLastToken = '';
    if (note) {
      note.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-amber-400 mr-1"></i> Сервис проверки CAPTCHA временно недоступен. Попробуйте обновить страницу чуть позже.';
    }
    return;
  }

  if (turnstileWidgetId !== null) {
    try { window.turnstile.reset(turnstileWidgetId); } catch (e) {}
    turnstileLastToken = '';
    return;
  }

  mount.innerHTML = '';
  turnstileWidgetId = window.turnstile.render(mount, {
    sitekey: SECURITY_CONFIG.turnstileSiteKey.trim(),
    theme: 'dark',
    language: 'ru',
    callback: (token) => {
      turnstileLastToken = token || '';
      if (note && turnstileLastToken) {
        note.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-400 mr-1"></i> Проверка подтверждена.';
      }
    },
    'expired-callback': () => {
      turnstileLastToken = '';
      if (note) {
        note.innerHTML = '<i class="fa-solid fa-clock-rotate-left text-amber-400 mr-1"></i> Срок действия проверки истёк. Пройдите её повторно.';
      }
    },
    'error-callback': () => {
      turnstileLastToken = '';
      if (note) {
        note.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-amber-400 mr-1"></i> Временная ошибка проверки CAPTCHA. Попробуйте снова.';
      }
    }
  });
}

export async function verifyTurnstileForAction(actionType = 'register') {
  const mustRequire = turnstileVisible || actionType === 'register';
  if (!mustRequire) return { ok: true, mode: 'not_required' };
  if (!isTurnstileConfigured()) {
    // До ввода публичного Site Key сайт работает в совместимом режиме; клиентский rate-limit продолжает действовать
    return { ok: true, mode: 'unconfigured' };
  }
  if (!turnstileLastToken) {
    return { ok: false, error: 'Пройдите проверку Cloudflare Turnstile перед продолжением.' };
  }
  if (!isBackendApiConfigured()) {
    return { ok: false, error: 'Сервер проверки CAPTCHA временно не подключён. Повторите попытку позже.' };
  }
  try {
    const resp = await fetch(`${SECURITY_CONFIG.apiBaseUrl.replace(/\/$/, '')}/turnstile/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: turnstileLastToken, action: actionType })
    });
    const data = await resp.json().catch(() => ({}));
    if (turnstileWidgetId !== null && window.turnstile) {
      try { window.turnstile.reset(turnstileWidgetId); } catch (e) {}
    }
    turnstileLastToken = '';
    if (resp.status === 503) {
      return { ok: false, error: data.error || 'Сервис проверки CAPTCHA временно недоступен. Попробуйте повторить через несколько секунд.' };
    }
    if (!resp.ok || !data.success) {
      return { ok: false, error: data.error || 'Проверка CAPTCHA не пройдена. Попробуйте снова.' };
    }
    return { ok: true, mode: 'verified' };
  } catch (e) {
    return { ok: false, error: 'Временная ошибка связи с сервером проверки CAPTCHA. Попробуйте снова через несколько секунд.' };
  }
}

// -------------------------------------------------------------------------
// 9. РЕНДЕР СЕКЦИЙ В НАСТРОЙКАХ БЕЗОПАСНОСТИ И МОДАЛКЕ «МОИ АККАУНТЫ»
// -------------------------------------------------------------------------
export function renderSecurityExtendedPanels() {
  if (typeof window !== 'undefined' && typeof window.renderAccountEmailSecurityCard === 'function') window.renderAccountEmailSecurityCard();
  renderMyAccountsSection();
  renderMyDevicesSection();
  renderPushNotificationsSection();
  renderProtectionStatusSection();
}

export function renderMyAccountsSection() {
  const containers = [
    document.getElementById('settingsMyAccountsList'),
    document.getElementById('accountsModalList')
  ].filter(Boolean);
  if (containers.length === 0) return;

  const saved = getSavedAccounts();
  const currentKey = Core?.state?.currentUser ? normalizeLogin(Core.state.currentUser) : '';
  const isCurrentSaved = currentKey && saved.some(a => a.userKey === currentKey);
  const canAddMore = saved.length < SECURITY_CONFIG.maxSavedAccounts;

  const html = `
    <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
      <div class="text-[11px] text-emerald-300/80">
        Сохранено в этом браузере: <b class="text-bank-gold">${saved.length} / ${SECURITY_CONFIG.maxSavedAccounts}</b>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        ${currentKey && !isCurrentSaved && !Core?.state?.isDemoMode ? `
          <button type="button" onclick="confirmSaveCurrentAccount()" class="tap-btn px-2.5 py-1 rounded-xl bg-emerald-600/20 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-600/30 text-[10px] font-bold">
            <i class="fa-solid fa-bookmark mr-1"></i> Сохранить текущий
          </button>
        ` : ''}
        <button type="button" onclick="startAddAnotherAccount()" ${!canAddMore ? 'disabled' : ''} class="tap-btn px-2.5 py-1 rounded-xl ${canAddMore ? 'bg-bank-gold text-black hover:brightness-110' : 'bg-bank-surface text-emerald-500/50 border border-bank-border cursor-not-allowed'} text-[10px] font-royal font-black uppercase">
          <i class="fa-solid fa-user-plus mr-1"></i> Добавить аккаунт
        </button>
      </div>
    </div>

    ${saved.length === 0 ? `
      <div class="p-3.5 rounded-2xl bg-bank-darkest/80 border border-bank-border/70 text-center text-xs text-emerald-300/75">
        Пока нет сохранённых аккаунтов. Сохраните текущий аккаунт, чтобы быстро переключаться между аккаунтами без повторного ввода пароля.
      </div>
    ` : `
      <div class="space-y-2">
        ${saved.map(acc => {
          const liveUser = Core?.findUser ? Core.findUser(acc.username) : null;
          const isCurr = currentKey === acc.userKey && !Core?.state?.isDemoMode;
          const av = sanitizeImageUrl(liveUser?.avatar || '');
          const bal = liveUser && Core?.formatBaity ? Core.formatBaity(liveUser.balance || 0) : '';
          const role = liveUser?.isOwner ? 'Владелец' : (liveUser?.isSuperAdmin ? 'Главный админ' : (liveUser?.isAdmin ? 'Казначей' : 'Гражданин'));
          return `
            <div class="p-2.5 rounded-2xl bg-bank-darkest border ${isCurr ? 'border-bank-gold/80 ring-1 ring-bank-gold/30' : 'border-bank-border'} flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-9 h-9 rounded-xl bg-black border border-bank-gold/40 overflow-hidden flex items-center justify-center flex-shrink-0">
                  ${av ? `<img src="${escapeHtml(av)}" class="w-full h-full object-cover">` : `<i class="fa-solid fa-user text-bank-gold text-xs"></i>`}
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-bold text-white truncate">@${escapeHtml(liveUser?.username || acc.username)}</span>
                    ${isCurr ? '<span class="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[8px] font-bold uppercase">Текущий</span>' : ''}
                    ${acc.needsReauth ? '<span class="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[8px] font-bold uppercase">Нужен вход</span>' : ''}
                  </div>
                  <div class="text-[10px] text-emerald-400/75 truncate">${escapeHtml(role)}${bal ? ` • <span class="text-bank-gold font-mono">${escapeHtml(bal)}</span>` : ''}</div>
                </div>
              </div>
              <div class="flex items-center gap-1.5 flex-shrink-0">
                ${!isCurr ? `
                  <button type="button" onclick="switchToSavedAccount('${escapeHtml(acc.userKey)}')" class="tap-btn px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-emerald-950 font-bold text-[10px] uppercase">
                    ${acc.needsReauth ? 'Войти' : 'Выбрать'}
                  </button>
                ` : ''}
                <button type="button" onclick="removeSavedAccount('${escapeHtml(acc.userKey)}')" class="tap-btn w-7 h-7 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/40 text-rose-300 flex items-center justify-center text-[11px]" title="Удалить из сохранённых">
                  <i class="fa-solid fa-trash-can"></i>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `}
    <p class="text-[10px] text-emerald-400/65 mt-2 leading-relaxed">
      <i class="fa-solid fa-circle-info mr-1 text-bank-gold"></i>
      Лимит до ${SECURITY_CONFIG.maxSavedAccounts} аккаунтов действует для текущего браузера. Пароли и их хеши локально не сохраняются — используются только отзывные сессии.
    </p>
  `;

  containers.forEach(el => { el.innerHTML = html; });
}

export function renderMyDevicesSection() {
  const box = document.getElementById('settingsMyDevicesList');
  if (!box || !Core?.state?.currentUser) return;

  const localSess = getActiveLocalSession();
  const sessions = Object.values(activeSessionsCache || {})
    .filter(s => s && s.sessionId)
    .sort((a, b) => {
      const aCur = localSess && a.sessionId === localSess.sessionId ? 1 : 0;
      const bCur = localSess && b.sessionId === localSess.sessionId ? 1 : 0;
      if (aCur !== bCur) return bCur - aCur;
      if (a.status === 'active' && b.status !== 'active') return -1;
      if (b.status === 'active' && a.status !== 'active') return 1;
      return Number(b.lastActiveAt || b.lastLoginAt || 0) - Number(a.lastActiveAt || a.lastLoginAt || 0);
    });

  const activeCount = sessions.filter(s => s.status === 'active').length;

  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
      <div class="text-[11px] text-emerald-300/80">
        Активных сессий: <b class="text-bank-gold">${activeCount}</b>
      </div>
      <div class="flex flex-wrap gap-1.5">
        ${activeCount > 1 ? `
          <button type="button" onclick="revokeAllOtherSessions()" class="tap-btn px-2.5 py-1 rounded-xl bg-amber-950/70 border border-amber-500/50 text-amber-200 hover:bg-amber-900/60 text-[10px] font-bold">
            Завершить остальные
          </button>
        ` : ''}
        <button type="button" onclick="logoutAllDevices()" class="tap-btn px-2.5 py-1 rounded-xl bg-rose-950/70 border border-rose-500/60 text-rose-200 hover:bg-rose-900/70 text-[10px] font-bold">
          <i class="fa-solid fa-power-off mr-1"></i> Выйти на всех устройствах
        </button>
      </div>
    </div>

    ${sessions.length === 0 ? `
      <div class="p-3.5 rounded-2xl bg-bank-darkest/80 border border-bank-border text-xs text-emerald-300/75 text-center">
        Загрузка списка устройств...
      </div>
    ` : `
      <div class="space-y-2">
        ${sessions.slice(0, 12).map(s => {
          const isCurr = localSess && s.sessionId === localSess.sessionId;
          const isActive = s.status === 'active';
          const icon = s.deviceType === 'mobile' ? 'fa-mobile-screen' : (s.deviceType === 'tablet' ? 'fa-tablet-screen-button' : 'fa-desktop');
          return `
            <div class="p-3 rounded-2xl bg-bank-darkest border ${isCurr ? 'border-emerald-400/70' : (isActive ? 'border-bank-border' : 'border-bank-border/40 opacity-65')} flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-start gap-2.5 min-w-0">
                <div class="w-9 h-9 rounded-xl bg-bank-surface border border-bank-gold/40 text-bank-gold flex items-center justify-center flex-shrink-0 mt-0.5">
                  <i class="fa-solid ${icon}"></i>
                </div>
                <div class="text-xs min-w-0 space-y-0.5">
                  <div class="font-bold text-white flex flex-wrap items-center gap-1.5">
                    <span>${escapeHtml(s.deviceName || 'Устройство')}</span>
                    ${isCurr
                      ? '<span class="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold">Текущее устройство</span>'
                      : (isActive
                        ? '<span class="px-1.5 py-0.5 rounded-full bg-bank-gold/15 text-bank-gold text-[9px] font-bold">Активная сессия</span>'
                        : '<span class="px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[9px] font-bold">Завершена</span>'
                      )
                    }
                  </div>
                  <div class="text-[10px] text-emerald-300/80">
                    Браузер: <b class="text-emerald-100">${escapeHtml(s.browser || 'Неизвестно')}</b> • ОС: <b class="text-emerald-100">${escapeHtml(s.os || 'Неизвестно')}</b>
                  </div>
                  <div class="text-[10px] text-emerald-400/70">
                    Последний вход: ${escapeHtml(formatSessionDateTime(s.lastLoginAt))} • Активность: ${escapeHtml(formatSessionDateTime(s.lastActiveAt))}
                  </div>
                </div>
              </div>
              ${isActive ? `
                <button type="button" onclick="revokeDeviceSession('${escapeHtml(s.sessionId)}')" class="tap-btn px-2.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/40 text-rose-200 text-[10px] font-bold flex-shrink-0">
                  Завершить
                </button>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `}
  `;
}

export function renderPushNotificationsSection() {
  const box = document.getElementById('settingsPushNotificationsBox');
  if (!box) return;

  const prefs = getUserNotificationPrefs();
  const perm = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
  const fcmReady = isFcmConfigured();

  const permBadge = perm === 'granted'
    ? '<span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold">Разрешено</span>'
    : (perm === 'denied'
      ? '<span class="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[9px] font-bold">Заблокировано в браузере</span>'
      : (perm === 'unsupported'
        ? '<span class="px-2 py-0.5 rounded-full bg-slate-500/20 text-slate-300 text-[9px] font-bold">Не поддерживается</span>'
        : '<span class="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[9px] font-bold">Не запрошено</span>'));

  const categories = [
    ['messages', 'Новые сообщения (Телеграф)'],
    ['transfers', 'Переводы Байтов (฿)'],
    ['gameEvents', 'Важные игровые события и аукционы'],
    ['security', 'Уведомления безопасности'],
    ['newDevice', 'Вход с нового устройства'],
    ['system', 'Прочие значимые события сайта']
  ];

  box.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-bank-border/60">
      <div>
        <div class="flex items-center gap-2">
          <span class="text-xs font-bold text-white">Статус Push (FCM):</span>
          ${permBadge}
        </div>
        <div class="text-[10px] text-emerald-400/75 mt-0.5">
          ${fcmReady ? 'Firebase Cloud Messaging подключён.' : 'Для фоновых push укажите ключи FCM в js/security-config.js (внутренние уведомления уже активны).'}
        </div>
      </div>
      <div class="flex gap-1.5">
        ${!(prefs.enabled && perm === 'granted') ? `
          <button type="button" onclick="enablePushNotifications()" class="tap-btn px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-emerald-950 font-royal font-black text-[10px] uppercase">
            <i class="fa-solid fa-bell mr-1"></i> Включить Push
          </button>
        ` : `
          <button type="button" onclick="disablePushNotifications()" class="tap-btn px-3 py-1.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 font-bold text-[10px] uppercase">
            Отключить на этом устройстве
          </button>
        `}
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2">
      ${categories.map(([key, label]) => `
        <label class="flex items-center justify-between p-2 rounded-xl bg-bank-surface/60 border border-bank-border/60 text-xs text-emerald-100 cursor-pointer">
          <span>${escapeHtml(label)}</span>
          <input type="checkbox" ${prefs[key] ? 'checked' : ''} onchange="saveNotificationCategoryPref('${key}', this.checked)" class="rounded">
        </label>
      `).join('')}
    </div>

    <p class="text-[10px] text-emerald-400/70 pt-2">
      <i class="fa-solid fa-ban text-rose-400 mr-1"></i>
      Push-уведомления используются исключительно для системных и пользовательских событий. Рекламные рассылки запрещены.
    </p>
  `;
}

function renderProtectionStatusSection() {
  const box = document.getElementById('settingsProtectionStatusBox');
  if (!box) return;
  const fbReady = typeof firebase !== 'undefined' && Array.isArray(firebase.apps) && firebase.apps.length > 0;
  const apiReady = isBackendApiConfigured();
  let jwtActive = false;
  try {
    jwtActive = apiReady && (Boolean(getActiveLocalSession()?.sessionToken) || (typeof firebase !== 'undefined' && typeof firebase.auth === 'function' && !!firebase.auth().currentUser));
  } catch (e) { jwtActive = false; }
  const turnstileReady = isTurnstileConfigured();
  const appCheckReady = isAppCheckConfigured();

  const items = [
    { label: 'Firebase Realtime Database', ok: fbReady, text: fbReady ? 'Подключена' : 'Нет соединения' },
    { label: 'Серверный API (Cloud Functions)', ok: apiReady, text: apiReady ? 'Подключён' : 'Не подключён (RTDB-режим)' },
    { label: 'JWT / Firebase Auth', ok: jwtActive, text: jwtActive ? 'Активен (JWT)' : (apiReady ? 'Ожидает входа' : 'Не подключён (требует Cloud Functions)') },
    { label: 'Хеширование паролей', ok: true, text: 'PBKDF2-SHA256 (120 000 итераций)' },
    { label: 'Cloudflare Turnstile (CAPTCHA)', ok: turnstileReady, text: turnstileReady ? 'Подключён' : 'Не подключён (нет turnstileSiteKey)' },
    { label: 'Firebase App Check', ok: appCheckReady, text: appCheckReady ? 'Подключён (reCAPTCHA v3)' : 'Не подключён (нет appCheckSiteKey)' }
  ];
  box.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
      ${items.map(it => `
        <div class="p-2.5 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between gap-2 text-[11px]">
          <span class="text-emerald-200 font-semibold">${escapeHtml(it.label)}</span>
          <span class="px-2 py-0.5 rounded-full text-[9px] font-bold ${it.ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}">${escapeHtml(it.text)}</span>
        </div>
      `).join('')}
    </div>
  `;
}
