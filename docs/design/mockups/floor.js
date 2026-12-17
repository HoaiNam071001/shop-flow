const Floor = (() => {
const $ = id => document.getElementById(id);

const money = new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND'}).format;
function node(tag, style, label) {
  const element = document.createElement(tag);
  element.className = style;
  element.textContent = label;
  return element;
}
$('theme').onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
};
const tables = [
  ['T01',1,2,'free'],
  ['T02',1,2,'open',[['Cà phê đen',35000],['Trà vải',50000]]],
  ['T03',1,4,'wait',[['3 × Cà phê sữa',120000],['2 × Trà đào',60000],['Bánh tiramisu',60000]]],
  ['T04',1,4,'pay'],
  ['T05',1,4,'open',[['2 × Bánh tiramisu',120000]]],
  ['T06',1,6,'free'],['T07',1,2,'free'],
  ['T08',1,4,'wait',[['3 × Bánh tiramisu',180000]]],
  ['B01',2,4,'free'],['B02',2,4,'open',[['3 × Trà vải',150000]]],
  ['B03',2,6,'free'],['B04',2,8,'wait',[['8 × Bánh mì',480000],['4 × Cà phê đen',140000]]],
  ['S01',3,2,'free'],['S02',3,2,'open',[['2 × Trà đào',60000]]],
  ['S03',3,4,'free'],['S04',3,6,'free']
];
function rect(x,y,w,h) {
  return Array.from({length:w*h},(_,i)=>[x+i%w,y+Math.floor(i/w)]);
}
const layouts = [
  rect(1,1,3,2),rect(5,1,3,2),[...rect(10,1,3,3),...rect(13,3,2,1)],
  rect(1,4,3,3),rect(5,5,3,2),rect(10,6,6,2),rect(1,8,3,2),rect(6,8,3,2),
  rect(2,2,3,3),rect(7,1,4,3),rect(12,5,4,3),rect(2,7,8,2),
  rect(1,2,3,2),rect(6,5,3,2),rect(11,1,4,3),rect(11,7,5,2)
];
const decor = {wall:'Tường',door:'Cửa',bar:'Quầy'};
const states = {free:'○ Trống',open:'● Có khách',wait:'◷ Chờ món',pay:'₫ Thanh toán'};
const floors = ['Tầng 1','Tầng 2','Sân vườn'].map((name,i)=>({
  name,w:17,h:11,items:[
    ...tables.map(([code,zone,seats,status,lines],j)=>({
      code,zone,seats,status,lines,cells:layouts[j],mins:12+j*5,
      amount:lines?.reduce((sum,line)=>sum+line[1],0) ?? 120000
    })).filter(t=>t.zone===i+1),
    {kind:'door',cells:rect(0,0,2,1)},
    {kind:'wall',cells:rect(3,0,6,1)},
    {kind:'bar',cells:rect(12,9,5,2)}
  ]
}));
function tabs(id,labels,active,change) {
  $(id).replaceChildren(...labels.map((label,i)=>{
    const b=node('button','',label);
    b.setAttribute('aria-pressed',String(active===i));
    b.onclick=()=>change(i);
    return b;
  }));
}
function bounds(cells) {
  const xs=cells.map(c=>c[0]),ys=cells.map(c=>c[1]);
  const x=Math.min(...xs),y=Math.min(...ys);
  return {x,y,w:Math.max(...xs)-x+1,h:Math.max(...ys)-y+1};
}
function place(el,{x,y,w,h}) {
  el.style.gridArea=(y+1)+' / '+(x+1)+' / span '+h+' / span '+w;
}
// Largest filled rectangle keeps captions inside concave footprints.
function captionBox(cells,keys) {
  let best={w:0,h:0};
  for(const [x,y] of cells) {
    let w=Infinity;
    for(let h=1;keys.has([x,y+h-1].join());h++) {
      let run=1;
      while(run<w && keys.has([x+run,y+h-1].join())) { run++; }
      w=run;
      if(w*h>best.w*best.h) { best={x,y,w,h}; }
    }
  }
  return best;
}
function shape(t,o) {
  const active=t===o.selected;
  const b=node(t.code?'button':'div','piece '+(t.kind??t.status),'');
  const box=bounds(t.cells);
  place(b,box);
  b.style.gridTemplateColumns='repeat('+box.w+',1fr)';
  b.style.gridTemplateRows='repeat('+box.h+',1fr)';
  const keys=new Set(t.cells.map(String));
  for(const [x,y] of t.cells) {
    const cell=node('i','','');
    place(cell,{x:x-box.x,y:y-box.y,w:1,h:1});
    for(const [side,dx,dy] of [['Top',0,-1],['Bottom',0,1],['Left',-1,0],['Right',1,0]]) {
      if(!keys.has(String([x+dx,y+dy]))) { cell.style['border'+side]='2px solid var(--edge)'; }
    }
    b.append(cell);
  }
  const label=caption(t,o,active);
  const area=captionBox(t.cells,keys);
  place(label,{...area,x:area.x-box.x,y:area.y-box.y});
  b.append(label);
  if(t.code) {
    b.disabled=o.eligible ? !o.eligible(t) : false;
    b.setAttribute('aria-pressed',String(active));
    b.title=label.title;
    b.setAttribute('aria-label',[label.title,label.querySelector('.metrics')?.textContent].filter(Boolean).join(', '));
    b.onclick=()=>o.choose?.(t);
  }
  return b;
}
function caption(t,o,active) {
  const label=node('span','caption',decor[t.kind]??'');
  if(!t.code) { return label; }
  const state=t.code===o.current?'★ Hiện tại':states[t.status];
  label.append(node('strong','',t.code+(active?' ✓':'')),node('span','',t.seats+' chỗ'));
  if(!o.edit) {
    label.append(node('span','state',state));
    if(!o.mini && t.status!=='free') {
      label.append(node('span','metrics',t.mins+'′ · '+money(t.amount)));
    }
  }

  label.title=[t.code,t.seats+' chỗ',state].join(' · ');
  return label;
}
function paint(host,f,o={}) {
  const grid=node('div','plan'+(o.mini?' mini':''),'');
  grid.style.setProperty('--cols',f.w);
  grid.style.setProperty('--rows',f.h);
  grid.style.minWidth=f.w*(o.size??(o.mini?28:44))+'px';
  if(o.zoom) {
    grid.style.minWidth=f.w*44*o.zoom/100+'px';
  }
  grid.style.width=(o.zoom??100)+'%';
  grid.classList.toggle('fit',(o.zoom??100)===100);
  for(const t of f.items) {
    if(!t.code || !o.match || o.match(t)) { grid.append(shape(t,o)); }
  }
  host.replaceChildren(grid);
  return grid;
}
return {$,money,node,floors,states,decor,tabs,paint,shape,rect,bounds,caption};
})();
