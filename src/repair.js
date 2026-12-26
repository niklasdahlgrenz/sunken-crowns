// Small helpers for reading what a save holds. Nothing in it is taken on trust, see state.js and voyage/repairRun.js.

const COUNT_LIMIT = 999_999_999;

export const isRecord = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
export const asRecord = (v) => (isRecord(v) ? v : {});
export const asList = (v) => (Array.isArray(v) ? v : []);
export const isCount = (v) => Number.isFinite(v) && v >= 0;
export const asCount = (v, fallback = 0) => (isCount(v) ? Math.min(COUNT_LIMIT, Math.floor(v)) : fallback);
export const has = (catalog, id) => typeof id === 'string' && Object.hasOwn(catalog, id);
export const isIdIn = (list) => (id) => list.some((entry) => entry.id === id);
export const knownOnly = (list, isKnown) => [...new Set(asList(list))].filter(isKnown);
