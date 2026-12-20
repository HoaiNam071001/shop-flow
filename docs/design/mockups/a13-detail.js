const PRODUCTS = '../../../apps/web/public/demo/products/';
/* enum hệ thống */
const STATUSES = { draft: 'Nháp', active: 'Đang bán', discontinued: 'Ngừng bán' };
const TRANSITIONS = { draft: ['active'], active: ['discontinued'], discontinued: ['active'] };
const MAX_OPTIONS = 3;
const MAX_MODIFIERS = 20;
const MAX_VARIANTS = 100;
const VAT_SCALE = 100;
const SAVE_DELAY = 500;
const TOAST_MS = 2400;
const SKU = /^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/;
const BARCODE = /^[A-Za-z0-9-]{4,32}$/;
const VND = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const TABS = $$('[role=tab]');
const STATES = $$('[data-state]').map((button) => button.dataset.state);
const DEFAULT_SAMPLE = 'fnb';
const BEHAVIOR_TABS = {
  has_options: { tab: 'options', label: 'Có tùy chọn' },
  track_lot: { tab: 'lot', label: 'Theo dõi lô', mount: mountLot },
  track_serial: { tab: 'serial', label: 'Theo dõi serial', mount: mountSerial },
  needs_kitchen: { tab: 'kitchen', label: 'Cần bếp', mount: mountKitchen },
  is_service: { tab: 'service', label: 'Là dịch vụ', mount: mountService },
};
let product;
let sampleId;
let isFixture;
let activeTab = 'general';
let mountedModules = {};
let snapshot;
let savedStatus;
let isNew;
let state;
let saving = false;
let changed = false;
let showErrors = false;
let touched = new Set();
let nextVariant = 0;
let leaveAction;
let toastTimer;

function setTab(id, focus = false) {
  closeDropdowns();
  activeTab = id;
  for (const tab of TABS) {
    const selected = !tab.hidden && tab.getAttribute('aria-controls') === id;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    $(tab.getAttribute('aria-controls')).hidden = !selected;
    if (selected && focus) { tab.focus(); }
  }
  $('workspace').scrollTop = 0;
}
for (const tab of TABS) {
  tab.onclick = () => setTab(tab.getAttribute('aria-controls'));
  tab.onkeydown = (event) => {
    const visible = TABS.filter((button) => !button.hidden);
    const index = visible.indexOf(tab);
    const keys = { ArrowLeft: (index + visible.length - 1) % visible.length, ArrowRight: (index + 1) % visible.length, Home: 0, End: visible.length - 1 };
    if (!Object.hasOwn(keys, event.key)) { return; }
    event.preventDefault();
    setTab(visible[keys[event.key]].getAttribute('aria-controls'), true);
  };
}

const hasBehavior = (key) => TYPES[product.type].behaviors.includes(key);
function drawBehaviors() {
  const behaviors = TYPES[product.type].behaviors;
  $('behavior-chips').innerHTML = behaviors.map((key) => `<li class="badge">${BEHAVIOR_TABS[key].label}</li>`).join('')
    || '<li class="hint">Chưa bật hành vi nào.</li>';
  const ctx = {
    update: () => { drawVariants(); refresh(); },
    notify,
    variants: () => product.variants,
    variantLabel,
    name: () => product.name,
    status: () => product.status,
    editVariant: openVariant,
  };
  mountedModules = {};
  for (const [key, { tab, mount }] of Object.entries(BEHAVIOR_TABS)) {
    const enabled = behaviors.includes(key);
    $(`tab-${tab}`).hidden = !enabled;
    if (mount && enabled) { mountedModules[tab] = mount($(tab), product.modules[tab], ctx); }
    else if (mount) { $(tab).replaceChildren(); }
  }
  if ($(`tab-${activeTab}`).hidden) {
    setTab('general', true);
    notify('Loại mới không có tab này. Đã quay về Thông tin chung.');
  } else { setTab(activeTab); }
}

function https(value) {
  if (!/^https:\/\/[^/\s\\?#][^\s\\]*$/.test(value)) { return false; }
  return URL.canParse(value);
}
function validImage(value) { return value.length <= 2048 && (https(value) || /^\/[^/\s\\][^\s\\]*$/.test(value)); }
function previewImage() {
  const value = product.image.trim();
  const image = $('preview');
  const ready = Boolean(value) && Object.values(SAMPLES).some(({ product: fixture }) => fixture.image === value);
  $('image-empty').hidden = ready;
  $('image-note').textContent = ready ? 'Ảnh xem trước' : 'Chưa có ảnh';
  image.hidden = !ready;
  if (!ready) {
    image.removeAttribute('src');
    if (value && validImage(value)) { $('image-note').textContent = 'Đã nhập địa chỉ ảnh. Chỉ xem trước ảnh mẫu có sẵn.'; }
    return;
  }
  image.src = PRODUCTS + value.split('/').at(-1);
}
$('preview').onerror = () => {
  $('preview').hidden = true;
  $('image-empty').hidden = false;
  $('image-note').textContent = 'Không tải được ảnh xem trước';
};
function statusChoices() {
  fill('product-status', [savedStatus, ...TRANSITIONS[savedStatus]].map((v) => [v, STATUSES[v]]), product.status);
}
function drawGeneral() {
  const title = isNew ? 'Thêm sản phẩm' : product.name;
  $('title').textContent = title;
  $('crumb').textContent = title;
  for (const id of ['name', 'vat', 'description', 'image']) { $(id).value = product[id]; }
  $('sku').value = product.variants[0].sku;
  $('sku').readOnly = Boolean(product.variants[0].saved);
  $('type').disabled = product.sold;
  $('type-help').textContent = product.sold ? 'Sản phẩm đã phát sinh giao dịch nên không thể đổi loại.' : 'Loại mặt hàng xác định thuộc tính và các tab được hiển thị.';
  fill('type', choices(TYPES), product.type);
  fill('category', [['', 'Không có danh mục'], ...CATEGORIES.flatMap(({ id, label, children }) => [[id, label], ...children.map((child) => [child.id, `${label} › ${child.label}`, child.label])])], product.category);
  statusChoices();
  previewImage();
}
function attributeField(def) {
  const { id, label, kind, choices, max } = def;
  const key = `attr-${id}`;
  const choice = (value) => `<label class="check"><input type="checkbox" data-attr="${id}" value="${esc(value)}" />${esc(value)}</label>`;
  const fragment = `type=${encodeURIComponent(product.type)}`;
  if (kind === 'multiselect') {
    return `<fieldset class="fieldset" data-manage="attribute">${manageLegend(label, 'attribute', { fragment })}${choices.map(choice).join('')}</fieldset>`;
  }
  if (kind === 'boolean') { return `<div class="field"><label class="check"><input type="checkbox" data-attr="${id}" />${esc(label)}</label></div>`; }
  if (kind === 'enum') { return field(key, label, `<select id="${key}" data-attr="${id}" data-manage="attribute" data-manage-fragment="${fragment}"></select>`); }
  const inputType = { date: 'date', number: 'number', url: 'url', string: 'text' }[kind];
  return field(key, label, `<input type="${inputType}" id="${key}" data-attr="${id}" ${kind === 'string' ? `maxlength="${max}"` : ''} />`);
}
function drawAttributes() {
  const type = TYPES[product.type];
  $('attribute-title').textContent = `Thuộc tính · ${type.label}`;
  $('attribute-fields').innerHTML = type.fields.map(attributeField).join('');
  for (const control of $$('[data-attr]')) {
    const def = type.fields.find(({ id }) => id === control.dataset.attr);
    const value = product.attrs[def.id];
    if (def.kind === 'enum') {
      fill(control.id, [['', 'Chọn giá trị'], ...def.choices.map((choice) => [choice, choice])], value ?? '');
      enhanceSelect(control);
    } else if (def.kind === 'boolean') { control.checked = value === true; }
    else if (def.kind === 'multiselect') { control.checked = (value ?? []).includes(control.value); }
    else { control.value = value ?? ''; }
  }
}
function updateAttribute({ target }) {
  const def = TYPES[product.type].fields.find(({ id }) => id === target.dataset.attr);
  if (!def) { return; }
  if (def.kind === 'boolean') { product.attrs[def.id] = target.checked; }
  else if (def.kind === 'multiselect') { product.attrs[def.id] = $$(`[data-attr="${def.id}"]:checked`).map((input) => input.value); }
  else { product.attrs[def.id] = target.validity.badInput ? 'NaN' : target.value; }
  if (target.id) { touched.add(target.id); }
  refresh();
}
$('attribute-fields').onchange = updateAttribute;
$('attribute-fields').oninput = updateAttribute;

const combination = (variant, groups) => JSON.stringify(groups.map((id) => variant.values[id] ?? ''));
function variantErrors(variant, peers) {
  const otherSamples = Object.entries(SAMPLES).flatMap(([key, example]) =>
    isFixture && key === sampleId ? [] : example.product.variants);
  const taken = [...peers, ...RESERVED, ...otherSamples];
  const errors = {};
  if (!SKU.test(variant.sku)) { errors.sku = 'Nhập SKU từ 1 đến 40 ký tự, chỉ dùng chữ, số, dấu chấm, gạch ngang hoặc gạch dưới.'; }
  else if (taken.some((other) => other.sku.toUpperCase() === variant.sku.toUpperCase())) { errors.sku = 'SKU này đã được sử dụng.'; }
  if (variant.barcode && !BARCODE.test(variant.barcode)) { errors.barcode = 'Mã vạch dùng 4–32 ký tự gồm chữ, số hoặc dấu gạch ngang.'; }
  else if (variant.barcode && taken.some((other) => other.barcode === variant.barcode)) { errors.barcode = 'Mã vạch này đã được sử dụng.'; }
  if (variant.price === '' || !Number.isSafeInteger(Number(variant.price)) || Number(variant.price) < 0) { errors.price = 'Nhập giá gốc là số nguyên từ 0 ₫.'; }
  for (const id of product.groups) {
    if (!Object.hasOwn(OPTIONS[id].values, variant.values[id] ?? '')) { errors[id] = 'Chọn một giá trị.'; }
  }
  if (product.groups.length && peers.some((other) => combination(other, product.groups) === combination(variant, product.groups))) {
    errors[product.groups.at(-1)] ??= 'Tổ hợp tùy chọn này đã có biến thể.';
  }
  return errors;
}
function validate() {
  const errors = {};
  const vat = product.vat.trim();
  if (!product.name.trim()) { errors.name = 'Nhập tên sản phẩm.'; }
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(vat) || Math.round(Number(vat.replace(',', '.')) * VAT_SCALE) > 100 * VAT_SCALE) {
    errors.vat = 'Nhập VAT từ 0 đến 100%, tối đa hai chữ số thập phân.';
  }
  if (product.image.trim() && !validImage(product.image.trim())) { errors.image = 'Nhập địa chỉ HTTPS hoặc đường dẫn bắt đầu bằng /.'; }
  if (product.status === 'active' && !product.variants.some((variant) => variant.active)) { errors['product-status'] = 'Cần ít nhất một biến thể đang bán để bật bán sản phẩm.'; }
  for (const def of TYPES[product.type].fields) {
    const value = product.attrs[def.id];
    if (value && def.kind === 'number' && (!Number.isInteger(Number(value)) || Number(value) < def.min || Number(value) > def.max)) { errors[`attr-${def.id}`] = `Nhập số nguyên từ ${def.min} đến ${def.max}.`; }
    if (value && def.kind === 'url' && (value.length > 2000 || !https(value))) { errors[`attr-${def.id}`] = 'Nhập địa chỉ trang web bắt đầu bằng https://.'; }
  }
  const variants = product.variants.map((variant) => variantErrors(variant, product.variants.filter((other) => other !== variant)));
  errors.sku = variants[0].sku;
  return { errors, variants };
}
function refresh() {
  const { errors, variants } = validate();
  const visible = (id) => showErrors || touched.has(id) || id === 'product-status';
  for (const id of ['name', 'sku', 'vat', 'image', 'product-status', ...$$('[id^=attr-]').filter((e) => $(`${e.id}-error`)).map((e) => e.id)]) {
    message(id, visible(id) ? errors[id] : '');
  }
  const general = Object.keys(errors).some((id) => !id.startsWith('attr-') && errors[id] && visible(id));
  const attributes = Object.keys(errors).some((id) => id.startsWith('attr-') && errors[id] && visible(id));
  const invalidVariants = variants.some((entry) => Object.keys(entry).length);
  const showVariants = (showErrors && invalidVariants) || (touched.has('sku') && Boolean(errors.sku));
  const tabs = { general, attributes, variants: showVariants, scope: ScopeUI.invalid(product.scope) };
  const moduleErrors = Object.fromEntries(Object.entries(mountedModules).map(([id, check]) => [id, check(showErrors)]));
  const marks = { ...tabs, ...Object.fromEntries(Object.entries(moduleErrors).map(([id, bad]) => [id, showErrors && bad])) };
  for (const tab of TABS) {
    const id = tab.getAttribute('aria-controls');
    const invalid = Boolean(marks[id]);
    $(`tab-${id}`).toggleAttribute('data-error', invalid);
    if (invalid) { $(`tab-${id}`).setAttribute('aria-description', 'Có trường cần kiểm tra'); }
    else { $(`tab-${id}`).removeAttribute('aria-description'); }
  }
  $('variant-alert').hidden = !showVariants;
  $('variant-alert').textContent = showVariants ? 'Kiểm tra SKU, giá và tùy chọn ở các biến thể cần sửa.' : '';
  changed = JSON.stringify(product) !== snapshot;
  $('dirty').hidden = !changed;
  return { ...tabs, variants: invalidVariants, ...moduleErrors };
}
function variantLabel(item) {
  const values = product.groups.map((id) => OPTIONS[id].values[item.values[id]] ?? 'Chưa chọn');
  return values.join(' · ') || item.name || 'Mặc định';
}
function variantStock(item) {
  if (product.variants.length === 1 && hasBehavior('track_lot')) {
    return product.modules.lot.rows.reduce((total, row) => total + row.qty, 0);
  }
  if (product.variants.length === 1 && hasBehavior('track_serial')) {
    return product.modules.serial.rows.filter((row) => row.status === 'stock').length;
  }
  return item.stock ?? '—';
}
function variantCombination(item, service) {
  if (!service) { return variantLabel(item); }
  const settings = product.modules.service;
  const override = settings.durations[item.id];
  const minutes = override === '' || override === undefined ? settings.minutes : override;
  return nonNegativeInt(minutes, 1) ? `${variantLabel(item)} · ${minutes} phút` : variantLabel(item);
}
function drawVariants() {
  const service = hasBehavior('is_service');
  $('variant-stock').hidden = service;
  $('variant-stock-help').hidden = service;
  $('variant-combination').textContent = product.groups.map((id) => OPTIONS[id].label).join(' · ') || (service ? 'Gói / thời lượng' : 'Biến thể');
  $('add-variant').disabled = !product.groups.length || product.variants.length >= MAX_VARIANTS;
  $('variant-hint').textContent = !product.groups.length ? 'Sản phẩm không có tùy chọn chỉ có một biến thể.' :
    product.variants.length >= MAX_VARIANTS ? `Đã đạt giới hạn ${MAX_VARIANTS} biến thể.` : `${product.variants.length} biến thể`;
  $('variant-rows').innerHTML = product.variants.map((item, index) => {
    const stock = service ? '' : `<td class="price">${variantStock(item)}</td>`;
    return `<tr><td><b>${esc(item.sku || 'Chưa nhập SKU')}</b></td><td>${esc(item.barcode || '—')}</td><td class="price">${item.price === '' ? '—' : VND.format(item.price)}</td>
      <td>${esc(variantCombination(item, service))}</td>${stock}<td><span class="badge ${item.active ? 'on' : ''}">${item.active ? 'Đang bán' : 'Ngừng bán'}</span></td>
      <td><button type="button" class="btn sm secondary" data-index="${index}" aria-label="Sửa biến thể ${esc(item.sku || 'mặc định')}">Sửa</button></td></tr>`;
  }).join('');
}
const groupFragment = (id) => `group=${encodeURIComponent(id)}`;

function variantFields(item) {
  return field('variant-sku', 'SKU', `<input id="variant-sku" value="${esc(item.sku)}" required ${item.saved ? 'readonly' : ''} />`) +
    field('variant-barcode', 'Mã vạch', `<input id="variant-barcode" value="${esc(item.barcode)}" />`) +
    field('variant-price', 'Giá gốc (₫)', `<input id="variant-price" type="number" min="0" step="1" value="${esc(item.price)}" required />`) +
    product.groups.map((id) => selectField(`variant-${id}`, OPTIONS[id].label, 'optionGroup', groupFragment(id))).join('') +
    '<label class="check"><input type="checkbox" id="variant-active" /> Đang bán</label>';
}
function openVariant(index) {
  const item = product.variants[index] ?? { ...FIRST, id: `variant-${++nextVariant}` };
  const dialog = $('variant-dialog');
  $('variant-title').textContent = product.variants[index] ? 'Sửa biến thể' : 'Thêm biến thể';
  $('variant-fields').innerHTML = variantFields(item);
  $('variant-active').checked = item.active;
  for (const id of product.groups) {
    const select = $(`variant-${id}`);
    fill(select.id, [['', 'Chọn giá trị'], ...Object.entries(OPTIONS[id].values)], item.values[id] ?? '');
    select.disabled = Boolean(item.saved && item.values[id]);
    enhanceSelect(select);
  }
  $('variant-form').onsubmit = (event) => {
    event.preventDefault();
    const candidate = {
      ...item, sku: $('variant-sku').value.trim(), barcode: $('variant-barcode').value.trim(),
      price: $('variant-price').value, active: $('variant-active').checked,
      values: Object.fromEntries(product.groups.map((id) => [id, $(`variant-${id}`).value])),
    };
    const errors = variantErrors(candidate, product.variants.filter((v) => v !== item));
    for (const id of ['sku', 'barcode', 'price', ...product.groups]) { message(`variant-${id}`, errors[id]); }
    const first = Object.keys(errors)[0];
    if (first) { ($(`variant-${first}-button`) ?? $(`variant-${first}`)).focus(); return; }
    candidate.price = Number(candidate.price);
    product.variants[index] = candidate;
    dialog.close();
    $('sku').value = product.variants[0].sku;
    drawVariants();
    refresh();
    if (activeTab === 'service') { $(activeTab).querySelector(`[data-service-price="${index}"]`)?.focus(); }
    else { $$('[data-index]', $('variant-rows'))[index]?.focus(); }
  };
  dialog.showModal();
}
$('add-variant').onclick = () => openVariant(product.variants.length);
$('variant-rows').onclick = ({ target }) => {
  const button = target.closest('[data-index]');
  if (button) { openVariant(Number(button.dataset.index)); }
};

function drawGroups() {
  const groupRow = (content, actions) => `<div class="group-row"><div>${content}</div><div class="row-actions">${actions}</div></div>`;
  const remove = (id, label) => `<button type="button" class="btn sm" data-remove="${id}" aria-label="Gỡ nhóm ${esc(label)}">Gỡ</button>`;
  $('option-list').innerHTML = product.groups.map((id) => {
    const { label, values } = OPTIONS[id];
    const link = ManageLink.html('optionGroup', { label, fragment: groupFragment(id) });
    return groupRow(`${link}<small class="hint">${Object.values(values).join(' · ')}</small>`, remove(id, label));
  }).join('') || '<p class="hint">Chưa gắn nhóm tùy chọn.</p>';
  $('modifier-list').innerHTML = product.modifiers.map((id, index) => {
    const { label, details } = MODIFIERS[id];
    const move = (direction, text, arrow, disabled) => `<button type="button" class="icon-btn" data-move="${direction}" data-group="${id}" aria-label="${text} ${esc(label)}" ${disabled ? 'disabled' : ''}>${arrow}</button>`;
    const link = ManageLink.html('modifierGroup', { label, fragment: groupFragment(id) });
    return groupRow(`${link}<small class="hint">${details}</small>`,
      move(-1, 'Đưa lên', '↑', index === 0) + move(1, 'Đưa xuống', '↓', index === product.modifiers.length - 1) + remove(id, label));
  }).join('') || '<p class="hint">Chưa gắn nhóm mục thêm.</p>';
  $('add-option').disabled = product.groups.length >= MAX_OPTIONS || !Object.keys(OPTIONS).some((id) => !product.groups.includes(id));
  $('add-modifier').disabled = product.modifiers.length >= MAX_MODIFIERS || !Object.keys(MODIFIERS).some((id) => !product.modifiers.includes(id));
  $('modifier-count').textContent = `${product.modifiers.length}/${MAX_MODIFIERS} nhóm · Thứ tự hiển thị khi chọn sản phẩm`;
}
function openGroup(key, dict, title) {
  const options = choices(dict).filter(([id]) => !product[key].includes(id));
  $('group-title').textContent = title;
  const modifier = key === 'modifiers';
  const source = modifier ? 'modifierGroup' : 'optionGroup';
  $('group-picker').innerHTML = `<label for="group-choice">Nhóm</label><select id="group-choice" data-manage="${source}"></select>`;
  const help = $('group-help');
  help.hidden = !modifier;
  help.innerHTML = modifier
    ? `Không thấy nhóm cần dùng? Tạo hoặc sửa nhóm ở ${ManageLink.html(source, { label: 'Nhóm tùy chọn', showCode: true })}.`
    : '';
  fill('group-choice', options, options[0][0]);
  enhanceSelect($('group-choice'));
  $('apply-group').onclick = () => {
    product[key].push($('group-choice').value);
    $('group-dialog').close();
    $('group-error').hidden = true;
    const id = product[key].at(-1);
    drawGroups(); drawVariants(); refresh();
    $$(`[data-remove="${id}"]`, $(key === 'groups' ? 'option-list' : 'modifier-list'))[0]?.focus();
  };
  $('group-dialog').showModal();
}
$('add-option').onclick = () => openGroup('groups', OPTIONS, 'Thêm nhóm tùy chọn');
$('add-modifier').onclick = () => openGroup('modifiers', MODIFIERS, 'Thêm nhóm mục thêm');
$('option-list').onclick = ({ target }) => {
  const id = target.closest('[data-remove]')?.dataset.remove;
  if (!id) { return; }
  const left = product.groups.filter((group) => group !== id);
  const keys = product.variants.map((variant) => combination(variant, left));
  if (new Set(keys).size !== keys.length) {
    $('group-error').textContent = 'Gỡ nhóm này sẽ làm các biến thể trùng tổ hợp.';
    $('group-error').hidden = false;
    return;
  }
  $('group-error').hidden = true;
  product.groups = left;
  product.variants.forEach((variant) => { delete variant.values[id]; });
  drawGroups(); drawVariants(); refresh();
  $('add-option').focus();
};
$('modifier-list').onclick = ({ target }) => {
  const action = target.closest('button')?.dataset;
  if (!action) { return; }
  if (action.remove) {
    product.modifiers = product.modifiers.filter((id) => id !== action.remove);
    drawGroups(); refresh(); $('add-modifier').focus();
    return;
  }
  const from = product.modifiers.indexOf(action.group);
  const to = from + Number(action.move);
  [product.modifiers[from], product.modifiers[to]] = [product.modifiers[to], product.modifiers[from]];
  drawGroups(); refresh();
  const row = $('modifier-list').querySelector(`[data-remove="${action.group}"]`).parentElement;
  (row.querySelector(`[data-move="${action.move}"]:enabled`) ?? row.querySelector('button:enabled')).focus();
};

for (const id of ['type', 'category', 'product-status']) { enhanceSelect($(id)); }
$('manage-modifiers').innerHTML = ManageLink.html('modifierGroup', { label: 'Quản lý nhóm', showCode: true });
for (const target of $$('[data-price-book]')) { target.innerHTML = ManageLink.html('priceBook'); }
for (const id of ['name', 'sku', 'vat', 'description', 'image']) {
  $(id).oninput = ({ target }) => {
    if (id === 'sku') { product.variants[0].sku = target.value.trim(); drawVariants(); }
    else { product[id] = target.value; }
    refresh();
  };
  $(id).onchange = () => { if (id === 'image') { previewImage(); } };
  $(id).onblur = () => { touched.add(id); refresh(); };
}
$('type').onchange = () => {
  if ($('type').value === product.type || product.sold) { return; }
  product.type = $('type').value;
  product.attrs = {};
  drawAttributes();
  drawBehaviors();
  drawVariants();
  refresh();
};
$('category').onchange = () => { product.category = $('category').value; refresh(); };
$('product-status').onchange = () => { product.status = $('product-status').value; refresh(); };

function load(next, sample) {
  state = next;
  sampleId = sample;
  isNew = next === 'new' || next === 'duplicate';
  isFixture = !isNew;
  const fixture = SAMPLES[sample].product;
  const initial = isNew ? { ...NEW, type: fixture.type } : fixture;
  product = structuredClone({ ...initial, modules: { ...MODULE_DEFAULTS, ...initial.modules } });
  activeTab = 'general';
  savedStatus = product.status;
  snapshot = JSON.stringify(product);
  showErrors = next === 'save-error' || next === 'duplicate';
  touched = new Set();
  if (next === 'save-error') { product.vat = '105'; }
  if (next === 'duplicate') {
    product.name = fixture.name;
    product.variants[0].sku = fixture.variants[0].sku;
    product.variants[0].price = fixture.variants[0].price;
  }
  const unavailable = next === 'loading' || next === 'error';
  $('loading').hidden = next !== 'loading';
  $('load-error').hidden = next !== 'error';
  $('editor').hidden = unavailable;
  $('save').disabled = unavailable;
  document.querySelector('.tabbar').hidden = unavailable;
  $('save-error').hidden = !showErrors;
  $('save-error').textContent = next === 'duplicate' ? 'Không thể lưu. SKU này đã có trong danh mục.' : 'Không lưu được sản phẩm. Kiểm tra các trường được đánh dấu rồi thử lại.';
  $('group-error').hidden = true;
  drawGeneral(); drawAttributes(); drawBehaviors(); drawVariants(); drawGroups();
  if (unavailable) { $('title').textContent = 'Chi tiết sản phẩm'; $('crumb').textContent = 'Chi tiết sản phẩm'; }
  ScopeUI.mount($('scope-picker'), product.scope, BRANCHES, (scope) => { product.scope = scope; refresh(); });
  fill('sample', choices(SAMPLES), sampleId);
  $$('[data-state]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.state === state)));
}
function notify(text) {
  clearTimeout(toastTimer);
  $('toast').textContent = text;
  $('toast').classList.add('show');
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), TOAST_MS);
}
$('save').onclick = async () => {
  if (saving) { return; }
  showErrors = true;
  const errors = refresh();
  const first = Object.entries(errors).find(([, bad]) => bad)?.[0];
  $('save-error').hidden = !first;
  if (first) {
    $('save-error').textContent = 'Không lưu được sản phẩm. Kiểm tra các trường được đánh dấu rồi thử lại.';
    setTab(first, true);
    return;
  }
  saving = true;
  $('save').disabled = true;
  $('save').textContent = 'Đang lưu…';
  $('editor').inert = true;
  await new Promise((resolve) => setTimeout(resolve, SAVE_DELAY));
  savedStatus = product.status;
  product.variants.forEach((variant) => { variant.saved = true; });
  snapshot = JSON.stringify(product);
  isNew = false;
  saving = false;
  showErrors = false;
  $('editor').inert = false;
  $('save').disabled = false;
  $('save').textContent = 'Lưu';
  drawGeneral(); refresh(); notify('Đã lưu sản phẩm.'); $('save').focus();
};

function requestLeave(action) {
  if (saving) { return; }
  if (!changed) { action(); return; }
  leaveAction = action;
  $('leave-dialog').showModal();
}
$('leave').onclick = () => { changed = false; $('leave-dialog').close(); leaveAction(); };
$$('[data-close]').forEach((button) => { button.onclick = () => button.closest('dialog').close(); });
function stateHash(next, sample) {
  return sample === DEFAULT_SAMPLE && next !== 'edit' ? next : `${next}-${sample}`;
}
function switchState(next, sample) {
  load(next, sample);
  location.replace('#' + stateHash(next, sample));
}
function hashView() {
  const hash = location.hash.slice(1);
  if (STATES.includes(hash)) { return [hash, DEFAULT_SAMPLE]; }
  for (const sample of Object.keys(SAMPLES)) {
    const suffix = '-' + sample;
    const next = hash.slice(0, -suffix.length);
    if (hash.endsWith(suffix) && STATES.includes(next)) { return [next, sample]; }
  }
  return ['edit', DEFAULT_SAMPLE];
}
$$('[data-state]').forEach((button) => { button.onclick = () => requestLeave(() => switchState(button.dataset.state, sampleId)); });
/* enum hệ thống */
enhanceSelect($('sample'));
$('sample').onchange = () => {
  const nextSample = $('sample').value;
  if (nextSample === sampleId) { return; }
  $('sample').value = sampleId;
  requestLeave(() => switchState(state, nextSample));
};
$('retry').onclick = () => {
  switchState('edit', sampleId);
  $('tab-general').focus();
};
addEventListener('hashchange', () => {
  const [next, sample] = hashView();
  if (state === next && sampleId === sample) { return; }
  if (changed || saving) { location.replace('#' + stateHash(state, sampleId)); }
  requestLeave(() => switchState(next, sample));
});
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || link.target === '_blank' || event.metaKey || event.ctrlKey || (!changed && !saving)) { return; }
  event.preventDefault();
  requestLeave(() => { location.href = link.href; });
});
addEventListener('beforeunload', (event) => { if (changed || saving) { event.preventDefault(); event.returnValue = ''; } });
const narrow = matchMedia('(max-width: 54rem)');
function toggleMenu(compact) {
  $('app').classList.toggle('compact', compact);
  $('menu').setAttribute('aria-expanded', String(!compact));
}
toggleMenu(narrow.matches);
narrow.onchange = () => toggleMenu(narrow.matches);
$('menu').onclick = () => toggleMenu(!$('app').classList.contains('compact'));
$('theme').onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
};
load(...hashView());
