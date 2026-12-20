function mountKitchen(root, data, ctx) {
  root.innerHTML = `<div><h2>Chế biến</h2><p class="hint">Chọn ít nhất một trạm nhận yêu cầu chế biến khi bật bán.</p></div>
    <fieldset class="fieldset" data-manage="station" aria-describedby="kitchen-stations-error">
      ${manageLegend('Trạm chế biến', 'station')}
      ${Object.entries(STATIONS).map(([id, label]) => `<label class="check"><input type="checkbox" name="station" value="${id}" ${data.stations.includes(id) ? 'checked' : ''} />${label}</label>`).join('')}
      <p class="field-error" id="kitchen-stations-error" hidden></p>
    </fieldset>
    <div class="pair">${numberField('kitchen-minutes', 'Thời gian chế biến dự kiến (phút)', data.minutes, { min: 1 })}
      ${selectField('kitchen-priority', 'Mức ưu tiên', SYSTEM_ENUM)}</div>
    ${field('kitchen-note', 'Ghi chú mặc định cho bếp', `<textarea id="kitchen-note" rows="3" maxlength="240">${esc(data.note)}</textarea>`)}
    ${switchField('kitchen-print', 'In tem/phiếu bếp', data.print)}
    <div class="ticket" aria-labelledby="kitchen-preview">
      <h3 class="module-heading" id="kitchen-preview">Xem trước phiếu bếp</h3>
      <p class="hint" id="ticket-print"></p><b id="ticket-product"></b>
      <dl><dt>Trạm</dt><dd id="ticket-stations"></dd><dt>Ưu tiên</dt><dd id="ticket-priority"></dd><dt>Thời gian</dt><dd id="ticket-minutes"></dd></dl>
      <p class="hint" id="ticket-note"></p>
    </div>`;
  mountSelect('kitchen-priority', Object.entries(PRIORITIES), data.priority);
  let touchedStations = false;
  root.querySelector('fieldset').onchange = () => {
    data.stations = $$('[name=station]:checked', root).map((input) => input.value);
    touchedStations = true;
    ctx.update();
  };
  $('kitchen-minutes').oninput = ({ target }) => { data.minutes = numericValue(target.value); ctx.update(); };
  $('kitchen-priority').onchange = ({ target }) => { data.priority = target.value; ctx.update(); };
  $('kitchen-print').onchange = ({ target }) => { data.print = target.checked; ctx.update(); };
  $('kitchen-note').oninput = ({ target }) => { data.note = target.value; ctx.update(); };

  return (showErrors) => {
    const badMinutes = !nonNegativeInt(data.minutes, 1);
    const noStation = !data.stations.length && ctx.status() === 'active';
    message('kitchen-minutes', badMinutes ? 'Nhập số nguyên lớn hơn 0.' : '');
    message('kitchen-stations', noStation && (showErrors || touchedStations) ? 'Chọn ít nhất một trạm chế biến.' : '');
    $('ticket-product').textContent = `1 × ${ctx.name() || 'Sản phẩm mới'}`;
    $('ticket-stations').textContent = data.stations.map((id) => STATIONS[id]).join(' · ') || 'Chưa chọn trạm';
    $('ticket-priority').textContent = PRIORITIES[data.priority];
    $('ticket-minutes').textContent = badMinutes ? '—' : `${data.minutes} phút`;
    $('ticket-note').textContent = data.note.trim() || 'Chưa có ghi chú.';
    $('ticket-print').textContent = data.print ? 'In khi gửi yêu cầu chế biến' : 'Đã tắt in tem/phiếu bếp';
    return noStation || badMinutes;
  };
}
