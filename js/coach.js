// ШІ поза розділом «Їжа»: розбір грошей, порада тренера, добір покупок, вільне запитання.
// Сервер: backend/Code.gs, kind 'coach' → {text}, kind 'shoplist' → {items:[[назва, кількість, відділ 0..8]]}.
// У запит не потрапляють ім’я та назви рахунків — лише суми, категорії й анкета.
import { S, save, stamp, iso, addDays, month, spentByCat, total, saved, goals, balance, foodOn, sumFood, cur } from './store.js';
import { A, ic, sheet, closeSheet, head, esc, val, toast } from './ui.js';
import { catBy, DEPTS, plansFor } from './data.js';
import { aiReady, ask, persona } from './ai.js';
import { targets, menuFor, weekStats } from './nutrition.js';
import { planInfo } from './screens/money.js';

const off = () => sheet(head('ШІ поки не підключено') + `<p style="font-size:14px;line-height:1.5">Поради ШІ працюють через Gemini. Адресу сервера й пароль можна ввести в налаштуваннях.</p><button class="cta wide" onclick="A.openSettings()">Відкрити налаштування</button>`);
const wait = t => sheet(head(t) + `<div class="empty">Думаю… це може тривати до хвилини.</div>`);
const fail = e => sheet(head('Не вийшло') + `<div class="empty">${esc(e.message)}</div>`);
const show = (title, text) => sheet(head(title) + `<div style="font-size:14px;line-height:1.55;white-space:pre-line">${esc(text)}</div><button class="cta wide" onclick="A.closeSheet()">Зрозуміло</button>`);

// ---- дані для запитів ----
const moneyData = () => {
  const cats = Object.entries(spentByCat()).map(([k, v]) => ({ category: catBy(k).name, spent: Math.round(v), budget: S.budgets[k] || null }));
  const prev = Object.entries(spentByCat(month(addDays(iso().slice(0, 8) + '01', -1)))).map(([k, v]) => ({ category: catBy(k).name, spent: Math.round(v) }));
  const i = planInfo();
  return { currency: cur(), today: iso(), onAccounts: Math.round(total()), inSavings: Math.round(saved()), plan: S.plan, month: i ? { income: Math.round(i.income), free: Math.round(i.free), spent: Math.round(i.spent), fixedPaid: Math.round(i.fixedPaid), toSavings: Math.round(i.put), daysLeft: i.left, dailyLimit: Math.round(i.daily) } : null, byCategory: cats, prevMonth: prev,
    goals: goals().map(g => ({ name: g.name, target: g.target, saved: Math.round(balance(g.id)) })),
    bigExpenses: S.tx.filter(t => t.type === 'expense' && t.date.startsWith(iso().slice(0, 7))).sort((a, b) => b.amount - a.amount).slice(0, 8).map(t => ({ date: t.date, amount: t.amount, category: catBy(t.category).name, note: t.note })) };
};
const sportData = () => ({ today: iso(), daysPerWeek: S.profile.days.length, place: S.profile.place, level: S.profile.level, done30: S.workouts.filter(w => w.date >= addDays(iso(), -30)).map(w => w.date), total: S.workouts.length, plan: plansFor(S.profile).map(p => ({ name: 'Тренування ' + p.letter, minutes: p.minutes, exercises: p.ex.map(e => e.name + ' — ' + e.sets) })), kcalToday: sumFood(foodOn(iso())).kcal, kcalTarget: targets().kcal });
const shopData = () => ({ currency: cur(), list: S.shop.map(x => ({ name: x.name, qty: x.qty, price: x.price, done: x.done })), staples: S.staples, lastTrips: S.trips.slice(-5).map(t => ({ date: t.date, total: t.total, items: t.items })), foodBudget: S.budgets.food || null, spentOnFood: Math.round(spentByCat().food || 0) });
const allData = () => ({ money: moneyData(), sport: sportData(), shop: shopData(), food: { today: sumFood(foodOn(iso())), target: targets(), week: weekStats(iso()).list, water: S.water[iso()] || 0 } });

const TOPICS = { money: ['Розбір грошей', 'Рахую витрати', moneyData], sport: ['Порада тренера', 'Дивлюся на тренування', sportData], shop: ['Поради щодо покупок', 'Дивлюся на список', shopData] };
A.coach = async topic => {
  if (!aiReady()) return off(); const [title, waiting, data] = TOPICS[topic]; wait(waiting);
  try { const r = await ask('coach', { topic, persona: persona(), data: data() }); show(title, r.text); } catch (e) { fail(e); }
};

// ---- вільне запитання ----
A.askOpen = () => { if (!aiReady()) return off();
  sheet(head('Запитати ШІ') + `<div class="mu" style="line-height:1.45">ШІ бачить твої суми за категоріями, цілі, тренування, покупки та їжу за тиждень. Ім’я й назви рахунків не передаються.</div>
  <textarea class="inp" id="aq" rows="3" style="height:auto;padding:14px 16px;margin-top:12px;resize:none" placeholder="Наприклад: на чому я можу заощадити цього місяця?"></textarea>
  <div class="chips" style="margin-top:10px">${['Де я витрачаю забагато?', 'Коли я накопичу на ціль?', 'Що змінити в харчуванні?', 'Склади план на тиждень'].map(q => `<button class="chip" onclick="document.getElementById('aq').value=this.textContent">${q}</button>`).join('')}</div>
  <button class="cta wide" onclick="A.askSend()">Запитати</button>`); };
A.askSend = async () => { const q = val('aq'); if (!q) return; wait('Думаю над відповіддю');
  try { const r = await ask('coach', { topic: 'ask', question: q.slice(0, 500), persona: persona(), data: allData() }); show('Відповідь ШІ', r.text); } catch (e) { fail(e); } };

// ---- добір покупок ----
let sug = [];
A.shopAi = async () => { if (!aiReady()) return off(); wait('Добираю покупки');
  try {
    const menu = [0, 1, 2].flatMap(d => menuFor(addDays(iso(), d))).map(r => r.name);
    const r = await ask('shoplist', { persona: persona(), have: S.shop.map(x => x.name), staples: S.staples, bought: [...new Set(S.trips.slice(-5).flatMap(t => t.items || []))], menu: [...new Set(menu)] });
    sug = (r.items || []).filter(i => i && i[0] && !S.shop.some(x => x.name.toLowerCase() === String(i[0]).toLowerCase())).slice(0, 20).map(i => ({ name: String(i[0]), note: String(i[1] || ''), dept: DEPTS[i[2]] || 'Інше', on: true }));
    A.shopAiShow();
  } catch (e) { fail(e); } };
A.shopAiShow = () => sheet(head('ШІ пропонує купити') + (sug.length ? `<div class="mu">Під твою анкету та меню на три дні. Зніми позначку з непотрібного.</div><div class="w flat mt">${sug.map((x, i) => `<div class="li"><button class="ck" role="checkbox" aria-checked="${x.on}" aria-label="${esc(x.name)}" onclick="A.shopAiToggle(${i})">${x.on ? ic('check', 15) : ''}</button><span class="grow ${x.on ? '' : 'dim'}">${esc(x.name)}<small>${esc([x.note, x.dept].filter(Boolean).join(' · '))}</small></span></div>`).join('')}</div><button class="cta wide" onclick="A.shopAiAdd()">Додати до списку</button>` : '<div class="empty">Нічого нового не знайшлося: усе потрібне вже у списку.</div>'));
A.shopAiToggle = i => { sug[i].on = !sug[i].on; A.shopAiShow(); };
A.shopAiAdd = () => { const add = sug.filter(x => x.on); add.forEach(x => S.shop.push(stamp({ name: x.name, qty: 1, note: x.note, price: 0, dept: x.dept, done: false }))); closeSheet(); save(); toast({ icon: ic('cart', 20), top: 'У списку покупок', title: 'Додано: ' + add.length }); };

export const aiChip = (label, call) => `<button class="chip ai" onclick="${call}"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 15)}</span>${label}</button>`;
