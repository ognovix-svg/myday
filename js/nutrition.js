// Нормы и советы по питанию. Всё считается из анкеты (S.profile) и записей еды.
import { S, iso, addDays, foodOn, sumFood } from './store.js';
import { RECIPES, allowed, FLAGS } from './data.js';

// Дневная норма: формула Миффлина — Сан Жеора, поправка на активность и цель
export function targets(p = S.profile) {
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const act = { low: 1.2, mid: 1.375, high: 1.55 }[p.activity] + p.days.length * 0.025;
  const adj = p.goal === 'lose' ? (p.pace === 'fast' ? -0.2 : -0.1) : p.goal === 'gain' ? 0.1 : 0;
  const kcal = Math.round(bmr * act * (1 + adj) / 10) * 10;
  const prot = Math.round(p.weight * (p.goal === 'keep' ? 1.4 : 1.8));
  const fat = Math.round(p.weight * 0.9);
  const carb = Math.max(50, Math.round((kcal - prot * 4 - fat * 9) / 4));
  const water = Math.min(12, Math.max(6, Math.round(p.weight * 30 / 250)));
  return { kcal, p: prot, f: fat, c: carb, water };
}
export const isTrainingDay = (d = iso()) => S.profile.days.includes((new Date(d + 'T12:00:00').getDay() + 6) % 7);
export const allRecipes = () => [...S.aiRecipes, ...RECIPES].filter(r => allowed(r, S.profile));

const PROTEIN = { any: 'курка, риба або кисломолочний сир', veg: 'кисломолочний сир, яйця або сочевиця', vegan: 'тофу, нут або сочевиця', nogluten: 'риба, курка або кисломолочний сир', nolactose: 'курка, риба або яйця' };
const SWEET = { any: 'грецький йогурт із ягодами', veg: 'грецький йогурт із ягодами', vegan: 'фрукти з горіхами', nogluten: 'йогурт із ягодами', nolactose: 'фрукти з горіхами' };

// До трёх советов на выбранный день, самые важные первыми
export function tips(date = iso()) {
  const list = foodOn(date), t = targets(), s = sumFood(list), out = [], d = S.profile.diet;
  if (!list.length) return [date === iso() ? 'Запиши перший прийом їжі — і поради стануть особистими.' : 'За цей день записів немає.'];
  const bad = list.filter(f => f.flag);
  if (s.kcal > t.kcal * 1.05) out.push(`Норму перевищено на ${Math.round(s.kcal - t.kcal)} ккал. Завтра зроби вечерю легшою: овочі та білок без гарніру.`);
  if (bad.length) out.push(`Зайве за день: ${bad.map(f => f.name.toLowerCase()).join(', ')} — ${Math.round(bad.reduce((a, f) => a + f.kcal, 0))} ккал. Заміна на випадок, коли хочеться солодкого: ${SWEET[d]}.`);
  if (s.p < t.p * 0.7) out.push(`Білка ${Math.round(s.p)} із ${t.p} г. Додай у наступний прийом їжі: ${PROTEIN[d]}.`);
  if (s.f > t.f * 1.15) out.push(`Жирів ${Math.round(s.f)} г за норми ${t.f}. Перевір олію, сир і горіхи: вони найшвидше набирають калорії.`);
  if ((S.water[date] || 0) < t.water / 2) out.push(`Води ${S.water[date] || 0} із ${t.water} склянок. Постав склянку поруч просто зараз.`);
  if (isTrainingDay(date) && s.c < t.c * 0.5) out.push('Сьогодні тренування, а вуглеводів мало. За годину-дві до нього з’їж кашу або банан.');
  if (s.kcal < t.kcal * 0.6 && new Date().getHours() >= 18 && date === iso()) out.push(`До норми ще ${Math.round(t.kcal - s.kcal)} ккал. Завеликий недобір заважає ${S.profile.goal === 'gain' ? 'набирати' : 'тримати режим'}: не пропускай вечерю.`);
  const wk = weekStats(date);
  if (wk.days >= 3 && !out.length) out.push(`Середнє за тиждень: ${wk.avg} ккал за норми ${t.kcal}. ${Math.abs(wk.avg - t.kcal) < t.kcal * 0.08 ? 'Ти в коридорі, так тримати.' : wk.avg > t.kcal ? 'Трохи вище норми.' : 'Трохи нижче норми.'}`);
  if (!out.length) out.push('День минає рівно: калорії та білок у нормі.');
  return out.slice(0, 3);
}
export function weekStats(date = iso()) {
  const days = Array.from({ length: 7 }, (_, i) => { const d = addDays(date, i - 6); return { d, kcal: sumFood(foodOn(d)).kcal }; });
  const filled = days.filter(x => x.kcal > 0);
  return { list: days, days: filled.length, avg: filled.length ? Math.round(filled.reduce((a, x) => a + x.kcal, 0) / filled.length) : 0 };
}
// Меню дня под анкету: по одному рецепту на приём, ближе всего к доле нормы
// Меню від ШІ діє 7 днів від S.mealPlan.from; поза ним — добір із вбудованих рецептів
// Порція людини в спільному меню: її норма / калорійність стандартних порцій за день (std)
export const planShare = (user = S.sync.user) => { const m = S.mealPlan; if (!m || !m.std) return 1;
  const me = (m.people || []).find(x => x.user === user), k = me ? me.kcal : targets().kcal; return Math.round(k / m.std * 10) / 10; };
export const planPortions = () => { const m = S.mealPlan; if (!m || !m.std || !(m.people || []).length) return 1; return Math.round(m.people.reduce((s, x) => s + x.kcal / m.std, 0) * 10) / 10; };
export const planRecipe = id => S.mealPlan && S.mealPlan.recipes.find(r => r.id === id);
export const planDay = date => { const m = S.mealPlan; if (!m || date < m.from || date > addDays(m.from, 6)) return null;
  const i = Math.round((new Date(date + 'T12:00:00') - new Date(m.from + 'T12:00:00')) / 864e5); return (m.days[i] || []).map(planRecipe).filter(Boolean); };
export function menuFor(date = iso()) {
  const fromPlan = planDay(date); if (fromPlan && fromPlan.length) return fromPlan;
  const t = targets(), share = { 'Сніданок': 0.25, 'Обід': 0.35, 'Вечеря': 0.3, 'Перекус': 0.1 }, seed = Number(date.replace(/-/g, ''));
  return Object.keys(share).slice(0, S.profile.meals > 3 ? 4 : 3).map(meal => {
    const pool = allRecipes().filter(r => r.meal === meal).sort((a, b) => Math.abs(a.kcal - t.kcal * share[meal]) - Math.abs(b.kcal - t.kcal * share[meal]));
    return pool.length ? pool[seed % Math.min(pool.length, 2)] : null;
  }).filter(Boolean);
}
export const flagName = f => FLAGS[f] || '';
