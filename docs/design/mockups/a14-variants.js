/* A14 · tab "Tùy chọn biến thể": nhóm tùy chọn tạo ra biến thể (size, màu...). Dùng $, toast, esc, norm, fmt của script chính. */
const VAR_MAX_VALUES = 50;
const VAR_KEY_PATTERN = /^[a-z][a-z0-9_]{0,59}$/;
const VAR_MAX_PER_PRODUCT = 3;
let vState = 'ok';
let vEditing = null;
let vDraft = [];
let vGroups = [
  { id: 'o1', key: 'size', name: 'Kích cỡ', uses: 11, products: ['Áo thun cổ tròn', 'Cà phê sữa đá', 'Matcha latte'], values: [
    { key: 's', label: 'Nhỏ (S)', off: false, saved: true }, { key: 'm', label: 'Vừa (M)', off: false, saved: true },
    { key: 'l', label: 'Lớn (L)', off: false, saved: true }, { key: 'xl', label: 'Rất lớn (XL)', off: true, saved: true }] },
  { id: 'o2', key: 'color', name: 'Màu sắc', uses: 6, products: ['Áo thun cổ tròn', 'Ốp điện thoại'], values: [
    { key: 'white', label: 'Trắng', off: false, saved: true }, { key: 'black', label: 'Đen', off: false, saved: true },
    { key: 'navy', label: 'Xanh navy', off: false, saved: true }, { key: 'red', label: 'Đỏ', off: true, saved: true }] },
  { id: 'o3', key: 'temperature', name: 'Nóng hay lạnh', uses: 4, products: ['Cà phê sữa đá', 'Trà đào'], values: [
    { key: 'hot', label: 'Nóng', off: false, saved: true }, { key: 'cold', label: 'Lạnh', off: false, saved: true }] },
  { id: 'o4', key: 'service_package', name: 'Gói dịch vụ', uses: 2, products: ['Cắt tóc nam'], values: [
    { key: 'cut', label: 'Chỉ cắt', off: false, saved: true }, { key: 'cut_wash', label: 'Cắt và gội', off: false, saved: true }] },
];
const vBy = (id) => vGroups.find((g) => g.id === id);
const vOn = (g) => g.values.filter((v) => !v.off);
const slug = (t) => norm(t).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^[0-9]/, 'v$&').slice(0, 60);
const vSet = (id, text) => { $(id).hidden = !text; $(id).textContent = text ?? ''; };

function vDraw() {
  const q = norm($('vq').value);
  const list = vGroups.filter((g) => !q || norm(g.name).includes(q) || g.key.includes(q));
  $('vrows').innerHTML = list.map((g) => {
    const i = vGroups.indexOf(g);
    const chips = g.values.slice(0, 5).map((v) => `<span class="badge${v.off ? ' off' : ''}">${esc(v.label)}</span>`).join('');
    const more = g.values.length > 5 ? `<span class="badge accent">+${g.values.length - 5}</span>` : '';
    const off = g.values.length - vOn(g).length;
    return `<tr data-id="${g.id}"><td><button type="button" class="row-btn" data-vedit="${g.id}">${esc(g.name)}</button><span class="sub">${esc(g.key)}</span></td>
      <td><div class="line">${chips}${more}${off ? `<span class="hint">${off} ngừng dùng</span>` : ''}</div></td>
      <td class="num">${g.uses}</td>
      <td><span class="move"><button type="button" class="icon-btn" data-vup="${g.id}" aria-label="Đưa ${esc(g.name)} lên" ${i === 0 ? 'disabled' : ''}>↑</button><button type="button" class="icon-btn" data-vdown="${g.id}" aria-label="Đưa ${esc(g.name)} xuống" ${i === vGroups.length - 1 ? 'disabled' : ''}>↓</button></span></td></tr>`;
  }).join('');
  const none = !list.length;
  const hide = vState === 'loading' || vState === 'error';
  $('vpanel').hidden = none || hide;
  $('vempty').hidden = !none || hide;
  $('vempty').textContent = vGroups.length ? 'Không có kết quả phù hợp. Hãy thử đổi từ khóa.' : 'Chưa có nhóm tùy chọn biến thể. Chọn “Thêm nhóm biến thể” để bắt đầu.';
  $('vcount').textContent = hide ? '' : `${vGroups.length} nhóm`;
}
function vSetState(next) {
  vState = next;
  $('vloading').hidden = next !== 'loading';
  $('vload-error').hidden = next !== 'error';
  if (next === 'empty') { vGroups = []; }
  vDraw();
  syncAdd();
  if (next === 'dupkey') { vOpen(null, 'dupkey'); }
}
function vDrawVals() {
  $('vvals').querySelectorAll('.vval:not(.head)').forEach((r) => r.remove());
  $('vvals').insertAdjacentHTML('beforeend', vDraft.map((v, i) => `<div class="vval${v.off ? ' off' : ''}" data-i="${i}">
    <input type="text" data-f="label" value="${esc(v.label)}" aria-label="Tên giá trị ${i + 1}" maxlength="160" ${v.off ? 'readonly' : ''} />
    <input type="text" data-f="key" value="${esc(v.key)}" aria-label="Khóa của giá trị ${i + 1}" maxlength="60" ${v.saved ? 'readonly' : ''} />
    <span class="move"><button type="button" class="icon-btn" data-vvup="${i}" aria-label="Đưa giá trị ${i + 1} lên" ${i === 0 ? 'disabled' : ''}>↑</button><button type="button" class="icon-btn" data-vvdown="${i}" aria-label="Đưa giá trị ${i + 1} xuống" ${i === vDraft.length - 1 ? 'disabled' : ''}>↓</button>
    <button type="button" class="btn sm secondary" data-vvoff="${i}">${v.off ? 'Dùng lại' : v.saved ? 'Ngừng dùng' : 'Xóa'}</button></span></div>`).join(''));
  $('vval-hint').textContent = `${vDraft.length}/${VAR_MAX_VALUES} giá trị`;
  $('vadd-val').disabled = vDraft.length >= VAR_MAX_VALUES;
}
function vCollect() {
  $('vvals').querySelectorAll('.vval:not(.head)').forEach((row) => {
    const v = vDraft[Number(row.dataset.i)];
    v.label = row.querySelector('[data-f=label]').value;
    const key = row.querySelector('[data-f=key]');
    if (!v.saved && key.value !== v.key) { v.key = key.value; v.keyTouched = true; }
  });
}
function vOpen(g, demo) {
  vEditing = g;
  vDraft = (g?.values ?? [{ key: '', label: '', off: false, saved: false }]).map((v) => ({ ...v }));
  $('vdetail-title').textContent = g ? 'Sửa nhóm tùy chọn biến thể' : 'Thêm nhóm tùy chọn biến thể';
  $('vname').value = g?.name ?? '';
  $('vkey').value = g?.key ?? (demo === 'dupkey' ? 'size' : '');
  $('vkey').readOnly = Boolean(g);
  $('vkey-hint').hidden = Boolean(g);
  ['vname-err', 'vkey-err', 'vval-err', 'vconflict'].forEach((id) => vSet(id, ''));
  $('vusage').hidden = !g?.products.length;
  $('vusage-tags').innerHTML = (g?.products ?? []).map((p) => `<a class="badge accent" href="a13-product-detail.html#edit-retail">${esc(p)}</a>`).join('');
  vDrawVals();
  if (demo === 'dupkey') { vSet('vname', ''); vSet('vconflict', 'Không lưu được: khóa “size” đã có trong nhóm “Kích cỡ”. Hãy chọn khóa khác.'); }
  if (!$('vdetail').open) { $('vdetail').showModal(); }
  $('vname').focus();
}
function vSubmit(e) {
  e.preventDefault();
  vCollect();
  const name = $('vname').value.trim();
  const key = $('vkey').value.trim();
  let bad = false;
  const fail = (id, text) => { vSet(id, text); bad = true; };
  vSet('vname-err', name ? '' : 'Nhập tên nhóm.');
  bad = !name;
  if (!vEditing) {
    if (!VAR_KEY_PATTERN.test(key)) { fail('vkey-err', 'Khóa gồm chữ thường, số và gạch dưới, bắt đầu bằng chữ.'); }
    else if (vGroups.some((g) => g.key === key)) { fail('vconflict', `Không lưu được: khóa “${key}” đã có trong nhóm “${vGroups.find((g) => g.key === key).name}”.`); }
    else { vSet('vkey-err', ''); }
  }
  const keys = vDraft.map((v) => v.key);
  if (!vDraft.length) { fail('vval-err', 'Nhóm cần ít nhất một giá trị.'); }
  else if (vDraft.some((v) => !v.label.trim())) { fail('vval-err', 'Nhập tên cho mọi giá trị.'); }
  else if (vDraft.some((v) => !VAR_KEY_PATTERN.test(v.key))) { fail('vval-err', 'Khóa giá trị gồm chữ thường, số và gạch dưới, bắt đầu bằng chữ.'); }
  else if (new Set(keys).size !== keys.length) { fail('vval-err', 'Khóa giá trị bị trùng trong nhóm.'); }
  else { vSet('vval-err', ''); }
  if (bad) { return; }
  const values = vDraft.map(({ key: k, label, off }) => ({ key: k, label: label.trim(), off, saved: true }));
  if (vEditing) { Object.assign(vEditing, { name, values }); } else { vGroups.push({ id: 'n' + Date.now(), key, name, uses: 0, products: [], values }); }
  $('vdetail').close();
  toast(vEditing ? 'Đã lưu nhóm tùy chọn biến thể.' : 'Đã thêm nhóm tùy chọn biến thể.');
  vDraw();
}
$('vform').onsubmit = vSubmit;
$('vvals').oninput = (e) => {
  const row = e.target.closest('.vval');
  if (!row || e.target.dataset.f !== 'label') { return; }
  const v = vDraft[Number(row.dataset.i)];
  if (!v.saved && !v.keyTouched) { v.key = slug(e.target.value); row.querySelector('[data-f=key]').value = v.key; }
};
$('vvals').onclick = (e) => {
  const t = e.target.closest('button');
  if (!t) { return; }
  vCollect();
  const d = t.dataset;
  if (d.vvoff !== undefined) {
    const v = vDraft[Number(d.vvoff)];
    if (v.saved) { v.off = !v.off; } else { vDraft.splice(Number(d.vvoff), 1); }
    if (vDraft.length && vDraft.every((x) => x.off)) { vSet('vval-err', 'Mọi giá trị đang ngừng dùng: sản phẩm mới sẽ không chọn được nhóm này.'); } else { vSet('vval-err', ''); }
  }
  const dir = d.vvup !== undefined ? -1 : d.vvdown !== undefined ? 1 : 0;
  if (dir) { const i = Number(d.vvup ?? d.vvdown); [vDraft[i], vDraft[i + dir]] = [vDraft[i + dir], vDraft[i]]; }
  vDrawVals();
  if (dir) { $('vvals').querySelector(`[data-${dir < 0 ? 'vvup' : 'vvdown'}="${Number(d.vvup ?? d.vvdown) + dir}"]`)?.focus(); }
};
$('vadd-val').onclick = () => {
  vCollect();
  if (vDraft.length >= VAR_MAX_VALUES) { return; }
  vDraft.push({ key: '', label: '', off: false, saved: false });
  vDrawVals();
  $('vvals').querySelector('.vval:last-child input')?.focus();
};
$('vrows').onclick = (e) => {
  const t = e.target.closest('button');
  if (!t) { return; }
  if (t.dataset.vedit) { vOpen(vBy(t.dataset.vedit)); }
  const dir = t.dataset.vup ? -1 : t.dataset.vdown ? 1 : 0;
  if (dir) {
    const g = vBy(t.dataset.vup ?? t.dataset.vdown);
    const i = vGroups.indexOf(g);
    [vGroups[i], vGroups[i + dir]] = [vGroups[i + dir], vGroups[i]];
    vDraw();
    $('vrows').querySelector(`[data-${dir < 0 ? 'vup' : 'vdown'}="${g.id}"]`)?.focus();
  }
};
$('vq').oninput = vDraw;
$('vreload').onclick = () => { location.hash = 'variants'; location.reload(); };
$('vcancel').onclick = $('vclose').onclick = () => $('vdetail').close();

/* ----- chuyển tab ----- */
let tab = 'modifiers';
function syncAdd() {
  const blocked = tab === 'variants' ? vState === 'loading' || vState === 'error' : state === 'loading' || state === 'error';
  $('add').disabled = blocked;
  $('add').lastChild.textContent = tab === 'variants' ? 'Thêm nhóm biến thể' : 'Thêm nhóm';
}
function showTab(next, replace) {
  tab = next;
  document.body.dataset.tab = next;
  $('pane-modifiers').hidden = next !== 'modifiers';
  $('pane-variants').hidden = next !== 'variants';
  document.querySelectorAll('.tabbar button').forEach((b) => { b.setAttribute('aria-selected', String(b.dataset.tab === next)); b.tabIndex = b.dataset.tab === next ? 0 : -1; });
  document.querySelectorAll('.review button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.state === (next === 'variants' ? vState : state))));
  if (replace) { location.hash = next === 'variants' ? 'variants' : ''; }
  syncAdd();
}
$('add').onclick = () => (tab === 'variants' ? vOpen(null) : openDialog(null));
document.querySelector('.tabbar').onclick = (e) => { const t = e.target.closest('button')?.dataset.tab; if (t) { showTab(t, true); } };
document.querySelector('.tabbar').onkeydown = (e) => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') { return; }
  e.preventDefault();
  const next = tab === 'variants' ? 'modifiers' : 'variants';
  showTab(next, true);
  document.querySelector(`.tabbar [data-tab=${next}]`).focus();
};
document.querySelector('.review').onclick = (e) => {
  const next = e.target.closest('button')?.dataset.state;
  if (next) { location.hash = (tab === 'variants' ? 'variants-' : '') + (next === 'ok' && tab === 'modifiers' ? '' : next); location.reload(); }
};
const startHash = location.hash.slice(1);
if (startHash.startsWith('variants')) {
  vSetState(startHash.split('-')[1] || 'ok');
  showTab('variants', false);
} else {
  vSetState('ok');
  showTab('modifiers', false);
}
