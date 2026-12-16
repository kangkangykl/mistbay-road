/* 雾湾公路 · 霜隼 GT9 / FROST
 * Rear-engined short nose, falling glasshouse and an elevated two-element tail.
 * Dimensions in metres in the common unscaled body frame. No imported mesh.
 */
(function(G){
'use strict';
const {sin,cos,abs,sqrt,max,min,PI}=Math, TAU=PI*2;
const replace=(list,points)=>list.splice(0,list.length,...points);
(G.WBCoach ||= {}).gt9={
 base:'rs',sx:.975,sy:1.005,sz:.988,wscl:1,
 color:0xa2a7ac,alloys:0x454d57,caliper:0x176cab,
 name:'FROST GT9',plate:'GT9',
 screenStart:-1.245,screenEnd:1.849,roofEnd:.595,windowStart:-.997,windowEnd:1.115,
 profile({widths,crown,ridge,roofline,roofwidth}){
  replace(widths,[[-2.27,.842],[-2.11,.883],[-1.81,.935],[-1.42,.974],[-1.1,.967],
   [-.68,.939],[-.11,.912],[.32,.916],[.67,.953],[1.04,.992],[1.415,1.003],
   [1.772,.992],[2.03,.952],[2.205,.904],[2.27,.873]]);
  // Raise the centre pressing, with a flatter run up to the wiper plenum.
  // The lowest station rolls into the valance instead of a scooped lip.
  replace(crown,[[-2.27,.548],[-2.19,.601],[-1.987,.661],[-1.81,.690],[-1.61,.707],[-1.272,.719],[-1.10,.763-.430*(.763-.710)/.602],
   [-.995,.754],[-.67,.763],[.15,.753],[.752,.797],[1.158,.832],[1.512,.866],
   [1.823,.845],[2.06,.826],[2.27,.80]]);
  replace(ridge,[[-2.27,.568],[-2.16,.634],[-1.93,.765],[-1.62,.814],[-1.39,.84],[-1.19,.786+.415*(.88-.786)/.615],
   [-1.12,.833],[-.775,.786],[-.25,.779],[.328,.825],[.802,.885],[1.27,.925],
   [1.49,.92],[1.85,.873],[2.066,.84],[2.27,.797]]);
  replace(roofline,[[-1.245,.65],[-1.028,.796],[-.673,1.059],[-.397,1.213],
   [-.219,1.267],[.06,1.299],[.324,1.299],[.56,1.265],[.835,1.197],
   [1.095,1.103],[1.396,.984],[1.66,.905],[1.849,.822]]);
  replace(roofwidth,[[-1.25,.744],[-.81,.694],[-.31,.634],[.015,.624],
   [.38,.623],[.79,.626],[1.158,.604],[1.545,.554],[1.849,.51]]);
 },
 // Front clip: the bonnet, fenders and valance share the SAME vertices.
 // Roll the three-way corners in the cage, before normals are computed.
 // The last ring has exactly the datum and count of the chassis loft.
 nose({B,paint,lite,topN,lns,bonnet,side,end,lerp,lerp3,sm,join}){
  const N=2*(topN.length-1),L=lite?9:24,H=lns.length-1, A=B.buf(paint),base=A.p.length/3;
  const vertex=[],adj=[],fixed=[],index=new Map();
  const id=(i,j,k)=>{
   const key=i+N+(j+(L+1)*k)*(2*N+1);
   if(index.has(key))return index.get(key);
   const h=vertex.length; index.set(key,h);adj.push([]);
   const s=i<0?-1:1,a=abs(i)/N,t=k/H,w=j/L;
   // Ease the rolling shoulder across the crest instead of marching a
   // rectangular grid through the vertical tangent.
   const z=lerp(-2.27,join,w),q=1-(1-a)*(1-a*.72);

   const along=(seq,u)=>{let x=u*(seq.length-1),n=Math.min(seq.length-2,Math.floor(x));return lerp(seq[n],seq[n+1],x-n)};
   const uj=along(topN,a),tj=along(lns,t);
   const u=lerp(q,uj,sm(.20,.96,w)),v=lerp(t,tj,sm(.23,.94,w)),ease=sm(-1.994,join,z);
   const p=bonnet(s,z,u),edge=bonnet(s,z,1),skirt=side(s,z,1),S=side(s,z,v);
   if(k===0){
    if(j===L&&i%2){const n=Math.floor(abs(i)/2);vertex.push(lerp3(bonnet(s,z,topN[n]),bonnet(s,z,topN[n+1]),.5))}
    else vertex.push(p)
   }else if(j){
    const y=lerp(edge[1],skirt[1],v);
    const stomach=.016*Math.sin(PI*v)-.014*sm(.35,.16,y)+.012*sm(.325,.169,y);
    vertex.push(lerp3([edge[0]+s*stomach,y-.012*sm(.316,.151,y),edge[2]],S,ease));
   }else{
    const y=lerp(p[1],skirt[1],t);
    const x=edge[0]*s*lerp(u,a,sm(.025,.52,t)*.51)+.016*sin(PI*t)*u-.014*sm(.35,.16,y)*u;
    const tuck=sm(.42,.244,y);
    const nose=.038*sin(PI*t)*(1-.35*u*u)+.017*sm(.504,.414,y)-.037*tuck;
    const e=end(-1,s*x,y,nose);
    e[2]=lerp(e[2],edge[2],(x/.875)**8*sm(.20,.484,y));
    vertex.push(e);
   }
   fixed.push(j===L||k===H?0:1-sm(.66,.955,w));
   return h
  };
  function quad(a,b,c,d){
    A.i.push(base+a,base+b,base+c,base+a,base+c,base+d);
    adj[a].push(b);adj[b].push(c);adj[c].push(d);adj[d].push(a)
  }
  for(let i=-N;i<N;i++){
   for(let j=0;j<L;j++)quad(id(i,j,0),id(i,j+1,0),id(i+1,j+1,0),id(i+1,j,0));
   for(let k=0;k<H;k++)quad(id(i,0,k),id(i+1,0,k),id(i+1,0,k+1),id(i,0,k+1));
  }
  for(const i of [-N,N])for(let j=0;j<L;j++)for(let k=0;k<H;k++){
    const q=[id(i,j,k),id(i,j+1,k),id(i,j+1,k+1),id(i,j,k+1)];
    quad(...(i<0?q.reverse():q));
  }
  const passes=(count,strength)=>{
    const temp=vertex.map(a=>[...a]);
    for(let p=0;p<count;p++){
     for(let n=0;n<vertex.length;n++){
      if(!fixed[n])continue;
      const row=adj[n],a=vertex[n],b=temp[n],f=fixed[n]*strength;
      let x=0,y=0,z=0;
      for(const i of row){x+=vertex[i][0];y+=vertex[i][1];z+=vertex[i][2]}
      b[0]=lerp(a[0],x/row.length,f);b[1]=lerp(a[1],y/row.length,f);b[2]=lerp(a[2],z/row.length,f);
     }
     for(let n=0;n<vertex.length;n++){const p=vertex[n];vertex[n]=temp[n];temp[n]=p}
    }
  };
  passes(lite?5:26,.70);
  // Seat the lamp on its own inclined plane. Leave a tangent region outside
  // the optical opening so the reflected highlight passes underneath it.
  for(let n=0;n<vertex.length;n++){
    const p=vertex[n];
    const x=abs(p[0]);if(x<.298||p[1]<.355)continue;
    const u=(x-.651)/.137,dy=p[1]-.681-.008*u,dz=p[2]+2.009-.024*u;
    const v=(.728*dy+.685*dz)/(.728*.114+.685*.112),d=(dy*.112-dz*.114)/(.685*.112+.728*.114);
    const r=Math.hypot(u,v),f=(1-sm(1.015,1.94,r))*(1-sm(.123,.214,abs(d)));
    const off=(lerp(-.040,-.002,sm(.768,1.132,r))-d)*f*fixed[n];
    p[1]+=.685*off;p[2]-=.728*off
  }
  passes(lite?1:3,.42);
  for(const p of vertex)A.p.push(...p)
  // Project shutlines on the actual fairing, never on the old control net.
  const endOfDeck=6*(2*N)*(L+H);
  B.onClip=(point,b)=>{
    const [x,y,z]=point;
    let highest=-Infinity;
    if(z<join+.009){
     for(let k=0;k<endOfDeck;k+=3){
      const a=vertex[A.i[k]-base],j=vertex[A.i[k+1]-base],c=vertex[A.i[k+2]-base];
      if(z<min(a[2],j[2],c[2])||z>max(a[2],j[2],c[2])||x<min(a[0],j[0],c[0])||x>max(a[0],j[0],c[0]))continue;
      const dx=x-a[0],dz=z-a[2],sx=j[0]-a[0],sz=j[2]-a[2],tx=c[0]-a[0],tz=c[2]-a[2],det=sx*tz-sz*tx;
      if(abs(det)<1e-10)continue;
      const u=(dx*tz-dz*tx)/det,v=(sx*dz-sz*dx)/det;
      if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)highest=max(highest,a[1]+u*(j[1]-a[1])+v*(c[1]-a[1]));
     }
    }
    return [x,(highest>-1?highest:y)+b,z]
  };

 },
 // Filter along the four edges of each pressed quad. A fan of skinny
 // triangles otherwise leaves diagonal combing in long specular highlights.
 // This changes no positions; hard edges, trim and apertures stay untouched.
 comb({g,skinRanges,seams,sm}){
  const P=g.attributes.position.array, n=g.attributes.normal.array,Q=g.index.array;
  const acc=new Float32Array(n.length),head=[],edge=[],w=[],nodes=new Set();
  const join=(a,b)=>{
    const i=a*3,j=b*3;
    if(P[i+2]>-.79||P[j+2]>-.79)return;
    const cosine=n[i]*n[j]+n[i+1]*n[j+1]+n[i+2]*n[j+2];
    if(abs(cosine)<.69)return;
    nodes.add(i);nodes.add(j);
    head.push(i);edge.push(j);w.push(Math.sign(cosine)*sm(.69,.95,abs(cosine)));
  };
  for(const [a,b] of skinRanges)for(let i=a;i<b;i+=6){
   join(Q[i],Q[i+1]);join(Q[i+1],Q[i+2]);join(Q[i+2],Q[i+5]);join(Q[i+5],Q[i])
  }
  const joints=[];
  for(const ids of seams.values())if(ids.length>1&&nodes.has(ids[0]*3)){
    for(let j=1;j<ids.length;j++){
      const a=ids[0]*3,b=ids[j]*3;
      if(!nodes.has(b))continue;
      const v=n[a]*n[b]+n[a+1]*n[b+1]+n[a+2]*n[b+2];
      if(abs(v)>.90)joints.push([a,b,Math.sign(v)])
    }
  }
  const list=[...nodes];
  for(let pass=0;pass<5;pass++){
   acc.fill(0);
   for(let k=0;k<head.length;k++){
    const i=head[k],j=edge[k],d=w[k];
    acc[i]+=d*n[j];acc[i+1]+=d*n[j+1];acc[i+2]+=d*n[j+2];
    acc[j]+=d*n[i];acc[j+1]+=d*n[i+1];acc[j+2]+=d*n[i+2]
   }
   for(const i of list){
    const d=sm(-.79,-1.04,P[i+2])*.25;
    const x=n[i]+acc[i]*d,y=n[i+1]+acc[i+1]*d,z=n[i+2]+acc[i+2]*d;
    const inv=1/sqrt(max(x*x+y*y+z*z,1e-10));
    n[i]=x*inv;n[i+1]=y*inv;n[i+2]=z*inv
   }
   for(const [a,b,k] of joints){
    const x=n[a]+k*n[b],y=n[a+1]+k*n[b+1],z=n[a+2]+k*n[b+2];
    const inv=1/sqrt(max(x*x+y*y+z*z,1e-10));
    n[a]=x*inv;n[a+1]=y*inv;n[a+2]=z*inv;
    n[b]=n[a]*k;n[b+1]=n[a+1]*k;n[b+2]=n[a+2]*k
   }
  }
 },
 wheelDetail({W,p,w,lite,bright,satin,lathe}){
  if(lite)return;
  // Diamond-cut facets on ten dark, turbine-pitched blades.
  for(let j=0;j<10;j++){
   const row=(delta,depth)=>[[.056,.011,-.009,.001],[.148,.013,-.006,.009],[.228,.009,.009,.014],[.243,.005,.005,.016]]
      .map(([r,a,x,u])=>p(w+x+depth,r,j*.1+u+a*delta));
   W.rows(bright,[row(-1.02,.005),row(-.14,.0081)]);
   W.rows(satin,[row(.07,.0083),row(.988,.0058)]);
  }
  lathe(bright,[[w+.015,.238],[w+.016,.242],[w+.015,.246]],54);
 },
 details(K){
  const {B,lite,paint,trim,ink,satin,bright,optic,ruby,drl,tail,hi,reverseLight,grille,air,meshCore,
    cap,rail,bonnet,side,width,end,stripe,line,port,series,both,lerp,sm,finish}=K;
  const detail=lite?9:25, U=series(detail,t=>t), across=series(lite?25:49,t=>t*2-1);
  const round=series(lite?19:45,t=>t*TAU);
  const size=lite?4:7;
  paint.metalness=lite?.59:.675;paint.roughness=.242;
  if(!lite){paint.clearcoatRoughness=.089;paint.clearcoat=.82}
  // Both lights share a single, transparent, almost colourless lens batch.
  const cover=lite?null:finish(0x8eacc3,.15,.106,{transparent:true,opacity:.136,envMapIntensity:.92,depthWrite:false});
  if(cover){cover.name='GT9 · continuous glass';cover.forceSinglePass=true;
   // Shallow smoked polycarbonate shell. At oblique angles the cover
   // catches the sky; straight on the four projector lenses remain visible.
   cover.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <output_fragment>',`
      float wbCos=clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
      float wbF=pow(1.-wbCos,3.);
      diffuseColor.a=.084+.39*wbF;
      outgoingLight+=.44*totalSpecular;
      #include <output_fragment>`);
   };
  }
  const crystal=lite?optic:finish(0x162536,.45,.107,{envMapIntensity:1.07});
  if(!lite){
   crystal.name='GT9 · bi-aspheric projectors';
   crystal.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <output_fragment>',`
      float fres=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
      vec3 edge=mix(vec3(.002,.009,.019),vec3(.025,.103,.21),fres);
      outgoingLight=outgoingLight*.61+edge;
      #include <output_fragment>`);
   };
  }
  // GT9 Polar / the pressing, the optics and the intake returns all use
  // the same local datums. One shared projector finish, no secondary pass.
  // The lens normal is tilted ~39 degrees upward. The cast bowl below it
  // is recessed by the nose loft before normal generation.
  const ox=.651,oy=.681,oz=-2.009,lw=.137,lh=.114,lz=.112;
  const cell=(s,u,v,d=0)=>[s*(ox+lw*u),oy+ .008*u+lh*v+.685*d,oz+.024*u+lz*v-.728*d];
  const span=series(lite?25:77,t=>t*2-1);
  // Each inlet is a ruled surface: the mouth is wide, the throat narrower
  // and set back, the horizontal centre blades span the full pressure face.
  // A curved lower sill joins all three ducts rather than three raised pods.
  const ductPoint=(s,u,v,d=0)=>{
   const edge=abs(u),corner=edge**10,high=sm(.0,1,v);
   if(!s){
    const x=u*(.353-.018*high),y=lerp(.176+.012*corner,.366-.010*u*u-.019*corner,v);
    return end(-1,x,y,d);
   }
   const x=.418+.164*(u+1)+(.026-.017*u)*high-.006*corner;
   const low=.175+.017*edge**6+.008*u,top=.394+.015*u-.015*corner;
   return end(-1,s*x,lerp(low,top,v),d);
  };
  const lip=[];
  const blade=(x,z,n,m,tail=0)=>{
   const h=.134-.015*(x/.95)**2;
   const row=(d,y)=>[x+d*n,h+y+(y>.025?.013:0)*tail,z+d*m];
   return [row(-.084,.089),row(-.027,.058),row(.008,.049),row(.025,.032),
     row(.05,.022),row(.056,.015),row(.055,.001),row(.041,-.004),row(-.123,-.006)];
  };
  const outer=.717, rim=.043;
  for(const u of span){
   const x=u*outer,z=-2.27+.183*(x/.842)**2-rim;
   lip.push(blade(x,z,.316*u,-1));
  }
  for(const s of both){
   const tail=series(lite?11:27,t=>{
    // C1 turn into the short side return, tangent at both ends.
    const u=1-t,e=.183*(outer/.842)**2-2.27-rim;
    const x=u*u*u*outer+3*u*u*t*.927+3*u*t*t*.898+t*t*t*.909;
    const z=u*u*u*e+3*u*u*t*(e+.078)+3*u*t*t*(-1.936)-1.772*t**3;
    const dx=u*u*(.927-outer)-2*u*t*.029+t*t*.011,dz=u*u*.078+2*u*t*(-1.936-e-.078)+t*t*.164;
    const h=Math.hypot(dx,dz);
    return blade(s*x,z,s*dz/h,-dx/h,t);
   }).slice(1);
   if(s<0)lip.unshift(...tail.reverse());else lip.push(...tail);
  }
  B.rows(air,lip.map(row=>row.slice(0,3)));B.rows(trim,lip.map(row=>row.slice(2,6)));
  B.rows(optic,lip.map(row=>row.slice(5)));B.panel(trim,lip[0]);B.panel(trim,lip.at(-1));
  B.pipe(satin,lip.map(row=>row[5]),.002,4);
  const coreU=series(lite?11:29,t=>t*2-1),coreV=series(lite?4:9,t=>t);
  for(const s of [0,-1,1]){
   const p=(u,v,d)=>ductPoint(s,u,v,d);
   const back=v=>.037+.023*v;
   const rim=v=>.062+.008*v;
   B.rows(meshCore,coreV.map(v=>coreU.map(u=>p(u,v,back(v)))));
   const section=(u,v)=>{
    const t=rim(v),b=back(v);
    return [p(u,v,b-.004),p(u,v,t-.012),p(1.016*u,v*1.034-.017,t),
     p(1.034*u,v*1.067-.033,t+.001),p(1.056*u,v*1.111-.055,t-.004),
     p(1.075*u,v*1.157-.076,t-.012),p(1.114*u,v*1.204-.101,.026),p(1.152*u,v*1.268-.138,-.018)];
   };
   const edge=coreU.map(u=>section(u,0)).concat(coreV.slice(1).map(v=>section(1,v)),
    coreU.slice(1).map(u=>section(-u,1)),coreV.slice(1).map(v=>section(-1,1-v)));
   B.rows(air,edge.map(row=>row.slice(0,3)));
   B.rows(trim,edge.map(row=>row.slice(2,4)));
   B.rows(air,edge.map(row=>row.slice(3,5)));
   B.rows(paint,edge.map(row=>row.slice(4)));
   if(s&&!lite){
    // The stamped shoulder follows the mouth instead of a free-floating bar.
    const ledge=coreU.map(u=>[p(u,.962,.066),p(u,.928,.067),p(u,.91,.057)]);
    B.rows(trim,ledge);
    B.rows(satin,coreU.map(u=>[p(u,.943,.068),p(u,.921,.068)]));
   }
   if(!s){
    for(const v of [.285,.664]){
     B.rows(air,coreU.map(u=>[p(u,v+.113,back(v)+.001),p(u,v+.037,.064),
       p(u,v-.021,.068),p(u,v-.039,back(v)+.001)]));
     if(!lite)B.pipe(satin,coreU.map(u=>p(u,v+.026,.067)),.0023,4)
    }
    for(const u of [-.68,-.33,.33,.68])B.rows(trim,coreV.map(v=>
     [p(u-.02,v,back(v)),p(u-.011,v,back(v)+.012),p(u+.011,v,back(v)+.012),p(u+.02,v,back(v))]));
   }else{
    B.rows(air,coreU.map(u=>[p(u,-.089,.018),p(u,-.038,.07),p(u,.012,.071),p(u,.038,.046)]));
    for(let j=0;j<5;j++){
     const blade=(v,w,d)=>p(-.806+.390*j+.081*v+.018*sin(v*PI)+w,v,d);
     B.rows(ink,coreV.map(v=>[blade(v,-.099,back(v)),blade(v,-.008,rim(v)-.012),
      blade(v,.025,rim(v)),blade(v,.051,rim(v)-.002),blade(v,.093,back(v))]));
     B.rows(air,coreV.map(v=>[blade(v,.03,rim(v)+.001),blade(v,.044,rim(v)+.001)]));
    }
    B.rows(trim,coreU.map(u=>[p(u,.515,.065),p(u,.499,.074),p(u,.427,.073),p(u,.421,.06)]));
   }
  }
  for(const s of both){
   // The satin inner lip sits behind a smoked outer seal. The matrix
   // clusters are quadrilateral facets, not a protruding central cylinder.
   const lens=(u,v,d)=>cell(s,u,v,d);
   const angular=lite?series(25,t=>t*TAU):series(65,t=>t*TAU);
   const circle=(r,h)=>angular.map(a=>lens(cos(a)*r,sin(a)*r,h));
   B.rows(paint,[circle(1.145,-.038),circle(1.081,-.003),circle(1.051,.004),circle(1.021,.008)]);
   B.rows(ink,[circle(1.025,.011),circle(.99,.013),circle(.958,.009),circle(.937,-.006)]);
   B.rows(satin,[circle(.96,.009),circle(.929,.009),circle(.91,.001),circle(.883,-.004)]);
   B.rows(ink,[circle(.924,.003),circle(.853,-.004),circle(.75,-.009),circle(.49,-.014),circle(.001,-.014)]);
   if(!lite){
    B.pipe(satin,circle(.895,.002),.0023,4);
    B.rows(air,[circle(.869,.003),circle(.842,.006),circle(.826,-.004)]);
    // Laser-etched metrology ticks on the aperture ring, not a texture.
    for(let j=0;j<42;j++){
     const a=j*TAU/42;
     const tick=(r,v,d)=>lens(cos(a+v)*r,sin(a+v)*r,d);
     B.rows(j%7?satin:bright,[.825,j%7?.853:.876].map(r=>[tick(r,0,.005),tick(r,.021,.005)]));
    }
    B.pipe(air,circle(.799,-.001),.0033,5);
    for(const a of [.22,2.07,3.42,5.22]){
     const arc=(r,d)=>series(11,t=>lens(r*cos(a+.64*t),r*sin(a+.64*t),d));
     B.rows(satin,[arc(.868,.006),arc(.834,.005),arc(.81,.001)]);
    }
    const bridge=series(17,t=>.783*(2*t-1));
    B.rows(air,bridge.map(x=>[lens(x,-.052,-.009),lens(x,-.035,.009),lens(x,.039,.008),lens(x,.055,-.01)]));
    B.rows(satin,bridge.map(x=>[lens(x,.002,.009),lens(x,.014,.009)]));
   }
   for(const dx of [-1,1])for(const dy of [-1,1]){
    const point=(u,v,h)=>lens(dx*u,dy*v,h);
    const face=(r,d)=>[[.075,.085],[.548,.085],[.585,.146],[.554,.264],[.426,.419],
      [.117,.42],[.074,.36],[.075,.085]].map(([x,y])=>point(.306+(x-.306)*r,.249+(y-.249)*r,d));
    B.rows(air,[face(1.09,-.01),face(1.02,.009),face(.93,.01)]);
    B.rows(satin,[face(.93,.01),face(.79,.002)]);
    if(lite)B.rows(optic,[face(.81,.003),face(.61,.009),face(.22,.012),face(.004,.012)]);
    else{
     B.rows(ink,[face(.81,.002),face(.54,-.005),face(.001,-.004)]);
     // Ring, black baffle, collector and asphere have separate depth and
     // material responses. The pale crescent belongs to a recessed reflector.
     const ring=(r,d,a0=0,len=TAU,n=21)=>series(n,t=>point(.295+.178*r*cos(a0+len*t),.242+.136*r*sin(a0+len*t),d));
     B.rows(air,[ring(1.02,.003),ring(.98,.014),ring(.924,.014),ring(.886,.009)]);
     B.rows(satin,[ring(.936,.014),ring(.892,.013),ring(.815,.009)]);
     B.rows(ink,[ring(.833,.009),ring(.708,.009),ring(.651,.006)]);
     B.rows(crystal,[ring(.699,.008),ring(.625,.015),ring(.445,.02),ring(.25,.022),ring(.001,.023)]);
     B.rows(bright,[ring(.745,.012,.37,1.43,9),ring(.797,.012,.37,1.43,9)]);
     const x=.532;
     B.rows(satin,[.121,.165,.204].map((v,i)=>[point(x-.061,v,.009),point(x-.013,v,.008)]));
    }
    const sig=(t,h,d)=>point(.132+.36*t,.552-.097*t*t+h,d);
    const sweep=series(lite?4:9,t=>t);
    B.rows(satin,sweep.map(t=>[sig(t,-.066,.002),sig(t,-.055,.013),sig(t,.073,.012),sig(t,.087,.003)]));
    B.rows(drl,sweep.map(t=>[sig(t,-.044,.014),sig(t,.038,.014),sig(t,.049,.009)]));
    if(!lite){
     for(let j=0;j<5;j++){
      const t=.089+j*.195;
      B.rows(satin,[sig(t,.031,.015),sig(t+.014,.03,.015)].map((p,idx)=>[p,sig(t+.014*idx,-.031,.015)]))
     }
     B.rows(drl,sweep.map(t=>[sig(t,.094,.011),sig(t,.113,.01)]));
    }
   }
   if(cover){
    B.rows(cover,[circle(.953,.012),circle(.872,.022),circle(.681,.029),
     circle(.515,.032),circle(.276,.036),circle(.001,.038)]);
    // Carry each door shutline around the rolled shoulder and into the black
    // lower window seal; the shared skin owns the line below the shoulder.
    for(const z of [-.871,.409]){
     const crease=series(16,t=>{
      const q=bonnet(s,z,1-.076*t*t,.0028*t);
      q[0]+=s*.0038*(1-t);
      return q;
     });
     crease.push(rail(s,z,.984,.015),rail(s,z,.94,.026));
     B.pipe(ink,crease,.0031,5);
    }
   }
   const lid=(z,q,h)=>B.onClip(bonnet(s,z,q),h+(lite?.011:0));
   const bonnetRun=(lite?series(16,t=>t):U).map(t=>lid(lerp(-2.174,-1.036,t),.393+.233*t-.03*sin(PI*t),.00175));
   if(!lite)B.pipe(ink,bonnetRun,.00205,4);
   if(!lite)B.pipe(ink,U.map(t=>lid(-2.174-.031*(1-t**6),.393*t,.00135)),.00205,4);
   if(!lite){
    B.pipe(bright,U.map(t=>lid(lerp(-2.158,-1.026,t),.381+.183*t,.0031)),.0016,4);
    // Frost chevron, stamped into the bonnet instead of floating on a fascia.
    B.panel(satin,[lid(-2.154,0,.004),lid(-2.099,.052,.004),lid(-2.111,.012,.004),lid(-2.103,0,.004)]);
    B.pipe(bright,[lid(-2.155,0,.006),lid(-2.1,.052,.006),lid(-2.111,.012,.006)],.0027,5);
    // Smoked glass roof bounded by bright painted rails.
    B.grid(optic,12,12,(u,v)=>cap(lerp(-.224,.583,v),s*u*(.842-.063*v*v),.003));
    B.pipe(trim,U.map(t=>cap(lerp(-.225,.584,t),s*(.846-.063*t*t),.004)),.005,5);
   }

   // A sculpted rear-quarter NACA intake turned inward between the door
   // and the open wheel arch; its upper edge follows the engine shoulder.
   const duct=(u,v,h=.017)=>{
    const z=.551+.31*u-.027*v+.033*sin(PI*v);
    const start=.118+.012*u-.051*sin(PI*u);
    const endV=.616-.299*u+.022*sin(PI*u);
    return side(s,z,lerp(start,endV,v),h);
   };
   const cross=[0,.16,.34,.56,.79,1];
   B.rows(grille,U.map(t=>cross.map(v=>duct(t,v,.015))));
   B.rows(ink,U.map(t=>[duct(t,0,.032),duct(t,.16,.018),duct(t,.573,.017)]));
   B.rows(air,cross.map(v=>[duct(.95,v,.015),duct(.99,v,.037),duct(1.014,v,.029)]));
   B.pipe(trim,U.map(t=>duct(t,.008,.034)),.011,size);
   B.pipe(trim,cross.map(v=>duct(.002,v,.021)),.007,5);
   B.pipe(satin,U.map(t=>duct(t,1,.021)),.006,size);
   B.pipe(paint,U.map(t=>duct(1.011,t,.034)),.012,size);
   if(!lite){
    for(let j=0;j<3;j++)B.pipe(air,U.map(t=>duct(.07+.86*t,.24+j*.20,.023)),.003,4);
    // A flowing rocker blade mimics the upward sweep of the cooling duct.
    B.rows(paint,U.map(t=>{
     const z=lerp(-.912,.913,t),y=.155+.049*sm(.24,.93,z);
     return [[s*(width(z)-.012),y+.046,z],[s*(width(z)+.016),y+.018,z],
      [s*(width(z)+.041),y+.002,z],[s*(width(z)+.045),y-.015,z]]
    }));
    B.pipe(bright,U.map(t=>{
     const z=lerp(-.911,.912,t);
     return [s*(width(z)+.046),.154+.049*sm(.24,.93,z),z];
    }),.0027,5);
    for(const z of [-.912,.913]){
     const y=.155+.049*sm(.24,.93,z),w=width(z);
     B.panel(trim,[[s*(w-.029),y+.047,z],[s*(w+.016),y+.018,z],
       [s*(w+.041),y+.002,z],[s*(w+.045),y-.015,z],[s*(w-.029),y-.016,z]]);
    }
    // Three tapered relief louvres in the front arch. The blades and the
    // shadow line follow the painted crown instead of floating beside it.
    for(let k=0;k<3;k++){
     const f=(u,v,h)=>{
      const r=.747+(.162-.012*k)*u,z=-1.563+.065*k+.035*u+.041*v*(.23+.77*sin(PI*u)**.49);
      return bonnet(s,z,r,h);
     };
     const beam=series(11,t=>t);
     const aperture=beam.map(u=>[f(u,0,-.003),f(u,0,.003),f(u,.32,.004),f(u,.69,.004),f(u,1,.003),f(u,1,-.003)]);
     B.rows(ink,aperture);B.panel(ink,aperture[0]);B.panel(ink,aperture.at(-1));
     B.rows(satin,beam.map(u=>{
      const d=.003+.006*sin(PI*u);
      return [f(u,.17,-.003),f(u,.21,.005),f(u,.40,d),f(u,.53,d+.002),f(u,.65,.005),f(u,.71,-.003)];
     }));
    }
   }
  }
  // GT9 | layered short-tail casting. The pressings are all sampled in the
  // same tangent frame as the shell, *before* the common corner fillet.
  const arcN=series(lite?13:29,t=>t),half=series(lite?18:43,t=>t),step=lite?4:6;
  const sculpt=(s,u,y,d)=>{
   const z=2.27-max(0,u-.873),edge=bonnet(1,z,1)[1];
   let w;
   if(y<=edge){
    const base=side(1,z,1)[1];
    w=side(1,z,(edge-y)/max(.001,edge-base))[0];
   }else{
    let lo=.808,up=1;
    for(let i=0;i<10;i++){const m=(lo+up)/2;if(bonnet(1,z,m)[1]>y)lo=m;else up=m}
    w=width(z)*up;
   }
   const bend=sm(.739,.968,u),sweep=min(1,u/.873);
   const x=s*(min(.873,u)+(w-.873)*sm(.593,.873,u)+d*sin(bend*PI*.5));
   return [x,y,K.warp(z,sweep)+d*cos(bend*PI*.5)];
  };
  for(const s of both){
   // Low engine-cover plenum. Each cooling vane turns down into the grille.
   const deck=(u,v,h)=>bonnet(s,1.815+.305*v+.035*u*u,(.034+.403*u)*(.98-.046*v),h);
   B.grid(grille,lite?5:14,5,(u,v)=>deck(u,v,.007));
   for(const v of [0,1])B.pipe(trim,arcN.map(u=>deck(u,v,.007)),.006,step);
   const slots=lite?7:13;
   for(let j=0;j<slots;j++){
    const u=(j+.42)/slots;
    B.rows(air,series(lite?4:8,v=>{
     const a=.009+.016*sin(v*PI),b=u+.043;
     return [deck(u,v,.007),deck(u+.009,v,a),deck(b-.007,v,a+.002),deck(b,v,.006)];
    }));
   }
   if(!lite){
    B.pipe(trim,arcN.map(t=>bonnet(s,1.79+.428*t,.462+.023*t,.003)),.0026,4);
    B.pipe(trim,arcN.map(t=>bonnet(s,2.218+.017*sin(t*PI),.485*(1-t),.002)),.0026,4);
   }
   // Two swept-back cheeks, mounted deep into the lid and the wing saddle.
   const foot=[ [.798,1.904,.055],[.84,1.905,.049],[.856,1.937,.039],
    [.891,2.013,.025],[.935,2.036,.024],[.965,2.028,.031],[.977,2.175,.032],
    [.943,2.163,.029],[.901,2.106,.021],[.865,2.139,.035],[.841,2.189,.047],[.787,2.186,.051] ];
   const ankle=(j,r)=>{const [y,z,w]=foot[j];return [s*(.413+w*r+.074*(y-.87)),y,z]};
   const posts=r=>foot.map((a,j)=>ankle(j,r));
   const pL=posts(-1),pR=posts(1);
   B.band(trim,[...pL,pL[0]],[...pR,pR[0]]);
   for(const f of both){
    B.rows(air,series(6,(_,j)=>[ankle(j,f),ankle(11-j,f)]));
    if(!lite){B.orb(satin,s*(.416+.024*f),.919,2.069,.005,.009,.009,7)}
   }
   B.box(trim,s*.417,.956,2.091,.073,.031,.145);
  }
  const foil=across.map(u=>{
   const d=u*u, x=.815*u, y=.946+.017*d+.027*d*d,z=2.112-.156*d;
   const tip=1-.26*d*d, f=(h,q)=>[x,y+h*tip,z+q*tip];
   return [f(.013,-.145),f(.025,-.142),f(.036,-.105),f(.041,-.045),f(.048,.061),
    f(.061,.137),f(.059,.15),f(.037,.149),f(.02,.122),f(.008,.066),f(.002,-.033),f(.006,-.125),f(.013,-.145)];
  });
  B.rows(paint,foil.map(q=>q.slice(0,8)));B.rows(optic,foil.map(q=>q.slice(7)));
  for(const i of [0,foil.length-1])B.panel(paint,foil[i].slice(0,-1));
  B.pipe(trim,foil.map(q=>q[7]),.004,step);
  const stop=(u,y,d)=>[.241*u,.975+y+.002*u*u,2.257+d-.014*u*u];
  B.rows(trim,across.map(u=>[stop(u,.013,0),stop(u,.011,.007),stop(u,-.009,.007),stop(u,-.012,-.028)]));
  B.pipe(ruby,across.map(u=>stop(.965*u,.003,.008)),.006,5);
  B.band(hi,across.map(u=>stop(.944*u,.008,.015)),across.map(u=>stop(.944*u,-.002,.015)));
  // The tail light is not a decal: a bowed, recessed optical bench continues
  // out onto the shoulder. The dark seal and glass taper away together.
  for(const s of both){
   const blade=(u,v,d)=>{
    const q=sm(.408,.804,u),f=1-sm(.902,1.04,u);
    const y=.704+.011*u*u+.006*q-.024*sm(.831,1.06,u);
    return sculpt(s,u,y+((.035+.02*q)*v-.009*q)*(.14+.86*f),d*(1-.37*sm(.752,.952,u)));
   };
   const outer=half.map(t=>1.04*t);
   const seal=outer.map(u=>[blade(u,-1.09,-.007),blade(u,-1.08,.031),blade(u,-.97,.042),
      blade(u,-.71,.04),blade(u,.61,.038),blade(u,.902,.044),blade(u,1.001,.041),blade(u,1.08,.034),blade(u,1.12,-.008)]);
   B.rows(ink,seal);B.panel(ink,seal.at(-1));
   B.rows(optic,outer.map(u=>[blade(u,-.97,.043),blade(u,-.8,.047),blade(u,-.3,.044),blade(u,.9,.043)]));
   B.rows(ruby,outer.map(u=>[blade(u,-.24,.044),blade(u,.22,.051),blade(u,.52,.046)]));
   const strip=(m,u0,u1,v0,v1,d,n)=>B.rows(m,series(n,t=>{
    const u=lerp(u0,u1,t);return [blade(u,v0,d),blade(u,v1,d)]
   }));
   strip(tail,0,1.018,.059,.442,.053,half.length);
   strip(tail,.481,.976,-.705,-.63,.053,lite?10:23);
   if(!lite) {
    strip(satin,.022,.964,.84,.889,.048,36);
    strip(air,.137,.804,-.82,-.747,.049,24);
    strip(satin,.252,.425,-.61,-.40,.049,9);
    strip(reverseLight,.255,.422,-.644,-.363,.051,9);
    for(let j=0;j<5;j++)strip(trim,.276+.031*j,.278+.031*j,-.70,-.29,.052,2);
   }
   const cells=lite?5:11;
   for(let j=0;j<cells;j++){
    const u=.481+.425*j/cells,w=.334/cells;
    const led=(m,b,h)=>B.rows(m,[[u+.012,-.59],[u,-.097]].map(([t,v])=>[blade(t,v,h),blade(t+b*w,v,h)]));
    led(ruby,1,.048);led(hi,.78,.052);
    // Scalloped running filaments live below the full stop cells.
    if(!lite){
     const l=.105+.147*j/cells;
     B.rows(tail,[[u+.011,-.565],[u+.008,-.565+l]].map(([a,v])=>[blade(a,v,.050),blade(a+.704*w,v,.050)]));
    }
   }
   if(cover)B.rows(cover,outer.map(u=>[blade(u,-.966,.043),blade(u,-.764,.055),
    blade(u,-.14,.059),blade(u,.579,.057),blade(u,.894,.045)]));
   // Flush folded spoiler land above each brake cluster, and rolling
   // quarter panels below. Leave the shared registration plate fully clear.
   const flange=half.map(t=>{
    const u=.835*t,q=bonnet(s,2.27,u/.873);
    return [q,[s*u,q[1]+.001,q[2]+.009],blade(u,1.19,.029),blade(u,1.036,.034)];
   });
   B.rows(paint,flange);B.panel(paint,flange.at(-1));
   const panel=half.map(t=>{
    const u=1.19*t,e=sm(.19,.396,u),f=1-sm(.796,1.19,u);
    const p=(y,d)=>sculpt(s,u,y,(d+.006*e)*f-.005*(1-f));
    const lip=blade(min(u,1.04),-1.09,.032);
    if(u>1.04)lip.splice(0,3,...p(.68-.036*(u-1.04)/.15,.014));
    return [lip,p(.624-.012*e,.035),p(.609-.016*e,.031),p(.576-.006*e,.031+.004*e),
     p(.539,.029+.012*e),p(.495,.028+.022*e),p(.433,.029+.029*e),p(.409,.035+.02*e),
     p(.371,.047),p(.325,.033),p(.299,-.014)];
   });
   B.rows(paint,panel);
  }
  // Moulded surround for the shared number plaque, inset satin reveal.
  const shield=(r,d)=>round.map(a=>end(1,.267*r*Math.sign(cos(a))*abs(cos(a))**.286,
   .481+.082*r*Math.sign(sin(a))*abs(sin(a))**.406,d));
  B.rows(paint,[shield(1.43,.022),shield(1.238,.044),shield(1.146,.047),shield(1.04,.045)]);
  B.rows(air,[shield(1.04,.045),shield(1,.044),shield(.965,.041),shield(.95,.028)]);
  for(const s of both){
   // Side spill slots turn the corner before fading into the wheel shoulder.
   const exit=(u,v,d)=>{
    const y=.5+.084*v+.017*u;
    return sculpt(s,.919+.109*(u-.138*v)*(1-.11*v),y,d+.014*(1-u)+.01*(1-sm(.35,1.25,u)));
   };
   const lip=(r,d)=>round.map(a=>exit(r*Math.sign(cos(a))*abs(cos(a))**.55,
    r*Math.sign(sin(a))*abs(sin(a))**.631,d));
   B.rows(paint,[lip(1.31,.004),lip(1.17,.031),lip(1.106,.043),lip(1.01,.047)]);
   B.rows(trim,[lip(1.01,.047),lip(.973,.045),lip(.89,.039),lip(.844,.035)]);
   B.rows(meshCore,[.85,.73,.62,.51,.4,.29,.18,.07,.003].map(r=>lip(r,.036)));
   for(let j=0;j<3;j++)B.rows(air,series(lite?5:12,t=>{
    const u=(t-.5)*1.47,v=.43*(j-1);
    return [exit(u,v+.11,.037),exit(u,v+.02,.049),exit(u,v-.053,.051),exit(u,v-.084,.037)];
   }));
   // An organic lower valance has two raised exhaust shoulders and a recessed
   // centre. Embedded return flanges hide all seams at grazing camera angles.
   const base=half.map(t=>{
    const u=.987*t,f=sm(.292,.621,u)*(1-sm(.78,.977,u)),j=sm(.81,.984,u);
    const top=.337+.067*f-.085*j;
    const path=(y,d)=>sculpt(s,u,y,d*(1-.43*j)-.056*sm(.917,.987,u)+.024*sm(.79,.876,u)*(1-sm(.899,.948,u)));
    return [path(top+.037,.029),path(top+.012,.066),path(top+.004,.071),path(top-.007,.064),
     path(top-.017,.058),path(.234,.053),path(.166,.091),path(.15,.094),path(.124,.093),path(.103,.034),path(.104,-.08)];
   });
   B.rows(paint,base.map(p=>p.slice(0,3)));B.rows(trim,base.map(p=>p.slice(2,8)));
   B.rows(optic,base.map(p=>p.slice(7)));B.panel(trim,base.at(-1));
   B.pipe(air,base.map(p=>p[7]),.004,step);
   B.rows(meshCore,series(lite?9:21,t=>{
    const x=s*.415*t;
    return [end(1,x,.318+.021*t*t,.06),end(1,x,.251-.009*t*t,.06)];
   }));
   if(!lite){
    B.pipe(air,arcN.map(t=>end(1,s*t*.409,.327+.024*t*t,.062)),.0045,4);
    B.pipe(trim,arcN.map(t=>end(1,s*t*.416,.251-.009*t*t,.061)),.004,4);
    for(const q of [.363,.681]){
     const r=sculpt(s,q,.48,.063);B.orb(air,...r,.011,.011,.004,7);B.orb(paint,r[0],r[1],r[2]+.002,.009,.009,.005,7);
    }
   }
   const reflector=series(lite?6:10,t=>sculpt(s,.469+.253*t,.431+.025*t-.008*sin(t*PI),.069));
   B.pipe(ink,reflector,t=>.011+.004*sin(t*PI),step);
   B.pipe(ruby,reflector.map(([x,y,z])=>[x,y,z+.009]),.008,step);
   // Two oval rolled titanium outlets, with a black second wall, lip and
   // inset internal tubes, separately seated into each curved nacelle.
   const ring=(r,d)=>round.map(a=>{
    const x=.618+.133*r*Math.sign(cos(a))*abs(cos(a))**.789;
    return end(1,s*x,.266+.073*r*Math.sign(sin(a))*abs(sin(a))**.917+.065*(x-.618),d);
   });
   B.rows(trim,[ring(1.48,.042),ring(1.432,.064),ring(1.305,.081),ring(1.152,.084)]);
   B.rows(ink,[ring(1.154,.084),ring(.97,.075),ring(.001,.075)]);
   B.rows(satin,[ring(1,.076),ring(1,.098),ring(.957,.107),ring(.89,.108),ring(.844,.104)]);
   B.rows(air,[ring(.844,.104),ring(.831,.099),ring(.797,.079)]);
   if(!lite){
    B.pipe(bright,ring(.931,.108),.002,5);
    for(const f of both){
     const inside=(r,d)=>round.map(a=>end(1,s*(.618+.051*f+.047*r*cos(a)),.266+.047*r*sin(a),d));
     B.rows(air,[inside(1,.076),inside(1,.095),inside(.94,.096),inside(.92,.076)]);
    }
   }
   // Trailing diffuser fences tuck into the aero tray rather than projecting
   // through the ground. Each strake is a fully closed polyhedron.
   for(const x of [.096,.264,.395]){
    const blade=k=>[[-.017,.116,.067],[.019,.102,.092],[.041,.137,.135],[.032,.202,.129],[.017,.24,.076],[-.011,.204,.045]]
      .map(([dx,y,d])=>end(1,s*(x+dx*x+k),y,d));
    const a=blade(-.006),b=blade(.006);
    B.panel(air,a);B.panel(air,b);B.band(trim,[...a,a[0]],[...b,b[0]]);
    if(!lite)B.band(satin,blade(-.003).slice(2,5).map(([u,v,z])=>[u,v,z+.0015]),blade(.003).slice(2,5).map(([u,v,z])=>[u,v,z+.0015]));
   }
  }
 }
};
})(window);
