const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
// out: cả món tạm hết. variants: biến thể (size...) hết riêng, chỉ dùng khi món chưa hết cả món.
const MENU = [
  { cat: 'Cà phê', items: [
    { id: 'cf1', name: 'Cà phê sữa đá', out: false, drafts: 0 },
    { id: 'cf2', name: 'Bạc xỉu', out: false, drafts: 1 },
    { id: 'cf3', name: 'Cold brew cam sả', out: true, drafts: 0 },
  ] },
  { cat: 'Trà và nước', items: [
    { id: 'tr1', name: 'Trà đào cam sả', out: false, drafts: 2, variants: [['M', false], ['L', true]] },
    { id: 'tr2', name: 'Trà vải', out: false, drafts: 0 },
    { id: 'tr3', name: 'Nước cam ép', out: false, drafts: 0 },
  ] },
  { cat: 'Đồ ăn', items: [
    { id: 'an1', name: 'Bánh mì que', out: true, drafts: 0 },
    { id: 'an2', name: 'Mì Ý bò bằm', out: false, drafts: 0, variants: [['Phần nhỏ', false], ['Phần lớn', false]] },
    { id: 'an3', name: 'Bánh tiramisu', out: false, drafts: 0 },
  ] },
];
let preview = 'ok';
let filter = 'all';
let menu = [];
let timer;
let opened = new Set();
const show = (id, on) => { $(id).hidden = !on; };
const clone = () => JSON.parse(JSON.stringify(MENU));
const flat = () => menu.flatMap((g) => g.items);
const isOut = (i) => i.out || (i.variants ?? []).some(([, v]) => v);
function toast(text) {
  clearTimeout(timer);
  $('toast').textContent = text;
  $('toast').classList.add('show');
  timer = setTimeout(() => $('toast').classList.remove('show'), TOAST_DURATION);
}
const locked = () => ['offline', 'denied'].includes(preview);
function warnDrafts(item) {
  return item.drafts > 0 ? ` ${item.drafts} đơn nháp đang có món này; thu ngân sẽ thấy cảnh báo khi gửi.` : '';
}
function toggle(item) {
  item.out = !item.out;
  if (item.out) { item.variants?.forEach((v) => { v[1] = false; }); }
  toast(item.out ? `Đã báo hết “${item.name}”.${warnDrafts(item)}` : `“${item.name}” bán lại được.`);
  render();
}
function itemEl(item) {
  const out = isOut(item);
  const el = document.createElement('div');
  el.className = 'item';
  el.dataset.out = item.out ? 'true' : out ? 'partial' : 'false';
  const left = document.createElement('div');
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = item.name;
  left.append(name);
  if (out) {
    const badge = document.createElement('span');
    badge.className = 'badge-out';
    badge.textContent = item.out ? 'Tạm hết' : 'Hết một phần';
    left.append(badge);
  }
  const sub = document.createElement('div');
  sub.className = 'sub';
  const hidden = (item.variants ?? []).filter(([, v]) => v).map(([n]) => n);
  sub.textContent = hidden.length ? `Hết: ${hidden.join(', ')}` : item.variants ? `${item.variants.length} biến thể` : '';
  sub.hidden = !sub.textContent;
  left.append(sub);
  const ctl = document.createElement('div');
  ctl.className = 'ctl';
  if (item.variants && !item.out) {
    const ex = Object.assign(document.createElement('button'), { type: 'button', className: 'expand', textContent: opened.has(item.id) ? 'Thu gọn' : 'Chọn biến thể' });
    ex.onclick = () => { opened.has(item.id) ? opened.delete(item.id) : opened.add(item.id); render(); };
    ctl.append(ex);
  }
  const sw = document.createElement('button');
  sw.type = 'button';
  sw.className = 'sw';
  sw.setAttribute('role', 'switch');
  sw.setAttribute('aria-checked', String(item.out));
  sw.setAttribute('aria-label', `Tạm hết ${item.name}`);
  sw.disabled = locked();
  sw.onclick = () => toggle(item);
  ctl.append(sw);
  el.append(left, ctl);
  if (item.variants && opened.has(item.id) && !item.out) { el.append(variantsEl(item)); }
  return el;
}
function variantsEl(item) {
  const box = document.createElement('div');
  box.className = 'variants';
  for (const v of item.variants) {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', checked: v[1], disabled: locked() });
    input.onchange = () => { v[1] = input.checked; toast(v[1] ? `Đã báo hết “${item.name}” (${v[0]}).` : `“${item.name}” (${v[0]}) bán lại được.`); render(); };
    const span = document.createElement('span');
    span.textContent = v[0];
    label.append(input, span);
    box.append(label);
  }
  return box;
}
function renderFilters() {
  const outCount = flat().filter(isOut).length;
  const defs = [['all', `Tất cả (${flat().length})`], ['out', `Đang tạm hết (${outCount})`]];
  $('filters').replaceChildren(...defs.map(([k, label]) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    b.setAttribute('aria-pressed', String(filter === k));
    b.onclick = () => { filter = k; render(); };
    return b;
  }));
  $('reset').disabled = locked() || outCount === 0;
}
function render() {
  const ready = !['loading', 'error'].includes(preview);
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  show('offline', preview === 'offline');
  show('denied', preview === 'denied');
  show('mode-card', ready);
  const q = $('q').value.trim().toLowerCase();
  const groups = ready ? menu.map((g) => ({ ...g, items: g.items.filter((i) => (filter === 'all' || isOut(i)) && (!q || i.name.toLowerCase().includes(q))) })).filter((g) => g.items.length) : [];
  $('groups').replaceChildren(...groups.map((g) => {
    const sec = document.createElement('section');
    sec.className = 'group';
    sec.innerHTML = '<h2></h2><div class="list"></div>';
    sec.querySelector('h2').textContent = g.cat;
    sec.querySelector('.list').append(...g.items.map(itemEl));
    return sec;
  }));
  const none = ready && groups.length === 0;
  show('empty', none);
  if (none) {
    const noMenu = flat().length === 0;
    $('empty-title').textContent = noMenu ? 'Chi nhánh chưa có món bán' : filter === 'out' && !q ? 'Không có món nào đang tạm hết' : 'Không có món khớp';
    $('empty-text').textContent = noMenu ? 'Thêm món và phạm vi bán ở A12 Sản phẩm.' : 'Thử đổi bộ lọc hoặc từ khóa.';
  }
  $('sub').textContent = ready ? `${flat().filter(isOut).length} món đang tạm hết trên ${flat().length} món` : '';
  renderFilters();
}
function setPreview(next) {
  preview = next;
  filter = 'all';
  opened = new Set();
  menu = next === 'empty' ? [] : clone();
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  $('q').value = '';
  render();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
$('q').oninput = render;
$('retry').onclick = () => setPreview('ok');
$('reset').onclick = () => { flat().forEach((i) => { i.out = false; i.variants?.forEach((v) => { v[1] = false; }); }); toast('Đã bật lại tất cả món.'); render(); };
for (const r of document.querySelectorAll('input[name=mode]')) { r.onchange = () => toast(r.value === 'day' ? 'Món báo hết sẽ tự bán lại sang ngày mới.' : 'Món báo hết giữ nguyên đến khi bạn bật lại.'); }
$('theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('clock').textContent = 'Hôm nay 07:58';
setPreview('ok');
