// Раздел «Еда»: дневник по дням, нормы из анкеты, «лишнее», советы, меню дня, рецепты, ИИ.
import { S, save, stamp, iso, addDays, foodOn, sumFood, num, uid } from '../store.js';
import { A, ic, sheet, closeSheet, head, esc, val, fnum, chips, toast, $ } from '../ui.js';
import { FOODS, MEALS, DEPTS, flagOf, allowed, NEON } from '../data.js';
import { targets, tips, weekStats, menuFor, allRecipes, flagName, planRecipe, planDay, planShare } from '../nutrition.js';
import { aiReady, ask, persona, shrink } from '../ai.js';

let day = iso(), pick = null, pending = null;
const allFoods = () => [...S.myFoods.map(f => ({ ...f, tags: [], mine: true })), ...FOODS];
const dayName = d => d === iso() ? 'Сьогодні' : d === addDays(iso(), -1) ? 'Учора' : new Date(d + 'T12:00:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
const pl = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const pct = (a, b) => Math.min(100, b ? a / b * 100 : 0);

// Жарт на прохання Максима: у логіна zhenya розділ «Їжа» перекрито стрічкою. Прибрати — видалити цей блок.
const TAPE = 'repeating-linear-gradient(45deg,#ffd400 0 22px,#111 22px 44px)';
const tape = (rot, top) => `<div style="position:absolute;left:-15%;right:-15%;top:${top};transform:rotate(${rot}deg);background:${TAPE};padding:7px 0;box-shadow:0 6px 20px rgba(0,0,0,.5)"><div style="background:#ffd400;color:#111;font-weight:800;letter-spacing:2px;text-align:center;font-size:22px;padding:8px 0;margin:0 12%">НАХУЙ НАДО</div></div>`;
export function renderFood() {
  if (S.sync.user !== 'zhenya') return foodScreen();
  return `<div style="position:relative;min-height:80vh;overflow:hidden"><div style="filter:blur(3px) grayscale(.6);opacity:.45;pointer-events:none;user-select:none" aria-hidden="true">${foodScreen()}</div>
  ${tape(-12, '70px')}${tape(9, '190px')}
  <img src="img/nahuy.jpg" alt="Нахуй надо" style="position:absolute;left:50%;top:300px;width:68%;max-width:300px;transform:translateX(-50%) rotate(-6deg);border:6px solid #fff;border-radius:18px;box-shadow:0 10px 30px rgba(0,0,0,.6)"></div>`;
}
function foodScreen() {
  const t = targets(), list = foodOn(day), s = sumFood(list), w = S.water[day] || 0, wk = weekStats(day), bad = list.filter(f => f.flag);
  const meals = MEALS.slice(0, S.profile.meals > 3 ? 4 : 3).concat(S.profile.meals > 3 || !list.some(f => f.meal === 'Перекус') ? [] : ['Перекус']);
  return `<div class="top"><span class="mu">Їжа</span><div class="row"><button class="ib" aria-label="Розпізнати їжу за фото" onclick="A.aiPhoto()">${ic('cam', 20)}</button><button class="ib" aria-label="Порада від ШІ" onclick="A.aiAdvice()">${ic('spark', 20)}</button></div></div>
  <div class="row between" style="margin-top:6px"><button class="ib" aria-label="Попередній день" onclick="A.foodShift(-1)">${ic('left', 20)}</button><b>${dayName(day)}</b><button class="ib" aria-label="Наступний день" ${day >= iso() ? 'disabled style="opacity:.3"' : ''} onclick="A.foodShift(1)">${ic('right', 20)}</button></div>
  <div class="dis h1" style="margin-bottom:6px">${num(s.kcal)}<span class="dim" style="font-size:22px;letter-spacing:-.5px"> / ${num(t.kcal)} ккал</span></div>
  <div class="mu">${s.kcal > t.kcal ? `перебір ${num(s.kcal - t.kcal)} ккал` : `залишилось ${num(t.kcal - s.kcal)} ккал`}</div>
  <div class="seg s"><i style="flex:${Math.min(s.kcal, t.kcal) || 0.001};background:${s.kcal > t.kcal * 1.05 ? '#e23b4a' : '#00a87e'}"></i><i style="flex:${Math.max(t.kcal - s.kcal, 0.001)};background:var(--hl)"></i></div>
  <div class="g3" style="margin-top:12px">${[['Білки', s.p, t.p, '#007bc2'], ['Жири', s.f, t.f, '#ec7e00'], ['Вуглеводи', s.c, t.c, '#b09000']].map(m => `<div class="w" style="padding:12px"><div class="mu">${m[0]}</div><div style="font-weight:600;margin-top:6px">${Math.round(m[1])}<span class="mu"> / ${m[2]} г</span></div><div class="thin"><i style="width:${pct(m[1], m[2])}%;background:${m[3]}"></i></div></div>`).join('')}</div>
  <div class="w mt row between"><div><div class="mu">Вода · ${w} із ${t.water} ${pl(t.water, 'склянки', 'склянок', 'склянок')}</div><div class="row" style="gap:2px;margin-top:8px;flex-wrap:wrap">${Array.from({ length: t.water }, (_, i) => `<span style="color:${i < w ? '#007bc2' : 'var(--hl)'}">${ic('drop', 19)}</span>`).join('')}</div></div><div class="row"><button class="ib" style="background:var(--bg)" aria-label="Прибрати склянку" onclick="A.water(-1)">${ic('minus', 18)}</button><button class="ib on" aria-label="Додати склянку води" onclick="A.water(1)">${ic('plus', 20)}</button></div></div>
  ${meals.map(m => { const it = list.filter(f => f.meal === m), ms = sumFood(it); return `<h4><span>${m}${it.length ? ` · ${num(ms.kcal)} ккал` : ''}</span><button class="chip" onclick="A.foodAdd('${m}')">+ Додати</button></h4>
    <div class="w flat">${it.length ? it.map(f => `<button class="li" onclick="A.foodEdit('${f.id}')"><span class="grow"><span class="${f.flag ? 'bad' : ''}">${esc(f.name)}</span>${f.flag ? `<span class="tag">${flagName(f.flag)}</span>` : ''}<small>${f.grams ? f.grams + ' г · ' : ''}Б ${Math.round(f.p)} · Ж ${Math.round(f.f)} · В ${Math.round(f.c)}</small></span><span class="r mu" style="font-weight:400">${num(f.kcal)} ккал</span></button>`).join('') : '<div class="li mu">Поки нічого</div>'}</div>`; }).join('')}
  ${bad.length ? `<h4>Зайве за день</h4><div class="w"><div class="row between"><span>${bad.length} ${pl(bad.length, 'позиція', 'позиції', 'позицій')} · ${num(bad.reduce((a, f) => a + f.kcal, 0))} ккал</span><span class="tag">${Math.round(bad.reduce((a, f) => a + f.kcal, 0) / (s.kcal || 1) * 100)}% дня</span></div><div class="mu" style="margin-top:8px">${bad.map(f => esc(f.name)).join(', ')}</div></div>` : ''}
  <h4>Поради на ${dayName(day).toLowerCase()}</h4><div class="w" style="font-size:13.5px;line-height:1.45">${tips(day).map(x => `<div>${x}</div>`).join('<div style="border-top:1px solid var(--hl);margin:12px 0"></div>')}</div>
  <h4><span>Тиждень · у середньому ${wk.avg ? num(wk.avg) : '—'} ккал</span></h4><div class="w"><div class="bars">${wk.list.map(x => `<div><i style="height:${Math.max(4, pct(x.kcal, t.kcal * 1.3))}%;background:${!x.kcal ? 'var(--hl)' : x.kcal > t.kcal * 1.05 ? '#e23b4a' : x.d === day ? 'var(--tx)' : '#00a87e'}"></i>${new Date(x.d + 'T12:00:00').toLocaleDateString('uk-UA', { weekday: 'short' })}</div>`).join('')}</div></div>
  <h4><span>${planDay(day) ? ((S.mealPlan.people || []).length > 1 ? 'Спільне меню від ШІ' : 'Меню від ШІ') : 'Меню під твою анкету'}</span>${planDay(day) ? `<button class="chip" onclick="A.aiWeekShow()">Увесь тиждень</button>` : `<button class="chip" onclick="A.recipesAll()">Усі рецепти</button>`}</h4>
  <div class="hs">${menuFor(day).map((r, i) => `<button class="w" style="width:176px" onclick="A.recipe('${r.id}')"><span class="tag n" style="margin:0">${r.meal}</span><div style="font-weight:600;font-size:15px;line-height:1.2;min-height:54px;margin-top:10px">${esc(r.name)}</div><div class="mu" style="margin-top:6px">${r.kcal} ккал · ${r.time} хв</div></button>`).join('')}
    <button class="w ai" style="width:176px" onclick="A.aiRecipe()"><span style="color:${NEON[3]}">${ic('spark', 22)}</span><div style="font-weight:600;font-size:15px;line-height:1.2;min-height:54px;margin-top:10px">Новий рецепт від ШІ</div><div class="mu" style="margin-top:6px">під норму та смаки</div></button></div>
  ${S.mealPlan && planDay(iso()) ? `<div class="mu" style="margin-top:10px">Меню від ШІ діє до ${new Date(addDays(S.mealPlan.from, 6) + 'T12:00:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}.</div>` : ''}
  <button class="cta wide" onclick="A.aiWeek()"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 15)}</span>${S.mealPlan && planDay(iso()) ? 'Скласти нове меню на тиждень' : 'Меню на тиждень від ШІ'}</button>
  <button class="cta sec wide" onclick="A.startSurvey()">Змінити анкету харчування</button>`;
}

A.foodShift = n => { const d = addDays(day, n); if (d <= iso()) { day = d; save(); } };
A.water = n => { S.water[day] = Math.max(0, (S.water[day] || 0) + n); save(); };

// ---- добавление продукта ----
const foodRow = (f, i) => `<button class="li" onclick="A.foodPick(${i})"><span class="grow"><span class="${flagOf(f.tags) ? 'bad' : ''}">${esc(f.name)}</span>${f.mine ? '<span class="tag n">своє</span>' : ''}${allowed(f, S.profile) ? '' : '<span class="tag n">не за анкетою</span>'}<small>${f.kcal} ккал на 100 г · порція ${f.portion} г</small></span>${ic('plus', 18)}</button>`;
function matches(q) { q = q.toLowerCase(); return allFoods().map((f, i) => [f, i]).filter(([f]) => !q || f.name.toLowerCase().includes(q)).sort((a, b) => allowed(b[0], S.profile) - allowed(a[0], S.profile)).slice(0, 40); }
A.foodAdd = meal => {
  pick = { meal }; const recent = [...new Set(S.food.slice(-40).reverse().map(f => f.name))].slice(0, 6);
  sheet(head(meal) + `<input class="inp round" id="fq" placeholder="Знайти продукт або страву" aria-label="Пошук продукту" oninput="A.foodSearch(this.value)">
  ${recent.length ? `<span class="fl">Нещодавнє</span><div class="chips">${recent.map(n => `<button class="chip" onclick="A.foodPickName('${esc(n).replace(/'/g, '')}')">${esc(n)}</button>`).join('')}</div>` : ''}
  <div id="flist" style="margin-top:8px">${matches('').map(([f, i]) => foodRow(f, i)).join('')}</div>
  <button class="cta sec wide" onclick="A.foodCustom()">Свій продукт</button>`);
};
A.foodSearch = q => { const m = matches(q); $('#flist').innerHTML = m.length ? m.map(([f, i]) => foodRow(f, i)).join('') : '<div class="empty">Такого немає в довіднику. Додай свій продукт кнопкою нижче.</div>'; };
A.foodPickName = n => { const i = allFoods().findIndex(f => f.name.replace(/'/g, '') === n); if (i >= 0) A.foodPick(i); };
function gramSheet(title, f, grams, id) {
  sheet(head(esc(title)) + `<div class="mu">${f.kcal} ккал · Б ${f.p} · Ж ${f.f} · В ${f.c} на 100 г</div>
  <label><span class="fl">Скільки грамів</span><input class="inp dis" id="fg" type="number" inputmode="decimal" value="${grams}" style="height:72px;font-size:36px;letter-spacing:-1.5px" oninput="A.foodPreview()"></label>
  <div class="chips" style="margin-top:8px">${[0.5, 1, 1.5, 2].map(k => `<button class="chip" onclick="A.foodPortion(${k})">${k === 1 ? 'Порція' : k + ' порції'}</button>`).join('')}</div>
  <div class="w mt" id="fprev"></div>
  <button class="cta wide" onclick="A.foodSave()">${id ? 'Зберегти' : 'Додати'}</button>${id ? `<button class="cta sec wide" onclick="A.foodDel('${id}')">Видалити запис</button>` : ''}`);
  A.foodPreview();
}
A.foodPick = i => { const f = allFoods()[i]; pick = { ...pick, f, id: null }; gramSheet(f.name, f, f.portion); };
A.foodPortion = k => { $('#fg').value = Math.round(pick.f.portion * k); A.foodPreview(); };
A.foodPreview = () => { const g = fnum('fg') || 0, f = pick.f, k = g / 100; $('#fprev').innerHTML = `<div class="row between"><span class="mu">Вийде</span><b>${num(f.kcal * k)} ккал</b></div><div class="mu" style="margin-top:6px">Б ${Math.round(f.p * k)} · Ж ${Math.round(f.f * k)} · В ${Math.round(f.c * k)} г${flagOf(f.tags) ? ` · <span style="color:#e23b4a">${flagName(flagOf(f.tags))}</span>` : ''}</div>`; };
A.foodSave = () => {
  const g = fnum('fg'); if (!(g > 0)) return; const f = pick.f, k = g / 100, h = new Date().getHours();
  const rec = { date: day, meal: pick.meal, name: f.name, grams: g, kcal: Math.round(f.kcal * k), p: +(f.p * k).toFixed(1), f: +(f.f * k).toFixed(1), c: +(f.c * k).toFixed(1), flag: flagOf(f.tags), tags: f.tags, per: [f.kcal, f.p, f.f, f.c], late: day === iso() && (h >= 23 || h < 4) };
  if (pick.id) Object.assign(S.food.find(x => x.id === pick.id), rec, { updatedAt: new Date().toISOString() }); else S.food.push(stamp(rec));
  closeSheet(); save();
};
A.foodEdit = id => { const e = S.food.find(x => x.id === id); if (!e.per) { A.foodDelAsk(id); return; } pick = { meal: e.meal, id, f: { name: e.name, kcal: e.per[0], p: e.per[1], f: e.per[2], c: e.per[3], portion: e.grams, tags: e.tags || [] } }; gramSheet(e.name, pick.f, e.grams, id); };
A.foodDelAsk = id => { const e = S.food.find(x => x.id === id); sheet(head(esc(e.name)) + `<div class="mu">${num(e.kcal)} ккал · ${e.meal}</div><button class="cta sec wide" onclick="A.foodDel('${id}')">Видалити запис</button>`); };
A.foodDel = id => { S.food = S.food.filter(x => x.id !== id); closeSheet(); save(); };
A.foodCustom = () => sheet(head('Свій продукт') + `<label><span class="fl">Назва</span><input class="inp" id="cn" value="${esc(val('fq'))}"></label>
  <div class="g"><label><span class="fl">Ккал на 100 г</span><input class="inp" id="ck" type="number" inputmode="decimal"></label><label><span class="fl">Порція, г</span><input class="inp" id="cp" type="number" inputmode="decimal" value="100"></label></div>
  <div class="g3"><label><span class="fl">Білки</span><input class="inp" id="cb" type="number" inputmode="decimal" value="0"></label><label><span class="fl">Жири</span><input class="inp" id="cf" type="number" inputmode="decimal" value="0"></label><label><span class="fl">Вуглеводи</span><input class="inp" id="cc" type="number" inputmode="decimal" value="0"></label></div>
  <button class="cta wide" onclick="A.foodCustomSave()">Зберегти й додати</button>`);
A.foodCustomSave = () => { const name = val('cn'), kcal = fnum('ck'); if (!name || !(kcal >= 0)) return; S.myFoods.unshift({ id: uid(), name, kcal, p: fnum('cb') || 0, f: fnum('cf') || 0, c: fnum('cc') || 0, portion: fnum('cp') || 100 }); A.foodPick(0); };

// ---- рецепты ----
const findRecipe = id => planRecipe(id) || allRecipes().find(r => r.id === id) || S.aiRecipes.find(r => r.id === id);
A.recipe = id => { const r = findRecipe(id), share = planRecipe(id) && S.mealPlan.std ? planShare() : 0; sheet(head(esc(r.name)) + `<div class="mu">${r.meal} · ${r.kcal} ккал · білок ${r.p} г · ${r.time} хв${r.ai ? ' · від ШІ' : ''}</div>${share ? `<div class="mu" style="margin-top:4px">Це стандартна порція; твоя — ×${share} (≈ ${Math.round(r.kcal * share)} ккал). Продукти вказано на одну стандартну порцію.</div>` : ''}
  <span class="fl">Продукти</span><div class="w flat">${r.ing.map(i => `<div class="li"><span>${esc(i[0])}</span><span class="r mu" style="font-weight:400">${esc(i[1])}</span></div>`).join('')}</div>
  <span class="fl">Як готувати</span><div class="w flat">${r.steps.map((x, j) => `<div class="li"><span class="dis dim" style="font-size:18px;letter-spacing:0;width:20px">${j + 1}</span><span>${esc(x)}</span></div>`).join('')}</div>
  <button class="cta wide" onclick="A.recipeToShop('${id}')">Продукти до списку покупок</button><button class="cta sec wide" onclick="A.recipeEat('${id}')">Записати в щоденник як з’їдене</button>`); };
A.recipesAll = () => sheet(head('Рецепти під анкету') + `<div>${allRecipes().map(r => `<button class="li" onclick="A.recipe('${r.id}')"><span class="grow">${esc(r.name)}<small>${r.meal} · ${r.kcal} ккал · ${r.time} хв${r.ai ? ' · від ШІ' : ''}</small></span>${ic('right', 18)}</button>`).join('')}</div><button class="cta sec wide ai" onclick="A.aiRecipe()">Новий рецепт від ШІ</button>`);
A.recipeToShop = id => { const r = findRecipe(id); let n = 0; r.ing.forEach(i => { if (!S.shop.some(s => s.name.toLowerCase() === i[0].toLowerCase() && !s.done)) { S.shop.push(stamp({ name: i[0], qty: 1, note: i[1], price: 0, dept: DEPTS[i[2]] || 'Інше', done: false, from: r.name })); n++; } }); S.stats.recipes++; closeSheet(); save(); toast({ icon: ic('cart', 20), top: 'У списку покупок', title: n ? `Додано: ${n}` : 'Усе вже у списку' }); };
A.recipeEat = id => { const r0 = findRecipe(id), k = planRecipe(id) ? planShare() : 1, r = { ...r0, kcal: Math.round(r0.kcal * k), p: Math.round(r0.p * k) }, f = Math.round(r.kcal * 0.3 / 9); S.food.push(stamp({ date: day, meal: r.meal, name: r.name, grams: 0, kcal: r.kcal, p: r.p, f, c: Math.max(0, Math.round((r.kcal - r.p * 4 - f * 9) / 4)), flag: '', tags: r.tags })); closeSheet(); save(); };

// ---- ИИ ----
const aiOff = () => sheet(head('ШІ поки не підключено') + `<p style="font-size:14px;line-height:1.5">Розпізнавання їжі за фото, нові рецепти та розбір дня працюють через Gemini. Щоб увімкнути, потрібен власний безкоштовний ключ і п’ять хвилин налаштування.</p><button class="cta wide" onclick="A.openSettings()">Відкрити налаштування</button>`);
const aiWait = t => sheet(head(t) + `<div class="empty">Думаю… зазвичай це 5–15 секунд.</div>`);
const aiFail = e => sheet(head('Не вийшло') + `<div class="empty">${esc(e.message)}</div>`);
A.aiPhoto = () => { if (!aiReady()) return aiOff(); const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment';
  i.onchange = async () => { if (!i.files[0]) return; aiWait('Дивлюся на тарілку'); try { const r = await ask('photo', { image: await shrink(i.files[0]), persona: persona() }); pending = { meal: MEALS[0], items: r.items || [] }; A.aiPhotoShow(); } catch (e) { aiFail(e); } }; i.click(); };
A.aiPhotoShow = () => sheet(head('На тарілці') + (pending.items.length ? `<div class="mu">Вагу й калорії оцінено на око. Прибери зайве, решту можна виправити після додавання.</div><div class="w flat mt">${pending.items.map((x, i) => `<div class="li"><span class="grow">${esc(x.name)}<small>${x.grams} г · ${x.kcal} ккал</small></span><button class="ib" aria-label="Прибрати" onclick="A.aiPhotoDrop(${i})">${ic('x', 16)}</button></div>`).join('')}</div><span class="fl">Прийом їжі</span>${chips(MEALS.map(m => [m, m]), pending.meal, 'A.aiPhotoMeal(')}<button class="cta wide" onclick="A.aiPhotoSave()">Додати в щоденник</button>` : '<div class="empty">Їжу на фото розпізнати не вдалося. Спробуй зняти ближче й за гарного освітлення.</div>'));
A.aiPhotoDrop = i => { pending.items.splice(i, 1); A.aiPhotoShow(); };
A.aiPhotoMeal = m => { pending.meal = m; A.aiPhotoShow(); };
A.aiPhotoSave = () => { pending.items.forEach(x => { const g = x.grams || 100, per = [x.kcal, x.p, x.f, x.c].map(v => +((v || 0) / g * 100).toFixed(1)); S.food.push(stamp({ date: day, meal: pending.meal, name: x.name, grams: g, kcal: Math.round(x.kcal), p: x.p || 0, f: x.f || 0, c: x.c || 0, flag: ['sugar', 'fast', 'alc'].includes(x.flag) ? x.flag : '', tags: [], per, src: 'photo' })); }); closeSheet(); save(); };
A.aiRecipe = async () => { if (!aiReady()) return aiOff(); aiWait('Вигадую рецепт'); try { const r = await ask('recipe', { persona: persona(), known: allRecipes().map(x => x.name) }); const rec = { id: 'ai' + uid(), ai: true, name: r.name, meal: MEALS.includes(r.meal) ? r.meal : 'Вечеря', kcal: Math.round(r.kcal), p: Math.round(r.p), time: Math.round(r.time), tags: r.tags || [], ing: r.ing || [], steps: r.steps || [] }; S.aiRecipes.unshift(rec); save(); A.recipe(rec.id); } catch (e) { aiFail(e); } };
A.aiAdvice = async () => { if (!aiReady()) return aiOff(); aiWait('Розбираю день'); try { const r = await ask('advice', { persona: persona(), day: foodOn(day).map(f => ({ meal: f.meal, name: f.name, kcal: f.kcal, p: f.p })), total: sumFood(foodOn(day)), week: weekStats(day).list, water: S.water[day] || 0 }); sheet(head('Розбір дня') + `<div style="font-size:14px;line-height:1.55;white-space:pre-line">${esc(r.text)}</div><button class="cta wide" onclick="A.closeSheet()">Зрозуміло</button>`); } catch (e) { aiFail(e); } };

// ---- меню на тиждень від ШІ (сервер: kind 'mealplan') ----
const DAYN = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
A.aiWeek = async () => { if (!aiReady()) return aiOff(); sheet(head('Складаю меню') + `<div class="empty">Добираю страви на 7 днів під твою норму й смаки… це може тривати до хвилини.</div>`);
  try {
    const n = S.profile.meals > 3 ? 4 : 3, r = await ask('mealplan', { user: S.sync.user, persona: persona(), meals: MEALS.slice(0, n), likes: S.food.slice(-40).map(f => f.name) });
    const recipes = (r.recipes || []).filter(x => x && x.id && x.name && Array.isArray(x.ing)).map(x => ({ id: 'mp' + String(x.id).replace(/[^\w]/g, ''), ai: true, name: String(x.name), meal: MEALS.includes(x.meal) ? x.meal : 'Обід', kcal: Math.round(+x.kcal) || 0, p: Math.round(+x.p) || 0, time: Math.round(+x.time) || 20, tags: Array.isArray(x.tags) ? x.tags : [], ing: x.ing.filter(i => Array.isArray(i) && i[0]).map(i => [String(i[0])[0].toUpperCase() + String(i[0]).slice(1), String(i[1] || ''), +i[2] || 8]), steps: Array.isArray(x.steps) ? x.steps.map(String) : [] }));
    const ids = new Set(recipes.map(x => x.id)), days = (r.days || []).slice(0, 7).map(d => (Array.isArray(d) ? d : []).map(id => 'mp' + String(id).replace(/[^\w]/g, '')).filter(id => ids.has(id)));
    if (recipes.length < 3 || days.length < 7 || days.some(d => !d.length)) throw new Error('ШІ повернув неповне меню. Спробуй ще раз.');
    const people = (r.people || []).filter(x => x && x.user && +x.kcal > 0).map(x => ({ user: String(x.user), kcal: +x.kcal }));
    S.mealPlan = { from: iso(), recipes, days, std: +r.std || 0, people }; S.stats.recipes++; save(); A.aiWeekShow();
  } catch (e) { aiFail(e); } };
A.aiWeekShow = () => { const m = S.mealPlan; if (!m) return;
  sheet(head('Меню на тиждень') + `<div class="mu" style="line-height:1.45">${(m.people || []).length > 1 ? `Спільне меню на ${m.people.length}: страви однакові, порції різні. Твоя порція — ×${planShare()} від стандартної (≈ ${num(Math.round(m.std * planShare() / 10) * 10)} ккал на день). ` : ''}Калорії нижче — на одну стандартну порцію. Страви повторюються, щоб не готувати щодня нове.</div>
  ${m.days.map((d, i) => { const date = addDays(m.from, i), list = d.map(planRecipe).filter(Boolean), k = list.reduce((s, x) => s + x.kcal, 0);
    return `<h4><span>${DAYN[(new Date(date + 'T12:00:00').getDay() + 6) % 7]}, ${new Date(date + 'T12:00:00').toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}</span><span>${num(k)} ккал</span></h4><div class="w flat">${list.map(x => `<button class="li" onclick="A.recipe('${x.id}')"><span class="grow">${esc(x.name)}<small>${x.meal} · ${x.kcal} ккал · білок ${x.p} г · ${x.time} хв</small></span>${ic('right', 18)}</button>`).join('')}</div>`; }).join('')}
  <button class="cta wide" onclick="A.closeSheet();A.go('shop');A.shopWeek()">Продукти на тиждень до списку</button>`); };
