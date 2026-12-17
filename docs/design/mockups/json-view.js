function jsonLines(source, folded) {
  const view = document.createDocumentFragment()
  const lines = source.split('\n')
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    let text = line
    const array = /^(\s*)"options": \[$/.exec(line)
    if (folded && array) {
      do { index++ } while (!lines[index].startsWith(array[1] + ']'))
      text += '…' + lines[index].trimStart()
    }
    const row = el('span', '', 'jsonLine')
    for (const match of text.matchAll(/"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?|true|false|null|\s+|./gsu)) {
      const token = match[0]
      row.append(el('span', token, jsonKind(token, text[match.index + token.length])))
    }
    view.append(row, '\n')
  }
  return view
}

function jsonKind(token, next) {
  if (token.startsWith('"')) { return next === ':' ? 'jsonKey' : 'jsonString' }
  if (/^[-\d]/.test(token)) { return 'jsonNumber' }
  if (/^[tfn]/.test(token)) { return 'jsonLiteral' }
  return 'jsonMark'
}

async function copyJson(dialog, source) {
  try {
    await navigator.clipboard.writeText(source)
    return true
  } catch {
    const area = el('textarea')
    area.value = source
    area.readOnly = true
    area.className = 'copySource'
    dialog.append(area)
    try {
      area.focus()
      area.select()
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      area.remove()
    }
  }
}

function showJson(data, name, badge) {
  const source = JSON.stringify(data, null, 2)
  const dialog = el('dialog', '', 'jsonView')
  const title = el('strong', 'Cấu hình JSON · ' + name)
  title.id = 'jsonTitle'
  dialog.setAttribute('aria-labelledby', title.id)
  const head = el('div', '', 'line')
  head.append(title)
  if (badge) { head.append(el('small', badge, 'jsonBadge')) }
  const code = el('pre')
  code.tabIndex = 0
  code.append(jsonLines(source, false))
  let folded = false
  const fold = btn('Thu gọn', () => {
    folded = !folded
    code.replaceChildren(jsonLines(source, folded))
    fold.textContent = folded ? 'Mở rộng' : 'Thu gọn'
  })
  fold.disabled = !/"options": \[\n/.test(source)
  const status = el('small')
  status.role = 'status'
  const copy = btn('Sao chép', async () => {
    copy.disabled = true
    status.textContent = await copyJson(dialog, source) ? 'Đã sao chép' : 'Không thể sao chép'
    copy.disabled = false
    if (dialog.open) { copy.focus() }
  }, 'primary')
  const bar = el('div', '', 'line')
  bar.append(fold, status, copy, btn('Đóng', () => dialog.close()))
  dialog.append(head, code, bar)
  const help = document.querySelector('#layoutHelp')
  if (help) { dialog.append(help.content.cloneNode(true)) }
  dialog.onclick = event => {
    if (event.target !== dialog) { return }
    const r = dialog.getBoundingClientRect()
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) { dialog.close() }
  }
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}
