/* =========================================================================
 * BANK OF MIROBYTE v5.2 — MIROBYTE NOTIFICATIONS (Центр уведомлений)
 * =========================================================================
 * Работает независимо от разрешения Push-уведомлений в браузере.
 * Поддерживает категории, фильтр непрочитанных, точечное и массовое
 * прочтение, человекочитаемое время, deep-link переходы и dedupeKey.
 * ========================================================================= */

import { escapeHtml, escapeJsAttr, normalizeLogin } from './math.js';
import { evaluateUserHonors } from './honors.js';

let Core = null;
let activeNotifCategory = 'all';
let onlyUnreadFilter = false;
let swMessageBound = false;

const DEDUPE_STORAGE_PREFIX = 'mb_notif_dedupe_v2_';
const LOCAL_READ_STORAGE_PREFIX = 'mb_notif_local_read_v2_';
const HONOR_NOTIF_STORAGE_PREFIX = 'mb_notif_honors_items_v2_';

export function bindCoreToNotifications(coreRef) {
  Core = coreRef;
  bindServiceWorkerDeepLinkListener();
}

export const NOTIFICATION_CATEGORIES = Object.freeze([
  { key: 'all',    label: 'Все',                icon: 'fa-bell' },
  { key: 'trade',  label: 'Торговля и покупки', icon: 'fa-bag-shopping' },
  { key: 'assets', label: 'Бизнесы и активы',   icon: 'fa-industry' },
  { key: 'system', label: 'Системные',          icon: 'fa-shield-halved' },
  { key: 'honors', label: 'Достижения',         icon: 'fa-award' },
  { key: 'admin',  label: 'Административные',   icon: 'fa-crown', adminOnly: true }
]);

function readJsonMap(storageKey, fallback) {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeJsonMap(storageKey, value) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch (e) {}
}

/**
 * Классификация серверного уведомления из bankData/messages по категориям и deep-link.
 */
export function classifyNotificationMessage(m) {
  const title = String(m?.title || '');
  const text = String(m?.text || '');
  const hay = `${title} ${text}`.toLowerCase();

  let category = m?.category || '';
  if (!['trade', 'assets', 'system', 'honors', 'admin'].includes(category)) {
    if (hay.includes('админ') || hay.includes('казначей') || hay.includes('суд') || hay.includes('блок') || hay.includes('начислен')) {
      category = 'admin';
    } else if (hay.includes('достижен') || hay.includes('honors') || hay.includes('наград')) {
      category = 'honors';
    } else if (hay.includes('аукцион') || hay.includes('перевод') || hay.includes('покупк') || hay.includes('бирж') || hay.includes('сделк') || hay.includes('p2p') || hay.includes('продан') || hay.includes('куплен')) {
      category = 'trade';
    } else if (hay.includes('бизнес') || hay.includes('предприят') || hay.includes('промысл') || hay.includes('налог') || hay.includes('декларац') || hay.includes('недвижим') || hay.includes('космос') || hay.includes('автопарк') || hay.includes('аренд')) {
      category = 'assets';
    } else {
      category = 'system';
    }
  }

  let deepLink = m?.deepLink && typeof m.deepLink === 'object' ? { ...m.deepLink } : null;
  if (!deepLink) {
    if (hay.includes('аукцион')) deepLink = { route: '/market', subTab: 'p2pauction' };
    else if (hay.includes('бирж') || hay.includes('акци')) deepLink = { route: '/market', subTab: 'exchange' };
    else if (hay.includes('покупк') || hay.includes('украшен')) deepLink = { route: '/market', subTab: 'purchases' };
    else if (hay.includes('космос')) deepLink = { route: '/earn', subTab: 'cosmos' };
    else if (hay.includes('недвижим')) deepLink = { route: '/earn', subTab: 'realestate' };
    else if (hay.includes('бизнес') || hay.includes('предприят') || hay.includes('налог') || hay.includes('декларац')) deepLink = { route: '/earn', subTab: 'overview' };
    else if (hay.includes('телеграф') || hay.includes('сообщен')) deepLink = { route: '/', tab: 'mail' };
    else if (hay.includes('безопасн') || hay.includes('устройств') || hay.includes('парол')) deepLink = { route: '/settings', subTab: 'security' };
    else if (category === 'honors') deepLink = { route: '/honors' };
    else if (category === 'admin') deepLink = { route: '/admin' };
    else deepLink = { route: '/', tab: 'dashboard' };
  }

  const dedupeKey = String(m?.dedupeKey || m?._dbKey || `msg:${title.slice(0, 48)}:${String(m?.timestampMs || m?.timestamp || '')}`);
  return { category, deepLink, dedupeKey };
}

export function formatRelativeNotifTime(tsMs, fallbackStr = '') {
  const n = Number(tsMs || 0);
  if (!Number.isFinite(n) || n <= 0) return fallbackStr || 'недавно';
  const diffSec = Math.max(0, Math.floor((Date.now() - n) / 1000));
  if (diffSec < 45) return 'только что';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} мин назад`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} ч назад`;
  const dt = new Date(n);
  const now = new Date();
  const isYesterday = (now.getDate() - dt.getDate() === 1) && now.getMonth() === dt.getMonth() && now.getFullYear() === dt.getFullYear();
  const hhmm = dt.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  if (isYesterday) return `вчера в ${hhmm}`;
  return `${dt.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })} ${hhmm}`;
}

/**
 * Синхронизация новых открытых достижений MIROBYTE HONORS во внутренний центр уведомлений
 * с жёсткой дедупликацией по dedupeKey (перезагрузка страницы никогда не создаёт дублей).
 */
export function syncHonorsUnlockNotifications(userObj, appData = null) {
  if (!userObj || !userObj.username) return;
  const uKey = normalizeLogin(userObj.username);
  if (!uKey) return;

  const dedupeKeyName = DEDUPE_STORAGE_PREFIX + uKey;
  const itemsKeyName = HONOR_NOTIF_STORAGE_PREFIX + uKey;
  const seenMap = readJsonMap(dedupeKeyName, {});
  const storedItems = readJsonMap(itemsKeyName, []);
  const isFirstInit = !seenMap.__honorsInitialized;

  const evalRes = evaluateUserHonors(userObj, appData || Core?.appData);
  let changed = false;

  evalRes.list.forEach(h => {
    if (!h.unlocked) return;
    const dKey = `honor:${uKey}:${h.id}`;
    if (seenMap[dKey]) return;
    seenMap[dKey] = Date.now();
    changed = true;
    // При самом первом запуске помечаем уже имеющиеся достижения как известные, чтобы не заваливать пользователя
    if (!isFirstInit) {
      storedItems.unshift({
        id: dKey,
        dedupeKey: dKey,
        category: 'honors',
        title: `🏆 Новое достижение: ${h.title}`,
        text: `Открыт значок уровня «${h.rarityMeta.label}» — ${h.description}`,
        timestampMs: Date.now(),
        read: false,
        localOnly: true,
        deepLink: { route: '/honors' }
      });
    }
  });

  if (isFirstInit) {
    seenMap.__honorsInitialized = Date.now();
    changed = true;
  }

  if (changed) {
    writeJsonMap(dedupeKeyName, seenMap);
    writeJsonMap(itemsKeyName, storedItems.slice(0, 40));
  }
}

/**
 * Единый список дедуплицированных уведомлений для текущего пользователя.
 */
export function collectUserNotifications(username, appData = null) {
  const low = normalizeLogin(username || '');
  if (!low) return [];
  const data = appData || Core?.appData || {};
  const localReadMap = readJsonMap(LOCAL_READ_STORAGE_PREFIX + low, {});

  const combined = [];
  const seenKeys = new Set();

  // 1. Сообщения из Firebase RTDB bankData/messages
  const rawMsgs = Array.isArray(data.messages) ? data.messages : Object.values(data.messages || {});
  rawMsgs.forEach(m => {
    if (!m || normalizeLogin(m.to || '') !== low) return;
    const meta = classifyNotificationMessage(m);
    if (seenKeys.has(meta.dedupeKey)) return;
    seenKeys.add(meta.dedupeKey);
    combined.push({
      id: m._dbKey || meta.dedupeKey,
      _dbKey: m._dbKey || null,
      dedupeKey: meta.dedupeKey,
      category: meta.category,
      title: String(m.title || 'Уведомление BANK OF MIROBYTE'),
      text: String(m.text || ''),
      timestampMs: Number(m.timestampMs || 0),
      timestamp: String(m.timestamp || ''),
      read: Boolean(m.read || localReadMap[meta.dedupeKey]),
      localOnly: false,
      deepLink: meta.deepLink
    });
  });

  // 1.5. Уведомление об обновлении версии (ТОЛЬКО в Центре уведомлений; исчезает навсегда после прочтения)
  const pendingUpd = typeof window !== 'undefined' ? window.__mbPendingAppUpdate : null;
  if (pendingUpd && pendingUpd.version) {
    const updKey = `app_update_avail_${pendingUpd.version}`;
    if (!localReadMap[updKey] && !seenKeys.has(updKey)) {
      seenKeys.add(updKey);
      combined.push({
        id: updKey,
        _dbKey: null,
        dedupeKey: updKey,
        category: 'system',
        title: `🚀 Доступна версия BANK OF MIROBYTE v${pendingUpd.version}`,
        text: pendingUpd.notes || 'Обновите страницу, чтобы применить свежую версию приложения.',
        timestampMs: Date.now(),
        timestamp: pendingUpd.releaseDate || 'Сейчас',
        read: false,
        localOnly: true,
        deepLink: null
      });
    }
  }
  const curVer = Core?.APP_VERSION || '11.2.0';
  const relKey = `app_release_${curVer}`;
  if (!localReadMap[relKey] && !seenKeys.has(relKey)) {
    seenKeys.add(relKey);
    combined.push({
      id: relKey,
      _dbKey: null,
      dedupeKey: relKey,
      category: 'system',
      title: `✨ Обновление BANK OF MIROBYTE v${curVer}`,
      text: 'Добавлены деревья развития промыслов (Ур. 5/10/15/20), фатальные связки сгорания, новый баланс Космоса и экономики, а также компактные карточки с отраслевыми цветами.',
      timestampMs: Date.now() - 1000,
      timestamp: 'v' + curVer,
      read: false,
      localOnly: true,
      deepLink: { route: '/earn' }
    });
  }

  // 2. Локальные уведомления о новых достижениях MIROBYTE HONORS
  const honorItems = readJsonMap(HONOR_NOTIF_STORAGE_PREFIX + low, []);
  if (Array.isArray(honorItems)) {
    honorItems.forEach(item => {
      if (!item || !item.dedupeKey || seenKeys.has(item.dedupeKey)) return;
      seenKeys.add(item.dedupeKey);
      combined.push({
        ...item,
        read: Boolean(item.read || localReadMap[item.dedupeKey])
      });
    });
  }

  combined.sort((a, b) => Number(b.timestampMs || 0) - Number(a.timestampMs || 0));
  return combined;
}

export function getNotificationsUnreadCount(username) {
  return collectUserNotifications(username).filter(n => !n.read).length;
}

export function setNotificationCenterCategory(catKey) {
  activeNotifCategory = catKey || 'all';
  renderNotificationCenter();
}

export function toggleNotificationUnreadFilter() {
  onlyUnreadFilter = !onlyUnreadFilter;
  renderNotificationCenter();
}

export async function markSingleNotificationRead(dedupeKey, dbKey = '') {
  if (!Core || !Core.state.currentUser) return;
  const low = normalizeLogin(Core.state.currentUser);
  const localRead = readJsonMap(LOCAL_READ_STORAGE_PREFIX + low, {});
  localRead[dedupeKey] = Date.now();
  writeJsonMap(LOCAL_READ_STORAGE_PREFIX + low, localRead);

  if (dbKey && !Core.state.isDemoMode) {
    try {
      await Core.db.ref(`bankData/messages/${dbKey}/read`).set(true);
    } catch (e) {}
  }
  renderNotificationCenter();
  Core.requestRender?.();
}

export async function markAllNotificationsRead() {
  if (!Core || !Core.state.currentUser) return;
  const low = normalizeLogin(Core.state.currentUser);
  const items = collectUserNotifications(Core.state.currentUser);
  const localRead = readJsonMap(LOCAL_READ_STORAGE_PREFIX + low, {});
  const updates = {};

  items.forEach(n => {
    if (!n.read) {
      localRead[n.dedupeKey] = Date.now();
      if (n._dbKey && !Core.state.isDemoMode) {
        updates[`bankData/messages/${n._dbKey}/read`] = true;
      }
    }
  });
  writeJsonMap(LOCAL_READ_STORAGE_PREFIX + low, localRead);

  if (Object.keys(updates).length > 0) {
    try { await Core.db.ref().update(updates); } catch (e) {}
  }
  Core.showToast('Все уведомления отмечены прочитанными.', 'info');
  renderNotificationCenter();
  Core.requestRender?.();
}

/**
 * Единый deep-link маршрутизатор (используется из Центра уведомлений и из Service Worker).
 */
export function navigateNotificationDeepLink(link) {
  if (!Core || !link || typeof link !== 'object') return;
  const route = String(link.route || '/');
  const tab = link.tab ? String(link.tab) : '';
  const subTab = link.subTab ? String(link.subTab) : '';
  const profileUser = link.profileUser ? String(link.profileUser) : '';

  closeNotificationCenterModal();

  if (route === '/honors') {
    if (typeof window.openHonorsCatalogModal === 'function') window.openHonorsCatalogModal();
    return;
  }
  if (route === '/profile' || route.startsWith('/profile/')) {
    const target = profileUser || route.replace(/^\/profile\/?/, '') || Core.state.currentUser;
    if (target && typeof Core.openPlayerPublicProfileModal === 'function') {
      Core.openPlayerPublicProfileModal(target);
      return;
    }
  }
  if (route === '/market') {
    Core.openMarketDirect(subTab || 'jewelry');
    return;
  }
  if (route === '/earn') {
    Core.navigateRoute('/earn');
    if (subTab && typeof Core.switchEarnSubTab === 'function') Core.switchEarnSubTab(subTab);
    return;
  }
  if (route === '/settings' || route === '/seting') {
    Core.navigateRoute('/settings');
    if (subTab && typeof window.switchSettingsCategory === 'function') window.switchSettingsCategory(subTab);
    return;
  }
  if (route === '/admin') {
    if (Core.isCurrentUserAdmin() || Core.isCurrentUserSuperAdmin() || Core.isCurrentUserOwner()) {
      Core.navigateRoute('/admin');
      if (subTab && typeof window.switchAdminCategory === 'function') window.switchAdminCategory(subTab);
    } else {
      Core.navigateRoute('/');
    }
    return;
  }
  if (route === '/club') {
    Core.navigateRoute('/club');
    if (subTab && typeof Core.switchCasinoGame === 'function') Core.switchCasinoGame(subTab);
    return;
  }

  Core.navigateRoute('/');
  if (tab && typeof Core.navigateTab === 'function') Core.navigateTab(tab);
}

export function openNotificationCenterModal() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.state.isDemoMode ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
  if (u) syncHonorsUnlockNotifications(u, Core.appData);
  renderNotificationCenter();
  const modal = document.getElementById('messagesModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

export function closeNotificationCenterModal() {
  const modal = document.getElementById('messagesModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

export function renderNotificationCenter() {
  if (!Core || !Core.state.currentUser) return;
  const allItems = collectUserNotifications(Core.state.currentUser);
  const canSeeAdmin = Core.isCurrentUserAdmin() || Core.isCurrentUserSuperAdmin() || Core.isCurrentUserOwner()
    || allItems.some(x => x.category === 'admin');

  const tabsEl = document.getElementById('notifCategoryTabsBar');
  if (tabsEl) {
    tabsEl.innerHTML = NOTIFICATION_CATEGORIES
      .filter(c => !c.adminOnly || canSeeAdmin)
      .map(c => {
        const count = c.key === 'all'
          ? allItems.filter(x => !x.read).length
          : allItems.filter(x => x.category === c.key && !x.read).length;
        return `
          <button type="button" onclick="setNotificationCenterCategory('${c.key}')" class="tap-btn px-2.5 py-1.5 rounded-xl text-[10px] font-royal font-bold whitespace-nowrap flex items-center gap-1.5 transition-all ${activeNotifCategory === c.key ? 'bg-bank-gold text-black shadow-md' : 'bg-bank-darkest text-emerald-200 border border-bank-border hover:border-bank-gold/50'}">
            <i class="fa-solid ${c.icon} text-[10px]"></i>
            <span>${escapeHtml(c.label)}</span>
            ${count > 0 ? `<span class="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-black ${activeNotifCategory === c.key ? 'bg-black/20 text-black' : 'bg-rose-600 text-white'}">${count}</span>` : ''}
          </button>
        `;
      }).join('');
  }

  const unreadBtn = document.getElementById('notifUnreadFilterBtn');
  if (unreadBtn) {
    unreadBtn.className = onlyUnreadFilter
      ? 'tap-btn px-2.5 py-1 rounded-xl text-[10px] font-bold bg-emerald-600 text-emerald-950 transition-all'
      : 'tap-btn px-2.5 py-1 rounded-xl text-[10px] font-bold bg-bank-darkest text-emerald-300 border border-bank-border hover:border-bank-gold/50 transition-all';
  }

  const badgeCount = allItems.filter(x => !x.read).length;
  const counterEl = document.getElementById('notifCenterUnreadLabel');
  if (counterEl) {
    counterEl.textContent = badgeCount > 0 ? `Непрочитанных: ${badgeCount}` : 'Все уведомления прочитаны';
  }

  const filtered = allItems.filter(item => {
    if (activeNotifCategory !== 'all' && item.category !== activeNotifCategory) return false;
    if (onlyUnreadFilter && item.read) return false;
    return true;
  });

  const box = document.getElementById('messagesListContainer');
  if (!box) return;

  if (filtered.length === 0) {
    box.innerHTML = `<div class="text-center py-8 text-emerald-400/60 text-xs">В выбранной категории уведомлений нет.</div>`;
    return;
  }

  const catLabels = {
    trade: 'Торговля',
    assets: 'Активы',
    system: 'Система',
    honors: 'Honors',
    admin: 'Админ'
  };

  box.innerHTML = filtered.map(m => {
    const timeText = formatRelativeNotifTime(m.timestampMs, m.timestamp);
    const linkJson = escapeJsAttr(JSON.stringify(m.deepLink || { route: '/' }));
    return `
      <div class="p-3 rounded-2xl bg-bank-darkest/95 border ${m.read ? 'border-bank-border/60 opacity-85' : 'border-bank-gold/80 shadow-[0_0_18px_rgba(230,200,117,0.12)]'} space-y-2 transition-all">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              ${!m.read ? '<span class="w-2 h-2 rounded-full bg-bank-gold flex-shrink-0" title="Непрочитано"></span>' : ''}
              <span class="px-1.5 py-0.5 rounded bg-bank-surface border border-bank-border text-[8px] font-mono uppercase text-emerald-300">${escapeHtml(catLabels[m.category] || 'Система')}</span>
              <span class="font-royal font-bold text-xs text-bank-gold">${escapeHtml(m.title)}</span>
            </div>
          </div>
          <span class="text-[9px] font-mono text-emerald-400/75 whitespace-nowrap flex-shrink-0">${escapeHtml(timeText)}</span>
        </div>
        <p class="text-xs text-emerald-100/90 leading-relaxed">${escapeHtml(m.text)}</p>
        <div class="flex items-center justify-between gap-2 pt-1 border-t border-bank-border/50">
          <button type="button" onclick="handleNotificationGoClick('${escapeJsAttr(m.dedupeKey)}', '${escapeJsAttr(m._dbKey || '')}', '${linkJson}')" class="tap-btn px-2.5 py-1 rounded-xl bg-bank-surface hover:bg-bank-card border border-bank-gold/40 text-bank-gold text-[10px] font-royal font-bold uppercase flex items-center gap-1">
            <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i> Перейти
          </button>
          ${!m.read ? `
            <button type="button" onclick="markSingleNotificationRead('${escapeJsAttr(m.dedupeKey)}', '${escapeJsAttr(m._dbKey || '')}')" class="tap-btn px-2.5 py-1 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">
              ✓ Прочитано
            </button>
          ` : `<span class="text-[9px] font-mono text-emerald-500/70">Прочитано</span>`}
        </div>
      </div>
    `;
  }).join('');
}

export function handleNotificationGoClick(dedupeKey, dbKey, linkJson) {
  markSingleNotificationRead(dedupeKey, dbKey);
  try {
    const parsed = JSON.parse(linkJson);
    navigateNotificationDeepLink(parsed);
  } catch (e) {
    navigateNotificationDeepLink({ route: '/' });
  }
}

function bindServiceWorkerDeepLinkListener() {
  if (swMessageBound || typeof navigator === 'undefined' || !navigator.serviceWorker || typeof navigator.serviceWorker.addEventListener !== 'function') return;
  swMessageBound = true;
  navigator.serviceWorker.addEventListener('message', (event) => {
    const msg = event?.data;
    if (!msg || !Core) return;
    if (msg.type === 'MIROBYTE_NAVIGATE_DEEP') {
      navigateNotificationDeepLink(msg);
    } else if (msg.type === 'MIROBYTE_NAVIGATE_ROUTE' && msg.route) {
      navigateNotificationDeepLink({ route: msg.route, tab: msg.tab, subTab: msg.subTab, profileUser: msg.profileUser });
    }
  });
}
