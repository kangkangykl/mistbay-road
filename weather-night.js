/* MISTBAY | 霁夜 Midnight run. Road-locked photometry, low-beam cutoffs,
 * a lunar sky and working luminaires. No fetched assets or extra render passes.
 * All distances are in the closed circuit's virtual metres; rendering only. */
(function(root){
'use strict';
const {sin,cos,PI,min,max,abs,sqrt}=Math;
const smooth=(a,b,x)=>{let q=min(1,max(0,(x-a)/(b-a)));return q*q*(3-2*q)};
const night={
  campus:{key:0xffc47e,fog:0x233850,h:6.91,step:24,tilt:.164},
  coast: {key:0xffd39a,fog:0x213553,h:7.91,step:28,tilt:.209},
  ridge: {key:0xffb96b,fog:0x24324d,h:6.36,step:26,tilt:.328},
  bay:   {key:0xffc98a,fog:0x21384c,h:7.22,step:25,tilt:.288}
};
const lunar=`
uniform sampler2D field;
uniform sampler2D horizon;
uniform vec3 solar;
uniform vec3 mist;
uniform float ridgeScale;
uniform float airTime;
varying vec3 dir;
float hashCell(vec2 uv){
 vec3 d=fract(vec3(uv.xyx)*vec3(.1031,.1030,.0973));
 d+=dot(d,d.yzx+33.33);return fract((d.x+d.y)*d.z);
}
float stars(vec2 uv,float density){
 vec2 q=fract(uv)-.5; vec2 cell=floor(uv);
 float h=hashCell(cell);
 q+=vec2(fract(h*243.69),fract(h*753.73))*.62-.31;
 float core=1.-smoothstep(.013,.103,length(q));
 return core*step(density,h)*(.22+.77*fract(h*187.5));
}
void main(){
 vec3 d=normalize(dir);
 vec2 az=normalize(d.xz+vec2(.00001));
 float angle=atan(az.y*solar.x-az.x*solar.z,dot(az,solar.xz))*.159154942;
 float e=max(d.y,0.);
 vec2 p=d.xz*vec2(.143,.32)/(e+.101);
 vec2 wind=airTime*vec2(.00048,.0001);
 vec2 drift=texture2D(field,p*.41+wind).gb;
 vec2 roll=texture2D(field,p+drift*.057+wind*1.6).gb;
 vec2 curl=texture2D(field,p*2.28+roll*.041+wind*2.2).gb;
 float cloud=smoothstep(.476,.677,.44*drift.x+.38*roll.x+.18*curl.x+.066*(roll.y-.5))*smoothstep(.009,.134,e);
 float m=length(d-solar);
 float glow=1./(1.+52.*m*m);
 float veil=exp(-6.6*e);
 float air=texture2D(field,az*.53).g;
 vec3 c=mix(vec3(.019,.039,.121),mist+vec3(.041,.041,.053),exp(-3.3*e));
 c+=vec3(.28,.154,.077)*veil*air*air;
 vec2 s=d.xz/(1.+e);
 float st=stars(s*146.,.939)+stars(s*69.+19.,.974);
 c+=vec3(.61,.73,.89)*st*smoothstep(.065,.24,e);
 c+=vec3(.213,.272,.366)*glow;
 // A small silver disc with a feathery aureole and visible maria.
 float disc=1.-smoothstep(.0116,.0128,m);
 vec2 detail=texture2D(field,d.xy*4.7).gb;
 vec3 moon=vec3(.99,1.,1.04)*(.81+.23*detail.x+.081*detail.y+.052*disc);
 c=mix(c,moon,disc);
 vec3 vapor=mix(vec3(.07,.103,.19),vec3(.21,.282,.394),roll.x*.71+curl.y*.16);
 c=mix(c,vapor+vec3(.32,.39,.48)*glow,.819*cloud);
 c+=vec3(.214,.271,.361)/(1.+m*m*1765.)*(1.-.73*cloud);
 float y=d.y*2.56/ridgeScale;
 vec4 ridge=texture2D(horizon,vec2(angle,y));
 vec2 lights=vec2(angle*2320.,e*348.);
 float city=hashCell(floor(lights));
 float pin=1.-smoothstep(.06,.425,length(fract(lights)-.5));
 float candle=pin*step(.918,city)*smoothstep(.006,.023,e)*(1.-smoothstep(.025,.056,e));
 vec3 hill=ridge.rgb*vec3(.186,.247,.352)+vec3(.021,.035,.057)*ridge.a;
 hill+=vec3(.55,.337,.182)*candle*ridge.a;
 c=c*(1.-ridge.a)+hill;
 c=mix(mist,c,smoothstep(-.021,.017,d.y));
 gl_FragColor=vec4(pow(max(c,vec3(.0)),vec3(2.2)),1.);
 #include <encodings_fragment>
}`;
const roadDecl=`
uniform vec2 wbLampGain;
uniform vec3 wbSodium;
uniform vec4 wbAxle;
uniform vec2 wbTailTrace;
uniform vec4 wbTraffic[3];
uniform sampler2D wbCircuit;
uniform float wbInvLength;
`;
const roadShade=`
 // Body space is based on the interpolated chassis, not the camera. The two
 // low beams overlap in the distance, but have separate footprints up close.
 vec2 wbCar=axleSpace(bedPos.xz-bodyXZ.xy);
 float fwd=-wbCar.y-wbAxle.x;
 float side=wbCar.x;
 float throwM=max(0.,fwd);
 float beamWide=.33+.207*throwM;
 float elbow=.61+.018*throwM;
 float cone=abs(abs(side)-elbow)/beamWide;
 float cut=bedPos.y-wbAxle.y-wbAxle.z*(throwM+wbAxle.x);
 float reach=(1.-smoothstep(42.,84.,throwM))*(1.-smoothstep(.2,1.6,cut));
 float core=(1.-smoothstep(.46,1.35,cone))*smoothstep(.15,4.7,fwd);
 float fill=(1.-smoothstep(.7,2.81,cone))*smoothstep(.0,1.9,fwd);
 float head=(2.72*core+.94*fill)*reach/(1.+.00117*throwM*throwM);
 // Dry tarmac softens glints. The route table is seamless across the start
 // line; its left/right channels are baked from the actual lamp positions.
 vec4 lamp=texture2D(wbCircuit,vec2(street.y*wbInvLength,.5));
 float widthHint=street.x;
 vec2 distAcross=vec2(widthHint+4.,widthHint-4.);
 vec2 spread=exp2(-distAcross*distAcross*.022);
 float poolGain=dot(lamp.rg,spread);
 // A very short rear light spill, seated at the actual tail lenses.
 float tyreDist=wbCar.y-wbTailTrace.y;
 float rubySide=abs(side)-wbTailTrace.x;
 float flareWidth=.67+.15*max(0.,tyreDist);
 float rubyX=rubySide/flareWidth;
 float tail=exp2(-3.8*rubyX*rubyX-1.25*(tyreDist-.418)*(tyreDist-.418));
 tail*=smoothstep(-.24,.09,tyreDist)*(.76+.45*fpatch+.075*grain);
 tail*=1.+pool*.74;
 float other=0.,brakes=0.;
 for(int n=0;n<3;++n){
   vec4 b=wbTraffic[n];
   vec2 q=bedPos.xz-b.xy;
   float l=-dot(q,vec2(-b.w,b.z));
   float x=abs(dot(q,b.zw));
   float dy=abs(x-.64);
   other+=smoothstep(2.16,5.3,l)*(1.-smoothstep(13.,43.,l))*(1.-smoothstep(.04,.71+.24*max(l,0.),dy));
   brakes+=exp2(-3.*dy*dy-2.*(l+2.68)*(l+2.68));
 }
 vec3 led=vec3(.681,.898,1.083);
 vec3 diffuseLamp=led*((head+.81*other)*wbLampGain.x)+wbSodium*(2.42*poolGain*wbLampGain.y);
 // A less saturated specular streak drags longitudinally over wet grain.
 vec2 edgeX=abs(distAcross)+grain*detail*.42;
 float glint=dot(exp2(-edgeX*edgeX*.65),lamp.ba)*(.56+fpatch*.61+grain*.22);
 float grainMix=.92+.21*grain*detail+.15*bands.y;
 outgoingLight+=diffuseColor.rgb*diffuseLamp*grainMix;
 outgoingLight+=vec3(.052,.006,.002)*(tail*(1.+wheelState.y*3.1)+.68*brakes)*wbLampGain.x;
 outgoingLight+=mix(wbSodium,vec3(1.),.21)*glint*(.016+.15*pool)*wbLampGain.y;
 outgoingLight+=vec3(.21,.22,.248)*(1.-unmarked)*(.13+.27*head*wbLampGain.x);
`;
// Batched depth-tested coronas. No full-screen blur; occluders block each
// little billboard. Facing is measured in object space for vehicle optics.
const glowVS=`
 attribute vec4 luminous;
 attribute vec2 carrier;
 varying vec4 hue;
 varying vec2 q;
 uniform float brake;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  float range=-p.z;
  float direction=carrier.x;
  float f=1.;
  if(abs(direction)>.1){
   vec3 toward=normalize(-p.xyz);
   f=smoothstep(.08,.78,dot(toward,mat3(modelViewMatrix)*vec3(0.,0.,direction)));
   f*=smoothstep(.65,2.2,range);
   if(direction>0.)f*=.55+brake*.83;
  }
  float scale=luminous.w*(1.+smoothstep(19.,191.,range)*.81);
  p.xy+=uv*scale*(direction>0.?vec2(1.3,.82):vec2(1.));
  p.z+=carrier.y;
  q=uv;
  hue=vec4(luminous.rgb,(1.-smoothstep(114.,330.,range))*f);
  gl_Position=projectionMatrix*p;
 }`;
const glowFS=`
 varying vec4 hue;
 varying vec2 q;
 void main(){
  float r2=dot(q,q);
  float core=exp2(-518.*r2)*smoothstep(.1,.30,hue.g);
  float glow=exp2(-7.4*r2)*.162+exp2(-42.*r2)*.29;
  float star=.184*exp2(-5.8*q.x*q.x-940.*q.y*q.y);
  gl_FragColor=vec4(hue.rgb,(glow+core+star)*hue.a);
 }`;
// Local photometric rig. Only the shared road, stone, barrier and lacquer
// receivers consume this data. No change to Three's scene-wide light counts:
// toggling night must not recompile all 100+ materials or six probe views.
const receiverUniforms=`
 uniform vec4 wbFixture[2];
 uniform vec4 wbProjector;
 uniform vec3 wbAim;
 uniform vec3 wbSodium;
 uniform vec2 wbLampGain;
`;
const wash=`
 {
  vec3 wToEye=vViewPosition*mat3(viewMatrix);
  // r149 omits cameraPosition for Lambert without an environment texture.
  // Recover the eye from the rigid view matrix on the road-side receivers.
  #ifdef LAMBERT
   vec3 wPos=-viewMatrix[3].xyz*mat3(viewMatrix)-wToEye;
  #else
   vec3 wPos=cameraPosition-wToEye;
  #endif
  vec3 wNormal=normal*mat3(viewMatrix);
  vec3 toEye=normalize(wToEye);
  vec3 wColor=vec3(0.);
  vec3 wRim=vec3(0.);
  vec3 wBody=wPos-wbProjector.xyz;
  float wbD2=dot(wBody,wBody);
  if(wbD2<4900.){
   // Elliptical low beam, with a soft upper cutoff. The projector is
   // rigidly coupled to the interpolated chassis yaw/pitch, not the view.
   float axial=dot(wBody,wbAim);
   float travel=max(.01,axial);
   float dy=wBody.y-travel*wbAim.y;
   float dx=abs(wBody.x*wbAim.z-wBody.z*wbAim.x);
   float coverage=1.-smoothstep(.67,.67+.43*travel,dx);
   coverage*=1.-smoothstep(.37+.035*travel,.64+.113*travel,dy);
   coverage*=1.-smoothstep(.33+.15*travel,.51+.25*travel,-dy);
   float power=1.87*coverage*smoothstep(.15,2.4,axial)*(1.-smoothstep(33.,67.,axial));
   power*=wbLampGain.x/(1.+wbD2*.00137);
   float bounce=clamp(.16-dot(wNormal,wBody)*inversesqrt(max(.0001,wbD2)),.0,1.);
   wColor+=vec3(.666,.883,1.08)*power*bounce;
   for(int i=0;i<2;i++){
    vec4 src=wbFixture[i];
    vec3 delta=src.xyz-wPos;
    float len2=dot(delta,delta);
    if(len2<380.25&&src.w>0.){
     vec3 L=delta*inversesqrt(max(.0001,len2));
     float u=max(.0,1.-len2/380.25);
     float airy=smoothstep(-.41,.57,L.y);
     float p=src.w*u*u*airy*wbLampGain.y;
     float lambert=clamp(.064+.94*dot(wNormal,L),.0,1.);
     wColor+=wbSodium*(p*lambert);
     #ifdef WB_CLEARCOAT
      // Broad metal base under a slender clear-coated core. A mirror
      // reflected on the upper quarter rolls across the panel with yaw.
      vec3 h=normalize(toEye+L);
      float curve=max(0.,1.-dot(wNormal,h));
      float highlight=.15*exp2(-83.*curve)+1.55*exp2(-528.*curve);
      wRim+=mix(wbSodium,vec3(1.),.22)*highlight*p*lambert;
     #endif
    }
   }
  }
  #ifdef WB_CLEARCOAT
   outgoingLight+=wRim+wColor*(.016+diffuseColor.rgb*.284);
  #else
   #ifdef LAMBERT
    outgoingLight+=.52*wColor*diffuseColor.rgb/(vec3(1.)+.30*wColor);
   #else
    outgoingLight+=wColor*diffuseColor.rgb;
   #endif
   //roadChevron
  #endif
 }`;

function create(ctx){
 const {T,scene,track,sun,renderer,id,courseGroup}=ctx,cfg=night[id]||night.bay;
 const undo=[],owned=new Set(),group=new T.Group();
 const cars=new Map();
 let dead=false;
 function unfit(record){
  for(const revert of record.finishes.values())revert();
  if(!record.mesh)return;
  record.mesh.removeFromParent();
  record.mesh.geometry.dispose();record.mesh.material.dispose()
 }
 function dispose(){
  if(dead)return;
  dead=true;
  for(const v of cars.values())unfit(v);cars.clear();
  group.removeFromParent();
  for(const v of owned)v.dispose();owned.clear();
  while(undo.length)undo.pop()();
 }
 // Do not leave any shaders, tints, scene nodes or car fittings behind
 // if construction stops halfway and the host has to return to daylight.
 try{
 group.name='Night | lamps';scene.add(group);
 const light=new T.Color(cfg.key),moon=new T.Vector3(-.62,cfg.tilt,-.79);
 const a=track.at(id==='campus'?155:27);
 moon.set(-sin(a.yaw+.185),cfg.tilt,-cos(a.yaw+.185)).normalize();
 const V=v=>({value:v});
 const gain=V(new T.Vector2(1,1)),axle=V(new T.Vector4(2,0,0,1));
 const tailTrace=V(new T.Vector2(.68,2.16)),projector=V(new T.Vector4()),aim=V(new T.Vector3());
 const nearby=[new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)];
 const lights={wbFixture:V(nearby),wbProjector:projector,wbAim:aim,wbSodium:V(light),wbLampGain:gain};
 const traffic=V(Array.from({length:3},()=>new T.Vector4(1e4,1e4,1,0)));
 function replace(obj,key,val){
  const old=obj[key],own=Object.prototype.hasOwnProperty.call(obj,key);
  undo.push(()=>{if(own)obj[key]=old;else delete obj[key]});obj[key]=val
 }
 function tint(obj,key,c){
  const old=obj[key].clone();
  undo.push(()=>obj[key].copy(old));obj[key].set(c)
 }
 function patch(m,key,fn){
  const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey();
  undo.push(()=>{m.needsUpdate=true});
  replace(m,'customProgramCacheKey',()=>prevKey+'|midnight-r5-'+key+(key==='roadside'&&id==='campus'?'-edu':''));
  replace(m,'onBeforeCompile',function(sh,r){prev.call(this,sh,r);fn(sh)});
  m.needsUpdate=true;
 }
 function rewrite(m,fragment){
  undo.push(()=>{m.needsUpdate=true});
  replace(m,'fragmentShader',fragment);m.needsUpdate=true
 }
 const hemi=ctx.hemi||scene.children.find(x=>x.isHemisphereLight);
 if(hemi){
  tint(hemi,'color',0xabcaff);tint(hemi,'groundColor',0x796382);
  replace(hemi,'intensity',.273);
 }
 tint(sun,'color',0x9dbbff);replace(sun,'intensity',.57);
 tint(scene.fog,'color',cfg.fog);replace(scene.fog,'near',12);replace(scene.fog,'far',id==='campus'?528:478);
 tint(scene,'background',cfg.fog);replace(renderer,'toneMappingExposure',.83);
 // Reuse the existing mounts: campus, port, town, bridge and alpine gallery.
 // Each station supplies the same coordinates to its lens, halo and light.
 const L=track.length,n=2*Math.round(L/(2*cfg.step)),step=L/n;
 const lamps=[],mast=[],glass=[],halos=[];
 const anchor=(p,d,h,f=0)=>[p.x+cos(p.yaw)*d-sin(p.yaw)*f,p.y+h,p.z-sin(p.yaw)*d-cos(p.yaw)*f];
 const tau=2*PI;
 const metal=0x56617a,cap=0x26344b,silver=0x8899a4;
 function station(s,e,h,d,old=0){
  const q=track.at(s),pt=(x,y,z=0)=>anchor(q,x*e,y,z);
  const p=pt(d,h);
  lamps.push({s,e,pos:p,row:old});
  function quad(list,a,b,c,d,col){list.push([a,b,c,d,col])}
  function block(list,x,y,z,w,t,l,col){
   const v=(a,b,c)=>pt(x+w*a*.5,y+b*t,z+l*c*.5);
   const P=v(-1,0,-1),Q=v(1,0,-1),R=v(1,0,1),S=v(-1,0,1);
   const A=v(-1,1,-1),B=v(1,1,-1),C=v(1,1,1),D=v(-1,1,1);
   quad(list,P,Q,B,A,col);quad(list,Q,R,C,B,col);quad(list,R,S,D,C,col);
   quad(list,S,P,A,D,col);quad(list,A,B,C,D,col);quad(list,P,S,R,Q,col);
  }
  if(!old){
   // Flared foot and tapered post, with a two-segment swept arm.
   function tube(x0,y0,x1,y1,r0,r1,c){
    let length=Math.hypot(x1-x0,y1-y0),nx=(y1-y0)/length,ny=(x0-x1)/length;
    const rim=(x,y,r,j)=>pt(x+nx*r*cos(tau*j/6),y+ny*r*cos(tau*j/6),r*sin(tau*j/6));
    for(let j=0;j<6;j++)quad(mast,rim(x0,y0,r0,j),rim(x0,y0,r0,j+1),rim(x1,y1,r1,j+1),rim(x1,y1,r1,j),c)
   }
   const pole=7.64;
   block(mast,pole,-.13,0,.39,.37,.39,cap);
   tube(pole,.23,pole,.88,.16,.107,metal);
   tube(pole,.88,pole,h-.794,.089,.049,metal);
   tube(pole,h-.80,pole-.47,h-.28,.053,.046,silver);
   tube(pole-.47,h-.28,d+.23,h+.129,.046,.045,silver);
   block(mast,d,h+.038,0,1.15,.124,.35,cap);
   block(glass,pole,.842,0,.22,.068,.22,0xf8b871);
  }
  if(old===5){
   // Both bridge piers interrupt the normal post spacing. Clamp a pair
   // of lamps to the piers at the inside face, clear of suspension cables.
   block(mast,7.86,h+.148,0,1.63,.126,.16,metal);
   block(mast,d,h+.046,0,1.18,.132,.39,cap);
  }
  if(old!==2)block(glass,d,h-.012,0,old===4?.558:.97,.06,old===4?.265:.30,0xffedc8);
  halos.push([pt(d,h-.038),old===2?1.51:2.49,0,.03,[1,.766,.483]]);
 }
 if(id==='campus'){
  for(let s=44;s<L-94;s+=28)station(s,s%56===44?-1:1,6.246,7.58,3);
 }else{
  for(let s=25;s<L;s+=25){
   if(min(abs(s-L*.25),abs(s-L*.5),abs(s-L*.75))<=(id==='bay'?6:8))continue;
   const town=id==='bay'?s>1910&&s<2540:id==='coast'?s>3290&&s<4120:s>3370&&s<4100;
   if(town)station(s,-1,5.026,7.8,4);
   if(s<290||s>(id==='bay'?2990:L-290))station(s,1,5.026,7.8,4);
  }
 }
 for(let j=0;j<n;j++){
  let s=(j+.40)*step;
  if(id==='campus'&&s>26&&s<L-89)continue;
  if(id==='coast'&&s>1210&&s<2340||id==='ridge'&&s>1462&&s<1674)continue;
  const avoid=[0,35,L/4,L/2,3*L/4];
  if(id==='ridge')avoid.push(114,1290,3376,4205);
  if(id==='campus')avoid.push(20);
  if(id==='bay')avoid.push(1936,1989,2102,2180,2190,2200,2283,2376,2518);
  for(const x of avoid)if(abs(x-s)<3.5)s=x+(s<x?-4:4);
  const e=j%2?-1:1;
  if(lamps.some(l=>l.e===e&&min(abs(l.s-s),L-abs(l.s-s))<18))continue;
  station(s,e,cfg.h,5.27);
 }
 if(id==='coast'){
  for(const s of [1570,2010])for(const e of [-1,1])station(s,e,7.06,7.16,5);
  for(let i=0;i<160;i+=5){
   const s=1227+i*7;
   if(min(abs(s-1570),abs(s-2010))>10)for(const e of [-1,1])station(s,e,7.058,6.131,1);
  }
 }
 if(id==='ridge')for(let j=0;j<22;j++)for(let e of [-1,1])station(1470+j*9,e,5.937,5.4,2);
 // Architectural light is anchored to existing fixtures, never a projected
 // overlay. Small emitters share the road glass and corona batches.
 function lantern(p,w,h,d,c,r,hue=[.98,.62,.27]){
  const [x,y,z]=p;
  const box=[[x-w,y-h,z-d],[x+w,y-h,z-d],[x+w,y-h,z+d],[x-w,y-h,z+d]];
  for(let i=0;i<4;i++){
   const a=box[i],b=box[(i+1)%4];
   glass.push([a,b,[b[0],y+h,b[2]],[a[0],y+h,a[2]],c]);
  }
  glass.push([...box.map(a=>[a[0],y+h,a[2]]),c]);
  if(r>0)halos.push([p,r,0,min(.28,max(w,d)+.03),hue]);
 }
 if(id==='coast'){
  for(const s of [1570,2010])for(const e of [-1,1]){
   const m=track.at(s);
   lantern(anchor(m,10.4*e,63.89),.203,.19,.203,0xff392c,4.26,[1,.116,.041]);
   for(const side of [-1,1])for(const h of [4.6,21.8,40.72,55.]){
    lantern(anchor(m,10.4*e,h,3.584*side),.13,.071,.068,0xffcb78,1.85)
   }
  }
  // Follow the actual parabolic cable at a subset of its hanger sockets.
  for(const [u,v] of [[1260,1570],[1570,2010],[2010,2320]]){
   const n=Math.round((v-u)/8);
   for(let i=2;i<n-1;i+=2){
    const t=i/n,h=6.1+52.8*(u===1260?t*t:v===2320?(1-t)**2:(2*t-1)**2);
    const p=track.at(u+(v-u)*t);
    for(const e of [-1,1])lantern(anchor(p,9.49*e,h+.265),.122,.094,.122,0xffd391,1.46);
   }
  }
 }
 if(id==='campus'){
  for(let s=127;s<406;s+=18){
   const p=anchor(track.at(s),-(17.65+1.95*sin(.049*s)+4.19),3.327);
   lantern(p,.224,.161,.224,0xfac57e,1.68);
  }
  // The lake's curved footbridge, with matching reflections in the ripples.
  for(let i=-12;i<=12;i+=2)for(const e of [-1,1]){
   const p=[366+6.35*i,4.58+4.53*cos(i*PI/28),526+2.26*e+i*.68];
   lantern(p,.122,.099,.122,0xffcf89,1.39);
  }
  for(let i=0;i<6;i++){
   const a=PI*i/3;
   lantern([387+4.76*cos(a),6.852,476+4.76*sin(a)],.28,.26,.28,0xffb858,1.98);
  }
  for(let k=0;k<12;k+=2){
   const p={x:695,y:3.21,z:302,yaw:-.42};
   for(const e of [-1,1]){
    const pt=anchor(p,.348*e,9.23+k*3.07,-6.109);
    const other=anchor(p,.348*e,12.02+k*3.07,-6.109);
    const a=cos(p.yaw)*.282,b=sin(p.yaw)*.282;
    const corners=q=>[[q[0]-a,q[1],q[2]+b],[q[0]+a,q[1],q[2]-b]];
    glass.push([...corners(pt),...corners(other).reverse(),k===4?0x839bb2:0xc49561]);
   }
  }
 }
 // Fixed-size, soft-edged light slots. Fade out *before* switching to
 // the next post, including where the 9 m gallery transitions to open road.
 const rows=[-1,1].map(e=>lamps.filter(l=>l.e===e).sort((a,b)=>a.s-b.s));
 for(const row of rows)row.forEach((l,i)=>{
  const prev=row[(i+row.length-1)%row.length],next=row[(i+1)%row.length];
  l.before=min(18.8,(l.s-prev.s+L)%L*.497);
  l.after=min(18.8,(next.s-l.s+L)%L*.497);
 });
 // Atlas RG: illumination by side. BA: reflection lobes. One filtered texel
 // read per road fragment rather than one lighting pass per roadside lamp.
 const count=2048,profile=new Uint8Array(count*4);
 for(let i=0;i<count;i++){
  const s=L*(i+.5)/count;
  for(const l of lamps){
   const ds=abs(l.s-s),d=min(ds,L-ds);if(d>32)continue;
   const e=l.e===1?1:0;
   const k=4*i+e,amp=l.row===2?.68:l.row===1?1.:.93;
   const shape=l.row===1||l.row===5?.0095:.014;
   profile[k]=max(profile[k],Math.round(255*amp*Math.pow(2,-d*d*shape)));
   profile[k+2]=max(profile[k+2],Math.round(255*amp*Math.pow(2,-d*d*.0052)));
  }
 }
 const circuit=new T.DataTexture(profile,count,1,T.RGBAFormat,T.UnsignedByteType);
 circuit.wrapS=T.RepeatWrapping;circuit.magFilter=circuit.minFilter=T.LinearFilter;
 circuit.needsUpdate=true;owned.add(circuit);
 function batch(list,m,name){
  let P=[],C=[],I=[];
  const rgb=new T.Color();
  for(const [a,b,c,d,tint] of list){
   const k=P.length/3;rgb.setHex(tint);
   for(const pt of [a,b,c,d]){P.push(...pt);C.push(rgb.r,rgb.g,rgb.b)}
   I.push(k,k+1,k+2,k,k+2,k+3)
  }
  list.length=0;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setIndex(I);g.computeVertexNormals();
  const o=new T.Mesh(g,m);o.name=name;group.add(o);owned.add(g);owned.add(m);
 }
 batch(mast,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Night | cantilevers');
 batch(glass,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}),'Night | luminous glass');
 function flare(list,parent,name,owner){
  const P=[],U=[],C=[],I=[],F=[];
  for(const [p,r,sgn,bias,co] of list){
   const k=P.length/3;
   for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    P.push(...p);U.push(u,v);F.push(sgn,bias);C.push(co[0],co[1],co[2],r);
   }
   I.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry();
  for(const [n,ar,k] of [['position',P,3],['uv',U,2],['luminous',C,4],['carrier',F,2]])g.setAttribute(n,new T.Float32BufferAttribute(ar,k));
  g.setIndex(I);
  const m=new T.ShaderMaterial({uniforms:{brake:V(0)},vertexShader:glowVS,fragmentShader:glowFS,
   transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
  const o=new T.Mesh(g,m);o.renderOrder=12;o.name=name;
  if(owner)owner.mesh=o;
  parent.add(o);return o;
 }
 const bloom=flare(halos,group,'Night | atmospheric scatter');owned.add(bloom.geometry);owned.add(bloom.material);
 halos.length=0;
 // Only two factory pigments represent curve chevrons (world/routes and
 // campus). Emulate microprismatic tape: strongest back to the headlamp,
 // falling off towards the sides and at a distant or overhead camera.
 const amber=new T.Color(id==='campus'?0xf2ce59:0xffbe3e).toArray().map(x=>x.toFixed(6));
 const tape=`
 #if defined(LAMBERT) && defined(USE_COLOR) && !defined(USE_MAP)
   vec3 pigment=vColor.rgb-vec3(${amber.join(',')});
   if(dot(pigment,pigment)<.000012){
    vec3 along=wBody*inversesqrt(max(.002,wbD2));
    float cone=smoothstep(.78,.969,dot(along,wbAim));
    float face=smoothstep(.29,.86,-dot(along,wNormal));
    float retro=smoothstep(.82,.98,-dot(along,toEye));
    float reach=1.-smoothstep(108.,175.,sqrt(wbD2));
    outgoingLight+=vec3(.64,.284,.029)*cone*face*retro*reach*wbLampGain.x;
   }
 #endif`;
 function receive(sh,paint){
  Object.assign(sh.uniforms,lights);
  sh.fragmentShader=(paint?'#define WB_CLEARCOAT\n':'')+receiverUniforms+
   sh.fragmentShader.replace('#include <output_fragment>',(paint?wash:wash.replace('//roadChevron',tape))+'\n#include <output_fragment>');
 }

 const seen=new Set();
 courseGroup.traverse(o=>{
  const m=o.material;if(!m||seen.has(m)||Array.isArray(m))return;
  seen.add(m);
  // Mapped foliage in the original game is unlit. Darken its actual tint
  // (not global exposure) so that distant tree cards don't shine at night.
  if(m.isMeshBasicMaterial&&m.alphaTest>.2)tint(m,'color',0x546888);
  if(m.isMeshStandardMaterial)replace(m,'envMapIntensity',m.envMapIntensity*.13);
  if(m.alphaTest>.2&&m.emissiveMap&&m.map?.image?.width>512)
   replace(m,'emissiveIntensity',m.emissiveIntensity*.15);
  if(m.isShaderMaterial){
   if(m.uniforms?.horizon&&m.uniforms?.airTime){
    replace(m.uniforms,'solar',V(moon));replace(m.uniforms,'mist',V(new T.Color(cfg.fog).convertLinearToSRGB()));
    rewrite(m,lunar)
   }else if(m.uniforms?.shallowWater){
    replace(m.uniforms,'solar',V(moon));
    replace(m.uniforms,'mist',V(new T.Color(cfg.fog).convertLinearToSRGB()));
    // Preserve ripples, swan silhouettes, the bridge and the original tide;
    // darken the reflected environment and align the glints with the moon.
    replace(m.uniforms,'waterKey',V(new T.Color(.92,1.,1.25)));
    let water=m.fragmentShader;
    if(id==='campus'){
     water=water.replace('c=mix(c,mist,smoothstep(85.,555.,depth));',`
      c*=vec3(.213,.274,.411);
      // Intersect the perturbed reflection ray with the arched rail on a
      // single local height estimate, then resolve its individual lanterns.
      vec2 ray=-v.xz/max(.043,v.y);
      vec2 start=d+ray*(h2+1.14);
      float level=4.58+4.53*cos(clamp((start.x-366.)*.017669,-1.57,1.57));
      vec2 qBridge=d+ray*(level-.23);
      float dx=qBridge.x-366.;
      float dz=abs(qBridge.y-526.-dx*.107087)-2.26;
      float xLamp=mod(dx+6.35,12.7)-6.35;
      float flicker=.25+.75*smoothstep(-.33,.45,riff.y+swell.x);
      float lanterns=(1.-smoothstep(77.,84.,abs(dx)))*exp2(-.128*dz*dz-.37*xLamp*xLamp);
      vec2 toPavilion=d+ray*6.65-vec2(387.,476.);
      float posts=length(toPavilion)-4.76;
      c+=vec3(.72,.43,.127)*flicker*(.7*lanterns+.32*exp2(-.41*posts*posts));
      c=mix(c,mist,smoothstep(85.,355.,depth));`);
    }else{
     water=water.replace('c=mix(c,mist,smoothstep(83.,575.,depth));',`
      c*=vec3(.201,.264,.403);
      c+=vec3(.134,.183,.255)*pow(glow,45.)*(.52+.62*sparkle);
      c=mix(c,mist,smoothstep(83.,575.,depth));`);
    }
    rewrite(m,water)
   }else if(m.fragmentShader.includes('vec4(tint,opacity')){
    rewrite(m,m.fragmentShader.replace('vec4(tint,opacity','vec4(tint*vec3(.20,.24,.31),opacity'))
   }
   return
  }
  // Light the original facade atlas, never an extra floating window plane.
  const university=id==='campus'&&m.emissiveMap===m.map&&m.map?.image?.width===1024&&
     m.map?.image?.height===1024&&m.emissive?.getHex()===0x9fb8c6;
  const block=o.name?.startsWith('District |')&&m.map?.image?.width===2048&&m.map?.image?.height===2048;
  const reading=o.name==='南信大 · 图书馆 · 阅览室窗墙';
  if(o.name==='南信大 · 图书馆 · 四面钟')replace(m,'emissiveIntensity',.73);
  if(o.name==='图书馆 · 铜檐导光槽')replace(m,'emissiveIntensity',.74);
  if(university||block||reading){
   if(university)replace(m,'emissiveIntensity',.14);
   patch(m,reading?'reading':university?'dorm':'street',sh=>{
    const selection=reading?
     'float windowMask=step(.063,pane.x)*step(pane.x,.945)*step(.254,pane.y)*step(pane.y,.932);':
     university?'float windowMask=step(.074,pane.x)*step(pane.x,.93)*step(.20,pane.y)*step(pane.y,.96);':
     'float windowMask=step(4.5,cell.y)*step(cell.y,6.5)*step(.047,pane.x)*step(pane.x,.95)*step(.05,pane.y)*step(pane.y,.96);';
    sh.fragmentShader=sh.fragmentShader.replace('#include <output_fragment>',`
     vec2 tile=vUv*${reading?'vec2(6.,4.)':'8.'};
     vec2 cell=floor(tile),pane=fract(tile);
     ${selection}
     float choice=fract(sin(dot(cell,vec2(6.35,8.97)))*3682.705);
     vec3 windowHue=mix(vec3(.97,.546,.194),vec3(.35,.63,.82),step(.87,choice));
     float shine=windowMask*step(.45,choice)*(.32+.6*pane.y);
     outgoingLight+=windowHue*shine*diffuseColor.g*${reading?'4.3':'2.8'};
     #include <output_fragment>`);
   })
  }
  if((m.isMeshLambertMaterial&&m.vertexColors&&!m.map&&!m.transparent&&!m.alphaTest)||/^(HQ:雨后切石|HQ:如意云纹·浅浮雕)$/.test(m.name)){
   patch(m,'roadside',sh=>receive(sh,false));
  }
  if(m.userData?.mistbaySurface==='road'){
   patch(m,'headlights',sh=>{
    Object.assign(sh.uniforms,{wbLampGain:gain,wbSodium:V(light),wbCircuit:V(circuit),
     wbInvLength:V(1/L),wbAxle:axle,wbTraffic:traffic,wbTailTrace:tailTrace});
    // The road painter's daylight specular contribution is limited for night.
    sh.fragmentShader=roadDecl+sh.fragmentShader.replace('outgoingLight+=pool*','outgoingLight+=.135*pool*')
     .replace('#include <output_fragment>',roadShade+'\n#include <output_fragment>')
   })
  }
 });
 // Locate the active optical meshes instead of assuming a common car size.
 // Attachment positions stay local to the moving car, independently of view.
 function fit(actor){
  const parent=actor.root;
  if(cars.has(parent))return cars.get(parent);
  parent.updateMatrixWorld(true);
  const inv=parent.matrixWorld.clone().invert(),M=new T.Matrix4(),v=new T.Vector3();
  let beam=null,tail=null;
  const finishes=new Map();
  const record={mesh:null,beam:null,tail:null,finishes};
  cars.set(parent,record);
  parent.traverse(o=>{
   const name=o.material?.name;
   if(name==='paint'&&!finishes.has(o.material)){
    // Cars are cached by the garage. Revert both callbacks, AND evict
    // r149's per-material uniforms table when taking this fixture down.
    const m=o.material,prev=m.onBeforeCompile,cache=m.customProgramCacheKey,key=cache.call(m);
    const a=Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'),b=Object.prototype.hasOwnProperty.call(m,'customProgramCacheKey');
    finishes.set(m,()=>{
     if(a)m.onBeforeCompile=prev;else delete m.onBeforeCompile;
     if(b)m.customProgramCacheKey=cache;else delete m.customProgramCacheKey;
     m.dispose();m.needsUpdate=true;
    });
    m.customProgramCacheKey=()=>key+'|midnight-coat-1';
    m.onBeforeCompile=function(sh,r){prev.call(this,sh,r);receive(sh,true)};
    m.needsUpdate=true;
   }
   if(name!=='drl'&&name!=='tail')return;
   const front=name==='drl',a=o.geometry?.attributes.position;
   if(!a)return;
   M.multiplyMatrices(inv,o.matrixWorld);
   let count=0,ax=0,ay=0,az=0;
   for(let j=0;j<a.count;j++){
    v.fromBufferAttribute(a,j).applyMatrix4(M);
    if((front?-v.z:v.z)<1.18||v.x<.36||v.y<.25||v.y>1.34)continue;
    // Filter bumper reflectors and the DRL side return. A weighted
    // optical centre keeps the highlight seated on a curved light bar.
    if(!front&&v.y<.508)continue;
    const dx=(v.x-.685)*6.3;
    const w=1./(1.+dx*dx);
    count+=w;ax+=v.x*w;ay+=v.y*w;az+=v.z*w;
   }
   if(count){
    const pt=[ax/count,ay/count,az/count];
    if(front)beam=pt;else tail=pt;
   }
  });
  beam=beam||[.71,.62,-2.09];tail=tail||[.71,.685,2.14];
  const sources=[];
  for(const side of [-1,1]){
   sources.push([[beam[0]*side,beam[1]+.024,beam[2]-.026],.588,-1,.083,[.69,.88,1.]]);
   sources.push([[tail[0]*side,tail[1],tail[2]+.037],.39,1,.064,[1.,.079,.041]]);
  }
  flare(sources,parent,'Night | driving optics',record);
  record.beam=beam;record.tail=tail;return record;
 }
 let active;
 function onCarChange(host){
  if(dead)return;
  const p=host?.player||ctx.player;
  if(!p?.root)return;
  // Keep the patched finish resident while its garage model is cached.
  active=p.root;const a=fit(p);tailTrace.value.set(a.tail[0],a.tail[2])
 }
 onCarChange(ctx);
 for(const a of ctx.rivals||[])fit(a);
 function update(f){
  if(dead)return;
  const p=f.player;if(!p||!p.root)return;
  if(active!==p.root)onCarChange(f);
  const a=cars.get(p.root);
  a.mesh.material.uniforms.brake.value=max(p.brake||0,p.handbrake||0);
  const ca=cos(p.yaw),sa=sin(p.yaw),pitch=p.pitch||0,h=a.beam[1],z=-a.beam[2];
  axle.value.set(z,p.y,pitch,h);
  // The in-world projector lights signposts, traffic and barriers, not just
  // pavement. Both the projector and the paired road pattern follow yaw.
  projector.value.set(p.x-sa*(z+.13),p.y+h+z*pitch,p.z-ca*(z+.13),h);
  aim.value.set(-sa,pitch,-ca).normalize();
  const rivals=f.rivals||ctx.rivals;
  for(let i=0;i<3;i++){
   const a=rivals?.[i],r=traffic.value[i];
   if(!a?.root?.visible){r.set(1e4,1e4,1.,0);continue}
   const o=fit(a);o.mesh.material.uniforms.brake.value=max(a.brake||0,a.handbrake||0);
   const q=a.root.rotation.y;r.set(a.root.position.x,a.root.position.z,cos(q),-sin(q))
  }
  // Only two street positions feed the local receivers. Light pools
  // farther away are already in the road's baked atlas.
  for(let j=0;j<2;j++){
   let best=L,near=null,edge=0;
   for(const l of rows[j]){
    let delta=p.s-l.s;
    if(delta>L*.5)delta-=L;else if(delta<-.5*L)delta+=L;
    const d=abs(delta);
    if(d<best){best=d;near=l;edge=delta>0?l.after:l.before}
   }
   const o=nearby[j];
   if(near&&edge>0){
    const fade=1.-smooth(.28*edge,edge,best);
    o.set(near.pos[0],near.pos[1],near.pos[2],(near.row===2?.68:2.04)*fade);
   }else o.w=0;
  }
 }
 return {update,dispose,onCarChange}
 }catch(error){dispose();throw error}
}
root.WBNight={create};
})(window);
