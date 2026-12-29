/* =========================================================================
 * BANK OF MIROBYTE v5.2 — MIROBYTE HONORS (Система достижений и редкости)
 * =========================================================================
 * Все достижения вычисляются детерминированно из достоверных данных БД
 * (bankData/users, transactions, p2pAuctions) и актуальных каталогов math.js.
 * Клиентские флаги unlocked НЕ используются как источник истины.
 * ========================================================================= */

import {
  escapeHtml,
  escapeJsAttr,
  normalizeLogin,
  formatBaity,
  MAX_USER_BUSINESSES,
  MAX_BUSINESS_LEVEL,
  LUXURY_ART_CATALOG,
  LUXURY_GARAGE_CATALOG,
  REAL_ESTATE_CATALOG,
  COSMIC_EMPIRE_CATALOG,
  DEFAULT_MARKET_ASSETS,
  PRIVILEGE_FRAMES_CATALOG,
  getUserBusinessSlotsEntries
} from './math.js';

let Core = null;
let honorsFilterRarity = 'all';
let honorsFilterCategory = 'all';
let honorsViewTargetUser = null;

export function bindCoreToHonors(coreRef) {
  Core = coreRef;
}

export const HONOR_RARITIES = Object.freeze({
  common:    { key: 'common',    label: 'Обычное',     short: 'Common',    order: 1, symbol: '◆', badgeCls: 'honor-rarity-common' },
  uncommon:  { key: 'uncommon',  label: 'Необычное',   short: 'Uncommon',  order: 2, symbol: '◈', badgeCls: 'honor-rarity-uncommon' },
  rare:      { key: 'rare',      label: 'Редкое',      short: 'Rare',      order: 3, symbol: '✦', badgeCls: 'honor-rarity-rare' },
  epic:      { key: 'epic',      label: 'Эпическое',   short: 'Epic',      order: 4, symbol: '❖', badgeCls: 'honor-rarity-epic' },
  legendary: { key: 'legendary', label: 'Легендарное', short: 'Legendary', order: 5, symbol: '♛', badgeCls: 'honor-rarity-legendary' }
});

export const HONOR_CATEGORIES = Object.freeze([
  { key: 'all',         label: 'Все направления', icon: 'fa-layer-group' },
  { key: 'citizenship', label: 'Гражданство',     icon: 'fa-landmark' },
  { key: 'capital',     label: 'Капитал и Биржа', icon: 'fa-coins' },
  { key: 'pets',        label: 'Питомцы и карты', icon: 'fa-paw' },
  { key: 'business',    label: 'Промыслы',        icon: 'fa-industry' },
  { key: 'realestate',  label: 'Недвижимость',    icon: 'fa-building' },
  { key: 'cosmos',      label: 'Космос',          icon: 'fa-globe' },
  { key: 'collections', label: 'Коллекции',       icon: 'fa-gem' },
  { key: 'activity',    label: 'Активность',      icon: 'fa-bolt' }
]);

// Безопасный расчёт чистой стоимости активов без изменения формул math.js
function computeVerifiedNetWorth(u, appData) {
  if (!u || typeof u !== 'object') return 0;
  let total = Math.max(0, Number(u.balance || 0));
  const assets = appData?.marketAssets || {};
  if (u.portfolio && typeof u.portfolio === 'object') {
    Object.entries(u.portfolio).forEach(([id, qty]) => {
      const q = Math.max(0, Number(qty || 0));
      const p = Number(assets[id]?.price || DEFAULT_MARKET_ASSETS?.[id]?.price || 0);
      total += q * p;
    });
  }
  if (Array.isArray(u.inventory)) {
    u.inventory.forEach(item => {
      if (item) total += Math.max(0, Number(item.price || 0));
    });
  }
  if (u.realEstate && typeof u.realEstate === 'object') {
    REAL_ESTATE_CATALOG.forEach(re => {
      const cnt = Math.max(0, Number(u.realEstate[re.id]?.count || 0));
      if (cnt > 0) total += cnt * Number(re.price || 0);
    });
  }
  if (u.ownedDecorations && typeof u.ownedDecorations === 'object') {
    Object.values(u.ownedDecorations).forEach(dec => {
      if (dec) total += Math.max(0, Number(dec.purchasePrice || 0));
    });
  }
  return Math.round(total);
}

function getOwnedUniqueIds(inv, category, validCatalogIdsSet) {
  const set = new Set();
  let earliestMs = 0;
  (Array.isArray(inv) ? inv : []).forEach(item => {
    if (!item) return;
    const cat = item.category || '';
    if (cat === category && (!validCatalogIdsSet || validCatalogIdsSet.has(item.id))) {
      set.add(item.id || item.title);
      const ts = Number(item.acquiredAt || item.boughtAt || item.timestampMs || 0);
      if (ts > 0 && (!earliestMs || ts < earliestMs)) earliestMs = ts;
    }
  });
  return { count: set.size, ids: set, earliestMs };
}

function getActiveDepositsCount(u) {
  const deps = u?.treasuryDeposits;
  if (!deps) return 0;
  const list = Array.isArray(deps) ? deps : Object.values(deps);
  return list.filter(d => d && Number(d.amount || 0) > 0 && d.status !== 'closed').length;
}

function getVerifiedTransactionsStats(u, appData) {
  const low = normalizeLogin(u?.username || '');
  if (!low) return { count: 0, earliestMs: 0 };
  const txs = Array.isArray(appData?.transactions) ? appData.transactions : Object.values(appData?.transactions || {});
  let count = 0;
  let earliestMs = 0;
  txs.forEach(tx => {
    if (!tx) return;
    const from = normalizeLogin(tx.from || '');
    const to = normalizeLogin(tx.to || '');
    if (from === low || to === low) {
      count++;
      const ts = Number(tx.timestampMs || 0);
      if (ts > 0 && (!earliestMs || ts < earliestMs)) earliestMs = ts;
    }
  });
  return { count, earliestMs };
}

function getVerifiedAuctionCount(u, appData) {
  const low = normalizeLogin(u?.username || '');
  if (!low) return 0;
  const auctions = Object.values(appData?.p2pAuctions || {});
  let count = 0;
  auctions.forEach(a => {
    if (!a) return;
    if (normalizeLogin(a.seller || '') === low || normalizeLogin(a.highestBidder || '') === low || normalizeLogin(a.winner || '') === low) {
      count++;
    }
  });
  return count;
}

function formatHonorDate(tsOrStr) {
  if (!tsOrStr) return '';
  if (typeof tsOrStr === 'string') return tsOrStr;
  const n = Number(tsOrStr);
  if (!Number.isFinite(n) || n <= 0) return '';
  try {
    return new Date(n).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch (e) {
    return '';
  }
}

/**
 * Актуальный каталог достижений MIROBYTE HONORS.
 * Каждое достижение проверяется по живым данным пользователя и реальным каталогам.
 */
export function buildHonorsCatalog(appData) {
  const artIds = new Set(LUXURY_ART_CATALOG.map(x => x.id));
  const garageIds = new Set(LUXURY_GARAGE_CATALOG.map(x => x.id));
  const cosmosIds = new Set(COSMIC_EMPIRE_CATALOG.map(x => x.id));
  const marketTickers = Object.keys(appData?.marketAssets && Object.keys(appData.marketAssets).length ? appData.marketAssets : DEFAULT_MARKET_ASSETS);
  const artTotal = Math.max(1, LUXURY_ART_CATALOG.length);
  const cosmosTotal = Math.max(1, COSMIC_EMPIRE_CATALOG.length);
  const realEstateTotal = Math.max(1, REAL_ESTATE_CATALOG.length);
  const garageEpicTarget = Math.min(5, Math.max(1, LUXURY_GARAGE_CATALOG.length));
  const marketTotal = Math.max(1, marketTickers.length);
  const framesTarget = Math.min(3, Math.max(1, PRIVILEGE_FRAMES_CATALOG.length));

  return [
    // --- 1. ГРАЖДАНСТВО ---
    {
      id: 'citizen_enrolled',
      category: 'citizenship',
      rarity: 'common',
      icon: 'fa-id-card',
      title: 'Гражданин Империи',
      description: 'Подтверждённый счёт в BANK OF MIROBYTE.',
      conditionText: 'Иметь действующий аккаунт гражданина.',
      evaluate: (u) => ({
        unlocked: Boolean(u && u.username),
        current: u && u.username ? 1 : 0,
        target: 1,
        achievedAt: u?.registeredAt || ''
      })
    },
    {
      id: 'founder_veteran',
      category: 'citizenship',
      rarity: 'rare',
      icon: 'fa-crown',
      title: 'Основатель Казны',
      description: 'Почётный статус основателя или ветеран банка (30+ дней).',
      conditionText: 'Регистрация «Основатель» или стаж от 30 дней.',
      evaluate: (u) => {
        const reg = String(u?.registeredAt || '').trim();
        const isFounder = !reg || reg.toLowerCase().includes('основатель');
        let days = isFounder ? 30 : 0;
        if (!isFounder) {
          const parsed = Date.parse(reg);
          if (Number.isFinite(parsed)) {
            days = Math.max(0, Math.floor((Date.now() - parsed) / 86400000));
          }
        }
        return {
          unlocked: isFounder || days >= 30,
          current: Math.min(30, days),
          target: 30,
          achievedAt: reg || 'Основатель'
        };
      }
    },

    // --- 2. КАПИТАЛ И БИРЖА ---
    {
      id: 'first_capital',
      category: 'capital',
      rarity: 'common',
      icon: 'fa-coins',
      title: 'Первый капитал',
      description: 'Накоплен начальный резерв гражданина.',
      conditionText: 'Чистая стоимость активов и счёта от 10 000 ฿.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.netWorth >= 10000,
        current: Math.min(10000, ctx.netWorth),
        target: 10000
      })
    },
    {
      id: 'baity_millionaire',
      category: 'capital',
      rarity: 'uncommon',
      icon: 'fa-sack-dollar',
      title: 'Миллионер Байти',
      description: 'Капитал перешагнул миллионный рубеж.',
      conditionText: 'Чистая стоимость активов и счёта от 1 000 000 ฿.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.netWorth >= 1000000,
        current: Math.min(1000000, ctx.netWorth),
        target: 1000000
      })
    },
    {
      id: 'empire_magnate',
      category: 'capital',
      rarity: 'epic',
      icon: 'fa-vault',
      title: 'Магнат Империи',
      description: 'Выдающееся состояние в масштабах всего банка.',
      conditionText: 'Чистая стоимость активов и счёта от 100 000 000 ฿.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.netWorth >= 100000000,
        current: Math.min(100000000, ctx.netWorth),
        target: 100000000
      })
    },
    {
      id: 'sovereign_treasury',
      category: 'capital',
      rarity: 'legendary',
      icon: 'fa-chess-king',
      title: 'Императорский Капитал',
      description: 'Вершина финансового могущества BANK OF MIROBYTE.',
      conditionText: 'Чистая стоимость активов и счёта от 1 000 000 000 ฿.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.netWorth >= 1000000000,
        current: Math.min(1000000000, ctx.netWorth),
        target: 1000000000
      })
    },
    {
      id: 'exchange_shareholder',
      category: 'capital',
      rarity: 'uncommon',
      icon: 'fa-chart-line',
      title: 'Акционер Биржи',
      description: 'Владение ценными бумагами императорских корпораций.',
      conditionText: 'Иметь в портфеле акции хотя бы 1 компании.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.heldStocksCount >= 1,
        current: Math.min(1, ctx.heldStocksCount),
        target: 1
      })
    },
    {
      id: 'exchange_diversified',
      category: 'capital',
      rarity: 'rare',
      icon: 'fa-chart-pie',
      title: 'Инвестор Всех Эмитентов',
      description: 'Полная диверсификация на Императорской Бирже.',
      conditionText: `Владеть акциями всех ${marketTotal} компаний Биржи.`,
      evaluate: (u, ctx) => ({
        unlocked: ctx.heldStocksCount >= marketTotal,
        current: Math.min(marketTotal, ctx.heldStocksCount),
        target: marketTotal
      })
    },
    {
      id: 'treasury_depositor',
      category: 'capital',
      rarity: 'uncommon',
      icon: 'fa-piggy-bank',
      title: 'Вкладчик Казны',
      description: 'Средства размещены на доходном депозите.',
      conditionText: 'Иметь хотя бы 1 активный вклад в Казне.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.activeDeposits >= 1,
        current: Math.min(1, ctx.activeDeposits),
        target: 1
      })
    },

    // --- 3. ПРОМЫСЛЫ И БИЗНЕС ---
    {
      id: 'first_business',
      category: 'business',
      rarity: 'common',
      icon: 'fa-industry',
      title: 'Предприниматель',
      description: 'Открыто первое действующее предприятие.',
      conditionText: 'Владеть хотя бы 1 активным предприятием.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.bizCount >= 1,
        current: Math.min(1, ctx.bizCount),
        target: 1
      })
    },
    {
      id: 'corporate_holding',
      category: 'business',
      rarity: 'rare',
      icon: 'fa-city',
      title: 'Корпоративный холдинг',
      description: 'Уверенное управление сетью предприятий.',
      conditionText: 'Владеть 5 и более активными предприятиями.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.bizCount >= 5,
        current: Math.min(5, ctx.bizCount),
        target: 5
      })
    },
    {
      id: 'full_slots_empire',
      category: 'business',
      rarity: 'epic',
      icon: 'fa-building-columns',
      title: 'Промышленный Совет',
      description: 'Все производственные слоты задействованы на полную мощь.',
      conditionText: `Владеть ${MAX_USER_BUSINESSES} активными предприятиями.`,
      evaluate: (u, ctx) => ({
        unlocked: ctx.bizCount >= MAX_USER_BUSINESSES,
        current: Math.min(MAX_USER_BUSINESSES, ctx.bizCount),
        target: MAX_USER_BUSINESSES
      })
    },
    {
      id: 'production_peak_10',
      category: 'business',
      rarity: 'rare',
      icon: 'fa-gears',
      title: 'Мастер модернизации',
      description: 'Предприятие модернизировано до высокого уровня.',
      conditionText: 'Довести любое действующее предприятие до 10 уровня.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.maxBizLevel >= 10,
        current: Math.min(10, ctx.maxBizLevel),
        target: 10
      })
    },
    {
      id: 'production_peak_20',
      category: 'business',
      rarity: 'legendary',
      icon: 'fa-trophy',
      title: 'Вершина производства',
      description: 'Достигнут абсолютный предел развития предприятия.',
      conditionText: `Довести любое действующее предприятие до ${MAX_BUSINESS_LEVEL} уровня.`,
      evaluate: (u, ctx) => ({
        unlocked: ctx.maxBizLevel >= MAX_BUSINESS_LEVEL,
        current: Math.min(MAX_BUSINESS_LEVEL, ctx.maxBizLevel),
        target: MAX_BUSINESS_LEVEL
      })
    },

    // --- 4. НЕДВИЖИМОСТЬ ---
    {
      id: 'realestate_owner',
      category: 'realestate',
      rarity: 'uncommon',
      icon: 'fa-house-chimney',
      title: 'Владелец недвижимости',
      description: 'Приобретён первый объект доходной недвижимости.',
      conditionText: 'Владеть хотя бы 1 объектом недвижимости.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.reUniqueCount >= 1,
        current: Math.min(1, ctx.reUniqueCount),
        target: 1
      })
    },
    {
      id: 'realestate_monopoly',
      category: 'realestate',
      rarity: 'legendary',
      icon: 'fa-building',
      title: 'Монополист застройки',
      description: 'В собственности представлен каждый тип недвижимости каталога.',
      conditionText: `Владеть всеми ${realEstateTotal} видами недвижимости из каталога.`,
      evaluate: (u, ctx) => ({
        unlocked: ctx.reUniqueCount >= realEstateTotal,
        current: Math.min(realEstateTotal, ctx.reUniqueCount),
        target: realEstateTotal
      })
    },

    // --- 5. КОСМОС ---
    {
      id: 'cosmos_pioneer',
      category: 'cosmos',
      rarity: 'rare',
      icon: 'fa-rocket',
      title: 'Покоритель орбиты',
      description: 'Первый шаг за пределы атмосферы.',
      conditionText: 'Владеть хотя бы 1 космическим объектом.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.cosmosOwned.count >= 1,
        current: Math.min(1, ctx.cosmosOwned.count),
        target: 1,
        achievedAt: formatHonorDate(ctx.cosmosOwned.earliestMs)
      })
    },
    {
      id: 'cosmos_architect',
      category: 'cosmos',
      rarity: 'epic',
      icon: 'fa-satellite',
      title: 'Архитектор орбитальных баз',
      description: 'Развитая инфраструктура добычи, науки и энергии в космосе.',
      conditionText: 'Набрать суммарно 10+ уровней космических баз.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.cosmosBaseLevels >= 10,
        current: Math.min(10, ctx.cosmosBaseLevels),
        target: 10
      })
    },
    {
      id: 'cosmos_complete',
      category: 'cosmos',
      rarity: 'legendary',
      icon: 'fa-globe',
      title: 'Властелин Космоса',
      description: 'Собраны все доступные космические объекты каталога.',
      conditionText: `Владеть всеми ${cosmosTotal} космическими объектами из каталога.`,
      evaluate: (u, ctx) => ({
        unlocked: ctx.cosmosOwned.count >= cosmosTotal,
        current: Math.min(cosmosTotal, ctx.cosmosOwned.count),
        target: cosmosTotal
      })
    },

    // --- 6. КОЛЛЕКЦИИ ---
    {
      id: 'art_patron',
      category: 'collections',
      rarity: 'uncommon',
      icon: 'fa-palette',
      title: 'Ценитель искусств',
      description: 'Первое произведение живописи в личной галерее.',
      conditionText: 'Владеть хотя бы 1 картиной из каталога.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.artOwned.count >= 1,
        current: Math.min(1, ctx.artOwned.count),
        target: 1,
        achievedAt: formatHonorDate(ctx.artOwned.earliestMs)
      })
    },
    {
      id: 'art_gallery_master',
      category: 'collections',
      rarity: 'legendary',
      icon: 'fa-landmark-dome',
      title: 'Великий Меценат',
      description: 'Собрана полная коллекция всех картин BANK OF MIROBYTE.',
      conditionText: `Владеть всеми ${artTotal} картинами из каталога.`,
      evaluate: (u, ctx) => ({
        unlocked: ctx.artOwned.count >= artTotal,
        current: Math.min(artTotal, ctx.artOwned.count),
        target: artTotal
      })
    },
    {
      id: 'car_enthusiast',
      category: 'collections',
      rarity: 'uncommon',
      icon: 'fa-car-side',
      title: 'Автолюбитель',
      description: 'Первый автомобиль в личном автопарке.',
      conditionText: 'Владеть хотя бы 1 автомобилем.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.carsOwned.count >= 1,
        current: Math.min(1, ctx.carsOwned.count),
        target: 1,
        achievedAt: formatHonorDate(ctx.carsOwned.earliestMs)
      })
    },
    {
      id: 'garage_collector',
      category: 'collections',
      rarity: 'epic',
      icon: 'fa-gauge-high',
      title: 'Императорский Автопарк',
      description: 'Внушительная коллекция редких и престижных машин.',
      conditionText: `Владеть ${garageEpicTarget} уникальными моделями автопарка.`,
      evaluate: (u, ctx) => ({
        unlocked: ctx.carsOwned.count >= garageEpicTarget,
        current: Math.min(garageEpicTarget, ctx.carsOwned.count),
        target: garageEpicTarget
      })
    },
    {
      id: 'jewelry_status',
      category: 'collections',
      rarity: 'rare',
      icon: 'fa-gem',
      title: 'Ювелирный статус',
      description: 'Владение уникальным драгоценностем профиля.',
      conditionText: 'Владеть хотя бы 1 драгоценностем (ownedDecorations).',
      evaluate: (u, ctx) => ({
        unlocked: ctx.decorationsCount >= 1,
        current: Math.min(1, ctx.decorationsCount),
        target: 1
      })
    },
    {
      id: 'frame_collector',
      category: 'collections',
      rarity: 'rare',
      icon: 'fa-wand-magic-sparkles',
      title: 'Коллекционер обрамлений',
      description: 'Особое внимание к стилю и статусу профиля.',
      conditionText: `Иметь ${framesTarget} и более рамок аватара.`,
      evaluate: (u, ctx) => ({
        unlocked: ctx.ownedFramesCount >= framesTarget,
        current: Math.min(framesTarget, ctx.ownedFramesCount),
        target: framesTarget
      })
    },
    {
      id: 'grand_collector',
      category: 'collections',
      rarity: 'legendary',
      icon: 'fa-crown',
      title: 'Верховный Коллекционер',
      description: 'Комплексное владение всеми 5 ключевыми ветвями Империи.',
      conditionText: 'Владеть одновременно: бизнесом, недвижимостью, космосом, картиной и авто.',
      evaluate: (u, ctx) => {
        const pillars = [
          ctx.bizCount >= 1,
          ctx.reUniqueCount >= 1,
          ctx.cosmosOwned.count >= 1,
          ctx.artOwned.count >= 1,
          ctx.carsOwned.count >= 1
        ].filter(Boolean).length;
        return {
          unlocked: pillars >= 5,
          current: pillars,
          target: 5
        };
      }
    },

    // --- 7. АКТИВНОСТЬ И ТОРГИ ---
    {
      id: 'active_citizen',
      category: 'activity',
      rarity: 'common',
      icon: 'fa-paper-plane',
      title: 'Активный гражданин',
      description: 'Регулярное участие в денежном обороте банка.',
      conditionText: 'Совершить или получить 3+ подтверждённых перевода.',
      evaluate: (u, ctx) => ({
        unlocked: ctx.txStats.count >= 3,
        current: Math.min(3, ctx.txStats.count),
        target: 3,
        achievedAt: formatHonorDate(ctx.txStats.earliestMs)
      })
    },
    {
      id: 'auction_participant',
      category: 'activity',
      rarity: 'uncommon',
      icon: 'fa-gavel',
      title: 'Участник Королевских Торгов',
      description: 'Активное участие в 24-часовых P2P-аукционах.',
      conditionText: 'Участвовать в P2P-аукционе (продавец, ставка или победа).',
      evaluate: (u, ctx) => ({
        unlocked: ctx.auctionCount >= 1,
        current: Math.min(1, ctx.auctionCount),
        target: 1
      })
    },
    {
      id: 'pets_first_companion',
      category: 'pets',
      rarity: 'common',
      icon: 'fa-paw',
      title: 'Первый питомец',
      description: 'Создайте из карточек и поселите первого питомца в своём питомнике.',
      conditionText: 'Иметь минимум 1 питомца в питомнике',
      evaluate: (u, ctx) => ({
        unlocked: ctx.petStats.petsCount >= 1,
        current: Math.min(1, ctx.petStats.petsCount),
        target: 1
      })
    },
    {
      id: 'pets_card_collector',
      category: 'pets',
      rarity: 'uncommon',
      icon: 'fa-layer-group',
      title: 'Коллекционер карточек',
      description: 'Соберите коллекцию из 10 разных питомцев в каталоге стикерпаков.',
      conditionText: 'Открыть 10 уникальных видов питомцев',
      evaluate: (u, ctx) => ({
        unlocked: ctx.petStats.uniqueCardsCount >= 10,
        current: Math.min(10, ctx.petStats.uniqueCardsCount),
        target: 10
      })
    },
    {
      id: 'pets_kennel_master',
      category: 'pets',
      rarity: 'rare',
      icon: 'fa-house-chimney-user',
      title: 'Владелец питомника',
      description: 'Расширьте питомник и держите одновременно пять живых питомцев.',
      conditionText: 'Иметь одновременно 5 питомцев',
      evaluate: (u, ctx) => ({
        unlocked: ctx.petStats.petsCount >= 5,
        current: Math.min(5, ctx.petStats.petsCount),
        target: 5
      })
    },
    {
      id: 'pets_gym_champion',
      category: 'pets',
      rarity: 'epic',
      icon: 'fa-dumbbell',
      title: 'Тренер Качалочки',
      description: 'Прокачайте любого питомца в Качалочке до 5-го уровня.',
      conditionText: 'Питомец 5-го уровня или выше',
      evaluate: (u, ctx) => ({
        unlocked: ctx.petStats.maxPetLevel >= 5,
        current: Math.min(5, ctx.petStats.maxPetLevel),
        target: 5
      })
    },
    {
      id: 'pets_secret_hunter',
      category: 'pets',
      rarity: 'legendary',
      icon: 'fa-wand-magic-sparkles',
      title: 'Охотник за Секретом',
      description: 'Выбейте из стикерпака или создайте легендарного Секретного питомца.',
      conditionText: 'Открыть любого Секретного питомца',
      evaluate: (u, ctx) => ({
        unlocked: ctx.petStats.hasSecret,
        current: ctx.petStats.hasSecret ? 1 : 0,
        target: 1
      })
    }
  ];
}

/**
 * Детерминированный расчёт всех достижений MIROBYTE HONORS для пользователя.
 * Не доверяет никаким клиентским флагам.
 */
export function evaluateUserHonors(userObj, appData = null) {
  const data = appData || Core?.appData || {};
  const catalog = buildHonorsCatalog(data);
  if (!userObj || typeof userObj !== 'object') {
    return {
      list: catalog.map(h => ({ ...h, unlocked: false, current: 0, target: 1, percent: 0, achievedAt: '' })),
      unlockedCount: 0,
      totalCount: catalog.length,
      byRarity: { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0 }
    };
  }

  const inv = Array.isArray(userObj.inventory) ? userObj.inventory : [];
  const artIds = new Set(LUXURY_ART_CATALOG.map(x => x.id));
  const garageIds = new Set(LUXURY_GARAGE_CATALOG.map(x => x.id));
  const cosmosIds = new Set(COSMIC_EMPIRE_CATALOG.map(x => x.id));

  const bizEntries = getUserBusinessSlotsEntries(userObj, data.settings || {});
  const maxBizLevel = bizEntries.reduce((acc, s) => Math.max(acc, Number(s?.data?.level || 0)), 0);

  const reUniqueCount = REAL_ESTATE_CATALOG.filter(re => Number(userObj.realEstate?.[re.id]?.count || 0) > 0).length;

  let cosmosBaseLevels = 0;
  if (userObj.cosmicBases && typeof userObj.cosmicBases === 'object') {
    Object.values(userObj.cosmicBases).forEach(b => {
      if (b) cosmosBaseLevels += Number(b.mining || 0) + Number(b.research || 0) + Number(b.power || 0);
    });
  }

  const heldStocksCount = Object.values(userObj.portfolio || {}).filter(qty => Number(qty || 0) > 0).length;
  const decorationsCount = userObj.ownedDecorations && typeof userObj.ownedDecorations === 'object'
    ? Object.keys(userObj.ownedDecorations).length
    : 0;
  const ownedFramesCount = Array.isArray(userObj.ownedFrames) ? userObj.ownedFrames.length : 0;

  const ctx = {
    netWorth: computeVerifiedNetWorth(userObj, data),
    bizCount: bizEntries.length,
    maxBizLevel,
    reUniqueCount,
    cosmosOwned: getOwnedUniqueIds(inv, 'cosmos', cosmosIds),
    cosmosBaseLevels,
    artOwned: getOwnedUniqueIds(inv, 'art', artIds),
    carsOwned: getOwnedUniqueIds(inv, 'garage', garageIds),
    heldStocksCount,
    activeDeposits: getActiveDepositsCount(userObj),
    decorationsCount,
    ownedFramesCount,
    txStats: getVerifiedTransactionsStats(userObj, data),
    auctionCount: getVerifiedAuctionCount(userObj, data),
    petStats: (() => {
      const uKey = normalizeLogin(userObj.username);
      let pd = data?.petsData?.[uKey] || null;
      if (!pd) {
        try {
          const cached = JSON.parse(localStorage.getItem('mb_pets_honors_summary_v1') || 'null');
          if (cached && cached.username === uKey) return {
            petsCount: Number(cached.petsCount || 0),
            uniqueCardsCount: Number(cached.uniqueCardsCount || 0),
            maxPetLevel: Number(cached.maxPetLevel || 0),
            hasSecret: Boolean(cached.hasSecret)
          };
        } catch (e) {}
        return { petsCount: 0, uniqueCardsCount: 0, maxPetLevel: 0, hasSecret: false };
      }
      const petsArr = Array.isArray(pd.pets) ? pd.pets : (pd.pets && typeof pd.pets === 'object' ? Object.values(pd.pets) : []);
      const cardsObj = (pd.cards && typeof pd.cards === 'object') ? pd.cards : {};
      const discArr = Array.isArray(pd.discoveredPets) ? pd.discoveredPets : [];
      const uniq = new Set(discArr);
      Object.entries(cardsObj).forEach(([k, v]) => { if (Number(v || 0) > 0) uniq.add(k); });
      let maxLvl = 0;
      petsArr.forEach(p => {
        if (p?.petId) uniq.add(p.petId);
        const l = Number(p?.level || 1);
        if (l > maxLvl) maxLvl = l;
      });
      const secretIds = ['cat_secret', 'rabbit_secret', 'hedgehog_secret', 'parrot_secret'];
      const hasSecret = secretIds.some(id => uniq.has(id));
      return { petsCount: petsArr.length, uniqueCardsCount: uniq.size, maxPetLevel: maxLvl, hasSecret };
    })()
  };

  const byRarity = { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0 };
  let unlockedCount = 0;

  const list = catalog.map(h => {
    const res = h.evaluate(userObj, ctx);
    const unlocked = Boolean(res.unlocked);
    const target = Math.max(1, Number(res.target || 1));
    const current = Math.max(0, Math.min(target, Number(res.current || 0)));
    const percent = unlocked ? 100 : Math.min(99, Math.round((current / target) * 100));
    if (unlocked) {
      unlockedCount++;
      if (byRarity[h.rarity] !== undefined) byRarity[h.rarity]++;
    }
    return {
      id: h.id,
      category: h.category,
      rarity: h.rarity,
      rarityMeta: HONOR_RARITIES[h.rarity] || HONOR_RARITIES.common,
      icon: h.icon,
      title: h.title,
      description: h.description,
      conditionText: h.conditionText,
      unlocked,
      current,
      target,
      percent,
      achievedAt: res.achievedAt || ''
    };
  });

  return { list, unlockedCount, totalCount: list.length, byRarity };
}

/**
 * Возвращает ТОЛЬКО реально открытые пользователем избранные достижения (макс. 6).
 * Любые поддельные или больше не выполненные ID автоматически отбрасываются.
 */
export function getVerifiedFeaturedHonors(userObj, featuredIds = [], appData = null) {
  const evalRes = evaluateUserHonors(userObj, appData);
  const unlockedMap = new Map(evalRes.list.filter(h => h.unlocked).map(h => [h.id, h]));
  const result = [];
  const seen = new Set();

  (Array.isArray(featuredIds) ? featuredIds : []).forEach(rawId => {
    const id = String(rawId || '');
    if (unlockedMap.has(id) && !seen.has(id) && result.length < 6) {
      seen.add(id);
      result.push(unlockedMap.get(id));
    }
  });

  // Если пользователь ещё не выбрал избранные, показываем до 4 самых редких открытых по умолчанию
  if (result.length === 0 && unlockedMap.size > 0) {
    const sorted = Array.from(unlockedMap.values()).sort((a, b) => (b.rarityMeta.order - a.rarityMeta.order));
    return sorted.slice(0, 4);
  }
  return result;
}

export function renderHonorBadgeChip(honor, compact = false) {
  const rm = honor.rarityMeta || HONOR_RARITIES.common;
  return `
    <div class="mb-honor-badge ${rm.badgeCls} ${compact ? 'is-compact' : ''}" title="${escapeHtml(honor.title)} (${escapeHtml(rm.label)}) — ${escapeHtml(honor.conditionText)}">
      <span class="mb-honor-badge-icon"><i class="fa-solid ${escapeHtml(honor.icon)}"></i></span>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1">
          <span class="mb-honor-rarity-sym" aria-hidden="true">${rm.symbol}</span>
          <span class="font-royal font-bold text-[11px] text-white truncate">${escapeHtml(honor.title)}</span>
        </div>
        ${compact ? '' : `<div class="text-[9px] font-mono opacity-80 truncate">${escapeHtml(rm.label)}${honor.achievedAt ? ` • ${escapeHtml(honor.achievedAt)}` : ''}</div>`}
      </div>
    </div>
  `;
}

// -------------------------------------------------------------------------
// МОДАЛЬНОЕ ОКНО КАТАЛОГА MIROBYTE HONORS
// -------------------------------------------------------------------------
export function openHonorsCatalogModal(username = null) {
  if (!Core) return;
  honorsViewTargetUser = username || Core.state.currentUser || null;
  honorsFilterRarity = 'all';
  honorsFilterCategory = 'all';
  renderHonorsCatalogModal();
  const modal = document.getElementById('honorsCatalogModal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

export function closeHonorsCatalogModal() {
  const modal = document.getElementById('honorsCatalogModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

export function setHonorsFilter(type, value) {
  if (type === 'rarity') honorsFilterRarity = value || 'all';
  if (type === 'category') honorsFilterCategory = value || 'all';
  renderHonorsCatalogModal();
}

export async function toggleHonorInFeatured(honorId) {
  if (!Core || Core.guardDemoReadOnly() || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;

  const evalRes = evaluateUserHonors(u, Core.appData);
  const found = evalRes.list.find(h => h.id === honorId);
  if (!found || !found.unlocked) {
    return Core.showToast('В витрину профиля можно добавить только реально полученное достижение.', 'error');
  }

  const curPs = (u.profileSettings && typeof u.profileSettings === 'object') ? { ...u.profileSettings } : {};
  let featured = Array.isArray(curPs.featuredHonors) ? curPs.featuredHonors.map(String) : [];

  if (featured.includes(honorId)) {
    featured = featured.filter(id => id !== honorId);
  } else {
    if (featured.length >= 6) {
      return Core.showToast('В витрине профиля можно закрепить максимум 6 достижений.', 'info');
    }
    featured.push(honorId);
  }

  const uKey = normalizeLogin(u.username);
  await Core.db.ref(`bankData/users/${uKey}/profileSettings/featuredHonors`).set(featured);
  if (!u.profileSettings) u.profileSettings = {};
  u.profileSettings.featuredHonors = featured;
  Core.showToast(featured.includes(honorId) ? 'Достижение закреплено в витрине профиля!' : 'Достижение убрано из витрины.', 'success');
  renderHonorsCatalogModal();
  if (typeof window.refreshActiveProfileView === 'function') window.refreshActiveProfileView();
}

export function renderHonorsCatalogModal() {
  if (!Core) return;
  const targetName = honorsViewTargetUser || Core.state.currentUser;
  const u = Core.state.isDemoMode && !honorsViewTargetUser
    ? Core.createDemoGuestProfile()
    : Core.findUser(targetName);
  const isOwner = Boolean(u && Core.state.currentUser && normalizeLogin(u.username) === normalizeLogin(Core.state.currentUser) && !Core.state.isDemoMode);

  const evalRes = evaluateUserHonors(u, Core.appData);
  const featuredSet = new Set(Array.isArray(u?.profileSettings?.featuredHonors) ? u.profileSettings.featuredHonors.map(String) : []);

  const titleEl = document.getElementById('honorsCatalogOwnerSubtitle');
  if (titleEl) {
    titleEl.textContent = u
      ? `@${u.username} • Открыто ${evalRes.unlockedCount} из ${evalRes.totalCount}`
      : 'Каталог достижений BANK OF MIROBYTE';
  }

  const summaryEl = document.getElementById('honorsRaritySummaryBar');
  if (summaryEl) {
    const rarBtns = [
      { key: 'all', label: `Все (${evalRes.unlockedCount}/${evalRes.totalCount})`, sym: '' },
      ...Object.values(HONOR_RARITIES).map(r => ({
        key: r.key,
        label: `${r.label} (${evalRes.byRarity[r.key] || 0})`,
        sym: r.symbol
      }))
    ];
    summaryEl.innerHTML = rarBtns.map(b => `
      <button type="button" onclick="setHonorsFilter('rarity', '${b.key}')" class="tap-btn px-2.5 py-1.5 rounded-xl text-[10px] font-royal font-bold uppercase whitespace-nowrap transition-all ${honorsFilterRarity === b.key ? 'bg-bank-gold text-black shadow-md' : 'bg-bank-darkest text-emerald-200 border border-bank-border hover:border-bank-gold/60'}">
        ${b.sym ? `${b.sym} ` : ''}${escapeHtml(b.label)}
      </button>
    `).join('');
  }

  const catEl = document.getElementById('honorsCategoryFilterBar');
  if (catEl) {
    catEl.innerHTML = HONOR_CATEGORIES.map(c => `
      <button type="button" onclick="setHonorsFilter('category', '${c.key}')" class="tap-btn px-2.5 py-1 rounded-xl text-[10px] font-bold whitespace-nowrap transition-all flex items-center gap-1 ${honorsFilterCategory === c.key ? 'bg-emerald-600 text-emerald-950 font-black' : 'bg-bank-darkest/80 text-emerald-300 border border-bank-border/80 hover:border-emerald-400/50'}">
        <i class="fa-solid ${c.icon} text-[9px]"></i> ${escapeHtml(c.label)}
      </button>
    `).join('');
  }

  const gridEl = document.getElementById('honorsCatalogGrid');
  if (!gridEl) return;

  const filtered = evalRes.list
    .filter(h => (honorsFilterRarity === 'all' || h.rarity === honorsFilterRarity) && (honorsFilterCategory === 'all' || h.category === honorsFilterCategory))
    .sort((a, b) => (Number(b.unlocked) - Number(a.unlocked)) || (b.rarityMeta.order - a.rarityMeta.order));

  if (filtered.length === 0) {
    gridEl.innerHTML = `<div class="col-span-full text-center py-8 text-xs text-emerald-400/60">В выбранном фильтре достижений нет.</div>`;
    return;
  }

  gridEl.className = 'mb-ach-grid flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1';
  gridEl.innerHTML = filtered.map(h => {
    const rm = h.rarityMeta || HONOR_RARITIES.common;
    const isFeatured = featuredSet.has(h.id);
    const progText = h.target >= 10000 ? `${formatBaity(h.current)} / ${formatBaity(h.target)}` : `${h.current} / ${h.target}`;
    const rewardPts = Number(h.points || rm.points || 10);
    const rewardText = h.rewardLabel || `+${rewardPts} престижа`;
    const pct = Math.max(0, Math.min(100, Math.round(Number(h.percent || 0))));
    return `
      <article class="mb-ach-card rm-honor-pill flex-col items-stretch ${rm.badgeCls || ''} ${h.unlocked ? 'is-unlocked' : 'is-locked'}">
        <div class="mb-ach-head">
          <div class="mb-ach-icon rm-honor-emblem" aria-hidden="true">
            <i class="fa-solid ${escapeHtml(h.icon || 'fa-trophy')}"></i>
          </div>
          <div class="mb-ach-title-wrap">
            <div class="mb-ach-pills">
              <span class="mb-honor-rarity-pill">${rm.symbol || '★'} ${escapeHtml(rm.label || 'Обычное')}</span>
              ${h.unlocked
                ? '<span class="mb-ach-status is-done"><i class="fa-solid fa-check mr-1"></i>Получено</span>'
                : '<span class="mb-ach-status is-lock"><i class="fa-solid fa-lock mr-1"></i>Закрыто</span>'}
            </div>
            <h4 class="mb-ach-title">${escapeHtml(h.title || '')}</h4>
          </div>
          ${isOwner && h.unlocked ? `
            <button type="button" onclick="toggleHonorInFeatured('${escapeJsAttr(h.id)}')" class="tap-btn mb-ach-pin-btn ${isFeatured ? 'is-pinned' : ''}" title="${isFeatured ? 'Убрать из витрины' : 'Добавить в витрину профиля'}">
              ${isFeatured ? '★ Витрина' : '+ Витрина'}
            </button>
          ` : ''}
        </div>

        <div class="mb-ach-body">
          <p class="mb-ach-desc">${escapeHtml(h.description || h.desc || '')}</p>
          <div class="mb-ach-cond">
            <i class="fa-solid fa-bullseye text-bank-gold/80 mr-1"></i><span>${escapeHtml(h.conditionText || 'Выполните условие достижения')}</span>
          </div>
        </div>

        <div class="mb-ach-footer">
          <div class="mb-ach-meta-row">
            <span class="mb-ach-reward"><i class="fa-solid fa-award mr-1"></i>${escapeHtml(rewardText)}</span>
            <span class="mb-ach-pct">${pct}%</span>
          </div>
          <div class="mb-ach-progress-track">
            <div class="mb-ach-progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="mb-ach-subline">
            <span>${h.achievedAt && h.unlocked ? `Получено: ${escapeHtml(h.achievedAt)}` : `Прогресс: ${escapeHtml(progText)}`}</span>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

export function renderPolygonAchievementsStrip() {
  const box = document.getElementById('polygonAchievementsContainer');
  if (!box || !Core || !Core.state.currentUser) return;
  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  const evalRes = evaluateUserHonors(u, Core.appData);
  const list = (evalRes.list || [])
    .filter(h => h.category === 'cosmos' || h.category === 'gambling' || h.category === 'polygon' || /полигон|мин|сапёр|кристалл/i.test(`${h.title || ''} ${h.description || ''} ${h.desc || ''}`))
    .sort((a, b) => (Number(b.unlocked) - Number(a.unlocked)) || (b.percent - a.percent))
    .slice(0, 8);
  if (!list.length) {
    box.innerHTML = `<div class="text-xs text-emerald-400/60 py-4 text-center">Достижения Кибер-Полигона появятся после первых запусков.</div>`;
    return;
  }
  box.className = 'mb-ach-grid mb-ach-grid-polygon';
  box.innerHTML = list.map(h => {
    const rm = h.rarityMeta || HONOR_RARITIES.common;
    const pct = Math.max(0, Math.min(100, Math.round(Number(h.percent || 0))));
    const rewardPts = Number(h.points || rm.points || 10);
    const progText = h.target >= 10000 ? `${formatBaity(h.current)} / ${formatBaity(h.target)}` : `${h.current} / ${h.target}`;
    return `
      <article class="mb-ach-card is-compact ${rm.badgeCls || ''} ${h.unlocked ? 'is-unlocked' : 'is-locked'}">
        <div class="mb-ach-head">
          <div class="mb-ach-icon" aria-hidden="true">
            <i class="fa-solid ${escapeHtml(h.icon || 'fa-trophy')}"></i>
          </div>
          <div class="mb-ach-title-wrap">
            <div class="mb-ach-pills">
              <span class="mb-honor-rarity-pill">${rm.symbol || '★'} ${escapeHtml(rm.label || 'Обычное')}</span>
              ${h.unlocked
                ? '<span class="mb-ach-status is-done"><i class="fa-solid fa-check mr-1"></i>Получено</span>'
                : '<span class="mb-ach-status is-lock"><i class="fa-solid fa-lock mr-1"></i>Закрыто</span>'}
            </div>
            <h4 class="mb-ach-title">${escapeHtml(h.title || '')}</h4>
          </div>
        </div>
        <div class="mb-ach-body">
          <p class="mb-ach-desc">${escapeHtml(h.description || h.desc || '')}</p>
          <div class="mb-ach-cond">
            <i class="fa-solid fa-bullseye text-bank-gold/80 mr-1"></i><span>${escapeHtml(h.conditionText || '')}</span>
          </div>
        </div>
        <div class="mb-ach-footer">
          <div class="mb-ach-meta-row">
            <span class="mb-ach-reward"><i class="fa-solid fa-award mr-1"></i>+${rewardPts} престижа</span>
            <span class="mb-ach-pct">${pct}%</span>
          </div>
          <div class="mb-ach-progress-track">
            <div class="mb-ach-progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="mb-ach-subline"><span>${escapeHtml(progText)}</span></div>
        </div>
      </article>
    `;
  }).join('');
}
if (typeof window !== 'undefined') {
  window.renderPolygonAchievementsStrip = renderPolygonAchievementsStrip;
}
