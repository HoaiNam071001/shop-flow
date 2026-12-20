const $ = (id) => document.getElementById(id);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = (text) => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
function fill(id, choices, value) {
  const select = $(id);
  select.replaceChildren(...choices.map(([key, label, child]) => {
    const option = new Option(label, key);
    if (child) { option.dataset.child = child; }
    return option;
  }));
  select.value = value;
  select.sync?.();
}
const choices = (dict) => Object.entries(dict).map(([id, item]) => [id, item.label]);

function message(id, copy) {
  const error = $(`${id}-error`);
  const control = $(`${id}-button`) ?? $(id);
  error.hidden = !copy;
  error.textContent = copy ?? '';
  if (!control) { return; }
  control.setAttribute('aria-invalid', String(Boolean(copy)));
  const links = new Set((control.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean));
  if (copy) { links.add(error.id); } else { links.delete(error.id); }
  if (links.size) { control.setAttribute('aria-describedby', [...links].join(' ')); }
  else { control.removeAttribute('aria-describedby'); }
}
function field(id, label, control) {
  return `<div class="field"><label for="${id}">${esc(label)}</label>${control}<small class="field-error" id="${id}-error" hidden></small></div>`;
}
const SYSTEM_ENUM = 'system-enum';
function selectField(id, label, source, fragment) {
  const attrs = source === SYSTEM_ENUM ? 'data-system-enum' : `data-manage="${source}"`;
  const target = fragment ? `data-manage-fragment="${esc(fragment)}"` : '';
  return field(id, label, `<select id="${id}" ${attrs} ${target}></select>`);
}
function manageLegend(label, source, options) {
  return `<legend class="manage-legend"><span class="manage-row"><span>${esc(label)}</span>${ManageLink.html(source, options)}</span></legend>`;
}
const numberField = (id, label, value, { min = 0, max, step = 1 } = {}) => field(id, label,
  `<input type="number" id="${id}" value="${esc(value)}" min="${min}" ${max === undefined ? '' : `max="${max}"`} step="${step}" required />`);
const switchField = (id, label, checked) => `<label class="check module-switch"><input type="checkbox" role="switch" id="${id}" ${checked ? 'checked' : ''} />${esc(label)}</label>`;
const mountSelect = (id, options, value) => { fill(id, options, value); enhanceSelect($(id)); };
const branchChoices = () => BRANCHES.map(({ id, name }) => [id, name]);
const branchName = (id) => BRANCHES.find((branch) => branch.id === id)?.name ?? '—';
const demoDate = (date) => date ? date.split('-').reverse().join('/') : '—';
const nonNegativeInt = (value, min = 0) => value !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= min;
const numericValue = (value) => value === '' ? '' : Number(value);
const tableRegion = (label, headings, rowsId) => `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(label)}">
  <table><thead><tr>${headings.map((heading) => `<th scope="col">${esc(heading)}</th>`).join('')}</tr></thead>
  <tbody id="${rowsId}"></tbody></table></div>`;

function moduleDialog(id, title, body, submit) {
  return `<dialog id="${id}" aria-labelledby="${id}-title"><form novalidate>
    <header><h2 id="${id}-title">${esc(title)}</h2></header>
    <div class="dialog-body fields">${body}</div>
    <footer><button type="button" class="btn sm secondary" data-module-close>Hủy</button>
      <button type="submit" class="btn sm primary">${esc(submit)}</button></footer>
  </form></dialog>`;
}

function bindModuleDialog(id, onOpen, onSubmit) {
  const dialog = $(id);
  dialog.querySelector('[data-module-close]').onclick = () => dialog.close();
  dialog.querySelector('form').onsubmit = (event) => {
    event.preventDefault();
    if (onSubmit()) { dialog.close(); }
  };
  return () => { onOpen(); dialog.showModal(); };
}
