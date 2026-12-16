/* MISTBAY • ROAD BOOK.  A real-time director for the same scene and cars as the playable race.
   Locations are centre-line distances; the optional hand-over only spawns a free drive.
   No video files, networking or alterations to lap timing. */
(()=>{
'use strict';
const {sin,cos,abs,max,min,PI,atan}=Math;
const T=window.THREE, $=id=>document.getElementById(id), clamp=(x,a=0,b=1)=>max(a,min(x,b));
const film=[
 // Name      camera     seconds    road coordinates (bay, coast, ridge)      nominal speed
 ['临风','lead',        4.6, [415,1240,149],                       24],
 ['就位','portrait',    3.1, [520,1384,282],                       21],
 ['并驱','twin',        4.4, [589,1460,454],                       25],
 ['俯瞰','drone',       4.1, [758,1610,856],                       30],
 ['逐影','near',        4.0, [1438,2020,1370],                     27],
 ['过弯','cockpit',     3.7, [1555,2155,1620],                     26],
 ['流光','flank',       3.6, [1770,2580,2165],                     26],
 ['过境','pass',        3.4, [1945,3260,3000],                     23],
 ['远山','village',     4.0, [2075,3470,3474],                     18],
 ['檐下','street',      3.8, [2147,3548,3546],                     18],
 ['心跳','dial',        2.8, [2310,3750,3870],                     21],
 ['归途','sweep',       5.0, [2768,4680,4450],                     30]
];
const carName=m=>window.WBTour?.names?.[m]||'赛车',paths={bay:0,coast:1,ridge:2,campus:3};
// The campus route's landmarks use the same x,z coordinates as the map. These
// shots show the arches, radar dome and tower as built, without baked images.
const college=[
 ['东苑东门',3750,17.5],['启程',52,20],['气象楼',163,20],['风云操场',550,26],
 ['图书馆',716,22],['天鹅湖南岸',967,23],['西苑晴光',1092,24],['操场弯道',1490,21],
 ['天鹅湖',2188,16],['长望塔',2420,22],['东苑市集',2870,21],['归校',3690,25.6]
];
const smooth=u=>u*u*(3-2*u);
function setup(ctx,cb){
 const overlay=$('book'),shell=$('shell'),meter=$('bookMeter'), place=$('bookPlace'), cnt=$('bookIndex'), pauseKey=$('bookHold');
 const eye=new T.Vector3(),aim=new T.Vector3(),orient=new T.Euler(0,0,0,'YXZ');
 let active=false,portrait=false,onHold=false,shot=0,t=0,k=0,tag='',v='chase',pos=0,F=45,near=.055,cut=false;
 let companion,shoreAzimuth=0;
 const driver=window.WBDriver;
 const isCampus=()=>ctx.route==='campus',time=()=>film[shot][2];
 const getLoc=()=>isCampus()?college[shot][1]:film[shot][3][paths[ctx.route]];
 const pace=()=>isCampus()?college[shot][2]:film[shot][4]*(ctx.route==='coast'?1.15:1);
 function hold(state){
  onHold=state;ctx.tourHold=state;pauseKey.textContent=state?'继续':'暂停';pauseKey.setAttribute('aria-pressed',String(state));
 }
 function select(i){
  t=0;shot=(i+film.length)%film.length;tag='';cut=true;
  if(isCampus()&&shot===5){
   // Choose the nearer side of the third bird's swimming axis ONCE per cut.
   // Re-selecting every frame would switch banks near the angular seam.
   const phase=2*(Math.atan2(7.4,1.2)+.055*ctx.clock-.54);
   shoreAzimuth=.5*Math.atan2(sin(phase),cos(phase));
  }
  cnt.textContent=portrait?'DRIVER  /  '+carName(ctx.model):String(7+paths[ctx.route]).padStart(2,'0')+'   /   '+String(shot+1).padStart(2,'0')+' — '+film.length;
  $('bookTake').hidden=portrait||ctx.canDrive?.()===false;
  meter.hidden=portrait;
  $('bookTitle').textContent=portrait?'车手近景':isCampus()?college[shot][0]:film[shot][0];
  const kind=film[shot][1];
  overlay.dataset.shot=kind;
 }
 function show(e,asPortrait=false){
  if(active||ctx.phase!=='menu'||!$('keys').hidden||!$('load').hidden)return;
  active=true;portrait=asPortrait;ctx.touring=true;ctx.tourDriver=portrait;ctx.view='chase';
  companion=ctx.rivals[ctx.model==='ev'?0:1];
  overlay.hidden=false;shell.hidden=true;document.body.classList.add('reel');
  $('bookKeys').hidden=portrait;$('bookHold').hidden=portrait;
  $('bookExit').textContent='返回车库';
  $('bookHint').textContent=portrait?'H / ESC':ctx.canDrive?.()===false?'仅预览 · V / ESC':'V / ESC';
  $('bookQuiet').hidden=!$('mute').classList.contains('muted');
  select(portrait?1:0);hold(false);
  cb.engage(e,portrait);advance(0);
 }
 function end(take=false,e=null){
  if(!active)return;
  const p=ctx.player,spot={s:p.s,d:p.d,speed:clamp(p.speed,6.0,13.5)};
  take=take&&ctx.canDrive?.()!==false;
  active=false;ctx.touring=false;ctx.tourDriver=false;hold(false);overlay.hidden=true;
  document.body.classList.remove('reel');ctx.rivals.forEach(a=>a.root.visible=false);
  cb.release(take?spot:null,e);
 }
 function step(n){
  if(portrait)return;
  select(shot+n); advance(0);
 }
 function keys(e){
  const c=e.code;
  if(!active){
   if(ctx.phase==='menu' && $('keys').hidden && (c==='KeyH'||c==='KeyV')){
    if(!e.repeat)show(e,c==='KeyH');return true;
   }
   return false
  }
  if(c==='KeyM'||c==='KeyF')return false;
  if(e.repeat)return true;
  if(c==='Escape'||c==='KeyH'||c==='KeyV')end();
  else if(c==='Enter'||c==='NumpadEnter'){
   if(document.activeElement?.tagName==='BUTTON'&&overlay.contains(document.activeElement))
    document.activeElement.click();
   else if(portrait||ctx.canDrive?.()!==false)end(!portrait,e)
  }else if(!portrait){
   if(c==='Space')hold(!onHold);
   if(c==='ArrowRight'||c==='KeyC')step(1);
   if(c==='ArrowLeft')step(-1)
  }
  return true;
 }
 function actor(a,s,lane,speed,brake){
  const q=ctx.track.at(s), yaw=q.yaw, slope=q.pitch||0;
  a.x=q.x+cos(yaw)*lane; a.z=q.z-sin(yaw)*lane;a.s=q.s;a.y=q.y;
  a.d=lane;a.pitch=slope;a.yaw=yaw;a.speed=speed;
  a.vx=-sin(yaw)*speed;a.vz=-cos(yaw)*speed;
  a.yawRate=speed*q.curve;a.lateralG=speed*a.yawRate/9.81;
  a.roll=clamp(a.lateralG*.036,-.042,.042);
  a.steer=atan(q.curve*(ctx.drive.profiles[a.model]?.wheelbase||2.68));
  a.brake=brake;a.throttle=brake?0:.36+.21*sin(t*1.43);
  a.gear=a.model==='ev'?1:(speed<15?1:speed<25?2:speed<35?3:4);
  a.rpm=clamp(850+speed*6750/(8+10*a.gear),920,7190);
  if(a.model==='mcl'||a.model==='rev'){
   const tune=ctx.drive.profiles[a.model],points=tune?.shiftAt;
   if(Array.isArray(points)&&points.length>=3){
    a.gear=1;while(a.gear<points.length-1&&speed>=points[a.gear])a.gear++;
    const redline=tune.redline||7500,idle=tune.idleRPM||900;
    a.rpm=clamp((redline-220)*speed/Math.max(.01,points[a.gear]),idle,redline);
   }
  }
  a.power=.37*a.throttle;a.regen=brake*.64;a.motorRPM=speed*209;
  return q
 }
 function advance(dt){
  if(!active)return;
  if(!onHold&&!document.hidden)t+=dt;
  if(!portrait&&t>=time())select(shot+1);
  const p=ctx.player,kind=film[shot][1];
  if(!portrait){
   k=clamp(t/time());const speed=pace();
   pos=getLoc()+speed*t;
   const lane=1.52+.28*sin(pos*.018);
   const q=actor(p,pos,lane,speed,clamp((abs(ctx.track.at(pos+14).curve)-.009)*55,0,.4));
   let gap=-9-speed*.12+1.7*sin(t);
   if(kind==='lead')gap=-10+4.6*k;
   if(kind==='twin')gap=11-17*k;
   if(kind==='drone'||kind==='village')gap=8+5*k;
   if(kind==='near'||kind==='cockpit')gap=12+5*sin(k*2.2);
   if(kind==='sweep')gap=-7+19*k;
   if(kind==='pass')gap=-5-4*k;
   actor(companion,pos+gap,-2.07+.22*sin(pos*.02),speed+(kind==='twin'?-3.9:0),p.brake);
   companion.root.visible=kind!=='portrait'&&kind!=='dial'&&kind!=='flank'&&kind!=='street';
   if(q.zone!==tag){tag=q.zone;place.textContent=tag+'  ·  '+carName(ctx.model)}
   meter.firstElementChild.style.transform='scaleX('+((shot+k)/film.length)+')';
  }else if(!tag){tag=ctx.track.at(p.s).zone;place.textContent=tag}
  v=kind==='dial'||(kind==='cockpit'&&!(isCampus()&&shot===5))?'cockpit':'chase';ctx.view=v;
 }
 function pose(camera,lens){
  const p=ctx.player,kind=film[shot][1],u=smooth(k),a=camera.aspect;
  const sz=ctx.model==='ev'?1.10:ctx.model==='rs'?.944:ctx.model==='t4'?1.09:ctx.model==='c2'?.951:ctx.model==='gt9'?.988:1;
  function local(dst,x,y,z){
   orient.set(p.pitch||0,p.yaw,p.roll||0,'YXZ');
   dst.set(x,y,z).applyEuler(orient).add(p)
  }
  function road(dst,s,lane,h){
   const q=ctx.track.at(s);
   dst.set(q.x+lane*cos(q.yaw),q.y+h,q.z-lane*sin(q.yaw))
  }
  // Frame vertical extents, not an arbitrary look-at point: the travelling car and
  // tall radar domes must both remain inside the two matte bars during the arc.
  function frameTogether(x,y,z,minimum){
   const dx=aim.x-eye.x,dz=aim.z-eye.z,n=Math.hypot(dx,dz);
   const depth=(X,Z)=>max(2,((X-eye.x)*dx+(Z-eye.z)*dz)/n);
   const low=atan((p.y-eye.y)/max(2,depth(p.x,p.z)-2.8));
   const high=atan((y-eye.y)/depth(x,z));
   const mid=.5*(low+high);
   aim.y=eye.y+n*Math.tan(mid);
   F=max(minimum,360/PI*atan(Math.tan(.5*abs(high-low))/.761))
  }
  function gateFrame(minimum){
   // The principal dome peeks over the gate from the approach. Preserve both
   // silhouettes during the zoom, then let the gate lead as the car reaches it.
   const relHeight=(x,y,z)=>(y-eye.y)/max(1,Math.hypot(eye.x-x,eye.z-z));
   if(relHeight(1123,83,427)>relHeight(1330,19.4,378))frameTogether(1123,83,427,minimum);
   else frameTogether(1330,19.4,378,minimum)
  }
  function mount(v){local(eye,...v.eye);local(aim,...v.target);F=v.fov;near=.018}
  near=.055;
  if(isCampus()&&shot===0){
   // A short, low rise through the open lane to the south of the central monument.
   road(eye,pos-17-12*u,-2.9-1.9*k,4.3+4.4*u);
   road(aim,pos+20,6.2+5.5*u,4.85+.65*u);gateFrame(44)
  }else if(isCampus()&&shot===2){
   // Radar dome and the passing cars share the same camera cone.
   eye.set(p.x+39+27*u,44+16*u,p.z+88-15*u);
   aim.set(p.x*.51+1123*.49,26-3*k,p.z*.51+427*.49);frameTogether(1123,78,427,44)
  }else if(isCampus()&&shot===3){
   eye.set(p.x+66-18*u,83-26*u,p.z+93-24*k);
   aim.set(p.x-48,8,p.z-49);F=45
  }else if(isCampus()&&shot===4){
   road(eye,pos-17,-6.1+2*u,7.5-4.1*k);
   road(aim,pos+14,11+5*u,5.55);F=49
  }else if(isCampus()&&shot===5){
   // Stay above open water: a low reveal over the flock, then a rise towards the bend.
   const az=.055*ctx.clock, x=(1.2*cos(az)-7.4*sin(az))*(1-u);
   const z=(1.2*sin(az)+7.4*cos(az))*(1-u), theta=.54+shoreAzimuth*(1-u), radius=5.28+26*u;
   eye.set(352+x-radius*cos(theta),1.68+9*u,476+z-radius*sin(theta));
   aim.set(352+x+18*u,.704+1.21*u,476+z+9*u);F=32+12*u
  }else if(isCampus()&&shot===8){
   eye.set(p.x-70+38*u,88-12*u,p.z-62+10*k);
   aim.set(p.x*.62+358*.38,8,p.z*.62+504*.38);F=43
  }else if(isCampus()&&shot===9){
   eye.set(p.x-63,31+10*u,p.z+34-12*k);
   aim.set(p.x*.60+695*.40,19+5*k,p.z*.61+302*.39);frameTogether(695,89,302,44)
  }else if(isCampus()&&shot===11){
   road(eye,pos-12-13*k,2.2-7*u,2.5+9*u);
   road(aim,pos+18,3+8*u,3.3+2.25*u);gateFrame(44)
  }else if(kind==='portrait'&&driver?.showcase){
   mount(driver.showcase({model:ctx.model,aspect:a,t,car:p.car}))
  }else if(kind==='dial'&&driver?.instrument){
   mount(driver.instrument({model:ctx.model,aspect:a,t,car:p.car}))
  }else if(kind==='cockpit'||kind==='dial'){
   const f=p.car.cockpit;
   local(eye,f.x,f.y,f.z);local(aim,f.x,.75,-5);
   F=64;near=.039
  }else if(kind==='drone'||kind==='village'){
   const village=kind==='village';
   // The overhead pass runs between the bridge hangers at ±9.49 m and beyond the cross beam at 1570 m.
   const sea=ctx.route==='coast';
   const h=village?44-6*u:15+8*k,base=pos-(village?64-8*u:22);
   const x=village?(sea?19-5*k:-21+13*k):sea?4-7*k:6-4*k;
   road(eye,base,x,h);
   road(aim,pos+(village?16:2.4),.3,1.45);
   F=village?41:40
  }else if(kind==='pass'){
   const span=pace()*time();
   road(eye,getLoc()+span*.58,-5.95,.92+.34*k);
   local(aim,0,.69,clamp((.48-k)*9,-2.5,2.5));F=18+25*Math.exp(-Math.pow((k-.58)*5.2,2))
  }else if(kind==='flank'){
   local(eye,-3.78-.93*k,.93+.18*u,(2.9-5.2*k)*sz);
   local(aim,0,.72*sz,-.16*sz); F=42+max(0,sz-1)*31
  }else if(kind==='street'){
   road(eye,pos-5.9,clamp(-4.4+2.05*k,-5,5),3.38-.83*k);
   road(aim,pos+5.95,p.d+.42,1.71);
   F=53
  }else if(kind==='lead'){
   local(eye,(-3.25+1.21*u)*sz,1.02+.92*(1-u),(k*.70-7.78)*sz);
   local(aim,-1.07,.77,-.23);F=30.3+.45*k
  }else if(kind==='twin'){
   road(eye,pos-8.34*sz,.18+1.21*k,2.18-.56*k);
   road(aim,pos+2.55,.24+.63*k,1.09);
   F=40
  }else if(kind==='near'){
   local(eye,sz*(-.48-1.01*u),1.36+.17*k,sz*6.55);
   local(aim,-.22,.91,-1.43);F=37.9
  }else{
   road(eye,pos-11-6*k,3.8-2.5*k,2.85+5.42*u);
   road(aim,pos+4.6,.0,1.2+1.27*k);
   F=34+4.1*k
  }
  camera.position.copy(eye); camera.lookAt(aim);
  const fov=2*Math.atan(Math.tan(F*PI/360)*clamp(1.61/a,1,2.5))*180/PI;
  lens(clamp(fov,12,95),near,0)
 }
 function listen(id,fn){$(id).onclick=e=>{e.currentTarget.blur();fn(e)}}
 listen('tourView',e=>show(e));listen('pilotView',e=>show(e,true));
 listen('bookExit',()=>end());listen('bookTake',e=>end(true,e));
 listen('bookLast',()=>step(-1));listen('bookNext',()=>step(1));listen('bookHold',()=>hold(!onHold));
 return {advance,pose,keys,get active(){return active},get shot(){return shot},get freeze(){return onHold},
  get view(){return v},get wing(){return companion},takeCut(){const val=cut;cut=false;return val}}
}
window.WBBook={setup};
})();