/* MISTBAY • 765 aerodynamic rear section, reference silhouette revision.
 * Adjacent dark titanium tubes, bent rocker, recessed wheel evacuation and diffuser.
 * Shapes reconstructed from the supplied track references. No external media.
 * Local axes: z aft, y up. Only called by the MCL coach from the 2.015 deck seam.
 */
(function(G) {
'use strict';
const TAU=2*Math.PI,{cos,sin,abs,sqrt,max,min}=Math,S=[-1,1];
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,l=0,h=1)=>min(h,max(l,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const sep=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i)), shift=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
const between=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t));
function curve(knots,x){
 const n=knots.length-1;if(x<=knots[0][0])return knots[0][1];if(x>=knots[n][0])return knots[n][1];
 let i=0;while(i<n-1&&knots[i+1][0]<x)i++;
 const a=knots[max(i-1,0)],b=knots[i],c=knots[i+1],d=knots[min(i+2,n)],l=c[0]-b[0],u=(x-b[0])/l;
 return mix(b[1],c[1],u*u*(3-2*u))+u*(1-u)*l*((1-u)*(c[1]-a[1])/(c[0]-a[0])-u*(d[1]-b[1])/(d[0]-b[0]));
}
function MclTail({T,B,lite,paint,trim,ink,satin,bright,optic,ruby,tail,hi,reverseLight,grille,air,finish,mclSections}) {
 const back=lite?grille:new T.MeshBasicMaterial({color:0x040609,side:T.DoubleSide,toneMapped:false});
 const carbon=lite?trim:finish(0x121518,.24,.406,{envMapIntensity:.25});
 const grid=lite?grille:finish(0x363c43,.30,.55,{envMapIntensity:.43});
 const brushed=lite?satin:finish(0x545652,.63,.432,{envMapIntensity:.29});
 const hot=lite?trim:finish(0x292e34,.44,.518,{envMapIntensity:.154});
 const soot=lite?grille:finish(0x121414,.16,.68,{envMapIntensity:.065});
 const rim=lite?air:finish(0x394149,.48,.509,{envMapIntensity:.131});
 const reflector=lite?ruby:finish(0x4f090b,.28,.24,{emissive:0x2b0205,envMapIntensity:.4});
 if(!lite){
  back.name='765 • cavity return';
  carbon.name='765 • rear satin twill';
  grid.name='765 • charcoal mesh';
  brushed.name='765 • titanium';
  hot.name='765 • heat film';
  soot.name='765 • dark bores';
  rim.name='765 • micro bevel titanium';
  reflector.name='765 • passive reflectors';
  grid.customProgramCacheKey=()=> 'mcl-rear-grille-soft';
  grid.onBeforeCompile=sh=>sh.fragmentShader=sh.fragmentShader.replace('#include <output_fragment>',
    'outgoingLight *= .69;\n#include <output_fragment>');
  carbon.customProgramCacheKey=()=> 'mcl-tail-twill';
  carbon.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 mclTailP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmclTailP=position;');
   sh.fragmentShader='varying vec3 mclTailP;\n'+sh.fragmentShader.replace('#include <output_fragment>',[
    'vec2 xy=vec2(mclTailP.x+mclTailP.z*.39,mclTailP.y+mclTailP.z*.74)*183.;',
    'vec2 uv=vec2(xy.x+xy.y,xy.x-xy.y);',
    'float wa=sin(uv.x*3.1415926),wb=sin(uv.y*3.1415926);',
    'float filterX=1.-smoothstep(.27,.92,length(fwidth(uv)));',
    'float mclFib=(wa*wb+.38*abs(wa))*filterX;',
    'outgoingLight*=.53+mclFib*.097;',
    '#include <output_fragment>'].join('\n'));
  };
  hot.customProgramCacheKey=()=> 'mcl-color-temper';
  hot.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 mclHot;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmclHot=position;');
   sh.fragmentShader='varying vec3 mclHot;\n'+sh.fragmentShader.replace('#include <output_fragment>',[
    'float h=smoothstep(2.108,2.186,mclHot.z);',
    'float w=sin((mclHot.z+sin(mclHot.x*320.)*.001)*545.);',
    'vec3 temper=mix(vec3(.58,.65,.72),vec3(.642,.678,.705),h);',
    'outgoingLight*=mix(vec3(.44),temper,h)*(.65+.05*w*(1.-smoothstep(.0005,.0021,fwidth(mclHot.z))));',
    '#include <output_fragment>'].join('\n'));
  };
 }

 // Lofts on the bow-shaped back face. White bridge tucks inside the black
 // grille, and deeper adjacent surfaces are visible through real openings.
 const zBent=a=>curve([[0,2.296],[.25,2.295],[.422,2.287],[.592,2.269],[.715,2.24],[.822,2.195],[.892,2.151],[.931,2.112],[.943,2.073]],abs(a));
 const topY=a=>curve([[0,.837],[.25,.833],[.46,.855],[.65,.86],[.782,.838],[.880,.823],[.928,.793],[.943,.77]],abs(a));
 const archHi=a=>curve([[0,.637],[.21,.633],[.337,.614],[.51,.607],[.621,.612],[.73,.64],[.822,.686],[.891,.718],[.924,.754],[.943,.77]],abs(a));
 const archLo=a=>curve([[0,.536],[.185,.533],[.298,.526],[.401,.500],[.492,.455],[.589,.369],[.65,.294],[.713,.236],[.791,.179],[.838,.191],[.873,.219],[.91,.266],[.943,.4]],abs(a));
 // Pull the outer return in progressively, with enough trailing length for
 // the rear quarter highlight to flow into the lamp housing. The same
 // spatial map positions the skin, lamp, mesh rims and internal ducts.
 const ext=(x,y,d=0)=>{
  const a=abs(x),w=sm(.726,.943,a),shoulder=sm(.338,.574,y);
  const cheek=sm(.156,.356,y)*sm(.763,.425,y);
  return [x-Math.sign(x)*w*(.019+.021*shoulder+.019*cheek),y,
   zBent(x)+.087*(.63-y)+w*(.034+.019*shoulder-.044*cheek)+d];
 };
 const clean=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)?a:null;
 const seamTop=(s,u)=> clean(mclSections?.tailTop?.(s,u))||[s*.943*u,.836+.013*sin(u*Math.PI)-.066*u**6,2.015];
 const seamSide=(s,v)=> clean(mclSections?.tailSide?.(s,v))||[s*(.890+.053*sm(0,.33,v)),mix(.145,.77,v),2.015];
 const sideXs = lite?[0,.18,.32,.51,.65,.77,.83,.89,.924,.943]:
  [0,.044,.088,.13,.172,.208,.255,.292,.338,.381,.427,.474,.512,.55,.584,.615,.645,.672,.691,.707,.725,.745,.766,.785,.803,.818,.83,.851,.869,.884,.899,.91,.919,.927,.936,.943];
 const all=sideXs.slice(1).reverse().map(x=>-x).concat(sideXs);
 const finishSide=lite?carbon:trim;

 for(const s of S){

  const topStations=Array.isArray(mclSections?.tailU)?mclSections.tailU:sep(lite?12:27,u=>u);
  const upper=topStations.map(u=>{
   const a=seamTop(s,u),y=topY(a[0]),p=ext(a[0],y,-.023);
   const seam=shift(a,0,-.001,-.007);
   const roll=t=>shift(between(a,p,t),0,.009*sin(Math.PI*t)*sm(1,.78,u),0);
   return [seam,a,roll(.29),roll(.67),p,ext(a[0],y-.008,-.015),ext(a[0],y-.022,-.028)];
  });
  // Most of the top strip is open/vent black, only shoulders are painted.

  const split=topStations.findIndex(v=>v>=.655);
  B.rows(carbon,upper.slice(0,split+1).map(a=>a.slice(0,6)));
  B.rows(paint,upper.slice(split).map(a=>a.slice(0,6)));
  B.rows(finishSide,upper.map(a=>a.slice(5)));


 }


 // Back of the mesh is a real recessed volume. Leave the center of the
 // heating module open to its own long tubes, not capped by the common mesh.
 const room=.227,maskX=[...new Set(all.concat([-room,room]))].sort((a,b)=>a-b);
 const cover=(row,lo,hi,d,tuck)=>B.rows(back,row.map(x=>{
   const y0=lo(x),y1=hi(x),inlet=tuck?-.035*sm(.26,0,Math.abs(x)):0;
   return [ext(x,y0,d+inlet),ext(x,mix(y0,y1,.4),d+.010+inlet),ext(x,y1,d+inlet)]
 }));
 for(const s of S)cover(maskX.filter(x=>s*x>=room),x=>archHi(x)-.026,x=>topY(x)+.007,-.056,false);
 const mid=maskX.filter(x=>Math.abs(x)<=room);
 cover(mid,x=>archHi(x)-.026,()=>.711,-.068,true);
 cover(mid,()=>.822,x=>Math.max(.823,topY(x)+.005),-.058,true);
 cover(mid,()=>.705,()=>.836,-.167,false);
 const grilleFloor=x=>archHi(x)+.015,grilleCeil=x=>curve([[0,.802],[.235,.796],[.342,.754],[.49,.769],[.64,.786],[.759,.814],[.836,.802],[.895,.779],[.922,.752]],abs(x));
 const meshAt=(x,y,d)=>ext(x,y,-.014+d);
 B.rows(carbon,all.map(x=>[
  ext(x,archHi(x)-.004,-.002),ext(x,archHi(x)+.005,.005),meshAt(x,grilleFloor(x),.006),
  meshAt(x,grilleFloor(x)+.010,.002),meshAt(x,grilleFloor(x)+.012,-.009)
 ]));
 const clip=(x,y,top,bottom,w)=>abs(x)<w&&y>=bottom(x)&&y<=top(x);
 function punched(top,bottom,width,spanX,spanY,coord,skip=null) {
  if(lite){
   // The inexpensive panel must leave the same center void as the detailed
   // mesh. Without these caps it quietly filled the low-LOD exhaust bores.
   const samples=[...new Set(sep(16,u=>(u*2-1)*width).concat(
      [-.272,-.270,-.228,-.226,.226,.228,.270,.272].filter(x=>Math.abs(x)<width)))].sort((a,b)=>a-b);
   for(let j=1;j<samples.length;j++){
     const a=samples[j-1],b=samples[j],m=(a+b)*.5;
     if(skip?.(m,bottom(m)))continue;
     const edge=x=>{
      const y0=bottom(x),yt=max(top(x),y0);
      if(!skip?.(x,yt))return [coord(x,y0,-.006),coord(x,yt+.002,-.006)];
      let lo=y0,hi=yt;
      for(let k=0;k<12;k++){const y=(lo+hi)*.5;if(skip(x,y))hi=y;else lo=y}
      return [coord(x,y0,-.006),coord(x,max(y0+.0003,lo),-.006)];
     };
     B.rows(grille,[edge(a),edge(b)]);
   }
   return;
  }
  // Join every split hex wall into a single batch, bevel edge facing light.
  const fx=spanX*1.5,fy=spanY*sqrt(3),row=coord;
  for(let j=Math.floor(-width/fx);j*fx<width;j++)for(let h=0;h<=Math.ceil(.75/fy);h++){
   const x=j*fx,y=.142+h*fy+((j&1)?fy*.5:0);
   if(!clip(x,y,top,bottom,width)||skip?.(x,y)||top(x)-bottom(x)<.012)continue;
   const ring=(scale,d)=>sep(6,u=>{
    const X=x+cos(TAU*u)*spanX*scale,Y=y+sin(TAU*u)*spanY*scale;
    const xx=clamp(X,-width,width),yy=clamp(Y,bottom(xx),max(bottom(xx),top(xx)));
    return row(xx,yy,d);
   });
   B.rows(grid,[ring(.998,-.0013),ring(.912,0),ring(.817,-.005)]);
  }
 }
 punched(grilleCeil,grilleFloor,.916,.0192,.0088,meshAt,(x,y)=>abs(x)<.227&&y>.701);
 // An upper matte lip closes the grille to the deck; no flat decal.
 B.rows(carbon,all.map(x=>[
  meshAt(x,max(grilleFloor(x),grilleCeil(x)),-.004),
  ext(x,mix(max(grilleCeil(x),grilleFloor(x)),topY(x),.59),-.006),
  ext(x,topY(x)-.012,-.018)
 ]));

 // 765 shoulder signature: tiny swept red channel with serried end lamps.
 // Main and stop strips share the renderer's actual tail/hi materials.
 const lampK=[[.235,.765],[.295,.760],[.365,.757],[.435,.764],[.505,.777],[.583,.793],[.661,.806],[.736,.811],[.803,.806],[.865,.789],[.916,.767]];
 for(const s of S){
  const lamps=sep(lite?15:36,u=>{
   const x=mix(.246,.914,u),y=curve(lampK,x),w=.00135+.00365*sin(Math.PI*u)**.41;
   return {x:s*x,y,w,z:.006+.003*sin(Math.PI*u)};
  });
  B.rows(carbon,lamps.map(({x,y,w,z})=>[
   ext(x,y-w-.006,z-.013),ext(x,y-w-.005,z+.003),ext(x,y-w-.002,z+.007),ext(x,y-w,z+.007),
   ext(x,y+w,z+.007),ext(x,y+w+.003,z+.006),ext(x,y+w+.005,z-.002),ext(x,y+w+.006,z-.013)
  ]));
  B.rows(ruby,lamps.map(({x,y,w,z})=>[ext(x,y-w,z+.009),ext(x,y+w,z+.009)]));
  B.rows(tail,lamps.map(({x,y,w,z})=>[ext(x,y+w*.4,z+.010),ext(x,y+w*.86,z+.010)]));
  B.rows(hi,lamps.map(({x,y,w,z})=>[ext(x,y-w*.56,z+.011),ext(x,y+w*.23,z+.011)]));
  const shaft=lite?null:lamps.filter((a,i)=>i%4===0&&i>4&&i<43);
  if(shaft)for(const {x,y,w,z} of shaft){
   const d=.006+.003*abs(x);
   B.panel(reflector,[ext(x-d,y-w*.925,z+.011),ext(x+d,y-w*.925,z+.011),ext(x+d,y-w*.62,z+.011),ext(x-d,y-w*.62,z+.011)]);
  }
 }

 // Two racing photos show the same high, horizontal row: four round
 // outlets, one common housing, never stacked. Recessed ceramic-dark
 // bores run ~11 cm rearward into the car; the front diaphragm itself is
 // triangulated around four real apertures so it never fills the openings.
 const cy=.766,cZ=2.298,centreXs=[-.1455,-.0485,.0485,.1455],nB=lite?16:48;
 const capsule=(r,d)=>{
  const k=r*.065,ph=lite?7:14;
  const left=sep(ph,t=>[-.151-k*sin(Math.PI*t),cy+k*cos(Math.PI*t),cZ+d+.052*k*cos(Math.PI*t)]);
  const right=sep(ph,t=>[.151+k*sin(Math.PI*t),cy-k*cos(Math.PI*t),cZ+d-.052*k*cos(Math.PI*t)]);
  return left.concat(right,[left[0]]);
 };
 const pose=(j,r,d)=>{
  const x=centreXs[j],bend=.004*sm(.011,-.096,d)*Math.sign(-x);
  const k=.002*sm(.011,-.109,d);
  return sep(nB,t=>[x+bend+r*cos(TAU*t),cy-k+r*sin(TAU*t),
      cZ+d+.055*r*sin(TAU*t)-.010*Math.abs(x)]);
 };
 // Smoked shield retreats into the heat grille at the ends. Just the
 // aperture shoulders and outer wall catch a low grazing reflection.
 B.rows(carbon,[capsule(1.13,-.057),capsule(1.07,-.025),capsule(1.015,.002),capsule(.975,.008)]);
 B.rows(hot,[capsule(.975,.008),capsule(.953,.009),capsule(.936,.005),capsule(.907,-.004)]);
 const shape=capsule(.907,-.004).slice(0,-1),cut=[];
 for(let j=0;j<4;j++)cut.push(pose(j,.0436,-.004).slice(0,-1));
 const planar=curve=>curve.map(v=>new T.Vector2(v[0],v[1]));
 const mesh=shape.concat(cut.flat());
 for(const f of T.ShapeUtils.triangulateShape(planar(shape),cut.map(planar)))B.panel(carbon,f.map(k=>mesh[k]));
 for(let j=0;j<4;j++){
  const f=(r,d)=>pose(j,r,d);
  B.rows(hot,[f(.0441,-.017),f(.0452,-.006),f(.0454,.001),f(.0450,.009)]);
  B.rows(rim,[f(.0450,.009),f(.0437,.0101),f(.0423,.0094),f(.0414,.0073)]);
  B.rows(hot,[f(.0414,.0073),f(.0410,.001),f(.0406,-.012),f(.0392,-.032)]);
  B.rows(soot,[f(.0392,-.032),f(.0379,-.060),f(.0368,-.089),f(.0358,-.104)]);
  B.panel(back,f(.0358,-.106).slice(0,-1));
  if(!lite){
   // Barely raised rolled seam sits far beyond the outer chamfer,
   // readable only in the exhaust close-up rather than a glowing stripe.
   B.band(hot,f(.0394,-.0288),f(.0392,-.032));
  }
 }

 // White transverse belt. The pockets at the end are holes in the belt,
 // physically closed by a carbon-lined duct only on the inside.
 const leafLo=.679,leafHi=.922;
 const well=(x,t,down)=>{
  const end=sm(.822,.943,abs(x))*(1-sm(.204,.585,t));
  return ext(x-Math.sign(x)*.014*end,t,down+.014*sm(.62,.9,abs(x))*sin(t*Math.PI)-.039*end);
 };
 const hatch=x=>{
  const a=abs(x),k=clamp((a-leafLo)/(leafHi-leafLo)),w=sin(Math.PI*k)**1.29;
  const floor=archLo(x)+.027,roof=archHi(x)-.033;
  const c=clamp(curve([[.66,.291],[.71,.283],[.77,.285],[.821,.301],[.889,.340],[.921,.395],[.943,.453]],a),floor+.015,roof-.015);
  return {m:c-min(.053*w,(c-floor)*.89),h:c+min(.056*w,(roof-c)*.89)};
 };
 const pressed=(x,y)=>{
  const a=abs(x),lo=archLo(x),hi=archHi(x);
  return .012+.012*sm(.55,.86,a)*sm(.086,.28,y-lo)*sm(.04,.197,hi-y)
    -.014*(1-sm(.001,.036,y-lo))-.010*(1-sm(.001,.023,hi-y));
 };

 const coat=(x,y,d=0)=>well(x,y,pressed(x,y)+d);
 const edgeWidth=y=>{
  if(y<archLo(.791))return mix(.761,.791,sm(.145,archLo(.791),y));
  if(y>=.400)return .943;
  let a=.791,b=.943;
  for(let i=0;i<23;i++){const m=(a+b)*.5;if(archLo(m)<y)a=m;else b=m;}
  return (a+b)*.5;
 };
 // Match the side quarter to the same curve that creates the visible
 // white/black boundary. A straight closeout plate would cut across the fin.
 for(const s of S){
  const param=(Array.isArray(mclSections?.tailV)?mclSections.tailV:sep(lite?7:16,u=>u));

  
  // Extra subdivisions ride _on_ the existing seam's straight edge; use
  // the analytic bumper boundary only for the far end of the loft.
  const vs=[...param];
  for(let i=1;i<param.length;i++)vs.push((param[i-1]+param[i])*.5);
  vs.sort((a,b)=>a-b);
  const frontAt=v=>{
    if(v<=0||v>=1)return seamSide(s,v);
    let n=1;while(n<param.length-1&&v>param[n])n++;
    return between(seamSide(s,param[n-1]),seamSide(s,param[n]),(v-param[n-1])/(param[n]-param[n-1]));
  };
  const sideStrip=vs.map(v=>{
   const from=frontAt(v),y=from[1],x=s*edgeWidth(y),low=clamp(y,archLo(x),archHi(x));
   let rim0=coat(x,low),rim=shift(rim0,0,y-low,0);
   if(y<low)rim=shift(rim,-s*.011*(1-sm(.145,low,y)),0,-.052*(1-sm(.145,low,y)));
   if(v>.883){
    const target=ext(s*.937,topY(.937),-.023);
    const f=sm(.883,1,v);
    rim=between(rim,target,f);
   }
   // Longitudinal tangent at the existing quarter seam, then turn across
   // the back. Match the bow carrier tangent so there isn't a second crease
   // where the painted strip meets the stamped bumper and light recess.
   const span=max(.028,rim[2]-from[2]), corner=sm(.13,.45,v)*sm(1,.91,v);
   const cheek=sm(.156,.356,y)*sm(.763,.425,y);
   const near=shift(from,s*(.001+.006*corner-.008*cheek),0,span*.38);
   const far=shift(rim,s*(.008+.010*corner+.013*cheek),0,-span*.29);
   const at=t=>{const q=1-t;return from.map((u,i)=>q**3*u+3*q*q*t*near[i]+3*q*t*t*far[i]+t**3*rim[i])};
   return [shift(from,-s*.001,-.0005,-.005),from,...[.16,.32,.50,.68,.86].map(at),
      rim,shift(rim,-s*.007,-.004,-.012)];
  });
  // Span is fore-to-aft while the station runs bottom-to-top. Reverse
  // the right shell stations so these mirrored surfaces both face out.
  const outward=s>0?sideStrip.slice().reverse():sideStrip;
  B.rows(paint,outward.map(r=>r.slice(0,-1)));
  B.rows(carbon,outward.map(r=>r.slice(-2)));
 }
 
 for(const s of S){
  const line=[...new Set(sideXs.concat(sep(lite?9:18,u=>mix(leafLo,leafHi,u))))].sort((a,b)=>a-b);
  const upper=[],lower=[];
  for(const q of line){
   const x=s*q,hi=archHi(x),lo=archLo(x),{m,h}=hatch(x);
   const h1=clamp(h,lo+.010,hi-.014),l1=clamp(m,lo+.010,hi-.014);
   const inleaf=sm(leafLo,leafLo+.020,q)*sm(leafHi,leafHi-.018,q);
   upper.push([coat(x,hi+.004,-.005),coat(x,hi-.003),coat(x,hi-.016),coat(x,mix(h1,hi,.59)),
     coat(x,mix(h1,hi,.22)),coat(x,h1,-.004*inleaf)]);
   lower.push([coat(x,l1,-.004*inleaf),coat(x,mix(lo,l1,.58)),coat(x,mix(lo,l1,.22)),coat(x,lo+.013),
    coat(x,lo-.003),coat(x,lo-.013,-.012)]);
  }
  B.rows(paint,upper);B.rows(paint,lower);
  // Skin and duct share the exact rim vertices; independent sampling
  // crosses these short concave borders and can show a white/black tear.
  const lips=line.filter(q=>q>=leafLo-1e-9&&q<=leafHi+1e-9).map(a=>{
   const x=s*a,{m,h}=hatch(x),l=archLo(x)+.010,u=archHi(x)-.014;
   return [x,clamp(m,l,u),clamp(h,l,u),sm(leafLo,leafLo+.020,a)*sm(leafHi,leafHi-.018,a)];
  });
  const open=lips.map(([x,l,h,w])=>{
   const t=h-l,d=sm(.0,.035,t);
   return [
    coat(x,h,-.004*w),coat(x,h-t*.038,-.004*w-.013*d),
    coat(x,h-t*.162,-.028*d),coat(x,mix(h,l,.44),-.061*d),
    coat(x,mix(l,h,.24),-.072*d),coat(x,l+t*.110,-.032*d),
    coat(x,l+t*.036,-.004*w-.010*d),coat(x,l,-.004*w)
   ];
  });
  B.rows(carbon,open);
  B.rows(back,open.map(row=>row.slice(3,5)));
  B.rows(carbon,line.map(x=>[
   coat(s*x,archLo(x)-.013,-.012),ext(s*(x-.051*sm(.751,.943,x)),max(.129,archLo(x)-.044),-.102),ext(s*(x-.121*sm(.751,.943,x)),max(.115,archLo(x)-.063),-.166)
  ]));
 }
 

 // The wheelhouse returns into the painted quarter. Its small black
 // outer airfoil is built into the bumper below, not overlaid on the wheel arch.

 // Lower mesh moves up onto the knees either side of a central plate.
 const kneeHi=x=>min(archLo(x)-.012,curve([[0,.505],[.23,.503],[.344,.477],[.449,.393],[.56,.313],[.65,.266]],abs(x)));
 const kneeLo=x=>curve([[0,.317],[.23,.313],[.41,.287],[.535,.259],[.644,.188]],abs(x));
 const knee=(x,y,d)=>ext(x,y,-.022+d);
 B.rows(back,sep(lite?16:36,t=>{
  const x=mix(-.661,.661,t),y=archLo(x)-.003;
  return [ext(x,.154,-.142),ext(x,max(.169,kneeLo(x)-.034),-.093),ext(x,kneeLo(x),-.066),ext(x,y,-.061),ext(x,y+.014,-.057)];
 }));
 const grillShunt=(x,y)=>abs(x)<.271;
 punched(kneeHi,kneeLo,.612,.018,.012,knee,grillShunt);
 B.rows(carbon,sep(lite?14:32,t=>{
  const x=mix(-.648,.648,t),y=kneeLo(x);
  return [ext(x,y+.001,-.038),ext(x,y-.005,-.024),ext(x,y-.014,-.029),ext(x,y-.023,-.059)];
 }));
 for(const s of S){
  const rs=sep(lite?4:13,t=>{
   const x=s*(.285+.278*t),y=mix(.315,.273,t),z=-.018+.005*sin(TAU*t);
   const w=.0053*sin(Math.PI*t)**.46;
   return [ext(x,y-w,z),ext(x,y+w,z),ext(x,y+w+.002,z-.01),ext(x,y-w-.002,z-.01)];
  });
  B.rows(carbon,rs);
  B.rows(reflector,rs.map(row=>[shift(row[0],0,.0007,.0007),shift(row[1],0,-.0008,.0007)]));
  if(reverseLight&&!lite){
   B.rows(reverseLight,sep(8,t=>{
    const x=s*mix(.271,.354,t),y=.446-.077*t;
    const h=.0065*sin(Math.PI*t)**.62;
    return [ext(x,y-h,-.014),ext(x,y+h,-.0135)];
   }));
  }
 }

 // Long carbon undertray. Lower side section curves up into the wheel
 // outputs, with seven distinct split fins and a dark mechanical crossbeam.
 const trail=x=>curve([[0,.091],[.44,.092],[.646,.105],[.739,.123],[.815,.146],[.868,.145],[.911,.132]],abs(x));
 const deck=x=>curve([[0,2.348],[.23,2.347],[.47,2.334],[.658,2.285],[.765,2.237],[.845,2.175],[.903,2.097]],abs(x));
 const skid=(x,dy=0,dz=0)=>[x-Math.sign(x)*.118*sm(.62,.908,abs(x))*sm(.078,.406,-dz),trail(x)+dy,deck(x)+dz];
 const archSeal=(s,a)=>{
  const k=sm(.79,.918,a),b=.056*sm(.738,.918,a)+.017*k,x=s*(a-b),lo=trail(x)+.033;
  const y=max(lo+.025,archLo(a)+.027-.063*k);
  return [ext(x,y,-.073-.044*k),ext(x,mix(lo,y,.47),-.101-.024*k),ext(x,lo,deck(x)-zBent(x)-.056-.011*k),skid(x,.029,-.107)];
 };
 for(const s of S){
  const cap1=sep(lite?11:22,u=>archSeal(s,mix(.548,.918,u)));
  B.rows(carbon,cap1);
  const last=cap1.at(-1);
  B.band(carbon,last,last.map(([x,y,z],i)=>[x-s*(.007+.0025*i),y-.0015*i,z-.023-.002*i]));
 }
 const picks=all.filter(x=>abs(x)<.895).concat([-.895,.895]).sort((x,z)=>x-z);
 const tray=picks.map(x=>[
  skid(x,.078-.044*sm(.72,.89,abs(x)),-.426),skid(x,.091-.054*sm(.72,.89,abs(x)),-.275),skid(x,.087-.042*sm(.72,.89,abs(x)),-.154),
  skid(x,.071,-.049),skid(x,.068,-.010),skid(x,.059,.001),
  skid(x,.047,.003),skid(x,.041,-.006),skid(x,.038,-.029),skid(x,.040,-.134),skid(x,.054,-.344)
 ]);
 B.rows(carbon,tray.map(row=>row.slice(0,7)));
 B.rows(ink,tray.map(row=>row.slice(6)));
 // Close top to bottom along corresponding chord positions. A long fan
 // across the concave section was visible as crossed foil at the rear tyre.
 for(const f of [tray[0],tray.at(-1)]){
  const anchors=[f[10],f[10],f[9],f[8],f[7],f[6]];
  for(let i=1;i<=5;i++){
   const a=f[i-1],b=f[i],c=anchors[i],d=anchors[i-1];
   if(d===c)B.panel(carbon,[a,b,c]);else B.panel(carbon,[a,b,c,d]);
  }
 }
 // Return at the tray edge so the metal rim cannot peek behind the body.
 for(const s of S)B.rows(carbon,sep(lite?7:11,u=>{
   const x=s*mix(.785,.895,u),v=sm(.78,.91,abs(x));
   return [skid(s*(abs(x)-.002),.038,-.030),skid(s*(abs(x)-.004),.045,-.017),skid(s*(abs(x)-.012),.070+.016*v,-.063),
     skid(s*(abs(x)-.064-.021*v),.057,-.119)];
 }));
 if(!lite)B.pipe(carbon,tray.map(row=>row[5]),.0018,5);
 for(const x0 of [-.733,-.49,-.29,-.092,.092,.29,.49,.733]){
  const a=abs(x0),side=Math.sign(x0),o=sm(.51,.74,a),root=deck(x0)+.012,y0=trail(x0);
  const fin=[
   [-.320,.133,side*.038],[-.250,.094,side*.035],[-.172,.051+.023*o,side*.023],[-.103,.028+.034*o,side*.010],
   [-.061,.020+.039*o,side*.004],[-.041,.029+.046*o,-side*.003],[-.028,.079+.053*o,-side*.012],[-.014,.124+.053*o,-side*.016],
   [-.065,.159+.032*o,-side*.022],[-.160,.164+.035*o,-side*.026],[-.251,.157,-side*.019]
  ];
  const roof=d=>trail(x0)+curve([[-.43,.078-.044*o],[-.275,.091-.054*o],[-.154,.087-.042*o],[-.049,.071],[-.01,.068],[.001,.059]],d+.012)-.002;
  const prof=lite?[fin[0],fin[2],fin[4],fin[6],fin[8],fin[10]]:fin;
  const face=(dx,dy,dz)=>prof.map(([d,y,e],i)=>[x0+e+dx*(1+.4*sin(Math.PI*i/(prof.length-1))),min(y+dy,roof(d)),root+d+dz]);
  const a1=face(-.007,0,0),a2=face(.007,0,0),bevel1=face(-.009,.003,-.004),bevel2=face(.009,.003,-.004);
  B.panel(carbon,bevel1);B.panel(carbon,bevel2.slice().reverse());
  B.rows(carbon,[bevel1,a1,a2,bevel2].map(b=>b.concat([b[0]])));
 }
 if(!lite){
  const tube=(m,a,b,r,n=6)=>B.pipe(m,[a,b],r,n);
  tube(carbon,[-.591,.187,2.214],[.591,.187,2.214],.026,8);
  tube(soot,[-.363,.214,2.110],[.363,.214,2.110],.009,7);
  for(const s of S){
   tube(soot,[s*.418,.248,2.101],[s*.287,.212,2.131],.010,7);
   tube(ink,[s*.555,.196,2.112],[s*.462,.234,2.104],.010,6);
   for(let i=0;i<12;i++)B.box(grid,s*(.108+.022*i),.222+sin(i*.26)*.005,2.116,.004,.023,.005);
   tube(ink,[s*.307,.172,2.153],[s*.203,.234,2.135],.014,6);
  }
  const joint=(x,r,z)=>sep(17,t=>[x+r*cos(TAU*t),.196+r*sin(TAU*t),z]);
  B.rows(soot,[joint(0,.027,2.127),joint(0,.035,2.136),joint(0,.030,2.154)]);
  B.panel(soot,joint(0,.029,2.154).slice(0,-1));
 }
 
 // Blank brand-unaffiliated club plate. Yellow on the rear, letterforms are
 // rendered geometry over a thin rolled plate. No fonts, textures or decal files.
 const tag=lite?paint:finish(0xefc02c,.19,.29,{envMapIntensity:.48});
 const tagBlue=lite?trim:finish(0x1a5095,.25,.25,{envMapIntensity:.54});
 if(!lite){tag.name='765 • rear registration';tagBlue.name='765 • registration sideband';}
 const plateZ=2.353,plateY=.412;
 function rounded(w,h,r,d){
  return [0,1,2,3].flatMap(i=>sep(lite?1:4,t=>{
   const a=(i+t)*Math.PI*.5;
   return [(i===0||i===3?w-r:r-w)+r*cos(a),plateY+(i<2?h-r:r-h)+r*sin(a),plateZ+d+.226*((i<2?h-r:r-h)+r*sin(a))];
  }));
 }
 const lips=(w,h,r,d)=>{const points=rounded(w,h,r,d);return [...points,points[0]];};
 B.rows(carbon,[lips(.291,.068,.015,-.039),lips(.27,.063,.009,-.021),lips(.264,.061,.009,-.006)]);
 B.rows(ink,[lips(.264,.061,.009,-.006),lips(.259,.0565,.005,-.002),lips(.253,.052,.004,.001)]);
 B.panel(tag,rounded(.253,.052,.004,.0011));
 const px=(x,y,d)=>[x,plateY+y,plateZ+d+.226*y];
 B.panel(tagBlue,[px(-.249,-.048,.0018),px(-.204,-.048,.0018),px(-.204,.048,.0018),px(-.249,.048,.0018)]);
 if(!lite){
  const glyph={
   R:[[[0,0],[0,1],[.70,1],[.93,.84],[.93,.59],[.72,.45],[0,.45]],[[.44,.45],[1,0]]],
   A:[[[0,0],[.455,1],[.59,1],[1,0]],[[.22,.4],[.81,.4]]],
   C:[[[1,.88],[.85,1],[.23,1],[0,.77],[0,.24],[.24,0],[.84,0],[1,.15]]],
   E:[[[1,1],[0,1],[0,0],[1,0]],[[0,.50],[.83,.50]]],
   7:[[[0,1],[1,1],[.37,0]]],
   6:[[[.95,.88],[.77,1],[.34,1],[.095,.78],[.03,.51],[.03,.21],[.23,0],[.75,0],[.975,.20],[.96,.43],[.75,.56],[.32,.56],[.05,.40]]],
   5:[[[.99,1],[.15,1],[.083,.56],[.735,.56],[.967,.398],[.954,.181],[.76,0],[.16,0],[0,.16]]],
   M:[[[0,0],[0,1],[.50,.50],[1,1],[1,0]]],
   I:[[[.5,1],[.5,0]]],
   S:[[[1,1],[.20,1],[0,.84],[.10,.61],[.90,.44],[1,.18],[.83,0],[0,0]]],
   T:[[[0,1],[1,1]],[[.5,1],[.5,0]]],
   B:[[[0,0],[0,1],[.81,1],[1,.79],[.75,.52],[0,.52]],[[.75,.52],[1,.27],[.80,0],[0,0]]],
   Y:[[[0,1],[.5,.46],[1,1]],[[.5,.46],[.5,0]]],
   L:[[[0,1],[0,0],[1,0]]]
  };
  const mark=(name,start,wide,high,spacing,transform,m,rad)=>{
   for(let i=0;i<name.length;i++)for(const p of glyph[name[i]]||[]) B.pipe(m,p.map(([u,v])=>transform(start+(spacing+wide)*i+u*wide,high*v)),rad,5);
  };
  mark('RACE 765',-.182,.041,.061,.013,(x,y)=>px(x,y-.031,.0031),ink,.0041);
  mark('MISTBAY',-.080,.017,.012,.006,(x,y)=>coat(x,.553+y,.0037),brushed,.00128);
  const rearCam=coat(0,.51,.004);
  B.box(carbon,...rearCam,.069,.017,.010);
  B.orb(optic,0,rearCam[1]-.002,rearCam[2]+.005,.009,.006,.004,9);
  B.orb(satin,.003,rearCam[1]-.0008,rearCam[2]+.009,.0019,.0016,.0015,5);
  for(const s of S){
   B.box(carbon,s*.089,.503,2.314,.038,.021,.014);
   B.box(air,s*.089,.494,2.319,.027,.004,.008);
   B.orb(satin,s*.244,plateY-.03,plateZ-.0046,.0031,.0031,.0034,7);
   B.orb(satin,s*.244,plateY+.03,plateZ+.009,.0031,.0031,.0034,7);
  }
 }
}
G.WBMclTail=MclTail;
})(window);

