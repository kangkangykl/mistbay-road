/* REV 12 rear module — authored hard surfaces, quarter seams and optics.
 * Coordinate system: metres, Y up, +Z aft. Mates at Z=2.010.
 * Tail forms are original vector geometry; no third-party media. */
(function(G){
'use strict';
const PI=Math.PI, TAU=PI*2, {cos,sin,min,max,abs,hypot}=Math, S=[-1,1];
const c=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const q=c((x-a)/(b-a));return q*q*(3-2*q);};
const grid=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i)),sh=(v,x=0,y=0,z=0)=>[v[0]+x,v[1]+y,v[2]+z];
const blend=(p,q,t)=>p.map((x,i)=>mix(x,q[i],t));
function curve(k,x){
 if(x<=k[0][0])return k[0][1];
 const j=k.length-1;if(x>=k[j][0])return k[j][1];
 let i=0;while(i<j-1&&k[i+1][0]<x)i++;
 const a=k[max(i-1,0)],b=k[i],n=k[i+1],d=k[min(j,i+2)],l=n[0]-b[0],t=(x-b[0])/l;
 const lerpVal=mix(b[1],n[1],t*t*(3-2*t));
 return lerpVal+t*(1-t)*l*((1-t)*(n[1]-a[1])/(n[0]-a[0])-t*(d[1]-b[1])/(d[0]-b[0]));
}
function details({T,B,lite,paint,trim,ink,satin,bright,optic,ruby,tail,hi,reverseLight,grille,air,finish,tailTop,tailSide,tailUnder,tailUS,tailVS,tailUV}){
 const cloth=lite?trim:finish(0x0a0e11,.29,.47,{envMapIntensity:.31});
 const cavity=lite?grille:finish(0x07090e,.19,.735,{envMapIntensity:.125});
 const coated=lite?grille:finish(0x07080b,.26,.565,{envMapIntensity:.22});
 const matGrid=lite?grille:finish(0x25292b,.47,.535,{envMapIntensity:.29});
 const black=lite?grille:new T.MeshBasicMaterial({color:0x030409,side:T.DoubleSide,toneMapped:false});
 const dry=lite?trim:finish(0x08090a,.07,.89,{envMapIntensity:.076});
 const muffler=lite?trim:finish(0x343944,.81,.360,{envMapIntensity:.54});
 const lip=lite?satin:finish(0x777b81,.70,.32,{envMapIntensity:.56});
 const reflector=lite?ruby:finish(0x430509,.27,.253,{emissive:0x0f0103,envMapIntensity:.40});
 if(!lite){
  cloth.name='REV tail / carbon composite';
  cavity.name='REV tail / deep nacelles';
  coated.name='REV tail / satin-black inserts';
  matGrid.name='REV tail / open lattice';
  black.name='REV tail / deep exhaust bores';
  dry.name='REV tail / satin wheel return';
  muffler.name='REV tail / cast titanium';
  lip.name='REV tail / turned titanium';
  reflector.name='REV tail / passive reflectors';
  cloth.customProgramCacheKey=()=> 'rev-tail-warp2';
  cloth.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 revCfP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrevCfP=position;');
   sh.fragmentShader='varying vec3 revCfP;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',[
    '#include <roughnessmap_fragment>',
    'vec2 uv=vec2(revCfP.x+revCfP.z*.46, revCfP.y+revCfP.z*.67)*194.;',
    'vec2 w=vec2(uv.x+uv.y,uv.x-uv.y);',
    'float weave=sin(w.x*3.141592654)*sin(w.y*3.141592654);',
    'float f=1.-smoothstep(.23,.88,length(fwidth(w)));',
    'roughnessFactor+=weave*f*.048+.138*(1.-smoothstep(.33,.64,revCfP.y));',
    'diffuseColor.rgb*=.81+weave*f*.053;'].join('\n')).replace('#include <output_fragment>',
     'outgoingLight*=.55+.35*smoothstep(.35,.66,revCfP.y);\n#include <output_fragment>');
  };
 }
 const ulist=tailUS||grid(lite?14:34,t=>t), vlist=tailVS||grid(lite?8:20,t=>t);
 const topJoin=(s,u)=>tailTop?.(s,u)||[s*.925*u,.894-.036*c((u*.925-.522)/.403)+.026*sin(PI*c((u*.925-.522)/.403)),2.01];
 const sideJoin=(s,v)=>tailSide?.(s,v)||[s*(.925-.137*(1-v)**2+.006*sin(PI*v)),.426+.432*v,2.01];

 // There is intentionally no single vertical back wall: every family
 // has its own depth field, and the outermost faces curl into the flank.
 // Keep the two nacelles rigid in the upper recess. Blend the setback
 // out before the fixed quarter seam, leaving the lower sill independent.
 const setback=.060;
 const depth=x=>curve([[0,2.295],[.165,2.292],[.32,2.286],[.458,2.266],[.579,2.241],[.716,2.209],[.806,2.171],[.872,2.113],[.915,2.051],[.933,2.019]],abs(x));
 const edgeX=y=>curve([[.33,.746],[.40,.767],[.427,.790],[.484,.818],[.546,.856],[.61,.889],[.689,.913],[.75,.915],[.813,.913],[.868,.918]],y);
 const edgeZ=y=>curve([[.33,2.015],[.40,2.028],[.427,2.040],[.484,2.054],[.546,2.075],[.61,2.095],[.691,2.085],[.750,2.073],[.806,2.055],[.868,2.034]],y);
 const at=(x,y,b=0)=>{
   const a=abs(x),s=Math.sign(x),lo=.704,hi=.933,w=sm(.813,hi,a);
   let xx=a;
   if(a>lo){
    // Monotone Hermite wrap. Blending a narrowing edge back against
    // increasing x used to fold the surface over itself near the skin joint.
    const l=hi-lo,k=(edgeX(y)-lo)/l,u=c((a-lo)/l),u2=u*u,u3=u2*u;
    const m0=min(1,2.32*k),m1=.36*k;
    xx=(2*u3-3*u2+1)*lo+(u3-2*u2+u)*l*m0+(-2*u3+3*u2)*edgeX(y)+(u3-u2)*l*m1;
   }
   const inset=setback*(1-sm(.475,.900,a))*sm(.438,.606,y);
   return [s*xx,y,mix(depth(a)+(y-.70)*-.168-inset,edgeZ(y),w)+b*(1-.88*w)];
 };
 const yT=x=>curve([[0,.849],[.175,.861],[.277,.863],[.393,.854],[.570,.844],[.708,.840],[.804,.827],[.868,.807],[.909,.806],[.933,.813]],abs(x));
 const yB=x=>curve([[0,.559],[.174,.557],[.284,.561],[.335,.578],[.426,.601],[.566,.609],[.693,.612],[.807,.615],[.877,.642],[.917,.687],[.933,.75]],abs(x));
 const yCut=x=>curve([[0,.429],[.206,.426],[.365,.439],[.512,.443],[.687,.451],[.809,.470],[.872,.474],[.914,.460],[.933,.449]],abs(x));
 const yLower=x=>curve([[0,.324],[.201,.332],[.378,.313],[.537,.316],[.658,.325],[.77,.347],[.85,.359],[.914,.376],[.938,.39]],abs(x));
 const stations=lite?[0,.138,.261,.32,.419,.534,.649,.741,.819,.884,.918,.933]:
  [0,.038,.074,.114,.147,.183,.216,.249,.282,.308,.332,.355,.381,.406,.438,.468,.5,.535,.569,.603,.638,.667,.693,.722,.748,.773,.798,.818,.837,.858,.878,.895,.910,.920,.928,.933];
 const xrows=[...stations.slice(1).reverse().map(x=>-x),...stations];
 // As in the side reference, the carbon ledge peaks about a tenth of
 // a tyre diameter aft of the outlets and kicks back in beneath the fins.
 const kSeat=x=>curve([[0,2.355],[.214,2.357],[.361,2.348],[.542,2.327],[.675,2.304],[.789,2.217],[.87,2.117],[.923,2.018]],abs(x));
 
 for(const s of S){
  const closure=ulist.map(u=>{
   const join=topJoin(s,u),x=s*.933*u,y=yT(x);
   const rear=at(x,y,.003),lead=sh(join,0,-.0006,-.006);
   return [lead,join,sh(blend(join,rear,.34),0,.006*sin(PI*u)**1.5,0),
      sh(blend(join,rear,.73),0,.004*sin(PI*u)**1.25,0),rear,
      at(x,y-.012,.012),at(x,y-.027,-.021)];
  });
  const split=ulist.findIndex(u=>u>=.555);
  // A yellow haunch and a lacquered taper follow the engine-deck opening.
  B.rows(coated,closure.slice(0,split+1).map(row=>row.slice(0,4)));
  B.rows(paint,closure.slice(split).map(row=>row.slice(0,4)));
  B.rows(cloth,closure.slice(0,split+1).map(row=>row.slice(3)));
  B.rows(paint,closure.slice(split).map(row=>row.slice(3,6)));
  B.rows(cloth,closure.slice(split).map(row=>row.slice(5)));
 }
 
 // Shared dark inset over a deep return shell and narrower face opening.
 // The top inlet extends far behind the lamp plane; the remaining seams
 // are hard stamped creases instead of a second black overlay sheet.
 const tSkin=[[-.075,-.044],[0,-.031],[.05,-.039],[.20,-.036],[.48,-.037],[.57,-.043],[.73,-.049],[.91,-.086],[1.02,-.091],[1.08,-.12]];
 const lampFloor=(x,y)=>{const lo=yB(x),hi=yT(x),t=(y-lo)/max(.001,hi-lo);return mix(curve(tSkin,t),-.004,sm(.81,.933,abs(x)))};
 const blackSkin=xrows.map(x=>{
  const a=yT(x),b=yB(x),d=sm(.81,.933,abs(x));
  const section=(t,ds)=>at(x,mix(b,a,t),mix(ds,-.004,d));
  return [section(-.075,-.044),section(0,-.031),section(.05,-.039),section(.20,-.036),
      section(.48,-.037),section(.57,-.043),section(.73,-.049),
      section(.91,-.086),section(1.02,-.091),section(1.08,-.12)];
 });
 B.rows(cavity,blackSkin.map(r=>r.slice(0,8)));
 B.rows(cloth,blackSkin.map(r=>r.slice(7)));
 // Centre triangle sets the space around each exhaust shell. The elbows in
 // this loft make separate dark return planes, not embossing painted black.
 const middle=grid(lite?12:23,u=>{
  const x=(2*u-1)*.335,r=abs(x),y=.744+.021*sin(PI*r/.335)**2,
   t=.563+.024*sm(.236,.335,r);
  return [at(x,t,-.028),at(x,t+.021,-.031),at(x,.642,-.047),at(x,y,-.064),
   at(x,y+.047,-.080),at(x,y+.072,-.084),at(x,yT(x)-.015,-.081)];
 });
 B.rows(coated,middle);
 
 // The lower lip of the tail-light recess loops around two real slots.
 // See the thin yellow lip, interior vane and black roof before the bumper.
 const ventStart=.388,ventEnd=.847;
 const lowGap=x=>.565+.046*sm(.263,.593,x)+.010*sm(.76,.9,x);
 const sampled=stations.concat([ventStart,ventEnd,.419,.445,.617,.78]).sort((a,b)=>a-b).filter((x,i,a)=>!i||x>a[i-1]);
 const bodyGroups=[];
 for(const s of S){
  const lows=[],tops=[],well=[];
  for(const a of sampled){
   const x=s*a,b=yB(x),y=yCut(x),gap=sin(PI*c((a-ventStart)/(ventEnd-ventStart)))**.59*sm(ventEnd+.005,ventEnd,a);
   const va=max(y+.031,lowGap(a)-.047*gap),vb=max(va,lowGap(a)+.005*gap);
   const fold=.039*sm(.23,.52,a)+.061*sm(.775,.933,a);
   const B0=at(x,y-.013,-.096-fold*.47),B1=at(x,y+.001,-.080-fold*.56),B2=at(x,y+.015,-.060-fold*.53);
   const hump=mix(y,va,.71),leak=gap*.012;
   const surf=(k,d)=>at(x,k,d-fold*.82);
   // Step the optical surround into a separate lower dark return. The body
   // colour resumes only at the stamped trailing lip, not across the deep wall.
   const shoulder=sm(.14,.51,a);
   const creaseY=mix(y,va,.59+.055*(1-shoulder));
   lows.push([B0,B1,B2,surf(creaseY,-.043+.019*shoulder),surf(creaseY+.004,-.018),
    surf(hump+.004,-.009),surf(mix(va,hump,.22),-.005),surf(va,.008-leak)]);
   const joinBack=.026*sm(.788,.907,a);
   tops.push([surf(vb,.008-leak),surf(max(vb+.003,b+.014),.012-joinBack),
    surf(max(vb+.003,b+.021),.004-joinBack),at(x,max(vb,b+.025),-.015-joinBack)]);
   if(a>=ventStart&&a<=ventEnd)
    well.push([surf(va,.007-leak),surf(va+.007,-.013-leak),surf(mix(va,vb,.20),-.047),
       surf(mix(va,vb,.72),-.071),surf(vb-.004,-.037),surf(vb,.007-leak)]);
  }
  bodyGroups.push({lows,tops});
  B.rows(cavity,well);
  B.rows(black,well.map(row=>row.slice(2,4)));
  if(!lite){
   const xsa=grid(25,u=>mix(.422,.797,u));
   B.rows(cavity,xsa.map(a=>{const x=s*a,w=sm(.422,.455,a)*sm(.797,.75,a),y=lowGap(a)-.019-.003*w;
    return [at(x,y-.003,-.045),at(x,y+.002,-.034),at(x,y+.008*w,-.053)];
   }));
  }
 
  const sideEnd=v=>{
   const a=sideJoin(s,v),y=mix(yCut(.933)-.013,yT(.933),v),p=at(s*.933,y,curve([[.435,-.12],[.465,-.109],[.505,-.079],[.564,-.058],[.621,-.041],[.697,-.023],[.755,-.015],[.813,-.006]],y));
   return [a,sh(blend(a,p,.37),s*.0021,0,-.001),sh(blend(a,p,.72),s*.0014,0,0),p];
  };
  const taper=vlist.map(sideEnd);
  B.rows(paint,taper);

 }
 
 // A separate yellow wing is true aerofoil thickness, over a black slot.
 // It narrows fore-aft toward its ends; three pairs of stations soften
 // pressure shoulders without rounding the outer stamp line.
 const waist=bodyGroups[0].lows.slice(1).reverse().concat(bodyGroups[1].lows);
 B.rows(coated,waist.map(row=>row.slice(0,4)));
 B.rows(cloth,waist.map(row=>row.slice(3,5)));
 B.rows(paint,waist.map(row=>row.slice(4)));
 B.rows(paint,bodyGroups[0].tops.slice(1).reverse().concat(bodyGroups[1].tops));
 const wch=(x,t,under)=>{
  const a=abs(x),leading=curve([[0,2.027],[.19,2.016],[.34,2.012],[.56,1.998],[.74,2.004],[.863,2.051]],a);
  const trailing=curve([[0,2.226],[.135,2.216],[.235,2.212],[.36,2.197],[.55,2.175],[.724,2.148],[.863,2.079]],a);
  const yp=curve([[0,.900],[.12,.905],[.166,.916],[.239,.918],[.306,.902],[.393,.877],[.514,.872],[.635,.865],[.744,.863],[.810,.863],[.863,.858]],a);
  const arc=.0097*sin(PI*t)*(1-.50*sm(.58,.861,a)),tilt=.014*t-.011*t**4;
  const th=under?(.004+.0106*sin(PI*t)**.64)*(.525+.475*(1-sm(.64,.864,a))):0;
  return [x,yp+arc+tilt-th,mix(leading,trailing,t)];
 };
 const span=lite?[0,.152,.221,.34,.52,.678,.752,.863]:[0,.034,.069,.101,.135,.161,.188,.216,.242,.272,.305,.346,.384,.422,.47,.526,.582,.638,.694,.737,.772,.805,.828,.851,.863];
 const ab=span.slice(1).reverse().map(a=>-a).concat(span);
 const top=ab.map(x=>grid(lite?7:16,t=>wch(x,t,false))),bottom=ab.map(x=>grid(lite?7:16,t=>wch(x,t,true)));
 B.rows(paint,top);B.rows(cloth,bottom);
 B.rows(paint,[top.map(r=>r.at(-1)),bottom.map(r=>r.at(-1))]);
 B.rows(cloth,[top.map(r=>r[0]),bottom.map(r=>r[0])]);B.rows(paint,[top[0],bottom[0]]);B.rows(paint,[top.at(-1),bottom.at(-1)]);
 for(const s of S) {
  const x=s*.412,yT0=wch(x,.38,true)[1];
  const brace=[[x-s*.034,.849,2.037],[x+s*.038,.844,2.035],[x+s*.042,.863,2.127],
    [x+s*.032,yT0-.004,2.148],[x-s*.04,yT0-.004,2.151],[x-s*.039,.887,2.090]];
  const inner=brace.map(q=>sh(q,-s*.008,0,-.016));
  B.panel(coated,brace);B.panel(coated,inner);
  B.rows(cloth,[[...brace,brace[0]],[...inner,inner[0]]]);
  if(!lite)B.pipe(coated,[wch(s*.435,.71,true),wch(s*.412,.61,true),wch(s*.411,.507,true)],.004,5);
 }
 // Laminated lamp optics follow the actual recess and wrap through the
 // outer quarter; no thick independently floating tubes. Optical laminates
 // are keyed to the tail, high-stop and reverse materials animated by WBCar.
 const slit=[[[.328,.667],[.471,.675],[.593,.679],[.683,.690]],
   [[.677,.688],[.731,.712],[.785,.735],[.826,.758],[.868,.773],[.897,.773],[.910,.774]],
   [[.679,.687],[.743,.671],[.794,.648],[.848,.632]]];
 for(const s of S){
  for(const points of slit){
   const n=lite?7:24,L=points[0][0],H=points.at(-1)[0];
   const strip=grid(n,(t,i)=>{
    const a=mix(L,H,t),y=curve(points,a),o=Math.atan2(curve(points,a+.0004)-curve(points,a-.0004),.0008),
      dx=-sin(o),dy=cos(o),d=.008+.004*sm(.68,.85,a)-.009*sm(.873,.915,a);
    const root=at(s*a,y,d),w=(.0059+.0049*sin(PI*t)**.55)*(.63+.37*sm(0,.11,t))*(1-.56*sm(.90,1,t));
    const point=(u,z,h=1)=>sh(root,s*dx*u*w*h,dy*u*w*h,z);
    return [point(-1.60,-.007),point(-1.46,-.002),point(-1,-.0004),point(1,-.0004),
     point(1.46,-.002),point(1.60,-.007),point(-.81,.0016),point(.80,.0016),
     point(.11,.0021),point(.61,.0025),point(-.65,.0018),point(-.01,.0019)];
   });
   B.rows(coated,strip.map(row=>row.slice(0,6)));
   B.rows(ruby,strip.map(row=>row.slice(6,8)));
   B.rows(tail,strip.map(row=>row.slice(8,10)));
   B.rows(hi,strip.map(row=>row.slice(10)));
  }
  const diskCap=grid(lite?8:20,t=>{
   const x=s*mix(.019,.221,t),px=wch(x,.9,true),w=(.0031+.0014*sin(PI*t));
   return [sh(px,0,-.011, .003),sh(px,0,-.009-w,.008),sh(px,0,-.009+w,.008),sh(px,0,-.004,.004)];
  });
  B.rows(coated,diskCap);
  B.rows(ruby,diskCap.map(r=>r.slice(1,3)));
  B.rows(hi,diskCap.map(r=>[sh(r[1],0,.001,.001), sh(r[2],0,-.001,.001)]));
 }
 
 // Titanium twin outlet shells. Two tubes in each open capsule continue
 // behind a dark shoulder. All mouths genuinely have depth.
 for(const s of S){
  const rows=[[-.093,.072],[.078,.078],[.145,-.001],[.079,-.074],[-.088,-.074],[-.145,0]];
  const shape=[];
  for(let i=0;i<6;i++){
   const a=rows[(i+5)%6],b=rows[i],k=rows[(i+1)%6],r=i===2||i===5?.31:.189;
   if(lite)shape.push(b);
   else for(const j of [0,.20,.40,.60,.80,1]){
    shape.push(b.map((v,z)=>v+r*((a[z]-v)*(1-j)**2+(k[z]-v)*j*j)));
   }
  }
  shape.push(shape[0]);
  const centre=.153,Z=2.306-setback,Y=.684;
  const slot=(r,d)=>shape.map(([u,y])=>[s*(centre+u*r),Y+y*r,Z+d+.16*y-.16*u]);
  B.rows(coated,[slot(1.08,-.074),slot(1.092,-.041),slot(1.033,-.022),slot(1.009,-.011)]);
  B.rows(muffler,[slot(1.009,-.011),slot(1.008,.008),slot(.986,.020),slot(.960,.0265)]);
  B.rows(lip,[slot(.960,.0265),slot(.949,.027),slot(.911,.026)]);
  B.rows(muffler,[slot(.911,.026),slot(.880,.023),slot(.839,.014),slot(.814,-.002)]);
  B.rows(coated,[slot(.814,-.002),slot(.800,-.019),slot(.789,-.034)]);
  B.panel(black,slot(.798,-.037).slice(0,-1));
  for(const a of S){
   const coil=(r,d)=>grid(lite?14:28,t=>[s*(centre+a*.055+r*cos(t*TAU)),Y+.001+r*sin(t*TAU),Z+d-.007*a+.092*r*sin(t*TAU)]);
   B.rows(muffler,[coil(.0476,-.032),coil(.048,-.020),coil(.046,-.014)]);
   B.rows(lip,[coil(.046,-.014),coil(.0453,-.011),coil(.0443,-.011)]);
   B.rows(coated,[coil(.0443,-.011),coil(.0433,-.020),coil(.042,-.034)]);
   B.panel(black,coil(.042,-.037).slice(0,-1));
  }
  if(!lite)for(let k=0;k<7;k++){
   const x=(k-3)*.022;
   const riv=(d,u)=>[s*(centre+x+d),Y+.0732+.0019*sm(.014,.001,abs(u)),Z+.023+u-.16*(x+d)];
   B.panel(satin,[riv(-.004,-.013),riv(.004,-.013),riv(.004,-.005),riv(-.004,-.005)]);
  }
 }
 
 // The lower tail isn't a monolithic rectangular bumper. The carbon
 // shelf leans deeply forward, supports a separate plate plinth and
 // connects only to the two sculpted corner ducts.
 const K=x=>curve([[0,.387],[.205,.384],[.349,.358],[.502,.352],[.672,.352],[.805,.354],[.886,.361],[.925,.37]],abs(x));
 const shelf=(x,y,d=0)=>[x,y,kSeat(x)+(y-.35)*.16+d];
 const fx=[...stations.filter(a=>a<.924),.924];
 function frameAt(a,s){
  const x=s*a,y=K(x),f=sm(.656,.924,a),curl=sm(.722,.924,a);
  const z=kSeat(a)-.004*f;
  // The upper and lower legs of this rocker are one cross-section.
  // Radius and rebound change together instead of overlapping hard planes.
  const points=[
    [x-s*.145*f,y+.059-.027*f,z-.159+.005*f],
    [x-s*.129*f,y+.038-.006*f,z-.085-.009*f],
    [x-s*.109*f,y+.014-.003*f,z-.024-.012*f],
    [x-s*.054*f,y+.003+.003*f,z+.002-.001*f],
    [x-s*.038*f,y-.014,z+.004-.011*f],
    [x-s*.040*f,y-.030,z-.009-.014*f],
    [x-s*.048*f,y-.061,z-.027-.024*f],
    [x-s*.052*f,.192+.050*f,z-.115+.029*f],
    [x-s*.074*f,.136+.032*f,z-.211+.070*f],
    [x-s*.115*f,.151+.018*f,z-.286+.084*f],
    [x-s*.154*f,.166+.013*f,z-.351+.086*f]
  ];
  return points;
 }
 const card=fx.slice(1).reverse().map(a=>frameAt(a,-1)).concat(fx.map(a=>frameAt(a,1)));
 // Close the return from the painted waist to the diffuser. Re-use the
 // sampled waist instead of interpolating across the two air slots.
 const returnBand=s=>sampled.map((a,i)=>[
   bodyGroups[s===1?1:0].lows[i][0],frameAt(a*.924/.933,s)[0]
 ]);
 B.rows(dry,returnBand(-1).slice(1).reverse().concat(returnBand(1)));
 B.rows(dry,card.map(a=>a.slice(0,3)));
 B.rows(cloth,card.map(a=>a.slice(2,6)));
 for(const s of S){
  const rs=fx.filter(x=>x>.325).map(x=>frameAt(x,s));
  B.rows(cloth,rs.map(row=>row.slice(5)));
  const end=frameAt(.924,s);
  // This panel curls under into the wheel liner; there is no upstanding
  // outside winglet, and the thick edge is never above the body shoulder.
  const rands=tailUV||grid(lite?6:12,t=>t);
  const under=(v)=>tailUnder?.(s,v)||[s*(.711+.077*v-.014*sin(PI*v)),.206+.220*v,2.01];
  const weld=rands.slice().reverse().map(under);
  const edgeBand=weld.map((v,i)=>{
   const j=(end.length-1)*i/(weld.length-1),k=min(end.length-2,Math.floor(j)),p=blend(end[k],end[k+1],j-k);
   return [v,sh(blend(v,p,.30),-s*.012,0,0),sh(blend(v,p,.69),-s*.011,-.002,-.004),p];
  });
  B.rows(dry,edgeBand);
  const inner=weld.map((p,i)=>{const v=1-i/(weld.length-1),a=sin(PI*v);return [p,[s*(abs(p[0])-.033-.011*a),p[1]-.021+.005*a,1.963],[s*(abs(p[0])-.071-.011*a),p[1]-.031+.010*a,1.908],[s*(abs(p[0])-.096),p[1]-.031,1.837]]});
  B.rows(dry,inner);
  B.rows(dry,[inner.at(-1),inner.at(-1).map((p,i)=>sh(p,-s*(.066+.008*i),-.030,-.012))]);
  B.rows(dry,[end.slice(9),end.slice(9).map(q=>sh(q,-s*.047,-.012,-.074))]);
  B.rows(ink,rs.map((r,i)=>{const a=rs[i][0][0];return [r[10],sh(r[10],-s*.012,.004,-.152),[a,.156,1.754]]}));
  B.panel(dry,[weld.at(-1),sh(weld.at(-1),-s*.079,-.024,-.171),sh(end[10],-s*.012,.004,-.152),end[10]]);
  const lo=grid(lite?8:16,v=>{
   const x=s*mix(.401,.653,v),z=-.026+(v-.5)*.012,y=.255+.014*sm(.35,.65,v),w=.010*(.27+.73*sin(v*PI)**.72);
   return [shelf(x,y-w-.003,z-.012),shelf(x,y-w,z),shelf(x,y+w,z),shelf(x,y+w+.003,z-.009)];
  });
  B.rows(coated,lo);B.rows(reflector,lo.map(row=>[sh(row[1],0,.001,.001),sh(row[2],0,-.001,.001)]));
  for(const [a,upper,lower] of [[.381,.515,.123],[.652,.494,.162]]){
   const x=s*a,h=K(x),f=sm(.53,.66,a);
   const t=[
    [.000,upper+.008,-.125],[.010,upper-.026,-.074],[.013,h+.039,-.016],
    [.011,h+.005,.008]];
   const U=t.map(([d,y,z])=>shelf(x+s*d,y,z));
   const skin=(y,insert=0)=>{
    const ux=a+.009+.048*sm(h,lower,y),f=frameAt(ux,s).slice(5,9);
    let q=0;while(q<f.length-2&&y<f[q+1][1])q++;
    const p=blend(f[q],f[q+1],c((f[q][1]-y)/Math.max(1e-5,f[q][1]-f[q+1][1])));
    const trail=.013+.019*sm(h-.038,h-.099,y)*(1-sm(lower+.021,lower+.003,y));
    return [p[0],y,p[2]+trail+insert];
   };
   const lowerArc=[h-.037,h-.055,h-.083,h-.111,mix(h-.107,lower,.53),lower+.015,lower,lower+.002,lower+.005]
    .map((y,i)=>skin(y,i>6?-(.047*(i-6)):0));
   const A=U.concat(lowerArc);
   const rib=A.map((p,i)=>{
    const v=.010+.0037*sin(PI*i/(A.length-1));
    return [sh(p,-s*v*.66,0,-.097),sh(p,-s*v,0,-.012),sh(p,-s*v*.67,0,.001),
       sh(p,s*v*.67,0,.001),sh(p,s*v,0,-.012),sh(p,s*v*.66,0,-.095)];
   });
   B.rows(cloth,rib);B.panel(cloth,rib[0]);B.panel(cloth,rib.at(-1));
   for(const points of [U,lowerArc])B.rows(paint,points.map((p,i)=>{
     const v=(i===points.length-1?.005:.0083)+.0012*sin(PI*i/(points.length-1));
     return [sh(p,-s*v,0,-.006),sh(p,-s*v*.64,0,.0035),sh(p,s*v*.64,0,.0035),sh(p,s*v,0,-.006)];
   }));
  }
  if(!lite){
   const lens=grid(14,t=>{
    const x=s*mix(.173,.232,t),y=K(x)-.018,z=.008;
    return [shelf(x,y-.010,z-.008),shelf(x,y-.006,z),shelf(x,y+.006,z),shelf(x,y+.010,z-.009)];
   });
   B.rows(cavity,lens);
   B.rows(satin,lens.map(r=>[sh(r[1],0,.001,.0007),sh(r[2],0,-.001,.0007)]));
   B.rows(reverseLight,lens.map(r=>[sh(r[1],0,.0015,.0014),sh(r[2],0,-.0015,.0014)]));
  }
 }
 if(lite){
  // Ensure that low-detail rivals do not fall back to the stock line in
  // the generic template. The high-stop laminate has its own low mesh.
  B.rows(coated,[[shelf(-.235,.33,-.032),shelf(.235,.33,-.032)],[shelf(-.235,.27,-.041),shelf(.235,.27,-.041)]]);
 }
 
 // Deep central outlet with open cells, and a compact integrated bracket.
 const lattice=grid(lite?10:25,t=>{
  const x=mix(-.452,.452,t);
  return [shelf(x,K(x)-.017,-.029),shelf(x,.235,-.095),shelf(x,.150,-.108),shelf(x,.131,-.182)];
 });
 B.rows(black,lattice);
 if(!lite)for(const s of S)for(let i=0;i<12;i++)for(let j=0;j<9;j++) {
  const x=s*(.199+.0198*i),y=.185+j*.0149+.00745*(i&1);
  if(y>K(x)-.048||abs(x)>.435||abs(x)<.211)continue;
  const ring=(w,d)=>grid(6,t=>shelf(x+w*.0127*cos(TAU*t),y+w*.0093*sin(TAU*t), d-.015*(1-sm(.178,.37,y))));
  B.rows(matGrid,[ring(1,-.073),ring(.811,-.071),ring(.762,-.080)]);
 }
 const frame=(w,y,z)=>[shelf(-w,y,z),shelf(w,y,z)];
 const cowl=[frame(.123,.388,.018),frame(.105,.421,-.006),frame(.092,.427,-.016),frame(.081,.425,-.051)];
 B.rows(cloth,cowl);for(const p of [0,1])B.panel(cloth,cowl.map(v=>v[p]));
 const py=.256,zP=kSeat(0)+.031,plate=(u,y,d)=>[u,py+y,zP+d+.10*y];
 const round=(w,h,d)=>{
  const r=.007;
  return [0,1,2,3].flatMap(i=>grid(lite?1:5,t=>{
   const a=(i+t)*PI/2;return plate(((i===0||i===3)?w-r:r-w)+r*cos(a),(i<2?h-r:r-h)+r*sin(a),d);
  }))
 };
 const close=r=>r.concat([r[0]]);
 B.rows(coated,[close(round(.201,.064,-.041)),close(round(.203,.063,-.023)),close(round(.199,.060,-.014))]);
 B.panel(ink,round(.197,.057,-.013));
 if(!lite){
  B.box(cloth,0,.323,zP-.016,.049,.014,.012);
  B.orb(optic,0,.324,zP-.007,.006,.004,.004,8);
  const font={
   R:[[[0,0],[0,1],[.68,1],[.96,.79],[.9,.56],[.70,.46],[0,.46]],[[.53,.46],[1,0]]],
   E:[[[1,1],[0,1],[0,0],[1,0]],[[0,.49],[.85,.49]]],
   V:[[[0,1],[.5,0],[1,1]]],1:[[[.2,.8],[.56,1],[.56,0]]],2:[[[.0,.81],[.17,1],[.77,1],[1,.785],[.94,.64],[0,0],[1,0]]],
   M:[[[0,0],[0,1],[.5,.46],[1,1],[1,0]]],I:[[[.52,1],[.52,0]]],
   S:[[[1,1],[.2,1],[0,.79],[.1,.56],[.91,.42],[1,.2],[.81,0],[0,0]]],
   T:[[[0,1],[1,1]],[[.5,1],[.5,0]]],B:[[[0,0],[0,1],[.78,1],[1,.8],[.76,.51],[0,.51]],[[.76,.51],[1,.25],[.79,0],[0,0]]],
   A:[[[0,0],[.5,1],[1,0]],[[.23,.39],[.77,.39]]],Y:[[[0,1],[.5,.51],[1,1]],[[.5,.51],[.5,0]]]};
  const write=(m,text,start,w,gap,h,rad,fn)=>{
   for(let i=0;i<text.length;i++)for(const path of font[text[i]]||[])
    B.pipe(m,path.map(([x,y])=>fn(start+i*(w+gap)+w*(x+.11*(y-.5)),h*y)),rad,4);
  };
  write(bright,'MISTBAY',-.093,.021,.006,.0145,.0013,(x,y)=>shelf(x,.398+y,.017-1.01*y));
  write(bright,'REV 12',-.143,.039,.0108,.0455,.0021,(x,y)=>plate(x,y-.0225,-.0107));
  for(const s of S)for(const e of S){
   const p=plate(s*.178,e*.038,-.0117);B.orb(lip,...p,.003,.003,.0015,5);
  }
 }
}
G.WBRevTail={details};
})(window);
