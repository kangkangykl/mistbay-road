/* 765LT V4-B rear geometry, ported from reviewed Blender reference.
 * Public runtime x,width / y,up / z,aft; rear body scale z=1.012.
 * No global car/wing/wheel/physics writes. */
(function(G){
'use strict';
const abs=Math.abs, min=Math.min,max=Math.max;
const scale0=1.012;
const rearTokens=['rear satin twill','cavity return','charcoal mesh','passive reflectors','micro bevel titanium','heat film','dark bores'];
const baseNames=new Set(['paint','trim','ink','optic','satin','bright','air','grille','inlet','vanes','ruby','tail','reverse','hi','drl']);
const bridgeSet=new Set(['paint','optic','satin']);
const key=n=>String(n||'').trim().toLowerCase();
const includes=(n,q)=>n.includes(q);
function rearOk(m){return baseNames.has(m)||rearTokens.some(q=>includes(m,q))||includes(m,'765')&&includes(m,'titanium')||includes(m,'v4')&&includes(m,'tail');}
function isTitanium(m){return m.includes('titanium')&&!m.includes('micro bevel')&&m.includes('765');}
function bridgeOk(m){return bridgeSet.has(m)||['rear satin twill','cavity return','charcoal mesh'].some(q=>includes(m,q))||isTitanium(m);}
function accept(name){return rearOk(key(name))}
function sm(a,b,x){const t=max(0,min(1,(x-a)/(b-a)));return t*t*t*(10+t*(-15+6*t));}
const K=[[.439,.439],[.482,.489],[.522,.551],[.555,.569],[.592,.583],[.624,.602],[.666,.647],[.710,.705],[.742,.742]];
const sec=K.slice(1).map((b,i)=>(b[1]-K[i][1])/(b[0]-K[i][0]));
function spline(x){
 if(x<=K[0][0]||x>=K.at(-1)[0])return x;
 let i=0;while(x>K[i+1][0])i++;
 const a=K[i], b=K[i+1],dx=b[0]-a[0],u=(x-a[0])/dx,v=1-u;
 const m=i===0?1:2*sec[i]*sec[i-1]/(sec[i]+sec[i-1]);
 const n=i===sec.length-1?1:2*sec[i]*sec[i+1]/(sec[i]+sec[i+1]);
 return (1+2*u)*v*v*a[1]+u*v*v*dx*m+u*u*(3-2*u)*b[1]+u*u*(u-1)*dx*n;
}
function roll(p){
 const [x,y,z]=p,a=abs(x),t=-y;
 if(t<=1.697||a<=.554||z>=.964||z<=.065)return p;
 const s=Math.sign(x),w=sm(.554,1.045,a),d=sm(1.697,2.231,t),h=sm(.131,.651,z);
 const margin=sm(.065,.148,z)*(1-sm(.767,.964,z));
 let dx=-w*d*margin*(.153-.063*h),dy=w*d*margin*(.082-.057*h);
 let dz=w*d*margin*(.034*(1-sm(.199,.560,z))-.019*sm(.568,.812,z));
 const crest=sm(1.697,1.821,t)*(1-sm(1.866,2.043,t)),belt=Math.exp(-((z-.718)*(z-.718))/(.129*.129));
 dx+=w*margin*.020*crest*belt; dz+=w*margin*.012*crest*belt;
 return [x+s*dx,y+dy,z+dz];
}
function bridge(p,m){
 const [x,y,z]=p;
 if(!bridgeOk(m)||abs(x)>=.664||y>=-2.142||z<=.439||z>=.742)return p;
 if(isTitanium(m)&&!(z>.539&&z<.573&&abs(x)<.133))return p;
 const w=sm(2.142,2.256,-y)*(1-sm(.394,.664,abs(x)));
 return [x,y,z+w*(spline(z)-z)];
}
function moveWorld(p,name){
 const m=key(name);if(!rearOk(m))return null;
 const q=bridge(roll(p),m);
 return max(abs(q[0]-p[0]),abs(q[1]-p[1]),abs(q[2]-p[2]))>1e-7?q:null;
}
function move(x,y,z,name,sz=scale0){
 if(z*sz<1.697 || y<.065 || y>.964)return null;
 const q=moveWorld([x,-z*sz,y],name);
 return q?[q[0],q[2],-q[1]/sz]:null;
}
const diagnostics=[];
function tuck(g,name,shellScale=scale0){
 const m=key(name);
 // Full-resolution id is unique. In Lite the rear and several front parts
 // share 'trim', so match isolated mirrored fin topology and bounds instead.
 if(!includes(m,'rear satin twill')&&m!=='trim')return null;
 if(g.userData.wbV4RearFins)return g.userData.wbV4RearFins;
 const sz=typeof shellScale==='number'?shellScale:shellScale?.z||scale0;
 const P=g.getAttribute('position'),I=g.index,N=g.getAttribute('normal');
 if(!P||!I||I.count%3)return null;
 const ptr=Array.from({length:P.count},(_,i)=>[P.getX(i),-P.getZ(i)*sz,P.getY(i)]);
 const lut=new Map(),parent=new Int32Array(P.count);
 for(let i=0;i<ptr.length;i++){
   const p=ptr[i],k=p.map(q=>Math.round(q*200000)).join(':');
   if(lut.has(k))parent[i]=lut.get(k);else{parent[i]=i;lut.set(k,i);}
 }
 const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i};
 const join=(a,b)=>{a=root(a);b=root(b);if(a!==b)parent[b]=a;};
 for(let j=0;j<I.count;j+=3){const a=I.getX(j),b=I.getX(j+1),c=I.getX(j+2);join(a,b);join(a,c);}
 const groups=new Map();
 for(let j=0;j<I.count;j+=3){
   const a=I.getX(j),b=I.getX(j+1),c=I.getX(j+2),k=root(a);
   if(!groups.has(k))groups.set(k,{count:0,verts:new Set()});
   const d=groups.get(k);d.count++;d.verts.add(a);d.verts.add(b);d.verts.add(c);
 }
 const selected=[];
 for(const d of groups.values()){
   if(!((d.count===84&&(d.verts.size===70||d.verts.size===56))||
        (d.count===44&&(d.verts.size===40||d.verts.size===34))))continue;
   const q=[...d.verts].map(i=>ptr[i]);
   if(min(...q.map(p=>abs(p[0])))>.647&&max(...q.map(p=>abs(p[0])))<.78&&max(...q.map(p=>p[2]))<.218&&min(...q.map(p=>p[1]))<-2.16)
     selected.push(d);
 }
 if(selected.length!==2){
   diagnostics.push({material:name,selected:selected.length,applied:false,qualityHint:m==='trim'?'lite':'full'});
   return null; // never guess if the geometry revision changed
 }
 let vertexCount=0;
 for(const d of selected)for(const i of d.verts){
   const [x,y,z]=ptr[i];P.setXYZ(i,x-Math.sign(x)*.100,.197+.65*(z-.197),-(-2.221+.74*(y+2.221))/sz);
   if(N){let a=N.getX(i),b=N.getY(i)/.65,c=N.getZ(i)/.74;const n=Math.hypot(a,b,c);if(n>1e-16)N.setXYZ(i,a/n,b/n,c/n);}
   vertexCount++;
 }
 P.needsUpdate=true;if(N)N.needsUpdate=true;
 if(g.boundingSphere)g.computeBoundingSphere();
 if(g.boundingBox)g.computeBoundingBox();
 const report={material:name,count:2,faces:selected.map(q=>q.count),vertexCount,applied:true};
 g.userData.wbV4RearFins=report;
 diagnostics.push(report);
 return report;
}
G.WBMclV4Rear={move,moveWorld,accept,tuck,diagnostics};
})(window);

