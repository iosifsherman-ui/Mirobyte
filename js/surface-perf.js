// =========================================================================
// BANK OF MIROBYTE v11.2.1 — ADAPTIVE GLASS & LIQUID GLASS PERFORMANCE ENGINE
// =========================================================================
// Управляемый механизм отложенного применения эффектов (progressive enhancement):
// 1. Один общий IntersectionObserver активирует backdrop-filter (.mb-glass-live)
//    только для карточек в области просмотра (с жёстким лимитом активных GPU-слоёв).
// 2. Во время активной прокрутки выставляется html[data-ui-scrolling="1"],
//    временно приглушая декоративные переходы/блики без скачков композиции.
// 3. Безопасный ограниченный rAF-сэмплер (без бесконечного цикла) оценивает
//    фактическое время кадра при взаимодействии и при просадках плавно снижает
//    уровень нагрузки data-ui-perf-tier: full -> balanced -> minimal.
// 4. Полностью уважает ручной выбор поверхности (matte/glass/liquid/void) и Lite.

const GLASS_CARD_SELECTOR = [
  '.guilloche-panel',
  '.guilloche-gold:not(#citizenMainCard)',
  '.rm-property-card',
  '.rm-vehicle-card',
  '.rm-biz-card',
  '.rm-art-card',
  '.rm-cat-tile',
  '.rm-biz-tile',
  '.rm-ticker-row',
  '.mb-settings-accordion'
].join(',');

const state = {
  initialized: false,
  observer: null,
  mutationObserver: null,
  observed: new WeakSet(),
  visibleSet: new Set(),
  scrollTimer: null,
  mutTimer: null,
  tier: 'full', // full | balanced | minimal
  manualLite: false,
  sampling: false,
  lastAvgFrameMs: 16.6,
  lastFpsEstimate: 60,
  sampleCount: 0
};

function isCoarsePointer() {
  try {
    return window.matchMedia('(hover: none), (pointer: coarse)').matches || window.innerWidth < 768;
  } catch (e) {
    return false;
  }
}

function getGlassSurfaceMode() {
  const s = document.documentElement?.dataset?.uiSurface || 'matte';
  return s === 'glass' || s === 'liquid' ? s : null;
}

function getMaxConcurrentLiveGlass() {
  if (state.manualLite || state.tier === 'minimal') return 0;
  const coarse = isCoarsePointer();
  if (state.tier === 'balanced') return coarse ? 4 : 8;
  return coarse ? 6 : 12;
}

function applyPerfTierToDOM() {
  const root = document.documentElement;
  if (!root) return;
  const isLite = root.dataset.uiPerf === 'lite';
  state.manualLite = isLite;
  const effectiveTier = isLite ? 'minimal' : state.tier;
  if (root.dataset.uiPerfTier !== effectiveTier) {
    root.dataset.uiPerfTier = effectiveTier;
  }
}

function syncVisibleGlassBudget() {
  const surface = getGlassSurfaceMode();
  const maxBudget = surface ? getMaxConcurrentLiveGlass() : 0;

  if (!surface || maxBudget === 0) {
    state.visibleSet.forEach(el => {
      if (el && el.classList) el.classList.remove('mb-glass-live');
    });
    return;
  }

  let active = 0;
  // Приоритет элементам ближе к центру viewport
  const vh = window.innerHeight || 800;
  const candidates = [];
  state.visibleSet.forEach(el => {
    if (!el || !el.isConnected) {
      state.visibleSet.delete(el);
      return;
    }
    const r = el.getBoundingClientRect();
    const dist = Math.abs((r.top + r.bottom) * 0.5 - vh * 0.5);
    candidates.push({ el, dist });
  });
  candidates.sort((a, b) => a.dist - b.dist);

  for (let i = 0; i < candidates.length; i++) {
    const el = candidates[i].el;
    if (active < maxBudget) {
      el.classList.add('mb-glass-live');
      active++;
    } else {
      el.classList.remove('mb-glass-live');
    }
  }
}

function observeGlassTargets(rootNode = document) {
  if (!state.observer || !rootNode || !rootNode.querySelectorAll) return;
  const nodes = rootNode.querySelectorAll(GLASS_CARD_SELECTOR);
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (!state.observed.has(el)) {
      state.observed.add(el);
      state.observer.observe(el);
    }
  }
}

// Безопасный ограниченный замер времени кадра (18 кадров при активности, без вечного rAF)
function sampleFrameBudgetOnce() {
  if (state.sampling || state.manualLite || !getGlassSurfaceMode()) return;
  if (typeof requestAnimationFrame !== 'function' || typeof performance === 'undefined') return;
  state.sampling = true;

  const targetFrames = 18;
  const deltas = [];
  let lastTs = performance.now();

  function step(now) {
    const dt = now - lastTs;
    lastTs = now;
    if (dt > 0 && dt < 250) deltas.push(dt);
    if (deltas.length < targetFrames) {
      requestAnimationFrame(step);
      return;
    }
    state.sampling = false;
    state.sampleCount++;
    if (deltas.length > 4) {
      const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
      state.lastAvgFrameMs = Math.round(avg * 10) / 10;
      state.lastFpsEstimate = Math.min(120, Math.round(1000 / Math.max(8, avg)));

      // Адаптивное понижение нагрузки при реальной просадке кадров (< 34 FPS -> balanced, < 22 FPS -> minimal)
      if (avg > 45 && state.tier !== 'minimal') {
        state.tier = 'minimal';
        applyPerfTierToDOM();
        syncVisibleGlassBudget();
      } else if (avg > 29 && state.tier === 'full') {
        state.tier = 'balanced';
        applyPerfTierToDOM();
        syncVisibleGlassBudget();
      }
    }
  }
  requestAnimationFrame(step);
}

function handleScrollActivity() {
  const root = document.documentElement;
  if (!root) return;
  if (root.dataset.uiScrolling !== '1') {
    root.dataset.uiScrolling = '1';
    if (getGlassSurfaceMode() && state.sampleCount < 6) {
      sampleFrameBudgetOnce();
    }
  }
  clearTimeout(state.scrollTimer);
  state.scrollTimer = setTimeout(() => {
    root.dataset.uiScrolling = '0';
    syncVisibleGlassBudget();
  }, 140);
}

export function refreshSurfacePerfEngine() {
  applyPerfTierToDOM();
  observeGlassTargets(document);
  syncVisibleGlassBudget();
}

export function initSurfacePerfEngine() {
  if (typeof window === 'undefined' || typeof document === 'undefined' || state.initialized) return;
  state.initialized = true;

  // Стартовый безопасный уровень с учётом аппаратных ограничений без привязки к User-Agent
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowCores = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4;
  const lowMem = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory > 0 && navigator.deviceMemory <= 4;
  if (reducedMotion) {
    state.tier = 'minimal';
  } else if (lowCores && lowMem) {
    state.tier = 'balanced';
  } else {
    state.tier = 'full';
  }
  applyPerfTierToDOM();

  if (typeof IntersectionObserver === 'function') {
    state.observer = new IntersectionObserver(entries => {
      let changed = false;
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const el = entry.target;
        if (entry.isIntersecting) {
          if (!state.visibleSet.has(el)) {
            state.visibleSet.add(el);
            changed = true;
          }
        } else {
          if (state.visibleSet.has(el)) {
            state.visibleSet.delete(el);
            el.classList.remove('mb-glass-live');
            changed = true;
          }
        }
      }
      if (changed) syncVisibleGlassBudget();
    }, { rootMargin: '120px 0px', threshold: 0.01 });
  }

  observeGlassTargets(document);

  // Точечный throttled MutationObserver только на контейнерах с карточками (не просыпается на тиках баланса/чата)
  if (typeof MutationObserver === 'function' && document.body) {
    const targetedRoots = [
      'businessesCatalogGrid',
      'realEstateCatalogGrid',
      'luxuryGarageCatalogGrid',
      'cosmicEmpireCatalogGrid',
      'marketAssetsList',
      'userBusinessesList',
      'settingsDeviceAppearanceRoot',
      'kennelGrid',
      'catalogGrid'
    ].map(id => document.getElementById(id)).filter(Boolean);

    state.mutationObserver = new MutationObserver((mutations) => {
      if (document.hidden) return;
      let hasElementAdds = false;
      for (let i = 0; i < mutations.length; i++) {
        if (mutations[i].addedNodes && mutations[i].addedNodes.length > 0) {
          hasElementAdds = true;
          break;
        }
      }
      if (!hasElementAdds) return;
      clearTimeout(state.mutTimer);
      state.mutTimer = setTimeout(() => {
        if (document.hidden) return;
        observeGlassTargets(document);
        syncVisibleGlassBudget();
      }, 150);
    });
    if (targetedRoots.length > 0) {
      targetedRoots.forEach(node => state.mutationObserver.observe(node, { childList: true }));
    } else {
      state.mutationObserver.observe(document.querySelector('main') || document.body, { childList: true, subtree: true });
    }

    // Отслеживаем смену data-ui-surface / data-ui-perf на <html>
    const attrObserver = new MutationObserver(() => {
      applyPerfTierToDOM();
      syncVisibleGlassBudget();
    });
    attrObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ui-surface', 'data-ui-perf', 'data-ui-theme']
    });
  }

  window.addEventListener('scroll', handleScrollActivity, { passive: true });
  window.addEventListener('resize', () => {
    clearTimeout(state.scrollTimer);
    state.scrollTimer = setTimeout(syncVisibleGlassBudget, 150);
  }, { passive: true });

  window.MBPerfEngine = {
    refresh: refreshSurfacePerfEngine,
    getStats: () => ({
      tier: document.documentElement?.dataset?.uiPerfTier || state.tier,
      surface: document.documentElement?.dataset?.uiSurface || 'matte',
      visibleTracked: state.visibleSet.size,
      activeLiveGlass: document.querySelectorAll('.mb-glass-live').length,
      maxBudget: getMaxConcurrentLiveGlass(),
      lastAvgFrameMs: state.lastAvgFrameMs,
      lastFpsEstimate: state.lastFpsEstimate
    }),
    setManualTier: (nextTier) => {
      if (['full', 'balanced', 'minimal'].includes(nextTier)) {
        state.tier = nextTier;
        applyPerfTierToDOM();
        syncVisibleGlassBudget();
      }
    }
  };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initSurfacePerfEngine(), { once: true });
  } else {
    initSurfacePerfEngine();
  }
}
