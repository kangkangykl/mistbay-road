/* MISTBAY | MCL • Meridian cockpit. Two independent seats in a carbon tub.
 * All meshes, weave, embroidery and instruments are generated locally.
 * Shell metres: up +Y, front -Z. Wheel and hand rig share their pivot.
 */
(function(G){
'use strict';
const {PI,sin,cos,abs,max,min,round,pow}=Math,TAU=2*PI;
const a=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i)),mix=(x,y,t)=>x+(y-x)*t,
 sat=x=>max(0,min(1,x)),sp=(x,p)=>Math.sign(x)*pow(abs(x),p),both=[-1,1];
function build({shell,cockpit,cap,screen,roof,waist,Batch,finish}){
 const T=G.THREE,x0=cockpit.x;
 function group(p,name){const g=new T.Group();g.name=name;p.add(g);return g}
 const board=group(shell,'driver interior'),wheel=group(board,'steering');
 wheel.position.set(x0,.736,-.318);wheel.rotation.x=-.217;
 // Keep seat, binnacle and hoop silhouettes through the glazing. Hide tiny
 // stitchwork and switches outside their usable distance, even during photos.
 function fine(p,range){
   const lod=new T.LOD(),detail=new T.Group(),blank=new T.Group();
   lod.name='MCL • cabin detail';detail.name='MCL • close-up';
   lod.addLevel(detail,0);lod.addLevel(blank,range,.10);p.add(lod);return detail
 }
 const close=fine(board,3.8),grip=fine(wheel,3.52);
 const D=new Batch(board),F=new Batch(close),S=new Batch(wheel),K=new Batch(grip);
 function make(name,metal,rough,env){
   const m=finish(0xffffff,metal,rough,{vertexColors:true,envMapIntensity:env});
   m.name='MCL • '+name;
   return m
 }
 const hide=make('aniline',.025,.65,.51),alloy=make('brushed metal',.69,.30,.74),
       carbon=make('twill carbon',.33,.31,.66),light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 light.name='MCL • pin light';
 // Stable, object-bound 2x2 twill. Average within the pixel footprint so the
 // diagonal bands do not strobe as the driver turns the rim.
 for(const m of [carbon,hide]){
   const twill=m===carbon;
   m.customProgramCacheKey=()=>twill?'mcl-2x2': 'mcl-grain';
   m.extensions={derivatives:true};
   m.onBeforeCompile=sh=>{
     sh.vertexShader='varying vec3 rvLocal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrvLocal=position;');
     sh.fragmentShader='varying vec3 rvLocal;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',[
       '#include <roughnessmap_fragment>',
       'vec2 rvUV=vec2(rvLocal.x+.55*rvLocal.y-.34*rvLocal.z,rvLocal.y-.46*rvLocal.x+.77*rvLocal.z);',
       twill?[
         'vec2 rvCell=rvUV*323.; vec2 rvGrid=floor(rvCell);',
         'float rvFade=1.-smoothstep(.44,1.6,length(fwidth(rvCell)));',
         'float rvDir=step(2.,mod(rvGrid.x+rvGrid.y,4.));',
         'float rvS=cos(6.283185*mix(rvCell.x,rvCell.y,rvDir));',
         'float rvW=rvFade*((rvDir-.5)*.47-rvS*.195);',
         'diffuseColor.rgb*=1.+rvW; roughnessFactor-=rvW*.155;'
       ].join('\n'):[
         'vec2 rvDot=rvUV*700.; float rvFade=1.-smoothstep(.68,2.,length(fwidth(rvDot)));',
         'float rvN=fract(dot(fract(floor(rvDot)*vec2(.3183,.02131)),vec2(83.411,109.913)))-.5;',
         'diffuseColor.rgb*=1.+.16*rvN*rvFade;roughnessFactor+=.11*rvN*rvFade;'
       ].join('\n')
     ].join('\n')).replace('#include <output_fragment>',
       // Canopy occlusion for the rear part of the tub. Its shadow is fixed to
      // the shell; direct sunlight drops off towards the upper backrests.
      'float rvRear=smoothstep(.13,.27,rvLocal.z)*smoothstep(.32,.92,rvLocal.y);'+
      'outgoingLight=reflectedLight.directDiffuse*mix(.52,.21,rvRear)+reflectedLight.indirectDiffuse*mix(.88,.71,rvRear)+totalSpecular*mix(.4,.105,rvRear);\n#include <output_fragment>');
   };
 }
 const dye=(s,m=hide)=>({mat:m,c:new T.Color(s)}),jet=dye(0x090b0e),black=dye(0x13161b),ash=dye(0x1b1e22),
       suede=dye(0x23272d),shadow=dye(0x0e1e32),indigo=dye(0x153250),navy=dye(0x154472),azure=dye(0x087dd8),
       thread=dye(0x4aafe9),silk=dye(0xb4c5ce),weave=dye(0x202630,carbon),gloss=dye(0x10151d,carbon),
       dark=dye(0x0e1116,alloy),steel=dye(0x7b8794,alloy),ice=dye(0xd8e1e8,alloy),titan=dye(0x434950,alloy),
       ruby=dye(0xd1201e,alloy),white=dye(0xdfe7ec,light),cyan=dye(0x65dcff,light),scarlet=dye(0xff4d30,light);
 // Multiple tints cost one draw per finish and rigid parent.
 function flush(B){
   const byFinish=new Map();
   for(const [sw,b] of B.sets){
     if(!byFinish.has(sw.mat))byFinish.set(sw.mat,{p:[],i:[],c:[]});
     const out=byFinish.get(sw.mat),offset=out.p.length/3;
     for(let i=0;i<b.p.length;i+=3){
       out.p.push(b.p[i],b.p[i+1],b.p[i+2]);out.c.push(sw.c.r,sw.c.g,sw.c.b)
     }
     for(const j of b.i)out.i.push(offset+j)
   }
   for(const [mat,b] of byFinish){
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
     geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
     geo.setIndex(b.i);geo.computeVertexNormals();geo.computeBoundingSphere();
     const obj=new T.Mesh(geo,mat);obj.name=mat.name;B.parent.add(obj)
   }
   B.sets.clear()
 }
 function bitmap(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function mapped(c,emissive,name){
   const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
   const mat=emissive?new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}):
     finish(0xffffff,.016,.76,{map,envMapIntensity:.36});
   mat.name='MCL • '+name;return mat
 }
 function surface(parent,mat,fn,crop=[0,0,1,1],nx=1,ny=1){
   const geo=new T.PlaneGeometry(1,1,nx,ny),p=geo.attributes.position,uv=geo.attributes.uv;
   const [x,y,w,h]=crop;
   for(let j=0;j<p.count;j++){
     const u=uv.getX(j),v=uv.getY(j);p.setXYZ(j,...fn(u,v));uv.setXY(j,x+u*w,1-y-(1-v)*h)
   }
   geo.computeVertexNormals();geo.computeBoundingSphere();
   const o=new T.Mesh(geo,mat);o.name=mat.name;parent.add(o);return o
 }
 const closed=p=>[...p,p[0]],trace=(B,m,fn,n,r,k=5)=>B.pipe(m,a(n,fn),r,k);
 function layers(B,mat,rows,fill=true){
   B.rows(mat,rows.map(closed));if(fill)B.panel(mat,rows[rows.length-1])
 }
 const bevel=(w,h,c=.013)=>[[-w+c,h],[w-c,h],[w,h-c],[w,-h+c],[w-c,-h],[-w+c,-h],[-w,-h+c],[-w,h-c]];

 const plus=([x,y,z],a,b,c)=>[x+a,y+b,z+c],lerp=(p,q,t)=>p.map((v,i)=>mix(v,q[i],t));
 const curve=(n,p)=>new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))).getPoints(n).map(v=>v.toArray());
 const oval=(w,h,q=.8,n=24)=>a(n+1,t=>[w*sp(cos(TAU*t),q),h*sp(sin(TAU*t),q)]).slice(0,-1);
 const capRing=(B,mat,pt,dim,q=.82,n=20)=>layers(B,mat,dim.map(([w,h,d])=>oval(w,h,q,n).map(([x,y])=>pt(x,y,d))));
 function wings(B,pt,r){
   // Twin swept arcs stitched into the headrest and the wheel hub.
   for(const s of both){
     const pos=(u,v)=>pt(u*r*s,v*r);
     B.rows(s>0?steel:thread,a(15,t=>[pos(.024+.956*t,.12*sin(3.7*t)+.225*t),pos(.024+.956*t,-.34*(1-t)+.16*t*t)]))
   }
 }
 function stripe(B,pt,width,rows,colour=thread){
   for(let i=0;i<rows;i++){
     B.pipe(colour,[pt(i/rows),pt((i+.66)/rows)],width,4)
   }
 }
 // All carbon is built in local coordinates. The glass, pillar returns and
 // roof liner use the shell supplier's actual points rather than a second loft.
 const head=(s,t,u)=>roof?roof(s,t,u):[s*(.55-.008*sin(t*PI))*u,1.129+.061*sin(t*PI)-.035*u*u,-.435+.061*u*u+1.11*t];
 const wind=(s,t,u)=>screen?screen(s,t,u):[s*mix(.734,.55,t)*u,mix(.795-.019*u*u,1.129-.031*u*u,t)+.03*sin(t*PI),mix(-1.089+.093*u*u,-.435+.061*u*u,t)];
 const belt=(s,z)=>waist?waist(s,z):[s*mix(.762,.811,sat((z+1.04)/2.27)),mix(.763,.827,sat((z+1.04)/2.27)),z];
 D.box(weave,0,.231,.027,1.352,.058,1.36);
 D.grid(black,20,9,(u,v)=>plus(head(u<.5?-1:1,v,abs(u*2-1)),0,-.012,0));
 D.grid(jet,20,3,(u,v)=>lerp(plus(head(u<.5?-1:1,1,abs(u*2-1)),0,-.012,0),[1.05*(u-.5),1.059,.65],v));
 trace(D,jet,t=>plus(head(t<.5?-1:1,0,abs(2*t-1)),0,-.015,.004),25,.012);
 D.rows(black,a(17,t=>[[.703,.239,.622],[.698,.746,.636],[.602,.835,.64],[.528,1.067,.668]].map(([x,y,z])=>[x*(2*t-1),y,z-.008*sin(PI*t)])));
 F.box(weave,0,.781,.623,1.24,.053,.022);
 for(let j=0;j<8;j++)F.box(titan,0,.796-j*.004,.61,.244,.0018,.004);
 for(const s of both){
   const edge=a(24,t=>wind(s,t,1)).concat(a(17,t=>head(s,t,1)).slice(1));
   const rail=edge.map(p=>{
     const q=belt(s,p[2]),fold=.068+.3*sat((-p[2]-.86)*6)+.34*sat((p[2]-.5)*6);
     return [plus(p,-s*.002,-.002,.001),plus(p,-s*.016,-.014,.007),plus(lerp(p,q,fold),-s*.011,-.013,.009),plus(lerp(p,q,fold),s*.003,-.004,.004)]
   });
   D.rows(ash,rail);D.pipe(jet,rail.map(v=>v[2]),.0047,6);
   trace(D,jet,t=>plus(wind(s,.015,t),-.001*s,-.003,.012),17,.009,6);
   const crown=(s,z)=>plus(belt(s,z),-.017*s,-.022,.001);
   const sill=a(25,t=>{
     const z=mix(-1.03,.672,t),p=crown(s,z),q=[s*(.671+.02*sin(t*PI)),p[1]-.032,z];
     return [plus(p,s*.027,.023,0),p,q,plus(q,.005*s,-.06,0)]
   });
   D.rows(black,sill);F.pipe(shadow,sill.map(p=>p[2]),.0035,5);
   const bpost=rail[rail.length-1][2];
   D.panel(black,[bpost,plus(bpost,-s*.054,-.031,-.02),[s*.672,.747,.55],[s*.793,.796,.717]]);
   const door=(u,y,d=0)=>[s*(.692+.009*sin(PI*u)+d),y,-.801+1.405*u];
   D.rows(ash,a(17,u=>[[.235,-.021],[.336,-.04],[.437,-.022],[.586,-.015],[.675+.051*u,-.01],[.713+.061*u,.015],[.748+.061*u,.041]].map(([y,z])=>door(u,y,z))));
   // Sculpted dihedral door card. A fabric pull and net replace heavy hardware.
   const bank=a(29,u=>{
     const y=.614-.109*sin(u*PI)+.116*u*u;
     return [[-.124,-.012],[-.052,-.054],[-.006,-.067],[.002,-.053],[.007,-.046],[.016,-.017]].map(([off,d])=>door(u,y+off,d))
   });
   D.rows(weave,bank);F.pipe(thread,bank.map(r=>r[3]),.00126,4);
   F.pipe(jet,bank.map(r=>r[1]),.0045,5);
   const island=[[.189,.617],[.244,.686],[.454,.707],[.685,.682],[.541,.608],[.309,.581]];
   const brim=(k,d)=>island.map(([u,v])=>door(mix(.376,u,k),mix(.643,v,k),d));
   layers(F,gloss,[brim(1,-.012),brim(.97,-.025),brim(.89,-.023)]);
   F.pipe(titan,closed(brim(.958,-.026)),.002,5);
   const strap=curve(17,[[.319,.635,-.026],[.342,.643,-.049],[.412,.656,-.071],[.492,.664,-.044],[.511,.665,-.024]]);
   F.rows(shadow,strap.map(([u,y,d])=>[door(u,y-.013,d),door(u,y+.013,d)]));
   for(const t of both)F.pipe(azure,strap.map(([u,y,d])=>door(u,y+t*.012,d-.001)),.0013,5);
   for(const [u,y] of [[.317,.635],[.513,.665]])F.orb(steel,...door(u,y,-.027),.005,.008,.008,8);
   for(let j=0;j<4;j++){
     const u=.315+.036*j,y=.614-.109*sin(u*PI)+.116*u*u,z=-.801+1.405*u;
     F.box(jet,s*.634,y+.004,z,.021,.012,.039);F.box(titan,s*.63,y+.01,z,.012,.005,.031);
     F.box(white,s*.629,y+.013,z,.005,.0007,.003)
   }
   F.panel(jet,[[.297,.335],[.704,.342],[.665,.452],[.315,.416]].map(([u,v])=>door(u,v,-.049)));
   for(let j=0;j<20;j++){
     const u=.317+j*.016;
     F.pipe(shadow,[door(u,.336,-.055),door(u+.036,.414+.023*j/19,-.055)],.0011,3);
     F.pipe(black,[door(u,.414+.023*j/19,-.056),door(u+.037,.336,-.056)],.0013,3)
   }
   F.pipe(black,[door(.31,.415,-.057),door(.65,.447,-.057),door(.68,.451,-.057)],.004,5);
   D.rows(weave,[[.658,.242],[.663,.281],[.691,.321],[.753,.33]].map(([x,y])=>[[s*x,y,-.75],[s*x,y,.641]]));
   F.panel(weave,bevel(.2,.194,.036).map(([u,v])=>[s*.34+u,.263,-.424+v]));
   for(let j=0;j<9;j++)F.box(dark,s*.34,.267,-.503+.019*j,.188,.0037,.008);
 }
 // A single sculpted carbon seat shell, two recessed harness eyes and
 // separate suede cushions. The bolsters follow the shoulder and the hip.
 const seatForm=curve(28,[[.327,.177,.073],[.418,.232,.099],[.546,.229,.108],[.691,.2,.104],[.785,.23,.097],[.856,.254,.079],[.907,.243,.06],[.938,.158,.049],[.981,.120,.036],[1.066,.112,.026],[1.089,.049,.01]]);
 const cushionForm=curve(16,[[-.299,.321,.137],[-.272,.402,.193],[-.194,.423,.222],[-.099,.416,.224],[.026,.4,.215],[.183,.386,.198],[.245,.399,.181]]);
 for(const s of both){
   const x=s*abs(x0),back=y=>.216+.249*(y-.371);
   const shellPoint=([y,w,d],u,v)=>[x+w*u,y,back(y)+d*v];
   const cut=(h,q)=>seatForm.map(r=>q.map(([u,v])=>shellPoint(r,u*h,v)));
   D.rows(gloss,cut(1,[[-1,-.51],[-1,-.04],[-.96,.599],[-.88,1.07],[-.54,1.41],[0,1.48],[.54,1.41],[.88,1.07],[.96,.599],[1,-.04],[1,-.51]]));
   D.rows(jet,cut(1,[[-.94,-.47],[-.58,-.144],[0,.04],[.58,-.144],[.94,-.47]]));
   for(const h of both){
     const inlay=cut(h,[[.445,-.152],[.506,-.293],[.616,-.652],[.707,-1.011],[.768,-1.08],[.856,-1.008]]);
     const flank=cut(h,[[.856,-1.008],[.904,-.925],[.947,-.804],[.982,-.674],[1,-.51]]);
     D.rows(shadow,inlay); D.rows(weave,flank);
     F.pipe(thread,inlay.slice(1,24).map(row=>row[5]),.00147,5);
     F.pipe(indigo,flank.slice(1,25).map(row=>row[2]),.0027,4);
     F.pipe(black,inlay.slice(0,22).map(row=>row[2]),.003,4)
   }
   const loft=(w,h,cy,z,mat,q)=>{
     const p=(u,v,d)=>[x+u,cy+v,z+.2*v-d-.018*(u/w)**2];
     capRing(D,mat,p,[[w*.95,h*.97,-.028],[w,h,.003],[w*.921,h*.927,.017],[w*.783,h*.787,.022]],q,32);
     F.pipe(azure,closed(oval(w*.94,h*.944,q,30).map(([u,v])=>p(u,v,.016))),.00136,4);
     return p
   };
   const hr=loft(.118,.088,1.009,.341,black,.627);
   wings(F,(u,v)=>hr(u,v,.042),.056);
   for(const [side,h] of [[-.020,1],[.004,0]]){
     const line=(u,y)=>hr(-side-u,y-.039,.0421);
     const path=h?[line(.009,.009),line(.003,-.009),line(.017,-.009)]:[line(-.002,.009),line(.018,.009)];
     F.pipe(silk,path,.00144,4);if(!h)F.pipe(silk,[line(.008,.009),line(.002,-.009)],.00144,4)
   }
   // Satin guides for racing harnesses above the lumbar cushion.
   for(const h of both){
     const guide=(u,v,d)=>[x+h*(.082+u),.869+v-.23*u,.292-.24*u+.17*v-d];
     capRing(D,gloss,guide,[[.071,.041,-.025],[.073,.042,0],[.068,.037,.006]],.64);
     capRing(F,jet,guide,[[.059,.029,.0065],[.051,.022,.007]],.64);
     F.pipe(titan,closed(oval(.057,.026,.64,20).map(([u,v])=>guide(u,v,.009))),.0023,5);
     F.pipe(dark,closed(oval(.048,.021,.64,20).map(([u,v])=>guide(u,v,.009))),.002,4)
   }
   const yLo=.429, yHi=.822;
   const ply=(u,v)=>{
      const y=mix(yLo+.031*u*u,yHi-.019*u*u,v),w=.116+.012*sin(PI*v)-.017*(1-v)**6;
      return [x+u*w,y,back(y)-.022-.023*u*u-.011*sin(PI*v)]
   };
   D.grid(ash,16,21,(u,v)=>ply(2*u-1,v));
   for(const h of both){
     trace(F,black,v=>ply(h,v),17,.0048);
     trace(F,navy,v=>plus(ply(h*.854,v),0,0,-.001),16,.0018,5);
     stripe(F,v=>plus(ply(h*.814,v),0,0,-.0016),.00091,32);
     for(let j=0;j<6;j++){
       const div=(u,y)=>plus(ply(h*(u*.798+.035),y+.061*u),0,0,-.002);
       const t=.049+j*.146;
       F.grid(j%2?ash:suede,7,3,(u,v)=>plus(div(u,t+.13*v),0,0,-.0021*sin(v*PI)));
       trace(F,jet,u=>div(u,t),10,.00181,4)
     }
   }
   D.rows(ash,cushionForm.map(([z,y,w])=>[-1,-.78,-.52,-.24,0,.24,.52,.78,1].map(u=>[x+w*u,y-.005*u*u,z])));
   D.box(jet,x,.293,-.01,.392,.096,.451);
   for(const h of both){
     const bol=cushionForm.map(([z,y,w])=>[[.537,.001],[.68,.032],[.797,.067],[.906,.076],[1.014,.063],[1.073,.037],[1.089,-.025],[1.06,.268-y]].map(([u,d])=>[x+w*u*h,y+d,z]));
     D.rows(indigo,bol.map(v=>v.slice(0,4)));D.rows(weave,bol.map(v=>v.slice(3)));D.panel(black,bol[0]);
     F.pipe(thread,bol.map(v=>v[3]),.00141,5);
     F.pipe(black,bol.map(v=>v[0]),.0031,4);
     F.pipe(shadow,cushionForm.map(([z,y,w])=>[x+h*w*.461,y,z]),.00145,4)
   }
   const strap=curve(12,[[s*.632,.915,.498],[s*.617,.799,.443],[s*.582,.634,.343],[s*.57,.384,.117]]);
   D.rows(black,strap.map(v=>[plus(v,-.021,0,.008),plus(v,.021,0,-.008)]));
   F.pipe(indigo,strap.map(v=>plus(v,-s*.019,0,s*.008)),.00164);
   F.box(dark,s*.629,.915,.49,.068,.033,.062);F.box(titan,s*.614,.793,.438,.059,.011,.036);
   F.box(black,x-s*.222,.417,.061,.044,.104,.054);F.box(ruby,x-s*.222,.47,.061,.038,.012,.041)
 }

 // Low sculpted eyebrow; the outer vents have pierced aluminium blades.
 const lip=(u,y,z)=>[u*.71,y+.026*Math.abs(u)**1.63,z+.092*Math.abs(u)**2-.032*sin(u*PI)];
 const glassline=t=>plus(wind(t<.5?-1:1,.008,abs(2*t-1)),0,-.005,.013);
 const dashTop=t=>{
   const u=2*t-1;
   return [glassline(t),lip(u,.775,-.829),lip(u,.769,-.702),lip(u,.729,-.599),lip(u,.696,-.555)]
 };
 D.rows(ash,a(39,dashTop));
 D.rows(weave,a(39,t=>{
   const u=2*t-1;
   return [lip(u,.696,-.555),lip(u,.683,-.523),lip(u,.653,-.519),lip(u,.628,-.54)]
 }));
 trace(F,thread,t=>lip(2*t-1,.699,-.553),39,.0013);
 trace(F,steel,t=>lip(2*t-1,.678,-.516),39,.0035);
 D.rows(black,a(33,t=>{
   const u=2*t-1;return [lip(u,.628,-.54),lip(u,.582,-.487),lip(u,.479,-.547),lip(u,.395,-.697),lip(u,.24,-.657)]
 }));
 for(const s of both){
   for(let j=0;j<4;j++) trace(F,jet,t=>lip(s*(.19+.47*t),.793+j*.002,-.881-j*.009+.026*sin(PI*t)),18,.0025,4);
   const p=(x,y,d)=>[s*.6+x,.737+y,-.426+d-s*.319*x-.26*y];
   capRing(D,weave,p,[[.073,.071,-.201],[.069,.071,-.024],[.066,.068,-.005]],.8);
   capRing(F,titan,p,[[.064,.066,-.006],[.062,.064,.001],[.056,.058,.002]],.8);
   capRing(F,jet,p,[[.055,.057,.002],[.049,.051,.003]],.8);
   for(let j=-3;j<=3;j++){
     const y=.012*j,w=.05*Math.sqrt(1-y*y/.00265);
     F.pipe(steel,[p(-w,y,.007),p(w,y,.007)],.002,5);
     F.pipe(black,[p(-w,y-.003,.005),p(w,y-.003,.005)],.0025,5)
   }
   F.pipe(ice,[p(-.011,0,.009),p(.011,0,.009)],.0031,5);
 }
 for(let j=0;j<4;j++){
   const offset=(j-1.5)*.007;
   F.pipe(jet,a(14,t=>lip(.22+t*.439,.653+offset,-.516-.009*t)),.0017,4)
 }
 F.pipe(titan,[[.395,.696,-.463],[.471,.699,-.446],[.493,.703,-.446]],.0029,5);
 wings(F,(u,v)=>[.375+u,.64+v,-.47+.058*u],.055);
 // Its pivot sits ahead of the paddle sweep. The upward race ribbon becomes
 // the front face when the housing rolls forward. The housing itself is real.
 const pod=group(board,'MCL • rotary binnacle'),P=new Batch(pod);
 pod.position.set(x0,.782,-.556);pod.rotation.x=-.261;
 const frame=(x,y,z)=>[x,y,z];
 capRing(P,gloss,frame,[[.146,.04,-.043],[.16,.063,-.036],[.173,.072,-.019],[.174,.072,.023],[.167,.067,.037]],.31,40);
 capRing(P,titan,frame,[[.166,.066,.037],[.163,.064,.038]],.30,40);
 capRing(P,jet,frame,[[.163,.064,.038],[.16,.062,.04]],.29,40);
 capRing(P,dark,(x,y,d)=>[x,d,-y],[[.153,.03,.057],[.149,.029,.073],[.146,.026,.075]],.39,36);
 for(const s of both){
   D.pipe(weave,[[x0+s*.163,.691,-.572],[x0+s*.18,.756,-.556],[x0+s*.179,.781,-.556]],.015,9);
   D.orb(dark,x0+s*.176,.782,-.556,.014,.022,.022,12);
   F.orb(steel,x0+s*.185,.782,-.556,.006,.013,.013,10);
   const stalk=[[x0+s*.027,.709,-.421],[x0+s*.072,.72,-.412],[x0+s*.105,.752,-.389]];
   F.pipe(ash,stalk,.011,7);
   F.orb(black,...stalk[2],.013,.013,.012,8);
   F.pipe(steel,[plus(stalk[2],-.003,.003,.012),plus(stalk[2],.003,.003,.012)],.00117,4);
 }
 D.box(jet,x0,.669,-.552,.269,.083,.101);
 D.pipe(black,[[x0,.681,-.548],[x0,.692,-.44],[x0,.736,-.335]],.037,12);
 // A button-free suede rim, simple twin satin spokes and tall carbon paddles.
 const rim=(t,r=0,d=0)=>[(.181+r)*cos(TAU*t),max(-.154-r,(.181+r)*sin(TAU*t)),d];
 trace(S,black,t=>rim(t),103,.0177,12);
 trace(S,weave,t=>rim(.632+t*.236),34,.01793,10);
 trace(K,azure,t=>rim(.244+t*.012),7,.01846,12);
 trace(K,shadow,t=>rim(t,-.0147,.0103),92,.00165);
 stripe(K,t=>rim(t,-.0149,.0108),.000956,119);
 for(const s of both){
   const t0=s>0?-.111:.389;
   trace(S,black,t=>rim(t0+.222*t,-.003),32,t=>.014+.008*sin(PI*t)**2,10);
   const arc=(w,u,d=0)=>[s*(.049+.121*u),.012-.019*sin(PI*u)-.026*u+w*(.044-.021*u),-.009+.014*u+d];
   S.grid(weave,11,4,(u,w)=>arc(2*w-1,u,.012*sin(w*PI)));
   trace(K,ice,t=>arc(1,t,.001),12,.0038);
   trace(K,titan,t=>arc(-1,t,.003),12,.0033);
   trace(K,black,t=>arc(.71,t,.009),12,.0026);
   K.orb(black,s*.155,.065,.001,.015,.026,.012,8);
   const finger=(w,t,d=0)=>[s*(.151+.02*sin(PI*t)+.021*w),-.095+.224*t,-.073-.011*cos(w*PI)+d];
   S.grid(weave,4,13,(w,t)=>finger(2*w-1,t));trace(K,steel,t=>finger(1,t,.002),14,.00241,4);
   K.pipe(white,[finger(-.3,.895,.005),finger(.3,.895,.005)],.0014,4);
   if(s>0)K.pipe(white,[finger(0,.865,.004),finger(0,.921,.004)],.0013,4);
   S.pipe(weave,[[s*.031,-.051,-.004],[s*.019,-.103,-.003],[s*.025,-.147,-.002]],.012,7);
   K.pipe(titan,[[s*.039,-.047,.005],[s*.026,-.103,.005],[s*.033,-.146,.005]],.0021,5)
 }
 capRing(S,weave,frame,[[.072,.062,-.054],[.078,.074,.004],[.073,.069,.023]],.84);
 capRing(S,ice,frame,[[.073,.069,.023],[.07,.067,.024]],.84);
 capRing(S,ash,frame,[[.07,.067,.024],[.065,.062,.034],[.05,.051,.037]],.84);
 wings(K,(x,y)=>[x,y+.002,.038],.047);
 trace(K,black,t=>[.056*cos(t*TAU),.052*sin(t*TAU),.036],41,.0016);
 // Driver-canted vertical display. Twin rotary mode selectors sit to its right.
 const app=(x,y,d)=>[-.012+x+.045*y,.607+y,-.463-.705*y+.153*x+d];
 const skin=(k,z)=>oval(.113*k,.163*k,.426,32).map(([x,y])=>app(x,y,z));
 layers(D,weave,[skin(1.04,-.11),skin(1.035,-.029),skin(1,.009)]);
 F.pipe(titan,closed(skin(.974,.011)),.0027);
 layers(F,jet,[skin(.95,.01),skin(.917,.014)]);
 for(const s of both){
   const vent=(u,v,d)=>app(s*.049+u,.122+v,d);
   capRing(F,black,vent,[[.047,.028,.015],[.044,.024,.023]],.51);
   for(let j=-1;j<=1;j++)F.pipe(steel,[vent(-.038,j*.011,.024),vent(.038,j*.011,.024)],.0018,4);
   F.pipe(titan,[vent(-.005,0,.029),vent(.007,0,.029)],.003,5);
   const dial=(u,v,d)=>app(.078+u,-.009+s*.045+v,d);
   capRing(F,titan,dial,[[.022,.021,.015],[.021,.021,.023],[.018,.018,.025]],1);
   capRing(F,jet,dial,[[.017,.017,.024],[.015,.015,.035]],1);
   F.pipe(cyan,[dial(.008,.009,.036),dial(.011,.013,.036)],.0017);
   for(let j=0;j<12;j++){
     const t=j*TAU/12;
     F.pipe(steel,[dial(.016*sin(t),.016*cos(t),.025),dial(.015*sin(t),.015*cos(t),.033)],.00077,4)
   }
 }
 capRing(F,ruby,(u,v,d)=>app(.077+u,-.095+v,d),[[.02,.02,.011],[.016,.016,.03]],1);
 F.pipe(white,a(19,t=>app(.077+.01*sin(TAU*t),-.095+.01*cos(TAU*t),.031)),.00092,4);
 // Narrow carbon spine, satin rocker keys, parking switch and mechanical pedals.
 const spine=curve(16,[[-.429,.43,.098],[-.322,.477,.089],[-.18,.47,.076],[.145,.446,.077],[.48,.456,.088]]);
 D.rows(weave,spine.map(([z,y,r])=>[[-1,.252],[-1,y-.019],[-.85,y],[-.52,y+.007],[.52,y+.007],[.85,y],[1,y-.019],[1,.252]].map(([u,Y])=>[r*u,Y,z])));
 for(const s of both)F.pipe(titan,spine.map(([z,y,r])=>[s*.815*r,y+.001,z]),.0022,4);
 for(let j=0;j<3;j++){
   const z=-.266+.049*j,y=.482-j*.0037;
   F.box(black,0,y,z,.116,.018,.046);F.box(steel,0,y+.011,z,.096,.011,.032);
   F.pipe(j===2?cyan:white,[[-.009,y+.019,z],[.009,y+.019,z]],.0013)
 }
 D.orb(black,0,.45,.227,.081,.024,.19,14);
 for(const s of both)F.pipe(thread,[[s*.066,.463,.135],[s*.069,.466,.224],[s*.056,.466,.331]],.00146,4);
 for(const [u,w,h] of [[-.157,.036,.087],[-.024,.054,.042],[.096,.038,.071]]){
   F.box(titan,x0+u,.39,-.587,w*2,h*2,.013);
   for(let j=-2;j<=2;j++)for(const s of both)F.orb(black,x0+u+s*.45*w,.39+j*h*.315,-.578,.007,.005,.003,6)
 }
 flush(D);flush(F);flush(P);flush(S);flush(K);

 // One 20 Hz atlas serves the rotating instrument, narrow racing ribbon and
 // driver-oriented console. No downloads and no background texture streaming.
 const atlas=bitmap(1024,512),still=bitmap(1024,512),ctx=atlas.getContext('2d'),lcd=mapped(atlas,true,'telemetry');
 lcd.map.generateMipmaps=false;lcd.map.minFilter=T.LinearFilter;
 const main=surface(pod,lcd,(u,v)=>[(u-.5)*.281,(v-.5)*.107,.041],[2/1024,2/512,714/1024,269/512]);
 const ribbon=surface(pod,lcd,(u,v)=>[(u-.5)*.264,.076,-(v-.5)*.04],[2/1024,300/512,714/1024,106/512]);
 const tablet=surface(close,lcd,(u,v)=>app(-.021+(u-.5)*.137,-.016+(v-.5)*.193,.017),[743/1024,1/512,279/1024,466/512],4,4);
 const engine=G.WBDrive?.profiles?.mcl,redline=engine?.redline||8500,peak=Math.ceil(redline/1000);
 const blue='#36baf9',bright='#f1fbff',gris='#94a8bc',warm='#ff9947',hot='#ff4b2f';
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const tx=(x,y,w,t,col=bright,type='700',align='center')=>{
   ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=type+' '+w+'px Arial,sans-serif';ctx.fillText(t,x,y)
 };
 const mark=(xy,c=gris,w=1)=>{
   ctx.beginPath();for(const [x,y] of xy)ctx.lineTo(x,y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
 };
 const theta=p=>PI*(1.028+.949*p);
 const dot=(p,r)=>[383+r*cos(theta(p)),197+r*sin(theta(p))];
 const tach=(p0,p1,r,c,w)=>{
   ctx.beginPath();ctx.arc(383,197,r,theta(p0),theta(p1));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()
 };
 function layout(){
   rect(0,0,1024,512,'#030911');rect(0,1,712,6,'#263741');
   tach(0,.82,162,'#23455b',13);tach(.82,1,162,'#9d241a',13);
   for(let i=0;i<=5*peak;i++){
     const t=i/(5*peak),major=!(i%5);
     mark([dot(t,171),dot(t,major?147:158)],t>.906?hot:major?bright:gris,major?3.2:1);
     if(major)tx(...dot(t,132),18,i/5,t>.906?hot:bright)
   }
   tx(145,41,16,'GEAR',gris);tx(384,179,18,'KM/H',gris);
   tx(143,159,15,'RPM',gris);tx(617,57,16,'LATERAL G',gris);
   tx(615,150,15,'POWER',gris);mark([[26,221],[206,221],[223,237],[531,237],[547,221],[689,221]],'#4c748c',1.9);
   rect(6,306,702,5,'#1e3956');tx(391,378,17,'KM/H',gris);tx(569,376,17,'RPM',gris);
   const grad=ctx.createLinearGradient(744,3,1022,451);grad.addColorStop(0,'#183546');grad.addColorStop(.51,'#081523');grad.addColorStop(1,'#060d16');
   rect(744,2,277,468,grad);tx(760,28,23,'M  /  LT',bright,'italic 800','left');tx(1004,27,16,'TELEMETRY',blue,'600','right');rect(759,52,246,2,'#3a657a');
   tx(809,88,16,'KM/H',gris);tx(950,88,16,'RPM',gris);
   for(const [i,l] of ['THROTTLE','BRAKE','LATERAL G'].entries()){
     tx(760,185+68*i,17,l,gris,'600','left');rect(760,206+68*i,244,7,'#294259')
   }
   rect(760,379,244,1,'#324259');
   tx(810,415,22,'V8',bright,'italic 800');tx(956,417,16,'TWIN TURBO',gris);
   still.getContext('2d').drawImage(atlas,0,0)
 }
 layout();
 let age=0,prev='',using=false,fold=0,racing=false;
 function telemetry(p,on,dt){
   if(!on&&prev){using=false;age=0;return}
   age-=dt;if(using&&age>1e-6)return;
   const speed=round(abs(p.speed||0)*3.6),gear=p.gear<0?'R':String(p.gear||1),rpm=round((p.rpm||engine?.idleRPM||900)/10)*10;
   const gas=round(sat(p.throttle||0)*100),brk=round(sat(p.brake||0)*100),g=round(100*(p.lateralG||0));
   const flag=brk>7?'BRAKE':abs(p.slip||0)>.16?'SLIP':'',key=[speed,gear,rpm,gas,brk,g,flag].join(':');
   using=on;age=.05;if(prev===key)return;prev=key;
   ctx.drawImage(still,0,0);
   const t=sat(rpm/1000/peak),accent=rpm/redline>.923?hot:blue;
   tach(0,t,162,accent,12);mark([dot(t,145),dot(t,179)],bright,4);
   tx(384,133,78,speed,bright,'italic 800');tx(147,96,73,gear,accent,'italic 800');
   tx(144,186,29,rpm,bright);tx(618,99,31,(g*.01).toFixed(2),bright);
   rect(555,179,122,9,'#273643');rect(555,179,1.22*gas,9,accent);
   tx(384,214,20,flag||'SPORT',flag?hot:blue,'italic 800');
   tx(173,365,67,gear,accent,'italic 800');tx(294,364,64,speed,bright,'italic 800');tx(490,367,38,rpm);
   for(let j=0;j<29;j++)rect(94+21*j,317,18,12,j/29<t?(j>=25?hot:j>=21?warm:blue):'#1a3145');
   tx(811,126,41,speed,bright,'italic 800');tx(951,126,38,rpm,accent,'italic 800');
   for(const [j,[v,r,c]] of [[gas+'%',gas/100,blue],[brk+'%',brk/100,hot],[(g*.01).toFixed(2),sat(abs(g)/165),bright]].entries()){
     tx(1004,184+68*j,23,v,c,'700','right');rect(760,206+68*j,r*244,7,c)
   }
   lcd.map.needsUpdate=true
 }
 return (actor={},driving=false,dt=0,steer=0)=>{
   wheel.rotation.z=5.17*steer;
   // A deliberate dead band keeps the pivot still near the transition speed.
   if(driving){
     if(actor.speed>41)racing=true;
     else if(actor.speed<31)racing=false;
     fold=sat(fold+(racing?1:-1)*dt*2.13)
   }else{racing=false;fold=0}
   const tilt=fold*fold*(3-2*fold);
   pod.rotation.x=-.261+tilt*PI*.5;
   main.visible=tilt<.67;ribbon.visible=tilt>.32;
   telemetry(actor,driving,dt)
 }
}
G.WBMclInterior=Object.freeze({build});
})(window);
