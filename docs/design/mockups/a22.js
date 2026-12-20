const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const MAX_CONVERSIONS = 10;
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{1,19}$/;
const UNIT_PATTERN = /^[a-z0-9]{1,10}$/;
/* enum hệ thống */
const KINDS = [['ingredient', 'Nguyên liệu, vật tư'], ['product', 'Hàng bán thẳng']];
const STRATEGIES = [['fefo', 'Hết hạn trước, xuất trước (FEFO)'], ['fifo', 'Nhập trước, xuất trước (FIFO)']];
const STATUS_FILTER = [['all', 'Tất cả'], ['on', 'Đang dùng'], ['off', 'Ngừng dùng']];
const KIND_FILTER = [['all', 'Tất cả loại'], ...KINDS];
const VARIANTS = [['', 'Chưa liên kết'], ['v1', 'Nước suối 500ml, chai'], ['v2', 'Bánh quy bơ, gói']];
const ROLES = {
  owner: { name: 'Chủ cửa hàng', can: true, view: true },
  keeper: { name: 'Phạm Quốc Khang', can: false, view: true, note: 'Chỉ quản trị viên khai báo mặt hàng kho và đơn vị tính. Thủ kho chỉ xem.' },
  cashier: { name: 'Lê Minh', can: false, view: false, note: 'Bạn không có quyền xem dữ liệu kho.' },
};
const seed = () => ({
  units: [['g', 'Gam'], ['kg', 'Ki-lô-gam'], ['ml', 'Mi-li-lít'], ['l', 'Lít'], ['hop', 'Hộp'], ['thung', 'Thùng'], ['chai', 'Chai'], ['cai', 'Cái']].map(([code, name]) => ({ code, name })),
  items: [
    { id: 'i1', code: 'SK-0001', name: 'Sữa tươi không đường', kind: 'ingredient', base: 'ml', conv: [['hop', 1000], ['thung', 12000]], lots: true, strategy: 'fefo', warn: 7, min: 5000, moved: true, on: true, link: '' },
    { id: 'i2', code: 'SK-0002', name: 'Cà phê hạt Robusta', kind: 'ingredient', base: 'g', conv: [['kg', 1000]], lots: false, strategy: 'fefo', warn: 30, min: 2000, moved: true, on: true, link: '' },
    { id: 'i3', code: 'SK-0003', name: 'Đường cát', kind: 'ingredient', base: 'g', conv: [['kg', 1000]], lots: false, strategy: 'fefo', warn: 30, min: 0, moved: false, on: true, link: '' },
    { id: 'i4', code: 'SK-0004', name: 'Nước suối 500ml', kind: 'product', base: 'chai', conv: [['thung', 24]], lots: true, strategy: 'fefo', warn: 30, min: 24, moved: true, on: true, link: 'v1' },
    { id: 'i5', code: 'SK-0005', name: 'Ly nhựa 500ml', kind: 'ingredient', base: 'cai', conv: [], lots: false, strategy: 'fefo', warn: 30, min: 0, moved: true, on: false, link: '' },
  ],
});
let data = seed();
let role = 'owner';
let preview = 'ok';
let tab = 'items';
let editing = null;
let editingUnit = null;
let rows = [];
let confirmAction = null;
let timer;
const can = () => ROLES[role].can;
const show = (id, on) => { $(id).hidden = !on; };
const unitName = (code) => data.units.find((u) => u.code === code)?.name ?? code;
const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');
const esc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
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
const unitOptions = () => data.units.map((u) => [u.code, u.name]);
const badge = (cls, text) => `<span class="badge ${cls}">${text}</span>`;
function drawItems() {
  const query = norm($('search').value);
  const kind = $('kind-filter').value;
  const status = $('status-filter').value;
  const list = data.items.filter((i) => (norm(i.name).includes(query) || norm(i.code).includes(query)) && (kind === 'all' || i.kind === kind) && (status === 'all' || (status === 'on') === i.on));
  $('count').textContent = `${list.length} mặt hàng`;
  show('item-table', list.length > 0);
  show('empty-items', list.length === 0);
  $('empty-items').textContent = data.items.length === 0 ? 'Chưa có mặt hàng kho. Thêm mặt hàng đầu tiên để nhập kho.' : 'Không có mặt hàng khớp bộ lọc.';
  $('item-rows').replaceChildren(...list.map((i) => {
    const row = document.createElement('tr');
    const conv = i.conv.length ? i.conv.map(([u, f]) => `1 ${unitName(u).toLowerCase()} = ${f.toLocaleString('vi-VN')} ${i.base}`).join('<br>') : '<span class="hint">Không có</span>';
    const track = [i.lots ? `Lô, báo trước ${i.warn} ngày` : '', i.min ? `Sắp hết dưới ${i.min.toLocaleString('vi-VN')} ${i.base}` : ''].filter(Boolean).join('<br>') || '<span class="hint">Không</span>';
    row.innerHTML = `<th scope="row">${esc(i.name)}<small class="hint sub">${i.code}</small></th><td>${KINDS.find(([k]) => k === i.kind)[1]}</td><td>${unitName(i.base)}</td><td>${conv}</td><td>${track}</td>
      <td>${i.on ? badge('on', 'Đang dùng') : badge('dead', 'Ngừng dùng')}</td>
      <td><div class="move"><button type="button" class="btn sm secondary" data-edit>Sửa</button><button type="button" class="btn sm secondary" data-toggle>${i.on ? 'Ngừng dùng' : 'Dùng lại'}</button></div></td>`;
    row.querySelector('[data-edit]').onclick = () => openItem(i);
    row.querySelector('[data-toggle]').onclick = () => toggleItem(i);
    return row;
  }));
}
function toggleItem(i) {
  if (!i.on) { i.on = true; toast(`Đã dùng lại ${i.name}.`); drawItems(); applyRole(); return; }
  ask(`Ngừng dùng ${i.name}?`, 'Mặt hàng ẩn khỏi phiếu nhập và phiếu xuất mới. Tồn và sổ kho cũ giữ nguyên, dùng lại được bất cứ lúc nào.', 'Ngừng dùng', () => { i.on = false; toast(`Đã ngừng dùng ${i.name}.`); });
}
function drawConv(base) {
  $('conv-list').replaceChildren(...rows.map((r, idx) => {
    const row = document.createElement('div');
    row.className = 'conv-row';
    row.innerHTML = `<span>1</span><div><label class="sr-only" for="cu${idx}">Đơn vị quy đổi ${idx + 1}</label><select id="cu${idx}" data-manage="unit"></select></div><span>=</span><div><label class="sr-only" for="cf${idx}">Số ${esc(unitName(base))} cho đơn vị ${idx + 1}</label><input id="cf${idx}" type="number" min="0" step="any" value="${r[1]}"></div><span>${esc(unitName(base).toLowerCase())}</span><button type="button" class="btn sm secondary" aria-label="Xóa quy đổi ${idx + 1}">Xóa</button>`;
    return row;
  }));
  rows.forEach((r, idx) => {
    fill(`cu${idx}`, unitOptions().filter(([c]) => c !== base), r[0]);
    $(`cu${idx}`).onchange = () => { r[0] = $(`cu${idx}`).value; };
    $(`cf${idx}`).oninput = (e) => { r[1] = e.target.value; };
    $('conv-list').children[idx].querySelector('button').onclick = () => { rows.splice(idx, 1); drawConv(base); };
  });
  $('conv-add').disabled = rows.length >= MAX_CONVERSIONS || !can();
}
function syncForm() {
  show('ilink-field', $('ikind').value === 'product');
  show('lot-opts', $('ilots').checked);
}
function openItem(i) {
  editing = i ?? null;
  $('idetail-title').textContent = i ? `Sửa ${i.name}` : 'Thêm mặt hàng kho';
  $('iname').value = i?.name ?? '';
  $('icode').value = i?.code ?? `SK-${String(data.items.length + 1).padStart(4, '0')}`;
  $('icode').readOnly = Boolean(i);
  fill('ikind', KINDS, i?.kind ?? 'ingredient');
  fill('ibase', unitOptions(), i?.base ?? 'g');
  $('ibase').disabled = Boolean(i?.moved);
  $('ibase-help').textContent = i?.moved ? 'Đã có phát sinh kho nên không đổi được đơn vị gốc.' : 'Chọn kỹ: không đổi được sau khi có nhập xuất.';
  $('ikind').disabled = Boolean(i?.moved);
  fill('ilink', VARIANTS, i?.link ?? '');
  rows = (i?.conv ?? []).map((r) => [...r]);
  $('imin').value = i?.min ?? 0;
  $('ilots').checked = i?.lots ?? false;
  $('ilots').disabled = Boolean(i?.moved) && i.lots;
  fill('istrategy', STRATEGIES, i?.strategy ?? 'fefo');
  $('iwarn').value = i?.warn ?? 30;
  for (const id of ['iname-err', 'icode-err', 'conv-err', 'imin-err', 'iwarn-err']) { err(id, ''); }
  show('iform-err', false);
  drawConv($('ibase').value);
  syncForm();
  $('idetail').showModal();
}
$('ibase').onchange = () => { rows = rows.filter(([u]) => u !== $('ibase').value); drawConv($('ibase').value); };
$('ikind').onchange = syncForm;
$('ilots').onchange = syncForm;
$('conv-add').onclick = () => {
  const free = unitOptions().find(([c]) => c !== $('ibase').value && !rows.some(([u]) => u === c));
  if (!free) { err('conv-err', 'Đã dùng hết đơn vị có thể quy đổi.'); return; }
  rows.push([free[0], '']);
  drawConv($('ibase').value);
};
$('iform').onsubmit = (event) => {
  event.preventDefault();
  const name = $('iname').value.trim();
  const code = $('icode').value.trim();
  const min = Number($('imin').value);
  const warn = Number($('iwarn').value);
  const base = $('ibase').value;
  err('iname-err', !name ? 'Nhập tên mặt hàng.' : data.items.some((x) => x !== editing && norm(x.name) === norm(name)) ? 'Tên mặt hàng đã tồn tại.' : '');
  err('icode-err', !CODE_PATTERN.test(code) ? 'Mã gồm chữ hoa, số, dấu gạch, 2 đến 20 ký tự.' : data.items.some((x) => x !== editing && x.code === code) ? 'Mã đã tồn tại.' : '');
  const seen = new Set();
  let convError = '';
  for (const [u, f] of rows) {
    if (!(Number(f) > 0)) { convError = 'Hệ số quy đổi phải lớn hơn 0.'; } else if (seen.has(u)) { convError = `Đơn vị ${unitName(u)} bị lặp.`; }
    seen.add(u);
  }
  err('conv-err', convError);
  err('imin-err', !(min >= 0) ? 'Ngưỡng không được âm.' : '');
  err('iwarn-err', $('ilots').checked && !(Number.isInteger(warn) && warn >= 1 && warn <= 365) ? 'Nhập số ngày từ 1 đến 365.' : '');
  if (['iname-err', 'icode-err', 'conv-err', 'imin-err', 'iwarn-err'].some((id) => !$(id).hidden)) { return; }
  const next = { id: editing?.id ?? `i${Date.now()}`, code, name, kind: $('ikind').value, base, conv: rows.map(([u, f]) => [u, Number(f)]), lots: $('ilots').checked, strategy: $('istrategy').value, warn, min, moved: editing?.moved ?? false, on: editing?.on ?? true, link: $('ikind').value === 'product' ? $('ilink').value : '' };
  if (editing) { Object.assign(editing, next); } else { data.items.push(next); }
  $('idetail').close();
  toast(`Đã lưu ${name}.`);
  render();
};
function usageOf(code) {
  const names = data.items.filter((i) => i.base === code || i.conv.some(([u]) => u === code)).map((i) => i.name);
  return names;
}
function drawUnits() {
  show('empty-units', data.units.length === 0);
  show('unit-table', data.units.length > 0);
  $('unit-rows').replaceChildren(...data.units.map((u) => {
    const row = document.createElement('tr');
    const used = usageOf(u.code);
    row.innerHTML = `<th scope="row">${u.code}</th><td>${esc(u.name)}</td><td>${used.length ? `${used.length} mặt hàng` : '<span class="hint">Chưa dùng</span>'}</td>
      <td><div class="move"><button type="button" class="btn sm secondary" data-edit>Sửa tên</button><button type="button" class="btn sm secondary" data-del>Xóa</button></div></td>`;
    row.querySelector('[data-edit]').onclick = () => openUnit(u);
    row.querySelector('[data-del]').onclick = () => (used.length ? toast(`Đơn vị đang dùng ở ${used.length} mặt hàng, chưa xóa được.`) : ask(`Xóa đơn vị ${u.name}?`, 'Đơn vị chưa được dùng ở đâu nên xóa an toàn.', 'Xóa đơn vị', () => { data.units = data.units.filter((x) => x !== u); toast('Đã xóa đơn vị.'); }));
    return row;
  }));
}
function openUnit(u) {
  editingUnit = u ?? null;
  $('udetail-title').textContent = u ? `Sửa đơn vị ${u.code}` : 'Thêm đơn vị tính';
  $('ucode').value = u?.code ?? '';
  $('ucode').readOnly = Boolean(u);
  $('uname').value = u?.name ?? '';
  err('ucode-err', '');
  err('uname-err', '');
  $('udetail').showModal();
}
$('uform').onsubmit = (event) => {
  event.preventDefault();
  const code = $('ucode').value.trim();
  const name = $('uname').value.trim();
  err('ucode-err', !UNIT_PATTERN.test(code) ? 'Ký hiệu gồm chữ thường không dấu và số, tối đa 10.' : data.units.some((x) => x !== editingUnit && x.code === code) ? 'Ký hiệu đã tồn tại.' : '');
  err('uname-err', !name ? 'Nhập tên đơn vị.' : '');
  if (!$('ucode-err').hidden || !$('uname-err').hidden) { return; }
  if (editingUnit) { editingUnit.name = name; } else { data.units.push({ code, name }); }
  $('udetail').close();
  toast(`Đã lưu đơn vị ${name}.`);
  render();
};
$('confirm-ok').onclick = () => { confirmAction?.(); $('confirm').close(); render(); };
for (const b of document.querySelectorAll('[data-close]')) { b.onclick = () => $(b.dataset.close).close(); }
for (const id of ['search', 'kind-filter', 'status-filter']) { $(id).addEventListener(id === 'search' ? 'input' : 'change', drawItems); }
$('add').onclick = () => (tab === 'items' ? openItem(null) : openUnit(null));
function setTab(next) {
  tab = next;
  for (const t of ['items', 'units']) { $(`tab-${t}`).setAttribute('aria-selected', String(t === next)); }
  $('add').textContent = next === 'items' ? 'Thêm mặt hàng' : 'Thêm đơn vị';
  location.hash = next === 'units' ? 'units' : '';
  render();
}
for (const t of ['items', 'units']) { $(`tab-${t}`).onclick = () => setTab(t); }
function applyRole() {
  const r = ROLES[role];
  show('no-access', Boolean(r.note));
  $('no-access').textContent = r.note ?? '';
  $('who').textContent = r.name;
  if (r.can) { return; }
  for (const c of document.querySelectorAll('#add, #pane-items [data-toggle], #pane-items [data-edit], #pane-units [data-del], #pane-units [data-edit]')) { c.disabled = true; }
}
function render() {
  const ready = !['loading', 'error'].includes(preview) && ROLES[role].view;
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  for (const t of ['items', 'units']) { $(`pane-${t}`).hidden = t !== tab || !ready; }
  $('add').hidden = !ready;
  if (!ready) { applyRole(); return; }
  if (!$('kind-filter').options.length) { fill('kind-filter', KIND_FILTER, 'all'); fill('status-filter', STATUS_FILTER, 'all'); }
  drawItems();
  drawUnits();
  applyRole();
}
function setPreview(next) {
  preview = next;
  data = seed();
  if (next === 'empty') { data.items = []; }
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  render();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
for (const b of document.querySelectorAll('#roles button')) {
  b.onclick = () => {
    role = b.dataset.role;
    for (const x of document.querySelectorAll('#roles button')) { x.setAttribute('aria-pressed', String(x === b)); }
    render();
  };
}
$('retry').onclick = () => setPreview('ok');
$('theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('menu').onclick = () => $('app').classList.toggle('compact');
tab = location.hash === '#units' ? 'units' : 'items';
$('add').textContent = tab === 'items' ? 'Thêm mặt hàng' : 'Thêm đơn vị';
for (const t of ['items', 'units']) { $(`tab-${t}`).setAttribute('aria-selected', String(t === tab)); }
setPreview('ok');
