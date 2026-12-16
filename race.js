/* 雾湾公路 | Timed sectors, traffic and navigation. Distances m, times s. */
(function(root) {
'use strict';
const {abs,min,max,sqrt,sin,cos,PI,round,floor,ceil,hypot}=Math, TAU=PI*2;
const clamp=(x,a,b)=>min(b,max(a,x)), wrap=(s,L)=>s-L*floor(s/L),
      delta=(d,L)=>wrap(d+L*.5,L)-L*.5, angle=a=>delta(a,TAU),
      pad=i=>String(i).padStart(2,'0'), stamp=t=>{
        let h=round(max(0,t)*1000);return pad(floor(h/60000))+':'+pad(floor(h/1000)%60)+'.'+String(h%1000).padStart(3,'0');
      };
const color=['#5197ff','#f07bdd','#d2dee7'];
const routes={bay:['环湖公路','07'],coast:['海风快速路','08'],ridge:['山城梯田','09'],campus:['南信大','10']};
const levels={
  club: {label:'轻松',top:31,grip:5.2,accel:4.55,brake:4.65,margin:11,miss:.39,depth:.215,line:.51},
  sport:{label:'标准',top:40,grip:7.65,accel:5.52,brake:6.38,margin:6,miss:.24,depth:.161,line:.76},
  pro:  {label:'竞速',top:52,grip:10.35,accel:6.37,brake:8.29,margin:3,miss:.13,depth:.098,line:.94}
};
function read(key,L,laps,samples) {
  try {
    const b=JSON.parse(root.localStorage.getItem(key));
    if(b && b.time>L*laps/85 && b.time<1e7 && Array.isArray(b.sectors) && b.sectors.length===4*laps &&
       Array.isArray(b.pace)&&b.pace.length===samples+1&&b.pace.every((t,i)=>Number.isFinite(t)&&(i===0?t===0:t>b.pace[i-1]))&&
       b.sectors.every((t,i)=>Number.isFinite(t)&&t>(b.sectors[i-1]||0)&&t<=b.time)) return b;
  } catch(_) {}
  return null;
}
function create(ctx){
  const {track,player:p,rivals:cars,drive}=ctx,L=track.length, N=ceil(L/4), grid=L/N;
  const road=Array.from({length:N},(_,i)=>track.at(i*grid));
  const gates=Array.from({length:12},(_,i)=>L*(i+1)*.25), bends=[];
  for(let i=0;i<N;i++){
    const q=road[i], k=abs(q.curve);
    if(k>.0042 && k>=abs(road[wrap(i-1,N)].curve) && k>abs(road[wrap(i+1,N)].curve))
      bends.push({s:i*grid,sign:Math.sign(q.curve),speed:round(3.6*sqrt(7.5/k)/5)*5});
  }
  const bots=cars.map((car,i)=>({car,i}));
  // Drivers plan their own route once per event. No standings, elapsed player time
  // or target finish time are passed in; the player only matters as nearby traffic.
  function itinerary(b,skill,laps){
    const i=b.i,ev=b.car.model==='ev',rs=b.car.model==='rs', count=N*laps;
    const grip=skill.grip*[1,.925,.818][i]*(rs?1.03:ev?.965:1);
    const top=skill.top*[1,.955,.883][i], brake=skill.brake*[1,.952,.898][i];
    const speeds=new Float32Array(count),line=new Float32Array(count),miss=new Float32Array(count);
    b.profile=drive.profiles[b.car.model]||drive.profiles.r6;
    b.accel=min(b.profile.maxDrive,skill.accel*[1,.965,.905][i]*(ev?1.15:rs?.953:1));
    b.margin=skill.margin+[0,1.2,2.7][i];b.braking=brake;
    let seed=(round(L*17)+i*953+37417)>>>0;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    // A late turn-in costs exit speed and runs the driver wide. Different corners
    // and laps are affected, but a restart with the same settings is reproducible.
    for(let lap=0;lap<laps;lap++)for(const bend of bends){
      if(random()>skill.miss+.022*i)continue;
      const k=round(bend.s/grid)+lap*N,strength=.63+.37*random();
      for(let w=-10;w<=19;w++){
        const at=wrap(k+w,count);
        miss[at]=max(miss[at],strength*(.5+.5*cos(PI*(w-4.5)/14.5)));
      }
    }
    for(let k=0;k<count;k++){
      const j=k%N,q=road[j],soon=road[(j+9+i)%N],a=abs(q.curve);
      const limit=sqrt(grip/max(.0001,a));
      const hesitation=1-skill.depth*miss[k];
      speeds[k]=min(top,limit)*hesitation*clamp(1-.29*q.pitch,.955,1.03);
      const sweep=clamp(-q.curve*295+soon.curve*94,-3.5,3.5);
      const error=miss[k]*Math.sign(q.curve)*skill.depth*9.2;
      line[k]=sweep*skill.line+error+.28*sin(q.s*.017+i*2.63)+(.5-i)*.31;
    }
    // Each sample must be reachable from its predecessor under bounded braking.
    for(let k=count*2-1;k>=0;k--){
      const j=k%count,v=speeds[(j+1)%count];speeds[j]=min(speeds[j],sqrt(v*v+2*brake*grid));
    }
    b.speeds=speeds;b.line=line;
  }
  const state={mode:'race',sector:0,pos:0,rank:4,t:0,total:0,wrong:0,best:null,
    laps:1,end:L,lapStart:0,lapTimes:[],notice:'',until:0,ended:false};
  let key,prevX,prevZ,prevS,safe,splits,pace;
  const flags=checkpoints(ctx, gates.slice(0,3));
  const hud=dashboard(ctx,state,bots,road,bends,gates);
  function snap(){
    prevS=p.s;prevX=p.x;prevZ=p.z;
  }
  function notify(msg,duration=1.7){state.notice=msg;state.until=state.t+duration;}
  function signal(type){if(ctx.sound && ctx.sound.event)ctx.sound.event(type);}
  function start(mode,entry){
    const race=mode==='race',handover=mode==='free'&&Number.isFinite(entry?.s)&&Number.isFinite(entry?.d),pos=race?-9:handover?wrap(entry.s,L):-2;
    Object.assign(state,{mode,sector:0,rank:race?4:1,pos,t:0,total:0,wrong:0,until:0,ended:false});
    const level=levels[ctx.level]?ctx.level:'sport', route=routes[ctx.route]?ctx.route:'bay';
    const model=ctx.model||p.model||'r6',laps=mode==='free'?1:clamp(floor(+ctx.laps)||1,1,3);
    Object.assign(state,{laps,end:L*laps,level,route,model,lapStart:0,lapTimes:[]});
    // Intentionally disjoint from v1, other modes, cars, lengths and difficulty settings.
    key=['mistbay.tour.v2',route,round(L),mode,model,laps,race?level:'solo'].join('.');
    state.best=mode==='free'?null:read(key,L,laps,N*laps);
    splits=[];pace=[0]; safe=pos;
    drive.reset(p,pos,race?1.65:handover?clamp(entry.d,-4.2,4.2):0);snap();
    for(const b of bots) {
      b.pos=b.i<2?-1.6:-9; b.side=b.i===1?1:-1;b.shift=0;b.cross=Infinity;b.cool=0;
      drive.reset(b.car,b.pos,b.i===1?3.05:2.35*b.side);b.open=0;
      if(race)itinerary(b,levels[level],laps);
    }
    if(flags)flags.visible=mode!=='free';
    hud.reset();
  }
  // Solve passing choices before movement to avoid order-dependent lane changes.
  function plan(b,dt) {
    const c=b.car,q=track.at(c.s), n=b.speeds.length;
    const i=wrap((b.pos+b.margin)/grid,n),j=floor(i);
    let v=b.speeds[j]+(b.speeds[(j+1)%n]-b.speeds[j])*(i-j);
    if(b.cross!==Infinity)v=min(v,24);
    const nearby=[p];for(const o of bots)if(b!==o)nearby.push(o.car);
    b.cool=max(0,b.cool-dt);
    let desired=b.side*2.32,blocker=null, range=52;
    for(const other of nearby){
      const gap=delta(other.s-c.s,L);
      if(gap>0 && gap<range && abs(other.d-desired)<2.54){
        blocker=other;range=gap;
      }
    }
    if(blocker && b.cool<=0 && c.speed>blocker.speed+.8 && range<min(49,17+(c.speed-blocker.speed)*1.85)){
      const lane=-desired;
      if(!nearby.some(o=>{
        const g=delta(o.s-c.s,L);
        return g> -max(8,5+o.speed-c.speed) && g<min(28,range+8) && abs(o.d-lane)<2.8;
      })) {b.side=-b.side;desired=lane;b.cool=2.5;}
    }
    const clear=nearby.every(o=>abs(delta(o.s-c.s,L))>max(31,c.speed*1.15));
    b.open=clamp(b.open+(clear?.8:-1.55)*dt,0,1);
    const k=wrap(b.pos/grid,n),m=floor(k);
    const racing=b.line[m]+(b.line[(m+1)%n]-b.line[m])*(k-m);
    const lane=desired+clamp(-q.curve*39,-.69,.69)+.10*sin(c.s*.021+b.i*2.6);
    desired=lane+(racing-lane)*b.open;
    b.hazard=false;
    for(const other of nearby) {
      const gap=delta(other.s-c.s,L), lat=c.d-other.d;
      if(other===p && gap>0 && gap<58){
        const lateral=p.vx*cos(q.yaw)-p.vz*sin(q.yaw);
        const closing=c.speed-p.speed, eta=clamp((gap-4.4)/max(2,closing),.1,.55);
        const across=lat+eta*(b.shift-lateral);
        if(min(abs(lat),abs(across))<2.34 && (p.brake>.12||closing>1) &&
           gap<6.5+.28*c.speed+max(0,closing)*.65+max(0,closing)**2/17){
          b.hazard=true;
          v=min(v,max(0,p.speed+(gap-6)*.53-3*p.brake));
          if(abs(lat)<1.6 && gap>6 && abs(p.d)>1.6){
            const lane=p.d-Math.sign(p.d)*3.4;
            if(!nearby.some(o=>o!==p&&abs(delta(o.s-c.s,L))<10&&abs(o.d-lane)<2.65))desired=lane;
          }
        }
      }
      // Stagger the grid and leave the launch lane open for the quicker EV.
      const opening=other===p && b.i===1 && state.t<2.3;
      if(abs(gap)<(opening?8.2:7) && abs(lat)<3.3){
        const sign=abs(lat)>.14?Math.sign(lat):(other.d>=0?-1:1);
        if(sign*(desired-other.d)<2.9)desired=other.d+sign*2.9;
      }
      if(gap>0 && gap<50 && abs(lat)<2.35) {
        const ahead=max(0,other.speed);
        const cap=sqrt(max(0,ahead*ahead+14*(gap-5.7)));
        v=min(v,cap, max(0,ahead+(gap-6.4)*1.06));
      }
    }
    // A stationary obstacle may also need passing after coming to a complete stop.
    if(blocker && range<12 && c.speed<1 && blocker.speed<1 && b.cool<=0 &&
      !nearby.some(o=>abs(delta(o.s-c.s,L))<9 && abs(o.d+b.side*2.32)<2.5)){
      b.side=-b.side;desired=b.side*2.32;b.cool=2;
    }
    const edge=b.hazard?5.12:4.36;
    b.goal=clamp(desired,-edge,edge);b.want=v;
  }
  function move(b,dt) {
    let c=b.car, old=c.speed, yaw=c.yaw;
    const grade=track.at(c.s).pitch;
    const model=b.profile,taper=clamp((old-38)/22,0,1);
    const available=model.powerLimit-(model.electric?35*taper*taper*(3-2*taper):0);
    const motor=min(b.accel,available/max(1,old));
    const thrust=motor-.18-model.linearDrag*old-model.airDrag*old*old-9.81*grade;
    let accel=clamp((b.want-old)*(b.hazard?8:3),-min(model.brake,b.hazard?13:b.braking+2.8),thrust);
    let speed=clamp(old+accel*dt,0,model.maxSpeed);
    const lateral=clamp((b.goal-c.d)*2.45,-3.2,3.2);
    b.shift=clamp(b.shift+clamp(lateral-b.shift,-6*dt,6*dt),-speed*.28,speed*.28);
    const oldD=c.d;
    c.d+=b.shift*dt;
    const along=sqrt(max(0,speed*speed-b.shift*b.shift));
    let ds=along*dt/clamp(1+c.d*track.at(c.s).curve,.86,1.14);
    // Swept bumper and door constraints. Integrate only the unused part of
    // this step up to contact. Do not advance the player's arc or add speed.
    const gap=delta(p.s-c.s,L);
    if(abs(gap)<6.25){
      const car=drive.profiles[p.model]||drive.profiles.r6;
      const len=(car.contactLength+model.contactLength)*.5+.14;
      const axis=track.at(p.s).yaw;
      const corner=.48*(car.contactLength*abs(sin(p.yaw-axis))+model.contactLength*abs(sin(yaw-axis)));
      const width=(car.contactWidth+model.contactWidth)*.5+.06+min(.85,corner);
      if(abs(gap-ds)<len && abs(c.d-p.d)<width){
        const prior=delta(prevS-c.s,L);
        if(gap>=len-.002 && prior>=len-.002) {
          ds=clamp(gap-len,0,ds);
          speed=min(speed,max(0,p.speed));accel=-model.brake;
        }else if(abs(prior)<len+.01||abs(oldD-p.d)>width-.18){
          const sign=oldD>=p.d?1:-1;
          const to=p.d+sign*width;
          c.d=clamp(to,max(-5.54,oldD-4.6*dt),min(5.54,oldD+4.6*dt));
          b.shift=clamp(b.shift,sign>0?0:-3.2,sign>0?3.2:0);
          const push=clamp(c.d-sign*width-p.d,-14*dt,14*dt);
          if(push*sign<0){
            const q=track.at(p.s);
            p.d+=push;p.x+=push*cos(q.yaw);p.z-=push*sin(q.yaw);
            p.offRoad=abs(p.d)>track.halfWidth;
            p.impact=max(p.impact,.16);
          }
        }
      }
    }
    b.pos+=ds;
    if(b.pos>=state.end && b.cross===Infinity)b.cross=state.t-(b.pos-state.end)*dt/max(ds,1e-7);
    const q=track.at(b.pos); c.s=q.s;
    c.x=q.x+c.d*cos(q.yaw); c.y=q.y; c.z=q.z-c.d*sin(q.yaw);
    c.yaw=yaw+angle(q.yaw-Math.atan2(b.shift,max(along,2))-yaw);
    c.pitch=q.pitch-.0032*accel;c.roll=clamp(q.curve*speed*speed*.004,-.055,.055);
    c.steer=clamp((c.yaw-yaw)/dt*2.6/max(speed,3),-.42,.42);
    c.speed=speed;c.brake=clamp(-accel*.19,0,1);c.throttle=clamp(accel*.24,0,1);
    c.gear=c.model==='ev'?1:clamp(floor(speed/10)+1,1,6);
    c.power=clamp(accel*speed/model.powerLimit,0,1);
    c.regen=model.electric?clamp(-accel*speed/130,0,1):0;
    c.rpm=clamp(1100+(c.model==='ev'?speed*100:speed*11600/(14+9*c.gear)),900,7500);
    c.vx=-sin(c.yaw)*speed;c.vz=-cos(c.yaw)*speed;
  }
  function restore(msg){
    if(state.ended)return;
    const s=state.mode==='free'?state.pos:safe;
    let d=0;
    if(state.mode==='race'){
      const open=[0,2.7,-2.7,4.5,-4.5].find(y=>!bots.some(b=>{
        let g=delta(b.car.s-s,L);return g<6&&g> -max(7,.52*b.car.speed)&&abs(b.car.d-y)<2.58;
      }));if(open!==undefined)d=open;
    }
    drive.reset(p,s,d);state.pos=s;state.wrong=0;snap();
    notify(msg,1.45);signal('recover');
  }
  function finish(t){
    state.ended=true; state.t=t;
    const race=state.mode==='race',rank=race?1+bots.filter(b=>b.cross<t).length:1;
    const old=state.best, better=!old||t<old.time;
    if(better) {
      state.best={time:t,sectors:splits,pace};
      try{root.localStorage.setItem(key,JSON.stringify(state.best));}catch(_){}
    }
    const record=old?(round(t*1000)===round(old.time*1000)?'追平最佳':
      (better?'快了 ':'慢了 ')+abs(t-old.time).toFixed(3)+' 秒'):'首次完赛';
    state.rank=rank;
    ctx.finish({title:race?['','率先冲线','第二名','第三名','第四名'][rank]:
      (old&&better?'刷新纪录':'计时完成'), rank,time:t,best:state.best.time,
      lapTimes:state.lapTimes.slice(),route:state.route,laps:state.laps,level:state.level,
       model:state.model,mode:state.mode,official:true,
      detail:(race?'第 '+rank+' / 4 名  ·  ':'')+(state.laps>1?state.laps+' 圈  ·  最快圈 '+stamp(min(...state.lapTimes))+'  ·  ':'')+
        '个人最佳 '+stamp(state.best.time)+'  ·  '+record});
  }
  function step(dt){
    if(ctx.phase!=='drive'||state.ended)return;
    state.t+=dt;
    const race=state.mode==='race', free=state.mode==='free';
    if(race){
      for(const b of bots)plan(b,dt);
      for(const b of bots)move(b,dt);
      if(drive.contact)for(const b of bots)if(abs(delta(b.car.s-p.s,L))<6.5)drive.contact(p,b.car,dt);
    }
    // Use signed arc length, not a gate's proximity. Crossing the start backwards
    // never credits distance, and a jump cannot skip an intervening sector.
    let ds=delta(p.s-prevS,L),moved=hypot(p.x-prevX,p.z-prevZ);
    if(!Number.isFinite(ds+moved+p.d) || abs(ds)>91*dt+.24 || moved>90*dt+.28 ||
       abs(ds)>moved*1.35+.08 || abs(p.d)>track.halfWidth+1.4) {
      restore('已回到有效路线');return;
    }
    snap();state.pos+=ds;state.total+=moved;
    if(free)return;
    const facing=cos(p.yaw-track.at(p.s).yaw);
    if(state.pos>safe && facing>.42 && abs(p.d)<=track.halfWidth+.75)safe=state.pos;
    state.wrong=clamp(state.wrong+((ds< -2.5*dt||facing<-.4)?dt:-2*dt),0,1.6);
    if(race)state.rank=1+bots.filter(b=>b.pos>state.pos+.01 || (abs(b.pos-state.pos)<=.01&&b.i===2)).length;
    while(pace.length<=N*state.laps && state.pos>=pace.length*grid){
      pace.push(round(1000*(state.t-dt*(state.pos-pace.length*grid)/max(ds,.0001))));
    }
    if(ds>0 && state.pos>=gates[state.sector]){
      const t=state.t-(state.pos-gates[state.sector])/ds*dt;
      const prior=state.best&&state.best.sectors[state.sector];
      splits.push(t); state.sector++;safe=max(safe,state.pos);
      const point=state.sector%4;
      if(point===0){
        state.lapTimes.push(t-state.lapStart);state.lapStart=t;
        if(state.sector===4*state.laps){finish(t);return;}
      }
      signal('checkpoint');
      if(!point){
        const last=state.lapTimes[state.lapTimes.length-1];
        notify('上圈 '+stamp(last)+'   ·   '+(state.sector/4+1===state.laps?'最后一圈':'第 '+(state.sector/4+1)+' 圈'),2.5);
      }else notify('计时点 '+pad(point)+'  ·  '+stamp(t)+(prior?'   '+(t<prior?'−':'+')+abs(t-prior).toFixed(3)+' s':''),2.2);
    }
  }
  function dispose(){
    if(!flags||!flags.parent)return;
    const material=flags.children[0].material;
    flags.parent.remove(flags);flags.children.forEach(mesh=>mesh.geometry.dispose());
    material.map.dispose();material.dispose();
  }
  return {start,step,render:()=>hud.draw(),recover:()=>restore('已回到赛道'),dispose};
}
// Four-metre fabric markers are ordinary depth-tested geometry, not screen graphics.
function checkpoints(ctx,distances){
  const T=root.THREE;
  if(!ctx.scene||!T||!root.document)return null;
  const group=new T.Group();group.name='Sector sails';
  const sheet=document.createElement('canvas');sheet.width=512;sheet.height=512;
  const g=sheet.getContext('2d');
  g.fillStyle='#172533';g.fillRect(0,0,512,512);
  for(let i=0;i<3;i++){
    g.save();g.translate(i*128,0);
    g.fillStyle='#c9fb76';g.fillRect(0,0,128,412);
    g.fillStyle='#172533';g.textAlign='center';g.font='900 87px Arial';g.fillText(pad(i+1),64,94);
    g.fillRect(14,116,100,4);
    g.save();g.translate(82,260);g.rotate(-PI/2);g.font='bold 47px Arial';g.fillText('SPLIT',0,0);g.restore();
    g.fillStyle='#c9fb76';g.fillRect(0,448,128,20);g.fillRect(0,477,128,6);
    g.restore();
  }
  const tex=new T.CanvasTexture(sheet);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
  distances.forEach((s,i)=>{
    let pos=[],uv=[],indices=[];
    function vertex(x,y,z,u,v){pos.push(x,y,z);uv.push(u,v);}
    function quad(a,b,c,d){indices.push(a,b,c,a,c,d);}
    for(const side of [-1,1]){
      const h=4.82, x=side*(ctx.track.halfWidth+1.12), r=.058;
      for(let k=0;k<6;k++){
        let n=pos.length/3;
        for(const y of [-.35,h+.04]){
          for(const a of [k*PI/3,(k+1)*PI/3])vertex(x+r*cos(a),y,r*sin(a),.9,.5);
        }
        quad(n,n+1,n+3,n+2);
      }
      for(let j=0;j<=9;j++){
        let u=j/9, z=.16*sin(u*PI*1.4);
        let n=pos.length/3;
        vertex(x+side*u*.94,.36+.23*u,z,(i+.012+.976*(side>0?u:1-u))/4,.008);
        vertex(x+side*u*.94,h-.11*u*u,z,(i+.012+.976*(side>0?u:1-u))/4,.994);
        if(j)quad(n-2,n-1,n+1,n);
      }
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geom.setIndex(indices);
    const mesh=new T.Mesh(geom,mat),q=ctx.track.at(s);
    mesh.rotation.y=q.yaw;mesh.position.set(q.x,q.y,q.z);
    group.add(mesh);
  });
  ctx.scene.add(group);
  return group;
}

// Orthographic inset: same coordinates as the 3-D track. The road is approximately
// up, but the white arrow has the vehicle's true yaw, including during a spin.
function navigation(canvas,ctx,state,bots,road,gates) {
  const {track,player:p}=ctx,L=track.length,N=road.length;
  const map=canvas.getContext('2d'),D=200;
  const pts=road.map(q=>[q.x,q.z]), scale=.49;
  const sights=ctx.route==='campus'?[[1336,378,'东门'],[1123,427,'气象楼'],[708,468,'风云'],[594,489,'图书馆'],
    [358,504,'天鹅湖'],[214,705,'西苑'],[695,302,'长望塔'],[1027,201,'东苑'],[1316,261,'体育馆']]:null;
  let terrain=null,mx=0,mz=0;
  if(track.isWater){
    const x0=floor(min(...road.map(q=>q.x)))-320,z0=floor(min(...road.map(q=>q.z)))-320;
    const x1=ceil(max(...road.map(q=>q.x)))+320,z1=ceil(max(...road.map(q=>q.z)))+320;
    terrain=document.createElement('canvas');mx=x0;mz=z0;
    terrain.width=ceil((x1-x0)/3);terrain.height=ceil((z1-z0)/3);
    const c=terrain.getContext('2d');c.fillStyle='#307094';
    for(let z=0;z<terrain.height;z++){
      let start=-1;for(let x=0;x<=terrain.width;x++){
        const water=x<terrain.width&&track.isWater(x0+x*3,z0+z*3);
        if(water&&start<0)start=x;
        if(!water&&start>=0){c.fillRect(start,z,x-start,1);start=-1;}
      }
    }
  }
  function polygon(points,fill,stroke,width){
    map.beginPath();map.moveTo(...points[0]);for(let i=1;i<points.length;i++)map.lineTo(...points[i]);
    map.closePath();if(stroke){map.strokeStyle=stroke;map.lineWidth=width;map.stroke();}
    if(fill){map.fillStyle=fill;map.fill();}
  }
  function circle(x,y,r,fill,stroke,width){
    map.beginPath();map.arc(x,y,r,0,TAU);
    if(fill){map.fillStyle=fill;map.fill();}
    if(stroke){map.strokeStyle=stroke;map.lineWidth=width;map.stroke();}
  }
  function draw(ghost){
    const g=map,s=p.s,q=track.at(s),yaw=q.yaw+angle(track.at(s+26).yaw-q.yaw)*.45;
    let cx=100,cz=116;
    // A stationary grid makes lateral movement and shoulders visible at low speed.
    const hx=q.x,hz=q.z,cs=cos(yaw),sn=sin(yaw);
    const project=(x,z)=>[cx+scale*((x-hx)*cs-(z-hz)*sn),cz+scale*((x-hx)*sn+(z-hz)*cs)];
    const ratio=canvas.width/D;
    g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,D,D);g.lineCap='round';g.lineJoin='round';
    g.save();circle(100,100,96,'rgba(11,27,37,.83)','#f9fffa9a',1.45);g.clip();
    g.save();g.translate(cx,cz);g.rotate(yaw);g.scale(scale,scale);g.translate(-hx,-hz);
    if(terrain){g.globalAlpha=.71;g.drawImage(terrain,mx,mz,terrain.width*3,terrain.height*3);g.globalAlpha=1;}
    g.beginPath();
    for(let k=-3;k<=3;k++){
      let x=100*(floor(hx/100)+k),z=100*(floor(hz/100)+k);
      g.moveTo(x,hz-260);g.lineTo(x,hz+260);g.moveTo(hx-260,z);g.lineTo(hx+260,z);
    }
    g.strokeStyle='#e5fff619';g.lineWidth=1.35;g.stroke();
    // Full loop, followed by a highlighted strip in the direction of travel.
    g.beginPath();g.moveTo(...pts[0]);
    for(let j=1;j<N;j++)g.lineTo(...pts[j]);g.closePath();
    for(const [width,col] of [[24,'#0d1721'],[19,'#ecf3ef'],[14,'#637077']]){
      g.lineWidth=width;g.strokeStyle=col;g.stroke();
    }
    const last=state.mode!=='free' && state.pos>state.end-310?state.end-state.pos:310;
    g.beginPath();g.moveTo(q.x,q.z);
    for(let i=1;i<last/4;i++){const pt=track.at(s+4*i);g.lineTo(pt.x,pt.z);}
    g.strokeStyle='#b9f05d';g.lineWidth=11;g.stroke();g.restore();
    if(sights&&state.mode==='free'){
      g.save();g.font='bold 10px "Microsoft YaHei", sans-serif';g.textAlign='center';g.textBaseline='middle';
      // Keep text upright when the map rotates, with a protected area around the player marker.
      for(const [a,b,label] of sights){
        const [x,y]=project(a,b),rad=hypot(x-100,y-100),len=hypot(x-cx,y-cz);
        if(rad>75||len<15)continue;
        g.globalAlpha=clamp((76-rad)/14,0,.94);circle(x,y,2.55,'#ffd694','#16303c',1.1);
        const ty=y+(y<cz?-9:10),tx=clamp(x+(x>cx?7:-7),29,171);
        g.lineWidth=2.3;g.strokeStyle='#0a1824';g.strokeText(label,tx,ty);g.fillStyle='#ffead3';g.fillText(label,tx,ty);
      }g.restore()
    }
    for(let a=wrap(-s,62);a<min(last,282);a+=62)if(a>20){
      const point=track.at(s+a),v=project(point.x,point.z);
      g.save();g.translate(...v);g.rotate(yaw-point.yaw);
      g.beginPath();g.moveTo(-3.5,2);g.lineTo(0,-2);g.lineTo(3.5,2);
      g.lineWidth=2.25;g.strokeStyle='#213329';g.stroke();g.restore();
    }
    if(state.mode!=='free'){
      const j=state.sector;
      if(j<4*state.laps){
        const point=track.at(gates[j]),[x,y]=project(point.x,point.z);
        if(state.pos>gates[j]-310){
          g.save();g.translate(x,y);g.rotate(yaw-point.yaw);
          if(j%4<3)polygon([[0,-8],[8,0],[0,8],[-8,0]],'#101b25','#b9f05d',3);
          else {
            g.fillStyle='#fff';g.fillRect(-11,-5,22,10);g.fillStyle='#101b25';
            for(let a=0;a<6;a++)g.fillRect(-11+22*a/6,-5+5*(a%2),22/6,5);
          }
          g.restore();
        }
      }
    }
    if(state.mode==='race')for(const b of bots){
      const [x,y]=project(b.car.x,b.car.z);
      circle(x,y,4.15,color[b.i],'#101b25',1.9);
    }
    if(ghost!=null){
      const pt=track.at(ghost),[x,y]=project(pt.x,pt.z);
      circle(x,y,5.5,'#103343','#77eafa',2.2);
    }
    const [px,py]=project(p.x,p.z);
    g.save();g.translate(px,py);g.rotate(yaw-p.yaw);
    polygon([[0,-12],[8,9],[0,5],[-8,9]],'#fffdf5','#0a1722',3.7);
    polygon([[0,-5.8],[3.8,4],[0,2.2],[-3.8,4]],'#ff764c');g.restore();
    g.restore();
    for(let j=0;j<36;j++){
      const a=TAU*j/36+yaw;g.beginPath();g.moveTo(100+92*cos(a),100+92*sin(a));
      const len=(j%9===0)?85:90;g.lineTo(100+len*cos(a),100+len*sin(a));
      g.lineWidth=(j%9===0)?1.8:1;g.strokeStyle='#e9fff886';g.stroke();
    }
    const nx=100+89*sn,ny=100-89*cs;
    circle(nx,ny,9,'#e5eee5','#101b25',1.7);g.fillStyle='#101b25';
    g.font='bold 12px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('N',nx,ny+.6);
  }
  return draw;
}
function dashboard(ctx,state,bots,road,bends,gates) {
  const {hud,player:p,track}=ctx,L=track.length;
  if(!root.document || !hud || !hud.querySelector)return {draw(){},reset(){}};
  hud.innerHTML=[
    '<div class="wb-summary"><div class="wb-primary"><span class="wb-mode"></span>',
    '<span class="wb-figure"></span><small class="wb-total"></small><span class="wb-laps"></span></div>',
    '<div class="wb-secondary"><div class="wb-progress"><i></i></div><span class="wb-next"></span></div></div>',
    '<div class="wb-clock"><div class="wb-time"></div><div class="wb-split"></div><div class="wb-record"></div></div>',
    '<div class="wb-map"><canvas width="400" height="400" aria-label="实时路线小地图"></canvas><span class="wb-place"></span></div>',
    '<div class="wb-tach"><span class="wb-power"></span><div class="wb-dial"><span class="wb-gear"></span><span class="wb-speed"></span><span class="wb-unit">KM/H</span></div>',
    '<div class="wb-bar"><i></i></div></div>',
    '<div class="wb-launch"></div><div class="wb-notice"></div>',
    '<div class="wb-close" aria-label="周围车辆提示"><i></i><i></i><i></i></div>',
    '<div class="wb-turn"><svg viewBox="0 0 34 34" width="31" height="31"><path d="M9 30V19Q9 11 17 11H29M21 3L29 11L21 19" fill="none" stroke="currentColor" stroke-width="4"/></svg><div><b></b><small></small></div></div>'
  ].join('');
  const el=name=>hud.querySelector('.wb-'+name), put=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  const mode=el('mode'),fig=el('figure'),total=el('total'),prog=el('progress'),next=el('next'),
    clock=el('time'),record=el('record'),place=el('place'),gear=el('gear'),speed=el('speed'),
    bar=el('bar'),notice=el('notice'),launch=el('launch'),turn=el('turn');
  const nav=navigation(hud.querySelector('canvas'),ctx,state,bots,road,gates);
  const near=el('close').children,laps=el('laps'),split=el('split'),power=el('power');
  let lastMap=-10, ghostIndex=0, lastRank=0, rankAt=-2;
  function reset(){
    lastMap=-10;ghostIndex=0;lastRank=state.rank;rankAt=-2;
    const race=state.mode==='race',free=state.mode==='free';
    put(mode,race?'排名':free?'自由驾驶':'圈数');
    put(total,free?'KM':race?'/ 4':'/ '+state.laps);
    prog.hidden=free;power.hidden=state.model!=='ev';laps.hidden=!race;split.hidden=free||state.laps===1;
    put(record,free?routes[state.route][0]:state.best?'最佳  '+stamp(state.best.time):
      (state.laps>1?'全程':'单圈')+'   ·   '+(state.end/1000).toFixed(2)+' KM');
    record.removeAttribute('data-pace');
    turn.hidden=notice.hidden=launch.hidden=true;
  }
  function draw() {
    if(ctx.phase!=='countdown' && ctx.phase!=='drive')return;
    const race=state.mode==='race',free=state.mode==='free',time=state.mode==='time';
    const t=state.t,q=track.at(p.s),count=ctx.phase==='countdown';
    const lap=min(state.laps,1+floor(state.sector/4)),sector=state.sector%4;
    put(fig,race?String(state.rank):free?(state.total/1000).toFixed(2):String(lap));
    if(race)put(laps,levels[state.level].label+'  ·  '+lap+' / '+state.laps+' 圈');
    const dist=max(0,ceil(gates[state.sector]-state.pos));
    const marker=sector===3?(lap===state.laps?'终点':'圈线'):'计时点 '+pad(sector+1);
    put(next,free?'自由漫游':marker+'   ·   '+dist+' m');
    if(!free)prog.firstChild.style.transform='scaleX('+clamp(state.pos/state.end,0,1).toFixed(4)+')';
    put(clock,free?'ROUTE  '+routes[state.route][1]:stamp(t));
    if(!split.hidden)put(split,'本圈   '+stamp(t-state.lapStart));
    put(place,p.s>L-20?track.at(0).zone:q.zone);
    if(lastRank!==state.rank){rankAt=t;lastRank=state.rank;}
    fig.classList.toggle('wb-changed',race&&t-rankAt<.56);
    // Three independent blind-spot wedges (left / tail / right). Their opacity
    // depends on distance and closing speed, never on standings or a random hit.
    const proximity=[0,0,0];
    if(race && !count && t>1.4 && !ctx.input?.rear){
      for(const b of bots){
        const dx=b.car.x-p.x,dz=b.car.z-p.z;
        const side=dx*cos(p.yaw)-dz*sin(p.yaw),behind=dx*sin(p.yaw)+dz*cos(p.yaw);
        const range=clamp(9+(b.car.speed-p.speed)*.84,6,21);
        if(behind< -1.6||behind>range||abs(side)>7.5)continue;
        const sideBand=abs(side)>1.75?(side<0?0:2):1;
        const weight=clamp((range-behind)/max(4,range-3),0,1)*clamp((7.5-abs(side))/3,0,1);
        proximity[sideBand]=max(proximity[sideBand],weight);
      }
    }
    for(let k=0;k<3;k++)near[k].style.opacity=proximity[k].toFixed(2);
    put(speed,String(round(abs(p.speed)*3.6)));
    const ev=state.model==='ev',charge=ev&&p.regen>.015,usage=clamp((charge?p.regen:p.power)||0,0,1);
    put(gear,p.gear===-1?'R':ev?'D':String(p.gear));
    if(ev)put(power,(charge?'回收 ':'功率 ')+round(100*usage)+'%');
    const supercar=state.model==='mcl'||state.model==='rev';
    const redline=supercar?(ctx.drive.profiles[state.model]?.redline||7500):7500;
    bar.firstChild.style.transform='scaleX('+(ev?usage:clamp(p.rpm/redline,0,1)).toFixed(3)+')';
    bar.classList.toggle('wb-red',!ev&&p.rpm>(supercar?.86*redline:6450));
    bar.classList.toggle('wb-regen',charge);
    const pace=time && state.best && state.best.pace;
    let ghost=null;
    const samples=road.length*state.laps;
    if(pace&&pace.length===samples+1 && !count && t>1){
      while(ghostIndex<samples-1 && pace[ghostIndex+1]<t*1000)ghostIndex++;
      let k=ghostIndex;
      ghost=(k+clamp((t*1000-pace[k])/max(1,pace[k+1]-pace[k]),0,1))*L/road.length;
      if(abs(ghost-state.pos)>L*.5)ghost=null;
      const z=clamp(state.pos*road.length/L,0,samples-.0001);
      k=floor(z);
      const difference=t-(pace[k]+(z-k)*(pace[k+1]-pace[k]))*.001;
      put(record,'对比最佳   '+(difference<0?'−':'+')+abs(difference).toFixed(3)+' s');
      const value=difference<=0?'up':'down';
      if(record.dataset.pace!==value)record.dataset.pace=value;
    }
    if(t-lastMap>=1/40||t<lastMap){nav(ghost);lastMap=t;}
    const launching=count||(!free&&t<.7);
    launch.hidden=!launching;
    if(launching){put(launch,count?String(max(1,ceil(ctx.count))):'GO');launch.classList.toggle('wb-go',!count);}
    const warning=state.wrong>.52;
    const tutorial=!warning && t>=state.until && (count||t<2.8);
    notice.classList.toggle('wb-intro',tutorial);
    let message=warning?'逆行   ·   按 R 回到正向':t<state.until?state.notice:
      tutorial?'W 加速     A / D 转向     S 制动':p.offRoad?'驶离路面   ·   减速回正':'';
    notice.hidden=!message;notice.classList.toggle('wb-warn',warning);
    if(message)put(notice,message);
    turn.hidden=true;
    if(!warning&&!launching&&t>=3.5&&(free||state.end-state.pos>40)&&p.speed>4&&cos(p.yaw-q.yaw)>.3){
      let ahead=1e5, bend;
      for(const b of bends){
        let d=wrap(b.s-p.s+6,L)-6;
        if(d<ahead){bend=b;ahead=d;}
      }
      if(bend && ahead<clamp(p.speed*5.6,68,225) && (free||ahead<state.end-state.pos)){
        turn.hidden=false;
        turn.firstChild.style.transform=bend.sign>0?'scaleX(-1)':'';
        const braking=(p.speed*p.speed-(bend.speed/3.6)**2)/15;
        turn.classList.toggle('wb-warn',braking>0&&ahead<braking+p.speed*.9);
        put(turn.lastChild.firstChild,(bend.sign>0?'左弯':'右弯')+(ahead>12?'   '+round(ahead/5)*5+' m':''));
        put(turn.lastChild.lastChild,'建议  '+bend.speed+' km/h');
      }
    }
  }
  return {draw,reset};
}
root.WBRace={create};
})(typeof window==='undefined'?globalThis:window);
