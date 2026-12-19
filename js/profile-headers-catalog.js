// =========================================================================
// BANK OF MIROBYTE v5.2.2 — УКРАШЕНИЯ ПРОФИЛЯ (ФОНЫ ШАПКИ ПРОФИЛЯ)
// =========================================================================
// Новая косметическая категория, полностью отделённая от «Драгоценностей».
// 18 статичных горизонтальных изображений с открытой лицензией (Unsplash URLs,
// без Base64 в Firebase) в 7 тематических коллекциях, цены 1 000 – 20 000 ฿.
// Архитектура каталога легко расширяется: достаточно добавить элемент в массив
// PROFILE_HEADERS_CATALOG или в appData.settings.customProfileHeaders.

import { normalizeLogin, escapeHtml, cleanFirebaseObject } from './math.js';

let Core = null;

export const PROFILE_HEADER_PREFIX = 'ph:';

export const PROFILE_HEADER_COLLECTIONS = Object.freeze([
  { id: 'all', title: 'Все коллекции', icon: '✨' },
  { id: 'architecture', title: 'Архитектура и города', icon: '🏛️' },
  { id: 'night_cities', title: 'Ночные мегаполисы', icon: '🌃' },
  { id: 'nature', title: 'Природа и пейзажи', icon: '🏔️' },
  { id: 'cosmos', title: 'Космос и галактики', icon: '🌌' },
  { id: 'futuristic', title: 'Футуристические города', icon: '🚀' },
  { id: 'neon', title: 'Неоновые композиции', icon: '⚡' },
  { id: 'interiors', title: 'Роскошные интерьеры', icon: '👑' }
]);

export const PROFILE_HEADERS_CATALOG = Object.freeze([
  // 1. Архитектура и современные города (3)
  {
    id: 'ph_arch_emerald_towers',
    title: 'Изумрудный Финансовый Квартал',
    collection: 'architecture',
    price: 1000,
    desc: 'Современные стеклянные небоскрёбы делового центра в утренней дымке.',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #062118 0%, #104935 55%, #0c1926 100%)',
    objectPosition: 'center 40%'
  },
  {
    id: 'ph_arch_golden_bridge',
    title: 'Имперская Панорама Моста',
    collection: 'architecture',
    price: 2500,
    desc: 'Величественный подвесной мост над заливом на закате золотого часа.',
    image: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #1d140a 0%, #5c3a14 50%, #0f1b2b 100%)',
    objectPosition: 'center 55%'
  },
  {
    id: 'ph_arch_marble_capitol',
    title: 'Колоннада Казначейства',
    collection: 'architecture',
    price: 5500,
    desc: 'Монументальная классическая архитектура и мраморные своды.',
    image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #151822 0%, #2d3448 55%, #0d111a 100%)',
    objectPosition: 'center 45%'
  },

  // 2. Ночные мегаполисы (3)
  {
    id: 'ph_night_tokyo_rain',
    title: 'Ночной Токио',
    collection: 'night_cities',
    price: 3500,
    desc: 'Сверкающие огни делового мегаполиса с высоты птичьего полёта.',
    image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #090c1c 0%, #1d2248 55%, #2b1235 100%)',
    objectPosition: 'center 50%'
  },
  {
    id: 'ph_night_manhattan_gold',
    title: 'Огни Манхэттена',
    collection: 'night_cities',
    price: 7500,
    desc: 'Панорама ночного финансового острова с отражением огней в воде.',
    image: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #080d18 0%, #1e2d44 55%, #3c2a12 100%)',
    objectPosition: 'center 52%'
  },
  {
    id: 'ph_night_dubai_spire',
    title: 'Золотой Горизонт Дубая',
    collection: 'night_cities',
    price: 12000,
    desc: 'Подсвеченные магистрали и башни ночного мегаполиса будущего.',
    image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #0a101d 0%, #1c2c4a 55%, #4a3414 100%)',
    objectPosition: 'center 42%'
  },

  // 3. Природа и пейзажи (3)
  {
    id: 'ph_nature_alpine_peaks',
    title: 'Альпийский Хребет',
    collection: 'nature',
    price: 1500,
    desc: 'Заснеженные вершины горного массива в чистом рассветном воздухе.',
    image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #0a1824 0%, #1f3c52 55%, #0e241f 100%)',
    objectPosition: 'center 45%'
  },
  {
    id: 'ph_nature_aurora_fjord',
    title: 'Северное Сияние Фьорда',
    collection: 'nature',
    price: 6500,
    desc: 'Изумрудные сполохи полярного сияния над зеркальной гладью озера.',
    image: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #031512 0%, #0d4b3a 55%, #0b1b33 100%)',
    objectPosition: 'center 40%'
  },
  {
    id: 'ph_nature_emerald_forest',
    title: 'Туманная Хвойная Долина',
    collection: 'nature',
    price: 4500,
    desc: 'Спокойный панорамный пейзаж горных лесов в утреннем тумане.',
    image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #05160e 0%, #123b26 55%, #0a1f18 100%)',
    objectPosition: 'center 50%'
  },

  // 4. Космос и галактики (3)
  {
    id: 'ph_cosmos_milky_way',
    title: 'Глубины Млечного Пути',
    collection: 'cosmos',
    price: 8500,
    desc: 'Россыпь далёких звёзд и галактическая дуга над тёмным горизонтом.',
    image: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #050714 0%, #1d1540 55%, #0a2038 100%)',
    objectPosition: 'center 50%'
  },
  {
    id: 'ph_cosmos_nebula_gold',
    title: 'Туманность Ориона',
    collection: 'cosmos',
    price: 13500,
    desc: 'Сияющие космические облака звёздной пыли в глубоком космосе.',
    image: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #06091a 0%, #18284e 55%, #2a183a 100%)',
    objectPosition: 'center 45%'
  },
  {
    id: 'ph_cosmos_orbital_horizon',
    title: 'Орбитальный Горизонт',
    collection: 'cosmos',
    price: 18000,
    desc: 'Вид на голубую дугу планеты и звёздную бездну с низкой орбиты.',
    image: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #020814 0%, #0d2b4e 55%, #041326 100%)',
    objectPosition: 'center 50%'
  },

  // 5. Футуристические города (2)
  {
    id: 'ph_futuristic_singapore_dome',
    title: 'Сады Будущего',
    collection: 'futuristic',
    price: 9500,
    desc: 'Биофутуристические башни и светящиеся купола мегаполиса XXI века.',
    image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #05131f 0%, #153752 55%, #241942 100%)',
    objectPosition: 'center 48%'
  },
  {
    id: 'ph_futuristic_cyber_metropolis',
    title: 'Синтетический Мегаполис',
    collection: 'futuristic',
    price: 15000,
    desc: 'Геометрический силуэт футуристических башен в неоновой дымке.',
    image: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #09091c 0%, #1a234a 55%, #341642 100%)',
    objectPosition: 'center 45%'
  },

  // 6. Неоновые композиции (2)
  {
    id: 'ph_neon_cyber_avenue',
    title: 'Неоновый Проспект',
    collection: 'neon',
    price: 11000,
    desc: 'Контрастные неоновые огни ночного квартала в стиле киберпанк.',
    image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #130724 0%, #3a125c 55%, #0c354c 100%)',
    objectPosition: 'center 50%'
  },
  {
    id: 'ph_neon_laser_grid',
    title: 'Кибернетический Поток',
    collection: 'neon',
    price: 16500,
    desc: 'Абстрактные световые линии и неоновые переливы высокого контраста.',
    image: 'https://images.unsplash.com/photo-1557682250-33bd709cbe85?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #160926 0%, #5b1b7a 55%, #1c4e80 100%)',
    objectPosition: 'center 50%'
  },

  // 7. Роскошные интерьеры (2)
  {
    id: 'ph_interior_private_vault',
    title: 'Имперский Зал Приёмов',
    collection: 'interiors',
    price: 19000,
    desc: 'Тёмный мрамор, тёплая архитектурная подсветка и атмосфера частного банка.',
    image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #16110a 0%, #3a2b16 55%, #0e1217 100%)',
    objectPosition: 'center 50%'
  },
  {
    id: 'ph_interior_penthouse_gold',
    title: 'Пентхаус Управляющего',
    collection: 'interiors',
    price: 20000,
    desc: 'Панорамные окна, премиальная отделка и золотистое вечернее освещение.',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
    fallbackGradient: 'linear-gradient(135deg, #120e08 0%, #443118 55%, #121822 100%)',
    objectPosition: 'center 48%'
  }
]);

let activeCollectionFilter = 'all';

export function bindCoreToProfileHeaders(coreRef) {
  Core = coreRef;
}

export function sanitizeHeaderImageUrl(url) {
  const s = String(url || '').trim();
  if (!s || s.length > 1000) return '';
  if (/^https:\/\//i.test(s) || /^\/(?!\/)/.test(s) || /^\.\/assets\//i.test(s)) return s;
  return '';
}

export function getProfileHeaderCatalog(customItemsObj = null) {
  const base = [...PROFILE_HEADERS_CATALOG];
  const seen = new Set(base.map(i => i.id));
  const src = customItemsObj || Core?.appData?.settings?.customProfileHeaders || {};
  if (src && typeof src === 'object') {
    Object.entries(src).forEach(([key, val]) => {
      if (!val || typeof val !== 'object') return;
      const id = String(val.id || key).trim();
      const img = sanitizeHeaderImageUrl(val.image);
      if (!id || !img || seen.has(id)) return;
      seen.add(id);
      base.push({
        id,
        title: String(val.title || id).slice(0, 80),
        collection: String(val.collection || 'architecture'),
        price: Math.max(1000, Math.min(20000, Math.round(Number(val.price || 5000)))),
        desc: String(val.desc || 'Пользовательское украшение шапки профиля.').slice(0, 180),
        image: img,
        fallbackGradient: String(val.fallbackGradient || 'linear-gradient(135deg, #062118 0%, #104935 100%)'),
        objectPosition: String(val.objectPosition || 'center center')
      });
    });
  }
  return base;
}

export function getProfileHeaderById(headerId, customItemsObj = null) {
  const cleanId = String(headerId || '').replace(/^ph:/, '').trim();
  if (!cleanId) return null;
  return getProfileHeaderCatalog(customItemsObj).find(item => item.id === cleanId) || null;
}

export function getCollectionMeta(collectionId) {
  return PROFILE_HEADER_COLLECTIONS.find(c => c.id === collectionId) || PROFILE_HEADER_COLLECTIONS[0];
}

export function getUserOwnedProfileHeaderIds(userObj) {
  const raw = userObj?.profileSettings?.ownedHeaderBgs;
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.map(x => String(x || '').trim()).filter(Boolean);
  }
  if (typeof raw === 'object') {
    return Object.entries(raw)
      .filter(([, v]) => Boolean(v))
      .map(([k]) => String(k || '').trim())
      .filter(Boolean);
  }
  return [];
}

export function hasOwnedProfileHeader(userObj, headerId) {
  const cleanId = String(headerId || '').replace(/^ph:/, '').trim();
  if (!cleanId) return false;
  return getUserOwnedProfileHeaderIds(userObj).includes(cleanId);
}

export function setProfileHeadersCollectionFilter(collectionId) {
  activeCollectionFilter = PROFILE_HEADER_COLLECTIONS.some(c => c.id === collectionId) ? collectionId : 'all';
  renderProfileHeadersShop();
}

export function renderProfileHeadersShop() {
  if (typeof document === 'undefined') return;
  const filterBar = document.getElementById('profileHeadersCollectionFilterBar');
  const grid = document.getElementById('profileHeadersCatalogGrid');
  if (!grid) return;

  const u = Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const ownedSet = new Set(getUserOwnedProfileHeaderIds(u));
  const activeBgId = String(u?.profileSettings?.headerBgDesignId || 'none');
  const catalog = getProfileHeaderCatalog();

  if (filterBar) {
    filterBar.innerHTML = PROFILE_HEADER_COLLECTIONS.map(col => {
      const isAct = activeCollectionFilter === col.id;
      const cnt = col.id === 'all' ? catalog.length : catalog.filter(i => i.collection === col.id).length;
      return `
        <button type="button" onclick="setProfileHeadersCollectionFilter('${col.id}')" class="tap-btn px-2.5 py-1.5 rounded-xl text-[10px] sm:text-xs font-royal font-bold whitespace-nowrap transition-all border ${isAct ? 'bg-bank-gold text-black border-bank-gold shadow-md' : 'bg-bank-darkest text-emerald-200 border-bank-border hover:border-bank-gold/50'}">
          ${col.icon} ${escapeHtml(col.title)} <span class="opacity-75 font-mono">(${cnt})</span>
        </button>
      `;
    }).join('');
  }

  const filtered = activeCollectionFilter === 'all'
    ? catalog
    : catalog.filter(i => i.collection === activeCollectionFilter);

  const fmt = (n) => Core?.formatBaity ? Core.formatBaity(n) : `${Number(n || 0).toLocaleString('ru-RU')} ฿`;

  grid.innerHTML = filtered.map(item => {
    const isOwned = ownedSet.has(item.id);
    const isEquipped = activeBgId === `${PROFILE_HEADER_PREFIX}${item.id}`;
    const colMeta = getCollectionMeta(item.collection);
    const canAfford = u ? Number(u.balance || 0) >= item.price : false;

    return `
      <div class="rounded-2xl bg-bank-darkest border ${isEquipped ? 'border-bank-gold ring-1 ring-bank-gold/50 shadow-lg' : (isOwned ? 'border-emerald-500/60' : 'border-bank-border hover:border-bank-gold/50')} overflow-hidden flex flex-col justify-between transition-all">
        <div>
          <div class="relative h-28 sm:h-32 w-full overflow-hidden bg-black" style="background:${item.fallbackGradient};">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" class="w-full h-full object-cover transition-transform duration-500 hover:scale-105" style="object-position:${escapeHtml(item.objectPosition || 'center center')};" onerror="this.style.display='none'">
            <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"></div>
            <div class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 border border-white/15 text-[9px] font-bold text-emerald-200 backdrop-blur-sm">
              ${colMeta.icon} ${escapeHtml(colMeta.title)}
            </div>
            ${isEquipped ? `<div class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-bank-gold text-black text-[9px] font-black uppercase shadow">Установлено</div>` : (isOwned ? `<div class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-emerald-500 text-black text-[9px] font-black uppercase shadow">Куплено</div>` : '')}
            <div class="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-2">
              <div class="font-royal font-black text-xs sm:text-sm text-white leading-tight drop-shadow">${escapeHtml(item.title)}</div>
            </div>
          </div>
          <div class="p-3 space-y-2">
            <p class="text-[11px] text-emerald-200/80 leading-snug line-clamp-2 min-h-[2.2rem]">${escapeHtml(item.desc)}</p>
            <div class="flex items-center justify-between text-[11px]">
              <span class="text-emerald-400/80 font-mono">Косметика профиля</span>
              <span class="font-royal font-black text-bank-gold">${fmt(item.price)}</span>
            </div>
          </div>
        </div>

        <div class="px-3 pb-3 pt-1 flex items-center gap-1.5">
          <button type="button" onclick="previewProfileHeaderCosmetic('${item.id}')" class="tap-btn px-2.5 py-2 rounded-xl bg-bank-surface hover:bg-bank-card border border-bank-border text-emerald-200 text-[10px] font-royal font-bold uppercase whitespace-nowrap">
            👁️ Превью
          </button>
          ${isEquipped ? `
            <button type="button" onclick="equipProfileHeaderCosmetic('none')" class="tap-btn flex-1 py-2 rounded-xl bg-bank-surface border border-bank-gold/60 text-bank-gold text-[10px] font-royal font-black uppercase">
              Снять фон
            </button>
          ` : (isOwned ? `
            <button type="button" onclick="equipProfileHeaderCosmetic('${item.id}')" class="tap-btn flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-royal font-black uppercase shadow">
              ✓ Установить в профиль
            </button>
          ` : `
            <button type="button" onclick="buyProfileHeaderCosmetic('${item.id}', this)" class="tap-btn flex-1 py-2 rounded-xl text-[10px] font-royal font-black uppercase shadow transition-all ${canAfford ? 'bg-gradient-to-r from-bank-gold to-yellow-600 text-black hover:brightness-110' : 'bg-bank-surface border border-bank-border text-emerald-400/60'}">
              Купить • ${fmt(item.price)}
            </button>
          `)}
        </div>
      </div>
    `;
  }).join('');
}

export function previewProfileHeaderCosmetic(headerId) {
  if (typeof document === 'undefined') return;
  const item = getProfileHeaderById(headerId);
  if (!item) return;

  const modal = document.getElementById('profileHeaderPreviewModal');
  const body = document.getElementById('profileHeaderPreviewBody');
  if (!modal || !body) return;

  const u = Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null;
  const isOwned = hasOwnedProfileHeader(u, item.id);
  const isEquipped = String(u?.profileSettings?.headerBgDesignId || '') === `${PROFILE_HEADER_PREFIX}${item.id}`;
  const colMeta = getCollectionMeta(item.collection);
  const fmt = (n) => Core?.formatBaity ? Core.formatBaity(n) : `${Number(n || 0).toLocaleString('ru-RU')} ฿`;
  const avatarHtml = u?.avatarUrl
    ? `<img src="${escapeHtml(u.avatarUrl)}" class="w-full h-full object-cover">`
    : `<i class="fa-solid fa-user-astronaut text-2xl text-bank-gold"></i>`;

  body.innerHTML = `
    <div class="space-y-4">
      <!-- Предпросмотр шапки публичного профиля -->
      <div class="relative rounded-2xl overflow-hidden border-2 border-bank-gold/60 shadow-2xl" style="background:${item.fallbackGradient};">
        <div class="absolute inset-0 bg-cover opacity-55" style="background-image:url('${escapeHtml(item.image)}'); background-position:${escapeHtml(item.objectPosition || 'center center')};"></div>
        <div class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/25"></div>
        <div class="relative p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div class="flex items-center gap-3.5 min-w-0">
            <div class="w-16 h-16 rounded-2xl border-2 border-bank-gold bg-black/80 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-lg">
              ${avatarHtml}
            </div>
            <div class="min-w-0">
              <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/60 border border-bank-gold/50 text-[9px] font-bold text-bank-gold uppercase mb-1">
                ${colMeta.icon} ${escapeHtml(colMeta.title)}
              </div>
              <div class="font-royal font-black text-lg text-white truncate">${escapeHtml(u?.username || 'Гражданин Банка')}</div>
              <div class="text-[11px] text-emerald-200/85">Так будет выглядеть шапка вашего публичного профиля</div>
            </div>
          </div>
          <span class="px-3 py-1.5 rounded-xl bg-black/70 border border-white/15 text-xs font-royal font-black text-bank-gold backdrop-blur-sm">
            ${fmt(item.price)}
          </span>
        </div>
      </div>

      <div class="p-3.5 rounded-2xl bg-bank-darkest border border-bank-border space-y-1.5">
        <div class="flex items-center justify-between gap-2">
          <h4 class="font-royal font-black text-sm text-white">${escapeHtml(item.title)}</h4>
          <span class="text-[10px] font-mono text-emerald-400">Статичный фон • Без перегрузки БД</span>
        </div>
        <p class="text-xs text-emerald-200/80">${escapeHtml(item.desc)}</p>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2">
        <button type="button" onclick="closeProfileHeaderPreviewModal()" class="tap-btn px-4 py-2 rounded-xl bg-bank-darkest border border-bank-border text-emerald-200 text-xs font-bold">
          Закрыть
        </button>
        ${isEquipped ? `
          <button type="button" onclick="equipProfileHeaderCosmetic('none'); closeProfileHeaderPreviewModal();" class="tap-btn px-4 py-2 rounded-xl bg-bank-surface border border-bank-gold text-bank-gold text-xs font-royal font-black uppercase">
            Снять с профиля
          </button>
        ` : (isOwned ? `
          <button type="button" onclick="equipProfileHeaderCosmetic('${item.id}'); closeProfileHeaderPreviewModal();" class="tap-btn px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-royal font-black uppercase shadow">
            ✓ Установить в профиль
          </button>
        ` : `
          <button type="button" onclick="buyProfileHeaderCosmetic('${item.id}', this)" class="tap-btn px-5 py-2 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black text-xs font-royal font-black uppercase shadow-lg">
            Купить за ${fmt(item.price)}
          </button>
        `)}
      </div>
    </div>
  `;

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function closeProfileHeaderPreviewModal() {
  if (typeof document === 'undefined') return;
  const modal = document.getElementById('profileHeaderPreviewModal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

export async function buyProfileHeaderCosmetic(headerId, btnEl = null) {
  if (!Core) return;
  if (Core.guardDemoReadOnly && Core.guardDemoReadOnly()) return;
  if (!Core.state.currentUser) return Core.showToast('Войдите в счёт, чтобы купить украшение профиля!', 'error');

  const item = getProfileHeaderById(headerId);
  if (!item) return Core.showToast('Украшение не найдено в каталоге.', 'error');

  const run = async () => {
    const u = Core.findUser(Core.state.currentUser);
    if (!u) return;
    if (hasOwnedProfileHeader(u, item.id)) {
      return Core.showToast(`Фон «${item.title}» уже есть в вашей коллекции!`, 'info');
    }
    if (Number(u.balance || 0) < item.price) {
      return Core.showToast(`Недостаточно средств! Нужно ${Core.formatBaity(item.price)}.`, 'error');
    }

    const opId = Core.newOperationId ? Core.newOperationId('PHBG') : `PHBG_${Date.now()}`;
    const debited = await Core.atomicBalanceChange(u.username, -item.price, { requireFunds: true, operationId: opId });
    if (!debited) return Core.showToast('Не удалось списать средства для покупки.', 'error');

    if (typeof Core.addTreasuryTaxOrProfit === 'function') {
      await Core.addTreasuryTaxOrProfit(item.price).catch(() => {});
    }

    const uKey = normalizeLogin(u.username);
    const prevOwned = (u.profileSettings?.ownedHeaderBgs && typeof u.profileSettings.ownedHeaderBgs === 'object' && !Array.isArray(u.profileSettings.ownedHeaderBgs))
      ? { ...u.profileSettings.ownedHeaderBgs }
      : {};
    getUserOwnedProfileHeaderIds(u).forEach(id => { prevOwned[id] = true; });
    prevOwned[item.id] = true;

    await Core.db.ref(`bankData/users/${uKey}/profileSettings/ownedHeaderBgs`).set(cleanFirebaseObject(prevOwned));
    if (!u.profileSettings || typeof u.profileSettings !== 'object') u.profileSettings = {};
    u.profileSettings.ownedHeaderBgs = prevOwned;

    Core.showToast(`🖼️ Украшение профиля «${item.title}» куплено! Теперь его можно установить в шапку профиля.`, 'success');
    closeProfileHeaderPreviewModal();
    syncAllProfileHeaderViews(null);
  };

  if (typeof Core.withOperationLock === 'function') {
    return Core.withOperationLock(`buy_ph_${item.id}`, btnEl, run);
  }
  return run();
}

export async function equipProfileHeaderCosmetic(headerId) {
  if (!Core) return;
  if (Core.guardDemoReadOnly && Core.guardDemoReadOnly()) return;
  if (!Core.state.currentUser) return Core.showToast('Войдите в счёт!', 'error');

  const u = Core.findUser(Core.state.currentUser);
  if (!u) return;
  const uKey = normalizeLogin(u.username);

  if (!headerId || headerId === 'none') {
    await Core.db.ref(`bankData/users/${uKey}/profileSettings/headerBgDesignId`).set('none');
    if (!u.profileSettings || typeof u.profileSettings !== 'object') u.profileSettings = {};
    u.profileSettings.headerBgDesignId = 'none';
    Core.showToast('Фон шапки профиля сброшен на стандартный градиент.', 'info');
    syncAllProfileHeaderViews('none');
    return;
  }

  const item = getProfileHeaderById(headerId);
  if (!item) return Core.showToast('Украшение не найдено.', 'error');
  if (!hasOwnedProfileHeader(u, item.id)) {
    return Core.showToast('Сначала приобретите это украшение, чтобы установить его в профиль.', 'error');
  }

  const value = `${PROFILE_HEADER_PREFIX}${item.id}`;
  await Core.db.ref(`bankData/users/${uKey}/profileSettings/headerBgDesignId`).set(value);
  if (!u.profileSettings || typeof u.profileSettings !== 'object') u.profileSettings = {};
  u.profileSettings.headerBgDesignId = value;

  Core.showToast(`✨ Фон «${item.title}» установлен в шапку вашего профиля!`, 'success');
  syncAllProfileHeaderViews(value);
}


export function syncAllProfileHeaderViews(nextHeaderBgId = null) {
  renderProfileHeadersShop();
  renderSettingsProfileHeadersBlock();
  if (typeof window !== 'undefined') {
    if (nextHeaderBgId !== null && typeof window.syncProfileEditorHeaderBg === 'function') {
      window.syncProfileEditorHeaderBg(nextHeaderBgId);
    }
    if (typeof window.refreshActivePublicProfileIfOpen === 'function') {
      window.refreshActivePublicProfileIfOpen();
    }
  }
}

export function renderSettingsProfileHeadersBlock(containerId = 'settingsProfileHeadersRoot') {
  if (typeof document === 'undefined') return;
  const box = document.getElementById(containerId);
  if (!box) return;

  const u = Core?.state?.currentUser ? Core.findUser(Core.state.currentUser) : null;
  if (!u) {
    box.innerHTML = `<div class="p-4 rounded-2xl bg-bank-darkest border border-bank-border text-xs text-emerald-300/70 text-center">Войдите в аккаунт для управления украшениями профиля.</div>`;
    return;
  }

  const ownedIds = getUserOwnedProfileHeaderIds(u);
  const ownedItems = ownedIds
    .map(id => getProfileHeaderById(id, Core?.appData?.settings?.customProfileHeaders))
    .filter(Boolean);
  const activeBgId = String(u.profileSettings?.headerBgDesignId || 'none');
  const activeHeaderItem = activeBgId.startsWith(PROFILE_HEADER_PREFIX)
    ? getProfileHeaderById(activeBgId.slice(PROFILE_HEADER_PREFIX.length), Core?.appData?.settings?.customProfileHeaders)
    : null;
  const fmt = (n) => Core?.formatBaity ? Core.formatBaity(n) : `${Number(n || 0).toLocaleString('ru-RU')} ฿`;

  const goMarketJs = "openMarketDirect('privileges'); setTimeout(() => window.switchCustomizationSubTab && window.switchCustomizationSubTab('headers'), 60);";

  if (ownedItems.length === 0) {
    box.innerHTML = `
      <div class="p-5 sm:p-6 rounded-2xl bg-bank-darkest/90 border border-dashed border-bank-gold/40 text-center space-y-3">
        <div class="w-12 h-12 mx-auto rounded-2xl bg-bank-surface border border-bank-gold/40 flex items-center justify-center text-xl text-bank-gold">
          <i class="fa-solid fa-panorama"></i>
        </div>
        <div class="space-y-1">
          <h4 class="font-royal font-black text-sm text-white">У вас пока нет приобретённых фонов шапки</h4>
          <p class="text-xs text-emerald-300/80 max-w-md mx-auto">В магазине доступно 18 фонов в 7 коллекциях по цене от 1 000 до 20 000 ฿. Перед покупкой можно включить живой предпросмотр.</p>
        </div>
        <button type="button" onclick="${goMarketJs}" class="tap-btn px-4 py-2 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black font-royal font-black text-xs uppercase shadow-lg">
          🛒 Перейти в магазин фонов →
        </button>
      </div>
    `;
    return;
  }

  box.innerHTML = `
    <div class="space-y-3.5">
      <div class="p-3 rounded-2xl bg-bank-darkest border border-bank-gold/40 flex flex-wrap items-center justify-between gap-2.5">
        <div class="text-xs space-y-0.5">
          <div class="text-emerald-300/85">Приобретено фонов: <b class="text-bank-gold font-mono">${ownedItems.length}</b></div>
          <div class="text-[11px] text-emerald-200/80">
            Текущий фон шапки: ${activeHeaderItem
              ? `<b class="text-white">${escapeHtml(activeHeaderItem.title)}</b>`
              : `<span class="text-emerald-400/75">Стандартный градиент</span>`}
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          ${activeHeaderItem ? `
            <button type="button" onclick="equipProfileHeaderCosmetic('none')" class="tap-btn px-3 py-1.5 rounded-xl bg-bank-surface hover:bg-rose-950/70 border border-rose-500/40 text-rose-200 text-[10px] font-royal font-bold uppercase">
              ✕ Снять фон
            </button>
          ` : ''}
          <button type="button" onclick="${goMarketJs}" class="tap-btn px-3 py-1.5 rounded-xl bg-gradient-to-r from-bank-gold to-yellow-600 text-black text-[10px] font-royal font-black uppercase shadow">
            🛒 Магазин фонов →
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        ${ownedItems.map(item => {
          const isEquipped = activeBgId === `${PROFILE_HEADER_PREFIX}${item.id}`;
          const colMeta = getCollectionMeta(item.collection);
          return `
            <div class="rounded-2xl bg-bank-darkest border ${isEquipped ? 'border-bank-gold ring-1 ring-bank-gold/50 shadow-lg' : 'border-bank-border hover:border-bank-gold/50'} overflow-hidden flex flex-col justify-between transition-all">
              <div>
                <div class="relative h-24 w-full overflow-hidden bg-black" style="background:${item.fallbackGradient};">
                  <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" class="w-full h-full object-cover" style="object-position:${escapeHtml(item.objectPosition || 'center center')};" onerror="this.style.display='none'">
                  <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent"></div>
                  <div class="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 border border-white/15 text-[9px] font-bold text-emerald-200 backdrop-blur-sm">
                    ${colMeta.icon} ${escapeHtml(colMeta.title)}
                  </div>
                  ${isEquipped
                    ? `<div class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-bank-gold text-black text-[9px] font-black uppercase shadow">✓ Установлен</div>`
                    : `<div class="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-400/50 text-emerald-300 text-[9px] font-bold uppercase">В коллекции</div>`}
                  <div class="absolute bottom-2 left-2.5 right-2.5 font-royal font-black text-xs text-white truncate drop-shadow">${escapeHtml(item.title)}</div>
                </div>
                <div class="px-3 pt-2 pb-1.5 flex items-center justify-between text-[10px]">
                  <span class="text-emerald-300/75 truncate pr-2">${escapeHtml(item.desc)}</span>
                  <span class="font-mono text-bank-gold flex-shrink-0">${fmt(item.price)}</span>
                </div>
              </div>
              <div class="px-3 pb-3 pt-1 flex items-center gap-1.5">
                <button type="button" onclick="previewProfileHeaderCosmetic('${item.id}')" class="tap-btn px-2.5 py-1.5 rounded-xl bg-bank-surface hover:bg-bank-card border border-bank-border text-emerald-200 text-[10px] font-royal font-bold uppercase whitespace-nowrap">
                  👁️ Превью
                </button>
                ${isEquipped ? `
                  <button type="button" onclick="equipProfileHeaderCosmetic('none')" class="tap-btn flex-1 py-1.5 rounded-xl bg-bank-surface hover:bg-rose-950/60 border border-bank-gold/60 text-bank-gold text-[10px] font-royal font-black uppercase">
                    Снять фон
                  </button>
                ` : `
                  <button type="button" onclick="equipProfileHeaderCosmetic('${item.id}')" class="tap-btn flex-1 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-royal font-black uppercase shadow">
                    ✓ Установить
                  </button>
                `}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}
