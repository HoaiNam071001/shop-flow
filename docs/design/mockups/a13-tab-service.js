function servicePicker({ id, label, source }, options, selected) {
  return `<fieldset class="fieldset" id="${id}" data-manage="${source}">${manageLegend(label, source)}
    ${options.map(([value, name]) => `<label class="check"><input type="checkbox" value="${value}" ${selected.includes(value) ? 'checked' : ''} />${esc(name)}</label>`).join('')}
  </fieldset>`;
}

function servicePriceRows(variants, data, ctx) {
  return variants.map((variant, index) => {
    const label = ctx.variantLabel(variant);
    const key = `service-duration-${index}`;
    const price = variant.price === '' ? '—' : VND.format(variant.price);
    const duration = variants.length > 1
      ? field(key, `Thời lượng của ${label} (phút)`, `<input id="${key}" type="number" min="1" step="1" value="${esc(data.durations[variant.id] ?? '')}" aria-describedby="service-duration-help" />`)
      : (nonNegativeInt(data.minutes, 1) ? `${data.minutes} phút` : '—');
    return `<tr><th scope="row">${esc(label)}</th><td>${duration}</td><td class="price">${price}</td>
      <td><button type="button" class="btn sm secondary" data-service-price="${index}" aria-label="Sửa giá của ${esc(label)}">Sửa giá</button></td></tr>`;
  }).join('');
}

function serviceMarkup(data) {
  const staff = SERVICE_STAFF.map(({ id, name, role }) => [id, `${name} · ${SERVICE_ROLES[role]}`]);
  return `<div><h2>Dịch vụ</h2><p class="hint">Vai trò và nhân viên mẫu từ module nhân sự · Nhân viên (A40) và Vai trò (A41).</p></div>
    <div class="pair">${numberField('service-minutes', 'Thời lượng mặc định (phút)', data.minutes, { min: 1 })}
      ${numberField('service-buffer', 'Thời gian đệm sau dịch vụ (phút)', data.buffer)}</div>
    ${switchField('service-required', 'Cần nhân viên thực hiện', data.staffRequired)}
    <div class="fields" id="service-assignment">
      <p class="hint">Cho phép nhân viên thuộc một vai trò đã chọn hoặc được chọn đích danh.</p>
      <div class="pair">${servicePicker({ id: 'service-roles', label: 'Vai trò được phép', source: 'staffRole' }, Object.entries(SERVICE_ROLES), data.roles)}
        ${servicePicker({ id: 'service-staff', label: 'Nhân viên được phép', source: 'staff' }, staff, data.staff)}</div>
      <p class="field-error" id="service-assignment-error" role="status" hidden></p>
    </div>
    ${switchField('service-booking', 'Cho đặt lịch trước', data.booking)}
    <div class="pair" id="service-advance-box">${numberField('service-advance', 'Số ngày đặt trước tối đa', data.advance, { min: 1 })}</div>
    <h3 class="module-heading">Giá theo thời lượng</h3>
    <p class="hint" id="service-duration-help">Để trống thời lượng riêng nếu gói dùng thời lượng mặc định.</p>
    ${tableRegion('Giá theo thời lượng', ['Gói', 'Thời lượng', 'Giá gốc', 'Thao tác'], 'service-prices')}`;
}

function bindServiceControls(data, ctx) {
  for (const [key, fieldId, integer] of [
    ['minutes', 'minutes', true], ['buffer', 'buffer', true], ['advance', 'advance', true],
    ['staffRequired', 'required', false], ['booking', 'booking', false],
  ]) {
    const event = integer ? 'oninput' : 'onchange';
    $(`service-${fieldId}`)[event] = ({ target }) => { data[key] = integer ? numericValue(target.value) : target.checked; ctx.update(); };
  }
  for (const fieldId of ['roles', 'staff']) {
    $(`service-${fieldId}`).onchange = ({ currentTarget }) => {
      data[fieldId] = $$('input:checked', currentTarget).map((input) => input.value);
      ctx.update();
    };
  }
  $('service-prices').onclick = ({ target }) => {
    const index = target.closest('[data-service-price]')?.dataset.servicePrice;
    if (index !== undefined) { ctx.editVariant(Number(index)); }
  };
}

function mountService(root, data, ctx) {
  root.innerHTML = serviceMarkup(data);
  let signature = '';
  bindServiceControls(data, ctx);
  function refreshPrices() {
    const variants = ctx.variants();
    const multiple = variants.length > 1;
    const next = JSON.stringify([multiple ? null : data.minutes, variants.map((variant) => [variant.id, ctx.variantLabel(variant), variant.price])]);
    $('service-duration-help').hidden = !multiple;
    if (signature !== next) {
      signature = next;
      $('service-prices').innerHTML = servicePriceRows(variants, data, ctx);
    }
    if (!multiple) { return false; }
    return variants.map((variant, index) => {
      const key = `service-duration-${index}`;
      $(key).oninput = ({ target }) => { data.durations[variant.id] = numericValue(target.value); ctx.update(); };
      const value = data.durations[variant.id] ?? '';
      const invalid = $(key).validity.badInput || (value !== '' && !nonNegativeInt(value, 1));
      message(key, invalid ? 'Nhập số nguyên lớn hơn 0.' : '');
      return invalid;
    }).some(Boolean);
  }

  return () => {
    $('service-assignment').hidden = !data.staffRequired;
    $('service-advance-box').hidden = !data.booking;
    const badMinutes = !nonNegativeInt(data.minutes, 1);
    const badBuffer = !nonNegativeInt(data.buffer);
    const badAdvance = data.booking && !nonNegativeInt(data.advance, 1);
    const badStaff = data.staffRequired && !data.roles.length && !data.staff.length;
    message('service-minutes', badMinutes ? 'Nhập số nguyên lớn hơn 0.' : '');
    message('service-buffer', badBuffer ? 'Nhập số nguyên từ 0 phút.' : '');
    message('service-advance', badAdvance ? 'Nhập số nguyên lớn hơn 0.' : '');
    message('service-assignment', badStaff ? 'Chọn ít nhất một vai trò hoặc nhân viên.' : '');
    const badPrices = refreshPrices();
    return badMinutes || badBuffer || badAdvance || badStaff || badPrices;
  };
}
