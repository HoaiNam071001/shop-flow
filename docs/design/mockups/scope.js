/* Bộ chọn phạm vi bán dùng cho hộp thoại A12 và tab A13. */
const ScopeUI = (() => {
  const SEARCH_THRESHOLD = 6;
  /* enum hệ thống */
  const MODES = [
    ['all', 'Toàn bộ chi nhánh', 'Bán ở mọi chi nhánh, kể cả chi nhánh mở sau này.', 'M3 6h18v12H3zM3 10h18M9 10v8m6-8v8'],
    ['only', 'Chỉ một số chi nhánh', 'Chỉ bán tại các chi nhánh đã chọn.', 'M3 6h18v12H3zM8 12l3 3 5-5'],
    ['except', 'Toàn bộ, trừ một số', 'Bán ở mọi nơi, trừ các chi nhánh đã chọn.', 'M3 6h18v12H3zM9 9l6 6m0-6-6 6'],
  ];
  let sequence = 0;
  const esc = (t) => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const normalize = (text) => text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
  function ids(scope, branches) {
    return branches.filter(({ id }) => {
      if (scope.mode === 'all') { return true; }
      return scope.ids.includes(id) === (scope.mode === 'only');
    }).map(({ id }) => id);
  }
  const names = (list, branches) => list.map((id) => branches.find((b) => b.id === id)?.name ?? id);
  function label(scope, branches) {
    const n = ids(scope, branches).length;
    const selected = names(scope.ids, branches).join(', ');
    if (scope.mode === 'all') { return { title: `Toàn bộ (${branches.length})`, sub: '' }; }
    if (scope.mode === 'except') { return { title: `Toàn bộ, trừ ${scope.ids.length}`, sub: selected ? `Không bán: ${selected}` : '' }; }
    return { title: n === 1 ? names(ids(scope, branches), branches)[0] : `${n}/${branches.length} chi nhánh`, sub: n === 1 ? '' : selected };
  }
  const invalid = (scope) => scope.mode !== 'all' && scope.ids.length === 0;
  function branchRow(branch) {
    return `<label class="sc-row"><input type="checkbox" value="${esc(branch.id)}" /><span class="sc-address"><b>${esc(branch.name)}</b><small>${esc(branch.address)}</small></span><span class="sc-tag" aria-hidden="true"></span></label>`;
  }
  function drawSummary(sum, scope, branches, selling) {
    const bad = invalid(scope);
    sum.classList.toggle('err', bad);
    const future = scope.mode === 'only' ? 'Chi nhánh mở sau này sẽ không tự bán.' : 'Chi nhánh mở sau này sẽ tự bán.';
    const guidance = scope.mode === 'only' ? 'Chọn ít nhất một chi nhánh được bán.' : 'Chọn ít nhất một chi nhánh muốn loại trừ.';
    sum.innerHTML = bad
      ? `<span><b>Chưa chọn chi nhánh nào</b><small>${guidance}</small></span>`
      : `<strong>${selling.length}/${branches.length}</strong><span><b>Chi nhánh được bán</b><small>${future}</small></span>`;
  }
  function mount(box, initial, branches, onChange) {
    const scope = { mode: initial.mode, ids: [...initial.ids] };
    const uid = `sc-${++sequence}`;
    const get = () => ({ mode: scope.mode, ids: [...scope.ids] });
    box.innerHTML = `<div class="sc">
      <div class="sc-modes" role="radiogroup" aria-label="Phạm vi bán">${MODES.map(([v, t, d, path]) => `<label class="sc-mode"><input type="radio" name="${uid}" value="${v}" ${v === scope.mode ? 'checked' : ''} /><span class="sc-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${path}" /></svg></span><span class="sc-copy"><b>${t}</b><small>${d}</small></span></label>`).join('')}</div>
      <div class="sc-pick" hidden>
        <div class="sc-bar"><b id="${uid}-title" class="sc-title"></b>${ManageLink.html('branch')}<span class="spacer"></span><button type="button" data-all>Chọn tất cả</button><button type="button" data-none>Bỏ chọn</button></div>
        <label class="sc-search" ${branches.length > SEARCH_THRESHOLD ? '' : 'hidden'}>Tìm chi nhánh<input type="search" placeholder="Tên hoặc địa chỉ chi nhánh" /></label>
        <div class="sc-list" data-manage="branch" role="group" aria-labelledby="${uid}-title">${branches.map(branchRow).join('')}</div>
        <p class="sc-empty" role="status" hidden>Không tìm thấy chi nhánh phù hợp.</p>
      </div>
      <div class="sc-sum" role="status"></div></div>`;
    const root = box.firstElementChild;
    const q = (s) => root.querySelector(s);
    const rows = [...root.querySelectorAll('.sc-row')];
    const search = q('input[type=search]');
    function draw() {
      const selling = ids(scope, branches);
      root.dataset.mode = scope.mode;
      q('.sc-pick').hidden = scope.mode === 'all';
      q('.sc-title').textContent = scope.mode === 'only' ? 'Chọn chi nhánh được bán' : 'Chọn chi nhánh loại trừ';
      rows.forEach((row, i) => {
        const branch = branches[i];
        const sells = selling.includes(branch.id);
        row.querySelector('input').checked = scope.ids.includes(branch.id);
        const tag = row.querySelector('.sc-tag');
        tag.textContent = sells ? 'Bán' : 'Không bán';
        tag.classList.toggle('off', !sells);
      });
      drawSummary(q('.sc-sum'), scope, branches, selling);
      onChange?.(get(), !invalid(scope));
    }
    search.oninput = () => {
      const query = normalize(search.value);
      rows.forEach((row, i) => { row.hidden = !normalize(`${branches[i].name} ${branches[i].address}`).includes(query); });
      q('.sc-empty').hidden = rows.some((row) => !row.hidden);
    };
    root.onchange = ({ target }) => {
      if (target.type === 'radio') {
        scope.mode = target.value;
        if (scope.mode === 'all') { scope.ids = []; }
      } else if (target.type === 'checkbox') {
        scope.ids = rows.map((row) => row.querySelector('input')).filter((input) => input.checked).map((input) => input.value);
      } else { return; }
      draw();
    };
    q('[data-all]').onclick = () => { scope.ids = branches.map((b) => b.id); draw(); };
    q('[data-none]').onclick = () => { scope.ids = []; draw(); };
    draw();
    return { get, valid: () => !invalid(scope) };
  }
  function open({ name, scope, branches, onSave }) {
    const dlg = document.createElement('dialog');
    const title = `sc-dialog-${++sequence}`;
    dlg.className = 'sc-dialog';
    dlg.setAttribute('aria-labelledby', title);
    dlg.innerHTML = `<header><div><h2 id="${title}">Phạm vi bán</h2><div class="sc-name">${esc(name)}</div></div><span class="spacer"></span><button class="icon-btn" type="button" data-x aria-label="Đóng"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button></header><div class="sc-body"></div><footer><button class="btn sm secondary" type="button" data-x>Hủy</button><button class="btn sm primary" type="button" data-save>Lưu</button></footer>`;
    document.body.append(dlg);
    const save = dlg.querySelector('[data-save]');
    const ctl = mount(dlg.querySelector('.sc-body'), scope, branches, (_, ok) => { save.disabled = !ok; });
    dlg.querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => dlg.close(); });
    dlg.onclose = () => dlg.remove();
    save.onclick = () => { onSave(ctl.get()); dlg.close(); };
    dlg.showModal();
  }
  return { mount, open, label, ids, invalid };
})();
