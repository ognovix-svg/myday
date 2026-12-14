// Экран «Сегодня», экран «Котики», шторки «Оформление» и «Настройки».
import { S, save, iso, money, num, total, foodOn, sumFood, exportJson, importJson, reset } from '../store.js';
import { A, $, ic, cat, sheet, closeSheet, head, esc, val, chips, sheetOpen, toast } from '../ui.js';
import { ACCENTS, SCHEMES, BG } from '../data.js';
import { targets, tips } from '../nutrition.js';
import { ACH, catColor, lum } from '../achievements.js';
import { acts, planInfo } from './money.js';
import { nextTraining, nextPlanIndex, whenText } from './sport.js';
import { aiReady } from '../ai.js';
import { BUILD } from '../version.js';
import { syncNow, syncReady, state as syncState, onSync } from '../sync.js';

export function renderToday() {
  const t = targets(), e = sumFood(foodOn(iso())).kcal, todo = S.shop.filter(x => !x.done), got = Object.keys(S.got), nt = nextTraining();
  const pi = planInfo();
  const lastId = got.sort((a, b) => S.got[a].localeCompare(S.got[b])).pop(), li = ACH.findIndex(a => a[0] === lastId), la = ACH[li];
  return `<div class="top"><span class="mu">${new Date().toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' })}</span><button class="ib" aria-label="Налаштування" onclick="A.openSettings()">${ic('gear', 20)}</button></div>
  <div class="hero"><div style="font-size:12.5px;opacity:.85">${S.profile.name ? esc(S.profile.name) + ', усього' : 'Усього'} на рахунках</div><div class="dis" style="font-size:54px;margin:12px 0 20px">${money(total())}</div><div class="row between"><button class="cta" onclick="A.openTx('expense')">Записати</button>${pi ? `<span style="font-size:12.5px;text-align:right;opacity:.9">сьогодні можна<br><b style="font-size:17px">${money(Math.round(Math.max(0, pi.daily - pi.today)))}</b></span>` : ''}</div></div>
  ${!syncReady() ? `<button class="w" style="display:block;width:100%;text-align:left;border:1px dashed var(--dim);margin-top:14px" onclick="A.connectOpen()"><div style="font-weight:600;font-size:15px">Підключити спільну таблицю</div><div class="mu" style="margin-top:4px;line-height:1.45">Зараз дані лише на цьому пристрої. Після підключення з’являться твої рахунки й операції, спільний список покупок, а ШІ запрацює.</div></button>` : ''}
  ${acts()}
  <div class="g"><button class="w" onclick="A.go('food')"><div class="mu">Їжа</div><div class="dis" style="font-size:32px;margin:10px 0 4px;letter-spacing:-1.2px">${num(e)}</div><div class="mu">з ${num(t.kcal)} ккал</div><div class="thin"><i style="width:${Math.min(e / t.kcal * 100, 100)}%;background:${e > t.kcal * 1.05 ? '#e23b4a' : '#00a87e'}"></i></div></button>
  <button class="w" onclick="A.go('sport')"><div class="mu">Спорт · ${whenText(nt)}</div><div class="dis" style="font-size:19px;margin:12px 0 8px;letter-spacing:-.6px;white-space:nowrap">Тренування ${'АБВ'[nextPlanIndex()]}</div><div class="mu">${S.workouts.length ? 'виконано: ' + S.workouts.length : 'ще не починали'}</div></button></div>
  <div class="w flat mt">
   <button class="li" onclick="A.go('shop')"><span class="dot" style="background:#ec7e00">${ic('cart', 18)}</span><span class="grow">Покупки<small>${todo.length ? 'Залишилось купити: ' + todo.length : S.shop.length ? 'Усе в кошику' : 'Список порожній'}</small></span><b>${todo.length ? money(todo.reduce((s, x) => s + (x.price || 0) * (x.qty || 1), 0)) : ''}</b></button>
   <button class="li" onclick="A.go('cats')"><span class="dot" style="background:var(--bg)">${la ? cat(catColor(li), la[3], la[4], 26) : ''}</span><span class="grow">${la ? la[1] : 'Котики'}<small>${la ? 'Останній котик' : 'Поки нікого'}</small></span><b class="dim">${got.length}/${ACH.length}</b></button></div>
  <h4><span>Порада дня</span><button class="chip" onclick="A.askOpen()"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 15)}</span>Запитати ШІ</button></h4><div class="w" style="font-size:13.5px;line-height:1.45">${tips()[0]}</div>`;
}

export function renderCats() {
  const got = Object.keys(S.got).length;
  return `<div class="top"><span class="mu">Ачивки</span><button class="ib" aria-label="Оформлення" onclick="A.openLook()">${ic('look', 20)}</button></div>
  <div class="dis h1" style="margin-bottom:0">${got}<span class="dim"> / ${ACH.length}</span></div>
  <div class="seg s"><i style="flex:${got || 0.001};background:var(--tx)"></i><i style="flex:${ACH.length - got || 0.001};background:var(--hl)"></i></div>
  <div class="mg">${ACH.map((a, i) => { const u = S.got[a[0]]; return `<button class="${u ? '' : 'lk'}" onclick="A.ach(${i})"><span>${cat(u ? catColor(i) : '#5c5e60', a[3], a[4], 52, !u)}</span>${u ? a[1] : 'Закрито'}</button>`; }).join('')}</div>`;
}
A.ach = i => { const a = ACH[i], u = S.got[a[0]]; sheet(`<div style="text-align:center;padding-top:6px"><span style="width:150px;height:150px;border-radius:50%;background:var(--bg);display:grid;place-items:center;margin:0 auto">${cat(u ? catColor(i) : '#5c5e60', a[3], a[4], 96, !u)}</span><h3 style="margin:18px 0 8px">${u ? a[1] : 'Секретний котик'}</h3><p class="mu" style="margin-bottom:20px;font-size:14px">${u ? a[2] : 'Як отримати: ' + a[2].toLowerCase()}</p><button class="cta" onclick="A.closeSheet()">Мур</button></div>`); };

// ---- оформление ----
export function applyLook() { const l = S.look, p = $('#app'); p.style.setProperty('--ac', l.ac); p.style.setProperty('--onac', lum(l.ac) > 0.4 ? '#191c1f' : '#fff'); p.dataset.bg = l.bg; document.querySelector('meta[name=theme-color]').content = BG[l.bg]; }
A.setLook = (k, v) => { S.look[k] = v; applyLook(); save(); A.openLook(); };
A.scheme = i => { const s = SCHEMES[i]; S.look = { ac: s[1], bg: s[2], cats: s[3] }; applyLook(); save(); A.openLook(); };
A.openLook = () => { const l = S.look, custom = !ACCENTS.some(a => a[0] === l.ac);
  sheet(head('Оформлення') + `<span class="fl">Готові схеми</span><div class="sch">${SCHEMES.map((s, i) => `<button onclick="A.scheme(${i})"><i style="background:${BG[s[2]]};border-color:${s[1]}"></i>${s[0]}</button>`).join('')}</div>
  <span class="fl">Акцент</span><div class="row" style="flex-wrap:wrap">${ACCENTS.map(a => `<button class="acd" style="background:${a[0]}" aria-label="${a[1]}" aria-pressed="${l.ac === a[0]}" onclick="A.setLook('ac','${a[0]}')"></button>`).join('')}
   <label class="acd" style="background:conic-gradient(#e61e49,#ec7e00,#d6f24a,#00a87e,#007bc2,#8f5bff,#e61e49);display:block" ${custom ? 'aria-pressed="true"' : ''}><input type="color" value="${l.ac}" aria-label="Свій колір акценту" onchange="A.setLook('ac',this.value)"></label></div>
  <div class="mu" style="margin-top:8px">Райдужний кружечок відкриває палітру з будь-яким кольором.</div>
  <span class="fl">Фон</span>${chips([['black', 'Чорний'], ['graphite', 'Графіт'], ['light', 'Світлий']], l.bg, "A.setLook('bg',")}
  <span class="fl">Котики</span>${chips([['multi', 'Різнокольорові'], ['accent', 'У колір акценту']], l.cats, "A.setLook('cats',")}
  <button class="cta wide" onclick="A.closeSheet()">Готово</button>`); };

// ---- настройки ----
A.openSettings = () => sheet(head('Налаштування') + `
  <div class="w flat"><button class="li" onclick="A.closeSheet();A.startSurvey()"><span class="grow">Анкета<small>Зріст, вага, ціль, харчування, тренування</small></span>${ic('right', 18)}</button>
  <button class="li" onclick="A.openLook()"><span class="grow">Оформлення<small>Кольори та фон</small></span>${ic('right', 18)}</button></div>
  <span class="fl">ШІ (Gemini) · ${aiReady() ? 'підключено' : 'не підключено'}</span>
  <input class="inp" id="aiu" placeholder="Адреса сервера: https://script.google.com/…/exec" value="${esc(S.ai.url)}" aria-label="Адреса сервера ШІ">
  <input class="inp" id="ait" style="margin-top:8px" placeholder="Пароль застосунку" value="${esc(S.ai.token)}" aria-label="Пароль застосунку">
  <div class="mu" style="margin-top:8px">Як отримати адресу й пароль, написано у файлі backend/README.md. Ключ Gemini зберігається на сервері, а не в телефоні.</div>
  <span class="fl">Синхронізація з Google Таблицею</span>
  <input class="inp" id="syu" placeholder="Твій логін, наприклад max" value="${esc(S.sync.user)}" autocapitalize="off" aria-label="Логін у таблиці">
  <div class="mu" style="margin-top:8px">Логін — це ти в таблиці. На всіх своїх пристроях вводь однаковий, у другої людини — свій. Покупки спільні; гроші, їжа та тренування особисті.</div>
  <div class="mu" id="syst" style="margin-top:8px">${syncLine()}</div>
  <button class="cta sec wide" onclick="A.aiSave()">Зберегти підключення</button>
  ${syncReady() ? `<button class="cta sec wide" onclick="A.syncNow()">Синхронізувати зараз</button>` : ''}
  <span class="fl">Дані</span><div class="row"><button class="cta sec" style="flex:1" onclick="A.exportData()">Завантажити копію</button><button class="cta sec" style="flex:1" onclick="A.importData()">Відновити з копії</button></div>
  <button class="cta sec wide" style="color:#e23b4a" onclick="A.resetAsk()">Стерти всі дані</button>
  <div class="mu" style="text-align:center;margin-top:14px;font-size:12px">Версія ${BUILD}</div>
  <div class="mu" style="margin-top:14px;text-align:center">Дані зберігаються на цьому пристрої й, якщо підключено таблицю, у Google Таблиці.</div>`);
// Окрема шторка підключення для нового телефона: адреса, пароль, логін → одразу синхронізація
A.connectOpen = () => sheet(head('Підключення') + `<div class="mu" style="line-height:1.5">Введи те саме, що на іншому пристрої: «Налаштування» → розділ ШІ. Логін — свій: на всіх твоїх пристроях однаковий, у другої людини інший.</div>
  <label><span class="fl">Адреса сервера</span><input class="inp" id="aiu" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(S.ai.url)}" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
  <label><span class="fl">Пароль застосунку</span><input class="inp" id="ait" value="${esc(S.ai.token)}" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
  <label><span class="fl">Логін</span><input class="inp" id="syu" placeholder="наприклад max" value="${esc(S.sync.user)}" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
  <div class="mu" id="cst" style="margin-top:10px"></div>
  <button class="cta wide" onclick="A.connectSave()">Підключити</button>`);
A.connectSave = async () => {
  const url = val('aiu').trim(), token = val('ait').trim(), u = val('syu').trim().toLowerCase(), st = $('#cst');
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) { st.textContent = 'Адреса має починатися з https://script.google.com/ і закінчуватися на /exec.'; return; }
  if (!token || !u) { st.textContent = 'Заповни пароль і логін.'; return; }
  S.ai = { url, token }; if (u !== S.sync.user) S.sync = { user: u, last: '', sent: {} }; save();
  st.textContent = 'Підключаюся…';
  const ok = await syncNow();
  if (!ok) { st.textContent = 'Не вийшло: ' + (syncState.error || 'спробуй ще раз за кілька секунд'); return; }
  closeSheet(); toast({ icon: ic('check', 20), top: 'Таблицю підключено', title: 'Дані завантажено' });
  if (!S.profile.onboarded) A.startSurvey(); // новий логін: анкети в таблиці ще немає
};
A.aiSave = () => { S.ai = { url: val('aiu'), token: val('ait') }; const u = val('syu').trim().toLowerCase(); if (u !== S.sync.user) S.sync = { user: u, last: '', sent: {} }; save(); A.openSettings(); toast({ icon: ic('spark', 20), top: 'ШІ', title: aiReady() ? 'Підключення збережено' : 'Підключення прибрано' }); };
A.exportData = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' })); a.download = `myday-${iso()}.json`; a.click(); };
A.importData = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'application/json'; i.onchange = async () => { try { importJson(await i.files[0].text()); applyLook(); closeSheet(); } catch (e) { sheet(head('Не вийшло') + `<div class="empty">${esc(e.message)}</div>`); } }; i.click(); };
A.resetAsk = () => sheet(head('Стерти все?') + `<div class="mu">Рахунки, операції, їжа, покупки, тренування й котики видаляться з цього пристрою. Скасувати це не можна. Спершу можна завантажити копію.</div><button class="cta wide" style="background:#e23b4a;color:#fff" onclick="A.resetDo()">Стерти</button><button class="cta sec wide" onclick="A.openSettings()">Скасувати</button>`);
A.resetDo = () => { reset(); applyLook(); closeSheet(); A.startSurvey(); };
export { sheetOpen };

// ---- синхронізація ----
function syncLine() {
  if (!syncReady()) return 'Не ввімкнено: потрібні адреса сервера, пароль і логін.';
  if (syncState.busy) return 'Обмін із таблицею…';
  if (syncState.error) return 'Помилка: ' + esc(syncState.error);
  return S.sync.last ? 'Останній обмін: ' + new Date(S.sync.last).toLocaleString('uk-UA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : 'Ще не синхронізовано.';
}
onSync(() => { const e = $('#syst'); if (e) e.innerHTML = syncLine(); });
A.syncNow = () => syncNow();
