// =========================================================================
// BANK OF MIROBYTE — Мобильная навигация v3:
// 1. Плавающая панель (Floating Navigation Dock) без скачков индикатора
// 2. Контекстная навигация подразделов (/market, /club, /, /settings)
// 3. Раскрывающееся меню «Ещё» над плавающей панелью
// 4. Иерархическая выдвижная боковая панель (Side Drawer) с раскрытием групп
// 5. Полная поддержка всех 4 тем через CSS-переменные + 3 режима навигации
// =========================================================================

import {
  escapeHtml,
  escapeJsAttr,
  formatBaity,
  normalizeLogin,
  sanitizeImageUrl
} from './math.js';

let Core = null;
let drawerOpen = false;
let drawerAccountsExpanded = false;
let moreSheetOpen = false;
let dockSwipeBound = false;
let dockMounted = false;
let dockDragPosition = null; // { x, y } в px относительно viewport
let suppressNextDockClickUntil = 0;

// Состояние раскрытых групп в боковом меню
const expandedDrawerGroups = new Set(['home']);

const MOBILE_NAV_LAYOUT_STORAGE_KEY = 'mb_mobile_nav_layout_v1';
const MOBILE_SIDEBAR_KEEP_DOCK_KEY = 'mb_mobile_sidebar_keep_dock_v1';
const MOBILE_DOCK_DRAGGABLE_KEY = 'mb_mobile_dock_draggable_v1';
const MOBILE_DOCK_POS_KEY = 'mb_mobile_dock_pos_v1';

const PRIMARY_DOCK_ITEMS = [
  { key: 'home',     label: 'Главная',  icon: 'fa-wallet' },
  { key: 'earn',     label: 'Доход',    icon: 'fa-industry' },
  { key: 'torg',     label: 'Рынок',    icon: 'fa-bag-shopping' },
  { key: 'exchange', label: 'Биржа',    icon: 'fa-chart-line' },
  { key: 'mail',     label: 'Телеграф', icon: 'fa-paper-plane' }
];

export function bindCoreToMobileDrawer(coreApi) {
  Core = coreApi;
  loadSavedDockPosition();
  initDrawerAndDockListeners();
  applyMobileNavLayoutToDOM();
}

// -------------------------------------------------------------------------
// 1. НАСТРОЙКИ РЕЖИМА МОБИЛЬНОЙ НАВИГАЦИИ (3 РЕЖИМА + ОПЦИИ)
// -------------------------------------------------------------------------
const VALID_MOBILE_NAV_LAYOUTS = ['pill', 'fab', 'circle', 'indicator', 'rail', 'sidebar'];

export function getMobileNavLayout() {
  try {
    const saved = localStorage.getItem(MOBILE_NAV_LAYOUT_STORAGE_KEY);
    if (VALID_MOBILE_NAV_LAYOUTS.includes(saved)) return saved;
    if (saved === 'bottom') {
      localStorage.setItem(MOBILE_NAV_LAYOUT_STORAGE_KEY, 'pill');
      return 'pill';
    }
  } catch (e) {}
  const u = Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const fromUser = u?.devicePrefs?.mobile?.navLayout;
  if (VALID_MOBILE_NAV_LAYOUTS.includes(fromUser)) return fromUser;
  return 'pill';
}

export function getSidebarKeepFloatingDock() {
  try {
    const saved = localStorage.getItem(MOBILE_SIDEBAR_KEEP_DOCK_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch (e) {}
  const u = Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null;
  return Boolean(u?.devicePrefs?.mobile?.sidebarKeepDock);
}

export function setSidebarKeepFloatingDock(enabled) {
  const val = Boolean(enabled);
  try { localStorage.setItem(MOBILE_SIDEBAR_KEEP_DOCK_KEY, val ? '1' : '0'); } catch (e) {}
  applyMobileNavLayoutToDOM();
  if (Core && typeof Core.saveDevicePrefSetting === 'function' && !Core.state.isDemoMode && Core.state.currentUser) {
    Core.saveDevicePrefSetting('mobile', 'sidebarKeepDock', val);
  }
}

export function getMobileDockDraggable() {
  try {
    const saved = localStorage.getItem(MOBILE_DOCK_DRAGGABLE_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
  } catch (e) {}
  const u = Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null;
  return Boolean(u?.devicePrefs?.mobile?.floatingDraggable);
}

export function setMobileDockDraggable(enabled) {
  const val = Boolean(enabled);
  try { localStorage.setItem(MOBILE_DOCK_DRAGGABLE_KEY, val ? '1' : '0'); } catch (e) {}
  if (!val) {
    resetMobileDockPosition(true);
  }
  applyMobileNavLayoutToDOM();
  if (Core && typeof Core.saveDevicePrefSetting === 'function' && !Core.state.isDemoMode && Core.state.currentUser) {
    Core.saveDevicePrefSetting('mobile', 'floatingDraggable', val);
  }
}

function getDockViewportBounds(dockW, dockH) {
  const vv = typeof window !== 'undefined' ? window.visualViewport : null;
  const vpW = Math.round(vv?.width || document.documentElement.clientWidth || window.innerWidth || 390);
  const vpH = Math.round(vv?.height || document.documentElement.clientHeight || window.innerHeight || 844);
  const padX = 8;
  const minY = 60;
  const padBottom = 10;

  let minX = padX;
  let maxX = Math.max(padX, vpW - dockW - padX);

  // В режиме Phone Shell ограничиваем координаты пределами контейнера #phoneShellWrapper
  if (document.body.classList.contains('phone-shell-mode')) {
    const shell = document.getElementById('phoneShellWrapper');
    if (shell) {
      const sRect = shell.getBoundingClientRect();
      if (sRect.width > 120) {
        minX = Math.max(padX, Math.round(sRect.left) + padX);
        maxX = Math.max(minX, Math.min(vpW - dockW - padX, Math.round(sRect.right) - dockW - padX));
      }
    }
  }

  const maxY = Math.max(minY, vpH - dockH - padBottom);
  return { minX, maxX, minY, maxY, vpW, vpH };
}

function loadSavedDockPosition() {
  try {
    const raw = localStorage.getItem(MOBILE_DOCK_POS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
        dockDragPosition = { x: parsed.x, y: parsed.y };
        return;
      }
    }
  } catch (e) {}
  const u = Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const fromPrefs = u?.devicePrefs?.mobile?.floatingDockPos;
  if (fromPrefs && Number.isFinite(fromPrefs.x) && Number.isFinite(fromPrefs.y)) {
    dockDragPosition = { x: fromPrefs.x, y: fromPrefs.y };
    return;
  }
  dockDragPosition = null;
}

function saveDockPosition(pos) {
  dockDragPosition = pos;
  try {
    if (pos) localStorage.setItem(MOBILE_DOCK_POS_KEY, JSON.stringify(pos));
    else localStorage.removeItem(MOBILE_DOCK_POS_KEY);
  } catch (e) {}
}

function clearDockInlinePosition(wrap) {
  if (!wrap) return;
  wrap.classList.remove('mb-dock-custom-pos', 'mb-dock-dragging');
  wrap.style.left = '';
  wrap.style.right = '';
  wrap.style.top = '';
  wrap.style.bottom = '';
  wrap.style.transform = '';
  wrap.style.margin = '';
}

function applySavedDockPosition() {
  const wrap = document.getElementById('mobileFloatingDockWrap');
  if (!wrap) return;
  if (!getMobileDockDraggable() || !dockDragPosition) {
    clearDockInlinePosition(wrap);
    return;
  }
  if (wrap.classList.contains('hidden')) return;

  const rect = wrap.getBoundingClientRect();
  const vpW = document.documentElement.clientWidth || window.innerWidth || 390;
  const fallbackW = document.body.classList.contains('phone-shell-mode')
    ? Math.min(vpW - 24, 448)
    : Math.min(vpW - 16, 430);
  const w = (rect.width && rect.width > 40) ? rect.width : fallbackW;
  const h = (rect.height && rect.height > 20) ? rect.height : 68;

  const { minX, maxX, minY, maxY } = getDockViewportBounds(w, h);
  const clampedX = Math.round(Math.min(maxX, Math.max(minX, dockDragPosition.x)));
  const clampedY = Math.round(Math.min(maxY, Math.max(minY, dockDragPosition.y)));

  dockDragPosition = { x: clampedX, y: clampedY };
  wrap.classList.add('mb-dock-custom-pos');
  wrap.style.left = `${clampedX}px`;
  wrap.style.top = `${clampedY}px`;
  wrap.style.right = 'auto';
  wrap.style.bottom = 'auto';
  wrap.style.transform = 'none';
  wrap.style.margin = '0';
}

export function resetMobileDockPosition(silent = false) {
  saveDockPosition(null);
  applySavedDockPosition();
  requestAnimationFrame(() => updateDockActiveIndicatorPosition(true));
  if (!silent && Core?.showToast) Core.showToast('Позиция плавающей панели сброшена по центру', 'info');
}

export function setMobileNavLayout(layout) {
  const normalized = VALID_MOBILE_NAV_LAYOUTS.includes(layout) ? layout : 'pill';
  try { localStorage.setItem(MOBILE_NAV_LAYOUT_STORAGE_KEY, normalized); } catch (e) {}
  dockMounted = false;
  applyMobileNavLayoutToDOM();
  if (Core && typeof Core.saveDevicePrefSetting === 'function' && !Core.state.isDemoMode && Core.state.currentUser) {
    Core.saveDevicePrefSetting('mobile', 'navLayout', normalized);
  }
  if (Core && typeof Core.renderSettingsPage === 'function') {
    Core.renderSettingsPage();
  }
}

export function applyMobileNavLayoutToDOM() {
  const layout = getMobileNavLayout();
  const keepDockWithSidebar = getSidebarKeepFloatingDock();
  const hasSession = !!(Core && (Core.state.currentUser || Core.state.isDemoMode));

  const isDockStyle = ['pill', 'fab', 'circle', 'indicator'].includes(layout);
  const isRailStyle = layout === 'rail';
  const showFloating = hasSession && (isDockStyle || (layout === 'sidebar' && keepDockWithSidebar));
  const showRail = hasSession && isRailStyle;
  const showHamburger = hasSession && (layout === 'sidebar' || isDockStyle || isRailStyle);

  document.documentElement.dataset.uiNav = layout;
  document.body.classList.toggle('mb-mob-nav-floating', isDockStyle);
  document.body.classList.remove('mb-mob-nav-bottom');
  document.body.classList.toggle('mb-mob-nav-sidebar', layout === 'sidebar');
  document.body.classList.toggle('mb-mob-nav-rail', showRail);
  document.body.classList.toggle('mb-mob-sidebar-keep-dock', layout === 'sidebar' && keepDockWithSidebar);
  document.body.classList.toggle('mb-mob-dock-draggable', getMobileDockDraggable());

  const hamburgerBtn = document.getElementById('mobileDrawerHamburgerBtn');
  if (hamburgerBtn) {
    hamburgerBtn.classList.toggle('mb-hamburger-visible', showHamburger);
  }

  const dockWrap = document.getElementById('mobileFloatingDockWrap');
  if (dockWrap) {
    dockWrap.classList.toggle('hidden', !showFloating);
  }

  const railEl = document.getElementById('mobileSideRail');
  if (railEl) {
    railEl.classList.toggle('hidden', !showRail);
    if (showRail) renderMobileSideRail();
  }

  if (showFloating) {
    renderMobileFloatingDock();
  if (getMobileNavLayout() === 'rail') renderMobileSideRail();
    renderMobileContextSubNav();
    requestAnimationFrame(() => {
      applySavedDockPosition();
      updateDockActiveIndicatorPosition(true);
    });
  } else {
    document.body.classList.remove('mb-has-context-subnav');
    clearDockInlinePosition(dockWrap);
    closeMobileDockMoreSheet();
  }
}

// -------------------------------------------------------------------------
// 2. ПЛАВАЮЩАЯ ПАНЕЛЬ НАВИГАЦИИ (БЕЗ ПЕРЕСОЗДАНИЯ DOM И БЕЗ СКАЧКОВ!)
// -------------------------------------------------------------------------
function getActivePrimaryDockKey() {
  if (!Core) return 'home';
  const { currentRoute, activeTabName, currentMarketSubTab } = Core.state;
  if (currentRoute === '/earn') return 'earn';
  if (currentRoute === '/market') {
    return currentMarketSubTab === 'exchange' ? 'exchange' : 'torg';
  }
  if (currentRoute === '/' && activeTabName === 'mail') return 'mail';
  if (currentRoute === '/' && activeTabName === 'dashboard') return 'home';
  return 'more';
}

export function getUnreadTelegraphCount(username) {
  if (!Core || !username) return 0;
  const low = String(username).toLowerCase();
  const mails = Object.values(Core.appData.mailBox || {});
  return mails.filter(m =>
    m &&
    m.to &&
    String(m.to).toLowerCase() === low &&
    !m.read &&
    !m.deletedByRecipient
  ).length;
}

function ensureFloatingDockMounted(bar) {
  const layout = getMobileNavLayout();
  const isFab = layout === 'fab';
  if (dockMounted && bar.dataset.mountedLayout === layout && bar.querySelector('#mobileDockActivePill') && bar.querySelector('[data-dock-key="home"]')) {
    return false;
  }
  const renderBtn = (item) => `
      <button type="button" data-dock-key="${item.key}" onclick="handleMobileDrawerAction('${item.key}')" class="mb-dock-btn" aria-current="false">
        <span class="relative inline-flex items-center justify-center">
          <i class="fa-solid ${item.icon} mb-dock-icon"></i>
          <span data-dock-badge="${item.key}" class="mb-dock-badge hidden">0</span>
        </span>
        <span class="mb-dock-label">${escapeHtml(item.label)}</span>
      </button>
  `;
  const fabHtml = isFab ? `
      <button type="button" id="mobileDockCenterFab" onclick="openQrModal('scan')" aria-label="Быстрый перевод / QR" title="Быстрый перевод / QR" class="mb-dock-fab-btn">
        <i class="fa-solid fa-qrcode"></i>
      </button>
  ` : '';
  const itemsToRender = isFab
    ? PRIMARY_DOCK_ITEMS.slice(0, 4)
    : PRIMARY_DOCK_ITEMS;
  const leftItems = isFab ? itemsToRender.slice(0, 2) : itemsToRender;
  const rightItems = isFab ? itemsToRender.slice(2, 4) : [];

  bar.innerHTML = `
    <div id="mobileDockActivePill" class="mb-dock-active-pill" aria-hidden="true" style="opacity:0;"></div>
    ${leftItems.map(renderBtn).join('')}
    ${fabHtml}
    ${rightItems.map(renderBtn).join('')}
    <button type="button" data-dock-key="more" onclick="toggleMobileDockMoreSheet()" class="mb-dock-btn" aria-expanded="false">
      <span class="relative inline-flex items-center justify-center">
        <i class="fa-solid fa-ellipsis mb-dock-icon"></i>
        <span data-dock-badge="more" class="mb-dock-badge hidden">0</span>
      </span>
      <span class="mb-dock-label">Ещё</span>
    </button>
  `;
  bar.dataset.mountedLayout = layout;
  dockMounted = true;
  return true;
}

function setDockBadgeCount(bar, key, count) {
  const badgeEl = bar.querySelector(`[data-dock-badge="${key}"]`);
  if (!badgeEl) return;
  if (count > 0) {
    badgeEl.textContent = count > 9 ? '9+' : String(count);
    badgeEl.classList.remove('hidden');
  } else {
    badgeEl.textContent = '0';
    badgeEl.classList.add('hidden');
  }
}

export function renderMobileFloatingDock() {
  const bar = document.getElementById('mobileFloatingDockBar');
  if (!bar || !Core) return;
  const isDemo = Core.state.isDemoMode;
  const u = isDemo ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
  if (!u) return;

  const isFirstMount = ensureFloatingDockMounted(bar);
  const activeKey = getActivePrimaryDockKey();
  const unreadMail = getUnreadTelegraphCount(u.username);
  const unreadMsgs = Core.getUnreadMessagesCount ? Core.getUnreadMessagesCount(u.username) : 0;

  // Обновляем только классы и бейджи на месте — индикатор #mobileDockActivePill НЕ пересоздаётся!
  const btns = bar.querySelectorAll('.mb-dock-btn');
  btns.forEach(btn => {
    const k = btn.dataset.dockKey;
    const isActive = (k === 'more') ? (activeKey === 'more' || moreSheetOpen) : (k === activeKey && !moreSheetOpen);
    btn.classList.toggle('is-active', isActive);
    if (k === 'more') {
      btn.setAttribute('aria-expanded', moreSheetOpen ? 'true' : 'false');
    } else {
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    }
  });

  setDockBadgeCount(bar, 'mail', unreadMail);
  setDockBadgeCount(bar, 'more', unreadMsgs);

  updateDockActiveIndicatorPosition(isFirstMount);
  if (getMobileNavLayout() === 'rail') renderMobileSideRail();
}

let railHoldTimer = null;
let railHoldTriggered = false;

function getSubItemsForRailKey(key) {
  if (!Core) return [];
  if (key === 'home') {
    return [
      { label: 'Кошелёк', icon: 'fa-wallet', onclick: "navigateTab('dashboard')" },
      { label: 'Телеграф', icon: 'fa-paper-plane', onclick: "navigateTab('mail')" },
      { label: 'Рейтинг', icon: 'fa-trophy', onclick: "navigateTab('leaderboard')" },
      { label: 'Купюры', icon: 'fa-money-bill-wave', onclick: "navigateTab('banknotes')" },
      { label: 'Законы', icon: 'fa-scale-balanced', onclick: "navigateTab('rules')" }
    ];
  }
  if (key === 'earn') {
    return [
      { label: 'Промыслы', icon: 'fa-industry', onclick: "navigateRoute('/earn'); setTimeout(()=>switchEarnSubTab('overview'),30)" },
      { label: 'Открыть', icon: 'fa-plus-circle', onclick: "navigateRoute('/earn'); setTimeout(()=>switchEarnSubTab('businesses'),30)" },
      { label: 'Недвижимость', icon: 'fa-building', onclick: "navigateRoute('/earn'); setTimeout(()=>switchEarnSubTab('realestate'),30)" },
      { label: 'Космос', icon: 'fa-globe', onclick: "navigateRoute('/earn'); setTimeout(()=>switchEarnSubTab('cosmos'),30)" }
    ];
  }
  if (key === 'torg') {
    return [
      { label: 'Украшения', icon: 'fa-gem', onclick: "openMarketDirect('jewelry')" },
      { label: 'Картины', icon: 'fa-palette', onclick: "openMarketDirect('art')" },
      { label: 'Коллекция', icon: 'fa-wand-magic-sparkles', onclick: "openMarketDirect('privileges')" },
      { label: 'Автопарк', icon: 'fa-car-side', onclick: "openMarketDirect('garage')" },
      { label: 'Аукцион', icon: 'fa-gavel', onclick: "openMarketDirect('p2pauction')" },
      { label: 'Мои покупки', icon: 'fa-box-open', onclick: "openMarketDirect('purchases')" }
    ];
  }
  if (key === 'more') {
    return [
      { label: 'Питомцы', icon: 'fa-paw', onclick: "window.location.href='./pets/#kennel'" },
      { label: 'Кибер-Полигон', icon: 'fa-shuttle-space', onclick: "navigateRoute('/club')" },
      { label: 'Настройки', icon: 'fa-sliders', onclick: "navigateRoute('/settings')" },
      { label: 'Интерфейс', icon: 'fa-palette', onclick: "navigateRoute('/settings'); setTimeout(()=>switchSettingsCategory('device'),40)" },
      { label: 'Мой профиль', icon: 'fa-user-astronaut', onclick: "openProfilePage(window.currentUser || '')" }
    ];
  }
  return [];
}

export function closeMobileRailPopover() {
  const pop = document.getElementById('mobileRailSubPopover');
  if (pop) pop.remove();
}

export function openMobileRailPopover(key, anchorEl) {
  closeMobileRailPopover();
  const subItems = getSubItemsForRailKey(key);
  if (!subItems.length) return;

  const pop = document.createElement('div');
  pop.id = 'mobileRailSubPopover';
  pop.className = 'mb-rail-popover';
  const rect = anchorEl ? anchorEl.getBoundingClientRect() : { top: 180 };
  const topPx = Math.max(72, Math.min(window.innerHeight - subItems.length * 42 - 36, Math.round(rect.top - 10)));
  pop.style.top = `${topPx}px`;

  pop.innerHTML = subItems.map(it => `
    <button type="button" onclick="${it.onclick}; window.closeMobileRailPopover && window.closeMobileRailPopover();" class="mb-rail-pop-btn">
      <i class="fa-solid ${it.icon}"></i>
      <span>${escapeHtml(it.label)}</span>
    </button>
  `).join('');

  document.body.appendChild(pop);

  const dismiss = (ev) => {
    if (!pop.contains(ev.target) && (!anchorEl || !anchorEl.contains(ev.target))) {
      closeMobileRailPopover();
      document.removeEventListener('pointerdown', dismiss, true);
    }
  };
  setTimeout(() => document.addEventListener('pointerdown', dismiss, true), 30);
}

if (typeof window !== 'undefined') {
  window.closeMobileRailPopover = closeMobileRailPopover;
  window.openMobileRailPopover = openMobileRailPopover;
}

export function renderMobileSideRail() {
  const rail = document.getElementById('mobileSideRail');
  if (!rail || !Core) return;
  const isDemo = Core.state.isDemoMode;
  const u = isDemo ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
  if (!u) return;

  const activeKey = getActivePrimaryDockKey();
  const unreadMail = getUnreadTelegraphCount(u.username);
  const unreadMsgs = Core.getUnreadMessagesCount ? Core.getUnreadMessagesCount(u.username) : 0;

  const items = [
    ...PRIMARY_DOCK_ITEMS,
    { key: 'more', label: 'Ещё', icon: 'fa-ellipsis' }
  ];

  rail.innerHTML = `
    <button type="button" onclick="toggleMobileDrawer()" class="mb-rail-top-btn" aria-label="Меню" title="Полное меню">
      <i class="fa-solid fa-bars"></i>
    </button>
    <div class="mb-rail-items">
      ${items.map(it => {
        const isActive = (it.key === 'more') ? (activeKey === 'more' || moreSheetOpen) : (it.key === activeKey && !moreSheetOpen);
        const badge = it.key === 'mail' ? unreadMail : (it.key === 'more' ? unreadMsgs : 0);
        const hasSub = getSubItemsForRailKey(it.key).length > 0;
        return `
          <button type="button" data-rail-key="${it.key}" data-rail-active="${isActive ? '1' : '0'}" data-rail-sub="${hasSub ? '1' : '0'}" class="mb-rail-btn ${isActive ? 'is-active' : ''}" title="${escapeHtml(it.label)} (удерживайте для подразделов)" aria-label="${escapeHtml(it.label)}">
            <span class="mb-rail-orb">
              <i class="fa-solid ${it.icon}"></i>
              ${badge > 0 ? `<span class="mb-rail-badge">${badge > 9 ? '9+' : badge}</span>` : ''}
            </span>
          </button>
        `;
      }).join('')}
    </div>
    <button type="button" onclick="openQrModal('scan')" class="mb-rail-qr-btn" aria-label="QR / Перевод" title="Быстрый QR">
      <i class="fa-solid fa-qrcode"></i>
    </button>
  `;

  // Bind short press + 320ms long-press popover on rail buttons
  rail.querySelectorAll('.mb-rail-btn').forEach(btn => {
    const key = btn.dataset.railKey;
    const isActive = btn.dataset.railActive === '1';
    const hasSub = btn.dataset.railSub === '1';

    btn.addEventListener('pointerdown', () => {
      railHoldTriggered = false;
      clearTimeout(railHoldTimer);
      if (hasSub) {
        railHoldTimer = setTimeout(() => {
          railHoldTriggered = true;
          openMobileRailPopover(key, btn);
        }, 320);
      }
    });
    const cancelHold = () => clearTimeout(railHoldTimer);
    btn.addEventListener('pointerup', cancelHold);
    btn.addEventListener('pointerleave', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);

    btn.addEventListener('click', (e) => {
      if (railHoldTriggered) {
        e.preventDefault();
        railHoldTriggered = false;
        return;
      }
      if (isActive && hasSub) {
        openMobileRailPopover(key, btn);
        return;
      }
      closeMobileRailPopover();
      if (key === 'more') toggleMobileDockMoreSheet();
      else if (window.handleMobileDrawerAction) window.handleMobileDrawerAction(key);
    });
  });
}

export function updateDockActiveIndicatorPosition(instant = false) {
  const bar = document.getElementById('mobileFloatingDockBar');
  const pill = document.getElementById('mobileDockActivePill');
  if (!bar || !pill) return;

  const activeBtn = bar.querySelector('.mb-dock-btn.is-active');
  if (!activeBtn) {
    pill.style.opacity = '0';
    return;
  }

  const targetLeft = activeBtn.offsetLeft;
  const targetWidth = activeBtn.offsetWidth;
  if (!targetWidth) {
    // Элемент ещё скрыт — попробуем на следующем кадре без анимации скачка
    requestAnimationFrame(() => updateDockActiveIndicatorPosition(true));
    return;
  }

  if (instant || pill.dataset.initialized !== '1') {
    const prevTransition = pill.style.transition;
    pill.style.transition = 'none';
    pill.style.opacity = '1';
    pill.style.width = `${targetWidth}px`;
    pill.style.transform = `translate3d(${targetLeft}px, 0, 0)`;
    pill.dataset.initialized = '1';
    void pill.offsetWidth; // принудительный reflow, чтобы не было прыжка из 0
    pill.style.transition = prevTransition || '';
  } else {
    pill.style.opacity = '1';
    pill.style.width = `${targetWidth}px`;
    pill.style.transform = `translate3d(${targetLeft}px, 0, 0)`;
  }
}

// -------------------------------------------------------------------------
// 3. КОНТЕКСТНАЯ НАВИГАЦИЯ ПОДРАЗДЕЛОВ (ЕДИНЫЙ СТИЛЬ ДЛЯ ВСЕХ РАЗДЕЛОВ)
// -------------------------------------------------------------------------
export function renderMobileContextSubNav() {
  const subBar = document.getElementById('mobileContextSubNav');
  if (!subBar || !Core) return;
  const { currentRoute, activeTabName, currentMarketSubTab, currentCasinoGame, currentCustomizationSubTab } = Core.state;

  let items = [];

  if (currentRoute === '/market') {
    if (currentMarketSubTab !== 'exchange') {
      const isJewelry = currentMarketSubTab === 'jewelry' || (currentMarketSubTab === 'privileges' && currentCustomizationSubTab === 'jewelry');
      const isPriv = currentMarketSubTab === 'privileges' && !isJewelry;
      items = [
        { label: 'Украшения',    icon: 'fa-gem',                 active: isJewelry,                           onclick: "switchMarketSubTab('jewelry')" },
        { label: 'Картины',      icon: 'fa-palette',             active: currentMarketSubTab === 'art',       onclick: "switchMarketSubTab('art')" },
        { label: 'Коллекция',    icon: 'fa-wand-magic-sparkles', active: isPriv,                              onclick: "switchMarketSubTab('privileges')" },
        { label: 'Автопарк',     icon: 'fa-car-side',            active: currentMarketSubTab === 'garage',    onclick: "switchMarketSubTab('garage')" },
        { label: 'Аукцион',      icon: 'fa-gavel',               active: currentMarketSubTab === 'p2pauction',onclick: "switchMarketSubTab('p2pauction')" },
        { label: 'Мои покупки',  icon: 'fa-box-open',            active: currentMarketSubTab === 'purchases', onclick: "switchMarketSubTab('purchases')" }
      ];
    }
  } else if (currentRoute === '/earn') {
    const curEarn = Core.state.currentEarnSubTab || 'overview';
    items = [
      { label: 'Промыслы',     icon: 'fa-industry',    active: curEarn === 'overview',   onclick: "switchEarnSubTab('overview')" },
      { label: 'Открыть',      icon: 'fa-plus-circle', active: curEarn === 'businesses', onclick: "switchEarnSubTab('businesses')" },
      { label: 'Недвижимость', icon: 'fa-building',    active: curEarn === 'realestate', onclick: "switchEarnSubTab('realestate')" },
      { label: 'Космос',       icon: 'fa-globe',       active: curEarn === 'cosmos',     onclick: "switchEarnSubTab('cosmos')" }
    ];
  } else if (currentRoute === '/club') {
    items = [
      { label: 'Кибер-Сапёр',  icon: 'fa-bomb',   active: currentCasinoGame !== 'mining', onclick: "switchCasinoGame('mines')" },
      { label: 'Космо-добыча', icon: 'fa-meteor', active: currentCasinoGame === 'mining', onclick: "switchCasinoGame('mining')" }
    ];
  } else if (currentRoute === '/' && activeTabName !== 'mail') {
    items = [
      { label: 'Кошелёк',  icon: 'fa-wallet',          active: activeTabName === 'dashboard',   onclick: "navigateTab('dashboard')" },
      { label: 'Рейтинг',  icon: 'fa-trophy',          active: activeTabName === 'leaderboard', onclick: "navigateTab('leaderboard')" },
      { label: 'Купюры',   icon: 'fa-money-bill-wave', active: activeTabName === 'banknotes',   onclick: "navigateTab('banknotes')" },
      { label: 'Законы',   icon: 'fa-scale-balanced',  active: activeTabName === 'rules',       onclick: "navigateTab('rules')" }
    ];
  } else if (currentRoute === '/settings' || currentRoute === '/seting') {
    const isVis = (id) => {
      const el = document.getElementById(id);
      return el && !el.classList.contains('hidden');
    };
    items = [
      { label: 'Мой профиль',      icon: 'fa-user-astronaut', active: isVis('settingsCatView-profile'),  onclick: "switchSettingsCategory('profile')" },
      { label: 'Интерфейс и Темы', icon: 'fa-palette',        active: isVis('settingsCatView-device'),   onclick: "switchSettingsCategory('device')" },
      { label: 'Безопасность',     icon: 'fa-shield-halved',  active: isVis('settingsCatView-security'), onclick: "switchSettingsCategory('security')" }
    ];
  } else if (currentRoute === '/admin') {
    const curAdm = Core.state.currentAdminSubTab || 'overview';
    items = [
      { label: 'Главная',      icon: 'fa-gauge-high',         active: curAdm === 'overview',      onclick: "switchAdminCategory('overview')" },
      { label: 'Пользователи', icon: 'fa-users',              active: curAdm === 'users',         onclick: "switchAdminCategory('users')" },
      { label: 'Экономика',    icon: 'fa-coins',              active: curAdm === 'economy',       onclick: "switchAdminCategory('economy')" },
      { label: 'Рынок',        icon: 'fa-store',              active: curAdm === 'market',        onclick: "switchAdminCategory('market')" },
      { label: 'Кастомизация', icon: 'fa-wand-magic-sparkles',active: curAdm === 'customization', onclick: "switchAdminCategory('customization')" },
      { label: 'Модерация',    icon: 'fa-gavel',              active: curAdm === 'moderation',    onclick: "switchAdminCategory('moderation')" },
      { label: 'Безопасность', icon: 'fa-shield-halved',      active: curAdm === 'security',      onclick: "switchAdminCategory('security')" },
      { label: 'Банк',         icon: 'fa-sliders',            active: curAdm === 'bank_settings', onclick: "switchAdminCategory('bank_settings')" },
      { label: 'Питомцы',      icon: 'fa-paw',                active: curAdm === 'pets',          onclick: "switchAdminCategory('pets')" }
    ];
  }

  if (items.length === 0) {
    subBar.classList.add('hidden');
    subBar.innerHTML = '';
    document.body.classList.remove('mb-has-context-subnav');
    return;
  }

  subBar.classList.remove('hidden');
  document.body.classList.add('mb-has-context-subnav');
  subBar.innerHTML = items.map(it => `
    <button type="button" onclick="${it.onclick}" class="mb-subnav-chip ${it.active ? 'is-active' : ''}">
      <i class="fa-solid ${it.icon}"></i>
      <span>${escapeHtml(it.label)}</span>
    </button>
  `).join('');

  // Плавно подкручиваем активный чип в центр видимой области
  const activeChip = subBar.querySelector('.mb-subnav-chip.is-active');
  if (activeChip && typeof activeChip.scrollIntoView === 'function') {
    try { activeChip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }
}

// -------------------------------------------------------------------------
// 4. РАСКРЫВАЮЩЕЕСЯ МЕНЮ «ЕЩЁ» НАД ПЛАВАЮЩЕЙ ПАНЕЛЬЮ
// -------------------------------------------------------------------------
export function toggleMobileDockMoreSheet() {
  if (Date.now() < suppressNextDockClickUntil) return;
  if (moreSheetOpen) closeMobileDockMoreSheet();
  else openMobileDockMoreSheet();
}

export function openMobileDockMoreSheet() {
  if (!Core || (!Core.state.currentUser && !Core.state.isDemoMode)) return;
  moreSheetOpen = true;
  renderMobileDockMoreSheet();
  const sheet = document.getElementById('mobileDockMoreSheet');
  const backdrop = document.getElementById('mobileDockMoreBackdrop');
  if (backdrop) {
    backdrop.classList.remove('hidden');
    requestAnimationFrame(() => backdrop.classList.add('opacity-100'));
  }
  if (sheet) {
    sheet.classList.remove('hidden');
    sheet.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      sheet.classList.remove('opacity-0', 'translate-y-4');
      sheet.classList.add('opacity-100', 'translate-y-0');
    });
  }
  renderMobileFloatingDock();
  if (getMobileNavLayout() === 'rail') renderMobileSideRail();
}

export function closeMobileDockMoreSheet() {
  const wasOpen = moreSheetOpen;
  moreSheetOpen = false;
  const sheet = document.getElementById('mobileDockMoreSheet');
  const backdrop = document.getElementById('mobileDockMoreBackdrop');
  if (sheet) {
    sheet.classList.remove('opacity-100', 'translate-y-0');
    sheet.classList.add('opacity-0', 'translate-y-4');
    sheet.setAttribute('aria-hidden', 'true');
    setTimeout(() => { if (!moreSheetOpen) sheet.classList.add('hidden'); }, 200);
  }
  if (backdrop) {
    backdrop.classList.remove('opacity-100');
    setTimeout(() => { if (!moreSheetOpen) backdrop.classList.add('hidden'); }, 200);
  }
  if (wasOpen) renderMobileFloatingDock();
}

function renderMobileDockMoreSheet() {
  const grid = document.getElementById('mobileDockMoreGrid');
  if (!grid || !Core) return;
  const u = Core.state.isDemoMode ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
  const isAdmin = Core.isCurrentUserAdmin() || Core.isCurrentUserSuperAdmin() || Core.isCurrentUserOwner();
  const unreadMsgs = u && Core.getUnreadMessagesCount ? Core.getUnreadMessagesCount(u.username) : 0;

  // Только дополнительные разделы (без дублирования 5 основных кнопок дока)
  const items = [
    { icon: 'fa-user-astronaut',   label: 'Мой профиль',     action: 'my_profile' },
    { icon: 'fa-medal',            label: 'MIROBYTE HONORS', action: 'honors' },
    { icon: 'fa-box-open',         label: 'Мои покупки',     action: 'torg_purchases' },
    { icon: 'fa-qrcode',           label: 'QR-код',          action: 'qr' },
    { icon: 'fa-gear',             label: 'Настройки',       action: 'settings' },
    { icon: 'fa-money-bill-wave',  label: 'Каталог купюр',   action: 'banknotes' },
    { icon: 'fa-scale-balanced',   label: 'Свод законов',    action: 'rules' },
    { icon: 'fa-trophy',           label: 'Рейтинг и поиск', action: 'leaderboard' },
    { icon: 'fa-bell',             label: 'Уведомления',     action: 'notifications', badge: unreadMsgs },
    { icon: 'fa-shuttle-space',    label: 'Кибер-полигон',   action: 'club' },
    { icon: 'fa-gavel',            label: 'Аукцион 24ч',     action: 'p2pauction' },
    { icon: 'fa-users',            label: 'Мои аккаунты',    action: 'accounts' },
    { icon: 'fa-shield-halved',    label: 'Безопасность',    action: 'security' },
    { icon: 'fa-palette',          label: 'Кастомизация',    action: 'customization' },
    { icon: 'fa-bars',             label: 'Боковое меню',    action: 'open_drawer' }
  ];
  if (isAdmin) {
    items.push({ icon: 'fa-crown', label: 'Админ-панель', action: 'admin', highlight: true });
  }

  grid.innerHTML = items.map(it => `
    <button type="button" onclick="handleMobileDrawerAction('${it.action}')" class="mb-more-item ${it.highlight ? 'is-highlight' : ''}">
      <span class="relative inline-flex items-center justify-center w-9 h-9 rounded-xl mb-more-icon-wrap">
        <i class="fa-solid ${it.icon}"></i>
        ${it.badge > 0 ? `<span class="mb-dock-badge">${it.badge > 9 ? '9+' : it.badge}</span>` : ''}
      </span>
      <span class="mb-more-label">${escapeHtml(it.label)}</span>
    </button>
  `).join('');
}

// -------------------------------------------------------------------------
// 5. СВАЙП ПО ПАНЕЛИ И УЛУЧШЕННОЕ ПЕРЕТАСКИВАНИЕ (БЕЗ КОНФЛИКТА С КЛИКАМИ)
// -------------------------------------------------------------------------
function switchPrimaryDockByDelta(delta) {
  const curKey = getActivePrimaryDockKey();
  const idx = PRIMARY_DOCK_ITEMS.findIndex(i => i.key === curKey);
  const baseIdx = idx >= 0 ? idx : 0;
  const nextIdx = (baseIdx + delta + PRIMARY_DOCK_ITEMS.length) % PRIMARY_DOCK_ITEMS.length;
  handleMobileDrawerAction(PRIMARY_DOCK_ITEMS[nextIdx].key);
}

function bindDockInteractions() {
  if (dockSwipeBound) return;
  const bar = document.getElementById('mobileFloatingDockBar');
  const wrap = document.getElementById('mobileFloatingDockWrap');
  const dragHandle = document.getElementById('mobileDockDragHandle');
  if (!bar || !wrap) return;
  dockSwipeBound = true;

  // А) Горизонтальный свайп по кнопкам дока (не перехватывает вертикальный скролл!)
  let swipeStartX = 0;
  let swipeStartY = 0;
  let swipeActive = false;

  bar.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    swipeStartX = e.touches[0].clientX;
    swipeStartY = e.touches[0].clientY;
    swipeActive = true;
  }, { passive: true });

  bar.addEventListener('touchend', (e) => {
    if (!swipeActive || !e.changedTouches?.[0]) return;
    swipeActive = false;
    const dx = e.changedTouches[0].clientX - swipeStartX;
    const dy = e.changedTouches[0].clientY - swipeStartY;
    // Переключаем только при явном горизонтальном свайпе
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      suppressNextDockClickUntil = Date.now() + 350;
      switchPrimaryDockByDelta(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  // Б) Свободное перетаскивание дока — строго за ручку #mobileDockDragHandle (Touch + Pointer)
  if (dragHandle) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    const beginDrag = (clientX, clientY) => {
      if (!getMobileDockDraggable()) return false;
      const rect = wrap.getBoundingClientRect();
      const bounds = getDockViewportBounds(rect.width || 360, rect.height || 68);
      dragging = true;
      startX = clientX;
      startY = clientY;
      origLeft = Math.min(bounds.maxX, Math.max(bounds.minX, rect.left));
      origTop = Math.min(bounds.maxY, Math.max(bounds.minY, rect.top));
      wrap.classList.add('mb-dock-custom-pos', 'mb-dock-dragging');
      wrap.style.left = `${Math.round(origLeft)}px`;
      wrap.style.top = `${Math.round(origTop)}px`;
      wrap.style.right = 'auto';
      wrap.style.bottom = 'auto';
      wrap.style.transform = 'none';
      wrap.style.margin = '0';
      return true;
    };

    const moveDrag = (clientX, clientY) => {
      if (!dragging) return;
      const dx = clientX - startX;
      const dy = clientY - startY;
      const rect = wrap.getBoundingClientRect();
      const bounds = getDockViewportBounds(rect.width || 360, rect.height || 68);
      const nx = Math.round(Math.min(bounds.maxX, Math.max(bounds.minX, origLeft + dx)));
      const ny = Math.round(Math.min(bounds.maxY, Math.max(bounds.minY, origTop + dy)));
      wrap.style.left = `${nx}px`;
      wrap.style.top = `${ny}px`;
    };

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      wrap.classList.remove('mb-dock-dragging');
      suppressNextDockClickUntil = Date.now() + 350;
      const rect = wrap.getBoundingClientRect();
      const bounds = getDockViewportBounds(rect.width || 360, rect.height || 68);
      const clampedX = Math.round(Math.min(bounds.maxX, Math.max(bounds.minX, rect.left)));
      const clampedY = Math.round(Math.min(bounds.maxY, Math.max(bounds.minY, rect.top)));
      wrap.style.left = `${clampedX}px`;
      wrap.style.top = `${clampedY}px`;
      saveDockPosition({ x: clampedX, y: clampedY });
    };

    dragHandle.addEventListener('dblclick', (e) => {
      if (!getMobileDockDraggable()) return;
      e.preventDefault();
      resetMobileDockPosition(false);
    });

    dragHandle.addEventListener('touchstart', (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      if (beginDrag(e.touches[0].clientX, e.touches[0].clientY)) {
        e.preventDefault();
      }
    }, { passive: false });

    dragHandle.addEventListener('touchmove', (e) => {
      if (!dragging || !e.touches?.[0]) return;
      e.preventDefault();
      moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });

    dragHandle.addEventListener('touchend', endDrag, { passive: true });
    dragHandle.addEventListener('touchcancel', endDrag, { passive: true });

    // Поддержка мыши для тестирования в Phone Shell на ПК
    dragHandle.addEventListener('mousedown', (e) => {
      if (!beginDrag(e.clientX, e.clientY)) return;
      e.preventDefault();
      const onMove = (ev) => moveDrag(ev.clientX, ev.clientY);
      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        endDrag();
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  }
}

// -------------------------------------------------------------------------
// 6. БОКОВОЕ МЕНЮ (SIDE DRAWER) — ИЕРАРХИЧЕСКИЕ РАСКРЫВАЮЩИЕСЯ ГРУППЫ
// -------------------------------------------------------------------------
export function toggleDrawerGroup(groupKey) {
  if (expandedDrawerGroups.has(groupKey)) expandedDrawerGroups.delete(groupKey);
  else expandedDrawerGroups.add(groupKey);
  renderMobileDrawerContent();
}

export function openMobileDrawer() {
  if (!Core || (!Core.state.currentUser && !Core.state.isDemoMode)) return;
  closeMobileDockMoreSheet();
  drawerOpen = true;
  // Автоматически раскрываем группу текущего раздела
  const { currentRoute } = Core.state;
  if (currentRoute === '/market') expandedDrawerGroups.add('market');
  else if (currentRoute === '/earn') expandedDrawerGroups.add('earn');
  else if (currentRoute === '/club') expandedDrawerGroups.add('club');
  else if (currentRoute === '/settings' || currentRoute === '/seting') expandedDrawerGroups.add('services');
  else expandedDrawerGroups.add('home');

  renderMobileDrawerContent();
  const backdrop = document.getElementById('mobileDrawerBackdrop');
  const drawer = document.getElementById('mobileSideDrawer');
  const btn = document.getElementById('mobileDrawerHamburgerBtn');
  if (backdrop) {
    backdrop.classList.remove('hidden');
    requestAnimationFrame(() => backdrop.classList.add('opacity-100'));
  }
  if (drawer) {
    drawer.classList.remove('-translate-x-full');
    drawer.setAttribute('aria-hidden', 'false');
  }
  if (btn) btn.setAttribute('aria-expanded', 'true');
  document.body.classList.add('overflow-hidden');
}

export function closeMobileDrawer() {
  drawerOpen = false;
  const backdrop = document.getElementById('mobileDrawerBackdrop');
  const drawer = document.getElementById('mobileSideDrawer');
  const btn = document.getElementById('mobileDrawerHamburgerBtn');
  if (drawer) {
    drawer.classList.add('-translate-x-full');
    drawer.setAttribute('aria-hidden', 'true');
  }
  if (backdrop) {
    backdrop.classList.remove('opacity-100');
    setTimeout(() => { if (!drawerOpen) backdrop.classList.add('hidden'); }, 220);
  }
  if (btn) btn.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('overflow-hidden');
}

export function toggleMobileDrawer() {
  if (drawerOpen) closeMobileDrawer();
  else openMobileDrawer();
}

export function toggleDrawerAccountsAccordion() {
  drawerAccountsExpanded = !drawerAccountsExpanded;
  renderMobileDrawerContent();
}

export function handleMobileDrawerAction(action) {
  if (Date.now() < suppressNextDockClickUntil) return;
  if (!Core) return;
  if (action === 'open_drawer') {
    closeMobileDockMoreSheet();
    openMobileDrawer();
    return;
  }

  closeMobileDrawer();
  closeMobileDockMoreSheet();

  switch (action) {
    case 'home':
    case 'wallet':
      Core.navigateRoute('/');
      Core.navigateTab('dashboard');
      break;
    case 'pets':
      window.location.href = './pets/#kennel';
      return;
    case 'earn':
      Core.navigateRoute('/earn');
      if (typeof Core.switchEarnSubTab === 'function') Core.switchEarnSubTab('overview');
      break;
    case 'torg':
      Core.openMarketDirect('jewelry');
      break;
    case 'torg_privileges':
      Core.openMarketDirect('privileges');
      break;
    case 'torg_businesses':
      Core.openMarketDirect('businesses');
      break;
    case 'torg_purchases':
      Core.openMarketDirect('purchases');
      break;
    case 'my_profile':
      if (Core.state.currentUser && typeof Core.openPlayerPublicProfileModal === 'function') {
        Core.openPlayerPublicProfileModal(Core.state.currentUser);
      } else {
        Core.navigateRoute('/settings');
      }
      break;
    case 'honors':
      if (typeof window !== 'undefined' && typeof window.openHonorsCatalogModal === 'function') {
        window.openHonorsCatalogModal();
      }
      break;
    case 'torg_jewelry':
      Core.openMarketDirect('jewelry');
      break;
    case 'torg_art':
      Core.openMarketDirect('art');
      break;
    case 'torg_garage':
      Core.openMarketDirect('garage');
      break;
    case 'torg_realestate':
      Core.openMarketDirect('realestate');
      break;
    case 'torg_cosmos':
      Core.openMarketDirect('cosmos');
      break;
    case 'p2pauction':
      Core.openMarketDirect('p2pauction');
      break;
    case 'exchange':
      Core.openMarketDirect('exchange');
      break;
    case 'club':
    case 'club_mines':
      Core.navigateRoute('/club');
      if (typeof Core.switchCasinoGame === 'function') Core.switchCasinoGame('mines');
      break;
    case 'club_mining':
      Core.navigateRoute('/club');
      if (typeof Core.switchCasinoGame === 'function') Core.switchCasinoGame('mining');
      break;
    case 'mail':
      Core.navigateRoute('/');
      Core.navigateTab('mail');
      break;
    case 'leaderboard':
      Core.navigateRoute('/');
      Core.navigateTab('leaderboard');
      break;
    case 'banknotes':
      Core.navigateRoute('/');
      Core.navigateTab('banknotes');
      break;
    case 'rules':
      Core.navigateRoute('/');
      Core.navigateTab('rules');
      break;
    case 'qr':
      if (typeof Core.openQrModal === 'function') Core.openQrModal('myqr');
      break;
    case 'notifications':
      Core.openMessagesModal();
      break;
    case 'customization':
      Core.navigateRoute('/settings');
      Core.switchSettingsCategory('customization');
      break;
    case 'settings':
      Core.navigateRoute('/settings');
      Core.switchSettingsCategory('profile');
      break;
    case 'security':
      Core.navigateRoute('/settings');
      Core.switchSettingsCategory('security');
      break;
    case 'accounts':
      Core.openAccountsModal();
      break;
    case 'admin':
      if (Core.isCurrentUserAdmin() || Core.isCurrentUserSuperAdmin() || Core.isCurrentUserOwner()) {
        Core.navigateRoute('/admin');
      }
      break;
    case 'logout':
      Core.handleLogout();
      break;
    default:
      break;
  }
}

export function renderMobileDrawerContent() {
  const body = document.getElementById('mobileSideDrawerBody');
  const footer = document.getElementById('mobileSideDrawerFooter');
  if (!body || !Core) return;

  const isDemo = Core.state.isDemoMode;
  const u = isDemo ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
  if (!u) {
    body.innerHTML = '';
    if (footer) footer.innerHTML = '';
    return;
  }

  const uKey = normalizeLogin(u.username);
  const safeAv = sanitizeImageUrl(u.avatar);
  const roleLabel = Core.isCurrentUserOwner()
    ? 'Главный администратор'
    : (Core.isCurrentUserSuperAdmin() ? 'Супер-Администратор' : (Core.isCurrentUserAdmin() ? 'Администратор' : (u.customStatus || 'Гражданин Банка')));
  const isAdmin = Core.isCurrentUserAdmin() || Core.isCurrentUserSuperAdmin() || Core.isCurrentUserOwner();

  const unreadMail = getUnreadTelegraphCount(u.username);
  const unreadMsgs = Core.getUnreadMessagesCount ? Core.getUnreadMessagesCount(u.username) : 0;

  const savedAccounts = Core.getSavedAccounts ? Core.getSavedAccounts() : [];
  const otherSaved = savedAccounts.filter(a => a.userKey !== uKey);

  const { currentRoute, activeTabName, currentMarketSubTab, currentCasinoGame, currentCustomizationSubTab } = Core.state;
  const isJewelry = currentRoute === '/market' && currentMarketSubTab === 'privileges' && currentCustomizationSubTab === 'jewelry';

  const renderDirectItem = (icon, label, action, isActive, badge = 0, highlight = false) => `
    <button type="button" onclick="handleMobileDrawerAction('${action}')" class="mb-drawer-nav-item ${isActive ? 'is-active' : ''} ${highlight ? 'is-admin-item' : ''}">
      <span class="mb-drawer-item-icon"><i class="fa-solid ${icon}"></i></span>
      <span class="mb-drawer-item-label">${escapeHtml(label)}</span>
      ${badge > 0 ? `<span class="mb-drawer-badge">${badge > 99 ? '99+' : badge}</span>` : ''}
    </button>
  `;

  const renderGroup = (groupKey, icon, title, isGroupActive, subItems, groupBadge = 0) => {
    const isOpen = expandedDrawerGroups.has(groupKey);
    return `
      <div class="mb-drawer-group ${isOpen ? 'is-open' : ''} ${isGroupActive ? 'is-active-group' : ''}">
        <button type="button" onclick="toggleDrawerGroup('${groupKey}')" class="mb-drawer-group-btn" aria-expanded="${isOpen ? 'true' : 'false'}">
          <span class="mb-drawer-item-icon"><i class="fa-solid ${icon}"></i></span>
          <span class="mb-drawer-item-label">${escapeHtml(title)}</span>
          ${groupBadge > 0 && !isOpen ? `<span class="mb-drawer-badge">${groupBadge > 99 ? '99+' : groupBadge}</span>` : ''}
          <i class="fa-solid fa-chevron-right mb-drawer-chevron ${isOpen ? 'rotate-90' : ''}"></i>
        </button>
        ${isOpen ? `
          <div class="mb-drawer-group-children">
            ${subItems.map(sub => `
              <button type="button" onclick="handleMobileDrawerAction('${sub.action}')" class="mb-drawer-child-item ${sub.active ? 'is-active' : ''}">
                <span class="mb-drawer-child-icon"><i class="fa-solid ${sub.icon}"></i></span>
                <span class="mb-drawer-child-label">${escapeHtml(sub.label)}</span>
                ${sub.badge > 0 ? `<span class="mb-drawer-badge">${sub.badge > 99 ? '99+' : sub.badge}</span>` : ''}
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  };

  body.innerHTML = `
    <!-- Карточка активного аккаунта -->
    <div class="mb-drawer-profile-card rounded-2xl p-3.5 mb-3 shadow-lg">
      <div class="flex items-center justify-between gap-2.5">
        <div class="flex items-center gap-3 min-w-0">
          <div class="mb-drawer-avatar w-11 h-11 rounded-full overflow-hidden flex items-center justify-center flex-shrink-0">
            ${safeAv
              ? `<img src="${escapeHtml(safeAv)}" class="w-full h-full object-cover" alt="">`
              : `<i class="fa-solid ${Core.isCurrentUserOwner() ? 'fa-crown' : 'fa-user'} text-bank-gold text-base"></i>`}
          </div>
          <div class="min-w-0">
            <div class="font-royal font-black text-sm text-white truncate">${escapeHtml(u.username)}</div>
            <div class="text-[11px] text-bank-gold/90 truncate">${escapeHtml(roleLabel)}</div>
          </div>
        </div>
        <button type="button" onclick="toggleDrawerAccountsAccordion()" aria-label="Переключить аккаунт" class="mb-drawer-subbtn w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0">
          <i class="fa-solid fa-chevron-down text-xs transition-transform ${drawerAccountsExpanded ? 'rotate-180' : ''}"></i>
        </button>
      </div>

      <div class="mt-3 pt-2.5 border-t border-bank-border/60">
        <div class="text-[10px] uppercase tracking-wider text-emerald-300/75">Доступный баланс</div>
        <div class="font-royal font-black text-xl text-bank-gold tracking-tight mt-0.5">${escapeHtml(formatBaity(u.balance || 0))}</div>
      </div>

      <div class="mt-2.5 flex items-center gap-2">
        <button type="button" onclick="handleMobileDrawerAction('settings')" class="mb-drawer-subbtn flex-1 py-1.5 px-2.5 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1.5">
          <i class="fa-solid fa-user-gear"></i> Профиль
        </button>
        <button type="button" onclick="handleMobileDrawerAction('accounts')" class="mb-drawer-subbtn flex-1 py-1.5 px-2.5 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1.5">
          <i class="fa-solid fa-users"></i> Аккаунты (${savedAccounts.length})
        </button>
      </div>

      ${drawerAccountsExpanded ? `
        <div class="mt-2.5 pt-2.5 border-t border-bank-border/60 space-y-1.5">
          <div class="text-[10px] uppercase font-bold text-emerald-400/80">Быстрое переключение</div>
          ${otherSaved.length === 0 ? `
            <div class="text-[11px] text-emerald-300/70">Других сохранённых аккаунтов пока нет.</div>
          ` : otherSaved.map(acc => `
            <button type="button" onclick="closeMobileDrawer(); switchToSavedAccount('${escapeJsAttr(acc.userKey)}')" class="mb-drawer-acc-row w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left">
              <span class="text-xs font-bold text-white truncate">@${escapeHtml(acc.username)}</span>
              <span class="text-[10px] font-bold text-bank-gold">${acc.needsReauth ? 'Войти' : 'Выбрать'}</span>
            </button>
          `).join('')}
          ${savedAccounts.length < 5 ? `
            <button type="button" onclick="closeMobileDrawer(); startAddAnotherAccount()" class="w-full py-1.5 rounded-xl bg-bank-gold/15 hover:bg-bank-gold/25 border border-bank-gold/40 text-bank-gold text-[10px] font-bold">
              + Добавить аккаунт
            </button>
          ` : ''}
        </div>
      ` : ''}
    </div>

    <!-- Иерархическая навигация -->
    <div class="mb-drawer-section-title">Навигация</div>
    <div class="space-y-1.5">
      ${renderGroup('home', 'fa-building-columns', 'Главная', currentRoute === '/', [
        { icon: 'fa-wallet',          label: 'Мой кошелёк',     action: 'wallet',      active: currentRoute === '/' && activeTabName === 'dashboard' },
        { icon: 'fa-paper-plane',     label: 'Телеграф',        action: 'mail',        active: currentRoute === '/' && activeTabName === 'mail', badge: unreadMail },
        { icon: 'fa-trophy',          label: 'Рейтинг и поиск', action: 'leaderboard', active: currentRoute === '/' && activeTabName === 'leaderboard' },
        { icon: 'fa-money-bill-wave', label: 'Каталог купюр',   action: 'banknotes',   active: currentRoute === '/' && activeTabName === 'banknotes' },
        { icon: 'fa-scale-balanced',  label: 'Свод законов',    action: 'rules',       active: currentRoute === '/' && activeTabName === 'rules' }
      ], unreadMail)}

      ${renderGroup('earn', 'fa-industry', 'Доход', currentRoute === '/earn', [
        { icon: 'fa-industry',    label: 'Промыслы и Касса', action: 'earn',            active: currentRoute === '/earn' && (Core.state.currentEarnSubTab || 'overview') === 'overview' },
        { icon: 'fa-plus-circle', label: 'Открыть бизнес',   action: 'torg_businesses', active: currentRoute === '/earn' && Core.state.currentEarnSubTab === 'businesses' },
        { icon: 'fa-building',    label: 'Недвижимость',     action: 'torg_realestate', active: currentRoute === '/earn' && Core.state.currentEarnSubTab === 'realestate' },
        { icon: 'fa-globe',       label: 'Космос',           action: 'torg_cosmos',     active: currentRoute === '/earn' && Core.state.currentEarnSubTab === 'cosmos' }
      ])}

      ${renderGroup('market', 'fa-bag-shopping', 'Рынок', currentRoute === '/market' && currentMarketSubTab !== 'exchange', [
        { icon: 'fa-gem',                 label: 'Украшения',               action: 'torg_jewelry',    active: isJewelry },
        { icon: 'fa-palette',             label: 'Картины',                 action: 'torg_art',        active: currentRoute === '/market' && currentMarketSubTab === 'art' },
        { icon: 'fa-wand-magic-sparkles', label: 'Коллекционные предметы',  action: 'torg_privileges', active: currentRoute === '/market' && currentMarketSubTab === 'privileges' && !isJewelry },
        { icon: 'fa-car-side',            label: 'Автопарк',                action: 'torg_garage',     active: currentRoute === '/market' && currentMarketSubTab === 'garage' },
        { icon: 'fa-gavel',               label: 'Аукцион',                 action: 'p2pauction',      active: currentRoute === '/market' && currentMarketSubTab === 'p2pauction' },
        { icon: 'fa-box-open',            label: 'Мои покупки',             action: 'torg_purchases',  active: currentRoute === '/market' && currentMarketSubTab === 'purchases' }
      ])}

      ${renderDirectItem('fa-chart-line', 'Биржа акций', 'exchange', currentRoute === '/market' && currentMarketSubTab === 'exchange')}

      ${renderGroup('club', 'fa-shuttle-space', 'Кибер-полигон', currentRoute === '/club', [
        { icon: 'fa-bomb',   label: 'Кибер-Сапёр (5×5)', action: 'club_mines',  active: currentRoute === '/club' && currentCasinoGame !== 'mining' },
        { icon: 'fa-meteor', label: 'Космо-добыча',      action: 'club_mining', active: currentRoute === '/club' && currentCasinoGame === 'mining' }
      ])}
    </div>

    <div class="mb-drawer-divider"></div>
    <div class="mb-drawer-section-title">Персональное</div>
    <div class="space-y-1.5">
      ${renderGroup('services', 'fa-sliders', 'Сервисы и настройки', currentRoute === '/settings' || currentRoute === '/seting', [
        { icon: 'fa-user-astronaut',label: 'Мой профиль',   action: 'my_profile',    active: false },
        { icon: 'fa-qrcode',        label: 'QR-оплата',     action: 'qr',            active: false },
        { icon: 'fa-bell',          label: 'Уведомления',   action: 'notifications', active: false, badge: unreadMsgs },
        { icon: 'fa-gear',          label: 'Настройки',     action: 'settings',      active: currentRoute === '/settings' || currentRoute === '/seting' },
        { icon: 'fa-palette',       label: 'Кастомизация',  action: 'customization', active: false },
        { icon: 'fa-shield-halved', label: 'Безопасность',  action: 'security',      active: false },
        { icon: 'fa-users',         label: 'Мои аккаунты',  action: 'accounts',      active: false }
      ], unreadMsgs)}

      ${isAdmin ? renderDirectItem('fa-crown', 'Админ-панель', 'admin', currentRoute === '/admin', 0, true) : ''}
    </div>
  `;

  // Закреплённый нижний блок — кнопка выхода отдельно от обычных маршрутов
  if (footer) {
    footer.innerHTML = `
      <button type="button" onclick="handleMobileDrawerAction('logout')" class="mb-drawer-logout-btn w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold">
        <i class="fa-solid fa-right-from-bracket"></i>
        <span>Выйти из аккаунта</span>
      </button>
    `;
  }
}

// -------------------------------------------------------------------------
// 7. ОБРАБОТЧИКИ КЛАВИАТУРЫ, RESIZE И СВАЙПОВ
// -------------------------------------------------------------------------
let listenersBound = false;

function initDrawerAndDockListeners() {
  if (listenersBound) return;
  listenersBound = true;

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (drawerOpen) closeMobileDrawer();
      if (moreSheetOpen) closeMobileDockMoreSheet();
    }
  });

  window.addEventListener('resize', () => {
    applySavedDockPosition();
    updateDockActiveIndicatorPosition(true);
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', () => {
      applySavedDockPosition();
      updateDockActiveIndicatorPosition(true);
    });
  }

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      applySavedDockPosition();
      updateDockActiveIndicatorPosition(true);
    }, 120);
  });

  bindDockInteractions();
}


// -------------------------------------------------------------------------
// 8. БОКОВОЙ ЯЗЫЧОК ШАПКИ (EDGE PILL — В СТИЛЕ 43672.jpg, V8.5.1)
// -------------------------------------------------------------------------
let edgePillCollapsed = false;

function ensureEdgeHeaderPillEl() {
  if (typeof document === 'undefined') return null;
  let el = document.getElementById('mbEdgeHeaderPill');
  if (el) return el;
  el = document.createElement('aside');
  el.id = 'mbEdgeHeaderPill';
  el.className = 'mb-edge-header-pill';
  el.setAttribute('aria-label', 'Боковая панель быстрых действий банка');
  el.innerHTML = `
    <div class="mb-edge-pill-body">
      <button type="button" class="mb-edge-pill-btn mb-edge-emblem-btn" onclick="navigateRoute('/')" title="Главная • BANK OF MIROBYTE" aria-label="Главная">
        <span class="mb-edge-ring mb-edge-ring-gold"><span class="font-royal font-black text-[13px]">฿</span></span>
      </button>
      <button type="button" class="mb-edge-pill-btn" onclick="if(window.openMyQrModal) openMyQrModal(); else navigateRoute('/');" title="Мой QR-код" aria-label="QR-код">
        <span class="mb-edge-ring mb-edge-ring-accent"><i class="fa-solid fa-qrcode text-[12px]"></i></span>
      </button>
      <button type="button" class="mb-edge-pill-btn" onclick="if(window.openNotificationsModal) openNotificationsModal();" title="Уведомления" aria-label="Уведомления">
        <span class="mb-edge-ring mb-edge-ring-info"><i class="fa-solid fa-bell text-[12px]"></i></span>
      </button>
      <button type="button" class="mb-edge-pill-btn" onclick="toggleMobileDrawer()" title="Меню навигации" aria-label="Меню">
        <span class="mb-edge-ring mb-edge-ring-neutral"><i class="fa-solid fa-bars text-[12px]"></i></span>
      </button>
      <button type="button" class="mb-edge-pill-btn mb-edge-settings-btn" onclick="navigateRoute('/settings')" title="Настройки" aria-label="Настройки">
        <span class="mb-edge-ring mb-edge-ring-gear"><i class="fa-solid fa-gear text-[12px]"></i></span>
      </button>
    </div>
    <button type="button" class="mb-edge-pill-toggle" onclick="toggleEdgeHeaderPillCollapse()" title="Свернуть / развернуть панель" aria-label="Свернуть панель">
      <i class="fa-solid fa-chevron-right text-[9px]"></i>
    </button>
  `;
  document.body.appendChild(el);
  return el;
}

export function toggleEdgeHeaderPillCollapse() {
  edgePillCollapsed = !edgePillCollapsed;
  const el = ensureEdgeHeaderPillEl();
  if (!el) return;
  el.classList.toggle('is-collapsed', edgePillCollapsed);
  const icon = el.querySelector('.mb-edge-pill-toggle i');
  if (icon) {
    icon.className = edgePillCollapsed ? 'fa-solid fa-chevron-left text-[9px]' : 'fa-solid fa-chevron-right text-[9px]';
  }
}

export function syncEdgeHeaderPill(enabled) {
  if (typeof document === 'undefined') return;
  const el = ensureEdgeHeaderPillEl();
  if (!el) return;
  el.classList.toggle('is-visible', Boolean(enabled));
}

if (typeof window !== 'undefined') {
  window.syncEdgeHeaderPill = syncEdgeHeaderPill;
  window.toggleEdgeHeaderPillCollapse = toggleEdgeHeaderPillCollapse;
}
