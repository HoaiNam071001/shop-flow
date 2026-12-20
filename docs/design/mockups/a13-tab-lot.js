const DAY_MS = 24 * 60 * 60 * 1000;
const LOT_STATUS = {
  current: ['Còn hạn', 'on'],
  soon: ['Sắp hết hạn', 'warn'],
  expired: ['Hết hạn', 'expired'],
};

function lotStatus(expiry, notice) {
  const days = (Date.parse(expiry) - Date.parse(STOCK_DATE)) / DAY_MS;
  if (days < 0) { return LOT_STATUS.expired; }
  return days <= notice ? LOT_STATUS.soon : LOT_STATUS.current;
}

function lotEntry(data) {
  const values = {
    code: $('lot-code').value.trim(), made: $('lot-made').value,
    expiry: $('lot-expiry').value, qty: $('lot-qty').value, branch: $('lot-branch').value,
  };
  const errors = {};
  if (!values.code) { errors.code = 'Nhập số lô.'; }
  else if (data.rows.some((row) => row.code.toUpperCase() === values.code.toUpperCase() && row.branch === values.branch)) {
    errors.code = 'Chi nhánh này đã có số lô trên.';
  }
  if (!values.made) { errors.made = 'Chọn ngày sản xuất.'; }
  if (!values.expiry) { errors.expiry = 'Chọn hạn dùng.'; }
  else if (values.made && values.expiry <= values.made) { errors.expiry = 'Hạn dùng phải sau ngày sản xuất.'; }
  if (!nonNegativeInt(values.qty, 1)) { errors.qty = 'Nhập số nguyên lớn hơn 0.'; }
  if (!values.branch) { errors.branch = 'Chọn chi nhánh.'; }
  for (const key of Object.keys(values)) { message(`lot-${key}`, errors[key]); }
  const first = Object.keys(errors)[0];
  if (first) { ($(`lot-${first}-button`) ?? $(`lot-${first}`)).focus(); return null; }
  return { ...values, qty: Number(values.qty) };
}

function lotMarkup(data) {
  return `<div class="section-head"><div><h2>Lô và hạn dùng</h2>
    <p class="hint">Dữ liệu lô từ module kho · Tồn kho theo chi nhánh (A20).</p></div>
    <button type="button" class="btn sm secondary" id="lot-add">Thêm lô nhập tay</button></div>
    <div class="pair">${selectField('lot-rule', 'Quy tắc xuất kho', SYSTEM_ENUM)}${numberField('lot-notice', 'Cảnh báo trước hạn (ngày)', data.notice)}</div>
    ${switchField('lot-block', 'Chặn bán hàng hết hạn', data.block)}
    <h3 class="module-heading">Các lô hiện có</h3>
    <div class="pair">${selectField('lot-filter', 'Lọc theo chi nhánh', 'branch')}</div>
    ${tableRegion('Các lô hiện có', ['Số lô', 'Ngày sản xuất', 'Hạn dùng', 'Tồn', 'Chi nhánh', 'Trạng thái'], 'lot-rows')}
    <p class="module-empty" id="lot-empty" role="status" hidden></p>
    <p class="hint">Ngày đối chiếu hạn dùng trong dữ liệu mẫu: ${demoDate(STOCK_DATE)}.</p>
    ${moduleDialog('lot-dialog', 'Thêm lô nhập tay',
      field('lot-code', 'Số lô', '<input id="lot-code" maxlength="40" required />') +
      selectField('lot-branch', 'Chi nhánh', 'branch') +
      `<div class="pair">${field('lot-made', 'Ngày sản xuất', '<input type="date" id="lot-made" required />')}
      ${field('lot-expiry', 'Hạn dùng', '<input type="date" id="lot-expiry" required />')}</div>` +
      numberField('lot-qty', 'Số lượng nhập', '', { min: 1 }), 'Thêm lô')}`;
}

function bindLotControls(data, ctx, drawLots) {
  $('lot-add').onclick = bindModuleDialog('lot-dialog', () => {
    for (const id of ['code', 'made', 'expiry', 'qty', 'branch']) {
      $(`lot-${id}`).value = '';
      message(`lot-${id}`, '');
    }
    $('lot-branch').value = $('lot-filter').value;
    $('lot-branch').sync();
  }, () => {
    const row = lotEntry(data);
    if (!row) { return false; }
    data.rows.push(row);
    if ($('lot-filter').value) { $('lot-filter').value = row.branch; $('lot-filter').sync(); }
    drawLots();
    ctx.update();
    ctx.notify(`Đã thêm lô ${row.code}.`);
    return true;
  });
}

function mountLot(root, data, ctx) {
  root.innerHTML = lotMarkup(data);
  mountSelect('lot-rule', Object.entries(LOT_RULES), data.rule);
  mountSelect('lot-filter', [['', 'Tất cả chi nhánh'], ...branchChoices()], '');
  mountSelect('lot-branch', [['', 'Chọn chi nhánh'], ...branchChoices()], '');

  function drawLots() {
    const branch = $('lot-filter').value;
    const rows = data.rows.filter((row) => !branch || row.branch === branch);
    if (data.rule === 'fefo') { rows.sort((a, b) => a.expiry.localeCompare(b.expiry)); }
    $('lot-rows').innerHTML = rows.map((row) => {
      const [label, style] = lotStatus(row.expiry, data.notice);
      return `<tr><th scope="row">${esc(row.code)}</th><td>${demoDate(row.made)}</td><td>${demoDate(row.expiry)}</td>
        <td>${row.qty}</td><td>${esc(branchName(row.branch))}</td><td><span class="badge ${style}">${label}</span></td></tr>`;
    }).join('');
    $('lot-empty').hidden = rows.length > 0;
    $('lot-empty').textContent = data.rows.length ? 'Chi nhánh này chưa có lô.' : 'Chưa có lô nào. Thêm lô để theo dõi hạn dùng.';
  }
  bindLotControls(data, ctx, drawLots);
  $('lot-filter').onchange = drawLots;
  $('lot-rule').onchange = ({ target }) => { data.rule = target.value; drawLots(); ctx.update(); };
  $('lot-notice').oninput = ({ target }) => { data.notice = numericValue(target.value); drawLots(); ctx.update(); };
  $('lot-block').onchange = ({ target }) => { data.block = target.checked; ctx.update(); };
  drawLots();
  return () => {
    const invalid = !nonNegativeInt(data.notice);
    message('lot-notice', invalid ? 'Nhập số nguyên từ 0 ngày.' : '');
    return invalid;
  };
}
