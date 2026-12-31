// =========================================================================
// BANK OF MIROBYTE V7.5.0 (Release) — Модуль настроек питомцев для «Админ+»
//  - Выбор питомца из списка (каталог / питомцы игрока), без ручного ввода ID
//  - Обратная шкала крафта (5 / 4 / 3 / 2 / 1) и кормления (฿) по редкостям
//  - Автопроверка маржи EV банка
// =========================================================================

import { DEFAULT_PETS_CONFIG, PETS_CATALOG, calcPackQuicksellEV, formatBaityShort } from './pets-catalog.js';
import { SECURITY_CONFIG, isBackendApiConfigured } from './security-config.js';

const ADMIN_DRAFT_KEY = 'mb_pets_admin_draft_v72';

let currentCfg = structuredClone(DEFAULT_PETS_CONFIG);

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

async function adminApiCall(path, options = {}) {
  const base = (SECURITY_CONFIG.apiBaseUrl || '').replace(/\/+$/, '');
  const res = await fetch(`${base}${path}`, {
    method: options.method || 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getActiveSessionHeaders()
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function showAdminPetsStatus(msg, isErr = false) {
  const el = document.getElementById('adminPetsStatusMsg');
  if (!el) return;
  el.textContent = msg;
  el.className = `text-xs font-semibold px-3 py-2 rounded-xl border ${
    isErr
      ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
      : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
  }`;
  el.classList.remove('hidden');
}

function populateCatalogPetSelect(userPets = null) {
  const sel = document.getElementById('admPetsModPetSelect');
  if (!sel) return;
  if (Array.isArray(userPets) && userPets.length > 0) {
    sel.innerHTML = userPets.map(p => {
      const def = PETS_CATALOG.find(x => x.id === p.petId);
      const label = `${p.name || def?.name || p.petId} (${def?.name || p.petId} • ${def?.rarity || ''})`;
      return `<option value="${p.id}">${label}</option>`;
    }).join('');
    return;
  }
  sel.innerHTML = PETS_CATALOG.map(p =>
    `<option value="petId:${p.id}">${p.name} (${p.rarity})</option>`
  ).join('');
}

function hydrateInputs() {
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };

  setChk('admPetsEnabled', currentCfg.enabled);
  setChk('admPetsShopEnabled', currentCfg.shopEnabled);
  setChk('admPetsCraftEnabled', currentCfg.craftEnabled);
  setChk('admPetsMarketEnabled', currentCfg.marketEnabled);

  setVal('admPetsFedHours', currentCfg.fedDurationHours);
  setVal('admPetsHpDrain', currentCfg.hpDrainPerHour);
  setVal('admPetsMarketFee', currentCfg.marketFeePercent);
  setVal('admPetsReviveMult', currentCfg.reviveMultiplier);
  setVal('admPetsBonusLeg', currentCfg.incomeBonuses?.legendary ?? 1.5);
  setVal('admPetsBonusSec', currentCfg.incomeBonuses?.secret ?? 5.0);
  setVal('admPetsReturnMult', currentCfg.returnToCardMultiplier ?? 3.5);
  setVal('admPetsAutoTempPrice', currentCfg.autoFeed?.tempPrice ?? 100000000);
  setVal('admPetsAutoTempHours', currentCfg.autoFeed?.tempDurationHours ?? 168);
  setVal('admPetsAutoTempFeeds', currentCfg.autoFeed?.tempMaxFeedings ?? 50);
  setVal('admPetsAutoPermPrice', currentCfg.autoFeed?.permPrice ?? 1000000000);
  setVal('admOddsEpicPackEpic', currentCfg.packs?.epic_pack?.odds?.epic ?? 13);
  setVal('admOddsEpicPackLeg', currentCfg.packs?.epic_pack?.odds?.legendary ?? 1.4);
  setVal('admOddsEpicPackSec', currentCfg.packs?.epic_pack?.odds?.secret ?? 0.1);

  const fallbackCraft = { common: 5, rare: 4, epic: 3, legendary: 2, secret: 1 };
  ['common', 'rare', 'epic', 'legendary', 'secret'].forEach(r => {
    setVal(`admCraftCost_${r}`, currentCfg.rarities?.[r]?.craftCost ?? fallbackCraft[r]);
    setVal(`admFeedCost_${r}`, currentCfg.rarities?.[r]?.feedCost ?? 500);
  });

  setVal('admPackPriceCommon', currentCfg.packs?.common_pack?.basePrice ?? 15000);
  setVal('admPackPriceRare', currentCfg.packs?.rare_pack?.basePrice ?? 85000);
  setVal('admPackPriceEpic', currentCfg.packs?.epic_pack?.basePrice ?? 450000);
  setVal('admPackPriceCosmic', currentCfg.packs?.cosmic_singularity?.basePrice ?? 2800000);

  populateCatalogPetSelect();
  updateMarginPreview();
}

function readConfigFromInputs() {
  const getNum = (id, fallback) => {
    const v = Number(document.getElementById(id)?.value);
    return Number.isFinite(v) ? v : fallback;
  };
  const getChk = (id) => Boolean(document.getElementById(id)?.checked);

  const next = structuredClone(currentCfg);
  next.enabled = getChk('admPetsEnabled');
  next.shopEnabled = getChk('admPetsShopEnabled');
  next.craftEnabled = getChk('admPetsCraftEnabled');
  next.marketEnabled = getChk('admPetsMarketEnabled');

  next.fedDurationHours = Math.max(1, Math.min(168, getNum('admPetsFedHours', 24)));
  next.hpDrainPerHour = Math.max(1, Math.min(200, getNum('admPetsHpDrain', 10)));
  next.marketFeePercent = Math.max(0, Math.min(25, getNum('admPetsMarketFee', 5)));
  next.reviveMultiplier = Math.max(1, Math.min(20, getNum('admPetsReviveMult', 5)));
  next.returnToCardMultiplier = Math.max(1.5, Math.min(10, getNum('admPetsReturnMult', 3.5)));
  next.incomeBonuses = {
    ...(next.incomeBonuses || {}),
    legendary: Math.max(0, Math.min(20, getNum('admPetsBonusLeg', 1.5))),
    secret: Math.max(0, Math.min(50, getNum('admPetsBonusSec', 5.0)))
  };
  next.autoFeed = {
    ...(next.autoFeed || {}),
    tempPrice: Math.max(100000, Math.round(getNum('admPetsAutoTempPrice', 100000000))),
    tempDurationHours: Math.max(1, Math.min(720, Math.round(getNum('admPetsAutoTempHours', 168)))),
    tempMaxFeedings: Math.max(1, Math.min(500, Math.round(getNum('admPetsAutoTempFeeds', 50)))),
    permPrice: Math.max(1000000, Math.round(getNum('admPetsAutoPermPrice', 1000000000)))
  };
  if (next.packs?.epic_pack?.odds) {
    const ep = Math.max(1, Math.min(60, getNum('admOddsEpicPackEpic', 13)));
    const lg = Math.max(0.1, Math.min(20, getNum('admOddsEpicPackLeg', 1.4)));
    const sc = Math.max(0.01, Math.min(5, getNum('admOddsEpicPackSec', 0.1)));
    const rem = Math.max(10, Number((100 - ep - lg - sc).toFixed(2)));
    next.packs.epic_pack.odds = { common: 0, rare: rem, epic: ep, legendary: lg, secret: sc };
  }

  ['common', 'rare', 'epic', 'legendary', 'secret'].forEach(r => {
    if (next.rarities?.[r]) {
      next.rarities[r].craftCost = Math.max(1, Math.min(10, Math.round(getNum(`admCraftCost_${r}`, next.rarities[r].craftCost))));
      next.rarities[r].feedCost = Math.max(100, Math.round(getNum(`admFeedCost_${r}`, next.rarities[r].feedCost)));
    }
  });

  if (next.packs?.common_pack) next.packs.common_pack.basePrice = Math.max(1000, Math.round(getNum('admPackPriceCommon', 15000)));
  if (next.packs?.rare_pack) next.packs.rare_pack.basePrice = Math.max(1000, Math.round(getNum('admPackPriceRare', 85000)));
  if (next.packs?.epic_pack) next.packs.epic_pack.basePrice = Math.max(1000, Math.round(getNum('admPackPriceEpic', 450000)));
  if (next.packs?.cosmic_singularity) next.packs.cosmic_singularity.basePrice = Math.max(1000, Math.round(getNum('admPackPriceCosmic', 2800000)));
  return next;
}

export function updateMarginPreview() {
  const box = document.getElementById('admPetsMarginPreview');
  if (!box) return;
  const cfg = readConfigFromInputs();
  const rows = Object.values(cfg.packs || {}).sort((a, b) => (a.order || 99) - (b.order || 99));
  box.innerHTML = rows.map(p => {
    const ev = calcPackQuicksellEV(p, cfg.rarities);
    const margin = p.basePrice > 0 ? ((p.basePrice - ev) / p.basePrice) * 100 : 0;
    const ok = margin > 0;
    return `
      <div class="flex items-center justify-between text-[11px] py-1 border-b border-bank-border/50 last:border-0">
        <span class="text-white font-semibold">${p.name}</span>
        <span class="font-mono ${ok ? 'text-emerald-300' : 'text-rose-400'}">
          Цена: ${formatBaityShort(p.basePrice)} • EV: ${formatBaityShort(ev)} • Маржа: ${margin.toFixed(1)}% ${ok ? '✓' : '⚠ Убыток!'}
        </span>
      </div>
    `;
  }).join('');
}

export async function savePetsAdminConfig() {
  const next = readConfigFromInputs();
  for (const p of Object.values(next.packs || {})) {
    const ev = calcPackQuicksellEV(p, next.rarities);
    if (p.basePrice <= ev) {
      showAdminPetsStatus(`Ошибка: цена пака «${p.name}» (${formatBaityShort(p.basePrice)}) ниже EV квикселла (${formatBaityShort(ev)}).`, true);
      return;
    }
  }
  currentCfg = next;

  if (!isBackendApiConfigured()) {
    try {
      if (window.firebase && window.firebase.database) {
        await window.firebase.database().ref('petsConfig').set(next);
        showAdminPetsStatus('Настройки питомцев V7.5.0 сохранены в Firebase (petsConfig).');
        return;
      }
      localStorage.setItem(ADMIN_DRAFT_KEY, JSON.stringify(next));
      showAdminPetsStatus('Настройки V7.5.0 сохранены локально.');
    } catch (e) {
      showAdminPetsStatus(`Ошибка сохранения в Firebase: ${e.message}`, true);
    }
    return;
  }

  try {
    await adminApiCall('/admin/pets/config', { body: { config: next } });
    showAdminPetsStatus('Настройки питомцев сохранены на сервере (petsConfig).');
  } catch (e) {
    showAdminPetsStatus(`Ошибка сохранения: ${e.message}`, true);
  }
}

export async function loadUserPetsForAdmin() {
  const username = (document.getElementById('admPetsModUser')?.value || '').trim().toLowerCase();
  if (!username) { showAdminPetsStatus('Введите логин гражданина, чтобы загрузить его питомцев.', true); return; }
  if (!isBackendApiConfigured()) {
    showAdminPetsStatus('Список питомцев конкретного игрока загружается с сервера после деплоя Cloud Functions. Сейчас в списке показан весь каталог (20 питомцев).');
    populateCatalogPetSelect();
    return;
  }
  try {
    const data = await adminApiCall(`/admin/pets/user-pets/${encodeURIComponent(username)}`, { method: 'GET' });
    if (!data.pets || !data.pets.length) {
      showAdminPetsStatus(`У гражданина ${username} пока нет живых питомцев.`, true);
      populateCatalogPetSelect();
      return;
    }
    populateCatalogPetSelect(data.pets);
    showAdminPetsStatus(`Загружено питомцев у ${username}: ${data.pets.length}. Выберите нужного из списка.`);
  } catch (e) {
    showAdminPetsStatus(`Ошибка загрузки: ${e.message}`, true);
  }
}

export async function adminResetPetName() {
  const username = (document.getElementById('admPetsModUser')?.value || '').trim().toLowerCase();
  const targetVal = (document.getElementById('admPetsModPetSelect')?.value || '').trim();
  const fineAmount = Math.max(0, Math.round(Number(document.getElementById('admPetsModFine')?.value || 0)));
  if (!username || !targetVal) {
    showAdminPetsStatus('Укажите логин гражданина и выберите питомца из списка.', true);
    return;
  }
  if (!isBackendApiConfigured()) {
    showAdminPetsStatus('Сброс имени и штраф выполняются на сервере после деплоя Cloud Functions (/admin/pets/reset-name).', true);
    return;
  }
  try {
    const body = targetVal.startsWith('petId:')
      ? { username, petId: targetVal.slice(6), fineAmount }
      : { username, instanceId: targetVal, fineAmount };
    await adminApiCall('/admin/pets/reset-name', { body });
    showAdminPetsStatus(`Имя питомца у ${username} сброшено${fineAmount > 0 ? `, штраф ${formatBaityShort(fineAmount)} → казна` : ''}.`);
  } catch (e) {
    showAdminPetsStatus(`Ошибка: ${e.message}`, true);
  }
}

export function initPetsAdminPanel() {
  try {
    const draft = JSON.parse(localStorage.getItem(ADMIN_DRAFT_KEY) || 'null');
    if (draft && typeof draft === 'object') currentCfg = { ...DEFAULT_PETS_CONFIG, ...draft };
  } catch (e) {}
  hydrateInputs();
}

window.savePetsAdminConfig = savePetsAdminConfig;
window.loadUserPetsForAdmin = loadUserPetsForAdmin;
window.adminResetPetName = adminResetPetName;
window.updateAdminPetsMarginPreview = updateMarginPreview;
window.initPetsAdminPanel = initPetsAdminPanel;

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('adminCatBlock-pets')) initPetsAdminPanel();
});
