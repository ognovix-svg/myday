// Раздел «Деньги»: счета, расход/доход/перевод, траты за месяц, бюджеты, лента операций.
import { S, save, stamp, iso, uid, money, balance, total, spentByCat, month, addDays, wallets, goals, saved, cur } from '../store.js';
import { A, ic, sheet, closeSheet, head, esc, val, fnum, chips, catGauge, toast } from '../ui.js';
import { aiReady, ask } from '../ai.js';
import { CATS, catBy, expenseCats, CAT_COLORS } from '../data.js';

export const acts = () => `<div class="acts">${[['minus', 'Витрата', "A.openTx('expense')"], ['plus', 'Дохід', "A.openTx('income')"], ['swap', 'Переказ', 'A.openTr()'], ['look', 'Кольори', 'A.openLook()']].map(a => `<button onclick="${a[2]}"><span>${ic(a[0])}</span>${a[1]}</button>`).join('')}</div>`;
const accName = id => (S.accounts.find(a => a.id === id) || { name: 'Видалений рахунок' }).name;
const dateRu = d => d === iso() ? 'сьогодні' : new Date(d + 'T12:00:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });

export function renderMoney() {
  const sp = Object.entries(spentByCat()).sort((a, b) => b[1] - a[1]), sum = sp.reduce((s, x) => s + x[1], 0), bud = Object.entries(S.budgets);
  const ops = [...S.tx].sort((a, b) => (b.date + b.updatedAt).localeCompare(a.date + a.updatedAt)).slice(0, 40);
  return `<div class="top"><span class="mu">Усі рахунки · ${new Date().toLocaleDateString('uk-UA', { month: 'long' })}</span></div>
  <div class="dis h1">${money(total())}</div>
  <div class="w flat">${wallets().map(a => `<button class="li" onclick="A.accEdit('${a.id}')"><span>${esc(a.name)}<small>${a.kind === 'cash' ? 'Готівка' : 'Картка'}</small></span><b>${money(balance(a.id))}</b></button>`).join('')}<button class="li dim" onclick="A.accEdit('')">${ic('plus', 18)}<span>Додати рахунок</span></button></div>
  ${acts()}
  ${planWidget()}
  <h4><span>Скарбнички${goals().length ? ' · ' + money(saved()) : ''}</span><button class="chip" onclick="A.goalEdit('')">+ Ціль</button></h4>
  ${goals().length ? `<div class="g">${goals().map(g => { const b = balance(g.id), p = g.target ? b / g.target : 0; return `<button class="w" style="text-align:center" onclick="A.goal('${g.id}')"><span style="display:grid;place-items:center">${catGauge(g.color, p, 96)}</span><div style="font-weight:600;margin-top:8px">${esc(g.name)}</div><div class="mu" style="margin-top:2px">${money(Math.round(b))} з ${money(g.target)}</div><div class="dis" style="font-size:22px;letter-spacing:-.8px;margin-top:8px">${Math.floor(p * 100)}%</div></button>`; }).join('')}</div>` : `<div class="w mu" style="line-height:1.45">Створи ціль, наприклад «Відпустка» чи «Новий телефон», і відкладай на неї з будь-якого рахунку. Котик-скарбничка наповнюватиметься.</div>`}
  <button class="cta sec wide" onclick="A.bankOpen()">Імпорт виписки з банку</button>
  <h4><span>Аналітика</span><button class="chip" onclick="A.coach('money')"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 15)}</span>Розбір від ШІ</button></h4><div class="w"><div class="row between" style="font-size:14px"><span>Витрати за місяць</span><b>${money(Math.round(sum))}</b></div>
   ${sum ? `<div class="seg">${sp.map(([k, x]) => `<i style="flex:${x};background:${catBy(k).color}"></i>`).join('')}</div><div class="leg">${sp.map(([k, x]) => `<span><i style="background:${catBy(k).color}"></i>${catBy(k).name} ${money(Math.round(x))}</span>`).join('')}</div>` : '<div class="mu" style="margin-top:8px">Цього місяця витрат поки немає.</div>'}</div>
  <div class="w mt"><div class="row between" style="font-size:14px"><span>Бюджети</span><button class="chip" onclick="A.budgetEdit()">${bud.length ? 'Змінити' : 'Задати'}</button></div>
   <button class="cta sec wide" style="margin-top:12px" onclick="A.budgetEdit();A.budgetAi()"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 16)}</span>Розподілити бюджет від ШІ</button>
   ${bud.length ? budgetSummary() + bud.map(([k, l]) => { const s = spentByCat()[k] || 0, r = l - s; return `<div class="row between" style="font-size:12.5px;margin-top:14px"><span>${esc(catBy(k).name)}</span><span class="mu">${money(Math.round(s))} з ${money(l)}</span></div><div class="mu" style="font-size:11.5px;margin-top:2px">${r >= 0 ? `лишилось ${money(Math.round(r))} · ≈ ${money(Math.round(r / daysLeft()))} на день` : `перевитрата ${money(Math.round(-r))}`}</div><div class="thin" style="margin-top:6px"><i style="width:${Math.min(s / l * 100, 100)}%;background:${s / l > 0.8 ? '#e23b4a' : catBy(k).color}"></i></div>`; }).join('') : '<div class="mu" style="margin-top:8px">Задай ліміт на категорію, і застосунок попередить, коли залишиться менше 20%.</div>'}</div>
  <h4>Операції</h4><div class="w flat">${ops.length ? ops.map(t => { const tr = t.type === 'transfer', c = catBy(t.category); return `<button class="li" onclick="A.txView('${t.id}')"><span class="dot" style="background:${tr ? '#505a63' : c.color}">${ic(tr ? 'swap' : c.icon, 18)}</span><span class="grow">${esc(t.note) || (tr ? 'Переказ' : c.name)}<small>${tr ? esc(accName(t.account)) + ' → ' + esc(accName(t.toAccount)) : c.name + ' · ' + esc(accName(t.account))} · ${dateRu(t.date)}</small></span><b style="${t.type === 'income' ? 'color:#00a87e' : ''}">${tr ? money(t.amount) : money(t.type === 'income' ? t.amount : -t.amount, true)}</b></button>`; }).join('') : '<div class="empty">Операцій поки немає. Натисни «Витрата» або «Дохід».</div>'}</div>
`;
}

let pc = 'food';
A.openTx = type => {
  if (!wallets().length) return A.accEdit('');
  const cs = type === 'income' ? CATS.filter(c => c.income) : expenseCats(); pc = cs[0].id;
  sheet(head(type === 'income' ? 'Дохід' : 'Витрата') + `<label><span class="fl">Сума</span><input class="inp dis" id="am" type="number" inputmode="decimal" placeholder="0" style="height:72px;font-size:36px;letter-spacing:-1.5px"></label>
  <span class="fl">Категорія</span><div id="cs">${chips(cs.map(c => [c.id, c.name]), pc, 'A.txCat(')}</div>
  <div class="g"><label><span class="fl">Рахунок</span><select class="inp" id="ac">${wallets().map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select></label><label><span class="fl">Дата</span><input class="inp" id="dt" type="date" value="${iso()}" max="${iso()}"></label></div>
  <label><span class="fl">Коментар</span><input class="inp" id="nt" placeholder="Необов’язково"></label>
  <button class="cta wide" onclick="A.txSave('${type}')">Зберегти</button>`);
};
A.txCat = id => { pc = id; document.querySelectorAll('#cs .chip').forEach(b => b.setAttribute('aria-pressed', b.getAttribute('onclick').includes(`'${id}'`))); };
A.txSave = type => { const x = fnum('am'); if (!(x > 0)) return; S.tx.push(stamp({ date: val('dt') || iso(), type, amount: x, category: pc, account: val('ac'), note: val('nt') })); closeSheet(); save();
  const l = type === 'expense' && S.budgets[pc]; if (l) { const r = l - (spentByCat()[pc] || 0); toast(r >= 0 ? `${catBy(pc).name}: лишилось ${money(Math.round(r))} з ${money(l)}` : `${catBy(pc).name}: перевитрата ${money(Math.round(-r))}`); } };
A.openTr = () => {
  if (wallets().length < 2) return sheet(head('Переказ') + `<div class="empty">Для переказу потрібно щонайменше два рахунки.</div><button class="cta wide" onclick="A.accEdit('')">Додати рахунок</button>`);
  const opt = sel => wallets().map((a, i) => `<option value="${a.id}" ${i === sel ? 'selected' : ''}>${esc(a.name)} · ${money(balance(a.id))}</option>`).join('');
  sheet(head('Переказ') + `<label><span class="fl">Звідки</span><select class="inp" id="tf">${opt(0)}</select></label><label><span class="fl">Куди</span><select class="inp" id="tt">${opt(1)}</select></label>
  <label><span class="fl">Сума</span><input class="inp" id="ta" type="number" inputmode="decimal" placeholder="0"></label>
  <div class="mu" style="margin-top:12px">Переказ між своїми рахунками не вважається витратою.</div><button class="cta wide" onclick="A.trSave()">Переказати</button>`);
};
A.trSave = () => { const f = val('tf'), t = val('tt'), x = fnum('ta'); if (!(x > 0) || f === t) return; S.tx.push(stamp({ date: iso(), type: 'transfer', amount: x, account: f, toAccount: t, category: '', note: '' })); closeSheet(); save(); };
A.txView = id => { const t = S.tx.find(x => x.id === id), tr = t.type === 'transfer'; sheet(head(tr ? 'Переказ' : catBy(t.category).name) + `<div class="dis" style="font-size:44px;margin:8px 0">${money(t.amount)}</div><div class="mu">${dateRu(t.date)} · ${esc(accName(t.account))}${tr ? ' → ' + esc(accName(t.toAccount)) : ''}${t.note ? ' · ' + esc(t.note) : ''}</div><button class="cta sec wide" onclick="A.txDel('${id}')">Видалити операцію</button>`); };
A.txDel = id => { S.tx = S.tx.filter(x => x.id !== id); closeSheet(); save(); };

let ae = null;
A.accEdit = id => {
  if (id !== undefined) ae = id ? { ...S.accounts.find(a => a.id === id) } : { id: '', name: '', kind: 'card', opening: 0 };
  const used = ae.id && S.tx.some(t => t.account === ae.id || t.toAccount === ae.id);
  sheet(head(ae.id ? 'Рахунок' : 'Новий рахунок') + `<label><span class="fl">Назва</span><input class="inp" id="an" value="${esc(ae.name)}" placeholder="Наприклад: Картка «Основна»"></label>
  <span class="fl">Тип</span>${chips([['card', 'Картка'], ['cash', 'Готівка']], ae.kind, 'A.accKind(')}
  <label><span class="fl">Початковий залишок</span><input class="inp" id="ao" type="number" inputmode="decimal" value="${ae.opening || ''}" placeholder="0"></label>
  <div class="mu" style="margin-top:8px">Поточний баланс рахується сам: початковий залишок плюс усі операції.</div>
  <button class="cta wide" onclick="A.accSave()">Зберегти</button>${ae.id ? `<button class="cta sec wide" ${used ? 'disabled style="opacity:.45"' : ''} onclick="A.accDel()">${used ? 'Видалити не можна: є операції' : 'Видалити рахунок'}</button>` : ''}`);
};
A.accKind = k => { ae.name = val('an'); ae.opening = fnum('ao') || 0; ae.kind = k; A.accEdit(); };
A.accSave = () => { const name = val('an'); if (!name) return; const rec = { name, kind: ae.kind, opening: fnum('ao') || 0 }; if (ae.id) Object.assign(S.accounts.find(a => a.id === ae.id), rec, { updatedAt: new Date().toISOString() }); else S.accounts.push(stamp(rec)); closeSheet(); save(); };
A.accDel = () => { S.accounts = S.accounts.filter(a => a.id !== ae.id); closeSheet(); save(); };
// Бюджети ділять ті самі вільні гроші плану місяця, що й денний ліміт: загальну суму вони не змінюють, лише показують, скільки з неї на що.
const daysLeft = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate() - n.getDate() + 1; };
function budgetSummary() {
  const i = planInfo(), all = Object.values(S.budgets).reduce((s, x) => s + x, 0); if (!i) return '';
  const d = Math.round(i.free - all);
  return `<div class="mu" style="font-size:12.5px;margin-top:8px;line-height:1.45">Розподілено ${money(Math.round(all))} з вільних ${money(Math.round(i.free))}${d > 0 ? ` · ще ${money(d)} без категорії` : d < 0 ? ` · <span style="color:#e23b4a">на ${money(-d)} більше, ніж вільних</span>` : ''}</div>`;
}
// ---- бюджети на категорії; ШІ ділить вільні гроші плану місяця (сервер: kind 'budget') ----
// «Обов’язкові» тут немає: їх задає список платежів у плані місяця.
const budgetCats = () => expenseCats().filter(c => c.id !== 'fixed');
let bd = null, why = {}, aiNote = '';
const readBudgets = () => { if (!document.getElementById('b_other')) return; bd = {}; budgetCats().forEach(c => { const v = fnum('b_' + c.id); if (v > 0) bd[c.id] = v; }); };
A.budgetEdit = (keep) => { if (!keep) { bd = { ...S.budgets }; why = {}; aiNote = ''; }
  const i = planInfo(), all = Object.values(bd).reduce((s, x) => s + x, 0);
  sheet(head('Бюджети на місяць') + `<div class="mu" style="line-height:1.45">${i ? `Вільні гроші за планом: <b style="color:var(--tx)">${money(Math.round(i.free))}</b>, розподілено ${money(Math.round(all))}. ` : 'Задай план місяця (дохід і обов’язкові платежі), і ШІ зможе розподілити вільні гроші. '}Порожнє поле — без ліміту. Оренда, комуналка, кредит сюди не входять: вони в обов’язкових платежах плану місяця.</div>
  <button class="cta sec wide" style="margin-top:12px" onclick="A.budgetAi()"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 16)}</span>Розподілити від ШІ</button>
  ${aiNote ? `<div class="w mt" style="font-size:13.5px;line-height:1.5;white-space:pre-line">${esc(aiNote)}</div>` : ''}
  ${budgetCats().map(c => `<label><span class="fl"><i style="display:inline-block;width:8px;height:8px;border-radius:4px;background:${c.color};margin-right:6px"></i>${esc(c.name)}${c.id.startsWith('c_') ? ` · <a onclick="event.preventDefault();A.catEdit('${c.id}')" style="color:var(--ac)">змінити</a>` : ''}</span><input class="inp" id="b_${c.id}" type="number" inputmode="decimal" value="${bd[c.id] || ''}" placeholder="Без ліміту">${why[c.id] ? `<span class="mu" style="display:block;font-size:12px;margin-top:4px;line-height:1.4">${esc(why[c.id])}</span>` : ''}</label>`).join('')}
  <button class="chip" style="margin-top:8px" onclick="A.catEdit('')">+ Своя категорія</button>
  <button class="cta wide" onclick="A.budgetSave()">Зберегти</button>`); };
A.budgetSave = () => { readBudgets(); S.budgets = bd; closeSheet(); save(); };
A.budgetAi = async () => {
  const i = planInfo(); if (!i) return toast('Спочатку задай план місяця');
  if (!aiReady()) return toast('ШІ не підключено: адреса сервера в налаштуваннях');
  readBudgets(); const cats = budgetCats();
  let d = iso().slice(0, 8) + '01'; const hist = [1, 2, 3].map(() => { d = month(addDays(d, -1)) + '-01'; const m = month(d); return { month: m, byCategory: Object.fromEntries(Object.entries(spentByCat(m)).filter(([k]) => k !== 'fixed').map(([k, v]) => [k, Math.round(v)])) }; });
  sheet(head('Бюджети на місяць') + '<div class="empty">ШІ ділить вільні гроші за категоріями…</div>');
  try {
    const r = await ask('budget', { currency: cur(), income: Math.round(i.income), bills: (S.plan.bills || []).map(b => ({ name: b.name, amount: b.amount })), fixed: S.plan.fixed || 0, save: S.plan.save || 0, free: Math.round(i.free),
      categories: cats.map(c => ({ id: c.id, name: c.id === 'home' ? c.name + ' (речі й дрібний ремонт; оренда й комунальні вже в bills, їх сюди не закладай)' : c.name })), thisMonth: Object.fromEntries(Object.entries(spentByCat()).filter(([k]) => k !== 'fixed').map(([k, v]) => [k, Math.round(v)])), history: hist, current: S.budgets });
    const ok = new Set(cats.map(c => c.id)); bd = {}; why = {};
    (r.items || []).forEach(([id, sum, w]) => { if (ok.has(id) && +sum > 0) { bd[id] = Math.round(+sum); why[id] = String(w || '').slice(0, 140); } });
    if (!Object.keys(bd).length) throw new Error('ШІ не повернув розподіл, спробуй ще раз');
    aiNote = String(r.note || '').slice(0, 400) + '\nПеревір суми й натисни «Зберегти», щоб застосувати.';
    A.budgetEdit(true);
  } catch (e) { aiNote = 'Не вийшло: ' + e.message; A.budgetEdit(true); }
};
// свої категорії: S.cats, id з префіксом c_; видалена категорія в старих операціях показується як «Інше»
let ce = null;
A.catEdit = id => { readBudgets(); ce = id ? { ...S.cats.find(c => c.id === id) } : { id: '', name: '', color: CAT_COLORS[S.cats.length % CAT_COLORS.length] }; catSheet(); };
const catSheet = () => sheet(head(ce.id ? 'Категорія' : 'Нова категорія') + `<label><span class="fl">Назва</span><input class="inp" id="cn" value="${esc(ce.name)}" placeholder="Наприклад: Тварини, Подарунки, Підписки"></label>
  <span class="fl">Колір</span><div class="chips">${CAT_COLORS.map(c => `<button class="chip" aria-pressed="${c === ce.color}" onclick="A.catColor('${c}')" style="min-width:44px"><i style="display:inline-block;width:14px;height:14px;border-radius:7px;background:${c};vertical-align:-2px"></i></button>`).join('')}</div>
  <button class="cta wide" onclick="A.catSave()">Зберегти</button>${ce.id ? '<button class="cta sec wide" style="margin-top:8px" onclick="A.catDel()">Видалити категорію</button>' : ''}<button class="chip" style="margin-top:10px" onclick="A.budgetEdit(true)">← До бюджетів</button>`);
A.catColor = c => { ce.name = val('cn'); ce.color = c; catSheet(); };
A.catSave = () => { const name = val('cn'); if (!name) return; if (expenseCats().some(c => c.name.toLowerCase() === name.toLowerCase() && c.id !== ce.id)) return toast('Така категорія вже є');
  if (ce.id) Object.assign(S.cats.find(c => c.id === ce.id), { name, color: ce.color }); else S.cats = [...S.cats, { id: 'c_' + uid(), name, color: ce.color }];
  save(); A.budgetEdit(true); };
A.catDel = () => { S.cats = S.cats.filter(c => c.id !== ce.id); delete S.budgets[ce.id]; if (bd) delete bd[ce.id]; save(); A.budgetEdit(true); };

// ---- план месяца: всё считается из цифр, которые ввёл пользователь ----
// Доход: из плана, а если поле пустое — сумма внесённых доходов за месяц.
// Свободные деньги = доход − обязательные платежи − сумма «отложить». Траты категории «Обязательные» в них не входят.
export function planInfo() {
  const p = S.plan, m = iso().slice(0, 7), tx = S.tx.filter(t => t.date.startsWith(m)), sum = f => tx.filter(f).reduce((s, t) => s + t.amount, 0);
  const fact = sum(t => t.type === 'income'), income = p.income || fact; if (!income) return null;
  const isGoal = id => (S.accounts.find(a => a.id === id) || {}).kind === 'goal';
  const fixedPaid = sum(t => t.type === 'expense' && t.category === 'fixed'), spent = sum(t => t.type === 'expense' && t.category !== 'fixed');
  const today = sum(t => t.type === 'expense' && t.category !== 'fixed' && t.date === iso());
  const put = sum(t => t.type === 'transfer' && isGoal(t.toAccount)) - sum(t => t.type === 'transfer' && isGoal(t.account));
  const free = income - (p.fixed || 0) - (p.save || 0), now = new Date(), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  // Реальні гроші: що є на рахунках (без скарбничок) мінус ще не сплачені обов’язкові й ще не відкладене.
  // Ліміт на день — менший із двох: за планом і за реальними грошима (не можна витратити більше, ніж є).
  const bills = p.bills || [], unpaid = bills.length ? bills.filter(b => !billPaid(b)).reduce((s, b) => s + b.amount, 0) : Math.max(0, (p.fixed || 0) - fixedPaid);
  const cash = total(), saveLeft = Math.max(0, (p.save || 0) - put), real = cash - unpaid - saveLeft;
  const byPlan = Math.max(0, (free - (spent - today)) / left), byReal = Math.max(0, (real + today) / left);
  return { income, byFact: !p.income, free, spent, fixedPaid, put, today, left, cash, unpaid, saveLeft, real, byPlan, byReal, limitedByReal: byReal < byPlan, daily: Math.min(byPlan, byReal) };
}
const bar = (label, a, b, color) => `<div class="row between" style="font-size:12.5px;margin-top:14px"><span>${label}</span><span class="mu">${money(Math.round(a))} з ${money(Math.round(b))}</span></div><div class="thin" style="margin-top:6px"><i style="width:${b > 0 ? Math.min(a / b * 100, 100) : 0}%;background:${color}"></i></div>`;
function planWidget() {
  const i = planInfo(), p = S.plan;
  if (!i) return `<div class="w"><div class="row between" style="font-size:14px"><span>План місяця</span><button class="chip" onclick="A.planEdit()">Задати</button></div><div class="mu" style="margin-top:8px;line-height:1.45">Введи дохід, обов’язкові платежі та скільки хочеш відкласти. Застосунок порахує, скільки можна витрачати на день.</div></div>`;
  const over = i.today > i.daily;
  return `<div class="w"><div class="row between" style="font-size:14px"><span>План місяця</span><button class="chip" onclick="A.planEdit()">Змінити</button></div>
  <div class="mu" style="margin-top:12px">Сьогодні можна витратити</div><div class="dis" style="font-size:40px;letter-spacing:-1.5px;margin:6px 0;${over ? 'color:#e23b4a' : ''}">${money(Math.round(Math.max(0, i.daily - i.today)))}</div>
  <div class="mu">${over ? `перевитрата за день ${money(Math.round(i.today - i.daily))}` : `витрачено сьогодні ${money(Math.round(i.today))} з ${money(Math.round(i.daily))}`} · до кінця місяця ${i.left} дн.</div>
  ${bar('Вільні гроші', i.spent, i.free, i.spent > i.free ? '#e23b4a' : '#00a87e')}${p.fixed ? bar('Обов’язкові платежі', i.fixedPaid, p.fixed, '#8d969e') : ''}${(p.bills || []).length ? `<div style="margin-top:8px">${p.bills.map(b => { const ok = billPaid(b); return `<div class="row between" style="font-size:12.5px;margin-top:6px"><span${ok ? ' class="mu"' : ''}>${ok ? '✓ ' : ''}${esc(b.name)} · ${money(b.amount)}</span>${ok ? '<span class="mu">сплачено</span>' : `<button class="chip" onclick="A.billPay('${b.id}')">Сплатити</button>`}</div>`; }).join('')}</div>` : ''}${p.save ? bar('У скарбнички', Math.max(0, i.put), p.save, '#494fdf') : ''}
  <div class="mu" style="margin-top:12px;line-height:1.45">На рахунках ${money(Math.round(i.cash))}${i.unpaid ? `, ще сплатити ${money(Math.round(i.unpaid))}` : ''}${i.saveLeft ? `, ще відкласти ${money(Math.round(i.saveLeft))}` : ''}${i.real < 0 ? ` — <span style="color:#e23b4a">бракує ${money(Math.round(-i.real))}</span>. Коли надійде зарплата, внеси її кнопкою «Дохід» — ліміт перерахується.` : i.limitedByReal ? ' — ліміт рахується від реальних грошей, бо їх менше, ніж за планом.' : ''}</div>
  <div class="mu" style="margin-top:6px">Дохід ${money(Math.round(i.income))}${i.byFact ? ' — за внесеними доходами' : ' — з плану'}</div>
  <button class="chip" style="margin-top:10px" onclick="A.planHow()">Як рахується?</button></div>`;
}
// Обов’язкові платежі — список (оренда, зв’язок, кредит…); fixed = їх сума. Старий план з однією сумою стає одним рядком.
let pe = null;
const billsOf = p => (p.bills && p.bills.length) ? p.bills : p.fixed ? [{ id: uid(), name: 'Обов’язкові', amount: p.fixed }] : [];
const readPlan = () => { pe.income = fnum('pi') || 0; pe.save = fnum('ps') || 0; pe.bills = pe.bills.map(b => ({ ...b, name: val('bn_' + b.id), amount: fnum('ba_' + b.id) || 0 })); };
A.planEdit = keep => { if (!keep) pe = { income: S.plan.income || 0, save: S.plan.save || 0, bills: billsOf(S.plan).map(b => ({ ...b })) };
  const sum = pe.bills.reduce((s, b) => s + (b.amount || 0), 0);
  sheet(head('План місяця') + `<div class="mu" style="line-height:1.45">Усі розрахунки йдуть від цих цифр. Вільні гроші = дохід − обов’язкові − відкласти.</div>
  <label><span class="fl">Дохід на місяць</span><input class="inp" id="pi" type="number" inputmode="decimal" value="${pe.income || ''}" placeholder="Порожньо — рахувати за внесеними доходами"></label>
  <span class="fl">Обов’язкові платежі щомісяця${sum ? ' · ' + money(sum) : ''}</span>
  ${pe.bills.map(b => `<div class="row" style="gap:8px;margin-bottom:8px"><input class="inp" id="bn_${b.id}" value="${esc(b.name)}" placeholder="Оренда, зв’язок, кредит…" style="flex:2"><input class="inp" id="ba_${b.id}" type="number" inputmode="decimal" value="${b.amount || ''}" placeholder="0" style="flex:1"><button class="ib" aria-label="Прибрати" onclick="A.billDel('${b.id}')">${ic('x', 18)}</button></div>`).join('')}
  <button class="chip" onclick="A.billAdd()">+ Платіж</button>
  <label><span class="fl">Скільки відкласти у скарбнички</span><input class="inp" id="ps" type="number" inputmode="decimal" value="${pe.save || ''}" placeholder="0"></label>
  <div class="mu" style="margin-top:8px;line-height:1.45">Платежі видно в плані місяця: кнопка «Сплатити» запише витрату в категорію «Обов’язкові», і вона не зменшить денний ліміт.</div>
  <button class="cta wide" onclick="A.planSave()">Зберегти</button>`); };
A.planHow = () => { const i = planInfo(); if (!i) return; const all = Object.values(S.budgets).reduce((s, x) => s + x, 0);
  sheet(head('Як рахується ліміт') + `<div style="font-size:14px;line-height:1.6">
  <b>1. Вільні гроші</b> = дохід ${money(Math.round(i.income))} − обов’язкові ${money(S.plan.fixed || 0)} − відкласти ${money(S.plan.save || 0)} = <b>${money(Math.round(i.free))}</b>.<br>
  <b>2. За планом</b>: (вільні − уже витрачено ${money(Math.round(i.spent - i.today))}) ÷ ${i.left} дн. = ${money(Math.round(i.byPlan))} на день.<br>
  <b>3. За реальними грошима</b>: на рахунках ${money(Math.round(i.cash))} − ще сплатити обов’язкові ${money(Math.round(i.unpaid))} − ще відкласти ${money(Math.round(i.saveLeft))} = ${money(Math.round(i.real))}; ÷ ${i.left} дн. = ${money(Math.round(i.byReal))} на день.<br>
  <b>Ліміт на сьогодні</b> — менше з двох: <b>${money(Math.round(i.daily))}</b>. Витрати сьогодні віднімаються від нього. Новий дохід (кнопка «Дохід») збільшує гроші на рахунках, і ліміт росте.<br>
  <b>Обов’язкові</b> (оренда, зв’язок, кредит) уже відняті, тому витрата в категорії «Обов’язкові» ліміт не зменшує.<br>
  <b>Бюджети категорій</b> ділять ці самі вільні гроші: ${all ? `розподілено ${money(Math.round(all))}` : 'поки не задані'}. Загальний ліміт від них не змінюється — вони показують, скільки з нього на продукти, кафе тощо, і попереджають, коли категорія вичерпується. «Дім і побут» — речі для дому, а не оренда.</div>
  <button class="cta wide" onclick="A.closeSheet()">Зрозуміло</button>`); };
A.billAdd = () => { readPlan(); pe.bills.push({ id: uid(), name: '', amount: 0 }); A.planEdit(true); };
A.billDel = id => { readPlan(); pe.bills = pe.bills.filter(b => b.id !== id); A.planEdit(true); };
A.planSave = () => { readPlan(); const bills = pe.bills.filter(b => b.name && b.amount > 0);
  S.plan = { income: pe.income, save: pe.save, bills, fixed: bills.reduce((s, b) => s + b.amount, 0) }; closeSheet(); save(); };
// Платіж вважається сплаченим, якщо цього місяця є витрата «Обов’язкові» з коментарем — назвою платежу
const billPaid = b => S.tx.some(t => t.type === 'expense' && t.category === 'fixed' && t.date.startsWith(month()) && (t.note || '').trim().toLowerCase() === b.name.trim().toLowerCase());
A.billPay = id => { const b = (S.plan.bills || []).find(x => x.id === id); if (!b) return; A.openTx('expense'); if (!document.getElementById('am')) return;
  document.getElementById('am').value = b.amount; document.getElementById('nt').value = b.name; A.txCat('fixed'); };

// ---- копилки: это счета вида goal, деньги попадают в них переводом ----
let ge = null;
A.goal = id => { const g = S.accounts.find(a => a.id === id), b = balance(id), p = g.target ? b / g.target : 0, rest = Math.max(0, g.target - b);
  const ins = S.tx.filter(t => t.type === 'transfer' && t.toAccount === id).sort((a, c) => a.date.localeCompare(c.date));
  const months = ins.length ? Math.max(1, (new Date(iso()) - new Date(ins[0].date)) / 2592e6) : 0, rate = ins.length ? b / months : (S.plan.save || 0) / Math.max(1, goals().filter(x => balance(x.id) < x.target).length);
  const eta = rest <= 0 ? 'Ціль досягнуто. Котик у короні!' : rate > 0 ? `За темпу ${money(Math.round(rate))} на місяць залишилось приблизно ${Math.ceil(rest / rate)} міс.` : 'Зроби перший внесок, і з’явиться прогноз.';
  sheet(head(esc(g.name)) + `<div style="display:grid;place-items:center;margin-top:4px">${catGauge(g.color, p, 190)}</div>
  <div style="text-align:center"><div class="dis" style="font-size:54px;margin-top:8px">${Math.floor(p * 100)}%</div><div class="mu" style="margin-top:6px">${money(Math.round(b))} з ${money(g.target)} · залишилось ${money(Math.round(rest))}</div></div>
  <div class="row between" style="margin:18px 6px 0">${[25, 50, 75, 100].map(m => `<div style="text-align:center;font-size:11.5px;color:var(--mu)"><span class="dot" style="margin:0 auto 6px;width:30px;height:30px;background:${p * 100 >= m ? g.color : 'var(--bg)'}">${p * 100 >= m ? ic('check', 14) : ''}</span>${m}%</div>`).join('<i style="flex:1;height:2px;background:var(--hl);margin-bottom:22px"></i>')}</div>
  <div class="w mt mu" style="line-height:1.45">${eta}</div>
  <div class="row" style="margin-top:14px"><button class="cta" style="flex:1" onclick="A.goalMove('${id}',1)">Поповнити</button><button class="cta sec" style="flex:1" ${b > 0 ? '' : 'disabled style="flex:1;opacity:.45"'} onclick="A.goalMove('${id}',-1)">Забрати</button></div>
  <button class="cta sec wide" onclick="A.goalEdit('${id}')">Змінити ціль</button>`); };
A.goalMove = (id, dir) => { const g = S.accounts.find(a => a.id === id), w = wallets(); if (!w.length) return A.accEdit('');
  sheet(head(dir > 0 ? 'Поповнити: ' + esc(g.name) : 'Забрати з: ' + esc(g.name)) + `<label><span class="fl">Сума</span><input class="inp dis" id="gm" type="number" inputmode="decimal" placeholder="0" style="height:72px;font-size:36px;letter-spacing:-1.5px"></label>
  <label><span class="fl">${dir > 0 ? 'З якого рахунку' : 'На який рахунок'}</span><select class="inp" id="ga">${w.map(a => `<option value="${a.id}">${esc(a.name)} · ${money(balance(a.id))}</option>`).join('')}</select></label>
  <div class="mu" style="margin-top:10px">${dir > 0 ? 'Це переказ самому собі, у витрати він не потрапить.' : `У скарбничці зараз ${money(balance(id))}.`}</div>
  <button class="cta wide" onclick="A.goalMoveSave('${id}',${dir})">${dir > 0 ? 'Відкласти' : 'Забрати'}</button>`); };
A.goalMoveSave = (id, dir) => { const x = fnum('gm'), acc = val('ga'); if (!(x > 0) || (dir < 0 && x > balance(id) + 0.001)) return;
  S.tx.push(stamp({ date: iso(), type: 'transfer', amount: x, account: dir > 0 ? acc : id, toAccount: dir > 0 ? id : acc, category: '', note: dir > 0 ? 'У скарбничку' : 'Зі скарбнички' })); save(); A.goal(id); };
const GCOL = ['#494fdf', '#e61e49', '#00a87e', '#ec7e00', '#007bc2', '#8f5bff'];
A.goalEdit = id => { if (id !== undefined) ge = id ? { ...S.accounts.find(a => a.id === id) } : { id: '', name: '', target: '', color: GCOL[goals().length % 6] };
  const empty = ge.id && Math.abs(balance(ge.id)) < 0.005;
  sheet(head(ge.id ? 'Ціль' : 'Нова ціль') + `<label><span class="fl">На що збираємо</span><input class="inp" id="gn" value="${esc(ge.name)}" placeholder="Наприклад: Відпустка"></label>
  <label><span class="fl">Скільки потрібно</span><input class="inp" id="gt" type="number" inputmode="decimal" value="${ge.target}" placeholder="0"></label>
  <span class="fl">Колір котика</span><div class="row">${GCOL.map(c => `<button class="acd" style="background:${c}" aria-label="Колір" aria-pressed="${ge.color === c}" onclick="A.goalColor('${c}')"></button>`).join('')}</div>
  <button class="cta wide" onclick="A.goalSave()">Зберегти</button>${ge.id ? `<button class="cta sec wide" ${empty ? '' : 'disabled style="opacity:.45"'} onclick="A.goalDel()">${empty ? 'Видалити ціль' : 'Щоб видалити, спершу забери гроші'}</button>` : ''}`); };
A.goalColor = c => { ge.name = val('gn'); ge.target = fnum('gt') || ''; ge.color = c; A.goalEdit(); };
A.goalSave = () => { const name = val('gn'), target = fnum('gt'); if (!name || !(target > 0)) return; const rec = { name, target, color: ge.color, kind: 'goal', opening: 0 };
  let id = ge.id; if (id) Object.assign(S.accounts.find(a => a.id === id), rec, { updatedAt: new Date().toISOString() }); else { const a = stamp(rec); id = a.id; S.accounts.push(a); } save(); A.goal(id); };
A.goalDel = () => { S.accounts = S.accounts.filter(a => a.id !== ge.id); closeSheet(); save(); };
