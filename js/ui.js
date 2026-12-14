// Общие помощники интерфейса: иконки, котик, шторка, уведомление.
// Все обработчики кликов живут в объекте A (window.A), чтобы разметка могла писать onclick="A.имя()".
export const $ = s => document.querySelector(s);
export const A = (window.A = {});
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const P = { home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>', wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M16 13h2M3 9h15"/>', sport: '<path d="M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12"/>', cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11.5l2-8H6.2"/>', food: '<path d="M12 7c-2-2-7-1.5-7 4 0 4 3 9 5 9 1 0 1.5-.5 2-.5s1 .5 2 .5c2 0 5-5 5-9 0-5.5-5-6-7-4z"/><path d="M12 7c0-2 1-4 3-4"/>', cat: '<path d="M5 11 4 4l5 3q3-1 6 0l5-3-1 7q2 4-1 7t-6 3-6-3-1-7z"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', check: '<path d="M5 12.5 10 17 19 7"/>', play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>', cup: '<path d="M4 8h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 10h2a2 2 0 0 1 0 4h-2"/>', bus: '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M7 21v-4M17 21v-4"/>', heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>', film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16"/>', look: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>', dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', spark: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>' };
export const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

// Неоновый котик-медаль
const HEAD = 'M18 46 14 14q0-5 5-2l21 12q10-3 20 0l21-12q5-3 5 2l-4 32q6 16-4 30-12 14-28 14t-28-14q-10-14-4-30z';
const ACC = { crown: 'M32 22l5-15 13 11 13-11 5 15z', chef: 'M30 26q-11-2-9-11t13-6q5-8 16-8t16 8q11-3 13 6t-9 11z', band: 'M17 40q33-12 66 0l-1 8q-32-11-64 0z', bow: 'M50 18 35 9v18zM50 18l15-9v18z', leaf: 'M68 90q0-17 22-19 0 19-22 19z', coin: 'M68 82a12 12 0 1 0 24 0 12 12 0 1 0-24 0', cup: 'M68 72h20v9a10 10 0 0 1-20 0zM88 75h5v7h-5', glasses: 'M25 54a10 10 0 1 0 20 0 10 10 0 1 0-20 0M55 54a10 10 0 1 0 20 0 10 10 0 1 0-20 0M45 54h10', zzz: 'M76 4h12L76 16h12', cake: 'M66 78h26v14H66zM66 84q6 5 13 0t13 0M79 78v-8', dumb: 'M64 84h28M68 76v16M88 76v16', star: 'M80 2l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z', brush: 'M70 70l18-18 6 6-18 18zM70 70q-8 2-8 12 10 0 14-6', drop: 'M80 66s9 9 9 15a9 9 0 0 1-18 0c0-6 9-15 9-15z', list: 'M68 72h22M68 80h22M68 88h14' };
export function cat(color, mood, acc, size, locked) {
  const S = `fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
  if (locked) return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="${HEAD}" ${S} stroke-dasharray="3 7"/><path d="M44 52q0-8 7-8t7 7q0 5-7 8v4M51 72v1" ${S}/></svg>`;
  const eyes = { happy: `<path d="M29 56q6-8 12 0M59 56q6-8 12 0" ${S}/>`, open: `<circle cx="35" cy="54" r="4" fill="${color}"/><circle cx="65" cy="54" r="4" fill="${color}"/>`, sleepy: `<path d="M29 55h12M59 55h12" ${S}/>`, wow: `<circle cx="35" cy="54" r="6" ${S}/><circle cx="65" cy="54" r="6" ${S}/>`, wink: `<path d="M29 56q6-8 12 0" ${S}/><circle cx="65" cy="54" r="4" fill="${color}"/>` }[mood];
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="${HEAD}" ${S}/>${eyes}<path d="M47 63h6l-3 4z" fill="${color}"/><path d="M50 67q-1 6-8 4M50 67q1 6 8 4" ${S}/>${ACC[acc] ? `<path d="${ACC[acc]}" ${S} stroke-width="3.4"/>` : ''}</svg>`;
}

export function sheet(html) { $('#sheet').innerHTML = html; $('#wrap').classList.add('open'); $('#sheet').scrollTop = 0; }
export function closeSheet() { $('#wrap').classList.remove('open'); $('#sheet').innerHTML = ''; }
A.closeSheet = closeSheet;
export const sheetOpen = () => $('#wrap').classList.contains('open');
export const head = t => `<div class="sh"><h3>${t}</h3><button class="ib" aria-label="Закрити" onclick="A.closeSheet()">${ic('x', 20)}</button></div>`;

let queue = [], busy = false;
// Показывает уведомления по очереди: {icon: html, top: 'строка', title: 'строка'}
export function toast(t) { queue.push(t); if (queue.length > 2) queue = queue.slice(-2); if (!busy) next(); }
function next() {
  const t = queue.shift(), el = $('#toast'); if (!t) { busy = false; return; } busy = true;
  el.innerHTML = `<span class="c">${t.icon || ''}</span><div>${t.top || ''}<b>${t.title}</b></div>`; el.classList.add('show');
  setTimeout(() => { el.classList.remove('show'); setTimeout(next, 450); }, 2600);
}
export const val = id => ($('#' + id) ? $('#' + id).value.trim() : '');
export const fnum = id => parseFloat(val(id).replace(',', '.'));

// Перерисовка экрана: main.js подставляет сюда свою функцию
export const bus = { render() {} };
// Ряд чипов: opts = [[ключ, подпись]], cur — выбранный ключ или массив ключей, call — имя действия с первым аргументом
export const chips = (opts, cur, call) => `<div class="chips">${opts.map(([k, l]) => `<button class="chip" aria-pressed="${Array.isArray(cur) ? cur.includes(k) : cur === k}" onclick="${call}'${k}')">${l}</button>`).join('')}</div>`;

// Шкала-котик для копилок: голова заполняется «жидкостью» с волной, настроение растёт вместе с суммой
let gid = 0;
export function catGauge(color, pct, size) {
  const id = 'g' + (gid++), p = Math.max(0, Math.min(1, pct)), y = 92 - p * 84;
  const S = `fill="none" stroke="var(--tx)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"`;
  const eyes = p >= 1 ? `<circle cx="35" cy="54" r="6" ${S}/><circle cx="65" cy="54" r="6" ${S}/>` : p >= 0.6 ? `<path d="M29 56q6-8 12 0M59 56q6-8 12 0" ${S}/>` : p >= 0.25 ? `<circle cx="35" cy="54" r="4" fill="var(--tx)"/><circle cx="65" cy="54" r="4" fill="var(--tx)"/>` : `<path d="M29 55h12M59 55h12" ${S}/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="Заповнено ${Math.round(p * 100)}%"><defs><clipPath id="${id}"><path d="${HEAD}"/></clipPath></defs>
  <g clip-path="url(#${id})"><rect width="100" height="100" fill="${color}" opacity=".14"/>
  <g transform="translate(0 ${y})"><path d="M-100 0q12.500-7 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V110H-100z" fill="${color}" opacity=".55"><animateTransform attributeName="transform" type="translate" from="0 0" to="50 0" dur="2.6s" repeatCount="indefinite"/></path>
  <path d="M-100 3q12.500 7 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0V110H-100z" fill="${color}"><animateTransform attributeName="transform" type="translate" from="50 0" to="0 0" dur="3.4s" repeatCount="indefinite"/></path></g></g>
  <path d="${HEAD}" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round"/>${eyes}<path d="M47 63h6l-3 4z" fill="var(--tx)"/><path d="M50 67q-1 6-8 4M50 67q1 6 8 4" ${S}/>
  ${p >= 1 ? `<path d="${ACC.crown}" fill="${color}" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>` : ''}</svg>`;
}
