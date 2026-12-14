// Імпорт банківської виписки (ПУМБ, ПриватБанк, будь-який інший): файл → сервер ШІ → список операцій → перегляд → S.tx.
// Формати: PDF, CSV/TXT, XLSX, фото або знімок екрана. Старий .xls не читається.
// Сервер: backend/Code.gs, kind 'bank' → {items:[[дата РРРР-ММ-ДД, сума, 'e'|'i'|'t', опис, категорія]]}; 't' — переказ між своїми рахунками.
import { S, save, stamp, wallets, money } from './store.js';
import { A, ic, sheet, closeSheet, head, esc, val, toast } from './ui.js';
import { CATS, catBy } from './data.js';
import { aiReady, ask } from './ai.js';

const MAX_FILE = 6e6, MAX_TEXT = 60000;
let rows = [], acc = '';

A.bankOpen = () => {
  if (!aiReady()) return sheet(head('Потрібен ШІ') + `<p style="font-size:14px;line-height:1.5">Виписку розбирає ШІ, тому спершу введи адресу сервера й пароль у налаштуваннях.</p><button class="cta wide" onclick="A.openSettings()">Відкрити налаштування</button>`);
  sheet(head('Імпорт виписки') + `<div class="mu" style="line-height:1.5">Завантаж виписку з застосунку банку: PDF, Excel (XLSX), CSV або знімок екрана з операціями. ПУМБ: «Виписка» на картці. Приват24: «Виписки» → зберегти файл.</div>
  <label>На який рахунок</label><select class="inp" id="bka">${wallets().map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select>
  <label>Файл виписки</label><input class="inp" type="file" id="bkf" accept=".pdf,.csv,.txt,.xlsx,image/*" style="padding:11px 14px;height:auto">
  <div class="mu" style="line-height:1.45;margin-top:10px">Файл надсилається на твій сервер і в Gemini для розбору; у застосунку й таблиці зберігаються лише операції, які ти підтвердиш.</div>
  <button class="cta wide" onclick="A.bankRead()">Розібрати</button>`);
};

const b64 = buf => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const decode = buf => { const t = new TextDecoder('utf-8').decode(buf); return t.includes('�') ? new TextDecoder('windows-1251').decode(buf) : t; };

// XLSX — це zip із XML. Дістаємо спільні рядки та перший аркуш без сторонніх бібліотек.
async function unzip(buf, want) {
  const d = new DataView(buf), u = new Uint8Array(buf), out = {};
  let e = buf.byteLength - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Файл не схожий на XLSX');
  let p = d.getUint32(e + 16, true); const n = d.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    const method = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), off = d.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!want(name)) continue;
    const start = off + 30 + d.getUint16(off + 26, true) + d.getUint16(off + 28, true), raw = u.subarray(start, start + size);
    out[name] = method === 0 ? new TextDecoder().decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  return out;
}
async function xlsxText(buf) {
  const f = await unzip(buf, n => n === 'xl/sharedStrings.xml' || n === 'xl/styles.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const shared = f['xl/sharedStrings.xml'] ? [...xml(f['xl/sharedStrings.xml']).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join('')) : [];
  // Дати в Excel — числа (дні від 1899-12-30); які клітинки є датами, видно лише зі стилю. Переводимо самі, ШІ тут помиляється.
  let isDate = [];
  if (f['xl/styles.xml']) { const st = xml(f['xl/styles.xml']), custom = {};
    [...st.getElementsByTagName('numFmt')].forEach(n => custom[n.getAttribute('numFmtId')] = n.getAttribute('formatCode') || '');
    const xfs = st.getElementsByTagName('cellXfs')[0];
    isDate = xfs ? [...xfs.getElementsByTagName('xf')].map(x => { const id = +x.getAttribute('numFmtId'), c = custom[id]; return (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (!!c && /[dmyhs]/i.test(c.replace(/"[^"]*"|\[[^\]]*\]/g, ''))); }) : []; }
  const serial = v => { const n = +v; if (!(n > 20000 && n < 80000)) return v; const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n * 86400) * 1000); return d.toISOString().slice(0, n % 1 ? 16 : 10).replace('T', ' '); };
  const sheetName = Object.keys(f).filter(n => n.includes('worksheets')).sort()[0]; if (!sheetName) throw new Error('У файлі немає аркушів');
  return [...xml(f[sheetName]).getElementsByTagName('row')].map(r => [...r.getElementsByTagName('c')].map(c => {
    const v = c.getElementsByTagName('v')[0], t = c.getAttribute('t');
    if (t === 's') return shared[+v?.textContent] || ''; if (t === 'inlineStr') return [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
    return v ? (isDate[+c.getAttribute('s')] ? serial(v.textContent) : v.textContent) : '';
  }).join('\t')).filter(l => l.trim()).join('\n');
}

A.bankRead = async () => {
  const f = document.getElementById('bkf').files[0]; acc = val('bka'); if (!f) return;
  const name = f.name.toLowerCase();
  sheet(head('Розбираю виписку') + `<div class="empty">Читаю операції… це може тривати до хвилини.</div>`);
  try {
    if (name.endsWith('.xls')) throw new Error('Старий формат .xls не підтримується. Збережи виписку як PDF, XLSX або CSV.');
    if (f.size > MAX_FILE) throw new Error('Файл завеликий. Візьми виписку за коротший період.');
    const buf = await f.arrayBuffer(); let payload;
    if (name.endsWith('.xlsx')) payload = { text: (await xlsxText(buf)).slice(0, MAX_TEXT) };
    else if (name.endsWith('.pdf') || f.type === 'application/pdf') payload = { file: b64(buf), mime: 'application/pdf' };
    else if (f.type.startsWith('image/')) payload = { file: b64(buf), mime: f.type };
    else payload = { text: decode(buf).slice(0, MAX_TEXT) };
    const r = await ask('bank', payload), known = new Set(S.tx.filter(t => t.account === acc).map(t => t.date + '|' + t.type + '|' + t.amount));
    rows = (r.items || []).filter(i => Array.isArray(i) && /^\d{4}-\d\d-\d\d$/.test(i[0]) && +i[1] > 0).slice(0, 300).map(i => {
      const type = i[2] === 'i' ? 'income' : 'expense', c = CATS.find(x => x.id === i[4] && !!x.income === (type === 'income'));
      const row = { date: i[0], amount: Math.round(+i[1] * 100) / 100, type, transfer: i[2] === 't', note: String(i[3] || '').slice(0, 80), category: c ? c.id : type === 'income' ? 'extra' : 'other' };
      row.dup = known.has(row.date + '|' + row.type + '|' + row.amount); row.on = !row.dup && !row.transfer; return row;
    }).sort((a, b) => b.date.localeCompare(a.date));
    A.bankShow();
  } catch (e) { sheet(head('Не вийшло') + `<div class="empty">${esc(e.message)}</div><button class="cta wide" onclick="A.bankOpen()">Спробувати ще раз</button>`); }
};
A.bankShow = () => { const on = rows.filter(r => r.on);
  sheet(head('Знайдено операцій: ' + rows.length) + (rows.length ? `<div class="mu" style="line-height:1.45">Перевір список. Уже внесені операції та перекази між своїми рахунками вимкнено. Категорію можна змінити пізніше.</div>
  <div class="w flat mt" style="max-height:46vh;overflow:auto">${rows.map((r, i) => `<div class="li"><button class="ck" role="checkbox" aria-checked="${r.on}" aria-label="${esc(r.note)}" onclick="A.bankToggle(${i})">${r.on ? ic('check', 15) : ''}</button><span class="grow ${r.on ? '' : 'dim'}">${esc(r.note || catBy(r.category).name)}<small>${r.date.slice(8)}.${r.date.slice(5, 7)} · ${r.dup ? 'вже є' : r.transfer ? 'переказ' : catBy(r.category).name}</small></span><b style="white-space:nowrap">${r.type === 'income' ? '+' : '−'}${money(r.amount)}</b></div>`).join('')}</div>
  <button class="cta wide" ${on.length ? '' : 'disabled style="opacity:.5"'} onclick="A.bankAdd()">Додати ${on.length}</button>` : '<div class="empty">Операцій у файлі не знайшлося. Спробуй інший формат виписки.</div>')); };
A.bankToggle = i => { rows[i].on = !rows[i].on; const s = document.querySelector('#sheet .w'), y = s ? s.scrollTop : 0; A.bankShow(); const n = document.querySelector('#sheet .w'); if (n) n.scrollTop = y; };
A.bankAdd = () => { const add = rows.filter(r => r.on); add.forEach(r => S.tx.push(stamp({ date: r.date, type: r.type, amount: r.amount, category: r.category, account: acc, note: r.note })));
  rows = []; closeSheet(); save(); toast({ icon: ic('check', 20), top: 'Виписку імпортовано', title: 'Додано операцій: ' + add.length }); };
