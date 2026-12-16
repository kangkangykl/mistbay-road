/* MISTBAY • garage / licence card. Read-only projection of WBUnlock.status().
   Keep route/model data attributes exclusive to WBTour's actual buttons. */
(function (root) {
 'use strict';
 const routes={bay:'环湖公路',coast:'海风快速路',ridge:'山城梯田',campus:'南信大'};
 const short={bay:'环湖',coast:'海风',ridge:'山城',campus:'南信大'};
 const models={mcl:'迈凯伦 765LT', rev:'大牛 Revuelto'};
 function el(tag,cls,label){
   const n=document.createElement(tag);
   if(cls)n.className=cls;
   if(label!=null)n.textContent=label;
   return n
 }
 function clock(ms){
   const s=Math.floor(ms/1000);
   return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
 }
 function mark(td,done){
   const i=el('i','ul-mark');
   i.setAttribute('aria-hidden','true');
   td.classList.toggle('ul-done',done);
   td.append(i)
 }
 function render({status,model,route}={}){
   const host=document.getElementById('unlockPanel');
   if(!host)return;
   const rev=model==='rev',entry=(rev||model==='mcl')&&status?.[model];
   const show=!!entry&&!entry.unlocked;
   for(const id of ['rev','mcl']){
     const button=document.querySelector('#garage [data-model="'+id+'"]');
     if(!button)continue;
     if(show&&id===model)button.setAttribute('aria-describedby','unlockSummary');
     else if(button.getAttribute('aria-describedby')==='unlockSummary')button.removeAttribute('aria-describedby')
   }
   host.hidden=!show;
   if(!show){host.replaceChildren();return}
   const name=models[model],remaining=[],spoken=[];
   const cap=el('div','ul-cap');
   cap.append(el('strong','ul-model','解锁 '+name),el('span','ul-count',entry.done+' / '+entry.total));
   const rule=el('div','ul-rule',rev?'计时挑战 1 圈 · 不超过下表时间':'四图各完赛一次 · 计时或竞速');
   const table=el('table','ul-table'),head=table.createTHead().insertRow(),body=table.createTBody();
   table.setAttribute('aria-label',name+'永久解锁条件');
   for(const label of (rev?['赛道','911 · GT9','765LT']:['赛道','正式完赛'])){
     const th=el('th','',label);th.scope='col';head.append(th)
   }
   for(const row of entry.maps){
     const tr=body.insertRow(),here=row.route===route;
     const routeName=routes[row.route],label=el('th','',routeName);label.scope='row';tr.append(label);
     if(here){tr.className='ul-here';tr.setAttribute('aria-current','true')}
     if(rev){
       if(!row.gt9.done||!row.mcl.done)remaining.push(short[row.route]);
       for(const id of ['gt9','mcl']){
         const markInfo=row[id],td=tr.insertCell(),time=clock(markInfo.targetMs);
         const text=(id==='gt9'?'911':'迈凯伦')+' '+markInfo.targetMs/1000+' 秒以内，'+(markInfo.done?'已达成':'待达成');
         td.setAttribute('aria-label',text);td.title=routeName+' · '+text;
         if(here)spoken.push(text);
         mark(td,markInfo.done);td.append(el('span','ul-time',time))
       }
     }else{
       if(!row.done)remaining.push(short[row.route]);
       const td=tr.insertCell(),txt=row.done?'已完赛':'待完赛';
       mark(td,row.done);td.append(el('span','',txt));
       if(here)spoken.push(txt)
     }
   }
   const note=el('div','ul-note');
   note.append(el('span','',remaining.length?'待完成':'已达成'),el('b','',remaining.join(' · ')||'四图全部完成'));
   const sr=el('span','ul-sr',rule.textContent+'。当前地图：'+routes[route]+'，'+spoken.join('；')+'。全部达成后永久解锁。');
   sr.id='unlockSummary';
   host.setAttribute('aria-label',name+' · 解锁进度');
   host.replaceChildren(cap,rule,table,note,sr);
   if(status.storageAvailable===false)host.append(el('div','ul-alert','本地存储不可用，进度仅本次有效。'))
 }
 root.WBUnlockUI=Object.freeze({render});
})(window);
