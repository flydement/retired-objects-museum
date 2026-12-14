import { showToast } from './toast.js';

const Catalog = window.MuseumCatalog;
const STORAGE_KEY = 'retired_objects_museum_v1';
const PREFS_KEY = 'retired_objects_museum_prefs';
export const SORT_KEYS = ['display', 'years', 'tributes', 'end', 'start', 'name'];

export const state = {
  exhibits: [],
  favorites: [],
  nextSequence: 7,
  theme: 'day',
  sortKey: 'display',
  viewMode: 'grid',
  visits: 0
};

function cloneDefaults() {
  return Catalog.DEFAULT_EXHIBITS.map((item) => ({ ...item, notes: [] }));
}

export function todayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function serviceYears(item) {
  return Math.max(0, Number(item.endYear) - Number(item.startYear));
}

export function sanitizeExhibit(raw, fallbackSeq) {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 48);
  if (!name) return null;
  const currentYear = new Date().getFullYear();
  const validCategories = Catalog.CATEGORIES.filter((c) => c !== '全部');
  const category = validCategories.includes(raw.category) ? raw.category : '纪念';
  const validDestinations = Catalog.DESTINATIONS.map((d) => d.value);
  const destination = validDestinations.includes(raw.destination) ? raw.destination : '安心告别';
  const startYear = Math.min(2035, Math.max(1950, Number(raw.startYear) || currentYear - 3));
  const endYear = Math.min(2035, Math.max(startYear, Number(raw.endYear) || currentYear));
  const validIllus = Catalog.ILLUSTRATIONS.some((i) => i.id === raw.illustrationId);
  const photoDataUrl =
    typeof raw.photoDataUrl === 'string' && raw.photoDataUrl.startsWith('data:image/') ? raw.photoDataUrl : null;
  const notes = Array.isArray(raw.notes)
    ? raw.notes
        .filter((n) => n && typeof n.text === 'string' && n.text.trim())
        .slice(0, 20)
        .map((n, idx) => ({
          id: typeof n.id === 'string' && n.id.trim() ? n.id.trim() : `note-${fallbackSeq}-${idx}`,
          date: typeof n.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(n.date) ? n.date : todayIsoDate(),
          text: n.text.trim().slice(0, 160)
        }))
    : [];
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `item-${Date.now()}-${fallbackSeq}`,
    catalogNo:
      typeof raw.catalogNo === 'string' && /^NO\.\d{3,}$/.test(raw.catalogNo.trim())
        ? raw.catalogNo.trim()
        : Catalog.formatCatalogNo(fallbackSeq),
    name,
    category,
    startYear,
    endYear,
    destination,
    illustrationId: validIllus ? raw.illustrationId : Catalog.ILLUSTRATIONS[0].id,
    photoDataUrl,
    highlight: String(raw.highlight || '曾安静陪伴过一段珍贵的日常岁月。').trim().slice(0, 300),
    eulogy: String(raw.eulogy || '感谢这些年的默默相伴，请安心退役。').trim().slice(0, 300),
    tributes: Math.max(0, parseInt(raw.tributes, 10) || 0),
    isBuiltIn: Boolean(raw.isBuiltIn),
    retiredAt:
      typeof raw.retiredAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.retiredAt) ? raw.retiredAt : todayIsoDate(),
    notes
  };
}

function extractMaxSequence(exhibits) {
  let maxSeq = 6;
  exhibits.forEach((item) => {
    const matched = String(item.catalogNo || '').match(/NO\.(\d+)/);
    if (!matched) return;
    const num = parseInt(matched[1], 10);
    if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
  });
  return maxSeq;
}

function dedupeIds(exhibits) {
  const seen = new Set();
  return exhibits.map((item, index) => {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      return item;
    }
    const id = `${item.id}-${index}`;
    seen.add(id);
    return { ...item, id };
  });
}

function snapshotArchive() {
  return {
    exhibits: state.exhibits.map((item) => ({ ...item, notes: Array.isArray(item.notes) ? item.notes.map((n) => ({ ...n })) : [] })),
    favorites: state.favorites.slice(),
    nextSequence: state.nextSequence
  };
}

function restoreArchive(snap) {
  state.exhibits = snap.exhibits;
  state.favorites = snap.favorites;
  state.nextSequence = snap.nextSequence;
}

export function commitArchive(mutator) {
  const snap = snapshotArchive();
  try {
    mutator();
  } catch (err) {
    restoreArchive(snap);
    throw err;
  }
  if (saveState()) return true;
  restoreArchive(snap);
  return false;
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const prefs = raw ? JSON.parse(raw) : {};
    if (prefs.theme === 'night' || prefs.theme === 'day') {
      state.theme = prefs.theme;
    } else {
      state.theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
    }
    state.sortKey = SORT_KEYS.includes(prefs.sortKey) ? prefs.sortKey : 'display';
    state.viewMode = prefs.viewMode === 'timeline' ? 'timeline' : 'grid';
    state.visits = Number(prefs.visits) || 0;
  } catch (err) {
    state.theme = 'day';
  }
}

export function savePrefs() {
  try {
    localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({
        theme: state.theme,
        sortKey: state.sortKey,
        viewMode: state.viewMode,
        visits: state.visits
      })
    );
  } catch (err) {
    console.warn('Could not save preferences.', err);
  }
}

export function loadArchive() {
  loadPrefs();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.exhibits) && parsed.exhibits.length > 0) {
        const sanitized = dedupeIds(parsed.exhibits.map((item, idx) => sanitizeExhibit(item, idx + 1)).filter(Boolean));
        if (sanitized.length > 0) {
          state.exhibits = sanitized;
          const computedNext = extractMaxSequence(sanitized) + 1;
          state.nextSequence = Math.max(computedNext, parseInt(parsed.nextSequence, 10) || computedNext);
          const known = new Set(sanitized.map((item) => item.id));
          state.favorites = Array.isArray(parsed.favorites)
            ? parsed.favorites.filter((id) => typeof id === 'string' && known.has(id))
            : [];
          return;
        }
      }
    }
  } catch (err) {
    console.warn('Failed to parse local archive, restoring defaults.', err);
  }
  state.exhibits = cloneDefaults();
  state.nextSequence = 7;
  state.favorites = [];
}

export function saveState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        updatedAt: new Date().toISOString(),
        nextSequence: state.nextSequence,
        favorites: state.favorites,
        exhibits: state.exhibits
      })
    );
    return true;
  } catch (err) {
    console.error('Failed to persist archive:', err);
    showToast('本地空间不足。请先到馆务页导出备份，再清理体积较大的照片。');
    return false;
  }
}

export function findExhibit(id) {
  return state.exhibits.find((item) => item.id === id) || null;
}

export function isFavorite(id) {
  return state.favorites.includes(id);
}

export function toggleFavorite(id) {
  commitArchive(() => {
    const index = state.favorites.indexOf(id);
    if (index >= 0) state.favorites.splice(index, 1);
    else state.favorites.push(id);
  });
  return state.favorites.includes(id);
}

export function totalServiceYears() {
  return state.exhibits.reduce((sum, item) => sum + Catalog.computeServiceDuration(item.startYear, item.endYear).years, 0);
}

export function totalTributes() {
  return state.exhibits.reduce((sum, item) => sum + (item.tributes || 0), 0);
}

export function renderCounts() {
  const objects = document.getElementById('stat-total-objects');
  if (!objects) return;
  document.getElementById('stat-total-years').textContent = String(totalServiceYears());
  document.getElementById('stat-total-tributes').textContent = String(totalTributes());
  document.getElementById('stat-favorites').textContent = String(state.favorites.length);
  objects.textContent = String(state.exhibits.length);
  const badge = document.getElementById('nav-count');
  if (badge) badge.textContent = String(state.exhibits.length);
}

export function replaceArchive(exhibits, nextSequence, favorites) {
  return commitArchive(() => {
    const unique = dedupeIds(exhibits);
    state.exhibits = unique;
    state.nextSequence = nextSequence;
    const known = new Set(unique.map((item) => item.id));
    state.favorites = (favorites || []).filter((id) => typeof id === 'string' && known.has(id));
  });
}

export function resetArchive() {
  return commitArchive(() => {
    const keep = new Set(cloneDefaults().map((item) => item.id));
    state.exhibits = cloneDefaults();
    state.nextSequence = 7;
    state.favorites = state.favorites.filter((id) => keep.has(id));
  });
}

export function registerVisit() {
  try {
    if (!sessionStorage.getItem('mro-session')) {
      sessionStorage.setItem('mro-session', '1');
      state.visits += 1;
      savePrefs();
    }
  } catch (err) {
    state.visits = Math.max(1, state.visits);
  }
  const note = document.getElementById('visit-note');
  if (!note) return;
  note.textContent = state.visits <= 1 ? '欢迎第一次推开这座馆的门。' : `这是你第 ${state.visits} 次走进这座馆。`;
}

export function watchCrossTabSync(onSync) {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY && event.key !== PREFS_KEY) return;
    loadArchive();
    if (onSync) onSync(event.key === PREFS_KEY);
  });
}

export { Catalog };
