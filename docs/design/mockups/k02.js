const $ = (id) => document.getElementById(id);
const TOAST_DURATION = 2600;
const WARN_SECONDS = 300;
const LATE_SECONDS = 600;
const RETRY_SECONDS = 10;
const STATIONS = [
  { id: 's1', name: 'Pha chế', color: 'accent' },
  { id: 's2', name: 'Bếp nóng', color: 'danger' },
  { id: 's3', name: 'Bánh và tráng miệng', color: 'warning' },
];
const LANES = [['new', 'Mới'], ['doing', 'Đang làm'], ['done', 'Xong, chờ phục vụ']];
const seed = () => [
  { id: 't1', station: 's2', loc: 'Bàn T1-03', code: 'TT-20261220-0042', wait: 640, status: 'new', guests: 4, by: 'Lê Minh', others: [['Pha chế', 'Đang làm']], items: [{ q: 2, name: 'Cơm gà xối mỡ', opts: ['Ít cay'], note: '', allergy: '' }, { q: 1, name: 'Mì xào hải sản', opts: [], note: 'Khách dị ứng đậu phộng', allergy: 'Đậu phộng' }] },
  { id: 't2', station: 's2', loc: 'Mang về #12', code: 'TT-20261220-0044', wait: 130, status: 'new', guests: null, by: 'Lê Minh', others: [], items: [{ q: 1, name: 'Bún bò Huế', opts: ['Thêm giò'], note: 'Gói riêng nước', allergy: '' }] },
  { id: 't3', station: 's2', loc: 'Bàn SV-01', code: 'TT-20261220-0040', wait: 420, status: 'doing', guests: 2, by: 'Nguyễn Văn An', others: [['Pha chế', 'Xong']], items: [{ q: 2, name: 'Gà nướng mật ong', opts: [], note: '', allergy: '' }] },
  { id: 't4', station: 's2', loc: 'Bàn T2-01', code: 'TT-20261220-0038', wait: 880, status: 'doing', guests: 3, by: 'Nguyễn Văn An', others: [], items: [{ q: 3, name: 'Cơm chiên dương châu', opts: ['Không hành'], note: '', allergy: '' }] },
  { id: 't5', station: 's2', loc: 'Bàn T1-05', code: 'TT-20261220-0035', wait: 200, status: 'done', guests: 2, by: 'Lê Minh', others: [], items: [{ q: 1, name: 'Salad cá hồi', opts: [], note: '', allergy: '' }] },
];
let all = seed();
let preview = 'ok';
let station = null;
let layout = 'cols';
let tick;
let retryTimer;
let timer;
let toastTimer;
const show = (id, on) => { $(id).hidden = !on; };
const esc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const mins = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const waitLevel = (s) => (s >= LATE_SECONDS ? 'late' : s >= WARN_SECONDS ? 'warn' : 'ok');
function toast(text) {
  clearTimeout(toastTimer);
  $('toast').textContent = text;
  $('toast').classList.add('show');
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), TOAST_DURATION);
}
function btn(label, cls, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `btn ${cls}`;
  b.textContent = label;
  b.onclick = onClick;
  return b;
}
function ticketEl(t) {
  const el = document.createElement('article');
  el.className = 'ticket';
  el.dataset.wait = t.status === 'done' ? 'ok' : waitLevel(t.wait);
  const allergies = t.items.filter((i) => i.allergy);
  el.innerHTML = `<div class="ticket-head"><b>${esc(t.loc)}</b><span class="timer" data-timer="${t.id}">${mins(t.wait)}</span></div>
    <span class="tag">${esc(t.code)}</span>
    ${allergies.map((i) => `<span class="allergy">Dị ứng: ${esc(i.allergy)}</span>`).join('')}
    <ul>${t.items.map((i) => `<li><b>${i.q} × ${esc(i.name)}</b>${i.opts.map((o) => `<span class="opt">${esc(o)}</span>`).join('')}${i.note ? `<span class="note">${esc(i.note)}</span>` : ''}</li>`).join('')}</ul>`;
  const actions = document.createElement('div');
  actions.className = 'ticket-actions';
  actions.append(btn('Chi tiết', 'secondary', () => openDetail(t)));
  if (t.status === 'new') { actions.append(btn('Bắt đầu', 'primary', () => move(t, 'doing', `Bắt đầu ${t.loc}.`))); }
  if (t.status === 'doing') { actions.append(btn('Xong', 'primary', () => move(t, 'done', `${t.loc} xong, báo phục vụ.`))); }
  if (t.status === 'done') { actions.append(btn('Hoàn tác', 'secondary', () => move(t, 'doing', `Đã hoàn tác ${t.loc}.`))); }
  el.append(actions);
  return el;
}
function move(t, status, message) {
  if (preview === 'stale') {
    show('stale', true);
    all = seed();
    draw();
    return;
  }
  t.status = status;
  if (status === 'new') { t.wait = 0; }
  toast(message);
  draw();
}
function draw() {
  const mine = all.filter((t) => t.station === station.id && (!$('allergy-only').checked || t.items.some((i) => i.allergy)));
  $('lanes').className = `lanes${layout === 'grid' ? ' grid' : ''}`;
  const lanes = layout === 'grid' ? [['all', 'Tất cả phiếu']] : LANES;
  $('lanes').replaceChildren(...lanes.map(([key, title]) => {
    const list = key === 'all' ? mine.filter((t) => t.status !== 'done') : mine.filter((t) => t.status === key);
    const lane = document.createElement('section');
    lane.className = 'lane';
    lane.innerHTML = `<h2>${title}<span>${list.length}</span></h2>`;
    const cards = document.createElement('div');
    cards.className = 'lane-cards';
    cards.append(...list.sort((a, b) => b.wait - a.wait).map(ticketEl));
    lane.append(cards);
    return lane;
  }));
  const open = mine.filter((t) => t.status !== 'done').length;
  $('summary').textContent = `${open} phiếu đang chờ`;
  show('empty', mine.length === 0);
  show('lanes', mine.length > 0);
}
function openDetail(t) {
  $('detail-title').textContent = `${t.loc}, ${t.code}`;
  const guests = t.guests ? `${t.guests} khách` : 'Mang về';
  $('detail-body').innerHTML = `<p class="muted">${guests} · Gửi bởi ${esc(t.by)} · Chờ ${mins(t.wait)}</p>
    <ul class="detail-items">${t.items.map((i) => `<li><b>${i.q} × ${esc(i.name)}</b>${i.opts.map((o) => `<span class="opt">${esc(o)}</span>`).join('')}${i.note ? `<span class="note">${esc(i.note)}</span>` : ''}${i.allergy ? `<span class="allergy">Dị ứng: ${esc(i.allergy)}</span>` : ''}</li>`).join('')}</ul>
    <h3>Các trạm khác của đơn</h3>${t.others.length ? t.others.map(([n, s]) => `<div class="progress-row"><span>${esc(n)}</span><b>${s}</b></div>`).join('') : '<p class="muted">Đơn chỉ có món của trạm này.</p>'}`;
  $('detail').showModal();
}
function openRecent() {
  const done = all.filter((t) => t.station === station.id && t.status === 'done');
  $('recent-body').replaceChildren(...(done.length ? done.map((t) => {
    const row = document.createElement('div');
    row.className = 'recent-row';
    row.innerHTML = `<div><b>${esc(t.loc)}</b><div class="muted">${t.items.map((i) => `${i.q} × ${esc(i.name)}`).join(', ')}</div></div>`;
    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.append(btn('Hoàn tác', 'secondary', () => { t.status = 'doing'; toast(`Đã hoàn tác ${t.loc}.`); $('recent').close(); draw(); }), btn('Gọi lại món', 'secondary', () => { t.status = 'new'; t.wait = 0; toast(`Đã gọi lại món, ${t.loc} quay về cột Mới.`); $('recent').close(); draw(); }));
    row.append(actions);
    return row;
  }) : [Object.assign(document.createElement('p'), { className: 'muted', textContent: 'Chưa có phiếu nào xong trong 30 phút qua.' })]));
  $('recent').showModal();
}
function gate(title, text, actions = []) {
  $('gate-title').textContent = title;
  $('gate-text').textContent = text;
  $('gate-actions').replaceChildren(...actions);
  show('gate', true);
}
function pickScreen() {
  show('pick', true);
  $('stations').replaceChildren(...STATIONS.map((s) => {
    const count = all.filter((t) => t.station === s.id && t.status !== 'done').length;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'station';
    b.innerHTML = `<span class="dot-c c-${s.color}" aria-hidden="true"></span><b>${esc(s.name)}</b><span class="count">${count} phiếu đang chờ</span>`;
    b.onclick = () => { station = s; render(); };
    return b;
  }));
}
function render() {
  clearInterval(tick);
  clearInterval(retryTimer);
  for (const id of ['loading', 'load-error', 'gate', 'pick', 'queue', 'offline', 'stale']) { show(id, false); }
  show('station-chip', false);
  show('recent-open', false);
  const blocked = { loading: 'loading', error: 'load-error' }[preview];
  if (blocked) { show(blocked, true); return; }
  if (preview === 'denied') { gate('Bạn chưa có quyền xem màn chế biến', 'Cần quyền kitchen.view. Nhờ quản lý cấp quyền cho tài khoản này.'); return; }
  if (preview === 'off') {
    const link = Object.assign(document.createElement('a'), { className: 'btn secondary', href: 'a50-branches.html', textContent: 'Mở cấu hình chi nhánh' });
    gate('Chi nhánh này không dùng bước chế biến', 'Đơn đi thẳng từ “Đã gửi” sang bước kế tiếp nên không có hàng đợi chế biến. Quản lý bật lại ở mục Luồng đơn của chi nhánh.', [link]);
    return;
  }
  if (preview === 'first' || !station) { if (preview !== 'first' && !station) { station = STATIONS[1]; } else { station = null; pickScreen(); return; } }
  $('chip-name').textContent = station.name;
  $('chip-dot').className = `dot-c c-${station.color}`;
  show('station-chip', true);
  show('recent-open', true);
  show('queue', true);
  if (preview === 'empty') { all = []; }
  if (preview === 'offline') {
    show('offline', true);
    let n = RETRY_SECONDS;
    $('retry-in').textContent = n;
    retryTimer = setInterval(() => { n = n <= 1 ? RETRY_SECONDS : n - 1; $('retry-in').textContent = n; }, 1000);
  }
  draw();
  tick = setInterval(() => {
    for (const t of all) { t.wait += t.status === 'done' ? 0 : 1; }
    for (const el of document.querySelectorAll('[data-timer]')) {
      const t = all.find((x) => x.id === el.dataset.timer);
      el.textContent = mins(t.wait);
      const card = el.closest('.ticket');
      if (card && t.status !== 'done') { card.dataset.wait = waitLevel(t.wait); }
    }
  }, 1000);
}
function setPreview(next) {
  preview = next;
  all = seed();
  station = next === 'first' ? null : station;
  for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === next)); }
  render();
}
for (const b of document.querySelectorAll('#review button')) { b.onclick = () => setPreview(b.dataset.preview); }
for (const b of document.querySelectorAll('#layout button')) {
  b.onclick = () => { layout = b.dataset.layout; for (const x of document.querySelectorAll('#layout button')) { x.setAttribute('aria-pressed', String(x === b)); } draw(); };
}
$('allergy-only').onchange = draw;
$('station-chip').onclick = () => { station = null; preview = 'first'; for (const b of document.querySelectorAll('#review button')) { b.setAttribute('aria-pressed', String(b.dataset.preview === 'first')); } render(); };
$('recent-open').onclick = openRecent;
$('sound').onclick = () => { const on = $('sound').getAttribute('aria-pressed') !== 'true'; $('sound').setAttribute('aria-pressed', String(on)); $('sound').textContent = `Âm báo: ${on ? 'bật' : 'tắt'}`; toast(on ? 'Đã bật âm báo phiếu mới.' : 'Đã tắt âm báo.'); };
$('retry').onclick = () => setPreview('ok');
for (const b of document.querySelectorAll('[data-close]')) { b.onclick = () => $(b.dataset.close).close(); }
$('theme').onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; };
$('clock').textContent = 'Hôm nay 12:34';
station = STATIONS[1];
setPreview('ok');
