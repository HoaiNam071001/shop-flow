const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const MAX_NAME = 40;
const IP_PATTERN = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/;
/* Gợi ý từ token --cat-* cộng đỏ, xám; trạm lưu mã #rrggbb nên chọn được màu bất kỳ. */
const COLORS = [['#3e63dd', 'Chàm'], ['#0f8a7e', 'Xanh ngọc'], ['#2e9e5b', 'Xanh lá'], ['#d68c14', 'Vàng'], ['#d36e1e', 'Cam'], ['#d6343a', 'Đỏ'], ['#c2417a', 'Hồng'], ['#636a76', 'Xám']];
const dot = (hex) => `<span class="dot-c" style="background:${hex}" aria-hidden="true"></span>`;
/* enum hệ thống */
const CONNECTIONS = [['lan', 'Mạng LAN (IP và cổng)'], ['usb', 'USB qua thiết bị chi nhánh'], ['bluetooth', 'Bluetooth qua thiết bị chi nhánh']];
const PAPERS = [['58', '58 mm'], ['80', '80 mm']];
const CONNECTION_LABEL = Object.fromEntries(CONNECTIONS);
const TYPES = [['t-drink', 'Đồ uống'], ['t-food', 'Đồ ăn']];
const CATS = [['c-coffee', 'Cà phê'], ['c-tea', 'Trà sữa'], ['c-smoothie', 'Sinh tố'], ['c-main', 'Món chính'], ['c-starter', 'Khai vị'], ['c-dessert', 'Tráng miệng'], ['c-cake', 'Bánh ngọt']];
const ROLES = {
  owner: { name: 'Chủ cửa hàng', can: true },
  manager: { name: 'Nguyễn Văn Bình', can: true, note: 'Bạn là quản lý CN Trung tâm nên sửa được trạm và máy in của chi nhánh này.' },
  other: { name: 'Trần Thị Hoa', can: false, note: 'Bạn quản lý chi nhánh khác nên không sửa được trạm và máy in của CN Trung tâm.' },
  cashier: { name: 'Lê Minh', can: false, note: 'Cần quyền quản lý chi nhánh (branch.manage). Thu ngân chỉ xem được cấu hình.' },
};
const seed = () => ({
  stations: [
    { id: 's1', name: 'Pha chế', color: '#3e63dd', types: ['t-drink'], cats: [], printer: 'p1', auto: true, screen: true, on: true },
    { id: 's2', name: 'Bếp nóng', color: '#d6343a', types: ['t-food'], cats: [], printer: 'p2', auto: true, screen: true, on: true },
    { id: 's3', name: 'Bánh và tráng miệng', color: '#d68c14', types: [], cats: ['c-dessert', 'c-cake'], printer: '', auto: false, screen: true, on: true },
    { id: 's4', name: 'Đóng gói', color: '#636a76', types: [], cats: [], printer: '', auto: false, screen: true, on: false },
  ],
  printers: [
    { id: 'p1', name: 'Máy in quầy bar', conn: 'lan', addr: '192.168.1.50', port: 9100, paper: '80', copies: 1 },
    { id: 'p2', name: 'Máy in bếp', conn: 'lan', addr: '192.168.1.51', port: 9100, paper: '80', copies: 2 },
    { id: 'p3', name: 'Máy in hóa đơn', conn: 'usb', addr: '', port: 9100, paper: '58', copies: 1 },
  ],
  defaultId: 's2',
});
let data = seed();
let role = 'owner';
let preview = 'ok';
let tab = 'stations';
let editing = null;
let colorPick = COLORS[0][0];
let confirmAction = null;
let timer;
const can = () => ROLES[role].can;
const show = (id, on) => { $(id).hidden = !on; };
const nameOf = (list, id) => list.find((x) => x.id === id)?.name ?? '';
const station = (id) => data.stations.find((s) => s.id === id);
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
const badge = (cls, text) => `<span class="badge ${cls}">${text}</span>`;
function routeSummary(s) {
  const chips = [...s.types.map((id) => nameOf(TYPES.map(([i, n]) => ({ id: i, name: n })), id)), ...s.cats.map((id) => nameOf(CATS.map(([i, n]) => ({ id: i, name: n })), id))];
  return chips.length ? `<div class="chips">${chips.map((c) => badge('', c)).join('')}</div>` : '<span class="hint">Chỉ nhận món đặt trạm riêng</span>';
}
function drawStations() {
  const list = data.stations;
  show('empty-stations', list.length === 0);
  show('station-table', list.length > 0);
  $('station-rows').replaceChildren(...list.map((s, i) => {
    const row = document.createElement('tr');
    const printer = nameOf(data.printers, s.printer);
    row.innerHTML = `<th scope="row">${dot(s.color)}${s.name}${s.id === data.defaultId ? ` ${badge('on', 'Mặc định')}` : ''}</th>
      <td>${routeSummary(s)}</td><td>${printer || '<span class="hint">Không in, chỉ màn bếp</span>'}</td>
      <td>${s.on ? badge('on', 'Đang dùng') : badge('dead', 'Ngừng dùng')}</td>
      <td><div class="move"><button type="button" class="btn sm secondary" data-edit>Sửa</button>
      <button type="button" class="btn sm secondary" data-up aria-label="Đưa ${s.name} lên">↑</button>
      <button type="button" class="btn sm secondary" data-down aria-label="Đưa ${s.name} xuống">↓</button>
      <button type="button" class="btn sm secondary" data-toggle>${s.on ? 'Ngừng dùng' : 'Dùng lại'}</button></div></td>`;
    row.querySelector('[data-edit]').onclick = () => openStation(s);
    row.querySelector('[data-up]').disabled = i === 0;
    row.querySelector('[data-down]').disabled = i === list.length - 1;
    row.querySelector('[data-up]').onclick = () => swap(i, i - 1);
    row.querySelector('[data-down]').onclick = () => swap(i, i + 1);
    row.querySelector('[data-toggle]').onclick = () => toggleStation(s);
    return row;
  }));
  const used = new Set(data.stations.filter((s) => s.on).flatMap((s) => s.cats));
  const usedTypes = new Set(data.stations.filter((s) => s.on).flatMap((s) => s.types));
  const typeCats = new Set(usedTypes.has('t-food') ? ['c-main', 'c-starter'] : []);
  const loose = CATS.filter(([id]) => !used.has(id) && !typeCats.has(id) && !(usedTypes.has('t-drink') && ['c-coffee', 'c-tea', 'c-smoothie'].includes(id)));
  show('unrouted', loose.length > 0 && list.length > 0);
  $('unrouted').textContent = `${loose.length} danh mục chưa thuộc trạm nào (${loose.map(([, n]) => n).join(', ')}). Món của các danh mục này vào trạm mặc định “${nameOf(data.stations, data.defaultId)}”.`;
  fill('default-station', data.stations.filter((s) => s.on).map((s) => [s.id, s.name]), data.defaultId);
}
function swap(a, b) {
  [data.stations[a], data.stations[b]] = [data.stations[b], data.stations[a]];
  drawStations();
  applyRole();
}
function toggleStation(s) {
  if (s.on && s.id === data.defaultId) {
    toast('Trạm mặc định không ngừng được. Đổi trạm mặc định trước.');
    return;
  }
  if (!s.on) { s.on = true; toast(`Đã dùng lại trạm ${s.name}.`); drawStations(); applyRole(); return; }
  ask(`Ngừng dùng trạm ${s.name}?`, 'Món mới của các danh mục và loại mặt hàng đang thuộc trạm này sẽ chuyển về trạm mặc định. Món đã gửi vẫn ở trạm cũ.', 'Ngừng dùng', () => { s.on = false; toast(`Đã ngừng dùng trạm ${s.name}.`); });
}
function ask(title, text, okLabel, action) {
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = text;
  $('confirm-ok').textContent = okLabel;
  confirmAction = action;
  $('confirm').showModal();
}
function checkRows(listId, items, current, kind) {
  $(listId).replaceChildren(...items.map(([id, name]) => {
    const owner = data.stations.find((s) => s.id !== editing?.id && s.on && s[kind].includes(id));
    const row = document.createElement('label');
    row.className = 'pick-row';
    row.innerHTML = `<input type="checkbox" value="${id}" ${current.includes(id) ? 'checked' : ''}><span>${name}</span>${owner ? `<span class="where">Đang thuộc ${owner.name}</span>` : ''}`;
    row.querySelector('input').onchange = moveNote;
    return row;
  }));
}
function picked(listId) { return [...$(listId).querySelectorAll('input:checked')].map((i) => i.value); }
function moveNote() {
  const moved = [...document.querySelectorAll('#type-list input:checked, #cat-list input:checked')].filter((i) => i.closest('label').querySelector('.where'));
  show('move-note', moved.length > 0);
  $('move-note').textContent = `${moved.length} mục đang thuộc trạm khác. Lưu sẽ chuyển các mục này sang trạm này.`;
}
function openStation(s) {
  editing = s ?? null;
  $('sdetail-title').textContent = s ? `Sửa trạm ${s.name}` : 'Thêm trạm';
  $('sname').value = s?.name ?? '';
  err('sname-err', '');
  show('sform-err', false);
  fill('sprinter', [['', 'Không in phiếu'], ...data.printers.map((p) => [p.id, p.name])], s?.printer ?? '');
  colorPick = s?.color ?? COLORS[0][0];
  const custom = document.createElement('label');
  const drawCustom = () => {
    const isCustom = !COLORS.some(([hex]) => hex === colorPick);
    custom.innerHTML = `<input type="color" value="${colorPick}" aria-label="Màu khác">${isCustom ? `Màu khác (${colorPick})` : 'Màu khác'}`;
    custom.classList.toggle('checked', isCustom);
    custom.querySelector('input').oninput = (e) => { colorPick = e.target.value; for (const r of $('swatches').querySelectorAll('input[type=radio]')) { r.checked = false; } drawCustom(); };
  };
  drawCustom();
  $('swatches').replaceChildren(...COLORS.map(([hex, label]) => {
    const l = document.createElement('label');
    l.innerHTML = `<input type="radio" name="color" value="${hex}" ${hex === colorPick ? 'checked' : ''}>${dot(hex)}${label}`;
    l.querySelector('input').onchange = () => { colorPick = hex; drawCustom(); };
    return l;
  }), custom);
  $('type-manage').innerHTML = ManageLink.html('productType');
  $('cat-manage').innerHTML = ManageLink.html('category');
  checkRows('type-list', TYPES, s?.types ?? [], 'types');
  checkRows('cat-list', CATS, s?.cats ?? [], 'cats');
  $('sauto').checked = s?.auto ?? true;
  $('sscreen').checked = s?.screen ?? true;
  moveNote();
  $('sdetail').showModal();
}
$('sform').onsubmit = (event) => {
  event.preventDefault();
  const name = $('sname').value.trim();
  const dup = data.stations.some((s) => s !== editing && s.name.toLowerCase() === name.toLowerCase());
  const types = picked('type-list');
  const cats = picked('cat-list');
  err('sname-err', !name ? 'Nhập tên trạm.' : dup ? 'Tên trạm đã tồn tại.' : '');
  const noRule = types.length + cats.length === 0 && !(editing && editing.id === data.defaultId);
  show('sform-err', false);
  if (!name || dup) { return; }
  if (noRule && !confirmNoRule) {
    $('sform-err').textContent = 'Trạm chưa nhận loại mặt hàng hay danh mục nào, nên chỉ nhận món được đặt trạm riêng ở sản phẩm. Bấm Lưu lần nữa nếu đúng ý bạn.';
    show('sform-err', true);
    confirmNoRule = true;
    return;
  }
  confirmNoRule = false;
  const next = { id: editing?.id ?? `s${Date.now()}`, name, color: colorPick, types, cats, printer: $('sprinter').value, auto: $('sauto').checked, screen: $('sscreen').checked, on: editing?.on ?? true };
  for (const other of data.stations) {
    if (other !== editing) { other.types = other.types.filter((t) => !types.includes(t)); other.cats = other.cats.filter((c) => !cats.includes(c)); }
  }
  if (editing) { Object.assign(editing, next); } else { data.stations.push(next); }
  $('sdetail').close();
  toast(`Đã lưu trạm ${name}.`);
  drawStations();
  applyRole();
};
let confirmNoRule = false;
$('sname').oninput = () => { confirmNoRule = false; };
function drawPrinters() {
  show('empty-printers', data.printers.length === 0);
  show('printer-table', data.printers.length > 0);
  $('printer-rows').replaceChildren(...data.printers.map((p) => {
    const row = document.createElement('tr');
    const users = data.stations.filter((s) => s.printer === p.id).map((s) => s.name);
    const where = p.conn === 'lan' ? `${p.addr}:${p.port}` : '';
    row.innerHTML = `<th scope="row">${p.name}</th><td>${CONNECTION_LABEL[p.conn]}${where ? `<small class="hint sub">${where}</small>` : ''}</td>
      <td>${p.paper} mm</td><td>${users.length ? users.join(', ') : '<span class="hint">Chưa gán trạm (dùng cho hóa đơn)</span>'}</td>
      <td><div class="move"><button type="button" class="btn sm secondary" data-edit>Sửa</button><button type="button" class="btn sm secondary" data-test>In thử</button><button type="button" class="btn sm secondary" data-del>Xóa</button></div></td>`;
    row.querySelector('[data-edit]').onclick = () => openPrinter(p);
    row.querySelector('[data-test]').onclick = () => testPrint(p);
    row.querySelector('[data-del]').onclick = () => removePrinter(p, users);
    return row;
  }));
}
function testPrint(p) {
  if (p.conn === 'lan' && p.addr.endsWith('.99')) { toast(`Không kết nối được ${p.addr}:${p.port}. Kiểm tra máy in đã bật và cùng mạng.`); return; }
  toast(`Đã gửi phiếu in thử tới ${p.name}.`);
}
function removePrinter(p, users) {
  if (users.length) { toast(`Máy in đang gán cho trạm ${users.join(', ')}. Gỡ khỏi trạm trước khi xóa.`); return; }
  ask(`Xóa máy in ${p.name}?`, 'Máy in bị gỡ khỏi chi nhánh. Hóa đơn sẽ không in ra máy này nữa.', 'Xóa máy in', () => { data.printers = data.printers.filter((x) => x !== p); toast(`Đã xóa máy in ${p.name}.`); });
}
function syncConn() {
  const lan = $('pconn').value === 'lan';
  show('addr-field', lan);
  show('port-field', lan);
}
function openPrinter(p) {
  editing = p ?? null;
  $('pdetail-title').textContent = p ? `Sửa máy in ${p.name}` : 'Thêm máy in';
  $('pname').value = p?.name ?? '';
  $('paddr').value = p?.addr ?? '';
  $('pport').value = p?.port ?? 9100;
  $('pcopies').value = p?.copies ?? 1;
  fill('pconn', CONNECTIONS, p?.conn ?? 'lan');
  fill('ppaper', PAPERS, p?.paper ?? '80');
  $('pconn').onchange = syncConn;
  for (const id of ['pname-err', 'paddr-err', 'pport-err']) { err(id, ''); }
  show('pform-err', false);
  syncConn();
  $('pdetail').showModal();
}
function readPrinter() {
  const lan = $('pconn').value === 'lan';
  const name = $('pname').value.trim();
  const port = Number($('pport').value);
  const dup = data.printers.some((p) => p !== editing && p.name.toLowerCase() === name.toLowerCase());
  err('pname-err', !name ? 'Nhập tên máy in.' : dup ? 'Tên máy in đã tồn tại.' : '');
  err('paddr-err', lan && !IP_PATTERN.test($('paddr').value.trim()) ? 'Nhập địa chỉ IP dạng 192.168.1.50.' : '');
  err('pport-err', lan && !(Number.isInteger(port) && port >= 1 && port <= 65535) ? 'Cổng từ 1 đến 65535.' : '');
  if (['pname-err', 'paddr-err', 'pport-err'].some((id) => !$(id).hidden)) { return null; }
  return { id: editing?.id ?? `p${Date.now()}`, name, conn: $('pconn').value, addr: lan ? $('paddr').value.trim() : '', port: lan ? port : 9100, paper: $('ppaper').value, copies: Number($('pcopies').value) || 1 };
}
$('pform').onsubmit = (event) => {
  event.preventDefault();
  const next = readPrinter();
  if (!next) { return; }
  if (editing) { Object.assign(editing, next); } else { data.printers.push(next); }
  $('pdetail').close();
  toast(`Đã lưu máy in ${next.name}.`);
  drawPrinters();
  drawStations();
  applyRole();
};
$('ptest').onclick = () => {
  const next = readPrinter();
  if (next) { testPrint(next); }
};
$('confirm-ok').onclick = () => { confirmAction?.(); $('confirm').close(); drawStations(); drawPrinters(); applyRole(); };
for (const b of document.querySelectorAll('[data-close]')) { b.onclick = () => $(b.dataset.close).close(); }
$('default-station').onchange = () => { data.defaultId = $('default-station').value; toast(`Đã đặt “${nameOf(data.stations, data.defaultId)}” làm trạm mặc định.`); drawStations(); applyRole(); };
$('add').onclick = () => (tab === 'stations' ? openStation(null) : openPrinter(null));
function setTab(next) {
  tab = next;
  for (const t of ['stations', 'printers']) {
    $(`tab-${t}`).setAttribute('aria-selected', String(t === next));
    $(`pane-${t}`).hidden = t !== next;
  }
  $('add').textContent = next === 'stations' ? 'Thêm trạm' : 'Thêm máy in';
  location.hash = next === 'printers' ? 'printers' : '';
}
for (const t of ['stations', 'printers']) { $(`tab-${t}`).onclick = () => setTab(t); }
function applyRole() {
  const note = ROLES[role].note;
  show('no-access', Boolean(note));
  $('no-access').className = `alert ${can() ? 'info' : 'warning'}`;
  $('no-access').textContent = note ?? '';
  $('who').textContent = ROLES[role].name;
  const lock = !can();
  for (const c of document.querySelectorAll('main .content button:not([role=tab]), main select, #add')) { c.disabled = lock || c.disabled; }
  $('add').disabled = lock;
  for (const c of document.querySelectorAll('#default-station-button')) { c.disabled = lock; }
}
function render() {
  const ready = !['loading', 'error'].includes(preview);
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  for (const id of ['pane-stations', 'pane-printers']) { $(id).dataset.ready = String(ready); }
  $('station-table').hidden = !ready;
  $('printer-table').hidden = !ready;
  for (const t of ['stations', 'printers']) { $(`pane-${t}`).hidden = t !== tab || !ready; }
  $('add').hidden = !ready;
  if (!ready) { return; }
  drawStations();
  drawPrinters();
  applyRole();
}
function setPreview(next) {
  preview = next;
  data = next === 'empty' ? { stations: [], printers: [], defaultId: '' } : seed();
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
setTab(location.hash === '#printers' ? 'printers' : 'stations');
setPreview('ok');
