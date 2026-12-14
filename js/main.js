// Точка входа: вкладки, перерисовка, проверка ачивок после каждого сохранения.
import { S, save, onChange } from './store.js';
import { A, $, ic, bus, sheetOpen } from './ui.js';
import { BUILD } from './version.js';
import { checkAchievements } from './achievements.js';
import { renderToday, renderCats, applyLook } from './screens/home.js';
import { renderMoney } from './screens/money.js';
import { renderSport } from './screens/sport.js';
import { renderShop } from './screens/shop.js';
import { renderFood } from './screens/food.js';
import { renderSurvey, surveyOpen, startSurvey } from './screens/onboarding.js';
import { startSync, setLive } from './sync.js';
import './coach.js';
import './bank.js';

const TABS = [['today', 'Сьогодні', 'home', renderToday], ['money', 'Гроші', 'wallet', renderMoney], ['sport', 'Спорт', 'sport', renderSport], ['shop', 'Покупки', 'cart', renderShop], ['food', 'Їжа', 'food', renderFood], ['cats', 'Котики', 'cat', renderCats]];
let tab = 'today';

function render() {
  const survey = surveyOpen();
  $('#nav').style.display = survey ? 'none' : '';
  const keep = document.activeElement && document.activeElement.id === 'ni'; // поле быстрого добавления в покупках
  $('#screen').innerHTML = survey ? renderSurvey() : TABS.find(t => t[0] === tab)[3]();
  if (keep && $('#ni')) $('#ni').focus();
  $('#nav').innerHTML = TABS.map(([k, l, i]) => `<button aria-label="${l}" ${tab === k ? 'aria-current="page"' : ''} onclick="A.go('${k}')">${ic(i, 24)}</button>`).join('');
}
bus.render = render;
A.go = t => { tab = t; setLive(t === 'shop'); render(); $('#screen').scrollTop = 0; };
A.startSurvey = () => startSurvey();

let checking = false;
onChange(() => { if (!checking) { checking = true; if (checkAchievements()) save(); checking = false; } applyLook(); render(); });
$('#wrap').addEventListener('click', e => { if (e.target.id === 'wrap') A.closeSheet(); });

applyLook();
if (!S.profile.onboarded) startSurvey(); else { render(); save(); }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
// Оновлення: телефон (особливо iPhone з іконки на екрані) тримає сторінку відкритою днями й не перезавантажує її.
// Кожна публікація (publish.sh) міняє BUILD і version.txt; якщо на сайті вже інша версія — перезавантажуємось,
// коли застосунок знову відкрили і ніщо не редагується (шторка закрита).
const update = () => fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(v => { v = v.trim();
  if (!/^\d{4}-/.test(v) || v === BUILD || sheetOpen() || sessionStorage.getItem('myday.reload') === v) return;
  sessionStorage.setItem('myday.reload', v); location.reload(); }).catch(() => {});
if (location.protocol === 'https:') { update(); document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); }); }
startSync();
