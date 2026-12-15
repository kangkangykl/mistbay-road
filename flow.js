/* 雾湾公路 | predictive visibility and conservative indexed strip clipping.
 * No runtime asset fetch or geometry upload. Each contiguous span is bounded
 * using all triangle vertices. This leaves the original vertices, UVs, index
 * order, shadow casters, overlay order and surface continuity unchanged. */
(function(root){
'use strict';
function build(world,track,dynamic){
 const T=root.THREE, ranges=[], forward=new T.Vector3(),fr=new T.Frustum(),clip=new T.Matrix4();
 let main=null,count=0,triangles=0;
 function project(cam){fr.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))}
 function select(g,chunks){
  // Submit a single contiguous interval. Keeping even off-screen pieces
  // between two visible spans also keeps a closed road seam gap-free.
  let a=0,b=chunks.length-1;
  while(a<=b&&!fr.intersectsBox(chunks[a].box))a++;
  while(b>a&&!fr.intersectsBox(chunks[b].box))b--;
  if(a>b)g.setDrawRange(0,0);
  else g.setDrawRange(chunks[a].start,chunks[b].end-chunks[a].start);
 }
 const used=new Set(),shared=new Set();
 for(const o of world.children){if(used.has(o.geometry))shared.add(o.geometry);used.add(o.geometry)}
 for(const src of world.children){
  const g=src.geometry,m=src.material;
  if(!src.isMesh||shared.has(g)||!g?.index||!g.attributes.position||!m||m.isShaderMaterial||m.transparent||m.alphaTest||
     src.castShadow||src.isInstancedMesh||g.groups.length||src.position.lengthSq()||
     src.rotation.x||src.rotation.y||src.rotation.z||src.scale.x!==1||src.scale.y!==1||src.scale.z!==1||
     src.onBeforeRender!==T.Object3D.prototype.onBeforeRender||src.onAfterRender!==T.Object3D.prototype.onAfterRender||
     g.drawRange.start!==0||g.drawRange.count!==Infinity)continue;
  const idx=g.index.array,pos=g.attributes.position.array;
  if(idx.length<3600*3)continue;
  if(!g.boundingSphere)g.computeBoundingSphere();
  if(g.boundingSphere.radius<300)continue;
  const chunks=[], p=new T.Vector3(),step=Math.max(96,Math.ceil(idx.length/3/48))*3;
  for(let start=0;start<idx.length;start+=step){
   const end=Math.min(idx.length,start+step),box=new T.Box3();
   for(let i=start;i<end;i++)box.expandByPoint(p.fromArray(pos,idx[i]*3));
   box.expandByScalar(1);chunks.push({start,end,box});
  }
  const page={g,chunks,start:0,n:Infinity};
  // The sky probe and chase/cockpit cameras have different frusta. Never
  // reuse a main-view slice for secondary passes; restore it after each.
  src.onBeforeRender=(_renderer,_scene,cam)=>{
   if(cam===main)return;
   if(cam?.isPerspectiveCamera){project(cam);select(g,chunks)}
   else g.setDrawRange(0,Infinity);
  };
  src.onAfterRender=(_renderer,_scene,cam)=>{if(cam!==main)g.setDrawRange(page.start,page.n)};
  ranges.push(page);count+=chunks.length;triangles+=idx.length/3;
 }
 world.userData.stream={strips:ranges.length,chunks:count,triangles,slots:dynamic.length};
 function update(ctx,cam){
  main=cam.isPerspectiveCamera?cam:null;
  if(main)project(main);
  for(const page of ranges){
   const g=page.g;
   if(main)select(g,page.chunks);else g.setDrawRange(0,Infinity);
   page.start=g.drawRange.start;page.n=g.drawRange.count;
  }
  const p=ctx.player,v=Math.min(82,Math.abs(p?.speed||0));
  const lead=12+Math.min(64,v*.84);
  if(cam.getWorldDirection)cam.getWorldDirection(forward);
  else{
   const yaw=track.at(p?.s||0).yaw;forward.set(-Math.sin(yaw),0,-Math.cos(yaw));
  }
  const {x,y,z}=cam.position;
  for(let i=0;i<dynamic.length;i++){
   const rec=dynamic[i],o=rec[0],b=rec[1],limit=rec[2],casts=rec[3];
   const dx=b.center.x-x,dy=b.center.y-y,dz=b.center.z-z;
   const dist=Math.sqrt(dx*dx+dy*dy+dz*dz),edge=dist-b.radius;
   if(limit){
    // Small near-road detail is pre-exposed at speed, not distant skyline.
    const toward=(dx*forward.x+dz*forward.z)/Math.max(1,dist);
    const t=Math.min(1,Math.max(0,(toward+.25)*.85));
    const advance=(limit>=360?0:limit>260?.16:limit>180?.32:1)*lead*t*t*(3-2*t);
    o.visible=edge<Math.max(limit,145)+advance+(rec[4]&&limit<360?8:0);
    rec[4]=o.visible;
   }
   if(casts)o.castShadow=edge<87;
  }
 }
 return update;
}
root.WBFlow={build};
})(typeof window!=='undefined'?window:globalThis);