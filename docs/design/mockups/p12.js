const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const WARN_MIN = 10;
const LATE_MIN = 20;
const money = (v) => `${v.toLocaleString('vi-VN')}đ`;
const DAY = '20261220';
const code = (n) => `TT-${DAY}-${String(n).padStart(4, '0')}`;
const seq = (n) => String(n).padStart(3, '0');
const PAY_PAGE = 'p05-order-detail.html';
const STATUS_LABEL = { draft: 'Chưa gửi', confirmed: 'Đã gửi', in_progress: 'Đang làm', ready: 'Sẵn sàng', served: 'Đã giao khách' };
const FILTERS = [['all', 'Tất cả'], ['draft', 'Chưa gửi'], ['cooking', 'Đang chế biến'], ['ready', 'Sẵn sàng'], ['served', 'Chờ thanh toán']];
// who: tên hoặc số điện thoại khách nhập ở ghi chú đơn (đơn mang về không có bàn, không có hồ sơ khách bắt buộc).
const SEED = [
  { n: 14, who: 'Chị Lan · 0903 112 233', items: 3, total: 145000, wait: 24, status: 'in_progress', note: 'Ít đá, không hành' },
  { n: 15, who: 'Anh Tuấn', items: 2, total: 98000, wait: 17, status: 'ready', note: '' },
  { n: 16, who: '', items: 1, total: 45000, wait: 12, status: 'ready', note: '' },
  { n: 17, who: 'Công ty ABC · 0987 000 111', items: 8, total: 620000, wait: 9, status: 'confirmed', note: 'Giao lúc 12:00, gói riêng từng phần' },
  { n: 18, who: 'Bạn Hà', items: 2, total: 70000, wait: 6, status: 'in_progress', note: '' },
  { n: 19, who: '', items: 4, total: 188000, wait: 4, status: 'draft', note: '' },
  { n: 13, who: 'Cô Mai', items: 2, total: 82000, wait: 31, status: 'served', note: 'Khách đang chờ thanh toán' },
];
let preview = 'ok';
let filter = 'all';
let orders = [];
let pending = null;
let timer;
const flow = () => ({ kitchen: preview !== 'nokitchen', serve: preview !== 'noserve' });
const canServe = () => preview !== 'cashier';
const show = (id, on) => { $(id).hidden = !on; };
function toast(text) {
  clearTimeout(timer);
  $('toast').textContent = text;
  $('toast').classList.add('show');
  timer = setTimeout(() => $('toast').classList.remove('show'), TOAST_DURATION);
}
// Bếp tắt: không có Đang làm/Sẵn sàng. Tắt giao khách: không có Đã giao khách.
function view(order) {
  const f = flow();
  let s = order.status;
  if (!f.kitchen && (s === 'in_progress' || s === 'ready')) { s = 'confirmed'; }
  if (!f.serve && s === 'served') { s = f.kitchen ? 'ready' : 'confirmed'; }
  return s;
}
function nextAction(s) {
  const f = flow();
  if (s === 'draft') { return null; }
  if (s === 'served') { return { label: 'Thanh toán', kind: 'pay' }; }
  const readyToHand = f.kitchen ? s === 'ready' : s === 'confirmed';
  if (!readyToHand) { return null; }
  return f.serve ? { label: 'Giao khách', kind: 'serve' } : { label: 'Thanh toán', kind: 'pay' };
}
const waitLevel = (m) => (m >= LATE_MIN ? 'late' : m >= WARN_MIN ? 'warn' : 'ok');
const inGroup = (key, s) => (key === 'all' ? true : key === 'cooking' ? s === 'confirmed' || s === 'in_progress' : s === key);
function button(label, cls, onClick, disabled) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: `btn sm ${cls}`, textContent: label });
  b.disabled = Boolean(disabled);
  b.onclick = onClick;
  return b;
}
function askCancel(o) {
  pending = o;
  $('confirm-title').textContent = `Hủy đơn số ${seq(o.n)}?`;
  $('confirm-text').textContent = 'Đơn chưa gửi nên hủy được ngay. Đơn đã gửi bếp cần quản lý duyệt hủy.';
  $('confirm').showModal();
}
function advance(o, next) {
  if (next.kind === 'pay') { location.href = PAY_PAGE; return; }
  o.status = 'served';
  toast(`Đã giao đơn số ${seq(o.n)} cho khách. Chờ thanh toán.`);
  render();
}
function rowEl(o) {
  const s = view(o);
  const level = waitLevel(o.wait);
  const li = document.createElement('li');
  li.className = 'order';
  li.dataset.wait = level;
  li.innerHTML = `<div class="seq"><small>Số</small>${seq(o.n)}</div>
    <div><div class="who"></div><div class="meta"><span class="code"></span><span>${o.items} món</span><span class="wait" data-wait="${level}">Chờ ${o.wait} phút</span></div><div class="meta note"></div></div>
    <div class="side"><span class="status" data-s="${s}">${STATUS_LABEL[s]}</span><span class="total">${money(o.total)}</span><div class="row-actions"></div></div>`;
  li.querySelector('.who').textContent = o.who || 'Khách không để tên';
  li.querySelector('.code').textContent = code(o.n);
  li.querySelector('.note').textContent = o.note;
  li.querySelector('.note').hidden = !o.note;
  const actions = li.querySelector('.row-actions');
  const offline = preview === 'offline';
  actions.append(Object.assign(document.createElement('a'), { className: 'btn sm secondary', href: 'p05-order-detail.html', textContent: 'Mở đơn' }));
  const next = nextAction(s);
  if (next && (next.kind === 'pay' || canServe())) { actions.append(button(next.label, 'primary', () => advance(o, next), offline)); }
  if (s === 'draft') { actions.append(button('Hủy', 'secondary', () => askCancel(o), offline)); }
  return li;
}
function renderFilters() {
  const f = flow();
  const visible = FILTERS.filter(([k]) => !((k === 'ready' && !f.kitchen) || (k === 'served' && !f.serve)));
  $('filters').replaceChildren(...visible.map(([k, label]) => {
    const count = orders.filter((o) => inGroup(k, view(o))).length;
    const shown = k === 'cooking' && !f.kitchen ? 'Đã gửi' : label;
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: `${shown} (${count})` });
    b.setAttribute('aria-pressed', String(filter === k));
    b.onclick = () => { filter = k; render(); };
    return b;
  }));
}
function renderEmpty(none, total) {
  show('empty', none);
  if (!none) { return; }
  $('empty-title').textContent = total === 0 ? 'Chưa có đơn mang về nào' : 'Không có đơn khớp';
  $('empty-text').textContent = total === 0 ? 'Bấm “Đơn mang về mới” để lên đơn cho khách mua mang đi.' : 'Thử bỏ bộ lọc hoặc đổi từ khóa tìm kiếm.';
}
function render() {
  const ready = !['loading', 'error'].includes(preview);
  const f = flow();
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  show('offline', preview === 'offline');
  $('stamp').textContent = '07:58';
  if ((filter === 'ready' && !f.kitchen) || (filter === 'served' && !f.serve)) { filter = 'all'; }
  const q = $('q').value.trim().toLowerCase();
  const all = ready ? orders : [];
  const list = all
    .filter((o) => inGroup(filter, view(o)))
    .filter((o) => !q || `${o.n} ${o.who} ${o.note}`.toLowerCase().includes(q))
    .sort((a, b) => b.wait - a.wait);
  $('list').replaceChildren(...list.map(rowEl));
  show('list', list.length > 0);
  renderEmpty(ready && list.length === 0, all.length);
  $('sub').textContent = ready ? `${all.length} đơn đang mở · đơn chờ lâu nhất ở trên · số thứ tự tính lại mỗi ngày` : '';
  $('rules').textContent = `${f.kitchen ? 'Bếp báo “Sẵn sàng” thì có nút giao khách.' : 'Chi nhánh không dùng bếp: đơn gửi xong là giao được ngay.'} ${f.serve ? 'Đơn đã giao khách chờ thanh toán.' : 'Chi nhánh không dùng bước giao: giao xong là thanh toán.'}`;
  renderFilters();
}
function setPreview(next) {
  preview = next;
  filter = 'all';
  orders = next === 'empty' ? [] : SEED.map((o) => ({ ...o }));
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  $('q').value = '';
  render();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
$('q').oninput = render;
$('refresh').onclick = () => { toast('Đã làm mới.'); render(); };
$('retry').onclick = () => setPreview('ok');
$('confirm-no').onclick = () => { pending = null; $('confirm').close(); };
$('confirm-yes').onclick = () => {
  orders = orders.filter((o) => o !== pending);
  toast(`Đã hủy đơn số ${seq(pending.n)}.`);
  pending = null;
  $('confirm').close();
  render();
};
$('theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('clock').textContent = 'Hôm nay 07:58';
setPreview('ok');
