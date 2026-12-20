const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const MAX_AMOUNT = 1_000_000_000;
const DENOMS = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000];
const LEFT_OVER = 2_000_000;
const NOW = '07:05';
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'];
const money = (v) => `${v.toLocaleString('vi-VN')}đ`;
let preview = 'ok';
let qty = Object.fromEntries(DENOMS.map((d) => [d, 0]));
let timer;
const show = (id, on) => { $(id).hidden = !on; };
const value = () => Number($('amount').value.replace(/\D/g, '')) || 0;
function toast(text) {
  clearTimeout(timer);
  $('toast').textContent = text;
  $('toast').classList.add('show');
  timer = setTimeout(() => $('toast').classList.remove('show'), TOAST_DURATION);
}
function err(id, message) {
  $(id).hidden = !message;
  $(id).textContent = message ?? '';
}
function setAmount(n) {
  $('amount').value = n ? n.toLocaleString('vi-VN') : '';
  check();
}
function check() {
  const n = value();
  const diff = n - LEFT_OVER;
  const differs = $('amount').value !== '' && diff !== 0;
  show('diff', differs);
  $('diff').textContent = `Lệch ${diff > 0 ? '+' : '-'}${money(Math.abs(diff))} so với tiền ca trước để lại (${money(LEFT_OVER)}). Cần ghi chú lý do.`;
  err('amount-err', '');
  err('note-err', '');
  $('amount-box').dataset.invalid = 'false';
}
function drawPad() {
  $('pad').replaceChildren(...KEYS.map((k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = k;
    b.setAttribute('aria-label', k === '⌫' ? 'Xóa số cuối' : k);
    b.onclick = () => {
      const digits = $('amount').value.replace(/\D/g, '');
      const next = k === '⌫' ? digits.slice(0, -1) : digits + k;
      if (Number(next) > MAX_AMOUNT) { return; }
      setAmount(Number(next));
    };
    return b;
  }));
}
function drawCount() {
  $('count-rows').replaceChildren(...DENOMS.map((d) => {
    const row = document.createElement('div');
    row.className = 'denom';
    row.innerHTML = `<span class="num">${d.toLocaleString('vi-VN')}đ</span><div class="stepper"><button type="button" aria-label="Giảm tờ ${d}">−</button><output aria-live="polite">${qty[d]}</output><button type="button" aria-label="Tăng tờ ${d}">+</button></div><span class="sub num">${money(qty[d] * d)}</span>`;
    const [minus, plus] = row.querySelectorAll('button');
    minus.onclick = () => { qty[d] = Math.max(0, qty[d] - 1); drawCount(); };
    plus.onclick = () => { qty[d] += 1; drawCount(); };
    return row;
  }));
  $('count-sum').textContent = money(DENOMS.reduce((s, d) => s + qty[d] * d, 0));
}
$('count-toggle').onclick = () => {
  const open = $('count').hidden;
  show('count', open);
  $('count-toggle').setAttribute('aria-expanded', String(open));
};
$('count-clear').onclick = () => { qty = Object.fromEntries(DENOMS.map((d) => [d, 0])); drawCount(); };
$('count-apply').onclick = () => { setAmount(DENOMS.reduce((s, d) => s + qty[d] * d, 0)); toast('Đã lấy tổng từ bảng đếm.'); };
$('use-left').onclick = () => setAmount(LEFT_OVER);
for (const b of document.querySelectorAll('[data-amount]')) { b.onclick = () => { $('amount').value = '0'; check(); }; }
$('amount').oninput = () => { const n = Math.min(value(), MAX_AMOUNT); $('amount').value = $('amount').value === '' ? '' : n.toLocaleString('vi-VN'); check(); };
$('note').oninput = () => err('note-err', '');
$('form').onsubmit = (event) => {
  event.preventDefault();
  show('save-error', false);
  if ($('amount').value === '') {
    err('amount-err', 'Nhập số tiền đầu ca. Két trống thì nhập 0.');
    $('amount-box').dataset.invalid = 'true';
    $('amount').focus();
    return;
  }
  if (value() !== LEFT_OVER && !$('note').value.trim()) {
    err('note-err', 'Số tiền khác số ca trước để lại. Ghi lý do vào ghi chú.');
    $('note').focus();
    return;
  }
  if (preview === 'save-error') { show('save-error', true); return; }
  show('form', false);
  show('done', true);
  $('done-text').textContent = `Ca bắt đầu lúc ${NOW} với ${money(value())} tiền đầu ca. Chúc ${$('cashier').textContent} một ca suôn sẻ.`;
  toast('Đã mở ca.');
};
function blocked(title, text, actions) {
  $('blocked-title').textContent = title;
  $('blocked-text').textContent = text;
  $('blocked-actions').replaceChildren(...actions);
  show('blocked', true);
}
function button(label, cls, href) {
  const el = document.createElement(href ? 'a' : 'button');
  el.className = `btn ${cls}`;
  el.textContent = label;
  if (href) { el.href = href; } else { el.type = 'button'; }
  return el;
}
function render() {
  const ready = !['loading', 'error'].includes(preview);
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  show('denied', preview === 'denied');
  show('blocked', false);
  show('done', false);
  show('save-error', false);
  show('hours-note', preview === 'late');
  const canOpen = ready && !['denied', 'mine', 'other', 'off'].includes(preview);
  show('form', canOpen);
  if (preview === 'mine') { blocked('Ca của bạn đang mở', `Bạn đã mở ca lúc 06:58 với ${money(2000000)} tiền đầu ca. Vào bán hàng tiếp.`, [button('Vào sơ đồ bàn', 'primary big', 'p02-table-map.html')]); }
  if (preview === 'off') { blocked('Chi nhánh này không quản lý tiền theo ca', 'Bạn không cần mở ca. Vào bán hàng luôn; báo cáo được gộp theo ngày. Chủ hoặc quản lý bật lại ở Chi nhánh, mục Luồng đơn.', [button('Vào sơ đồ bàn', 'primary big', 'p02-table-map.html'), button('Mở cấu hình chi nhánh', 'secondary', 'a50-branches.html')]); }
  if (preview === 'other') {
    const mgr = button('Nhờ quản lý đóng ca', 'secondary');
    mgr.onclick = () => toast('Đã gửi yêu cầu cho quản lý chi nhánh.');
    blocked('Thiết bị này đang có ca của người khác', 'Nguyễn Thị Hoa mở ca lúc 06:40 và chưa chốt. Cần chốt ca đó trước khi mở ca mới.', [mgr]);
  }
  $('open').disabled = false;
}
function setPreview(next) {
  preview = next;
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  $('amount').value = '';
  $('note').value = '';
  err('amount-err', '');
  err('note-err', '');
  show('diff', false);
  render();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
$('retry').onclick = () => setPreview('ok');
$('theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('left').textContent = money(LEFT_OVER);
$('clock').textContent = `Hôm nay ${NOW}`;
drawPad();
drawCount();
setPreview('ok');
