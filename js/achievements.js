// Ачивки-котики: [id, название, описание, настроение, аксессуар, условие(S)]. Проверяются после каждого сохранения.
import { S, iso, addDays, balance, foodOn } from './store.js';
import { cat, toast } from './ui.js';
import { NEON } from './data.js';
import { targets } from './nutrition.js';

const n = (list, f) => list.filter(f).length;
const exp = c => t => t.type === 'expense' && t.category === c;
export const ACH = [
  ['first', 'Котик-новачок', 'Анкету заповнено, поїхали', 'happy', 'bow', s => s.profile.onboarded],
  ['coffee', 'Кавовий кіт', 'П’ять витрат у кафе. Мур-лате', 'wink', 'cup', s => n(s.tx, exp('cafe')) >= 5],
  ['groceries', 'Кіт-здобувач', 'Перший похід до магазину закрито за списком', 'open', 'list', s => s.trips.length >= 1],
  ['squat1', 'Пухнастик-присідайко', 'Перше тренування позаду', 'happy', 'band', s => s.workouts.length >= 1],
  ['breakfast', 'Рання пташка (кіт)', 'Перший записаний сніданок', 'sleepy', 'zzz', s => s.food.some(f => f.meal === 'Сніданок')],
  ['budget1', 'Кіт-бухгалтер', 'Задано перший бюджет на категорію', 'open', 'glasses', s => Object.keys(s.budgets).length >= 1],
  ['design', 'Кіт-дизайнер', 'Колірну схему змінено', 'wink', 'brush', s => s.look.ac !== '#494fdf' || s.look.bg !== 'black' || s.look.cats !== 'multi'],
  ['pink', 'Кіт у рожевому', 'Обрано рожевий акцент', 'happy', 'bow', s => s.look.ac === '#ff4d8b'],
  ['rich', 'Жирний кіт', 'Доходів за місяць більше, ніж витрат', 'wow', 'coin', s => { const m = iso().slice(0, 7), a = s.tx.filter(t => t.date.startsWith(m)); const i = a.filter(t => t.type === 'income').reduce((x, t) => x + t.amount, 0), e = a.filter(t => t.type === 'expense'); return e.length >= 3 && i > e.reduce((x, t) => x + t.amount, 0); }],
  ['banker', 'Кіт-банкір', 'Три рахунки під наглядом', 'open', 'coin', s => s.accounts.filter(a => a.kind !== 'goal').length >= 3],
  ['piggy', 'Скарбничка з вусами', 'Перший внесок у скарбничку', 'happy', 'coin', s => s.tx.some(t => t.type === 'transfer' && (s.accounts.find(a => a.id === t.toAccount) || {}).kind === 'goal')],
  ['dream', 'Кіт-мрійник', 'Ціль накопичень досягнуто', 'wow', 'star', s => s.accounts.some(a => a.kind === 'goal' && a.target > 0 && balance(a.id) >= a.target)],
  ['transfer', 'Кіт-кур’єр', 'Перший переказ між рахунками', 'wink', 'coin', s => s.tx.some(t => t.type === 'transfer' && (s.accounts.find(a => a.id === t.toAccount) || {}).kind !== 'goal')],
  ['zero', 'Кіт на мілині', 'Рахунок пішов у нуль. Не треба так', 'sleepy', '', s => s.accounts.some(a => s.tx.some(t => t.account === a.id) && balance(a.id) <= 0)],
  ['chef', 'Шеф-няв', 'Рецепт відправлено до списку покупок', 'happy', 'chef', s => s.stats.recipes >= 1],
  ['impulse', 'Кіт-імпульсивник', 'Товар додано просто в магазині', 'wow', '', s => s.stats.impulse >= 1],
  ['cake', 'Тортик заслужено', 'Чотири походи до магазину за списком', 'happy', 'cake', s => s.trips.length >= 4],
  ['sweet', 'Солодка лапка', 'Записано десерт. Ми все бачимо', 'wink', 'cake', s => s.food.some(f => f.flag === 'sugar')],
  ['veggies', 'Травоїдний кіт', 'Три порції овочів або фруктів за день', 'happy', 'leaf', s => n(foodOn(iso()), f => (f.tags || []).includes('veg')) >= 3],
  ['water', 'Кіт-водохльоб', 'Денну норму води випито', 'happy', 'drop', s => Object.values(s.water).some(v => v >= targets().water)],
  ['midnight', 'Нічний холодильник', 'Їжу записано після одинадцятої вечора', 'wow', '', s => s.food.some(f => f.late)],
  ['streak7', 'Кіт-машина', 'Сім днів поспіль записано їжу', 'open', 'band', s => Array.from({ length: 7 }, (_, i) => addDays(iso(), -i)).every(d => foodOn(d).length)],
  ['plank', 'Кіт-дошка', 'П’ять тренувань', 'wow', 'dumb', s => s.workouts.length >= 5],
  ['king', 'Король дивана, колишній', '12 тренувань за 30 днів', 'wink', 'crown', s => n(s.workouts, w => w.date >= addDays(iso(), -30)) >= 12],
  ['cyborg', 'Кіт-кіборг', 'Перша порада або рецепт від ШІ', 'open', 'star', s => s.stats.ai >= 1],
  ['all', 'Котолюбка', 'Зібрано 20 котиків', 'happy', 'crown', s => Object.keys(s.got).length >= 20],
];
export const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
export const catColor = i => S.look.cats === 'accent' ? (S.look.bg === 'light' && lum(S.look.ac) > 0.7 ? '#191c1f' : S.look.ac) : NEON[i % 6];

// Возвращает true, если что-то открылось (тогда вызывающий сохраняет состояние)
export function checkAchievements() {
  let changed = false;
  ACH.forEach((a, i) => {
    if (S.got[a[0]]) return;
    let ok = false; try { ok = a[5](S); } catch (e) {}
    if (ok) { S.got[a[0]] = iso(); changed = true; toast({ icon: cat(NEON[i % 6], a[3], a[4], 30), top: 'Новий котик', title: a[1] }); }
  });
  return changed;
}
