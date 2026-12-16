/* @ds-bundle: {"format":4,"namespace":"ShopFlowUI","components":[{"name":"Button"},{"name":"IconButton"},{"name":"ButtonGroup"},{"name":"Icon"},{"name":"TextField"},{"name":"Textarea"},{"name":"Select"},{"name":"SearchField"},{"name":"Checkbox"},{"name":"RadioGroup"},{"name":"Switch"},{"name":"Stepper"},{"name":"Kbd"},{"name":"Tabs"},{"name":"SegmentedControl"},{"name":"Sidebar"},{"name":"Breadcrumb"},{"name":"Pagination"},{"name":"Toolbar"},{"name":"Modal"},{"name":"Sheet"},{"name":"Menu"},{"name":"Tooltip"},{"name":"Toast"},{"name":"Alert"},{"name":"Badge"},{"name":"Avatar"},{"name":"Card"},{"name":"StatCard"},{"name":"Table"},{"name":"EmptyState"},{"name":"Skeleton"},{"name":"ProgressBar"},{"name":"Spinner"},{"name":"Divider"},{"name":"ProductTile"},{"name":"OrderLine"},{"name":"NumericKeypad"},{"name":"MoneyDisplay"}]} */
(function () {
  var R = window.React;
  var h = R.createElement;
  var useState = R.useState, useRef = R.useRef, useEffect = R.useEffect, useId = R.useId;

  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) { if (arguments[i]) { out.push(arguments[i]); } }
    return out.join(' ');
  }
  function omit(obj, keys) {
    var o = {};
    for (var k in obj) { if (Object.prototype.hasOwnProperty.call(obj, k) && keys.indexOf(k) < 0) { o[k] = obj[k]; } }
    return o;
  }
  function useControlled(value, defaultValue, onChange) {
    var st = useState(defaultValue);
    var isCtl = value !== undefined;
    var cur = isCtl ? value : st[0];
    function set(v) { if (!isCtl) { st[1](v); } if (onChange) { onChange(v); } }
    return [cur, set];
  }
  function formatMoney(v) {
    var n = Math.round(Number(v) || 0);
    return n.toLocaleString('vi-VN') + ' đ';
  }

  var PATHS = {
    search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-3.5-3.5'],
    plus: ['M12 5v14', 'M5 12h14'],
    minus: ['M5 12h14'],
    x: ['M6 6l12 12', 'M18 6L6 18'],
    check: ['M5 12.5l4.5 4.5L19 7'],
    'chevron-down': ['M6 9l6 6 6-6'],
    'chevron-right': ['M9 6l6 6-6 6'],
    'chevron-left': ['M15 6l-6 6 6 6'],
    bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10 21h4'],
    more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
    trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
    edit: ['M4 20h4L19 9l-4-4L4 16v4z', 'M13.5 6.5l4 4'],
    print: ['M7 9V3h10v6', 'M7 17H4v-7h16v7h-3', 'M7 14h10v7H7z'],
    info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
    alert: ['M12 3l10 18H2L12 3z', 'M12 10v4', 'M12 17h.01'],
    success: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M8 12.5l2.5 2.5L16 9.5'],
    store: ['M4 9l1.5-5h13L20 9', 'M4 9h16v11H4z', 'M9 20v-6h6v6'],
    cart: ['M3 4h2l2 11h11l2-8H6.5', 'M9 20h.01', 'M17 20h.01'],
    chart: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
    box: ['M3 7l9-4 9 4-9 4-9-4z', 'M3 7v10l9 4 9-4V7', 'M12 11v10'],
    users: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21c0-4 3-6 7-6s7 2 7 6', 'M17 3.5a4 4 0 0 1 0 7', 'M22 21c0-3-1.5-5-4-5.7'],
    settings: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19 12l2-1-1-3-2 .2-1.3-1.3.2-2-3-1-1 2h-1.8l-1-2-3 1 .2 2L6 7.2 4 7l-1 3 2 1v1.8l-2 1 1 3 2-.2 1.3 1.3-.2 2 3 1 1-2h1.8l1 2 3-1-.2-2 1.3-1.3 2 .2 1-3-2-1z'],
    clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
    receipt: ['M6 3h12v18l-3-2-3 2-3-2-3 2V3z', 'M9 8h6', 'M9 12h6']
  };
  function Icon(props) {
    var p = PATHS[props.name] || PATHS.info;
    var size = props.size || 16;
    return h('svg', { className: cx('sf-icon', props.className), viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': props.label ? undefined : 'true', role: props.label ? 'img' : undefined, 'aria-label': props.label, style: { width: size, height: size } },
      p.map(function (d, i) { return h('path', { key: i, d: d }); }));
  }

  function Button(props) {
    var variant = props.variant || 'secondary', size = props.size || 'md';
    var rest = omit(props, ['variant', 'size', 'icon', 'iconRight', 'loading', 'block', 'className', 'children']);
    return h('button', Object.assign({ type: 'button' }, rest, {
      className: cx('sf-btn', variant !== 'secondary' && 'sf-btn-' + variant, size !== 'md' && 'sf-btn-' + size, props.block && 'sf-btn-block', props.className),
      disabled: props.disabled || props.loading, 'aria-busy': props.loading ? 'true' : undefined
    }),
      props.loading ? h('span', { className: 'sf-spin', 'aria-hidden': 'true' }) : (props.icon ? h(Icon, { name: props.icon }) : null),
      props.children,
      props.iconRight ? h(Icon, { name: props.iconRight }) : null);
  }

  function IconButton(props) {
    var rest = omit(props, ['icon', 'label', 'variant', 'size', 'className']);
    return h('button', Object.assign({ type: 'button' }, rest, {
      className: cx('sf-iconbtn', props.variant === 'ghost' && 'sf-iconbtn-ghost', props.size && props.size !== 'md' && 'sf-iconbtn-' + props.size, props.className),
      'aria-label': props.label, title: props.label
    }), h(Icon, { name: props.icon, size: props.size === 'lg' ? 20 : 16 }));
  }

  function ButtonGroup(props) {
    return h('div', { className: 'sf-group', role: 'group', 'aria-label': props.label }, props.children);
  }

  function Field(props) {
    return h('div', { className: 'sf-field', style: props.style },
      props.label ? h('label', { className: 'sf-label', htmlFor: props.id }, props.label) : null,
      props.children,
      props.error ? h('span', { className: 'sf-error', id: props.id + '-msg' }, props.error)
        : (props.hint ? h('span', { className: 'sf-hint', id: props.id + '-msg' }, props.hint) : null));
  }

  function TextField(props) {
    var auto = useId();
    var id = props.id || auto;
    var rest = omit(props, ['label', 'hint', 'error', 'prefix', 'suffix', 'size', 'id', 'style', 'icon']);
    return h(Field, { id: id, label: props.label, hint: props.hint, error: props.error, style: props.style },
      h('div', { className: cx('sf-control', props.size === 'lg' && 'sf-control-lg', props.error && 'is-invalid') },
        props.icon ? h(Icon, { name: props.icon }) : null,
        props.prefix ? h('span', { className: 'sf-affix' }, props.prefix) : null,
        h('input', Object.assign({ className: 'sf-input', id: id, 'aria-invalid': props.error ? 'true' : undefined, 'aria-describedby': (props.error || props.hint) ? id + '-msg' : undefined }, rest)),
        props.suffix ? h('span', { className: 'sf-affix' }, props.suffix) : null));
  }

  function Textarea(props) {
    var auto = useId();
    var id = props.id || auto;
    var rest = omit(props, ['label', 'hint', 'error', 'id', 'style']);
    return h(Field, { id: id, label: props.label, hint: props.hint, error: props.error, style: props.style },
      h('div', { className: cx('sf-control sf-textarea', props.error && 'is-invalid') },
        h('textarea', Object.assign({ className: 'sf-input', id: id, rows: 3, 'aria-describedby': (props.error || props.hint) ? id + '-msg' : undefined }, rest))));
  }

  function Select(props) {
    var auto = useId();
    var id = props.id || auto;
    var rest = omit(props, ['label', 'hint', 'error', 'id', 'options', 'style', 'size']);
    return h(Field, { id: id, label: props.label, hint: props.hint, error: props.error, style: props.style },
      h('div', { className: cx('sf-control sf-select', props.size === 'lg' && 'sf-control-lg', props.error && 'is-invalid') },
        h('select', Object.assign({ className: 'sf-input', id: id }, rest),
          (props.options || []).map(function (o) { return h('option', { key: o.value, value: o.value }, o.label); })),
        h(Icon, { name: 'chevron-down', className: 'sf-chev' })));
  }

  function Kbd(props) { return h('kbd', { className: 'sf-kbd' }, props.children); }

  function SearchField(props) {
    var rest = omit(props, ['shortcut', 'label', 'style']);
    return h('div', { className: 'sf-control sf-search', style: props.style },
      h(Icon, { name: 'search' }),
      h('input', Object.assign({ className: 'sf-input', type: 'search', 'aria-label': props.label || props.placeholder || 'Tìm kiếm' }, rest)),
      props.shortcut ? h(Kbd, null, props.shortcut) : null);
  }

  function Checkbox(props) {
    var rest = omit(props, ['label', 'className']);
    return h('label', { className: cx('sf-check', props.className) },
      h('input', Object.assign({ type: 'checkbox' }, rest)),
      h('span', { className: 'sf-box' }, h(Icon, { name: 'check' })),
      props.label ? h('span', null, props.label) : null);
  }

  function RadioGroup(props) {
    var auto = useId();
    var name = props.name || auto;
    var c = useControlled(props.value, props.defaultValue, props.onChange);
    return h('fieldset', { className: 'sf-radiogroup' },
      props.label ? h('legend', { className: 'sf-label' }, props.label) : null,
      (props.options || []).map(function (o) {
        return h('label', { key: o.value, className: 'sf-check sf-radio' },
          h('input', { type: 'radio', name: name, value: o.value, checked: c[0] === o.value, disabled: o.disabled, onChange: function () { c[1](o.value); } }),
          h('span', { className: 'sf-box' }),
          h('span', null, o.label));
      }));
  }

  function Switch(props) {
    var c = useControlled(props.checked, !!props.defaultChecked, props.onChange);
    return h('label', { className: 'sf-switch' },
      h('input', { type: 'checkbox', role: 'switch', checked: c[0], disabled: props.disabled, onChange: function (e) { c[1](e.target.checked); } }),
      h('span', { className: 'sf-track' }),
      props.label ? h('span', null, props.label) : null);
  }

  function Stepper(props) {
    var min = props.min === undefined ? 0 : props.min, max = props.max === undefined ? 999 : props.max;
    var c = useControlled(props.value, props.defaultValue === undefined ? min : props.defaultValue, props.onChange);
    var lbl = props.label || 'số lượng';
    return h('div', { className: cx('sf-stepper', props.size === 'lg' && 'sf-stepper-lg'), role: 'group', 'aria-label': lbl },
      h('button', { type: 'button', 'aria-label': 'Giảm ' + lbl, disabled: props.disabled || props.decDisabled || c[0] <= min, onClick: function () { c[1](c[0] - 1); } }, h(Icon, { name: 'minus', size: 14 })),
      h('span', { 'aria-live': 'polite' }, c[0]),
      h('button', { type: 'button', 'aria-label': 'Tăng ' + lbl, disabled: props.disabled || c[0] >= max, onClick: function () { c[1](c[0] + 1); } }, h(Icon, { name: 'plus', size: 14 })));
  }

  function Tabs(props) {
    var items = props.items || [];
    var c = useControlled(props.value, props.defaultValue || (items[0] && items[0].id), props.onChange);
    var base = useId();
    function onKey(e) {
      var idx = items.findIndex(function (t) { return t.id === c[0]; });
      if (e.key === 'ArrowRight') { c[1](items[(idx + 1) % items.length].id); }
      if (e.key === 'ArrowLeft') { c[1](items[(idx - 1 + items.length) % items.length].id); }
    }
    var active = items.find(function (t) { return t.id === c[0]; });
    return h('div', null,
      h('div', { className: 'sf-tabs', role: 'tablist', 'aria-label': props.label, onKeyDown: onKey },
        items.map(function (t) {
          var on = t.id === c[0];
          return h('button', { key: t.id, type: 'button', role: 'tab', id: base + '-t-' + t.id, 'aria-selected': on ? 'true' : 'false', 'aria-controls': base + '-p', tabIndex: on ? 0 : -1, className: 'sf-tab', onClick: function () { c[1](t.id); } },
            t.label, t.count !== undefined ? h('span', { className: 'sf-tab-count' }, t.count) : null);
        })),
      active && active.content !== undefined ? h('div', { className: 'sf-tabpanel', role: 'tabpanel', id: base + '-p', 'aria-labelledby': base + '-t-' + active.id }, active.content) : null);
  }

  function SegmentedControl(props) {
    var opts = props.options || [];
    var c = useControlled(props.value, props.defaultValue || (opts[0] && opts[0].value), props.onChange);
    return h('div', { className: cx('sf-seg', props.size === 'lg' && 'sf-seg-lg', props.block && 'sf-seg-block'), role: 'radiogroup', 'aria-label': props.label },
      opts.map(function (o) {
        var on = o.value === c[0];
        return h('button', { key: o.value, type: 'button', role: 'radio', 'aria-checked': on ? 'true' : 'false', className: 'sf-seg-item', onClick: function () { c[1](o.value); } }, o.label);
      }));
  }

  function Sidebar(props) {
    var c = useControlled(props.value, props.defaultValue, props.onChange);
    return h('nav', { className: 'sf-side', 'aria-label': props.label || 'Điều hướng', style: props.style },
      (props.sections || []).map(function (s, si) {
        return h(R.Fragment, { key: si },
          s.title ? h('div', { className: 'sf-side-title' }, s.title) : null,
          s.items.map(function (it) {
            var on = it.id === c[0];
            return h('button', { key: it.id, type: 'button', className: 'sf-side-item', 'aria-current': on ? 'true' : undefined, onClick: function () { c[1](it.id); } },
              it.color ? h('span', { className: 'sf-side-glyph', style: { background: it.color }, 'aria-hidden': 'true' }, it.glyph || it.label.charAt(0)) : (it.icon ? h(Icon, { name: it.icon }) : null),
              h('span', { className: 'sf-side-label' }, it.label),
              it.count !== undefined ? h('span', { className: 'sf-side-count' }, it.count) : null);
          }));
      }),
      props.footer ? h('div', { style: { marginTop: 'auto', paddingTop: 12 } }, props.footer) : null);
  }

  function Breadcrumb(props) {
    var items = props.items || [];
    return h('nav', { 'aria-label': 'Breadcrumb' },
      h('ol', { className: 'sf-crumbs' }, items.map(function (it, i) {
        var last = i === items.length - 1;
        return h('li', { key: i, style: { display: 'flex', alignItems: 'center', gap: 6 } },
          last ? h('span', { 'aria-current': 'page' }, it.label) : h('a', { href: it.href || '#' }, it.label),
          last ? null : h(Icon, { name: 'chevron-right', size: 12 }));
      })));
  }

  function Pagination(props) {
    var count = props.pageCount || 1;
    var c = useControlled(props.page, props.defaultPage || 1, props.onChange);
    var pages = [];
    for (var i = 1; i <= count; i++) {
      if (i === 1 || i === count || Math.abs(i - c[0]) <= 1) { pages.push(i); }
      else if (pages[pages.length - 1] !== '…') { pages.push('…'); }
    }
    return h('nav', { className: 'sf-pager', 'aria-label': 'Phân trang' },
      h('button', { type: 'button', className: 'sf-page', 'aria-label': 'Trang trước', disabled: c[0] <= 1, onClick: function () { c[1](c[0] - 1); } }, h(Icon, { name: 'chevron-left', size: 14 })),
      pages.map(function (p, i) {
        if (p === '…') { return h('span', { key: 'e' + i, className: 'sf-hint', style: { padding: '0 4px' } }, '…'); }
        return h('button', { key: p, type: 'button', className: 'sf-page', 'aria-current': p === c[0] ? 'page' : undefined, onClick: function () { c[1](p); } }, p);
      }),
      h('button', { type: 'button', className: 'sf-page', 'aria-label': 'Trang sau', disabled: c[0] >= count, onClick: function () { c[1](c[0] + 1); } }, h(Icon, { name: 'chevron-right', size: 14 })));
  }

  function Toolbar(props) {
    return h('header', { className: 'sf-toolbar', style: props.style },
      props.leading, props.title ? h('span', { className: 'sf-toolbar-title' }, props.title) : null,
      props.children, h('span', { className: 'sf-toolbar-spacer' }), props.trailing);
  }

  function useDialog(open, onClose) {
    var ref = useRef(null);
    useEffect(function () { if (open && ref.current) { ref.current.focus(); } }, [open]);
    function onKey(e) { if (e.key === 'Escape' && onClose) { onClose(); } }
    return [ref, onKey];
  }
  function Modal(props) {
    var tid = useId();
    var d = useDialog(props.open, props.onClose);
    if (!props.open) { return null; }
    return h('div', { className: 'sf-overlay', onMouseDown: function (e) { if (e.target === e.currentTarget && props.onClose) { props.onClose(); } } },
      h('div', { ref: d[0], tabIndex: -1, onKeyDown: d[1], role: props.alert ? 'alertdialog' : 'dialog', 'aria-modal': 'true', 'aria-labelledby': tid, className: cx('sf-modal', props.size === 'lg' && 'sf-modal-lg') },
        h('div', { className: 'sf-modal-head' },
          h('div', { style: { flex: 1 } }, h('h2', { className: 'sf-modal-title', id: tid }, props.title), props.description ? h('p', { className: 'sf-modal-desc' }, props.description) : null),
          props.onClose ? h(IconButton, { icon: 'x', label: 'Đóng', variant: 'ghost', size: 'sm', onClick: props.onClose }) : null),
        props.children ? h('div', { className: 'sf-modal-body' }, props.children) : null,
        props.footer ? h('div', { className: 'sf-modal-foot' }, props.footer) : null));
  }

  function Sheet(props) {
    var tid = useId();
    var d = useDialog(props.open, props.onClose);
    if (!props.open) { return null; }
    return h('div', { className: 'sf-overlay sf-sheet-wrap', onMouseDown: function (e) { if (e.target === e.currentTarget && props.onClose) { props.onClose(); } } },
      h('div', { ref: d[0], tabIndex: -1, onKeyDown: d[1], role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': tid, className: 'sf-sheet' },
        h('div', { className: 'sf-modal-head' },
          h('h2', { className: 'sf-modal-title', id: tid }, props.title),
          props.onClose ? h(IconButton, { icon: 'x', label: 'Đóng', variant: 'ghost', size: 'sm', onClick: props.onClose }) : null),
        h('div', { className: 'sf-modal-body' }, props.children),
        props.footer ? h('div', { className: 'sf-modal-foot' }, props.footer) : null));
  }

  function Menu(props) {
    var st = useState(!!props.defaultOpen);
    var open = st[0], setOpen = st[1];
    var mid = useId();
    function onKey(e) { if (e.key === 'Escape') { setOpen(false); } }
    return h('div', { className: 'sf-menu-wrap', onKeyDown: onKey },
      h(Button, { size: props.size, variant: props.variant, iconRight: 'chevron-down', 'aria-haspopup': 'menu', 'aria-expanded': open ? 'true' : 'false', 'aria-controls': mid, onClick: function () { setOpen(!open); } }, props.label),
      open ? h('ul', { className: 'sf-menu', role: 'menu', id: mid },
        (props.items || []).map(function (it, i) {
          if (it.divider) { return h('li', { key: i, role: 'separator', className: 'sf-menu-sep' }); }
          return h('li', { key: i, role: 'none' },
            h('button', { type: 'button', role: 'menuitem', className: cx('sf-menu-item', it.danger && 'is-danger'), onClick: function () { setOpen(false); if (it.onSelect) { it.onSelect(); } } },
              it.icon ? h(Icon, { name: it.icon }) : null,
              h('span', { className: 'sf-menu-label' }, it.label),
              it.shortcut ? h(Kbd, null, it.shortcut) : null));
        })) : null);
  }

  function Tooltip(props) {
    var tid = useId();
    var child = R.isValidElement(props.children) ? R.cloneElement(props.children, { 'aria-describedby': tid }) : props.children;
    return h('span', { className: 'sf-tip-wrap' }, child, h('span', { role: 'tooltip', id: tid, className: cx('sf-tip', props.open && 'is-open') }, props.label));
  }

  var TONE_ICON = { info: 'info', success: 'success', warning: 'alert', danger: 'alert', neutral: 'info' };
  function Toast(props) {
    var tone = props.tone || 'info';
    return h('div', { className: 'sf-toast', role: tone === 'danger' ? 'alert' : 'status' },
      h('span', { className: cx('sf-toast-mark', 'sf-fill-' + tone), 'aria-hidden': 'true' }, h(Icon, { name: tone === 'success' ? 'check' : (tone === 'info' ? 'bell' : 'alert'), size: 14 })),
      h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: 'sf-toast-title' }, props.title), props.description ? h('div', { className: 'sf-toast-desc' }, props.description) : null),
      props.action || null,
      props.onClose ? h(IconButton, { icon: 'x', label: 'Đóng thông báo', variant: 'ghost', size: 'sm', onClick: props.onClose }) : null);
  }

  function Alert(props) {
    var tone = props.tone || 'info';
    return h('div', { className: cx('sf-alert', 'sf-tone-' + tone), role: tone === 'danger' ? 'alert' : 'status' },
      h(Icon, { name: TONE_ICON[tone] }),
      h('div', { className: 'sf-alert-body' }, props.title ? h('div', { className: 'sf-alert-title' }, props.title) : null, props.children),
      props.action || null);
  }

  function Badge(props) {
    var tone = props.tone || 'neutral';
    return h('span', { className: cx('sf-badge', 'sf-tone-' + tone, props.size === 'lg' && 'sf-badge-lg') },
      props.dot ? h('span', { className: 'sf-badge-dot', 'aria-hidden': 'true' }) : null, props.children);
  }

  function Avatar(props) {
    var size = props.size || 32;
    var parts = String(props.name || '?').trim().split(/\s+/);
    var ini = parts.length > 1 ? parts[0].charAt(0) + parts[parts.length - 1].charAt(0) : parts[0].slice(0, 2);
    return h('span', { className: 'sf-avatar', role: 'img', 'aria-label': props.name, style: { width: size, height: size, fontSize: Math.round(size * 0.38) } }, ini.toUpperCase());
  }

  function Card(props) {
    return h('section', { className: 'sf-card', style: props.style },
      props.title ? h('div', { className: 'sf-card-head' },
        h('div', { style: { flex: 1, minWidth: 0 } }, h('h3', { className: 'sf-card-title' }, props.title), props.subtitle ? h('div', { className: 'sf-card-sub' }, props.subtitle) : null),
        props.actions || null) : null,
      h('div', { className: 'sf-card-body', style: props.flush ? { padding: 0 } : undefined }, props.children));
  }

  function StatCard(props) {
    var tone = props.delta && props.delta.charAt(0) === '-' ? 'danger' : 'success';
    return h('section', { className: 'sf-card' },
      h('div', { className: 'sf-card-body', style: { display: 'flex', flexDirection: 'column', gap: 4 } },
        h('span', { className: 'sf-stat-label' }, props.label),
        h('span', { className: 'sf-stat-value' }, props.value),
        props.delta ? h('span', null, h(Badge, { tone: tone }, props.delta), props.deltaLabel ? h('span', { className: 'sf-hint', style: { marginLeft: 6 } }, props.deltaLabel) : null) : null));
  }

  function Table(props) {
    var cols = props.columns || [];
    var rows = props.rows || [];
    return h('div', { className: 'sf-tablewrap' },
      h('table', { className: 'sf-table' },
        props.caption ? h('caption', { className: 'sf-hint', style: { textAlign: 'left', padding: 8 } }, props.caption) : null,
        h('thead', null, h('tr', null, cols.map(function (c) { return h('th', { key: c.key, scope: 'col', className: c.align === 'right' ? 'is-right' : undefined, style: c.width ? { width: c.width } : undefined }, c.label); }))),
        h('tbody', null, rows.map(function (r, i) {
          return h('tr', { key: r.id || i, 'aria-selected': r.selected ? 'true' : undefined },
            cols.map(function (c) { return h('td', { key: c.key, className: c.align === 'right' ? 'is-right' : undefined }, c.render ? c.render(r) : r[c.key]); }));
        }))));
  }

  function EmptyState(props) {
    return h('div', { className: 'sf-empty' },
      h('span', { className: 'sf-empty-mark', 'aria-hidden': 'true' }, h(Icon, { name: props.icon || 'box', size: 22 })),
      h('div', { className: 'sf-empty-title' }, props.title),
      props.description ? h('div', { style: { maxWidth: 320 } }, props.description) : null,
      props.action ? h('div', { style: { marginTop: 8 } }, props.action) : null);
  }

  function Skeleton(props) {
    return h('span', { className: 'sf-skel', 'aria-hidden': 'true', style: { width: props.width || '100%', height: props.height || 12, borderRadius: props.round ? 6 : undefined } });
  }

  function ProgressBar(props) {
    var v = Math.max(0, Math.min(100, props.value || 0));
    var tone = props.tone || 'info';
    return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6 } },
      props.label ? h('div', { style: { display: 'flex', justifyContent: 'space-between' } }, h('span', null, props.label), h('span', { className: 'sf-hint sf-num' }, v + '%')) : null,
      h('div', { className: 'sf-progress', role: 'progressbar', 'aria-valuenow': v, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': props.label }, h('span', { className: 'sf-fill-' + tone, style: { width: v + '%' } })));
  }

  function Spinner(props) {
    var s = props.size || 16;
    return h('span', { role: 'status', 'aria-label': props.label || 'Đang tải', style: { display: 'inline-flex', color: 'var(--accent-text)' } }, h('span', { className: 'sf-spin', style: { width: s, height: s } }));
  }

  function Divider(props) {
    return h('hr', { className: 'sf-divider', style: props.style });
  }

  var CATS = ['orange', 'green', 'pink', 'gold', 'teal', 'indigo'];
  function catVars(c) {
    var k = CATS.indexOf(c) >= 0 ? c : 'indigo';
    return { fill: 'var(--cat-' + k + ')', tint: 'var(--cat-' + k + '-tint)', ink: 'var(--cat-' + k + '-ink)' };
  }
  function initials(name) {
    return String(name || '').split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase();
  }

  function ProductTile(props) {
    var cv = catVars(props.category);
    return h('button', { type: 'button', className: 'sf-tile', disabled: props.out, onClick: props.onClick, 'aria-label': props.name + ', ' + formatMoney(props.price) + (props.out ? ', tạm hết' : '') },
      h('span', { className: 'sf-tile-chip', 'aria-hidden': 'true', style: props.out ? { background: 'var(--bg-hover)', color: 'var(--text-secondary)' } : { background: cv.tint, color: cv.ink } }, props.initials || initials(props.name)),
      h('span', { className: 'sf-tile-name' }, props.name),
      props.note ? h('span', { className: 'sf-tile-note' }, props.note) : null,
      h('span', { className: 'sf-tile-foot' },
        h('span', { className: 'sf-tile-price' }, formatMoney(props.price)),
        props.out ? h(Badge, { tone: 'danger' }, 'Tạm hết') : null));
  }

  function OrderLine(props) {
    var cv = catVars(props.category);
    return h('div', { className: 'sf-line' },
      h('div', { className: 'sf-line-main' },
        h('span', { className: 'sf-line-name' }, h('span', { className: 'sf-line-dot', style: { background: cv.fill }, 'aria-hidden': 'true' }), props.name),
        props.options ? h('span', { className: 'sf-line-opts' }, props.options) : null,
        props.sent ? h('span', null, h(Badge, { tone: 'warning' }, 'Đã gửi bếp')) : null),
      h('div', { className: 'sf-line-side' },
        h('span', { className: 'sf-line-price' }, formatMoney(props.price * (props.qty || 1))),
        h(Stepper, { value: props.qty, min: 0, onChange: props.onQtyChange, decDisabled: props.sent, label: props.name })));
  }

  function NumericKeypad(props) {
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'back'];
    function press(k) { if (props.onKey) { props.onKey(k); } }
    return h('div', null,
      props.quick ? h('div', { className: 'sf-keypad', style: { marginBottom: 8 } }, props.quick.map(function (q) {
        return h('button', { key: q, type: 'button', className: 'sf-key sf-key-quick', onClick: function () { press('=' + q); } }, formatMoney(q));
      })) : null,
      h('div', { className: 'sf-keypad', role: 'group', 'aria-label': 'Bàn phím số' }, keys.map(function (k) {
        return h('button', { key: k, type: 'button', className: 'sf-key', 'aria-label': k === 'back' ? 'Xóa một số' : k, onClick: function () { press(k); } }, k === 'back' ? h(Icon, { name: 'chevron-left', size: 20 }) : k);
      })));
  }

  function MoneyDisplay(props) {
    return h('div', { className: 'sf-field' },
      props.label ? h('span', { className: 'sf-label' }, props.label) : null,
      h('output', { className: 'sf-money-display', 'aria-live': 'polite' }, formatMoney(props.value)));
  }

  var api = {
    Button: Button, IconButton: IconButton, ButtonGroup: ButtonGroup, Icon: Icon,
    TextField: TextField, Textarea: Textarea, Select: Select, SearchField: SearchField,
    Checkbox: Checkbox, RadioGroup: RadioGroup, Switch: Switch, Stepper: Stepper, Kbd: Kbd,
    Tabs: Tabs, SegmentedControl: SegmentedControl, Sidebar: Sidebar, Breadcrumb: Breadcrumb, Pagination: Pagination, Toolbar: Toolbar,
    Modal: Modal, Sheet: Sheet, Menu: Menu, Tooltip: Tooltip, Toast: Toast, Alert: Alert,
    Badge: Badge, Avatar: Avatar, Card: Card, StatCard: StatCard, Table: Table, EmptyState: EmptyState,
    Skeleton: Skeleton, ProgressBar: ProgressBar, Spinner: Spinner, Divider: Divider,
    ProductTile: ProductTile, OrderLine: OrderLine, NumericKeypad: NumericKeypad, MoneyDisplay: MoneyDisplay,
    formatMoney: formatMoney
  };
  window.ShopFlowUI = Object.assign(window.ShopFlowUI || {}, api);
})();
