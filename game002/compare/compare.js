'use strict';
const $=s=>document.querySelector(s);
const names={new:'猪狩 俊基・新',kagami:'各務 栞',hiragi01:'柊 千華',igari02:'猪狩 俊基・現行',shiina:'椎名 護',eiji:'椎名 衛二',tadashige:'椎名 忠重',jingu:'神宮寺 恒成',nurse:'桧山 ひより',hir_sokolov:'ソコロフ',cap:'ジョン・サクラダ',monban:'門番',casinoboss:'カジノオーナー',godai:'G・O・D・A・I',yamata:'ヤマタノオロチ'};
const faces='基本 微笑 爆笑 安堵 驚愕 苦悶 不安 激怒 混乱 発言 思案 驚き 焦り 蒼白 決意 不敵'.split(' ');
const canvas=$('canvas'),ctx=canvas.getContext('2d'),params=new URLSearchParams(location.search);
let trio=params.has('center'),full=params.get('mode')==='full',generation=0;
const pressed=(el,v)=>el.setAttribute('aria-pressed',String(v));
const on=el=>el.getAttribute('aria-pressed')==='true';
const num=i=>String(i).padStart(2,'0');
const slots=['left','right','center'].map((side,i)=>{
 const box=document.createElement('article');
 const label=['左','右','中'][i];
 box.innerHTML='<div class="row"><b></b><button aria-pressed="false">反転</button></div><select aria-label="'+label+'の人物"></select><select aria-label="'+label+'の表情"></select>';
 $('#pair').append(box);
 const [actor,face]=box.querySelectorAll('select'),flip=box.querySelector('button');
 for(const [id,name] of Object.entries(names))actor.add(new Option(name,id));
 function set(id,index,mirror){
  actor.value=Object.hasOwn(names,id)?id:['new','kagami','hiragi01'][i];
  const {rows,cols}=advPortraitGrid(actor.value+'.webp');
  face.length=0;
  for(let j=0;j<rows*cols;j++)face.add(new Option(num(j)+' '+(['new','igari02'].includes(actor.value)?faces[j]:'表情'),j));
  face.selectedIndex=index>=0&&index<face.length?Number(index):0;
  pressed(flip,mirror);
 }
 set(params.get(side),params.get(side+'Face'),params.has(side+'Flip'));
 actor.onchange=()=>{set(actor.value,0,on(flip));render()};
 face.onchange=render;
 flip.onclick=()=>{pressed(flip,!on(flip));render()};
 return {actor,face,flip,set,label,side,b:box.querySelector('b'),read:()=>[actor.value,face.selectedIndex,on(flip)]};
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
 const meta=fresh?{center:437,crown:10,foot:1765,cm:178}:advCast[key];
 const custom=!full&&!index&&advCustomPose.has(key);
 const path=fresh?'../igari-preview/png/'+num(index)+'.png':'../img/'+(full?'portraits/':custom?'poses/':'')+key+'?v=3';
 const whole=full||fresh;
 const img=await load(path);
 if(!whole)return {...advFrame(key,index,img,custom?img:null),mirror};
 return {img:fresh?proportion(img,meta,head):img,mirror,meta};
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
 pair.forEach(({img,mirror,meta,sx,sy,sWidth,sHeight,cm},i)=>{
  ctx.save();ctx.translate(w/2+[-offset,offset,0][i],baseline);if(mirror)ctx.scale(-1,1);
  if(meta){
   const scale=d*(meta.cm??165)/(meta.foot-meta.crown);
   ctx.drawImage(img,-meta.center*scale,floor*d-meta.foot*scale,img.width*scale,img.height*scale);
  }else{
   const height=cm*d,width=sWidth*height/sHeight;
   ctx.drawImage(img,sx,sy,sWidth,sHeight,-width/2,-height,width,height);
  }
  ctx.restore();
 });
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
  const cm=id==='new'?178:advCast[id+'.webp'].cm;
  url.set(s.side,id);url.set(s.side+'Face',index);if(mirror)url.set(s.side+'Flip',1);
  s.b.textContent=s.label+'　'+(cm?cm+' cm':'縮尺外');
  s.face.disabled=full&&id!=='new';
  s.face.hidden=s.face.disabled;
  return cm;
 });
 const diff=heights[0]-heights[1];
 $('#info').textContent=(heights.includes(null)?'オロチは縮尺外':trio?'最大身長差 '+(Math.max(...heights)-Math.min(...heights))+' cm':diff?(diff>0?'左':'右')+'が '+Math.abs(diff)+' cm 高い':'同じ身長')+'　｜　'+(full?'既存の全身絵は固定ポーズ':'地上70 cm から表示');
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
$('#share').onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href);$('#share').textContent='コピーしました';setTimeout(()=>$('#share').textContent='比較リンクをコピー',1600)}
 catch{prompt('比較リンク',location.href)}
};
new ResizeObserver(()=>{if(active)paint(active)}).observe(canvas);
render();
