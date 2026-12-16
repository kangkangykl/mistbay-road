/* MISTBAY / 天鹅湖 • wind, soft shallows, reed banks, boardwalk and a drifting flock.
   Original game art. No extra render target, imported illustration, reflection camera
   or GPU texture. All distances are metres in the fictional closed circuit. */
(function(root){
'use strict';
const {cos,sin,PI,abs,hypot,min,max}=Math, TAU=2*PI;
const birds=[[-6,4],[-3.4,8.6],[1.2,7.4],[5.9,10.1],[9.8,5.3]];
const lakeShader=`
varying vec3 pos;
uniform float time;
uniform sampler2D field;
uniform vec3 solar;
uniform vec3 deepWater;
uniform vec3 shallowWater;
uniform vec3 waterKey;
uniform vec3 mist;

float margin(vec2 p) {
 vec2 r=(p-vec2(358.,504.))*vec2(1.20,.78);
 float m=length(r)-70.+4.*cos(.073*p.y)+3.*sin(.096*p.x);
 m=min(m,length((p-vec2(396.,552.))*vec2(1.08,1.))-42.);
 return min(m,length((p-vec2(338.,437.))*vec2(1.25,1.))-40.);
}
vec3 ripple(vec2 local, vec2 origin, vec2 view, float shift) {
 vec2 diff=local-origin;
 vec2 forward=vec2(-origin.y,origin.x)/max(1.,length(origin));
 float axis=dot(diff,forward);
 float d=length(diff+forward*(.57-.13*axis)+vec2(.18,-.10)*sin(shift+diff.x*1.32));
 float turn=1.-smoothstep(.15,3.86,d);
 float v=.48+.52*smoothstep(-1.14,.42,-axis);
 float ring=.5+.5*sin(11.2*d-time*2.68+shift+.51*sin(7.*axis+shift));
 float glimmer=ring*ring*ring*turn*v*smoothstep(.54,1.03,d);
 float shadow=1.-smoothstep(.33,.85,length(diff-forward*axis*.42));
 // A short broken white echo trailing the body, not a solid concentric halo.
 vec2 body=diff+view*.29+forward*.236;
 float sunken=length(body-forward*dot(body,forward)*.43);
 float echo=1.-smoothstep(.23,.58,sunken+.074*sin(shift+18.*axis));
 return vec3(glimmer,shadow,echo);
}
void main() {
 vec3 eye=cameraPosition-pos;
 float depth=max(.04,length(eye));vec3 v=eye/depth;
 vec2 xz=pos.xz;
 vec3 c=mist;
 // The original plane extends four kilometres beyond campus. Skip all local
 // work outside the projected lake, especially in the rear-view reflection.
 if(abs(xz.x-358.)<91. && abs(xz.y-497.)<112. && depth<588.) {
  vec2 p=xz*vec2(.020,.089);
  vec2 drift=texture2D(field,p*vec2(.28,.21)+time*vec2(.002,.0012)).gb-.5;
  vec2 swell=texture2D(field,p+drift*.023+time*vec2(.0015,-.005)).gb-.5;
  // Two non-parallel wave trains share the existing mipmapped texture.
  vec2 fetch=mat2(.8,.6,-.6,.8)*xz;
  vec2 riff=texture2D(field,fetch*vec2(.106,.295)+swell*.029-time*vec2(.003,.011)).gb-.5;
  riff*=1.-.76*smoothstep(27.,128.,depth);
  vec2 nrm=vec2(.143,.18)*swell+vec2(.17,.22)*riff.yx+drift*.112;
  vec3 n=normalize(vec3(nrm.x,1.,nrm.y));
  float facing=clamp(dot(v,n),.0,1.);
  float r=1.-facing;
  vec2 disturb=(riff*.33+swell*.64+drift*.86)*min(3.25,.66+.016*depth);
  vec2 d=xz+disturb;
  float shore=margin(d);
  float shoal=smoothstep(-14.,-.6,shore);
  vec3 bottom=mix(deepWater*vec3(.75,1.15,1.06),vec3(.25,.52,.43),shoal);
  // Waterline-scale variations reuse the sampled wave field. Calm warm
  // shallows under the bank, neutral high spots out on the water.
  float closeBank=(1.-smoothstep(24.,104.,depth))*shoal;
  float breakUp=clamp(.57+1.18*swell.x+.62*riff.y,.0,1.);
  float tuck=smoothstep(-4.5,-.18,shore);
  bottom=mix(bottom,bottom*vec3(.78,.76,.69),closeBank*tuck*(.32+.38*breakUp));
  // Strong sky reflection at grazing angles. Bank colour stays visible
  // at steeper angles; the transition follows the perturbed water normal.
  float edge=r*r;
  c=mix(bottom,shallowWater,.062+.55*edge);
  c=mix(c,mist,.55*edge*edge*r);
  c*=.998+.21*drift.y+.08*riff.x+.13*swell.y;
  // Approximate sky/foliage occlusion with the same cusp as the shoreline.
  // Reflect one horizontal slice of the bank and bridge, not a second scene.
  vec2 reach=-v.xz/max(.15,v.y);
  vec2 reflected=d+reach*(9.4+3.4*drift.x);
  float hedge=margin(reflected)+(drift.x*7.+swell.y*3.8+riff.x*2.4);
  float occlusion=smoothstep(-5.,3.,hedge)*(.58+.25*r);
  vec3 tree=mix(vec3(.115,.205,.195),vec3(.38,.45,.29),.48+drift.y+riff.y*.41);
  c=mix(c,tree,occlusion*(.75+.21*swell.y));
  // Keep near-bank bows and tree-shadows readable without drawing a
  // second scene or baking a fake reflection stripe.
  c*=1.-.14*smoothstep(-4.7,1.7,shore);
  c*=1.-.10*closeBank*occlusion*(1.-breakUp);
  // Mirror of the bowed footbridge. A first hit refines its height.
  float h=3.26+4.53*cos(clamp((d.x-366.)*.017671,-1.57,1.57));
  vec2 br=d+reach*(h-.28);
  float h2=3.26+4.53*cos(clamp((br.x-366.)*.017671,-1.57,1.57));
  br=d+reach*(h2-.28);
  float deck=1.-smoothstep(2.,3.5,abs(br.y-526.-(br.x-366.)*.107087));
  float colu=abs(mod(d.x-366.+12.7,25.4)-12.7);
  float piers=(1.-smoothstep(.66,1.54,colu))*(1.-smoothstep(1.,4.,abs(d.y-526.-(d.x-366.)*.107087)));
  float shade=abs(xz.y-526.-(xz.x-366.)*.107087+h*.55);
  c*=1.-.20*(1.-smoothstep(2.,4.,shade));
  c=mix(c,vec3(.33,.316,.275),(.34+.17*swell.y)*deck);
  c=mix(c,vec3(.57,.56,.485),.53*piers);
  // Fold one analytic silhouette over the waterline in view space. This
  // prevents a floating roof-coloured circle detached from its posts.
  vec2 pv=vec2(387.,476.)-d;
  if(dot(pv,pv)<154.*154.) {
   float horizon=max(.001,length(v.xz));
   vec2 dir=-v.xz/horizon;
   float side=pv.x*dir.y-pv.y*dir.x;
   float ahead=dot(pv,dir);
   float fall=clamp(v.y/horizon,0.,3.0);
   float hP=ahead*fall+.45*swell.x+.12*riff.x;
   float a=abs(side);
   float span=sqrt(max(0.,41.-side*side));
   float cover=(1.-smoothstep(6.4,7.36,a))*smoothstep(-.7,.2,hP+span*fall);
   float top=1.-smoothstep(11.88,12.92,hP+min(4.64,a*.76));
   float ledge=1.-smoothstep(.52,1.07,abs(hP-3.02)-span*fall);
   float brim=smoothstep(6.86,7.68,hP+span*fall)*top;
   float rails=(1.-smoothstep(.1,.37,abs(hP-4.32)-.32*span*fall));
   float pylons=(1.-smoothstep(.19,.36,min(abs(a-2.32),abs(a-4.59)))) * step(hP,8.1);
   vec3 echo=mix(vec3(.28,.23,.19),vec3(.68,.56,.35),smoothstep(7.48,9.6,hP+span*fall));
   float amount=max(max(.66*brim,.53*ledge),max(.64*pylons,.49*rails));
   float walk=(1.-smoothstep(1.,2.,abs(d.y+reach.y*3.24-476.)))*smoothstep(391.,394.,d.x+reach.x*3.24);
   c=mix(c,echo,max(.45*walk,cover*amount)*smoothstep(.3,.8,horizon)*clamp(.54+.91*riff.x+.38*swell.y,.035,.96));
  }
  float flash=max(.0,dot(reflect(-v,n),solar));
  c+=waterKey*(.26*pow(flash,30.)+1.62*pow(flash,361.))*(1.-.8*occlusion);
  float ridge=smoothstep(.20,.41,swell.y*.52+riff.x*.86+drift.x*.27);
  c+=vec3(.98,.90,.69)*.072*ridge;
  // Broken small glints along the water only, not a uniform border.
  // WaterKey also carries the existing night/snow attenuation.
  c+=waterKey*(.052*closeBank*ridge*(1.-occlusion)*smoothstep(.32,.7,facing));
  vec2 rp=xz-vec2(352.,476.);
  if(dot(rp,rp)<289.) {
   float turn=.055*time;
   mat2 orbit=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
   vec2 local=orbit*(rp+disturb*.37+riff*.093);
   vec2 glance=orbit*reach;
   vec3 foam=vec3(0.);
   ${birds.map((a,i)=>'foam+=ripple(local,vec2('+a[0].toFixed(2)+','+a[1].toFixed(2)+'),glance,'+(i*2.3).toFixed(2)+');').join('\n   ')}
   c*=1.-.46*min(1.,foam.y);
   c=mix(c,vec3(.83,.91,.87),clamp(foam.z*(.44+1.02*riff.y+.47*swell.x),0.,.68));
   c+=vec3(.61,.82,.795)*(mix(.25,.41,smoothstep(7.,23.,depth))*foam.x)*clamp(.84+riff.y*1.7,.18,1.37);
  }
  c=mix(c,mist,smoothstep(85.,555.,depth));
 }
 gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
 #include <encodings_fragment>
}`;

function dress(c){
 const {T,Batch,solid,local,xyz,terrain,beam,cylinder,col}=c;
 let state=0x5117;
 const R=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)>>>8)/16777216;
 const spec={};
 function place(g,key,limit,shadow=1){
  if(!g.i.length)return;
  spec[key]=g.i.length/3;
  const m=g.emit(solid,shadow,limit);
  m.name='荷岸 · '+key;
  return m;
 }
 // A hexagonal timber viewing pavilion. Relief here follows the campus-photo
 // silhouette; dimensions and location are original to the game.
 const jetty=new Batch(), X=387,Z=476,Y=3.32;
 const at=(r,h,t)=>[X+r*cos(t),Y+h,Z+r*sin(t)];
 const brace=(a,b,w,h)=>beam(jetty,a,b,w,h);
 const tile=0xc18b35, rim=0xffd07e, gold=0xecac46, tim=0x8a4131, rail=0xaa5631, edge=0x713629,stone=0xc9c3aa, ebon=0x514336;
 const disk=(y,r,b,h,color)=>cylinder(jetty,local(X,y,Z),r,b,h,color,6);
 disk(Y-.76,6.84,6.92,.73,ebon);disk(Y-.135,6.94,6.94,.135,stone);
 // Walkway parallel to the lake's short axis, supported to below water level.
 jetty.box(local(409.3,Y-.53,Z),33.1,.5,3.12,ebon);
 for(let j=0;j<44;j++){
  const x=393.04+j*.756;
  jetty.box(local(x,Y-.082,Z),.733,.108,3.26,col(0xac7350,.86+.23*R()));
 }
 for(const s of [-1,1]){
  for(let j=0;j<12;j++){
   const x=393.53+j*2.952,z=Z+1.48*s;
   jetty.box(local(x,-1.8,z),.237,Y+3.03,.237,rail);
   jetty.box(local(x,Y+1.19,z),.28,.12,.28,stone);
   if(j<11)for(const h of [.44,1.03])brace([x,Y+h,z],[x+2.952,Y+h,z],h<1?.097:.145,tim);
  }
 }
 // Roof tiles, rising corners and shadow under the eaves, entirely one batch.
 const roof=(a,b,r,h,curve,t)=>{
  const p=at(r,h,a),q=at(r,h,b);
  return [p[0]+(q[0]-p[0])*t,p[1]+curve*(2*t-1)**2,p[2]+(q[2]-p[2])*t];
 };
 for(let i=0;i<6;i++){
  const a=i*PI/3,b=(i+1)*PI/3;
  const v=at(4.78,0,a);
  cylinder(jetty,local(v[0],-1.6,v[2]),.54,.48,5.40,stone,8);
  cylinder(jetty,local(v[0],Y+.34,v[2]),.232,.215,4.49,tim,9);
  for(const h of [3.91,4.34])brace(at(4.78,h,a),at(4.78,h,b),.26,edge);
  for(const r of [4.8,5.12,5.52]){
   const h=4.20+(r-4.8)*.62;brace(at(r-.36,h,a),at(r+.42,h,a),.27,r===5.12?0x4f6057:tim);
  }
  if(i!==0&&i!==5){
   for(const h of [.22,1.05])brace(at(6.3,h,a),at(6.3,h,b),.15,tim);
   for(let j=0;j<6;j++)brace(roof(a,b,6.3,0,0,j/6),roof(a,b,6.3,1.11,0,j/6),.09,rail);
   brace(at(5.54,.44,a),at(5.54,.44,b),.36,rail);
  }
  const tiers=[[7.36,4.11,.89],[6.39,4.49,.47],[4.61,5.27,.20],[2.95,6.25,.10],[1.40,7.43,.05],[.26,8.46,.01]];
  const arc=(i,t)=>roof(a,b,...tiers[i],t);
  for(let j=0;j<9;j++){
   const p=j/9,q=(j+1)/9;
   const p0=arc(0,p),q0=arc(0,q);
   brace(p0,q0,.24,edge);
   brace([p0[0],p0[1]+.117,p0[2]],[q0[0],q0[1]+.117,q0[2]],.105,rim);
   for(let j2=0;j2<tiers.length-1;j2++){
    jetty.face(arc(j2,p),arc(j2,q),arc(j2+1,q),arc(j2+1,p),col(j2?gold:tile,.89+.16*R()));
    if(j===0)brace(arc(j2,0),arc(j2+1,0),.224,rim);
   }
  }
  const wing=arc(0,0);brace(wing,at(7.58,5.47,a),.13,tile);
  brace(wing,at(7.36,4.38,a),.051,ebon);
  const l=at(6.52,3.74,a);cylinder(jetty,local(...l),.148,.21,.36,0xac5322,6);
 }
 disk(Y+8.43,.39,.44,.26,ebon);disk(Y+8.69,.38,.12,.78,rim);disk(Y+9.45,.12,.015,.47,tile);
 const legacyJetty=place(jetty,'六角亭与栈桥',475,2);
 root.WBCampusLake1217?.dress(c,legacyJetty);

 // Trace the triangulated land mesh rather than a theoretical oval. This keeps
 // the toes of the reeds at the actual waterline, including the little inlets.
 const bank=new Batch();
 let grass=0,pebbles=0;
 for(let k=0;k<198;k++){
  const t=TAU*(k+.65*R())/198,dx=cos(t),dz=sin(t)*1.32;
  let lo=21,hi=114;
  for(let i=0;i<9;i++){
   const m=(lo+hi)/2;
   if(terrain(358+m*dx,498+m*dz)>0)hi=m;else lo=m;
  }
  const x=358+lo*dx,z=498+lo*dz;
  if(abs(z-526-.107087*(x-366))<3.8||x>380&&abs(z-Z)<3.3)continue;
  const margin=.45*sin(t*17)+.39*cos(t*5)+.24*sin(t*9);
  const amount=margin+.31*R();
  if(amount<-.10)continue;
  // Battered blocks and pale water-washed pebbles between clumps.
  for(let j=0;j<(margin<0?1:2);j++){
   const v=R()*1.8-.1,xx=x+dx*v+R()*1.7-.87,zz=z+dz*v+R()*1.74-.88,yy=terrain(xx,zz);
   if(yy<-.34||yy>1.8)continue;
   const a=1.31*R()+.50,h=.26+.44*R(),ang=t+.63*R(),color=col(j?0xb8a483:0x888772,.74+.42*R());
   const A=(i,f,g)=>[xx+a*f*cos(ang+i*TAU/5),yy+g*h,zz+a*f*.71*sin(ang+i*TAU/5)];
   for(let i=0;i<5;i++){
    bank.face(A(i,1,-1.8),A(i+1,1,-1.8),A(i+1,.6,.8),A(i,.6,.8),color);
    bank.face(A(i,.6,.8),A(i+1,.6,.8),A(0,0,1.25),null,color);
   }
   pebbles++;
  }
  if(amount<.08)continue;
  const tone=R()>.4?0x82752b:0x657839;
  for(let j=0;j<10;j++){
   const u=R()*3.5-1.25, xx=x+dx*u+R()*2-1, zz=z+dz*u+R()*2-1, y=terrain(xx,zz);
   if(y<-.65||y>1.19)continue;
   let h=.44+1.12*R()+.72*amount,ang=R()*TAU,w=.085+R()*.12;
   const bend=.087+.44*R(),a=sin(ang),b=cos(ang),c=col(R()>.85?0xb0944f:tone,.76+.75*R());
   const blade=(s,d,k)=>[xx+w*s*a+bend*d*b,y+h*k,zz+w*s*b-bend*d*a];
   bank.face(blade(-1,0,-.19),blade(1,0,-.19),blade(.57,.27,.55),blade(-.57,.27,.55),c);
   bank.face(blade(-.57,.27,.55),blade(.57,.27,.55),blade(0,1,1),null,c);
   if(j%5===0)bank.face(blade(-.28,1,.92),blade(.28,1,.92),blade(0,1.38,1.19),null,0xb58b45);
   grass++;
  }
 }
 place(bank,'水岸芦苇与石滩',293);
 const flock=new Batch(),far=[];
 // Smooth Catmull profiles for the close travelling shot, plus a sparse
 // index range referencing the same vertices at road distance. No extra draw.
 function skin(p,ring,tint,n=8,axis=0,samples=1,distant=true){
  const first=flock.v.length/3,L=ring.length;
  function sample(i,t){
   const b=ring[i];if(!t)return b;
   const a=ring[max(0,i-1)],c=ring[i+1],d=ring[min(i+2,L-1)];
   return b.map((v,k)=>v+.5*t*((c[k]-a[k])+t*((2*a[k]-5*v+4*c[k]-d[k])+t*(3*(v-c[k])+d[k]-a[k]))));
  }
  const count=(L-1)*samples;
  for(let row=0;row<=count;row++){
   const i=Math.floor(row/samples),t=row/samples-i;
   const [f,h,w,d,x=0]=sample(i,t),c=Array.isArray(tint)?tint[i]:tint;
   for(let j=0;j<n;j++){
    const a=TAU*j/n,dx=max(.0002,w)*cos(a),dy=max(.0002,d)*sin(a);
    const pt=xyz(p,x+dx,h+(axis?0:dy),f+(axis?dy:0));
    flock.vertex(pt,c);
    if(row>0){
     const q=first+row*n+j,r=first+row*n+(j+1)%n;
     flock.i.push(q-n,r-n,r,q-n,r,q);
    }
   }
  }
  if(distant){
   const step=n>=10?2:1;
   for(let row=samples;row<=count;row+=samples)for(let j=0;j<n;j+=step){
    const q=first+row*n+j,r=first+row*n+(j+step)%n,a=q-n*samples,b=r-n*samples;
    far.push(a,b,r,a,r,q);
   }
  }
 }
 for(let i=0;i<birds.length;i++){
  const [x,z]=birds[i],p=local(x,0,z,PI-Math.atan2(z,x)), white=0xfffaf0,ivory=0xf5f4ef;
  skin(p,[[-1.27,.44,.009,.01],[-.938,.352,.25,.165],[-.76,.305,.37,.254],[-.28,.248,.49,.342],[.14,.235,.49,.343],[.47,.234,.372,.285],[.648,.256,.25,.221],[.73,.26,.119,.132],[.749,.26,.01,.01]],ivory,12,0,2);
  for(const j of [-1,1]){
   const arch=.026*sin(i*2.44);
   skin(p,[[-1.10,.585,.007,.006,.28*j],[-.65,.467,.113,.15,.349*j],[-.058,.39,.147,.201,.353*j],[.38,.335,.058,.063,.318*j],[.41,.31,.005,.005,.28*j]],0xe3e4e4,10,0,2);
   // Each folded wing has a stepped row of primaries under a smooth fan of coverts.
   for(let k=0;k<6;k++){
    const u=k/5,z=-1.117+.529*u,h=.705-.4*u+arch+.016*sin(i+u*4.1),x=.264+.176*u;
    const y=.60-.27*u+arch;
    skin(p,[[z,h,.002,.003,x*j],[z+.084,h-.027,.042,.038,(x+.026)*j],[z+.351,y+.017,.081,.073,(x+.076)*j],[z+.561,y+.003,.069,.061,(x+.079)*j],[z+.827,y-.049,.011,.012,(x-.006)*j]],k%2?ivory:white,6,0,1,k===0||k===2);
   }
   skin(p,[[-.681,.692+arch,.006,.008,.303*j],[-.365,.568+arch,.097,.146,.349*j],[-.074,.489+arch,.128,.135,.364*j],[.326,.389,.082,.083,.337*j],[.436,.352,.011,.014,.25*j]],white,10,0,2);
  }
  const lean=[.075,-.016,.014,.046,-.042][i], z0=1.34*lean;
  skin(p,[[.42,.265,.222,.246],[.513,.42,.169,.189],[.508,.541,.128,.149],[.409,.704,.098,.105],[.331,.887,.084,.093],[.329,1.057,.080,.087],[.396,1.182,.081,.094],[.512,1.293,.093,.114],[.59,1.35,.093,.123],[.663,1.39,.051,.100]].map(a=>[a[0]+lean*a[1],...a.slice(1)]),white,12,1,3);
  // Rounded cheek, tapered orange bill and dark raised basal knob.
  const skull=rows=>rows.map(a=>[a[0]+z0,...a.slice(1)]);
  skin(p,skull([[.48,1.317,.006,.007],[.533,1.347,.088,.094],[.647,1.343,.126,.125],[.744,1.332,.109,.106],[.82,1.321,.062,.061],[.853,1.31,.01,.01]]),white,12,0,2);
  skin(p,skull([[.745,1.315,.072,.068],[.818,1.31,.088,.079],[.85,1.297,.079,.057],[.88,1.286,.074,.047],[1.006,1.232,.063,.028],[1.047,1.222,.039,.024],[1.057,1.216,.012,.012]]),[0x332925,0x221f1a,0x37241a,0xfb8c25,0xe67926,0x743618,0x42271a],10);
  skin(p,skull([[.765,1.372,.018,.014],[.807,1.382,.060,.044],[.851,1.368,.043,.038],[.874,1.339,.007,.009]]),0x302927,8,0,2,false);
  for(let j of [-1,1]){
   skin(p,skull([[.692,1.355,.004,.008,.118*j],[.736,1.352,.018,.024,.108*j],[.815,1.338,.022,.049,.075*j],[.844,1.334,.012,.025,.066*j]]),0x372922,8,0,1,false);
   const dot=(x,y,z,w,tint)=>{
    const circle=(a)=>xyz(p,j*x,y+sin(a)*w,z0+z+cos(a)*w);
    for(let k=0;k<9;k++)flock.face(xyz(p,j*(x+.003),y,z0+z),circle(k*TAU/9),circle((k+1)*TAU/9),null,tint);
   };
   dot(.128,1.359,.703,.024,0x251d16);dot(.132,1.359,.703,.017,0x0d1012);dot(.136,1.367,.71,.0056,0xfffde6);
  }
 }
 const closeCount=flock.i.length;
 for(let i=0;i<far.length;i++)flock.i.push(far[i]);
 const m=place(flock,'白天鹅',0,0);
 spec['白天鹅']=closeCount/3;spec.far=far.length/3;
 m.geometry.setDrawRange(closeCount,far.length); // Prewarm the road LOD, never both ranges together.
 m.position.set(352,0,476);
 c.animate.push((t,cam)=>{
  const p=cam.position,d=(p.x-352)**2+(p.z-476)**2;
  m.visible=d<335**2;
  if(m.visible){
   m.rotation.y=-t*.055;m.position.y=.014*sin(t*1.66);
   m.rotation.x=.0021*sin(t*1.88);m.rotation.z=.0021*cos(t*1.26);
   const close=d<56**2;
   m.geometry.setDrawRange(close?0:closeCount,close?closeCount:far.length);
  }
 });
 spec.reeds=grass;spec.stones=pebbles;spec.flock=birds.length;
 c.scene.userData.wbShore=spec;
}
root.WBShoal=Object.freeze({dress,lakeShader});
})(typeof window!=='undefined'?window:globalThis);
