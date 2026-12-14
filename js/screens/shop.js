// Раздел «Покупки»: список по отделам, количество и цена, постоянные товары, закрытие похода в расход, история.
import { S, save, stamp, iso, money, balance, wallets } from '../store.js';
import { A, ic, sheet, closeSheet, head, esc, val, fnum, chips, $ } from '../ui.js';
import { DEPTS, guessDept } from '../data.js';

const sum = list => list.reduce((s, x) => s + (x.price || 0) * (x.qty || 1), 0);
let edit = null;
const pl = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };

export function renderShop() {
  const todo = S.shop.filter(x => !x.done), cart = S.shop.filter(x => x.done), plan = sum(S.shop), got = sum(cart);
  const noPrice = todo.filter(x => !x.price).length;
  // подсказки: постоянные товары и то, что часто покупалось, но сейчас не в списке
  const freq = {}; S.trips.forEach(t => (t.items || []).forEach(n => freq[n] = (freq[n] || 0) + 1));
  const hints = [...new Set([...S.staples, ...Object.keys(freq).sort((a, b) => freq[b] - freq[a])])].filter(n => !S.shop.some(x => x.name.toLowerCase() === n.toLowerCase())).slice(0, 8);
  const depts = DEPTS.filter(d => todo.some(x => x.dept === d));
  const last = S.trips.slice(-5).reverse(), avg = S.trips.length ? S.trips.reduce((s, t) => s + t.total, 0) / S.trips.length : 0;
  return `<div class="top"><span class="mu">Покупки</span><button class="ib" aria-label="Очистити список" onclick="A.shopClearAsk()">${ic('trash', 19)}</button></div>
  <div class="dis h1" style="margin-bottom:6px">${money(plan - got)}</div>
  <div class="mu">залишилось купити: ${todo.length} · у кошику ${cart.length} на ${money(got)}${noPrice ? ` · без ціни: ${noPrice}` : ''}</div>
  <div class="seg s"><i style="flex:${cart.length || 0.001};background:var(--tx)"></i><i style="flex:${todo.length || 0.001};background:var(--hl)"></i></div>
  <form class="row" style="margin-top:14px" onsubmit="A.shopAdd(event)"><input class="inp round" id="ni" placeholder="Що купити" aria-label="Новий товар" autocomplete="off"><button class="ib on" style="width:48px;height:48px" aria-label="Додати">${ic('plus', 20)}</button></form>
  ${hints.length ? `<div class="hs" style="margin-top:10px">${hints.map(n => `<button class="chip" onclick="A.shopQuick('${esc(n).replace(/'/g, '')}')">+ ${esc(n)}</button>`).join('')}</div>` : ''}
  <div class="row" style="margin-top:10px"><button class="chip" onclick="A.shopAi()"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 15)}</span>Що докупити</button><button class="chip" onclick="A.coach('shop')"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 15)}</span>Поради ШІ</button></div>
  ${!S.shop.length ? `<div class="empty">Список порожній. Додай товари вгорі або відкрий рецепт у розділі «Їжа» й натисни «Продукти до списку покупок».</div>` : ''}
  ${depts.map(d => { const it = todo.filter(x => x.dept === d); return `<h4><span>${d}</span><span>${sum(it) ? money(sum(it)) : ''}</span></h4><div class="w flat">${it.map(row).join('')}</div>`; }).join('')}
  ${cart.length ? `<h4><span>У кошику</span><span>${money(got)}</span></h4><div class="w flat">${cart.map(row).join('')}</div>
  <button class="cta wide" onclick="A.tripAsk()">Закрити похід · ${money(got)}</button><div class="mu" style="text-align:center;margin-top:8px">Суму буде записано витратою в «Гроші», куплене зникне зі списку</div>` : ''}
  ${plan ? `<h4>За відділами</h4><div class="w">${DEPTS.filter(d => S.shop.some(x => x.dept === d)).map(d => { const all = S.shop.filter(x => x.dept === d); return `<div class="row between" style="font-size:12.5px;margin-top:10px"><span>${d}</span><span class="mu">${money(sum(all))}</span></div><div class="thin" style="margin-top:6px"><i style="width:${sum(all) / plan * 100}%"></i></div>`; }).join('')}</div>` : ''}
  ${last.length ? `<h4><span>Минулі походи</span><span>у середньому ${money(Math.round(avg))}</span></h4><div class="w flat">${last.map(t => `<div class="li"><span>${new Date(t.date + 'T12:00:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}<small>${t.count} ${pl(t.count, 'товар', 'товари', 'товарів')}</small></span><b>${money(t.total)}</b></div>`).join('')}</div>` : ''}`;
}
const row = x => `<div class="li"><button class="ck" role="checkbox" aria-checked="${!!x.done}" aria-label="${esc(x.name)}" onclick="A.shopToggle('${x.id}')">${x.done ? ic('check', 15) : ''}</button>
  <button class="grow" style="background:none;border:0;text-align:left;padding:0;min-height:36px" onclick="A.shopEdit('${x.id}')"><span class="${x.done ? 'done' : ''}">${esc(x.name)}${x.qty > 1 ? ` × ${x.qty}` : ''}</span><small>${[x.note, x.from ? 'з рецепта' : '', S.staples.includes(x.name) ? 'постійний' : ''].filter(Boolean).map(esc).join(' · ') || (x.price ? '' : 'ціну не вказано')}</small></button>
  <span class="r mu" style="font-weight:400">${x.price ? money(x.price * (x.qty || 1)) : '—'}</span></div>`;

function add(name) {
  const prev = [...S.trips].reverse().map(t => (t.prices || {})[name]).find(Boolean);
  if (S.shop.some(x => x.done)) S.stats.impulse++;
  S.shop.push(stamp({ name, qty: 1, price: prev || 0, dept: guessDept(name), done: false }));
}
A.shopAdd = e => { e.preventDefault(); const n = val('ni'); if (!n) return; add(n[0].toUpperCase() + n.slice(1)); save(); const i = $('#ni'); if (i) i.focus(); };
A.shopQuick = n => { add(n); save(); };
A.shopToggle = id => { const x = S.shop.find(i => i.id === id); x.done = !x.done; x.updatedAt = new Date().toISOString(); save(); };
A.shopEdit = id => {
  if (id) edit = { ...S.shop.find(i => i.id === id) };
  sheet(head(esc(edit.name)) + `<label><span class="fl">Назва</span><input class="inp" id="sn" value="${esc(edit.name)}"></label>
  <div class="g"><div><span class="fl">Кількість</span><div class="qty"><button aria-label="Менше" onclick="A.shopQty(-1)">${ic('minus', 16)}</button><b style="min-width:32px;text-align:center;font-size:18px">${edit.qty}</b><button aria-label="Більше" onclick="A.shopQty(1)">${ic('plus', 16)}</button></div></div>
  <label><span class="fl">Ціна за штуку</span><input class="inp" id="sp" type="number" inputmode="decimal" value="${edit.price || ''}" placeholder="0"></label></div>
  <label><span class="fl">Нотатка</span><input class="inp" id="so" value="${esc(edit.note || '')}" placeholder="Наприклад: 2 кг, без лактози"></label>
  <span class="fl">Відділ</span>${chips(DEPTS.map(d => [d, d]), edit.dept, 'A.shopDept(')}
  <span class="fl">Купую постійно</span>${chips([['1', 'Так, пропонувати щоразу'], ['0', 'Ні']], S.staples.includes(edit.name) ? '1' : '0', 'A.shopStaple(')}
  <button class="cta wide" onclick="A.shopSave()">Зберегти</button><button class="cta sec wide" onclick="A.shopDel()">Видалити зі списку</button>`);
};
const keep = () => { edit.name = val('sn') || edit.name; edit.price = fnum('sp') || 0; edit.note = val('so'); };
A.shopQty = n => { keep(); edit.qty = Math.max(1, edit.qty + n); A.shopEdit(); };
A.shopDept = d => { keep(); edit.dept = d; A.shopEdit(); };
A.shopStaple = v => { keep(); S.staples = S.staples.filter(n => n !== edit.name); if (v === '1') S.staples.push(edit.name); A.shopEdit(); };
A.shopSave = () => { keep(); Object.assign(S.shop.find(i => i.id === edit.id), edit, { updatedAt: new Date().toISOString() }); closeSheet(); save(); };
A.shopDel = () => { S.shop = S.shop.filter(i => i.id !== edit.id); closeSheet(); save(); };
A.shopClearAsk = () => sheet(head('Очистити список?') + `<div class="mu">Буде видалено всі позиції: ${S.shop.length}. Історії походів це не зачепить.</div><button class="cta wide" onclick="A.shopClear()">Так, очистити</button><button class="cta sec wide" onclick="A.closeSheet()">Скасувати</button>`);
A.shopClear = () => { S.shop = []; closeSheet(); save(); };

// ---- закрытие похода: расход в «Деньги» ----
A.tripAsk = () => {
  const cart = S.shop.filter(x => x.done), t = sum(cart);
  sheet(head('Закрити похід') + `<label><span class="fl">Сума за чеком</span><input class="inp dis" id="tt" type="number" inputmode="decimal" value="${t || ''}" placeholder="0" style="height:72px;font-size:36px;letter-spacing:-1.5px"></label>
  <div class="mu" style="margin-top:6px">${cart.length} ${pl(cart.length, 'товар', 'товари', 'товарів')}. Якщо на чеку інша сума, виправ її.</div>
  <label><span class="fl">З якого рахунку</span><select class="inp" id="ta">${wallets().map(a => `<option value="${a.id}">${esc(a.name)} · ${money(balance(a.id))}</option>`).join('')}</select></label>
  <button class="cta wide" onclick="A.tripClose()">Записати витрату</button>`);
};
A.tripClose = () => {
  const cart = S.shop.filter(x => x.done), t = fnum('tt') || 0, acc = val('ta'); if (!cart.length) return;
  if (t > 0 && acc) S.tx.push(stamp({ date: iso(), type: 'expense', amount: t, category: 'food', account: acc, note: 'Покупки за списком' }));
  S.trips.push(stamp({ date: iso(), total: t, count: cart.length, items: cart.map(x => x.name), prices: Object.fromEntries(cart.filter(x => x.price).map(x => [x.name, x.price])) }));
  S.shop = S.shop.filter(x => !x.done); closeSheet(); save();
};
