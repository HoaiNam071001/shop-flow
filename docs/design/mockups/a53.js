const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const PENDING_TRANSFER_ORDERS = 2;
const NUMBER_PATTERN = /^\d{6,19}$/;
const OWNER_PATTERN = /^[A-Z0-9 ]{3,60}$/;
const PREFIX_PATTERN = /^[A-Za-z0-9]{0,8}$/;
/* enum hệ thống */
const BANKS = [['VCB', 'Vietcombank'], ['TCB', 'Techcombank'], ['MB', 'MB Bank'], ['ACB', 'ACB'], ['BIDV', 'BIDV'], ['VPB', 'VPBank']];
const ROUNDINGS = [['0', 'Không làm tròn'], ['100', '100 đồng'], ['500', '500 đồng'], ['1000', '1.000 đồng']];
const ROUND_MODES = [['nearest', 'Gần nhất'], ['down', 'Xuống'], ['up', 'Lên']];
const BRANCHES = [['b1', 'CN Trung tâm'], ['b2', 'CN Quận 7']];
const ROLES = {
  owner: { name: 'Chủ cửa hàng', can: true },
  manager: { name: 'Nguyễn Văn Bình', can: false, note: 'Thanh toán là cấu hình toàn tổ chức nên chỉ chủ cửa hàng sửa được. Bạn chỉ xem.' },
  cashier: { name: 'Lê Minh', can: false, note: 'Chỉ chủ cửa hàng sửa được cấu hình thanh toán.' },
};
const seed = () => ({
  accounts: [
    { id: 'a1', bank: 'VCB', number: '0123456789', owner: 'CONG TY TNHH CA PHE LAN' },
    { id: 'a2', bank: 'MB', number: '9876543210', owner: 'NGUYEN THI LAN' },
  ],
  methods: {
    b1: [
      { id: 'cash', name: 'Tiền mặt', on: true, locked: true },
      { id: 'transfer', name: 'Chuyển khoản', on: true, account: 'a1', prefix: 'SF', manual: true, ref: false },
      { id: 'vietqr', name: 'VietQR', on: true, account: 'a1', prefix: 'SF', manual: true, ref: false },
      { id: 'card', name: 'Thẻ', on: false, manual: true, ref: true },
      { id: 'wallet', name: 'Ví nội bộ', on: false, soon: true },
    ],
    b2: [
      { id: 'cash', name: 'Tiền mặt', on: true, locked: true },
      { id: 'transfer', name: 'Chuyển khoản', on: true, account: 'a2', prefix: 'SF', manual: true, ref: false },
      { id: 'vietqr', name: 'VietQR', on: false, account: '', prefix: 'SF', manual: true, ref: false },
      { id: 'card', name: 'Thẻ', on: false, manual: true, ref: true },
      { id: 'wallet', name: 'Ví nội bộ', on: false, soon: true },
    ],
  },
  rounding: '0',
  roundMode: 'nearest',
});
const NOTES = {
  cash: 'Luôn bật. Thu ngân nhập tiền khách đưa, hệ thống tính tiền thừa.',
  transfer: 'Khách tự chuyển, thu ngân xác nhận khi thấy tiền về.',
  vietqr: 'Hiện mã QR theo số tiền và mã đơn. Chỉ hiện ở POS khi có tài khoản nhận.',
  card: 'Ghi nhận thủ công khi quẹt máy POS thẻ riêng. Hệ thống không nối máy thẻ.',
  wallet: 'Sắp có (V2).',
};
let data = seed();
let branch = 'b1';
let role = 'owner';
let preview = 'ok';
let tab = 'methods';
let editing = null;
let confirmAction = null;
let timer;
const can = () => ROLES[role].can;
const show = (id, on) => { $(id).hidden = !on; };
const methods = () => data.methods[branch];
const bank = (id) => BANKS.find(([k]) => k === id)?.[1] ?? id;
const account = (id) => data.accounts.find((a) => a.id === id);
const masked = (n) => `${'•'.repeat(Math.max(n.length - 4, 0))}${n.slice(-4)}`;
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
function ask(title, text, okLabel, action) {
  $('confirm-title').textContent = title;
  $('confirm-text').textContent = text;
  $('confirm-ok').textContent = okLabel;
  confirmAction = action;
  $('confirm').showModal();
}
function configText(m) {
  if (m.soon) { return '<span class="soon">Chưa hỗ trợ</span>'; }
  if (m.id === 'cash') { return '<span class="hint">Không cần cấu hình</span>'; }
  const acc = account(m.account);
  const parts = [];
  if (['transfer', 'vietqr'].includes(m.id)) { parts.push(acc ? `${bank(acc.bank)} ${masked(acc.number)}` : '<span class="badge warn">Chưa chọn tài khoản</span>'); }
  parts.push(m.manual ? 'Xác nhận thủ công' : 'Không cho xác nhận thủ công');
  if (m.ref) { parts.push('Bắt buộc mã giao dịch'); }
  return parts.join(' · ');
}
function drawMethods() {
  const list = methods();
  $('method-rows').replaceChildren(...list.map((m, i) => {
    const row = document.createElement('tr');
    row.innerHTML = `<th scope="row">${m.name}<small class="hint sub">${NOTES[m.id]}</small></th>
      <td>${configText(m)}${m.id !== 'cash' && !m.soon ? ' <button type="button" class="btn sm secondary" data-edit>Cấu hình</button>' : ''}</td>
      <td><label class="switch-cell"><input type="checkbox" role="switch" aria-label="Bật ${m.name}" ${m.on ? 'checked' : ''} ${m.locked || m.soon ? 'disabled' : ''}></label></td>
      <td><div class="row-actions"><button type="button" class="btn sm secondary" data-up aria-label="Đưa ${m.name} lên">↑</button><button type="button" class="btn sm secondary" data-down aria-label="Đưa ${m.name} xuống">↓</button></div></td>`;
    row.querySelector('[data-edit]')?.addEventListener('click', () => openMethod(m));
    row.querySelector('input').onchange = (e) => toggle(m, e.target);
    const up = row.querySelector('[data-up]');
    const down = row.querySelector('[data-down]');
    up.disabled = i === 0;
    down.disabled = i === list.length - 1;
    up.onclick = () => move(i, i - 1);
    down.onclick = () => move(i, i + 1);
    return row;
  }));
  const qr = methods().find((m) => m.id === 'vietqr');
  const bad = qr.on && !account(qr.account);
  show('warn', bad);
  $('warn').textContent = 'VietQR đang bật nhưng chưa chọn tài khoản nhận tiền, nên POS sẽ ẩn VietQR. Bấm Cấu hình ở dòng VietQR để chọn tài khoản.';
}
function move(a, b) {
  const list = methods();
  [list[a], list[b]] = [list[b], list[a]];
  drawMethods();
  applyRole();
}
function toggle(m, input) {
  if (!input.checked && m.id === 'transfer' && PENDING_TRANSFER_ORDERS > 0) {
    input.checked = true;
    toast(`Còn ${PENDING_TRANSFER_ORDERS} đơn đang chờ chuyển khoản, chưa tắt được. Xử lý các đơn đó trước.`);
    return;
  }
  if (input.checked && ['transfer', 'vietqr'].includes(m.id) && data.accounts.length === 0) {
    input.checked = false;
    toast('Chưa có tài khoản nhận tiền. Thêm tài khoản ở tab Tài khoản nhận tiền trước.');
    return;
  }
  m.on = input.checked;
  toast(`Đã ${m.on ? 'bật' : 'tắt'} ${m.name} ở ${BRANCHES.find(([k]) => k === branch)[1]}.`);
  drawMethods();
  applyRole();
}
function openMethod(m) {
  editing = m;
  $('mdetail-title').textContent = `Cấu hình ${m.name}`;
  const pay = ['transfer', 'vietqr'].includes(m.id);
  show('macc-field', pay);
  show('mprefix-field', pay);
  $('mnote').textContent = m.id === 'card' ? 'Thẻ chỉ để ghi nhận. Nên bắt buộc ghi mã giao dịch để đối soát với máy thẻ.' : '';
  if (pay) { fill('macc', data.accounts.map((a) => [a.id, `${bank(a.bank)} ${masked(a.number)}`]), m.account || data.accounts[0]?.id); }
  $('mprefix').value = m.prefix ?? '';
  $('mmanual').checked = m.manual;
  $('mref').checked = m.ref;
  err('mprefix-err', '');
  err('macc-err', pay && data.accounts.length === 0 ? 'Chưa có tài khoản nhận tiền.' : '');
  demoPrefix();
  $('mdetail').showModal();
}
const demoPrefix = () => { $('mprefix-demo').textContent = `${$('mprefix').value || ''}HD0042`; };
$('mprefix').oninput = demoPrefix;
$('mform').onsubmit = (event) => {
  event.preventDefault();
  const pay = ['transfer', 'vietqr'].includes(editing.id);
  err('mprefix-err', pay && !PREFIX_PATTERN.test($('mprefix').value) ? 'Chỉ dùng chữ không dấu và số, tối đa 8 ký tự.' : '');
  err('macc-err', pay && data.accounts.length === 0 ? 'Chưa có tài khoản nhận tiền.' : '');
  if (!$('mprefix-err').hidden || !$('macc-err').hidden) { return; }
  Object.assign(editing, { account: pay ? $('macc').value : editing.account, prefix: pay ? $('mprefix').value : editing.prefix, manual: $('mmanual').checked, ref: $('mref').checked });
  $('mdetail').close();
  toast(`Đã lưu cấu hình ${editing.name}.`);
  drawMethods();
  applyRole();
};
function usedAt(a) {
  const hits = BRANCHES.filter(([b]) => data.methods[b].some((m) => m.account === a.id && ['transfer', 'vietqr'].includes(m.id)));
  return hits.length ? hits.map(([, n]) => n).join(', ') : '<span class="hint">Chưa dùng</span>';
}
function drawAccounts() {
  show('empty-accounts', data.accounts.length === 0);
  show('account-table', data.accounts.length > 0);
  $('account-rows').replaceChildren(...data.accounts.map((a) => {
    const row = document.createElement('tr');
    row.innerHTML = `<th scope="row">${bank(a.bank)}</th><td>${masked(a.number)}</td><td>${a.owner}</td><td>${usedAt(a)}</td>
      <td><div class="row-actions"><button type="button" class="btn sm secondary" data-edit>Sửa</button><button type="button" class="btn sm secondary" data-del>Xóa</button></div></td>`;
    row.querySelector('[data-edit]').onclick = () => openAccount(a);
    row.querySelector('[data-del]').onclick = () => removeAccount(a);
    return row;
  }));
}
function removeAccount(a) {
  if (!usedAt(a).includes('Chưa dùng')) { toast('Tài khoản đang được phương thức thanh toán dùng. Đổi tài khoản ở phương thức đó trước khi xóa.'); return; }
  ask(`Xóa tài khoản ${bank(a.bank)} ${masked(a.number)}?`, 'Tài khoản bị gỡ khỏi hệ thống. Hóa đơn cũ vẫn giữ thông tin tài khoản đã chụp lại.', 'Xóa tài khoản', () => { data.accounts = data.accounts.filter((x) => x !== a); toast('Đã xóa tài khoản.'); });
}
function drawQr(seed) {
  const n = 25;
  let h = [...seed].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
  const origins = [[0, 0], [n - 7, 0], [0, n - 7]];
  const at = (x, y) => origins.find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7);
  let cells = '';
  for (let y = 0; y < n; y += 1) {
    for (let x = 0; x < n; x += 1) {
      h = (Math.imul(h, 1103515245) + 12345) >>> 0;
      const f = at(x, y);
      const on = f ? [x - f[0], y - f[1]].some((v) => v === 0 || v === 6) || ([x - f[0], y - f[1]].every((v) => v > 1 && v < 5)) : (h >> 16) % 2 === 0;
      if (on) { cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
    }
  }
  $('aqr').innerHTML = cells;
}
function openAccount(a) {
  editing = a ?? null;
  $('adetail-title').textContent = a ? 'Sửa tài khoản nhận tiền' : 'Thêm tài khoản nhận tiền';
  fill('abank', BANKS, a?.bank ?? 'VCB');
  $('anumber').value = a?.number ?? '';
  $('aowner').value = a?.owner ?? '';
  for (const id of ['anumber-err', 'aowner-err']) { err(id, ''); }
  show('aform-err', false);
  drawQr(`${a?.bank ?? ''}${a?.number ?? ''}`);
  $('adetail').showModal();
}
$('anumber').oninput = () => drawQr($('abank').value + $('anumber').value);
$('aform').onsubmit = (event) => {
  event.preventDefault();
  const number = $('anumber').value.trim();
  const owner = $('aowner').value.trim();
  const dup = data.accounts.some((a) => a !== editing && a.bank === $('abank').value && a.number === number);
  err('anumber-err', !NUMBER_PATTERN.test(number) ? 'Số tài khoản gồm 6 đến 19 chữ số.' : dup ? 'Tài khoản này đã có.' : '');
  err('aowner-err', !OWNER_PATTERN.test(owner) ? 'Viết hoa, không dấu, từ 3 ký tự.' : '');
  if (!$('anumber-err').hidden || !$('aowner-err').hidden) { return; }
  const next = { id: editing?.id ?? `a${Date.now()}`, bank: $('abank').value, number, owner };
  if (editing) { Object.assign(editing, next); } else { data.accounts.push(next); }
  $('adetail').close();
  toast('Đã lưu tài khoản nhận tiền.');
  drawAccounts();
  drawMethods();
  applyRole();
};
function drawRounding() {
  fill('rounding', ROUNDINGS, data.rounding);
  fill('round-mode', ROUND_MODES, data.roundMode);
  const sample = (v) => { const u = Number(data.rounding) || 1; const f = { nearest: Math.round, down: Math.floor, up: Math.ceil }[data.roundMode]; return (f(v / u) * u).toLocaleString('vi-VN'); };
  $('round-hint').textContent = data.rounding === '0' ? 'Thanh toán đúng số tiền của đơn.' : `Ví dụ 52.340đ thành ${sample(52340)}đ, 52.680đ thành ${sample(52680)}đ.`;
  $('rounding').onchange = () => { data.rounding = $('rounding').value; toast('Đã lưu cách làm tròn.'); drawRounding(); applyRole(); };
  $('round-mode').onchange = () => { data.roundMode = $('round-mode').value; toast('Đã lưu cách làm tròn.'); drawRounding(); applyRole(); };
}
$('branch').onchange = () => { branch = $('branch').value; drawMethods(); applyRole(); };
$('confirm-ok').onclick = () => { confirmAction?.(); $('confirm').close(); render(); };
for (const b of document.querySelectorAll('[data-close]')) { b.onclick = () => $(b.dataset.close).close(); }
$('add').onclick = () => openAccount(null);
function setTab(next) {
  tab = next;
  for (const t of ['methods', 'accounts']) {
    $(`tab-${t}`).setAttribute('aria-selected', String(t === next));
    $(`pane-${t}`).hidden = t !== next;
  }
  show('add', next === 'accounts' && preview !== 'loading' && preview !== 'error');
  location.hash = next === 'accounts' ? 'accounts' : '';
  applyRole();
}
for (const t of ['methods', 'accounts']) { $(`tab-${t}`).onclick = () => setTab(t); }
function applyRole() {
  const note = ROLES[role].note;
  show('no-access', Boolean(note));
  $('no-access').className = 'alert warning';
  $('no-access').textContent = note ?? '';
  $('who').textContent = ROLES[role].name;
  if (can()) { return; }
  for (const c of document.querySelectorAll('.content .pane button, .content .pane input, #add, .content .pane select')) { c.disabled = true; }
}
function render() {
  const ready = !['loading', 'error'].includes(preview);
  show('loading', preview === 'loading');
  show('load-error', preview === 'error');
  for (const t of ['methods', 'accounts']) { $(`pane-${t}`).hidden = t !== tab || !ready; }
  show('add', tab === 'accounts' && ready);
  if (!ready) { return; }
  fill('branch', BRANCHES, branch);
  drawMethods();
  drawAccounts();
  drawRounding();
  applyRole();
}
function setPreview(next) {
  preview = next;
  data = seed();
  if (next === 'empty') { data.accounts = []; for (const b of Object.keys(data.methods)) { for (const m of data.methods[b]) { m.account = ''; if (['transfer', 'vietqr'].includes(m.id)) { m.on = false; } } } }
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
tab = location.hash === '#accounts' ? 'accounts' : 'methods';
setPreview('ok');
setTab(tab);
