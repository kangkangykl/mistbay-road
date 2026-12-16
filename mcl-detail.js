/* Mistbay original coachwork • MCL 765 longtail / lightweight 10-spoke kit.
 * Local axle X points outward with p(x,r,turns) handling symmetry. The wheel
 * studs, ceramic ring and tread share the spinning group; the blue monobloc
 * and retaining clips are attached to the non-spinning steering knuckle.
 * Procedural geometry. No OEM graphics, external textures or downloads.
 */
(function(G){
'use strict';
const TAU=2*Math.PI,{sin,cos,sqrt,max,min,pow}=Math,mix=(a,b,t)=>a+(b-a)*t;
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i)),sides=[-1,1];
const closed=a=>a.concat([a[0]]);
let lettering;
function wallInk(T){
 if(lettering)return lettering;
 const c=document.createElement('canvas');c.width=1024;c.height=512;
 const k=c.getContext('2d');
 for(let i=0;i<2;i++){
  k.save();k.translate(i*512+256,256);
  k.fillStyle='#777';k.fillRect(-256,-256,512,512);
  const w=(rr,n,color)=>{
   k.strokeStyle=color;k.lineWidth=n;k.beginPath();k.arc(0,0,rr,0,TAU);k.stroke();
  };
  for(const [s,n,color] of [[234,1.9,'#5d5d5d'],[231,1.1,'#969696'],[211,1,'#4a4a4a'],[192,1.3,'#666'],[185,1,'#969696']])w(s,n,color);
  for(let j=0;j<152;j++){
    k.save();k.rotate(j*TAU/152);k.fillStyle=j%13===0?'#9f9f9f':'#878787';
    k.fillRect(-.5,-232,1,j%13===0?6:2.5);k.restore();
  }
  const label=(text,center,size,spacing,radius)=>{
   k.save();k.rotate(center-(text.length-1)*spacing*.5);k.textAlign='center';
   k.font='italic bold '+size+'px Arial';
   for(const ch of text){
     k.fillStyle='#545454';k.fillText(ch,.65,-radius+.5);
     k.fillStyle='#b0b0b0';k.fillText(ch,0,-radius);
     k.rotate(spacing);
   }
   k.restore();
  };
  label('MISTBAY  //  TRACK',-.60,16,.054,208);
  label(i===0?'245 / 35 ZR19':'305 / 30 ZR20',1.41,15,.053,207);
  label('MCL 765',-2.15,13,.064,207);
  label('RADIAL',2.8,10,.043,211);
  for(let j=0;j<12;j++){
    k.save();k.rotate(.42+j*.021);k.transform(1,0,-.23,1,-53,0);k.fillStyle='#868686';
    k.fillRect(-.5,-228,1.1,18);k.restore();
  }
  k.restore()
 }
 lettering=new T.CanvasTexture(c);lettering.anisotropy=4;return lettering;
}
function surface(T,tyre,rotor,lite){
 if(tyre.userData.mclForged)return;
 tyre.userData.mclForged=true;
 tyre.color.setHex(0x101217);tyre.roughness=.809;tyre.envMapIntensity=.11;tyre.metalness=0;
 rotor.color.setHex(0x3e4145);rotor.roughness=.60;rotor.envMapIntensity=.16;rotor.metalness=.18;
 if(lite||typeof document==='undefined')return;
 tyre.customProgramCacheKey=()=> 'mcl-track-mould-v2';
 tyre.onBeforeCompile=sh=>{
   sh.uniforms.mclMould={value:wallInk(T)};
   sh.vertexShader='varying vec3 vMcTire;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMcTire=position;');
   sh.fragmentShader='uniform sampler2D mclMould; varying vec3 vMcTire;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float off=abs(vMcTire.x), rr=length(vMcTire.yz);
   vec2 uvM=.5+vec2(-sign(vMcTire.x)*vMcTire.z,vMcTire.y)/.698;
   uvM.x=uvM.x*.5+.5*step(.13,off);
   float mould=texture2D(mclMould,uvM).r;
   float shoulder=smoothstep(.063,.115,off);
   float phase=58.0*atan(vMcTire.z,vMcTire.y)/6.2831853+
       13.*off+32.*off*off+sign(vMcTire.x)*.31;
   float aa=clamp(fwidth(phase),.009,.77);
   float width=.079+.06*shoulder;
   float cut=1.-smoothstep(width-.63*aa,width+.63*aa,abs(fract(phase+.5)-.5));
   float fades=1.-smoothstep(.17,.67,aa);
   float groove=(1.-smoothstep(.339,.346,rr))*smoothstep(.319,.342,rr);
   float tread=smoothstep(.321,.346,rr);
   float wall=mix(.59,1.18,smoothstep(.17,.78,mould));
   float noiseM=1.-fades*cut*(.16+.247*shoulder)*smoothstep(.041,.083,off);
   diffuseColor.rgb*=mix(wall,noiseM,tread)*(1.-.32*groove);
   roughnessFactor=mix(.831-.157*(mould-.41),.813+.11*cut*fades,tread);
   `);
 };
 rotor.customProgramCacheKey=()=> 'mcl-ccm-face-v1';
 rotor.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec2 vCcm;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCcm=position.yz;');
    sh.fragmentShader='varying vec2 vCcm;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float ccRadius=length(vCcm), ccAA=fwidth(ccRadius);
    vec2 jc=floor(vCcm*1480.);
    float grain=fract(sin(dot(jc,vec2(127.1,311.7)))*43758.5453)-.5;
    float maskCcm=1.-smoothstep(.00034,.00143,length(fwidth(vCcm)));
    float ccCut=.053*sin(ccRadius*1468.)*(1.-smoothstep(.0011,.0032,ccAA));
    diffuseColor.rgb*=.909+ccCut+.176*maskCcm*grain;
    roughnessFactor+=ccCut+.19*maskCcm*grain;
    `).replace("#include <output_fragment>","outgoingLight *= .667+.092*(1.-smoothstep(.135,.214,ccRadius));\n#include <output_fragment>");
 }
}
// A proper pass-through hole pattern, not dark circles on a flat disc.
// The negative inner contour is left open around the floating centre bell.
function brakeDisc({W,T,p,radius,rotor,ink,lathe,lite}){
 const out=lite?22:60,inside=.105,th=.023,back=-.099;
 if(lite){
   lathe(rotor,[[back,radius],[back+th*.28,radius],[back+th,radius],[back+th,inside]],out);
   return;
 }
 const hi=(r,n,cy=0,cz=0)=>Array.from({length:n},(_,i)=>new T.Vector2(cy+r*cos(i*TAU/n),cz+r*sin(i*TAU/n)));
 const outer=hi(radius,out),loops=[hi(inside,50)];
 for(let j=0;j<15;j++)for(let k=0;k<4;k++){
    const u=TAU*(j+.18*k+.026*sin(j*1.9))/15,r=radius-.012-k*.0204;
    loops.push(hi(.00265-(k%2)*.00038,7,r*cos(u),r*sin(u)));
 }
 const frontX=back+th,verts=[...outer,...loops.flat()];
 const tr=T.ShapeUtils.triangulateShape(outer,loops);
 for(const idx of tr) {
   const at=(x,i)=>{const {x:y,y:z}=verts[i];return [p(x,0,0)[0],y,z]};
   W.panel(rotor,idx.map(i=>at(frontX,i)));
   W.panel(rotor,idx.slice().reverse().map(i=>at(back,i)));
 }
 for(const l of loops){
   const a=closed(l);
   W.rows(ink,[a.map(v=>[p(frontX,0,0)[0],v.x,v.y]),a.map(v=>[p(back,0,0)[0],v.x,v.y])]);
 }
 lathe(rotor,[[back,radius],[back+.003,radius+.0013],[frontX-.003,radius+.0013],[frontX,radius]],out);
 // Internal ventilation groove and 36 small radial bridges near its rim.
 lathe(ink,[[back+.007,radius+.0014],[frontX-.007,radius+.0014]],out);
 for(let j=0;j<36;j++){
   const a=j/36,d=.004;
   W.rows(rotor,[[p(back+.007,radius+.0015,a-d),p(back+.007,radius+.0015,a+d)],
                 [p(frontX-.007,radius+.0015,a-d),p(frontX-.007,radius+.0015,a+d)]]);
 }
}

function wheelKit({W,p,w,s,e,lite,alloys,bright,ink,trim,caliper,satin,tyre,rotor,lathe,Batch,knuckle,T}){
 const front=e<0,n=lite?29:60, rim=front?.268:.281,radius=front?.214:.207;
 const wT=front?.122:.145,direction=front?1:-1,maxRot=.349;
 const mount=(d,r,t)=>p(w+d,r,t);
 const revolve=(m,shape,num=n)=>lathe(m,shape.map(([d,r])=>[w+d,r]),num);
 surface(T,tyre,rotor,lite);
 alloys.color.setHex(0x0b0d10);alloys.roughness=.209;alloys.metalness=.66;alloys.envMapIntensity=.74;
 caliper.color.setHex(0x075abc);caliper.roughness=.317;caliper.metalness=.34;caliper.envMapIntensity=.34;
 const shape=lite?[
  [-wT,.239],[-wT,.316],[-wT*.73,.347],[-wT*.51,maxRot],[wT*.61,maxRot],
  [wT*.86,.344],[wT+.001,.323],[wT+.002,.319],[wT-.003,rim]
 ]:[
  [-wT,.242],[-wT,.289],[-wT*.985,.311],[-wT*.938,.327],[-wT*.818,.342],[-wT*.731,.3475],
  [-wT*.652,maxRot],...[-.48,-.18,.19,.49].flatMap(q=>{
   const u=q*wT;return [[u-.005,maxRot],[u-.0035,.345],[u+.0025,.345],[u+.0045,maxRot]]
  }),
  [wT*.63,maxRot],[wT*.73,.3483],[wT*.86,.344],[wT*.95,.337],
  [wT*.983,.331],[wT,.323],[wT+.001,.312],[wT+.001,.301],
  [wT-.001,.290],[wT-.004,rim+.011],[wT-.003,rim+.0006]
 ];
 lathe(tyre,shape,n);
 if(!lite){
  lathe(tyre,[[wT+.00115,.3193],[wT+.002,.3184],[wT+.0014,.3171]],64);
  lathe(tyre,[[wT+.0002,rim+.0167],[wT+.0011,rim+.0156],[wT-.0001,rim+.0135]],64);
 }
 // Wide floating outer lip and dark, scooped barrel. Its optical highlight
 // comes from an actual tiny rounded edge, not a silver ring drawn on top.
 revolve(alloys,lite?[[-.19,rim-.028],[-.012,rim-.019],[.005,rim]]:
  [[-.214,rim-.037],[-.169,rim-.034],[-.072,rim-.031],[-.024,rim-.029],
   [-.014,rim-.024],[-.011,rim-.021],[-.013,rim-.017],[-.002,rim-.016],[.006,rim-.013],
   [.010,rim-.008],[.009,rim-.004],[.005,rim],[.001,rim+.003],[-.003,rim+.001]]);
 revolve(ink,[[-.207,rim-.036],[-.211,rim-.056],[-.213,.038]],lite?20:36);
 if(!lite)revolve(trim,[[.0064,rim-.012],[.0071,rim-.011],[.0064,rim-.010]],64);
 brakeDisc({W,T,p:mount,radius,rotor,ink,lathe:(m,path,num)=>revolve(m,path,num),lite});
 // A slim machined carrier and ten floating-disc rotor fasteners.
 revolve(alloys,lite?[[-.077,.106],[-.054,.077],[-.043,.030],[-.043,.003]]:
   [[-.079,.109],[-.076,.113],[-.074,.107],[-.069,.101],[-.063,.098],[-.062,.092],
    [-.046,.080],[-.045,.043],[-.040,.032]],lite?20:38);
 const hook=(d,y,z)=>[s*(w+d),y,z];
 const disk=(d,y,z,r,n1=8)=>seq(n1+1,t=>hook(d,y+r*cos(t*TAU),z+r*sin(t*TAU)));
 const coin=(K,m,d,y,z,a,ht,n1=8)=>{
   const faces=[disk(d-ht,y,z,a,n1),disk(d-ht*.30,y,z,a,n1),disk(d,y,z,a*.79,n1)];
   K.rows(m,faces);K.panel(m,faces[2].slice(0,-1));
 };
 if(!lite)for(let j=0;j<10;j++){
   const a=(j+.29)*TAU/10,y=.103*cos(a),z=.103*sin(a);
   const tab=([r,t],d)=>hook(d,r*cos(a)-t*sin(a),r*sin(a)+t*cos(a));
   const tag=[[.087,-.008],[.105,-.009],[.117,-.006],[.119,.004],[.112,.010],[.094,.009]];
   W.rows(satin,[closed(tag).map(v=>tab(v,-.077)),closed(tag).map(v=>tab(v,-.071))]);
   W.panel(satin,tag.map(v=>tab(v,-.071)));
   coin(W,ink,-.066,y,z,.0058,.006,8);
   W.panel(alloys,disk(-.065,y,z,.0021,6).slice(0,-1));
 }
 // Bevelled neutral section softens the reflections but preserves the flat
 // web. Two distinct fine arms lead away from each swept lug recess;
 // outer spokes remain ten single blades, unlike the broad Rev forged Y.
 const cut=lite?[[-1,-.014],[-.81,-.003],[.81,-.003],[1,-.014]]:
  [[-1,-.018],[-1,-.010],[-.87,-.004],[-.65,0],[.58,0],[.82,-.003],[1,-.009],[1,-.018]];
 for(let j=0;j<5;j++){
  const u=j/5+.047,C=cos(TAU*u),S=sin(TAU*u);
  const pt=(d,r,h)=>hook(d,r*C-h*S,r*S+h*C);
  const mouth=lite?[[.033,-.005],[.042,-.017],[.067,-.024],[.102,-.010],[.109,0],[.100,.013],[.071,.024],[.041,.017]]:
    [[.030,-.003],[.036,-.012],[.046,-.020],[.062,-.023],[.077,-.022],[.091,-.017],[.103,-.010],[.109,-.005],
     [.113,0],[.109,.006],[.102,.010],[.091,.015],[.075,.021],[.058,.023],[.044,.018],[.034,.010]];
  const nest=(d,k)=>closed(mouth).map(([r,t])=>pt(d,.068+(r-.068)*k,t*k));
  const lip=-.013;
  W.rows(alloys,[nest(-.026,1.15),nest(lip-.008,1.10),nest(lip,1.05),nest(lip+.002,.94),nest(lip-.007,.82),nest(-.028,.79)]);
  W.panel(ink,nest(-.028,.79).slice(0,-1));
  const R=rim-.012;
  for(const h of sides){
    // The roots frame recessed lug bores. The blades straighten at the hub,
    // then converge to a subdued 6-mm tip bevel at the barrel joint.
    const station=[
      [.065,.020,.018,-.011],[.086,.0251,.0135,-.0038],
      [.109,.0366,.0117,.0026],[.133,.0431,.0107,.0039],
      [.162,.0523,.0084,.0040],[.190,.0613,.0061,.0044],
      [R*.801,.0632,.0064,.0050],[R*.885,.0710,.0074,.0042],
      [R*.956,.0762,.0089,.0001]
    ].filter((v,i)=>i!==6||v[0]>.195);
    const rows=(lite?station.filter((_,i)=>[0,2,4,station.length-1].includes(i)):station)
     .map(([r,t,a,d])=>cut.map(([v,f])=>pt(d+f,r,h*t+a*v)));
    W.rows(alloys,rows);
    if(!lite){
      W.band(alloys,rows.map(x=>x[0]),rows.map(x=>x.at(-1)));
      W.panel(alloys,rows[0]);W.panel(alloys,rows.at(-1));
      // A small barrel spur under the spoke, not floating outside the tire.
      const b=station.at(-1),r=b[0],q=h*b[1];
      W.rows(alloys,[[pt(-.004,r,q-.008),pt(-.004,r,q+.008)],
        [pt(-.007,r+.010,q-.010),pt(-.007,r+.010,q+.010)],
        [pt(-.009,r+.012,q-.010),pt(-.009,r+.012,q+.010)]]);
    }
  }
  if(!lite) {
   const y=.061*C,z=.061*S;
   W.rows(satin,[-.029,-.023,-.022].map((d,i)=>disk(d,y,z,[.011,.0082,.0074][i],6)));
   W.panel(ink,disk(-.025,y,z,.0073,6).slice(0,-1));
  }
 }
 // Geometric badge, a brushed trim line and rubber valve hardware.
 revolve(alloys,lite?[[-.017,.051],[.004,.027],[.004,.004]]:
    [[-.021,.052],[-.013,.049],[-.005,.037],[.001,.031],[.005,.029],[.007,.0265],[.007,.022],[.004,.020]],lite?16:32);
 if(!lite){
    const poly=[[0,.016],[.016,.001],[.004,-.004],[-.003,-.014],[-.015,-.015],[-.008,-.002]];
    W.panel(ink,disk(.006,0,0,.021,24).slice(0,-1));
    W.panel(satin,poly.map(([z,y])=>hook(.008,s*y,z)));
    const u=.406,y=(rim-.018)*cos(u*TAU),z=(rim-.018)*sin(u*TAU);
    coin(W,ink,-.006,y,z,.0074,.010,8);
    coin(W,satin,-.002,y,z,.0035,.006,6);
    const n=(d,r,t)=>mount(d,r,.576+t);
    for(let j=0;j<3;j++){
     const v=j*.009;
     W.panel(satin,[n(.0027,rim-.014,v),n(.0027,rim-.010,v+.0012),n(.0027,rim-.010,v+.0050),n(.0027,rim-.014,v+.0038)]);
    }
 }
 // The rear caliper is on the front of the rear axle; the front caliper is
 // on the rear. Turn with the pivot, never rotate round the rolling axle.
 const K=new Batch(knuckle),span=front?.109:.091;
 const jaw=(d,r,t)=>hook(d,t,r*direction);
 const casting=seq(lite?8:19,t=>{
   const h=(2*t-1)*span,k=pow(sin(t*Math.PI),.59),bow=sqrt(max(.00001,radius*radius-h*h));
   const low=bow-.041-.024*k,top=min(bow+.011+.004*k,radius+.007);
   // The monobloc wraps around the actual disc lip; its throat does not
   // fill the rotor volume. Leave 4.7 mm radial and 4–5 mm axial clearance.
   const throat=sqrt(max(.00001,(radius+.0059)**2-h*h));
   const D=lite? [[-.112,low],[-.105,low],[-.105,throat],[-.071,throat],
     [-.071,low],[-.039,low],[-.039,top],[-.118,top]]:
     [[-.123,low+.004],[-.105,low],[-.104,throat-.003],[-.103,throat],
      [-.073,throat],[-.071,throat-.004],[-.070,low],[-.050,low-.001],
      [-.037,low+.007],[-.033,low+.012],[-.036,top-.016],[-.044,top-.002],
      [-.074,top+.002],[-.105,top-.0003],[-.123,top-.004]];
   return closed(D).map(([d,r])=>jaw(d,r,h));
 });
 K.rows(caliper,casting);
 // Ear-clip the two concave ends of the U. A triangle fan would have
 // covered the disc slot and quietly reintroduced internal interference.
 for(const profile of [casting[0],casting.at(-1)]){
   const vertices=profile.slice(0,-1),outline=vertices.map(([x,_,z])=>new T.Vector2(x,z));
   for(const ids of T.ShapeUtils.triangulateShape(outline,[]))K.panel(caliper,ids.map(i=>vertices[i]));
 }
 if(!lite){
   const ridge=radius-.029,profile=[[-.010,-.073],[.012,-.071],[.020,-.058],[.019,-.043],
     [.023,-.031],[.022,.042],[.014,.071],[-.013,.075],[-.026,.056],
     [-.029,.024],[-.028,-.033],[-.021,-.061]];
   const panel=(d,k)=>closed(profile).map(([r,t])=>jaw(d,ridge+r*k,t*k));
   K.rows(caliper,[panel(-.041,1.07),panel(-.032,1.03),panel(-.029,1),panel(-.028,.94)]);
   K.panel(caliper,panel(-.028,.94).slice(0,-1));
   for(const side of sides){
     const z=direction*(ridge+.005), y=side*(span-.017);
     const slot=[[y-.007,z-.015],[y+.007,z-.013],[y+.006,z+.007],[y-.006,z+.006]];
     K.panel(ink,slot.map(([a,b])=>hook(-.030,a,b)));
     const q=side*(span-.006);
     coin(K,ink,-.029,q,z,.0088,.013,9);coin(K,satin,-.0281,q,z,.004,.003,7);
     const pad=seq(4,t=>{
       const h=side*mix(.041,.080,t), r=radius-.031-h*h*.9;
       return [jaw(-.026,r-.006,h),jaw(-.026,r+.009,h-side*.004)];
     });
     K.rows(trim,pad);
   }
   const mark=(u,v)=>jaw(-.0271,ridge+.002+(v-.5)*.023*direction,(u-.5)*.069*s);
   // Small original engraved LT mark. Not a reproduction of trade dress text.
   for(const [a,b,c,d] of [[.031,.12,.083,.91],[.060,.12,.37,.19],[.47,.84,.84,.91],[.631,.13,.681,.880],[.91,.53,.968,.70]]){
     K.panel(bright,[mark(a,b),mark(c,b),mark(c,d),mark(a,d)]);
   }
 }
 knuckle.userData.mclBrakeNonRotating=true;
 K.flush(false,false);
}
G.WBMclDetail={wheelKit};
})(window);
