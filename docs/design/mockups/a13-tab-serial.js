const SERIAL_CODE = /^[A-Z0-9][A-Z0-9-]{3,31}$/;

function readSerialBatch(value, rows) {
  const seen = new Set(rows.map((row) => row.code.toUpperCase()));
  const codes = [];
  const errors = [];
  for (const [index, raw] of value.split(/\r?\n/).entries()) {
    const code = raw.trim().toUpperCase();
    if (!code) { continue; }
    if (!SERIAL_CODE.test(code)) { errors.push(`Dòng ${index + 1}: sai định dạng serial.`); }
    else if (seen.has(code)) { errors.push(`Dòng ${index + 1}: serial ${code} bị trùng.`); }
    else { seen.add(code); codes.push(code); }
  }
  if (!codes.length && !errors.length) { errors.push('Nhập ít nhất một serial.'); }
  return { codes, errors };
}

function serialMarkup(data) {
  return `<div class="section-head"><div><h2>Số serial</h2>
    <p class="hint">Dữ liệu serial từ module kho · Tồn kho theo chi nhánh (A20).</p></div>
    <button type="button" class="btn sm secondary" id="serial-add">Nhập nhiều serial</button></div>
    <div class="pair">${numberField('serial-warranty', 'Thời hạn bảo hành (tháng)', data.warranty)}</div>
    <h3 class="module-heading">Danh sách serial</h3>
    <div class="pair">${field('serial-search', 'Tìm số serial', '<input id="serial-search" type="search" />')}
      ${selectField('serial-filter', 'Lọc theo trạng thái', SYSTEM_ENUM)}</div>
    <p class="hint" id="serial-count" role="status"></p>
    ${tableRegion('Danh sách serial', ['Số serial', 'Trạng thái', 'Chi nhánh', 'Ngày bán'], 'serial-rows')}
    <p class="module-empty" id="serial-empty" hidden></p>
    ${moduleDialog('serial-dialog', 'Nhập nhiều serial',
      selectField('serial-branch', 'Chi nhánh nhập kho', 'branch') +
      field('serial-batch', 'Danh sách serial', '<textarea id="serial-batch" rows="6" aria-describedby="serial-help"></textarea><small class="hint" id="serial-help">Mỗi dòng một serial, gồm 4–32 ký tự chữ, số hoặc gạch ngang. Chữ thường được đổi thành chữ hoa.</small>'),
      'Nhập serial')}`;
}

function bindSerialControls(data, ctx, drawSerials) {
  $('serial-add').onclick = bindModuleDialog('serial-dialog', () => {
    $('serial-batch').value = '';
    $('serial-branch').value = '';
    $('serial-branch').sync();
    message('serial-batch', '');
    message('serial-branch', '');
  }, () => {
    const { codes, errors } = readSerialBatch($('serial-batch').value, data.rows);
    const branch = $('serial-branch').value;
    message('serial-branch', branch ? '' : 'Chọn chi nhánh nhập kho.');
    message('serial-batch', errors.join('\n'));
    if (!branch || errors.length) { (branch ? $('serial-batch') : $('serial-branch-button')).focus(); return false; }
    data.rows.push(...codes.map((code) => ({ code, status: 'stock', branch, sold: '' })));
    $('serial-search').value = '';
    $('serial-filter').value = 'stock';
    $('serial-filter').sync();
    drawSerials();
    ctx.update();
    ctx.notify(`Đã nhập ${codes.length} serial.`);
    return true;
  });
}

function mountSerial(root, data, ctx) {
  root.innerHTML = serialMarkup(data);
  mountSelect('serial-filter', [['', 'Tất cả trạng thái'], ...choices(SERIAL_STATES)], '');
  mountSelect('serial-branch', [['', 'Chọn chi nhánh'], ...branchChoices()], '');

  function drawSerials() {
    const query = $('serial-search').value.trim().toUpperCase();
    const status = $('serial-filter').value;
    const rows = data.rows.filter((row) => row.code.includes(query) && (!status || row.status === status));
    $('serial-rows').innerHTML = rows.map((row) => {
      const { label, tone } = SERIAL_STATES[row.status];
      return `<tr><th scope="row">${esc(row.code)}</th><td><span class="badge ${tone}">${label}</span></td>
        <td>${esc(branchName(row.branch))}</td><td>${demoDate(row.sold)}</td></tr>`;
    }).join('');
    $('serial-count').textContent = `${rows.length}/${data.rows.length} serial`;
    $('serial-empty').hidden = rows.length > 0;
    $('serial-empty').textContent = data.rows.length ? 'Không có serial khớp bộ lọc.' : 'Chưa có serial. Chọn “Nhập nhiều serial” để bắt đầu.';
  }
  bindSerialControls(data, ctx, drawSerials);
  $('serial-search').oninput = drawSerials;
  $('serial-filter').onchange = drawSerials;
  $('serial-warranty').oninput = ({ target }) => { data.warranty = numericValue(target.value); ctx.update(); };
  drawSerials();
  return () => {
    const invalid = !nonNegativeInt(data.warranty);
    message('serial-warranty', invalid ? 'Nhập số nguyên từ 0 tháng.' : '');
    return invalid;
  };
}
