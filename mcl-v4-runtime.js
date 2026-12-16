/* Synchronous 765LT coach-surface transplant. Coordinates in metres. */
(function(G){
'use strict';
const unchanged=()=>null;
G.WBMclV4={apply(shell,lite){
 const front=G.WBMclV4Front,rear=G.WBMclV4Rear;
 if(!front?.move||!rear?.move)return null;
 const stats={mode:lite?'lite':'full',front:0,rear:0,tuck:null,approved:[]},seen=new Set();
 const e=.00030,h=.5/e;
 for(const o of shell.children){
  if(!o.isMesh||!o.geometry||seen.has(o.geometry))continue; // no wing, wheel or cockpit descendants
  if(!lite&&G.WBMclApprovedHigh?.replace(o)){stats.approved.push(o.material.name);continue;}
  const g=o.geometry,name=o.material?.name||'',p=g.attributes.position,n=g.attributes.normal;
  if(!p)continue;
  const f=front.accept(name),r=rear.accept(name);
  if(!f&&!r)continue;
  seen.add(g);
  const fore=f?front.move:unchanged,aft=r?(x,y,z)=>rear.move(x,y,z,name):unchanged;
  let changed=false;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const fn=z<-.85?fore:z>1.6?aft:unchanged;
   const q=fn(x,y,z);
   if(!q||Math.max(Math.abs(q[0]-x),Math.abs(q[1]-y),Math.abs(q[2]-z))<1.0e-8)continue;
   p.setXYZ(i,q[0],q[1],q[2]);
   if(z<0)stats.front++;else stats.rear++;
   changed=true;
   if(n){
    // Inverse-transpose transport preserves artist-smoothed / hard-split normals.
    const X=fn(x+e,y,z)||[x+e,y,z],x0=fn(x-e,y,z)||[x-e,y,z];
    const Y=fn(x,y+e,z)||[x,y+e,z],y0=fn(x,y-e,z)||[x,y-e,z];
    const Z=fn(x,y,z+e)||[x,y,z+e],z0=fn(x,y,z-e)||[x,y,z-e];
    const ax=(X[0]-x0[0])*h,ay=(X[1]-x0[1])*h,az=(X[2]-x0[2])*h;
    const bx=(Y[0]-y0[0])*h,by=(Y[1]-y0[1])*h,bz=(Y[2]-y0[2])*h;
    const cx=(Z[0]-z0[0])*h,cy=(Z[1]-z0[1])*h,cz=(Z[2]-z0[2])*h;
    const u=n.getX(i),v=n.getY(i),w=n.getZ(i);
    const dx=(by*cz-bz*cy)*u+(cy*az-cz*ay)*v+(ay*bz-az*by)*w;
    const dy=(bz*cx-bx*cz)*u+(cz*ax-cx*az)*v+(az*bx-ax*bz)*w;
    const dz=(bx*cy-by*cx)*u+(cx*ay-cy*ax)*v+(ax*by-ay*bx)*w;
    const s=Math.hypot(dx,dy,dz);
    if(Number.isFinite(s)&&s>1e-10)n.setXYZ(i,dx/s,dy/s,dz/s);
   }
  }
  if(r&&rear.tuck&&(name.endsWith('rear satin twill')||(lite&&name==='trim'))){
   stats.tuck=rear.tuck(g,name,shell.scale.z,lite);
   if(stats.tuck)changed=true;
  }
  if(changed){
   p.needsUpdate=true;if(n)n.needsUpdate=true;
   if(g.boundingBox)g.computeBoundingBox();if(g.boundingSphere)g.computeBoundingSphere();
  }
 }
 shell.userData.wbMclV4=stats;
 return stats;
}};
})(window);
