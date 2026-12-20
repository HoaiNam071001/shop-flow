const $ = (id) => document.getElementById(id);
const BASE_URL = 'order.cuahang.vn/t/';
const MAX_PRINT = 100;
const TOAST_DURATION = 2600;
const ZONES = ['Tầng 1', 'Tầng 2', 'Sân vườn'];
/* enum hệ thống */
const PAPERS = [
  ['a4-6', 'A4, 6 thẻ mỗi trang (2 × 3)', 2, 6],
  ['a4-12', 'A4, 12 thẻ mỗi trang (3 × 4)', 3, 12],
  ['tent', 'Thẻ để bàn A6, 1 thẻ mỗi trang', 1, 1],
];
const makeTables = (count) => Array.from({ length: count }, (_, i) => ({
  code: `${['T1', 'T2', 'SV'][i % 3]}-${String(Math.floor(i / 3) + 1).padStart(2, '0')}`,
  zone: i % 3, token: i % 7 === 3 ? '' : (i * 2654435761 >>> 0).toString(36),
}));
const ROLES = {
  owner: { name: 'Chủ cửa hàng', can: true },
  manager: { name: 'Quản lý Nguyễn Văn Bình', can: true, note: 'Bạn là quản lý CN Trung tâm nên in được QR của chi nhánh này.' },
  other: { name: 'Quản lý Trần Thị Hoa', can: false, note: 'Bạn quản lý chi nhánh khác nên không in được QR của CN Trung tâm.' },
  cashier: { name: 'Thu ngân Lê Minh', can: false, note: 'Cần quyền quản lý chi nhánh (branch.manage) để tạo và in QR bàn. Thu ngân chỉ xem được sơ đồ bàn.' },
};
let role = 'owner';
let preview = 'ok';
let tables = makeTables(14);
let selected = new Set();
let pending = null;
let timer;
const show = (id, on) => { $(id).hidden = !on; };
function toast(text) {
  clearTimeout(timer);
  $('toast').textContent = text;
  $('toast').classList.add('show');
  timer = setTimeout(() => $('toast').classList.remove('show'), TOAST_DURATION);
}
function fill(id, options, value) {
  const select = $(id);
  select.replaceChildren(...options.map(([key, title]) => new Option(title, key)));
  if (value !== undefined) { select.value = value; }
  if (select.sync) { select.sync(); } else { enhanceSelect(select); }
}
function qr(seed) {
  const n = 25;
  let h = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const finder = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  const ring = (x, y) => { const [fx, fy] = [[0, 0], [n - 7, 0], [0, n - 7]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7); const dx = x - fx; const dy = y - fy; return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx > 1 && dx < 5 && dy > 1 && dy < 5); };
  let cells = '';
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      h = (Math.imul(h, 1103515245) + 12345) >>> 0;
      const on = finder(x, y) ? ring(x, y) : (h >> 16) % 2 === 0;
      if (on) { cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
    }
  }
  return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="Mã QR minh họa" fill="currentColor">${cells}</svg>`;
}
const visible = () => {
  const zone = $('zone').value;
  const query = $('search').value.trim().toLowerCase();
  return tables.filter((t) => (zone === 'all' || String(t.zone) === zone) && t.code.toLowerCase().includes(query));
};
function drawRows() {
  const rows = visible();
  $('rows').replaceChildren(...rows.map((t) => {
    const row = document.createElement('tr');
    const has = Boolean(t.token);
    row.innerHTML = `<td><input type="checkbox" aria-label="Chọn bàn ${t.code}" ${selected.has(t.code) ? 'checked' : ''}></td>
      <th scope="row">${t.code}</th><td>${ZONES[t.zone]}</td>
      <td><span class="badge ${has ? 'has' : 'none'}">${has ? 'Đã có mã' : 'Chưa có mã'}</span>${has ? `<small class="hint sub">…${t.token.slice(-4)}</small>` : ''}</td>
      <td><button type="button" class="btn sm secondary">${has ? 'Tạo lại mã' : 'Tạo mã'}</button></td>`;
    row.querySelector('input').onchange = (e) => { e.target.checked ? selected.add(t.code) : selected.delete(t.code); update(); };
    row.querySelector('button').onclick = () => (has ? ask(t) : issue(t));
    return row;
  }));
  $('all').checked = rows.length > 0 && rows.every((t) => selected.has(t.code));
}
function issue(t) {
  t.token = (Date.now() % 1e9).toString(36);
  toast(`Đã tạo mã QR cho bàn ${t.code}.`);
  update();
}
function ask(t) {
  pending = t;
  $('confirm-title').textContent = `Tạo lại mã QR bàn ${t.code}?`;
  $('confirm-text').textContent = 'QR đã in cho bàn này sẽ không dùng được nữa. Khách đang gọi món ở bàn phải quét lại mã mới. Cần in lại thẻ.';
  $('confirm').showModal();
}
function sheet() {
  const [, , cols, per] = PAPERS.find((p) => p[0] === $('paper').value);
  const chosen = tables.filter((t) => selected.has(t.code));
  const sheetEl = $('sheet');
  sheetEl.className = `sheet${cols === 1 ? ' tent' : ''}`;
  sheetEl.style.setProperty('--cols', cols);
  const first = chosen.slice(0, per);
  sheetEl.replaceChildren(...first.map((t) => {
    const card = document.createElement('div');
    card.className = 'qr-card';
    card.innerHTML = `${$('logo').checked ? '<span class="mark" aria-hidden="true">S</span>' : ''}<b></b>${qr(t.code + t.token)}<small class="line"></small>${$('code').checked ? '<span class="code"></span>' : ''}<small class="wf"></small>`;
    card.querySelector('b').textContent = $('title').value;
    card.querySelector('.line').textContent = $('line').value;
    if ($('code').checked) { card.querySelector('.code').textContent = t.code; }
    card.querySelector('.wf').textContent = $('wifi').value ? `Wi-Fi: ${$('wifi').value}` : '';
    return card;
  }));
  if (!chosen.length) {
    const hint = document.createElement('p');
    hint.className = 'sheet-page';
    hint.textContent = 'Chọn bàn để xem trước.';
    sheetEl.append(hint);
  }
  const pages = Math.ceil(chosen.length / per);
  $('sheet-count').textContent = chosen.length ? `${chosen.length} thẻ, ${pages} trang. Đang xem trang 1.` : '';
}
function update() {
  const over = selected.size > MAX_PRINT;
  const missing = tables.filter((t) => selected.has(t.code) && !t.token).length;
  $('pick-count').textContent = `Đã chọn ${selected.size} / ${tables.length} bàn`;
  show('limit', over || missing > 0);
  $('limit').textContent = over ? `Mỗi lần chỉ in tối đa ${MAX_PRINT} bàn. Bỏ bớt ${selected.size - MAX_PRINT} bàn.` : `${missing} bàn đã chọn chưa có mã QR. Bấm Tạo mã ở bàn đó trước khi in.`;
  const blocked = over || missing > 0 || selected.size === 0;
  $('print').disabled = blocked || !ROLES[role].can;
  $('pdf').disabled = blocked || !ROLES[role].can;
  drawRows();
  sheet();
}
function render() {
  const ready = !['loading', 'error'].includes(preview);
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  show('empty', preview === 'empty');
  show('layout', ready && preview !== 'empty');
  show('qr-off', preview === 'off');
  const allowed = ROLES[role].can;
  show('no-access', !allowed || Boolean(ROLES[role].note));
  $('no-access').className = `alert ${allowed ? 'info' : 'warning'}`;
  $('no-access').textContent = ROLES[role].note ?? '';
  for (const id of ['print', 'pdf']) { $(id).disabled = !ready || preview === 'empty' || !allowed; }
  if (ready && preview !== 'empty') { update(); }
  if (!allowed) {
    for (const c of document.querySelectorAll('#layout input, #layout button, #turn-on')) { c.disabled = true; }
  }
}
function setPreview(next) {
  preview = next;
  tables = makeTables(next === 'many' ? 120 : 14);
  selected = new Set(next === 'many' ? tables.map((t) => t.code) : tables.filter((t) => t.token).slice(0, 6).map((t) => t.code));
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  render();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
for (const b of document.querySelectorAll('#roles button')) {
  b.onclick = () => {
    role = b.dataset.role;
    for (const x of document.querySelectorAll('#roles button')) { x.setAttribute('aria-pressed', String(x === b)); }
    document.querySelector('.me b').textContent = ROLES[role].name;
    render();
  };
}
$('all').onchange = (e) => { for (const t of visible()) { e.target.checked ? selected.add(t.code) : selected.delete(t.code); } update(); };
for (const id of ['title', 'line', 'wifi', 'logo', 'code']) { $(id).oninput = sheet; }
$('search').oninput = drawRows;
$('zone').onchange = drawRows;
$('paper').onchange = sheet;
$('retry').onclick = () => setPreview('ok');
$('turn-on').onclick = () => { show('qr-off', false); toast('Đã bật gọi món QR cho chi nhánh.'); };
$('print').onclick = () => toast(`Đã gửi ${selected.size} thẻ tới hộp thoại in.`);
$('pdf').onclick = () => toast(`Đang tạo PDF ${selected.size} thẻ…`);
$('confirm-ok').onclick = () => { pending.token = (Date.now() % 1e9).toString(36); toast(`Đã tạo lại mã bàn ${pending.code}.`); $('confirm').close(); update(); };
for (const b of document.querySelectorAll('[data-close]')) { b.onclick = () => b.closest('dialog').close(); }
$('theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('menu').onclick = () => $('app').classList.toggle('compact');
$('base-url').textContent = BASE_URL + '<mã bàn>';
$('title').value = 'Quán Cà Phê Lan';
$('line').value = 'Quét mã để gọi món tại bàn';
fill('zone', [['all', 'Tất cả khu vực'], ...ZONES.map((z, i) => [String(i), z])], 'all');
fill('paper', PAPERS.map(([k, t]) => [k, t]), 'a4-6');
setPreview(location.hash.slice(1) && ['loading', 'error', 'empty', 'off', 'many'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'ok');
