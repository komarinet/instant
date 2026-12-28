'use strict';
const $=s=>document.querySelector(s);
const names={igari02:'猪狩 俊基・現行',kagami:'各務 栞',hiragi01:'柊 千華',shiina:'椎名 護',urashiina:'椎名 護・裏',eiji:'椎名 衛二',uraeiji:'椎名 衛二・裏',tadashige:'椎名 忠重',jingu:'神宮寺 恒成',kagejingu:'神宮寺 恒成・影',nurse:'桧山 ひより',hir_sokolov:'ソコロフ',hir_sokolov_shadow:'ソコロフ・影',cap:'ジョン・サクラダ',cap01:'ジョン・サクラダ・別形態',monban:'門番',casinoboss:'カジノオーナー',kagekagami:'各務 栞・影',godai:'G・O・D・A・I',godaimo:'G・O・D・A・I・別形態',yamata:'ヤマタノオロチ',new:'猪狩 俊基・新'};
const referenceId='igari02';
const baseId=id=>advVariants[id]??id;
const castMeta=id=>id==='new'?{center:437,crown:10,foot:1765,cm:178}:advCast[baseId(id)+'.webp'];
const faces='基本 微笑 爆笑 安堵 驚愕 苦悶 不安 激怒 混乱 発言 思案 驚き 焦り 蒼白 決意 不敵'.split(' ');
const canvas=$('canvas'),ctx=canvas.getContext('2d'),params=new URLSearchParams(location.search);
let trio=params.has('center'),full=params.get('mode')==='full',generation=0;
const pressed=(el,v)=>el.setAttribute('aria-pressed',String(v));
const on=el=>el.getAttribute('aria-pressed')==='true';
const num=i=>String(i).padStart(2,'0');
const scaleStorage='recauses.compare.scales.v1';
const scales=Object.create(null);
const validScale=value=>Number.isFinite(Number(value))?Math.min(180,Math.max(50,Math.round(Number(value)))):100;
function loadScales(values){
 for(const [id,value] of Object.entries(values??{}))if(Object.hasOwn(names,id)&&id!==referenceId)scales[id]=validScale(value);
}
try{
 if(params.has('scales')){
   const raw=params.get('scales').split(',').filter(Boolean);
   loadScales(Object.fromEntries(raw.map(entry=>entry.split(':'))));
 }else loadScales(JSON.parse(localStorage.getItem(scaleStorage)||'{}'));
}catch{}
const scaleFor=id=>id===referenceId?100:scales[id]??100;
function saveScales(){
 try{localStorage.setItem(scaleStorage,JSON.stringify(scales))}catch{}
}
function setScale(id,value){
 if(id===referenceId)return;
 const next=validScale(value);
 if(next===100)delete scales[id];else scales[id]=next;
 saveScales();
 slots.forEach(s=>s.syncScale());
 render();
}
function scaleSummary(){
 return Object.entries(names).map(([id,name])=>name+'：'+scaleFor(id)+'%'+(id===referenceId?'（基準）':'')).join('\n');
}
const slots=['left','right','center'].map((side,i)=>{
 const box=document.createElement('article');
 const label=['左','右','中'][i];
 box.innerHTML='<div class="row"><b></b><button aria-pressed="false">反転</button></div><select aria-label="'+label+'の人物"></select><select aria-label="'+label+'の表情"></select><div class="actor-scale"><div class="scale-heading"><label>倍率</label><strong class="scale-value" aria-live="polite">100%</strong></div><input type="range" min="50" max="180" step="1" value="100" aria-label="'+label+'の人物の倍率"><button type="button" class="scale-reset">100%に戻す</button></div>';
 $('#pair').append(box);
 const [actor,face]=box.querySelectorAll('select'),flip=box.querySelector('button');
 const bar=box.querySelector('input'),value=box.querySelector('.scale-value'),reset=box.querySelector('.scale-reset');
 function syncScale(){
  const fixed=actor.value===referenceId;
  bar.value=scaleFor(actor.value);
  value.textContent=bar.value+'%'+(fixed?' 固定':'');
  bar.disabled=fixed;reset.disabled=fixed;
  box.classList.toggle('reference',fixed);
 }
 for(const [id,name] of Object.entries(names))actor.add(new Option(name,id));
 function set(id,index,mirror){
  actor.value=Object.hasOwn(names,id)?id:[referenceId,'shiina','hiragi01'][i];
  const {rows,cols}=advPortraitGrid(actor.value+'.webp');
  face.length=0;
  for(let j=0;j<rows*cols;j++)face.add(new Option(num(j)+' '+(['new','igari02'].includes(actor.value)?faces[j]:'表情'),j));
  face.selectedIndex=index>=0&&index<face.length?Number(index):0;
  pressed(flip,mirror);
  syncScale();
 }
 set(params.get(side),params.get(side+'Face'),params.has(side+'Flip'));
 actor.onchange=()=>{set(actor.value,0,on(flip));render()};
 face.onchange=render;
 flip.onclick=()=>{pressed(flip,!on(flip));render()};
 bar.oninput=()=>setScale(actor.value,bar.value);
 reset.onclick=()=>setScale(actor.value,100);
 return {actor,face,flip,set,label,side,syncScale,b:box.querySelector('b'),read:()=>[actor.value,face.selectedIndex,on(flip)]};
});
const cache=new Map();
function load(src){
 if(!cache.has(src)){
  const img=new Image();img.src=src;
  cache.set(src,img.decode().then(()=>img).catch(e=>{cache.delete(src);throw e}));
  if(cache.size>5)cache.delete(cache.keys().next().value);
 }
 return cache.get(src);
}
// Preview-only proportions. The same fixed landmarks apply to every expression.
let head=[10,15].includes(Number(params.get('head')))?Number(params.get('head')):0;
const controls=document.querySelectorAll('#heads button');
for(const button of controls)button.onclick=()=>{head=+button.dataset.size;render()};
const variants=new WeakMap();
function proportion(img,meta,amount){
 if(!amount)return img;
 const previous=variants.get(img);
 if(previous?.amount===amount)return previous.canvas;
 const canvas=document.createElement('canvas');
 canvas.width=img.width;canvas.height=img.height;
 const c=canvas.getContext('2d');
 const {center,crown}=meta,chin=251,waist=830;
 const factor=1+amount/100;
 const drop=(chin-crown)*(factor-1);
 const join=chin+drop;
 // Keep the face isotropic. Ease width into collar, distribute vertical
 // displacement over the torso. Trouser legs and feet keep original pixels.
 for(let y=0;y<waist;y++){
  const v=y+.5;
  const src=v<join?crown+(v-crown)/factor:v-drop*(waist-v)/(waist-join);
  const t=Math.max(0,Math.min(1,(src-224)/80));
  const xScale=1+(factor-1)*(1-t*t*(3-2*t));
  c.drawImage(img,0,Math.max(0,src-.5),img.width,1,center*(1-xScale),y,img.width*xScale,1);
 }
 c.drawImage(img,0,waist,img.width,img.height-waist,0,waist,img.width,img.height-waist);
 variants.set(img,{amount,canvas});
 return canvas;
}
async function frame(id,index,mirror){
 const fresh=id==='new',key=id+'.webp';
 const meta=castMeta(id);
 const custom=!full&&!index&&advCustomPose.has(key);
 const path=fresh?'../igari-preview/png/'+num(index)+'.png':'../img/'+(full?'portraits/'+baseId(id)+'.webp':(custom?'poses/':'')+key)+'?v=3';
 const whole=full||fresh;
 const img=await load(path);
 if(!whole)return {...advFrame(key,index,img,custom?img:null),mirror,id};
 return {img:fresh?proportion(img,meta,head):img,mirror,meta,id};
}
function paint(pair){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 const ratio=Math.min(3,devicePixelRatio);
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 ctx.setTransform(ratio,0,0,ratio,0,0);
 ctx.imageSmoothingQuality="high";
 const floor=full?0:advFloor,baseline=full?h*.96:h;
 const d=(full?Math.min(h/230,w/145):advPixelsPerCm(w,h))*$('#zoom').value/100;
 const y=cm=>baseline-(cm-floor)*d;
 if(on($('#grid'))){
  ctx.fillStyle='#121927c9';ctx.fillRect(0,0,31,h);
  ctx.font='11px system-ui';ctx.fillStyle='white';ctx.strokeStyle='#ffffff85';
  for(let cm=floor;cm<=240;cm+=10){
   if(y(cm)<0)break;
   ctx.fillText(cm,4,y(cm)-3);ctx.beginPath();ctx.moveTo(0,y(cm)-.5);ctx.lineTo(w,y(cm)-.5);ctx.stroke();
  }
 }
 const offset=Math.min(w*.24,h*.4)*$('#gap').value/24;
 pair.forEach(({img,mirror,meta,sx,sy,sWidth,sHeight,cm,id},i)=>{
  const factor=scaleFor(id)/100;
  ctx.save();ctx.translate(w/2+[-offset,offset,0][i],baseline);if(mirror)ctx.scale(-1,1);
  // Scale uniformly around the lower horizontal anchor. The ADV bottom
  // and the ground line in full-body mode stay fixed for every factor.
  if(meta){
   const scale=d*(meta.cm??165)/(meta.foot-meta.crown)*factor;
   ctx.drawImage(img,-meta.center*scale,floor*d*factor-meta.foot*scale,img.width*scale,img.height*scale);
  }else{
   const height=cm*d*factor,width=sWidth*height/sHeight;
   ctx.drawImage(img,sx,sy,sWidth,sHeight,-width/2,-height,width,height);
  }
  ctx.restore();
 });
 // Show the common baseline independently of individual magnification.
 ctx.strokeStyle='#79ead4aa';ctx.lineWidth=1;ctx.beginPath();
 ctx.moveTo(0,baseline-.5);ctx.lineTo(w,baseline-.5);ctx.stroke();
}
let active;
async function render(){
 const token=++generation;
 const url=new URLSearchParams({mode:full?'full':'adv'});
 pressed($('#adv'),!full);pressed($('#full'),full);
 pressed($('#three'),trio);
 $('#three').textContent=trio?'2人に戻す':'3人表示';
 $('#pair').classList.toggle('trio',trio);
 slots[2].actor.closest('article').hidden=!trio;
 const visible=slots.slice(0,trio?3:2);
 $("#heads").style.display=visible.some(s=>s.actor.value==="new")?"flex":"none";
 controls.forEach(b=>pressed(b,+b.dataset.size===head));
 if(head)url.set("head",head);
 const heights=visible.map(s=>{
  const [id,index,mirror]=s.read();
  const cm=castMeta(id).cm;
  url.set(s.side,id);url.set(s.side+'Face',index);if(mirror)url.set(s.side+'Flip',1);
  s.b.textContent=s.label+'　'+(id===referenceId?'基準':cm?cm+' cm':'縮尺外');
  s.syncScale();
  s.face.disabled=full&&id!=='new';
  s.face.hidden=s.face.disabled;
  return cm;
 });
 const diff=heights[0]-heights[1];
 $('#info').textContent='現行猪狩 100% 固定｜'+(full?'全身：足元固定（影・別形態は基本全身絵）':'ADV：下端固定')+'｜倍率は同じ人物の全表情で共通。';
 url.set('scales',Object.entries(scales).filter(([id,value])=>value!==100&&id!==referenceId).map(([id,value])=>id+':'+value).join(','));
 for(const id of ['bg','zoom','gap'])url.set(id,$('#'+id).value);
 if(on($('#grid')))url.set('grid',1);
 history.replaceState(null,'','?'+url);
 const bg=$('#bg').value;
 $('figure').style.background=bg==='dark'?'#25293b':bg?'url(../img/'+bg+'.webp) center / cover':'';
 $('output').textContent='読み込み中…';
 try{
  const pair=await Promise.all(visible.map(s=>frame(...s.read())));
  if(token!==generation)return;
  active=pair;paint(pair);$('output').textContent='';
 }catch(e){if(token===generation){active=null;ctx.clearRect(0,0,canvas.width,canvas.height);$('output').textContent='画像の読み込みに失敗・タップで再試行'}}
}
$('output').onclick=render;
$('#three').onclick=()=>{trio=!trio;render()};
$('#swap').onclick=()=>{const [a,b]=slots.map(s=>s.read());slots[0].set(...b);slots[1].set(...a);render()};
$('#adv').onclick=()=>{full=false;render()};
$('#full').onclick=()=>{full=true;render()};
$('#grid').onclick=()=>{pressed($('#grid'),!on($('#grid')));render()};
pressed($('#grid'),params.has('grid'));
for(const id of ['bg','zoom','gap']){
 const field=$('#'+id);
 if(params.has(id))field.value=params.get(id);
 field.oninput=()=>{cancelAnimationFrame(field.pending);field.pending=requestAnimationFrame(render)};
}
$('#reset').onclick=()=>location.assign(location.pathname);
$('#reference').onclick=()=>{slots[0].set(referenceId,0,false);render()};
$('#resetScales').onclick=()=>{Object.keys(scales).forEach(id=>delete scales[id]);saveScales();slots.forEach(s=>s.syncScale());render()};
$('#copyScales').onclick=async()=>{
 const text=scaleSummary();
 try{await navigator.clipboard.writeText(text);$('#copyScales').textContent='倍率をコピーしました';setTimeout(()=>$('#copyScales').textContent='倍率一覧をコピー',1600)}
 catch{prompt('倍率一覧',text)}
};
$('#share').onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href);$('#share').textContent='コピーしました';setTimeout(()=>$('#share').textContent='比較リンクをコピー',1600)}
 catch{prompt('比較リンク',location.href)}
};
new ResizeObserver(()=>{if(active)paint(active)}).observe(canvas);
render();
