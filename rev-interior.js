/* MISTBAY | REV • Airframe 12. A purpose-built, closed two-seat cell.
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
 wheel.position.set(x0,.758,-.329);wheel.rotation.x=-.208;
 // Keep seat, binnacle and hoop silhouettes through the glazing. Hide tiny
 // stitchwork and switches outside their usable distance, even during photos.
 function fine(p,range){
   const lod=new T.LOD(),detail=new T.Group(),blank=new T.Group();
   lod.name='REV • cabin detail';detail.name='REV • close-up';
   lod.addLevel(detail,0);lod.addLevel(blank,range,.10);p.add(lod);return detail
 }
 const close=fine(board,3.85),grip=fine(wheel,3.6);
 const D=new Batch(board),F=new Batch(close),S=new Batch(wheel),K=new Batch(grip);
 function make(name,metal,rough,env){
   const m=finish(0xffffff,metal,rough,{vertexColors:true,envMapIntensity:env});
   m.name='REV • '+name;
   return m
 }
 const hide=make('aniline',.025,.65,.51),alloy=make('brushed metal',.69,.30,.74),
       carbon=make('twill carbon',.33,.31,.66),light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 light.name='REV • pin light';
 // Stable, object-bound 2x2 twill. Average within the pixel footprint so the
 // diagonal bands do not strobe as the driver turns the rim.
 for(const m of [carbon,hide]){
   const twill=m===carbon;
   m.customProgramCacheKey=()=>twill?'rev-2x2': 'rev-grain';
   m.extensions={derivatives:true};
   m.onBeforeCompile=sh=>{
     sh.vertexShader='varying vec3 rvLocal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrvLocal=position;');
     sh.fragmentShader='varying vec3 rvLocal;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',[
       '#include <roughnessmap_fragment>',
       'vec2 rvUV=vec2(rvLocal.x+.55*rvLocal.y-.34*rvLocal.z,rvLocal.y-.46*rvLocal.x+.77*rvLocal.z);',
       twill?[
         'vec2 rvCell=rvUV*355.; vec2 rvGrid=floor(rvCell);',
         'float rvFade=1.-smoothstep(.44,1.6,length(fwidth(rvCell)));',
         'float rvDir=step(2.,mod(rvGrid.x+rvGrid.y,4.));',
         'float rvS=cos(6.283185*mix(rvCell.x,rvCell.y,rvDir));',
         'float rvW=rvFade*((rvDir-.5)*.47-rvS*.195);',
         'diffuseColor.rgb*=1.+rvW; roughnessFactor-=rvW*.19;'
       ].join('\n'):[
         'vec2 rvDot=rvUV*700.; float rvFade=1.-smoothstep(.68,2.,length(fwidth(rvDot)));',
         'float rvN=fract(dot(fract(floor(rvDot)*vec2(.3183,.02131)),vec2(83.411,109.913)))-.5;',
         'diffuseColor.rgb*=1.+.16*rvN*rvFade;roughnessFactor+=.11*rvN*rvFade;'
       ].join('\n')
     ].join('\n')).replace('#include <output_fragment>',
       // Canopy occlusion for the rear part of the tub. Its shadow is fixed to
      // the shell; direct sunlight drops off towards the upper backrests.
      'float rvRear=smoothstep(.13,.27,rvLocal.z)*smoothstep(.32,.92,rvLocal.y);'+
      'outgoingLight=reflectedLight.directDiffuse*mix(.68,.19,rvRear)+reflectedLight.indirectDiffuse*mix(.88,.71,rvRear)+totalSpecular*mix(.53,.085,rvRear);\n#include <output_fragment>');
   };
 }
 const dye=(s,m=hide)=>({mat:m,c:new T.Color(s)}),black=dye(0x0e1014),suede=dye(0x252629),charcoal=dye(0x34363c),
       leather=dye(0x1b1c20),gold=dye(0xf8ac03),ochre=dye(0xdc8d03),thread=dye(0xffcc38),edge=dye(0x4e4d50),
       weave=dye(0x282a2f,carbon),dark=dye(0x0c0d12,carbon),disc=dye(0x454850,alloy),red=dye(0xce1521,alloy),
       steel=dye(0xaeb2b6,alloy),titan=dye(0x777e84,alloy),jet=dye(0x07090c),chrome=dye(0xedb94a,alloy),
       off=dye(0x1e242a),white=dye(0xf5f7f0,light),amber=dye(0xf4af17,light),signal=dye(0xe21921,light);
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
   mat.name='REV • '+name;return mat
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
 function badge(B,pt,q){
   // Cast shield with two opposing sails, shared by the wheel and headrests.
   const outline=[[-.76,.87],[0,1],[.76,.87],[.71,.19],[.53,-.39],[.28,-.80],[0,-1.04],[-.28,-.80],[-.53,-.39],[-.71,.19]];
   const ring=(s,d)=>outline.map(([x,y])=>pt(q*x*s,q*y*s,q*d));
   layers(B,chrome,[ring(1.04,0),ring(1,.06)]);
   B.panel(black,ring(.925,.081));
   B.pipe(chrome,closed(ring(.87,.101)),q*.024,4);
   for(const side of both)B.panel(thread,[[.04,-.65],[.11,.09],[.58,.54],[.39,-.13]].map(([x,y])=>pt(side*x*q,y*q,.11*q)));
   B.pipe(chrome,[pt(-.43*q,.56*q,.11*q),pt(0,.64*q,.11*q),pt(.43*q,.56*q,.11*q)],q*.035,4);
 }
 // Upholstery: honeycomb cells sewn into a single curved insert, with a V toe.
 const stitchMap=bitmap(320,384),st=stitchMap.getContext('2d');
 st.fillStyle='#222329';st.fillRect(0,0,320,384);
 for(let row=-1;row<11;row++)for(let col=-1;col<10;col++){
   const x=col*40+(row%2)*20+8,y=row*39+5;
   const gr=st.createRadialGradient(x-3,y-5,4,x,y,26);
   gr.addColorStop(0,'#28292d');gr.addColorStop(1,'#1c1d21');
   st.beginPath();for(const [u,v] of [[0,-25],[19,-13],[19,13],[0,25],[-19,13],[-19,-13]])st.lineTo(x+u,y+v);
   st.closePath();st.fillStyle=gr;st.fill();
   st.strokeStyle='#101014';st.lineWidth=3;st.stroke();st.setLineDash([4.2,1.15]);
   st.strokeStyle='#ecaf26';st.lineWidth=1.05;st.stroke();st.setLineDash([])
 }
 for(let j=0;j<96;j++)for(let i=0;i<80;i++){
   st.fillStyle='#0a0a0d';st.fillRect(i*4+(j%2)*1.5,j*4,1,1)
 }
 const quilt=mapped(stitchMap,false,'honeycomb embroidery');
 quilt.customProgramCacheKey=()=>'rev-quilt';
 quilt.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <output_fragment>',
    'outgoingLight=reflectedLight.directDiffuse*.16+reflectedLight.indirectDiffuse*.64+totalSpecular*.074;\n#include <output_fragment>')
 };
 D.box(black,0,.247,-.092,1.486,.061,1.47);
 D.rows(black,[[[-.785,.255,.594],[.785,.255,.594]],[[-.785,.792,.632],[.785,.792,.632]],[[-.558,1.082,.615],[.558,1.082,.615]]]);
 D.box(leather,0,.641,.574,1.28,.069,.051);
 for(const s of both){
   const x=s*abs(x0),front=y=>.246+.195*(y-.38),contour=(u,y)=>[x+u,y,front(y)-.024*u*u/.0144];
   // Buckets are folded around the occupant rather than scaled spheres.
   const sections=[[.358,.185,.084],[.422,.230,.101],[.568,.227,.114],[.684,.209,.098],[.784,.241,.092],[.851,.245,.079],[.904,.215,.074],[.963,.177,.074],[1.043,.130,.047],[1.080,.097,.024],[1.086,.02,.003]];
   const spline=new T.CatmullRomCurve3(sections.map(r=>new T.Vector3(...r)));
   const back=spline.getPoints(30).map(p=>p.toArray());
   const point=([y,w,d],u,v)=>[x+w*u,y,front(y)+d*v];
   D.rows(black,back.map(r=>[[-.98,-.37],[-1,.18],[-.92,.83],[-.63,1.28],[0,1.41],[.63,1.28],[.92,.83],[1,.18],[.98,-.37]].map(([u,v])=>point(r,u,v))));
   D.rows(suede,back.map(r=>[-.75,-.52,-.32,0,.32,.52,.75].map(u=>point(r,u,-u*u*.49))));
   for(const h of both){
     const side=back.map(r=>[[.515,-.102],[.563,-.262],[.686,-.69],[.799,-.91],[.901,-.93],[.975,-.65],[.98,-.37]].map(([u,v])=>point(r,u*h,v)));
     // Both sets of rings use the same oblique seam. Keep each colour
     // continuous so the direct light never breaks across a shoulder.
     const split=side[6].map((p,j)=>p.map((v,k)=>mix(v,side[9][j][k],.09+.82*j/6)));
     D.rows(leather,[...side.slice(0,7),split]);D.rows(gold,[split,...side.slice(9)]);
     F.pipe(thread,side.slice(0,22).map(p=>p[4]),.0014,5);
     F.pipe(ochre,side.slice(0,22).map(p=>p[5]),.001,5);
     F.pipe(black,side.slice(6,24).map(p=>p[0]),.0023,4);
     const cheek=new T.CatmullRomCurve3([[.108,.821,.311],[.1,.869,.296],[.082,.892,.308],[.061,.906,.314]].map(([u,y,z])=>new T.Vector3(x+h*u,y,z)));
     F.pipe(black,cheek.getPoints(8).map(p=>p.toArray()),.009,6)
   }
   const pad=(u,v)=>{
     const h=2*u-1,y=mix(.512+.078*abs(h)**1.7,.866-.021*h*h,v),w=.102+.008*sin(v*PI);
     const p=contour(h*w,y);p[2]-=.008;return p
   };
   surface(close,quilt,pad,[0,0,1,1],12,10);
   for(const u of [0,1])trace(F,black,t=>pad(u,t),12,.0038);
   for(const v of [0,1])trace(F,black,t=>pad(t,v),13,.0038);
   const head=(t,w,h,d)=>[x+w*sp(cos(t*TAU),.72),.991+h*sp(sin(t*TAU),.69),.32+d+.007*sin(t*TAU)];
   const support=a(35,t=>head(t,.119,.104,.033)),piping=a(35,t=>head(t,.11,.103,.009)),face=a(35,t=>head(t,.099,.095,-.003));
   layers(D,leather,[support,piping,face],false);D.panel(black,face.slice(0,-1));
   F.pipe(thread,piping,.0021,5);
   badge(F,(u,v,d)=>[x+u,.989+v,.314+.073*v-d],.042);
   F.box(black,x,.873,.303,.15,.020,.017);F.box(titan,x,.876,.292,.122,.003,.006);
   // Tufted floor cushion, thigh supports and recessed adjusters.
   const bottom=[[-.28,.327,.158],[-.263,.386,.201],[-.219,.419,.214],[-.12,.428,.215],[-.009,.407,.209],[.074,.410,.21],[.155,.396,.202],[.247,.399,.187]];
   D.rows(suede,bottom.map(([z,y,w])=>[-1,-.85,-.56,0,.56,.85,1].map(u=>[x+u*w,y-.009*u*u,z])));
   D.box(black,x,.32,-.005,.418,.102,.52);
   for(const h of both){
     const row=bottom.map(([z,y,w])=>[[.69,.004],[.79,.042],[.94,.061],[1.03,.059],[1.10,.035],[1.12,-.033],[1.03,.28-y]].map(([u,v])=>[x+h*w*u,y+v,z]));
     D.rows(leather,row);D.panel(leather,row[0]);F.pipe(thread,row.map(p=>p[3]),.0019,5);
     F.pipe(black,bottom.map(([z,y,w])=>[x+h*w*.57,y-.002,z]),.002,4)
   }
   F.box(disc,x+s*.238,.345,-.071,.022,.021,.076);F.orb(disc,x+s*.24,.347,.024,.013,.025,.025,10);
   const belt=[[.68,.902,.476],[.66,.874,.425],[.63,.741,.331],[.594,.405,.178],[.579,.364,.16]],edgeOf=(u)=>belt.map(([w,y,z])=>[s*(w+u),y,z-u*.53]);
   D.rows(ochre,[edgeOf(-.022),edgeOf(.022)]);
   D.pipe(gold,edgeOf(-.021),.00145);D.pipe(gold,edgeOf(.021),.00145);
   F.box(black,s*.681,.91,.475,.061,.036,.047);
   F.box(disc,s*.63,.741,.331,.059,.014,.039);
   F.box(titan,s*.641,.724,.331,.015,.031,.02);
   F.box(black,s*.58,.357,.161,.064,.047,.048);
   F.box(black,x-s*.243,.455,.065,.044,.105,.053);F.box(signal,x-s*.243,.507,.064,.036,.012,.041)
 }

 // The pressed inner A pillars share hard points with the outer glass.
 // An open-topped inner sill returns to the waist, concealing the jamb.
 const off3=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
 const mix3=(p,q,t)=>p.map((x,i)=>mix(x,q[i],t));
 const roofPt=(s,v,u)=>roof?roof(s,v,u):cap(mix(-.23,.48,v),s*u);
 const screenPt=(s,v,u)=>screen?screen(s,v,u):cap(mix(-1.23,-.23,v),s*u);
 const sash=(s,z)=>{
   if(!waist)return [s*.769,.756+sat((z+.66)/1.35)*.106,z];
   const p=waist(s,z);
   return [s*abs(p[0]),p[1],p[2]]
 };
 D.grid(black,22,3,(u,v)=>mix3(off3(roofPt(u<.5?-1:1,1,abs(2*u-1)),0,-.008,0),[(2*u-1)*.558,1.073,.616],v));
 D.grid(black,24,10,(u,v)=>off3(roofPt(u<.5?-1:1,v,abs(2*u-1)),0,-.008,0));
 trace(D,leather,t=>off3(roofPt(t<.5?-1:1,0,abs(2*t-1)),0,-.009,.001),31,.010,6);
 for(const s of both){
   const rim=[...a(25,t=>screenPt(s,t,1)),...a(19,t=>roofPt(s,t,1)).slice(1),[s*.594,1.069,.568],[s*.59,1.032,.637]];
   const fold=rim.map(p=>{
     const q=sash(s,p[2]),blend=sat((p[2]+1.09)/.13)*sat((.68-p[2])/.18),roll=.074+.598*(1-blend);
     return [off3(p,-.002*s,-.005,.002),off3(p,-.018*s,-.017,.012),off3(mix3(p,q,roll),-.011*s,-.008,.012),off3(mix3(p,q,roll),.013*s,-.003,.008)]
   });
   D.rows(leather,fold);D.pipe(black,fold.map(p=>p[2]),.005,6);
   trace(D,black,t=>off3(screenPt(s,.016,t),-.001*s,-.004,.014),19,.009,6);
   D.rows(black,rim.map(p=>{
     const [x,y,z]=sash(s,p[2]),u=sat((z+.72)/1.264);
     return [[x+.011*s,y+.003,z],[x-.017*s,y-.009,z],[s*(.735+.015*sin(u*PI)),.734+.071*u,z],[s*(.703+.015*sin(u*PI)),.694+.071*u,z]]
   }));
   D.panel(black,[[s*.558,1.076,.616],[s*.751,.797,.63],[s*.732,.792,.503],[s*.581,1.087,.47]]);
   D.rows(black,a(9,t=>{
     const z=mix(-1.175,-.694,t);
     return [[s*.741,.737,z],[s*.728,.645,z],[s*.729,.462,z]]
   }));
   const door=(u,v,w=0)=>[s*(.699+.015*sin(u*PI)+w),v,-.72+1.264*u];
   D.rows(leather,a(13,u=>[[.282,.011],[.379,-.019],[.425,-.024],[.546,-.026],[.726+.071*u,-.011],[.738+.071*u,.012],[.743+.071*u,.047]].map(([y,l])=>door(u,y,l))));
   const elbow=[[0,.637,.101],[.136,.623,.102],[.251,.543,.095],[.392,.504,.061],[.637,.508,.054],[.773,.578,.076],[.91,.684,.062],[.961,.735,.021]];
   const band=elbow.map(([u,y,w])=>[[.0,-.024],[.19,-.034],[.78,-.039],[1,-.032],[1.09,-.016]].map(([m,l])=>door(u,y+m*w,l)));
   D.rows(gold,band);
   F.pipe(thread,band.map(p=>p[1]),.0015);
   F.pipe(black,band.map(p=>p[3]),.003);
   // Hexagonal milled recess with a floating lever, hinged into the return.
   const jamb=[[.46,.627],[.483,.653],[.638,.682],[.687,.668],[.658,.624],[.509,.592]];
   const inset=(k,d)=>jamb.map(([u,v])=>door(mix(.573,u,k),mix(.638,v,k),d));
   layers(F,weave,[inset(1.045,-.017),inset(1,-.028),inset(.89,-.031)],false);
   layers(F,jet,[inset(.89,-.031),inset(.83,-.027)]);
   F.pipe(disc,closed(inset(.992,-.028)),.0013,4);
   const lever=[[.498,.618,-.029],[.523,.624,-.049],[.621,.646,-.048],[.645,.651,-.028]];
   const pull=lever.map(([u,y,d])=>[[d+.006,-.008],[d-.004,-.007],[d-.007,.004],[d-.005,.009],[d+.006,.01]].map(([w,v])=>door(u,y+v,w)));
   F.rows(titan,pull);F.pipe(steel,pull.map(p=>p[2]),.0015,4);
   F.pipe(amber,[door(.588,.665,-.032),door(.637,.674,-.033)],.00105,4);
   const rail=[[.263,.526,-.023],[.324,.505,-.053],[.411,.492,-.066],[.593,.491,-.072],[.669,.504,-.066],[.775,.559,-.036],[.79,.584,-.021]];
   const arm=rail.map(([u,y,d])=>[[.0,-.039],[.94,-.031],[1,-.007],[.92,.009],[.58,.016],[.12,.016],[0,.012]].map(([r,v])=>door(u,y+v,mix(-.014,d,r))));
   F.rows(weave,arm);F.panel(weave,arm[0]);F.panel(weave,arm[arm.length-1]);
   F.pipe(thread,arm.map(p=>p[2]),.00135,4);
   F.box(jet,s*.647,.506,-.096,.022,.017,.151);
   for(let j=0;j<4;j++){
     const z=-.149+.034*j;
     F.box(disc,s*.637,.512,z,.012,.012,.025);F.box(steel,s*.631,.517,z+.008,.003,.004,.009);
     F.box(white,s*.629,.512,z,.001,.0018,.007);
   }
   const mat=bevel(.198,.161,.044).map(([u,v])=>[s*.401+u,.2825,-.452+v]);
   F.panel(suede,mat);F.pipe(black,closed(mat),.0032,4);
   F.box(weave,s*.401,.284,-.442,.196,.002,.133);
   for(let j=-3;j<=3;j++)F.box(black,s*.401,.286,-.442+.016*j,.164,.0016,.004);
   F.pipe(amber,a(13,t=>door(t,.708+.065*t,-.021)),.0011,4);
   F.panel(weave,[door(.664,.601,-.025),door(.742,.595,-.022),door(.825,.691,-.023),door(.705,.684,-.024)]);
   for(let j=0;j<5;j++)F.pipe(disc,[door(.687+.014*j,.61+j*.013,-.026),door(.735+.014*j,.61+j*.013,-.027)],.0011,4)
 }
 // Stepped dash: suede top pad, carbon eyebrow and saffron undercut ribbon.
 const pad=(u,v)=>{
   const r=u*u;
   const p=screenPt(u<0?-1:1,.012,abs(u));
   return [mix(p[0],.758*u,v),mix(p[1]-.012,.753-.013*r,v)+.016*sin(v*PI),mix(p[2]+.006,-.56+.069*r,v)]
 };
 D.grid(suede,32,10,(u,v)=>pad(u*2-1,v*.806));
 D.rows(black,a(33,t=>{
   const p=pad(2*t-1,1);
   return [p,[p[0],.716,p[2]+.014],[p[0],.662,p[2]+.021],[p[0],.558,p[2]+.028],[p[0],.465,p[2]-.02],[p[0],.30,p[2]-.13]]
 }));
 const dash=(u,y,d=0)=>[u*.749,y-.012*u*u,-.523+.066*u*u+d];
 trace(F,black,t=>off3(pad(2*t-1,.806),0,.0015,0),33,.002);
 trace(F,thread,t=>off3(pad(2*t-1,.795),0,.0014,0),33,.00064);
 D.rows(weave,a(33,t=>[pad(2*t-1,.806),pad(2*t-1,.956),dash(2*t-1,.766),dash(2*t-1,.717)]));
 D.rows(gold,a(33,t=>[[.724,.003],[.712,.012],[.667,.022],[.653,.016],[.647,-.006]].map(([y,d])=>dash(2*t-1,y,d))));
 trace(F,ochre,t=>dash(t*2-1,.650,.012),32,.002);
 trace(F,thread,t=>dash(t*2-1,.655,.019),32,.00095);
 for(const s of both)for(let i=0;i<4;i++)trace(F,jet,t=>{
   const p=pad(s*(.165+t*.587),.34+i*.028);p[1]+=.001;return p
 },13,.0038,5);
 // Four polygonal vent throats with separate tipped vanes and metal knurls.
 function vent(x,y,z,w,h,skew=0){
   const face=(u,v,d)=>[x+u+v*skew,y+v,z+d-.225*v+.19*u*x];
   const ring=(m,d)=>bevel(w*m,h*m,.017*m).map(([u,v])=>face(u,v,d));
   layers(D,weave,[ring(1.18,-.018),ring(1.13,.012),ring(1,.016)],false);
   layers(D,jet,[ring(1,.016),ring(.965,.002)]);
   F.pipe(disc,closed(ring(1,.016)),.0022,5);
   for(let j=-2;j<=2;j++){
     const w0=w-.008-.004*abs(j);
     F.rows(charcoal,[-w0,w0].map(u=>[[.0,.003],[.003,.013],[.0005,.015],[-.002,.011]].map(([v,d])=>face(u,v+j*h*.335,d))));
     F.pipe(disc,[face(-w0,j*h*.335,.016),face(w0,j*h*.335,.016)],.00095,4)
   }
   F.pipe(titan,[face(-.012,0,.019),face(.012,0,.019)],.0027,6)
 }
 for(const s of both){
   vent(s*.632,.73,-.466,.069,.043,.15*s);
   vent(s*.061,.767,-.507,.051,.033,-.32*s)
 }
 // Free-standing driver display: the aperture has a recessed rim and an overhang.
 const display=(x,y,d=0)=>[x0+x,.813+y,-.493+d-y*.294];
 const gash=(w,h,d)=>bevel(w,h,.027).map(([x,y])=>display(x,y,d));
 layers(D,weave,[gash(.167,.065,-.092),gash(.192,.085,-.042),gash(.197,.084,-.004),gash(.191,.078,.008)],false);
 layers(D,dark,[gash(.191,.078,.008),gash(.18,.071,.002)]);
 F.pipe(disc,closed(gash(.18,.071,.003)),.0027);
 F.pipe(black,closed(gash(.188,.075,.009)),.0031);
 // The eyelid crests above the tachometer, then recedes to the two corners.
 const cowl=(u,v)=>{
   const y=.085+.008*(1-u*u)+.0022*sin(v*PI)-.018*v*v;
   return display((.17-.013*v)*u,y,.016-.102*v)
 };
 D.grid(weave,18,5,(u,v)=>cowl(2*u-1,v));
 D.rows(dark,a(19,t=>[cowl(2*t-1,0),display((t*2-1)*.168,.078,.009)]));
 trace(F,disc,t=>cowl(2*t-1,.014),19,.0014,4);
 for(const s of both){
   for(const y of [.042,-.042])F.orb(black,...display(s*.185,y,.009),.0036,.0036,.0022,8);
   F.pipe(black,[[x0+s*.106,.723,-.497],[x0+s*.158,.754,-.439],[x0+s*.176,.793,-.424]],.009,7);
   // Fixed carbon shift blades sit behind the turning rim.
   const blade=(u,v,d=0)=>[x0+s*(.166+.020*cos(v*PI)+u*.020),.673+.2*v,-.4-.029*v+d];
   F.grid(weave,4,9,(u,v)=>blade(u,v,.002*sin(PI*u)));
   trace(F,disc,t=>blade(1,t,.001),11,.002);
   F.pipe(white,[blade(.29,.893,.003),blade(.76,.893,.003)],.00095,4);
   if(s>0)F.pipe(white,[blade(.52,.872,.003),blade(.52,.916,.003)],.00095,4)
 }
 // Passenger telemetry strip and an angled portrait console. The suspended
 // bridge below the tablet has an open, tapering return, not a solid box.
 const ps=(x,y,d)=>[.342+x,.74+y,-.478+.097*x-.17*y+d];
 const rhs=(k,d)=>bevel(.199*k,.037*k,.021*k).map(([u,v])=>ps(u,v,d));
 layers(D,black,[rhs(1.06,-.026),rhs(1.023,.001),rhs(1,.006)]);
 F.pipe(disc,closed(rhs(1,.007)),.0023);
 const centre=(x,y,d)=>[x-.01-.03*y,.628+y,-.404-.697*y+d-.111*x];
 const rect=(k,d)=>bevel(.094*k,.115*k,.012*k).map(([u,v])=>centre(u,v,d));
 layers(D,weave,[rect(1.13,-.08),rect(1.112,-.02),rect(1.054,.005)]);
 layers(D,jet,[rect(1.005,.005),rect(.978,.009)]);
 F.pipe(disc,closed(rect(.983,.010)),.0017);
 F.pipe(titan,closed(rect(1.064,.004)),.0022);
 const bridge=[[.13,.544],[.067,.553],[-.13,.565],[-.275,.561],[-.349,.53],[-.546,.42],[-.519,.391],[-.318,.393],[-.111,.412],[.084,.426]];
 const inner=[ [.056,.502],[.022,.512],[-.128,.528],[-.254,.526],[-.305,.507],[-.443,.43],[-.422,.421],[-.301,.426],[-.118,.444],[.035,.454]];
 for(const s of both){
   const strip=(rows,x)=>rows.map(([z,y])=>[s*x,y,z]);
   D.rows(gold,[closed(strip(bridge,.102)),closed(strip(bridge,.116)),closed(strip(inner,.116))]);
   D.rows(black,[closed(strip(inner,.116)),closed(strip(inner,.066))]);
   F.pipe(thread,closed(strip(inner,.117)),.002);
   F.pipe(ochre,closed(strip(bridge,.117)),.0021);
   F.pipe(leather,[[s*.106,.548,.36],[s*.106,.555,.13],[s*.106,.561,-.143],[s*.106,.561,-.278]],.008,6);
   F.pipe(thread,[[s*.104,.556,.36],[s*.104,.563,.13],[s*.104,.569,-.143],[s*.104,.569,-.278]],.0012)
 }
 D.rows(weave,both.map(s=>bridge.slice(0,6).map(([z,y])=>[s*.104,y,z])));
 D.box(leather,0,.414,.278,.222,.251,.425);
 D.orb(suede,0,.538,.282,.112,.027,.209,16);
 F.box(black,0,.566,-.174,.144,.011,.185);
 F.box(disc,0,.575,-.151,.068,.01,.085);F.orb(red,0,.581,-.152,.022,.006,.024,13);
 for(const s of both){
   F.panel(red,[[s*.027,.574,-.18],[s*.022,.623,-.183],[s*.021,.617,-.14],[s*.028,.588,-.12]]);
   for(let j=0;j<4;j++)F.box(disc,s*.058,.577,-.239+.042*j,.022,.01,.029)
 }
 F.panel(red,[[-.022,.623,-.183],[.022,.623,-.183],[.021,.617,-.14],[-.021,.617,-.14]]);
 F.pipe(signal,[[-.021,.618,-.14],[.021,.618,-.14]],.0018);
 // Knurled selector with a silver chamfer, detents and a lit index.
 const select=(r,y)=>a(25,t=>[r*sin(TAU*t),y,-.039+r*cos(TAU*t)]).slice(0,-1);
 layers(F,jet,[select(.032,.552),select(.032,.566),select(.029,.57)]);
 layers(F,dark,[select(.023,.569),select(.023,.582),select(.019,.585)]);
 F.pipe(titan,closed(select(.020,.584)),.0016,5);
 for(let i=0;i<24;i++){
   const pt=y=>[.0231*sin(TAU*i/24),y,-.039+.0231*cos(TAU*i/24)];
   F.pipe(disc,[pt(.571),pt(.582)],.00118,4)
 }
 for(let i=-2;i<=2;i++){
   const tick=r=>[r*sin(i*.55),.5702,-.039-r*cos(i*.55)];
   F.pipe(i?steel:signal,[tick(.027),tick(.032)],.0011,4)
 }
 F.pipe(white,[[0,.586,-.048],[0,.586,-.056]],.0013,4);
 for(const side of both)for(let j=0;j<4;j++)F.pipe(white,[[side*.055,.583,-.239+.042*j],[side*.062,.583,-.239+.042*j]],.00081,4);
 for(const [offset,w,h] of [[-.165,.038,.086],[-.037,.055,.045],[.104,.036,.079]]){
   F.box(titan,x0+offset,.399,-.577,w*2,h*2,.011);
   for(let i=-3;i<=3;i++)F.box(black,x0+offset,.399+i*h*.25,-.568,w*1.65,.006,.009)
 }

 // Carbon rim, perforated tactile insets, aluminium paddle armature,
 // faceted horn pad and red mode dial. Matches the driver's grip trajectory.
 const rim=(t,r=0,d=0)=>[(.181+r)*cos(TAU*t),max(-.154-r,(.181+r)*sin(TAU*t)),d];
 trace(S,weave,t=>rim(t),97,.0202,12);
 trace(K,thread,t=>rim(t,-.0134,.0152),97,.00108,4);
 trace(K,red,t=>rim(.244+.012*t),5,.0215,10);
 for(const s of both){
   const arc=t=>(s<0?.5:0)+(t-.5)*.277;
   trace(S,leather,t=>rim(arc(t)),29,.021,11);
   for(let j=0;j<28;j++)K.pipe(thread,[[.02,-.013,.0168],[.64,-.0158,.0148]].map(([q,b,d])=>rim(arc((j+q)/28),b,d)),.00085,4);
   const branch=[[.052,-.045,.008],[.043,-.061,.007],[.079,-.129,.003],[.123,-.13,0],[.114,-.109,.003],[.085,-.076,.01],[.072,-.048,.012]];
   const spoke=[[.04,.046,.004],[.067,.055,.004],[.148,.051,-.005],[.179,.064,-.002],[.181,-.009,-.004],[.141,-.025,.006],[.043,-.043,.011]];
   for(const path of [branch,spoke]){
     const row=(width,offset)=>path.map(([x,y,z])=>[s*x,y*width,z+offset]);
     layers(S,weave,[row(.95,-.013),row(1,0),row(.93,.011)]);
     K.pipe(disc,closed(row(.93,.012)),.0016,5)
   }
   const pad=(u,v,d)=>[s*(.111+u),.008+v,.027+d-.1*u];
   const buttons=(k,d)=>bevel(.043*k,.024*k,.007).map(([u,v])=>pad(u,v,d));
   layers(K,jet,[buttons(1.08,-.012),buttons(1,0)]);
   K.pipe(disc,closed(buttons(1,.0006)),.0012);
   for(let j=-1;j<=1;j++){
     K.pipe(edge,closed(bevel(.011,.006,.003).map(([u,v])=>pad(u+j*.024,v+.009,.001))),.0008,4);
     K.pipe(white,[pad(j*.024-.003,.009,.0013),pad(j*.024+.003,.009,.0013)],.00085,4);
     if(j===-1)K.pipe(white,[pad(j*.024,.006,.0013),pad(j*.024,.012,.0013)],.00085,4)
   }
   K.orb(disc,...pad(.001,-.009,.001),.011,.008,.006,10);
   for(let j=-2;j<=2;j++)K.pipe(titan,[pad(j*.003,-.006,.007),pad(j*.003,-.014,.007)],.0006,4);
   const dial=(t,r=.011,d=.01)=>pad(-.022+r*cos(TAU*t),.033+r*sin(TAU*t),d);
   layers(K,s===-1?red:disc,[a(18,t=>dial(t,.013,-.007)),a(18,t=>dial(t,.013,.006)),a(18,t=>dial(t,.010,.012))]);
   K.panel(jet,a(14,t=>dial(t,.007,.0125)));K.pipe(white,[dial(.25,.006,.013),dial(.25,.002,.013)],.0013,5);
   for(let j=0;j<12;j++)K.pipe(s===-1?signal:titan,[dial(j/12,.0131,.005),dial(j/12,.0131,-.003)],.00054,4)
 }
 const crest=(w,h,z)=>[[-.9,.75],[-.62,.98],[.62,.98],[.9,.75],[1,.38],[.85,-.48],[.58,-.927],[.18,-1],[-.18,-1],[-.58,-.927],[-.85,-.48],[-1,.38]].map(([x,y])=>[w*x,h*y-.003,z]);
 layers(S,black,[crest(.066,.052,-.024),crest(.079,.070,.013),crest(.077,.069,.031)]);
 layers(S,leather,[crest(.074,.065,.032),crest(.062,.058,.044),crest(.049,.052,.046)]);
 K.pipe(black,closed(crest(.053,.055,.046)),.00195,5);
 K.pipe(edge,closed(crest(.051,.052,.0465)),.00073,4);
 badge(K,(x,y,d)=>[x,y+.005,.047+d],.019);
 for(let j=-1;j<=1;j++)K.box([dye(0x158769),white,signal][1+j],j*.012,-.138,.012,.011,.003,.003);
 flush(D);flush(F);flush(S);flush(K);

 // One locally drawn atlas serves all three instruments. White/red arc and
 // gear are referenced to the actual powertrain rather than simulated motion.
 const atlas=bitmap(1024,512),ctx=atlas.getContext('2d'),lcd=mapped(atlas,true,'telemetry');
 lcd.map.generateMipmaps=false;lcd.map.minFilter=T.LinearFilter;lcd.map.anisotropy=1;
 surface(close,lcd,(u,v)=>display((u-.5)*.344,(v-.5)*.118,.004),[1/1024,1/512,766/1024,262/512]);
 surface(close,lcd,(u,v)=>centre((u-.5)*.17,(v-.5)*.206,.012),[774/1024,4/512,246/1024,398/512]);
 surface(close,lcd,(u,v)=>ps((u-.5)*.359,(v-.5)*.053,.007),[2/1024,282/512,760/1024,119/512]);
 const whiteLCD='#edf4fa',ice='#96d7e7',slate='#8499a5',lime='#ffd24f',flare='#ff3747',inkLCD='#0b0f18';
 function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function text(t,x,y,sz,color=whiteLCD,align='center',f='700'){
   ctx.font=f+' '+sz+'px Arial,sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,x,y)
 }
 function line(p,color,width=2){
   ctx.beginPath();for(const [x,y] of p)ctx.lineTo(x,y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 function arc(x,y,r,start,end,color,w=2){
   ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
 }
 const engine=G.WBDrive?.profiles?.rev,limit=engine?.redline||9000,maxTick=Math.ceil(limit/1000);
 const sweep=r=>PI*(.79+1.42*r),point=(r,d)=>[384+cos(sweep(r))*d,143+sin(sweep(r))*d];
 const fixed=bitmap(1024,512);
 function layout(){
   box(0,0,1024,512,inkLCD);
   const grad=ctx.createLinearGradient(0,0,0,256);
   grad.addColorStop(0,'#19222d');grad.addColorStop(.5,'#070a0e');grad.addColorStop(1,'#111824');
   ctx.fillStyle=grad;ctx.fillRect(0,0,768,264);
   for(let i=0;i<2;i++){
     const px=i?560:34;
     for(let j=0;j<12;j++)for(let k=0;k<12;k++){
       const x=px+j*14+7*(k%2),y=34+k*16;
       line(a(7,t=>[x+7*cos(TAU*t),y+8*sin(TAU*t)]),'#182028',1)
     }
   }
   for(const s of both){
     line([[384+s*165,9],[384+s*111,64],[384+s*137,105],[384+s*137,171],[384+s*112,209],[384+s*154,251]],ice,3);
     line([[384+s*167,11],[384+s*335,11],[384+s*364,42]],'#576a78',2)
   }
   arc(384,143,124,sweep(0),sweep(1),slate,2);arc(384,143,109,sweep(0),sweep(.815),'#355065',13);
   arc(384,143,109,sweep(.815),sweep(1),'#74242e',13);
   for(let j=0;j<=maxTick*5;j++){
     const f=j/(maxTick*5),major=j%5===0,col=f>.8?flare:whiteLCD;
     line([point(f,120),point(f,major?104:113)],col,major?3:1);
     if(major)text(j/5,...point(f,89),18,col)
   }
   text('KM/H',384,175,15,slate);text('× 1000',384,57,10,slate);
   text('GEAR',147,44,16,slate);text('G FORCE',632,41,17,slate);
   for(const r of [24,48,65])arc(632,131,r,0,TAU,'#354352',1.6);
   line([[554,131],[710,131]],slate,1);line([[632,66],[632,196]],slate,1);
   text('V12',897,43,38,whiteLCD,'center','italic 800');
   text('T E L E M E T R Y',897,78,13,slate);line([[795,98],[997,98]],'#333b4c');
   text('REV',90,339,56,whiteLCD,'center','italic 800');
   for(const x of [172,405,605])line([[x+10,307],[x-10,380]],slate,2);
   text('RPM',277,370,17,slate);text('KM/H',499,370,17,slate);text('GEAR',686,370,17,slate);
   for(const [label,y] of [['THROTTLE',127],['BRAKE',193],['LATERAL G',261],['RPM',328]])text(label,796,y,15,slate,'left');
   fixed.getContext('2d').drawImage(atlas,0,0)
 }
 layout();
 let prev='',wait=0,wasOn=false;
 function updateInstruments(a,on,dt){
   if(!on&&prev){wasOn=false;wait=0;return}
   wait-=dt;if(wait>1e-6&&wasOn)return;
   const rpm=round(max(0,a.rpm||engine?.idleRPM||950)/10)*10,speed=round(abs(a.speed||0)*3.6),gear=a.gear<0?'R':String(a.gear||1),
     brake=round(100*sat(a.brake||0)),gas=round(100*sat(a.throttle||0)),lat=round(100*(a.lateralG||0)),ax=round((a.accel||0)*10),
     flag=brake>4?'BRAKE':abs(a.slip||0)>.17?'SLIP':'',key=[rpm,speed,gear,brake,gas,lat,ax,flag].join('.');
   wasOn=on;wait=.05;
   if(prev===key)return;prev=key;
   ctx.drawImage(fixed,0,0);
   const high=rpm/limit>.91,tone=high?flare:lime,t=sat(rpm/(1000*maxTick));
   arc(384,143,109,sweep(0),sweep(t),tone,8);line([point(t,77),point(t,127)],whiteLCD,3);
   text(speed,384,133,67,whiteLCD,'center','italic 800');text(gear,147,96,67,tone);
   text(flag||'CORSA',384,216,21,flag?flare:whiteLCD,'center','italic 700');
   for(const [label,value,y,col] of [['GAS',gas,145,ice],['BRK',brake,180,flare]]){
     text(label,44,y,14,slate,'left');box(86,y-5,124,9,'#2d4050');box(86,y-5,1.24*value,9,col)
   }
   text(rpm+' RPM',130,223,19,whiteLCD);
   const gx=-lat*.01,gy=ax*.01,f=61/max(1.6,Math.hypot(gx,gy));
   arc(632+gx*f,131+gy*f,5,0,TAU,lime,5);text((lat*.01).toFixed(2)+' G',632,223,20,whiteLCD);
   text(rpm,277,331,51,ice);text(speed,499,331,51);text(gear,686,331,51,tone);
   for(const [val,ratio,y,col] of [[gas+'%',gas/100,127,ice],[brake+'%',brake/100,193,flare],[(lat*.01).toFixed(2),sat(abs(lat)/160),261,whiteLCD],[rpm,t,328,tone]]){
     text(val,994,y,24,col,'right');box(796,y+18,198,7,'#273748');box(796,y+18,198*ratio,7,col)
   }
   lcd.map.needsUpdate=true
 }
 return (actor={},driving=false,dt=0,steer=0)=>{
   wheel.rotation.z=5.17*steer;updateInstruments(actor,driving,dt)
 }
}
G.WBRevInterior=Object.freeze({build});
})(window);
