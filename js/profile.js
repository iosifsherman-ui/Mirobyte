/* =========================================================================
 * BANK OF MIROBYTE v5.2 — ПУБЛИЧНЫЙ ПРОФИЛЬ И ВИЗУАЛЬНЫЙ РЕДАКТОР
 * =========================================================================
 * Единый рендерер для полноценной страницы профиля (/profile) и живого
 * предпросмотра в редакторе. Строгое разделение публичных/приватных данных,
 * Drag-and-Drop + сенсорное управление блоками, компактное сохранение
 * в защищённый узел bankData/users/$userKey/profileSettings.
 * ========================================================================= */

import {
  escapeHtml,
  escapeJsAttr,
  normalizeLogin,
  sanitizeImageUrl,
  formatBaity,
  getAvatarFrameClass,
  getAvatarFrameCornerEmoji,
  normalizeProfileSettings,
  cleanFirebaseObject,
  CARD_THEMES,
  PRIVILEGE_FRAMES_CATALOG,
  REAL_ESTATE_CATALOG,
  COSMIC_EMPIRE_CATALOG,
  DEFAULT_MARKET_ASSETS,
  getUserBusinessSlotsEntries,
  calculateUserHourlyIncomeBreakdown
} from './math.js';

import {
  evaluateUserHonors,
  getVerifiedFeaturedHonors,
  renderHonorBadgeChip
} from './honors.js';

import {
  PROFILE_HEADER_PREFIX,
  getProfileHeaderById,
  getUserOwnedProfileHeaderIds,
  hasOwnedProfileHeader,
  getCollectionMeta
} from './profile-headers-catalog.js';

let Core = null;

// Состояние страницы публичного профиля
let activeProfileUsername = null;
let profileOwnerVisitorPreview = false;
let activeProfileCollectionsFilter = 'all';
let activeProfileAssetsFilter = 'all';
let previousRouteBeforeProfile = '/';

// Состояние визуального редактора профиля (локальный черновик)
let editorDraft = null;
let editorOriginalJson = '';
let editorActivePanelTab = 'appearance'; // appearance | blocks | visibility | honors | showcase
let editorPreviewMode = 'edit'; // edit | visitor
let editorMobilePane = 'settings'; // settings | preview
let editorDraggedBlockId = null;

export const PROFILE_MOVABLE_BLOCKS = Object.freeze([
  { id: 'system_kpi',       label: 'Системные показатели',  icon: 'fa-chart-simple', required: true,  desc: 'Официальный рейтинг, Honors и стаж (нельзя скрыть)' },
  { id: 'honors',           label: 'Избранные Honors',      icon: 'fa-award',        required: false, desc: 'До 6 подтверждённых значков MIROBYTE HONORS' },
  { id: 'bio',              label: 'О себе / Биография',    icon: 'fa-align-left',   required: false, desc: 'Краткое описание профиля (до 280 символов)' },
  { id: 'finance',          label: 'Финансы и Карта',       icon: 'fa-credit-card',  required: false, desc: 'Именная банковская карта и показатели капитала' },
  { id: 'collections',      label: 'Коллекции',             icon: 'fa-gem',          required: false, desc: 'Драгоценности, картины, марки и коллекционные предметы' },
  { id: 'purchases_assets', label: 'Мои покупки и активы',  icon: 'fa-box-open',     required: false, desc: 'Предприятия, недвижимость, космос и автопарк' }
]);

export const PROFILE_BANNER_PRESETS = Object.freeze([
  { id: 'emerald_royal',  label: 'Изумрудный Резерв',   cls: 'mb-prof-banner-emerald_royal' },
  { id: 'obsidian_gold',  label: 'Императорский Обсидиан', cls: 'mb-prof-banner-obsidian_gold' },
  { id: 'jade_aurora',    label: 'Кибер-Нефрит',        cls: 'mb-prof-banner-jade_aurora' },
  { id: 'imperial_vault', label: 'Золотая Казна',       cls: 'mb-prof-banner-imperial_vault' }
]);

export const PROFILE_ACCENT_PRESETS = Object.freeze([
  { id: 'gold',     label: 'Золото Казны',     swatch: '#e6c875' },
  { id: 'emerald',  label: 'Изумруд',          swatch: '#10b981' },
  { id: 'sapphire', label: 'Королевский Сапфир', swatch: '#38bdf8' },
  { id: 'amethyst', label: 'Имперский Аметист', swatch: '#a78bfa' }
]);

export function bindCoreToProfile(coreRef) {
  Core = coreRef;
}

/**
 * Нормализация расширенных настроек профиля поверх существующего normalizeProfileSettings из math.js
 * (без изменения math.js и без хранения тяжёлых/Base64 данных).
 */
export function normalizeExtendedProfileSettings(raw) {
  const base = normalizeProfileSettings(raw);
  const src = (raw && typeof raw === 'object') ? raw : {};

  const validBlockIds = PROFILE_MOVABLE_BLOCKS.map(b => b.id);
  const rawOrder = Array.isArray(src.blockOrder) ? src.blockOrder.filter(id => validBlockIds.includes(id)) : [];
  validBlockIds.forEach(id => { if (!rawOrder.includes(id)) rawOrder.push(id); });

  const rawVis = (src.visibility && typeof src.visibility === 'object') ? src.visibility : {};
  const visibility = {
    system_kpi: true, // системные показатели всегда видимы
    honors: rawVis.honors !== false,
    bio: rawVis.bio !== false && base.privacy.showBio !== false,
    finance: rawVis.finance !== false,
    collections: rawVis.collections !== false && base.privacy.showCollection !== false,
    purchases_assets: rawVis.purchases_assets !== false
  };

  const validBanners = PROFILE_BANNER_PRESETS.map(p => p.id);
  const validAccents = PROFILE_ACCENT_PRESETS.map(p => p.id);
  const bannerPreset = validBanners.includes(src.bannerPreset) ? src.bannerPreset : 'emerald_royal';
  const accentPreset = validAccents.includes(src.accentPreset) ? src.accentPreset : 'gold';
  const layoutDensity = src.layoutDensity === 'compact' ? 'compact' : 'comfortable';
  const featuredHonors = Array.isArray(src.featuredHonors)
    ? Array.from(new Set(src.featuredHonors.map(String))).slice(0, 6)
    : [];

  const headerBgDesignId = typeof src.headerBgDesignId === 'string' && src.headerBgDesignId.trim()
    ? src.headerBgDesignId.trim().slice(0, 64)
    : 'none';
  const headerEmblemId = typeof src.headerEmblemId === 'string' && src.headerEmblemId.trim()
    ? src.headerEmblemId.trim().slice(0, 64)
    : 'none';
  const siteTheme = typeof src.siteTheme === 'string' && src.siteTheme.trim()
    ? src.siteTheme.trim().slice(0, 48)
    : '';

  return {
    ...base,
    bio: String(base.bio || '').slice(0, 280),
    bannerPreset,
    accentPreset,
    headerBgDesignId,
    headerEmblemId,
    siteTheme,
    layoutDensity,
    blockOrder: rawOrder,
    visibility,
    featuredHonors
  };
}

function computeUserNetWorthForProfile(u, appData) {
  if (!u || typeof u !== 'object') return 0;
  let total = Math.max(0, Number(u.balance || 0));
  const assets = appData?.marketAssets || {};
  if (u.portfolio && typeof u.portfolio === 'object') {
    Object.entries(u.portfolio).forEach(([id, qty]) => {
      total += Math.max(0, Number(qty || 0)) * Number(assets[id]?.price || DEFAULT_MARKET_ASSETS?.[id]?.price || 0);
    });
  }
  if (Array.isArray(u.inventory)) {
    u.inventory.forEach(item => { if (item) total += Math.max(0, Number(item.price || 0)); });
  }
  if (u.realEstate && typeof u.realEstate === 'object') {
    REAL_ESTATE_CATALOG.forEach(re => {
      const cnt = Math.max(0, Number(u.realEstate[re.id]?.count || 0));
      if (cnt > 0) total += cnt * Number(re.price || 0);
    });
  }
  if (u.ownedDecorations && typeof u.ownedDecorations === 'object') {
    Object.values(u.ownedDecorations).forEach(dec => { if (dec) total += Math.max(0, Number(dec.purchasePrice || 0)); });
  }
  return Math.round(total);
}

function computeUserLeaderboardRank(targetUser, appData) {
  const users = Object.values(appData?.users || {}).filter(u => u && u.username && !u.hiddenFromAll && !u.isBlocked);
  if (!users.length || !targetUser) return null;
  const sorted = users
    .map(u => ({ key: normalizeLogin(u.username), worth: computeUserNetWorthForProfile(u, appData) }))
    .sort((a, b) => b.worth - a.worth);
  const idx = sorted.findIndex(x => x.key === normalizeLogin(targetUser.username));
  return idx >= 0 ? idx + 1 : null;
}

/**
 * Построение строго отфильтрованной модели публичного профиля.
 * Скрытые приватные данные НЕ попадают в результат (а не просто прячутся через CSS).
 */
export function buildPublicProfileViewModel(targetUser, viewerUsername, customSettings = null, appData = null, options = {}) {
  const data = appData || Core?.appData || {};
  const ps = normalizeExtendedProfileSettings(customSettings || targetUser?.profileSettings);
  const targetKey = normalizeLogin(targetUser?.username || '');
  const viewerKey = normalizeLogin(viewerUsername || '');
  const isOwner = Boolean(targetKey && viewerKey && targetKey === viewerKey);
  const asVisitor = Boolean(options.asVisitor) || !isOwner;
  const showHiddenDraftPlaceholders = Boolean(options.editorEditMode) && !asVisitor;

  const honorsEval = evaluateUserHonors(targetUser, data);
  const verifiedFeatured = getVerifiedFeaturedHonors(targetUser, ps.featuredHonors, data);
  const rank = computeUserLeaderboardRank(targetUser, data);
  const netWorthRaw = computeUserNetWorthForProfile(targetUser, data);

  const roleLabel = targetUser?.isOwner
    ? 'Главный администратор'
    : (targetUser?.isSuperAdmin ? 'Супер-Администратор' : (targetUser?.isAdmin ? 'Администратор' : 'Гражданин Банка'));

  // Строгая проверка владения для фона шапки и декоративного герба (чужие предметы не применяются!)
  const ownedDesignsArr = Array.isArray(targetUser?.ownedCardDesigns) ? targetUser.ownedCardDesigns : [];
  let verifiedHeaderBgUrl = '';
  let verifiedHeaderBgTitle = '';
  let verifiedHeaderBgPos = 'center center';
  if (ps.headerBgDesignId && ps.headerBgDesignId !== 'none') {
    if (ps.headerBgDesignId.startsWith(PROFILE_HEADER_PREFIX)) {
      const rawPhId = ps.headerBgDesignId.slice(PROFILE_HEADER_PREFIX.length);
      if (hasOwnedProfileHeader(targetUser, rawPhId)) {
        const phMeta = getProfileHeaderById(rawPhId, data?.settings?.customProfileHeaders);
        if (phMeta && sanitizeImageUrl(phMeta.image)) {
          verifiedHeaderBgUrl = sanitizeImageUrl(phMeta.image);
          verifiedHeaderBgTitle = String(phMeta.title || 'Украшение профиля');
          verifiedHeaderBgPos = String(phMeta.objectPosition || 'center center');
        }
      }
    } else if (ps.headerBgDesignId === 'own_card_bg' && sanitizeImageUrl(targetUser?.cardBgImage)) {
      verifiedHeaderBgUrl = sanitizeImageUrl(targetUser.cardBgImage);
      verifiedHeaderBgTitle = 'Персональный фон карты';
    } else if (ownedDesignsArr.includes(ps.headerBgDesignId)) {
      const customDesigns = data?.customCardDesigns || data?.settings?.customCardDesigns || {};
      const matched = customDesigns[ps.headerBgDesignId] || null;
      if (matched && sanitizeImageUrl(matched.image || matched.bgImage)) {
        verifiedHeaderBgUrl = sanitizeImageUrl(matched.image || matched.bgImage);
        verifiedHeaderBgTitle = String(matched.title || matched.name || 'Дизайн шапки');
      }
    }
  }
  let verifiedHeaderEmblem = null;
  if (ps.headerEmblemId && ps.headerEmblemId !== 'none' && targetUser?.ownedDecorations?.[ps.headerEmblemId]) {
    const dec = targetUser.ownedDecorations[ps.headerEmblemId];
    const snap = dec?.snapshot || {};
    verifiedHeaderEmblem = {
      id: ps.headerEmblemId,
      sticker: String(snap.sticker || '💎'),
      title: String(snap.title || 'Драгоценность')
    };
  }

  // Строгая фильтрация финансовых сведений по настройкам приватности
  const canSeeBalance = (!asVisitor) || (ps.visibility.finance && ps.privacy.showBalance);
  const canSeeNetWorth = (!asVisitor) || (ps.visibility.finance && ps.privacy.showCollectionValue);
  const canSeeIncome = (!asVisitor) || (ps.visibility.finance && ps.privacy.showIncome !== false);

  const hiddenSet = new Set(ps.hiddenItemIds || []);
  const inv = Array.isArray(targetUser?.inventory) ? targetUser.inventory : [];

  // Коллекции (украшения, картины, марки)
  const collections = { jewelry: [], art: [], stamps: [] };
  if (!asVisitor || (ps.visibility.collections && ps.privacy.showCollection)) {
    if (!asVisitor || ps.privacy.showJewelry) {
      Object.entries(targetUser?.ownedDecorations || {}).forEach(([instId, dec]) => {
        if (!dec || hiddenSet.has(instId)) return;
        const snap = dec.snapshot || {};
        collections.jewelry.push({
          id: instId,
          category: 'jewelry',
          title: `${snap.sticker || '💎'} ${snap.title || 'Драгоценность'}`,
          subtitle: snap.description || 'Коллекционная драгоценность',
          price: canSeeNetWorth ? Number(dec.purchasePrice || 0) : null
        });
      });
    }
    if (!asVisitor || ps.privacy.showArt) {
      inv.filter(it => it && it.category === 'art' && !hiddenSet.has(String(it.id))).forEach(it => {
        collections.art.push({
          id: String(it.id),
          category: 'art',
          title: it.title || 'Произведение искусства',
          subtitle: it.desc || 'Картина из галереи',
          artwork: it.artwork || '',
          price: canSeeNetWorth ? Number(it.price || 0) : null
        });
      });
    }
    if (!asVisitor || ps.privacy.showStamps) {
      inv.filter(it => it && (it.category === 'stamps' || it.category === 'bazaar') && !hiddenSet.has(String(it.id))).forEach(it => {
        collections.stamps.push({
          id: String(it.id),
          category: 'stamps',
          title: it.title || 'Коллекционный предмет',
          subtitle: it.desc || 'Редкий экземпляр',
          artwork: it.artwork || '',
          price: canSeeNetWorth ? Number(it.price || 0) : null
        });
      });
    }
  }

  // Покупки и активы (бизнесы, недвижимость, космос, автопарк) — БЕЗ витрины проданных товаров
  const assets = { business: [], realestate: [], cosmos: [], garage: [] };
  if (!asVisitor || ps.visibility.purchases_assets) {
    if (!asVisitor || ps.privacy.showOtherAssets) {
      const bizSlots = getUserBusinessSlotsEntries(targetUser, data.settings || {});
      bizSlots.forEach(s => {
        if (!s || hiddenSet.has(s.slotKey)) return;
        assets.business.push({
          id: s.slotKey,
          category: 'business',
          title: s.cfg?.name || 'Предприятие',
          subtitle: `${s.cfg?.tier || 'Бизнес'} • Ур. ${Number(s.data?.level || 1)}`,
          icon: s.cfg?.icon || 'fa-industry',
          canP2P: !isOwner
        });
      });
      REAL_ESTATE_CATALOG.forEach(re => {
        const cnt = Number(targetUser?.realEstate?.[re.id]?.count || 0);
        if (cnt > 0 && !hiddenSet.has(re.id)) {
          assets.realestate.push({
            id: re.id,
            category: 'realestate',
            title: re.title,
            subtitle: `${re.subtitle || 'Недвижимость'} • ×${cnt}`,
            artwork: re.image || '',
            canP2P: !isOwner
          });
        }
      });
      inv.filter(it => it && it.category === 'cosmos' && !hiddenSet.has(String(it.id))).forEach(it => {
        const b = targetUser?.cosmicBases?.[it.id] || { mining: 0, research: 0, power: 0 };
        const lvls = Number(b.mining || 0) + Number(b.research || 0) + Number(b.power || 0);
        assets.cosmos.push({
          id: String(it.id),
          category: 'cosmos',
          title: it.title || 'Космический объект',
          subtitle: `Уровни баз: ${lvls}/15`,
          artwork: it.artwork || '',
          canP2P: !isOwner
        });
      });
    }
    if (!asVisitor || ps.privacy.showCars) {
      inv.filter(it => it && it.category === 'garage' && !hiddenSet.has(String(it.instanceId || it.id))).forEach(it => {
        assets.garage.push({
          id: String(it.instanceId || it.id),
          category: 'garage',
          title: it.title || 'Автомобиль',
          subtitle: it.desc || 'Автопарк',
          artwork: it.artwork || '',
          canP2P: false
        });
      });
    }
  }

  // Порядок и видимость блоков
  const blocks = [];
  ps.blockOrder.forEach(blockId => {
    const isVisible = blockId === 'system_kpi' ? true : Boolean(ps.visibility[blockId]);
    if (!isVisible && !showHiddenDraftPlaceholders) return;
    blocks.push({ id: blockId, visible: isVisible });
  });

  return {
    username: targetUser?.username || 'CITIZEN',
    userKey: targetKey,
    roleLabel,
    customStatus: String(targetUser?.customStatus || 'Полноправный гражданин'),
    registeredAt: String(targetUser?.registeredAt || 'Основатель'),
    avatar: sanitizeImageUrl(targetUser?.avatar),
    avatarFrame: String(targetUser?.avatarFrame || 'default'),
    cardTheme: String(targetUser?.cardTheme || 'default'),
    cardBgImage: sanitizeImageUrl(targetUser?.cardBgImage),
    bio: (!asVisitor || (ps.visibility.bio && ps.privacy.showBio)) ? ps.bio : '',
    settings: ps,
    isOwner,
    asVisitor,
    systemKpi: {
      rank,
      honorsUnlocked: honorsEval.unlockedCount,
      honorsTotal: honorsEval.totalCount,
      legendaryCount: honorsEval.byRarity.legendary || 0,
      registeredAt: String(targetUser?.registeredAt || 'Основатель')
    },
    finance: {
      balance: canSeeBalance ? Math.max(0, Number(targetUser?.balance || 0)) : null,
      netWorth: canSeeNetWorth ? netWorthRaw : null,
      incomeBreakdown: canSeeIncome ? calculateUserHourlyIncomeBreakdown(targetUser, Core?.appData?.marketAssets || {}, Core?.appData?.settings || {}) : null,
      cardVisible: !asVisitor || ps.visibility.finance
    },
    headerBgUrl: verifiedHeaderBgUrl,
    headerBgTitle: verifiedHeaderBgTitle,
    headerBgPos: verifiedHeaderBgPos,
    headerEmblem: verifiedHeaderEmblem,
    season2026Archive: (targetUser?.seasonArchive && targetUser.seasonArchive['2026']) ? targetUser.seasonArchive['2026'] : null,
    featuredHonors: verifiedFeatured,
    collections,
    assets,
    blocks
  };
}

/**
 * Единый рендерер страницы профиля (используется и в /profile, и в предпросмотре редактора).
 */
export function renderProfileDocumentHtml(vm, opts = {}) {
  const ps = vm.settings;
  const isEditorPreview = Boolean(opts.isEditorPreview);
  const editorEditMode = Boolean(opts.editorEditMode);
  const bannerMeta = PROFILE_BANNER_PRESETS.find(b => b.id === ps.bannerPreset) || PROFILE_BANNER_PRESETS[0];
  const frameCls = getAvatarFrameClass(vm.avatarFrame);
  const cornerEmoji = getAvatarFrameCornerEmoji(vm.avatarFrame);
  const nameCls = ps.displayNameStyle === 'royal'
    ? 'gold-gradient-text'
    : (ps.displayNameStyle === 'emerald' ? 'text-emerald-300' : 'text-white');

  const densityPad = ps.layoutDensity === 'compact' ? 'p-3 sm:p-4' : 'p-4 sm:p-6';
  const spaceCls = ps.layoutDensity === 'compact' ? 'space-y-2.5' : 'space-y-4';

  const cardThemeObj = CARD_THEMES[vm.cardTheme] || CARD_THEMES.default || { gradient: 'from-[#081c15] via-[#0d281e] to-[#05110c]' };

  // --- ОБЯЗАТЕЛЬНАЯ ШАПКА ПРОФИЛЯ (ВСЕГДА ПЕРВАЯ) ---
  const headerBgLayer = vm.headerBgUrl
    ? `<div class="absolute inset-0 bg-cover opacity-45 pointer-events-none" style="background-image:url('${escapeHtml(vm.headerBgUrl)}'); background-position:${escapeHtml(vm.headerBgPos || 'center center')};"></div>
       <div class="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/75 pointer-events-none"></div>`
    : '';
  const headerEmblemPill = vm.headerEmblem
    ? `<span class="px-2 py-0.5 rounded-full bg-black/60 border border-bank-gold/55 text-bank-gold text-[9px] font-bold inline-flex items-center gap-1" title="Личный декоративный элемент">${escapeHtml(vm.headerEmblem.sticker)} ${escapeHtml(vm.headerEmblem.title)}</span>`
    : '';
  const season2026Pill = vm.season2026Archive
    ? `<span class="px-2 py-0.5 rounded-full bg-amber-950/85 border border-amber-400/60 text-amber-200 text-[9px] font-bold inline-flex items-center gap-1" title="Участник Сезона 2026${vm.season2026Archive.rank ? ' (#' + vm.season2026Archive.rank + ')' : ''}">🏛️ Зал Славы • 2026${vm.season2026Archive.rank ? ` #${vm.season2026Archive.rank}` : ''}</span>`
    : '';

  const headerHtml = `
    <div data-profile-block="header" class="mb-profile-header-card ${bannerMeta.cls} mb-accent-${escapeHtml(ps.accentPreset)} relative overflow-hidden rounded-3xl ${densityPad} border border-bank-gold/55 shadow-2xl">
      ${headerBgLayer}
      <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5 sm:gap-5 min-w-0">
          <div class="relative flex-shrink-0">
            <div class="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl sm:rounded-3xl ${escapeHtml(frameCls)} overflow-hidden bg-black flex items-center justify-center shadow-2xl">
              ${vm.avatar
                ? `<img src="${escapeHtml(vm.avatar)}" alt="${escapeHtml(vm.username)}" class="w-full h-full object-cover">`
                : `<i class="fa-solid fa-user-astronaut text-2xl sm:text-4xl text-bank-gold"></i>`}
            </div>
            ${cornerEmoji ? `<span class="avatar-corner-badge">${escapeHtml(cornerEmoji)}</span>` : ''}
          </div>
          <div class="min-w-0 space-y-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="px-2 py-0.5 rounded-full bg-black/55 border border-bank-gold/45 text-bank-gold text-[9px] font-royal font-bold uppercase tracking-wider">MIROBYTE ID</span>
              <span class="px-2 py-0.5 rounded-full bg-emerald-950/85 border border-emerald-500/40 text-emerald-300 text-[9px] font-semibold">${escapeHtml(vm.roleLabel)}</span>
              ${vm.systemKpi.rank ? `<span class="px-2 py-0.5 rounded-full bg-bank-gold/15 border border-bank-gold/50 text-bank-gold text-[9px] font-mono font-bold">#${vm.systemKpi.rank} в рейтинге</span>` : ''}
              ${season2026Pill}
              ${headerEmblemPill}
            </div>
            <h2 class="font-royal text-xl sm:text-3xl font-black ${nameCls} truncate">@${escapeHtml(vm.username)}</h2>
            <div class="text-xs text-bank-gold/95 font-medium flex items-center gap-1.5 flex-wrap">
              <i class="fa-solid fa-award text-[11px]"></i>
              <span>${escapeHtml(vm.customStatus)}</span>
              <span class="text-emerald-400/60">•</span>
              <span class="font-mono text-[10px] text-emerald-300/80">В банке с: ${escapeHtml(vm.registeredAt)}</span>
            </div>
          </div>
        </div>
        ${!isEditorPreview && !vm.isOwner ? `
          <div class="flex items-center gap-2 w-full sm:w-auto">
            <button type="button" onclick="quickTransferToProfileUser('${escapeJsAttr(vm.username)}')" class="tap-btn flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-700 text-emerald-950 font-royal font-black text-xs uppercase shadow-lg">
              <i class="fa-solid fa-paper-plane mr-1"></i> Перевести
            </button>
            <button type="button" onclick="quickMailToProfileUser('${escapeJsAttr(vm.username)}')" class="tap-btn flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-bank-darkest/90 hover:bg-bank-card border border-bank-gold/50 text-bank-gold font-royal font-bold text-xs uppercase">
              <i class="fa-solid fa-comments mr-1"></i> Телеграф
            </button>
          </div>
        ` : ''}
      </div>
    </div>
  `;

  // --- МОДУЛЬНЫЕ БЛОКИ В ПОРЯДКЕ blockOrder ---
  const renderedBlocksHtml = vm.blocks.map(b => {
    const hiddenBanner = !b.visible && editorEditMode
      ? `<div class="mb-2 px-2.5 py-1 rounded-xl bg-amber-950/70 border border-amber-500/40 text-amber-300 text-[10px] font-mono flex items-center justify-between">
           <span><i class="fa-solid fa-eye-slash mr-1"></i> Скрыто от посетителей (видно только в режиме редактирования)</span>
         </div>`
      : '';
    const dimCls = !b.visible && editorEditMode ? 'opacity-60 border-dashed' : '';

    if (b.id === 'system_kpi') {
      return `
        <div data-profile-block="system_kpi" class="bg-bank-surface/95 border border-bank-border rounded-3xl ${densityPad} guilloche-panel">
          <div class="flex items-center justify-between mb-2.5">
            <h3 class="font-royal text-xs sm:text-sm font-bold text-bank-gold flex items-center gap-1.5">
              <i class="fa-solid fa-shield-halved text-emerald-400"></i> Официальные показатели гражданина
            </h3>
            <span class="text-[9px] font-mono text-emerald-400/75 uppercase">Подтверждено банком</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="rm-kpi-pill">
              <span class="rm-kpi-bar bg-bank-gold"></span>
              <div class="min-w-0">
                <span class="text-[11px] font-medium text-emerald-400/75 block">Рейтинг</span>
                <span class="font-extrabold text-base sm:text-xl text-white rm-num">${vm.systemKpi.rank ? `#${vm.systemKpi.rank}` : '—'}</span>
              </div>
            </div>
            <div class="rm-kpi-pill">
              <span class="rm-kpi-bar bg-emerald-400"></span>
              <div class="min-w-0">
                <span class="text-[11px] font-medium text-emerald-400/75 block">Достижения</span>
                <span class="font-extrabold text-base sm:text-xl text-white rm-num">${vm.systemKpi.honorsUnlocked} / ${vm.systemKpi.honorsTotal}</span>
              </div>
            </div>
            <div class="rm-kpi-pill">
              <span class="rm-kpi-bar bg-amber-400"></span>
              <div class="min-w-0">
                <span class="text-[11px] font-medium text-emerald-400/75 block">Легендарных</span>
                <span class="font-extrabold text-base sm:text-xl text-white rm-num">♛ ${vm.systemKpi.legendaryCount}</span>
              </div>
            </div>
            <div class="rm-kpi-pill">
              <span class="rm-kpi-bar bg-sky-400"></span>
              <div class="min-w-0">
                <span class="text-[11px] font-medium text-emerald-400/75 block">Регистрация</span>
                <span class="font-bold text-xs sm:text-sm text-white truncate block">${escapeHtml(vm.systemKpi.registeredAt)}</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (b.id === 'honors') {
      return `
        <div data-profile-block="honors" class="bg-bank-surface/95 border border-bank-gold/45 rounded-3xl ${densityPad} guilloche-gold ${dimCls}">
          ${hiddenBanner}
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="font-royal text-xs sm:text-sm font-bold text-bank-gold flex items-center gap-1.5">
              <i class="fa-solid fa-award text-amber-400"></i> Избранные достижения MIROBYTE HONORS
            </h3>
            <button type="button" onclick="openHonorsCatalogModal('${escapeJsAttr(vm.username)}')" class="tap-btn px-2.5 py-1 rounded-xl bg-bank-darkest hover:bg-bank-card border border-bank-gold/45 text-bank-gold text-[10px] font-royal font-bold uppercase">
              Все (${vm.systemKpi.honorsUnlocked}/${vm.systemKpi.honorsTotal}) →
            </button>
          </div>
          ${vm.featuredHonors.length === 0
            ? `<div class="p-4 rounded-2xl bg-bank-darkest/80 border border-bank-border text-center text-xs text-emerald-400/70">Избранные достижения пока не выбраны.</div>`
            : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">${vm.featuredHonors.map(h => renderHonorBadgeChip(h, false)).join('')}</div>`}
        </div>
      `;
    }

    if (b.id === 'bio') {
      if (!vm.bio && !editorEditMode) return '';
      return `
        <div data-profile-block="bio" class="bg-bank-surface/95 border border-bank-border rounded-3xl ${densityPad} guilloche-panel ${dimCls}">
          ${hiddenBanner}
          <h3 class="font-royal text-xs sm:text-sm font-bold text-bank-gold flex items-center gap-1.5 mb-2">
            <i class="fa-solid fa-feather-pointed text-emerald-400"></i> О гражданине
          </h3>
          <p class="text-xs sm:text-sm text-emerald-100/90 leading-relaxed whitespace-pre-line">${vm.bio ? escapeHtml(vm.bio) : '<span class="text-emerald-400/50 italic">Биография не заполнена...</span>'}</p>
        </div>
      `;
    }

    if (b.id === 'finance') {
      const balStr = vm.finance.balance !== null ? formatBaity(vm.finance.balance) : 'Скрыто владельцем';
      const nwStr = vm.finance.netWorth !== null ? formatBaity(vm.finance.netWorth) : 'Скрыто владельцем';
      const inc = vm.finance.incomeBreakdown;
      const incHtml = inc ? `
        <div class="p-3 rounded-2xl bg-bank-darkest/85 border border-emerald-500/25 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] uppercase tracking-wider text-emerald-400/80 font-bold"><i class="fa-solid fa-chart-line mr-1"></i>Доход в час</span>
            <span class="font-mono font-black text-sm text-emerald-300">+${formatBaity(inc.totalHourly)}/ч</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px] font-mono text-emerald-200/85">
            <div>Бизнесы: <b>${formatBaity(inc.businessesHourly)}</b></div>
            <div>Недвиж.: <b>${formatBaity(inc.realEstateHourly)}</b></div>
            <div>Космос: <b>${formatBaity(inc.cosmosHourly)}</b></div>
            <div>Дивиденды: <b>${formatBaity(inc.dividendsHourly)}</b></div>
            <div>Питомцы: <b>${formatBaity(inc.petsHourly)}</b></div>
            <div class="text-amber-300">Бонус пит.: <b>+${Number(inc.petBonusPct || 0).toFixed(1)}%</b></div>
          </div>
        </div>
      ` : `
        <div class="p-2.5 rounded-2xl bg-bank-darkest/60 border border-bank-border/60 flex items-center justify-between text-[11px]">
          <span class="text-emerald-400/70">Доход в час</span>
          <span class="font-mono text-emerald-400/60">Скрыто владельцем</span>
        </div>
      `;
      const bgStyle = vm.cardBgImage ? `background-image: linear-gradient(135deg, rgba(2,6,4,0.72), rgba(5,17,12,0.82)), url('${escapeHtml(vm.cardBgImage)}');` : '';
      return `
        <div data-profile-block="finance" class="bg-bank-surface/95 border border-bank-border rounded-3xl ${densityPad} guilloche-panel ${dimCls} space-y-3">
          ${hiddenBanner}
          <div class="flex items-center justify-between">
            <h3 class="font-royal text-xs sm:text-sm font-bold text-bank-gold flex items-center gap-1.5">
              <i class="fa-solid fa-credit-card text-emerald-400"></i> Финансы и Именная Карта
            </h3>
            <span class="font-mono text-[10px] text-bank-gold/80">MB-${escapeHtml(vm.userKey.slice(0, 4).toUpperCase())}-2026</span>
          </div>
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
            <div style="${bgStyle}" class="lg:col-span-7 relative overflow-hidden rounded-2xl p-4 sm:p-5 border border-bank-gold/60 bg-gradient-to-br ${escapeHtml(cardThemeObj.gradient || 'from-[#081c15] to-[#020604]')} banknote-pattern bg-cover bg-center flex flex-col justify-between min-h-[145px] shadow-xl">
              <div class="flex items-center justify-between">
                <span class="px-2 py-0.5 rounded-full bg-black/60 border border-bank-gold/40 text-bank-gold text-[8px] font-royal uppercase font-bold tracking-widest">Mirobyte Royal Reserve</span>
                <span class="font-royal font-black text-lg text-bank-gold">฿</span>
              </div>
              <div class="my-2">
                <div class="text-[9px] uppercase tracking-wider text-emerald-300/80">Капитал на счёте</div>
                <div class="text-xl sm:text-2xl font-royal font-black text-white">${escapeHtml(balStr)}</div>
              </div>
              <div class="pt-2 border-t border-white/15 flex items-center justify-between text-[11px]">
                <span class="font-royal font-bold text-white uppercase">${escapeHtml(vm.username)}</span>
                <span class="font-mono text-[10px] text-bank-gold">${escapeHtml(vm.registeredAt)}</span>
              </div>
            </div>
            <div class="lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
              <div class="p-3 rounded-2xl bg-bank-darkest/90 border border-bank-gold/40 flex flex-col justify-center">
                <span class="text-[9px] uppercase text-emerald-400/75">Доступный баланс</span>
                <span class="font-royal font-black text-sm sm:text-lg text-bank-gold mt-0.5">${escapeHtml(balStr)}</span>
              </div>
              <div class="p-3 rounded-2xl bg-bank-darkest/90 border border-emerald-500/40 flex flex-col justify-center">
                <span class="text-[9px] uppercase text-emerald-400/75">Чистая стоимость активов</span>
                <span class="font-royal font-black text-sm sm:text-lg text-emerald-300 mt-0.5">${escapeHtml(nwStr)}</span>
              </div>
            </div>
          </div>
          ${incHtml}
        </div>
      `;
    }

    if (b.id === 'collections') {
      const allCols = [
        ...vm.collections.jewelry,
        ...vm.collections.art,
        ...vm.collections.stamps
      ];
      const shown = activeProfileCollectionsFilter === 'all'
        ? allCols
        : (vm.collections[activeProfileCollectionsFilter] || []);

      return `
        <div data-profile-block="collections" class="bg-bank-surface/95 border border-bank-border rounded-3xl ${densityPad} guilloche-panel ${dimCls} space-y-3">
          ${hiddenBanner}
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-royal text-xs sm:text-sm font-bold text-bank-gold flex items-center gap-1.5">
              <i class="fa-solid fa-gem text-pink-300"></i> Коллекции (${allCols.length})
            </h3>
            ${!isEditorPreview ? `
              <div class="flex items-center gap-1 flex-wrap">
                ${[
                  ['all', `Все (${allCols.length})`],
                  ['jewelry', `💎 Драгоценности (${vm.collections.jewelry.length})`],
                  ['art', `🎨 Картины (${vm.collections.art.length})`],
                  ['stamps', `📮 Марки (${vm.collections.stamps.length})`]
                ].map(([k, lbl]) => `
                  <button type="button" onclick="setProfileCollectionsFilter('${k}')" class="px-2 py-1 rounded-lg text-[10px] font-bold ${activeProfileCollectionsFilter === k ? 'bg-bank-gold text-black' : 'bg-bank-darkest text-emerald-300 border border-bank-border'}">${lbl}</button>
                `).join('')}
              </div>
            ` : ''}
          </div>
          ${shown.length === 0
            ? `<div class="p-4 rounded-2xl bg-bank-darkest/75 border border-bank-border text-center text-xs text-emerald-400/65">Открытых коллекционных предметов в этой категории пока нет.</div>`
            : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                ${shown.slice(0, 12).map(it => `
                  <div class="p-3 rounded-2xl bg-bank-darkest/90 border border-bank-border/90 hover:border-bank-gold/60 transition-all flex items-center gap-2.5">
                    ${it.artwork
                      ? `<img src="${escapeHtml(it.artwork)}" alt="" class="w-11 h-11 rounded-xl object-cover border border-bank-gold/40 flex-shrink-0">`
                      : `<div class="w-11 h-11 rounded-xl bg-bank-surface border border-bank-gold/40 text-bank-gold flex items-center justify-center flex-shrink-0"><i class="fa-solid fa-gem"></i></div>`}
                    <div class="min-w-0 flex-1">
                      <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(it.title)}</div>
                      <div class="text-[10px] text-emerald-300/75 truncate">${escapeHtml(it.subtitle)}</div>
                      ${it.price !== null ? `<div class="text-[10px] font-mono text-bank-gold mt-0.5">${escapeHtml(formatBaity(it.price))}</div>` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>`}
        </div>
      `;
    }

    if (b.id === 'purchases_assets') {
      const allAssets = [
        ...vm.assets.business,
        ...vm.assets.realestate,
        ...vm.assets.cosmos,
        ...vm.assets.garage
      ];
      const shown = activeProfileAssetsFilter === 'all'
        ? allAssets
        : (vm.assets[activeProfileAssetsFilter] || []);

      return `
        <div data-profile-block="purchases_assets" class="bg-bank-surface/95 border border-bank-border rounded-3xl ${densityPad} guilloche-panel ${dimCls} space-y-3">
          ${hiddenBanner}
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-royal text-xs sm:text-sm font-bold text-bank-gold flex items-center gap-1.5">
              <i class="fa-solid fa-box-open text-emerald-400"></i> Мои покупки и активы (${allAssets.length})
            </h3>
            <div class="flex items-center gap-1 flex-wrap">
              ${!isEditorPreview ? [
                ['all', `Все (${allAssets.length})`],
                ['business', `🏭 (${vm.assets.business.length})`],
                ['realestate', `🏢 (${vm.assets.realestate.length})`],
                ['cosmos', `🌌 (${vm.assets.cosmos.length})`],
                ['garage', `🏎️ (${vm.assets.garage.length})`]
              ].map(([k, lbl]) => `
                <button type="button" onclick="setProfileAssetsFilter('${k}')" class="px-2 py-1 rounded-lg text-[10px] font-bold ${activeProfileAssetsFilter === k ? 'bg-bank-gold text-black' : 'bg-bank-darkest text-emerald-300 border border-bank-border'}">${lbl}</button>
              `).join('') : ''}
              ${vm.isOwner && !isEditorPreview ? `
                <button type="button" onclick="openMarketDirect('purchases')" class="px-2.5 py-1 rounded-lg bg-bank-gold/15 border border-bank-gold/50 text-bank-gold text-[10px] font-bold">На Рынок →</button>
              ` : ''}
            </div>
          </div>
          ${shown.length === 0
            ? `<div class="p-4 rounded-2xl bg-bank-darkest/75 border border-bank-border text-center text-xs text-emerald-400/65">Открытых активов в этой категории пока нет.</div>`
            : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                ${shown.slice(0, 12).map(it => `
                  <div class="p-3 rounded-2xl bg-bank-darkest/90 border border-bank-border/90 hover:border-bank-gold/60 transition-all flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                      ${it.artwork
                        ? `<img src="${escapeHtml(it.artwork)}" alt="" class="w-10 h-10 rounded-xl object-cover border border-bank-gold/40 flex-shrink-0">`
                        : `<div class="w-10 h-10 rounded-xl bg-bank-surface border border-emerald-500/40 text-emerald-300 flex items-center justify-center flex-shrink-0"><i class="fa-solid ${escapeHtml(it.icon || 'fa-box')}"></i></div>`}
                      <div class="min-w-0">
                        <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(it.title)}</div>
                        <div class="text-[10px] text-emerald-300/75 truncate">${escapeHtml(it.subtitle)}</div>
                      </div>
                    </div>
                    ${it.canP2P && !isEditorPreview ? `
                      <button type="button" onclick="openP2PDirectOfferModal('${escapeJsAttr(vm.username)}', '${escapeJsAttr(it.category)}', '${escapeJsAttr(it.id)}', '${escapeJsAttr(it.title)}', ${Number(it.level || 1)}, ${Number(it.condition || 100)}, ${Number(it.price || 1000)})" class="tap-btn px-2 py-1 rounded-lg bg-bank-gold/15 hover:bg-bank-gold text-bank-gold hover:text-black border border-bank-gold/50 text-[9px] font-bold uppercase whitespace-nowrap">
                        P2P
                      </button>
                    ` : ''}
                  </div>
                `).join('')}
              </div>`}
        </div>
      `;
    }

    return '';
  }).join('');

  return `<div class="mb-profile-doc mb-accent-${escapeHtml(ps.accentPreset)} ${spaceCls}">${headerHtml}${renderedBlocksHtml}</div>`;
}

// -------------------------------------------------------------------------
// ПУБЛИЧНАЯ СТРАНИЦА ПРОФИЛЯ (/profile) + ОБРАТНАЯ СОВМЕСТИМОСТЬ
// -------------------------------------------------------------------------
export function openProfilePage(username) {
  if (!Core) return;
  const targetName = username || Core.state.currentUser;
  if (!targetName) return;
  const targetUser = (Core.state.isDemoMode && normalizeLogin(targetName) === normalizeLogin(Core.state.currentUser || ''))
    ? Core.createDemoGuestProfile()
    : Core.findUser(targetName);
  if (!targetUser) {
    Core.showToast('Профиль гражданина не найден.', 'error');
    return;
  }

  if (Core.state.currentRoute && Core.state.currentRoute !== '/profile') {
    previousRouteBeforeProfile = Core.state.currentRoute;
  }
  activeProfileUsername = targetUser.username;
  Core.state.activeProfileUsername = targetUser.username;
  Core.state.pendingDeepLinkProfileUser = null;
  profileOwnerVisitorPreview = false;
  activeProfileCollectionsFilter = 'all';
  activeProfileAssetsFilter = 'all';

  Core.navigateRoute('/profile');
}

export function renderActiveProfilePage() {
  if (!Core) return;
  const container = document.getElementById('profilePageMainContent');
  const ownerBar = document.getElementById('profilePageOwnerBar');
  if (!container) return;

  const targetName = Core.state.activeProfileUsername || activeProfileUsername || Core.state.currentUser;
  const targetUser = (Core.state.isDemoMode && (!targetName || normalizeLogin(targetName) === normalizeLogin(Core.state.currentUser || '')))
    ? Core.createDemoGuestProfile()
    : Core.findUser(targetName);
  if (targetUser) {
    activeProfileUsername = targetUser.username;
    Core.state.activeProfileUsername = targetUser.username;
  }

  if (!targetUser) {
    container.innerHTML = `<div class="p-8 rounded-3xl bg-bank-surface border border-bank-border text-center text-sm text-emerald-300">Профиль не найден.</div>`;
    if (ownerBar) ownerBar.classList.add('hidden');
    return;
  }

  const vm = buildPublicProfileViewModel(targetUser, Core.state.currentUser, null, Core.appData, {
    asVisitor: profileOwnerVisitorPreview
  });

  if (ownerBar) {
    const showOwnerTools = vm.isOwner && !Core.state.isDemoMode;
    ownerBar.classList.toggle('hidden', !showOwnerTools);
    const visitorToggleBtn = document.getElementById('profilePageVisitorToggleBtn');
    if (visitorToggleBtn) {
      visitorToggleBtn.innerHTML = profileOwnerVisitorPreview
        ? '<i class="fa-solid fa-eye-slash mr-1"></i> Вернуться в режим владельца'
        : '<i class="fa-solid fa-eye mr-1"></i> Глазами посетителя';
      visitorToggleBtn.className = profileOwnerVisitorPreview
        ? 'tap-btn px-3 py-1.5 rounded-xl bg-amber-500 text-black font-royal font-black text-[10px] sm:text-xs uppercase shadow-md'
        : 'tap-btn px-3 py-1.5 rounded-xl bg-bank-darkest hover:bg-bank-card border border-bank-gold/50 text-bank-gold font-royal font-bold text-[10px] sm:text-xs uppercase';
    }
  }

  container.innerHTML = renderProfileDocumentHtml(vm, { isEditorPreview: false, editorEditMode: false });
}

export function toggleProfileOwnerVisitorPreview() {
  profileOwnerVisitorPreview = !profileOwnerVisitorPreview;
  renderActiveProfilePage();
}

export function copyActiveProfileLink() {
  if (!activeProfileUsername) return;
  const url = `${window.location.origin}${window.location.pathname}#/profile/${encodeURIComponent(activeProfileUsername)}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => Core?.showToast('Ссылка на профиль скопирована!', 'success')).catch(() => Core?.showToast(url, 'info'));
  } else {
    Core?.showToast(url, 'info');
  }
}

export function navigateBackFromProfile() {
  if (!Core) return;
  Core.navigateRoute(previousRouteBeforeProfile || '/');
}

export function openProfileEditorFromOwnProfile() {
  if (!Core) return;
  Core.navigateRoute('/settings');
  if (typeof window.switchSettingsCategory === 'function') window.switchSettingsCategory('profile');
  initProfileVisualEditor();
}

export function setProfileCollectionsFilter(cat) {
  activeProfileCollectionsFilter = cat || 'all';
  renderActiveProfilePage();
}

export function setProfileAssetsFilter(cat) {
  activeProfileAssetsFilter = cat || 'all';
  renderActiveProfilePage();
}

export function quickTransferToProfileUser(username) {
  if (!Core) return;
  Core.navigateRoute('/');
  Core.navigateTab('dashboard');
  const inp = document.getElementById('transferTarget');
  if (inp) { inp.value = username; inp.focus(); }
}

export function quickMailToProfileUser(username) {
  if (!Core) return;
  Core.navigateRoute('/');
  Core.navigateTab('mail');
  if (typeof window.selectTelegraphDialogPeer === 'function') window.selectTelegraphDialogPeer(username);
}

// -------------------------------------------------------------------------
// ВИЗУАЛЬНЫЙ РЕДАКТОР ПРОФИЛЯ (НАСТРОЙКИ → НАСТРОЙКА ПРОФИЛЯ)
// -------------------------------------------------------------------------
export function initProfileVisualEditor(forceResetDraft = false) {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.state.isDemoMode ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
  if (!u) return;

  const currentNorm = normalizeExtendedProfileSettings(u.profileSettings);
  currentNorm._avatarFrame = String(u.avatarFrame || 'default');
  const snapJson = JSON.stringify(currentNorm);

  if (forceResetDraft || !editorDraft || editorOriginalJson !== snapJson) {
    editorDraft = JSON.parse(snapJson);
    editorOriginalJson = snapJson;
  }
  renderProfileVisualEditor();
}

function isEditorDirty() {
  return Boolean(editorDraft && JSON.stringify(editorDraft) !== editorOriginalJson);
}

export function setProfileEditorTab(tab) {
  const normalized = (tab === 'decor' || !tab) ? 'appearance' : tab;
  editorActivePanelTab = normalized;
  renderProfileVisualEditor();
}

export function setProfileEditorPreviewMode(mode) {
  editorPreviewMode = mode === 'visitor' ? 'visitor' : 'edit';
  renderProfileVisualEditor();
}

export function setProfileEditorMobilePane(pane) {
  editorMobilePane = pane === 'preview' ? 'preview' : 'settings';
  renderProfileVisualEditor();
}

export function updateProfileDraftField(field, value) {
  if (!editorDraft) return;
  if (field === 'bio') editorDraft.bio = String(value || '').slice(0, 280);
  else if (field === 'displayNameStyle') editorDraft.displayNameStyle = String(value || 'default');
  else if (field === 'bannerPreset') editorDraft.bannerPreset = String(value || 'emerald_royal');
  else if (field === 'accentPreset') editorDraft.accentPreset = String(value || 'gold');
  else if (field === 'layoutDensity') editorDraft.layoutDensity = value === 'compact' ? 'compact' : 'comfortable';
  else if (field === '_avatarFrame') editorDraft._avatarFrame = String(value || 'default');
  else if (field === 'headerBgDesignId') editorDraft.headerBgDesignId = String(value || 'none');
  else if (field === 'headerEmblemId') editorDraft.headerEmblemId = String(value || 'none');
  renderProfileVisualEditor();
}

export function toggleProfileDraftVisibility(blockId) {
  if (!editorDraft || blockId === 'system_kpi') return;
  editorDraft.visibility[blockId] = !editorDraft.visibility[blockId];
  if (blockId === 'bio') editorDraft.privacy.showBio = editorDraft.visibility.bio;
  if (blockId === 'collections') editorDraft.privacy.showCollection = editorDraft.visibility.collections;
  renderProfileVisualEditor();
}

export function toggleProfileDraftPrivacy(key) {
  if (!editorDraft || !editorDraft.privacy) return;
  editorDraft.privacy[key] = !editorDraft.privacy[key];
  renderProfileVisualEditor();
}

export function moveProfileDraftBlock(blockId, delta) {
  if (!editorDraft || !Array.isArray(editorDraft.blockOrder)) return;
  const arr = editorDraft.blockOrder;
  const idx = arr.indexOf(blockId);
  const nextIdx = idx + delta;
  if (idx < 0 || nextIdx < 0 || nextIdx >= arr.length) return;
  const [item] = arr.splice(idx, 1);
  arr.splice(nextIdx, 0, item);
  renderProfileVisualEditor();
}

export function reorderProfileDraftBlock(fromId, toId) {
  if (!editorDraft || !fromId || !toId || fromId === toId) return;
  const arr = editorDraft.blockOrder;
  const fromIdx = arr.indexOf(fromId);
  const toIdx = arr.indexOf(toId);
  if (fromIdx < 0 || toIdx < 0) return;
  const [moved] = arr.splice(fromIdx, 1);
  arr.splice(toIdx, 0, moved);
  renderProfileVisualEditor();
}

export function toggleProfileDraftHonor(honorId) {
  if (!editorDraft) return;
  const list = Array.isArray(editorDraft.featuredHonors) ? [...editorDraft.featuredHonors] : [];
  if (list.includes(honorId)) {
    editorDraft.featuredHonors = list.filter(id => id !== honorId);
  } else {
    if (list.length >= 6) {
      Core?.showToast('Максимум 6 избранных достижений в витрине.', 'info');
      return;
    }
    list.push(honorId);
    editorDraft.featuredHonors = list;
  }
  renderProfileVisualEditor();
}

export function moveProfileDraftHonor(honorId, delta) {
  if (!editorDraft || !Array.isArray(editorDraft.featuredHonors)) return;
  const arr = editorDraft.featuredHonors;
  const idx = arr.indexOf(honorId);
  const nextIdx = idx + delta;
  if (idx < 0 || nextIdx < 0 || nextIdx >= arr.length) return;
  const [item] = arr.splice(idx, 1);
  arr.splice(nextIdx, 0, item);
  renderProfileVisualEditor();
}

export function discardProfileEditorDraft() {
  initProfileVisualEditor(true);
  Core?.showToast('Несохранённые изменения отменены.', 'info');
}

export function resetProfileEditorToDefault() {
  if (!Core || !Core.state.currentUser) return;
  const u = Core.state.isDemoMode ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
  editorDraft = normalizeExtendedProfileSettings({});
  editorDraft._avatarFrame = String(u?.avatarFrame || 'default');
  renderProfileVisualEditor();
  Core.showToast('Компоновка сброшена к стандартной. Нажмите «Сохранить изменения».', 'info');
}

export async function saveProfileEditorDraft(btnEl = null) {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser || !editorDraft) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  // Проверяем, что в featuredHonors сохраняются только реально открытые достижения
  const verifiedFeatured = getVerifiedFeaturedHonors(u, editorDraft.featuredHonors, Core.appData).map(h => h.id);
  const nextFrame = editorDraft._avatarFrame || 'default';
  const ownedFrames = Array.isArray(u.ownedFrames) ? u.ownedFrames : [];
  const canUseFrame = nextFrame === 'default' || ownedFrames.includes(nextFrame);

  const ownedDesigns = Array.isArray(u.ownedCardDesigns) ? u.ownedCardDesigns : [];
  const reqBgId = String(editorDraft.headerBgDesignId || 'none');
  const isOwnedPhBg = reqBgId.startsWith(PROFILE_HEADER_PREFIX) && hasOwnedProfileHeader(u, reqBgId.slice(PROFILE_HEADER_PREFIX.length));
  const safeHeaderBgDesignId = (reqBgId === 'none' || isOwnedPhBg || (reqBgId === 'own_card_bg' && sanitizeImageUrl(u.cardBgImage)) || ownedDesigns.includes(reqBgId))
    ? reqBgId : 'none';
  const existingOwnedHeaderBgs = u.profileSettings?.ownedHeaderBgs && typeof u.profileSettings.ownedHeaderBgs === 'object'
    ? u.profileSettings.ownedHeaderBgs : null;

  const reqEmbId = String(editorDraft.headerEmblemId || 'none');
  const safeHeaderEmblemId = (reqEmbId === 'none' || Boolean(u.ownedDecorations?.[reqEmbId])) ? reqEmbId : 'none';

  const existingSiteTheme = String(u.profileSettings?.siteTheme || editorDraft.siteTheme || '').trim();

  const payload = cleanFirebaseObject({
    bio: String(editorDraft.bio || '').slice(0, 280),
    displayNameStyle: editorDraft.displayNameStyle || 'default',
    bannerPreset: editorDraft.bannerPreset || 'emerald_royal',
    accentPreset: editorDraft.accentPreset || 'gold',
    headerBgDesignId: safeHeaderBgDesignId,
    headerEmblemId: safeHeaderEmblemId,
    ...(existingSiteTheme ? { siteTheme: existingSiteTheme } : {}),
    ...(existingOwnedHeaderBgs ? { ownedHeaderBgs: existingOwnedHeaderBgs } : {}),
    layoutDensity: editorDraft.layoutDensity === 'compact' ? 'compact' : 'comfortable',
    blockOrder: editorDraft.blockOrder,
    visibility: {
      system_kpi: true,
      honors: Boolean(editorDraft.visibility.honors),
      bio: Boolean(editorDraft.visibility.bio),
      finance: Boolean(editorDraft.visibility.finance),
      collections: Boolean(editorDraft.visibility.collections),
      purchases_assets: Boolean(editorDraft.visibility.purchases_assets)
    },
    privacy: {
      showBio: Boolean(editorDraft.visibility.bio),
      showBalance: Boolean(editorDraft.privacy.showBalance),
      showCollection: Boolean(editorDraft.visibility.collections),
      showStamps: Boolean(editorDraft.privacy.showStamps),
      showArt: Boolean(editorDraft.privacy.showArt),
      showJewelry: Boolean(editorDraft.privacy.showJewelry),
      showCars: Boolean(editorDraft.privacy.showCars),
      showOtherAssets: Boolean(editorDraft.privacy.showOtherAssets),
      showCollectionValue: Boolean(editorDraft.privacy.showCollectionValue),
      showIncome: editorDraft.privacy.showIncome !== false
    },
    featuredHonors: verifiedFeatured,
    showcaseOrder: editorDraft.showcaseOrder || ['business', 'realestate', 'cosmos', 'garage', 'art', 'stamps', 'jewelry'],
    hiddenItemIds: Array.isArray(editorDraft.hiddenItemIds) ? editorDraft.hiddenItemIds.slice(0, 100) : []
  });

  const uKey = normalizeLogin(u.username);
  if (btnEl) btnEl.disabled = true;
  try {
    await Core.db.ref(`bankData/users/${uKey}/profileSettings`).set(payload);
    if (canUseFrame && nextFrame !== (u.avatarFrame || 'default')) {
      const dbFrameVal = nextFrame === 'default' ? null : nextFrame;
      await Core.db.ref(`bankData/users/${uKey}/avatarFrame`).set(dbFrameVal);
      u.avatarFrame = dbFrameVal;
      if (typeof Core.applyEquippedDecorationsToDashboard === 'function') {
        Core.applyEquippedDecorationsToDashboard(u);
      }
      if (typeof Core.requestRender === 'function') {
        Core.requestRender();
      }
    }
    u.profileSettings = payload;
    const savedNorm = normalizeExtendedProfileSettings(payload);
    savedNorm._avatarFrame = String(u.avatarFrame || 'default');
    editorDraft = JSON.parse(JSON.stringify(savedNorm));
    editorOriginalJson = JSON.stringify(savedNorm);
    Core.showToast('Настройки профиля успешно сохранены!', 'success');
    renderProfileVisualEditor();
    if (Core.state.currentRoute === '/profile') renderActiveProfilePage();
    if (typeof window !== 'undefined') {
      if (typeof window.renderSettingsProfileHeadersBlock === 'function') window.renderSettingsProfileHeadersBlock();
      if (typeof window.renderProfileHeadersShop === 'function') window.renderProfileHeadersShop();
    }
  } catch (err) {
    Core.showToast('Ошибка сохранения профиля. Проверьте соединение.', 'error');
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

export function renderProfileVisualEditor() {
  const root = document.getElementById('profileVisualEditorRoot');
  if (!root || !Core || !Core.state.currentUser) return;
  const u = Core.state.isDemoMode ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
  if (!u) return;
  if (!editorDraft) initProfileVisualEditor();

  const dirty = isEditorDirty();
  const previewUser = { ...u, avatarFrame: editorDraft._avatarFrame || u.avatarFrame || 'default' };
  const previewVm = buildPublicProfileViewModel(previewUser, u.username, editorDraft, Core.appData, {
    asVisitor: editorPreviewMode === 'visitor',
    editorEditMode: editorPreviewMode === 'edit'
  });

  const honorsEval = evaluateUserHonors(u, Core.appData);
  const unlockedHonors = honorsEval.list.filter(h => h.unlocked);
  const ownedFrames = Array.isArray(u.ownedFrames) ? u.ownedFrames : [];
  const availableFrames = [
    { id: 'default', name: 'Стандартная (Изумруд)' },
    ...PRIVILEGE_FRAMES_CATALOG.filter(f => ownedFrames.includes(f.id)).map(f => ({ id: f.id, name: f.name }))
  ];

  let panelBodyHtml = '';

  if (editorActivePanelTab === 'appearance' || editorActivePanelTab === 'decor') {
    const ownedDesigns = Array.isArray(u.ownedCardDesigns) ? u.ownedCardDesigns : [];
    const ownedDecs = Object.entries(u.ownedDecorations || {}).filter(([, d]) => Boolean(d));
    const customDesigns = Core?.appData?.customCardDesigns || Core?.appData?.settings?.customCardDesigns || {};
    const curFrame = editorDraft._avatarFrame || u.avatarFrame || 'default';
    const curBg = editorDraft.headerBgDesignId || 'none';
    const curEmb = editorDraft.headerEmblemId || 'none';

    const frameOptions = [{ id: 'default', name: 'Стандартная (Изумруд)', badge: '' }];
    PRIVILEGE_FRAMES_CATALOG.forEach(f => {
      if (ownedFrames.includes(f.id)) frameOptions.push({ id: f.id, name: f.name, badge: f.badgeEmoji || '' });
    });

    const bgOptions = [{ id: 'none', name: 'Градиентный баннер (без фото-фона)', image: '', badge: '' }];
    const ownedPhIds = getUserOwnedProfileHeaderIds(u);
    ownedPhIds.forEach(phId => {
      const phMeta = getProfileHeaderById(phId, Core?.appData?.settings?.customProfileHeaders);
      if (phMeta) {
        const col = getCollectionMeta(phMeta.collection);
        bgOptions.push({
          id: `${PROFILE_HEADER_PREFIX}${phMeta.id}`,
          name: phMeta.title,
          image: phMeta.image,
          badge: `${col.icon} ${col.title}`
        });
      }
    });
    if (sanitizeImageUrl(u.cardBgImage)) {
      bgOptions.push({ id: 'own_card_bg', name: 'Персональный фон банковской карты', image: sanitizeImageUrl(u.cardBgImage), badge: 'Карта' });
    }
    ownedDesigns.forEach(dId => {
      const meta = customDesigns[dId];
      if (meta && sanitizeImageUrl(meta.image || meta.bgImage)) {
        bgOptions.push({ id: dId, name: meta.title || meta.name || dId, image: sanitizeImageUrl(meta.image || meta.bgImage), badge: 'Дизайн карты' });
      }
    });

    panelBodyHtml = `
      <div class="space-y-4">
        <div class="p-2.5 rounded-xl bg-bank-darkest/80 border border-bank-gold/40 text-[11px] text-emerald-200 flex items-center justify-between gap-2">
          <span>Единое оформление профиля: фон, рамка, знак и стиль видны сразу в предпросмотре.</span>
          <button type="button" onclick="openMarketDirect('privileges')" class="text-[10px] font-bold text-bank-gold hover:underline whitespace-nowrap">Магазин →</button>
        </div>

        <!-- 1. Купленные фоны шапки и украшения профиля -->
        <div>
          <div class="flex items-center justify-between mb-1.5 gap-2">
            <label class="text-[10px] uppercase font-bold text-emerald-400">Украшения профиля / Фон шапки (${bgOptions.length})</label>
            <button type="button" onclick="openMarketDirect('privileges'); setTimeout(() => window.switchCustomizationSubTab && window.switchCustomizationSubTab('headers'), 60);" class="text-[10px] font-bold text-bank-gold hover:underline whitespace-nowrap">🖼️ Купить фоны →</button>
          </div>
          <div class="space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar pr-1">
            ${bgOptions.map(b => `
              <button type="button" onclick="updateProfileDraftField('headerBgDesignId', '${escapeJsAttr(b.id)}')" class="w-full px-2.5 py-2 rounded-xl border text-left text-[11px] font-bold transition-all flex items-center justify-between gap-2 ${curBg === b.id ? 'border-bank-gold bg-bank-card text-bank-gold' : 'border-bank-border bg-bank-darkest text-emerald-100 hover:border-bank-gold/50'}">
                <div class="flex items-center gap-2 min-w-0">
                  ${b.image ? `<span class="w-10 h-6 rounded-md bg-cover bg-center border border-white/15 flex-shrink-0" style="background-image:url('${escapeHtml(b.image)}')"></span>` : `<span class="w-10 h-6 rounded-md bg-bank-surface border border-bank-border flex items-center justify-center text-[10px] flex-shrink-0">✨</span>`}
                  <div class="min-w-0">
                    <div class="truncate">${escapeHtml(b.name)}</div>
                    ${b.badge ? `<div class="text-[9px] text-emerald-400/80 font-normal truncate">${escapeHtml(b.badge)}</div>` : ''}
                  </div>
                </div>
                ${curBg === b.id ? '<i class="fa-solid fa-check text-[10px] flex-shrink-0"></i>' : ''}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- 2. Градиентный баннер и цветовой акцент -->
        <div>
          <label class="text-[10px] uppercase font-bold text-emerald-400 block mb-1.5">Базовый градиент шапки</label>
          <div class="grid grid-cols-2 gap-2">
            ${PROFILE_BANNER_PRESETS.map(p => `
              <button type="button" onclick="updateProfileDraftField('bannerPreset', '${p.id}')" class="p-2 rounded-xl border text-left transition-all ${editorDraft.bannerPreset === p.id ? 'border-bank-gold bg-bank-card shadow-md' : 'border-bank-border bg-bank-darkest hover:border-bank-gold/50'}">
                <div class="h-5 rounded-lg ${p.cls} border border-white/10 mb-1"></div>
                <div class="text-[10px] font-bold text-white truncate">${escapeHtml(p.label)}</div>
              </button>
            `).join('')}
          </div>
        </div>

        <div>
          <label class="text-[10px] uppercase font-bold text-emerald-400 block mb-1.5">Цветовой акцент</label>
          <div class="grid grid-cols-2 gap-2">
            ${PROFILE_ACCENT_PRESETS.map(a => `
              <button type="button" onclick="updateProfileDraftField('accentPreset', '${a.id}')" class="px-2.5 py-2 rounded-xl border flex items-center gap-2 text-left transition-all ${editorDraft.accentPreset === a.id ? 'border-bank-gold bg-bank-card' : 'border-bank-border bg-bank-darkest hover:border-bank-gold/50'}">
                <span class="w-3.5 h-3.5 rounded-full flex-shrink-0" style="background:${a.swatch}"></span>
                <span class="text-[11px] font-bold text-white truncate">${escapeHtml(a.label)}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- 3. Рамка аватара (с живым предпросмотром на реальном аватаре игрока) -->
        <div>
          <label class="text-[10px] uppercase font-bold text-emerald-400 block mb-1.5">Рамка аватара (${frameOptions.length})</label>
          ${(() => {
            const safeAv = sanitizeImageUrl(u.avatar);
            const curFrameObj = frameOptions.find(x => x.id === curFrame) || frameOptions[0];
            const curFCls = getAvatarFrameClass(curFrame);
            const curFEmoji = getAvatarFrameCornerEmoji(curFrame);
            const avInner = safeAv
              ? `<img src="${escapeHtml(safeAv)}" alt="" class="w-full h-full object-cover rounded-full">`
              : `<i class="fa-solid fa-user text-bank-gold text-sm"></i>`;
            return `
            <div class="mb-2 p-2.5 rounded-xl bg-bank-darkest/90 border border-bank-gold/35 flex items-center gap-3">
              <div class="relative flex-shrink-0">
                <div class="w-12 h-12 rounded-2xl overflow-hidden bg-black flex items-center justify-center ${curFCls}">
                  ${safeAv ? `<img src="${escapeHtml(safeAv)}" alt="" class="w-full h-full object-cover">` : `<i class="fa-solid fa-user text-bank-gold text-base"></i>`}
                </div>
                ${curFEmoji ? `<span class="avatar-corner-badge">${escapeHtml(curFEmoji)}</span>` : ''}
              </div>
              <div class="min-w-0 flex-1">
                <div class="text-[10px] text-emerald-400/80 uppercase font-bold">Предпросмотр на вашем аватаре</div>
                <div class="text-xs font-royal font-black text-bank-gold truncate">${escapeHtml(curFrameObj?.badge ? curFrameObj.badge + ' ' : '')}${escapeHtml(curFrameObj?.name || 'Стандартная')}</div>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto custom-scrollbar pr-1">
              ${frameOptions.map(f => {
                const fCls = getAvatarFrameClass(f.id);
                const fEmoji = getAvatarFrameCornerEmoji(f.id);
                return `
                <button type="button" onclick="updateProfileDraftField('_avatarFrame', '${escapeJsAttr(f.id)}')" class="px-2.5 py-2 rounded-xl border text-left text-[11px] font-bold transition-all flex items-center justify-between gap-2 ${curFrame === f.id ? 'border-bank-gold bg-bank-card text-bank-gold' : 'border-bank-border bg-bank-darkest text-emerald-100 hover:border-bank-gold/50'}">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="relative w-7 h-7 rounded-full flex items-center justify-center bg-black overflow-visible flex-shrink-0 ${fCls}">
                      <span class="w-full h-full rounded-full overflow-hidden flex items-center justify-center">${avInner}</span>
                      ${fEmoji ? `<span class="absolute -bottom-1 -right-1 text-[9px] leading-none">${escapeHtml(fEmoji)}</span>` : ''}
                    </span>
                    <span class="truncate">${escapeHtml(f.badge ? f.badge + ' ' : '')}${escapeHtml(f.name)}</span>
                  </div>
                  ${curFrame === f.id ? '<i class="fa-solid fa-check text-[10px] flex-shrink-0"></i>' : ''}
                </button>
              `;
              }).join('')}
            </div>`;
          })()}
        </div>

        <!-- 4. Декоративный знак в шапке -->
        <div>
          <label class="text-[10px] uppercase font-bold text-emerald-400 block mb-1.5">Декоративный знак в шапке (${ownedDecs.length} в коллекции)</label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
            <button type="button" onclick="updateProfileDraftField('headerEmblemId', 'none')" class="px-2.5 py-2 rounded-xl border text-left text-[11px] font-bold transition-all ${curEmb === 'none' ? 'border-bank-gold bg-bank-card text-bank-gold' : 'border-bank-border bg-bank-darkest text-emerald-200 hover:border-bank-gold/50'}">
              Без знака в шапке
            </button>
            ${ownedDecs.map(([instId, dec]) => {
              const s = dec?.snapshot || {};
              return `
                <button type="button" onclick="updateProfileDraftField('headerEmblemId', '${escapeJsAttr(instId)}')" class="px-2.5 py-2 rounded-xl border text-left text-[11px] font-bold transition-all flex items-center gap-2 ${curEmb === instId ? 'border-bank-gold bg-bank-card text-bank-gold' : 'border-bank-border bg-bank-darkest text-emerald-100 hover:border-bank-gold/50'}">
                  <span class="w-6 h-6 rounded-lg bg-bank-surface border border-bank-gold/30 flex items-center justify-center text-sm flex-shrink-0">${escapeHtml(s.sticker || '💎')}</span>
                  <span class="truncate">${escapeHtml(s.title || 'Драгоценность')}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <!-- 5. Стиль имени, плотность и биография -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label class="text-[10px] uppercase font-bold text-emerald-400 block mb-1">Стиль имени</label>
            <select onchange="updateProfileDraftField('displayNameStyle', this.value)" class="w-full bg-bank-darkest border border-bank-border rounded-xl px-2.5 py-2 text-xs text-white focus:border-bank-gold focus:outline-none">
              <option value="default" ${editorDraft.displayNameStyle === 'default' ? 'selected' : ''}>Классический</option>
              <option value="royal" ${editorDraft.displayNameStyle === 'royal' ? 'selected' : ''}>Королевский (Золотой)</option>
              <option value="emerald" ${editorDraft.displayNameStyle === 'emerald' ? 'selected' : ''}>Изумрудный</option>
            </select>
          </div>
          <div>
            <label class="text-[10px] uppercase font-bold text-emerald-400 block mb-1">Плотность композиции</label>
            <select onchange="updateProfileDraftField('layoutDensity', this.value)" class="w-full bg-bank-darkest border border-bank-border rounded-xl px-2.5 py-2 text-xs text-white focus:border-bank-gold focus:outline-none">
              <option value="comfortable" ${editorDraft.layoutDensity !== 'compact' ? 'selected' : ''}>Просторный</option>
              <option value="compact" ${editorDraft.layoutDensity === 'compact' ? 'selected' : ''}>Компактный</option>
            </select>
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="text-[10px] uppercase font-bold text-emerald-400">О себе / Биография</label>
            <span class="text-[9px] font-mono text-emerald-400/75">${(editorDraft.bio || '').length}/280</span>
          </div>
          <textarea rows="3" maxlength="280" oninput="updateProfileDraftField('bio', this.value)" placeholder="Кратко о себе, интересах или торговых предложениях..." class="w-full bg-bank-darkest border border-bank-border focus:border-bank-gold rounded-xl p-2.5 text-xs text-white focus:outline-none">${escapeHtml(editorDraft.bio || '')}</textarea>
        </div>
      </div>
    `;
  } else if (editorActivePanelTab === 'blocks') {
    panelBodyHtml = `
      <div class="space-y-2">
        <p class="text-[11px] text-emerald-300/80">Перетаскивайте блоки мышью или за ручку <b class="text-bank-gold">⠿</b> на телефоне, либо используйте кнопки ↑ / ↓. Шапка профиля всегда закреплена сверху.</p>
        <div class="p-2.5 rounded-xl bg-bank-darkest/70 border border-bank-gold/40 flex items-center justify-between opacity-85">
          <div class="flex items-center gap-2 text-xs text-bank-gold font-bold">
            <i class="fa-solid fa-lock text-[10px]"></i> Шапка профиля (закреплено)
          </div>
          <span class="text-[9px] font-mono text-emerald-400 uppercase">Всегда №1</span>
        </div>
        <div id="profileEditorBlocksSortable" class="space-y-1.5">
          ${editorDraft.blockOrder.map((blockId, idx) => {
            const meta = PROFILE_MOVABLE_BLOCKS.find(b => b.id === blockId);
            if (!meta) return '';
            const vis = meta.required ? true : Boolean(editorDraft.visibility[blockId]);
            return `
              <div data-block-id="${blockId}" draggable="true" class="mb-editor-block-row p-2.5 rounded-xl bg-bank-darkest border border-bank-border hover:border-bank-gold/60 flex items-center justify-between gap-2 transition-all">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span data-drag-handle="${blockId}" class="mb-drag-handle cursor-grab active:cursor-grabbing px-1.5 py-1 rounded-lg bg-bank-surface text-bank-gold/80 text-xs select-none" title="Перетащить блок">⠿</span>
                  <div class="min-w-0">
                    <div class="text-xs font-bold text-white truncate flex items-center gap-1.5">
                      <i class="fa-solid ${meta.icon} text-emerald-400 text-[10px]"></i>
                      <span>${escapeHtml(meta.label)}</span>
                      ${!vis ? '<span class="text-[8px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-950 text-amber-300">Скрыт</span>' : ''}
                    </div>
                    <div class="text-[9px] text-emerald-400/70 truncate">${escapeHtml(meta.desc)}</div>
                  </div>
                </div>
                <div class="flex items-center gap-1 flex-shrink-0">
                  <button type="button" onclick="moveProfileDraftBlock('${blockId}', -1)" ${idx === 0 ? 'disabled' : ''} class="w-7 h-7 rounded-lg bg-bank-surface border border-bank-border text-emerald-200 hover:border-bank-gold disabled:opacity-30 text-[10px]">↑</button>
                  <button type="button" onclick="moveProfileDraftBlock('${blockId}', 1)" ${idx === editorDraft.blockOrder.length - 1 ? 'disabled' : ''} class="w-7 h-7 rounded-lg bg-bank-surface border border-bank-border text-emerald-200 hover:border-bank-gold disabled:opacity-30 text-[10px]">↓</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (editorActivePanelTab === 'visibility') {
    panelBodyHtml = `
      <div class="space-y-3">
        <div class="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/35 text-[11px] text-emerald-200">
          Скрытые секции и приватные финансы <b>полностью исключаются</b> из публичного профиля посетителей. Официальный рейтинг и системные показатели остаются достоверными.
        </div>
        <div class="space-y-1.5">
          ${PROFILE_MOVABLE_BLOCKS.filter(b => !b.required).map(meta => {
            const on = Boolean(editorDraft.visibility[meta.id]);
            return `
              <label class="p-2.5 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between gap-2 cursor-pointer">
                <div class="min-w-0">
                  <div class="text-xs font-bold text-white">${escapeHtml(meta.label)}</div>
                  <div class="text-[9px] text-emerald-400/70">${escapeHtml(meta.desc)}</div>
                </div>
                <input type="checkbox" ${on ? 'checked' : ''} onchange="toggleProfileDraftVisibility('${meta.id}')" class="w-4 h-4 accent-emerald-500 rounded">
              </label>
            `;
          }).join('')}
        </div>
        <div class="pt-2 border-t border-bank-border space-y-1.5">
          <div class="text-[10px] uppercase font-bold text-bank-gold">Приватность финансов</div>
          <label class="p-2 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between text-xs text-emerald-100 cursor-pointer">
            <span>Показывать баланс счёта</span>
            <input type="checkbox" ${editorDraft.privacy.showBalance ? 'checked' : ''} onchange="toggleProfileDraftPrivacy('showBalance')" class="w-4 h-4 accent-emerald-500">
          </label>
          <label class="p-2 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between text-xs text-emerald-100 cursor-pointer">
            <span>Показывать чистую стоимость активов</span>
            <input type="checkbox" ${editorDraft.privacy.showCollectionValue ? 'checked' : ''} onchange="toggleProfileDraftPrivacy('showCollectionValue')" class="w-4 h-4 accent-emerald-500">
          </label>
          <label class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-bank-darkest border border-bank-border cursor-pointer">
            <span class="text-xs text-emerald-100">Показывать почасовой доход и источники</span>
            <input type="checkbox" ${editorDraft.privacy.showIncome !== false ? 'checked' : ''} onchange="toggleProfileDraftPrivacy('showIncome')" class="w-4 h-4 accent-emerald-500">
          </label>
        </div>
      </div>
    `;
  } else if (editorActivePanelTab === 'honors') {
    const feat = Array.isArray(editorDraft.featuredHonors) ? editorDraft.featuredHonors : [];
    panelBodyHtml = `
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-[11px] text-emerald-300">Выбрано для витрины: <b class="text-bank-gold">${feat.length} / 6</b></span>
          <button type="button" onclick="openHonorsCatalogModal()" class="text-[10px] font-bold text-bank-gold hover:underline">Открыть каталог →</button>
        </div>
        ${unlockedHonors.length === 0
          ? `<div class="p-4 rounded-xl bg-bank-darkest border border-bank-border text-xs text-emerald-400/70 text-center">У вас пока нет открытых достижений MIROBYTE HONORS.</div>`
          : `<div class="space-y-1.5 max-h-[340px] overflow-y-auto custom-scrollbar pr-1">
              ${unlockedHonors.map(h => {
                const idx = feat.indexOf(h.id);
                const selected = idx >= 0;
                return `
                  <div class="p-2 rounded-xl bg-bank-darkest border ${selected ? 'border-bank-gold' : 'border-bank-border'} flex items-center justify-between gap-2">
                    <div class="min-w-0 flex-1">
                      <div class="text-xs font-bold text-white truncate">${h.rarityMeta.symbol} ${escapeHtml(h.title)}</div>
                      <div class="text-[9px] font-mono text-emerald-400/75">${escapeHtml(h.rarityMeta.label)}</div>
                    </div>
                    <div class="flex items-center gap-1 flex-shrink-0">
                      ${selected ? `
                        <button type="button" onclick="moveProfileDraftHonor('${h.id}', -1)" ${idx === 0 ? 'disabled' : ''} class="w-6 h-6 rounded bg-bank-surface text-[10px] text-emerald-200 disabled:opacity-30">↑</button>
                        <button type="button" onclick="moveProfileDraftHonor('${h.id}', 1)" ${idx === feat.length - 1 ? 'disabled' : ''} class="w-6 h-6 rounded bg-bank-surface text-[10px] text-emerald-200 disabled:opacity-30">↓</button>
                      ` : ''}
                      <button type="button" onclick="toggleProfileDraftHonor('${h.id}')" class="px-2 py-1 rounded-lg text-[9px] font-bold uppercase ${selected ? 'bg-bank-gold text-black' : 'bg-bank-surface border border-bank-gold/40 text-bank-gold'}">${selected ? 'Убрать' : 'Выбрать'}</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`}
      </div>
    `;
  } else {
    // showcase tab — fine-grained category visibility
    const toggles = [
      ['showJewelry', '💎 Драгоценности'],
      ['showArt', '🎨 Картины'],
      ['showStamps', '📮 Коллекционные предметы и марки'],
      ['showCars', '🏎️ Автопарк'],
      ['showOtherAssets', '🏭 Бизнесы, недвижимость и космос']
    ];
    panelBodyHtml = `
      <div class="space-y-2.5">
        <p class="text-[11px] text-emerald-300/80">Выберите, какие именно категории коллекций и покупок будут видны в вашем публичном профиле:</p>
        ${toggles.map(([k, lbl]) => `
          <label class="p-2.5 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between text-xs text-white cursor-pointer">
            <span>${lbl}</span>
            <input type="checkbox" ${editorDraft.privacy[k] ? 'checked' : ''} onchange="toggleProfileDraftPrivacy('${k}')" class="w-4 h-4 accent-emerald-500">
          </label>
        `).join('')}
      </div>
    `;
  }

  const tabs = [
    ['appearance', 'Вид', 'fa-palette'],
    ['blocks', 'Блоки', 'fa-bars-staggered'],
    ['visibility', 'Приватность', 'fa-eye'],
    ['honors', 'Honors', 'fa-award'],
    ['showcase', 'Витрина', 'fa-box-open']
  ];

  root.innerHTML = `
    <!-- Верхняя панель статуса и сохранения -->
    <div class="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-bank-border">
      <div class="flex items-center gap-2 flex-wrap">
        <span class="font-royal font-black text-sm sm:text-base text-bank-gold">Визуальный редактор профиля</span>
        ${dirty
          ? '<span class="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 text-[10px] font-mono font-bold">● Есть несохранённые изменения</span>'
          : '<span class="px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono">✓ Сохранено</span>'}
      </div>
      <div class="flex items-center gap-1.5 flex-wrap">
        <button type="button" onclick="openProfilePage('${escapeJsAttr(u.username)}')" class="tap-btn px-2.5 py-1.5 rounded-xl bg-bank-darkest hover:bg-bank-card border border-bank-border text-emerald-200 text-[10px] font-bold">Открыть страницу</button>
        <button type="button" onclick="resetProfileEditorToDefault()" class="tap-btn px-2.5 py-1.5 rounded-xl bg-bank-darkest hover:bg-bank-card border border-bank-border text-emerald-300 text-[10px] font-bold">Сбросить</button>
        ${dirty ? `<button type="button" onclick="discardProfileEditorDraft()" class="tap-btn px-2.5 py-1.5 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-[10px] font-bold">Отменить</button>` : ''}
        <button type="button" onclick="saveProfileEditorDraft(this)" ${dirty ? '' : 'disabled'} class="tap-btn px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-[10px] sm:text-xs uppercase shadow-md disabled:opacity-45">
          Сохранить изменения
        </button>
      </div>
    </div>

    <!-- Мобильный переключатель Настройки / Предпросмотр -->
    <div class="grid grid-cols-2 gap-1.5 lg:hidden bg-bank-darkest p-1 rounded-2xl border border-bank-border">
      <button type="button" onclick="setProfileEditorMobilePane('settings')" class="py-2 rounded-xl text-xs font-royal font-bold uppercase ${editorMobilePane === 'settings' ? 'bg-bank-gold text-black shadow' : 'text-emerald-300'}">⚙ Настройки</button>
      <button type="button" onclick="setProfileEditorMobilePane('preview')" class="py-2 rounded-xl text-xs font-royal font-bold uppercase ${editorMobilePane === 'preview' ? 'bg-bank-gold text-black shadow' : 'text-emerald-300'}">👁 Предпросмотр</button>
    </div>

    <!-- Двухколоночная рабочая область -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- Левая колонка: Настройки -->
      <div class="lg:col-span-5 xl:col-span-4 space-y-3 ${editorMobilePane === 'preview' ? 'hidden lg:block' : ''}">
        <div class="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
          ${tabs.map(([k, lbl, icon]) => `
            <button type="button" onclick="setProfileEditorTab('${k}')" class="mb-seg-btn tap-btn flex items-center justify-center gap-1 ${editorActivePanelTab === k ? 'is-active' : ''}">
              <i class="fa-solid ${icon} text-[9px]"></i> ${lbl}
            </button>
          `).join('')}
        </div>
        <div class="p-3.5 rounded-2xl bg-bank-darkest/55 border border-bank-border">
          ${panelBodyHtml}
        </div>
      </div>

      <!-- Правая колонка: Живой предпросмотр -->
      <div class="lg:col-span-7 xl:col-span-8 space-y-2.5 ${editorMobilePane === 'settings' ? 'hidden lg:block' : ''}">
        <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-bank-darkest/90 border border-bank-border">
          <span class="text-[10px] font-mono uppercase tracking-wider text-emerald-400">Живой предпросмотр профиля</span>
          <div class="flex items-center gap-1 bg-black/50 p-0.5 rounded-xl border border-bank-border">
            <button type="button" onclick="setProfileEditorPreviewMode('edit')" class="px-2.5 py-1 rounded-lg text-[10px] font-bold ${editorPreviewMode === 'edit' ? 'bg-emerald-600 text-emerald-950' : 'text-emerald-300'}">Редактирование</button>
            <button type="button" onclick="setProfileEditorPreviewMode('visitor')" class="px-2.5 py-1 rounded-lg text-[10px] font-bold ${editorPreviewMode === 'visitor' ? 'bg-bank-gold text-black' : 'text-emerald-300'}">Глазами посетителя</button>
          </div>
        </div>
        <div class="p-2.5 sm:p-4 rounded-3xl bg-bank-void/75 border border-bank-gold/30">
          ${renderProfileDocumentHtml(previewVm, { isEditorPreview: true, editorEditMode: editorPreviewMode === 'edit' })}
        </div>
      </div>
    </div>
  `;

  bindProfileEditorDragAndDrop();
}

/**
 * Drag-and-Drop (HTML5 на десктопе + Pointer Events за ручку ⠿ на телефоне).
 */
function bindProfileEditorDragAndDrop() {
  const list = document.getElementById('profileEditorBlocksSortable');
  if (!list) return;
  const rows = Array.from(list.querySelectorAll('.mb-editor-block-row'));

  // 1. Desktop HTML5 Drag-and-Drop
  rows.forEach(row => {
    const id = row.getAttribute('data-block-id');
    row.addEventListener('dragstart', (e) => {
      editorDraggedBlockId = id;
      row.classList.add('is-dragging');
      try { e.dataTransfer.setData('text/plain', id); } catch (err) {}
    });
    row.addEventListener('dragend', () => {
      editorDraggedBlockId = null;
      rows.forEach(r => r.classList.remove('is-dragging', 'is-drop-target'));
    });
    row.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (editorDraggedBlockId && editorDraggedBlockId !== id) {
        row.classList.add('is-drop-target');
      }
    });
    row.addEventListener('dragleave', () => {
      row.classList.remove('is-drop-target');
    });
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      row.classList.remove('is-drop-target');
      const fromId = editorDraggedBlockId || e.dataTransfer?.getData('text/plain');
      if (fromId && fromId !== id) {
        reorderProfileDraftBlock(fromId, id);
      }
    });

    // 2. Touch / Pointer Drag strictly on handle ⠿ (no scroll conflict)
    const handle = row.querySelector('[data-drag-handle]');
    if (handle) {
      handle.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') return; // mouse uses HTML5 DnD
        e.preventDefault();
        const startId = id;
        let targetId = null;
        row.classList.add('is-dragging');

        const onMove = (ev) => {
          ev.preventDefault();
          const el = document.elementFromPoint(ev.clientX, ev.clientY);
          const overRow = el ? el.closest('.mb-editor-block-row') : null;
          rows.forEach(r => r.classList.remove('is-drop-target'));
          if (overRow) {
            const oid = overRow.getAttribute('data-block-id');
            if (oid && oid !== startId) {
              targetId = oid;
              overRow.classList.add('is-drop-target');
            }
          }
        };
        const onUp = () => {
          document.removeEventListener('pointermove', onMove);
          document.removeEventListener('pointerup', onUp);
          document.removeEventListener('pointercancel', onUp);
          rows.forEach(r => r.classList.remove('is-dragging', 'is-drop-target'));
          if (targetId && targetId !== startId) {
            reorderProfileDraftBlock(startId, targetId);
          }
        };
        document.addEventListener('pointermove', onMove, { passive: false });
        document.addEventListener('pointerup', onUp);
        document.addEventListener('pointercancel', onUp);
      });
    }
  });
}

// -------------------------------------------------------------------------
// БЛОК «МОИ ПОКУПКИ» НА ГЛАВНОЙ (ЗАМЕНА «ПОСЛЕДНИХ ОПЕРАЦИЙ»)
// -------------------------------------------------------------------------
export function renderDashboardMyPurchases(u) {
  const box = document.getElementById('dashboardMyPurchasesList');
  if (!box || !u) return;

  const items = [];
  Object.entries(u.ownedDecorations || {}).forEach(([id, dec]) => {
    if (!dec) return;
    const snap = dec.snapshot || {};
    items.push({ title: `${snap.sticker || '💎'} ${snap.title || 'Драгоценность'}`, tag: 'Драгоценность', price: Number(dec.purchasePrice || 0) });
  });
  (Array.isArray(u.inventory) ? u.inventory : []).forEach(it => {
    if (!it) return;
    const tagMap = { art: 'Картина', garage: 'Автопарк', cosmos: 'Космос', stamps: 'Коллекция', bazaar: 'Торги' };
    items.push({ title: it.title || 'Покупка', tag: tagMap[it.category] || 'Покупка', price: Number(it.price || 0) });
  });
  REAL_ESTATE_CATALOG.forEach(re => {
    const cnt = Number(u.realEstate?.[re.id]?.count || 0);
    if (cnt > 0) items.push({ title: `${re.title} (×${cnt})`, tag: 'Недвижимость', price: Number(re.price || 0) * cnt });
  });

  if (items.length === 0) {
    box.innerHTML = `
      <div class="p-4 rounded-2xl bg-bank-darkest/80 border border-bank-border text-center space-y-2">
        <div class="text-xs text-emerald-300/80">У вас пока нет покупок на витрине.</div>
        <button type="button" onclick="openMarketDirect('jewelry')" class="tap-btn px-3 py-1.5 rounded-xl bg-bank-gold text-black font-royal font-black text-[10px] uppercase">Перейти на Рынок</button>
      </div>
    `;
    return;
  }

  box.innerHTML = items.slice(0, 6).map(it => `
    <div onclick="openMarketDirect('purchases')" class="cursor-pointer p-2.5 rounded-xl bg-bank-darkest/90 border border-bank-border hover:border-bank-gold/60 flex items-center justify-between gap-2 transition-all">
      <div class="min-w-0">
        <div class="text-xs font-bold text-white truncate">${escapeHtml(it.title)}</div>
        <span class="text-[9px] font-mono text-emerald-400/80 uppercase">${escapeHtml(it.tag)}</span>
      </div>
      <span class="text-[11px] font-mono font-bold text-bank-gold whitespace-nowrap">${escapeHtml(formatBaity(it.price))}</span>
    </div>
  `).join('');
}


export function syncProfileEditorHeaderBg(nextHeaderBgId) {
  if (editorDraft) {
    editorDraft.headerBgDesignId = String(nextHeaderBgId || 'none');
    try {
      const orig = JSON.parse(editorOriginalJson || '{}');
      orig.headerBgDesignId = editorDraft.headerBgDesignId;
      editorOriginalJson = JSON.stringify(orig);
    } catch (e) {}
    renderProfileVisualEditor();
  }
}

export function refreshActivePublicProfileIfOpen() {
  if (Core && Core.state && Core.state.currentRoute === '/profile') {
    renderActiveProfilePage();
  }
}

// =========================================================================
// V7.2.0 — Живая витрина закреплённого питомца и пьедестала в профиле
// =========================================================================
export function renderProfilePetsShowcasePreview(targetUsername = '') {
  const box = document.getElementById('profilePetsShowcasePreview');
  if (!box) return;
  try {
    const raw = JSON.parse(localStorage.getItem('mb_profile_pet_showcase_v1') || 'null');
    if (!raw || !raw.petName) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    const targetKey = String(targetUsername || '').trim().toLowerCase();
    const ownerKey = String(raw.username || '').trim().toLowerCase();
    if (targetKey && ownerKey && targetKey !== ownerKey) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    const spriteSrc = String(raw.sprite || '').replace(/^\.\.\//, './');
    box.className = 'flex items-center gap-3 p-2.5 rounded-xl bg-bank-darkest/80 border border-bank-gold/30';
    box.innerHTML = `
      <div class="w-14 h-14 rounded-xl bg-gradient-to-b from-bank-card/80 to-bank-darkest border border-bank-gold/40 flex flex-col items-center justify-end p-1 flex-shrink-0 overflow-hidden">
        ${spriteSrc ? `<img src="${escapeHtml(spriteSrc)}" alt="${escapeHtml(raw.petName)}" class="w-11 h-11 object-contain drop-shadow" loading="lazy">` : '<i class="fa-solid fa-paw text-bank-gold text-lg"></i>'}
        <div class="w-10 h-1.5 rounded-full bg-gradient-to-r from-emerald-400/70 via-bank-gold to-emerald-400/70 mt-0.5"></div>
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-xs font-royal font-black text-white truncate">${escapeHtml(raw.petName)}</div>
        <div class="text-[10px] text-emerald-300/85 truncate">${escapeHtml(raw.rarityLabel || '')} • Пьедестал: ${escapeHtml(raw.pedestalName || 'Изумрудный')}</div>
      </div>
    `;
  } catch (e) {
    box.classList.add('hidden');
  }
}
window.renderProfilePetsShowcasePreview = renderProfilePetsShowcasePreview;
document.addEventListener('DOMContentLoaded', () => renderProfilePetsShowcasePreview());
window.addEventListener('hashchange', () => setTimeout(() => renderProfilePetsShowcasePreview(), 120));
