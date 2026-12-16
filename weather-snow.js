/* MISTBAY / Snowfall. Wind over the four roads. Visual only: no changes to
 * vehicle forces, race rules, timers or stored runs. For bundled Three r149.
 * The course owns the shared, mipmapped noise and the silhouette textures.
 * This module owns only three draws and the shader decorators it installs. */
(function(root) {
'use strict';
const winter={
 // Cooler and windier by the sea, heavier drifts on the mountain road.
 //           haze     depth  pile  drift    water (display space)
 bay:   {fog:0xc5d2dc,far:505,pile:.92,wind:.70,deep:0x344e60,shore:0x879fae},
 coast: {fog:0xc1d5e1,far:600,pile:.78,wind:1.27,deep:0x19455f,shore:0x669db6},
 ridge: {fog:0xcdd9e1,far:460,pile:1.18,wind:.86,deep:0x425965,shore:0x94aebb},
 campus:{fog:0xcbd6dd,far:545,pile:1.00,wind:.52,deep:0x324e58,shore:0x98b3bb}
};
const sky=`
uniform sampler2D field;
uniform sampler2D horizon;
uniform vec3 solar;
uniform vec3 mist;
uniform float airTime;
uniform float ridgeScale;
varying vec3 dir;
void main(){
 vec3 d=normalize(dir);
 vec2 az=normalize(d.xz+vec2(.00001));
 float h=max(.0,d.y), facing=max(.0,dot(d,solar));
 float angle=atan(az.y*solar.x-az.x*solar.z,dot(az,solar.xz))*.159154942;
 vec2 uv=d.xz/(h+.135)*vec2(.105,.17);
 vec2 drift=airTime*vec2(-.00082,.00025);
 vec2 large=texture2D(field,uv*.34+drift).gb;
 vec2 shelf=texture2D(field,uv+large*.082+drift*1.58).gb;
 vec2 wisps=texture2D(field,uv*2.82+shelf*.06+drift*2.).gb;
 float plume=.44*large.x+.33*shelf.x+.16*wisps.x+.07*wisps.y;
 float edge=texture2D(field,uv+.082*large+1.58*drift-.014*solar.xz).g-shelf.x;
 float bank=smoothstep(.14,.89,plume+edge*.22);
 vec3 shade=mix(vec3(.56,.66,.735),vec3(.796,.852,.905),bank);
 vec3 c=mix(mist+vec3(.07,.048,.026),shade,smoothstep(.0,.54,h));
 // A veiled patch of sun rather than an exposed summer disc.
 c+=vec3(1.,.896,.75)*(.096*pow(facing,7.)+.16*pow(facing,86.)+.085*pow(facing,980.))*(1.05-.51*bank);
 vec4 ridge=texture2D(horizon,vec2(angle,d.y*2.56/ridgeScale));
 float y=dot(ridge.rgb,vec3(.23,.66,.11));
 vec3 stone=mix(mist*ridge.a,vec3(.855,.99,1.08)*y,.56);
 vec3 snowline=max(.0,y-.43*ridge.a)*vec3(.81,.74,.72);
 c=c*(1.-ridge.a)+stone+snowline*.51;
 c=mix(mist,c,smoothstep(-.018,.045,d.y));
 gl_FragColor=vec4(pow(max(c,vec3(.0)),vec3(2.2)),1.);
 #include <encodings_fragment>
}`;

// Compose with the original low-frequency aggregate, camera-stable tyre wear
// and lighting. street.x spans -6 ... +6 m, regardless of the track length.
const pavement=`
 vec2 slushUV=bedPos.xz*vec2(.032,.041);
 vec2 swash=texture2D(bedNoise,slushUV).gb;
 float grit=.55*flakes.b+.22*flakes.r+.23*swash.y;
 float snowLateral=abs(street.x+.26*(bands.x-.5)+.075*(swash.y-.5));
 float wheelPath=abs(abs(snowLateral-2.63-.38*(swash.x-.5))-.81);
 float tyre=smoothstep(.054,.495,wheelPath+.139*(grit-.5)+.09*(swash.y-.5));
 float shoulder=smoothstep(4.09,5.995,lateral+.51*(swash.x-.5)+.33*(grit-.5));
 float dust=.025+.40*swash.x+.25*bands.y+.22*grit+.14*tyre-.059*(1.-tyre);
 // Compacted snow remains in the old ruts. A swash of dirty ice breaks the
 // longitudinal bands so that they never read as four painted black stripes.
 float blanket=.081+.092*swash.x+(smoothstep(.28,.866,dust)*(.158+.435*tyre));
 float clump=smoothstep(.50,.74,.42*grit+.37*swash.y+.21*bands.x);
 blanket=mix(blanket,.73,clump*.392*(1.-tyre));
 blanket=mix(blanket,.984,shoulder);
 // Keep lane paint readable. A ridge of powder stops short of the line.
 blanket*=mix(.09,1.,unmarked);
 vec3 frost=vec3(.638,.748,.82)*(.72+.34*grit+.166*bands.x+.105*shoulder);
 diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.90,1.03,1.14),frost,blanket);
 roughnessFactor=mix(roughnessFactor,.87+.095*swash.y,blanket);
 pool*=.32*(1.-blanket);
 normal=normalize(mix(normal,normalize(vNormal),blanket*.68));
`;
// Horizontal ledges collect powder, slopes collect speckled patches; vertical
// walls and road-side signs retain their lettering. Many ribbons are double
// sided with opposite winding, hence the raster-facing normal below.
const solid=`
 float slope=gl_FrontFacing ? whitePos.w : -whitePos.w;
 vec2 grainUV=whitePos.xz+whitePos.y*vec2(.42,.29);
 vec2 clods=texture2D(winterField,grainUV*vec2(.054,.037)).gb;
 vec2 flecks=texture2D(winterField,grainUV*.373).br;
 float whiteness=.64*clods.x+.24*clods.y+.12*flecks.x;
 float settled=smoothstep(.40,.966,slope+.54*(whiteness-.5));
 float lum=dot(diffuseColor.rgb,vec3(.25,.60,.15));
 float proof=.29+.71*smoothstep(.015,.079,lum);
 vec3 snowcap=vec3(.671,.781,.89)*(.66+.207*clods.x+.21*flecks.x+.086*flecks.y+.21*min(1.,lum));
 diffuseColor.rgb=mix(diffuseColor.rgb,snowcap,settled*proof*.965);
`;
// The tree sheets are alpha-cut, some with no normals. Detect the bright
// exposed edge and the relief of the upper clusters, not the whole quad.
const canopy=`
 vec2 treeGrain=texture2D(winterField,(whitePos.xz+whitePos.y*vec2(.47,.91))*.107).gb;
 float treeLight=dot(diffuseColor.rgb,vec3(.32,.59,.09));
 float ridgeTip=1.-texture2D(map,vUv+vec2(.00046,.0024)).a;
 float cap=smoothstep(.31,.78,.42*treeGrain.x+.194*treeGrain.y+.56*min(1.,treeLight*3.)+.30*ridgeTip);
 float ash=smoothstep(.009,.065,treeLight);
 vec3 stem=vec3(.71,.87,1.04)*(.012+treeLight*.58);
 vec3 white=vec3(.658,.756,.844)*(.38+.42*treeGrain.y+.28*min(1.,treeLight*2.));
 diffuseColor.rgb=mix(stem,white,cap*(.114+.863*ash));
`;
function decorate(m,kind,noise,undo){
 const prev=m.onBeforeCompile,cache=m.customProgramCacheKey,oldKey=m.customProgramCacheKey();
 m.customProgramCacheKey=()=> 'wb-snow-4-'+kind+'-'+oldKey;
 m.onBeforeCompile=function(s,r){
  prev.call(this,s,r);
  if(kind==='road'){
   const token='#include <clearcoat_normal_fragment_begin>';
   if(s.fragmentShader.includes('float unmarked=')&&s.fragmentShader.includes(token))
    s.fragmentShader=s.fragmentShader.replace(token,pavement+token);
   return;
  }
  s.uniforms.winterField={value:noise};
  const normal=kind==='tree'?'0.':'(mat3(modelMatrix)*normal).y';
  const vertex='#include <project_vertex>';
  s.vertexShader='varying vec4 whitePos;\n'+s.vertexShader.replace(vertex,
   vertex+'\n whitePos=vec4((modelMatrix*vec4(position,1.)).xyz,'+normal+');\n');
  const marker=kind==='tree'?'#include <specularmap_fragment>':'#include <normal_fragment_begin>';
  s.fragmentShader='varying vec4 whitePos;\nuniform sampler2D winterField;\n'+
    s.fragmentShader.replace(marker,(kind==='tree'?canopy:solid)+marker);
 };
 m.needsUpdate=true;
 undo.push(()=>{m.onBeforeCompile=prev;m.customProgramCacheKey=cache;m.needsUpdate=true});
}
// Ground snow already catches horizontal surfaces. Give the upright petals and
// terrace banks their own wind-scoured winter palette once, not per fragment.
// Match only the authored pigments: a lamp and a flower can share the same mesh.
function frostBorders({id,courseGroup,T},undo){
 if(id!=='campus'&&id!=='ridge')return;
 const campus=id==='campus',white=new T.Color(0xdce8f2),paints=new Map();
 const pairs=campus
  ? [[0x4c6735,0x47604b],[0xffcd69,0xbb8e64],[0xe86535,0x9d5443],[0xfff0b9,0xddc4a3]]
  : [[0x405338,0x334839],[0x928349,0x806f52],[0x718040,0x536743],[0x9da547,0x73805a],
     [0x718839,0x5c763e,.49],[0xc1ad43,0xa1964f,.49]];
 for(const [from,to,gain=1] of pairs){
  const c=new T.Color(from).multiplyScalar(gain),v=new T.Color(to).multiplyScalar(gain);
  const src=c.toArray().map(Math.fround);
  paints.set(src[1],{src,v,bank:gain<1,petal:campus&&from!==0x4c6735});
 }
 courseGroup.traverse(o=>{
  if(!o.isMesh||!o.material?.isMeshLambertMaterial||!o.material.vertexColors)return;
  if(campus?o.name!=='HQ:东苑·花簇与庭灯'&&o.name!=='金陵学府 · 主体':!!o.name)return;
  const a=o.geometry.attributes.color,p=o.geometry.attributes.position;
  if(!a||a.itemSize!==3||!p||p.itemSize!==3)return;
  const rgb=a.array,pos=p.array,changed=[];
  for(let i=0;i<rgb.length;i+=3){
   const tone=paints.get(rgb[i+1]);
   if(!tone||tone.src[0]!==rgb[i]||tone.src[2]!==rgb[i+2])continue;
   const x=pos[i],z=pos[i+2],v=tone.v;
   const drift=.5+.27*Math.sin(.19*x+.26*z)+.22*Math.sin(.53*x-.12*z+.65*pos[i+1]);
   let dust=tone.petal?.12+.29*drift:.029+.18*drift;
   if(tone.bank){
    // routes.js flank quads run bottom, top, top, bottom. The exposed lip
    // gathers powder while the deep sheltered stems retain their olive tone.
    const lip=pos[i+1]>pos[i-2]+1||pos[i+1]>pos[i+4]+1;
    dust=lip?.058+.088*drift:.003+.016*drift;
   }
   changed.push(i,tone.src);
   rgb[i]=v.r+(white.r-v.r)*dust;
   rgb[i+1]=v.g+(white.g-v.g)*dust;
   rgb[i+2]=v.b+(white.b-v.b)*dust;
  }
  if(!changed.length)return;
  a.needsUpdate=true;
  undo.push(()=>{for(let k=0;k<changed.length;k+=2)rgb.set(changed[k+1],changed[k]);a.needsUpdate=true});
 });
}
function dress(ctx,cfg,undo){
 const {courseGroup,scene,sun,hemi,renderer,T}=ctx;
 const display=h=>new T.Color(h).convertLinearToSRGB();
 const fog=scene.fog;
 if(fog){fog.color.setHex(cfg.fog);fog.near=5;fog.far=cfg.far;}
 if(scene.background?.isColor)scene.background.setHex(cfg.fog);
 const skyLight=hemi||scene.children.find(o=>o.isHemisphereLight);
 if(skyLight){
  skyLight.color.setHex(0xe6f0ff);skyLight.groundColor.setHex(0xa5b5bf);
  skyLight.intensity=1.33;
 }
 sun.color.setHex(0xfff5e5);sun.intensity=1.49;renderer.toneMappingExposure=.965;
 const seen=new Set();
 let noise;
 courseGroup.traverse(o=>{
  if(!o.isMesh||!o.material)return;
  const m=o.material;
  if(seen.has(m))return;
  seen.add(m);
  if(!m.isShaderMaterial||!m.uniforms?.field)return;
  const u=m.uniforms;
  noise=u.field.value;
  if(u.mist){
   const old=u.mist.value;u.mist.value=display(cfg.fog);
   undo.push(()=>{u.mist.value=old});
  }
  if(u.horizon&&u.solar&&u.ridgeScale){
   const fragment=m.fragmentShader;
   m.fragmentShader=sky;m.needsUpdate=true;
   undo.push(()=>{m.fragmentShader=fragment;m.needsUpdate=true});
  } else if(u.deepWater&&u.shallowWater&&u.waterKey){
   const deep=u.deepWater.value,shallow=u.shallowWater.value,high=u.waterKey.value;
   u.deepWater.value=display(cfg.deep);u.shallowWater.value=display(cfg.shore);
   u.waterKey.value=new T.Vector3(.118,.135,.143);
   undo.push(()=>{u.deepWater.value=deep;u.shallowWater.value=shallow;u.waterKey.value=high});
  }
 });
 if(!noise)return;
 for(const m of seen){
  if(!m||m.transparent||!m.vertexColors)continue;
  if(m.userData.mistbaySurface==='road')decorate(m,'road',noise,undo);
  else if(m.map&&m.alphaTest>.40&&(m.isMeshBasicMaterial||m.name.includes('秋树')))
   decorate(m,'tree',noise,undo);
  else if((m.isMeshLambertMaterial||m.isMeshStandardMaterial)&&!m.alphaTest)
   decorate(m,'ground',noise,undo);
 }
}
// Banked drift strips. Their inside edge stays beyond the six-metre half-width
// of the racing surface. The profile fades in and out around kerbs; it is never
// inserted into the collision mesh. One shared draw, with an overlapping index
// window at the lap seam so the moving range needs no GPU-side rewrite.
function banks({T,track},cfg,parent){
 const {sin,cos,PI,round,max}=Math;
 const count=round(track.length/1.15), step=track.length/count, cols=5;
 const pos=new Float32Array(count*2*cols*3), colors=new Float32Array(pos.length);
 const stride=2*(cols-1)*6, pad=Math.ceil(310/step);
 const idx=new Uint16Array((count+pad*2)*stride);
 const geo=new T.BufferGeometry();
 for(let i=0,v=0;i<count;i++){
  const q=track.at(i*step),a=2*PI*i/count;
  for(let sign of [-1,1]){
   const roll=sin(a*47+sign*7)*.41+cos(a*184+sign)*.26+sin(a*391+sign*5)*.17;
   const pebble=cos(a*853+sign*3)*.44+sin(a*538+sign)*.56;
   const h=cfg.pile*(.127+roll*.178+pebble*.043);
   const start=6.44-.22*roll+.091*pebble;
   const points=[[start,-.058],[start+.26,h*.60-.022],[7.17+.11*pebble,h],[7.62+.088*roll,h*.83-.016],[8.09,-.163]];
   for(let j=0;j<cols;j++){
    const [x,y]=points[j], tone=.74+.075*pebble+.058*roll+(j===2?.124:j===1?.06:j===0||j===4?-.212:0);
    pos[v]=q.x+sign*x*cos(q.yaw);colors[v++]=tone*.787;
    pos[v]=q.y+y;colors[v++]=tone*.91;
    pos[v]=q.z-sign*x*sin(q.yaw);colors[v++]=tone;
   }
  }
 }
 for(let i=-pad,n=0;i<count+pad;i++){
  for(let k=0;k<2;k++){
   const ia=(2*((i+count)%count)+k)*cols,ib=(2*((i+count+1)%count)+k)*cols;
   for(let j=0;j<cols-1;j++){
    const a=ia+j,b=ib+j;
    if(k)idx.set([a,a+1,b+1,a,b+1,b],n);
    else idx.set([a,b+1,a+1,a,b,b+1],n);
    n+=6;
   }
  }
 }
 geo.setAttribute('position',new T.BufferAttribute(pos,3));
 geo.setAttribute('color',new T.BufferAttribute(colors,3));
 geo.setIndex(new T.BufferAttribute(idx,1));geo.computeVertexNormals();
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const obj=new T.Mesh(geo,mat);obj.name='Winter • Snowbanks';
 obj.receiveShadow=true;obj.frustumCulled=false;parent.add(obj);
 return f=>{
  const s=f.player?.s||0, center=((Math.floor(s/step)%count)+count)%count;
  const limit=f.quality===2?Math.floor(pad*.61):pad;
  geo.setDrawRange((pad+center-limit)*stride,limit*2*stride);
 };
}
function flakes({T,camera,renderer},cfg,parent){
 const n=13200,geo=new T.BufferGeometry(),points=new Float32Array(n*3),seeds=new Float32Array(n*4);
 let state=0xa979321;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)>>>8)/16777216;
 // Interleave the near, medium and far fields. Reducing the quality changes
 // draw count, not particle seeds. There is no animated CPU buffer to upload.
 for(let i=0;i<n;i++){
  const r=i%10,size=r<2?10:r<6?24:51;
  points.set([rand()-.5,rand()-.5,rand()-.5],3*i);
  seeds.set([size,rand(),rand(),rand()],4*i);
 }
 geo.setAttribute('position',new T.BufferAttribute(points,3));
 geo.setAttribute('seed',new T.BufferAttribute(seeds,4));
 const u={
  wind:{value:cfg.wind},clock:{value:0},focal:{value:740},
  motion:{value:0},nearCut:{value:1},gain:{value:1}
 };
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,uniforms:u,
  vertexShader:`
   attribute vec4 seed;
   uniform float wind,clock,focal,motion,nearCut,gain;
   varying vec4 flake;
   varying vec2 axis;
   void main(){
    float r=seed.x,phase=seed.y*6.2831853,weight=seed.z,grain=seed.w;
    float t=phase+clock*(.94+1.22*grain);
    vec3 velocity=vec3(wind*(.64+.44*grain),-1.08-1.58*weight,-.34*wind);
    vec3 orbit=vec3(.34*sin(t),.091*cos(t*.63),.24*cos(t+.23*phase));
    vec3 extent=vec3(r,min(r,16.),r);
    vec3 k=fract(position+(velocity*clock+orbit-cameraPosition)/(extent*2.)+.5)*2.-1.;
    vec3 view=mat3(viewMatrix)*(k*extent);
    float range=length(view), fade=1.-smoothstep(.72,1.,max(max(abs(k.x),abs(k.y)),abs(k.z)));
    fade*=smoothstep(nearCut,nearCut+1.24,range);
    // In a cabin the nearest metre must remain clear of all flakes.
    float depth=max(1.,-view.z);
    float radius=focal*(.017+.036*weight+.017*grain*grain)/depth;
    float stretch=min(3.1,1.+motion*.0023*length(view.xy)*focal/depth/max(1.,radius));
    vec2 away=vec2(view.x,-view.y);
    vec2 path=away*motion+vec2(wind,1.8);
    axis=path/max(length(path),.01);
    float px=clamp(radius*stretch,1.48,14.);
    float a=(.61+.46*grain)*fade*gain*smoothstep(.04,.74,radius)/sqrt(stretch);
    flake=vec4(a,stretch,.745+.255*weight,.23+.13*grain);
    gl_Position=projectionMatrix*vec4(view,1.);
    gl_PointSize=px;
   }`,
  fragmentShader:`
   varying vec4 flake;
   varying vec2 axis;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    vec2 q=vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x))*flake.y);
    float d=dot(q,q);
    float alpha=flake.x*(1.-smoothstep(.106,1.,d))*(1.-flake.w*min(1.,d));
    if(alpha<.025)discard;
    gl_FragColor=vec4(mix(vec3(.948,.981,1.)*flake.z,vec3(.595,.70,.77),smoothstep(.28,.84,d)*.42),alpha);
   }`
 });
 const obj=new T.Points(geo,material);obj.name='Winter • Flurries';
 obj.frustumCulled=false;obj.renderOrder=22;obj.layers.set(27);parent.add(obj);
 const size=new T.Vector2();
 return f=>{
  const low=f.quality===2||(!f.quality&&f.autoScale<.81);
  const high=f.quality===1;
  const factor=low?.56:high?1:.90;
  geo.setDrawRange(0,Math.round(n*factor));
  renderer.getDrawingBufferSize(size);
  u.focal.value=camera.projectionMatrix.elements[5]*size.y*.5;
  u.clock.value=f.time||0;
  u.nearCut.value=f.view==='cockpit'?1.67:1.04;
  u.motion.value=Math.min(1,Math.abs(f.player?.speed||0)/63);
  u.gain.value=(low?1.12:1)*(f.phase==='menu'?1.12:1.05);return u.focal.value;
 };
}
// Two soft powder fans at the rear tyres. Tiny snow crystals rise and fade
// within a metre of the wheel; a wide faint component carries the spray.
function spray({T},parent){
 const count=360,geo=new T.BufferGeometry(),a=new Float32Array(count*3);
 let x=0x64e92a;
 for(let i=0;i<a.length;i++)a[i]=((x=(Math.imul(x,1664525)+1013904223)>>>0)>>>8)/16777216;
 geo.setAttribute('position',new T.BufferAttribute(a,3));
 const u={clock:{value:0},force:{value:0},axle:{value:new T.Vector2(.82,1.4)},focal:{value:620}};
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,uniforms:u,
  vertexShader:`
   uniform float clock,force,focal;
   uniform vec2 axle;
   varying float glow;
   void main(){
    float t=fract(position.x+clock*(2.6+position.y*2.));
    float side=step(.5,position.z)*2.-1.;
    float z=fract(position.z*2.);
    vec3 p=vec3(side*(axle.x+(position.y-.46)*.23+z*z*t*(.63+.81*force)),
                .065+t*(.23+position.y*.72)*force,
                axle.y+.19+t*(.56+.83*z+force*1.75));
    vec4 v=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*v;
    bool fluff=z>.31;
    float size=fluff?.09+t*.37:.01+.036*position.y;
    gl_PointSize=clamp(focal*size/max(.6,-v.z),1.3,51.);
    glow=force*(fluff?.125:.60)*smoothstep(.0,.24,t)*(1.-smoothstep(.27,1.,t));
   }`,
  fragmentShader:`
   varying float glow;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;
    float a=glow*(1.-smoothstep(.02,1.,dot(p,p)));
    if(a<.004)discard;
    gl_FragColor=vec4(.839,.914,.969,a);
   }`
 });
 let bound;
 const obj=new T.Points(geo,mat);obj.name='Winter • Spray';
 obj.renderOrder=21;obj.layers.set(27);obj.frustumCulled=false;parent.add(obj);
 return (f,focal)=>{
  const p=f.player,car=p?.root;
  const show=!!car&&car.visible&&p.speed>7&&f.view==='chase'&&(f.phase!=='menu'||f.game?.touring);
  // r149 will warm the material even with drawRange=0.
  geo.setDrawRange(0,show?(f.quality===2?160:count):0);
  if(!show)return;
  if(car!==bound){
   bound=car;
   const rr=car.getObjectByName('RR');
   if(rr)u.axle.value.set(Math.abs(rr.position.x),Math.abs(rr.position.z));
  }
  obj.position.copy(car.position);obj.quaternion.copy(car.quaternion);
  u.clock.value=f.time||0;
  u.force.value=Math.min(1,(p.speed-7)/44+Math.max(0,Math.abs(p.d||0)-4)*.18);
  u.focal.value=focal;

 };
}
function create(ctx){
 const {T,camera,scene}=ctx,cfg=winter[ctx.id]||winter.bay;
 const undo=[],parent=new T.Group();parent.name='Winter • Snow';
 const wasEnabled=camera.layers.isEnabled(27);
 let dead=false;
 function dispose(){
  if(dead)return;dead=true;
  if(!wasEnabled)camera.layers.disable(27);
  scene.remove(parent);
  for(let i=undo.length-1;i>=0;i--)undo[i]();
  for(const o of parent.children){o.geometry.dispose();o.material.dispose()}
 }
 try{
  dress(ctx,cfg,undo);
  frostBorders(ctx,undo);
  camera.layers.enable(27);scene.add(parent);
  const drift=banks(ctx,cfg,parent),fall=flakes(ctx,cfg,parent),mist=spray(ctx,parent);
  function update(f){
   if(dead)return;
   drift(f);mist(f,fall(f));
  }
  update(ctx);
  return {update,dispose,onCarChange:()=>{}};
 }catch(e){dispose();throw e}
}
root.WBSnow={create};
})(window);
