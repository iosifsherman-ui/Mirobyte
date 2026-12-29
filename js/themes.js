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
    name: 'Изумруд Миробайта',
    tag: 'Классика Банка',
    desc: 'Фирменный тёмный изумруд и имперское золото BANK OF MIROBYTE.',
    swatches: ['#05110c', '#0d281e', '#e6c875', '#10b981']
  },
  {
    id: 'royal_dynasty',
    name: 'Золото Смауга',
    tag: 'Властелин Колец',
    desc: 'Тёплый бронзовый обсидиан, сокровища Эребора и царское золото.',
    swatches: ['#100c05', '#221a0b', '#f5c84c', '#d97706']
  },
  {
    id: 'night_city',
    name: 'Найт-Сити 2077',
    tag: 'Cyberpunk 2077',
    desc: 'Ночной фиолет мегаполиса с неоновой фуксией и кибер-светом.',
    swatches: ['#0b0616', '#19102e', '#c084fc', '#f43f5e']
  },
  {
    id: 'capri',
    name: 'Алый Сэндэвистан',
    tag: 'Красный Неон',
    desc: 'Насыщенный ало-красный неон, кровавый импульс и тёмный карбон.',
    swatches: ['#160305', '#2e080d', '#ff2a3c', '#ff6b7a']
  },
  {
    id: 'arasaka_blue',
    name: 'Арасака Корп',
    tag: 'Cyberpunk Техно',
    desc: 'Холодный электрический голубой и стальной графит корпораций.',
    swatches: ['#040b14', '#0b1b2e', '#38bdf8', '#0ea5e9']
  },
  {
    id: 'cyber_jade',
    name: 'Матрица Нео',
    tag: 'Кибер-Нефрит',
    desc: 'Глубокий морской графит, мятная бирюза и неоновый нефрит.',
    swatches: ['#031114', '#09242a', '#2dd4bf', '#34d399']
  },
  {
    id: 'imperial_obsidian',
    name: 'Дарт Вейдер',
    tag: 'Звёздные Войны',
    desc: 'Чистый чёрный обсидиан, античное золото и платиновые грани.',
    swatches: ['#070709', '#141418', '#e6c875', '#a1a1aa']
  },
  {
    id: 'crimson_citadel',
    name: 'Алукард',
    tag: 'Хеллсинг • Рубин',
    desc: 'Тёмный бордовый бархат, рубиновые акценты и тёплая латунь.',
    swatches: ['#140508', '#290c12', '#fb7185', '#f59e0b']
  },
  {
    id: 'sapphire_vault',
    name: 'Сатору Годжо',
    tag: 'Бесконечность',
    desc: 'Глубокий сапфировый бархат и сияющее ледяное серебро.',
    swatches: ['#050918', '#0e1836', '#60a5fa', '#e2e8f0']
  },
  {
    id: 'arctic_silver',
    name: 'Король Лич',
    tag: 'Фростморн',
    desc: 'Полярный графит, серебристое стекло и ледяной аквамарин.',
    swatches: ['#090d12', '#161f29', '#cbd5e1', '#67e8f9']
  },
  {
    id: 'arrakis_dune',
    name: 'Дюна: Арракис',
    tag: 'Пол Атрейдес',
    desc: 'Тёмный базальт пустыни, горячий янтарь специй и сапфировая искра.',
    swatches: ['#120b05', '#24170b', '#fbbf24', '#38bdf8']
  },
  {
    id: 'matrix_terminal',
    name: 'Пип-Бой 3000',
    tag: 'Fallout Код',
    desc: 'Угольный ретро-терминал с фосфорным зелёным и золотом.',
    swatches: ['#020a04', '#071a0c', '#4ade80', '#eab308']
  },
  {
    id: 'monochrome_bw',
    name: 'Гатс / Берсерк',
    tag: 'Ч/Б Манга',
    desc: 'Чистый графитовый чёрный, белое стекло и серебряная сталь.',
    swatches: ['#09090b', '#1b1b20', '#f8fafc', '#a1a1aa']
  },
  {
    id: 'terracotta_sage',
    name: 'Мандалорец',
    tag: 'Бескар и Шалфей',
    desc: 'Глубокий петроль, мягкий шалфей и тёплая терракотовая медь.',
    swatches: ['#0d1d25', '#104c64', '#d59d80', '#c0754d']
  },
  {
    id: 'sunset_coral',
    name: 'Вайс-Сити 86',
    tag: 'GTA Закат',
    desc: 'Тёмный бархат ночи с тёплым персиково-коралловым свечением.',
    swatches: ['#140a0d', '#29141a', '#ff9b71', '#f472b6']
  },
  {
    id: 'aurora_violet',
    name: 'Джинкс / Аркейн',
    tag: 'Неон Аврора',
    desc: 'Глубокий индиго с сиренево-голубым стеклом и мягким светом.',
    swatches: ['#090c1c', '#161e3d', '#93a8ff', '#c084fc']
  },
  {
    id: 'arctic_glass',
    name: 'Саб-Зиро',
    tag: 'Хрустальный Лёд',
    desc: 'Прозрачное ледяное стекло, чистый голубой свет и холодное серебро.',
    swatches: ['#07121a', '#12293a', '#7dd3fc', '#e2e8f0']
  },
  {
    id: 'espresso_copper',
    name: 'Каэр Морхен',
    tag: 'Ведьмак • Медь',
    desc: 'Тёмный обжаренный эспрессо, тёплая медь и песочное золото.',
    swatches: ['#140b07', '#291810', '#e0a370', '#c0754d']
  },
  {
    id: 'crimson_eclipse',
    name: 'Акацуки',
    tag: 'Затмение • Алый',
    desc: 'Ночной стальной индиго, персиковый отсвет и алая луна.',
    swatches: ['#161e2f', '#242f49', '#e63946', '#ffa586']
  },
  {
    id: 'eva_unit01',
    name: 'Ева-01 / Токио-3',
    tag: 'Евангелион',
    desc: 'Тёмный броневой фиолет и яркий неоново-лаймовый импульс.',
    swatches: ['#0e0818', '#1e1233', '#a855f7', '#a3e635']
  },
  {
    id: 'nordic_slate',
    name: 'Скандинавский Шифер',
    tag: 'Кратос / Мидгард',
    badge: 'NORDIC',
    desc: 'Глубокий фьордовый синий с ледяным туманом и скандинавской сдержанностью.',
    swatches: ['#060d18', '#153452', '#93c5e8', '#d8ebf7']
  },
  {
    id: 'deep_teal_vault',
    name: 'Изумрудный Свод',
    tag: 'Deep Teal • Лес',
    desc: 'Глубокий хвойный изумруд, тёмный нефрит и мягкий мятный акцент.',
    swatches: ['#051F20', '#163832', '#8EB69B', '#235347']
  },
  {
    id: 'claret_imperial',
    name: 'Имперский Кларет',
    tag: 'Claret • Фиолет',
    desc: 'Королевский винный кларет, ночной русский фиолет и тёплое золото.',
    swatches: ['#0C0A3E', '#5C1030', '#FEE17D', '#990033']
  },
  {
    id: 'attica_obsidian',
    name: 'Аттика Обсидиан',
    tag: 'Back in Black',
    desc: 'Матовый угольный обсидиан в паре со спокойным шалфеем Аттики.',
    swatches: ['#16141C', '#2A292E', '#A1BCA9', '#E2ECE5']
  },
  {
    id: 'royal_amethyst',
    name: 'Аметист Суверена',
    tag: 'Royal Violet',
    desc: 'Глубокий королевский аметист, сиреневое свечение и бархатный индиго.',
    swatches: ['#0B0720', '#251340', '#D1B8FF', '#6A2EC8']
  },
  {
    id: 'amber_sovereign',
    name: 'Янтарный Резерв',
    tag: 'Amber Blaze',
    desc: 'Горячий янтарь, благородная охра и глубокий рубиновый подтон.',
    swatches: ['#140804', '#4C180A', '#FEE17D', '#E48200']
  },
  {
    id: 'nordic_lagoon',
    name: 'Северная Лагуна',
    tag: 'Holst • Океан',
    desc: 'Холодный морской горизонт, глубокий петроль и прозрачная лагуна.',
    swatches: ['#04202E', '#043655', '#8EE0F2', '#178684']
  },
  {
    id: 'cyber_mirage',
    name: 'Кибер-Мираж',
    tag: 'Neon Purple • Ice',
    desc: 'Графитовый чёрный, электрический фиолет и кристальный ледяной белый.',
    swatches: ['#161616', '#2A243A', '#F4F6FC', '#8A2BE2']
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
    const __htmlEl = document.documentElement;
  __htmlEl.classList.add('mb-theme-switching');
  __htmlEl.setAttribute('data-site-theme', resolved);
  requestAnimationFrame(() => requestAnimationFrame(() => __htmlEl.classList.remove('mb-theme-switching')));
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

  box.innerHTML = `
    <div class="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
      ${SITE_THEMES.map(t => {
        const isActive = t.id === activeId;
        const [bg, surf, accent, sec] = t.swatches;
        return `
          <button type="button" onclick="selectSiteThemeForDevice('${bucket}', '${t.id}')" title="${escapeHtml(t.name)} — ${escapeHtml(t.desc)}" class="mb-theme-tile tap-btn group relative p-2 rounded-2xl transition-all flex flex-col items-stretch gap-1.5 text-left ${isActive ? 'is-active' : ''}" style="background:${bg}; box-shadow: ${isActive ? `0 0 0 2px ${accent}, 0 8px 20px rgba(0,0,0,0.45)` : 'inset 0 1px 0 rgba(255,255,255,0.12), 0 4px 14px rgba(0,0,0,0.32)'};">
            <div class="w-full aspect-[4/3] rounded-xl relative overflow-hidden flex items-end justify-between p-1.5" style="background: linear-gradient(145deg, ${surf} 0%, ${bg} 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,0.18);">
              <div class="absolute -top-3 -right-3 w-10 h-10 rounded-full blur-md opacity-60 pointer-events-none" style="background:${accent};"></div>
              <div class="flex items-center gap-1 relative z-10">
                <span class="w-3.5 h-3.5 rounded-full shadow-sm" style="background:${accent}; box-shadow: 0 0 8px ${accent}88;"></span>
                <span class="w-2.5 h-2.5 rounded-full shadow-sm" style="background:${sec};"></span>
              </div>
              ${isActive ? `<span class="relative z-10 w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black text-black shadow" style="background:${accent};">✓</span>` : ''}
            </div>
            <div class="min-w-0 px-0.5">
              <div class="font-royal font-bold text-[10px] leading-tight text-white truncate">${escapeHtml(t.name)}</div>
              <div class="text-[8px] font-mono truncate opacity-75" style="color:${accent};">${escapeHtml(t.tag)}</div>
            </div>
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
