/* MISTBAY • Tideray R6 | Procedural audio & contact effects
   Original synthesis: a seeded 720° six-cylinder pressure cycle convolved with
   damped body and manifold modes; intake, tyre, gravel, wind and water are
   filtered generated noise. Signal notes are sine partials. No recordings,
   samples, plugins, remote calls, or changes to system or browser volume. */
(function (global) {
  'use strict';
  const TAU = 2 * Math.PI;
  const clamp = (x, a=0, b=1) => x > b ? b : x < a ? a : x;
  const num = (x, fallback=0) => Number.isFinite(x) ? x : fallback;
  function random(seed) {
    return function () {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed * 2.3283064365386963e-10;
    };
  }

  // 3000 rpm reference. The timebase follows actual shaft speed, not road speed.
  // Four-stroke, evenly spaced firings, small port and cylinder differences.
  function motorBuffers(ac, rand) {
    const sr = 48000, step = 320, len = 96 * 6 * step;
    const body = ac.createBuffer(1, len, sr), edge = ac.createBuffer(1, len, sr);
    const a = body.getChannelData(0), b = edge.getChannelData(0);
    const ports = [1.06, .90, 1.11, .93, 1.02, .96];
    function response(modes) {
      const out = new Float32Array(1480);
      for (const [freq, life, amp] of modes) {
        for(let i=0; i<out.length; ++i) {
          out[i] += amp*Math.sin(TAU*freq*i/sr)*Math.exp(-i/life);
        }
      }
      return out;
    }
    const low = response([[97,300,.94],[176,154,.63],[312,102,.31],[458,88,.17]]);
    const high = response([[287,96,.63],[526,76,.61],[745,115,.36],[1090,74,.24],[1670,55,.14]]);
    for (let c=0; c<len/step; c++) {
      const start = c*step + Math.floor((rand()-.5)*6);
      const gain = ports[c%6] * (.85+.30*rand());
      const throat = gain*(.76+.45*rand());
      for (let i=0; i<low.length; i++) {
        const p = (start+i+len)%len;
        a[p] += gain*low[i];
        b[p] += throat*high[i];
      }
      let soft=0;
      for (let i=0; i<step; i++) {
        soft += .24*(rand()-.5-soft);
        b[(start+i+len)%len] += (1-i/step)*soft*.52;
      }
    }
    // Remove the waveform's mean so pitch sweeps and stops add no DC step.
    for (const samples of [a,b]) {
      let mean=0, peak=0;
      for (let i=0; i<len; ++i) mean+=samples[i];
      mean/=len;
      for (let i=0; i<len; ++i) peak = Math.max(peak, Math.abs(samples[i]-mean));
      for (let i=0; i<len; ++i) samples[i] = (samples[i]-mean)/peak;
    }
    return { body, edge };
  }

  function makeSynth(ac) {
    const rand = random(0x9317a1), motor = motorBuffers(ac,rand);
    const noise = ac.createBuffer(1, 48000*4, 48000);
    const samples = noise.getChannelData(0);
    for (let i=0; i<samples.length; ++i) samples[i] = rand()*2-1;
    const gain = (dest, level=0) => {
      const g=ac.createGain(); g.gain.value=level; g.connect(dest); return g;
    };
    function filter(dest, type, hz, q) {
      const f=ac.createBiquadFilter();
      f.type=type; f.frequency.value=hz; f.Q.value=q; f.connect(dest);
      return f;
    }
    const master=gain(ac.destination), limit=ac.createDynamicsCompressor();
    limit.threshold.value=-13; limit.knee.value=7; limit.ratio.value=5;
    limit.attack.value=.003; limit.release.value=.16; limit.connect(master);
    const bus = filter(limit, 'highpass', 34, -.5);
    const drive = gain(bus);
    const cabin = filter(drive,'lowpass',10000,-1.5);
    const cache = new WeakMap();
    function set(param,value,tc=.045,tolerance=.0003) {
      if (!Number.isFinite(value)) return;
      const prior=cache.get(param);
      if (prior!==undefined && Math.abs(prior-value)<tolerance && value!==0) return;
      if (prior===value) return;
      cache.set(param,value);
      param.setTargetAtTime(value,ac.currentTime,tc);
    }
    function stream(buffer, dest, offset=0) {
      const g=gain(dest), src=ac.createBufferSource();
      src.buffer=buffer; src.loop=true; src.connect(g);
      src.start(0,offset);
      return { level:g.gain, rate:src.playbackRate };
    }
    function hiss(freq, q, dest=cabin) {
      const f=filter(dest,'bandpass',freq,q);
      return { ...stream(noise,f,rand()*3.9), freq:f.frequency };
    }
    function stereo(dest, side=0) {
      if (!ac.createStereoPanner) return {node:dest};
      const p=ac.createStereoPanner(); p.pan.value=side; p.connect(dest);
      return {node:p, pan:p.pan};
    }
    // E3: independently shaped inverter, motor, gear-mesh and differential tones.
    // Engine speed is not used here: the motor stays mechanically tied to wheel speed.
    const electric=[1,2,3.01,5.02].map((ratio,i)=>{
      const osc=ac.createOscillator(), send=gain(cabin);
      osc.type='sine';osc.frequency.value=90*ratio;osc.connect(send);osc.start();
      return {freq:osc.frequency,level:send.gain,ratio,amp:[.059,.029,.010,.005][i]};
    });
    const inverter=hiss(2000,8);
    const exhaust=filter(cabin,'lowpass',2200,-1);
    const body=stream(motor.body,exhaust);
    const edge=stream(motor.edge,exhaust);
    const intake=hiss(530,1.05), spool=hiss(3350,7);
    const stones=stereo(cabin),roll=hiss(395,1.2), grit=hiss(1320,.78,stones.node);
    // Separate tyre voices, not ambient lakeshore noise or a speed threshold.
    const rainL=hiss(1890,.62,stereo(cabin,-.76).node),rainR=hiss(1890,.62,stereo(cabin,.76).node);
    const squeal=hiss(1130,17), scrub=hiss(670,3);
    const wind=[hiss(870,.71,stereo(cabin,-.67).node),
                hiss(930,.78,stereo(cabin, .67).node)];
    const water=hiss(840,1.13,stereo(cabin,-.31).node);
    const rivals = Array.from({length:3},(_,i)=>{
      const side=stereo(cabin);
      if(i===1){
        const motor=ac.createOscillator(), level=gain(side.node);motor.frequency.value=81;
        motor.connect(level);motor.start();return {ev:true,level:level.gain,rate:motor.frequency,pan:side.pan}
      }
      return { ...stream(motor.body,side.node,.47+.79*i), pan:side.pan };
    });
    function note(hz,dt,duration,volume) {
      const start=ac.currentTime+.012+dt;
      for (const [ratio,amp,life] of [[1,1,1],[2.004,.17,.53],[3.012,.046,.34]]) {
        const src=ac.createOscillator(), g=gain(bus);
        src.frequency.value=hz*ratio; src.connect(g);
        const stop=start+duration*life;
        g.gain.setValueAtTime(0,start);
        g.gain.linearRampToValueAtTime(volume*amp,start+.009);
        g.gain.exponentialRampToValueAtTime(.00001,stop);
        src.start(start); src.stop(stop+.01);
        src.onended=()=>{ src.disconnect(); g.disconnect(); };
      }
    }
    function puff(hz, endHz, seconds, volume, q=.81) {
      const start=ac.currentTime+.003;
      const g=gain(cabin), f=filter(g,'bandpass',hz,q);
      const src=ac.createBufferSource(); src.buffer=noise; src.connect(f);
      f.frequency.setValueAtTime(hz,start);
      f.frequency.exponentialRampToValueAtTime(endHz,start+seconds);
      g.gain.setValueAtTime(0,start);
      g.gain.linearRampToValueAtTime(volume,start+.008);
      g.gain.exponentialRampToValueAtTime(.00001,start+seconds);
      src.start(start,rand()*2.7); src.stop(start+seconds+.01);
      src.onended=()=>{ src.disconnect(); f.disconnect(); g.disconnect(); };
    }
    function signal(name) {
      switch(name) {
        case 'tick': note(493.883,0,.22,.105); break;
        case 'go': note(739.989,0,.43,.116); note(987.767,.064,.44,.056); break;
        case 'checkpoint': note(659.255,0,.28,.057); note(987.767,.073,.39,.052); break;
        case 'recover': note(369.994,0,.23,.056); note(493.883,.105,.4,.06); break;
        case 'finish':
          [369.994,493.883,659.255,739.989,987.767].forEach((hz,i)=>{
            note(hz,[0,.128,.256,.47,.69][i],1.1,.065);
          }); break;
      }
    }
    let gear, throttle=0, lastLoadAt=-10, impact=0, shiftAt=-10, liftAt=-10, hitAt=-10;
    let zoneAt=-10, lake=0, lastSkid=0,edgeAt=-10,onKerb=false;
    function reset() {
      gear=undefined; throttle=impact=lastSkid=lake=0;edgeAt=-10;onKerb=false;
      shiftAt=liftAt=hitAt=zoneAt=lastLoadAt=-10;
    }
    function update(ctx) {
      const p=ctx.player;
      if (!p) return;
      const ev=p.model==='ev',light=p.model==='rs',tourer=p.model==='t4',roadster=p.model==='c2',nine=p.model==='gt9';
      const t=ac.currentTime, speed=Math.abs(num(p.speed)), v=clamp(speed/75);
      const rpm=clamp(num(p.rpm,900),760,8300);
      const spin=clamp((rpm-900)/6600);
      const load=clamp(num(p.throttle)), brake=clamp(num(p.brake));
      const patches=ctx.tyreContact?.(p),dirt=clamp(num(patches?.gravel)*1.75),gearNow=num(p.gear,1);
      const inside=ctx.view==='cockpit', hood=ctx.view==='hood';
      const moving=clamp(speed/7), wheel=clamp(speed/39), relative=t-shiftAt;
      const slip=clamp(Math.max(num(p.skid),num(p.slip)*.71));
      const slide=clamp((slip-.12)/.79)*moving;
      if (!ev && gear!==undefined && gear!==gearNow && speed>3 && relative>.17) {
        shiftAt=t;
        puff(290,86,.19,.29);
        if (gearNow>gear && spin>.18) puff(3100,750,.23,.079+.062*load,1.65);
      }
      if (!ev && throttle>.56 && load<throttle-.32 && spin>.36 && t-liftAt>.47 && t-shiftAt>.22) {
        liftAt=t; puff(2730,550,.36,.078*spin,1.8);
      }
      const contact=clamp(num(p.impact));
      if (contact>impact+.069 && t-hitAt>.23 && speed>1) {
        hitAt=t; puff(211,56,.37,.33+.48*contact);
        puff(1330,250,.20,.076+.18*contact);
      }
      if (slide>.46 && lastSkid<.23 && !dirt) puff(1940,1210,.13,.066,2.4);
      lastSkid=slide;
      gear=gearNow;
      if(load>=throttle || t-lastLoadAt>.22) { throttle=load; lastLoadAt=t; }
      impact=contact;
      const cut=.58+.42*clamp((t-shiftAt)/.128);
      const idleWaver=(.006*Math.sin(17*t)+.009*Math.sin(8.23*t))*(1-spin);
      const pitch=(rpm/3000)*(1+idleWaver)*(light?1.17:tourer?.817:roadster?1.081:nine?.946:1);
      const shaft=clamp(num(p.motorRPM)/18000),regen=clamp(num(p.regen));
      const motorTone=79+646*shaft, whine=(.16+.83*load+.48*regen)*moving;
      for(const e of electric){
        set(e.freq,e.ratio*motorTone,.036,.20);
        set(e.level,ev?e.amp*whine*(inside?.73:1):0,.055);
      }
      set(inverter.freq,820+2150*shaft,.045,4);
      set(inverter.level,ev?(.012+.027*load+.015*regen)*moving:0,.08);
      set(body.rate,pitch,.029); set(edge.rate,pitch,.029);
      set(cabin.frequency,inside?(roadster?7800:tourer?2810:3450):hood?8600:10400,.13,9);
      set(exhaust.frequency,(tourer?.83:nine?1.16:1)*(810+1790*spin+1750*load),.06,5);
      set(body.level, ev?0:(light?.81:tourer?1.08:roadster?.91:1)*(.113+.087*spin+.158*load+.021*(1-load)*wheel)*cut*(hood ? .92 : 1),.03);
      set(edge.level, ev?0:(light?1.28:tourer?.68:nine?1.18:roadster?1.08:1)*(.008+.052*spin+.116*spin*load+.046*load)*cut*(inside ? .68 : 1),.047);
      set(intake.freq, 284+1345*spin,.046,3);
      set(intake.level,ev?0:(.027+.068*load+.044*spin)*cut,.043);
      set(spool.freq, 1680+2460*spin+480*load,.11,7);
      set(spool.level,ev||light||roadster?0:.067*spin*load*(hood?1.5:1),.15);
      set(roll.level, (.011*moving+.088*v+.046*dirt*moving)* (inside?1.28:1));
      set(roll.freq, 208+376*wheel-93*dirt,.065,3);
      const energy=clamp((speed-2.0)/19),wash=energy*(.153+.087*v)*(inside?.77:1);
      const kerb=num(patches?.kerb);
      if(!onKerb&&kerb>.39){
        if(t-edgeAt>.14&&energy>.12){edgeAt=t;puff(257,93,.113,.105*energy,.81)}
        onKerb=true;
      }else if(kerb<.13)onKerb=false;
      set(rainL.level,wash*num(patches?.left),.025);
      set(rainR.level,wash*num(patches?.right),.025);
      set(rainL.freq,1430+740*wheel,.08,5);set(rainR.freq,1460+710*wheel,.08,5);
      if(stones.pan)set(stones.pan,num(patches?.gravelPan),.045,.01);
      set(grit.level,dirt*energy*(.163+.049*v)*(.97+.12*Math.sin(71*t)+.11*Math.sin(133*t)),.029);
      set(grit.freq, 760+620*v+140*Math.sin(11*t),.09,12);
      set(scrub.level, (.082*slide+.04*brake*wheel+.06*dirt*wheel));
      set(squeal.freq,1040+290*slide+94*v+32*Math.sin(t*37)+24*Math.sin(t*63),.03,3);
      set(squeal.level,(.31*slide+.025*brake*wheel)*(1-.89*dirt),.03);
      const air=(.004+.137*Math.pow(v,1.55))*(inside ? .51 : hood?1.13:1);
      set(wind[0].level,air*(1+.064*Math.sin(t*3.21)),.14);
      set(wind[1].level,air*(1+.059*Math.sin(t*2.88)),.14);
      if (t-zoneAt>.4) {
        zoneAt=t;
        const piece=ctx.track?.at?.(num(p.s));
        lake=/码头|长堤|望湖|海|港|滩|湾|堤|桥|泊/.test(piece?.zone||'')?1:.14;
      }
      set(water.level, .023*lake*(1-.86*wheel)*(.84+.16*Math.sin(1.4*t))*(inside ? .4 : 1),.42);
      const yaw=num(p.yaw), rx=Math.cos(yaw), rz=-Math.sin(yaw);
      for (let i=0; i<rivals.length; i++) {
        const r=ctx.mode==='race'?ctx.rivals?.[i]:null, voice=rivals[i];
        const dx=r?num(r.x)-num(p.x):100, dz=r?num(r.z)-num(p.z):100;
        const dist=Math.hypot(dx,dz);
        if (!r || dist>62 || r.finished) { set(voice.level,0,.17); continue; }
        const closing=((num(p.vx)-num(r.vx))*dx+(num(p.vz)-num(r.vz))*dz)/Math.max(1,dist);
        const doppler=1+clamp(closing/343,-.14,.14);
        if (voice.pan) set(voice.pan,.87*clamp((rx*dx+rz*dz)/Math.max(dist,4),-1,1),.105,.01);
        const passingEV=voice.ev;
        set(voice.rate,passingEV?(79+9.9*Math.abs(num(r.speed)))*doppler:clamp(num(r.rpm,1100)/3000,.29,2.6)*doppler,.071);
        set(voice.level,(passingEV?.17*clamp(Math.abs(num(r.speed))/10):1)*(inside ? .062 : .099)*(.56+.44*clamp(num(r.throttle,1)))/(1+.069*dist+.005*dist*dist),.067);
      }
    }
    return {update,reset,signal,
      output(value){set(master.gain,value,.022);},
      motor(value){set(drive.gain,value,.085);}
    };
  }
  // Damp wheel spray & shoulder grit share one draw. A second, optional draw
  // carries short-lived rubber marks, fitted to the actual curved road surface.
  function makeContactFX(ctx) {
    const T=global.THREE;
    if (!T?.ShaderMaterial || !ctx.scene?.add || !ctx.renderer) {
      return {clear(){},update(){}};
    }
    const rand=random(93281762), particles=144, strips=640;
    const pool=Array.from({length:particles},()=>({life:0}));
    const tracks=Array.from({length:16},()=>({last:null,budget:0,kind:0}));
    const resolution=new T.Vector2(), height={value:540}, now={value:0};
    let markIndex=0, count=0, markUntil=-10, pointIndex=0, sprayUntil=-10;
    function attr(geometry,name,items,stride) {
      const a=new T.BufferAttribute(new Float32Array(items*stride),stride);
      a.setUsage(T.DynamicDrawUsage); geometry.setAttribute(name,a);
      return a;
    }
    const clouds=new T.BufferGeometry();
    const locations=attr(clouds,'position',particles,3), plume=attr(clouds,'plume',particles,4);
    const mist=new T.Points(clouds,new T.ShaderMaterial({
      transparent:true,depthWrite:false,toneMapped:false,uniforms:{height},
      vertexShader:`
        attribute vec4 plume;
        varying vec3 particle;
        uniform float height;
        void main(){
          vec4 v=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(plume.x*height*projectionMatrix[1][1]/max(1.,-2.*v.z),1.,94.);
          particle=vec3(plume.y*smoothstep(1.2,3.2,-v.z),plume.z,plume.w);
        }`,
      fragmentShader:`
        varying vec3 particle;
        float hash21(vec2 v){
          vec3 p=fract(v.xyx*vec3(.1031,.11369,.13787));
          p+=dot(p,p.yzx+19.19);
          return fract((p.x+p.y)*p.z);
        }
        float cloudNoise(vec2 p){
          vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
          return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),u.x),
                     mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.)),u.x),u.y);
        }
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          float r=dot(p,p); if(r>1.) discard;
          vec2 st=gl_PointCoord*3.+particle.z;
          float cloud=.32+.65*cloudNoise(st)+.28*cloudNoise(st*2.8);
          vec3 tint=mix(vec3(.78,.86,.91),vec3(.47,.335,.225),particle.y);
          // Sunlit spray has a granular, fine upper fringe. The earth plume
          // stays warmer and diffuse; neither is additive or a screen overlay.
          float beads=smoothstep(.62,.90,cloudNoise(st*7.1))*(1.-particle.y);
          cloud=cloud*.87+.79*beads;
          gl_FragColor=vec4(tint,(1.-r)*(1.-r)*particle.x*cloud);
          #include <encodings_fragment>
        }`
    }));
    const tread=new T.BufferGeometry();
    const tyrePos=attr(tread,'position',strips*6,3), pattern=attr(tread,'tread',strips*6,3);
    const rubber=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
      uniforms:{now},
      vertexShader:`
        uniform float now; attribute vec3 tread; varying vec2 mask;
        void main() {
          mask=vec2(tread.x, tread.y*(1.-smoothstep(2.2,6.4,now-tread.z)));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 mask;
        void main() {
          float x=abs(mask.x);
          float a=mask.y*(1.-smoothstep(.69,1.,x))*(.83+.17*sin(x*29.));
          gl_FragColor=vec4(.011,.013,.016,a);
          #include <encodings_fragment>
        }`
    });
    rubber.forceSinglePass=true;
    const marks=new T.Mesh(tread,rubber);
    mist.name='MISTBAY • wheel spray'; marks.name='MISTBAY • tyre contact';
    mist.frustumCulled=marks.frustumCulled=false;
    mist.renderOrder=4;marks.renderOrder=1;
    mist.visible=marks.visible=false;
    ctx.scene.add(marks,mist);
    function clear(){
      for(const group of tracks) {group.last=null;group.budget=group.kind=0;}
      for(const c of pool)c.life=0;
      markIndex=count=pointIndex=0; now.value=0;
      markUntil=sprayUntil=-10;mist.visible=marks.visible=false;
      tread.setDrawRange(0,0);clouds.setDrawRange(0,0);
    }
    function place(last,next){
      let index=markIndex*6;
      function edge(point,k){
        const off=k*.12;
        tyrePos.setXYZ(index,point.x+off*point.rx,point.y+.012,point.z+off*point.rz);
        pattern.setXYZ(index++,k,point.alpha,now.value);
      }
      edge(last,-1);edge(next,-1);edge(next,1);
      edge(last,-1);edge(next,1);edge(last,1);
      markIndex=(markIndex+1)%strips;count=Math.min(count+1,strips);
      markUntil=now.value+6.4;tyrePos.needsUpdate=pattern.needsUpdate=true;
      tread.setDrawRange(0,count*6);
    }
    function launch(w,rx,rz,speed,grit,slip,strength,along){
      const a=pool[pointIndex];pointIndex=(pointIndex+1)%particles;
      const force=clamp(Math.abs(speed)/42),fan=rand(),wind=speed*(.014+.034*rand());
      const spread=w.side*(.45+fan*(grit?1.34:2.7)*(.47+force*.64));
      // The moving contact line emits a thin fan, not a cloud centred under the car.
      const off=w.side*(.054+.09*rand()),trail=along+(speed<0?-.13:.13);
      a.x=w.x+rx*off-rz*trail; a.z=w.z+rz*off+rx*trail; a.y=w.y+.045+rand()*.066;
      a.vx=rx*spread-rz*wind; a.vz=rz*spread+rx*wind;
      a.vy=grit?.33+.76*rand()+.54*slip:.44+force*(.53+rand()*1.81-.45*fan);
      a.size=grit?.30+.42*rand():.21+rand()*.43+.17*force;
      a.grit=grit;a.seed=rand()*38;a.life=a.max=grit?.37+.22*rand():.195+.177*rand();
      a.alpha=strength*(grit?.24:.36)*(.75+.46*rand());
      sprayUntil=Math.max(sprayUntil,now.value+a.life);
    }
    function emit(p,index,dt){
      const rig=ctx.tyreContact?.(p),speed=Math.abs(num(p?.speed));
      const moving=clamp((speed-2.0)/19),low=ctx.quality===2;
      const live=!!(rig&&speed>2&&!p.finished&&p.root.visible&&
        (!index||(!low&&Math.hypot(p.x-ctx.player.x,p.z-ctx.player.z)<47)));
      const rx=live?Math.cos(p.yaw):0,rz=live?-Math.sin(p.yaw):0;
      const slip=live?clamp((Math.max(num(p.skid),num(p.slip))-.21)/.72):0;
      for(let i=0;i<4;i++){
        const lane=tracks[4*index+i],w=rig?.tyres[i];
        if(!live||!w?.pressed){
          lane.last=null;lane.budget=lane.kind=0;continue;
        }
        const grit=w.grit>0?1:0;
        const strength=Math.max(w.grit,w.wet)*moving;
        const kind=strength>.01?1+grit:0;
        if(kind!==lane.kind){lane.kind=kind;lane.budget=kind?1:0}
        if(kind){
          const rate=(low?23:index?19:65)*(w.rear?1:.56)*(grit?.64:1);
          lane.budget+=dt*rate*Math.sqrt(strength);
          const pulses=Math.min(8,Math.floor(lane.budget));lane.budget-=pulses;
          for(let b=0;b<pulses;b++){
            // Keep adjacent emissions distinct even on a 30 Hz display.
            const tail=p.speed*dt*b/pulses;
            launch(w,rx,rz,p.speed,grit,slip,Math.sqrt(strength)*(index?.76:1),tail)
          }
        }
        if(!w.rear||grit||slip<.075){lane.last=null;continue}
        const prev=lane.last,dist=prev?Math.hypot(prev.x-w.x,prev.z-w.z):0;
        if(prev&&dist<.18)continue;
        const next={x:w.x,y:w.y,z:w.z,rx,rz,alpha:slip*(.29+.13*rand())*(1-.55*w.wet)};
        if(prev&&dist<8.5)place(prev,next);
        lane.last=next;
      }
    }
    function update(dt) {
      if (!ctx.player || dt<=0) return;
      now.value+=dt;
      emit(ctx.player,0,dt);
      for(let r=0;r<3;r++) emit(ctx.mode==='race'?ctx.rivals?.[r]:null,r+1,dt);
      marks.visible=markUntil>now.value;
      if(now.value>=sprayUntil){mist.visible=false;return;}
      let i=0;
      for (const a of pool) {
        if(a.life<=0)continue;
        a.life-=dt;
        if(a.life<=0)continue;
        a.x+=a.vx*dt; a.z+=a.vz*dt; a.y+=a.vy*dt;
        a.vx*=1-.85*dt; a.vz*=1-.85*dt;
        if(!a.grit)a.vy-=dt*3.2;
        const age=1-a.life/a.max;
        locations.setXYZ(i,a.x,a.y,a.z);
        plume.setXYZW(i,a.size*(.72+1.71*age),a.alpha*(1-age)*clamp(age*12),a.grit,a.seed);
        ++i;
      }
      mist.visible=i>0;
      if (i) {
        height.value=ctx.renderer.getDrawingBufferSize?.(resolution)?.y || 540;
        clouds.setDrawRange(0,i); locations.needsUpdate=plume.needsUpdate=true;
      }
    }
    clear();
    return {clear,update};
  }

  function create(ctx) {
    let ac, synth, muted=false, paused=false, hidden=false, gesture=false;
    let stopTimer=0, endTimer=0, outro=false, wasPlaying=false, asleep=false;
    let lastTour=false, previousPhase=ctx.phase, watch=0, lastFrame=0, stalled=false;
    const doc=global.document;
    const active=()=>ctx.phase==='countdown'||ctx.phase==='drive'||(ctx.touring&&!ctx.tourHold&&!ctx.tourDriver);
    const blocked=()=>muted||paused||hidden||doc?.hidden||ctx.phase==='paused'||stalled;
    const effects=makeContactFX(ctx);
    function suspendLater() {
      if (stopTimer || !ac || ac.state!=='running') return;
      stopTimer=setTimeout(()=>{
        stopTimer=0;
        if (!wasPlaying && ac.state==='running') {
          asleep=true; ac.suspend().catch(()=>{});
        }
      },205);
    }
    function gate() {
      if (!synth) return;
      const live = !blocked() && (active() || outro);
      if (live) {
        if (stopTimer) {clearTimeout(stopTimer); stopTimer=0;}
        if (asleep && gesture) { asleep=false; ac.resume().catch(()=>{}); }
      } else {
        suspendLater();
      }
      if (live!==wasPlaying || lastTour!==!!ctx.touring) {
        lastTour=!!ctx.touring;
        synth.output(live ? (ctx.touring ? .30 : .55) : 0);
        wasPlaying=live;
      }
      synth.motor(live && !outro ? (ctx.phase==='countdown' ? .72 : 1) : 0);
    }
    function unlock(e) {
      const ua=global.navigator?.userActivation;
      if (e && !e.isTrusted) return;
      if (!(ua?.isActive || (!ua && e?.isTrusted))) return;
      if (doc?.hidden || muted) return;
      const Audio=global.AudioContext||global.webkitAudioContext;
      if (!Audio) return;
      try {
        if (!ac) {
          ac = new Audio({latencyHint:'interactive'});
          synth = makeSynth(ac);
          ac.addEventListener?.('statechange',gate);
        }
        gesture=true;
        asleep=false;
        if (ac.state==='suspended' || ac.state==='interrupted') ac.resume().catch(()=>{});
        gate();
      } catch (_) {
        // Graphics and driving remain available if no output is permitted.
        if (ac) ac.close().catch(()=>{});
        ac=synth=null;
      }
    }
    function cancelOutro() {
      if (endTimer) clearTimeout(endTimer);
      endTimer=0; outro=false;
    }
    function event(name) {
      if (name==='pause') paused=true;
      if (name==='resume'||name==='start'||name==='go') paused=stalled=false;
      if (name==='start'||name==='recover') {
        effects.clear(); synth?.reset();
        cancelOutro();
      }
      if (name==='finish') {
        cancelOutro(); outro=true;
        endTimer=setTimeout(()=>{endTimer=0;outro=false;gate();},2030);
      }
      gate();
      if (!blocked() && synth && ac?.state==='running') synth.signal(name);
    }
    function mute(state) {
      muted=!!state;
      gate();
    }
    function update(dt) {
      if (previousPhase!==ctx.phase) {
        if (previousPhase==='paused' && active()) paused=false;
        if (ctx.phase==='menu'||ctx.phase==='countdown') {
          cancelOutro(); effects.clear(); synth?.reset();
        }
        previousPhase=ctx.phase;
      }
      stalled=false;
      if (!hidden && !doc?.hidden && ctx.phase==='drive' && !paused) {
        effects.update(clamp(num(dt),0,.105));
      }
      if (!synth) return;
      gate();
      if (wasPlaying && !outro && ac.state==='running') {
        synth.update(ctx); lastFrame=performance.now();
        if (!watch) watch=setTimeout(function check(){
          watch=0;
          if (!wasPlaying || outro) return;
          if (performance.now()-lastFrame>1600) {stalled=true;gate();}
          else watch=setTimeout(check,1200);
        },1800);
      }
    }
    doc?.addEventListener('visibilitychange',gate);
    global.addEventListener?.('pagehide',()=>{hidden=true;gate();});
    global.addEventListener?.('pageshow',()=>{hidden=false;gate();});
    return {unlock,update,event,mute};
  }

  global.WBSound={create};
})(typeof window!=='undefined'?window:globalThis);
