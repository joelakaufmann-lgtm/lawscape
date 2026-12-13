// Per-browser preferences: zoom, sound levels, the name on your desk plate.
// Kept apart from the character save so a reset, a disbarment or the online
// account never touches them.

const PREFS_KEY = 'lawscape_prefs_v1';
const DEFAULTS = { zoom: 1, music: 0.6, sfx: 0.7, muted: false, deskLabel: '', committee: true, voices: true, depoRules: 'federal', depoFile: 'demo' };

export const ZOOM_MIN = 0.6;
export const ZOOM_MAX = 2;

const clamp = (value, low, high, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : fallback;
};

export function normalizePrefs(raw = {}) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    zoom: clamp(source.zoom, ZOOM_MIN, ZOOM_MAX, DEFAULTS.zoom),
    music: clamp(source.music, 0, 1, DEFAULTS.music),
    // Keep the existing fan level when migrating a browser's two-slider mix.
    ambience: clamp(source.ambience ?? source.sfx, 0, 1, DEFAULTS.sfx),
    sfx: clamp(source.sfx, 0, 1, DEFAULTS.sfx),
    muted: !!source.muted,
    deskLabel: typeof source.deskLabel === 'string' ? source.deskLabel.slice(0, 24) : '',
    committee: typeof source.committee==='boolean' ? source.committee : DEFAULTS.committee,
    voices: source.voices === undefined ? DEFAULTS.voices : !!source.voices,
    depoRules: source.depoRules === 'california' ? 'california' : 'federal',
    depoFile: typeof source.depoFile === 'string' && /^[a-z0-9_-]{1,24}$/.test(source.depoFile) ? source.depoFile : 'demo',
  };
}

function read() {
  try { return normalizePrefs(JSON.parse(globalThis.localStorage?.getItem(PREFS_KEY) || '{}')); }
  catch { return normalizePrefs(); }
}

// One shared object: callers read fields directly and write through setPref.
export const prefs = read();

export function setPref(key, value) {
  Object.assign(prefs, normalizePrefs({ ...prefs, [key]: value }));
  try { globalThis.localStorage?.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* private mode: keep the session value */ }
  return prefs[key];
}
