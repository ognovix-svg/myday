// Хранилище: одно дерево состояния в localStorage. Коллекции = будущие листы Google Таблицы.
// У каждой записи есть id и updatedAt — это нужно для синхронизации. Схема описана в docs/DATA.md.
import { CUSTOM } from './data.js';
const KEY = 'myday.v1';
export const SCHEMA = 1;

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const iso = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const addDays = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
export const weekStart = (s = iso()) => { const d = new Date(s + 'T12:00:00'); return addDays(s, -((d.getDay() + 6) % 7)); };

const blank = () => ({
  schema: SCHEMA, lang: 'uk',
  profile: { onboarded: false, name: '', sex: 'f', age: 28, height: 168, weight: 62, goal: 'keep', pace: 'slow', activity: 'low',
    diet: 'any', avoid: [], meals: 3, place: 'home', level: 'new', days: [0, 2, 4], currency: '₴' },
  look: { ac: '#494fdf', bg: 'black', cats: 'multi' },
  accounts: [],      // {id,name,kind:'card'|'cash'|'goal',opening,updatedAt}; у копилки (goal) ещё target и color
  tx: [],            // {id,date,type:'expense'|'income'|'transfer',amount,category,account,toAccount,note,updatedAt}
  budgets: {},       // {categoryId: limitPerMonth}
  cats: [],          // свої категорії витрат: {id:'c_…', name, color}
  plan: { income: 0, fixed: 0, save: 0, bills: [] }, // план місяця: дохід, обов’язкові платежі (fixed = сума bills [{id,name,amount}]), скільки відкласти
  shop: [],          // {id,name,qty,price,dept,done,auto,updatedAt}
  trips: [],         // {id,date,total,count,updatedAt}
  staples: [],       // названия постоянных товаров
  food: [],          // {id,date,meal,name,grams,kcal,p,f,c,flag,tags,updatedAt}
  water: {},         // {'2026-12-14': 5}
  workouts: [],      // {id,date,plan,updatedAt}
  videos: {},        // {exerciseId: youtubeId}
  myFoods: [],       // свои продукты: {id,name,kcal,p,f,c,portion}
  aiRecipes: [],     // рецепты от ИИ, тот же формат, что в data.js
  mealPlan: null,    // спільне меню від ШІ: {from, recipes: [рецепти, kcal і ing на 1 стандартну порцію], days: [[id] × 7], std: ккал стандартних порцій за день, people: [{user, kcal}]}
  got: {},           // ачивки: {id: дата}
  ai: { url: '', token: '' }, // адрес и ключ своего сервера (Apps Script), см. js/ai.js
  stats: { recipes: 0, impulse: 0, ai: 0 }, // счётчики для ачивок
  sync: { user: '', last: '', sent: {} }, // синхронізація з таблицею: логін, час останнього обміну, останні відправлені налаштування
  gone: {},          // видалені записи, які ще треба передати в таблицю: {колекція: {id: час}}
});

export let S = load();
CUSTOM.list = S.cats || [];
function load() {
  try { const raw = JSON.parse(localStorage.getItem(KEY)); if (raw && raw.schema === SCHEMA) return toUk({ ...blank(), ...raw, profile: { ...blank().profile, ...raw.profile }, look: { ...blank().look, ...raw.look }, stats: { ...blank().stats, ...raw.stats }, sync: { ...blank().sync, ...raw.sync } }, raw.lang); } catch (e) {}
  return blank();
}
// Разовий перенос даних, збережених до переходу на українську мову та гривню (позначка lang)
function toUk(s, lang) {
  if (lang === 'uk') return s;
  const m = { 'Завтрак': 'Сніданок', 'Обед': 'Обід', 'Ужин': 'Вечеря', 'Карта': 'Картка', 'Наличные': 'Готівка', 'В копилку': 'У скарбничку', 'Из копилки': 'Зі скарбнички', 'Покупки по списку': 'Покупки за списком' };
  const d = { 'Овощи и фрукты': 'Овочі та фрукти', 'Молочное': 'Молочне', 'Мясо и рыба': 'М’ясо та риба', 'Бакалея': 'Бакалія', 'Хлеб': 'Хліб', 'Напитки': 'Напої', 'Для дома': 'Для дому', 'Другое': 'Інше' };
  s.food.forEach(f => { f.meal = m[f.meal] || f.meal; }); s.accounts.forEach(a => { a.name = m[a.name] || a.name; });
  s.tx.forEach(t => { t.note = m[t.note] || t.note; }); s.shop.forEach(x => { x.dept = d[x.dept] || x.dept; });
  if (s.profile.currency === '$') s.profile.currency = '₴';
  delete s.uk; s.lang = 'uk'; return s;
}
const subs = [];
export const onChange = fn => subs.push(fn);
// Колекції, що синхронізуються з таблицею (аркуш на кожну). Видалення відстежується тут же:
// якщо id зник із колекції між двома save(), він потрапляє в S.gone і піде в таблицю як deleted.
export const SYNCED = ['accounts', 'tx', 'shop', 'trips', 'food', 'workouts', 'myFoods', 'aiRecipes'];
let known = {};
export function snap() { SYNCED.forEach(c => { known[c] = new Set(S[c].map(r => r.id)); }); }
export function persist() { CUSTOM.list = S.cats || []; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
export function save() {
  const now = new Date().toISOString();
  SYNCED.forEach(c => { const have = new Set(S[c].map(r => r.id)); (known[c] || []).forEach(id => { if (!have.has(id)) (S.gone[c] = S.gone[c] || {})[id] = now; }); });
  snap(); persist(); subs.forEach(f => f());
}
export const stamp = o => ({ id: uid(), ...o, updatedAt: new Date().toISOString() });
export function reset() { S = blank(); snap(); save(); } // без позначок видалення: стирається лише цей пристрій
export function exportJson() { return JSON.stringify(S, null, 2); }
export function importJson(text) { const o = JSON.parse(text); if (o.schema !== SCHEMA) throw new Error('Інша версія даних'); S = { ...blank(), ...o }; snap(); save(); }

// ---- выборки ----
export const cur = () => S.profile.currency || '₴';
export function money(x, sign = false) {
  const a = Math.abs(x), s = a.toLocaleString('uk-UA', { minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const c = cur(), pre = (x < 0 ? '−' : sign && x > 0 ? '+' : '');
  return '$€£'.includes(c) ? pre + c + s : pre + s + '\u00a0' + c; // гривня та інші знаки пишуться після суми
}
export const num = x => Math.round(x).toLocaleString('uk-UA');
export function balance(accId) {
  const a = S.accounts.find(x => x.id === accId); if (!a) return 0;
  return S.tx.reduce((s, t) => {
    if (t.type === 'transfer') return s + (t.toAccount === accId ? t.amount : 0) - (t.account === accId ? t.amount : 0);
    if (t.account !== accId) return s;
    return s + (t.type === 'income' ? t.amount : -t.amount);
  }, a.opening || 0);
}
export const wallets = () => S.accounts.filter(a => a.kind !== 'goal');
export const goals = () => S.accounts.filter(a => a.kind === 'goal');
// Деньги на счетах без копилок; копилки считаются отдельно
export const total = () => wallets().reduce((s, a) => s + balance(a.id), 0);
export const saved = () => goals().reduce((s, a) => s + balance(a.id), 0);
export const month = (d = iso()) => d.slice(0, 7);
export function spentByCat(m = month()) {
  const o = {}; S.tx.forEach(t => { if (t.type === 'expense' && t.date.startsWith(m)) o[t.category] = (o[t.category] || 0) + t.amount; }); return o;
}
export const foodOn = d => S.food.filter(f => f.date === d);
export const sumFood = list => list.reduce((s, f) => ({ kcal: s.kcal + f.kcal, p: s.p + f.p, f: s.f + f.f, c: s.c + f.c }), { kcal: 0, p: 0, f: 0, c: 0 });

snap();
