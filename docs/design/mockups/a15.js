const $ = (id) => document.getElementById(id);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const show = (id, visible) => { $(id).hidden = !visible; };
const norm = (text) => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const esc = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const number = new Intl.NumberFormat('vi-VN');
const money = (value) => `${number.format(value)} đ`;
const ZONE = 'Asia/Ho_Chi_Minh';
const MOCK_LOCAL = '2026-12-20T14:30';
const OFFSET = '+07:00';
const MOCK_NOW = Date.parse(MOCK_LOCAL + OFFSET);
const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: ZONE });
const localClock = new Intl.DateTimeFormat('sv-SE', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: ZONE,
});
const asUTC = (local) => local ? new Date(local + OFFSET).toISOString() : null;
const asLocal = (utc) => utc ? localClock.format(new Date(utc)).replace(' ', 'T') : '';
const fmtDate = (utc) => dateTime.format(new Date(utc)).split(' ').reverse().join(' ');
const PAGE_SIZE = 5;
const BATCH_MAX = 500;
const PRIORITY_MAX = 1000;
const PRICE_MAX = 2_147_483_647;
const ROUND_UNIT = 1000;
const SAVE_DELAY = 450;
const TOAST_DURATION = 2400;
const MANAGER_BRANCH = 'q7';
const ORG_PERMISSION = 'Cần quyền toàn tổ chức';
const BRANCHES = [
  { id: 'tt', name: 'CN Trung tâm', address: '12 Lê Lợi, phường Bến Nghé, Quận 1, TP.HCM' },
  { id: 'q7', name: 'CN Quận 7', address: '88 Nguyễn Thị Thập, phường Tân Phú, Quận 7, TP.HCM' },
  { id: 'td', name: 'CN Thủ Đức', address: '5 Võ Văn Ngân, phường Linh Chiểu, TP. Thủ Đức' },
];
const VARIANTS = [
  ['CF-SUA-M', 'Cà phê sữa đá', 'Size M', 'Cà phê', 35000],
  ['CF-SUA-L', 'Cà phê sữa đá', 'Size L', 'Cà phê', 42000],
  ['TR-DAO-L', 'Trà đào', 'Size L', 'Trà', 42000],
  ['AT-TRANG-M', 'Áo thun', 'Trắng / M', 'Đồ lưu niệm', 180000],
  ['AT-DEN-L', 'Áo thun', 'Đen / L', 'Đồ lưu niệm', 185000],
  ['DV-CAT', 'Cắt tóc nam', 'Gói tiêu chuẩn', 'Dịch vụ', 80000],
  ['DV-CAT-GOI', 'Cắt tóc nam', 'Cắt + gội', 'Dịch vụ', 110000],
].map(([sku, name, options, category, basePrice]) => ({ sku, name, options, category, basePrice }));
const variants = new Map(VARIANTS.map((variant) => [variant.sku, variant]));
const sampleBook = ([id, name, branchId, priority, from, to, isActive, items]) => ({
  id, name, branchId, priority, validFrom: asUTC(from), validTo: asUTC(to), isActive, items: { ...items },
});
const books = [
  ['01', 'Giá chung', null, 10, '', '', true, { 'CF-SUA-M': 34000, 'AT-TRANG-M': 175000, 'DV-CAT': 79000 }],
  ['02', 'Giá CN Quận 7', 'q7', 10, '', '', true, { 'CF-SUA-M': 36000, 'CF-SUA-L': 44000, 'AT-TRANG-M': 179000, 'DV-CAT': 85000 }],
  ['03', 'Happy hour · 20/12', 'q7', 30, '2026-12-20T14:00', '2026-12-20T16:00', true, { 'CF-SUA-M': 29000, 'CF-SUA-L': 35000 }],
  ['04', 'Ưu đãi cuối tuần · 20/12', 'tt', 20, '2026-12-20T00:00', '2026-12-21T00:00', true, { 'AT-TRANG-M': 149000, 'DV-CAT': 69000 }],
  ['05', 'Giá đầu năm', 'td', 12, '2027-01-01T00:00', '', true, { 'DV-CAT': 90000 }],
  ['06', 'Ưu đãi khai trương', 'q7', 40, '2026-12-10T00:00', '2026-12-15T00:00', true, { 'CF-SUA-M': 26000 }],
  ['07', 'Giá thử tháng 12', null, 50, '', '', false, { 'CF-SUA-M': 25000, 'AT-TRANG-M': 150000 }],
].map(sampleBook);
const collision = sampleBook(['08', 'Phụ giá đồ uống · Quận 7', 'q7', 30, '2026-12-20T13:00', '2026-12-20T17:00', true, { 'CF-SUA-M': 31000 }]);
/* enum hệ thống */
const STATUS = { active: 'Đang hiệu lực', upcoming: 'Sắp tới', expired: 'Đã hết hạn', off: 'Đã tắt' };
const BULK_METHODS = [['decrease', 'Giảm theo %'], ['increase', 'Tăng theo %'], ['fixed', 'Đặt giá cố định']];
const ROUND_MODES = [['unit', 'Đến đồng'], ['thousand', 'Đến 1.000 đ gần nhất']];
const VIEWS = { ok: '', loading: '', error: '', empty: '', 'save-error': '#detail/02', collision: '' };
const readAll = () => preview === 'collision' ? [books[0], books[1], books[2], collision, ...books.slice(3)] : books;
const canRead = (book) => !manager || book.branchId === null || book.branchId === MANAGER_BRANCH;
const canEdit = (book) => !manager || book.branchId === MANAGER_BRANCH;
const writable = () => draft && canEdit(draft) && !saving;
const branchName = (id) => BRANCHES.find((branch) => branch.id === id)?.name ?? 'Giá chung';
const optionList = (list) => list.map(({ id, name }) => [id, name]);
const branchOptions = () => optionList(manager ? BRANCHES.filter(({ id }) => id === MANAGER_BRANCH) : BRANCHES);
const variantLabel = ({ name, options, sku }) => `${name} · ${options} · ${sku}`;
let preview = 'ok';
let manager = false;
let route = '';
let draft = null;
let dirty = false;
let saving = false;
let shown = PAGE_SIZE;
let filter = 'all';
let nextId = 9;
let pendingConfirm = null;
let toastTimer;
let selected = new Set();
let picked = new Set();
let pasteRows = [];
let bulkRows = [];

function statusOf(book, time) {
  if (!book.isActive) { return 'off'; }
  if (book.validFrom && time < Date.parse(book.validFrom)) { return 'upcoming'; }
  if (book.validTo && time >= Date.parse(book.validTo)) { return 'expired'; }
  return 'active';
}
function compare(a, b) {
  return b.priority - a.priority || Number(b.branchId !== null) - Number(a.branchId !== null) || a.id.localeCompare(b.id);
}
function conflictText(book, source) {
  const conflicts = source.filter((other) => other.id !== book.id && other.branchId === book.branchId &&
    other.priority === book.priority && statusOf(other, MOCK_NOW) === 'active' &&
    Object.keys(book.items).some((sku) => Object.hasOwn(other.items, sku)));
  return conflicts.map((other) => {
    const winner = compare(book, other) < 0 ? book : other;
    const skus = Object.keys(book.items).filter((sku) => Object.hasOwn(other.items, sku));
    return `Trùng với “${other.name}” (${skus.join(', ')}). Giữa hai bảng, “${winner.name}” thắng vì có ID nhỏ hơn (${winner.id}).`;
  }).join(' ');
}
function fillSelect(id, options, value, disabled = false) {
  const select = $(id);
  select.replaceChildren(...options.map(([key, title]) => new Option(title, key)));
  if (value !== undefined) { select.value = value; }
  select.disabled = disabled;
  if (select.sync) { select.sync(); } else { enhanceSelect(select); }
}
function updateBranches() {
  fillSelect('branch-filter', [['all', 'Tất cả phạm vi'], ['', 'Giá chung'], ...branchOptions()], 'all');
  fillSelect('sim-branch', branchOptions(), manager ? MANAGER_BRANCH : BRANCHES[0].id);
}
function drawList() {
  const source = preview === 'empty' ? [] : readAll().filter(canRead);
  const query = norm($('search').value);
  const scope = $('branch-filter').value;
  const matches = source.filter((book) => norm(book.name).includes(query) &&
    (scope === 'all' || scope === (book.branchId ?? '')) &&
    (filter === 'all' || statusOf(book, MOCK_NOW) === filter));
  const ready = !['loading', 'error'].includes(preview);
  const page = matches.slice(0, shown);
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  show('list-meta', ready);
  show('books-table', ready && page.length > 0);
  show('empty', ready && page.length === 0);
  show('more', ready && matches.length > page.length);
  $('empty').textContent = source.length ? 'Không có bảng giá khớp bộ lọc.' : 'Chưa có bảng giá. Chọn “Thêm bảng giá” để bắt đầu.';
  $('list-count').textContent = `Hiển thị ${page.length}/${matches.length} bảng giá`;
  $('book-rows').innerHTML = ready ? page.map((book) => bookRow(book, source)).join('') : '';
  for (const button of $$('#status-filter button')) {
    button.setAttribute('aria-pressed', String(button.dataset.status === filter));
  }
}
function bookRow(book, source) {
  const state = statusOf(book, MOCK_NOW);
  const overlap = state === 'active' ? conflictText(book, source) : '';
  const range = `${book.validFrom ? fmtDate(book.validFrom) : 'Không giới hạn'} → ${book.validTo ? fmtDate(book.validTo) : 'không giới hạn'}`;
  const button = book.isActive ? 'Tắt' : 'Bật';
  const blocked = !canEdit(book);
  const tip = `conflict-${book.id}`;
  return `<tr data-book="${book.id}">
    <th scope="row"><a class="book-link" href="#detail/${book.id}">${esc(book.name)}</a></th>
    <td>${branchName(book.branchId)}</td>
    <td><span>${range}</span><div class="badges"><span class="badge ${state}">${STATUS[state]}</span>
    ${overlap ? `<button type="button" class="badge conflict" data-tip="${tip}" title="${esc(overlap)}" aria-expanded="false" aria-controls="${tip}" aria-describedby="${tip}">Trùng ưu tiên</button>` : ''}</div>
    ${overlap ? `<p class="hint collision-tip" id="${tip}" role="tooltip" hidden>${esc(overlap)}</p>` : ''}</td>
    <td class="num">${number.format(book.priority)}</td><td class="num">${Object.keys(book.items).length}</td>
    <td><button type="button" class="btn sm secondary" data-toggle="${book.id}" aria-label="${button} bảng giá ${esc(book.name)}" ${blocked ? `disabled title="${ORG_PERMISSION}" aria-describedby="permission-${book.id}"` : ''}>${button}</button>
    ${blocked ? `<small class="hint sub" id="permission-${book.id}">${ORG_PERMISSION}</small>` : ''}</td></tr>`;
}
function onBookClick(event) {
  const tip = event.target.closest('[data-tip]');
  if (tip) {
    const open = tip.getAttribute('aria-expanded') !== 'true';
    tip.setAttribute('aria-expanded', String(open));
    show(tip.dataset.tip, open);
    return;
  }
  const toggle = event.target.closest('[data-toggle]');
  const row = event.target.closest('[data-book]');
  if (toggle) { toggleBook(toggle.dataset.toggle); return; }
  if (!row || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) { return; }
  event.preventDefault();
  navigate(`#detail/${row.dataset.book}`);
}
function confirmAction({ title, message, label, run }) {
  pendingConfirm = run;
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = message;
  $('confirm-ok').textContent = label;
  $('confirm').showModal();
}
function toggleBook(id) {
  const book = readAll().find((entry) => entry.id === id);
  if (!book || !canEdit(book)) { return; }
  const action = book.isActive ? 'Tắt' : 'Bật';
  confirmAction({
    title: `${action} bảng giá?`, label: action, message: `“${book.name}” sẽ ${book.isActive ? 'ngừng tham gia' : 'tham gia'} tính giá theo khoảng hiệu lực đã đặt.`,
    run() {
      book.isActive = !book.isActive;
      drawList();
      document.querySelector(`[data-toggle="${id}"]`)?.focus();
      toast(`Đã ${action.toLowerCase()} bảng giá.`);
    },
  });
}
function leave(run) {
  if (saving) { return; }
  if (!dirty) { run(); return; }
  confirmAction({
    title: 'Rời trang chỉnh sửa?', message: 'Các thay đổi chưa lưu sẽ mất.', label: 'Bỏ thay đổi', run,
  });
}
function navigate(hash) {
  if (hash === route) { return; }
  leave(() => {
    history.pushState(null, '', hash || location.pathname + location.search);
    openRoute(hash, true);
  });
}
function openRoute(hash, focus = false) {
  const id = hash.match(/^#detail\/([\w-]+)$/)?.[1] ?? (hash === '#detail' ? '01' : null);
  const saved = readAll().find((book) => book.id === id && canRead(book));
  draft = saved ? { ...saved, items: { ...saved.items } } : null;
  if (id === 'new') {
    draft = { id, name: '', branchId: manager ? MANAGER_BRANCH : null, validFrom: null, validTo: null, priority: 0, isActive: true, items: {} };
  }
  route = hash;
  dirty = preview === 'save-error' && Boolean(draft) && canEdit(draft);
  selected = new Set();
  show('detail-view', Boolean(draft));
  show('list-view', !draft);
  if (draft) { drawDetail(); } else { drawList(); }
  document.querySelector('main').scrollTop = 0;
  if (focus) { $(draft ? 'detail-title' : 'list-title').focus(); }
}
function drawDetail() {
  $('detail-title').textContent = draft.id === 'new' ? 'Thêm bảng giá' : draft.name;
  $('detail-crumb').textContent = draft.id === 'new' ? 'Thêm mới' : 'Chi tiết';
  $('name').value = draft.name;
  $('valid-from').value = asLocal(draft.validFrom);
  $('valid-to').value = asLocal(draft.validTo);
  $('priority').value = draft.priority;
  $('enabled').checked = draft.isActive;
  const common = manager && draft.branchId !== null ? [] : [['', 'Giá chung (mọi chi nhánh)']];
  fillSelect('book-branch', [...common, ...branchOptions()], draft.branchId ?? '', !canEdit(draft));
  updateBranchAddress();
  for (const id of ['name', 'valid-to', 'priority']) { fieldError(id, ''); }
  show('save-error', false);
  drawItems();
  updateControls();
  if (preview === 'save-error' && canEdit(draft)) { showSaveError(); }
}
function updateBranchAddress() {
  $('branch-address').textContent = BRANCHES.find(({ id }) => id === $('book-branch').value)?.address ?? 'Dùng chung cho mọi chi nhánh.';
}
function updateControls() {
  show('read-only', !canEdit(draft));
  show('dirty', dirty);
  const locked = !writable();
  for (const id of ['book-fields', 'save', 'paste-open', 'pick-open', 'select-all', 'bulk-open']) {
    $(id).disabled = locked;
  }
  for (const control of $$('#item-rows input, #item-rows button')) { control.disabled = locked; }
  for (const control of $$('#review button, #manager, #back')) { control.disabled = saving; }
  $('save').textContent = saving ? 'Đang lưu…' : 'Lưu';
}
function markDirty() {
  dirty = true;
  show('dirty', true);
  show('save-error', false);
}
function fieldError(id, message) {
  const field = $(id);
  const error = $(`${id}-error`);
  field.setAttribute('aria-invalid', String(Boolean(message)));
  error.textContent = message;
  error.hidden = !message;
}
function parsePrice(raw) {
  const text = String(raw).trim();
  if (/^\d+$/.test(text) || /^\d{1,3}(\.\d{3})+$/.test(text)) {
    const value = Number(text.replaceAll('.', ''));
    if (value <= PRICE_MAX) { return value; }
  }
  return null;
}
const PRICE_ERROR = 'Nhập số nguyên từ 0 đến 2.147.483.647 đ.';
function difference(variant, value) {
  if (value === null) { return ['—', '']; }
  const delta = (value - variant.basePrice) / variant.basePrice * 100;
  const formatted = number.format(Math.round(delta * 10) / 10);
  return [`${delta > 0 ? '+' : ''}${formatted}%`, delta > 0 ? 'price-up' : delta < 0 ? 'price-down' : ''];
}
function itemRow(sku) {
  const variant = variants.get(sku);
  const value = parsePrice(draft.items[sku]);
  const [delta, color] = difference(variant, value);
  const id = `price-${sku}`;
  return `<tr>
    <td><input type="checkbox" data-item="${sku}" aria-label="Chọn ${sku}" ${selected.has(sku) ? 'checked' : ''} /></td>
    <th scope="row"><b>${variant.name}</b><small class="hint sub">${sku} · ${variant.options}</small></th>
    <td class="money">${money(variant.basePrice)}</td>
    <td class="num"><label class="sr-only" for="${id}">Giá trong bảng (đồng) · ${sku}</label>
    <input class="price-input" id="${id}" data-price="${sku}" inputmode="numeric" value="${esc(value === null ? draft.items[sku] : number.format(value))}" aria-describedby="${id}-error" aria-invalid="${value === null}" />
    <small class="field-error" id="${id}-error" ${value === null ? '' : 'hidden'}>${PRICE_ERROR}</small></td>
    <td class="num ${color}" id="delta-${sku}">${delta}</td>
    <td><button type="button" class="btn sm ghost remove" data-remove="${sku}" aria-label="Xóa dòng ${sku}">Xóa</button></td></tr>`;
}
function drawItems() {
  const skus = Object.keys(draft.items);
  $('item-count').textContent = `${skus.length} dòng giá · Đơn vị đồng (VND)`;
  $('item-rows').innerHTML = skus.map(itemRow).join('');
  show('item-table', skus.length > 0);
  show('items-empty', skus.length === 0);
  updateSelection();
  updateControls();
}
function updateSelection() {
  const total = Object.keys(draft.items).length;
  $('select-all').checked = total > 0 && selected.size === total;
  $('select-all').indeterminate = selected.size > 0 && selected.size < total;
  $('selected-count').textContent = `Đã chọn ${selected.size} dòng`;
  show('selection', selected.size > 0 && canEdit(draft));
}
function editPrice(input) {
  const sku = input.dataset.price;
  if (!sku || !writable()) { return; }
  draft.items[sku] = input.value;
  const value = parsePrice(input.value);
  fieldError(input.id, value === null ? PRICE_ERROR : '');
  const [delta, color] = difference(variants.get(sku), value);
  const cell = $(`delta-${sku}`);
  cell.textContent = delta;
  cell.className = `num ${color}`;
  markDirty();
}
function validateBook() {
  const name = $('name').value.trim();
  const from = $('valid-from').value;
  const to = $('valid-to').value;
  const priority = parsePrice($('priority').value);
  fieldError('name', name ? '' : 'Nhập tên bảng giá.');
  fieldError('valid-to', from && to && from >= to ? 'Kết thúc phải sau bắt đầu.' : '');
  fieldError('priority', priority === null || priority > PRIORITY_MAX ? 'Nhập số nguyên từ 0 đến 1.000.' : '');
  for (const input of $$('[data-price]')) { fieldError(input.id, parsePrice(input.value) === null ? PRICE_ERROR : ''); }
  const invalid = $('book-form').querySelector('[aria-invalid=true]');
  if (invalid) { invalid.focus(); return null; }
  return { ...draft, name, branchId: $('book-branch').value || null, validFrom: asUTC(from), validTo: asUTC(to),
    priority, isActive: $('enabled').checked, items: Object.fromEntries(Object.entries(draft.items).map(([sku, value]) => [sku, parsePrice(value)])) };
}
function showSaveError() {
  $('save-error').textContent = 'Không lưu được bảng giá. Kiểm tra ô giá được đánh dấu và thử lưu lại.';
  show('save-error', true);
  const input = $('item-rows').querySelector('[data-price]');
  if (input) { fieldError(input.id, 'Chưa lưu được giá của biến thể này.'); }
}
async function save(event) {
  event.preventDefault();
  if (!writable()) { return; }
  const updated = validateBook();
  if (!updated || !canEdit(updated)) { return; }
  saving = true;
  show('save-error', false);
  updateControls();
  await new Promise((resolve) => setTimeout(resolve, SAVE_DELAY));
  saving = false;
  if (preview === 'save-error') { showSaveError(); updateControls(); return; }
  const previous = readAll().find((book) => book.id === draft.id);
  if (previous) {
    Object.assign(previous, updated);
  } else {
    updated.id = String(nextId++).padStart(2, '0');
    books.unshift(updated);
  }
  const hash = `#detail/${updated.id}`;
  history.replaceState(null, '', hash);
  openRoute(hash, true);
  toast('Đã lưu bảng giá.');
}
function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').classList.add('show');
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), TOAST_DURATION);
}
function addPrices(rows, dialogId, returnId) {
  if (!writable()) { return; }
  for (const [sku, value] of rows) { draft.items[sku] = value; }
  $(dialogId).close();
  markDirty();
  drawItems();
  $(returnId).focus();
  toast(`Đã cập nhật ${rows.length} dòng trong bản nháp.`);
}
function drawPicker() {
  const query = norm($('variant-search').value);
  const category = $('category').value;
  const list = VARIANTS.filter((variant) => norm(variantLabel(variant)).includes(query) && (!category || variant.category === category));
  $('variant-list').innerHTML = list.map((variant) => {
    const { sku, name, options, basePrice } = variant;
    const exists = Object.hasOwn(draft.items, sku);
    return `<label class="pick-row"><input type="checkbox" value="${sku}" ${exists ? 'disabled' : ''} ${exists || picked.has(sku) ? 'checked' : ''} />
      <span><b>${name}</b><small class="hint sub">${sku} · ${options}${exists ? ' · Đã có trong bảng' : ''}</small></span><span class="money">${money(basePrice)}</span></label>`;
  }).join('') || '<p class="empty">Không tìm thấy biến thể phù hợp.</p>';
  updatePickerButton();
}
function updatePickerButton() {
  $('pick-apply').disabled = picked.size === 0;
  $('pick-apply').textContent = picked.size ? `Thêm ${picked.size} biến thể` : 'Thêm đã chọn';
}
function inspectPasteLine(line, seen) {
  const [rawSku, rawPrice, ...extra] = line.trim().split(/\s+/);
  const sku = rawSku.toUpperCase();
  const problems = [];
  const price = parsePrice(rawPrice ?? '');
  if (!variants.has(sku)) { problems.push(`SKU “${sku}” không tồn tại.`); }
  if (seen.has(sku)) { problems.push(`SKU “${sku}” bị lặp.`); }
  if (price === null) { problems.push(PRICE_ERROR); }
  if (extra.length) { problems.push('Mỗi dòng chỉ gồm một SKU và một giá.'); }
  seen.add(sku);
  return { row: [sku, price], problems };
}
function checkPaste() {
  const source = $('paste-text').value.split(/\r?\n/).map((line, index) => ({ line, index })).filter(({ line }) => line.trim());
  const seen = new Set();
  const errors = [];
  if (source.length > BATCH_MAX) { errors.push(`Có ${source.length} dòng. Mỗi lần chỉ nhập tối đa ${BATCH_MAX} dòng.`); }
  if (!source.length) { errors.push('Nhập ít nhất một dòng SKU và giá.'); }
  pasteRows = source.slice(0, BATCH_MAX).map(({ line, index }) => {
    const { row, problems } = inspectPasteLine(line, seen);
    if (problems.length) { errors.push(`Dòng ${index + 1} · ${problems.join(' ')}`); }
    return row;
  });
  $('paste-errors').innerHTML = errors.map((error) => `<li>${esc(error)}</li>`).join('');
  show('paste-errors', errors.length > 0);
  show('paste-result', true);
  $('paste-result').textContent = errors.length ? 'Sửa các lỗi bên dưới rồi kiểm tra lại.' : `${pasteRows.length} dòng hợp lệ. Có thể áp dụng vào bản nháp.`;
  $('paste-text').setAttribute('aria-invalid', String(errors.length > 0));
  $('paste-apply').disabled = errors.length > 0;
}
function resetPaste() {
  pasteRows = [];
  show('paste-errors', false);
  show('paste-result', false);
  $('paste-text').setAttribute('aria-invalid', 'false');
  $('paste-apply').disabled = true;
}
function resetBulk() {
  bulkRows = [];
  const labels = { decrease: 'Tỷ lệ giảm (%)', increase: 'Tỷ lệ tăng (%)', fixed: 'Giá cố định (đồng)' };
  $('bulk-value-label').textContent = labels[$('bulk-method').value];
  show('bulk-table', false);
  fieldError('bulk-value', '');
  $('bulk-apply').disabled = true;
}
function calculateBulk() {
  const method = $('bulk-method').value;
  const raw = $('bulk-value').value.trim();
  const rate = /^\d+([,.]\d+)?$/.test(raw) ? Number(raw.replace(',', '.')) : NaN;
  const amount = method === 'fixed' ? parsePrice(raw) : rate;
  if (amount === null || !Number.isFinite(amount) || (method === 'decrease' && amount > 100)) {
    fieldError('bulk-value', method === 'fixed' ? PRICE_ERROR : 'Nhập tỷ lệ hợp lệ. Khi giảm, tỷ lệ tối đa là 100%.');
    $('bulk-value').focus();
    return;
  }
  const unit = $('bulk-round').value === 'thousand' ? ROUND_UNIT : 1;
  const factor = 1 + amount / 100 * (method === 'decrease' ? -1 : 1);
  const rows = [...selected].map((sku) => {
    const current = parsePrice(draft.items[sku]);
    if (current === null) { return [sku, null]; }
    const target = method === 'fixed' ? amount : current * factor;
    return [sku, Math.round(target / unit) * unit];
  });
  if (rows.some(([, price]) => price === null || price > PRICE_MAX)) {
    fieldError('bulk-value', 'Kiểm tra giá hiện tại hoặc giảm mức điều chỉnh để giá mới nằm trong giới hạn.');
    return;
  }
  bulkRows = rows;
  $('bulk-rows').innerHTML = rows.map(([sku, price]) =>
    `<tr><th scope="row">${sku}</th><td class="money">${money(parsePrice(draft.items[sku]))}</td><td class="money">${money(price)}</td></tr>`).join('');
  show('bulk-table', true);
  $('bulk-apply').disabled = false;
}
function exclusion(book, { branch, time, sku, winner }) {
  const status = statusOf(book, time);
  if (status !== 'active') { return STATUS[status]; }
  if (book.branchId !== null && book.branchId !== branch) { return 'Khác chi nhánh'; }
  if (!Object.hasOwn(book.items, sku)) { return 'Không có biến thể này'; }
  if (!winner) { return ''; }
  if (book.priority < winner.priority) { return 'Ưu tiên thấp hơn'; }
  if (book.branchId === null && winner.branchId !== null) { return 'Bảng chung thua bảng chi nhánh'; }
  return 'ID lớn hơn khi cùng ưu tiên và cùng phạm vi';
}
function runSimulation() {
  const local = $('sim-time').value;
  fieldError('sim-time', local ? '' : 'Chọn thời điểm tính giá.');
  if (!local) { clearSimulation(); $('sim-time').focus(); return; }
  const context = { branch: $('sim-branch').value, time: Date.parse(local + OFFSET), sku: $('sim-variant').value };
  const source = preview === 'empty' ? [] : readAll().filter(canRead);
  const winner = source.filter((book) => !exclusion(book, context)).sort(compare)[0];
  const price = winner?.items[context.sku] ?? variants.get(context.sku).basePrice;
  $('sim-result').innerHTML = `<div class="sim-winner section-head"><span>Giá áp dụng · <b>${esc(winner?.name ?? 'Giá gốc của biến thể')}</b></span><strong class="money">${money(price)}</strong></div>`;
  const rejected = source.filter((book) => book !== winner);
  $('sim-rows').innerHTML = rejected.map((book) =>
    `<tr><th scope="row">${esc(book.name)}</th><td>${exclusion(book, { ...context, winner })}</td></tr>`).join('');
  show('sim-exclusions', rejected.length > 0);
}
function clearSimulation() {
  $('sim-result').textContent = '';
  show('sim-exclusions', false);
}
function setPreview(mode) {
  leave(() => {
    preview = mode;
    filter = 'all';
    $('search').value = '';
    $('branch-filter').value = 'all';
    $('branch-filter').sync();
    shown = PAGE_SIZE;
    for (const button of $$('#review button')) { button.setAttribute('aria-pressed', String(button.dataset.preview === mode)); }
    const hash = VIEWS[mode];
    if (hash !== route) { history.pushState(null, '', hash || location.pathname + location.search); }
    openRoute(hash, true);
  });
}
function changeRole() {
  const role = $('manager').checked;
  $('manager').checked = manager;
  leave(() => {
    manager = role;
    $('manager').checked = role;
    $('view-as').textContent = role ? 'Quản lý một chi nhánh' : 'Chủ cửa hàng';
    $('role-name').textContent = role ? 'Quản lý CN Quận 7' : 'Chủ cửa hàng';
    const name = branchName(role ? MANAGER_BRANCH : BRANCHES[0].id);
    $('status-branch').textContent = name;
    $('chrome-branch').lastElementChild.textContent = name;
    updateBranches();
    if (draft && draft.id !== 'new' && !canRead(draft)) {
      history.replaceState(null, '', location.pathname + location.search);
      openRoute('', true);
    } else {
      openRoute(route);
    }
  });
}
function bindList() {
  const refilter = () => { shown = PAGE_SIZE; drawList(); };
  $('search').oninput = $('branch-filter').onchange = refilter;
  $('status-filter').onclick = (event) => {
    if (event.target.dataset.status) { filter = event.target.dataset.status; refilter(); }
  };
  $('load-more').onclick = () => { shown += PAGE_SIZE; drawList(); };
  $('book-rows').onclick = onBookClick;
  $('book-rows').onkeydown = (event) => {
    if (event.key === 'Escape' && event.target.dataset.tip) {
      event.target.setAttribute('aria-expanded', 'false');
      show(event.target.dataset.tip, false);
    }
  };
  $('retry').onclick = () => setPreview('ok');
  $('add').onclick = () => navigate('#detail/new');
  $('review').onclick = (event) => {
    if (event.target.dataset.preview) { setPreview(event.target.dataset.preview); }
  };
}
function bindEditor() {
  $('book-form').onsubmit = save;
  $('book-fields').oninput = (event) => {
    if (!writable() || event.target.matches('select')) { return; }
    if (['name', 'valid-to', 'priority'].includes(event.target.id)) { fieldError(event.target.id, ''); }
    if (event.target.id === 'valid-from') { fieldError('valid-to', ''); }
    markDirty();
  };
  $('book-branch').onchange = () => { updateBranchAddress(); markDirty(); };
  $('item-rows').oninput = (event) => editPrice(event.target);
  $('item-rows').onfocusout = (event) => {
    if (!event.target.dataset.price) { return; }
    const value = parsePrice(event.target.value);
    if (value !== null) { event.target.value = number.format(value); }
  };
  $('item-rows').onchange = (event) => {
    const sku = event.target.dataset.item;
    if (!sku) { return; }
    if (event.target.checked) { selected.add(sku); } else { selected.delete(sku); }
    updateSelection();
  };
  $('select-all').onchange = () => {
    selected = new Set($('select-all').checked ? Object.keys(draft.items) : []);
    for (const input of $$('[data-item]')) { input.checked = selected.has(input.dataset.item); }
    updateSelection();
  };
  $('item-rows').onclick = (event) => {
    const sku = event.target.closest('[data-remove]')?.dataset.remove;
    if (!sku || !writable()) { return; }
    delete draft.items[sku];
    selected.delete(sku);
    markDirty();
    drawItems();
    ($('item-rows').querySelector('[data-remove]') ?? $('pick-open')).focus();
  };
}
function bindDialogs() {
  for (const button of $$('[data-close]')) { button.onclick = () => $(button.dataset.close).close(); }
  $('confirm-ok').onclick = () => { const run = pendingConfirm; $('confirm').close(); run?.(); };
  $('pick-open').onclick = () => {
    picked = new Set();
    $('variant-search').value = '';
    $('category').value = '';
    $('category').sync();
    drawPicker();
    $('pick').showModal();
  };
  $('variant-search').oninput = $('category').onchange = drawPicker;
  $('variant-list').onchange = (event) => {
    if (event.target.checked) { picked.add(event.target.value); } else { picked.delete(event.target.value); }
    updatePickerButton();
  };
  $('pick-apply').onclick = () => addPrices([...picked].map((sku) => [sku, variants.get(sku).basePrice]), 'pick', 'pick-open');
  $('paste-open').onclick = () => { $('paste-text').value = ''; resetPaste(); $('paste').showModal(); };
  $('paste-text').oninput = resetPaste;
  $('paste-check').onclick = checkPaste;
  $('paste-apply').onclick = () => addPrices(pasteRows, 'paste', 'paste-open');
  $('bulk-open').onclick = () => {
    $('bulk-value').value = '';
    $('bulk-count').textContent = `Đã chọn ${selected.size} dòng giá`;
    resetBulk();
    $('bulk').showModal();
  };
  $('bulk-value').oninput = $('bulk-method').onchange = $('bulk-round').onchange = resetBulk;
  $('bulk-preview').onclick = calculateBulk;
  $('bulk-apply').onclick = () => { addPrices(bulkRows, 'bulk', 'bulk-open'); };
  $('simulate').onclick = () => { $('simulator').showModal(); runSimulation(); };
  $('simulate-run').onclick = runSimulation;
  $('sim-branch').onchange = $('sim-time').oninput = $('sim-variant').onchange = clearSimulation;
}
function bindShell() {
  const toggleMenu = (compact) => {
    $('app').classList.toggle('compact', compact);
    $('menu').setAttribute('aria-expanded', String(!compact));
  };
  const narrow = matchMedia('(max-width: 54rem)');
  toggleMenu(narrow.matches);
  narrow.addEventListener('change', (event) => toggleMenu(event.matches));
  $('menu').onclick = () => toggleMenu(!$('app').classList.contains('compact'));
  $('theme').onclick = () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  };
  $('manager').onchange = changeRole;
  $('back').onclick = () => navigate('');
  $('crumb-books').onclick = $('nav-books').onclick = (event) => { event.preventDefault(); navigate(''); };
  addEventListener('hashchange', () => {
    const next = location.hash;
    if (!dirty && !saving) { openRoute(next, true); return; }
    history.replaceState(null, '', route || location.pathname + location.search);
    navigate(next);
  });
  addEventListener('beforeunload', (event) => {
    if (dirty || saving) { event.preventDefault(); event.returnValue = true; }
  });
}
$('mock-clock').dateTime = asUTC(MOCK_LOCAL);
$('mock-clock').textContent = fmtDate(asUTC(MOCK_LOCAL));
$('sim-time').value = MOCK_LOCAL;
$('pick-manage').innerHTML = ManageLink.html('product');
fillSelect('category', [['', 'Tất cả danh mục'], ...[...new Set(VARIANTS.map(({ category }) => category))].map((name) => [name, name])]);
fillSelect('sim-variant', VARIANTS.map((variant) => [variant.sku, variantLabel(variant)]));
fillSelect('bulk-method', BULK_METHODS);
fillSelect('bulk-round', ROUND_MODES, 'thousand');
updateBranches();
bindList();
bindEditor();
bindDialogs();
bindShell();
openRoute(location.hash);
