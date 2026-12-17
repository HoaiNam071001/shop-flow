// option.swatch: '#rrggbb' (opaque), option.name?: colour name, falls back to label.
// product.formLayout in display order: [{ref:'group:<id>'|'field:quantity'|'field:note',
// span:1..12 (>=600px), spanSm?:1..12 (<600px, default 12), newRow?:boolean}]
// Group entries mirror group.layout {span,spanSm,newRow}. config.columns controls choices
// inside the cell. Price summary stays in the footer and has no layout entry.
// product.optionGroups[] = {id,name,type,control,required,min,max,enabled?,showName?,
// config,when?:{groupId,optionId},options:[{id,label,description?,priceDelta,swatch?,stock?,default?}]}.
// choice, resource (including auto assignment) and datetime select one value.
// multi-choice counts selections, quantity-per-option counts units, number-with-unit stores grams.
// text counts characters, toggle stores one yes/no flag, info displays config.message without input.
// controls.js defines compatibility and config defaults. Prices are integer VND per item or kg.
const key='sf-mock-products-v2',uid=()=>crypto.randomUUID(),units={kg:1000,g:1}
const qty=quantity
const colors={indigo:'#3e63dd',pink:'#c2417a',orange:'#d36e1e',green:'#2e9e5b'}
const draftKey='sf-mock-draft'
const groupRef=g=>'group:'+g.id
const builtins={'field:quantity':'Số lượng','field:note':'Ghi chú'}
const groupOf=(p,item)=>p.optionGroups.find(g=>groupRef(g)===item.ref)
const spanOf=(n,min=1)=>Number.isFinite(n)?Math.max(min,Math.min(12,Math.round(n))):12
function normalizeLayout(p){
 const refs=[...p.optionGroups.map(groupRef),...Object.keys(builtins)]
 const pending=new Set(refs)
 const list=Array.isArray(p.formLayout)?p.formLayout:[]
 const entries=list.filter(item=>pending.delete(item?.ref))
 for(const ref of pending){
 const item={ref}
 const g=groupOf(p,item)
 const index=refs.indexOf(ref)
 const next=entries.findIndex(e=>refs.indexOf(e.ref)>index&&e.ref.startsWith('group:'))
 entries.splice(next<0?entries.length:next,0,{...g?.layout,ref})
 }
 p.formLayout=entries.map(item=>{
 const g=groupOf(p,item)
 const min=g?registry[g.control].minSpan:1
 const layout={span:spanOf(item.span,min),spanSm:spanOf(item.spanSm,min),newRow:item.newRow===true}
 if(g){
 g.layout=layout
 if(registry[g.control].keys.includes('columns')&&g.config.columns===undefined)g.config.columns=fields.columns[1]
 }
 return {ref:item.ref,...layout}
 })
 const order=p.formLayout.map(item=>item.ref)
 p.optionGroups.sort((a,b)=>order.indexOf(groupRef(a))-order.indexOf(groupRef(b)))
 return p
}
function sampleLayout(p){
 if(p.id==='coffee'){
 const [size,sugar,ice]=p.optionGroups
 p.formLayout=[groupRef(size),'field:quantity',groupRef(sugar),groupRef(ice)].map(ref=>({ref,span:6}))
 size.config.columns=3
 }
 return normalizeLayout(p)
}
function place(node,item){
 node.style.setProperty('--span',item.span)
 node.style.setProperty('--small',item.spanSm)
 node.classList.toggle('break',item.newRow)
}
function group(name,type,control,items,extra={}){
 return {config:configFor(control),showName:true,id:uid(),name,type,control,required:true,min:1,max:1,options:items.map(([label,priceDelta=0,stock,swatch])=>({id:uid(),label,priceDelta,stock,swatch})),...extra}
}
function samples(){
 const size=group('Kích cỡ','choice','segmented',[['S'],['M',5000],['L',11000]])
 size.options[1].default=true
 const note=()=>group('Ghi chú','text','textarea',[],{required:false,min:0,max:300})
 const duration=group('Thời lượng','datetime','duration',[['30 phút'],['60 phút',80000]])
 duration.options[0].default=true
 return [
 {id:'coffee',name:'Cà phê sữa đá',price:25000,optionGroups:[size,
 group('Đường','choice','radio',[['100%'],['70%'],['50%'],['Không đường']]),
 group('Đá','choice','chips',[['Bình thường'],['Ít đá'],['Không đá']],{required:false,min:0}),
 group('Món thêm','multi-choice','checkbox',[['Trân châu',8000],['Thạch cà phê',6000],['Kem phô mai',12000],['Cà phê đậm',10000]],{required:false,min:0,max:3}),
 group('Ghi chú','text','quick',[['Mang đi'],['Pha riêng'],['Dị ứng sữa'],['Dị ứng đậu phộng']],{required:false,min:0,max:300})]},
 {id:'shirt',name:'Áo thun',price:189000,optionGroups:[
 group('Màu','choice','swatch',[['Xanh',0,9,colors.indigo],['Hồng',0,7,colors.pink]]),
 group('Kích cỡ','choice','chips',[['S',0,6],['M',0,5],['L',0,5]])]},
 {id:'hair',name:'Cắt tóc',price:120000,optionGroups:[
 group('Nhân viên','resource','avatars',[['Ngọc An'],['Minh Tú']]),duration,
 group('Giờ hẹn','datetime','slots',[['09:00'],['10:30'],['13:00'],['14:30'],['16:00'],['17:30']])]},
 {id:'fruit',name:'Trái cây cân',price:42000,optionGroups:[
 group('Khối lượng',weight,'keypad',[],{max:99999,config:configFor('keypad')}),note()]},...moreSamples()].map(sampleLayout)
}
const single=g=>['choice','resource','datetime','toggle'].includes(g.type)
const active=p=>p.optionGroups.filter(g=>g.enabled!==false)
const natural=n=>Number.isSafeInteger(n)&&n>=0
function moreSamples(){
 const make=(name,id,lines='',max=1)=>{
 const type=Object.keys(matrix).find(t=>matrix[t].includes(id))
 const optional=['toggle','info','text',multi,qty].includes(type)
 const g=group(name,type,id,[],{required:!optional,min:Number(!optional),max})
 g.options=lines?lines.split('|').map((line,i)=>{
 const [label,price,description]=line.split('/')
 return {id:uid(),label,priceDelta:Number(price??0),description,swatch:Object.values(colors)[i%4]}
 }):[]
 return g
 }
 const sizes=make('Kích cỡ','sizes','S|M/50000|L/90000|XL/120000')
 sizes.options[2].stock=0
 const gift=make('Gói quà','switch','Thêm hộp quà/15000')
 const card=make('Lời chúc trên thiệp','short','',60)
 card.when={groupId:gift.id,optionId:gift.options[0].id}
 const staff='Lan Anh|Hà My|Minh Tú'
 const sample=(id,name,price,...optionGroups)=>({id,name,price,optionGroups})
 return [
 sample('paint','Sơn tường',185000,group('Màu','choice','palette',paintSamples())),
 sample('cake','Bánh sinh nhật',250000,sizes,make('Vị bánh','pictures','Dâu|Cam|Trà xanh/20000'),
 make('Độ ngọt','levels','0%|30%|50%|70%|100%'),make('Chữ trên bánh','short','',40),gift,card),
 sample('salad','Xa lát',65000,make('Nước xốt','description','Chanh/0/Chua nhẹ, thơm vỏ chanh|Mè rang/5000/Bùi và béo'),
 make('Rau thêm','many','Xà lách|Cải tím|Rau mầm',2),make('Hạt','photos','Hạnh nhân/5000|Hạt bí/3000',2),
 make('Phần thêm','quota','Trứng/8000|Bơ/12000|Gà/20000',2),make('Dị ứng','allergy','Đậu phộng|Trứng|Sữa',120)),
 sample('tea','Trà đào',35000,make('Nhiệt độ','pair','Nóng|Lạnh'),make('Trà nền','dropdown','Trà đen|Trà lài|Ô long'),
 make('Trái cây','rows','Đào/5000|Vải/7000',5),make('Thạch','counts','Nha đam/3000|Dừa/4000',4),make('Phụ kiện','check','Lấy ống hút')),
 sample('box','Hộp bánh',20000,make('Bánh lẻ','cards','Dâu/18000|Cam/15000|Bơ/12000',12),
 make('Giao hàng','switches','Túi giữ nhiệt/20000|Kèm thiệp/5000',2),make('Bảo quản','notice')),
 sample('uniform','Áo đồng phục',0,make('Số áo theo cỡ','matrix','S/90000|M/90000|L/95000|XL/99000',100)),
 sample('spa','Chăm sóc da',350000,make('Ngày hẹn','calendar'),make('Giờ đến','time'),make('Chuyên viên','faces',staff)),
 sample('court','Thuê sân',120000,make('Giờ thuê','interval'),make('Sân','people','Sân A|Sân B')),
 ...['slider','convert','fast','ruler'].map((id,i)=>sample(id,['Hạt điều','Cà phê hạt','Nho xanh','Trà khô'][i],180000,make('Khối lượng',id,'',2000)))
 ]
}
function problem(g){
 if(!g.name.trim())return 'Nhập tên nhóm.'
 if(!natural(g.min)||!natural(g.max)||!g.max||g.min>g.max)return 'Tối đa phải ≥ tối thiểu và ≥ 1.'
 if(single(g)&&g.max!==1)return 'Tối đa một lựa chọn.'
 if(g.control==='pair'&&g.options.length!==2)return 'Cần đúng hai lựa chọn.'
 if(g.type==='toggle'&&g.options.length!==1)return 'Cần một lựa chọn.'
 if(hasItems(g.control)&&g.options.length<(g.type===multi?Math.max(1,g.min):1))return 'Thêm lựa chọn.'
 for(const k of registry[g.control].keys){
 const n=g.config[k]
 if(typeof n!==typeof fields[k][1])return 'Kiểm tra '+fields[k][0]
 if(typeof fields[k][1]==='number'&&(!natural(n)||!n||k==='columns'&&n>4||k==='days'&&n>31||k==='minuteStep'&&60%n!==0))return 'Kiểm tra '+fields[k][0]
 if(typeof fields[k][1]==='string'&&!n.trim())return 'Nhập '+fields[k][0]
 }
 if(g.config.units&&!g.config.units.split(',').every(s=>Object.hasOwn(units,s.trim())))return 'Đơn vị hỗ trợ kg, g.'
 if(g.config.presets&&!g.config.presets.split(',').every(s=>natural(Number(s))&&Number(s)>0))return 'Nhập các mốc nguyên dương.'
 if(g.control==='ruler'&&g.max>100*g.config.step)return 'Tăng bước để thước có tối đa 101 vạch.'
 if(g.options.length>50)return 'Tối đa 50 lựa chọn.'
 if(g.options.some(o=>!o.label.trim()||!natural(o.priceDelta)||o.priceDelta>2147483647||o.stock!=null&&!natural(o.stock)))return 'Kiểm tra tên, giá cộng và tồn kho (số nguyên không âm).'
 if(g.type==='text')return g.options.filter(o=>o.default).map(o=>o.label).join(', ').length>g.max?'Ghi chú mặc định quá dài.':''
 if(g.options.filter(o=>o.default).length>g.max||g.options.some(o=>o.default&&o.stock===0))return 'Mặc định vượt giới hạn hoặc hết hàng.'
 return ''
}
function load(){
 try{
 const data=JSON.parse(localStorage.getItem(key))
 const original=samples()
 if(data===null)return original
 if(Array.isArray(data)){
 if(data.length===original.length-1&&!data.some(p=>p.id==='paint'))data.push(original.find(p=>p.id==='paint'))
 for(const p of data){
 normalizeLayout(p)
 for(const g of p.optionGroups){
 if(g.control==='swatch')g.config=configFor(g.control,g.config)
 for(const o of g.options){
 if(Object.hasOwn(colors,o.swatch))o.swatch=colors[o.swatch]
 }
 }
 }
 }
 if(Array.isArray(data)&&data.length===original.length&&new Set(data.map(p=>p.id)).size===data.length&&data.every(p=>original.some(s=>s.id===p.id)&&typeof p.name==='string'&&natural(p.price)&&p.optionGroups.every(g=>typeof g.id==='string'&&Object.hasOwn(matrix,g.type)&&matrix[g.type].includes(g.control)&&typeof g.required==='boolean'&&g.options.every(o=>typeof o.id==='string')&&!problem(g))))return data
 }catch(error){console.warn('Không đọc được dữ liệu mẫu',error.name)}
 alert('Dữ liệu không hợp lệ. Đang dùng mẫu ban đầu.')
 return samples()
}
let products=load()
let product=products.find(p=>p.id===new URLSearchParams(location.search).get('product'))??products[0]
const el=(tag,text='',className='')=>Object.assign(document.createElement(tag),{textContent:text,className})
const btn=(text,onclick,className='')=>Object.assign(el('button',text,className),{onclick,type:'button'})
const money=n=>n.toLocaleString('vi-VN')+' ₫'
function select(entries,value,onchange,title){
 const node=el('select')
 node.setAttribute('aria-label',title)
 for(const [id,label] of Object.entries(entries))node.add(new Option(label,id))
 node.value=value
 node.onchange=()=>onchange(node.value)
 return node
}
function step(n,change,min,title){
 const box=el('div','','line counter')
 for(const d of [-1,1]){
 const b=btn(d<0?'−':'+',()=>change(n+d))
 b.disabled=n+d<min
 b.setAttribute('aria-label',(d<0?'Giảm ':'Tăng ')+title)
 if(d>0)box.append(el('strong',n))
 box.append(b)
 }
 return box
}
function initial(p){
 const values=new Map()
 for(const g of active(p)){
 const defaults=g.options.filter(o=>o.default)
 values.set(g.id,{counts:new Map(defaults.map(o=>[o.id,1])),text:g.type==='text'?defaults.map(o=>o.label).join(', '):'',grams:0,date:''})
 }
 return {values,qty:1}
}
const count=(v,o)=>v.counts.get(o.id)??0
function input(type,name){
 const node=el(type==='textarea'?'textarea':'input')
 if(type!=='textarea')node.type=type
 node.setAttribute('aria-label',name)
 return node
}
document.querySelector('#theme').onclick=()=>{
 const root=document.documentElement
 root.dataset.theme=root.dataset.theme==='dark'?'light':'dark'
}
function visible(p,state){
 const groups=active(p)
 const ids=new Set(groups.filter(g=>!g.when).map(g=>g.id))
 for(let i=0;i<groups.length;i++)for(const g of groups){
 if(g.when&&ids.has(g.when.groupId)&&state.values.get(g.when.groupId).counts.get(g.when.optionId)>0)ids.add(g.id)
 }
 return groups.filter(g=>ids.has(g.id))
}
const total=v=>[...v.counts.values()].reduce((a,b)=>a+b,0)
function validate(g,v,n){
 if(g.type==='info')return ''
 let amount=total(v)
 if(g.type===weight)amount=v.grams
 if(g.type==='text')amount=v.text.trim().length
 if(!hasItems(g.control)&&g.type==='datetime')amount=Number(Boolean(v.date))
 if(g.config.minuteStep&&[v.date,v.end].some(t=>t&&Number(t.split(':')[1])%g.config.minuteStep))return 'Chọn giờ theo bước '+g.config.minuteStep+' phút.'
 if(g.control==='interval'&&(v.date||v.end)&&(!v.date||!v.end||v.end<=v.date))return 'Giờ kết thúc phải sau giờ bắt đầu.'
 if(g.control==='slots'&&Boolean(amount)!==Boolean(v.date))return 'Chọn đủ ngày và giờ.'
 if(g.type!== 'text'&&g.options.some(o=>!natural(count(v,o))||count(v,o)*n>(o.stock??Infinity)))return 'Kiểm tra số lượng và tồn kho.'
 if(!natural(amount))return 'Nhập số nguyên theo gam.'
 if(amount<Math.max(g.min,Number(g.required)))return 'Vui lòng nhập đủ thông tin.'
 return amount>g.max?'Vượt mức tối đa '+g.max+'.':''
}
function price(p,state){
 let base=p.price,extra=0
 for(const g of visible(p,state)){
 const v=state.values.get(g.id)
 if(g.type===weight)base=Math.round(base*v.grams/units.kg)
 else if(g.type!=='text')for(const o of g.options)extra+=count(v,o)*o.priceDelta
 }
 return (base+extra)*state.qty
}
function hint(g,v){
 if(g.type===weight)return g.min+'–'+g.max+' g'
 if(g.type==='text')return v.text.length+' / '+g.max+' ký tự'
 if([multi,qty].includes(g.type))return 'Tối đa '+g.max+' · đã chọn '+total(v)
 if(g.type==='info')return 'Lưu ý'
 if(g.type==='toggle')return 'Có / không'
 if(g.control==='slots')return 'Chọn ngày và giờ'
 if(g.control==='interval')return 'Chọn khoảng giờ'
 return g.required?'Chọn 1':'Tuỳ chọn'
}
function summary(g,v){
 const names=items(g).filter(o=>count(v,o)).map(o=>o.label+(count(v,o)>1?' × '+count(v,o):''))
 if(g.type==='text')return v.text
 if(g.type==='toggle'&&!names.length)return 'Không'
 if(g.type===weight)return v.grams+' g'
 return [v.date,v.end,...names].filter(Boolean).join(' · ')
}
function content(g,state){
 const box=el('div','','content')
 registry[g.control].render({g,v:state.values.get(g.id),box,refresh:()=>state.refresh(g)})
 return box
}
const demoGroups=samples().flatMap(p=>p.optionGroups)
function exampleFor(id,type){
 const g=demoGroups.find(g=>g.control===id)
 if(id==='palette'&&type===multi)return {...g,type,max:3}
 return g
}
function demo(id,type){
 const g=exampleFor(id,type)
 const state=initial({optionGroups:[g]})
 const box=el('section','','option demo'),status=el('small','','muted')
 state.refresh=()=>{const v=state.values.get(g.id);status.textContent=hint(g,v)+' '+summary(g,v)}
 box.append(content(g,state),status);state.refresh()
 return box
}
function renderGroup(g,state,fold){
 const box=el('section','','option'),title=el('strong',g.showName===false?labels[g.control]:g.name)
 if(g.required)title.append(el('span',' *','error'))
 const head=fold?btn('',()=>state.open(g)) : el('div')
 head.className='line heading'
 const note=el('small','','muted'),error=el('small','','error'),controls=content(g,state)
 head.append(title,note);box.append(head,controls,error)
 function paint(open,message){
 const v=state.values.get(g.id)
 controls.hidden=!open
 if(fold)head.setAttribute('aria-expanded',open)
 note.textContent=(!open&&summary(g,v)||hint(g,v))+(fold?(open?' −':' +'):'')
 error.textContent=message
 }
 return {box,paint}
}
function foldButton(p,state,opened){
 return btn('',()=>{
   const shown=visible(p,state)
   const collapse=shown.every(g=>opened.has(g))
   for(const g of shown){
     if(collapse){opened.delete(g)}
     else{opened.add(g)}
   }
   state.refresh()
 },'foldAll')
}
function mount(root,p){
 const state=initial(p),body=el('div','','scroll'),foot=el('footer')
 const head=el('header','','line'),groups=active(p),touched=new Set()
 const identity=el('div','','identity')
 identity.append(el('strong',p.name),el('span',money(p.price)+(groups.some(g=>g.type===weight)?'/kg':''),'muted'))
 head.append(identity,document.querySelector('.actions'))
 const fold=groups.length>4,cards=new Map(groups.map(g=>[g,renderGroup(g,state,fold)]))
 const opened=new Set(groups.filter(g=>g.required))
 let attempt=false
 const toggle=foldButton(p,state,opened)
 if(fold){body.append(toggle)}
 const quantityBox=fillForm(body,p,cards)
 if(!groups.length)body.append(el('p','Không có nhóm đang bật.'))
 const status=el('small'),bar=el('div','','line')
 status.role='status'
 foot.append(status,bar);root.replaceChildren(head,body,foot)
 state.open=g=>{
 if(opened.has(g)){opened.delete(g)}
 else{opened.add(g)}
 state.refresh()
 }
 state.refresh=(changed,quantityChanged)=>{
 if(changed)touched.add(changed)
 const shown=visible(p,state),missing=[]
 let foundRequired=false
 for(const [g,card] of cards){
 card.box.hidden=!shown.includes(g)
 if(card.box.hidden)continue
 const message=validate(g,state.values.get(g.id),state.qty)
 if(message){
 missing.push(g)
 if((changed||quantityChanged)&&(attempt||(g.required&&!foundRequired))){opened.add(g)}
 if(g.required){foundRequired=true}
 }
 card.paint(!fold||opened.has(g),attempt||touched.has(g)?message:'')
 }
 toggle.textContent=shown.every(g=>opened.has(g))?'Thu gọn':'Mở hết'
 status.textContent=missing.length?'Còn thiếu: '+missing.map(g=>g.name).join(', '):'Đủ thông tin'
 status.className=attempt&&missing.length?'error':'muted'
 const add=btn('Thêm · '+money(price(p,state)),()=>{
 if(!missing.length){status.textContent='Đã thêm '+state.qty+' × '+p.name;return}
 attempt=true;missing.forEach(g=>opened.add(g));state.refresh()
 cards.get(missing[0]).box.scrollIntoView?.({block:'nearest'})
 },'primary')
 quantityBox.replaceChildren(step(state.qty,n=>{state.qty=n;state.refresh(null,true)},1,'số lượng'))
 bar.replaceChildren(add)
 }
 state.refresh()
}

function fillForm(body,p,cards){
 const counter=el('div','','quantity')
 for(const item of p.formLayout){
 const g=groupOf(p,item)
 if(g&&!cards.has(g))continue
 const box=g?cards.get(g).box:el('section','','option')
 if(!g){
 const name=builtins[item.ref]
 const field=item.ref==='field:quantity'?counter:input('textarea',name)
 if(field!==counter)field.placeholder='Ghi chú cho dòng hàng'
 box.append(el('strong',name),field)
 }
 place(box,item)
 body.append(box)
 }
 return counter
}
