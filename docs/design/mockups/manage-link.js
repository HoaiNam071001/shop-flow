/* Các nguồn dữ liệu cấu hình và mock thiết lập tương ứng. */
const ManageLink = (() => {
  const MANAGE = {
    productType: { label: 'Quản lý loại mặt hàng', code: 'A10', href: 'a10-product-types.html' },
    category: { label: 'Quản lý danh mục', code: 'A11', href: 'a11-categories.html' },
    branch: { label: 'Quản lý chi nhánh', code: 'A50', href: 'a50-branches.html' },
    attribute: { label: 'Quản lý thuộc tính', code: 'A10', href: 'a10-product-types.html' },
    optionGroup: { label: 'Quản lý nhóm tùy chọn', code: 'A14', href: 'a14-option-groups.html' },
    modifierGroup: { label: 'Quản lý nhóm mục thêm', code: 'A14', href: 'a14-option-groups.html' },
    staffRole: { label: 'Quản lý vai trò', code: 'A41', href: 'a41-roles.html' },
    staff: { label: 'Quản lý nhân viên', code: 'A40', href: 'a40-staff.html' },
    station: { label: 'Quản lý trạm chế biến', code: 'A52', href: 'a52-stations.html' },
    printer: { label: 'Quản lý máy in', code: 'A52', href: 'a52-stations.html#printers' },
    stockItem: { label: 'Quản lý mặt hàng kho', code: 'A22', href: 'a22-stock-items.html' },
    unit: { label: 'Quản lý đơn vị tính', code: 'A22', href: 'a22-stock-items.html#units' },
    bankAccount: { label: 'Quản lý tài khoản nhận tiền', code: 'A53', href: 'a53-payments.html#accounts' },
    product: { label: 'Quản lý sản phẩm', code: 'A12', href: 'a12-products.html' },
    priceBook: { label: 'Quản lý bảng giá', code: 'A15', href: 'a15-price-books.html' },
    floorZone: { label: 'Quản lý khu vực', code: 'A51', href: 'p02b-floor-editor.html' },
  };

  const esc = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  function describe(key, options) {
    const source = MANAGE[key];
    const label = options.label ?? source.label;
    if (source.href === null) {
      return { label: `${label} (${source.code}, sắp có)`, title: `Màn ${source.code} chưa có mock`, href: null };
    }
    const fragment = options.fragment ? `#${options.fragment}` : '';
    return {
      label: options.showCode ? `${label} (${source.code})` : label,
      href: source.href + fragment,
    };
  }

  const arrow = '<span aria-hidden="true">↗</span>';

  function html(key, options = {}) {
    const { label, href, title } = describe(key, options);
    const attrs = href === null
      ? `role="link" aria-disabled="true" tabindex="0" title="${esc(title)}"`
      : `href="${esc(href)}" target="_blank" rel="noopener"`;
    return `<a class="manage" ${attrs}>${esc(label)} ${arrow}</a>`;
  }

  function action(key, options) {
    const { label, href, title } = describe(key, options);
    const item = document.createElement('li');
    item.className = 'dd-option manage-option';
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', 'false');
    item.innerHTML = `<span class="manage">${esc(label)} ${arrow}</span>`;
    if (href === null) {
      item.setAttribute('aria-disabled', 'true');
      item.title = title;
    }
    item.onmousedown = (event) => event.preventDefault();
    return {
      item,
      open() {
        if (href === null) { return false; }
        window.open(href, '_blank', 'noopener');
        return true;
      },
    };
  }

  function attach(selectEl, key) {
    const label = selectEl.labels[0];
    const options = { fragment: selectEl.dataset.manageFragment };
    if (!label || label.hidden || label.classList.contains('sr-only')) { return action(key, options); }
    const row = document.createElement('div');
    row.className = 'manage-row';
    label.before(row);
    row.append(label);
    row.insertAdjacentHTML('beforeend', html(key, options));
    return null;
  }

  document.addEventListener('click', (event) => {
    if (event.target.closest('a.manage[aria-disabled=true]')) { event.preventDefault(); }
  });

  return { html, attach };
})();

/* Dropdown dùng chung cho A12 và A13. */
function closeDropdowns(event) {
  for (const list of document.querySelectorAll('.dd-list:not([hidden])')) {
    if (event?.target !== list) {
      list.hidden = true;
      list.previousElementSibling.setAttribute('aria-expanded', 'false');
      list.previousElementSibling.removeAttribute('aria-activedescendant');
    }
  }
}
addEventListener('scroll', closeDropdowns, true);
addEventListener('resize', closeDropdowns);

function selectElements(select) {
  const wrap = document.createElement('div');
  const button = document.createElement('button');
  const list = document.createElement('ul');
  wrap.className = 'dd';
  button.type = 'button';
  button.className = 'dd-button';
  button.setAttribute('role', 'combobox');
  button.id = `${select.id}-button`;
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  list.className = 'dd-list';
  list.id = `${select.id}-list`;
  list.setAttribute('role', 'listbox');
  const label = select.labels[0];
  label.id ||= `${select.id}-label`;
  label.htmlFor = button.id;
  list.setAttribute('aria-labelledby', label.id);
  button.setAttribute('aria-labelledby', `${label.id} ${button.id}-value`);
  const hint = select.dataset.help;
  if (hint) { button.setAttribute('aria-describedby', hint); }
  list.hidden = true;
  button.setAttribute('aria-controls', list.id);
  select.classList.add('select-native');
  select.tabIndex = -1;
  select.setAttribute('aria-hidden', 'true');
  select.before(wrap);
  wrap.append(select, button, list);
  return { button, list };
}

function drawSelectOptions(list, select, { active, choose, action }) {
  list.replaceChildren(...Array.from(select.options, (option, index) => {
    const item = document.createElement('li');
    item.className = `dd-option${index === active ? ' active' : ''}`;
    item.id = `${list.id}-${index}`;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(option.value === select.value));
    item.textContent = option.dataset.child ?? option.text;
    item.toggleAttribute('data-child', Boolean(option.dataset.child));
    item.onmousedown = (event) => event.preventDefault();
    item.onclick = () => choose(index);
    return item;
  }));
  if (action) {
    action.item.classList.toggle('active', active === select.options.length);
    list.append(action.item);
  }
}

function positionSelectList(list, button) {
  const box = button.getBoundingClientRect();
  const gap = parseFloat(getComputedStyle(button).getPropertyValue('--space-1')) || 0;
  const below = innerHeight - box.bottom - gap * 2;
  const above = box.top - gap * 2;
  const flip = list.scrollHeight > below && above > below;
  const room = Math.max(flip ? above : below, 0);
  const vertical = flip ? `bottom:${innerHeight - box.top + gap}px` : `top:${box.bottom + gap}px`;
  list.style.cssText = `${vertical};left:${box.left}px;width:${box.width}px;max-height:min(${room}px, calc(var(--size-menu) * 2))`;
}

function highlightSelectOption(list, button, active) {
  const item = list.children[active];
  if (!item) { return; }
  button.setAttribute('aria-activedescendant', item.id);
  const listBox = list.getBoundingClientRect();
  const itemBox = item.getBoundingClientRect();
  if (itemBox.top < listBox.top) { list.scrollTop += itemBox.top - listBox.top; }
  if (itemBox.bottom > listBox.bottom) { list.scrollTop += itemBox.bottom - listBox.bottom; }
}

function bindSelectKeys(button, list, { open, close, move, confirm }) {
  button.onkeydown = (event) => {
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (list.hidden) { open(); } else { move(event.key); }
    } else if ((event.key === 'Enter' || event.key === ' ') && !list.hidden) {
      event.preventDefault();
      confirm();
    } else if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  };
}

function enhanceSelect(select) {
  const action = select.dataset.manage ? ManageLink.attach(select, select.dataset.manage) : null;
  const { button, list } = selectElements(select);
  let active = 0;
  const render = () => {
    button.innerHTML = `<span id="${button.id}-value"></span><span aria-hidden="true">▾</span>`;
    button.firstChild.textContent = select.selectedOptions[0]?.text ?? '';
    button.disabled = select.disabled;
    drawSelectOptions(list, select, { active, choose, action });
  };
  const highlight = () => highlightSelectOption(list, button, active);
  const close = () => {
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
  };
  const open = () => {
    active = Math.max(0, select.selectedIndex);
    render();
    list.hidden = false;
    positionSelectList(list, button);
    highlight();
    button.setAttribute('aria-expanded', 'true');
  };
  const choose = (index) => {
    if (action && index === select.options.length) {
      if (action.open()) { close(); }
      return;
    }
    select.selectedIndex = index;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    close();
    render();
  };
  if (action) {
    action.item.id = `${list.id}-manage`;
    action.item.onclick = () => choose(select.options.length);
  }
  button.onclick = () => (list.hidden ? open() : close());
  button.onblur = close;
  const move = (key) => {
    const last = list.childElementCount - 1;
    const moves = { ArrowDown: Math.min(active + 1, last), ArrowUp: Math.max(active - 1, 0), Home: 0, End: last };
    active = moves[key];
    render();
    highlight();
  };
  bindSelectKeys(button, list, { open, close, move, confirm: () => choose(active) });
  select.sync = render;
  render();
}
