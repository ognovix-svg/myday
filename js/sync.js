// Синхронізація з Google Таблицею через той самий сервер, що й ШІ (backend/Code.gs, kind 'sync').
// Спільне для всіх користувачів: покупки, походи, постійні товари, меню на тиждень від ШІ.
// Особисте (за логіном): рахунки, операції, бюджети, план місяця, їжа, тренування, свої продукти, рецепти ШІ, анкета, оформлення, вода, відео, котики.
// До 2026-12-14 гроші були спільні; S.sync.v < 2 означає, що бюджети й план треба ще раз відправити як особисті.
// Конфлікти: перемагає запис із пізнішим updatedAt.
import { S, save, snap, persist, onChange, SYNCED } from './store.js';

const KEYS = { profile: 0, look: 0, water: 0, videos: 0, got: 0, stats: 0, budgets: 0, cats: 0, plan: 0, mealPlan: 1, staples: 1 }; // mealPlan спільне: одне меню на всіх, порції — у people // 1 — спільне
export const syncReady = () => !!(S.ai.url && S.ai.token && S.sync.user);
export const state = { busy: false, error: '', at: '' };
let timer = null, applying = false, listeners = [];
export const onSync = fn => listeners.push(fn);

export async function syncNow() {
  if (!syncReady() || state.busy) return false;
  state.busy = true; state.error = ''; listeners.forEach(f => f());
  try {
    if ((S.sync.v || 1) < 2) { delete S.sync.sent.budgets; delete S.sync.sent.plan; S.sync.v = 2; }
    const started = new Date().toISOString(), first = !S.sync.last, me = S.sync.user;
    // 1. що відправити
    const changes = {}, sentGone = {};
    SYNCED.forEach(c => {
      S[c].forEach(r => { if (!r.updatedAt) r.updatedAt = started; });
      const list = S[c].filter(r => first || r.updatedAt > S.sync.last).map(r => ({ ...r, user: r.user || me }));
      const gone = Object.entries(S.gone[c] || {}); sentGone[c] = gone.map(g => g[0]);
      gone.forEach(([id, t]) => list.push({ id, deleted: true, updatedAt: t }));
      if (list.length) changes[c] = list;
    });
    const settings = [], cur = {};
    Object.keys(KEYS).forEach(k => {
      cur[k] = JSON.stringify(S[k]); const sent = S.sync.sent[k];
      if (sent === undefined) settings.push({ key: k, value: cur[k], updatedAt: '1970-01-01T00:00:00.000Z', shared: !!KEYS[k] }); // перший обмін: якщо в таблиці вже є — лишається табличне
      else if (sent !== cur[k]) settings.push({ key: k, value: cur[k], updatedAt: started, shared: !!KEYS[k] });
    });
    // 2. обмін
    const r = await fetch(S.ai.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token: S.ai.token, kind: 'sync', payload: { user: me, name: S.profile.name, changes, settings } }) });
    if (!r.ok) throw new Error('Сервер відповів ' + r.status);
    const j = await r.json(); if (j.error) throw new Error(j.error);
    // 3. застосувати відповідь
    let changed = false;
    SYNCED.forEach(c => {
      const remote = j.data[c] || [], at = new Map(S[c].map((x, i) => [x.id, i])), drop = new Set();
      // новий пристрій: якщо в таблиці вже є рахунки, локальні порожні рахунки з анкети не дублюємо
      if (c === 'accounts' && first && remote.some(x => !x.deleted && !at.has(x.id))) S.accounts.forEach(a => { if (!S.tx.some(t => t.account === a.id || t.toAccount === a.id) && !remote.some(x => x.id === a.id)) drop.add(a.id); });
      remote.forEach(x => {
        const i = at.get(x.id), local = i === undefined ? null : S[c][i];
        if (x.deleted) { if (local && (local.updatedAt || '') <= x.updatedAt) drop.add(x.id); return; }
        if (c === 'aiRecipes') x.ai = true;
        if (!local) { if (!(S.gone[c] || {})[x.id]) { S[c].push(x); changed = true; } }
        else if ((local.updatedAt || '') < x.updatedAt) { S[c][i] = x; changed = true; }
      });
      if (drop.size) { S[c] = S[c].filter(x => !drop.has(x.id)); changed = true; }
      sentGone[c].forEach(id => { delete S.gone[c][id]; });
    });
    (j.settings || []).forEach(s => {
      if (!(s.key in KEYS)) return;
      const mine = S.sync.sent[s.key] !== undefined && S.sync.sent[s.key] !== cur[s.key] && s.value !== cur[s.key] && s.updatedAt < started; // локальна правка новіша
      if (!mine && s.value !== cur[s.key]) { try { const v = JSON.parse(s.value); S[s.key] = s.key === 'profile' ? { ...S.profile, ...v } : v; changed = true; } catch (e) {} }
      S.sync.sent[s.key] = JSON.stringify(S[s.key]);
    });
    S.sync.last = started; state.at = j.time;
    if (changed) { applying = true; snap(); save(); applying = false; } else persist();
    return true;
  } catch (e) { state.error = e.message; return false; }
  finally { state.busy = false; listeners.forEach(f => f()); }
}

// Автоматично: після будь-якої зміни (через 4 с, на екрані покупок — через 1 с), при поверненні до застосунку
// і за таймером: раз на 2 хв, а поки відкрито список покупок — кожні 10 с, щоб галочки іншої людини з’являлися одразу.
let live = false, lastRun = 0;
export function setLive(on) { if (on && !live) run(); live = on; }
const run = () => { if (state.busy) { clearTimeout(timer); timer = setTimeout(run, 1500); return; } lastRun = Date.now(); return syncNow(); }; // зміна під час обміну не губиться: повтор після нього
export function startSync() {
  onChange(() => { if (applying || !syncReady()) return; clearTimeout(timer); timer = setTimeout(run, live ? 1000 : 4000); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
  setInterval(() => { if (!document.hidden && !state.busy && Date.now() - lastRun >= (live ? 10000 : 120000)) run(); }, 5000);
  run();
}
