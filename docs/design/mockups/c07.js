const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const PIN_LENGTH = 4;
const MAX_TRIES = 5;
const LOCK_MINUTES = 5;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Xóa', '0', '⌫'];
const money = (v) => `${v.toLocaleString('vi-VN')}đ`;
// PIN thuộc hồ sơ nhân viên (A40), lưu băm. Mẫu: người nhập PIN là người duyệt.
const PINS = { 1234: { name: 'Nguyễn Văn Bình', ok: true }, 2222: { name: 'Lê Minh', self: true }, 3333: { name: 'Trần Văn Nam', noRole: true }, '0000': { name: 'Phạm Thu Hà', otherBranch: true } };
const KINDS = {
  void: { title: 'Hủy món đã gửi bếp', btn: 'Hủy món Bánh mì', needReason: true, reasons: ['Khách đổi ý', 'Làm sai món', 'Hết món', 'Khác'], facts: [['Món', 'Bánh mì ×1'], ['Bàn', '12'], ['Trạng thái', 'Đã gửi bếp 3 phút trước'], ['Số tiền', money(29000)]], done: 'Đã hủy Bánh mì', tag: 'Đã hủy', hint: 'Món đã gửi bếp, hủy cần quản lý duyệt (quyền order.void).' },
  'void-fast': { title: 'Hủy món', btn: 'Hủy món Bánh mì', auto: true, facts: [['Món', 'Bánh mì ×1'], ['Trạng thái', 'Gửi bếp 40 giây trước, chưa chế biến']], done: 'Đã hủy Bánh mì', tag: 'Đã hủy', hint: 'Chưa chế biến và trong 60 giây: tự duyệt, vẫn ghi nhật ký.' },
  discount: { title: 'Giảm giá vượt mức', btn: 'Giảm 30% cả đơn', needReason: true, reasons: ['Khách quen', 'Sự cố phục vụ', 'Quản lý đồng ý', 'Khác'], facts: [['Giảm', '30% = 28.800đ'], ['Mức thu ngân được giảm', 'tối đa 20%'], ['Tổng sau giảm', money(67200)]], done: 'Đã giảm 30%', tag: 'Giảm 30%', hint: 'Vượt mức cho phép của thu ngân (quyền order.discount).' },
  refund: { title: 'Hoàn tiền', btn: 'Hoàn tiền hóa đơn', needReason: true, reasons: ['Món lỗi', 'Thu nhầm', 'Khách trả món', 'Khác'], facts: [['Hóa đơn', 'TT-20261220-0012'], ['Đã thanh toán', 'Tiền mặt'], ['Số tiền hoàn', money(96000)]], done: 'Đã hoàn tiền', tag: 'Đã hoàn', hint: 'Hoàn tiền luôn cần quản lý duyệt (quyền payment.refund).' },
};
let kind = 'void';
let preview = 'ok';
let pin = '';
let tries = 0;
let reason = '';
let timer;
const show = (id, on) => { $(id).hidden = !on; };
function toast(text) {
  clearTimeout(timer);
  $('toast').textContent = text;
  $('toast').classList.add('show');
  timer = setTimeout(() => $('toast').classList.remove('show'), TOAST_DURATION);
}
function btn(label, cls, onClick, disabled) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: `btn ${cls}`, textContent: label });
  b.onclick = onClick;
  b.disabled = Boolean(disabled);
  return b;
}
function dots(bad) {
  $('dots').dataset.bad = String(Boolean(bad));
  $('dots').setAttribute('aria-label', `PIN đã nhập ${pin.length} trên ${PIN_LENGTH} số`);
  $('dots').replaceChildren(...Array.from({ length: PIN_LENGTH }, (_, i) => { const dot = document.createElement('i'); dot.dataset.on = String(i < pin.length); return dot; }));
}
function drawPad(disabled) {
  $('pad').replaceChildren(...KEYS.map((k) => btn(k, '', () => press(k), disabled)));
}
function press(k) {
  setErr('');
  if (k === 'Xóa') { pin = ''; } else if (k === '⌫') { pin = pin.slice(0, -1); } else if (pin.length < PIN_LENGTH) { pin += k; }
  dots(false);
  refreshFoot();
}
function setErr(text) {
  $('pin-err').hidden = !text;
  $('pin-err').textContent = text;
}
function reasonOk() { return !KINDS[kind].needReason || (reason && (reason !== 'Khác' || $('reason-text').value.trim())); }
function drawReasons() {
  const k = KINDS[kind];
  show('reason-box', Boolean(k.needReason));
  $('reasons').replaceChildren(...(k.reasons ?? []).map((r) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: r });
    b.setAttribute('aria-pressed', String(reason === r));
    b.onclick = () => { reason = r; show('reason-text', r === 'Khác'); $('reason-err').hidden = true; drawReasons(); refreshFoot(); };
    return b;
  }));
}
function refreshFoot() {
  const k = KINDS[kind];
  const locked = preview === 'locked';
  const off = preview === 'offline';
  const foot = [];
  if (k.auto) {
    foot.push(btn('Đóng', 'secondary', closeDlg), btn(k.btn, 'primary', () => finish('Tự duyệt (trong 60 giây)')));
  } else {
    foot.push(btn('Hủy', 'secondary', closeDlg));
    const ask = btn('Quản lý không có ở quầy? Gửi yêu cầu', 'secondary', sendRequest, off || !reasonOk());
    foot.push(ask, btn('Duyệt', 'primary', submit, locked || off || pin.length < PIN_LENGTH));
  }
  $('foot').replaceChildren(...foot);
}
function sendRequest() {
  closeDlg();
  toast('Đã gửi yêu cầu cho quản lý. Xem ở Hàng chờ duyệt; món giữ nguyên cho tới khi được duyệt.');
}
function submit() {
  if (!reasonOk()) { $('reason-err').textContent = 'Chọn hoặc ghi lý do trước khi duyệt.'; show('reason-err', true); return; }
  const who = PINS[pin];
  if (preview === 'wrong' || !who) { fail(); return; }
  if (who.self) { setErr('Bạn không thể tự duyệt yêu cầu do chính bạn tạo.'); reset(); return; }
  if (who.noRole) { setErr(`${who.name} không có quyền duyệt thao tác này.`); reset(); return; }
  if (who.otherBranch) { setErr(`${who.name} không phụ trách chi nhánh này.`); reset(); return; }
  finish(`Duyệt bởi ${who.name} lúc 10:31`);
}
function reset() { pin = ''; dots(true); refreshFoot(); }
function fail() {
  tries += 1;
  if (tries >= MAX_TRIES) { preview = 'locked'; setPreview('locked'); return; }
  setErr(`PIN không đúng. Còn ${MAX_TRIES - tries} lần thử.`);
  reset();
}
function finish(text) {
  const k = KINDS[kind];
  show('pin-box', false); show('reason-box', false); show('demo', false); show('done', true);
  $('done-title').textContent = k.done;
  $('done-text').textContent = text;
  $('foot').replaceChildren(btn('Xong', 'primary', closeDlg));
  $('line-tag').textContent = k.tag;
  show('line-tag', true);
}
function closeDlg() { $('dlg').close(); }
function openDlg() {
  const k = KINDS[kind];
  pin = '';
  reason = '';
  tries = preview === 'wrong' ? 2 : 0;
  $('dlg-title').textContent = k.auto ? 'Xác nhận hủy món' : 'Cần quản lý duyệt';
  $('dlg-sub').textContent = k.title;
  $('facts').replaceChildren(...k.facts.map(([a, b]) => { const d = document.createElement('div'); d.innerHTML = '<dt></dt><dd></dd>'; d.querySelector('dt').textContent = a; d.querySelector('dd').textContent = b; return d; }));
  $('reason-text').value = '';
  show('reason-text', false); show('reason-err', false); show('done', false);
  show('pin-box', !k.auto); show('demo', !k.auto);
  show('offline', preview === 'offline');
  const locked = preview === 'locked';
  setErr(locked ? `Nhập sai quá ${MAX_TRIES} lần. Thử lại sau ${LOCK_MINUTES} phút hoặc gửi yêu cầu cho quản lý.` : preview === 'wrong' ? `PIN không đúng. Còn ${MAX_TRIES - tries} lần thử.` : '');
  dots(preview === 'wrong' || locked);
  drawPad(locked || preview === 'offline');
  drawReasons();
  refreshFoot();
  if (!$('dlg').open) { $('dlg').showModal(); }
}
function setKind(next) {
  kind = next;
  $('act').textContent = KINDS[next].btn;
  $('act-hint').textContent = KINDS[next].hint;
  $('total').textContent = money(96000);
  show('line-tag', false);
  for (const b of document.querySelectorAll('#kinds button')) { b.setAttribute('aria-pressed', String(b.dataset.kind === next)); }
}
function setPreview(next) {
  preview = next;
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  openDlg();
}
for (const b of document.querySelectorAll('#kinds button')) { b.onclick = () => { setKind(b.dataset.kind); openDlg(); }; }
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
$('act').onclick = openDlg;
$('reason-text').oninput = refreshFoot;
$('theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
setKind('void');
openDlg();
