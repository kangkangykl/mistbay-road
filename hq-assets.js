/* MISTBAY | Local material library. No network, import(), worker, or global renderer hooks.
 * Place this script beside hq-road.js and hq-stone.js. The classic script loader
 * handles zipped/offline file: pages whose neighboring images cannot be uploaded
 * to WebGL using cross-file fetch. Texture objects are owned by the current course.
 */
(function installLocalMaterials(g){
 'use strict';
 if(g.WBFlagshipAssets)return;
 const root=new URL('.',document.currentScript?.src||document.baseURI);
 const spec=Object.freeze({
  road:{normalMap:[1024,4096],roughnessMap:[512,2048]},
  stone:{map:[1024,1024],normalMap:[1024,1024],roughnessMap:[512,512]}
 });
 const palette=Object.freeze({map:'#c8c8c5',normalMap:'#8080ff',roughnessMap:'#adadad'});
 const packs=new Map(), pending=new Map(), uploads=new Set();
 let live=0,ready=0,fallbacks=0,disposed=0;
 function register(k,value){
  if(!Object.prototype.hasOwnProperty.call(spec,k)||!value||packs.has(k))return;
  if(Object.keys(spec[k]).every(n=>typeof value[n]==='string'&&value[n].length>64))packs.set(k,value);
 }
 function getPack(k){
  if(packs.has(k))return Promise.resolve(packs.get(k));
  if(pending.has(k))return pending.get(k);
  const job=new Promise(resolve=>{
   const s=document.createElement('script');
   let timer;
   function done(){
    clearTimeout(timer);s.onload=s.onerror=null;s.remove();
    pending.delete(k);resolve(packs.get(k)||null);
   }
   s.async=true;s.onload=s.onerror=done;timer=setTimeout(done,12000);
   s.src=new URL('hq-'+k+'.js',root).href;
   (document.head||document.documentElement).appendChild(s);
  });
  pending.set(k,job);
  return job;
 }
 function skin(T,k,n){
  const [w,h]=spec[k][n];
  // r149 allocates immutable WebGL2 storage on a texture's first GPU upload.
  // A 1x1 placeholder later growing to 4K would overflow texSubImage2D.
  const one=document.createElement('canvas');one.width=w;one.height=h;
  const c=one.getContext('2d');c.fillStyle=palette[n];c.fillRect(0,0,w,h);
  const t=new T.Texture(one);t.name='mistbay.'+k+'.'+n;
  t.encoding=n==='map'?T.sRGBEncoding:T.LinearEncoding;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=n==='normalMap'?4:2;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  t.userData.wbAssetState='loading';t.needsUpdate=true;
  let alive=true,src=null,finish;
  ++live;
  const promise=new Promise(resolve=>{finish=resolve});
  uploads.add(promise);promise.then(()=>uploads.delete(promise));
  function fail(){
   if(!alive)return;
   if(src)src.onload=src.onerror=null;
   src=null;t.userData.wbAssetState='fallback';++fallbacks;finish(false);
  }
  function onDispose(){
   if(!alive)return;
   alive=false;--live;++disposed;
   if(src)src.onload=src.onerror=null;
   src=null;one.width=one.height=1;t.image=one;t.userData.wbAssetState='disposed';
   t.removeEventListener('dispose',onDispose);finish(false);
  }
  t.addEventListener('dispose',onDispose);
  getPack(k).then(data=>{
   if(!alive)return;
   if(!data){fail();return}
   src=new Image();src.decoding='async';src.onerror=fail;
   const decodeDone=()=>{
    if(!alive)return;
    if(src.naturalWidth!==w||src.naturalHeight!==h){fail();return}
    src.onload=src.onerror=null;
    t.image=src;src=null;one.width=one.height=1;t.needsUpdate=true;t.userData.wbAssetState='ready';++ready;
    finish(true);
   };
   if(src.decode){src.onerror=null;src.src='data:image/png;base64,'+data[n];src.decode().then(decodeDone,e=>{if(alive)fail()});}
   else{src.onload=decodeDone;src.src='data:image/png;base64,'+data[n]}
  }).catch(fail);
  return [t,promise];
 }
 function material(T,k){
  if(!T||!T.Texture||typeof Image==='undefined')return null;
  const m={},jobs=[];
  try{
   for(const n of Object.keys(spec[k])){
    const [t,job]=skin(T,k,n);m[n]=t;jobs.push(job)
   }
   Object.defineProperty(m,'ready',{value:Promise.all(jobs).then(a=>a.every(Boolean))});
   return m;
  }catch(e){for(const t of Object.values(m))t.dispose();return null}
 }
 g.WBFlagshipAssets=Object.freeze({
  preload:(id,modern)=>{if(modern)getPack('road');if(id==='ridge'||id==='campus')getPack('stone')},
  settled:()=>Promise.all([...uploads]),
  road:T=>material(T,'road'),
  stone:T=>material(T,'stone'),
  _register:register,
  stats:()=>({live,ready,fallbacks,disposed,residentPacks:Array.from(packs.keys()).sort()})
 });
})(window);

