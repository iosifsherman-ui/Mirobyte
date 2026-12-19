// =========================================================================
// BANK OF MIROBYTE v5.2.2 — ЕДИНАЯ СИСТЕМА 12 ЦВЕТОВЫХ ТЕМ (ПК И ТЕЛЕФОН)
// =========================================================================
// 12 согласованных цветовых тем всего сайта с уникальными названиями.
// Единый источник правды: полностью заменяет старый 4-темный список.
// Раздельное независимое хранение тем для Компьютера (desktop) и Телефона (mobile):
// - localStorage: mirobyte_site_theme_desktop / mirobyte_site_theme_mobile
// - RTDB: bankData/users/$userKey/devicePrefs/{desktop|mobile}/accentTheme
// Переключение темы для ПК НЕ сбрасывает тему для телефона и наоборот.

import { normalizeLogin, escapeHtml } from './math.js';

let Core = null;
let resizeListenerBound = false;

export const SITE_THEME_STORAGE_KEY = 'mirobyte_site_theme';
export const DESKTOP_THEME_STORAGE_KEY = 'mirobyte_site_theme_desktop';
export const MOBILE_THEME_STORAGE_KEY = 'mirobyte_site_theme_mobile';
export const DEFAULT_SITE_THEME = 'imperial_emerald';

export const SITE_THEMES = Object.freeze([
  {
    id: 'imperial_emerald',
    name: 'Imperial Emerald',
    tag: 'Классика Банка',
    desc: 'Фирменный тёмный изумруд и имперское золото BANK OF MIROBYTE.',
    swatches: ['#05110c', '#0d281e', '#e6c875', '#10b981']
  },
  {
    id: 'royal_dynasty',
    name: 'Royal Dynasty',
    tag: 'Золотая Династия',
    desc: 'Тёплый бронзовый обсидиан, царское золото и янтарный блеск Казны.',
    swatches: ['#100c05', '#221a0b', '#f5c84c', '#d97706']
  },
  {
    id: 'night_city',
    name: 'Night City',
    tag: 'Кибер-Неон',
    desc: 'Глубокий ночной фиолет мегаполиса с неоновой фуксией и золотом.',
    swatches: ['#0b0616', '#19102e', '#c084fc', '#f43f5e']
  },
  {
    id: 'capri',
    name: 'Capri',
    tag: 'Розовый Неон',
    desc: 'Сливовый неон, яркие розовые акценты и тёплое шампанское.',
    swatches: ['#140611', '#260d20', '#f472b6', '#fda4af']
  },
  {
    id: 'arasaka_blue',
    name: 'Arasaka Blue',
    tag: 'Корпоративный Техно',
    desc: 'Холодный электрический голубой и стальной графит высших корпораций.',
    swatches: ['#040b14', '#0b1b2e', '#38bdf8', '#0ea5e9']
  },
  {
    id: 'cyber_jade',
    name: 'Cyber Jade',
    tag: 'Кибер-Нефрит',
    desc: 'Глубокий морской графит, мятная бирюза и неоновый нефрит.',
    swatches: ['#031114', '#09242a', '#2dd4bf', '#34d399']
  },
  {
    id: 'imperial_obsidian',
    name: 'Imperial Obsidian',
    tag: 'Строгий Премиум',
    desc: 'Чистый чёрный обсидиан, античное золото и платиновые грани.',
    swatches: ['#070709', '#141418', '#e6c875', '#a1a1aa']
  },
  {
    id: 'crimson_citadel',
    name: 'Crimson Citadel',
    tag: 'Рубиновый Бархат',
    desc: 'Тёмный бордовый бархат, рубиновые акценты и тёплая латунь.',
    swatches: ['#140508', '#290c12', '#fb7185', '#f59e0b']
  },
  {
    id: 'sapphire_vault',
    name: 'Sapphire Vault',
    tag: 'Королевский Сапфир',
    desc: 'Глубокий сапфировый бархат хранилища и ледяное серебро.',
    swatches: ['#050918', '#0e1836', '#60a5fa', '#e2e8f0']
  },
  {
    id: 'arctic_silver',
    name: 'Arctic Silver',
    tag: 'Арктическая Платина',
    desc: 'Холодный полярный графит, серебристые панели и ледяной аквамарин.',
    swatches: ['#090d12', '#161f29', '#cbd5e1', '#67e8f9']
  },
  {
    id: 'arrakis_dune',
    name: 'Arrakis Dune',
    tag: 'Янтарь Пряности',
    desc: 'Тёмный базальт пустыни, горячий янтарь и глубокая сапфировая искра.',
    swatches: ['#120b05', '#24170b', '#fbbf24', '#38bdf8']
  },
  {
    id: 'matrix_terminal',
    name: 'Matrix Terminal',
    tag: 'Цифровой Код',
    desc: 'Угольный терминал с фосфорным зелёным и сдержанным золотом.',
    swatches: ['#020a04', '#071a0c', '#4ade80', '#eab308']
  }
]);

const VALID_THEME_IDS = new Set(SITE_THEMES.map(t => t.id));

// Безопасная миграция устаревших ID тем (v5.1 / v5.2 enhancements.js -> v5.2.2)
const LEGACY_THEME_MAP = Object.freeze({
  emerald: 'imperial_emerald',
  emerald_gold: 'imperial_emerald',
  gold: 'royal_dynasty',
  imperial_gold: 'royal_dynasty',
  obsidian: 'imperial_obsidian',
  royal_obsidian: 'imperial_obsidian',
  obsidian_royal: 'imperial_obsidian',
  midnight_sapphire: 'sapphire_vault',
  crimson_velvet: 'crimson_citadel',
  cyber: 'cyber_jade',
  cyber_neon: 'cyber_jade',
  midnight_gold: 'cyber_jade'
});

export function bindCoreToThemes(coreRef) {
  Core = coreRef;
  if (typeof window !== 'undefined' && !resizeListenerBound) {
    resizeListenerBound = true;
    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        applyActiveDeviceTheme();
      }, 120);
    });
  }
}

export function normalizeSiteThemeId(themeId) {
  const raw = String(themeId || '').trim();
  if (VALID_THEME_IDS.has(raw)) return raw;
  if (LEGACY_THEME_MAP[raw]) return LEGACY_THEME_MAP[raw];
  return DEFAULT_SITE_THEME;
}

export function getSiteThemeMeta(themeId) {
  const resolved = normalizeSiteThemeId(themeId);
  return SITE_THEMES.find(t => t.id === resolved) || SITE_THEMES[0];
}

export function isMobileThemeViewport() {
  if (Core?.userPrefs?.phoneShell) return true;
  if (typeof document !== 'undefined' && document.body?.classList?.contains('phone-shell-mode')) return true;
  if (typeof window !== 'undefined' && window.innerWidth < 768) return true;
  return false;
}

export function getSavedDeviceTheme(deviceType = 'desktop') {
  const bucket = deviceType === 'mobile' ? 'mobile' : 'desktop';
  const key = bucket === 'mobile' ? MOBILE_THEME_STORAGE_KEY : DESKTOP_THEME_STORAGE_KEY;
  try {
    const specific = localStorage.getItem(key);
    if (specific) return normalizeSiteThemeId(specific);
    // Обратная совместимость с единым ключом v5.2.1
    const legacy = localStorage.getItem(SITE_THEME_STORAGE_KEY);
    if (legacy) return normalizeSiteThemeId(legacy);
  } catch (e) {}
  return DEFAULT_SITE_THEME;
}

export function getSavedSiteTheme() {
  return getSavedDeviceTheme(isMobileThemeViewport() ? 'mobile' : 'desktop');
}

export function setSavedDeviceThemeLocal(deviceType, themeId) {
  const bucket = deviceType === 'mobile' ? 'mobile' : 'desktop';
  const resolved = normalizeSiteThemeId(themeId);
  const key = bucket === 'mobile' ? MOBILE_THEME_STORAGE_KEY : DESKTOP_THEME_STORAGE_KEY;
  try {
    localStorage.setItem(key, resolved);
    // Синхронизируем с mb_device_prefs_v1, чтобы enhancements.js видел актуальную тему
    const rawDp = JSON.parse(localStorage.getItem('mb_device_prefs_v1') || 'null');
    const dp = (rawDp && typeof rawDp === 'object') ? rawDp : { desktop: {}, mobile: {} };
    if (!dp.desktop || typeof dp.desktop !== 'object') dp.desktop = {};
    if (!dp.mobile || typeof dp.mobile !== 'object') dp.mobile = {};
    dp[bucket].accentTheme = resolved;
    dp._updatedAt = Date.now();
    localStorage.setItem('mb_device_prefs_v1', JSON.stringify(dp));
  } catch (e) {}
  return resolved;
}

export function applySiteTheme(themeId, options = {}) {
  const resolved = normalizeSiteThemeId(themeId);
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.setAttribute('data-site-theme', resolved);
    document.documentElement.dataset.mbTheme = resolved;
    if (document.body) document.body.dataset.mbTheme = resolved;
  }
  if (options.persistLocal !== false) {
    const targetDevice = options.deviceType || (isMobileThemeViewport() ? 'mobile' : 'desktop');
    setSavedDeviceThemeLocal(targetDevice, resolved);
  }
  return resolved;
}

export function applyActiveDeviceTheme(userObj = null) {
  const isMob = isMobileThemeViewport();
  const bucket = isMob ? 'mobile' : 'desktop';
  const u = userObj || (Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null);
  const userBucketTheme = u?.devicePrefs?.[bucket]?.accentTheme;
  const fallbackProfileTheme = u?.profileSettings?.siteTheme;
  const localTheme = getSavedDeviceTheme(bucket);

  // Приоритет: сохранённая тема конкретного устройства в профиле или локально
  let chosen = localTheme;
  try {
    const hasExplicitLocal = Boolean(localStorage.getItem(bucket === 'mobile' ? MOBILE_THEME_STORAGE_KEY : DESKTOP_THEME_STORAGE_KEY));
    if (!hasExplicitLocal && userBucketTheme) {
      chosen = normalizeSiteThemeId(userBucketTheme);
    } else if (!hasExplicitLocal && fallbackProfileTheme) {
      chosen = normalizeSiteThemeId(fallbackProfileTheme);
    }
  } catch (e) {
    if (userBucketTheme) chosen = normalizeSiteThemeId(userBucketTheme);
  }

  return applySiteTheme(chosen, { persistLocal: false });
}

export function syncSiteThemeFromUser(userObj) {
  if (userObj) {
    const legacySite = userObj?.profileSettings?.siteTheme;
    const dTheme = userObj?.devicePrefs?.desktop?.accentTheme || legacySite;
    const mTheme = userObj?.devicePrefs?.mobile?.accentTheme || legacySite;
    if (dTheme) setSavedDeviceThemeLocal('desktop', dTheme);
    if (mTheme) setSavedDeviceThemeLocal('mobile', mTheme);
  }
  const applied = applyActiveDeviceTheme(userObj);
  renderDualDeviceThemeSelectors();
  return applied;
}

export async function selectSiteThemeForDevice(deviceType, themeId) {
  const bucket = deviceType === 'mobile' ? 'mobile' : 'desktop';
  const resolved = setSavedDeviceThemeLocal(bucket, themeId);
  const meta = getSiteThemeMeta(resolved);

  const isMobNow = isMobileThemeViewport();
  if ((bucket === 'mobile' && isMobNow) || (bucket === 'desktop' && !isMobNow)) {
    applySiteTheme(resolved, { persistLocal: false });
  }

  // Обновляем локальный объект пользователя без затрагивания второго устройства!
  const u = (Core && Core.state && Core.state.currentUser) ? Core.findUser(Core.state.currentUser) : null;
  if (u) {
    if (!u.devicePrefs || typeof u.devicePrefs !== 'object') u.devicePrefs = {};
    if (!u.devicePrefs[bucket] || typeof u.devicePrefs[bucket] !== 'object') u.devicePrefs[bucket] = {};
    u.devicePrefs[bucket].accentTheme = resolved;
  }

  renderDualDeviceThemeSelectors();
  if (typeof window !== 'undefined' && typeof window.renderSettingsPage === 'function') {
    // Обновляем живой предпросмотр в секции устройств, если он открыт
    const dpEl = document.getElementById('settingsDevicePrefsContainer');
    if (dpEl && !document.getElementById('settingsCatView-device')?.classList.contains('hidden')) {
      window.renderSettingsPage();
    }
  }

  if (Core && Core.state && Core.state.currentUser && !Core.state.isDemoMode && Core.db) {
    const uKey = normalizeLogin(Core.state.currentUser);
    try {
      await Core.db.ref(`bankData/users/${uKey}/devicePrefs/${bucket}/accentTheme`).set(resolved);
    } catch (err) {
      console.error(`Failed to persist ${bucket} theme to RTDB:`, err);
    }
  }

  if (Core && typeof Core.showToast === 'function') {
    const deviceLabel = bucket === 'mobile' ? 'для телефона' : 'для компьютера';
    Core.showToast(`Тема ${deviceLabel} «${meta.name}» сохранена!`, 'success');
  }
  return resolved;
}

// Обратная совместимость со старым вызовом selectSiteTheme(id)
export async function selectSiteTheme(themeId) {
  const bucket = isMobileThemeViewport() ? 'mobile' : 'desktop';
  return selectSiteThemeForDevice(bucket, themeId);
}

function renderSingleDeviceThemeGrid(containerId, deviceType) {
  if (typeof document === 'undefined') return;
  const box = document.getElementById(containerId);
  if (!box) return;

  const bucket = deviceType === 'mobile' ? 'mobile' : 'desktop';
  const activeId = getSavedDeviceTheme(bucket);
  const badgeText = bucket === 'mobile' ? 'Активна (Телефон)' : 'Активна (ПК)';

  box.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      ${SITE_THEMES.map(t => {
        const isActive = t.id === activeId;
        const [bg, surf, accent, sec] = t.swatches;
        return `
          <button type="button" onclick="selectSiteThemeForDevice('${bucket}', '${t.id}')" class="tap-btn group text-left p-3 rounded-2xl border transition-all flex flex-col justify-between gap-2.5 ${isActive ? 'border-bank-gold bg-bank-card shadow-lg ring-1 ring-bank-gold/50' : 'border-bank-border bg-bank-darkest/90 hover:border-bank-gold/50 hover:bg-bank-surface/80'}">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="font-royal font-black text-xs text-white truncate">${escapeHtml(t.name)}</div>
                <div class="text-[9px] font-mono uppercase tracking-wider text-bank-gold/90">${escapeHtml(t.tag)}</div>
              </div>
              ${isActive
                ? `<span class="px-2 py-0.5 rounded-full bg-bank-gold text-black text-[9px] font-black uppercase flex-shrink-0">${badgeText}</span>`
                : `<span class="w-4 h-4 rounded-full border border-bank-border/80 flex-shrink-0"></span>`}
            </div>
            <!-- Визуальный образец мини-интерфейса темы -->
            <div class="w-full h-11 rounded-xl border p-1.5 flex items-center justify-between gap-1.5 overflow-hidden" style="background:${bg}; border-color:${accent}55;">
              <div class="flex-1 h-full rounded-lg px-2 flex flex-col justify-center gap-1" style="background:${surf}; border: 1px solid ${accent}33;">
                <div class="h-1.5 w-3/4 rounded-full" style="background:${accent};"></div>
                <div class="h-1 w-1/2 rounded-full opacity-75" style="background:${sec};"></div>
              </div>
              <div class="flex flex-col gap-1 items-center justify-center pr-0.5">
                <span class="w-3 h-3 rounded-full border border-white/20" style="background:${accent};"></span>
                <span class="w-2.5 h-2.5 rounded-full border border-white/20" style="background:${sec};"></span>
              </div>
            </div>
            <p class="text-[10px] text-emerald-200/75 leading-snug line-clamp-2">${escapeHtml(t.desc)}</p>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

export function renderDualDeviceThemeSelectors() {
  renderSingleDeviceThemeGrid('siteThemeSelectorDesktopRoot', 'desktop');
  renderSingleDeviceThemeGrid('siteThemeSelectorMobileRoot', 'mobile');
  // Fallback, если где-то ещё остался старый контейнер
  if (typeof document !== 'undefined' && document.getElementById('siteThemeSelectorRoot')) {
    renderSingleDeviceThemeGrid('siteThemeSelectorRoot', isMobileThemeViewport() ? 'mobile' : 'desktop');
  }
}

export function renderSiteThemeSelector(containerId = null) {
  if (containerId && containerId !== 'siteThemeSelectorRoot') {
    renderSingleDeviceThemeGrid(containerId, isMobileThemeViewport() ? 'mobile' : 'desktop');
    return;
  }
  renderDualDeviceThemeSelectors();
}
