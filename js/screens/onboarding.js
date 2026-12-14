// Анкета: первый запуск и повторное прохождение из настроек. Пишет в S.profile.
import { S, save, stamp } from '../store.js';
import { A, bus, chips, esc, ic } from '../ui.js';
import { DIETS, AVOID, DAYS } from '../data.js';
import { targets } from '../nutrition.js';

let step = 0, d = null, acc = { card: 'Картка', cardBal: '', cashBal: '' };
export const surveyOpen = () => !!d;
export function startSurvey() { d = JSON.parse(JSON.stringify(S.profile)); step = 0; bus.render(); }

const num = (label, key, unit) => `<label><span class="fl">${label}${unit ? ', ' + unit : ''}</span><input class="inp" type="number" inputmode="decimal" value="${d[key]}" onchange="A.obIn('${key}',this.value)"></label>`;
const STEPS = [
  () => `<div class="dis h1">Давай знайомитись</div><p class="mu">П’ять коротких кроків. За відповідями застосунок порахує норму калорій, складе тренування й підбере меню. Усе можна змінити пізніше.</p>
    <label><span class="fl">Як тебе звати</span><input class="inp" value="${esc(d.name)}" placeholder="Ім’я" onchange="A.obIn('name',this.value,1)"></label>
    <span class="fl">Стать (потрібна для формули калорій)</span>${chips([['f', 'Жіноча'], ['m', 'Чоловіча']], d.sex, "A.obSet('sex',")}
    ${num('Вік', 'age', 'років')}
    ${!S.profile.onboarded ? `<button class="cta sec wide" style="margin-top:18px" onclick="A.obConnect()">Я вже користуюсь MyDay на іншому пристрої</button>` : ''}`,
  () => `<div class="dis h1">Тіло й мета</div><div class="g">${num('Зріст', 'height', 'см')}${num('Вага', 'weight', 'кг')}</div>
    <span class="fl">Мета</span>${chips([['lose', 'Схуднути'], ['keep', 'Тримати форму'], ['gain', 'Набрати масу']], d.goal, "A.obSet('goal',")}
    ${d.goal === 'lose' ? `<span class="fl">Темп</span>${chips([['slow', 'Плавно, −10%'], ['fast', 'Швидше, −20%']], d.pace, "A.obSet('pace',")}` : ''}
    <span class="fl">Звичайний день</span>${chips([['low', 'Сиджу'], ['mid', 'Багато ходжу'], ['high', 'Фізична робота']], d.activity, "A.obSet('activity',")}`,
  () => `<div class="dis h1">Тренування</div>
    <span class="fl">Де тренуєшся</span>${chips([['home', 'Удома без інвентарю'], ['db', 'Удома з гантелями'], ['gym', 'У залі']], d.place, "A.obSet('place',")}
    <span class="fl">Досвід</span>${chips([['new', 'Новачок'], ['mid', 'Тренуюсь іноді'], ['pro', 'Регулярно']], d.level, "A.obSet('level',")}
    <span class="fl">Дні тренувань (типово три на тиждень)</span><div class="days">${DAYS.map((x, i) => `<button class="chip" aria-pressed="${d.days.includes(i)}" onclick="A.obDay(${i})">${x}</button>`).join('')}</div>`,
  () => `<div class="dis h1">Харчування</div>
    <span class="fl">Тип харчування</span>${chips(DIETS, d.diet, "A.obSet('diet',")}
    <span class="fl">Що не їси або не любиш (можна кілька)</span>${chips(AVOID, d.avoid, "A.obToggle('avoid',")}
    <span class="fl">Скільки разів на день їси</span>${chips([['3', 'Тричі'], ['4', 'Тричі й перекус']], String(d.meals), "A.obSet('meals',")}`,
  () => { const t = targets(d); return `<div class="dis h1">Твоя норма</div>
    <div class="hero"><div style="font-size:12.5px;opacity:.85">На день</div><div class="dis" style="font-size:54px;margin:10px 0 6px">${t.kcal.toLocaleString('uk-UA')}</div><div style="font-size:13px">ккал · білки ${t.p} г · жири ${t.f} г · вуглеводи ${t.c} г · вода: ${t.water} скл.</div></div>
    <p class="mu" style="margin-top:10px">Розрахунок за формулою Міффліна — Сан Жеора з поправкою на активність і мету. Це орієнтир, а не медична рекомендація.</p>
    ${S.accounts.length ? '' : `<span class="fl">Гроші: з чого почнемо</span><div class="g"><label><span class="mu">Назва картки</span><input class="inp" value="${esc(acc.card)}" onchange="A.obAcc('card',this.value)"></label><label><span class="mu">Зараз на картці</span><input class="inp" type="number" inputmode="decimal" placeholder="0" value="${acc.cardBal}" onchange="A.obAcc('cardBal',this.value)"></label></div>
    <label><span class="fl">Готівка</span><input class="inp" type="number" inputmode="decimal" placeholder="0" value="${acc.cashBal}" onchange="A.obAcc('cashBal',this.value)"></label>`}
    <label><span class="fl">Знак валюти</span><input class="inp" value="${esc(d.currency)}" maxlength="3" onchange="A.obIn('currency',this.value,1)"></label>`; },
];
export function renderSurvey() {
  return `<div class="top"><span class="mu">Анкета · крок ${step + 1} з ${STEPS.length}</span>${S.profile.onboarded ? `<button class="ib" aria-label="Закрити анкету" onclick="A.obCancel()">${ic('x', 20)}</button>` : ''}</div>
  <div class="step">${STEPS.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>${STEPS[step]()}
  <div class="row" style="margin-top:22px">${step ? `<button class="cta sec" onclick="A.obGo(-1)">Назад</button>` : ''}<button class="cta" style="flex:1" onclick="${step === STEPS.length - 1 ? 'A.obFinish()' : 'A.obGo(1)'}">${step === STEPS.length - 1 ? 'Готово' : 'Далі'}</button></div>`;
}
A.obIn = (k, v, text) => { d[k] = text ? v.trim() : Math.max(1, parseFloat(String(v).replace(',', '.')) || d[k]); if (!text) bus.render(); };
A.obSet = (k, v) => { d[k] = k === 'meals' ? +v : v; bus.render(); };
A.obToggle = (k, v) => { d[k] = d[k].includes(v) ? d[k].filter(x => x !== v) : [...d[k], v]; bus.render(); };
A.obDay = i => { d.days = d.days.includes(i) ? d.days.filter(x => x !== i) : [...d.days, i].sort(); bus.render(); };
A.obAcc = (k, v) => { acc[k] = v; };
A.obGo = n => { step += n; bus.render(); document.querySelector('#screen').scrollTop = 0; };
A.obCancel = () => { d = null; bus.render(); };
// Другий пристрій: замість анкети — підключення до таблиці; профіль приїде звідти (A.connectSave)
A.obConnect = () => { d = null; bus.render(); A.connectOpen(); };
A.obFinish = () => {
  if (!S.accounts.length) {
    S.accounts.push(stamp({ name: acc.card.trim() || 'Картка', kind: 'card', opening: parseFloat(acc.cardBal) || 0 }));
    S.accounts.push(stamp({ name: 'Готівка', kind: 'cash', opening: parseFloat(acc.cashBal) || 0 }));
  }
  S.profile = { ...d, currency: d.currency || '₴', onboarded: true }; d = null; save();
};
