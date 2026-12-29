// =========================================================================
// FILE: js/ui.js
// BANK OF MIROBYTE — Визуальный интерфейс, рендер DOM, графики и модалки
// =========================================================================

import {
  MAX_CHART_POINTS,
  MAX_USER_BUSINESSES,
  MAX_BUSINESS_LEVEL,
  MAX_HOLDINGS_PER_ASSET,
  MAX_TRADE_QTY,
  EXCHANGE_FEE_RATE,
  EXCHANGE_PROFIT_TAX_RATE,
  EXCHANGE_DIVIDEND_MAX_HOURS,
  MAX_USER_LIMIT_ORDERS,
  MAX_USER_TREASURY_DEPOSITS,
  MAX_COSMIC_COPIES_PER_LOCATION,
  MAX_REAL_ESTATE_UPGRADE_LEVEL,
  TREASURY_DEPOSIT_PLANS,
  DAILY_QUESTS_CATALOG,
  IMPERIAL_REWARD_TRACK,
  getImperialTrackNodeForDay,
  getImperialQuestRewardBaity,
  calculateDynamicTransferLimit,
  calculateRealAverageDailyIncome,
  getUserPetBonusPct,
  calculateUserHourlyIncomeBreakdown,
  LUXURY_RESALE_TAX_RATE,
  POLYGON_DAILY_EARN_LIMIT,
  TAX_NOTE_INSTALLMENTS_COUNT,
  DEFAULT_BUSINESS_CATALOG,
  DEFAULT_SETTINGS,
  LUXURY_ART_CATALOG,
  LUXURY_GARAGE_CATALOG,
  REAL_ESTATE_CATALOG,
  COSMIC_EMPIRE_CATALOG,
  COSMIC_BASE_TYPES,
  SPACE_MINING_CATALOG,
  BANKNOTES_CONFIG,
  DEFAULT_MARKET_ASSETS,
  PRIVILEGE_FRAMES_CATALOG,
  PRIVILEGE_TITLES_CATALOG,
  BUILTIN_PAID_CARDS_CATALOG,
  CARD_THEMES,
  normalizeLogin,
  escapeHtml,
  sanitizeImageUrl,
  escapeJsAttr,
  sanitizeFaIcon,
  formatBaity as rawFormatBaity,
  formatDurationHuman,
  formatCountdownHMS,
  getAvatarFrameClass,
  getAvatarFrameCornerEmoji,
  generateRoyalArtSvgDataUrl,
  generateDecorationSvgDataUrl,
  normalizeProfileSettings,
  getDynamicShopPrice as mathGetDynamicShopPrice,
  getRawSavedShopPrice as mathGetRawSavedShopPrice,
  mergeBusinessCatalogWithDefaults,
  getBusinessUpgradeCost,
  calculateTotalBusinessInvestment,
  getBusinessHourlyIncome,
  computeEffectiveSlotCondition,
  getBusinessUpgradeDurationMs,
  getUserBusinessSlotsEntries,
  countUserOwnedAssetById,
  getCarCurrentCondition,
  getCarServiceCost,
  calculateUserDailyTaxBill,
  calculateUserTaxDeclaration,
  calculateUserPendingBusinessRevenue,
  calculateUserRealEstateRent,
  getRealEstateUpgradeCost,
  getCosmicBaseUpgradeCost,
  getCosmicLocationHourlyYield,
  calculateUserCosmicRent,
  calculateExchangeTradeQuote,
  calculatePendingStockDividends,
  normalizeUserDailyQuests,
  calculateTreasuryDepositStatus,
  calculateUserPortfolioValue
} from './math.js';
import {
  evaluateBusinessBranches,
  getNextPendingBranchMilestone,
  getIndustryAccent
} from './business-branches.js?v=11.2.0';

// Ссылка на ядро (устанавливается из core.js при инициализации)
let Core = null;
export function bindCoreToUI(coreRef) {
  Core = coreRef;
}

export function formatBaity(value, options = {}) {
  const autoPref = Core ? !!Core.userPrefs.autoConvertUnits : false;
  return rawFormatBaity(value, options, autoPref);
}

export function getDynamicShopPrice(itemId, defaultPrice, category = null) {
  return mathGetDynamicShopPrice(Core?.appData?.settings, itemId, defaultPrice, category);
}

export function getRawSavedShopPrice(itemId, defaultPrice) {
  return mathGetRawSavedShopPrice(Core?.appData?.settings, itemId, defaultPrice);
}

// -------------------------------------------------------------------------
// 1. ТОСТЫ, ПОДТВЕРЖДЕНИЯ И ДИНАМИЧЕСКАЯ ИКОНКА PWA
// -------------------------------------------------------------------------
let currentManifestBlobUrl = null;

export function createDefaultEmblemDataUrl() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#091f16" stroke="#e6c875" stroke-width="4"/><circle cx="50" cy="50" r="38" fill="none" stroke="#10b981" stroke-width="2" stroke-dasharray="3,3"/><rect x="30" y="30" width="40" height="40" rx="8" fill="#05140d" stroke="#ffd700" stroke-width="2.5"/><text x="50" y="58" font-family="Cinzel, serif" font-size="26" font-weight="900" fill="#e6c875" text-anchor="middle">฿</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

export function applyDynamicSiteIconAndManifest(iconSource) {
  const finalIcon = iconSource || Core?.appData?.bankEmblemImage || localStorage.getItem('mirobyte_cached_emblem') || createDefaultEmblemDataUrl();
  const favEl = document.getElementById('dynamicFavicon');
  const appleEl = document.getElementById('dynamicAppleTouchIcon');
  if (favEl) favEl.href = finalIcon;
  if (appleEl) appleEl.href = finalIcon;

  try {
    if (currentManifestBlobUrl) URL.revokeObjectURL(currentManifestBlobUrl);
    const manifestObj = {
      name: "BANK OF MIROBYTE — Императорский Кибер-Банк (฿)",
      short_name: "Mirobyte Bank",
      description: "Государственная финансово-игровая экосистема валюты Байти (฿)",
      start_url: window.location.origin + window.location.pathname,
      display: "standalone",
      background_color: "#020604",
      theme_color: "#05110c",
      icons: [
        { src: finalIcon, sizes: "192x192", type: finalIcon.startsWith('data:image/svg') ? "image/svg+xml" : "image/png", purpose: "any maskable" },
        { src: finalIcon, sizes: "512x512", type: finalIcon.startsWith('data:image/svg') ? "image/svg+xml" : "image/png", purpose: "any maskable" }
      ]
    };
    const blob = new Blob([JSON.stringify(manifestObj)], { type: 'application/manifest+json' });
    currentManifestBlobUrl = URL.createObjectURL(blob);
    const manifestLink = document.getElementById('dynamicManifestLink');
    if (manifestLink) manifestLink.href = currentManifestBlobUrl;
  } catch (e) {}
}

export function updateOnlineIndicator(isOk) {
  const dot = document.getElementById('cloudSyncIndicator');
  const txt = document.getElementById('cloudStatusText');
  const shortTxt = document.getElementById('cloudStatusTextShort');
  if (dot) {
    dot.className = isOk
      ? 'w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0'
      : 'w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-amber-400 flex-shrink-0';
  }
  if (txt) {
    txt.innerText = isOk ? 'Кэш + Firebase Онлайн (฿)' : 'Офлайн Кэш (฿)';
  }
  if (shortTxt) {
    shortTxt.innerText = isOk ? 'Firebase Онлайн' : 'Оффлайн';
    shortTxt.className = isOk
      ? 'sm:hidden text-[9px] font-bold tracking-wider uppercase text-emerald-300'
      : 'sm:hidden text-[9px] font-bold tracking-wider uppercase text-amber-300';
  }
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  const colors = {
    success: 'bg-[#06291d] border-emerald-400 text-emerald-100',
    error: 'bg-[#2b0810] border-rose-500 text-rose-100',
    info: 'bg-[#081c15] border-bank-gold text-bank-gold'
  };
  const icons = {
    success: 'fa-circle-check text-emerald-400',
    error: 'fa-triangle-exclamation text-rose-400',
    info: 'fa-circle-info text-bank-gold'
  };
  toast.className = `pointer-events-auto px-3.5 py-2.5 rounded-2xl border-2 shadow-2xl flex items-center gap-2 text-xs font-semibold transition-all duration-300 ${colors[type] || colors.info}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info} text-sm flex-shrink-0"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    setTimeout(() => toast.remove(), 300);
  }, 3400);
}

export function askRoyalConfirm({ title = 'Подтверждение операции', message = 'Вы уверены?', okText = 'Подтвердить', cancelText = 'Отмена', isDanger = false }) {
  return new Promise((resolve) => {
    const modal = document.getElementById('royalConfirmModal');
    document.getElementById('royalConfirmTitle').innerText = title;
    document.getElementById('royalConfirmMessage').innerText = message;
    const okBtn = document.getElementById('royalConfirmOkBtn');
    const cancelBtn = document.getElementById('royalConfirmCancelBtn');
    okBtn.innerText = okText;
    cancelBtn.innerText = cancelText;
    okBtn.className = isDanger
      ? 'tap-btn px-4 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-800 text-white font-royal font-bold text-xs uppercase shadow-md'
      : 'tap-btn px-4 py-1.5 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-bold text-xs uppercase shadow-md';

    const cleanup = (result) => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      okBtn.onclick = null;
      cancelBtn.onclick = null;
      resolve(result);
    };
    okBtn.onclick = () => cleanup(true);
    cancelBtn.onclick = () => cleanup(false);
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  });
}

export function renderBankEmblem() {
  const container = document.getElementById('bankEmblemContainer');
  const previewSmall = document.getElementById('currentEmblemPreviewSmall');
  if (!container) return;
  const defaultSvg = `<svg viewBox="0 0 100 100" class="w-full h-full"><circle cx="50" cy="50" r="46" fill="#091f16" stroke="#e6c875" stroke-width="2"/><circle cx="50" cy="50" r="38" fill="none" stroke="#10b981" stroke-width="1.5" stroke-dasharray="3,3"/><rect x="36" y="36" width="28" height="28" rx="6" fill="#05140d" stroke="#ffd700" stroke-width="2"/><text x="50" y="56" font-family="'Cinzel', serif" font-size="20" font-weight="900" fill="#e6c875" text-anchor="middle">฿</text></svg>`;
  const currentImg = sanitizeImageUrl(Core?.appData?.settings?.appIcon || Core?.appData?.bankEmblemImage || localStorage.getItem('mirobyte_cached_emblem'));
  container.innerHTML = currentImg ? `<img src="${escapeHtml(currentImg)}" class="w-full h-full object-cover">` : defaultSvg;
  if (previewSmall) previewSmall.innerHTML = container.innerHTML;
}

export function applyCardThemeToDOM(themeKey, cardBgImage) {
  const card = document.getElementById('citizenMainCard');
  if (!card) return;
  Object.values(CARD_THEMES).forEach(cls => cls.split(' ').forEach(c => card.classList.remove(c)));
  const safeBgImage = sanitizeImageUrl(cardBgImage);
  if (safeBgImage) {
    card.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.7)), url("${safeBgImage.replace(/["'\\)]/g, '')}")`;
  } else {
    card.style.backgroundImage = '';
    (CARD_THEMES[themeKey] || CARD_THEMES.emerald).split(' ').forEach(c => card.classList.add(c));
  }
}

// -------------------------------------------------------------------------
// 2. РОУТИНГ, НАВИГАЦИЯ И ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК
// -------------------------------------------------------------------------
let renderScheduled = false;
export function requestRender() {
  if (renderScheduled) return;
  renderScheduled = true;
  requestAnimationFrame(() => {
    renderScheduled = false;
    renderCurrentView();
  });
}

export function updateDesktopAndMobileNavHighlights() {
  if (!Core) return;
  const { currentRoute, currentMarketSubTab, activeTabName } = Core.state;
  const isExchangeActive = currentRoute === '/market' && currentMarketSubTab === 'exchange';
  const isAuctionActive = currentRoute === '/market' && currentMarketSubTab === 'p2pauction';
  const isTorgActive = currentRoute === '/market' && !isExchangeActive && !isAuctionActive;
  const isMailActive = currentRoute === '/' && activeTabName === 'mail';
  const isHomeActive = currentRoute === '/' && !isMailActive;

  const setSlashBtnStyle = (id, active, defaultBorder) => {
    const btn = document.getElementById(id);
    if (!btn || btn.classList.contains('hidden')) return;
    btn.className = active
      ? 'mb-desk-icon-btn tap-btn px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-royal font-bold uppercase tracking-wider transition-all bg-bank-gold text-black shadow-md whitespace-nowrap flex items-center justify-center gap-1.5'
      : `mb-desk-icon-btn tap-btn px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-royal font-bold uppercase tracking-wider transition-all bg-bank-surface ${defaultBorder} hover:bg-bank-card whitespace-nowrap flex items-center justify-center gap-1.5`;
  };

  setSlashBtnStyle('slashBtn-home', isHomeActive, 'text-emerald-300 border border-bank-border');
  setSlashBtnStyle('slashBtn-earn', currentRoute === '/earn', 'text-emerald-300 border border-emerald-500/30');
  setSlashBtnStyle('slashBtn-torg', isTorgActive, 'text-amber-300 border border-amber-500/40');
  setSlashBtnStyle('slashBtn-p2pauction', isAuctionActive, 'text-rose-300 border border-rose-500/40');
  setSlashBtnStyle('slashBtn-exchange', isExchangeActive, 'text-bank-gold border border-bank-gold/40');
  setSlashBtnStyle('slashBtn-mail', isMailActive, 'text-emerald-300 border border-bank-border');
  setSlashBtnStyle('slashBtn-club', currentRoute === '/club', 'text-purple-300 border border-purple-500/40');
  setSlashBtnStyle('slashBtn-admin', currentRoute === '/admin', 'text-bank-gold border border-bank-gold/40');

  if (typeof window !== 'undefined') {
    if (typeof window.renderMobileFloatingDock === 'function') window.renderMobileFloatingDock();
    if (typeof window.renderMobileContextSubNav === 'function') window.renderMobileContextSubNav();
  }
}

export function renderGlobalActiveEventBanner() {
  const banner = document.getElementById('globalActiveEventBanner');
  if (!banner || !Core) return;
  const ev = Core.appData.settings?.activeEvent;
  if (!ev || !ev.active) { banner.classList.add('hidden'); return; }

  banner.classList.remove('hidden');
  const iconEl = document.getElementById('globalEventIconBadge');
  const titleEl = document.getElementById('globalEventTitleText');
  const descEl = document.getElementById('globalEventDescText');
  const actEl = document.getElementById('globalEventActionArea');

  if (iconEl) iconEl.innerText = ev.badge || '🔥 ИВЕНТ';
  if (titleEl) titleEl.innerText = ev.title || 'Императорское Событие';
  if (descEl) descEl.innerText = ev.desc ? `• ${ev.desc}` : '';

  if (actEl) {
    if (ev.type === 'auction') {
      const curBid = Number(ev.currentBid || ev.startBid || 1000);
      const leader = ev.highestBidder ? `@${escapeHtml(ev.highestBidder)}` : 'Нет ставок';
      actEl.innerHTML = `
        <span class="px-2 py-0.5 rounded-lg bg-black/70 border border-bank-gold/50 text-[10px] font-mono text-bank-gold">
          <b>${formatBaity(curBid)}</b> (${leader})
        </span>
        <button onclick="openImperialAuctionModal()" class="px-2.5 py-1 rounded-xl bg-bank-gold text-black font-royal font-black text-[10px] uppercase shadow-md">
          🔨 Ставка
        </button>
      `;
    } else if (ev.type === 'art_boom') {
      actEl.innerHTML = `<button onclick="openMarketDirect('art')" class="px-2.5 py-1 rounded-xl bg-amber-400 text-black font-royal font-bold text-[10px] uppercase">🎨 В Галерею (-20%)</button>`;
    } else if (ev.type === 'garage_expo') {
      actEl.innerHTML = `<button onclick="openMarketDirect('garage')" class="px-2.5 py-1 rounded-xl bg-sky-400 text-black font-royal font-bold text-[10px] uppercase">🏎️ В Автопарк (-15%)</button>`;
    } else if (ev.type === 'gold_rush') {
      actEl.innerHTML = `<button onclick="navigateRoute('/earn')" class="px-2.5 py-1 rounded-xl bg-emerald-400 text-black font-royal font-bold text-[10px] uppercase">⛏️ В Промыслы (+50%)</button>`;
    } else {
      actEl.innerHTML = `<button onclick="openMarketDirect('exchange')" class="px-2.5 py-1 rounded-xl bg-purple-400 text-black font-royal font-bold text-[10px] uppercase">⚡ На Биржу</button>`;
    }
  }
}

// -------------------------------------------------------------------------
// 3. ГЛАВНЫЙ РЕНДЕР ПРИЛОЖЕНИЯ И ДАШБОРДА
// -------------------------------------------------------------------------
export function renderCurrentView() {
  if (!Core) return;
  const authSec = document.getElementById('authSection');
  const appSec = document.getElementById('appContainer');
  const deniedSec = document.getElementById('adminAccessDeniedScreen');

  const currentUser = Core.state.currentUser;
  const isDemoMode = Core.state.isDemoMode;
  const currentRoute = Core.state.currentRoute;
  const activeTabName = Core.state.activeTabName;

  if (!currentUser && !isDemoMode) {
    authSec?.classList.remove('hidden');
    appSec?.classList.add('hidden');
    deniedSec?.classList.add('hidden');
    document.getElementById('demoModeActiveBanner')?.classList.add('hidden');
    document.getElementById('taxDebtAlertBanner')?.classList.add('hidden');
    if (typeof window !== 'undefined' && typeof window.applyMobileNavLayoutToDOM === 'function') window.applyMobileNavLayoutToDOM();
    if (typeof window !== 'undefined' && typeof window.closeMobileDrawer === 'function') window.closeMobileDrawer();
    renderNavBarRight();
    return;
  }

  const u = isDemoMode ? Core.createDemoGuestProfile() : Core.findUser(currentUser);
  if (!u) {
    if (Object.keys(Core.appData.users).length === 0 && Core.state.cachedProfile) return;
    Core.state.currentUser = null;
    localStorage.removeItem('mirobyte_active_user');
    localStorage.removeItem('mirobyte_cached_profile');
    authSec?.classList.remove('hidden');
    appSec?.classList.add('hidden');
    renderNavBarRight();
    return;
  }

  document.getElementById('demoModeActiveBanner')?.classList.toggle('hidden', !isDemoMode);

  const taxDecl = calculateUserTaxDeclaration(u, Core.appData.loans, Core.appData.settings, Core.getServerTime(), isDemoMode);
  const debtBanner = document.getElementById('taxDebtAlertBanner');
  const debtAlertTxt = document.getElementById('taxDebtAlertText');
  if (debtBanner) {
    debtBanner.classList.toggle('hidden', !taxDecl.isIncomeFrozen);
    if (debtAlertTxt && taxDecl.isIncomeFrozen) {
      debtAlertTxt.innerText = taxDecl.hasExpiredPromissoryNote
        ? 'Истёк срок погашения Долговой расписки! Доходы заморожены — погасите остаток или отправьте декларацию.'
        : `Истекли 72 часа на подачу налоговой декларации (${formatBaity(taxDecl.accumulatedTax)})! Доходы заморожены — оплатите налог или выпишите долговую расписку для разморозки!`;
    }
  }

  const isAdmin = Core.isCurrentUserAdmin();
  const isSuperAdmin = Core.isCurrentUserSuperAdmin();
  const isOwner = Core.isCurrentUserOwner();
  const hasAnyAdminRight = isAdmin || isSuperAdmin || isOwner;

  if (!isDemoMode) {
    const profileSnap = {
      username: u.username,
      balance: u.balance || 0,
      isAdmin,
      isSuperAdmin,
      isOwner,
      avatar: u.avatar || '',
      avatarFrame: u.avatarFrame || '',
      cardTheme: u.cardTheme || 'emerald',
      cardBgImage: u.cardBgImage || '',
      customStatus: u.customStatus || 'Полноправный гражданин'
    };
    Core.state.cachedProfile = profileSnap;
    localStorage.setItem('mirobyte_cached_profile', JSON.stringify(profileSnap));
    Core.MirobyteCache.set('activeProfile', profileSnap);
  }

  authSec?.classList.add('hidden');
  document.getElementById('slashBtn-admin')?.classList.toggle('hidden', !hasAnyAdminRight);

  if (currentRoute === '/admin' && !hasAnyAdminRight) {
    appSec?.classList.add('hidden');
    deniedSec?.classList.remove('hidden');
    renderNavBarRight();
    return;
  }

  deniedSec?.classList.add('hidden');
  appSec?.classList.remove('hidden');

  const isSettingsRoute = currentRoute === '/settings' || currentRoute === '/seting';
  const routeMap = {
    '/': 'routeView-home',
    '/earn': 'routeView-earn',
    '/club': 'routeView-club',
    '/market': 'routeView-market',
    '/admin': 'routeView-admin',
    '/settings': 'routeView-settings',
    '/profile': 'routeView-profile'
  };
  Object.entries(routeMap).forEach(([rKey, domId]) => {
    const active = rKey === '/settings' ? isSettingsRoute : (rKey === currentRoute);
    document.getElementById(domId)?.classList.toggle('hidden', !active);
  });

  updateDesktopAndMobileNavHighlights();
  if (typeof window !== 'undefined' && typeof window.applyMobileNavLayoutToDOM === 'function') window.applyMobileNavLayoutToDOM();
  if (typeof window !== 'undefined' && typeof window.renderMobileDrawerContent === 'function') window.renderMobileDrawerContent();
  document.getElementById('ownerDelegationSection')?.classList.toggle('hidden', !isOwner);
  document.getElementById('superAdminPanelInsideUsers')?.classList.toggle('hidden', !isSuperAdmin);

  renderNavBarRight();
  renderDashboard(u);

  if (currentRoute === '/') {
    if (activeTabName === 'leaderboard') renderLeaderboard();
    if (activeTabName === 'banknotes') renderBanknotes();
    if (activeTabName === 'mail') renderMailView();
  } else if (currentRoute === '/earn') {
    renderEarnAndLoansView();
  } else if (currentRoute === '/club') {
    renderCasinoClubView();
  } else if (currentRoute === '/market') {
    Core.switchMarketSubTab(Core.state.currentMarketSubTab);
    renderMarketView();
  } else if (isSettingsRoute) {
    if (Core.renderSettingsPage) Core.renderSettingsPage();
  } else if (currentRoute === '/profile') {
    if (Core.state.pendingDeepLinkProfileUser) {
      Core.state.activeProfileUsername = Core.state.pendingDeepLinkProfileUser;
      Core.state.pendingDeepLinkProfileUser = null;
    } else if (!Core.state.activeProfileUsername && u) {
      Core.state.activeProfileUsername = u.username;
    }
    if (Core.renderActiveProfilePage) Core.renderActiveProfilePage();
  } else if (currentRoute === '/admin' && hasAnyAdminRight) {
    renderAdminView();
  }
}

export function renderNavBarRight() {
  const box = document.getElementById('navBarRight');
  if (!box || !Core) return;
  if (!Core.state.currentUser && !Core.state.isDemoMode) {
    box.innerHTML = '';
    return;
  }
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const isAdmin = Core.isCurrentUserAdmin() || Core.isCurrentUserSuperAdmin();
  const unread = Core.getUnreadMessagesCount(u.username);
  const avatarUrl = sanitizeImageUrl(u.avatar);
  const avatarHtml = avatarUrl ? `<img src="${escapeHtml(avatarUrl)}" class="w-full h-full object-cover">` : `<i class="fa-solid fa-user text-xs text-bank-gold"></i>`;
  const frameClass = getAvatarFrameClass(u.avatarFrame);
  const cornerEmoji = getAvatarFrameCornerEmoji(u.avatarFrame);

  box.innerHTML = `
    <div class="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
      <div class="flex items-center gap-1.5 cursor-pointer p-1 rounded-xl hover:bg-bank-card/50 transition-colors" onclick="openPlayerPublicProfileModal('${escapeJsAttr(u.username)}')" title="Мой профиль">
        <div class="relative flex-shrink-0">
          <div class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl ${frameClass} overflow-hidden bg-black flex items-center justify-center">${avatarHtml}</div>
          ${cornerEmoji ? `<span class="avatar-corner-badge">${cornerEmoji}</span>` : ''}
        </div>
        <div class="text-right hidden sm:block">
          <div class="text-xs font-bold text-white font-royal flex items-center gap-1">
            <span>${escapeHtml(u.username)}</span>
            ${isAdmin ? '<i class="fa-solid fa-crown text-[10px] text-bank-gold"></i>' : ''}
          </div>
          <div class="text-[11px] font-mono text-bank-gold font-bold">${formatBaity(u.balance || 0)}</div>
        </div>
      </div>
      <button onclick="openQrModal('myqr')" class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-bank-surface hover:bg-bank-card border border-bank-gold/50 text-bank-gold hover:text-white flex items-center justify-center transition-all flex-shrink-0" title="Мой QR"><i class="fa-solid fa-qrcode text-xs sm:text-sm"></i></button>
      <button onclick="openStatsModal()" class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-bank-surface hover:bg-bank-card border border-bank-border text-emerald-400 hover:text-bank-gold flex items-center justify-center transition-all flex-shrink-0" title="Аналитика XY"><i class="fa-solid fa-chart-simple text-xs sm:text-sm"></i></button>
      <button onclick="openMessagesModal()" class="relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-bank-surface hover:bg-bank-card border border-bank-border text-emerald-400 hover:text-bank-gold flex items-center justify-center transition-all flex-shrink-0" title="Уведомления">
        <i class="fa-solid fa-bell text-xs sm:text-sm"></i>
        ${unread > 0 ? `<span class="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center animate-pulse">${unread}</span>` : ''}
      </button>
      ${Core.state.isDemoMode ? `
        <button onclick="exitDemoModeToLogin()" class="px-2.5 h-8 sm:h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-royal font-black text-[10px] uppercase flex items-center justify-center transition-all shadow-md flex-shrink-0" title="Выйти из Демо-режима">
          Вход
        </button>
      ` : `
        <button onclick="openAccountsModal()" class="hidden sm:flex w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-bank-surface hover:bg-bank-card border border-emerald-500/40 text-emerald-300 hover:text-bank-gold items-center justify-center transition-all flex-shrink-0" title="Мои аккаунты (переключение)"><i class="fa-solid fa-users text-xs sm:text-sm"></i></button>
        <button onclick="openSettingsModal()" class="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-bank-surface hover:bg-bank-card border border-bank-gold/60 text-bank-gold hover:text-white flex items-center justify-center transition-all shadow-md flex-shrink-0" title="Настройки"><i class="fa-solid fa-gear text-xs sm:text-sm"></i></button>
        <button onclick="handleLogout()" class="hidden md:flex w-9 h-9 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/50 text-rose-300 hover:text-white items-center justify-center transition-all flex-shrink-0" title="Выйти из аккаунта"><i class="fa-solid fa-right-from-bracket text-sm"></i></button>
      `}
    </div>
  `;
}

export function updatePortfolioBadgeOnCard(u) {
  const badge = document.getElementById('userPortfolioBadge');
  if (!badge || !Core) return;
  const val = calculateUserPortfolioValue(u, Core.appData.marketAssets, Core.appData.settings);
  badge.innerHTML = `<i class="fa-solid fa-chart-line mr-1"></i>Активы: ${formatBaity(val)}`;
}

export function renderDashboard(u) {
  if (!u || !Core) return;
  document.getElementById('userBalanceDisplay').innerText = formatBaity(u.balance || 0);
  document.getElementById('cardHolderText').innerText = u.username.toUpperCase();
  document.getElementById('cardRegisteredText').innerText = u.registeredAt || 'Основатель';
  document.getElementById('cardRoleBadge').innerText = Core.state.isDemoMode
    ? '👁 Демо-обзор'
    : (u.isOwner ? 'Владелец Банка' : (u.isSuperAdmin ? 'Главный Админ' : (u.isAdmin ? 'Казначей' : 'Гражданин')));
  document.getElementById('cardCustomStatus').innerText = `Титул: ${u.customStatus || 'Полноправный гражданин'}`;

  const wToggle = document.getElementById('walletBottomAutoConvertToggle');
  const qBtn = document.getElementById('quickUnitModeBtn');
  if (wToggle) wToggle.checked = !!Core.userPrefs.autoConvertUnits;
  if (qBtn) qBtn.innerText = Core.userPrefs.autoConvertUnits ? 'Формат: K₿/M₿/G₿' : 'Формат: 1 000 ฿';

  const taxBadge = document.getElementById('cardTaxStatusBadge');
  if (taxBadge) {
    const taxDecl = calculateUserTaxDeclaration(u, Core.appData.loans, Core.appData.settings, Core.getServerTime(), Core.state.isDemoMode);
    if (taxDecl.isIncomeFrozen) {
      taxBadge.innerHTML = `<span class="text-rose-400 animate-pulse cursor-pointer" onclick="navigateRoute('/earn')">❄️ Просрочка 72ч (${formatBaity(taxDecl.accumulatedTax)})</span>`;
    } else if (taxDecl.activeTaxPromissoryNotes.length > 0) {
      taxBadge.innerHTML = `<span class="text-amber-300 cursor-pointer" onclick="navigateRoute('/earn')">✍️ Расписка активна (Доход идёт)</span>`;
    } else if (taxDecl.dailyBill.totalTax > 0) {
      taxBadge.innerHTML = `<span class="cursor-pointer" onclick="navigateRoute('/earn')"><i class="fa-solid fa-clock text-[9px] text-bank-gold"></i> Декларация: ${formatCountdownHMS(taxDecl.timeLeftMs)}</span>`;
    } else {
      taxBadge.innerHTML = `<i class="fa-solid fa-shield-halved text-[9px] text-bank-gold"></i> Чист перед Казной`;
    }
  }

  updatePortfolioBadgeOnCard(u);
  applyCardThemeToDOM(u.cardTheme || 'emerald', u.cardBgImage);
  if (Core.syncSiteThemeFromUser) Core.syncSiteThemeFromUser(u);
  renderP2PAndCourtStatusOnDashboard(u);
  renderPlayerAnalyticsDashboard(u);
  if (Core.renderDashboardMyPurchases) Core.renderDashboardMyPurchases(u);
  if (Core.syncHonorsUnlockNotifications) Core.syncHonorsUnlockNotifications(u);
  renderUserInventoryVault(u);
  if (Core.applyEquippedDecorationsToDashboard) Core.applyEquippedDecorationsToDashboard(u);
  updateRealtimeBusinessAndHackCounters();

  const avatarContainer = document.getElementById('cardAvatarContainer');
  const cornerBadge = document.getElementById('cardAvatarCornerEmoji');
  const frameClass = getAvatarFrameClass(u.avatarFrame);
  const cornerEmoji = getAvatarFrameCornerEmoji(u.avatarFrame);

  if (avatarContainer) {
    avatarContainer.className = `w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl ${frameClass} overflow-hidden bg-black flex items-center justify-center shadow-lg cursor-pointer transition-all relative group flex-shrink-0`;
    avatarContainer.innerHTML = sanitizeImageUrl(u.avatar)
      ? `<img src="${escapeHtml(sanitizeImageUrl(u.avatar))}" class="w-full h-full object-cover"><div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs"><i class="fa-solid fa-gear"></i></div>`
      : `<i class="fa-solid fa-user-astronaut text-base sm:text-2xl text-bank-gold"></i><div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs"><i class="fa-solid fa-gear"></i></div>`;
  }

  if (cornerBadge) {
    if (cornerEmoji) { cornerBadge.innerText = cornerEmoji; cornerBadge.classList.remove('hidden'); }
    else cornerBadge.classList.add('hidden');
  }

  const qBar = document.getElementById('quickDenominationsBar');
  if (qBar && qBar.children.length === 0) {
    const frag = document.createDocumentFragment();
    BANKNOTES_CONFIG.forEach(n => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'px-2 py-1 bg-bank-darkest border border-bank-border rounded-lg text-[10px] sm:text-xs font-bold text-bank-gold hover:bg-bank-card transition-colors';
      btn.innerText = `+${n.value} ฿`;
      btn.onclick = () => {
        const inp = document.getElementById('transferAmount');
        inp.value = (parseInt(inp.value, 10) || 0) + n.value;
        showToast(`+${n.value} ฿ добавлено к переводу`, 'info');
      };
      frag.appendChild(btn);
    });
    qBar.appendChild(frag);
  }
}

// -------------------------------------------------------------------------
// 4. ФИНАНСОВАЯ АНАЛИТИКА ИГРОКА (DONUT-ДИАГРАММА)
// -------------------------------------------------------------------------
export function renderPlayerAnalyticsDashboard(u) {
  if (!u || !Core) return;
  const inc = u.stats?.income || {};
  const exp = u.stats?.expense || {};

  let incCrafts = Math.round(Number(inc.crafts || 0));
  let incStocks = Math.round(Number(inc.stocks || 0));
  let incPolygon = Math.round(Number(inc.polygon || 0));
  let incTransfers = Math.round(Number(inc.transfersIn || 0));

  let expCrafts = Math.round(Number(exp.craftsUpgradeAndSupply || 0));
  let expStocks = Math.round(Number(exp.stocksInvest || 0));
  let expTransfers = Math.round(Number(exp.transfersOut || 0));

  const hasAnyStats = (incCrafts + incStocks + incPolygon + incTransfers + expCrafts + expStocks + expTransfers) > 0;
  if (!hasAnyStats && Array.isArray(Core.appData.transactions)) {
    const uLow = u.username.toLowerCase();
    Core.appData.transactions.forEach(t => {
      const amt = Math.round(Number(t.amount || 0));
      if (amt <= 0) return;
      const fromLow = String(t.from || '').toLowerCase();
      const toLow = String(t.to || '').toLowerCase();
      if (toLow === uLow) {
        if (fromLow.includes('промысл') || fromLow.includes('аренд') || fromLow.includes('рента') || fromLow.includes('космо')) incCrafts += amt;
        else if (fromLow.includes('биржа')) incStocks += amt;
        else if (fromLow.includes('полигон') || fromLow.includes('терминал') || fromLow.includes('золотодобыча')) incPolygon += amt;
        else incTransfers += amt;
      } else if (fromLow === uLow) {
        if (toLow.includes('промысл') || toLow.includes('снабжен') || toLow.includes('налог') || toLow.includes('гараж')) expCrafts += amt;
        else if (toLow.includes('биржа')) expStocks += amt;
        else expTransfers += amt;
      }
    });
  }

  const totalIncome = incCrafts + incStocks + incPolygon + incTransfers;
  const totalExpense = expCrafts + expStocks + expTransfers;
  const totalTurnover = totalIncome + totalExpense;
  const netFlow = totalIncome - totalExpense;

  const netBadge = document.getElementById('analyticsNetCashflowBadge');
  if (netBadge) {
    netBadge.innerText = `Чистый поток: ${formatBaity(netFlow, { showPlus: true })}`;
    netBadge.className = `px-2.5 py-1 rounded-full bg-bank-darkest border ${netFlow >= 0 ? 'border-emerald-500/50 text-emerald-300' : 'border-rose-500/50 text-rose-300'} text-[10px] sm:text-xs font-mono font-bold`;
  }

  const totTurnEl = document.getElementById('analyticsTotalTurnoverText');
  const totIncEl = document.getElementById('analyticsTotalIncomeVal');
  const totExpEl = document.getElementById('analyticsTotalExpenseVal');
  if (totTurnEl) totTurnEl.innerText = formatBaity(totalTurnover, { forceShort: true });
  if (totIncEl) totIncEl.innerText = `+${formatBaity(totalIncome)}`;
  if (totExpEl) totExpEl.innerText = `-${formatBaity(totalExpense)}`;

  const incItems = [
    { label: 'Промыслы, Рента и Космос', val: incCrafts, color: 'bg-emerald-400', icon: 'fa-industry' },
    { label: 'Биржа акций', val: incStocks, color: 'bg-bank-gold', icon: 'fa-chart-line' },
    { label: 'Кибер-Полигон', val: incPolygon, color: 'bg-purple-400', icon: 'fa-shuttle-space' },
    { label: 'Входящие и P2P-продажи', val: incTransfers, color: 'bg-sky-400', icon: 'fa-arrow-down-long' }
  ];

  const expItems = [
    { label: 'Прокачка, ТО, Налоги и Снабжение', val: expCrafts, color: 'bg-amber-500', icon: 'fa-screwdriver-wrench' },
    { label: 'Инвестиции в акции', val: expStocks, color: 'bg-rose-400', icon: 'fa-coins' },
    { label: 'Исходящие переводы и P2P', val: expTransfers, color: 'bg-pink-500', icon: 'fa-paper-plane' }
  ];

  const incListEl = document.getElementById('analyticsIncomeBreakdownList');
  if (incListEl) {
    incListEl.innerHTML = incItems.map(item => {
      const pct = totalIncome > 0 ? Math.round((item.val / totalIncome) * 100) : 0;
      return `
        <div class="space-y-0.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-emerald-100 flex items-center gap-1.5"><i class="fa-solid ${sanitizeFaIcon(item.icon)} text-[10px] text-emerald-400"></i>${item.label}</span>
            <span class="font-mono font-bold text-emerald-300">+${formatBaity(item.val)} <span class="text-[9px] text-emerald-500">(${pct}%)</span></span>
          </div>
          <div class="h-1.5 w-full bg-black rounded-full overflow-hidden">
            <div class="h-full ${item.color}" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  const expListEl = document.getElementById('analyticsExpenseBreakdownList');
  if (expListEl) {
    expListEl.innerHTML = expItems.map(item => {
      const pct = totalExpense > 0 ? Math.round((item.val / totalExpense) * 100) : 0;
      return `
        <div class="space-y-0.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-emerald-100 flex items-center gap-1.5"><i class="fa-solid ${sanitizeFaIcon(item.icon)} text-[10px] text-rose-400"></i>${item.label}</span>
            <span class="font-mono font-bold text-rose-300">-${formatBaity(item.val)} <span class="text-[9px] text-rose-400/70">(${pct}%)</span></span>
          </div>
          <div class="h-1.5 w-full bg-black rounded-full overflow-hidden">
            <div class="h-full ${item.color}" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  const donutCanvas = document.getElementById('playerAnalyticsDonutCanvas');
  if (donutCanvas) {
    const ctx = donutCanvas.getContext('2d');
    const w = donutCanvas.width, h = donutCanvas.height;
    const cx = w / 2, cy = h / 2, r = Math.min(cx, cy) - 10;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 12;

    if (totalTurnover <= 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#1a4735';
      ctx.stroke();
    } else {
      const segments = [
        { val: incCrafts, color: '#10b981' },
        { val: incStocks, color: '#e6c875' },
        { val: incPolygon, color: '#a855f7' },
        { val: incTransfers, color: '#38bdf8' },
        { val: expCrafts, color: '#f59e0b' },
        { val: expStocks, color: '#fb7185' },
        { val: expTransfers, color: '#ec4899' }
      ].filter(s => s.val > 0);

      let startAngle = -Math.PI / 2;
      segments.forEach(seg => {
        const sliceAngle = (seg.val / totalTurnover) * (Math.PI * 2);
        ctx.beginPath();
        ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
        ctx.strokeStyle = seg.color;
        ctx.stroke();
        startAngle += sliceAngle;
      });
    }
  }
}

// -------------------------------------------------------------------------
// 5. P2P-АУКЦИОН 24Ч: НОВЫЙ УДОБНЫЙ UX ВЫБОРА АКТИВОВ (ФИЛЬТР + ПОИСК + СЕТКА)
// -------------------------------------------------------------------------
let p2pModalFilterCat = 'all';
let p2pModalSearchQuery = '';
let p2pSelectedOptionVal = '';

export function setP2PAuctionModalCategory(cat) {
  p2pModalFilterCat = cat || 'all';
  ['all', 'business', 'realestate', 'cosmos', 'vault'].forEach(k => {
    const btn = document.getElementById(`p2pCatFilterBtn-${k}`);
    if (btn) {
      btn.className = k === p2pModalFilterCat
        ? 'px-2.5 py-1 rounded-xl bg-bank-gold text-black font-royal font-bold text-[10px] uppercase whitespace-nowrap shadow-md'
        : 'px-2.5 py-1 rounded-xl bg-bank-darkest border border-bank-border text-emerald-300 font-royal font-bold text-[10px] uppercase whitespace-nowrap hover:bg-bank-card';
    }
  });
  renderP2PAuctionSelectableItems();
}

export function handleP2PAuctionModalSearch(val) {
  p2pModalSearchQuery = String(val || '').trim().toLowerCase();
  renderP2PAuctionSelectableItems();
}

export function collectUserAuctionableAssets(u) {
  if (!u || !Core) return [];
  const items = [];
  const now = Core.getServerTime();
  const deviceNow = Date.now();

  // 1. Бизнесы / Промыслы
  getUserBusinessSlotsEntries(u, Core.appData.settings).forEach(({ slotKey, cfg, data }) => {
    const cond = computeEffectiveSlotCondition(data, now);
    const val = calculateTotalBusinessInvestment(cfg, data.level || 1);
    const hr = getBusinessHourlyIncome(cfg, data.level || 1, cond, Core.appData.settings);
    items.push({
      val: `business|${slotKey}`,
      categoryGroup: 'business',
      badge: `🏭 Промысел • Ур.${data.level || 1}/20`,
      title: cfg.name,
      sub: `Сост: ${cond}% • Доход: +${formatBaity(hr)}/ч`,
      icon: cfg.icon || 'fa-industry',
      recommendedPrice: Math.max(100, Math.round(val * 0.85)),
      valuation: val
    });
  });

  // 2. Земная Недвижимость
  REAL_ESTATE_CATALOG.forEach(cfg => {
    const cnt = Number(u.realEstate?.[cfg.id]?.count || 0);
    if (cnt > 0) {
      const val = getDynamicShopPrice(cfg.id, cfg.price, 'realestate');
      items.push({
        val: `realestate|${cfg.id}`,
        categoryGroup: 'realestate',
        badge: `🏢 Недвижимость (×${cnt})`,
        title: cfg.title,
        sub: `Рента 5%/ч • Оценка: ${formatBaity(val)}`,
        icon: 'fa-building',
        image: cfg.image,
        recommendedPrice: Math.max(1000, Math.round(val * 0.85)),
        valuation: val
      });
    }
  });

  // 3. Космос и Инвентарь (Автопарк, Картины, Товары)
  const inv = Array.isArray(u.inventory) ? u.inventory : [];
  inv.forEach((item, idx) => {
    if (!item) return;
    const cat = item.category || 'bazaar';
    const itemKey = item.instanceId || item.id || `inv_${idx}`;

    if (cat === 'cosmos') {
      const b = u.cosmicBases?.[item.id] || { mining: 0, research: 0, power: 0 };
      const lvls = Number(b.mining || 0) + Number(b.research || 0) + Number(b.power || 0);
      const val = Number(item.price || 150000000000);
      items.push({
        val: `cosmos|${item.id}`,
        categoryGroup: 'cosmos',
        badge: `🌌 Космос • Базы: ${lvls}/15`,
        title: item.title,
        sub: `Оценка: ${formatBaity(val)}`,
        icon: 'fa-globe',
        image: item.artwork,
        recommendedPrice: Math.max(10000, Math.round(val * 0.85)),
        valuation: val
      });
    } else if (cat === 'garage') {
      const cond = getCarCurrentCondition(item, deviceNow);
      const val = Math.max(1000, Math.round(Number(item.price || 6000000) * (cond / 100)));
      items.push({
        val: `garage|${itemKey}`,
        categoryGroup: 'vault',
        badge: `🏎️ Автопарк • Сост: ${cond}%`,
        title: item.title,
        sub: `Оценка с учётом ТО: ${formatBaity(val)}`,
        icon: 'fa-car-side',
        image: item.artwork,
        recommendedPrice: Math.max(500, Math.round(val * 0.85)),
        valuation: val
      });
    } else {
      const val = Math.max(100, Number(item.price || 1000));
      items.push({
        val: `${cat}|${itemKey}`,
        categoryGroup: 'vault',
        badge: cat === 'art' ? '🎨 Шедевр искусства' : '📦 Предмет Рынка',
        title: item.title,
        sub: `Оценка: ${formatBaity(val)}`,
        icon: cat === 'art' ? 'fa-palette' : 'fa-gem',
        image: item.artwork,
        recommendedPrice: Math.max(100, Math.round(val * 0.85)),
        valuation: val
      });
    }
  });

  if (u.ownedDecorations && typeof u.ownedDecorations === 'object') {
    Object.entries(u.ownedDecorations).forEach(([instId, dec]) => {
      if (!dec || dec.lockedInAuctionId || dec.resellable === false) return;
      const snap = dec.snapshot || {};
      const val = Math.max(100, Number(dec.purchasePrice || 1000));
      items.push({
        val: `decoration|${instId}`,
        categoryGroup: 'vault',
        badge: `💎 Драгоценность (коллекция) • ${snap.sticker || '💎'}`,
        title: snap.title || 'Драгоценность',
        sub: `Покупка: ${formatBaity(val)} • Постоянное владение`,
        icon: 'fa-gem',
        image: snap.imageUrl || generateDecorationSvgDataUrl(snap),
        recommendedPrice: Math.max(100, Math.round(val * 0.9)),
        valuation: val
      });
    });
  }

  return items;
}

export function selectP2PAuctionCardItem(encodedVal, recPrice) {
  p2pSelectedOptionVal = encodedVal;
  const hiddenSel = document.getElementById('p2pAuctionAssetSelect');
  if (hiddenSel) hiddenSel.value = encodedVal;
  const priceInp = document.getElementById('p2pAuctionStartPrice');
  if (priceInp && recPrice) priceInp.value = recPrice;
  renderP2PAuctionSelectableItems();
}

export function renderP2PAuctionSelectableItems() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const allItems = collectUserAuctionableAssets(u);
  const filtered = allItems.filter(it => {
    if (p2pModalFilterCat !== 'all' && it.categoryGroup !== p2pModalFilterCat) return false;
    if (p2pModalSearchQuery && !it.title.toLowerCase().includes(p2pModalSearchQuery) && !it.badge.toLowerCase().includes(p2pModalSearchQuery)) return false;
    return true;
  });

  if (!p2pSelectedOptionVal && filtered.length > 0) {
    p2pSelectedOptionVal = filtered[0].val;
    const priceInp = document.getElementById('p2pAuctionStartPrice');
    if (priceInp && !priceInp.value) priceInp.value = filtered[0].recommendedPrice;
  }

  const hiddenSel = document.getElementById('p2pAuctionAssetSelect');
  if (hiddenSel) {
    hiddenSel.innerHTML = allItems.map(o => `<option value="${escapeHtml(o.val)}">${escapeHtml(o.badge)} — ${escapeHtml(o.title)}</option>`).join('');
    if (p2pSelectedOptionVal) hiddenSel.value = p2pSelectedOptionVal;
  }

  const grid = document.getElementById('p2pAuctionQuickSelectGrid');
  if (!grid) return;

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full py-5 text-center text-xs text-emerald-400/70">В этой категории ничего не найдено</div>`;
    return;
  }

  grid.innerHTML = filtered.map(it => {
    const isSel = it.val === p2pSelectedOptionVal;
    return `
      <div onclick="selectP2PAuctionCardItem('${escapeJsAttr(it.val)}', ${it.recommendedPrice})" class="cursor-pointer p-2.5 rounded-2xl border transition-all flex items-center justify-between gap-2.5 ${isSel ? 'bg-bank-card border-2 border-bank-gold shadow-[0_0_15px_rgba(230,200,117,0.3)]' : 'bg-bank-darkest/90 border-bank-border hover:border-bank-gold/50'}">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-black border border-bank-gold/50 text-bank-gold flex items-center justify-center flex-shrink-0 overflow-hidden">
            ${sanitizeImageUrl(it.image) ? `<img src="${escapeHtml(sanitizeImageUrl(it.image))}" class="w-full h-full object-cover">` : `<i class="fa-solid ${sanitizeFaIcon(it.icon)} text-xs"></i>`}
          </div>
          <div class="min-w-0">
            <span class="text-[9px] font-mono text-amber-300 block truncate">${escapeHtml(it.badge)}</span>
            <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(it.title)}</div>
            <div class="text-[10px] text-emerald-400/80 font-mono truncate">${escapeHtml(it.sub)}</div>
          </div>
        </div>
        <div class="flex-shrink-0">
          ${isSel
            ? `<span class="px-2 py-1 rounded-lg bg-bank-gold text-black font-royal font-black text-[9px] uppercase">✓ Выбран</span>`
            : `<span class="px-2 py-1 rounded-lg bg-bank-surface text-emerald-300 text-[9px] font-bold">Выбрать</span>`
          }
        </div>
      </div>
    `;
  }).join('');
}

export function openCreateP2PAuctionModal(preselectKey = null) {
  if (!Core) return;
  if (Core.guardDemoReadOnly()) return;
  if (!Core.state.currentUser) return showToast('Войдите в счёт!', 'error');
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const allItems = collectUserAuctionableAssets(u);
  if (allItems.length === 0) {
    return showToast('У вас пока нет бизнесов, недвижимости, космоса или предметов для выставления на 24ч Аукцион!', 'info');
  }

  p2pModalFilterCat = 'all';
  p2pModalSearchQuery = '';
  const searchInp = document.getElementById('p2pAuctionSearchInput');
  if (searchInp) searchInp.value = '';

  if (preselectKey) {
    const match = allItems.find(o => o.val === preselectKey || o.val.endsWith(`|${preselectKey}`));
    if (match) {
      p2pSelectedOptionVal = match.val;
      const priceInp = document.getElementById('p2pAuctionStartPrice');
      if (priceInp) priceInp.value = match.recommendedPrice;
    }
  } else {
    p2pSelectedOptionVal = allItems[0].val;
    const priceInp = document.getElementById('p2pAuctionStartPrice');
    if (priceInp) priceInp.value = allItems[0].recommendedPrice;
  }

  setP2PAuctionModalCategory('all');

  const modal = document.getElementById('createP2PAuctionModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function closeCreateP2PAuctionModal() {
  const modal = document.getElementById('createP2PAuctionModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

export function renderP2PAuctionsView() {
  const grid = document.getElementById('p2pAuctionsActiveGrid');
  if (!grid || !Core) return;
  const now = Core.getServerTime();
  let list = Object.values(Core.appData.p2pAuctions || {}).filter(a => a && a.status === 'active').sort((a, b) => (a.endsAtMs || 0) - (b.endsAtMs || 0));
  if (Core.sortCatalogItemsByPrice) list = Core.sortCatalogItemsByPrice(list, a => Number(a.currentBid || a.startPrice || 0));

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full p-6 rounded-3xl bg-bank-darkest/80 border border-dashed border-bank-gold/40 text-center space-y-2">
        <div class="text-2xl">🔨</div>
        <div class="font-royal font-bold text-sm text-white">На 24-часовом P2P-Аукционе пока нет активных лотов</div>
        <p class="text-xs text-emerald-400/75">Выставьте своё предприятие, недвижимость, космо-объект или предмет первым в 2 клика!</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(auc => {
    const leftMs = Math.max(0, Number(auc.endsAtMs || 0) - now);
    const minNext = auc.highestBidder ? Math.round(auc.currentBid * 1.05) : auc.startPrice;
    const isMy = Core.state.currentUser && normalizeLogin(Core.state.currentUser) === normalizeLogin(auc.seller);

    return `
      <div class="p-4 rounded-3xl bg-bank-darkest border-2 border-bank-gold/60 flex flex-col justify-between space-y-3 shadow-xl">
        <div>
          <div class="flex items-center justify-between text-[10px] font-mono mb-1">
            <span class="px-2 py-0.5 rounded bg-rose-950 border border-rose-500/40 text-rose-300">⏱ Осталось: ${formatCountdownHMS(leftMs)}</span>
            <span class="text-emerald-300 cursor-pointer hover:underline" onclick="openPlayerPublicProfileModal('${escapeJsAttr(auc.seller)}')">Продавец: @${escapeHtml(auc.seller)}</span>
          </div>
          <h4 class="font-royal font-black text-sm sm:text-base text-white">${escapeHtml(auc.title)}</h4>
          <div class="text-[11px] text-emerald-300/85 mt-0.5">
            Уровень / Базы: <b class="text-bank-gold">${auc.level || 1}</b> • Состояние: <b class="text-emerald-300">${auc.condition ?? 100}%</b>
          </div>
        </div>

        <div class="p-2.5 rounded-2xl bg-bank-surface/90 border border-bank-border space-y-1 text-xs">
          <div class="flex justify-between">
            <span class="text-emerald-400/75">Текущая ставка:</span>
            <span class="font-royal font-black text-bank-gold">${formatBaity(auc.currentBid)}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-emerald-400/75">Лидер торгов:</span>
            <span class="font-mono font-bold text-white">${auc.highestBidder ? '@' + escapeHtml(auc.highestBidder) : 'Ставок пока нет'}</span>
          </div>
        </div>

        ${!isMy ? `
          <div class="flex gap-1.5">
            <input type="number" id="p2pBidInput_${auc.id}" value="${minNext}" min="${minNext}" class="tap-btn flex-1 bg-bank-surface border border-bank-gold/60 rounded-xl px-2.5 text-xs font-mono font-bold text-bank-gold focus:outline-none">
            <button type="button" onclick="placeBidOnP2PAuction('${auc.id}', this)" class="tap-btn px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-xs uppercase shadow-md">
              🔨 Ставка
            </button>
          </div>
        ` : `<div class="text-center py-1.5 rounded-xl bg-bank-surface border border-bank-border text-[10px] font-mono text-emerald-400">Это ваш актив на торгах</div>`}
      </div>
    `;
  }).join('');
}

export function renderP2PAndCourtStatusOnDashboard(u) {
  const box = document.getElementById('p2pAndCourtStatusBox');
  const offersEl = document.getElementById('incomingP2POffersList');
  const courtEl = document.getElementById('activeCourtTransfersList');
  if (!box || !offersEl || !courtEl || !u || !Core) return;

  const uLow = normalizeLogin(u.username);
  const myIncomingOffers = Object.values(Core.appData.p2pOffers || {}).filter(o => o && o.status === 'pending' && normalizeLogin(o.seller) === uLow);
  const myCourtItems = Object.values(Core.appData.courtTransfers || {}).filter(c => c && c.status === 'in_court' && (normalizeLogin(c.buyer) === uLow || normalizeLogin(c.seller) === uLow));

  if (myIncomingOffers.length === 0 && myCourtItems.length === 0) {
    box.classList.add('hidden');
    return;
  }

  box.classList.remove('hidden');
  const now = Core.getServerTime();

  offersEl.innerHTML = myIncomingOffers.map(o => `
    <div class="p-3 rounded-2xl bg-bank-darkest border border-emerald-500/60 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div>
        <span class="px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-mono text-[9px] uppercase">Входящее P2P-предложение</span>
        <div class="font-bold text-white mt-0.5">@${escapeHtml(o.buyer)} предлагает купить «${escapeHtml(o.title)}» (Ур.${o.level}) за <b class="text-bank-gold">${formatBaity(o.offerPrice)}</b></div>
      </div>
      <div class="flex gap-1.5">
        <button onclick="respondToP2POffer('${o.id}', true, this)" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-emerald-950 font-royal font-black text-[10px] uppercase">✅ Согласиться</button>
        <button onclick="respondToP2POffer('${o.id}', false, this)" class="px-3 py-1.5 rounded-xl bg-rose-900 text-white font-royal font-bold text-[10px] uppercase">✕ Отказаться</button>
      </div>
    </div>
  `).join('');

  courtEl.innerHTML = myCourtItems.map(c => {
    const leftMs = Math.max(0, Number(c.endsAtMs || 0) - now);
    return `
      <div class="p-3 rounded-2xl bg-amber-950/30 border border-amber-400/60 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <span class="px-2 py-0.5 rounded bg-amber-500 text-black font-royal font-black text-[9px] uppercase">⚖️ Переоформление в суде</span>
          <div class="font-bold text-white mt-0.5">«${escapeHtml(c.title)}» (Ур.${c.level}, сост. ${c.condition}%) • От @${escapeHtml(c.seller)} к @${escapeHtml(c.buyer)}</div>
        </div>
        <span class="px-3 py-1 rounded-xl bg-black border border-bank-gold text-bank-gold font-mono font-black text-xs">${formatCountdownHMS(leftMs)}</span>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------------------
// 6. РЕНДЕР ПРОМЫСЛОВ (/earn) И НОВОЙ НАЛОГОВОЙ ПАЛАТЫ (72 ЧАСА + РАСПИСКА)
// -------------------------------------------------------------------------
// v9.1.2: Единый рендер карточек «Императорских поручений» (и на вкладке «Доход», и в модалке трека)
function buildUnifiedImperialQuestCardsHtml(q, realInfo) {
  const completedOthers = Object.entries(q.claimed || {}).filter(([k, v]) => k !== 'imperial_dynamic' && v).length;
  return DAILY_QUESTS_CATALOG.map(cfg => {
    const rawProg = cfg.dynamic
      ? Math.max(Number(q.progress[cfg.id] || 0), completedOthers)
      : Number(q.progress[cfg.id] || 0);
    const prog = Math.min(cfg.target, rawProg);
    const isDone = prog >= cfg.target;
    const isClaimed = !!q.claimed[cfg.id];
    const reward = getImperialQuestRewardBaity(cfg, realInfo, q.streakMultiplier);
    return `
      <div class="p-3 rounded-2xl bg-bank-darkest border ${isClaimed ? 'border-emerald-500/40 opacity-80' : isDone ? 'border-bank-gold shadow-[0_0_15px_rgba(230,200,117,0.2)]' : 'border-bank-border'} flex flex-col justify-between gap-2">
        <div class="flex items-start gap-2">
          <div class="w-8 h-8 rounded-xl bg-bank-surface border border-bank-gold/40 text-bank-gold flex items-center justify-center flex-shrink-0">
            <i class="fa-solid ${sanitizeFaIcon(cfg.icon)} text-xs"></i>
          </div>
          <div class="min-w-0">
            <div class="text-xs font-royal font-bold text-white truncate">${escapeHtml(cfg.title)}${cfg.dynamic ? ' <span class="text-[9px] text-amber-300">★ Главная</span>' : ''}</div>
            <p class="text-[10px] text-emerald-400/75 leading-snug">${escapeHtml(cfg.desc)}</p>
          </div>
        </div>
        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[9px] font-mono">
            <span class="text-emerald-300">Прогресс: ${prog}/${cfg.target}</span>
            <span class="text-bank-gold font-bold">+${formatBaity(reward)} • +${cfg.rewardPrestige} ★</span>
          </div>
          ${isClaimed
            ? `<button disabled class="w-full py-1.5 bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 font-royal font-bold rounded-xl text-[10px] uppercase cursor-default">✓ Получено сегодня</button>`
            : isDone
              ? `<button type="button" onclick="claimDailyQuestReward('${cfg.id}', this)" class="tap-btn w-full py-1.5 bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black rounded-xl text-[10px] uppercase shadow-md hover:brightness-110 transition-all">Забрать награду</button>`
              : `<button disabled class="w-full py-1.5 bg-bank-surface border border-bank-border text-emerald-400/60 font-royal font-bold rounded-xl text-[10px] uppercase cursor-default">В процессе (${prog}/${cfg.target})</button>`
          }
        </div>
      </div>
    `;
  }).join('');
}

function renderDailyQuestsCard(u, now) {
  const container = document.getElementById('dailyQuestsContainer');
  const streakBadge = document.getElementById('dailyQuestStreakBadge');
  const poolBadge = document.getElementById('dailyQuestPoolInfoBadge');
  if (!container) return;
  const q = normalizeUserDailyQuests(u, now);
  const iqCfg = Core.appData?.settings?.imperialQuests || DEFAULT_SETTINGS.imperialQuests;
  const incBr = calculateUserHourlyIncomeBreakdown(u, Core.appData, now);
  const realInfo = calculateRealAverageDailyIncome(u, incBr, iqCfg);
  const currentTrackDay = Math.max(1, Number(q.nextTrackDay || q.trackDay || 1));
  if (streakBadge) {
    streakBadge.innerText = `🔥 Серия: День ${currentTrackDay} (x${Math.min(1.25, Math.max(1, q.streakMultiplier)).toFixed(2)})`;
  }
  if (poolBadge) {
    poolBadge.innerText = `База (24ч / баланс): ${formatBaity(realInfo.avgDailyRealIncome || 0)} • Пул 5 поручений (~${Number(realInfo.dailyPoolPct ?? 12)}%): ${formatBaity(realInfo.dailyQuestPool || 0)}`;
  }
  container.innerHTML = buildUnifiedImperialQuestCardsHtml(q, realInfo);
}

function renderTreasuryDepositsCard(u, now) {
  const listEl = document.getElementById('treasuryDepositsList');
  const countBadge = document.getElementById('treasuryDepositsCountBadge');
  if (!listEl) return;
  const entries = Object.values(u.treasuryDeposits || {}).sort((a, b) => Number(a.maturesAtMs || 0) - Number(b.maturesAtMs || 0));
  if (countBadge) countBadge.innerText = `${entries.length} / ${MAX_USER_TREASURY_DEPOSITS} вкл.`;
  if (entries.length === 0) {
    listEl.innerHTML = `<div class="p-3 rounded-2xl bg-bank-darkest/70 border border-bank-border/60 text-center text-[11px] text-emerald-400/65">Активных вкладов нет. Откройте депозит на 1ч, 6ч или 24ч под фиксированный процент!</div>`;
    return;
  }
  listEl.innerHTML = entries.map(dep => {
    const st = calculateTreasuryDepositStatus(dep, now);
    return `
      <div class="p-2.5 sm:p-3 rounded-2xl bg-bank-darkest border ${st.isMatured ? 'border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'border-bank-border'} flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="font-royal font-bold text-xs text-white">Вклад ${formatBaity(st.principal)} <span class="text-emerald-400 font-mono text-[10px]">(+${dep.ratePct}% за ${dep.termHours}ч)</span></span>
            <span data-dep-timer="${escapeJsAttr(dep.id)}" class="text-[10px] font-mono ${st.isMatured ? 'text-emerald-300 font-bold' : 'text-bank-gold'}">${st.isMatured ? '✅ Готов к выдаче' : formatCountdownHMS(st.remainingMs)}</span>
          </div>
          <div class="h-1.5 w-full bg-black rounded-full overflow-hidden">
            <div class="h-full ${st.isMatured ? 'bg-emerald-400' : 'bg-gradient-to-r from-emerald-500 to-bank-gold'}" style="width: ${st.progressPct}%"></div>
          </div>
          <div class="text-[9px] font-mono text-emerald-400/75">К возврату по сроку: <b class="text-bank-gold">${formatBaity(st.totalReturn)}</b> (процент: +${formatBaity(st.interestAmt)})</div>
        </div>
        <button type="button" onclick="withdrawTreasuryDeposit('${escapeJsAttr(dep.id)}', this)" class="tap-btn px-3 py-1.5 rounded-xl font-royal font-bold text-[10px] uppercase whitespace-nowrap ${st.isMatured ? 'bg-gradient-to-r from-emerald-400 to-emerald-600 text-emerald-950 shadow-md' : 'bg-bank-surface border border-bank-border text-amber-300 hover:border-amber-400'}">
          ${st.isMatured ? `Забрать ${formatBaity(st.totalReturn)}` : 'Снять досрочно (0%)'}
        </button>
      </div>
    `;
  }).join('');
}

export function renderEarnAndLoansView() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const balEl = document.getElementById('earnUserBalanceLabel');
  if (balEl) balEl.innerText = formatBaity(u.balance || 0);

  renderBusinessesCatalog();
  updateRealtimeBusinessAndHackCounters();

  const now = Core.getServerTime();
  renderDailyQuestsCard(u, now);
  updateV85EconomyBadges();
  renderTreasuryDepositsCard(u, now);
  const taxDecl = calculateUserTaxDeclaration(u, Core.appData.loans, Core.appData.settings, now, Core.state.isDemoMode);

  const taxMini = document.getElementById('userTaxSummaryMiniBadge');
  if (taxMini) {
    taxMini.innerText = taxDecl.dailyBill.totalTax > 0
      ? `Таймер 72ч: ${formatCountdownHMS(taxDecl.timeLeftMs)}`
      : 'Налог: 0 ฿';
  }

  const box = document.getElementById('citizenLoansContainer');
  if (!box) return;

  // Формируем интерактивную карточку Налоговой Декларации (72ч) + Список Расписок с оплатой по частям
  let html = '';

  if (taxDecl.dailyBill.totalTax > 0) {
    const canPayFull = (u.balance || 0) >= taxDecl.accumulatedTax;
    html += `
      <div class="p-3 rounded-2xl bg-bank-darkest border-2 ${taxDecl.isOverdue72h ? 'border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.35)]' : 'border-bank-gold/60'} space-y-2">
        <div class="flex items-center justify-between text-[10px] font-mono">
          <span class="${taxDecl.isOverdue72h ? 'text-rose-400 font-black animate-pulse' : 'text-emerald-300'}">
            ${taxDecl.isOverdue72h ? '❄️ ПРОСРОЧЕНО (>72ч) • ДОХОД ЗАМОРОЖЕН' : '⏳ Срок подачи декларации (72ч):'}
          </span>
          <span id="earnTaxCountdownTimer" class="px-2 py-0.5 rounded bg-black border border-bank-gold/50 text-bank-gold font-bold">
            ${formatCountdownHMS(taxDecl.timeLeftMs)}
          </span>
        </div>

        <div class="flex items-baseline justify-between pt-0.5">
          <span class="text-[11px] text-emerald-200">Накопленный налог к уплате:</span>
          <span id="earnAccumulatedTaxVal" class="font-royal font-black text-sm sm:text-base text-bank-gold">${formatBaity(taxDecl.accumulatedTax)}</span>
        </div>
        <div class="text-[9px] text-emerald-400/75 font-mono">
          Суточная ставка: ${formatBaity(taxDecl.dailyBill.totalTax)}/сут (Бизнес: ${formatBaity(taxDecl.dailyBill.bizTax)}, Недвиж: ${formatBaity(taxDecl.dailyBill.reTax)}, Гараж: ${formatBaity(taxDecl.dailyBill.garageRent)})
        </div>

        <div class="grid grid-cols-1 gap-1.5 pt-1">
          <button type="button" onclick="submitManualTaxDeclaration(this)" class="tap-btn w-full py-2 px-3 rounded-xl font-royal font-black text-[10px] sm:text-xs uppercase shadow-md transition-all ${canPayFull ? 'bg-gradient-to-r from-emerald-400 to-emerald-600 text-emerald-950 hover:brightness-110' : 'bg-bank-surface border border-bank-border text-emerald-300/70'}">
            📜 Отправить в закон и оплатить (${formatBaity(taxDecl.accumulatedTax)})
          </button>
          <button type="button" onclick="issueTaxPromissoryNote72h(this)" class="tap-btn w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:brightness-110 text-black font-royal font-black text-[10px] sm:text-xs uppercase shadow-md transition-all">
            ✍️ Выписать долговую расписку (Разморозить + платить в ${TAX_NOTE_INSTALLMENTS_COUNT} части)
          </button>
        </div>
      </div>
    `;
  } else {
    html += `
      <div class="p-3 rounded-2xl bg-bank-darkest/80 border border-emerald-500/30 text-center text-xs text-emerald-300">
        <i class="fa-solid fa-shield-check text-bank-gold mr-1"></i> Налогооблагаемого земного имущества пока нет (0 ฿)
      </div>
    `;
  }

  // Вывод активных расписок с возможностью выплаты по частям (долям)
  taxDecl.activeTaxPromissoryNotes.forEach(note => {
    const totalParts = Number(note.installmentsTotal || TAX_NOTE_INSTALLMENTS_COUNT);
    const paidParts = Number(note.installmentsPaid || 0);
    const leftParts = Math.max(1, totalParts - paidParts);
    const partAmt = Math.max(1, Math.ceil(Number(note.remainingAmount || note.totalRepay || 0) / leftParts));
    const remAmt = Math.max(1, Number(note.remainingAmount || note.totalRepay || 0));
    const dueLeftMs = Math.max(0, Number(note.dueAtMs || (now + 72 * 3600000)) - now);

    html += `
      <div class="p-3 rounded-2xl bg-amber-950/30 border border-amber-400/70 space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <span class="font-royal font-bold text-amber-300 text-[11px]">✍️ Расписка (${paidParts}/${totalParts} частей оплачено)</span>
          <span class="text-[9px] font-mono text-emerald-300">Срок: ${formatCountdownHMS(dueLeftMs)}</span>
        </div>
        <div class="flex justify-between text-[11px]">
          <span class="text-emerald-200">Остаток долга:</span>
          <span class="font-mono font-black text-bank-gold">${formatBaity(remAmt)}</span>
        </div>
        <div class="h-1.5 w-full bg-black rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-emerald-400 to-bank-gold" style="width: ${Math.round((paidParts / totalParts) * 100)}%"></div>
        </div>
        <div class="grid grid-cols-2 gap-1.5 pt-0.5">
          <button type="button" onclick="payTaxNoteInstallmentPart('${note.id}', false, this)" class="py-1.5 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-emerald-950 font-royal font-black text-[10px] uppercase">
            Часть 1/${leftParts} (${formatBaity(partAmt)})
          </button>
          <button type="button" onclick="payTaxNoteInstallmentPart('${note.id}', true, this)" class="py-1.5 px-2 rounded-xl bg-bank-gold hover:bg-yellow-500 text-black font-royal font-black text-[10px] uppercase">
            Весь остаток (${formatBaity(remAmt)})
          </button>
        </div>
      </div>
    `;
  });

  // Прочие государственные ссуды/кредиты
  taxDecl.otherActiveLoans.forEach(l => {
    html += `
      <div class="p-2.5 rounded-2xl bg-bank-darkest border border-amber-500/50 flex items-center justify-between gap-2">
        <div class="text-xs">
          <div class="font-bold text-white">${escapeHtml(l.reason)}</div>
          <div class="text-[10px] text-emerald-400/70 font-mono">К погашению: <b class="text-bank-gold">${formatBaity(l.totalRepay)}</b></div>
        </div>
        <button onclick="repayStateLoan('${l.id}', this)" class="px-3 py-1 rounded-xl bg-bank-gold text-black font-royal font-bold text-[10px] uppercase">Погасить</button>
      </div>
    `;
  });

  box.innerHTML = html;
}

export function renderBusinessesCatalog() {
  const grid = document.getElementById('businessesCatalogGrid');
  if (!grid || !Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  Core.checkAndFinalizeCompletedUpgrades(u);
  const slots = getUserBusinessSlotsEntries(u, Core.appData.settings);
  const calc = calculateUserPendingBusinessRevenue(u, Core.appData.loans, Core.appData.settings, Core.getServerTime(), Core.state.isDemoMode);
  const mult = Number(Core.appData.settings?.business?.globalMultiplier || 1);
  const ev = Core.appData.settings?.activeEvent;
  const isGoldRush = ev && ev.active && ev.type === 'gold_rush';
  const taxPct = Core.getEffectiveTaxPercent();

  const tLbl2 = document.getElementById('earnTaxPercentLabel2');
  if (tLbl2) tLbl2.innerText = String(taxPct);

  const freezeBadge = document.getElementById('bizDebtFreezeBadge');
  if (freezeBadge) {
    freezeBadge.classList.toggle('hidden', !calc.isFrozenByDebt);
    if (calc.isFrozenByDebt) {
      freezeBadge.innerText = '❄️ ДОХОД ЗАМОРОЖЕН (ПРОСРОЧЕНА ДЕКЛАРАЦИЯ 72Ч — ОПЛАТИТЕ ИЛИ ВЫПИШИТЕ РАСПИСКУ!)';
    }
  }

  const effectiveSlots = Core.countUserEffectiveBusinessSlots ? Core.countUserEffectiveBusinessSlots(u) : calc.ownedCount;
  const reservedSlots = Math.max(0, effectiveSlots - calc.ownedCount);
  const freeSlots = Math.max(0, MAX_USER_BUSINESSES - effectiveSlots);

  const slotsBadge = document.getElementById('earnOwnedSlotsBadge');
  const countText = document.getElementById('myActiveBizCountText');
  if (slotsBadge) {
    slotsBadge.innerText = `${effectiveSlots} / ${MAX_USER_BUSINESSES}`;
    slotsBadge.title = reservedSlots > 0
      ? `Активных: ${calc.ownedCount}, на аукционе/в суде: ${reservedSlots}`
      : `Активных предприятий: ${calc.ownedCount}`;
  }
  if (countText) {
    countText.innerText = reservedSlots > 0 ? `${calc.ownedCount} (+${reservedSlots} торги)` : String(calc.ownedCount);
  }

  const multBadge = document.getElementById('bizGlobalMultiplierBadge');
  if (multBadge) {
    const showMult = mult > 1 || isGoldRush;
    multBadge.classList.toggle('hidden', !showMult);
    multBadge.innerText = isGoldRush ? `🔥 ЗОЛОТАЯ ЛИХОРАДКА (+50% ДОХОД)` : `🔥 ИВЕНТ x${mult} ДОХОД`;
  }

  const openModalBtn = document.getElementById('openNewBusinessModalBtn');
  if (openModalBtn) {
    if (freeSlots <= 0) {
      openModalBtn.disabled = true;
      openModalBtn.classList.add('opacity-60', 'cursor-not-allowed');
      openModalBtn.innerHTML = reservedSlots > 0
        ? `<i class="fa-solid fa-gavel"></i> Лимит ${MAX_USER_BUSINESSES}/${MAX_USER_BUSINESSES} (${reservedSlots} торги)`
        : `<i class="fa-solid fa-lock"></i> Лимит ${MAX_USER_BUSINESSES}/${MAX_USER_BUSINESSES}`;
    } else {
      openModalBtn.disabled = false;
      openModalBtn.classList.remove('opacity-60', 'cursor-not-allowed');
      openModalBtn.innerHTML = `<i class="fa-solid fa-plus-circle"></i> Открыть (${freeSlots} св.)`;
    }
  }

  if (slots.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full p-6 rounded-3xl bg-bank-surface/90 border-2 border-dashed border-bank-gold/50 text-center space-y-3">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-bank-darkest border border-bank-gold flex items-center justify-center text-bank-gold text-xl shadow-lg">
          <i class="fa-solid fa-industry"></i>
        </div>
        <div>
          <h4 class="font-royal text-sm sm:text-lg font-bold text-white">У вас пока нет действующих предприятий</h4>
          <p class="text-xs text-emerald-400/80 max-w-md mx-auto mt-1">Откройте своё первое предприятие в Реестре Корпораций (до 10 слотов) или купите готовый бизнес на 24ч Аукционе!</p>
        </div>
        <button onclick="openNewBusinessRegistryModal()" class="tap-btn px-5 py-2.5 bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black rounded-2xl text-xs uppercase shadow-xl">
          <i class="fa-solid fa-plus mr-1"></i> Открыть предприятие (от 150 ฿)
        </button>
      </div>
    `;
    return;
  }

  const cardsHtml = slots.map(({ slotKey, cfg, data }, idx) => {
    const lvl = Number(data.level || 1);
    const isMaxLevel = lvl >= MAX_BUSINESS_LEVEL;
    const isBurnedOut = Boolean(data.burnedOut);
    const nextCost = getBusinessUpgradeCost(cfg, lvl);
    const info = calc.perSlot[slotKey] || { earned: 0, hourly: 0, condition: 100, isWornOut: false, isBurnedOut: false, repairCost: 0, fillPct: 0, isFull: false, isUpgrading: false, upgLeftMs: 0, upgPct: 0 };
    const curHourly = info.hourly;
    const nextHourly = getBusinessHourlyIncome(cfg, lvl + 1, 100, Core.appData.settings, data);
    const nextDurationMs = getBusinessUpgradeDurationMs(lvl, data);
    const canAfford = (u.balance || 0) >= nextCost;
    const acc = getIndustryAccent(cfg.id);
    const pendingBranch = !isBurnedOut ? getNextPendingBranchMilestone(data) : null;
    const branchEval = evaluateBusinessBranches(cfg.id, data.branches);
    const pickedCount = branchEval.pickedCount || 0;

    const condColor = info.condition < 50 ? 'text-rose-400' : (info.condition < 80 ? 'text-amber-300' : 'text-emerald-300');
    const condBarColor = info.condition < 50 ? 'bg-rose-500' : (info.condition < 80 ? 'bg-amber-400' : 'bg-emerald-400');

    let bottomActionHtml = '';
    if (isBurnedOut) {
      const bailout = Number(data.bailoutCost || Math.max(1000, Math.round(calculateTotalBusinessInvestment(cfg, lvl) * 1.85)));
      bottomActionHtml = `
        <div class="p-2.5 rounded-2xl bg-rose-950/60 border border-rose-500/60 space-y-2">
          <div class="flex items-center justify-between text-[11px] font-bold text-rose-200">
            <span>🔥 ПРЕДПРИЯТИЕ СГОРЕЛО</span>
            <button type="button" onclick="openBusinessBurnoutModal('${slotKey}')" class="underline text-[10px] text-rose-300">Детали</button>
          </div>
          <div class="grid grid-cols-2 gap-1.5">
            <button type="button" onclick="recoverBurnedOutBusinessSlot('${slotKey}', this)" class="tap-btn py-1.5 px-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-[10px] truncate">💸 Выкуп ${formatBaity(bailout)}</button>
            <button type="button" onclick="closeBurnedOutBusinessSlot('${slotKey}', this)" class="tap-btn py-1.5 px-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-[10px]">🗑️ Закрыть</button>
          </div>
        </div>
      `;
    } else {
      const branchBtnHtml = pendingBranch ? `
        <button type="button" onclick="openBusinessBranchModal('${slotKey}', ${pendingBranch.milestone}, ${pendingBranch.index})" class="tap-btn w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500/25 to-bank-gold/25 hover:brightness-110 border border-bank-gold/60 text-bank-gold font-extrabold text-[11px] flex items-center justify-between">
          <span>🌿 Выбрать ветку Ур. ${pendingBranch.milestone}</span>
          <i class="fa-solid fa-arrow-right"></i>
        </button>
      ` : '';

      const repairBtnHtml = info.condition < 100
        ? `<button type="button" onclick="repairBusinessSlotCondition('${slotKey}', this)" class="tap-btn py-1.5 px-2 rounded-xl ${info.isWornOut ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white font-black' : 'bg-bank-darkest hover:bg-bank-card border border-bank-gold/45 text-bank-gold font-bold'} text-[10px] flex items-center justify-between gap-1 min-w-0">
            <span class="truncate">🔧 ТО</span>
            <span class="font-mono flex-shrink-0">${formatBaity(info.repairCost)}</span>
          </button>`
        : `<div class="py-1.5 px-2 rounded-xl bg-bank-darkest/60 border border-emerald-500/25 text-emerald-300/75 font-mono text-[10px] text-center">✓ ТО 100%</div>`;

      let rightBtnHtml = '';
      if (isMaxLevel && !info.isUpgrading) {
        rightBtnHtml = `<div class="py-1.5 px-2 rounded-xl bg-amber-500/20 border border-bank-gold/60 text-bank-gold font-bold text-[10px] text-center truncate">👑 МАКС ${lvl}/${MAX_BUSINESS_LEVEL}</div>`;
      } else if (info.isUpgrading) {
        rightBtnHtml = `
          <div class="py-1 px-2 rounded-xl bg-amber-950/50 border border-amber-400/60 flex flex-col justify-center">
            <div class="flex items-center justify-between text-[9px] font-mono">
              <span class="text-amber-300 font-bold"><i class="fa-solid fa-gears fa-spin"></i> Ур.${lvl + 1}</span>
              <span id="bizUpgTimer-${slotKey}" class="text-white font-black">${formatCountdownHMS(info.upgLeftMs)}</span>
            </div>
            <div class="h-1 w-full bg-black rounded-full overflow-hidden mt-0.5">
              <div id="bizUpgBar-${slotKey}" class="h-full bg-gradient-to-r from-amber-500 to-yellow-400" style="width: ${info.upgPct.toFixed(1)}%"></div>
            </div>
          </div>
        `;
      } else {
        rightBtnHtml = `
          <button type="button" onclick="upgradeBusinessSlot('${slotKey}', this)" class="tap-btn py-1.5 px-2 rounded-xl font-extrabold text-[10px] flex items-center justify-between gap-1 min-w-0 ${canAfford ? 'bg-gradient-to-r from-bank-gold to-yellow-600 text-black shadow-sm' : 'bg-bank-darkest border border-bank-border text-emerald-400/65'}" title="Время модернизации: ${formatDurationHuman(nextDurationMs)}">
            <span class="truncate">⬆ Ур.${lvl + 1}</span>
            <span class="font-mono font-black flex-shrink-0">${formatBaity(nextCost)}</span>
          </button>
        `;
      }

      bottomActionHtml = `
        ${branchBtnHtml}
        <div class="grid grid-cols-2 gap-1.5">${repairBtnHtml}${rightBtnHtml}</div>
      `;
    }

    return `
      <div class="rm-biz-card overflow-hidden !p-0 ${isBurnedOut || calc.isFrozenByDebt || info.isWornOut ? 'border-rose-500/80' : ''}" style="--ind-c1:${acc.c1};--ind-c2:${acc.c2};--ind-bg:${acc.bg};--ind-sheen:${acc.sheen};">
        <div class="mb-ind-head px-3.5 pt-3 pb-2.5">
          <div class="mb-ind-bar"></div>
          <div class="flex items-start justify-between gap-2 relative z-10">
            <div class="flex items-center gap-2.5 min-w-0">
              <div onclick="openBusinessInspectorModal('${slotKey}')" class="w-9 h-9 rounded-xl cursor-pointer flex items-center justify-center text-sm flex-shrink-0 border" style="background:rgba(0,0,0,0.42);border-color:${acc.c1}66;color:${acc.c2};">
                <i class="fa-solid ${sanitizeFaIcon(cfg.icon)}"></i>
              </div>
              <div class="min-w-0">
                <h4 class="font-extrabold text-sm text-white truncate leading-tight">${escapeHtml(cfg.name)}</h4>
                <div class="flex items-center gap-1 flex-wrap mt-0.5">
                  <span class="text-[10px] font-semibold text-white/70">#${idx + 1}</span>
                  <span class="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold border" style="background:rgba(0,0,0,0.45);border-color:${acc.c1}66;color:${acc.c2};">Ур.${lvl}/${MAX_BUSINESS_LEVEL}</span>
                  ${pickedCount > 0 && !isBurnedOut ? `<span class="px-1.5 py-0.5 rounded-full bg-black/45 border border-white/15 text-[9px] font-mono text-white/85">🌿 ${pickedCount}/4</span>` : ''}
                  ${branchEval.synergyLabel && !isBurnedOut ? `<span class="px-1.5 py-0.5 rounded-full bg-bank-gold/20 border border-bank-gold/45 text-[9px] font-bold text-bank-gold truncate max-w-[120px]">${escapeHtml(branchEval.synergyLabel)}</span>` : ''}
                  ${calc.isFrozenByDebt ? `<span class="px-1.5 py-0.5 rounded-full bg-rose-700 text-[9px] font-bold text-white">❄️ Налог</span>` : (info.isWornOut && !isBurnedOut ? `<span class="px-1.5 py-0.5 rounded-full bg-rose-950 border border-rose-500 text-[9px] font-bold text-rose-300">⚠️ Износ</span>` : '')}
                </div>
              </div>
            </div>
            <div class="flex items-center gap-1 flex-shrink-0">
              ${!isBurnedOut ? `<button onclick="openCreateP2PAuctionModal('business|${slotKey}')" class="w-7 h-7 rounded-full bg-black/40 hover:bg-black/60 border border-white/15 text-bank-gold flex items-center justify-center text-[11px]" title="На 24ч Аукцион"><i class="fa-solid fa-gavel"></i></button>` : ''}
              <button onclick="openBusinessInspectorModal('${slotKey}')" class="w-7 h-7 rounded-full bg-black/40 hover:bg-black/60 border border-white/15 text-white/85 flex items-center justify-center text-[11px]" title="Инспектор"><i class="fa-solid fa-chevron-right"></i></button>
            </div>
          </div>
        </div>

        <div class="p-3 space-y-2">
          <div class="flex items-baseline justify-between gap-2">
            <div class="text-base sm:text-lg font-extrabold rm-num ${isBurnedOut || calc.isFrozenByDebt || info.isWornOut ? 'text-rose-300' : 'text-white'}">+${formatBaity(curHourly)}<span class="text-[11px] font-semibold text-emerald-400/75">/ч</span></div>
            ${!isMaxLevel && !isBurnedOut ? `<div class="text-[10px] font-mono text-bank-gold/90">Ур.${lvl + 1}: +${formatBaity(nextHourly)}/ч</div>` : ''}
          </div>

          <div class="p-2.5 rounded-xl bg-bank-darkest/85 border border-bank-border/45 space-y-1.5">
            <div class="space-y-0.5">
              <div class="flex items-center justify-between text-[10px]">
                <span class="text-emerald-300/75">Касса</span>
                <span id="bizAccText-${slotKey}" class="font-mono text-bank-gold font-bold">${formatBaity(info.earned, { decimals: 2 })}</span>
              </div>
              <div class="h-1 w-full bg-black/70 rounded-full overflow-hidden">
                <div id="bizFillBar-${slotKey}" class="h-full bg-gradient-to-r from-emerald-500 to-bank-gold" style="width: ${info.fillPct.toFixed(1)}%"></div>
              </div>
            </div>
            <div class="space-y-0.5">
              <div class="flex items-center justify-between text-[10px] font-mono">
                <span class="text-emerald-400/75">Снабжение</span>
                <span id="bizCondText-${slotKey}" class="font-bold ${condColor}">${info.condition}%</span>
              </div>
              <div class="h-1 w-full bg-black/70 rounded-full overflow-hidden">
                <div id="bizCondBar-${slotKey}" class="h-full ${condBarColor} transition-all" style="width: ${info.condition}%"></div>
              </div>
            </div>
          </div>

          ${bottomActionHtml}
        </div>
      </div>
    `;
  }).join('');

  const addMoreCard = freeSlots > 0 ? `
    <div onclick="openNewBusinessRegistryModal()" class="cursor-pointer p-4 rounded-3xl bg-bank-darkest/70 hover:bg-bank-card/70 border-2 border-dashed border-bank-gold/50 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[160px] transition-all">
      <div class="w-10 h-10 rounded-2xl bg-bank-surface border border-bank-gold/50 text-bank-gold flex items-center justify-center text-lg"><i class="fa-solid fa-plus"></i></div>
      <div class="font-royal font-black text-xs text-bank-gold uppercase">Открыть предприятие</div>
      <div class="text-[10px] text-emerald-400/80 font-mono">Свободно: ${freeSlots} из ${MAX_USER_BUSINESSES}${reservedSlots > 0 ? ` • На торгах: ${reservedSlots}` : ''}</div>
    </div>
  ` : (reservedSlots > 0 ? `
    <div class="p-4 rounded-3xl bg-bank-darkest/60 border border-bank-border flex flex-col items-center justify-center text-center space-y-1.5 min-h-[160px]">
      <div class="w-10 h-10 rounded-2xl bg-bank-surface border border-amber-400/40 text-amber-300 flex items-center justify-center text-base"><i class="fa-solid fa-gavel"></i></div>
      <div class="font-royal font-bold text-xs text-amber-300 uppercase">Все ${MAX_USER_BUSINESSES} слотов заняты</div>
      <div class="text-[10px] text-emerald-300/80 font-mono">Активных: ${calc.ownedCount} • На аукционе/в суде: ${reservedSlots}</div>
    </div>
  ` : '');

  grid.innerHTML = cardsHtml + addMoreCard;
}

export function updateRealtimeBusinessAndHackCounters() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  Core.checkAndFinalizeCompletedUpgrades(u);
  const now = Core.getServerTime();
  const calc = calculateUserPendingBusinessRevenue(u, Core.appData.loans, Core.appData.settings, now, Core.state.isDemoMode);
  const taxPct = Core.getEffectiveTaxPercent();
  const rawFloor = calc.totalRaw;
  const taxAmt = Math.floor(rawFloor * (taxPct / 100));
  const netAmt = Math.max(0, Math.floor(rawFloor) - taxAmt);

  const dashQuick = document.getElementById('dashBusinessQuickStatus');
  if (dashQuick) {
    dashQuick.innerText = calc.isFrozenByDebt ? '❄️ Доход заморожен!' : `Касса: ${formatBaity(Math.floor(rawFloor))}`;
  }

  // Живой таймер 72 часов для налоговой декларации
  const taxTimerEl = document.getElementById('earnTaxCountdownTimer');
  const taxAccEl = document.getElementById('earnAccumulatedTaxVal');
  if (taxTimerEl) taxTimerEl.innerText = formatCountdownHMS(calc.taxDecl.timeLeftMs);
  if (taxAccEl) taxAccEl.innerText = formatBaity(calc.taxDecl.accumulatedTax);

  if (Core.state.currentRoute === '/market' && Core.state.currentMarketSubTab === 'exchange') {
    const divPendingEl = document.getElementById('stockDividendsPendingVal');
    if (divPendingEl) {
      const divCalc = calculatePendingStockDividends(u, Core.appData.marketAssets, now);
      divPendingEl.innerText = formatBaity(divCalc.totalPending);
    }
  }
  if (Core.state.currentRoute === '/earn' && u.treasuryDeposits) {
    Object.values(u.treasuryDeposits).forEach(dep => {
      const el = document.querySelector(`[data-dep-timer="${dep.id}"]`);
      if (!el) return;
      const st = calculateTreasuryDepositStatus(dep, now);
      el.innerText = st.isMatured ? '✅ Готов к выдаче' : formatCountdownHMS(st.remainingMs);
    });
  }

  const reCalc = calculateUserRealEstateRent(u, Core.appData.settings, now, calc.isFrozenByDebt);
  const cosCalc = calculateUserCosmicRent(u, Core.appData.settings, now);
  const dashReQuick = document.getElementById('dashRealEstateQuickStatus');
  if (dashReQuick) {
    const combinedRent = Math.floor(reCalc.totalPending + cosCalc.totalPending);
    dashReQuick.innerText = (reCalc.totalHourly + cosCalc.totalHourly) > 0
      ? `Рента: ${formatBaity(combinedRent)}`
      : 'Аренда 5%/ч и Базы';
  }

  if (Core.state.currentRoute === '/market' && Core.state.currentMarketSubTab === 'realestate') {
    const reTotEl = document.getElementById('totalPendingRealEstateRent');
    const reHrEl = document.getElementById('totalRealEstateHourlyBadge');
    if (reTotEl) reTotEl.innerText = formatBaity(reCalc.totalPending, { decimals: 2 });
    if (reHrEl) reHrEl.innerText = `+${formatBaity(reCalc.totalHourly)} / час`;
    Object.entries(reCalc.perItem).forEach(([reId, info]) => {
      const timerEl = document.getElementById(`rePrepTimer-${reId}`);
      const earnedEl = document.getElementById(`reEarnedText-${reId}`);
      const barEl = document.getElementById(`reFillBar-${reId}`);
      if (info.state === 'preparing' && timerEl) timerEl.innerText = formatCountdownHMS(info.leftMs);
      else if (info.state === 'renting') {
        if (earnedEl) earnedEl.innerText = formatBaity(info.earned, { decimals: 2 });
        if (barEl) barEl.style.width = `${info.fillPct.toFixed(1)}%`;
      }
    });
  }

  if (Core.state.currentRoute === '/market' && Core.state.currentMarketSubTab === 'cosmos') {
    const cosTotEl = document.getElementById('totalPendingCosmicRent');
    const cosHrEl = document.getElementById('totalCosmicHourlyBadge');
    if (cosTotEl) cosTotEl.innerText = formatBaity(cosCalc.totalPending, { decimals: 2 });
    if (cosHrEl) cosHrEl.innerText = `+${formatBaity(cosCalc.totalHourly)} / час`;
    Object.entries(cosCalc.perItem).forEach(([cosId, info]) => {
      const earnedEl = document.getElementById(`cosEarnedText-${cosId}`);
      const barEl = document.getElementById(`cosFillBar-${cosId}`);
      if (earnedEl) earnedEl.innerText = formatBaity(info.earned, { decimals: 2 });
      if (barEl) barEl.style.width = `${info.fillPct.toFixed(1)}%`;
    });
  }

  if (Core.state.currentRoute === '/earn') {
    const totEl = document.getElementById('totalPendingBusinessProfit');
    const hrEl = document.getElementById('totalHourlyIncomeBadge');
    const netEl = document.getElementById('netPendingBusinessProfit');
    const taxEl = document.getElementById('taxPendingBusinessProfit');
    if (totEl) totEl.innerText = formatBaity(rawFloor, { decimals: 2 });
    if (hrEl) hrEl.innerText = calc.isFrozenByDebt ? '❄️ Заморожено (72ч налог)' : `+${formatBaity(calc.totalHourly)} / час`;
    if (netEl) netEl.innerText = formatBaity(netAmt);
    if (taxEl) taxEl.innerText = formatBaity(taxAmt);

    Object.entries(calc.perSlot).forEach(([slotKey, info]) => {
      const accEl = document.getElementById(`bizAccText-${slotKey}`);
      const barEl = document.getElementById(`bizFillBar-${slotKey}`);
      if (accEl) accEl.innerText = formatBaity(info.earned, { decimals: 2 });
      if (barEl) barEl.style.width = `${info.fillPct.toFixed(1)}%`;
      if (info.isUpgrading) {
        const tEl = document.getElementById(`bizUpgTimer-${slotKey}`);
        const bEl = document.getElementById(`bizUpgBar-${slotKey}`);
        if (tEl) tEl.innerText = formatCountdownHMS(info.upgLeftMs);
        if (bEl) bEl.style.width = `${info.upgPct.toFixed(1)}%`;
      }
    });
  }

  if (Core.state.currentRoute === '/club' && Core.state.currentCasinoGame === 'mining') {
    updateSpaceMiningLiveProgress(u);
  }

  const lastHack = Number(u.lastTerminalHack || 0);
  const diff = (lastHack + 24 * 3600 * 1000) - now;
  const dashTermTxt = document.getElementById('dashTerminalTimerText');
  if (diff <= 0) {
    if (dashTermTxt) dashTermTxt.innerText = 'Взлом шлюза!';
  } else {
    const h = String(Math.floor(diff / 3600000)).padStart(2, '0');
    const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
    const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
    if (dashTermTxt) dashTermTxt.innerText = `${h}:${m}:${s}`;
    const modalNotice = document.getElementById('hackCooldownNotice');
    if (modalNotice && !modalNotice.classList.contains('hidden')) modalNotice.innerText = `> Перезарядка шлюза: ${h}:${m}:${s}`;
  }
}

// -------------------------------------------------------------------------
// 7. КИБЕР-ПОЛИГОН (/club — САПЁР И ЗОЛОТО АСТЕРОИДОВ)
// -------------------------------------------------------------------------
export function renderCasinoClubView() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const cSet = Core.appData.settings?.casino || DEFAULT_SETTINGS.casino;
  const balEl = document.getElementById('clubUserBalanceDisplay');
  if (balEl) balEl.innerText = formatBaity(u.balance || 0);

  const dailyProfEl = document.getElementById('clubDailyProfitBadge');
  if (dailyProfEl) {
    const dailyVal = Core.getUserPolygonDailyEarned(u);
    dailyProfEl.innerText = `${formatBaity(dailyVal)} / ${formatBaity(POLYGON_DAILY_EARN_LIMIT)}`;
  }

  const boosters = u.polygonBoosters || {};
  const shCount = Number(boosters.shield || 0);
  const rdCount = Number(boosters.radar || 0);

  const elShC = document.getElementById('userBoosterShieldCount');
  const elRdC = document.getElementById('userBoosterRadarCount');
  if (elShC) elShC.innerText = `${shCount} шт`;
  if (elRdC) elRdC.innerText = `${rdCount} шт`;

  const shSt = document.getElementById('minesShieldStatusTxt');
  if (shSt) shSt.innerText = `в запасе: ${shCount}`;

  const radarBtn = document.getElementById('minesUseRadarBtn');
  if (radarBtn) {
    radarBtn.disabled = !Core.minesState.active || Core.minesState.busy || rdCount <= 0;
    radarBtn.innerText = `📡 Радар (${rdCount})`;
  }

  if (Core.minesState.active) return;

  const limText = document.getElementById('clubMinMaxBetText');
  const limBadge = document.getElementById('clubBetLimitsBadge');
  if (limText) limText.innerText = `${formatBaity(cSet.minBet || 10)} – ${formatBaity(cSet.maxBet || 50000)}`;
  if (limBadge) limBadge.innerText = `Мин: ${formatBaity(cSet.minBet || 10)} | Макс: ${formatBaity(cSet.maxBet || 50000)}`;

  const pSh = document.getElementById('boosterPriceShieldLbl');
  const pRd = document.getElementById('boosterPriceRadarLbl');
  if (pSh) pSh.innerText = String(cSet.shieldPrice || 150);
  if (pRd) pRd.innerText = String(cSet.radarPrice || 100);

  const maintBanner = document.getElementById('casinoMaintenanceBanner');
  const activeWrap = document.getElementById('casinoActiveContentWrap');
  if (maintBanner && activeWrap) {
    maintBanner.classList.toggle('hidden', !!cSet.enabled);
    activeWrap.classList.toggle('hidden', !cSet.enabled);
  }

  if (!Core.minesState.active) {
    renderMinesBoard();
  }
  renderSpaceMiningView();
}

export function renderMinesBoard(revealAll = false) {
  const grid = document.getElementById('minesGridContainer');
  if (!grid || !Core) return;
  const minesState = Core.minesState;
  const frag = document.createDocumentFragment();

  const revealedMinesArr = Array.isArray(minesState.revealedMines) ? minesState.revealedMines : [];
  for (let idx = 0; idx < 25; idx++) {
    const isRev = minesState.revealed.includes(idx);
    const isDefused = minesState.defusedMines.includes(idx);
    const isExploded = minesState.explodedMine === idx;
    const isPostGameMine = !minesState.active && (revealAll || revealedMinesArr.length > 0) && revealedMinesArr.includes(idx);
    const btn = document.createElement('button');
    btn.type = 'button';

    if (isExploded) {
      btn.className = 'w-full h-full rounded-xl bg-rose-900 border-2 border-rose-400 text-white flex items-center justify-center text-lg shadow-[0_0_18px_rgba(244,63,94,0.85)] animate-bounce';
      btn.innerHTML = '💥';
    } else if (isDefused) {
      btn.className = 'w-full h-full rounded-xl bg-amber-900/90 border-2 border-amber-400 text-amber-200 flex items-center justify-center text-lg shadow-[0_0_15px_rgba(251,191,36,0.7)]';
      btn.innerHTML = '🛡️';
    } else if (isRev) {
      btn.className = 'w-full h-full rounded-xl bg-emerald-900/90 border-2 border-emerald-400 text-bank-gold flex items-center justify-center text-lg shadow-[0_0_12px_rgba(16,185,129,0.5)]';
      btn.innerHTML = '💎';
    } else if (isPostGameMine) {
      btn.className = 'w-full h-full rounded-xl bg-rose-950/80 border border-rose-500/60 text-rose-300 flex items-center justify-center text-base opacity-90';
      btn.innerHTML = '💣';
    } else {
      btn.className = `w-full h-full rounded-xl bg-bank-darkest hover:bg-bank-card border ${minesState.active ? 'border-emerald-500/50 hover:border-bank-gold cursor-pointer' : 'border-bank-border opacity-75'} flex items-center justify-center text-emerald-500/40 text-xs font-mono transition-all active:scale-95`;
      btn.innerHTML = '<i class="fa-solid fa-cube"></i>';
      if (minesState.active) btn.onclick = () => Core.clickMinesTile(idx);
    }
    frag.appendChild(btn);
  }
  grid.innerHTML = '';
  grid.appendChild(frag);

  const safeOpenedCount = minesState.revealed.length;
  const multLbl = document.getElementById('minesCurrentMultLabel');
  const revLbl = document.getElementById('minesRevealedCountLabel');
  const shBadge = document.getElementById('minesActiveShieldBadge');
  const startBtn = document.getElementById('minesStartBtn');
  const cashBtn = document.getElementById('minesCashoutBtn');
  const radarBtn = document.getElementById('minesUseRadarBtn');

  if (multLbl) multLbl.innerText = `x${minesState.multiplier.toFixed(2)}`;
  if (revLbl) revLbl.innerText = String(safeOpenedCount);
  if (shBadge) {
    shBadge.innerText = minesState.hasShield ? '🛡️ ДА' : 'Нет';
    shBadge.className = minesState.hasShield ? 'text-amber-300 font-mono font-bold' : 'text-emerald-400/60 font-mono';
  }
  if (startBtn) startBtn.disabled = minesState.active || minesState.busy;

  const u = Core.state.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const radarCount = Number(u?.polygonBoosters?.radar || 0);
  if (radarBtn) {
    radarBtn.disabled = !minesState.active || minesState.busy || radarCount <= 0;
    radarBtn.innerText = `📡 Радар (${radarCount})`;
  }

  if (typeof window !== 'undefined' && typeof window.renderPolygonAchievementsStrip === 'function') window.renderPolygonAchievementsStrip();
  if (cashBtn) {
    const winAmt = Math.round(minesState.bet * minesState.multiplier);
    cashBtn.disabled = !minesState.active || safeOpenedCount === 0 || minesState.busy;
    cashBtn.innerText = minesState.active && safeOpenedCount > 0 ? `Забрать: ${formatBaity(winAmt)}` : 'Забрать: 0 ฿';
  }
}

export function renderSpaceMiningView() {
  const grid = document.getElementById('spaceMiningMissionsGrid');
  if (!grid || !Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const activeExp = u.spaceExpedition && u.spaceExpedition.active ? u.spaceExpedition : null;
  grid.innerHTML = SPACE_MINING_CATALOG.map(m => {
    const canAfford = (u.balance || 0) >= m.cost;
    const minReward = Math.round(m.cost * (1 + m.minReturnPct / 100));
    const maxReward = Math.round(m.cost * (1 + m.maxReturnPct / 100));

    return `
      <div class="p-3.5 sm:p-5 rounded-3xl bg-bank-darkest/95 border border-amber-500/40 hover:border-bank-gold flex flex-col justify-between space-y-2.5 shadow-xl transition-all">
        <div>
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <div class="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-amber-950 border border-bank-gold/60 text-bank-gold flex items-center justify-center text-base sm:text-xl shadow-md">
              <i class="fa-solid ${sanitizeFaIcon(m.icon)}"></i>
            </div>
            <span class="px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-400/50 text-emerald-300 font-mono text-[10px] font-bold">
              ⏱ ${m.durationMinutes} мин
            </span>
          </div>
          <h4 class="font-royal font-black text-xs sm:text-base text-white">${escapeHtml(m.title)}</h4>
          <p class="text-[10px] sm:text-[11px] text-emerald-300/80 mt-0.5">${escapeHtml(m.desc)}</p>
        </div>

        <div class="p-2.5 rounded-2xl bg-bank-surface/80 border border-bank-border space-y-1 text-xs">
          <div class="flex justify-between">
            <span class="text-emerald-400/75">Запуск:</span>
            <span class="font-mono font-bold text-white">${formatBaity(m.cost)}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-emerald-400/75">Выработка:</span>
            <span class="font-mono font-black text-bank-gold">${formatBaity(minReward)} – ${formatBaity(maxReward)}</span>
          </div>
        </div>

        <button onclick="startSpaceMiningExpedition('${m.id}', this)" ${activeExp ? 'disabled' : ''} class="tap-btn w-full py-2 rounded-2xl font-royal font-black text-xs uppercase shadow-lg transition-all ${activeExp ? 'bg-bank-surface text-emerald-500/50 opacity-50' : (canAfford ? 'bg-gradient-to-r from-bank-gold to-yellow-600 text-black hover:brightness-110' : 'bg-bank-surface border border-bank-border text-emerald-400/60')}">
          ${activeExp ? 'Флот в полёте' : `🚀 Отправить (${formatBaity(m.cost)})`}
        </button>
      </div>
    `;
  }).join('');

  updateSpaceMiningLiveProgress(u);
}

export function updateSpaceMiningLiveProgress(u) {
  const box = document.getElementById('activeSpaceExpeditionBox');
  const badge = document.getElementById('spaceMiningStatusBadge');
  if (!box || !u || !Core) return;

  const exp = u.spaceExpedition;
  if (!exp || !exp.active) {
    box.classList.add('hidden');
    if (badge) badge.innerText = 'Флот готов к старту';
    return;
  }

  box.classList.remove('hidden');
  const now = Core.getServerTime();
  const leftMs = Math.max(0, Number(exp.endsAt || 0) - now);
  const totalMs = Math.max(1, Number(exp.endsAt || 0) - Number(exp.startedAt || 0));
  const pct = Math.min(100, Math.max(0, ((now - Number(exp.startedAt || 0)) / totalMs) * 100));

  document.getElementById('activeSpaceExpTitle').innerText = exp.title || 'Космическая экспедиция';
  document.getElementById('activeSpaceExpCost').innerText = formatBaity(Number(exp.cost || 0));
  document.getElementById('activeSpaceExpReward').innerText = formatBaity(Number(exp.reward || 0));

  const countEl = document.getElementById('activeSpaceExpCountdown');
  const barEl = document.getElementById('activeSpaceExpProgressBar');
  const claimBtn = document.getElementById('claimSpaceMiningBtn');

  if (barEl) barEl.style.width = `${pct.toFixed(1)}%`;

  if (leftMs <= 0) {
    if (countEl) countEl.innerText = 'ГОТОВО!';
    if (badge) badge.innerText = '✨ Золото доставлено!';
    if (claimBtn) {
      claimBtn.disabled = false;
      claimBtn.innerHTML = `<i class="fa-solid fa-gem mr-1"></i> Забрать (+${formatBaity(Number(exp.reward || 0))})`;
    }
  } else {
    if (countEl) countEl.innerText = formatCountdownHMS(leftMs);
    if (badge) badge.innerText = `В полёте: ${formatCountdownHMS(leftMs)}`;
    if (claimBtn) {
      claimBtn.disabled = true;
      claimBtn.innerText = `⛏️ Добыча (${formatCountdownHMS(leftMs)})...`;
    }
  }
}

// -------------------------------------------------------------------------
// 8. БИРЖА АКЦИЙ (XY ГРАФИК) И БОЯРСКИЙ ТОРГЪ (8 ПАЛАТ)
// -------------------------------------------------------------------------
let marketHoverIndex = null;

export function renderMarketView() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const cashLbl = document.getElementById('marketUserCashLabel');
  const portLbl = document.getElementById('marketPortfolioTotalLabel');
  const portVal = calculateUserPortfolioValue(u, Core.appData.marketAssets, Core.appData.settings);
  if (cashLbl) cashLbl.innerText = formatBaity(u.balance || 0);
  if (portLbl) portLbl.innerText = formatBaity(portVal);

  const selectedMarketAssetId = Core.state.selectedMarketAssetId;
  const listEl = document.getElementById('marketAssetsList');
  if (listEl) {
    const frag = document.createDocumentFragment();
    const rawAssets = Object.values(Core.appData.marketAssets);
    const sortedAssets = Core.sortCatalogItemsByPrice ? Core.sortCatalogItemsByPrice(rawAssets, a => Number(a.price || 0)) : rawAssets;
    sortedAssets.forEach(asset => {
      const isSel = asset.id === selectedMarketAssetId;
      const minMean = Number(asset.minMeanPrice || DEFAULT_MARKET_ASSETS[asset.id]?.minMeanPrice || 100);
      const curMean = Math.min(Math.round(minMean * 2.5), Math.max(minMean, Number(asset.meanPrice || minMean)));
      const diff = (asset.price || 0) - (asset.prevPrice || asset.price || 1);
      const pct = ((diff / Math.max(1, asset.prevPrice || asset.price)) * 100).toFixed(1);
      const isUp = diff >= 0;
      const ownedQty = Number((u.portfolio && u.portfolio[asset.id]) || 0);

      const item = document.createElement('div');
      item.className = `rm-ticker-row ${isSel ? 'is-selected' : ''}`;
      item.onclick = () => {
        Core.state.selectedMarketAssetId = asset.id;
        marketHoverIndex = null;
        renderMarketView();
      };
      item.innerHTML = `
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="rm-ticker-circle">
            <i class="fa-solid ${sanitizeFaIcon(asset.icon)}"></i>
          </div>
          <div class="truncate">
            <div class="text-xs sm:text-[13px] font-bold text-white flex items-center gap-1.5 leading-tight">
              <span class="truncate">${escapeHtml(asset.name)}</span>
              ${ownedQty > 0 ? `<span class="px-1.5 py-0.5 bg-bank-gold/15 border border-bank-gold/40 text-bank-gold rounded-full text-[9px] font-mono font-bold">${ownedQty.toLocaleString()} шт.</span>` : ''}
            </div>
            <div class="text-[10px] font-mono text-emerald-400/75 leading-tight mt-0.5">${asset.id} • Див. ${Number(asset.dividendHourlyPct || 0.45).toFixed(2)}%/ч</div>
          </div>
        </div>
        <div class="text-right flex-shrink-0 ml-2">
          <div class="font-extrabold text-xs sm:text-[13px] text-white rm-num leading-tight">${formatBaity(asset.price || 0)}</div>
          <div class="text-[10px] font-mono font-bold leading-tight mt-0.5 ${isUp ? 'text-emerald-400' : 'text-rose-400'}">${isUp ? '▲ +' : '▼ '}${pct}%</div>
        </div>
      `;
      frag.appendChild(item);
    });
    listEl.innerHTML = '';
    listEl.appendChild(frag);
  }

  const holdList = document.getElementById('userHoldingsSummaryList');
  if (holdList) {
    const entries = Object.entries(u.portfolio || {}).filter(([, q]) => Number(q) > 0);
    holdList.innerHTML = entries.length === 0
      ? `<div class="text-emerald-500/60 text-[11px] py-2 text-center">Нет купленных акций</div>`
      : entries.map(([ticker, qty]) => {
          const a = Core.appData.marketAssets[ticker];
          const curP = Number(a ? a.price : 0);
          const avgB = Number(u.portfolioMeta?.[ticker]?.avgBuyPrice || curP || 0);
          const curVal = curP * Number(qty);
          const pnlAmt = avgB > 0 ? Math.round((curP - avgB) * Number(qty)) : 0;
          const pnlPct = avgB > 0 ? (((curP - avgB) / avgB) * 100).toFixed(1) : '0.0';
          const pnlCls = pnlAmt >= 0 ? 'text-emerald-400' : 'text-rose-400';
          return `
            <div onclick="selectMarketAsset('${escapeJsAttr(ticker)}')" class="flex justify-between items-center py-1.5 border-b border-bank-border/40 text-[11px] cursor-pointer hover:bg-bank-darkest/50 rounded px-1">
              <div>
                <b>${escapeHtml(ticker)}</b> × ${Number(qty).toLocaleString()} шт.
                <div class="text-[9px] font-mono text-emerald-400/70">Ср: ${formatBaity(Math.round(avgB))} • <span class="${pnlCls} font-bold">${pnlAmt >= 0 ? '+' : ''}${pnlPct}% (${pnlAmt >= 0 ? '+' : ''}${formatBaity(pnlAmt)})</span></div>
              </div>
              <span class="font-mono font-bold text-bank-gold">${formatBaity(curVal)}</span>
            </div>
          `;
        }).join('');
  }

  // Итоговая стоимость портфеля акций и средний процент дивидендов
  let stocksTotalVal = 0;
  let stocksTotalCost = 0;
  Object.entries(u.portfolio || {}).forEach(([ticker, rawQty]) => {
    const qty = Math.max(0, Math.floor(Number(rawQty || 0)));
    if (qty <= 0) return;
    const a = Core.appData.marketAssets[ticker];
    const curP = Number(a ? a.price : 0);
    const avgB = Number(u.portfolioMeta?.[ticker]?.avgBuyPrice || curP || 0);
    stocksTotalVal += curP * qty;
    stocksTotalCost += avgB * qty;
  });
  const stockPortTotalEl = document.getElementById('stockPortfolioTotalVal');
  const stockPortPnlEl = document.getElementById('stockPortfolioPnlBadge');
  if (stockPortTotalEl) stockPortTotalEl.innerText = formatBaity(Math.round(stocksTotalVal));
  if (stockPortPnlEl) {
    if (stocksTotalVal > 0 && stocksTotalCost > 0) {
      const totalPnlPct = (((stocksTotalVal - stocksTotalCost) / stocksTotalCost) * 100);
      stockPortPnlEl.innerText = `${totalPnlPct >= 0 ? '+' : ''}${totalPnlPct.toFixed(1)}%`;
      stockPortPnlEl.className = `text-[9px] sm:text-[10px] font-mono font-bold ${totalPnlPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    } else {
      stockPortPnlEl.innerText = 'P&L Live';
      stockPortPnlEl.className = 'text-[9px] sm:text-[10px] font-mono text-emerald-400';
    }
  }

  // Дивиденды по портфелю
  const divCalc = calculatePendingStockDividends(u, Core.appData.marketAssets, Core.getServerTime());
  const divPendingEl = document.getElementById('stockDividendsPendingVal');
  const divRateEl = document.getElementById('stockDividendsHourlyRate');
  const divPctEl = document.getElementById('stockDividendsPctBadge');
  const weightedDivPct = stocksTotalVal > 0 ? (divCalc.hourlyRate / stocksTotalVal) * 100 : 0;
  if (divPendingEl) divPendingEl.innerText = formatBaity(divCalc.totalPending);
  if (divRateEl) divRateEl.innerText = `+${formatBaity(divCalc.hourlyRate)}/ч (до ${EXCHANGE_DIVIDEND_MAX_HOURS}ч)`;
  if (divPctEl) {
    divPctEl.innerText = weightedDivPct > 0
      ? `~${weightedDivPct.toFixed(2)}%/ч • ~${(weightedDivPct * EXCHANGE_DIVIDEND_MAX_HOURS).toFixed(2)}%/сут`
      : `0.05%–0.12%/ч (до 2.88%/сут)`;
  }

  // Живая лента сделок («Стакан китов»)
  const tapeEl = document.getElementById('marketLiveTradesList');
  if (tapeEl) {
    const trades = Array.isArray(Core.appData.marketTrades) ? Core.appData.marketTrades : [];
    tapeEl.innerHTML = trades.length === 0
      ? `<div class="text-emerald-500/60 text-[11px] py-3 text-center">Сделок пока нет — станьте первым трейдером!</div>`
      : trades.slice(0, 15).map(t => {
          const isBuy = t.mode === 'buy';
          const imp = Number(t.impactPct || 0);
          return `
            <div onclick="selectMarketAsset('${escapeJsAttr(t.assetId)}')" class="flex items-center justify-between gap-2 py-1.5 px-2 rounded-xl bg-bank-darkest/70 border border-bank-border/50 text-[10px] cursor-pointer hover:border-bank-gold/40">
              <div class="truncate">
                <span class="font-bold ${isBuy ? 'text-emerald-400' : 'text-amber-300'}">${isBuy ? '▲ КУПИЛ' : '▼ ПРОДАЛ'}</span>
                <span class="text-white font-semibold ml-1">@${escapeHtml(t.user || 'Гражданин')}</span>
                <span class="text-emerald-300/80 font-mono ml-1">${Number(t.qty || 0).toLocaleString()} ${escapeHtml(t.assetId)}</span>
              </div>
              <div class="text-right font-mono flex-shrink-0">
                <span class="text-bank-gold font-bold">${formatBaity(t.totalAmount || 0)}</span>
                <span class="ml-1 ${imp >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${imp >= 0 ? '+' : ''}${imp.toFixed(2)}%</span>
              </div>
            </div>
          `;
        }).join('');
  }

  // Лимитные приказы брокеру
  const ordersEl = document.getElementById('userLimitOrdersList');
  const ordersCountEl = document.getElementById('userLimitOrdersCount');
  if (ordersEl) {
    const orders = Object.values(u.marketOrders || {}).sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
    if (ordersCountEl) ordersCountEl.innerText = `${orders.length}/${MAX_USER_LIMIT_ORDERS}`;
    ordersEl.innerHTML = orders.length === 0
      ? `<div class="text-emerald-500/60 text-[10px] py-2 text-center">Активных приказов нет</div>`
      : orders.map(ord => `
          <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-bank-darkest border border-bank-border text-[10px]">
            <div class="min-w-0">
              <span class="font-bold ${ord.mode === 'buy' ? 'text-emerald-400' : 'text-amber-300'}">${ord.mode === 'buy' ? 'КУПИТЬ' : 'ПРОДАТЬ'} ${Number(ord.qty).toLocaleString()} ${escapeHtml(ord.assetId)}</span>
              <div class="font-mono text-emerald-300/80">При курсе ${ord.mode === 'buy' ? '≤' : '≥'} <b class="text-bank-gold">${formatBaity(ord.targetPrice)}</b></div>
            </div>
            <button type="button" onclick="cancelMarketLimitOrder('${escapeJsAttr(ord.id)}', this)" class="px-2 py-1 rounded-lg bg-rose-950/80 border border-rose-500/40 text-rose-300 hover:bg-rose-900 font-bold text-[9px] uppercase">Отмена</button>
          </div>
        `).join('');
  }

  const unifiedTbody = document.getElementById('marketUnifiedTableBody');
  if (unifiedTbody) {
    unifiedTbody.innerHTML = Object.values(Core.appData.marketAssets).map(a => {
      const owned = Number((u.portfolio && u.portfolio[a.id]) || 0);
      const minMean = Number(a.minMeanPrice || DEFAULT_MARKET_ASSETS[a.id]?.minMeanPrice || 100);
      const curMean = Math.min(Math.round(minMean * 2.5), Math.max(minMean, Number(a.meanPrice || minMean)));
      const totalBought = Number(a.totalSharesBought || 0);
      return `
        <tr class="hover:bg-bank-card/50 cursor-pointer transition-colors" onclick="selectMarketAsset('${a.id}')">
          <td class="py-2 px-2 font-bold text-white flex items-center gap-1.5"><i class="fa-solid ${sanitizeFaIcon(a.icon)} text-bank-gold"></i><span>${escapeHtml(a.name)} (<span class="text-bank-gold font-mono">${a.id}</span>)</span></td>
          <td class="py-2 px-2 text-right font-royal font-bold text-bank-gold">${formatBaity(a.price || 0)}</td>
          <td class="py-2 px-2 text-right font-mono text-emerald-300">${formatBaity(curMean)} <span class="text-[9px] text-emerald-500">(мин ${minMean})</span></td>
          <td class="py-2 px-2 text-right font-mono text-amber-300 hidden sm:table-cell">${totalBought.toLocaleString()} шт.</td>
          <td class="py-2 px-2 text-right font-mono font-bold text-white">${owned.toLocaleString()} шт.</td>
        </tr>
      `;
    }).join('');
  }

  const sel = Core.appData.marketAssets[selectedMarketAssetId] || Object.values(Core.appData.marketAssets)[0];
  if (sel) {
    const minMean = Number(sel.minMeanPrice || DEFAULT_MARKET_ASSETS[sel.id]?.minMeanPrice || 100);
    const curMean = Math.min(Math.round(minMean * 2.5), Math.max(minMean, Number(sel.meanPrice || minMean)));
    document.getElementById('selectedAssetIconBox').innerHTML = `<i class="fa-solid ${sanitizeFaIcon(sel.icon)}"></i>`;
    document.getElementById('selectedAssetTitle').innerText = sel.name;
    document.getElementById('selectedAssetTicker').innerText = sel.id;
    document.getElementById('selectedAssetPrice').innerText = formatBaity(sel.price || 0);
    const calBadge = document.getElementById('selectedAssetCalibrationBadge');
    if (calBadge) calBadge.innerText = `Норма: ${formatBaity(curMean)} • Див: ${Number(sel.dividendHourlyPct || 0.45).toFixed(2)}%/ч`;

    const diff = sel.price - (sel.prevPrice || sel.price);
    const pct = ((diff / Math.max(1, sel.prevPrice || sel.price)) * 100).toFixed(1);
    const chEl = document.getElementById('selectedAssetChange');
    chEl.innerText = `${diff >= 0 ? '+' : ''}${pct}%`;
    chEl.className = `text-[10px] sm:text-xs font-mono font-bold ${diff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;

    const userQty = Math.floor(Number((u.portfolio && u.portfolio[sel.id]) || 0));
    const avgBuy = Number(u.portfolioMeta?.[sel.id]?.avgBuyPrice || 0);
    let ownedText = `У вас: ${userQty.toLocaleString()} шт.`;
    if (userQty > 0 && avgBuy > 0) {
      const pnlPct = (((sel.price - avgBuy) / avgBuy) * 100).toFixed(1);
      ownedText += ` (${Number(pnlPct) >= 0 ? '+' : ''}${pnlPct}%)`;
    }
    document.getElementById('userOwnedSelectedAssetQty').innerText = ownedText;
    const ordAssetLbl = document.getElementById('limitOrderAssetLabel');
    if (ordAssetLbl) ordAssetLbl.innerText = `${sel.id} (${formatBaity(sel.price)})`;
    updateTradeTotalCost();
    if (Core.state.currentRoute === '/market' && Core.state.currentMarketSubTab === 'exchange') drawMarketXYChart(sel);
  }

  const sub = Core.state.currentMarketSubTab;
  if (sub === 'privileges') renderPrivilegeShop();
  if (sub === 'art') renderLuxuryArtShop();
  if (sub === 'garage') renderLuxuryGarageShop();
  if (sub === 'realestate') renderRealEstateShop();
  if (sub === 'cosmos') renderCosmicEmpireShop();
  if (sub === 'p2pauction') {
    if (Core.state.currentAuctionSubMode === 'direct') renderMarketListings();
    else renderP2PAuctionsView();
  }
}

export function updateTradeTotalCost() {
  if (!Core) return;
  const sel = Core.appData.marketAssets[Core.state.selectedMarketAssetId];
  if (!sel) return;
  const u = Core.state.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const rawQty = parseInt(document.getElementById('tradeAssetQty')?.value || '1', 10);
  const qty = Math.min(MAX_TRADE_QTY, Math.max(1, isNaN(rawQty) ? 1 : rawQty));
  const avgBuy = Number(u?.portfolioMeta?.[sel.id]?.avgBuyPrice || sel.price || 0);
  const buyQ = calculateExchangeTradeQuote(sel, 'buy', qty, 0);
  const sellQ = calculateExchangeTradeQuote(sel, 'sell', qty, avgBuy);
  const lbl = document.getElementById('tradeTotalCostLabel');
  if (lbl) lbl.innerText = formatBaity(buyQ.totalCost);
  const det = document.getElementById('tradeQuoteDetails');
  if (det) {
    det.innerText = `Слиппедж: +${buyQ.impactPct.toFixed(2)}% • Ком. 1.5%: ${formatBaity(buyQ.feeAmt)} • Продажа чист.: ${formatBaity(sellQ.netPayout)}`;
  }
}

export function drawMarketXYChart(asset) {
  const canvas = document.getElementById('marketXYCanvas');
  if (!canvas || !asset || !Core) return;
  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.scale(dpr, dpr);
  const w = rect.width, h = rect.height;
  ctx.clearRect(0, 0, w, h);

  // Динамические цвета из активной палитры (единый стиль с графиком баланса)
  const cs = getComputedStyle(document.documentElement);
  const rgbGold = (cs.getPropertyValue('--mb-gold-rgb') || '230 200 117').trim().replace(/\s+/g, ', ');
  const rgbGoldBright = (cs.getPropertyValue('--mb-gold-bright-rgb') || '255 245 200').trim().replace(/\s+/g, ', ');
  const rgbAccent = (cs.getPropertyValue('--mb-emerald-rgb') || '16 185 129').trim().replace(/\s+/g, ', ');
  const rgbBorder = (cs.getPropertyValue('--mb-border-rgb') || '60 90 80').trim().replace(/\s+/g, ', ');
  const rgbDark = (cs.getPropertyValue('--mb-darkest-rgb') || '12 20 18').trim().replace(/\s+/g, ', ');

  const rawHist = Array.isArray(asset.history) && asset.history.length >= 2
    ? asset.history
    : [Math.round(asset.price * 0.94), asset.price];
  const points = rawHist.slice(-MAX_CHART_POINTS).map(v => Number(v || 0));
  const rawMin = Math.min(...points);
  const rawMax = Math.max(...points);
  const span = Math.max(5, rawMax - rawMin);
  const minVal = Math.max(1, Math.floor(rawMin - span * 0.14));
  const maxVal = Math.ceil(rawMax + span * 0.16);
  const valRange = Math.max(5, maxVal - minVal);

  const padLeft = Math.max(48, Math.min(64, w * 0.14));
  const padRight = 16;
  const padTop = 26;
  const padBottom = 28;
  const plotW = Math.max(40, w - padLeft - padRight);
  const plotH = Math.max(40, h - padTop - padBottom);
  const getX = (idx) => padLeft + (idx / Math.max(1, points.length - 1)) * plotW;
  const getY = (val) => padTop + plotH - ((val - minVal) / valRange) * plotH;

  const isPositive = points[points.length - 1] >= points[0];
  const lineRgb = isPositive ? rgbGold : '244, 63, 94';
  const fillAccentRgb = isPositive ? rgbAccent : '244, 63, 94';

  // Мягкий градиентный фон области графика
  const bgGrad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
  bgGrad.addColorStop(0, `rgba(${fillAccentRgb}, 0.06)`);
  bgGrad.addColorStop(1, `rgba(${rgbDark}, 0.0)`);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(padLeft, padTop, plotW, plotH);

  // Горизонтальная пунктирная сетка + компактные подписи Y
  if (Core.userPrefs.showXYGrid !== false) {
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    for (let i = 0; i <= 4; i++) {
      const yVal = minVal + (valRange / 4) * i;
      const py = Math.round(getY(yVal)) + 0.5;
      ctx.strokeStyle = i === 0 ? `rgba(${rgbBorder}, 0.45)` : `rgba(${rgbBorder}, 0.22)`;
      ctx.beginPath();
      ctx.moveTo(padLeft, py);
      ctx.lineTo(w - padRight, py);
      ctx.stroke();

      ctx.fillStyle = `rgba(${rgbGoldBright}, 0.68)`;
      ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(formatCompactChartVal(yVal), padLeft - 7, py + 3);
    }
    ctx.setLineDash([]);
  }

  // Заголовок оси слева сверху
  ctx.fillStyle = `rgba(${rgbGold}, 0.92)`;
  ctx.font = '700 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${asset.id || 'Курс'} (฿)`, padLeft, 14);

  // Подписи оси X
  ctx.fillStyle = `rgba(${rgbGoldBright}, 0.58)`;
  ctx.font = '500 9.5px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'center';
  const stepX = Math.max(1, Math.ceil(points.length / 5));
  for (let i = 0; i < points.length; i += stepX) {
    ctx.fillText(`T${i + 1}`, getX(i), padTop + plotH + 16);
  }
  if ((points.length - 1) % stepX !== 0) {
    const lastI = points.length - 1;
    ctx.fillText('Сейчас', Math.min(w - padRight - 14, getX(lastI)), padTop + plotH + 16);
  }

  // Плавная кривая (quadratic midpoints)
  const pts = points.map((v, i) => ({ x: getX(i), y: getY(v), val: v }));
  const traceCurve = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
    }
  };

  // Градиентная заливка под кривой
  traceCurve();
  ctx.lineTo(pts[pts.length - 1].x, padTop + plotH);
  ctx.lineTo(pts[0].x, padTop + plotH);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
  areaGrad.addColorStop(0, `rgba(${lineRgb}, 0.30)`);
  areaGrad.addColorStop(0.65, `rgba(${fillAccentRgb}, 0.10)`);
  areaGrad.addColorStop(1, `rgba(${fillAccentRgb}, 0.0)`);
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Основная аккуратная плавная линия
  traceCurve();
  ctx.strokeStyle = `rgb(${lineRgb})`;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  // Линия средней цены покупки (если акция в портфеле)
  const curUser = Core.state.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const heldQty = Number(curUser?.portfolio?.[asset.id] || 0);
  const userAvgBuy = Number(curUser?.portfolioMeta?.[asset.id]?.avgBuyPrice || 0);
  if (heldQty > 0 && userAvgBuy >= minVal && userAvgBuy <= maxVal) {
    const avgY = Math.round(getY(userAvgBuy)) + 0.5;
    ctx.save();
    ctx.strokeStyle = `rgba(${rgbAccent}, 0.85)`;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(padLeft, avgY);
    ctx.lineTo(w - padRight, avgY);
    ctx.stroke();
    ctx.fillStyle = `rgb(${rgbGoldBright})`;
    ctx.font = '700 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Ср. вход: ${formatBaity(Math.round(userAvgBuy))}`, padLeft + 6, Math.max(padTop + 12, avgY - 5));
    ctx.restore();
  }

  // Активный узел (наведение или последний тик)
  const activeIdx = (marketHoverIndex !== null && marketHoverIndex >= 0 && marketHoverIndex < pts.length)
    ? marketHoverIndex
    : pts.length - 1;
  const ap = pts[activeIdx];

  if (marketHoverIndex !== null && marketHoverIndex >= 0 && marketHoverIndex < pts.length) {
    ctx.save();
    ctx.strokeStyle = `rgba(${lineRgb}, 0.42)`;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(ap.x, padTop);
    ctx.lineTo(ap.x, padTop + plotH);
    ctx.stroke();
    ctx.restore();
  }

  // Ореол и точка
  ctx.beginPath();
  ctx.arc(ap.x, ap.y, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(${lineRgb}, 0.24)`;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ap.x, ap.y, 3.8, 0, Math.PI * 2);
  ctx.fillStyle = `rgb(${rgbGoldBright})`;
  ctx.fill();
  ctx.strokeStyle = `rgb(${rgbDark})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Аккуратный бейдж значения справа сверху
  const pillText = `${formatBaity(Math.round(ap.val))} • ${activeIdx === pts.length - 1 ? 'Сейчас' : 'T' + (activeIdx + 1)}`;
  ctx.font = '700 10px ui-monospace, SFMono-Regular, monospace';
  const tw = ctx.measureText(pillText).width + 14;
  const px = Math.max(padLeft, w - padRight - tw);
  ctx.fillStyle = `rgba(${rgbDark}, 0.88)`;
  ctx.strokeStyle = `rgba(${lineRgb}, 0.58)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(px, 3, tw, 18, 9) : ctx.rect(px, 3, tw, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = `rgb(${rgbGoldBright})`;
  ctx.textAlign = 'center';
  ctx.fillText(pillText, px + tw * 0.5, 15);

  const handlePointer = (clientX) => {
    const r = canvas.getBoundingClientRect();
    const mx = clientX - r.left;
    let closestIdx = 0, minDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const dist = Math.abs(getX(i) - mx);
      if (dist < minDist) { minDist = dist; closestIdx = i; }
    }
    if (marketHoverIndex !== closestIdx) {
      marketHoverIndex = closestIdx;
      const lbl = document.getElementById('xyChartHoverCoords');
      if (lbl) lbl.innerText = `[Тик T${closestIdx + 1} • Курс: ${formatBaity(points[closestIdx])}]`;
      drawMarketXYChart(asset);
    }
  };
  canvas.onmousemove = (ev) => handlePointer(ev.clientX);
  canvas.ontouchmove = (ev) => { if (ev.touches && ev.touches[0]) handlePointer(ev.touches[0].clientX); };
  canvas.onmouseleave = () => {
    if (marketHoverIndex !== null) {
      marketHoverIndex = null;
      drawMarketXYChart(asset);
    }
  };
}

export function renderPrivilegeShop() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const ownedFrames = Array.isArray(u.ownedFrames) ? u.ownedFrames : [];
  const ownedTitles = Array.isArray(u.ownedTitles) ? u.ownedTitles : [];
  const ownedCards = Array.isArray(u.ownedCards) ? u.ownedCards : ['emerald'];

  const framesGrid = document.getElementById('privilegeFramesGrid');
  if (framesGrid) {
    const sortedFrames = Core.sortCatalogItemsByPrice ? Core.sortCatalogItemsByPrice(PRIVILEGE_FRAMES_CATALOG, f => getDynamicShopPrice(f.id, f.price)) : PRIVILEGE_FRAMES_CATALOG;
    framesGrid.innerHTML = sortedFrames.map(f => {
      const isOwned = ownedFrames.includes(f.id);
      const isEquipped = u.avatarFrame === f.id;
      const dynPrice = getDynamicShopPrice(f.id, f.price);
      return `
        <div class="p-3 sm:p-4 rounded-2xl bg-bank-darkest/90 border ${isEquipped ? 'border-bank-gold ring-1 ring-bank-gold' : 'border-bank-border'} flex flex-col justify-between space-y-2.5">
          <div class="flex items-center gap-2.5">
            <div class="relative flex-shrink-0">
              <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-black overflow-hidden flex items-center justify-center ${f.cssClass}">
                ${sanitizeImageUrl(u.avatar)
                  ? `<img src="${escapeHtml(sanitizeImageUrl(u.avatar))}" alt="" class="w-full h-full object-cover">`
                  : `<i class="fa-solid fa-user-astronaut text-bank-gold"></i>`}
              </div>
              ${f.badgeEmoji ? `<span class="avatar-corner-badge">${f.badgeEmoji}</span>` : ''}
            </div>
            <div>
              <h4 class="font-royal font-bold text-xs sm:text-sm text-white">${escapeHtml(f.name)}</h4>
              <p class="text-[10px] text-emerald-400/75 line-clamp-2">${escapeHtml(f.desc)}</p>
            </div>
          </div>
          <div class="pt-2 border-t border-bank-border/60 flex items-center justify-between gap-2">
            <span class="font-royal font-black text-xs sm:text-sm text-bank-gold">${formatBaity(dynPrice)}</span>
            ${isEquipped
              ? `<button onclick="equipAvatarFrame('default')" class="px-2.5 py-1 rounded-xl bg-emerald-950 text-emerald-300 text-[10px] font-bold uppercase">Снять</button>`
              : isOwned
                ? `<button onclick="equipAvatarFrame('${f.id}')" class="px-3 py-1 rounded-xl bg-bank-gold text-black font-royal font-bold text-[10px] uppercase">Надеть</button>`
                : `<button onclick="buyPrivilegeFrame('${f.id}', this)" class="px-3 py-1 rounded-xl bg-emerald-600 text-emerald-950 font-royal font-bold text-[10px] uppercase shadow-md">Купить</button>`
            }
          </div>
        </div>
      `;
    }).join('');
  }

  const titlesGrid = document.getElementById('privilegeTitlesGrid');
  if (titlesGrid) {
    const sortedTitles = Core.sortCatalogItemsByPrice ? Core.sortCatalogItemsByPrice(PRIVILEGE_TITLES_CATALOG, t => getDynamicShopPrice(t.id, t.price)) : PRIVILEGE_TITLES_CATALOG;
    titlesGrid.innerHTML = sortedTitles.map(t => {
      const isOwned = ownedTitles.includes(t.id);
      const isEquipped = u.customStatus === t.title;
      const dynPrice = getDynamicShopPrice(t.id, t.price);
      return `
        <div class="p-3 sm:p-4 rounded-2xl bg-bank-darkest/90 border ${isEquipped ? 'border-bank-gold' : 'border-bank-border'} flex flex-col justify-between space-y-2.5">
          <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-xl bg-emerald-950 border border-bank-gold/40 text-bank-gold flex items-center justify-center flex-shrink-0"><i class="fa-solid ${sanitizeFaIcon(t.icon)} text-xs"></i></div>
            <h4 class="font-royal font-bold text-xs sm:text-sm text-white">«${escapeHtml(t.title)}»</h4>
          </div>
          <div class="pt-2 border-t border-bank-border/60 flex items-center justify-between gap-2">
            <span class="font-royal font-black text-xs sm:text-sm text-bank-gold">${formatBaity(dynPrice)}</span>
            ${isEquipped
              ? `<span class="text-[10px] font-mono text-emerald-400 font-bold">Активен</span>`
              : isOwned
                ? `<button onclick="equipPrivilegeTitle('${t.id}')" class="px-3 py-1 rounded-xl bg-bank-gold text-black font-royal font-bold text-[10px] uppercase">Выбрать</button>`
                : `<button onclick="buyPrivilegeTitle('${t.id}', this)" class="px-3 py-1 rounded-xl bg-bank-gold text-black font-royal font-bold text-[10px] uppercase shadow-md">Купить</button>`
            }
          </div>
        </div>
      `;
    }).join('');
  }

  const cardsGrid = document.getElementById('privilegeCardsShopGrid');
  if (cardsGrid) {
    const customDesigns = Object.values(Core.appData.cardDesigns || {}).map(d => ({
      id: d.id, name: d.name, theme: d.theme || 'emerald', bgImage: d.bgImage || null, price: Number(d.price ?? 250), desc: 'Эксклюзивный выпуск карты'
    }));
    let allCards = [...BUILTIN_PAID_CARDS_CATALOG, ...customDesigns];
    if (Core.sortCatalogItemsByPrice) allCards = Core.sortCatalogItemsByPrice(allCards, c => getDynamicShopPrice(c.id, c.price));
    cardsGrid.innerHTML = allCards.map(c => {
      const dynPrice = getDynamicShopPrice(c.id, c.price);
      const isOwned = ownedCards.includes(c.id) || dynPrice === 0;
      const bgClass = CARD_THEMES[c.theme] || CARD_THEMES.emerald;
      const safeCardBg = sanitizeImageUrl(c.bgImage);
      const previewStyle = safeCardBg ? `background-image: url("${safeCardBg.replace(/["'\\)]/g, '')}"); background-size: cover;` : '';
      return `
        <div class="p-3 sm:p-4 rounded-2xl bg-bank-darkest/90 border border-bank-border flex flex-col justify-between space-y-2.5">
          <div>
            <div class="h-16 sm:h-20 rounded-xl ${!c.bgImage ? bgClass : ''} border border-bank-gold/50 p-2.5 flex flex-col justify-between mb-1.5" style="${previewStyle}">
              <span class="text-[8px] font-royal uppercase tracking-widest text-bank-gold bg-black/50 px-1.5 py-0.5 rounded w-fit">Mirobyte Reserve</span>
              <span class="font-royal font-bold text-xs text-white drop-shadow">${escapeHtml(c.name)}</span>
            </div>
            <p class="text-[10px] text-emerald-400/75">${escapeHtml(c.desc)}</p>
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-bank-border/60">
            <span class="font-royal font-black text-xs sm:text-sm text-bank-gold">${formatBaity(dynPrice)}</span>
            ${isOwned
              ? `<button onclick="selectCardThemeById('${escapeJsAttr(c.id)}')" class="px-3 py-1 rounded-xl bg-bank-gold text-black font-royal font-bold text-[10px] uppercase">Применить</button>`
              : `<button onclick="buyPrivilegeCardDesign('${escapeJsAttr(c.id)}', ${dynPrice}, '${escapeJsAttr(c.theme)}', '${escapeJsAttr(c.name)}', this)" class="px-3 py-1 rounded-xl bg-emerald-600 text-emerald-950 font-royal font-bold text-[10px] uppercase shadow-md">Купить</button>`
            }
          </div>
        </div>
      `;
    }).join('');
  }
}

export function renderLuxuryArtShop() {
  const grid = document.getElementById('luxuryArtCatalogGrid');
  if (!grid || !Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const ev = Core.appData.settings?.activeEvent;
  const discBadge = document.getElementById('artDiscountEventBadge');
  if (discBadge) discBadge.classList.toggle('hidden', !(ev && ev.active && ev.type === 'art_boom'));

  const sortedArt = Core.sortCatalogItemsByPrice ? Core.sortCatalogItemsByPrice(LUXURY_ART_CATALOG, item => getDynamicShopPrice(item.id, item.price, 'art')) : LUXURY_ART_CATALOG;
  grid.innerHTML = sortedArt.map(item => {
    const ownedCount = countUserOwnedAssetById(u, item.id);
    const dynPrice = getDynamicShopPrice(item.id, item.price, 'art');
    const fallbackSvg = generateRoyalArtSvgDataUrl('crown', item.title);
    return `
      <div class="rm-art-card group ${ownedCount > 0 ? 'ring-1 ring-bank-gold/50' : ''}">
        <div onclick="openAssetPhotoInspectorModal('${item.id}', 'art')" class="cursor-pointer w-full h-48 sm:h-56 overflow-hidden bg-bank-darkest relative flex items-center justify-center p-3">
          <img src="${escapeHtml(sanitizeImageUrl(item.image, fallbackSvg))}" onerror="this.onerror=null;this.src='${escapeJsAttr(fallbackSvg)}'" alt="${escapeHtml(item.title)}" class="max-w-full max-h-full w-auto h-auto object-contain rounded-xl group-hover:scale-[1.04] transition-transform duration-300 shadow-2xl" loading="lazy">
          ${item.genre ? `<span class="rm-vehicle-tier-pill absolute top-2.5 left-2.5">${escapeHtml(item.genre)}</span>` : ''}
          <span class="rm-vehicle-tier-pill absolute top-2.5 right-2.5" title="Открыть целиком"><i class="fa-solid fa-magnifying-glass-plus"></i></span>
          ${ownedCount > 0 ? `<span class="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-bank-gold text-black text-[10px] font-mono font-extrabold shadow">В коллекции ×${ownedCount}</span>` : ''}
        </div>
        <div class="p-3.5 sm:p-4 flex flex-col justify-between flex-1 gap-3">
          <div>
            <div class="text-[11px] font-semibold text-bank-gold/85 truncate">${escapeHtml(item.author)}</div>
            <h4 class="font-extrabold text-sm sm:text-base text-white truncate mt-0.5">${escapeHtml(item.title)}</h4>
            <p class="text-[11px] text-emerald-300/75 mt-1 line-clamp-2 hidden sm:block">${escapeHtml(item.info)}</p>
          </div>
          <div class="space-y-2.5 pt-2 border-t border-bank-border/40">
            <div class="flex items-center justify-between">
              <span class="text-[11px] text-emerald-400/75"><i class="fa-solid fa-tag mr-1 text-bank-gold"></i>Стоимость</span>
              <span class="font-extrabold text-sm sm:text-base text-bank-gold rm-num">${formatBaity(dynPrice)}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button onclick="buyLuxuryCatalogAsset('${item.id}', 'art', this)" class="rm-cta-primary tap-btn flex-1 py-2 px-3 rounded-xl bg-bank-gold text-black font-extrabold text-xs shadow-md">
                ${ownedCount > 0 ? 'Купить ещё (+1)' : 'Купить картину'}
              </button>
              ${ownedCount > 0 ? `
                <button onclick="openCreateP2PAuctionModal('art|${item.id}')" class="tap-btn py-2 px-2.5 rounded-xl bg-bank-darkest border border-bank-gold/45 text-bank-gold font-bold text-xs" title="На 24ч Аукцион">🔨</button>
                <button onclick="sellLuxuryOrVaultAsset('art', '${item.id}', this)" class="tap-btn py-2 px-2.5 rounded-xl bg-rose-950/80 hover:bg-rose-800 border border-rose-500/45 text-rose-200 font-bold text-xs" title="Продать (-25%)">💰</button>
              ` : ''}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

export function renderLuxuryGarageShop() {
  const grid = document.getElementById('luxuryGarageCatalogGrid');
  if (!grid || !Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const taxInfo = calculateUserDailyTaxBill(u, Core.appData.settings);
  const countEl = document.getElementById('garageOwnedCarsCount');
  const rentEl = document.getElementById('garageDailyRentCost');
  if (countEl) countEl.innerText = `${taxInfo.carCount} шт.`;
  if (rentEl) rentEl.innerText = `${formatBaity(taxInfo.garageRent)}/сут`;

  const ev = Core.appData.settings?.activeEvent;
  const discBadge = document.getElementById('garageDiscountEventBadge');
  if (discBadge) discBadge.classList.toggle('hidden', !(ev && ev.active && ev.type === 'garage_expo'));

  const deviceNow = Date.now();
  const inv = Array.isArray(u.inventory) ? u.inventory : [];

  const clsFilter = Core.state.garageClassFilter || 'all';
  const classLabels = { budget: 'Бюджетный', city: 'Городской', business: 'Бизнес-класс', sport: 'Спорткар', premium: 'Премиум' };
  let carsList = LUXURY_GARAGE_CATALOG.filter(item => clsFilter === 'all' || (item.carClass || 'premium') === clsFilter);
  if (Core.sortCatalogItemsByPrice) carsList = Core.sortCatalogItemsByPrice(carsList, item => getDynamicShopPrice(item.id, item.price, 'garage'));

  grid.innerHTML = carsList.map(item => {
    const ownedCars = inv.filter(x => x && x.id === item.id);
    const ownedCount = ownedCars.length;
    const firstCar = ownedCars[0];
    const carCond = firstCar ? getCarCurrentCondition(firstCar, deviceNow) : 100;
    const srvCost = firstCar ? getCarServiceCost(firstCar, Core.appData.settings, deviceNow) : 0;
    const dynPrice = getDynamicShopPrice(item.id, item.price, 'garage');
    const fallbackSvg = generateRoyalArtSvgDataUrl('crown', item.title);
    const clsLbl = classLabels[item.carClass] || 'Премиум';

    return `
      <div class="rm-vehicle-card group ${ownedCount > 0 && carCond < 40 ? 'border-rose-500/80' : ''}">
        <div onclick="openAssetPhotoInspectorModal('${item.id}', 'garage')" class="rm-vehicle-stage cursor-pointer">
          <img src="${escapeHtml(sanitizeImageUrl(item.image, fallbackSvg))}" onerror="this.onerror=null;this.src='${escapeJsAttr(fallbackSvg)}'" alt="${escapeHtml(item.title)}" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
          <div class="rm-vehicle-scrim"></div>
          <span class="rm-vehicle-tier-pill absolute top-2.5 right-2.5 z-10">${escapeHtml(clsLbl)}${item.year ? ` • ${item.year}` : ''}</span>
          ${ownedCount > 0 ? `<span class="absolute bottom-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-bank-gold text-black text-[10px] font-mono font-extrabold shadow">В гараже ×${ownedCount}</span>` : ''}
        </div>

        <div class="rm-vehicle-body">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h4 class="font-extrabold text-sm sm:text-base text-white leading-snug">${escapeHtml(item.title)}</h4>
              <div class="text-[11px] text-emerald-300/80 mt-0.5">${escapeHtml(item.subtitle || clsLbl)}</div>
            </div>
            <div class="text-right flex-shrink-0">
              <div class="font-mono font-extrabold text-sm sm:text-base text-bank-gold rm-num whitespace-nowrap">${formatBaity(dynPrice)}</div>
            </div>
          </div>
          ${item.info ? `<p class="text-[11px] text-emerald-300/75 leading-snug line-clamp-2">${escapeHtml(item.info)}</p>` : ''}
          ${ownedCount > 0 ? `
            <div class="space-y-2 pt-0.5">
              <div class="rm-spec-chips">
                <div class="rm-spec-chip">
                  <div class="text-[10px] text-emerald-400/75">Состояние</div>
                  <div class="text-xs font-extrabold rm-num ${carCond < 40 ? 'text-rose-400 animate-pulse' : 'text-white'}">${carCond}%</div>
                </div>
                <div class="rm-spec-chip">
                  <div class="text-[10px] text-emerald-400/75">Обслуживание</div>
                  <div class="text-xs font-extrabold rm-num text-bank-gold">${carCond < 100 ? formatBaity(srvCost) : 'Идеал'}</div>
                </div>
              </div>
              <div class="h-1.5 w-full bg-black/70 rounded-full overflow-hidden">
                <div class="h-full ${carCond < 40 ? 'bg-rose-500' : 'bg-bank-gold'}" style="width: ${carCond}%"></div>
              </div>
              ${carCond < 100 ? `<button type="button" onclick="serviceSingleCar('${firstCar.instanceId || firstCar.id}', this)" class="tap-btn w-full py-1.5 px-3 rounded-xl bg-bank-darkest hover:bg-bank-card border border-bank-gold/50 text-bank-gold font-bold text-xs">🔧 Провести ТО (${formatBaity(srvCost)})</button>` : ''}
            </div>
          ` : ''}
          <div class="flex items-center gap-1.5 pt-1 mt-auto">
            <button onclick="buyLuxuryCatalogAsset('${item.id}', 'garage', this)" class="rm-cta-primary tap-btn flex-1 py-2.5 px-3 rounded-xl bg-bank-gold text-black font-extrabold text-xs shadow-md">
              ${ownedCount > 0 ? 'Купить ещё (+1)' : 'Купить авто'}
            </button>
            <button type="button" onclick="openAssetPhotoInspectorModal('${item.id}', 'garage')" class="tap-btn py-2.5 px-3 rounded-xl bg-bank-darkest border border-bank-border text-emerald-200 font-bold text-xs" title="Осмотр">👁️</button>
            ${ownedCount > 0 ? `
              <button onclick="openCreateP2PAuctionModal('garage|${firstCar.instanceId || firstCar.id}')" class="tap-btn py-2.5 px-3 rounded-xl bg-bank-darkest border border-bank-gold/45 text-bank-gold font-bold text-xs" title="На 24ч Аукцион">🔨</button>
              <button onclick="sellLuxuryOrVaultAsset('garage', '${item.id}', this)" class="tap-btn py-2.5 px-3 rounded-xl bg-rose-950/80 hover:bg-rose-800 border border-rose-500/45 text-rose-200 font-bold text-xs" title="Продать (-25%)">💰</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

export function renderRealEstateShop() {
  const grid = document.getElementById('realEstateCatalogGrid');
  if (!grid || !Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const now = Core.getServerTime();
  const taxDecl = calculateUserTaxDeclaration(u, Core.appData.loans, Core.appData.settings, now, Core.state.isDemoMode);
  const reCalc = calculateUserRealEstateRent(u, Core.appData.settings, now, taxDecl.isIncomeFrozen);
  const totEl = document.getElementById('totalPendingRealEstateRent');
  const hrEl = document.getElementById('totalRealEstateHourlyBadge');
  if (totEl) totEl.innerText = formatBaity(reCalc.totalPending, { decimals: 2 });
  if (hrEl) hrEl.innerText = `+${formatBaity(reCalc.totalHourly)} / час`;

  const sortedRe = Core.sortCatalogItemsByPrice ? Core.sortCatalogItemsByPrice(REAL_ESTATE_CATALOG, item => getDynamicShopPrice(item.id, item.price, 'realestate')) : REAL_ESTATE_CATALOG;
  grid.innerHTML = sortedRe.map(item => {
    const rData = u.realEstate?.[item.id] || { count: 0, status: 'idle' };
    const count = Number(rData.count || 0);
    const dynPrice = getDynamicShopPrice(item.id, item.price, 'realestate');
    const baseRatePct = Number(item.hourlyRatePct || 0.70);
    const unitHourlyBase = Math.round(dynPrice * (baseRatePct / 100));
    const info = reCalc.perItem[item.id] || {
      state: 'idle', leftMs: 0, earned: 0, hourly: unitHourlyBase * Math.max(1, count), fillPct: 0,
      upgradeLevel: 0, yieldMultiplier: 1, unitValuation: dynPrice, isUpgrading: false, upgLeftMs: 0,
      nextUpgradeCost: 0, nextUpgradeDurationMs: 0, nextUpgradeMeta: null
    };
    const effLvl = Number(info.upgradeLevel || 0);
    const effUnitHourly = Math.round(unitHourlyBase * Number(info.yieldMultiplier || 1));

    let statusSectionHtml = '';
    if (count > 0) {
      let rentHtml = '';
      if (info.state === 'idle') {
        rentHtml = `<button onclick="activateRealEstateRental('${item.id}', this)" class="tap-btn w-full py-1.5 rounded-xl bg-emerald-600 text-emerald-950 font-royal font-black text-[10px] uppercase">🔑 Сдать (⏱ ${item.prepMinutes}м)</button>`;
      } else if (info.state === 'preparing') {
        rentHtml = `<div class="p-2 rounded-xl bg-amber-950/60 border border-amber-400/50 flex items-center justify-between text-[10px] font-mono"><span class="text-amber-300">Подготовка...</span><span id="rePrepTimer-${item.id}" class="text-white font-bold">${formatCountdownHMS(info.leftMs)}</span></div>`;
      } else {
        rentHtml = `
          <div class="p-2 rounded-xl bg-bank-surface border border-emerald-500/40 space-y-1">
            <div class="flex justify-between text-[10px] font-mono">
              <span class="text-emerald-300">+${formatBaity(info.hourly)}/ч:</span>
              <span id="reEarnedText-${item.id}" class="text-bank-gold font-bold">${formatBaity(info.earned, { decimals: 2 })}</span>
            </div>
            <div class="h-1 w-full bg-black rounded-full overflow-hidden"><div id="reFillBar-${item.id}" class="h-full bg-emerald-400" style="width: ${info.fillPct.toFixed(1)}%"></div></div>
          </div>
        `;
      }

      let upgHtml = '';
      if (info.isUpgrading) {
        upgHtml = `<div class="p-1.5 rounded-xl bg-indigo-950/70 border border-indigo-400/50 flex items-center justify-between text-[9px] font-mono"><span class="text-indigo-200">🏗️ Улучшение → Ур. ${effLvl + 1}/5</span><span class="text-white font-bold">${formatCountdownHMS(info.upgLeftMs)}</span></div>`;
      } else if (effLvl < MAX_REAL_ESTATE_UPGRADE_LEVEL && info.nextUpgradeMeta) {
        const bonusPct = Math.round(Number(info.nextUpgradeMeta.yieldBonus || 0) * 100);
        upgHtml = `
          <button type="button" onclick="upgradeRealEstateObject('${item.id}', this)" class="rm-property-upgrade-row">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="rm-upgrade-icon-box"><i class="fa-solid fa-paint-roller text-xs"></i></span>
              <div class="min-w-0">
                <div class="text-xs font-bold text-white truncate">Улучшение Ур. ${effLvl + 1}/5</div>
                <div class="text-[10px] text-emerald-400/75">+${bonusPct}% доход • ${info.nextUpgradeMeta.durationMin}м</div>
              </div>
            </div>
            <span class="font-mono font-extrabold text-xs text-bank-gold whitespace-nowrap">${formatBaity(info.nextUpgradeCost)}</span>
          </button>
        `;
      } else {
        upgHtml = `<div class="px-3 py-1.5 rounded-xl bg-bank-darkest border border-bank-gold/40 text-center text-[10px] font-mono font-bold text-bank-gold">★ Макс. уровень 5/5 (×${info.yieldMultiplier})</div>`;
      }

      statusSectionHtml = `<div class="space-y-2">${rentHtml}${upgHtml}</div>`;
    } else {
      const nextPreviewCost = getRealEstateUpgradeCost(item, 0, 1, Core.appData.settings);
      statusSectionHtml = `
        <div class="px-2.5 py-1.5 rounded-xl bg-bank-darkest/75 border border-bank-border/40 flex items-center justify-between text-[10px]">
          <span class="text-emerald-300/80"><i class="fa-solid fa-layer-group mr-1 text-bank-gold"></i>Доступно 5 уровней улучшений</span>
          <span class="font-mono text-bank-gold/90">Ур.1: ${formatBaity(nextPreviewCost)}</span>
        </div>
      `;
    }

    return `
      <div class="rm-property-card group ${count > 0 ? 'ring-1 ring-bank-gold/45' : ''}">
        <div onclick="openAssetPhotoInspectorModal('${item.id}', 'realestate')" class="cursor-pointer w-full h-32 sm:h-40 overflow-hidden bg-black relative">
          <img src="${escapeHtml(sanitizeImageUrl(item.image, generateRoyalArtSvgDataUrl('crown', item.title)))}" alt="${escapeHtml(item.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy">
          <div class="rm-vehicle-scrim"></div>
          ${item.propertyType ? `<span class="rm-vehicle-tier-pill absolute top-2.5 left-2.5 max-w-[56%] truncate">${escapeHtml(item.propertyType)}</span>` : ''}
          <span class="rm-vehicle-tier-pill absolute top-2.5 right-2.5 text-emerald-300">+${formatBaity(effUnitHourly)}/ч</span>
          ${count > 0 ? `<span class="absolute bottom-2.5 left-3 px-2.5 py-0.5 rounded-full bg-bank-gold text-black text-[10px] font-mono font-extrabold shadow">В собственности ×${count} • Ур.${effLvl}/5</span>` : ''}
        </div>
        <div class="p-3 sm:p-3.5 flex flex-col justify-between flex-1 gap-2">
          <div>
            <div class="flex items-baseline justify-between gap-2">
              <div class="font-extrabold text-base sm:text-lg text-white rm-num">${formatBaity(dynPrice)}</div>
              <span class="text-[11px] font-mono text-emerald-400 font-semibold">${baseRatePct}% / ч</span>
            </div>
            <h4 class="font-bold text-sm text-white/95 truncate mt-0.5">${escapeHtml(item.title)}</h4>
            <p class="text-[11px] text-emerald-300/75 mt-0.5 line-clamp-2 hidden sm:block">${escapeHtml(item.info)}</p>
          </div>
          ${statusSectionHtml}
          <div class="flex items-center gap-1.5 pt-1">
            <button onclick="buyRealEstateObject('${item.id}', this)" class="rm-cta-primary tap-btn flex-1 py-2 px-3 rounded-xl bg-bank-gold text-black font-extrabold text-xs shadow-md">
              ${count > 0 ? 'Купить ещё (+1)' : 'Купить объект'}
            </button>
            <button type="button" onclick="openAssetPhotoInspectorModal('${item.id}', 'realestate')" class="tap-btn py-2 px-2.5 rounded-xl bg-bank-darkest border border-bank-border text-emerald-200 hover:border-bank-gold/60 font-bold text-xs" title="Просмотр объекта">👁️</button>
            ${count > 0 ? `
              <button onclick="openCreateP2PAuctionModal('realestate|${item.id}')" class="tap-btn py-2 px-2.5 rounded-xl bg-bank-darkest border border-bank-gold/45 text-bank-gold font-bold text-xs" title="Выставить на 24ч Аукцион">🔨</button>
              <button onclick="sellLuxuryOrVaultAsset('realestate', '${item.id}', this)" class="tap-btn py-2 px-2.5 rounded-xl bg-rose-950/80 hover:bg-rose-800 border border-rose-500/45 text-rose-200 font-bold text-xs" title="Продать объект">💰</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

export function renderCosmicEmpireShop() {
  const grid = document.getElementById('cosmicEmpireCatalogGrid');
  if (!grid || !Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const now = Core.getServerTime();
  const cosCalc = calculateUserCosmicRent(u, Core.appData.settings, now);
  const totEl = document.getElementById('totalPendingCosmicRent');
  const hrEl = document.getElementById('totalCosmicHourlyBadge');
  if (totEl) totEl.innerText = formatBaity(cosCalc.totalPending, { decimals: 2 });
  if (hrEl) hrEl.innerText = `+${formatBaity(cosCalc.totalHourly)} / ч (чист. • Налог ${cosCalc.taxRatePct || 6}%)`;

  const sortedCos = Core.sortCatalogItemsByPrice ? Core.sortCatalogItemsByPrice(COSMIC_EMPIRE_CATALOG, item => getDynamicShopPrice(item.id, item.price, 'cosmos')) : COSMIC_EMPIRE_CATALOG;
  grid.innerHTML = sortedCos.map(item => {
    const ownedCount = countUserOwnedAssetById(u, item.id);
    const dynPrice = getDynamicShopPrice(item.id, item.price, 'cosmos');
    const info = cosCalc.perItem[item.id] || { earned: 0, hourly: 0, grossHourly: 0, upkeepHourly: 0, taxRatePct: 6, fillPct: 0, totalBaseLevels: 0, basesObj: { mining: 0, research: 0, power: 0 } };
    const bObj = info.basesObj || { mining: 0, research: 0, power: 0 };
    const upgs = (u.cosmicBases?.[item.id]?.upgrades) || {};
    const activeBuilds = Object.values(upgs).filter(up => up && Number(up.endsAt || 0) > now);
    const nextBuildLeftMs = activeBuilds.length > 0 ? Math.min(...activeBuilds.map(up => Math.max(0, Number(up.endsAt) - now))) : 0;

    const rentBoxHtml = ownedCount > 0 ? `
      <div class="p-2.5 rounded-2xl bg-purple-950/50 border border-purple-400/50 space-y-1.5">
        <div class="flex items-center justify-between text-[10px] font-mono">
          <span class="text-purple-200">Уровни баз: <b class="text-bank-gold">${info.totalBaseLevels} / 15</b></span>
          <span class="text-emerald-300 font-bold">+${formatBaity(info.hourly)}/ч</span>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-1 text-[9px] font-mono text-purple-300/85">
          <span>Содерж.: -${formatBaity(info.upkeepHourly || 0)}/ч</span>
          <span>Налог Казны: ${info.taxRatePct || cosCalc.taxRatePct || 6}%</span>
        </div>
        ${activeBuilds.length > 0 ? `
          <div class="px-2 py-1 rounded-lg bg-amber-950/70 border border-amber-400/50 text-[9px] font-mono text-amber-200 flex items-center justify-between">
            <span>🏗️ Строится баз: ${activeBuilds.length}</span>
            <span class="font-bold">⏱ ${formatCountdownHMS(nextBuildLeftMs)}</span>
          </div>
        ` : ''}
        <div class="grid grid-cols-3 gap-1 text-[9px] font-mono text-center">
          <div class="p-1 rounded bg-black/60 border border-purple-500/30">⛏️ Добыча: <b>${bObj.mining || 0}/5</b></div>
          <div class="p-1 rounded bg-black/60 border border-purple-500/30">🔬 Наука: <b>${bObj.research || 0}/5</b></div>
          <div class="p-1 rounded bg-black/60 border border-purple-500/30">⚡ Энерго: <b>${bObj.power || 0}/5</b></div>
        </div>
        <div class="flex justify-between text-[10px] font-mono pt-0.5">
          <span class="text-purple-200">Накоплено (чист.):</span>
          <span id="cosEarnedText-${item.id}" class="text-bank-gold font-bold">${formatBaity(info.earned, { decimals: 2 })}</span>
        </div>
        <div class="h-1 w-full bg-black rounded-full overflow-hidden"><div id="cosFillBar-${item.id}" class="h-full bg-gradient-to-r from-purple-400 to-bank-gold" style="width: ${info.fillPct.toFixed(1)}%"></div></div>
        <button type="button" onclick="openCosmicBasesModal('${item.id}')" class="w-full py-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-600 text-white font-royal font-black text-[10px] uppercase shadow-md">
          🛰️ Управление базами (${info.totalBaseLevels}/15 ур.)
        </button>
      </div>
    ` : '';

    return `
      <div class="group p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-bank-darkest/95 border ${ownedCount > 0 ? 'border-purple-400 ring-1 ring-purple-400/50' : 'border-purple-500/40 hover:border-bank-gold'} flex flex-col justify-between space-y-2 shadow-2xl transition-all">
        <div>
          <div onclick="openAssetPhotoInspectorModal('${item.id}', 'cosmos')" class="cursor-pointer w-full h-28 sm:h-40 rounded-xl sm:rounded-2xl overflow-hidden bg-black border border-bank-gold/40 shadow-md mb-2 relative">
            <img src="${escapeHtml(sanitizeImageUrl(item.image, generateRoyalArtSvgDataUrl('crown', item.title)))}" alt="${escapeHtml(item.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy">
            ${item.tierLabel ? `<span class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-black/85 border border-purple-400/50 text-purple-200 text-[8px] font-mono uppercase">${escapeHtml(item.tierLabel)}</span>` : ''}
            <span class="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-black/85 border border-purple-400/60 text-purple-200 text-[9px] font-mono font-bold">Макс. баз: ${item.maxHourlyRatePct}%/ч</span>
            ${ownedCount > 0 ? `<span class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-purple-950/95 border border-purple-400 text-purple-200 text-[9px] font-mono font-black">🌌 ${ownedCount} / ${MAX_COSMIC_COPIES_PER_LOCATION}</span>` : ''}
          </div>
          <div class="text-[9px] font-mono text-purple-300 uppercase truncate">${escapeHtml(item.subtitle)}</div>
          <h4 class="font-royal font-black text-xs sm:text-base text-white truncate">${escapeHtml(item.title)}</h4>
          <p class="text-[10px] text-emerald-300/80 mt-0.5">${escapeHtml(item.info)}</p>
        </div>
        ${rentBoxHtml}
        <div class="pt-2 border-t border-bank-border/60 space-y-1.5">
          <div class="font-royal font-black text-xs sm:text-base text-bank-gold">${formatBaity(dynPrice)}</div>
          <div class="flex items-center gap-1">
            <button onclick="buyLuxuryCatalogAsset('${item.id}', 'cosmos', this)" ${ownedCount >= MAX_COSMIC_COPIES_PER_LOCATION ? 'disabled' : ''} class="tap-btn flex-1 py-1.5 px-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-amber-500 text-black font-royal font-black text-[10px] sm:text-xs uppercase shadow-lg disabled:opacity-45">
              ${ownedCount >= MAX_COSMIC_COPIES_PER_LOCATION ? `Лимит ${MAX_COSMIC_COPIES_PER_LOCATION}/${MAX_COSMIC_COPIES_PER_LOCATION}` : (ownedCount > 0 ? '+1 Локация' : 'Купить локацию')}
            </button>
            ${ownedCount > 0 ? `
              <button onclick="openCreateP2PAuctionModal('cosmos|${item.id}')" class="tap-btn py-1.5 px-2 rounded-xl bg-bank-surface border border-bank-gold/50 text-bank-gold font-bold text-[10px]" title="Выставить на 24ч Аукцион">🔨</button>
              <button onclick="sellLuxuryOrVaultAsset('cosmos', '${item.id}', this)" class="tap-btn py-1.5 px-2 rounded-xl bg-rose-950/80 hover:bg-rose-800 border border-rose-500/50 text-rose-200 font-bold text-[10px]">💰</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

export function renderMarketListings() {
  const grid = document.getElementById('marketListingsGrid');
  const badge = document.getElementById('marketListingsCountBadge');
  if (!grid || !Core) return;
  let items = Object.values(Core.appData.marketListings || {}).sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
  if (Core.sortCatalogItemsByPrice) items = Core.sortCatalogItemsByPrice(items, lot => Number(lot.price || 0));
  if (badge) badge.innerText = `${items.length} лотов`;
  if (items.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-6 text-emerald-500/60 text-xs">На Купеческом Рынке пока нет товаров.</div>`;
    return;
  }
  grid.innerHTML = items.map(lot => {
    const isMy = Core.state.currentUser && normalizeLogin(lot.seller) === normalizeLogin(Core.state.currentUser);
    const canRemove = isMy || Core.isCurrentUserAdmin() || Core.isCurrentUserSuperAdmin();
    return `
      <div class="p-2.5 sm:p-4 rounded-2xl bg-bank-darkest/90 border border-bank-border hover:border-bank-gold/60 flex flex-col justify-between space-y-2 shadow-lg">
        <div>
          <div class="w-full h-28 sm:h-36 rounded-xl overflow-hidden bg-black border border-bank-gold/30 mb-2">
            <img src="${escapeHtml(sanitizeImageUrl(lot.artwork, generateRoyalArtSvgDataUrl('crown', lot.title)))}" class="w-full h-full object-cover" loading="lazy">
          </div>
          <div class="text-[9px] text-bank-gold font-mono truncate cursor-pointer" onclick="openPlayerPublicProfileModal('${escapeJsAttr(lot.seller)}')">@${escapeHtml(lot.seller)}</div>
          <h4 class="font-royal font-bold text-xs sm:text-sm text-white truncate">${escapeHtml(lot.title)}</h4>
          <p class="text-[10px] text-emerald-200/80 line-clamp-2 mt-0.5">${escapeHtml(lot.desc)}</p>
        </div>
        <div class="pt-2 border-t border-bank-border/60 flex items-center justify-between gap-1">
          <span class="font-royal font-black text-xs sm:text-base text-bank-gold">${formatBaity(lot.price || 0)}</span>
          <div class="flex gap-1">
            ${!isMy ? `<button onclick="buyMarketListingItem('${lot.id}', this)" class="px-2.5 py-1 bg-emerald-600 text-emerald-950 font-royal font-bold rounded-xl text-[10px] uppercase">Купить</button>` : ''}
            ${canRemove ? `<button onclick="removeMarketListingItem('${lot.id}')" class="px-2 py-1 bg-rose-950/70 border border-rose-600/40 text-rose-300 rounded-xl text-[10px]"><i class="fa-solid fa-trash-can"></i></button>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------------------
// 9. СОКРОВИЩНИЦА, ПУБЛИЧНЫЙ ПРОФИЛЬ, РЕЙТИНГ, ТЕЛЕГРАФ И КУПЮРЫ
// -------------------------------------------------------------------------
export function renderUserInventoryVault(u) {
  const grid = document.getElementById('userInventoryVaultGrid');
  if (!grid || !u || !Core) return;
  const inv = Array.isArray(u.inventory) ? u.inventory : [];
  const deviceNow = Date.now();
  const groupedMap = new Map();

  if (u.realEstate && typeof u.realEstate === 'object') {
    REAL_ESTATE_CATALOG.forEach(re => {
      const cnt = Number(u.realEstate[re.id]?.count || 0);
      if (cnt > 0) {
        groupedMap.set(re.id, {
          id: re.id, instanceId: re.id, category: 'realestate', title: re.title, desc: re.subtitle,
          artwork: re.image, price: getDynamicShopPrice(re.id, re.price, 'realestate'), count: cnt
        });
      }
    });
  }

  inv.forEach(item => {
    if (!item) return;
    let cat = item.category || 'bazaar';
    if (cat === 'auction') cat = 'bazaar';
    const key = cat === 'garage' ? (item.instanceId || item.id + '_' + Math.random()) : (item.id || item.title);
    if (groupedMap.has(key)) {
      groupedMap.get(key).count += 1;
    } else {
      const cond = cat === 'garage' ? getCarCurrentCondition(item, deviceNow) : 100;
      const srvCost = cat === 'garage' ? getCarServiceCost(item, Core.appData.settings, deviceNow) : 0;
      groupedMap.set(key, {
        id: item.id || key,
        instanceId: item.instanceId || item.id,
        category: cat,
        title: item.title,
        desc: item.desc || '',
        artwork: item.artwork,
        price: Number(item.price || 0),
        condition: cond,
        srvCost,
        count: 1
      });
    }
  });

  if (u.ownedDecorations && typeof u.ownedDecorations === 'object') {
    Object.entries(u.ownedDecorations).forEach(([instId, dec]) => {
      if (!dec) return;
      const snap = dec.snapshot || {};
      groupedMap.set(`dec_${instId}`, {
        id: dec.decorationId || instId,
        instanceId: instId,
        category: 'jewelry',
        title: `${snap.sticker || '💎'} ${snap.title || 'Драгоценность'}`,
        desc: `${snap.description || ''} (Владение навсегда)`,
        artwork: snap.imageUrl || generateDecorationSvgDataUrl(snap),
        price: Number(dec.purchasePrice || 0),
        condition: 100,
        srvCost: 0,
        count: 1
      });
    });
  }

  let groupedList = Array.from(groupedMap.values());
  const currentVaultFilter = Core.state.currentVaultFilter;
  if (currentVaultFilter !== 'all') {
    groupedList = groupedList.filter(x => x.category === currentVaultFilter);
  }

  if (groupedList.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-5 text-emerald-500/60 text-xs">В выбранном бланке Сокровищницы пока нет активов.</div>`;
    return;
  }

  grid.innerHTML = groupedList.map(item => {
    let badgeHtml = '';
    if (item.category === 'art') badgeHtml = '<span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-amber-950/90 border border-amber-400/50 text-[8px] font-mono text-amber-300 uppercase">🎨 Арт</span>';
    else if (item.category === 'garage') badgeHtml = `<span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded ${item.condition < 40 ? 'bg-rose-900 border-rose-400 text-white animate-pulse' : 'bg-sky-950/90 border-sky-400/50 text-sky-300'} border text-[8px] font-mono uppercase">🏎️ Сост: ${item.condition}%</span>`;
    else if (item.category === 'realestate') badgeHtml = '<span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/50 text-[8px] font-mono text-emerald-300 uppercase">🏢 5%/ч</span>';
    else if (item.category === 'cosmos') {
      const b = u.cosmicBases?.[item.id] || { mining: 0, research: 0, power: 0 };
      const lvls = Number(b.mining || 0) + Number(b.research || 0) + Number(b.power || 0);
      badgeHtml = `<span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-purple-950/90 border border-purple-400/50 text-[8px] font-mono text-purple-200 uppercase">🌌 Базы: ${lvls}/15</span>`;
    }

    const effectiveVal = item.category === 'garage' ? Math.round(item.price * (item.condition / 100)) : item.price;

    return `
      <div class="group p-2.5 rounded-2xl bg-bank-darkest border border-bank-gold/40 hover:border-bank-gold flex flex-col justify-between space-y-1.5 shadow-md transition-all">
        <div onclick="openAssetPhotoInspectorModal('${escapeJsAttr(item.id)}', '${escapeJsAttr(item.category)}')" class="cursor-pointer">
          <div class="w-full h-24 sm:h-32 rounded-xl overflow-hidden bg-black border border-bank-gold/30 mb-1.5 relative">
            <img src="${escapeHtml(sanitizeImageUrl(item.artwork, generateRoyalArtSvgDataUrl('crown', item.title)))}" alt="${escapeHtml(item.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy">
            ${badgeHtml}
            <span class="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/90 border border-bank-gold text-bank-gold font-mono font-black text-[9px]">×${item.count}</span>
          </div>
          <div class="font-royal font-bold text-[11px] sm:text-xs text-white truncate">${escapeHtml(item.title)}</div>
          <div class="text-[10px] font-mono text-bank-gold">${formatBaity(effectiveVal * item.count)}</div>
        </div>
        <div class="pt-1 border-t border-bank-border/50 flex flex-wrap items-center justify-between gap-1">
          ${item.category === 'garage' && item.condition < 100 ? `
            <button onclick="serviceSingleCar('${escapeJsAttr(item.instanceId)}', this)" class="w-full py-1 rounded-lg bg-sky-500 text-black font-royal font-black text-[9px] uppercase">🔧 ТО до 100% (${formatBaity(item.srvCost)})</button>
          ` : ''}
          ${item.category === 'cosmos' ? `
            <button onclick="openCosmicBasesModal('${escapeJsAttr(item.id)}')" class="w-full py-1 rounded-lg bg-purple-600 text-white font-royal font-bold text-[9px] uppercase">🛰️ Базы (1–5 ур.)</button>
          ` : ''}
          <button onclick="openCreateP2PAuctionModal('${escapeJsAttr(item.category)}|${escapeJsAttr(item.instanceId || item.id)}')" class="flex-1 py-1 rounded-lg bg-bank-surface hover:bg-bank-card border border-bank-gold/40 text-[9px] font-bold text-bank-gold" title="Выставить на 24ч Аукцион">🔨 Аукцион</button>
          <button onclick="sellLuxuryOrVaultAsset('${escapeJsAttr(item.category)}', '${escapeJsAttr(item.id)}', this)" class="flex-1 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-800 border border-rose-500/40 text-[9px] font-bold text-rose-200" title="Продать (-25% налог)">💰 Продать</button>
        </div>
      </div>
    `;
  }).join('');
}

export function renderLeaderboard() {
  const tbody = document.getElementById('leaderboardTableBody');
  if (!tbody || !Core) return;

  const isAdmin = Core.isCurrentUserAdmin() || Core.isCurrentUserSuperAdmin();
  let usersList = Object.values(Core.appData.users);
  if (!isAdmin) usersList = usersList.filter(u => !u.hiddenFromAll);
  usersList.sort((a, b) => (b.balance || 0) - (a.balance || 0));

  const searchQ = (document.getElementById('globalCitizenSearchInput')?.value || '').trim().toLowerCase();
  let displayList = [];
  if (searchQ) {
    displayList = usersList.filter(u => u && (u.username.toLowerCase().includes(searchQ) || (u.customStatus && u.customStatus.toLowerCase().includes(searchQ))));
  } else {
    displayList = usersList.slice(0, 20);
  }

  const countBadge = document.getElementById('leaderboardCountBadge');
  if (countBadge) countBadge.innerText = searchQ ? `Найдено: ${displayList.length}` : `Топ-${displayList.length} из ${usersList.length}`;

  const frag = document.createDocumentFragment();
  displayList.forEach(u => {
    const isMe = Core.state.currentUser && Core.state.currentUser.toLowerCase() === u.username.toLowerCase();
    const tr = document.createElement('tr');
    tr.className = `cursor-pointer transition-colors ${isMe ? 'bg-emerald-900/30 font-semibold hover:bg-emerald-900/50' : 'hover:bg-bank-card/60'}`;
    tr.onclick = () => Core.openPlayerPublicProfileModal(u.username);

    const globalRank = usersList.findIndex(x => x.username === u.username) + 1;
    let medal = `<span class="font-mono text-emerald-500">#${globalRank}</span>`;
    if (globalRank === 1) medal = `🥇 1`;
    if (globalRank === 2) medal = `🥈 2`;
    if (globalRank === 3) medal = `🥉 3`;

    const avatarMini = sanitizeImageUrl(u.avatar) ? `<img src="${escapeHtml(sanitizeImageUrl(u.avatar))}" class="w-full h-full object-cover" loading="lazy">` : `<i class="fa-solid fa-user text-[10px] text-bank-gold"></i>`;
    const frameClass = getAvatarFrameClass(u.avatarFrame);
    const cornerEmoji = getAvatarFrameCornerEmoji(u.avatarFrame);
    const calc = calculateUserPendingBusinessRevenue(u, Core.appData.loans, Core.appData.settings, Core.getServerTime(), Core.state.isDemoMode);
    const invCount = Array.isArray(u.inventory) ? u.inventory.length : 0;

    tr.innerHTML = `
      <td class="py-2 px-1.5 sm:px-3 font-bold text-bank-gold whitespace-nowrap">${medal}</td>
      <td class="py-2 px-1.5 sm:px-3">
        <div class="flex items-center gap-2">
          <div class="relative flex-shrink-0">
            <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg ${frameClass} bg-black overflow-hidden flex items-center justify-center">${avatarMini}</div>
            ${cornerEmoji ? `<span class="avatar-corner-badge" style="font-size:9px;top:-4px;left:-4px;">${cornerEmoji}</span>` : ''}
          </div>
          <div class="font-bold text-white font-royal flex items-center gap-1 truncate max-w-[115px] sm:max-w-none">
            <span class="hover:text-bank-gold underline decoration-bank-gold/40 truncate">${escapeHtml(u.username)}</span>
            ${isMe ? '<span class="text-[8px] px-1 py-0.2 bg-emerald-700 text-white rounded">Вы</span>' : ''}
            ${u.isOwner ? '<i class="fa-solid fa-crown text-[9px] text-yellow-400"></i>' : (u.isSuperAdmin ? '<i class="fa-solid fa-user-shield text-[9px] text-purple-400"></i>' : (u.isAdmin ? '<i class="fa-solid fa-crown text-[9px] text-bank-gold"></i>' : ''))}
          </div>
        </div>
      </td>
      <td class="py-2 px-2 sm:px-3 text-[11px] text-bank-gold/90 hidden sm:table-cell">
        ${escapeHtml(u.customStatus || 'Гражданин')}
        ${calc.ownedCount > 0 ? `<span class="ml-1 text-[10px] font-mono text-emerald-400">(🏭 ${calc.ownedCount}/10)</span>` : ''}
        ${invCount > 0 ? `<span class="ml-1 text-[10px] font-mono text-amber-300">(💎 ${invCount})</span>` : ''}
      </td>
      <td class="py-2 px-1.5 sm:px-3 text-right font-mono font-bold text-bank-gold whitespace-nowrap text-[11px] sm:text-xs">${formatBaity(u.balance || 0)}</td>
      <td class="py-2 px-1.5 sm:px-3 text-right whitespace-nowrap">
        <div class="inline-flex items-center gap-1">
          <button onclick="event.stopPropagation(); openPlayerPublicProfileModal('${escapeJsAttr(u.username)}');" class="px-2.5 py-1 bg-bank-darkest hover:bg-bank-gold hover:text-black border border-bank-gold/50 text-bank-gold rounded-lg text-[9px] sm:text-[10px] font-royal font-bold uppercase">Посмотреть профиль</button>
          ${!isMe ? `<button onclick="event.stopPropagation(); openTelegraphChatWithUser('${escapeJsAttr(u.username)}');" class="px-2 py-1 bg-emerald-600/30 hover:bg-emerald-600 text-emerald-200 hover:text-black rounded-lg text-[9px] sm:text-[10px] font-bold hidden sm:inline-block" title="Открыть чат"><i class="fa-solid fa-comments"></i></button>` : ''}
        </div>
      </td>
    `;
    frag.appendChild(tr);
  });

  tbody.innerHTML = '';
  tbody.appendChild(frag);
}

export function renderBanknotes() {
  const grid = document.getElementById('banknotesCatalogGrid');
  if (!grid || !Core) return;
  const frag = document.createDocumentFragment();
  BANKNOTES_CONFIG.forEach(n => {
    const customImg = Core.appData.banknoteImages && Core.appData.banknoteImages[n.value];
    const card = document.createElement('div');
    card.className = 'group bg-bank-surface border border-bank-border hover:border-bank-gold/60 rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between transition-all cursor-pointer';
    card.innerHTML = `
      <div class="aspect-[16/9] rounded-xl border border-bank-border bg-[#071911] p-2 sm:p-3 flex flex-col justify-between overflow-hidden mb-2 banknote-pattern relative">
        ${sanitizeImageUrl(customImg) ? `<img src="${escapeHtml(sanitizeImageUrl(customImg))}" class="w-full h-full object-cover rounded-lg" loading="lazy">` : `<div class="text-center my-auto text-bank-gold"><i class="fa-solid ${sanitizeFaIcon(n.icon)} text-xl sm:text-3xl mb-1"></i><div class="font-royal font-bold text-sm sm:text-lg">${n.value} ฿</div><div class="text-[8px] sm:text-[9px] text-emerald-400/70 font-mono">${n.titleEn}</div></div>`}
      </div>
      <div>
        <div class="flex items-baseline justify-between mb-0.5">
          <span class="font-royal font-bold text-bank-gold text-xs sm:text-base">${n.value} ฿</span>
          <span class="text-[9px] sm:text-[10px] text-emerald-300 font-semibold truncate ml-1">${n.titleRu}</span>
        </div>
        <p class="text-[9px] sm:text-[10px] text-emerald-400/70 line-clamp-1 hidden sm:block">${n.description || n.motif}</p>
      </div>
      <div class="mt-2 pt-1.5 border-t border-bank-border flex items-center gap-1">
        <button onclick="event.stopPropagation(); openBanknoteModal(${n.value});" class="flex-1 py-1 bg-bank-darkest hover:bg-bank-border text-emerald-300 rounded-lg text-[9px] sm:text-[10px] font-bold uppercase">Осмотр</button>
        <button onclick="event.stopPropagation(); addAmountToTransferInput(${n.value});" class="flex-1 py-1 bg-emerald-600/30 hover:bg-emerald-600 text-emerald-200 hover:text-black rounded-lg text-[9px] sm:text-[10px] font-bold uppercase">+Перевод</button>
      </div>
    `;
    card.onclick = () => Core.openBanknoteModal(n.value);
    frag.appendChild(card);
  });
  grid.innerHTML = '';
  grid.appendChild(frag);
}

export function renderMailView() {
  if (!Core) return;
  Core.performLazyTelegraphCleanup();
  const container = document.getElementById('mailItemsContainer');
  const peersBox = document.getElementById('telegraphPeersList');
  const currentUser = Core.state.currentUser;
  if (!container || !currentUser) return;

  const uLow = currentUser.toLowerCase();
  const all = Object.entries(Core.appData.mailBox || {})
    .map(([key, item]) => ({ ...item, _dbKey: key }))
    .filter(m => m && ((m.to && m.to.toLowerCase() === uLow) || (m.from && m.from.toLowerCase() === uLow)))
    .sort((a, b) => (a.timestampMs || 0) - (b.timestampMs || 0));

  const peersMap = new Map();
  all.forEach(m => {
    const isIncoming = m.to && m.to.toLowerCase() === uLow;
    const peerName = isIncoming ? m.from : m.to;
    if (!peerName) return;
    const pLow = peerName.toLowerCase();
    peersMap.set(pLow, { username: peerName, lastMsg: m.text, lastTime: m.timestamp || '', ts: m.timestampMs || 0 });
  });

  const peersList = Array.from(peersMap.values()).sort((a, b) => b.ts - a.ts);
  const { activeTelegraphPeer, mailFilter } = Core.state;

  if (peersBox) {
    peersBox.innerHTML = peersList.length === 0
      ? `<div class="text-center py-4 text-emerald-500/60 text-[11px]">Диалогов пока нет. Выберите гражданина выше!</div>`
      : peersList.map(p => {
          const isSel = activeTelegraphPeer && normalizeLogin(activeTelegraphPeer) === normalizeLogin(p.username) && mailFilter === 'dialog';
          const uObj = Core.findUser(p.username);
          const av = sanitizeImageUrl(uObj?.avatar) ? `<img src="${escapeHtml(sanitizeImageUrl(uObj.avatar))}" class="w-full h-full object-cover">` : `<i class="fa-solid fa-user text-bank-gold text-[10px]"></i>`;
          return `
            <div onclick="openTelegraphChatWithUser('${escapeJsAttr(p.username)}')" class="p-2 rounded-xl cursor-pointer border transition-all flex items-center justify-between gap-2 ${isSel ? 'bg-bank-card border-bank-gold shadow-md' : 'bg-bank-darkest/80 border-bank-border hover:border-bank-gold/40'}">
              <div class="flex items-center gap-2 min-w-0">
                <div class="w-7 h-7 rounded-lg bg-black border border-bank-gold/40 overflow-hidden flex items-center justify-center flex-shrink-0">${av}</div>
                <div class="min-w-0">
                  <div class="font-royal font-bold text-xs text-white truncate">@${escapeHtml(p.username)}</div>
                  <div class="text-[10px] text-emerald-400/75 truncate">${escapeHtml(p.lastMsg)}</div>
                </div>
              </div>
            </div>
          `;
        }).join('');
  }

  const hdr = document.getElementById('activeTelegraphChatHeader');
  const sub = document.getElementById('activeTelegraphChatSub');
  const profBtn = document.getElementById('openPeerProfileFromChatBtn');
  const inlineLbl = document.getElementById('mailTargetLabelInline');

  ['inbox', 'sent', 'dialog'].forEach(k => {
    const b = document.getElementById(`mailTab${k.charAt(0).toUpperCase() + k.slice(1)}`);
    if (b) b.className = mailFilter === k ? 'px-2 py-1 rounded-lg bg-emerald-700 text-white font-bold' : 'px-2 py-1 rounded-lg text-emerald-400 hover:text-white';
  });

  let filtered = [];
  if (mailFilter === 'dialog' && activeTelegraphPeer) {
    const pLow = activeTelegraphPeer.toLowerCase();
    if (hdr) hdr.innerText = `Диалог с @${activeTelegraphPeer}`;
    if (sub) sub.innerText = 'Сообщения хранятся ровно 7 дней (168ч)';
    if (profBtn) profBtn.classList.remove('hidden');
    if (inlineLbl) inlineLbl.innerText = `@${activeTelegraphPeer}`;
    const recInp = document.getElementById('mailRecipient');
    if (recInp && !recInp.value) recInp.value = activeTelegraphPeer;

    filtered = all.filter(m =>
      (m.from?.toLowerCase() === uLow && m.to?.toLowerCase() === pLow && !m.deletedBySender) ||
      (m.from?.toLowerCase() === pLow && m.to?.toLowerCase() === uLow && !m.deletedByRecipient)
    );
  } else {
    if (profBtn) profBtn.classList.add('hidden');
    if (mailFilter === 'inbox') {
      if (hdr) hdr.innerText = 'Входящие депеши';
      filtered = [...all].reverse().filter(m => m.to && m.to.toLowerCase() === uLow && !m.deletedByRecipient);
    } else {
      if (hdr) hdr.innerText = 'Исходящие депеши';
      filtered = [...all].reverse().filter(m => m.from && m.from.toLowerCase() === uLow && !m.deletedBySender);
    }
  }

  // Помечаем открытые входящие сообщения прочитанными и сразу синхронизируем счётчики
  if (Core.state.currentRoute === '/' && Core.state.activeTabName === 'mail' && typeof Core.markTelegraphMessagesAsRead === 'function') {
    Core.markTelegraphMessagesAsRead(filtered);
  }

  container.innerHTML = filtered.length === 0
    ? `<div class="text-center py-8 text-emerald-500/60 text-xs">Сообщений в этом окне пока нет</div>`
    : filtered.map(m => {
        const isMine = m.from && m.from.toLowerCase() === uLow;
        const peer = isMine ? m.to : m.from;
        const ageHours = m.timestampMs ? Math.max(0, Math.floor((Date.now() - Number(m.timestampMs)) / 3600000)) : 0;
        const leftHours = Math.max(1, 168 - ageHours);

        return `
          <div class="p-3 rounded-2xl ${isMine ? 'ml-auto bg-emerald-950/80 border border-emerald-500/50' : 'mr-auto bg-bank-darkest border border-bank-gold/40'} max-w-[92%] space-y-1 text-xs shadow-md">
            <div class="flex justify-between items-center gap-3 text-[10px] text-emerald-400 border-b border-bank-border/40 pb-1">
              <span class="font-bold text-bank-gold cursor-pointer hover:underline" onclick="openTelegraphChatWithUser('${escapeJsAttr(peer)}')">
                ${isMine ? 'Вы → @' + escapeHtml(m.to) : 'От: @' + escapeHtml(m.from)}
              </span>
              <span class="font-mono text-[9px] text-emerald-500">${escapeHtml(m.timestamp || '')} • ⏳ ${leftHours}ч</span>
            </div>
            <p class="text-white whitespace-pre-wrap leading-relaxed">${escapeHtml(m.text)}</p>
            <div class="flex items-center justify-end gap-2 pt-1">
              <button onclick="openPlayerPublicProfileModal('${escapeJsAttr(peer)}')" class="text-[9px] text-emerald-400 hover:underline">Профиль</button>
              <button onclick="promptDeleteMail('${m._dbKey}', ${isMine})" class="px-2 py-0.5 bg-rose-950/70 hover:bg-rose-800 border border-rose-600/40 text-rose-200 rounded text-[9px] font-bold">
                <i class="fa-solid fa-trash-can mr-0.5"></i> Удалить
              </button>
            </div>
          </div>
        `;
      }).join('');

  if (mailFilter === 'dialog') {
    container.scrollTop = container.scrollHeight;
  }
}

export function renderPublicProfileTabItems(target) {
  const luxGrid = document.getElementById('pubProfLuxuryGrid');
  if (!luxGrid || !target || !Core) return;
  const isMe = Core.state.currentUser && normalizeLogin(Core.state.currentUser) === normalizeLogin(target.username);
  const currentPubProfileTab = Core.state.currentPubProfileTab;

  if (Core.renderPublicProfileExtraTab && Core.renderPublicProfileExtraTab(target, currentPubProfileTab)) {
    return;
  }

  const ps = normalizeProfileSettings(target.profileSettings);
  const priv = ps.privacy;
  if (!isMe) {
    if (!priv.showCollection) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-6 text-emerald-400/70 text-xs">🔒 Владелец скрыл свою коллекцию в настройках приватности.</div>`;
      return;
    }
    if ((currentPubProfileTab === 'art' && !priv.showArt) ||
        (currentPubProfileTab === 'garage' && !priv.showCars) ||
        (['business', 'realestate', 'cosmos'].includes(currentPubProfileTab) && !priv.showOtherAssets)) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-6 text-emerald-400/70 text-xs">🔒 Владелец скрыл эту категорию в настройках приватности.</div>`;
      return;
    }
  }

  if (currentPubProfileTab === 'business') {
    const slots = getUserBusinessSlotsEntries(target, Core.appData.settings);
    if (slots.length === 0) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-5 text-emerald-500/60 text-xs">У гражданина нет открытых корпораций в «Боярских Промыслах»</div>`;
      return;
    }
    luxGrid.innerHTML = slots.map(({ slotKey, cfg, data }, i) => {
      const lvl = Number(data.level || 1);
      const cond = computeEffectiveSlotCondition(data, Core.getServerTime());
      const hr = getBusinessHourlyIncome(cfg, lvl, cond, Core.appData.settings);
      const val = calculateTotalBusinessInvestment(cfg, lvl);
      return `
        <div class="p-3 rounded-2xl bg-bank-darkest border border-emerald-500/40 flex flex-col justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <div class="w-10 h-10 rounded-xl bg-black border border-bank-gold/50 text-bank-gold flex items-center justify-center flex-shrink-0"><i class="fa-solid ${sanitizeFaIcon(cfg.icon)}"></i></div>
            <div class="min-w-0 flex-1">
              <div class="text-[9px] font-mono text-emerald-400">Слот #${i + 1} • Уровень ${lvl}/20 • Сост: ${cond}%</div>
              <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(cfg.name)}</div>
              <div class="text-[10px] font-mono text-bank-gold">Доход: +${formatBaity(hr)}/ч</div>
            </div>
          </div>
          ${!isMe ? `
            <button type="button" onclick="openP2PDirectOfferModal('${escapeJsAttr(target.username)}', 'business', '${escapeJsAttr(slotKey)}', '${escapeJsAttr(cfg.name)}', ${lvl}, ${cond}, ${val})" class="w-full py-1.5 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-[10px] uppercase shadow-md">
              🤝 Предложить цену (P2P)
            </button>
          ` : ''}
        </div>
      `;
    }).join('');
    return;
  }

  if (currentPubProfileTab === 'realestate') {
    const reItems = [];
    REAL_ESTATE_CATALOG.forEach(re => {
      const cnt = Number(target.realEstate?.[re.id]?.count || 0);
      if (cnt > 0) {
        const p = getDynamicShopPrice(re.id, re.price, 'realestate');
        reItems.push({ cfg: re, count: cnt, price: p, hourly: Math.round(p * 0.05) });
      }
    });
    if (reItems.length === 0) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-5 text-emerald-500/60 text-xs">У гражданина нет земной недвижимости</div>`;
      return;
    }
    luxGrid.innerHTML = reItems.map(({ cfg, count, price, hourly }) => `
      <div class="p-3 rounded-2xl bg-bank-darkest border border-emerald-500/40 flex flex-col justify-between gap-2">
        <div>
          <div class="text-[9px] font-mono text-emerald-400">Недвижимость ×${count} шт. • Сост: 100%</div>
          <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(cfg.title)}</div>
          <div class="text-[10px] font-mono text-bank-gold">Рента 1 шт.: +${formatBaity(hourly)}/ч</div>
        </div>
        ${!isMe ? `
          <button type="button" onclick="openP2PDirectOfferModal('${escapeJsAttr(target.username)}', 'realestate', '${escapeJsAttr(cfg.id)}', '${escapeJsAttr(cfg.title)}', 1, 100, ${price})" class="w-full py-1.5 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-[10px] uppercase shadow-md">
            🤝 Предложить цену (P2P)
          </button>
        ` : ''}
      </div>
    `).join('');
    return;
  }

  if (currentPubProfileTab === 'cosmos') {
    const inv = Array.isArray(target.inventory) ? target.inventory.filter(x => x && x.category === 'cosmos') : [];
    if (inv.length === 0) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-5 text-emerald-500/60 text-xs">У гражданина пока нет космических баз и локаций</div>`;
      return;
    }
    luxGrid.innerHTML = inv.map(item => {
      const cfg = COSMIC_EMPIRE_CATALOG.find(c => c.id === item.id);
      const b = target.cosmicBases?.[item.id] || { mining: 0, research: 0, power: 0 };
      const lvls = Number(b.mining || 0) + Number(b.research || 0) + Number(b.power || 0);
      const hr = cfg ? getCosmicLocationHourlyYield(cfg, b, 1, Core.appData.settings) : 0;
      return `
        <div class="p-3 rounded-2xl bg-bank-darkest border border-purple-500/50 flex flex-col justify-between gap-2">
          <div>
            <div class="text-[9px] font-mono text-purple-300">Базы: Добыча ${b.mining || 0}/5 • Наука ${b.research || 0}/5 • Энерго ${b.power || 0}/5</div>
            <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(item.title)}</div>
            <div class="text-[10px] font-mono text-bank-gold">Выработка баз: +${formatBaity(hr)}/ч</div>
          </div>
          ${!isMe ? `
            <button type="button" onclick="openP2PDirectOfferModal('${escapeJsAttr(target.username)}', 'cosmos', '${escapeJsAttr(item.id)}', '${escapeJsAttr(item.title)}', ${Math.max(1, lvls)}, 100, ${Number(item.price || 150000000000)})" class="w-full py-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-amber-400 text-black font-royal font-black text-[10px] uppercase shadow-md">
              🤝 Предложить цену (P2P)
            </button>
          ` : ''}
        </div>
      `;
    }).join('');
    return;
  }

  const inv = Array.isArray(target.inventory) ? target.inventory.filter(x => x && x.category === currentPubProfileTab) : [];
  if (inv.length === 0) {
    luxGrid.innerHTML = `<div class="col-span-full text-center py-5 text-emerald-500/60 text-xs">В этом разделе у гражданина пока нет предметов</div>`;
    return;
  }

  const deviceNow = Date.now();
  luxGrid.innerHTML = inv.map(item => {
    const cond = item.category === 'garage' ? getCarCurrentCondition(item, deviceNow) : 100;
    return `
      <div class="p-2.5 rounded-2xl bg-bank-darkest border border-bank-gold/40 flex flex-col justify-between space-y-1.5">
        <div class="w-full h-24 rounded-xl overflow-hidden bg-black border border-bank-border relative">
          <img src="${escapeHtml(sanitizeImageUrl(item.artwork, generateRoyalArtSvgDataUrl('crown', item.title)))}" class="w-full h-full object-cover" loading="lazy">
          ${item.category === 'garage' ? `<span class="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-black/90 border border-sky-400 text-sky-300 font-mono text-[9px]">Сост: ${cond}%</span>` : ''}
        </div>
        <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(item.title)}</div>
        <div class="text-[10px] font-mono text-bank-gold">${formatBaity(item.price || 0)}</div>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------------------
// 10. ГРАФИК ИСТОРИИ БАЛАНСА И АДМИН-ПАНЕЛЬ (/admin)
// -------------------------------------------------------------------------
let balanceChartHoverIdx = null;
let balanceChartBound = false;
let balanceChartLastUser = null;

function formatCompactChartVal(v) {
  const n = Math.round(Number(v || 0));
  const abs = Math.abs(n);
  if (abs >= 1e9) return (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
  if (abs >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (abs >= 1e4) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toLocaleString('ru-RU');
}

function formatShortChartTime(ts, fallbackIdx) {
  if (!ts || !Number.isFinite(Number(ts))) return '#' + (fallbackIdx + 1);
  const d = new Date(Number(ts));
  if (isNaN(d.getTime())) return '#' + (fallbackIdx + 1);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function drawBalanceHistoryChart(u) {
  const canvas = document.getElementById('balanceHistoryCanvas');
  if (!canvas || !u || !Core) return;
  balanceChartLastUser = u;
  const ctx = canvas.getContext('2d'), rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.scale(dpr, dpr);
  const w = rect.width, h = rect.height;
  ctx.clearRect(0, 0, w, h);

  // Динамические цвета из активной палитры
  const cs = getComputedStyle(document.documentElement);
  const rgbGold = (cs.getPropertyValue('--mb-gold-rgb') || '230 200 117').trim().replace(/\s+/g, ', ');
  const rgbGoldBright = (cs.getPropertyValue('--mb-gold-bright-rgb') || '255 245 200').trim().replace(/\s+/g, ', ');
  const rgbAccent = (cs.getPropertyValue('--mb-emerald-rgb') || '16 185 129').trim().replace(/\s+/g, ', ');
  const rgbBorder = (cs.getPropertyValue('--mb-border-rgb') || '60 90 80').trim().replace(/\s+/g, ', ');
  const rgbDark = (cs.getPropertyValue('--mb-darkest-rgb') || '12 20 18').trim().replace(/\s+/g, ', ');

  const uLow = u.username.toLowerCase();
  const myTxs = (Core.appData.transactions || [])
    .filter(t => (t.from && t.from.toLowerCase() === uLow) || (t.to && t.to.toLowerCase() === uLow))
    .sort((a, b) => (a.timestampMs || 0) - (b.timestampMs || 0));

  let totalIn = 0, totalOut = 0;
  myTxs.forEach(t => {
    const amt = Number(t.amount || 0);
    if (t.to && t.to.toLowerCase() === uLow) totalIn += amt; else totalOut += amt;
  });

  const recentTxs = myTxs.slice(-(MAX_CHART_POINTS - 1));
  const nodes = [];
  let runningBal = Number(u.balance || 0);
  nodes.unshift({ bal: runningBal, ts: Date.now() });

  for (let i = recentTxs.length - 1; i >= 0; i--) {
    const tx = recentTxs[i], amt = Number(tx.amount || 0), isIncoming = tx.to && tx.to.toLowerCase() === uLow;
    const prevBal = Math.max(0, isIncoming ? runningBal - amt : runningBal + amt);
    nodes.unshift({ bal: prevBal, ts: tx.timestampMs || 0 });
    runningBal = prevBal;
  }

  if (nodes.length < 2) {
    nodes.unshift({ bal: Math.max(0, runningBal - 5000), ts: Date.now() - 3600000 });
  }

  const finalNodes = nodes.slice(-MAX_CHART_POINTS);
  const vals = finalNodes.map(n => n.bal);
  const rawMin = Math.min(...vals);
  const rawMax = Math.max(...vals);
  const span = Math.max(10, rawMax - rawMin);
  const minVal = Math.max(0, Math.floor(rawMin - span * 0.12));
  const maxVal = Math.ceil(rawMax + span * 0.16);
  const range = Math.max(10, maxVal - minVal);

  const padL = Math.max(48, Math.min(64, w * 0.14));
  const padR = 16;
  const padT = 26;
  const padB = 28;
  const plotW = Math.max(40, w - padL - padR);
  const plotH = Math.max(40, h - padT - padB);
  const getX = (i) => padL + (i / Math.max(1, finalNodes.length - 1)) * plotW;
  const getY = (v) => padT + plotH - ((v - minVal) / range) * plotH;

  // Привязка интерактивного hover/touch один раз
  if (!balanceChartBound) {
    balanceChartBound = true;
    const updateHover = (clientX) => {
      const r = canvas.getBoundingClientRect();
      const x = clientX - r.left;
      const pL = Math.max(48, Math.min(64, r.width * 0.14));
      const pW = Math.max(40, r.width - pL - 16);
      const count = canvas.__mbNodeCount || 2;
      const ratio = Math.min(1, Math.max(0, (x - pL) / pW));
      const nextIdx = Math.round(ratio * (count - 1));
      if (nextIdx !== balanceChartHoverIdx) {
        balanceChartHoverIdx = nextIdx;
        if (balanceChartLastUser) drawBalanceHistoryChart(balanceChartLastUser);
      }
    };
    canvas.addEventListener('mousemove', e => updateHover(e.clientX));
    canvas.addEventListener('touchmove', e => { if (e.touches[0]) updateHover(e.touches[0].clientX); }, { passive: true });
    canvas.addEventListener('mouseleave', () => {
      if (balanceChartHoverIdx !== null) {
        balanceChartHoverIdx = null;
        if (balanceChartLastUser) drawBalanceHistoryChart(balanceChartLastUser);
      }
    });
  }
  canvas.__mbNodeCount = finalNodes.length;

  // Мягкий фон графика
  const bgGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
  bgGrad.addColorStop(0, `rgba(${rgbAccent}, 0.05)`);
  bgGrad.addColorStop(1, `rgba(${rgbDark}, 0.0)`);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(padL, padT, plotW, plotH);

  // Горизонтальные линии сетки + компактные подписи Y
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 4]);
  for (let i = 0; i <= 4; i++) {
    const yVal = minVal + (range / 4) * i;
    const py = Math.round(getY(yVal)) + 0.5;
    ctx.strokeStyle = i === 0 ? `rgba(${rgbBorder}, 0.45)` : `rgba(${rgbBorder}, 0.22)`;
    ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(w - padR, py); ctx.stroke();

    ctx.fillStyle = `rgba(${rgbGoldBright}, 0.68)`;
    ctx.font = '600 10px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(formatCompactChartVal(yVal), padL - 7, py + 3);
  }
  ctx.setLineDash([]);

  // Подписи X (время)
  ctx.fillStyle = `rgba(${rgbGoldBright}, 0.58)`;
  ctx.font = '500 9.5px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'center';
  const stepX = Math.max(1, Math.ceil(finalNodes.length / 4));
  for (let i = 0; i < finalNodes.length; i += stepX) {
    ctx.fillText(formatShortChartTime(finalNodes[i].ts, i), getX(i), padT + plotH + 16);
  }
  if ((finalNodes.length - 1) % stepX !== 0) {
    const lastI = finalNodes.length - 1;
    ctx.fillText('Сейчас', Math.min(w - padR - 14, getX(lastI)), padT + plotH + 16);
  }

  // Заголовок осей
  ctx.fillStyle = `rgba(${rgbGold}, 0.92)`;
  ctx.font = '700 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Баланс (฿)', padL, 14);

  // Строим плавную кривую (quadratic midpoints)
  const pts = finalNodes.map((n, i) => ({ x: getX(i), y: getY(n.bal), bal: n.bal, ts: n.ts }));
  const traceCurve = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
    }
  };

  // Градиентная заливка под кривой
  traceCurve();
  ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
  ctx.lineTo(pts[0].x, padT + plotH);
  ctx.closePath();
  const areaGrad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
  areaGrad.addColorStop(0, `rgba(${rgbGold}, 0.30)`);
  areaGrad.addColorStop(0.65, `rgba(${rgbAccent}, 0.10)`);
  areaGrad.addColorStop(1, `rgba(${rgbAccent}, 0.0)`);
  ctx.fillStyle = areaGrad;
  ctx.fill();

  // Основная плавная линия
  traceCurve();
  ctx.strokeStyle = `rgb(${rgbGold})`;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  // Активная точка (hover или последняя)
  const activeIdx = (balanceChartHoverIdx !== null && balanceChartHoverIdx < pts.length)
    ? balanceChartHoverIdx
    : pts.length - 1;
  const ap = pts[activeIdx];

  // Вертикальный направляющий луч при наведении
  if (balanceChartHoverIdx !== null) {
    ctx.save();
    ctx.strokeStyle = `rgba(${rgbGold}, 0.42)`;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(ap.x, padT);
    ctx.lineTo(ap.x, padT + plotH);
    ctx.stroke();
    ctx.restore();
  }

  // Свечение и точка на активном узле
  ctx.beginPath();
  ctx.arc(ap.x, ap.y, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(${rgbGold}, 0.24)`;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(ap.x, ap.y, 3.8, 0, Math.PI * 2);
  ctx.fillStyle = `rgb(${rgbGoldBright})`;
  ctx.fill();
  ctx.strokeStyle = `rgb(${rgbDark})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Бейдж значения справа сверху
  const pillText = `${formatBaity(Math.round(ap.bal))} • ${activeIdx === pts.length - 1 ? 'Сейчас' : formatShortChartTime(ap.ts, activeIdx)}`;
  ctx.font = '700 10px ui-monospace, SFMono-Regular, monospace';
  const tw = ctx.measureText(pillText).width + 14;
  const px = Math.max(padL, w - padR - tw);
  ctx.fillStyle = `rgba(${rgbDark}, 0.88)`;
  ctx.strokeStyle = `rgba(${rgbGold}, 0.55)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(px, 3, tw, 18, 9) : ctx.rect(px, 3, tw, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = `rgb(${rgbGoldBright})`;
  ctx.textAlign = 'center';
  ctx.fillText(pillText, px + tw * 0.5, 15);

  const body = document.getElementById('statsModalBody');
  const now = Core.getServerTime();
  const portVal = calculateUserPortfolioValue(u, Core.appData.marketAssets, Core.appData.settings);
  const calcBiz = calculateUserPendingBusinessRevenue(u, Core.appData.loans, Core.appData.settings, now, Core.state.isDemoMode);
  const reCalc = calculateUserRealEstateRent(u, Core.appData.settings, now, calcBiz.isFrozenByDebt);
  const cosCalc = calculateUserCosmicRent(u, Core.appData.settings, now);
  if (body) {
    body.innerHTML = `
      <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border"><span class="text-[8px] text-emerald-400 uppercase block">Баланс</span><span class="font-royal font-bold text-bank-gold text-xs">${formatBaity(u.balance || 0)}</span></div>
      <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border"><span class="text-[8px] text-emerald-400 uppercase block">Активы</span><span class="font-royal font-bold text-emerald-300 text-xs">${formatBaity(portVal)}</span></div>
      <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border"><span class="text-[8px] text-emerald-400 uppercase block">Доход + Рента/ч</span><span class="font-mono font-bold text-bank-gold text-xs">+${formatBaity(calcBiz.totalHourly + reCalc.totalHourly + cosCalc.totalHourly)}/ч</span></div>
      <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border"><span class="text-[8px] text-emerald-400 uppercase block">Операций</span><span class="font-mono font-bold text-white text-xs">${myTxs.length}</span></div>
    `;
  }
  const aiBox = document.getElementById('statsAiSummaryBox');
  if (aiBox) aiBox.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles text-bank-gold mr-1"></i> <b>Счёт @${escapeHtml(u.username)}:</b> Поступило <b>+${formatBaity(totalIn)}</b>, отправлено/инвестировано <b>-${formatBaity(totalOut)}</b>.`;
}

export function renderAdminView() {
  if (!Core) return;
  const usersList = Object.values(Core.appData.users);
  const reserve = Core.appData.bankReserve !== undefined ? Core.appData.bankReserve : 5000000;
  const statRes = document.getElementById('statBankReserve');
  if (statRes) statRes.innerText = formatBaity(reserve);

  const displayMass = (Core.appData.customMoneySupply !== null && Core.appData.customMoneySupply !== undefined)
    ? Core.appData.customMoneySupply
    : usersList.reduce((sum, u) => sum + (u.balance || 0), 0);
  const statMass = document.getElementById('statMoneySupply');
  if (statMass) statMass.innerText = formatBaity(displayMass);

  const econStart = document.getElementById('econStartBalanceInput');
  const econTax = document.getElementById('econTaxPercentInput');
  if (econStart) econStart.value = Core.appData.settings?.economy?.startBalance ?? 50;
  if (econTax) econTax.value = Core.appData.settings?.economy?.taxPercent ?? 5;

  Core.renderAdminUsersCompactCards();
  Core.populateAdminShopPriceEditor();
  Core.renderTreasuryCardDesigns();
  Core.populateCalibrationForm();
  Core.renderAdminLoansList();
  Core.renderAdminBusinessConfigInputs();
  Core.renderAdminTopMagnates();
  Core.populateAdminCasinoForm();
  Core.renderAdminSecurityLogs();
  Core.renderAdminTransactionsTable();
  Core.renderAdminAllMailsView();
  if (Core.renderAdminOverviewDashboard) Core.renderAdminOverviewDashboard();
  if (Core.renderAdminDecorationsList) Core.renderAdminDecorationsList();
  hydrateAdminEconomyV85Inputs();
}

export function renderDashboardRecentTransactions(u) {
  const box = document.getElementById('dashboardRecentTxList');
  if (!box || !Core || !u) return;
  const myKey = normalizeLogin(u.username);
  const txs = (Core.appData.transactions || [])
    .filter(tx => tx && (normalizeLogin(tx.from) === myKey || normalizeLogin(tx.to) === myKey))
    .slice(0, 6);

  if (txs.length === 0) {
    box.innerHTML = `<div class="text-[11px] text-emerald-400/70 py-2 text-center">Пока нет недавних операций.</div>`;
    return;
  }

  box.innerHTML = txs.map(tx => {
    const isIncoming = normalizeLogin(tx.to) === myKey;
    const peer = isIncoming ? (tx.from || 'Банк') : (tx.to || 'Банк');
    const sign = isIncoming ? '+' : '−';
    const amtClass = isIncoming ? 'text-emerald-300' : 'text-rose-300';
    const icon = isIncoming ? 'fa-arrow-down-left text-emerald-400' : 'fa-arrow-up-right text-rose-400';
    const comment = tx.comment ? escapeHtml(String(tx.comment).slice(0, 60)) : (isIncoming ? 'Входящий перевод' : 'Исходящий перевод');
    return `
      <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-bank-darkest/80 border border-bank-border/70 text-xs">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-7 h-7 rounded-xl bg-bank-surface border border-bank-border flex items-center justify-center flex-shrink-0">
            <i class="fa-solid ${icon} text-[11px]"></i>
          </div>
          <div class="min-w-0">
            <div class="font-semibold text-white truncate">${isIncoming ? 'От' : 'Кому'} @${escapeHtml(peer)}</div>
            <div class="text-[10px] text-emerald-400/70 truncate">${comment}</div>
          </div>
        </div>
        <div class="font-mono font-bold ${amtClass} whitespace-nowrap">${sign}${formatBaity(Number(tx.amount || 0))}</div>
      </div>
    `;
  }).join('');
}

// =========================================================================
// V8.5.0: ИМПЕРАТОРСКИЕ ПОРУЧЕНИЯ (14-ДНЕВНЫЙ ТРЕК В СТИЛЕ BRAWL STARS),
// ДИНАМИЧЕСКИЙ ЛИМИТ ПЕРЕВОДА, БОНУС ПИТОМЦЕВ И АДМИН-НАСТРОЙКИ v8.5.0
// =========================================================================

export function renderImperialQuestsModal() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  const now = Core.getServerTime();
  const q = normalizeUserDailyQuests(u, now);
  const iqCfg = Core.appData?.settings?.imperialQuests || DEFAULT_SETTINGS.imperialQuests;
  const incBrModal = calculateUserHourlyIncomeBreakdown(u, Core.appData, now);
  const realInfoModal = calculateRealAverageDailyIncome(u, incBrModal, iqCfg);
  const realAvgDaily = Number(realInfoModal?.avgDailyRealIncome || 0);

  const streakEl = document.getElementById('imperialModalStreakBadge');
  const incomeEl = document.getElementById('imperialModalRealIncomeBadge');
  const trackEl = document.getElementById('imperialRewardTrackList');
  const questsEl = document.getElementById('imperialModalQuestsGrid');

  const currentTrackDay = Math.max(1, Number(q.nextTrackDay || q.trackDay || 1));
  if (streakEl) streakEl.innerText = `🔥 Бесконечная серия: День ${currentTrackDay} (x${Math.min(1.25, Math.max(1, q.streakMultiplier)).toFixed(2)})`;
  if (incomeEl) incomeEl.innerText = `База (24ч / баланс): ${formatBaity(realAvgDaily)} • Пул поручений: ~${Number(realInfoModal.dailyPoolPct ?? 12)}% (${formatBaity(realInfoModal.dailyQuestPool || 0)})`;

  if (trackEl) {
    const claimedDays = q.trackClaimedDays || {};
    const claimedRaw = q.trackClaimed || {};
    // Показываем текущее окно из 14 дней бесконечной серии (1-14, 15-28, 29-42, ...)
    const windowStart = Math.floor((currentTrackDay - 1) / 14) * 14 + 1;
    const nodes = [];
    for (let d = windowStart; d < windowStart + 14; d++) {
      nodes.push(getImperialTrackNodeForDay(d));
    }
    trackEl.innerHTML = nodes.map(node => {
      const isClaimed = !!(claimedDays[String(node.day)] || claimedRaw[`d${node.day}`]);
      const isUnlocked = node.day <= currentTrackDay;
      const isClaimable = isUnlocked && !isClaimed;
      const cls = [
        'mb-imperial-node',
        node.milestone ? 'is-milestone' : '',
        isClaimed ? 'is-claimed' : isClaimable ? 'is-claimable' : 'opacity-65'
      ].filter(Boolean).join(' ');
      return `
        <div class="${cls}">
          <span class="text-[9px] font-mono uppercase ${node.milestone ? 'text-bank-gold font-bold' : 'text-emerald-400/80'}">День ${node.day}${node.milestone ? ' ★' : ''}</span>
          <div class="w-9 h-9 rounded-xl bg-bank-surface border ${node.milestone ? 'border-bank-gold/60 text-bank-gold' : 'border-emerald-500/40 text-emerald-300'} flex items-center justify-center text-sm">
            <i class="fa-solid ${sanitizeFaIcon(node.icon)}"></i>
          </div>
          <div class="text-[10px] font-royal font-bold text-white leading-tight min-h-[26px] flex items-center">${escapeHtml(node.label)}</div>
          ${isClaimed
            ? `<span class="text-[9px] font-bold text-emerald-400 uppercase">✓ Забрано</span>`
            : isClaimable
              ? `<button type="button" onclick="claimImperialTrackDay(${node.day}, this)" class="tap-btn w-full py-1 px-2 rounded-lg bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-[9px] uppercase">Забрать</button>`
              : `<span class="text-[9px] font-mono text-emerald-400/50">🔒 День ${node.day}</span>`
          }
        </div>
      `;
    }).join('');
  }

  if (questsEl) {
    questsEl.innerHTML = buildUnifiedImperialQuestCardsHtml(q, realInfoModal);
  }
}

export function openImperialQuestsModal() {
  const modal = document.getElementById('imperialQuestsModal');
  if (!modal) return;
  renderImperialQuestsModal();
  modal.classList.remove('hidden');
}

export function updateV85EconomyBadges() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  if (typeof window !== 'undefined' && typeof window.checkAndShowEmailReminderBanner === 'function') window.checkAndShowEmailReminderBanner();
  const petBadge = document.getElementById('dashboardPetBonusBadge');
  if (petBadge) {
    const pct = getUserPetBonusPct(u);
    petBadge.innerHTML = pct > 0
      ? `<i class="fa-solid fa-paw text-amber-300 mr-1"></i>Бонус питомцев к доходу: <b class="text-amber-300">+${pct.toFixed(1)}%</b>`
      : `<i class="fa-solid fa-paw text-emerald-400/70 mr-1"></i>Питомцы: <span class="text-emerald-300/80">Легендарный +1.5% / Секретный +5%</span>`;
  }
}

export function hydrateAdminEconomyV85Inputs() {
  if (!Core) return;
  const s = Core.appData?.settings || {};
  const ex = { ...DEFAULT_SETTINGS.exchange, ...(s.exchange || {}) };
  const iq = { ...DEFAULT_SETTINGS.imperialQuests, ...(s.imperialQuests || {}) };
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  setVal('admExMinFloor', ex.minFloorMultiplier);
  setVal('admExFeeRate', (Number(ex.feeRate) * 100).toFixed(2));
  setVal('admExProfitTax', (Number(ex.profitTaxRate) * 100).toFixed(1));
  setVal('admExBaseDepth', ex.baseLiquidityDepth);
  setVal('admExSlippageExp', ex.slippageExponent);
  setVal('admExReversion', (Number(ex.meanReversionRate) * 100).toFixed(1));
  setVal('admIqPct', iq.dailyPoolPct ?? iq.dynamicRewardPct ?? 12);
  setVal('admIqMin', iq.dynamicMinReward ?? 1500);
  setVal('admIqMax', 0);
}

if (typeof window !== 'undefined') {
  window.openImperialQuestsModal = openImperialQuestsModal;
  window.renderImperialQuestsModal = renderImperialQuestsModal;
}
