/* MISTBAY • circuit furniture, statically batched, no external assets */
(function(){
'use strict';
window.WBProps={create({scene,track}){
 const T=THREE,root=new T.Group(),{cos,sin,PI}=Math;
 root.name='Circuit furniture';scene.add(root);
 let P=[],U=[],C=[],I=[];
 const rgb=new T.Color();
 const point=(s,d,h)=>{const a=track.at(s);return [a.x+d*cos(a.yaw),a.y+h,a.z-d*sin(a.yaw)]};
 function quad(a,b,c,d,color){
  const n=P.length/3;rgb.setHex(color);
  for(let v of [a,b,c,d]){P.push(...v);C.push(rgb.r,rgb.g,rgb.b)}
  U.push(0,0,1,0,1,1,0,1);I.push(n,n+1,n+2,n,n+2,n+3)
 }
 function flush(name,map=null){
  const g=new T.BufferGeometry();
  for(const [n,a,w] of [['position',P,3],['uv',U,2],['color',C,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,w));
  g.setIndex(I);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.72,metalness:.04,side:T.DoubleSide}));
  m.name=name;m.receiveShadow=true;root.add(m);P=[];C=[];U=[];I=[]
 }
 // Safety bundles: four strapped stacks with rubber returns, alternating painted shoulders.
 for(const [s,e] of [[638,-1],[698,-1],[937,-1],[983,-1],[1147,1],[1717,-1]]){
  for(let k=0;k<4;k++){
   const q=s+(k-1.5)*.782,a=track.at(q),o=point(q,e*9.41,-.154);
   for(let j=0;j<4;j++){
    const h=j*.27,co=(j===2||j===1)&&(k<2)?0xe9e5cc:j===2||j===1?0xb83823:0x252831;
    const p=(i,r,y)=>[o[0]+cos(i*PI/6)*r,o[1]+h+y,o[2]+sin(i*PI/6)*r];
    const ring=[[.34,0],[.39,.037],[.39,.226],[.346,.267],[.218,.267],[.20,.234],[.20,.008]];
    for(let i=0;i<12;i++)for(let b=0;b<(j===3?6:3);b++)
     quad(p(i,...ring[b]),p(i+1,...ring[b]),p(i+1,...ring[b+1]),p(i,...ring[b+1]),b>3?0x111319:co);
   }
   const l=(d,h,t)=>[o[0]+d*cos(a.yaw)-t*sin(a.yaw),o[1]+h,o[2]-d*sin(a.yaw)-t*cos(a.yaw)];
   for(let m of [-1,1]){
    quad(l(-.392*m,0,-.037),l(-.392*m,0,.037),l(-.392*m,1.05,.037),l(-.392*m,1.05,-.037),0x181d21);
    quad(l(-.391*m,1.049,-.037),l(-.391*m,1.049,.037),l(-.198*m,1.078,.037),l(-.198*m,1.078,-.037),0x171a1e);
   }
  }
 }
 // Keep the footprint entirely on the platform beyond the existing rail.
 const locations=[[366,1],[760,1],[858,1],[1257,-1],[1525,1],[2716,1],[2847,1],[2963,1]];
 const panels=[];
 for(const [s,e] of locations){
   const at=(x,y,z=0)=>point(s-e*x,9.6*e+x*.27+z*e,y);
   for(let x of [-1.5,1.5]){
    quad(at(x-.064,-.21),at(x+.064,-.21),at(x+.064,.61),at(x-.064,.61),0x343d43);
    quad(at(x,-.21,-.075),at(x,-.21,.075),at(x,.61,.075),at(x,.61,-.075),0x515b5b)
   }
   quad(at(-2.15,.601),at(2.15,.601),at(2.15,1.754),at(-2.15,1.754),0x152428);
   quad(at(-2.15,1.754),at(2.15,1.754),at(2.15,1.754,.12),at(-2.15,1.754,.12),0x697575);
   panels.push([at(-2.11,.637,-.023),at(2.11,.637,-.023),at(2.11,1.714,-.023),at(-2.11,1.714,-.023)])
 }
 flush('barriers');
 const c=document.createElement('canvas');c.width=1024;c.height=256;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#122331';ctx.fillRect(0,0,1024,256);
 ctx.fillStyle='#c1fc5c';
 for(let i=-1;i<4;i++){
  let x=i*53;ctx.beginPath();ctx.moveTo(x,256);ctx.lineTo(x+95,0);ctx.lineTo(x+128,0);ctx.lineTo(x+33,256);ctx.fill()
 }
 ctx.fillStyle='#faf8ea';ctx.font='italic 900 140px Arial';ctx.fillText('MISTBAY',297,151);
 ctx.fillStyle='#c1fc5c';ctx.font='bold 39px Arial';ctx.fillText('C O A S T A L   /   C I R C U I T    0 7',297,216);
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
 for(const p of panels)quad(...p,0xffffff);
 flush('circuit signage',map);
 return root
}};
})();
