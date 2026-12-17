const hueNames=['Đỏ','Cam','Vàng','Xanh nõn chuối','Xanh lá','Xanh ngọc','Xanh lơ','Xanh dương','Xanh lam','Tím','Hồng tím','Hồng']
const neutralNames=['Đen','Than','Chì','Xám đậm','Xám đá','Xám khói','Xám','Bạc','Tro','Xám nhạt','Trắng sương','Trắng']
function normalizeHex(raw){
 if(typeof raw!=='string')return null
 const hex=raw.trim().toLowerCase()
 if(!/^#(?:[a-f0-9]{3}|[a-f0-9]{6})$/.test(hex))return null
 return hex.length===4?hex.replace(/[a-f0-9]/g,c=>c+c):hex
}
function hsvHex(h,s,v){
 const channel=n=>{
 const k=(n+h/60)%6
 const value=v*(1-s*Math.max(0,Math.min(k,4-k,1)))
 return Math.round(value*255).toString(16).padStart(2,'0')
 }
 return '#'+[5,3,1].map(channel).join('')
}
function describeHex(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255)
 const v=Math.max(r,g,b),min=Math.min(r,g,b),d=v-min,s=v?d/v:0
 let h=0
 if(d&&v===r)h=(g-b)/d
 else if(d&&v===g)h=2+(b-r)/d
 else if(d)h=4+(r-g)/d
 h=(h*60+360)%360
 const light=(v+min)/2
 let name=hueNames[Math.round(h/30)%12]
 if(light>.68)name+=' nhạt'
 if(light<.35)name+=' đậm'
 let tone=h<75||h>=315?'Ấm':'Lạnh'
 if(s<.1||v<.08){tone='Trung tính';name=neutralNames[Math.round(light*11)]}
 const linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4
 const luminance=.2126*linear(r)+.7152*linear(g)+.0722*linear(b)
 const dark=luminance+.05>Math.sqrt(.0525)
 return {h,s,v,name,tone,dark}
}
const shades=[.93,.84,.74,.62,.5,.4,.3,.2].flatMap(l=>{
 const v=l+.8*Math.min(l,1-l)
 return hueNames.map((_,i)=>hsvHex(i*30,2*(1-l/v),v))
})
const neutrals=neutralNames.map((_,i)=>hsvHex(0,0,i/11))
function paintSamples(){
 return [...shades.slice(12,24),...shades.slice(72,84),...neutrals.filter((_,i)=>i%2===1)]
 .map((hex,i)=>[describeHex(hex).name,0,(i*7+4)%13,hex])
}
function paintChip(node,hex){
 node.style.backgroundColor=hex
 node.style.setProperty('--ink',describeHex(hex).dark?neutrals[0]:neutrals.at(-1))
 node.classList.add('paint')
}
function colorButton(hex,action,name=describeHex(hex).name){
 const b=btn('',action,'dot')
 paintChip(b,hex)
 b.dataset.hex=hex
 b.title=name+' · '+hex
 b.setAttribute('aria-label',name)
 return b
}
function colorStore(key,values){
 try{
 if(values){localStorage.setItem(key,JSON.stringify(values));return values}
 const saved=JSON.parse(localStorage.getItem(key))
 if(Array.isArray(saved))return [...new Set(saved.map(normalizeHex).filter(Boolean))]
 }catch(error){console.warn('Không truy cập được bảng màu',error.name)}
 return []
}
function showOptionJson(data,name,badge){
 showJson(data,name,badge)
 document.querySelector('.jsonView pre').before(el('small','option.swatch = #rrggbb · option.name là tên màu (tuỳ chọn, mặc định dùng label).','muted'))
}
function colorPopup(anchor,title){
 const dialog=el('dialog','','colorPopup')
 dialog.setAttribute('aria-label',title)
 document.body.append(dialog)
 dialog.onclose=()=>{dialog.remove();anchor.focus({preventScroll:true})}
 dialog.onclick=e=>{
 if(e.target!==dialog)return
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
 }
 dialog.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();dialog.close()}}
 return dialog
}
function openColors(dialog,anchor){
 dialog.showModal()
 const rect=anchor.getBoundingClientRect()
 const left=Math.min(innerWidth-dialog.offsetWidth,rect.right)
 dialog.style.setProperty('--left',Math.max(0,left)+'px')
}
function colorCell(o,preview,commit){
 const anchor=btn('',()=>{
 const old=o.swatch
 const dialog=colorPopup(anchor,'Chọn màu')
 let applied=false
 const live=hex=>{o.swatch=hex;paint();preview()}
 const apply=hex=>{applied=true;o.swatch=hex;paint();commit();dialog.close()}
 dialog.addEventListener('close',()=>{
 if(applied)return
 if(old===undefined)delete o.swatch
 else o.swatch=old
 paint();preview()
 })
 buildPicker(dialog,tint(o),live,apply)
 openColors(dialog,anchor)
 },'colorCell')
 function paint(){
 const hex=tint(o)
 anchor.textContent=hex
 anchor.setAttribute('aria-label','Chọn màu '+o.label+' · '+hex)
 paintChip(anchor,hex)
 }
 anchor.setAttribute('aria-haspopup','dialog')
 paint()
 return anchor
}
function freePicker(hex,update){
 const area=el('div','','freeColor'),square=el('div','','sv'),cursor=el('span')
 const hue=input('range','Sắc độ')
 hue.max=359
 let state=describeHex(hex)
 function draw(){
 const {h,s,v}=state
 square.style.setProperty('--hue',hsvHex(h,1,1))
 cursor.style.left=s*100+'%'
 cursor.style.top=(1-v)*100+'%'
 hue.value=h
 square.setAttribute('aria-valuenow',Math.round(s*100))
 square.setAttribute('aria-valuetext','Độ bão hòa '+Math.round(s*100)+'%, độ sáng '+Math.round(v*100)+'%')
 }
 const clamp=n=>Math.max(0,Math.min(1,n))
 function set(h,s,v){
 state={h,s:clamp(s),v:clamp(v)}
 draw();update(hsvHex(h,state.s,state.v))
 }
 function move(e){
 const r=square.getBoundingClientRect()
 set(state.h,(e.clientX-r.left)/r.width,1-(e.clientY-r.top)/r.height)
 }
 square.style.setProperty("--black",neutrals[0]);square.style.setProperty("--white",neutrals.at(-1))
 square.tabIndex=0
 square.setAttribute('role','slider')
 square.setAttribute('aria-label','Độ bão hòa (trái, phải) và độ sáng (lên, xuống)')
 square.onpointerdown=e=>{square.setPointerCapture(e.pointerId);move(e)}
 square.onpointermove=e=>{if(square.hasPointerCapture(e.pointerId))move(e)}
 square.onkeydown=e=>{
 const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
 if(!delta)return
 e.preventDefault()
 const step=e.shiftKey ? .1 : .01
 set(state.h,state.s+delta[0]*step,state.v+delta[1]*step)
 }
 hue.oninput=()=>set(Number(hue.value),state.s,state.v)
 hue.style.setProperty('--spectrum',Array.from({length:7},(_,i)=>hsvHex(i*60,1,1)).join(','))
 square.append(cursor);area.append(square,hue);draw()
 return {area,sync:value=>{state=describeHex(value);draw()}}
}
function buildPicker(dialog,old,live,apply){
 let current=old
 const grid=el('div','','colorGrid'),hint=el('small'),code=input('text','Mã màu HEX')
 const row=el('div','','line'),badge=el('small','','contrast'),before=el('span','Cũ','contrast')
 const free=freePicker(old,value=>choose(value,true))
 const recent=colorStore('sf-recent-colors').slice(0,8)
 const save=btn('Áp dụng',()=>{
 colorStore('sf-recent-colors',[current,...recent.filter(c=>c!==current)].slice(0,8))
 apply(current)
 },'primary')
 const brand=brandRow(()=>current,choose)
 function render(){
 hint.textContent=describeHex(current).name
 badge.textContent=describeHex(current).dark?'Chữ đen dễ đọc':'Chữ trắng dễ đọc'
 paintChip(badge,current)
 for(const b of dialog.querySelectorAll('[data-hex]')){
 const on=b.dataset.hex===current
 b.setAttribute('aria-pressed',on);b.textContent=on?'✓':''
 }
 brand.add.disabled=save.disabled||brand.has(current)
 }
 function choose(value,drag=false,typing=false){
 current=value;save.disabled=false;code.setAttribute('aria-invalid',false)
 if(!typing)code.value=value
 if(!drag)free.sync(value)
 render();live(value)
 }
 code.size=8;code.value=old
 code.oninput=()=>{
 const value=normalizeHex(code.value)
 if(value)choose(value,false,true)
 else{code.setAttribute('aria-invalid',true);save.disabled=true;brand.add.disabled=true;hint.textContent='Nhập #RGB hoặc #RRGGBB'}
 }
 code.onblur=()=>{if(!save.disabled)code.value=current}
 paintChip(before,old)
 row.append(code,before,el('span','→'),badge,hint)
 for(const hex of [...shades,...neutrals])grid.append(colorButton(hex,()=>choose(hex)))
 const history=el('div','','colorRow')
 for(const hex of recent)history.append(colorButton(hex,()=>choose(hex)))
 if(!recent.length)history.append(el('small','Chưa có màu','muted'))
 const actions=el('div','','line')
 actions.append(btn('Huỷ',()=>dialog.close()),save)
 dialog.append(el('strong','Chọn màu'),grid,free.area,row,el('b','Màu gần đây'),history,brand.row,actions)
 render()
}
function brandRow(value,choose){
 const key='sf-shop-colors',row=el('div'),list=el('div','','colorRow')
 let values=colorStore(key)
 const add=btn('＋ Thêm màu',()=>draw([...values,value()]))
 function draw(next){
 if(next)colorStore(key,next)
 values=next??values
 list.replaceChildren()
 for(const hex of values){
 const pair=el('span'),remove=btn('×',()=>draw(values.filter(c=>c!==hex)))
 remove.setAttribute('aria-label','Xoá màu '+hex)
 const b=colorButton(hex,()=>choose(hex))
 b.setAttribute('aria-pressed',hex===value())
 if(hex===value())b.textContent='✓'
 pair.append(b,remove);list.append(pair)
 }
 add.disabled=values.includes(value())||Boolean(row.closest('dialog')?.querySelector('[aria-invalid=true]'))
 }
 const header=el('div','','line')
 header.append(el('b','Màu của quán'),add);row.append(header,list);draw()
 return {row,add,has:hex=>values.includes(hex)}
}
function renderPalette({g,v,box,refresh}){
 const host=el('div','','paletteHost'),panel=el('section','','tonePanel')
 const grid=el('div','','toneGrid'),tabs=el('div','','colorRow'),search=input('search','Tìm màu theo tên')
 const status=el('small'),detail=el('small','','muted')
 const trigger=btn('',()=>{
 const dialog=colorPopup(trigger,g.name)
 dialog.append(panel,btn('Đóng',()=>dialog.close()))
 dialog.addEventListener('close',()=>host.append(panel))
 openColors(dialog,trigger)
 search.focus()
 },'toneTrigger')
 trigger.setAttribute('aria-haspopup','dialog')
 const name=o=>typeof o.name==='string'&&o.name.trim()?o.name:o.label
 const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
 let tone='Tất cả'
 function sync(){
 const chosen=g.options.filter(o=>count(v,o))
 status.textContent=chosen.map(o=>caption(g,{...o,label:name(o)})).join(', ')
 trigger.textContent=g.name+': '+(chosen.map(name).join(', ')||'Chọn màu')+' ▾'
 for(const b of tabs.children)b.setAttribute('aria-pressed',b.textContent===tone)
 }
 function tile(o){
 const title=caption(g,{...o,label:name(o)})
 const b=colorButton(tint(o),()=>{
 const on=count(v,o)>0
 if(!single(g)&&!on&&total(v)>=g.max){detail.textContent='Đã chọn tối đa '+g.max+' màu';return}
 if(single(g))v.counts.clear()
 v.counts.set(o.id,on?0:1)
 draw();refresh()
 grid.querySelectorAll('button')[visibleItems().indexOf(o)]?.focus({preventScroll:true})
 if(single(g)&&!on)panel.closest('.colorPopup')?.close()
 },title)
 b.onmouseenter=b.onfocus=()=>{detail.textContent=title}
 b.onmouseleave=b.onblur=()=>{detail.textContent=''}
 b.setAttribute('aria-disabled',o.stock===0)
 if(o.stock===0)b.onclick=null
 b.setAttribute('aria-pressed',count(v,o)>0)
 if(count(v,o))b.textContent='✓'
 return b
 }
 function visibleItems(){
 return g.options.filter(o=>(tone==='Tất cả'||describeHex(tint(o)).tone===tone)&&fold(name(o)).includes(fold(search.value.trim())))
 }
 function draw(){
 const matches=visibleItems()
 grid.replaceChildren(...matches.map(tile))
 if(!matches.length)grid.append(el('small','Không tìm thấy màu'))
 detail.textContent='';sync()
 }
 for(const label of ['Tất cả','Ấm','Lạnh','Trung tính'])tabs.append(btn(label,()=>{tone=label;draw()}))
 search.placeholder='Tìm màu theo tên';search.oninput=draw
 panel.append(search,tabs,grid,detail,status)
 host.append(trigger,panel);box.append(host);draw()
 function resize(width){
 const span=innerWidth<600?(g.layout?.spanSm??12):g.layout?.span
 host.classList.toggle('compact',span<6||width<480)
 }
 resize(innerWidth)
 if(window.ResizeObserver)new ResizeObserver(([entry])=>resize(entry.contentRect.width)).observe(host)
}
