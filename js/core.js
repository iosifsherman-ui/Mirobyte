// =========================================================================
// FILE: js/core.js
// BANK OF MIROBYTE — Ядро, Firebase Realtime DB, Кэш, Транзакции и События
// =========================================================================

import {
  MAX_LOGIN_LENGTH,
  MAX_COMMENT_LENGTH,
  MAX_IMAGE_BYTES,
  MAX_CHART_POINTS,
  MAX_USER_BUSINESSES,
  MAX_BUSINESS_LEVEL,
  OWNER_USERNAME,
  MAX_HOLDINGS_PER_ASSET,
  MAX_TRADE_QTY,
  TRADE_COOLDOWN_MS,
  ASSET_SELL_TAX_RATE,
  EXCHANGE_FEE_RATE,
  EXCHANGE_PROFIT_TAX_RATE,
  MAX_USER_LIMIT_ORDERS,
  MAX_USER_TREASURY_DEPOSITS,
  MAX_TREASURY_DEPOSIT_PRINCIPAL,
  MAX_TOTAL_TREASURY_DEPOSITS_PRINCIPAL,
  MAX_COSMIC_COPIES_PER_LOCATION,
  MAX_REAL_ESTATE_UPGRADE_LEVEL,
  REAL_ESTATE_UPGRADE_LEVELS,
  TREASURY_DEPOSIT_PLANS,
  DAILY_QUESTS_CATALOG,
  LUXURY_RESALE_TAX_RATE,
  P2P_BANK_FEE_RATE,
  TELEGRAPH_TTL_MS,
  TAX_DECLARATION_PERIOD_MS,
  TAX_NOTE_INSTALLMENTS_COUNT,
  POLYGON_MIN_MINES_TIME_MS,
  POLYGON_MIN_HACK_TIME_MS,
  POLYGON_DAILY_EARN_LIMIT,
  DEFAULT_BUSINESS_CATALOG,
  DEFAULT_SETTINGS,
  LUXURY_ART_CATALOG,
  LUXURY_JEWELRY_CATALOG,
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
  parseStrictPositiveInt,
  validPositiveAmount,
  cleanFirebaseObject,
  formatDurationHuman,
  formatCountdownHMS,
  getAvatarFrameClass,
  getAvatarFrameCornerEmoji,
  generateRoyalArtSvgDataUrl,
  mergeBusinessCatalogWithDefaults,
  getBusinessUpgradeCost,
  calculateTotalBusinessInvestment,
  getBusinessHourlyIncome,
  computeEffectiveSlotCondition,
  getSlotMaintenanceCost,
  getBusinessUpgradeDurationMs,
  getUserBusinessSlotsEntries,
  countUserOwnedAssetById,
  getCarCurrentCondition,
  getCarServiceCost,
  calculateUserDailyTaxBill,
  calculateUserTaxDeclaration,
  calculateUserPendingBusinessRevenue,
  getRealEstateEffectiveLevel,
  getRealEstateYieldMultiplier,
  getRealEstateUpgradeCost,
  getRealEstateUpgradeDurationMs,
  getRealEstateUnitValuation,
  calculateUserRealEstateRent,
  getCosmicBaseUpgradeCost,
  getCosmicLocationHourlyYield,
  calculateUserCosmicRent,
  computeGrowingAssetMeanPrice,
  sanitizeMarketAssetRecord,
  DEFAULT_EXCHANGE_CONFIG,
  DEFAULT_TRANSFER_LIMIT_CONFIG,
  DEFAULT_IMPERIAL_QUEST_CONFIG,
  IMPERIAL_REWARD_TRACK,
  getImperialTrackNodeForDay,
  getImperialQuestRewardBaity,
  calculateExchangeTradeQuote,
  computeMarketTickStep,
  calculateDynamicTransferLimit,
  calculateRealAverageDailyIncome,
  getUserPetBonusPct,
  calculateUserHourlyIncomeBreakdown,
  calculateMaxAffordableShares,
  calculatePendingStockDividends,
  getServerDayKey,
  normalizeUserDailyQuests,
  calculateTreasuryDepositStatus,
  calculateUserPortfolioValue,
  calculateCourtTransferDurationMs,
  calculateMinesNextMultiplier,
  transformToModernOldRussian,
  timingSafeEqualString,
  derivePasswordHash,
  createPasswordRecord,
  evaluatePasswordStrength,
  getCosmicBaseUpgradeDurationMs,
  getCosmicLocationHourlyUpkeep,
  getCosmicInterplanetaryTaxRate
} from './math.js';

import {
  BRANCH_MILESTONES,
  SECRET_REGISTRY_NET_WORTH_THRESHOLD,
  getIndustryAccent,
  getBranchChoicesForStage,
  getBranchTrailLabels,
  evaluateBusinessBranches,
  getNextPendingBranchMilestone,
  getDecodedSecretBusinesses,
  isSecretRegistryUnlocked
} from './business-branches.js?v=11.2.0';

import {
  bindCoreToUI,
  formatBaity,
  getDynamicShopPrice,
  getRawSavedShopPrice,
  applyDynamicSiteIconAndManifest,
  updateOnlineIndicator,
  showToast,
  askRoyalConfirm,
  renderBankEmblem,
  applyCardThemeToDOM,
  requestRender,
  updateDesktopAndMobileNavHighlights,
  renderGlobalActiveEventBanner,
  renderCurrentView,
  renderNavBarRight,
  updatePortfolioBadgeOnCard,
  renderDashboard,
  renderPlayerAnalyticsDashboard,
  setP2PAuctionModalCategory,
  handleP2PAuctionModalSearch,
  selectP2PAuctionCardItem,
  openCreateP2PAuctionModal,
  closeCreateP2PAuctionModal,
  renderP2PAuctionsView,
  renderP2PAndCourtStatusOnDashboard,
  renderEarnAndLoansView,
  renderBusinessesCatalog,
  updateRealtimeBusinessAndHackCounters,
  renderCasinoClubView,
  renderMinesBoard,
  renderSpaceMiningView,
  updateSpaceMiningLiveProgress,
  renderMarketView,
  updateTradeTotalCost,
  drawMarketXYChart,
  renderPrivilegeShop,
  renderLuxuryArtShop,
  renderLuxuryGarageShop,
  renderRealEstateShop,
  renderCosmicEmpireShop,
  renderMarketListings,
  renderUserInventoryVault,
  renderLeaderboard,
  renderBanknotes,
  renderMailView,
  renderPublicProfileTabItems,
  drawBalanceHistoryChart,
  renderAdminView
} from './ui.js';

import {
  bindCoreToEnhancements,
  sortCatalogItemsByPrice,
  setMarketSortOrder,
  setGarageClassFilter,
  setJewelrySubFilter,
  renderJewelryShop,
  buyDecorationOrJewelry,
  toggleEquipDecoration,
  applyEquippedDecorationsToDashboard,
  initDecorationEditorUI,
  openCreateDecorationEditor,
  editDecorationInAdmin,
  pickDecEditorPaletteColor,
  syncDecEditorHex,
  pickDecEditorSticker,
  setDecEditorLimitedPresetDays,
  handleDecEditorImageFile,
  updateDecorationEditorLivePreview,
  saveAdminDecoration,
  toggleAdminDecorationSale,
  quickEditAdminDecorationPrice,
  deleteAdminDecorationFromCatalog,
  renderAdminDecorationsList,
  switchAdminCategory,
  filterAdminFeatures,
  renderAdminOverviewDashboard,
  switchSettingsCategory,
  switchProfileSettingsSubTab,
  renderSettingsPage,
  saveProfileBioAndPrivacy,
  toggleItemPrivacyVisibility,
  moveShowcaseCategory,
  saveSettingsPageAppearancePrefs,
  switchDevicePrefsEditorMode,
  saveDevicePrefSetting,
  applyUiPreset,
  saveHomeWidgetPref,
  resetUiPrefsToDefault,
  applyActiveDevicePrefsToDOM,
  applyPublicProfileEnhancements,
  renderPublicProfileExtraTab,
  filterLawsBySeverity,
  setDecEditorPreviewTab,
  initAdminFrameEditorUI,
  loadAdminFrameStyleIntoEditor,
  updateFrameEditorLivePreview,
  saveAdminFrameConfig,
  resetAdminFrameConfig,
  applyCustomFrameStyleToElement,
  switchCustomizationSubTab,
  switchAdminCustomizationSubTab,
  setDecorationPosition,
  saveUserCustomizationProfile
} from './enhancements.js';

import { SECURITY_CONFIG, isBackendApiConfigured } from './security-config.js';
import {
  bindCoreToAccountsSecurity,
  apiPostAuthenticated,
  apiGetAuthenticated,
  detectDeviceInfo,
  getActiveLocalSession,
  createDeviceSessionOnAuth,
  validateCurrentSessionOnBoot,
  revokeCurrentSessionOnLogout,
  revokeDeviceSession,
  revokeAllOtherSessions,
  logoutAllDevices,
  showSaveAccountPromptModal,
  closeSaveAccountPromptModal,
  confirmSaveCurrentAccount,
  switchToSavedAccount,
  removeSavedAccount,
  startAddAnotherAccount,
  cancelAddAnotherAccount,
  openAccountsModal,
  closeAccountsModal,
  updateSavedAccountUsername,
  enablePushNotifications,
  disablePushNotifications,
  saveNotificationCategoryPref,
  initFirebaseAppCheck,
  refreshAuthTurnstileVisibility,
  verifyTurnstileForAction,
  renderSecurityExtendedPanels,
  renderMyAccountsSection,
  renderMyDevicesSection,
  renderPushNotificationsSection
} from './accounts-security.js';
import {
  bindCoreToHonors,
  evaluateUserHonors,
  getVerifiedFeaturedHonors,
  openHonorsCatalogModal,
  closeHonorsCatalogModal,
  setHonorsFilter,
  toggleHonorInFeatured
} from './honors.js';
import {
  bindCoreToNotifications,
  syncHonorsUnlockNotifications,
  getNotificationsUnreadCount,
  setNotificationCenterCategory,
  toggleNotificationUnreadFilter,
  markSingleNotificationRead,
  markAllNotificationsRead,
  navigateNotificationDeepLink,
  openNotificationCenterModal,
  closeNotificationCenterModal,
  handleNotificationGoClick
} from './notifications.js';
import {
  bindCoreToProfile,
  openProfilePage,
  renderActiveProfilePage,
  toggleProfileOwnerVisitorPreview,
  copyActiveProfileLink,
  navigateBackFromProfile,
  openProfileEditorFromOwnProfile,
  setProfileCollectionsFilter,
  setProfileAssetsFilter,
  quickTransferToProfileUser,
  quickMailToProfileUser,
  initProfileVisualEditor,
  setProfileEditorTab,
  setProfileEditorPreviewMode,
  setProfileEditorMobilePane,
  updateProfileDraftField,
  toggleProfileDraftVisibility,
  toggleProfileDraftPrivacy,
  moveProfileDraftBlock,
  reorderProfileDraftBlock,
  toggleProfileDraftHonor,
  moveProfileDraftHonor,
  discardProfileEditorDraft,
  resetProfileEditorToDefault,
  saveProfileEditorDraft,
  renderDashboardMyPurchases,
  syncProfileEditorHeaderBg,
  refreshActivePublicProfileIfOpen
} from './profile.js';
import {
  bindCoreToThemes,
  SITE_THEMES,
  applySiteTheme,
  applyActiveDeviceTheme,
  syncSiteThemeFromUser,
  selectSiteTheme,
  selectSiteThemeForDevice,
  renderSiteThemeSelector,
  renderDualDeviceThemeSelectors
} from './themes.js';
import {
  bindCoreToProfileHeaders,
  setProfileHeadersCollectionFilter,
  renderProfileHeadersShop,
  previewProfileHeaderCosmetic,
  closeProfileHeaderPreviewModal,
  buyProfileHeaderCosmetic,
  equipProfileHeaderCosmetic,
  renderSettingsProfileHeadersBlock
} from './profile-headers-catalog.js';
import {
  bindCoreToMobileDrawer,
  getMobileNavLayout,
  getSidebarKeepFloatingDock,
  setSidebarKeepFloatingDock,
  getMobileDockDraggable,
  setMobileDockDraggable,
  resetMobileDockPosition,
  setMobileNavLayout,
  applyMobileNavLayoutToDOM,
  renderMobileFloatingDock,
  updateDockActiveIndicatorPosition,
  renderMobileContextSubNav,
  toggleMobileDockMoreSheet,
  openMobileDockMoreSheet,
  closeMobileDockMoreSheet,
  openMobileDrawer,
  closeMobileDrawer,
  toggleMobileDrawer,
  toggleDrawerGroup,
  toggleDrawerAccountsAccordion,
  handleMobileDrawerAction,
  renderMobileDrawerContent,
  getUnreadTelegraphCount
} from './mobile-drawer.js';

// -------------------------------------------------------------------------
// 1. FIREBASE INIT & SERVER TIME SYNC
// -------------------------------------------------------------------------
const extraFb = SECURITY_CONFIG.firebaseExtraConfig || {};
const firebaseConfig = {
  databaseURL: "https://mirobyte-bank-default-rtdb.firebaseio.com",
  ...(extraFb.apiKey ? { apiKey: extraFb.apiKey } : {}),
  ...(extraFb.authDomain ? { authDomain: extraFb.authDomain } : {}),
  ...(extraFb.projectId ? { projectId: extraFb.projectId } : {}),
  ...(extraFb.messagingSenderId ? { messagingSenderId: extraFb.messagingSenderId } : {}),
  ...(extraFb.appId ? { appId: extraFb.appId } : {})
};
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
initFirebaseAppCheck();
export const db = firebase.database();

let serverTimeOffset = 0;
export const getServerTime = () => Date.now() + serverTimeOffset;
export const serverTimestamp = () => firebase.database.ServerValue.TIMESTAMP;

db.ref('.info/serverTimeOffset').on('value', (snap) => {
  serverTimeOffset = Number(snap.val() || 0);
});

db.ref('.info/connected').on('value', (snap) => {
  updateOnlineIndicator(!!snap.val());
});

// V7.5.0: живая подписка на данные питомников для достижений MIROBYTE HONORS и профилей
db.ref('petsData').on('value', (snap) => {
  appData.petsData = snap.val() || {};
  if (typeof requestRender === 'function') requestRender();
});

export function runTransaction(refOrPath, transactionUpdateFn) {
  const targetRef = typeof refOrPath === 'string' ? db.ref(refOrPath) : refOrPath;
  return targetRef.transaction(transactionUpdateFn);
}


// -------------------------------------------------------------------------
// 2. СОСТОЯНИЕ ПРИЛОЖЕНИЯ, НАСТРОЙКИ И БЫСТРЫЙ КЭШ (MirobyteCache)
// -------------------------------------------------------------------------
export const userPrefs = {
  autoConvertUnits: localStorage.getItem('mb_pref_auto_convert_units') === 'true',
  autoOldRus: localStorage.getItem('mb_pref_auto_oldrus') === 'true',
  showXYGrid: localStorage.getItem('mb_pref_xy_grid') !== 'false',
  phoneShell: localStorage.getItem('mb_pref_phone_shell') === 'true'
};

if (userPrefs.phoneShell) document.body.classList.add('phone-shell-mode');

let initialCachedProfile = null;
try {
  initialCachedProfile = JSON.parse(localStorage.getItem('mirobyte_cached_profile') || 'null');
} catch (e) {}

export const state = {
  currentUser: localStorage.getItem('mirobyte_active_user') || null,
  cachedProfile: initialCachedProfile,
  isDemoMode: false,
  authMode: 'login',
  mailFilter: 'inbox',
  activeTelegraphPeer: null,
  treasuryMode: 'grant',
  activeTabName: 'dashboard',
  currentRoute: '/',
  currentMarketSubTab: 'jewelry',
  currentEarnSubTab: 'overview',
  currentAuctionSubMode: 'p2p',
  currentAdminSubTab: 'users',
  adminUserFilter: 'all',
  currentCasinoGame: 'mines',
  selectedMarketAssetId: 'SHRM',
  currentVaultFilter: 'all',
  currentPubProfileUser: null,
  currentPubProfileTab: 'business',
  marketSortOrder: 'default',
  garageClassFilter: 'all',
  jewelrySubFilter: 'all'
};

export const appData = {
  users: {},
  transactions: [],
  mailBox: {},
  messages: [],
  banknoteImages: {},
  cardDesigns: {},
  marketAssets: JSON.parse(JSON.stringify(DEFAULT_MARKET_ASSETS)),
  marketTrades: [],
  marketListings: {},
  p2pOffers: {},
  p2pAuctions: {},
  courtTransfers: {},
  loans: {},
  settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
  securityLogs: [],
  bankEmblemImage: localStorage.getItem('mirobyte_cached_emblem') || null,
  customMoneySupply: null,
  bankReserve: 5000000,
  decorationsCatalog: {},
  decorationInstances: {},
  petsData: {}
};

export const APP_VERSION = '11.2.0';
export const CACHE_SCHEMA_VERSION = 5;

export const MirobyteCache = (() => {
  const DB_NAME = 'MirobyteBankCacheDB';
  const STORE_NAME = 'snapshots';
  const LS_PREFIX = 'mb_cache_v2_';
  const SCHEMA_KEY = 'mb_cache_schema_ver';
  let dbPromise = null;

  // Безопасная очистка устаревших кэш-снимков при обновлении схемы (НЕ трогает сессию и настройки)
  function ensureCacheSchema() {
    try {
      const savedSchema = localStorage.getItem(SCHEMA_KEY);
      if (savedSchema === String(CACHE_SCHEMA_VERSION)) return;
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LS_PREFIX) && k !== LS_PREFIX + 'bankEmblemImage') {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => { try { localStorage.removeItem(k); } catch (e) {} });
      localStorage.setItem(SCHEMA_KEY, String(CACHE_SCHEMA_VERSION));
      openIDB().then((idb) => {
        if (!idb) return;
        try {
          const tx = idb.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
        } catch (e) {}
      }).catch(() => {});
    } catch (e) {}
  }

  function openIDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const idb = e.target.result;
          if (!idb.objectStoreNames.contains(STORE_NAME)) idb.createObjectStore(STORE_NAME);
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (err) { resolve(null); }
    });
    return dbPromise;
  }

  async function set(key, value) {
    try {
      if (['activeProfile', 'bankEmblemImage', 'marketAssets'].includes(key)) {
        localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
      }
    } catch (e) {}
    try {
      const idb = await openIDB();
      if (!idb) {
        try { localStorage.setItem(LS_PREFIX + key, JSON.stringify(value)); } catch (e) {}
        return;
      }
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
    } catch (e) {}
  }

  async function get(key) {
    try {
      const idb = await openIDB();
      if (idb) {
        const val = await new Promise((resolve) => {
          const tx = idb.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(key);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => resolve(undefined);
        });
        if (val !== undefined) return val;
      }
    } catch (e) {}
    try {
      const raw = localStorage.getItem(LS_PREFIX + key);
      return raw ? JSON.parse(raw) : undefined;
    } catch (e) { return undefined; }
  }

  ensureCacheSchema();
  return { set, get, schemaVersion: CACHE_SCHEMA_VERSION };
})();

async function checkAppVersionUpdate() {
  try {
    const resp = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!resp.ok) return;
    const info = await resp.json();
    if (info && info.version && info.version !== APP_VERSION) {
      window.__mbPendingAppUpdate = {
        version: String(info.version),
        releaseDate: String(info.releaseDate || ''),
        notes: String(info.notes || 'Доступна новая версия BANK OF MIROBYTE. Обновите страницу для применения изменений.')
      };
      if (typeof updateMessagesUnreadBadge === 'function') updateMessagesUnreadBadge();
    }
  } catch (e) {}
}

const activeOperationLocks = new Set();
const processedOperationIds = new Set();

export async function withOperationLock(lockKey, buttonEl, asyncFn) {
  if (guardDemoReadOnly()) return;
  const key = String(lockKey || 'global_op');
  if (activeOperationLocks.has(key)) return;
  activeOperationLocks.add(key);

  let originalHtml = null;
  if (buttonEl && buttonEl instanceof HTMLElement) {
    originalHtml = buttonEl.innerHTML;
    buttonEl.disabled = true;
    buttonEl.classList.add('pointer-events-none', 'opacity-60');
    buttonEl.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin mr-1"></i> Обработка...`;
  }

  try {
    return await asyncFn();
  } finally {
    setTimeout(() => {
      activeOperationLocks.delete(key);
      if (buttonEl && buttonEl instanceof HTMLElement) {
        buttonEl.disabled = false;
        buttonEl.classList.remove('pointer-events-none', 'opacity-60');
        if (originalHtml !== null && buttonEl.innerHTML.includes('Обработка...')) {
          buttonEl.innerHTML = originalHtml;
        }
      }
    }, 400);
  }
}

export function newOperationId(prefix = 'MB') {
  return `${prefix}-${getServerTime()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

// -------------------------------------------------------------------------
// 3. ДЕМО-РЕЖИМ (READ-ONLY) И ПОИСК ПОЛЬЗОВАТЕЛЕЙ
// -------------------------------------------------------------------------
const DEMO_USER_LOGIN = 'Гость_Комиссии';

export function createDemoGuestProfile() {
  const now = getServerTime();
  return {
    username: DEMO_USER_LOGIN,
    balance: 285000,
    isAdmin: false,
    isSuperAdmin: false,
    isOwner: false,
    registeredAt: 'Демо-сессия 2026',
    customStatus: 'Гостевой Инспектор Комиссии (Read-Only)',
    cardTheme: 'emerald',
    avatarFrame: 'imperial_gold',
    ownedFrames: ['imperial_gold', 'emerald_crown'],
    ownedTitles: ['title_boyar'],
    ownedCards: ['emerald', 'builtin_ruby'],
    portfolio: { SHRM: 45, MGLD: 20, MINT: 15 },
    portfolioMeta: {
      SHRM: { avgBuyPrice: 118, lastTradeMs: now - 60000 },
      MGLD: { avgBuyPrice: 245, lastTradeMs: now - 60000 },
      MINT: { avgBuyPrice: 176, lastTradeMs: now - 60000 }
    },
    businesses: {
      demo_slot_1: { typeId: 'chip_forge', level: 6, condition: 88, lastCollected: now - 4200 * 1000, openedAt: now - 86400000 * 5 },
      demo_slot_2: { typeId: 'crypto_manufactory', level: 4, condition: 42, lastCollected: now - 7200 * 1000, openedAt: now - 86400000 * 3 },
      demo_slot_3: { typeId: 'imperial_datacenter', level: 8, condition: 95, lastCollected: now - 5400 * 1000, openedAt: now - 86400000 * 2 }
    },
    realEstate: {
      re_sherman_penthouse: { count: 1, status: 'active', prepEndsAt: now - 3600000, lastCollected: now - 3600000 }
    },
    cosmicBases: {
      cos_vostok_spaceport: { mining: 2, research: 1, power: 2, lastCollected: now - 3600000 }
    },
    inventory: [
      {
        id: 'art_starry_night', instanceId: 'demo_art_1', category: 'art', title: '«Звёздная ночь»',
        desc: 'Винсент ван Гог (1889) • Демо-экспонат',
        artwork: 'https://commons.wikimedia.org/wiki/Special:FilePath/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg?width=600',
        boughtFrom: 'ИМПЕРАТОРСКИЙ ЭРМИТАЖ', price: 120000000, boughtAt: '2026'
      },
      {
        id: 'car_porshe_911_gt3', instanceId: 'demo_car_1', category: 'garage', title: 'Porshe 911 GT3 MiroRS',
        desc: 'Трековый спорткар • Демо-образец', condition: 84, lastServicedMs: now - 3600000 * 8,
        artwork: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80',
        boughtFrom: 'АВТОСАЛОН МИРОБАЙТ', price: 6000000, boughtAt: '2026'
      },
      {
        id: 'cos_vostok_spaceport', instanceId: 'demo_cos_1', category: 'cosmos', title: 'Орбитальный Космопорт «Восток-Миробайт»',
        desc: 'Межпланетный терминал • Базы: Добыча Ур.2, Лаборатория Ур.1, Энергоблок Ур.2',
        artwork: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80',
        boughtFrom: 'КОСМИЧЕСКАЯ ПАЛАТА', price: 150000000000, boughtAt: '2026'
      }
    ],
    polygonBoosters: { shield: 2, radar: 3 },
    stats: {
      income: { crafts: 194500, stocks: 68200, polygon: 42800, transfersIn: 115000 },
      expense: { craftsUpgradeAndSupply: 92400, stocksInvest: 51300, transfersOut: 34000 }
    }
  };
}

export function guardDemoReadOnly() {
  if (state.isDemoMode) {
    showToast('Демо-режим предназначен только для обзора интерфейса. Войдите в аккаунт для выполнения операций', 'info');
    return true;
  }
  return false;
}

export function enterDemoMode() {
  state.isDemoMode = true;
  state.currentUser = DEMO_USER_LOGIN;
  document.getElementById('demoModeActiveBanner')?.classList.remove('hidden');
  navigateRoute('/');
  renderCurrentView();
  showToast('Включён гостевой Демо-обзор (Read-Only). Все вкладки, Космо-базы и P2P-рынок доступны для просмотра!', 'info');
}

export function exitDemoModeToLogin() {
  state.isDemoMode = false;
  state.currentUser = null;
  document.getElementById('demoModeActiveBanner')?.classList.add('hidden');
  navigateRoute('/');
  renderCurrentView();
}

export function findUser(login) {
  if (!login) return null;
  const clean = login.trim().toLowerCase();
  if (state.isDemoMode && clean === DEMO_USER_LOGIN.toLowerCase()) {
    return createDemoGuestProfile();
  }
  if (appData.users[clean]) return appData.users[clean];
  const key = Object.keys(appData.users).find(k => k.toLowerCase() === clean);
  return key ? appData.users[key] : null;
}

export function getSystemOwner() {
  const key = Object.keys(appData.users).find(k => appData.users[k].isOwner === true || k.toLowerCase() === OWNER_USERNAME.toLowerCase());
  return key ? appData.users[key] : null;
}

export function isCurrentUserOwner() {
  if (state.isDemoMode || !state.currentUser) return false;
  const u = findUser(state.currentUser);
  return !!(u && (u.isOwner || u.username.toLowerCase() === OWNER_USERNAME.toLowerCase()));
}

export function isCurrentUserAdmin() {
  if (state.isDemoMode || !state.currentUser) return false;
  const u = findUser(state.currentUser);
  return !!(u && (u.isAdmin || u.isOwner || u.username.toLowerCase() === OWNER_USERNAME.toLowerCase()));
}

export function isCurrentUserSuperAdmin() {
  if (state.isDemoMode || !state.currentUser) return false;
  const u = findUser(state.currentUser);
  return !!(u && (u.isSuperAdmin || u.isOwner || u.username.toLowerCase() === OWNER_USERNAME.toLowerCase()));
}

export function getEffectiveTaxPercent() {
  const ev = appData.settings?.activeEvent;
  if (ev && ev.active && ev.type === 'financial_storm') return 0;
  return Number(appData.settings?.economy?.taxPercent ?? 5);
}

export function getBusinessCatalog() {
  return mergeBusinessCatalogWithDefaults(appData.settings?.business?.catalog);
}

// -------------------------------------------------------------------------
// 4. АТОМАРНЫЕ ТРАНЗАКЦИИ, ЛОГИ И ЗАПИСЬ СТАТИСТИКИ
// -------------------------------------------------------------------------
export async function atomicBalanceChange(username, delta, options = {}) {
  if (guardDemoReadOnly()) return false;
  const opId = options.operationId || null;
  if (opId && processedOperationIds.has(opId)) return false;
  const cleanDelta = Math.round(Number(delta || 0));
  if (!Number.isSafeInteger(cleanDelta) || cleanDelta === 0) return false;

  const key = normalizeLogin(username);
  const ref = db.ref(`bankData/users/${key}/balance`);
  const result = await runTransaction(ref, balance => {
    const current = Math.round(Number(balance || 0));
    if (!Number.isSafeInteger(current) || current < 0) return;
    if (options.requireFunds && current < Math.abs(cleanDelta)) return;
    const next = Math.max(0, Math.round(current + cleanDelta));
    if (!Number.isSafeInteger(next)) return;
    return next;
  });
  if (result.committed && opId) processedOperationIds.add(opId);
  return result.committed;
}

export async function addTreasuryTaxOrProfit(amount) {
  if (state.isDemoMode) return;
  const clean = Math.round(Number(amount || 0));
  if (!Number.isSafeInteger(clean) || clean <= 0) return;
  await runTransaction(db.ref('bankData/bankReserve'), v => Math.round(Number(v || 0)) + clean);
}

export async function recordPlayerFinancialStat(username, group, category, amount) {
  if (state.isDemoMode || !username) return;
  const cleanAmt = Math.round(Number(amount || 0));
  if (!Number.isSafeInteger(cleanAmt) || cleanAmt <= 0) return;
  const uKey = normalizeLogin(username);
  const statRef = db.ref(`bankData/users/${uKey}/stats/${group}/${category}`);
  try {
    await runTransaction(statRef, (cur) => Math.round(Number(cur || 0)) + cleanAmt);
  } catch (e) {}
}

export async function logSecurityEvent(title, details, level = 'info') {
  if (state.isDemoMode) return;
  const id = newOperationId('SEC');
  await db.ref(`bankData/securityLogs/${id}`).set({
    id, title: String(title || '').slice(0, 120), details: String(details || '').slice(0, 300),
    level, timestamp: new Date(getServerTime()).toLocaleTimeString('ru-RU'), timestampMs: serverTimestamp()
  });
}

export function guardAdminAction(requireSuper = false) {
  if (guardDemoReadOnly()) return false;
  const allowed = requireSuper
    ? (isCurrentUserSuperAdmin() || isCurrentUserOwner())
    : (isCurrentUserAdmin() || isCurrentUserSuperAdmin() || isCurrentUserOwner());
  if (!allowed) {
    logSecurityEvent('Попытка вызова Admin API', `@${state.currentUser || 'guest'} попытался вызвать защищённую функцию`, 'warn');
    showToast('Доступ строго запрещён Службой Безопасности Банка!', 'error');
    return false;
  }
  return true;
}

export function addSystemMessage(toUser, title, text) {
  if (state.isDemoMode) return Promise.resolve();
  const id = newOperationId('MSG');
  return db.ref(`bankData/messages/${id}`).set({
    id, to: toUser, title, text, read: false,
    timestamp: new Date(getServerTime()).toLocaleString('ru-RU'),
    timestampMs: serverTimestamp()
  });
}

export function getUnreadMessagesCount(username) {
  if (!username || state.isDemoMode) return 0;
  if (typeof getNotificationsUnreadCount === 'function') {
    return getNotificationsUnreadCount(username);
  }
  const low = username.toLowerCase();
  return (appData.messages || []).filter(m => m.to && m.to.toLowerCase() === low && !m.read).length;
}

// -------------------------------------------------------------------------
// 5. ЗАДАЧА 2: РУЧНАЯ НАЛОГОВАЯ ДЕКЛАРАЦИЯ (72 ЧАСА) + ДОЛГОВАЯ РАСПИСКА
// -------------------------------------------------------------------------
let isWearCycleRunning = false;

/**
 * Фоновый цикл проверки ТО автомобилей (без автосписания налогов!):
 * - Инициализирует `taxCycleStartMs` для отсчёта 72 часов, если у игрока его ещё нет.
 * - Обновляет износ машин (при 0% машина списывается на металлолом).
 */
export async function runDeviceTaxAndCarWearCycle() {
  if (state.isDemoMode || !state.currentUser || isWearCycleRunning) return;
  const u = findUser(state.currentUser);
  if (!u || u.isBlocked) return;

  isWearCycleRunning = true;
  try {
    const uKey = normalizeLogin(u.username);
    const nowServer = getServerTime();
    const deviceNow = Date.now();

    // Инициализируем старт 72-часового налогового периода, если его ещё нет в профиле
    if (!u.taxCycleStartMs) {
      await db.ref(`bankData/users/${uKey}/taxCycleStartMs`).set(nowServer);
    }

    // Проверка износа автомобилей в гараже (при 0% — списание на металлолом)
    const lsWearKey = `mb_device_car_wear_ts_${uKey}`;
    let lastWearMs = Number(localStorage.getItem(lsWearKey) || u.lastCarWearCheckMs || deviceNow);
    if (!localStorage.getItem(lsWearKey)) localStorage.setItem(lsWearKey, String(deviceNow));

    if (Array.isArray(u.inventory) && u.inventory.some(x => x && x.category === 'garage')) {
      const elapsedWearHours = (deviceNow - lastWearMs) / 3600000;
      if (elapsedWearHours >= 0.25) {
        const updatedInv = [];
        const scrappedTitles = [];
        u.inventory.forEach(item => {
          if (!item || item.category !== 'garage') {
            updatedInv.push(item);
            return;
          }
          const curCond = getCarCurrentCondition(item, deviceNow);
          if (curCond <= 0) {
            scrappedTitles.push(item.title);
          } else {
            updatedInv.push({ ...item, condition: curCond, lastServicedMs: deviceNow });
          }
        });

        localStorage.setItem(lsWearKey, String(deviceNow));
        await db.ref(`bankData/users/${uKey}/inventory`).set(cleanFirebaseObject(updatedInv));
        await db.ref(`bankData/users/${uKey}/lastCarWearCheckMs`).set(deviceNow);

        if (scrappedTitles.length > 0) {
          const msg = `Ваш автомобиль (${scrappedTitles.join(', ')}) достиг 0% состояния и был безвозвратно списан на металлолом!`;
          await addSystemMessage(u.username, '💥 Списание авто в металлолом (0% состояние)', msg);
          showToast(msg, 'error');
        }
      }
    }
  } finally {
    isWearCycleRunning = false;
  }
}

/**
 * 1) Ручная отправка налоговой декларации («Отправить в закон») и полная оплата налога за период:
 */
export async function submitManualTaxDeclaration(btnEl = null) {
  return withOperationLock('manual_tax_declare', btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;

    const now = getServerTime();
    const taxDecl = calculateUserTaxDeclaration(u, appData.loans, appData.settings, now, state.isDemoMode);
    const amountDue = taxDecl.accumulatedTax;

    if (amountDue <= 0) {
      return showToast('У вас пока нет накопленного налога к оплате!', 'info');
    }

    if ((u.balance || 0) < amountDue) {
      return showToast(`Недостаточно средств (${formatBaity(amountDue)})! Нажмите ниже «Выписать долговую расписку», чтобы разморозить доход и платить по частям!`, 'error');
    }

    const opId = newOperationId('TAXDECL');
    const paidOk = await atomicBalanceChange(u.username, -amountDue, { requireFunds: true, operationId: opId });
    if (!paidOk) return showToast('Не удалось списать сумму налога!', 'error');

    await addTreasuryTaxOrProfit(amountDue);
    await recordPlayerFinancialStat(u.username, 'expense', 'craftsUpgradeAndSupply', amountDue);

    const uKey = normalizeLogin(u.username);
    await db.ref(`bankData/users/${uKey}`).update({
      taxCycleStartMs: now,
      lastTaxBillMs: now,
      confiscationWarned: false
    });

    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId,
      from: u.username,
      to: 'НАЛОГОВАЯ ПАЛАТА ИМПЕРИИ',
      amount: amountDue,
      comment: '📜 Ручная подача и оплата налоговой декларации (цикл 72ч обновлён)',
      timestamp: new Date(now).toLocaleString('ru-RU'),
      timestampMs: serverTimestamp()
    });

    incrementDailyQuestProgress(u.username, 'collect');
    showToast(`📜 Налоговая декларация (${formatBaity(amountDue)}) отправлена в закон и оплачена! Таймер 72ч обновлён, все доходы активны!`, 'success');
    renderEarnAndLoansView();
    requestRender();
  });
}

/**
 * 2) Оформление Долговой расписки (Отсрочка на 72ч с разбивкой на 4 части):
 *    Сразу размораживает все бизнесы и сбрасывает таймер текущего налогового цикла!
 */
export async function issueTaxPromissoryNote72h(btnEl = null) {
  return withOperationLock('issue_tax_note_72h', btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;

    const now = getServerTime();
    const taxDecl = calculateUserTaxDeclaration(u, appData.loans, appData.settings, now, state.isDemoMode);
    const amountDue = taxDecl.accumulatedTax;

    if (amountDue <= 0) {
      return showToast('Накопленный налог равен 0 ฿ — расписка не требуется!', 'info');
    }

    if (taxDecl.activeTaxPromissoryNotes.length >= 2) {
      return showToast('У вас уже открыты 2 налоговые расписки с рассрочкой! Сначала погасите хотя бы одну часть.', 'error');
    }

    const totalWithSmallFee = Math.max(4, Math.round(amountDue * 1.05)); // +5% сбор за рассрочку
    const noteId = newOperationId('TAXNOTE72');
    const uKey = normalizeLogin(u.username);

    const noteRecord = {
      id: noteId,
      borrower: u.username,
      principal: amountDue,
      interestPct: 5,
      totalRepay: totalWithSmallFee,
      remainingAmount: totalWithSmallFee,
      installmentsTotal: TAX_NOTE_INSTALLMENTS_COUNT,
      installmentsPaid: 0,
      isInstallmentTaxNote: true,
      reason: `✍️ Налоговая расписка в ${TAX_NOTE_INSTALLMENTS_COUNT} части (отсрочка 72ч)`,
      issuedBy: 'НАЛОГОВАЯ ПАЛАТА',
      createdAt: new Date(now).toLocaleString('ru-RU'),
      createdAtMs: now,
      dueAtMs: now + TAX_DECLARATION_PERIOD_MS,
      status: 'active'
    };

    await db.ref(`bankData/loans/${noteId}`).set(cleanFirebaseObject(noteRecord));
    // Сбрасываем таймер 72ч и обновляем `lastCollected` у бизнесов, чтобы они сразу начали капать без потерь
    const updates = {
      [`bankData/users/${uKey}/taxCycleStartMs`]: now,
      [`bankData/users/${uKey}/lastTaxBillMs`]: now
    };
    if (u.businesses && typeof u.businesses === 'object') {
      Object.keys(u.businesses).forEach(slotKey => {
        if (taxDecl.isIncomeFrozen) {
          updates[`bankData/users/${uKey}/businesses/${slotKey}/lastCollected`] = now;
        }
      });
    }
    await db.ref().update(updates);

    await addSystemMessage(
      u.username,
      '✍️ Выписана Долговая расписка (Доходы разморожены!)',
      `Накопленный налог оформлен в долговую расписку на ${formatBaity(totalWithSmallFee)} с разбивкой на ${TAX_NOTE_INSTALLMENTS_COUNT} части. Бизнесы и доходы сразу разморожены! Выплачивайте расписку частями в течение следующих 72 часов.`
    );

    showToast(`✍️ Долговая расписка оформлена! Бизнесы разморожены — выплачивайте долг в ${TAX_NOTE_INSTALLMENTS_COUNT} части!`, 'success');
    renderEarnAndLoansView();
    requestRender();
  });
}

/**
 * 3) Поэтапная выплата Долговой расписки (1 часть из 4 или весь остаток сразу):
 */
export async function payTaxNoteInstallmentPart(noteId, payAll = false, btnEl = null) {
  return withOperationLock(`pay_tax_part_${noteId}`, btnEl, async () => {
    if (!state.currentUser) return;
    const note = appData.loans?.[noteId];
    if (!note || note.status !== 'active') return showToast('Расписка уже закрыта!', 'info');

    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;

    const totalParts = Number(note.installmentsTotal || TAX_NOTE_INSTALLMENTS_COUNT);
    const paidParts = Number(note.installmentsPaid || 0);
    const leftParts = Math.max(1, totalParts - paidParts);
    const remAmt = Math.max(1, Number(note.remainingAmount || note.totalRepay || 0));

    const payAmount = (payAll || leftParts <= 1)
      ? remAmt
      : Math.max(1, Math.ceil(remAmt / leftParts));

    if ((u.balance || 0) < payAmount) {
      return showToast(`Недостаточно средств на балансе! Требуется ${formatBaity(payAmount)}.`, 'error');
    }

    const opId = newOperationId('TAXPART');
    const paidOk = await atomicBalanceChange(u.username, -payAmount, { requireFunds: true, operationId: opId });
    if (!paidOk) return;

    await addTreasuryTaxOrProfit(payAmount);
    await recordPlayerFinancialStat(u.username, 'expense', 'craftsUpgradeAndSupply', payAmount);

    const newRem = Math.max(0, remAmt - payAmount);
    const newPaidParts = paidParts + 1;

    if (newRem <= 0 || newPaidParts >= totalParts || payAll) {
      await db.ref(`bankData/loans/${noteId}`).remove();
      showToast(`🎉 Долговая расписка полностью погашена (${formatBaity(payAmount)})!`, 'success');
    } else {
      await db.ref(`bankData/loans/${noteId}`).update({
        remainingAmount: newRem,
        installmentsPaid: newPaidParts
      });
      showToast(`✅ Оплачена часть ${newPaidParts}/${totalParts} (${formatBaity(payAmount)})! Остаток: ${formatBaity(newRem)}.`, 'success');
    }

    renderEarnAndLoansView();
    requestRender();
  });
}

// -------------------------------------------------------------------------
// 6. ЗАДАЧА 3: ПОЛНОСТЬЮ ИСПРАВЛЕННЫЙ 24Ч P2P-АУКЦИОН И СУД
// -------------------------------------------------------------------------
let pendingDirectOfferPayload = null;

export function openP2PDirectOfferModal(ownerUsername, assetCategory, assetKey, title, level, condition, valuation) {
  if (guardDemoReadOnly()) return;
  if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
  if (normalizeLogin(ownerUsername) === normalizeLogin(state.currentUser)) return showToast('Это ваш собственный актив!', 'info');

  pendingDirectOfferPayload = {
    seller: ownerUsername,
    buyer: state.currentUser,
    assetCategory,
    assetKey,
    title,
    level: Number(level || 1),
    condition: Number(condition ?? 100),
    valuation: Number(valuation || 1000)
  };

  document.getElementById('p2pOfferTargetAssetTitle').innerText = `Купить «${title}» у @${ownerUsername}`;
  document.getElementById('p2pOfferTargetSub').innerText = `Уровень: ${level} • Состояние: ${condition}% • Оценка: ${formatBaity(valuation)}`;
  document.getElementById('p2pDirectOfferAmount').value = Math.max(100, Math.round(valuation * 0.85));

  const modal = document.getElementById('p2pDirectOfferModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function closeP2PDirectOfferModal() {
  const modal = document.getElementById('p2pDirectOfferModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

export async function submitDirectP2POffer(e) {
  e.preventDefault();
  const btn = document.getElementById('p2pOfferSubmitBtn');
  return withOperationLock('submit_p2p_offer', btn, async () => {
    if (!pendingDirectOfferPayload || !state.currentUser) return;
    const u = findUser(state.currentUser);
    const amount = parseStrictPositiveInt(document.getElementById('p2pDirectOfferAmount')?.value);
    if (!u || amount === null) return showToast('Введите корректную целую сумму предложения!', 'error');
    if ((u.balance || 0) < amount) return showToast(`На вашем счету недостаточно средств (${formatBaity(amount)})!`, 'error');

    const offerId = newOperationId('P2POFF');
    const offerObj = cleanFirebaseObject({
      id: offerId,
      ...pendingDirectOfferPayload,
      offerPrice: amount,
      status: 'pending',
      createdAtMs: getServerTime(),
      createdAt: new Date(getServerTime()).toLocaleString('ru-RU')
    });

    await db.ref(`bankData/p2pOffers/${offerId}`).set(offerObj);
    await addSystemMessage(
      pendingDirectOfferPayload.seller,
      `🤝 Предложение о покупке актива «${pendingDirectOfferPayload.title}»`,
      `Гражданин @${u.username} предлагает купить ваш актив «${pendingDirectOfferPayload.title}» (Ур.${pendingDirectOfferPayload.level}) за ${formatBaity(amount)}. Подтвердите или отклоните сделку во вкладке «Мой Кошелёк»!`
    );

    closeP2PDirectOfferModal();
    showToast(`Предложение на ${formatBaity(amount)} отправлено владельцу @${pendingDirectOfferPayload.seller}!`, 'success');
  });
}

/**
 * Исправленное извлечение ЛЮБОГО актива (Бизнес, Недвижимость, Космос, Автопарк, Искусство, Рынок)
 * с очисткой от undefined для 100% надёжной записи в Firebase!
 */
export async function extractAssetFromSellerForCourt(sellerObj, assetCategory, assetKey) {
  if (!sellerObj || !assetCategory || !assetKey) return null;
  const sKey = normalizeLogin(sellerObj.username);
  const now = getServerTime();

  if (assetCategory === 'business') {
    const bData = sellerObj.businesses?.[assetKey];
    if (!bData) return null;
    const cfg = getBusinessCatalog().find(c => c.id === (bData.typeId || assetKey));
    const cond = computeEffectiveSlotCondition(bData, now);
    await db.ref(`bankData/users/${sKey}/businesses/${assetKey}`).remove();
    return cleanFirebaseObject({
      category: 'business',
      title: cfg ? cfg.name : 'Предприятие',
      level: Number(bData.level || 1),
      condition: cond,
      payload: {
        typeId: bData.typeId || (cfg ? cfg.id : 'chip_forge'),
        level: Number(bData.level || 1),
        condition: cond,
        lastCollected: now,
        openedAt: Number(bData.openedAt || now)
      },
      valuation: cfg ? calculateTotalBusinessInvestment(cfg, bData.level || 1) : 10000
    });
  }

  if (assetCategory === 'realestate') {
    const rData = sellerObj.realEstate?.[assetKey];
    const cfg = REAL_ESTATE_CATALOG.find(c => c.id === assetKey);
    if (!rData || Number(rData.count || 0) <= 0 || !cfg) return null;
    if (Number(rData.count) <= 1) await db.ref(`bankData/users/${sKey}/realEstate/${assetKey}`).remove();
    else await db.ref(`bankData/users/${sKey}/realEstate/${assetKey}/count`).set(Number(rData.count) - 1);
    return cleanFirebaseObject({
      category: 'realestate',
      reId: cfg.id,
      title: cfg.title,
      level: 1,
      condition: 100,
      payload: { status: rData.status || 'active', prepEndsAt: Number(rData.prepEndsAt || 0), lastCollected: now },
      valuation: getDynamicShopPrice(cfg.id, cfg.price, 'realestate')
    });
  }

  if (assetCategory === 'decoration') {
    const instRef = db.ref(`bankData/decorationInstances/${assetKey}`);
    let lockedInst = null;
    const lockRes = await runTransaction(instRef, (cur) => {
      if (!cur || normalizeLogin(cur.owner || '') !== sKey) return;
      if (cur.lockedInAuctionId || cur.resellable === false) return;
      lockedInst = { ...cur };
      return { ...cur, lockedInAuctionId: 'PENDING_AUCTION' };
    });
    if (!lockRes.committed || !lockedInst) return null;

    await db.ref(`bankData/users/${sKey}/ownedDecorations/${assetKey}`).remove();
    // Снимаем украшение из активных слотов продавца
    const act = sellerObj.activeDecorations || {};
    const nextAct = {
      avatar_badge: act.avatar_badge === assetKey ? null : (act.avatar_badge || null),
      avatar_frame: act.avatar_frame === assetKey ? null : (act.avatar_frame || null),
      name_tag: act.name_tag === assetKey ? null : (act.name_tag || null),
      showcase: Array.isArray(act.showcase) ? act.showcase.filter(id => id !== assetKey) : []
    };
    await db.ref(`bankData/users/${sKey}/activeDecorations`).set(cleanFirebaseObject(nextAct));

    const snap = lockedInst.snapshot || {};
    return cleanFirebaseObject({
      category: 'decoration',
      instanceId: assetKey,
      title: `${snap.sticker || '💎'} ${snap.title || 'Драгоценность'}`,
      level: 1,
      condition: 100,
      payload: { decorationInstance: cleanFirebaseObject({ ...lockedInst, lockedInAuctionId: null }) },
      valuation: Math.max(100, Number(lockedInst.purchasePrice || 1000))
    });
  }

  // Для космоса, автомобилей из гаража, картин и рыночных предметов — ищем в массиве inventory
  const inv = Array.isArray(sellerObj.inventory) ? [...sellerObj.inventory] : [];
  const idx = inv.findIndex((x, i) => {
    if (!x) return false;
    const xCat = x.category || 'bazaar';
    const xKey = x.instanceId || x.id || `inv_${i}`;
    return xKey === assetKey || x.id === assetKey || (xCat === assetCategory && x.title === assetKey);
  });

  if (idx === -1) return null;
  const item = inv[idx];
  inv.splice(idx, 1);
  await db.ref(`bankData/users/${sKey}/inventory`).set(cleanFirebaseObject(inv));

  if (assetCategory === 'cosmos' || item.category === 'cosmos') {
    const basesData = sellerObj.cosmicBases?.[item.id] || { mining: 0, research: 0, power: 0 };
    const totalBaseLvl = Number(basesData.mining || 0) + Number(basesData.research || 0) + Number(basesData.power || 0);
    return cleanFirebaseObject({
      category: 'cosmos',
      cosId: item.id,
      title: item.title || 'Космическая локация',
      level: Math.max(1, totalBaseLvl),
      condition: 100,
      payload: {
        invItem: cleanFirebaseObject(item),
        bases: {
          mining: Number(basesData.mining || 0),
          research: Number(basesData.research || 0),
          power: Number(basesData.power || 0)
        }
      },
      valuation: Number(item.price || 150000000000)
    });
  }

  // Автомобили (garage), Искусство (art), Товары (bazaar)
  const isCar = assetCategory === 'garage' || item.category === 'garage';
  const cond = isCar ? getCarCurrentCondition(item, Date.now()) : 100;
  return cleanFirebaseObject({
    category: item.category || assetCategory || 'bazaar',
    title: item.title || 'Предмет Сокровищницы',
    level: 1,
    condition: cond,
    payload: {
      invItem: cleanFirebaseObject({ ...item, condition: cond, lastServicedMs: Date.now() })
    },
    valuation: Math.max(100, Number(item.price || 1000))
  });
}

export async function createCourtTransferRecord(sellerName, buyerName, category, extracted, dealPrice) {
  const now = getServerTime();
  const durationMs = dealPrice > 0
    ? calculateCourtTransferDurationMs(category, extracted.level, extracted.valuation)
    : 5000; // Если возврат лота без ставок — 5 секунд
  const courtId = newOperationId('COURT');

  const record = cleanFirebaseObject({
    id: courtId,
    seller: sellerName,
    buyer: buyerName,
    category,
    assetCategory: String(category || extracted?.category || 'bazaar'),
    title: extracted.title || 'Актив Империи',
    level: Number(extracted.level || 1),
    condition: Number(extracted.condition ?? 100),
    extractedData: extracted,
    dealPrice: Number(dealPrice || 0),
    startedAtMs: now,
    endsAtMs: now + durationMs,
    status: 'in_court'
  });

  await db.ref(`bankData/courtTransfers/${courtId}`).set(record);
  await addSystemMessage(
    buyerName,
    `⚖️ Переоформление в суде: «${extracted.title}»`,
    `Объект «${extracted.title}» (Ур.${extracted.level || 1}, сост. ${extracted.condition ?? 100}%) поступил в Императорский Суд на переоформление. Время процедуры: ${formatDurationHuman(durationMs)}. Все улучшения полностью сохранены!`
  );
}

export function countUserEffectiveBusinessSlots(userObj, auctionsMap = null, courtMap = null, settingsObj = null) {
  if (!userObj || !userObj.username) return 0;
  const uLow = normalizeLogin(userObj.username);
  const activeCount = getUserBusinessSlotsEntries(userObj, settingsObj || appData?.settings).length;
  const aucs = Object.values(auctionsMap || appData?.p2pAuctions || {});
  const inAuctionCount = aucs.filter(a =>
    a && a.status === 'active' && a.category === 'business' && normalizeLogin(a.seller) === uLow
  ).length;
  const courts = Object.values(courtMap || appData?.courtTransfers || {});
  const inCourtCount = courts.filter(t =>
    t && t.status === 'in_court' && (t.category === 'business' || t.extractedData?.category === 'business') && normalizeLogin(t.buyer) === uLow
  ).length;
  return activeCount + inAuctionCount + inCourtCount;
}

async function grantOrFreezeBusinessSlot(targetUserKey, targetUsername, slotKey, businessPayload) {
  let placedInActive = false;
  const safeBiz = cleanFirebaseObject({
    typeId: businessPayload.typeId,
    level: Number(businessPayload.level || 1),
    condition: Number(businessPayload.condition ?? 100),
    lastCollected: Number(businessPayload.lastCollected || getServerTime()),
    openedAt: Number(businessPayload.openedAt || getServerTime())
  });

  const tx = await runTransaction(db.ref(`bankData/users/${targetUserKey}/businesses`), (cur) => {
    const map = (cur && typeof cur === 'object') ? { ...cur } : {};
    const activeCount = Object.values(map).filter(b => b && Number(b.level || 0) >= 1).length;
    if (activeCount >= MAX_USER_BUSINESSES) {
      placedInActive = false;
      return undefined; // Превышение лимита слотов — отменяем запись в активные businesses
    }
    map[slotKey] = safeBiz;
    placedInActive = true;
    return cleanFirebaseObject(map);
  });

  if (tx.committed && placedInActive) {
    return { status: 'active', slotKey };
  }

  // Безопасный резерв Суда: актив не теряется, но и не обходит лимит 10 предприятий
  await db.ref(`bankData/users/${targetUserKey}/frozenBusinesses/${slotKey}`).set(cleanFirebaseObject({
    ...safeBiz,
    frozenReason: 'slot_limit_exceeded',
    frozenAtMs: getServerTime()
  }));
  await addSystemMessage(
    targetUsername,
    '⚖️ Предприятие помещено в Резерв Суда',
    `У вас уже занято максимум предприятий (${MAX_USER_BUSINESSES}/${MAX_USER_BUSINESSES}). Возвращённое предприятие сохранено в Резерве Суда и не приносит доход до освобождения слота.`
  ).catch(() => {});
  return { status: 'frozen', slotKey };
}

async function restoreAuctionAssetToSeller(seller, category, assetKey, extracted) {
  const sellerKey = normalizeLogin(seller.username);
  const sellerRef = db.ref(`bankData/users/${sellerKey}`);

  if (category === 'business') {
    const payload = extracted.payload || {};
    await grantOrFreezeBusinessSlot(sellerKey, seller.username, assetKey, payload);
    return;
  }

  if (category === 'realestate') {
    const ref = sellerRef.child(`realEstate/${assetKey}`);
    const result = await ref.transaction(current => {
      const restored = current && typeof current === 'object' ? { ...current } : {};
      restored.count = Number(restored.count || 0) + 1;
      restored.status = restored.status || extracted.payload?.status || 'active';
      restored.prepEndsAt = Number(restored.prepEndsAt || extracted.payload?.prepEndsAt || 0);
      restored.lastCollected = Number(restored.lastCollected || extracted.payload?.lastCollected || 0);
      return restored;
    });
    if (!result.committed) throw new Error('Failed to restore real estate asset');
    return;
  }

  if (category === 'decoration' && extracted.payload?.decorationInstance) {
    const inst = cleanFirebaseObject({ ...extracted.payload.decorationInstance, owner: seller.username, lockedInAuctionId: null, isPermanent: true });
    await db.ref(`bankData/decorationInstances/${inst.instanceId}`).set(inst);
    await sellerRef.child(`ownedDecorations/${inst.instanceId}`).set(inst);
    return;
  }

  const item = extracted.payload?.invItem;
  if (!item) throw new Error('Extracted inventory item is unavailable');
  const ref = sellerRef.child('inventory');
  const result = await ref.transaction(current => {
    const inventory = Array.isArray(current) ? current : [];
    const itemId = item.instanceId || item.id;
    if (itemId && inventory.some(existing => existing && (existing.instanceId === itemId || existing.id === itemId))) {
      return inventory;
    }
    return [item, ...inventory];
  });
  if (!result.committed) throw new Error('Failed to restore inventory asset');
}

export async function respondToP2POffer(offerId, accept, btnEl = null) {
  return withOperationLock(`resp_p2p_${offerId}`, btnEl, async () => {
    const offer = appData.p2pOffers?.[offerId];
    if (!offer || offer.status !== 'pending') return showToast('Предложение уже неактуально!', 'info');
    if (!state.currentUser || normalizeLogin(state.currentUser) !== normalizeLogin(offer.seller)) return;

    if (!accept) {
      const rejection = await runTransaction(db.ref(`bankData/p2pOffers/${offerId}`), cur =>
        cur && cur.status === 'pending' ? null : undefined
      );
      if (rejection.committed) {
        await addSystemMessage(offer.buyer, '❌ Отказ по сделке', `@${offer.seller} отклонил ваше предложение по покупке «${offer.title}».`);
        showToast('Предложение отклонено.', 'info');
      }
      return;
    }

    const seller = findUser(offer.seller);
    const buyer = findUser(offer.buyer);
    if (!seller || !buyer) return;
    const price = Math.round(Number(offer.offerPrice || 0));
    if ((buyer.balance || 0) < price) {
      return showToast(`У покупателя @${buyer.username} сейчас недостаточно средств!`, 'error');
    }

    let claimedOffer = null;
    const offerClaim = await runTransaction(db.ref(`bankData/p2pOffers/${offerId}`), cur => {
      if (!cur || cur.status !== 'pending') return;
      claimedOffer = cur;
      return null;
    });
    if (!offerClaim.committed) return showToast('Предложение уже обработано!', 'info');
    const claimed = claimedOffer || offer;
    if (normalizeLogin(claimed.seller) !== normalizeLogin(offer.seller) ||
        normalizeLogin(claimed.buyer) !== normalizeLogin(offer.buyer)) {
      return;
    }

    const extracted = await extractAssetFromSellerForCourt(seller, offer.assetCategory, offer.assetKey);
    if (!extracted) {
      return showToast('Актив больше не найден у продавца!', 'error');
    }

    const opId = newOperationId('P2PDEAL');
    if (!await atomicBalanceChange(buyer.username, -price, { requireFunds: true, operationId: opId })) return;

    const fee = Math.max(1, Math.round(price * P2P_BANK_FEE_RATE));
    const sellerNet = Math.max(1, price - fee);
    await atomicBalanceChange(seller.username, sellerNet, { operationId: `${opId}_SELL` });
    await addTreasuryTaxOrProfit(fee);

    await recordPlayerFinancialStat(buyer.username, 'expense', 'transfersOut', price);
    await recordPlayerFinancialStat(seller.username, 'income', 'transfersIn', sellerNet);

    await createCourtTransferRecord(seller.username, buyer.username, offer.assetCategory, extracted, price);

    showToast(`⚖️ Сделка заключена! Вы получили +${formatBaity(sellerNet)} (комиссия Банка 5%). Объект передан в Суд для переоформления!`, 'success');
  });
}

export async function submitCreateP2PAuction(e) {
  e.preventDefault();
  const btn = document.getElementById('p2pAuctionCreateBtn');
  return withOperationLock('create_p2p_auc', btn, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;

    const rawVal = document.getElementById('p2pAuctionAssetSelect')?.value || '';
    const pipeIdx = rawVal.indexOf('|');
    if (pipeIdx === -1) return showToast('Выберите актив для выставления на аукцион!', 'error');

    const category = rawVal.slice(0, pipeIdx);
    const assetKey = rawVal.slice(pipeIdx + 1);
    const startPrice = parseStrictPositiveInt(document.getElementById('p2pAuctionStartPrice')?.value);

    if (!category || !assetKey || startPrice === null) {
      return showToast('Проверьте выбранный актив и стартовую цену!', 'error');
    }

    const extracted = await extractAssetFromSellerForCourt(u, category, assetKey);
    if (!extracted) return showToast('Не удалось извлечь актив для аукциона! Обновите окно.', 'error');

    const now = getServerTime();
    const aucId = newOperationId('P2PAUC');
    const aucRecord = cleanFirebaseObject({
      id: aucId,
      seller: u.username,
      category: String(category),
      assetCategory: String(category),
      title: extracted.title || 'Актив',
      level: Number(extracted.level || 1),
      condition: Number(extracted.condition ?? 100),
      extractedData: extracted,
      startPrice,
      currentBid: startPrice,
      highestBidder: null,
      startedAtMs: now,
      endsAtMs: now + 24 * 3600 * 1000,
      status: 'active'
    });

    try {
      await db.ref(`bankData/p2pAuctions/${aucId}`).set(aucRecord);
    } catch (error) {
      console.error('Failed to publish P2P auction', error);
      try {
        await restoreAuctionAssetToSeller(u, category, assetKey, extracted);
        showToast('Ошибка публикации лота в базе данных. Актив возвращён.', 'error');
      } catch (restoreError) {
        console.error('Failed to restore asset after P2P auction publication failure', restoreError);
        showToast('Ошибка публикации лота в базе данных. Актив возвращён.', 'error');
        showToast('Не удалось автоматически вернуть актив. Обратитесь к администратору.', 'error');
      }
      return;
    }
    closeCreateP2PAuctionModal();
    openMarketDirect('p2pauction');
    showToast(`🔨 Лот «${extracted.title}» успешно выставлен на 24-часовой Аукцион со стартом ${formatBaity(startPrice)}!`, 'success');
  });
}

export async function placeBidOnP2PAuction(aucId, btnEl = null) {
  return withOperationLock(`bid_p2p_auc_${aucId}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    const auc = appData.p2pAuctions?.[aucId];
    if (!u || u.isBlocked || !auc || auc.status !== 'active') return;
    if (normalizeLogin(u.username) === normalizeLogin(auc.seller)) return showToast('Нельзя делать ставки на собственный лот!', 'error');

    const inp = document.getElementById(`p2pBidInput_${aucId}`);
    const bidAmt = parseStrictPositiveInt(inp?.value);
    const minNext = auc.highestBidder ? Math.round(auc.currentBid * 1.05) : auc.startPrice;

    if (bidAmt === null || bidAmt < minNext || bidAmt <= Number(auc.currentBid || 0)) {
      return showToast(`Минимальная ставка: ${formatBaity(minNext)}!`, 'error');
    }
    if ((u.balance || 0) < bidAmt) return showToast('Недостаточно Байти на балансе!', 'error');

    const opId = newOperationId('P2PBID');

    if (!await atomicBalanceChange(u.username, -bidAmt, { requireFunds: true, operationId: opId })) return;

    let prevBidder = null;
    let prevAmt = 0;
    let rejectedBid = false;
    let endedAuction = false;
    let invalidAuction = false;
    let minTransactionBid = minNext;
    let txRes;
    try {
      txRes = await runTransaction(`bankData/p2pAuctions/${aucId}`, current => {
        if (!current || current.status !== 'active') {
          invalidAuction = true;
          return;
        }
        if (Number(current.endsAtMs || 0) <= getServerTime()) {
          endedAuction = true;
          return;
        }

        const currentBid = Number(current.currentBid || 0);
        minTransactionBid = current.highestBidder ? Math.round(currentBid * 1.05) : Number(current.startPrice || 0);
        if (bidAmt < minTransactionBid || bidAmt <= currentBid) {
          rejectedBid = true;
          return;
        }

        prevBidder = current.highestBidder || null;
        prevAmt = currentBid;
        return { ...current, currentBid: bidAmt, highestBidder: u.username };
      });
    } catch (error) {
      const refunded = await atomicBalanceChange(u.username, bidAmt, { operationId: `${opId}_REFUND_NEW` });
      console.error('Failed to update P2P auction bid', error);
      if (!refunded) return showToast('Ошибка обновления аукциона, возврат средств не прошёл. Обратитесь к администратору.', 'error');
      return showToast('Не удалось обновить аукцион. Средства возвращены.', 'error');
    }

    if (!txRes.committed) {
      const refunded = await atomicBalanceChange(u.username, bidAmt, { operationId: `${opId}_REFUND_NEW` });
      if (!refunded) return showToast('Ставка не принята; возврат средств не прошёл. Обратитесь к администратору.', 'error');
      if (endedAuction) return showToast('Время аукциона истекло!', 'info');
      if (invalidAuction) return showToast('Лот больше не активен!', 'info');
      if (rejectedBid) return showToast(`Ставка уже перебита. Минимальная ставка: ${formatBaity(minTransactionBid)}!`, 'error');
      return showToast('Не удалось принять ставку. Средства возвращены.', 'error');
    }

    if (prevBidder && prevAmt > 0) {
      const refundedPrevBid = await atomicBalanceChange(prevBidder, prevAmt, { operationId: `${opId}_REFUND_PREV` });
      if (!refundedPrevBid) return showToast('Ставка принята, но возврат предыдущей ставки не прошёл. Обратитесь к администратору.', 'error');
      await addSystemMessage(prevBidder, `🔨 Ваша ставка на 24ч Аукционе перебита!`, `@${u.username} поставил ${formatBaity(bidAmt)} за лот «${auc.title}». Ваши ${formatBaity(prevAmt)} мгновенно возвращены на баланс.`);
    }

    showToast(`🔨 Ставка ${formatBaity(bidAmt)} на лот «${auc.title}» принята!`, 'success');
  });
}

const finalizingCourtSet = new Set();

export async function checkAndFinalizeCourtTransfers() {
  if (state.isDemoMode) return;
  const now = getServerTime();
  const list = Object.values(appData.courtTransfers || {});
  for (const item of list) {
    if (!item || item.status !== 'in_court' || now < Number(item.endsAtMs || 0)) continue;
    if (finalizingCourtSet.has(item.id)) continue;
    finalizingCourtSet.add(item.id);

    try {
      let claimedItem = null;
      const claim = await runTransaction(db.ref(`bankData/courtTransfers/${item.id}`), cur => {
        if (!cur || cur.status !== 'in_court' || Number(cur.endsAtMs || 0) > getServerTime()) return;
        claimedItem = cur;
        return null;
      });
      if (!claim.committed) continue;
      const claimed = claimedItem || item;
      const buyer = findUser(claimed.buyer);
      if (buyer) {
        const bKey = normalizeLogin(buyer.username);
        const ext = claimed.extractedData || {};

        if (ext.category === 'business') {
          const newSlotKey = `slot_${getServerTime()}_${Math.random().toString(36).slice(2, 5)}`;
          await grantOrFreezeBusinessSlot(bKey, buyer.username, newSlotKey, {
            ...(ext.payload || {}),
            lastCollected: getServerTime()
          });
        } else if (ext.category === 'realestate') {
          const inventoryNow = getServerTime();
          await runTransaction(db.ref(`bankData/users/${bKey}/realEstate/${ext.reId}`), cur => {
            const safe = cur && typeof cur === 'object' ? cur : {};
            return cleanFirebaseObject({
              ...safe,
              count: Number(safe.count || 0) + 1,
              status: 'active',
              prepEndsAt: 0,
              lastCollected: inventoryNow
            });
          });
        } else if (ext.category === 'decoration' && ext.payload?.decorationInstance) {
          const inst = cleanFirebaseObject({
            ...ext.payload.decorationInstance,
            owner: buyer.username,
            ownershipType: 'permanent',
            isPermanent: true,
            resellable: true,
            lockedInAuctionId: null,
            transferredAt: getServerTime()
          });
          await db.ref(`bankData/decorationInstances/${inst.instanceId}`).set(inst);
          await db.ref(`bankData/users/${bKey}/ownedDecorations/${inst.instanceId}`).set(inst);
        } else if (ext.category === 'cosmos') {
          await runTransaction(db.ref(`bankData/users/${bKey}/inventory`), cur => {
            const inv = Array.isArray(cur) ? [...cur] : [];
            if (ext.payload?.invItem) inv.unshift(cleanFirebaseObject(ext.payload.invItem));
            return cleanFirebaseObject(inv);
          });
          if (ext.payload?.bases) {
            await db.ref(`bankData/users/${bKey}/cosmicBases/${ext.cosId}`).set(cleanFirebaseObject({
              ...ext.payload.bases,
              lastCollected: getServerTime()
            }));
          }
        } else {
          await runTransaction(db.ref(`bankData/users/${bKey}/inventory`), cur => {
            const inv = Array.isArray(cur) ? [...cur] : [];
            if (ext.payload?.invItem) inv.unshift(cleanFirebaseObject(ext.payload.invItem));
            return cleanFirebaseObject(inv);
          });
        }

        await addSystemMessage(
          buyer.username,
          `🎉 Судебное переоформление завершено: «${claimed.title}»!`,
          `Суд завершил регистрацию права собственности! Объект «${claimed.title}» со всеми улучшениями передан в ваше владение.`
        );
      }
    } catch (e) {}
  }
}

const finalizingP2PAucSet = new Set();

export async function checkAndFinalizeExpiredP2PAuctions() {
  if (state.isDemoMode) return;
  const now = getServerTime();
  const list = Object.values(appData.p2pAuctions || {});
  for (const auc of list) {
    if (!auc || auc.status !== 'active' || now < Number(auc.endsAtMs || 0)) continue;
    if (finalizingP2PAucSet.has(auc.id)) continue;
    finalizingP2PAucSet.add(auc.id);

    try {
      let claimedAuction = null;
      const claim = await runTransaction(db.ref(`bankData/p2pAuctions/${auc.id}`), cur => {
        if (!cur || cur.status !== 'active' || Number(cur.endsAtMs || 0) > getServerTime()) return;
        claimedAuction = cur;
        return null;
      });
      if (!claim.committed) continue;
      const claimed = claimedAuction || auc;
      if (claimed.highestBidder) {
        const winBid = Number(claimed.currentBid || claimed.startPrice || 0);
        const fee = Math.max(1, Math.round(winBid * P2P_BANK_FEE_RATE));
        const sellerNet = Math.max(1, winBid - fee);

        await atomicBalanceChange(claimed.seller, sellerNet, { operationId: newOperationId('AUCWINSELL') });
        await addTreasuryTaxOrProfit(fee);
        await recordPlayerFinancialStat(claimed.seller, 'income', 'transfersIn', sellerNet);

        await createCourtTransferRecord(claimed.seller, claimed.highestBidder, claimed.category, claimed.extractedData, winBid);
      } else {
        await createCourtTransferRecord(claimed.seller, claimed.seller, claimed.category, claimed.extractedData, 0);
      }
    } catch (e) {}
  }
}
// -------------------------------------------------------------------------
// 7. ТО АВТОМОБИЛЕЙ, ПРОМЫСЛЫ, НЕДВИЖИМОСТЬ, КОСМО-БАЗЫ И ПРОДАЖА АКТИВОВ
// -------------------------------------------------------------------------
export async function serviceSingleCar(instanceIdOrId, btnEl = null) {
  return withOperationLock(`srv_car_${instanceIdOrId}`, btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || !Array.isArray(u.inventory)) return;
    const deviceNow = Date.now();
    const inv = [...u.inventory];
    const idx = inv.findIndex(x => x && x.category === 'garage' && (x.instanceId === instanceIdOrId || x.id === instanceIdOrId));
    if (idx === -1) return showToast('Автомобиль не найден!', 'error');

    const car = inv[idx];
    const cost = getCarServiceCost(car, appData.settings, deviceNow);
    if (cost <= 0) return showToast('Автомобиль в идеальном состоянии (100%)!', 'info');
    if ((u.balance || 0) < cost) return showToast(`Для прохождения ТО требуется ${formatBaity(cost)}!`, 'error');

    const opId = newOperationId('CARSRV');
    if (!await atomicBalanceChange(u.username, -cost, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(cost);
    await recordPlayerFinancialStat(u.username, 'expense', 'craftsUpgradeAndSupply', cost);

    inv[idx] = { ...car, condition: 100, lastServicedMs: deviceNow };
    await db.ref(`bankData/users/${normalizeLogin(u.username)}/inventory`).set(cleanFirebaseObject(inv));
    showToast(`🔧 Тех. обслуживание «${car.title}» выполнено до 100% (-${formatBaity(cost)})!`, 'success');
    requestRender();
  });
}

export async function serviceAllUserCars(btnEl = null) {
  return withOperationLock('srv_all_cars', btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || !Array.isArray(u.inventory)) return;
    const deviceNow = Date.now();
    const inv = [...u.inventory];
    let totalCost = 0;
    let servicedCount = 0;

    inv.forEach(item => {
      if (item && item.category === 'garage') {
        const c = getCarServiceCost(item, appData.settings, deviceNow);
        if (c > 0) {
          totalCost += c;
          servicedCount++;
        }
      }
    });

    if (servicedCount === 0) return showToast('Все автомобили в вашем гараже имеют состояние 100%!', 'info');
    if ((u.balance || 0) < totalCost) return showToast(`Для ТО всех ${servicedCount} авто требуется ${formatBaity(totalCost)}!`, 'error');

    const opId = newOperationId('ALLCARSRV');
    if (!await atomicBalanceChange(u.username, -totalCost, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(totalCost);
    await recordPlayerFinancialStat(u.username, 'expense', 'craftsUpgradeAndSupply', totalCost);

    const nextInv = inv.map(item => item && item.category === 'garage' ? { ...item, condition: 100, lastServicedMs: deviceNow } : item);
    await db.ref(`bankData/users/${normalizeLogin(u.username)}/inventory`).set(cleanFirebaseObject(nextInv));
    showToast(`🔧 ТО всех автомобилей (${servicedCount} шт.) завершено за ${formatBaity(totalCost)}!`, 'success');
    requestRender();
  });
}

const finalizingUpgradesSet = new Set();

export async function checkAndFinalizeCompletedUpgrades(userObj) {
  if (state.isDemoMode || !userObj) return;
  const now = getServerTime(), uKey = normalizeLogin(userObj.username);
  if (userObj.businesses) {
    const slots = getUserBusinessSlotsEntries(userObj, appData.settings);
    for (const item of slots) {
      const endsAt = Number(item.data?.upgradeEndsAt || 0);
      const curLevel = Number(item.data?.level || 0);
      const lockId = `${uKey}_${item.slotKey}_${endsAt}`;
      if (endsAt > 0 && now >= endsAt && !finalizingUpgradesSet.has(lockId)) {
        finalizingUpgradesSet.add(lockId);
        const nextLvl = Math.min(MAX_BUSINESS_LEVEL, curLevel + 1);
        try {
          await db.ref(`bankData/users/${uKey}/businesses/${item.slotKey}`).update({ level: nextLvl, upgradeStartedAt: null, upgradeEndsAt: null });
          const branchHint = BRANCH_MILESTONES.includes(nextLvl) ? ' Доступен выбор ветки развития!' : '';
          showToast(`🏗️ Модернизация «${item.cfg.name}» завершена! Уровень ${nextLvl}!${branchHint}`, 'success');
        } catch (e) {}
      }
    }
  }

  // Завершение серверных таймеров строительства космических баз (1–5 ур.)
  if (userObj.cosmicBases && typeof userObj.cosmicBases === 'object') {
    for (const [cosId, cosData] of Object.entries(userObj.cosmicBases)) {
      const upgs = cosData && cosData.upgrades;
      if (!upgs || typeof upgs !== 'object') continue;
      const cfg = COSMIC_EMPIRE_CATALOG.find(c => c.id === cosId);
      for (const [baseKey, up] of Object.entries(upgs)) {
        const endsAt = Number(up?.endsAt || 0);
        if (endsAt <= 0 || now < endsAt) continue;
        const lockId = `cos_${uKey}_${cosId}_${baseKey}_${endsAt}`;
        if (finalizingUpgradesSet.has(lockId)) continue;
        finalizingUpgradesSet.add(lockId);
        const curLvl = Math.min(5, Math.max(0, Number(cosData[baseKey] || 0)));
        const nextLvl = Math.min(5, Math.max(curLvl + 1, Number(up?.targetLevel || curLvl + 1)));
        const bt = COSMIC_BASE_TYPES.find(b => b.key === baseKey);
        try {
          const updates = {};
          updates[baseKey] = nextLvl;
          updates[`upgrades/${baseKey}`] = null;
          if (!cosData.lastCollected) updates.lastCollected = now;
          await db.ref(`bankData/users/${uKey}/cosmicBases/${cosId}`).update(updates);
          cosData[baseKey] = nextLvl;
          delete cosData.upgrades[baseKey];
          showToast(`🛰️ Строительство «${bt?.name || baseKey}» (Ур.${nextLvl}/5) на «${cfg?.title || cosId}» завершено!`, 'success');
          if (state.currentRoute === '/torg' && state.currentMarketSubTab === 'cosmos') renderCosmicEmpireShop();
        } catch (e) {}
      }
    }
  }
}

export async function repairBusinessSlotCondition(slotKey, btnEl = null) {
  return withOperationLock(`repair_biz_${slotKey}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const targetSlot = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
    if (!targetSlot) return;

    const { cfg, data } = targetSlot;
    const now = getServerTime();
    const curCond = computeEffectiveSlotCondition(data, now);
    if (curCond >= 100) return showToast('Предприятие в идеальном состоянии (100%)!', 'info');

    const lvl = Number(data.level || 1);
    const cost = getSlotMaintenanceCost(cfg, lvl, curCond, appData.settings, data);
    if ((u.balance || 0) < cost) return showToast(`Для снабжения и ремонта требуется ${formatBaity(cost)}!`, 'error');

    const uKey = normalizeLogin(u.username);
    const userRef = db.ref(`bankData/users/${uKey}`);
    const txResult = await runTransaction(userRef, (userSnap) => {
      if (!userSnap) return userSnap;
      const bal = Math.round(Number(userSnap.balance || 0));
      if (bal < cost) return;
      if (!userSnap.businesses || !userSnap.businesses[slotKey]) return;
      userSnap.balance = bal - cost;
      userSnap.businesses[slotKey].condition = 100;
      userSnap.businesses[slotKey].lastServicedMs = now;
      if (!userSnap.stats) userSnap.stats = {};
      if (!userSnap.stats.expense) userSnap.stats.expense = {};
      userSnap.stats.expense.craftsUpgradeAndSupply = Math.round(Number(userSnap.stats.expense.craftsUpgradeAndSupply || 0)) + cost;
      return userSnap;
    });

    if (!txResult.committed) return showToast('Не удалось провести снабжение. Проверьте баланс!', 'error');
    await addTreasuryTaxOrProfit(cost);

    const opId = newOperationId('SUPPLY');
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: u.username, to: 'СЛУЖБА СНАБЖЕНИЯ ПРОМЫСЛОВ', amount: cost,
      comment: `Снабжение и ремонт «${cfg.name}» до 100%`, timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });

    showToast(`🔧 «${cfg.name}» снабжено и отремонтировано до 100% (-${formatBaity(cost)})!`, 'success');
    renderEarnAndLoansView();
  });
}

export function openNewBusinessRegistryModal() {
  if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
  const u = findUser(state.currentUser);
  if (!u) return;
  const slots = getUserBusinessSlotsEntries(u, appData.settings);
  const freeSlots = Math.max(0, MAX_USER_BUSINESSES - slots.length);
  const freeLbl = document.getElementById('modalFreeSlotsCount');
  if (freeLbl) freeLbl.innerText = String(freeSlots);

  const userNetWorth = calculateUserPortfolioValue(u, appData.marketAssets, appData.settings);
  const secretUnlocked = isSecretRegistryUnlocked(userNetWorth);
  const catalog = secretUnlocked ? [...getBusinessCatalog(), ...getDecodedSecretBusinesses(appData.settings)] : getBusinessCatalog();
  const grid = document.getElementById('newBusinessModalCatalogGrid');
  if (grid) {
    grid.innerHTML = catalog.map(cfg => {
      const sameTypeCount = slots.filter(s => s.typeId === cfg.id).length;
      const cost = Math.round(Number(cfg.baseCost || 150));
      const hourly = getBusinessHourlyIncome(cfg, 1, 100, appData.settings);
      const maxHourly20 = getBusinessHourlyIncome(cfg, MAX_BUSINESS_LEVEL, 100, appData.settings);
      const canAfford = (u.balance || 0) >= cost;
      const acc = getIndustryAccent(cfg.id);

      return `
        <div class="p-3.5 rounded-2xl bg-bank-darkest border flex flex-col justify-between space-y-2.5" style="border-color:${acc.c1}66;">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-start gap-2.5">
              <div class="w-10 h-10 rounded-xl bg-black border border-bank-gold/50 text-bank-gold flex items-center justify-center text-base flex-shrink-0"><i class="fa-solid ${sanitizeFaIcon(cfg.icon)}"></i></div>
              <div class="min-w-0">
                <span class="text-[9px] font-mono uppercase text-emerald-400 block">${escapeHtml(cfg.tier)}</span>
                <h4 class="font-royal font-bold text-xs sm:text-sm text-white">${escapeHtml(cfg.name)}</h4>
                <p class="text-[10px] text-emerald-400/70 mt-0.5">${escapeHtml(cfg.desc)}</p>
              </div>
            </div>
            ${sameTypeCount > 0 ? `<span class="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-400/50 text-emerald-300 font-mono text-[9px] font-bold">У вас: ${sameTypeCount}</span>` : ''}
          </div>
          <div class="pt-2 border-t border-bank-border/60 flex items-center justify-between text-xs gap-2">
            <div>
              <span class="text-[10px] text-emerald-400/70 block">Ур.1: <b class="text-emerald-300 font-mono">+${formatBaity(hourly)}/ч</b></span>
              <span class="text-[9px] text-bank-gold/80 font-mono block">Ур.20: +${formatBaity(maxHourly20)}/ч</span>
            </div>
            <button onclick="openNewBusinessInstance('${cfg.id}', this)" class="tap-btn px-3.5 py-1.5 rounded-xl font-royal font-black text-[11px] uppercase whitespace-nowrap ${canAfford && freeSlots > 0 ? 'bg-gradient-to-r from-bank-gold to-yellow-600 text-black shadow-md' : 'bg-bank-surface border border-bank-border text-emerald-400/60'}">
              Открыть (${formatBaity(cost)})
            </button>
          </div>
        </div>
      `;
    }).join('');
  }
  const modal = document.getElementById('newBusinessRegistryModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

export function closeNewBusinessRegistryModal() {
  const modal = document.getElementById('newBusinessRegistryModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

export function renderMarketBusinessesShop() {
  const grid = document.getElementById('marketBusinessesCatalogGrid');
  if (!grid) return;
  const u = state.isDemoMode ? createDemoGuestProfile() : findUser(state.currentUser);
  if (!u) return;
  const slots = getUserBusinessSlotsEntries(u, appData.settings);
  const freeSlots = Math.max(0, MAX_USER_BUSINESSES - slots.length);
  const freeLbl = document.getElementById('marketBizFreeSlotsCount');
  if (freeLbl) freeLbl.innerText = String(freeSlots);

  const userNetWorth = calculateUserPortfolioValue(u, appData.marketAssets, appData.settings);
  const secretUnlocked = isSecretRegistryUnlocked(userNetWorth);
  const baseCatalog = sortCatalogItemsByPrice(getBusinessCatalog(), cfg => Math.round(Number(cfg.baseCost || 150)));
  const secretCatalog = secretUnlocked ? sortCatalogItemsByPrice(getDecodedSecretBusinesses(appData.settings), cfg => Math.round(Number(cfg.baseCost || 150))) : [];
  const fullList = [...baseCatalog, ...secretCatalog];

  grid.innerHTML = fullList.map(cfg => {
    const sameTypeCount = slots.filter(s => s.typeId === cfg.id).length;
    const cost = Math.round(Number(cfg.baseCost || 150));
    const hourly = getBusinessHourlyIncome(cfg, 1, 100, appData.settings);
    const maxHourly20 = getBusinessHourlyIncome(cfg, MAX_BUSINESS_LEVEL, 100, appData.settings);
    const canAfford = (u.balance || 0) >= cost;
    const acc = getIndustryAccent(cfg.id);
    const isSecret = Boolean(cfg.secret);

    return `
      <div class="rm-biz-tile overflow-hidden" style="--ind-c1:${acc.c1};--ind-c2:${acc.c2};--ind-bg:${acc.bg};--ind-sheen:${acc.sheen};">
        <div class="mb-ind-head -mx-3.5 -mt-3.5 mb-2.5 px-3.5 pt-3 pb-2.5">
          <div class="mb-ind-bar"></div>
          <div class="flex items-start justify-between gap-2 relative z-10">
            <div class="w-9 h-9 rounded-xl flex items-center justify-center text-sm flex-shrink-0 border" style="background:rgba(0,0,0,0.42);border-color:${acc.c1}66;color:${acc.c2};">
              <i class="fa-solid ${sanitizeFaIcon(cfg.icon)}"></i>
            </div>
            <div class="flex flex-col items-end gap-1">
              <span class="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border" style="background:rgba(0,0,0,0.45);border-color:${acc.c1}66;color:${acc.c2};">${isSecret ? '👑 ' : ''}${escapeHtml(cfg.tier)}</span>
              ${sameTypeCount > 0 ? `<span class="px-2 py-0.5 rounded-full bg-bank-gold/20 border border-bank-gold/50 text-bank-gold font-mono text-[9px] font-bold">У вас: ${sameTypeCount}</span>` : ''}
            </div>
          </div>
          <div class="min-w-0 mt-2 relative z-10">
            <h4 class="font-extrabold text-sm text-white truncate">${escapeHtml(cfg.name)}</h4>
            <p class="text-[11px] text-white/75 mt-0.5 line-clamp-2">${escapeHtml(cfg.desc)}</p>
          </div>
        </div>
        <div class="rm-spec-chips">
          <div class="rm-spec-chip">
            <div class="text-[10px] text-emerald-400/75">Ур. 1</div>
            <div class="text-xs font-extrabold text-emerald-300 rm-num">+${formatBaity(hourly)}/ч</div>
          </div>
          <div class="rm-spec-chip">
            <div class="text-[10px] text-emerald-400/75">Макс. Ур.${MAX_BUSINESS_LEVEL}</div>
            <div class="text-xs font-extrabold text-bank-gold rm-num">+${formatBaity(maxHourly20)}/ч</div>
          </div>
        </div>
        <button type="button" onclick="openNewBusinessInstance('${cfg.id}', this)" class="tap-btn w-full py-2 px-3 rounded-xl font-extrabold text-xs flex items-center justify-between ${canAfford && freeSlots > 0 ? 'rm-cta-primary bg-bank-gold text-black shadow-md' : 'bg-bank-darkest border border-bank-border text-emerald-400/60'}">
          <span>Открыть бизнес</span>
          <span class="font-mono">${formatBaity(cost)}</span>
        </button>
      </div>
    `;
  }).join('');
}

export async function openNewBusinessInstance(typeId, btnEl = null) {
  return withOperationLock(`biz_open_${typeId}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в свой счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    let cfg = getBusinessCatalog().find(b => b.id === typeId);
    if (!cfg) {
      const userNetWorth = calculateUserPortfolioValue(u, appData.marketAssets, appData.settings);
      if (isSecretRegistryUnlocked(userNetWorth)) {
        cfg = getDecodedSecretBusinesses(appData.settings).find(b => b.id === typeId);
      }
    }
    if (!cfg) return;
    if (countUserEffectiveBusinessSlots(u, appData.p2pAuctions, appData.courtTransfers, appData.settings) >= MAX_USER_BUSINESSES) return showToast(`Все ${MAX_USER_BUSINESSES} слотов заняты (с учётом ваших лотов на аукционе и в Суде)!`, 'error');
    const cost = getBusinessUpgradeCost(cfg, 0);
    if ((u.balance || 0) < cost) return showToast(`Требуется ${formatBaity(cost)}.`, 'error');

    const uKey = normalizeLogin(u.username), now = getServerTime();
    const slotKey = `slot_${now}_${Math.random().toString(36).slice(2, 5)}`;

    const txResult = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap) return userSnap;
      const bal = Math.round(Number(userSnap.balance || 0));
      if (bal < cost) return;
      const curSlots = userSnap.businesses ? Object.values(userSnap.businesses).filter(b => b && Number(b.level || 0) >= 1).length : 0;
      if (curSlots >= MAX_USER_BUSINESSES) return;

      userSnap.balance = bal - cost;
      if (!userSnap.businesses) userSnap.businesses = {};
      if (!userSnap.taxCycleStartMs) userSnap.taxCycleStartMs = now;
      userSnap.businesses[slotKey] = {
        typeId: cfg.id, level: 1, condition: 100, lastCollected: now,
        upgradeStartedAt: null, upgradeEndsAt: null, openedAt: now
      };
      if (!userSnap.stats) userSnap.stats = {};
      if (!userSnap.stats.expense) userSnap.stats.expense = {};
      userSnap.stats.expense.craftsUpgradeAndSupply = Math.round(Number(userSnap.stats.expense.craftsUpgradeAndSupply || 0)) + cost;
      return userSnap;
    });

    if (!txResult.committed) return showToast('Не удалось открыть предприятие. Проверьте баланс и слоты!', 'error');
    await addTreasuryTaxOrProfit(cost);

    const opId = newOperationId('BIZOPEN');
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: u.username, to: 'ПАЛАТА ПРОМЫСЛОВ (КАЗНА)', amount: cost,
      comment: `Открытие «${cfg.name}» (Ур. 1)`, timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    closeNewBusinessRegistryModal();
    showToast(`Корпорация «${cfg.name}» открыта!`, 'success');
    renderEarnAndLoansView();
  });
}

export async function upgradeBusinessSlot(slotKey, btnEl = null) {
  return withOperationLock(`biz_upgrade_${slotKey}`, btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const targetSlot = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
    if (!targetSlot) return;
    const { cfg, data } = targetSlot;
    const curLevel = Number(data.level || 1);
    const now = getServerTime();
    if (data.burnedOut) return showToast('Предприятие сгорело! Восстановите его или закройте слот.', 'error');
    const pendingBranch = getNextPendingBranchMilestone(data);
    if (pendingBranch) {
      openBusinessBranchModal(slotKey, pendingBranch.milestone, pendingBranch.index);
      return showToast(`Сначала выберите направление развития для Ур. ${pendingBranch.milestone}!`, 'info');
    }
    if (curLevel >= MAX_BUSINESS_LEVEL) return showToast('Достигнут максимальный 20-й уровень!', 'info');
    if (data.upgradeEndsAt && Number(data.upgradeEndsAt) > now) return showToast('Уже идёт модернизация!', 'info');

    const cost = getBusinessUpgradeCost(cfg, curLevel);
    if ((u.balance || 0) < cost) return showToast(`Требуется ${formatBaity(cost)}.`, 'error');

    const calc = calculateUserPendingBusinessRevenue(u, appData.loans, appData.settings, now, state.isDemoMode);
    const pendingThis = Math.floor(calc.perSlot[slotKey]?.earned || 0);
    const taxPct = getEffectiveTaxPercent();
    const taxAmt = pendingThis >= 1 ? Math.floor(pendingThis * (taxPct / 100)) : 0;
    const netAmt = pendingThis >= 1 ? Math.max(0, pendingThis - taxAmt) : 0;

    const uKey = normalizeLogin(u.username), durationMs = getBusinessUpgradeDurationMs(curLevel, data);
    const txResult = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap) return userSnap;
      const bal = Math.round(Number(userSnap.balance || 0));
      if (bal < cost) return;
      if (!userSnap.businesses || !userSnap.businesses[slotKey]) return;

      userSnap.balance = bal - cost + netAmt;
      userSnap.businesses[slotKey].lastCollected = now;
      userSnap.businesses[slotKey].upgradeStartedAt = now;
      userSnap.businesses[slotKey].upgradeEndsAt = now + durationMs;

      if (!userSnap.stats) userSnap.stats = {};
      if (!userSnap.stats.expense) userSnap.stats.expense = {};
      userSnap.stats.expense.craftsUpgradeAndSupply = Math.round(Number(userSnap.stats.expense.craftsUpgradeAndSupply || 0)) + cost;
      if (netAmt > 0) {
        if (!userSnap.stats.income) userSnap.stats.income = {};
        userSnap.stats.income.crafts = Math.round(Number(userSnap.stats.income.crafts || 0)) + netAmt;
      }
      return userSnap;
    });

    if (!txResult.committed) return showToast('Не удалось запустить модернизацию!', 'error');
    await addTreasuryTaxOrProfit(cost + taxAmt);

    showToast(`Модернизация «${cfg.name}» до Ур. ${curLevel + 1} запущена!`, 'success');
    renderEarnAndLoansView();
  });
}

let activeBusinessInspectorSlotKey = null;

export function openBusinessInspectorModal(slotKey) {
  if (!state.currentUser) return;
  const u = findUser(state.currentUser);
  if (!u) return;
  const target = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
  if (!target) return;
  activeBusinessInspectorSlotKey = slotKey;
  const { cfg, data } = target;
  const lvl = Number(data.level || 1);
  const cond = computeEffectiveSlotCondition(data, getServerTime());
  const hourly = getBusinessHourlyIncome(cfg, lvl, cond, appData.settings, data);
  const totalInvested = calculateTotalBusinessInvestment(cfg, lvl);
  const refund = Math.max(1, Math.round(totalInvested * 0.50));

  document.getElementById('bizInspIconBox').innerHTML = `<i class="fa-solid ${sanitizeFaIcon(cfg.icon)}"></i>`;
  document.getElementById('bizInspTierBadge').innerText = cfg.tier;
  document.getElementById('bizInspTitle').innerText = cfg.name;
  document.getElementById('bizInspLevel').innerText = `${lvl} / ${MAX_BUSINESS_LEVEL}`;
  document.getElementById('bizInspHourly').innerText = `+${formatBaity(hourly)}/ч`;
  document.getElementById('bizInspTotalInvested').innerText = formatBaity(totalInvested);
  document.getElementById('bizInspRefundAmount').innerText = `+${formatBaity(refund)}`;

  const condTextEl = document.getElementById('bizInspConditionText');
  const condBarEl = document.getElementById('bizInspConditionBar');
  if (condTextEl) condTextEl.innerText = `${cond}%`;
  if (condBarEl) {
    condBarEl.style.width = `${Math.max(0, Math.min(100, cond))}%`;
    condBarEl.className = cond >= 70
      ? 'h-full bg-gradient-to-r from-emerald-500 to-bank-gold transition-all duration-300'
      : (cond >= 35
        ? 'h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-300'
        : 'h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all duration-300');
  }

  const upgBtn = document.getElementById('bizInspUpgradeBtn');
  const upgLabel = document.getElementById('bizInspUpgradeCostLabel');
  if (upgBtn) {
    if (lvl >= MAX_BUSINESS_LEVEL) {
      upgBtn.disabled = true;
      upgBtn.classList.add('opacity-50', 'cursor-not-allowed');
      if (upgLabel) upgLabel.innerText = 'МАКС. УРОВЕНЬ';
      upgBtn.onclick = null;
    } else {
      const nextCost = getBusinessUpgradeCost(cfg, lvl);
      const nextHourly = getBusinessHourlyIncome(cfg, lvl + 1, cond, appData.settings, data);
      const delta = Math.max(0, nextHourly - hourly);
      upgBtn.disabled = false;
      upgBtn.classList.remove('opacity-50', 'cursor-not-allowed');
      if (upgLabel) upgLabel.innerText = `${formatBaity(nextCost)} (+${formatBaity(delta)}/ч)`;
      upgBtn.onclick = async () => {
        await upgradeBusinessSlot(slotKey, upgBtn);
        if (activeBusinessInspectorSlotKey === slotKey) openBusinessInspectorModal(slotKey);
      };
    }
  }

  const repBtn = document.getElementById('bizInspRepairBtn');
  const repLabel = document.getElementById('bizInspRepairCostLabel');
  if (repBtn) {
    if (cond >= 100) {
      repBtn.disabled = true;
      repBtn.classList.add('opacity-50', 'cursor-not-allowed');
      if (repLabel) repLabel.innerText = 'Состояние 100%';
      repBtn.onclick = null;
    } else {
      const repCost = getSlotMaintenanceCost(cfg, lvl, cond, appData.settings, data);
      repBtn.disabled = false;
      repBtn.classList.remove('opacity-50', 'cursor-not-allowed');
      if (repLabel) repLabel.innerText = formatBaity(repCost);
      repBtn.onclick = async () => {
        await repairBusinessSlotCondition(slotKey, repBtn);
        if (activeBusinessInspectorSlotKey === slotKey) openBusinessInspectorModal(slotKey);
      };
    }
  }

  const aucBtn = document.getElementById('bizInspAuctionBtn');
  if (aucBtn) {
    aucBtn.onclick = () => {
      closeBusinessInspectorModal();
      openCreateP2PAuctionModal(`business|${slotKey}`);
    };
  }

  const sellBtn = document.getElementById('bizInspSellConfirmBtn');
  if (sellBtn) {
    sellBtn.innerHTML = `💰 Сдать за 50% (+${formatBaity(refund)})`;
    sellBtn.onclick = () => sellBusinessSlotForHalfPrice(slotKey, sellBtn);
  }
  const modal = document.getElementById('businessInspectorModal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  requestAnimationFrame(() => modal.classList.add('is-open'));
}


// =========================================================================
// ВЕТКИ РАЗВИТИЯ ПРОМЫСЛОВ (Ур. 5 / 10 / 15 / 20) И СГОРАНИЕ (v11.2.0)
// =========================================================================
function ensureDynamicModalRoot(id) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    el.className = 'fixed inset-0 z-[120] hidden items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md';
    el.addEventListener('click', (e) => { if (e.target === el) { el.classList.add('hidden'); el.classList.remove('flex'); } });
    document.body.appendChild(el);
  }
  return el;
}

export function closeBusinessBranchModal() {
  const el = document.getElementById('mbBusinessBranchModal');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
}

export function openBusinessBranchModal(slotKey, milestoneLevel = null, stageIndex = null) {
  if (!state.currentUser) return;
  const u = findUser(state.currentUser);
  if (!u) return;
  const target = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
  if (!target) return;
  const { cfg, data } = target;
  if (data.burnedOut) { openBusinessBurnoutModal(slotKey); return; }

  const pending = getNextPendingBranchMilestone(data);
  const mLvl = milestoneLevel || pending?.milestone;
  const sIdx = (stageIndex !== null && stageIndex !== undefined) ? Number(stageIndex) : pending?.index;
  if (!mLvl || sIdx === undefined || sIdx === null) {
    return showToast('Все доступные ветки для текущего уровня уже выбраны!', 'info');
  }

  const prevBranches = Array.isArray(data.branches) ? data.branches : [];
  const choices = getBranchChoicesForStage(cfg.id, mLvl, prevBranches);
  const trail = getBranchTrailLabels(cfg.id, prevBranches);
  const acc = getIndustryAccent(cfg.id);
  const modal = ensureDynamicModalRoot('mbBusinessBranchModal');
  modal.innerHTML = `
    <div class="w-full max-w-xl rounded-3xl bg-bank-surface border shadow-2xl overflow-hidden" style="border-color:${acc.c1}88;">
      <div class="mb-ind-head px-5 py-5 relative" style="--ind-c1:${acc.c1};--ind-c2:${acc.c2};--ind-bg:${acc.bg};--ind-sheen:${acc.sheen};">
        <div class="mb-ind-bar"></div>
        <button type="button" onclick="closeBusinessBranchModal()" aria-label="Закрыть" class="absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-full bg-black/45 border border-white/15 text-white/80 hover:text-white flex items-center justify-center transition-colors">
          <i class="fa-solid fa-xmark"></i>
        </button>
        <div class="text-center relative z-10 px-7">
          <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/35 border border-white/15 text-[10px] sm:text-[11px] font-mono uppercase tracking-wider" style="color:${acc.c2};">
            Этап ${sIdx + 1} из 4 • Уровень ${mLvl}
          </div>
          <h3 class="font-extrabold text-lg sm:text-xl text-white mt-1.5 leading-tight">${escapeHtml(cfg.name)}</h3>
          <p class="text-xs text-white/85 mt-1.5 max-w-md mx-auto leading-relaxed">Выберите направление развития. Точные коэффициенты скрыты — оценивайте смысл курса, логику отрасли и возможный риск.</p>
          ${trail.length > 0 ? `
            <div class="flex flex-wrap items-center justify-center gap-1.5 mt-2.5">
              ${trail.map((step, i) => `
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/40 border border-white/15 text-[10px] text-white/90">
                  <span>${escapeHtml(step.icon || '🔹')}</span>
                  <span class="font-semibold">Ур.${step.milestone}: ${escapeHtml(step.title)}</span>
                </span>
                ${i < trail.length - 1 ? '<span class="text-white/40 text-[10px]">→</span>' : ''}
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>
      <div class="p-4 sm:p-5 space-y-3 max-h-[65vh] overflow-y-auto">
        ${choices.map((ch) => `
          <button type="button" onclick="pickBusinessBranchOption('${escapeJsAttr(slotKey)}', ${sIdx}, '${ch.code}', this)" class="tap-btn w-full text-left p-4 rounded-2xl bg-bank-darkest/90 hover:bg-bank-card border border-bank-border hover:border-bank-gold/75 transition-all group">
            <div class="flex items-start gap-3.5">
              <div class="w-11 h-11 rounded-2xl bg-black/45 border flex items-center justify-center text-2xl flex-shrink-0 shadow-inner" style="border-color:${acc.c1}55;">
                ${escapeHtml(ch.icon || '✨')}
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-sm sm:text-base font-extrabold text-white group-hover:text-bank-gold transition-colors leading-snug">${escapeHtml(ch.title)}</div>
                <p class="text-xs sm:text-[13px] text-white/80 mt-1 leading-relaxed">${escapeHtml(ch.desc)}</p>
              </div>
              <span class="w-8 h-8 rounded-full bg-black/50 border border-white/10 text-bank-gold flex items-center justify-center text-xs flex-shrink-0 self-center group-hover:translate-x-0.5 transition-transform">
                <i class="fa-solid fa-arrow-right"></i>
              </span>
            </div>
          </button>
        `).join('')}
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export async function pickBusinessBranchOption(slotKey, stageIndex, code, btnEl = null) {
  return withOperationLock(`biz_branch_${slotKey}_${stageIndex}`, btnEl, async () => {
    if (!state.currentUser) return;
    if (!['a', 'b', 'c'].includes(code)) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const target = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
    if (!target) return;
    const { cfg, data } = target;
    if (data.burnedOut) return;

    const curBranches = Array.isArray(data.branches) ? [...data.branches] : [];
    const idx = Number(stageIndex);
    if (idx !== curBranches.length) return showToast('Выберите ветки по порядку!', 'info');
    const nextBranches = [...curBranches, code];
    const evalRes = evaluateBusinessBranches(cfg.id, nextBranches);
    const lvl = Number(data.level || 1);
    const uKey = normalizeLogin(u.username);
    const now = getServerTime();

    const updates = { branches: nextBranches };
    if (evalRes.isBurnedOut) {
      const totalInv = calculateTotalBusinessInvestment(cfg, lvl);
      updates.burnedOut = true;
      updates.burnoutTitle = evalRes.burnoutTitle;
      updates.burnoutReason = evalRes.burnoutReason;
      updates.bailoutCost = Math.max(1000, Math.round(totalInv * 1.85));
      updates.upgradeStartedAt = null;
      updates.upgradeEndsAt = null;
      updates.lastCollected = now;
    }

    await db.ref(`bankData/users/${uKey}/businesses/${slotKey}`).update(updates);
    closeBusinessBranchModal();

    if (evalRes.isBurnedOut) {
      showToast(`🔥 Предприятие «${cfg.name}» сгорело из-за фатальной связки!`, 'error');
      renderEarnAndLoansView();
      setTimeout(() => openBusinessBurnoutModal(slotKey), 120);
    } else {
      const milestoneLvl = BRANCH_MILESTONES[idx] || 5;
      showToast(`🌿 Ветка Ур. ${milestoneLvl} для «${cfg.name}» зафиксирована!`, 'success');
      renderEarnAndLoansView();
    }
  });
}

export function closeBusinessBurnoutModal() {
  const el = document.getElementById('mbBusinessBurnoutModal');
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
}

export function openBusinessBurnoutModal(slotKey) {
  if (!state.currentUser) return;
  const u = findUser(state.currentUser);
  if (!u) return;
  const target = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
  if (!target) return;
  const { cfg, data } = target;
  const lvl = Number(data.level || 1);
  const bailout = Number(data.bailoutCost || Math.max(1000, Math.round(calculateTotalBusinessInvestment(cfg, lvl) * 1.85)));
  const title = data.burnoutTitle || 'Критическое банкротство';
  const reason = data.burnoutReason || 'Неудачная комбинация стратегий привела к полной потере ликвидности предприятия.';

  const modal = ensureDynamicModalRoot('mbBusinessBurnoutModal');
  modal.innerHTML = `
    <div class="w-full max-w-md rounded-3xl bg-bank-surface border border-rose-500/80 shadow-2xl overflow-hidden">
      <div class="px-5 py-4 bg-gradient-to-br from-rose-950 via-rose-900/70 to-black border-b border-rose-500/40">
        <div class="flex items-center justify-between gap-2">
          <span class="px-2.5 py-0.5 rounded-full bg-rose-600/30 border border-rose-400/60 text-rose-200 font-mono text-[10px] font-bold uppercase">🔥 Фатальная связка</span>
          <button type="button" onclick="closeBusinessBurnoutModal()" class="w-8 h-8 rounded-full bg-black/40 border border-white/15 text-white/80 flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <h3 class="font-extrabold text-lg text-white mt-2">${escapeHtml(cfg.name)} — СГОРЕЛ</h3>
        <div class="text-xs font-bold text-rose-300 mt-0.5">${escapeHtml(title)}</div>
      </div>
      <div class="p-5 space-y-4">
        <p class="text-xs text-rose-100/85 leading-relaxed">${escapeHtml(reason)}</p>
        <div class="p-3 rounded-2xl bg-black/40 border border-rose-500/30 text-[11px] text-rose-200/90 space-y-1">
          <div>• Доход остановлен (0 ฿/ч) до выкупа или ликвидации.</div>
          <div>• Антикризисный выкуп стоит <b>${formatBaity(bailout)}</b> (сбросит ветки и вернёт работу).</div>
          <div>• Обычно выгоднее закрыть сгоревший слот и начать бизнес заново.</div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button" onclick="recoverBurnedOutBusinessSlot('${escapeJsAttr(slotKey)}', this)" class="tap-btn py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-amber-200 font-bold text-xs">
            💸 Выкупить (${formatBaity(bailout)})
          </button>
          <button type="button" onclick="closeBurnedOutBusinessSlot('${escapeJsAttr(slotKey)}', this)" class="tap-btn py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs shadow-lg">
            🗑️ Закрыть слот (0 ฿)
          </button>
        </div>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export async function recoverBurnedOutBusinessSlot(slotKey, btnEl = null) {
  return withOperationLock(`biz_recover_${slotKey}`, btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const target = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
    if (!target || !target.data?.burnedOut) return;
    const { cfg, data } = target;
    const lvl = Number(data.level || 1);
    const bailout = Number(data.bailoutCost || Math.max(1000, Math.round(calculateTotalBusinessInvestment(cfg, lvl) * 1.85)));
    if ((u.balance || 0) < bailout) return showToast(`Для выкупа требуется ${formatBaity(bailout)}!`, 'error');

    const uKey = normalizeLogin(u.username), now = getServerTime();
    const txResult = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap || !userSnap.businesses || !userSnap.businesses[slotKey]) return;
      const bal = Math.round(Number(userSnap.balance || 0));
      if (bal < bailout) return;
      userSnap.balance = bal - bailout;
      userSnap.businesses[slotKey].burnedOut = null;
      userSnap.businesses[slotKey].burnoutTitle = null;
      userSnap.businesses[slotKey].burnoutReason = null;
      userSnap.businesses[slotKey].bailoutCost = null;
      userSnap.businesses[slotKey].branches = null;
      userSnap.businesses[slotKey].condition = 100;
      userSnap.businesses[slotKey].lastCollected = now;
      return userSnap;
    });
    if (!txResult.committed) return showToast('Не удалось выкупить предприятие!', 'error');
    await addTreasuryTaxOrProfit(bailout);
    closeBusinessBurnoutModal();
    showToast(`🛡️ «${cfg.name}» выкуплено из банкротства за ${formatBaity(bailout)}!`, 'success');
    renderEarnAndLoansView();
  });
}

export async function closeBurnedOutBusinessSlot(slotKey, btnEl = null) {
  return withOperationLock(`biz_close_burned_${slotKey}`, btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const target = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
    if (!target || !target.data?.burnedOut) return;
    const uKey = normalizeLogin(u.username);
    await db.ref(`bankData/users/${uKey}/businesses/${slotKey}`).remove();
    closeBusinessBurnoutModal();
    showToast(`🗑️ Сгоревший слот «${target.cfg.name}» закрыт. Слот освобождён!`, 'info');
    renderEarnAndLoansView();
  });
}

export function closeBusinessInspectorModal() {
  activeBusinessInspectorSlotKey = null;
  const modal = document.getElementById('businessInspectorModal');
  if (!modal) return;
  modal.classList.remove('is-open');
  setTimeout(() => {
    if (!activeBusinessInspectorSlotKey) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }, 240);
}

export async function sellBusinessSlotForHalfPrice(slotKey, btnEl = null) {
  return withOperationLock(`sell_biz_${slotKey}`, btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const target = getUserBusinessSlotsEntries(u, appData.settings).find(s => s.slotKey === slotKey);
    if (!target) return;
    const { cfg, data } = target;
    const lvl = Number(data.level || 1);
    const refund = Math.max(1, Math.round(calculateTotalBusinessInvestment(cfg, lvl) * 0.50));
    const calc = calculateUserPendingBusinessRevenue(u, appData.loans, appData.settings, getServerTime(), state.isDemoMode);
    const pendingThis = Math.floor(calc.perSlot[slotKey]?.earned || 0);
    const taxPct = getEffectiveTaxPercent();
    const netPending = pendingThis > 0 ? Math.max(0, pendingThis - Math.floor(pendingThis * (taxPct / 100))) : 0;

    const uKey = normalizeLogin(u.username);
    const txResult = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap || !userSnap.businesses || !userSnap.businesses[slotKey]) return;
      delete userSnap.businesses[slotKey];
      userSnap.balance = Math.round(Number(userSnap.balance || 0)) + refund + netPending;
      if (!userSnap.stats) userSnap.stats = {};
      if (!userSnap.stats.income) userSnap.stats.income = {};
      userSnap.stats.income.crafts = Math.round(Number(userSnap.stats.income.crafts || 0)) + refund + netPending;
      return userSnap;
    });

    if (!txResult.committed) return;
    closeBusinessInspectorModal();
    showToast(`Предприятие продано! Возвращено +${formatBaity(refund + netPending)}!`, 'success');
    renderEarnAndLoansView();
  });
}

export async function collectAllBusinessRevenue(btnEl = null) {
  const btn = btnEl || document.getElementById('collectAllBusinessBtn');
  return withOperationLock('collect_all_biz', btn, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const now = getServerTime();
    const calc = calculateUserPendingBusinessRevenue(u, appData.loans, appData.settings, now, state.isDemoMode);
    if (calc.isFrozenByDebt) {
      return showToast('❄️ Доход заморожен (просрочены 72ч декларации)! Оплатите налог или выпишите долговую расписку ниже!', 'error');
    }
    const rawTotal = Math.floor(calc.totalRaw);
    if (rawTotal < 1) return showToast('На складах ещё не накопился минимум 1 ฿!', 'info');

    const taxPct = getEffectiveTaxPercent();
    const taxAmt = Math.floor(rawTotal * (taxPct / 100));
    const netAmt = Math.max(1, rawTotal - taxAmt);
    const uKey = normalizeLogin(u.username);

    const txResult = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap || !userSnap.businesses) return;
      userSnap.balance = Math.round(Number(userSnap.balance || 0)) + netAmt;
      Object.keys(userSnap.businesses).forEach(slotKey => {
        const b = userSnap.businesses[slotKey];
        if (b && Number(b.level || 0) > 0) {
          const curCond = computeEffectiveSlotCondition(b, now);
          b.condition = Math.max(10, curCond - 6);
          b.lastCollected = now;
        }
      });
      if (!userSnap.stats) userSnap.stats = {};
      if (!userSnap.stats.income) userSnap.stats.income = {};
      userSnap.stats.income.crafts = Math.round(Number(userSnap.stats.income.crafts || 0)) + netAmt;
      return userSnap;
    });

    if (!txResult.committed) return;
    if (taxAmt > 0) await addTreasuryTaxOrProfit(taxAmt);

    const opId = newOperationId('PROF');
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: 'БОЯРСКИЕ ПРОМЫСЛЫ', to: u.username, amount: netAmt,
      comment: `Выручка корпораций (Налог ${taxPct}% = ${taxAmt} ฿)`,
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    incrementDailyQuestProgress(u.username, 'collect');
    showToast(`Выручка собрана: +${formatBaity(netAmt)}!`, 'success');
  });
}

export function openCosmicBasesModal(cosId) {
  if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
  const u = findUser(state.currentUser);
  const cfg = COSMIC_EMPIRE_CATALOG.find(c => c.id === cosId);
  if (!u || !cfg) return;

  const ownedCount = countUserOwnedAssetById(u, cosId);
  if (ownedCount <= 0) return showToast('Сначала приобретите эту космическую локацию!', 'info');

  const now = getServerTime();
  checkAndFinalizeCompletedUpgrades(u);

  const basesObj = u.cosmicBases?.[cosId] || { mining: 0, research: 0, power: 0 };
  const grossHourly = getCosmicLocationHourlyYield(cfg, basesObj, ownedCount, appData.settings);
  const upkeepHourly = getCosmicLocationHourlyUpkeep(cfg, basesObj, ownedCount, appData.settings);
  const taxRatePct = getCosmicInterplanetaryTaxRate(cfg, basesObj, appData.settings);
  const netHourly = Math.max(0, Math.round((grossHourly - upkeepHourly) * (1 - taxRatePct / 100)));

  document.getElementById('cosmicBasesModalTitle').innerText = `${cfg.title} (×${ownedCount})`;
  document.getElementById('cosmicBasesModalSub').innerText = `Выработка: +${formatBaity(grossHourly)}/ч • Содержание: -${formatBaity(upkeepHourly)}/ч • Межпланетный налог Казны: ${taxRatePct}% при сборе (без двойного обложения в 72ч декларации) • Чистыми: +${formatBaity(netHourly)}/ч`;

  const body = document.getElementById('cosmicBasesModalBody');
  body.innerHTML = COSMIC_BASE_TYPES.map(bt => {
    const curLvl = Math.min(5, Math.max(0, Number(basesObj[bt.key] || 0)));
    const isMax = curLvl >= 5;
    const activeUpg = basesObj.upgrades?.[bt.key];
    const upgEndsAt = Number(activeUpg?.endsAt || 0);
    const isBuilding = upgEndsAt > now;
    const leftMs = isBuilding ? Math.max(0, upgEndsAt - now) : 0;

    const nextCost = getCosmicBaseUpgradeCost(cfg, bt, curLvl, appData.settings);
    const buildDurMs = getCosmicBaseUpgradeDurationMs(cfg, bt, curLvl);
    const canAfford = (u.balance || 0) >= nextCost;

    const singleMaxHr = getDynamicShopPrice(cfg.id, cfg.price, 'cosmos') * (cfg.maxHourlyRatePct / 100) * bt.yieldShare;
    const curBaseHr = Math.round(singleMaxHr * (curLvl / 5) * ownedCount);
    const nextBaseHr = Math.round(singleMaxHr * ((curLvl + 1) / 5) * ownedCount);

    let actionHtml = '';
    if (isMax) {
      actionHtml = `<span class="px-3 py-2 rounded-xl bg-amber-500/20 border border-bank-gold text-bank-gold font-royal font-black text-xs uppercase whitespace-nowrap">👑 Макс. Ур. 5</span>`;
    } else if (isBuilding) {
      actionHtml = `
        <div class="px-3.5 py-2 rounded-xl bg-amber-950/80 border border-amber-400/70 text-amber-200 font-mono text-xs text-center whitespace-nowrap">
          <div class="font-bold">🏗️ Строится Ур.${Number(activeUpg?.targetLevel || curLvl + 1)}</div>
          <div class="text-[11px] text-white font-black">⏱ ${formatCountdownHMS(leftMs)}</div>
        </div>
      `;
    } else {
      actionHtml = `
        <button type="button" onclick="upgradeCosmicBaseLevel('${cfg.id}', '${bt.key}', this)" class="tap-btn px-4 py-2 rounded-xl font-royal font-black text-xs uppercase whitespace-nowrap ${canAfford ? 'bg-gradient-to-r from-purple-500 to-amber-400 text-black shadow-lg' : 'bg-bank-surface border border-bank-border text-emerald-400/60'}">
          ${curLvl === 0 ? 'Построить Ур.1' : `Прокачать Ур.${curLvl + 1}`} (${formatBaity(nextCost)})
          <span class="block text-[9px] font-mono opacity-85">⏱ Строительство: ${formatCountdownHMS(buildDurMs)}</span>
        </button>
      `;
    }

    return `
      <div class="p-3.5 rounded-2xl bg-bank-darkest border ${isBuilding ? 'border-amber-400/70' : 'border-purple-500/50'} flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="font-royal font-black text-sm text-white">${bt.name}</span>
            <span class="px-2 py-0.5 rounded-full bg-purple-950 border border-purple-400 text-purple-200 font-mono text-[10px] font-bold">Уровень ${curLvl} / 5</span>
          </div>
          <p class="text-[11px] text-emerald-300/80">${bt.desc}</p>
          <div class="text-[11px] font-mono text-bank-gold">
            Вклад (брутто): <b>+${formatBaity(curBaseHr)}/ч</b> ${!isMax ? `→ На Ур.${curLvl + 1}: <b class="text-emerald-300">+${formatBaity(nextBaseHr)}/ч</b>` : ''}
          </div>
        </div>
        ${actionHtml}
      </div>
    `;
  }).join('');

  const modal = document.getElementById('cosmicBasesModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function closeCosmicBasesModal() {
  const modal = document.getElementById('cosmicBasesModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

export async function upgradeCosmicBaseLevel(cosId, baseKey, btnEl = null) {
  return withOperationLock(`upg_cos_base_${cosId}_${baseKey}`, btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    const cfg = COSMIC_EMPIRE_CATALOG.find(c => c.id === cosId);
    const bt = COSMIC_BASE_TYPES.find(b => b.key === baseKey);
    if (!u || !cfg || !bt || u.isBlocked) return;

    const ownedCount = countUserOwnedAssetById(u, cosId);
    if (ownedCount <= 0) return showToast('Сначала приобретите эту космическую локацию!', 'error');

    const now = getServerTime();
    const basesObj = u.cosmicBases?.[cosId] || { mining: 0, research: 0, power: 0 };
    const curLvl = Math.min(5, Math.max(0, Number(basesObj[baseKey] || 0)));
    if (curLvl >= 5) return showToast('Эта база уже прокачана до максимального 5 уровня!', 'info');
    if (Number(basesObj.upgrades?.[baseKey]?.endsAt || 0) > now) {
      return showToast('Строительство этой базы уже идёт! Дождитесь завершения таймера.', 'info');
    }

    const cost = getCosmicBaseUpgradeCost(cfg, bt, curLvl, appData.settings);
    if ((u.balance || 0) < cost) return showToast(`Для строительства/улучшения базы требуется ${formatBaity(cost)}!`, 'error');

    const durationMs = getCosmicBaseUpgradeDurationMs(cfg, bt, curLvl);
    const endsAt = now + durationMs;
    const uKey = normalizeLogin(u.username);
    const opId = newOperationId('COSBASE');
    if (!await atomicBalanceChange(u.username, -cost, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(cost);
    await recordPlayerFinancialStat(u.username, 'expense', 'craftsUpgradeAndSupply', cost);

    const upgPayload = { targetLevel: curLvl + 1, startedAt: now, endsAt };
    await db.ref(`bankData/users/${uKey}/cosmicBases/${cosId}/upgrades/${baseKey}`).set(upgPayload);
    if (!basesObj.lastCollected) {
      await db.ref(`bankData/users/${uKey}/cosmicBases/${cosId}/lastCollected`).set(now);
    }

    if (!u.cosmicBases) u.cosmicBases = {};
    if (!u.cosmicBases[cosId]) u.cosmicBases[cosId] = { mining: 0, research: 0, power: 0, lastCollected: now };
    if (!u.cosmicBases[cosId].upgrades) u.cosmicBases[cosId].upgrades = {};
    u.cosmicBases[cosId].upgrades[baseKey] = upgPayload;

    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: u.username, to: 'КОСМИЧЕСКИЙ ИНЖЕНЕРНЫЙ КОРПУС (КАЗНА)', amount: cost,
      comment: `Запуск строительства «${bt.name}» Ур.${curLvl + 1} на «${cfg.title}» (⏱ ${formatCountdownHMS(durationMs)})`,
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });

    showToast(`🏗️ Строительство «${bt.name}» до Ур.${curLvl + 1}/5 начато! Готовность через ${formatCountdownHMS(durationMs)} (таймер идёт на сервере).`, 'success');
    openCosmicBasesModal(cosId);
    renderCosmicEmpireShop();
  });
}

// -------------------------------------------------------------------------
// 8. ОСТАЛЬНЫЕ ОБРАБОТЧИКИ (КИБЕР-ПОЛИГОН, ТОРГЪ, БИРЖА, QR, НАСТРОЙКИ, АДМИНКА)
// -------------------------------------------------------------------------
// v9.1.2: Серверный Кибер-Сапёр — скрытые бомбы НИКОГДА не хранятся в minesState или DOM!
function validateImageUploadFile(file) {
  if (!file) return false;
  if (!String(file.type || '').startsWith('image/') || file.type === 'image/svg+xml') {
    showToast('Разрешены только растровые изображения!', 'error');
    return false;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    showToast('Файл больше 5 МБ!', 'error');
    return false;
  }
  return true;
}

export function getPolygonServerDateKey() {
  const d = new Date(getServerTime());
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}



export async function checkAndRecordPolygonDailyProfit(username, netProfitAmount) {
  if (state.isDemoMode || !username || netProfitAmount <= 0) return { allowed: true };
  const uKey = normalizeLogin(username);
  const todayKey = getPolygonServerDateKey();
  let exceeded = false;

  const txRes = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
    if (!userSnap) return userSnap;
    const curDate = userSnap.polygonDailyDate || '';
    const curEarned = curDate === todayKey ? Math.round(Number(userSnap.polygonDailyEarned || 0)) : 0;
    if (curEarned + netProfitAmount > POLYGON_DAILY_EARN_LIMIT) {
      exceeded = true;
      return;
    }
    userSnap.polygonDailyDate = todayKey;
    userSnap.polygonDailyEarned = curEarned + netProfitAmount;
    return userSnap;
  });

  if (exceeded || !txRes.committed) {
    return { allowed: false, message: `Достигнут суточный лимит заработка в Кибер-Полигоне (${formatBaity(POLYGON_DAILY_EARN_LIMIT)})!` };
  }
  return { allowed: true };
}



export function getValidatedCasinoBet() {
  if (guardDemoReadOnly()) return null;
  if (!state.currentUser) { showToast('Войдите в счёт!', 'error'); return null; }
  const u = findUser(state.currentUser);
  if (!u || u.isBlocked) { showToast('Ваш счёт заблокирован!', 'error'); return null; }
  const cSet = appData.settings?.casino || DEFAULT_SETTINGS.casino;
  if (!cSet.enabled) { showToast('Кибер-Полигон закрыт по указу Императора!', 'error'); return null; }

  const dailyEarned = getUserPolygonDailyEarned(u);
  if (dailyEarned >= POLYGON_DAILY_EARN_LIMIT) {
    showToast(`Дневной лимит заработка на Полигоне (${formatBaity(POLYGON_DAILY_EARN_LIMIT)}) исчерпан!`, 'error');
    return null;
  }

  const raw = parseStrictPositiveInt(document.getElementById('casinoBetInput')?.value);
  const minBet = Number(cSet.minBet || 10);
  const maxBet = Number(cSet.maxBet || 50000);

  if (!Number.isSafeInteger(raw) || isNaN(raw) || raw <= 0) { showToast('Введите корректный энерго-пакет!', 'error'); return null; }
  if (raw < minBet) { showToast(`Минимальный энерго-пакет: ${formatBaity(minBet)}!`, 'error'); return null; }
  if (raw > maxBet) { showToast(`Максимальный энерго-пакет: ${formatBaity(maxBet)}!`, 'error'); return null; }
  if ((u.balance || 0) < raw) { showToast(`Недостаточно Байти на балансе!`, 'error'); return null; }
  return raw;
}

export function adjustCasinoBet(action) {
  const inp = document.getElementById('casinoBetInput');
  if (!inp || !state.currentUser) return;
  const u = findUser(state.currentUser);
  const bal = Number(u?.balance || 0);
  const cSet = appData.settings?.casino || DEFAULT_SETTINGS.casino;
  const minBet = Number(cSet.minBet || 10);
  const maxBet = Number(cSet.maxBet || 50000);
  let cur = parseInt(inp.value || String(minBet), 10) || minBet;

  if (action === 'min') cur = minBet;
  else if (action === 'half') cur = Math.max(minBet, Math.floor(cur / 2));
  else if (action === 'double') cur = Math.min(maxBet, Math.min(bal || maxBet, cur * 2));
  else if (action === 'max') cur = Math.max(minBet, Math.min(maxBet, bal));
  inp.value = cur;
}




export let minesState = {
  active: false, gameId: null, bet: 0, minesCount: 3,
  revealed: [], defusedMines: [], explodedMine: null, revealedMines: [],
  hasShield: false, multiplier: 1.0, busy: false, startedAtServerMs: 0
};
// Приватный замыкаемый буфер ТОЛЬКО для оффлайн/демо-режима (недоступен из window/minesState/консоли)
let _demoPrivateMineSlots = [];

export function getUserPolygonDailyEarned(userObj) {
  if (!userObj) return 0;
  const todayKey = getServerDayKey(getServerTime());
  if (userObj.polygonDailyDate !== todayKey) return 0;
  return Math.max(0, Math.round(Number(userObj.polygonDailyEarned || 0)));
}

async function consumePolygonDailyProfitAllowance(username, netProfitAmount) {
  if (netProfitAmount <= 0 || state.isDemoMode) return { allowed: true, remaining: POLYGON_DAILY_EARN_LIMIT };
  const uKey = normalizeLogin(username);
  const todayKey = getServerDayKey(getServerTime());
  let remainingAfter = POLYGON_DAILY_EARN_LIMIT;
  let exceeded = false;
  const tx = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
    if (!userSnap) return userSnap;
    const curDate = userSnap.polygonDailyDate || '';
    const curEarned = curDate === todayKey ? Math.round(Number(userSnap.polygonDailyEarned || 0)) : 0;
    if (curEarned + netProfitAmount > POLYGON_DAILY_EARN_LIMIT) {
      exceeded = true;
      remainingAfter = Math.max(0, POLYGON_DAILY_EARN_LIMIT - curEarned);
      return;
    }
    userSnap.polygonDailyDate = todayKey;
    userSnap.polygonDailyEarned = curEarned + netProfitAmount;
    remainingAfter = Math.max(0, POLYGON_DAILY_EARN_LIMIT - userSnap.polygonDailyEarned);
    return cleanFirebaseObject(userSnap);
  });
  return { allowed: tx.committed && !exceeded, remaining: remainingAfter };
}

export async function buyPolygonBooster(boosterType, btnEl = null) {
  return withOperationLock(`buy_booster_${boosterType}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    if (boosterType !== 'shield' && boosterType !== 'radar') return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const cSet = appData.settings?.casino || DEFAULT_SETTINGS.casino;
    const price = boosterType === 'shield' ? Number(cSet.shieldPrice || 150) : Number(cSet.radarPrice || 100);
    if ((u.balance || 0) < price) return showToast(`Недостаточно Байти! Требуется ${formatBaity(price)}.`, 'error');

    const opId = newOperationId('BST');
    if (!await atomicBalanceChange(u.username, -price, { requireFunds: true, operationId: opId })) {
      return showToast('Недостаточно Байти!', 'error');
    }
    await addTreasuryTaxOrProfit(price);
    const uKey = normalizeLogin(u.username);
    const curCount = Number(u.polygonBoosters?.[boosterType] || 0);
    await db.ref(`bankData/users/${uKey}/polygonBoosters/${boosterType}`).set(curCount + 1);
    const title = boosterType === 'shield' ? '🛡️ Щит Сапёра' : '📡 Радар Сапёра';
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: u.username, to: 'КИБЕР-ПОЛИГОН (БУСТЕРЫ)', amount: price,
      comment: `Покупка бустера: ${title}`, timestamp: new Date(getServerTime()).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(`Куплен бустер ${title}!`, 'success');
    renderClubView();
  });
}

export function setQuickClubBet(amount) {
  const inp = document.getElementById('casinoBetInput') || document.getElementById('clubBetInput');
  if (inp) inp.value = String(amount);
}

export function switchCasinoGame(gameKey) {
  state.currentCasinoGame = (gameKey === 'mining') ? 'mining' : 'mines';
  ['mines', 'mining'].forEach(k => {
    const view = document.getElementById(`casinoGameView-${k}`);
    if (view) view.classList.toggle('hidden', k !== state.currentCasinoGame);
    const btn = document.getElementById(`clubSubTab-${k}`);
    if (btn) {
      btn.className = k === state.currentCasinoGame
        ? 'tap-btn py-2.5 px-3 rounded-2xl font-royal font-black text-xs uppercase bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg border border-purple-400/60 transition-all'
        : 'tap-btn py-2.5 px-3 rounded-2xl font-royal font-bold text-xs uppercase bg-bank-darkest text-purple-300 border border-purple-500/30 hover:border-bank-gold transition-all';
    }
  });
  if (state.currentCasinoGame === 'mines') renderMinesBoard();
  else renderSpaceMiningView();
}

export async function startMinesGame(btnEl = null) {
  return withOperationLock('casino_mines_start', btnEl || document.getElementById('minesStartBtn'), async () => {
    if (minesState.active || minesState.busy) return;
    if (appData.settings?.casino?.minesEnabled === false) return showToast('Симулятор «Кибер-Сапёр» временно отключён!', 'error');
    const cSet = appData.settings?.casino || DEFAULT_SETTINGS.casino;
    const betEl = document.getElementById('casinoBetInput') || document.getElementById('clubBetInput');
    const bet = parseStrictPositiveInt(betEl?.value, cSet.minBet || 10, cSet.maxBet || 50000);
    if (bet === null) return showToast(`Ставка должна быть от ${cSet.minBet || 10} до ${cSet.maxBet || 50000} ฿!`, 'error');
    const minesCount = Math.min(10, Math.max(1, parseInt(document.getElementById('minesCountSelect')?.value || '3', 10)));
    const wantShield = !!document.getElementById('minesUseShieldCheck')?.checked;
    minesState.busy = true;

    try {
      const u = findUser(state.currentUser);
      if (!u || u.isBlocked) return;

      // Серверный режим: бомбы генерируются и хранятся ТОЛЬКО на сервере (bankSecurity/polygonGames)
      if (isBackendApiConfigured() && !state.isDemoMode) {
        const res = await apiPostAuthenticated('/polygon/mines/start', { bet, minesCount, useShield: wantShield });
        if (!res.ok || !res.data?.ok) {
          return showToast(res.data?.error || 'Не удалось запустить игру на сервере!', 'error');
        }
        const d = res.data;
        Object.assign(minesState, {
          active: true, gameId: d.gameId, bet: d.bet, minesCount: d.minesCount,
          revealed: [], defusedMines: [], explodedMine: null, revealedMines: [],
          hasShield: Boolean(d.hasShield), multiplier: 1.0, startedAtServerMs: d.startedAtMs || getServerTime()
        });
        incrementDailyQuestProgress(u.username, 'polygon');
        renderMinesBoard();
        return;
      }

      // Оффлайн/демо-режим: бомбы строго в приватном замыкании (не в minesState!)
      const opId = newOperationId('MINES');
      if (!await atomicBalanceChange(state.currentUser, -bet, { requireFunds: true, operationId: opId })) {
        return showToast('Недостаточно Байти!', 'error');
      }
      const shieldOwned = Number(u?.polygonBoosters?.shield || 0);
      let shieldUsed = false;
      if (wantShield && shieldOwned > 0) {
        const uKey = normalizeLogin(u.username);
        await db.ref(`bankData/users/${uKey}/polygonBoosters/shield`).set(shieldOwned - 1);
        shieldUsed = true;
      }
      const positions = [];
      const arr = new Uint32Array(25);
      crypto.getRandomValues(arr);
      let ptr = 0;
      while (positions.length < minesCount) {
        const pos = arr[ptr++ % 25] % 25;
        if (!positions.includes(pos)) positions.push(pos);
      }
      _demoPrivateMineSlots = positions;
      Object.assign(minesState, {
        active: true, gameId: opId, bet, minesCount,
        revealed: [], defusedMines: [], explodedMine: null, revealedMines: [],
        hasShield: shieldUsed, multiplier: 1.0, startedAtServerMs: getServerTime()
      });
      incrementDailyQuestProgress(u.username, 'polygon');
      renderMinesBoard();
    } finally {
      minesState.busy = false;
    }
  });
}

export async function useMinesRadar(btnEl = null) {
  return withOperationLock('mines_radar_use', btnEl, async () => {
    if (!minesState.active || minesState.busy || !state.currentUser) return;
    const u = findUser(state.currentUser);
    const radarOwned = Number(u?.polygonBoosters?.radar || 0);
    if (radarOwned <= 0) return showToast('У вас нет Радаров! Купите бустер выше.', 'error');

    if (isBackendApiConfigured() && !state.isDemoMode) {
      minesState.busy = true;
      try {
        const res = await apiPostAuthenticated('/polygon/mines/radar', { gameId: minesState.gameId });
        if (!res.ok || !res.data?.ok) return showToast(res.data?.error || 'Ошибка радара!', 'error');
        const d = res.data;
        minesState.revealed = d.revealed || [];
        minesState.defusedMines = d.defusedMines || [];
        minesState.multiplier = Number(d.multiplier || minesState.multiplier);
        minesState.active = Boolean(d.active);
        if (!d.active && Array.isArray(d.revealedMines)) minesState.revealedMines = d.revealedMines;
        renderMinesBoard();
        showToast('📡 Радар просканировал сектор и открыл безопасную клетку!', 'success');
      } finally {
        minesState.busy = false;
      }
      return;
    }

    const safeHidden = [];
    for (let i = 0; i < 25; i++) {
      if (!minesState.revealed.includes(i) && !minesState.defusedMines.includes(i) && !_demoPrivateMineSlots.includes(i)) safeHidden.push(i);
    }
    if (safeHidden.length === 0) return showToast('Все безопасные секторы уже открыты!', 'info');
    const uKey = normalizeLogin(u.username);
    await db.ref(`bankData/users/${uKey}/polygonBoosters/radar`).set(radarOwned - 1);
    const pick = safeHidden[Math.floor(Math.random() * safeHidden.length)];
    showToast('📡 Радар просканировал сектор и подсветил безопасный узел!', 'success');
    await clickMinesTile(pick, true);
  });
}

export async function clickMinesTile(idx, isFromRadar = false) {
  if (!minesState.active || minesState.busy || minesState.revealed.includes(idx) || minesState.defusedMines.includes(idx)) return;
  minesState.busy = true;

  try {
    if (isBackendApiConfigured() && !state.isDemoMode) {
      const res = await apiPostAuthenticated('/polygon/mines/reveal', { gameId: minesState.gameId, tileIndex: idx });
      if (!res.ok || !res.data?.ok) {
        showToast(res.data?.error || 'Ошибка проверки клетки.', 'error');
        return;
      }
      const d = res.data;
      minesState.revealed = d.revealed || [];
      minesState.defusedMines = d.defusedMines || [];
      minesState.hasShield = Boolean(d.hasShield);
      minesState.multiplier = Number(d.multiplier || 0);
      minesState.active = Boolean(d.active);

      if (d.outcome === 'defused') {
        showToast('🛡️ ЩИТ СРАБОТАЛ! Вирус обезврежен, игра продолжается!', 'info');
      } else if (d.outcome === 'boom') {
        minesState.explodedMine = d.explodedMine;
        minesState.revealedMines = Array.isArray(d.revealedMines) ? d.revealedMines : [idx];
        showToast(`💥 ВЗРЫВ ВИРУСА! Пакет ${formatBaity(minesState.bet)} ушёл в Казну.`, 'error');
      } else if (d.outcome === 'win_all') {
        minesState.revealedMines = Array.isArray(d.revealedMines) ? d.revealedMines : [];
        showToast(`💎 ВСЕ СЕКТОРЫ ОТКРЫТЫ! Выигрыш +${formatBaity(d.winAmt || 0)}!`, 'success');
      }
      renderMinesBoard();
      return;
    }

    // Демо/оффлайн-режим (без раскрытия скрытых бомб до конца раунда)
    const houseEdge = Number(appData.settings?.casino?.houseEdge || 6);
    if (_demoPrivateMineSlots.includes(idx)) {
      if (minesState.hasShield) {
        minesState.hasShield = false;
        minesState.defusedMines.push(idx);
        renderMinesBoard();
        showToast('🛡️ ЩИТ СРАБОТАЛ! Вирус обезврежен, вы можете продолжать или забрать приз!', 'info');
        return;
      }
      minesState.explodedMine = idx;
      minesState.revealedMines = [..._demoPrivateMineSlots];
      minesState.active = false;
      await addTreasuryTaxOrProfit(minesState.bet);
      renderMinesBoard();
      showToast(`💥 ВЗРЫВ ВИРУСА! Пакет ${formatBaity(minesState.bet)} ушёл в Казну.`, 'error');
      return;
    }

    minesState.revealed.push(idx);
    const safeOpenedCount = minesState.revealed.length;
    minesState.multiplier = calculateMinesNextMultiplier(minesState.minesCount, safeOpenedCount, houseEdge);
    renderMinesBoard();
    if (safeOpenedCount >= (25 - minesState.minesCount)) await cashoutMinesGame();
  } finally {
    minesState.busy = false;
  }
}

export function useMinesRadarPulse(btnEl = null) {
  return withOperationLock('mines_radar_use', btnEl, async () => {
    if (!minesState.active || minesState.busy || !state.currentUser) return;
    const u = findUser(state.currentUser);
    const radarOwned = Number(u?.polygonBoosters?.radar || 0);
    if (radarOwned <= 0) return showToast('Нет Импульсных Радаров!', 'error');

    minesState.busy = true;
    renderMinesBoard();
    try {
      if (isBackendApiConfigured() && !state.isDemoMode) {
        const res = await apiPostAuthenticated('/polygon/mines/radar', { gameId: minesState.gameId });
        const safeTile = res?.data?.safeTile ?? res?.safeTile;
        if (typeof safeTile === 'number' && !minesState.revealed.includes(safeTile)) {
          minesState.revealed.push(safeTile);
        }
        if (typeof res.multiplier === 'number') minesState.multiplier = res.multiplier;
        showToast('📡 Радар открыл безопасную ячейку!', 'success');
      } else if (state.isDemoMode && typeof _demoMinesRevealSafe === 'function') {
        const safeIdx = _demoMinesRevealSafe();
        if (safeIdx !== null) {
          minesState.revealed.push(safeIdx);
          showToast('📡 Радар (демо) открыл безопасную ячейку!', 'success');
        }
      } else {
        showToast('Импульсный радар Кибер-Полигона требует подключённого сервера Cloud Functions (apiBaseUrl).', 'info');
      }
    } catch (e) {
      showToast(e?.message || 'Ошибка активации радара', 'error');
    } finally {
      minesState.busy = false;
      renderMinesBoard();
    }
  });
}

export async function cashoutMinesGame(btnEl = null) {
  return withOperationLock('casino_mines_cashout', btnEl || document.getElementById('minesCashoutBtn'), async () => {
    const safeOpenedCount = minesState.revealed.length;
    if (!minesState.active || safeOpenedCount === 0 || minesState.busy) return;
    minesState.busy = true;

    try {
      if (isBackendApiConfigured() && !state.isDemoMode) {
        const res = await apiPostAuthenticated('/polygon/mines/cashout', { gameId: minesState.gameId });
        if (!res.ok || !res.data?.ok) {
          return showToast(res.data?.error || 'Не удалось вывести выигрыш.', 'error');
        }
        const d = res.data;
        minesState.active = false;
        minesState.revealedMines = Array.isArray(d.revealedMines) ? d.revealedMines : [];
        renderMinesBoard();
        showToast(`💎 Награда +${formatBaity(d.winAmt || 0)} (x${Number(d.multiplier || 1).toFixed(2)})!`, 'success');
        return;
      }

      const deltaTime = getServerTime() - Number(minesState.startedAtServerMs || 0);
      if (deltaTime < POLYGON_MIN_MINES_TIME_MS) {
        minesState.active = false;
        renderMinesBoard();
        return showToast('Сработала защита Кибер-Полигона: слишком быстрый вывод!', 'error');
      }
      const winAmt = Math.round(minesState.bet * minesState.multiplier);
      const netProfit = Math.max(0, winAmt - minesState.bet);
      const capCheck = await consumePolygonDailyProfitAllowance(state.currentUser, netProfit);
      if (!capCheck.allowed) {
        await atomicBalanceChange(state.currentUser, minesState.bet, { operationId: newOperationId('MINESREF') });
        minesState.active = false;
        minesState.revealedMines = [..._demoPrivateMineSlots];
        renderMinesBoard();
        return showToast(`Достигнут суточный лимит Кибер-Полигона (${formatBaity(POLYGON_DAILY_EARN_LIMIT)}). Пакет возвращён.`, 'info');
      }
      minesState.active = false;
      minesState.revealedMines = [..._demoPrivateMineSlots];
      const opId = newOperationId('POL');
      await atomicBalanceChange(state.currentUser, winAmt, { operationId: opId });
      await recordPlayerFinancialStat(state.currentUser, 'income', 'polygon', netProfit > 0 ? netProfit : winAmt);
      showToast(`💎 Награда +${formatBaity(winAmt)} (x${minesState.multiplier.toFixed(2)})!`, 'success');
      renderMinesBoard();
    } finally {
      minesState.busy = false;
    }
  });
}

export async function startSpaceMiningExpedition(missionId, btnEl = null) {
  return withOperationLock(`space_mine_start_${missionId}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    if (appData.settings?.casino?.miningEnabled === false) return showToast('Космические экспедиции временно приостановлены!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    if (u.spaceExpedition && u.spaceExpedition.active) return showToast('Уже есть активная экспедиция!', 'info');

    const dailyEarned = getUserPolygonDailyEarned(u);
    if (dailyEarned >= POLYGON_DAILY_EARN_LIMIT) {
      return showToast(`Дневной лимит заработка на Полигоне (${formatBaity(POLYGON_DAILY_EARN_LIMIT)}) исчерпан!`, 'error');
    }

    const cfg = SPACE_MINING_CATALOG.find(m => m.id === missionId);
    if (!cfg) return;
    if ((u.balance || 0) < cfg.cost) return showToast(`Требуется ${formatBaity(cfg.cost)}.`, 'error');

    const opId = newOperationId('SPMIN');
    if (!await atomicBalanceChange(u.username, -cfg.cost, { requireFunds: true, operationId: opId })) return;

    const now = getServerTime(), durationMs = cfg.durationMinutes * 60 * 1000;
    const pct = cfg.minReturnPct + Math.random() * (cfg.maxReturnPct - cfg.minReturnPct);
    const reward = Math.round(cfg.cost * (1 + pct / 100));
    const uKey = normalizeLogin(u.username);

    await db.ref(`bankData/users/${uKey}/spaceExpedition`).set({
      active: true, missionId: cfg.id, title: cfg.title, cost: cfg.cost, reward, startedAt: now, endsAt: now + durationMs
    });
    incrementDailyQuestProgress(u.username, 'polygon');
    showToast(`🚀 Экспедиция «${cfg.title}» стартовала!`, 'success');
    renderSpaceMiningView();
  });
}

export async function claimSpaceMiningExpedition(btnEl = null) {
  return withOperationLock('space_mine_claim', btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || !u.spaceExpedition || !u.spaceExpedition.active) return;
    const now = getServerTime();
    const uKey = normalizeLogin(u.username);
    let claimedExpedition = null;
    let claimedReward = 0;
    let claimedNetProfit = 0;
    let wasDailyCapped = false;
    const txRes = await runTransaction(db.ref(`bankData/users/${uKey}`), cur => {
      if (!cur || !cur.spaceExpedition?.active) return;
      const exp = cur.spaceExpedition;
      const serverNow = getServerTime();
      const minDurationMs = Math.max(60000, Number(exp.endsAt || 0) - Number(exp.startedAt || 0));
      const deltaTime = serverNow - Number(exp.startedAt || 0);
      if (serverNow < Number(exp.endsAt || 0) || deltaTime < minDurationMs - 2000) return;
      const balance = Math.round(Number(cur.balance || 0));
      if (!Number.isSafeInteger(balance) || balance < 0) return;

      const cost = Math.max(0, Math.round(Number(exp.cost || 0)));
      const rawReward = Math.max(1, Math.round(Number(exp.reward || cost || 1000)));
      const rawNetProfit = Math.max(0, rawReward - cost);

      // Атомарная проверка и списание дневного лимита Полигона ДО зачисления награды
      const todayKey = getPolygonServerDateKey(serverNow);
      const earnedToday = cur.polygonDailyDate === todayKey ? Math.max(0, Math.round(Number(cur.polygonDailyEarned || 0))) : 0;
      const remainingLimit = Math.max(0, POLYGON_DAILY_EARN_LIMIT - earnedToday);
      const allowedNetProfit = Math.min(rawNetProfit, remainingLimit);
      const effectiveReward = cost > 0 ? (cost + allowedNetProfit) : Math.min(rawReward, remainingLimit);

      wasDailyCapped = allowedNetProfit < rawNetProfit;
      claimedExpedition = exp;
      claimedReward = effectiveReward;
      claimedNetProfit = allowedNetProfit;

      cur.polygonDailyDate = todayKey;
      cur.polygonDailyEarned = earnedToday + allowedNetProfit;
      cur.balance = balance + effectiveReward;
      cur.spaceExpedition = null;
      return cleanFirebaseObject(cur);
    });
    if (!txRes.committed) {
      return showToast('Корабль ещё в полёте или награда уже получена!', 'info');
    }

    const exp = claimedExpedition;
    const reward = claimedReward;
    const netProfit = claimedNetProfit;
    const opId = newOperationId('SPGOLD');
    if (netProfit > 0) {
      await recordPlayerFinancialStat(u.username, 'income', 'polygon', netProfit);
    }
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: 'КОСМИЧЕСКАЯ ЗОЛОТОДОБЫЧА (/club)', to: u.username, amount: reward,
      comment: `Добыча золота: ${exp.title}${wasDailyCapped ? ' (ограничено дневным лимитом Полигона)' : ''}`,
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    if (wasDailyCapped) {
      showToast(`🛡️ Дневной лимит Полигона (${formatBaity(POLYGON_DAILY_EARN_LIMIT)}) достигнут: возвращено +${formatBaity(reward)} (чистая прибыль ограничена).`, 'info');
    } else {
      showToast(`✨ Золото разгружено: +${formatBaity(reward)}!`, 'success');
    }
    renderCasinoClubView();
  });
}

let hackSession = { attemptsLeft: 3, winningNode: 0, finished: false, busy: false, startedAtServerMs: 0 };

export function openTerminalHackModal() {
  if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
  const u = findUser(state.currentUser);
  if (!u) return;

  const cSet = appData.settings?.casino || DEFAULT_SETTINGS.casino;
  const minR = Number(cSet.hackMinReward || 100), maxR = Number(cSet.hackMaxReward || 500);
  const rngLbl = document.getElementById('hackRewardRangeLabel');
  if (rngLbl) rngLbl.innerText = `${minR}–${maxR} ฿`;

  const now = getServerTime();
  const diff = (Number(u.lastTerminalHack || 0) + 24 * 3600 * 1000) - now;
  const modal = document.getElementById('terminalHackModal');
  const coolEl = document.getElementById('hackCooldownNotice');
  const attEl = document.getElementById('hackAttemptsLeft');
  const line1 = document.getElementById('hackMatrixLine1');

  if (diff > 0) {
    hackSession.finished = true;
    if (line1) line1.innerText = '> Шлюз заблокирован (1 раз в 24ч по серверному времени).';
    if (coolEl) coolEl.classList.remove('hidden');
    for (let i = 0; i < 4; i++) { const b = document.getElementById(`hackNodeBtn${i}`); if (b) b.disabled = true; }
  } else {
    gameStartTime = now;
    hackSession = { attemptsLeft: 3, winningNode: Math.floor(Math.random() * 4), finished: false, busy: false, startedAtServerMs: now };
    if (line1) line1.innerText = '> Выберите один из 4 зашифрованных узлов...';
    if (attEl) attEl.innerText = '3';
    if (coolEl) coolEl.classList.add('hidden');
    for (let i = 0; i < 4; i++) {
      const b = document.getElementById(`hackNodeBtn${i}`);
      if (b) {
        b.disabled = false;
        b.className = 'tap-btn p-3.5 rounded-2xl bg-emerald-950/50 hover:bg-emerald-900/70 border border-emerald-500/50 text-emerald-300 flex flex-col items-center justify-center gap-1 transition-all active:scale-95';
      }
    }
  }
  modal.classList.remove('hidden'); modal.classList.add('flex');
  updateRealtimeBusinessAndHackCounters();
}

export function closeTerminalHackModal() {
  const modal = document.getElementById('terminalHackModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

export async function attemptTerminalNodeHack(nodeIdx, btnEl = null) {
  return withOperationLock(`hack_node_${nodeIdx}`, btnEl, async () => {
    if (hackSession.finished || hackSession.busy || !state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u) return;
    const btn = document.getElementById(`hackNodeBtn${nodeIdx}`);
    if (!btn) return;

    const now = getServerTime();
    const deltaTime = now - Number(hackSession.startedAtServerMs || gameStartTime || 0);
    if (deltaTime < POLYGON_MIN_HACK_TIME_MS) {
      return showToast('Античит: слишком быстрое нажатие на шлюз!', 'error');
    }

    hackSession.busy = true;
    btn.disabled = true;
    hackSession.attemptsLeft--;

    const attEl = document.getElementById('hackAttemptsLeft');
    const line1 = document.getElementById('hackMatrixLine1');
    if (attEl) attEl.innerText = String(hackSession.attemptsLeft);

    const cSet = appData.settings?.casino || DEFAULT_SETTINGS.casino;
    const minR = Number(cSet.hackMinReward || 100), maxR = Number(cSet.hackMaxReward || 500), consolation = Number(cSet.hackConsolation || 25);
    const uKey = normalizeLogin(u.username);

    if (nodeIdx === hackSession.winningNode) {
      hackSession.finished = true;
      btn.className = 'tap-btn p-3.5 rounded-2xl bg-emerald-600 text-black border-2 border-bank-gold flex flex-col items-center justify-center gap-1 shadow-[0_0_25px_rgba(16,185,129,0.9)]';
      const reward = Math.floor(minR + Math.random() * Math.max(10, maxR - minR));
      const dailyCheck = await checkAndRecordPolygonDailyProfit(u.username, reward);
      if (!dailyCheck.allowed) {
        hackSession.busy = false;
        return showToast(dailyCheck.message, 'error');
      }

      const opId = newOperationId('HACK');
      await db.ref(`bankData/users/${uKey}/lastTerminalHack`).set(now);
      await atomicBalanceChange(u.username, reward, { operationId: opId });
      await recordPlayerFinancialStat(u.username, 'income', 'polygon', reward);
      await db.ref(`bankData/transactions/${opId}`).set({
        id: opId, from: 'ТЕРМИНАЛ КАЗНЫ (ВЗЛОМ)', to: u.username, amount: reward,
        comment: 'Успешный взлом защитного шлюза', timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
      });
      if (line1) line1.innerText = `> ДОСТУП ПОЛУЧЕН! Переведено +${reward} ฿!`;
      showToast(`🔓 ТЕРМИНАЛ ВЗЛОМАН! Грант +${formatBaity(reward)}!`, 'success');
    } else if (hackSession.attemptsLeft <= 0) {
      hackSession.finished = true;
      btn.className = 'tap-btn p-3.5 rounded-2xl bg-rose-950/70 border border-rose-500 text-rose-300 flex flex-col items-center justify-center gap-1';
      await db.ref(`bankData/users/${uKey}/lastTerminalHack`).set(now);
      await atomicBalanceChange(u.username, consolation, { operationId: newOperationId('HACKCONS') });
      await recordPlayerFinancialStat(u.username, 'income', 'polygon', consolation);
      if (line1) line1.innerText = `> Защита сработала. Бонус +${consolation} ฿!`;
      showToast(`Утешительный бонус: +${formatBaity(consolation)}!`, 'info');
    } else {
      btn.className = 'tap-btn p-3.5 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-rose-400 flex flex-col items-center justify-center gap-1 opacity-60';
      if (line1) line1.innerText = `> Узел #${nodeIdx + 1} пуст. Попробуйте другой!`;
    }
    hackSession.busy = false;
  });
}

// -------------------------------------------------------------------------
// 9. СЛУШАТЕЛИ FIREBASE, НАВИГАЦИЯ И ПРОБРОС В WINDOW
// -------------------------------------------------------------------------
export function toggleQuickAutoConvert(explicitVal) {
  userPrefs.autoConvertUnits = explicitVal !== undefined ? !!explicitVal : !userPrefs.autoConvertUnits;
  localStorage.setItem('mb_pref_auto_convert_units', String(userPrefs.autoConvertUnits));
  const cBox = document.getElementById('prefAutoConvertUnits');
  const wBox = document.getElementById('walletBottomAutoConvertToggle');
  const qBtn = document.getElementById('quickUnitModeBtn');
  if (cBox) cBox.checked = userPrefs.autoConvertUnits;
  if (wBox) wBox.checked = userPrefs.autoConvertUnits;
  if (qBtn) qBtn.innerText = userPrefs.autoConvertUnits ? 'Формат: K₿/M₿/G₿' : 'Формат: 1 000 ฿';
  requestRender();
  showToast(userPrefs.autoConvertUnits ? 'Включена авто-конвертация купюр (K₿, M₿, G₿, T₿, P₿)' : 'Включён полный числовой формат (1 000 ฿)', 'info');
}

export function togglePhoneShellMode() {
  userPrefs.phoneShell = !userPrefs.phoneShell;
  localStorage.setItem('mb_pref_phone_shell', String(userPrefs.phoneShell));
  document.body.classList.toggle('phone-shell-mode', userPrefs.phoneShell);
  applyActiveDevicePrefsToDOM();
  applyMobileNavLayoutToDOM();
  showToast(userPrefs.phoneShell ? 'Включён мобильный контейнер (Phone Shell 480px)' : 'Включён широкоэкранный режим', 'info');
  setTimeout(() => {
    if (state.currentRoute === '/market') {
      const sel = appData.marketAssets[state.selectedMarketAssetId];
      if (sel) drawMarketXYChart(sel);
    }
  }, 100);
}

function getCleanBasePathname() {
  const raw = window.location.pathname || '/';
  // Убираем /index.html из видимой адресной строки, сохраняя путь каталога (для GitHub Pages / Netlify)
  return raw.replace(/\/index\.html$/i, '/') || '/';
}

export function normalizeHashToRoute(rawHashStr) {
  const clean = String(rawHashStr || '').replace(/^#\/?/, '').trim();
  const low = clean.toLowerCase();
  if (!low || low === 'dashboard' || low === 'home') return { route: '/', sub: null, profileUser: null };
  if (low.startsWith('profile/')) {
    let uname = clean.slice('profile/'.length).split('?')[0];
    try { uname = decodeURIComponent(uname); } catch (e) {}
    return { route: '/profile', sub: null, profileUser: uname || null };
  }
  if (low === 'profile') return { route: '/profile', sub: null, profileUser: null };
  if (low === 'exchange') return { route: '/market', sub: 'exchange', profileUser: null };
  if (low === 'market') return { route: '/market', sub: null, profileUser: null };
  if (low === 'earn') return { route: '/earn', sub: null, profileUser: null };
  if (low === 'club' || low === 'polygon') return { route: '/club', sub: null, profileUser: null };
  if (low === 'settings' || low === 'seting') return { route: '/settings', sub: null, profileUser: null };
  if (low === 'admin') return { route: '/admin', sub: null, profileUser: null };
  return { route: '/', sub: null, profileUser: null };
}

export function detectInitialSlashRoute() {
  const path = (window.location.pathname || '').toLowerCase();
  const rawHash = (window.location.hash || '');
  const params = new URLSearchParams(window.location.search);
  const searchRoute = (params.get('route') || '').toLowerCase();
  const profileUserParam = params.get('profileUser') || '';

  // Убираем технические параметры (?v=...) и /index.html из видимой адресной строки
  try {
    const cleanBase = getCleanBasePathname();
    const cleanParams = new URLSearchParams(window.location.search);
    cleanParams.delete('v');
    const keptQs = cleanParams.toString();
    const parsedHash = normalizeHashToRoute(rawHash);
    let desiredHash = rawHash;
    if (parsedHash.route === '/profile' && parsedHash.profileUser) {
      desiredHash = `#profile/${encodeURIComponent(parsedHash.profileUser)}`;
    } else if (parsedHash.sub === 'exchange') {
      desiredHash = '#exchange';
    } else if (parsedHash.route !== '/') {
      desiredHash = `#${parsedHash.route.slice(1)}`;
    }
    const cleanUrl = cleanBase + (keptQs ? `?${keptQs}` : '') + (desiredHash || '');
    if (window.location.pathname + window.location.search + window.location.hash !== cleanUrl) {
      window.history.replaceState(null, document.title, cleanUrl);
    }
  } catch (e) {}

  const fromHash = normalizeHashToRoute(rawHash);
  if (fromHash.profileUser) {
    state.pendingDeepLinkProfileUser = fromHash.profileUser;
    return '/profile';
  }
  if (fromHash.sub === 'exchange') {
    state.currentMarketSubTab = 'exchange';
    return '/market';
  }
  if (fromHash.route !== '/') return fromHash.route;

  if (profileUserParam) {
    state.pendingDeepLinkProfileUser = profileUserParam;
    return '/profile';
  }
  if (path.endsWith('/profile') || searchRoute === 'profile') return '/profile';
  if (path.endsWith('/admin') || path.includes('/admin/') || searchRoute === 'admin') return '/admin';
  if (path.endsWith('/exchange') || searchRoute === 'exchange') { state.currentMarketSubTab = 'exchange'; return '/market'; }
  if (path.endsWith('/market') || path.includes('/market/') || searchRoute === 'market') return '/market';
  if (path.endsWith('/earn') || path.includes('/earn/') || searchRoute === 'earn') return '/earn';
  if (path.endsWith('/club') || path.includes('/club/') || searchRoute === 'club') return '/club';
  if (path.endsWith('/settings') || searchRoute === 'settings' || path.endsWith('/seting') || searchRoute === 'seting') return '/settings';
  return '/';
}

export function switchEarnSubTab(sub) {
  const valid = ['overview', 'businesses', 'realestate', 'cosmos'];
  const resolved = valid.includes(sub) ? sub : 'overview';
  state.currentEarnSubTab = resolved;

  const views = {
    overview: 'earnSubView-overview',
    businesses: 'mktSubView-businesses',
    realestate: 'mktSubView-realestate',
    cosmos: 'mktSubView-cosmos'
  };
  Object.entries(views).forEach(([key, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', key !== resolved);
  });

  valid.forEach(k => {
    const btn = document.getElementById(`earnSubBtn-${k}`);
    if (!btn) return;
    btn.className = k === resolved
      ? 'tap-btn px-3 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-royal font-black uppercase bg-bank-gold text-black shadow-md transition-all flex items-center gap-1.5 whitespace-nowrap'
      : 'tap-btn px-3 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-royal font-bold uppercase bg-bank-darkest text-emerald-300 border border-bank-border hover:bg-bank-card transition-all flex items-center gap-1.5 whitespace-nowrap';
  });

  updateDesktopAndMobileNavHighlights();

  if (resolved === 'businesses') renderMarketBusinessesShop();
  else if (resolved === 'realestate') renderRealEstateShop();
  else if (resolved === 'cosmos') renderCosmicEmpireShop();
}

export function openMarketDirect(subTab) {
  if (['businesses', 'realestate', 'cosmos'].includes(subTab)) {
    navigateRoute('/earn');
    switchEarnSubTab(subTab);
    return;
  }
  state.currentMarketSubTab = subTab || 'jewelry';
  navigateRoute('/market');
  switchMarketSubTab(state.currentMarketSubTab);
}

export function navigateRoute(route) {
  if (route === '/exchange') { state.currentMarketSubTab = 'exchange'; route = '/market'; }
  const normalized = ['/admin', '/market', '/earn', '/club', '/settings', '/seting', '/profile'].includes(route) ? route : '/';
  state.currentRoute = normalized;
  try {
    const cleanBase = getCleanBasePathname();
    if (normalized === '/') {
      if (window.location.hash || window.location.search.includes('v=')) {
        window.history.replaceState(null, document.title, cleanBase);
      }
    } else if (normalized === '/profile') {
      const targetUser = state.activeProfileUsername || state.pendingDeepLinkProfileUser || state.currentUser || '';
      const desiredHash = targetUser ? `#profile/${encodeURIComponent(targetUser)}` : '#profile';
      if (window.location.hash !== desiredHash) {
        window.history.pushState(null, document.title, cleanBase + desiredHash);
      }
    } else if (normalized === '/market' && state.currentMarketSubTab === 'exchange') {
      if (window.location.hash !== '#exchange') {
        window.history.pushState(null, document.title, cleanBase + '#exchange');
      }
    } else {
      const slug = normalized === '/seting' ? 'settings' : normalized.slice(1);
      const desiredHash = `#${slug}`;
      if (window.location.hash !== desiredHash) {
        window.history.pushState(null, document.title, cleanBase + desiredHash);
      }
    }
  } catch (e) {}
  const badge = document.getElementById('currentSlashRouteBadge');
  const pathTxt = document.getElementById('activeRoutePathText');
  if (badge) badge.innerText = normalized;
  if (pathTxt) pathTxt.innerText = `mirobyte.bank${normalized}`;
  renderCurrentView();
  if (normalized === '/earn') switchEarnSubTab(state.currentEarnSubTab || 'overview');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

export function navigateTab(tabName) {
  state.activeTabName = tabName;
  if (state.currentRoute !== '/') navigateRoute('/');
  ['dashboard', 'mail', 'leaderboard', 'banknotes', 'rules'].forEach(t => {
    document.getElementById(`tabContent-${t}`)?.classList.toggle('hidden', t !== tabName);
    const deskBtn = document.getElementById(`tabBtn-${t}`);
    if (deskBtn) {
      deskBtn.className = t === tabName
        ? 'tap-btn mb-desk-icon-btn px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all bg-emerald-600 text-emerald-950 shadow-md whitespace-nowrap flex items-center justify-center gap-1.5'
        : 'tap-btn mb-desk-icon-btn px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-all bg-bank-surface text-emerald-300 hover:bg-bank-card whitespace-nowrap flex items-center justify-center gap-1.5';
    }
  });
  updateDesktopAndMobileNavHighlights();
  if (tabName === 'mail') renderMailView();
  if (tabName === 'leaderboard') renderLeaderboard();
  if (tabName === 'banknotes') renderBanknotes();
}

export function switchMarketSubTab(sub) {
  if (sub === 'bazaar') {
    switchMarketSubTab('p2pauction');
    switchAuctionSubMode('direct');
    return;
  }
  if (['businesses', 'realestate', 'cosmos'].includes(sub)) {
    navigateRoute('/earn');
    switchEarnSubTab(sub);
    return;
  }
  const validTabs = ['exchange', 'jewelry', 'privileges', 'art', 'garage', 'p2pauction', 'purchases'];
  const resolvedSub = validTabs.includes(sub) ? sub : 'jewelry';
  state.currentMarketSubTab = resolvedSub;

  const isExchange = resolvedSub === 'exchange';
  const isJewelry = resolvedSub === 'jewelry';
  const activeViewKey = isJewelry ? 'privileges' : resolvedSub;

  // Заголовок и скрытие категорий Рынка, когда открыт самостоятельный раздел «БИРЖА»
  const titleEl = document.getElementById('marketMainHeaderTitle');
  const subtitleEl = document.getElementById('marketMainHeaderSubtitle');
  const catsWrap = document.getElementById('marketCategoriesWrap');
  if (titleEl) titleEl.innerText = isExchange ? 'БИРЖА' : 'РЫНОК';
  if (subtitleEl) subtitleEl.innerText = isExchange ? 'Императорская биржа акций и лимитных ордеров' : 'Торговая площадка BANK OF MIROBYTE';
  if (catsWrap) catsWrap.classList.toggle('hidden', isExchange);

  const viewKeys = ['exchange', 'privileges', 'art', 'garage', 'p2pauction', 'purchases'];
  viewKeys.forEach(k => {
    const view = document.getElementById(`mktSubView-${k}`);
    if (view) view.classList.toggle('hidden', k !== activeViewKey);
  });

  const btnKeys = ['jewelry', 'privileges', 'art', 'garage', 'p2pauction', 'purchases'];
  btnKeys.forEach(k => {
    const btn = document.getElementById(`mktSubBtn-${k}`);
    if (!btn) return;
    btn.className = k === resolvedSub
      ? 'tap-btn px-2.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-royal font-bold uppercase bg-bank-gold text-black shadow-md transition-all flex items-center gap-1.5 whitespace-nowrap'
      : 'tap-btn px-2.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-royal font-bold uppercase bg-bank-surface text-emerald-300 border border-bank-border hover:bg-bank-card transition-all flex items-center gap-1.5 whitespace-nowrap';
  });

  updateDesktopAndMobileNavHighlights();

  if (resolvedSub === 'exchange') {
    setTimeout(() => { const sel = appData.marketAssets[state.selectedMarketAssetId]; if (sel) drawMarketXYChart(sel); }, 30);
  } else if (resolvedSub === 'jewelry') {
    state.currentCustomizationSubTab = 'jewelry';
    switchCustomizationSubTab('jewelry');
  } else if (resolvedSub === 'privileges') {
    const nextCust = state.currentCustomizationSubTab === 'jewelry' ? 'frames' : (state.currentCustomizationSubTab || 'frames');
    switchCustomizationSubTab(nextCust);
  } else if (resolvedSub === 'art') renderLuxuryArtShop();
  else if (resolvedSub === 'garage') renderLuxuryGarageShop();
  else if (resolvedSub === 'realestate') renderRealEstateShop();
  else if (resolvedSub === 'cosmos') renderCosmicEmpireShop();
  else if (resolvedSub === 'businesses') renderMarketBusinessesShop();
  else if (resolvedSub === 'p2pauction') switchAuctionSubMode(state.currentAuctionSubMode);
  else if (resolvedSub === 'purchases') {
    const u = state.isDemoMode ? createDemoGuestProfile() : findUser(state.currentUser);
    if (u) renderUserInventoryVault(u);
  }
}

export function switchAuctionSubMode(mode) {
  state.currentAuctionSubMode = mode === 'direct' ? 'direct' : 'p2p';
  ['p2p', 'direct'].forEach(key => {
    const active = key === state.currentAuctionSubMode;
    const view = document.getElementById(`auctionSubView-${key}`);
    const btn = document.getElementById(`auctionSubModeBtn-${key}`);
    if (view) view.classList.toggle('hidden', !active);
    if (btn) {
      btn.className = active
        ? 'tap-btn px-3 py-2 rounded-xl text-[10px] sm:text-xs font-royal font-bold uppercase bg-bank-gold text-black shadow-md transition-all'
        : 'tap-btn px-3 py-2 rounded-xl text-[10px] sm:text-xs font-royal font-bold uppercase bg-bank-darkest text-bank-gold border border-bank-gold/40 hover:bg-bank-card transition-all';
    }
  });
  if (state.currentAuctionSubMode === 'direct') renderMarketListings();
  else renderP2PAuctionsView();
}

export function switchAdminTab(tabKey) {
  switchAdminCategory(tabKey);
  return;
}
function _legacySwitchAdminTab(tabKey) {
  state.currentAdminSubTab = tabKey;
  ['users', 'economy', 'business', 'casino'].forEach(k => {
    const v = document.getElementById(`adminTabView-${k}`);
    const b = document.getElementById(`adminTabBtn-${k}`);
    if (v) v.classList.toggle('hidden', k !== tabKey);
    if (b) {
      b.className = k === tabKey
        ? 'tap-btn p-2 rounded-2xl text-[10px] sm:text-xs font-royal font-bold uppercase bg-bank-gold text-black shadow-lg flex items-center justify-center gap-1 transition-all'
        : 'tap-btn p-2 rounded-2xl text-[10px] sm:text-xs font-royal font-bold uppercase bg-bank-surface text-emerald-300 border border-bank-border hover:bg-bank-card flex items-center justify-center gap-1 transition-all';
    }
  });
  if (tabKey === 'users') renderAdminUsersCompactCards();
  if (tabKey === 'economy') { populateAdminShopPriceEditor(); renderTreasuryCardDesigns(); renderAdminLoansList(); }
  if (tabKey === 'business') { renderAdminBusinessConfigInputs(); renderAdminTopMagnates(); }
  if (tabKey === 'casino') { populateAdminCasinoForm(); renderAdminSecurityLogs(); renderAdminTransactionsTable(); renderAdminAllMailsView(); }
}

// Остальные функции Торга, Биржи, Почты, Настроек, QR и Админки
export function selectMarketAsset(assetId) {
  if (!appData.marketAssets[assetId]) return;
  state.selectedMarketAssetId = assetId;
  renderMarketView();
}

export function setTradeQtyFraction(fraction = 1) {
  if (!state.currentUser) return;
  const u = findUser(state.currentUser);
  const sel = appData.marketAssets[state.selectedMarketAssetId];
  if (!u || !sel || sel.price <= 0) return;
  const budget = Math.floor((u.balance || 0) * Math.min(1, Math.max(0.05, Number(fraction || 1))));
  const maxAfford = calculateMaxAffordableShares(sel, budget);
  const inp = document.getElementById('tradeAssetQty');
  if (inp) inp.value = Math.max(1, maxAfford);
  updateTradeTotalCost();
}

export function setMaxBuyQty() {
  setTradeQtyFraction(1);
}

export function setSellAllQty() {
  if (!state.currentUser) return;
  const u = findUser(state.currentUser);
  const sel = appData.marketAssets[state.selectedMarketAssetId];
  if (!u || !sel) return;
  const owned = Math.max(0, Math.floor(Number(u.portfolio?.[sel.id] || 0)));
  if (owned <= 0) return showToast(`У вас нет акций ${sel.id} для продажи!`, 'info');
  const inp = document.getElementById('tradeAssetQty');
  if (inp) inp.value = Math.min(MAX_TRADE_QTY, owned);
  updateTradeTotalCost();
}

export async function executeAssetTrade(mode, btnEl = null, overrideParams = null) {
  const targetAssetId = overrideParams?.assetId || state.selectedMarketAssetId;
  const lockKey = overrideParams?.isLimitOrder ? `limit_trade_${targetAssetId}` : `asset_trade_${mode}_${targetAssetId}`;
  return withOperationLock(lockKey, btnEl, async () => {
    if (!state.currentUser) return false;
    const u = findUser(state.currentUser);
    const asset = appData.marketAssets[targetAssetId];
    if (!u || !asset || u.isBlocked) {
      if (!overrideParams?.silentToast) showToast('Ваш счёт заблокирован или актив не найден!', 'error');
      return false;
    }

    const rawQtyInput = overrideParams ? overrideParams.qty : document.getElementById('tradeAssetQty')?.value;
    const qty = parseStrictPositiveInt(rawQtyInput, 1, MAX_TRADE_QTY);
    if (qty === null) {
      if (!overrideParams?.silentToast) showToast(`Укажите количество бумаг от 1 до ${MAX_TRADE_QTY.toLocaleString()} шт.!`, 'error');
      return false;
    }

    const uKey = normalizeLogin(u.username);
    const now = getServerTime();
    const meta = (u.portfolioMeta && u.portfolioMeta[asset.id]) || {};

    if (!overrideParams?.isLimitOrder && meta.lastTradeMs && (now - Number(meta.lastTradeMs)) < TRADE_COOLDOWN_MS) {
      const waitSec = Math.ceil((TRADE_COOLDOWN_MS - (now - Number(meta.lastTradeMs))) / 1000);
      showToast(`Подождите ${waitSec} сек. перед следующей сделкой по ${asset.id}!`, 'info');
      return false;
    }

    const def = DEFAULT_MARKET_ASSETS[asset.id] || {};
    const minMean = Math.max(5, Number(asset.minMeanPrice || def.minMeanPrice || 100));
    const opId = newOperationId('MKT');

    const exCfg = appData.settings?.exchange || DEFAULT_EXCHANGE_CONFIG;
    if (isBackendApiConfigured() && !state.isDemoMode) {
      try {
        const res = await apiPostAuthenticated('/economy/market-trade', {
          mode,
          assetId: asset.id,
          qty,
          idempotencyKey: opId,
          isLimitOrder: Boolean(overrideParams?.isLimitOrder)
        }, { 'Idempotency-Key': opId });
        if (!res.ok || !res.data?.ok) {
          if (!overrideParams?.silentToast) showToast(res.data?.error || 'Ошибка сделки на сервере.', 'error');
          return false;
        }
        const d = res.data;
        incrementDailyQuestProgress(u.username, 'trade');
        if (!overrideParams?.silentToast) {
          if (mode === 'buy') {
            showToast(`📈 Куплено ${qty.toLocaleString()} шт. ${asset.id} за ${formatBaity(d.totalCost || d.totalAmount || 0)} (курс → ${formatBaity(d.nextPrice || 0)})`, 'success');
          } else {
            showToast(`📈 Продано ${qty.toLocaleString()} шт. ${asset.id}! Выплата: +${formatBaity(d.netPayout || d.totalAmount || 0)} (курс → ${formatBaity(d.nextPrice || 0)})`, 'success');
          }
        }
        return true;
      } catch (err) {
        if (!overrideParams?.silentToast) showToast(err.message || 'Ошибка сделки на сервере.', 'error');
        return false;
      }
    }

    if (mode === 'buy') {
      const preQuote = calculateExchangeTradeQuote(asset, 'buy', qty, 0);
      if ((u.balance || 0) < preQuote.totalCost) {
        if (!overrideParams?.silentToast) showToast(`Недостаточно Байти! Требуется ${formatBaity(preQuote.totalCost)}.`, 'error');
        return false;
      }

      // 1. Атомарно рассчитываем цену исполнения и обновляем стакан актива
      let execQuote = null;
      let prevAssetSnapshot = null;
      const assetTx = await runTransaction(db.ref(`bankData/marketAssets/${asset.id}`), (aSnap) => {
        const cur = aSnap || { ...def, ...asset };
        prevAssetSnapshot = JSON.parse(JSON.stringify(cur));
        const q = calculateExchangeTradeQuote(cur, 'buy', qty, 0);
        execQuote = q;
        const cShares = Math.max(0, Math.round(Number(cur.totalSharesBought || 0))) + qty;
        const cMean = computeGrowingAssetMeanPrice(minMean, cShares, cur.meanPrice, q.nextPrice, cur.liquidityDepth || 25000, exCfg);
        const cHist = [...(cur.history || []).slice(-(MAX_CHART_POINTS - 1)), q.nextPrice];
        return cleanFirebaseObject({
          ...cur,
          minMeanPrice: minMean,
          liquidityDepth: Math.max(2000, Math.round(Number(cur.liquidityDepth || def.liquidityDepth || 25000))),
          dividendHourlyPct: Number(cur.dividendHourlyPct || def.dividendHourlyPct || 0.45),
          totalSharesBought: cShares,
          meanPrice: cMean,
          prevPrice: q.spotPrice,
          price: q.nextPrice,
          history: cHist
        });
      });

      if (!assetTx.committed || !execQuote) {
        if (!overrideParams?.silentToast) showToast('Биржа занята, повторите сделку!', 'error');
        return false;
      }

      // 2. Атомарно списываем средства и зачисляем акции
      let failReason = '';
      const userTx = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
        if (!userSnap) return userSnap;
        const bal = Math.round(Number(userSnap.balance || 0));
        if (bal < execQuote.totalCost) {
          failReason = `Недостаточно Байти! С учётом проскальзывания требуется ${formatBaity(execQuote.totalCost)}.`;
          return;
        }
        const curOwned = Math.max(0, Math.floor(Number(userSnap.portfolio?.[asset.id] || 0)));
        const prevAvg = Number(userSnap.portfolioMeta?.[asset.id]?.avgBuyPrice || execQuote.avgExecPrice);
        const newAvgBuyPrice = Math.round(((curOwned * prevAvg) + execQuote.grossAmount) / (curOwned + qty));

        userSnap.balance = bal - execQuote.totalCost;
        if (!userSnap.portfolio) userSnap.portfolio = {};
        userSnap.portfolio[asset.id] = curOwned + qty;
        if (!userSnap.portfolioMeta) userSnap.portfolioMeta = {};
        userSnap.portfolioMeta[asset.id] = { avgBuyPrice: newAvgBuyPrice, lastTradeMs: now };
        if (!userSnap.lastDividendClaimMs) userSnap.lastDividendClaimMs = now;

        if (!userSnap.stats) userSnap.stats = {};
        if (!userSnap.stats.expense) userSnap.stats.expense = {};
        userSnap.stats.expense.stocksInvest = Math.round(Number(userSnap.stats.expense.stocksInvest || 0)) + execQuote.totalCost;
        return cleanFirebaseObject(userSnap);
      });

      if (!userTx.committed) {
        // Откат цены актива, если у пользователя не хватило средств
        if (prevAssetSnapshot) await db.ref(`bankData/marketAssets/${asset.id}`).set(cleanFirebaseObject(prevAssetSnapshot));
        if (!overrideParams?.silentToast) showToast(failReason || 'Сделка покупки отклонена.', 'error');
        return false;
      }

      await addTreasuryTaxOrProfit(execQuote.feeAmt);
      await db.ref(`bankData/transactions/${opId}`).set({
        id: opId, from: u.username, to: `БИРЖА МИРОБАЙТ (${asset.id})`, amount: execQuote.totalCost,
        comment: `Покупка ${qty.toLocaleString()} шт. «${asset.name}» (ср. ${formatBaity(Math.round(execQuote.avgExecPrice))}, ком. 1.5% = ${formatBaity(execQuote.feeAmt)})`,
        timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
      });
      await db.ref(`bankData/marketTrades/${opId}`).set(cleanFirebaseObject({
        id: opId, user: u.username, assetId: asset.id, assetName: asset.name, mode: 'buy',
        qty, avgPrice: Math.round(execQuote.avgExecPrice), totalAmount: execQuote.totalCost,
        impactPct: Number(execQuote.impactPct.toFixed(2)), timestampMs: now
      }));
      incrementDailyQuestProgress(u.username, 'trade');
      if (!overrideParams?.silentToast) {
        showToast(`Куплено ${qty.toLocaleString()} шт. ${asset.id} за ${formatBaity(execQuote.totalCost)}!`, 'success');
      }
      return true;
    } else {
      const curOwnedLocal = Math.max(0, Math.floor(Number(u.portfolio?.[asset.id] || 0)));
      if (curOwnedLocal < qty) {
        if (!overrideParams?.silentToast) showToast(`У вас только ${curOwnedLocal.toLocaleString()} шт. актива ${asset.id}!`, 'error');
        return false;
      }

      const userAvgBuy = Math.max(0, Number(meta.avgBuyPrice || asset.price || minMean));

      // 1. Атомарно рассчитываем цену продажи и двигаем стакан вниз
      let execQuote = null;
      let prevAssetSnapshot = null;
      const assetTx = await runTransaction(db.ref(`bankData/marketAssets/${asset.id}`), (aSnap) => {
        const cur = aSnap || { ...def, ...asset };
        prevAssetSnapshot = JSON.parse(JSON.stringify(cur));
        const q = calculateExchangeTradeQuote(cur, 'sell', qty, userAvgBuy);
        execQuote = q;
        const cShares = Math.max(0, Math.round(Number(cur.totalSharesBought || 0)) - qty);
        const cMean = computeGrowingAssetMeanPrice(minMean, cShares, cur.meanPrice, q.nextPrice, cur.liquidityDepth || 25000, exCfg);
        const cHist = [...(cur.history || []).slice(-(MAX_CHART_POINTS - 1)), q.nextPrice];
        return cleanFirebaseObject({
          ...cur,
          minMeanPrice: minMean,
          liquidityDepth: Math.max(2000, Math.round(Number(cur.liquidityDepth || def.liquidityDepth || 25000))),
          dividendHourlyPct: Number(cur.dividendHourlyPct || def.dividendHourlyPct || 0.45),
          totalSharesBought: cShares,
          meanPrice: cMean,
          prevPrice: q.spotPrice,
          price: q.nextPrice,
          history: cHist
        });
      });

      if (!assetTx.committed || !execQuote) {
        if (!overrideParams?.silentToast) showToast('Биржа занята, повторите продажу!', 'error');
        return false;
      }

      // 2. Атомарно списываем акции и начисляем чистую выплату
      let failReason = '';
      const userTx = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
        if (!userSnap) return userSnap;
        const curOwned = Math.max(0, Math.floor(Number(userSnap.portfolio?.[asset.id] || 0)));
        if (curOwned < qty) {
          failReason = `У вас только ${curOwned.toLocaleString()} шт. актива ${asset.id}!`;
          return;
        }
        userSnap.portfolio[asset.id] = curOwned - qty;
        if (!userSnap.portfolioMeta) userSnap.portfolioMeta = {};
        if (!userSnap.portfolioMeta[asset.id]) userSnap.portfolioMeta[asset.id] = {};
        userSnap.portfolioMeta[asset.id].lastTradeMs = now;
        if (curOwned - qty <= 0) userSnap.portfolioMeta[asset.id].avgBuyPrice = 0;
        userSnap.balance = Math.round(Number(userSnap.balance || 0)) + execQuote.netPayout;

        if (!userSnap.stats) userSnap.stats = {};
        if (!userSnap.stats.income) userSnap.stats.income = {};
        userSnap.stats.income.stocks = Math.round(Number(userSnap.stats.income.stocks || 0)) + execQuote.netPayout;
        return cleanFirebaseObject(userSnap);
      });

      if (!userTx.committed) {
        if (prevAssetSnapshot) await db.ref(`bankData/marketAssets/${asset.id}`).set(cleanFirebaseObject(prevAssetSnapshot));
        if (!overrideParams?.silentToast) showToast(failReason || 'Сделка продажи отклонена.', 'error');
        return false;
      }

      const totalTreasuryCut = execQuote.feeAmt + execQuote.profitTaxAmt;
      await addTreasuryTaxOrProfit(totalTreasuryCut);
      await db.ref(`bankData/transactions/${opId}`).set({
        id: opId, from: `БИРЖА МИРОБАЙТ (${asset.id})`, to: u.username, amount: execQuote.netPayout,
        comment: `Продажа ${qty.toLocaleString()} шт. «${asset.name}» (ком. 1.5%: ${formatBaity(execQuote.feeAmt)}${execQuote.profitTaxAmt > 0 ? `, налог с прибыли 10%: ${formatBaity(execQuote.profitTaxAmt)}` : ''})`,
        timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
      });
      await db.ref(`bankData/marketTrades/${opId}`).set(cleanFirebaseObject({
        id: opId, user: u.username, assetId: asset.id, assetName: asset.name, mode: 'sell',
        qty, avgPrice: Math.round(execQuote.avgExecPrice), totalAmount: execQuote.netPayout,
        impactPct: Number(execQuote.impactPct.toFixed(2)), timestampMs: now
      }));
      incrementDailyQuestProgress(u.username, 'trade');
      if (!overrideParams?.silentToast) {
        showToast(`Продано ${qty.toLocaleString()} шт. ${asset.id}! Выплата: +${formatBaity(execQuote.netPayout)}.`, 'success');
      }
      return true;
    }
  });
}

export async function claimStockDividends(btnEl = null) {
  return withOperationLock('claim_stock_dividends', btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const uKey = normalizeLogin(u.username);
    const now = getServerTime();
    let paidAmt = 0;

    const tx = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap) return userSnap;
      const calc = calculatePendingStockDividends(userSnap, appData.marketAssets, now);
      if (calc.totalPending < 1) return;
      const petMult = 1 + getUserPetBonusPct(userSnap) / 100;
      paidAmt = Math.floor(calc.totalPending * petMult);
      userSnap.balance = Math.round(Number(userSnap.balance || 0)) + paidAmt;
      userSnap.lastDividendClaimMs = now;
      if (!userSnap.stats) userSnap.stats = {};
      if (!userSnap.stats.income) userSnap.stats.income = {};
      userSnap.stats.income.stocks = Math.round(Number(userSnap.stats.income.stocks || 0)) + paidAmt;
      return cleanFirebaseObject(userSnap);
    });

    if (!tx.committed || paidAmt < 1) {
      return showToast('Дивиденды ещё накапливаются (минимум 1 ฿).', 'info');
    }

    const opId = newOperationId('DIV');
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: 'ДИВИДЕНДЫ БИРЖИ МИРОБАЙТ', to: u.username, amount: paidAmt,
      comment: `Выплата дивидендов по портфелю акций`, timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(`💎 Получены дивиденды: +${formatBaity(paidAmt)}!`, 'success');
    renderMarketView();
  });
}

export async function createMarketLimitOrder(e) {
  e.preventDefault();
  const btn = document.getElementById('limitOrderSubmitBtn');
  return withOperationLock('create_limit_order', btn, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    const asset = appData.marketAssets[state.selectedMarketAssetId];
    if (!u || !asset || u.isBlocked) return;

    const mode = document.getElementById('limitOrderMode')?.value === 'sell' ? 'sell' : 'buy';
    const targetPrice = parseStrictPositiveInt(document.getElementById('limitOrderTargetPrice')?.value, 1, 1000000000);
    const qty = parseStrictPositiveInt(document.getElementById('limitOrderQty')?.value, 1, MAX_TRADE_QTY);
    if (!targetPrice || !qty) return showToast('Укажите корректную целевую цену и количество!', 'error');

    const existingCount = Object.keys(u.marketOrders || {}).length;
    if (existingCount >= MAX_USER_LIMIT_ORDERS) {
      return showToast(`Максимум ${MAX_USER_LIMIT_ORDERS} активных приказов брокеру!`, 'error');
    }

    if (mode === 'sell') {
      const owned = Math.floor(Number(u.portfolio?.[asset.id] || 0));
      if (owned < qty) return showToast(`У вас только ${owned.toLocaleString()} шт. ${asset.id}!`, 'error');
    } else {
      const estQuote = calculateExchangeTradeQuote({ ...asset, price: targetPrice }, 'buy', qty);
      if ((u.balance || 0) < estQuote.totalCost) {
        return showToast(`На балансе недостаточно средств (нужно ~${formatBaity(estQuote.totalCost)}).`, 'error');
      }
    }

    const uKey = normalizeLogin(u.username);
    const orderId = newOperationId('ORD');
    const now = getServerTime();
    await db.ref(`bankData/users/${uKey}/marketOrders/${orderId}`).set(cleanFirebaseObject({
      id: orderId, assetId: asset.id, assetName: asset.name, mode, targetPrice, qty, createdAtMs: now
    }));
    showToast(`📌 Приказ брокеру создан: ${mode === 'buy' ? 'Купить' : 'Продать'} ${qty.toLocaleString()} ${asset.id} при курсе ${mode === 'buy' ? '≤' : '≥'} ${formatBaity(targetPrice)}!`, 'success');
    const priceInp = document.getElementById('limitOrderTargetPrice');
    if (priceInp) priceInp.value = '';
    renderMarketView();
  });
}

export async function cancelMarketLimitOrder(orderId, btnEl = null) {
  return withOperationLock(`cancel_order_${orderId}`, btnEl, async () => {
    if (!state.currentUser || !orderId) return;
    const uKey = normalizeLogin(state.currentUser);
    await db.ref(`bankData/users/${uKey}/marketOrders/${orderId}`).remove();
    showToast('Приказ брокеру отменён.', 'info');
    renderMarketView();
  });
}

let limitOrderCheckBusy = false;
async function checkAndExecuteTriggeredLimitOrders() {
  if (limitOrderCheckBusy || state.isDemoMode || !state.currentUser) return;
  const u = findUser(state.currentUser);
  if (!u || u.isBlocked || !u.marketOrders) return;
  const entries = Object.entries(u.marketOrders);
  if (entries.length === 0) return;

  limitOrderCheckBusy = true;
  try {
    const uKey = normalizeLogin(u.username);
    for (const [orderId, ord] of entries) {
      if (!ord || !ord.assetId) continue;
      const asset = appData.marketAssets[ord.assetId];
      if (!asset) continue;
      const triggered = (ord.mode === 'buy' && asset.price <= ord.targetPrice) || (ord.mode === 'sell' && asset.price >= ord.targetPrice);
      if (!triggered) continue;

      // Удаляем приказ до исполнения, чтобы исключить повторное срабатывание
      await db.ref(`bankData/users/${uKey}/marketOrders/${orderId}`).remove();
      const ok = await executeAssetTrade(ord.mode, null, { assetId: ord.assetId, qty: ord.qty, silentToast: true, isLimitOrder: true });
      if (ok) {
        showToast(`🤖 Брокер исполнил приказ: ${ord.mode === 'buy' ? 'Куплено' : 'Продано'} ${Number(ord.qty).toLocaleString()} ${ord.assetId} по ${formatBaity(asset.price)}!`, 'success');
      } else {
        showToast(`🤖 Приказ по ${ord.assetId} снят: недостаточно средств или акций.`, 'info');
      }
    }
  } finally {
    limitOrderCheckBusy = false;
  }
}

export async function triggerMarketTick(isManual = false) {
  if (state.isDemoMode || !state.currentUser) return;
  const now = getServerTime();

  if (isBackendApiConfigured()) {
    try {
      const res = await apiPostAuthenticated('/economy/market-tick', { manual: isManual });
      if (res.ok && res.data?.ok) {
        if (isManual) showToast('Котировки Биржи синхронизированы сервером!', 'info');
        return;
      }
    } catch (e) {}
  }

  if (!isManual) {
    const localLast = Number(appData.marketAssets?.SHRM?.lastTickMs || 0);
    if (localLast > 0 && (now - localLast) < 18000) return;
    try {
      const tickLock = await runTransaction(db.ref('bankData/marketAssets/SHRM/lastTickMs'), (lastMs) => {
        if (lastMs && (now - Number(lastMs)) < 18000) return;
        return now;
      });
      if (!tickLock.committed) return;
    } catch (e) {
      if (localLast > 0 && (now - localLast) < 18000) return;
    }
  }

  const updates = {};
  const isStorm = appData.settings?.activeEvent?.active && appData.settings?.activeEvent?.type === 'financial_storm';
  const exCfg = appData.settings?.exchange || DEFAULT_EXCHANGE_CONFIG;
  Object.values(appData.marketAssets).forEach(a => {
    const step = computeMarketTickStep(a, { isStorm, cfgInput: exCfg });
    updates[`bankData/marketAssets/${a.id}/meanPrice`] = step.meanPrice;
    updates[`bankData/marketAssets/${a.id}/prevPrice`] = step.prevPrice;
    updates[`bankData/marketAssets/${a.id}/price`] = step.price;
    updates[`bankData/marketAssets/${a.id}/lastTickMs`] = now;
    updates[`bankData/marketAssets/${a.id}/history`] = [...(a.history || []).slice(-(MAX_CHART_POINTS - 1)), step.price];
  });
  try {
    await db.ref().update(updates);
    if (isManual) showToast('Котировки Биржи синхронизированы!', 'info');
  } catch (err) {
    console.warn('Market tick update failed:', err);
  }
}

export function openAssetPhotoInspectorModal(itemId, category) {
  const u = state.currentUser ? findUser(state.currentUser) : null;
  let item = null;
  let catBadge = 'ПАЛАТА РОСКОШИ И АКТИВОВ';

  if (category === 'art') {
    item = LUXURY_ART_CATALOG.find(x => x.id === itemId);
    catBadge = '🎨 ИМПЕРАТОРСКИЙ ЭРМИТАЖ И ФИЛАТЕЛИЯ';
  } else if (category === 'garage') {
    item = LUXURY_GARAGE_CATALOG.find(x => x.id === itemId);
    catBadge = '🏎️ ИМПЕРАТОРСКИЙ ГАРАЖ (ИЗНОС И ТО)';
  } else if (category === 'realestate') {
    item = REAL_ESTATE_CATALOG.find(x => x.id === itemId);
    catBadge = '🏙️ ДОХОДНАЯ НЕДВИЖИМОСТЬ (5%/ЧАС)';
  } else if (category === 'cosmos') {
    item = COSMIC_EMPIRE_CATALOG.find(x => x.id === itemId);
    catBadge = '🌌 КОСМИЧЕСКАЯ ЛОКАЦИЯ И БАЗЫ (1–5 УР.)';
  }

  const invMatch = (u && Array.isArray(u.inventory)) ? u.inventory.find(x => x && (x.id === itemId || x.instanceId === itemId)) : null;
  if (!item && invMatch) {
    item = { id: invMatch.id, title: invMatch.title, subtitle: invMatch.desc || '', price: invMatch.price || 0, image: invMatch.artwork };
  }
  if (!item) return;

  const unitPrice = getDynamicShopPrice(item.id, item.price, category);
  let ownedCount = 0;
  if (category === 'realestate') {
    ownedCount = Number(u?.realEstate?.[item.id]?.count || 0);
  } else {
    ownedCount = countUserOwnedAssetById(u, item.id);
  }

  const carCond = (category === 'garage' && invMatch) ? getCarCurrentCondition(invMatch, Date.now()) : 100;
  const effectiveVal = category === 'garage' ? Math.round(unitPrice * (carCond / 100)) : unitPrice;

  document.getElementById('assetInspectorCategoryBadge').innerText = catBadge;
  document.getElementById('assetInspectorTitle').innerText = item.title;
  document.getElementById('assetInspectorSubtitle').innerText = (item.author ? `${item.author} • ` : (item.subtitle ? `${item.subtitle} • ` : '')) + (item.info || '') + (category === 'garage' && ownedCount > 0 ? ` • Текущее состояние: ${carCond}%` : '');
  document.getElementById('assetInspectorImage').src = item.image || generateRoyalArtSvgDataUrl('crown', item.title);
  document.getElementById('assetInspectorOwnedBadge').innerText = `В собственности: ${ownedCount} шт.${category === 'garage' && ownedCount > 0 ? ` (Сост: ${carCond}%)` : ''}`;
  document.getElementById('assetInspectorUnitPrice').innerText = formatBaity(unitPrice);
  document.getElementById('assetInspectorCountText').innerText = `${ownedCount} шт.`;
  document.getElementById('assetInspectorTotalValuation').innerText = formatBaity(effectiveVal * ownedCount);

  const srvBtn = document.getElementById('assetInspectorServiceBtn');
  if (srvBtn) {
    if (category === 'garage' && invMatch && carCond < 100) {
      const srvCost = getCarServiceCost(invMatch, appData.settings, Date.now());
      srvBtn.classList.remove('hidden');
      srvBtn.innerHTML = `🔧 Провести ТО до 100% (${formatBaity(srvCost)})`;
      srvBtn.onclick = () => {
        closeAssetPhotoInspectorModal();
        serviceSingleCar(invMatch.instanceId || invMatch.id, srvBtn);
      };
    } else {
      srvBtn.classList.add('hidden');
    }
  }

  const sellBtn = document.getElementById('assetInspectorSellBtn');
  if (sellBtn) {
    if (ownedCount > 0) {
      const netRefund = Math.max(1, Math.round(effectiveVal * (1 - LUXURY_RESALE_TAX_RATE)));
      sellBtn.classList.remove('hidden');
      sellBtn.innerHTML = `💰 Продать 1 шт. (+${formatBaity(netRefund)} | -25% налог)`;
      sellBtn.onclick = () => {
        closeAssetPhotoInspectorModal();
        sellLuxuryOrVaultAsset(category, item.id, sellBtn);
      };
    } else {
      sellBtn.classList.add('hidden');
    }
  }

  const buyBtn = document.getElementById('assetInspectorBuyMoreBtn');
  if (buyBtn) {
    if (category === 'realestate') {
      buyBtn.classList.remove('hidden');
      buyBtn.innerHTML = `<i class="fa-solid fa-cart-plus mr-1"></i> Докупить (+1 за ${formatBaity(unitPrice)})`;
      buyBtn.onclick = () => {
        closeAssetPhotoInspectorModal();
        buyRealEstateObject(item.id, buyBtn);
      };
    } else if (['art', 'garage', 'cosmos'].includes(category)) {
      buyBtn.classList.remove('hidden');
      buyBtn.innerHTML = `<i class="fa-solid fa-cart-plus mr-1"></i> Докупить (+1 за ${formatBaity(unitPrice)})`;
      buyBtn.onclick = () => {
        closeAssetPhotoInspectorModal();
        buyLuxuryCatalogAsset(item.id, category, buyBtn);
      };
    } else {
      buyBtn.classList.add('hidden');
    }
  }

  const modal = document.getElementById('assetPhotoInspectorModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

export function closeAssetPhotoInspectorModal() {
  const modal = document.getElementById('assetPhotoInspectorModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

export async function sellLuxuryOrVaultAsset(category, itemId, btnEl = null) {
  return withOperationLock(`sell_asset_${category}_${itemId}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const uKey = normalizeLogin(u.username), now = getServerTime();

    if (category === 'realestate') {
      const reCfg = REAL_ESTATE_CATALOG.find(x => x.id === itemId);
      const curData = u.realEstate?.[itemId];
      const curCount = Number(curData?.count || 0);
      if (!reCfg || curCount <= 0) return showToast('У вас нет этого объекта недвижимости!', 'error');

      const effLvl = getRealEstateEffectiveLevel(curData, now);
      const unitPrice = getRealEstateUnitValuation(reCfg, effLvl, appData.settings);
      const taxAmt = Math.max(1, Math.round(unitPrice * LUXURY_RESALE_TAX_RATE));
      const netRefund = Math.max(1, unitPrice - taxAmt);

      const ok = await askRoyalConfirm({
        title: 'Продажа объекта недвижимости',
        message: `Продать 1 ед. «${reCfg.title}» государству?\n• Оценка: ${formatBaity(unitPrice)}\n• Налог в Казну (25%): -${formatBaity(taxAmt)}\n• Чистыми к выплате (75%): +${formatBaity(netRefund)}`,
        okText: `Продать за +${formatBaity(netRefund)}`
      });
      if (!ok) return;

      const reCalc = calculateUserRealEstateRent(u, appData.settings, now, false);
      const pendingRent = Math.floor(reCalc.perItem[itemId]?.earned || 0);

      const opId = newOperationId('RESELL');
      if (curCount - 1 <= 0) {
        await db.ref(`bankData/users/${uKey}/realEstate/${itemId}`).remove();
      } else {
        await db.ref(`bankData/users/${uKey}/realEstate/${itemId}`).update({ count: curCount - 1, upgradeLevel: effLvl, upgradeTargetLevel: null, upgradeEndsAt: null, lastCollected: now });
      }

      await atomicBalanceChange(u.username, netRefund + pendingRent, { operationId: opId });
      await addTreasuryTaxOrProfit(taxAmt);
      await db.ref(`bankData/transactions/${opId}`).set({
        id: opId, from: 'ПАЛАТА НЕДВИЖИМОСТИ (ВЫКУП 75%)', to: u.username, amount: netRefund + pendingRent,
        comment: `Продажа 1 ед. «${reCfg.title}» (Налог Казны 25% = ${taxAmt} ฿)`,
        timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
      });

      showToast(`🏢 Продан 1 объект «${reCfg.title}»! Выплачено +${formatBaity(netRefund + pendingRent)}.`, 'success');
      renderMarketView();
      return;
    }

    const inv = Array.isArray(u.inventory) ? [...u.inventory] : [];
    const matchIndex = inv.findIndex(x => x && (x.id === itemId || x.instanceId === itemId || x.title === itemId));
    if (matchIndex === -1) return showToast('Этот предмет не найден в вашей Сокровищнице!', 'error');

    const targetItem = inv[matchIndex];
    let catCatalog = null;
    if (category === 'art') catCatalog = LUXURY_ART_CATALOG.find(x => x.id === targetItem.id);
    else if (category === 'garage') catCatalog = LUXURY_GARAGE_CATALOG.find(x => x.id === targetItem.id);
    else if (category === 'cosmos') catCatalog = COSMIC_EMPIRE_CATALOG.find(x => x.id === targetItem.id);

    const rawPrice = catCatalog ? getDynamicShopPrice(catCatalog.id, catCatalog.price, category) : Math.max(10, Number(targetItem.price || 100));
    const carCond = (category === 'garage' || targetItem.category === 'garage') ? getCarCurrentCondition(targetItem, Date.now()) : 100;
    const basePrice = Math.max(10, Math.round(rawPrice * (carCond / 100)));
    const taxAmt = Math.max(1, Math.round(basePrice * LUXURY_RESALE_TAX_RATE));
    const netRefund = Math.max(1, basePrice - taxAmt);

    const ok = await askRoyalConfirm({
      title: 'Продажа имущества в Казну',
      message: `Продать 1 шт. «${targetItem.title}»${carCond < 100 ? ` (Состояние авто: ${carCond}%)` : ''}?\n• Оценка с учётом состояния: ${formatBaity(basePrice)}\n• Пошлина в Казну (25%): -${formatBaity(taxAmt)}\n• Чистая выплата на ваш счёт (75%): +${formatBaity(netRefund)}`,
      okText: `Продать за +${formatBaity(netRefund)}`
    });
    if (!ok) return;

    let cosmicBonusRent = 0;
    let txTargetItem = null;
    let txNetRefund = netRefund;
    if (category === 'cosmos' || targetItem.category === 'cosmos') {
      const cosCalc = calculateUserCosmicRent(u, appData.settings, now);
      cosmicBonusRent = Math.floor(cosCalc.perItem[targetItem.id]?.earned || 0);
    }

    const opId = newOperationId('LUXSELL');
    const sellTx = await runTransaction(db.ref(`bankData/users/${uKey}`), cur => {
      if (!cur) return;
      const curInv = Array.isArray(cur.inventory) ? [...cur.inventory] : [];
      const curIndex = curInv.findIndex(x => x && (x.id === itemId || x.instanceId === itemId || x.title === itemId));
      if (curIndex === -1) return;
      txTargetItem = curInv[curIndex];
      curInv.splice(curIndex, 1);
      cur.inventory = cleanFirebaseObject(curInv);

      const balance = Math.round(Number(cur.balance || 0));
      if (!Number.isSafeInteger(balance) || balance < 0) return;
      let bonus = 0;
      if (category === 'cosmos' || txTargetItem.category === 'cosmos') {
        const cosCalc = calculateUserCosmicRent(cur, appData.settings, getServerTime());
        bonus = Math.floor(cosCalc.perItem[txTargetItem.id]?.earned || 0);
        cosmicBonusRent = bonus;
        if (!cur.cosmicBases) cur.cosmicBases = {};
        if (cur.cosmicBases[txTargetItem.id]) {
          cur.cosmicBases[txTargetItem.id].lastCollected = getServerTime();
        }
      }
      txNetRefund = netRefund;
      cur.balance = balance + txNetRefund + bonus;
      return cleanFirebaseObject(cur);
    });
    if (!sellTx.committed) return showToast('Предмет уже был продан или отсутствует в Сокровищнице!', 'error');
    await addTreasuryTaxOrProfit(taxAmt);

    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: 'КАЗНАЧЕЙСКИЙ ВЫКУП (75%)', to: u.username, amount: netRefund + cosmicBonusRent,
      comment: `Продажа «${targetItem.title}» (Налог 25% в Казну = ${taxAmt} ฿)`,
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });

    showToast(`💰 Продано «${targetItem.title}»! Получено +${formatBaity(netRefund + cosmicBonusRent)}.`, 'success');
    renderMarketView();
  });
}

export async function buyRealEstateObject(reId, btnEl = null) {
  return withOperationLock(`buy_re_${reId}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const item = REAL_ESTATE_CATALOG.find(x => x.id === reId);
    if (!item) return;
    const price = getDynamicShopPrice(item.id, item.price, 'realestate');
    if ((u.balance || 0) < price) return showToast(`Требуется ${formatBaity(price)}.`, 'error');

    const uKey = normalizeLogin(u.username), now = getServerTime();
    const curData = u.realEstate?.[reId] || { count: 0, status: 'idle', prepEndsAt: 0, lastCollected: now };
    const curCount = Number(curData.count || 0);
    const reCalc = calculateUserRealEstateRent(u, appData.settings, now, false);
    const pendingThis = Math.floor(reCalc.perItem[reId]?.earned || 0);

    const opId = newOperationId('REBUY');
    if (!await atomicBalanceChange(u.username, -price, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(price);
    if (pendingThis >= 1) {
      await atomicBalanceChange(u.username, pendingThis);
      await recordPlayerFinancialStat(u.username, 'income', 'crafts', pendingThis);
    }

    const effLvl = getRealEstateEffectiveLevel(curData, now);
    const keepUpgEnd = Number(curData.upgradeEndsAt || 0) > now ? Number(curData.upgradeEndsAt) : null;
    const keepUpgTarget = keepUpgEnd ? Number(curData.upgradeTargetLevel || effLvl) : null;
    await db.ref(`bankData/users/${uKey}/realEstate/${reId}`).set(cleanFirebaseObject({
      count: curCount + 1,
      status: curData.status || 'idle',
      prepEndsAt: curData.prepEndsAt || 0,
      upgradeLevel: effLvl,
      upgradeTargetLevel: keepUpgTarget,
      upgradeEndsAt: keepUpgEnd,
      lastCollected: now
    }));
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: u.username, to: 'ПАЛАТА НЕДВИЖИМОСТИ (КАЗНА)', amount: price,
      comment: `Покупка недвижимости: «${item.title}» (${curCount + 1} шт.)`, timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(`🏢 «${item.title}» приобретён (${curCount + 1} шт.)!`, 'success');
    renderRealEstateShop();
  });
}

export async function activateRealEstateRental(reId, btnEl = null) {
  return withOperationLock(`act_re_${reId}`, btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    const item = REAL_ESTATE_CATALOG.find(x => x.id === reId);
    if (!u || !item) return;
    const rData = u.realEstate?.[reId];
    if (!rData || Number(rData.count || 0) <= 0) return;

    const now = getServerTime(), prepEndsAt = now + (item.prepMinutes || 10) * 60 * 1000;
    await db.ref(`bankData/users/${normalizeLogin(u.username)}/realEstate/${reId}`).update({ status: 'active', prepEndsAt, lastCollected: prepEndsAt });
    showToast(`🔑 Подготовка «${item.title}» начата (${item.prepMinutes} мин)!`, 'success');
    renderRealEstateShop();
  });
}

export async function collectAllRealEstateRent(btnEl = null) {
  return withOperationLock('collect_re_rent', btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const now = getServerTime();
    const taxDecl = calculateUserTaxDeclaration(u, appData.loans, appData.settings, now, state.isDemoMode);
    if (taxDecl.isIncomeFrozen) {
      return showToast('❄️ Рента заморожена из-за просрочки налоговой декларации (72ч)! Оплатите налог или выпишите расписку в разделе «Промыслы».', 'error');
    }
    const reCalc = calculateUserRealEstateRent(u, appData.settings, now, false);
    const totalFloor = Math.floor(reCalc.totalPending);
    if (totalFloor < 1) return showToast('На счетах аренды ещё не накопился 1 ฿!', 'info');

    const opId = newOperationId('RENT');
    const uKey = normalizeLogin(u.username);
    let collectedAmount = 0;
    const rentTx = await runTransaction(db.ref(`bankData/users/${uKey}`), cur => {
      if (!cur) return;
      const serverNow = getServerTime();
      const rentCalc = calculateUserRealEstateRent(cur, appData.settings, serverNow, false);
      const amount = Math.floor(rentCalc.totalPending);
      if (amount < 1) return;
      const balance = Math.round(Number(cur.balance || 0));
      if (!Number.isSafeInteger(balance) || balance < 0) return;
      Object.keys(cur.realEstate || {}).forEach(reId => {
        const rd = cur.realEstate[reId];
        if (!rd) return;
        const effLvl = getRealEstateEffectiveLevel(rd, serverNow);
        if (effLvl > Number(rd.upgradeLevel || 0)) {
          rd.upgradeLevel = effLvl;
          rd.upgradeTargetLevel = null;
          rd.upgradeEndsAt = null;
        }
        if (rd.status === 'active' && serverNow >= Number(rd.prepEndsAt || 0)) {
          rd.lastCollected = serverNow;
        }
      });
      collectedAmount = amount;
      cur.balance = balance + amount;
      return cleanFirebaseObject(cur);
    });
    if (!rentTx.committed) return showToast('Арендная плата уже собрана или ещё не накопилась!', 'info');
    const collected = collectedAmount || totalFloor;
    await recordPlayerFinancialStat(u.username, 'income', 'crafts', collected);
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: 'АРЕНДА НЕДВИЖИМОСТИ', to: u.username, amount: collected,
      comment: 'Сбор арендной платы недвижимости', timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    incrementDailyQuestProgress(u.username, 'collect');
    showToast(`🏢 Арендная плата собрана: +${formatBaity(collected)}!`, 'success');
    renderRealEstateShop();
  });
}

export async function upgradeRealEstateObject(reId, btnEl = null) {
  return withOperationLock(`upg_re_${reId}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const item = REAL_ESTATE_CATALOG.find(x => x.id === reId);
    if (!item) return;

    const now = getServerTime();
    const uKey = normalizeLogin(u.username);
    let failReason = '';
    let paidCost = 0;
    let nextLevel = 0;
    let nextName = '';
    let durationMin = 0;
    let collectedPending = 0;

    const tx = await runTransaction(db.ref(`bankData/users/${uKey}`), cur => {
      if (!cur || !cur.realEstate || !cur.realEstate[reId]) {
        failReason = 'Вы ещё не владеете этим объектом недвижимости!';
        return;
      }
      const serverNow = getServerTime();
      const rd = cur.realEstate[reId];
      const count = Number(rd.count || 0);
      if (count <= 0) {
        failReason = 'Объект отсутствует!';
        return;
      }
      const effLvl = getRealEstateEffectiveLevel(rd, serverNow);
      if (Number(rd.upgradeEndsAt || 0) > serverNow) {
        failReason = 'Улучшение этого объекта уже идёт!';
        return;
      }
      if (effLvl >= MAX_REAL_ESTATE_UPGRADE_LEVEL) {
        failReason = 'Достигнут максимальный 5-й уровень улучшений!';
        return;
      }
      const cost = getRealEstateUpgradeCost(item, effLvl, count, appData.settings);
      const balance = Math.round(Number(cur.balance || 0));
      if (!Number.isSafeInteger(balance) || balance < cost) {
        failReason = `Требуется ${formatBaity(cost)} для улучшения до ур. ${effLvl + 1}!`;
        return;
      }

      const rentCalc = calculateUserRealEstateRent(cur, appData.settings, serverNow, false);
      const pendingThis = Math.floor(rentCalc.perItem[reId]?.earned || 0);
      const durMs = getRealEstateUpgradeDurationMs(effLvl);
      const upgMeta = REAL_ESTATE_UPGRADE_LEVELS[effLvl];

      rd.upgradeLevel = effLvl;
      rd.upgradeTargetLevel = effLvl + 1;
      rd.upgradeStartedAt = serverNow;
      rd.upgradeEndsAt = serverNow + durMs;
      if (rd.status === 'active' && serverNow >= Number(rd.prepEndsAt || 0)) {
        rd.lastCollected = serverNow;
      }
      cur.balance = balance - cost + pendingThis;

      paidCost = cost;
      nextLevel = effLvl + 1;
      nextName = upgMeta?.name || `Уровень ${nextLevel}`;
      durationMin = upgMeta?.durationMin || Math.round(durMs / 60000);
      collectedPending = pendingThis;
      return cleanFirebaseObject(cur);
    });

    if (!tx.committed) {
      return showToast(failReason || 'Не удалось запустить улучшение недвижимости.', 'error');
    }

    const opId = newOperationId('REUPG');
    await addTreasuryTaxOrProfit(paidCost);
    if (collectedPending > 0) {
      await recordPlayerFinancialStat(u.username, 'income', 'crafts', collectedPending);
    }
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: u.username, to: 'ПАЛАТА НЕДВИЖИМОСТИ (УЛУЧШЕНИЕ)', amount: paidCost,
      comment: `Улучшение «${item.title}» до ур. ${nextLevel}/5 (${nextName}, ${durationMin} мин)`,
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(`🏗️ Запущено улучшение «${item.title}» → Ур. ${nextLevel}/5 (${durationMin} мин)!`, 'success');
    renderRealEstateShop();
  });
}

export async function collectAllCosmicRent(btnEl = null) {
  return withOperationLock('collect_cosmic_rent', btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;

    const now = getServerTime();
    const cosCalc = calculateUserCosmicRent(u, appData.settings, now);
    const totalFloor = Math.floor(cosCalc.totalPending);
    if (totalFloor < 1) return showToast('На складах космических баз ещё не накопился минимум 1 ฿! Постройте и прокачайте базы внутри локаций.', 'info');

    const opId = newOperationId('COSRENT');
    const uKey = normalizeLogin(u.username);
    let collectedAmount = 0;
    let collectedTax = 0;
    let collectedUpkeep = 0;
    let collectedGross = 0;
    let appliedTaxPct = cosCalc.taxRatePct || 6;
    const rentTx = await runTransaction(db.ref(`bankData/users/${uKey}`), cur => {
      if (!cur) return;
      const serverNow = getServerTime();
      const rentCalc = calculateUserCosmicRent(cur, appData.settings, serverNow);
      const amount = Math.floor(rentCalc.totalPending);
      if (amount < 1) return;
      const balance = Math.round(Number(cur.balance || 0));
      if (!Number.isSafeInteger(balance) || balance < 0) return;
      if (!cur.cosmicBases) cur.cosmicBases = {};
      COSMIC_EMPIRE_CATALOG.forEach(cfg => {
        if (countUserOwnedAssetById(cur, cfg.id) > 0 && cur.cosmicBases[cfg.id]) {
          cur.cosmicBases[cfg.id].lastCollected = serverNow;
        }
      });
      if (!cur.cosmicRentLastCollected) cur.cosmicRentLastCollected = {};
      COSMIC_EMPIRE_CATALOG.forEach(cfg => {
        if (countUserOwnedAssetById(cur, cfg.id) > 0) cur.cosmicRentLastCollected[cfg.id] = serverNow;
      });
      collectedAmount = amount;
      collectedTax = Math.floor(rentCalc.totalTaxPending || 0);
      collectedUpkeep = Math.floor(rentCalc.totalUpkeepPending || 0);
      collectedGross = Math.floor(rentCalc.totalGrossPending || 0);
      appliedTaxPct = rentCalc.taxRatePct || 6;
      cur.balance = balance + amount;
      return cleanFirebaseObject(cur);
    });
    if (!rentTx.committed) return showToast('Выработка уже собрана или ещё не накопилась!', 'info');
    const collected = collectedAmount || totalFloor;
    if (collectedTax > 0) await addTreasuryTaxOrProfit(collectedTax);
    await recordPlayerFinancialStat(u.username, 'income', 'crafts', collected);
    if (collectedTax > 0) await recordPlayerFinancialStat(u.username, 'expense', 'taxes', collectedTax);
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: 'ИНФРАСТРУКТУРНЫЕ БАЗЫ КОСМОСА', to: u.username, amount: collected,
      comment: `Сбор выработки космо-баз (брутто ${formatBaity(collectedGross)}, содерж. -${formatBaity(collectedUpkeep)}, межпланетный налог ${appliedTaxPct}%: -${formatBaity(collectedTax)})`,
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });

    incrementDailyQuestProgress(u.username, 'collect');
    showToast(`🪐 Выработка Космо-Баз собрана: +${formatBaity(collected)} (Межпланетный налог ${appliedTaxPct}%: -${formatBaity(collectedTax)} в Казну)!`, 'success');
    renderCosmicEmpireShop();
  });
}

export async function buyLuxuryCatalogAsset(itemId, category, btnEl = null) {
  return withOperationLock(`buy_luxury_${itemId}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;

    let catalog = LUXURY_ART_CATALOG, treasuryName = 'ИМПЕРАТОРСКИЙ ЭРМИТАЖ';
    if (category === 'garage') { catalog = LUXURY_GARAGE_CATALOG; treasuryName = 'АВТОСАЛОН МИРОБАЙТ'; }
    else if (category === 'cosmos') { catalog = COSMIC_EMPIRE_CATALOG; treasuryName = 'КОСМИЧЕСКАЯ ПАЛАТА ИМПЕРИИ'; }

    const item = catalog.find(x => x.id === itemId);
    if (!item) return;
    const curInv = Array.isArray(u.inventory) ? [...u.inventory] : [];
    const ownedCount = countUserOwnedAssetById(u, item.id);
    if (category === 'cosmos' && ownedCount >= MAX_COSMIC_COPIES_PER_LOCATION) {
      return showToast(`Достигнут лимит: максимум ${MAX_COSMIC_COPIES_PER_LOCATION} копий одной космической локации!`, 'error');
    }
    const price = getDynamicShopPrice(item.id, item.price, category);

    if ((u.balance || 0) < price) return showToast(`Требуется ${formatBaity(price)}.`, 'error');

    let bonusCosRent = 0;
    const uKey = normalizeLogin(u.username), now = getServerTime();
    if (category === 'cosmos') {
      const cosCalc = calculateUserCosmicRent(u, appData.settings, now);
      bonusCosRent = Math.floor(cosCalc.perItem[item.id]?.earned || 0);
      if (!u.cosmicBases?.[item.id]) {
        await db.ref(`bankData/users/${uKey}/cosmicBases/${item.id}`).set({ mining: 0, research: 0, power: 0, lastCollected: now });
      } else {
        await db.ref(`bankData/users/${uKey}/cosmicBases/${item.id}/lastCollected`).set(now);
      }
    }

    const opId = newOperationId('LUX');
    if (!await atomicBalanceChange(u.username, -price, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(price);
    if (bonusCosRent >= 1) {
      await atomicBalanceChange(u.username, bonusCosRent);
      await recordPlayerFinancialStat(u.username, 'income', 'crafts', bonusCosRent);
    }

    const newInvItem = {
      id: item.id,
      instanceId: newOperationId('INST'),
      category,
      title: item.title,
      desc: item.author ? `${item.author} • ${item.info}` : `${item.subtitle} • ${item.info}`,
      artwork: item.image,
      boughtFrom: treasuryName,
      price,
      prestige: item.prestige || 100,
      boughtAt: new Date(now).toLocaleDateString('ru-RU')
    };

    if (category === 'garage') {
      newInvItem.condition = 100;
      newInvItem.lastServicedMs = Date.now();
    }

    curInv.unshift(newInvItem);
    const nextPrestige = Number(u.prestigeScore || 0) + Number(item.prestige || 100);
    await db.ref(`bankData/users/${uKey}`).update({ inventory: cleanFirebaseObject(curInv), prestigeScore: nextPrestige });

    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: u.username, to: `${treasuryName} (КАЗНА)`, amount: price,
      comment: `Покупка: «${item.title}» (${ownedCount + 1} шт.)`, timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(`🎉 «${item.title}» приобретён (в наличии: ${ownedCount + 1} шт.)!`, 'success');
    renderMarketView();
  });
}

export async function buyPrivilegeFrame(frameId, btnEl = null) {
  return withOperationLock(`buy_frame_${frameId}`, btnEl, async () => {
    if (!state.currentUser) return;
    const frame = PRIVILEGE_FRAMES_CATALOG.find(f => f.id === frameId);
    const u = findUser(state.currentUser);
    if (!frame || !u) return;
    const price = getDynamicShopPrice(frame.id, frame.price);
    if ((u.balance || 0) < price) return showToast(`Требуется ${formatBaity(price)}.`, 'error');
    const opId = newOperationId('FRAME');
    if (!await atomicBalanceChange(u.username, -price, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(price);
    const uKey = normalizeLogin(u.username);
    const owned = Array.isArray(u.ownedFrames) ? [...u.ownedFrames] : [];
    if (!owned.includes(frame.id)) owned.push(frame.id);
    await db.ref(`bankData/users/${uKey}/ownedFrames`).set(owned);
    await db.ref(`bankData/users/${uKey}/avatarFrame`).set(frame.id);
    showToast(`VIP-рамка «${frame.name}» надета!`, 'success');
  });
}

export function equipAvatarFrame(frameId) {
  if (guardDemoReadOnly() || !state.currentUser) return;
  const u = findUser(state.currentUser);
  if (!u) return;
  const targetFrame = frameId === 'default' ? null : frameId;
  if (targetFrame) {
    const owned = Array.isArray(u.ownedFrames) ? u.ownedFrames : [];
    if (!owned.includes(targetFrame)) {
      return showToast('Сначала приобретите эту рамку в разделе «Кастомизация»!', 'error');
    }
  }
  // Мгновенное локальное обновление (без задержки до ответа Firebase)
  u.avatarFrame = targetFrame;
  applyEquippedDecorationsToDashboard(u);
  if (state.currentRoute === '/settings' || state.currentRoute === '/seting') renderSettingsPage();
  if (state.currentRoute === '/torg' && state.currentMarketSubTab === 'privileges') renderPrivilegeShop();
  requestRender();

  db.ref(`bankData/users/${normalizeLogin(state.currentUser)}/avatarFrame`).set(targetFrame).then(() => {
    showToast(targetFrame ? 'VIP-рамка применена и видна другим игрокам!' : 'Стандартная рамка возвращена.', 'success');
  });
}

export async function buyPrivilegeTitle(titleId, btnEl = null) {
  return withOperationLock(`buy_title_${titleId}`, btnEl, async () => {
    if (!state.currentUser) return;
    const item = PRIVILEGE_TITLES_CATALOG.find(t => t.id === titleId);
    const u = findUser(state.currentUser);
    if (!item || !u) return;
    const price = getDynamicShopPrice(item.id, item.price);
    if ((u.balance || 0) < price) return showToast(`Требуется ${formatBaity(price)}.`, 'error');
    const opId = newOperationId('TITLE');
    if (!await atomicBalanceChange(u.username, -price, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(price);
    const uKey = normalizeLogin(u.username);
    const owned = Array.isArray(u.ownedTitles) ? [...u.ownedTitles] : [];
    if (!owned.includes(item.id)) owned.push(item.id);
    await db.ref(`bankData/users/${uKey}/ownedTitles`).set(owned);
    await db.ref(`bankData/users/${uKey}/customStatus`).set(item.title);
    showToast(`Титул «${item.title}» установлен!`, 'success');
  });
}

export function equipPrivilegeTitle(titleId) {
  if (guardDemoReadOnly() || !state.currentUser) return;
  const item = PRIVILEGE_TITLES_CATALOG.find(t => t.id === titleId);
  if (item) db.ref(`bankData/users/${normalizeLogin(state.currentUser)}/customStatus`).set(item.title).then(() => showToast(`Титул «${item.title}» установлен!`, 'success'));
}

export async function buyPrivilegeCardDesign(cardId, price, themeKey, name, btnEl = null) {
  return withOperationLock(`buy_card_${cardId}`, btnEl, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    const actualPrice = getDynamicShopPrice(cardId, price);
    if (!u || (u.balance || 0) < actualPrice) return showToast('Недостаточно Байти!', 'error');
    const opId = newOperationId('CARD');
    if (!await atomicBalanceChange(u.username, -actualPrice, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(actualPrice);
    const uKey = normalizeLogin(u.username);
    const owned = Array.isArray(u.ownedCards) ? [...u.ownedCards] : ['emerald'];
    if (!owned.includes(cardId)) owned.push(cardId);
    const customObj = appData.cardDesigns && appData.cardDesigns[cardId];
    await db.ref(`bankData/users/${uKey}/ownedCards`).set(owned);
    await db.ref(`bankData/users/${uKey}/cardTheme`).set(themeKey);
    await db.ref(`bankData/users/${uKey}/cardBgImage`).set(customObj?.bgImage || null);
    showToast(`Дизайн «${name}» применён!`, 'success');
  });
}

export function handleCreateMarketListing(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('marketCreateLotSubmitBtn');
  return withOperationLock('create_market_lot', submitBtn, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const title = document.getElementById('marketItemTitle').value.trim();
    const desc = document.getElementById('marketItemDesc').value.trim();
    const price = parseStrictPositiveInt(document.getElementById('marketItemPrice').value, 1, 100000000000);
    const preset = document.getElementById('marketItemArtPreset')?.value || 'crown';
    const fileInput = document.getElementById('marketItemImageFile');
    const file = fileInput?.files?.[0];
    if (!title || !desc || price === null) return showToast('Проверьте название, описание и целую цену лота!', 'error');

    const saveListing = async (artworkUrl) => {
      const itemId = newOperationId('LOT');
      await db.ref(`bankData/marketListings/${itemId}`).set(cleanFirebaseObject({
        id: itemId, seller: u.username, title, desc, price, artwork: artworkUrl,
        createdAt: new Date(getServerTime()).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
      }));
      document.getElementById('marketItemTitle').value = '';
      document.getElementById('marketItemDesc').value = '';
      document.getElementById('marketItemPrice').value = '';
      if (fileInput) fileInput.value = '';
      showToast(`Товар «${title}» выставлен за ${formatBaity(price)}!`, 'success');
    };

    if (file) {
      if (!validateImageUploadFile(file)) return;
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function(evt) {
          const img = new Image();
          img.onload = function() {
            const canvas = document.getElementById('marketItemCanvas');
            let w = img.width, h = img.height;
            if (w > 420) { h = Math.round((h * 420) / w); w = 420; }
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.8));
          };
          img.src = evt.target.result;
        };
        reader.readAsDataURL(file);
      });
      await saveListing(dataUrl);
    } else {
      await saveListing(generateRoyalArtSvgDataUrl(preset, title));
    }
  });
}

export async function buyMarketListingItem(lotId, btnEl = null) {
  return withOperationLock(`buy_lot_${lotId}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const lot = appData.marketListings[lotId];
    if (!lot) return showToast('Лот уже куплен!', 'error');
    const buyer = findUser(state.currentUser), seller = findUser(lot.seller);
    if (!buyer || !seller || buyer.isBlocked) return;
    if (normalizeLogin(buyer.username) === normalizeLogin(seller.username)) return showToast('Это ваш собственный лот!', 'error');
    const price = Number(lot.price || 0);
    if ((buyer.balance || 0) < price) return showToast(`Нужно ${formatBaity(price)}.`, 'error');

    const ok = await askRoyalConfirm({ title: 'Покупка на Рынке', message: `Приобрести «${lot.title}» у @${seller.username} за ${formatBaity(price)}?`, okText: `Купить` });
    if (!ok) return;

    let claimedLot = null;
    const lotClaim = await runTransaction(db.ref(`bankData/marketListings/${lotId}`), cur => {
      if (!cur) return;
      claimedLot = cur;
      return null;
    });
    if (!lotClaim.committed) return showToast('Лот уже куплен!', 'error');
    const actualLot = claimedLot || lot;

    const opId = newOperationId('FAIR');
    if (!await atomicBalanceChange(buyer.username, -price, { requireFunds: true, operationId: opId })) {
      await db.ref(`bankData/marketListings/${lotId}`).set(cleanFirebaseObject(actualLot));
      return showToast('Лот уже куплен или средств недостаточно!', 'error');
    }
    await atomicBalanceChange(actualLot.seller, price, { operationId: `${opId}_SELL` });
    await recordPlayerFinancialStat(buyer.username, 'expense', 'transfersOut', price);
    await recordPlayerFinancialStat(actualLot.seller, 'income', 'transfersIn', price);

    const bKey = normalizeLogin(buyer.username);
    await runTransaction(db.ref(`bankData/users/${bKey}/inventory`), cur => {
      const inv = Array.isArray(cur) ? [...cur] : [];
      inv.unshift(cleanFirebaseObject({
        id: actualLot.id,
        instanceId: actualLot.id,
        category: 'bazaar',
        title: actualLot.title,
        desc: actualLot.desc,
        artwork: actualLot.artwork,
        boughtFrom: actualLot.seller,
        price,
        boughtAt: new Date(getServerTime()).toLocaleDateString('ru-RU')
      }));
      return cleanFirebaseObject(inv);
    });
    showToast(`«${actualLot.title}» куплен в Сокровищницу!`, 'success');
  });
}

export function removeMarketListingItem(lotId) {
  if (guardDemoReadOnly()) return;
  const lot = appData.marketListings[lotId];
  if (!lot) return;
  const isMy = state.currentUser && normalizeLogin(lot.seller) === normalizeLogin(state.currentUser);
  if (!isMy && !isCurrentUserAdmin() && !isCurrentUserSuperAdmin()) return;
  db.ref(`bankData/marketListings/${lotId}`).remove().then(() => showToast('Лот снят с Рынка.', 'info'));
}

export function setVaultCategoryFilter(filterKey) {
  state.currentVaultFilter = filterKey || 'all';
  ['all', 'art', 'garage', 'realestate', 'cosmos', 'bazaar'].forEach(k => {
    const b = document.getElementById(`vaultTabBtn-${k}`);
    if (b) {
      b.className = k === state.currentVaultFilter
        ? 'px-2.5 py-1 rounded-xl bg-bank-gold text-black text-[10px] font-royal font-bold uppercase whitespace-nowrap shadow-md'
        : 'px-2.5 py-1 rounded-xl bg-bank-darkest border border-bank-border text-emerald-300 text-[10px] font-royal font-bold uppercase whitespace-nowrap hover:bg-bank-card';
    }
  });
  if (state.currentUser) {
    const u = findUser(state.currentUser);
    if (u) renderUserInventoryVault(u);
  }
}

export function switchPublicProfileTab(tabKey) {
  state.currentPubProfileTab = tabKey || 'business';
  ['jewelry', 'art', 'stamps', 'garage', 'business', 'realestate', 'cosmos'].forEach(k => {
    const b = document.getElementById(`pubTabBtn-${k}`);
    if (b) {
      b.className = k === state.currentPubProfileTab
        ? 'px-2.5 py-1.5 rounded-xl bg-bank-gold text-black font-royal font-bold text-[10px] uppercase whitespace-nowrap shadow-md'
        : 'px-2.5 py-1.5 rounded-xl bg-bank-darkest border border-bank-border text-emerald-300 font-royal font-bold text-[10px] uppercase whitespace-nowrap hover:bg-bank-card';
    }
  });
  if (state.currentPubProfileUser) renderPublicProfileTabItems(state.currentPubProfileUser);
}

export function openPlayerPublicProfileModal(username) {
  if (typeof openProfilePage === 'function') {
    return openProfilePage(username);
  }
  const target = findUser(username);
  if (!target) return showToast('Профиль гражданина не найден!', 'error');
  state.currentPubProfileUser = target;

  const avatarBox = document.getElementById('pubProfAvatarBox');
  if (avatarBox && typeof applyCustomFrameStyleToElement === 'function') applyCustomFrameStyleToElement(avatarBox, target.avatarFrame || 'default');
  const cornerEmoji = document.getElementById('pubProfCornerEmoji');
  const frameClass = getAvatarFrameClass(target.avatarFrame);
  const emoji = getAvatarFrameCornerEmoji(target.avatarFrame);

  if (avatarBox) {
    avatarBox.className = `w-14 h-14 sm:w-20 sm:h-20 rounded-2xl ${frameClass} overflow-hidden bg-black flex items-center justify-center shadow-xl`;
    avatarBox.innerHTML = sanitizeImageUrl(target.avatar)
      ? `<img src="${escapeHtml(sanitizeImageUrl(target.avatar))}" class="w-full h-full object-cover">`
      : `<i class="fa-solid fa-user-astronaut text-xl sm:text-2xl text-bank-gold"></i>`;
  }
  if (cornerEmoji) {
    if (emoji) { cornerEmoji.innerText = emoji; cornerEmoji.classList.remove('hidden'); }
    else cornerEmoji.classList.add('hidden');
  }

  const roleText = target.isOwner ? 'Владелец Банка' : (target.isSuperAdmin ? 'Главный Администратор' : (target.isAdmin ? 'Казначей' : 'Гражданин'));
  const regText = target.registeredAt || 'Основатель';
  const now = getServerTime();
  const netWorth = calculateUserPortfolioValue(target, appData.marketAssets, appData.settings);
  const calcBiz = calculateUserPendingBusinessRevenue(target, appData.loans, appData.settings, now, state.isDemoMode);
  const reCalc = calculateUserRealEstateRent(target, appData.settings, now, calcBiz.isFrozenByDebt);
  const cosCalc = calculateUserCosmicRent(target, appData.settings, now);

  document.getElementById('pubProfRoleBadge').innerText = roleText;
  document.getElementById('pubProfUsername').innerText = `@${target.username}`;
  document.getElementById('pubProfStatusText').innerHTML = `<i class="fa-solid fa-award"></i> <span>${escapeHtml(target.customStatus || 'Полноправный гражданин')}</span>`;
  document.getElementById('pubProfBalance').innerText = formatBaity(target.balance || 0);
  document.getElementById('pubProfRegDate').innerText = regText;
  document.getElementById('pubProfNetWorth').innerText = formatBaity(netWorth);

  const vCard = document.getElementById('pubProfVisualCard');
  if (vCard) {
    Object.values(CARD_THEMES).forEach(cls => cls.split(' ').forEach(c => vCard.classList.remove(c)));
    if (target.cardBgImage) {
      const safeProfileCardBg = sanitizeImageUrl(target.cardBgImage);
      vCard.style.backgroundImage = safeProfileCardBg
        ? `linear-gradient(rgba(0,0,0,0.55), rgba(0,0,0,0.75)), url("${safeProfileCardBg.replace(/["'\\)]/g, '')}")`
        : '';
    } else {
      vCard.style.backgroundImage = '';
      const themeCls = CARD_THEMES[target.cardTheme || 'emerald'] || CARD_THEMES.emerald;
      themeCls.split(' ').forEach(c => vCard.classList.add(c));
    }
  }
  const cardHash = Math.abs(Array.from(target.username).reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)) % 9000 + 1000;
  document.getElementById('pubProfCardNumberText').innerText = `MB-${cardHash}-2026`;
  document.getElementById('pubProfCardBigBalance').innerText = formatBaity(target.balance || 0);
  document.getElementById('pubProfCardHolder').innerText = target.username.toUpperCase();
  document.getElementById('pubProfCardReg').innerText = regText;

  const countBadge = document.getElementById('pubProfAssetsCountBadge');
  if (countBadge) {
    const totalHourlyAll = calcBiz.totalHourly + reCalc.totalHourly + cosCalc.totalHourly;
    countBadge.innerText = `Доход и рента: +${formatBaity(totalHourlyAll)}/ч`;
  }

  applyPublicProfileEnhancements(target);
  switchPublicProfileTab('jewelry');

  const sendMoneyBtn = document.getElementById('pubProfSendMoneyBtn');
  const sendMailBtn = document.getElementById('pubProfSendMailBtn');
  if (sendMoneyBtn) {
    sendMoneyBtn.onclick = () => {
      closePlayerPublicProfileModal();
      document.getElementById('transferTarget').value = target.username;
      navigateRoute('/'); navigateTab('dashboard');
    };
  }
  if (sendMailBtn) {
    sendMailBtn.onclick = () => {
      closePlayerPublicProfileModal();
      openTelegraphChatWithUser(target.username);
    };
  }

  const modal = document.getElementById('playerPublicProfileModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

export function closePlayerPublicProfileModal() {
  const modal = document.getElementById('playerPublicProfileModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

export function handlePublicProfileBackdropClick(e) {
  if (e.target && e.target.id === 'playerPublicProfileModal') closePlayerPublicProfileModal();
}

export function incrementDailyQuestProgress(username, questKey) {
  if (state.isDemoMode || !username || !questKey) return;
  const uKey = normalizeLogin(username);
  const now = getServerTime();
  runTransaction(db.ref(`bankData/users/${uKey}/dailyQuests`), (raw) => {
    const q = normalizeUserDailyQuests({ dailyQuests: raw }, now);
    q.progress[questKey] = Math.min(10, Number(q.progress[questKey] || 0) + 1);
    return cleanFirebaseObject({
      dayKey: q.dayKey,
      streak: q.streak,
      lastCompletedDayKey: q.lastCompletedDayKey,
      progress: q.progress,
      claimed: q.claimed
    });
  }).catch(() => {});
}

export async function claimDailyQuestReward(questKey, btnEl = null) {
  return withOperationLock(`claim_quest_${questKey}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const cfg = DAILY_QUESTS_CATALOG.find(x => x.id === questKey);
    if (!cfg) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;

    if (isBackendApiConfigured() && !state.isDemoMode) {
      const res = await apiPostAuthenticated('/economy/imperial-quests/claim-quest', { questId: questKey });
      if (!res.ok || !res.data?.ok) {
        return showToast(res.data?.error || 'Не удалось получить награду.', 'error');
      }
      const d = res.data;
      showToast(`🏅 Поручение «${cfg.title}» выполнено! +${formatBaity(d.paidReward)} и +${d.prestige} Престижа!`, 'success');
      renderEarnAndLoansView();
      if (typeof window.renderImperialQuestsModal === 'function') window.renderImperialQuestsModal();
      return;
    }

    const uKey = normalizeLogin(u.username);
    const now = getServerTime();
    const iqCfg = appData.settings?.imperialQuests || DEFAULT_IMPERIAL_QUEST_CONFIG;
    let paidReward = 0;
    let newStreak = 0;
    let failReason = '';

    const tx = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap) return userSnap;
      const q = normalizeUserDailyQuests(userSnap, now);
      if (q.claimed[questKey]) {
        failReason = 'Награда за это поручение уже получена сегодня!';
        return;
      }
      const completedOthers = Object.entries(q.claimed).filter(([k, v]) => k !== 'imperial_dynamic' && v).length;
      const progVal = cfg.dynamic ? Math.max(Number(q.progress[questKey] || 0), completedOthers) : Number(q.progress[questKey] || 0);
      if (progVal < cfg.target) {
        failReason = 'Сначала выполните условие поручения!';
        return;
      }
      const incBreakdown = calculateUserHourlyIncomeBreakdown(userSnap, appData, now);
      const dyn = calculateRealAverageDailyIncome(userSnap, incBreakdown, iqCfg);
      paidReward = getImperialQuestRewardBaity(cfg, dyn, q.streakMultiplier);
      q.claimed[questKey] = true;
      if (q.lastCompletedDayKey !== q.dayKey) {
        q.streak = q.streak + 1;
        q.lastCompletedDayKey = q.dayKey;
      }
      newStreak = q.streak;
      userSnap.balance = Math.round(Number(userSnap.balance || 0)) + paidReward;
      userSnap.prestige = Math.round(Number(userSnap.prestige || 0)) + cfg.rewardPrestige;
      userSnap.dailyQuests = {
        ...(userSnap.dailyQuests || {}),
        dayKey: q.dayKey, streak: q.streak, lastCompletedDayKey: q.lastCompletedDayKey,
        progress: q.progress, claimed: q.claimed
      };
      return cleanFirebaseObject(userSnap);
    });

    if (!tx.committed || paidReward <= 0) {
      return showToast(failReason || 'Не удалось получить награду.', 'error');
    }
    const opId = newOperationId('QUEST');
    await recordPlayerFinancialStat(u.username, 'income', 'crafts', paidReward);
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: 'ИМПЕРАТОРСКИЕ ПОРУЧЕНИЯ', to: u.username, amount: paidReward,
      comment: `Поручение дня «${cfg.title}» (+${cfg.rewardPrestige} Престижа, серия ${newStreak} дн.)`,
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    if (tx.snapshot && typeof tx.snapshot.val === 'function' && tx.snapshot.val()) {
      appData.users[uKey] = tx.snapshot.val();
    }
    showToast(`🏅 Поручение «${cfg.title}» выполнено! +${formatBaity(paidReward)} и +${cfg.rewardPrestige} Престижа!`, 'success');
    renderEarnAndLoansView();
    if (typeof window.renderImperialQuestsModal === 'function') window.renderImperialQuestsModal();
  });
}

export async function claimImperialTrackDay(dayNum, btnEl = null) {
  return withOperationLock(`claim_imp_track_${dayNum}`, btnEl, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const safeDay = Math.max(1, Math.floor(Number(dayNum || 1)));
    const node = getImperialTrackNodeForDay(safeDay);
    if (!node) return;
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;

    if (isBackendApiConfigured() && !state.isDemoMode) {
      const res = await apiPostAuthenticated('/economy/imperial-quests/claim-track', { day: Number(dayNum) });
      if (!res.ok || !res.data?.ok) return showToast(res.data?.error || 'Этап недоступен.', 'error');
      showToast(`👑 День ${dayNum}: получено «${res.data.label}»!`, 'success');
      renderEarnAndLoansView();
      if (typeof window.renderImperialQuestsModal === 'function') window.renderImperialQuestsModal();
      return;
    }

    const uKey = normalizeLogin(u.username);
    const now = getServerTime();
    const todayKey = getServerDayKey(now);
    const iqCfg = appData.settings?.imperialQuests || DEFAULT_IMPERIAL_QUEST_CONFIG;
    let failReason = '';
    const tx = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap) return userSnap;
      const q = normalizeUserDailyQuests(userSnap, now);
      if (q.trackClaimed[`d${safeDay}`] || q.trackClaimedDays[String(safeDay)]) {
        failReason = 'Эта награда уже получена.';
        return;
      }
      if (safeDay > q.nextTrackDay) {
        failReason = `Доступно на ${safeDay}-й день серии (сейчас день ${q.nextTrackDay}).`;
        return;
      }

      let addBaity = Number(node.amount || 0);
      if (node.dynamicBonus) {
        const incBreakdown = calculateUserHourlyIncomeBreakdown(userSnap, appData, now);
        addBaity += calculateRealAverageDailyIncome(userSnap, incBreakdown, iqCfg).dynamicReward;
      }
      if (addBaity > 0) userSnap.balance = Math.round(Number(userSnap.balance || 0)) + addBaity;
      if (node.prestige) userSnap.prestige = Math.round(Number(userSnap.prestige || 0)) + Number(node.prestige);
      if (node.type === 'booster' && node.booster) {
        if (!userSnap.polygonBoosters) userSnap.polygonBoosters = {};
        userSnap.polygonBoosters[node.booster] = Math.round(Number(userSnap.polygonBoosters[node.booster] || 0)) + Number(node.qty || 1);
      }
      const nextClaimed = { ...q.trackClaimed, [`d${safeDay}`]: true };
      const nextStreak = Math.max(safeDay, q.lastTrackDayKey === todayKey ? q.loginStreak : (q.loginStreak + 1));
      userSnap.dailyQuests = {
        ...(userSnap.dailyQuests || {}),
        loginStreak: nextStreak,
        lastTrackDayKey: todayKey,
        trackClaimed: nextClaimed
      };
      return cleanFirebaseObject(userSnap);
    });
    if (!tx.committed) return showToast(failReason || 'Не удалось получить награду.', 'error');
    if (node.type === 'pack' && node.packId) {
      await runTransaction(db.ref(`petsData/${uKey}/freePacks/${node.packId}`), v => Math.max(0, Number(v || 0)) + Number(node.qty || 1));
    }
    if (tx.snapshot && typeof tx.snapshot.val === 'function' && tx.snapshot.val()) {
      appData.users[uKey] = tx.snapshot.val();
    }
    showToast(`👑 День ${safeDay}: получено «${node.label}»!`, 'success');
    renderEarnAndLoansView();
    if (typeof window.renderImperialQuestsModal === 'function') window.renderImperialQuestsModal();
  });
}

export async function saveAdminEconomyConfigV85(btnEl = null) {
  return withOperationLock('save_admin_eco_v85', btnEl, async () => {
    if (!guardAdminAction(false)) return;
    const gNum = (id, fb) => { const v = Number(document.getElementById(id)?.value); return Number.isFinite(v) ? v : fb; };
    const payload = {
      exchange: {
        feeRate: gNum('admExFeePct', 1.5) / 100,
        profitTaxRate: gNum('admExProfitTaxPct', 10) / 100,
        meanReversionRate: gNum('admExReversionPct', 3.5) / 100,
        maxTickMovePct: gNum('admExMaxTickPct', 5.5) / 100,
        slippageSpreadFactor: gNum('admExSpreadPct', 0.8) / 100
      },
      imperialQuests: {
        dailyPoolPct: Math.max(10, Math.min(15, gNum('admIqPct', 12.0))),
        dynamicRewardPct: Math.max(10, Math.min(15, gNum('admIqPct', 12.0))),
        dynamicMinReward: Math.max(500, gNum('admIqMin', 1500)),
        dynamicMaxReward: 0
      }
    };
    if (isBackendApiConfigured() && !state.isDemoMode) {
      const res = await apiPostAuthenticated('/admin/economy-config', payload);
      if (!res.ok || !res.data?.ok) return showToast(res.data?.error || 'Ошибка сохранения настроек.', 'error');
      showToast('⚙️ Параметры экономики v9.1.2 сохранены на сервере!', 'success');
      return;
    }
    await db.ref('bankData/settings').update(payload);
    showToast('⚙️ Параметры экономики v9.1.2 сохранены в Firebase!', 'success');
  });
}

export async function openTreasuryDeposit(e) {
  e.preventDefault();
  const btn = document.getElementById('openDepositSubmitBtn');
  return withOperationLock('open_treasury_deposit', btn, async () => {
    if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
    const u = findUser(state.currentUser);
    if (!u || u.isBlocked) return;
    const planId = document.getElementById('treasuryDepositPlan')?.value || '1h';
    const plan = TREASURY_DEPOSIT_PLANS.find(p => p.id === planId) || TREASURY_DEPOSIT_PLANS[0];
    const principal = parseStrictPositiveInt(document.getElementById('treasuryDepositAmount')?.value, 100, MAX_TREASURY_DEPOSIT_PRINCIPAL);
    if (!principal) return showToast(`Сумма одного вклада должна быть от 100 ฿ до ${formatBaity(MAX_TREASURY_DEPOSIT_PRINCIPAL)}!`, 'error');

    const uKey = normalizeLogin(u.username);
    const now = getServerTime();
    const depId = newOperationId('DEP');
    let failReason = '';

    const tx = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap) return userSnap;
      const existingDeps = Object.values(userSnap.treasuryDeposits || {});
      const activeCount = existingDeps.length;
      if (activeCount >= MAX_USER_TREASURY_DEPOSITS) {
        failReason = `Максимум ${MAX_USER_TREASURY_DEPOSITS} активных вклада одновременно!`;
        return;
      }
      if (principal > MAX_TREASURY_DEPOSIT_PRINCIPAL) {
        failReason = `Максимальная сумма одного вклада — ${formatBaity(MAX_TREASURY_DEPOSIT_PRINCIPAL)}!`;
        return;
      }
      const existingTotalPrincipal = existingDeps.reduce((acc, d) => acc + Math.max(0, Math.round(Number(d?.principal || 0))), 0);
      if (existingTotalPrincipal + principal > MAX_TOTAL_TREASURY_DEPOSITS_PRINCIPAL) {
        const leftAllowance = Math.max(0, MAX_TOTAL_TREASURY_DEPOSITS_PRINCIPAL - existingTotalPrincipal);
        failReason = `Превышен суммарный лимит активных вкладов (${formatBaity(MAX_TOTAL_TREASURY_DEPOSITS_PRINCIPAL)}). Доступно: ${formatBaity(leftAllowance)}.`;
        return;
      }
      const bal = Math.round(Number(userSnap.balance || 0));
      if (bal < principal) {
        failReason = `Недостаточно Байти для вклада (${formatBaity(principal)})!`;
        return;
      }
      userSnap.balance = bal - principal;
      if (!userSnap.treasuryDeposits) userSnap.treasuryDeposits = {};
      userSnap.treasuryDeposits[depId] = {
        id: depId, principal, termHours: plan.hours, ratePct: plan.ratePct,
        createdAtMs: now, maturesAtMs: now + plan.hours * 3600000
      };
      return cleanFirebaseObject(userSnap);
    });

    if (!tx.committed) return showToast(failReason || 'Не удалось открыть вклад.', 'error');
    await db.ref(`bankData/transactions/${depId}`).set({
      id: depId, from: u.username, to: 'КАЗНАЧЕЙСКИЙ ВКЛАД', amount: principal,
      comment: `Открытие вклада на ${plan.hours} ч. под +${plan.ratePct}%`,
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    const amtInp = document.getElementById('treasuryDepositAmount');
    if (amtInp) amtInp.value = '';
    showToast(`🏦 Вклад ${formatBaity(principal)} открыт (${plan.label})!`, 'success');
    renderEarnAndLoansView();
  });
}

export async function withdrawTreasuryDeposit(depId, btnEl = null) {
  if (!state.currentUser || !depId) return;
  const u = findUser(state.currentUser);
  const dep = u?.treasuryDeposits?.[depId];
  if (!u || !dep) return;
  const nowCheck = getServerTime();
  const st = calculateTreasuryDepositStatus(dep, nowCheck);
  if (!st.isMatured) {
    const ok = await askRoyalConfirm(
      'Досрочное снятие вклада',
      `Срок вклада ещё не истёк (осталось ${formatCountdownHMS(st.remainingMs)}). При досрочном снятии вернётся только тело вклада (${formatBaity(st.principal)}) без процентов. Продолжить?`
    );
    if (!ok) return;
  }

  return withOperationLock(`withdraw_dep_${depId}`, btnEl, async () => {
    const uKey = normalizeLogin(u.username);
    const now = getServerTime();
    let payout = 0;
    let earnedInterest = 0;

    const tx = await runTransaction(db.ref(`bankData/users/${uKey}`), (userSnap) => {
      if (!userSnap || !userSnap.treasuryDeposits || !userSnap.treasuryDeposits[depId]) return;
      const curDep = userSnap.treasuryDeposits[depId];
      const curSt = calculateTreasuryDepositStatus(curDep, now);
      payout = curSt.isMatured ? curSt.totalReturn : curSt.principal;
      earnedInterest = curSt.isMatured ? curSt.interestAmt : 0;
      userSnap.balance = Math.round(Number(userSnap.balance || 0)) + payout;
      delete userSnap.treasuryDeposits[depId];
      return cleanFirebaseObject(userSnap);
    });

    if (!tx.committed || payout <= 0) return showToast('Вклад уже закрыт или не найден.', 'error');
    const opId = newOperationId('DEPW');
    if (earnedInterest > 0) await recordPlayerFinancialStat(u.username, 'income', 'crafts', earnedInterest);
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: 'КАЗНАЧЕЙСКИЙ ВКЛАД', to: u.username, amount: payout,
      comment: earnedInterest > 0 ? `Закрытие вклада с процентами (+${formatBaity(earnedInterest)})` : 'Досрочный возврат тела вклада (0%)',
      timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(earnedInterest > 0 ? `🏦 Вклад закрыт! Получено ${formatBaity(payout)} (+${formatBaity(earnedInterest)} %)!` : `Вклад возвращён досрочно: ${formatBaity(payout)}.`, earnedInterest > 0 ? 'success' : 'info');
    renderEarnAndLoansView();
  });
}

// -------------------------------------------------------------------------
// 10. ТЕЛЕГРАФ, ЛОКАЛЬНЫЙ СТАРОРУССКИЙ СЛОГ, ПЕРЕВОДЫ, АВТОРИЗАЦИЯ И НАСТРОЙКИ
// -------------------------------------------------------------------------
export function performLazyTelegraphCleanup() {
  if (state.isDemoMode || !appData.mailBox || typeof appData.mailBox !== 'object') return;
  const now = getServerTime();
  const updates = {};
  let removedCount = 0;

  Object.entries(appData.mailBox).forEach(([key, msg]) => {
    if (!msg) return;
    const msgTime = Number(msg.timestampMs || msg.createdAtMs || 0);
    if (msgTime > 0 && (now - msgTime) > TELEGRAPH_TTL_MS) {
      updates[`bankData/mailBox/${key}`] = null;
      delete appData.mailBox[key];
      removedCount++;
    }
  });

  if (removedCount > 0) {
    db.ref().update(updates).catch(() => {});
  }
}

export function markTelegraphMessagesAsRead(messagesList = []) {
  if (!state.currentUser || !Array.isArray(messagesList) || messagesList.length === 0) return;
  const uLow = state.currentUser.toLowerCase();
  const updates = {};
  let changed = 0;

  messagesList.forEach(m => {
    if (!m || !m._dbKey) return;
    if (m.to && String(m.to).toLowerCase() === uLow && !m.read && !m.deletedByRecipient) {
      m.read = true;
      if (appData.mailBox && appData.mailBox[m._dbKey]) {
        appData.mailBox[m._dbKey].read = true;
      }
      updates[`bankData/mailBox/${m._dbKey}/read`] = true;
      changed++;
    }
  });

  if (changed > 0) {
    if (!state.isDemoMode) {
      db.ref().update(updates).catch(() => {});
    }
    renderMobileFloatingDock();
    renderMobileDrawerContent();
  }
}

export function applyOldRusNeuralTransform(style = 'boyar') {
  const textarea = document.getElementById('mailText');
  if (!textarea) return;
  const recipient = (document.getElementById('mailRecipient')?.value || 'Боярин').trim();
  const raw = textarea.value.trim();
  textarea.value = transformToModernOldRussian(raw, recipient, style);
  calculateMailCost();
  showToast('Депеша украшена в старорусском стиле!', 'success');
}

// -------------------------------------------------------------------------
// 11. QR-ПЛАТЕЖИ, АВТОРИЗАЦИЯ, ПЕРЕВОДЫ, ТЕЛЕГРАФ И АДМИНКА
// -------------------------------------------------------------------------
let qrVideoStream = null;
let qrScanRafId = null;
let lastScannedQrData = null;

export function buildQrPaymentPayload(username, amount, comment) {
  const baseUrl = window.location.origin + window.location.pathname;
  const params = new URLSearchParams();
  params.set('payTo', username);
  if (amount && Number(amount) > 0) params.set('amount', String(amount));
  if (comment && comment.trim()) params.set('comment', comment.trim());
  return `${baseUrl}?${params.toString()}`;
}

export function parseQrPayloadString(rawText) {
  const raw = String(rawText || '').trim();
  if (!raw) return null;
  try {
    if (raw.startsWith('http') || raw.includes('?payTo=')) {
      const url = new URL(raw, window.location.origin);
      const to = url.searchParams.get('payTo');
      if (to) return { to: to.trim(), amount: parseInt(url.searchParams.get('amount') || '0', 10) || null, comment: (url.searchParams.get('comment') || '').trim() };
    }
  } catch (e) {}
  const cleanedLogin = raw.replace(/^@/, '').trim();
  const matchedUser = findUser(cleanedLogin);
  if (matchedUser) return { to: matchedUser.username, amount: null, comment: '' };
  return null;
}

export function openQrModal(mode = 'myqr', prefill = false) {
  if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
  if (prefill) {
    document.getElementById('qrReqAmount').value = document.getElementById('transferAmount')?.value || '';
    document.getElementById('qrReqComment').value = document.getElementById('transferComment')?.value || '';
  }
  const modal = document.getElementById('qrModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
  switchQrTab(mode);
}

export function closeQrModal() {
  stopQrCameraScanner();
  const modal = document.getElementById('qrModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

export function switchQrTab(mode) {
  const myView = document.getElementById('qrViewMy'), scanView = document.getElementById('qrViewScan');
  const btnMy = document.getElementById('qrTabBtnMy'), btnScan = document.getElementById('qrTabBtnScan');
  if (mode === 'myqr') {
    stopQrCameraScanner();
    myView.classList.remove('hidden'); scanView.classList.add('hidden');
    btnMy.className = 'tap-btn py-1.5 rounded-xl text-xs font-royal font-bold uppercase transition-all bg-bank-gold text-black shadow-md';
    btnScan.className = 'tap-btn py-1.5 rounded-xl text-xs font-royal font-bold uppercase transition-all text-emerald-300 hover:text-white';
    generateMyQrCode();
  } else {
    myView.classList.add('hidden'); scanView.classList.remove('hidden');
    btnScan.className = 'tap-btn py-1.5 rounded-xl text-xs font-royal font-bold uppercase transition-all bg-emerald-600 text-emerald-950 shadow-md';
    btnMy.className = 'tap-btn py-1.5 rounded-xl text-xs font-royal font-bold uppercase transition-all text-emerald-300 hover:text-white';
  }
}

export function resetMyQrFields() {
  document.getElementById('qrReqAmount').value = '';
  document.getElementById('qrReqComment').value = '';
  generateMyQrCode();
}

export function generateMyQrCode() {
  if (!state.currentUser) return;
  const amt = parseInt(document.getElementById('qrReqAmount')?.value || '0', 10);
  const comment = (document.getElementById('qrReqComment')?.value || '').trim();
  const box = document.getElementById('qrCodeRenderBox');
  const nameLbl = document.getElementById('qrMyUsernameLabel');
  const summaryBadge = document.getElementById('qrInvoiceSummaryBadge');
  if (nameLbl) nameLbl.innerText = `@${state.currentUser.toUpperCase()}`;
  if (summaryBadge) {
    summaryBadge.innerText = amt > 0 ? `Сумма: ${formatBaity(amt)}${comment ? ' • ' + comment : ''}` : 'Свободная сумма перевода';
  }
  if (!box) return;
  box.innerHTML = '';
  const payload = buildQrPaymentPayload(state.currentUser, amt > 0 ? amt : null, comment);
  if (typeof QRCode !== 'undefined') new QRCode(box, { text: payload, width: 176, height: 176, colorDark: '#04120c', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.H });
}

export function copyMyQrPaymentLink() {
  if (!state.currentUser) return;
  const amt = parseInt(document.getElementById('qrReqAmount')?.value || '0', 10);
  const comment = (document.getElementById('qrReqComment')?.value || '').trim();
  const link = buildQrPaymentPayload(state.currentUser, amt > 0 ? amt : null, comment);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link).then(() => showToast('QR-ссылка скопирована!', 'success'));
  }
}

export function downloadMyQrCard() {
  if (!state.currentUser) return;
  const qrBox = document.getElementById('qrCodeRenderBox');
  const qrCanvasOrImg = qrBox.querySelector('canvas') || qrBox.querySelector('img');
  if (!qrCanvasOrImg) return showToast('Сначала сгенерируйте QR!', 'error');
  const amt = parseInt(document.getElementById('qrReqAmount')?.value || '0', 10);
  const canvas = document.getElementById('qrExportCanvas');
  canvas.width = 600; canvas.height = 780;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#04120c'; ctx.fillRect(0, 0, 600, 780);
  ctx.strokeStyle = '#e6c875'; ctx.lineWidth = 4; ctx.strokeRect(20, 20, 560, 740);
  ctx.fillStyle = '#e6c875'; ctx.font = '900 28px Cinzel, serif'; ctx.textAlign = 'center';
  ctx.fillText('BANK OF MIROBYTE', 300, 85);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(130, 150, 340, 340);
  ctx.drawImage(qrCanvasOrImg, 150, 170, 300, 300);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 26px Cinzel, serif';
  ctx.fillText(`@${state.currentUser.toUpperCase()}`, 300, 545);
  if (amt > 0) { ctx.fillStyle = '#ffd700'; ctx.fillText(`СУММА: ${formatBaity(amt)}`, 300, 595); }
  const link = document.createElement('a');
  link.download = `Mirobyte_QR_${state.currentUser}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function startQrCameraScanner() {
  const video = document.getElementById('qrVideoPreview'), overlay = document.getElementById('qrScannerOverlay'), placeholder = document.getElementById('qrCameraPlaceholder'), stopBtn = document.getElementById('btnStopQrCam');
  stopQrCameraScanner();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return showToast('Камера недоступна.', 'error');
  try {
    qrVideoStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
    video.srcObject = qrVideoStream;
    await video.play();
    video.classList.remove('hidden'); overlay.classList.remove('hidden'); placeholder.classList.add('hidden'); stopBtn.classList.remove('hidden');
    const scanCanvas = document.getElementById('qrScanCanvas'), scanCtx = scanCanvas.getContext('2d', { willReadFrequently: true });
    const tick = () => {
      if (!qrVideoStream) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        scanCanvas.width = video.videoWidth; scanCanvas.height = video.videoHeight;
        scanCtx.drawImage(video, 0, 0, scanCanvas.width, scanCanvas.height);
        const imageData = scanCtx.getImageData(0, 0, scanCanvas.width, scanCanvas.height);
        if (typeof jsQR !== 'undefined') {
          const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' });
          if (code && code.data) {
            const parsed = parseQrPayloadString(code.data);
            if (parsed) { stopQrCameraScanner(); presentScannedQrResult(parsed); return; }
          }
        }
      }
      qrScanRafId = requestAnimationFrame(tick);
    };
    qrScanRafId = requestAnimationFrame(tick);
  } catch (err) { showToast('Не удалось включить камеру.', 'error'); }
}

export function stopQrCameraScanner() {
  if (qrScanRafId) { cancelAnimationFrame(qrScanRafId); qrScanRafId = null; }
  if (qrVideoStream) { qrVideoStream.getTracks().forEach(t => t.stop()); qrVideoStream = null; }
  document.getElementById('qrVideoPreview')?.classList.add('hidden');
  document.getElementById('qrScannerOverlay')?.classList.add('hidden');
  document.getElementById('qrCameraPlaceholder')?.classList.remove('hidden');
  document.getElementById('btnStopQrCam')?.classList.add('hidden');
}

export function handleQrImageUpload(e) {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(evt) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.getElementById('qrScanCanvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
      canvas.width = img.width; canvas.height = img.height; ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = typeof jsQR !== 'undefined' ? jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' }) : null;
      if (!code || !code.data) return showToast('QR-код не найден!', 'error');
      const parsed = parseQrPayloadString(code.data);
      if (!parsed) return showToast('Неверный формат QR!', 'error');
      stopQrCameraScanner(); presentScannedQrResult(parsed);
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

export function presentScannedQrResult(parsed) {
  const targetUser = findUser(parsed.to);
  if (!targetUser) return showToast(`Гражданин @${parsed.to} не найден!`, 'error');
  lastScannedQrData = { to: targetUser.username, amount: parsed.amount || '', comment: parsed.comment || '' };
  document.getElementById('qrScanTargetName').innerText = `@${targetUser.username}`;
  document.getElementById('qrScanTargetStatus').innerText = targetUser.customStatus || 'Гражданин';
  document.getElementById('qrScanTargetAvatar').innerHTML = sanitizeImageUrl(targetUser.avatar) ? `<img src="${escapeHtml(sanitizeImageUrl(targetUser.avatar))}" class="w-full h-full object-cover">` : `<i class="fa-solid fa-user text-bank-gold"></i>`;
  document.getElementById('qrScanPayAmount').value = parsed.amount || '';
  document.getElementById('qrScanPayComment').value = parsed.comment || 'Оплата по QR-коду';
  document.getElementById('qrScannedResultBox').classList.remove('hidden');
  showToast(`QR @${targetUser.username} считан!`, 'success');
}

export function applyQrToTransferForm() {
  if (!lastScannedQrData) return;
  document.getElementById('transferTarget').value = lastScannedQrData.to;
  document.getElementById('transferAmount').value = document.getElementById('qrScanPayAmount').value || '';
  document.getElementById('transferComment').value = document.getElementById('qrScanPayComment').value || 'Оплата по QR-коду';
  closeQrModal(); navigateRoute('/'); navigateTab('dashboard');
}

export async function executeInstantQrPayment(btnEl = null) {
  return withOperationLock('instant_qr_pay', btnEl, async () => {
    if (!lastScannedQrData || !state.currentUser) return;
    const to = lastScannedQrData.to;
    const amt = parseStrictPositiveInt(document.getElementById('qrScanPayAmount').value);
    const comment = (document.getElementById('qrScanPayComment').value || 'Оплата по QR-коду').trim().slice(0, MAX_COMMENT_LENGTH);
    if (!validPositiveAmount(amt)) return showToast('Укажите сумму!', 'error');
    const sender = findUser(state.currentUser), recipient = findUser(to);
    if (!sender || !recipient || sender.isBlocked || recipient.isBlocked) return;
    if (normalizeLogin(sender.username) === normalizeLogin(recipient.username)) return showToast('Нельзя оплатить свой QR!', 'error');

    const opId = newOperationId('QR');
    if (!await atomicBalanceChange(sender.username, -amt, { requireFunds: true, operationId: `${opId}_DEBIT` })) return showToast('Недостаточно Байти!', 'error');
    await atomicBalanceChange(recipient.username, amt, { operationId: `${opId}_CREDIT` });
    await recordPlayerFinancialStat(sender.username, 'expense', 'transfersOut', amt);
    await recordPlayerFinancialStat(recipient.username, 'income', 'transfersIn', amt);

    saveRecentRecipient(recipient.username);
    await db.ref(`bankData/transactions/${opId}`).set({
      id: opId, from: sender.username, to: recipient.username, amount: amt,
      comment: `📱 [QR-Оплата]: ${comment}`, timestamp: new Date(getServerTime()).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    addSystemMessage(recipient.username, 'Поступление по QR', `Вам поступила QR-оплата +${formatBaity(amt)} от @${sender.username}.`);
    closeQrModal();
    showToast(`QR оплачен: ${formatBaity(amt)} → @${recipient.username}!`, 'success');
  });
}

export function checkUrlPaymentParams() {
  try {
    const url = new URL(window.location.href);
    const payTo = url.searchParams.get('payTo');
    if (!payTo) return;
    const amount = parseInt(url.searchParams.get('amount') || '0', 10) || null;
    const comment = (url.searchParams.get('comment') || '').trim();
    window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
    if (state.currentUser) { openQrModal('scan'); presentScannedQrResult({ to: payTo, amount, comment }); }
  } catch (e) {}
}

export function saveRecentRecipient(targetUsername) {
  if (state.isDemoMode || !state.currentUser || !targetUsername) return;
  const cleanTarget = String(targetUsername).trim();
  if (normalizeLogin(cleanTarget) === normalizeLogin(state.currentUser)) return;
  const lsKey = `mb_recent_recipients_${normalizeLogin(state.currentUser)}`;
  try {
    let arr = JSON.parse(localStorage.getItem(lsKey) || '[]');
    if (!Array.isArray(arr)) arr = [];
    arr = arr.filter(x => normalizeLogin(x) !== normalizeLogin(cleanTarget));
    arr.unshift(cleanTarget);
    localStorage.setItem(lsKey, JSON.stringify(arr.slice(0, 15)));
  } catch (e) {}
}

export function getRecentRecipients() {
  if (!state.currentUser) return [];
  const lsKey = `mb_recent_recipients_${normalizeLogin(state.currentUser)}`;
  try {
    const arr = JSON.parse(localStorage.getItem(lsKey) || '[]');
    return Array.isArray(arr) ? arr.slice(0, 15) : [];
  } catch (e) {
    return [];
  }
}

export function handleAutocompleteFocus(e) { handleAutocompleteInput(e); }

export function handleAutocompleteInput(e) {
  const input = e.target;
  const query = input.value.trim().toLowerCase();
  const dropdown = document.getElementById(`${input.id}-dropdown`);
  if (!dropdown) return;

  const isAdmin = isCurrentUserAdmin() || isCurrentUserSuperAdmin();
  const recentLogins = getRecentRecipients();
  const recentSet = new Set(recentLogins.map(x => normalizeLogin(x)));

  let candidates = [];
  if (!query) {
    const recentUsers = recentLogins.map(l => findUser(l)).filter(u => u && (isAdmin || !u.hiddenFromAll));
    if (recentUsers.length > 0) {
      candidates = recentUsers.slice(0, 15);
    } else {
      candidates = Object.values(appData.users || {})
        .filter(u => u && (isAdmin || !u.hiddenFromAll))
        .sort((a, b) => (b.balance || 0) - (a.balance || 0))
        .slice(0, 12);
    }
  } else {
    const allVisible = Object.values(appData.users || {}).filter(u => u && (isAdmin || !u.hiddenFromAll));
    const startsWith = [];
    const contains = [];
    allVisible.forEach(u => {
      const low = u.username.toLowerCase();
      if (low.startsWith(query)) startsWith.push(u);
      else if (low.includes(query)) contains.push(u);
    });
    candidates = [...startsWith, ...contains].slice(0, 15);
  }

  if (candidates.length === 0) {
    dropdown.innerHTML = `<div class="p-2.5 text-[11px] text-emerald-500/60 text-center">Гражданин по запросу «${escapeHtml(query)}» не найден</div>`;
    dropdown.classList.remove('hidden');
    return;
  }

  const frag = document.createDocumentFragment();
  candidates.forEach(u => {
    const isRec = recentSet.has(normalizeLogin(u.username));
    const avatarMini = sanitizeImageUrl(u.avatar) ? `<img src="${escapeHtml(sanitizeImageUrl(u.avatar))}" class="w-full h-full object-cover" loading="lazy">` : `<i class="fa-solid fa-user text-[10px] text-bank-gold"></i>`;
    const row = document.createElement('div');
    row.className = 'px-3 py-2 hover:bg-bank-card/90 cursor-pointer flex items-center justify-between border-b border-bank-border/30 last:border-0 transition-colors';
    row.innerHTML = `
      <div class="flex items-center gap-2 min-w-0">
        <div class="w-6 h-6 rounded-md bg-black ring-1 ring-bank-gold/40 overflow-hidden flex items-center justify-center flex-shrink-0">${avatarMini}</div>
        <div class="truncate">
          <div class="font-royal font-bold text-xs text-white flex items-center gap-1.5">
            <span class="truncate">${escapeHtml(u.username)}</span>
            ${isRec ? '<span class="px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-500/40 text-[8px] font-mono text-emerald-300">🕒 Недавний</span>' : ''}
          </div>
          <div class="text-[10px] text-emerald-400/70 font-mono">${formatBaity(u.balance || 0)}</div>
        </div>
      </div>
      <span class="text-[10px] text-bank-gold font-semibold uppercase ml-2 flex-shrink-0">Выбрать</span>
    `;
    row.onmousedown = (ev) => {
      ev.preventDefault();
      input.value = u.username;
      dropdown.classList.add('hidden');
      if (input.id === 'mailRecipient') selectTelegraphDialogPeer(u.username);
      input.focus();
    };
    frag.appendChild(row);
  });
  dropdown.innerHTML = ''; dropdown.appendChild(frag); dropdown.classList.remove('hidden');
}

export function openTelegraphChatWithUser(peerUsername) {
  if (!peerUsername) return;
  state.activeTelegraphPeer = peerUsername;
  state.mailFilter = 'dialog';
  const recInput = document.getElementById('mailRecipient');
  if (recInput) recInput.value = peerUsername;
  navigateRoute('/');
  navigateTab('mail');
  renderMailView();
}

export function selectTelegraphDialogPeer(peerUsername) {
  const clean = String(peerUsername || '').replace(/^@/, '').trim();
  const inlineLbl = document.getElementById('mailTargetLabelInline');
  if (inlineLbl) inlineLbl.innerText = clean ? `@${clean}` : '@...';
  const found = findUser(clean);
  if (found) {
    state.activeTelegraphPeer = found.username;
    state.mailFilter = 'dialog';
    renderMailView();
  }
}

export async function promptDeleteMail(mailKey, isMine) {
  if (guardDemoReadOnly() || !mailKey) return;
  if (isMine || isCurrentUserAdmin() || isCurrentUserSuperAdmin()) {
    const ok = await askRoyalConfirm({
      title: 'Физическое удаление сообщения из БД',
      message: 'Удалить это сообщение безвозвратно из базы данных Телеграфа?',
      okText: 'Удалить из БД',
      isDanger: true
    });
    if (ok) {
      await db.ref(`bankData/mailBox/${mailKey}`).remove();
      showToast('Сообщение физически удалено из базы данных!', 'info');
    }
  } else {
    await db.ref(`bankData/mailBox/${mailKey}/deletedByRecipient`).set(true);
    showToast('Сообщение скрыто у вас.', 'info');
  }
}

export function setMailFilter(m) {
  state.mailFilter = m;
  renderMailView();
}

export function addAmountToTransferInput(val) {
  const inp = document.getElementById('transferAmount');
  inp.value = (parseInt(inp.value, 10) || 0) + val;
  navigateRoute('/'); navigateTab('dashboard');
  showToast(`+${val} ฿ добавлено к переводу`, 'info');
}

export function openBanknoteModal(val) {
  const note = BANKNOTES_CONFIG.find(n => n.value === val);
  if (!note) return;
  document.getElementById('modalNoteTitle').innerText = `${note.value} БАЙТИ (฿) — ${note.titleEn}`;
  document.getElementById('modalNominalValueText').innerText = `${note.value} ฿`;
  const renderBox = document.getElementById('modalBanknoteRender');
  const customImg = sanitizeImageUrl(appData.banknoteImages && appData.banknoteImages[note.value]);
  renderBox.innerHTML = customImg
    ? `<img src="${escapeHtml(customImg)}" class="w-full h-full object-cover rounded-xl">`
    : `<div class="my-auto text-center py-6"><i class="fa-solid ${sanitizeFaIcon(note.icon)} text-4xl text-bank-gold mb-2"></i><div class="font-royal font-bold text-lg text-white">${note.motif} (${note.value} ฿)</div></div>`;
  document.getElementById('modalAddToTransferBtn').onclick = () => { addAmountToTransferInput(note.value); closeBanknoteModal(); };
  document.getElementById('banknoteModal').classList.remove('hidden');
  document.getElementById('banknoteModal').classList.add('flex');
}

export function closeBanknoteModal() {
  document.getElementById('banknoteModal').classList.add('hidden');
  document.getElementById('banknoteModal').classList.remove('flex');
}

// -------------------------------------------------------------------------
// 12. ФУНКЦИИ АДМИНКИ (/admin), КАЗНЫ И САНКЦИЙ
// -------------------------------------------------------------------------
export function launchPresetBankEvent(presetKey) {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const presets = {
    art_boom: { active: true, type: 'art_boom', badge: '🎨 АУКЦИОННЫЙ БУМ', title: 'Скидка 20% на все Шедевры Живописи и Редкие Марки!', desc: 'Пополните коллекцию в разделе «Искусство»', startedAt: serverTimestamp() },
    gold_rush: { active: true, type: 'gold_rush', badge: '⛏️ ЗОЛОТАЯ ЛИХОРАДКА', title: '+50% к почасовому доходу всех предприятий «Боярские Промыслы»!', desc: 'Все корпорации приносят повышенную ренту', startedAt: serverTimestamp() },
    garage_expo: { active: true, type: 'garage_expo', badge: '🏎️ АВТОСАЛОН ИМПЕРИИ', title: 'Скидка 15% на Гиперкары, Лимузины, Джеты и Яхты!', desc: 'Распродажа в разделе «Автопарк»', startedAt: serverTimestamp() },
    financial_storm: { active: true, type: 'financial_storm', badge: '⚡ ФИНАНСОВЫЙ ШТОРМ', title: '0% налог Казны при сборе выручки Промыслов!', desc: 'Собирайте 100% прибыли без удержаний', startedAt: serverTimestamp() }
  };
  const chosen = presets[presetKey];
  if (!chosen) return;
  db.ref('bankData/settings/activeEvent').set(chosen).then(() => showToast(`Ивент «${chosen.badge}» запущен!`, 'success'));
}

export function stopGlobalActiveEvent() {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  db.ref('bankData/settings/activeEvent').set(null).then(() => showToast('Активный ивент завершён.', 'info'));
}

export function launchImperialAuctionEvent(e) {
  e.preventDefault();
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const title = (document.getElementById('auctionLotTitleInput')?.value || '').trim();
  const startBid = Math.max(100, parseInt(document.getElementById('auctionStartBidInput')?.value || '50000', 10));
  if (!title) return showToast('Введите название лота!', 'error');
  const eventObj = {
    active: true, type: 'auction', badge: '🔨 АУКЦИОН', title: `Торги за лот: «${title}»`,
    desc: 'Победитель получит артефакт в Сокровищницу', lotTitle: title, startBid, currentBid: startBid, highestBidder: null, startedAt: serverTimestamp()
  };
  db.ref('bankData/settings/activeEvent').set(eventObj).then(() => showToast(`Аукцион «${title}» открыт!`, 'success'));
}

export function openImperialAuctionModal() {
  if (!state.currentUser) return showToast('Войдите в счёт!', 'error');
  const ev = appData.settings?.activeEvent;
  if (!ev || !ev.active || ev.type !== 'auction') return showToast('Нет активного аукциона!', 'info');
  document.getElementById('auctionModalLotTitle').innerText = ev.lotTitle || ev.title;
  const curBid = Number(ev.currentBid || ev.startBid || 1000);
  document.getElementById('auctionModalCurrentBid').innerText = formatBaity(curBid);
  document.getElementById('auctionModalLeader').innerText = ev.highestBidder ? `@${ev.highestBidder}` : 'Ставок пока нет';
  document.getElementById('auctionUserBidInput').value = curBid + Math.max(100, Math.round(curBid * 0.1));
  const modal = document.getElementById('imperialAuctionModal');
  modal.classList.remove('hidden'); modal.classList.add('flex');
}

export function closeImperialAuctionModal() {
  const modal = document.getElementById('imperialAuctionModal');
  modal.classList.add('hidden'); modal.classList.remove('flex');
}

export async function submitImperialAuctionBid(e) {
  e.preventDefault();
  const btn = document.getElementById('auctionBidSubmitBtn');
  return withOperationLock('auction_bid_op', btn, async () => {
    if (!state.currentUser) return;
    const u = findUser(state.currentUser), ev = appData.settings?.activeEvent;
    if (!u || u.isBlocked || !ev || !ev.active || ev.type !== 'auction') return;
    const newBid = parseStrictPositiveInt(document.getElementById('auctionUserBidInput')?.value);
    const curBid = Number(ev.currentBid || ev.startBid || 100);
    if (newBid === null || newBid <= curBid) return showToast(`Ставка должна быть целым числом выше ${formatBaity(curBid)}!`, 'error');
    if ((u.balance || 0) < newBid) return showToast('Недостаточно Байти на балансе!', 'error');

    const prevBidder = ev.highestBidder, prevBidAmt = Number(ev.currentBid || 0);
    const opId = newOperationId('BID');
    if (!await atomicBalanceChange(u.username, -newBid, { requireFunds: true, operationId: opId })) return;

    if (prevBidder && prevBidAmt > 0) {
      await atomicBalanceChange(prevBidder, prevBidAmt, { operationId: `${opId}_REFUND` });
      addSystemMessage(prevBidder, '🔨 Ваша ставка перебита!', `Гражданин @${u.username} предложил ${formatBaity(newBid)} за лот «${ev.lotTitle}». Ваши ${formatBaity(prevBidAmt)} возвращены.`);
    }
    await db.ref('bankData/settings/activeEvent').update({ currentBid: newBid, highestBidder: u.username });
    closeImperialAuctionModal();
    showToast(`🔨 Ваша ставка ${formatBaity(newBid)} принята!`, 'success');
  });
}

export async function finalizeImperialAuctionWinner() {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const ev = appData.settings?.activeEvent;
  if (!ev || !ev.active || ev.type !== 'auction') return showToast('Нет активного аукциона!', 'error');
  if (!ev.highestBidder) { await db.ref('bankData/settings/activeEvent').set(null); return showToast('Аукцион закрыт без ставок.', 'info'); }
  const winner = findUser(ev.highestBidder), winBid = Number(ev.currentBid || 0);
  if (winner) {
    const wKey = normalizeLogin(winner.username);
    const inv = Array.isArray(winner.inventory) ? [...winner.inventory] : [];
    inv.unshift({
      id: newOperationId('AUCLOT'), instanceId: newOperationId('AUCLOT'), category: 'bazaar', title: `🏆 [Аукцион] ${ev.lotTitle}`,
      desc: `Выиграно на торгах за ${formatBaity(winBid)}`, artwork: generateRoyalArtSvgDataUrl('crown', ev.lotTitle),
      boughtFrom: 'ИМПЕРАТОРСКИЙ АУКЦИОН', price: winBid, boughtAt: new Date(getServerTime()).toLocaleDateString('ru-RU')
    });
    await db.ref(`bankData/users/${wKey}/inventory`).set(cleanFirebaseObject(inv));
    await addTreasuryTaxOrProfit(winBid);
  }
  await db.ref('bankData/settings/activeEvent').set(null);
  showToast(`🏆 Лот вручён победителю @${ev.highestBidder}!`, 'success');
}

export function getAllShopConfigurableItems() {
  const items = [];
  PRIVILEGE_FRAMES_CATALOG.forEach(f => items.push({ id: f.id, filterKey: 'frames', group: 'Рамка', name: f.name, defaultPrice: f.price }));
  PRIVILEGE_TITLES_CATALOG.forEach(t => items.push({ id: t.id, filterKey: 'frames', group: 'Титул', name: t.title, defaultPrice: t.price }));
  BUILTIN_PAID_CARDS_CATALOG.forEach(c => items.push({ id: c.id, filterKey: 'cards', group: 'Скин карты', name: c.name, defaultPrice: c.price }));
  Object.values(appData.cardDesigns || {}).forEach(d => items.push({ id: d.id, filterKey: 'cards', group: 'Кастом карта', name: d.name, defaultPrice: Number(d.price ?? 250) }));
  LUXURY_ART_CATALOG.forEach(a => items.push({ id: a.id, filterKey: 'art', group: 'Искусство', name: a.title, defaultPrice: a.price }));
  LUXURY_GARAGE_CATALOG.forEach(g => items.push({ id: g.id, filterKey: 'garage', group: 'Автопарк', name: g.title, defaultPrice: g.price }));
  REAL_ESTATE_CATALOG.forEach(r => items.push({ id: r.id, filterKey: 'realestate', group: 'Недвижимость', name: r.title, defaultPrice: r.price }));
  LUXURY_JEWELRY_CATALOG.forEach(j => items.push({ id: j.id, filterKey: 'jewelry', group: 'Драгоценности', name: j.title, defaultPrice: j.price }));
  COSMIC_EMPIRE_CATALOG.forEach(c => items.push({ id: c.id, filterKey: 'cosmos', group: 'Космос', name: c.title, defaultPrice: c.price }));
  return items;
}

export function populateAdminShopPriceEditor() {
  const sel = document.getElementById('adminShopPriceItemSelect');
  if (!sel) return;
  const filterVal = document.getElementById('adminShopCategoryFilter')?.value || 'ALL';
  const prevVal = sel.value;
  const all = getAllShopConfigurableItems().filter(x => filterVal === 'ALL' || x.filterKey === filterVal);
  sel.innerHTML = all.map(item => `<option value="${item.id}">[${escapeHtml(item.group)}] ${escapeHtml(item.name)} — ${formatBaity(getRawSavedShopPrice(item.id, item.defaultPrice))}</option>`).join('');
  if (prevVal && all.some(x => x.id === prevVal)) sel.value = prevVal;
  syncAdminSelectedShopItemPrice();
}

export function syncAdminSelectedShopItemPrice() {
  const sel = document.getElementById('adminShopPriceItemSelect');
  const inp = document.getElementById('adminShopPriceValueInput');
  if (!sel || !inp) return;
  const all = getAllShopConfigurableItems();
  const found = all.find(x => x.id === sel.value) || all[0];
  if (found) inp.value = getRawSavedShopPrice(found.id, found.defaultPrice);
}

export function handleAdminSaveShopItemPrice(e) {
  e.preventDefault();
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const itemId = document.getElementById('adminShopPriceItemSelect')?.value;
  const newPrice = parseInt(document.getElementById('adminShopPriceValueInput')?.value || '0', 10);
  if (!itemId || isNaN(newPrice) || newPrice < 0) return showToast('Введите корректную цену!', 'error');
  const updates = { [`bankData/settings/shopPrices/${itemId}`]: newPrice };
  if (appData.cardDesigns && appData.cardDesigns[itemId]) updates[`bankData/cardDesigns/${itemId}/price`] = newPrice;
  db.ref().update(updates).then(() => { populateAdminShopPriceEditor(); showToast(`Цена (${formatBaity(newPrice)}) сохранена!`, 'success'); });
}

export function resetAllShopPricesToDefault() {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  db.ref('bankData/settings/shopPrices').set(null).then(() => { populateAdminShopPriceEditor(); showToast('Все цены магазина сброшены!', 'info'); });
}

export function setAdminUserFilter(filterKey) {
  state.adminUserFilter = filterKey;
  ['all', 'magnates', 'admins', 'blocked'].forEach(k => {
    const b = document.getElementById(`admFilterBtn-${k}`);
    if (b) {
      b.className = k === filterKey
        ? 'px-2.5 py-1 rounded-xl text-[11px] font-royal font-bold bg-bank-gold text-black shadow-md'
        : 'px-2.5 py-1 rounded-xl text-[11px] font-royal font-bold bg-bank-darkest text-emerald-300 border border-bank-border hover:bg-bank-card';
    }
  });
  renderAdminUsersCompactCards();
}

export function renderAdminUsersCompactCards() {
  const grid = document.getElementById('adminUsersCardsGrid');
  const totalEl = document.getElementById('statTotalUsers');
  if (!grid) return;

  const usersList = Object.values(appData.users || {}).sort((a, b) => (b.balance || 0) - (a.balance || 0));
  if (totalEl) totalEl.innerText = String(usersList.length);

  const q = (document.getElementById('adminUserSearchInput')?.value || '').trim().toLowerCase();
  const filtered = usersList.filter(u => {
    if (state.adminUserFilter === 'magnates' && getUserBusinessSlotsEntries(u, appData.settings).length === 0) return false;
    if (state.adminUserFilter === 'admins' && !(u.isAdmin || u.isSuperAdmin || u.isOwner)) return false;
    if (state.adminUserFilter === 'blocked' && !u.isBlocked) return false;
    if (!q) return true;
    return u.username.toLowerCase().includes(q) || (u.customStatus && u.customStatus.toLowerCase().includes(q));
  });

  grid.innerHTML = filtered.map(u => {
    const isOwnerAcc = u.isOwner || normalizeLogin(u.username) === OWNER_USERNAME;
    const calc = calculateUserPendingBusinessRevenue(u, appData.loans, appData.settings, getServerTime(), state.isDemoMode);
    const slots = getUserBusinessSlotsEntries(u, appData.settings);
    const totalLevels = slots.reduce((acc, s) => acc + Number(s.data?.level || 0), 0);
    const safeKey = normalizeLogin(u.username);

    return `
      <div class="p-3 sm:p-4 rounded-2xl bg-bank-darkest/95 border ${u.isBlocked ? 'border-rose-500/70' : 'border-bank-border hover:border-bank-gold/50'} flex flex-col justify-between gap-2.5 shadow-md">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="font-royal font-bold text-xs sm:text-sm text-white flex items-center gap-1 flex-wrap">
              <span class="cursor-pointer hover:text-bank-gold" onclick="fillAdminTarget('${escapeJsAttr(u.username)}')">@${escapeHtml(u.username)}</span>
              ${isOwnerAcc ? '<span class="px-1.5 py-0.2 bg-bank-gold text-black rounded text-[8px] font-bold">OWNER</span>' : (u.isSuperAdmin ? '<span class="px-1.5 py-0.2 bg-purple-900 text-purple-200 rounded text-[8px]">SUPER</span>' : (u.isAdmin ? '<span class="px-1.5 py-0.2 bg-emerald-900 text-emerald-200 rounded text-[8px]">КАЗНАЧЕЙ</span>' : ''))}
              ${u.isBlocked ? '<span class="px-1.5 py-0.2 bg-rose-900 text-white rounded text-[8px]">БЛОК</span>' : ''}
            </div>
            <div class="text-[10px] text-emerald-400/80 truncate">${escapeHtml(u.customStatus || 'Гражданин')}</div>
            <div class="text-[9px] font-mono text-amber-300/90">🏭 ${calc.ownedCount}/10 (Ур:${totalLevels}) • +${formatBaity(calc.totalHourly)}/ч</div>
          </div>
          <div class="text-right flex-shrink-0">
            <div class="font-mono font-black text-xs sm:text-base text-bank-gold">${formatBaity(u.balance || 0)}</div>
            <button onclick="openPlayerPublicProfileModal('${escapeJsAttr(u.username)}')" class="text-[9px] text-emerald-400 underline">Профиль</button>
          </div>
        </div>
        <div class="pt-2 border-t border-bank-border/50 space-y-1.5">
          <div class="flex items-center gap-1">
            <input type="number" id="admCardAmt_${safeKey}" min="1" placeholder="Сумма ฿..." class="w-24 bg-bank-surface border border-bank-border rounded-lg px-2 py-1 text-xs font-bold text-bank-gold focus:outline-none">
            <button onclick="adminCardCustomSumAction('${escapeJsAttr(u.username)}', 'admCardAmt_${escapeJsAttr(safeKey)}', 'grant', this)" class="px-2 py-1 bg-emerald-600 text-emerald-950 font-bold rounded-lg text-[10px] uppercase">+Дать</button>
            <button onclick="adminCardCustomSumAction('${escapeJsAttr(u.username)}', 'admCardAmt_${escapeJsAttr(safeKey)}', 'deduct', this)" class="px-2 py-1 bg-rose-700 text-white font-bold rounded-lg text-[10px] uppercase">-Снять</button>
            <div class="ml-auto flex gap-1">
              <button onclick="adminQuickAction('${escapeJsAttr(u.username)}', 1000, 'grant', this)" class="px-2 py-1 bg-bank-surface border border-bank-gold/40 text-bank-gold rounded-lg text-[10px] font-bold">+1К</button>
              <button onclick="adminQuickAction('${escapeJsAttr(u.username)}', 1000000, 'grant', this)" class="px-2 py-1 bg-bank-surface border border-bank-gold/40 text-bank-gold rounded-lg text-[10px] font-bold">+1М</button>
            </div>
          </div>
          <div class="flex items-center justify-between gap-1">
            <button onclick="adminFinishUserUpgrades('${escapeJsAttr(u.username)}')" class="px-2 py-1 bg-amber-950/70 border border-amber-500/40 text-amber-300 rounded-lg text-[10px]">
              ⚡ Завершить стройки
            </button>
            ${!isOwnerAcc ? `
              <div class="flex gap-1">
                <button onclick="adminToggleBlockDirect('${escapeJsAttr(u.username)}')" class="px-2 py-1 bg-bank-surface border border-rose-500/40 text-rose-300 rounded-lg text-[10px]"><i class="fa-solid ${u.isBlocked ? 'fa-unlock' : 'fa-lock'}"></i></button>
                <button onclick="adminToggleHideDirect('${escapeJsAttr(u.username)}')" class="px-2 py-1 bg-bank-surface border border-indigo-500/40 text-indigo-300 rounded-lg text-[10px]"><i class="fa-solid fa-eye-slash"></i></button>
                <button onclick="adminZeroUserDirect('${escapeJsAttr(u.username)}')" class="px-2 py-1 bg-amber-950/60 border border-amber-500/40 text-amber-300 rounded-lg text-[10px]">0฿</button>
              </div>
            ` : '<span class="text-[9px] text-bank-gold font-mono">Неприкосновенен</span>'}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

export async function adminCardCustomSumAction(username, inputId, mode, btnEl = null) {
  if (!guardAdminAction(false)) return;
  const inp = document.getElementById(inputId);
  const val = parseInt(inp?.value || '0', 10);
  if (!validPositiveAmount(val)) return showToast('Введите сумму!', 'error');
  await adminQuickAction(username, val, mode, btnEl);
  if (inp) inp.value = '';
}

export async function adminFinishUserUpgrades(username) {
  if (!guardAdminAction(false)) return;
  const u = findUser(username);
  if (!u) return;
  const uKey = normalizeLogin(u.username), updates = {}, now = getServerTime();
  let count = 0;

  Object.entries(u.businesses || {}).forEach(([slotKey, bData]) => {
    if (bData && Number(bData.upgradeEndsAt || 0) > now) {
      updates[`bankData/users/${uKey}/businesses/${slotKey}/level`] = Math.min(MAX_BUSINESS_LEVEL, Number(bData.level || 1) + 1);
      updates[`bankData/users/${uKey}/businesses/${slotKey}/upgradeStartedAt`] = null;
      updates[`bankData/users/${uKey}/businesses/${slotKey}/upgradeEndsAt`] = null;
      count++;
    }
  });
  Object.entries(u.realEstate || {}).forEach(([reId, rData]) => {
    if (rData && Number(rData.prepEndsAt || 0) > now) {
      updates[`bankData/users/${uKey}/realEstate/${reId}/prepEndsAt`] = now - 1000;
      updates[`bankData/users/${uKey}/realEstate/${reId}/lastCollected`] = now - 1000;
      count++;
    }
  });
  if (count === 0) return showToast(`Нет активных строек у @${u.username}`, 'info');
  await db.ref().update(updates);
  showToast(`⚡ Завершено ${count} таймеров у @${u.username}!`, 'success');
}

export async function adminFinishAllUpgradesNow() {
  if (!guardAdminAction(false)) return;
  const updates = {}, now = getServerTime();
  let totalFinished = 0;
  Object.values(appData.users || {}).forEach(u => {
    if (!u) return;
    const uKey = normalizeLogin(u.username);
    Object.entries(u.businesses || {}).forEach(([slotKey, bData]) => {
      if (bData && Number(bData.upgradeEndsAt || 0) > now) {
        updates[`bankData/users/${uKey}/businesses/${slotKey}/level`] = Math.min(MAX_BUSINESS_LEVEL, Number(bData.level || 1) + 1);
        updates[`bankData/users/${uKey}/businesses/${slotKey}/upgradeStartedAt`] = null;
        updates[`bankData/users/${uKey}/businesses/${slotKey}/upgradeEndsAt`] = null;
        totalFinished++;
      }
    });
    Object.entries(u.realEstate || {}).forEach(([reId, rData]) => {
      if (rData && Number(rData.prepEndsAt || 0) > now) {
        updates[`bankData/users/${uKey}/realEstate/${reId}/prepEndsAt`] = now - 1000;
        updates[`bankData/users/${uKey}/realEstate/${reId}/lastCollected`] = now - 1000;
        totalFinished++;
      }
    });
  });
  if (totalFinished === 0) return showToast('Сейчас нет активных строек.', 'info');
  await db.ref().update(updates);
  showToast(`⚡ Завершено ${totalFinished} строек у всех игроков!`, 'success');
}

export function adminToggleBlockDirect(username) {
  if (!guardAdminAction(false)) return;
  const u = findUser(username);
  if (!u || normalizeLogin(u.username) === OWNER_USERNAME) return showToast('Аккаунт Владельца защищён!', 'error');
  const next = !u.isBlocked;
  if (isBackendApiConfigured()) {
    apiPostAuthenticated('/admin/sanction', { targetUsername: u.username, action: 'toggleBlock' })
      .then((res) => { const blk = res?.data?.isBlocked ?? res?.isBlocked; showToast(blk ? `@${u.username} заблокирован!` : `@${u.username} разблокирован!`, blk ? 'error' : 'success'); })
      .catch((err) => showToast(err.message || 'Ошибка блокировки на сервере.', 'error'));
    return;
  }
  db.ref(`bankData/users/${normalizeLogin(u.username)}/isBlocked`).set(next).then(() => showToast(next ? `@${u.username} заблокирован!` : `@${u.username} разблокирован!`, next ? 'error' : 'success'));
}

export function adminToggleHideDirect(username) {
  if (!guardAdminAction(false)) return;
  const u = findUser(username);
  if (!u || normalizeLogin(u.username) === OWNER_USERNAME) return;
  const next = !u.hiddenFromAll;
  if (isBackendApiConfigured()) {
    apiPostAuthenticated('/admin/sanction', { targetUsername: u.username, action: 'toggleHide' })
      .then((res) => { const hid = res?.data?.hiddenFromAll ?? res?.hiddenFromAll; showToast(hid ? `@${u.username} скрыт` : `@${u.username} виден всем`, 'info'); })
      .catch((err) => showToast(err.message || 'Ошибка скрытия на сервере.', 'error'));
    return;
  }
  db.ref(`bankData/users/${normalizeLogin(u.username)}/hiddenFromAll`).set(next).then(() => showToast(next ? `@${u.username} скрыт` : `@${u.username} виден всем`, 'info'));
}

export async function adminZeroUserDirect(username) {
  if (!guardAdminAction(false)) return;
  const u = findUser(username);
  if (!u || normalizeLogin(u.username) === OWNER_USERNAME) return;
  const bal = Number(u.balance || 0);
  if (bal <= 0) return showToast('Баланс уже 0 ฿', 'info');
  const ok = await askRoyalConfirm({ title: 'Обнуление баланса', message: `Списать все ${formatBaity(bal)} со счёта @${u.username} в Казну?`, okText: 'Обнулить', isDanger: true });
  if (!ok) return;
  if (isBackendApiConfigured()) {
    try {
      await apiPostAuthenticated('/admin/adjust-balance', { targetUsername: u.username, mode: 'zero' });
      showToast(`Баланс @${u.username} обнулён!`, 'info');
    } catch (err) {
      showToast(err.message || 'Ошибка обнуления баланса на сервере.', 'error');
    }
    return;
  }
  await atomicBalanceChange(u.username, -bal, { requireFunds: true, operationId: newOperationId('ZERO') });
  await addTreasuryTaxOrProfit(bal);
  showToast(`Баланс @${u.username} обнулён!`, 'info');
}

export function saveEconomySettingsForm(e) {
  e.preventDefault();
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const startBalance = Math.max(0, parseInt(document.getElementById('econStartBalanceInput').value || '50', 10));
  const taxPercent = Math.min(50, Math.max(0, parseInt(document.getElementById('econTaxPercentInput').value || '5', 10)));
  db.ref('bankData/settings/economy').update({ startBalance, taxPercent }).then(() => showToast(`Сохранено: старт ${startBalance} ฿, налог ${taxPercent}%!`, 'success'));
}

export async function executeImperialGlobalGrant(btnEl = null) {
  return withOperationLock('admin_global_grant', btnEl, async () => {
    if (!guardAdminAction(false)) return;
    const amt = parseStrictPositiveInt(document.getElementById('globalGrantAmountInput')?.value, 1, 100000000000);
    if (amt === null) return showToast('Укажите целую корректную сумму раздачи!', 'error');
    const ok = await askRoyalConfirm({ title: 'Императорская Раздача', message: `Начислить по +${formatBaity(amt)} каждому активному гражданину?`, okText: `Раздать по ${formatBaity(amt)}` });
    if (!ok) return;

    for (const u of Object.values(appData.users || {})) {
      if (!u || u.isBlocked) continue;
      await atomicBalanceChange(u.username, amt, { operationId: newOperationId('GGRANT') });
      await recordPlayerFinancialStat(u.username, 'income', 'transfersIn', amt);
      addSystemMessage(u.username, 'Императорский Грант', `Вам начислено +${formatBaity(amt)}!`);
    }
    const txId = newOperationId('GRANT');
    await db.ref(`bankData/transactions/${txId}`).set({
      id: txId, from: 'ИМПЕРАТОРСКАЯ КАЗНА', to: 'ВСЕМ ГРАЖДАНАМ', amount: amt,
      comment: 'Глобальная раздача грантов', timestamp: new Date(getServerTime()).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(`Всем начислено по +${formatBaity(amt)}!`, 'success');
  });
}

export function setGlobalBusinessMultiplier(mult) {
  if (!guardAdminAction(false)) return;
  db.ref('bankData/settings/business/globalMultiplier').set(mult).then(() => showToast(mult > 1 ? `🔥 Включён x${mult} Доход Промыслов!` : 'Стандартный доход (x1).', 'success'));
}

export function renderAdminBusinessConfigInputs() {
  const box = document.getElementById('adminBusinessConfigList');
  if (!box) return;
  const cat = getBusinessCatalog();
  const mult = Number(appData.settings?.business?.globalMultiplier || 1);

  const b1 = document.getElementById('bizMultBtn1'), b2 = document.getElementById('bizMultBtn2'), b3 = document.getElementById('bizMultBtn3');
  if (b1) b1.className = mult === 1 ? 'tap-btn px-3 py-1.5 rounded-xl font-royal font-bold text-xs uppercase bg-emerald-600 text-emerald-950' : 'tap-btn px-3 py-1.5 rounded-xl font-royal font-bold text-xs uppercase bg-bank-darkest border border-bank-border text-emerald-300';
  if (b2) b2.className = mult === 2 ? 'tap-btn px-3 py-1.5 rounded-xl font-royal font-bold text-xs uppercase bg-bank-gold text-black' : 'tap-btn px-3 py-1.5 rounded-xl font-royal font-bold text-xs uppercase bg-bank-darkest border border-bank-gold text-bank-gold';
  if (b3) b3.className = mult === 3 ? 'tap-btn px-3 py-1.5 rounded-xl font-royal font-bold text-xs uppercase bg-purple-600 text-white' : 'tap-btn px-3 py-1.5 rounded-xl font-royal font-bold text-xs uppercase bg-bank-darkest border border-purple-400 text-purple-300';

  const secCat = getDecodedSecretBusinesses(appData.settings);
  const baseHtml = cat.map((item, idx) => {
    const lvl20 = getBusinessHourlyIncome(item, MAX_BUSINESS_LEVEL, 100, appData.settings);
    return `
    <div class="p-3 rounded-2xl bg-bank-darkest border border-bank-border space-y-1.5">
      <div class="font-royal font-bold text-xs text-white flex items-center justify-between gap-2">
        <span class="truncate"><i class="fa-solid ${sanitizeFaIcon(item.icon)} text-bank-gold mr-1"></i>${escapeHtml(item.name)}</span>
        <span class="text-[10px] font-mono text-bank-gold/90 whitespace-nowrap">Ур.20: +${formatBaity(lvl20)}/ч</span>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div><label class="block text-[9px] text-emerald-400 uppercase">Цена (฿)</label><input type="number" id="admBizCost_${idx}" value="${item.baseCost}" min="10" class="tap-btn w-full bg-bank-surface border border-bank-border rounded-xl px-2 text-xs font-bold text-bank-gold"></div>
        <div><label class="block text-[9px] text-emerald-400 uppercase">Баз. доход/ч (฿)</label><input type="number" id="admBizHourly_${idx}" value="${item.baseHourly}" min="1" class="tap-btn w-full bg-bank-surface border border-bank-border rounded-xl px-2 text-xs font-bold text-emerald-300"></div>
      </div>
    </div>
  `;
  }).join('');

  const secHtml = `
    <details class="col-span-full mt-2 rounded-2xl bg-bank-darkest/70 border border-bank-gold/35 p-3">
      <summary class="cursor-pointer font-royal font-bold text-xs text-bank-gold select-none">👑 Скрытые мега-промыслы 100 Трлн ฿ (5 шт. — только для админа)</summary>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5 mt-3">
        ${secCat.map((item, sIdx) => {
          const lvl20 = getBusinessHourlyIncome(item, MAX_BUSINESS_LEVEL, 100, appData.settings);
          return `
          <div class="p-2.5 rounded-xl bg-bank-surface/80 border border-bank-border space-y-1.5">
            <div class="font-bold text-xs text-white flex items-center justify-between gap-2">
              <span class="truncate"><i class="fa-solid ${sanitizeFaIcon(item.icon)} text-bank-gold mr-1"></i>${escapeHtml(item.name)}</span>
              <span class="text-[10px] font-mono text-bank-gold/90 whitespace-nowrap">Ур.20: +${formatBaity(lvl20)}/ч</span>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div><label class="block text-[9px] text-emerald-400 uppercase">Цена (฿)</label><input type="number" id="admSecBizCost_${sIdx}" value="${item.baseCost}" min="10" class="tap-btn w-full bg-bank-darkest border border-bank-border rounded-xl px-2 text-xs font-bold text-bank-gold"></div>
              <div><label class="block text-[9px] text-emerald-400 uppercase">Баз. доход/ч (฿)</label><input type="number" id="admSecBizHourly_${sIdx}" value="${item.baseHourly}" min="1" class="tap-btn w-full bg-bank-darkest border border-bank-border rounded-xl px-2 text-xs font-bold text-emerald-300"></div>
            </div>
          </div>`;
        }).join('')}
      </div>
    </details>
  `;

  box.innerHTML = baseHtml + secHtml;
}

export function saveAdminBusinessCatalog() {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const cat = getBusinessCatalog().map((item, idx) => {
    const newCost = parseInt(document.getElementById(`admBizCost_${idx}`)?.value || String(item.baseCost), 10);
    const newHourly = parseInt(document.getElementById(`admBizHourly_${idx}`)?.value || String(item.baseHourly), 10);
    return { ...item, baseCost: Math.max(10, isNaN(newCost) ? item.baseCost : newCost), baseHourly: Math.max(1, isNaN(newHourly) ? item.baseHourly : newHourly) };
  });
  const secCat = getDecodedSecretBusinesses(appData.settings).map((item, sIdx) => {
    const newCost = parseInt(document.getElementById(`admSecBizCost_${sIdx}`)?.value || String(item.baseCost), 10);
    const newHourly = parseInt(document.getElementById(`admSecBizHourly_${sIdx}`)?.value || String(item.baseHourly), 10);
    return { id: item.id, baseCost: Math.max(10, isNaN(newCost) ? item.baseCost : newCost), baseHourly: Math.max(1, isNaN(newHourly) ? item.baseHourly : newHourly) };
  });
  Promise.all([
    db.ref('bankData/settings/business/catalog').set(cat),
    db.ref('bankData/settings/business/secretCatalog').set(secCat)
  ]).then(() => {
    showToast('Параметры базовых и скрытых корпораций сохранены!', 'success');
    renderAdminBusinessConfigInputs();
  });
}

export function resetBusinessCatalogToDefault() {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  db.ref('bankData/settings/business/catalog').set(DEFAULT_BUSINESS_CATALOG).then(() => showToast('Каталог корпораций сброшен!', 'info'));
}

export function renderAdminTopMagnates() {
  const box = document.getElementById('adminTopMagnatesList');
  if (!box) return;
  const list = Object.values(appData.users || {}).map(u => {
    const calc = calculateUserPendingBusinessRevenue(u, appData.loans, appData.settings, getServerTime(), state.isDemoMode);
    const slots = getUserBusinessSlotsEntries(u, appData.settings);
    const levels = slots.reduce((s, b) => s + Number(b.data?.level || 0), 0);
    return { username: u.username, hourly: calc.totalHourly, levels, ownedCount: calc.ownedCount };
  }).filter(x => x.levels > 0).sort((a, b) => b.hourly - a.hourly).slice(0, 15);

  box.innerHTML = list.length === 0
    ? `<div class="text-center py-3 text-emerald-500/60 text-xs">Пока никто не открыл корпорации</div>`
    : list.map((m, i) => `
        <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between text-xs">
          <div><span class="font-mono text-bank-gold mr-1.5">#${i + 1}</span><span class="font-royal font-bold text-white">@${escapeHtml(m.username)}</span> <span class="text-[10px] text-emerald-400/70">(${m.ownedCount}/10 • Ур:${m.levels})</span></div>
          <span class="font-mono font-bold text-emerald-300">+${formatBaity(m.hourly)}/ч</span>
        </div>
      `).join('');
}

export function populateAdminCasinoForm() {
  const cSet = appData.settings?.casino || DEFAULT_SETTINGS.casino;
  const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = !!val; };
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  setChk('admCasinoMasterSwitch', cSet.enabled !== false);
  setChk('admGameMinesSwitch', cSet.minesEnabled !== false);
  setChk('admGameMiningSwitch', cSet.miningEnabled !== false);
  setVal('admCasinoMinBet', cSet.minBet || 10);
  setVal('admCasinoMaxBet', cSet.maxBet || 50000);
  setVal('admCasinoHouseEdge', cSet.houseEdge || 6);
  setVal('admBoosterShieldPrice', cSet.shieldPrice || 150);
  setVal('admBoosterRadarPrice', cSet.radarPrice || 100);
  setVal('admHackMinReward', cSet.hackMinReward || 100);
  setVal('admHackMaxReward', cSet.hackMaxReward || 500);
}

export function saveAdminCasinoSettings() {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const newCasino = {
    enabled: !!document.getElementById('admCasinoMasterSwitch')?.checked,
    minesEnabled: !!document.getElementById('admGameMinesSwitch')?.checked,
    miningEnabled: !!document.getElementById('admGameMiningSwitch')?.checked,
    minBet: Math.max(1, parseInt(document.getElementById('admCasinoMinBet')?.value || '10', 10)),
    maxBet: Math.max(10, parseInt(document.getElementById('admCasinoMaxBet')?.value || '50000', 10)),
    houseEdge: Math.min(45, Math.max(1, parseInt(document.getElementById('admCasinoHouseEdge')?.value || '6', 10))),
    shieldPrice: Math.max(10, parseInt(document.getElementById('admBoosterShieldPrice')?.value || '150', 10)),
    radarPrice: Math.max(10, parseInt(document.getElementById('admBoosterRadarPrice')?.value || '100', 10)),
    hackMinReward: Math.max(5, parseInt(document.getElementById('admHackMinReward')?.value || '100', 10)),
    hackMaxReward: Math.max(20, parseInt(document.getElementById('admHackMaxReward')?.value || '500', 10)),
    hackConsolation: 25
  };
  db.ref('bankData/settings/casino').set(newCasino).then(() => showToast('Настройки Полигона сохранены!', 'success'));
}

export function renderAdminSecurityLogs() {
  const box = document.getElementById('adminSecurityLogsContainer');
  if (!box) return;
  const logs = appData.securityLogs || [];
  box.innerHTML = logs.length === 0
    ? `<div class="text-center py-4 text-emerald-500/60 text-xs">Событий нет</div>`
    : logs.map(l => `
        <div class="p-2 rounded-xl bg-bank-darkest border border-purple-500/30 flex items-start justify-between gap-2">
          <div><div class="font-bold text-bank-gold text-[10px]">${escapeHtml(l.title)}</div><div class="text-[10px] text-emerald-200">${escapeHtml(l.details)}</div></div>
          <span class="text-[8px] font-mono text-emerald-500 whitespace-nowrap">${escapeHtml(l.timestamp || '')}</span>
        </div>
      `).join('');
}

export function clearSecurityLogsAdmin() {
  if (!guardAdminAction(false)) return;
  db.ref('bankData/securityLogs').set(null).then(() => showToast('Логи очищены!', 'info'));
}

export function populateCalibrationForm() {
  const selId = document.getElementById('calibAssetSelect')?.value || 'SHRM';
  const a = appData.marketAssets[selId] || DEFAULT_MARKET_ASSETS[selId];
  if (!a) return;
  document.getElementById('calibMeanPrice').value = a.minMeanPrice || a.meanPrice || 100;
  document.getElementById('calibDailyPct').value = a.dailyPct || 5;
  document.getElementById('calibWeeklyPct').value = a.weeklyPct || 15;
}

export function handleSaveMarketCalibration(e) {
  e.preventDefault();
  if (!guardAdminAction(false)) return;
  const selId = document.getElementById('calibAssetSelect').value;
  const minMeanPrice = Math.max(5, parseInt(document.getElementById('calibMeanPrice').value, 10) || 100);
  const dailyPct = parseFloat(document.getElementById('calibDailyPct').value) || 5;
  const weeklyPct = parseFloat(document.getElementById('calibWeeklyPct').value) || 15;
  if (!selId) return;
  const curAsset = appData.marketAssets[selId] || DEFAULT_MARKET_ASSETS[selId];
  const newMean = computeGrowingAssetMeanPrice(minMeanPrice, curAsset.totalSharesBought || 0);
  db.ref(`bankData/marketAssets/${selId}`).update({
    minMeanPrice, meanPrice: newMean, price: newMean, prevPrice: newMean, dailyPct, weeklyPct,
    history: [...(curAsset.history || []).slice(-(MAX_CHART_POINTS - 1)), newMean]
  }).then(() => showToast(`Базовая норма ${selId}: ${formatBaity(minMeanPrice)}!`, 'success'));
}

export function adminShiftMarketTick(multiplier) {
  if (!guardAdminAction(false)) return;
  const updates = {};
  Object.values(appData.marketAssets).forEach(a => {
    const minMean = Math.max(5, Number(a.minMeanPrice || 100));
    const nextPrice = Math.min(Math.round(minMean * 3.5), Math.max(Math.round(minMean * 0.55), Math.round(a.price * multiplier)));
    updates[`bankData/marketAssets/${a.id}/prevPrice`] = a.price;
    updates[`bankData/marketAssets/${a.id}/price`] = nextPrice;
    updates[`bankData/marketAssets/${a.id}/history`] = [...(a.history || []).slice(-(MAX_CHART_POINTS - 1)), nextPrice];
  });
  db.ref().update(updates).then(() => showToast('Импульс рынка применён!', 'success'));
}

export function handleIssueStateLoan(e) {
  e.preventDefault();
  const btn = document.getElementById('loanIssueSubmitBtn');
  return withOperationLock('admin_issue_loan', btn, async () => {
    if (!guardAdminAction(false)) return;
    const targetName = document.getElementById('loanTargetUser').value.trim();
    const principal = parseInt(document.getElementById('loanPrincipalAmount').value, 10);
    const interestPct = parseFloat(document.getElementById('loanInterestPct').value) || 0;
    const reason = (document.getElementById('loanNoteReason').value || 'Казначейская ссуда').trim();
    const target = findUser(targetName);
    if (!target || !validPositiveAmount(principal, 100000000000)) return showToast('Проверьте поля!', 'error');
    const totalRepay = Math.round(principal * (1 + interestPct / 100));
    const loanId = newOperationId('LOAN');
    if (!await atomicBalanceChange(target.username, principal, { operationId: loanId })) return;
    await db.ref(`bankData/loans/${loanId}`).set({
      id: loanId, borrower: target.username, principal, interestPct, totalRepay, reason,
      issuedBy: state.currentUser, createdAt: new Date(getServerTime()).toLocaleString('ru-RU'), createdAtMs: getServerTime(), status: 'active'
    });
    addSystemMessage(target.username, '📜 Долговая Расписка Казны', `Выдана ссуда +${formatBaity(principal)}. К возврату: ${formatBaity(totalRepay)}.`);
    document.getElementById('loanPrincipalAmount').value = ''; document.getElementById('loanNoteReason').value = '';
    showToast(`Кредит ${formatBaity(principal)} выдан @${target.username}!`, 'success');
  });
}

export async function repayStateLoan(loanId, btnEl = null) {
  return withOperationLock(`repay_loan_${loanId}`, btnEl, async () => {
    if (!state.currentUser) return;
    const loan = appData.loans[loanId];
    if (!loan || loan.status !== 'active') return;
    const u = findUser(state.currentUser);
    const payAmt = Number(loan.remainingAmount || loan.totalRepay || 0);
    if (!u || (u.balance || 0) < payAmt) return showToast(`Требуется ${formatBaity(payAmt)}!`, 'error');
    const opId = newOperationId('REPAY');
    if (!await atomicBalanceChange(u.username, -payAmt, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(payAmt);
    await recordPlayerFinancialStat(u.username, 'expense', 'craftsUpgradeAndSupply', payAmt);
    await db.ref(`bankData/loans/${loanId}`).remove();
    await db.ref(`bankData/users/${normalizeLogin(u.username)}/confiscationWarned`).set(false);
    showToast(`✅ Долговая расписка погашена!`, 'success');
  });
}

export function forgiveStateLoan(loanId) {
  if (!guardAdminAction(false)) return;
  db.ref(`bankData/loans/${loanId}`).remove().then(() => showToast('Расписка аннулирована!', 'info'));
}

export function renderAdminLoansList() {
  const box = document.getElementById('adminAllLoansList');
  if (!box) return;
  const all = Object.values(appData.loans || {}).filter(l => l && l.status === 'active');
  box.innerHTML = all.length === 0
    ? `<div class="text-center py-2 text-emerald-500/60 text-xs">Активных расписок нет</div>`
    : all.map(l => `
        <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between text-[11px]">
          <span><b class="text-bank-gold">@${escapeHtml(l.borrower)}</b> — ${formatBaity(l.remainingAmount || l.totalRepay)}</span>
          <button onclick="forgiveStateLoan('${l.id}')" class="text-rose-400 underline text-[10px]">Списать</button>
        </div>
      `).join('');
}

export function renderAdminTransactionsTable() {
  const tbody = document.getElementById('adminLiveTxBody');
  if (!tbody) return;
  const filterTerm = (document.getElementById('adminTxFilterInput')?.value || '').trim().toLowerCase();
  let txs = appData.transactions || [];
  if (filterTerm) txs = txs.filter(t => (t.from && t.from.toLowerCase().includes(filterTerm)) || (t.to && t.to.toLowerCase().includes(filterTerm)) || (t.comment && t.comment.toLowerCase().includes(filterTerm)));

  tbody.innerHTML = txs.length === 0
    ? `<tr><td colspan="4" class="py-4 text-center text-emerald-500/60">Переводов нет</td></tr>`
    : txs.slice(0, 80).map(t => `
        <tr class="hover:bg-bank-card/60 transition-colors">
          <td class="py-1.5 px-2 text-[9px] text-emerald-500/80 font-mono whitespace-nowrap">${escapeHtml(t.timestamp || '—')}</td>
          <td class="py-1.5 px-2 font-bold text-white"><span class="cursor-pointer hover:text-bank-gold" onclick="fillAdminTarget('${escapeJsAttr(t.from)}')">@${escapeHtml(t.from)}</span> → <span class="text-emerald-300 cursor-pointer hover:text-bank-gold" onclick="fillAdminTarget('${escapeJsAttr(t.to)}')">@${escapeHtml(t.to)}</span></td>
          <td class="py-1.5 px-2 text-right font-mono font-bold text-bank-gold whitespace-nowrap">+${formatBaity(t.amount || 0)}</td>
          <td class="py-1.5 px-2 text-[10px] text-emerald-200/80 max-w-[140px] truncate">${escapeHtml(t.comment || '—')}</td>
        </tr>
      `).join('');
}

export function renderAdminAllMailsView() {
  const container = document.getElementById('adminAllMailsContainer'), badge = document.getElementById('adminTotalMailsBadge');
  if (!container) return;
  const allMails = Object.entries(appData.mailBox || {}).map(([key, item]) => ({ ...item, _dbKey: key })).sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
  if (badge) badge.innerText = String(allMails.length);
  container.innerHTML = allMails.length === 0
    ? `<div class="text-center py-4 text-emerald-500/60 text-xs">Депеш нет</div>`
    : allMails.slice(0, 40).map(m => `
        <div class="p-2 rounded-xl bg-bank-darkest border border-purple-500/30 space-y-1 text-xs">
          <div class="flex items-center justify-between text-[10px] border-b border-bank-border/40 pb-1">
            <span><b class="text-purple-300">@${escapeHtml(m.from)}</b> → <b class="text-bank-gold">@${escapeHtml(m.to)}</b></span>
            <button onclick="deleteAdminMailDirect('${m._dbKey}')" class="text-rose-400 hover:text-white"><i class="fa-solid fa-trash-can"></i></button>
          </div>
          <p class="text-white text-[11px] whitespace-pre-wrap">${escapeHtml(m.text)}</p>
        </div>
      `).join('');
}

export async function deleteAdminMailDirect(mailKey) {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  db.ref(`bankData/mailBox/${mailKey}`).remove().then(() => showToast('Депеша удалена!', 'info'));
}

export async function promptClearAllTransactions() {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(true)) return;
  const ok = await askRoyalConfirm({ title: 'Очистка журнала переводов', message: 'Очистить всю историю переводов?', okText: 'Очистить', isDanger: true });
  if (ok) db.ref('bankData/transactions').set(null).then(() => showToast('История очищена!', 'info'));
}

export function fillAdminTarget(username) {
  const clean = String(username || '').replace('@', '').trim();
  if (!clean) return;
  ['treasuryTargetUser', 'adminWarnTarget', 'fineTargetUser', 'sanctionTargetUser', 'statusTargetUser'].forEach(id => { const el = document.getElementById(id); if (el) el.value = clean; });
  showToast(`Гражданин @${clean} выбран`, 'info');
}

export function handleSendAdminWarning(e) {
  e.preventDefault();
  if (!guardAdminAction(false)) return;
  const target = document.getElementById('adminWarnTarget').value.trim(), title = document.getElementById('adminWarnTitle').value.trim(), text = document.getElementById('adminWarnText').value.trim();
  const user = findUser(target);
  if (!user) return showToast('Гражданин не найден!', 'error');
  addSystemMessage(user.username, `⚠️ [АДМИНИСТРАЦИЯ]: ${title}`, `${text} (От @${state.currentUser})`).then(() => {
    showToast(`Предупреждение отправлено @${user.username}!`, 'success');
    document.getElementById('adminWarnTitle').value = ''; document.getElementById('adminWarnText').value = '';
  });
}

export function handleCreateCardDesign(e) {
  e.preventDefault();
  if (!guardAdminAction(false)) return;
  const name = document.getElementById('newDesignName').value.trim(), theme = document.getElementById('newDesignTheme').value, price = parseInt(document.getElementById('newDesignPrice')?.value || '2500', 10) || 0;
  const file = document.getElementById('newDesignImageFile')?.files?.[0];
  if (!name) return showToast('Введите название стиля!', 'error');

  const designId = 'design_' + getServerTime();
  const saveDesignObj = (bgImg) => {
    db.ref(`bankData/cardDesigns/${designId}`).set(cleanFirebaseObject({ id: designId, name, theme, price, bgImage: bgImg || null, createdAt: serverTimestamp() })).then(() => {
      document.getElementById('newDesignName').value = '';
      showToast(`Стиль «${name}» добавлен!`, 'success');
    });
  };

  if (file) {
    if (!validateImageUploadFile(file)) return;
    const reader = new FileReader();
    reader.onload = function(evt) {
      const img = new Image();
      img.onload = function() {
        const canvas = document.getElementById('cardBgCanvas');
        let w = img.width, h = img.height;
        if (w > 800) { h = Math.round((h * 800) / w); w = 800; }
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        saveDesignObj(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  } else saveDesignObj(null);
}

export function handleDeleteCardDesign(designId) {
  if (!guardAdminAction(false)) return;
  db.ref(`bankData/cardDesigns/${designId}`).remove().then(() => showToast('Стиль удалён!', 'info'));
}

export function renderTreasuryCardDesigns() {
  const container = document.getElementById('treasuryCardDesignsList');
  if (!container) return;
  const list = Object.values(appData.cardDesigns || {});
  container.innerHTML = list.length === 0
    ? `<div class="col-span-full text-center py-2 text-emerald-500/60 text-xs">Кастомных дизайнов пока нет</div>`
    : list.map(d => `
        <div class="p-2.5 rounded-xl bg-bank-darkest border border-bank-gold/40 flex items-center justify-between text-xs">
          <span class="font-bold text-white truncate">${escapeHtml(d.name)} (<span class="text-bank-gold font-mono">${formatBaity(getDynamicShopPrice(d.id, d.price))}</span>)</span>
          <button onclick="handleDeleteCardDesign('${d.id}')" class="text-rose-400 hover:text-white ml-2"><i class="fa-solid fa-trash"></i></button>
        </div>
      `).join('');
}

export function openCardCustomizerModal() {
  if (guardDemoReadOnly()) return;
  const grid = document.getElementById('citizenAvailableDesignsGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const u = findUser(state.currentUser), currentTheme = (u && u.cardTheme) || 'emerald', currentBg = (u && u.cardBgImage) || '';
  const ownedCards = Array.isArray(u?.ownedCards) ? u.ownedCards : ['emerald'];
  const isAdmin = isCurrentUserAdmin() || isCurrentUserSuperAdmin();

  addDesignOptionToModal(grid, 'Изумрудная Классика', 'emerald', null, currentTheme === 'emerald' && !currentBg);
  BUILTIN_PAID_CARDS_CATALOG.forEach(c => { if (ownedCards.includes(c.id) || isAdmin) addDesignOptionToModal(grid, c.name, c.theme, null, !currentBg && currentTheme === c.theme); });
  Object.values(appData.cardDesigns || {}).forEach(d => {
    if (ownedCards.includes(d.id) || Number(d.price || 0) === 0 || isAdmin) {
      addDesignOptionToModal(grid, d.name, d.theme, d.bgImage, (d.bgImage && currentBg === d.bgImage) || (!d.bgImage && !currentBg && currentTheme === d.theme));
    }
  });
  document.getElementById('cardCustomizerModal').classList.remove('hidden');
  document.getElementById('cardCustomizerModal').classList.add('flex');
}

export function addDesignOptionToModal(container, name, themeKey, bgImage, isSelected) {
  const bgClass = CARD_THEMES[themeKey] || CARD_THEMES.emerald;
  const item = document.createElement('div');
  item.className = `p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between ${isSelected ? 'bg-bank-darkest border-bank-gold ring-1 ring-bank-gold shadow-lg' : 'bg-bank-darkest/70 border-bank-border/80 hover:border-bank-gold/40'}`;
  item.innerHTML = `
    <div class="flex items-center gap-3">
      <div class="card-design-preview w-10 h-7 rounded-lg ${!sanitizeImageUrl(bgImage) ? bgClass : ''} border border-bank-gold/50 flex-shrink-0"></div>
      <div><div class="text-xs font-bold text-white">${escapeHtml(name)}</div><div class="text-[10px] text-emerald-400/70">${isSelected ? 'Активный стиль' : 'Нажмите для выбора'}</div></div>
    </div>
    ${isSelected ? '<i class="fa-solid fa-circle-check text-bank-gold text-base"></i>' : '<span class="text-[10px] text-emerald-300 font-bold">Выбрать</span>'}
  `;
  const preview = item.querySelector('.card-design-preview');
  const safeBgImage = sanitizeImageUrl(bgImage);
  if (preview && safeBgImage) {
    preview.style.backgroundImage = `url("${safeBgImage.replace(/["'\\)]/g, '')}")`;
    preview.style.backgroundSize = 'cover';
  }
  item.onclick = () => selectCardTheme(themeKey, safeBgImage, name);
  container.appendChild(item);
}

export function selectCardThemeById(cardId) {
  const builtin = BUILTIN_PAID_CARDS_CATALOG.find(c => c.id === cardId);
  const custom = appData.cardDesigns && appData.cardDesigns[cardId];
  const card = custom || builtin;
  if (!card) return showToast('Дизайн карты не найден!', 'error');
  selectCardTheme(card.theme || 'emerald', sanitizeImageUrl(card.bgImage), card.name);
}

export function selectCardTheme(themeKey, bgImage, themeName) {
  if (guardDemoReadOnly() || !state.currentUser) return;
  const uKey = normalizeLogin(state.currentUser);
  Promise.all([db.ref(`bankData/users/${uKey}/cardTheme`).set(themeKey), db.ref(`bankData/users/${uKey}/cardBgImage`).set(bgImage || null)]).then(() => {
    applyCardThemeToDOM(themeKey, bgImage);
    closeCardCustomizerModal();
    showToast(`Стиль карточки изменён на «${themeName}»!`, 'success');
  });
}

export function closeCardCustomizerModal() {
  document.getElementById('cardCustomizerModal').classList.add('hidden');
  document.getElementById('cardCustomizerModal').classList.remove('flex');
}

export function setTreasuryMode(mode) {
  state.treasuryMode = mode;
  document.getElementById('btnModeGrant').className = mode === 'grant' ? 'px-2.5 py-1 rounded-lg bg-emerald-600 text-emerald-950 font-bold transition-all' : 'px-2.5 py-1 rounded-lg text-emerald-400 hover:text-white transition-all';
  document.getElementById('btnModeDeduct').className = mode === 'deduct' ? 'px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold transition-all' : 'px-2.5 py-1 rounded-lg text-rose-400 hover:text-white transition-all';
}

export async function executeTreasuryAction(e) {
  e.preventDefault();
  const btn = document.getElementById('treasurySubmitBtn');
  return withOperationLock('treasury_form_op', btn, async () => {
    if (!guardAdminAction(false)) return;
    const target = document.getElementById('treasuryTargetUser').value.trim();
    const amt = parseStrictPositiveInt(document.getElementById('treasuryAmount').value);
    const reason = document.getElementById('treasuryReason').value.trim().slice(0, MAX_COMMENT_LENGTH);
    if (amt === null) return showToast('Введите целую корректную сумму!', 'error');
    const user = findUser(target);
    if (!user) return showToast('Гражданин не найден!', 'error');

    const txId = newOperationId('TX');
    let actual = amt;
    if (state.treasuryMode === 'grant') {
      if (!await atomicBalanceChange(user.username, amt, { operationId: txId })) return;
      await recordPlayerFinancialStat(user.username, 'income', 'transfersIn', amt);
    } else {
      actual = Math.min(Number(user.balance || 0), amt);
      if (actual <= 0 || !await atomicBalanceChange(user.username, -actual, { requireFunds: true, operationId: txId })) return showToast('Баланс уже 0 ฿!', 'error');
      await addTreasuryTaxOrProfit(actual);
    }

    await db.ref(`bankData/transactions/${txId}`).set({
      id: txId, from: state.treasuryMode === 'grant' ? 'ГОСУДАРСТВЕННОЕ КАЗНАЧЕЙСТВО' : user.username,
      to: state.treasuryMode === 'grant' ? user.username : 'КАЗНА БАНКА МИРОБАЙТ', amount: actual,
      comment: reason || (state.treasuryMode === 'grant' ? 'Государственная эмиссия' : 'Списание казначеем'),
      timestamp: new Date(getServerTime()).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(state.treasuryMode === 'grant' ? `+${formatBaity(actual)} → @${user.username}!` : `Списано ${formatBaity(actual)} у @${user.username}!`, 'success');
    document.getElementById('treasuryAmount').value = ''; document.getElementById('treasuryReason').value = '';
  });
}

export async function adminQuickAction(username, val, mode, btnEl = null) {
  return withOperationLock(`quick_${mode}_${username}_${val}`, btnEl, async () => {
    if (!guardAdminAction(false)) return;
    const user = findUser(username);
    if (!user) return;
    const txId = newOperationId('QTX');
    let actual = Number(val);
    if (isBackendApiConfigured()) {
      try {
        const res = await apiPostAuthenticated('/admin/adjust-balance', {
          targetUsername: user.username,
          mode: mode === 'grant' ? 'grant' : 'fine',
          amount: actual
        });
        const applied = Number(res.appliedAmount ?? actual);
        showToast(mode === 'grant' ? `+${formatBaity(applied)} → @${user.username}` : `-${formatBaity(applied)} у @${user.username}`, mode === 'grant' ? 'success' : 'info');
      } catch (err) {
        showToast(err.message || 'Ошибка корректировки баланса на сервере.', 'error');
      }
      return;
    }
    if (mode === 'grant') {
      if (!await atomicBalanceChange(user.username, actual, { operationId: txId })) return;
      await recordPlayerFinancialStat(user.username, 'income', 'transfersIn', actual);
    } else {
      actual = Math.min(Number(user.balance || 0), actual);
      if (actual <= 0 || !await atomicBalanceChange(user.username, -actual, { requireFunds: true, operationId: txId })) return showToast('Баланс уже 0 ฿.', 'error');
      await addTreasuryTaxOrProfit(actual);
    }
    await db.ref(`bankData/transactions/${txId}`).set({
      id: txId, from: mode === 'grant' ? 'ГОСУДАРСТВЕННОЕ КАЗНАЧЕЙСТВО' : user.username,
      to: mode === 'grant' ? user.username : 'КАЗНА БАНКА МИРОБАЙТ', amount: actual,
      comment: mode === 'grant' ? 'Быстрое начисление Казначея' : 'Быстрое списание Казначеем',
      timestamp: new Date(getServerTime()).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
    });
    showToast(mode === 'grant' ? `+${formatBaity(actual)} → @${user.username}` : `-${formatBaity(actual)} у @${user.username}`, mode === 'grant' ? 'success' : 'info');
  });
}

export async function fetchUserCredentials(username, fallbackUserObj = null) {
  const key = normalizeLogin(username);
  try {
    const snap = await db.ref(`bankSecurity/credentials/${key}`).once('value');
    const creds = snap.val();
    if (creds && creds.passwordHash && creds.passwordSalt) return creds;
  } catch (e) {}
  const fallback = fallbackUserObj || findUser(username);
  if (fallback) {
    if (fallback.passwordHash && fallback.passwordSalt) {
      return { passwordHash: fallback.passwordHash, passwordSalt: fallback.passwordSalt, passwordVersion: fallback.passwordVersion || 1, _isLegacy: true };
    }
    if (typeof fallback.password === 'string') {
      return { plainPassword: fallback.password, _isPlainLegacy: true };
    }
  }
  return null;
}

export async function verifyPasswordRecord(credentials, inputPassword) {
  if (!credentials || typeof inputPassword !== 'string') return false;
  if (credentials._isPlainLegacy) return timingSafeEqualString(credentials.plainPassword, inputPassword);
  if (credentials.passwordHash && credentials.passwordSalt) {
    const hash = await derivePasswordHash(inputPassword, credentials.passwordSalt);
    return timingSafeEqualString(hash, credentials.passwordHash);
  }
  return false;
}

export async function migrateUserCredentialsToSecureNode(username, password) {
  const key = normalizeLogin(username);
  const record = await createPasswordRecord(password, serverTimestamp());
  await db.ref(`bankSecurity/credentials/${key}`).set(record);
  await db.ref(`bankData/users/${key}/password`).remove();
  await db.ref(`bankData/users/${key}/passwordHash`).remove();
  await db.ref(`bankData/users/${key}/passwordSalt`).remove();
  await db.ref(`bankData/users/${key}/passwordVersion`).remove();
}

export async function handleManageAdminAccess(e) {
  e.preventDefault();
  const btn = document.getElementById('accessConfirmBtn');
  return withOperationLock('owner_manage_access', btn, async () => {
    if (!isCurrentUserOwner()) return showToast('Только Владелец Банка (Iosif)!', 'error');
    const targetUser = document.getElementById('accessTargetUser').value.trim(), action = document.getElementById('accessActionSelect').value, passConfirm = document.getElementById('accessAdminPasswordConfirm').value;
    const ownerUser = getSystemOwner();
    if (!ownerUser) return;
    const ownerCreds = await fetchUserCredentials(ownerUser.username, ownerUser);
    if (!(await verifyPasswordRecord(ownerCreds, passConfirm))) return showToast('Неверный пароль Владельца!', 'error');
    const target = findUser(targetUser);
    if (!target) return showToast(`Гражданин @${targetUser} не найден!`, 'error');
    const targetKey = normalizeLogin(target.username);
    if (targetKey === OWNER_USERNAME) return showToast('Права Владельца неприкосновенны!', 'error');

    if (isBackendApiConfigured()) {
      const apiRes = await apiPostAuthenticated('/admin/manage-access', {
        targetUser: target.username,
        action,
        ownerPassword: passConfirm
      });
      if (!apiRes.ok) return showToast(apiRes.data?.error || 'Ошибка обновления полномочий на сервере!', 'error');
    } else {
      if (action === 'grant_treasury') await db.ref(`bankData/users/${targetKey}/isAdmin`).set(true);
      else if (action === 'revoke_treasury') await db.ref(`bankData/users/${targetKey}/isAdmin`).set(false);
      else if (action === 'grant_superadmin') await db.ref(`bankData/users/${targetKey}/isSuperAdmin`).set(true);
      else if (action === 'revoke_superadmin') await db.ref(`bankData/users/${targetKey}/isSuperAdmin`).set(false);
    }

    document.getElementById('accessAdminPasswordConfirm').value = '';
    showToast(`Полномочия @${target.username} обновлены!`, 'success');
  });
}

export async function executeSanctionAction(action, btnEl = null) {
  return withOperationLock(`sanction_${action}`, btnEl, async () => {
    if (!guardAdminAction(true)) return;
    const targetInput = document.getElementById('sanctionTargetUser'), targetName = targetInput.value.trim();
    const user = findUser(targetName);
    if (!user) return showToast('Гражданин не найден!', 'error');
    if (normalizeLogin(user.username) === OWNER_USERNAME || user.isOwner) return showToast('Аккаунт Владельца защищён!', 'error');
    const uKey = normalizeLogin(user.username);
    if (action === 'zero') await adminZeroUserDirect(user.username);
    else if (action === 'toggleBlock') adminToggleBlockDirect(user.username);
    else if (action === 'toggleHide') adminToggleHideDirect(user.username);
    else if (action === 'delete') {
      const ok = await askRoyalConfirm({ title: 'Удаление счёта', message: `Безвозвратно удалить аккаунт @${user.username}?`, okText: 'Удалить', isDanger: true });
      if (!ok) return;
      await db.ref(`bankData/users/${uKey}`).remove();
      await db.ref(`bankSecurity/credentials/${uKey}`).remove();
      targetInput.value = '';
      showToast(`Аккаунт @${user.username} удалён!`, 'success');
    }
  });
}

export function promptEditBankReserve() {
  if (!guardAdminAction(false)) return;
  document.getElementById('inputBankReserveAmount').value = Math.round(appData.bankReserve || 0);
  document.getElementById('bankReserveModal').classList.remove('hidden');
  document.getElementById('bankReserveModal').classList.add('flex');
}
export function closeBankReserveModal() { document.getElementById('bankReserveModal').classList.add('hidden'); document.getElementById('bankReserveModal').classList.remove('flex'); }
export function saveBankReserve(e) {
  e.preventDefault();
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const val = parseInt(document.getElementById('inputBankReserveAmount').value, 10);
  if (!isNaN(val) && val >= 0) db.ref('bankData/bankReserve').set(val).then(() => { closeBankReserveModal(); showToast(`Казна: ${formatBaity(val)}`, 'success'); });
}

export function promptEditMoneySupply() {
  if (!guardAdminAction(false)) return;
  const currentMass = appData.customMoneySupply !== null ? appData.customMoneySupply : Object.values(appData.users).reduce((s, u) => s + (u.balance || 0), 0);
  document.getElementById('inputCustomMoneySupply').value = currentMass;
  document.getElementById('moneySupplyModal').classList.remove('hidden');
  document.getElementById('moneySupplyModal').classList.add('flex');
}
export function closeMoneySupplyModal() { document.getElementById('moneySupplyModal').classList.add('hidden'); document.getElementById('moneySupplyModal').classList.remove('flex'); }
export function saveCustomMoneySupply(e) {
  e.preventDefault();
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  const val = parseInt(document.getElementById('inputCustomMoneySupply').value, 10);
  if (!isNaN(val) && val >= 0) db.ref('bankData/customMoneySupply').set(val).then(() => { closeMoneySupplyModal(); showToast(`Денежная масса: ${formatBaity(val)}`, 'success'); });
}
export function resetMoneySupplyToAuto() {
  if (guardDemoReadOnly()) return;
  if (!guardAdminAction(false)) return;
  db.ref('bankData/customMoneySupply').set(null).then(() => showToast('Денежная масса в авто-режиме', 'info'));
}


// =========================================================================
// СИСТЕМА ЭЛЕКТРОННОЙ ПОЧТЫ АККАУНТА (v9.1.2)
// =========================================================================
const CLIENT_EMAIL_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
let _emailReminderClosedForSession = false;
let _cachedUserEmailRecord = { userKey: '', email: '', hasEmail: false, mxVerified: false };

export function normalizeAndValidateEmailClient(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return { ok: false, error: 'Укажите адрес электронной почты.' };
  if (/\s/.test(trimmed)) return { ok: false, error: 'Электронная почта не должна содержать пробелов.' };
  const normalized = trimmed.toLowerCase();
  if (normalized.length > 254) return { ok: false, error: 'Слишком длинный адрес электронной почты.' };
  if (normalized.includes('..')) return { ok: false, error: 'Некорректный формат электронной почты (двойная точка).' };
  const parts = normalized.split('@');
  if (parts.length !== 2) return { ok: false, error: 'Укажите корректный адрес с символом @ и доменом.' };
  const [localPart, domainPart] = parts;
  if (!localPart || localPart.startsWith('.') || localPart.endsWith('.')) {
    return { ok: false, error: 'Некорректное имя почтового ящика.' };
  }
  if (!domainPart || !domainPart.includes('.')) {
    return { ok: false, error: 'Укажите корректный домен (например, @mail.ru или @gmail.com).' };
  }
  const tld = domainPart.split('.').pop() || '';
  if (tld.length < 2 || !/^[a-z]{2,24}$/.test(tld)) {
    return { ok: false, error: 'Некорректная доменная зона (поддерживаются .ru, .com, .net, .org и др.).' };
  }
  if (!CLIENT_EMAIL_REGEX.test(normalized)) {
    return { ok: false, error: 'Некорректный формат электронной почты.' };
  }
  return { ok: true, email: normalized, domain: domainPart };
}

export async function emailToIndexKeyClient(normalizedEmail) {
  const text = 'email_v9:' + String(normalizedEmail || '').trim().toLowerCase();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 48);
  }
  // Fallback deterministic hash for environments without WebCrypto
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return ('fb_' + h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 48);
}

export function maskEmailClient(email) {
  const s = String(email || '').trim().toLowerCase();
  const at = s.indexOf('@');
  if (at <= 0) return '';
  const local = s.slice(0, at);
  const domain = s.slice(at + 1);
  if (local.length <= 2) return local[0] + '***@' + domain;
  return local.slice(0, 2) + '***' + local.slice(-1) + '@' + domain;
}

export async function fetchCurrentUserEmailStatus() {
  if (!state.currentUser || state.isDemoMode) return { hasEmail: false, email: '', reminderDismissed: true };
  const uKey = normalizeLogin(state.currentUser);
  const liveUser = findUser(state.currentUser) || {};
  const reminderDismissed = !!(liveUser.privacy?.emailReminderDismissed);

  if (isBackendApiConfigured()) {
    try {
      const res = await apiGetAuthenticated('/account/email/status');
      if (res.ok && res.data?.ok) {
        _cachedUserEmailRecord = {
          userKey: uKey,
          email: String(res.data.email || ''),
          hasEmail: !!res.data.hasEmail,
          mxVerified: !!res.data.mxVerified,
          verified: !!res.data.verified,
          pendingEmail: String(res.data.pendingEmail || '')
        };
        return {
          hasEmail: !!res.data.hasEmail,
          email: String(res.data.email || ''),
          maskedEmail: String(res.data.maskedEmail || ''),
          mxVerified: !!res.data.mxVerified,
          verified: !!res.data.verified,
          pendingEmail: String(res.data.pendingEmail || ''),
          pendingMaskedEmail: String(res.data.pendingMaskedEmail || ''),
          reminderDismissed: !!res.data.reminderDismissed
        };
      }
    } catch (e) {}
  }

  try {
    const snap = await db.ref(`bankSecurity/userEmails/${uKey}`).once('value');
    const rec = snap.val() || null;
    const emailVal = rec && rec.email ? String(rec.email).toLowerCase() : '';
    _cachedUserEmailRecord = {
      userKey: uKey,
      email: emailVal,
      hasEmail: !!emailVal,
      mxVerified: !!(rec && rec.mxVerified)
    };
    return {
      hasEmail: !!emailVal,
      email: emailVal,
      maskedEmail: emailVal ? maskEmailClient(emailVal) : '',
      mxVerified: !!(rec && rec.mxVerified),
      reminderDismissed
    };
  } catch (e) {
    const fallbackHas = !!liveUser.hasEmail;
    return { hasEmail: fallbackHas, email: '', maskedEmail: '', mxVerified: false, reminderDismissed };
  }
}

export async function checkAndShowEmailReminderBanner() {
  // v9.3.2: назойливая плашка напоминания о почте отключена — управление почтой доступно в Настройках → Безопасность
  const banner = document.getElementById('emailReminderBanner');
  if (banner) banner.classList.add('hidden');
}

export function closeEmailReminderSession() {
  _emailReminderClosedForSession = true;
  document.getElementById('emailReminderBanner')?.classList.add('hidden');
}

export async function dismissEmailReminderForever() {
  if (!state.currentUser || state.isDemoMode) return closeEmailReminderSession();
  const uKey = normalizeLogin(state.currentUser);
  if (isBackendApiConfigured()) {
    const res = await apiPostAuthenticated('/account/email/dismiss-reminder', {});
    if (!res.ok) return showToast(res.data?.error || 'Не удалось сохранить настройку.', 'error');
  } else {
    await db.ref(`bankData/users/${uKey}/privacy/emailReminderDismissed`).set(true);
  }
  _emailReminderClosedForSession = true;
  document.getElementById('emailReminderBanner')?.classList.add('hidden');
  showToast('Напоминание о почте отключено. Вы всегда сможете добавить её в Настройках → Безопасность.', 'info');
}

export async function submitEmailReminder(e) {
  if (e && e.preventDefault) e.preventDefault();
  const input = document.getElementById('emailReminderInput');
  const raw = input ? input.value : '';
  const ok = await saveAccountEmailInternal(raw, '', { fromBanner: true });
  if (ok) {
    if (input) input.value = '';
    document.getElementById('emailReminderBanner')?.classList.add('hidden');
    renderAccountEmailSecurityCard();
  }
}

async function saveAccountEmailInternal(rawEmail, currentPassword, opts = {}) {
  if (guardDemoReadOnly()) return false;
  if (!state.currentUser) return false;
  const check = normalizeAndValidateEmailClient(rawEmail);
  if (!check.ok) {
    showToast(check.error, 'error');
    return false;
  }
  const normalizedEmail = check.email;
  const uKey = normalizeLogin(state.currentUser);

  if (isBackendApiConfigured()) {
    const res = await apiPostAuthenticated('/account/email/set', {
      email: normalizedEmail,
      currentPassword: String(currentPassword || '')
    });
    if (!res.ok || !res.data?.ok) {
      showToast(res.data?.error || 'Не удалось сохранить электронную почту.', 'error');
      return false;
    }
    _cachedUserEmailRecord = {
      userKey: uKey,
      email: normalizedEmail,
      hasEmail: true,
      mxVerified: !!res.data.mxVerified
    };
    showToast('Электронная почта успешно сохранена!', 'success');
    return true;
  }

  // RTDB-only mode: verify password if changing existing email + atomic emailIndex reservation
  const existingSnap = await db.ref(`bankSecurity/userEmails/${uKey}`).once('value');
  const existing = existingSnap.val() || null;
  const hasExisting = !!(existing && existing.email);
  if (hasExisting && String(existing.email).toLowerCase() === normalizedEmail) {
    showToast('Эта электронная почта уже привязана к вашему аккаунту.', 'info');
    return true;
  }
  if (hasExisting) {
    if (!currentPassword) {
      showToast('Для смены электронной почты введите текущий пароль.', 'error');
      return false;
    }
    const uObj = findUser(state.currentUser);
    const creds = await fetchUserCredentials(state.currentUser, uObj);
    if (!(await verifyPasswordRecord(creds, currentPassword))) {
      showToast('Неверный текущий пароль!', 'error');
      return false;
    }
  }

  const newIdxKey = await emailToIndexKeyClient(normalizedEmail);
  const now = getServerTime();
  const reserveTx = await runTransaction(db.ref(`bankSecurity/emailIndex/${newIdxKey}`), (cur) => {
    if (cur !== null && cur !== undefined && cur.userKey !== uKey) return;
    return { userKey: uKey, reservedAt: now };
  });
  if (!reserveTx.committed) {
    showToast('Эта электронная почта уже используется другим аккаунтом!', 'error');
    return false;
  }

  const oldIdxKey = existing && existing.emailIdxKey ? String(existing.emailIdxKey) : '';
  await db.ref(`bankSecurity/userEmails/${uKey}`).set({
    email: normalizedEmail,
    emailIdxKey: newIdxKey,
    mxVerified: false,
    addedAt: existing?.addedAt || now,
    updatedAt: now
  });
  await db.ref(`bankData/users/${uKey}`).update({
    hasEmail: true,
    'privacy/emailReminderDismissed': false
  });
  if (oldIdxKey && oldIdxKey !== newIdxKey) {
    await db.ref(`bankSecurity/emailIndex/${oldIdxKey}`).remove().catch(() => {});
  }
  _cachedUserEmailRecord = { userKey: uKey, email: normalizedEmail, hasEmail: true, mxVerified: false };
  showToast('Электронная почта успешно сохранена!', 'success');
  return true;
}

export async function renderAccountEmailSecurityCard() {
  const container = document.getElementById('accountEmailSecuritySection');
  if (!container) return;
  if (!state.currentUser || state.isDemoMode) {
    container.innerHTML = `<div class="text-[11px] text-emerald-400/70">Войдите в аккаунт для управления электронной почтой.</div>`;
    return;
  }
  const st = await fetchCurrentUserEmailStatus();
  const backendReady = isBackendApiConfigured();

  let statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Не добавлена</span>`;
  if (st.hasEmail && st.verified) {
    statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"><i class="fa-solid fa-circle-check mr-1"></i>Подтверждена</span>`;
  } else if (st.hasEmail) {
    statusBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40"><i class="fa-solid fa-clock mr-1"></i>Не подтверждена</span>`;
  }

  const verifyCurrentBtn = (backendReady && st.hasEmail && !st.verified)
    ? `<div class="flex flex-wrap items-center justify-between gap-2 bg-amber-950/35 border border-amber-500/35 rounded-xl px-3 py-2">
         <span class="text-[11px] text-amber-200/90">Почта ещё не подтверждена кодом из письма. Подтвердите её для защиты аккаунта и восстановления пароля.</span>
         <button type="button" onclick="startVerifyCurrentEmail(this)" class="tap-btn px-3 py-1.5 bg-bank-gold hover:brightness-110 text-emerald-950 font-royal font-black rounded-lg text-[11px] uppercase shadow">
           Подтвердить почту
         </button>
       </div>`
    : '';

  const pendingLine = (backendReady && st.pendingEmail)
    ? `<div class="flex flex-wrap items-center justify-between gap-2 bg-emerald-950/50 border border-bank-gold/40 rounded-xl px-3 py-2">
         <span class="text-[11px] text-emerald-200">Ожидает подтверждения код для <strong class="font-mono text-bank-gold">${escapeHtml(st.pendingMaskedEmail || st.pendingEmail)}</strong></span>
         <button type="button" onclick="openEmailVerifyModal('${escapeHtml(st.pendingMaskedEmail || st.pendingEmail)}')" class="tap-btn px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-emerald-950 font-bold rounded-lg text-[11px]">
           Ввести код
         </button>
       </div>`
    : '';

  const currentLine = st.hasEmail
    ? `<div class="text-xs text-emerald-100 font-mono bg-bank-surface/80 border border-bank-border rounded-xl px-3 py-2 flex items-center justify-between gap-2">
         <span class="truncate">${escapeHtml(st.email)}</span>
         <span class="text-[10px] text-emerald-400/80 whitespace-nowrap">${st.verified ? 'Подтверждена' : (st.mxVerified ? 'Ожидает подтверждения' : 'Приватный адрес')}</span>
       </div>`
    : `<div class="text-[11px] text-amber-200/85 bg-amber-950/30 border border-amber-500/30 rounded-xl px-3 py-2">
         Электронная почта ещё не указана. Добавьте и подтвердите её, чтобы защитить аккаунт и иметь возможность восстановить пароль.
       </div>`;

  const passField = st.hasEmail
    ? `<div class="relative">
         <input type="password" id="settingsEmailCurrentPassword" placeholder="Текущий пароль для подтверждения смены..." autocomplete="current-password" class="tap-btn w-full bg-bank-surface border border-bank-border rounded-xl py-2 px-3 text-emerald-100 text-xs focus:border-bank-gold focus:outline-none">
       </div>`
    : '';

  container.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs font-royal font-bold text-bank-gold"><i class="fa-solid fa-envelope-circle-check mr-1.5"></i>Электронная почта</span>
      ${statusBadge}
    </div>
    ${currentLine}
    ${verifyCurrentBtn}
    ${pendingLine}
    <div class="space-y-2 pt-1">
      <input type="email" id="settingsEmailNewInput" placeholder="${st.hasEmail ? 'Новый адрес электронной почты...' : 'Введите вашу электронную почту (name@mail.ru)...'}" autocomplete="email" class="tap-btn w-full bg-bank-surface border border-bank-border rounded-xl py-2 px-3 text-emerald-100 text-xs focus:border-bank-gold focus:outline-none">
      ${passField}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-[10px] text-emerald-400/70">Скрыта от других пользователей и публичного профиля</span>
        <button type="button" onclick="saveAccountEmailSettings(this)" class="tap-btn px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-emerald-950 font-royal font-black rounded-xl text-xs uppercase shadow-md">
          ${st.hasEmail ? 'Изменить почту (с кодом)' : 'Добавить и подтвердить'}
        </button>
      </div>
    </div>
  `;
}

export async function saveAccountEmailSettings(btnEl) {
  return withOperationLock('account_email_save', btnEl, async () => {
    const emailVal = (document.getElementById('settingsEmailNewInput')?.value || '').trim();
    const passVal = document.getElementById('settingsEmailCurrentPassword')?.value || '';
    if (isBackendApiConfigured()) {
      const check = normalizeAndValidateEmailClient(emailVal);
      if (!check.ok) return showToast(check.error, 'error');
      const res = await apiPostAuthenticated('/account/email/send-code', {
        email: check.email,
        currentPassword: passVal
      });
      if (!res.ok || !res.data?.ok) {
        return showToast(res.data?.error || 'Не удалось отправить код подтверждения.', 'error');
      }
      if (res.data.alreadyVerified) {
        showToast('Эта почта уже подтверждена!', 'success');
        await renderAccountEmailSecurityCard();
        return;
      }
      _emailVerifyContext = { email: check.email, currentPassword: passVal, maskedEmail: res.data.maskedEmail || maskEmailClient(check.email) };
      openEmailVerifyModal(_emailVerifyContext.maskedEmail, res.data.cooldownSec || 60);
      showToast('6-значный код отправлен на указанную почту!', 'success');
      return;
    }
    const ok = await saveAccountEmailInternal(emailVal, passVal, { fromSettings: true });
    if (ok) {
      await renderAccountEmailSecurityCard();
      await checkAndShowEmailReminderBanner();
    }
  });
}

// -------------------------------------------------------------------------
// ПОДТВЕРЖДЕНИЕ ПОЧТЫ (6-ЗНАЧНЫЙ КОД) И ВОССТАНОВЛЕНИЕ ПАРОЛЯ
// -------------------------------------------------------------------------
let _emailVerifyContext = { email: '', currentPassword: '', maskedEmail: '' };
let _emailVerifyTimer = null;

function setModalBoxMessage(elId, text, isError = false) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (!text) {
    el.classList.add('hidden');
    el.textContent = '';
    return;
  }
  el.textContent = text;
  el.className = isError
    ? 'text-xs rounded-xl px-3 py-2 border bg-rose-950/50 border-rose-500/45 text-rose-200'
    : 'text-xs rounded-xl px-3 py-2 border bg-emerald-950/50 border-emerald-500/45 text-emerald-200';
  el.classList.remove('hidden');
}

function startResendCountdown(btnId, timerRefSetter, seconds = 60) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  let left = Math.max(0, Number(seconds) || 0);
  const tick = () => {
    if (!btn) return;
    if (left <= 0) {
      btn.disabled = false;
      btn.textContent = 'Отправить код повторно';
      timerRefSetter(null);
      return;
    }
    btn.disabled = true;
    btn.textContent = `Повторная отправка (${left} сек.)`;
    left -= 1;
    timerRefSetter(setTimeout(tick, 1000));
  };
  tick();
}

export function openEmailVerifyModal(maskedEmail = '', cooldownSec = 0) {
  const modal = document.getElementById('emailVerifyModal');
  if (!modal) return;
  const lbl = document.getElementById('emailVerifyMaskedLabel');
  if (lbl) lbl.textContent = maskedEmail || _emailVerifyContext.maskedEmail || 'вашу почту';
  const inp = document.getElementById('emailVerifyCodeInput');
  if (inp) inp.value = '';
  setModalBoxMessage('emailVerifyStatusMsg', '', false);
  modal.classList.remove('hidden');
  if (_emailVerifyTimer) { clearTimeout(_emailVerifyTimer); _emailVerifyTimer = null; }
  if (cooldownSec > 0) {
    startResendCountdown('emailVerifyResendBtn', (t) => { _emailVerifyTimer = t; }, cooldownSec);
  } else {
    const btn = document.getElementById('emailVerifyResendBtn');
    if (btn) { btn.disabled = false; btn.textContent = 'Отправить код повторно'; }
  }
  setTimeout(() => inp?.focus(), 60);
}

export function closeEmailVerifyModal() {
  document.getElementById('emailVerifyModal')?.classList.add('hidden');
  if (_emailVerifyTimer) { clearTimeout(_emailVerifyTimer); _emailVerifyTimer = null; }
}

export async function startVerifyCurrentEmail(btnEl) {
  return withOperationLock('email_verify_send_cur', btnEl, async () => {
    if (!isBackendApiConfigured()) {
      return showToast('Почтовый сервер ещё не подключён в настройках сайта.', 'error');
    }
    const res = await apiPostAuthenticated('/account/email/send-code', {});
    if (!res.ok || !res.data?.ok) {
      return showToast(res.data?.error || 'Не удалось отправить код.', 'error');
    }
    if (res.data.alreadyVerified) {
      showToast('Ваша почта уже подтверждена!', 'success');
      await renderAccountEmailSecurityCard();
      return;
    }
    _emailVerifyContext = { email: '', currentPassword: '', maskedEmail: res.data.maskedEmail || '' };
    openEmailVerifyModal(res.data.maskedEmail || '', res.data.cooldownSec || 60);
    showToast('Код подтверждения отправлен на вашу почту!', 'success');
  });
}

export async function resendEmailVerifyCode(btnEl) {
  return withOperationLock('email_verify_resend', btnEl, async () => {
    const payload = {};
    if (_emailVerifyContext.email) payload.email = _emailVerifyContext.email;
    if (_emailVerifyContext.currentPassword) payload.currentPassword = _emailVerifyContext.currentPassword;
    const res = await apiPostAuthenticated('/account/email/send-code', payload);
    if (!res.ok || !res.data?.ok) {
      setModalBoxMessage('emailVerifyStatusMsg', res.data?.error || 'Не удалось отправить код повторно.', true);
      if (res.data?.retryAfterSec) {
        if (_emailVerifyTimer) clearTimeout(_emailVerifyTimer);
        startResendCountdown('emailVerifyResendBtn', (t) => { _emailVerifyTimer = t; }, res.data.retryAfterSec);
      }
      return;
    }
    setModalBoxMessage('emailVerifyStatusMsg', 'Новый 6-значный код отправлен на вашу почту!', false);
    if (_emailVerifyTimer) clearTimeout(_emailVerifyTimer);
    startResendCountdown('emailVerifyResendBtn', (t) => { _emailVerifyTimer = t; }, res.data.cooldownSec || 60);
  });
}

export async function submitEmailVerifyCode(btnEl) {
  return withOperationLock('email_verify_submit', btnEl, async () => {
    const code = (document.getElementById('emailVerifyCodeInput')?.value || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(code)) {
      return setModalBoxMessage('emailVerifyStatusMsg', 'Введите 6 цифр из письма.', true);
    }
    const res = await apiPostAuthenticated('/account/email/verify-code', { code });
    if (!res.ok || !res.data?.ok) {
      return setModalBoxMessage('emailVerifyStatusMsg', res.data?.error || 'Неверный или просроченный код.', true);
    }
    closeEmailVerifyModal();
    showToast('Электронная почта успешно подтверждена!', 'success');
    await renderAccountEmailSecurityCard();
    await checkAndShowEmailReminderBanner();
  });
}

let _pwResetState = { email: '', resetToken: '' };
let _pwResetTimer = null;

function showPwResetStep(stepNum) {
  ['pwResetStep1', 'pwResetStep2', 'pwResetStep3'].forEach((id, idx) => {
    const n = idx + 1;
    document.getElementById(id)?.classList.toggle('hidden', n !== stepNum);
    const badge = document.getElementById(`pwStepBadge${n}`);
    if (badge) {
      if (n === stepNum) {
        badge.className = 'rounded-xl py-1.5 px-2 text-[10px] font-bold border border-bank-gold/70 bg-bank-gold/20 text-bank-gold transition-all';
      } else if (n < stepNum) {
        badge.className = 'rounded-xl py-1.5 px-2 text-[10px] font-bold border border-emerald-400/50 bg-emerald-500/20 text-emerald-300 transition-all';
      } else {
        badge.className = 'rounded-xl py-1.5 px-2 text-[10px] font-bold border border-bank-border bg-bank-darkest/60 text-emerald-400/60 transition-all';
      }
    }
  });
}

export function openPasswordResetModal() {
  if (!isBackendApiConfigured()) {
    return showToast('Восстановление пароля доступно после подключения почтового сервера.', 'error');
  }
  _pwResetState = { email: '', resetToken: '' };
  if (_pwResetTimer) { clearTimeout(_pwResetTimer); _pwResetTimer = null; }
  ['pwResetEmailInput', 'pwResetCodeInput', 'pwResetNewPassInput', 'pwResetConfirmPassInput'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  setModalBoxMessage('pwResetStatusMsg', '', false);
  showPwResetStep(1);
  document.getElementById('passwordResetModal')?.classList.remove('hidden');
  setTimeout(() => document.getElementById('pwResetEmailInput')?.focus(), 60);
}

export function closePasswordResetModal() {
  document.getElementById('passwordResetModal')?.classList.add('hidden');
  if (_pwResetTimer) { clearTimeout(_pwResetTimer); _pwResetTimer = null; }
}

export function resetPasswordModalBackToStep1() {
  setModalBoxMessage('pwResetStatusMsg', '', false);
  showPwResetStep(1);
}

export function updateResetPasswordStrength() {
  const pass = document.getElementById('pwResetNewPassInput')?.value || '';
  const lbl = document.getElementById('pwResetStrengthLabel');
  if (!lbl) return;
  if (!pass) {
    lbl.innerText = 'Рекомендуется использовать буквы и цифры';
    lbl.className = 'text-[10px] text-emerald-400/70 mt-1';
    return;
  }
  const res = evaluatePasswordStrength(pass, '');
  lbl.innerText = `Надёжность: ${res.label}`;
  lbl.className = `text-[10px] font-semibold mt-1 ${res.valid ? 'text-emerald-400' : 'text-rose-400'}`;
}

export async function submitPasswordResetRequest(btnEl) {
  return withOperationLock('pw_reset_req', btnEl, async () => {
    const rawEmail = (document.getElementById('pwResetEmailInput')?.value || '').trim();
    const check = normalizeAndValidateEmailClient(rawEmail);
    if (!check.ok) return setModalBoxMessage('pwResetStatusMsg', check.error, true);

    const res = await apiPostAuthenticated('/auth/password-reset/request', { email: check.email });
    if (!res.ok || !res.data?.ok) {
      return setModalBoxMessage('pwResetStatusMsg', res.data?.error || 'Не удалось отправить запрос.', true);
    }
    _pwResetState.email = check.email;
    const disp = document.getElementById('pwResetEmailDisplay');
    if (disp) disp.textContent = maskEmailClient(check.email);
    setModalBoxMessage('pwResetStatusMsg', res.data.message || 'Код отправлен на указанную почту.', false);
    showPwResetStep(2);
    if (_pwResetTimer) clearTimeout(_pwResetTimer);
    startResendCountdown('pwResetResendBtn', (t) => { _pwResetTimer = t; }, res.data.cooldownSec || 60);
    setTimeout(() => document.getElementById('pwResetCodeInput')?.focus(), 60);
  });
}

export async function resendPasswordResetCode(btnEl) {
  return withOperationLock('pw_reset_resend', btnEl, async () => {
    if (!_pwResetState.email) return showPwResetStep(1);
    const res = await apiPostAuthenticated('/auth/password-reset/request', { email: _pwResetState.email });
    if (!res.ok || !res.data?.ok) {
      setModalBoxMessage('pwResetStatusMsg', res.data?.error || 'Не удалось отправить код повторно.', true);
      if (res.data?.retryAfterSec) {
        if (_pwResetTimer) clearTimeout(_pwResetTimer);
        startResendCountdown('pwResetResendBtn', (t) => { _pwResetTimer = t; }, res.data.retryAfterSec);
      }
      return;
    }
    setModalBoxMessage('pwResetStatusMsg', 'Новый код восстановления отправлен.', false);
    if (_pwResetTimer) clearTimeout(_pwResetTimer);
    startResendCountdown('pwResetResendBtn', (t) => { _pwResetTimer = t; }, res.data.cooldownSec || 60);
  });
}

export async function submitPasswordResetVerify(btnEl) {
  return withOperationLock('pw_reset_ver', btnEl, async () => {
    const code = (document.getElementById('pwResetCodeInput')?.value || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(code)) {
      return setModalBoxMessage('pwResetStatusMsg', 'Введите 6 цифр из письма.', true);
    }
    const res = await apiPostAuthenticated('/auth/password-reset/verify', {
      email: _pwResetState.email,
      code
    });
    if (!res.ok || !res.data?.ok || !res.data?.resetToken) {
      return setModalBoxMessage('pwResetStatusMsg', res.data?.error || 'Неверный или просроченный код.', true);
    }
    _pwResetState.resetToken = res.data.resetToken;
    setModalBoxMessage('pwResetStatusMsg', '', false);
    showPwResetStep(3);
    setTimeout(() => document.getElementById('pwResetNewPassInput')?.focus(), 60);
  });
}

export async function submitPasswordResetConfirm(btnEl) {
  return withOperationLock('pw_reset_conf', btnEl, async () => {
    const newPassword = document.getElementById('pwResetNewPassInput')?.value || '';
    const confirmPassword = document.getElementById('pwResetConfirmPassInput')?.value || '';
    if (newPassword.length < 6) {
      return setModalBoxMessage('pwResetStatusMsg', 'Пароль должен содержать минимум 6 символов.', true);
    }
    if (newPassword !== confirmPassword) {
      return setModalBoxMessage('pwResetStatusMsg', 'Пароли не совпадают.', true);
    }
    const res = await apiPostAuthenticated('/auth/password-reset/confirm', {
      email: _pwResetState.email,
      resetToken: _pwResetState.resetToken,
      newPassword
    });
    if (!res.ok || !res.data?.ok) {
      return setModalBoxMessage('pwResetStatusMsg', res.data?.error || 'Не удалось сохранить новый пароль.', true);
    }
    closePasswordResetModal();
    setAuthMode('login');
    if (res.data.username) {
      const userInp = document.getElementById('inputUsername');
      if (userInp) userInp.value = res.data.username;
    }
    showToast(res.data.message || 'Пароль успешно изменён! Войдите с новым паролем.', 'success');
  });
}

export function setAuthMode(m) {
  state.authMode = m;
  document.getElementById('authTabLogin').className = m === 'login' ? 'tap-btn flex-1 pb-2 text-xs sm:text-sm font-semibold border-b-2 border-bank-gold text-bank-gold' : 'tap-btn flex-1 pb-2 text-xs sm:text-sm font-semibold border-b-2 border-transparent text-emerald-400/60';
  document.getElementById('authTabRegister').className = m === 'register' ? 'tap-btn flex-1 pb-2 text-xs sm:text-sm font-semibold border-b-2 border-bank-gold text-bank-gold' : 'tap-btn flex-1 pb-2 text-xs sm:text-sm font-semibold border-b-2 border-transparent text-emerald-400/60';
  const startBal = Number(appData.settings?.economy?.startBalance ?? 50);
  document.getElementById('authSubmitBtn').innerText = m === 'login' ? 'Войти в Личный Кабинет' : `Создать счёт (+${startBal} ฿)`;
  document.getElementById('authPassStrengthBox')?.classList.toggle('hidden', m !== 'register');
  const emailGroup = document.getElementById('authEmailGroup');
  const emailInput = document.getElementById('inputEmail');
  if (emailGroup) emailGroup.classList.toggle('hidden', m !== 'register');
  if (emailInput) {
    emailInput.required = (m === 'register');
    if (m !== 'register') emailInput.value = '';
  }
  document.getElementById('authForgotPasswordWrap')?.classList.toggle('hidden', m !== 'login');
  refreshAuthTurnstileVisibility(false);
}

export function updateAuthPasswordStrength() {
  const box = document.getElementById('authPassStrengthBox');
  if (!box || state.authMode !== 'register') return;
  const pass = document.getElementById('inputPassword').value;
  const user = document.getElementById('inputUsername').value;
  const res = evaluatePasswordStrength(pass, user);
  const bar = document.getElementById('authPassStrengthBar');
  const txt = document.getElementById('authPassStrengthText');
  if (bar) { bar.style.width = `${res.score}%`; bar.className = `h-full transition-all duration-300 ${res.color}`; }
  if (txt) txt.innerText = res.label;
}

export function updateSettingsPasswordStrength(source = 'modal') {
  const isPage = source === 'page';
  const pass = document.getElementById(isPage ? 'settingsPageNewPassword' : 'inputNewPassword')?.value || '';
  const lbl = document.getElementById(isPage ? 'settingsPagePassStrengthLabel' : 'settingsPassStrengthLabel');
  if (!lbl) return;
  if (!pass) { lbl.innerText = 'Рекомендуется использовать буквы и цифры'; lbl.className = 'text-[10px] text-emerald-400/70'; return; }
  const res = evaluatePasswordStrength(pass, state.currentUser || '');
  lbl.innerText = `Надёжность: ${res.label}`;
  lbl.className = `text-[10px] font-semibold ${res.valid ? 'text-emerald-400' : 'text-rose-400'}`;
}

const AUTH_RATE_LIMIT = { maxAttempts: 5, baseLockMs: 30000 };
function getRateLimitState(scopeKey) {
  try {
    const sessionValue = JSON.parse(sessionStorage.getItem(`mb_rl_${scopeKey}`) || '{"fails":0,"lockUntil":0}');
    const localValue = JSON.parse(localStorage.getItem(`mb_rl_${scopeKey}`) || '{"fails":0,"lockUntil":0}');
    return {
      fails: Math.max(Number(sessionValue.fails || 0), Number(localValue.fails || 0)),
      lockUntil: Math.max(Number(sessionValue.lockUntil || 0), Number(localValue.lockUntil || 0))
    };
  }
  catch (e) { return { fails: 0, lockUntil: 0 }; }
}
function checkRateLimitAllowed(scopeKey) {
  const st = getRateLimitState(scopeKey);
  const now = getServerTime();
  if (st.lockUntil && now < st.lockUntil) {
    const waitSec = Math.ceil((st.lockUntil - now) / 1000);
    showToast(`Защита от перебора: подождите ${waitSec} сек.`, 'error');
    return false;
  }
  return true;
}
function recordAuthFailure(scopeKey) {
  const st = getRateLimitState(scopeKey);
  st.fails = (st.fails || 0) + 1;
  if (st.fails >= AUTH_RATE_LIMIT.maxAttempts) {
    const multiplier = Math.min(8, Math.pow(2, st.fails - AUTH_RATE_LIMIT.maxAttempts));
    st.lockUntil = getServerTime() + AUTH_RATE_LIMIT.baseLockMs * multiplier;
  }
  try {
    sessionStorage.setItem(`mb_rl_${scopeKey}`, JSON.stringify(st));
    localStorage.setItem(`mb_rl_${scopeKey}`, JSON.stringify(st));
  } catch (e) {}
}
function resetAuthFailures(scopeKey) {
  try {
    sessionStorage.removeItem(`mb_rl_${scopeKey}`);
    localStorage.removeItem(`mb_rl_${scopeKey}`);
  } catch (e) {}
}

export async function processAuthForm(e) {
  e.preventDefault();
  state.isDemoMode = false;
  const btn = document.getElementById('authSubmitBtn');
  return withOperationLock('auth_submit', btn, async () => {
    const u = document.getElementById('inputUsername').value.trim(), p = document.getElementById('inputPassword').value;
    if (!u || !p) return showToast('Заполните логин и пароль!', 'error');
    if (u.length > MAX_LOGIN_LENGTH || !/^[\p{L}\p{N}_.-]+$/u.test(u)) return showToast('Некорректный логин!', 'error');
    const rateKey = `login_${normalizeLogin(u)}`;
    if (!checkRateLimitAllowed(rateKey)) return;

    const failState = getRateLimitState(rateKey);
    if (state.authMode === 'login' && failState.fails >= SECURITY_CONFIG.suspiciousFailThreshold) {
      await refreshAuthTurnstileVisibility(true);
    }
    const captchaCheck = await verifyTurnstileForAction(state.authMode);
    if (!captchaCheck.ok) return showToast(captchaCheck.error || 'Пройдите проверку CAPTCHA!', 'error');

    let regEmailNormalized = '';
    if (state.authMode === 'register') {
      const rawEmail = document.getElementById('inputEmail')?.value || '';
      const emailCheck = normalizeAndValidateEmailClient(rawEmail);
      if (!emailCheck.ok) return showToast(emailCheck.error, 'error');
      regEmailNormalized = emailCheck.email;
    }

    if (isBackendApiConfigured()) {
      const endpoint = state.authMode === 'login' ? '/auth/login' : '/auth/register';
      const payload = {
        username: u,
        password: p,
        deviceInfo: detectDeviceInfo()
      };
      if (state.authMode === 'register') payload.email = regEmailNormalized;
      const apiRes = await apiPostAuthenticated(endpoint, payload);
      if (!apiRes.ok || !apiRes.data?.ok) {
        recordAuthFailure(rateKey);
        return showToast(apiRes.data?.error || 'Ошибка авторизации на сервере!', 'error');
      }
      resetAuthFailures(rateKey);
      if (apiRes.data.customToken && SECURITY_CONFIG.firebaseExtraConfig?.apiKey && typeof firebase !== 'undefined' && firebase.auth) {
        try {
          await firebase.auth().signInWithCustomToken(apiRes.data.customToken);
        } catch (authErr) {
          console.warn('[Auth] Firebase Web Auth token skipped (using server session headers):', authErr?.code || authErr?.message);
        }
      }
      state.currentUser = apiRes.data.username || u;
      localStorage.setItem('mirobyte_active_user', state.currentUser);
      document.getElementById('authReturnToPrevAccountBtn')?.classList.add('hidden');
      await createDeviceSessionOnAuth(state.currentUser, {
        isRegistration: state.authMode === 'register',
        backendSession: {
          sessionId: apiRes.data.sessionId,
          sessionToken: apiRes.data.sessionToken
        }
      });
      subscribePrivateUserStreams();
      renderCurrentView();
      _emailReminderClosedForSession = false;
      checkAndShowEmailReminderBanner();
      const wasRegister = (state.authMode === 'register');
      showToast(wasRegister ? `Счёт @${state.currentUser} открыт!` : `Добро пожаловать, ${state.currentUser}!`, 'success');
      if (wasRegister && apiRes.data.emailVerificationSent) {
        _emailVerifyContext = { email: '', currentPassword: '', maskedEmail: apiRes.data.maskedEmail || maskEmailClient(regEmailNormalized) };
        openEmailVerifyModal(_emailVerifyContext.maskedEmail, 60);
      }
      return;
    }

    const existing = findUser(u);
    if (state.authMode === 'login') {
      if (!existing) {
        recordAuthFailure(rateKey);
        if (getRateLimitState(rateKey).fails >= SECURITY_CONFIG.suspiciousFailThreshold) refreshAuthTurnstileVisibility(true);
        return showToast('Гражданин не найден!', 'error');
      }
      if (existing.isBlocked && normalizeLogin(existing.username) !== OWNER_USERNAME) return showToast('Ваш счёт заблокирован (Долговая Тюрьма)!', 'error');
      const creds = await fetchUserCredentials(existing.username, existing);
      if (await verifyPasswordRecord(creds, p)) {
        resetAuthFailures(rateKey);
        if (creds._isLegacy || creds._isPlainLegacy || existing.passwordHash || existing.password) {
          try { await migrateUserCredentialsToSecureNode(existing.username, p); } catch (err) {}
        }
        state.currentUser = existing.username;
        localStorage.setItem('mirobyte_active_user', state.currentUser);
        document.getElementById('authReturnToPrevAccountBtn')?.classList.add('hidden');
        await createDeviceSessionOnAuth(state.currentUser, { isRegistration: false });
        renderCurrentView();
        _emailReminderClosedForSession = false;
        checkAndShowEmailReminderBanner();
        showToast(`Добро пожаловать, ${state.currentUser}!`, 'success');
      } else {
        recordAuthFailure(rateKey);
        if (getRateLimitState(rateKey).fails >= SECURITY_CONFIG.suspiciousFailThreshold) refreshAuthTurnstileVisibility(true);
        showToast('Неверный логин или пароль!', 'error');
      }
    } else {
      const regRateKey = 'register_device_limit';
      if (!checkRateLimitAllowed(regRateKey)) return;
      if (existing) return showToast('Логин уже занят!', 'error');
      const strength = evaluatePasswordStrength(p, u);
      if (!strength.valid) return showToast(strength.label, 'error');
      const key = normalizeLogin(u), isOwnerAcc = (key === OWNER_USERNAME.toLowerCase());
      const startBal = Number(appData.settings?.economy?.startBalance ?? 50);
      const now = getServerTime();
      const emailIdxKey = await emailToIndexKeyClient(regEmailNormalized);
      const emailReserve = await runTransaction(db.ref(`bankSecurity/emailIndex/${emailIdxKey}`), existingEmail => {
        if (existingEmail !== null && existingEmail !== undefined) return;
        return { userKey: key, reservedAt: now };
      });
      if (!emailReserve.committed) {
        return showToast('Эта электронная почта уже используется другим аккаунтом!', 'error');
      }
      const passwordRecord = await createPasswordRecord(p, serverTimestamp());
      const createResult = await runTransaction(db.ref(`bankData/users/${key}`), existingValue => {
        if (existingValue !== null) return;
        return {
          username: u, balance: isOwnerAcc ? 100000 : startBal, isAdmin: isOwnerAcc, isSuperAdmin: isOwnerAcc, isOwner: isOwnerAcc,
          registeredAt: new Date(now).toLocaleDateString('ru-RU'),
          customStatus: isOwnerAcc ? 'Создатель и Владелец Банка' : 'Полноправный гражданин',
          cardTheme: 'emerald', isBlocked: false, hiddenFromAll: false,
          hasEmail: true, privacy: { emailReminderDismissed: false },
          taxCycleStartMs: now, lastTaxBillMs: now, lastCarWearCheckMs: Date.now()
        };
      });
      if (!createResult.committed) {
        await db.ref(`bankSecurity/emailIndex/${emailIdxKey}`).remove().catch(() => {});
        return showToast('Логин уже занят!', 'error');
      }
      await Promise.all([
        db.ref(`bankSecurity/credentials/${key}`).set(passwordRecord),
        db.ref(`bankSecurity/userEmails/${key}`).set({
          email: regEmailNormalized,
          emailIdxKey,
          mxVerified: false,
          addedAt: now,
          updatedAt: now
        })
      ]);
      recordAuthFailure(regRateKey);
      state.currentUser = u;
      localStorage.setItem('mirobyte_active_user', state.currentUser);
      document.getElementById('authReturnToPrevAccountBtn')?.classList.add('hidden');
      await createDeviceSessionOnAuth(state.currentUser, { isRegistration: true });
      renderCurrentView();
      showToast(`Счёт открыт (+${startBal} ฿)!`, 'success');
    }
  });
}

export async function executeTransfer(e) {
  e.preventDefault();
  const btn = document.getElementById('transferSubmitBtn');
  return withOperationLock('transfer_execute', btn, async () => {
    const to = document.getElementById('transferTarget').value.trim();
    const amt = parseStrictPositiveInt(document.getElementById('transferAmount').value);
    const comment = document.getElementById('transferComment').value.trim().slice(0, MAX_COMMENT_LENGTH);
    const isProxy = document.getElementById('proxyTransferCheck').checked;
    if (amt === null) return showToast('Введите корректную целую сумму!', 'error');
    const recipient = findUser(to);
    if (!recipient) return showToast('Получатель не найден!', 'error');
    let sender = findUser(state.currentUser);
    if (!sender) return;

    if (isProxy) {
      const pLog = document.getElementById('proxySenderLogin').value.trim(), pPass = document.getElementById('proxySenderPassword').value;
      const pUser = findUser(pLog);
      if (!pUser) return showToast('Плательщик не найден!', 'error');
      const creds = await fetchUserCredentials(pUser.username, pUser);
      if (!(await verifyPasswordRecord(creds, pPass))) return showToast('Неверный пароль плательщика!', 'error');
      sender = pUser;
    }

    if (sender.isBlocked || recipient.isBlocked) return showToast('Счёт заблокирован!', 'error');
    if (normalizeLogin(sender.username) === normalizeLogin(recipient.username)) return showToast('Нельзя перевести самому себе!', 'error');

    const opId = newOperationId('TX');
    if (isBackendApiConfigured() && !isProxy) {
      const apiRes = await apiPostAuthenticated('/economy/transfer', {
        to: recipient.username,
        amount: amt,
        comment: comment || 'Перевод средств',
        idempotencyKey: opId
      }, { 'Idempotency-Key': opId });
      if (!apiRes.ok || !apiRes.data?.ok) {
        return showToast(apiRes.data?.error || 'Ошибка серверного перевода!', 'error');
      }
      saveRecentRecipient(recipient.username);
      showToast(`Переведено ${formatBaity(amt)} → @${recipient.username}!`, 'success');
      document.getElementById('transferAmount').value = '';
      document.getElementById('transferComment').value = '';
      return;
    }

    if (!await atomicBalanceChange(sender.username, -amt, { requireFunds: true, operationId: `${opId}_DEBIT` })) return showToast('Недостаточно Байти!', 'error');
    await atomicBalanceChange(recipient.username, amt, { operationId: `${opId}_CREDIT` });

    await recordPlayerFinancialStat(sender.username, 'expense', 'transfersOut', amt);
    await recordPlayerFinancialStat(recipient.username, 'income', 'transfersIn', amt);

    saveRecentRecipient(recipient.username);
    const now = getServerTime();
    const tx = { id: opId, from: sender.username, to: recipient.username, amount: amt, comment: comment || 'Перевод средств', timestamp: new Date(now).toLocaleString('ru-RU'), timestampMs: serverTimestamp() };
    await db.ref(`bankData/transactions/${tx.id}`).set(tx);
    addSystemMessage(recipient.username, 'Поступление перевода', `Вам поступил перевод +${formatBaity(amt)} от @${sender.username}. ${tx.comment}`);
    showToast(`Переведено ${formatBaity(amt)} → @${recipient.username}!`, 'success');
    document.getElementById('transferAmount').value = ''; document.getElementById('transferComment').value = '';
  });
}

export function calculateMailCost() {
  const len = (document.getElementById('mailText')?.value || '').length;
  document.getElementById('charCountLabel').innerText = `${len} симв.`;
  const btn = document.getElementById('submitMailBtn'), badge = document.getElementById('calculatedCostBadge');
  if (len < 10) { badge.innerText = 'Минимум 10 симв.'; btn.disabled = true; return 0; }
  if (len <= 100) { badge.innerText = '1 Байти (฿)'; btn.disabled = false; return 1; }
  badge.innerText = '10 Байти (฿)'; btn.disabled = false; return 10;
}

export async function sendMailMessage(e) {
  e.preventDefault();
  const btn = document.getElementById('submitMailBtn');
  return withOperationLock('send_mail_op', btn, async () => {
    const to = (document.getElementById('mailRecipient').value || state.activeTelegraphPeer || '').trim();
    let txt = document.getElementById('mailText').value.trim();
    if (userPrefs.autoOldRus && !txt.startsWith('📜')) txt = transformToModernOldRussian(txt, to, 'boyar');
    const cost = calculateMailCost();
    if (cost <= 0) return;
    const recipient = findUser(to), sender = findUser(state.currentUser);
    if (!sender || sender.isBlocked || !recipient || (sender.balance || 0) < cost) return showToast('Проверьте получателя и баланс!', 'error');

    const mailId = newOperationId('MAIL');
    if (!await atomicBalanceChange(sender.username, -cost, { requireFunds: true, operationId: mailId })) return;
    await addTreasuryTaxOrProfit(cost);
    saveRecentRecipient(recipient.username);
    const now = getServerTime();
    await db.ref(`bankData/mailBox/${mailId}`).set({
      id: mailId, from: sender.username, to: recipient.username, text: txt, cost,
      timestamp: new Date(now).toLocaleString('ru-RU'),
      createdAtMs: now,
      timestampMs: now
    });
    incrementDailyQuestProgress(sender.username, 'polygon');
    addSystemMessage(recipient.username, 'Новая телеграмма', `Вам пришла депеша от @${sender.username}.`);
    showToast(`Телеграмма отправлена @${recipient.username}!`, 'success');
    state.activeTelegraphPeer = recipient.username;
    state.mailFilter = 'dialog';
    document.getElementById('mailText').value = '';
    calculateMailCost();
    renderMailView();
  });
}

export async function executeStateFine(e) {
  e.preventDefault();
  const btn = document.getElementById('fineSubmitBtn');
  return withOperationLock('state_fine_op', btn, async () => {
    if (!guardAdminAction(false)) return;
    const target = document.getElementById('fineTargetUser').value.trim();
    const amt = parseStrictPositiveInt(document.getElementById('fineAmount').value);
    const reason = document.getElementById('fineReason').value.trim();
    const user = findUser(target);
    if (!user || amt === null) return showToast('Проверьте логин и целую сумму штрафа!', 'error');

    const curBal = Math.max(0, Number(user.balance || 0));
    const actualFine = Math.min(curBal, amt);
    const unpaidDebt = Math.max(0, amt - actualFine);
    const txId = newOperationId('FINE');

    if (actualFine > 0) {
      await atomicBalanceChange(user.username, -actualFine, { requireFunds: true, operationId: txId });
      await addTreasuryTaxOrProfit(actualFine);
      await db.ref(`bankData/transactions/${txId}`).set({
        id: txId, from: user.username, to: 'КАЗНА БАНКА МИРОБАЙТ', amount: actualFine,
        comment: `Штраф: ${reason}`, timestamp: new Date(getServerTime()).toLocaleString('ru-RU'), timestampMs: serverTimestamp()
      });
    }

    if (unpaidDebt > 0) {
      const loanId = newOperationId('FINELOAN');
      const totalWithPenalty = Math.round(unpaidDebt * 1.05);
      await db.ref(`bankData/loans/${loanId}`).set({
        id: loanId, borrower: user.username, principal: unpaidDebt, interestPct: 5, totalRepay: totalWithPenalty,
        remainingAmount: totalWithPenalty, installmentsTotal: 4, installmentsPaid: 0, isInstallmentTaxNote: true,
        dueAtMs: getServerTime() + TAX_DECLARATION_PERIOD_MS,
        reason: `⚖️ Гос. долговая расписка по штрафу (${reason})`, issuedBy: state.currentUser,
        createdAt: new Date(getServerTime()).toLocaleString('ru-RU'), createdAtMs: getServerTime(), status: 'active'
      });
      addSystemMessage(user.username, '🚨 Взыскание Штрафа и Расписка!', `Списано ${formatBaity(actualFine)}, а на остаток оформлена Долговая Расписка (${formatBaity(totalWithPenalty)}) на 72 часа.`);
      showToast(`Списано ${formatBaity(actualFine)} + оформлена расписка ${formatBaity(totalWithPenalty)} на @${user.username}!`, 'info');
    } else {
      addSystemMessage(user.username, '⚖️ Взыскан Государственный Штраф', `С вашего счёта взыскан штраф ${formatBaity(actualFine)} (${reason}).`);
      showToast(`Штраф ${formatBaity(actualFine)} полностью взыскан с @${user.username}!`, 'info');
    }
    document.getElementById('fineAmount').value = '';
    document.getElementById('fineReason').value = '';
  });
}

export function processAssignStatus(e) {
  e.preventDefault();
  const btn = document.getElementById('statusAssignSubmitBtn');
  return withOperationLock('assign_status_op', btn, async () => {
    if (!guardAdminAction(false)) return;
    const target = document.getElementById('statusTargetUser').value.trim(), st = document.getElementById('statusNewValue').value.trim();
    const user = findUser(target);
    if (!user || !st) return showToast('Гражданин не найден!', 'error');
    await db.ref(`bankData/users/${normalizeLogin(user.username)}/customStatus`).set(st);
    showToast(`Титул @${user.username} обновлён: «${st}»!`, 'success');
    document.getElementById('statusTargetUser').value = ''; document.getElementById('statusNewValue').value = '';
  });
}

export function openBanknoteManagerModal() {
  if (!guardAdminAction(false)) return;
  document.getElementById('banknoteManagerModal').classList.remove('hidden');
  document.getElementById('banknoteManagerModal').classList.add('flex');
}
export function closeBanknoteManagerModal() {
  document.getElementById('banknoteManagerModal').classList.add('hidden');
  document.getElementById('banknoteManagerModal').classList.remove('flex');
}
export function handleSaveBanknoteImage() {
  if (!guardAdminAction(false)) return;
  const denom = document.getElementById('bmDenomSelect').value;
  const file = document.getElementById('bmFileInput')?.files?.[0];
  if (!file) return showToast('Выберите файл купюры!', 'error');
  if (!validateImageUploadFile(file)) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.getElementById('banknoteCanvas');
      let w = img.width, h = img.height;
      if (w > 720) { h = Math.round((h * 720) / w); w = 720; }
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      db.ref(`bankData/banknoteImages/${denom}`).set(dataUrl).then(() => {
        closeBanknoteManagerModal();
        showToast(`Дизайн купюры ${denom} ฿ сохранён!`, 'success');
      });
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

export function handleSaveBankEmblem() {
  if (!guardAdminAction(false)) return;
  const file = document.getElementById('bankEmblemFileInput')?.files?.[0];
  if (!file) return showToast('Выберите файл герба!', 'error');
  if (!validateImageUploadFile(file)) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.getElementById('emblemCanvas'); canvas.width = 192; canvas.height = 192;
      const sSize = Math.min(img.width, img.height);
      canvas.getContext('2d').drawImage(img, (img.width - sSize) / 2, (img.height - sSize) / 2, sSize, sSize, 0, 0, 192, 192);
      const compressed = canvas.toDataURL('image/png');
      Promise.all([
        db.ref('bankData/bankEmblemImage').set(compressed),
        db.ref('bankData/settings/appIcon').set(compressed),
        db.ref('settings/appIcon').set(compressed)
      ]).then(() => {
        applyDynamicSiteIconAndManifest(compressed);
        showToast('Герб Банка и динамическая иконка сайта обновлены!', 'success');
      });
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

export function handleResetBankEmblem() {
  if (!guardAdminAction(false)) return;
  Promise.all([
    db.ref('bankData/bankEmblemImage').set(null),
    db.ref('bankData/settings/appIcon').set(null),
    db.ref('settings/appIcon').set(null)
  ]).then(() => {
    applyDynamicSiteIconAndManifest(null);
    showToast('Эмблема и иконка сброшены на ฿!', 'info');
  });
}

export function openSettingsModal() {
  if (guardDemoReadOnly()) return;
  if (!state.currentUser) return;
  navigateRoute('/settings');
  return;
  const u = findUser(state.currentUser);
  const prev = document.getElementById('settingsAvatarPreview');
  const cornerBadge = document.getElementById('settingsAvatarCornerEmoji');
  if (prev && u) {
    prev.className = `w-11 h-11 rounded-xl ${getAvatarFrameClass(u.avatarFrame)} overflow-hidden bg-black flex items-center justify-center`;
    prev.innerHTML = sanitizeImageUrl(u.avatar) ? `<img src="${escapeHtml(sanitizeImageUrl(u.avatar))}" class="w-full h-full object-cover">` : `<i class="fa-solid fa-user text-bank-gold"></i>`;
    const emoji = getAvatarFrameCornerEmoji(u.avatarFrame);
    if (cornerBadge) {
      if (emoji) { cornerBadge.innerText = emoji; cornerBadge.classList.remove('hidden'); }
      else cornerBadge.classList.add('hidden');
    }
  }
  const cUnits = document.getElementById('prefAutoConvertUnits');
  const c1 = document.getElementById('prefAutoOldRus');
  const c2 = document.getElementById('prefShowXYGrid');
  if (cUnits) cUnits.checked = !!userPrefs.autoConvertUnits;
  if (c1) c1.checked = !!userPrefs.autoOldRus;
  if (c2) c2.checked = userPrefs.showXYGrid !== false;

  document.getElementById('settingsModal').classList.remove('hidden');
  document.getElementById('settingsModal').classList.add('flex');
}

export function closeSettingsModal() {
  document.getElementById('settingsModal').classList.add('hidden');
  document.getElementById('settingsModal').classList.remove('flex');
}

export function saveUserLocalPrefs() {
  if (guardDemoReadOnly()) return;
  userPrefs.autoConvertUnits = !!document.getElementById('prefAutoConvertUnits')?.checked;
  userPrefs.autoOldRus = !!document.getElementById('prefAutoOldRus')?.checked;
  userPrefs.showXYGrid = !!document.getElementById('prefShowXYGrid')?.checked;
  localStorage.setItem('mb_pref_auto_convert_units', String(userPrefs.autoConvertUnits));
  localStorage.setItem('mb_pref_auto_oldrus', String(userPrefs.autoOldRus));
  localStorage.setItem('mb_pref_xy_grid', String(userPrefs.showXYGrid));
  requestRender();
  showToast('Настройки сохранены!', 'info');
}

export function triggerAvatarSelect() {
  if (guardDemoReadOnly()) return;
  document.getElementById('avatarFileInput')?.click();
}

export function handleAvatarSelected(e) {
  if (guardDemoReadOnly()) return;
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file || !state.currentUser) return;
  if (!validateImageUploadFile(file)) return;

  const reader = new FileReader();
  reader.onload = function(evt) {
    const img = new Image();
    img.onload = function() {
      const canvas = document.getElementById('avatarCanvas');
      const size = 180;
      canvas.width = size; canvas.height = size;
      const minSide = Math.min(img.width, img.height);
      canvas.getContext('2d').drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, size, size);
      const compressed = canvas.toDataURL('image/jpeg', 0.85);
      db.ref(`bankData/users/${normalizeLogin(state.currentUser)}/avatar`).set(compressed).then(() => {
        const safeImg = `<img src="${escapeHtml(sanitizeImageUrl(compressed))}" class="w-full h-full object-cover">`;
        const prev = document.getElementById('settingsAvatarPreview');
        if (prev) prev.innerHTML = safeImg;
        const pagePrev = document.getElementById('settingsPageAvatarPreview');
        if (pagePrev) pagePrev.innerHTML = safeImg;
        renderMobileDrawerContent();
        showToast('Аватар обновлён!', 'success');
      });
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

export async function processChangeNickname(e, btnEl = null, source = 'modal') {
  if (e) e.preventDefault();
  return withOperationLock('change_nick_op', btnEl, async () => {
    if (guardDemoReadOnly()) return;
    if (!state.currentUser) return;
    const isPage = source === 'page';
    const nickEl = document.getElementById(isPage ? 'settingsPageNewNickname' : 'inputNewNickname') || document.getElementById('inputNewNickname');
    const passEl = document.getElementById(isPage ? 'settingsPageNickConfirmPassword' : 'inputNickConfirmPassword') || document.getElementById('inputNickConfirmPassword');
    const newNick = (nickEl?.value || '').trim();
    const pass = passEl?.value || '';
    if (!newNick || !pass) return showToast('Заполните новый логин и пароль!', 'error');
    if (newNick.length > MAX_LOGIN_LENGTH || !/^[\p{L}\p{N}_.-]+$/u.test(newNick)) return showToast('Некорректный формат имени!', 'error');
    if (normalizeLogin(state.currentUser) === OWNER_USERNAME) return showToast('Логин Создателя и Владельца Банка (Iosif) неизменен!', 'error');
    if (findUser(newNick)) return showToast('Этот логин уже занят!', 'error');

    const u = findUser(state.currentUser);
    if (!u || (u.balance || 0) < 150) return showToast('Для смены никнейма требуется 150 ฿!', 'error');

    const oldKey = normalizeLogin(u.username), newKey = normalizeLogin(newNick);
    if (isBackendApiConfigured()) {
      const apiRes = await apiPostAuthenticated('/account/change-nickname', {
        newNickname: newNick,
        password: pass
      });
      if (!apiRes.ok || !apiRes.data?.ok) {
        return showToast(apiRes.data?.error || 'Ошибка смены никнейма на сервере!', 'error');
      }
      if (apiRes.data.customToken && typeof firebase !== 'undefined' && firebase.auth) {
        try { await firebase.auth().signInWithCustomToken(apiRes.data.customToken); } catch (e) {}
      }
      const prevName = u.username;
      state.currentUser = apiRes.data.username || newNick;
      localStorage.setItem('mirobyte_active_user', state.currentUser);
      updateSavedAccountUsername(prevName, state.currentUser);
      if (nickEl) nickEl.value = '';
      if (passEl) passEl.value = '';
      closeSettingsModal();
      subscribePrivateUserStreams();
      renderCurrentView();
      showToast(`Ваш никнейм изменён на @${state.currentUser}!`, 'success');
      return;
    }

    const creds = await fetchUserCredentials(u.username, u);
    if (!(await verifyPasswordRecord(creds, pass))) return showToast('Неверный текущий пароль!', 'error');

    const opId = newOperationId('NICK');
    if (!await atomicBalanceChange(u.username, -150, { requireFunds: true, operationId: opId })) return;
    await addTreasuryTaxOrProfit(150);

    const updatedUser = { ...u, username: newNick, balance: Math.max(0, (u.balance || 150) - 150) };
    await db.ref(`bankSecurity/credentials/${newKey}`).set(creds);
    await db.ref(`bankData/users/${newKey}`).set(updatedUser);
    await db.ref(`bankData/users/${oldKey}`).remove();
    await db.ref(`bankSecurity/credentials/${oldKey}`).remove();

    const prevName = u.username;
    state.currentUser = newNick;
    localStorage.setItem('mirobyte_active_user', state.currentUser);
    updateSavedAccountUsername(prevName, newNick);
    if (nickEl) nickEl.value = '';
    if (passEl) passEl.value = '';
    closeSettingsModal();
    renderCurrentView();
    showToast(`Ваш никнейм изменён на @${newNick}!`, 'success');
  });
}

export async function processPasswordChange(e, btnEl = null, source = 'modal') {
  if (e) e.preventDefault();
  return withOperationLock('change_pass_op', btnEl, async () => {
    if (guardDemoReadOnly()) return;
    if (!state.currentUser) return;
    const isPage = source === 'page';
    const oldEl = document.getElementById(isPage ? 'settingsPageOldPassword' : 'inputOldPassword') || document.getElementById('inputOldPassword');
    const newEl = document.getElementById(isPage ? 'settingsPageNewPassword' : 'inputNewPassword') || document.getElementById('inputNewPassword');
    const oldPass = oldEl?.value || '', newPass = newEl?.value || '';
    if (!oldPass || !newPass) return showToast('Введите текущий и новый пароль!', 'error');
    const strength = evaluatePasswordStrength(newPass, state.currentUser);
    if (!strength.valid) return showToast(strength.label, 'error');
    const revokeOthers = document.getElementById('settingsRevokeOthersOnPassChange')?.checked !== false;
    if (isBackendApiConfigured()) {
      const localSess = getActiveLocalSession();
      const apiRes = await apiPostAuthenticated('/auth/change-password', {
        currentPassword: oldPass,
        newPassword: newPass,
        revokeOthers,
        callerSessionId: localSess?.sessionId || ''
      });
      if (!apiRes.ok || !apiRes.data?.ok) {
        return showToast(apiRes.data?.error || 'Ошибка смены пароля на сервере!', 'error');
      }
      if (oldEl) oldEl.value = '';
      if (newEl) newEl.value = '';
      updateSettingsPasswordStrength(source);
      showToast(revokeOthers ? 'Пароль обновлён! Остальные сессии отозваны.' : 'Пароль успешно обновлён!', 'success');
      return;
    }

    const u = findUser(state.currentUser);
    const creds = await fetchUserCredentials(state.currentUser, u);
    if (!(await verifyPasswordRecord(creds, oldPass))) return showToast('Текущий пароль введён неверно!', 'error');
    const newRecord = await createPasswordRecord(newPass, serverTimestamp());
    await db.ref(`bankSecurity/credentials/${normalizeLogin(state.currentUser)}`).set(newRecord);
    if (oldEl) oldEl.value = '';
    if (newEl) newEl.value = '';
    updateSettingsPasswordStrength(source);

    if (revokeOthers) {
      await revokeAllOtherSessions(true);
      showToast('Пароль обновлён! Остальные сессии на других устройствах отозваны.', 'success');
    } else {
      showToast('Пароль успешно обновлён!', 'success');
    }
  });
}

export function handleLogout(options = {}) {
  const prevUser = state.currentUser;
  if (!options.skipSessionRevoke && prevUser && !state.isDemoMode) {
    revokeCurrentSessionOnLogout(prevUser);
  }
  state.isDemoMode = false;
  state.currentUser = null;
  localStorage.removeItem('mirobyte_active_user');
  localStorage.removeItem('mirobyte_cached_profile');
  document.getElementById('demoModeActiveBanner')?.classList.add('hidden');
  document.getElementById('authReturnToPrevAccountBtn')?.classList.add('hidden');
  closeSettingsModal();
  closeMobileDrawer();
  navigateRoute('/');
  renderCurrentView();
  if (!options.silent) showToast('Вы вышли из личного кабинета.', 'info');
}

export function openMessagesModal() {
  if (typeof openNotificationCenterModal === 'function') {
    return openNotificationCenterModal();
  }
}

export function closeMessagesModal() {
  if (typeof closeNotificationCenterModal === 'function') {
    return closeNotificationCenterModal();
  }
  document.getElementById('messagesModal')?.classList.add('hidden');
  document.getElementById('messagesModal')?.classList.remove('flex');
}

export function clearUserMessages() {
  if (guardDemoReadOnly() || !state.currentUser) return;
  const low = state.currentUser.toLowerCase(), updates = {};
  (appData.messages || []).forEach(m => { if (m.to && m.to.toLowerCase() === low && m._dbKey) updates[`bankData/messages/${m._dbKey}`] = null; });
  db.ref().update(updates).then(() => { closeMessagesModal(); showToast('Уведомления очищены!', 'info'); });
}

export function openStatsModal() {
  if (!state.currentUser) return;
  const u = findUser(state.currentUser);
  if (!u) return;
  document.getElementById('statsModal').classList.remove('hidden');
  document.getElementById('statsModal').classList.add('flex');
  setTimeout(() => drawBalanceHistoryChart(u), 30);
}

export function closeStatsModal() {
  document.getElementById('statsModal').classList.add('hidden');
  document.getElementById('statsModal').classList.remove('flex');
}

export function toggleProxySection() {
  const chk = document.getElementById('proxyTransferCheck'), box = document.getElementById('proxyFieldsContainer');
  if (box && chk) box.classList.toggle('hidden', !chk.checked);
}

export function togglePassVisibility(inputId, iconId) {
  const inp = document.getElementById(inputId), icon = document.getElementById(iconId);
  if (!inp) return;
  inp.type = inp.type === 'password' ? 'text' : 'password';
  if (icon) icon.className = inp.type === 'password' ? 'fa-solid fa-eye text-xs' : 'fa-solid fa-eye-slash text-xs';
}

// -------------------------------------------------------------------------
// 13. ГИДРАТАЦИЯ КЭША, СЛУШАТЕЛИ FIREBASE И ПРОБРОС В WINDOW
// -------------------------------------------------------------------------
async function hydrateFromMirobyteCache() {
  try {
    const [cachedUsers, cachedBanknotes, cachedCardDesigns, cachedEmblem, cachedMarketAssets, cachedMarketListings, cachedTxs, cachedSettings] = await Promise.all([
      MirobyteCache.get('users'), MirobyteCache.get('banknoteImages'), MirobyteCache.get('cardDesigns'),
      MirobyteCache.get('bankEmblemImage'), MirobyteCache.get('marketAssets'), MirobyteCache.get('marketListings'),
      MirobyteCache.get('transactions'), MirobyteCache.get('settings')
    ]);
    if (cachedUsers && typeof cachedUsers === 'object') appData.users = cachedUsers;
    if (cachedBanknotes && typeof cachedBanknotes === 'object') appData.banknoteImages = cachedBanknotes;
    if (cachedCardDesigns && typeof cachedCardDesigns === 'object') appData.cardDesigns = cachedCardDesigns;
    if (cachedEmblem) appData.bankEmblemImage = cachedEmblem;
    if (cachedMarketAssets && typeof cachedMarketAssets === 'object') appData.marketAssets = cachedMarketAssets;
    if (cachedMarketListings && typeof cachedMarketListings === 'object') appData.marketListings = cachedMarketListings;
    if (Array.isArray(cachedTxs)) appData.transactions = cachedTxs;
    if (cachedSettings && typeof cachedSettings === 'object') {
      appData.settings = {
        economy: { ...DEFAULT_SETTINGS.economy, ...(cachedSettings.economy || {}) },
        business: { ...DEFAULT_SETTINGS.business, ...(cachedSettings.business || {}), catalog: mergeBusinessCatalogWithDefaults(cachedSettings.business?.catalog) },
        casino: { ...DEFAULT_SETTINGS.casino, ...(cachedSettings.casino || {}) },
        shopPrices: cachedSettings.shopPrices || {},
        activeEvent: cachedSettings.activeEvent || null,
        appIcon: cachedSettings.appIcon || null
      };
    }
    renderBankEmblem();
    applyDynamicSiteIconAndManifest(appData.settings?.appIcon || appData.bankEmblemImage);
    renderBanknotes();
    renderGlobalActiveEventBanner();
    requestRender();
  } catch (e) {} finally {
    if (typeof window.dismissBootSplash === 'function') window.dismissBootSplash();
    setTimeout(() => checkAppVersionUpdate(), 2500);
  }
}

// Связываем Core и UI
const CoreExport = {
  db, state, appData, userPrefs,
  minesState: Object.freeze({
    get active() { return minesState.active; },
    get bet() { return minesState.bet; },
    get minesCount() { return minesState.minesCount; },
    get revealed() { return minesState.revealed; },
    get defusedMines() { return minesState.defusedMines; },
    get hasShield() { return minesState.hasShield; },
    get multiplier() { return minesState.multiplier; },
    get busy() { return minesState.busy; },
    get startedAtServerMs() { return minesState.startedAtServerMs; }
  }),
  MirobyteCache,
  getServerTime, serverTimestamp, findUser, createDemoGuestProfile,
  guardDemoReadOnly, isCurrentUserOwner, isCurrentUserAdmin, isCurrentUserSuperAdmin,
  getEffectiveTaxPercent, getBusinessCatalog, getUnreadMessagesCount,
  checkAndFinalizeCompletedUpgrades, getUserPolygonDailyEarned, clickMinesTile,
  switchMarketSubTab, switchEarnSubTab, switchAuctionSubMode, openPlayerPublicProfileModal, openBanknoteModal,
  performLazyTelegraphCleanup, markTelegraphMessagesAsRead, renderAdminUsersCompactCards, populateAdminShopPriceEditor,
  renderTreasuryCardDesigns, populateCalibrationForm, renderAdminLoansList,
  renderAdminBusinessConfigInputs, renderAdminTopMagnates, populateAdminCasinoForm,
  renderAdminSecurityLogs, renderAdminTransactionsTable, renderAdminAllMailsView,
  atomicBalanceChange, addTreasuryTaxOrProfit, withOperationLock, newOperationId,
  guardAdminAction, addSecurityLog: logSecurityEvent, logSecurityEvent, askRoyalConfirm, showToast, requestRender,
  formatBaity, getDynamicShopPrice, renderPrivilegeShop, renderLuxuryArtShop,
  renderLuxuryGarageShop, renderRealEstateShop, renderCosmicEmpireShop,
  renderMarketListings, renderP2PAuctionsView,
  sortCatalogItemsByPrice, applyEquippedDecorationsToDashboard, renderSettingsPage,
  renderPublicProfileExtraTab, renderAdminOverviewDashboard, renderAdminDecorationsList,
  renderMarketView, renderExchangeAssetsList: renderMarketView,
  applyCustomFrameStyleToElement, initAdminFrameEditorUI,
  switchCustomizationSubTab, switchAdminCustomizationSubTab,
  setDecorationPosition, saveUserCustomizationProfile,
  navigateRoute, navigateTab, openMarketDirect, switchCasinoGame,
  renderActiveProfilePage, renderDashboardMyPurchases,
  syncHonorsUnlockNotifications, openHonorsCatalogModal,
  syncSiteThemeFromUser, selectSiteTheme, selectSiteThemeForDevice, renderSiteThemeSelector, renderDualDeviceThemeSelectors, applySiteTheme, applyActiveDeviceTheme,
  renderProfileHeadersShop, previewProfileHeaderCosmetic, closeProfileHeaderPreviewModal, buyProfileHeaderCosmetic, equipProfileHeaderCosmetic, setProfileHeadersCollectionFilter
};
bindCoreToUI(CoreExport);
bindCoreToHonors(CoreExport);
bindCoreToNotifications(CoreExport);
bindCoreToProfile(CoreExport);
bindCoreToThemes(CoreExport);
bindCoreToProfileHeaders(CoreExport);
bindCoreToAccountsSecurity({
  db, state, appData,
  getServerTime, serverTimestamp, findUser,
  addSystemMessage, logSecurityEvent, showToast, askRoyalConfirm,
  guardDemoReadOnly, handleLogout, setAuthMode, navigateRoute, renderCurrentView, formatBaity
});
bindCoreToMobileDrawer({
  state, appData,
  findUser, createDemoGuestProfile,
  isCurrentUserAdmin, isCurrentUserSuperAdmin, isCurrentUserOwner,
  getUnreadMessagesCount, formatBaity,
  navigateRoute, navigateTab, openMarketDirect, openMessagesModal,
  openPlayerPublicProfileModal, openQrModal, openAccountsModal, switchCasinoGame,
  switchSettingsCategory, saveDevicePrefSetting, handleLogout
});
applyMobileNavLayoutToDOM();
bindCoreToEnhancements(CoreExport);

// Мгновенный старт из кэша
renderBankEmblem();
applyDynamicSiteIconAndManifest(appData.bankEmblemImage);
state.currentRoute = detectInitialSlashRoute();

if (state.currentUser && state.cachedProfile) {
  document.getElementById('appContainer')?.classList.remove('hidden');
  document.getElementById('authSection')?.classList.add('hidden');
  applyCardThemeToDOM(state.cachedProfile.cardTheme || 'emerald', state.cachedProfile.cardBgImage);
}
hydrateFromMirobyteCache();

let hasCheckedUrlQrParams = false;

db.ref('bankData/users').on('value', (snap) => {
  appData.users = snap.val() || {};
  applyActiveDevicePrefsToDOM();
  MirobyteCache.set('users', appData.users);
  if (!state.isDemoMode) {
    const savedUser = localStorage.getItem('mirobyte_active_user');
    if (savedUser && findUser(savedUser)) {
      const sessionUser = findUser(savedUser);
      if (sessionUser.isBlocked) {
        state.currentUser = null;
        localStorage.removeItem('mirobyte_active_user');
        localStorage.removeItem('mirobyte_cached_profile');
        renderCurrentView();
      } else {
        state.currentUser = sessionUser.username;
      }
    } else if (savedUser) {
      state.currentUser = null;
      localStorage.removeItem('mirobyte_active_user');
      localStorage.removeItem('mirobyte_cached_profile');
    }
  }
  subscribeAdminSecurityLogs();
  updateOnlineIndicator(true);
  requestRender();
  if (!hasCheckedUrlQrParams && Object.keys(appData.users).length > 0) {
    hasCheckedUrlQrParams = true;
    checkUrlPaymentParams();
    validateCurrentSessionOnBoot();
  }
}, () => updateOnlineIndicator(false));

db.ref('bankData/settings').on('value', (snap) => {
  const val = snap.val() || {};
  appData.settings = {
    economy: { ...DEFAULT_SETTINGS.economy, ...(val.economy || {}) },
    business: { ...DEFAULT_SETTINGS.business, ...(val.business || {}), catalog: mergeBusinessCatalogWithDefaults(val.business?.catalog) },
    casino: { ...DEFAULT_SETTINGS.casino, ...(val.casino || {}) },
    shopPrices: val.shopPrices || {},
    activeEvent: val.activeEvent || null,
    appIcon: val.appIcon || null
  };
  if (val.appIcon) {
    appData.bankEmblemImage = val.appIcon;
    localStorage.setItem('mirobyte_cached_emblem', val.appIcon);
  }
  MirobyteCache.set('settings', appData.settings);
  renderBankEmblem();
  applyDynamicSiteIconAndManifest(appData.settings.appIcon || appData.bankEmblemImage);
  renderGlobalActiveEventBanner();
  requestRender();
});

db.ref('settings/appIcon').on('value', (snap) => {
  const iconVal = snap.val();
  if (iconVal) {
    appData.bankEmblemImage = iconVal;
    localStorage.setItem('mirobyte_cached_emblem', iconVal);
    renderBankEmblem();
    applyDynamicSiteIconAndManifest(iconVal);
  }
});

db.ref('config/icon').on('value', (snap) => {
  const iconVal = snap.val();
  if (iconVal) {
    appData.bankEmblemImage = iconVal;
    localStorage.setItem('mirobyte_cached_emblem', iconVal);
    renderBankEmblem();
    applyDynamicSiteIconAndManifest(iconVal);
  }
});

let securityLogsSubscriptionActive = false;
function subscribeAdminSecurityLogs() {
  if (securityLogsSubscriptionActive || state.isDemoMode) return;
  if (!isCurrentUserAdmin() && !isCurrentUserSuperAdmin()) return;
  securityLogsSubscriptionActive = true;
  db.ref('bankData/securityLogs').limitToLast(40).on('value', (snap) => {
    const val = snap.val() || {};
    appData.securityLogs = Object.values(val).sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
    if (state.currentRoute === '/admin' && state.currentAdminSubTab === 'casino') renderAdminSecurityLogs();
  });
}
subscribeAdminSecurityLogs();

let privateStreamsCleanup = [];
function subscribePrivateUserStreams() {
  privateStreamsCleanup.forEach(fn => { try { fn(); } catch (e) {} });
  privateStreamsCleanup = [];

  const strictMode = isBackendApiConfigured();
  const isAdm = isCurrentUserAdmin() || isCurrentUserSuperAdmin() || isCurrentUserOwner();

  // В статическом режиме (или для администратора) работают общие подписки
  if (!strictMode || isAdm) {
    const txRef = db.ref('bankData/transactions').limitToLast(150);
    const txCb = (snap) => {
      const val = snap.val() || {};
      appData.transactions = Array.isArray(val) ? val : Object.values(val).sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
      MirobyteCache.set('transactions', appData.transactions.slice(0, 60));
      if (state.currentRoute === '/admin') renderAdminTransactionsTable();
    };
    txRef.on('value', txCb);
    privateStreamsCleanup.push(() => txRef.off('value', txCb));

    const mailRef = db.ref('bankData/mailBox').limitToLast(100);
    const mailCb = (snap) => {
      appData.mailBox = snap.val() || {};
      performLazyTelegraphCleanup();
      if (state.activeTabName === 'mail' && state.currentRoute === '/') renderMailView();
      if (state.currentRoute === '/admin' && state.currentAdminSubTab === 'casino') renderAdminAllMailsView();
    };
    mailRef.on('value', mailCb);
    privateStreamsCleanup.push(() => mailRef.off('value', mailCb));

    const msgRef = db.ref('bankData/messages').limitToLast(100);
    const msgCb = (snap) => {
      const val = snap.val() || {};
      appData.messages = Object.entries(val).map(([k, item]) => ({ ...item, _dbKey: k })).sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
      renderNavBarRight();
    };
    msgRef.on('value', msgCb);
    privateStreamsCleanup.push(() => msgRef.off('value', msgCb));
    return;
  }

  // В строгом режиме обычный пользователь запрашивает только свои записи через query-based правила
  const uname = state.currentUser;
  if (!uname) return;

  const txInMap = {};
  const txOutMap = {};
  const mergeTx = () => {
    const merged = { ...txInMap, ...txOutMap };
    appData.transactions = Object.values(merged).sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
    MirobyteCache.set('transactions', appData.transactions.slice(0, 60));
  };
  const txToRef = db.ref('bankData/transactions').orderByChild('to').equalTo(uname);
  const txToCb = (s) => { Object.keys(txInMap).forEach(k => delete txInMap[k]); Object.assign(txInMap, s.val() || {}); mergeTx(); };
  txToRef.on('value', txToCb);
  privateStreamsCleanup.push(() => txToRef.off('value', txToCb));

  const txFromRef = db.ref('bankData/transactions').orderByChild('from').equalTo(uname);
  const txFromCb = (s) => { Object.keys(txOutMap).forEach(k => delete txOutMap[k]); Object.assign(txOutMap, s.val() || {}); mergeTx(); };
  txFromRef.on('value', txFromCb);
  privateStreamsCleanup.push(() => txFromRef.off('value', txFromCb));

  const mailInMap = {};
  const mailOutMap = {};
  const mergeMail = () => {
    appData.mailBox = { ...mailInMap, ...mailOutMap };
    if (state.activeTabName === 'mail' && state.currentRoute === '/') renderMailView();
  };
  const mToRef = db.ref('bankData/mailBox').orderByChild('to').equalTo(uname);
  const mToCb = (s) => { Object.keys(mailInMap).forEach(k => delete mailInMap[k]); Object.assign(mailInMap, s.val() || {}); mergeMail(); };
  mToRef.on('value', mToCb);
  privateStreamsCleanup.push(() => mToRef.off('value', mToCb));

  const mFromRef = db.ref('bankData/mailBox').orderByChild('from').equalTo(uname);
  const mFromCb = (s) => { Object.keys(mailOutMap).forEach(k => delete mailOutMap[k]); Object.assign(mailOutMap, s.val() || {}); mergeMail(); };
  mFromRef.on('value', mFromCb);
  privateStreamsCleanup.push(() => mFromRef.off('value', mFromCb));

  const msgRef = db.ref('bankData/messages').orderByChild('to').equalTo(uname);
  const msgCb = (snap) => {
    const val = snap.val() || {};
    appData.messages = Object.entries(val).map(([k, item]) => ({ ...item, _dbKey: k })).sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
    renderNavBarRight();
  };
  msgRef.on('value', msgCb);
  privateStreamsCleanup.push(() => msgRef.off('value', msgCb));
}
subscribePrivateUserStreams();

db.ref('bankData/banknoteImages').on('value', (snap) => {
  appData.banknoteImages = snap.val() || {};
  MirobyteCache.set('banknoteImages', appData.banknoteImages);
  if (state.currentRoute === '/' && state.activeTabName === 'banknotes') renderBanknotes();
});

db.ref('bankData/cardDesigns').on('value', (snap) => {
  appData.cardDesigns = snap.val() || {};
  MirobyteCache.set('cardDesigns', appData.cardDesigns);
  if (isCurrentUserAdmin() && state.currentRoute === '/admin') { renderTreasuryCardDesigns(); populateAdminShopPriceEditor(); }
});

db.ref('bankData/bankEmblemImage').on('value', (snap) => {
  appData.bankEmblemImage = snap.val() || appData.settings?.appIcon || null;
  if (appData.bankEmblemImage) {
    localStorage.setItem('mirobyte_cached_emblem', appData.bankEmblemImage);
    MirobyteCache.set('bankEmblemImage', appData.bankEmblemImage);
  } else {
    localStorage.removeItem('mirobyte_cached_emblem');
    MirobyteCache.set('bankEmblemImage', null);
  }
  renderBankEmblem();
  applyDynamicSiteIconAndManifest(appData.bankEmblemImage);
});

db.ref('bankData/bankReserve').on('value', (snap) => {
  const val = snap.val();
  appData.bankReserve = val !== null && val !== undefined ? val : 5000000;
  const statRes = document.getElementById('statBankReserve');
  if (statRes) statRes.innerText = formatBaity(appData.bankReserve);
});

db.ref('bankData/customMoneySupply').on('value', (snap) => {
  appData.customMoneySupply = snap.val() !== undefined ? snap.val() : null;
  if (state.currentRoute === '/admin') renderAdminView();
});

db.ref('bankData/marketAssets').on('value', (snap) => {
  const val = snap.val();
  if (val && typeof val === 'object') {
    const merged = {};
    const repairUpdates = {};
    Object.keys(DEFAULT_MARKET_ASSETS).forEach(k => {
      const def = DEFAULT_MARKET_ASSETS[k];
      const saved = val[k] || {};
      const { asset, needsDbRepair } = sanitizeMarketAssetRecord(def, saved);
      merged[k] = asset;
      if (needsDbRepair || !val[k]) repairUpdates[`bankData/marketAssets/${k}`] = asset;
    });
    appData.marketAssets = merged;
    if (Object.keys(repairUpdates).length > 0 && !state.isDemoMode) db.ref().update(repairUpdates);
  } else if (!state.isDemoMode) {
    db.ref('bankData/marketAssets').set(DEFAULT_MARKET_ASSETS);
  }
  MirobyteCache.set('marketAssets', appData.marketAssets);
  if (state.currentRoute === '/market') renderMarketView();
  if (state.currentUser) {
    const u = findUser(state.currentUser);
    if (u) updatePortfolioBadgeOnCard(u);
    checkAndExecuteTriggeredLimitOrders();
  }
});

db.ref('bankData/marketTrades').limitToLast(20).on('value', (snap) => {
  const val = snap.val();
  appData.marketTrades = val ? Object.values(val).sort((a, b) => Number(b.timestampMs || 0) - Number(a.timestampMs || 0)) : [];
  if (state.currentRoute === '/market' && state.currentMarketSubTab === 'exchange') renderMarketView();
});

db.ref('bankData/marketListings').on('value', (snap) => {
  appData.marketListings = snap.val() || {};
  MirobyteCache.set('marketListings', appData.marketListings);
  if (state.currentRoute === '/market') renderMarketListings();
});

db.ref('bankData/p2pOffers').on('value', (snap) => {
  appData.p2pOffers = snap.val() || {};
  requestRender();
});

db.ref('bankData/p2pAuctions').on('value', (snap) => {
  appData.p2pAuctions = snap.val() || {};
  checkAndFinalizeExpiredP2PAuctions();
  if (state.currentRoute === '/market' && state.currentMarketSubTab === 'p2pauction') renderP2PAuctionsView();
});

db.ref('bankData/courtTransfers').on('value', (snap) => {
  appData.courtTransfers = snap.val() || {};
  checkAndFinalizeCourtTransfers();
  requestRender();
});

db.ref('bankData/decorationsCatalog').on('value', (snap) => {
  appData.decorationsCatalog = snap.val() || {};
  if (state.currentRoute === '/market' && state.currentMarketSubTab === 'jewelry') renderJewelryShop();
  if (state.currentRoute === '/admin') { renderAdminDecorationsList(); renderAdminOverviewDashboard(); }
});

db.ref('bankData/decorationInstances').on('value', (snap) => {
  appData.decorationInstances = snap.val() || {};
  if (state.currentRoute === '/admin') { renderAdminDecorationsList(); renderAdminOverviewDashboard(); }
});

db.ref('bankData/loans').on('value', (snap) => {
  appData.loans = snap.val() || {};
  if (state.currentRoute === '/earn') renderEarnAndLoansView();
  if (state.currentRoute === '/admin') renderAdminLoansList();
  requestRender();
});

function _syncRouteFromCurrentHash() {
  const parsed = normalizeHashToRoute(window.location.hash);
  if (parsed.profileUser) {
    if (state.currentRoute !== '/profile' || normalizeLogin(state.activeProfileUsername || '') !== normalizeLogin(parsed.profileUser)) {
      openProfilePage(parsed.profileUser);
    }
    return;
  }
  if (parsed.route === '/profile') {
    if (state.currentRoute !== '/profile') openProfilePage(state.currentUser || '');
    return;
  }
  if (parsed.sub === 'exchange') {
    state.currentMarketSubTab = 'exchange';
    if (state.currentRoute !== '/market') navigateRoute('/market');
    else switchMarketSubTab('exchange');
    return;
  }
  if (parsed.route !== state.currentRoute) navigateRoute(parsed.route);
}
window.addEventListener('hashchange', _syncRouteFromCurrentHash);
window.addEventListener('popstate', _syncRouteFromCurrentHash);

document.addEventListener('click', (e) => {
  ['transferTarget', 'proxySenderLogin', 'mailRecipient', 'treasuryTargetUser', 'fineTargetUser', 'statusTargetUser', 'sanctionTargetUser', 'accessTargetUser', 'adminWarnTarget', 'loanTargetUser'].forEach(id => {
    const input = document.getElementById(id), dropdown = document.getElementById(`${id}-dropdown`);
    if (dropdown && input && !input.contains(e.target) && !dropdown.contains(e.target)) dropdown.classList.add('hidden');
  });
});

setInterval(() => {
  if (typeof document !== 'undefined' && document.hidden) return;
  updateRealtimeBusinessAndHackCounters();
  checkAndFinalizeCourtTransfers();
  checkAndFinalizeExpiredP2PAuctions();
}, 1000);

setInterval(() => {
  if (typeof document !== 'undefined' && document.hidden) return;
  triggerMarketTick(false);
}, 20000);

setInterval(() => {
  if (typeof document !== 'undefined' && document.hidden) return;
  runDeviceTaxAndCarWearCycle();
}, 15000);

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      updateRealtimeBusinessAndHackCounters();
      checkAndFinalizeCourtTransfers();
      checkAndFinalizeExpiredP2PAuctions();
    }
  });
}

// Глобальный проброс ВСЕХ функций в window для работы HTML onclick/onsubmit/oninput
Object.assign(window, {
  navigateRoute, navigateTab, openMarketDirect, switchMarketSubTab, switchEarnSubTab, switchAuctionSubMode, switchAdminTab,
  togglePhoneShellMode, toggleQuickAutoConvert, enterDemoMode, exitDemoModeToLogin,
  setAuthMode, processAuthForm, updateAuthPasswordStrength, updateSettingsPasswordStrength,
  togglePassVisibility, toggleProxySection, executeTransfer,
  handleAutocompleteFocus, handleAutocompleteInput, openQrModal, closeQrModal, switchQrTab,
  resetMyQrFields, generateMyQrCode, downloadMyQrCard, copyMyQrPaymentLink,
  startQrCameraScanner, stopQrCameraScanner, handleQrImageUpload, executeInstantQrPayment,
  applyQrToTransferForm, openTerminalHackModal, closeTerminalHackModal, attemptTerminalNodeHack,
  openSettingsModal, closeSettingsModal, triggerAvatarSelect, handleAvatarSelected,
  saveUserLocalPrefs, processChangeNickname, processPasswordChange, handleLogout,
  openCardCustomizerModal, closeCardCustomizerModal, selectCardTheme, selectCardThemeById,
  openMessagesModal, closeMessagesModal, clearUserMessages, openStatsModal, closeStatsModal,
  setVaultCategoryFilter, openAssetPhotoInspectorModal, closeAssetPhotoInspectorModal,
  sellLuxuryOrVaultAsset, serviceSingleCar, serviceAllUserCars,
  setMailFilter, selectTelegraphDialogPeer, openTelegraphChatWithUser, calculateMailCost,
  applyOldRusNeuralTransform, sendMailMessage, promptDeleteMail,
  renderLeaderboard, openPlayerPublicProfileModal, closePlayerPublicProfileModal,
  handlePublicProfileBackdropClick, switchPublicProfileTab,
  // Stage 3: Public Profile, Visual Editor, MIROBYTE HONORS, MIROBYTE NOTIFICATIONS
  openProfilePage, renderActiveProfilePage, refreshActiveProfileView: renderActiveProfilePage,
  toggleProfileOwnerVisitorPreview, copyActiveProfileLink, navigateBackFromProfile,
  openProfileEditorFromOwnProfile, setProfileCollectionsFilter, setProfileAssetsFilter,
  quickTransferToProfileUser, quickMailToProfileUser,
  initProfileVisualEditor, setProfileEditorTab, setProfileEditorPreviewMode, setProfileEditorMobilePane,
  updateProfileDraftField, toggleProfileDraftVisibility, toggleProfileDraftPrivacy,
  moveProfileDraftBlock, reorderProfileDraftBlock, toggleProfileDraftHonor, moveProfileDraftHonor,
  discardProfileEditorDraft, resetProfileEditorToDefault, saveProfileEditorDraft,
  openHonorsCatalogModal, closeHonorsCatalogModal, setHonorsFilter, toggleHonorInFeatured,
  openNotificationCenterModal, closeNotificationCenterModal, setNotificationCenterCategory,
  toggleNotificationUnreadFilter, markSingleNotificationRead, markAllNotificationsRead,
  handleNotificationGoClick, navigateNotificationDeepLink,
  selectSiteTheme, selectSiteThemeForDevice, renderSiteThemeSelector, renderDualDeviceThemeSelectors, applySiteTheme, applyActiveDeviceTheme,
  setProfileHeadersCollectionFilter, renderProfileHeadersShop, renderSettingsProfileHeadersBlock, previewProfileHeaderCosmetic, closeProfileHeaderPreviewModal, buyProfileHeaderCosmetic, equipProfileHeaderCosmetic,
  switchProfileSettingsSubTab, syncProfileEditorHeaderBg, refreshActivePublicProfileIfOpen,
  openBanknoteModal, closeBanknoteModal, addAmountToTransferInput,
  openNewBusinessRegistryModal, closeNewBusinessRegistryModal, openNewBusinessInstance,
  upgradeBusinessSlot, repairBusinessSlotCondition, openBusinessInspectorModal,
  openBusinessBranchModal, closeBusinessBranchModal, pickBusinessBranchOption,
  openBusinessBurnoutModal, closeBusinessBurnoutModal, recoverBurnedOutBusinessSlot, closeBurnedOutBusinessSlot,
  closeBusinessInspectorModal, sellBusinessSlotForHalfPrice, collectAllBusinessRevenue,
  claimDailyQuestReward, claimImperialTrackDay, saveAdminEconomyConfigV85, openTreasuryDeposit, withdrawTreasuryDeposit,
  submitManualTaxDeclaration, issueTaxPromissoryNote72h,
  payTaxNoteInstallmentPart, repayStateLoan, forgiveStateLoan,
  adjustCasinoBet, buyPolygonBooster, switchCasinoGame, startMinesGame,
  useMinesRadarPulse, clickMinesTile, cashoutMinesGame, startSpaceMiningExpedition,
  claimSpaceMiningExpedition, selectMarketAsset, updateTradeTotalCost, setMaxBuyQty,
  setTradeQtyFraction, setSellAllQty, executeAssetTrade, claimStockDividends,
  createMarketLimitOrder, cancelMarketLimitOrder, buyPrivilegeFrame, equipAvatarFrame,
  buyPrivilegeTitle, equipPrivilegeTitle, buyPrivilegeCardDesign, buyLuxuryCatalogAsset,
  handleCreateMarketListing, buyMarketListingItem,
  removeMarketListingItem, buyRealEstateObject, activateRealEstateRental, upgradeRealEstateObject,
  collectAllRealEstateRent, openCosmicBasesModal, closeCosmicBasesModal,
  upgradeCosmicBaseLevel, collectAllCosmicRent,
  openCreateP2PAuctionModal, closeCreateP2PAuctionModal, setP2PAuctionModalCategory,
  handleP2PAuctionModalSearch, selectP2PAuctionCardItem, submitCreateP2PAuction,
  placeBidOnP2PAuction, openP2PDirectOfferModal, closeP2PDirectOfferModal,
  submitDirectP2POffer, respondToP2POffer,
  openBanknoteManagerModal, closeBanknoteManagerModal, handleSaveBanknoteImage,
  promptEditBankReserve, closeBankReserveModal, saveBankReserve,
  promptEditMoneySupply, closeMoneySupplyModal, saveCustomMoneySupply, resetMoneySupplyToAuto,
  executeImperialGlobalGrant, setTreasuryMode, executeTreasuryAction,
  setAdminUserFilter, renderAdminUsersCompactCards, adminCardCustomSumAction,
  adminQuickAction, adminFinishUserUpgrades, adminFinishAllUpgradesNow,
  adminToggleBlockDirect, adminToggleHideDirect, adminZeroUserDirect,
  processAssignStatus, executeStateFine, handleSendAdminWarning, executeSanctionAction,
  handleManageAdminAccess, populateAdminShopPriceEditor, syncAdminSelectedShopItemPrice,
  handleAdminSaveShopItemPrice, resetAllShopPricesToDefault, launchPresetBankEvent,
  stopGlobalActiveEvent, launchImperialAuctionEvent, openImperialAuctionModal,
  closeImperialAuctionModal, submitImperialAuctionBid, finalizeImperialAuctionWinner,
  handleCreateCardDesign, handleDeleteCardDesign, saveEconomySettingsForm,
  adminShiftMarketTick, triggerMarketTick, populateCalibrationForm,
  handleSaveMarketCalibration, handleIssueStateLoan, setGlobalBusinessMultiplier,
  resetBusinessCatalogToDefault, saveAdminBusinessCatalog, saveAdminCasinoSettings,
  clearSecurityLogsAdmin, renderAdminTransactionsTable, promptClearAllTransactions,
  handleSaveBankEmblem, handleResetBankEmblem, deleteAdminMailDirect, fillAdminTarget,
  generateRoyalArtSvgDataUrl,
  setMarketSortOrder, setGarageClassFilter, setJewelrySubFilter,
  renderJewelryShop, buyDecorationOrJewelry, toggleEquipDecoration,
  openCreateDecorationEditor, editDecorationInAdmin, pickDecEditorPaletteColor,
  syncDecEditorHex, pickDecEditorSticker, setDecEditorLimitedPresetDays,
  handleDecEditorImageFile, updateDecorationEditorLivePreview, saveAdminDecoration,
  toggleAdminDecorationSale, quickEditAdminDecorationPrice, deleteAdminDecorationFromCatalog,
  switchAdminCategory, filterAdminFeatures, renderAdminOverviewDashboard,
  switchSettingsCategory, renderSettingsPage, saveProfileBioAndPrivacy,
  toggleItemPrivacyVisibility, moveShowcaseCategory, saveSettingsPageAppearancePrefs,
  switchDevicePrefsEditorMode, saveDevicePrefSetting, applyUiPreset, saveHomeWidgetPref, resetUiPrefsToDefault, filterLawsBySeverity,
  setDecEditorPreviewTab, initAdminFrameEditorUI, loadAdminFrameStyleIntoEditor,
  updateFrameEditorLivePreview, saveAdminFrameConfig, resetAdminFrameConfig,
  switchCustomizationSubTab, switchAdminCustomizationSubTab,
  setDecorationPosition, saveUserCustomizationProfile,
  // Новые модули: Мои аккаунты, Мои устройства, Push, Turnstile, Боковая навигация
  showSaveAccountPromptModal, closeSaveAccountPromptModal, confirmSaveCurrentAccount,
  switchToSavedAccount, removeSavedAccount, startAddAnotherAccount, cancelAddAnotherAccount,
  openAccountsModal, closeAccountsModal,
  revokeDeviceSession, revokeAllOtherSessions, logoutAllDevices,
  enablePushNotifications, disablePushNotifications, saveNotificationCategoryPref,
  renderSecurityExtendedPanels, renderMyAccountsSection, renderMyDevicesSection, renderPushNotificationsSection,
  getMobileNavLayout, getSidebarKeepFloatingDock, setSidebarKeepFloatingDock,
  getMobileDockDraggable, setMobileDockDraggable, resetMobileDockPosition,
  setMobileNavLayout, applyMobileNavLayoutToDOM,
  renderMobileFloatingDock, updateDockActiveIndicatorPosition, renderMobileContextSubNav,
  toggleMobileDockMoreSheet, openMobileDockMoreSheet, closeMobileDockMoreSheet,
  openMobileDrawer, closeMobileDrawer, toggleMobileDrawer,
  toggleDrawerGroup, toggleDrawerAccountsAccordion, handleMobileDrawerAction, renderMobileDrawerContent,
  // Система электронной почты (v9.1.2)
  normalizeAndValidateEmailClient, checkAndShowEmailReminderBanner, closeEmailReminderSession,
  dismissEmailReminderForever, submitEmailReminder, renderAccountEmailSecurityCard, saveAccountEmailSettings,
  openEmailVerifyModal, closeEmailVerifyModal, startVerifyCurrentEmail, resendEmailVerifyCode, submitEmailVerifyCode,
  openPasswordResetModal, closePasswordResetModal, resetPasswordModalBackToStep1, updateResetPasswordStrength,
  submitPasswordResetRequest, resendPasswordResetCode, submitPasswordResetVerify, submitPasswordResetConfirm
});
if (typeof window !== 'undefined' && !Object.getOwnPropertyDescriptor(window, 'currentUser')) {
  Object.defineProperty(window, 'currentUser', {
    get() { return state.currentUser; },
    configurable: true
  });
}
