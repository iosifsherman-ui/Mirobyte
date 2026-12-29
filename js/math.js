import { evaluateBusinessBranches, getDecodedSecretBusinesses } from './business-branches.js?v=11.2.0';
// =========================================================================
// FILE: js/math.js
// BANK OF MIROBYTE — Математическое ядро, формулы, каталоги и криптография
// =========================================================================

export const PASSWORD_ITERATIONS = 120000;
export const MAX_LOGIN_LENGTH = 32;
export const MAX_COMMENT_LENGTH = 300;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_CHART_POINTS = 20;
export const MAX_USER_BUSINESSES = 10;
export const MAX_BUSINESS_LEVEL = 20;
export const BASE_UPGRADE_DURATION_MS = 5 * 60 * 1000;
export const OWNER_USERNAME = 'iosif';

export const MAX_HOLDINGS_PER_ASSET = 1000000000;
export const MAX_TRADE_QTY = 1000000;
export const TRADE_COOLDOWN_MS = 3000;
export const ASSET_SELL_TAX_RATE = 0.10;
export const EXCHANGE_FEE_RATE = 0.015; // 1.5% биржевая комиссия на покупку и продажу (в Казну)
export const EXCHANGE_PROFIT_TAX_RATE = 0.10; // 10% налог только с чистой прибыли при продаже в плюс
export const EXCHANGE_DIVIDEND_MAX_HOURS = 24;
export const MAX_USER_LIMIT_ORDERS = 5;
export const MAX_USER_TREASURY_DEPOSITS = 3;
export const MAX_TREASURY_DEPOSIT_PRINCIPAL = 50000000; // 50M ฿ макс. на 1 вклад
export const MAX_TOTAL_TREASURY_DEPOSITS_PRINCIPAL = 150000000; // 150M ฿ суммарный лимит всех активных вкладов
export const MAX_COSMIC_COPIES_PER_LOCATION = 5; // Макс. 5 копий одной космической локации

export const MAX_REAL_ESTATE_UPGRADE_LEVEL = 5;
export const REAL_ESTATE_DAILY_TAX_RATE = 0.012; // 1.2%/день от полной оценки недвижимости (включая улучшения)
export const REAL_ESTATE_UPGRADE_LEVELS = [
  { level: 1, name: 'Косметический ремонт', costShare: 0.18, yieldBonus: 0.25, durationMin: 15 },
  { level: 2, name: 'Премиум-мебель и техника', costShare: 0.26, yieldBonus: 0.30, durationMin: 45 },
  { level: 3, name: 'Умный дом и охрана', costShare: 0.38, yieldBonus: 0.35, durationMin: 120 },
  { level: 4, name: 'Коммерческая инфраструктура', costShare: 0.55, yieldBonus: 0.45, durationMin: 300 },
  { level: 5, name: 'Имперская реконструкция', costShare: 0.80, yieldBonus: 0.60, durationMin: 720 }
];

export const TREASURY_DEPOSIT_PLANS = [
  { id: '1h', hours: 1, ratePct: 0.25, label: '1 час (+0.25%)' },
  { id: '6h', hours: 6, ratePct: 1.2, label: '6 часов (+1.2%)' },
  { id: '24h', hours: 24, ratePct: 3.5, label: '24 часа (+3.5%)' }
];

export const DEFAULT_EXCHANGE_CONFIG = Object.freeze({
  feeRate: 0.015,
  profitTaxRate: 0.10,
  minPriceRatio: 0.55,
  meanGrowthScale: 0.35,
  meanReversionRate: 0.035,
  maxTickMovePct: 0.055,
  adaptiveLiquidityShareFactor: 0.45,
  adaptiveLiquidityPriceFactor: 0.30,
  slippageSpreadFactor: 0.008,
  maxTradeQty: 1000000,
  tradeCooldownMs: 3000
});

export const DEFAULT_TRANSFER_LIMIT_CONFIG = Object.freeze({
  avgBalanceMultiplier: 5.5,
  minLimit: 50000,
  maxLimit: 50000000000,
  realIncomeRatioFloor: 0.25,
  maxTransfersPerHour: 10,
  dailyVolumeMultiplier: 2.0
});

export const DEFAULT_IMPERIAL_QUEST_CONFIG = Object.freeze({
  dailyPoolPct: 12.0,
  dynamicRewardPct: 12.0,
  dynamicMinReward: 1500,
  dynamicMaxReward: 0
});

export const DAILY_QUESTS_CATALOG = [
  { id: 'trade', title: 'Биржевой Оборот', desc: 'Совершите 1 сделку на Бирже Акций', target: 1, weight: 0.18, rewardBaity: 1000, rewardPrestige: 15, icon: 'fa-chart-line' },
  { id: 'collect', title: 'Сбор Казны', desc: 'Соберите доход с бизнесов, недвижимости, космоса или оплатите налог', target: 1, weight: 0.18, rewardBaity: 1200, rewardPrestige: 20, icon: 'fa-industry' },
  { id: 'pets', title: 'Забота о Питомцах', desc: 'Покормите питомца или соберите доход питомника', target: 1, weight: 0.18, rewardBaity: 1200, rewardPrestige: 20, icon: 'fa-paw' },
  { id: 'social', title: 'Активный Гражданин', desc: 'Сделайте перевод, отправьте Телеграмму или сыграйте в Полигоне', target: 1, weight: 0.16, rewardBaity: 1000, rewardPrestige: 15, icon: 'fa-paper-plane' },
  { id: 'imperial_dynamic', title: 'Императорский Итог Дня', desc: 'Выполните любые 2 задания дня — главная награда дня', target: 2, dynamic: true, weight: 0.30, rewardBaity: 2000, rewardPrestige: 45, icon: 'fa-crown' }
];

export const IMPERIAL_REWARD_TRACK = [
  { day: 1,  type: 'baity',   amount: 2500,   prestige: 10,  label: '2 500 ฿', icon: 'fa-coins' },
  { day: 2,  type: 'baity',   amount: 5000,   prestige: 15,  label: '5 000 ฿', icon: 'fa-coins' },
  { day: 3,  type: 'pack',    packId: 'common_pack', qty: 1, prestige: 25, label: 'Стикерпак «Лесной след»', icon: 'fa-box-open', milestone: true },
  { day: 4,  type: 'booster', booster: 'radar', qty: 2, prestige: 20, label: '2× Радар Полигона', icon: 'fa-satellite-dish' },
  { day: 5,  type: 'baity',   amount: 15000,  prestige: 30,  label: '15 000 ฿', icon: 'fa-sack-dollar' },
  { day: 6,  type: 'booster', booster: 'shield', qty: 2, prestige: 25, label: '2× Щит Полигона', icon: 'fa-shield-halved' },
  { day: 7,  type: 'pack',    packId: 'rare_pack', qty: 1, prestige: 60, amount: 25000, label: 'Редкий пак + 25 000 ฿', icon: 'fa-gift', milestone: true },
  { day: 8,  type: 'baity',   amount: 35000,  prestige: 35,  label: '35 000 ฿', icon: 'fa-coins' },
  { day: 9,  type: 'booster', booster: 'radar', qty: 3, prestige: 30, label: '3× Радар Полигона', icon: 'fa-satellite-dish' },
  { day: 10, type: 'pack',    packId: 'rare_pack', qty: 1, prestige: 75, label: 'Стикерпак «Клыки и лапы»', icon: 'fa-box-open', milestone: true },
  { day: 11, type: 'baity',   amount: 60000,  prestige: 45,  label: '60 000 ฿', icon: 'fa-sack-dollar' },
  { day: 12, type: 'booster', booster: 'shield', qty: 3, prestige: 40, label: '3× Щит Полигона', icon: 'fa-shield-halved' },
  { day: 13, type: 'baity',   amount: 100000, prestige: 60,  label: '100 000 ฿', icon: 'fa-gem' },
  { day: 14, type: 'pack',    packId: 'epic_pack', qty: 1, prestige: 150, dynamicBonus: true, label: 'Эпик-пак + Динамический бонус', icon: 'fa-crown', milestone: true }
];

// Бесконечная серия дней (v9.1.1): после 14-го дня серия продолжается бесконечно с растущими наградами
export function getImperialTrackNodeForDay(rawDay) {
  const day = Math.max(1, Math.floor(Number(rawDay || 1)));
  if (day <= IMPERIAL_REWARD_TRACK.length) {
    return { ...IMPERIAL_REWARD_TRACK[day - 1], day };
  }
  const cycleIdx = Math.floor((day - 1) / 14); // 1 для дней 15-28, 2 для 29-42, ...
  const posInCycle = ((day - 1) % 14) + 1;
  const base = IMPERIAL_REWARD_TRACK[posInCycle - 1];
  const scale = 1 + cycleIdx * 0.25;
  const scaledAmount = base.amount ? Math.round((base.amount * scale) / 500) * 500 : 0;
  const scaledPrestige = Math.round(Number(base.prestige || 15) * (1 + cycleIdx * 0.15));
  let label = base.label;
  if (base.type === 'baity' && scaledAmount > 0) {
    label = `${scaledAmount.toLocaleString('ru-RU')} ฿`;
  } else if (base.type === 'pack' && scaledAmount > 0) {
    label = `Редкий пак + ${scaledAmount.toLocaleString('ru-RU')} ฿`;
  } else if (posInCycle === 14) {
    label = `Эпик-пак + Супер-бонус (День ${day})`;
  }
  return {
    ...base,
    day,
    amount: scaledAmount,
    prestige: scaledPrestige,
    label
  };
}

export function getImperialQuestRewardBaity(cfg, realInfo, streakMultiplier = 1) {
  const pool = Math.max(0, Number(realInfo?.dailyQuestPool || 0));
  const weight = Number(cfg?.weight || 0.18);
  const minFloor = Math.max(500, Math.round(Number(cfg?.rewardBaity || 1000)));
  // v9.1.2: убран искусственный потолок 5 000 000 ฿ — награда честно растёт от 24ч дохода и баланса
  const safeMult = Math.min(1.25, Math.max(1, Number(streakMultiplier || 1)));
  const raw = Math.round(pool * weight * safeMult);
  return Math.max(minFloor, raw);
}

export const LUXURY_RESALE_TAX_RATE = 0.25;
export const P2P_BANK_FEE_RATE = 0.05; // 5% комиссия Банка при P2P-сделках и 24ч Аукционе
export const TELEGRAPH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 дней (168 часов) для автоочистки Телеграфа

// Налоговый период: ровно 72 часа (259 200 000 мс) на ручную подачу декларации
export const TAX_DECLARATION_PERIOD_MS = 72 * 3600 * 1000;
export const TAX_NOTE_INSTALLMENTS_COUNT = 4; // Разбивка долговой расписки на 4 части

export const POLYGON_MIN_MINES_TIME_MS = 1800;
export const POLYGON_MIN_HACK_TIME_MS = 900;
export const POLYGON_DAILY_EARN_LIMIT = 2500000;

// -------------------------------------------------------------------------
// 1. СПРАВОЧНИКИ И КАТАЛОГИ ИМПЕРИИ
// -------------------------------------------------------------------------
export const BAITY_UNITS = [
  { threshold: 1e15, suffix: 'P₿', name: 'Петабайти' },
  { threshold: 1e12, suffix: 'T₿', name: 'Терабайти' },
  { threshold: 1e9,  suffix: 'G₿', name: 'Гигабайти' },
  { threshold: 1e6,  suffix: 'M₿', name: 'Мегабайти' },
  { threshold: 1e3,  suffix: 'K₿', name: 'Килобайти' }
];

export const DEFAULT_BUSINESS_CATALOG = [
  { id: 'chip_forge', name: 'Мастерская электроники', tier: '1. Малое предприятие', icon: 'fa-microchip', baseCost: 250, baseHourly: 18, desc: 'Пайка кремниевых плат и базовых кристаллов' },
  { id: 'traffic_guild', name: 'Сеть магазинов и сервисов', tier: '2. Розничная сеть', icon: 'fa-store', baseCost: 1400, baseHourly: 85, desc: 'Магазины у дома, кофейни и сфера услуг' },
  { id: 'crypto_manufactory', name: 'Вычислительная ферма', tier: '3. Техно-мануфактура', icon: 'fa-server', baseCost: 7500, baseHourly: 390, desc: 'Серверные стойки и промышленная обработка данных' },
  { id: 'imperial_datacenter', name: 'Империя Дата-Центров', tier: '4. Облачный узел', icon: 'fa-building-shield', baseCost: 42000, baseHourly: 1850, desc: 'Облачный хостинг, хранение данных и ИИ-кластеры' },
  { id: 'caravan_logistics', name: 'Логистика и Доставка', tier: '5. Транспортный холдинг', icon: 'fa-truck-fast', baseCost: 260000, baseHourly: 9800, desc: 'Городская доставка, фуры и экспресс-перевозки' },
  { id: 'sherman_construction_trust', name: 'Строительная компания', tier: '6. Девелопер', icon: 'fa-city', baseCost: 2200000, baseHourly: 72000, desc: 'Жилые кварталы, бизнес-центры и элитные резиденции' },
  { id: 'cyber_bank_syndicate', name: 'Коммерческий Банк', tier: '7. Финансовый холдинг', icon: 'fa-landmark', baseCost: 24000000, baseHourly: 680000, desc: 'Вклады, кредитование и межбанковский клиринг' },
  { id: 'telecom_6g', name: 'Оператор связи и Спутников', tier: '8. Телеком-гигант', icon: 'fa-satellite-dish', baseCost: 320000000, baseHourly: 7600000, desc: 'Мобильные сети, оптоволокно и спутниковый интернет' },
  { id: 'imperial_oil_extraction', name: 'Энергетика и Нефтегаз', tier: '9. Энергогигант', icon: 'fa-oil-well', baseCost: 3800000000, baseHourly: 74000000, desc: 'Добыча сырья, переработка и электростанции' },
  { id: 'orbital_energy_complex', name: 'Аэрокосмическая корпорация', tier: '10. Высшая корпорация', icon: 'fa-sun', baseCost: 45000000000, baseHourly: 720000000, desc: 'Запуски ракет, спутники и орбитальные реакторы' }
];

export const DEFAULT_SETTINGS = {
  economy: { startBalance: 50, taxPercent: 5 },
  business: { globalMultiplier: 1, maxStorageHours: 24, catalog: DEFAULT_BUSINESS_CATALOG },
  casino: { enabled: true, minesEnabled: true, miningEnabled: true, minBet: 10, maxBet: 50000, houseEdge: 6, shieldPrice: 150, radarPrice: 100, hackMinReward: 100, hackMaxReward: 500, hackConsolation: 25 },
  exchange: { ...DEFAULT_EXCHANGE_CONFIG },
  transferLimits: { ...DEFAULT_TRANSFER_LIMIT_CONFIG },
  imperialQuests: { ...DEFAULT_IMPERIAL_QUEST_CONFIG },
  shopPrices: {},
  activeEvent: null,
  appIcon: null
};

export const LUXURY_ART_CATALOG = [
  { id: 'art_eternity_triptych', category: 'art', artType: 'painting', genre: 'Императорское Наследие', title: '«Триптих Вечности» (Единственный)', author: 'Императорское Казначейство (2026)', info: 'Абсолют коллекции (3.5 T₿) • Единственный подлинник с голографической печатью Миробайта', price: 3500000000000, prestige: 3500000, image: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=800&q=80' },
  { id: 'art_chronos_fresco', category: 'art', artType: 'painting', genre: 'Императорское Наследие', title: '«Фреска Хроноса» (Золотой Зал)', author: 'Мастера Золотого Века', info: 'Монументальная фреска (250 B₿) • Бесценный символ высшего статуса коллекционера', price: 250000000000, prestige: 250000, image: 'https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=800&q=80' },
  { id: 'art_starry_imperial', category: 'art', artType: 'painting', genre: 'Императорское Наследие', title: '«Звёздная Корона Императора»', author: 'Придворная Галерея Миробайта', info: 'Полотно в раме из чистого звёздного золота (15 B₿) • Гордость закрытых собраний', price: 15000000000, prestige: 25000, image: 'https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=800&q=80' },
  { id: 'art_mona_lisa', category: 'art', artType: 'painting', genre: 'Старые мастера', title: '«Мона Лиза»', author: 'Леонардо да Винчи (1503)', info: 'Мировая оценка: ~$860 млн • Шедевр эпохи Возрождения (Public Domain)', price: 850000000, prestige: 8500, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg?width=600' },
  { id: 'art_starry_night', category: 'art', artType: 'painting', genre: 'Классический пейзаж', title: '«Звёздная ночь»', author: 'Винсент ван Гог (1889)', info: 'Мировая оценка: ~$100+ млн • Постимпрессионизм (Public Domain)', price: 120000000, prestige: 1500, image: 'https://avatars.mds.yandex.net/i?id=2cf7e042d75dfff3dffbc6b624c4117c_l-5597882-images-thumbs&n=13' },
  { id: 'art_ninth_wave', category: 'art', artType: 'painting', genre: 'Классический пейзаж', title: '«Девятый вал»', author: 'Иван Айвазовский (1850)', info: 'Бесценное достояние русской маринистики (Public Domain)', price: 95000000, prestige: 1200, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Hovhannes_Aivazovsky_-_The_Ninth_Wave_-_Google_Art_Project.jpg?width=600' },
  { id: 'art_the_scream', category: 'art', artType: 'painting', genre: 'Старые мастера', title: '«Крик»', author: 'Эдвард Мунк (1893)', info: 'Мировая оценка: ~$120 млн • Икона экспрессионизма (Public Domain)', price: 110000000, prestige: 1400, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Edvard_Munch,_1893,_The_Scream,_oil,_tempera_and_pastel_on_cardboard,_91_x_73_cm,_National_Gallery_of_Norway.jpg?width=600' },
  { id: 'art_kanagawa_wave', category: 'art', artType: 'painting', genre: 'Классический пейзаж', title: '«Большая волна в Канагаве»', author: 'Кацусика Хокусай (1831)', info: 'Знаменитая гравюра укиё-э на дереве (Public Domain)', price: 45000000, prestige: 600, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tsunami_by_hokusai_19th_century.jpg?width=600' },
  { id: 'stamp_blue_mauritius', category: 'art', artType: 'stamp', genre: 'Коллекционная марка', title: 'Марка «Голубой Маврикий» (1847)', author: 'Британская империя (1847)', info: 'Редчайшая почтовая марка Британской империи (Public Domain)', price: 25000000, prestige: 400, image: 'https://kvoss.ru/upload/0000/scale_1200.jpeg' },
  { id: 'stamp_inverted_jenny', category: 'art', artType: 'stamp', genre: 'Коллекционная марка', title: 'Марка «Перевёрнутая Дженни» (1918)', author: 'Почтовая служба США (1918)', info: 'Легендарная авиапочтовая марка США с ошибкой печати (Public Domain)', price: 18000000, prestige: 300, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/US_Airmail_inverted_Jenny_24c_1918_issue.jpg?width=500' },
  { id: 'art_pearl_earring', category: 'art', artType: 'painting', genre: 'Старые мастера', title: '«Девушка с жемчужной серёжкой»', author: 'Ян Вермеер (1665)', info: '«Северная Мона Лиза» золотого века голландской живописи (Public Domain)', price: 140000000, prestige: 1800, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/1665_Girl_with_a_Pearl_Earring.jpg?width=600' },
  { id: 'art_birth_of_venus', category: 'art', artType: 'painting', genre: 'Старые мастера', title: '«Рождение Венеры»', author: 'Сандро Боттичелли (1485)', info: 'Жемчужина флорентийского Раннего Возрождения, галерея Уффици (Public Domain)', price: 220000000, prestige: 2600, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg?width=600' },
  { id: 'art_morning_pine_forest', category: 'art', artType: 'painting', genre: 'Классический пейзаж', title: '«Утро в сосновом лесу»', author: 'Иван Шишкин, Константин Савицкий (1889)', info: 'Классический русский пейзаж Третьяковской галереи (Public Domain)', price: 32000000, prestige: 480, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Shishkin,_Ivan_-_Morning_in_a_Pine_Forest.jpg?width=600' },
  { id: 'art_wanderer_sea_of_fog', category: 'art', artType: 'painting', genre: 'Классический пейзаж', title: '«Странник над морем тумана»', author: 'Каспар Давид Фридрих (1818)', info: 'Культовый пейзаж эпохи романтизма (Public Domain)', price: 28000000, prestige: 420, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Caspar_David_Friedrich_-_Wanderer_above_the_sea_of_fog.jpg?width=600' },
  { id: 'art_last_day_pompeii', category: 'art', artType: 'painting', genre: 'Историческая картина', title: '«Последний день Помпеи»', author: 'Карл Брюллов (1833)', info: 'Монументальное историческое полотно Русского музея (Public Domain)', price: 68000000, prestige: 950, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Karl_Brullov_-_The_Last_Day_of_Pompeii_-_Google_Art_Project.jpg?width=600' },
  { id: 'art_bogatyrs', category: 'art', artType: 'painting', genre: 'Историческая картина', title: '«Богатыри»', author: 'Виктор Васнецов (1898)', info: 'Знаменитое былинное полотно о защитниках земли русской (Public Domain)', price: 54000000, prestige: 750, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Viktor_Vasnetsov_-_%D0%91%D0%BE%D0%B3%D0%B0%D1%82%D1%8B%D1%80%D0%B8_-_Google_Art_Project.jpg?width=600' },
  { id: 'art_sunflowers', category: 'art', artType: 'painting', genre: 'Натюрморт', title: '«Подсолнухи»', author: 'Винсент ван Гог (1888)', info: 'Легендарный натюрморт, символ солнечного света и гармонии (Public Domain)', price: 78000000, prestige: 1050, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Vincent_Willem_van_Gogh_127.jpg?width=600' },
  { id: 'art_still_life_pie', category: 'art', artType: 'painting', genre: 'Натюрморт', title: '«Натюрморт с ежевичным пирогом»', author: 'Виллем Клас Хеда (1631)', info: 'Эталон голландского натюрморта XVII века (Public Domain)', price: 14500000, prestige: 260, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Willem_Clasz._Heda_-_Breakfast_Table_with_Blackberry_Pie_-_Google_Art_Project.jpg?width=800' },
  { id: 'art_grand_canal_venice', category: 'art', artType: 'painting', genre: 'Архитектурная живопись', title: '«Большой канал в Венеции»', author: 'Каналетто (ок. 1730)', info: 'Изысканная венецианская ведута с дворцами и гондолами (Public Domain)', price: 39000000, prestige: 560, image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Canaletto_-_The_Entrance_to_the_Grand_Canal,_Venice_-_Google_Art_Project.jpg?width=800' }
];

export const LUXURY_JEWELRY_CATALOG = [
  { id: 'jew_gold_ring_imperial', category: 'jewelry', jewelryType: 'Золотые кольца', slot: 'avatar_badge', rarity: 'rare', primaryColor: '#e6c875', secondaryColor: '#b45309', sticker: '💍', title: 'Золотой перстень Империи 999°', subtitle: 'Золотое кольцо • Высшая проба', info: 'Массивный перстень из червонного золота с гравировкой герба Миробайт.', price: 185000, prestige: 45, image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_gold_ring_sun', category: 'jewelry', jewelryType: 'Золотые кольца', slot: 'showcase', rarity: 'common', primaryColor: '#facc15', secondaryColor: '#ca8a04', sticker: '✨', title: 'Кольцо «Солнечный Обод»', subtitle: 'Золотое кольцо • Классика', info: 'Изящное полированное кольцо из 750-й пробы золота с мягким сиянием.', price: 75000, prestige: 22, image: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_silver_ring_lunar', category: 'jewelry', jewelryType: 'Серебряные кольца', slot: 'avatar_badge', rarity: 'common', primaryColor: '#e2e8f0', secondaryColor: '#64748b', sticker: '🌙', title: 'Перстень «Лунное Серебро»', subtitle: 'Серебряное кольцо • 925 проба', info: 'Благородное стерлинговое серебро с чернением и лунным орнаментом.', price: 38000, prestige: 15, image: 'https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_silver_signet', category: 'jewelry', jewelryType: 'Серебряные кольца', slot: 'name_tag', rarity: 'rare', primaryColor: '#cbd5e1', secondaryColor: '#475569', sticker: '⚜️', title: 'Серебряная печатка Казначея', subtitle: 'Серебряное кольцо • Лимитированная серия', info: 'Фамильная серебряная печатка с вырезанным вензелем торговой гильдии.', price: 64000, prestige: 20, image: 'https://images.unsplash.com/photo-1589674781759-c21c37956a44?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_diamond_solitaire', category: 'jewelry', jewelryType: 'Бриллиантовые украшения', slot: 'avatar_badge', rarity: 'legendary', primaryColor: '#38bdf8', secondaryColor: '#e0f2fe', sticker: '💎', title: 'Кольцо с бриллиантом 5 карат', subtitle: 'Бриллиантовое украшение • Безупречная чистота', info: 'Редчайший солитёр идеальной огранки в оправе из платины.', price: 4500000, prestige: 380, image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_diamond_diadem', category: 'jewelry', jewelryType: 'Бриллиантовые украшения', slot: 'avatar_frame', rarity: 'mythic', primaryColor: '#bae6fd', secondaryColor: '#fbbf24', sticker: '👑', title: 'Бриллиантовая диадема «Северное Сияние»', subtitle: 'Бриллиантовое украшение • Королевский фонд', info: 'Парадная диадема с 128 бриллиантами, достойная первых лиц Империи.', price: 18000000, prestige: 1100, image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_necklace_emerald', category: 'jewelry', jewelryType: 'Ожерелья', slot: 'avatar_frame', rarity: 'legendary', primaryColor: '#10b981', secondaryColor: '#065f46', sticker: '💚', title: 'Изумрудное колье Императрицы', subtitle: 'Ожерелье • Колумбийские изумруды', info: 'Символ BANK OF MIROBYTE: 24 огранённых изумруда в золотой филиграни.', price: 9200000, prestige: 680, image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_necklace_pearl', category: 'jewelry', jewelryType: 'Ожерелья', slot: 'showcase', rarity: 'epic', primaryColor: '#f8fafc', secondaryColor: '#cbd5e1', sticker: '🫧', title: 'Жемчужное ожерелье «Морская Волна»', subtitle: 'Ожерелье • Натуральный морской жемчуг', info: 'Отборные жемчужины Южных морей с золотой застёжкой-карабином.', price: 1450000, prestige: 165, image: 'https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_bracelet_gold_chain', category: 'jewelry', jewelryType: 'Браслеты', slot: 'showcase', rarity: 'rare', primaryColor: '#eab308', secondaryColor: '#854d0e', sticker: '⭐', title: 'Золотой браслет «Миробайт»', subtitle: 'Браслет • Плетение Бисмарк', info: 'Тяжёлый ювелирный браслет ручного плетения из 585-й пробы.', price: 320000, prestige: 65, image: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_bracelet_sapphire', category: 'jewelry', jewelryType: 'Браслеты', slot: 'avatar_badge', rarity: 'epic', primaryColor: '#3b82f6', secondaryColor: '#1e3a8a', sticker: '💠', title: 'Сапфировый браслет-манжета', subtitle: 'Браслет • Цейлонские сапфиры', info: 'Ювелирная манжета из белого золота с дорожкой глубоких сапфиров.', price: 2100000, prestige: 220, image: 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_pendant_emerald_heart', category: 'jewelry', jewelryType: 'Кулоны', slot: 'name_tag', rarity: 'epic', primaryColor: '#34d399', secondaryColor: '#047857', sticker: '💖', title: 'Кулон «Сердце Изумруда»', subtitle: 'Кулон • Огранка «Сердце»', info: 'Крупный прозрачный изумруд в оправе с россыпью мелких алмазов.', price: 890000, prestige: 115, image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_brooch_firebird', category: 'jewelry', jewelryType: 'Броши', slot: 'name_tag', rarity: 'epic', primaryColor: '#f43f5e', secondaryColor: '#f59e0b', sticker: '🔥', title: 'Брошь «Жар-Птица» с рубинами', subtitle: 'Брошь • Ручная эмаль и рубины', info: 'Антикварная парадная брошь с бирманскими рубинами и золотыми перьями.', price: 1250000, prestige: 145, image: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_gem_alexandrite', category: 'jewelry', jewelryType: 'Драгоценные камни', slot: 'avatar_badge', rarity: 'legendary', primaryColor: '#a855f7', secondaryColor: '#10b981', sticker: '🔮', title: 'Кристалл уральского александрита', subtitle: 'Драгоценный камень • Меняет цвет', info: 'Изумрудный днём и пурпурно-рубиновый при свете свечей редчайший самоцвет.', price: 5800000, prestige: 490, image: 'https://images.unsplash.com/photo-1551751299-1b51cab2694c?auto=format&fit=crop&w=800&q=80' },
  { id: 'jew_gem_fire_opal', category: 'jewelry', jewelryType: 'Драгоценные камни', slot: 'showcase', rarity: 'rare', primaryColor: '#f97316', secondaryColor: '#dc2626', sticker: '☄️', title: 'Благородный опал «Огонь Империи»', subtitle: 'Полудрагоценный камень • Огненный перелив', info: 'Коллекционный австралийский опал с яркой игрой янтарных и алых искр.', price: 420000, prestige: 75, image: 'https://images.unsplash.com/photo-1583937443566-6fe1a1c6e400?auto=format&fit=crop&w=800&q=80' }
];

export const LUXURY_GARAGE_CATALOG = [
  // Бюджетные автомобили
  { id: 'car_lada_granta_miro', category: 'garage', carClass: 'budget', year: 2024, title: 'Lada Granta Miro Edition', subtitle: 'Бюджетный седан • 2024 г.', info: 'Надёжный и доступный первый автомобиль для начинающего гражданина Империи', price: 45000, prestige: 8, image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_hyundai_solaris', category: 'garage', carClass: 'budget', year: 2022, title: 'Hyundai Solaris Classic', subtitle: 'Бюджетный седан • 2022 г.', info: 'Экономичный расход, мягкая подвеска и низкая стоимость обслуживания', price: 95000, prestige: 14, image: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_kia_rio_urban', category: 'garage', carClass: 'budget', year: 2023, title: 'Kia Rio Urban Line', subtitle: 'Бюджетный хэтчбек • 2023 г.', info: 'Практичный компактный автомобиль с современным салоном и мультимедиа', price: 125000, prestige: 18, image: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=800&q=80' },
  // Городские автомобили
  { id: 'car_vw_polo_city', category: 'garage', carClass: 'city', year: 2023, title: 'Volkswagen Polo City', subtitle: 'Городской лифтбек • 2023 г.', info: 'Чёткая управляемость, немецкая эргономика и комфорт в плотном трафике', price: 180000, prestige: 24, image: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_skoda_octavia', category: 'garage', carClass: 'city', year: 2024, title: 'Skoda Octavia Comfort', subtitle: 'Городской семейный класс • 2024 г.', info: 'Просторный салон, огромный багажник и турбированный двигатель', price: 320000, prestige: 36, image: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_toyota_corolla_hybrid', category: 'garage', carClass: 'city', year: 2025, title: 'Toyota Corolla Hybrid', subtitle: 'Городской гибрид • 2025 г.', info: 'Тихая гибридная установка и легендарная японская надёжность', price: 480000, prestige: 48, image: 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=800&q=80' },
  // Бизнес-класс
  { id: 'car_toyota_camry_exec', category: 'garage', carClass: 'business', year: 2025, title: 'Toyota Camry Executive', subtitle: 'Бизнес-класс • 2025 г.', info: 'Классика деловых поездок, кожаный салон и плавный ход', price: 950000, prestige: 75, image: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_bmw_530i_imperial', category: 'garage', carClass: 'business', year: 2025, title: 'BMW 530i Imperial Line', subtitle: 'Бизнес-класс • 2025 г.', info: 'Динамичный бизнес-седан с интеллектуальным приводом и цифровой панелью', price: 1850000, prestige: 95, image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_mercedes_e_class', category: 'garage', carClass: 'business', year: 2026, title: 'Mercedes-Benz E-Class Avantgarde', subtitle: 'Бизнес-класс • 2026 г.', info: 'Безупречная шумоизоляция, пневмоподвеска и премиальная акустика', price: 2400000, prestige: 105, image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=800&q=80' },
  // Спортивные автомобили
  { id: 'car_ford_mustang_gt', category: 'garage', carClass: 'sport', year: 2024, title: 'Ford Mustang GT Fastback', subtitle: 'Спортивное купе V8 • 2024 г.', info: 'Классический американский маслкар с атмосферным 5.0 V8', price: 3200000, prestige: 110, image: 'https://images.unsplash.com/photo-1584345604476-8ec5e12e42dd?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_bmw_m4_comp', category: 'garage', carClass: 'sport', year: 2025, title: 'BMW M4 Competition', subtitle: 'Спортивное купе 510 л.с. • 2025 г.', info: 'Гоночная настройка шасси, карбоновая крыша и разгон до 100 за 3.5 сек', price: 4500000, prestige: 115, image: 'https://images.unsplash.com/photo-1617531653332-bd46c24f2068?auto=format&fit=crop&w=800&q=80' },
  // Премиальные, гиперкары и спецтехника (сохранены все существующие ID!)
  { id: 'car_porshe_911_gt3', category: 'garage', carClass: 'sport', year: 2025, title: 'Porshe 911 GT3 MiroRS', subtitle: 'Трековый спорткар • 2025 г.', info: 'Атмосферный оппозитный мотор и безупречная аэродинамика', price: 6000000, prestige: 120, image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_merkur_gwagon_800', category: 'garage', carClass: 'premium', year: 2025, title: 'Merkur G-Wagon 800 Brabus-M', subtitle: 'Бронированный внедорожник • 2025 г.', info: 'Кортежный внедорожник высших казначеев и бояр', price: 8500000, prestige: 150, image: 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_aurus_senat', category: 'garage', carClass: 'premium', year: 2026, title: 'Aurus Senat Imperial Limo', subtitle: 'Бронированный лимузин Казначейства • 2026 г.', info: 'Правительственный представительский седан высшей защиты', price: 12000000, prestige: 200, image: 'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_royal_royce_phantom', category: 'garage', carClass: 'premium', year: 2026, title: 'Royal-Royce MiroPhantom', subtitle: 'Представительский люкс • 2026 г.', info: 'Ручная сборка, звёздное небо в салоне и абсолютная тишина', price: 15000000, prestige: 250, image: 'https://images.unsplash.com/photo-1631295868223-63265b40d9e4?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_lambo_revuelto', category: 'garage', carClass: 'premium', year: 2025, title: 'Miroborghini Revuelto Cyber-V12', subtitle: 'Гибридный гиперкар 1015 л.с. • 2025 г.', info: 'Футуристический клиновидный кузов и мощь 12 цилиндров', price: 28000000, prestige: 420, image: 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_mirogatti_shiron', category: 'garage', carClass: 'premium', year: 2025, title: 'MiroGatti Shiron Pur', subtitle: 'Гиперкар 1500 л.с. • 2025 г.', info: 'Карбоновый монокок и предельная скорость Империи', price: 35000000, prestige: 500, image: 'https://images.unsplash.com/photo-1544636331-e26879cd4d9b?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_jesko_absolut', category: 'garage', carClass: 'premium', year: 2026, title: 'Koenigsegg Jesko Absolut Miro', subtitle: 'Рекордсмен скорости 530 км/ч • 2026 г.', info: 'Шведско-имперский шедевр гиперстроения', price: 65000000, prestige: 900, image: 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=800&q=80' },
  { id: 'car_imperial_convoy', category: 'garage', carClass: 'premium', year: 2026, title: 'Кортеж «Императорский Эскорт» (3 авто)', subtitle: 'Полный правительственный кортеж • 2026 г.', info: 'Флагманский лимузин и два бронированных внедорожника спецсвязи', price: 110000000, prestige: 1600, image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80' },
  { id: 'jet_mirostream_g700', category: 'garage', carClass: 'premium', year: 2026, title: 'MiroStream G700 VIP', subtitle: 'Частный бизнес-джет • 2026 г.', info: 'Межконтинентальный лайнер для дипломатических визитов', price: 250000000, prestige: 3000, image: 'https://images.unsplash.com/photo-1540962351504-03099e0a754b?auto=format&fit=crop&w=800&q=80' },
  { id: 'yacht_emerald_super', category: 'garage', carClass: 'premium', year: 2026, title: 'Океанская суперъяхта «Эмеральд»', subtitle: '115-метровая мега-яхта • 2026 г.', info: 'Вертолётная площадка, бассейн и золотая отделка палуб', price: 500000000, prestige: 6000, image: 'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?auto=format&fit=crop&w=800&q=80' },
  { id: 'ship_nuclear_icebreaker', category: 'garage', carClass: 'premium', year: 2026, title: 'Атомный Ледокол «Арктика-Миробайт»', subtitle: 'Атомный флагман Северного пути • 2026 г.', info: 'Двухреакторный исполин, прокладывающий торговые пути сквозь льды', price: 1200000000, prestige: 15000, image: 'https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=800&q=80' },
  { id: 'ship_orbital_cruiser', category: 'garage', carClass: 'premium', year: 2026, title: 'Орбитальный Крейсер «Император»', subtitle: 'Частный стратолайнер • 2026 г.', info: 'Сверхзвуковой лайнер с панорамной палубой на границе космоса (25 B₿)', price: 25000000000, prestige: 120000, image: 'https://images.unsplash.com/photo-1540962351504-03099e0a754b?auto=format&fit=crop&w=800&q=80' },
  { id: 'ship_quantum_dreadnought', category: 'garage', carClass: 'premium', year: 2026, title: 'Квантовый Дредноут Миробайта', subtitle: 'Межпланетный флагман • 2026 г.', info: 'Флагман с фотонным приводом и личным ангаром для всего автопарка (400 B₿)', price: 400000000000, prestige: 950000, image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80' },
  { id: 'ship_star_ark', category: 'garage', carClass: 'premium', year: 2026, title: 'Звёздный Ковчег «Нова-Прайм»', subtitle: 'Автономный корабль-город • 2026 г.', info: 'Вершина инженерного могущества флота BANK OF MIROBYTE (5 T₿)', price: 5000000000000, prestige: 8000000, image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80' }
];

export const REAL_ESTATE_CATALOG = [
  // 4 стартовых объекта недвижимости (v6.0.0)
  { id: 're_starter_studio', category: 'realestate', propertyType: 'Стартовое жильё', title: 'Студия в Старом Квартале', subtitle: 'Компактная студия для первой аренды', info: 'Доступный вход в рынок недвижимости с быстрым запуском аренды и 5 уровнями улучшений', price: 25000, prepMinutes: 2, hourlyRatePct: 0.50, prestige: 5, image: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80' },
  { id: 're_starter_flat', category: 'realestate', propertyType: 'Городская квартира', title: 'Квартира у Монетного Двора', subtitle: 'Светлая двухкомнатная квартира в центре', info: 'Стабильный спрос арендаторов рядом с деловыми кварталами Империи', price: 120000, prepMinutes: 3, hourlyRatePct: 0.55, prestige: 15, image: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80' },
  { id: 're_starter_townhouse', category: 'realestate', propertyType: 'Таунхаус', title: 'Таунхаус «Зелёный Бульвар»', subtitle: 'Двухэтажный дом с патио и парковкой', info: 'Престижное семейное жильё в тихом парковом районе столицы', price: 450000, prepMinutes: 4, hourlyRatePct: 0.60, prestige: 35, image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=800&q=80' },
  { id: 're_starter_office', category: 'realestate', propertyType: 'Коммерческий лофт', title: 'Деловой Лофт «Казначейский»', subtitle: 'Офисное пространство для гильдий и студий', info: 'Коммерческая недвижимость с высокой ликвидностью и потенциалом реконструкции', price: 1200000, prepMinutes: 5, hourlyRatePct: 0.65, prestige: 55, image: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80' },
  // 13 существующих объектов (ID сохранены на 100%, шкала доходности обновлена к v6.0.0)
  { id: 're_sherman_penthouse', category: 'realestate', title: 'Пентхаус в «Башне Шерманстрой»', subtitle: 'Панорамный 85-й этаж в деловом центре', info: 'Собственный лифт, зимний сад и вертолётная площадка на крыше', price: 15000000, prepMinutes: 10, hourlyRatePct: 0.80, prestige: 300, image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80' },
  { id: 're_imperial_mansion', category: 'realestate', title: 'Особняк на Императорской Рублёвке', subtitle: 'Резиденция с парком, колоннами и бункером', info: 'Закрытое боярское поместье с мраморными залами', price: 75000000, prepMinutes: 20, hourlyRatePct: 0.90, prestige: 1200, image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80' },
  { id: 're_mirobyte_plaza', category: 'realestate', title: 'ТРК «Миробайт Плаза»', subtitle: 'Крупнейший торгово-развлекательный молл', info: 'Сотни бутиков, атриум из золотого стекла и поток арендаторов', price: 400000000, prepMinutes: 30, hourlyRatePct: 1.00, prestige: 5500, image: 'https://images.unsplash.com/photo-1519567241046-7f570eee3ce6?auto=format&fit=crop&w=800&q=80' },
  { id: 're_emerald_palace_hotel', category: 'realestate', title: 'Гранд-Отель «Изумрудный Дворец» 5★', subtitle: 'Курортный комплекс для бояр и дипломатов', info: 'Президентские люксы и королевские приёмы на берегу залива', price: 2000000000, prepMinutes: 45, hourlyRatePct: 1.10, prestige: 25000, image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80' },
  { id: 're_golden_lagoon_island', category: 'realestate', title: 'Частный Архипелаг «Золотая Лагуна»', subtitle: 'Тропические острова с мариной для суперъяхт', info: 'Суверенная курортная зона с частным аэродромом', price: 12000000000, prepMinutes: 60, hourlyRatePct: 1.20, prestige: 140000, image: 'https://images.unsplash.com/photo-1559128010-7c1ad6e1b6a5?auto=format&fit=crop&w=800&q=80' },
  { id: 're_country_residence_birch', category: 'realestate', propertyType: 'Загородная резиденция', title: 'Загородная Резиденция «Берёзовый Бор»', subtitle: 'Эко-резиденция у озера с конюшней', info: 'Уютная загородная усадьба с частным пирсом и термальным комплексом', price: 2500000, prepMinutes: 5, hourlyRatePct: 0.70, prestige: 80, image: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=800&q=80' },
  { id: 're_modern_villa_azure', category: 'realestate', propertyType: 'Современная вилла', title: 'Современная Вилла «Лазурный Горизонт»', subtitle: 'Панорамное стекло и инфинити-бассейн', info: 'Архитектурный хай-тек на утёсе с умным домом и винным погребом', price: 6500000, prepMinutes: 8, hourlyRatePct: 0.75, prestige: 180, image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=80' },
  { id: 're_historic_estate_knyaz', category: 'realestate', propertyType: 'Историческая усадьба', title: 'Историческая Усадьба «Княжеские Пруды»', subtitle: 'Дворянское поместье XVIII века с парком', info: 'Отреставрированный ансамль с каскадом прудов, оранжереей и библиотекой', price: 38000000, prepMinutes: 15, hourlyRatePct: 0.85, prestige: 680, image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80' },
  { id: 're_emerald_land_domain', category: 'realestate', propertyType: 'Земельное владение', title: 'Крупное Земельное Владение «Изумрудная Долина»', subtitle: '1 200 гектаров лесов, виноградников и угодий', info: 'Природный заповедник с агрохозяйством и частным вертодромом', price: 185000000, prepMinutes: 25, hourlyRatePct: 0.95, prestige: 2900, image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80' },
  { id: 're_grand_imperial_palace', category: 'realestate', propertyType: 'Дворец', title: 'Зимний Дворец «Золотой Собор»', subtitle: 'Мраморная колоннада, бальные залы и сад', info: 'Величественный дворец с позолоченными куполами для приёмов высшего света', price: 950000000, prepMinutes: 40, hourlyRatePct: 1.05, prestige: 13500, image: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80' },
  { id: 're_alpine_chateau_crown', category: 'realestate', propertyType: 'Особняк', title: 'Альпийский Особняк «Корона Вершин»', subtitle: 'Горная крепость-шале с частным подъёмником', info: 'Эксклюзивное поместье на высоте 2 400 м с панорамным куполом', price: 4500000000, prepMinutes: 55, hourlyRatePct: 1.15, prestige: 58000, image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80' },
  { id: 're_futuristic_arcology', category: 'realestate', propertyType: 'Эксклюзивный объект', title: 'Архитектурный Купол «Нео-Эдем Аркология»', subtitle: 'Автономный вертикальный город-сад будущего', info: 'Уникальный архитектурный шедевр с замкнутой экосистемой и небоскрёбными садами', price: 28000000000, prepMinutes: 75, hourlyRatePct: 1.30, prestige: 340000, image: 'https://images.unsplash.com/photo-1479839672679-a46483c0e7c8?auto=format&fit=crop&w=800&q=80' },
  { id: 're_imperial_tower_hq', category: 'realestate', propertyType: 'Эксклюзивный объект', title: 'Небоскрёб-Штаб «Империал Тауэр» (120 эт.)', subtitle: 'Главная финансовая цитадель столицы', info: 'Штаб-квартира крупнейших корпораций и синдикатов Империи', price: 60000000000, prepMinutes: 90, hourlyRatePct: 1.45, prestige: 700000, image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80' }
];

export const COSMIC_EMPIRE_CATALOG = [
  { id: 'cos_leo_relay_sat', category: 'cosmos', tier: 1, tierLabel: 'Начальный объект', title: 'Орбитальный Спутник-Реле «Миробайт-1»', subtitle: 'Низкая орбита • Макс. отдача баз: 8.97%/ч', info: 'Доступный старт в космосе! Постройте внутри модули Добычи, Науки и Энергии (1–5 ур.) с поэтапным строительством.', price: 1500000, maxHourlyRatePct: 7.80, prestige: 60, image: 'https://images.unsplash.com/photo-1446776858070-70c3d5ed6758?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_orbital_lab', category: 'cosmos', tier: 2, tierLabel: 'Развитая станция', title: 'Орбитальная Станция «Заря-Орбита»', subtitle: 'Научно-промышленный модуль • Макс. отдача баз: 7.82%/ч', info: 'Орбитальная платформа с солнечными батареями и исследовательскими отсеками (1–5 ур.).', price: 18000000, maxHourlyRatePct: 6.80, prestige: 420, image: 'https://images.unsplash.com/photo-1454789548928-9efd52dc4031?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_lunar_outpost', category: 'cosmos', tier: 3, tierLabel: 'Лунный форпост', title: 'Лунный Форпост «Тихо-Альфа»', subtitle: 'Купольная станция на Луне • Макс. отдача баз: 6.67%/ч', info: 'Первая постоянная колония на спутнике с добычей гелия-3 и поэтапной модернизацией.', price: 180000000, maxHourlyRatePct: 5.80, prestige: 3200, image: 'https://images.unsplash.com/photo-1532693322450-2cb5c511067d?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_mars_colony', category: 'cosmos', tier: 4, tierLabel: 'Межпланетный комплекс', title: 'Марсианский Комплекс «Арес-Прайм»', subtitle: 'Купольный город на Марсе • Макс. отдача баз: 5.63%/ч', info: 'Крупный межпланетный промышленный узел с переработкой руды и автономной энергетикой.', price: 2500000000, maxHourlyRatePct: 4.90, prestige: 28000, image: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_jupiter_station', category: 'cosmos', tier: 5, tierLabel: 'Крупная база', title: 'Орбитальная Верфь «Ганимед-Док»', subtitle: 'Верфь на орбите Юпитера • Макс. отдача баз: 4.71%/ч', info: 'Тяжёлые доки для межпланетных кораблей и сбора дейтерия из атмосферы гиганта.', price: 25000000000, maxHourlyRatePct: 4.10, prestige: 75000, image: 'https://images.unsplash.com/photo-1462332420958-a05d1e002413?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_vostok_spaceport', category: 'cosmos', tier: 6, tierLabel: 'Мега-космопорт', title: 'Орбитальный Космопорт «Восток-Миробайт»', subtitle: 'Межпланетный терминал • Макс. отдача баз: 3.91%/ч', info: 'Сама локация даёт 0 ฿/ч. Постройте внутри Добычу сырья, Лабораторию и Энергоблок (1–5 ур.)!', price: 150000000000, maxHourlyRatePct: 3.40, prestige: 150000, image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_selena_moonbase', category: 'cosmos', title: 'Лунный Сектор «Селена-1»', subtitle: 'Кратерная территория на Луне • Макс. отдача баз: 3.22%/ч', info: 'Сам участок даёт 0 ฿/ч. Раскачивайте 3 типа лунных баз до 5 уровня (налог Межпланетной Кассы 6–12%)!', price: 500000000000, maxHourlyRatePct: 2.80, prestige: 500000, image: 'https://images.unsplash.com/photo-1522030299830-16b8d3d049fe?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_psyche_gold_asteroid', category: 'cosmos', title: 'Рудный Астероид «Психея-16»', subtitle: 'Цельнометаллический астероид • Макс. отдача баз: 2.64%/ч', info: 'Без буровых баз доход 0 ฿/ч. Требует поэтапного возведения шахт и энергоблоков (1–5 ур.)!', price: 1800000000000, maxHourlyRatePct: 2.30, prestige: 1800000, image: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_terraformed_eden', category: 'cosmos', title: 'Экзопланета «Новый Эдем»', subtitle: 'Суверенная планета • Макс. отдача баз: 2.13%/ч', info: 'Обратная прогрессия: триллионная стоимость требует долгой прокачки планетарных баз (1–5 ур.)!', price: 7500000000000, maxHourlyRatePct: 1.85, prestige: 7500000, image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_dyson_sphere', category: 'cosmos', title: 'Кольцо-Сфера Дайсона «Гелиос-Прайм»', subtitle: 'Мегаструктура вокруг звезды • Макс. отдача баз: 1.72%/ч', info: 'Высшая астроинженерия. Доход генерируют только прокачанные коллекторы и энергоблоки (1–5 ур.)!', price: 35000000000000, maxHourlyRatePct: 1.50, prestige: 35000000, image: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_imperial_star_system', category: 'cosmos', title: 'Звёздная Система «Императорский Престол»', subtitle: 'Созвездие из 7 планет • Макс. отдача баз: 1.44%/ч', info: 'Абсолютный эндгейм для мульти-триллионеров (150 T₿). Поэтапная раскачка 15 уровней баз!', price: 150000000000000, maxHourlyRatePct: 1.25, prestige: 150000000, image: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_galactic_citadel', category: 'cosmos', title: 'Галактическая Цитадель «Миробайт-Альфа»', subtitle: 'Столица звёздного сектора • Макс. отдача баз: 1.21%/ч', info: 'Мегацитадель вокруг сверхмассивного маяка для главных титанов эпохи (500 T₿)!', price: 500000000000000, maxHourlyRatePct: 1.05, prestige: 500000000, image: 'https://images.unsplash.com/photo-1462332420958-a05d1e002413?auto=format&fit=crop&w=800&q=80' },
  { id: 'cos_supercluster_throne', category: 'cosmos', title: 'Трон Сверхскопления Галактик', subtitle: 'Владение Бесконечности • Макс. отдача баз: 1.03%/ч', info: 'Символ абсолютного господства над целым скоплением галактик (1.5 Q₿)!', price: 1500000000000000, maxHourlyRatePct: 0.90, prestige: 1500000000, image: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=800&q=80' }
];

export const COSMIC_BASE_TYPES = [
  { key: 'mining', name: '⛏️ База добычи сырья', icon: 'fa-bore-hole', costShare: 0.12, yieldShare: 0.35, desc: 'Глубинные лазерные шахты и экстракторы редких изотопов' },
  { key: 'research', name: '🔬 Исследовательская станция', icon: 'fa-flask-vial', costShare: 0.15, yieldShare: 0.35, desc: 'Квантовые лаборатории и синтез сверхпроводников' },
  { key: 'power', name: '⚡ Термоядерный энергоблок', icon: 'fa-atom', costShare: 0.18, yieldShare: 0.30, desc: 'Гелиевые реакторы, питающие всю инфраструктуру сектора' }
];

export const SPACE_MINING_CATALOG = [
  { id: 'probe_alpha', title: '1. Малый Разведывательный Зонд «Гефест»', durationMinutes: 5, cost: 2500, minReturnPct: 25, maxReturnPct: 35, icon: 'fa-satellite', desc: 'Быстрый 5-минутный вылет к метеоритам (+25..35%)' },
  { id: 'corvette_beta', title: '2. Орбитальный Буровой Корвет «Психея»', durationMinutes: 15, cost: 50000, minReturnPct: 35, maxReturnPct: 50, icon: 'fa-shuttle-space', desc: 'Глубокое лазерное бурение золотоносных жил (+35..50%)' },
  { id: 'harvester_omega', title: '3. Планетарный Рудо-Комбайн «Титан»', durationMinutes: 30, cost: 1000000, minReturnPct: 45, maxReturnPct: 65, icon: 'fa-meteor', desc: 'Масштабная 30-минутная экспедиция (+45..65%)' }
];

export const BANKNOTES_CONFIG = [
  { value: 1, titleRu: 'ОДИН БАЙТИ', titleEn: 'ONE BAITY', motif: 'Bausherman & Строительный мотив', description: 'Символизирует фундамент и развитие инфраструктуры', icon: 'fa-house-shield' },
  { value: 5, titleRu: 'ПЯТЬ БАЙТИ', titleEn: 'FIVE BAITY', motif: 'Классический Фасад Банка с Колоннами', description: 'Олицетворяет надежность Центрального Казначейства', icon: 'fa-building-columns' },
  { value: 10, titleRu: 'ДЕСЯТЬ БАЙТИ', titleEn: 'TEN BAITY', motif: 'Портрет девочки с косичками в поле', description: 'Символ природы и юного поколения государства', icon: 'fa-wheat-awn' },
  { value: 25, titleRu: 'ДВАДЦАТЬ ПЯТЬ БАЙТИ', titleEn: 'TWENTY FIVE BAITY', motif: 'Юноша в джинсовой куртке на фоне банкнот', description: 'Энергия, созидание и экономическая активность', icon: 'fa-user-graduate' },
  { value: 50, titleRu: 'ПЯТЬДЕСЯТ БАЙТИ', titleEn: 'FIFTY BAITY', motif: 'Девушка в очках среди цветочного луга', description: 'Символ науки, процветания и знаний', icon: 'fa-glasses' },
  { value: 100, titleRu: 'СТО БАЙТИ', titleEn: 'ONE HUNDRED BAITY', motif: 'Молодой человек в очках и свитере', description: 'Интеллектуальный потенциал и цифровая эпоха Миробайт', icon: 'fa-laptop-code' },
  { value: 250, titleRu: 'ДВЕСТИ ПЯТЬДЕСЯТ БАЙТИ', titleEn: 'TWO HUNDRED FIFTY BAITY', motif: 'Благородная девушка на фоне гор', description: 'Величие, стойкость и национальное достояние Банка', icon: 'fa-mountain-sun' },
  { value: 1000, titleRu: 'ТЫСЯЧА БАЙТИ', titleEn: 'ONE THOUSAND BAITY', motif: 'Мастер в папахе & Шерманстрой', description: 'Высший номинал. Государственная мощь и стройки', icon: 'fa-hammer' }
];

export const DEFAULT_MARKET_ASSETS = {
  SHRM: { id: 'SHRM', name: 'Акции «Шерманстрой»', desc: 'Имперский строительный синдикат Миробайта', icon: 'fa-hammer', price: 120, prevPrice: 116, minMeanPrice: 120, meanPrice: 120, totalSharesBought: 0, liquidityDepth: 30000, dividendHourlyPct: 0.10, dailyPct: 5, weeklyPct: 15, history: [112, 114, 117, 115, 118, 121, 119, 122, 120, 117, 116, 120] },
  TLGR: { id: 'TLGR', name: 'Телеграфъ Миробайт', desc: 'Государственная сеть депеш и дальней связи', icon: 'fa-paper-plane', price: 85, prevPrice: 82, minMeanPrice: 85, meanPrice: 85, totalSharesBought: 0, liquidityDepth: 35000, dividendHourlyPct: 0.11, dailyPct: 5, weeklyPct: 18, history: [78, 80, 81, 83, 82, 85, 87, 84, 86, 83, 82, 85] },
  MGLD: { id: 'MGLD', name: 'Золотой Резерв Mirobyte', desc: 'Золотой эталон Королевского Казначейства', icon: 'fa-coins', price: 250, prevPrice: 246, minMeanPrice: 250, meanPrice: 250, totalSharesBought: 0, liquidityDepth: 25000, dividendHourlyPct: 0.08, dailyPct: 5, weeklyPct: 12, history: [238, 240, 244, 242, 247, 251, 249, 253, 248, 245, 246, 250] },
  MINT: { id: 'MINT', name: 'Императорский Монетный Двор', desc: 'Чеканка монеты и выпуск ассигнаций Байти', icon: 'fa-stamp', price: 180, prevPrice: 175, minMeanPrice: 180, meanPrice: 180, totalSharesBought: 0, liquidityDepth: 28000, dividendHourlyPct: 0.09, dailyPct: 5, weeklyPct: 14, history: [168, 170, 174, 172, 177, 181, 179, 183, 178, 176, 175, 180] },
  FLOT: { id: 'FLOT', name: 'Боярский Торговый Флот', desc: 'Караваны, морские фактории и оптовые поставки', icon: 'fa-anchor', price: 95, prevPrice: 97, minMeanPrice: 95, meanPrice: 95, totalSharesBought: 0, liquidityDepth: 32000, dividendHourlyPct: 0.12, dailyPct: 5, weeklyPct: 20, history: [88, 91, 93, 90, 94, 98, 96, 99, 95, 96, 97, 95] },
  MRSV: { id: 'MRSV', name: 'Корпорация «МироСвязь»', desc: 'Голубая фишка • Спутниковая 6G-связь и квантовые магистрали', icon: 'fa-satellite-dish', price: 5000, prevPrice: 4920, minMeanPrice: 5000, meanPrice: 5000, totalSharesBought: 0, liquidityDepth: 22000, dividendHourlyPct: 0.07, dailyPct: 6, weeklyPct: 18, history: [4780, 4850, 4910, 4880, 4950, 5040, 4990, 5080, 5020, 4960, 4920, 5000] },
  CHZL: { id: 'CHZL', name: '«Чёрное Золото» Империи', desc: 'Голубая фишка • Глубоководная нефтедобыча и сырьевой экспорт', icon: 'fa-oil-well', price: 25000, prevPrice: 24650, minMeanPrice: 25000, meanPrice: 25000, totalSharesBought: 0, liquidityDepth: 18000, dividendHourlyPct: 0.06, dailyPct: 6, weeklyPct: 16, history: [23900, 24200, 24600, 24400, 24800, 25300, 25050, 25400, 24950, 24700, 24650, 25000] },
  HELI: { id: 'HELI', name: 'Комплекс «Гелиос»', desc: 'Высшая голубая фишка • Орбитальная термоядерная энергетика', icon: 'fa-sun', price: 100000, prevPrice: 98500, minMeanPrice: 100000, meanPrice: 100000, totalSharesBought: 0, liquidityDepth: 15000, dividendHourlyPct: 0.05, dailyPct: 7, weeklyPct: 22, history: [95000, 96500, 98000, 97200, 99100, 101500, 100200, 102000, 99800, 99000, 98500, 100000] }
};

export const PRIVILEGE_FRAMES_CATALOG = [
  { id: 'autumn_gold', name: 'Осеннее золото 🍁', price: 380000, cssClass: 'avatar-frame-autumn_gold', badgeEmoji: '🍁', desc: 'Сезонная янтарно-золотая обводка с кленовым листом 🍁' },
  { id: 'royal_crown_badge', name: 'Королевский Венец 👑', price: 950, cssClass: 'avatar-frame-royal_crown_badge', badgeEmoji: '👑', desc: 'Сияющая императорская обводка с золотой короной 👑' },
  { id: 'emerald_gem_badge', name: 'Изумрудный Кристалл 💎', price: 620, cssClass: 'avatar-frame-emerald_gem_badge', badgeEmoji: '💎', desc: 'Изумрудное неоновое свечение с кристаллом 💎' },
  { id: 'imperial_gold', name: 'Золотая Корона Империи', price: 250, cssClass: 'avatar-frame-imperial_gold', badgeEmoji: '', desc: 'Сияющая золотая обводка аватара на карте и в Рейтинге' },
  { id: 'emerald_crown', name: 'Изумрудный Венец Казны', price: 180, cssClass: 'avatar-frame-emerald_crown', badgeEmoji: '', desc: 'Благородное изумрудное свечение вокруг портрета' },
  { id: 'ruby_fire', name: 'Багряный Рубин Боярина', price: 320, cssClass: 'avatar-frame-ruby_fire', badgeEmoji: '', desc: 'Яркая рубиновая печать могущества и богатства' },
  { id: 'diamond_boyar', name: 'Алмазное Сияние Севера', price: 500, cssClass: 'avatar-frame-diamond_boyar', badgeEmoji: '', desc: 'Кристальная голубая обводка высшего сословия' },
  { id: 'amethyst_tsar', name: 'Аметистовая Печать Царя', price: 750, cssClass: 'avatar-frame-amethyst_tsar', badgeEmoji: '', desc: 'Редчайшая пурпурная королевская рамка' },
  { id: 'dragon_emerald', name: 'Изумрудный Дракон 🐉', price: 1500000, cssClass: 'avatar-frame-dragon_emerald', badgeEmoji: '🐉', desc: 'Мифическая нефритово-золотая аура с печатью Дракона 🐉' },
  { id: 'planetary_lord', name: 'Планетарный Властелин 🪐', price: 25000000, cssClass: 'avatar-frame-planetary_lord', badgeEmoji: '🪐', desc: 'Орбитальное сапфирово-неоновое кольцо с Сатурном 🪐' },
  { id: 'galactic_emperor', name: 'Галактический Император 🌌', price: 500000000, cssClass: 'avatar-frame-galactic_emperor', badgeEmoji: '🌌', desc: 'Высшая межзвёздная коронация для владельцев звёздных систем 🌌' }
];

export const PRIVILEGE_TITLES_CATALOG = [
  { id: 'title_merchant1', title: 'Почётный Купец I Гильдии', price: 120, icon: 'fa-scale-balanced' },
  { id: 'title_boyar', title: 'Знатный Боярин Миробайта', price: 300, icon: 'fa-chess-king' },
  { id: 'title_goldkeeper', title: 'Хранитель Злата и Ассигнаций', price: 450, icon: 'fa-vault' },
  { id: 'title_magnate', title: 'Биржевой Магнат Империи', price: 650, icon: 'fa-chart-line' },
  { id: 'title_grandduke', title: 'Великий Князь Палат Миробайта', price: 1200, icon: 'fa-crown' },
  { id: 'title_re_tycoon', title: 'Магнат Имперской Недвижимости', price: 5000000, icon: 'fa-city' },
  { id: 'title_orbit_commander', title: 'Верховный Командор Орбиты', price: 100000000, icon: 'fa-shuttle-space' },
  { id: 'title_star_sovereign', title: 'Властелин Планет и Созвездий', price: 5000000000, icon: 'fa-globe' }
];

export const BUILTIN_PAID_CARDS_CATALOG = [
  { id: 'builtin_ruby', name: 'Имперский Рубин', theme: 'ruby', price: 200, desc: 'Багряный бархатный фон с золотым тиснением' },
  { id: 'builtin_sapphire', name: 'Королевский Сапфир', theme: 'sapphire', price: 220, desc: 'Глубокий сапфировый стиль морских факторий' },
  { id: 'builtin_obsidian', name: 'Обсидиановое Золото', theme: 'obsidian', price: 350, desc: 'Чёрный монолит с золотой гравировкой Резерва' },
  { id: 'builtin_cyber', name: 'Неоновый Миробайт', theme: 'cyber', price: 400, desc: 'Футуристический имперский кибер-стиль' }
];

export const CARD_THEMES = {
  emerald: 'bg-gradient-to-br from-[#0e3124] via-[#081f16] to-[#040d09]',
  ruby: 'bg-gradient-to-br from-[#4a0e17] via-[#24060b] to-[#120205]',
  sapphire: 'bg-gradient-to-br from-[#0c2340] via-[#051124] to-[#020812]',
  obsidian: 'bg-gradient-to-br from-[#1c1917] via-[#0c0a09] to-[#000000]',
  cyber: 'bg-gradient-to-br from-[#1e1b4b] via-[#0f172a] to-[#06202a]'
};

export const OLD_RUS_DICTIONARY = [
  { reg: /\bпривет\b/gi, rep: 'челом бью да здравия желаю' },
  { reg: /\bздравствуй(те)?\b/gi, rep: 'многая лета вам, бояре' },
  { reg: /\bспасибо\b/gi, rep: 'поклон земной да благодарность великая' },
  { reg: /\bпожалуйста\b/gi, rep: 'не сочти за труд, мил человек' },
  { reg: /\bденьги\b/gi, rep: 'злато-серебро казначейское (Байти ฿)' },
  { reg: /\bденег\b/gi, rep: 'казны златой (Байти ฿)' },
  { reg: /\bперевод\b/gi, rep: 'жалованье златое' },
  { reg: /\bпереведи\b/gi, rep: 'отсыпь из казны своей' },
  { reg: /\bскинь\b/gi, rep: 'жалуй в казну мою' },
  { reg: /\bотправь\b/gi, rep: 'пошли с гонцом верным' },
  { reg: /\bдолг\b/gi, rep: 'заём купеческий по чести' },
  { reg: /\bверни\b/gi, rep: 'возверни по совести боярской' },
  { reg: /\bкупить\b/gi, rep: 'приобрести на торжище' },
  { reg: /\bпродать\b/gi, rep: 'уступить за злато доброе' }
];

// -------------------------------------------------------------------------
// 2. БАЗОВЫЕ УТИЛИТЫ И ФОРМАТИРОВАНИЕ ВАЛЮТЫ (฿, K₿, M₿, G₿, T₿, P₿)
// -------------------------------------------------------------------------
export function normalizeLogin(value) {
  return String(value || '').trim().toLowerCase();
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[ch]));
}

export function sanitizeImageUrl(url, fallback = '') {
  const value = String(url ?? '').trim();
  if (!value || /[\u0000-\u001F\u007F"'<>]/.test(value)) return fallback;

  if (/^https:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      if (parsed.protocol === 'https:' && parsed.hostname) return value;
    } catch (_) {}
    return fallback;
  }

  if (/^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(value)) {
    const payload = value.slice(value.indexOf(',') + 1);
    if (payload && /^[a-z0-9+/=\r\n]+$/i.test(payload)) return value;
    return fallback;
  }

  if (/^data:image\/svg\+xml;utf8,/i.test(value)) {
    const lower = value.toLowerCase();
    if (!/script|onload|onerror|javascript\s*:|foreignobject|<\s*script/i.test(lower)) return value;
  }

  return fallback;
}

export function escapeJsAttr(value) {
  const escaped = String(value ?? '').replace(/[\\'\n\r\u2028\u2029<>&\u0000-\u001F]/g, ch => {
    const replacements = {
      '\\': '\\\\',
      "'": "\\'",
      '\n': '\\n',
      '\r': '\\r',
      '\u2028': '\\u2028',
      '\u2029': '\\u2029',
      '<': '\\x3c',
      '>': '\\x3e',
      '&': '\\x26'
    };
    return replacements[ch] || `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`;
  });
  return escapeHtml(escaped);
}

export function sanitizeFaIcon(iconClass, fallback = 'fa-cube') {
  const value = String(iconClass ?? '').trim();
  return /^fa-[a-z0-9-]+$/i.test(value) ? value : fallback;
}

export function parseStrictPositiveInt(raw, min = 1, max = 1000000000000000) {
  const value = String(raw ?? '').trim();
  if (!/^\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= min && number <= max ? number : null;
}

export function validPositiveAmount(value, max = 1000000000000000) {
  return Number.isSafeInteger(value) && value > 0 && value <= max;
}

// Глубокая очистка объекта от undefined перед записью в Firebase Realtime Database
export function cleanFirebaseObject(obj) {
  if (obj === undefined) return null;
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => cleanFirebaseObject(item)).filter(item => item !== undefined);
  }
  const cleaned = {};
  Object.keys(obj).forEach(key => {
    const val = obj[key];
    if (val !== undefined) {
      cleaned[key] = cleanFirebaseObject(val);
    }
  });
  return cleaned;
}

export function formatBaity(value, options = {}, autoConvertPref = false) {
  const num = Number(value || 0);
  if (!Number.isFinite(num)) return '0 ฿';
  const sign = num < 0 ? '-' : (options.showPlus && num > 0 ? '+' : '');
  const abs = Math.abs(num);
  const useShort = options.forceShort !== undefined ? options.forceShort : autoConvertPref;

  if (useShort && abs >= 1000) {
    for (const u of BAITY_UNITS) {
      if (abs >= u.threshold) {
        const scaled = abs / u.threshold;
        const formatted = scaled >= 100 ? scaled.toFixed(1) : scaled.toFixed(2);
        return `${sign}${formatted.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')} ${u.suffix}`;
      }
    }
  }
  if (options.decimals !== undefined && abs < 1000) {
    return `${sign}${abs.toFixed(options.decimals)} ฿`;
  }
  return `${sign}${Math.round(abs).toLocaleString('ru-RU')} ฿`;
}

export function formatDurationHuman(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = String(Math.floor((totalSec % 86400) / 3600));
  const m = String(Math.floor((totalSec % 3600) / 60));
  const s = totalSec % 60;
  if (d > 0) return `${d}д ${h}ч ${m}м`;
  if (Number(h) > 0) return `${h}ч ${m}м`;
  if (Number(m) > 0) return `${m} мин`;
  return `${s} сек`;
}

export function formatCountdownHMS(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const s = String(totalSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function getAvatarFrameClass(frameId) {
  const f = PRIVILEGE_FRAMES_CATALOG.find(item => item.id === frameId);
  return f ? f.cssClass : 'avatar-frame-default';
}

export function getAvatarFrameCornerEmoji(frameId) {
  const f = PRIVILEGE_FRAMES_CATALOG.find(item => item.id === frameId);
  return (f && f.badgeEmoji) ? f.badgeEmoji : '';
}

export function generateRoyalArtSvgDataUrl(preset, title) {
  const icons = { crown: '👑', chalice: '🏆', scroll: '📜', sword: '⚔️', gem: '💎', chest: '🧰' };
  const emoji = icons[preset] || '👑';
  const cleanTitle = String(title || 'Реликвия').slice(0, 22).replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><rect width="320" height="200" rx="18" fill="#071f16" stroke="#e6c875" stroke-width="4"/><circle cx="160" cy="85" r="42" fill="#05110c" stroke="#ffd700" stroke-width="2"/><text x="160" y="102" font-size="42" text-anchor="middle">${emoji}</text><text x="160" y="165" font-family="Cinzel, serif" font-size="14" font-weight="bold" fill="#e6c875" text-anchor="middle">${cleanTitle}</text></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

// -------------------------------------------------------------------------
// 3. МАТЕМАТИКА ЦЕН МАГАЗИНА, ПРОМЫСЛОВ, НЕДВИЖИМОСТИ И КОСМОСА
// -------------------------------------------------------------------------
export function getDynamicShopPrice(settingsObj, itemId, defaultPrice, category = null) {
  const overrides = settingsObj?.shopPrices || {};
  const base = (overrides[itemId] !== undefined && overrides[itemId] !== null && !isNaN(Number(overrides[itemId])))
    ? Math.max(0, Math.round(Number(overrides[itemId])))
    : Math.round(Number(defaultPrice || 0));

  const ev = settingsObj?.activeEvent;
  if (ev && ev.active) {
    if (ev.type === 'art_boom' && category === 'art') return Math.max(1, Math.round(base * 0.80));
    if (ev.type === 'garage_expo' && category === 'garage') return Math.max(1, Math.round(base * 0.85));
  }
  return base;
}

export function getRawSavedShopPrice(settingsObj, itemId, defaultPrice) {
  const overrides = settingsObj?.shopPrices || {};
  if (overrides[itemId] !== undefined && overrides[itemId] !== null && !isNaN(Number(overrides[itemId]))) {
    return Math.max(0, Math.round(Number(overrides[itemId])));
  }
  return Math.round(Number(defaultPrice || 0));
}

export function mergeBusinessCatalogWithDefaults(savedCatalog) {
  if (!Array.isArray(savedCatalog) || savedCatalog.length === 0) {
    return JSON.parse(JSON.stringify(DEFAULT_BUSINESS_CATALOG));
  }
  const byId = {};
  savedCatalog.forEach(item => { if (item && item.id) byId[item.id] = item; });
  return DEFAULT_BUSINESS_CATALOG.map((def, idx) => {
    const saved = byId[def.id] || savedCatalog[idx];
    if (!saved) return { ...def };
    return { ...def, id: def.id, name: def.name, desc: def.desc, tier: def.tier, icon: def.icon, baseCost: def.baseCost, baseHourly: def.baseHourly };
  });
}

export function getBusinessUpgradeCost(bizConfig, currentLevel) {
  const lvl = Math.max(0, Number(currentLevel || 0));
  if (lvl === 0) return Math.round(Number(bizConfig.baseCost || 250));
  return Math.round(Number(bizConfig.baseCost || 250) * Math.pow(1.22, lvl));
}

export function calculateTotalBusinessInvestment(bizConfig, currentLevel) {
  const lvl = Math.max(0, Number(currentLevel || 0));
  let sum = 0;
  for (let i = 0; i < lvl; i++) sum += getBusinessUpgradeCost(bizConfig, i);
  return sum;
}

export function getBusinessHourlyIncome(bizConfig, level, conditionPercent = 100, settingsObj = null, bizData = null) {
  const lvl = Math.max(0, Number(level || 0));
  if (lvl <= 0) return 0;
  if (bizData && bizData.burnedOut) return 0;
  let mult = Number(settingsObj?.business?.globalMultiplier || 1);
  const ev = settingsObj?.activeEvent;
  if (ev && ev.active && ev.type === 'gold_rush') mult *= 1.5;

  // Ветка развития (если выбрана; для старых бизнесов без branches = 1.0)
  const branchEval = bizData && Array.isArray(bizData.branches) && bizData.branches.length > 0
    ? evaluateBusinessBranches(bizConfig.id, bizData.branches)
    : null;
  if (branchEval && branchEval.isBurnedOut) return 0;
  const branchMult = branchEval ? branchEval.incomeMult : 1.0;

  const baseCost = Math.max(100, Number(bizConfig.baseCost || 250));
  const baseHourly = Math.max(1, Number(bizConfig.baseHourly || 18));
  // v11.2.0: более сдержанная кривая (до 1М -> 1Млрд -> 1Трлн нужно осмысленно качать ветки и уровни)
  const targetMaxHourly = bizConfig.id === 'chip_forge' ? baseCost * 2.6 : (bizConfig.secret ? baseCost * 1.15 : baseCost * 1.45);
  let rawHourly = baseHourly;
  if (lvl > 1) {
    const progress = (lvl - 1) / (MAX_BUSINESS_LEVEL - 1);
    rawHourly = baseHourly + (targetMaxHourly - baseHourly) * Math.pow(progress, 1.48);
  }
  const wearMultiplier = Number(conditionPercent ?? 100) < 50 ? 0.55 : 1.0;
  return Math.max(1, Math.round(rawHourly * mult * wearMultiplier * branchMult));
}

export function computeEffectiveSlotCondition(bData, nowMs) {
  if (bData && bData.burnedOut) return 0;
  const baseCond = (bData && bData.condition !== undefined && bData.condition !== null) ? Number(bData.condition) : 100;
  const refTime = Math.max(Number(bData?.lastCollected || 0), Number(bData?.lastServicedMs || 0)) || nowMs;
  const elapsedHours = Math.max(0, (nowMs - refTime) / 3600000);
  const lvl = Math.max(1, Number(bData?.level || 1));
  const branchEval = (bData && Array.isArray(bData.branches) && bData.branches.length > 0)
    ? evaluateBusinessBranches(bData.typeId || '', bData.branches)
    : null;
  const wearMult = branchEval ? branchEval.wearMult : 1.0;
  // На старших уровнях износ растёт постепенно быстрее (без лишних записей в БД — чистый расчёт от времени)
  const levelWearScale = 1 + (lvl - 1) * 0.045;
  const timeDecay = Math.min(35, Math.floor(elapsedHours * 0.45 * levelWearScale * wearMult));
  return Math.max(0, Math.min(100, Math.round(baseCond - timeDecay)));
}

export function getSlotMaintenanceCost(bizConfig, level, currentCondition, settingsObj = null, bizData = null) {
  const wearMissing = Math.max(0, 100 - Number(currentCondition ?? 100));
  if (wearMissing <= 0) return 0;
  const nominalHourly = getBusinessHourlyIncome(bizConfig, level, 100, settingsObj, bizData);
  return Math.max(10, Math.round(nominalHourly * 0.52 * (wearMissing / 20)));
}

export function getBusinessUpgradeDurationMs(currentLevel, bizData = null) {
  const lvl = Math.max(1, Number(currentLevel || 1));
  const branchEval = (bizData && Array.isArray(bizData.branches) && bizData.branches.length > 0)
    ? evaluateBusinessBranches(bizData.typeId || '', bizData.branches)
    : null;
  const timeMult = branchEval ? branchEval.timeMult : 1.0;
  return Math.min(24 * 3600 * 1000, Math.round(BASE_UPGRADE_DURATION_MS * Math.pow(1.48, lvl - 1) * timeMult));
}

export function getUserBusinessSlotsEntries(userObj, settingsObj = null) {
  if (!userObj || !userObj.businesses || typeof userObj.businesses !== 'object') return [];
  const catalog = [...mergeBusinessCatalogWithDefaults(settingsObj?.business?.catalog), ...getDecodedSecretBusinesses(settingsObj)];
  const entries = [];
  Object.entries(userObj.businesses).forEach(([slotKey, bData]) => {
    if (!bData || Number(bData.level || 0) < 1) return;
    const typeId = bData.typeId || slotKey;
    const cfg = catalog.find(c => c.id === typeId);
    if (cfg) entries.push({ slotKey, typeId, cfg, data: bData });
  });
  return entries;
}

export function countUserOwnedAssetById(userObj, itemId) {
  if (!userObj) return 0;
  const inv = Array.isArray(userObj.inventory) ? userObj.inventory : [];
  return inv.filter(x => x && x.id === itemId).length;
}

// -------------------------------------------------------------------------
// 4. ГАРАЖ (ИЗНОС И ТО АВТОМОБИЛЕЙ)
// -------------------------------------------------------------------------
export function getCarCurrentCondition(carItem, nowDeviceMs = Date.now()) {
  if (!carItem) return 100;
  const baseCond = (carItem.condition !== undefined && carItem.condition !== null) ? Number(carItem.condition) : 100;
  const lastSrv = Number(carItem.lastServicedMs || nowDeviceMs);
  const elapsedHours = Math.max(0, (nowDeviceMs - lastSrv) / 3600000);
  const wearLoss = Math.floor(elapsedHours * 1.2);
  return Math.max(0, Math.min(100, Math.round(baseCond - wearLoss)));
}

export function getCarServiceCost(carItem, settingsObj = null, nowDeviceMs = Date.now()) {
  const cond = getCarCurrentCondition(carItem, nowDeviceMs);
  const missing = Math.max(0, 100 - cond);
  if (missing <= 0) return 0;
  const basePrice = getDynamicShopPrice(settingsObj, carItem.id, carItem.price || 6000000, 'garage');
  return Math.max(500, Math.round(basePrice * 0.002 * missing));
}

// -------------------------------------------------------------------------
// 5. НОВАЯ СИСТЕМА НАЛОГОВ (РУЧНАЯ ДЕКЛАРАЦИЯ РАЗ В 72 ЧАСА + РАСПИСКА)
// -------------------------------------------------------------------------
export function calculateUserDailyTaxBill(userObj, settingsObj = null) {
  if (!userObj) return { totalTax: 0, bizTax: 0, reTax: 0, garageRent: 0, carCount: 0 };
  const slots = getUserBusinessSlotsEntries(userObj, settingsObj);
  let bizTax = 0;
  slots.forEach(({ cfg, data }) => {
    const lvl = Number(data.level || 1);
    const hr = getBusinessHourlyIncome(cfg, lvl, 100, settingsObj);
    bizTax += Math.round(hr * 0.65);
  });

  let reTax = 0;
  if (userObj.realEstate && typeof userObj.realEstate === 'object') {
    const nowTaxMs = Date.now();
    REAL_ESTATE_CATALOG.forEach(cfg => {
      const rData = userObj.realEstate[cfg.id];
      const cnt = Number(rData?.count || 0);
      if (cnt > 0) {
        const effLvl = getRealEstateEffectiveLevel(rData, nowTaxMs);
        const unitVal = getRealEstateUnitValuation(cfg, effLvl, settingsObj);
        reTax += Math.round(unitVal * cnt * REAL_ESTATE_DAILY_TAX_RATE);
      }
    });
  }

  const inv = Array.isArray(userObj.inventory) ? userObj.inventory : [];
  const cars = inv.filter(x => x && x.category === 'garage');
  let garageRent = 0;
  cars.forEach(c => {
    const p = getDynamicShopPrice(settingsObj, c.id, c.price || 6000000, 'garage');
    garageRent += Math.max(2500, Math.round(p * 0.004));
  });

  const totalTax = bizTax + reTax + garageRent;
  return { totalTax, bizTax, reTax, garageRent, carCount: cars.length };
}

/**
 * Расчёт состояния Налоговой Декларации (72-часовой цикл):
 * - Налоги накапливаются плавно от суточной ставки (dailyTaxBill.totalTax) в течение 72 часов.
 * - Если прошло > 72 часов (timeLeftMs === 0) и накопленный налог > 0, но расписка не оформлена —
 *   включается заморозка доходов (isOverdueFrozen = true).
 * - Если игрок нажал «Выписать долговую расписку» — долг переносится в расписку (разбивается на 4 части),
 *   таймер 72ч перезапускается, а бизнесы сразу РАЗМОРАЖИВАЮТСЯ!
 */
export function calculateUserTaxDeclaration(userObj, loansMap = {}, settingsObj = null, nowMs = Date.now(), isDemoMode = false) {
  const dailyBill = calculateUserDailyTaxBill(userObj, settingsObj);
  if (!userObj || isDemoMode) {
    return {
      dailyBill,
      cycleStartMs: nowMs,
      elapsedMs: 0,
      timeLeftMs: TAX_DECLARATION_PERIOD_MS,
      accumulatedTax: 0,
      full72hTaxEstimate: dailyBill.totalTax * 3,
      isOverdue72h: false,
      isIncomeFrozen: false,
      activeTaxPromissoryNotes: [],
      otherActiveLoans: []
    };
  }

  const uLow = normalizeLogin(userObj.username);
  const allUserLoans = Object.values(loansMap || {}).filter(
    l => l && l.status === 'active' && normalizeLogin(l.borrower) === uLow
  );

  // Долговые расписки с рассрочкой (отсрочкой на 72ч), которые НЕ замораживают доход, пока не просрочены
  const activeTaxPromissoryNotes = allUserLoans.filter(l => l.isInstallmentTaxNote === true);
  // Старые/штрафные расписки без рассрочки
  const otherActiveLoans = allUserLoans.filter(l => !l.isInstallmentTaxNote);

  const cycleStartMs = Number(userObj.taxCycleStartMs || userObj.lastTaxBillMs || nowMs);
  const elapsedMs = Math.max(0, nowMs - cycleStartMs);
  const timeLeftMs = Math.max(0, TAX_DECLARATION_PERIOD_MS - elapsedMs);

  // Налог копится пропорционально прошедшим часам (максимум за 72ч = 3 суток, далее ждёт оплаты)
  const cappedElapsedHours = Math.min(72, elapsedMs / 3600000);
  const hourlyTaxRate = dailyBill.totalTax / 24;
  const accumulatedTax = dailyBill.totalTax > 0
    ? Math.max(1, Math.round(hourlyTaxRate * Math.max(0.1, cappedElapsedHours)))
    : 0;

  const isOverdue72h = dailyBill.totalTax > 0 && elapsedMs >= TAX_DECLARATION_PERIOD_MS;

  // Проверяем, не просрочена ли сама выписанная ранее долговая расписка (72ч на выплату частей)
  const hasExpiredPromissoryNote = activeTaxPromissoryNotes.some(
    note => note.dueAtMs && nowMs > Number(note.dueAtMs)
  );

  // Доходы замораживаются ТОЛЬКО если:
  // 1) Прошло 72 часа, налог > 0, и игрок ещё не оплатил декларацию и не выписал расписку
  // 2) Или истёк 72-часовой срок самой выписанной расписки
  const isIncomeFrozen = isOverdue72h || hasExpiredPromissoryNote;

  return {
    dailyBill,
    cycleStartMs,
    elapsedMs,
    timeLeftMs,
    accumulatedTax,
    full72hTaxEstimate: dailyBill.totalTax * 3,
    isOverdue72h,
    hasExpiredPromissoryNote,
    isIncomeFrozen,
    activeTaxPromissoryNotes,
    otherActiveLoans
  };
}

// -------------------------------------------------------------------------
// 6. РАСЧЁТ ВЫРУЧКИ ПРОМЫСЛОВ, НЕДВИЖИМОСТИ И КОСМО-БАЗ
// -------------------------------------------------------------------------
export function calculateUserPendingBusinessRevenue(userObj, loansMap = {}, settingsObj = null, nowMs = Date.now(), isDemoMode = false) {
  const slots = getUserBusinessSlotsEntries(userObj, settingsObj);
  const taxDecl = calculateUserTaxDeclaration(userObj, loansMap, settingsObj, nowMs, isDemoMode);
  const isFrozenByDebt = taxDecl.isIncomeFrozen;

  if (slots.length === 0) {
    return { totalRaw: 0, totalHourly: 0, perSlot: {}, ownedCount: 0, isFrozenByDebt, taxDecl };
  }

  const maxMs = Number(settingsObj?.business?.maxStorageHours || 24) * 3600 * 1000;
  let totalRaw = 0, totalHourly = 0;
  const perSlot = {};

  slots.forEach(({ slotKey, cfg, data }) => {
    const lvl = Number(data.level || 1);
    const condition = computeEffectiveSlotCondition(data, nowMs);
    const isWornOut = condition < 50;
    const isBurnedOut = Boolean(data.burnedOut);
    const hourly = (isFrozenByDebt || isBurnedOut) ? 0 : getBusinessHourlyIncome(cfg, lvl, condition, settingsObj, data);
    const nominalHourly = isBurnedOut ? 0 : getBusinessHourlyIncome(cfg, lvl, 100, settingsObj, data);
    totalHourly += hourly;

    const lastCol = Number(data.lastCollected || nowMs);
    const elapsedMs = Math.max(0, Math.min(maxMs, nowMs - lastCol));
    const earned = isFrozenByDebt ? 0 : (hourly / 3600000) * elapsedMs;
    const fillPct = isFrozenByDebt ? 0 : Math.min(100, (elapsedMs / maxMs) * 100);
    const upgStart = Number(data.upgradeStartedAt || 0), upgEnd = Number(data.upgradeEndsAt || 0);
    const isUpgrading = upgEnd > nowMs;
    const upgLeftMs = isUpgrading ? Math.max(0, upgEnd - nowMs) : 0;
    const upgTotalMs = (upgEnd > upgStart && upgStart > 0) ? (upgEnd - upgStart) : getBusinessUpgradeDurationMs(lvl);
    const upgPct = isUpgrading ? Math.min(100, Math.max(0, ((nowMs - upgStart) / Math.max(1, upgTotalMs)) * 100)) : 0;
    const repairCost = isBurnedOut ? 0 : getSlotMaintenanceCost(cfg, lvl, condition, settingsObj, data);

    perSlot[slotKey] = {
      earned, hourly, nominalHourly, condition, isWornOut, isBurnedOut, repairCost,
      fillPct, elapsedMs, isFull: elapsedMs >= maxMs, isUpgrading, upgLeftMs, upgPct
    };
    totalRaw += earned;
  });

  return { totalRaw, totalHourly, perSlot, ownedCount: slots.length, isFrozenByDebt, taxDecl };
}

export function getRealEstateEffectiveLevel(rData, nowMs = Date.now()) {
  if (!rData || typeof rData !== 'object') return 0;
  const baseLvl = Math.max(0, Math.min(MAX_REAL_ESTATE_UPGRADE_LEVEL, Math.floor(Number(rData.upgradeLevel || 0))));
  const targetLvl = Math.max(baseLvl, Math.min(MAX_REAL_ESTATE_UPGRADE_LEVEL, Math.floor(Number(rData.upgradeTargetLevel || baseLvl))));
  const endsAt = Number(rData.upgradeEndsAt || 0);
  if (targetLvl > baseLvl && endsAt > 0 && nowMs >= endsAt) return targetLvl;
  return baseLvl;
}

export function getRealEstateYieldMultiplier(level = 0) {
  const lvl = Math.max(0, Math.min(MAX_REAL_ESTATE_UPGRADE_LEVEL, Math.floor(Number(level || 0))));
  let mult = 1;
  for (let i = 0; i < lvl; i++) {
    mult += Number(REAL_ESTATE_UPGRADE_LEVELS[i]?.yieldBonus || 0);
  }
  return Math.round(mult * 10000) / 10000;
}

export function getRealEstateCumulativeCostShare(level = 0) {
  const lvl = Math.max(0, Math.min(MAX_REAL_ESTATE_UPGRADE_LEVEL, Math.floor(Number(level || 0))));
  let share = 0;
  for (let i = 0; i < lvl; i++) {
    share += Number(REAL_ESTATE_UPGRADE_LEVELS[i]?.costShare || 0);
  }
  return Math.round(share * 10000) / 10000;
}

export function getRealEstateUpgradeCost(cfg, currentLevel = 0, count = 1, settingsObj = null) {
  const nextLvl = Math.floor(Number(currentLevel || 0)) + 1;
  if (!cfg || nextLvl < 1 || nextLvl > MAX_REAL_ESTATE_UPGRADE_LEVEL) return 0;
  const upgCfg = REAL_ESTATE_UPGRADE_LEVELS[nextLvl - 1];
  const dynPrice = getDynamicShopPrice(settingsObj, cfg.id, cfg.price, 'realestate');
  const units = Math.max(1, Math.floor(Number(count || 1)));
  return Math.max(1000, Math.round(dynPrice * units * Number(upgCfg.costShare || 0.18)));
}

export function getRealEstateUpgradeDurationMs(currentLevel = 0) {
  const nextLvl = Math.floor(Number(currentLevel || 0)) + 1;
  if (nextLvl < 1 || nextLvl > MAX_REAL_ESTATE_UPGRADE_LEVEL) return 0;
  const upgCfg = REAL_ESTATE_UPGRADE_LEVELS[nextLvl - 1];
  return Math.max(1, Number(upgCfg?.durationMin || 15)) * 60 * 1000;
}

export function getRealEstateUnitValuation(cfg, level = 0, settingsObj = null) {
  if (!cfg) return 0;
  const dynPrice = getDynamicShopPrice(settingsObj, cfg.id, cfg.price, 'realestate');
  const investedShare = getRealEstateCumulativeCostShare(level);
  return Math.round(dynPrice * (1 + investedShare));
}

export function calculateUserRealEstateRent(userObj, settingsObj = null, nowMs = Date.now(), isFrozenByTax = false) {
  if (!userObj || !userObj.realEstate || typeof userObj.realEstate !== 'object') {
    return { totalPending: 0, totalHourly: 0, perItem: {}, totalValuation: 0 };
  }
  const maxMs = 24 * 3600 * 1000;
  let totalPending = 0, totalHourly = 0, totalValuation = 0;
  const perItem = {};

  REAL_ESTATE_CATALOG.forEach(cfg => {
    const rData = userObj.realEstate[cfg.id];
    const count = Number(rData?.count || 0);
    if (count <= 0) return;
    const dynPrice = getDynamicShopPrice(settingsObj, cfg.id, cfg.price, 'realestate');
    const baseLevel = Math.max(0, Math.min(MAX_REAL_ESTATE_UPGRADE_LEVEL, Math.floor(Number(rData.upgradeLevel || 0))));
    const effectiveLevel = getRealEstateEffectiveLevel(rData, nowMs);
    const upgEndsAt = Number(rData.upgradeEndsAt || 0);
    const isUpgrading = upgEndsAt > nowMs && Number(rData.upgradeTargetLevel || baseLevel) > baseLevel;
    const upgLeftMs = isUpgrading ? Math.max(0, upgEndsAt - nowMs) : 0;

    const unitValuation = getRealEstateUnitValuation(cfg, effectiveLevel, settingsObj);
    totalValuation += unitValuation * count;

    const prepEndsAt = Number(rData.prepEndsAt || 0);
    const status = rData.status || 'idle';
    const baseRatePct = Number(cfg.hourlyRatePct || 0.70);
    const effMult = getRealEstateYieldMultiplier(effectiveLevel);
    const baseMult = getRealEstateYieldMultiplier(baseLevel);
    const rawHourly = Math.round(dynPrice * count * (baseRatePct / 100) * effMult);
    const baseRawHourly = Math.round(dynPrice * count * (baseRatePct / 100) * baseMult);
    const hourly = isFrozenByTax ? 0 : rawHourly;

    const nextUpgradeCost = effectiveLevel < MAX_REAL_ESTATE_UPGRADE_LEVEL
      ? getRealEstateUpgradeCost(cfg, effectiveLevel, count, settingsObj)
      : 0;
    const nextUpgradeDurationMs = effectiveLevel < MAX_REAL_ESTATE_UPGRADE_LEVEL
      ? getRealEstateUpgradeDurationMs(effectiveLevel)
      : 0;
    const nextUpgradeMeta = effectiveLevel < MAX_REAL_ESTATE_UPGRADE_LEVEL
      ? REAL_ESTATE_UPGRADE_LEVELS[effectiveLevel]
      : null;

    if (status === 'active') {
      if (nowMs < prepEndsAt) {
        perItem[cfg.id] = {
          count, state: 'preparing', leftMs: Math.max(0, prepEndsAt - nowMs),
          earned: 0, hourly, fillPct: 0,
          upgradeLevel: effectiveLevel, yieldMultiplier: effMult, unitValuation,
          isUpgrading, upgLeftMs, nextUpgradeCost, nextUpgradeDurationMs, nextUpgradeMeta
        };
      } else {
        totalHourly += hourly;
        const startPoint = Math.max(Number(rData.lastCollected || 0), prepEndsAt);
        const totalElapsedMs = Math.max(0, Math.min(maxMs, nowMs - startPoint));
        let earned = 0;
        if (!isFrozenByTax && totalElapsedMs > 0) {
          // Если улучшение завершилось во время офлайна, честно считаем оба отрезка в пределах 24ч капа
          if (effectiveLevel > baseLevel && upgEndsAt > startPoint && upgEndsAt <= nowMs) {
            const capEndMs = startPoint + totalElapsedMs;
            const beforeMs = Math.max(0, Math.min(upgEndsAt, capEndMs) - startPoint);
            const afterMs = Math.max(0, capEndMs - Math.min(upgEndsAt, capEndMs));
            earned = (baseRawHourly / 3600000) * beforeMs + (rawHourly / 3600000) * afterMs;
          } else {
            earned = (rawHourly / 3600000) * totalElapsedMs;
          }
        }
        const fillPct = isFrozenByTax ? 0 : Math.min(100, (totalElapsedMs / maxMs) * 100);
        totalPending += earned;
        perItem[cfg.id] = {
          count, state: 'renting', leftMs: 0, earned, hourly, fillPct, isFull: totalElapsedMs >= maxMs,
          upgradeLevel: effectiveLevel, yieldMultiplier: effMult, unitValuation,
          isUpgrading, upgLeftMs, nextUpgradeCost, nextUpgradeDurationMs, nextUpgradeMeta
        };
      }
    } else {
      perItem[cfg.id] = {
        count, state: 'idle', leftMs: 0, earned: 0, hourly, fillPct: 0,
        upgradeLevel: effectiveLevel, yieldMultiplier: effMult, unitValuation,
        isUpgrading, upgLeftMs, nextUpgradeCost, nextUpgradeDurationMs, nextUpgradeMeta
      };
    }
  });
  return { totalPending, totalHourly, perItem, totalValuation };
}

export function getCosmicBaseUpgradeCost(cosCfg, baseTypeCfg, currentLevel, settingsObj = null) {
  const locPrice = getDynamicShopPrice(settingsObj, cosCfg.id, cosCfg.price, 'cosmos');
  const lvl = Math.max(0, Number(currentLevel || 0));
  return Math.max(1000, Math.round(locPrice * baseTypeCfg.costShare * Math.pow(1.45, lvl)));
}

export function getCosmicTierIndex(cosCfg) {
  if (!cosCfg) return 1;
  if (cosCfg.tier) return Number(cosCfg.tier);
  const idx = COSMIC_EMPIRE_CATALOG.findIndex(c => c.id === cosCfg.id);
  return idx >= 0 ? idx + 1 : 6;
}

export function getCosmicBaseUpgradeDurationMs(cosCfg, baseTypeCfg, currentLevel) {
  const lvl = Math.max(0, Math.min(4, Number(currentLevel || 0)));
  const tier = getCosmicTierIndex(cosCfg);
  const baseMinutes = 2 * Math.pow(1.45, Math.max(0, tier - 1));
  const levelMultiplier = Math.pow(2.05, lvl);
  const typeFactor = baseTypeCfg?.key === 'power' ? 1.15 : (baseTypeCfg?.key === 'research' ? 1.05 : 1.0);
  const minutes = Math.min(480, Math.max(2, Math.round(baseMinutes * levelMultiplier * typeFactor)));
  return minutes * 60 * 1000;
}

export function getCosmicLocationHourlyYield(cosCfg, basesObj, ownedCount = 1, settingsObj = null) {
  if (!cosCfg || !basesObj || ownedCount <= 0) return 0;
  const locPrice = getDynamicShopPrice(settingsObj, cosCfg.id, cosCfg.price, 'cosmos');
  const maxHourlyAtFull15 = locPrice * ((cosCfg.maxHourlyRatePct || 1.0) / 100);
  let hourlySingle = 0;

  COSMIC_BASE_TYPES.forEach(bt => {
    const lvl = Math.min(5, Math.max(0, Number(basesObj[bt.key] || 0)));
    if (lvl > 0) {
      hourlySingle += maxHourlyAtFull15 * bt.yieldShare * Math.pow(lvl / 5, 0.92);
    }
  });
  const minAll = Math.min(Number(basesObj.mining || 0), Number(basesObj.research || 0), Number(basesObj.power || 0));
  const synergyBonus = minAll > 0 ? (1 + minAll * 0.03) : 1;
  return Math.round(hourlySingle * synergyBonus * ownedCount);
}

export function getCosmicLocationHourlyUpkeep(cosCfg, basesObj, ownedCount = 1, settingsObj = null) {
  const gross = getCosmicLocationHourlyYield(cosCfg, basesObj, ownedCount, settingsObj);
  if (gross <= 0) return 0;
  const totalLevels = Number(basesObj?.mining || 0) + Number(basesObj?.research || 0) + Number(basesObj?.power || 0);
  const upkeepShare = Math.min(0.24, 0.12 + (totalLevels / 15) * 0.12);
  return Math.round(gross * upkeepShare);
}

export function getCosmicInterplanetaryTaxRate(totalGrossHourly = 0) {
  if (totalGrossHourly >= 1000000000) return 12;
  if (totalGrossHourly >= 50000000) return 10;
  if (totalGrossHourly >= 1000000) return 8;
  return 6;
}

export function calculateUserCosmicRent(userObj, settingsObj = null, nowMs = Date.now()) {
  if (!userObj) return { totalPending: 0, totalGrossPending: 0, totalUpkeepPending: 0, totalTaxPending: 0, taxRatePct: 6, totalHourly: 0, totalGrossHourly: 0, totalUpkeepHourly: 0, perItem: {}, totalValuation: 0 };
  const maxMs = 24 * 3600 * 1000;
  let totalGrossPending = 0, totalUpkeepPending = 0, totalGrossHourly = 0, totalUpkeepHourly = 0, totalValuation = 0;
  const perItem = {};

  COSMIC_EMPIRE_CATALOG.forEach(cfg => {
    const count = countUserOwnedAssetById(userObj, cfg.id);
    if (count <= 0) return;
    const dynPrice = getDynamicShopPrice(settingsObj, cfg.id, cfg.price, 'cosmos');
    totalValuation += dynPrice * count;

    const basesObj = userObj.cosmicBases?.[cfg.id] || { mining: 0, research: 0, power: 0 };
    const totalBaseLevels = Number(basesObj.mining || 0) + Number(basesObj.research || 0) + Number(basesObj.power || 0);
    const grossHourly = getCosmicLocationHourlyYield(cfg, basesObj, count, settingsObj);
    const upkeepHourly = getCosmicLocationHourlyUpkeep(cfg, basesObj, count, settingsObj);
    const hourly = Math.max(0, grossHourly - upkeepHourly);
    totalGrossHourly += grossHourly;
    totalUpkeepHourly += upkeepHourly;

    const lastCol = Number(basesObj.lastCollected || userObj.cosmicRentLastCollected?.[cfg.id] || nowMs);
    const elapsedMs = Math.max(0, Math.min(maxMs, nowMs - lastCol));
    const grossEarned = grossHourly > 0 ? (grossHourly / 3600000) * elapsedMs : 0;
    const upkeepEarned = upkeepHourly > 0 ? (upkeepHourly / 3600000) * elapsedMs : 0;
    const earned = Math.max(0, grossEarned - upkeepEarned);
    const fillPct = grossHourly > 0 ? Math.min(100, (elapsedMs / maxMs) * 100) : 0;
    totalGrossPending += grossEarned;
    totalUpkeepPending += upkeepEarned;
    perItem[cfg.id] = { count, earned, grossEarned, upkeepEarned, hourly, grossHourly, upkeepHourly, fillPct, totalBaseLevels, basesObj, isFull: elapsedMs >= maxMs };
  });

  const taxRatePct = getCosmicInterplanetaryTaxRate(totalGrossHourly);
  const netBeforeTax = Math.max(0, totalGrossPending - totalUpkeepPending);
  const totalTaxPending = Math.floor(netBeforeTax * (taxRatePct / 100));
  const totalPending = Math.max(0, netBeforeTax - totalTaxPending);
  const totalHourly = Math.max(0, Math.round((totalGrossHourly - totalUpkeepHourly) * (1 - taxRatePct / 100)));

  return { totalPending, totalGrossPending, totalUpkeepPending, totalTaxPending, taxRatePct, totalHourly, totalGrossHourly, totalUpkeepHourly, perItem, totalValuation };
}

// -------------------------------------------------------------------------
// 7. БИРЖА АКЦИЙ, ПОРТФЕЛЬ, СУД И КИБЕР-САПЁР
// -------------------------------------------------------------------------
function _clampExNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function mergeExchangeConfig(raw) {
  const src = (raw && typeof raw === 'object') ? raw : {};
  return {
    feeRate: _clampExNum(src.feeRate, 0.001, 0.15, DEFAULT_EXCHANGE_CONFIG.feeRate),
    profitTaxRate: _clampExNum(src.profitTaxRate, 0, 0.35, DEFAULT_EXCHANGE_CONFIG.profitTaxRate),
    minPriceRatio: _clampExNum(src.minPriceRatio, 0.1, 0.95, DEFAULT_EXCHANGE_CONFIG.minPriceRatio),
    meanGrowthScale: _clampExNum(src.meanGrowthScale, 0.05, 2.0, DEFAULT_EXCHANGE_CONFIG.meanGrowthScale),
    meanReversionRate: _clampExNum(src.meanReversionRate, 0.005, 0.15, DEFAULT_EXCHANGE_CONFIG.meanReversionRate),
    maxTickMovePct: _clampExNum(src.maxTickMovePct, 0.01, 0.15, DEFAULT_EXCHANGE_CONFIG.maxTickMovePct),
    adaptiveLiquidityShareFactor: _clampExNum(src.adaptiveLiquidityShareFactor, 0, 2.0, DEFAULT_EXCHANGE_CONFIG.adaptiveLiquidityShareFactor),
    adaptiveLiquidityPriceFactor: _clampExNum(src.adaptiveLiquidityPriceFactor, 0, 2.0, DEFAULT_EXCHANGE_CONFIG.adaptiveLiquidityPriceFactor),
    slippageSpreadFactor: _clampExNum(src.slippageSpreadFactor, 0, 0.1, DEFAULT_EXCHANGE_CONFIG.slippageSpreadFactor),
    maxTradeQty: Math.max(100, Math.round(Number(src.maxTradeQty || DEFAULT_EXCHANGE_CONFIG.maxTradeQty))),
    tradeCooldownMs: Math.max(0, Math.round(Number(src.tradeCooldownMs ?? DEFAULT_EXCHANGE_CONFIG.tradeCooldownMs)))
  };
}

export function computeAdaptiveLiquidity(asset, cfgInput = null) {
  const cfg = mergeExchangeConfig(cfgInput);
  const def = DEFAULT_MARKET_ASSETS[asset?.id] || {};
  const minMean = Math.max(5, Number(asset?.minMeanPrice || def.minMeanPrice || 100));
  const baseL = Math.max(2000, Number(asset?.liquidityDepth || def.liquidityDepth || 25000));
  const shares = Math.max(0, Number(asset?.totalSharesBought || 0));
  const spotPrice = Math.max(Math.max(5, Math.round(minMean * cfg.minPriceRatio)), Number(asset?.price || minMean));
  const shareFactor = 1 + cfg.adaptiveLiquidityShareFactor * (shares / baseL);
  const priceRatio = Math.max(1, spotPrice / minMean);
  const priceFactor = 1 + cfg.adaptiveLiquidityPriceFactor * Math.log(priceRatio);
  return Math.max(baseL, baseL * shareFactor * priceFactor);
}

// v8.5.0: Без жёсткого верхнего потолка — плавный сублинейный рост равновесия с памятью сделок
export function computeGrowingAssetMeanPrice(minMeanPrice, totalSharesBought, prevMeanPrice = null, lastExecPrice = null, baseLiquidity = 25000, cfgInput = null) {
  const cfg = mergeExchangeConfig(cfgInput);
  const base = Math.max(5, Number(minMeanPrice || 100));
  const shares = Math.max(0, Number(totalSharesBought || 0));
  const L0 = Math.max(2000, Number(baseLiquidity || 25000));
  const normShares = shares / L0;
  const demandAnchor = base * (1 + cfg.meanGrowthScale * Math.log1p(normShares) + 0.08 * Math.sqrt(normShares));
  if (Number.isFinite(Number(prevMeanPrice)) && Number(prevMeanPrice) >= base && Number.isFinite(Number(lastExecPrice)) && Number(lastExecPrice) > 0) {
    const blended = Number(prevMeanPrice) * 0.80 + Number(lastExecPrice) * 0.12 + demandAnchor * 0.08;
    return Math.max(base, Math.round(blended));
  }
  return Math.max(base, Math.round(demandAnchor));
}

export function sanitizeMarketAssetRecord(def, saved, cfgInput = null) {
  const cfg = mergeExchangeConfig(cfgInput);
  const minMean = Math.max(5, Number(saved?.minMeanPrice || saved?.basePrice || def.minMeanPrice || def.meanPrice || 100));
  const minAllowedPrice = Math.max(5, Math.round(minMean * cfg.minPriceRatio));

  const shares = Math.max(0, Math.round(Number(saved?.totalSharesBought || 0)));
  const liquidityDepth = Math.max(2000, Math.round(Number(saved?.liquidityDepth || def.liquidityDepth || 25000)));
  const dividendHourlyPct = Math.max(0.05, Number(saved?.dividendHourlyPct || def.dividendHourlyPct || 0.45));

  let rawMean = Number(saved?.meanPrice || minMean);
  let rawPrice = Number(saved?.price || minMean);
  let needsDbRepair = false;

  if (!Number.isFinite(rawMean) || rawMean < minMean) {
    rawMean = computeGrowingAssetMeanPrice(minMean, shares, null, null, liquidityDepth, cfg);
    needsDbRepair = true;
  }
  if (!Number.isFinite(rawPrice) || rawPrice < minAllowedPrice) {
    rawPrice = rawMean;
    needsDbRepair = true;
  }

  const rawHist = Array.isArray(saved?.history) ? saved.history : def.history;
  const cleanHist = rawHist.map(v => {
    const num = Number(v);
    if (!Number.isFinite(num) || num < minAllowedPrice) return rawPrice;
    return Math.round(num);
  }).slice(-MAX_CHART_POINTS);

  return {
    asset: {
      ...def,
      ...saved,
      minMeanPrice: minMean,
      liquidityDepth,
      dividendHourlyPct,
      totalSharesBought: shares,
      meanPrice: Math.round(rawMean),
      price: Math.round(rawPrice),
      prevPrice: Math.max(minAllowedPrice, Math.round(Number(saved?.prevPrice || rawPrice))),
      history: cleanHist.length >= 2 ? cleanHist : [...def.history]
    },
    needsDbRepair
  };
}

// Единая динамическая AMM-модель v8.5.0 (идентична server/functions/exchange-math.js)
export function calculateExchangeTradeQuote(asset, mode, rawQty, userAvgBuyPrice = 0, cfgInput = null) {
  const cfg = mergeExchangeConfig(cfgInput);
  const qty = Math.max(1, Math.min(cfg.maxTradeQty, Math.floor(Number(rawQty || 1))));
  const def = DEFAULT_MARKET_ASSETS[asset?.id] || {};
  const minMean = Math.max(5, Number(asset?.minMeanPrice || asset?.basePrice || def.minMeanPrice || 100));
  const minAllowedPrice = Math.max(5, Math.round(minMean * cfg.minPriceRatio));
  const spotPrice = Math.max(minAllowedPrice, Number(asset?.price || minMean));
  const L = computeAdaptiveLiquidity(asset, cfg);

  if (mode === 'buy') {
    const ratio = qty / L;
    const expCap = 6.0;
    let baseGross = 0;
    let nextPriceRaw = spotPrice;
    if (ratio <= expCap) {
      baseGross = spotPrice * L * (Math.exp(ratio) - 1);
      nextPriceRaw = spotPrice * Math.exp(ratio);
    } else {
      const capPrice = spotPrice * Math.exp(expCap);
      const capQty = L * expCap;
      baseGross = spotPrice * L * (Math.exp(expCap) - 1) + (qty - capQty) * capPrice * (1 + 0.15 * (ratio - expCap));
      nextPriceRaw = capPrice * (1 + 0.30 * (ratio - expCap));
    }

    const nlPremium = 1 + cfg.slippageSpreadFactor * Math.pow(ratio, 1.35) * 10;
    const grossRounded = Math.max(1, Math.round(baseGross * nlPremium));
    const feeAmt = Math.max(1, Math.round(grossRounded * cfg.feeRate));
    const totalCost = grossRounded + feeAmt;
    const avgExecPrice = grossRounded / qty;
    const nextPrice = Math.max(minAllowedPrice, Math.round(nextPriceRaw));
    const impactPct = ((nextPriceRaw - spotPrice) / Math.max(1, spotPrice)) * 100;
    return {
      qty, mode: 'buy', spotPrice, avgExecPrice, nextPrice, impactPct,
      grossAmount: grossRounded, feeAmt, profitTaxAmt: 0, realizedProfit: 0,
      totalCost, netPayout: 0, minAllowedPrice, maxAllowedPrice: null,
      effectiveLiquidity: Math.round(L)
    };
  } else {
    const xFloor = spotPrice > minAllowedPrice ? L * Math.log(spotPrice / minAllowedPrice) : 0;
    let baseGross = 0;
    let nextPriceRaw = spotPrice;
    if (qty <= xFloor) {
      const ratio = qty / L;
      baseGross = spotPrice * L * (1 - Math.exp(-ratio));
      nextPriceRaw = spotPrice * Math.exp(-ratio);
    } else {
      const preFloorProceeds = xFloor > 0 ? spotPrice * L * (1 - Math.exp(-xFloor / L)) : 0;
      baseGross = preFloorProceeds + (qty - xFloor) * minAllowedPrice;
      nextPriceRaw = minAllowedPrice;
    }

    const ratio = qty / L;
    const nlDiscount = 1 / (1 + cfg.slippageSpreadFactor * Math.pow(ratio, 1.35) * 10);
    const grossRounded = Math.max(1, Math.round(baseGross * nlDiscount));
    const feeAmt = Math.max(1, Math.round(grossRounded * cfg.feeRate));
    const afterFee = Math.max(1, grossRounded - feeAmt);
    const basisPrice = Math.max(0, Number(userAvgBuyPrice || 0));
    const costBasis = basisPrice > 0 ? Math.round(qty * basisPrice) : afterFee;
    const realizedProfit = Math.max(0, afterFee - costBasis);
    const profitTaxAmt = realizedProfit > 0 ? Math.round(realizedProfit * cfg.profitTaxRate) : 0;
    const netPayout = Math.max(1, afterFee - profitTaxAmt);
    const avgExecPrice = grossRounded / qty;
    const nextPrice = Math.max(minAllowedPrice, Math.round(nextPriceRaw));
    const impactPct = ((nextPriceRaw - spotPrice) / Math.max(1, spotPrice)) * 100;
    return {
      qty, mode: 'sell', spotPrice, avgExecPrice, nextPrice, impactPct,
      grossAmount: grossRounded, feeAmt, profitTaxAmt, realizedProfit,
      totalCost: 0, netPayout, minAllowedPrice, maxAllowedPrice: null,
      effectiveLiquidity: Math.round(L)
    };
  }
}

export function computeMarketTickStep(asset, { isStorm = false, randomVal = Math.random(), cfgInput = null } = {}) {
  const cfg = mergeExchangeConfig(cfgInput);
  const def = DEFAULT_MARKET_ASSETS[asset?.id] || {};
  const minMean = Math.max(5, Number(asset?.minMeanPrice || def.minMeanPrice || 100));
  const minAllowed = Math.max(5, Math.round(minMean * cfg.minPriceRatio));
  const curPrice = Math.max(minAllowed, Math.round(Number(asset?.price || minMean)));
  const L0 = Math.max(2000, Number(asset?.liquidityDepth || def.liquidityDepth || 25000));
  const shares = Math.max(0, Math.round(Number(asset?.totalSharesBought || 0)));

  const prevMean = Math.max(minMean, Number(asset?.meanPrice || minMean));
  const nextMean = computeGrowingAssetMeanPrice(minMean, shares, prevMean, curPrice, L0, cfg);

  const rawPull = ((nextMean - curPrice) / Math.max(1, curPrice)) * cfg.meanReversionRate;
  const maxPull = cfg.maxTickMovePct * 0.45;
  const boundedPull = Math.max(-maxPull, Math.min(maxPull, rawPull));

  const dailyPct = (Number(asset?.dailyPct || def.dailyPct || 5) / 100) * (isStorm ? 1.45 : 1.0);
  const noise = (randomVal * 2 - 1) * Math.min(cfg.maxTickMovePct * 0.7, dailyPct * 0.45);

  const totalPct = Math.max(-cfg.maxTickMovePct, Math.min(cfg.maxTickMovePct, boundedPull + noise));
  let rawNext = Math.round(curPrice * (1 + totalPct));
  if (rawNext === curPrice) rawNext += (noise >= 0 ? 1 : -1);
  const nextPrice = Math.max(minAllowed, rawNext);

  return { prevPrice: curPrice, price: nextPrice, meanPrice: nextMean, minAllowedPrice: minAllowed };
}

export function calculateDynamicTransferLimit(userObj, cfgInput = null) {
  const cfg = { ...DEFAULT_TRANSFER_LIMIT_CONFIG, ...(cfgInput || {}) };
  const bal = Math.max(0, Number(userObj?.balance || 0));
  const storedAvg = Number(userObj?.avgBalance || 0);
  const avgBalance = storedAvg > 0 ? storedAvg : bal;
  const inc = userObj?.stats?.income || {};
  const realIncome = Math.max(0,
    Math.round(Number(inc.crafts || 0)) +
    Math.round(Number(inc.stocks || 0)) +
    Math.round(Number(inc.polygon || 0)) +
    Math.round(Number(inc.pets || 0)) +
    Math.round(Number(inc.quests || 0))
  );
  const transfersIn = Math.max(0, Math.round(Number(inc.transfersIn || 0)));
  let effectiveBase = avgBalance;
  if (transfersIn > 0 && realIncome < avgBalance * cfg.realIncomeRatioFloor) {
    const verifiedBase = Math.max(realIncome / Math.max(0.05, cfg.realIncomeRatioFloor), cfg.minLimit / Math.max(1, cfg.avgBalanceMultiplier));
    effectiveBase = Math.min(avgBalance, verifiedBase);
  }
  const rawLimit = Math.round(effectiveBase * Number(cfg.avgBalanceMultiplier || 5.5));
  const singleTransferLimit = Math.min(Number(cfg.maxLimit || 50000000000), Math.max(Number(cfg.minLimit || 50000), rawLimit));
  const dailyTransferLimit = Math.round(singleTransferLimit * Number(cfg.dailyVolumeMultiplier || 2.0));
  return {
    singleTransferLimit,
    dailyTransferLimit,
    maxTransfersPerHour: Math.max(1, Math.round(Number(cfg.maxTransfersPerHour || 10))),
    avgBalance: Math.round(avgBalance),
    effectiveBase: Math.round(effectiveBase),
    realIncome,
    transfersIn,
    multiplier: Number(cfg.avgBalanceMultiplier || 5.5)
  };
}

export function calculateRealAverageDailyIncome(userObj, hourlyBreakdown = null, cfgInput = null) {
  const cfg = { ...DEFAULT_IMPERIAL_QUEST_CONFIG, ...(cfgInput || {}) };
  const inc = userObj?.stats?.income || {};
  const historicalReal = Math.max(0,
    Number(inc.crafts || 0) + Number(inc.stocks || 0) + Number(inc.polygon || 0) + Number(inc.pets || 0)
  );
  const activeDays = Math.max(1, Math.min(90, Number(userObj?.activeIncomeDays || 7)));
  const historicalDaily = historicalReal / activeDays;
  const hourlyTotal = Math.max(0, Number(hourlyBreakdown?.totalHourly || 0));
  // v9.1.2: честный расчёт базы за 24 часа + учёт баланса (1% от баланса, если доход в час ниже или равен 0)
  const projectedDaily24h = hourlyTotal * 24;
  const incomeBase24h = projectedDaily24h > 0
    ? Math.max(projectedDaily24h, historicalDaily * 0.35 + projectedDaily24h * 0.65)
    : historicalDaily;
  const userBalance = Math.max(0, Number(userObj?.balance || 0));
  const balanceBase24h = Math.round(userBalance * 0.01);
  const avgDailyRealIncome = Math.round(Math.max(incomeBase24h, balanceBase24h));

  // Суммарный пул всех 5 поручений дня = ~12% (диапазон 10-15%) от базы без искусственного потолка 5M
  const totalPoolPct = Math.max(10, Math.min(15, Number(cfg.dailyPoolPct ?? 12)));
  const dailyQuestPool = Math.round(avgDailyRealIncome * (totalPoolPct / 100));
  const minFloor = Math.max(500, Math.round(Number(cfg.dynamicMinReward || 1500)));
  const dynamicReward = Math.max(minFloor, Math.round(dailyQuestPool * 0.30));

  return {
    hourlyTotal,
    projectedDaily24h,
    balanceBase24h,
    avgDailyRealIncome,
    dailyPoolPct: totalPoolPct,
    dailyQuestPool,
    dynamicReward,
    dynamicRewardPct: totalPoolPct,
    dynamicMinReward: minFloor,
    dynamicMaxReward: 0
  };
}

export function getUserPetBonusPct(userObj) {
  return Math.max(0, Math.min(200, Number(userObj?.petBonusPct || 0)));
}

export function calculateUserHourlyIncomeBreakdown(userObj, appDataOrAssets = null, settingsOrNow = null) {
  if (!userObj) {
    return {
      businesses: 0, realEstate: 0, cosmos: 0, dividends: 0, pets: 0,
      businessesHourly: 0, realEstateHourly: 0, cosmosHourly: 0, dividendsHourly: 0, petsHourly: 0,
      baseHourly: 0, petBonusPct: 0, petBonusHourly: 0, totalHourly: 0
    };
  }
  const isAppData = !!(appDataOrAssets && (appDataOrAssets.settings || appDataOrAssets.marketAssets || appDataOrAssets.loans));
  const settings = isAppData
    ? (appDataOrAssets.settings || DEFAULT_SETTINGS)
    : ((settingsOrNow && typeof settingsOrNow === 'object') ? settingsOrNow : DEFAULT_SETTINGS);
  const loans = isAppData ? (appDataOrAssets.loans || []) : [];
  const marketAssets = isAppData ? (appDataOrAssets.marketAssets || {}) : (appDataOrAssets || {});
  const nowMs = typeof settingsOrNow === 'number' ? settingsOrNow : Date.now();

  const bizCalc = calculateUserPendingBusinessRevenue(userObj, settings, loans, nowMs, false);
  const reCalc = calculateUserRealEstateRent(userObj, settings, nowMs, false);
  const cosCalc = calculateUserCosmicRent(userObj, settings, nowMs);
  const divCalc = calculatePendingStockDividends(userObj, marketAssets, nowMs);

  const businesses = Math.max(0, Math.round(Number(bizCalc?.hourlyNetIncome ?? bizCalc?.totalHourly ?? 0)));
  const realEstate = Math.max(0, Math.round(Number(reCalc?.totalHourlyNet ?? reCalc?.totalHourly ?? 0)));
  const cosmos = Math.max(0, Math.round(Number(cosCalc?.totalHourlyNet ?? cosCalc?.totalHourly ?? 0)));
  const dividends = Math.max(0, Math.round(Number(divCalc?.hourlyRate ?? divCalc?.totalHourly ?? 0)));
  const pets = Math.max(0, Math.round(Number(userObj?.hourlyIncomeSummary?.pets || 0)));

  const baseHourly = businesses + realEstate + cosmos + dividends + pets;
  const petBonusPct = getUserPetBonusPct(userObj);
  const petBonusHourly = Math.round(baseHourly * (petBonusPct / 100));
  const totalHourly = baseHourly + petBonusHourly;
  return {
    businesses, realEstate, cosmos, dividends, pets,
    businessesHourly: businesses, realEstateHourly: realEstate,
    cosmosHourly: cosmos, dividendsHourly: dividends, petsHourly: pets,
    baseHourly, petBonusPct, petBonusHourly, totalHourly
  };
}

export function calculateMaxAffordableShares(asset, balance) {
  const bal = Math.floor(Number(balance || 0));
  if (!asset || bal <= 0) return 0;
  const q1 = calculateExchangeTradeQuote(asset, 'buy', 1);
  if (q1.totalCost > bal) return 0;
  let lo = 1;
  let hi = Math.min(MAX_TRADE_QTY, Math.max(1, Math.floor(bal / Math.max(1, q1.spotPrice))));
  let best = 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const quote = calculateExchangeTradeQuote(asset, 'buy', mid);
    if (quote.totalCost <= bal) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

export function calculatePendingStockDividends(userObj, marketAssetsMap = {}, nowMs = Date.now()) {
  if (!userObj || !userObj.portfolio) {
    return { totalPending: 0, hourlyRate: 0, hoursAccumulated: 0, breakdown: [] };
  }
  let hourlyRate = 0;
  const breakdown = [];
  Object.entries(userObj.portfolio).forEach(([ticker, rawQty]) => {
    const qty = Math.max(0, Math.floor(Number(rawQty || 0)));
    const asset = marketAssetsMap[ticker];
    if (!asset || qty <= 0) return;
    const pct = Math.max(0.05, Number(asset.dividendHourlyPct || DEFAULT_MARKET_ASSETS[ticker]?.dividendHourlyPct || 0.45));
    const holdingVal = qty * Number(asset.price || 0);
    const assetHourly = holdingVal * (pct / 100);
    hourlyRate += assetHourly;
    breakdown.push({ ticker, qty, pct, hourly: assetHourly });
  });
  if (hourlyRate <= 0) return { totalPending: 0, hourlyRate: 0, hoursAccumulated: 0, breakdown };
  const lastClaimMs = Number(userObj.lastDividendClaimMs || 0);
  if (!lastClaimMs) {
    return { totalPending: 0, hourlyRate: Math.round(hourlyRate), hoursAccumulated: 0, breakdown };
  }
  const hoursAccumulated = Math.min(EXCHANGE_DIVIDEND_MAX_HOURS, Math.max(0, (nowMs - lastClaimMs) / 3600000));
  const totalPending = Math.floor(hourlyRate * hoursAccumulated);
  return { totalPending, hourlyRate: Math.round(hourlyRate), hoursAccumulated, breakdown };
}

export function getServerDayKey(nowMs = Date.now()) {
  const d = new Date(Number(nowMs || Date.now()));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function normalizeUserDailyQuests(userObj, nowMs = Date.now()) {
  const todayKey = getServerDayKey(nowMs);
  const yesterdayKey = getServerDayKey(nowMs - 86400000);
  const raw = (userObj && userObj.dailyQuests && typeof userObj.dailyQuests === 'object') ? userObj.dailyQuests : {};
  const isSameDay = raw.dayKey === todayKey;
  let streak = Math.max(0, Math.floor(Number(raw.streak || 0)));
  const lastDone = String(raw.lastCompletedDayKey || '');
  if (lastDone && lastDone !== todayKey && lastDone !== yesterdayKey) {
    streak = 0;
  }
  const defaultProg = { trade: 0, collect: 0, polygon: 0, pets: 0, deposit: 0, social: 0, imperial_dynamic: 0 };
  const defaultClaim = { trade: false, collect: false, polygon: false, pets: false, deposit: false, social: false, imperial_dynamic: false };
  const progress = isSameDay && raw.progress ? { ...defaultProg, ...raw.progress } : defaultProg;
  const claimed = isSameDay && raw.claimed ? { ...defaultClaim, ...raw.claimed } : defaultClaim;
  // Если игрок сыграл в Полигоне, это засчитывается в «Активный Гражданин» (social)
  if (Number(progress.polygon || 0) > Number(progress.social || 0)) {
    progress.social = Number(progress.polygon || 0);
  }
  // Прогресс «Императорского Итога Дня» автоматически считает выполненные задания
  const doneBaseCount = ['trade', 'collect', 'pets', 'social'].filter(k => Number(progress[k] || 0) >= 1 || claimed[k]).length;
  progress.imperial_dynamic = Math.max(Number(progress.imperial_dynamic || 0), doneBaseCount);

  const streakMultiplier = 1 + Math.min(0.5, streak * 0.05);
  let loginStreak = Math.max(0, Math.floor(Number(raw.loginStreak ?? streak ?? 0)));
  const lastTrackDayKey = String(raw.lastTrackDayKey || '');
  if (lastTrackDayKey && lastTrackDayKey !== todayKey && lastTrackDayKey !== yesterdayKey) {
    loginStreak = 0;
  }
  const trackClaimed = (raw.trackClaimed && typeof raw.trackClaimed === 'object') ? { ...raw.trackClaimed } : {};
  // Бесконечная серия дней: день не сбрасывается после 14-го!
  const nextTrackDay = lastTrackDayKey === todayKey ? Math.max(1, loginStreak) : (loginStreak + 1);
  // Совместимость ключей (и dN, и N) для UI и сервера
  const trackClaimedDays = {};
  Object.entries(trackClaimed).forEach(([k, v]) => {
    if (!v) return;
    const numStr = String(k).replace(/^d/i, '');
    if (numStr) trackClaimedDays[numStr] = true;
  });
  return {
    dayKey: todayKey, streak, lastCompletedDayKey: lastDone,
    progress, claimed, streakMultiplier,
    loginStreak, lastTrackDayKey,
    trackClaimed, trackClaimedDays,
    nextTrackDay, trackDay: nextTrackDay
  };
}

export function calculateTreasuryDepositStatus(dep, nowMs = Date.now()) {
  const principal = Math.max(0, Math.round(Number(dep?.principal || 0)));
  const ratePct = Math.max(0, Number(dep?.ratePct || 0));
  const createdAtMs = Number(dep?.createdAtMs || nowMs);
  const maturesAtMs = Number(dep?.maturesAtMs || (createdAtMs + 3600000));
  const totalMs = Math.max(1000, maturesAtMs - createdAtMs);
  const elapsedMs = Math.max(0, nowMs - createdAtMs);
  const remainingMs = Math.max(0, maturesAtMs - nowMs);
  const isMatured = nowMs >= maturesAtMs;
  const progressPct = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
  const interestAmt = Math.max(1, Math.round(principal * (ratePct / 100)));
  return { isMatured, remainingMs, progressPct, principal, interestAmt, totalReturn: principal + interestAmt };
}

export function calculateUserPortfolioValue(userObj, marketAssetsMap = {}, settingsObj = null) {
  if (!userObj) return 0;
  let total = 0;
  if (userObj.portfolio) {
    Object.entries(userObj.portfolio).forEach(([ticker, qty]) => {
      const asset = marketAssetsMap[ticker];
      if (asset && Number(qty) > 0) total += Math.round(Number(asset.price || 0) * Number(qty));
    });
  }
  if (Array.isArray(userObj.inventory)) {
    const deviceNow = Date.now();
    userObj.inventory.forEach(item => {
      if (!item) return;
      if (item.category === 'garage') {
        const cond = getCarCurrentCondition(item, deviceNow);
        total += Math.round(Number(item.price || 0) * (cond / 100));
      } else {
        total += Math.round(Number(item.price || 0));
      }
    });
  }
  if (userObj.realEstate && typeof userObj.realEstate === 'object') {
    REAL_ESTATE_CATALOG.forEach(cfg => {
      const cnt = Number(userObj.realEstate[cfg.id]?.count || 0);
      if (cnt > 0) total += getDynamicShopPrice(settingsObj, cfg.id, cfg.price, 'realestate') * cnt;
    });
  }
  return total;
}

export function calculateCourtTransferDurationMs(assetType, level = 1, valuation = 10000) {
  const baseMinutes = 5 * Math.max(1, Number(level || 1));
  const storageBonusMinutes = Math.min(35, Math.floor(Math.log10(Math.max(100, Number(valuation || 1000))) * 1.5));
  return (baseMinutes + storageBonusMinutes) * 60 * 1000;
}

export function calculateMinesNextMultiplier(minesCount, revealedSafeCount, houseEdgePct = 6) {
  const edge = (100 - Number(houseEdgePct || 6)) / 100;
  let prob = 1;
  for (let i = 0; i < revealedSafeCount; i++) prob *= (25 - minesCount - i) / (25 - i);
  return Math.min(250, Math.max(1.05, Number((edge / Math.max(0.0001, prob)).toFixed(2))));
}

export function transformToModernOldRussian(rawText, recipientName = 'Боярин', style = 'boyar') {
  let text = String(rawText || '').trim();
  const recipient = String(recipientName || 'Боярин').trim();
  if (!text) return `Челом бью, достопочтенный боярин @${recipient}! Да пребудет казна твоя в достатке!`;
  text = text.replace(/^📜 \[Боярская Грамота\]:\s*/i, '').replace(/^👑 \[Княжеский Указъ\]:\s*/i, '').replace(/^⚖️ \[Купеческий Слогъ\]:\s*/i, '');
  OLD_RUS_DICTIONARY.forEach(item => { text = text.replace(item.reg, item.rep); });
  if (style === 'decree') return `👑 [Княжеский Указъ]: Внемли же, гражданин @${recipient}! ${text}. Скреплено печатью Банка Миробайт (฿).`;
  if (style === 'merchant') return `⚖️ [Купеческий Слогъ]: Почтенный купец @${recipient}, дело верное говорю: ${text}. Ударим по рукам за звонкие Байти (฿)!`;
  return `📜 [Боярская Грамота]: Челом бью, славный @${recipient}! Поведаю тебе: ${text}. Многая лета да полной казны Байти (฿)!`;
}

// -------------------------------------------------------------------------
// 8. КРИПТОГРАФИЯ PBKDF2-SHA256 И ПРОВЕРКА ПАРОЛЕЙ
// -------------------------------------------------------------------------
export function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function base64ToBytes(base64) {
  const binary = atob(base64);
  return Uint8Array.from(binary, ch => ch.charCodeAt(0));
}

export function timingSafeEqualString(a, b) {
  const strA = String(a || ''), strB = String(b || '');
  const len = Math.max(strA.length, strB.length);
  let diff = strA.length ^ strB.length;
  for (let i = 0; i < len; i++) diff |= (strA.charCodeAt(i) || 0) ^ (strB.charCodeAt(i) || 0);
  return diff === 0;
}

export async function derivePasswordHash(password, saltBase64) {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = base64ToBytes(saltBase64);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: PASSWORD_ITERATIONS, hash: 'SHA-256' }, keyMaterial, 256);
  return bytesToBase64(new Uint8Array(bits));
}

export async function createPasswordRecord(password, timestampValue = Date.now()) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const saltBase64 = bytesToBase64(salt);
  return {
    passwordHash: await derivePasswordHash(password, saltBase64),
    passwordSalt: saltBase64,
    passwordVersion: 2,
    updatedAt: timestampValue
  };
}

export function evaluatePasswordStrength(password, username = '') {
  const p = String(password || '');
  if (p.length < 6) return { score: 15, label: 'Слишком короткий (мин. 6 симв.)', color: 'bg-rose-500', valid: false };
  const weakList = ['123456', '12345678', '123456789', 'password', 'qwerty', '111111', '000000', 'пароль'];
  if (weakList.includes(p.toLowerCase()) || (username && p.toLowerCase() === username.trim().toLowerCase())) {
    return { score: 25, label: 'Слишком простой пароль!', color: 'bg-rose-500', valid: false };
  }
  let score = 45;
  if (p.length >= 8) score += 20;
  if (p.length >= 12) score += 15;
  if (/\d/.test(p)) score += 10;
  if (/[^A-Za-zА-Яа-яЁё0-9]/.test(p)) score += 10;
  if (score < 60) return { score, label: 'Средний пароль', color: 'bg-amber-400', valid: true };
  if (score < 85) return { score, label: 'Надёжный пароль', color: 'bg-emerald-400', valid: true };
  return { score: 100, label: 'Максимальная защита ฿', color: 'bg-bank-gold', valid: true };
}

// -------------------------------------------------------------------------
// 9. УКРАШЕНИЯ, ПЕРСОНАЛИЗАЦИЯ ПРОФИЛЯ И НАСТРОЙКИ УСТРОЙСТВ (ЧИСТАЯ ЛОГИКА)
// -------------------------------------------------------------------------
export const DECORATION_RARITIES = {
  common:    { label: 'Обычная',     color: '#94a3b8', bg: 'rgba(148,163,184,0.16)', border: 'rgba(148,163,184,0.5)' },
  rare:      { label: 'Редкая',      color: '#38bdf8', bg: 'rgba(56,189,248,0.16)',  border: 'rgba(56,189,248,0.55)' },
  epic:      { label: 'Эпическая',   color: '#c084fc', bg: 'rgba(192,132,252,0.16)', border: 'rgba(192,132,252,0.6)' },
  legendary: { label: 'Легендарная', color: '#facc15', bg: 'rgba(250,204,21,0.18)',  border: 'rgba(250,204,21,0.7)' },
  mythic:    { label: 'Мифическая',  color: '#f43f5e', bg: 'rgba(244,63,94,0.2)',    border: 'rgba(244,63,94,0.75)' }
};

export const DECORATION_SLOTS = {
  avatar_badge: { label: 'Значок у аватара (угол)',  desc: 'Отдельный декоративный значок в углу аватара, не заменяющий рамку' },
  avatar_crest: { label: 'Медальон возле аватара',   desc: 'Объёмный декоративный герб-медальон рядом с аватаром (отдельный слой)' },
  avatar_frame: { label: 'Медальон возле аватара',   desc: 'Совместимый слот декоративного медальона (не перекрывает рамку)', legacyAliasOf: 'avatar_crest' },
  name_tag:     { label: 'Бейдж рядом с именем',     desc: 'Эмблема-украшение рядом с именем гражданина' },
  showcase:     { label: 'Экспонат витрины',         desc: 'Экспонируется в витрине украшений вашего профиля' }
};

export const DECORATION_POSITIONS = {
  behind_avatar: { key: 'behind_avatar', label: 'За аватаром (фоновая аура)', short: 'За аватаром', isBg: true },
  'top-center':  { key: 'top-center',    label: 'Сверху по центру (корона / диадема)', short: 'Сверху центр', isBg: false },
  'top-left':    { key: 'top-left',      label: 'Сверху слева', short: 'Сверху слева', isBg: false },
  'top-right':   { key: 'top-right',     label: 'Сверху справа', short: 'Сверху справа', isBg: false },
  left:          { key: 'left',          label: 'Слева от аватара', short: 'Слева', isBg: false },
  right:         { key: 'right',         label: 'Справа от аватара', short: 'Справа', isBg: false },
  'bottom-left': { key: 'bottom-left',   label: 'Снизу слева', short: 'Снизу слева', isBg: false },
  'bottom-right':{ key: 'bottom-right',  label: 'Снизу справа', short: 'Снизу справа', isBg: false },
  center:        { key: 'center',        label: 'По центру (фон профиля)', short: 'По центру (фон)', isBg: true }
};

export function normalizeDecorationPosition(pos, slot = 'avatar_badge') {
  if (pos && DECORATION_POSITIONS[pos]) return pos;
  if (slot === 'avatar_crest' || slot === 'avatar_frame') return 'behind_avatar';
  if (slot === 'avatar_badge') return 'bottom-right';
  if (slot === 'showcase') return 'right';
  return 'top-right';
}

export function getDecorationPositionStyle(pos) {
  const map = {
    behind_avatar: 'top:50%; left:50%; transform:translate(-50%,-50%) scale(1.38); z-index:1; opacity:0.88;',
    'top-center':  'top:-12px; left:50%; transform:translateX(-50%); z-index:25;',
    'top-left':    'top:-8px; left:-8px; z-index:25;',
    'top-right':   'top:-8px; right:-8px; z-index:25;',
    left:          'top:50%; left:-14px; transform:translateY(-50%); z-index:25;',
    right:         'top:50%; right:-14px; transform:translateY(-50%); z-index:25;',
    'bottom-left': 'bottom:-8px; left:-8px; z-index:25;',
    'bottom-right':'bottom:-8px; right:-8px; z-index:25;',
    center:        'top:50%; left:50%; transform:translate(-50%,-50%) scale(1.32); z-index:1; opacity:0.82;'
  };
  return map[pos] || map['top-right'];
}

export const SITE_THEMES = {
  emerald_gold:   { key: 'emerald_gold',   label: 'Классический изумруд', previewBg: '#06150f', previewSurface: '#0a2118', previewAccent: '#e6c875' },
  imperial_gold:  { key: 'imperial_gold',  label: 'Императорское золото', previewBg: '#09090b', previewSurface: '#121216', previewAccent: '#f0cf72' },
  royal_obsidian: { key: 'royal_obsidian', label: 'Глубокий обсидиан',    previewBg: '#090b10', previewSurface: '#131722', previewAccent: '#c9a84c' },
  cyber_jade:     { key: 'cyber_jade',     label: 'Кибернефрит',          previewBg: '#041217', previewSurface: '#082029', previewAccent: '#2dd4bf' }
};

export const DEFAULT_FRAME_STYLE_CONFIG = {
  thicknessPx: 3,
  radiusPx: 16,
  strokeColor: '#e6c875',
  glowIntensity: 14,
  accentDecor: 'none'
};

export function normalizeFrameStyleConfig(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    thicknessPx: Math.min(10, Math.max(1, Number(s.thicknessPx ?? DEFAULT_FRAME_STYLE_CONFIG.thicknessPx))),
    radiusPx: Math.min(50, Math.max(0, Number(s.radiusPx ?? DEFAULT_FRAME_STYLE_CONFIG.radiusPx))),
    strokeColor: /^#[0-9a-fA-F]{6}$/.test(String(s.strokeColor || '')) ? String(s.strokeColor) : DEFAULT_FRAME_STYLE_CONFIG.strokeColor,
    glowIntensity: Math.min(36, Math.max(0, Number(s.glowIntensity ?? DEFAULT_FRAME_STYLE_CONFIG.glowIntensity))),
    accentDecor: ['none', 'corners', 'double_ring', 'royal_shimmer'].includes(s.accentDecor) ? s.accentDecor : 'none'
  };
}

export function buildFrameInlineStyle(rawCfg) {
  const cfg = normalizeFrameStyleConfig(rawCfg);
  const glow = cfg.glowIntensity > 0 ? `0 0 ${cfg.glowIntensity}px ${cfg.strokeColor}aa` : 'none';
  const ring = cfg.accentDecor === 'double_ring' ? `, 0 0 0 ${cfg.thicknessPx + 3}px ${cfg.strokeColor}55` : '';
  return `border: ${cfg.thicknessPx}px solid ${cfg.strokeColor}; border-radius: ${cfg.radiusPx}px; box-shadow: ${glow}${ring};`;
}

export const DECORATION_STICKERS = [
  { group: 'Короны',      items: ['👑', '👸', '🤴', '🏛️'] },
  { group: 'Звёзды',      items: ['⭐', '✨', '🌟', '💫', '🌠'] },
  { group: 'Камни',       items: ['💎', '💍', '💠', '🪙', '🏅'] },
  { group: 'Кристаллы',   items: ['🔮', '❄️', '🧊', '🫧', '🧿'] },
  { group: 'Сердца',      items: ['❤️‍🔥', '💖', '💚', '💙', '🖤'] },
  { group: 'Огонь',       items: ['🔥', '☄️', '⚡', '💥', '🌋'] },
  { group: 'Магия',       items: ['⚜️', '🔱', '🌙', '🪐', '🐉', '🦋', '🦅'] }
];

export const DECORATION_PALETTE = [
  '#e6c875', '#ffd700', '#10b981', '#34d399',
  '#38bdf8', '#3b82f6', '#a855f7', '#ec4899',
  '#f43f5e', '#f97316', '#e2e8f0', '#1e293b'
];

export const DEFAULT_PROFILE_SETTINGS = {
  bio: '',
  displayNameStyle: 'default',
  privacy: {
    showBio: true,
    showBalance: true,
    showCollection: true,
    showStamps: true,
    showArt: true,
    showJewelry: true,
    showCars: true,
    showOtherAssets: true,
    showCollectionValue: true
  },
  showcaseOrder: ['jewelry', 'art', 'stamps', 'garage', 'business', 'realestate', 'cosmos'],
  hiddenItemIds: []
};

export const UI_STYLE_PRESETS = {
  liquid_bubble: {
    label: 'Водное стекло',
    uiSurface: 'liquid',
    uiCardOpacity: 0.58,
    uiCardBlur: 14,
    uiSheen: true,
    uiBg: 'orbs',
    uiRadius: 'soft',
    uiDensity: 'standard'
  },
  emerald_glass: {
    label: 'Обычное стекло',
    uiSurface: 'glass',
    uiCardOpacity: 0.66,
    uiCardBlur: 12,
    uiSheen: true,
    uiBg: 'glow',
    uiRadius: 'balanced',
    uiDensity: 'standard'
  },
  deep_matte: {
    label: 'Бархатный мат',
    uiSurface: 'matte',
    uiCardOpacity: 0.96,
    uiCardBlur: 0,
    uiSheen: false,
    uiBg: 'solid',
    uiRadius: 'balanced',
    uiDensity: 'standard'
  },
  oled_void: {
    label: 'Чистый Чёрный',
    uiSurface: 'void',
    uiCardOpacity: 1.0,
    uiCardBlur: 0,
    uiSheen: false,
    uiBg: 'solid',
    uiRadius: 'sharp',
    uiDensity: 'compact'
  }
};

export const DEFAULT_HOME_WIDGETS = {
  petsBanner: true,
  transferCompact: false,
  miniAnalytics: true,
  incomeMarket: true
};

export const DEFAULT_DEVICE_PREFS = {
  desktop: {
    containerWidth: 'normal', // compact | normal | wide
    cardDensity: 'normal',    // compact | normal | spacious
    uiScale: 100,             // 90 | 100 | 110
    navStyle: 'icons',        // icons | standard | compact
    accentTheme: 'emerald',
    uiPreset: 'deep_matte',
    uiTheme: 'original',      // original | richman
    uiFont: 'imperial',       // imperial | sovereign_serif | modern_fintech | nordic_clean | cyber_bauhaus | classic_system
    uiSurface: 'matte',       // glass | liquid | matte | void
    headerPlacement: 'top',   // top | edge
    uiPerfLite: false,
    uiCardOpacity: 0.96,      // 0.35 .. 1.0
    uiCardBlur: 0,            // 0 .. 24
    uiSheen: false,
    uiBg: 'solid',            // solid | glow | orbs
    uiRadius: 'balanced',     // sharp | balanced | soft
    uiDensity: 'standard',    // airy | standard | compact
    homeWidgets: { ...DEFAULT_HOME_WIDGETS }
  },
  mobile: {
    cardSize: 'compact',      // compact | normal | large
    blockDensity: 'compact',  // compact | normal | spacious
    uiScale: 100,             // 90 | 100 | 110
    navStyle: 'full',         // compact | full
    navLayout: 'pill',        // pill | fab | circle | indicator | rail | sidebar
    sidebarKeepDock: false,   // true | false
    floatingDraggable: false, // true | false
    headerPlacement: 'top',   // top | edge
    uiPerfLite: false,
    accentTheme: 'emerald',
    uiTheme: 'original',
    uiFont: 'imperial',
    uiPreset: 'deep_matte',
    uiSurface: 'matte',
    uiCardOpacity: 0.96,
    uiCardBlur: 0,
    uiSheen: false,
    uiBg: 'solid',
    uiRadius: 'balanced',
    uiDensity: 'standard',
    homeWidgets: { ...DEFAULT_HOME_WIDGETS }
  }
};

export function normalizeProfileSettings(raw) {
  const src = (raw && typeof raw === 'object') ? raw : {};
  const priv = (src.privacy && typeof src.privacy === 'object') ? src.privacy : {};
  const defOrder = [...DEFAULT_PROFILE_SETTINGS.showcaseOrder];
  const rawOrder = Array.isArray(src.showcaseOrder) ? src.showcaseOrder.filter(k => defOrder.includes(k)) : [];
  defOrder.forEach(k => { if (!rawOrder.includes(k)) rawOrder.push(k); });
  return {
    bio: typeof src.bio === 'string' ? src.bio.slice(0, 400) : '',
    displayNameStyle: typeof src.displayNameStyle === 'string' ? src.displayNameStyle : 'default',
    privacy: {
      showBio: priv.showBio !== false,
      showBalance: priv.showBalance !== false,
      showCollection: priv.showCollection !== false,
      showStamps: priv.showStamps !== false,
      showArt: priv.showArt !== false,
      showJewelry: priv.showJewelry !== false,
      showCars: priv.showCars !== false,
      showOtherAssets: priv.showOtherAssets !== false,
      showCollectionValue: priv.showCollectionValue !== false
    },
    showcaseOrder: rawOrder,
    hiddenItemIds: Array.isArray(src.hiddenItemIds) ? src.hiddenItemIds.map(String) : []
  };
}

function normalizeSiteThemeKey(val) {
  const s = String(val || '').trim();
  if (!s) return 'imperial_emerald';
  if (s === 'emerald' || s === 'emerald_gold') return 'imperial_emerald';
  if (s === 'gold' || s === 'imperial_gold') return 'royal_dynasty';
  if (s === 'obsidian' || s === 'royal_obsidian') return 'imperial_obsidian';
  if (s === 'cyber' || s === 'cyber_neon' || s === 'midnight_gold') return 'cyber_jade';
  return s;
}

function normalizeUiStyleBucket(b) {
  const src = (b && typeof b === 'object') ? b : {};
  const hw = (src.homeWidgets && typeof src.homeWidgets === 'object') ? src.homeWidgets : {};
  const rawOpacity = Number(src.uiCardOpacity);
  const rawBlur = Number(src.uiCardBlur);
  const rawSurface = src.uiSurface === 'soft' ? 'liquid' : src.uiSurface;
  const rawPreset = src.uiPreset === 'airy_minimal' ? 'liquid_bubble' : src.uiPreset;
  return {
    uiTheme: ['original', 'richman'].includes(src.uiTheme) ? src.uiTheme : 'original',
    uiFont: ['imperial', 'sovereign_serif', 'modern_fintech', 'nordic_clean', 'cyber_bauhaus', 'classic_system'].includes(src.uiFont) ? src.uiFont : 'imperial',
    uiPreset: ['liquid_bubble', 'emerald_glass', 'deep_matte', 'oled_void', 'custom'].includes(rawPreset) ? rawPreset : 'deep_matte',
    uiSurface: ['glass', 'liquid', 'matte', 'void'].includes(rawSurface) ? rawSurface : 'matte',
    uiCardOpacity: Number.isFinite(rawOpacity) ? Math.min(1, Math.max(0.35, Math.round(rawOpacity * 100) / 100)) : 0.96,
    uiCardBlur: Number.isFinite(rawBlur) ? Math.min(24, Math.max(0, Math.round(rawBlur))) : 0,
    uiSheen: src.uiSheen === true,
    uiBg: ['solid', 'glow', 'orbs'].includes(src.uiBg) ? src.uiBg : 'solid',
    uiRadius: ['sharp', 'balanced', 'soft'].includes(src.uiRadius) ? src.uiRadius : 'balanced',
    uiDensity: ['airy', 'standard', 'compact'].includes(src.uiDensity) ? src.uiDensity : 'standard',
    headerPlacement: src.headerPlacement === 'edge' ? 'edge' : 'top',
    uiPerfLite: Boolean(src.uiPerfLite),
    homeWidgets: {
      petsBanner: hw.petsBanner !== false,
      transferCompact: Boolean(hw.transferCompact),
      miniAnalytics: hw.miniAnalytics !== false,
      incomeMarket: hw.incomeMarket !== false
    }
  };
}

export function normalizeDevicePrefs(raw) {
  const src = (raw && typeof raw === 'object') ? raw : {};
  const d = (src.desktop && typeof src.desktop === 'object') ? src.desktop : {};
  const m = (src.mobile && typeof src.mobile === 'object') ? src.mobile : {};
  const validLayouts = ['pill', 'fab', 'circle', 'indicator', 'rail', 'sidebar'];
  const rawNavLayout = (m.navLayout === 'bottom' || m.navLayout === 'floating') ? 'pill' : m.navLayout;
  return {
    desktop: {
      containerWidth: ['compact', 'normal', 'wide'].includes(d.containerWidth) ? d.containerWidth : 'normal',
      cardDensity: ['compact', 'normal', 'spacious'].includes(d.cardDensity) ? d.cardDensity : 'normal',
      uiScale: [90, 100, 110].includes(Number(d.uiScale)) ? Number(d.uiScale) : 100,
      navStyle: ['icons', 'standard', 'compact'].includes(d.navStyle) ? d.navStyle : 'icons',
      accentTheme: normalizeSiteThemeKey(d.accentTheme),
      ...normalizeUiStyleBucket(d)
    },
    mobile: {
      cardSize: ['compact', 'normal', 'large', 'minimal', 'elevated'].includes(m.cardSize) ? m.cardSize : 'compact',
      blockDensity: ['compact', 'normal', 'spacious'].includes(m.blockDensity) ? m.blockDensity : 'compact',
      uiScale: [90, 100, 110].includes(Number(m.uiScale)) ? Number(m.uiScale) : 100,
      navStyle: (m.navStyle === 'compact') ? 'compact' : 'full',
      navLayout: validLayouts.includes(rawNavLayout) ? rawNavLayout : 'pill',
      sidebarKeepDock: Boolean(m.sidebarKeepDock),
      floatingDraggable: Boolean(m.floatingDraggable),
      accentTheme: normalizeSiteThemeKey(m.accentTheme),
      ...normalizeUiStyleBucket(m)
    }
  };
}

export function generateDecorationSvgDataUrl(dec = {}) {
  const c1 = /^#[0-9a-fA-F]{3,8}$/.test(dec.primaryColor || '') ? dec.primaryColor : '#e6c875';
  const c2 = /^#[0-9a-fA-F]{3,8}$/.test(dec.secondaryColor || '') ? dec.secondaryColor : '#0d281e';
  const sticker = String(dec.sticker || '💎').slice(0, 6);
  const title = String(dec.title || 'Украшение').slice(0, 26).replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280" viewBox="0 0 400 280"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="400" height="280" rx="20" fill="#05110c"/><rect x="10" y="10" width="380" height="260" rx="16" fill="url(#g)" fill-opacity="0.28" stroke="${c1}" stroke-width="2.5"/><circle cx="200" cy="118" r="56" fill="url(#g)" fill-opacity="0.35" stroke="${c1}" stroke-width="2"/><text x="200" y="138" text-anchor="middle" font-size="60">${sticker}</text><text x="200" y="226" text-anchor="middle" fill="#f8fafc" font-family="serif" font-weight="bold" font-size="18">${title}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
