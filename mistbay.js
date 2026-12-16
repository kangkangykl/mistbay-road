/* MISTBAY | engine, livery, cinematic camera & offline frontend, using Three.js r149. */
(()=>{'use strict';
const $=id=>document.getElementById(id), all=q=>Array.from(document.querySelectorAll(q)),
 T=window.THREE, PI=Math.PI, {abs,min,max,sin,cos,atan2}=Math, clamp=(v,lo=0,hi=1)=>min(hi,max(lo,v)),
 angle=a=>atan2(sin(a),cos(a)), approach=(v,to,dt,tau)=>v+(to-v)*(-Math.expm1(-dt/tau)),
 palette=[[0xd93b23,'赤霞'],[0xf3f3e5,'云白'],[0x07564d,'深岚'],[0x21324e,'曜蓝'],[0xffb849,'蜜金']],
 colors=[0x244771,0xf0ae24,0xb9c6c9], modes=['race','time','free'], events=['环湾竞速','计时挑战','自由驾驶'],
 views=['chase','hood','cockpit'], names=['追尾','机盖','座舱'], KEY='mistbay.garage.tour.v2',tour=WBTour.state;
let config={};try{config=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}
let paint=tour.coats[tour.model], quality=[0,1,2].includes(config.quality)?config.quality:0,
 muted=!!config.muted, option=clamp(~~config.option,0,2), view=clamp(~~config.view,0,2);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({paint,quality,muted,option,view}))}catch{}};
let book,unlock,ctx,scene,camera,renderer,player,rivals,drive,track,race,sound,sun,showroom=0,orbit=0,
  pausedFrom='drive', dtAccumulator=0,last=0,autoScale=1,perfTime=0,perfFrames=0,filter=0,
  freeze=false,failed=false,toastTimer=0,gamepadPrev=[],lastView='',snap=true,garageAngle=0;
const input={gas:0,brake:0,steer:0,handbrake:0}, pressed=new Set(), DRIVING=()=>ctx.phase==='drive'||ctx.phase==='countdown';
const waitFrame=()=>new Promise(r=>requestAnimationFrame(r));
async function progress(n,msg){
 $('bar').value=n;$('task').textContent=msg;await waitFrame();
 // The context may be gone before its event reaches the canvas. Stop this
 // loading pass before the next shader compile. The existing canvas handler
 // owns the recovery notice, one automatic retry and manual fallback.
 if(renderer?.getContext().isContextLost()){
  failed=true;throw Error('图形环境暂时中断')
 }
}
function fail(err){
 if(failed)return;failed=true;console.error(err);$('load').hidden=false;$('bar').hidden=true;
 $('task').textContent='载入受阻：'+(err?.message||String(err))+'。请保留目录内全部文件，用开启硬件加速的 Chrome 或 Edge 重新打开。'
}
function notify(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,1450)}
function clockTime(t){t=Math.max(0,Number(t)||0);const ms=Math.round(1000*t);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')}
// Build a compact, linear-HDR, equirectangular lighting map rather than fetching an environment.
function lightingMap(){
 const W=512,H=256,data=new Float32Array(W*H*4);
 for(let j=0,h=0;j<H;j++){
  let lat=((j+.5)/H-.5)*PI,y=sin(lat),r=cos(lat);
  for(let i=0;i<W;i++){
   const a=((i+.5)/W-.5)*2*PI,x=r*cos(a),z=r*sin(a),s=clamp(-.51*x+.584*y-.65*z),
    horizon=.079+.065*sin(a*4)+.022*sin(13*a)+.013*sin(31*a)+.01*sin(49*a),
    tree=(x>.42&&abs(z)<.82||x<-.74&&z>.31)&&y<horizon+.13+.16*abs(sin(a*17)),
    v=Math.exp(-max(0,y)*3.9),flare=4*s**19+48*s**310+95*s**2300,
    strip=Math.exp(-((y-.37)*(y-.37))*255)*clamp(2*(sin(a*2)-.14)),
    tint= .81+.14*sin(a*73)+.07*sin(73*y+3*a);
   let R=.24+v*.92+flare+1.55*strip,G=.46+v*.80+flare*.80+1.67*strip,B=.77+v*.64+flare*.48+1.77*strip;
   if(y<horizon){R=.25;G=.34;B=.40}
   if(tree){R=.043*tint;G=.081*tint;B=.055*tint}
   if(y<-.045){
    const k=.071+.06*Math.pow(1+y,7)+.20*(abs(x)<.035&&abs(z)>.7);
    R=k*.98;G=k;B=k*1.10
   }
   data[h++]=R;data[h++]=G;data[h++]=B;data[h++]=1;
  }
 }
 const tex=new T.DataTexture(data,W,H,T.RGBAFormat,T.FloatType);tex.mapping=T.EquirectangularReflectionMapping;
 tex.needsUpdate=true;const gen=new T.PMREMGenerator(renderer);scene.environment=gen.fromEquirectangular(tex).texture;
 tex.dispose();gen.dispose();
}
// Capture the actual lakeside, sky and structures once, before revealing the car.
// Only the car finishes sample the filtered probe. The track keeps its analytical sky.
function lakeProbe(){
 if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float'))return;
 const rt=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType});
 const cube=new T.CubeCamera(.35,1650,rt),pm=new T.PMREMGenerator(renderer);
 cube.position.set(player.x,player.y+1.2,player.z);
 const enabled=renderer.shadowMap.enabled;
 try{
  renderer.shadowMap.enabled=false;player.root.visible=false;
  track.update({camera:cube,clock:0,player,scene,renderer,track});
  cube.update(renderer,scene);
  const baked=pm.fromCubemap(rt.texture),probe=baked.texture;
  for(const a of [player,...rivals])a.root.traverse(m=>{
   const f=m.material;if(!f?.isMeshStandardMaterial||!['paint','glass','alloys','bright','optic'].includes(f.name))return;
   f.envMap=probe;f.envMapIntensity=({paint:1.36,glass:.94,alloys:1.18,bright:1.0,optic:1.16})[f.name];f.needsUpdate=true
  })
  liveProbe=movingProbe(probe,baked)
 }finally{
  player.root.visible=true;renderer.shadowMap.enabled=enabled;renderer.shadowMap.needsUpdate=true;pm.dispose();rt.dispose()
 }
}
// One face at a time, selected only when the current frame budget allows it.
// The low tier uses the initial static map instead. A complete six-face set is
// filtered before release, so partially captured faces are never sampled.
let liveProbe=null;
function movingProbe(staticMap,baked){
 const rt=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType}),
   cube=new T.CubeCamera(.35,1650,rt),gen=new T.PMREMGenerator(renderer);
 let face=0,wait=0,work;
 const ref=[];
 function bind(){
  ref.length=0;
  player.root.traverse(m=>{
   const f=m.material;if(!f?.isMeshStandardMaterial||!['paint','glass','alloys','bright','optic'].includes(f.name))return;
   f.envMap=staticMap;f.envMapIntensity=({paint:1.36,glass:.94,alloys:1.18,bright:1.0,optic:1.16})[f.name];
   if(!ref.includes(f))ref.push(f)
  })
 }
 bind();
 function capture(full){
  if(!full){
   const staticOnly=quality===2||(!quality&&autoScale<.95)||ctx.view==='cockpit';
   if(staticOnly||(ctx.phase!=='drive'&&!ctx.touring)){
    if((staticOnly||ctx.phase==='menu')&&ref[0]?.envMap!==staticMap)for(const m of ref)m.envMap=staticMap;
    face=0;wait=0;return
   }
   if(abs(player.speed)<1){face=0;return}
   if(face&&(abs(player.x-cube.position.x)>26||abs(player.z-cube.position.z)>26)){face=0;wait=0}
   if(face<6&&ctx.clock<wait)return;
  }
  // Filter a completed cube on its own frame instead of charging a face
  // and all PMREM passes to a single driving frame. Keep full stills atomic.
  if(full||face<6)wait=ctx.clock+1/62;
  const prev=renderer.getRenderTarget(),tone=renderer.toneMapping,shadow=renderer.shadowMap.enabled;
  if(full)face=0;
  if(face===0){
   cube.position.set(player.x,player.y+1.27,player.z);cube.updateMatrixWorld(true)
  }
  try{
   renderer.shadowMap.enabled=false;renderer.toneMapping=T.NoToneMapping;player.root.visible=false;
   const filterOnly=face===6;
   if(!filterOnly)do{
    renderer.setRenderTarget(rt,face);renderer.render(scene,cube.children[face]);face++
   }while(full&&face<6);
   if(filterOnly||full){
    face=0;
    work=gen.fromCubemap(rt.texture,work);for(const m of ref)m.envMap=work.texture
   }
  }finally{
   player.root.visible=true;renderer.shadowMap.enabled=shadow;renderer.toneMapping=tone;renderer.setRenderTarget(prev)
  }
 }
 // The probe reads linear output with no shadow pass; warm exactly this
 // shader variant using one scissored pixel of the already allocated cube.
 // Only the filtered PMREM texture is sampled. The next six captures fully
 // overwrite the scratch faces before their filtered result is published.
 function prime(){
  const prior=renderer.getRenderTarget(),tone=renderer.toneMapping,shadow=renderer.shadowMap.enabled;
  const rect=rt.scissor.clone(),test=rt.scissorTest;
  try{
   rt.scissor.set(0,0,1,1);rt.scissorTest=true;
   renderer.shadowMap.enabled=false;renderer.toneMapping=T.NoToneMapping;
   renderer.setRenderTarget(rt,0);renderer.render(scene,cube.children[0]);
  }finally{
   rt.scissor.copy(rect);rt.scissorTest=test;
   renderer.shadowMap.enabled=shadow;renderer.toneMapping=tone;renderer.setRenderTarget(prior);
  }
 }
 return {prime,update:()=>capture(false),still:()=>capture(true),bind,dispose(){work?.dispose();rt.dispose();gen.dispose();baked.dispose()}}
}
// Prime the moving (128px) probe and the packs of lightweight rivals before the player accelerates.
// Two isolated render passes only; no race state, lap timing, audio or player input is advanced.
function warmCars(){
 if(!liveProbe||quality===2)return;
 const prior=rivals.map(a=>a.root.visible);
 try{
  for(let i=0;i<rivals.length;i++){
   const a=rivals[i];a.root.visible=true;
   a.root.position.copy(player.root.position);a.root.quaternion.copy(player.root.quaternion);
   a.root.translateX((i-1)*2.6);a.root.translateZ(-6.7-i*.18)
  }
  // The capture pass is unlit by screen tone mapping. Compile the lightweight
  // rival shaders for both passes now, not when the user first touches the gas.
  liveProbe.still();renderer.render(scene,camera)
 }finally{
  rivals.forEach((a,i)=>{a.root.visible=prior[i];sync(a,0,'chase')});
  liveProbe.bind()
 }
}
function lighting(){
 scene.background=new T.Color(0xc7d7dd);scene.fog=new T.Fog(0xc7d7dd,145,660);
 scene.add(new T.HemisphereLight(0xfff5e5,0x879095,.94));
 sun=new T.DirectionalLight(0xfff0cf,2.12);sun.castShadow=true;
 const sh=sun.shadow;Object.assign(sh.camera,{left:-50,right:50,top:50,bottom:-50,near:2,far:240});
 sh.camera.updateProjectionMatrix();sh.mapSize.set(2048,2048);sh.bias=-.00017;sh.normalBias=.024;sh.radius=2;
 scene.add(sun,sun.target);
 if(renderer.capabilities.isWebGL2||renderer.extensions.has('OES_texture_float'))lightingMap()
}
function resize(){
 freeze=false;const w=max(1,innerWidth),h=max(1,innerHeight),q=quality===2?.76:quality===1?1.65:1.25,
   cap=quality===2?1.24e6:quality===1?3.9e6:2.45e6,
   px=min(q,Math.max(1,devicePixelRatio||1)*(quality===1?1.48:1.13),Math.sqrt(cap/(w*h)))*(quality===0?autoScale:1);
 camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setPixelRatio(px);renderer.setSize(w,h,false);
 $('qualityTag').textContent=['自动画质','精细画质','流畅画质'][quality];
 renderer.shadowMap.enabled=quality!==2&&(quality===1||autoScale>.69);
 renderer.shadowMap.needsUpdate=true;
}
function adaptive(dt){
 if(quality!==0||ctx.phase!=='drive'||ctx.time<2)return;
 perfTime+=min(dt,.15);perfFrames++;
 if(perfTime<3.3)return;
 const fps=perfFrames/perfTime;perfTime=perfFrames=0;
 if(fps<36&&autoScale>.68){autoScale=autoScale>.9?.83:.68;resize()}
 else if(fps>57&&autoScale<1&&++filter>4){autoScale=autoScale<.7?.83:1;filter=0;resize()}
}

// All circuit-specific objects are owned by one detachable subtree.
// Switch on the same WebGL context; don't leave stale checkpoint or map listeners.
const vehicles=new Map();
let courseGroup=null,changingCourse=false;

// Weather is selected only while parked. No reload, new renderer, course
// rebuild, or change to timing/physics; regenerate the car reflections in-place.
let weather=null,weatherMode='day',fallbackNotice=false;
function reportWeather(busy){
 if(!busy&&fallbackNotice){
  fallbackNotice=false;notify('天气载入失败，已恢复晴天')
 }
 document.body.dataset.weather=weatherMode;
 window.dispatchEvent(new CustomEvent('wb:weather-status',{detail:{mode:weatherMode,busy}}))
}
function attachWeather(){
 weather=WBWeather.mount(weatherMode,{
  T,scene,camera,renderer,courseGroup,sun,hemi:scene.children.find(o=>o.isHemisphereLight),
  track,id:ctx.route,player,rivals,quality,autoScale,game:ctx
 });
 weather.update(player,0,'chase',quality,autoScale)
}
function detachWeather(){
 weather?.dispose();weather=null;
 liveProbe?.dispose();liveProbe=null;
}
async function prepLight(lo,hi){
 if(weatherMode==='day'){lakeProbe();return}
 sync(player,0,'chase');cameraPose(0);camera.updateMatrixWorld(true);shadows();
 ctx.quality=quality;ctx.autoScale=autoScale;
 window.WBLens?.tick(ctx);
 // Weather failure is recoverable in a parked garage. Missing core files,
 // GPU resets and failures of the base renderer keep their own error paths.
 async function daylight(err){
  if(failed||window.WBMissingAssets?.size||renderer.getContext().isContextLost())throw err;
  console.warn('MISTBAY: weather unavailable ('+weatherMode+'); restoring daylight',err);
  detachWeather();weatherMode='day';fallbackNotice=true;reportWeather(true);
  await progress(hi,'天气载入失败，正在恢复晴天');
  lakeProbe()
 }
 const mid=lo+(hi-lo)*.32;
 try{
  attachWeather();
  await weather.warm(true,progress,lo,mid)
 }catch(err){return daylight(err)}
 lakeProbe();
 try{await weather.warm(false,progress,mid,hi)}
 catch(err){return daylight(err)}
}
async function selectWeather(e){
 const mode=e.detail?.mode;
 if(changingCourse||failed||!$('load').hidden)return;
 if(!window.WBWeather?.valid(mode)||mode===weatherMode||ctx.phase!=='menu'||book?.active){
  reportWeather(false);return
 }
 changingCourse=true;
 try{
  weatherMode=mode;reportWeather(true);
  $('load').hidden=false;
  await progress(27,({day:'迎接晨光',night:'点亮沿途灯火',snow:'铺开冬日雪景'})[mode]);
  detachWeather();
  await progress(36,'更新赛道光影与车身倒影');
  await prepLight(36,96);primeEffects(()=>liveProbe?.still());primeEffects(primeSectors);
  draw(0);await waitFrame();$('load').hidden=true;
 }catch(err){fail(err)}
 finally{
  changingCourse=false;last=0;if(!failed)reportWeather(false)
 }
}

// Charge material decode/upload and first-use route buffer creation to the
// loading screen. Zero changes to physics, race state, controls or lap time.
async function primeCourse(){
 const assets=window.WBFlagshipAssets;
 if(assets?.settled){
  let timer;
  try{await Promise.race([assets.settled(),new Promise(done=>{timer=setTimeout(done,2500)})])}
  finally{clearTimeout(timer)}
 }
 const textures=new Set();
 courseGroup.traverse(o=>{
  const m=o.material;if(!m)return;
  for(const key of ["map","normalMap","roughnessMap","alphaMap"]){
   const tex=m[key];if(tex?.isTexture&&tex.userData.wbAssetState==="ready")textures.add(tex)
  }
 });
 for(const t of textures)renderer.initTexture(t);
}
// A wet contact/spray can first appear at the verge under load. Prime both
// linear reflection and sRGB programs without emitting any live particles.
// The bundled r149 renderer binds/compiles programs before testing drawCount.
function primeEffects(pass){
 const stash=[];
 try{
  for(const o of scene.children){
   if(o.name!=='MISTBAY • wheel spray'&&o.name!=='MISTBAY • tyre contact')continue;
   const g=o.geometry;if(!g?.drawRange)continue;
   stash.push([o,o.visible,g.drawRange.start,g.drawRange.count]);o.visible=true;g.setDrawRange(0,0)
  }
  pass()
 }finally{
  for(const [o,v,s,n] of stash){o.visible=v;o.geometry.setDrawRange(s,n)}
 }
}
function primeSectors(){
 const oldRect=renderer.getScissor(new T.Vector4()),oldTest=renderer.getScissorTest(),
  sm=renderer.shadowMap,auto=sm.autoUpdate,dirty=sm.needsUpdate,hold=[];
 try{
  sm.autoUpdate=sm.needsUpdate=false;
  renderer.setScissor(0,0,1,1);renderer.setScissorTest(true);
  courseGroup.traverse(m=>{if(m.isMesh||m.isLine||m.isGroup||m.isPoints){hold.push([m,m.visible,m.frustumCulled]);m.visible=true;m.frustumCulled=false}});
  // Include hidden rivals on every route, even in the low (static-probe) tier.
  for(const a of rivals)a.root.traverse(m=>{
   if(m===a.root||m.isMesh){hold.push([m,m.visible,m.frustumCulled]);m.visible=true;m.frustumCulled=false}
  });
  liveProbe?.prime();
  renderer.render(scene,camera)
 }finally{
  for(const [m,v,f] of hold){m.visible=v;m.frustumCulled=f}
  renderer.setScissor(oldRect);renderer.setScissorTest(oldTest);sm.autoUpdate=auto;sm.needsUpdate=dirty
 }
}
// Three r149 keeps a shared shadow-depth material. A detached circuit's
// diffuse atlas can otherwise be uploaded again by the next shadow pass.
// Scope mapped meshes' shadow materials to this route and release with it.
const depthMaterials = new Map();
function isolateDepth(){
 courseGroup.traverse(o=>{
  if(!o.isMesh||o.customDepthMaterial)return;
  const mat=o.material;
  if(!mat||Array.isArray(mat)||!(mat.map||mat.alphaMap))return;
  let depth=depthMaterials.get(mat);
  if(!depth){
   depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
   depthMaterials.set(mat,depth)
  }
  o.customDepthMaterial=depth
 })
}
function installCourse(id){
 window.WBFlagshipAssets?.preload?.(id,renderer.capabilities.isWebGL2&&renderer.capabilities.maxTextures>=12);
 courseGroup=new T.Group();courseGroup.name='Circuit • '+id;scene.add(courseGroup);
 track=WBTour.loadCourse(id,courseGroup,renderer);drive=WBDrive.create(track);
 if(ctx){ctx.track=track;ctx.drive=drive}
 window.WBLens?.mount({id,scene,courseGroup,renderer,sun,track});
 isolateDepth();
}
function dropCourse(){
 if(!courseGroup)return;
 detachWeather();
 window.WBLens?.dispose?.();
 race?.dispose?.();$('hud').replaceChildren();
 const assets=new Set();
 courseGroup.traverse(o=>{
  if(o.geometry)assets.add(o.geometry);
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m)continue;assets.add(m);
   for(const v of Object.values(m))if(v?.isTexture&&v!==scene.environment)assets.add(v)
  }
 });
 for(const depth of depthMaterials.values())depth.dispose();
 depthMaterials.clear();
 scene.remove(courseGroup);for(const a of assets)a.dispose();
 courseGroup=null
}
function createRace(){
 const prev=new Set(scene.children),r=WBRace.create(ctx);
 for(const o of [...scene.children])if(!prev.has(o))courseGroup.add(o);
 return r
}
async function loadRoute(id){
 if(changingCourse)return;changingCourse=true;reportWeather(true);
 try{
  $('load').hidden=false;await progress(15,'驶入另一条公路');
  dropCourse();installCourse(id);
  race=createRace();home();
  await progress(70,'采集赛道光照');
  await primeCourse();await prepLight(70,96);primeEffects(()=>liveProbe?.still());primeEffects(primeSectors);draw(.016);await waitFrame();$('load').hidden=true
 }catch(e){fail(e)}
 finally{changingCourse=false;last=0;if(!failed)reportWeather(false)}
}
function colorsFor(m){
 palette[0]=m==='mcl'?[0xf3f5f3,'霜瓷白']:m==='rev'?[0xffc004,'日冕黄']:m==='c2'?[0xca917f,'玫铜']:m==='gt9'?[0xa2a7ac,'霜银']:m==='t4'?[0xfffcf4,'珠白']:[0xd93b23,'赤霞'];
 palette[1]=m==='mcl'?[0x1f2734,'石墨']:m==='rev'?[0xfff5dc,'珍珠白']:m==='t4'?[0x672933,'绛红']:[0xf3f3e5,'云白'];
 palette[2]=m==='rs'?[0x16ac98,'青瓷']:[0x07564d,'深岚'];
 palette[4]=m==='ev'?[0xf6bb16,'铬黄']:[0xffb849,'蜜金']
}
function park(){
 // The campus display bay faces the east gate; a start always resets to the grid.
 if(ctx.route==='campus'){
  drive.reset(player,-78,-.3);player.yaw+=PI;player.pitch=-(player.pitch||0)
 }else drive.reset(player,4,0)
}
function changeCar(model,colorIndex){
 colorsFor(model);
 all('#colors button').forEach((b,i)=>{
  const [c,n]=palette[i];b.style.setProperty('--coat','#'+c.toString(16).padStart(6,'0'));b.title=n;b.setAttribute('aria-label',n)
 });
 scene.remove(player.root);
 if(!vehicles.has(model))vehicles.set(model,WBCar.create({model,color:palette[colorIndex][0],lite:false}));
 const car=vehicles.get(model);
 player.car=car;player.root=car.root;player.model=model;scene.add(car.root);
 liveProbe?.bind();park();livery(colorIndex);showroom=0;orbit=garageAngle=0;snap=true;last=0;
 weather?.onCarChange()
}
function buildActor(color,lite,model){
 const car=WBCar.create({color,lite,model}),actor={root:car.root,car,model};
 if(!lite)vehicles.set(model,car);
 scene.add(car.root);drive.reset(actor,4,0);actor.root.visible=!lite;return actor
}
// A render-only sprung body. Keep the fixed-step actor intact; load transfer is
// already simulated there. Pin the four *actual* hubs to the fitted road plane,
// and project the existing occlusion patch into it, with no new draw calls.
const runningGear=new WeakMap(), upAxis=new T.Vector3(0,1,0),
 chassisUp=new T.Vector3(),wetBase=new T.Vector3(),normal=new T.Vector3(),
 localNormal=new T.Vector3(),meanNormal=new T.Vector3(),inverse=new T.Quaternion(),
 rack=new T.Quaternion(),deck=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-PI/2);
// The local survey returns the bevel's absolute height above the road. Average
// support over the tyre footprint, not a discontinuous point on the step edge.
// Only the visual hub moves. An unannotated road keeps its original shoulder.
function support(track,s,d,verge,half){
 if(!track.kerbAt || abs(d)<6.10 || abs(d)>6.82)return 0;
 let lift=0;
 for(let i=-9;i<=9;i++){
  const y=track.kerbAt(s,d+i*half*.105);
  if(Number.isFinite(y)&&y>0)lift+=min(y,.03)-verge
 }
 return lift/19
}
function fitTyres(p){
 const body=p.root;
 let rig=runningGear.get(body);
 if(!rig){
  const hubs=['LF','RF','LR','RR'].map(name=>body.getObjectByName(name));
  if(hubs.some(h=>!h))return;
  const tyres=hubs.map((hub,i)=>({hub,r:hub.position.y,side:i%2?1:-1,rear:i>1,
    x:0,y:0,z:0,s:0,d:0,wet:0,grit:0,pressed:false}));
  const patch=body.children.find(o=>o.renderOrder===-2&&o.isMesh&&o.material?.transparent);
  runningGear.set(body,rig={tyres,patch,left:0,right:0,gravel:0,gravelPan:0});
 }
 const q=body.quaternion;
 chassisUp.copy(upAxis).applyQuaternion(q);inverse.copy(q).invert();
 meanNormal.set(0,0,0);
 let centre=0,port=0,starboard=0,dustL=0,dustR=0,kerb=0;
 for(const w of rig.tyres){
  const h=w.hub,pos=h.position;
  // Use the undeformed position every time, including pauses, replays and retries.
  const b=wetBase.set(pos.x,0,pos.z).applyQuaternion(q).add(body.position);
  const t=track.nearest(b.x,b.z,p.s),d=abs(t.d),slope=t.pitch||0;
  // Two strips outside the 12 m wide road: kerb apron and rough shoulder.
  const verge=d<=6?0:d<7.07?-.003-(d-5.999)*.018/1.071:-.021-(d-7.07)*.159/3.83;
  const lift=support(track,t.s,t.d,verge,w.rear?.121:.107);
  const lip=clamp(lift/.036);
  const bank=(d<=6?0:d<7.07?.018/1.071:.159/3.83)*Math.sign(t.d)*(1-lip);
  const k=Math.tan(slope),sa=sin(t.yaw),ca=cos(t.yaw);
  normal.set(k*sa+bank*ca,1,k*ca-bank*sa).normalize();
  const cosine=max(.65,chassisUp.dot(normal)),ground=(t.y+verge+lift-b.y)*normal.y;
  const height=(w.r-.001+ground)/cosine;
  pos.y=clamp(height,w.r-.158,w.r+.158);
  w.pressed=abs(pos.y-height)<.012;
  // Constant rotor spin and front steering remain those of car.update().
  localNormal.copy(normal).applyQuaternion(inverse);
  h.quaternion.setFromUnitVectors(upAxis,localNormal);
  if(!w.rear)h.quaternion.multiply(rack.setFromAxisAngle(upAxis,clamp(p.steer||0,-.66,.66)));
  w.x=b.x+chassisUp.x*pos.y-normal.x*w.r;
  w.y=b.y+chassisUp.y*pos.y-normal.y*w.r+.001;
  w.z=b.z+chassisUp.z*pos.y-normal.z*w.r;
  const dx=w.x-b.x,dz=w.z-b.z;
  w.s=t.s-sa*dx-ca*dz; w.d=t.d+ca*dx-sa*dz;
  w.wet=w.pressed&&ctx.route==='campus' ? clamp(window.WBLens?.wetAt?.(w.s,w.d)||0) : 0;
  w.grit=w.pressed ? clamp((abs(w.d)-6.02)/.39)*(1-.88*lip) : 0;
  if(w.pressed)kerb=max(kerb,lip);
  if(w.side<0){port+=w.wet;dustL+=w.grit}else{starboard+=w.wet;dustR+=w.grit}
  meanNormal.add(localNormal);centre+=ground/cosine;
 }
 // One per-side mix for Web Audio, sharing exactly these four contacts.
 rig.kerb=kerb;rig.left=port*.5;rig.right=starboard*.5;rig.gravel=(dustL+dustR)*.25;
 rig.gravelPan=(dustR-dustL)*.39;
 if(rig.patch){
  rig.patch.position.y=.022+centre*.25;
  rig.patch.quaternion.setFromUnitVectors(upAxis,meanNormal.normalize()).multiply(deck)
 }
}
function sync(actor,dt,view){
 actor.root.position.set(actor.x,actor.y,actor.z);
 actor.root.rotation.set(actor.pitch||0,actor.yaw,actor.roll||0,'YXZ');
 actor.car.update(actor,ctx.phase==='finish'?0:dt,view);
 if(actor.root.visible)fitTyres(actor);
}
function livery(n){
 paint=n;WBTour.paint(n);player.car.setColor?.(palette[paint][0]);$('tone').textContent=palette[paint][1];
 all('#colors button').forEach((b,i)=>{b.classList.toggle('on',i===n);b.setAttribute('aria-pressed',String(i===n))});save()
}
function choose(n){
 option=(n+3)%3;ctx.mode=modes[option];WBTour.refresh(ctx);all('#modes button').forEach((b,i)=>{b.classList.toggle('pick',i===option);b.setAttribute('aria-pressed',String(i===option))});save()
}
function changeView(n,tell=true){
 view=(n+3)%3;ctx.view=views[view];$('viewtag').textContent=names[view];snap=true;
 if(tell)notify(names[view]+'视角');save()
}
function soundState(){
 $('mute').classList.toggle('muted',muted);$('quiet').hidden=$('bookQuiet').hidden=!muted;
 $('mute').title=muted?'开启声音 M':'静音 M';sound.mute(muted);save()
}
function toggleMute(e){muted=!muted;soundState();if(!muted)sound.unlock(e);notify(muted?'已静音':'已开启声音')}
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{notify('请按 F11 进入浏览器全屏')}
}
function clearInput(){pressed.clear();Object.assign(input,{gas:0,brake:0,steer:0,handbrake:0,rear:0})}
function setPhase(phase){
 document.body.dataset.phase=ctx.phase=phase;
 const home=phase==='menu',drive=DRIVING();$('shell').hidden=drive;
 $('garageViews').hidden=!home;$('badge').disabled=!home;$('badge').style.cursor=home?'pointer':'default';$('home').hidden=$('paint').hidden=$('courses').hidden=!home;$('results').hidden=phase!=='finish';$('paused').hidden=phase!=='paused';
 $('hud').hidden=$('cameraStatus').hidden=!drive;$('photoHint').hidden=(ctx.mode!=='free');$('keys').hidden=true;$('toast').hidden=true;
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 if(!drive)clearInput()
}
function modelAvailable(model=ctx.model){
 return model!=='mcl'&&model!=='rev'||unlock.isUnlocked(model);
}
function refreshAccess(){
 const locked=!modelAvailable();
 document.body.classList.toggle('preview-locked',locked);
 for(const b of all('#garage [data-model]')){
  const blocked=!modelAvailable(b.dataset.model);
  if(blocked){b.dataset.locked='true';b.setAttribute('aria-label',WBTour.names[b.dataset.model]+'，未解锁，可预览')}
  else{delete b.dataset.locked;if(b.dataset.model==='mcl'||b.dataset.model==='rev')b.setAttribute('aria-label',WBTour.names[b.dataset.model])}
  b.classList.toggle('locked',blocked);
 }
 const go=$('start');go.disabled=locked;
 go.querySelector('strong').textContent=locked?'尚未解锁':'出发';
 if(locked)go.setAttribute('aria-describedby','unlockPanel');else go.removeAttribute('aria-describedby');
 $('tourView').title=locked?'实景巡游 · 未解锁车辆仅预览':'实景巡游；随时接管自由驾驶';
 WBUnlockUI.render({status:unlock.status(),model:ctx.model,route:ctx.route});
}
function home(){
 setPhase('menu');park();ctx.time=ctx.count=0;ctx.mode=modes[option];
 for(const a of rivals)a.root.visible=false;
 showroom=orbit=garageAngle=0;dtAccumulator=0;last=0;snap=true;refreshAccess();
}
function start(e){
 if(changingCourse||!$('keys').hidden)return;
 if(!modelAvailable()){refreshAccess();notify('先完成本车的解锁挑战');return}
 sound.unlock(e);clearInput();ctx.time=0;ctx.count=3;ctx.mode=modes[option];ctx.view=views[view];
 setPhase('countdown');drive.reset(player,-2,0);for(const a of rivals)a.root.visible=ctx.mode==='race';
 clearPoses();race.start(ctx.mode);sound.event('start');sound.event('tick');
 snap=true;dtAccumulator=0;perfTime=perfFrames=0;last=0;
}
function pause(){
 if(!DRIVING())return;pausedFrom=ctx.phase;setPhase('paused');$('pausedTime').textContent=clockTime(ctx.time);
 sound.event('pause');dtAccumulator=0
}
function clearPoses(){snapshots.delete(player);for(const a of rivals)snapshots.delete(a)}
function resume(){
 if(ctx.phase!=='paused')return;clearInput();clearPoses();setPhase(pausedFrom);sound.event('resume');last=0
}
function recover(){
 if(ctx.phase==='paused')resume();if(ctx.phase!=='drive'){notify('发车后可归位');return}
 clearInput();race.recover();clearPoses();snap=true;
}
function finish(data={}){
 if(ctx.phase!=='drive')return;setPhase('finish');sound.event('finish');
 // Only WBRace's terminal sector handler supplies this official run snapshot.
 const ms=Number.isFinite(data.time)?Math.round(1000*data.time):0;
 const scored=data.official===true&&data.model===ctx.model&&data.mode===ctx.mode&&data.route===ctx.route&&data.laps===ctx.laps&&ms>0&&['race','time'].includes(data.mode);
 const progress=scored?unlock.record({route:data.route,model:data.model,mode:data.mode,laps:data.laps,level:data.level,ms,completed:true,official:true}):null;
 const awards=(progress?.newlyUnlocked||[]).map(id=>WBTour.names[id]).filter(Boolean);
 const submit=$('communitySubmit');
 if(submit){
  // Only official time trials can be offered to the public board.
  const eligible=scored&&data.mode==='time'&&WBTour.models.includes(data.model);
  submit.hidden=!eligible;
  if(eligible){
   const target=new URL($('communityBoard').href);
   target.hash=new URLSearchParams({route:data.route,model:data.model,laps:data.laps,timeMs:ms});
   submit.href=target.href;
  }else submit.removeAttribute('href');
 }
 $('eventName').textContent=events[option];
 $('standing').textContent=data.title||(data.rank?'第 '+data.rank+' 名':'完成挑战');
 $('resultTime').textContent=clockTime(data.time??ctx.time);
 const detail=$('resultDetail');
 detail.textContent=data.detail||('全程 '+(track.length/1000).toFixed(2)+' 公里');
 if(awards.length)detail.append(document.createElement('br'),document.createTextNode('已解锁 '+awards.join('、')));
 showroom=orbit=0;snap=true
}
// In free drive a paused shot is rendered locally, without the HUD or UI.
let photo=false,grip=null,azimuth=.63,elevation=.22,zoom=6.15;
function photoMode(on){
 if(on&&(ctx.mode!=='free'||ctx.phase!=='drive'))return;
 photo=on;grip=null;$('shoot').hidden=!on;
 if(on){
  pause();$('shell').hidden=true;$('glass').hidden=true;
  azimuth=player.d>1?-.73:.73;elevation=.205;zoom=6.1;
  if(liveProbe)liveProbe.still();
 }else{
  $('glass').hidden=false;snap=true;resume();
 }
}
function shoot(){
 const p=player,a=p.yaw-azimuth;
 eye.set(-zoom*sin(a)*cos(elevation),.56+zoom*sin(elevation),-zoom*cos(a)*cos(elevation)).add(p);
 const at=track.nearest(eye.x,eye.z,p.s),push=at.d-clamp(at.d,-7.35,7.35);
 eye.x-=cos(at.yaw)*push;eye.z+=sin(at.yaw)*push;eye.y=max(eye.y,at.y+.52);
 target.set(p.x,p.y+.71,p.z);
 camera.position.copy(eye);camera.lookAt(target);lens(37*max(1,1.45/camera.aspect),.07,0);
}
function photoControls(){
 const lake=$('lake');
 lake.addEventListener('pointerdown',e=>{
  if(!photo)return;grip={x:e.clientX,y:e.clientY};lake.setPointerCapture(e.pointerId)
 });
 lake.addEventListener('pointermove',e=>{
  if(!photo||!grip)return;
  azimuth+=(e.clientX-grip.x)*.008;elevation=clamp(elevation+(e.clientY-grip.y)*.005,-.015,1.09);
  grip.x=e.clientX;grip.y=e.clientY
 });
 for(const k of ['pointerup','pointercancel','lostpointercapture'])lake.addEventListener(k,()=>grip=null);
 lake.addEventListener('wheel',e=>{if(photo){zoom=clamp(zoom+e.deltaY*.004,4.65,9.6);e.preventDefault()}},{passive:false});
 $('return').onclick=()=>photoMode(false);
 $('save').onclick=()=>{
  if(!photo)return;draw(0);
  const a=document.createElement('a');a.download='雾湾公路_'+track.at(player.s).zone+'_'+Date.now()+'.png';
  a.href=lake.toDataURL('image/png');a.click();a.remove()
 };
}
function openBook(e,portrait){
 clearInput();snap=true;last=0;dtAccumulator=0;
 if(!portrait)sound.unlock(e);
 $('toast').hidden=true;
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function closeBook(spot,e){
 // The route selector and timed race never consume demo positions.
 ctx.view=views[view];home();liveProbe?.bind();
 if(!spot)return;
 if(!modelAvailable()){notify('先完成本车的解锁挑战');return}
 choose(2);setPhase('drive');ctx.count=0;ctx.time=0;
 sound.unlock(e);sound.event('resume');
 race.start('free',spot);
 const p=player;p.speed=spot.speed;
 p.vx=-sin(p.yaw)*p.speed;p.vz=-cos(p.yaw)*p.speed;
 p.rpm=900+p.speed*270;p.motorRPM=p.speed*200;
 notify('已接管 · 自由驾驶    W 加速 / A D 转向');
}
// Independent preference: no change to garage, records, gamepad or driving input.
let steady=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
try{const b=localStorage.getItem('mistbay.motion.stable');if(b==='1'||b==='0')steady=b==='1'}catch{}
function motionLabel(){
 const tip=$('motionHint');
 if(tip){tip.hidden=innerWidth<1100;tip.lastChild.textContent=steady?' 已稳像':' 稳像'}
}
function keyboard(){
 // Tour handlers write the selected route *before* the async load starts.
 // Ignore captured clicks too while busy (e.g. a queued keyboard activation):
 // a second click must not change the stored route beneath a different circuit.
 $('shell').addEventListener('click',e=>{
  if(changingCourse||!$('load').hidden){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 // The campus radar dome sits on the optical axis; tuck only the initial
 // control reminder below the lap panel. Race warnings retain their position.
 const rule=document.createElement('style');
 rule.textContent='@media(min-width:720px) and (min-height:390px){#hud .wb-notice.wb-intro{left:var(--inset-x);top:calc(var(--inset-y) + 5.3em);transform:none;font-size:.93em;padding:.48em .78em}}';
 document.head.append(rule);
 const hint=document.createElement('span');hint.id='motionHint';
 hint.innerHTML='<kbd>B</kbd> 稳像';$('cameraStatus').append(hint);
 const help=$('keys').querySelector('.sheet > p:last-of-type');
 if(help)help.append(' 按 B 在动态镜头和固定视角宽度、无侧倾震动的稳像模式之间切换。');
 motionLabel();addEventListener('resize',motionLabel);
 photoControls();
 // Pointer users should not re-trigger an old toolbar action when they press Enter.
 $('shell').addEventListener('click',e=>{const b=e.target.closest('button');if(e.detail>0&&b===document.activeElement)b.blur()});
 all('#modes button').forEach((b,i)=>b.onclick=()=>choose(i));
 palette.forEach(([color,name],i)=>{
  const b=document.createElement('button');b.style.setProperty('--coat','#'+color.toString(16).padStart(6,'0'));
  b.title=name;b.setAttribute('aria-label',name);b.onclick=()=>livery(i);$('colors').append(b)
 });
 $('badge').onclick=()=>{if(ctx.phase==='menu'&&!book.active)garageAngle=garageAngle?0:1};
 $('start').onclick=start;$('resume').onclick=resume;$('full').onclick=full;$('mute').onclick=toggleMute;
 $('guide').onclick=()=>{$('keys').hidden=false;$('close').focus()};
 $('close').onclick=()=>{$('keys').hidden=true;$('close').blur()};
 $('quality').onclick=()=>{quality=(quality+1)%3;autoScale=1;resize();save()};
 all('[data-action]').forEach(b=>b.onclick=e=>({reset:recover,menu:home,retry:start})[b.dataset.action](e));
 document.addEventListener('keydown',e=>{
  if(failed||changingCourse||!$('load').hidden)return;
  const k=e.code;if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(book?.keys(e)){e.preventDefault();return}
  if(photo){if(!e.repeat&&(k==='Escape'||k==='KeyP'))photoMode(false);return}
  if(k==='KeyP'&&!e.repeat&&ctx.phase==='drive'&&ctx.mode==='free'){photoMode(true);return}
  if(!$('keys').hidden){if(k==='Escape'||k==='Enter'){$('close').click();e.preventDefault()}return}
  if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();
  if(e.repeat)return;
  if(k==='KeyM'){toggleMute(e);return}if(k==='KeyF'){full();return}
  if(k==='KeyB'){
   steady=!steady;motionLabel();
   try{localStorage.setItem('mistbay.motion.stable',steady?'1':'0')}catch{}
   notify(steady?'稳像开启 · 固定视角宽度，无晃动':'动态镜头 · 预判弯道');return
  }
  if(k==='Escape'||k==='KeyP'){
   if(DRIVING())pause();else if(ctx.phase==='paused')resume();else if(ctx.phase==='finish')home();
   return
  }
  if(k==='Enter'||k==='NumpadEnter'){
   if(document.activeElement?.matches?.('#communityBoard:focus-visible,#communitySubmit:focus-visible'))return;
   if(document.activeElement instanceof HTMLButtonElement&&document.activeElement.matches(':focus-visible')&&document.activeElement!==$('start'))return;
   e.preventDefault();if(ctx.phase==='menu'||ctx.phase==='finish')start(e);else if(ctx.phase==='paused')resume();return
  }
  if(ctx.phase==='menu'){
   if(k==='KeyQ'||k==='KeyE'){
    const models=all('#garage button:not([hidden])'),i=models.findIndex(b=>b.dataset.model===ctx.model);
    if(models.length>1)models[(i+models.length+(k==='KeyQ'?-1:1))%models.length].click();
    document.activeElement?.blur();e.preventDefault();return
   }
   if(/^(Digit[123]|Arrow(Up|Down)|Key[WS])$/.test(k)&&!modelAvailable()){e.preventDefault();return}
   if(/^(Digit[123]|Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(k))$('start').focus({preventScroll:true});
   if(k==='ArrowDown'||k==='KeyS')choose(option+1);else if(k==='ArrowUp'||k==='KeyW')choose(option-1);
   else if(k==='ArrowRight'||k==='KeyD')livery((paint+1)%palette.length);else if(k==='ArrowLeft'||k==='KeyA')livery((paint+palette.length-1)%palette.length);
   else if(/^Digit[123]$/.test(k))choose(+k[5]-1);return
  }
  if(k==='KeyR'){recover();return}
  if(!DRIVING())return;
  if(k==='KeyC'){changeView(view+1);return}
  pressed.add(k)
 });
 document.addEventListener('keyup',e=>pressed.delete(e.code));
 addEventListener('blur',()=>{clearInput();pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();last=0});
 addEventListener('resize',resize);
}
function poll(){
 const down=(...keys)=>keys.some(k=>pressed.has(k))?1:0;
 input.gas=down('KeyW','ArrowUp');input.brake=down('KeyS','ArrowDown');
 input.steer=down('KeyA','ArrowLeft')-down('KeyD','ArrowRight');input.handbrake=down('Space');input.rear=down('KeyQ');
 const g=navigator.getGamepads?.()[0];if(!g||g.mapping!=='standard')return;
 const b=i=>g.buttons[i]?.value||0;
 if(g.buttons[9]?.pressed&&!gamepadPrev[9]){if(DRIVING())pause();else if(ctx.phase==='paused')resume()}
 if(DRIVING()){
  if(g.buttons[3]?.pressed&&!gamepadPrev[3])recover();
  if(g.buttons[1]?.pressed&&!gamepadPrev[1])changeView(view+1);
  input.gas=max(input.gas,b(7));input.brake=max(input.brake,b(6));input.handbrake=max(input.handbrake,b(0));
  const x=g.axes[0]||0;if(abs(x)>.1)input.steer=-Math.sign(x)*((abs(x)-.1)/.9)**1.15;
  input.rear=max(input.rear,b(10))
 }
 gamepadPrev=g.buttons.map(b=>b.pressed);
}
const camState={yaw:0,pitch:0,roll:0,lead:0,fov:54,bump:0,brake:0};
let target,eye,local,rot;
function lens(fov,near,offset){
 camera.fov=fov;camera.near=near;
 if(offset)camera.setViewOffset(innerWidth,innerHeight,-innerWidth*offset,0,innerWidth,innerHeight);
 else if(camera.view?.enabled)camera.clearViewOffset();
 camera.updateProjectionMatrix()
}
function cameraPose(dt,p=player){
 if(book?.active){book.pose(camera,lens);return book.view}
 if(photo){shoot();return "chase"}
 const cs=camState,menu=ctx.phase==='menu',finish=ctx.phase==='finish',
  mode=menu?'menu':finish?'finish':input.rear?'rear':ctx.view, speed=abs(p.speed),u=clamp(speed/61);
 const cut=snap||lastView!==mode;lastView=mode;snap=false;
 const smooth=(key,to,tau)=>cs[key]=cut?to:approach(cs[key],to,dt,tau);
 const base=local.set(p.x,p.y,p.z);
 if(menu||finish){
  showroom+=dt;orbit=approach(orbit,garageAngle,dt,.48);
  const college=menu&&ctx.route==='campus';
  const az=menu?(college?.484+.026*sin(showroom*.27):.705+.105*sin(showroom*.27))+orbit*1.72:(p.d>0?-1:1)*(.77+.11*sin(showroom*.31)),
    radius=(menu?7.52:7.73)*(p.model==='ev'?1.105:p.model==='rs'?.94:p.model==='t4'?1.093:p.model==='c2'?.961:p.model==='gt9'?1.008:1)+.13*cos(showroom*.24),lift=college?1.786+.055*sin(showroom*.19):menu?1.52+.18*sin(showroom*.19):1.81+.10*sin(showroom*.48);
  rot.set(0,p.yaw,0,'YXZ');
  eye.set(radius*sin(az),lift,-radius*cos(az)).applyEuler(rot).add(base);
  target.set(0,college?.83:p.model==='ev'||p.model==='t4'?.72:p.model==='rs'||p.model==='c2'?.58:.66,menu?-.10:0).applyEuler(rot).add(base);
  camera.position.copy(eye);camera.lookAt(target);
  lens((college?35.4:menu?33:35)*max(1,1.735/camera.aspect),.18,.157);
  return 'chase'
 }
 const pitch=smooth('pitch',(p.pitch||0)-(steady?p._pitch||0:0),steady?.16:.095),
  brake=steady?0:smooth('brake',clamp(-(p.accel||0)/10,-1,1),.135),
  impact=p.impact||0,t=ctx.clock,shake=steady?0:sin(t*43)*impact*.028+(p.offRoad?sin(t*38)*.010*u:0);
 if(mode==='cockpit'||mode==='hood'){
  const interior=mode==='cockpit',cock=p.car.cockpit||{x:-.345,y:1.106,z:.16};
  const hood=p.car.hood||{x:0,y:.962,z:-.98};
  eye.set(interior?cock.x:hood.x,interior?cock.y:hood.y,interior?cock.z:hood.z)
     .applyEuler(steady?rot.set(pitch,p.yaw,0,'YXZ'):p.root.rotation).add(base);
  eye.y+=shake*.25;
  camera.position.copy(eye);
  camera.rotation.set(pitch-(interior?.0698:.052)-brake*.012,
    p.yaw+(steady?0:clamp((p.yawRate||0)*.058,-.065,.065)),
    steady?0:(p.roll||0)*.40+shake*.15,'YXZ');
  lens((interior?68:63)+(steady?1.5:3.5*u),.04,0);return mode
 }
 const rear=mode==='rear',slide=clamp(atan2(p.lateralSpeed||0,max(7,speed)),-.53,.53),
  desired=p.yaw-slide*.33+(rear?PI:0);
 cs.yaw=cut?desired:cs.yaw+angle(desired-cs.yaw)*(-Math.expm1(-dt/.098));
 const ya=cs.yaw,py=rear?-pitch:pitch,dir=rear?-1:1;
 // If the car skims a rail, pull the chase camera back inside the corridor.
 // Blend near and far tangent; a blind bend should appear before the apex,
 // not yank the camera at it. Attenuate previews when facing away from the road.
 const travel=steady?.49:u,back=(p.model==='ev'||p.model==='t4'?7.10:p.model==='rs'||p.model==='c2'?6.06:p.model==='gt9'?6.59:6.41)+travel*.94-brake*.22,
   fore=4.8+travel*3.0,road=track.at(p.s),align=cos(p.yaw-road.yaw),
   reach=dir*(align<0?-1:1)*(9+24*u+2*max(0,brake)),
   bend=.40*angle(track.at(p.s+reach*.48).yaw-road.yaw)+.60*angle(track.at(p.s+reach).yaw-road.yaw),
   look=smooth('lead',clamp(bend*.49,-.146,.146)*clamp((abs(align)-.46)*2)*clamp(speed/9),.205);
 eye.set(back*sin(ya),2.18+.54*travel-py*.81*back+shake+brake*.05,back*cos(ya)).add(base);
 if(abs(p.d)>3.1){
  const edge=track.nearest(eye.x,eye.z,p.s),push=edge.d-clamp(edge.d,-6.75,6.75);
  eye.x-=cos(edge.yaw)*push;eye.z+=sin(edge.yaw)*push
 }
 target.set(-fore*sin(ya+look),1.00+py*fore*.91,-fore*cos(ya+look)).add(base);
 camera.position.copy(eye);camera.lookAt(target);
 if(!steady)camera.rotateZ(smooth('roll',clamp((p.lateralG||0)*-.012,-.016,.016),.21)+shake*.26);
 lens(steady?55:smooth('fov',50+u*10.5-brake*.90,.22),.17,0);return 'chase'
}
function shadows(p=player){
 const follow=ctx.touring||ctx.phase==='drive'||ctx.phase==='countdown';
 const anchor=track.at(p.s+(follow?19:0)),s=sun.shadow.camera;
 // Stable quantized shadow origin avoids distant texture shimmer.
 const units=follow?100/2048:38/2048;
 const size=follow?50:19;
 if(s.right!==size){s.left=s.bottom=-size;s.right=s.top=size;s.updateProjectionMatrix()}
 sun.target.position.set(Math.round(anchor.x/units)*units,Math.round(anchor.y/units)*units,Math.round(anchor.z/units)*units);
 sun.position.set(-60,69.6,-76.8).add(sun.target.position)
}
const H=1/120;
// Visual-only interpolation removes the repeated poses of a 120 Hz fixed
// simulation on high-refresh displays. Never feed a rendered pose back into
// the physics, timer, checkpoint, AI, collision or replay state.
const snapshots=new WeakMap();
let renderContext;
function remember(a){
 let h=snapshots.get(a);
 if(!h){h={view:Object.create(a)};snapshots.set(a,h)}
 h.x=a.x;h.y=a.y;h.z=a.z;h.s=a.s;h.yaw=a.yaw;
 h.pitch=a.pitch||0;h.roll=a.roll||0;h.d=a.d;h.root=a.root
}
function interpolate(a){
 const h=snapshots.get(a);
 if(!h||ctx.time<H||ctx.phase!=='drive'||ctx.touring||photo||h.root!==a.root)return a;
 const dx=h.x-a.x,dz=h.z-a.z,dy=h.y-a.y;
 // Respawn, scrub, camera cut or externally positioned demo: never smear.
 if(!(dx*dx+dy*dy+dz*dz<1.32)||!Number.isFinite(h.yaw+h.s+h.d+a.yaw+a.s+a.d))return a;
 const r=1-clamp(dtAccumulator/H),p=h.view;
 p.x=a.x+r*dx;p.y=a.y+r*dy;p.z=a.z+r*dz;
 p.yaw=a.yaw+angle(h.yaw-a.yaw)*r;
 p.pitch=(a.pitch||0)*(1-r)+h.pitch*r;p.roll=(a.roll||0)*(1-r)+h.roll*r;
 const L=track.length;
 let ds=h.s-a.s;if(ds>L*.5)ds-=L;else if(ds< -L*.5)ds+=L;
 p.s=(a.s+ds*r+L)%L;p.d=a.d+(h.d-a.d)*r;
 return p
}
function fixed(){
 if(ctx.phase==='countdown'){
  const tick=Math.ceil(ctx.count);ctx.count=max(0,ctx.count-H);
  if(ctx.count<1e-7){ctx.count=0;setPhase('drive');sound.event('go')}
  else if(Math.ceil(ctx.count)<tick)sound.event('tick')
 }else if(ctx.phase==='drive'){
  if(dtAccumulator<2*H){remember(player);if(ctx.mode==='race')for(const a of rivals)remember(a)}
  ctx.time+=H;drive.step(player,input,H);race.step(H)
 }
}
function draw(dt){
 if(book?.active){if(book.freeze)dt=0;book.advance(dt)}
 if(ctx.phase!=='paused')ctx.clock+=dt;
 const viewName=book?.active?book.view:photo||ctx.phase==='menu'||ctx.phase==='finish'||input.rear?'chase':ctx.view;
 const pose=interpolate(player);
 if(!renderContext)renderContext=Object.create(ctx);renderContext.player=pose;
 sync(pose,dt,viewName);
 if(ctx.mode==='race'&&ctx.phase!=='menu')for(const a of rivals)sync(interpolate(a),dt,'chase');
 if(ctx.touring&&book.wing.root.visible)sync(book.wing,dt,'chase');
 cameraPose(dt,pose);camera.updateMatrixWorld(true);shadows(pose);track.update(ctx);
 ctx.quality=quality;ctx.autoScale=autoScale;window.WBLens?.tick(renderContext);
 weather?.update(pose,dt,viewName,quality,autoScale);
 if(DRIVING())race.render();
 sound.update(dt);
 if(liveProbe&&!photo){if(book?.active&&book.takeCut()&&quality!==2&&!ctx.tourDriver&&book.view==='chase')liveProbe.still();else liveProbe.update()}
 renderer.render(scene,camera)
}
function frame(ms){
 if(failed)return;
 try{
  if(changingCourse){requestAnimationFrame(frame);return}
  if(!ctx.touring&&last&&ms-last<19&&['menu','finish'].includes(ctx.phase)){requestAnimationFrame(frame);return}
  const raw=last?(ms-last)*.001:1/60,dt=clamp(raw,0,.135);last=ms;
  if(!photo&&!book?.active)poll();
  if(DRIVING()){
   dtAccumulator+=dt;
   while(dtAccumulator>=H&&DRIVING()){fixed();dtAccumulator-=H}
  }
  if(photo||ctx.phase!=='paused'||!freeze){draw(ctx.phase==='paused'?0:dt);freeze=ctx.phase==='paused'}
  else sound.update(dt);
  adaptive(raw);requestAnimationFrame(frame)
 }catch(e){fail(e)}
}
function installContextRecovery(canvas){
 const key='mistbay.webgl.recovery.v1';
 let interrupted=false,retrying=false,timer;
 const shield=document.createElement('section'),title=document.createElement('h2'),detail=document.createElement('p'),retry=document.createElement('button');
 shield.setAttribute('role','alert');shield.style.cssText='position:fixed;inset:0;z-index:999999;place-content:center;justify-items:center;padding:24px;background:#10212c;color:white;font:16px/1.7 system-ui;text-align:center';shield.style.display='none';shield.append(title,detail,retry);
 retry.textContent='重新加载并返回车库';retry.type='button';
 retry.style.cssText='padding:.6em 1.2em;border:0;border-radius:.3em;background:#c7f36a;color:#132029;cursor:pointer;font:inherit';
 function markRetry(){
  try{sessionStorage.setItem(key,'1');return sessionStorage.getItem(key)==='1'}catch{return false}
 }
 retry.addEventListener('click',()=>{clearTimeout(timer);markRetry();location.reload()});
 document.body.append(shield);
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();if(interrupted)return;interrupted=true;failed=true;
  title.textContent='3D 画面暂时中断';
  detail.textContent='正在等待浏览器恢复图形环境。重新加载会返回车库，本场比赛不会保留。';
  shield.style.display='grid';retry.focus();
  timer=setTimeout(()=>{detail.textContent='图形环境暂未恢复。请关闭其他游戏标签页后重试；重新加载不会保留本场比赛。'},6000);
 });
 canvas.addEventListener('webglcontextrestored',()=>{
  if(!interrupted||retrying)return;clearTimeout(timer);
  let allowed=false;try{allowed=sessionStorage.getItem(key)!=='1'&&markRetry()}catch{}
  if(!allowed){detail.textContent='图形环境已恢复。若此标签页已自动重载过，或浏览器无法记录重载状态，请手动重新加载并返回车库；本场比赛不会保留。';return}
  retrying=true;detail.textContent='图形环境已恢复，即将重新加载并返回车库。本场比赛不会保留。';
  timer=setTimeout(()=>location.reload(),1100);
 });
}

async function boot(){
 if(window.WBMissingAssets?.size)return;
 if(!T||!window.WBRoutes||!window.WBWorld||!window.WBCar||!window.WBDrive||!window.WBRace||!window.WBSound||!window.WBUnlock?.create||!window.WBUnlockUI?.render)throw Error('缺少本地游戏组件');
 unlock=WBUnlock.create();
 T.ColorManagement.legacyMode=false;
 await progress(6,'启动图形引擎');
 renderer=new T.WebGLRenderer({canvas:$('lake'),antialias:true,powerPreference:'high-performance',alpha:false});
 installContextRecovery($('lake'));
 renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.17,1700);
 target=new T.Vector3();local=new T.Vector3();eye=new T.Vector3();rot=new T.Euler();
 resize();lighting();
 await progress(19,'铺设赛道与环境');
 installCourse(tour.route);colorsFor(tour.model);
 $('distance').textContent=(track.length/1e3).toFixed(2)+' KM';
 await progress(51,'组装车辆与座舱');
 player=buildActor(palette[paint][0],false,tour.model);rivals=colors.map((color,i)=>buildActor(color,true,WBTour.models[i]));
 await progress(73,'校准计时与导航');
 ctx={scene,camera,renderer,track,player,rivals,drive,input,route:tour.route,model:tour.model,level:tour.level,laps:tour.laps,phase:'menu',mode:modes[option],time:0,clock:0,count:0,
     view:views[view],hud:$('hud'),finish,canDrive:modelAvailable,refreshAccess};
 ctx.tyreContact=p=>runningGear.get(p?.root);
 sound=ctx.sound=WBSound.create(ctx);race=createRace();
 WBTour.init(ctx,loadRoute,changeCar);
 book=WBBook.setup(ctx,{engage:openBook,release:closeBook});
 keyboard();choose(option);livery(paint);changeView(view,false);soundState();home();
 const initial=window.WBWeatherMenu?.value;
 if(window.WBWeather?.valid(initial))weatherMode=initial;
 reportWeather(true);
 await progress(87,'预载路面与赛道细节');await primeCourse();await prepLight(87,93);primeEffects(()=>liveProbe?.still());await progress(94,'等待发车');
 draw(.016);warmCars();primeEffects(primeSectors);draw(.016);await waitFrame();$('load').hidden=true;
 window.addEventListener('wb:weather',selectWeather);reportWeather(false);
 requestAnimationFrame(frame)
}
boot().catch(fail)
})();