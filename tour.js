/* MISTBAY TOUR: course selector, real centerline previews & per-car garage. */
(()=>{'use strict';
const $=id=>document.getElementById(id), group=attr=>Array.from(document.querySelectorAll('[data-'+attr+']')),
 routes=['bay','coast','ridge','campus'], labels=['环湖公路','海风快速路','山城梯田','南信大'],
 models=['r6','ev','rs','c2','gt9','t4','mcl','rev'],
 names=Object.freeze({r6:'汐锋 R6',ev:'霆岳 E3',rs:'岚隼 S',c2:'鸣砂 C2',gt9:'霜隼 GT9',t4:'曜巡 T4',mcl:'迈凯伦 765LT',rev:'大牛 Revuelto'}), levels=['club','sport','pro'], grades=['轻松','标准','竞速'],
 specs=['均衡 GT · 高速延伸','电动四门 · 强起步与回收','轻量双座 · 灵敏转向','中置敞篷 · 轻盈入弯','后置硬顶 · 高速下压力','四门轿跑 · 稳健长途','双涡轮 V8 · 主动尾翼','混动 V12 · 峰值动力'],
 KEY='mistbay.tour.v2.entry';
// A single opening recommendation, only for a completely new garage. A prior
// garage, lap file or partially readable game profile keeps its old fallback.
let settings={},first=false;
try{
 const raw=localStorage.getItem(KEY);
 if(raw!==null)settings=JSON.parse(raw)||{};
 else{
  first=true;
  for(let i=0;i<localStorage.length;i++){
   if(/^mistbay[._-]/i.test(localStorage.key(i)||'')){first=false;break}
  }
 }
}catch{first=false}
const available=m=>models.slice(0,3).includes(m)||!!window.WBCoach?.[m]?.details;
const campusOpening=first&&!!window.WBCampus&&available('c2');
const route=routes.includes(settings.route)&&(settings.route!=='campus'||window.WBCampus)?settings.route:(campusOpening?'campus':'bay'),
 model=models.includes(settings.model)&&available(settings.model)?settings.model:(campusOpening?'c2':'r6'),
 level=levels.includes(settings.level)?settings.level:'sport',laps=[1,2,3].includes(settings.laps)?settings.laps:1;
const coats={r6:0,ev:4,rs:2,c2:0,gt9:0,t4:0,mcl:0,rev:0};
for(const m of models)if([0,1,2,3,4].includes(settings.coats?.[m]))coats[m]=settings.coats[m];
const state={route,model,level,laps,coats};
function store(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch{}}
function paint(color){coats[state.model]=color;store()}
function loadCourse(id,scene,renderer){
 if(id==='campus')return WBCampus.create(scene,renderer);
 if(id==='bay'){
  const t=WBWorld.create(scene,renderer);
  if(scene&&window.WBProps)WBProps.create({scene,track:t});
  return t
 }
 return WBRoutes.create(id,scene,renderer)
}
function outline(t){
 const points=[];
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 for(let i=0;i<185;i++){
  const {x,z}=t.at(i*t.length/185);x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z);points.push([x,z])
 }
 const scale=Math.min(60/(x1-x0),38/(z1-z0));
 const map=points.map(([x,z])=>[+(32+scale*(x-(x1+x0)/2)).toFixed(1),+(21+scale*(z-(z1+z0)/2)).toFixed(1)]);
 return '<svg viewBox="0 0 64 42"><path d="M'+map.join('L')+'Z"/><circle r="2.8" fill="currentColor" stroke="none" cx="'+map[0][0]+'" cy="'+map[0][1]+'"/></svg>'
}
function refresh(c){
 if(!c)return;
 const race=c.mode==='race',free=c.mode==='free',idx=routes.indexOf(c.route);
 for(const k of ['route','model','laps','level'])for(const b of group(k)){
  const on=b.dataset[k]===String(c[k]);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))
 }
 $('spec').textContent=specs[models.indexOf(c.model)];
 $('difficulty').hidden=!race;$('rounds').hidden=free;$('tuning').hidden=free;
 $('routeName').textContent=labels[idx]+' '+String(idx+7).padStart(2,'0');
 $('distance').textContent=(c.track.length*.001).toFixed(2)+' KM';
 $('trip').textContent=free?'沿途慢游  ·  P 定格拍照':('全程 '+(c.track.length*.001*c.laps).toFixed(2)+' km  ·  '+
  (race?grades[levels.indexOf(c.level)]+'对手  ·  '+c.laps+' 圈':'单人计时  ·  '+c.laps+' 圈'));
 c.refreshAccess?.();store()
}
function init(c,changeCourse,changeCar){
 group('route').forEach((b,i)=>{
  const id=b.dataset.route;if(id==='campus'&&!window.WBCampus){b.hidden=true;return}
  const t=c.route===id?c.track:loadCourse(id);
  b.innerHTML=outline(t)+'<span>'+labels[i]+'<small>'+(t.length*.001).toFixed(2)+' KM</small></span>';
  b.onclick=async()=>{if(c.route===id)return;state.route=c.route=id;await changeCourse(id);refresh(c)}
 });
 group('model').forEach(b=>{if(!available(b.dataset.model))b.hidden=true});
 group('model').forEach(b=>b.onclick=()=>{
  const m=b.dataset.model;if(c.model===m||!available(m))return;
  c.model=state.model=m;changeCar(m,coats[m]);refresh(c)
 });
 group('laps').forEach(b=>b.onclick=()=>{state.laps=c.laps=+b.dataset.laps;refresh(c)});
 group('level').forEach(b=>b.onclick=()=>{state.level=c.level=b.dataset.level;refresh(c)});
 refresh(c)
}
window.WBTour={state,paint,loadCourse,init,refresh,models,names};
})()