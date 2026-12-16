/* MISTBAY • 765 aerodynamic rear section. Original parameterized geometry.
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
 const carbon=lite?trim:finish(0x13171b,.38,.35,{envMapIntensity:.40});
 const grid=lite?air:finish(0x252a31,.42,.53,{envMapIntensity:.39});
 const brushed=lite?satin:finish(0x5f666d,.81,.328,{envMapIntensity:.55});
 const hot=lite?air:finish(0x323634,.66,.34,{envMapIntensity:.44});
 const rim=lite?satin:finish(0x828487,.84,.253,{envMapIntensity:.65});
 const reflector=lite?ruby:finish(0x4f090b,.28,.24,{emissive:0x2b0205,envMapIntensity:.4});
 if(!lite){
  back.name='765 • cavity return';
  carbon.name='765 • twill';
  grid.name='765 • shaped mesh';
  brushed.name='765 • titanium';
  hot.name='765 • heat stained 304';
  rim.name='765 • machined edges';
  reflector.name='765 • passive reflectors';
  carbon.customProgramCacheKey=()=> 'mcl-tail-twill';
  carbon.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 mclTailP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmclTailP=position;');
   sh.fragmentShader='varying vec3 mclTailP;\n'+sh.fragmentShader.replace('#include <output_fragment>',[
    'vec2 xy=vec2(mclTailP.x+mclTailP.z*.39,mclTailP.y+mclTailP.z*.74)*183.;',
    'vec2 uv=vec2(xy.x+xy.y,xy.x-xy.y);',
    'float wa=sin(uv.x*3.1415926),wb=sin(uv.y*3.1415926);',
    'float filterX=1.-smoothstep(.27,.92,length(fwidth(uv)));',
    'float mclFib=(wa*wb+.38*abs(wa))*filterX;',
    'outgoingLight*=.474+mclFib*.090;',
    '#include <output_fragment>'].join('\n'));
  };
  hot.customProgramCacheKey=()=> 'mcl-color-temper';
  hot.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 mclHot;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmclHot=position;');
   sh.fragmentShader='varying vec3 mclHot;\n'+sh.fragmentShader.replace('#include <output_fragment>',[
    'float h=smoothstep(2.228,2.286,mclHot.z);',
    'float w=sin((mclHot.z+sin(mclHot.x*320.)*.001)*545.);',
    'vec3 temper=mix(vec3(.48,.67,.91),vec3(.81,.76,.66),h);',
    'outgoingLight*=mix(vec3(.5),temper,h)*(.738+.08*w*(1.-smoothstep(.0005,.0021,fwidth(mclHot.z))));',
    '#include <output_fragment>'].join('\n'));
  };
 }

 // Lofts on the bow-shaped back face. White bridge tucks inside the black
 // grille, and deeper adjacent surfaces are visible through real openings.
 const zBent=a=>curve([[0,2.296],[.25,2.295],[.422,2.287],[.592,2.269],[.715,2.24],[.822,2.195],[.892,2.151],[.931,2.112],[.943,2.073]],abs(a));
 const topY=a=>curve([[0,.837],[.25,.833],[.46,.855],[.65,.86],[.782,.838],[.880,.823],[.928,.793],[.943,.77]],abs(a));
 const archHi=a=>curve([[0,.637],[.21,.633],[.337,.614],[.51,.607],[.621,.612],[.73,.64],[.822,.686],[.891,.718],[.924,.754],[.943,.77]],abs(a));
 const archLo=a=>curve([[0,.536],[.185,.533],[.298,.526],[.401,.500],[.492,.455],[.589,.369],[.65,.294],[.713,.236],[.791,.179],[.838,.191],[.873,.219],[.91,.266],[.943,.4]],abs(a));
 const ext=(x,y,d=0)=>[x,y,zBent(x)+.087*(.63-y)+d];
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
   const seam=shift(a,0,-.001,-.007),blend=between(a,p,.67);
   return [seam,a,shift(blend,0,.006,0),p,ext(a[0],y-.008,-.015),ext(a[0],y-.022,-.028)];
  });
  // Most of the top strip is open/vent black, only shoulders are painted.

  const split=topStations.findIndex(v=>v>=.655);
  B.rows(carbon,upper.slice(0,split+1).map(a=>a.slice(0,5)));
  B.rows(paint,upper.slice(split).map(a=>a.slice(0,5)));
  B.rows(finishSide,upper.map(a=>a.slice(4)));


 }

 // Dark main recessed mask, with an actual volume behind the four tubes.
 B.rows(back,all.map(x=>[
  ext(x,archHi(x)-.024,-.062),ext(x,archHi(x)+.026,-.038),
  ext(x,mix(archHi(x),topY(x),.49),-.047),ext(x,topY(x)-.012,-.041),
  ext(x,topY(x)+.004,-.035)
 ]));
 const grilleFloor=x=>archHi(x)+.015,grilleCeil=x=>curve([[0,.802],[.235,.796],[.342,.754],[.49,.769],[.64,.786],[.759,.814],[.836,.802],[.895,.779],[.922,.752]],abs(x));
 const meshAt=(x,y,d)=>ext(x,y,-.014+d);
 B.rows(carbon,all.map(x=>[
  ext(x,archHi(x)-.004,-.002),ext(x,archHi(x)+.005,.005),meshAt(x,grilleFloor(x),.006),
  meshAt(x,grilleFloor(x)+.010,.002),meshAt(x,grilleFloor(x)+.012,-.009)
 ]));
 const clip=(x,y,top,bottom,w)=>abs(x)<w&&y>=bottom(x)&&y<=top(x);
 function punched(top,bottom,width,spanX,spanY,coord,skip=null) {
  if(lite){
   const chain=sep(16,u=>{const a=(u*2-1)*width,yt=max(top(a),bottom(a));return [coord(a,bottom(a),-.006),coord(a,yt+.002,-.006)];});
   B.rows(grille,chain);return;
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
   B.rows(grid,[ring(1,-.002),ring(.918,0),ring(.816,-.006)]);
  }
 }
 punched(grilleCeil,grilleFloor,.916,.0225,.0105,meshAt,(x,y)=>abs(x)<.219&&y>.701);
 // An upper matte lip closes the grille to the deck; no flat decal.
 B.rows(carbon,all.map(x=>[
  meshAt(x,max(grilleFloor(x),grilleCeil(x)),-.004),
  ext(x,mix(max(grilleCeil(x),grilleFloor(x)),topY(x),.59),-.006),
  ext(x,topY(x)-.012,-.018)
 ]));

 // 765 shoulder signature: tiny swept red channel with serried end lamps.
 // Main and stop strips share the renderer's actual tail/hi materials.
 const lampK=[[.282,.766],[.349,.77],[.41,.773],[.47,.777],[.523,.787],[.60,.801],[.678,.81],[.748,.815],[.819,.805],[.876,.786],[.922,.765]];
 for(const s of S){
  const lamps=sep(lite?15:36,u=>{
   const x=mix(.28,.912,u),y=curve(lampK,x),w=.0019+.0067*sin(Math.PI*u)**.5;
   return {x:s*x,y,w,z:.010+.006*sin(Math.PI*u)};
  });
  B.rows(carbon,lamps.map(({x,y,w,z})=>[
   ext(x,y-w-.009,z-.013),ext(x,y-w-.008,z+.004),ext(x,y-w-.003,z+.009),ext(x,y-w,z+.008),
   ext(x,y+w,z+.008),ext(x,y+w+.004,z+.007),ext(x,y+w+.007,z-.001),ext(x,y+w+.009,z-.013)
  ]));
  B.rows(ruby,lamps.map(({x,y,w,z})=>[ext(x,y-w,z+.009),ext(x,y+w,z+.009)]));
  B.rows(tail,lamps.map(({x,y,w,z})=>[ext(x,y+w*.557,z+.010),ext(x,y+w*.9,z+.010)]));
  B.rows(hi,lamps.map(({x,y,w,z})=>[ext(x,y-w*.442,z+.011),ext(x,y+w*.43,z+.011)]));
  const shaft=lite?null:lamps.filter((a,i)=>i%4===0&&i>4&&i<43);
  if(shaft)for(const {x,y,w,z} of shaft){
   const d=.006+.003*abs(x);
   B.panel(reflector,[ext(x-d,y-w*.925,z+.011),ext(x+d,y-w*.925,z+.011),ext(x+d,y-w*.62,z+.011),ext(x-d,y-w*.62,z+.011)]);
  }
 }
 // Oval outlet pod and four true coaxial bores. All rear facing geometry
 // is recessed in a housing; the silver rings are not mapped on flat face.
 const cy=.768,cZ=2.306;
 // Shape is a pair of semicircles and two straight rails. Duplicate enough
 // samples at the joins for a bevel that doesn't bow into the four pipes.
 const capsule=(r,d)=>{
  const k=r*.067;
  const ph=lite?8:16;
  const l=sep(ph,t=>[-.148-k*sin(t*Math.PI),cy+k*cos(t*Math.PI),cZ+d+.07*k*cos(t*Math.PI)]);
  const rgt=sep(ph,t=>[.148+k*sin(t*Math.PI),cy-k*cos(t*Math.PI),cZ+d-.07*k*cos(t*Math.PI)]);
  return l.concat(rgt,[l[0]]);
 };
 B.rows(carbon,[capsule(1.085,-.054),capsule(1.105,-.026),capsule(1.0,.010),capsule(.920,.018)]);
 B.rows(brushed,[capsule(.920,.018),capsule(.887,.019),capsule(.867,.015)]);
 B.rows(back,[capsule(.867,.015),capsule(.795,-.026)]);
 B.panel(back,capsule(.801,-.029).slice(0,-1));
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.1046,y=cy+.0016*(1-abs(j-1.5));
  const f=(r,d)=>sep(lite?14:44,t=>[x+r*cos(TAU*t),y+r*sin(TAU*t),cZ+d+.112*r*sin(TAU*t)-.014*abs(x)]);
  B.rows(hot,[f(.046,-.031),f(.049,-.018),f(.05,.002),f(.0485,.017),f(.047,.021)]);
  B.rows(rim,[f(.047,.021),f(.0449,.022),f(.0433,.020)]);
  B.rows(brushed,[f(.0433,.020),f(.0421,.014),f(.0413,.003)]);
  B.rows(hot,[f(.0413,.003),f(.0406,-.009),f(.0398,-.022)]);
  B.panel(back,f(.0399,-.024).slice(0,-1));
 }
 
 // White transverse belt. The pockets at the end are holes in the belt,
 // physically closed by a carbon-lined duct only on the inside.
 const leafLo=.679,leafHi=.922;
 const well=(x,t,down)=>ext(x,t,down+.014*sm(.62,.9,abs(x))*sin(t*Math.PI));
 const hatch=x=>{
  const a=abs(x),k=clamp((a-leafLo)/(leafHi-leafLo)),w=sin(Math.PI*k)**.80;
  const c=curve([[.66,.257],[.71,.258],[.77,.274],[.821,.295],[.889,.335],[.921,.363],[.943,.424]],a);
  return {m:c-.066*w,h:c+.064*w};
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
    const target=ext(s*.937,topY(.937),-.021);
    const f=sm(.883,1,v);
    rim=between(rim,target,f);
   }
   return [shift(from,-s*.001,-.0005,-.005),from,shift(between(from,rim,.36),s*.005,0,0),
      shift(between(from,rim,.705),s*.008*sm(.132,.27,y),0,-.005),
      shift(rim,s*.001,0,.002),shift(rim,-s*.007,-.004,-.012)];
  });
  B.rows(paint,sideStrip.map(r=>r.slice(0,5)));
  B.rows(carbon,sideStrip.map(r=>r.slice(4)));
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
  const lips=sep(lite?11:31,t=>{
   const a=mix(leafLo+.001,leafHi-.001,t),x=s*a,{m,h}=hatch(x);
   const l=archLo(x)+.010,u=archHi(x)-.014;
   return [x,clamp(m,l,u),clamp(h,l,u)];
  });
  const open=lips.map(([x,l,h])=>[
   coat(x,h,-.004),coat(x,h-.004,-.014),
   coat(x,h-.012,-.029),coat(x,mix(h,l,.44),-.086),
   coat(x,mix(l,h,.24),-.092),coat(x,l+.006,-.030),
   coat(x,l+.003,-.013),coat(x,l,-.004)
  ]);
  B.rows(carbon,open);
  B.rows(back,open.map(row=>row.slice(3,5)));
  B.panel(carbon,open[0]);B.panel(carbon,open.at(-1));
  B.rows(carbon,line.map(x=>[
   coat(s*x,archLo(x)-.012,-.012),ext(s*(x-.051*sm(.751,.943,x)),max(.129,archLo(x)-.044),-.102),ext(s*(x-.121*sm(.751,.943,x)),max(.115,archLo(x)-.063),-.166)
  ]));
 }
 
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
 const trail=x=>curve([[0,.091],[.49,.091],[.677,.10],[.79,.114],[.85,.132],[.888,.130],[.911,.127]],abs(x));
 const deck=x=>curve([[0,2.328],[.279,2.326],[.501,2.309],[.688,2.267],[.794,2.221],[.873,2.163],[.905,2.088]],abs(x));
 const skid=(x,dy=0,dz=0)=>[x-Math.sign(x)*.118*sm(.62,.908,abs(x))*sm(.078,.406,-dz),trail(x)+dy,deck(x)+dz];
 const archSeal=(s,a)=>{
  const b=.056*sm(.738,.918,a),x=s*(a-b),lo=trail(x)+.033;
  const y=max(lo+.041,archLo(a)+.027);
  return [ext(x,y,-.073),ext(x,mix(lo,y,.47),-.101),ext(x,lo,deck(x)-zBent(x)-.056),skid(x,.029,-.107)];
 };
 for(const s of S){
  const cap1=sep(lite?11:22,u=>archSeal(s,mix(.548,.918,u)));
  B.rows(carbon,cap1);B.panel(carbon,cap1.at(-1));
 }
 const picks=all.filter(x=>abs(x)<.895).concat([-.895,.895]).sort((x,z)=>x-z);
 const tray=picks.map(x=>[
  skid(x,.078-.044*sm(.72,.89,abs(x)),-.426),skid(x,.091-.054*sm(.72,.89,abs(x)),-.275),skid(x,.087-.042*sm(.72,.89,abs(x)),-.154),
  skid(x,.057,-.049),skid(x,.047,-.010),skid(x,.045,.001),
  skid(x,.037,.003),skid(x,.030,-.006),skid(x,.029,-.029),skid(x,.040,-.134),skid(x,.054,-.344)
 ]);
 B.rows(carbon,tray.map(row=>row.slice(0,7)));
 B.rows(ink,tray.map(row=>row.slice(6)));
 for(const cap2 of [tray[0],tray.at(-1)]){
   const ring=cap2.slice(1,-1);
   for(let i=0;i<ring.length-1;i++)B.panel(carbon,[cap2[0],ring[i],ring[i+1],cap2.at(-1)]);
 }
 // Return at the tray edge so the metal rim cannot peek behind the body.
 for(const s of S)B.rows(carbon,sep(lite?7:11,u=>{
   const x=s*mix(.785,.895,u),v=sm(.78,.91,abs(x));
   return [skid(x,.02,-.022),skid(x,.032,-.009),skid(x,.065+.022*v,-.063),
     skid(s*(abs(x)-.061-.022*v),.057,-.117)];
 }));
 if(!lite)B.pipe(carbon,tray.map(row=>row[5]),.0018,5);
 for(const x0 of [-.733,-.49,-.29,-.092,.092,.29,.49,.733]){
  const a=abs(x0),side=Math.sign(x0),o=sm(.51,.74,a),root=deck(x0)+.012,y0=trail(x0);
  const fin=[
   [-.305,.128,side*.051],[-.224,.105,side*.040],[-.134,y0*.53,side*.025],[-.056,.035+.065*o,side*.010],
   [-.026,.027+.055*o,side*.004],[-.009,.039+.049*o,0],[.002,.070+.07*o,-side*.005],[-.011,.112+.07*o,-side*.008],
   [-.054,.139+.025*o,-side*.015],[-.147,.145+.045*o,-side*.023],[-.239,.143,-side*.014]
  ];
  const roof=d=>trail(x0)+curve([[-.43,.078-.044*o],[-.275,.091-.054*o],[-.154,.087-.042*o],[-.049,.057],[-.01,.047],[.001,.045]],d+.012)-.002;
  const prof=lite?[fin[0],fin[2],fin[4],fin[6],fin[8],fin[10]]:fin;
  const face=(dx,dy,dz)=>prof.map(([d,y,e],i)=>[x0+e+dx*(1+.4*sin(Math.PI*i/(prof.length-1))),min(y+dy,roof(d)),root+d+dz]);
  const a1=face(-.007,0,0),a2=face(.007,0,0),bevel1=face(-.010,.002,-.007),bevel2=face(.010,.002,-.007);
  B.panel(carbon,bevel1);B.panel(carbon,bevel2.slice().reverse());
  B.rows(carbon,[bevel1,a1,a2,bevel2].map(b=>b.concat([b[0]])));
 }
 if(!lite){
  const tube=(m,a,b,r,n=6)=>B.pipe(m,[a,b],r,n);
  tube(carbon,[-.591,.187,2.214],[.591,.187,2.214],.026,8);
  tube(brushed,[-.363,.214,2.202],[.363,.214,2.202],.010,7);
  for(const s of S){
   tube(brushed,[s*.418,.262,2.186],[s*.287,.211,2.205],.010,7);
   tube(air,[s*.555,.184,2.188],[s*.462,.24,2.178],.013,5);
   for(let i=0;i<12;i++)B.box(grid,s*(.108+.022*i),.222+sin(i*.26)*.005,2.183,.004,.023,.005);
   tube(ink,[s*.307,.167,2.227],[s*.203,.237,2.214],.017,6);
  }
  const joint=(x,r,z)=>sep(17,t=>[x+r*cos(TAU*t),.196+r*sin(TAU*t),z]);
  B.rows(hot,[joint(0,.032,2.202),joint(0,.038,2.218),joint(0,.034,2.234)]);
  B.panel(air,joint(0,.033,2.234).slice(0,-1));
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
  mark('MISTBAY',-.100,.023,.016,.006,(x,y)=>coat(x,.553+y,.0037),brushed,.00146);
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