const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const MAX_LINES = 100;
const MOCK_TODAY = '2026-12-20';
/* enum hệ thống */
const STATUS_LABEL = { draft: 'Nháp', posted: 'Đã nhập kho', cancelled: 'Đã hủy' };
const STATUS_FILTER = [['all', 'Tất cả'], ...Object.entries(STATUS_LABEL)];
const ROLES = {
  keeper: { name: 'Phạm Quốc Khang', can: true, view: true },
  manager: { name: 'Nguyễn Văn Bình', can: true, view: true },
  cashier: { name: 'Lê Minh', can: false, view: false, note: 'Bạn không có quyền xem phiếu nhập.' },
};
const UNITS = { ml: 'Mi-li-lít', g: 'Gam', hop: 'Hộp', thung: 'Thùng', kg: 'Ki-lô-gam', chai: 'Chai' };
const ITEMS = [
  { id: 'i1', name: 'Sữa tươi không đường', base: 'ml', conv: { hop: 1000, thung: 12000 }, lots: true },
  { id: 'i2', name: 'Cà phê hạt Robusta', base: 'g', conv: { kg: 1000 }, lots: false },
  { id: 'i3', name: 'Đường cát', base: 'g', conv: { kg: 1000 }, lots: false },
  { id: 'i4', name: 'Nước suối 500ml', base: 'chai', conv: { thung: 24 }, lots: true },
];
const seed = () => [
  { id: 'r8', code: 'PN-0008', date: '2026-12-19', supplier: 'Cà phê Tây Nguyên', doc: '', note: '', status: 'draft', lines: [{ item: 'i2', unit: 'kg', qty: '20', price: '210000', lot: '', exp: '' }] },
  { id: 'r7', code: 'PN-0007', date: '2026-12-18', supplier: 'Công ty Sữa Việt', doc: 'HD-5521', note: 'Giao buổi sáng', status: 'posted', lines: [{ item: 'i1', unit: 'thung', qty: '5', price: '168000', lot: 'LOT-1218', exp: '2027-01-30' }, { item: 'i3', unit: 'kg', qty: '10', price: '22000', lot: '', exp: '' }] },
  { id: 'r6', code: 'PN-0006', date: '2026-12-10', supplier: 'Đại lý Nước Suối An', doc: 'PGH-310', note: '', status: 'posted', locked: 'Lô LOT-1210 đã xuất 40 chai, tồn còn lại không đủ để hoàn lại 48 chai.', lines: [{ item: 'i4', unit: 'thung', qty: '2', price: '96000', lot: 'LOT-1210', exp: '2027-06-10' }] },
  { id: 'r5', code: 'PN-0005', date: '2026-12-02', supplier: 'Công ty Sữa Việt', doc: 'HD-5400', note: 'Nhập nhầm', status: 'cancelled', lines: [{ item: 'i1', unit: 'hop', qty: '30', price: '14000', lot: 'LOT-1202', exp: '2027-01-02' }] },
];
let receipts = seed();
let role = 'keeper';
let preview = 'ok';
let current = null;
let dirty = false;
let confirmAction = null;
let timer;
const can = () => ROLES[role].can;
const show = (id, on) => { $(id).hidden = !on; };
const item = (id) => ITEMS.find((i) => i.id === id);
const unitLabel = (u) => UNITS[u] ?? u;
const money = (v) => `${Number(v).toLocaleString('vi-VN')}đ`;
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');
const esc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const lineTotal = (l) => (Number(l.qty) || 0) * (Number(l.price) || 0);
const total = (r) => r.lines.reduce((s, l) => s + lineTotal(l), 0);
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
function err(id, message) {
  const el = $(id);
  el.hidden = !message;
  el.textContent = message ?? '';
  $(id.replace('-err', ''))?.setAttribute('aria-invalid', String(Boolean(message)));
}
function ask(title, text, okLabel, action) {
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = text;
  $('confirm-ok').textContent = okLabel;
  confirmAction = action;
  $('confirm').showModal();
}
const badge = (status) => `<span class="badge ${status === 'posted' ? 'on' : status === 'draft' ? 'draft' : 'dead'}">${STATUS_LABEL[status]}</span>`;
function drawList() {
  const ready = !['loading', 'error'].includes(preview) && ROLES[role].view;
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  show('filters', ready);
  $('add').hidden = !ready || !can();
  const query = norm($('search').value);
  const status = $('status-filter').value || 'all';
  const list = ready ? receipts.filter((r) => (norm(r.code).includes(query) || norm(r.supplier).includes(query)) && (status === 'all' || r.status === status)) : [];
  $('count').textContent = ready ? `${list.length} phiếu` : '';
  show('table', ready && list.length > 0);
  show('empty', ready && list.length === 0);
  $('empty').textContent = receipts.length === 0 ? 'Chưa có phiếu nhập. Tạo phiếu đầu tiên để có tồn kho.' : 'Không có phiếu khớp bộ lọc.';
  $('rows').replaceChildren(...list.map((r) => {
    const row = document.createElement('tr');
    row.innerHTML = `<th scope="row"><a href="#${r.id}" class="book-link">${r.code}</a></th><td>${r.date.split('-').reverse().join('/')}</td><td>${esc(r.supplier) || '<span class="hint">Chưa nhập</span>'}</td><td class="num">${r.lines.length}</td><td class="num">${money(total(r))}</td><td>${badge(r.status)}</td>`;
    row.style.cursor = 'pointer';
    row.onclick = () => { location.hash = r.id; };
    return row;
  }));
}
function lineRow(l, idx, editable) {
  const it = item(l.item);
  const row = document.createElement('tr');
  const units = [[it.base, unitLabel(it.base)], ...Object.keys(it.conv).map((u) => [u, unitLabel(u)])];
  row.innerHTML = `<td><label class="sr-only" for="li${idx}">Mặt hàng dòng ${idx + 1}</label><select id="li${idx}" data-manage="stockItem"></select></td>
    <td><label class="sr-only" for="lu${idx}">Đơn vị dòng ${idx + 1}</label><select id="lu${idx}" data-manage="unit"></select></td>
    <td><label class="sr-only" for="lq${idx}">Số lượng dòng ${idx + 1}</label><input id="lq${idx}" type="number" min="0" step="any" value="${esc(l.qty)}" aria-describedby="le${idx}"><small class="field-error" id="le${idx}" hidden></small></td>
    <td><label class="sr-only" for="lp${idx}">Đơn giá dòng ${idx + 1}</label><input id="lp${idx}" type="number" min="0" step="any" value="${esc(l.price)}"></td>
    <td>${it.lots ? `<label class="sr-only" for="ll${idx}">Mã lô dòng ${idx + 1}</label><input id="ll${idx}" value="${esc(l.lot)}" maxlength="30" placeholder="Mã lô">` : '<span class="hint">Không theo lô</span>'}</td>
    <td>${it.lots ? `<label class="sr-only" for="lx${idx}">Hạn dùng dòng ${idx + 1}</label><input id="lx${idx}" type="date" value="${esc(l.exp)}">` : ''}</td>
    <td class="num" id="lt${idx}">${money(lineTotal(l))}</td>
    <td>${editable ? `<button type="button" class="btn sm secondary" aria-label="Xóa dòng ${idx + 1}">Xóa</button>` : ''}</td>`;
  return { row, units };
}
function drawLines() {
  const editable = can() && current.status === 'draft';
  const rendered = current.lines.map((l, idx) => lineRow(l, idx, editable));
  $('line-rows').replaceChildren(...rendered.map((r) => r.row));
  current.lines.forEach((l, idx) => {
    fill(`li${idx}`, ITEMS.map((i) => [i.id, i.name]), l.item);
    fill(`lu${idx}`, rendered[idx].units, l.unit);
    const bind = (id, key) => { const el = $(id); if (el) { el.oninput = () => { l[key] = el.value; markDirty(); drawTotals(idx); }; } };
    bind(`lq${idx}`, 'qty'); bind(`lp${idx}`, 'price'); bind(`ll${idx}`, 'lot'); bind(`lx${idx}`, 'exp');
    $(`li${idx}`).onchange = () => { const it = item($(`li${idx}`).value); Object.assign(l, { item: it.id, unit: it.base, lot: '', exp: '' }); markDirty(); drawLines(); };
    $(`lu${idx}`).onchange = () => { l.unit = $(`lu${idx}`).value; markDirty(); drawTotals(idx); };
    const del = rendered[idx].row.querySelector('button');
    if (del) { del.onclick = () => { current.lines.splice(idx, 1); markDirty(); drawLines(); }; }
    for (const c of rendered[idx].row.querySelectorAll('input, select, button')) { c.disabled = !editable; }
    for (const c of [`li${idx}-button`, `lu${idx}-button`]) { if ($(c)) { $(c).disabled = !editable; } }
  });
  show('lines-empty', current.lines.length === 0);
  $('line-add').disabled = !editable || current.lines.length >= MAX_LINES;
  $('line-count').textContent = `${current.lines.length} dòng, tối đa ${MAX_LINES}`;
  drawTotals();
}
function drawTotals(idx) {
  if (idx !== undefined) { $(`lt${idx}`).textContent = money(lineTotal(current.lines[idx])); }
  $('total').textContent = money(total(current));
}
function markDirty() { dirty = true; show('dirty', true); show('detail-err', false); }
function readHeader() {
  Object.assign(current, { supplier: $('supplier').value, doc: $('doc').value, date: $('date').value, note: $('note').value });
}
function validate() {
  readHeader();
  err('supplier-err', !current.supplier.trim() ? 'Nhập nhà cung cấp.' : '');
  err('date-err', !current.date ? 'Chọn ngày nhập.' : current.date > MOCK_TODAY ? 'Ngày nhập không được ở tương lai.' : '');
  let bad = false;
  current.lines.forEach((l, idx) => {
    const it = item(l.item);
    let m = '';
    if (!(Number(l.qty) > 0)) { m = 'Số lượng phải lớn hơn 0.'; } else if (!(Number(l.price) >= 0) || l.price === '') { m = 'Nhập đơn giá.'; } else if (it.lots && !l.lot.trim()) { m = 'Nhập mã lô.'; } else if (it.lots && !l.exp) { m = 'Chọn hạn dùng.'; } else if (it.lots && l.exp <= current.date) { m = 'Hạn dùng phải sau ngày nhập.'; }
    err(`le${idx}`, m);
    bad = bad || Boolean(m);
  });
  const header = !$('supplier-err').hidden || !$('date-err').hidden;
  if (current.lines.length === 0) { $('detail-err').textContent = 'Phiếu chưa có dòng hàng.'; show('detail-err', true); return false; }
  if (bad || header) { $('detail-err').textContent = 'Có dòng hoặc thông tin chưa hợp lệ. Kiểm tra các ô báo lỗi.'; show('detail-err', true); return false; }
  show('detail-err', false);
  return true;
}
function saveDraft() {
  readHeader();
  if (!receipts.includes(current)) { receipts.unshift(current); }
  dirty = false;
  show('dirty', false);
  toast(`Đã lưu nháp ${current.code}.`);
  openDetail(current.id);
}
function post() {
  if (!validate()) { return; }
  ask(`Nhập kho phiếu ${current.code}?`, `Tồn kho tăng ngay theo ${current.lines.length} dòng, tổng ${money(total(current))}. Sau khi nhập kho không sửa được phiếu; nhập sai thì hủy phiếu hoặc lập phiếu xuất hủy.`, 'Nhập kho', () => {
    if (preview === 'post-error') { $('detail-err').textContent = 'Không nhập kho được. Kết nối bị gián đoạn, thử lại.'; show('detail-err', true); return; }
    current.status = 'posted';
    if (!receipts.includes(current)) { receipts.unshift(current); }
    dirty = false;
    toast(`Đã nhập kho ${current.code}.`);
    openDetail(current.id);
  });
}
function cancelReceipt() {
  if (current.locked) { $('detail-err').textContent = `Không hủy được phiếu: ${current.locked}`; show('detail-err', true); return; }
  ask(`Hủy phiếu ${current.code}?`, 'Hệ thống ghi các dòng xuất đối ứng để hoàn lại tồn. Phiếu chuyển sang Đã hủy và không khôi phục được.', 'Hủy phiếu', () => { current.status = 'cancelled'; toast(`Đã hủy ${current.code}.`); openDetail(current.id); });
}
function newReceipt() {
  const n = Math.max(...receipts.map((r) => Number(r.code.slice(3))), 0) + 1;
  return { id: `r${n}`, code: `PN-${String(n).padStart(4, '0')}`, date: MOCK_TODAY, supplier: '', doc: '', note: '', status: 'draft', lines: [{ item: 'i2', unit: 'kg', qty: '', price: '', lot: '', exp: '' }] };
}
function openDetail(id) {
  current = id === 'new' ? newReceipt() : receipts.find((r) => r.id === id);
  if (!current) { location.hash = ''; return; }
  show('list-view', false);
  show('detail-view', true);
  $('detail-title').textContent = current.status === 'draft' && !receipts.includes(current) ? 'Tạo phiếu nhập' : `Phiếu nhập ${current.code}`;
  $('crumb-code').textContent = current.code;
  $('supplier').value = current.supplier;
  $('doc').value = current.doc;
  $('date').value = current.date;
  $('note').value = current.note;
  $('item-manage').innerHTML = ManageLink.html('stockItem');
  for (const e of ['supplier-err', 'date-err']) { err(e, ''); }
  show('detail-err', false);
  const editable = can() && current.status === 'draft';
  for (const c of ['supplier', 'doc', 'date', 'note']) { $(c).disabled = !editable; }
  $('save-draft').hidden = !editable;
  $('post').hidden = !editable;
  $('cancel-receipt').hidden = !(can() && current.status === 'posted');
  show('locked', current.status !== 'draft');
  $('locked').className = `alert ${current.status === 'posted' ? 'info' : 'warning'}`;
  $('locked').textContent = current.status === 'posted' ? 'Phiếu đã nhập kho nên chỉ xem. Nhập sai thì dùng Hủy phiếu.' : 'Phiếu đã hủy, chỉ xem.';
  dirty = false;
  show('dirty', false);
  drawLines();
}
$('line-add').onclick = () => { current.lines.push({ item: 'i2', unit: 'kg', qty: '', price: '', lot: '', exp: '' }); markDirty(); drawLines(); };
$('save-draft').onclick = () => { readHeader(); if (!current.supplier.trim()) { err('supplier-err', 'Nhập nhà cung cấp để lưu nháp.'); return; } saveDraft(); };
$('post').onclick = post;
$('cancel-receipt').onclick = cancelReceipt;
for (const id of ['supplier', 'doc', 'date', 'note']) { $(id).addEventListener('input', markDirty); }
$('back').onclick = () => { if (dirty && !window.confirm('Có thay đổi chưa lưu. Rời trang?')) { return; } location.hash = ''; };
$('add').onclick = () => { location.hash = 'new'; };
$('confirm-ok').onclick = () => { const run = confirmAction; $('confirm').close(); run?.(); };
for (const b of document.querySelectorAll('[data-close]')) { b.onclick = () => $(b.dataset.close).close(); }
$('search').addEventListener('input', drawList);
function route() {
  const id = location.hash.slice(1);
  const ready = !['loading', 'error'].includes(preview) && ROLES[role].view;
  if (id && ready && (id === 'new' ? can() : true)) { openDetail(id); applyRole(); return; }
  show('detail-view', false);
  show('list-view', true);
  drawList();
  applyRole();
}
function applyRole() {
  const r = ROLES[role];
  show('no-access', Boolean(r.note));
  $('no-access').textContent = r.note ?? '';
  $('who').textContent = r.name;
}
function setPreview(next) {
  preview = next;
  receipts = next === 'empty' ? [] : seed();
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  route();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
for (const b of document.querySelectorAll('#roles button')) {
  b.onclick = () => {
    role = b.dataset.role;
    for (const x of document.querySelectorAll('#roles button')) { x.setAttribute('aria-pressed', String(x === b)); }
    route();
  };
}
addEventListener('hashchange', route);
$('retry').onclick = () => setPreview('ok');
$('theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('menu').onclick = () => $('app').classList.toggle('compact');
fill('status-filter', STATUS_FILTER, 'all');
$('status-filter').addEventListener('change', drawList);
setPreview('ok');
