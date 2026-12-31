// =========================================================================
// BANK OF MIROBYTE V7.5.0 (Release) — Модуль Питомцев и Стикерпаков (/pets/)
//  - Интерактивное вскрытие пака: срез верхней кромки свайпом + перелистывание стопки карт
//  - 3 вкладки в магазине: Стикерпаки (пиксель-арт 16×16), Корм, Пьедесталы для профиля
//  - Инверсированный крафт по редкости: 5 / 4 / 3 / 2 / 1 карта + фильтр «Можно создать»
//  - Мультивыбор карточек по долгому зажатию (450мс) как в Telegram; обычный тап открывает осмотр
//  - Топ-20 с кэшем 5 минут
// =========================================================================

import {
  DEFAULT_PETS_CONFIG,
  DEFAULT_RARITIES,
  PETS_CATALOG,
  PETS_BY_ID,
  PET_FAMILIES,
  PET_FOOD_SHOP,
  PET_FOOD_BY_ID,
  PET_PEDESTALS_SHOP,
  MAX_PET_LEVEL,
  calcPetMaxHp,
  calcPetHourlyIncome,
  calcTrainCost,
  calcTrainDurationMs,
  calcShelterRefund,
  calcReturnToCardCost,
  calcActivePetBonusPct,
  getCraftCost,
  getFeedCost,
  getSlotCostByRarity,
  getSlotSellRefundByRarity,
  getReviveCost,
  formatBaityShort
} from './pets-catalog.js';
import { validatePetName } from './pets-profanity.js';
import { SECURITY_CONFIG, isBackendApiConfigured } from './security-config.js';

export const APP_VERSION_PETS = '7.5.0';
const TOP20_CACHE_KEY = 'mb_pets_top20_cache_v1';
const TOP20_CACHE_TTL_MS = 5 * 60 * 1000;
const STATE_CACHE_KEY = 'mb_pets_state_cache_v75';
const HONORS_SYNC_KEY = 'mb_pets_honors_summary_v1';
const SHOWCASE_SYNC_KEY = 'mb_profile_pet_showcase_v1';
const SESSION_USER_KEY = 'mirobyte_active_user';
const RARITY_ORDER_LIST = ['common', 'rare', 'epic', 'legendary', 'secret'];

const state = {
  tab: 'shop',
  shopSubTab: 'packs', // packs | food | pedestals
  config: structuredClone(DEFAULT_PETS_CONFIG),
  username: null,
  balance: 0,
  cards: {},
  pets: [],
  slots: ['common', 'common', 'rare'],
  foodInventory: {},        // { foodId: count }
  ownedPedestals: ['pedestal_emerald'],
  showcase: { petInstanceId: null, pedestalId: 'pedestal_emerald' },
  discoveredPets: new Set(),
  marketListings: [],
  top20: [],
  top20UpdatedAt: 0,
  selectedCards: new Map(), // petId -> qty to sell
  packFlipped: false,
  selectMode: false,
  invFilterFamily: 'all',
  invFilterRarity: 'all',
  craftOnlyReady: true,
  catFilterFamily: 'all',
  catFilterRarity: 'all',
  mktFilterFamily: 'all',
  mktFilterRarity: 'all',
  mktSort: 'newest',
  mktOnlyMine: false,
  mktFilterType: 'all',
  autoFeed: null,
  freePacks: {},
  serverMode: false,
  mobileMoreOpen: false,
  pendingRenamePetId: null,
  pendingListPetId: null,
  // Интерактивное вскрытие пака
  ripSession: null, // { pack, cards, stage: 'rip'|'stack'|'summary', stackIdx: 0 }
  toastTimer: null
};

// -------------------- УТИЛИТЫ --------------------
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function getRarity(id) {
  return state.config?.rarities?.[id] || DEFAULT_RARITIES[id] || DEFAULT_RARITIES.common;
}
function getHourMs() { return 3600000; }

function showToast(msg, type = 'info') {
  const box = document.getElementById('petsToast');
  if (!box) return;
  const styles = {
    success: 'border-emerald-400/70 bg-emerald-950/95 text-emerald-100',
    error:   'border-rose-500/70 bg-rose-950/95 text-rose-100',
    warn:    'border-amber-400/70 bg-amber-950/95 text-amber-100',
    info:    'border-bank-gold/60 bg-bank-darkest/95 text-emerald-100'
  };
  box.className = `fixed bottom-20 md:bottom-16 left-1/2 -translate-x-1/2 z-[140] max-w-md w-[92vw] px-4 py-2.5 rounded-2xl border shadow-2xl text-xs sm:text-sm font-semibold backdrop-blur-md transition-all ${styles[type] || styles.info}`;
  box.textContent = msg;
  box.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => box.classList.add('hidden'), 3400);
}

function getActiveUsername() {
  try {
    for (const k of [SESSION_USER_KEY, 'mb_current_user', 'currentUser', 'mirobyte_current_user', 'mb_logged_user']) {
      const v = localStorage.getItem(k);
      if (v && v.trim()) return v.trim().toLowerCase();
    }
    const sess = JSON.parse(localStorage.getItem('mb_auth_session_v1') || 'null');
    if (sess?.username) return String(sess.username).trim().toLowerCase();
  } catch (e) {}
  return null;
}

// -------------------- FIREBASE RTDB (РЕАЛЬНАЯ БАЗА ДАННЫХ) --------------------
let fbDb = null;

function initFirebaseDb() {
  if (fbDb) return fbDb;
  if (typeof window === 'undefined' || !window.firebase) return null;
  const extraFb = SECURITY_CONFIG.firebaseExtraConfig || {};
  const firebaseConfig = {
    databaseURL: 'https://mirobyte-bank-default-rtdb.firebaseio.com',
    ...(extraFb.apiKey ? { apiKey: extraFb.apiKey } : {}),
    ...(extraFb.authDomain ? { authDomain: extraFb.authDomain } : {}),
    ...(extraFb.projectId ? { projectId: extraFb.projectId } : {}),
    ...(extraFb.messagingSenderId ? { messagingSenderId: extraFb.messagingSenderId } : {}),
    ...(extraFb.appId ? { appId: extraFb.appId } : {})
  };
  if (!window.firebase.apps.length) {
    window.firebase.initializeApp(firebaseConfig);
  }
  fbDb = window.firebase.database();
  return fbDb;
}

function requireAuth() {
  if (!state.username) {
    document.getElementById('petsAuthGateBanner')?.classList.remove('hidden');
    showToast('Войдите в счёт Банка Миробайт, чтобы совершать операции.', 'error');
    return false;
  }
  return true;
}

async function atomicAdjustBalance(delta, reserveDelta = 0) {
  if (!requireAuth()) return { ok: false, error: 'Требуется вход в счёт.' };
  const db = initFirebaseDb();
  if (!db) return { ok: false, error: 'Нет подключения к базе данных Firebase.' };
  const amount = Math.round(Number(delta || 0));
  if (amount !== 0) {
    const res = await db.ref(`bankData/users/${state.username}/balance`).transaction((cur) => {
      const base = Number(cur || 0);
      const next = Math.round(base + amount);
      if (amount < 0 && next < 0) return; // Отмена транзакции при нехватке средств
      return next;
    });
    if (!res.committed) {
      return { ok: false, error: 'Недостаточно средств на реальном счёте.' };
    }
    state.balance = Math.round(Number(res.snapshot.val() || 0));
  }
  const rDelta = Math.round(Number(reserveDelta || 0));
  if (rDelta > 0) {
    db.ref('bankData/bankReserve').transaction((cur) => Math.round(Number(cur || 0) + rDelta)).catch(() => {});
  }
  return { ok: true, balance: state.balance };
}

function syncHonorsSummary() {
  if (!state.username) return;
  try {
    const secretIds = ['cat_secret', 'rabbit_secret', 'hedgehog_secret', 'parrot_secret'];
    const maxPetLevel = state.pets.reduce((m, p) => Math.max(m, Number(p?.level || 1)), 0);
    const hasSecret = secretIds.some(id => state.discoveredPets.has(id));
    localStorage.setItem(HONORS_SYNC_KEY, JSON.stringify({
      username: state.username,
      petsCount: state.pets.length,
      uniqueCardsCount: state.discoveredPets.size,
      maxPetLevel,
      hasSecret,
      updatedAt: Date.now()
    }));
  } catch (e) {}
}

async function persistPetsState() {
  syncDiscovered();
  syncShowcaseToProfileStorage();
  syncHonorsSummary();
  saveStateCache();
  if (!state.username || state.serverMode) return;
  const db = initFirebaseDb();
  if (!db) return;
  const cleanCards = {};
  Object.entries(state.cards || {}).forEach(([k, v]) => {
    const n = Math.max(0, Math.round(Number(v || 0)));
    if (n > 0 && PETS_BY_ID[k]) cleanCards[k] = n;
  });
  const cleanFood = {};
  Object.entries(state.foodInventory || {}).forEach(([k, v]) => {
    const n = Math.max(0, Math.round(Number(v || 0)));
    if (n > 0 && PET_FOOD_BY_ID[k]) cleanFood[k] = n;
  });
  const payload = {
    cards: cleanCards,
    pets: state.pets,
    slots: state.slots,
    foodInventory: cleanFood,
    ownedPedestals: state.ownedPedestals,
    showcase: state.showcase,
    discoveredPets: Array.from(state.discoveredPets),
    updatedAt: Date.now()
  };
  await db.ref(`petsData/${state.username}`).set(payload);

  // Обновляем публичную строку для Топ-20 питомников
  const totalHourly = state.pets.reduce((acc, pet) => {
    const live = computePetLiveStats(pet);
    return acc + (!live.isDead ? live.hourlyIncome : 0);
  }, 0);
  db.ref(`petsTop20/${state.username}`).set({
    username: state.username,
    petsCount: state.pets.length,
    hourlyIncome: Math.round(totalHourly),
    bestRarity: getBestRarity(state.pets),
    updatedAt: Date.now()
  }).catch(() => {});
}

function subscribeFirebaseLive() {
  const db = initFirebaseDb();
  if (!db) return;

  // Глобальная конфигурация админа
  db.ref('petsConfig').on('value', (snap) => {
    const cfg = snap.val();
    if (cfg && typeof cfg === 'object') {
      state.config = {
        ...DEFAULT_PETS_CONFIG,
        ...cfg,
        rarities: { ...DEFAULT_RARITIES, ...(cfg.rarities || {}) },
        packs: { ...DEFAULT_PETS_CONFIG.packs, ...(cfg.packs || {}) }
      };
      renderAll();
    }
  });

  // Общий P2P-рынок всех игроков
  db.ref('petsMarket').on('value', (snap) => {
    const val = snap.val() || {};
    state.marketListings = Object.entries(val)
      .filter(([, l]) => l && l.petId && Number(l.price) >= 1000)
      .map(([id, l]) => ({ id, ...l }))
      .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    saveStateCache();
    renderMarket();
  });

  if (!state.username) return;

  // Реальный баланс счёта из bankData/users/{uKey}/balance
  db.ref(`bankData/users/${state.username}/balance`).on('value', (snap) => {
    state.balance = Math.round(Number(snap.val() || 0));
    saveStateCache();
    renderHeaderStats();
    if (state.tab === 'shop') renderShop();
  });

  // Реальные данные питомника игрока из petsData/{uKey}
  db.ref(`petsData/${state.username}`).on('value', (snap) => {
    const raw = snap.val();
    if (raw && typeof raw === 'object') {
      state.cards = (raw.cards && typeof raw.cards === 'object') ? raw.cards : {};
      state.pets = Array.isArray(raw.pets) ? raw.pets : (raw.pets && typeof raw.pets === 'object' ? Object.values(raw.pets) : []);
      state.slots = normalizeSlots(raw.slots);
      state.autoFeed = data.autoFeed || state.autoFeed || null;
      state.foodInventory = (raw.foodInventory && typeof raw.foodInventory === 'object') ? raw.foodInventory : {};
      state.ownedPedestals = Array.isArray(raw.ownedPedestals) && raw.ownedPedestals.length ? raw.ownedPedestals : ['pedestal_emerald'];
      state.showcase = raw.showcase || { petInstanceId: state.pets[0]?.id || null, pedestalId: 'pedestal_emerald' };
      state.discoveredPets = new Set(Array.isArray(raw.discoveredPets) ? raw.discoveredPets : []);
    } else {
      // Новый пользователь в питомнике: стартовые 3 слота, 0 карт, 0 питомцев
      state.cards = {};
      state.pets = [];
      state.slots = [...(state.config.startSlotsConfig || ['common', 'common', 'rare'])];
      state.foodInventory = {};
      state.ownedPedestals = ['pedestal_emerald'];
      state.showcase = { petInstanceId: null, pedestalId: 'pedestal_emerald' };
      state.discoveredPets = new Set();
    }
    syncDiscovered();
    syncShowcaseToProfileStorage();
    syncHonorsSummary();
    saveStateCache();
    renderAll();
    if (!state.serverMode) setTimeout(() => runLocalAutoFeedCycle({ silent: true }), 1200);
  });
}

function getActiveSessionHeaders() {
  const headers = {};
  try {
    const active = JSON.parse(localStorage.getItem('mb_active_session_v1') || sessionStorage.getItem('mb_active_session_v1') || 'null');
    if (active && active.userKey && active.sessionId && active.sessionToken) {
      headers['X-Session-User'] = encodeURIComponent(String(active.userKey));
      headers['X-Session-Id'] = String(active.sessionId);
      headers['X-Session-Token'] = String(active.sessionToken);
    }
    const legacy = JSON.parse(localStorage.getItem('mb_auth_session_v1') || 'null');
    const tok = legacy?.token || '';
    if (tok) headers['Authorization'] = `Bearer ${tok}`;
  } catch (e) {}
  return headers;
}

async function apiCall(path, options = {}) {
  const base = (SECURITY_CONFIG.apiBaseUrl || '').replace(/\/+$/, '');
  const res = await fetch(`${base}${path}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getActiveSessionHeaders(),
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// -------------------- СЛОТЫ ПО РЕДКОСТИ --------------------
function normalizeSlots(rawSlots) {
  if (Array.isArray(rawSlots) && rawSlots.length > 0) {
    return rawSlots.map(s => (DEFAULT_RARITIES[s] ? s : 'common'));
  }
  return [...(state.config.startSlotsConfig || ['common', 'common', 'rare'])];
}

function findFreeSlotForRarity(petRarity) {
  const needOrd = getRarity(petRarity).order || 1;
  const indexed = state.slots.map((rar, idx) => ({ idx, rar, ord: getRarity(rar).order || 1 })).sort((a, b) => a.ord - b.ord);
  const usedIdx = new Set();
  const petsSorted = [...state.pets].sort((a, b) =>
    (getRarity(PETS_BY_ID[b.petId]?.rarity).order || 1) - (getRarity(PETS_BY_ID[a.petId]?.rarity).order || 1)
  );
  for (const p of petsSorted) {
    const pOrd = getRarity(PETS_BY_ID[p.petId]?.rarity).order || 1;
    const slot = indexed.find(s => !usedIdx.has(s.idx) && s.ord >= pOrd);
    if (slot) usedIdx.add(slot.idx);
  }
  return indexed.find(s => !usedIdx.has(s.idx) && s.ord >= needOrd) || null;
}

function getSlotAllocation() {
  const slots = state.slots.map((rar, idx) => ({ idx, rar, ord: getRarity(rar).order || 1, pet: null }));
  const sorted = [...slots].sort((a, b) => a.ord - b.ord);
  const petsSorted = [...state.pets].sort((a, b) =>
    (getRarity(PETS_BY_ID[b.petId]?.rarity).order || 1) - (getRarity(PETS_BY_ID[a.petId]?.rarity).order || 1)
  );
  for (const p of petsSorted) {
    const pOrd = getRarity(PETS_BY_ID[p.petId]?.rarity).order || 1;
    const target = sorted.find(s => !s.pet && s.ord >= pOrd) || sorted.find(s => !s.pet);
    if (target) target.pet = p;
  }
  return slots;
}

// -------------------- СИНХРОНИЗАЦИЯ ВИТРИНЫ ПРОФИЛЯ --------------------
function syncShowcaseToProfileStorage() {
  const pet = state.pets.find(p => p.id === state.showcase.petInstanceId) || state.pets[0] || null;
  const def = pet ? PETS_BY_ID[pet.petId] : null;
  const ped = PET_PEDESTALS_SHOP.find(p => p.id === state.showcase.pedestalId) || PET_PEDESTALS_SHOP[0];
  try {
    localStorage.setItem(SHOWCASE_SYNC_KEY, JSON.stringify({
      petInstanceId: pet?.id || null,
      petId: pet?.petId || null,
      petName: pet?.name || def?.name || null,
      petSprite: def ? def.sprite.replace('../', './') : null,
      petRarity: def?.rarity || null,
      pedestalId: ped?.id || 'pedestal_emerald',
      pedestalName: ped?.name || 'Изумрудный подиум',
      pedestalGradient: ped?.gradient || ''
    }));
  } catch (e) {}
}

// -------------------- КЭШ И СИНХРОНИЗАЦИЯ --------------------
function syncDiscovered() {
  for (const id of Object.keys(state.cards)) {
    if (Number(state.cards[id] || 0) > 0) state.discoveredPets.add(id);
  }
  for (const p of state.pets) if (p?.petId) state.discoveredPets.add(p.petId);
}

function saveStateCache() {
  try {
    const payload = {
      ts: Date.now(),
      username: state.username,
      balance: state.balance,
      cards: state.cards,
      pets: state.pets,
      slots: state.slots,
      foodInventory: state.foodInventory,
      ownedPedestals: state.ownedPedestals,
      showcase: state.showcase,
      discoveredPets: [...state.discoveredPets],
      marketListings: state.marketListings
    };
    localStorage.setItem(STATE_CACHE_KEY, JSON.stringify(payload));
  } catch (e) {}
}

function hydrateStateCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(STATE_CACHE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return false;
    if (state.username && raw.username && raw.username !== state.username) return false;
    state.balance = Math.round(Number(raw.balance || 0));
    state.cards = raw.cards || {};
    state.pets = Array.isArray(raw.pets) ? raw.pets : [];
    state.slots = normalizeSlots(raw.slots);
    state.foodInventory = raw.foodInventory || {};
    state.ownedPedestals = Array.isArray(raw.ownedPedestals) && raw.ownedPedestals.length ? raw.ownedPedestals : ['pedestal_emerald'];
    state.showcase = raw.showcase || { petInstanceId: null, pedestalId: 'pedestal_emerald' };
    state.discoveredPets = new Set(Array.isArray(raw.discoveredPets) ? raw.discoveredPets : []);
    state.marketListings = Array.isArray(raw.marketListings) ? raw.marketListings : [];
    return true;
  } catch (e) { return false; }
}

// -------------------- ТОП-50 С КЭШЕМ 5 МИНУТ --------------------
function loadTop20Cache() {
  try {
    const raw = JSON.parse(localStorage.getItem(TOP20_CACHE_KEY) || 'null');
    if (raw && Array.isArray(raw.items) && (Date.now() - Number(raw.savedAt || 0)) < TOP20_CACHE_TTL_MS) {
      state.top20 = raw.items;
      state.top20UpdatedAt = Number(raw.savedAt);
      return true;
    }
  } catch (e) {}
  return false;
}

function saveTop20Cache(items) {
  const savedAt = Date.now();
  state.top20 = items.slice(0, 20);
  state.top20UpdatedAt = savedAt;
  try { localStorage.setItem(TOP20_CACHE_KEY, JSON.stringify({ savedAt, items: state.top20 })); } catch (e) {}
}

async function refreshTop20(force = false) {
  if (!force && loadTop20Cache()) { renderTop20(); return; }
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/top20');
      saveTop20Cache(Array.isArray(data.items) ? data.items : []);
      renderTop20();
      return;
    } catch (e) {}
  }
  try {
    const db = initFirebaseDb();
    if (db) {
      const snap = await db.ref('petsTop20').once('value');
      const val = snap.val() || {};
      const items = Object.values(val)
        .filter(x => x && x.username)
        .sort((a, b) => Number(b.hourlyIncome || 0) - Number(a.hourlyIncome || 0))
        .slice(0, 20);
      saveTop20Cache(items);
      renderTop20();
      return;
    }
  } catch (e) {}
  renderTop20();
}

function getBestRarity(pets) {
  let best = 'common', bestOrd = 0;
  for (const p of pets || []) {
    const ord = getRarity(PETS_BY_ID[p.petId]?.rarity).order || 0;
    if (ord > bestOrd) { bestOrd = ord; best = PETS_BY_ID[p.petId].rarity; }
  }
  return best;
}

// -------------------- СЫТОСТЬ, HP, ДОХОД --------------------
function computePetLiveStats(pet, now = Date.now()) {
  const def = PETS_BY_ID[pet.petId];
  const lvl = Math.max(1, Math.min(MAX_PET_LEVEL, Math.round(Number(pet.level || 1))));
  const maxHp = calcPetMaxHp(def, lvl);
  const hourly = calcPetHourlyIncome(def, state.config.rarities, lvl);
  const fedHours = Number(pet.fedDurationHours || state.config.fedDurationHours || 24);
  const baseFedMs = fedHours * getHourMs();
  const lastFed = Number(pet.lastFedAt || now);
  const computedFedUntil = lastFed + baseFedMs;
  const fedUntil = Math.max(Number(pet.fedUntil || 0), computedFedUntil);
  const lastClaim = Number(pet.lastIncomeClaimAt || lastFed);
  const drainPerHour = Number(state.config.hpDrainPerHour || 10);

  const fedLeftMs = Math.max(0, fedUntil - now);
  const isFed = fedLeftMs > 0;
  const starvingMs = Math.max(0, now - fedUntil);
  const hpLost = Math.floor((starvingMs / getHourMs()) * drainPerHour);
  const storedHp = Number(pet.hp ?? maxHp);
  const hp = pet.status === 'knocked_out' ? 0 : Math.max(0, Math.min(maxHp, storedHp - hpLost));
  const isDead = hp <= 0 || pet.status === 'knocked_out';

  const effectiveEnd = Math.min(now, fedUntil);
  const incomeHours = isDead ? 0 : Math.max(0, (effectiveEnd - lastClaim) / getHourMs());
  const pendingIncome = Math.round(incomeHours * hourly);
  const satietyPct = Math.max(0, Math.min(100, Math.round((fedLeftMs / baseFedMs) * 100)));

  return { def, level: lvl, hp, maxHp, isDead, isFed, fedLeftMs, satietyPct, hourlyIncome: hourly, pendingIncome };
}

function formatDuration(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 3600)}ч ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}м`;
}

// -------------------- РОЛЛ ПАКА + ИНТЕРАКТИВНОЕ ВСКРЫТИЕ --------------------
function rollRarityFromOdds(odds) {
  const entries = Object.entries(odds || {}).filter(([, w]) => Number(w) > 0);
  const total = entries.reduce((s, [, w]) => s + Number(w), 0);
  let r = Math.random() * total;
  for (const [rar, w] of entries) { r -= Number(w); if (r <= 0) return rar; }
  return entries[0]?.[0] || 'common';
}
function pickRandomPetByRarity(rarity, allowedFamilies = null) {
  let pool = PETS_CATALOG.filter(p => p.rarity === rarity);
  if (Array.isArray(allowedFamilies) && allowedFamilies.length > 0) {
    const filtered = pool.filter(p => allowedFamilies.includes(p.family));
    if (filtered.length > 0) pool = filtered;
  }
  return pool[Math.floor(Math.random() * pool.length)] || PETS_CATALOG[0];
}

async function buyPack(packId) {
  if (!requireAuth()) return;
  const pack = state.config.packs?.[packId];
  if (!pack || !pack.enabled || !state.config.shopEnabled) {
    showToast('Этот стикерпак временно недоступен.', 'warn'); return;
  }
  if (state.balance < pack.basePrice) {
    showToast(`Недостаточно средств. Нужно ${formatBaityShort(pack.basePrice)}.`, 'error'); return;
  }
  // V7.5.0: при клике деньги НЕ списываются — открываем предпросмотр бустера.
  // Списание произойдёт только после фактического среза верхней полоски или нажатия «Открыть сразу».
  startInteractivePackRip(pack);
}

async function commitPackRip() {
  const ses = state.ripSession;
  if (!ses || ses.committed || ses.committing) return;
  ses.committing = true;
  const pack = ses.pack;

  try {
    if (state.serverMode) {
      const data = await apiCall('/pets/buy-pack', { method: 'POST', body: { packId: pack.id } });
      applyServerSnapshot(data.snapshot);
      ses.cards = data.pulledCards || [];
      ses.committed = true;
      ses.stage = 'stack';
      ses.stackIdx = 0;
      renderRipStage();
      return;
    }

    const tx = await atomicAdjustBalance(-pack.basePrice, pack.basePrice);
    if (!tx.ok) {
      ses.committing = false;
      closeModal('packRipModal');
      showToast(tx.error || `Недостаточно средств. Нужно ${formatBaityShort(pack.basePrice)}.`, 'error');
      return;
    }

    const allowed = Array.isArray(pack.allowedFamilies) && pack.allowedFamilies.length ? pack.allowedFamilies : null;
    const pulled = [{ petId: pickRandomPetByRarity(pack.guaranteedRarity, allowed).id, guaranteed: true }];
    const extra = Math.max(0, Number(pack.cardsCount || 5) - 1);
    for (let i = 0; i < extra; i++) {
      pulled.push({ petId: pickRandomPetByRarity(rollRarityFromOdds(pack.odds), allowed).id, guaranteed: false });
    }
    pulled.sort((a, b) => (getRarity(PETS_BY_ID[a.petId]?.rarity).order || 1) - (getRarity(PETS_BY_ID[b.petId]?.rarity).order || 1));

    // Сразу начисляем все 5 карт в инвентарь и сохраняем в Firebase:
    // даже если игрок закроет окно в процессе просмотра, все 5 карт уже у него!
    for (const c of pulled) {
      state.cards[c.petId] = Number(state.cards[c.petId] || 0) + 1;
      state.discoveredPets.add(c.petId);
    }
    await persistPetsState();
    renderAll();

    ses.cards = pulled;
    ses.committed = true;
    ses.stage = 'stack';
    ses.stackIdx = 0;
    renderRipStage();
  } catch (e) {
    ses.committing = false;
    showToast(e.message || 'Ошибка при открытии стикерпака.', 'error');
  }
}

// === ИНТЕРАКТИВНЫЙ СРЕЗ ПАКА + СВАЙП СТОПКИ КАРТ ===
function startInteractivePackRip(pack) {
  state.packFlipped = false;
  state.ripSession = { pack, cards: [], stage: 'rip', stackIdx: 0, committed: false, committing: false };
  renderRipStage();
  openModal('packRipModal');
}

function renderRipStage() {
  const body = document.getElementById('packRipStageBody');
  const ses = state.ripSession;
  if (!body || !ses) return;

  if (ses.stage === 'rip') {
    const cover = ses.pack.coverArt || {};
    const flipped = Boolean(state.packFlipped);
    body.innerHTML = `
      <div class="flex flex-col items-center gap-3 py-1 select-none">
        <div class="text-center space-y-1">
          <div class="text-sm font-royal font-black text-bank-gold uppercase tracking-wider">${escapeHtml(ses.pack.name)}</div>
          <p class="text-[11px] text-emerald-200/80"><i class="fa-solid fa-scissors text-amber-300 mr-1"></i> Осмотр бесплатный. Проведите по линии сверху — списание ${formatBaityShort(ses.pack.basePrice)} произойдёт при вскрытии!</p>
        </div>

        <div id="ripBoosterWrap" class="pack-3d-wrap relative w-[240px] sm:w-[270px] aspect-[2/3] touch-none"
             onpointermove="window.__petsTiltCard(event, this)"
             onpointerleave="window.__petsTiltReset(this)">
          <div class="pack-3d-inner relative w-full h-full rounded-2xl shadow-[0_22px_50px_rgba(0,0,0,0.75)]" style="${flipped ? 'transform:rotateY(180deg);' : ''}">
            ${flipped ? `
              <div class="w-full h-full rounded-2xl border-2 border-bank-gold/60 bg-gradient-to-b from-bank-card via-bank-surface to-bank-darkest p-5 flex flex-col justify-between text-left" style="transform:rotateY(180deg);">
                <div class="text-[10px] font-royal font-black uppercase text-bank-gold tracking-widest">BANK OF MIROBYTE • СОСТАВ</div>
                <div class="space-y-2 text-xs text-emerald-100">
                  <div><b>Гарантия:</b> 1× ${escapeHtml(getRarity(ses.pack.guaranteedRarity).label)}</div>
                  <div><b>Карточек в паке:</b> ${ses.pack.cardsCount || 5}</div>
                  <div><b>Семейства:</b> ${Array.isArray(ses.pack.allowedFamilies) && ses.pack.allowedFamilies.length < 4 ? 'Коты, Зайцы, Ёжики (без попугаев)' : 'Все 4 семейства'}</div>
                </div>
                <div class="text-[10px] text-emerald-300/75">Нажмите «Повернуть» обратно и проведите по верхней линии, чтобы вскрыть!</div>
              </div>
            ` : `
              <!-- Нижнее тело бустера (остаётся на месте) -->
              <img src="${escapeHtml(cover.packImage || '')}" alt="${escapeHtml(ses.pack.name)}"
                   class="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                   style="clip-path: inset(16% 0 0 0);">

              <!-- Отрезаемая верхняя полоска бустера (улетает в сторону при надрезе!) -->
              <div id="ripTopCap" class="absolute inset-0 z-20 pointer-events-none"
                   style="transition: transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.44s ease;">
                <img src="${escapeHtml(cover.packImage || '')}" alt=""
                     class="w-full h-full object-contain select-none"
                     style="clip-path: inset(0 0 84% 0);">
                <div class="absolute top-[15.5%] inset-x-3 border-b-2 border-dashed border-bank-gold/95"></div>
              </div>

              <div class="pack-3d-glare rounded-2xl"></div>

              <!-- Интерактивная зона свайпа по линии надреза -->
              <div id="ripTearZone" class="absolute top-[9%] inset-x-0 h-[15%] z-30 cursor-ew-resize flex items-center px-2">
                <div id="ripProgressBar" class="h-1.5 bg-gradient-to-r from-amber-300 via-white to-emerald-300 rounded-full shadow-[0_0_16px_#fbbf24] transition-none" style="width:0%"></div>
                <div id="ripHandle" class="w-7 h-7 -ml-2 rounded-full bg-bank-gold text-black flex items-center justify-center shadow-[0_0_18px_rgba(212,175,55,0.95)] text-xs font-black animate-pulse">
                  <i class="fa-solid fa-scissors"></i>
                </div>
              </div>
            `}
          </div>
        </div>

        <div class="flex items-center justify-center gap-2">
          <button type="button" onclick="window.__petsFlipPack()" class="tap-btn px-3 py-1.5 rounded-xl bg-bank-darkest border border-bank-border hover:border-bank-gold/50 text-emerald-200 text-xs font-bold">
            <i class="fa-solid fa-rotate mr-1"></i> Повернуть
          </button>
          <button type="button" onclick="window.__petsForceRipOpen()" class="tap-btn px-4 py-1.5 rounded-xl bg-bank-gold text-black font-royal font-black text-xs uppercase">
            Открыть сразу
          </button>
        </div>
      </div>
    `;
    if (!flipped) bindRipGesture();
    return;
  }

  if (ses.stage === 'stack') {
    const idx = ses.stackIdx;
    const total = ses.cards.length;
    const cur = ses.cards[idx];
    const next = ses.cards[idx + 1];
    const def = PETS_BY_ID[cur.petId];
    const nextDef = next ? PETS_BY_ID[next.petId] : null;
    const r = getRarity(def.rarity);

    body.innerHTML = `
      <div class="flex flex-col items-center gap-3 py-1 select-none">
        <div class="flex items-center gap-2 text-xs">
          <span class="px-2.5 py-0.5 rounded-full bg-bank-darkest border border-bank-border font-mono text-emerald-200">Карта ${idx + 1} / ${total}</span>
          <span class="px-2.5 py-0.5 rounded-full border font-bold ${r.badgeClass}">${escapeHtml(r.label)}</span>
          ${cur.guaranteed ? '<span class="px-2 py-0.5 rounded-full bg-bank-gold text-black text-[10px] font-black uppercase">Гарант</span>' : ''}
        </div>
        <p class="text-[11px] text-emerald-300/80">Смахните карту в сторону (или нажмите на неё), чтобы открыть следующую</p>

        <div class="relative w-[225px] sm:w-[255px] aspect-[3/4] my-1 touch-none">
          ${nextDef ? `
            <div class="absolute inset-0 rounded-2xl overflow-hidden scale-[0.94] translate-y-2 opacity-60 pointer-events-none">
              <img src="${escapeHtml(nextDef.card)}" alt="" class="w-full h-full object-contain">
            </div>
          ` : ''}
          <div id="swipeTopCard" class="absolute inset-0 rounded-2xl cursor-grab active:cursor-grabbing transition-transform duration-200 flex items-center justify-center"
               style="filter: drop-shadow(0 0 26px ${r.glowColor}88);">
            <img src="${escapeHtml(def.card)}" alt="${escapeHtml(def.name)}" class="w-full h-full object-contain pointer-events-none">
            ${def.rarity === 'secret' ? '<div class="absolute -top-3 px-3 py-1 rounded-full bg-fuchsia-600 text-white text-[10px] font-black uppercase shadow-lg animate-bounce">✨ СЕКРЕТНЫЙ ПИТОМЕЦ!</div>' : ''}
          </div>
        </div>

        <div class="text-center">
          <div class="font-royal font-black text-base text-white">${escapeHtml(def.name)}</div>
          <div class="text-[11px] text-emerald-300/80">HP ${def.hp} • ${escapeHtml(def.skillName)} (+${def.skillPower})</div>
        </div>

        <div class="flex items-center gap-3 pt-1">
          <button type="button" onclick="window.__petsSwipeNextCard(1)" class="tap-btn px-4 py-2 rounded-xl bg-bank-gold text-black font-royal font-black text-xs uppercase shadow">
            ${idx + 1 < total ? 'Следующая карта →' : 'Показать все 5 карт →'}
          </button>
          <button type="button" onclick="window.__petsSkipToSummary()" class="text-[11px] text-emerald-300/70 hover:text-white underline">Все сразу</button>
        </div>
      </div>
    `;
    bindCardSwipeGesture();
    return;
  }

  // Stage 3: Summary of all 5 cards
  body.innerHTML = `
    <div class="space-y-4">
      <div class="text-center">
        <h3 class="font-royal font-black text-base sm:text-xl text-bank-gold">Итог открытия «${escapeHtml(ses.pack.name)}»</h3>
        <p class="text-xs text-emerald-300/80">Все 5 карточек добавлены в ваш инвентарь</p>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        ${ses.cards.map((item, i) => {
          const def = PETS_BY_ID[item.petId];
          const r = getRarity(def.rarity);
          return `
            <div class="pet-reveal-card rounded-2xl p-2 bg-bank-darkest/80 border border-white/10 flex flex-col gap-1.5" style="animation-delay:${i * 60}ms; box-shadow:0 0 18px ${r.glowColor}33;">
              <div class="relative aspect-[3/4] w-full flex items-center justify-center">
                <img src="${escapeHtml(def.card)}" alt="${escapeHtml(def.name)}" class="w-full h-full object-contain">
                ${item.guaranteed ? '<span class="absolute top-1 left-1 px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase bg-bank-gold text-black">Гарант</span>' : ''}
              </div>
              <div class="text-center">
                <div class="text-[11px] font-bold text-white truncate">${escapeHtml(def.name)}</div>
                <span class="inline-block px-2 py-0.5 rounded-full text-[8px] font-bold border ${r.badgeClass}">${escapeHtml(r.label)}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      <div class="flex justify-center">
        <button type="button" onclick="window.__petsCloseModal('packRipModal')" class="tap-btn px-6 py-2.5 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-xs uppercase shadow-lg">
          Забрать в коллекцию
        </button>
      </div>
    </div>
  `;
}

function bindRipGesture() {
  const zone = document.getElementById('ripTearZone');
  const bar = document.getElementById('ripProgressBar');
  const cap = document.getElementById('ripTopCap');
  if (!zone || !bar || !cap) return;
  let dragging = false;

  const updateCut = (clientX) => {
    const rect = zone.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    bar.style.width = `${pct}%`;
    cap.style.transform = `translateY(${-pct * 0.14}px) rotate(${-pct * 0.08}deg)`;
    if (pct >= 75) {
      dragging = false;
      cap.style.transform = 'translate(165px, -85px) rotate(24deg)';
      cap.style.opacity = '0';
      setTimeout(() => { commitPackRip(); }, 240);
    }
  };

  zone.addEventListener('pointerdown', (e) => {
    dragging = true;
    try { zone.setPointerCapture(e.pointerId); } catch (_) {}
    updateCut(e.clientX);
  });
  zone.addEventListener('pointermove', (e) => { if (dragging) updateCut(e.clientX); });
  const stop = () => {
    if (!dragging) return;
    dragging = false;
    bar.style.width = '0%';
    cap.style.transform = '';
  };
  zone.addEventListener('pointerup', stop);
  zone.addEventListener('pointercancel', stop);
}

function bindCardSwipeGesture() {
  const card = document.getElementById('swipeTopCard');
  if (!card) return;
  let startX = 0, dx = 0, dragging = false;

  card.addEventListener('pointerdown', (e) => {
    dragging = true;
    startX = e.clientX;
    dx = 0;
    card.style.transition = 'none';
    try { card.setPointerCapture(e.pointerId); } catch (_) {}
  });
  card.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    card.style.transform = `translateX(${dx}px) rotate(${dx * 0.08}deg)`;
  });
  const finish = () => {
    if (!dragging) return;
    dragging = false;
    card.style.transition = 'transform 0.24s ease, opacity 0.24s ease';
    if (Math.abs(dx) > 65 || Math.abs(dx) < 6) {
      const dir = dx < -10 ? -1 : 1;
      swipeNextCard(dir);
    } else {
      card.style.transform = '';
    }
  };
  card.addEventListener('pointerup', finish);
  card.addEventListener('pointercancel', finish);
}

function swipeNextCard(dir = 1) {
  const card = document.getElementById('swipeTopCard');
  if (card) {
    card.style.transition = 'transform 0.22s ease, opacity 0.22s ease';
    card.style.transform = `translateX(${dir * 320}px) rotate(${dir * 22}deg)`;
    card.style.opacity = '0';
  }
  setTimeout(() => {
    if (!state.ripSession) return;
    state.ripSession.stackIdx += 1;
    if (state.ripSession.stackIdx >= state.ripSession.cards.length) {
      state.ripSession.stage = 'summary';
    }
    renderRipStage();
  }, 210);
}

// -------------------- ПОКУПКА КОРМА И ПЬЕДЕСТАЛОВ --------------------
async function buyFood(foodId) {
  const item = PET_FOOD_SHOP.find(f => f.id === foodId);
  if (!item) return;
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/buy-food', { method: 'POST', body: { foodId } });
      applyServerSnapshot(data.snapshot);
      showToast(`Куплен «${item.name}»!`, 'success');
      return;
    } catch (e) { showToast(e.message || 'Ошибка покупки корма.', 'error'); return; }
  }
  const tx = await atomicAdjustBalance(-item.price, item.price);
  if (!tx.ok) { showToast(tx.error || `Недостаточно средств. Нужно ${formatBaityShort(item.price)}.`, 'error'); return; }
  state.foodInventory[foodId] = Number(state.foodInventory[foodId] || 0) + item.packQty;
  await persistPetsState();
  renderAll();
  showToast(`Куплен «${item.name}» (в запасе: ${state.foodInventory[foodId]} шт).`, 'success');
}

async function buyPedestal(pedestalId) {
  const ped = PET_PEDESTALS_SHOP.find(p => p.id === pedestalId);
  if (!ped) return;
  if (state.ownedPedestals.includes(pedestalId)) {
    state.showcase.pedestalId = pedestalId;
    await persistPetsState();
    renderAll();
    showToast(`Пьедестал «${ped.name}» установлен на витрину профиля!`, 'success');
    return;
  }
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/buy-pedestal', { method: 'POST', body: { pedestalId } });
      applyServerSnapshot(data.snapshot);
      showToast(`Пьедестал «${ped.name}» куплен и установлен!`, 'success');
      return;
    } catch (e) { showToast(e.message || 'Ошибка покупки пьедестала.', 'error'); return; }
  }
  const tx = await atomicAdjustBalance(-ped.price, ped.price);
  if (!tx.ok) { showToast(tx.error || `Нужно ${formatBaityShort(ped.price)} для «${ped.name}».`, 'error'); return; }
  state.ownedPedestals.push(pedestalId);
  state.showcase.pedestalId = pedestalId;
  await persistPetsState();
  renderAll();
  showToast(`Пьедестал «${ped.name}» куплен и выбран для профиля!`, 'success');
}

async function pinPetToShowcase(instanceId) {
  if (!requireAuth()) return;
  const pet = state.pets.find(p => p.id === instanceId);
  if (!pet) return;
  state.showcase.petInstanceId = instanceId;
  await persistPetsState();
  renderAll();
  showToast(`«${pet.name}» выставлен на витрину вашего профиля!`, 'success');
}

// -------------------- КРАФТ, СЛОТЫ, КОРМЛЕНИЕ, ДОХОД --------------------
async function craftPet(petId) {
  const def = PETS_BY_ID[petId];
  if (!def || !state.config.craftEnabled) { showToast('Крафт временно недоступен.', 'warn'); return; }
  const req = getCraftCost(def.rarity, state.config);
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/craft', { method: 'POST', body: { petId } });
      applyServerSnapshot(data.snapshot);
      showToast(`🎉 Создан питомец «${def.name}»!`, 'success');
      return;
    } catch (e) { showToast(e.message || 'Ошибка крафта.', 'error'); return; }
  }
  if (Number(state.cards[petId] || 0) < req) {
    showToast(`Для «${getRarity(def.rarity).label}» нужно ${req} карт.`, 'warn'); return;
  }
  if (!findFreeSlotForRarity(def.rarity)) {
    showToast(`Нет свободного слота уровня «${getRarity(def.rarity).label}» или выше! Откройте слот.`, 'warn');
    openBuySlotModal();
    return;
  }
  state.cards[petId] -= req;
  if (state.cards[petId] <= 0) delete state.cards[petId];
  const now = Date.now();
  state.pets.push({
    id: `pet_${now}_${Math.floor(Math.random() * 1000)}`,
    petId, name: def.name, hp: def.hp, maxHp: def.hp,
    lastFedAt: now, lastIncomeClaimAt: now, status: 'alive', createdAt: now
  });
  state.discoveredPets.add(petId);
  await persistPetsState();
  renderAll();
  showToast(`🎉 «${def.name}» поселился в питомнике!`, 'success');
}

let _slotSellInFlight = false;

function getStartSlotsCount() {
  return Array.isArray(state.config.startSlotsConfig) && state.config.startSlotsConfig.length
    ? state.config.startSlotsConfig.length
    : 3;
}

function canFitPetsInSlotsClient(petsArr, slotsArr) {
  const list = Array.isArray(petsArr) ? petsArr : [];
  if (!list.length) return true;
  const rankOf = (rar) => {
    const idx = RARITY_ORDER_LIST.indexOf(rar);
    return idx >= 0 ? idx + 1 : 1;
  };
  const avail = (Array.isArray(slotsArr) ? slotsArr : []).map(rankOf).sort((a, b) => b - a);
  const needed = list.map(p => {
    const def = PETS_BY_ID[p.petId];
    return rankOf(def?.rarity || 'common');
  }).sort((a, b) => b - a);
  if (needed.length > avail.length) return false;
  for (let i = 0; i < needed.length; i++) {
    if (avail[i] < needed[i]) return false;
  }
  return true;
}

function openBuySlotModal() {
  const list = document.getElementById('buySlotOptionsList');
  const maxSlots = Number(state.config.maxSlots || 12);
  const startLen = getStartSlotsCount();
  const freeCount = Math.max(0, state.slots.length - state.pets.length);
  const purchasedCount = Math.max(0, state.slots.length - startLen);
  const refundPct = Math.max(10, Math.min(95, Number(state.config.slotRefundPercent ?? 60)));

  if (list) {
    const summaryHtml = `
      <div class="p-3 rounded-2xl bg-bank-surface/80 border border-bank-border text-[11px] flex flex-wrap items-center justify-between gap-2 mb-3">
        <span>Всего слотов: <b class="text-white font-mono">${state.slots.length}/${maxSlots}</b> • Свободно: <b class="text-emerald-300 font-mono">${freeCount}</b></span>
        <span class="text-emerald-300/80">Базовых: ${startLen} • Купленных: ${purchasedCount}</span>
      </div>
    `;

    const buySectionHtml = state.slots.length < maxSlots
      ? `<div class="text-[10px] uppercase tracking-wider font-bold text-bank-gold mb-1.5">Купить дополнительный слот</div>
         <div class="space-y-2 mb-4">` + RARITY_ORDER_LIST.map(rarId => {
          const r = getRarity(rarId);
          const cost = getSlotCostByRarity(rarId, state.config);
          return `
            <button type="button" onclick="window.__petsBuySlotByRarity('${rarId}')"
                    class="w-full p-3 rounded-2xl bg-bank-darkest border border-bank-border hover:border-bank-gold/70 flex items-center justify-between gap-3 text-left transition-all tap-btn">
              <div>
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${r.badgeClass}">${escapeHtml(r.label)}</span>
                  <span class="text-xs font-bold text-white">Слот уровня «${escapeHtml(r.label)}»</span>
                </div>
                <div class="text-[10px] text-emerald-300/70 mt-1">Вмещает питомцев до редкости «${escapeHtml(r.label)}» включительно</div>
              </div>
              <span class="font-mono font-black text-xs text-bank-gold whitespace-nowrap">${formatBaityShort(cost)}</span>
            </button>
          `;
        }).join('') + `</div>`
      : `<div class="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-[11px] text-emerald-300 mb-4">Достигнут максимум слотов (${maxSlots}). Вы можете продать неиспользуемые купленные слоты ниже.</div>`;

    const sellRows = [];
    for (let i = startLen; i < state.slots.length; i++) {
      const rarId = state.slots[i];
      const r = getRarity(rarId);
      const { refund } = getSlotSellRefundByRarity(rarId, state.config);
      const nextSlots = state.slots.slice(0, i).concat(state.slots.slice(i + 1));
      const canSell = canFitPetsInSlotsClient(state.pets, nextSlots);
      sellRows.push(`
        <div class="p-3 rounded-2xl bg-bank-darkest border ${canSell ? 'border-bank-border' : 'border-amber-500/30 opacity-75'} flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-[10px] font-mono text-emerald-400/75">#${i + 1}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${r.badgeClass}">${escapeHtml(r.label)}</span>
              ${canSell
                ? '<span class="text-[10px] text-emerald-300 font-semibold">Свободен</span>'
                : '<span class="text-[10px] text-amber-300 font-semibold">Занят питомцем</span>'}
            </div>
            <div class="text-[10px] text-emerald-300/70 mt-1">Возврат ${refundPct}% от стоимости слота</div>
          </div>
          <button type="button" ${canSell ? '' : 'disabled'} onclick="window.__petsSellSlotByIndex(${i})"
                  class="tap-btn px-3 py-1.5 rounded-xl text-[11px] font-royal font-bold whitespace-nowrap ${canSell ? 'bg-rose-600/90 hover:bg-rose-500 text-white' : 'bg-white/5 text-white/40 cursor-not-allowed'}">
            ${canSell ? `Продать (+${formatBaityShort(refund)})` : 'Освободите'}
          </button>
        </div>
      `);
    }

    const sellSectionHtml = `
      <div class="border-t border-bank-border pt-3">
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="text-[10px] uppercase tracking-wider font-bold text-rose-300">Продать купленный слот</span>
          <span class="text-[10px] text-emerald-400/70">Базовые ${startLen} слота не продаются</span>
        </div>
        ${sellRows.length
          ? `<div class="space-y-2">${sellRows.join('')}</div>`
          : `<div class="text-[11px] text-emerald-400/65 p-3 rounded-xl bg-bank-darkest/60 border border-bank-border/60">У вас пока нет купленных слотов для продажи.</div>`}
      </div>
    `;

    list.innerHTML = summaryHtml + buySectionHtml + sellSectionHtml;
  }
  openModal('buySlotModal');
}

async function sellSlotByIndex(slotIndex) {
  if (_slotSellInFlight) return;
  const idx = Number(slotIndex);
  const startLen = getStartSlotsCount();
  if (!Number.isInteger(idx) || idx < startLen || idx >= state.slots.length) {
    showToast('Базовые бесплатные слоты питомника нельзя продать.', 'error');
    return;
  }
  const rarId = state.slots[idx];
  const nextSlots = state.slots.slice(0, idx).concat(state.slots.slice(idx + 1));
  if (!canFitPetsInSlotsClient(state.pets, nextSlots)) {
    showToast('Нельзя продать занятый слот! Сначала освободите место в питомнике.', 'error');
    return;
  }
  const r = getRarity(rarId);
  const { refund, percent } = getSlotSellRefundByRarity(rarId, state.config);
  const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
    ? window.confirm(`Продать слот #${idx + 1} («${r.label}»)?
На ваш счёт вернётся +${formatBaityShort(refund)} (${percent}% от стоимости).`)
    : true;
  if (!confirmed) return;

  _slotSellInFlight = true;
  try {
    if (state.serverMode) {
      const data = await apiCall('/pets/sell-slot', { method: 'POST', body: { slotIndex: idx } });
      applyServerSnapshot(data.snapshot);
      closeModal('buySlotModal');
      showToast(`Слот «${r.label}» продан! Возвращено +${formatBaityShort(data.refund ?? refund)}.`, 'success');
      return;
    }

    // RTDB-only mode: atomic slot removal to prevent double-refund
    const dbRef = window.firebase?.database ? window.firebase.database() : null;
    if (dbRef && state.userKey) {
      const slotsRef = dbRef.ref(`petsData/${state.userKey}/slots`);
      let removedOk = false;
      await slotsRef.transaction((rawSlots) => {
        const cur = Array.isArray(rawSlots) && rawSlots.length ? rawSlots.slice() : state.slots.slice();
        if (idx < startLen || idx >= cur.length || cur[idx] !== rarId) return;
        const cand = cur.slice(0, idx).concat(cur.slice(idx + 1));
        if (!canFitPetsInSlotsClient(state.pets, cand)) return;
        removedOk = true;
        return cand;
      });
      if (!removedOk) {
        showToast('Слот уже продан или занят питомцем.', 'error');
        return;
      }
    }

    state.slots = nextSlots;
    const tx = await atomicAdjustBalance(refund, 0);
    if (!tx.ok) {
      showToast(tx.error || 'Ошибка зачисления возврата.', 'error');
      return;
    }
    await persistPetsState();
    closeModal('buySlotModal');
    renderAll();
    showToast(`Слот «${r.label}» продан! Возвращено +${formatBaityShort(refund)} (${percent}%).`, 'success');
  } catch (e) {
    showToast(e.message || 'Ошибка продажи слота.', 'error');
  } finally {
    _slotSellInFlight = false;
  }
}

async function buySlotByRarity(rarity) {
  const maxSlots = Number(state.config.maxSlots || 12);
  if (state.slots.length >= maxSlots || !DEFAULT_RARITIES[rarity]) return;
  const cost = getSlotCostByRarity(rarity, state.config);
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/buy-slot', { method: 'POST', body: { rarity } });
      applyServerSnapshot(data.snapshot);
      closeModal('buySlotModal');
      showToast(`Открыт слот «${getRarity(rarity).label}»!`, 'success');
      return;
    } catch (e) { showToast(e.message || 'Ошибка покупки слота.', 'error'); return; }
  }
  const tx = await atomicAdjustBalance(-cost, cost);
  if (!tx.ok) { showToast(tx.error || `Нужно ${formatBaityShort(cost)}.`, 'error'); return; }
  state.slots.push(rarity);
  await persistPetsState();
  closeModal('buySlotModal');
  renderAll();
  showToast(`Открыт слот «${getRarity(rarity).label}» за ${formatBaityShort(cost)}!`, 'success');
}

// Подбор подходящего купленного корма из запасов
function getAvailableFoodsList() {
  return PET_FOOD_SHOP.filter(f => Number(state.foodInventory[f.id] || 0) > 0);
}

async function feedPet(petInstanceId, selectedFoodId = null) {
  const pet = state.pets.find(p => p.id === petInstanceId);
  if (!pet) return;
  const def = PETS_BY_ID[pet.petId];
  const live = computePetLiveStats(pet);

  if (live.isDead) {
    showToast('Питомец без сил (HP = 0). Сначала воскресите его!', 'error');
    return;
  }

  const foodSel = document.getElementById(`petFoodSel_${petInstanceId}`);
  const chosenId = selectedFoodId !== null ? selectedFoodId : (foodSel ? foodSel.value : 'baity');
  const foodItem = chosenId && chosenId !== 'baity' ? PET_FOOD_BY_ID[chosenId] : null;
  const hasFood = foodItem && Number(state.foodInventory[foodItem.id] || 0) > 0;
  const feedCost = getFeedCost(def.rarity, state.config);

  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/feed', {
        method: 'POST',
        body: { instanceId: petInstanceId, useFoodId: hasFood ? foodItem.id : null }
      });
      applyServerSnapshot(data.snapshot);
      showToast(data.usedFood ? `Покормлен: ${PET_FOOD_BY_ID[data.usedFood]?.name || 'корм'}!` : `Покормлен на 24ч за ${formatBaityShort(feedCost)}.`, 'success');
      renderAll();
    } catch (e) { showToast(e.message, 'error'); }
    return;
  }

  const now = Date.now();
  const maxCapMs = 48 * getHourMs();
  const baseUntil = Math.max(now, Number(pet.fedUntil || (Number(pet.lastFedAt || now) + 24 * getHourMs())));

  if (hasFood) {
    state.foodInventory[foodItem.id] = Math.max(0, Number(state.foodInventory[foodItem.id] || 0) - 1);
    const addMs = Number(foodItem.satietyHours || 8) * getHourMs();
    pet.fedUntil = Math.min(now + maxCapMs, baseUntil + addMs);
    pet.lastFedAt = now;
    const healAmt = Math.round(live.maxHp * (Number(foodItem.hpRestorePct || 30) / 100));
    pet.hp = Math.min(live.maxHp, live.hp + healAmt);
    pet.status = 'alive';
    await persistPetsState();
    showToast(`${foodItem.emoji || ''} ${foodItem.name}: +${foodItem.satietyHours}ч сытости и +${foodItem.hpRestorePct}% HP!`, 'success');
  } else {
    const tx = await atomicAdjustBalance(-feedCost, feedCost);
    if (!tx.ok) { showToast(tx.error || `Недостаточно средств на корм (${formatBaityShort(feedCost)}).`, 'error'); return; }
    pet.fedUntil = now + Number(state.config.fedDurationHours || 24) * getHourMs();
    pet.lastFedAt = now;
    pet.hp = live.maxHp;
    pet.status = 'alive';
    await persistPetsState();
    showToast(`${pet.name || def.name} сыт на 24ч (-${formatBaityShort(feedCost)}).`, 'success');
  }
  renderAll();
}

function settleCompletedTrainings() {
  const now = Date.now();
  let changed = false;
  for (const pet of state.pets) {
    if (pet.trainingUntil && now >= Number(pet.trainingUntil)) {
      const def = PETS_BY_ID[pet.petId];
      const nextLvl = Math.min(MAX_PET_LEVEL, Math.max(Number(pet.level || 1) + 1, Number(pet.trainingTargetLevel || 2)));
      pet.level = nextLvl;
      const newMaxHp = calcPetMaxHp(def, nextLvl);
      pet.hp = Math.min(newMaxHp, Math.max(Number(pet.hp || 0), newMaxHp));
      delete pet.trainingUntil;
      delete pet.trainingTargetLevel;
      changed = true;
    }
  }
  if (changed && !state.serverMode) persistPetsState().catch(() => {});
  return changed;
}

async function trainPet(petInstanceId) {
  const pet = state.pets.find(p => p.id === petInstanceId);
  if (!pet) return;
  const def = PETS_BY_ID[pet.petId];
  const live = computePetLiveStats(pet);
  if (live.isDead) { showToast('Нельзя тренировать питомца с 0 HP!', 'error'); return; }
  if (live.level >= MAX_PET_LEVEL) { showToast('Питомец уже достиг максимального 10 уровня!', 'info'); return; }
  if (pet.trainingUntil && Number(pet.trainingUntil) > Date.now()) {
    showToast('Питомец уже занимается в качалочке!', 'info');
    return;
  }

  const cost = calcTrainCost(def, live.level, state.config.rarities);
  const durMs = calcTrainDurationMs(def, live.level);

  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/train', { method: 'POST', body: { instanceId: petInstanceId } });
      applyServerSnapshot(data.snapshot);
      showToast(`💪 ${pet.name || def.name} отправлен в качалочку на ${formatDuration(durMs)}!`, 'success');
      renderAll();
    } catch (e) { showToast(e.message, 'error'); }
    return;
  }

  const tx = await atomicAdjustBalance(-cost, cost);
  if (!tx.ok) { showToast(tx.error || `Нужно ${formatBaityShort(cost)} для тренировки.`, 'error'); return; }
  pet.trainingUntil = Date.now() + durMs;
  pet.trainingTargetLevel = live.level + 1;
  await persistPetsState();
  showToast(`💪 ${pet.name || def.name} пошёл в качалочку! Ур.${live.level + 1} будет готов через ${formatDuration(durMs)}.`, 'success');
  renderAll();
}

async function claimTraining(petInstanceId) {
  const pet = state.pets.find(p => p.id === petInstanceId);
  if (!pet) return;
  if (pet.trainingUntil && Number(pet.trainingUntil) > Date.now()) {
    showToast(`Тренировка ещё идёт: осталось ${formatDuration(Number(pet.trainingUntil) - Date.now())}.`, 'info');
    return;
  }
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/train/claim', { method: 'POST', body: { instanceId: petInstanceId } });
      applyServerSnapshot(data.snapshot);
      showToast('Тренировка завершена! Уровень и характеристики повышены.', 'success');
      renderAll();
    } catch (e) { showToast(e.message, 'error'); }
    return;
  }
  if (settleCompletedTrainings()) {
    showToast(`🎉 Тренировка завершена! ${pet.name || PETS_BY_ID[pet.petId]?.name} теперь Ур.${pet.level}!`, 'success');
    renderAll();
  }
}

async function shelterPet(petInstanceId) {
  const pet = state.pets.find(p => p.id === petInstanceId);
  if (!pet) return;
  const def = PETS_BY_ID[pet.petId];
  const refund = calcShelterRefund(pet, state.config);
  const ok = confirm(`Отдать «${pet.name || def?.name}» в приют?

Питомец навсегда исчезнет, слот освободится, а вы получите компенсацию ${formatBaityShort(refund)}.`);
  if (!ok) return;

  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/shelter', { method: 'POST', body: { instanceId: petInstanceId } });
      applyServerSnapshot(data.snapshot);
      showToast(`Питомец отдан в приют. Возвращено ${formatBaityShort(data.refund || refund)}, слот свободен.`, 'info');
      renderAll();
    } catch (e) { showToast(e.message, 'error'); }
    return;
  }

  state.pets = state.pets.filter(p => p.id !== petInstanceId);
  if (state.showcase.petInstanceId === petInstanceId) {
    state.showcase.petInstanceId = state.pets[0]?.id || null;
  }
  const tx = await atomicAdjustBalance(refund, 0);
  if (!tx.ok) { showToast(tx.error || 'Ошибка зачисления компенсации.', 'error'); return; }
  await persistPetsState();
  showToast(`🏡 «${pet.name || def?.name}» передан в приют. Компенсация +${formatBaityShort(refund)}, слот свободен.`, 'success');
  renderAll();
}

async function claimPetIncome(petInstanceId = null) {
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/claim-income', { method: 'POST', body: petInstanceId ? { instanceId: petInstanceId } : { all: true } });
      applyServerSnapshot(data.snapshot);
      showToast(data.claimedIncome > 0 ? `Собран доход: +${formatBaityShort(data.claimedIncome)}` : 'Пока нечего собирать.', data.claimedIncome > 0 ? 'success' : 'info');
      return;
    } catch (e) { showToast(e.message || 'Ошибка сбора дохода.', 'error'); return; }
  }
  const targets = petInstanceId ? state.pets.filter(p => p.id === petInstanceId) : state.pets;
  let total = 0; const now = Date.now();
  for (const p of targets) {
    const live = computePetLiveStats(p, now);
    if (!live.isDead && live.pendingIncome > 0) {
      total += live.pendingIncome;
      const pFedUntil = Number(p.fedUntil || (Number(p.lastFedAt || now) + Number(state.config.fedDurationHours || 24) * getHourMs()));
      p.lastIncomeClaimAt = Math.min(now, pFedUntil);
    }
  }
  if (total <= 0) { showToast('Доход ещё копится!', 'info'); return; }
  const tx = await atomicAdjustBalance(total, 0);
  if (!tx.ok) { showToast(tx.error || 'Ошибка начисления дохода.', 'error'); return; }
  await persistPetsState(); renderAll();
  showToast(`Собран доход: +${formatBaityShort(total)}!`, 'success');
}

async function revivePet(petInstanceId) {
  const pet = state.pets.find(p => p.id === petInstanceId);
  if (!pet) return;
  const def = PETS_BY_ID[pet.petId];
  const cost = getReviveCost(def.rarity, state.config);
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/revive', { method: 'POST', body: { instanceId: petInstanceId } });
      applyServerSnapshot(data.snapshot);
      showToast(`✨ «${pet.name}» воскрешён!`, 'success'); return;
    } catch (e) { showToast(e.message || 'Ошибка воскрешения.', 'error'); return; }
  }
  const tx = await atomicAdjustBalance(-cost, cost);
  if (!tx.ok) { showToast(tx.error || `Для воскрешения нужно ${formatBaityShort(cost)}.`, 'error'); return; }
  const nowRev = Date.now();
  pet.hp = calcPetMaxHp(def, pet.level || 1);
  pet.status = 'alive';
  pet.lastFedAt = nowRev;
  pet.fedUntil = nowRev + Number(state.config.fedDurationHours || 24) * getHourMs();
  pet.lastIncomeClaimAt = nowRev;
  await persistPetsState(); renderAll();
  showToast(`✨ «${pet.name}» воскрешён за ${formatBaityShort(cost)}!`, 'success');
}

// -------------------- ИНВЕНТАРЬ: ДОЛГОЕ ЗАЖАТИЕ + ОСМОТР --------------------
let longPressTimer = null;
let longPressTriggered = false;

window.__petsCardPressStart = (petId) => {
  longPressTriggered = false;
  clearTimeout(longPressTimer);
  longPressTimer = setTimeout(() => {
    longPressTriggered = true;
    state.selectMode = true;
    state.selectedCards.set(petId, 1);
    renderInventory();
  }, 430);
};

window.__petsCardPressEnd = () => {
  clearTimeout(longPressTimer);
};

window.__petsCardTap = (petId) => {
  if (longPressTriggered) { longPressTriggered = false; return; }
  if (state.selectMode) {
    if (state.selectedCards.has(petId)) state.selectedCards.delete(petId);
    else state.selectedCards.set(petId, 1);
    if (state.selectedCards.size === 0) state.selectMode = false;
    renderInventory();
    return;
  }
  openCardInspectModal(petId);
};

function openCardInspectModal(petId) {
  const def = PETS_BY_ID[petId];
  if (!def) return;
  const r = getRarity(def.rarity);
  const cnt = Number(state.cards[petId] || 0);
  const req = getCraftCost(def.rarity, state.config);
  const qs = Number(r.quicksellValue || 0);
  const hourly = calcPetHourlyIncome(def, state.config.rarities);
  const body = document.getElementById('cardInspectBody');
  if (body) {
    body.innerHTML = `
      <div class="flex flex-col sm:flex-row gap-4 items-center">
        <div class="w-44 sm:w-48 aspect-[3/4] shrink-0" style="filter: drop-shadow(0 0 22px ${r.glowColor}66);">
          <img src="${escapeHtml(def.card)}" alt="${escapeHtml(def.name)}" class="w-full h-full object-contain">
        </div>
        <div class="flex-1 w-full space-y-2.5 text-xs">
          <div>
            <h3 class="font-royal font-black text-lg text-white">${escapeHtml(def.name)}</h3>
            <div class="flex flex-wrap gap-1.5 mt-1">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${r.badgeClass}">${escapeHtml(r.label)}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-bank-darkest border border-bank-border text-white">В наличии: ×${cnt}</span>
            </div>
          </div>
          <div class="rounded-2xl bg-bank-darkest/80 border border-bank-border p-3 space-y-1 text-[11px]">
            <div class="flex justify-between"><span class="text-emerald-300/75">Доход питомца</span><b class="font-mono text-bank-gold">${formatBaityShort(hourly)}/ч</b></div>
            <div class="flex justify-between"><span class="text-emerald-300/75">Здоровье / Навык</span><b class="text-white">HP ${def.hp} • +${def.skillPower}</b></div>
            <div class="flex justify-between"><span class="text-emerald-300/75">Крафт питомца</span><b class="text-emerald-300">${cnt} / ${req} карт</b></div>
            <div class="flex justify-between"><span class="text-emerald-300/75">Выкуп банком</span><b class="font-mono text-emerald-200">${formatBaityShort(qs)}/шт</b></div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button type="button" ${cnt >= req ? '' : 'disabled'} onclick="window.__petsCloseModal('cardInspectModal'); window.__petsCraft('${escapeHtml(def.id)}')"
                    class="tap-btn py-2 rounded-xl ${cnt >= req ? 'bg-emerald-600 text-emerald-950 font-black' : 'bg-bank-darkest text-emerald-400/40 cursor-not-allowed'} font-royal text-[11px] uppercase">
              Крафт (${req}→1)
            </button>
            <button type="button" onclick="window.__petsCloseModal('cardInspectModal'); window.__petsOpenListMarket('${escapeHtml(def.id)}')"
                    class="tap-btn py-2 rounded-xl bg-bank-darkest border border-bank-gold/50 text-bank-gold font-royal font-bold text-[11px] uppercase">
              На P2P-рынок
            </button>
          </div>
        </div>
      </div>
    `;
  }
  openModal('cardInspectModal');
}

function selectAllVisibleCards() {
  state.selectMode = true;
  Object.entries(state.cards).forEach(([petId, cnt]) => {
    const have = Number(cnt || 0);
    const def = PETS_BY_ID[petId];
    if (!def || have <= 0) return;
    if (state.invFilterFamily !== 'all' && def.family !== state.invFilterFamily) return;
    if (state.invFilterRarity !== 'all' && def.rarity !== state.invFilterRarity) return;
    if (!state.selectedCards.has(petId)) state.selectedCards.set(petId, 1);
  });
  renderInventory();
}

function setSelectedCardQty(petId, delta) {
  const have = Number(state.cards[petId] || 0);
  if (have <= 0) return;
  const cur = Number(state.selectedCards.get(petId) || 0);
  const next = Math.max(0, Math.min(have, cur + delta));
  if (next <= 0) state.selectedCards.delete(petId);
  else state.selectedCards.set(petId, next);
  renderInventory();
}

function setSelectedToDuplicatesOnly() {
  state.selectedCards.forEach((_, petId) => {
    const have = Number(state.cards[petId] || 0);
    if (have > 1) state.selectedCards.set(petId, have - 1);
    else state.selectedCards.delete(petId);
  });
  renderInventory();
}

async function sellSelectedCards(mode = 'selected') {
  if (!state.selectedCards.size) { showToast('Ничего не выбрано.', 'info'); return; }
  const sellMap = {};
  state.selectedCards.forEach((qty, petId) => {
    const have = Number(state.cards[petId] || 0);
    if (have <= 0) return;
    let toSell = Math.min(have, Math.max(1, Number(qty || 1)));
    if (mode === 'one') toSell = 1;
    else if (mode === 'all') toSell = have;
    if (toSell > 0) sellMap[petId] = toSell;
  });
  await executeSellCards(sellMap, mode === 'one' ? 'Продано по 1 шт.' : 'Выбранные карточки проданы');
}

async function sellAllDuplicatesSafe() {
  const ownedLive = new Set(state.pets.map(p => p.petId));
  const sellMap = {};
  for (const [petId, cntRaw] of Object.entries(state.cards)) {
    const cnt = Number(cntRaw || 0);
    const def = PETS_BY_ID[petId];
    if (!def || cnt <= 0) continue;
    const keep = ownedLive.has(petId) ? 1 : getCraftCost(def.rarity, state.config);
    const sellQty = Math.max(0, cnt - keep);
    if (sellQty > 0) sellMap[petId] = sellQty;
  }
  if (!Object.keys(sellMap).length) { showToast('Безопасных дубликатов нет (карты для крафта сохранены).', 'info'); return; }
  await executeSellCards(sellMap, 'Дубликаты безопасно проданы');
}

async function executeSellCards(sellMap, label) {
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/sell-cards', { method: 'POST', body: { cards: sellMap } });
      applyServerSnapshot(data.snapshot);
      state.selectedCards.clear(); state.selectMode = false;
      showToast(`${label}: +${formatBaityShort(data.earned || 0)}`, 'success'); return;
    } catch (e) { showToast(e.message || 'Ошибка продажи.', 'error'); return; }
  }
  let total = 0;
  for (const [petId, qty] of Object.entries(sellMap)) {
    const have = Number(state.cards[petId] || 0);
    const actual = Math.min(have, Number(qty || 0));
    if (actual <= 0) continue;
    total += actual * Number(getRarity(PETS_BY_ID[petId]?.rarity).quicksellValue || 0);
    const left = have - actual;
    if (left <= 0) delete state.cards[petId]; else state.cards[petId] = left;
  }
  if (total > 0) {
    const tx = await atomicAdjustBalance(total, 0);
    if (!tx.ok) { showToast(tx.error || 'Ошибка продажи.', 'error'); return; }
  }
  state.selectedCards.clear(); state.selectMode = false;
  await persistPetsState(); renderAll();
  showToast(`${label}: +${formatBaityShort(total)}`, 'success');
}

// -------------------- ИМЯ И P2P-РЫНОК --------------------
async function submitRenamePet() {
  const input = document.getElementById('renamePetInput');
  const errEl = document.getElementById('renamePetError');
  const petId = state.pendingRenamePetId;
  if (!input || !petId) return;
  const check = validatePetName(input.value);
  if (!check.ok) { if (errEl) { errEl.textContent = check.reason; errEl.classList.remove('hidden'); } return; }
  if (errEl) errEl.classList.add('hidden');
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/rename', { method: 'POST', body: { instanceId: petId, name: check.cleanName } });
      applyServerSnapshot(data.snapshot); closeModal('renamePetModal');
      showToast(`Имя обновлено: «${check.cleanName}»`, 'success'); return;
    } catch (e) { if (errEl) { errEl.textContent = e.message; errEl.classList.remove('hidden'); } return; }
  }
  const pet = state.pets.find(p => p.id === petId);
  if (pet) { pet.name = check.cleanName; await persistPetsState(); }
  closeModal('renamePetModal'); renderAll();
  showToast(`Имя обновлено: «${check.cleanName}»`, 'success');
}

async function submitListOnMarket() {
  const petId = state.pendingListPetId;
  const price = Math.round(Number(document.getElementById('listCardPriceInput')?.value || 0));
  if (!petId || price < 1000) { showToast('Минимальная цена — 1 000 ฿.', 'warn'); return; }
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/market/list', { method: 'POST', body: { petId, price } });
      applyServerSnapshot(data.snapshot); closeModal('listMarketModal');
      showToast('Карточка выставлена на P2P-рынок!', 'success'); return;
    } catch (e) { showToast(e.message || 'Ошибка.', 'error'); return; }
  }
  if (!requireAuth()) return;
  if (Number(state.cards[petId] || 0) < 1) { showToast('Нет такой карточки.', 'error'); return; }
  const db = initFirebaseDb();
  if (!db) { showToast('Нет подключения к Firebase.', 'error'); return; }
  state.cards[petId] -= 1; if (state.cards[petId] <= 0) delete state.cards[petId];
  const lotId = `mkt_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  await db.ref(`petsMarket/${lotId}`).set({
    seller: state.username,
    petId,
    price,
    createdAt: Date.now()
  });
  await persistPetsState();
  closeModal('listMarketModal'); renderAll();
  showToast(`Выставлено за ${formatBaityShort(price)} (комиссия ${state.config.marketFeePercent}%).`, 'success');
}

async function cancelMarketListing(listingId) {
  if (!requireAuth()) return;
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/market/cancel', { method: 'POST', body: { listingId } });
      applyServerSnapshot(data.snapshot); showToast('Лот снят.', 'info'); return;
    } catch (e) { showToast(e.message, 'error'); return; }
  }
  const db = initFirebaseDb();
  if (!db) return;
  const txLot = await db.ref(`petsMarket/${listingId}`).transaction((cur) => {
    if (!cur || cur.seller !== state.username) return;
    return null;
  });
  if (!txLot.committed) { showToast('Лот уже продан или недоступен.', 'warn'); return; }
  const lot = state.marketListings.find(l => l.id === listingId);
  if (lot?.petId) {
    state.cards[lot.petId] = Number(state.cards[lot.petId] || 0) + 1;
    await persistPetsState();
  }
  renderAll();
  showToast('Лот снят, карточка вернулась в инвентарь.', 'info');
}

async function buyMarketListing(listingId) {
  if (!requireAuth()) return;
  if (state.serverMode) {
    try {
      const data = await apiCall('/pets/market/buy', { method: 'POST', body: { listingId } });
      applyServerSnapshot(data.snapshot); showToast('Покупка завершена!', 'success'); return;
    } catch (e) { showToast(e.message, 'error'); return; }
  }
  const lot = state.marketListings.find(l => l.id === listingId);
  if (!lot) { showToast('Лот уже продан.', 'warn'); return; }
  if (lot.seller === state.username) { showToast('Нельзя купить собственный лот.', 'warn'); return; }
  if (state.balance < lot.price) { showToast(`Нужно ${formatBaityShort(lot.price)}.`, 'error'); return; }
  const db = initFirebaseDb();
  if (!db) return;

  // Атомарно забираем лот (защита от двойной покупки)
  let claimedLot = null;
  const txLot = await db.ref(`petsMarket/${listingId}`).transaction((cur) => {
    if (!cur || cur.seller === state.username) return;
    claimedLot = cur;
    return null;
  });
  if (!txLot.committed || !claimedLot) { showToast('Лот уже выкуплен другим игроком.', 'warn'); return; }

  const fee = Math.round(claimedLot.price * (Number(state.config.marketFeePercent || 5) / 100));
  const sellerNet = Math.max(0, claimedLot.price - fee);
  const txBal = await atomicAdjustBalance(-claimedLot.price, fee);
  if (!txBal.ok) {
    // Возвращаем лот на рынок при сбое списания
    await db.ref(`petsMarket/${listingId}`).set(claimedLot);
    showToast(txBal.error || 'Недостаточно средств.', 'error');
    return;
  }
  // Зачисляем продавцу его долю
  if (claimedLot.seller && sellerNet > 0) {
    db.ref(`bankData/users/${claimedLot.seller}/balance`).transaction((cur) => Math.round(Number(cur || 0) + sellerNet)).catch(() => {});
  }
  state.cards[claimedLot.petId] = Number(state.cards[claimedLot.petId] || 0) + 1;
  state.discoveredPets.add(claimedLot.petId);
  await persistPetsState();
  renderAll();
  showToast(`Куплено! В казну ушла комиссия ${formatBaityShort(fee)}.`, 'success');
}

function applyServerSnapshot(snap) {
  if (!snap) return;
  if (Number.isFinite(Number(snap.balance))) state.balance = Number(snap.balance);
  if (snap.cards) state.cards = snap.cards;
  if (Array.isArray(snap.pets)) state.pets = snap.pets;
  if (snap.slots !== undefined) state.slots = normalizeSlots(snap.slots);
  if (snap.foodInventory) state.foodInventory = snap.foodInventory;
  if (Array.isArray(snap.ownedPedestals)) state.ownedPedestals = snap.ownedPedestals;
  if (snap.showcase) state.showcase = snap.showcase;
  if (Array.isArray(snap.discoveredPets)) state.discoveredPets = new Set(snap.discoveredPets);
  if (Array.isArray(snap.marketListings)) state.marketListings = snap.marketListings;
  if (snap.config) state.config = { ...DEFAULT_PETS_CONFIG, ...snap.config };
  syncDiscovered(); syncShowcaseToProfileStorage(); renderAll();
}

function openModal(id) { const el = document.getElementById(id); if (el) { el.classList.remove('hidden'); el.classList.add('flex'); } }
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
  if (id === 'packRipModal' && state.ripSession) {
    const ses = state.ripSession;
    state.ripSession = null;
    if (ses.committed && ses.stage === 'stack') {
      showToast(`Все ${ses.cards.length} карточек из пака автоматически добавлены в ваш инвентарь!`, 'success');
    }
  }
}

// -------------------- НАВИГАЦИЯ --------------------
const PETS_CLEAN_TABS = new Set(['shop', 'kennel', 'inventory', 'craft', 'market', 'top20', 'catalog']);
function syncPetsCleanUrl(tab) {
  try {
    if (typeof window === 'undefined' || !window.history?.replaceState || window.location.protocol === 'file:') return;
    const targetHash = '#' + (PETS_CLEAN_TABS.has(tab) ? tab : 'kennel');
    let cleanPath = window.location.pathname.replace(/index\.html$/i, '');
    if (!cleanPath.endsWith('/')) cleanPath += '/';
    if (window.location.search || /index\.html$/i.test(window.location.pathname) || window.location.hash !== targetHash) {
      window.history.replaceState(null, '', cleanPath + targetHash);
    }
  } catch (_) {}
}
function readPetsTabFromHash() {
  try {
    const h = String(window.location.hash || '').replace(/^#\/?/, '').split(/[/?#]/)[0].toLowerCase();
    if (h === 'packs') return 'shop';
    return PETS_CLEAN_TABS.has(h) ? h : null;
  } catch (_) { return null; }
}

function switchTab(tab, opts = {}) {
  const safeTab = PETS_CLEAN_TABS.has(tab) ? tab : 'shop';
  state.tab = safeTab;
  if (!opts.skipHash) syncPetsCleanUrl(safeTab);
  state.mobileMoreOpen = false;
  document.getElementById('petsMobileMoreSheet')?.classList.add('hidden');
  document.querySelectorAll('[data-pets-tab]').forEach(btn => btn.classList.toggle('is-active', btn.getAttribute('data-pets-tab') === tab));
  const isMore = ['market', 'top20', 'catalog'].includes(tab);
  document.getElementById('petsMobileMoreBtn')?.classList.toggle('is-active', isMore);
  const pill = document.getElementById('petsMobDockPill');
  if (pill) {
    const idxMap = { shop: 0, kennel: 1, inventory: 2, craft: 3 };
    const dockIdx = isMore ? 4 : (idxMap[tab] ?? 0);
    pill.style.transform = `translateX(${dockIdx * 100}%)`;
  }
  ['shop', 'kennel', 'inventory', 'craft', 'market', 'top20', 'catalog'].forEach(t => {
    document.getElementById(`petsPane-${t}`)?.classList.toggle('hidden', t !== tab);
  });
  if (tab === 'top20') refreshTop20(false);
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function switchShopSubTab(sub) {
  state.shopSubTab = sub;
  ['packs', 'food', 'pedestals'].forEach(k => {
    document.getElementById(`shopSubPane-${k}`)?.classList.toggle('hidden', k !== sub);
    const btn = document.getElementById(`shopSubBtn-${k}`);
    if (btn) {
      btn.className = k === sub
        ? 'tap-btn px-3.5 py-1.5 rounded-xl bg-bank-gold text-black font-royal font-black text-[11px] uppercase shadow'
        : 'tap-btn px-3.5 py-1.5 rounded-xl bg-bank-surface border border-bank-border text-emerald-200 hover:text-white font-royal font-bold text-[11px] uppercase';
    }
  });
  renderShop();
}

// -------------------- РЕНДЕР --------------------
function renderHeaderStats() {
  const balEl = document.getElementById('petsBalanceDisplay');
  const slotsEl = document.getElementById('petsSlotsDisplay');
  const incEl = document.getElementById('petsHourlyDisplay');
  const foodEl = document.getElementById('petsFoodCountDisplay');
  if (balEl) balEl.textContent = formatBaityShort(state.balance);
  if (slotsEl) slotsEl.textContent = `${state.pets.length} / ${state.slots.length}`;
  const totalHourly = state.pets.reduce((s, p) => {
    const l = computePetLiveStats(p);
    return s + (!l.isDead && l.isFed ? l.hourlyIncome : 0);
  }, 0);
  if (incEl) incEl.textContent = `${formatBaityShort(totalHourly)}/ч`;
  const totalFood = Object.values(state.foodInventory || {}).reduce((s, v) => s + Math.max(0, Math.round(Number(v || 0))), 0);
  if (foodEl) foodEl.textContent = `${totalFood} шт.`;
}

function renderShop() {
  const grid = document.getElementById('petsShopGrid');
  if (grid) {
    const packs = Object.values(state.config.packs || {}).filter(p => p.enabled !== false).sort((a, b) => (a.order || 99) - (b.order || 99));
    grid.innerHTML = packs.map(pack => {
      const ca = pack.coverArt || {};
      const oddsRows = Object.entries(pack.odds || {}).filter(([, pct]) => Number(pct) > 0)
        .map(([rarId, pct]) => `<span class="px-1.5 py-0.5 rounded bg-black/55 border border-white/10 text-[9px] font-mono">${escapeHtml(getRarity(rarId).labelShort)} ${pct}%</span>`).join('');
      const famNote = Array.isArray(pack.allowedFamilies) && pack.allowedFamilies.length < 4
        ? `<div class="text-[9px] text-sky-300 font-semibold text-center">Без попугаев (Коты, Зайцы, Ёжики)</div>`
        : '';

      return `
        <div class="w-full max-w-[238px] flex flex-col gap-2">
          <div class="pack-3d-wrap cursor-pointer"
               onpointermove="window.__petsTiltCard(event, this)"
               onpointerleave="window.__petsTiltReset(this)"
               onclick="window.__petsBuyPack('${escapeHtml(pack.id)}')">
            <div class="pack-3d-inner relative rounded-2xl overflow-hidden">
              <img src="${escapeHtml(ca.packImage || ca.pixelIcon || '')}" alt="${escapeHtml(pack.name)}" class="w-full aspect-[2/3] object-contain drop-shadow-[0_18px_28px_rgba(0,0,0,0.68)] select-none pointer-events-none" loading="lazy">
              <div class="pack-3d-glare"></div>
            </div>
          </div>

          <div class="px-1 space-y-1.5">
            <div class="flex flex-wrap justify-center gap-1">${oddsRows}</div>
            ${famNote}
            <button type="button" onclick="window.__petsBuyPack('${escapeHtml(pack.id)}')"
              class="tap-btn w-full py-2 rounded-xl bg-gradient-to-r from-bank-gold via-amber-400 to-yellow-500 text-black font-royal font-black text-[11px] uppercase shadow-lg">
              Открыть • ${formatBaityShort(pack.basePrice)}
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  const foodGrid = document.getElementById('petsFoodShopGrid');
  if (foodGrid) {
    foodGrid.innerHTML = PET_FOOD_SHOP.map(f => {
      const owned = Number(state.foodInventory[f.id] || 0);
      return `
        <div class="rounded-2xl border bg-gradient-to-br ${f.accent} p-3.5 flex flex-col justify-between gap-2.5">
          <div class="flex items-start justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <div class="w-10 h-10 rounded-xl bg-black/40 border border-white/15 flex items-center justify-center text-xl">
                ${f.emoji || `<i class="fa-solid ${f.icon}"></i>`}
              </div>
              <div>
                <div class="font-royal font-bold text-sm text-white">${escapeHtml(f.name)}</div>
                <div class="text-[10px] font-mono text-emerald-200">+${f.satietyHours}ч сытости • +${f.hpRestorePct}% HP</div>
              </div>
            </div>
            <span class="px-2 py-0.5 rounded-full bg-black/50 border border-white/15 text-[10px] font-mono text-white">Запас: ${owned}</span>
          </div>
          <p class="text-[11px] text-emerald-100/80 leading-snug">${escapeHtml(f.desc)}</p>
          <button type="button" onclick="window.__petsBuyFood('${escapeHtml(f.id)}')"
            class="tap-btn w-full py-2 rounded-xl bg-bank-gold text-black font-royal font-black text-[11px] uppercase shadow">
            Купить • ${formatBaityShort(f.price)}
          </button>
        </div>
      `;
    }).join('');
  }

  const pedGrid = document.getElementById('petsPedestalsGrid');
  if (pedGrid) {
    pedGrid.innerHTML = PET_PEDESTALS_SHOP.map(p => {
      const owned = state.ownedPedestals.includes(p.id);
      const equipped = state.showcase.pedestalId === p.id;
      return `
        <div class="rounded-2xl border border-bank-border bg-bank-surface/90 p-3.5 flex flex-col justify-between gap-2.5">
          <div class="h-20 rounded-xl flex items-center justify-center relative overflow-hidden border" style="background:${p.gradient}; border-color:${p.borderColor}">
            <i class="fa-solid ${p.icon} text-2xl text-white drop-shadow-lg"></i>
            ${equipped ? '<span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-bank-gold text-black text-[9px] font-black uppercase">На витрине</span>' : ''}
          </div>
          <div>
            <div class="font-royal font-bold text-sm text-white">${escapeHtml(p.name)}</div>
            <p class="text-[11px] text-emerald-200/75 mt-0.5">${escapeHtml(p.desc)}</p>
          </div>
          <button type="button" onclick="window.__petsBuyPedestal('${escapeHtml(p.id)}')"
            class="tap-btn w-full py-2 rounded-xl ${equipped ? 'bg-emerald-700/60 text-emerald-100' : owned ? 'bg-bank-darkest border border-bank-gold/50 text-bank-gold' : 'bg-bank-gold text-black'} font-royal font-black text-[11px] uppercase">
            ${equipped ? 'Установлен' : owned ? 'Поставить на витрину' : `Купить • ${formatBaityShort(p.price)}`}
          </button>
        </div>
      `;
    }).join('');
  }
}

function renderKennel() {
  const grid = document.getElementById('petsKennelGrid');
  const nextSlotWrap = document.getElementById('petsNextSlotWrap');
  if (!grid) return;

  const alloc = getSlotAllocation();
  const totalPending = state.pets.reduce((s, p) => { const l = computePetLiveStats(p); return s + (!l.isDead ? l.pendingIncome : 0); }, 0);
  const maxSlots = Number(state.config.maxSlots || 12);

  const bonusBanner = document.getElementById('petsEconBonusBanner');
  if (bonusBanner) {
    const bonusInfo = calcActivePetBonusPct(state.pets, state.config);
    const pct = typeof bonusInfo === 'number' ? bonusInfo : Number(bonusInfo?.totalBonusPct || 0);
    const af = state.autoFeed || {};
    const nowMs = Date.now();
    const afActive = af.mode === 'perm' || (af.mode === 'temp' && Number(af.expiresAt || 0) > nowMs && Number(af.feedingsLeft || 0) > 0);
    const afText = af.mode === 'perm'
      ? '🤖 Автокорм: Навсегда (активен)'
      : afActive
        ? `🤖 Автокорм: до ${new Date(af.expiresAt).toLocaleDateString('ru-RU')} (ост. ${af.feedingsLeft})`
        : '🤖 Автокорм: не активен';
    bonusBanner.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="text-xs text-emerald-100">
          <i class="fa-solid fa-sparkles text-amber-300 mr-1"></i>Экономический бонус Банка:
          <b class="text-amber-300 font-mono">+${pct.toFixed(1)}%</b>
          <span class="text-[10px] text-emerald-300/70 ml-1">(Легендарный +${state.config.incomeBonuses?.legendary ?? 1.5}%, Секретный +${state.config.incomeBonuses?.secret ?? 5}%)</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[10px] font-mono px-2 py-1 rounded-lg bg-bank-darkest border ${afActive ? 'border-emerald-400/50 text-emerald-300' : 'border-bank-border text-emerald-400/70'}">${afText}</span>
          ${afActive
            ? `<button type="button" onclick="window.__petsRunAutoFeed()" class="tap-btn px-2.5 py-1 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-emerald-950 font-bold text-[10px] uppercase">Проверить сейчас</button>`
            : `<button type="button" onclick="window.__petsBuyAutoFeed('temp')" class="tap-btn px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-[10px]">Автокорм 7д • ${formatBaityShort(state.config.autoFeed?.tempPrice ?? 100000000)}</button>
               <button type="button" onclick="window.__petsBuyAutoFeed('perm')" class="tap-btn px-2.5 py-1 rounded-lg bg-bank-gold text-black font-royal font-black text-[10px]">Навсегда • ${formatBaityShort(state.config.autoFeed?.permPrice ?? 1000000000)}</button>`
          }
        </div>
      </div>
    `;
  }

  if (nextSlotWrap) {
    nextSlotWrap.innerHTML = `
      <div class="flex flex-wrap items-center gap-2">
        ${totalPending > 0 ? `<button type="button" onclick="window.__petsClaimIncome(null)" class="tap-btn px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-emerald-950 text-xs font-royal font-black uppercase shadow"><i class="fa-solid fa-coins mr-1"></i> Собрать всё (+${formatBaityShort(totalPending)})</button>` : ''}
        <button type="button" onclick="window.__petsOpenBuySlot()" class="tap-btn px-3.5 py-2 rounded-xl bg-bank-darkest border border-bank-gold/55 hover:bg-bank-card text-bank-gold text-xs font-royal font-bold uppercase"><i class="fa-solid fa-sliders mr-1"></i> Управление слотами (${state.slots.length}/${maxSlots})</button>
      </div>
    `;
  }

  grid.innerHTML = alloc.map((slot, i) => {
    const slotR = getRarity(slot.rar);
    if (!slot.pet) {
      const startLen = getStartSlotsCount();
      const isPurchased = i >= startLen;
      const refundInfo = isPurchased ? getSlotSellRefundByRarity(slot.rar, state.config) : null;
      return `
        <div class="border-2 border-dashed border-bank-border rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-2 text-emerald-300/70 min-h-[260px] bg-bank-darkest/30">
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${slotR.badgeClass}">Слот #${i + 1} • до «${escapeHtml(slotR.label)}»</span>
          <i class="fa-solid fa-paw text-2xl opacity-35 mt-1"></i>
          <div class="text-xs font-semibold">Свободное место</div>
          <button type="button" onclick="window.__petsSwitchTab('craft')" class="text-[11px] text-bank-gold underline">Скрафтить питомца</button>
          ${isPurchased
            ? `<button type="button" onclick="window.__petsSellSlotByIndex(${i})" class="tap-btn mt-1 px-3 py-1 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 border border-rose-400/45 text-rose-200 text-[10px] font-bold">Продать слот (+${formatBaityShort(refundInfo.refund)})</button>`
            : `<span class="text-[9px] text-emerald-400/50">Базовый слот</span>`}
        </div>
      `;
    }
    const pet = slot.pet;
    const def = PETS_BY_ID[pet.petId];
    const r = getRarity(def.rarity);
    const live = computePetLiveStats(pet);
    const hpPct = Math.max(0, Math.min(100, Math.round((live.hp / live.maxHp) * 100)));
    const availFoods = getAvailableFoodsList();
    const feedCost = getFeedCost(def.rarity, state.config);
    const reviveCost = getReviveCost(def.rarity, state.config);
    const trainCost = calcTrainCost(def, live.level, state.config.rarities);
    const isPinned = state.showcase.petInstanceId === pet.id;

    return `
      <div class="bg-bank-surface/95 border ${live.isDead ? 'border-rose-500/70' : isPinned ? 'border-bank-gold/60' : 'border-bank-border'} rounded-2xl p-3 flex flex-col gap-2.5">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="font-royal font-bold text-sm text-white flex items-center gap-1.5">
              <span class="truncate">${escapeHtml(pet.name || def.name)}</span>
              <span class="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-mono text-emerald-200">Ур.${live.level}</span>
              <button type="button" onclick="window.__petsOpenRename('${escapeHtml(pet.id)}')" title="Переименовать" class="text-emerald-400 hover:text-bank-gold text-xs"><i class="fa-solid fa-pen"></i></button>
            </div>
            <div class="text-[10px] text-emerald-300/75 truncate">${escapeHtml(def.name)} • Слот #${i + 1} (${escapeHtml(slotR.labelShort)})</div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" onclick="window.__petsPinShowcase('${escapeHtml(pet.id)}')" title="На витрину профиля" class="w-6 h-6 rounded-full border ${isPinned ? 'bg-bank-gold text-black border-bank-gold' : 'bg-bank-darkest border-bank-border text-emerald-300 hover:text-bank-gold'} text-[10px] flex items-center justify-center"><i class="fa-solid fa-star"></i></button>
            <span class="px-1.5 py-0.5 rounded-full text-[9px] font-bold border ${r.badgeClass}">${escapeHtml(r.labelShort)}</span>
          </div>
        </div>

        <div onclick="window.__petsOpenDetail('${escapeHtml(pet.id)}')" title="Подробнее о питомце" class="cursor-pointer relative aspect-square w-full max-w-[140px] mx-auto rounded-2xl bg-gradient-to-b from-emerald-950/60 to-bank-darkest/80 border border-white/10 hover:border-bank-gold/60 overflow-hidden flex items-center justify-center p-2 transition-all">
          <img src="${escapeHtml(def.sprite)}" alt="${escapeHtml(def.name)}" class="w-full h-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.55)] ${live.isDead ? 'grayscale opacity-50' : ''}" loading="lazy">
          ${live.isDead ? '<span class="absolute inset-x-2 bottom-2 text-center py-1 rounded-lg bg-rose-900/90 text-rose-100 text-[10px] font-black uppercase">HP 0 • Воскрешение</span>' : ''}
        </div>

        <div class="space-y-1 text-[11px]">
          <div class="flex justify-between"><span class="text-emerald-300/80">Здоровье</span><span class="font-mono font-bold ${live.isDead ? 'text-rose-400' : 'text-white'}">${live.hp} / ${live.maxHp}</span></div>
          <div class="w-full h-1.5 rounded-full bg-bank-darkest overflow-hidden"><div class="h-full ${hpPct > 50 ? 'bg-emerald-400' : hpPct > 20 ? 'bg-amber-400' : 'bg-rose-500'}" style="width:${hpPct}%"></div></div>
          <div class="flex justify-between pt-0.5"><span class="text-emerald-300/80">Сытость</span><span class="font-semibold ${live.isDead ? 'text-rose-400' : live.isFed ? 'text-emerald-300' : 'text-amber-300'}">${live.isDead ? '0%' : live.isFed ? formatDuration(live.fedLeftMs) : `Голодает (-${state.config.hpDrainPerHour} HP/ч)`}</span></div>
          <div class="w-full h-1.5 rounded-full bg-bank-darkest overflow-hidden"><div class="h-full ${live.satietyPct > 30 ? 'bg-amber-400' : 'bg-rose-500'}" style="width:${live.satietyPct}%"></div></div>
          <div class="flex justify-between pt-0.5"><span class="text-emerald-300/80">Доход</span><span class="font-mono font-bold text-bank-gold">${formatBaityShort(live.hourlyIncome)}/ч</span></div>
        </div>

        ${live.isDead ? `
          <button type="button" onclick="window.__petsRevive('${escapeHtml(pet.id)}')" class="tap-btn w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-royal font-bold text-xs uppercase">
            <i class="fa-solid fa-heart-pulse mr-1"></i> Воскресить • ${formatBaityShort(reviveCost)}
          </button>
          <button type="button" onclick="window.__petsOpenDetail('${escapeHtml(pet.id)}')" class="tap-btn w-full py-1.5 px-2 rounded-xl bg-bank-darkest border border-bank-gold/40 hover:border-bank-gold text-bank-gold text-[10px] font-royal font-bold uppercase flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-circle-info"></i> Подробнее • Рынок • В карту
          </button>
          <button type="button" onclick="window.__petsShelter('${escapeHtml(pet.id)}')" class="tap-btn w-full py-1 px-2 rounded-lg bg-bank-darkest/80 border border-rose-500/30 hover:border-rose-400/60 text-rose-300/85 text-[10px] font-semibold flex items-center justify-between">
            <span><i class="fa-solid fa-house-heart mr-1"></i> Отдать в приют</span>
            <span class="font-mono">+${formatBaityShort(calcShelterRefund(pet, state.config))}</span>
          </button>
        ` : `
          <div class="space-y-1.5">
            ${availFoods.length > 0 ? `
              <select id="petFoodSel_${escapeHtml(pet.id)}" class="w-full bg-bank-darkest border border-bank-border rounded-lg px-2 py-1 text-[10px] text-emerald-100">
                ${availFoods.map(f => `<option value="${escapeHtml(f.id)}">${f.emoji} ${escapeHtml(f.name)} (+${f.satietyHours}ч) • ${state.foodInventory[f.id]} шт.</option>`).join('')}
                <option value="baity">💰 За байти (+24ч) • ${formatBaityShort(feedCost)}</option>
              </select>
            ` : ''}
            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" onclick="window.__petsFeed('${escapeHtml(pet.id)}')" class="tap-btn py-1.5 px-2 rounded-xl bg-amber-500/20 border border-amber-400/50 hover:bg-amber-500/30 text-amber-200 font-royal font-bold text-[10px] uppercase">
                <i class="fa-solid fa-bowl-food mr-1"></i> ${availFoods.length > 0 ? 'Покормить' : formatBaityShort(feedCost)}
              </button>
              <button type="button" onclick="window.__petsClaimIncome('${escapeHtml(pet.id)}')" class="tap-btn py-1.5 px-2 rounded-xl ${live.pendingIncome > 0 ? 'bg-emerald-600 hover:bg-emerald-500 text-emerald-950' : 'bg-bank-darkest border border-bank-border text-emerald-400/60'} font-royal font-black text-[10px] uppercase">
                <i class="fa-solid fa-coins mr-1"></i> ${live.pendingIncome > 0 ? `+${formatBaityShort(live.pendingIncome)}` : '0 ฿'}
              </button>
            </div>
            ${(() => {
              const tUntil = Number(pet.trainingUntil || 0);
              const tLeft = Math.max(0, tUntil - Date.now());
              const tDurMs = calcTrainDurationMs(def, live.level);
              if (tUntil > 0 && tLeft > 0) {
                return `<div class="w-full py-1.5 px-2.5 rounded-xl bg-indigo-950/70 border border-indigo-400/50 text-indigo-200 text-[10px] font-bold flex items-center justify-between">
                  <span><i class="fa-solid fa-dumbbell fa-bounce mr-1 text-indigo-300"></i> В качалочке → Ур.${live.level + 1}</span>
                  <span class="font-mono text-bank-gold" data-train-countdown="${tUntil}">${formatDuration(tLeft)}</span>
                </div>`;
              }
              if (tUntil > 0 && tLeft <= 0) {
                return `<button type="button" onclick="window.__petsClaimTraining('${escapeHtml(pet.id)}')" class="tap-btn w-full py-1.5 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-royal font-black text-[10px] uppercase">
                  <i class="fa-solid fa-check-double mr-1"></i> Завершить тренировку (Ур.${live.level + 1})
                </button>`;
              }
              if (live.level < MAX_PET_LEVEL) {
                return `<button type="button" onclick="window.__petsTrain('${escapeHtml(pet.id)}')" class="tap-btn w-full py-1.5 px-2 rounded-xl bg-indigo-500/20 border border-indigo-400/45 hover:bg-indigo-500/30 text-indigo-200 font-royal font-bold text-[10px] uppercase flex items-center justify-between gap-1">
                  <span class="truncate"><i class="fa-solid fa-dumbbell mr-1"></i> Качалочка (${formatDuration(tDurMs)})</span>
                  <span class="font-mono text-bank-gold shrink-0">${formatBaityShort(trainCost)}</span>
                </button>`;
              }
              return `<div class="text-center text-[10px] font-bold text-bank-gold py-1">★ Максимальный 10 уровень ★</div>`;
            })()}
            <button type="button" onclick="window.__petsShelter('${escapeHtml(pet.id)}')" class="tap-btn w-full py-1 px-2 rounded-lg bg-bank-darkest/80 border border-rose-500/30 hover:border-rose-400/60 text-rose-300/85 hover:text-rose-200 text-[10px] font-semibold flex items-center justify-between">
              <span><i class="fa-solid fa-house-heart mr-1"></i> Отдать в приют</span>
              <span class="font-mono">+${formatBaityShort(calcShelterRefund(pet, state.config))}</span>
            </button>
          </div>
        `}
      </div>
    `;
  }).join('');
}

function renderInventory() {
  const grid = document.getElementById('petsInventoryGrid');
  const bulkBar = document.getElementById('petsBulkToolbar');
  if (!grid) return;

  const entries = Object.entries(state.cards)
    .filter(([, cnt]) => Number(cnt) > 0)
    .map(([petId, cnt]) => ({ def: PETS_BY_ID[petId], cnt: Number(cnt) }))
    .filter(x => x.def)
    .filter(x => state.invFilterFamily === 'all' || x.def.family === state.invFilterFamily)
    .filter(x => state.invFilterRarity === 'all' || x.def.rarity === state.invFilterRarity)
    .sort((a, b) => (getRarity(b.def.rarity).order || 0) - (getRarity(a.def.rarity).order || 0));

  if (bulkBar) {
    bulkBar.classList.toggle('hidden', !state.selectMode);
    let totalCardsSel = 0;
    let totalValueSel = 0;
    state.selectedCards.forEach((qty, pid) => {
      const def = PETS_BY_ID[pid];
      if (!def) return;
      const q = Math.min(Number(state.cards[pid] || 0), Math.max(0, Number(qty || 0)));
      totalCardsSel += q;
      totalValueSel += q * Number(getRarity(def.rarity).quicksellValue || 0);
    });
    const selLabel = document.getElementById('petsSelectedCount');
    if (selLabel) selLabel.textContent = `Выбрано: ${totalCardsSel} шт. (~${formatBaityShort(totalValueSel)})`;
  }

  if (!entries.length) {
    grid.innerHTML = `<div class="col-span-full text-center py-10 text-emerald-300/70 text-sm">Карточек пока нет. Вскройте стикерпак в Магазине!</div>`;
    return;
  }

  grid.innerHTML = entries.map(({ def, cnt }) => {
    const r = getRarity(def.rarity);
    const req = getCraftCost(def.rarity, state.config);
    const selQty = Number(state.selectedCards.get(def.id) || 0);
    const isSel = selQty > 0;
    return `
      <div class="relative bg-bank-surface/90 border-2 ${isSel ? 'border-bank-gold shadow-[0_0_18px_rgba(212,175,55,0.32)]' : 'border-bank-border'} rounded-2xl p-2 flex flex-col gap-1.5 transition-all select-none"
           onpointerdown="window.__petsCardPressStart('${escapeHtml(def.id)}')"
           onpointerup="window.__petsCardPressEnd()"
           onpointerleave="window.__petsCardPressEnd()"
           onpointercancel="window.__petsCardPressEnd()">
        ${state.selectMode ? `
          <span class="absolute top-2.5 left-2.5 z-10 w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-black ${isSel ? 'bg-bank-gold border-bank-gold text-black' : 'bg-black/70 border-white/60 text-transparent'}">${isSel ? selQty : '✓'}</span>
        ` : ''}
        <span class="absolute top-2.5 right-2.5 z-10 px-1.5 py-0.5 rounded-full bg-black/80 border border-white/20 text-[10px] font-mono font-bold text-white">×${cnt}</span>

        <div class="aspect-[3/4] w-full rounded-xl overflow-hidden flex items-center justify-center cursor-pointer"
             onclick="window.__petsCardTap('${escapeHtml(def.id)}')">
          <img src="${escapeHtml(def.card)}" alt="${escapeHtml(def.name)}" class="w-full h-full object-contain pointer-events-none" loading="lazy">
        </div>

        <div class="text-center space-y-1">
          <div class="text-[11px] font-bold text-white truncate">${escapeHtml(def.name)}</div>
          ${state.selectMode && isSel ? `
            <div class="flex items-center justify-center gap-1 pt-0.5" onclick="event.stopPropagation()">
              <button type="button" onclick="window.__petsSetSelQty('${escapeHtml(def.id)}', -1)" class="w-6 h-5 rounded bg-bank-darkest border border-bank-border text-white text-xs font-bold">−</button>
              <span class="text-[10px] font-mono font-bold text-bank-gold min-w-[34px]">${selQty}/${cnt}</span>
              <button type="button" onclick="window.__petsSetSelQty('${escapeHtml(def.id)}', 1)" class="w-6 h-5 rounded bg-bank-darkest border border-bank-border text-white text-xs font-bold">+</button>
            </div>
          ` : `
            <div class="flex items-center justify-center gap-1">
              <span class="px-1.5 py-0.5 rounded-full text-[8px] font-bold border ${r.badgeClass}">${escapeHtml(r.labelShort)}</span>
              <span class="text-[9px] font-mono ${cnt >= req ? 'text-emerald-300 font-bold' : 'text-emerald-300/60'}">${cnt}/${req}</span>
            </div>
          `}
        </div>
      </div>
    `;
  }).join('');
}

function renderCraft() {
  const grid = document.getElementById('petsCraftGrid');
  if (!grid) return;

  let list = PETS_CATALOG.filter(p => Number(state.cards[p.id] || 0) > 0);
  if (state.craftOnlyReady) {
    list = list.filter(p => Number(state.cards[p.id] || 0) >= getCraftCost(p.rarity, state.config));
  }
  list.sort((a, b) => (getRarity(b.rarity).order || 0) - (getRarity(a.rarity).order || 0));

  if (!list.length) {
    grid.innerHTML = `<div class="col-span-full text-center py-10 text-emerald-300/70 text-sm">${state.craftOnlyReady ? 'Пока нет карточек, готовых к крафту. Снимите галочку «Только готовые», чтобы увидеть прогресс.' : 'Карточек пока нет.'}</div>`;
    return;
  }

  grid.innerHTML = list.map(def => {
    const r = getRarity(def.rarity);
    const have = Number(state.cards[def.id] || 0);
    const req = getCraftCost(def.rarity, state.config);
    const ready = have >= req;
    const hourly = calcPetHourlyIncome(def, state.config.rarities);
    return `
      <div class="bg-bank-surface border ${ready ? 'border-bank-gold/55' : 'border-bank-border'} rounded-2xl p-3 flex items-center gap-3">
        <div class="w-20 h-20 rounded-xl bg-bank-darkest/70 border border-white/5 shrink-0 flex items-center justify-center p-1.5">
          <img src="${escapeHtml(def.sprite)}" alt="${escapeHtml(def.name)}" class="w-full h-full object-contain drop-shadow" loading="lazy">
        </div>
        <div class="flex-1 min-w-0 space-y-1">
          <div class="font-royal font-bold text-sm text-white truncate">${escapeHtml(def.name)}</div>
          <div class="flex flex-wrap gap-1 items-center">
            <span class="px-2 py-0.5 rounded-full text-[9px] font-bold border ${r.badgeClass}">${escapeHtml(r.label)}</span>
            <span class="text-[10px] font-mono text-bank-gold">${formatBaityShort(hourly)}/ч</span>
          </div>
          <div class="text-[10px] text-emerald-300/80">Карточек: <b>${have} / ${req}</b> • HP ${def.hp}</div>
          <button type="button" ${ready ? '' : 'disabled'} onclick="window.__petsCraft('${escapeHtml(def.id)}')"
                  class="mt-1 tap-btn px-3 py-1.5 rounded-xl ${ready ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-emerald-950 font-black' : 'bg-bank-darkest text-emerald-400/40 cursor-not-allowed'} font-royal text-[10px] uppercase">
            ${ready ? `Создать (${req} → 1)` : `Ещё ${req - have} карт`}
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function renderMarket() {
  const grid = document.getElementById('petsMarketGrid');
  if (!grid) return;

  let list = (state.marketListings || []).filter(l => PETS_BY_ID[l.petId]);
  if (state.mktFilterType === 'pet') list = list.filter(l => l.listingType === 'pet');
  else if (state.mktFilterType === 'card') list = list.filter(l => l.listingType !== 'pet');
  if (state.mktFilterFamily !== 'all') list = list.filter(l => PETS_BY_ID[l.petId].family === state.mktFilterFamily);
  if (state.mktFilterRarity !== 'all') list = list.filter(l => PETS_BY_ID[l.petId].rarity === state.mktFilterRarity);
  if (state.mktOnlyMine && state.username) list = list.filter(l => l.seller === state.username);

  if (state.mktSort === 'price_asc') list.sort((a, b) => a.price - b.price);
  else if (state.mktSort === 'price_desc') list.sort((a, b) => b.price - a.price);
  else list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (!list.length) {
    grid.innerHTML = `<div class="col-span-full text-center py-8 text-emerald-300/70 text-xs">Лотов по выбранным фильтрам пока нет.</div>`;
    return;
  }

  grid.innerHTML = list.map(lot => {
    const def = PETS_BY_ID[lot.petId];
    const r = getRarity(def.rarity);
    const isMine = lot.seller === state.username;
    const isGrown = lot.listingType === 'pet' && lot.petSnapshot;
    const pSnap = lot.petSnapshot || {};
    const imgSrc = isGrown ? def.sprite : def.card;
    const titleStr = isGrown ? `${pSnap.name || def.name} (Ур.${pSnap.level || 1})` : def.name;
    return `
      <div class="bg-bank-surface/90 border ${isGrown ? 'border-bank-gold/50' : 'border-bank-border'} rounded-xl p-2 flex items-center gap-2">
        <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(def.name)}" class="w-11 h-14 object-contain rounded-lg shrink-0" loading="lazy">
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="text-[11px] font-bold text-white truncate flex items-center gap-1">
            ${isGrown ? '<span class="px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[8px] uppercase">Питомец</span>' : '<span class="px-1 py-0.2 rounded bg-emerald-500/15 text-emerald-300 text-[8px] uppercase">Карта</span>'}
            <span class="truncate">${escapeHtml(titleStr)}</span>
          </div>
          <div class="flex items-center gap-1 flex-wrap">
            <span class="px-1.5 py-0.5 rounded-full text-[8px] font-bold border ${r.badgeClass}">${escapeHtml(r.labelShort)}</span>
            ${isGrown ? `<span class="text-[8px] font-mono text-emerald-300">HP ${pSnap.hp ?? 100}/${pSnap.maxHp ?? 100}</span>` : ''}
            <span class="text-[9px] text-emerald-300/70 truncate">@${escapeHtml(lot.seller)}</span>
          </div>
          <div class="flex items-center justify-between gap-1 pt-0.5">
            <span class="font-mono font-bold text-[11px] text-bank-gold">${formatBaityShort(lot.price)}</span>
            ${isMine ? `
              <button type="button" onclick="window.__petsCancelMarket('${escapeHtml(lot.id)}')" class="tap-btn px-2 py-0.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-[9px] font-bold uppercase">Снять</button>
            ` : `
              <button type="button" onclick="window.__petsBuyMarket('${escapeHtml(lot.id)}')" class="tap-btn px-2 py-0.5 rounded-lg bg-bank-gold text-black text-[9px] font-royal font-black uppercase">Купить</button>
            `}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderTop20() {
  const tbody = document.getElementById('petsTop20Body');
  const updatedEl = document.getElementById('petsTop20Updated');
  if (updatedEl) {
    updatedEl.textContent = state.top20UpdatedAt
      ? `Кэш обновлён: ${new Date(state.top20UpdatedAt).toLocaleTimeString('ru-RU')} (Топ-20 • TTL 5 мин)`
      : 'Загрузка...';
  }
  if (!tbody) return;
  if (!state.top20.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-center py-6 text-emerald-300/60 text-xs">Пока нет записей.</td></tr>`;
    return;
  }
  tbody.innerHTML = state.top20.map((row, idx) => {
    const r = getRarity(row.bestRarity || 'common');
    return `
      <tr class="border-t border-bank-border/60">
        <td class="py-2 px-3 font-mono font-bold text-bank-gold">#${idx + 1}</td>
        <td class="py-2 px-3 text-white font-semibold">${escapeHtml(row.username)}</td>
        <td class="py-2 px-3 text-center"><span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${r.badgeClass}">${escapeHtml(r.labelShort)}</span></td>
        <td class="py-2 px-3 text-right font-mono text-emerald-300">${formatBaityShort(row.hourlyIncome)}/ч</td>
      </tr>
    `;
  }).join('');
}

function renderCatalog() {
  const grid = document.getElementById('petsCatalogGrid');
  if (!grid) return;

  const list = PETS_CATALOG
    .filter(p => state.catFilterFamily === 'all' || p.family === state.catFilterFamily)
    .filter(p => state.catFilterRarity === 'all' || p.rarity === state.catFilterRarity);

  grid.innerHTML = list.map(pet => {
    const r = getRarity(pet.rarity);
    const isHiddenSecret = pet.rarity === 'secret' && !state.discoveredPets.has(pet.id);
    const hourly = calcPetHourlyIncome(pet, state.config.rarities, 1);
    const have = Number(state.cards[pet.id] || 0);

    if (isHiddenSecret) {
      return `
        <div class="bg-bank-surface/65 border border-fuchsia-500/35 rounded-xl p-2 flex flex-col items-center text-center gap-1.5">
          <div class="w-full h-24 rounded-lg bg-bank-darkest/90 border border-fuchsia-500/25 flex flex-col items-center justify-center">
            <span class="text-2xl font-royal font-black text-fuchsia-300/60">???</span>
          </div>
          <div class="text-[11px] font-bold text-fuchsia-200 truncate w-full">Секретный</div>
          <span class="px-1.5 py-0.5 rounded-full text-[8px] font-bold border ${r.badgeClass}">Секрет</span>
        </div>
      `;
    }

    return `
      <div onclick="window.__petsInspectCatalog('${escapeHtml(pet.id)}')" class="cursor-pointer bg-bank-surface/90 border border-bank-border hover:border-bank-gold/65 rounded-xl p-2 flex flex-col gap-1.5 transition-all hover:-translate-y-0.5">
        <div class="relative w-full h-24 rounded-lg bg-bank-darkest/70 flex items-center justify-center p-1 overflow-hidden">
          <img src="${escapeHtml(pet.sprite)}" alt="${escapeHtml(pet.name)}" class="w-full h-full object-contain drop-shadow" loading="lazy">
          ${have > 0 ? `<span class="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-mono text-emerald-300">×${have}</span>` : ''}
        </div>
        <div class="space-y-0.5">
          <div class="text-[11px] font-bold text-white truncate">${escapeHtml(pet.name)}</div>
          <div class="flex items-center justify-between gap-1">
            <span class="px-1.5 py-0.5 rounded-full text-[8px] font-bold border ${r.badgeClass}">${escapeHtml(r.labelShort)}</span>
            <span class="text-[9px] font-mono text-bank-gold">${formatBaityShort(hourly)}/ч</span>
          </div>
          <div class="text-[9px] text-emerald-300/70 truncate">HP ${pet.hp} • ${escapeHtml(pet.skillName)}</div>
        </div>
      </div>
    `;
  }).join('');
}

function renderAll() {
  renderHeaderStats();
  renderShop();
  renderKennel();
  renderInventory();
  renderCraft();
  renderMarket();
  renderCatalog();
}

// -------------------- ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ --------------------
window.__petsSwitchTab = switchTab;
window.__petsSwitchShopSub = switchShopSubTab;
window.__petsToggleMobileMore = () => {
  state.mobileMoreOpen = !state.mobileMoreOpen;
  document.getElementById('petsMobileMoreSheet')?.classList.toggle('hidden', !state.mobileMoreOpen);
};
window.__petsBuyPack = buyPack;
window.__petsForceRipOpen = () => { commitPackRip(); };
window.__petsSwipeNextCard = swipeNextCard;
window.__petsSkipToSummary = () => { if (state.ripSession) { state.ripSession.stage = 'summary'; renderRipStage(); } };
window.__petsBuyFood = buyFood;
window.__petsBuyPedestal = buyPedestal;
window.__petsPinShowcase = pinPetToShowcase;
window.__petsCraft = craftPet;
window.__petsToggleCraftReady = (checked) => { state.craftOnlyReady = Boolean(checked); renderCraft(); };
window.__petsOpenBuySlot = openBuySlotModal;
window.__petsBuySlotByRarity = buySlotByRarity;
window.__petsSellSlotByIndex = sellSlotByIndex;
window.__petsFeed = feedPet;
window.__petsClaimIncome = claimPetIncome;
window.__petsRevive = revivePet;
window.__petsBuyMarket = buyMarketListing;
window.__petsCancelMarket = cancelMarketListing;
window.__petsRefreshTop20 = () => refreshTop20(true);
window.__petsToggleSelectMode = () => {
  state.selectMode = !state.selectMode;
  if (!state.selectMode) state.selectedCards.clear();
  renderInventory();
};
window.__petsSellSelected = sellSelectedCards;
window.__petsSellDuplicatesSafe = sellAllDuplicatesSafe;
window.__petsOpenRename = (instanceId) => {
  const pet = state.pets.find(p => p.id === instanceId);
  if (!pet) return;
  state.pendingRenamePetId = instanceId;
  const input = document.getElementById('renamePetInput');
  const errEl = document.getElementById('renamePetError');
  if (input) input.value = pet.name || '';
  if (errEl) errEl.classList.add('hidden');
  openModal('renamePetModal');
};
window.__petsSubmitRename = submitRenamePet;
window.__petsOpenListMarket = (petId) => {
  const def = PETS_BY_ID[petId];
  if (!def) return;
  state.pendingListPetId = petId;
  const titleEl = document.getElementById('listMarketPetTitle');
  const priceInput = document.getElementById('listCardPriceInput');
  if (titleEl) titleEl.textContent = `${def.name} (${getRarity(def.rarity).label})`;
  if (priceInput) priceInput.value = Math.round(Number(getRarity(def.rarity).quicksellValue || 1000) * 2);
  openModal('listMarketModal');
};
window.__petsSubmitListMarket = submitListOnMarket;
window.__petsCloseModal = closeModal;
window.__petsSetInvFilter = (k, v) => { if (k === 'family') state.invFilterFamily = v; else state.invFilterRarity = v; renderInventory(); };
window.__petsSetCatFilter = (k, v) => { if (k === 'family') state.catFilterFamily = v; else state.catFilterRarity = v; renderCatalog(); };
window.__petsSetMktFilter = (k, v) => {
  if (k === 'family') state.mktFilterFamily = v;
  else if (k === 'rarity') state.mktFilterRarity = v;
  else if (k === 'sort') state.mktSort = v;
  else if (k === 'mine') state.mktOnlyMine = Boolean(v);
  renderMarket();
};

// 3D-наклон объёмных бустеров при движении мыши/пальца
window.__petsTiltCard = (e, el) => {
  const rect = el.getBoundingClientRect();
  const px = (e.clientX - rect.left) / rect.width;
  const py = (e.clientY - rect.top) / rect.height;
  const rx = (0.5 - py) * 20;
  const ry = (px - 0.5) * 24;
  el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
  el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
  el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
};
window.__petsTiltReset = (el) => {
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
  el.style.setProperty('--gx', '50%');
  el.style.setProperty('--gy', '25%');
};
window.__petsFlipPack = () => {
  state.packFlipped = !state.packFlipped;
  renderRipStage();
};
window.__petsTrain = trainPet;
window.__petsSelectAllCards = selectAllVisibleCards;
window.__petsSetSelQty = setSelectedCardQty;
window.__petsSetSelDuplicates = setSelectedToDuplicatesOnly;

async function init() {
  state.username = getActiveUsername();
  if (!state.username) {
    document.getElementById('petsAuthGateBanner')?.classList.remove('hidden');
  } else if (hydrateStateCache()) {
    syncDiscovered();
    renderAll();
  }
  state.serverMode = isBackendApiConfigured();
  if (state.serverMode) {
    try {
      applyServerSnapshot(await apiCall('/pets/state'));
    } catch (e) {
      state.serverMode = false;
      subscribeFirebaseLive();
    }
  } else {
    subscribeFirebaseLive();
  }
  switchShopSubTab('packs');
  const initialHashTab = readPetsTabFromHash() || 'kennel';
  switchTab(initialHashTab);
  window.addEventListener('hashchange', () => {
    const hTab = readPetsTabFromHash();
    if (hTab && hTab !== state.tab) switchTab(hTab, { skipHash: true });
  });
  setInterval(() => { if (document.hidden) return; if (!state.serverMode) runLocalAutoFeedCycle({ silent: true }); if (state.tab === 'kennel') renderKennel(); renderHeaderStats(); }, 60000);
}

document.addEventListener('DOMContentLoaded', init);
function openCatalogPetModal(petId) {
  const def = PETS_BY_ID[petId];
  const body = document.getElementById('cardInspectBody');
  if (!def || !body) return;
  const r = getRarity(def.rarity);
  const fam = PET_FAMILIES[def.family];
  const have = Number(state.cards[petId] || 0);
  const req = getCraftCost(def.rarity, state.config);
  const hourly1 = calcPetHourlyIncome(def, state.config.rarities, 1);
  const hourly10 = calcPetHourlyIncome(def, state.config.rarities, MAX_PET_LEVEL);
  const hp10 = calcPetMaxHp(def, MAX_PET_LEVEL);

  body.innerHTML = `
    <div class="space-y-3 text-center">
      <div class="w-44 aspect-[3/4] mx-auto rounded-2xl overflow-hidden flex items-center justify-center p-1"
           style="box-shadow: 0 0 28px ${r.glowColor}55; border: 1px solid ${r.glowColor}88; background: radial-gradient(circle, ${r.glowColor}22, rgba(4,18,12,0.92));">
        <img src="${escapeHtml(def.card)}" alt="${escapeHtml(def.name)}" class="w-full h-full object-contain">
      </div>
      <div>
        <h3 class="font-royal font-black text-base text-white">${escapeHtml(def.name)}</h3>
        <div class="flex items-center justify-center gap-1.5 mt-1">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${r.badgeClass}">${escapeHtml(r.label)}</span>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-bank-darkest border border-bank-border text-emerald-200">${escapeHtml(fam?.name || def.family)}</span>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-1.5 text-[11px] text-left bg-bank-darkest/80 border border-bank-border rounded-xl p-2.5">
        <div><span class="text-emerald-400/75">HP (Ур.1→10):</span><br><b class="font-mono text-white">${def.hp} → ${hp10}</b></div>
        <div><span class="text-emerald-400/75">Доход/ч (Ур.1→10):</span><br><b class="font-mono text-bank-gold">${formatBaityShort(hourly1)} → ${formatBaityShort(hourly10)}</b></div>
        <div><span class="text-emerald-400/75">Навык:</span><br><b class="text-emerald-200">${escapeHtml(def.skillName)}</b></div>
        <div><span class="text-emerald-400/75">У вас карт / Крафт:</span><br><b class="font-mono ${have >= req ? 'text-emerald-300' : 'text-white'}">${have} / ${req}</b></div>
      </div>
      <div class="flex gap-2">
        ${have >= req ? `
          <button type="button" onclick="window.__petsCloseModal('cardInspectModal'); window.__petsSwitchTab('craft');" class="tap-btn flex-1 py-2 rounded-xl bg-bank-gold text-black font-royal font-black text-xs uppercase">Перейти к крафту</button>
        ` : `
          <button type="button" onclick="window.__petsCloseModal('cardInspectModal'); window.__petsSwitchTab('shop');" class="tap-btn flex-1 py-2 rounded-xl bg-bank-gold text-black font-royal font-black text-xs uppercase">В магазин паков</button>
        `}
        <button type="button" onclick="window.__petsCloseModal('cardInspectModal')" class="px-3.5 py-2 rounded-xl bg-bank-darkest border border-bank-border text-emerald-200 text-xs font-bold">Закрыть</button>
      </div>
    </div>
  `;
  openModal('cardInspectModal');
}

window.__petsInspectCatalog = openCatalogPetModal;
window.__petsClaimTraining = claimTraining;
window.__petsShelter = shelterPet;

// Ежесекундный тикер для обратного отсчёта в Качалочке
setInterval(() => {
  if (document.hidden) return;
  if (settleCompletedTrainings()) {
    if (state.tab === 'kennel') renderKennel();
    renderHeaderStats();
    return;
  }
  document.querySelectorAll('[data-train-countdown]').forEach(el => {
    const until = Number(el.getAttribute('data-train-countdown') || 0);
    const left = Math.max(0, until - Date.now());
    el.textContent = left > 0 ? formatDuration(left) : 'Готово!';
    if (left <= 0 && state.tab === 'kennel') renderKennel();
  });
}, 1000);

// =========================================================================
// V8.5.0: КАРТОЧКА ПИТОМЦА, ПРОДАЖА ВЫРАЩЕННЫХ ПИТОМЦЕВ, ВОЗВРАТ В КАРТУ, АВТОКОРМ
// =========================================================================

function openPetDetailModal(petInstanceId) {
  const pet = state.pets.find(p => p.id === petInstanceId);
  const modal = document.getElementById('petDetailModal');
  const body = document.getElementById('petDetailModalBody');
  if (!pet || !modal || !body) return;
  const def = PETS_BY_ID[pet.petId];
  if (!def) return;
  const r = getRarity(def.rarity);
  const live = computePetLiveStats(pet);
  const returnCost = calcReturnToCardCost(def, state.config);
  const econBonus = Number(state.config.incomeBonuses?.[def.rarity] || 0);
  const history = Array.isArray(pet.trainingHistory) ? pet.trainingHistory.slice(-5).reverse() : [];
  const feePct = Number(state.config.marketFeePercent ?? 5);

  body.innerHTML = `
    <div class="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
      <div class="w-32 h-32 rounded-2xl bg-bank-darkest border border-bank-gold/40 flex items-center justify-center p-2 shrink-0">
        <img src="${escapeHtml(def.sprite)}" alt="${escapeHtml(def.name)}" class="w-full h-full object-contain ${live.isDead ? 'grayscale opacity-50' : ''}">
      </div>
      <div class="flex-1 min-w-0 space-y-1.5 text-xs w-full">
        <div class="flex items-center justify-between gap-2">
          <h4 class="font-royal font-black text-base text-white truncate">${escapeHtml(pet.name || def.name)}</h4>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-bold border ${r.badgeClass}">${escapeHtml(r.label)}</span>
        </div>
        <div class="text-[11px] text-emerald-300/80">${escapeHtml(def.name)} • Уровень <b class="text-white">${live.level}</b> / ${MAX_PET_LEVEL}</div>
        <div class="grid grid-cols-2 gap-1.5 text-[11px] font-mono pt-1">
          <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border">HP: <b class="text-white">${live.hp}/${live.maxHp}</b></div>
          <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border">Доход: <b class="text-bank-gold">${formatBaityShort(live.hourlyIncome)}/ч</b></div>
          <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border">Бонус Банка: <b class="text-amber-300">${econBonus > 0 ? `+${econBonus}%` : '—'}</b></div>
          <div class="p-2 rounded-xl bg-bank-darkest border border-bank-border">Статус: <b class="${live.isDead ? 'text-rose-400' : live.isFed ? 'text-emerald-300' : 'text-amber-300'}">${live.isDead ? 'Мёртв' : live.isFed ? 'Сыт' : 'Голоден'}</b></div>
        </div>
      </div>
    </div>

    ${history.length ? `
      <div class="p-2.5 rounded-2xl bg-bank-darkest/80 border border-bank-border space-y-1">
        <div class="text-[10px] uppercase font-bold text-emerald-400">История тренировок</div>
        ${history.map(h => `<div class="text-[10px] font-mono text-emerald-200/85 flex justify-between"><span>Ур. ${h.fromLevel} → ${h.toLevel}</span><span>${new Date(h.at).toLocaleDateString('ru-RU')}</span></div>`).join('')}
      </div>
    ` : ''}

    <div class="space-y-2 pt-2 border-t border-bank-border">
      <div class="p-3 rounded-2xl bg-bank-darkest/90 border border-bank-gold/40 space-y-2">
        <div class="text-xs font-royal font-bold text-bank-gold"><i class="fa-solid fa-store mr-1"></i> Выставить выращенного питомца на рынок</div>
        <p class="text-[10px] text-emerald-300/75">Сохраняются имя, уровень, HP и история тренировок. Слот питомника освободится сразу. Комиссия рынка: ${feePct}%.</p>
        <div class="flex gap-2">
          <input type="number" id="listGrownPetPriceInput" min="1000" step="1000" value="${Math.max(10000, Math.round(returnCost * 1.5))}" class="flex-1 bg-bank-surface border border-bank-border rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-white" placeholder="Цена в Байти">
          <button type="button" onclick="window.__petsListGrownPet('${escapeHtml(pet.id)}')" class="tap-btn px-4 py-1.5 rounded-xl bg-bank-gold text-black font-royal font-black text-xs uppercase">Выставить</button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button type="button" onclick="window.__petsReturnToCard('${escapeHtml(pet.id)}')" class="tap-btn py-2 px-3 rounded-xl bg-indigo-950/80 border border-indigo-400/50 hover:bg-indigo-900/70 text-indigo-200 text-xs font-royal font-bold flex items-center justify-between">
          <span><i class="fa-solid fa-id-card mr-1"></i> Вернуть в карту</span>
          <span class="font-mono text-amber-300">-${formatBaityShort(returnCost)}</span>
        </button>
        <button type="button" onclick="document.getElementById('petDetailModal').classList.add('hidden'); window.__petsShelter('${escapeHtml(pet.id)}')" class="tap-btn py-2 px-3 rounded-xl bg-rose-950/70 border border-rose-500/40 hover:bg-rose-900/70 text-rose-200 text-xs font-royal font-bold flex items-center justify-between">
          <span><i class="fa-solid fa-house-heart mr-1"></i> В приют</span>
          <span class="font-mono text-emerald-300">+${formatBaityShort(calcShelterRefund(pet, state.config))}</span>
        </button>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
}

async function listGrownPetOnMarket(petInstanceId) {
  const priceEl = document.getElementById('listGrownPetPriceInput');
  const price = Math.round(Number(priceEl?.value || 0));
  if (!Number.isFinite(price) || price < 1000) return showToast('Минимальная цена: 1 000 ฿', 'error');
  if (!state.serverMode) return showToast('Продажа выращенных питомцев требует подключённого сервера Cloud Functions (настройте apiBaseUrl в js/security-config.js).', 'info');
  try {
    const res = await apiCall('/pets/market/list-pet', {
      method: 'POST',
      body: { petInstanceId, price }
    });
    if (res.snapshot) applyServerSnapshot(res.snapshot);
    document.getElementById('petDetailModal')?.classList.add('hidden');
    showToast('Выращенный питомец выставлен на рынок!', 'success');
    switchTab('market');
  } catch (e) {
    showToast(e.message || 'Ошибка выставления на рынок', 'error');
  }
}

async function returnPetToCard(petInstanceId) {
  const pet = state.pets.find(p => p.id === petInstanceId);
  if (!pet) return;
  const def = PETS_BY_ID[pet.petId];
  const cost = calcReturnToCardCost(def, state.config);
  if (!confirm(`Вернуть «${pet.name || def.name}» (Ур.${pet.level || 1}) в коллекцию карт?
Стоимость: ${formatBaityShort(cost)}. Прогресс уровня будет сброшен, слот освободится.`)) return;
  if (!state.serverMode) return showToast('Возврат питомца в карту требует подключённого сервера Cloud Functions (настройте apiBaseUrl в js/security-config.js).', 'info');
  try {
    const res = await apiCall('/pets/return-to-card', {
      method: 'POST',
      body: { petInstanceId }
    });
    if (res.snapshot) applyServerSnapshot(res.snapshot);
    document.getElementById('petDetailModal')?.classList.add('hidden');
    showToast(`Питомец возвращён в коллекцию карт (-${formatBaityShort(res.cost || cost)})`, 'success');
  } catch (e) {
    showToast(e.message || 'Ошибка возврата в карту', 'error');
  }
}

let _autoFeedCycleRunning = false;

function isAutoFeedActiveNow(af = state.autoFeed, nowMs = Date.now()) {
  if (!af || typeof af !== 'object') return false;
  if (af.mode === 'perm') return true;
  if (af.mode === 'temp' && Number(af.expiresAt || 0) > nowMs && Number(af.feedingsLeft || 0) > 0) return true;
  return false;
}

async function buyAutoFeed(mode) {
  const safeMode = mode === 'perm' ? 'perm' : 'temp';
  const afCfg = state.config.autoFeed || {};
  const price = safeMode === 'perm'
    ? Number(afCfg.permPrice ?? 1000000000)
    : Number(afCfg.tempPrice ?? 100000000);
  const durHours = Number(afCfg.tempDurationHours ?? 168);
  const maxFeedings = Number(afCfg.tempMaxFeedings ?? 50);
  const label = safeMode === 'perm'
    ? 'Навсегда (безлимит)'
    : `Таймер на ${Math.round(durHours / 24)} дн. (до ${maxFeedings} кормлений)`;
  if (!confirm(`Подключить таймер автокормления «${label}» за ${formatBaityShort(price)}?`)) return;

  if (state.serverMode) {
    try {
      const res = await apiCall('/pets/autofeed/buy', { method: 'POST', body: { mode: safeMode } });
      if (res.snapshot) applyServerSnapshot(res.snapshot);
      showToast('Таймер автокормления успешно подключён!', 'success');
      return;
    } catch (e) {
      showToast(e.message || 'Ошибка подключения автокормления', 'error');
      return;
    }
  }

  // Встроенный режим таймера (работает напрямую через Firebase RTDB без Cloud Functions)
  const tx = await atomicAdjustBalance(-price, price);
  if (!tx.ok) {
    showToast(tx.error || `Недостаточно средств (нужно ${formatBaityShort(price)}).`, 'error');
    return;
  }
  const now = Date.now();
  state.autoFeed = safeMode === 'perm'
    ? { mode: 'perm', purchasedAt: now, lastCheckAt: now }
    : { mode: 'temp', purchasedAt: now, expiresAt: now + durHours * 3600000, feedingsLeft: maxFeedings, lastCheckAt: now };

  const dbRef = window.firebase?.database ? window.firebase.database() : null;
  if (dbRef && state.userKey) {
    await dbRef.ref(`petsData/${state.userKey}/autoFeed`).set(state.autoFeed).catch(() => {});
  }
  await persistPetsState();
  renderAll();
  showToast(`⏱️ Таймер автокормления «${label}» подключён!`, 'success');
  runLocalAutoFeedCycle({ silent: true });
}

async function runLocalAutoFeedCycle({ silent = true } = {}) {
  if (_autoFeedCycleRunning) return 0;
  const now = Date.now();
  if (!isAutoFeedActiveNow(state.autoFeed, now)) return 0;
  _autoFeedCycleRunning = true;
  let fedCount = 0;
  let totalSpent = 0;

  try {
    const afCfg = state.config.autoFeed || {};
    const triggerMs = Math.max(0.5, Number(afCfg.triggerBeforeHours ?? 2)) * 3600000;
    const fedHours = Math.max(1, Number(state.config.fedDurationHours ?? 24));
    let changed = false;

    for (const pet of state.pets) {
      if (!isAutoFeedActiveNow(state.autoFeed, now)) break;
      const def = PETS_BY_ID[pet.petId];
      if (!def) continue;
      const live = computePetLiveStats(pet);
      if (live.isDead) continue;
      const timeLeftMs = Number(pet.fedUntil || 0) - now;
      if (timeLeftMs > triggerMs) continue;

      // Сначала пробуем использовать купленный корм из запасов
      let usedFood = false;
      const availFoods = getAvailableFoodsList();
      if (availFoods.length > 0) {
        const food = availFoods[0];
        state.foodInventory[food.id] = Math.max(0, Number(state.foodInventory[food.id] || 0) - 1);
        const addHrs = Number(food.satietyHours || fedHours);
        pet.fedUntil = Math.max(now, Number(pet.fedUntil || now)) + addHrs * 3600000;
        pet.hp = Math.min(live.maxHp, live.hp + Number(food.healHp || 20));
        pet.lastFedAt = now;
        usedFood = true;
      } else {
        const feedCost = Math.max(100, Math.round(Number(state.config.rarities?.[def.rarity]?.feedCost || DEFAULT_RARITIES[def.rarity]?.feedCost || 500)));
        const tx = await atomicAdjustBalance(-feedCost, feedCost);
        if (!tx.ok) continue;
        totalSpent += feedCost;
        pet.fedUntil = now + fedHours * 3600000;
        pet.hp = live.maxHp;
        pet.lastFedAt = now;
        usedFood = true;
      }

      if (usedFood) {
        fedCount++;
        changed = true;
        if (state.autoFeed.mode === 'temp') {
          state.autoFeed.feedingsLeft = Math.max(0, Number(state.autoFeed.feedingsLeft || 0) - 1);
        }
      }
    }

    if (changed) {
      state.autoFeed.lastCheckAt = now;
      const dbRef = window.firebase?.database ? window.firebase.database() : null;
      if (dbRef && state.userKey) {
        await dbRef.ref(`petsData/${state.userKey}/autoFeed`).set(state.autoFeed).catch(() => {});
      }
      await persistPetsState();
      renderAll();
      if (!silent || fedCount > 0) {
        const spentTxt = totalSpent > 0 ? ` (-${formatBaityShort(totalSpent)})` : ' (из запасов корма)';
        showToast(`⏱️ Автокормление покормило питомцев: ${fedCount}${spentTxt}`, 'success');
      }
    } else if (!silent) {
      showToast('Все живые питомцы уже сыты!', 'info');
    }
  } finally {
    _autoFeedCycleRunning = false;
  }
  return fedCount;
}

async function runAutoFeedNow() {
  if (state.serverMode) {
    try {
      const res = await apiCall('/pets/autofeed/run', { method: 'POST', body: {} });
      if (res.snapshot) applyServerSnapshot(res.snapshot);
      showToast(res.fedCount > 0 ? `Автокормление: покормлено питомцев (${res.fedCount})` : 'Все живые питомцы уже сыты!', 'success');
    } catch (e) {
      showToast(e.message || 'Ошибка автокормления', 'error');
    }
    return;
  }
  await runLocalAutoFeedCycle({ silent: false });
}

function setMarketTypeFilter(t) {
  state.mktFilterType = t || 'all';
  renderMarket();
}

window.__petsOpenDetail = openPetDetailModal;
window.__petsListGrownPet = listGrownPetOnMarket;
window.__petsReturnToCard = returnPetToCard;
window.__petsBuyAutoFeed = buyAutoFeed;
window.__petsRunAutoFeed = runAutoFeedNow;
window.__petsSetMarketType = setMarketTypeFilter;

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (settleCompletedTrainings() && state.tab === 'kennel') renderKennel();
      renderHeaderStats();
    }
  });
}
