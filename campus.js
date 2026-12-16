/* 雾湾公路 10 · 南信大。封闭虚构场地，综合校园手绘图与校方资料创作，非实测路线。 */
(function(root){
 'use strict';
 const {PI,abs,min,max,round,cos,sin,hypot,floor}=Math, TAU=2*PI;
 const plan=[
 [1350,402],[1250,402],[1178,484],[1057,519],[928,501],[829,562],[674,563],[545,559],[445,640],[310,665],
 [313,801],[205,877],[92,776],[96,645],[139,530],[54,417],[99,277],[260,250],[330,322],[410,408],
 [570,384],[673,397],[806,351],[942,329],[937,215],[1051,141],[1183,174],[1275,111],[1418,122],[1514,210],[1542,361],[1450,402]];
 const lake=(x,z)=>min(hypot((x-358)*1.2,(z-504)*.78)-70+4*cos(.073*z)+3*sin(.096*x),hypot((x-396)*1.08,z-552)-42,hypot((x-338)*1.25,z-437)-40);
 const spec={
   title:'南信大',controls:plan.map(([x,z])=>[x,3.5,z]),water:lake,
   zones:m=>[[0,'东苑东门'],[m[1],'气象楼'],[m[4],'风云操场'],[m[6],'图书馆'],[m[8],'天鹅湖南岸'],[m[10],'西苑操场'],[m[14],'西苑学舍'],[m[18],'天鹅湖'],[m[20],'长望塔'],[m[23],'东苑市集'],[m[27],'体育馆'],[m[30],'东苑东门']],
   paint:build
 };
 function create(scene,renderer){
  const t=root.WBRoutes.designed(spec,scene,renderer);
  // Cosmetic shoulder height only. No change to centreline, controls, timing or traction.
  t.kerbAt=(s,d)=>{
   if(!Number.isFinite(s)||!Number.isFinite(d))return 0;
   s-=floor(s/t.length)*t.length;d=abs(d);
   if(s>420&&s<t.length-138||d<=6.31||d>=6.638)return 0;
   return .027*min(1,(d-6.31)/.073,(6.638-d)/.073);
  };
  return t;
 }
 root.WBCampus={create};
 function build(c){
  const {T,scene,renderer,track,at,L,terrain,plant,rand,rnd,noise,hash,add,local,move,xyz,point,canvas,texture,Batch,solid,mat,stone,beam,cylinder,col}=c;
  const base=3.21,P=(x,z,y=base,yaw=0)=>local(x,y,z,yaw),m=move,v=xyz;
  const clay=0x994939,ivory=0xe7e0cc,steel=0x425461,glass=0x536e7f,grey=0xb3b6af,black=0x25343e,blue=0x226497,amber=0xb38245,green=0x4c6735;
  const layers=new Map(),nearTrees=[];
  function group(p,tier=0){
   const grid=tier===0?210:135,k=[tier,floor(p.x/grid),floor(p.z/grid)].join(':');
   if(!layers.has(k))layers.set(k,{g:new Batch(),tier});
   return layers.get(k).g;
  }
  const B=(g,p,x,y,z,w,h,d,tone,ang=0)=>g.box(m(p,x,y,z,ang),w,h,d,tone,1);
  const line=(g,p,a,b,w,tint)=>beam(g,v(p,...a),v(p,...b),w,tint);
  const roundel=(g,p,x,y,z,r,t,h,c,n=18)=>cylinder(g,m(p,x,y,z),r,t,h,c,n);
  const slab=(g,p,x,y,f,w,h,t,uv=1,vv=1)=>g.face(v(p,x-w/2,y,f),v(p,x+w/2,y,f),v(p,x+w/2,y+h,f),v(p,x-w/2,y+h,f),t,uv,vv);
  function ground(p,w,d,tone,y=.092){
   const q=group(p);q.face(v(p,-w/2,y,-d/2),v(p,w/2,y,-d/2),v(p,w/2,y,d/2),v(p,-w/2,y,d/2),tone);
  }
  function label(p,w,h,l,s='',paper='#f0e9d7',ink='#172b42',kind=0){
   const W=w>21?2048:w>9?1024:512,H=max(64,round(W*h/w)),a=canvas(W,H);a.fillStyle=paper;a.fillRect(0,0,W,H);
   a.strokeStyle=ink;a.lineWidth=max(.9,H*.011);a.strokeRect(.022*H,.022*H,W-.044*H,H-.044*H);
   a.textAlign='center';a.textBaseline='middle';a.fillStyle=ink;
   const size=round(min(W*.93/l.length,H*(s?.60:.76)));
   a.font='bold '+size+'px '+(kind?'KaiTi, STKaiti, SimSun':'"Microsoft YaHei",sans-serif');
   const sp=min(W/(l.length+.65),size*1.36);
   [...l].forEach((ch,k)=>a.fillText(ch,W/2+(k-(l.length-1)/2)*sp,H*(s?.397:.535),sp*.99));
   if(s){a.font='600 '+round(min(H*.158,W*1.5/s.length))+'px Arial';a.fillText(s,W/2,H*.815,W*.943)}
   const g=new Batch();slab(g,p,0,0,0,w,h,0xffffff);const q=texture(a);q.wrapS=q.wrapT=T.ClampToEdgeWrapping;
   g.emit(mat({map:q}),1,320);
  }
  function glazing(){
   const u=128,b=canvas(1024,1024);
   for(let r=0;r<8;r++)for(let i=0;i<8;i++){
    const x=i*u,y=r*u;
    b.fillStyle='#c2c3b9';b.fillRect(x,y,u,u);b.fillStyle='#9a9b95';b.fillRect(x,y,u,5);b.fillStyle='#394952';b.fillRect(x+4,y+6,120,103);
    const sky=b.createLinearGradient(0,y,0,y+94);sky.addColorStop(0,'#668497');sky.addColorStop(.55,'#8ea8bb');sky.addColorStop(1,'#334955');
    b.fillStyle=sky;b.fillRect(x+9,y+9,110,95);
    if(rnd()<.6){b.fillStyle='rgba(13,31,46,'+rand(.1,.47)+')';b.fillRect(x+9,y+9,110,95)}
    b.fillStyle='rgba(241,241,220,'+rand(.04,.48)+')';b.fillRect(x+9,y+10,rand(7,47),93);b.fillRect(x+80,y+11,39,rand(14,80));
    for(let j of [35,62,90]){b.fillStyle='#a9b9bc';b.fillRect(x+j,y+6,3,100)}
    b.fillStyle='#b8c7c5';b.fillRect(x+6,y+30,115,3);b.fillStyle='#e1e2d6';b.fillRect(x+2,y+109,124,5);b.fillStyle='#7d847e';b.fillRect(x,y+114,128,4);
   }
   const map=texture(b);return mat({map,emissiveMap:map,emissive:0x9fb8c6,emissiveIntensity:.68,polygonOffset:true,polygonOffsetFactor:-1.1,polygonOffsetUnits:-1});
  }
  const gl=glazing();gl.emissiveIntensity=.36;
  function building(p,w,d,n,side=ivory,floorH=3.56,details=1){
   const a=group(p),b=group(p,1),g=group(p,2),H=n*floorH;
   B(a,p,0,-.13,0,w,H+.13,d,side);B(a,p,0,0,0,w+.28,.61,d+.28,0x777b77);B(a,p,0,H,0,w+.56,.54,d+.56,steel);B(a,p,0,H+.46,0,w+.66,.25,d+.66,grey);
   for(let i=0;i<4;i++){
    const q=m(p,0,0,0,i*PI/2),u=i%2?d:w,z=(i%2?w:d)*-.5,cols=max(2,round((u-2)/3.73));
    slab(b,q,0,.69,z-.091,u-1.84,H-.93,side===0xd8c5a6||side===0xd3cbba?(i%2?0xb7bbaa:0xffe5bd):i%2?0xbec8c8:0xe7ebf1,cols/8,n/8);
    if(!details)continue;
    for(let k=0;k<=cols;k+=i%2?2:3)B(g,q,(k/cols-.5)*(u-1.84),.29,z-.12,.42,H-.1,.44,side);
    for(let k=1;k<n;k+=2)B(g,q,0,k*floorH+.08,z-.17,u,.24,.54,side);
   }
   for(let i=0;i<min(5,n);i++)B(g,p,rand(-.39,.39)*w,H+.7,rand(-.33,.33)*d,2.7,1.12,1.9,grey);
   return H+.69;
  }
  function dome(p,r,type){
   const geo=new T.IcosahedronGeometry(r,5),mesh=add(geo,new T.MeshStandardMaterial({color:0xf4f5ee,roughness:.65,metalness:.04,flatShading:true}),1);
   mesh.position.set(p.x,p.y,p.z);mesh.name=type+' · 雷达罩';mesh.castShadow=true;
   const shell=new T.IcosahedronGeometry(r*1.002,4),net=new T.LineSegments(new T.WireframeGeometry(shell),new T.LineBasicMaterial({color:0x7492a0,transparent:true,opacity:.23,depthWrite:false}));
   shell.dispose();net.position.copy(mesh.position);scene.add(net);
  }
  // Five tall central cloud columns + two pairs flanking the teaching entrance.

  // Relief: a two-layer cloud frieze engraved in peach granite. Texture tiles end to end.
  // The height field, not baked screen-space colour, provides raking shadows on each shaft.
  function carvedGranite(){
   const W=768,H=768,b=canvas(W,H),d=canvas(W,H),pic=b.createImageData(W,H);
   const data=pic.data;
   for(let j=0;j<H;j++){
    for(let i=0;i<W;i++){
     const k=4*(j*W+i),f=hash(i,j),warm=hash(i*.31,j*.23),n=(f-.5)*34+(noise(i*.04,j*.04)-.5)*7;
     const fleck=f<.021?-38:f>.983?27:0;
     data[k]=190+n+fleck;data[k+1]=165+n+fleck+8*warm;data[k+2]=147+n+fleck+11*warm;data[k+3]=255;
    }
   }
   b.putImageData(pic,0,0);d.fillStyle='#888';d.fillRect(0,0,W,H);
   function relief(ctx,x,y,s,offset,width,c){
    ctx.save();ctx.translate(x,y+offset);ctx.scale(s,s);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineJoin=ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(-162,58);ctx.bezierCurveTo(-108,17,-107,65,-54,40);ctx.bezierCurveTo(-134,41,-123,-12,-79,-13);
    ctx.bezierCurveTo(-93,-51,-23,-84,7,-48);ctx.bezierCurveTo(19,-79,89,-68,81,-24);
    ctx.bezierCurveTo(131,-27,131,50,61,35);ctx.bezierCurveTo(41,30,26,10,41,-4);ctx.bezierCurveTo(63,-23,84,13,62,14);
    ctx.moveTo(-146,67);ctx.bezierCurveTo(-68,30,-71,95,38,40);ctx.bezierCurveTo(9,39,-39,4,-19,-26);
    ctx.bezierCurveTo(-9,-44,28,-39,13,-6);ctx.bezierCurveTo(3,8,-18,-7,0,-18);
    ctx.moveTo(-45,-28);ctx.bezierCurveTo(-67,-23,-34,19,-73,14);ctx.bezierCurveTo(-87,12,-80,-4,-72,3);
    ctx.stroke();ctx.restore();
   }
   for(let j=-1;j<5;j++)for(let i=-1;i<4;i++){
    const s=.77+.096*cos(i*TAU/3+j*PI/2),x=130+i*256+(j&1)*130,y=95+j*192;
    relief(b,x,y,s,2.2,8,'rgba(65,51,43,.54)');relief(b,x,y,s,-2.5,4.4,'rgba(255,242,214,.66)');
    relief(d,x,y,s,0,12,'#444');relief(d,x,y,s,0,6,'#ccc');
   }
   const M=new T.MeshStandardMaterial({map:texture(b),vertexColors:true,roughness:.84,metalness:0,bumpMap:texture(d,false),bumpScale:.013,envMapIntensity:.21,side:T.DoubleSide});
   M.name='HQ:如意云纹·浅浮雕';return M;
  }
  function gateDetail(p){
   const l=new Batch(),trim=new Batch(),wall=new Batch(),fill=new Batch(),stoneM=c.cutStone();
   const tell=(x,z,width,depth)=>{let u=m(p,x,.104,z);for(let k=0;k<3;k++){
      const w=width+.1+k*.35,d=depth+.1+k*.35;
      l.face(v(u,-w*.5,-k*.001,d*.5),v(u,w*.5,-k*.001,d*.5),v(u,w*.5,-k*.001,-d*.5),v(u,-w*.5,-k*.001,-d*.5),[0x716c61,0x8c897c,0xa39c8c][k]);
   }};
   for(let i=0;i<9;i++){
    const main=i<5,x=main?24+(i-2)*6.45:[-11.32,-22.1,53.5,64.3][i-5],u=m(p,x,0,main?.67:0),r=main?1.02:.79,H=main?12.75:8.31;
    if(!main)tell(x,0,r*2.5,r*2.4);
    for(let [y,w,t,h,tone] of [[.35,1.398,1.38,.1,0x806758],[.44,1.41,1.27,.135,0xd5b99e],[.925,1.04,1.015,.067,0x806b5b],[1,1.022,1.01,.083,0xd3b597],[H-.22,1.025,1.036,.096,0x957557],[H-.128,1.036,1.16,.138,0xcab392],[H+.038,1.23,1.23,.13,0xd9c7ac],[H+.447,1.232,1.235,.045,0x826d5b]])roundel(trim,u,0,y,0,r*w,r*t,h,tone,30);
    if(main){
     // Bronze meridian rings, an astronomical motif facing the arrival axis.
     for(let a=0;a<3;a++){
      const f=t=>[1.076*cos(t)*cos(a*PI/3),H+1.97+1.076*sin(t),1.076*cos(t)*sin(a*PI/3)];
      for(let k=0;k<24;k++)line(trim,u,f(TAU*k/24),f(TAU*(k+1)/24),.054,0x917349);
     }
     roundel(trim,u,0,H+3.01,0,.092,.023,.26,0xb79455,8);
    }
   }
   tell(24,-4.93,22.8,2.91);
   for(const [x,w] of [[-16.72,9.3],[58.9,9.2]]){
    const q=m(p,x,0,.45);tell(x,.45,w+1.5,8.2);
    for(let side=0;side<4;side++){
     const r=m(q,0,0,0,side*PI*.5),D=side%2?7.5:w,F=-(side%2?w:7.5)*.5;
     const panel=(x,y,z,W,H,c)=>slab(wall,r,x,y,z,W,H,c,W*.5,H*.5);
     for(let i=0;i<6;i++)for(let k=0;k<3;k++)panel((i-2.5)*D/6,.18+k*.51,F-.023,D/6-.019,.493,k===0?0x968b7f:0xd4bca6);
     for(let i=0;i<7;i++)panel((i-3)*D/7,5.436,F-.508,D/7-.016,.975,0xd6b597);
     for(let i=0;i<6;i++){
      const cx=(i-2.5)*D/6;
      slab(fill,r,cx,1.88,F-.116,D/6-.05,2.82,col(0xb2c4ce,.75+.38*hash(i,side)),.126,.125);
     }
     for(let i=0;i<=12;i++)B(trim,r,D*(i/12-.5),1.82,F-.149,i%2?.052:.082,2.98,.136,i%2?0x56636a:0xc3bfb4);
     for(let [y,h,tint,d] of [[.126,.11,0x666256,.13],[1.721,.124,0x978671,.24],[1.845,.055,0x273740,.148],[3.916,.086,0x9da8a3,.153],[4.683,.156,0x485358,.184],[4.841,.397,0x5f534a,.24],[5.226,.095,0x3c4142,.485],[5.319,.116,0x866c57,.528],[6.412,.121,0xac8b75,.523],[6.546,.069,0x6d5644,.56]]) B(trim,r,0,y,F-d,D+2*d+.016,h,.07,tint);
     for(let i=0;i<4;i++)B(trim,r,0,4.875+i*.101,F-.281,D+.5,.047,.112,0xb5aa91);
    }
   }
   l.emit(solid,1,140).name='HQ:门阙·足阴';trim.emit(solid,2,172).name='HQ:门阙·檐饰与铜环';
   wall.emit(stoneM,1,141).name='HQ:门阙·花岗板';fill.emit(gl,1,156).name='HQ:门阙·值班室';
  }

  function eastGate(){
   const ref=at(20),p=m(ref,0,-.282),a=group(p),g=group(p,2),warm=0xc1a691,light=0xdcc8ad;
   for(let side of [-1,1])ground(m(p,side*(side>0?38:24),0,0),side>0?55:27,55,0xb6b6aa);
   for(let i=0;i<512*512+36;i++)rnd(); // preserve placements on the other 3.4 km
   const shafts=new Batch();
   for(let i=0;i<9;i++){
    const main=i<5,x=main?24+(i-2)*6.45:[-11.32,-22.1,53.5,64.3][i-5],u=m(p,x,0,main?.67:0),r=main?1.02:.79,H=main?12.75:8.31;
    for(let [y,r1,r2,h,color] of [[0,1.37,1.37,.53,warm],[.53,1.24,1.02,.42,light],[H,1.21,1.21,.54,warm],[H+.54,1.21,1.02,.27,light]])roundel(a,u,0,y,0,r*r1,r*r2,h,color);
    for(let j=0;j<36;j++){
     let start=TAU*j/36,end=start+TAU/36,f=(t,y)=>v(u,r*cos(t),y,r*sin(t)),k=shafts.v.length/3;
     shafts.vertex(f(start,.92),0xf4efe4,j/36,0);shafts.vertex(f(end,.92),0xf4efe4,(j+1)/36,0);shafts.vertex(f(end,H),0xf9f0eb,(j+1)/36,H/5);shafts.vertex(f(start,H),0xf9f0eb,j/36,H/5);
     shafts.i.push(k,k+1,k+2,k,k+2,k+3);
    }
    for(let j=2.5;j<H;j+=2.08)roundel(g,u,0,j,0,r*1.046,r*1.046,.107,0xd4c3a9,18);
    if(main){
     roundel(a,u,0,H+.81,0,.42,.77,.47,light);
     for(let k=0;k<7;k++){
      const ang=t=>PI*(t/7-.5),r=.847;
      roundel(a,u,0,H+1.97+r*sin(ang(k)),0,r*cos(ang(k)),max(0,r*cos(ang(k+1))),r*(sin(ang(k+1))-sin(ang(k))),i===2?light:warm,12);
     }
    }
   }
   shafts.emit(carvedGranite(),2,380).name='HQ:云柱·阴刻';gateDetail(p);
   for(let [x,w] of [[-16.72,9.3],[58.9,9.2]]){
    B(a,p,x,0,.45,w,6.1,7.5,grey);B(a,p,x,1.78,.45,w+.1,3.0,7.66,glass);
    for(let k=-4;k<=4;k++)B(g,p,x+k,1.78,-3.42,.082,3.05,.1,ivory);
    B(a,p,x,5.31,.41,w+.98,1.24,8.5,warm);B(a,p,x,6.55,.41,w+1.1,.27,8.74,light);
   }
   const slabP=m(p,24,0,-4.93,.055),w=20.6;
   B(a,p,24,.08,.1,31,.61,7.92,0x635b4e);B(a,p,24,.69,.1,30.6,.4,7.6,green);
   B(a,slabP,0,.06,0,22.4,.56,2.66,0x93796a);B(a,slabP,0,.61,0,21.3,.36,2.23,light);
   const profile=[[-10.5,1],[-10.9,2.63],[-10.38,3.98],[-8.23,4.16],[-2.41,4.29],[2.9,4.81],[5.22,4.26],[10.68,4.04],[11.2,2.26],[10.53,1]];
   for(let j=0;j<profile.length;j++){
    const V=(k,z)=>v(slabP,...profile[k%profile.length],z);
    a.face(V(j,-1),V(j+1,-1),V(j+1,1),V(j,1),j<6?0xc69875:0xb17c54);
    for(let z of [1,-1])a.face(V(j,z),V(j+1,z),v(slabP,0,2.3,z),null,0xc38e6c);
   }
   const sign=canvas(2048,320),grad=sign.createLinearGradient(0,0,0,320);grad.addColorStop(0,'#cfa080');grad.addColorStop(1,'#bd8964');sign.fillStyle=grad;sign.fillRect(0,0,2048,320);
   for(let k=0;k<41450;k++){sign.fillStyle=rnd()<.5?'#d7b49570':'#9b6f5360';sign.fillRect(rand(0,2048),rand(0,320),rand(1,4),rand(1,3))}
   sign.font='bold 213px KaiTi,STKaiti,SimSun';sign.textAlign='center';sign.textBaseline='middle';
   [...'南京信息工程大学'].forEach((ch,k)=>{sign.fillStyle='#634225';sign.fillText(ch,133+k*254,172);sign.fillStyle='#ffe9a1';sign.fillText(ch,129+k*254,165)});
   const board=new Batch();for(let e of [-1,1])slab(board,m(slabP,0,1.04,e*1.045,e===1?PI:0),0,0,0,w,2.92,0xffffff);board.emit(mat({map:texture(sign)}),1,355);
   for(let i=0;i<2;i++)for(let j=0;j<28;j++){
    const d=.4*(j-14),s=.4*i-.4;g.face(point(s,d,.008),point(s,d+.4,.008),point(s+.4,d+.4,.008),point(s+.4,d,.008),(i+j)%2?ivory:black);
   }
   for(let j=0;j<4;j++)for(let e of [-1,1]){
    const q=at(-5-j*8);for(let f of [-1,1])B(g,q,e*2.33+1.45*f,.008,0,.1,.012,1,ivory);
    B(g,q,e*2.33,.008,.5,2.97,.012,.1,ivory);
   }
  }
  function radar(p,y,r){
   const a=group(p),g=group(p,2),q=m(p,0,y),tint=0x7097a8;
   for(let i=0;i<8;i++){
    const F=(i,y,d)=>[d*cos(TAU*i/8),y,d*sin(TAU*i/8)];
    line(g,q,F(i,0,3.74),F(i,10,3.37),.31,tint);line(g,q,F(i,0,3.74),F(i+1,5,3.42),.19,tint);line(g,q,F(i+1,5,3.42),F(i,10,3.37),.19,tint);
    line(g,q,F(i,4.82,3.71),F(i+1,4.82,3.71),.28,tint);
    if(i%2===0)roundel(g,q,5.39*cos(TAU*i/8),12,5.39*sin(TAU*i/8),.104,.055,9.5,steel,6);
   }
   roundel(a,q,0,0,0,1.35,1.2,8.21,steel,10);
   roundel(a,q,0,8,0,3.7,6.14,3.42,glass,24);roundel(a,q,0,11.42,0,6.43,6.43,.6,tint,24);roundel(a,q,0,12,0,4.25,4.25,.84,steel);
   for(let i=0;i<24;i++){
    let x=TAU*i/24,z=TAU*(i+1)/24;
    line(g,q,[6.17*cos(x),12,6.17*sin(x)],[6.17*cos(x),13.25,6.17*sin(x)],.092,steel);
    line(g,q,[6.17*cos(x),13.25,6.17*sin(x)],[6.17*cos(z),13.25,6.17*sin(z)],.137,skyMetal);
   }
   dome(m(q,0,12.24+r),r,'气象楼');
  }
  const skyMetal=0x9caebe;

  function weatherTrim(p,H){
   const shell=new Batch(),fins=new Batch(),stucco=new Batch();
   for(let j=0;j<4;j++){
    const q=m(p,0,0,0,j*PI*.5),z=j%2?-29:-11,W=j%2?22:58,cols=j%2?5:15;
    for(let i=0;i<=cols;i++){
     const x=(W-1.84)*(i/cols-.5),rib=(i%5===0||i===cols);
     B(fins,q,x,.74,z-.24,rib?.39:.117,H-1.18,rib?.82:.5,rib?0xe7dfcb:0x859195);
     slab(fins,q,x-.13,.74,z-.54,.07,H-1.18,0x5c717c);
    }
    for(let i=1;i<=13;i++){
     const y=.69+i*(H-1.62)/13;
     slab(fins,q,0,y-.33,z-.65,W-2.9,.16,0x3b5261);
     B(fins,q,0,y-.18,z-.37,W-2.9,.16,.71,0xc9c9bc);
     if(i%3===1)slab(fins,q,0,y+.022,z-.739,W-2.9,.037,0x809397);
    }
    for(const y of [.65,11.68,35.73,H-.44]){
     B(shell,q,0,y-.22,z-.44,W+.95,.26,1.01,0x697d82);
     B(shell,q,0,y,z-.48,W+1.2,.25,1.3,0xe9e5d8);
    }
    if(j%2===1){
     // Keep a pair of deeper service piers on the approach side; allow the radar to read against sky.
     for(let d of [-1,1]){
      const x=d*8.75;
      B(shell,q,x,-.16,z-.58,1.87,H+.68,1.61,0xd9d8c8);
      B(shell,q,x+d*.781,.36,z-1.35,.177,H+.17,.32,0xacb0a7);
      for(let i=0;i<13;i++){
       slab(stucco,q,x,i*3.73+.32,z-1.39,1.371,3.695,0xe1e2d7,.69,1.85);
       slab(fins,q,x,i*3.73+.24,z-1.47,1.57,.084,0x736e64);
      }
     }
     B(shell,q,0,0,z-1.04,12.5,7.82,1.13,0x304b60);
     for(let i=-5;i<=5;i++)B(fins,q,i*1.135,.046,z-1.64,.086,7.65,.23,0xd2dfd9);
     B(shell,q,0,7.66,z-2.08,15.73,.22,4.39,0x3d5861);
     B(shell,q,0,7.87,z-2.08,15.76,.181,4.4,0xe1d4bb);
     for(let side of [-1,1])roundel(fins,q,6.53*side,.04,z-3.42,.24,.21,7.64,0xc3bcaa);
     for(let k=0;k<4;k++)B(fins,q,0,.12*k+.022,z-4.72+.3*k,13.2,.13,4.3,0xbcb9aa);
    }
   }
   shell.emit(solid,2,410).name='HQ:气象楼·腰线门厅';
   fins.emit(solid,1,320).name='HQ:气象楼·窗棂与遮阳';
   stucco.emit(c.cutStone(),1,271).name='HQ:气象楼·分缝石墙';
  }

  function weather(){
   const p=P(1123,427,base,.18),a=group(p),g=group(p,2),h=building(p,58,22,13,ivory,3.72);
   ground(p,86,65,0xbfb7a7);
   for(let e of [-1,1]){
    const q=m(p,0,0,0,e<0?PI:0);
    B(a,q,0,.6,-11.3,6.01,h,1.33,0x1a5269);
    if(e>0){
     B(a,q,0,8.22,-11.95,11.5,3.19,1.24,0x223d50);
     B(g,q,0,11.41,-12,11.98,.19,1.71,0xc8beb3);
    }
    for(let j=-3;j<=3;j++)B(g,q,j,.68,-12,.07,h,.19,skyMetal);
    for(let j=1;j<=13;j++)slab(g,q,0,j*3.73,-12.16,6,.12,0x9ca5a3);
    // Glazed corner bays frame the recessed central curtain-wall.
    // Reference: zs.nuist.edu.cn/info/1018/1674.htm
    for(const s of [-1,1]){
     const x=21.18*s;
     B(a,q,x,-.06,-11.43,10.13,h+2.6,2.43,0x194661);
     B(a,q,x,h+2.48,-11.43,10.67,.47,2.89,0xecdfc9);
     for(const d of [-1,1]){
      B(a,q,x+5.03*d,.09,-11.94,.75,h+3.06,2.02,0xe2d5bb);
      slab(g,q,x+5.23*d,.14,-13.03,.23,h+2.57,0xad9d8b);
     }
     for(let j=0;j<13;j++){
      const y=j*3.72+.52;
      slab(a,q,x,y,-12.69,9.54,3.22,[0x337389,0x39788e,0x34738b,0x2d617a,0x35778a][j%5]);
      slab(g,q,x,y+.78,-12.72,9.55,.14,0x21425c);
      slab(g,q,x,y+3.24,-12.73,9.55,.3,0x425259);
      slab(g,q,x,y+3.54,-12.75,9.54,.12,0xc0c9c6);
     }
     for(let u=-2;u<=2;u++)slab(a,q,x+1.59*u,.14,-12.82,.139,h+.12,0xa7c3c7);
     B(a,q,x,h+.22,-12.65,9.44,2.16,.34,0xd9c8ac);
     B(a,q,11.89*s,h-.43,-11.43,8.41,1.67,2.82,0xd8c7ac);
     B(a,q,11.89*s,h+1.24,-11.43,8.57,.37,2.95,ivory);
     for(let j=0;j<13;j++)slab(g,q,11.85*s,j*3.72+.18,-11.9,8.9,.61,0xd6c7b4);
    }
    B(a,q,0,6.82,-16,22,.72,10.23,glass);B(a,q,0,7.54,-16,22.4,.22,10.65,grey);
    for(let x of [-8,8]){
     roundel(g,q,x,0,-19,.47,.47,7,ivory);
     B(g,q,x,1,-19,1.16,.32,1.17,0x898680);
    }
    for(let x of [-9.9,-5,0,5,9.9])slab(g,q,x,6.88,-21.19,4.33,.57,0x365369);
    for(let x of [-4,4]){
     B(g,q,x,1.02,-12.16,1.58,4.17,1.8,0xd8cbbb);
     B(g,q,x,5.19,-12.32,1.9,.16,2.13,0xa1a59e);
    }
    for(let j=0;j<6;j++)B(g,q,0,j*.16,-17.5+j*.3,18,.17,14,grey);
    for(let i=0;i<5;i++)slab(g,q,0,h+1+i*.53,-9.04,30,.117,0x576977);
    for(let i=-14;i<=14;i+=2)slab(g,q,i,h+.25,-9,.149,3.17,0xbfc1bd);
   }
   for(let e of [-1,1])building(m(p,e*37,0,0),15,19,3,ivory);
   label(m(p,0,8.5,-12.63),10.5,2.66,'气象楼','METEOROLOGY','#234865','#eff4ee');
   // Service enclosure and louvres under the rooftop instrument array.
   B(a,p,0,h,0,28.5,4.17,16.3,0x69787c);
   B(a,p,0,h+4.17,0,29.4,.47,17.13,0xb3bfc0);
   for(const d of [-1,1]){
    const q=m(p,0,0,0,d*PI/2);
    B(a,q,0,h+.11,-19.97,18.13,2.62,10.85,0xb8ad9d);
    B(a,q,0,h+2.73,-19.97,18.81,.31,11.1,ivory);
    B(a,q,0,h+3.04,-20.5,8.11,2.64,6.7,0x919c9c);
    B(a,q,0,h+5.68,-20.5,8.35,.27,7.06,0xc1cbcb);
    for(let j=0;j<5;j++)slab(g,q,0,h+3.33+j*.44,-23.92,6.8,.217,0x344c59);
    for(let x of [-8,8])roundel(g,q,x,h+2.89,-21.9,.14,.04,7.98,steel,5);
   }
   for(let i=0;i<4;i++)roundel(a,p,-19.8,h+5.95+i*.43,0,[1.03,1.6,1.79,1.6][i],[1.6,1.79,1.6,1.03][i],.43,ivory,9);
   weatherTrim(p,h);radar(p,h,6.84);
  }
  // Campus heritage loop. Each landmark owns its own lettering and materials.
  // Elevations are interpreted from campus reference photos, not a survey.
  function heritage(){
   const plaster=0xddd2bd,rc=0xc8baa5;
   // Baked occlusion on the paved apron. Solid vertex colours fade out at
   // the paving tone, avoiding new shadow draws, transparent cards or textures.
   function apron(g,p,y,w,d,drop,t0,t1,n=4){
    const V=(i,b)=>{const t=i*TAU/n+(n===4?PI/4:0),k=n===4?Math.SQRT2:1;
     return v(p,k*cos(t)*(w+b),y,k*sin(t)*(d+b))};
    for(let i=0;i<n;i++){
     const j=g.v.length/3;
     g.vertex(V(i,drop),t1);g.vertex(V(i+1,drop),t1);g.vertex(V(i+1,0),t0);g.vertex(V(i,0),t0);
     g.i.push(j,j+1,j+2,j,j+2,j+3);
    }
   }
   // Changwang: geometry traced by proportion from the owner's ground-level photograph.
   // The narrow cut corner carries the entry plaque and stair slot; the radome
   // sits directly on the louvred upper head. No photograph is used as a texture.
   {
    const p=P(695,302,base,-.42),a=group(p),g=group(p,2), G=new Batch();
    const concrete=0xddd4c4, warm=0xc9bda8, soffit=0xb8ab95, mortar=0xb7ae9e;
    const shapes=(s,q)=>[[-q,-s],[q,-s],[s,-q],[s,q],[q,s],[-q,s],[-s,q],[-s,-q]];
    const ring=(y,s,q)=>shapes(s,q).map(([x,z])=>[x,y,z]);
    const V=([x,y,z])=>v(p,x,y,z);
    function bands(levels,palette){
     const rings=levels.map(l=>ring(...l));
     rings.slice(1).forEach((R,k)=>{
      const L=rings[k],tint=palette[k];
      for(let j=0;j<8;j++){
       const K=(j+1)%8;
       a.face(V(L[j]),V(L[K]),V(R[K]),V(R[j]),col(tint,j%2? .984:1.01));
      }
     });
     const bottom=rings[0],top=rings[rings.length-1];
     for(let j=1;j<7;j++){
      a.face(V(bottom[0]),V(bottom[j+1]),V(bottom[j]),null,soffit);
      a.face(V(top[0]),V(top[j]),V(top[j+1]),null,concrete);
     }
    }
    // A raised stone platform, broad flight of treads and pale stair cheeks.
    const carpet=0xbeb8a7;
    ground(m(p,0,0,-21.8),9.65,20.9,carpet,.156);
    ground(p,24.6,22.4,0xb1aa9b,.176);
    B(a,p,0,.112,0,21.2,.27,19.8,0x99958c);
    B(a,p,0,.37,0,18.92,1.22,15.5,0xa8a397);
    B(a,p,0,1.59,0,19.06,.18,15.72,0xc3beb0);
    for(let j=0;j<11;j++){
     const depth=(11-j)*.485, y=.14*j+.108, z=-7.67-depth*.5;
     B(a,p,0,y,z,13.35,.145,depth,col(0xc0b8ab,.967+.056*hash(j,15)));
     B(g,p,0,y+.139,z-depth*.5+.033,13.36,.044,.135,col(0xa59b8d,.978+.03*hash(17,j)));
    }
    for(const s of [-1,1]){
     B(a,p,s*6.96,.085,-10.71,.73,1.65,5.94,0xb9b4a9);
     line(g,p,[s*6.96,.72,-13.87],[s*6.96,2.01,-7.73],.20,concrete);
     for(let j=0;j<6;j++)B(g,p,s*(7.76+j*.306),1.77,-7.59,.097,.8,.095,0xc8c5bb);
     B(g,p,s*8.51,2.56,-7.59,1.75,.095,.12,0xc8c5bb);
    }
    // Fluted octagonal concrete shaft. Model both reveals of the actual
    // shallow glazing recess, rather than painting a strip on a flat wall.
    const side=6.43, nose=1.66, waist0=1.75, waist1=50.86;
    const perimeter=shapes(side,nose);
    for(let i=1;i<8;i++){
     const j=(i+1)%8,[x,z]=perimeter[i],[X,Z]=perimeter[j];
     const F=(s,y,o=0)=>v(p,x+(X-x)*s+o*(Z-z),y,z+(Z-z)*s-o*(X-x));
     const face=i%2?0xdfd7c8:0xd7cfc0;
     a.face(F(0,waist0),F(1,waist0),F(1,waist1),F(0,waist1),face);
     for(let j=1;j<=12;j++){
      const y=waist0+j*3.76;
      g.face(F(0,y,.002),F(1,y,.002),F(1,y+.037,.002),F(0,y+.037,.002),mortar);
     }
     if(i%2)g.face(F(.69,2,.002),F(.694,2,.002),F(.694,50.40,.002),F(.69,50.4,.002),0xc9bfae);
    }
    const f=-side, panel=(x,y,w,h,t,z=f-.015)=>slab(g,p,x,y,z,w,h,t);
    function shaftQuad(x0,x1,y0,y1,z,clr){a.face(v(p,x0,y0,z),v(p,x1,y0,z),v(p,x1,y1,z),v(p,x0,y1,z),clr)}
    const solidSections=[[1.75,2.05],[6.05,9.1],[45.96,47.07],[49.03,50.86]];
    for(const [y0,y1] of solidSections)shaftQuad(-nose,nose,y0,y1,f,concrete);
    function opening(x0,x1,y0,y1,depth,tint){
     shaftQuad(-nose,x0,y0,y1,f,concrete);shaftQuad(x1,nose,y0,y1,f,concrete);
     const z=f+depth;
     shaftQuad(x0,x1,y0,y1,z,tint);
     a.face(v(p,x0,y0,f),v(p,x0,y0,z),v(p,x0,y1,z),v(p,x0,y1,f),warm);
     a.face(v(p,x1,y0,z),v(p,x1,y0,f),v(p,x1,y1,f),v(p,x1,y1,z),soffit);
     a.face(v(p,x0,y0,f),v(p,x1,y0,f),v(p,x1,y0,z),v(p,x0,y0,z),0xc5c2b3);
     a.face(v(p,x0,y1,z),v(p,x1,y1,z),v(p,x1,y1,f),v(p,x0,y1,f),0xa49d89);
    }
    opening(-1.245,1.245,2.05,6.05,.54,0x314744);
    opening(-.74,.74,9.1,45.96,.36,0x263f40);
    opening(-.70,.70,47.07,49.03,.25,0x28424a);
    // Teal stair glass with a continuous thin mullion and deep jambs.
    for(let k=0;k<12;k++){
     let y=9.11+k*3.07;
     for(let j=0;j<2;j++){
      const tint=col(j?0x334c4d:0x3b5557,.81+.3*hash(k,j*7+91));
      panel(j?.348:-.348,y+.094,.617,2.90,tint,f+.345);
      if(k%3===1)panel(j?.348:-.348,y+2.39,.609,.11,0x9baba3,f+.337);
     }
     panel(0,y,1.384,.071,0x9da9a0,f+.337);
    }
    for(let x of [-.692,0,.692])panel(x,9.13,.055,36.80,x?0x88988e:0x4b6662,f+.315);
    panel(0,47.126,1.27,1.76,0x364e51,f+.235);
    for(let x of [-1.19,0,1.19])panel(x,2.12,.085,3.75,0x8b9588,f+.50);
    panel(0,2.17,2.35,.087,0x676c63,f+.48);panel(0,4.9,2.38,.09,0x8b9588,f+.49);
    panel(0,3.12,.3,.11,0xb6b39f,f+.445);
    for(let [y,h,w] of [[7.23,.05,3.1],[8.43,.05,3.28],[46.62,.057,3.29],[48.99,.061,3.32]])panel(0,y,w,h,mortar);
    // Two distinct cantilevers. Lower register is blank pale concrete;
    // upper register carries the full skirt of green-black horizontal louvers.
    bands([[50.78,6.43,1.66],[51.50,8.94,.67],[53.57,9.48,.63],[57.28,9.48,.63],[57.47,9.28,.63],
           [58.02,9.28,.63],[58.26,8.43,.68],[59.19,8.43,.68],
           [60.06,10.21,.72],[60.81,10.91,.62],[61.60,10.91,.62],[64.77,10.85,.62],[66.23,10.81,.61],[66.43,10.62,.61]],
          [soffit,concrete,concrete,0xbcb8ac,0xd2c9ba,soffit,warm,0xb3a38b,soffit,concrete,0x3e5957,0xe3dacb,0xc6bca8]);
    const H=shapes(10.91,.62);
    for(let i=0;i<8;i++){
     const [x,z]=H[i],[X,Z]=H[(i+1)%8],dx=X-x,dz=Z-z,W=hypot(dx,dz),
      F=(s,y,q=.055)=>v(p,x+dx*s+q*dz/W,y,z+dz*s-q*dx/W),P=(lo,hi,y,h,t,q)=>g.face(F(lo,y,q),F(hi,y,q),F(hi,y+h,q),F(lo,y+h,q),t);
     const bays=max(2,round(W/.98));
     for(let j=0;j<bays;j++){
      const l=j/bays,u=(j+1)/bays;
      P(l+.015/bays,u-.022/bays,61.63,3.08,col(0x435a5c,.77+.30*hash(j,i+33)));
      P(u-.039/bays,u,61.58,3.20,0x697a79,.078);
     }
     for(let k=0;k<18;k++)P(0,1,61.62+k*.17,.065,k%5?0x32484a:0x5b6d70,.092);
     P(0,1,61.51,.086,0x8a948a,.07);
     P(0,1,64.74,.063,0xb0b3a6,.07);
     // Cast-in tapered webs under the ring (all attached to the soffit).
     if(W>3){
      for(let u of [.17,.83]){
       const q=(s,y,t)=>v(p,x+dx*s+t*dz/W,y,z+dz*s-t*dx/W);
       const f0=-2.25,d=.31/W;
       g.face(q(u-d,58.33,f0),q(u-d,60.19,-.20),q(u-d,60.67,-.20),q(u-d,60.67,f0),0xc2b29a);
       g.face(q(u+d,58.33,f0),q(u+d,60.19,-.20),q(u+d,60.67,-.20),q(u+d,60.67,f0),0xb5a88e);
       g.face(q(u-d,58.33,f0),q(u+d,58.33,f0),q(u+d,60.19,-.20),q(u-d,60.19,-.20),0xc9bda7);
      }
      for(const u of [.21,.77]){
       const A=x+dx*u+dz*.18/W,C=z+dz*u-dx*.18/W;
       B(g,p,A,66.39,C,.26,.26,.26,0x485452);
      }
     }
    }
    // Small black-and-gold lintel tablet, as on the actual tower entrance.
    B(a,p,0,6.08,f-.043,3.12,1.015,.115,0x302b22);
    B(g,p,0,6.09,f-.141,3.03,.043,.026,0x8a6e46);
    B(g,p,0,7.059,f-.14,3.03,.041,.028,0x967852);
    const plaque=canvas(256,96);
    plaque.fillStyle='#252520';plaque.fillRect(0,0,256,96);
    plaque.strokeStyle='#967a4b';plaque.lineWidth=2;plaque.strokeRect(1,1,254,94);
    plaque.font='bold 58px KaiTi, STKaiti, SimSun, serif';plaque.textBaseline='middle';plaque.textAlign='center';
    [...'长望塔'].forEach((ch,i)=>{plaque.fillStyle='#5c452a';plaque.fillText(ch,58+70*i,54);plaque.fillStyle='#d9b474';plaque.fillText(ch,56+70*i,52)});
    slab(G,p,0,6.13,f-.155,2.91,.906,0xffffff);
    const mark=texture(plaque);mark.wrapS=mark.wrapT=T.ClampToEdgeWrapping;
    G.emit(mat({map:mark}),0,0).name='长望塔 · 门楣匾额';
    // Smooth radar enclosure. Panel seams are a subtle authored canvas
    // pattern, not wireframe lines; cap terminates beneath the flange.
    const skin=canvas(512,256),sw=512,sh=256,dr=9.21,cy=73.08;
    skin.fillStyle='#f2f0e8';skin.fillRect(0,0,sw,sh);
    const seam=(x,y,w,h,a)=>{skin.fillStyle='rgba(123,128,120,'+a+')';skin.fillRect(x,y,w,h)};
    for(let y=0;y<7;y++){
     const a=round(y*sh/7),b=round((y+1)*sh/7);
     for(let j=-1;j<12;j++){
      const x=round((j+(y%2)*.50)*sw/12),w=sw/12;
      seam(x,a,w+1,b-a,.007+.025*hash(j+17,y+44));
      seam(x,a,1,b-a,.115);
      skin.fillStyle='rgba(255,255,255,.18)';skin.fillRect(x+1,a,1,b-a);
     }
     if(y)seam(0,a,sw,1,.10);
    }
    const map=texture(skin);map.wrapS=T.RepeatWrapping;map.wrapT=T.ClampToEdgeWrapping;
    const head=new T.SphereGeometry(dr,40,28,0,TAU,0,Math.acos((66.40-cy)/dr));
    const ball=add(head,new T.MeshStandardMaterial({map,color:0xfaf9f0,roughness:.79,metalness:0,envMapIntensity:.15}),0,0);
    ball.position.set(p.x,p.y+cy,p.z);ball.rotation.y=p.yaw;ball.name='长望塔 · 雷达罩';
    ball.userData.photoRatio={shaftWidth:side*2,upperWidth:21.82,radome:dr*2,roofY:66.43,azimuth:p.yaw};
    roundel(a,p,0,66.43,0,6.51,6.26,.11,0xe3ded2,32);
   }
   // Historic Nanjing Institute of Meteorology gate: rebuilt from the supplied
   // straight-on photograph. Terracotta wings, stone lintel and an open tripartite portico.
   {
    const p=P(582,359,base,-.83),a=group(p),g=group(p,2),front=new Batch();
    const clay=0x9a604f,edge=0xf1e4d1,soffit=0xa8866c,rock=0xbcb4a3,skirt=0xa29883;
    const K=(x,z)=>v(p,x,.127,z);
    a.face(K(-19,-7.5),K(14,-7.5),K(14,7.5),K(-19,7.5),0xbab3a2);
    a.face(K(14,-7.5),K(19,-2.2),K(19,7.5),K(14,7.5),0xbab3a2);
    apron(a,p,.146,16.85,2.7,1.65,0x85735e,0xbab3a2);
    // Side wings and three unobstructed passages. Each clear forecourt opening
    // is traceable through to the existing campus garden, not a painted wall.
    for(const e of [-1,1]){
     const x=13.405*e;
     B(a,p,x,.15,0,6.30,9.39,5.8,clay);
     B(a,p,x,.12,0,6.41,.30,5.89,skirt);
     B(a,p,x,9.32,0,6.31,.25,5.94,0x825d4c);
     for(const w of [-1,1]){
      const z=2.377*w,post=5.07*e;
      B(a,p,post,.15,z,.995,7.38,1.13,rock);
      B(a,p,post,.128,z,1.087,.335,1.21,skirt);
      B(a,p,post,7.43,z,1.024,.21,1.16,0xa8a095);
      for(let i=1;i<=8;i++)slab(g,p,post,.46+i*.828,z-.574,.984,.023,0x857c6e);
     }
     const inside=m(p,10.245*e,0,0,-e*PI/2);
     for(let j=0;j<3;j++){
      const x=-2.01+j*.67;
      B(g,inside,x,5.92,-.085,.637,1.50,.115,0x423929);
      slab(g,inside,x,6.035,-.145,.523,1.20,j===1?0x42565b:0x536267);
      slab(g,inside,x,6.81,-.149,.52,.07,0x293731);
     }
     B(g,inside,-1.07,.59,-.16,2.19,2.03,.15,0xb2ad9c);
     for(let j=0;j<10;j++)slab(g,inside,-1.07,.729+j*.163,-.249,2.04,.017,0x8a8f86);
     for(let j=0;j<8;j++)slab(g,inside,-2+j*.267,.675,-.253,.013,1.83,0x9ca097);
    }
    // Grey-green slab lintel, concealed structural cross beam and flat overhang.
    B(a,p,0,7.63,-2.49,20.6,2.13,1.26,0x879692);
    B(a,p,0,7.63,2.33,20.6,2.13,1.27,0x81796b);
    B(a,p,0,9.47,0,33.57,1.03,7.18,soffit);
    B(a,p,0,10.49,-.10,34.18,.46,7.45,edge);
    B(a,p,0,10.95,-.14,34.22,.12,7.53,0xd7ccba);
    for(let i=0;i<28;i++){
     const x=-16.22+i*1.202;
     slab(g,p,x,10.535,-3.840,.022,.392,0xc1ad96);
    }
    // The concrete is flush with the pavement; continue it just into the portico.
    for(let j=-4;j<=4;j++)slab(g,m(p,0,.133,0,-PI/2),0,0,j*1.97,13.9,.014,0xaca797);
    const wmap=2048,hmap=512,map=canvas(wmap,hmap);
    const tid=(x,y)=>hash(x+337.17,y-612.861);
    const randtone=(q,d)=>'rgb('+q.map(c=>Math.round(c+d)).join(',')+')';
    function tiles(x,y,w,h,tw,th,base,gap,bias,stagger){
     map.save();map.beginPath();map.rect(x,y,w,h);map.clip();
     map.fillStyle=gap;map.fillRect(x,y,w,h);
     for(let j=0;j<Math.ceil(h/th);j++)for(let i=-1;i<Math.ceil(w/tw)+1;i++){
      const X=x+i*tw+(stagger&&j%2?tw/2:0),Y=y+j*th;
      const m=(tid(i+.095*x,j+.0127*y)-.51)*bias;
      map.fillStyle=randtone(base,m);map.fillRect(X+1,Y+1,tw-1.35,th-1.25);
      map.fillStyle='rgba(255,239,207,.15)';map.fillRect(X+1,Y+1,tw-.9,.8);
      map.fillStyle='rgba(44,29,25,.12)';map.fillRect(X+1,Y+th-1,tw-1,.64);
     }
     for(let n=0;n<w*h*.036;n++){
      const u=tid(n+x*.17,41+y),v=tid(n+y*.19,32+x),t=tid(n+x+y,73);
      map.fillStyle=t>.54?'rgba(65,38,22,.13)':'rgba(251,252,229,.13)';
      map.fillRect(x+u*w,y+v*h,1.7+t*2.7,1+t*2);
     }
     map.restore();
    }
    function weathering(x,y,w,h,one,two){
     const z=map.createLinearGradient(x,y,x,y+h);
     z.addColorStop(0,one);z.addColorStop(.30,'rgba(82,53,35,0)');z.addColorStop(.82,'rgba(82,53,35,0)');z.addColorStop(1,two);
     map.fillStyle=z;map.fillRect(x,y,w,h);
    }
    tiles(0,0,320,480,13,9,[139,83,70],'#75554b',15,true);
    tiles(320,0,320,480,13,9,[143,85,73],'#78584d',15,true);
    tiles(640,0,1408,91,86,45,[210,200,185],'#b2a598',15,false);
    tiles(640,96,448,144,13,9,[150,101,84],'#806256',12,true);
    tiles(1090,96,448,144,38,29,[181,176,162],'#a29e91',22,false);
    tiles(1540,96,508,144,68,36,[146,124,106],'#967c6a',17,true);
    tiles(640,256,1408,208,87,65,[123,146,143],'#81918d',35,true);
    for(const [x,y,w,h] of [[0,0,320,480],[320,0,320,480],[640,256,1408,208],[640,0,1408,91],[1540,96,508,144]])
     weathering(x,y,w,h,'rgba(86,50,33,.27)','rgba(74,62,47,.21)');
    // Fine mineral and rain marks are shallow in dry sun, stronger under the drip edge.
    for(let j=0;j<43;j++){
     const d=tid(j,311),m=tid(j,423),x=1542+j*11.6+m*8,y=114+d*21;
     const n=map.createLinearGradient(x,y,x+1,y+76);
     n.addColorStop(0,'rgba(75,44,34,.32)');n.addColorStop(1,'rgba(75,44,34,0)');
     map.fillStyle=n;map.fillRect(x,y,.6+2.9*m,24+44*d);
    }
    for(let j=0;j<40;j++){
     const d=tid(j,672),m=tid(j,220),x=642+j*34.6+m*13,y=265+d*13;
     const n=map.createLinearGradient(x,y,x-1.5,y+92);
     n.addColorStop(0,'rgba(92,82,68,.18)');n.addColorStop(1,'rgba(92,82,68,0)');
     map.fillStyle=n;map.fillRect(x,y,1.2+2.8*m,49+38*d);
    }
    map.textAlign='center';map.textBaseline='middle';
    // These are original type and shading, not pixels harvested from the reference.
    map.font='700 123px KaiTi,STKaiti,SimSun,serif';
    [...'南京氣象學院'].forEach((c,i)=>{
     const x=640+1408*(.213+.115*i),y=358+[2,0,7,3,8,5][i];
     map.save();map.translate(x,y);map.rotate([-.025,.025,-.03,.014,-.02,.020][i]);
     map.scale([1,.88,.96,.91,.98,.88][i],[.97,1,.95,.96,.95,1][i]);
     map.fillStyle='#16261d';map.fillText(c,0,0);
     map.strokeStyle='rgba(35,46,37,.7)';map.lineWidth=.9;map.strokeText(c,0,0);map.restore()
    });
    function bronze(s,x,y){
     map.font='700 81px KaiTi,STKaiti,SimSun,serif';
     map.fillStyle='rgba(54,26,14,.84)';map.fillText(s,x+3,y+4.1);
     map.fillStyle='#bc9552';map.fillText(s,x,y);
     map.strokeStyle='#dab577';map.lineWidth=.83;map.strokeText(s,x-.5,y-.6);
    }
    for(const [c,x,y] of [['好',78,118],['勤',198,117],['學',76,254],['奮',194,250],['朴',418,120],['艱',538,118],['素',421,254],['苦',541,250]])bronze(c,x,y);
    function face(points,x,y,w,h,t=0xffffff){
     const k=front.v.length/3;
     for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]])front.vertex(v(p,...points[i+(j?3-2*i:0)]),t,(x+1+Math.max(w-2,1)*i)/wmap,1-(y+1+Math.max(h-2,1)*(1-j))/hmap);
     front.i.push(k,k+1,k+2,k,k+2,k+3);
    }
    const panel=(x0,x1,y0,y1,z,x,y,w,h,c)=>face([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],x,y,w,h,c);
    panel(-16.55,-10.257,.425,9.545,-2.909,0,0,320,480);
    panel(10.257,16.55,.425,9.545,-2.909,320,0,320,480);
    panel(-10.30,10.30,7.630,9.525,-3.132,640,256,1408,208);
    panel(-17.11,17.11,10.514,10.951,-3.910,640,0,1408,91);
    panel(-16.78,16.78,9.479,10.48,-3.60,1540,96,508,144,0xeee7da);
    for(const s of [-1,1]){
     const q=s*5.07;
     panel(q-.491,q+.491,.47,7.42,-2.953,1090,96,448,144);
     const x=s*13.404;
     panel(x-3.136,x+3.136,.43,9.53,2.908,640,96,448,144,0xb6aba4);
    }
    face([[-16.78,9.452,3.58],[16.78,9.452,3.58],[16.78,9.452,-3.58],[-16.78,9.452,-3.58]],1540,96,508,144,0xc4b8a8);
    const atlas=texture(map);atlas.wrapS=atlas.wrapT=T.ClampToEdgeWrapping;atlas.anisotropy=Math.min(atlas.anisotropy,8);
    front.emit(mat({map:atlas,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),0,360).name='校史 · 老校门原貌砖石';
   }
   // Water Tower Park. The shaft, haunches and tank are visible from the
   // approach; the openwork rim, maintenance cage and portholes are near LOD.
   {
    const p=P(419,344,base,-1.72),a=group(p),g=group(p,2),stone=0xcfc2ae,
     cast=0xb6aa99,rust=0x92392c,ochre=0xbb654a,ring=0x5b4e42;
    for(const [y,r,t,h,tint] of [[-.08,9.32,9.32,.36,0xa39e94],[.28,8.06,8.06,.28,0xb6afa2],[.56,4.14,3.7,.86,cast],
     [1.42,3.7,3.21,20.6,stone],[22.02,3.22,6.26,2.91,cast],[24.93,6.26,7.06,.61,0xc7bda9],
     [25.54,7.14,7.03,2.24,stone],[27.78,7.26,7.26,.29,cast],[28.07,7.26,7.49,.37,plaster],
     [28.44,7.49,7.49,.19,0xb2a48f],[28.63,7.08,7.08,.34,plaster]])roundel(a,p,0,y,0,r,t,h,tint,24);
    apron(g,p,.581,4.12,4.12,2.28,0x746454,0xb6afa2,24);
    for(const [x,d] of [[-6.7,.3],[6.7,-.3]]){
     const b=m(p,x,.56,0,d+PI/2);
     for(let j of [-1,1])B(g,b,j*1.36,0,0,.22,.41,.79,0x504948);
     for(let j=0;j<4;j++)B(g,b,0,.41,-.34+j*.22,3.47,.082,.19,0x805039);
     B(g,b,0,.52,.34,3.48,.42,.146,0x88563b);
    }
    B(a,p,0,.56,-3.6,1.8,3.28,.48,0x65513e);B(g,p,0,3.84,-3.68,2.28,.17,1.6,rc);
    for(let j=0;j<12;j++){
     const q=m(p,0,0,0,j*PI/6);
     // Shaped radial corbels and undercut struts at the flared head.
     for(let s of [-.19,.19])a.face(v(q,s,19.61,-3.19),v(q,s,22.12,-3.14),v(q,s,25.45,-6.94),v(q,s,24.87,-6.99),cast);
     a.face(v(q,-.19,19.61,-3.19),v(q,-.19,24.87,-6.99),v(q,.19,24.87,-6.99),v(q,.19,19.61,-3.19),0x92816d);
     if(j%2===0){
      for(let k=0;k<5;k++){
       const z=-3.665+k*.086,y=4.98+k*3.63;
       function disc(r,t,d){
        for(let i=0;i<8;i++){
         const F=h=>v(q,r*cos(h*PI/4),y+r*sin(h*PI/4),z-d);
         g.face(v(q,0,y,z-d),F(i),F(i+1),null,t);
        }
       }
       disc(.345,0xb09b89,.016);disc(.259,0x3c403c,.048);
      }
     }
     for(let k=0;k<2;k++){
      const r=m(q,0,0,0,k*PI/12),H=30.62;
      slab(g,r,0,28.88,-7.04,.109,H-28.88,rust);
      for(let y of [29.41,H])g.face(v(r,0,y,-7.04),v(r,1.82,y,-6.8),v(r,1.82,y+.104,-6.8),v(r,0,y+.104,-7.04),rust);
      // Bent half rings in the parapet, as opposed to a second closed drum.
      const loop=(t,d)=>{const x=.91+d*cos(t*PI/4);return v(r,x,29.99+d*sin(t*PI/4),-7.04+.132*x)};
      for(let h=0;h<8;h++)g.face(loop(h,.477),loop(h+1,.477),loop(h+1,.566),loop(h,.566),ochre);
     }
    }
    const u=m(p,0,0,0,-.85);
    for(let s of [-1,1]){
     line(g,u,[s*.41,20.2,-4.04],[s*.41,25.24,-7.93],.096,ring);
     line(g,u,[s*.41,25.24,-7.93],[s*.41,30.52,-7.93],.096,ring);
     line(g,u,[s*.41,30.52,-7.93],[s*.41,30.52,-6.76],.096,ring);
    }
    for(let j=0;j<10;j++){
     slab(g,u,0,20.22+j*.5,-4.04-.388*j,.85,.081,ring);
     slab(g,u,0,25.33+j*.51,-7.93,.85,.081,ring);
    }
    for(let d of [-.42,.42])line(g,u,[d,.57,-4.03],[d,20.31,-4.03],.097,ring);
    for(let i=0;i<39;i++)slab(g,u,0,.83+i*.51,-4.02,.83,.084,ring);
    for(let i=0;i<10;i++){
     const y=2.15+i*1.99;
     for(const s of [-1,1])g.face(v(u,s*.49,y,-3.29),v(u,s*.49,y,-4.71),v(u,s*.49,y+.078,-4.71),v(u,s*.49,y+.078,-3.29),ring);
     for(let j=0;j<4;j++){
      const F=(k,t)=>v(u,.49*cos(k*PI/4),y+t,-4.71-.49*sin(k*PI/4));g.face(F(j,0),F(j+1,0),F(j+1,.078),F(j,.078),ring);
     }
    }
    for(let d of [-.49,0,.49])line(g,u,[d,2.09,d?-4.71:-5.2],[d,20.1,d?-4.71:-5.2],.06,ring);
   }
  }
  eastGate();weather();heritage();
  function mansard(p,w,d,y,h){
   const g=group(p),q=m(p,0,y),V=(a,b,j)=>v(q,(w/2+.45-w*.064*j)*a,h*j,(d/2+.45-d*.228*j)*b);
   for(let k of [-1,1]){
    g.face(V(k,-1,0),V(k,1,0),V(k,1,1),V(k,-1,1),0x404d55);
    g.face(V(-1,k,0),V(1,k,0),V(1,k,1),V(-1,k,1),0x4e5b63);
   }
   g.face(V(-1,1,1),V(1,1,1),V(1,-1,1),V(-1,-1,1),0x697984);
  }
  function library(detailContext){
   // Clock court, NUIST. Original procedural model, fixed to the old site axis.
   const p=P(586,488),a=group(p),g=group(p,2),pane=new Batch(),dial=new Batch(),tile=new Batch();
   const limestone=0xc9c4b7,cap=0xe0dbcc,sand=0xafa793,mortar=0x8f8372,slate=0x283f60,ink=0x15293b,brass=0xb78c46,lamp=0xffd377;
   const coated=(ctx,geo,em,limit,name)=>{
    const map=texture(ctx),mm=mat({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:em});
    geo.emit(mm,1,limit).name='南信大 · 图书馆 · '+name;
   };
   ground(p,147,105,0xbcb7a8);
   // One bay per repeat: three reading rooms above a recessed public arcade.
   const b=canvas(512,1024),fill=(c,x,y,w,h)=>{b.fillStyle=c;b.fillRect(x,y,w,h)};
   for(let floor=0;floor<4;floor++){
    const y=floor*256,u=b.createLinearGradient(0,y,0,y+256);
    u.addColorStop(0,'#14283d');u.addColorStop(.17,'#416180');u.addColorStop(.66,'#294865');u.addColorStop(1,'#102134');
    fill(u,0,y,512,256);
    for(let i=0;i<6;i++){
     const x=2+i*85,shade=hash(i+43,floor+36);
     fill('rgba(10,15,29,'+.28*shade+')',x,y,84,254);
     fill('rgba(168,208,224,.18)',x+5,y+19,7,173);
     if(shade>.53){
      fill('rgba(188,201,209,.38)',x+5,y+10,76,34+shade*68);
      for(let j=0;j<shade*10+4;j++)fill('rgba(33,61,83,.29)',x+5,y+12+j*7,76,1);
     }
     if(shade>.66||floor===3)fill('rgba(255,228,175,.56)',x+14,y+47,53,4);
     fill('#1a2738',x,y+191,83,49);fill('#394f5e',x,y+194,83,3);
     for(let j=0;j<9;j++)fill(hash(i*17+j,floor*33)>.32?'#243546':'#4a5559',x+4+8*j,y+208,5,26);
     fill('#182834',x-3,y,9,256);fill('#718896',x-1,y,2,256);
    }
    fill('#172d3e',0,y,512,12);fill('#7896a1',0,y+12,512,3);
    fill('#1f3648',0,y+69,512,6);fill('#4a6573',0,y+70,512,2);
    fill('#122737',0,y+235,512,21);fill('#798184',0,y+241,512,3);
    if(floor===1||floor===2){fill('#606d73',165,y+202,179,50);fill('#c5c9bf',168,y+204,173,39)}
   }
   const roof=canvas(256,256);
   for(let y=0;y<8;y++)for(let x=-1;x<8;x++){
    const f=hash(x+15,y+23)*13,X=x*32+16*(y%2),Y=y*32;
    roof.fillStyle='rgb('+(40+f)+','+(65+f)+','+(99+f)+')';roof.fillRect(X,Y,32,32);
    roof.fillStyle='#223955';roof.fillRect(X,Y,1.5,32);roof.fillRect(X,Y+29,32,3);
    roof.fillStyle='#4a6582';roof.fillRect(X,Y,32,2);
   }
   function dormer(q,x,H,z,r){
    const V=(u,v1,d=0)=>v(q,x+u,H+v1,z-d);
    const f=(mesh,a1,b1,c1,d1,t)=>mesh.face(V(...a1),V(...b1),V(...c1),V(...d1),t);
    // Raised stone hood, tapered cheeks, inset glazing and metal reveals.
    f(a,[-r,0,.17],[r,0,.17],[.7*r,3.88,.17],[-.7*r,3.88,.17],ink);
    f(pane,[-.84*r,.19,.21],[.84*r,.19,.21],[.61*r,3.63,.21],[-.61*r,3.63,.21],0x92a7b7);
    for(const e of [-1,1]){
     f(a,[e*r,0,.05],[e*.7*r,3.88,.05],[e*.7*r,3.88,-1.93],[e*r,0,-.03],sand);
     line(a,q,[x+e*r,H,z-.32],[x+e*.7*r,H+3.88,z-.32],.55,cap);
     line(g,q,[x+e*.94*r,H,z-.6],[x+e*.66*r,H+3.76,z-.6],.075,limestone);
     B(g,q,x+e*.31*r,H+.08,z-.29,.086,3.43,.13,steel);
    }
    B(a,q,x,H+3.67,z+.56,r*1.44+.58,.37,2.58,limestone);
    B(g,q,x,H+3.99,z+.56,r*1.44+.77,.11,2.77,cap);
    B(g,q,x,H+2.43,z-.31,r*1.51,.095,.14,steel);
   }
   function block(x,z,w,d,H,ends){
    const q=m(p,x,0,z),R=H+4.72;
    B(a,q,0,-.14,0,w,H+.14,d,limestone);
    for(const [y,h,k,t] of [[.04,.79,.52,mortar],[5,.52,.93,sand],[5.52,.23,1.14,cap],[H-2.31,.32,.94,sand],[H-1.99,.23,1.08,cap],[H-.92,.28,1.05,sand],[H-.65,.41,1.4,cap],[H-.24,.2,1.27,mortar]]){
     B(a,q,0,y,0,w+k,h,d+k,t);
    }
    const V=(e,l,k)=>v(q,(w/2+.44-1.89*k)*e,H+4.72*k,(d/2+.44-1.89*k)*l);
    for(const e of [-1,1]){
     tile.face(V(e,-1,0),V(e,1,0),V(e,1,1),V(e,-1,1),0xffffff,round(d/3.4),1.4);
     tile.face(V(-1,e,0),V(1,e,0),V(1,e,1),V(-1,e,1),0xffffff,round(w/3.4),1.4);
    }
    B(a,q,0,R-.1,0,w-2.72,.22,d-2.72,limestone);
    B(a,q,0,R+.115,0,w-3.32,.08,d-3.32,0x7e8c96);
    // 7 blocks consume one sample each; see the court planting below.
    const az=rand(-.18,.18)*d;
    for(let j=0;j<2;j++){
     const rx=(j-.5)*3.14,rz=az;
     B(g,q,rx,R+.19,rz,2.87,.66,1.72,0x9da4a5);
     B(g,q,rx,R+.83,rz,2.95,.11,1.8,0xcfcebf);
     for(const e of [-1,1]){
      B(g,q,rx+.61*e,R+.946,rz,1,.035,1.4,0x607282);
      B(g,q,rx+.61*e,R+.986,rz,1.04,.037,.077,0x8f9aa2);
     }
    }
    for(let side=0;side<4;side++){
     const l=m(q,0,0,0,side*PI/2),W=side%2?d:w,Z=-(side%2?w:d)*.5;
     const n=side%2?6:w<17?2:3,dx=(W-2)/n;
     if(side%2&&(ends===0||side!==ends))continue;
     for(let j=0;j<n;j++){
      const X=(j+.5-n*.5)*dx,U=dx-1.97;
      slab(pane,l,X,.74,Z-.04,U,H-3.01,0xe4eef9);
      B(g,l,X,H-2.47,Z-.22,U+.29,.16,.45,sand);
      for(const e of [-1,1]){
       B(g,l,X+e*(U/2+.06),.72,Z-.135,.13,H-3,.24,mortar);
       B(g,l,X+e*(U/2+.245),.72,Z-.25,.28,H-2.9,.48,cap);
      }
      B(g,l,X,H-1.71,Z-.129,U+.05,.5,.31,sand);
      B(g,l,X,H-1.67,Z-.281,U-.08,.31,.12,limestone);
      dormer(l,X,H-.13,Z-.68,dx*.335);
     }
     for(let j=0;j<=n;j++){
      const X=(j-n*.5)*dx;
      B(a,l,X,5.71,Z-.17,1.54,H-8.07,.42,limestone);
      B(g,l,X,H-2.89,Z-.27,1.84,.45,.54,cap);
      B(g,l,X,5.71,Z-.22,1.82,.41,.58,cap);
     }
    }
   }
   block(0,0,21.42,31,18.72,0);
   for(const e of [-1,1]){
    block(17.07*e,0,12.74,25.7,18.28,0);
    block(29.8*e,.22,12.74,33.6,18.49,0);
    block(48.24*e,.75,24.17,41.3,18.99,e===1?1:3);
   }
   // Glazed entrance hall, inset doors, brass-edged canopy, stepped forecourt.
   for(let j=0;j<10;j++)B(g,p,0,.11+j*.135,-21.1+j*.55,17.97-j*.07,.144,13.5-j*1.10,0xbcb6a7);
   B(a,p,0,1.35,-16.38,15.62,5.37,1.73,ink);
   for(let j=-3;j<=3;j++){
    const x=j*2.08;
    slab(pane,p,x,1.43,-17.27,1.96,4.8,0xbacbd0,.33,.23);
    B(g,p,x+1,1.39,-17.32,.115,4.94,.13,brass);
    B(g,p,x,4.83,-17.32,2.01,.12,.13,brass);
    for(const u of [-1,1])B(g,p,x+.17*u,2.39,-17.41,.052,1.17,.09,cap);
   }
   for(const x of [-7.78,-5.84,5.84,7.78]){
    B(a,p,x,1.22,-20.36,.71,5.49,.71,limestone);
    B(g,p,x,1.39,-20.36,.97,.45,.97,sand);
    B(g,p,x,5.99,-20.36,.88,.53,.88,sand);
   }
   B(a,p,0,6.43,-18.81,17.38,.73,6.83,limestone);
   B(g,p,0,6.52,-18.89,17.56,.17,6.88,brass);
   B(a,p,0,7.16,-19.95,12.94,2.78,2.85,ink);
   label(m(p,0,7.2,-21.4),12.78,2.65,'图 书 馆','NUIST   /   UNIVERSITY LIBRARY','#203448','#ffe2a7',1);
   for(const e of [-1,1]){
    for(let j=0;j<10;j++){
     B(g,p,e*6.92,.215+j*.135,-27.77+j*1.1,.54,.09,.14,mortar);
     if(j%3===0)B(g,p,e*6.92,.215+j*.135,-27.77+j*1.1,.081,.91,.081,brass);
    }
    line(g,p,[e*6.92,1.1,-27.86],[e*6.92,2.32,-17.73],.093,brass);
    for(let j=0;j<4;j++){
     const x=e*(15.7+j*13.6);
     B(g,p,x,.102,-42.72,11.76,.051,.21,0x8d897f);
     B(g,p,x,.102,-43.23,11.76,.049,.075,0x999486);
     B(g,p,x,.097,-45.72,.17,.056,5.87,0x9c9487);
    }
   }
   // Match the old 70-sample layout: 7 above + 21 x 3 for broadleaf trees.
   // Keep the library sign and the clocks readable from the approach road.
   for(let e of [-1,1])for(let k=0;k<4;k++){
    const x=e*(32+8*k),z=-34;
    B(g,p,x,.095,z,6.24,.32,10.38,sand);B(g,p,x,.401,z,5.84,.44,10,0x3f653e);
    B(g,p,x,.826,z,5.17,.09,9.52,0x627d45);
    const H=hash(x,k)*5+8;
    plant(586+x,base+.68,488-z+1.89,H,2,true);
    plant(586+x+.47*e,base+.68,488-z-2.36,H*.81,2,true);
   }
   for(const [x,z] of [[-66,19],[-66,-15],[66,21],[66,-11],[-65,-31]])plant(586+x,base+.04,488-z,11.3+2.83*hash(x,z),2,true);
   coated(b,pane,.127,560,'阅览室窗墙');
   coated(roof,tile,.115,780,'黛蓝折檐');
   // The square bell tower is deliberately detached from the roof, not a sign.
   const t=m(p,13,0,-22.19),light=new Batch();
   B(a,t,0,.04,0,7.67,33.57,7.67,limestone);
   const belt=(y,width,h,c,mesh=a)=>B(mesh,t,0,y,0,width,h,width,c);
   for(const row of [[.09,9.65,.36,mortar],[.45,9.24,.24,cap],[.69,8.72,2.31,sand],[3,8.84,.26,cap],[3.26,8.34,.31,sand],[32.11,8.44,.31,cap],[32.42,8.76,.39,sand],[32.81,9.05,.33,limestone],[33.14,9.42,.38,cap],[33.52,9.19,.28,mortar],[33.80,9.16,1.18,brass],[34.98,9.58,.23,lamp],[35.21,9.32,.27,ink],[35.48,8.97,5.89,0x16324c],[41.37,9.06,.13,brass]])belt(...row);
   const c=canvas(512,512);c.translate(256,256);
   const circle=(r,paint,thickness=0)=>{
    c.beginPath();c.arc(0,0,r,0,TAU);
    if(thickness){c.strokeStyle=paint;c.lineWidth=thickness;c.stroke()}
    else {c.fillStyle=paint;c.fill()}
   };
   c.fillStyle='#16324c';c.fillRect(-256,-256,512,512);
   circle(254,'#081c34');circle(249,'#e6c37d',9);circle(235,'#ffdc97',3);
   const medium=c.createRadialGradient(-75,-87,11,0,0,223);
   medium.addColorStop(0,'#fffef5');medium.addColorStop(.6,'#ebf3f2');medium.addColorStop(1,'#b6d4e6');
   circle(223,medium);circle(207,'#54708b',2);circle(149,'#93bac9',2);
   for(let i=0;i<60;i++){
    c.save();c.rotate(i*TAU/60);
    const h=i%5===0;c.fillStyle=h?'#0e2545':'#294461';c.fillRect(h?-7:-3,-215,h?14:6,h?31:16);
    c.restore();
   }
   c.textAlign='center';c.textBaseline='middle';c.font='bold 46px Georgia,serif';c.fillStyle='#17304b';
   for(let i=1;i<=12;i++)c.fillText(String(i),154*sin(i*PI/6),-154*cos(i*PI/6)+3);
   function hand(angle,r,w,tint){
    c.save();c.rotate(angle);c.fillStyle=tint;c.beginPath();c.moveTo(0,-r);c.lineTo(w,-r*.5);c.lineTo(w*.48,26);c.lineTo(-w*.48,26);c.lineTo(-w,-r*.5);c.closePath();c.fill();c.restore();
   }
   hand(10.1333*PI/6,131,18,'#102336');hand(8*PI/30,190,11,'#071e36');hand(32*PI/30,192,3,'#b24d28');
   circle(17,'#23374e');circle(10,'#e5ad56');
   for(let s=0;s<4;s++){
    const q=m(t,0,0,0,s*PI/2);
    B(g,q,0,.72,-4.39,3.88,2.04,.116,0x937e59);
    B(g,q,0,.94,-4.475,3.47,1.74,.09,ink);
    for(let k=0;k<11;k++)B(g,q,0,.99+k*.154,-4.566,3.51,.067,.114,steel);
    slab(a,q,0,3.51,-3.84,.96,27.72,0x203549);
    for(let e of [-1,1]){
     B(a,q,e*3.47,3.56,-3.74,.91,28.55,.72,cap);
     B(a,q,e*.76,3.56,-3.875,.43,27.87,.19,cap);
     B(g,q,e*.52,3.57,-3.868,.075,27.44,.12,sand);
     B(g,q,e*2.92,3.6,-3.919,.093,28.41,.2,mortar);
     B(g,q,e*3.65,35.35,-4.52,.28,5.92,.21,brass);
     B(g,q,e*4.18,35.27,-4.52,.43,6.11,.26,slate);
    }
    for(let j=0;j<27;j++){
     const yy=3.7+j*1.04;
     for(const e of [-1,1])slab(g,q,e*1.978,yy,-3.861,1.88,.05,0x978c7d);
     if(j%2===1)slab(g,q,0,yy,-3.865,.95,.077,steel);
    }
    for(let k=-6;k<=6;k++){
     B(g,q,k*.668,33.79,-4.587,.083,1.21,.129,0x77572b);
     slab(light,q,k*.668,33.97,-4.63,.499,.782,k%2===0?lamp:0xe3a954);
     B(g,q,k*.653,35.46,-4.506,.065,5.77,.063,0x2b4e65);
    }
    slab(dial,q,0,35.85,-4.68,5.17,5.17,0xffffff);
    for(let j=0;j<40;j++){
     const ring=(n,r,z)=>[sin(n*PI/20)*r,38.435+cos(n*PI/20)*r,z];
     line(g,q,ring(j,2.602,-4.72),ring(j+1,2.602,-4.72),.138,brass);
    }
    const V=(x,y,d)=>v(q,x,y,-d);
    // Slate cap plus four projecting cross gables; valleys run into the hip.
    const peak=54.16,hip=41.48,half=4.59,apex=47.45,front=4.86;
    a.face(V(-half,hip,half),V(half,hip,half),V(0,peak,0),null,s%2?slate:0x213856);
    a.face(V(-4.28,41.25,front),V(4.28,41.25,front),V(0,apex,front),null,0x233f57);
    for(const e of [-1,1]){
     a.face(V(e*4.59,41.28,front+.22),V(0,apex+.39,front+.22),V(0,apex+.39,1.85),V(e*4.59,41.28,1.85),slate);
     line(a,q,[0,apex+.3,-front-.26],[e*4.59,41.32,-front-.26],.31,brass);
     line(light,q,[0,apex+.3,-front-.46],[e*4.59,41.32,-front-.46],.109,lamp);
     line(g,q,[0,apex-.38,-front-.12],[e*3.91,41.38,-front-.12],.127,0x8b7849);
     line(g,q,[0,peak,0],[e*half,hip,-half],.07,steel);
    }
    for(let k=-5;k<=5;k++){
     const h=4.8-abs(k)*.86;
     B(g,q,k*.57,41.25,-front-.04,.114,h,.12,0x486279);
     B(g,q,k*.57,41.22,-front-.06,.26,.16,.17,brass);
    }
    line(light,q,[-4.53,41.26,-4.91],[4.53,41.26,-4.91],.074,0xe1a749);
   }
   roundel(a,t,0,53.94,0,.28,.14,.87,brass,8);roundel(a,t,0,54.78,0,.072,.034,7.54,steel,7);
   roundel(g,t,0,62.28,0,.068,.007,.2,lamp,6);
   coated(c,dial,.45,704,'四面钟');
   light.emit(mat({emissive:0xe1a542,emissiveIntensity:.48}),0,530).name='图书馆 · 铜檐导光槽';
   root.WBCampusLibrary1217?.dress(detailContext,p);
  }
  function field(x,z,w,h,labelText,yaw=0){
   const p=P(x,z,base+.103,yaw),a=group(p),g=group(p,2),r=w/2,l=(h-w)/2;
   ground(p,w+4,h+4,0x609055,.012);
   for(let j=0;j<2;j++)for(let i=0;i<20;i++){
    const ring=(k,d,y)=>v(p,(r-d)*cos(PI*(j+k/20)),.034+y,(r-d)*sin(PI*(j+k/20))+(j?-l:l));
    a.face(ring(i,0,0),ring(i+1,0,0),ring(i+1,7,0),ring(i,7,0),0xb55743);
    for(let d=0;d<=7;d++)g.face(ring(i,d,.021),ring(i+1,d,.021),ring(i+1,d+.082,.021),ring(i,d+.082,.021),ivory);
   }
   for(let e of [-1,1]){
    B(a,p,e*(r-3.5),.02,0,7,.014,l*2,0xb55743);
    for(let d=0;d<=7;d++)B(g,p,e*(r-d),.041,0,.08,.014,l*2,ivory);
    B(g,p,e*(r-9),.043,0,.14,.019,l*2+8,ivory);
    B(g,p,0,.043,e*(l+4),w-18,.019,.15,ivory);
    B(g,p,0,.043,e*(l-3),w*.4,.019,.15,ivory);
    for(let d of [-1,1])B(g,p,w*.2*d,.043,e*(l+.5),.15,.019,7,ivory);
    for(let s of [-1,1]){B(g,p,s*3.61,.04,e*(l+4),.16,2.68,.16,ivory);if(x!==1347){B(g,p,s*(r+1.24),.03,e*l,.28,15.7,.29,steel);B(g,p,s*(r+1.24),15.7,e*l,3.47,1.75,.44,0xe0decb)}
     else{
      // Move only the four East Field racks beside the straights; face the LEDs into the pitch.
      const lamp=m(p,s*(r+1.65),0,e*l*.50);
      B(g,lamp,0,.03,0,.22,13.72,.22,0x495965);B(g,lamp,0,.025,0,.46,.86,.46,0x626e75);
      for(let k=0;k<2;k++){
       B(g,lamp,0,13+k*.57,0,.18,.12,2.84,steel);
       for(let j=-2;j<=2;j++){
        B(g,lamp,-s*.15,12.86+k*.57,j*.56,.22,.435,.515,0x435360);
        B(g,lamp,-s*.27,12.9+k*.57,j*.56,.04,.34,.428,0xe8e0cb);
       }
      }
     }}
    B(g,p,0,2.67,e*(l+4),7.4,.15,.16,ivory);
   }
   B(g,p,0,.043,0,w-18,.019,.15,ivory);
   for(let k=0;k<5;k++)B(a,p,r+4+.76*k,0,0,.79,.63+k*.43,l*2+12,k%2?0x3282a4:ivory);
   B(a,p,r+8,0,0,.43,3.7,l*2+11,steel);
   B(a,p,r+8,3.7,0,1.31,.97,l*2+11,grey);
   label(m(p,0,.43,-h/2-2.8),15,2.49,labelText,'TRACK & FIELD','#255064','#f7f9ea');
   B(a,p,0,.09,-h/2-2.36,15.44,2.99,.76,steel);
  }
  function lakeScene(){
   const q=P(358,495,0),a=group(q),g=group(q,2);
   if(root.WBShoal)root.WBShoal.dress(c);
   for(let k=0;k<79;k++){
    const t=TAU*k/79,x=358+62*cos(t),z=504+86*sin(t),h=terrain(x,z);
    if(h<1.2||h>3.17)continue;
    for(let j=0;j<4;j++)plant(x+rand(-1,1),h-.14,z+rand(-.6,.6),rand(1,2.64),3,true);
   }
   for(let k=0;k<5;k++){
    const p=P(344+k*6+rand(-1,1),465+k*4+rand(-1,1),.08,k*.7);
    if(root.WBShoal)continue; // Keep seed consumption and downstream tree placement unchanged.
    roundel(g,p,0,0,0,.8,.59,.36,ivory);line(g,p,[0,.13,0],[0,.95,.74],.235,ivory);
    line(g,p,[0,.91,.74],[0,1.03,1.04],.22,ivory);line(g,p,[0,.97,1.04],[0,.9,1.31],.16,0xce7730);
   }
   // Bow pedestrian bridge across the mouth of the lake.
   for(let i=-14;i<14;i++){
    const arch=(u,v,y)=>[366+u*6.35,3.26+4.53*cos(u*PI/28)+y,526+v+u*.68];
    a.face(arch(i,-2.4,0),arch(i,2.4,0),arch(i+1,2.4,0),arch(i+1,-2.4,0),0xc8b99f);
    for(let e of [-1,1]){
     let z=2.26*e;a.face(arch(i,z,.02),arch(i,z,-.84),arch(i+1,z,-.84),arch(i+1,z,.02),0xb5a990);
     beam(g,arch(i,z,0),arch(i,z,1.24),.24,ivory);beam(g,arch(i,z,1.03),arch(i+1,z,1.03),.21,ivory);
    }
    if(i%4===0){
     const [x,y,z]=arch(i,0,0),pier=(h,w,d,t,c)=>a.box(local(x,h,z,-.107),w,t,d,c,1);
     // Broad cut-stone cap, darker water-stained plinth and weathered body.
     pier(-2.6,2.30,2.70,y+1.64,0xc9bdac);
     pier(y-1.17,2.79,4.34,.34,0x968878);pier(y-.86,3.02,4.42,.53,0xb9ae99);
     pier(-.35,2.64,2.95,.59,0x756f5c);pier(.23,2.53,2.82,.20,0x958e75);
     for(let j=1.13;j<y-1.3;j+=1.47)pier(j,2.35,2.74,.065,0x9e988b);
    }
   }
  }
  library(c);field(708,471,56,103,'风云操场',-.08);field(211,619,73,136,'西苑操场',.17);field(1347,229,52,108,'东苑操场',.13);lakeScene();
  function extras(){
   const p=P(820,471),a=group(p);building(p,67,31,4,clay);ground(p,83,66,0xb6b5a5);
   B(a,p,0,0,-17,63,14,2,glass);for(let j=-7;j<=7;j++)B(a,p,j*4,0,-19,.71,13,2.22,ivory);B(a,p,0,13,-19,64,2.24,6.3,ivory);
   label(m(p,0,13.1,-22.24),16,2.05,'风云剧场','FENGYUN THEATRE','#e1d2af','#814029');
   const court=P(1263,232,base,.16),g=group(court);
   // The old three-storey fill consumed the six calls below for its rooftop vents.
   // Preserve procedural surroundings (including tree positions) exactly.
   for(let k=0;k<3;k++){rand(-.39,.39);rand(-.33,.33)}
   (function gymCourt(q){
    // Local east is negative X, local north is positive Z. The east entry
    // faces the running track, not the road. All panels are modeled, no photo texture.
    const fins=group(q,2),panes=new Batch(),foil=new Batch(),plate=new Batch();
    const pos=(x,y,z)=>v(q,-x,y,z);
    const box=(a,x,y,z,w,h,d,c)=>B(a,q,-x,y,z,w,h,d,c);
    const strut=(a,b,w,c,batch=fins)=>beam(batch,pos(...a),pos(...b),w,c);
    const patch=(o,a,b,c,d,t)=>o.face(pos(...a),pos(...b),pos(...c),pos(...d),t);
    const alloy=0xe5dfce,ink=0x344852,silver=0xa9b9ba,skirt=0x899794,bronze=0xb19464;
    const roof=x=>{const t=(x+47)/94;return 27.6-2.5*t-22.8*t*t};
    const head=x=>roof(x)-4.38;
    // Matched top/bottom shell, folded edge, standing seams and perforated shadow line.
    const lo=-47,hi=47,D=27.25;
    for(let i=0;i<48;i++){
     const a=lo+(hi-lo)*i/48,b=lo+(hi-lo)*(i+1)/48,h=roof(a),k=roof(b);
     const U=(x,y,z,dy=0)=>[x,y+dy,z];
     patch(g,U(a,h,-D),U(b,k,-D),U(b,k,D),U(a,h,D),i%2?0xb0bfc4:0xb8c6c8);
     patch(g,U(a,h,-D,-.71),U(a,h,D,-.71),U(b,k,D,-.71),U(b,k,-D,-.71),i%3?0x958d83:0x8b847b);
     strut([a,h+.03,-D],[a,h+.03,D],.075,0x87989e);
     strut([a,h-.82,-D],[a,h-.82,D],.21,i%2?0xadaca1:0xcbc6b6);
     for(const z of [D,-D]){
      patch(g,U(a,h,z),U(b,k,z),U(b,k,z,-.71),U(a,h,z,-.71),i%2?0xb1c2c9:0xbccad0);
      strut([a,h+.025,z],[b,k+.025,z],.112,alloy);
      strut([a,h-.696,z],[b,k-.696,z],.106,0x506576);
      strut([a,h,z],[a,h-.68,z],.047,0x607484);
     }
    }
    for(const x of [lo,hi]){
     box(g,x,roof(x)-.715,0,.26,.716,2*D,0xdce1d9);
     box(fins,x,roof(x)-.748,0,.3,.073,2*D,ink);
     for(let z=-26;z<=26;z+=2)box(fins,x,roof(x)-.68,z,.28,.66,.045,skirt);
    }
    // East gate: spatial Warren cantilevers. Narrow leading edge, deep heels.
    for(let i=0;i<=12;i++){
     const z=-25.2+i*4.2;
     const bottom=x=>roof(x)-1.03-3.5*(x+47)/13.4;
     const A=x=>[x,bottom(x),z],T=x=>[x,roof(x)-.82,z];
     strut(A(-46.8),A(-33.55),.184,ink,g);
     strut(T(-46.8),T(-33.55),.128,silver);
     for(let j=0;j<5;j++){
      const x=-46.8+j*2.65;
      strut(A(x),T(x+1.32),.093,skirt);
      strut(T(x+1.32),A(x+2.65),.115,0xa39986);
      if(i<12&&(j%2===0||i%3===1)){
       strut(A(x),[x,bottom(x),z+4.2],.088,ink);
       strut(A(x),[x+2.65,roof(x+2.65)-.89,z+4.2],.085,0x716b62);
      }
     }
     if(i>0&&i<12&&i%2===0){
      strut([-42.2,bottom(-42.2),z],[-34.2,17.55,z],.255,0x656265,g);
      strut([-42.2,bottom(-42.2)-.18,z],[-34.2,17.31,z],.116,alloy);
     }
    }
    // Deep steel drums behind the thin envelope, dropping with the roof at the west foot.
    const E=-33.6,W=35.7,F=23.78;
    for(let i=0;i<28;i++){
     const a=E+(W-E)*i/28,b=E+(W-E)*(i+1)/28,h=roof(a)-.74,k=roof(b)-.74;
     patch(g,[a,h,-23],[a,h,23],[b,k,23],[b,k,-23],0x757573);
     for(const e of [-1,1]){
      const z=e*23.02,l=head(a),t=head(b);
      patch(g,[a,.09,z],[a,l,z],[b,t,z],[b,.09,z],0x43555b);
      patch(g,[a,l,z],[a,h,z],[b,k,z],[b,t,z],i%2?0xa59e93:0xaaa49b);
      strut([a,l+.2,z+e*.05],[a,h,z+e*.05],.055,0x746f6d);
      strut([a,l+.22,z+e*.55],[a-1,roof(a-1)-.71,z+e*2.85],.092,skirt);
      strut([a,l+.22,z+e*.55],[a+1,roof(a+1)-.71,z+e*2.85],.095,0xbdbeb7);
      strut([a,l+.12,F*e],[b,t+.12,F*e],.42,silver,g);
      strut([a,l-.14,F*e],[b,t-.14,F*e],.105,ink);
     }
    }
    for(const e of [-1,1]){
     // Terminal cross-ties close the last open truss at the louvered corner.
     strut([-33.55,head(E)-.06,e*25.2],[-33.55,head(E)-.06,e*21],.188,ink,g);
     strut([-34.47,head(E)+.14,e*25.2],[-34.47,roof(-34.47)-.83,e*25.2],.158,alloy);
     strut([-35.01,head(E)+.1,e*24.5],[-33.61,head(E)+.1,e*23.8],.161,skirt);
     strut([-33.56,head(E)+.1,e*23.77],[-33.56,head(E)+.1,e*25.2],.21,skirt);
    }
    box(g,35.65,0,0,.34,roof(W)-.88,46.1,0x696d6c);
    box(g,46.31,0,0,1.5,1.75,53.8,0x5e6664);
    for(let i=-4;i<=4;i++){
     strut([45.1,.05,i*6.15],[36,roof(36)-1.19,i*6.15],.55,0x6c7578,g);
     strut([42,.05,i*6.15],[45.8,roof(45.8)-.81,i*6.15],.18,silver);
    }
    // Curved curtain wall: continuous vertical UVs clip each pane at the eave,
    // preserving horizontal floor lines and a separate recessed entrance strip.
    function glazingPanel(a,b,u,w,tint){
     const k=panes.v.length/3;
     for(const [pt,uv] of [[a,u],[b,w]]){
      panes.vertex(pos(pt[0],.18,pt[2]),tint,uv,0);
      panes.vertex(pos(...pt),tint,uv,(pt[1]-.18)/23);
     }
     panes.i.push(k,k+2,k+3,k,k+3,k+1);
    }
    const n=12;
    for(const e of [-1,1]){
     const card=F*e;
     for(let i=0;i<n;i++){
      const x=-28.9+i*5.34,b=x+5.34;
      glazingPanel([x,head(x),card],[b,head(b),card],i/4,(i+1)/4,i%4===0?0xdce8ea:0xffffff);
      box(g,x,.19,card+.123*e,.205,head(x)-.19,.27,0x8ea8a9);
      for(let h of [4.55,9.45,14.35,19.25]){
       if(head(x)<h+.1)continue;
       let z=b;
       if(head(b)<h+.1)z=x+5.34*(head(x)-h-.1)/(head(x)-head(b));
       box(fins,(x+z)/2,h,card+.086*e,z-x,.17,.16,0x96a9a8);
      }
      if(i<10){
       const f=card+.105*e;
       box(fins,x+2.67,2.95,f,5.21,.145,.16,0x4b6464);
       for(let j=1;j<=3;j++)box(fins,x+j*1.333,.23,f,.09,2.72,.15,0x869d9e);
      }
     }
     box(g,-31.56,.04,card-.84*e,5.92,head(-30),2.95,0x526866);
     box(g,-31.56,head(-30)-.12,card-.79*e,6.04,.49,3.16,0xb3b8b0);
     // Folded charcoal louvers run around the corner, not pasted onto it.
     for(let i=0;i<32;i++){
      const y=.87+.654*i;
      box(fins,-31.62,y,card+.857*e,6.34,.145,.74,i%3===0?0x78888a:0x597174);
      box(fins,-34.505,y,card-.81*e,.572,.145,4.04,0x688083);
      box(fins,-31.62,y+.124,card+1.219*e,6.34,.036,.059,0xb4af9f);
     }
     for(let i=0;i<4;i++)box(fins,-34.38+i*1.79,.24,card+.75*e,.115,21.3,.17,ink);
     box(g,32.97,.12,card+.12*e,5.7,3.31,.92,skirt);
     for(let j=0;j<10;j++)box(fins,32.97,.38+j*.29,card+.621*e,5.47,.128,.115,0x515e60);
     // Suspended glass blades and trussed headers.
     for(let i=0;i<10;i++){
      const a=-28.54+i*5.36,b=a+5.36,z0=24.06*e,z1=30.45*e;
      patch(foil,[a,7.75,z0],[a,6.87,z1],[b,6.87,z1],[b,7.75,z0],0x74999b);
      strut([a,6.85,z1],[b,6.85,z1],.142,silver,g);
      for(let j=0;j<4;j++){
       const x=a+j*1.34;
       strut([x,7.76,z0],[x,6.88,z1],.084,alloy);
      }
      for(const x of i===9?[a,b]:[a]){
       strut([x,min(11.8,head(x)-.36),z0],[x,6.84,z1],.118,0xe1e2d5,g);
       strut([x,7.03,z0],[x,6.78,z1],.107,silver);
       strut([x,3.94,z0],[x,6.99,28.9*e],.083,silver);
       for(let j=0;j<5;j++){
        const y=d=>j%2?d:1-d;
        strut([x,6.96-j*.042+y(0)*(.8-.13*j),z0+j*1.277*e],[x,6.93-j*.042+y(1)*(.66-.13*j),z0+(j+1)*1.277*e],.063,alloy);
       }
      }
     }
    }
    // Cream tiled piers, full-height round columns and glazed front.
    box(g,-33.21,0,0,.8,roof(E)-.78,46.12,0x978f85);
    for(const e of [-1,1]){
     box(g,-33.89,0,e*18.88,1.49,head(E),5.67,0xdad5c8);
     for(let k=1;k<11;k++)box(fins,-34.65,k*1.97,e*18.88,.04,.045,5.67,0x9b9990);
     for(let k=-1;k<=1;k++)box(fins,-34.65,.14,e*18.88+1.4*k,.049,head(E)-.19,.034,0x969b99);
    }
    for(let i=0;i<6;i++){
     const z=-16.2+i*5.4;
     glazingPanel([-33.82,head(E),z],[-33.82,head(E),z+5.4],i/4,(i+1)/4,0xfff5e8);
     if(i>0){
      roundel(g,q,34.25,.07,z,.33,.34,head(E)-.07,0xc5c5b8,12);
      roundel(fins,q,34.25,.1,z,.48,.48,.52,0x819090,12);
     }
     for(let j=1;j<4;j++)box(fins,-33.95,.5,z+j*1.35,.16,4.29,.099,skirt);
     strut([-34.34,14.87,z],[-42.4,10.19,z],.096,alloy,g);
     strut([-34.11,6.83,z],[-39.47,10.33,z],.132,skirt);
    }
    box(g,-34.17,head(E)-.15,0,1.15,.49,43.5,0xdedfd9);
    box(g,-34.13,head(E)+.31,0,1.18,.165,43.5,ink);
    box(g,-34.14,.12,0,1.89,.43,33.68,0xa8a7a0);
    for(let j=0;j<3;j++)box(g,-35.48-j*.82,.071,0,.835,.336-.1*j,32.78,j%2?0xbcb7ae:0xacaca5);
    box(fins,-34.04,3.53,0,.33,.42,32.42,ink);
    for(const j of [-1,0,1]){
     const z=j*10.8+2.7;
     box(fins,-34.11,.49,z,.3,3.04,4.43,0x163840);
     for(const d of [-1,1]){
      box(fins,-34.34,.52,z+d*1.79,.19,2.92,.138,silver);
      box(fins,-34.32,.55,z+d*.86,.087,2.79,1.64,0x285059);
      box(fins,-34.48,1.61,z+d*.17,.084,.78,.048,alloy);
      box(fins,-34.38,1.55,z+d*.85,.059,.042,1.58,silver);
     }
     box(fins,-34.32,3.39,z,.3,.11,3.63,alloy);
     box(fins,-34.72,3.84,z,.12,.046,1.76,0xf3d097);
     strut([-34.13,3.82,z],[-34.75,3.82,z],.058,skirt);
    }
    // Bronze, thin triangulated entrance marquee. Vary depth along its edge.
    for(let j=0;j<18;j++){
     const z=-17.1+j*1.9,w=z+1.9;
     patch(foil,[-34.06,11.27,z],[-43.7,10.16,z],[-43.7,10.16,w],[-34.06,11.27,w],0xc3ab75);
     strut([-43.7,10.18,z],[-43.7,10.18,w],.109,bronze);
     strut([-34.06,11.29,z],[-43.7,10.16,z],.112,0xe0c58f);
     strut([-34.06,10.35,z],[-43.7,10.13,z],.108,bronze);
     for(let k=0;k<6;k++){
      const vertex=l=>[-34.06-1.606*l,10.35-.036*l+(l%2?0:(.94-.155*l)),z];
      strut(vertex(k),vertex(k+1),.081,0xc7ac78);
     }
    }
    // A tiny atlas of three transparent-backed, separated metallic glyphs.
    const sign=canvas(768,256);
    sign.textAlign='center';sign.textBaseline='middle';
    sign.font='bold 206px "KaiTi","SimSun","Microsoft YaHei",sans-serif';
    for(let j=0;j<3;j++){
     const text='体育馆'[j],x=j*256+128,grad=sign.createLinearGradient(0,25,0,227);
     grad.addColorStop(0,'#fff8bf');grad.addColorStop(.5,'#ffc46e');grad.addColorStop(1,'#cd8435');
     sign.fillStyle='#433422';sign.fillText(text,x+5,136);
     sign.fillStyle=grad;sign.fillText(text,x,130);
     const z=(j-1)*10.8-2.29,k=plate.v.length/3;
     for(const [u,w] of [[0,0],[1,0],[1,1],[0,1]])
      plate.vertex(pos(-34.91,15.1+w*3.34,z+(u-.5)*3.34),0xffffff,(j+u)/3,w);
     plate.i.push(k,k+1,k+2,k,k+2,k+3);
    }
    // Set-down apron and expansion joints, all outside the driving surface.
    box(g,-.85,-.16,0,88.2,.285,65.5,0xb0ac9e);
    for(const e of [-1,1]){
     box(fins,0,.13,25.1*e,71,.024,1.48,0x7d837f);
     box(fins,0,.13,27.3*e,70,.022,2.91,0x979b92);
     for(let i=0;i<17;i++)box(fins,-42+i*5.2,.155,28.5*e,.045,.01,8.32,skirt);
     box(fins,-41,.168,e*19,6.8,.4,1.6,0x97968e);
     box(fins,-41,.56,e*19,6.5,.61,1.29,0x566648);
    }
    // Stagger low ornamental trees by the entrance, preserving the long sight line.
    // Private deterministic seed: one cutout texture shared across every crown.
    const foliage=new Batch(),leaves=canvas(256,256);
    let key=30719;
    const rn=()=>((key=Math.imul(16807,key)>>>0)/4294967296);
    for(let i=0;i<153;i++){
     const a=i*2.39998,k=Math.sqrt(i/153),x=128+91*k*cos(a),y=133+71*k*sin(a);
     for(let j=0;j<27;j++){
      const u=x+36*rn()-18,w=y+36*rn()-18;
      const light=round(12+rn()*27+(225-w)*.161+sin(i)*8);
      leaves.fillStyle='hsl('+round(29+rn()*23)+',52%,'+light+'%)';
      leaves.beginPath();leaves.ellipse(u,w,3+rn()*5,1.8+rn()*3,a+rn()*2,0,TAU);leaves.fill();
     }
    }
    let parcel=0;
    for(const [x,z,H] of [[-42.7,-19,4.25],[-36.8,19,4.11],[-42.8,19,3.82],[-27,31.7,4.35],[-20,31.7,3.86],[4,31.7,4.19],[10,31.7,4.21],[27.8,31.7,4.01],[34,31.7,3.52]]){
     const tone=[0xcbb59a,0xbfc9ab,0xbebf9e,0xd9c6ac][parcel++%4];
     if(z>30){
      box(fins,x,.144,z,3.13,.26,1.26,0x83837a);
      box(fins,x,.4,z,2.87,.37,1.03,0x656c42);
     }
     roundel(fins,q,-x,.18,z,.113,.079,H*.64,0x665444,6);
     for(let j=0;j<3;j++){
      const a=j*PI/3+parcel*.393,X=cos(a),Z=sin(a),R=H*.688;
      strut([x,H*.44,z],[x+.81*X,H*.82,z+.81*Z],.09,0x6e5440);
      const shade=col(tone,.91+.08*j);
      patch(foliage,[x-X*R,H*.35,z-Z*R],[x+X*R,H*.35,z+Z*R],[x+X*R,H*1.21,z+Z*R],[x-X*R,H*1.21,z-Z*R],shade);
     }
     const R=H*.609;
     for(let j=0;j<2;j++){
      const tilt=(j?1:-1)*H*.106;
      patch(foliage,[x-R,H*.838-tilt,z-R],[x+R,H*.838-tilt,z-R],[x+R,H*.838+tilt,z+R],[x-R,H*.838+tilt,z+R],tone);
     }
    }
    const leafMap=texture(leaves);
    foliage.emit(mat({map:leafMap,emissiveMap:leafMap,emissive:0xc5a67c,emissiveIntensity:.35,alphaTest:.47}),1,273).name='南信大体育馆 · 场前秋树';
    // Recessed balustrades, glazed spandrels and individual shadow gradients
    // are baked once per course build. No extra environment passes or network I/O.
    const ctx=canvas(1024,1024),gradient=ctx.createLinearGradient(0,0,0,1024);
    for(const [t,tint] of [[0,'#425f65'],[.2,'#6c989d'],[.48,'#7fa4a4'],[.76,'#456968'],[1,'#273a3b']])gradient.addColorStop(t,tint);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,1024);
    const rec=(x,y,w,h,t)=>{ctx.fillStyle=t;ctx.fillRect(x,y,w,h)};
    for(let i=0;i<4;i++){
     const x=i*256;
     rec(x,0,236,1024,'rgba(14,47,46,.42)');
     rec(x+16,0,35,1024,'rgba(178,207,206,.37)');
     rec(x+46,0,84,1024,'rgba(16,41,55,.34)');
     rec(x+149,0,6,1024,'rgba(228,242,232,.18)');
     rec(x+212,0,18,1024,'rgba(27,61,61,.58)');
     for(let j=0;j<4;j++){
      const y=1024-((4.55+j*4.9)-.18)/23*1024;
      rec(x,y-37,256,6,'rgba(167,205,198,.56)');
      for(let k=0;k<12;k++)rec(x+k*21.33,y-33,1.75,34,'rgba(207,222,217,.34)');
      rec(x,y-4,256,15,'#8aaba9');rec(x,y+11,256,7,'#3b5658');
      rec(x,y+19,256,16,'rgba(21,46,42,.33)');
     }
    }
    for(let i=0;i<16;i++){
     const x=i*64;
     rec(x,0,64,1024,'rgba(157,204,205,'+(.05+.11*(1+cos(8.9*i)))+')');
     rec(x,0,2,1024,'#395961');rec(x+2,0,2,1024,'#9bb2af');
    }
    for(let j=1;j<19;j++){
     const y=j*1024/19;
     rec(0,y,1024,1.9,'#355b5e');rec(0,y+2,1024,1.6,'#93a8a4');
    }
    const paneMap=texture(ctx),type=texture(sign);
    panes.emit(mat({map:paneMap,emissiveMap:paneMap,emissive:0x86a3ac,emissiveIntensity:.46}),1,535).name='南信大体育馆 · 青玻幕墙';
    plate.emit(mat({map:type,alphaTest:.34,emissiveMap:type,emissive:0xffd8af,emissiveIntensity:.65}),1,311).name='南信大体育馆 · 东门铜字';
    foil.emit(mat({transparent:true,opacity:.55,depthWrite:false}),1,282).name='南信大体育馆 · 悬索雨篷';
   })(court);
   const west=P(204,737,base,.17);building(west,50,23,12,ivory);building(m(west,0,0,-18),15,20,12,0x98b0bc);
   label(m(west,0,24,-28.12),14,2.28,'信息科技大楼','','#21596e','#efeee1');
   for(let i=0;i<9;i++){
    const p=P(1004+i*15.8,207+6*sin(i*1.07),base,PI+rand(-.2,.19)),g=group(p),d=pickRoof(i);
    B(g,p,0,0,0,14,5.25,18,i%3?0xe5cab0:0x9a6451);B(g,p,0,.21,-9.1,12,3.21,.48,glass);B(g,p,0,3.15,-10,14,.24,2.7,d);B(g,p,0,5.25,0,14.55,.53,19,d);
    for(let k=0;k<12;k++)B(g,p,k*1.17-6.44,2.89,-11.36,1.17,.39,.17,k%2?ivory:d);
   }
   function pickRoof(i){return [0xa14e31,0x457983,0xd6a254][i%3]}
   label(P(1035,188,7,PI),16.6,3.16,'东苑市集','CAMPUS MARKET','#2b5149','#f5efcf');
   for(let x of [1027,1043])B(group(P(x,188)),P(x,188),0,0,0,.5,7.03,.59,steel);
  }
  extras();
  // Dwelling courts and campus promenades, in groups with common scale and roofline.
  const avoid=[[1123,427,49,31],[586,488,68,28],[708,471,35,56],[820,471,39,23],[695,302,14,14],[1329,370,12,65],[211,619,47,79],[204,737,29,35],[1263,232,50,34],[1347,229,32,60],[1068,207,75,19]];
  let count=0;
  function school(x,z,w,d,n,angle=0,formal=false){
   const q=track.nearest(x,z);if(hypot(x-q.x,z-q.z)<hypot(w,d)*.5+16||lake(x,z)<max(w,d)*.68)return;
   const p=P(x,z,base,angle),g=group(p),tone=[0xd8c5a6,0xc7ae9c,0xebe3ca,0xd3cbba][floor(rnd()*4)];
   const h=building(p,w,d,n,tone,3.48,formal);
   if(count%3)mansard(p,w,d,h,2.92);
   ground(p,w+10,d+12,0xb1ad9d);B(g,p,0,0,-d/2-.8,5.82,4.63,2.11,glass);B(g,p,0,4.1,-d/2-1.45,7.2,.52,3.56,ivory);
   if(formal)for(let e of [-1,1])B(g,p,e*(w/2-4),0,-d/2-.56,2.83,h,1.64,x>1020?0x5b756f:clay);
   avoid.push([x,z,w*.6+3,d*.6+5]);count++;
  }
  for(let [x,z,w,d,n,r] of [[1207,353,57,21,5,.04],[1250,484,46,20,5,.09],[991,431,56,26,6,.07],[878,410,48,24,5,.06],[777,265,43,17,5,-.07],[859,259,47,25,6,.12],[560,320,63,24,6,.08],[470,311,48,19,4,.07],[466,491,39,21,5,.07],[399,749,38,24,8,.18],[255,390,58,25,6,.05],[222,472,47,21,5,.05],[987,273,48,20,6,.01],[1065,290,57,23,6,.06],[1153,305,60,21,5,.05],[1182,610,49,20,5,.17]])school(x,z,w,d,n,r,true);
  for(let [x,z,nx,nz,slope] of [[151,313,2,5,-.12],[325,163,4,3,-.05],[544,146,5,3,-.07],[519,666,6,4,-.13],[989,604,3,3,-.09],[115,61,4,3,.06],[1182,34,3,2,-.14],[1423,539,2,3,.03]]){
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const a=x+70*i-j*39*slope,b=z+39*j-70*i*slope;
    if(avoid.some(([h,k,w,d])=>abs(h-a)<w+29&&abs(k-b)<d+13))continue;
    school(a,b,rand(43,53),15,4+floor(rnd()*3),slope);
   }
  }
  const open=(x,z)=>!avoid.some(([a,b,w,d])=>abs(x-a)<w&&abs(z-b)<d);
  // A clipped evergreen hedge, baked into existing road-side meshes.
  // Broad crowns, tucked end caps, dark roots. Hashes don't advance plant RNG.
  function hedge(p){
   const g=group(p),n=g.v.length/3;
   const hero=p.z>302&&p.z<423&&p.x>342&&p.x<674;
   const count=hero?3:2;
   for(let j=0;j<=count;j++){
    const end=j===0||j===count,t=7.9*(j/count-.5),r=hash(p.x+j,p.z),s=hash(p.z-j,p.x);
    const w=(end?.51:.607)+r*.071,h=(end?.135:.288)+s*.089;
    const edge=r>.56?0x3f5727:0x354c2a;
    const top=r>.66?0x597734:r>.34?0x516d30:0x4d6437;
    const u=g.v.length/3;
    g.vertex(v(p,-w,-.30,t),0x162518);
    if(!end)g.vertex(v(p,-w,.034+.075*r,t),edge);
    g.vertex(v(p,-(end?.91:.53)*w,h,t),end?0x405729:top);
    g.vertex(v(p,(end?.84:.62)*w,h+.101*r-.043,t),end?0x354829:s<.51?0x46652e:0x526e34);
    if(!end)g.vertex(v(p,w,.027+.107*s,t),r>.41?0x384c22:0x2e4327);
    g.vertex(v(p,w,-.30,t),0x162115);
    if(end)j?g.i.push(u,u+1,u+2,u,u+2,u+3):g.i.push(u,u+2,u+1,u,u+3,u+2);
    if(j===1){
     g.i.push(n,u+1,u,n,n+1,u+1,n+1,u+2,u+1,n+1,n+2,u+2,n+2,u+3,u+2,
       n+2,u+4,u+3,n+2,n+3,u+4,n+3,u+5,u+4);
    }else if(j===count){
     const k=u-6;
     g.i.push(k,u+1,u,k,k+1,u+1,k+1,k+2,u+1,k+2,u+2,u+1,k+2,k+3,u+2,
       k+3,k+4,u+2,k+4,u+3,u+2,k+4,k+5,u+3);
    }else if(j>1)for(let i=u;i<u+5;i++)g.i.push(i-6,i+1,i,i-6,i-5,i+1);
   }
  }
  const hTree=(x,z,h,kind,near=false,hero=false)=>{
   const y=terrain(x,z);if(y<1.8)return;
   // The stadium forecourt is a low hedge and open lawn. Keep the authored tree
   // sequence outside this apron unchanged (the old amber tint took one draw).
   if(!hero&&((x>1176&&x<1348&&z>max(123,162-(x-1184)*.32)&&z<202-(x-1263)*.13)||(x>1052&&x<=1176&&z>165&&z<175+(x-1052)*.37))){
    if(kind===1)rnd();
    kind=3;h=.64+.069*h;
   }
   plant(x,y-.41,z,h,kind,near);
   if(!near)return;
   nearTrees.push({x,y,z,h,kind});
   if(hero){
    const p=P(x,z,y-.13),g=group(p,2);
    roundel(g,p,0,0,0,h*.021,h*.009,h*.46,0x75624a,6);roundel(g,p,0,.05,0,h*.022,h*.018,1.43,0xd5d2bd,6);
    for(let k=0;k<3;k++){
     const a=rand(0,1)+k*TAU/3,X=.153*h*cos(a),Z=.153*h*sin(a);
     line(g,p,[0,h*.29,0],[X,h*.49,Z],.154,0x685443);
     plant(x+X,y+.182*h,z+Z,h*rand(.6,.78),kind,false);
    }
   }
  };
  for(let i=0;i<6500;i++){
   const x=rand(-120,1630),z=rand(-50,1014);
   if(lake(x,z)<6||!open(x,z)||noise(.024*x,.022*z)<.43)continue;
   if(x>989&&x<1353&&z>375&&z<524||x>662&&x<739&&z>316&&z<371)continue;
   // The static sample grid avoids thousands of full nearest searches.
   const q=c.distance(x,z);if(q<21.3)continue;
   hTree(x,z,rand(7.5,16.83),rnd()<.61?2:rnd()<.52?1:0);
  }
  for(let s=58;s<L-90;s+=9.6){
   const q=at(s);
   for(let e of [-1,1]){
    const p=m(q,e*rand(12.07,14.27)),x=p.x,z=p.z;
    const clear=(s<318&&e>0)||(s>130&&s<310&&e<0)||(s>420&&s<905&&e>0)||(s>1020&&s<1240&&e>0)||(s>2170&&s<2662)||(s>2875&&s<3060&&e>0);
    if(!open(x,z)||lake(x,z)<6||e<0&&x>677&&x<700&&z<415||e>0&&x>1096&&x<1119&&z>456)continue;
    if(clear&&rnd()<.88){
     if(s>420)hedge(p);continue;
    }
    const hero=(s<110||s>287&&s<387||s>913&&s<1018||s>1330&&s<1540||s>2200&&s<2662||s>3410);
    hTree(x,z,clear?rand(4,7.6):rand(9.3,14.2),cos(s*.013)+rand(-1.3,1.4)>.54?1:2,true,hero);
    for(let j=0;j<2;j++)plant(x+rand(-1,1),base-.31,z+rand(-1.2,1.2),rand(1,1.8),3);
   }
  }
  for(let t=0;t<140;t++){
   const u=t*TAU/140,x=358+rand(72,83)*cos(u),z=504+rand(101,115)*sin(u);
   if(!open(x,z)||c.distance(x,z)<10.1||abs(z-526)<5)continue;
   hTree(x,z,rand(6.68,13.1),t%4===1?1:2,true,t%7===0);
  }
  for(let j=0;j<32;j++){
   const x=rand(1291,1315),z=rand(305,387);
   hTree(x,z,rand(10.44,16.7),2,true,j%2===1);
  }
  for(let e of [1,-1])for(let k=0;k<6;k++)hTree(1320+rand(-2,1),402+e*(13+3.11*k),rand(10.25,16.91),2,true,true);
  for(let p of [P(1099,470),P(1151,468),P(575,528),P(609,528),P(664,324),P(718,324)]){
   roundel(group(p),p,0,0,0,5.6,5.6,.7,grey);roundel(group(p),p,0,.69,0,5.25,5.23,.58,green);
   for(let i=0;i<12;i++)plant(p.x+4.3*cos(i*TAU/12),p.y+1.2,p.z+4.3*sin(i*TAU/12),rand(.49,1.3),3,true);
   hTree(p.x,p.z,9.37,2,true,true);
  }
  for(let s=44;s<L-94;s+=28){
   const q=at(s),g=group(q,2);
   for(let e of [-1,1]){
    if(s%56===44&&e>0||s%56!==44&&e<0)continue;
    const p=m(q,e*9.21,-.27);
    B(g,p,0,0,0,.15,6.4,.15,steel);B(g,p,0,0,0,.32,.72,.32,grey);
    line(g,p,[0,5.52,0],[-e*1.53,6.72,0],.17,steel);
    B(g,p,-e*1.63,6.62,0,1.28,.15,.34,steel);B(g,p,-e*1.63,6.52,0,1.18,.095,.32,ivory);
    if(abs(q.curve)>.004&&q.curve*e>0){
     const a=m(p,0,0,-2,e*.48);B(g,a,0,0,0,.14,2,.14,grey);B(g,a,0,1.43,0,1.76,1.32,.095,black);
     for(let f of [-1,1])line(g,a,[e*.43,2.08+f*.48,-.105],[-e*.31,2.08,-.105],.153,0xf2ce59);
    }
    if(s%112===44){B(g,p,e*.47,2.58,0,.91,2.22,.071,blue);for(let j=0;j<4;j++)B(g,p,e*.46,2.8+.21*j,-.042,.67-j*.09,.09,.05,ivory)}
   }
  }
  for(let i=1;i<track.zones.length;i++){
   const [s,title]=track.zones[i],p=m(at(title==='体育馆'?3114:s-10),10.52,-.16,0,.39),g=group(p,2);
   for(let x of [-1.3,1.3])B(g,p,x,-.25,0,.11,3.69,.12,steel);
   B(g,p,0,1.55,0,4.17,1.83,.26,steel);
   label(m(p,0,1.61,-.154),4.09,1.72,title,'NUIST   /   10 · '+String(i).padStart(2,'0'),'#195575','#f9f2d7');
  }
  // Walks, planting beds and shallow reflecting pool, outside the driving corridor.
  {
   const entry=m(at(20),0,-.29),g=group(entry),f=group(entry,2),p=m(entry,27,0,-19.7);
   for(let [r,h,c] of [[13.7,.24,0xb18462],[12.78,.27,0xd5bd94],[11.24,.32,0x687f7d],[10.94,.39,0x6a919b]])roundel(g,p,0,0,0,r,r,h,c,36);
   for(let j=0;j<19;j++){
    const t=j*TAU/19,u=m(p,10.04*cos(t),.35,10.04*sin(t));
    roundel(f,u,0,0,0,.68,.41,.45+.21*sin(j*5),0xa79d83,7);
   }
   for(let j=0;j<16;j++){
    const t=j*TAU/16;roundel(f,p,2.7*cos(t),.44,2.7*sin(t),.041,.022,1.24+.45*cos(2*t),0xdceef1,5);
   }
   for(let [x,z,r] of [[-19,-21,4.8],[-23,-37,4],[18,-37,3.3],[39,-37,4.72],[49,-13,3.41],[-13,10,3.2]]){
    const q=m(entry,x,0,z);
    roundel(g,q,0,0,0,r,r,.56,0xd8c8b9);roundel(g,q,0,.56,0,r-.2,r-.2,.23,green);
    // Flower heads and beds are batched with the nearby foliage.
    if(x<0||x>37)hTree(q.x,q.z,10.38,2,true,true);
   }
   for(let e of [-1,1])for(let i=0;i<4;i++){
    const q=m(entry,e*13.62,0,-34-i*8.35);
    B(g,q,0,0,0,3.62,.32,7.98,0xc6b8a6);B(g,q,0,.32,0,3.28,.18,7.54,0x675a41);
    if(e<0)hTree(q.x,q.z,8.23,2,true,true);
   }
   for(let x of [-25,69])B(g,entry,x,0,2,9.3,1.2,2.2,ivory);
   for(let j=0;j<16;j++)B(f,entry,-20+j*.46,1.97,-3.35,.06,3,.21,grey);
   for(let [x,z,w,d,yaw] of [[1112,474,10,51,.18],[1090,467,4,51,.19],[1155,459,4,39,.12],[984,472,15,52,.05],[680,459,4,86,.06],[586,538,13,55,0],[694,345,8,64,.16],[559,358,5,49,.13],[620,266,132,4,0],[690,265,136,5.6,-1.49],[250,417,95,4,1.38],[211,534,72,3,0],[1166,267,91,3,0],[856,516,58,4,1.28],[775,513,46,4,1.19]])ground(P(x,z,base,yaw),w,d,0xb4ac9e,.121);

  }

  // Cross-crown plane trees, forked leaders + individual sunlit leaves. No global RNG use.
  function planes(){
   let seed=0x7a3591d;
   const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),b=canvas(1024,512);
   for(let tile=0;tile<2;tile++){
    b.save();b.translate(512*tile,0);b.beginPath();b.rect(7,5,496,500);b.clip();
    // Break the silhouette into sprays, with negative space between branch tips.
    for(let k=0;k<43;k++){
     const t=k*2.39996+R()*.5,r=Math.sqrt(R())*187;
     const ox=256+r*cos(t),oy=245+r*sin(t)*.86,w=28+R()*51,h=w*(.48+R()*.54);
     b.strokeStyle='rgba(55,48,32,.85)';b.lineCap='round';b.lineWidth=1+R()*3;
     b.beginPath();b.moveTo(268,375);b.quadraticCurveTo(ox*.65+87,oy+76,ox,oy);b.stroke();
     for(let j=0;j<156;j++){
      const s=Math.sqrt(R()),a=R()*TAU,x=ox+w*cos(a)*s,y=oy+h*sin(a)*s,light=.51+.47*R()-.20*(y-250)/212+.22*(x-250)/212;
      if(x<19||x>493||y<15||y>491)continue;
      b.save();b.translate(x,y);b.rotate(a*.72+R()*1.9);
      const u=2.6+6.2*R();b.scale(u,u);
      const red=tile?155:97,gr=tile?136:127,bl=tile?60:66;
      b.fillStyle='rgb('+[floor(red*light)+11,floor(gr*light)+17,floor(bl*light)+8].join(',')+')';
      b.beginPath();b.moveTo(0,1);b.lineTo(-.87,.07);b.lineTo(-.41,.09);b.lineTo(-.22,-1.18);
      b.lineTo(.13,-.43);b.lineTo(.91,-.62);b.lineTo(.65,.15);b.closePath();b.fill();b.restore();
     }
    }
    b.restore();
   }
   const forest=texture(b);forest.anisotropy=2;
   const canopy=new T.MeshBasicMaterial({map:forest,side:T.DoubleSide,alphaTest:.44,vertexColors:true,toneMapped:false});
   canopy.name='HQ:悬铃木·透光叶簇';
   function leaf(g,u,w,h,tint,phase,angle,tilt){
    const k=g.v.length/3,dx=cos(angle)*w,dz=sin(angle)*w,du=sin(angle)*tilt*h,dv=-cos(angle)*tilt*h,v=h*Math.sqrt(1-tilt*tilt);
    const left=phase*.5+.002,right=left+.496;
    function corner(a,b,c,u1,v1){g.vertex([u.x+dx*a+du*b,u.y+v*b,u.z+dz*a+dv*b],col(tint,c),u1,v1)}
    corner(-1,-1,.61,left,0);corner(1,-1,.65,right,0);corner(1,1,1.29,right,1);corner(-1,1,1.23,left,1);
    g.i.push(k,k+1,k+2,k,k+2,k+3);
   }
   function limb(g,a,b,r,t,shade){
    const F=(p,c,j)=>[p.x+c*cos(TAU*j/8),p.y,p.z+c*sin(TAU*j/8)];
    for(let k=0;k<8;k++)g.face(F(a,r,k),F(a,r,k+1),F(b,t,k+1),F(b,t,k),col(shade,.73+.4*R()));
   }
   // Warm autumn bedding beside the school stone; different scale against the avenue canopy.
   const border=new Batch(),bloom=new Batch(),walk=new Batch(),entry=m(at(20),0,-.29);
   for(let e of [-1,1])for(let i=0;i<4;i++){
    const q=m(entry,e*13.62,0,-34-i*8.35);
    for(let j=0;j<53;j++){
     let u=m(q,3.11*(R()-.5),.56+R()*.23,7.31*(R()-.5));
     leaf(border,u,.62+R()*.42,.37+R()*.18,0xf7ebc9,R()>.77?1:0,j*.68,.29);
    }
   }
   for(let [x,z,r] of [[-19,-21,4.8],[-23,-37,4],[18,-37,3.3],[39,-37,4.72],[49,-13,3.41],[-13,10,3.2]]){
    const q=m(entry,x,0,z);
    for(let j=0;j<88;j++){
     const a=j*2.39996,d=(r-.42)*Math.sqrt(R()),u=m(q,d*cos(a),.87+R()*.17,d*sin(a));
     leaf(border,u,.87,.34,0xffffca,0,j*.62,.29);
     for(let h=0;h<4;h++){
      let k=R()*.075+.061,p=m(u,R()-.5,.19+R()*.15,R()-.5,j*.8);
      const tint=R()<.29?0xffcd69:R()>.4?0xe86535:0xfff0b9;
      bloom.face(v(p,-k,0,0),v(p,0,k*1.77,.26*k),v(p,k,0,0),v(p,0,-k,.46*k),tint);
      bloom.face(v(p,0,0,-k),v(p,k,0,0),v(p,0,0,k),v(p,-k,0,0),tint);
     }
    }
   }
   for(let s=117;s<406;s+=2){
    const F=(x,d,h)=>point(x,-d,h),shift=n=>17.65+1.95*sin(.049*n),a=shift(s),b=shift(s+2);
    walk.face(F(s,a,-.158),F(s,a+3.51,-.158),F(s+2,b+3.51,-.158),F(s+2,b,-.158),0xc7b6a2,1.75,1);
    for(let u of [0,3.37]){
     walk.face(F(s,a+u,-.147),F(s,a+u+.144,-.147),F(s+2,b+u+.144,-.147),F(s+2,b+u,-.147),0xe1d6bf,.072,1);
     if(s%8===1)for(let j=0;j<7;j++)leaf(border,m(at(s+j),-a-u-(u?.98:-.98),.227),1.2,.61,0xd3cdba,0,j,.34);
    }
    if(s%18===1){
     const q=m(at(s),-a-4.19,-.29);
     B(bloom,q,0,0,0,.13,3.52,.13,0x445767);B(bloom,q,0,3.45,0,.42,.35,.42,0xe7dab0);
     B(bloom,q,0,3.8,0,.55,.1,.55,0x4f6266);
    }
   }
   walk.emit(c.cutStone(),1,174).name='HQ:东苑·林间小路';
   border.emit(canopy,1,141).name='HQ:东苑·花境';
   bloom.emit(solid,1,105).name='HQ:东苑·花簇与庭灯';
   for(let s0=0;s0<420;s0+=105){
    const twigs=new Batch(),branches=new Batch(),fringe=new Batch();
    for(let e of [-1,1]){
     // Keep the radar against clear sky in the first bend; long tunnel begins at the crest.
     for(let s=s0+7+1.9*e;s<s0+105;s+=10.6+.84*R()){
      if(s<54||s<124&&e>0||s>183&&s<255&&e>0||s>85&&s<93||s<275&&e===-1&&s%28>12)continue;
      const a=at(s),p=m(a,e*(10.87+R()*.7),-.234);
      if(!open(p.x,p.z)||c.distance(p.x,p.z)<9.3)continue;
      const full=s>249,scale=(.78+R()*.38)*(full?1.09:.78),k=R()>.82?1:0;
      const bend=m(p,-e*(.07+R()*.58),(.88+R()*.42)*3.5*scale,.8*R()-.4),foot=m(p,-e*.095,1.27),trunk=0x817764;
      nearTrees.push({x:p.x,y:p.y,z:p.z,h:14.8*scale,kind:2});
      limb(branches,p,foot,.32,.273,0xd7d5c5);limb(branches,foot,bend,.274,.228,trunk);
      for(let j=0;j<4;j++){
       const angle=TAU*j/4+R()*1.21,dx=cos(angle),dz=sin(angle);
       const f=m(bend,(1.66*dx-e*1.37)*scale,(2.57+R())*scale,dz*scale*2.65);
       const tip=m(f,(1.27*dx-e*(full?2.14:1.27))*scale,(1.44+R()*2.51)*scale,dz*scale*2.15);
       const joint=m(bend,.47*(R()-.5),.39+R()*.45,.58*(R()-.5));
       limb(branches,bend,joint,.193,.159,trunk);limb(branches,joint,f,.159,.11,trunk);limb(branches,f,tip,.121,.046,0x746955);
       const twig=m(f,dx*1.92+R()-.38,.34+R(),dz*.86);
       limb(branches,f,twig,.084,.026,trunk);leaf(twigs,twig,1.34+R()*.82,1.19+R()*.55,0xe3dfd0,k,angle+1.36,R()-.5);
       const off=m(f,-e*(full?1.55:.88),scale*(2.54+R()),-2.66*dz);
       limb(branches,f,off,.085,.029,trunk);
       for(const point of [tip,off]){
        const u=m(point,0,.82*scale,0),d=(2.77+R()*1.9)*scale;
        for(let l=0;l<3;l++){
         const t=angle+l*PI/3+.21*R();
         const p2=m(u,R()-.55,(R()-.46)*1.34,R()-.53);leaf(twigs,p2,d,d*(.55+.34*R()),l===2?0xd3d2bb:0xfff7d5,k,t,l===2?.55+.24*R():l?.24*R():-.49*R());
        }
       }
      }
      // Raised basin, cast-iron rim and a radial grid below the trunk skirt.
      B(branches,p,0,-.09,0,2.35,.14,2.73,0x635f53);
      for(let j of [-1,1]){B(branches,p,1.14*j,0,0,.119,.138,2.82,0xc1b79e);B(branches,p,0,0,j*1.332,2.24,.138,.143,0xb1aa97)}
      for(let j=0;j<13;j++){
       let x=2*R()-1,z=2.34*R()-1.17;
       leaf(fringe,m(p,x,.297,z),.265+.3*R(),.23+.15*R(),0xdcdeb5,j===1?1:0,j*.6,.35);
      }
     }
     for(let s=max(s0,43);s<s0+105;s+=1.2+R()*1.78){
      const p=m(at(s),e*(11.62+R()*2.46),-.304);
      if(!open(p.x,p.z)||c.distance(p.x,p.z)<9.96)continue;
      for(let l=0;l<4;l++){
       const u=m(p,R()-.5,.22+R()*.41,R()-.5),d=.62+.67*R();
       leaf(fringe,u,d,.33*d+.17,0xe2e2cb,R()>.9?1:0,l*.75,.19);
      }
     }
    }
    const bind=(g,M,r,n,cast=1)=>{const mesh=g.emit(M,cast,r);if(mesh)mesh.name='HQ:'+n+' '+s0};
    bind(twigs,canopy,238,'法国梧桐·树冠',2);bind(branches,solid,247,'悬铃木·树池',2);bind(fringe,canopy,117,'篱下麦冬');
   }
  }

  planes();
  let triangles=0,batches=0;
  for(const {g,tier} of layers.values()){
   triangles+=g.i.length/3;batches++;
   const mesh=g.emit(tier===1?gl:solid,tier===0?2:1,[810,535,287][tier]);
   if(mesh)mesh.name='金陵学府 · '+['主体','玻璃幕墙','檐饰'][tier];
  }
  scene.userData.districts={nearTrees,triangles,batches,buildings:count};
 }
})(typeof window!=="undefined"?window:globalThis);
