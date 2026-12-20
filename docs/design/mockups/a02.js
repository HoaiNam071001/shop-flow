const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const ESCALATE_MIN = 30;
const money = (v) => `${v.toLocaleString('vi-VN')}đ`;
/* enum hệ thống */
const TYPES = [['all', 'Tất cả'], ['void', 'Hủy món đã gửi bếp'], ['refund', 'Hoàn tiền'], ['discount', 'Giảm giá vượt mức'], ['cash', 'Chênh lệch két cuối ca']];
const TYPE_NAME = Object.fromEntries(TYPES);
const BRANCHES = [['all', 'Tất cả chi nhánh'], ['TT', 'CN Trung tâm'], ['Q7', 'CN Quận 7']];
const BRANCH_NAME = { TT: 'CN Trung tâm', Q7: 'CN Quận 7' };
const ROLES = {
  owner: { name: 'Chủ cửa hàng', scope: 'Toàn tổ chức', branches: ['TT', 'Q7'], admin: true },
  manager: { name: 'Nguyễn Văn Bình', scope: 'CN Trung tâm', branches: ['TT'], admin: false },
  cashier: { name: 'Lê Minh', scope: 'CN Trung tâm', branches: [], admin: false, denied: 'Bạn không có quyền duyệt (cần vai trò quản lý). Yêu cầu của bạn xem ở màn bán hàng.' },
};
const seed = () => [
  { id: 1, type: 'void', text: 'Hủy Bánh mì ×1 · Bàn 12', amount: 29000, by: 'Lê Minh', branch: 'TT', reason: 'Làm sai món', ago: 3 },
  { id: 2, type: 'refund', text: 'Hoàn hóa đơn TT-20261220-0012', amount: 96000, by: 'Lê Minh', branch: 'TT', reason: 'Món lỗi', ago: 12 },
  { id: 3, type: 'discount', text: 'Giảm 30% đơn Q7-20261220-0020', amount: 28800, by: 'Trần Thu', branch: 'Q7', reason: 'Khách quen', ago: 8 },
  { id: 4, type: 'refund', text: 'Hoàn hóa đơn TT-20261220-0007', amount: 180000, by: 'Nguyễn Văn Bình', branch: 'TT', reason: 'Thu nhầm', ago: 20 },
  { id: 5, type: 'void', text: 'Hủy Mì Ý bò bằm ×2 · Mang về 018', amount: 140000, by: 'Phạm Hà', branch: 'Q7', reason: 'Khách đổi ý', ago: 41 },
  { id: 6, type: 'cash', text: 'Ca sáng 06:40–14:00: két thiếu', amount: -50000, by: 'Hệ thống', branch: 'Q7', reason: 'Vượt ngưỡng tự ghi nhận (20.000đ)', ago: 55 },
  { id: 11, type: 'void', text: 'Hủy Cà phê sữa ×3 · Bàn 5', amount: 96000, by: 'Lê Minh', branch: 'TT', reason: 'Làm sai món', ago: 38 },
  { id: 7, status: 'approved', via: 'PIN tại quầy', type: 'void', text: 'Hủy Trà vải ×1 · Bàn 3', amount: 35000, by: 'Lê Minh', branch: 'TT', reason: 'Hết món', ago: 95, by2: 'Nguyễn Văn Bình' },
  { id: 8, status: 'rejected', via: 'Web', type: 'discount', text: 'Giảm 50% đơn TT-20261219-0031', amount: 61000, by: 'Lê Minh', branch: 'TT', reason: 'Khách quen', ago: 600, by2: 'Nguyễn Văn Bình', why: 'Vượt chính sách, chỉ chủ được giảm trên 40%.' },
  { id: 9, status: 'auto', via: 'Tự duyệt (60 giây)', type: 'void', text: 'Hủy Cà phê đen ×1 · Bàn 7', amount: 28000, by: 'Lê Minh', branch: 'TT', reason: 'Khách đổi ý', ago: 130, by2: 'Hệ thống' },
  { id: 10, status: 'approved', via: 'Web', type: 'refund', text: 'Hoàn hóa đơn Q7-20261219-0044', amount: 82000, by: 'Phạm Hà', branch: 'Q7', reason: 'Món lỗi', ago: 1500, by2: 'Chủ cửa hàng' },
];
let items = seed();
let role = 'owner';
let preview = 'ok';
let tab = 'pending';
let pending = null;
let timer;
const show = (id, on) => { $(id).hidden = !on; };
const r = () => ROLES[role];
const late = (i) => i.ago >= ESCALATE_MIN;
const ago = (m) => (m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.floor(m / 60)} giờ trước` : `${Math.floor(m / 1440)} ngày trước`);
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
// Quản lý chỉ thấy chi nhánh mình và yêu cầu chưa leo thang; yêu cầu quá hạn chỉ Admin xử lý.
const visible = (i) => r().branches.includes(i.branch);
function actionState(i) {
  if (i.by === r().name) { return { ok: false, why: 'Bạn là người tạo, cần người khác duyệt' }; }
  if (late(i) && !r().admin) { return { ok: false, why: 'Đã lên Admin' }; }
  return { ok: true };
}
function applyFilters(list) {
  const t = $('type').value || 'all';
  const b = $('branch').value || 'all';
  return list.filter((i) => (t === 'all' || i.type === t) && (b === 'all' || i.branch === b));
}
const typeBadge = (i) => `<span class="type" data-t="${i.type}">${TYPE_NAME[i.type]}</span>`;
function pendingRow(i) {
  const st = actionState(i);
  const tr = document.createElement('tr');
  const left = Math.max(ESCALATE_MIN - i.ago, 0);
  tr.innerHTML = `<td>${typeBadge(i)}</td><th scope="row"></th><td class="amount"></td><td></td><td></td><td></td>
    <td class="due" data-late="${late(i)}">${late(i) ? 'Đã lên Admin' : `Còn ${left} phút`}<span class="why">${ago(i.ago)}</span></td>
    <td><div class="row-actions"></div></td>`;
  tr.querySelector('th').innerHTML = '<span class="t"></span><span class="why r"></span>';
  tr.querySelector('.t').textContent = i.text;
  tr.querySelector('.r').textContent = `Lý do: ${i.reason}`;
  tr.children[2].textContent = money(Math.abs(i.amount)) + (i.amount < 0 ? ' (thiếu)' : '');
  tr.children[3].textContent = i.by;
  tr.children[4].textContent = BRANCH_NAME[i.branch];
  tr.children[5].textContent = i.reason;
  tr.children[5].hidden = true;
  const box = tr.querySelector('.row-actions');
  const ok = Object.assign(document.createElement('button'), { type: 'button', className: 'btn sm primary', textContent: 'Duyệt', disabled: !st.ok });
  const no = Object.assign(document.createElement('button'), { type: 'button', className: 'btn sm secondary', textContent: 'Từ chối', disabled: !st.ok });
  ok.onclick = () => ask(i, 'approve');
  no.onclick = () => ask(i, 'reject');
  box.append(ok, no);
  if (!st.ok) { const w = document.createElement('span'); w.className = 'why'; w.textContent = st.why; box.append(w); }
  return tr;
}
function doneRow(i) {
  const tr = document.createElement('tr');
  const label = { approved: 'Đã duyệt', rejected: 'Từ chối', auto: 'Tự duyệt', expired: 'Hết hạn' }[i.status];
  tr.innerHTML = `<td>${typeBadge(i)}</td><th scope="row"></th><td class="amount"></td><td></td><td></td><td class="result" data-r="${i.status}"><b>${label}</b><span class="why"></span></td><td></td>`;
  tr.querySelector('th').textContent = i.text;
  tr.children[2].textContent = money(i.amount);
  tr.children[3].textContent = i.by;
  tr.children[4].textContent = BRANCH_NAME[i.branch];
  tr.querySelector('.why').textContent = i.why ?? i.via;
  tr.children[6].textContent = `${i.by2} · ${ago(i.ago)}`;
  return tr;
}
function head() {
  $('thead').innerHTML = tab === 'pending'
    ? '<tr><th scope="col">Loại</th><th scope="col">Nội dung</th><th scope="col">Số tiền</th><th scope="col">Người tạo</th><th scope="col">Chi nhánh</th><th scope="col" hidden></th><th scope="col">Hạn</th><th scope="col">Thao tác</th></tr>'
    : '<tr><th scope="col">Loại</th><th scope="col">Nội dung</th><th scope="col">Số tiền</th><th scope="col">Người tạo</th><th scope="col">Chi nhánh</th><th scope="col">Kết quả</th><th scope="col">Xử lý bởi</th></tr>';
}
function ask(i, mode) {
  pending = { i, mode };
  $('dlg-title').textContent = mode === 'approve' ? 'Duyệt yêu cầu?' : 'Từ chối yêu cầu?';
  $('facts').replaceChildren(...[['Loại', TYPE_NAME[i.type]], ['Nội dung', i.text], ['Số tiền', money(Math.abs(i.amount))], ['Người tạo', i.by], ['Lý do', i.reason]].map(([a, b]) => { const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd></dd>'; d.querySelector('dt').textContent = a; d.querySelector('dd').textContent = b; return d; }));
  show('reason-field', mode === 'reject');
  $('reason').value = '';
  $('reason-err').hidden = true;
  $('dlg-note').textContent = mode === 'approve' ? 'Quyết định được ghi vào nhật ký kèm tên bạn và thời gian. Thu ngân thấy kết quả ngay trên máy bán hàng.' : 'Lý do từ chối gửi lại cho người tạo yêu cầu.';
  $('dlg-ok').textContent = mode === 'approve' ? 'Duyệt' : 'Từ chối';
  $('dlg-ok').className = `btn sm ${mode === 'approve' ? 'primary' : 'danger'}`;
  $('dlg').showModal();
}
$('form').onsubmit = (e) => {
  e.preventDefault();
  const { i, mode } = pending;
  if (mode === 'reject' && !$('reason').value.trim()) { $('reason-err').textContent = 'Nhập lý do từ chối.'; $('reason-err').hidden = false; $('reason').focus(); return; }
  Object.assign(i, { status: mode === 'approve' ? 'approved' : 'rejected', via: 'Web', by2: r().name, ago: 0, why: mode === 'reject' ? $('reason').value.trim() : undefined });
  $('dlg').close();
  toast(mode === 'approve' ? 'Đã duyệt. Máy bán hàng nhận kết quả ngay.' : 'Đã từ chối và gửi lý do cho người tạo.');
  render();
};
$('dlg-cancel').onclick = () => $('dlg').close();
function emptyText(total) {
  if (total === 0) { return tab === 'pending' ? 'Không có yêu cầu nào cần duyệt.' : 'Chưa có yêu cầu nào được xử lý.'; }
  return 'Không có yêu cầu khớp bộ lọc.';
}
function render() {
  const ready = !['loading', 'error'].includes(preview) && !r().denied;
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  show('no-access', Boolean(r().denied));
  $('no-access').textContent = r().denied ?? '';
  show('pane', ready);
  $('who').textContent = r().name;
  $('who-scope').textContent = r().scope;
  $('scope-name').textContent = r().scope;
  show('branch-field', r().branches.length > 1);
  const mine = preview === 'empty' ? [] : items.filter(visible);
  const pend = mine.filter((i) => !i.status);
  $('tab-count').textContent = pend.length || '';
  $('nav-count').textContent = pend.length || '';
  if (!ready) { return; }
  head();
  const base = tab === 'pending' ? pend : mine.filter((i) => i.status).sort((a, b) => a.ago - b.ago);
  const list = applyFilters(base);
  $('rows').replaceChildren(...list.map(tab === 'pending' ? pendingRow : doneRow));
  show('table', list.length > 0);
  show('empty', list.length === 0);
  $('empty').textContent = emptyText(base.length);
  $('rule').textContent = tab === 'pending'
    ? `Người duyệt không được là người tạo. Yêu cầu quá ${ESCALATE_MIN} phút chưa duyệt sẽ lên Admin (cấu hình). ${r().admin ? '' : 'Bạn chỉ thấy yêu cầu của chi nhánh mình.'}`
    : 'Hiển thị 30 ngày gần nhất. Mọi quyết định đã ghi vào nhật ký.';
}
function setTab(next) {
  tab = next;
  for (const t of ['pending', 'done']) { $(`tab-${t}`).setAttribute('aria-selected', String(t === next)); }
  render();
}
for (const t of ['pending', 'done']) { $(`tab-${t}`).onclick = () => setTab(t); }
function setPreview(next) {
  preview = next;
  items = seed();
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  render();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
for (const b of document.querySelectorAll('#roles button')) {
  b.onclick = () => { role = b.dataset.role; for (const x of document.querySelectorAll('#roles button')) { x.setAttribute('aria-pressed', String(x === b)); } render(); };
}
$('retry').onclick = () => setPreview('ok');
$('theme').onclick = () => { const x = document.documentElement; x.dataset.theme = x.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('menu').onclick = () => $('app').classList.toggle('compact');
fill('type', TYPES, 'all');
fill('branch', BRANCHES, 'all');
$('type').onchange = render;
$('branch').onchange = render;
render();
