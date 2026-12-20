const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const MAX_THANKS = 200;
/* enum hệ thống */
const PAPERS = [['58', '58 mm'], ['80', '80 mm']];
const QR_KINDS = [['none', 'Không in'], ['link', 'Đường dẫn đánh giá'], ['wifi', 'Wi-Fi']];
const BRANCHES = [['b1', 'CN Trung tâm'], ['b2', 'CN Quận 7']];
const PRINTERS = [['p3', 'Máy in hóa đơn'], ['p1', 'Máy in quầy bar']];
const ROLES = {
  owner: { name: 'Chủ cửa hàng', can: true },
  manager: { name: 'Nguyễn Văn Bình', can: false, note: 'Mẫu hóa đơn là cấu hình toàn tổ chức nên chỉ chủ cửa hàng sửa được. Bạn chỉ xem.' },
  cashier: { name: 'Lê Minh', can: false, note: 'Chỉ chủ cửa hàng sửa được mẫu hóa đơn.' },
};
const BRANCH_INFO = { b1: ['12 Nguyễn Huệ, Q.1, TP.HCM', '028 3822 0000', '0312345678'], b2: ['88 Nguyễn Lương Bằng, Q.7, TP.HCM', '028 5412 0000', '0312345678-001'] };
const seed = () => ({
  b1: { paper: '80', logo: true, shop: 'Quán Cà Phê Lan', title: 'HÓA ĐƠN BÁN HÀNG', table: true, cashier: true, time: true, customer: true, tax: true, options: true, thanks: 'Cảm ơn quý khách.\nHẹn gặp lại!', qr: 'link', qrText: 'https://quancaphelan.vn/danh-gia' },
  b2: { paper: '58', logo: false, shop: 'Quán Cà Phê Lan Q7', title: 'HÓA ĐƠN', table: true, cashier: false, time: true, customer: false, tax: false, options: false, thanks: 'Cảm ơn quý khách.', qr: 'none', qrText: '' },
});
const SAMPLE = [['Cà phê sữa', 2, 64000, 'Size L, Ít đá'], ['Bánh tiramisu', 1, 55000, '']];
let data = seed();
let branch = 'b1';
let role = 'owner';
let preview = 'ok';
let dirty = false;
let timer;
const can = () => ROLES[role].can;
const show = (id, on) => { $(id).hidden = !on; };
const money = (v) => `${v.toLocaleString('vi-VN')}đ`;
const cur = () => data[branch];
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
function esc(text) { return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;'); }
function qrSvg(seed) {
  const n = 21;
  let h = [...seed].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 11);
  const origins = [[0, 0], [n - 7, 0], [0, n - 7]];
  let cells = '';
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      h = (Math.imul(h, 1103515245) + 12345) >>> 0;
      const f = origins.find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
      const on = f ? [x - f[0], y - f[1]].some((v) => v === 0 || v === 6) || [x - f[0], y - f[1]].every((v) => v > 1 && v < 5) : (h >> 16) % 2 === 0;
      if (on) { cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
    }
  }
  return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="Mã QR minh họa">${cells}</svg>`;
}
function line(left, right) { return `<div class="r"><span>${left}</span><span>${right}</span></div>`; }
function drawReceipt() {
  const c = cur();
  const [addr, phone, tax] = BRANCH_INFO[branch];
  const subtotal = SAMPLE.reduce((s, [, q, p]) => s + q * p, 0);
  const vat = Math.round(subtotal * 8 / 108);
  const items = SAMPLE.map(([name, qty, price, opt]) => `${line(esc(name), money(qty * price))}<div>  ${qty} x ${money(price)}</div>${c.options && opt ? `<div>  + ${esc(opt)}</div>` : ''}`).join('');
  const info = [`Mã đơn: HD0042`, c.table ? 'Bàn: T1-03' : '', c.cashier ? 'Thu ngân: Lê Minh' : '', c.time ? 'Giờ: 20/12/2026 16:20' : ''].filter(Boolean).map((t) => `<div>${t}</div>`).join('');
  $('receipt').style.setProperty('--w', c.paper);
  $('receipt').innerHTML = `<div class="c">${c.logo ? '<span class="mark" aria-hidden="true">S</span>' : ''}<div class="big">${esc(c.shop) || '…'}</div><div>${addr}</div><div>ĐT: ${phone} · MST: ${tax}</div></div><hr><div class="c b">${esc(c.title) || '…'}</div>${info}<hr>${items}<hr>${line('Tạm tính', money(subtotal))}${line('Giảm giá', '-' + money(10000))}${c.tax ? line('Đã gồm VAT 8%', money(vat)) : ''}<div class="r big"><span>Tổng cộng</span><span>${money(subtotal - 10000)}</span></div>${line('Tiền mặt', money(200000))}${line('Tiền thừa', money(200000 - (subtotal - 10000)))}${c.customer ? `<hr><div>Khách: Nguyễn An · +${Math.floor((subtotal - 10000) / 1000)} điểm</div>` : ''}<hr><div class="c">${esc(c.thanks).replaceAll('\n', '<br>')}</div>${c.qr !== 'none' ? `${qrSvg(c.qr + c.qrText)}<div class="c">${c.qr === 'wifi' ? 'Quét để vào Wi-Fi' : 'Quét để đánh giá'}</div>` : ''}`;
}
function bind() {
  const c = cur();
  $('logo').checked = c.logo;
  $('shop').value = c.shop;
  $('title').value = c.title;
  $('f-table').checked = c.table;
  $('f-cashier').checked = c.cashier;
  $('f-time').checked = c.time;
  $('f-customer').checked = c.customer;
  $('f-tax').checked = c.tax;
  $('f-options').checked = c.options;
  $('thanks').value = c.thanks;
  fill('paper', PAPERS, c.paper);
  fill('qr', QR_KINDS, c.qr);
  $('qr-text').value = c.qrText;
  fill('printer', PRINTERS, 'p3');
  syncQr();
  count();
  drawReceipt();
}
function syncQr() { show('qr-field', cur().qr !== 'none'); $('qr-text').disabled = !can(); }
function count() { $('thanks-count').textContent = $('thanks').value.length; }
function markDirty() { dirty = true; show('dirty', true); show('save-error', false); }
function read() {
  const c = cur();
  Object.assign(c, { logo: $('logo').checked, shop: $('shop').value, title: $('title').value, table: $('f-table').checked, cashier: $('f-cashier').checked, time: $('f-time').checked, customer: $('f-customer').checked, tax: $('f-tax').checked, options: $('f-options').checked, thanks: $('thanks').value, paper: $('paper').value, qr: $('qr').value, qrText: $('qr-text').value });
  syncQr();
  count();
  drawReceipt();
}
for (const el of document.querySelectorAll('#rform input, #rform textarea')) { el.addEventListener('input', () => { read(); markDirty(); }); el.addEventListener('change', () => { read(); markDirty(); }); }
for (const id of ['paper', 'qr']) { $(id).addEventListener('change', () => { read(); markDirty(); }); }
function validate() {
  const c = cur();
  err('shop-err', !c.shop.trim() ? 'Nhập tên cửa hàng.' : '');
  err('title-err', !c.title.trim() ? 'Nhập tiêu đề hóa đơn.' : '');
  err('thanks-err', c.thanks.length > MAX_THANKS ? `Lời cảm ơn tối đa ${MAX_THANKS} ký tự.` : '');
  err('qr-err', c.qr === 'link' && !/^https:\/\/\S+$/.test(c.qrText) ? 'Nhập đường dẫn bắt đầu bằng https://.' : c.qr === 'wifi' && !c.qrText.trim() ? 'Nhập nội dung Wi-Fi, ví dụ WIFI:T:WPA;S:tenmang;P:matkhau;;' : '');
  return ['shop-err', 'title-err', 'thanks-err', 'qr-err'].every((id) => $(id).hidden);
}
$('rform').onsubmit = (event) => {
  event.preventDefault();
  if (!validate()) { return; }
  if (preview === 'save-error') { show('save-error', true); return; }
  dirty = false;
  show('dirty', false);
  toast('Đã lưu mẫu hóa đơn.');
};
$('test').onclick = () => toast(`Đã gửi hóa đơn thử tới ${PRINTERS.find(([k]) => k === $('printer').value)[1]}.`);
$('branch').onchange = () => {
  if (dirty && !window.confirm('Đổi chi nhánh sẽ bỏ các thay đổi chưa lưu. Tiếp tục?')) { $('branch').value = branch; $('branch').sync?.(); return; }
  dirty = false;
  show('dirty', false);
  branch = $('branch').value;
  bind();
  applyRole();
};
function applyRole() {
  const note = ROLES[role].note;
  show('no-access', Boolean(note));
  $('no-access').textContent = note ?? '';
  $('who').textContent = ROLES[role].name;
  const lock = !can();
  for (const c of document.querySelectorAll('#rform input, #rform textarea, #rform select, #save')) { c.disabled = lock; }
  for (const id of ['branch', 'printer']) { $(id).disabled = false; const b = $(`${id}-button`); if (b) { b.disabled = false; } }
  $('test').disabled = false;
}
function render() {
  const ready = !['loading', 'error'].includes(preview);
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  show('editor', ready);
  $('save').hidden = !ready;
  $('test').hidden = !ready;
  if (!ready) { return; }
  fill('branch', BRANCHES, branch);
  bind();
  applyRole();
}
function setPreview(next) {
  preview = next;
  data = seed();
  dirty = false;
  show('dirty', false);
  show('save-error', false);
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  render();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview === 'save-error' ? 'save-error' : b.dataset.preview); }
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
setPreview('ok');
