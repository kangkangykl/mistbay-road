/* MISTBAY | Neighbourhoods
 * Buildings stay anchored to each circuit's existing survey points. Decorative geometry
 * and the facade atlas have a separate seed, never altering the route, trees or physics.
 * Local coordinates: right, height above sill, depth into the lot (metres).
 */
(function(root){
'use strict';
const {cos,sin,PI,abs,min,max,floor,round,sqrt}=Math;
const records=new WeakMap();
function anchor(track,type,p,w,d,h,store) {
 let entries=records.get(track);
 if(!entries){entries=[];records.set(track,entries)}
 entries.push({type,p,w,d,h,store});
}
function create({scene,track,renderer,add,at,terrain,move,xyz,plant}){
 const T=root.THREE, entries=records.get(track)||[];
 records.delete(track);
 const route=track.id||'bay', L=track.length;
 const stats={buildings:entries.length,triangles:0,batches:0,roadSigns:0,trees:0,poles:0,nearTrees:[]};
 const cache=new Map(), zones=new Map();
 let state=5197371+(route==='coast'?320:route==='ridge'?267:0);
 function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 function pick(items){return items[floor(rand()*items.length)]}
 function paint(c){if(!cache.has(c))cache.set(c,new T.Color(c));return cache.get(c)}
 // Padded cells keep neighbouring materials out of bilinear samples at low angles.
 const tiles=8,N=2048,side=N/tiles,M=side-8,uvs=[];
 for(let j=0;j<64;j++){
  const x=(side*(j%tiles)+4)/N,y=1-(side*floor(j/tiles)+4)/N,r=M/N;
  uvs[j]=[x,y-r,x+r,y];
 }
 class Batch{
  constructor(){this.p=[];this.c=[];this.u=[];this.i=[]}
  face(a,b,c,d,tint=0xffffff,tile=0,low=1,high=1){
   const k=this.p.length/3,rgb=paint(tint),u=uvs[tile];
   this.p.push(...a,...b,...c,...d);
   this.c.push(rgb.r*low,rgb.g*low,rgb.b*low,rgb.r*low,rgb.g*low,rgb.b*low,
               rgb.r*high,rgb.g*high,rgb.b*high,rgb.r*high,rgb.g*high,rgb.b*high);
   this.u.push(u[0],u[1],u[2],u[1],u[2],u[3],u[0],u[3]);
   this.i.push(k,k+1,k+2,k,k+2,k+3);
  }
  make(material,kind){
   if(!this.i.length)return;
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
   g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));
   g.setIndex(this.i);g.computeVertexNormals();
   const m=add(g,material,kind===1?1:2,[415,158,598,324][kind]);
   m.name=['District | frontage','District | trim','District | skyline'][kind];
   stats.triangles+=this.i.length/3;stats.batches++;
   this.p=this.c=this.u=this.i=null;return m;
  }
 }
 function block(p,kind=0){
  const span=[196,147,320][kind],key=kind+':'+floor((p.x+49)/span)+':'+floor((p.z+60)/span);
  if(!zones.has(key))zones.set(key,[new Batch(),kind]);
  return zones.get(key)[0]
 }
 function plane(g,p,x,y,z,w,h,tint,id,l=1,u=1){
  g.face(xyz(p,x-w/2,y,z),xyz(p,x+w/2,y,z),xyz(p,x+w/2,y+h,z),xyz(p,x-w/2,y+h,z),tint,id,l,u)
 }
 // Ambient occlusion at each sill, lips, coping and soffit.
 function box(g,p,x,y,z,w,h,d,tint,id=0,bottom=false){
  const u=x-w/2,v=x+w/2,a=z-d/2,b=z+d/2;
  const A=xyz(p,u,y,a),B=xyz(p,v,y,a),C=xyz(p,v,y,b),D=xyz(p,u,y,b),
   E=xyz(p,u,y+h,a),F=xyz(p,v,y+h,a),G=xyz(p,v,y+h,b),H=xyz(p,u,y+h,b);
  g.face(A,B,F,E,tint,id,.74,1);g.face(B,C,G,F,tint,id,.69,.92);
  g.face(C,D,H,G,tint,id,.74,1);g.face(D,A,E,H,tint,id,.69,.92);
  g.face(E,F,G,H,tint,0);if(bottom)g.face(A,D,C,B,tint,0,.51,.51)
 }
 // Shared original procedural atlas. Re-use the canvas on circuit changes but create a
 // fresh THREE.Texture per route so standard course cleanup owns the GPU resource.
 function makeAtlas(){
  const old=state;state=731;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=N;
  const c=canvas.getContext('2d');
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const grad=(a,b,y=0,h=M)=>{
   const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g
  };
  const shade=(x,y,w,h,alpha)=>rect(x,y,w,h,grad('rgba(13,19,24,'+alpha+')','rgba(30,35,40,0)',y,h));
  function tile(i,bg,work){
   c.save();c.translate(i%8*side+4,floor(i/8)*side+4);c.beginPath();c.rect(-4,-4,side,side);c.clip();
   rect(-4,-4,side,side,bg);work(i);c.restore()
  }
  tile(0,'#fff',()=>{});
  for(let i=1;i<4;i++)tile(i,'#e3e0d9',()=>{
   for(let k=0;k<170;k++){
    const x=rand()*M,y=rand()*M;
    rect(x,y,rand()*1.3,rand()*58,'rgba(95,85,70,.07)');
    if(k<31)shade(x,-1,rand()*8,40*rand(),.07)
   }
   if(i!==2){
    const n=i===1?28:58;
    for(let y=-3,j=0;y<M+4;y+=n,j++){
     rect(0,y,M,1.2,'#b2afa9');rect(0,y+1.2,M,.8,'#f4f2ed');
     for(let x=j%2?6:44;x<M;x+=n*1.8)rect(x,y,1.2,n,'#c6c2bb')
    }
   }
   shade(0,0,M,67,.27)
  });
  for(let i=4;i<=5;i++)tile(i,'#6e6f6c',()=>{
   const stone=i===4?['#9f9d92','#aaa99d','#92918b','#aaa599','#b8b2a4']:['#a6977f','#a39785','#887f72','#b9b2a0'];
   const dh=i===4?21:33;
   for(let y=-2;y<M;y+=dh){
    for(let x=-rand()*50;x<M;){
     const w=dh*(1.35+1.7*rand());
     rect(x,y,w-1.4,dh-1.6,pick(stone));rect(x+1,y+1,w-2,1,'#c6c0b2');
     x+=w
    }
   }
   shade(0,0,M,39,.42)
  });
  tile(6,'#666b6b',()=>{
   for(let x=-8;x<M;x+=9.5){
    rect(x,0,3,M,'#3d4243');rect(x+3,0,1.7,M,'#9b9e9b');
    for(let y=7;y<M;y+=24)rect(x,y,9.5,2,'#4e5557')
   }
  });
  tile(7,'#77553a',()=>{
   for(let i=0;i<460;i++)rect(rand()*M,rand()*M,.4+rand(),rand()*69,rand()>.4?'#60432d':'#946e49');
   for(let x=0;x<M;x+=24)rect(x,0,2,M,'#392a20');
   shade(-1,0,M+2,54,.55)
  });
  function glass(x,y,w,h,warm=false){
   const tint=warm?[pick(['#bb8963','#d7b487','#b39770']),'#5c432d']:pick([
    ['#aec7ce','#354857'],['#819ba3','#304046'],['#a3b2af','#344447'],['#66808e','#273947']]);
   rect(x,y,w,h,grad(tint[0],tint[1],y,h));
   // A shallow reflected skyline read below a curtain, not a solid stripe.
   for(let i=0;i<8;i++){
    const hh=h*(.08+.23*rand());rect(x+i*w/8,y+h-hh,w/8+.3,hh,'rgba(14,23,26,.24)')
   }
   rect(x+w*.06,y,w*(.04+.17*rand()),h,'rgba(243,231,206,.28)');
   if(rand()<.55){
    const length=h*rand()*.55;
    rect(x,y,w,length,'rgba(231,212,180,.36)');
    for(let j=4;j<length;j+=4)rect(x,y+j,w,.75,'rgba(44,40,37,.29)')
   }
   shade(x,y,w,h*.33,.74)
  }
  for(let i=8;i<=15;i++)tile(i,'#2b3333',()=>{
   const n=i%3+2,w=M/n;
   for(let j=0;j<n;j++){
    const x=w*j;
    rect(x,0,2,M,'#969f99');glass(x+4,5,w-6,M-10,i>=12&&rand()<.39);
    if(i%2){rect(x,44,w,4,'#252e30');rect(x,48,w,1,'#818e8e')}
    rect(x,199,w,4,'#324249');rect(x,203,w,1,'#8f958b');
   }
   rect(0,0,M,7,'#1b2528');shade(0,0,M,33,.34)
  });
  for(let i=16;i<=23;i++)tile(i,'#392f24',()=>{
   const wood=i>19?'#392415':pick(['#293834','#393d39','#49423b']);
   const slat=i<20?41:8;
   for(let x of [1,M-slat])for(let y=1;y<M;y+=8){
    rect(x,y,slat,6,wood);rect(x,y,slat,1.4,'#8c8f79')
   }
   const nw=(M-2*slat-16)/2;
   for(let j=0;j<2;j++){
    const x=slat+8+j*(nw+3);
    glass(x,6,nw-2,M-12,i>20||i===18);
    if(i>=20){
     for(let k=1;k<5;k++)rect(x+nw*k/5,5,3,M-10,wood);
     for(let k=1;k<9;k++)rect(x,M*k/9,nw,2.5,wood);
    }
    for(let k=1;k<3;k++)rect(x,M*k/3,nw,6,wood);
   }
   shade(0,0,M,60,.29);
   c.strokeStyle=i<20?'#d4c3ab':'#674634';c.lineWidth=6;c.strokeRect(3,3,M-6,M-6)
  });
  for(let i=24;i<28;i++)tile(i,'#343936',()=>{
   glass(7,4,M-14,M-13,i%3===0);
   rect(7,14,M-14,170,'rgba(10,16,19,.54)');
   for(let k=0;k<2;k++){
    const y=137+k*40;
    for(let x=13;x<M-26;x+=14)rect(x,y-rand()*10,10,12,pick(['#76614b','#4b5653','#797063','#605746']));
    rect(7,y+12,M-14,5,'#3a2d22')
   }
   for(let x of [37,124,211]){
    rect(x,6,2,42,'#302920');rect(x-11,48,24,3,'#f6d19a');
   }
   for(let x of [8,76,164,234]){rect(x,0,5,M,'#252926');rect(x,2,1,M,'#b1ab9b')}
   rect(0,77,M,6,'#333530');rect(0,M-17,M,7,'#393936');
   rect(8,10,211,199,grad('rgba(159,189,192,.37)','rgba(79,99,103,.04)'));
   shade(0,0,M,63,.69)
  });
  for(let i=28;i<32;i++)tile(i,['#e6d6ac','#184039','#842f24','#263f4d'][i-28],()=>{
   const ink=i===28?'#293532':'#ead8ad';
   c.textAlign='center';c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=3;
   c.strokeRect(11,10,M-22,M-20);
   c.font='bold 92px KaiTi,"Microsoft YaHei",sans-serif';
   c.fillText(['茶','客','唐','湾'][i-28],M/2,116);c.fillText(['舍','栈','记','岸'][i-28],M/2,209)
  });
  for(let i=32;i<40;i++)tile(i,'#606968',()=>{
   const n=3+i%3,m=5+i%4,w=M/n,h=M/m;
   for(let k=0;k<m;k++){
    const y=h*k;rect(0,y,M,h*.25,i%2?'#d3d0c6':'#849290');
    for(let j=0;j<n;j++){
     const x=j*w;
     glass(x+2,y+h*.25,w-4,h*.72,rand()>.91);rect(x,y,2,h,'#a2aba8');
     rect(x+w*.47,y+h*.25,2,h*.72,'#444c4f')
    }
   }
  });
  for(let i=40;i<44;i++)tile(i,'#b1b3ad',()=>{
   for(let x=0;x<M;x+=11){rect(x,0,2,M,'#888f8a');rect(x+2,0,1,M,'#cbd0c9')}
   for(let y=12;y<M;y+=71){rect(0,y,M,20,'#34414a');for(let k=0;k<8;k++)rect(k*31,y,2,20,'#a8aaa3')}
  });
  tile(44,'#aaa99e',()=>{
   c.fillStyle='#36444b';c.beginPath();c.arc(95,123,81,0,2*PI);c.fill();
   for(let n=0;n<7;n++){c.beginPath();c.arc(95,123,9+10*n,0,2*PI);c.strokeStyle='#8d928e';c.lineWidth=3;c.stroke()}
   for(let x=181;x<235;x+=7)rect(x,43,4,154,'#6f7471');
   rect(24,24,45,6,'#945442')
  });
  tile(45,'#29302f',()=>{for(let y=0;y<M;y+=12)rect(4,y,M-8,9,grad('#a49f92','#474843',y,9))});
  tile(46,'#7a807e',()=>{for(let y=0;y<M;y+=7){rect(4,y,M-8,1.6,'#c9c7bc');rect(4,y+5.4,M-8,2,'#383c38')}});
  tile(47,'#343f42',()=>{for(let x=0;x<M;x+=14){rect(x,0,2,M,'#e7dbc9');rect(x+3,0,2,M,'#746f66')}});
  // Road panels are for actual destinations on this loop, measured at the sign.
  const towns=track.zones;
  for(let i=0;i<towns.length;i++){
   let k=(i+1)%towns.length;
   const dist=(towns[k][0]-towns[i][0]+L)%L;
   const s=towns[i][0]+min(65,.16*dist);
   tile(48+i,'#133f71',()=>{
    c.save();c.scale(.5,1);c.strokeStyle='#dbe4e5';c.lineWidth=4;
    c.strokeRect(6,6,484,236);rect(18,18,77,48,'#146344');
    c.font='bold 28px Arial';c.fillStyle='#f5f5ed';c.textAlign='center';
    c.fillText('0'+({bay:7,coast:8,ridge:9}[route]),56,52);
    c.beginPath();c.moveTo(57,82);c.lineTo(91,133);c.lineTo(69,133);c.lineTo(69,205);c.lineTo(45,205);c.lineTo(45,133);c.lineTo(23,133);c.closePath();c.fill();
    for(let j=0;j<3;j++){
     const [mark,label]=towns[(k+j)%towns.length],y=60+j*76;
     c.fillStyle='#edf2e9';c.font='bold 39px "Microsoft YaHei",sans-serif';c.textAlign='left';c.fillText(label,115,y,227);
     c.font='bold 35px Arial';c.textAlign='right';c.fillText(((mark-s+L)%L/1000).toFixed(1),420,y);c.font='23px Arial';c.fillText('km',473,y);
     if(j<2)rect(111,y+18,367,1.85,'#b7c9cf');
    }
    c.restore();
   })
  }
  const shops=['茶山小馆','南坡食铺','云岫客舍','石桥杂货','溪山驿站','山口茶铺'];
  for(let i=0;i<6;i++)tile(54+i,['#923e20','#34443f','#8b422e','#923820','#7c5139','#974322'][i],()=>{
   c.save();c.scale(.163,1);c.textAlign='center';c.font='700 146px "KaiTi","Microsoft YaHei",serif';c.fillStyle='#ffefca';
   c.fillText(shops[i].split('').join(' '),722,173,1390);c.strokeStyle='#e8c290';c.lineWidth=9;c.strokeRect(26,12,1468,224);c.restore()
  });
  // Broken courses in mortared stone and lichen-stained rock.
  for(let i=60;i<62;i++)tile(i,'#544f49',()=>{
   const colors=['#796655','#9f8974','#867362','#b6a089','#c3ad94','#a49988','#9b886e','#807568'];
   const dh=i===60?20:13;
   for(let y=-4;y<M;y+=dh){
    for(let x=-rand()*39;x<M;){
     let w=dh*(1+1.7*rand()),k=rand()*2.6;
     rect(x,y,w-1.7,dh-1.5,pick(colors));
     rect(x+k,y+.4,w-2*k-2,1.7,'rgba(255,241,205,.28)');
     shade(x+2,y+2,w-4,6,.16);x+=w;
    }
   }
   shade(-1,-2,M+2,48,.35);
  });
  for(let i=62;i<=63;i++)tile(i,'#89796a',()=>{
   for(let k=0;k<2500;k++){
    const x=rand()*M,y=rand()*M,dy=rand()*(k<315?43:9);
    c.lineWidth=rand()*(k<315?21:4);c.beginPath();c.moveTo(x,y);
    c.lineTo(x-.45*dy+rand()*4,y+dy);
    c.strokeStyle=rand()>.54?'rgba(49,37,25,.17)':'rgba(224,220,204,.17)';c.stroke()
   }
  });
  const data=c.getImageData(0,0,N,N),d=data.data;
  for(let j=0;j<d.length;j+=4){
   if(!d[j+3]||(j<4*side*N&&(j/4)%N<side))continue;
   const n=rand()*17-8.5;d[j]+=n;d[j+1]+=n;d[j+2]+=n
  }
  c.putImageData(data,0,0);
  state=old;return canvas
 }
 const map=new T.CanvasTexture(makeAtlas());map.encoding=T.sRGBEncoding;
 map.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
 const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true});
 const ivory=0xe1d3b7, rouge=0x894127, smoke=0x313b3f, slate=0x566163, ink=0x322723;
 function unit(g,p,x,y,z,size=.83){
  box(g,p,x,y,z,size,size*.68,.37,0xbeb8aa);
  plane(g,p,x,y,z-.193,size*.97,size*.66,0xece8d8,44)
 }
 function plank(g,p,x,y,z,w,h,tint){
  plane(g,p,x,y,z,w,h,tint,7,.9,1);
  plane(g,p,x,y,z+.01,w,h,tint,7,.9,1);
 }
 function sign(g,p,x,h,z,id){
  const f=move(p,x,h,z,PI/2);
  box(g,f,0,.18,0,.05,.055,1.22,ink);
  box(g,f,0,-1.05,0,.72,1.12,.115,ink,0,true);
  plane(g,f,0,-1.02,-.071,.664,1.06,0xffffff,id);
  plane(g,move(f,0,0,0,PI),0,-1.02,-.071,.664,1.06,0xffffff,id)
 }
 function roof(g,p,x,y,z,w,d,h){
  const a=w*.5,b=d*.5;const pt=(i,j,k)=>xyz(p,x+i,y+j,z+k);
  // A barrel-ridged, clipped gable with separately lit fascia and dark soffit.
  for(let e of [-1,1]){
   let f=round(w/3);
   for(let j=0;j<f;j++){
    const a0=j/f*2-1,a1=(j+1)/f*2-1;
    g.face(pt(a0*a,0,e*b),pt(a1*a,0,e*b),pt(a1*(a-b*.25),h,0),pt(a0*(a-b*.25),h,0),0xd0d0cc,6,.71,1)
   }
   g.face(pt(e*a,0,b),pt(e*a,0,-b),pt((a-b*.25)*e,h,0),pt((a-b*.25)*e,h,0),0xb8b8b3,6,.75,1);
   box(g,p,x,y-.14,z+e*(b-.09),w,.16,.19,0x544438);
  }
  box(g,p,x,y-.14,z,w-.08,.14,d-.15,0x5d3724,0,true);
  box(g,p,x,y+h-.035,z,w-.48*b,.11,.16,0x494846)
 }
 // Mountain houses: solid granite below, limewash, hand-painted lintels, wooden
 // galleries and inset windows. The side returns matter on approach at road level.
 function upland({p,w,d,h},idx){
  const a=w/2,b=d/2,main=block(p),fine=block(p,1);
  const n=round(h/3.42),shop=(idx%4===1||idx%7===4),flat=!shop&&(idx%3===0||idx%5===3);
  const timber=pick([0x8c472c,0x78341e,0x613b2a,0x733320]),wall=pick([0xf8f4e8,0xdac19d,0xfff6d9,0xe8ded0]);
  const x0=pick([-.165,.165,0])*w;
  const nr=idx%2?60:61;
  box(main,p,0,-12,0,w-.08,12,d-.08,0x867d6d,4);
  box(main,p,0,-.6,0,w+.18,.93,d+.19,0xad9f87,5);
  const sash=pick([0x674431,0x613721,0x673321,0x5d3428]),corner=flat?.45:.32;
  for(let face=0;face<4;face++){
   const f=move(p,0,0,0,face*PI/2),z=-(face%2?a:b),span=face%2?d:w;
   const side=face!==0;
   for(let floorId=0;floorId<n;floorId++){
    const y=floorId*3.42,stone=!floorId||flat;
    const count=round(span/3.4),ww=span/count;
    for(let j=0;j<count;j++){
     const x=ww*(j+.5)-span/2;
     plane(main,f,x,y,z,ww+.006,3.42,stone?0xffffff:wall,stone?nr:2,.68,.96);
     if(shop&&!floorId&&!side){
      // Separate glazed shop, side walls, stocked shelves and entrance.
      if(j===floor(count/2)){
       box(main,f,x,.08,z-.057,ww*.69,2.35,.142,ink);
       plane(main,f,x,.08,z-.138,ww*.61,2.28,0x928579,8);
      }else{
       plane(main,f,x,.27,z-.061,ww*.92,2.12,0xfff9e9,24+(idx+j)%4);
       box(main,f,x,.16,z-.19,ww*.95,.16,.43,0x635344)
      }
      box(main,f,x-ww*.49,.11,z-.139,.165,2.53,.27,sash);
      continue
     }
     const door=!side&&!floorId&&j===floor(count*.5);
     const bh=door?.21:.92,wh=door?2.28:1.61,aw=door?1.48:min(ww*.7,floorId?2.12:1.56);
     // Real projections catch long shadows. Far side only carries glass.
     plane(main,f,x,y+bh-.11,z-.024,aw+.34,wh+.28,0x553c31,0,.58,.93);
     plane(main,f,x,y+bh,z-.054,aw,wh,door?0xffe0c7:0xf3efec,door?7:20+(idx+j+floorId)%4);
     if(face!==2){
      box(main,f,x,y+bh+wh-.03,z-.133,aw+.52,.15,.32,timber,0,true);
      box(fine,f,x,y+bh-.18,z-.133,aw+.49,.14,.30,door?0xb1967f:timber);
      for(let e of [-1,1])box(fine,f,x+e*(aw*.5+.068),y+bh-.04,z-.075,.125,wh+.13,.16,sash);
      if(door){
       box(main,f,x,.01,z-.27,aw+.43,.23,.53,0xb1a28c,4);
       box(fine,f,x,.93,z-.104,.035,.42,.056,0xdebd83);
      }
     }
    }
    if(face!==2){
     box(main,f,0,y+3.061,z-.067,span+.18,.20,.21,timber);
     plane(main,f,0,y+2.83,z-.036,span,.23,0xd9b58e,0,.91,.58);
     if(!side)for(let j=0;j<18;j++){
      const x=span*((j+.5)/18-.5);
      plane(fine,f,x,y+2.89,z-.042,.098,.099,0x813b28,0);
     }
    }
   }
   if(face===2)continue;
   for(let e of [-1,1])box(main,f,e*(span/2-.12),.18,z-.05,corner,h-.22,.18,flat?0xe0cca8:sash);
  }
  box(main,p,0,h-.35,0,w+.55,.21,d+.65,0x492e22,0,true);
  box(main,p,0,h-.23,0,w+.78,.16,d+.79,0xc6a67f,0,true);
  if(flat){
   box(main,p,0,h-.08,0,w+.37,.31,d+.34,ivory);
   box(main,p,0,h+.207,0,w+.48,.13,d+.47,0x8e4a30);
   for(let e of [-1,1])for(let j of [-1,1])
    box(fine,p,e*a,h+.22,j*b,.33,.49,.31,ivory);
   // A shallow catenary of cloth pennants; corners never block the road.
   for(let k=0;k<17;k++){
    const v=(r,h2)=>xyz(p,w*(r/17-.5),h+.68+.55*(r/17-.5)**2+h2,-b+.12*sin(r*.54));
    main.face(v(k,0),v(k+.88,0),v(k+.89,-.27),v(k+.05,-.27),pick([0xe3a43e,0x9f3426,0x325a72,ivory,0x406948]));
   }
  }else{
   roof(main,p,0,h-.08,0,w+1.4,d+1.48,1.24+d*.037);
   for(let i=0;i<round(w/.51);i++)box(fine,p,-a+.29+i*.51,h-.475,-b-.27,.125,.22,.73,rouge)
  }
  if(n>1&&idx%3!==0){
   const width=w*.59;
   box(main,p,x0,3.19,-b-.5,width,.21,1.32,timber,0,true);
   box(main,p,x0,4.14,-b-1.11,width,.098,.115,0x824830);
   box(main,p,x0,3.62,-b-1.11,width,.075,.092,0x824830);
   const bal=round(width/.24);
   for(let j=0;j<=bal;j++){
    const x=(j/bal-.5)*width;
    plane(fine,p,x0+x,3.39,-b-1.11,.078,.78,0x6b4028,0,.58,1)
   }
   for(let j=-1;j<=1;j++)box(main,p,x0+j*width*.49,3.22,-b-1.09,.148,3.44,.16,0x67301c);
   box(main,p,x0,6.47,-b-.51,width+.39,.175,1.59,0x543623,0,true)
  }
  if(shop){
   box(main,p,0,2.471,-b-.43,w*.98,.68,.24,timber,0,true);
   plane(main,p,0,2.494,-b-.563,w*.958,.627,0xffedd8,54+idx%6);
   box(main,p,0,2.33,-b-.32,w*.86,.113,.91,0x673524,0,true);
   unit(fine,p,w*.34,2.20,-b-.54,1.09);
   for(let j=0;j<3;j++){
    const x=-a+.94+j*1.03;
    box(fine,p,x,.024,-b-.68,.95,.59,.58,j%2?0x6e8c8b:0xa06b3e,7);
    box(fine,p,x,.619,-b-.68,.98,.06,.65,0xb99e71);
    for(let k=0;k<3;k++)box(fine,p,x-.27+k*.26,.679,-b-.66,.191,.172,.242,pick([0xb85129,0xc58228,0xa8a941]))
   }
   sign(fine,p,-a+.35,3.06,-b-.76,28+idx%4)
  }
  // Half-height masonry enclosure with an inset timber yard gate.
  if(!shop&&abs(track.nearest(p.x,p.z).d)>11.99+b){
   const sideLen=(w-2.13)*.5;
   for(let s of [-1,1]){
    const x=s*(sideLen+2.13)*.5;
    box(main,p,x,-.54,-b-1.9,sideLen,1.16,.206,ivory,4);
    box(main,p,x,.63,-b-1.9,sideLen,.078,.25,0xcebea4);
    box(main,p,x,1.035,-b-1.9,sideLen,.091,.19,timber);
    for(let j=0;j<sideLen/.19-1;j++)plane(fine,p,x-sideLen*.5+.18+j*.19,.679,-b-1.93,.091,.36,timber,0);
    box(main,p,s*a,-.36,-b-1.9,.37,1.61,.36,ivory);box(main,p,s*1.04,-.38,-b-1.9,.28,2.88,.25,timber)
   }
   roof(main,p,0,2.31,-b-1.9,2.86,.91,.38)
  }
  box(main,p,0,-.49,-b-.89,w+.44,.58,2.44,0x988974,4);
 }
 // Retain the painted bay's inn signs, blinds and roof silhouettes; give each row
 // a different plinth, sill projection, rendered wall, porch and window lighting.
 function wharf({p,w,d,h,store},idx){
  const main=block(p),fine=block(p,1),a=w/2,b=d/2,count=round(w/2.69);
  const timber=pick([0x573729,0x523629,0x733d2c,0x454039]),wall=pick([0xe1d4bc,0xefe0c0,0xede4d8,0xdcc4a5,0xc4beb0]);
  const coarse=idx%3===0||idx%7===6;
  for(let k of [0,1,-1]){
   const f=move(p,0,0,0,k*PI/2),half=k?b:a,depth=k?a:b,z=-depth;
   plane(main,f,0,-.41,z-.091,2*half+.11,.95,0xe3dbcc,idx%2?5:4,.72,1);
   for(let y=.75,floorNo=0;y<h-2;y+=3.26,floorNo++){
    const stone=coarse&&!floorNo;
    const span=k?d:w,n=k?2:count;
    for(let j=0;j<n;j++){
     const x=(j+.5)*span/n-half;
     // Keep plaster just behind the original sills.
     plane(main,f,x,y-.213,z-.019,span/n+.007,2.94,stone?0xfcf2e6:wall,stone?60:(idx%2?2:1),.86,1);
     if(k===0&&store&&!floorNo)continue;
     const u=k?((j-.5)*d*.414):x;
     const id=idx%5===1?19:16+(j+floorNo+idx)%3;
     plane(main,f,u,y-.03,z-.073,1.68,2.02,0xf7efe4,id,.84,.99);
     box(main,f,u,y+1.95,z-.117,1.89,.109,.31,timber,0,true);
     if(k)box(fine,f,u,y-.124,z-.091,1.82,.12,.31,0xbba787);
     if((idx+j)%3===1&&floorNo>0){
      box(fine,f,u,y-.069,z-.19,1.19,.215,.37,0x9b543b);
      for(let t=-1;t<=1;t++)box(fine,f,u+t*.351,y+.142,z-.22,.36,.165+rand()*.14,.29,pick([0x62713e,0x4e532c,0x583b29]))
     }
    }
    if(y+2.4<h-.38)box(main,f,0,y+2.42,z-.061,2*half+.21,.145,.208,timber);
   }
   for(let e of [-1,1])box(main,f,e*(half-.099),.43,z-.079,.152,h-.7,.16,timber);
   if(k&&idx%2===1)unit(fine,f,.04,2.12,z-.21)
  }
  if(store){
   const n=round(w*.8/3);
   for(let j=0;j<n;j++)plane(main,p,w*.836*((j+.5)/n-.5),.116,-b-.235,w*.836/n,2.27,0xe2d7ce,24+(idx+j)%4);
   box(main,p,0,-.43,-b-.57,w+.17,.49,1.67,0x978e7e,4);
   if(idx%3!==0){
    const x=idx%2?a*.64:-a*.64;
    box(fine,p,x,.064,-b-.76,1.11,.69,.66,timber,7);box(fine,p,x,.763,-b-.76,1.21,.073,.68,0xd2b487);
    for(let j=0;j<3;j++)box(fine,p,x+j*.289-.31,.842,-b-.73,.226,.169,.24,pick([0xbd5d32,0x877932,0xb5914c]));
    sign(fine,p,a-.28,3.45,-b-.74,28+idx%4);
   }
  }else{
   // A side stair and a wood-grained front door.
   const x=w*(.5/count-.5);
   box(main,p,x,.079,-b-.159,1.89,2.69,.33,timber);
   plane(main,p,x,.1,-b-.338,1.51,2.59,0xffecce,7);
   box(main,p,x,-.303,-b-.45,2.1,.398,1.11,0xb0987c,5);
  }
  if(idx%3!==2){
   const wi=.59*w,yy=3.42;
   box(main,p,0,yy-.08,-b-.48,wi,.18,1.13,0x755645,0,true);
   box(main,p,0,yy+.91,-b-.97,wi,.075,.09,timber);
   for(let i=0;i<=18;i++)plane(fine,p,wi*(i/18-.5),yy+.053,-b-.97,.073,.91,timber,0);
   for(let i of [-1,1])box(main,p,i*wi*.483,yy+.044,-b-.94,.157,.92,.147,timber)
  }
  for(let e of [-1,1]){
   const x=(a+.097)*e;
   box(fine,p,x,.03,-b-.108,.093,h-.3,.123,0x4f534e);
   for(let y=1.86;y<h-.4;y+=2.51)box(fine,p,x,y,-b-.108,.138,.069,.169,0x665f52);
  }
 }
 function resort({p,w,d,h},idx){
  const main=block(p),fine=block(p,1),n=round(h/3.34),a=w/2,b=d/2;
  const dark=pick([0x49585b,0x354247,0x45565a]),sand=pick([0xd9d0bf,0xd8b28a,0xccb698]);
  const far=abs(track.nearest(p.x,p.z).d)>39;
  for(let k of [0,1,-1]){
   const f=move(p,0,0,0,k*PI/2),half=k?b:a,z=-(k?a:b);
   const count=round(half*.49);
   for(let j=0;j<n;j++){
    const y=3.34*j;
    for(let t=0;t<count;t++){
     const x=2*half*((t+.5)/count-.5),u=2*half/count;
     plane(main,f,x,y+.49,z-.105,u,2.27,0xe4e6e2,(!j&&!k)?24+(t+idx)%4:8+(idx+j+t)%8);
     if(!far&&!j&&k)box(main,f,x,.31,z-.42,.39,2.91,.53,0xb4ad9e);
    }
    if(!far){
     box(main,f,0,y+1.307,z-1.025,2*half+1.99,.065,.058,dark);
     for(let i=0;i<=count*2;i++)
      plane(fine,f,(i/(count*2)-.5)*(2*half+1.93),y+.35,z-1.02,.065,1,dark,0);
     if(k===0&&j&&j%2===1)unit(fine,f,a*.72,y+.45,z-.47,1.11);
    }
   }
   for(let e of [-1,1])box(main,f,e*(half-.21),0,z-.29,.45,h,.55,sand)
  }
  if(!far){
   box(main,p,0,h+.43,-b-.65,w+.83,.56,.28,sand);
   for(let i=0;i<3;i++)unit(main,p,-1.75+1.83*i,h+.45,-1.28,1.52);
   if(idx%3===2){
    box(main,p,a*.36,h+.43,1,.134,5.5,.134,smoke);
    for(let i=0;i<3;i++)box(fine,p,a*.36,h+4+.64*i,1,2.44-.35*i,.075,.12,smoke)
   }
  }
 }
 for(let i=0;i<entries.length;i++){
  const b=entries[i];
  if(b.type==='ridge')upland(b,i);
  else if(b.type==='bay')wharf(b,i);
  else resort(b,i);
 }
 // Cables follow the verge with a small, local sag. The pole line stops before
 // town gates, bridges and the steepest rock cut, rather than piercing buildings.
 function line(g,a,b,w,color){
  const d=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
  const n=d.clone().cross(new T.Vector3(0,1,0)).normalize().multiplyScalar(w/2);
  const u=d.clone().cross(n);
  for(let k of [n,u])g.face([a[0]-k.x,a[1]-k.y,a[2]-k.z],[a[0]+k.x,a[1]+k.y,a[2]+k.z],[b[0]+k.x,b[1]+k.y,b[2]+k.z],[b[0]-k.x,b[1]-k.y,b[2]-k.z],color);
 }
 const bay=route==='bay',ridge=route==='ridge',coast=route==='coast';
 const wires=ridge?[[266,603,1],[821,1231,-1],[1735,2102,1],[2670,3120,-1],[3381,3671,-1],[4346,4805,-1]]:bay?[[351,661,1],[868,1145,-1],[1475,1839,-1],[2613,2940,1]]:[[622,1036,1],[2710,3147,-1],[4350,4952,1]];
 for(let [s,end,e] of wires){
  let last;
  for(;s<end;s+=31+rand()*6){
   const p=move(at(s),e*10.22,-.32),g=block(p),h=9.75+rand()*.39;
   stats.poles++;
   box(g,p,0,0,0,.177,h,.177,0x67523d);box(g,p,0,h-.44,0,2.71,.131,.168,0x655440);
   box(g,p,0,.11,0,.292,.83,.286,0x79766c);
   for(let k=0;k<3;k++)plane(g,p,0,.91+.287*k,-.103,.204,.138,0xe5bf61,0);
   for(let k of [-1,1]){
    box(g,p,1.09*k,h-.37,0,.114,.31,.119,0xa59270);
    line(g,xyz(p,0,h-1.35,0),xyz(p,1.06*k,h-.36,0),.115,0x554630);
    if(last){
     const A=xyz(last.p,k*1.09,last.h-.08),B=xyz(p,k*1.09,h-.08);
     let a=A;
     for(let j=1;j<=6;j++){
      const t=j/6,b=A.map((x,i)=>x*(1-t)+B[i]*t-(i===1?3.32*t*(1-t):0));
      line(g,a,b,.031,0x3b3631);a=b
     }
    }
   }
   last={p,h}
  }
 }
 for(let i=0;i<track.zones.length;i++){
  const here=track.zones[i][0],end=track.zones[i+1]?.[0]||L;
  const s=here+min(65,.16*(end-here)),q=at(s);
  const p=move(q,10.29,-.27,0,.145),g=block(p);stats.roadSigns++;
  for(let e of [-1,1]){
   box(g,p,e*.97,-.19,.05,.14,3.53,.14,0x939999);
   box(g,p,e*.97,0,.05,.27,.41,.26,0x696761)
  }
  box(g,p,0,1.955,0,3.72,1.81,.119,0x888f93);
  plane(g,p,0,1.986,-.068,3.667,1.755,0xffffff,48+i);
  for(let j of [2.39,3.42])box(g,p,0,j,.082,3.47,.096,.09,0x9fa09d)
 }
 // White roadside bollards and corner pickets outside the live corridor.
 for(let s=16;s<L-8;s+=24){
  if((coast&&(s>1210&&s<2350||s>3270&&s<4030))||s<170||s>L-196)continue;
  if((bay&&s>1880&&s<2570)||(ridge&&s>3330&&s<4130))continue;
  const q=at(s);
  for(let side of [-1,1]){
   if(side* q.curve>.0049)continue;
   const p=move(q,side*8.69,-.228,0,side*.24),g=block(p,1);
   box(g,p,0,0,0,.156,1.24,.131,0xe5e4d5);
   plane(g,p,0,.77,-.078,.164,.328,smoke,0);
   plane(g,p,0,.853,-.085,.097,.16,side===1?0xcd3b20:0xf6d172,0)
  }
 }
  // Foreground orchard. The distant stand uses efficient crossed cards; nearby
 // feature trees instead carry a real tapered skeleton and offset leaf clusters.
 const foliage=new Map();
 function clusterTexture(){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d');g.lineCap='round';
  for(let slot=0;slot<4;slot++){
   const light=slot===0||slot===1;
   const colors=slot===0?['#542a14','#783713','#97481a','#ba6522','#e79834','#ffca6b']:
    slot===1?['#422411','#6d2e15','#8d3514','#b34f1b','#da7d32','#e9a059']:
    slot===2?['#101c17','#1d2b24','#293c2d','#40503b','#626444','#9a9360']:
     ['#1a1f13','#293420','#34442a','#4a5732','#767749','#b09242'];
   g.save();g.translate(slot%2*512+256,floor(slot/2)*512+256);
   g.beginPath();g.rect(-251,-251,502,502);g.clip();
   for(let layer=0;layer<4;layer++){
    for(let b=0;b<34;b++){
     const r=sqrt(rand()),a=rand()*PI*2;
     const x=cos(a)*r*193,y=sin(a)*r*176+(1.55-layer)*17;
     const k=(sin(a+.42)*17+rand()*19)*.15;
     if(layer<2){
      g.strokeStyle=layer===0?'#392a1e':'#5a3a22';g.lineWidth=2.3;
      g.beginPath();g.moveTo(0,47);g.quadraticCurveTo(x*.7,47+(y-47)*.3,x,y);g.stroke()
     }
     for(let j=0;j<56;j++){
      const n=rand()*2*PI,r=sqrt(rand()),dx=cos(n)*56*r,dy=sin(n)*r*54;
      const ix=max(0,min(5,floor(.63+.84*layer-dy/34-x/200+1.47*rand())));
      g.fillStyle=colors[ix];g.beginPath();
      g.ellipse(x+dx,y+dy,1.75+rand()*(light?4.6:1.85),3+rand()*(light?5.2:10.3),k+rand()*2,0,2*PI);g.fill()
     }
    }
   }
   g.restore()
  }
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
  return new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.47,side:T.DoubleSide,toneMapped:false})
 }
 function foliageBatch(p){
  const key=floor((p.x+55)/190)+':'+floor((p.z+75)/190);
  if(!foliage.has(key))foliage.set(key,new Batch());
  return foliage.get(key)
 }
 function cluster(g,x,y,z,w,h,yaw,lean,tilt,k,b){
  const s=sin(yaw)*w,c=cos(yaw)*w,dx=lean*cos(yaw),dz=-lean*sin(yaw),f=sin(yaw)*tilt,r=cos(yaw)*tilt;
  const slot=uvs.length-1;
  g.face([x-c-dx-f,y-h,z+s-dz-r],[x+c-dx-f,y-h,z-s-dz-r],
         [x+c+dx+f,y+h,z-s+dz+r],[x-c+dx+f,y+h,z+s+dz+r],0xffffff,slot-k,b*.46,b);
 }
 function limb(g,a,b,r,r1,tint){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const d=sqrt(dx*dx+dy*dy+dz*dz), len=Math.hypot(dx,dz)||1;
  const ux=dz/len,uz=-dx/len,vx=-uz*dy/d,vy=(dx*uz-dz*ux)/d,vz=ux*dy/d;
  const pt=(t,r,a)=>[a[0]+r*(ux*cos(t)+vx*sin(t)),a[1]+r*vy*sin(t),a[2]+r*(uz*cos(t)+vz*sin(t))];
  let prevA=pt(0,r,a),prevB=pt(0,r1,b);
  for(let k=1;k<=5;k++){
   const nextA=pt(k*PI*.4,r,a),nextB=pt(k*PI*.4,r1,b);
   g.face(prevA,nextA,nextB,prevB,tint,0,.52,.89);
   prevA=nextA;prevB=nextB
  }
 }
 for(let k=3;k>=0;k--){
  const x=.5*(k%2)+.006,y=.5*(1-floor(k/2))+.006;uvs.push([x,y,x+.488,y+.488])
 }
 function featureTree(p,h,kind){
  const g=block(p),fg=foliageBatch(p);
  const dx=(rand()-.5)*.52,dz=(rand()-.5)*.68,bark=kind===1?0x937552:0x665544;
  const base=[p.x,p.y,p.z],stem=t=>[p.x+t*dx,p.y+t*h,p.z+t*dz];
  const knob=stem(.35),top=stem(.91),r=.016*h;
  limb(g,base,knob,r,r*.68,bark);limb(g,knob,top,r*.68,.042,bark);
  if(kind===1)limb(g,base,stem(.11),r+.014,r*.97,0xc8b896);
  const slot=kind===1?(rand()>.57?0:1):kind===0?2:3;
  const n=kind===0?14:10,tilt=rand()*PI;
  for(let j=0;j<n;j++){
   const q=j/n,a=tilt+j*2.396;
   const t=(kind===0?.23:.342)+q*(kind===0?.70:.557);
   const radius=h*(kind===0?.145:.147)*(1-.73*q)*(rand()*.55+.66);
   const A=stem(t),b=[A[0]+radius*cos(a),A[1]+h*(kind===0?.017:.074),A[2]+radius*sin(a)];
   limb(g,A,b,.065,.023,bark);
   const w=h*(kind===0?.14:.133)*(1-.43*q);
   for(let k=0;k<3;k++){
    const ang=a+k*PI/3,gap=.74+rand()*.32;
    const y=b[1]+(rand()-.55)*h*.069;
    cluster(fg,b[0],y,b[2],w*gap,w*(kind===0?.71:1.19),ang,(rand()-.5)*w,
      (rand()-.5)*w*1.32,slot,.77+.37*q+rand()*.28)
   }
  }
  for(let k=0;k<3;k++)cluster(fg,top[0],p.y+.916*h,top[2],h*.095,h*.137,k*PI/3+tilt,.05,.17,slot,1.31);
  stats.heroes=(stats.heroes||0)+1
 }
function roadTree(s,e,offset,height,kind){
  const p=move(at(s),e*offset);
  if(track.isWater(p.x,p.z))return;
  const h=terrain(p.x,p.z);
  if(!Number.isFinite(h)||h<-1.1||h>p.y+6.1)return;
  p.y=offset<=10.86?p.y-.324:h-.49;
  stats.trees++;
  stats.nearTrees.push({x:p.x,y:p.y,z:p.z,h:height,kind});
  const fineTree=offset<15.4&&(bay?(s>1410&&s<1657||s>498&&s<671||s>1850&&s<1965||s>2707&&s<3004):
     ridge&&(s>3390&&s<3700||s>1329&&s<1466||s>4455&&s<4720||s>117&&s<262));
  if(fineTree){
   const save=state;
   featureTree(p,height,kind);
   state=save;
   return;
  }
  plant(p.x,p.y,p.z,height,kind,true);
  // Narrow trunks are geometry on the nearest layer; pale sunlit bark on aspen.
  const g=block(p,1),w=height*(kind===1?.017:.019);
  if(kind!==0)box(g,p,0,0,0,w,height*.30,w,kind===1?0x8c7659:0x503c29);
  if(kind===1)box(g,p,0,.08,0,w+.034,1.52,w+.034,0xb4aa90);
 }
 function scrub(s,e,r,grass=true){
  const p=move(at(s),e*r);
  if(track.isWater(p.x,p.z))return;
  let h=terrain(p.x,p.z); if(r<=10.78)h=p.y-.16;
  if(h<.51)return;
  plant(p.x,h-.18,p.z,grass?.65+.56*rand():1.16+2.39*rand(),grass?3:2)
 }
 for(let s=13;s<L-18;s+=8.8+rand()*6.25){
  if((coast&&(s>1210&&s<2360||s>3265&&s<4070))||(ridge&&(s>1466&&s<1687)))continue;
  if(min(abs(s-L*.25),abs(s-L*.50),abs(s-L*.75))<8)continue;
  if(track.zones.some(([x],i)=>abs(s-x-min(65,.16*((track.zones[i+1]?.[0]||L)-x)))<6.9))continue;
  const town=bay?(s<135||s>L-130||s>1860&&s<2580):ridge?(s<221||s>L-175||s>3350&&s<4112):false;
  for(let e of [-1,1]){
   if(bay&&e<0&&(s<321||s>2670)||coast&&e<0&&(s<290||s>5150))continue;
   if(town){
    if((ridge&&min(...[114,3376,4205].map(x=>abs(s-x)))<7.2)||s<45)continue;
    if((bay?rand()<.27:rand()<.68)&&abs((s+12.5)%25-12.5)>2.4)
     roadTree(s,e,10.04+rand()*.47,8.9+rand()*4.11,1);
    if(ridge)for(let j=0;j<3;j++)scrub(s+j*.72,e,10.32+rand()*.25,false)
   }else{
    if(rand()<(coast?.17:.69)){
     roadTree(s,e,11.53+rand()*2.54,10.53+rand()*6.66,coast?2:rand()<.58?0:1)
    }
    if(rand()<.83){
     const n=2+floor(3*rand());
     for(let j=0;j<n;j++)scrub(s+j*1.31,e,9.57+rand()*1.43,true);
     if(!coast)for(let j=0;j<n;j++)scrub(s+j*1.74,e,11.21+rand()*1.95,false)
    }
   }
  }
 }
 if(ridge)for(let s of [3454,3476,3497,3518,3547,3564,3588,3598]){
  const p=at(s);for(let e of [-1,1]){
   for(let j=0;j<6;j++)roadTree(s+j*1.86,e,29+rand()*17,10.6+rand()*8.2,j%3===0?1:0);
   if(e===1||s===3476)roadTree(s,e,10.23,10.81+rand()*2.16,1)
  }
 }
 // Link shop doors and enclosed plots to the sidewalk, including sloped transitions.
 if(ridge)for(let idx=0;idx<entries.length;idx++){
  const {p,w,d}=entries[idx],a=w*.5,b=d*.5,q=track.nearest(p.x,p.z),setback=abs(q.d)-b;
  if(setback<10.95||setback>20)continue;
  const fore=block(p),tier=block(p,1),sign= Math.sign(q.d),s=q.s;
  const spot=(x,extra=0)=>xyz(at(s-sign*x),sign*(8.67+extra),-.074);
  const top=(x,t=0)=>xyz(p,x,.125,-b-1.94-t);
  const width=idx%4===1?3.45:1.39;
  fore.face(top(-width),top(width),spot(width),spot(-width),0xbcae96,4,.98,.88);
  // Split-rail boundary, with chopped lengths that leave space for a gateway.
  for(let e of [-1,1]){
   const vx=e*(a+.53),f=move(p,vx,.074,-.41);
   box(fore,f,0,-1.44,0,.174,1.83,d+3,0xb8a384,5);
   box(fore,f,0,.391,0,.199,.086,d+3.14,ivory);
   box(fore,f,0,.87,0,.105,.092,d+3.14,0x7e4c2f);
   for(let j=0;j<=13;j++){
    const z=(d+2.97)*(j/13-.5);
    box(tier,f,0,.48,z,.084,.411,.112,0x74462c)
   }
   for(let j of [-1,1])box(fore,f,0,-1.37,j*(b+1.44),.32,2.5,.32,ivory)
  }
  if(w>9&&idx%3===2)for(let j=0;j<3;j++){
   const x=a+.96+.69*j;
   box(tier,p,x,-.47,1.25,.67,.98,.67,0x654328,7);
   box(tier,p,x,.51,1.25,.7,.034,.70,0xaa8962)
  }
 }
 if(ridge)for(let [s,e] of [[3431,1],[3457,-1],[3497,-1],[3527,1],[3566,1],[3582,-1],[3615,-1],[3649,1]]){
  const p=move(at(s),e*24);
  const g=block(p),f=block(p,1);
  for(let j=0;j<7;j++){
   const u=s+j*1.53,a=move(at(u),e*29),b=move(at(u+1.55),e*29);
   a.y=terrain(a.x,a.z)-.418;b.y=terrain(b.x,b.z)-.418;
   box(g,a,0,0,0,.135,1.59,.144,ivory);
   for(let h of [.74,1.19])line(g,xyz(a,0,h),xyz(b,0,h),.129,ivory);
   for(let k=1;k<6;k++){
    const r=k/6,p=move(a,0,(b.y-a.y)*r,1.53*r,e*PI*.5);
    plane(f,p,0,.53,0,.112,.95,ivory,0)
   }
  }
 }
 if(!coast){
  const leaves=clusterTexture();
  for(let g of foliage.values()){
   const node=g.make(leaves,3);
   if(node)node.name='Canopy | branch clusters'
  }
  if(!foliage.size)leaves.map.dispose();
 }
 for(let [batch,kind] of zones.values())batch.make(mat,kind);
 scene.userData.districts=stats;
}
root.WBDistricts={anchor,create};
})(typeof window!=='undefined'?window:globalThis);
