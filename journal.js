(function(){
'use strict';
const ROOT=document.getElementById('content');
const PREFIX='journal-v1:';
const colors=[['Amarillo','#f5dd79'],['Rosa','#eab6c9'],['Verde','#b9d3ac'],['Azul','#aed5e8'],['Lavanda','#cdbbef'],['Durazno','#efbd9e'],['Tinta','#465642']];
const CSS=`
.journal-toolbar{position:sticky;top:0;z-index:15;background:#fffdf8f7;border:1px solid #e4d7d1;border-radius:13px;padding:10px 12px;margin:10px 0 18px;box-shadow:0 3px 10px #76664b16;backdrop-filter:blur(8px)}
.journal-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.journal-toolbar strong,.journal-board summary{color:#53634d;font-family:Georgia;font-size:17px}
.journal-toolbar button,.journal-board button{min-height:38px;padding:7px 10px;font-size:14px;line-height:1.2}
.journal-swatches{display:flex;gap:6px;flex-wrap:wrap}
.journal-swatches button{width:34px;height:34px;min-height:34px;padding:0;border:1px solid #a6a397;border-radius:50%;background:var(--swatch)}
.journal-swatches button[aria-pressed=true]{outline:2px solid #65765b;outline-offset:2px}
.journal-toolbar p,.journal-board p{font-size:13px;line-height:1.45;color:#796575;margin:7px 0 0}
.journal-status{font-size:13px;color:#53634d;margin:5px 0 0;min-height:1.1em}
.journal-textarea{position:relative;width:100%;display:block;isolation:isolate}
.journal-textarea>textarea{display:block;position:relative;z-index:1;background:transparent!important;margin:0}
.journal-mirror{position:absolute;inset:0;pointer-events:none;box-sizing:border-box;overflow:hidden;border-radius:10px;color:transparent;white-space:pre-wrap;overflow-wrap:break-word}
.journal-mirror-content{white-space:pre-wrap;overflow-wrap:break-word;color:transparent}
mark.journal-mark{color:inherit;background:var(--journal-color);border-radius:2px;padding:0}
.journal-mirror mark.journal-mark{color:transparent}
.journal-board{border:1px solid #eadbd7;border-radius:14px;background:#faf5ee;padding:12px;margin:18px 0}
.journal-board summary{cursor:pointer;list-style-position:inside;margin:0;padding:6px 0}
.journal-board-inner{padding:9px 0 0}
.journal-board .journal-row{margin:8px 0}
.journal-board button[aria-pressed=true]:not(.journal-swatch){box-shadow:inset 0 0 0 2px #87977b;background:#e6ebdc}
.journal-board select{width:auto;max-width:100%;min-height:40px;font-size:14px}
.journal-board input[type=range]{width:110px;accent-color:#829477}
.journal-stage{position:relative;width:100%;aspect-ratio:1000/720;border:1px solid #d8d4c5;border-radius:12px;background:#fffefa;overflow:hidden}
.journal-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.journal-stage .journal-ink{touch-action:none;cursor:crosshair}
.journal-stickers{display:flex;gap:6px;flex-wrap:wrap}
.journal-stickers button{display:flex;align-items:center;gap:5px}
.journal-sticker-icon{width:24px;height:24px;display:block;pointer-events:none}
@media(max-width:650px){.journal-toolbar{padding:8px;top:0}.journal-toolbar button,.journal-board button{min-height:40px}.journal-swatches button{width:32px;height:32px;min-height:32px}.journal-stage{aspect-ratio:1000/720}.journal-toolbar p{font-size:12px}.journal-stickers button{font-size:13px}.journal-stage .journal-ink{cursor:default}}
@media print{.journal-toolbar,.journal-board .journal-row,.journal-board p,.journal-status{display:none!important}.journal-board{break-inside:avoid}.journal-board .journal-board-inner{display:block!important}}
`;
const style=document.createElement('style');style.textContent=CSS;document.head.append(style);
const make=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e};
const button=(label,fn)=>{const b=make('button','',label);b.type='button';b.addEventListener('click',fn);return b};
const read=(key,fallback)=>{try{const v=JSON.parse(store[PREFIX+key]||'null');return v===null?fallback:v}catch{return fallback}};
function persist(key,value){
  const k=PREFIX+key;
  if(value===null)delete store[k];else store[k]=JSON.stringify(value);
  try{localStorage.setItem('agendaDios2027',JSON.stringify(store));return true}catch{return false}
}
function palette(selected,change,allowInk=true){
 const row=make('div','journal-swatches');row.setAttribute('aria-label','Colores');
 const available=allowInk?colors:colors.slice(0,6);
 available.forEach(([name,color])=>{const b=button('',()=>{row.querySelectorAll('button').forEach(e=>e.setAttribute('aria-pressed',String(e===b)));change(color)});b.className='journal-swatch';b.style.setProperty('--swatch',color);b.title=name;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(color===selected));b.addEventListener('pointerdown',e=>e.preventDefault());row.append(b)});
 return row;
}
const allowedColor=c=>colors.some(x=>x[1]===c);
function cleanRanges(raw,length){
 return Array.isArray(raw)?raw.filter(x=>Array.isArray(x)&&x.length===3&&Number.isInteger(x[0])&&Number.isInteger(x[1])&&x[0]>=0&&x[0]<x[1]&&x[1]<=length&&allowedColor(x[2])).sort((a,b)=>a[0]-b[0]).slice(0,500):[];
}
function changeRange(ranges,start,end,color){
 let out=[];for(const [a,b,c] of ranges){if(b<=start||a>=end)out.push([a,b,c]);else{if(a<start)out.push([a,start,c]);if(b>end)out.push([end,b,c])}}
 if(color&&end>start)out.push([start,end,color]);
 out.sort((a,b)=>a[0]-b[0]);
 return out.reduce((r,x)=>{let prev=r[r.length-1];if(prev&&prev[1]===x[0]&&prev[2]===x[2])prev[1]=x[1];else r.push(x);return r},[]);
}
function shiftedRanges(ranges,before,after){
 let start=0;while(start<before.length&&start<after.length&&before[start]===after[start])start++;
 let oldEnd=before.length,newEnd=after.length;while(oldEnd>start&&newEnd>start&&before[oldEnd-1]===after[newEnd-1]){oldEnd--;newEnd--}
 const shift=newEnd-oldEnd,out=[];
 for(const [a,b,c] of ranges){if(b<=start)out.push([a,b,c]);else if(a>=oldEnd)out.push([a+shift,b+shift,c]);else {if(a<start)out.push([a,start,c]);if(b>oldEnd)out.push([newEnd,b+shift,c])}}
 return out;
}
function richText(text,ranges){
 const frag=document.createDocumentFragment();let pos=0;
 for(const [a,b,c] of ranges){if(a<pos)continue;frag.append(document.createTextNode(text.slice(pos,a)));const m=make('mark','journal-mark',text.slice(a,b));m.style.setProperty('--journal-color',c);frag.append(m);pos=b}
 frag.append(document.createTextNode(text.slice(pos)));return frag;
}
function scopeFor(){
 if(section===0)return 'calendar-'+month;
 if(section===11||section===13)return (section===11?'month-':'week-')+(ROOT.querySelector('select')?.value||'0');
 return 'section-'+section+'-'+date;
}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
let currentSelection=null, entries=new Map(), observers=[], highlightStatus=null, highlightColor=colors[0][1];
function captureSelection(){
 const active=document.activeElement;
 if(active instanceof HTMLTextAreaElement&&entries.has(active)){
  const a=active.selectionStart,b=active.selectionEnd;if(b>a)currentSelection={entry:entries.get(active),a,b};return;
 }
 const sel=window.getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return;
 const r=sel.getRangeAt(0);const parent=n=>n.nodeType===1?n:n.parentElement;
 const target=parent(r.startContainer)?.closest('[data-journal-text]');
 if(!target||target!==parent(r.endContainer)?.closest('[data-journal-text]')||!entries.has(target))return;
 const start=r.cloneRange();start.selectNodeContents(target);start.setEnd(r.startContainer,r.startOffset);
 const end=r.cloneRange();end.selectNodeContents(target);end.setEnd(r.endContainer,r.endOffset);
 currentSelection={entry:entries.get(target),a:start.toString().length,b:end.toString().length};
}
document.addEventListener('selectionchange',captureSelection);
function highlightApply(color){
 captureSelection();
 if(!currentSelection||!currentSelection.entry.element.isConnected){highlightStatus.textContent='Selecciona primero una frase de tu nota o del devocional.';return}
 const {entry,a,b}=currentSelection;const text=entry.text();
 if(b>a&&b<=text.length){
  entry.ranges=changeRange(entry.ranges,a,b,color);entry.paint();
  const saved=persist(entry.key,entry.ranges.length?entry.ranges:null);
  highlightStatus.textContent=saved?(color?'Resaltado guardado.':'Resaltado retirado.'):'No hay espacio para guardar; descarga una copia de tus notas.';
  if(entry.element instanceof HTMLTextAreaElement){entry.element.focus({preventScroll:true});entry.element.setSelectionRange(b,b)}
  else window.getSelection()?.removeAllRanges();
  currentSelection=null;
 }
}
function wrapNote(t,key){
 if(t.closest('.journal-textarea'))return;
 const outer=make('span','journal-textarea'),mirror=make('div','journal-mirror'),inner=make('div','journal-mirror-content');
 mirror.setAttribute('aria-hidden','true');mirror.append(inner);
 const computed=getComputedStyle(t),props=['fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','lineHeight','paddingTop','paddingBottom','paddingLeft','paddingRight','borderTopWidth','borderBottomWidth','borderLeftWidth','borderRightWidth','textAlign','tabSize'];
 props.forEach(p=>{mirror.style[p]=computed[p]});
 mirror.style.borderStyle='solid';mirror.style.borderColor='transparent';mirror.style.background=computed.background;mirror.style.backgroundClip='padding-box';
 t.before(outer);outer.append(mirror,t);
 let old=t.value;
 const entry={element:t,key:'highlight-note:'+key,ranges:cleanRanges(read('highlight-note:'+key,[]),old.length),text:()=>t.value,
 paint(){inner.replaceChildren(richText(t.value,this.ranges));if(t.value.endsWith('\n'))inner.append(document.createTextNode('\u200b'));sync()}};
 function sync(){inner.style.transform='translateY('+(-t.scrollTop)+'px)';const border=parseFloat(computed.borderLeftWidth)+parseFloat(computed.borderRightWidth);mirror.style.paddingRight=(parseFloat(computed.paddingRight)+Math.max(0,t.offsetWidth-t.clientWidth-border))+'px'}
 entries.set(t,entry);
 t.addEventListener('scroll',sync,{passive:true});
 ['select','keyup','pointerup'].forEach(event=>t.addEventListener(event,captureSelection));
 t.addEventListener('input',()=>{const value=t.value;if(entry.ranges.length){entry.ranges=shiftedRanges(entry.ranges,old,value);if(!persist(entry.key,entry.ranges.length?entry.ranges:null)&&highlightStatus)highlightStatus.textContent='No se pudo guardar el resaltado.'}old=value;entry.paint();currentSelection=null});
 if(typeof ResizeObserver!=='undefined'){const obs=new ResizeObserver(sync);obs.observe(t);observers.push(obs)}
 entry.paint();
}
function wrapStatic(el,key){
 const original=el.textContent;if(!original.trim()||original.length>1800)return;
 el.dataset.journalText='true';
 const originalNodes=Array.from(el.childNodes).map(n=>n.cloneNode(true));
 const entry={element:el,key:'highlight-text:'+key+':'+hash(original),ranges:cleanRanges(read('highlight-text:'+key+':'+hash(original),[]),original.length),text:()=>original,paint(){const frag=document.createDocumentFragment();originalNodes.forEach(n=>frag.append(n.cloneNode(true)));const walker=document.createTreeWalker(frag,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);let offset=0;for(const node of nodes){const str=node.data,end=offset+str.length,ranges=this.ranges.filter(r=>r[0]<end&&r[1]>offset).map(r=>[Math.max(r[0],offset)-offset,Math.min(r[1],end)-offset,r[2]]);if(ranges.length)node.replaceWith(richText(str,ranges));offset=end}el.replaceChildren(frag)}};
 entries.set(el,entry);entry.paint();
}
function toolbar(){
 const bar=make('div','journal-toolbar');bar.setAttribute('role','region');bar.setAttribute('aria-label','Resaltador de texto');
 const row=make('div','journal-row');row.append(make('strong','','Resaltador'),palette(highlightColor,c=>{highlightColor=c},false));
 const tools=make('div','journal-row');
 const apply=button('Resaltar selección',()=>highlightApply(highlightColor)),remove=button('Quitar resaltado',()=>highlightApply(null));
 [apply,remove].forEach(b=>b.addEventListener('pointerdown',e=>{captureSelection();e.preventDefault()}));
 const creative=button('Dibujar y stickers',()=>{const boards=Array.from(ROOT.querySelectorAll('.journal-board'));if(!boards.length)return;const board=boards.reduce((best,e)=>Math.abs(e.getBoundingClientRect().top-200)<Math.abs(best.getBoundingClientRect().top-200)?e:best,boards[0]);board.open=true;board.scrollIntoView({behavior:'smooth',block:'center'})});tools.append(apply,remove,creative);
 const hint=make('p','','Selecciona una frase en el devocional o en tus notas, elige un color y toca «Resaltar selección».');
 highlightStatus=make('div','journal-status');highlightStatus.setAttribute('role','status');
 bar.append(row,tools,hint,highlightStatus);
 return bar;
}
const MOTIFS=[['tulip','Tulipán'],['lily','Lirio'],['bible','Biblia'],['cross','Cruz'],['heart','Corazón'],['dove','Paloma'],['spark','Estrella']];
function motif(ctx,id,x,y,size,outline){
 ctx.save();ctx.translate(x-size/2,y-size/2);ctx.scale(size/100,size/100);ctx.lineWidth=2.5;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#73816a';
 const shape=(fill,fn)=>{ctx.beginPath();fn();if(fill&&!outline){ctx.fillStyle=fill;ctx.fill()}ctx.stroke()};
 const p=(pts,close=true)=>{ctx.moveTo(...pts[0]);pts.slice(1).forEach(a=>ctx.lineTo(...a));if(close)ctx.closePath()};
 if(id==='tulip'){
  shape(null,()=>{ctx.moveTo(50,91);ctx.quadraticCurveTo(54,56,49,35)});
  shape('#b4c8a4',()=>{ctx.moveTo(51,77);ctx.quadraticCurveTo(14,65,18,50);ctx.quadraticCurveTo(40,49,51,77);ctx.closePath()});
  shape('#b4c8a4',()=>{ctx.moveTo(50,87);ctx.quadraticCurveTo(89,71,84,54);ctx.quadraticCurveTo(58,53,50,87);ctx.closePath()});
  shape('#efbacc',()=>{ctx.moveTo(24,15);ctx.quadraticCurveTo(34,24,42,28);ctx.lineTo(50,9);ctx.lineTo(59,27);ctx.quadraticCurveTo(71,20,77,15);ctx.quadraticCurveTo(82,58,50,59);ctx.quadraticCurveTo(18,58,24,15);ctx.closePath()});
 }else if(id==='lily'){
  shape(null,()=>p([[50,95],[50,48]],false));shape('#a9c49f',()=>{ctx.moveTo(50,84);ctx.quadraticCurveTo(10,72,16,58);ctx.quadraticCurveTo(44,58,50,84);ctx.closePath()});
  for(let j=0;j<6;j++){ctx.save();ctx.translate(50,39);ctx.rotate(j*Math.PI/3);shape('#fff6ea',()=>{ctx.moveTo(0,0);ctx.bezierCurveTo(-18,-12,-13,-30,0,-34);ctx.bezierCurveTo(13,-30,18,-12,0,0);ctx.closePath()});ctx.restore()}
  shape('#e3c276',()=>ctx.arc(50,39,6,0,Math.PI*2));
 }else if(id==='bible'){
  shape('#fff3d9',()=>{ctx.moveTo(50,28);ctx.quadraticCurveTo(30,10,10,23);ctx.lineTo(10,78);ctx.quadraticCurveTo(30,70,50,87);ctx.quadraticCurveTo(70,70,90,78);ctx.lineTo(90,23);ctx.quadraticCurveTo(70,10,50,28);ctx.closePath()});
  shape(null,()=>{ctx.moveTo(50,28);ctx.lineTo(50,87);for(let y=41;y<70;y+=11){ctx.moveTo(19,y);ctx.quadraticCurveTo(32,y-5,43,y+4);ctx.moveTo(57,y+4);ctx.quadraticCurveTo(68,y-5,81,y)}});
  shape('#eab6c9',()=>p([[72,19],[82,20],[82,52],[77,47],[72,52]]));
 }else if(id==='cross'){
  shape('#e3c181',()=>p([[43,10],[57,10],[57,36],[80,36],[80,50],[57,50],[57,91],[43,91],[43,50],[20,50],[20,36],[43,36]]));
 }else if(id==='heart'){
  shape('#eab6c9',()=>{ctx.moveTo(50,88);ctx.bezierCurveTo(-13,52,16,9,50,36);ctx.bezierCurveTo(84,9,113,52,50,88);ctx.closePath()});
 }else if(id==='dove'){
  shape('#fffaf1',()=>{ctx.moveTo(50,60);ctx.quadraticCurveTo(20,53,12,25);ctx.quadraticCurveTo(43,35,60,48);ctx.quadraticCurveTo(65,27,80,34);ctx.lineTo(94,40);ctx.lineTo(82,47);ctx.quadraticCurveTo(91,77,49,78);ctx.lineTo(15,88);ctx.lineTo(28,67);ctx.quadraticCurveTo(38,67,50,60);ctx.closePath()});shape(null,()=>{ctx.moveTo(76,41);ctx.lineTo(77,41);ctx.moveTo(93,40);ctx.quadraticCurveTo(95,58,94,67)});
 }else{
  shape('#efd28c',()=>{for(let i=0;i<10;i++){const r=i%2?19:42,a=-Math.PI/2+i*Math.PI/5;const xx=50+Math.cos(a)*r,yy=50+Math.sin(a)*r;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.closePath()});
 }
 ctx.restore();
}
const W=1000,H=720;
const templates={blank:'Lienzo libre',flowers:'Tulipanes y lirios',bible:'Biblia y cruz',faith:'Corazón y paloma'};
function templatePaint(ctx,id){ctx.clearRect(0,0,W,H);ctx.fillStyle='#fffefa';ctx.fillRect(0,0,W,H);if(id==='flowers'){motif(ctx,'tulip',310,385,440,true);motif(ctx,'lily',690,355,400,true)}else if(id==='bible'){motif(ctx,'bible',370,360,490,true);motif(ctx,'cross',790,360,270,true)}else if(id==='faith'){motif(ctx,'heart',315,360,340,true);motif(ctx,'dove',690,360,400,true)}}
function validOp(o){return o&&((o.m==='stamp'&&MOTIFS.some(x=>x[0]===o.id)&&Number.isFinite(o.x)&&Number.isFinite(o.y))||(['pen','color','erase'].includes(o.m)&&Number.isFinite(o.w)&&o.w>0&&o.w<=100&&allowedColor(o.c)&&Array.isArray(o.p)&&o.p.length<=1600&&o.p.length>0&&o.p.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))))}
function drawOperation(ctx,o){
 ctx.save();
 if(o.m==='stamp'){motif(ctx,o.id,o.x,o.y,155,false);ctx.restore();return}
 const points=o.p;ctx.globalCompositeOperation=o.m==='erase'?'destination-out':'source-over';ctx.globalAlpha=o.m==='color'?.55:1;ctx.strokeStyle=o.c;ctx.fillStyle=o.c;ctx.lineWidth=o.w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
 if(points.length===1){ctx.arc(points[0][0],points[0][1],o.w/2,0,Math.PI*2);ctx.fill()}
 else{ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.stroke()}
 ctx.restore();
}
function board(key){
 const storageKey='draw:'+key,raw=read(storageKey,{});
 let data={template:Object.hasOwn(templates,raw?.template)?raw.template:'blank',ops:Array.isArray(raw?.ops)?raw.ops.filter(validOp).slice(0,400):[]};
 let mode='pen',color=colors[6][1],width=9,stamp='tulip',current=null,pointer=null,raf=0,history=[];
 const details=make('details','journal-board');details.open=data.ops.length>0||data.template!=='blank';details.append(make('summary','','Mi espacio creativo · dibuja, colorea y decora'));
 const inner=make('div','journal-board-inner'),hint=make('p','','Elige una herramienta y dibuja con el dedo, lápiz digital o ratón.');inner.append(hint);
 const row=make('div','journal-row'),modes=make('div','journal-row'),tools=[['pen','Lápiz'],['color','Colorear'],['erase','Borrador']]; 
 function pickMode(m){mode=m;modes.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));stickers.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(m==='stamp'&&b.dataset.stamp===stamp)));status.textContent=m==='stamp'?'Toca el lienzo para colocar el sticker.':''}
 tools.forEach(([m,title])=>{const b=button(title,()=>pickMode(m));b.dataset.mode=m;b.setAttribute('aria-pressed',String(mode===m));modes.append(b)});
 const status=make('div','journal-status');status.setAttribute('role','status');
 const stage=make('div','journal-stage'),bg=make('canvas'),ink=make('canvas','journal-ink');for(const c of [bg,ink]){c.width=W;c.height=H}
 bg.setAttribute('aria-hidden','true');ink.setAttribute('aria-label','Lienzo de dibujo');ink.setAttribute('role','img');stage.append(bg,ink);const bc=bg.getContext('2d'),ic=ink.getContext('2d');
 function repaint(){raf=0;ic.clearRect(0,0,W,H);data.ops.forEach(o=>drawOperation(ic,o));if(current)drawOperation(ic,current)}
 function schedulePaint(){if(!raf)raf=requestAnimationFrame(repaint)}
 function keepHistory(){history.push({template:data.template,ops:data.ops.slice()});if(history.length>20)history.shift()}
 function saveBoard(){const ok=persist(storageKey,data.ops.length||data.template!=='blank'?data:null);status.textContent=ok?'Decoración guardada.':'No se pudo guardar: espacio del navegador lleno. Guarda una copia antes de salir.';undo.disabled=history.length===0&&data.ops.length===0}
 const undo=button('Deshacer',()=>{if(history.length)data=history.pop();else if(data.ops.length)data.ops.pop();select.value=data.template;templatePaint(bc,data.template);repaint();saveBoard()});
 undo.disabled=!data.ops.length;
 const clear=button('Limpiar lienzo',()=>{if(!data.ops.length&&data.template==='blank')return;if(!confirm('¿Borrar las decoraciones de este lienzo? Tus anotaciones escritas permanecerán.'))return;keepHistory();data={template:'blank',ops:[]};select.value='blank';templatePaint(bc,data.template);repaint();saveBoard()});
 const select=make('select');select.setAttribute('aria-label','Ilustración para colorear');Object.entries(templates).forEach(([id,label])=>select.add(new Option(label,id)));select.value=data.template;select.onchange=()=>{keepHistory();data.template=select.value;templatePaint(bc,data.template);saveBoard()};
 row.append(select,undo,clear);
 const colorRow=make('div','journal-row');colorRow.append(palette(color,c=>{color=c;if(mode==='erase'||mode==='stamp')pickMode('pen')}));
 const widthLabel=make('label','','Grosor ');widthLabel.style.cssText='display:flex;align-items:center;gap:6px;margin:0;font-size:14px';const range=make('input');range.type='range';range.min='4';range.max='40';range.value=String(width);range.setAttribute('aria-label','Grosor del trazo');range.oninput=()=>{width=Number(range.value)};widthLabel.append(range);colorRow.append(widthLabel);
 const stickers=make('div','journal-stickers');stickers.setAttribute('aria-label','Stickers cristianos');for(const [id,label] of MOTIFS){const b=button('',()=>{stamp=id;pickMode('stamp')});b.dataset.stamp=id;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','Sticker '+label);const c=make('canvas','journal-sticker-icon');c.width=60;c.height=60;c.setAttribute('aria-hidden','true');motif(c.getContext('2d'),id,30,30,55,false);b.append(c,document.createTextNode(label));stickers.append(b)}
 function point(e){const r=ink.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(W,(e.clientX-r.left)*W/r.width))),Math.round(Math.max(0,Math.min(H,(e.clientY-r.top)*H/r.height)))]}
 ink.addEventListener('pointerdown',e=>{if(pointer!==null||e.button!==0)return;e.preventDefault();if(data.ops.length>=400){status.textContent='Este lienzo alcanzó su límite. Deshaz o limpia algunos trazos.';return}const pos=point(e);if(mode==='stamp'){keepHistory();data.ops.push({m:'stamp',id:stamp,x:pos[0],y:pos[1]});repaint();saveBoard();return}pointer=e.pointerId;ink.setPointerCapture(pointer);current={m:mode,c:color,w:mode==='color'?Math.min(100,width*2.7):mode==='erase'?Math.min(100,width*2):width,p:[pos]};schedulePaint()});
 ink.addEventListener('pointermove',e=>{if(e.pointerId!==pointer||!current)return;e.preventDefault();const p=point(e),prev=current.p[current.p.length-1];if(current.p.length<1600&&(Math.abs(p[0]-prev[0])+Math.abs(p[1]-prev[1])>2)){current.p.push(p);schedulePaint()}});
 function finish(e){if(e.pointerId!==pointer||!current)return;keepHistory();data.ops.push(current);current=null;pointer=null;repaint();saveBoard()}
 ink.addEventListener('pointerup',finish);ink.addEventListener('pointercancel',finish);ink.addEventListener('lostpointercapture',finish);
 inner.append(modes,colorRow,row,stickers,stage,status);details.append(inner);templatePaint(bc,data.template);repaint();return details;
}
function mount(){
 currentSelection=null;entries=new Map();observers.forEach(x=>x.disconnect());observers=[];ROOT.querySelectorAll('.journal-toolbar').forEach(e=>e.remove());
 if(section===14||section===12)return;
 const scope=scopeFor();
 const notes=Array.from(ROOT.querySelectorAll('textarea'));
 notes.forEach((t,i)=>wrapNote(t,t.dataset.noteKey||scope+':'+i));
 Array.from(ROOT.querySelectorAll('p,h3,h4,small')).filter(el=>!el.closest('.journal-board,.journal-toolbar,.book-map,.month-banner')&&Array.from(el.querySelectorAll('*')).every(x=>['STRONG','EM','B','I'].includes(x.tagName))&&el.id!=='status').forEach((el,i)=>wrapStatic(el,scope+':'+i));
 const heading=ROOT.querySelector('#status');heading.after(toolbar());
 ROOT.querySelectorAll('.journal-board').forEach(e=>e.remove());
 if(section===2){let pages=Array.from(ROOT.querySelectorAll('section.study-page')).filter(p=>!p.classList.contains('book-map'));if(pages.length){pages.forEach((p,i)=>p.append(board(scope+':page-'+(i+1))));return}}
 const target=[3,11,13].includes(section)?ROOT.querySelector('section.devotional-page')||ROOT:ROOT;target.append(board(scope));
}
const baseRender=render;render=function(){baseRender();mount()};
ROOT.addEventListener('change',e=>{if((section===11||section===13)&&e.target instanceof HTMLSelectElement&&e.target.parentElement===ROOT)mount()});
mount();
})();

