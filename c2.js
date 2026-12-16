/* MISTBAY | C2 · bespoke mid-engine roadster. Metres; shares only the vehicle rig. */
(function(G){
'use strict';
const {sin,cos,abs,max,min,sqrt}=Math;
const coaches=G.WBCoach||(G.WBCoach={});
coaches.c2={
  name:'MINGSHA C2',plate:'C2 / 07',base:'r6',open:true,color:0xca917f,
  sx:.959,sy:.995,sz:.951,wscl:.961,alloys:0x3f454d,caliper:0xbc2227,
  screenStart:-1.135,screenEnd:1.62,roofEnd:.4,
  profile({widths,crown,ridge,roofline,roofwidth}){
    // Low center spine and a deep front wheel haunch; the rear deck sits ahead
    // of the rear axle rather than mounting a roof on a saloon greenhouse.
    const set=(a,b)=>a.splice(0,a.length,...b);
    set(widths,[[-2.27,.842],[-2.07,.926],[-1.75,.957],[-1.375,.973],[-1.02,.935],[-.726,.913],[-.32,.889],[.28,.903],[.667,.956],[1.24,.996],[1.51,.989],[1.99,.939],[2.27,.873]]);
    // Shallow convex centre panel, on the same datum as the pressed shut lines.
    set(crown,[[-2.27,.553],[-2.18,.592],[-1.863,.676],[-1.624,.699],[-1.31,.707],[-1.239,.776-.929*(.776-.702)],[-.887,.752],[-.31,.776],[.27,.769],[.8,.803],[1.13,.817],[1.63,.808],[1.951,.809],[2.27,.784]]);
    set(ridge,[[-2.27,.579],[-2.07,.685],[-1.84,.752],[-1.34,.805],[-1.163,.78+.447*(.835-.78)/.624],[-1.11,.809],[-.716,.78],[-.23,.744],[.311,.751],[.713,.818],[1.29,.876],[1.61,.872],[1.924,.829],[2.27,.793]]);
    set(roofline,[[-1.135,.697],[-.971,.79],[-.69,1.005],[-.421,1.213],[-.234,1.277],[-.183,1.28],[.27,1.27],[.868,.99],[1.54,.81]]);
    set(roofwidth,[[-1.135,.748],[-.832,.717],[-.517,.664],[-.237,.644],[0,.638],[.514,.654],[1.267,.658]]);
  },
  wheelDetail({W,p,w,lite,alloys,bright,satin,lathe}){
    if(lite)return;
    lathe(satin,[[w-.022,.214],[w+.003,.226],[w+.009,.232]],46);
    for(let i=0;i<5;i++){
      // Brushed outer knife edges; inset graphite hollows.
      const a=i/5;
      const path=(o,dr)=>[[.067,.007,.003],[.126,.014,.029],[.176,.01,.045],[.233,.009,.051]].map(([r,d,u])=>p(w+d+dr,r,a+u+o));
      W.rows(alloys,[path(-.013,-.011),path(-.011,.003),path(.006,.003),path(.011,-.01)]);
      W.rows(bright,[path(-.009,.004),path(-.005,.004)])
    }
  },
  details(K){
    const {B,lite,paint,trim,ink,satin,bright,optic,ruby,drl,tail,hi,reverseLight,grille,air,meshCore,
      cap,rail,bonnet,side,width,end,stripe,port,series,both,sm,lerp,lerp3,bell,TAU,PI,finish}=K;
    const n=lite?14:36,round=series(n+1,t=>t*TAU),us=series(n+1,t=>t),full=us.map(t=>t*2-1);
    const saddle=lite?trim:finish(0x6c2421,.058,.589,{envMapIntensity:.57});
    const brushed=lite?satin:finish(0x858081,.77,.256);
    if(!lite){saddle.name='oxblood leather';brushed.name='brushed aluminium'}
    const crystal=lite?null:finish(0x99badc,.18,.082,{transparent:true,opacity:.126,envMapIntensity:.84,depthWrite:false});
    if(crystal){crystal.name='projector crystal';crystal.forceSinglePass=true}
    // Weld the bumper's vertical return to the fender, then fair just the
   // cheek's edge loops. Select by station so neither the wheel lip nor the
   // illuminated/painted trim added below can be dragged off its own datum.
   {
     const {p,i}=B.buf(paint),ring=new Map(),owners=new Map(),lookup=[];
     for(let j=0;j<p.length;j+=3){
       const x=p[j],y=p[j+1],z=p[j+2];
       if(z> -1.795||(abs(x)<.51&&z> -2.01)||y<.16||y>.775)continue;
       if(abs(z+2.087)<1e-5&&abs(x)>.78){
         const k=Math.round(x*1e6),mate=ring.get(k);
         if(mate!==undefined&&abs(p[mate+1]-y)<.025)p[j+1]=p[mate+1];
         else ring.set(k,j)
       }
       const key=Math.round(x*1e5)+':'+Math.round(p[j+1]*1e5)+':'+Math.round(z*1e5);
       if(!owners.has(key))owners.set(key,{j,ids:[],to:new Set()});
       const a=owners.get(key);a.ids.push(j);lookup[j/3]=a;
     }
     const link=(a,b)=>{const v=lookup[a],w=lookup[b];if(v&&w&&v!==w){v.to.add(w.j);w.to.add(v.j)}};
     // Stock strips are quads, but isolated triangular trim is allowed too.
     for(let j=0;j<i.length-5;j+=3){
       if(i[j]!==i[j+3]||i[j+2]!==i[j+4])continue;
       link(i[j],i[j+1]);link(i[j+1],i[j+2]);link(i[j+2],i[j+5]);link(i[j+5],i[j]);j+=3
     }
     const verts=[];
     for(const node of owners.values()){
       const j=node.j,x=abs(p[j]),y=p[j+1],z=p[j+2];
       node.f=sm(.682,.821,x)*sm(1.875,2.052,-z)*sm(.204,.317,y)*sm(.662,.49,y);
       // Ease the leading edge around the upper corner, tapering to
       // zero before the bonnet piping, DRL strip and lamp seats.
       const setback=z+2.27-.183*(x/.842)**2;
       node.f+= (lite?.13:.53)*sm(.56,.404,x)*sm(.457,.533,y)*sm(.061,0,setback);
       if(node.f&&node.to.size>2)verts.push(node)
     }
     for(let pass=0;pass<(lite?2:8);pass++){
       for(const v of verts){
         const j=v.j;let a=0,b=0,c=0,w=0;
         for(const k of v.to){
           const x=p[k]-p[j],y=p[k+1]-p[j+1],z=p[k+2]-p[j+2];
           const r=1/max(.004,sqrt(x*x+y*y+z*z));a+=x*r;b+=y*r;c+=z*r;w+=r;
         }
         const e=.76*v.f/w;v.a=p[j]+a*e;v.b=p[j+1]+b*e;v.c=p[j+2]+c*e
       }
       for(const v of verts)for(const j of v.ids){p[j]=v.a;p[j+1]=v.b;p[j+2]=v.c}
     }
   }
    // An exposed windscreen bridge, rolled pillars, brushed surround and mirror.
    const topEdge=full.map(x=>cap(-.234,x,.004));
    B.pipe(ink,topEdge,.032,9);
    B.pipe(paint,full.map(x=>cap(-.25,x,.025)),.017,8);
    B.pipe(satin,full.map(x=>cap(-.247,x,.037)),.004,5);
    if(!lite){
      B.pipe(ink,[[0,1.246,-.247],[0,1.198,-.296],[0,1.173,-.339]],.014,7);
      B.orb(trim,0,1.173,-.333,.129,.037,.025,16);
      B.orb(satin,0,1.175,-.318,.114,.029,.017,16);
      B.grid(ink,31,3,(u,v)=>cap(-.234-.074*v,2*u-1,-.004))
    }
    for(const s of both){
      const ws=series(n+1,t=>lerp(-1.107,-.234,t)),wiper=ws.map(z=>cap(z,s));
      B.pipe(ink,wiper,t=>.031+.008*sm(.64,.018,t),9);
      B.pipe(paint,ws.map(z=>cap(z,s*1.017,.009)),.024,8);
      B.pipe(brushed,ws.map(z=>cap(z,s*.975,.024)),.005,6);
      B.orb(ink,...cap(-.233,s,.002),.03,.031,.031,10);
      const corner=series(19,t=>lerp(-1.108,-.766,t));
      B.rows(paint,corner.map(z=>[cap(z,s),rail(s,z,.25),rail(s,z,.74),rail(s,z,1)]));
      B.pipe(ink,[cap(-.836,s),[s*.754,.79,-.741],[s*.788,.771,-.623]],.023,7);
      // A leather beltline closes the cabin opening. The glass above stays rolled down.
      const lower=series(lite?15:38,t=>lerp(-.794,.821,t));
      const q=(z,dy=0)=>bonnet(s,z,.844,dy);
      B.rows(trim,lower.map(z=>[bonnet(s,z,.884,.006),q(z,.01),[s*.725,q(z)[1]+.006,z],[s*.706,q(z)[1]-.02,z],[s*.710,.615,z]]));
      B.pipe(brushed,lower.map(z=>bonnet(s,z,.879,.009)),.006,6);
      B.pipe(saddle,lower.map(z=>[s*.716,q(z)[1]-.011,z]),.018,8);
      B.rows(ink,lower.map(z=>[bonnet(s,z,.844),[s*.736,q(z)[1]-.024,z],[s*.704,.561,z]]));
      B.rows(saddle,lower.map(z=>[[s*.702,q(z)[1]-.021,z],[s*.738,.608,z],[s*.735,.409,z]]));
      // Individual rollover hoops nestled in the speedster's twin humps.
      const hoop=series(25,t=>[s*.348+.186*cos(PI*t),.899+.262*sin(PI*t)**.765,.624-.031*sin(t*PI)]);
      const loop=[[s*.348+.186,.791,.63],...hoop,[s*.348-.186,.791,.63]];
      B.pipe(ink,loop,.035,9);
      B.pipe(satin,loop.map(([x,y,z])=>[x,y+.009,z+.008]),.027,9);
      B.pipe(saddle,hoop.map(([x,y,z])=>[x,y-.008,z-.014]),.02,8);
    }
    const hump=(x,z)=>.832+.099*bell(abs(x),.354,.226)*bell(z,.756,.32)-.024*sm(.87,1.28,z)+.016*cos(x*3.7);
    B.grid(trim,36,12,(u,v)=>[1.50*u-.75,lerp(.462,.84,v),.565+.035*v]);
    B.grid(paint,48,24,(u,v)=>{const x=(u*2-1)*.791,z=lerp(.64,1.336,v);
      return [x,lerp(hump(x,z),bonnet(Math.sign(x),z,abs(x)/width(z))[1]+.003,sm(1.05,1.331,z)),z]});
    B.rows(saddle,full.map(t=>{const x=.76*t;return [[x,.762,.579],[x,.808,.59],[x,hump(x,.64),.64],[x,hump(x,.663)+.003,.663]]}));
    B.pipe(trim,full.map(t=>[.751*t,hump(.751*t,.674)+.003,.674]),.009);
    // C2 only: form the wing and face in one local die. The optical station is
    // orthonormal (v = up the fender, d = out toward the sky); the same die
    // presses a pocket into the existing lacquer before seating the lens in it.
    const up=.656,fwd=sqrt(1-up*up),xc=.667,yc=.639,zc=-1.994;
    const lensW=v=>.152*(1-.125*v),lensX=v=>xc+.053*v;
    const exponent=v=>3.65-1.62*sm(-.95,.65,v);
    const rimHeight=(u,v)=>.022-.017*u-.012*u*u-.011*v*v+.001*u*v;
    const fascia=(x,y)=>{
      const k=sm(.355,.82,x);
      return .024*bell(y,.417+.007*k,.082)+.009*bell(y,.437,.03)
        -.008*sm(.428,.572,y)-.015*k*sm(.312,.547,y);
    };
    const sculpt=([x,y,z])=>{
      if(z>-1.58||y<.15||y>.955)return [x,y,z];
      const ax=abs(x),span=sm(-1.64,-2.082,z),corner=sm(.52,.85,ax);
      const heel=sm(.155,.213,y);
      const roll=sm(.44,.531,y)*span;
      const crown=(.014*bell(ax,.375,.21)+.001*bell(ax,0,.26)-.008*corner)*roll;
      const rise=sm(.23,.49,y);
      y+=crown;
      z-=span*heel*(fascia(ax,y)+.005*bell(y,.264,.058)+.004*rise);
      const v=((y-yc)*up+(z-zc)*fwd)/.181;
      const u=(ax-lensX(v))/max(.081,lensW(v)),p=exponent(v);
      const r=(abs(u)**p+abs(v)**p)**(1/p);
      if(r<1.88&&y>.375){
        const surf=(y-yc)*fwd-(z-zc)*up;
        const target=rimHeight(u,v)-(lite?.049:.033)*sm(lite?1.19:1.085,.81,r);
        const w=sm(1.81,1.077,r)*sm(.375,.48,y)*sm(.949,.846,ax);
        const delta=(target-surf)*w;
        y+=fwd*delta;z-=up*delta;
      }
      return [x,y,z]
    };
    // The shell's corner and wing use the same x,z station but a slightly
    // different interpolation of y. Weld their common edge before pressing it.
    const lacquer=B.sets.get(paint).p,edge=new Map();
    for(let i=0;i<lacquer.length;i+=3){
      if(abs(lacquer[i+2]+2.087)>.00001||abs(lacquer[i])<.78)continue;
      const k=Math.round(lacquer[i]*1e6),j=edge.get(k);
      if(j!==undefined&&abs(lacquer[i+1]-lacquer[j+1])<.024)lacquer[i+1]=lacquer[j+1];
      else edge.set(k,i);
    }
    for(let i=0;i<lacquer.length;i+=3){
      if(lacquer[i+2]>-1.58||lacquer[i+1]<.15)continue;
      const pt=sculpt([lacquer[i],lacquer[i+1],lacquer[i+2]]);
      lacquer[i]=pt[0];lacquer[i+1]=pt[1];lacquer[i+2]=pt[2]
    }
    const face=(x,y,d=0)=>end(-1,x,y,d+fascia(abs(x),y));
    const path=series(lite?33:73,t=>TAU*t);
    // Three pressure inlets with printable rolled returns. The inner walls
    // and folded blades occupy different depth stations behind the leading lip.
    function duct(s){
      const outer=s!==0;
      const profile=(u,v,d)=>{
        const w=outer?.192-.011*v:.336-.029*v;
        const x=outer?(s*(.594-.031*v+w*u)):w*u;
        const y=outer?.276+.088*v+.005*u+.006*u*u:.248+.069*v-.002*u*u;
        return face(x,y,d);
      };
      const ring=(r,d)=>path.map(a=>{
        const m=outer?4.6:5.6,k=r/(abs(cos(a))**m+abs(sin(a))**m)**(1/m);
        return profile(k*cos(a),k*sin(a),d)
      });
      B.rows(meshCore,[.001,.26,.49,.74,.93].map(r=>ring(r,.023)));
      B.rows(air,[ring(.928,.023),ring(.937,.039),ring(.955,.053)]);
      B.rows(ink,[ring(.955,.053),ring(.976,.058),ring(1,.059)]);
      B.rows(paint,[ring(1,.059),ring(1.021,.058),ring(1.048,.052),ring(1.096,.031),ring(1.157,.006),ring(1.18,-.009)]);
      const levels=outer?[-.456,-.008,.435]:[-.35,.34];
      for(const y of levels){
        const edge=.934*(1-(abs(y)/.934)**(outer?4.6:5.6))**(1/(outer?4.6:5.6));
        const run=series(lite?8:19,t=>(t*2-1)*edge);
        B.rows(air,run.map(x=>[profile(x,y+.118,.027),profile(x,y+.029,.048),profile(x,y-.026,.048),profile(x,y-.042,.034)]));
        if(!lite)B.rows(outer?satin:air,run.map(x=>[profile(x,y+.038,.048),profile(x,y+.012,.049),profile(x,y-.007,.0485)]))
      }
      if(!lite){
        for(const u of outer?[-.55,.563]:[-.7,-.355,0,.355,.7]){
          B.rows(air,series(9,t=>{const v=(t*2-1)*.86;
            return [profile(u-.017,v,.023),profile(u-.013,v,.030),profile(u+.018,v,.029),profile(u+.02,v,.023)]
          }))
        }
      }
    }
    // Smooth the diagonal of the shared shell radius over this wing alone.
    // Counterform along its 45-degree normal, retaining the production deck
    // and lateral extents outside this part. This also keeps lenses circular.
    const soften=()=>{
      for(const {p} of B.sets.values())for(let i=0;i<p.length;i+=3){
        const x=abs(p[i]),y=p[i+1],z=p[i+2];
        if(x<=.49||z>=-1.78||y<.199||y>.905)continue;
        const blend=sm(.49,.742,x)*sm(1.76,1.93,-z)*sm(.199,.409,y)*sm(.905,.814,y);
        const delta=(x+z+1.245)*.70711;
        const shift=.223*(sqrt(delta*delta+.0106)-abs(delta))*blend;
        p[i]+=Math.sign(p[i])*shift;p[i+2]-=shift
      }
    };
    duct(0);
    for(const s of both){
      duct(s);
      // Secondary running light, integrated in a shallow stamped pocket.
      const daylight=(t,v,d)=>{
        const x=.437+.304*t-.005*v;
        return face(s*x,.392+.017*t+.0125*v*(.5+.5*sin(t*PI)),d);
      };
      const led=series(lite?9:20,t=>t);
      B.rows(ink,led.map(t=>[daylight(t,-1.3,.01),daylight(t,-1,.036),daylight(t,1,.035),daylight(t,1.3,.007)]));
      B.rows(brushed,led.map(t=>[daylight(.034+.923*t,-.69,.0365),daylight(.034+.923*t,.62,.037)]));
      B.rows(drl,led.map(t=>[daylight(.067+.856*t,-.42,.038),daylight(.067+.856*t,.27,.038)]));
      if(!lite){
        for(const k of [0,1])B.panel(ink,[daylight(k,-1,.036),daylight(k,1,.035),daylight(k,1,.002),daylight(k,-1,.002)]);
        for(const x of [.319,.79]){
          const washer=(r,d)=>series(17,t=>face(s*(x+r*cos(t*TAU)),.415+.017*x+r*sin(t*TAU),d));
          B.rows(trim,[washer(.008,.020),washer(.0099,.020)]);
          B.rows(paint,[washer(.0002,.0203),washer(.0065,.0206),washer(.008,.020)]);
        }
      }
      // Tapered aero shoe; leave a continuous painted apron below the intakes.
      const lip=us.map(t=>{
        const x=.828*t*s,k=sm(.21,.769,t),y=.122-.006*k+.011*t**8;
        return [end(-1,x,y+.032,.026),end(-1,x,y+.012,.067+.008*k),end(-1,x,y,.074+.01*k),
                end(-1,x,y-.012,.071+.011*k),end(-1,x,y-.014,-.043)]
      });
      B.rows(trim,lip);if(!lite)B.pipe(air,lip.map(v=>v[2]),.0024,5);
      // One recessed projector and a lateral, ribbed reflector under a single
      // continuous glass cover. No independent spheres sitting on the fender.
      const glassP=(u,v,lift=0)=>{
        const d=rimHeight(u,v)+lift;
        return [s*(lensX(v)+lensW(v)*u),yc+.181*up*v+fwd*d,zc+.181*fwd*v-up*d];
      };
      const lens=(a,r,h=0)=>{
        let u=cos(a),v=sin(a),d=r;
        for(let i=0;i<3;i++){
          const p=exponent(v*d);d=r/(abs(u)**p+abs(v)**p)**(1/p)
        }
        return glassP(u*d,v*d,h)
      };
      const loop=(r,h=0)=>path.map(a=>lens(a,r,h));
      B.rows(trim,[loop(1.008,.0025),loop(1.019,.0016),loop(1.018,-.004),loop(.974,-.022),loop(.901,-.039)]);
      B.rows(ink,[loop(.874,-.012),loop(.933,.001),loop(.955,.004),loop(.99,.004),loop(1.011,.0025)]);
      B.rows(optic,[.001,.28,.565,.77,.894].map(r=>loop(r,-.018+.008*r*r)));
      B.rows(satin,[loop(.879,-.008),loop(.895,-.002),loop(.917,-.0005)]);
      const rim=series(lite?14:37,t=>TAU*t);
      const optical=(a,r,h)=>{
        const v=.087+r*(.384*sin(a)+.057*cos(a));
        const u=(.019+r*(.051*cos(a)+.004*sin(a))-.053*v)/lensW(v);
        return glassP(u,v,h)
      };
      const eye=(r,h)=>rim.map(a=>optical(a,r,h));
      B.rows(ink,[eye(1.244,-.018),eye(1.095,.001),eye(.865,-.001)]);
      B.rows(brushed,[eye(1.055,.001),eye(.983,.0055),eye(.897,.005),eye(.814,-.003)]);
      B.rows(bright,[eye(.827,-.003),eye(.755,.001),eye(.694,-.003)]);
      B.rows(brushed,[eye(.694,-.003),eye(.634,-.003),eye(.583,-.006)]);
      B.rows(optic,[eye(.586,-.006),eye(.49,.002),eye(.33,.008),eye(.216,.009),eye(.001,.010)]);
      B.rows(drl,[eye(.787,.0014),eye(.731,.0014)]);
      const slit=(t,v,h)=>glassP(-.789+.471*t-.017*v,-.193+.145*v+.119*t,h);
      const strip=series(lite?5:12,t=>t);
      B.rows(lite?brushed:air,strip.map(t=>[slit(t,-.92,-.012),slit(t,.963,-.012)]));
      if(!lite){
        for(let j=0;j<6;j++){
          const v=-.84+j*.317;
          B.rows(j===3?bright:brushed,strip.map(t=>[slit(t,v,-.008),slit(t,v+.125,-.003),slit(t,v+.21,-.006)]))
        }
        const glint=series(13,t=>t*1.48+.714);
        B.rows(satin,[.354,.402].map(r=>glint.map(a=>optical(a,r,.009))));
        for(let j=0;j<12;j++){
          const a=TAU*j/12;
          B.rows(bright,[.972,1.018].map(r=>[a,a+.16].map(theta=>optical(theta,r,.0059))))
        }
      }
      const trace=series(lite?12:32,t=>-2.624+t*2.486);
      B.rows(air,[.703,.817].map(r=>trace.map(a=>lens(a,r,-.003))));
      B.rows(drl,[.736,.792].map(r=>trace.map(a=>lens(a,r,.001))));
      if(!lite){
        B.rows(crystal,[.001,.25,.454,.656,.84,.946,.99].map(r=>loop(r,.004+.018*(1-r*r))));
      }
      const hood=(z,u,h)=>{const p=sculpt(bonnet(s,z,u));p[1]+=h;return p};
      const shut=us.map(t=>hood(lerp(-2.126,-1.108,t),.448+.192*t-.016*sin(t*PI),lite?.013:.0064));
      B.pipe(air,shut,lite?.0021:.00195,5);
      // The door-side intake is formed by a returned lip and four internal vanes.
      const scoop=(t,r,d=0)=>{
        const a=cos(t),b=sin(t),z=.754+r*(.114*a-.062*b);
        return side(s,z,.449+.285*r*b+.017*a,.017+d);
      };
      const vent=(r,d)=>round.map(t=>scoop(t,r,d));
      B.rows(grille,[vent(.01,.003),vent(.45,.005),vent(.84,.007),vent(.934,.012)]);
      B.rows(trim,[vent(.935,.012),vent(.950,.023),vent(.979,.031)]);
      B.rows(paint,[vent(.977,.031),vent(1.04,.024),vent(1.107,.006),vent(1.12,-.021)]);
      if(!lite)for(let j=0;j<6;j++){
        const v=(j-2.5)*.268,dx=.094*sqrt(1-v*v);
        B.rows(air,series(11,t=>{
          const z=.754-.062*v+dx*(2*t-1),a=.449+.285*v+.016*(2*t-1);
          return [side(s,z,a-.024,.026),side(s,z,a,.037),side(s,z,a+.007,.033)]
        }))
      }
      // Rear vent covers and soft luggage lid crease.
      for(let j=0;j<5;j++){
        const z=1.366+.038*j;
        B.pipe(trim,series(20,t=>bonnet(s,z+.024*t*t,.106+.431*t,.005)),.009,6)
      }
      B.pipe(air,us.map(t=>bonnet(s,lerp(1.294,2.226,t),.622+.049*t,.004)),.0028,5)
    }
    // Rounded, flush bonnet shut line and a small, two-tone C2 chevron.
    const cowl=(u,z,b=0)=>sculpt(bonnet(u<0?-1:1,z,abs(u),b));
    const leading=full.map(t=>cowl(.448*t,-2.197+.016*t*t+.055*t**10,lite?.011:.0042));
    B.pipe(air,leading,lite?.0027:.00195,5);
    if(!lite){
      for(const s of both){
        const mark=(t,z,h)=>cowl(s*t,z,h);
        B.rows(brushed,[[mark(0,-2.129,.004),mark(.033,-2.105,.004),mark(.027,-2.13,.004),mark(0,-2.152,.004)],
          [mark(0,-2.129,.008),mark(.033,-2.105,.008),mark(.027,-2.13,.008),mark(0,-2.152,.008)]]);
        B.panel(bright,[mark(0,-2.129,.008),mark(.033,-2.105,.008),mark(.027,-2.13,.008),mark(0,-2.152,.008)]);
        B.panel(air,[mark(0,-2.133,.009),mark(.027,-2.115,.009),mark(.022,-2.13,.009),mark(0,-2.145,.009)]);
      }
    }
    soften();
    // Clean rear graphic: C2 only — form the short rear cap from a single
    // transverse section. The shoulder turns the lenses into the quarter;
    // every optical and bumper layer shares that same datum in metres.
    const {spline}=K;
    // A dark scallop frames each bank of vents between the roll hoops and
    // luggage lid. The blade roots terminate on the bezel, not in bare paint.
    for(const s of both){
      const vent=(u,v,d)=>{
        const w=.32+.228*u, z=1.404+.171*v+.024*(.5+.5*u)**2;
        return bonnet(s,z,w,d);
      };
      const throat=(r,h)=>series(lite?21:53,t=>{
        const a=TAU*t,u=cos(a),v=sin(a);
        return vent(r*Math.sign(u)*abs(u)**.31,r*Math.sign(v)*abs(v)**.41,h);
      });
      B.rows(air,[throat(1.09,-.008),throat(1.044,.005),throat(1.019,.008),throat(1,.008)]);
      B.rows(grille,[throat(1,.008),throat(.92,.008),throat(.69,.008),throat(.32,.008),throat(.01,.007)]);
      if(!lite)for(let j=0;j<5;j++){
        B.grid(satin,19,1,(u,v)=>bonnet(s,1.366+.038*j+.024*u*u+.003*v,.106+.431*u,.014))
      }
    }
    const stations=series(lite?18:48,t=>1.19*t);
    const cols=stations.slice(1).reverse().map(t=>-t).concat(stations);
    const cornerX=[[.62,.62],[.72,.72],[.79,.79],[.86,.853],[.93,.898],[1,.920],[1.09,.937],[1.19,.955]];
    const cornerZ=[[.62,-.061],[.72,-.083],[.79,-.104],[.86,-.14],[.93,-.195],[1,-.26],[1.09,-.349],[1.19,-.445]];
    const swage=[[.117,.018],[.17,.032],[.237,.048],[.31,.056],[.362,.068],[.411,.068],
                 [.472,.057],[.536,.055],[.582,.044],[.608,.04],[.649,.047],[.703,.048],
                 [.736,.041],[.748,.037],[.759,.047],[.783,.06],[.798,.057],[.814,.039]];
    const aft=(x,y,d=0)=>{
      const a=abs(x),s=x<0?-1:1,flank=sm(.66,1.01,a),wrap=sm(.93,1.19,a);
      const flare=flank*(.018*bell(y,.469,.195)-.024*sm(.285,.121,y)-.009*sm(.726,.822,y));
      let X=a<.62?a:spline(cornerX,a),Z=a<.62?-.159*a*a:spline(cornerZ,a);
      const recess=sm(.353,.248,a)*sm(.365,.415,y)*sm(.581,.545,y);
      const shape=spline(swage,y)+.014*sm(.221,.404,a)*bell(y,.416,.112);
      let p=[s*(X+flare+d*flank*.83),y+(.008*bell(a,.661,.245)-.046*sm(.789,1.075,a))*sm(.527,.808,y),
        2.27+Z+lerp(shape,.038-Z,recess)+d*(1-.61*flank)];
      if(wrap>0){
        const z=2.236-(a-.93)*1.22;
        p=lerp3(p,side(s,z,(.814-y)/.674,-.008*sm(1.126,1.19,a)),wrap);
      }
      return p
    };
    const skins=lite?[.139,.19,.3,.385,.429,.533,.597,.692,.747,.782,.807,.814]:
       [.139,.168,.218,.261,.289,.316,.339,.365,.388,.408,.422,.451,.483,.518,.533,.545,
        .563,.58,.602,.62,.653,.694,.72,.735,.747,.756,.769,.783,.797,.807,.814];
    // A shallow plate pocket surrounds the existing number plaque.
    B.rows(paint,cols.map(x=>{
      const a=abs(x),s=x<0?-1:1,top=aft(x,.814),pts=skins.map(y=>aft(x,y));
      const rootZ=2.047-.12*sm(.81,1.19,a),q=min(.998,abs(top[0])/width(rootZ));
      const base=bonnet(s,rootZ,q,-.006),rise=.007*(1-sm(.75,.99,a));
      // Ease the integrated kick into the existing deck rather than adding a fin.
      for(const t of (lite?[.28,.7,1]:[.055,.14,.25,.4,.58,.74,.88,1])){
        let p=lerp3(top,base,t);
        p[1]=lerp(top[1],base[1],sm(.04,.994,t))+rise*(1-(1-t)**8)*(1-t)**2;
        pts.push(p)
      }
      return pts
    }));
    const band=(m,a,b,y0,y1,d,k=lite?8:21)=>{
      const at=(p,u)=>typeof p==='function'?p(u):p;
      B.grid(m,k,1,(u,v)=>aft(lerp(a,b,u),lerp(at(y0,u),at(y1,u),v),at(d,u)))
    };
    const wave=(u)=>.0045*(2*u-1)**2;
    const bar=(m,a,b,y,h,d,k)=>band(m,a,b,t=>y+wave(t),t=>y+h+wave(t),d,k);
    bar(ink,-.385,.385,.639,.063,.006);
    bar(optic,-.378,.378,.643,.054,.009);
    bar(satin,-.365,.365,.691,.003,.011);
    bar(air,-.357,.357,.642,.004,.011);
    // A hairline third brake indication is nested below the integrated deck.
    bar(ink,-.27,.27,.747,.017,.006);
    bar(ruby,-.262,.262,.75,.011,.009);
    bar(hi,-.255,.255,.751,.009,.011);
    if(!lite){
      // Seven inlaid metal glyphs spell the marque; untextured, no extra draw call.
      const letters=[[[0,0,0,1,.5,.37,1,1,1,0]],[[.5,0,.5,1]],[[0,0,0,1,1,0,1,1]],
        [[1,.87,.87,1,.13,1,0,.85,0,.14,.13,0,.87,0,1,.14,1,.45,.58,.45]],
        [[1,1,.12,1,0,.89,0,.65,.11,.56,.89,.46,1,.36,1,.1,.89,0,0,0]],
        [[0,0,0,1],[1,0,1,1],[0,.51,1,.51]],[[0,0,.465,1,.535,1,1,0],[.223,.38,.777,.38]]];
      letters.forEach((g,j)=>g.forEach(v=>{
        const p=[];for(let k=0;k<v.length;k+=2)p.push(aft(.068*(j-3)+.023*(v[k]-.5),.655+.026*v[k+1]+.00015*(j-3)**2,.015));
        B.pipe(bright,p,.0021,4)
      }));
    }
    const angles=series(lite?21:49,t=>TAU*t);
    const roundSq=(v,h)=>Math.sign(v)*abs(v)**h;
    for(const s of both){
      const light=(u,v,d=0)=>{
        const q=u*2-1;
        const x=.616+.261*q+v*(.023-.011*q),y=.666+.018*q-.01*(1-q*q)
             +(.055+.009*(1-q*q)-.008*q)*v;
        return aft(s*x,y,d+.0035*(1-q*q)*(1-v*v))
      };
      const lens=(r,d)=>angles.map(a=>light(.5+.5*r*roundSq(cos(a),.61),r*roundSq(sin(a),.58),d));
      // Painted roll-in, gasket, bevel, optical recess & clear outer canopy.
      B.rows(paint,[lens(1.155,-.011),lens(1.096,.003),lens(1.039,.009),lens(1.019,.008)]);
      B.rows(ink,[lens(1.026,.009),lens(.994,.012),lens(.963,.012),lens(.941,.004)]);
      B.rows(optic,[lens(.976,.012),lens(.85,.012),lens(.57,.013),lens(.226,.014),lens(.003,.015)]);
      B.rows(ruby,[lens(.965,.014),lens(.915,.018),lens(.804,.018),lens(.77,.016)]);
      B.rows(tail,[lens(.917,.019),lens(.80,.019)]);
      const line=(m,u0,u1,v,h,d,k=lite?3:7,slope=0)=>B.grid(m,k,1,(a,b)=>light(lerp(u0,u1,a)+(b-.5)*slope,v+h*b,d));
      line(ruby,.1,.889,-.169,.115,.018,lite?7:16);
      line(tail,.102,.872,-.095,.063,.02,lite?7:16);
      for(const i of [0,1])for(const j of [-1,1]){
        const a=.411+i*.214, v=j>0?.16:-.547;
        line(ruby,a,a+.183,v,.37,.018,4,.023);
        line(hi,a+.008,a+.17,v+.061,.23,.021,4,.019);
        // Side-lit crystal edges frame the brake faces, never mask them.
        if(!lite)line(tail,a+.011,a+.164,v+(j>0?.192:.062),.099,.0196,4,.009);
        if(!lite)for(let k=1;k<=3;k++)line(optic,a+k*.046,a+k*.046+.005,v,.368,.022,1,.023)
      }
      if(!lite){
        line(satin,.139,.359,-.5,.256,.019);
        line(bright,.151,.345,-.31,.051,.021);
        line(reverseLight,.144,.35,-.488,.231,.024);
        B.rows(crystal,[lens(.974,.015),lens(.861,.025),lens(.641,.032),lens(.351,.035),lens(.002,.036)]);
      }
      // Inset corner reflectors sit in a tapered relief, not on proud studs.
      const refl=(u,b,d)=>aft(s*(.561+.296*u),.351+.034*u+.009*u*u+b*(.003+.015*sin(PI*u)**.37),d);
      B.grid(ink,lite?7:16,1,(u,v)=>refl(u,2*v-1,.007));
      B.grid(ruby,lite?7:16,1,(u,v)=>refl(.027+.946*u,(2*v-1)*.63,.01));
      // Stainless oval finishers on a central black plinth. Stepped wall
      // and dark throat stay behind the bumper's lower projection.
      const oval=(r,z)=>angles.map(a=>[s*(.078+.067*r*roundSq(cos(a),.8)),.212+.041*r*roundSq(sin(a),.8),
        2.27+z+.004*sin(a)-.004*cos(a)]);
      B.rows(satin,[oval(1.178,.052),oval(1.14,.083),oval(1.065,.101),oval(.951,.105)]);
      B.rows(brushed,[oval(1.081,.1),oval(1.048,.105),oval(.934,.106),oval(.86,.095)]);
      B.rows(ink,[oval(.908,.103),oval(.791,.091),oval(.741,.075),oval(.03,.074)]);
      if(!lite){
        B.rows(bright,[oval(1.025,.106),oval(.976,.107)]);
        B.rows(air,[oval(.82,.096),oval(.787,.088)]);
      }
    }
    // Baleen-shaped lower tunnel: return the paint onto the air curtain
    // and carry the graphite undertray to the stock side shoe.
    const under=series(lite?35:79,t=>2*t-1);
    const topY=x=>.269+.022*bell(abs(x),0,.217)+.068*sm(.346,.79,abs(x))-.154*sm(.817,1.002,abs(x));
    const apron=(x,y,d)=>{
      const a=abs(x),s=x<0?-1:1;
      const f=sm(.876,1,a), p=a*.923+.241*f, q=aft(s*p,y,d*(1-.62*f));
      const returnLip=sm(.748,.91,p)*sm(1.137,.98,p)*sm(.253,.145,y);
      q[0]+=s*(.014*returnLip+.009*sm(.846,1,a));
      q[2]+=.049*returnLip;
      return q
    };
    const rows=under.map(x=>{
      const y=topY(x),h=.01*sm(.64,1,abs(x)),v=sm(.881,1,abs(x));
      return [apron(x,y+.036,-.009),apron(x,y+.021,.003),apron(x,y+.007,.014),apron(x,y,.014),
        apron(x,y-.012,.006),apron(x,.202+h-.041*v,.013),apron(x,.165+h-.022*v,.026),apron(x,.14+h-.01*v,.049),
        apron(x,.113+h,.062),apron(x,.108+h,-.085)]
    });
    B.rows(paint,rows.map(a=>a.slice(0,4)));
    B.rows(trim,rows.map(a=>a.slice(3,8)));
    B.rows(air,rows.map(a=>a.slice(7,10)));
    if(!lite)B.pipe(satin,rows.map(a=>a[7]),.003,4);
    for(const s of both){
      B.panel(trim,rows[s<0?0:rows.length-1].slice(3));
      const slot=(u,v,d)=>{
        const x=.262+.599*u;
        return apron(s*(x+.017*v),topY(x)-.022-(.041+.024*u)*v,d)
      };
      if(!lite){
        B.grid(meshCore,19,3,(u,v)=>slot(u,v,.024));
        B.grid(satin,19,1,(u,v)=>slot(u,.931+.069*v,.026))
      }
      for(const o of [.267,.444,.629]){
        const x=s*o;
        const fin=[[.243,.026],[.203,.042],[.126,.082],[.117,.083],[.113,.076],[.111,-.013],[.201,-.001]];
        const edge=b=>fin.map(([y,d])=>apron(x+b+s*(.223-y)*.139,y,d));
        const l=edge(-.008),r=edge(.008);
        B.panel(ink,l);B.panel(ink,r);
        B.rows(satin,[l.concat([l[0]]),r.concat([r[0]])])
      }
    }
  }
};
})(window);

