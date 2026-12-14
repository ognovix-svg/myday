// Раздел «Спорт»: план из анкеты (plansFor), отметка выполнения, видео YouTube по ссылке.
import { S, save, stamp, iso, addDays, weekStart } from '../store.js';
import { A, bus, ic, sheet, head, esc, val, $ } from '../ui.js';
import { plansFor, DAYS, NEON } from '../data.js';
import { isTrainingDay } from '../nutrition.js';

let sel = null; // выбранная вручную тренировка: 0..2
export const nextPlanIndex = () => S.workouts.length % 3;
export function nextTraining() {
  for (let i = 0; i < 7; i++) { const d = addDays(iso(), i); if (isTrainingDay(d) && !(i === 0 && S.workouts.some(w => w.date === d))) return { d, i }; }
  return null;
}
export const whenText = n => !n ? 'дні не вибрано' : n.i === 0 ? 'сьогодні' : n.i === 1 ? 'завтра' : new Date(n.d + 'T12:00:00').toLocaleDateString('uk-UA', { weekday: 'long' });

export function renderSport() {
  const p = S.profile, plans = plansFor(p), idx = sel ?? nextPlanIndex(), plan = plans[idx], nt = nextTraining(), ws = weekStart();
  const doneToday = S.workouts.some(w => w.date === iso()), last30 = S.workouts.filter(w => w.date >= addDays(iso(), -30)).length;
  return `<div class="top"><span class="mu">Спорт · ${p.days.length} на тиждень</span></div>
  <div class="dis h1">Тренування ${plan.letter}</div>
  <div class="mu">${idx === nextPlanIndex() ? 'найближче: ' + whenText(nt) : 'перегляд'} · близько ${plan.minutes} хв · відпочинок ${plan.rest} с</div>
  <div class="chips" style="margin-top:12px">${plans.map((x, i) => `<button class="chip" aria-pressed="${i === idx}" onclick="A.planSel(${i})">Тренування ${x.letter}</button>`).join('')}</div>
  <div class="w flat mt">${plan.ex.map((e, i) => `<button class="li" onclick="A.ex('${e.id}',${i})"><span class="dot" style="background:${NEON[i % 6]}">${ic('play', 16)}</span><span class="grow">${e.name}<small>${e.sets}${S.videos[e.id] || e.yt ? ' · є відео' : ' · техніка й відео'}</small></span>${ic('right', 18)}</button>`).join('')}</div>
  <button class="cta wide" ${doneToday ? 'disabled style="opacity:.5"' : ''} onclick="A.workoutDone(${idx})">${doneToday ? 'Сьогодні вже позначено' : 'Тренування виконано'}</button>
  <button class="cta sec wide" onclick="A.coach('sport')"><span style="display:inline-flex;vertical-align:-3px;margin-right:6px">${ic('spark', 15)}</span>Порада тренера від ШІ</button>
  <h4>Цей тиждень</h4><div class="w"><div class="days">${DAYS.map((d, i) => { const date = addDays(ws, i), done = S.workouts.some(w => w.date === date); return `<div style="text-align:center;font-size:12px;color:var(--mu)"><span class="dot" style="margin:0 auto 6px;background:${done ? '#00a87e' : p.days.includes(i) ? 'var(--hl)' : 'none'};color:${done ? '#fff' : 'var(--tx)'};${date === iso() ? 'outline:2px solid var(--tx);outline-offset:2px' : ''}">${done ? ic('check', 16) : ''}</span>${d}</div>`; }).join('')}</div>
   <div class="mu" style="margin-top:12px">За 30 днів: ${last30} · усього: ${S.workouts.length}</div></div>
  <h4>Мої параметри</h4><div class="w"><div style="font-size:14px;line-height:1.5">${p.height} см · ${p.weight} кг · ${{ lose: 'схуднути', keep: 'тримати форму', gain: 'набрати масу' }[p.goal]}<br>${{ home: 'Вдома без інвентарю', db: 'Вдома з гантелями', gym: 'У залі' }[p.place]} · ${{ new: 'новачок', mid: 'середній рівень', pro: 'досвідчений рівень' }[p.level]}</div><button class="cta sec sm" style="margin-top:12px;background:var(--bg)" onclick="A.startSurvey()">Змінити анкету</button></div>`;
}
A.planSel = i => { sel = i; bus.render(); };
A.workoutDone = i => { if (S.workouts.some(w => w.date === iso())) return; S.workouts.push(stamp({ date: iso(), plan: 'АБВ'[i] })); sel = null; save(); };
const ytId = u => { const m = String(u).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : /^[\w-]{11}$/.test(u) ? u : null; };
A.ex = (id, i) => {
  const plan = plansFor(S.profile).flatMap(p => p.ex).find(e => e.id === id), own = S.videos[id], v = own || plan.yt;
  sheet(head(plan.name) + `<div class="video">${v ? `<iframe src="https://www.youtube-nocookie.com/embed/${v}?rel=0&playsinline=1" title="Відео: ${plan.name}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>` : `<div><span class="dot" style="background:${NEON[i % 6]};margin:0 auto 10px;width:52px;height:52px">${ic('play', 22)}</span>Встав посилання на ролик з YouTube,<br>і він гратиме тут</div>`}</div>
  <form class="row" style="margin-top:10px" onsubmit="A.exVideo(event,'${id}',${i})"><input class="inp" id="vu" placeholder="${own ? 'Замінити своє відео' : 'Своє відео: https://youtu.be/…'}" aria-label="Посилання на YouTube"><button class="cta">Готово</button></form>
  <a class="mu" style="display:inline-block;margin:12px 4px" href="https://www.youtube.com/results?search_query=${encodeURIComponent(plan.name + ' техніка виконання')}" target="_blank" rel="noopener">Знайти ролик на YouTube</a>
  <div class="w flat">${plan.tips.map((t, j) => `<div class="li"><span class="dis dim" style="font-size:18px;letter-spacing:0;width:20px">${j + 1}</span><span>${esc(t)}</span></div>`).join('')}</div><div class="mu" style="margin:10px 4px 0">${plan.sets}</div>`);
};
A.exVideo = (e, id, i) => { e.preventDefault(); const v = ytId(val('vu')); if (!v) { $('#vu').style.borderColor = '#e23b4a'; return; } S.videos[id] = v; save(); A.ex(id, i); };
