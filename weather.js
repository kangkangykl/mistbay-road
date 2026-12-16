/* MISTBAY | render-only seasonal overlays. The course retains its daylight
   materials. One overlay at a time owns its resources; never the race state. */
(() => {
'use strict';
const valid=mode=>mode==='day'||mode==='night'||mode==='snow';

// r149 compiles synchronously. Warm one representative of each material at
// a time, yielding between expensive compiles. A tiny scene borrows references,
// never re-parents real lights or meshes. Reuse the next pass's exact output,
// shadow and lighting signature; WebGL shader diagnostics stay enabled.
async function warm(host,probe,progress,lo,hi){
 const {T,scene,renderer,camera,player}=host;
 if(typeof renderer.compile!=='function')return;
 if(probe&&(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float')))return;
 const stage=new T.Scene(),seen=new Set(),jobs=[];
 stage.environment=scene.environment;stage.fog=scene.fog;
 scene.traverseVisible(o=>{if(o.isLight)stage.children.push(o)});
 const mask=probe?1:camera.layers.mask;
 function collect(o){
  if(probe&&o===player.root)return;
  if(o.material&&(mask&o.layers.mask)){
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||!m.visible)continue;
    const key=m.id*4+(o.isInstancedMesh?2:0)+(o.isSkinnedMesh?1:0);
    if(seen.has(key))continue;
    seen.add(key);
    // Compile this mesh only, not its whole subtree with it.
    const item=Object.create(o);item.children=[];item.material=m;jobs.push(item)
   }
  }
  for(const child of o.children)collect(child)
 }
 collect(scene);
 const view=probe?new T.PerspectiveCamera():camera;
 const label=probe?'采集赛道环境与车漆倒影':'预热车身、路面与光影';
 let start=performance.now();
 for(let i=0;i<jobs.length;i++){
  stage.children.push(jobs[i]);
  const tone=renderer.toneMapping,encode=renderer.outputEncoding,shadows=renderer.shadowMap.enabled;
  try{
   if(probe){
    renderer.toneMapping=T.NoToneMapping;renderer.outputEncoding=T.LinearEncoding;
    renderer.shadowMap.enabled=false
   }
   renderer.compile(stage,view)
  }finally{
   if(probe){
    renderer.shadowMap.enabled=shadows;renderer.outputEncoding=encode;renderer.toneMapping=tone
   }
   stage.children.pop()
  }
  if(performance.now()-start>=85){
   if(renderer.getContext().isContextLost())throw Error('图形环境暂时中断');
   await progress(lo+(hi-lo)*(i+1)/jobs.length,label);start=performance.now()
  }
 }
}
function mount(mode,host){
 if(mode==='day')return null;
 const factory=mode==='night'?window.WBNight:window.WBSnow;
 if(!valid(mode)||!factory?.create)throw Error('天气组件未就绪，请检查游戏目录');
 const {scene,sun,hemi,renderer,game}=host;
 // Snapshot *this course's* lens values, not a set of generic daytime settings.
 // Restore both object identity and values: some shaders retain the old colors.
 const fog=scene.fog,fogValues=fog.clone(),sky=scene.background,skyValues=sky.clone(),
       env=scene.environment,exposure=renderer.toneMappingExposure,
       key=sun.color.clone(),power=sun.intensity,casts=sun.castShadow,
       fill=hemi.color.clone(),bounce=hemi.groundColor.clone(),level=hemi.intensity;
 // r149 stores one uniforms table per material, not per cached program.
 // Once a weather hook is removed, dispose *only* those material bindings;
 // otherwise a second visit can reuse GLSL without re-uploading lamp data.
 const source=new Map();
 host.courseGroup.traverse(o=>{
  if(!o.material)return;
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m&&!source.has(m))source.set(m,m.onBeforeCompile)
  }
 });
 let layer;
 const patches=[];
 try{
  layer=factory.create(host);
  if(typeof layer?.update!=='function'||typeof layer?.dispose!=='function')throw Error('天气组件版本不匹配');
  for(const [m,compile] of source)if(m.onBeforeCompile!==compile)patches.push(m)
 }catch(err){
  // Factories undo partial object and material changes before rethrowing.
  // An incompatible factory may already have returned a disposer.
  try{if(typeof layer?.dispose==='function')layer.dispose()}
  finally{restore()}
  throw err
 }
 source.clear();
 function restore(){
  for(const m of patches){m.dispose();m.needsUpdate=true}
  scene.background=sky.copy(skyValues);scene.environment=env;
  scene.fog=fog;fog.color.copy(fogValues.color);
  fog.near=fogValues.near;fog.far=fogValues.far;
  renderer.toneMappingExposure=exposure;
  sun.color.copy(key);sun.intensity=power;sun.castShadow=casts;
  hemi.color.copy(fill);hemi.groundColor.copy(bounce);hemi.intensity=level;
  renderer.shadowMap.needsUpdate=true
 }
 // Reuse the packet. The smoothed driver pose is strictly for rendering.
 const f={...host};
 return {
  update(player,dt,view,quality,autoScale){
   f.player=player;f.dt=dt;f.time=f.clock=game.clock;f.phase=game.phase;
   f.mode=game.mode;f.view=view;
   host.quality=f.quality=quality;host.autoScale=f.autoScale=autoScale;
   layer.update(f)
  },
  warm:(...args)=>warm(host,...args),
  onCarChange(){
   // game.player is stable, while its vehicle root changes.
   layer.onCarChange?.(host);
  },
  dispose(){
   try{layer.dispose()}
   finally{restore()}
  }
 };
}
window.WBWeather={valid,mount};
})();
