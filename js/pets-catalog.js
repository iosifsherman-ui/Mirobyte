// =========================================================================
// BANK OF MIROBYTE V7.5.0 (Release) — Каталог питомцев, паков, корма, качалочки
//  - 20 спрайтов и 20 карточек (ровный 3:4) — прозрачные PNG
//  - 4 объёмных фольгированных бустера (pack_*_foil.png) + 3D-наклон
//  - «Клыки и лапы» — только Коты, Зайцы, Ёжики (без попугаев)
//  - Корм с разной длительностью сытости (+4ч ягодка ... +36ч амброзия)
//  - «Качалочка» (уровни 1..10): рост HP и дохода/час
// =========================================================================

export const PET_IMAGE_BASE = '../assets/pets';
export const MAX_PET_LEVEL = 10;

export const PET_FAMILIES = {
  cat:      { id: 'cat',      name: 'Коты',    icon: 'fa-cat',        color: '#f59e0b' },
  rabbit:   { id: 'rabbit',   name: 'Зайцы',   icon: 'fa-paw',        color: '#38bdf8' },
  hedgehog: { id: 'hedgehog', name: 'Ёжики',   icon: 'fa-shield-cat', color: '#10b981' },
  parrot:   { id: 'parrot',   name: 'Попугаи', icon: 'fa-feather',    color: '#c084fc' }
};

// 5 базовых редкостей (обратная шкала крафта: чем реже -> тем меньше карт)
export const DEFAULT_RARITIES = {
  common: {
    id: 'common', order: 1, label: 'Обычная', labelShort: 'Обычн.',
    baseHourly: 450, craftCost: 5, feedCost: 500, slotCost: 20000,
    reviveBase: 1200, reviveCost: 6000, quicksellValue: 1100,
    neglectFineMin: 1500, neglectFineMax: 4500,
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    glowColor: '#34d399',
    frameGradient: 'linear-gradient(135deg, #10b981 0%, #065f46 100%)'
  },
  rare: {
    id: 'rare', order: 2, label: 'Редкая', labelShort: 'Редк.',
    baseHourly: 1800, craftCost: 4, feedCost: 2000, slotCost: 75000,
    reviveBase: 5000, reviveCost: 25000, quicksellValue: 5500,
    neglectFineMin: 6000, neglectFineMax: 18000,
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
    glowColor: '#38bdf8',
    frameGradient: 'linear-gradient(135deg, #38bdf8 0%, #1d4ed8 100%)'
  },
  epic: {
    id: 'epic', order: 3, label: 'Эпическая', labelShort: 'Эпик',
    baseHourly: 7500, craftCost: 3, feedCost: 8000, slotCost: 280000,
    reviveBase: 22000, reviveCost: 110000, quicksellValue: 32000,
    neglectFineMin: 25000, neglectFineMax: 75000,
    badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-400/50',
    glowColor: '#c084fc',
    frameGradient: 'linear-gradient(135deg, #c084fc 0%, #6d28d9 100%)'
  },
  legendary: {
    id: 'legendary', order: 4, label: 'Легендарная', labelShort: 'Легенд.',
    baseHourly: 35000, craftCost: 2, feedCost: 30000, slotCost: 1100000,
    reviveBase: 95000, reviveCost: 475000, quicksellValue: 210000,
    neglectFineMin: 120000, neglectFineMax: 320000,
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/60',
    glowColor: '#fbbf24',
    frameGradient: 'linear-gradient(135deg, #fbbf24 0%, #b45309 100%)'
  },
  secret: {
    id: 'secret', order: 5, label: 'Секретная', labelShort: 'Секрет',
    baseHourly: 160000, craftCost: 1, feedCost: 120000, slotCost: 4500000,
    reviveBase: 450000, reviveCost: 2250000, quicksellValue: 1200000,
    neglectFineMin: 500000, neglectFineMax: 1200000,
    badgeClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/70',
    glowColor: '#e879f9',
    frameGradient: 'linear-gradient(135deg, #38bdf8 0%, #a855f7 50%, #ec4899 100%)'
  }
};

export const PETS_CATALOG = [
  // КОТЫ
  { id: 'cat_common',    num: 1,  family: 'cat',      rarity: 'common',    name: 'Уютный кот',          hp: 50,  skillName: 'Громкое мурчание',     skillPower: 10,  sprite: `${PET_IMAGE_BASE}/sprites/01_pet_cat_common.png`,    card: `${PET_IMAGE_BASE}/cards/01_card_cat_common.png` },
  { id: 'cat_rare',      num: 2,  family: 'cat',      rarity: 'rare',      name: 'Кот шотландец',       hp: 80,  skillName: 'Игра с клубком',       skillPower: 30,  sprite: `${PET_IMAGE_BASE}/sprites/02_pet_cat_rare.png`,      card: `${PET_IMAGE_BASE}/cards/02_card_cat_rare.png` },
  { id: 'cat_epic',      num: 3,  family: 'cat',      rarity: 'epic',      name: 'Бархатный корн',      hp: 120, skillName: 'Ночной охотник',       skillPower: 50,  sprite: `${PET_IMAGE_BASE}/sprites/03_pet_cat_epic.png`,      card: `${PET_IMAGE_BASE}/cards/03_card_cat_epic.png` },
  { id: 'cat_legendary', num: 4,  family: 'cat',      rarity: 'legendary', name: 'Золотой лев',         hp: 200, skillName: 'Золотое касание',      skillPower: 100, sprite: `${PET_IMAGE_BASE}/sprites/04_pet_cat_legendary.png`, card: `${PET_IMAGE_BASE}/cards/04_card_cat_legendary.png` },
  { id: 'cat_secret',    num: 5,  family: 'cat',      rarity: 'secret',    name: 'Космический кот',     hp: 250, skillName: 'Звёздный пылесос',     skillPower: 120, sprite: `${PET_IMAGE_BASE}/sprites/05_pet_cat_secret.png`,    card: `${PET_IMAGE_BASE}/cards/05_card_cat_secret.png` },
  // ЗАЙЦЫ
  { id: 'rabbit_common',    num: 6,  family: 'rabbit',   rarity: 'common',    name: 'Ушастый заяц',        hp: 60,  skillName: 'Быстрый скок',         skillPower: 20,  sprite: `${PET_IMAGE_BASE}/sprites/06_pet_rabbit_common.png`,    card: `${PET_IMAGE_BASE}/cards/06_card_rabbit_common.png` },
  { id: 'rabbit_rare',      num: 7,  family: 'rabbit',   rarity: 'rare',      name: 'Синий заяц',          hp: 80,  skillName: 'Быстрый скок',         skillPower: 30,  sprite: `${PET_IMAGE_BASE}/sprites/07_pet_rabbit_rare.png`,      card: `${PET_IMAGE_BASE}/cards/07_card_rabbit_rare.png` },
  { id: 'rabbit_epic',      num: 8,  family: 'rabbit',   rarity: 'epic',      name: 'Лесной заяц',         hp: 120, skillName: 'Быстрый скок',         skillPower: 50,  sprite: `${PET_IMAGE_BASE}/sprites/08_pet_rabbit_epic.png`,      card: `${PET_IMAGE_BASE}/cards/08_card_rabbit_epic.png` },
  { id: 'rabbit_legendary', num: 9,  family: 'rabbit',   rarity: 'legendary', name: 'Золотой прыгун',      hp: 200, skillName: 'Небесный прыжок',      skillPower: 100, sprite: `${PET_IMAGE_BASE}/sprites/09_pet_rabbit_legendary.png`, card: `${PET_IMAGE_BASE}/cards/09_card_rabbit_legendary.png` },
  { id: 'rabbit_secret',    num: 10, family: 'rabbit',   rarity: 'secret',    name: 'Космический прыгун',  hp: 250, skillName: 'Космический скок',     skillPower: 120, sprite: `${PET_IMAGE_BASE}/sprites/10_pet_rabbit_secret.png`,    card: `${PET_IMAGE_BASE}/cards/10_card_rabbit_secret.png` },
  // ЁЖИКИ
  { id: 'hedgehog_common',    num: 11, family: 'hedgehog', rarity: 'common',    name: 'Ёжик',                hp: 60,  skillName: 'Шуршание',             skillPower: 20,  sprite: `${PET_IMAGE_BASE}/sprites/11_pet_hedgehog_common.png`,    card: `${PET_IMAGE_BASE}/cards/11_card_hedgehog_common.png` },
  { id: 'hedgehog_rare',      num: 12, family: 'hedgehog', rarity: 'rare',      name: 'Синий ёжик',          hp: 80,  skillName: 'Быстрый шуршик',       skillPower: 30,  sprite: `${PET_IMAGE_BASE}/sprites/12_pet_hedgehog_rare.png`,      card: `${PET_IMAGE_BASE}/cards/12_card_hedgehog_rare.png` },
  { id: 'hedgehog_epic',      num: 13, family: 'hedgehog', rarity: 'epic',      name: 'Денежный ёжик',       hp: 120, skillName: 'Золотой клубок',       skillPower: 50,  sprite: `${PET_IMAGE_BASE}/sprites/13_pet_hedgehog_epic.png`,      card: `${PET_IMAGE_BASE}/cards/13_card_hedgehog_epic.png` },
  { id: 'hedgehog_legendary', num: 14, family: 'hedgehog', rarity: 'legendary', name: 'Золотой ёж',          hp: 200, skillName: 'Богатые запасы',       skillPower: 100, sprite: `${PET_IMAGE_BASE}/sprites/14_pet_hedgehog_legendary.png`, card: `${PET_IMAGE_BASE}/cards/14_card_hedgehog_legendary.png` },
  { id: 'hedgehog_secret',    num: 15, family: 'hedgehog', rarity: 'secret',    name: 'Ёж-планета',          hp: 250, skillName: 'Живая биосфера',       skillPower: 120, sprite: `${PET_IMAGE_BASE}/sprites/15_pet_hedgehog_secret.png`,    card: `${PET_IMAGE_BASE}/cards/15_card_hedgehog_secret.png` },
  // ПОПУГАИ
  { id: 'parrot_common',    num: 16, family: 'parrot',   rarity: 'common',    name: 'Попугай говорунчик',  hp: 50,  skillName: 'Весёлый лепет',        skillPower: 10,  sprite: `${PET_IMAGE_BASE}/sprites/16_pet_parrot_common.png`,    card: `${PET_IMAGE_BASE}/cards/16_card_parrot_common.png` },
  { id: 'parrot_rare',      num: 17, family: 'parrot',   rarity: 'rare',      name: 'Тропический попугай', hp: 80,  skillName: 'Тропический щебет',    skillPower: 30,  sprite: `${PET_IMAGE_BASE}/sprites/17_pet_parrot_rare.png`,      card: `${PET_IMAGE_BASE}/cards/17_card_parrot_rare.png` },
  { id: 'parrot_epic',      num: 18, family: 'parrot',   rarity: 'epic',      name: 'Волнистый попугай',   hp: 120, skillName: 'Полиглот',             skillPower: 50,  sprite: `${PET_IMAGE_BASE}/sprites/18_pet_parrot_epic.png`,      card: `${PET_IMAGE_BASE}/cards/18_card_parrot_epic.png` },
  { id: 'parrot_legendary', num: 19, family: 'parrot',   rarity: 'legendary', name: 'Какаду мудрец',       hp: 200, skillName: 'Всеобщий перевод',     skillPower: 100, sprite: `${PET_IMAGE_BASE}/sprites/19_pet_parrot_legendary.png`, card: `${PET_IMAGE_BASE}/cards/19_card_parrot_legendary.png` },
  { id: 'parrot_secret',    num: 20, family: 'parrot',   rarity: 'secret',    name: 'Птица Говорун',       hp: 260, skillName: 'Ум и сообразительность', skillPower: 130, sprite: `${PET_IMAGE_BASE}/sprites/20_pet_parrot_secret.png`,  card: `${PET_IMAGE_BASE}/cards/20_card_parrot_secret.png` }
];

export const PETS_BY_ID = Object.fromEntries(PETS_CATALOG.map(p => [p.id, p]));

// МАГАЗИН КОРМА V7.4.0 — разная длительность сытости (частичная и полная)
export const PET_FOOD_SHOP = [
  {
    id: 'food_berry',
    name: 'Лесная ягодка',
    emoji: '🫐',
    icon: 'fa-apple-whole',
    satietyHours: 4,
    hpRestorePct: 20,
    price: 200,
    packQty: 1,
    desc: 'Лёгкий перекус: +4 часа сытости и +20% HP для любого питомца',
    accent: 'from-sky-500/20 to-indigo-900/30 border-sky-400/40 text-sky-300'
  },
  {
    id: 'food_carrot',
    name: 'Хрустящая морковка',
    emoji: '🥕',
    icon: 'fa-carrot',
    satietyHours: 8,
    hpRestorePct: 40,
    price: 450,
    packQty: 1,
    desc: 'Свежий перекус: +8 часов сытости и +40% HP для любого питомца',
    accent: 'from-emerald-500/20 to-emerald-900/30 border-emerald-400/40 text-emerald-300'
  },
  {
    id: 'food_mix',
    name: 'Сытный микс',
    emoji: '🥗',
    icon: 'fa-bowl-food',
    satietyHours: 14,
    hpRestorePct: 65,
    price: 1200,
    packQty: 1,
    desc: 'Полноценная порция: +14 часов сытости и +65% HP',
    accent: 'from-teal-500/20 to-teal-900/30 border-teal-400/40 text-teal-300'
  },
  {
    id: 'food_royal',
    name: 'Королевский ужин',
    emoji: '🍖',
    icon: 'fa-drumstick-bite',
    satietyHours: 24,
    hpRestorePct: 100,
    price: 3500,
    packQty: 1,
    desc: 'Полная сытость на 24 часа и восстановление 100% HP',
    accent: 'from-amber-500/20 to-amber-900/30 border-amber-400/45 text-amber-300'
  },
  {
    id: 'food_ambrosia',
    name: 'Космо-амброзия',
    emoji: '✨',
    icon: 'fa-sparkles',
    satietyHours: 36,
    hpRestorePct: 100,
    price: 9500,
    packQty: 1,
    desc: 'Сверхсытость на 36 часов (1,5 суток) и 100% HP даже для Секретных',
    accent: 'from-fuchsia-500/20 to-purple-950/40 border-fuchsia-400/50 text-fuchsia-200'
  }
];

export const PET_FOOD_BY_ID = Object.fromEntries(PET_FOOD_SHOP.map(f => [f.id, f]));

// ПЬЕДЕСТАЛЫ ДЛЯ ВИТРИНЫ ПРОФИЛЯ (#/profile/ник)
export const PET_PEDESTALS_SHOP = [
  {
    id: 'pedestal_emerald',
    name: 'Изумрудный подиум',
    price: 25000,
    desc: 'Классическая мраморная подставка с мягким изумрудным свечением',
    gradient: 'linear-gradient(135deg, #065f46 0%, #10b981 50%, #022c22 100%)',
    borderColor: '#34d399',
    icon: 'fa-gem'
  },
  {
    id: 'pedestal_gold',
    name: 'Золотой трон',
    price: 120000,
    desc: 'Императорский пьедестал из слитков Казны Банка Миробайт',
    gradient: 'linear-gradient(135deg, #92400e 0%, #fbbf24 50%, #451a03 100%)',
    borderColor: '#fbbf24',
    icon: 'fa-crown'
  },
  {
    id: 'pedestal_crystal',
    name: 'Хрустальный алтарь',
    price: 350000,
    desc: 'Прозрачные сапфировые грани с холодным северным сиянием',
    gradient: 'linear-gradient(135deg, #1e3a8a 0%, #38bdf8 50%, #0c1938 100%)',
    borderColor: '#38bdf8',
    icon: 'fa-snowflake'
  },
  {
    id: 'pedestal_cosmos',
    name: 'Космическая орбита',
    price: 950000,
    desc: 'Левитирующее кольцо сингулярности для самых редких питомцев',
    gradient: 'linear-gradient(135deg, #581c87 0%, #e879f9 50%, #090314 100%)',
    borderColor: '#e879f9',
    icon: 'fa-meteor'
  }
];

export const DEFAULT_PETS_CONFIG = {
  enabled: true,
  shopEnabled: true,
  craftEnabled: true,
  marketEnabled: true,
  cardsPerPack: 5,
  marketFeePercent: 5,
  fedDurationHours: 24,
  hpDrainPerHour: 10,
  reviveMultiplier: 5,
  returnToCardMultiplier: 3.5,
  startSlotsConfig: ['common', 'common', 'rare'],
  maxSlots: 12,
  slotRefundPercent: 60,
  incomeBonuses: { common: 0, rare: 0, epic: 0, legendary: 1.5, secret: 5.0 },
  autoFeed: {
    tempPrice: 100000000,
    tempDurationHours: 168,
    tempMaxFeedings: 50,
    permPrice: 1000000000,
    triggerBeforeHours: 2
  },
  rarities: DEFAULT_RARITIES,
  packs: {
    common_pack: {
      id: 'common_pack', order: 1, enabled: true,
      name: 'Лесной след',
      subtitle: 'Стартовый бустер • Коты, зайцы, ёжики, попугаи',
      basePrice: 15000, cardsCount: 5, guaranteedRarity: 'common',
      allowedFamilies: ['cat', 'rabbit', 'hedgehog', 'parrot'],
      odds: { common: 84, rare: 15, epic: 1, legendary: 0, secret: 0 },
      coverArt: {
        theme: 'forest', badge: '5 КАРТ • 1× ОБЫЧН.', foilAccent: '#34d399',
        bgGradient: 'radial-gradient(circle at 25% 20%, #10b981 0%, #065f46 46%, #022c22 100%)',
        packImage: `${PET_IMAGE_BASE}/packs/pack_common_foil.png`,
        pixelIcon: `${PET_IMAGE_BASE}/packs/pack_common_pixel.png`
      }
    },
    rare_pack: {
      id: 'rare_pack', order: 2, enabled: true,
      name: 'Клыки и лапы',
      subtitle: 'Только Коты, Зайцы и Ёжики (без попугаев)',
      basePrice: 85000, cardsCount: 5, guaranteedRarity: 'rare',
      allowedFamilies: ['cat', 'rabbit', 'hedgehog'],
      odds: { common: 62, rare: 33, epic: 5, legendary: 0, secret: 0 },
      coverArt: {
        theme: 'sky', badge: '5 КАРТ • 1× РЕДК.', foilAccent: '#38bdf8',
        bgGradient: 'radial-gradient(circle at 75% 25%, #0ea5e9 0%, #1e40af 50%, #0c1938 100%)',
        packImage: `${PET_IMAGE_BASE}/packs/pack_rare_foil.png`,
        pixelIcon: `${PET_IMAGE_BASE}/packs/pack_rare_pixel.png`
      }
    },
    epic_pack: {
      id: 'epic_pack', order: 3, enabled: true,
      name: 'Стая рассвета',
      subtitle: 'Гарант Редкая • Все семейства • 0,1% Секрет',
      basePrice: 450000, cardsCount: 5, guaranteedRarity: 'rare',
      allowedFamilies: ['cat', 'rabbit', 'hedgehog', 'parrot'],
      odds: { common: 0, rare: 85.5, epic: 13, legendary: 1.4, secret: 0.1 },
      coverArt: {
        theme: 'dawn', badge: '5 КАРТ • 1× РЕДКАЯ', foilAccent: '#c084fc',
        bgGradient: 'radial-gradient(circle at 50% 18%, #a855f7 0%, #581c87 48%, #1e0a33 100%)',
        packImage: `${PET_IMAGE_BASE}/packs/pack_epic_foil.png`,
        pixelIcon: `${PET_IMAGE_BASE}/packs/pack_epic_pixel.png`
      }
    },
    cosmic_singularity: {
      id: 'cosmic_singularity', order: 4, enabled: true,
      name: 'Космо-Сингулярность',
      subtitle: 'Гарант Эпик • 0,8% Секрет',
      basePrice: 2800000, cardsCount: 5, guaranteedRarity: 'epic',
      allowedFamilies: ['cat', 'rabbit', 'hedgehog', 'parrot'],
      odds: { common: 0, rare: 35, epic: 56, legendary: 8.3, secret: 0.7 },
      coverArt: {
        theme: 'cosmos', badge: '5 КАРТ • 1× ЭПИК', foilAccent: '#fbbf24',
        bgGradient: 'radial-gradient(circle at 30% 20%, #e879f9 0%, #3b0764 46%, #090314 100%)',
        packImage: `${PET_IMAGE_BASE}/packs/pack_cosmic_foil.png`,
        pixelIcon: `${PET_IMAGE_BASE}/packs/pack_cosmic_pixel.png`
      }
    }
  }
};

export function calcPetMaxHp(pet, level = 1) {
  if (!pet) return 50;
  const lvl = Math.max(1, Math.min(MAX_PET_LEVEL, Math.round(Number(level || 1))));
  return Math.round(Number(pet.hp || 50) * (1 + (lvl - 1) * 0.12));
}

export function calcPetHourlyIncome(pet, rarities = DEFAULT_RARITIES, level = 1) {
  if (!pet) return 0;
  const r = rarities?.[pet.rarity] || DEFAULT_RARITIES[pet.rarity];
  if (!r) return 0;
  const lvl = Math.max(1, Math.min(MAX_PET_LEVEL, Math.round(Number(level || 1))));
  const base = r.baseHourly * (1 + (Number(pet.hp || 0) + Number(pet.skillPower || 0)) / 400);
  return Math.round(base * (1 + (lvl - 1) * 0.15));
}

export function calcTrainCost(pet, currentLevel = 1, rarities = DEFAULT_RARITIES) {
  if (!pet) return 5000;
  const r = rarities?.[pet.rarity] || DEFAULT_RARITIES[pet.rarity];
  const lvl = Math.max(1, Math.min(MAX_PET_LEVEL - 1, Math.round(Number(currentLevel || 1))));
  return Math.round((r?.baseHourly || 450) * 8 * Math.pow(1.45, lvl - 1));
}

export function calcPackQuicksellEV(pack, rarities = DEFAULT_RARITIES) {
  if (!pack || !pack.odds) return 0;
  const gRar = rarities[pack.guaranteedRarity] || DEFAULT_RARITIES[pack.guaranteedRarity];
  const guaranteedEv = gRar ? Number(gRar.quicksellValue || 0) : 0;
  const randomCount = Math.max(0, Number(pack.cardsCount || 5) - 1);
  let oneRandomEv = 0;
  let totalWeight = 0;
  Object.entries(pack.odds).forEach(([rarId, pct]) => {
    const w = Number(pct || 0);
    if (w > 0 && rarities[rarId]) {
      totalWeight += w;
      oneRandomEv += w * Number(rarities[rarId].quicksellValue || 0);
    }
  });
  if (totalWeight > 0) oneRandomEv /= totalWeight;
  return Math.round(guaranteedEv + randomCount * oneRandomEv);
}

export function getCraftCost(rarity, config = DEFAULT_PETS_CONFIG) {
  const r = config?.rarities?.[rarity] || DEFAULT_RARITIES[rarity];
  return Math.max(1, Math.round(Number(r?.craftCost ?? 5)));
}

export function getFeedCost(rarity, config = DEFAULT_PETS_CONFIG) {
  const r = config?.rarities?.[rarity] || DEFAULT_RARITIES[rarity];
  return Math.max(100, Math.round(Number(r?.feedCost || 500)));
}

export function getSlotCostByRarity(rarity, config = DEFAULT_PETS_CONFIG) {
  const r = config?.rarities?.[rarity] || DEFAULT_RARITIES[rarity];
  return Math.max(5000, Math.round(Number(r?.slotCost || 20000)));
}

export function getSlotSellRefundByRarity(rarityId, config = DEFAULT_PETS_CONFIG) {
  const cost = getSlotCostByRarity(rarityId, config);
  const pct = Math.max(10, Math.min(95, Number(config?.slotRefundPercent ?? DEFAULT_PETS_CONFIG.slotRefundPercent ?? 60)));
  return {
    refund: Math.max(0, Math.round(cost * (pct / 100))),
    percent: pct,
    baseCost: cost
  };
}

export function getReviveCost(rarity, config = DEFAULT_PETS_CONFIG) {
  const r = config?.rarities?.[rarity] || DEFAULT_RARITIES[rarity];
  if (!r) return 6000;
  if (Number.isFinite(Number(r.reviveCost))) return Math.round(Number(r.reviveCost));
  const mult = Number(config?.reviveMultiplier || 5);
  return Math.round(Number(r.reviveBase || 1200) * mult);
}

export function formatBaityShort(n) {
  return Math.round(Number(n || 0)).toLocaleString('ru-RU') + ' ฿';
}

const TRAIN_RARITY_TIME_MULT = {
  common: 1,
  rare: 2,
  epic: 4,
  legendary: 8,
  secret: 16
};

// Длительность тренировки в Качалочке (мс):
// 1-й уровень обычного = 5 минут; растёт с редкостью и уровнем по формуле (как в Промыслах)
export function calcTrainDurationMs(pet, currentLevel = 1) {
  if (!pet) return 5 * 60 * 1000;
  const lvl = Math.max(1, Math.min(MAX_PET_LEVEL - 1, Math.round(Number(currentLevel || 1))));
  const rMult = TRAIN_RARITY_TIME_MULT[pet.rarity] || 1;
  const minutes = Math.round(5 * rMult * Math.pow(1.6, lvl - 1));
  return minutes * 60 * 1000;
}

// Компенсация при отдаче питомца в приют (освобождение слота + небольшой процент возврата)
export function calcShelterRefund(petInstance, config = DEFAULT_PETS_CONFIG) {
  const def = PETS_BY_ID[petInstance?.petId];
  if (!def) return 0;
  const r = config?.rarities?.[def.rarity] || DEFAULT_RARITIES[def.rarity];
  const craftBase = getCraftCost(def.rarity, config) * Number(r?.quicksellValue || 1100);
  const lvl = Math.max(1, Math.min(MAX_PET_LEVEL, Math.round(Number(petInstance?.level || 1))));
  let trainInvested = 0;
  for (let l = 1; l < lvl; l++) {
    trainInvested += calcTrainCost(def, l, config?.rarities || DEFAULT_RARITIES);
  }
  return Math.round(craftBase * 0.35 + trainInvested * 0.25);
}

// Стоимость возврата выращенного питомца в коллекцию карт (3–4x от обычной продажи карты)
export function calcReturnToCardCost(petDef, config = DEFAULT_PETS_CONFIG) {
  if (!petDef) return 5000;
  const rarityKey = typeof petDef === 'string' ? petDef : petDef.rarity;
  const r = config?.rarities?.[rarityKey] || DEFAULT_RARITIES[rarityKey];
  const mult = Math.max(3, Math.min(4, Number(config?.returnToCardMultiplier || 3.5)));
  return Math.max(1000, Math.round(Number(r?.quicksellValue || 1100) * mult));
}

// Постоянный экономический бонус активных живых питомцев (Легендарный +1.5%, Секретный +5%)
export function calcActivePetBonusPct(petsArr = [], config = DEFAULT_PETS_CONFIG) {
  const bonuses = { ...DEFAULT_PETS_CONFIG.incomeBonuses, ...(config?.incomeBonuses || {}) };
  let totalPct = 0;
  let legendaryCount = 0;
  let secretCount = 0;
  (Array.isArray(petsArr) ? petsArr : Object.values(petsArr || {})).forEach(p => {
    if (!p || p.status === 'knocked_out' || Number(p.hp ?? 1) <= 0) return;
    const def = PETS_BY_ID[p.petId];
    if (!def) return;
    const pct = Math.max(0, Number(bonuses[def.rarity] || 0));
    if (pct > 0) totalPct += pct;
    if (def.rarity === 'legendary') legendaryCount++;
    if (def.rarity === 'secret') secretCount++;
  });
  return { totalBonusPct: Math.round(totalPct * 100) / 100, legendaryCount, secretCount };
}
