/* Trang theo dõi kế hoạch: cây (lộ trình, ứng dụng, tuần) + modal chi tiết. Dữ liệu ở data.js. */
(() => {
  const { UPDATED, DOCS, SCREENS, PHASES, APPS, WEEKS } = window.PLAN;
  const BASE_KEY = 'shopflow-plan-base';
  const THEME_KEY = 'shopflow-plan-theme';
  const DEFAULT_BASE = 'http://localhost:5173/';

  const MOCK = {
    approved: ['Mock đã duyệt', 'b-ok'],
    pending: ['Mock chờ duyệt', 'b-warn'],
    partial: ['Mock một phần', 'b-info'],
    none: ['Chưa có mock', 'b-none'],
  };
  const CODE = {
    yes: ['Đã code theo mock', 'b-ok'],
    old: ['Có code, giao diện cũ', 'b-warn'],
    partial: ['Code một phần', 'b-info'],
    no: ['Chưa code', 'b-none'],
  };
  const STEP = {
    done: ['Xong', 'b-ok'],
    doing: ['Đang làm', 'b-doing'],
    todo: ['Chưa làm', 'b-none'],
    later: ['Sau MVP', 'b-none'],
  };

  const state = { view: 'roadmap', query: '', mvpOnly: false };
  const $ = (id) => document.getElementById(id);

  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== false && v !== undefined) el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid !== null && kid !== undefined && kid !== false) {
        el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
      }
    }
    return el;
  }

  const badge = ([text, cls]) => h('span', { class: `badge ${cls}` }, text);
  const base = () => localStorage.getItem(BASE_KEY) ?? DEFAULT_BASE;
  const appUrl = (route) => base().replace(/#.*$/, '').replace(/\/?$/, '/') + route;

  function matches(screen) {
    if (state.mvpOnly && screen.wave !== 'MVP') return false;
    const q = state.query.trim().toLowerCase();
    return q === '' || `${screen.id} ${screen.name}`.toLowerCase().includes(q);
  }

  /* ---------- Tóm tắt ---------- */
  function renderStats() {
    const all = Object.values(SCREENS).filter((s) => s.wave === 'MVP' && s.id !== 'A00');
    const count = (pred) => all.filter(pred).length;
    const steps = PHASES.flatMap((p) => p.steps);
    const items = [
      ['Màn MVP có mock duyệt', count((s) => s.mock === 'approved'), all.length],
      ['Màn MVP đã có code', count((s) => s.code !== 'no'), all.length],
      ['Màn đã code đúng mock', count((s) => s.code === 'yes'), all.length],
      ['Bước lộ trình xong', steps.filter((s) => s.status === 'done').length, steps.length],
    ];
    $('stats').replaceChildren(
      ...items.map(([label, n, total]) =>
        h('div', { class: 'stat' }, h('span', { class: 'muted' }, label), h('b', {}, `${n} / ${total}`),
          h('div', { class: 'bar' }, h('i', { style: `width:${Math.round((n / total) * 100)}%` }))),
      ),
    );
    const nowStep = steps.find((s) => s.status === 'doing');
    $('updated').textContent = `Cập nhật ${UPDATED}${nowStep ? ` · Đang làm: bước ${nowStep.n} (${nowStep.title})` : ''}`;
  }

  /* ---------- Cây ---------- */
  const chev = () => h('span', { class: 'chev', 'aria-hidden': 'true' }, '▸');

  function screenRow(screen) {
    return h('div', { class: 'row' },
      h('button', { class: 'node', type: 'button', onclick: () => openScreen(screen.id) },
        h('span', { class: 'code' }, screen.id), h('span', { class: 'name' }, screen.name)),
      h('div', { class: 'badges' },
        screen.wave !== 'MVP' && badge([screen.wave, 'b-none']),
        badge(MOCK[screen.mock]), badge(CODE[screen.code])));
  }

  function group(title, extra, kids, open, onTitle) {
    const titleEl = onTitle
      ? h('button', { class: 'node', type: 'button', onclick: (e) => { e.preventDefault(); onTitle(); } }, title)
      : h('span', { class: 'node' }, title);
    return h('details', { open },
      h('summary', {}, h('div', { class: 'row phase' }, chev(), titleEl, extra)),
      h('div', { class: 'children' }, kids));
  }

  /* Dòng bước khi đóng: cho thấy tiến độ mock và code của các màn bên trong. */
  function stepBadges(st) {
    const list = st.screens.map((id) => SCREENS[id]).filter(Boolean);
    const total = list.length;
    const approved = list.filter((x) => x.mock === 'approved').length;
    const pending = list.filter((x) => x.mock === 'pending').length;
    const partial = list.filter((x) => x.mock === 'partial').length;
    const coded = list.filter((x) => x.code === 'yes').length;
    const touched = list.some((x) => x.mock !== 'none' || x.code !== 'no');
    const status = st.status === 'todo' && touched ? 'doing' : st.status;
    const mockCls = approved === total ? 'b-ok' : approved + pending + partial > 0 ? 'b-warn' : 'b-none';
    const codeCls = coded === total ? 'b-ok' : coded > 0 || list.some((x) => x.code !== 'no') ? 'b-info' : 'b-none';
    const mockTip = `${approved} đã duyệt, ${pending} chờ duyệt, ${partial} một phần, ${total - approved - pending - partial} chưa có mock`;
    const codeTip = `${coded} đã code theo mock trên ${total} màn`;
    const chip = (text, cls, title) => h('span', { class: `badge ${cls}`, title }, text);
    return h('div', { class: 'badges' },
      chip(`Mock ${approved}/${total}${pending ? ` · ${pending} chờ duyệt` : ''}`, mockCls, mockTip),
      chip(`Code ${coded}/${total}`, codeCls, codeTip),
      badge(STEP[status]));
  }

  function renderRoadmap(openAll) {
    return PHASES.map((phase) => {
      const steps = phase.steps
        .map((st) => ({ st, screens: st.screens.map((id) => SCREENS[id]).filter(matches) }))
        .filter(({ screens }) => screens.length > 0);
      if (steps.length === 0) return null;
      const done = phase.steps.filter((s) => s.status === 'done').length;
      return group(phase.title, h('span', { class: 'muted' }, `${phase.note} · ${done}/${phase.steps.length} bước xong`),
        steps.map(({ st, screens }) =>
          group(h('span', {}, h('span', { class: 'code' }, `Bước ${st.n}`), ' ', st.title),
            stepBadges(st),
            screens.map(screenRow), openAll || st.status === 'doing' || state.query !== '', () => openStep(st))),
        true);
    });
  }

  function renderApps(openAll) {
    return APPS.map((app) => {
      const screens = Object.values(SCREENS).filter((s) => s.id.startsWith(app.prefix) && matches(s));
      if (screens.length === 0) return null;
      const built = screens.filter((s) => s.code !== 'no').length;
      return group(app.title, h('span', { class: 'muted' }, `${built}/${screens.length} có code`),
        screens.map(screenRow), openAll || state.query !== '');
    });
  }

  function renderWeeks() {
    return WEEKS.map((w) =>
      h('div', { class: 'row' },
        h('button', { class: 'node', type: 'button', onclick: () => openWeek(w) },
          h('span', { class: 'code' }, `Tuần ${w.n}`), h('span', { class: 'name' }, w.title)),
        h('div', { class: 'badges' }, badge(STEP[w.status]))));
  }

  function renderTree(openAll = false) {
    const builders = { roadmap: renderRoadmap, apps: renderApps, weeks: renderWeeks };
    const nodes = builders[state.view](openAll).filter(Boolean);
    $('tree').replaceChildren(...(nodes.length ? nodes : [h('div', { class: 'empty' }, 'Không có màn nào khớp.')]));
    const legend = state.view === 'weeks' ? [STEP] : [MOCK, CODE];
    $('legend').replaceChildren(...legend.flatMap((m) => Object.values(m).map(badge)));
  }

  /* ---------- Modal ---------- */
  function openModal(title, badges, body) {
    $('m-title').replaceChildren(...[title].flat());
    $('m-badges').replaceChildren(...badges);
    $('m-body').replaceChildren(...body);
    if (!$('modal').open) $('modal').showModal();
  }

  const docLinks = (keys) => keys.map((k) => h('a', { href: DOCS[k].href, target: '_blank', rel: 'noopener' }, DOCS[k].label));

  function stepsOf(id) {
    return PHASES.flatMap((p) => p.steps).filter((s) => s.screens.includes(id));
  }

  function frameView(options, toUrl, hint) {
    const frame = h('iframe', { class: 'frame', title: 'Xem trước', src: toUrl(options[0]) });
    const open = h('a', { class: 'btn', href: toUrl(options[0]), target: '_blank', rel: 'noopener' }, 'Mở tab mới ↗');
    const pick = (o) => { frame.src = toUrl(o); open.href = toUrl(o); };
    const select = options.length > 1
      ? h('select', { class: 'field', onchange: (e) => pick(e.target.value) }, options.map((o) => h('option', { value: o }, o)))
      : h('span', { class: 'code' }, options[0]);
    return [h('div', { class: 'frame-bar' }, select, open, h('button', { class: 'btn', type: 'button', onclick: () => { frame.src = frame.src; } }, 'Tải lại'), hint && h('span', { class: 'hint' }, hint)), frame];
  }

  function screenOverview(s) {
    const steps = stepsOf(s.id);
    return [
      h('dl', { class: 'kv' },
        h('dt', {}, 'Đợt'), h('dd', {}, s.wave),
        h('dt', {}, 'Mock'), h('dd', {}, badge(MOCK[s.mock]), ' ', s.mocks.join(', ')),
        h('dt', {}, 'Code'), h('dd', {}, badge(CODE[s.code])),
        h('dt', {}, 'Việc tiếp theo'), h('dd', {}, s.next),
        s.note && [h('dt', {}, 'Ghi chú'), h('dd', {}, s.note)],
        steps.length > 0 && [h('dt', {}, 'Thuộc bước'), h('dd', { class: 'screen-links' },
          steps.map((st) => h('a', { href: '#', onclick: (e) => { e.preventDefault(); openStep(st); } }, `Bước ${st.n} · ${st.title}`)))],
        s.docs.length > 0 && [h('dt', {}, 'Tài liệu'), h('dd', { class: 'screen-links' }, docLinks(s.docs))]),
    ];
  }

  function openScreen(id) {
    const s = SCREENS[id];
    const panes = {
      'Tổng quan': () => screenOverview(s),
      Mockup: s.mocks.length ? () => frameView(s.mocks, (f) => `../mockups/${f}`) : null,
      'Thực tế': s.routes.length ? () => frameView(s.routes, appUrl, 'Màn thật trong app web; cần đăng nhập và có quyền.') : null,
      Wireframe: s.wireframe ? () => [h('p', { class: 'hint' }, 'Ảnh phác thảo do AI tạo để bàn bố cục, không phải đặc tả.'), h('img', { class: 'wire', src: `../wireframes/${s.wireframe}`, alt: `Wireframe ${s.id}` })] : null,
    };
    const content = h('div');
    const tabs = h('div', { class: 'tabs', role: 'tablist' });
    const show = (name) => {
      [...tabs.children].forEach((t) => t.setAttribute('aria-selected', String(t.dataset.name === name)));
      content.replaceChildren(...panes[name]());
    };
    for (const [name, build] of Object.entries(panes)) {
      tabs.append(h('button', { class: 'tab', role: 'tab', type: 'button', 'data-name': name, disabled: !build, onclick: () => show(name) }, name));
    }
    openModal([h('span', { class: 'code' }, s.id), ' ', s.name], [badge(MOCK[s.mock]), badge(CODE[s.code])], [tabs, content]);
    show('Tổng quan');
  }

  function openStep(st) {
    openModal(`Bước ${st.n} · ${st.title}`, [badge(STEP[st.status])], [
      h('h3', {}, 'Vì sao đứng ở đây'), h('p', {}, st.why),
      h('h3', {}, 'Việc cần làm'), h('p', {}, st.task),
      h('h3', {}, 'Các màn'), h('div', {}, st.screens.map((id) => screenRow(SCREENS[id]))),
    ]);
  }

  function openWeek(w) {
    const list = (items) => (items.length ? h('ul', { class: 'list' }, items.map((t) => h('li', {}, t))) : h('p', { class: 'muted' }, 'Chưa có.'));
    openModal(`Tuần ${w.n} · ${w.title}`, [badge(STEP[w.status])], [
      h('h3', {}, 'Đã làm'), list(w.done),
      h('h3', {}, 'Còn lại'), list(w.left),
      w.docs && [h('h3', {}, 'Tài liệu'), h('div', { class: 'screen-links' }, docLinks(w.docs))],
    ]);
  }

  /* ---------- Khởi động ---------- */
  document.documentElement.dataset.theme = localStorage.getItem(THEME_KEY) ?? 'light';
  $('theme').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem(THEME_KEY, next);
  });
  $('base').value = base();
  $('base').addEventListener('change', (e) => localStorage.setItem(BASE_KEY, e.target.value || DEFAULT_BASE));
  $('search').addEventListener('input', (e) => { state.query = e.target.value; renderTree(); });
  $('mvp-only').addEventListener('change', (e) => { state.mvpOnly = e.target.checked; renderTree(); });
  $('expand').addEventListener('click', () => renderTree(true));
  $('m-close').addEventListener('click', () => $('modal').close());
  $('modal').addEventListener('click', (e) => { if (e.target === $('modal')) $('modal').close(); });
  $('views').addEventListener('click', (e) => {
    const tab = e.target.closest('[data-view]');
    if (!tab) return;
    state.view = tab.dataset.view;
    [...$('views').children].forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
    renderTree();
  });

  renderStats();
  renderTree();
})();
