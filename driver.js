/* MISTBAY • CLUB 07 • human-scale cockpit rig
   Original three-dimensional assets, metres / Y up / forward -Z.
   No external textures. All decorative panels batch by reflectance, not by detail.
*/
(function(G){
'use strict';
const T=G.THREE, PI=Math.PI, TAU=2*PI, {sin,cos,abs,sqrt,max,min,pow}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z), clamp=(x,a,b)=>min(b,max(a,x)),
 arr=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i)), signed=(x,p)=>Math.sign(x)*pow(abs(x),p);
function group(parent,name){const g=new T.Group();parent.add(g);g.name=name;return g}
function create({shell,cockpit,model,board,wheel,Batch,finish,cap}){
 if(!shell||!wheel||!board||!Batch)return null;
 const mcl=model==='mcl',rev=model==='rev',ev=model==='ev',rs=model==='rs'||model==='gt9',c2=model==='c2',t4=model==='t4',gt9=model==='gt9', x0=cockpit.x, y0=cockpit.y, both=[-1,1];
 const body=group(shell,'07 | competition cell'),pilot=group(body,'07 | pilot'),head=group(body,'07 | helmet');
 const matte=finish(0xffffff,.015,.92,{vertexColors:true,envMapIntensity:.49}),
       leather=finish(0xffffff,.10,.47,{vertexColors:true,envMapIntensity:.53}),
       coat=finish(0xffffff,.36,.245,{vertexColors:true,envMapIntensity:1.18}),
       visor=finish(0xffffff,.78,.13,{vertexColors:true,envMapIntensity:1.08});
 matte.name='07 | Nomex weave';leather.name='07 | hide';coat.name='07 | lacquer';visor.name='07 | dichroic visor';
 // Herringbone warp in object coordinates. Fine stitches fade away before aliasing.
 matte.extensions={derivatives:true};
 matte.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 vPilot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPilot=position;');
   s.fragmentShader='varying vec3 vPilot;\n'+s.fragmentShader.replace('#include <color_fragment>',[
     '#include <color_fragment>',
     'vec3 py=vPilot*345.;float sl=length(fwidth(py));',
     'float wt=1.-smoothstep(.44,1.20,sl);',
     'vec2 stitch=vec2(dot(py,vec3(.40,.52,.76)),dot(py,vec3(-.42,.71,-.43)));',
     'float tw=sin(6.283*stitch.x)*sin(6.283*stitch.y);',
     'float rib=sin(2.8*stitch.x+.125*sin(5.4*stitch.y));',
     'float wrinkle=sin(93.*vPilot.y+3.*sin(44.*vPilot.z+1.9*sin(47.*vPilot.x)));',
     'float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;',
     'diffuseColor.rgb*=.91+.058*wrinkle+wt*(.215*tw+.092*rib)+.102*grain;'
   ].join('\n')).replace('#include <output_fragment>','outgoingLight=reflectedLight.directDiffuse*.57+reflectedLight.indirectDiffuse*.82+totalSpecular*.31;\n#include <output_fragment>');
 };
 const base=mcl?0x2caaf5:rev?0xffba12:c2?0xc95d48:t4?0xb78443:gt9?0x718edc:ev?0xffb721:rs?0x2ec6b0:0xf04429, light=mcl?0xc8ebfe:rev?0xffe597:c2?0xfdbdae:t4?0xffdaa5:gt9?0xb3c8ff:ev?0xffec9c:rs?0x9bfaeb:0xffb081;
 const sw=(value,layer=matte)=>({rgb:new T.Color(value),layer});
 const jet=sw(0x10141a), navy=sw(0x1b2430), blue=sw(0x27394a),smoke=sw(0x4d6471),white=sw(0xc5c7b8),
     seam=sw(0x9ca8a6), stripe=sw(base), bright=sw(light), graphite=sw(0x101923,leather),
     rubber=sw(0x060a10,leather), ash=sw(0x45525c,leather), enamel=sw(0xe9eedf,coat),
     lacquer=sw(base,coat), edge=sw(0x131f31,coat), bolts=sw(0xbbc2c4,coat), gold=sw(0xe8ae56,coat);
 // The palettes have dozens of colours; each rigid link still costs just one draw per finish.
 function flush(B){
   const maps=new Map();
   for(const [k,buf] of B.sets){
     const m=k.layer;
     if(!maps.has(m))maps.set(m,{p:[],i:[],c:[]});
     const b=maps.get(m),start=b.p.length/3,c=k.rgb;
     for(let j=0;j<buf.p.length;j+=3){b.p.push(buf.p[j],buf.p[j+1],buf.p[j+2]);const v=k.stops?k.stops[Math.floor(j/(3*49))]:c;b.c.push(v.r,v.g,v.b)}
     for(const id of buf.i)b.i.push(start+id)
   }
   for(const [m,b] of maps){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
     g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
     g.setIndex(b.i);g.computeVertexNormals();g.computeBoundingSphere();
     const obj=new T.Mesh(g,m);obj.name=m.name;obj.castShadow=false;obj.receiveShadow=false;
     B.parent.add(obj)
   }
   B.sets.clear()
 }
 function loft(B,m,levels,n=20,p=.78){
   B.rows(m,levels.map(([x,y,z,w,d])=>arr(n+1,t=>[x+w*signed(sin(TAU*t),p),y,z-d*signed(cos(TAU*t),p)])))
 }
 function trace(B,m,fn,n,r,segments=5){B.pipe(m,arr(n,fn),r,segments)}
 function bars(B,m,origin,right,up,S=1){
   // Slanted split chevron, a proprietary twin-sail team badge.
   const point=(x,y)=>origin.map((v,i)=>v+(x*right[i]+y*up[i])*S);
   for(const k of [-1,1])B.panel(m,[[k*.12,-.64],[k*.79,.61],[k*1.20,.61],[k*.54,-.64]].map(([x,y])=>point(x,y)));
   B.panel(m,[point(-.18,.20),point(.18,.20),point(0,-.16)])
 }
 // Carbon shells, scalloped bolsters, neck support, sill tub and diagonal rear brace.
 if(!rev&&!mcl){
   const seatHide=c2?sw(0x7a2c24,leather):t4?sw(0x69402c,leather):graphite,seatCloth=c2?sw(0xa03c31,matte):t4?sw(0x83543e,matte):navy;
   const B=new Batch(body),rear=t4?1.239:rs?.71:.87,barY=rs?1.096:1.175;
   B.box(jet,0,.261,.04,t4?1.248:1.46,.104,2.14);
   B.box(jet,0,.52,rear+.076,t4?1.237:1.52,.567,.142);
   B.box(navy,0,.762,(rear+1.36)*.5,1.56,.082,1.40-rear);
   B.box(graphite,0,.461,-.08,.155,.256,1.15);
   for(const s of both){
     const x=s*abs(x0),rside=s<0;
     B.box(blue,s*.70,.629,.59,.084,.295,t4?.656:.698);
     if(t4){
       // Matching low rear seats just below the descending hatch glass. The two
       // separate headrests keep a sight line to the driver through the rear view.
       const bx=s*.335;
       const rearPad=[[bx,.414,1.017,.292,.125],[bx,.593,1.056,.293,.123],[bx,.743,1.107,.279,.115],[bx,.831,1.173,.274,.104],[bx,.870,1.186,.251,.079],[bx,.882,1.187,.225,.042],[bx,.891,1.189,.015,.016]];
       loft(B,seatHide,rearPad,18,.53);
       B.orb(seatCloth,bx,.435,.848,.265,.059,.223,14);
       for(const h of both){
         const wing=rearPad.slice(0,5).map(([xx,y,z,w,d])=>[xx+h*w*.87,y,z-d]);
         B.pipe(seatCloth,wing,.037,8);
         B.pipe(ash,[[bx+h*.073,.862,1.18],[bx+h*.073,.942,1.18]],.007,6);
       }
       const headPad=[[bx,.893,1.178,.087,.041],[bx,.901,1.178,.118,.051],[bx,.947,1.188,.123,.058],[bx,1.014,1.208,.120,.056],[bx,1.043,1.215,.090,.045],[bx,1.051,1.214,.002,.004]];
       loft(B,seatHide,headPad,18,.58);
       trace(B,stripe,t=>[bx+.111*signed(cos(TAU*t),.60),.972+.065*signed(sin(TAU*t),.60),1.152+.021*sin(TAU*t)],24,.0017);
       B.pipe(navy,[[s*.669,.906,1.226],[s*.58,.833,1.055],[s*.498,.666,.972],[s*.302,.48,.887]],.016,7);
       if(s===1){B.box(seatHide,0,.598,1.037,.227,.429,.182);B.box(seatCloth,0,.643,.905,.217,.079,.318)}
     }
     if(!c2&&!t4)B.pipe(ash,[[s*.571,.34,rear],[s*.58,.884,rear-.084],[s*.53,barY-.052,rear-.117],[s*.417,barY,rear-.13],[0,barY+.008,rear-.136]],.022,10);
     if(!c2&&!t4)B.pipe(ash,[[s*.48,.475,rear-.082],[-s*.466,barY-.061,rear-.073]],.016,8);
     B.orb(seatHide,x,.414,.129,.259,.064,.32,16);
     const seat=[ [x,.40,.262,.224,.086],[x,.5,.278,.236,.099],[x,.67,.35,.198,.101],[x,.808,.39,.232,.092],
       [x,.866,.399,.251,.094],[x,.921,.397,.216,.067],[x,.957,.391,.128,.061],[x,1.056,.391,.121,.060],[x,1.126,.391,.107,.058],[x,1.145,.39,.069,.041],[x,1.15,.39,.001,.001] ];
     loft(B,seatHide,seat,20,.72);
     B.orb(seatCloth,x,1.044,.344,.107,.089,.028,24);
     trace(B,smoke,t=>[x+.104*signed(cos(t*TAU),.76),1.044+.080*signed(sin(t*TAU),.78),.323+.008*abs(sin(t*TAU))],36,.0016);
     for(let j=0;j<32;j++)B.pipe(stripe,[0,.52].map(d=>{const a=TAU*(j+d)/32;return [x+.101*signed(cos(a),.76),1.044+.076*signed(sin(a),.78),.322+.008*abs(sin(a))]}),.0009,4);
     for(const h of both){
       const bolster=seat.slice(0,7).map(([xx,y,z,w,d])=>[xx+h*w*.879,y,z-d]);
       B.pipe(seatCloth,bolster,.043,9);
       B.pipe(smoke,bolster.map(([xx,y,z])=>[xx+h*.026,y,z-.032]),.002,5);
       B.pipe(stripe,bolster.map(([xx,y,z])=>[xx+h*.016,y,z-.041]),.0025,5);
       B.orb(t4?seatCloth:jet,x+h*.077,.883,.283,.043,.025,.025,12)
     }
     if(!rside){
       for(let j=-2;j<=2;j++)B.pipe(blue,[[x+j*.04,.486,.171],[x+j*.04,.799,.267]],.014,5);
       for(let j=-1;j<=1;j++)B.pipe(blue,[[x+j*.046,.5,.18],[x+j*.046,.457,-.117]],.012,5)
     }
   }
   flush(B)
 }
 // Anthropometry: 39 cm across shoulder joints, 26 cm helmet, 55 cm from shoulder to cuff.
 const shoulderY=mcl?.804:rev?.801:ev?.853:rs?.815:.845, shoulderZ=mcl?.166:rev?.162:ev?.157:rs?.147:.17;
 const headY=y0-(mcl?.072:rev?.065:rs?.048:.046), headZ=mcl?.156:rev?.151:rs?.142:ev?.159:.171;
 {
   const B=new Batch(pilot),sk=shoulderY;
   loft(B,navy,[[x0,.394,.163,.116,.084],[x0,.457,.163,.171,.113],[x0,.562,.171,.147,.107],
     [x0,sk-.157,.158,.162,.104],[x0,sk-.076,.156,.193,.115],[x0,sk-.014,.167,.208,.117],
     [x0,sk+.029,.176,.185,.098],[x0,sk+.057,.175,.112,.089],[x0,sk+.073,.184,.086,.075]],26,.88);
   loft(B,jet,[[x0,sk+.034,.184,.094,.09],[x0,sk+.08,.18,.097,.085],[x0,sk+.116,.181,.061,.051]],20);
   loft(B,white,[[x0,sk+.055,.181,.096,.09],[x0,sk+.064,.181,.098,.088]],22);
   for(const s of both){
     B.orb(navy,x0+s*.096,.454,.009,.092,.082,.225,16);
     B.orb(blue,x0+s*.095,.469,-.198,.085,.093,.102,16);
     B.pipe(navy,[[x0+s*.097,.496,-.206],[x0+s*.102,.305,-.565]],.068,8);
     const pad=arr(12,t=>[x0+s*(.167-.113*t),sk+.001-.301*t,.097-.058*sin(PI*t)]);
     B.pipe(blue,pad,.018,6);
     // Contoured shoulder restraint with a double stitch on the curved upper seam.
     const han=[[.070,sk+.054,.256],[.095,sk+.073,.192],[.108,sk+.069,.131],[.125,sk+.054,.087],[.130,sk+.026,.056],[.124,sk+.010,.035]];
     for(const [w,m] of [[.010,graphite],[.008,stripe],[.005,smoke]]){
       const path=han.map(([x,y,z])=>[x0+s*(x+.019+(w<.010?.006:0)),y+(m===stripe?.005:m===smoke?.009:0),z]);
       B.pipe(m,path,m===graphite?w:.0013,6)
     }
     const path=[[.089,sk+.049,.268],[.113,sk+.050,.147],[.116,sk+.046,.097],[.117,sk+.03,.062],[.113,sk-.046,.038],[.089,sk-.188,.032],[.034,.542,.048]];
     const row=(d,z)=>path.map(a=>[x0+s*(a[0]+d),a[1],a[2]+z]);
     B.band(navy,row(-.027,0),row(.027,0));
     B.band(stripe,row(-.021,-.001),row(-.018,-.001));
     B.band(stripe,row(.016,-.001),row(.023,-.001));
     B.pipe(jet,row(-.027,0),.0035);B.pipe(jet,row(.027,0),.0035);
     const xx=x0+s*.106;
     B.box(graphite,xx,sk-.072,.025,.061,.069,.014);
     B.box(ash,xx,sk-.069,.017,.045,.058,.007);
     B.box(jet,xx,sk-.072,.011,.037,.043,.006);
     bars(B,white,[xx,sk-.071,.007],[1,0,0],[0,1,0],.012);
     for(let j=0;j<4;j++)B.pipe(smoke,[[x0+s*.08,sk-.123-j*.011,.035],[x0+s*.053,sk-.13-j*.011,.04]],.001)
   }
   B.pipe(jet,[[x0,.504,.04],[x0,sk-.071,.037],[x0,sk+.02,.048]],.0035);
   B.orb(graphite,x0,.541,.025,.051,.052,.029,14);
   B.orb(stripe,x0,.541,.007,.031,.031,.009,12);
   B.box(white,x0,sk-.057,.034,.10,.045,.004);
   bars(B,navy,[x0,sk-.057,.031],[1,0,0],[0,1,0],.022);
   flush(B)
 }


 // One sRGB insignia atlas for both sides of shell and sleeve. Never downloaded.
 const em=document.createElement('canvas');em.width=512;em.height=384;
 const c=em.getContext('2d');
 c.clearRect(0,0,512,384);c.textAlign='center';
 c.fillStyle='#f4f1e6';c.font='900 63px Arial, sans-serif';c.fillText('M I S T B A Y',256,72,469);
 c.fillStyle='#'+base.toString(16).padStart(6,'0');c.fillRect(29,92,454,10);
 c.fillStyle='#f7f7eb';c.font='italic 900 331px Arial, sans-serif';c.fillText('07',251,353,450);
 const decal=new T.CanvasTexture(em);decal.encoding=T.sRGBEncoding;decal.anisotropy=4;
 const label=finish(0xffffff,.05,.61,{map:decal,envMapIntensity:.4,alphaTest:.38});label.name='07 | crew patch';
 function patch(parent,fn){
   const geom=new T.PlaneGeometry(1,1,20,10);
   const p=geom.attributes.position,uv=geom.attributes.uv;
   for(let i=0;i<p.count;i++)p.setXYZ(i,...fn(uv.getX(i),uv.getY(i)));
   geom.computeVertexNormals();geom.computeBoundingSphere();
   const m=new T.Mesh(geom,label);parent.add(m);m.name='07 | number'
 }
 // Swept chin bar, soft rubber welt, polycarbonate shield, anti-fog rail, anodised clips.
 {
   const B=new Batch(head),P=[
     [-.145,.071,-.162,.028],[-.138,.088,-.164,.071],[-.122,.105,-.161,.092],
     [-.097,.112,-.156,.112],[-.071,.116,-.151,.125],[-.049,.122,-.14,.135],
     [-.016,.126,-.134,.140],[.017,.126,-.132,.140],[.045,.119,-.127,.134],
     [.064,.114,-.122,.129],[.080,.106,-.111,.121],[.098,.094,-.094,.105],
     [.115,.076,-.077,.082],[.130,.054,-.048,.058],[.138,.027,-.026,.032],[.141,.0001,.005,.0051]];
   function hp(a,y,d=0){
     const j=max(1,P.findIndex(row=>row[0]>=y)),l=P[j-1],h=P[j],t=clamp((y-l[0])/(h[0]-l[0]),0,1);
     const w=l[1]+t*(h[1]-l[1]),f=l[2]+t*(h[2]-l[2]),b=l[3]+t*(h[3]-l[3]);
     return [(w+d)*sin(a),y,(f+b)*.5-((b-f)*.5+d)*cos(a)]
   }
   const lats=(m,lo,hi,d=0,n=7)=>B.grid(m,48,n,(u,v)=>hp(TAU*u,lo+(hi-lo)*v,d));
   const belt=(m,a1,a2,y,h,d,n=24)=>B.grid(m,n,2,(u,v)=>hp(a1+(a2-a1)*u,(typeof y==='function'?y(u):y)+h*v,d));
   B.rows(enamel,P.map(([y])=>arr(49,t=>hp(TAU*t,y))));
   B.panel(rubber,arr(48,t=>hp(TAU*t,-.145)));
   lats(rubber,-.145,-.130,.002,3);lats(lacquer,-.129,-.123,.002,2);
   lats(edge,-.120,.044,.0015,16);
   lats(lacquer,.039,.048,.0025,2);
   lats(enamel,.048,.052,.0025,2);
   // Soft metallic blue-grey iridescence; gradient follows the convex visor, not a billboard.
   const glassY=(a,t)=>-.048+.012*(a/1.48)**2+t*(.091-.008*(a/1.48)**2);
   const vp=(a,t,d=0)=>hp(a,glassY(a,t),.0073+.006*sin(PI*t)+d);
   B.grid(rubber,36,10,(u,v)=>hp(3.03*(u-.5),glassY(3.03*(u-.5),v*1.15-.079),.005));
   const shield=sw(0x284a58,visor);
   shield.stops=[0x101523,0x152733,0x19303d,0x1a3847,0x1c4050,0x264b59,0x335968,0x447385,0x587c8b,0x647f8c,0x546e7b,0x334656,0x1c2c38].map(col=>new T.Color(col));
   B.grid(shield,48,12,(u,v)=>vp((u-.5)*2.918,v));
   for(const v of [0,1]){
     trace(B,edge,t=>vp((t-.5)*2.946,v,.001),38,.0032);
     trace(B,v?enamel:lacquer,t=>vp((t-.5)*2.89,v? .958:.03,.002),38,.0012)
   }
   for(const s of both){
     patch(head,(u,v)=>hp(s*(2.031+(s>0?.5-u:u-.5)*.776),-.077+v*.090,.0049));
     // Curved two-colour swoops; each side is mirrored, the numeral remains legible.
     B.grid(lacquer,30,4,(u,v)=>hp(s*(.26+u*2.8),.050+.080*sin(PI*u)**.83+.008*v,.0023));
     B.grid(edge,24,2,(u,v)=>hp(s*(.34+u*2.69),.051+.069*sin(PI*u)**.83+.003*v,.002));
     B.grid(lacquer,20,3,(u,v)=>hp(s*(1.435+u*1.64),-.106+.023*u+v*.009,.003));
     belt(enamel,s*.14,s*.93,t=>-.120+.047*t,.014,.004);
     belt(lacquer,s*.14,s*.99,t=>-.110+.043*t,.008,.0051);
     belt(ash,s*2.51,s*PI,t=>-.030-.021*t,.013,.0046);
     for(const [k,r,x] of [[rubber,.031,.127],[bolts,.027,.130],[edge,.024,.132],[lacquer,.021,.133],[ash,.017,.135],[bolts,.010,.137],[rubber,.005,.140]]){
       B.orb(k,s*(x+.004),.002,-.019,.004,r,r,22)
     }
     for(let i=0;i<6;i++)B.orb(bolts,s*.140,.002+.024*cos(TAU*i/6),-.019+.024*sin(TAU*i/6),.0022,.0022,.0022,7);
     // Rear spoiler lip, recessed crown outline and compact radio connector.
     belt(edge,s*2.43,s*PI,t=>.027+.011*t,.021,.006,12);
     belt(lacquer,s*2.43,s*PI,t=>.034+.011*t,.005,.009,12);
     trace(B,edge,t=>hp(s*(1.15+.82*t),.059+.012*sin(t*PI),.0015),18,.0008);
     B.orb(ash,s*.105,-.103,.041,.008,.011,.012,10);
     B.orb(bolts,s*.11,-.103,.041,.005,.006,.005,8);
     for(let j=0;j<3;j++)belt(rubber,s*(.29+j*.154),s*(.384+j*.154),t=>-.095+j*.008-.005*t,.019,.0062,5);
     for(let j=0;j<3;j++)belt(ash,s*(.312+j*.154),s*(.39+j*.154),t=>-.078+j*.008-.005*t,.002,.0069,5);
     trace(B,rubber,t=>hp(s*(.36+.18*t),.072+t*.022,.0018),10,.0045,6);
     trace(B,edge,t=>hp(s*(.36+.18*t),.076+t*.022,.0032),10,.0025,6);
   }
   belt(lacquer,-.248,.248,-.118,.047,.0043,12);
   for(let j=0;j<3;j++)belt(rubber,-.187,.187,-.106+j*.01,.004,.0063,9);
   belt(edge,-.34,.34,.052,.026,.0023,10);
   bars(B,enamel,[0,.065,-.128],[1,0,0],[0,1,0],.016);
   flush(B)
 }


 // Leather ring sleeve. A tiny repeating embossed-hole texture is mipmapped at distance.
 if(!rev&&!mcl){
   const cloth=document.createElement('canvas');cloth.width=128;cloth.height=128;
   const k=cloth.getContext('2d');
   k.fillStyle='#2e3237';k.fillRect(0,0,128,128);
   for(let j=0;j<8;j++)for(let i=0;i<8;i++){
     const x=5+i*16+(j%2)*6,y=8+j*16;
     k.fillStyle='#515661';k.beginPath();k.ellipse(x,y+1.4,3.13,3.87,.12,0,TAU);k.fill();
     k.fillStyle='#090d12';k.beginPath();k.ellipse(x,y-.5,3.03,3.51,.12,0,TAU);k.fill()
   }
   const sheet=new T.CanvasTexture(cloth);sheet.encoding=T.sRGBEncoding;sheet.wrapS=sheet.wrapT=T.RepeatWrapping;sheet.anisotropy=4;
   const hide=finish(0xffffff,.055,.52,{map:sheet,bumpMap:sheet,bumpScale:.00017,envMapIntensity:.54});hide.name='07 | perforated grips';
   const ring=(a,d=0)=>[(.181+d)*cos(a),ev?clamp((.177+d)*sin(a),-.143-d,.167+d):rs?(.176+d)*sin(a):max(-.154-d,(.181+d)*sin(a)),0];
   const B=new Batch(wheel);
   for(const s of both){
     const g=new T.PlaneGeometry(1,1,47,18),p=g.attributes.position,uv=g.attributes.uv;
     const arc=t=>(t-.5)*1.566+(s<0?PI:0);
     for(let j=0;j<p.count;j++){
       const u=uv.getX(j),v=uv.getY(j),a=arc(u),b=TAU*v,q=ring(a,.0208*cos(b));
       p.setXYZ(j,q[0],q[1],.0208*sin(b));uv.setXY(j,u*7,v*3)
     }
     g.computeVertexNormals();g.computeBoundingSphere();
     const skin=new T.Mesh(g,hide);skin.name=hide.name;wheel.add(skin);
     for(const end of [0,1]){
       const a=arc(end),q=ring(a);
       trace(B,rubber,t=>[q[0]+.021*cos(t*TAU)*cos(a),q[1]+.021*cos(t*TAU)*sin(a),.021*sin(t*TAU)],18,.0016);
     }
     for(let j=0;j<35;j++){
       const a=arc((j+.11)/35),b=arc((j+.82)/35),l=ring(a,-.0139),r=ring(b,-.0159);
       B.pipe(j%2?white:stripe,[[l[0],l[1],.0161],[r[0],r[1],.0147]],.00078,4)
     }
     // Tactile rocker, tiny shaded divider and pad symbols, not clickable UI.
     B.box(rubber,s*.109,.004,.024,.072,.045,.009);
     B.box(ash,s*.11,.005,.030,.005,.037,.004);
     B.pipe(enamel,[[s*.092,.002,.03],[s*.092,.010,.03]],.001,4);
     B.pipe(enamel,[[s*.088,.006,.03],[s*.096,.006,.03]],.001,4);
     B.pipe(enamel,[[s*.088,-.005,.03],[s*.096,-.005,.03]],.001,4);
     for(let j=0;j<3;j++)B.pipe(enamel,[[s*(.122+j*.004),-.0001-j*.001,.03],[s*(.122+j*.004),.003+j*.002,.03]],.00084,4)
   }
   trace(B,bolts,t=>[.041*cos(t*TAU),-.004+.041*sin(t*TAU),.047],39,.0014);
   B.orb(graphite,0,-.004,.047,.041,.041,.007,18);
   bars(B,enamel,[0,-.004,.054],[1,0,0],[0,1,0],.020);
   flush(B)
 }
 const links=[],down=V(0,-1,0);
 function glove(s,hand){
   const B=new Batch(hand);
   // A shaped cup wraps the rim. Four knuckles, each a tapered leather strip.
   B.orb(jet,s*.008,-.002,.032,.032,.049,.026,22);
   B.orb(navy,s*.012,-.006,.049,.029,.043,.022,20);B.orb(jet,s*.024,-.0004,.019,.013,.043,.024,16);
   for(let i=0;i<4;i++){
     const y=.032-i*.0205,z=.003-i*.0016,r=.0109-.00031*i;
     const q=[[.002,.036],[.014,.031],[.023,.025],[.029,.015],[.031,.003],[.029,-.009],[.023,-.019],[.012,-.026],[-.001,-.029],[-.014,-.025],[-.021,-.015]];
     const path=q.map(([x,z1],j)=>[s*(x+.001*cos(i*2.8)),y+sin(j*.6)*.001+.00043*j+.002*sin(PI*i/3),z1+z]);
     B.pipe(navy,path,t=>r*(1.03-.22*t),12);
     B.orb(jet,...path[10],.008,.008,.009,10);
     const shell=path.slice(0,8).map(([x,y,z],j)=>[x+s*.004*sin(j*.41),y+.001,z+.004*cos(j*.41)]);
     B.pipe(i<2?stripe:blue,shell,t=>r*(.84-.12*t),10);
     for(const r of [-1,1]){
       const line=shell.map(([x,y,z],j)=>[x+s*.0052*sin(j*.41),y+.0055*r,z+.0052*cos(j*.41)]);
       B.pipe(i===0?white:smoke,line,.00085,4)
     }
     for(const j of [2,5]){
       const [x,y,z]=shell[j],d=s*.008*sin(j*.41),u=.008*cos(j*.41);
       B.pipe(i===0?white:jet,[[x+d,y-.005,z+u],[x+d,y+.005,z+u]],.00085,4)
     }
   }
   // Bent thumb: thenar cushion, angled middle joint, wrapped tip on the near spoke.
   const thumb=[[.009,-.018,.051],[-.002,-.016,.049],[-.013,-.01,.044],[-.021,-.004,.037],[-.025,.004,.028],[-.026,.013,.019],[-.025,.018,.010],[-.024,.019,-.001]];
   const tp=thumb.map(([x,y,z])=>[s*x,y,z]);
   B.pipe(navy,tp,t=>.019-.008*t,12);
   B.orb(blue,-s*.022,.004,.027,.013,.018,.016,14);
   B.orb(jet,-s*.024,.019,0,.010,.011,.011,14);
   B.pipe(stripe,tp.slice(1,6).map(([x,y,z])=>[x-s*.010,y+.003,z+.004]),.0056,8);
   B.pipe(white,tp.slice(1,6).map(([x,y,z])=>[x-s*.010,y+.008,z+.007]),.001,5);
   // Overlapping cuff with stitched leather stay, clear of sleeve in full lock.
   B.orb(navy,s*.013,-.016,.073,.034,.038,.043,20);
   B.orb(jet,s*.015,-.021,.102,.039,.039,.031,16);
   const cuff=(a,z,d=0)=>{
     const r=.035+(z-.065)*.108+d;
     return [s*(.012+r*cos(a)),-.013-(z-.065)*.167+r*sin(a),z+.005*sin(a)]
   };
   B.grid(navy,28,5,(u,v)=>cuff(TAU*u,.055+.057*v));
   for(const [m,z,w] of [[stripe,.065,.008],[white,.075,.003],[stripe,.081,.005],[jet,.097,.012]]){
     B.grid(m,28,2,(u,v)=>cuff(TAU*u,z+w*v,.001))
   }
   for(const z of [.061,.089,.104]){
     for(let j=0;j<17;j++)B.pipe(smoke,[cuff(TAU*j/17,z,.0016),cuff(TAU*(j+.59)/17,z,.0016)],.0007,4)
   }
   // Leather reinforcements and side stitching following the wrist.
   for(const [m,a,b] of [[stripe,.02,.65],[white,.77,.08],[stripe,.93,.23]]){
     B.grid(m,8,12,(u,v)=>{
       const q=a+b*u,t=v*.053+.006;
       const r=.030+.002*sin(PI*v);
       return [s*(.009+r*cos(q)),-.006+r*1.25*sin(q)-.008*v,t]
     })
   }
   for(let j=0;j<7;j++)B.pipe(seam,[[s*.042,.006,.014+j*.006],[s*.042,.006,.017+j*.006]],.001,4);
   B.orb(navy,s*.038,.000,.034,.007,.021,.019,14);
   bars(B,white,[s*.0455,.000,.034],[0,0,-1],[0,1,0],.009);
   flush(B)
 }
 for(const s of both){
   const arm=group(body,'07 | upper '+s),fore=group(body,'07 | forearm '+s),hand=group(body,'07 | grip '+s);
   const B=new Batch(arm),F=new Batch(fore),suit=sw(mcl?0x143553:rev?0x252933:c2?0xae392b:t4?0x3d4a63:gt9?0x4d6ab5:ev?0xd8901b:rs?0x0e766d:0xb42825);
   // Sculpted shoulder cap, competition epaulette, quilted stretch panels.
   const row=(y,w,z=0)=>[0,y,z,w,w*.95];
   loft(B,suit,[row(.068,.005),row(.064,.022),row(.056,.038),row(.043,.057),row(.026,.070),row(.012,.076),row(-.005,.079),row(-.021,.081),
      row(-.063,.079),row(-.087,.075),row(-.108,.076),row(-.13,.071),row(-.157,.069),
      row(-.189,.065),row(-.202,.068),row(-.222,.063),row(-.246,.066),row(-.282,.059),row(-.302,.018)],32,.92);
   B.orb(navy,0,-.266,0,.066,.060,.067,18);
   for(const [y,r,m] of [[-.036,.082,jet],[-.043,.082,white],[-.054,.081,white],[-.061,.080,jet],[-.184,.069,navy],[-.191,.069,white]]){
     trace(B,m,t=>[r*sin(t*TAU),y,r*.95*cos(t*TAU)],33,.0024);
   }
   // Tapered stitched shoulder on top of the woven suit.
   for(let j=0;j<23;j++){
     const a=TAU*j/23;
     B.pipe(bright,[0,.13].map(d=>[.082*sin(a+d),-.069,.078*cos(a+d)]),.00085,4)
   }
   const patchP=(u,v,d=0)=>{
     const q=(u-.5)*1.52,r=.074+.008*v+d;
     return [s*r*cos(q),-.169+.095*v,-s*.96*r*sin(q)]
   };
   B.grid(jet,15,5,(u,v)=>patchP(u,v,-.0007));patch(arm,patchP);
   for(const edge of [0,1]){
     trace(B,white,t=>patchP(t,edge,.0007),15,.00125);
     trace(B,white,t=>patchP(edge,t,.0007),8,.00125)
   }
   for(const v of [-1,1]){
     B.pipe(navy,[[s*.031,.013,v*.070],[s*.026,-.031,v*.075],[s*.023,-.119,v*.067],[s*.024,-.197,v*.06],[s*.024,-.221,v*.059]],.006,6);
     B.pipe(smoke,[[s*.029,.013,v*.076],[s*.026,-.031,v*.081],[s*.023,-.119,v*.073],[s*.024,-.197,v*.066],[s*.024,-.221,v*.065]],.0012,5)
   }
   loft(F,navy,[row(.036,.021),row(.02,.053),row(-.032,.059),row(-.055,.061),row(-.082,.057),
     row(-.118,.052),row(-.141,.048),row(-.148,.052),row(-.158,.047),row(-.191,.045),row(-.22,.041),row(-.258,.037),row(-.265,.022)],16);
   for(const [y,r,m] of [[-.052,.063,jet],[-.066,.062,suit],[-.081,.059,white],[-.169,.049,suit],[-.182,.048,suit],[-.199,.046,white]]){
     trace(F,m,t=>[r*sin(t*TAU),y,r*.95*cos(t*TAU)],24,.0038,6)
   }
   for(const dir of [-1,1]){
     const seamF=arr(17,u=>[s*(.049-.012*u),-.02-.214*u,dir*(.035-.013*u)]);
     F.pipe(jet,seamF,.0026,5);
     for(let j=0;j<16;j++)F.pipe(dir===1?smoke:suit,[0,.61].map(k=>[seamF[j][0]+s*.002,k*seamF[j+1][1]+(1-k)*seamF[j][1],seamF[j][2]+.001*dir]),.00084,4);
   }
   for(let i=0;i<4;i++)F.pipe(i%2?suit:seam,[[s*(.050+i*.001),-.102,.022-i*.008],[s*(.047+i*.001),-.147,.019-i*.008]],.0023,5);
   flush(B);flush(F);glove(s,hand);
   links.push({s,arm,fore,hand,x:x0+s*.181,elbow:V(),shoulder:V(),wrist:V(),dir:V(),bias:V()})
 }



 // Preserve the contact rig through the side glass. Only the visible mesh
 // changes: distant hands and sleeves follow the same six animated joints.
 if(mcl){
   function range(bone,draw){
     const near=new T.Group(),far=new T.Group(),lod=new T.LOD();
     near.add(...bone.children.slice());
     const b=new Batch(far);draw(b);flush(b);
     lod.addLevel(near,0);lod.addLevel(far,3.51,.095);bone.add(lod)
   }
   range(head,b=>{
     loft(b,enamel,[[0,-.127,-.024,.085,.137],[0,-.089,-.021,.11,.14],[0,.033,0,.125,.137],[0,.078,.003,.106,.119],[0,.122,.003,.071,.076],[0,.14,.004,.013,.011]],13,.97);
     loft(b,edge,[[0,-.124,-.02,.086,.143],[0,-.082,-.018,.114,.143],[0,.043,.002,.128,.14]],14,.93);
     loft(b,lacquer,[[0,.042,.002,.128,.14],[0,.052,.002,.124,.138]],14,.93);
     b.grid(sw(0x244555,visor),13,3,(u,v)=>[.129*sin((u-.5)*2.84),-.054+.094*v,-(.157+.009*sin(PI*v))*cos((u-.5)*2.84)]);
     for(const s of both)b.orb(bolts,s*.124,.006,-.022,.008,.025,.025,8)
   });
   for(const {arm,fore,hand} of links){
     range(arm,b=>{
       loft(b,sw(0x143553),[[0,.063,0,.033,.032],[0,.006,0,.078,.076],[0,-.077,0,.079,.075],[0,-.189,0,.068,.066],[0,-.284,0,.057,.055],[0,-.315,0,.016,.014]],8,.93);
       loft(b,white,[[0,-.05,0,.081,.078],[0,-.057,0,.081,.079]],8,.93)
     });
     range(fore,b=>{
       loft(b,navy,[[0,.025,0,.041,.043],[0,-.035,0,.059,.059],[0,-.14,0,.052,.051],[0,-.26,0,.038,.038]],8);
       loft(b,white,[[0,-.068,0,.062,.061],[0,-.079,0,.061,.061]],8)
     });
     range(hand,b=>{
       b.orb(navy,0,0,.012,.049,.056,.06,8);b.orb(stripe,0,.032,-.019,.044,.026,.031,7)
     })
   }
 }

 const pivot=V();
 function link(group,start,end,len,dir){
   dir.subVectors(end,start);const l=max(1e-6,dir.length());
   group.position.copy(start);group.scale.y=l/len;
   group.quaternion.setFromUnitVectors(down,dir.multiplyScalar(1/l))
 }
 let clock=0,lean=0,nod=0,gaze=0;
 function update(a,view,dt){
   dt=clamp(dt||0,0,.12);clock+=dt;
   const k=-Math.expm1(-dt*10),turn=wheel.rotation.z||0;
   lean+=(clamp(a.lateralG||0,-1.4,1.4)-lean)*k;
   nod+=(clamp(-(a.accel||0)/10,-1,1)-nod)*k;
   gaze+=(clamp((a.yawRate||0)*.29+turn*.087,-.33,.33)-gaze)*k;
   const breath=sin(clock*2.3), pulse=clamp(a.impact||0,0,1),
     glide=clamp(abs(a.speed||0)*.08,0,1), rest=(1-glide)*sin(clock*1.12)*.074;
   const h=.003*breath+.0016*glide*sin(clock*34);
   pilot.position.set(.005*lean,h*.6,-nod*.006);
   head.visible=pilot.visible=view!=='cockpit';
   head.position.set(x0+.021*lean,headY+h-abs(nod)*.006,headZ-.019*nod-.007*pulse);
   head.rotation.set(-.064-.073*nod+.012*breath-.045*pulse,gaze+rest,-.087*lean-.012*breath,'YXZ');
   for(const o of links){
     const {s,arm,fore,hand,elbow,shoulder,wrist,dir,bias}=o;
     // Actual rim position up to road lock. At hairpins, feed the wheel through
     // the gloves progressively instead of crossing the driver's two arms.
     const sign=Math.sign(turn),mag=abs(turn);
     const grip=sign*(min(mag,.55)+.355*Math.tanh(max(0,mag-.55)/.355));
     const theta=s*.218+grip;
     const angle=theta-turn, ry=ev?.177:rs?.176:.181;
     let yy=s*ry*sin(angle);
     if(ev)yy=clamp(yy,-.143,.167);else if(!rs)yy=max(-.154,yy);
     pivot.set(s*.181*cos(angle),yy,0).applyQuaternion(wheel.quaternion).add(wheel.position);
     hand.position.copy(pivot);hand.rotation.set(wheel.rotation.x,0,theta,'XYZ');
     wrist.set(s*.016,-.021,.102).applyQuaternion(hand.quaternion).add(pivot);
     shoulder.set(o.x+.004*lean,shoulderY+h*.45,shoulderZ-nod*.008);
     dir.subVectors(wrist,shoulder);
     const d=max(.001,dir.length()),reach=clamp(d,.18,.521);
     dir.multiplyScalar(1/d);
     const u=.278,v=.253,proj=(reach*reach+u*u-v*v)/(2*reach);
     const bend=sqrt(max(.0007,u*u-proj*proj));
     bias.set(s*.26,-1,.025);bias.addScaledVector(dir,-bias.dot(dir)).normalize();
     elbow.copy(shoulder).addScaledVector(dir,proj*d/reach).addScaledVector(bias,bend);
     link(arm,shoulder,elbow,.269,dir);link(fore,elbow,wrist,.25,dir)
   }
 }
 return {update}
}
function project(model,eye,target,fov){
 const spec=G.WBCoach?.[model],sx=spec?.sx??(model==='ev'?1.016:model==='rs'?.948:1),sy=spec?.sy??(model==='ev'?1.09:model==='rs'?.955:1),sz=spec?.sz??(model==='ev'?1.111:model==='rs'?.898:1);
 const scale=p=>[p[0]*sx,p[1]*sy,p[2]*sz];
 return {eye:scale(eye),target:scale(target),fov}
}
// A small slider across the passenger head rest. No teleporting the driver or car.
function showcase({model,t=0}){
 if(model==='mcl'){
   const u=sin(t*.46);
   return project(model,[.479-.105*u,.977+.012*u,-.431],[.058-.063*u,.808+.02*u,.255],56)
 }
 if(model==='rev'){
   const u=sin(t*.48);
   return project(model,[.458-.069*u,.948+.012*u,-.397+.018*u],[.047-.042*u,.829+.031*u,.244-.017*u],54.5)
 }
 const rs=model==='rs'||model==='gt9', ev=model==='ev'||model==='t4', x=ev?-.36:rs?-.34:-.345;
 const m=sin(t*.31);
 return project(model,[.509+.028*m,rs?1.003:1.035,.204-.057*m],[x,rs?.916:ev?.952:.943,-.057-.026*m],46)
}
function instrument({model,t=0}){
 if(model==='mcl'){
   const u=sin(t*.42);
   return project(model,[-.189+.059*u,1.006+.014*u,.189],[-.161+.056*u,.734,-.519],53)
 }
 if(model==='rev'){
   const u=sin(t*.51);
   return project(model,[-.224+.071*u,1.016-.004*u,.164],[-.216+.045*u,.728,-.485],51.5)
 }
 const rs=model==='rs'||model==='gt9', ev=model==='ev'||model==='t4', x=ev?-.36:rs?-.34:-.345;
 return project(model,[x+.019+.022*sin(t*.43),.987,.142],[x+.065,.816,-.375],40.5)
}
G.WBDriver={create,showcase,instrument};
})(window);
