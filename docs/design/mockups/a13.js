const $=selector=>document.querySelector(selector)
let tab=0;const touched=new WeakSet();const hiddenOptions=new WeakMap()
const templates=samples().flatMap(p=>p.optionGroups)
const names=['Kích cỡ','Màu','Món thêm','Thời lượng','Nhân viên','Ghi chú','Trống']
$('#add').add(new Option('＋ Thêm nhóm',''))
for(const name of names)$('#add').add(new Option(name,name))
let selected=product.optionGroups[0]
const dirty=new Set()
let editingLimit=false
function showProducts(){
 $('nav').replaceChildren()
 for(const p of products){
 if(!p.name.toLowerCase().includes($('#search').value.toLowerCase()))continue
 const b=btn(p.name,()=>{product=p;selected=p.optionGroups[0];draw()})
 b.setAttribute('aria-pressed',p===product)
 b.append(el('small',money(p.price),'muted'))
 $('nav').append(b)
 }
 if(!$('nav').childElementCount)$('nav').textContent='Không tìm thấy sản phẩm.'
}
function issue(p){
 if(p.optionGroups.length>20)return 'Tối đa 20 nhóm.'
 if(active(p).filter(g=>g.type===weight).length>1)return 'Chỉ bật một nhóm khối lượng.'
 for(const g of p.optionGroups)if(problem(g))return problem(g)
 return ''
}
function update(){
 const error=issue(product)
 $('#saved').textContent=dirty.has(product)?'● Chưa lưu':'Đã lưu'
 $('#save').disabled=Boolean(error)
 const current=!editingLimit&&touched.has(selected)?problem(selected):''
 for(const node of document.querySelectorAll('#editor [aria-describedby="issue"]')){
 node.setAttribute('aria-invalid',Boolean(current)&&(!node.value||!node.validity.valid||selected.max<selected.min||single(selected)&&selected.max!==1))
 }
 if($('#issue'))$('#issue').textContent=current
 if(error&&!current&&dirty.has(product)){
 const invalid=product.optionGroups.find(g=>problem(g))
 if(invalid!==selected)$('#saved').textContent=invalid?invalid.name+' · '+error:error
 }
 syncDraft()
}
function change(full=true){
 for(const g of product.optionGroups){
 if(!g.when)continue
 const source=product.optionGroups.find(x=>x.id===g.when.groupId)
 if(!source?.options.some(o=>o.id===g.when.optionId))delete g.when
 }
 normalizeLayout(product)
 dirty.add(product)
 if(full)draw()
 else{
 list();update()
 }
}
function insert(source,index){
 const g=JSON.parse(JSON.stringify(source))
 g.id=uid()
 for(const o of g.options)o.id=uid()
 product.optionGroups.splice(index,0,g)
 selected=g;tab=0;$('#add').value='';change()
}
function field(obj,prop,title,type='text'){
 const n=input(type,title)
 n.value=obj[prop]??''
 if(type==='checkbox')n.checked=prop==='showName'?obj[prop]!==false:Boolean(obj[prop])
 if(type==='number')n.min=0
 const limit=obj===selected&&['min','max'].includes(prop)
 if(limit){
 n.min=prop==='max'?1:0
 n.setAttribute('aria-describedby','issue')
 }
 n.onblur=()=>{
 if(!limit)return
 editingLimit=false
 touched.add(obj)
 update()
 }
 n.oninput=()=>{
 let value=n.value
 if(type==='checkbox')value=n.checked
 if(type==='number')value=value===''&&prop==='stock'?undefined:n.valueAsNumber
 editingLimit=limit
 if(!limit)touched.add(selected)
 obj[prop]=value
 if(obj===selected&&prop==='min'&&natural(value)){
 obj.required=value>0
 $('[aria-label="Bắt buộc"]').checked=obj.required
 }
 if(prop==='required')obj.min=value?Math.max(1,obj.min):0
 if(prop==='default'&&value&&single(selected))for(const other of selected.options)if(other!==obj)other.default=false
 change(type==='checkbox')
 }
 if(limit)n.onchange=()=>{
 if(!Object.is(obj[prop],n.valueAsNumber))n.oninput()
 editingLimit=false
 touched.add(obj)
 update()
 }
 return n
}
function labelled(title,node){
 const label=el('label',title)
 if(node.type==='checkbox')node.setAttribute('role','switch')
 label.append(node)
 return label
}
function handle(array,item){
 const b=btn('⠿',null,'handle')
 b.setAttribute('aria-label','Đổi thứ tự '+(item.name??item.label))
 function move(index){
 const from=array.indexOf(item)
 if(index<0||index>=array.length||index===from)return
 array.splice(from,1);array.splice(index,0,item)
 if(array===product.optionGroups){
 let index=0
 const entries=new Map(product.formLayout.map(item=>[item.ref,item]))
 product.formLayout=product.formLayout.map(item=>groupOf(product,item)?entries.get(groupRef(array[index++])):item)
 }
 change()
 document.querySelectorAll(array===product.optionGroups?'#groups .handle':'table .handle')[index]?.focus()
 }
 b.onkeydown=e=>{
 if(!['ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault();move(array.indexOf(item)+(e.key==='ArrowUp'?-1:1))
 }
 b.onpointerdown=e=>{
 const row=b.closest('tr,.group')
 const rows=[...row.parentElement.children].filter(r=>r.querySelector('.handle'))
 b.setPointerCapture(e.pointerId)
 let target
 b.onpointermove=event=>{
 target?.classList.remove('target')
 target=rows.find(r=>{const rect=r.getBoundingClientRect();return event.clientY>=rect.top&&event.clientY<=rect.bottom})
 target?.classList.add('target')
 }
 b.onlostpointercapture=()=>{target?.classList.remove('target');b.onpointermove=null}
 b.onpointerup=()=>move(rows.indexOf(target))
 }
 return b
}
function list(){
 const box=$('#groups'),groups=product.optionGroups
 box.replaceChildren()
 groups.forEach((g,i)=>{
 const row=el('div','','group')
 const b=btn('',()=>{selected=g;focused=groupRef(g);draw()})
 b.setAttribute('aria-pressed',g===selected)
 b.append(el('span',(i+1)+'. '+g.name),el('small','▦ '+labels[g.control]))
 if(g.enabled===false)b.append(el('small','Đã tắt'))
 else if(g.required)b.append(el('small','• Bắt buộc'))
 const menu=el('div','','menu')
 menu.hidden=true
 const more=btn('⋯',()=>{menu.hidden=!menu.hidden})
 more.setAttribute('aria-label','Thao tác '+g.name)
 menu.append(btn('Nhân đôi',()=>insert(g,i+1)),btn(g.enabled===false?'Bật':'Tắt',()=>{g.enabled=g.enabled===false;change()}),
 btn('Xoá',()=>{
 groups.splice(i,1)
 for(const other of groups)if(other.when?.groupId===g.id)delete other.when
 if(g===selected)selected=groups[i]??groups.at(-1)
 change()
 },'delete'))
 row.append(handle(groups,g),b,more,menu)
 row.onfocusout=e=>{if(!row.contains(e.relatedTarget))menu.hidden=true}
 box.append(row)
 })
}
function basic(g){
 const panel=el('div','','fields basic')
 panel.append(labelled('Tên nhóm',field(g,'name','Tên nhóm')),
 labelled('Kiểu dữ liệu',select(types,g.type,type=>{
 const example=templates.find(t=>t.type===type)
 const original=g.options
 const copy=JSON.parse(JSON.stringify(example))
 for(const o of copy.options)o.id=uid()
 if(hasItems(copy.control)&&!['text','toggle','datetime'].includes(type)&&original.length){
 copy.options=original
 if(single(copy))copy.options.filter(o=>o.default).slice(1).forEach(o=>{o.default=false})
 }else if(!['toggle','info'].includes(type))copy.options=[]
 hiddenOptions.delete(g)
 touched.add(g)
 Object.assign(g,{type,control:copy.control,options:copy.options,config:copy.config,min:copy.min,max:copy.max,required:copy.required})
 change()
 },'Kiểu dữ liệu')))
 if(g.type!=='info')panel.append(labelled('Bắt buộc',field(g,'required','Bắt buộc','checkbox')))
 panel.append(labelled('Hiện tên ở điểm bán',field(g,'showName','Hiện tên ở điểm bán','checkbox')))
 if(g.type!=='info')panel.append(labelled('Tối thiểu',field(g,'min','Tối thiểu','number')),labelled('Tối đa',field(g,'max','Tối đa','number')))
 return panel
}
function choose(g,id){
 if(id===g.control)return
 if(!hasItems(id)){if(g.options.length)hiddenOptions.set(g,g.options);g.options=[]}
 else if(!g.options.length)g.options=hiddenOptions.get(g)??[]
 g.control=id;g.config=configFor(id,g.config)
 const top=$('.tiles').scrollTop
 touched.add(g);change()
 $('.tiles').scrollTop=top
}
function tiles(g){
 const panel=el('div'),grid=el('div','','tiles')
 panel.append(spanTools(product.formLayout.find(item=>item.ref===groupRef(g))),el('h3','Kiểu hiển thị · '+types[g.type]),el('small','Vì sao không có? Chỉ hiện các kiểu phù hợp với dữ liệu của nhóm.','muted'),grid)
 for(const id of matrix[g.type]){
 const tile=el('section','','tile')
 const b=btn((id===g.control?'✓ ':'')+labels[id],()=>choose(g,id))
 b.setAttribute('aria-pressed',id===g.control)
 const example=registry[id].thumbnail(g.type)
 tile.append(b,example)
 grid.append(tile)
 }
 const settings=el('div','','line fields')
 for(const key of registry[g.control].keys){
 const [title,value]=fields[key]
 const kind={boolean:'checkbox',number:'number',string:'text'}[typeof value]
 if(key==='shape'){
 settings.append(labelled(title,select({round:'Tròn',square:'Vuông bo',card:'Thẻ'},g.config.shape,v=>{g.config.shape=v;change(false)},title)))
 continue
 }
 settings.append(labelled(title,field(g.config,key,title,kind)))
 }
 panel.append(el('h4','Thiết lập · '+labels[g.control]),settings)
 return panel
}
function table(g){
 if(!hasItems(g.control))return el('p','Kiểu hiển thị này không dùng danh sách lựa chọn.','muted')
 const area=el('div','','tableArea'),t=el('table'),head=t.insertRow()
 const columns=[['label','Nhãn']]
 if(g.control==='description')columns.push(['description','Mô tả'])
 if(g.type!=='text')columns.push(['priceDelta','Giá cộng','number'])
 if(['palette','swatch','pictures','photos','cards'].includes(g.control))columns.push(['swatch','Màu'])
 if(g.type!=='text')columns.push(['stock','Tồn kho','number'])
 columns.push(['default','Mặc định','checkbox'])
 head.append(el('th'))
 for(const [,title] of columns)head.append(el('th',title))
 head.append(el('th','Xoá'))
 for(const o of g.options){
 const row=t.insertRow()
 row.insertCell().append(handle(g.options,o))
 for(const [key,title,type] of columns){
 const node=key==='swatch'?colorCell(o,syncDraft,()=>change(false)):field(o,key,title,type)
 row.insertCell().append(node)
 }
 row.insertCell().append(btn('×',()=>{g.options.splice(g.options.indexOf(o),1);touched.add(g);change()},'delete'))
 }
 const bulk=input('textarea','Dán nhiều lựa chọn')
 bulk.placeholder='Dán mỗi lựa chọn trên một dòng'
 function add(label){g.options.push({id:uid(),label,priceDelta:0})}
 area.append(t,btn('＋ Thêm dòng',()=>{add('');change()}),bulk,btn('Thêm các dòng',()=>{
 bulk.value.split('\n').map(s=>s.trim()).filter(Boolean).forEach(add);change()
 }))
 return area
}
function conditions(g){
 const panel=el('div','','fields line')
 function depends(other,seen=new Set()){
 if(!other)return false
 if(other===g||seen.has(other))return true
 seen.add(other)
 return depends(product.optionGroups.find(x=>x.id===other.when?.groupId),seen)
 }
 const sources=product.optionGroups.filter(x=>!depends(x)&&x.type!=='text'&&x.options.length)
 const source=sources.find(x=>x.id===g.when?.groupId)
 panel.append(labelled('Chỉ hiện khi',select({'':'Luôn hiện',...Object.fromEntries(sources.map(x=>[x.id,x.name]))},source?.id??'',id=>{
 g.when=id?{groupId:id,optionId:sources.find(x=>x.id===id).options[0].id}:undefined
 change()
 },'Nhóm điều kiện')))
 if(source)panel.append(labelled('Có lựa chọn',select(Object.fromEntries(source.options.map(o=>[o.id,o.label])),g.when.optionId,id=>{g.when.optionId=id;change()},'Giá trị')))
 return panel
}
function editor(g){
 editingLimit=false
 const box=$('#editor'),tabs=el('div','','line tabs')
 box.replaceChildren()
 if(!g)tab=4
 ;['Cơ bản','Giao diện','Lựa chọn','Điều kiện','Bố cục'].forEach((title,i)=>{
 if(!g&&i!==4)return
 const b=btn(title,()=>{tab=i;editor(g);update()})
 b.setAttribute('aria-pressed',tab===i);tabs.append(b)
 })
 const error=el('small','','error');error.id='issue';error.role='status'
 box.append(tabs,[basic,tiles,table,conditions,layoutPanel][tab](g),error)
}
function draw(){
 showProducts()
 $('#name').textContent=product.name
 $('#inherit').textContent='Kế thừa từ loại mặt hàng · A10'
 $('#open').href='p04-item-dialog.html?product='+product.id
 list();editor(selected);update()
}
$('#search').oninput=showProducts
$('#add').onchange=e=>{
 const name=e.target.value
 if(!name)return
 insert(templates.find(g=>g.name===name)??group('Nhóm mới','choice','radio',[]),product.optionGroups.length)
 $('#editor').scrollIntoView?.({block:'nearest'})
}
$('#save').onclick=()=>{
 try{
 const saved=load()
 localStorage.setItem(key,JSON.stringify(products.map(p=>p===product?p:saved.find(s=>s.id===p.id))))
 dirty.delete(product);update()
 }catch(error){$('#saved').textContent='Không lưu được trên trình duyệt này.'}
}
$('#reset').onclick=()=>{
 if(!confirm('Khôi phục tất cả sản phẩm và bỏ mọi chỉnh sửa?'))return
 try{localStorage.removeItem(key);location.reload()}catch(error){$('#saved').textContent='Không thể khôi phục dữ liệu.'}
}
$('#json').onclick=()=>{
 showOptionJson(product,product.name,dirty.has(product)?'Bản nháp':'Đã lưu')
}
const spanChoices=[3,4,6,8,12]
let mode='span',focused
function spanTools(item){
 const panel=el('div','','line tabs'),g=groupOf(product,item)
 const min=g?registry[g.control].minSpan:1
 panel.append(el('b','Độ rộng · '+(g?.name??builtins[item.ref])))
 for(const [key,name] of [['span','Rộng'],['spanSm','Điện thoại']]){
 const b=btn(name,()=>{mode=key;editor(selected)})
 b.setAttribute('aria-pressed',mode===key);panel.append(b)
 }
 for(const n of spanChoices){
 const b=btn(n+'/12',()=>{item[mode]=n;change()})
 b.disabled=n<min;b.setAttribute('aria-pressed',item[mode]===n)
 panel.append(b)
 }
 const width=input('number','Số cột chiếm dụng')
 Object.assign(width,{min,max:12,value:item[mode]})
 width.onchange=()=>{item[mode]=spanOf(width.valueAsNumber,min);change()}
 const row=input('checkbox','Hàng mới')
 row.checked=item.newRow
 row.onchange=()=>{item.newRow=row.checked;change()}
 panel.append(width,labelled('Hàng mới',row),el('small','Tối thiểu '+min+'/12 · Tự tăng nếu chọn ít hơn.','muted'))
 return panel
}
function reorder(item,index){
 const items=product.formLayout
 if(index<0||index>=items.length||items.indexOf(item)===index)return
 items.splice(items.indexOf(item),1);items.splice(index,0,item)
 focused=item.ref;change()
 $('#canvas').children[index].firstChild.focus()
}
function blockFor(item,index,canvas){
 const g=groupOf(product,item),block=el('div','','block')
 const title=g?.name??builtins[item.ref]
 const icon=g?registry[g.control].icon:item.ref==='field:quantity'?'±':'✎'
 const label=btn(icon+' '+title,()=>{focused=item.ref;editor(selected)},'handle')
 label.title=title+' · '+(g?labels[g.control]:'Trường có sẵn')
 label.setAttribute('aria-pressed',focused===item.ref)
 label.onkeydown=e=>{
 if(!['ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault();reorder(item,index+(e.key==='ArrowUp'?-1:1))
 }
 label.onpointerdown=e=>{
 label.setPointerCapture(e.pointerId)
 let target
 label.onpointermove=event=>{
 target?.classList.remove('target')
 target=document.elementFromPoint(event.clientX,event.clientY)?.closest('#canvas .block')
 target?.classList.add('target')
 }
 label.onlostpointercapture=()=>{target?.classList.remove('target');label.onpointermove=null}
 label.onpointerup=()=>reorder(item,[...canvas.children].indexOf(target))
 }
 const edge=btn('⋮',()=>{focused=item.ref;editor(selected)},'resize')
 edge.setAttribute('aria-label','Đổi độ rộng '+title)
 block.append(label,el('small',item[mode]+'/12'),edge)
 place(block,item)
 edge.onpointerdown=e=>{
 edge.setPointerCapture(e.pointerId)
 const start=item[mode],unit=(canvas.clientWidth+parseFloat(getComputedStyle(canvas).columnGap))/12
 focused=item.ref
 edge.onpointermove=event=>{
 const next=spanOf(start+(event.clientX-e.clientX)/unit,g?registry[g.control].minSpan:1)
 if(next===item[mode])return
 item[mode]=next;place(block,item)
 block.querySelector('small').textContent=next+'/12'
 dirty.add(product);syncDraft()
 }
 edge.onlostpointercapture=()=>{edge.onpointermove=null;change()}
 }
 return block
}
function layoutPanel(){
 const panel=el('div'),canvas=el('div','','formGrid')
 canvas.id='canvas';canvas.classList.toggle('small',mode==='spanSm')
 const item=product.formLayout.find(x=>x.ref===focused)??product.formLayout[0]
 focused=item.ref
 product.formLayout.forEach((entry,i)=>canvas.append(blockFor(entry,i,canvas)))
 panel.append(spanTools(item),el('p','Kéo tên hoặc dùng ↑ ↓ để đổi thứ tự. Kéo mép phải để đổi độ rộng.','muted'),canvas)
 return panel
}
const frame=$('#preview'),pane=$('#pane'),device=$('#device')
function syncTheme(){
 if(frame.contentDocument?.documentElement)frame.contentDocument.documentElement.dataset.theme=document.documentElement.dataset.theme
}
frame.onload=()=>{
 syncTheme()
 frame.contentDocument?.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!event.defaultPrevented&&largePreview.open){largePreview.close()}
 })
}
$('#theme').addEventListener('click',syncTheme)
function draftUrl(){
 return 'p04-item-dialog.html?product='+encodeURIComponent(product.id)+'&embed=1&draft=1'
}
function updateTab(){
 $('#draftTab').href=draftUrl()+'&w='+width
}
function syncDraft(){
 try{localStorage.setItem(draftKey,JSON.stringify(product))}
 catch(error){$('#saved').textContent='Không ghi được bản nháp.';return}
 const src=draftUrl()
 updateTab()
 if(frame.getAttribute('src')!==src)frame.src=src
 else frame.contentWindow.postMessage({type:'sf-draft'},location.origin==='null'?'*':location.origin)
}
const presets=[[360,800,'Điện thoại'],[768,1024,'Máy tính bảng'],[1024,768,'POS'],[1280,720,'Rộng']]
const widthKey='sf-mock-width'
let width=360,height=800
function fitFrame(){
 const available=Math.max(1,pane.clientWidth-$('#edge').offsetWidth)
 const scale=$('#fit').checked?Math.min(1,available/width):1
 frame.style.width=width+'px'
 frame.style.height=pane.clientHeight/scale+'px'
 frame.style.transform='scale('+scale+')'
 device.style.width=width*scale+'px'
 $('#scale').textContent=width+' px · '+Math.round(scale*100)+'%'
}
function setWidth(value,other){
 width=Math.min(1280,Math.max(320,Math.round(value)))
 updateTab()
 if(largePreview.open){refreshSpans()}
 height=other??presets.find(p=>p[0]===width)?.[1]??height
 $('#pixels').value=width;$('#range').value=width
 for(const b of $('#devices').children)b.setAttribute('aria-pressed',Number(b.value)===width)
 fitFrame()
 try{localStorage.setItem(widthKey,String(width))}
 catch(error){$('#scale').textContent+=' · Không lưu được độ rộng'}
}
for(const [w,h,name] of presets){
 const b=btn(name+' '+w,()=>setWidth(w,h))
 b.value=w;$('#devices').append(b)
}
$('#rotate').onclick=()=>setWidth(height,width)
$('#fit').onchange=fitFrame
$('#range').oninput=e=>setWidth(e.target.valueAsNumber)
const snap=n=>Math.round(n/10)*10
$('#pixels').oninput=e=>{
 const n=e.target.valueAsNumber
 if(n>=320&&n<=1280&&n%10===0)setWidth(n)
}
$('#pixels').onchange=e=>{
 const n=e.target.valueAsNumber
 if(n!==width)setWidth(Number.isFinite(n)?snap(n):width)
}
$('#edge').onpointerdown=e=>{
 const start=width,edge=e.currentTarget
 edge.setPointerCapture(e.pointerId)
 edge.onpointermove=event=>setWidth(snap(start+event.clientX-e.clientX))
 edge.onlostpointercapture=()=>{edge.onpointermove=null}
}
const largePreview=$('#largePreview')
const previewSection=$('.preview')
const inlineTitle=$('#previewTitle').textContent
const smallLayout=600
function spanKey(){
 return width<smallLayout?'spanSm':'span'
}
function refreshSpans(){
 for(const button of $('#quickGroups').querySelectorAll('button')){
 const group=product.optionGroups.find(g=>g.id===button.dataset.group)
 button.setAttribute('aria-pressed',group.layout[spanKey()]===Number(button.value))
 }
}
function quickGroup(group){
 const row=el('div','','line')
 row.setAttribute('role','group')
 row.setAttribute('aria-label',group.name)
 row.append(el('strong',group.name))
 if(group.type!=='info'){
 const toggle=input('checkbox','Bắt buộc · '+group.name)
 toggle.checked=group.required
 toggle.onchange=()=>{
 group.required=toggle.checked
 group.min=toggle.checked?Math.max(1,group.min):0
 touched.add(group)
 change()
 }
 row.append(labelled('Bắt buộc',toggle))
 }
 const buttons=el('div','','line')
 for(const span of spanChoices){
 const button=btn(String(span),()=>{
 const item=product.formLayout.find(entry=>entry.ref===groupRef(group))
 item[spanKey()]=span
 change()
 refreshSpans()
 })
 button.value=span
 button.dataset.group=group.id
 button.disabled=span<registry[group.control].minSpan
 button.setAttribute('aria-label',span+' trên 12 cột')
 buttons.append(button)
 }
 row.append(buttons)
 return row
}
function placePreview(container,before=null){
 if(container.moveBefore){container.moveBefore(previewSection,before)}
 else{container.insertBefore(previewSection,before)}
}
$('#expand').onclick=()=>{
 $('#quickGroups').replaceChildren(...product.optionGroups.map(quickGroup))
 if(!product.optionGroups.length){$('#quickGroups').textContent='Chưa có nhóm.'}
 refreshSpans()
 $('#previewTitle').textContent='Xem trước · '+product.name
 placePreview(largePreview,largePreview.firstElementChild)
 largePreview.showModal()
 $('#closePreview').focus()
 fitFrame()
}
$('#deviceToggle').onclick=event=>{
 const toggle=event.currentTarget
 toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')!=='true')
 fitFrame()
}
$('#closePreview').onclick=()=>largePreview.close()
largePreview.onclick=event=>{
 if(event.target!==largePreview){return}
 const r=largePreview.getBoundingClientRect()
 if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom){
 largePreview.close()
 }
}
largePreview.onclose=()=>{
 placePreview($('.workspace'))
 $('#previewTitle').textContent=inlineTitle
 $('#deviceToggle').setAttribute('aria-expanded','false')
 fitFrame()
 $('#expand').focus()
}
if(window.ResizeObserver)new ResizeObserver(fitFrame).observe(pane)
window.addEventListener('resize',fitFrame)
try{width=Number(localStorage.getItem(widthKey))||width}
catch(error){console.warn('Không đọc được độ rộng',error.name)}
setWidth(width)
draw()
