// 状态层：所有剧情状态集中在这里，负责存读档。
const KEY = 'detroit_demo_save_v1';

export function blankState() {
  return {
    version: 1,
    started: false,
    chapter: 0,
    node: 'ch1_start',
    flags: {},
    rel: { su: 50, k3: 30 },
    path: [],        // [{chapter, key, label}] —— 分支图与结局判定都用它
    endings: [],     // 已解锁结局
    inv: {},         // 调查进度：nodeId -> [hotspotId]
    unlocked: 0,     // 已解锁到第几章（0 起）
    updated: Date.now(),
  };
}

export let state = blankState();

export function setState(next) {
  state = Object.assign(blankState(), next);
  if (!state.rel) state.rel = { su: 50, k3: 30 };
  if (!Array.isArray(state.path)) state.path = [];
  if (!Array.isArray(state.endings)) state.endings = [];
  return state;
}

export function applyEffects(eff) {
  if (!eff) return;
  if (eff.flags) {
    for (const [k, v] of Object.entries(eff.flags)) state.flags[k] = v;
  }
  if (eff.rel) {
    for (const [k, v] of Object.entries(eff.rel)) {
      state.rel[k] = Math.max(0, Math.min(100, (state.rel[k] ?? 50) + v));
    }
  }
}

export function markPath(chapter, key, label) {
  if (!key) return;
  if (!state.path.some((p) => p.key === key)) state.path.push({ chapter, key, label: label || key });
}

export function hasVisited(key) {
  return state.path.some((p) => p.key === key);
}

export function save() {
  state.updated = Date.now();
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    console.warn('存档失败', e);
    return false;
  }
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return null;
    return setState(data);
  } catch (e) {
    console.warn('读档失败', e);
    return null;
  }
}

export function hasSave() {
  try { return !!localStorage.getItem(KEY); } catch { return false; }
}

export function clearSave() {
  try { localStorage.removeItem(KEY); } catch {}
}
