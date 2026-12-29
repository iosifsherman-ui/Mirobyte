// =========================================================================
// FILE: js/enhancements.js
// BANK OF MIROBYTE — Редактор украшений, Постоянное владение, Сортировка,
//                    Страница настроек (/#/seting, /#/settings),
//                    Независимые профили ПК/Телефон и Админ-навигация
// =========================================================================

import {
  LUXURY_ART_CATALOG,
  LUXURY_JEWELRY_CATALOG,
  LUXURY_GARAGE_CATALOG,
  REAL_ESTATE_CATALOG,
  COSMIC_EMPIRE_CATALOG,
  PRIVILEGE_FRAMES_CATALOG,
  PRIVILEGE_TITLES_CATALOG,
  BUILTIN_PAID_CARDS_CATALOG,
  CARD_THEMES,
  DECORATION_RARITIES,
  DECORATION_SLOTS,
  DECORATION_STICKERS,
  DECORATION_PALETTE,
  DECORATION_POSITIONS,
  normalizeDecorationPosition,
  getDecorationPositionStyle,
  SITE_THEMES,
  DEFAULT_FRAME_STYLE_CONFIG,
  normalizeFrameStyleConfig,
  buildFrameInlineStyle,
  DEFAULT_PROFILE_SETTINGS,
  DEFAULT_DEVICE_PREFS,
  UI_STYLE_PRESETS,
  DEFAULT_HOME_WIDGETS,
  normalizeLogin,
  escapeHtml,
  sanitizeImageUrl,
  escapeJsAttr,
  sanitizeFaIcon,
  parseStrictPositiveInt,
  cleanFirebaseObject,
  formatDurationHuman,
  getAvatarFrameClass,
  getAvatarFrameCornerEmoji,
  generateRoyalArtSvgDataUrl,
  generateDecorationSvgDataUrl,
  normalizeProfileSettings,
  normalizeDevicePrefs
} from './math.js';

import {
  normalizeSiteThemeId,
  getSiteThemeMeta,
  getSavedDeviceTheme,
  applyActiveDeviceTheme,
  renderDualDeviceThemeSelectors
} from './themes.js';
import { refreshSurfacePerfEngine } from './surface-perf.js';
import { renderProfileHeadersShop, renderSettingsProfileHeadersBlock } from './profile-headers-catalog.js';

let Core = null;

export function bindCoreToEnhancements(coreRef) {
  Core = coreRef;
  initDevicePrefsResizeListener();
  applyActiveDevicePrefsToDOM();
}

// -------------------------------------------------------------------------
// 1. ВСПОМОГАТЕЛЬНЫЕ ХЕЛПЕРЫ И ПОЛУЧЕНИЕ КАТАЛОГА УКРАШЕНИЙ
// -------------------------------------------------------------------------
function getActiveUser() {
  if (!Core || !Core.state.currentUser) return null;
  return Core.state.isDemoMode ? Core.createDemoGuestProfile() : Core.findUser(Core.state.currentUser);
}

export function getAllDecorationsCatalog() {
  const builtin = LUXURY_JEWELRY_CATALOG.map(item => ({
    ...item,
    description: item.info || item.subtitle || '',
    category: item.jewelryType || 'Драгоценности',
    imageUrl: item.image || '',
    useGradient: true,
    gradientAngle: 135,
    stickerScale: 1,
    stickerPosition: 'top-right',
    isForSale: true,
    isLimited: false,
    availableUntil: null,
    isBuiltin: true,
    deletedFromCatalog: false
  }));

  const customMap = (Core && Core.appData && Core.appData.decorationsCatalog) || {};
  const custom = Object.values(customMap)
    .filter(d => d && d.id && !d.deletedFromCatalog)
    .map(d => ({
      ...d,
      isBuiltin: false,
      price: Number(d.price || 0),
      prestige: Number(d.prestige || 50),
      rarity: DECORATION_RARITIES[d.rarity] ? d.rarity : 'rare',
      slot: DECORATION_SLOTS[d.slot] ? d.slot : 'avatar_badge'
    }));

  return [...custom, ...builtin];
}

export function getDecorationById(decId) {
  if (!decId) return null;
  const custom = Core?.appData?.decorationsCatalog?.[decId];
  if (custom) return { ...custom, isBuiltin: false };
  const built = LUXURY_JEWELRY_CATALOG.find(x => x.id === decId);
  if (built) {
    return {
      ...built,
      description: built.info || built.subtitle || '',
      category: built.jewelryType || 'Драгоценности',
      imageUrl: built.image || '',
      useGradient: true,
      gradientAngle: 135,
      stickerScale: 1,
      stickerPosition: 'top-right',
      isForSale: true,
      isLimited: false,
      availableUntil: null,
      isBuiltin: true
    };
  }
  return null;
}

export function getUserOwnedDecorationsList(userObj) {
  if (!userObj || !userObj.ownedDecorations || typeof userObj.ownedDecorations !== 'object') return [];
  return Object.entries(userObj.ownedDecorations)
    .filter(([, val]) => val && typeof val === 'object')
    .map(([instId, val]) => ({
      ...val,
      instanceId: val.instanceId || instId,
      isPermanent: true
    }))
    .sort((a, b) => Number(b.purchasedAt || 0) - Number(a.purchasedAt || 0));
}

export function getDecorationVisualStyle(dec) {
  const c1 = /^#[0-9a-fA-F]{3,8}$/.test(dec?.primaryColor || '') ? dec.primaryColor : '#e6c875';
  const c2 = /^#[0-9a-fA-F]{3,8}$/.test(dec?.secondaryColor || '') ? dec.secondaryColor : '#0d281e';
  const angle = Number.isFinite(Number(dec?.gradientAngle)) ? Number(dec.gradientAngle) : 135;
  const bg = dec?.useGradient !== false
    ? `linear-gradient(${angle}deg, ${c1}33, ${c2}66)`
    : `${c1}26`;
  const border = c1;
  return { c1, c2, angle, bg, border };
}

export function getDecorationImageWithFallback(dec) {
  const fallback = generateDecorationSvgDataUrl(dec);
  const url = sanitizeImageUrl(dec?.imageUrl || dec?.image || '', fallback);
  return { url, fallback };
}

export function sortCatalogItemsByPrice(items, getPriceFn) {
  if (!Array.isArray(items)) return [];
  const rawOrder = Core?.state?.marketSortOrder || 'default';
  const order = rawOrder === 'desc' ? 'price_desc' : (rawOrder === 'asc' ? 'price_asc' : rawOrder);
  if (order === 'default') return items;
  const copy = [...items];
  copy.sort((a, b) => {
    const pa = Number(getPriceFn(a)) || 0;
    const pb = Number(getPriceFn(b)) || 0;
    return order === 'price_desc' ? (pb - pa) : (pa - pb);
  });
  return copy;
}

// -------------------------------------------------------------------------
// 2. СОРТИРОВКА ТОВАРОВ ПО СТОИМОСТИ ВО ВСЕХ 8 ПАЛАТАХ РЫНКА
// -------------------------------------------------------------------------
export function setMarketSortOrder(order) {
  if (!Core) return;
  const normalized = order === 'desc' ? 'price_desc' : (order === 'asc' ? 'price_asc' : order);
  const valid = ['default', 'price_desc', 'price_asc'].includes(normalized) ? normalized : 'default';
  Core.state.marketSortOrder = valid;

  document.querySelectorAll('.market-sort-select').forEach(sel => {
    if (sel.value !== valid) sel.value = valid;
  });

  const aliases = {
    default: ['default'],
    price_desc: ['price_desc', 'desc'],
    price_asc: ['price_asc', 'asc']
  };
  Object.entries(aliases).forEach(([canon, clsList]) => {
    clsList.forEach(clsKey => {
      document.querySelectorAll(`.market-sort-btn-${clsKey}`).forEach(btn => {
        if (canon === valid) {
          btn.className = `market-sort-btn-${clsKey} px-2.5 py-1.5 rounded-xl bg-bank-gold text-black font-royal font-black text-[10px] uppercase shadow-md transition-all whitespace-nowrap`;
        } else {
          btn.className = `market-sort-btn-${clsKey} px-2.5 py-1.5 rounded-xl bg-bank-darkest text-emerald-300 border border-bank-border hover:border-bank-gold/60 font-royal font-bold text-[10px] uppercase transition-all whitespace-nowrap`;
        }
      });
    });
  });

  const sub = Core.state.currentMarketSubTab;
  if (sub === 'privileges') {
    Core.renderPrivilegeShop();
    renderJewelryShop();
  } else if (sub === 'art') Core.renderLuxuryArtShop();
  else if (sub === 'jewelry') renderJewelryShop();
  else if (sub === 'garage') Core.renderLuxuryGarageShop();
  else if (sub === 'exchange') Core.renderExchangeAssetsList?.();
  else if (sub === 'realestate') Core.renderRealEstateShop();
  else if (sub === 'cosmos') Core.renderCosmicEmpireShop();
  else if (sub === 'p2pauction') {
    if (Core.state.currentAuctionSubMode === 'direct') Core.renderMarketListings();
    else Core.renderP2PAuctionsView();
  }
}

export function switchCustomizationSubTab(subKey) {
  if (!Core) return;
  const valid = ['frames', 'headers', 'titles', 'cards', 'jewelry'].includes(subKey) ? subKey : 'frames';
  Core.state.currentCustomizationSubTab = valid;
  ['frames', 'headers', 'titles', 'cards', 'jewelry'].forEach(k => {
    const panel = document.getElementById(`custSubPanel-${k}`);
    const btn = document.getElementById(`custSubBtn-${k}`);
    if (panel) panel.classList.toggle('hidden', k !== valid);
    if (btn) {
      btn.className = k === valid
        ? 'tap-btn px-3 py-1.5 rounded-xl bg-bank-gold text-black font-royal font-black text-[10px] sm:text-xs uppercase shadow-md transition-all whitespace-nowrap flex items-center gap-1.5'
        : 'tap-btn px-3 py-1.5 rounded-xl bg-bank-darkest text-emerald-200 border border-bank-border hover:border-bank-gold/60 font-royal font-bold text-[10px] sm:text-xs uppercase transition-all whitespace-nowrap flex items-center gap-1.5';
    }
  });
  if (valid === 'jewelry') renderJewelryShop();
  else if (valid === 'headers') renderProfileHeadersShop();
  else Core.renderPrivilegeShop();
}

export function setGarageClassFilter(cls) {
  if (!Core) return;
  Core.state.garageClassFilter = cls || 'all';
  ['all', 'budget', 'city', 'business', 'sport', 'premium'].forEach(k => {
    const btn = document.getElementById(`garageClassBtn-${k}`);
    if (btn) {
      btn.className = k === Core.state.garageClassFilter
        ? 'px-2.5 py-1 rounded-xl bg-sky-400 text-black font-royal font-black text-[10px] uppercase whitespace-nowrap shadow'
        : 'px-2.5 py-1 rounded-xl bg-bank-darkest border border-sky-500/40 text-sky-300 hover:bg-bank-card font-royal font-bold text-[10px] uppercase whitespace-nowrap';
    }
  });
  Core.renderLuxuryGarageShop();
}

export function setJewelrySubFilter(cat) {
  if (!Core) return;
  Core.state.jewelrySubFilter = cat || 'all';
  renderJewelryShop();
}

// -------------------------------------------------------------------------
// 3. РЫНОК УКРАШЕНИЙ (ВСТРОЕННЫЕ + СОЗДАННЫЕ АДМИНОМ + ВРЕМЕННЫЕ ПРЕДЛОЖЕНИЯ)
// -------------------------------------------------------------------------
export function renderJewelryShop() {
  const grid = document.getElementById('luxuryJewelryCatalogGrid');
  if (!grid || !Core || !Core.state.currentUser) return;
  const u = getActiveUser();
  if (!u) return;

  const now = Core.getServerTime();
  const ownedList = getUserOwnedDecorationsList(u);
  const activeDecs = u.activeDecorations || {};
  const subFilter = Core.state.jewelrySubFilter || 'all';

  // Фильтр-кнопки подкатегорий
  const filterBar = document.getElementById('jewelrySubFilterBar');
  if (filterBar) {
    const cats = [
      { key: 'all', label: 'Все украшения' },
      { key: 'limited', label: '⏳ Временные' },
      { key: 'Золотые кольца', label: 'Золотые кольца' },
      { key: 'Серебряные кольца', label: 'Серебряные кольца' },
      { key: 'Бриллиантовые украшения', label: 'Бриллианты' },
      { key: 'Ожерелья', label: 'Ожерелья' },
      { key: 'Браслеты', label: 'Браслеты' },
      { key: 'Кулоны', label: 'Кулоны' },
      { key: 'Броши', label: 'Броши' },
      { key: 'Драгоценные камни', label: 'Камни' }
    ];
    filterBar.innerHTML = cats.map(c => `
      <button type="button" onclick="setJewelrySubFilter('${escapeJsAttr(c.key)}')" class="px-2.5 py-1 rounded-xl text-[10px] font-royal font-bold uppercase whitespace-nowrap transition-all ${subFilter === c.key ? 'bg-bank-gold text-black shadow' : 'bg-bank-darkest border border-bank-gold/40 text-bank-gold hover:bg-bank-card'}">
        ${escapeHtml(c.label)}
      </button>
    `).join('');
  }

  let items = getAllDecorationsCatalog().filter(item => {
    if (item.isForSale === false) return false;
    if (item.isLimited && item.availableUntil && Number(item.availableUntil) <= now) return false;
    if (subFilter === 'limited') return !!item.isLimited;
    if (subFilter !== 'all') return (item.category || item.jewelryType) === subFilter;
    return true;
  });

  items = sortCatalogItemsByPrice(items, item => Core.getDynamicShopPrice(item.id, item.price, 'jewelry'));

  if (items.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-8 text-emerald-400/70 text-xs">В выбранной категории пока нет доступных украшений.</div>`;
    return;
  }

  grid.innerHTML = items.map(item => {
    const dynPrice = Core.getDynamicShopPrice(item.id, item.price, 'jewelry');
    const ownedInstances = ownedList.filter(inst => inst.decorationId === item.id);
    const ownedCount = ownedInstances.length;
    const firstInst = ownedInstances[0];
    const isEquipped = firstInst && isDecorationInstanceEquipped(u, firstInst.instanceId);
    const rar = DECORATION_RARITIES[item.rarity] || DECORATION_RARITIES.rare;
    const slotInfo = DECORATION_SLOTS[item.slot] || DECORATION_SLOTS.avatar_badge;
    const style = getDecorationVisualStyle(item);
    const imgInfo = getDecorationImageWithFallback(item);

    let limitedBadge = '';
    if (item.isLimited && item.availableUntil) {
      const leftMs = Math.max(0, Number(item.availableUntil) - now);
      limitedBadge = `<span class="px-1.5 py-0.5 rounded-lg bg-rose-950/95 text-rose-200 text-[9px] font-mono font-black animate-pulse shrink-0">⏳ ${formatDurationHuman(leftMs)}</span>`;
    }

    return `
      <div class="group p-2.5 sm:p-4 rounded-2xl sm:rounded-3xl bg-bank-darkest/95 flex flex-col justify-between space-y-2 shadow-xl transition-all" style="box-shadow: 0 8px 24px rgba(0,0,0,0.45), inset 0 1px 0 ${ownedCount > 0 ? 'rgba(16,185,129,0.4)' : style.border + '33'};">
        <div>
          <div class="w-full h-28 sm:h-40 rounded-xl sm:rounded-2xl overflow-hidden bg-black shadow-md mb-2 relative flex items-center justify-center" style="background:${style.bg};">
            <img src="${escapeHtml(imgInfo.url)}" onerror="this.onerror=null;this.src='${escapeJsAttr(imgInfo.fallback)}'" alt="${escapeHtml(item.title)}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy">
            <div class="absolute top-1.5 inset-x-1.5 flex items-start justify-between gap-1 pointer-events-none z-10">
              <span class="px-1.5 py-0.5 rounded-lg text-[9px] font-royal font-black uppercase truncate max-w-[58%]" style="background:${rar.bg}; color:${rar.color};">${escapeHtml(rar.label)}</span>
              ${limitedBadge}
            </div>
            ${item.sticker ? `<span class="absolute bottom-1.5 right-1.5 w-8 h-8 rounded-xl bg-black/80 border flex items-center justify-center text-base shadow-lg" style="border-color:${style.border};">${escapeHtml(item.sticker)}</span>` : ''}
            ${ownedCount > 0 ? `<span class="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-emerald-950/95 border border-emerald-400 text-emerald-300 text-[9px] font-mono font-black">💎 ×${ownedCount} • Навсегда</span>` : ''}
          </div>
          <div class="flex items-center justify-between gap-1 text-[9px] font-mono uppercase">
            <span class="text-bank-gold truncate">${escapeHtml(item.category || item.jewelryType || 'Драгоценность')}</span>
            <span class="text-emerald-400/80 whitespace-nowrap">${escapeHtml(slotInfo.label)}</span>
          </div>
          <h4 class="font-royal font-black text-xs sm:text-sm text-white truncate mt-0.5">${escapeHtml(item.title)}</h4>
          <p class="text-[10px] text-emerald-300/80 mt-0.5 line-clamp-2">${escapeHtml(item.description || item.info || '')}</p>
        </div>

        <div class="pt-2 border-t border-bank-border/60 space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="font-royal font-black text-xs sm:text-base text-bank-gold">${Core.formatBaity(dynPrice)}</span>
            ${item.isLimited ? `<span class="text-[9px] text-amber-300 font-mono">Владение навсегда</span>` : ''}
          </div>
          <div class="flex items-center gap-1">
            <button type="button" onclick="buyDecorationOrJewelry('${escapeJsAttr(item.id)}', this)" class="tap-btn flex-1 py-1.5 px-2 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-[10px] sm:text-xs uppercase shadow-md">
              ${ownedCount > 0 ? '+1 шт.' : 'Купить'}
            </button>
            ${firstInst ? `
              <button type="button" onclick="toggleEquipDecoration('${escapeJsAttr(firstInst.instanceId)}')" class="tap-btn py-1.5 px-2 rounded-xl ${isEquipped ? 'bg-emerald-700 text-white' : 'bg-bank-surface border border-emerald-500/50 text-emerald-300'} font-bold text-[10px]" title="${isEquipped ? 'Снять украшение' : 'Надеть украшение'}">
                ${isEquipped ? '✓' : 'Надеть'}
              </button>
              <button type="button" onclick="openCreateP2PAuctionModal('decoration|${escapeJsAttr(firstInst.instanceId)}')" class="tap-btn py-1.5 px-2 rounded-xl bg-bank-surface border border-bank-gold/50 text-bank-gold font-bold text-[10px]" title="Выставить на P2P-Аукцион">🔨</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

export async function buyDecorationOrJewelry(decId, btnEl = null) {
  if (!Core) return;
  return Core.withOperationLock(`buy_dec_${decId}`, btnEl, async () => {
    if (Core.guardDemoReadOnly()) return;
    if (!Core.state.currentUser) return Core.showToast('Войдите в счёт!', 'error');
    const u = Core.findUser(Core.state.currentUser);
    if (!u || u.isBlocked) return;

    const item = getDecorationById(decId);
    if (!item || item.deletedFromCatalog) return Core.showToast('Украшение не найдено в каталоге!', 'error');
    if (item.isForSale === false) return Core.showToast('Продажа этого украшения сейчас отключена!', 'error');

    const now = Core.getServerTime();
    if (item.isLimited && item.availableUntil && Number(item.availableUntil) <= now) {
      return Core.showToast('Срок временного предложения на это украшение уже истёк!', 'error');
    }

    const price = Core.getDynamicShopPrice(item.id, item.price, 'jewelry');
    if ((u.balance || 0) < price) return Core.showToast(`Требуется ${Core.formatBaity(price)}.`, 'error');

    const opId = Core.newOperationId('DEC');
    if (!await Core.atomicBalanceChange(u.username, -price, { requireFunds: true, operationId: opId })) return;
    await Core.addTreasuryTaxOrProfit(price);

    const uKey = normalizeLogin(u.username);
    const instanceId = Core.newOperationId('DINST');
    const snapshot = cleanFirebaseObject({
      title: item.title || 'Украшение',
      description: item.description || item.info || '',
      category: item.category || item.jewelryType || 'Драгоценности',
      slot: DECORATION_SLOTS[item.slot] ? item.slot : 'avatar_badge',
      rarity: DECORATION_RARITIES[item.rarity] ? item.rarity : 'rare',
      primaryColor: item.primaryColor || '#e6c875',
      secondaryColor: item.secondaryColor || '#0d281e',
      useGradient: item.useGradient !== false,
      gradientAngle: Number(item.gradientAngle || 135),
      sticker: item.sticker || '💎',
      stickerScale: Number(item.stickerScale || 1),
      stickerPosition: item.stickerPosition || 'top-right',
      imageUrl: item.imageUrl || item.image || ''
    });

    const normalizedSlot = snapshot.slot === 'avatar_frame' ? 'avatar_crest' : (DECORATION_SLOTS[snapshot.slot] ? snapshot.slot : 'avatar_badge');
    snapshot.slot = normalizedSlot;

    const instanceRecord = cleanFirebaseObject({
      instanceId,
      decorationId: item.id,
      owner: u.username,
      ownerKey: uKey,
      purchasedAt: now,
      purchasePrice: price,
      ownershipType: 'permanent',
      isPermanent: true,
      resellable: true,
      lockedInAuctionId: null,
      slot: normalizedSlot,
      rarity: snapshot.rarity,
      snapshot
    });

    try {
      await Core.db.ref(`bankData/decorationInstances/${instanceId}`).set(instanceRecord);
      await Core.db.ref(`bankData/users/${uKey}/ownedDecorations/${instanceId}`).set(instanceRecord);
      const nextPrestige = Number(u.prestigeScore || 0) + Number(item.prestige || 50);
      await Core.db.ref(`bankData/users/${uKey}/prestigeScore`).set(nextPrestige);
      await Core.db.ref(`bankData/transactions/${opId}`).set({
        id: opId,
        from: u.username,
        to: 'ЮВЕЛИРНАЯ ПАЛАТА МИРОБАЙТ (КАЗНА)',
        amount: price,
        comment: `Покупка украшения (навсегда): «${snapshot.title}»`,
        timestamp: new Date(now).toLocaleString('ru-RU'),
        timestampMs: Core.serverTimestamp()
      });
    } catch (writeErr) {
      console.error('Ошибка фиксации владения украшением, выполняю откат баланса:', writeErr);
      await Core.atomicBalanceChange(u.username, price, { operationId: `${opId}_REFUND` });
      return Core.showToast('Ошибка записи владения в базу. Средства возвращены на ваш счёт!', 'error');
    }

    if (!Core.appData.decorationInstances) Core.appData.decorationInstances = {};
    Core.appData.decorationInstances[instanceId] = instanceRecord;
    if (!u.ownedDecorations || typeof u.ownedDecorations !== 'object') u.ownedDecorations = {};
    u.ownedDecorations[instanceId] = instanceRecord;
    Core.MirobyteCache?.set?.('users', Core.appData.users);

    Core.showToast(`💎 «${snapshot.title}» куплено и закреплено за вами навсегда!`, 'success');
    renderJewelryShop();
    Core.requestRender();
    if (Core.state.currentRoute === '/settings' || Core.state.currentRoute === '/seting') renderSettingsPage();
  });
}

// -------------------------------------------------------------------------
// 4. НАДЕВАНИЕ / СНЯТИЕ УКРАШЕНИЙ (КОНТРОЛЬ СЛОТОВ И ОТОБРАЖЕНИЕ)
// -------------------------------------------------------------------------
export function isDecorationInstanceEquipped(userObj, instanceId) {
  if (!userObj || !userObj.activeDecorations || !instanceId) return false;
  const a = userObj.activeDecorations;
  if (a.avatar_badge === instanceId || a.avatar_crest === instanceId || a.avatar_frame === instanceId || a.name_tag === instanceId) return true;
  if (Array.isArray(a.showcase) && a.showcase.includes(instanceId)) return true;
  return false;
}

function buildActiveDecorationsState(u) {
  const cur = u?.activeDecorations || {};
  return {
    avatar_badge: cur.avatar_badge || null,
    avatar_crest: cur.avatar_crest || cur.avatar_frame || null,
    avatar_frame: cur.avatar_frame || null,
    name_tag: cur.name_tag || null,
    showcase: Array.isArray(cur.showcase) ? [...cur.showcase] : [],
    positions: (cur.positions && typeof cur.positions === 'object') ? { ...cur.positions } : {}
  };
}

function getEffectiveDecorationPosition(userObj, inst) {
  if (!inst) return 'top-right';
  const savedPos = userObj?.activeDecorations?.positions?.[inst.instanceId];
  const snap = inst.snapshot || {};
  const liveDec = getDecorationById(inst.catalogId || snap.id);
  const rawPos = savedPos || snap.stickerPosition || liveDec?.stickerPosition;
  return normalizeDecorationPosition(rawPos, inst.slot || snap.slot || 'avatar_badge');
}

function renderDecorationIconInnerHtml(snap, sizePx = 22) {
  const liveDec = snap?.id ? getDecorationById(snap.id) : null;
  const imgUrl = (liveDec && liveDec.imageUrl) || snap?.imageUrl || '';
  if (imgUrl && !imgUrl.startsWith('data:image/svg+xml')) {
    return `<img src="${escapeHtml(sanitizeImageUrl(imgUrl, ''))}" alt="${escapeHtml(snap?.title || '')}" style="width:${sizePx}px;height:${sizePx}px;" class="object-contain rounded-lg pointer-events-none">`;
  }
  return `<span style="font-size:${Math.max(11, Math.round(sizePx * 0.72))}px;line-height:1;">${escapeHtml(snap?.sticker || liveDec?.sticker || '💎')}</span>`;
}

export async function toggleEquipDecoration(instanceId) {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const inst = u.ownedDecorations?.[instanceId];
  if (!inst) return Core.showToast('Украшение не найдено в вашей коллекции!', 'error');
  if (inst.lockedInAuctionId) return Core.showToast('Украшение выставлено на аукцион и временно заблокировано!', 'error');

  const rawSlot = inst.slot || inst.snapshot?.slot || 'avatar_badge';
  const slot = rawSlot === 'avatar_frame' ? 'avatar_crest' : (DECORATION_SLOTS[rawSlot] ? rawSlot : 'avatar_badge');
  const active = buildActiveDecorationsState(u);

  let msg = '';
  if (slot === 'showcase') {
    const idx = active.showcase.indexOf(instanceId);
    if (idx >= 0) {
      active.showcase.splice(idx, 1);
      msg = `Украшение «${inst.snapshot?.title || 'Украшение'}» убрано из витрины.`;
    } else {
      if (active.showcase.length >= 6) {
        return Core.showToast('В витрине можно разместить максимум 6 украшений одновременно!', 'warning');
      }
      active.showcase.push(instanceId);
      msg = `Украшение «${inst.snapshot?.title || 'Украшение'}» добавлено в витрину профиля!`;
    }
  } else {
    if (active[slot] === instanceId) {
      active[slot] = null;
      if (slot === 'avatar_crest') active.avatar_frame = null;
      msg = `Украшение «${inst.snapshot?.title || 'Украшение'}» снято.`;
    } else {
      const replaced = !!active[slot];
      active[slot] = instanceId;
      if (slot === 'avatar_crest') active.avatar_frame = null;
      if (!active.positions[instanceId]) {
        active.positions[instanceId] = getEffectiveDecorationPosition(u, inst);
      }
      msg = replaced
        ? `Украшение «${inst.snapshot?.title || 'Украшение'}» надето (предыдущее в слоте «${DECORATION_SLOTS[slot]?.label || slot}» снято).`
        : `Украшение «${inst.snapshot?.title || 'Украшение'}» надето!`;
    }
  }

  const cleaned = cleanFirebaseObject(active);
  u.activeDecorations = cleaned;
  applyEquippedDecorationsToDashboard(u);
  if (Core.state.currentRoute === '/settings' || Core.state.currentRoute === '/seting') renderSettingsCustomizationTab(u);
  if (Core.state.currentMarketSubTab === 'privileges' || Core.state.currentMarketSubTab === 'jewelry') renderJewelryShop();

  const uKey = normalizeLogin(u.username);
  await Core.db.ref(`bankData/users/${uKey}/activeDecorations`).set(cleaned);
  Core.showToast(msg, 'success');
}

export async function setDecorationPosition(instanceId, pos) {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u || !u.ownedDecorations?.[instanceId]) return;

  const validPos = normalizeDecorationPosition(pos, u.ownedDecorations[instanceId].slot || 'avatar_badge');
  const active = buildActiveDecorationsState(u);
  active.positions[instanceId] = validPos;
  const cleaned = cleanFirebaseObject(active);
  u.activeDecorations = cleaned;

  applyEquippedDecorationsToDashboard(u);
  if (Core.state.currentRoute === '/settings' || Core.state.currentRoute === '/seting') renderSettingsCustomizationTab(u);

  const uKey = normalizeLogin(u.username);
  await Core.db.ref(`bankData/users/${uKey}/activeDecorations/positions/${instanceId}`).set(validPos);
  Core.showToast(`Позиция украшения обновлена: «${DECORATION_POSITIONS[validPos]?.short || validPos}»`, 'success');
}

export async function saveUserCustomizationProfile() {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  const uKey = normalizeLogin(u.username);
  const active = cleanFirebaseObject(buildActiveDecorationsState(u));
  const frameId = u.avatarFrame || 'default';
  await Core.db.ref(`bankData/users/${uKey}`).update({
    avatarFrame: frameId,
    activeDecorations: active
  });
  applyEquippedDecorationsToDashboard(u);
  Core.showToast('✨ Кастомизация профиля сохранена и теперь видна всем игрокам!', 'success');
  Core.requestRender();
}

export function applyCustomFrameStyleToElement(el, frameId) {
  if (!el) return;
  // Сначала сбрасываем любые прошлые инлайн-стили рамки, чтобы при смене рамки старая не «прилипала»
  el.style.removeProperty('border');
  el.style.removeProperty('border-width');
  el.style.removeProperty('border-style');
  el.style.removeProperty('border-color');
  el.style.removeProperty('border-radius');
  el.style.removeProperty('box-shadow');

  const customCfg = Core?.appData?.settings?.frameStyles?.[frameId];
  if (customCfg && typeof customCfg === 'object') {
    const cfg = normalizeFrameStyleConfig(customCfg);
    el.style.setProperty('border-width', `${cfg.thicknessPx}px`, 'important');
    el.style.setProperty('border-style', 'solid', 'important');
    el.style.setProperty('border-color', cfg.strokeColor, 'important');
    el.style.setProperty('border-radius', `${cfg.radiusPx}px`, 'important');
    const glow = cfg.glowIntensity > 0 ? `0 0 ${cfg.glowIntensity}px ${cfg.strokeColor}cc` : 'none';
    const ring = cfg.accentDecor === 'double_ring'
      ? `, 0 0 0 ${cfg.thicknessPx + 3}px ${cfg.strokeColor}66`
      : (cfg.accentDecor === 'royal_shimmer' ? `, inset 0 0 ${Math.max(8, Math.round(cfg.glowIntensity * 0.6))}px ${cfg.strokeColor}88` : '');
    el.style.setProperty('box-shadow', `${glow}${ring}`, 'important');
  }
}

export function getEquippedDecorationsResolved(userObj) {
  const res = { avatar_badge: null, avatar_crest: null, avatar_frame: null, name_tag: null, showcase: [], allPositioned: [] };
  if (!userObj || !userObj.activeDecorations || !userObj.ownedDecorations) return res;
  const a = userObj.activeDecorations;
  ['avatar_badge', 'avatar_crest', 'avatar_frame', 'name_tag'].forEach(slot => {
    const id = a[slot];
    if (id && userObj.ownedDecorations[id] && !userObj.ownedDecorations[id].lockedInAuctionId) {
      res[slot] = userObj.ownedDecorations[id];
    }
  });
  if (!res.avatar_crest && res.avatar_frame) res.avatar_crest = res.avatar_frame;
  if (Array.isArray(a.showcase)) {
    res.showcase = a.showcase
      .map(id => userObj.ownedDecorations[id])
      .filter(inst => inst && !inst.lockedInAuctionId);
  }
  const seen = new Set();
  [res.avatar_crest, res.avatar_badge, ...res.showcase.slice(0, 2)].forEach(inst => {
    if (!inst || seen.has(inst.instanceId)) return;
    seen.add(inst.instanceId);
    res.allPositioned.push({
      inst,
      pos: getEffectiveDecorationPosition(userObj, inst)
    });
  });
  return res;
}

function renderAvatarDecorOverlays(wrapperEl, userObj, opts = {}) {
  if (!wrapperEl || !userObj) return;
  const layerClass = opts.layerClass || 'mb-avatar-decor-overlay';
  wrapperEl.querySelectorAll(`.${layerClass}`).forEach(n => n.remove());

  const eq = getEquippedDecorationsResolved(userObj);
  const compact = !!opts.compact;

  eq.allPositioned.forEach(({ inst, pos }) => {
    const snap = inst.snapshot || {};
    const styleObj = getDecorationVisualStyle(snap);
    const posCss = getDecorationPositionStyle(pos);
    const isBg = pos === 'behind_avatar' || pos === 'center';

    const node = document.createElement('span');
    node.className = `${layerClass} absolute pointer-events-none flex items-center justify-center transition-all`;
    node.title = snap.title || 'Драгоценность';

    if (isBg) {
      const bgSize = compact ? 74 : 96;
      node.style.cssText = `${posCss} width:${bgSize}px; height:${bgSize}px; border-radius:9999px; background:radial-gradient(circle, ${styleObj.c1}55 0%, ${styleObj.c2}22 55%, transparent 75%); box-shadow:0 0 24px ${styleObj.c1}55;`;
      node.innerHTML = `<span class="opacity-45 select-none">${renderDecorationIconInnerHtml(snap, compact ? 38 : 52)}</span>`;
    } else {
      const sz = compact ? 24 : 28;
      node.style.cssText = `${posCss} width:${sz}px; height:${sz}px; border-radius:10px; background:${styleObj.bg}; border:1.5px solid ${styleObj.c1}; box-shadow:0 0 12px ${styleObj.c1}aa;`;
      node.innerHTML = renderDecorationIconInnerHtml(snap, compact ? 16 : 20);
    }
    wrapperEl.appendChild(node);
  });
}

export function applyEquippedDecorationsToDashboard(u) {
  if (!u) return;
  const eq = getEquippedDecorationsResolved(u);

  const avCont = document.getElementById('cardAvatarContainer');
  if (avCont) {
    avCont.style.position = 'relative';
    avCont.style.zIndex = '10';
    applyCustomFrameStyleToElement(avCont, u.avatarFrame || 'default');
  }

  const cornerEl = document.getElementById('cardAvatarCornerEmoji');
  if (cornerEl) {
    if (eq.avatar_badge) {
      const snap = eq.avatar_badge.snapshot || {};
      const styleObj = getDecorationVisualStyle(snap);
      cornerEl.innerHTML = renderDecorationIconInnerHtml(snap, 16);
      cornerEl.style.borderColor = styleObj.c1;
      cornerEl.style.background = styleObj.bg;
      cornerEl.classList.remove('hidden');
    } else {
      cornerEl.style.background = '';
      cornerEl.style.borderColor = '';
    }
  }

  const avWrap = document.getElementById('cardAvatarWrapper');
  const existingCrest = document.getElementById('cardAvatarDecoCrest');
  if (existingCrest) existingCrest.remove();
  if (avWrap) {
    renderAvatarDecorOverlays(avWrap, u, { compact: true, layerClass: 'mb-dash-decor-overlay' });
  }

  const holderEl = document.getElementById('cardHolderText');
  const existingTag = document.getElementById('cardNameDecoBadge');
  if (existingTag) existingTag.remove();
  if (holderEl && eq.name_tag) {
    const snap = eq.name_tag.snapshot || {};
    const styleObj = getDecorationVisualStyle(snap);
    const badge = document.createElement('span');
    badge.id = 'cardNameDecoBadge';
    badge.className = 'inline-flex items-center gap-1 ml-1.5 px-1.5 py-0.5 rounded-lg text-[9px] font-royal font-bold align-middle border';
    badge.style.background = `${styleObj.c1}22`;
    badge.style.borderColor = styleObj.c1;
    badge.style.color = styleObj.c1;
    badge.textContent = `${snap.sticker || '💎'} ${snap.title || ''}`.trim();
    holderEl.insertAdjacentElement('afterend', badge);
  }
}

// -------------------------------------------------------------------------
// 5. РЕДАКТОР УКРАШЕНИЙ В АДМИН-ПАНЕЛИ (П. 9 & 10)
// -------------------------------------------------------------------------
let adminEditingDecId = null;

export function initDecorationEditorUI() {
  const paletteBox = document.getElementById('decEdPaletteSwatches');
  if (paletteBox && !paletteBox.dataset.ready) {
    paletteBox.dataset.ready = '1';
    paletteBox.innerHTML = DECORATION_PALETTE.map(hex => `
      <button type="button" onclick="pickDecEditorPaletteColor('${hex}')" class="w-6 h-6 rounded-lg border border-white/25 hover:scale-110 transition-transform shadow" style="background:${hex};" title="${hex}"></button>
    `).join('');
  }

  const stickerBox = document.getElementById('decEdStickerPicker');
  if (stickerBox && !stickerBox.dataset.ready) {
    stickerBox.dataset.ready = '1';
    stickerBox.innerHTML = DECORATION_STICKERS.map(grp => `
      <div class="space-y-1">
        <div class="text-[9px] uppercase font-mono text-emerald-400/75">${escapeHtml(grp.group)}</div>
        <div class="flex flex-wrap gap-1">
          ${grp.items.map(st => `
            <button type="button" onclick="pickDecEditorSticker('${escapeJsAttr(st)}')" class="w-7 h-7 rounded-lg bg-bank-darkest hover:bg-bank-card border border-bank-border hover:border-bank-gold flex items-center justify-center text-sm transition-all">${st}</button>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  updateDecorationEditorLivePreview();
  renderAdminDecorationsList();
}

export function openCreateDecorationEditor() {
  adminEditingDecId = null;
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = !!v; };

  setVal('decEdTitle', '');
  setVal('decEdId', 'dec_' + Math.random().toString(36).slice(2, 8));
  setVal('decEdDesc', '');
  setVal('decEdPrice', '250000');
  setVal('decEdCategory', 'Бриллиантовые украшения');
  setVal('decEdSlot', 'avatar_badge');
  setVal('decEdRarity', 'epic');
  setVal('decEdPrimaryColor', '#e6c875');
  setVal('decEdPrimaryHex', '#e6c875');
  setVal('decEdSecondaryColor', '#10b981');
  setVal('decEdSecondaryHex', '#10b981');
  setChk('decEdUseGradient', true);
  setVal('decEdGradientAngle', '135');
  setVal('decEdSticker', '👑');
  setVal('decEdStickerScale', '1');
  setVal('decEdStickerPosition', 'top-right');
  setVal('decEdImageUrl', '');
  setChk('decEdIsForSale', true);
  setChk('decEdIsLimited', false);
  setVal('decEdAvailableUntil', '');

  const modeLbl = document.getElementById('decEdFormModeLabel');
  if (modeLbl) modeLbl.innerText = 'Создание нового украшения';
  const idInp = document.getElementById('decEdId');
  if (idInp) idInp.readOnly = false;
  document.getElementById('decEdLimitedFields')?.classList.add('hidden');
  updateDecorationEditorLivePreview();
  document.getElementById('decEditorFormCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function editDecorationInAdmin(decId) {
  const item = Core?.appData?.decorationsCatalog?.[decId];
  if (!item) return Core?.showToast('Украшение не найдено!', 'error');
  adminEditingDecId = decId;

  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
  const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = !!v; };

  setVal('decEdTitle', item.title || '');
  setVal('decEdId', item.id);
  setVal('decEdDesc', item.description || '');
  setVal('decEdPrice', String(item.price || 0));
  setVal('decEdCategory', item.category || 'Украшения');
  setVal('decEdSlot', item.slot || 'avatar_badge');
  setVal('decEdRarity', item.rarity || 'rare');
  setVal('decEdPrimaryColor', item.primaryColor || '#e6c875');
  setVal('decEdPrimaryHex', item.primaryColor || '#e6c875');
  setVal('decEdSecondaryColor', item.secondaryColor || '#10b981');
  setVal('decEdSecondaryHex', item.secondaryColor || '#10b981');
  setChk('decEdUseGradient', item.useGradient !== false);
  setVal('decEdGradientAngle', String(item.gradientAngle ?? 135));
  setVal('decEdSticker', item.sticker || '💎');
  setVal('decEdStickerScale', String(item.stickerScale ?? 1));
  setVal('decEdStickerPosition', item.stickerPosition || 'top-right');
  setVal('decEdImageUrl', item.imageUrl || '');
  setChk('decEdIsForSale', item.isForSale !== false);
  setChk('decEdIsLimited', !!item.isLimited);

  if (item.availableUntil) {
    const dt = new Date(Number(item.availableUntil));
    const localIso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setVal('decEdAvailableUntil', localIso);
  } else {
    setVal('decEdAvailableUntil', '');
  }

  document.getElementById('decEdLimitedFields')?.classList.toggle('hidden', !item.isLimited);
  const modeLbl = document.getElementById('decEdFormModeLabel');
  if (modeLbl) modeLbl.innerText = `Редактирование: ${item.title}`;
  const idInp = document.getElementById('decEdId');
  if (idInp) idInp.readOnly = true;
  updateDecorationEditorLivePreview();
  document.getElementById('decEditorFormCard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function pickDecEditorPaletteColor(hex) {
  const target = document.getElementById('decEdColorTarget')?.value || 'primary';
  if (target === 'secondary') {
    const c = document.getElementById('decEdSecondaryColor');
    const h = document.getElementById('decEdSecondaryHex');
    if (c) c.value = hex;
    if (h) h.value = hex;
  } else {
    const c = document.getElementById('decEdPrimaryColor');
    const h = document.getElementById('decEdPrimaryHex');
    if (c) c.value = hex;
    if (h) h.value = hex;
  }
  updateDecorationEditorLivePreview();
}

export function syncDecEditorHex(which, val) {
  const clean = val.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) {
    const picker = document.getElementById(which === 'primary' ? 'decEdPrimaryColor' : 'decEdSecondaryColor');
    if (picker) picker.value = clean;
  }
  updateDecorationEditorLivePreview();
}

export function pickDecEditorSticker(st) {
  const inp = document.getElementById('decEdSticker');
  if (inp) inp.value = st;
  updateDecorationEditorLivePreview();
}

export function setDecEditorLimitedPresetDays(days) {
  const chk = document.getElementById('decEdIsLimited');
  if (chk) chk.checked = true;
  document.getElementById('decEdLimitedFields')?.classList.remove('hidden');
  const targetMs = (Core ? Core.getServerTime() : Date.now()) + Number(days) * 24 * 3600 * 1000;
  const dt = new Date(targetMs);
  const localIso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const inp = document.getElementById('decEdAvailableUntil');
  if (inp) inp.value = localIso;
  updateDecorationEditorLivePreview();
}

export function handleDecEditorImageFile(e) {
  const file = e.target?.files?.[0];
  if (e.target) e.target.value = '';
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) return Core?.showToast('Файл слишком большой (макс. 5 МБ)', 'error');
  const reader = new FileReader();
  reader.onload = (evt) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxDim = 256;
      const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/png', 0.9);
      const inp = document.getElementById('decEdImageUrl');
      if (inp) inp.value = dataUrl;
      updateDecorationEditorLivePreview();
      Core?.showToast('Изображение загружено в редактор!', 'success');
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

function readDecEditorFormValues() {
  const val = (id, def = '') => (document.getElementById(id)?.value ?? def).trim();
  const chk = (id) => !!document.getElementById(id)?.checked;
  const pHex = val('decEdPrimaryHex') || val('decEdPrimaryColor', '#e6c875');
  const sHex = val('decEdSecondaryHex') || val('decEdSecondaryColor', '#10b981');
  const isLimited = chk('decEdIsLimited');
  const untilRaw = val('decEdAvailableUntil');
  const availableUntil = isLimited && untilRaw ? new Date(untilRaw).getTime() : null;

  return {
    id: val('decEdId').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48),
    title: val('decEdTitle') || 'Новое украшение',
    description: val('decEdDesc') || 'Эксклюзивное украшение BANK OF MIROBYTE',
    price: Math.max(0, Number(val('decEdPrice', '0')) || 0),
    category: val('decEdCategory', 'Украшения'),
    slot: val('decEdSlot', 'avatar_badge'),
    rarity: val('decEdRarity', 'epic'),
    primaryColor: /^#[0-9a-fA-F]{3,8}$/.test(pHex) ? pHex : '#e6c875',
    secondaryColor: /^#[0-9a-fA-F]{3,8}$/.test(sHex) ? sHex : '#10b981',
    useGradient: chk('decEdUseGradient'),
    gradientAngle: Number(val('decEdGradientAngle', '135')) || 135,
    sticker: val('decEdSticker', '👑') || '💎',
    stickerScale: Math.min(1.6, Math.max(0.7, Number(val('decEdStickerScale', '1')) || 1)),
    stickerPosition: val('decEdStickerPosition', 'top-right'),
    imageUrl: val('decEdImageUrl', ''),
    isForSale: chk('decEdIsForSale'),
    isLimited,
    availableUntil: Number.isFinite(availableUntil) ? availableUntil : null
  };
}

let activeDecPreviewTab = 'all';

export function setDecEditorPreviewTab(tab) {
  activeDecPreviewTab = ['all', 'profile', 'collection', 'market', 'avatar'].includes(tab) ? tab : 'all';
  updateDecorationEditorLivePreview();
}

export function updateDecorationEditorLivePreview() {
  const container = document.getElementById('decEdLivePreviewContainer');
  if (!container) return;

  const title = document.getElementById('decEdTitle')?.value?.trim() || 'Новое украшение';
  const desc = document.getElementById('decEdDesc')?.value?.trim() || 'Эксклюзивное украшение Империи Миробайт';
  const price = Math.max(1, Number(document.getElementById('decEdPrice')?.value || 5000));
  const category = document.getElementById('decEdCategory')?.value || 'Эксклюзив';
  const rawSlot = document.getElementById('decEdSlot')?.value || 'avatar_badge';
  const slot = rawSlot === 'avatar_frame' ? 'avatar_crest' : rawSlot;
  const rarity = document.getElementById('decEdRarity')?.value || 'epic';
  const primaryColor = document.getElementById('decEdPrimaryColor')?.value || '#e6c875';
  const secondaryColor = document.getElementById('decEdSecondaryColor')?.value || '#10b981';
  const useGradient = !!document.getElementById('decEdUseGradient')?.checked;
  const gradientAngle = Number(document.getElementById('decEdGradientAngle')?.value || 135);
  const sticker = document.getElementById('decEdSticker')?.value || '💎';
  const stickerScale = Number(document.getElementById('decEdStickerScale')?.value || 1.1);
  const stickerPosition = document.getElementById('decEdStickerPosition')?.value || 'center';
  const imageUrl = document.getElementById('decEdImageUrl')?.value?.trim() || '';
  const isLimited = !!document.getElementById('decEdIsLimited')?.checked;

  const dec = { title, description: desc, price, category, slot, rarity, primaryColor, secondaryColor, useGradient, gradientAngle, sticker, stickerScale, stickerPosition, imageUrl };
  const rarCfg = DECORATION_RARITIES[rarity] || DECORATION_RARITIES.epic;
  const bgStyle = getDecorationVisualStyle(dec);
  const { url: imgSrc, fallback: imgFallback } = getDecorationImageWithFallback(dec);
  const slotLabel = DECORATION_SLOTS[slot]?.label || 'Украшение';
  const u = getActiveUser();
  const sampleFrameStyle = buildFrameInlineStyle(Core?.appData?.settings?.frameStyles?.[u?.avatarFrame || 'default'] || DEFAULT_FRAME_STYLE_CONFIG);
  const safeAvatarUrl = sanitizeImageUrl(u?.avatar || u?.avatarUrl || '');
  const userAvatarHtml = safeAvatarUrl
    ? `<img src="${escapeHtml(safeAvatarUrl)}" loading="lazy" decoding="async" class="w-full h-full object-cover">`
    : `<i class="fa-solid fa-user-astronaut text-2xl text-bank-gold"></i>`;

  const avatarRealWidget = `
    <div class="relative inline-flex items-center justify-center flex-shrink-0">
      <div class="w-16 h-16 overflow-hidden bg-black flex items-center justify-center shadow-xl" style="${sampleFrameStyle}">
        ${userAvatarHtml}
      </div>
      ${slot === 'avatar_badge' ? `<span class="absolute -bottom-1.5 -right-1.5 z-20 w-7 h-7 rounded-full border-2 flex items-center justify-center text-sm shadow-lg" style="background:${bgStyle}; border-color:${primaryColor}; transform:scale(${Math.min(1.25, Math.max(0.85, stickerScale))});">${escapeHtml(sticker)}</span>` : ''}
      ${slot === 'avatar_crest' ? `<span class="absolute -top-2 -left-2 z-20 w-7 h-7 rounded-xl border-2 flex items-center justify-center text-sm shadow-lg" style="background:${bgStyle}; border-color:${primaryColor}; box-shadow:0 0 12px ${primaryColor}99; transform:scale(${Math.min(1.25, Math.max(0.85, stickerScale))});">${escapeHtml(sticker)}</span>` : ''}
    </div>
  `;

  const tabs = [
    { key: 'all', label: 'Все 4' },
    { key: 'profile', label: '1. Профиль' },
    { key: 'collection', label: '2. Коллекция' },
    { key: 'market', label: '3. Рынок' },
    { key: 'avatar', label: '4. Аватар' }
  ];

  const show = (k) => activeDecPreviewTab === 'all' || activeDecPreviewTab === k;
  const gridCls = activeDecPreviewTab === 'all' ? 'grid grid-cols-1 md:grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3';

  container.innerHTML = `
    <div class="flex flex-wrap gap-1.5 pb-2 border-b border-bank-border/60">
      ${tabs.map(t => `
        <button type="button" onclick="setDecEditorPreviewTab('${t.key}')" class="px-2.5 py-1 rounded-xl text-[10px] font-royal font-bold uppercase transition-all ${activeDecPreviewTab === t.key ? 'bg-bank-gold text-black shadow' : 'bg-bank-surface text-emerald-300 border border-bank-border hover:border-bank-gold/50'}">${t.label}</button>
      `).join('')}
    </div>

    <div class="${gridCls} pt-2">
      ${show('profile') ? `
        <div class="p-3.5 rounded-2xl bg-bank-surface/90 border border-bank-border space-y-2.5">
          <div class="text-[10px] font-royal font-bold uppercase text-emerald-400">1. Профиль пользователя</div>
          <div class="flex items-center gap-3.5 p-3 rounded-2xl bg-bank-darkest/90 border border-bank-gold/30">
            ${avatarRealWidget}
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-royal text-sm font-black text-white">${escapeHtml(u?.username || 'Гражданин')}</span>
                ${slot === 'name_tag' ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-royal font-bold border" style="background:${primaryColor}25;border-color:${primaryColor};color:${primaryColor};">${escapeHtml(sticker)} ${escapeHtml(title)}</span>` : ''}
              </div>
              <div class="text-[10px] text-emerald-300/80">Слот: <b class="text-bank-gold">${escapeHtml(slotLabel)}</b></div>
              <div class="text-[10px] text-emerald-400/75">Рамка аватара остаётся независимой и не перекрывается.</div>
            </div>
          </div>
        </div>
      ` : ''}

      ${show('collection') ? `
        <div class="p-3.5 rounded-2xl bg-bank-surface/90 border border-bank-border space-y-2.5">
          <div class="text-[10px] font-royal font-bold uppercase text-emerald-400">2. Коллекция владельца</div>
          <div class="p-3 rounded-2xl bg-bank-darkest border flex items-center gap-3" style="border-color:${primaryColor}88;">
            <div class="w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0 border flex items-center justify-center p-1" style="background:${bgStyle}; border-color:${primaryColor};">
              <img src="${escapeHtml(imgSrc)}" onerror="this.onerror=null;this.src='${escapeJsAttr(imgFallback)}'" class="w-full h-full object-contain">
            </div>
            <div class="min-w-0 flex-1 space-y-1">
              <div class="text-xs font-royal font-black text-white truncate">${escapeHtml(title)}</div>
              <div class="flex flex-wrap gap-1">
                <span class="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 text-[9px] font-bold">✓ Навсегда</span>
                <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border" style="color:${rarCfg.color};border-color:${rarCfg.color}66;">${rarCfg.label}</span>
              </div>
              <div class="text-[10px] font-mono text-bank-gold">${Core?.formatBaity ? Core.formatBaity(price) : price + ' ฿'}</div>
            </div>
          </div>
        </div>
      ` : ''}

      ${show('market') ? `
        <div class="p-3.5 rounded-2xl bg-bank-surface/90 border border-bank-border space-y-2.5">
          <div class="text-[10px] font-royal font-bold uppercase text-emerald-400">3. Карточка на рынке</div>
          <div class="p-3 rounded-2xl bg-bank-darkest border flex flex-col gap-2" style="border-color:${primaryColor}88;">
            <div class="w-full h-28 rounded-xl overflow-hidden flex items-center justify-center relative p-2" style="background:${bgStyle};">
              <img src="${escapeHtml(imgSrc)}" class="max-h-full max-w-full object-contain drop-shadow-lg">
              ${isLimited ? '<span class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-lg bg-amber-500 text-black text-[9px] font-black uppercase">⏳ Лимит</span>' : ''}
              <span class="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-lg bg-black/80 text-[9px] font-bold" style="color:${rarCfg.color};">${rarCfg.label}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="text-xs font-royal font-black text-white truncate">${escapeHtml(title)}</div>
                <div class="text-[10px] text-emerald-300/75 truncate">${escapeHtml(category)} • ${escapeHtml(desc)}</div>
              </div>
              <span class="px-2.5 py-1 rounded-xl bg-bank-gold text-black font-royal font-black text-[10px] whitespace-nowrap">${Core?.formatBaity ? Core.formatBaity(price) : price + ' ฿'}</span>
            </div>
          </div>
        </div>
      ` : ''}

      ${show('avatar') ? `
        <div class="p-3.5 rounded-2xl bg-bank-surface/90 border border-bank-border space-y-2.5">
          <div class="text-[10px] font-royal font-bold uppercase text-emerald-400">4. Отображение рядом с аватаром (реальный слой)</div>
          <div class="p-4 rounded-2xl bg-bank-darkest/90 border border-bank-border flex flex-col items-center justify-center gap-2.5">
            ${avatarRealWidget}
            <div class="text-[11px] font-royal font-bold text-white flex items-center gap-1.5">
              <span>${escapeHtml(u?.username || 'Гражданин')}</span>
              ${slot === 'name_tag' ? `<span class="px-1.5 py-0.5 rounded-md text-[9px] border" style="background:${primaryColor}25;border-color:${primaryColor};color:${primaryColor};">${escapeHtml(sticker)} ${escapeHtml(title)}</span>` : ''}
            </div>
            <div class="text-[10px] text-emerald-400/75 text-center">Точное отображение без перекрытия лица и рамки</div>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

export async function saveAdminDecoration(e) {
  if (e) e.preventDefault();
  if (!Core || !Core.guardAdminAction('save_decoration')) return;
  const d = readDecEditorFormValues();
  if (!d.id || d.id.length < 2) return Core.showToast('Укажите корректный уникальный ID украшения (латиница/цифры)!', 'error');
  if (!d.title) return Core.showToast('Укажите название украшения!', 'error');
  if (d.isLimited && (!d.availableUntil || d.availableUntil <= Core.getServerTime())) {
    return Core.showToast('Укажите будущую дату окончания временного предложения!', 'error');
  }

  const now = Core.getServerTime();
  const existing = Core.appData.decorationsCatalog?.[d.id];
  const record = cleanFirebaseObject({
    ...d,
    prestige: Math.max(10, Math.round(Math.sqrt(Math.max(1, d.price)) / 2)),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    createdBy: existing?.createdBy || Core.state.currentUser || 'admin',
    deletedFromCatalog: false
  });

  await Core.db.ref(`bankData/decorationsCatalog/${d.id}`).set(record);
  await Core.addSecurityLog(
    adminEditingDecId ? 'Редактирование украшения' : 'Создание украшения',
    `Админ @${Core.state.currentUser} сохранил украшение «${d.title}» (${d.id}) за ${Core.formatBaity(d.price)}`
  );
  adminEditingDecId = d.id;
  Core.showToast(`💎 Украшение «${d.title}» сохранено в каталоге!`, 'success');
  renderAdminDecorationsList();
}

export async function toggleAdminDecorationSale(decId) {
  if (!Core || !Core.guardAdminAction('toggle_decoration_sale')) return;
  const item = Core.appData.decorationsCatalog?.[decId];
  if (!item) return;
  const next = item.isForSale === false;
  await Core.db.ref(`bankData/decorationsCatalog/${decId}/isForSale`).set(next);
  Core.showToast(next ? `Продажа «${item.title}» включена!` : `Продажа «${item.title}» приостановлена.`, 'info');
  renderAdminDecorationsList();
}

export async function quickEditAdminDecorationPrice(decId) {
  if (!Core || !Core.guardAdminAction('edit_decoration_price')) return;
  const item = Core.appData.decorationsCatalog?.[decId];
  if (!item) return;
  const raw = prompt(`Новая стоимость для «${item.title}» (в Байти ฿):`, String(item.price || 0));
  if (raw === null) return;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return Core.showToast('Некорректная цена!', 'error');
  await Core.db.ref(`bankData/decorationsCatalog/${decId}/price`).set(Math.round(num));
  Core.showToast(`Цена «${item.title}» изменена на ${Core.formatBaity(Math.round(num))}`, 'success');
  renderAdminDecorationsList();
}

export async function deleteAdminDecorationFromCatalog(decId) {
  if (!Core || !Core.guardAdminAction('delete_decoration')) return;
  const item = Core.appData.decorationsCatalog?.[decId];
  if (!item) return;
  const ok = await Core.askRoyalConfirm(
    `Удалить украшение «${item.title}» из каталога магазина? Уже купленные пользователями экземпляры сохранятся у владельцев навсегда.`
  );
  if (!ok) return;
  await Core.db.ref(`bankData/decorationsCatalog/${decId}`).update({
    deletedFromCatalog: true,
    isForSale: false,
    deletedAt: Core.getServerTime()
  });
  await Core.addSecurityLog('Удаление украшения из каталога', `Админ @${Core.state.currentUser} скрыл «${item.title}» (${decId}) из каталога (владельцы сохранены).`);
  Core.showToast(`«${item.title}» удалено из каталога. Купленные экземпляры сохранены у игроков.`, 'info');
  renderAdminDecorationsList();
}

export function renderAdminDecorationsList() {
  const list = document.getElementById('adminCreatedDecorationsList');
  if (!list || !Core) return;
  const now = Core.getServerTime();
  const instances = Object.values(Core.appData.decorationInstances || {});
  const items = Object.values(Core.appData.decorationsCatalog || {}).filter(d => d && !d.deletedFromCatalog);

  if (items.length === 0) {
    list.innerHTML = `<div class="col-span-full text-center py-6 text-emerald-400/70 text-xs">Пока нет пользовательских украшений. Нажмите «Создать украшение» выше!</div>`;
    return;
  }

  list.innerHTML = items.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0)).map(item => {
    const ownersCount = instances.filter(i => i && i.decorationId === item.id).length;
    const rar = DECORATION_RARITIES[item.rarity] || DECORATION_RARITIES.rare;
    const style = getDecorationVisualStyle(item);
    const imgInfo = getDecorationImageWithFallback(item);
    const expired = item.isLimited && item.availableUntil && Number(item.availableUntil) <= now;
    const statusText = item.isForSale === false
      ? '<span class="text-rose-400">Отключено</span>'
      : expired
        ? '<span class="text-amber-400">Срок истёк</span>'
        : item.isLimited
          ? `<span class="text-amber-300">⏳ До ${new Date(Number(item.availableUntil)).toLocaleDateString('ru-RU')}</span>`
          : '<span class="text-emerald-400">В продаже</span>';

    return `
      <div class="p-3 rounded-2xl bg-bank-darkest border flex flex-col justify-between gap-2.5" style="border-color:${style.c1}66;">
        <div class="flex items-start gap-2.5">
          <div class="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0 border relative" style="border-color:${style.c1}; background:${style.bg};">
            <img src="${escapeHtml(imgInfo.url)}" onerror="this.onerror=null;this.src='${escapeJsAttr(imgInfo.fallback)}'" class="w-full h-full object-cover">
            <span class="absolute bottom-0 right-0 text-xs bg-black/75 rounded-tl px-0.5">${escapeHtml(item.sticker || '💎')}</span>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="font-royal font-bold text-xs text-white truncate">${escapeHtml(item.title)}</span>
              <span class="text-[9px] px-1.5 py-0.5 rounded font-bold" style="background:${rar.bg}; color:${rar.color};">${escapeHtml(rar.label)}</span>
            </div>
            <div class="text-[10px] font-mono text-bank-gold mt-0.5">${Core.formatBaity(item.price)} • Владельцев: <b>${ownersCount}</b></div>
            <div class="text-[10px] font-mono">${statusText} • ID: ${escapeHtml(item.id)}</div>
          </div>
        </div>
        <div class="flex flex-wrap gap-1 pt-2 border-t border-bank-border/50">
          <button type="button" onclick="editDecorationInAdmin('${escapeJsAttr(item.id)}')" class="px-2 py-1 rounded-lg bg-bank-surface hover:bg-bank-card border border-bank-gold/50 text-bank-gold text-[10px] font-bold">✏️ Редакт.</button>
          <button type="button" onclick="quickEditAdminDecorationPrice('${escapeJsAttr(item.id)}')" class="px-2 py-1 rounded-lg bg-bank-surface hover:bg-bank-card border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">💰 Цена</button>
          <button type="button" onclick="toggleAdminDecorationSale('${escapeJsAttr(item.id)}')" class="px-2 py-1 rounded-lg bg-bank-surface hover:bg-bank-card border border-amber-500/40 text-amber-300 text-[10px] font-bold">${item.isForSale === false ? '▶ Включить' : '⏸ Выкл.'}</button>
          <button type="button" onclick="deleteAdminDecorationFromCatalog('${escapeJsAttr(item.id)}')" class="px-2 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-800 border border-rose-500/50 text-rose-200 text-[10px] font-bold">🗑 Удалить</button>
        </div>
      </div>
    `;
  }).join('');
}

// -------------------------------------------------------------------------
// 6. УЛУЧШЕННАЯ ПАНЕЛЬ АДМИНИСТРАТОРА (9 КАТЕГОРИЙ + ПОИСК + ГЛАВНАЯ)
// -------------------------------------------------------------------------
const ADMIN_CATEGORIES = [
  { key: 'overview',      icon: 'fa-gauge-high',      label: '1. Главная панель',       keywords: 'главная статистика обзор резерв масса события сводка' },
  { key: 'users',         icon: 'fa-users',           label: '2. Пользователи',         keywords: 'пользователи счета балансы поиск фильтры начисление списание аккаунты статусы' },
  { key: 'economy',       icon: 'fa-coins',           label: '3. Экономика',            keywords: 'экономика налоги биржа кредиты валюта резерв промыслы бизнесы' },
  { key: 'market',        icon: 'fa-store',           label: '4. Рынок',                keywords: 'рынок цены магазин ивенты аукцион товары картины авто' },
  { key: 'customization', icon: 'fa-wand-magic-sparkles', label: '5. Кастомизация',     keywords: 'кастомизация рамки украшения дизайн карты купюры герб иконка темы стикеры цены косметики' },
  { key: 'moderation',    icon: 'fa-gavel',           label: '6. Модерация',            keywords: 'модерация предупреждения штрафы блокировки санкции депеши перехват' },
  { key: 'security',      icon: 'fa-shield-halved',   label: '7. Безопасность',         keywords: 'безопасность логи журнал транзакции права администратор владелец' },
  { key: 'bank_settings', icon: 'fa-sliders',         label: '8. Настройки банка',      keywords: 'настройки полигон казино глобальные параметры резерв эмиссия' }
];

const ADMIN_CUSTOMIZATION_SUB_MAP = {
  frames:      ['adminBlock-frameEditor'],
  decorations: ['adminCatBlock-decorations'],
  cards:       ['adminBlock-cardDesigns'],
  vip:         ['adminBlock-emblemIcon'],
  prices:      ['adminBlock-shopPrices']
};

const ADMIN_BLOCK_MAP = {
  overview:      ['adminCatBlock-overview'],
  users:         ['adminBlock-treasury', 'adminBlock-usersList'],
  economy:       ['adminBlock-economySettings', 'adminBlock-businessCatalog', 'adminBlock-topMagnates'],
  market:        ['adminBlock-shopPrices', 'adminBlock-eventsAuction'],
  customization: ['adminCustomizationSubBar', 'adminBlock-frameEditor', 'adminCatBlock-decorations', 'adminBlock-cardDesigns', 'adminBlock-emblemIcon', 'adminBlock-shopPrices'],
  moderation:    ['adminBlock-superAdminModeration', 'adminBlock-mailIntercept'],
  security:      ['adminBlock-ownerAccess', 'adminBlock-securityLogs', 'adminBlock-liveTx'],
  bank_settings: ['adminBlock-casinoSettings'],
  pets: ['adminCatBlock-pets']
};

export function switchAdminCustomizationSubTab(subKey) {
  if (!Core) return;
  const valid = ADMIN_CUSTOMIZATION_SUB_MAP[subKey] ? subKey : 'frames';
  Core.state.currentAdminCustomSubTab = valid;
  const allSubBlocks = Object.values(ADMIN_CUSTOMIZATION_SUB_MAP).flat();
  const activeSet = new Set(ADMIN_CUSTOMIZATION_SUB_MAP[valid]);
  allSubBlocks.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', !activeSet.has(id));
  });
  Object.keys(ADMIN_CUSTOMIZATION_SUB_MAP).forEach(k => {
    const btn = document.getElementById(`adminCustSubBtn-${k}`);
    if (!btn) return;
    btn.className = k === valid
      ? 'tap-btn px-3 py-1.5 rounded-xl bg-bank-gold text-black font-royal font-black text-[10px] sm:text-xs uppercase shadow-md transition-all whitespace-nowrap'
      : 'tap-btn px-3 py-1.5 rounded-xl bg-bank-darkest text-emerald-200 border border-bank-border hover:border-bank-gold/60 font-royal font-bold text-[10px] sm:text-xs uppercase transition-all whitespace-nowrap';
  });
  if (valid === 'frames') initAdminFrameEditorUI();
  if (valid === 'decorations') initDecorationEditorUI();
  if (valid === 'cards') Core.renderTreasuryCardDesigns();
  if (valid === 'prices') Core.populateAdminShopPriceEditor();
}

export function switchAdminCategory(catKey) {
  if (!Core) return;
  const legacyMap = { business: 'economy', casino: 'bank_settings', decorations: 'customization', design: 'customization' };
  const resolved = legacyMap[catKey] || (ADMIN_BLOCK_MAP[catKey] ? catKey : 'overview');
  Core.state.currentAdminSubTab = resolved;

  ['users', 'economy', 'business', 'casino'].forEach(k => {
    document.getElementById(`adminTabView-${k}`)?.classList.remove('hidden');
  });

  const allBlockIds = Array.from(new Set(Object.values(ADMIN_BLOCK_MAP).flat()));
  const activeBlockIds = new Set(ADMIN_BLOCK_MAP[resolved] || []);
  allBlockIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('hidden', !activeBlockIds.has(id));
  });

  ADMIN_CATEGORIES.forEach(cat => {
    const active = cat.key === resolved;
    const btn = document.getElementById(`adminNavBtn-${cat.key}`);
    if (!btn) return;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  if (resolved === 'overview') renderAdminOverviewDashboard();
  if (resolved === 'users') Core.renderAdminUsersCompactCards();
  if (resolved === 'economy') { Core.renderAdminLoansList(); Core.renderAdminBusinessConfigInputs(); Core.renderAdminTopMagnates(); }
  if (resolved === 'market') Core.populateAdminShopPriceEditor();
  if (resolved === 'customization') {
    const sub = catKey === 'decorations' ? 'decorations' : (catKey === 'design' ? 'frames' : (Core.state.currentAdminCustomSubTab || 'frames'));
    switchAdminCustomizationSubTab(sub);
  }
  if (resolved === 'moderation') Core.renderAdminAllMailsView();
  if (resolved === 'security') { Core.renderAdminSecurityLogs(); Core.renderAdminTransactionsTable(); }
  if (resolved === 'bank_settings') Core.populateAdminCasinoForm();
  if (typeof window !== 'undefined' && typeof window.renderMobileContextSubNav === 'function') {
    window.renderMobileContextSubNav();
  }
}

export function filterAdminFeatures(query) {
  const q = String(query || '').trim().toLowerCase();
  let visibleCount = 0;
  ADMIN_CATEGORIES.forEach(cat => {
    const match = !q || cat.label.toLowerCase().includes(q) || cat.keywords.includes(q);
    const btn = document.getElementById(`adminNavBtn-${cat.key}`);
    if (btn) btn.classList.toggle('hidden', !match);
    if (match) visibleCount++;
  });
  const lbl = document.getElementById('adminMobileSectionsCountLabel');
  if (lbl) lbl.textContent = `Разделы (${visibleCount})`;
}

export function renderAdminOverviewDashboard() {
  // Динамически вычисляем реальное число доступных разделов админки
  try {
    const navListEl = document.getElementById('adminUnifiedNavList');
    if (navListEl) {
      const visibleBtns = Array.from(navListEl.querySelectorAll('button[id^="adminNavBtn-"]')).filter(b => !b.classList.contains('hidden'));
      const cnt = visibleBtns.length;
      const lbl = document.getElementById('adminMobileSectionsCountLabel');
      const badge = document.getElementById('adminOverviewSectionsCountBadge');
      if (lbl) lbl.textContent = `Разделы (${cnt})`;
      if (badge) badge.textContent = `Активно разделов: ${cnt}`;
    }
  } catch (e) {}
  const box = document.getElementById('adminOverviewSummaryGrid');
  if (!box || !Core) return;
  const usersArr = Object.values(Core.appData.users || {});
  const blockedCount = usersArr.filter(u => u && u.isBlocked).length;
  const activeAuctions = Object.values(Core.appData.p2pAuctions || {}).filter(a => a && a.status === 'active').length;
  const customDecs = Object.values(Core.appData.decorationsCatalog || {}).filter(d => d && !d.deletedFromCatalog).length;
  const totalInstances = Object.keys(Core.appData.decorationInstances || {}).length;
  const recentLogs = (Core.appData.securityLogs || []).slice(-5).reverse();

  box.innerHTML = `
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      <div class="p-3 rounded-2xl bg-bank-darkest border border-emerald-500/40">
        <div class="text-[9px] uppercase font-mono text-emerald-400">Активных аукционов</div>
        <div class="text-lg sm:text-xl font-royal font-black text-white mt-0.5">${activeAuctions}</div>
      </div>
      <div class="p-3 rounded-2xl bg-bank-darkest border border-bank-gold/40">
        <div class="text-[9px] uppercase font-mono text-bank-gold">Создано украшений</div>
        <div class="text-lg sm:text-xl font-royal font-black text-bank-gold mt-0.5">${customDecs}</div>
      </div>
      <div class="p-3 rounded-2xl bg-bank-darkest border border-sky-500/40">
        <div class="text-[9px] uppercase font-mono text-sky-300">Экземпляров у игроков</div>
        <div class="text-lg sm:text-xl font-royal font-black text-sky-300 mt-0.5">${totalInstances}</div>
      </div>
      <div class="p-3 rounded-2xl bg-bank-darkest border border-rose-500/40">
        <div class="text-[9px] uppercase font-mono text-rose-300">Заблокировано</div>
        <div class="text-lg sm:text-xl font-royal font-black text-rose-300 mt-0.5">${blockedCount}</div>
      </div>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
      <button type="button" onclick="switchAdminCategory('decorations'); openCreateDecorationEditor();" class="tap-btn p-2.5 rounded-2xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-[10px] uppercase shadow">💎 Создать украшение</button>
      <button type="button" onclick="switchAdminCategory('users')" class="tap-btn p-2.5 rounded-2xl bg-bank-darkest border border-emerald-500/50 text-emerald-300 font-royal font-bold text-[10px] uppercase">👥 Управление счетами</button>
      <button type="button" onclick="switchAdminCategory('market')" class="tap-btn p-2.5 rounded-2xl bg-bank-darkest border border-amber-500/50 text-amber-300 font-royal font-bold text-[10px] uppercase">🏷️ Цены и Ивенты</button>
      <button type="button" onclick="switchAdminCategory('security')" class="tap-btn p-2.5 rounded-2xl bg-bank-darkest border border-rose-500/50 text-rose-300 font-royal font-bold text-[10px] uppercase">🛡️ Журнал безопасности</button>
    </div>

    <div class="p-3.5 rounded-2xl bg-bank-darkest/90 border border-bank-border space-y-2">
      <div class="text-[11px] font-royal font-bold text-bank-gold flex items-center justify-between">
        <span><i class="fa-solid fa-clock-rotate-left mr-1 text-emerald-400"></i> Последние события безопасности</span>
        <button type="button" onclick="switchAdminCategory('security')" class="text-[10px] text-emerald-400 hover:underline">Все логи →</button>
      </div>
      <div class="space-y-1.5">
        ${recentLogs.length === 0
          ? '<div class="text-[11px] text-emerald-500/60">Событий пока нет</div>'
          : recentLogs.map(l => `
              <div class="p-2 rounded-xl bg-bank-surface/70 border border-bank-border/50 text-[11px] flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <span class="font-bold text-white">${escapeHtml(l.title || 'Событие')}</span>
                  <span class="text-emerald-300/80 ml-1">${escapeHtml(l.details || '')}</span>
                </div>
                <span class="text-[9px] font-mono text-emerald-500 whitespace-nowrap">${escapeHtml(l.timestamp || '')}</span>
              </div>
            `).join('')
        }
      </div>
    </div>
  `;
}

// -------------------------------------------------------------------------
// 7. ОТДЕЛЬНАЯ СТРАНИЦА НАСТРОЕК (/#/seting И /#/settings) — 6 КАТЕГОРИЙ
// -------------------------------------------------------------------------
let currentSettingsTab = 'profile';
let currentProfileSubTab = 'editor';
let activeDeviceEditorMode = null;

export function switchProfileSettingsSubTab(subKey) {
  const validSub = ['editor', 'headers', 'collection'];
  currentProfileSubTab = validSub.includes(subKey) ? subKey : 'editor';
  if (Core && Core.state) Core.state.currentProfileSubTab = currentProfileSubTab;

  validSub.forEach(k => {
    const panel = document.getElementById(`profileSubPanel-${k}`);
    const btn = document.getElementById(`profileSubBtn-${k}`);
    if (panel) panel.classList.toggle('hidden', k !== currentProfileSubTab);
    if (btn) {
      btn.className = k === currentProfileSubTab
        ? 'tap-btn px-3 py-2 rounded-xl text-[11px] sm:text-xs font-royal font-black uppercase bg-bank-gold text-black shadow-md flex items-center gap-1.5 whitespace-nowrap'
        : 'tap-btn px-3 py-2 rounded-xl text-[11px] sm:text-xs font-royal font-bold uppercase bg-bank-darkest text-emerald-200 border border-bank-border hover:border-bank-gold/60 flex items-center gap-1.5 whitespace-nowrap';
    }
  });

  if (currentProfileSubTab === 'headers') {
    renderSettingsProfileHeadersBlock();
  } else if (currentProfileSubTab === 'collection') {
    const u = getActiveUser();
    if (u) renderSettingsCollectionTab(u, normalizeProfileSettings(u.profileSettings));
  } else if (typeof window !== 'undefined' && typeof window.initProfileVisualEditor === 'function') {
    window.initProfileVisualEditor();
  }
}

export function switchSettingsCategory(catKey) {
  // Единая 3-вкладочная структура Settings (v5.2.3) с полной обратной совместимостью старых ключей
  let targetKey = catKey;
  let targetSub = null;
  if (catKey === 'customization' || catKey === 'headers') {
    targetKey = 'profile';
    targetSub = 'headers';
  } else if (catKey === 'collection') {
    targetKey = 'profile';
    targetSub = 'collection';
  } else if (catKey === 'appearance') {
    targetKey = 'device';
  }
  const valid = ['profile', 'device', 'security'];
  currentSettingsTab = valid.includes(targetKey) ? targetKey : 'profile';
  if (Core && Core.state) Core.state.currentSettingsTab = currentSettingsTab;

  valid.forEach(k => {
    const view = document.getElementById(`settingsCatView-${k}`);
    const btn = document.getElementById(`settingsCatBtn-${k}`);
    if (view) view.classList.toggle('hidden', k !== currentSettingsTab);
    if (btn) {
      btn.className = k === currentSettingsTab
        ? 'tap-btn w-full sm:w-auto sm:flex-shrink-0 px-2.5 sm:px-3 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-royal font-black uppercase bg-bank-gold text-black shadow-md flex items-center justify-start sm:justify-center gap-1.5 text-left sm:whitespace-nowrap leading-tight'
        : 'tap-btn w-full sm:w-auto sm:flex-shrink-0 px-2.5 sm:px-3 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-royal font-bold uppercase bg-bank-darkest text-emerald-300 border border-bank-border hover:border-bank-gold/60 flex items-center justify-start sm:justify-center gap-1.5 text-left sm:whitespace-nowrap leading-tight';
    }
  });

  if (targetSub) {
    switchProfileSettingsSubTab(targetSub);
  }
  renderSettingsPage();
  if (typeof window !== 'undefined' && typeof window.renderMobileContextSubNav === 'function') {
    window.renderMobileContextSubNav();
  }
}

export function renderSettingsPage() {
  if (!Core || !Core.state.currentUser) return;
  const u = getActiveUser();
  if (!u) return;

  const ps = normalizeProfileSettings(u.profileSettings);
  const dp = normalizeDevicePrefs(u.devicePrefs || loadLocalDevicePrefs());

  // 1. Мой профиль
  const avPrev = document.getElementById('settingsPageAvatarPreview');
  if (avPrev) {
    avPrev.className = `w-16 h-16 rounded-2xl ${getAvatarFrameClass(u.avatarFrame)} overflow-hidden bg-black flex items-center justify-center`;
    const safeAv = sanitizeImageUrl(u.avatar);
    avPrev.innerHTML = safeAv
      ? `<img src="${escapeHtml(safeAv)}" class="w-full h-full object-cover">`
      : `<i class="fa-solid fa-user-astronaut text-2xl text-bank-gold"></i>`;
  }
  const bioEl = document.getElementById('settingsProfileBioInput');
  if (bioEl && document.activeElement !== bioEl) bioEl.value = ps.bio;
  const nameStyleEl = document.getElementById('settingsDisplayNameStyle');
  if (nameStyleEl) nameStyleEl.value = ps.displayNameStyle;

  const privIds = {
    privShowBio: ps.privacy.showBio,
    privShowBalance: ps.privacy.showBalance,
    privShowCollection: ps.privacy.showCollection,
    privShowStamps: ps.privacy.showStamps,
    privShowArt: ps.privacy.showArt,
    privShowJewelry: ps.privacy.showJewelry,
    privShowCars: ps.privacy.showCars,
    privShowOtherAssets: ps.privacy.showOtherAssets,
    privShowCollectionValue: ps.privacy.showCollectionValue
  };
  Object.entries(privIds).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.checked = !!val;
  });

  // 1b. Визуальный редактор публичного профиля (v5.2)
  if (typeof window !== 'undefined' && typeof window.initProfileVisualEditor === 'function') {
    window.initProfileVisualEditor();
  }

  // 1c. Украшения профиля и фоны шапки (единый источник правды)
  renderSettingsProfileHeadersBlock();

  // 1d. Моя коллекция + порядок витрины (внутри раздела Мой профиль)
  renderSettingsCollectionTab(u, ps);

  // 4. Внешний вид + валюта
  const cUnits = document.getElementById('settingsPageAutoConvert');
  const cOldRus = document.getElementById('settingsPageAutoOldRus');
  const cXY = document.getElementById('settingsPageShowXYGrid');
  if (cUnits) cUnits.checked = !!Core.userPrefs.autoConvertUnits;
  if (cOldRus) cOldRus.checked = !!Core.userPrefs.autoOldRus;
  if (cXY) cXY.checked = Core.userPrefs.showXYGrid !== false;

  // 2. Темы сайта + Интерфейс и устройство (ПК / Телефон)
  try {
    if (typeof window !== 'undefined' && typeof window.renderSiteThemeSelector === 'function') {
      window.renderSiteThemeSelector('siteThemeSelectorRoot');
    }
    renderSettingsDeviceTab(dp);
  } catch (err) {
    console.error('[Settings] Ошибка рендера раздела «Интерфейс и темы»:', err);
  }

  // 3. Безопасность
  try {
    const secInfo = document.getElementById('settingsSecurityAccountInfo');
    if (secInfo) {
      const roleText = u.isOwner ? 'Владелец Банка' : (u.isSuperAdmin ? 'Главный Админ' : (u.isAdmin ? 'Казначей' : 'Гражданин'));
      secInfo.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div class="p-2.5 rounded-xl bg-bank-surface border border-bank-border"><span class="text-[9px] text-emerald-400 uppercase block">Логин</span><b class="text-white">@${escapeHtml(u.username)}</b></div>
          <div class="p-2.5 rounded-xl bg-bank-surface border border-bank-border"><span class="text-[9px] text-emerald-400 uppercase block">Статус</span><b class="text-bank-gold">${escapeHtml(roleText)}</b></div>
          <div class="p-2.5 rounded-xl bg-bank-surface border border-bank-border"><span class="text-[9px] text-emerald-400 uppercase block">Регистрация</span><b class="text-emerald-200">${escapeHtml(u.registeredAt || 'Основатель')}</b></div>
          <div class="p-2.5 rounded-xl bg-bank-surface border border-bank-border"><span class="text-[9px] text-emerald-400 uppercase block">Хеширование</span><b class="text-emerald-400 font-mono">PBKDF2-SHA256</b></div>
        </div>
      `;
    }
    if (typeof window !== 'undefined' && typeof window.renderSecurityExtendedPanels === 'function') {
      window.renderSecurityExtendedPanels();
    }
  } catch (err) {
    console.error('[Settings] Ошибка рендера раздела «Безопасность»:', err);
  }
}

function renderSettingsCollectionTab(u, ps) {
  const orderBox = document.getElementById('settingsShowcaseOrderList');
  const catNames = {
    jewelry: '💎 Драгоценности',
    art: '🎨 Картины',
    stamps: '📮 Коллекционные марки',
    garage: '🏎️ Автомобили',
    business: '🏭 Промыслы',
    realestate: '🏢 Недвижимость',
    cosmos: '🌌 Космос'
  };
  if (orderBox) {
    orderBox.innerHTML = ps.showcaseOrder.map((k, idx) => `
      <div class="flex items-center justify-between p-2 rounded-xl bg-bank-darkest border border-bank-border text-xs">
        <span class="font-bold text-emerald-100">${idx + 1}. ${catNames[k] || k}</span>
        <div class="flex gap-1">
          <button type="button" onclick="moveShowcaseCategory('${k}', -1)" ${idx === 0 ? 'disabled' : ''} class="px-2 py-0.5 rounded bg-bank-surface border border-bank-border text-bank-gold disabled:opacity-30">↑</button>
          <button type="button" onclick="moveShowcaseCategory('${k}', 1)" ${idx === ps.showcaseOrder.length - 1 ? 'disabled' : ''} class="px-2 py-0.5 rounded bg-bank-surface border border-bank-border text-bank-gold disabled:opacity-30">↓</button>
        </div>
      </div>
    `).join('');
  }

  const itemsGrid = document.getElementById('settingsMyCollectionGrid');
  if (!itemsGrid) return;

  const hiddenSet = new Set(ps.hiddenItemIds || []);
  const allItems = [];

  // Украшения
  getUserOwnedDecorationsList(u).forEach(inst => {
    const snap = inst.snapshot || {};
    allItems.push({
      key: inst.instanceId,
      cat: '💎 Драгоценность (коллекция)',
      title: snap.title || 'Драгоценность',
      price: Number(inst.purchasePrice || 0),
      img: getDecorationImageWithFallback(snap).url,
      fallback: getDecorationImageWithFallback(snap).fallback
    });
  });

  // Инвентарь (картины, марки, авто, космос, прочее)
  (Array.isArray(u.inventory) ? u.inventory : []).forEach((item, idx) => {
    if (!item) return;
    const key = item.instanceId || `${item.id}_${idx}`;
    const isStamp = String(item.id || '').startsWith('stamp_');
    const catLabel = isStamp ? '📮 Марка' : item.category === 'art' ? '🎨 Картина' : item.category === 'garage' ? '🏎️ Авто' : item.category === 'cosmos' ? '🌌 Космос' : '📦 Предмет';
    const fb = generateRoyalArtSvgDataUrl('crown', item.title || 'Актив');
    allItems.push({
      key,
      cat: catLabel,
      title: item.title || 'Предмет',
      price: Number(item.price || 0),
      img: sanitizeImageUrl(item.artwork || item.image, fb),
      fallback: fb
    });
  });

  if (allItems.length === 0) {
    itemsGrid.innerHTML = `<div class="col-span-full text-center py-6 text-emerald-400/70 text-xs">В вашей коллекции пока нет приобретённых предметов. Загляните в Боярский Торгъ!</div>`;
    return;
  }

  itemsGrid.innerHTML = allItems.map(it => {
    const isHidden = hiddenSet.has(it.key);
    return `
      <div class="p-2.5 rounded-2xl bg-bank-darkest border ${isHidden ? 'border-rose-500/40 opacity-75' : 'border-emerald-500/40'} flex items-center justify-between gap-2.5">
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="${escapeHtml(it.img)}" onerror="this.onerror=null;this.src='${escapeJsAttr(it.fallback)}'" class="w-11 h-11 rounded-xl object-cover border border-bank-gold/40 flex-shrink-0">
          <div class="min-w-0">
            <div class="text-[9px] font-mono text-bank-gold">${escapeHtml(it.cat)}</div>
            <div class="font-bold text-xs text-white truncate">${escapeHtml(it.title)}</div>
            <div class="text-[10px] font-mono text-emerald-300">${Core.formatBaity(it.price)}</div>
          </div>
        </div>
        <button type="button" onclick="toggleItemPrivacyVisibility('${escapeJsAttr(it.key)}')" class="px-2.5 py-1.5 rounded-xl text-[10px] font-bold whitespace-nowrap ${isHidden ? 'bg-rose-950/80 text-rose-200 border border-rose-500/50' : 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'}">
          ${isHidden ? '🙈 Скрыт' : '👁 Виден'}
        </button>
      </div>
    `;
  }).join('');
}

function renderSettingsCustomizationTab(u) {
  const box = document.getElementById('settingsCustomizationContent');
  if (!box) return;

  const ownedFrames = Array.isArray(u.ownedFrames) ? u.ownedFrames : [];
  const ownedTitles = Array.isArray(u.ownedTitles) ? u.ownedTitles : [];
  const ownedCards = Array.isArray(u.ownedCards) ? u.ownedCards : [];
  const ownedDecs = getUserOwnedDecorationsList(u);
  const eq = getEquippedDecorationsResolved(u);
  const frameClass = getAvatarFrameClass(u.avatarFrame || 'default');
  const customFrameStyle = Core.appData.settings?.frameStyles?.[u.avatarFrame || 'default']
    ? buildFrameInlineStyle(Core.appData.settings.frameStyles[u.avatarFrame || 'default'])
    : '';
  const avatarInner = u.avatarImage
    ? `<img src="${escapeHtml(sanitizeImageUrl(u.avatarImage, ''))}" class="w-full h-full object-cover">`
    : `<i class="fa-solid fa-user-astronaut text-2xl text-bank-gold"></i>`;
  const ps = normalizeProfileSettings(u.profileSettings);

  // Живой предпросмотр профиля (такой же, как увидят другие игроки)
  const bgDecorHtml = eq.allPositioned.filter(x => x.pos === 'behind_avatar' || x.pos === 'center').map(({ inst }) => {
    const s = inst.snapshot || {};
    const st = getDecorationVisualStyle(s);
    return `<div class="absolute inset-0 pointer-events-none flex items-center justify-end pr-6 opacity-25 overflow-hidden rounded-2xl" style="background:radial-gradient(circle at 80% 50%, ${st.c1}55, transparent 65%);">${renderDecorationIconInnerHtml(s, 72)}</div>`;
  }).join('');

  const previewHtml = `
    <div class="p-4 rounded-2xl bg-bank-darkest border-2 border-bank-gold/50 space-y-3 relative overflow-hidden">
      ${bgDecorHtml}
      <div class="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-bank-border/60 pb-2">
        <span class="text-xs font-royal font-black text-bank-gold flex items-center gap-1.5">
          <i class="fa-solid fa-eye text-emerald-400"></i> Предпросмотр вашего профиля (как видят другие игроки)
        </span>
        <button type="button" onclick="saveUserCustomizationProfile()" class="tap-btn px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-bank-gold text-black font-royal font-black text-[10px] uppercase shadow-lg">
          💾 Сохранить и применить к профилю
        </button>
      </div>
      <div class="relative z-10 flex items-center gap-4 py-2">
        <div id="settingsCustomPreviewAvatarWrap" class="relative flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
          <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl ${frameClass} overflow-hidden bg-black flex items-center justify-center relative z-10" style="${customFrameStyle}">
            ${avatarInner}
          </div>
        </div>
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="font-royal font-black text-base sm:text-lg text-white truncate">@${escapeHtml(u.username)}</span>
            ${eq.name_tag ? `<span class="px-2 py-0.5 rounded-lg text-[10px] font-bold border" style="background:${getDecorationVisualStyle(eq.name_tag.snapshot || {}).c1}22;border-color:${getDecorationVisualStyle(eq.name_tag.snapshot || {}).c1};color:${getDecorationVisualStyle(eq.name_tag.snapshot || {}).c1};">${escapeHtml((eq.name_tag.snapshot?.sticker || '💎') + ' ' + (eq.name_tag.snapshot?.title || ''))}</span>` : ''}
          </div>
          <div class="text-xs text-bank-gold font-medium">${escapeHtml(u.customStatus || 'Полноправный гражданин')}</div>
          ${ps.bio ? `<p class="text-[11px] text-emerald-200/85 line-clamp-2">${escapeHtml(ps.bio)}</p>` : ''}
        </div>
      </div>
    </div>
  `;

  // 1. Украшения пользователя (с выбором позиции!)
  const posOptionsHtml = (curPos) => Object.values(DECORATION_POSITIONS).map(p =>
    `<option value="${p.key}" ${p.key === curPos ? 'selected' : ''}>${escapeHtml(p.short)}</option>`
  ).join('');

  const decHtml = ownedDecs.length === 0
    ? `<div class="text-xs text-emerald-400/70 py-3">У вас пока нет приобретённых украшений. <button type="button" onclick="openMarketDirect('jewelry')" class="text-bank-gold underline ml-1">Перейти в раздел «Кастомизация → Украшения»</button></div>`
    : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${ownedDecs.map(inst => {
        const snap = inst.snapshot || {};
        const isEq = isDecorationInstanceEquipped(u, inst.instanceId);
        const curPos = getEffectiveDecorationPosition(u, inst);
        const rar = DECORATION_RARITIES[snap.rarity] || DECORATION_RARITIES.rare;
        const slotInfo = DECORATION_SLOTS[snap.slot] || DECORATION_SLOTS.avatar_badge;
        const style = getDecorationVisualStyle(snap);
        return `
          <div class="p-3 rounded-2xl bg-bank-darkest border space-y-2" style="border-color:${isEq ? style.c1 : 'rgba(26,71,53,0.9)'};">
            <div class="flex items-center justify-between gap-2.5">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg border flex-shrink-0 overflow-hidden" style="background:${style.bg}; border-color:${style.c1};">${renderDecorationIconInnerHtml(snap, 26)}</div>
                <div class="min-w-0">
                  <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(snap.title || 'Драгоценность')}</div>
                  <div class="text-[9px] font-mono" style="color:${rar.color};">${escapeHtml(rar.label)} • ${escapeHtml(slotInfo.label)}</div>
                  <div class="text-[9px] text-emerald-400/80 font-mono">${inst.lockedInAuctionId ? '🔨 На аукционе' : '✓ Навсегда'}</div>
                </div>
              </div>
              <div class="flex flex-col gap-1">
                <button type="button" onclick="toggleEquipDecoration('${escapeJsAttr(inst.instanceId)}')" ${inst.lockedInAuctionId ? 'disabled' : ''} class="px-2.5 py-1 rounded-xl text-[10px] font-royal font-bold uppercase ${isEq ? 'bg-rose-950 text-rose-200 border border-rose-500/40' : 'bg-bank-gold text-black'} disabled:opacity-40">
                  ${isEq ? 'Снять' : 'Надеть'}
                </button>
                ${!inst.lockedInAuctionId ? `<button type="button" onclick="openCreateP2PAuctionModal('decoration|${escapeJsAttr(inst.instanceId)}')" class="px-2 py-0.5 rounded-lg bg-bank-surface border border-bank-gold/40 text-bank-gold text-[9px] font-bold">🔨 Аукцион</button>` : ''}
              </div>
            </div>
            <div class="flex items-center justify-between gap-2 pt-1.5 border-t border-bank-border/50">
              <span class="text-[10px] text-emerald-300/80">Расположение:</span>
              <select onchange="setDecorationPosition('${escapeJsAttr(inst.instanceId)}', this.value)" class="bg-bank-surface border border-bank-border rounded-lg px-2 py-1 text-[10px] text-white">
                ${posOptionsHtml(curPos)}
              </select>
            </div>
          </div>
        `;
      }).join('')}</div>`;

  // 2. Приобретённые рамки аватара
  const myFrames = PRIVILEGE_FRAMES_CATALOG.filter(f => ownedFrames.includes(f.id));
  const framesHtml = myFrames.length === 0
    ? `<div class="text-xs text-emerald-400/70 py-2">Приобретённых рамок пока нет.</div>`
    : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${myFrames.map(f => {
        const eq = u.avatarFrame === f.id;
        return `
          <div class="p-2.5 rounded-xl bg-bank-darkest border ${eq ? 'border-bank-gold' : 'border-bank-border'} flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-white truncate">${escapeHtml(f.name)}</span>
            <button type="button" onclick="equipAvatarFrame('${eq ? 'default' : f.id}')" class="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${eq ? 'bg-emerald-950 text-emerald-300' : 'bg-bank-gold text-black'}">${eq ? 'Снять' : 'Надеть'}</button>
          </div>
        `;
      }).join('')}</div>`;

  // 3. Приобретённые титулы
  const myTitles = PRIVILEGE_TITLES_CATALOG.filter(t => ownedTitles.includes(t.id));
  const titlesHtml = myTitles.length === 0
    ? `<div class="text-xs text-emerald-400/70 py-2">Приобретённых титулов пока нет.</div>`
    : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${myTitles.map(t => {
        const eq = u.customStatus === t.title;
        return `
          <div class="p-2.5 rounded-xl bg-bank-darkest border ${eq ? 'border-bank-gold' : 'border-bank-border'} flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-white truncate">«${escapeHtml(t.title)}»</span>
            <button type="button" onclick="equipPrivilegeTitle('${t.id}')" class="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${eq ? 'bg-emerald-950 text-emerald-300' : 'bg-bank-gold text-black'}">${eq ? 'Активен' : 'Выбрать'}</button>
          </div>
        `;
      }).join('')}</div>`;

  // 4. Приобретённые дизайны карт
  const customDesigns = Object.values(Core.appData.cardDesigns || {}).map(d => ({
    id: d.id, name: d.name, theme: d.theme || 'emerald', price: Number(d.price ?? 250)
  }));
  const myCards = [...BUILTIN_PAID_CARDS_CATALOG, ...customDesigns].filter(c => ownedCards.includes(c.id) || c.price === 0);
  const cardsHtml = `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <div class="p-2.5 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between gap-2">
        <span class="text-xs font-bold text-emerald-300">Классический Изумруд (базовый)</span>
        <button type="button" onclick="selectCardTheme('emerald')" class="px-2.5 py-1 rounded-lg bg-bank-surface border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase">Применить</button>
      </div>
      ${myCards.map(c => `
        <div class="p-2.5 rounded-xl bg-bank-darkest border border-bank-border flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-white truncate">${escapeHtml(c.name)}</span>
          <button type="button" onclick="selectCardThemeById('${escapeJsAttr(c.id)}')" class="px-2.5 py-1 rounded-lg bg-bank-gold text-black text-[10px] font-bold uppercase">Применить</button>
        </div>
      `).join('')}
    </div>
  `;

  box.innerHTML = `
    <div class="space-y-4">
      ${previewHtml}
      <div class="p-4 rounded-2xl bg-bank-surface/70 border border-bank-gold/40 space-y-2.5">
        <div class="flex items-center justify-between">
          <h4 class="font-royal text-sm font-bold text-bank-gold">💎 Мои украшения (${ownedDecs.length})</h4>
          <button type="button" onclick="openMarketDirect('jewelry')" class="text-[10px] text-emerald-300 hover:underline">Магазин украшений →</button>
        </div>
        ${decHtml}
      </div>
      <div class="p-4 rounded-2xl bg-bank-surface/70 border border-bank-border space-y-2.5">
        <h4 class="font-royal text-sm font-bold text-white">🖼️ Приобретённые рамки аватара (${myFrames.length})</h4>
        ${framesHtml}
      </div>
      <div class="p-4 rounded-2xl bg-bank-surface/70 border border-bank-border space-y-2.5">
        <h4 class="font-royal text-sm font-bold text-white">👑 Приобретённые титулы (${myTitles.length})</h4>
        ${titlesHtml}
      </div>
      <div class="p-4 rounded-2xl bg-bank-surface/70 border border-bank-border space-y-2.5">
        <h4 class="font-royal text-sm font-bold text-white">💳 Доступные дизайны банковских карт</h4>
        ${cardsHtml}
      </div>
    </div>
  `;
  const prevWrap = document.getElementById('settingsCustomPreviewAvatarWrap');
  if (prevWrap) renderAvatarDecorOverlays(prevWrap, u, { compact: false, layerClass: 'mb-settings-preview-decor' });
}

export async function saveProfileBioAndPrivacy() {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  const cur = normalizeProfileSettings(u.profileSettings);
  const next = cleanFirebaseObject({
    ...cur,
    bio: (document.getElementById('settingsProfileBioInput')?.value || '').trim().slice(0, 400),
    displayNameStyle: document.getElementById('settingsDisplayNameStyle')?.value || 'default',
    privacy: {
      showBio: !!document.getElementById('privShowBio')?.checked,
      showBalance: !!document.getElementById('privShowBalance')?.checked,
      showCollection: !!document.getElementById('privShowCollection')?.checked,
      showStamps: !!document.getElementById('privShowStamps')?.checked,
      showArt: !!document.getElementById('privShowArt')?.checked,
      showJewelry: !!document.getElementById('privShowJewelry')?.checked,
      showCars: !!document.getElementById('privShowCars')?.checked,
      showOtherAssets: !!document.getElementById('privShowOtherAssets')?.checked,
      showCollectionValue: !!document.getElementById('privShowCollectionValue')?.checked
    }
  });
  await Core.db.ref(`bankData/users/${normalizeLogin(u.username)}/profileSettings`).set(next);
  Core.showToast('Настройки профиля и приватности сохранены!', 'success');
}

export async function toggleItemPrivacyVisibility(itemKey) {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  const cur = normalizeProfileSettings(u.profileSettings);
  const set = new Set(cur.hiddenItemIds || []);
  if (set.has(itemKey)) set.delete(itemKey);
  else set.add(itemKey);
  cur.hiddenItemIds = Array.from(set);
  await Core.db.ref(`bankData/users/${normalizeLogin(u.username)}/profileSettings`).set(cleanFirebaseObject(cur));
  renderSettingsCollectionTab(u, cur);
  Core.showToast(set.has(itemKey) ? 'Предмет скрыт от посторонних' : 'Предмет снова виден в профиле', 'info');
}

export async function moveShowcaseCategory(catKey, dir) {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  const cur = normalizeProfileSettings(u.profileSettings);
  const idx = cur.showcaseOrder.indexOf(catKey);
  const nextIdx = idx + Number(dir);
  if (idx < 0 || nextIdx < 0 || nextIdx >= cur.showcaseOrder.length) return;
  const arr = [...cur.showcaseOrder];
  [arr[idx], arr[nextIdx]] = [arr[nextIdx], arr[idx]];
  cur.showcaseOrder = arr;
  await Core.db.ref(`bankData/users/${normalizeLogin(u.username)}/profileSettings`).set(cleanFirebaseObject(cur));
  renderSettingsCollectionTab(u, cur);
}

export function saveSettingsPageAppearancePrefs() {
  if (!Core || Core.guardDemoReadOnly()) return;
  Core.userPrefs.autoConvertUnits = !!document.getElementById('settingsPageAutoConvert')?.checked;
  Core.userPrefs.autoOldRus = !!document.getElementById('settingsPageAutoOldRus')?.checked;
  Core.userPrefs.showXYGrid = !!document.getElementById('settingsPageShowXYGrid')?.checked;
  localStorage.setItem('mb_pref_auto_convert_units', String(Core.userPrefs.autoConvertUnits));
  localStorage.setItem('mb_pref_auto_oldrus', String(Core.userPrefs.autoOldRus));
  localStorage.setItem('mb_pref_xy_grid', String(Core.userPrefs.showXYGrid));
  Core.requestRender();
  Core.showToast('Настройки отображения сохранены!', 'success');
}

// -------------------------------------------------------------------------
// 8. НЕЗАВИСИМЫЕ НАСТРОЙКИ ДИЗАЙНА ДЛЯ ПК И ТЕЛЕФОНА (П. 13)
// -------------------------------------------------------------------------
function loadLocalDevicePrefsRaw() {
  try {
    const raw = JSON.parse(localStorage.getItem('mb_device_prefs_v1') || 'null');
    return (raw && typeof raw === 'object') ? raw : null;
  } catch (e) {
    return null;
  }
}

function loadLocalDevicePrefs() {
  return normalizeDevicePrefs(loadLocalDevicePrefsRaw());
}

function mergeDevicePrefsSources(userPrefs, localRaw) {
  const base = normalizeDevicePrefs(userPrefs);
  if (!localRaw) return base;
  const loc = normalizeDevicePrefs(localRaw);
  const localTs = Number(localRaw._updatedAt || 0);
  const userTs = Number(userPrefs?._updatedAt || 0);
  // Если локально сохраняли настройки позже (или у пользователя в БД ещё нет _updatedAt), приоритет у свежих локальных настроек
  if (localTs >= userTs || !userPrefs) {
    return normalizeDevicePrefs({
      desktop: { ...base.desktop, ...(localRaw.desktop || {}) },
      mobile: { ...base.mobile, ...(localRaw.mobile || {}) }
    });
  }
  return base;
}

export function isCurrentlyMobileLayout() {
  return !!(Core?.userPrefs?.phoneShell || window.innerWidth < 768);
}

export function switchDevicePrefsEditorMode(mode) {
  activeDeviceEditorMode = mode === 'mobile' ? 'mobile' : 'desktop';
  const u = getActiveUser();
  const dp = mergeDevicePrefsSources(u?.devicePrefs, loadLocalDevicePrefsRaw());
  renderSettingsDeviceTab(dp);
}

function renderPersonalizationLivePreviewHtml(u, activeBucket, isMobPreview) {
  const themeKey = normalizeSiteThemeId(activeBucket.accentTheme || getSavedDeviceTheme(isMobPreview ? 'mobile' : 'desktop'));
  const tMeta = getSiteThemeMeta(themeKey);
  const [pBg, pSurf, pAccent] = tMeta.swatches;
  const theme = { label: tMeta.name, previewBg: pBg, previewSurface: pSurf, previewAccent: pAccent };
  const eq = getEquippedDecorationsResolved(u);
  const frameStyle = buildFrameInlineStyle(Core?.appData?.settings?.frameStyles?.[u?.avatarFrame || 'default'] || DEFAULT_FRAME_STYLE_CONFIG);
  const _safeAvUrl = sanitizeImageUrl(u?.avatar || u?.avatarUrl || '');
  const avatarHtml = _safeAvUrl
    ? `<img src="${escapeHtml(_safeAvUrl)}" loading="lazy" decoding="async" class="w-full h-full object-cover">`
    : `<i class="fa-solid fa-user-astronaut text-lg text-bank-gold"></i>`;
  const badgeSnap = eq.avatar_badge?.snapshot;
  const crestSnap = (eq.avatar_crest || eq.avatar_frame)?.snapshot;

  const radMap = { sharp: '10px', balanced: '18px', soft: '26px' };
  const cardRadius = radMap[activeBucket.uiRadius] || '18px';
  const op = Number.isFinite(Number(activeBucket.uiCardOpacity)) ? Number(activeBucket.uiCardOpacity) : 0.62;
  const blurPx = activeBucket.uiSurface === 'matte' ? 0 : (Number.isFinite(Number(activeBucket.uiCardBlur)) ? Number(activeBucket.uiCardBlur) : 18);
  const sheenCss = activeBucket.uiSheen !== false ? 'inset 0 1px 0 rgba(255,255,255,0.14)' : 'none';
  const bgStyle = activeBucket.uiBg === 'orbs'
    ? `background: radial-gradient(circle at 18% 20%, ${pAccent}33, transparent 52%), radial-gradient(circle at 86% 80%, #10b98133, transparent 50%), ${theme.previewBg};`
    : (activeBucket.uiBg === 'glow'
      ? `background: radial-gradient(ellipse at 50% 0%, #10b9812b, transparent 65%), ${theme.previewBg};`
      : `background: ${theme.previewBg};`);
  const cardOpacityEff = activeBucket.uiSurface === 'matte' ? Math.max(0.92, op) : op;

  return `
    <div class="p-4 space-y-3 transition-all relative overflow-hidden" style="${bgStyle} border-radius:${cardRadius}; box-shadow: 0 14px 34px rgba(0,0,0,0.45);">
      <div class="flex items-center justify-between gap-2 text-[10px]">
        <span class="font-royal font-bold uppercase tracking-wider" style="color:${theme.previewAccent};">
          <i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Живой предпросмотр (${isMobPreview ? 'Телефон' : 'Компьютер'} • ${escapeHtml(theme.label)})
        </span>
        <span class="font-mono opacity-80 text-emerald-200">${Math.round(op * 100)}% • ${blurPx}px</span>
      </div>
      <div class="p-3.5 flex items-center justify-between gap-3 transition-all" style="background: color-mix(in srgb, ${theme.previewSurface} ${Math.round(cardOpacityEff * 100)}%, transparent); backdrop-filter: blur(${blurPx}px); -webkit-backdrop-filter: blur(${blurPx}px); border-radius:${cardRadius}; box-shadow: 0 10px 24px rgba(0,0,0,0.34), ${sheenCss};">
        <div class="flex items-center gap-3 min-w-0">
          <div class="relative flex-shrink-0">
            <div class="w-11 h-11 overflow-hidden bg-black/70 flex items-center justify-center rounded-xl" style="${frameStyle}">${avatarHtml}</div>
            ${badgeSnap ? `<span class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[9px]" style="background:${getDecorationVisualStyle(badgeSnap)};">${escapeHtml(badgeSnap.sticker || '💎')}</span>` : ''}
            ${crestSnap ? `<span class="absolute -top-1 -left-1 w-4 h-4 rounded-md flex items-center justify-center text-[9px]" style="background:${getDecorationVisualStyle(crestSnap)};">${escapeHtml(crestSnap.sticker || '👑')}</span>` : ''}
          </div>
          <div class="min-w-0">
            <div class="text-[10px] uppercase tracking-wider text-emerald-300/75 font-semibold">Доступный баланс</div>
            <div class="text-sm sm:text-base font-royal font-black text-white truncate">${Core?.formatBaity ? Core.formatBaity(u?.balance || 0) : '0 ฿'}</div>
            <div class="text-[10px] text-emerald-200/80 truncate">${escapeHtml(u?.username || 'Гражданин')}</div>
          </div>
        </div>
        <span class="px-3 py-1.5 font-royal font-black text-[10px] uppercase text-black shadow-md flex-shrink-0" style="background:${theme.previewAccent}; border-radius: max(8px, calc(${cardRadius} - 6px));">Перевести</span>
      </div>
    </div>
  `;
}

function renderSettingsDeviceTab(dp) {
  const box = document.getElementById('settingsDevicePrefsContainer');
  if (!box) return;
  const u = getActiveUser();
  const detectedMode = isCurrentlyMobileLayout() ? 'mobile' : 'desktop';
  if (activeDeviceEditorMode !== 'desktop' && activeDeviceEditorMode !== 'mobile') {
    activeDeviceEditorMode = detectedMode;
  }
  const isMob = activeDeviceEditorMode === 'mobile';
  const curActiveDevice = detectedMode === 'mobile' ? '📱 Телефон / Phone Shell' : '🖥️ Компьютер (Desktop)';
  // Оптимизация v9.1.0: рендерим только активную ветку устройства (вторая подгружается лениво при переключении)
  const d = dp.desktop || DEFAULT_DEVICE_PREFS.desktop;
  const m = dp.mobile || DEFAULT_DEVICE_PREFS.mobile;
  const bucketKey = isMob ? 'mobile' : 'desktop';
  const cur = isMob ? m : d;
  box.textContent = '';
  const hw = cur.homeWidgets || DEFAULT_HOME_WIDGETS;

  const activeThemeKey = normalizeSiteThemeId(cur.accentTheme || getSavedDeviceTheme(bucketKey));
  const curOpacityPct = Math.round((Number(cur.uiCardOpacity) || 0.62) * 100);
  const curBlurPx = Number.isFinite(Number(cur.uiCardBlur)) ? Number(cur.uiCardBlur) : 18;

  const segBtn = (field, val, label, activeVal) => `
    <button type="button" onclick="saveDevicePrefSetting('${bucketKey}', '${field}', ${typeof val === 'number' ? val : `'${val}'`})" class="mb-seg-btn ${String(activeVal) === String(val) ? 'is-active' : ''}">${label}</button>
  `;

  box.innerHTML = `
    <div class="p-3.5 rounded-2xl bg-bank-darkest flex flex-wrap items-center justify-between gap-2 text-xs">
      <div>
        <span class="text-emerald-400">Активный режим:</span> <b class="text-bank-gold">${curActiveDevice}</b>
        <div class="text-[10px] text-emerald-300/75 mt-0.5">Стиль, прозрачность, размытие, виджеты и темы ПК и телефона полностью независимы.</div>
      </div>
      <div class="flex items-center gap-1.5">
        <button type="button" onclick="togglePhoneShellMode()" class="tap-btn px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-bank-gold font-royal font-bold text-[10px] uppercase">
          📱 Phone Shell
        </button>
        <button type="button" onclick="resetUiPrefsToDefault('${bucketKey}')" class="tap-btn px-3 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-emerald-200 hover:text-rose-200 font-bold text-[10px]">
          ↺ Сбросить вид
        </button>
      </div>
    </div>

    ${renderPersonalizationLivePreviewHtml(u, { ...cur, accentTheme: activeThemeKey }, isMob)}

    <!-- Сегментный переключатель ПК / Телефон -->
    <div class="mb-seg-group">
      <button type="button" onclick="switchDevicePrefsEditorMode('desktop')" class="mb-seg-btn ${!isMob ? 'is-active' : ''}">
        🖥️ Дизайн для Компьютера
      </button>
      <button type="button" onclick="switchDevicePrefsEditorMode('mobile')" class="mb-seg-btn ${isMob ? 'is-active' : ''}">
        📱 Дизайн для Телефона
      </button>
    </div>

    <!-- 1. ПРЕСЕТЫ В 1 КЛИК -->
    <div class="p-4 rounded-2xl bg-bank-darkest space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <div class="text-xs font-royal font-bold text-bank-gold">✨ Готовые стили в 1 клик</div>
        <span class="text-[10px] text-emerald-300/70">${isMob ? 'Для телефона' : 'Для компьютера'}</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button type="button" onclick="applyUiPreset('${bucketKey}', 'liquid_bubble')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${cur.uiPreset === 'liquid_bubble' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/60 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
          <div class="text-[11px] font-royal font-bold flex items-center justify-between gap-1">
            <span>💧 Водное стекло</span>
            ${cur.uiPreset === 'liquid_bubble' ? '<span class="text-bank-gold text-[10px]">✓</span>' : ''}
          </div>
          <div class="text-[9.5px] text-emerald-300/75 mt-1">Объёмные 3D-пузырики со стеклянным преломлением.</div>
        </button>
        <button type="button" onclick="applyUiPreset('${bucketKey}', 'emerald_glass')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${cur.uiPreset === 'emerald_glass' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/60 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
          <div class="text-[11px] font-royal font-bold flex items-center justify-between gap-1">
            <span>💎 Обычное стекло</span>
            ${cur.uiPreset === 'emerald_glass' ? '<span class="text-bank-gold text-[10px]">✓</span>' : ''}
          </div>
          <div class="text-[9.5px] text-emerald-300/75 mt-1">Классическое матовое стекло, блик и мягкий перелив.</div>
        </button>
        <button type="button" onclick="applyUiPreset('${bucketKey}', 'deep_matte')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${cur.uiPreset === 'deep_matte' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/60 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
          <div class="text-[11px] font-royal font-bold flex items-center justify-between gap-1">
            <span>🌿 Бархатный мат</span>
            ${cur.uiPreset === 'deep_matte' ? '<span class="text-bank-gold text-[10px]">✓</span>' : ''}
          </div>
          <div class="text-[9.5px] text-emerald-300/75 mt-1">Тактильные плотные карточки, 0% blur, максимум скорости.</div>
        </button>
        <button type="button" onclick="applyUiPreset('${bucketKey}', 'oled_void')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${cur.uiPreset === 'oled_void' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/60 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
          <div class="text-[11px] font-royal font-bold flex items-center justify-between gap-1">
            <span>🖤 Чистый Чёрный</span>
            ${cur.uiPreset === 'oled_void' ? '<span class="text-bank-gold text-[10px]">✓</span>' : ''}
          </div>
          <div class="text-[9.5px] text-emerald-300/75 mt-1">Контрастный AMOLED-чёрный с чёткими контурами и белыми акцентами.</div>
        </button>
      </div>
    </div>

    <!-- 2. ЦВЕТОВАЯ ПАЛИТРА: 3 БАЗОВЫХ ЦВЕТА СРАЗУ НА ВИДУ + РАСКРЫТИЕ ВСЕХ 28 -->
    ${(() => {
      const activeMeta = getSiteThemeMeta(activeThemeKey);
      const sw = activeMeta?.swatches || ['#05110c', '#0d281e', '#e6c875', '#10b981'];
      const baseStarterKeys = ['imperial_emerald', 'attica_obsidian', 'deep_teal_vault'];
      const starterKeys = baseStarterKeys.includes(activeThemeKey)
        ? baseStarterKeys
        : [activeThemeKey, 'imperial_emerald', 'attica_obsidian'];
      const starterCardsHtml = starterKeys.map(tKey => {
        const m = getSiteThemeMeta(tKey);
        if (!m) return '';
        const mSw = m.swatches || ['#05110c', '#0d281e', '#e6c875', '#10b981'];
        const isAct = tKey === activeThemeKey;
        return `
          <button type="button" onclick="selectSiteThemeForDevice('${bucketKey}', '${tKey}')"
            class="tap-btn p-2.5 rounded-2xl text-left transition-all border ${isAct ? 'ring-2 ring-bank-gold border-bank-gold/80 shadow-lg' : 'border-white/15 hover:border-bank-gold/50'}"
            style="background: linear-gradient(145deg, ${mSw[1]} 0%, ${mSw[0]} 100%);">
            <div class="flex items-center justify-between gap-1.5 mb-2">
              <div class="flex items-center gap-1">
                <span class="w-4 h-4 rounded-full border border-white/25 shadow-sm" style="background:${mSw[2]};"></span>
                <span class="w-3.5 h-3.5 rounded-full border border-white/20 shadow-sm" style="background:${mSw[3]};"></span>
              </div>
              ${isAct ? '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-bank-gold text-black">✓</span>' : ''}
            </div>
            <div class="text-xs font-royal font-extrabold text-white truncate">${escapeHtml(m.name || tKey)}</div>
            <div class="text-[10px] text-white/70 truncate mt-0.5">${isAct ? 'Активна сейчас' : 'Нажмите, чтобы выбрать'}</div>
          </button>
        `;
      }).join('');
      return `
      <div class="p-4 rounded-2xl bg-bank-darkest border border-bank-gold/30 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <div>
            <div class="text-sm sm:text-base font-royal font-extrabold text-white">🎨 Цветовая гамма (${isMob ? 'Телефон' : 'ПК'})</div>
            <div class="text-[11px] text-emerald-300/80">3 быстрых палитры сразу под рукой — ниже открываются все 28</div>
          </div>
          <span class="text-[10px] font-mono font-bold px-2 py-1 rounded-full bg-bank-gold/15 border border-bank-gold/40 text-bank-gold whitespace-nowrap">28 тем</span>
        </div>
        <div class="grid grid-cols-3 gap-2 sm:gap-2.5">
          ${starterCardsHtml}
        </div>
        <details class="mb-settings-accordion mb-settings-accordion-featured">
          <summary>
            <div class="flex items-center gap-3 min-w-0">
              <div class="flex items-center gap-1 px-2.5 py-2 rounded-xl bg-black/45 border border-white/15 flex-shrink-0">
                <span class="w-3.5 h-3.5 rounded-full shadow-sm" style="background:${sw[2]};"></span>
                <span class="w-3 h-3 rounded-full shadow-sm" style="background:${sw[3]};"></span>
                <span class="w-2.5 h-2.5 rounded-full border border-white/20" style="background:${sw[1]};"></span>
              </div>
              <div class="min-w-0">
                <div class="text-sm sm:text-base font-royal font-extrabold text-white truncate">Все цветовые палитры (28)</div>
                <div class="text-xs text-bank-gold font-semibold truncate mt-0.5">Выбрана: ${escapeHtml(activeMeta?.name || activeThemeKey)}</div>
              </div>
            </div>
            <span class="mb-acc-pill" aria-hidden="true">Открыть все <i class="fa-solid fa-chevron-down text-[10px]"></i></span>
          </summary>
          <div class="mb-settings-accordion-body space-y-2.5">
            <p class="text-[10px] text-emerald-300/75">Независима от физики поверхности и шрифта. Динамически окрашивает логотип, QR, сканер, графики и карточки.</p>
            <div id="${isMob ? 'siteThemeSelectorMobileRoot' : 'siteThemeSelectorDesktopRoot'}"></div>
          </div>
        </details>
      </div>
      `;
    })()}

    <!-- 2. МАТЕРИАЛ, ПРОЗРАЧНОСТЬ, РАЗМЫТИЕ И ФОН -->
    <div class="p-4 rounded-2xl bg-bank-darkest space-y-4">
      <div class="text-xs font-royal font-bold text-bank-gold">🪟 Физика поверхностей и атмосфера фона</div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div class="space-y-1.5">
          <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Материал карточек</div>
          <div class="mb-seg-group">
            ${segBtn('uiSurface', 'glass', 'Стекло', cur.uiSurface)}
            ${segBtn('uiSurface', 'liquid', 'Водное', cur.uiSurface)}
            ${segBtn('uiSurface', 'matte', 'Мат', cur.uiSurface)}
            ${segBtn('uiSurface', 'void', 'Чёрный', cur.uiSurface)}
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Атмосфера фона</div>
          <div class="mb-seg-group">
            ${segBtn('uiBg', 'solid', 'Однотонный', cur.uiBg)}
            ${segBtn('uiBg', 'glow', 'Свечение', cur.uiBg)}
            ${segBtn('uiBg', 'orbs', 'Живые сферы', cur.uiBg)}
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-emerald-200 font-semibold">Прозрачность карточек</span>
            <span class="font-mono text-bank-gold font-bold">${curOpacityPct}%</span>
          </div>
          <input type="range" min="35" max="100" step="1" value="${curOpacityPct}" oninput="document.documentElement.style.setProperty('--ui-card-opacity', (this.value/100).toFixed(2)); this.previousElementSibling.lastElementChild.textContent = this.value + '%';" onchange="saveDevicePrefSetting('${bucketKey}', 'uiCardOpacity', Number((this.value/100).toFixed(2)))" class="mb-range">
        </div>

        <div class="space-y-1.5">
          <div class="flex items-center justify-between text-[11px]">
            <span class="text-emerald-200 font-semibold">Сила размытия (Blur)</span>
            <span class="font-mono text-bank-gold font-bold">${curBlurPx}px</span>
          </div>
          <input type="range" min="0" max="24" step="1" value="${curBlurPx}" oninput="document.documentElement.style.setProperty('--ui-card-blur', this.value + 'px'); this.previousElementSibling.lastElementChild.textContent = this.value + 'px';" onchange="saveDevicePrefSetting('${bucketKey}', 'uiCardBlur', Number(this.value))" class="mb-range">
        </div>
      </div>

      <label class="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/5 cursor-pointer">
        <div>
          <div class="text-xs font-bold text-white">Световой блик на верхнем крае карточек</div>
          <div class="text-[10px] text-emerald-300/75">Едва заметная стеклянная грань вместо жёстких рамок.</div>
        </div>
        <input type="checkbox" ${cur.uiSheen !== false ? 'checked' : ''} onchange="saveDevicePrefSetting('${bucketKey}', 'uiSheen', this.checked)" class="mb-switch">
      </label>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div class="space-y-1.5">
          <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Расположение шапки и иконок</div>
          <div class="mb-seg-group">
            ${segBtn('headerPlacement', 'top', 'Шапка сверху', cur.headerPlacement || 'top')}
            ${segBtn('headerPlacement', 'edge', 'Боковой язычок', cur.headerPlacement || 'top')}
          </div>
        </div>

        <label class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/5 cursor-pointer">
          <div>
            <div class="text-xs font-bold text-white">⚡ Оптимизация (Lite)</div>
            <div class="text-[10px] text-emerald-300/75">Отключает размытие полностью. В обычном режиме работает адаптивный движок видимых карточек.</div>
          </div>
          <input type="checkbox" ${cur.uiPerfLite ? 'checked' : ''} onchange="saveDevicePrefSetting('${bucketKey}', 'uiPerfLite', this.checked)" class="mb-switch">
        </label>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div class="space-y-1.5">
          <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Скругление углов</div>
          <div class="mb-seg-group">
            ${segBtn('uiRadius', 'sharp', 'Острый (10px)', cur.uiRadius)}
            ${segBtn('uiRadius', 'balanced', 'Баланс (18px)', cur.uiRadius)}
            ${segBtn('uiRadius', 'soft', 'Мягкий (26px)', cur.uiRadius)}
          </div>
        </div>

        <div class="space-y-1.5">
          <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Плотность и воздух</div>
          <div class="mb-seg-group">
            ${segBtn('uiDensity', 'airy', 'Воздушный', cur.uiDensity)}
            ${segBtn('uiDensity', 'standard', 'Стандарт', cur.uiDensity)}
            ${segBtn('uiDensity', 'compact', 'Плотный', cur.uiDensity)}
          </div>
        </div>
      </div>
    </div>

    <!-- 5. ШРИФТ (РАСКРЫВАЮЩАЯСЯ ПАНЕЛЬ — 6 КИРИЛЛИЧЕСКИХ СОЧЕТАНИЙ) -->
    ${(() => {
      const fontList = [
        { id: 'imperial', name: 'Имперский Стандарт', pair: 'Cinzel + Plus Jakarta Sans', sample: 'Капитал 12 450 ฿' },
        { id: 'sovereign_serif', name: 'Суверенная Антиква', pair: 'Cormorant + Manrope', sample: 'Капитал 12 450 ฿' },
        { id: 'modern_fintech', name: 'Современный Финтех', pair: 'Unbounded + Inter', sample: 'Капитал 12 450 ฿' },
        { id: 'nordic_clean', name: 'Скандинавский Минимал', pair: 'Manrope + Inter', sample: 'Капитал 12 450 ฿' },
        { id: 'cyber_bauhaus', name: 'Техно Баухаус', pair: 'Jura + Golos Text', sample: 'Капитал 12 450 ฿' },
        { id: 'classic_system', name: 'Локальный Системный', pair: 'Системные (0 мс)', sample: 'Капитал 12 450 ฿' }
      ];
      const curFontId = cur.uiFont || 'imperial';
      const activeFont = fontList.find(x => x.id === curFontId) || fontList[0];
      return `
      <details class="mb-settings-accordion mb-settings-accordion-featured">
        <summary>
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-black/45 border border-white/15 flex items-center justify-center font-royal font-extrabold text-bank-gold text-base flex-shrink-0">Аа</div>
            <div class="min-w-0">
              <div class="text-sm sm:text-base font-royal font-extrabold text-white truncate">✒️ Шрифты (${isMob ? 'Телефон' : 'ПК'} • 6 пар)</div>
              <div class="text-xs text-bank-gold font-semibold truncate mt-0.5">${activeFont.name} • ${activeFont.pair}</div>
            </div>
          </div>
          <span class="mb-acc-pill" aria-hidden="true">Выбрать <i class="fa-solid fa-chevron-down text-[10px]"></i></span>
        </summary>
        <div class="mb-settings-accordion-body space-y-3">
          <p class="text-xs text-emerald-200/80">Сдержанные имперские и современные пары с полной поддержкой кириллицы, ₽/฿ и табличных цифр.</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            ${fontList.map(f => {
              const isAct = curFontId === f.id;
              return `
                <button type="button" onclick="saveDevicePrefSetting('${bucketKey}', 'uiFont', '${f.id}')" class="tap-btn p-3 rounded-2xl text-left transition-all ${isAct ? 'bg-emerald-500/20 ring-2 ring-bank-gold/75 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-100'}">
                  <div class="flex items-center justify-between gap-1.5">
                    <span class="text-xs sm:text-sm font-bold truncate">${f.name}</span>
                    ${isAct ? '<span class="text-bank-gold text-xs font-black">✓</span>' : ''}
                  </div>
                  <div class="text-[11px] text-emerald-300/80 mt-1 truncate">${f.pair}</div>
                  <div class="text-xs font-mono text-bank-gold mt-1.5">${f.sample}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </details>
      `;
    })()}

    <!-- 3. ПАРАМЕТРЫ И НАВИГАЦИЯ ДЛЯ ВЫБРАННОГО УСТРОЙСТВА -->
    ${!isMob ? `
      <div class="p-4 rounded-2xl bg-bank-darkest space-y-4">
        <div class="text-xs font-royal font-bold text-bank-gold">🖥️ Макет и навигация для Компьютера</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div class="space-y-1.5">
            <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Ширина контента</div>
            <div class="mb-seg-group">
              ${segBtn('containerWidth', 'compact', '1024px', d.containerWidth)}
              ${segBtn('containerWidth', 'normal', '1280px', d.containerWidth)}
              ${segBtn('containerWidth', 'wide', '1536px', d.containerWidth)}
            </div>
          </div>
          <div class="space-y-1.5">
            <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Масштаб интерфейса</div>
            <div class="mb-seg-group">
              ${segBtn('uiScale', 90, '90%', Number(d.uiScale || 100))}
              ${segBtn('uiScale', 100, '100%', Number(d.uiScale || 100))}
              ${segBtn('uiScale', 110, '110%', Number(d.uiScale || 100))}
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Стиль верхней панели ПК</div>
          <div class="mb-seg-group">
            ${segBtn('navStyle', 'icons', 'Иконки (Минимал)', d.navStyle || 'icons')}
            ${segBtn('navStyle', 'standard', 'Стандартная', d.navStyle || 'icons')}
            ${segBtn('navStyle', 'compact', 'Компактная', d.navStyle || 'icons')}
          </div>
        </div>
      </div>
    ` : (() => {
      const curMobNav = (typeof window !== 'undefined' && window.getMobileNavLayout) ? window.getMobileNavLayout() : (m.navLayout || 'pill');
      const keepDock = (typeof window !== 'undefined' && window.getSidebarKeepFloatingDock) ? window.getSidebarKeepFloatingDock() : Boolean(m.sidebarKeepDock);
      const isDrag = (typeof window !== 'undefined' && window.getMobileDockDraggable) ? window.getMobileDockDraggable() : Boolean(m.floatingDraggable);
      return `
      <div class="p-4 rounded-2xl bg-bank-darkest space-y-4">
        <div class="text-xs font-royal font-bold text-bank-gold">📱 Макет и нижняя навигация для Телефона</div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div class="space-y-1.5">
            <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Масштаб на телефоне</div>
            <div class="mb-seg-group">
              ${segBtn('uiScale', 90, '90%', Number(m.uiScale || 100))}
              ${segBtn('uiScale', 100, '100%', Number(m.uiScale || 100))}
              ${segBtn('uiScale', 110, '110%', Number(m.uiScale || 100))}
            </div>
          </div>
          <div class="space-y-1.5">
            <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Подписи кнопок дока</div>
            <div class="mb-seg-group">
              ${segBtn('navStyle', 'full', 'Иконки + текст', m.navStyle || 'full')}
              ${segBtn('navStyle', 'compact', 'Только иконки', m.navStyle || 'full')}
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <div class="text-[10px] text-emerald-300/80 uppercase font-semibold">Стиль навигации (6 вариантов)</div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" onclick="setMobileNavLayout('pill')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${curMobNav === 'pill' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/70 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
              <div class="text-[11px] font-royal font-bold flex justify-between gap-1"><span>💊 Пилл-акцент</span>${curMobNav === 'pill' ? '<span class="text-bank-gold">✓</span>' : ''}</div>
              <div class="text-[9px] text-emerald-300/75 mt-1">Стеклянная капсула с мягким золотым выделением.</div>
            </button>
            <button type="button" onclick="setMobileNavLayout('fab')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${curMobNav === 'fab' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/70 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
              <div class="text-[11px] font-royal font-bold flex justify-between gap-1"><span>⚡ Центр FAB (QR)</span>${curMobNav === 'fab' ? '<span class="text-bank-gold">✓</span>' : ''}</div>
              <div class="text-[9px] text-emerald-300/75 mt-1">Кнопка QR по центру, а выбранный раздел становится кругляшком.</div>
            </button>
            <button type="button" onclick="setMobileNavLayout('circle')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${curMobNav === 'circle' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/70 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
              <div class="text-[11px] font-royal font-bold flex justify-between gap-1"><span>⚪ Круглые акценты</span>${curMobNav === 'circle' ? '<span class="text-bank-gold">✓</span>' : ''}</div>
              <div class="text-[9px] text-emerald-300/75 mt-1">Активная иконка мягко поднимается ярким кругляшком.</div>
            </button>
            <button type="button" onclick="setMobileNavLayout('indicator')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${curMobNav === 'indicator' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/70 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
              <div class="text-[11px] font-royal font-bold flex justify-between gap-1"><span>➖ Линия сверху</span>${curMobNav === 'indicator' ? '<span class="text-bank-gold">✓</span>' : ''}</div>
              <div class="text-[9px] text-emerald-300/75 mt-1">Минимализм с тонкой золотой линией над активной вкладкой.</div>
            </button>
            <button type="button" onclick="setMobileNavLayout('rail')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${curMobNav === 'rail' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/70 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
              <div class="text-[11px] font-royal font-bold flex justify-between gap-1"><span>▮ Боковая полоска</span>${curMobNav === 'rail' ? '<span class="text-bank-gold">✓</span>' : ''}</div>
              <div class="text-[9px] text-emerald-300/75 mt-1">Узкая стеклянная панель сбоку слева с круглым акцентом.</div>
            </button>
            <button type="button" onclick="setMobileNavLayout('sidebar')" class="tap-btn p-2.5 rounded-2xl text-left transition-all ${curMobNav === 'sidebar' ? 'bg-emerald-500/20 ring-1 ring-bank-gold/70 text-white' : 'bg-white/5 hover:bg-white/10 text-emerald-200'}">
              <div class="text-[11px] font-royal font-bold flex justify-between gap-1"><span>☰ Боковая шторка (Меню)</span>${curMobNav === 'sidebar' ? '<span class="text-bank-gold">✓</span>' : ''}</div>
              <div class="text-[9px] text-emerald-300/75 mt-1">Выдвижное стеклянное меню слева с балансом и всеми разделами.</div>
            </button>
          </div>
        </div>

        ${curMobNav === 'sidebar' ? `
          <label class="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 cursor-pointer">
            <div>
              <div class="text-xs font-bold text-white">Оставить нижний док вместе с боковым меню</div>
              <div class="text-[10px] text-emerald-300/75">Кнопка меню слева сверху + компактный док внизу.</div>
            </div>
            <input type="checkbox" ${keepDock ? 'checked' : ''} onchange="setSidebarKeepFloatingDock(this.checked); renderSettingsPage();" class="mb-switch">
          </label>
        ` : ''}

        ${(['pill', 'fab', 'circle', 'indicator'].includes(curMobNav) || (curMobNav === 'sidebar' && keepDock)) ? `
          <div class="p-3 rounded-xl bg-white/5 flex flex-wrap items-center justify-between gap-2">
            <label class="flex items-center justify-between gap-2 cursor-pointer flex-1 min-w-[200px]">
              <div>
                <div class="text-xs font-bold text-white">Свободное перетаскивание нижней панели</div>
                <div class="text-[10px] text-emerald-300/75">Позволяет двигать док по экрану за верхнюю ручку.</div>
              </div>
              <input type="checkbox" ${isDrag ? 'checked' : ''} onchange="setMobileDockDraggable(this.checked); renderSettingsPage();" class="mb-switch">
            </label>
            ${isDrag ? `
              <button type="button" onclick="resetMobileDockPosition()" class="tap-btn px-2.5 py-1.5 rounded-lg bg-white/10 text-bank-gold text-[10px] font-bold">
                ↺ Сбросить позицию
              </button>
            ` : ''}
          </div>
        ` : ''}
      </div>
      `;
    })()}

    <!-- 4. МОДУЛЬНОСТЬ ГЛАВНОГО ЭКРАНА (ВИДЖЕТЫ) -->
    <div class="p-4 rounded-2xl bg-bank-darkest space-y-2.5">
      <div>
        <div class="text-xs font-royal font-bold text-bank-gold">🧩 Виджеты главного экрана</div>
        <p class="text-[10px] text-emerald-300/75">Скройте лишние блоки, чтобы главный экран был максимально лёгким и чистым.</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label class="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 cursor-pointer">
          <div><div class="text-xs font-bold text-white">Баннер «Питомцы»</div><div class="text-[10px] text-emerald-300/75">Быстрый вход в питомник</div></div>
          <input type="checkbox" ${hw.petsBanner !== false ? 'checked' : ''} onchange="saveHomeWidgetPref('${bucketKey}', 'petsBanner', this.checked)" class="mb-switch">
        </label>
        <label class="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 cursor-pointer">
          <div><div class="text-xs font-bold text-white">Свернуть форму перевода</div><div class="text-[10px] text-emerald-300/75">Раскрывать по кнопке</div></div>
          <input type="checkbox" ${hw.transferCompact ? 'checked' : ''} onchange="saveHomeWidgetPref('${bucketKey}', 'transferCompact', this.checked)" class="mb-switch">
        </label>
        <label class="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 cursor-pointer">
          <div><div class="text-xs font-bold text-white">Финансовая аналитика</div><div class="text-[10px] text-emerald-300/75">Диаграмма доходов и расходов</div></div>
          <input type="checkbox" ${hw.miniAnalytics !== false ? 'checked' : ''} onchange="saveHomeWidgetPref('${bucketKey}', 'miniAnalytics', this.checked)" class="mb-switch">
        </label>
        <label class="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/5 cursor-pointer">
          <div><div class="text-xs font-bold text-white">Плитки Доход / Рынок</div><div class="text-[10px] text-emerald-300/75">Сетка быстрого перехода 2×2</div></div>
          <input type="checkbox" ${hw.incomeMarket !== false ? 'checked' : ''} onchange="saveHomeWidgetPref('${bucketKey}', 'incomeMarket', this.checked)" class="mb-switch">
        </label>
      </div>
    </div>

  `;
  renderDualDeviceThemeSelectors();
}

let pendingDevicePrefPatches = { desktop: {}, mobile: {} };
let devicePrefSyncTimer = null;
let lastAppliedDevicePrefsSig = '';

function flushDevicePrefsToFirebase() {
  if (!Core || !Core.state.currentUser || Core.state.isDemoMode) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  const uKey = normalizeLogin(u.username);
  const deskKeys = Object.keys(pendingDevicePrefPatches.desktop);
  const mobKeys = Object.keys(pendingDevicePrefPatches.mobile);
  if (deskKeys.length === 0 && mobKeys.length === 0) return;

  const updates = {};
  deskKeys.forEach(k => { updates[`desktop/${k}`] = pendingDevicePrefPatches.desktop[k]; });
  mobKeys.forEach(k => { updates[`mobile/${k}`] = pendingDevicePrefPatches.mobile[k]; });
  pendingDevicePrefPatches = { desktop: {}, mobile: {} };

  Core.db.ref(`bankData/users/${uKey}/devicePrefs`).update(cleanFirebaseObject(updates)).catch(() => {});
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => flushDevicePrefsToFirebase());
  window.addEventListener('beforeunload', () => flushDevicePrefsToFirebase());
}

function persistDevicePrefsLocallyAndRemote(u, cur, bucket, changedKeys) {
  const persistPayload = { ...cur, _updatedAt: Date.now() };
  try { localStorage.setItem('mb_device_prefs_v1', JSON.stringify(persistPayload)); } catch (e) {}
  if (u) u.devicePrefs = cur;
  lastAppliedDevicePrefsSig = '';
  applyActiveDevicePrefsToDOM();
  renderSettingsDeviceTab(cur);

  if (u && !Core.state.isDemoMode) {
    changedKeys.forEach(k => {
      pendingDevicePrefPatches[bucket][k] = cur[bucket][k];
    });
    clearTimeout(devicePrefSyncTimer);
    devicePrefSyncTimer = setTimeout(flushDevicePrefsToFirebase, 450);
  }
}

export async function saveDevicePrefSetting(deviceType, key, value) {
  if (!Core) return;
  const u = Core.state.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const cur = mergeDevicePrefsSources(u?.devicePrefs, loadLocalDevicePrefsRaw());
  const bucket = deviceType === 'mobile' ? 'mobile' : 'desktop';

  if (String(cur[bucket][key]) === String(value)) {
    lastAppliedDevicePrefsSig = '';
    applyActiveDevicePrefsToDOM();
    return;
  }

  cur[bucket][key] = value;
  const changed = [key];
  if (['uiSurface', 'uiCardOpacity', 'uiCardBlur', 'uiSheen', 'uiBg', 'uiRadius', 'uiDensity'].includes(key)) {
    cur[bucket].uiPreset = 'custom';
    changed.push('uiPreset');
  }
  persistDevicePrefsLocallyAndRemote(u, cur, bucket, changed);
}

export async function applyUiPreset(deviceType, presetId) {
  if (!Core) return;
  const preset = UI_STYLE_PRESETS[presetId];
  if (!preset) return;
  const u = Core.state.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const cur = mergeDevicePrefsSources(u?.devicePrefs, loadLocalDevicePrefsRaw());
  const bucket = deviceType === 'mobile' ? 'mobile' : 'desktop';

  cur[bucket].uiPreset = presetId;
  cur[bucket].uiSurface = preset.uiSurface;
  cur[bucket].uiCardOpacity = preset.uiCardOpacity;
  cur[bucket].uiCardBlur = preset.uiCardBlur;
  cur[bucket].uiSheen = preset.uiSheen;
  cur[bucket].uiBg = preset.uiBg;
  cur[bucket].uiRadius = preset.uiRadius;
  cur[bucket].uiDensity = preset.uiDensity;

  persistDevicePrefsLocallyAndRemote(u, cur, bucket, [
    'uiPreset', 'uiSurface', 'uiCardOpacity', 'uiCardBlur', 'uiSheen', 'uiBg', 'uiRadius', 'uiDensity'
  ]);
  if (Core.showToast) Core.showToast(`Стиль «${preset.label}» применён`, 'success');
}

export async function saveHomeWidgetPref(deviceType, widgetKey, enabled) {
  if (!Core) return;
  const u = Core.state.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const cur = mergeDevicePrefsSources(u?.devicePrefs, loadLocalDevicePrefsRaw());
  const bucket = deviceType === 'mobile' ? 'mobile' : 'desktop';
  const nextHw = { ...(cur[bucket].homeWidgets || DEFAULT_HOME_WIDGETS), [widgetKey]: Boolean(enabled) };
  cur[bucket].homeWidgets = nextHw;
  persistDevicePrefsLocallyAndRemote(u, cur, bucket, ['homeWidgets']);
}

export async function resetUiPrefsToDefault(deviceType) {
  if (!Core) return;
  const u = Core.state.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const cur = mergeDevicePrefsSources(u?.devicePrefs, loadLocalDevicePrefsRaw());
  const bucket = deviceType === 'mobile' ? 'mobile' : 'desktop';
  const def = DEFAULT_DEVICE_PREFS[bucket];
  cur[bucket] = normalizeDevicePrefs({ [bucket]: { ...def, homeWidgets: { ...DEFAULT_HOME_WIDGETS } } })[bucket];
  if (bucket === 'mobile' && typeof window !== 'undefined' && typeof window.setMobileNavLayout === 'function') {
    window.setMobileNavLayout('pill');
  }
  persistDevicePrefsLocallyAndRemote(u, cur, bucket, Object.keys(cur[bucket]));
  if (Core.showToast) Core.showToast('Оформление сброшено к «Изумрудному стеклу»', 'info');
}

export function applyActiveDevicePrefsToDOM() {
  const u = getActiveUser();
  const hasPending = Object.keys(pendingDevicePrefPatches.desktop).length > 0 || Object.keys(pendingDevicePrefPatches.mobile).length > 0;
  const localRaw = loadLocalDevicePrefsRaw();
  const dp = hasPending ? normalizeDevicePrefs(localRaw) : mergeDevicePrefsSources(u?.devicePrefs, localRaw);
  const mobile = isCurrentlyMobileLayout();
  const active = mobile ? dp.mobile : dp.desktop;
  const hw = active.homeWidgets || DEFAULT_HOME_WIDGETS;

  const themeKey = applyActiveDeviceTheme(u);

  const uiSig = `${active.uiTheme || 'original'}|${active.uiFont || 'imperial'}|${active.uiSurface}|${active.uiCardOpacity}|${active.uiCardBlur}|${active.uiSheen}|${active.uiBg}|${active.uiRadius}|${active.uiDensity}|${active.headerPlacement}|${active.uiPerfLite}|${hw.petsBanner}|${hw.transferCompact}|${hw.miniAnalytics}|${hw.incomeMarket}`;
  const sig = mobile
    ? `m|${themeKey}|${active.uiScale}|${active.cardSize}|${active.blockDensity}|${active.navStyle}|${uiSig}`
    : `d|${themeKey}|${active.uiScale}|${active.containerWidth}|${active.cardDensity}|${active.navStyle || 'icons'}|${uiSig}`;
  if (sig === lastAppliedDevicePrefsSig) return;
  lastAppliedDevicePrefsSig = sig;

  const rootEl = document.documentElement;
  const body = document.body;
  if (!body || !rootEl) return;

  // V8.5.1 Design System tokens on <html> (zero-lag atomic swap)
  rootEl.classList.add('mb-theme-switching');
  rootEl.dataset.uiTheme = active.uiTheme || 'original';
  rootEl.dataset.uiFont = active.uiFont || 'imperial';
  rootEl.dataset.uiSurface = active.uiSurface || 'matte';
  rootEl.dataset.uiBg = active.uiBg || 'glow';
  rootEl.dataset.uiRadius = active.uiRadius || 'balanced';
  rootEl.dataset.uiDensity = active.uiDensity || 'standard';
  rootEl.dataset.uiSheen = active.uiSheen === false ? 'off' : 'on';
  rootEl.dataset.uiHeader = active.headerPlacement === 'edge' ? 'edge' : 'top';
  rootEl.dataset.uiPerf = active.uiPerfLite ? 'lite' : 'full';
  requestAnimationFrame(() => requestAnimationFrame(() => { rootEl.classList.remove('mb-theme-switching'); refreshSurfacePerfEngine(); }));
  if (typeof window !== 'undefined' && typeof window.syncEdgeHeaderPill === 'function') {
    window.syncEdgeHeaderPill(active.headerPlacement === 'edge');
  }
  rootEl.dataset.homePets = hw.petsBanner === false ? 'off' : 'on';
  rootEl.dataset.homeTransferCompact = hw.transferCompact ? 'on' : 'off';
  rootEl.dataset.homeAnalytics = hw.miniAnalytics === false ? 'off' : 'on';
  rootEl.dataset.homeTiles = hw.incomeMarket === false ? 'off' : 'on';

  const opVal = Number.isFinite(Number(active.uiCardOpacity)) ? Number(active.uiCardOpacity) : 0.62;
  const blurVal = Number.isFinite(Number(active.uiCardBlur)) ? Number(active.uiCardBlur) : 18;
  rootEl.style.setProperty('--ui-card-opacity', String(Math.min(1, Math.max(0.35, opVal))));
  rootEl.style.setProperty('--ui-card-blur', `${Math.min(24, Math.max(0, Math.round(blurVal)))}px`);

  const toRemove = Array.from(body.classList).filter(c => c.startsWith('mb-dp-'));
  toRemove.forEach(c => body.classList.remove(c));

  body.dataset.mbTheme = themeKey;
  rootEl.dataset.mbTheme = themeKey;

  body.classList.add(mobile ? 'mb-dp-mode-mobile' : 'mb-dp-mode-desktop');
  body.classList.add(`mb-dp-scale-${Number(active.uiScale || 100)}`);

  if (mobile) {
    body.classList.add(`mb-dp-mob-cards-${active.cardSize || 'compact'}`);
    body.classList.add(`mb-dp-mob-density-${active.blockDensity || 'compact'}`);
    body.classList.add(`mb-dp-mob-nav-${active.navStyle || 'full'}`);
  } else {
    body.classList.add(`mb-dp-desk-width-${active.containerWidth || 'normal'}`);
    body.classList.add(`mb-dp-desk-density-${active.cardDensity || 'normal'}`);
    body.classList.add(`mb-dp-desk-nav-${active.navStyle || 'icons'}`);
  }
  if (typeof window !== 'undefined') {
    if (typeof window.applyMobileNavLayoutToDOM === 'function') window.applyMobileNavLayoutToDOM();
    if (typeof window.renderMobileDrawerContent === 'function') window.renderMobileDrawerContent();
  }
}

// -------------------------------------------------------------------------
// 8.5. АДМИНИСТРАТИВНЫЙ РЕДАКТОР ТОЛЩИНЫ И СТИЛЯ РАМОК АВАТАРА
// -------------------------------------------------------------------------
export function initAdminFrameEditorUI() {
  const sel = document.getElementById('frameEdTargetSelect');
  if (!sel) return;
  if (sel.options.length === 0) {
    const opts = [{ id: 'default', name: 'Стандартная рамка (По умолчанию)' }, ...PRIVILEGE_FRAMES_CATALOG];
    sel.innerHTML = opts.map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.name || f.id)}</option>`).join('');
  }
  loadAdminFrameStyleIntoEditor(sel.value || 'default');
}

const BUILTIN_FRAME_STYLE_DEFAULTS = {
  default:            { thicknessPx: 2, radiusPx: 16, strokeColor: '#e6c875', glowIntensity: 10, accentDecor: 'none' },
  autumn_gold:        { thicknessPx: 3, radiusPx: 16, strokeColor: '#facc15', glowIntensity: 16, accentDecor: 'none' },
  royal_crown_badge:  { thicknessPx: 3, radiusPx: 16, strokeColor: '#ffd700', glowIntensity: 18, accentDecor: 'none' },
  emerald_gem_badge:  { thicknessPx: 3, radiusPx: 16, strokeColor: '#10b981', glowIntensity: 18, accentDecor: 'none' },
  imperial_gold:      { thicknessPx: 3, radiusPx: 16, strokeColor: '#ffd700', glowIntensity: 18, accentDecor: 'none' },
  emerald_crown:      { thicknessPx: 3, radiusPx: 16, strokeColor: '#10b981', glowIntensity: 18, accentDecor: 'none' },
  ruby_fire:          { thicknessPx: 3, radiusPx: 16, strokeColor: '#f43f5e', glowIntensity: 18, accentDecor: 'none' },
  diamond_boyar:      { thicknessPx: 3, radiusPx: 16, strokeColor: '#38bdf8', glowIntensity: 20, accentDecor: 'none' },
  amethyst_tsar:      { thicknessPx: 3, radiusPx: 16, strokeColor: '#c084fc', glowIntensity: 22, accentDecor: 'none' },
  dragon_emerald:     { thicknessPx: 3, radiusPx: 16, strokeColor: '#34d399', glowIntensity: 22, accentDecor: 'corners' },
  planetary_lord:     { thicknessPx: 3, radiusPx: 16, strokeColor: '#38bdf8', glowIntensity: 24, accentDecor: 'corners' },
  galactic_emperor:   { thicknessPx: 3, radiusPx: 16, strokeColor: '#f472b6', glowIntensity: 26, accentDecor: 'corners' }
};

export function loadAdminFrameStyleIntoEditor(frameId) {
  const saved = Core?.appData?.settings?.frameStyles?.[frameId];
  const baseDef = BUILTIN_FRAME_STYLE_DEFAULTS[frameId] || DEFAULT_FRAME_STYLE_CONFIG;
  const cfg = normalizeFrameStyleConfig(saved || baseDef);
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal('frameEdThickness', cfg.thicknessPx);
  setVal('frameEdRadius', cfg.radiusPx);
  setVal('frameEdStrokeColor', cfg.strokeColor);
  setVal('frameEdGlow', cfg.glowIntensity);
  setVal('frameEdDecor', cfg.accentDecor);
  updateFrameEditorLivePreview();
}

export function updateFrameEditorLivePreview() {
  const box = document.getElementById('frameEdLivePreviewBox');
  if (!box) return;
  const frameId = document.getElementById('frameEdTargetSelect')?.value || 'default';
  const frameMeta = PRIVILEGE_FRAMES_CATALOG.find(f => f.id === frameId);
  const badgeEmoji = frameMeta?.badgeEmoji || '';
  const cfg = normalizeFrameStyleConfig({
    thicknessPx: document.getElementById('frameEdThickness')?.value,
    radiusPx: document.getElementById('frameEdRadius')?.value,
    strokeColor: document.getElementById('frameEdStrokeColor')?.value,
    glowIntensity: document.getElementById('frameEdGlow')?.value,
    accentDecor: document.getElementById('frameEdDecor')?.value
  });
  const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  setTxt('frameEdThicknessVal', `${cfg.thicknessPx}px`);
  setTxt('frameEdRadiusVal', `${cfg.radiusPx}px`);
  setTxt('frameEdGlowVal', `${cfg.glowIntensity}px`);

  const styleStr = buildFrameInlineStyle(cfg);
  const u = getActiveUser();
  const safeAv = sanitizeImageUrl(u?.avatar || u?.avatarUrl || '');
  const avHtml = safeAv
    ? `<img src="${escapeHtml(safeAv)}" loading="lazy" decoding="async" class="w-full h-full object-cover">`
    : `<i class="fa-solid fa-user-astronaut text-2xl text-bank-gold"></i>`;

  box.innerHTML = `
    <div class="flex items-center justify-center gap-5 p-4 rounded-2xl bg-bank-darkest border border-bank-border">
      <div class="relative">
        <div class="w-16 h-16 overflow-hidden bg-black flex items-center justify-center transition-all" style="${styleStr}">${avHtml}</div>
        ${badgeEmoji ? `<span class="avatar-corner-badge">${badgeEmoji}</span>` : ''}
        ${cfg.accentDecor === 'corners' ? `<span class="absolute -top-1.5 -right-1.5 text-xs" style="color:${cfg.strokeColor};">✦</span><span class="absolute -bottom-1.5 -left-1.5 text-xs" style="color:${cfg.strokeColor};">✦</span>` : ''}
      </div>
      <div class="relative">
        <div class="w-12 h-12 overflow-hidden bg-black flex items-center justify-center transition-all" style="${styleStr}">${avHtml}</div>
        ${badgeEmoji ? `<span class="avatar-corner-badge" style="font-size:10px;">${badgeEmoji}</span>` : ''}
        <span class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-bank-gold text-black border border-black flex items-center justify-center text-[10px]">💎</span>
      </div>
      <div class="text-[11px] text-emerald-200 space-y-0.5">
        <div>Толщина: <b class="text-bank-gold">${cfg.thicknessPx}px</b></div>
        <div>Закругление: <b class="text-bank-gold">${cfg.radiusPx}px</b></div>
        <div>Свечение: <b class="text-bank-gold">${cfg.glowIntensity}px</b></div>
      </div>
    </div>
  `;
}

export async function saveAdminFrameConfig(e) {
  if (e && e.preventDefault) e.preventDefault();
  if (!Core || !Core.guardAdminAction()) return;
  const frameId = document.getElementById('frameEdTargetSelect')?.value || 'default';
  const cfg = normalizeFrameStyleConfig({
    thicknessPx: document.getElementById('frameEdThickness')?.value,
    radiusPx: document.getElementById('frameEdRadius')?.value,
    strokeColor: document.getElementById('frameEdStrokeColor')?.value,
    glowIntensity: document.getElementById('frameEdGlow')?.value,
    accentDecor: document.getElementById('frameEdDecor')?.value
  });
  await Core.db.ref(`bankData/settings/frameStyles/${frameId}`).set(cleanFirebaseObject(cfg));
  if (!Core.appData.settings) Core.appData.settings = {};
  if (!Core.appData.settings.frameStyles) Core.appData.settings.frameStyles = {};
  Core.appData.settings.frameStyles[frameId] = cfg;
  Core.addSecurityLog?.('Настройка рамки аватара', `Рамка ${frameId}: ${cfg.thicknessPx}px, радиус ${cfg.radiusPx}px, цвет ${cfg.strokeColor}`);
  const curU = Core.state.currentUser ? Core.findUser(Core.state.currentUser) : null;
  if (curU) applyEquippedDecorationsToDashboard(curU);
  Core.showToast(`Стиль рамки «${frameId}» сохранён (${cfg.thicknessPx}px, свечение ${cfg.glowIntensity}px) и применён!`, 'success');
  Core.requestRender();
}

export async function resetAdminFrameConfig() {
  if (!Core || !Core.guardAdminAction()) return;
  const frameId = document.getElementById('frameEdTargetSelect')?.value || 'default';
  await Core.db.ref(`bankData/settings/frameStyles/${frameId}`).remove();
  if (Core.appData.settings?.frameStyles) delete Core.appData.settings.frameStyles[frameId];
  loadAdminFrameStyleIntoEditor(frameId);
  Core.showToast(`Стиль рамки «${frameId}» сброшен к стандартному.`, 'info');
  Core.requestRender();
}

let resizeTimer = null;
function initDevicePrefsResizeListener() {
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => applyActiveDevicePrefsToDOM(), 150);
  });
}

// -------------------------------------------------------------------------
// 9. ПРИВАТНОСТЬ И УКРАШЕНИЯ В ПУБЛИЧНОМ ПРОФИЛЕ (П. 6 & 11)
// -------------------------------------------------------------------------
export function applyPublicProfileEnhancements(target) {
  if (!Core || !target) return;
  const isMe = Core.state.currentUser && normalizeLogin(Core.state.currentUser) === normalizeLogin(target.username);
  const ps = normalizeProfileSettings(target.profileSettings);
  const priv = ps.privacy;
  const eq = getEquippedDecorationsResolved(target);

  // 1. Био / описание о себе
  const bioBox = document.getElementById('pubProfBioBox');
  if (bioBox) {
    if ((isMe || priv.showBio) && ps.bio) {
      bioBox.innerHTML = `<div class="p-2.5 rounded-2xl bg-bank-darkest/80 border border-bank-border text-xs text-emerald-100 leading-relaxed"><span class="text-[9px] uppercase font-mono text-bank-gold block mb-0.5">О себе ${isMe && !priv.showBio ? '(скрыто от других)' : ''}</span>${escapeHtml(ps.bio)}</div>`;
      bioBox.classList.remove('hidden');
    } else {
      bioBox.classList.add('hidden');
    }
  }

  // 2. Баланс и стоимость коллекции (приватность)
  const balEl = document.getElementById('pubProfBalance');
  const cardBalEl = document.getElementById('pubProfCardBigBalance');
  const nwEl = document.getElementById('pubProfNetWorth');
  if (!isMe && !priv.showBalance) {
    if (balEl) balEl.innerText = 'Скрыто';
    if (cardBalEl) cardBalEl.innerText = '•••• ฿';
  }
  if (!isMe && !priv.showCollectionValue) {
    if (nwEl) nwEl.innerText = 'Скрыто';
  }

  // 3. Активная рамка и надетые украшения в шапке публичного профиля (видны другим игрокам!)
  const avBox = document.getElementById('pubProfAvatarBox');
  if (avBox) {
    avBox.style.position = 'relative';
    avBox.style.zIndex = '10';
    applyCustomFrameStyleToElement(avBox, target.avatarFrame || 'default');
  }

  const cornerEl = document.getElementById('pubProfCornerEmoji');
  if (cornerEl) {
    if (eq.avatar_badge && (isMe || priv.showCollection !== false)) {
      const snap = eq.avatar_badge.snapshot || {};
      const st = getDecorationVisualStyle(snap);
      cornerEl.innerHTML = renderDecorationIconInnerHtml(snap, 16);
      cornerEl.style.background = st.bg;
      cornerEl.style.borderColor = st.c1;
      cornerEl.classList.remove('hidden');
    } else {
      cornerEl.style.background = '';
      cornerEl.style.borderColor = '';
    }
  }

  // Позиционированные украшения вокруг/за аватаром на публичном профиле
  const pubAvWrap = avBox?.parentElement;
  if (pubAvWrap) {
    if (isMe || priv.showCollection !== false) {
      renderAvatarDecorOverlays(pubAvWrap, target, { compact: false, layerClass: 'mb-pub-decor-overlay' });
    } else {
      pubAvWrap.querySelectorAll('.mb-pub-decor-overlay').forEach(n => n.remove());
    }
  }

  // Фоновый декоративный слой шапки публичного профиля (для фоновых/праздничных украшений)
  const bgLayer = document.getElementById('pubProfBgDecorLayer');
  if (bgLayer) {
    const bgItems = (isMe || priv.showCollection !== false)
      ? eq.allPositioned.filter(x => x.pos === 'behind_avatar' || x.pos === 'center' || x.pos === 'right' || x.pos === 'top-center')
      : [];
    if (bgItems.length > 0) {
      const primary = bgItems[0].inst.snapshot || {};
      const st = getDecorationVisualStyle(primary);
      bgLayer.innerHTML = `<div class="absolute inset-0 pointer-events-none flex items-center justify-end pr-12 opacity-25" style="background:radial-gradient(circle at 82% 50%, ${st.c1}66 0%, ${st.c2}22 50%, transparent 72%);">${renderDecorationIconInnerHtml(primary, 84)}</div>`;
      bgLayer.classList.remove('hidden');
    } else {
      bgLayer.innerHTML = '';
      bgLayer.classList.add('hidden');
    }
  }

  // Бейдж рядом с именем на публичном профиле
  const pubNameEl = document.getElementById('pubProfUsername');
  const existingPubTag = document.getElementById('pubProfNameDecoBadge');
  if (existingPubTag) existingPubTag.remove();
  if (pubNameEl && eq.name_tag && (isMe || priv.showCollection !== false)) {
    const s = eq.name_tag.snapshot || {};
    const st = getDecorationVisualStyle(s);
    const tag = document.createElement('span');
    tag.id = 'pubProfNameDecoBadge';
    tag.className = 'inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded-lg text-[10px] font-royal font-bold align-middle border';
    tag.style.background = `${st.c1}22`;
    tag.style.borderColor = st.c1;
    tag.style.color = st.c1;
    tag.textContent = `${s.sticker || '💎'} ${s.title || ''}`.trim();
    pubNameEl.insertAdjacentElement('afterend', tag);
  }

  const decoStrip = document.getElementById('pubProfEquippedDecorationsStrip');
  if (decoStrip) {
    const shown = [eq.name_tag, eq.avatar_badge, eq.avatar_crest, ...eq.showcase].filter(Boolean);
    const uniqueShown = [];
    const seenIds = new Set();
    shown.forEach(inst => {
      if (!seenIds.has(inst.instanceId)) { seenIds.add(inst.instanceId); uniqueShown.push(inst); }
    });
    if (uniqueShown.length > 0 && (isMe || (priv.showCollection && priv.showJewelry))) {
      decoStrip.innerHTML = uniqueShown.map(inst => {
        const s = inst.snapshot || {};
        const style = getDecorationVisualStyle(s);
        return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl text-[10px] font-bold border" style="background:${style.bg}; border-color:${style.c1}; color:#fff;">${renderDecorationIconInnerHtml(s, 14)} ${escapeHtml(s.title || '')}</span>`;
      }).join('');
      decoStrip.classList.remove('hidden');
    } else {
      decoStrip.innerHTML = '';
      decoStrip.classList.add('hidden');
    }
  }

  // 4. Видимость вкладок коллекции по настройкам приватности
  const tabVisibility = {
    jewelry: isMe || (priv.showCollection && priv.showJewelry),
    art: isMe || (priv.showCollection && priv.showArt),
    stamps: isMe || (priv.showCollection && priv.showStamps),
    garage: isMe || (priv.showCollection && priv.showCars),
    business: isMe || (priv.showCollection && priv.showOtherAssets),
    realestate: isMe || (priv.showCollection && priv.showOtherAssets),
    cosmos: isMe || (priv.showCollection && priv.showOtherAssets)
  };
  Object.entries(tabVisibility).forEach(([k, vis]) => {
    document.getElementById(`pubTabBtn-${k}`)?.classList.toggle('hidden', !vis);
  });
}

export function renderPublicProfileExtraTab(target, tabKey) {
  const luxGrid = document.getElementById('pubProfLuxuryGrid');
  if (!luxGrid || !target || !Core) return false;

  const isMe = Core.state.currentUser && normalizeLogin(Core.state.currentUser) === normalizeLogin(target.username);
  const ps = normalizeProfileSettings(target.profileSettings);
  const priv = ps.privacy;
  const hiddenSet = new Set(ps.hiddenItemIds || []);

  if (!isMe && !priv.showCollection) {
    luxGrid.innerHTML = `<div class="col-span-full text-center py-6 text-emerald-400/70 text-xs">🔒 Владелец скрыл свою коллекцию в настройках приватности.</div>`;
    return true;
  }

  if (tabKey === 'jewelry') {
    if (!isMe && !priv.showJewelry) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-6 text-emerald-400/70 text-xs">🔒 Владелец скрыл раздел «Драгоценности».</div>`;
      return true;
    }
    const items = getUserOwnedDecorationsList(target).filter(inst => isMe || !hiddenSet.has(inst.instanceId));
    if (items.length === 0) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-5 text-emerald-500/60 text-xs">У гражданина нет отображаемых украшений</div>`;
      return true;
    }
    luxGrid.innerHTML = items.map(inst => {
      const s = inst.snapshot || {};
      const rar = DECORATION_RARITIES[s.rarity] || DECORATION_RARITIES.rare;
      const style = getDecorationVisualStyle(s);
      const imgInfo = getDecorationImageWithFallback(s);
      return `
        <div class="p-2.5 rounded-2xl bg-bank-darkest border flex items-center gap-2.5" style="border-color:${style.c1}66;">
          <img src="${escapeHtml(imgInfo.url)}" onerror="this.onerror=null;this.src='${escapeJsAttr(imgInfo.fallback)}'" class="w-12 h-12 rounded-xl object-cover border flex-shrink-0" style="border-color:${style.c1};">
          <div class="min-w-0 flex-1">
            <div class="text-[9px] font-mono" style="color:${rar.color};">${escapeHtml(rar.label)} • ${escapeHtml(s.sticker || '💎')}</div>
            <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(s.title || 'Драгоценность')}</div>
            ${(isMe || priv.showCollectionValue) ? `<div class="text-[10px] font-mono text-bank-gold">${Core.formatBaity(inst.purchasePrice || 0)}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');
    return true;
  }

  if (tabKey === 'stamps') {
    if (!isMe && !priv.showStamps) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-6 text-emerald-400/70 text-xs">🔒 Владелец скрыл коллекционные марки.</div>`;
      return true;
    }
    const inv = (Array.isArray(target.inventory) ? target.inventory : []).filter((x, idx) => {
      if (!x || !String(x.id || '').startsWith('stamp_')) return false;
      const key = x.instanceId || `${x.id}_${idx}`;
      return isMe || !hiddenSet.has(key);
    });
    if (inv.length === 0) {
      luxGrid.innerHTML = `<div class="col-span-full text-center py-5 text-emerald-500/60 text-xs">У гражданина нет отображаемых марок</div>`;
      return true;
    }
    luxGrid.innerHTML = inv.map(item => {
      const fb = generateRoyalArtSvgDataUrl('crown', item.title);
      return `
        <div class="p-2.5 rounded-2xl bg-bank-darkest border border-amber-500/40 flex items-center gap-2.5">
          <img src="${escapeHtml(sanitizeImageUrl(item.artwork || item.image, fb))}" onerror="this.onerror=null;this.src='${escapeJsAttr(fb)}'" class="w-12 h-12 rounded-xl object-cover border border-bank-gold/40 flex-shrink-0">
          <div class="min-w-0 flex-1">
            <div class="text-[9px] font-mono text-amber-300">Коллекционная марка</div>
            <div class="font-royal font-bold text-xs text-white truncate">${escapeHtml(item.title)}</div>
            ${(isMe || priv.showCollectionValue) ? `<div class="text-[10px] font-mono text-bank-gold">${Core.formatBaity(item.price || 0)}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');
    return true;
  }

  return false;
}

// -------------------------------------------------------------------------
// 10. ФИЛЬТР РАЗДЕЛА «ЗАКОНЫ» ПО СЕРЬЁЗНОСТИ НАРУШЕНИЯ
// -------------------------------------------------------------------------
export function filterLawsBySeverity(level) {
  const lv = level || 'all';
  ['all', 'minor', 'moderate', 'serious', 'heavy', 'critical'].forEach(k => {
    const btn = document.getElementById(`lawSevBtn-${k}`);
    if (!btn) return;
    btn.classList.toggle('ring-2', k === lv);
    btn.classList.toggle('ring-white', k === lv);
    btn.classList.toggle('opacity-60', k !== lv && lv !== 'all');
  });
  document.querySelectorAll('#tabContent-rules details[data-severity]').forEach(el => {
    el.classList.toggle('hidden', lv !== 'all' && el.dataset.severity !== lv);
  });
}


// === V8.5.1: Dynamic cursor-tracking Liquid Glass glow removed for zero CPU overhead ===

