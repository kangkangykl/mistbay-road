/* MISTBAY TOUR | Garage progression, fully offline.
 * Only the official finish callback feeds record(). Times are integer ms.
 * v2 PBs are read from their original keys, never modified or uploaded.
 */
(function(G){
'use strict';
const KEY='mistbay.unlock.supercars.v1';
const BASE=Object.freeze(['r6','ev','rs','c2','gt9','t4']);
const MAPS=Object.freeze(['bay','coast','ridge','campus']);
const LEVELS=Object.freeze(['club','sport','pro']);
const FULL=(1<<MAPS.length)-1;
// The pinned lengths are the actual tracks from the PB build, not the
// rounded lengths shown in the garage. Last two columns are approved in
// unlock-approved.json; never consult the mutable online leaderboard.
const TRACKS=Object.freeze([
 Object.freeze({L:3325.790953565447,k:3326,N:832,gt9:95000,mcl:94000}),
 Object.freeze({L:5722.3497471340215,k:5722,N:1431,gt9:114000,mcl:113000}),
 Object.freeze({L:4962.502410471087,k:4963,N:1241,gt9:139000,mcl:138000}),
 Object.freeze({L:3830.015066142432,k:3830,N:958,gt9:95000,mcl:94000})
]);
const MAX_MS=1e10, COACHES=Object.freeze(['mcl','rev']);
const validMs=n=>Number.isSafeInteger(n)&&n>0&&n<MAX_MS;
const empty=()=>MAPS.map(()=>null);
const unlocked=(xs,key)=>xs.every((ms,i)=>ms!==null&&ms<=TRACKS[i][key]);
const count=xs=>xs.filter(Boolean).length;
const isLap=n=>n===1||n===2||n===3;
const validObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const parse=raw=>{try{return typeof raw==='string'?JSON.parse(raw):null}catch(_){return null}};
function historicalMs(raw,track,laps){
 const b=parse(raw),t=b?.time;
 // Same timing floor, sector/sample dimensions and strict ordering as
 // race.js read(). Also require the finish samples to match the exact
 // gate time stored by finish(t). One 120 Hz tick of interpolation
 // tolerance covers the engine's different sub-epsilon crossing guards.
 if(!validObj(b)||!Number.isFinite(t)||t<=track.L*laps/85||t>=1e7||
    !Array.isArray(b.sectors)||b.sectors.length!==4*laps||
    !Array.isArray(b.pace)||b.pace.length!==track.N*laps+1)return null;
 if(b.sectors.some((a,i)=>!Number.isFinite(a)||a<=(i?b.sectors[i-1]:0)||a>t)||
    b.sectors[b.sectors.length-1]!==t)return null;
 if(b.pace.some((a,i)=>!Number.isSafeInteger(a)||(i?a<=b.pace[i-1]:a!==0)))return null;
 const ms=Math.round(t*1000);
 return validMs(ms)&&Math.abs(b.pace[b.pace.length-1]-ms)<=9?ms:null;
}
function create(storage){
 if(arguments.length===0)try{storage=G.localStorage}catch(_){storage=null}
 let storageAvailable=!!storage, mask=0, mclMigrateDone=false;
 const best={gt9:empty(),mcl:empty()};
 function read(key){
  try{
   if(!storage)return null;
   const raw=storage.getItem(key);
   return raw==null?null:raw;
  }catch(_){storageAvailable=false;return null}
 }
 function setBest(key,i,ms){
  if(!validMs(ms))return false;
  const prev=best[key][i];
  if(prev===null||ms<prev){best[key][i]=ms;return true}
  return false;
 }
 function merge(){
  const p=parse(read(KEY));
  if(!validObj(p)||p.v!==1)return;
  if(Number.isInteger(p.mask)&&p.mask>=0&&p.mask<=FULL)mask|=p.mask;
  for(const name of ['gt9','mcl']){
   if(Array.isArray(p[name])&&p[name].length===MAPS.length)
      for(let i=0;i<MAPS.length;i++)setBest(name,i,p[name][i]);
  }
 }
 function save(){
  if(!storage){storageAvailable=false;return}
  try{
   storage.setItem(KEY,JSON.stringify({v:1,mask,gt9:best.gt9,mcl:best.mcl}));
   storageAvailable=true;
  }catch(_){storageAvailable=false}
 }
 function oldTime(i,model,laps,mode,level){
  const t=TRACKS[i], key=['mistbay.tour.v2',MAPS[i],t.k,mode,model,laps,mode==='race'?level:'solo'].join('.');
  return historicalMs(read(key),t,laps);
 }
 function marksFromPriorMcl(){
  if(mclMigrateDone||mask!==FULL)return false;
  mclMigrateDone=true;
  let changed=false;
  for(let i=0;i<MAPS.length;i++){
   const ms=oldTime(i,'mcl',1,'time');
   if(setBest('mcl',i,ms))changed=true;
  }
  return changed;
 }
 function migrateLegacy(){
  let changed=false;
  for(let i=0;i<MAPS.length;i++){
   const gt=oldTime(i,'gt9',1,'time');
   if(setBest('gt9',i,gt))changed=true;
   const bit=1<<i;
   if(mask&bit)continue;
   if(gt!==null){mask|=bit;changed=true;continue}
   // No global storage enumeration. Only known route/geometry/model/lap/
   // difficulty keys; stop looking for a witness after this route is done.
   search: for(const model of BASE)for(let laps=1;laps<=3;laps++){
    if((model!=='gt9'||laps!==1)&&oldTime(i,model,laps,'time')!==null){
     mask|=bit;changed=true;break search;
    }
    for(const level of LEVELS)if(oldTime(i,model,laps,'race',level)!==null){
     mask|=bit;changed=true;break search;
    }
   }
  }
  if(marksFromPriorMcl())changed=true;
  if(changed)save();
 }
 function earned(model){
  if(model==='mcl')return mask===FULL;
  if(model==='rev')return mask===FULL&&unlocked(best.gt9,'gt9')&&unlocked(best.mcl,'mcl');
  return BASE.includes(model);
 }
 function status(){
  merge();
  const m=MAPS.map((route,i)=>({route,done:!!(mask&(1<<i))}));
  const r=MAPS.map((route,i)=>{
   const mk=key=>({targetMs:TRACKS[i][key],bestMs:best[key][i],
                  done:best[key][i]!==null&&best[key][i]<=TRACKS[i][key]});
   return {route,gt9:mk('gt9'),mcl:mk('mcl')};
  });
  return {mcl:{unlocked:earned('mcl'),done:count(m.map(row=>row.done)),total:4,maps:m},
          rev:{unlocked:earned('rev'),done:count(r.flatMap(row=>[row.gt9.done,row.mcl.done])),total:8,maps:r},
          storageAvailable};
 }
 function isUnlocked(model){merge();return earned(model)}
 function record(entry){
  const result=(accepted,changed,newlyUnlocked)=>({accepted,changed,newlyUnlocked,storageAvailable});
  if(!validObj(entry)||entry.completed!==true||entry.official!==true)return result(false,false,[]);
  const {route,model,mode,laps,ms}=entry,i=MAPS.indexOf(route);
  if(i<0||(mode!=='race'&&mode!=='time')||!isLap(laps)||!validMs(ms))return result(false,false,[]);
  merge();
  if(!earned(model))return result(false,false,[]);
  const before=COACHES.map(earned);
  let changed=false;
  if(BASE.includes(model)&&!(mask&(1<<i))){mask|=1<<i;changed=true}
  if(laps===1&&mode==='time'&&(model==='gt9'||model==='mcl')&&setBest(model,i,ms))changed=true;
  if(marksFromPriorMcl())changed=true;
  if(changed)save();
  return result(true,changed,COACHES.filter((m,j)=>!before[j]&&earned(m)));
 }
 merge();migrateLegacy();
 return Object.freeze({record,status,isUnlocked});
}
G.WBUnlock=Object.freeze({create,key:KEY});
})(typeof window==='undefined'?globalThis:window);
