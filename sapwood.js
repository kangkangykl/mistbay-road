/* 雾湾公路 · 岸风 / layered foliage. Original procedural artwork.
 * Shared atlas & existing spatial batches; no asset downloads or per-tree draw loops. */
(function(root){
 'use strict';
 const {sin,cos,sqrt,min,max,round,floor,hypot,PI,imul}=Math, tau=PI*2;
 const sat=(a,l,h)=>max(l,min(a,h));
 const hash=(x,z)=>{let a=imul(round(x*163),1597334677)^imul(round(z*151),3812015801);a=imul(a^(a>>>16),0x7feb352d);a=imul(a^(a>>>15),0x846ca68b);return (a^(a>>>16))>>>0};
 const prng=seed=>()=>((seed=(imul(seed,1664525)+1013904223)>>>0)/4294967296);
 // Keep route/campus random streams identical to the 2026-12-14 tree atlas,
 // even when the shared atlas is already cached. Jump the fixed portion of
 // the old LCG in log2(n) affine operations; the final 800 sprays were variable.
 function advance(seed){
  let a=1664525,b=1013904223;
  for(let n=518139;n;n>>>=1){
   if(n&1)seed=(imul(a,seed)+b)>>>0;
   b=imul(a+1,b)>>>0;a=imul(a,a)>>>0;
  }
  const step=()=>seed=(imul(1664525,seed)+1013904223)>>>0;
  for(let j=0;j<800;j++){
   step();step();step();step();step();step();
   if(step()/4294967296<.11){step();step();step()}
  }
  return seed;
 }

 let shared;
 function atlas(){
  if(shared)return shared;
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;
  const c=canvas.getContext('2d'),R=prng(0x84ff2a),span=(a,b)=>a+R()*(b-a);
  const palettes=[
   ['#1b2420','#27362d','#3c4639','#56624c','#808558','#b1a679','#d3c08a'],
   ['#432b22','#61351d','#874721','#b06a32','#cb9040','#e5b962','#ffde96'],
   ['#192b20','#293b29','#435734','#596c40','#889950','#afba65','#d9d77d'],
   ['#354432','#3c552d','#536640','#768446','#8eaa51','#b3c76a','#cbd78a']
  ];
  c.lineCap='round';c.lineJoin='round';
  function tile(n,x=5,y=5,w=502,h=502){
   c.save();c.translate(n%4*512,floor(n/4)*512);
   c.beginPath();c.rect(x,y,w,h);c.clip();
  }
  function arc(x,y,a,b,u,v,w,tint){
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(a,b,u,v);c.lineWidth=w;c.strokeStyle=tint;c.stroke()
  }
  // Reusable lobed leaf silhouettes and needle fans. Small grouped strokes leave
  // the edges perforated, without making the distant centre vanish under mip filtering.
  function fan(x,y,r,a,ix,level){
   const pal=palettes[ix],L=sat(round(level),0,6);
   c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);
   if(ix===0){
    for(let s=0;s<3;s++){
     c.beginPath();
     for(let j=0;j<6;j++){
      const k=(j/5-.5)*2.1+span(-.16,.16),t=span(.3,1.24);
      c.moveTo(0,.45);c.lineTo(sin(k)*t-.135,-cos(k)*t*.65);
      c.lineTo(sin(k)*t,-cos(k)*t);c.lineTo(.1,.37);
     }
     c.fillStyle=pal[sat(L+s-1,0,6)];c.fill()
    }
   }else{
    c.fillStyle=pal[L];c.beginPath();
    c.moveTo(0,.8);c.lineTo(-.75,.31);c.lineTo(-.51,.23);
    c.lineTo(-.92,-.25);c.lineTo(-.32,-.16);c.lineTo(-.28,-.67);
    c.lineTo(-.13,-.56);c.lineTo(.08,-1);c.lineTo(.3,-.47);
    c.lineTo(.69,-.64);c.lineTo(.56,-.17);c.lineTo(.99,-.07);
    c.lineTo(.47,.26);c.lineTo(.66,.38);c.closePath();c.fill();
    c.fillStyle=pal[sat(L+1,0,6)];c.beginPath();c.moveTo(0,.76);c.lineTo(.08,-.9);
    c.lineTo(.32,-.18);c.lineTo(.67,-.25);c.closePath();c.fill()
   }
   c.restore()
  }
  function tuft(x,y,w,h,ix,light,count){
   let pal=palettes[ix];
   c.beginPath();c.ellipse(x,y,w*.69,h*.57,span(-.24,.24),0,tau);c.fillStyle=pal[sat(round(light-1.45),0,6)];c.fill();
   for(let i=0;i<count;i++){
    const a=2.4*i+R(),q=sqrt(R()),u=q*cos(a),v=q*sin(a),col=light-.56*u-1.48*v+span(-1,1);
    fan(x+u*w,y+v*h,min(w,h)*span(.12,.33),a*.31+span(-1,1),ix,col);
   }
  }
  for(let k=0;k<3;k++){
   tile(k);
   arc(256,513,248,319,267,155,13,'#504331');arc(255,508,241,363,264,153,3,'#85674a');
   if(k===0){
    arc(254,411,258,241,257,28,6,'#523c2a');
    for(let j=0;j<21;j++){
     const y=407-j*18;
     for(let e of [-1,1]){
      const w=span(.34,.50)*y,dy=span(-.069,.125)*y;
      arc(258,y-18,256+e*w*.54,y+17,256+e*w,y+dy,3.1,'#47352b');
      for(let i=0;i<3;i++)tuft(256+e*w*(.14+.34*i),y+dy*i/3,11+w*.31,12+w*.116,k,1.7+i*.31+.064*j,18);
     }
    }
    tuft(256,36,12,22,0,3.1,27)
   }else{
    let bunches=[];
    for(let j=0;j<7;j++){
     const off=(j-3)/3,x=256+off*171,y=71+149*off*off+span(-18,26);
     const a=258+off*75,b=316+span(-32,25);
     arc(251,386,a,b,x,y,span(4,8),'#57402e');
     arc(253,380,a+2,b-4,x,y,2,'#836242');
     for(let i=0;i<10;i++){
      const t=span(.17,1),dx=x+(1-t)*(a-x)+span(-55,55),dy=y+(b-y)*(1-t)+span(-48,40);
      arc(a,b,(a+dx)*.55,b-20,dx,dy,2,'#563e2a');
      bunches.push([sat(dx,53,455),sat(dy,48,318),span(25,57),span(24,59)])
     }
    }
    bunches.sort((p,q)=>q[1]-p[1]).forEach(([x,y,w,h])=>tuft(x,y,w,h,k,2.14+.0046*(325-y)-.0015*(x-225),24));
   }
   c.restore()
  }
  // Sunside and lee-side of a windswept patch of reeds.
  tile(3);
  for(let j=0;j<277;j++){
   const x=span(27,487),l=(1-.57*((x-256)/240)**2)*span(100,445),side=span(-1,1),
         y=517-l,u=x+side*l*.26+24,light=floor(span(0,5));
   c.fillStyle=['#4a502b','#535f29','#737f36','#969649','#b5a751'][light];c.beginPath();
   c.moveTo(x-6,512);c.quadraticCurveTo(x-7,512-l*.69,u,y);c.quadraticCurveTo(x+5,512-l*.58,x+7,512);c.fill();
   if(R()>.84){
    arc(x,512,x,512-l*.68,u,y,2,'#8e823d');
    arc(u,y,u+3,y-10,u+6+5*side,y-22,5.3,light>1?'#dbbe75':'#bb994a');
    arc(u+2,y-4,u+7,y-15,u+9+6*side,y-27,1.7,'#ffe5a5');
   }
  }
  c.restore();
  // Bent boughs with sprays of individually cut leaves and translucent tips.
  for(let s=0;s<2;s++){
   const ix=[2,1][s];tile(s+4);
   let tips=[];
   for(let j=0;j<13;j++){
    const a=span(-1.25,1.25),x=256+sin(a)*171,y=264-cos(a)*139+span(-25,64);
    arc(254,426,242+sin(a)*116,287,x,y,span(1.8,5),'#514028');
    for(let l=0;l<6;l++){
     let xx=x+span(-63,63),yy=y+span(-56,119);
     xx=sat(xx,67,443);yy=sat(yy,85,421);
     arc(x,y,xx,yy+24,xx,yy,3.6,'#655534');
     tips.push([xx,yy,span(23,50),span(25,54)])
    }
   }
   for(let j=0;j<24;j++)tips.push([span(151,362),span(184,415),span(30,65),span(34,56)]);
   for(let j=0;j<8;j++)tips.push([span(167,327),span(117,176),span(45,63),span(38,57)]);
   tips.sort((a,b)=>b[1]-a[1]).forEach(([x,y,w,h])=>tuft(x,y,w,h,ix,2.46+(268-y)*.0058+(252-x)*.0016,38));
   c.restore()
  }
  // A single conifer limb, pear-shaped and deeply cut. The base lives at
  // the centre of the trunk; the outer needles catch more light than the axis.
  tile(6);
  arc(256,490,232,222,272,55,9,'#4b402c');
  for(let j=0;j<18;j++){
   const t=j/18,x=253+19*t,y=449-t*389;
   for(let e of [-1,1]){
    const w=span(119,191)*(.84+.41*sin(t*PI)-.70*t),rise=span(54,119);
    arc(x,y,x+w*.44*e,y-53,x+e*w,y-rise,4.5,'#383523');
    for(let k=0;k<6;k++){
     const q=k*.18;
     tuft(x+q*w*e,y-q*rise+9*sin(q*PI),span(23,37),span(19,32),0,1.65+q*.83+t*1.23,12)
    }
   }
  }
  c.restore();
  // Water-side willow. Thin convex leaves drape from curved, lightly twisted
  // shoots. The same tile supplies a narrow strip of streaked bark to the right.
  tile(7,5,5,452,502);
  for(let j=0;j<43;j++){
   const p=palettes[3],x=span(43,410),y=span(29,100),len=span(239,478)-y,
     bend=span(-41,44),k=span(0,tau),light=span(1,4)+.5*(1-x/208);
   arc(236,33,x,22,x,y,2.5,p[2]);
   let px=x,py=y;
   for(let i=0;i<32;i++){
    const t=i/31,xx=x+bend*t+11*sin(k+t*5),yy=y+len*t,
     w=span(2.9,7.3)*(1.14-t*.66),e=i%2===0?1:-1;
    arc(px,py,px,yy,xx,yy,1.8,p[2]);px=xx;py=yy;
    c.beginPath();c.moveTo(xx,yy);
    c.quadraticCurveTo(xx+e*w*2,yy+5,xx+e*w*2.18,yy+w*4);
    c.quadraticCurveTo(xx+e*w*.49,yy+w*2.8,xx,yy);
    c.fillStyle=p[sat(round(light+.62-t*1.45+span(-1,1)),0,6)];c.fill()
   }
  }
  c.restore();
  tile(7,466,0,46,512);c.fillStyle='#c8beaa';c.fillRect(466,0,46,512);
  for(let k=0;k<365;k++){
   const x=span(461,512),y=span(0,515);
   arc(x,y,x+span(-2,2),y-26,x+span(-3,3),y-span(36,95),span(.55,2),['#e3dec9','#8e8572','#b2a78d','#e3dbc6'][k%4])
  }
  c.restore();
  shared=canvas;
  return canvas
 }
 // Coast palms used to be solid, square masts carrying eleven green plates.
 // These keep the same seeded sites but use a curved ring trunk and individual
 // plumes. 168 triangles replace 192; hot-path batches and shadow range match.
 let palmCanvas;
 function feathers(){
  if(palmCanvas)return palmCanvas;
  const sheet=document.createElement('canvas');sheet.width=512;sheet.height=512;
  const g=sheet.getContext('2d'),R=prng(7615),range=(a,b)=>a+R()*(b-a);
  const palette=['#23371f','#314724','#415528','#526934','#617e3b','#88a84a','#aec05e','#e6d480'];
  g.lineCap='round';
  g.fillStyle='#8d843f';
  g.beginPath();g.moveTo(213,255);g.quadraticCurveTo(224,46,224,6);g.quadraticCurveTo(224,75,234,255);g.fill();
  for(let j=0;j<24;j++)for(let e of [-1,1]){
   let u=(j+R()*.25)/24,q=1-u;
   const y=250-226*u,l=(.43+.64*sin(PI*u)-.34*u)*range(178,213),tip=224+e*l,
     h=(53+15*sin(u*3)+range(-4.8,4.5))*min(.81,q*1.5),tone=sat(floor(range(1,5)+1.7*u-(e>0?.72:0)),0,6);
   g.beginPath();g.moveTo(224,y+6);g.quadraticCurveTo(224+e*l*.61,y+2-h*.35,tip,y-h);
   g.quadraticCurveTo(224+e*l*.64,y-6-h*.35,224,y-7);g.closePath();
   g.fillStyle=palette[tone];g.fill();
   g.beginPath();g.moveTo(224,y-1);g.quadraticCurveTo(224+e*l*.61,y-2-h*.35,tip,y-h);
   g.strokeStyle=palette[min(7,tone+2)];g.lineWidth=range(.7,1.7);g.stroke();
  }
  g.beginPath();g.moveTo(224,255);g.lineTo(224,15);g.lineWidth=5.5;g.strokeStyle='#a59b4a';g.stroke();
  // Bark occupies the same strip as in the common atlas: its UV prevents wind.
  g.fillStyle='#b79c7e';g.fillRect(475,258,37,254);
  for(let y=258;y<522;y+=12){
   for(let i=0;i<6;i++){
    const x=470+8*i,d=y+range(-2.4,1.4);
    g.beginPath();g.moveTo(x-5,d);g.lineTo(x+8,d+2);g.lineTo(x+5,y+8);g.lineTo(x-2,y+10);g.fillStyle=i%2?'#9e7d59':'#886e55';g.fill();
    g.lineWidth=1.5;g.strokeStyle='#c5ab8e';g.stroke()
   }
  }
  palmCanvas=sheet;return sheet
 }
 function palms(T,timers,rand,xyz,move,col,track){
  const material=surface(T,timers,'海风快线·椰影',feathers());
  track.palmCount=0;
  function plant(g,p,h){
   const shade=rand(.72,1.08),k=rand(.7,1.46),C=move(p,k,h,0);
   track.palmCount++;
   const ring=(f,a,r)=>xyz(p,k*(.42*f+.58*f*f)+r*cos(a),f*h,r*sin(a));
   const radii=[.267,.166,.137,.201],heights=[0,.45,.867,1];
   const quad=(A,B,D,E,c,d,u,v,U,V)=>{
    const i=g.v.length/3;
    g.vertex(A,c,u,v);g.vertex(B,c,U,v);g.vertex(D,d,U,V);g.vertex(E,d,u,V);
    g.i.push(i,i+1,i+2,i,i+2,i+3)
   };
   for(let j=0;j<3;j++)for(let side=0;side<6;side++){
    const a=side*tau/6,b=(side+1)*tau/6;
    const light=.79-.34*sin(a+p.yaw)+.075*j;
    const c=col(j===2?0xc7a760:0xe5c29d,light);
    const d=col(j===2?0xb7a552:0xf4e4c2,light);
    const lo=heights[j],hi=heights[j+1];
    quad(ring(lo,a,radii[j]),ring(lo,b,radii[j]),ring(hi,b,radii[j+1]),ring(hi,a,radii[j+1]),
      c,d,.977,.016,.993,[.48,.44,.21][j]);
   }
   for(let i=0;i<11;i++){
    const a=i*tau/11+rand(-.12,.12),l=h*rand(.36,.56),w=l*.217,y=rand(-.36,.16)*l;
    const q=move(C,0,0,0,a);
    const pitch=i%3===0?.17:i%3===1?-.14:.01;
    const V=(f,e=0)=>xyz(q,w*e+(i%2?1:-1)*l*f*f*.08,
     l*(sin(f*PI)*.242+pitch*f)+y*f-Math.abs(e)*w*(.27+.31*f),l*f);
    for(let j=0;j<3;j++)for(let e of [-1,1]){
     const lo=j/3,hi=(j+1)/3,b=shade*(.78+.17*j+.22*sin(a+p.yaw));
     const tone=i%3===1?0xd4b579:e<0?0xe6e9ac:0xe7ffd7;
     quad(V(lo),V(lo,e),V(hi,e),V(hi),col(tone,b),col(tone,b+.25),
         .4375,.506+.483*lo,e===1?.87:.005,.506+.483*hi)
    }
   }
  }
  return {material,plant}
 }
 // These use textured, unlit vertex tint; unlike street masonry the leaves
 // need no vertex normals. Preserve float UVs for the sunlight cover bake;
 // tint is stored in aligned 4-byte normalized RGBA and decoded *before*
 // interpolation. The square-root curve keeps the detail in dark bark.
 function batch(T,Base){
  return class SapBatch extends Base {
   vertex(p,shade,u,v){
    this.v.push(p[0],p[1],p[2]);
    this.c.push(min(255,round(sqrt(shade.r*.5)*255)),min(255,round(sqrt(shade.g*.5)*255)),
     min(255,round(sqrt(shade.b*.5)*255)),255);
    this.uv.push(u,v);
   }
   geometry(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.v,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new T.Uint8BufferAttribute(this.c,4,true));
    geo.setIndex(this.i);
    this.v=this.uv=this.c=this.i=null;
    return geo
   }
  }
 }
 function surface(T,timers,id,sheet){
  const map=new T.CanvasTexture(sheet);
  map.encoding=T.sRGBEncoding;map.anisotropy=1;
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.405,toneMapped:false});
  const breeze={value:0};timers.push(breeze);
  mat.name='岸风 · '+id;
  mat.customProgramCacheKey=()=> 'shoreline-v3';
  // Constrained, vertex-only wind: wood stays rooted and hanging foliage flutters
  // at its lower edge. Distant alpha coverage tapers gradually at mip transitions.
  mat.onBeforeCompile=shader=>{
   shader.uniforms.breeze=breeze;
   shader.vertexShader='uniform float breeze;\nvarying float foliageMip;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>',
    'float tuftY=fract(uv.y*2.0);',
    'float plantClass=floor(uv.x*4.)+4.0*(1.0-step(0.5,uv.y));',
    'float shore=step(6.5,plantClass);',
    'float sway=mix(0.075*tuftY*tuftY,0.126*(1.0-tuftY),shore);',
    'sway*=1.-shore*step(0.976,uv.x);',
    'float dist2=dot(position-cameraPosition,position-cameraPosition);',
    'if(dist2<32000.){',
    'float k=dot(position.xz,vec2(0.182,-0.157));',
    'float w=sin(k+breeze*1.82+0.108*position.y)+0.32*sin(k*2.9-breeze*3.7);',
    'transformed.xz+=vec2(0.84,0.52)*(sway*w*(1.-smoothstep(3600.,32000.,dist2)));',
    '}',
    'foliageMip=smoothstep(3600.0,62000.0,dist2);'
   ].join('\n'));
   shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb*=vColor.rgb*2.;');
   shader.fragmentShader='varying float foliageMip;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',
     'if (diffuseColor.a < alphaTest - .105*foliageMip) discard;');
  };
  return mat
 }

 function create(T,id,timers,track){
  const campus=id==='campus',coast=id==='coast',ridge=id==='ridge';
  const mat=surface(T,timers,id,atlas());
  const colorCache=new Map();
  function tone(hex,k){
   let a=colorCache.get(hex);if(!a){a=new T.Color(hex);colorCache.set(hex,a)}
   return {isColor:true,r:a.r*k,g:a.g*k,b:a.b*k}
  }
  let leader=null;
  const stats={willows:0,twigs:0,boughs:0,pines:0,distant:0,understory:0};
  track.sapwood=stats;
  // One indexed quad, in the same order used by WBLens.softCover.
  function panel(g,a,b,c,d,u,v,U,V,dark,light){
   const i=g.v.length/3;
   g.vertex(a,dark,u,v);g.vertex(b,dark,U,v);g.vertex(c,light,U,V);g.vertex(d,light,u,V);
   g.i.push(i,i+1,i+2,i,i+2,i+3)
  }
  function spray(g,x,y,z,half,height,yaw,lean,cross,tile,tint,lo,hi){
   const dx=cos(yaw),dz=sin(yaw),A=dx*half,B=dz*half,C=dx*lean-dz*cross,D=dz*lean+dx*cross;
   const u=(tile%4)*.25,v=tile>=4?0:.5;
   panel(g,[x-A,y,z-B],[x+A,y,z+B],[x+A+C,y+height,z+B+D],[x-A+C,y+height,z-B+D],
    u+.0019,v+.004,u+(tile===7?.223:.2481),v+.496,tone(tint,lo),tone(tint,hi))
  }
  function stem(g,p,q,r,R,offset,tint,sides=4){
   let dx=cos(offset),dz=sin(offset);
   for(let j=1;j<=sides;j++){
    const k=offset+j*tau/sides,X=cos(k),Z=sin(k),value=.58-.22*(X+dx)-.1*(Z+dz);
    panel(g,[p[0]+r*dx,p[1],p[2]+r*dz],[p[0]+r*X,p[1],p[2]+r*Z],
           [q[0]+R*X,q[1],q[2]+R*Z],[q[0]+R*dx,q[1],q[2]+R*dz],.979,.01,.997,.486,
           tone(tint,max(.20,value)),tone(tint,max(.37,value+.26)));
    dx=X;dz=Z;
   }
  }
  function branch(g,p,q,r,R,a,tint){
   const dx=cos(a),dz=sin(a);
   panel(g,[p[0]-r*dx,p[1],p[2]-r*dz],[p[0]+r*dx,p[1],p[2]+r*dz],
     [q[0]+R*dx,q[1],q[2]+R*dz],[q[0]-R*dx,q[1],q[2]-R*dz],.980,.014,.997,.482,tone(tint,.48),tone(tint,.94));
  }
  const TONES=campus?[0xe4ffdb,0xffebb6,0xfff9e5,0xeaffc2]:coast?[0xc1edd2,0xe9dc9c,0xd2f1c5,0xa8dbbd]:ridge?[0xe6ffe2,0xffc493,0xedebb4,0xffe7ad]:[0xcceac7,0xf8ce89,0xf5efbd,0xe7db93];
  const boons=[0xd6e4de,0xffcc99,0xf9f8dd,0xe1da85];
  // Two connected roadside approaches plus the existing lake bank.
  // Positions, grid IDs, LOD distance and the route's RNG stream are unchanged.
  const passage=(x,z)=>campus&&(
   (x>269&&x<496&&z>386&&z<664) ||
   (x>=466&&x<737&&(z>351&&z<425||z>518&&z<642))
  );
  function plant(g,x,y,z,h,type,near,a,w,tint,b){
   const seed=hash(x,z),R=prng(seed);
   if(type===3){
    stats.understory++;
    const gold=coast?0xfce6a9:ridge?0xfad48e:campus?0xdbf3af:0xffefa2;
    // Two unrelated clumps, splayed rather than four perfectly aligned feet.
    for(let j=0;j<2;j++){
     const t=a+j*1.67;
     spray(g,x+(R()-.5)*w*.28,y,z+(R()-.5)*w*.28,w*(.81+R()*.26),
      h*(.83+R()*.30),t,(R()-.4)*h*.25,(R()-.4)*h*.27,3,gold,b*.57,b*(1.05+R()*.25));
    }
    return
   }
   // Use independent bits of the position hash. Nearby trees need not share
   // the same outline or hue, and the route's seeded placement never changes.
   const spread=.86+.29*((seed>>>7)&255)/255;
   const lean=((seed>>>15&255)/255-.5);
   b*=.89+.21*((seed>>>23)&255)/255;
   const bankway=near&&h>=6.8&&type!==0&&passage(x,z);
   const shade=bankway?(type===1?((seed&3)?0xffe4b0:0xe7d8ab):((seed&7)<3?0xd6e8b1:0xd4e6cb)):
    type===1?((seed&31)<10?0xffcc93:0xffecc4):((seed&63)<12?boons:TONES)[type];
   // Some street-side campus trees are authored as one central tree
   // and three fork calls into plant(). Those forks are sprays, not miniature
   // free-floating trees. Preserve the original shadow roots and branch tips.
   if(campus&&near)leader={x,y,z,h,type};
   if(campus&&!near&&leader&&type===leader.type&&type!==0&&
      Math.abs(y-leader.y-.182*leader.h-.41)<.002&&
      Math.abs(hypot(x-leader.x,z-leader.z)-.153*leader.h)<.002){
    stats.twigs++;
    const drift=h*(R()-.5)*.23,splay=h*(R()-.5)*.18;
    for(let j=0;j<2;j++)spray(g,x,y+leader.h*.157,z,h*(type===1?.21:.274),
       h*.80,a+j*PI/2,j?splay:drift,j?-drift:splay,type===1?5:4,shade,b*.49,b*(j?1.17:1.06));
    return
   }
   if(!near||h<4.5){
    stats.distant++;
    const forest=(campus?1.06:ridge?1.14:1.12)*spread;
    for(let j=0;j<2;j++){
     let yaw=a+j*PI/2;
     spray(g,x,y,z,w*forest,h,yaw,lean*w*.29,lean*w*.12,type,shade,b*.41,b*(j?1.18:.97))
    }
    return
   }
   const bark=campus?0xb2a18a:coast?0x9d7857:0x847059;
   const base=[x,y,z],skew=(R()-.5)*h*.052;
   if(type===0){
    stats.pines++;
    // Firs: stem + independent, serrated lateral fans. The dark needles at
    // the base bookend the warm, backlit new growth near the point.
    const mid=[x+skew*.53,y+h*.48,z];
    stem(g,base,mid,h*.014,h*.007,a,bark,3);
    for(let j=0;j<2;j++)spray(g,x,y,z,w,h,a+j*1.57,skew*.2,0,0,shade,b*.52,b*1.17);
    for(let j=0;j<5;j++){
     const t=a+j*2.4,f=j/5,rad=w*(.58-.4*f);
     spray(g,x+cos(t)*rad*.22,y+h*(.15+f*.61),z+sin(t)*rad*.22,
      w*(.81-.34*f),h*(.182-.045*f),t+1.57,w*(R()-.5)*.58,-1.31*rad,6,
      shade,b*(.33+f*.24),b*(.78+f*.39));
    }
    return
   }
   stats.boughs++;
   const tile=type===1?5:4,armSpread=h*(type===1?.096:.135);
   const dx=coast?-.072*h:skew,dz=(R()-.5)*h*.055;
   const foot=[x+dx*.45,y+h*.299,z+dz*.45],
         heart=[x+dx,y+h*.557,z+dz];
   stem(g,base,foot,h*.0192,h*.0137,a,bark);
   branch(g,foot,heart,h*.0127,h*.0047,a,bark);
   branch(g,foot,heart,h*.0127,h*.0047,a+PI/2,bark);
   const half=h*(type===1?.198:.248)*spread;
   for(let j=0;j<3;j++){
    const t=a+j*2.094+R()*.46;
    const px=x+dx+armSpread*cos(t),pz=z+dz+armSpread*sin(t),py=y+h*(.476+.094*R());
    branch(g,foot,[px,py,pz],h*.010,h*.0036,t+1.57,bark);
    // Backlit banks: a warm sunward crown and a more occluded underside.
    const key=coast?.755:campus?-.865:ridge?-.79:-.84;
    const light=b*(.99+.22*key*cos(t)+(campus?.09:-.11)*sin(t));
    const span=half*(.70+R()*.33),height=h*(.329+R()*.128);
    // Paired sprays share their leader, so a grazing angle cannot project
    // the thin edge of one panel beyond its partner as an upright foil.
    const reach=(R()-.5)*half*.47,outset=(.16-R()*.25)*half;
    const body=bankway?.89:1.;
    spray(g,px,py-.079*h,pz,span*body,height,t+PI/2,
     reach,-outset,tile,shade,(bankway?.45:.34)*light,1.16*light);
    spray(g,px,py-.079*h,pz,span*.87*body,height,t,
     outset,reach,tile,shade,(bankway?.48:.39)*light,1.22*light);
    if(bankway&&j!==1){
     // Tiny two-sided tips at two outer boughs, not another full crown.
     // Each shares the current tile, batch and LOD; no alpha blending.
     const f=t+.38*((seed>>>18&1)?1:-1), px2=px+cos(f)*span*.46,pz2=pz+sin(f)*span*.46;
     const py2=py+h*(.10+(seed>>>21&3)*.012);
     branch(g,[px,py,pz],[px2,py2+.07*h,pz2],h*.003,h*.0014,f+PI/2,bark);
     spray(g,px2,py2,pz2,span*.39,height*.59,t+.73,-outset*.64,reach*.56,
      tile,(seed>>>13&1)?shade:(type===1?0xffd49c:0xe3efbc),.58*light,1.18*light);
    }
   }
   const top=h*(.49+.12*R()),bend=(R()-.5+lean)*half*.68,twist=(R()-.48)*half*.61;
   for(let j=0;j<2;j++){
    const t=a+.66+j*PI/2;
    spray(g,heart[0],heart[1]-.093*h,heart[2],half*(.95+R()*.28),top,t,
     j?twist:bend,j?-bend:twist,tile,shade,b*.62,b*(1.22+.17*R()))
   }
  }

  function willow(g,x,y,z,h,a,R){
   stats.willows++;
   const trunk=0x9b8062;
   const base=[x,y,z],knee=[x+.047*h*cos(a),y+.196*h,z+.047*h*sin(a)],
     crown=[x+.062*h*cos(a+.46),y+h*.385,z+.062*h*sin(a+.46)];
   stem(g,base,knee,h*.028,h*.022,a,trunk,6);
   stem(g,knee,crown,h*.022,h*.016,a,trunk,6);
   for(let j=0;j<5;j++){
    const t=a+j*2.4,dx=cos(t),dz=sin(t),height=h*(.62+.19*R()),reach=h*(.15+.13*R());
    const fork=[crown[0]+reach*.64*dx-.28*dz,crown[1]+(height-h*.38)*.65,crown[2]+reach*.64*dz+.28*dx],
       tip=[crown[0]+reach*dx,y+height,crown[2]+reach*dz];
    stem(g,crown,fork,h*.0128,h*.008,t,trunk,4);
    stem(g,fork,tip,h*.008,h*.003,t,trunk,3);
    // Awake foliage is sage in shade, with a restrained yellow-green rim.
    const tint=[0xd2e8a3,0xe6efb1,0xd7ebbc,0xd0e3a7,0xe4ebaf][j];
    for(let n=0;n<2;n++){
     spray(g,tip[0],tip[1]-.122*h,tip[2],h*(.17+.062*R()),h*(.27+R()*.09),
      t+n*1.6,.042*h,.077*h,4,tint,.62,1.44);
    }
    for(let n=-1;n<2;n++){
     const u=t+n*.54,drop=min(height-1.16,h*(.36+.38*R()));
     const lip=h*(.054+R()*.119);
     const width=h*(.079+R()*.07);
     const X=tip[0]+cos(u)*lip+n*.053*h*dz,Z=tip[2]+sin(u)*lip-n*.053*h*dx;
     spray(g,X,tip[1]-drop,Z,width*(n===0?.86:.74),drop+.56,u+1.57,
       (R()-.52)*.073*h,lip*.77,7,tint,.69+.31*R(),1.27+.21*R())
    }
   }
   for(let j=0;j<3;j++)spray(g,crown[0],y+h*.59,crown[2],h*.281,h*.47,
    a+j*PI/3,.042*h,.08*h,4,0xe7eecb,.78,1.29);
  }
  // Hero trees along the bank, not in the lake or on the road. Open the
  // southerly, bridge and tower sight lines instead of surrounding the water.
  function bank(trees,Batch,terrain,distance,edge){
   const R=prng(441373);
   for(const t of [.32,.52,1.01,2.38,2.58,3.37,3.63,4.11,5.58,5.85]){
    const dx=cos(t),dz=sin(t)*1.36;
    let x,z,y;
    for(let radius=49;radius<=113;radius+=.63){
     x=358+dx*radius;z=504+dz*radius;y=terrain(x,z);
     if(y>1.84&&edge(x,z)>2)break;
    }
    if(y<1.84||y>3.24||distance(x,z)<17||absBridge(x,z)<12||absGazebo(x,z)<21)continue;
    const key=floor(x/148)*4096+floor(z/148);
    if(!trees.has(key))trees.set(key,new Batch());
    willow(trees.get(key),x,y-.34,z,7.57+R()*3.84,t+PI+(R()-.5)*.78,R)
   }
  }
  function absBridge(x,z){return Math.abs(z-526-(x-366)*.68/6.35)}
  function absGazebo(x,z){return max(Math.abs(x-384),Math.abs(z-470))}
  return {material:mat,plant,advance,bank}
 }
 root.WBSapwood={create,palms,batch}
})(typeof window==='undefined'?globalThis:window);
