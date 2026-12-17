// Mỗi dòng định nghĩa tên, tình huống sử dụng và các trường cấu hình.
const weight='number-with-unit', quantity='quantity-per-option', multi='multi-choice'
const types={choice:'Chọn một',[multi]:'Chọn nhiều',[quantity]:'Số lượng từng lựa chọn',[weight]:'Số kèm đơn vị',datetime:'Ngày giờ',resource:'Nhân viên / tài nguyên',text:'Văn bản',toggle:'Có / không',info:'Ghi chú tĩnh'}
const paletteEntry=['palette','Bảng màu','Tìm và lọc nhiều màu theo tông']
const fields={
 shape:['Kiểu ô','round'],showLabel:['Hiện tên',true],
 columns:['Số cột lựa chọn trong nhóm (1–4)',2],price:['Hiện giá',true],stock:['Hiện tồn kho',true],
 step:['Bước (g)',100],units:['Đơn vị (cách bằng dấu phẩy)','kg,g'],
 presets:['Mốc nhanh (g)','250,500,750,1000'],minutes:['Số phút mỗi khung',30],
 week:['Bắt đầu từ thứ hai',true],minuteStep:['Bước phút',15],days:['Số ngày',7],placeholder:['Gợi ý','Nhập nội dung…'],message:['Nội dung','Kiểm tra thông tin trước khi giao.'],
 prefix:['Lời mời chọn','Chọn…'],auto:['Cho phép tự phân',true]
}
const catalog={
 choice:[
 ['radio','Danh sách nút tròn','So sánh ít lựa chọn'],
 ['description','Danh sách mô tả','Cần giải thích từng phương án'],
 ['chips','Thẻ gọn','Tên ngắn và quen thuộc'],
 ['segmented','Nút phân đoạn','Các mức cùng một thuộc tính'],
 ['swatch','Ô màu','Đối chiếu màu thực tế','shape','showLabel'],paletteEntry,
 ['pictures','Thẻ ảnh','Phân biệt bằng hình ảnh','columns'],
 ['sizes','Lưới kích cỡ','Xem nhanh cỡ còn hàng','columns'],
 ['levels','Thanh mức rời rạc','Chọn theo các mốc đã sắp xếp'],
 ['dropdown','Hộp thả xuống','Danh sách dài','prefix'],
 ['pair','Cặp công tắc','Hai phương án đối lập']],
 [multi]:[
 ['checkbox','Danh sách ô đánh dấu','Chọn thêm nhiều món'],
 paletteEntry,['many','Thẻ chọn nhiều','Chọn nhanh theo từ khoá'],
 ['photos','Thẻ ảnh nhiều','Phối nhiều thành phần','columns'],
 ['switches','Danh sách công tắc','Bật từng dịch vụ độc lập'],
 ['quota','Ô giá và lượt còn lại','Có giới hạn số món thêm']],
 [quantity]:[
 ['rows','Hàng tăng giảm','Đếm riêng từng món'],
 ['cards','Thẻ ảnh tăng giảm','Nhìn ảnh khi đếm','columns'],
 ['counts','Thẻ đếm gọn','Đếm nhanh vài món'],
 ['matrix','Ma trận số lượng','Nhập cùng lúc nhiều cỡ','columns']],
 [weight]:[
 ['keypad','Bàn phím số','Nhập số cân chính xác','units'],
 ['slider','Thanh trượt','Ước lượng nhanh','units','step'],
 ['convert','Tăng giảm đổi đơn vị','Cân theo bước cố định','units','step'],
 ['fast','Mốc nhanh và nhập tay','Hay bán theo định lượng','units','presets'],
 ['ruler','Thước rời rạc','So sánh các vạch liền nhau','step']],
 datetime:[
 ['slots','Dải ngày và khung giờ','Đặt lịch trong tuần','days','minutes','columns'],
 ['calendar','Lịch tháng','Đặt trước nhiều ngày','week'],
 ['duration','Thẻ thời lượng','Giá thay đổi theo thời gian'],
 ['time','Hộp chọn giờ','Hẹn chính xác giờ','minuteStep'],
 ['interval','Khoảng từ – đến','Thuê theo khoảng giờ','minuteStep']],
 resource:[
 ['avatars','Thẻ đại diện','Nhận diện nhân viên','auto','columns'],
 ['faces','Thẻ đại diện nhỏ','Đội ngũ ít người','auto'],
 ['people','Hộp chọn kèm đại diện','Đội ngũ đông','auto','prefix']],
 text:[
 ['textarea','Ô nhiều dòng','Cần hướng dẫn chi tiết','placeholder'],
 ['short','Ô một dòng','Ghi tên ngắn','placeholder'],
 ['quick','Ghi chú nhanh','Lặp lại yêu cầu quen thuộc','placeholder'],
 ['allergy','Thẻ dị ứng','Cần cảnh báo thành phần','placeholder']],
 toggle:[['switch','Công tắc một dòng','Thêm một dịch vụ'],['check','Thẻ đánh dấu','Xác nhận phụ kiện']],
 info:[['notice','Hộp lưu ý','Nhắc nhân viên khi chuẩn bị','message']]
}
// Minimum useful widths in twelfths. Simple controls wrap from three columns.
const minimum={palette:6,calendar:6,keypad:6,interval:6,slots:6,cards:6,counts:4,rows:4,
 avatars:4,faces:4,people:4,time:4,convert:4,slider:4,levels:4,segmented:4}
const icons={choice:'◉',[multi]:'☑',[quantity]:'±',[weight]:'⚖',datetime:'◷',resource:'♙',text:'✎',toggle:'◐',info:'ⓘ'}
const matrix={},registry={},labels={}
const hasItems=c=>!['calendar','time','interval','textarea','short','notice',...catalog[weight].map(r=>r[0])].includes(c)
for(const [type,rows] of Object.entries(catalog)){
 matrix[type]=rows.map(([id])=>id)
 for(const [id,label,use,...keys] of rows){
 if(['chips','many','segmented','swatch','duration','faces','radio','checkbox'].includes(id))keys.push('columns')
 if(hasItems(id)&&type!=='text')keys.push('price','stock')
 labels[id]=label
 registry[id]={minSpan:minimum[id]??3,icon:icons[type],use,keys,render:ctx=>renderControl(ctx,id),thumbnail:type=>demo(id,type)}
 }
}
function configFor(id,config={}){
 return Object.fromEntries(registry[id].keys.map(k=>[k,config[k]??fields[k][1]]))
}
function renderControl(ctx,id){
 const {g,box}=ctx
 if(registry[id].keys.includes('columns'))box.classList.add('columns')
 box.style.setProperty('--cols',Math.min(4,Math.max(1,g.config.columns||2)))
 if(g.type===weight)return measure(ctx)
 if(g.type==='text')return notes(ctx)
 if(g.type==='info')return box.append(el('p','ⓘ '+g.config.message,'notice'))
 if(g.type===quantity)return quantities(ctx)
 if(['dropdown','people'].includes(id))return dropdown(ctx)
 if(g.type==='datetime'&&id!=='duration')return dates(ctx)
 if(id==='palette')return renderPalette(ctx)
 picks(ctx)
}
function tint(o){
 return normalizeHex(o.swatch)??colors.indigo
}
function avatar(o){
 return el('b',o?.label.split(' ').map(w=>w[0]).join('').slice(0,2)??'?', 'avatar')
}
function picture(o){
 const img=el('span','','picture')
 img.style.background=tint(o)
 return img
}
function caption(g,o){
 return o.label+(g.config.price&&o.priceDelta?' +'+money(o.priceDelta):'')+
 (o.stock===0?' · Hết hàng':g.config.stock&&o.stock!=null?' · còn '+o.stock:'')
}
function items(g){
 return g.type==='resource'&&g.config.auto?[{id:'auto',label:'Bất kỳ (tự phân)',priceDelta:0},...g.options]:g.options
}
function picks({g,v,box,refresh}){
 const id=g.control,list=el('div','',id)
 const options=items(g)
 const left=el('small','','muted')
 const range=input('range',g.name)
 range.min=0;range.max=Math.max(0,options.length-1)
 range.oninput=()=>{const o=options[range.value];if(o&&o.stock!==0)pick(o,false);else draw()}
 function pick(o,on){
 if(single(g))v.counts.clear()
 v.counts.set(o.id,on?0:1)
 draw();refresh()
 }
 function draw(){
 left.textContent='Còn '+Math.max(0,g.max-total(v))+' lượt'
 range.value=Math.max(0,options.findIndex(o=>count(v,o)))
 list.replaceChildren()
 for(const o of options){
 const on=count(v,o)>0
 const b=btn(caption(g,o),()=>{pick(o,on);list.children[options.indexOf(o)].focus({preventScroll:true})})
 b.disabled=o.stock===0
 b.setAttribute('aria-pressed',on)
 const mark=el('span',on?'✓':'',id==='radio'?'circle':'mark')
 if(id==='swatch'){
 list.dataset.shape=g.config.shape
 paintChip(mark,tint(o))
 b.title=caption(g,o)
 b.setAttribute('aria-label',b.title)
 if(g.config.showLabel===false)b.textContent=caption(g,o).slice(o.label.length).trim()
 }
 if(g.type==='resource'){
 const name=el('span',b.textContent,'staffName')
 name.title=name.textContent
 b.replaceChildren(avatar(o),name)
 }
 if(['photos','pictures'].includes(id))b.prepend(picture(o))
 if(id==='description')b.append(el('small',o.description,'muted'))
 b.prepend(mark)
 list.append(b)
 }
 }
 draw()
 if(id==='quota')box.append(left)
 if(id==='levels')box.append(range)
 box.append(list)
}
function dropdown({g,v,box,refresh}){
 const options=items(g),chosen=options.find(o=>count(v,o))
 const icon=avatar(chosen)
 const menu=select({'':g.config.prefix,...Object.fromEntries(options.map(o=>[o.id,caption(g,o)]))},chosen?.id??'',id=>{
 v.counts.clear()
 if(id)v.counts.set(id,1)
 icon.textContent=avatar(options.find(o=>o.id===id)).textContent
 refresh()
 },g.name)
 options.forEach((o,i)=>menu.options[i+1].disabled=o.stock===0)
 const row=el('div','','line')
 if(g.control==='people')row.append(icon)
 row.append(menu);box.append(row)
}
function quantities({g,v,box,refresh}){
 const grid=el('div','',g.control)
 for(const o of g.options){
 const row=el('div','','line')
 if(g.control==='cards')row.append(picture(o))
 row.append(el('span',caption(g,o)))
 function set(n){v.counts.set(o.id,n);refresh()}
 function draw(){
 const counter=step(count(v,o),n=>{set(n);counter.remove();draw()},0,o.label)
 counter.lastChild.disabled=count(v,o)>=(o.stock??Infinity)
 row.append(counter)
 }
 if(g.control==='matrix'){
 const field=input('number',o.label)
 field.min=0;field.value=count(v,o);field.disabled=o.stock===0
 field.oninput=()=>set(Number(field.value))
 row.append(field)
 }else draw()
 grid.append(row)
 }
 box.append(grid)
}
function measure({g,v,box,refresh}){
 const {step:delta=1,units:names='g',presets}=g.config
 const choices=names.split(',').map(s=>s.trim()).filter(s=>Object.hasOwn(units,s))
 const menu=select(Object.fromEntries(choices.map(s=>[s,s])),choices[0],sync,'Đơn vị')
 const field=input(g.control==='slider'?'range':'number',g.name),out=el('output')
 const factor=()=>units[menu.value]??1
 function sync(){
 field.min=0;field.max=g.max/factor();field.step=delta/factor()
 field.value=v.grams/factor();out.textContent=v.grams+' g'
 }
 function set(n){v.grams=n;sync();refresh()}
 field.oninput=()=>{v.grams=Number((Number(field.value)*factor()).toFixed(6));out.textContent=v.grams+' g';refresh()}
 sync()
 if(presets)for(const n of presets.split(','))box.append(btn(n+' g',()=>set(Number(n))))
 if(g.control==='ruler'){
 const strip=el('div','','ruler')
 for(let n=0;n<=g.max&&strip.childElementCount<101;n+=Math.max(1,delta)){
 const tick=btn(n,()=>{
 set(n)
 for(const item of strip.children)item.setAttribute('aria-pressed',item===tick)
 })
 strip.append(tick)
 }
 box.append(strip,out);return
 }
 if(g.control==='convert')box.append(btn('−',()=>set(Math.max(0,v.grams-delta))))
 box.append(field,menu)
 if(g.control==='convert')box.append(btn('+',()=>set(v.grams+delta)))
 box.append(out)
 if(g.control==='keypad'){
 let buffer=''
 field.addEventListener('input',()=>{buffer=field.value})
 menu.addEventListener('change',()=>{buffer=field.value})
 const pad=el('div','','pad')
 for(const key of '123456789.0⌫')pad.append(btn(key,()=>{
 if(key==='.'&&buffer.includes('.'))return
 buffer=key==='⌫'?buffer.slice(0,-1):buffer+key
 if(buffer==='.')buffer='0.'
 field.value=buffer.endsWith('.')?buffer.slice(0,-1):buffer
 field.oninput()
 if(buffer.endsWith('.'))out.textContent=buffer+' '+menu.value
 }))
 box.append(pad)
 }
}
function notes({g,v,box,refresh}){
 const field=input(g.control==='short'?'text':'textarea',g.name)
 field.value=v.text;field.placeholder=g.config.placeholder
 field.oninput=()=>{v.text=field.value;refresh()}
 for(const o of g.options)box.append(btn((g.control==='allergy'?'⚠ ':'+ ')+o.label,()=>{
 field.value=[field.value,o.label].filter(Boolean).join(', ');field.oninput()
 },g.control==='allergy'?'delete':''))
 box.append(field)
}
function dates(ctx){
 const {g,v,box,refresh}=ctx
 if(g.control==='calendar'){
 calendar(ctx);return
 }
 if(g.control==='slots'){
 const strip=el('div','','days')
 const today=localDay()
 for(let i=0;i<Math.min(31,g.config.days);i++){
 const label=today.toLocaleDateString('vi-VN',{weekday:'short',day:'numeric',month:'numeric'})
 const b=btn(label,()=>{
 v.date=label
 for(const item of strip.children)item.setAttribute('aria-pressed',item===b)
 refresh()
 })
 strip.append(b);today.setDate(today.getDate()+1)
 }
 box.append(strip,el('small',g.config.minutes+' phút mỗi khung','muted'));picks(ctx);return
 }
 for(const key of g.control==='time'?['date']:['date','end']){
 const title=key==='end'?'Đến':'Từ'
 const field=input('time',title)
 field.step=g.config.minuteStep*60
 field.oninput=()=>{v[key]=field.value;refresh()}
 box.append(el('span',title),field)
 }
}
function localDay(){
 const date=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'})
 return new Date(date+'T12:00:00')
}
function calendar({g,v,box,refresh}){
 const month=localDay()
 month.setDate(1)
 const label=el('b'),bar=el('div','','line'),grid=el('div','','calendar')
 function move(delta){
 month.setMonth(month.getMonth()+delta)
 draw()
 }
 bar.append(btn('‹',()=>move(-1)),label,btn('›',()=>move(1)))
 function draw(){
 label.textContent=month.toLocaleDateString('vi-VN',{month:'long',year:'numeric'})
 grid.replaceChildren()
 const offset=g.config.week?1:0
 const days=['CN','T2','T3','T4','T5','T6','T7']
 for(let i=0;i<7;i++)grid.append(el('small',days[(i+offset)%7],'muted'))
 const date=new Date(month)
 while(date.getMonth()===month.getMonth()){
 const name=date.toLocaleDateString('vi-VN')
 const day=btn(date.getDate(),()=>{v.date=name;draw();refresh()})
 day.setAttribute('aria-label',name)
 day.setAttribute('aria-pressed',name===v.date)
 if(date.getDate()===1)day.style.gridColumnStart=1+(date.getDay()+7-offset)%7
 grid.append(day)
 date.setDate(date.getDate()+1)
 }
 }
 draw();box.append(bar,grid)
}
