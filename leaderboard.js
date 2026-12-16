(()=>{'use strict';
const API_ORIGIN='https://mistbay-leaderboard.virocky616.workers.dev';
const VERSION='community-v1';
const routes={bay:'环湖公路',coast:'海风快速路',ridge:'山城梯田',campus:'南信大'};
const models={r6:'汐锋 R6',ev:'霆岳 E3',rs:'岚隼 S',c2:'鸣砂 C2',gt9:'霜隼 GT9',t4:'曜巡 T4',mcl:'迈凯伦 765LT',rev:'兰博基尼 Revuelto'};
const laps={'1':'1 圈','2':'2 圈','3':'3 圈'};
const by=id=>document.getElementById(id), tables={route:routes,model:models,laps}, controls=Object.keys(tables);
const networkHint='请检查网络；如需使用「魔法」，请确认代理配置正确后再试。';
const fmt=n=>String(Math.floor(n/60000)).padStart(2,'0')+':'+String(Math.floor(n/1000)%60).padStart(2,'0')+'.'+String(n%1000).padStart(3,'0');
const valid=(k,v)=>Object.prototype.hasOwnProperty.call(tables[k],v);
for(const k of controls)for(const [value, label] of Object.entries(tables[k]))by(k).add(new Option(label,value));
const query=new URLSearchParams(location.search);
for(const k of controls){const v=query.get(k);by(k).value=valid(k,v)?v:{route:'campus',model:'gt9',laps:'1'}[k]}
let flight=0,pending=null,cachedId='';
const found=new URLSearchParams(location.hash.slice(1)), millis=found.get('timeMs');
if(millis&&/^[0-9]{1,8}$/.test(millis)&&Number(millis)>0&&controls.every(k=>valid(k,found.get(k)))){
 pending={...Object.fromEntries(controls.map(k=>[k,found.get(k)])),timeMs:Number(millis)};
 pending.laps=Number(pending.laps);
 for(const k of controls)by(k).value=String(pending[k]);
 by('publish').hidden=false;
 by('summary').textContent=[routes[pending.route],models[pending.model],laps[pending.laps],fmt(pending.timeMs)].join(' · ');
}
const status=by('board-status'), rows=by('scores'), form=by('publish'), submitStatus=by('submit-status');
const current=()=>Object.fromEntries(controls.map(k=>[k,by(k).value]));
const endpoint=()=>API_ORIGIN.startsWith('https://')||API_ORIGIN.startsWith('http://127.0.0.1:')?API_ORIGIN.replace(/\/$/,'')+'/v1/scores':null;
async function load(){
 const request=++flight;rows.replaceChildren();status.textContent='正在读取成绩…';
 if(!endpoint()){status.textContent='社区榜尚未连接。';return}
 try{
  const u=endpoint()+'?'+new URLSearchParams(current());
  const res=await fetch(u,{credentials:'omit',signal:AbortSignal.timeout(9000),cache:'no-store'});
  if(!res.ok)throw new Error('load');const data=await res.json();if(request!==flight)return;
  if(!Array.isArray(data.scores))throw new Error('format');
  let count=0;
  for(const s of data.scores.slice(0,50)){
   if(typeof s?.nickname!=='string'||!Number.isSafeInteger(s.timeMs)||s.timeMs<=0)continue;
   const row=rows.insertRow();for(const t of [String(++count),s.nickname,fmt(s.timeMs)])row.insertCell().textContent=t;
  }
  status.textContent=count?'':'这里还没有成绩，等你来跑第一圈。';
 }catch{if(request===flight)status.textContent='排行榜暂时无法连接。'+networkHint}
}
for(const k of controls)by(k).addEventListener('change',load);
function playerId(){
 if(cachedId)return cachedId;
 try{cachedId=localStorage.getItem('mistbay.community.player.v1')||''}catch{}
 if(!/^[0-9a-f-]{36}$/.test(cachedId))cachedId=crypto.randomUUID();
 try{localStorage.setItem('mistbay.community.player.v1',cachedId)}catch{}
 return cachedId;
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(!pending)return;
 const nickname=by('nickname').value.trim();if(!nickname){submitStatus.textContent='请输入昵称。';return}
 if(!endpoint()){submitStatus.textContent='社区榜尚未连接，成绩未上传。';return}
 const button=form.querySelector('button');button.disabled=true;submitStatus.textContent='正在上传…';
 try{
  const res=await fetch(endpoint(),{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(12000),body:JSON.stringify({...pending,nickname,playerId:playerId(),gameVersion:VERSION})});
  if(res.status===429){submitStatus.textContent='提交太频繁，请稍后再试。';return}
  if(res.status>=400&&res.status<500){submitStatus.textContent='成绩未上传，请检查昵称后再试。本地成绩不受影响。';return}
  if(!res.ok)throw new Error('server');
  if(!(await res.json()).ok){submitStatus.textContent='成绩未上传，请检查昵称后再试。本地成绩不受影响。';return}
  for(const k of controls)by(k).value=String(pending[k]);pending=null;
  history.replaceState(null,'',location.pathname+'?'+new URLSearchParams(current()));form.hidden=true;
  await load();status.textContent='上传成功。'+(status.textContent?' '+status.textContent:'');
 }catch{submitStatus.textContent='上传未确认。'+networkHint+'本地成绩不受影响。'}finally{button.disabled=false}
});
load();
})();