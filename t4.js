/* MISTBAY | SUNDIAL T4
 * A long-roof fastback: split-Y forged wheels, trailing-daylight apertures,
 * curved quad projector arrays and a flush lip. Original generated geometry.
 */
(function(G){
'use strict';
const {min,max,sin,cos,abs,sqrt,sign}=Math,signPow=(x,e)=>sign(x)*abs(x)**e;
const coach={
 base:'ev',sx:1.02,sy:1.08,sz:1.09,wscl:1.05,name:'SUNDIAL T4',plate:'SUNDIAL T4',color:0xfffcf4,alloys:0x697685,
 screenStart:-1.167,screenEnd:2.035,roofEnd:1.031,windowStart:-1.008,windowEnd:1.473,
 profile({widths,crown,ridge,roofline,roofwidth}){
   widths.splice(0,widths.length,[-2.27,.842],[-2.144,.89],[-1.73,.943],[-1.38,.961],[-.952,.948],[-.673,.92],[.19,.926],[.715,.941],[1.322,.981],[1.748,.965],[2.067,.936],[2.27,.873]);
   // Keep the two light pods distinct, but extend the long hood across them.
   crown.splice(0,crown.length,[-2.27,.565],[-2.145,.630],[-1.918,.706],[-1.55,.761],[-1.17,.774],[-.86,.787],[-.28,.789],[.8,.798],[1.26,.806],[1.76,.83],[2.11,.823],[2.27,.793]);
   ridge.splice(0,ridge.length,[-2.27,.581],[-2.13,.664],[-1.92,.753],[-1.57,.807],[-1.354,.823],[-1.273,.810+1.035*(.841-.810)/1.116],[-.903,.808],[-.238,.810],[.48,.837],[.952,.865],[1.33,.879],[1.75,.867],[2.038,.844],[2.27,.797]);
   roofline.splice(0,roofline.length,[-1.167,.749],[-1.04,.823],[-.803,.949],[-.536,1.12],[-.25,1.254],[.043,1.308],[.425,1.322],[.81,1.308],[1.03,1.268],[1.29,1.189],[1.54,1.069],[1.785,.934],[1.991,.831],[2.035,.804]);
   roofwidth.splice(0,roofwidth.length,[-1.167,.798],[-.792,.752],[-.352,.693],[.067,.679],[.57,.682],[.926,.681],[1.27,.655],[1.58,.621],[2.035,.557])
 },
 spokes({W,p,w,s,e,lite,alloys,bright,ink,trim,caliper}){
   for(let j=0;j<10;j++){
     const q=j/10;
     for(const h of [-1,1]){
       const body=[[.048,-.021,.022,.001],[.106,-.006,.012,.004],[.137,.005,.008,.005],[.191,.004,.006,.012],[.221,.009,.0059,.021],[.244,.009,.005,.021]];
       const profile=(m,d)=>body.map(([r,x,b,u])=>p(w+x+d,r,q+m*b+u*h));
       W.rows(alloys,[profile(-1,-.015),profile(-.91,.001),profile(.85,.002),profile(1,-.016)]);
       if(!lite)W.rows(bright,[profile(-.87,.0018),profile(-.029,.0032)]);
     }
     if(!lite&&j%2===0){
       const o=p(w-.008,.044,q);W.orb(ink,...o,.01,.01,.01,8);
       W.orb(bright,o[0]+s*.007,o[1],o[2],.005,.006,.006,7)
     }
   }
 },
 details(K){
   const {B,shell,lite,paint,trim,ink,satin,bright,glass,optic,ruby,drl,tail,hi,reverseLight,
     grille,air,meshCore,caliper,alloys,cap,rail,bonnet,side,width,peak,top,warp,end,stripe,line,
     port,series,both,sm,lerp,lerp3,spline,clamp,bell,TAU,PI,finish,T}=K;
   if(!lite){paint.roughness=.279;paint.metalness=.536;paint.clearcoat=.905;paint.clearcoatRoughness=.122;glass.opacity=.364}
   caliper.color.setHex(0xb92d1e);
   const rings=series(lite?23:53,t=>TAU*t),road=series(lite?17:41,t=>t),half=road.map(t=>t*2-1);
   const bead=(m,fn,r,n=5,p=road)=>B.pipe(m,p.map(fn),r,lite?4:n);
   const rising=(s,a1,a2,y,d=.04)=>road.map(t=>end(-1,s*lerp(a1,a2,t),y+.008*sin(PI*t)+.007*t,d));
   const metal=lite?bright:finish(0x9aabba,.79,.20,{envMapIntensity:.95});
   metal.name=lite?metal.name:'T4 · polished sill';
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
   // SUNDIAL T4 | A shallow, outboard matrix light over a single lower splitter.
   // Sink the centre of the curved stock valance before forming the three ducts.
   // Only coordinates inside the forward skin are touched, never the arch or wheel.
   const skin=B.buf(paint).p;
   for(let i=0;i<skin.length;i+=3){
     const x=abs(skin[i]),y=skin[i+1],z=skin[i+2];
     if(x<.84&&y>.172&&y<.443&&z< -2.07){
       const fade=sm(.172,.222,y)*sm(.408,.338,y)*sm(.831,.723,x);
       skin[i+2]+=.022*fade;
     }
   }
   const steps=series(lite?9:18,t=>t), rimAngles=series(lite?25:57,t=>TAU*t);
   for(const s of both){
     const face=(x,y,d)=>end(-1,s*x,y,d);
     // Handed rounded cooling tunnels, not dark decals. The bottom and outer
     // corners return into the stock shoe; the centre is set back at eye level.
     for(const outer of [false,true]){
       const map=(a,b,d)=>{
         const x=outer?.610+.171*a+.027*b-.009*a*b:.368*a*(1+.111*b);
         const y=outer?.299+.117*b+.010*a+.005*a*b:.272+.089*b+.004*(a*a);
         const drop=.013*sm(.187,.252,y)*sm(.412,.337,y)*sm(.752,.658,x);
         return face(x,y,d-drop*sm(.031,.012,d));
       };
       const cut=(a,r,d)=>map(signPow(cos(a),outer?.43:.31)*r,signPow(sin(a),.424)*r,d);
       // Centre halves terminate exactly on the car's centreline.
       const edge=(r,d)=>rimAngles.map(a=>cut(outer?a:a*.5-PI/2,r,d));
       const shaft=edge(.878,.018);
       B.rows(grille,[edge(.0001,.020),edge(.36,.020),edge(.67,.020),shaft]);
       B.rows(grille,[shaft,edge(.902,.029),edge(.932,.043)]);
       B.rows(air,[edge(.932,.043),edge(.956,.052)]);
       B.rows(optic,[edge(.956,.052),edge(.99,.054),edge(1,.051)]);
       B.rows(paint,[edge(1,.051),edge(1.026,.048),edge(1.065,.032),edge(1.096,.012),edge(1.103,-.004),edge(1.125,-.034)]);
       for(let j=0;j<3;j++){
         const v=outer?-.541+.39*j:-.514+.505*j;
         const rib=(t,h,d)=>map(lerp(outer?-.907:0,.908,t),v+h,d);
         B.rows(grille,steps.map(t=>[rib(t,.119,.022),rib(t,.041,.041),rib(t,-.025,.043),rib(t,-.045,.024)]));
         B.rows(air,steps.map(t=>[rib(t,.046,.041),rib(t,-.032,.044)]));
         if(!lite&&j===1)B.pipe(metal,steps.map(t=>rib(t,.022,.044)),.0014,4);
       }
       if(outer){
         // The longitudinal DRL sits INSIDE the black throat. Its machined
         // upper facet and dark underside wrap back into the corners.
         const railPt=(t,h,d)=>map(lerp(-.895,.89,t),.642+.05*sin(PI*t)+h,d-.011*(2*t-1)**4);
         B.rows(optic,steps.map(t=>[railPt(t,.149,.023),railPt(t,.114,.048),railPt(t,-.073,.049),railPt(t,-.11,.015)]));
         B.rows(drl,steps.map(t=>[railPt(t,.034,.050),railPt(t,.040+.067*sin(PI*t)**.38,.051)]));
         if(!lite)B.pipe(metal,steps.map(t=>railPt(t,-.062,.049)),.002,4);
       }else if(!lite){
         for(const q of [.31,.704])B.rows(ink,[-.01,.01].map(a=>steps.map(t=>map(q+a,-.87+t*1.74,.024))));
       }
     }
     // Thin shadow slot above the wide main duct, one horizontal ribbon below.
     const bridge=(u,v,d)=>face(.396*u,.425+.002*u*u+v*.0145*sqrt(max(0,1-u**12)),d-.020*u**32);
     B.rows(grille,road.map(t=>[bridge(t,-1,.0185),bridge(t,1,.0185)]));
     B.rows(trim,road.map(t=>[bridge(t,-1.09,.024),bridge(t,-1,.0185),bridge(t,1,.0185),bridge(t,1.06,.026)]));
     B.rows(paint,road.map(t=>[bridge(t,1.06,.026),bridge(t,1.21,.024),bridge(t,2.66,-.006)]));
     if(s>0){
       const across=series(road.length*2-1,t=>2*t-1);
       B.rows(paint,across.map(t=>[bridge(t,-1.09,.024),bridge(t,-1.43,.021),
         bridge(t,-2.25,.019),bridge(t,-3.75,.012),bridge(t,-4.53,-.001)]))
     }
     const lip=road.map(t=>{
       const x=.828*t,y=.140+.015*t**3;
       return [face(x,y+.043,.013),face(x,y+.027,.076),face(x,y+.014,.080),face(x,y-.004,.078),face(x,y-.031,.070),face(x*.96,y-.045,-.045)]
     });
     B.rows(trim,lip.map(row=>row.slice(0,3)));B.rows(optic,lip.map(row=>row.slice(2)));
     B.rows(satin,lip.map(row=>[lerp3(row[2],row[3],.56),row[3]]));
     const wrap=series(lite?5:12,t=>{
       const z=-2.267+.498*t;
       const a=side(s,z,1),b=lip[lip.length-1];
       return b.map(([x,y,k],i)=>[lerp(x,a[0]+s*[-.010,.026,.039,.044,.046,-.015][i],sm(0,.68,t)),y+(.012-.017*i)*t*.38,lerp(k,a[2],t)])
     });
     B.rows(trim,wrap.map(r=>r.slice(0,3)));B.rows(optic,wrap.map(r=>r.slice(2)));
     B.panel(trim,wrap[wrap.length-1]);
     if(!lite)B.pipe(satin,lip.concat(wrap.slice(1)).map(r=>r[3]),.0026,4);
     // A pressured-glass bonnet lens: short return around the ridge, narrow
     // shoulder at its inner tip and flattened front-facing matrix cells.
     const pod=(u,v,d=0)=>{
       const q=.757+.171*u+.022*v-.006*u*v;
       const z=-2.102-.012*u+.132*v+.052*u*u+.007*u*v;
       // Lower-density wing triangles span the lens pocket; give the
       // complete optical stack its own shared installation allowance.
       const lift=d+(lite?.009:.001);
       const h=bonnet(s,z,q,lift*.82);h[2]-=lift*.53;return h
     };
     const eye=(a,r=1,d=0)=>{
       const u=signPow(cos(a),.642),v=signPow(sin(a),.592);
       return pod(r*u,r*v*(1+.091*u),d)
     };
     const loop=(r,d)=>rings.map(a=>eye(a,r,d));
     B.rows(paint,[loop(1.092,lite?-.025:-.009),loop(1.042,.0045),loop(1.024,.006)]);
     B.rows(ink,[loop(1.024,.006),loop(.986,.0067),loop(.961,.0053)]);
     B.rows(optic,[loop(.961,.0053),loop(.79,.005),loop(.5,.0043),loop(.25,.0044),loop(.001,.0043)]);
     if(!lite){
       B.rows(glass,[loop(.967,.007),loop(.931,.012),loop(.895,.0129),loop(.858,.0090)]);
       B.pipe(satin,loop(.930,.007),.002,4);
     }
     // Optical tunnels with a buried upper cutoff, silver facets, and paired
     // light guides. A thin central spine is visible behind the smoked lens.
     const bar=(u,v,d)=>pod(u,v,d);
     B.rows(satin,steps.map(t=>[bar(.89-.178*t,-.48+.92*t,.008),bar(.952-.186*t,-.48+.92*t,.008)]));
     B.rows(air,steps.map(t=>[bar(-.803+1.589*t,-.055,.0077),bar(-.803+1.589*t,.047,.0078)]));
     for(const i of [-1,1])for(const j of [-1,1]){
       const cx=.35*i-.049*j-.062, cy=j*.371;
       const cell=(r,d)=>series(lite?9:17,t=>pod(cx+.27*r*signPow(cos(t*TAU),.59),cy+.254*r*signPow(sin(t*TAU),.65),d));
       B.rows(ink,[cell(1.14,.005),cell(1.06,.0106),cell(.91,.0093)]);
       B.rows(metal,[cell(.91,.0093),cell(.785,.008)]);
       B.rows(optic,[cell(.785,.008),cell(.37,.013),cell(.001,.0137)]);
       const facelet=(t,v,d)=>pod(cx+.392*(t-.5)-.018*v,cy-.091+.142*v+.013*sin(PI*t),d);
       const led=series(lite?4:8,t=>t);
       B.rows(drl,led.map(t=>[facelet(t,.02,.0142),facelet(t,1,.0146)]));
       if(!lite){
         B.rows(bright,led.map(t=>[facelet(t,.01,.0142),facelet(t,-.232,.012)]));
         B.rows(trim,led.map(t=>[facelet(t,1.14,.0139),facelet(t,1.593,.0073)]));
       }
     }
     const strip=steps.map(t=>eye(PI*(1.165+.721*t),.817,.0095));
     B.pipe(metal,strip,.0039,5);
     B.pipe(drl,steps.map(t=>eye(PI*(1.165+.721*t),.848,.013)),t=>.001+.0029*sin(PI*t)**.45,5);
     const turn=steps.map(t=>bonnet(s,-1.85+.117*t,.981,.002));
     B.pipe(air,turn,t=>.001+.005*sin(PI*t)**.33,5);
     B.pipe(metal,turn.map(([x,y,z])=>[x+s*.003,y+.001,z]),.0022,4);
     // Radiused bonnet shutline and painted shoulder. No disconnected eyebrow.
     const front=t=>bonnet(s,-2.213+.014*t*t,.364*t,.0019);
     const bend=t=>bonnet(s,-2.199+.048*(1-cos(PI*t/2)),.364+.050*sin(PI*t/2),.0019);
     const shut=t=>bonnet(s,-2.151+.949*t,.414+.225*t+.011*sin(PI*t),.0019);
     const seam=[...steps.map(front),...series(9,bend).slice(1),...road.map(shut).slice(1)];
     B.pipe(air,seam,.00215,4);
     bead(paint,t=>bonnet(s,-2.122+.876*t,.332+.188*t,.0022),t=>.0006+.0032*sin(PI*t),5);
     line(-1,air,[[0,.473,.019],[s*.044,.492,.015],[s*.015,.472,.021],[0,.46,.023]],.0044,5);
     line(-1,metal,[[0,.474,.024],[s*.044,.493,.021],[s*.015,.473,.025],[0,.461,.027]],.0032,5);
     // A small exhaust flute aft of the front wheel and a scalloped shoulder crease.
     const gap=(u,v,d)=>side(s,-.918+.259*u,.155+.052*v-.035*u,.004+d);
     B.grid(grille,12,3,(u,v)=>gap(u,v,.004));
     bead(metal,t=>gap(t,.079,.013),.003,5);
     bead(trim,t=>gap(t,.93,.010),.005,6);
     B.pipe(air,[gap(.05,0,.01),gap(.079,1,.01)],.006,6);
     for(let j=0;j<3;j++)B.pipe(satin,[gap(.195+j*.146,.13,.01),gap(.217+j*.146,.80,.01)],.0035,5);
     bead(paint,t=>side(s,-.652+1.542*t,.136-.024*t,.003),.0039);
     // Satin door pulls on two full doors per side, thin pillar join to the daylight opening.
     for(const val of [-.129,.762]){
       const pull=road.map(t=>side(s,val-.068+.140*t,.146,.014+.014*sin(PI*t)));
       B.pipe(paint,pull,t=>.009+.004*sin(t*PI),7);
       B.pipe(metal,pull.map(([x,y,z])=>[x+s*.006,y-.007,z]),.0032,5)
     }
     const sideWindow=(z,t,d=0)=>{
       const a=.11+.798*sm(-.784,-1.023,z)+.711*sm(.877,1.468,z),b=.94-.13*sm(.68,1.4,z);
       return rail(s,z,lerp(a,b,t),.025+d)
     };
     const P=road.map(t=>lerp(-1.008,1.473,t));
     B.pipe(metal,P.map(z=>sideWindow(z,.994,.012)),.0042,6);
     B.pipe(metal,P.map(z=>sideWindow(z,0,.011)),.0034,6);
     for(const [z,d] of [[-.901,-.932],[.037,.147],[.919,1.055]]){
       // Follow the pronounced roll-off of the shoulder instead of clipping the curved panel.
       const sweep=series(14,t=>bonnet(s,z,.925+.075*sin(t*PI*.5),.0027));
       const join=[sideWindow(d,1,.007),rail(s,lerp(d,z,.26),.979,.015),rail(s,z,.999,.011)];
       B.pipe(ink,join.concat(sweep,[side(s,z,.004,.004)]),.00255,5)
     }
     // Surround a black panoramic roof with bright painted cant rails.
     B.grid(paint,30,3,(u,v)=>cap(lerp(-.226,1.021,u),s*(.889+.113*v),.0025));
     bead(trim,t=>cap(lerp(-.221,1.014,t),s*.893,.0064),.0052);
     if(!lite&&s>0){
       bead(air,t=>cap(.446,2*t-1,.004),.006);
       bead(ink,t=>cap(.454,2*t-1,.005),.0025);
     }
   }

   // Long-tail press: the quarter, light blade and bumper share one cubic return.
   // a is the unfolded distance from the centre, not the final x coordinate.
   {
     const graphite=lite?satin:finish(0x756457,.81,.24,{envMapIntensity:1.04});
     if(!lite)graphite.name='T4 · smoked titanium';
     const curve=(a,y,d)=>{
       const x=abs(a), s=a<0?-1:1;
       if(x<=.80)return end(1,a,y,d);
       const z=2.114-.157*max(0,x-1)*5, high=bonnet(1,z,1)[1],
         edge=side(s,z,clamp((high-y)/(high-.157)),.002+max(0,d-.054)*.46);
       if(x>=1)return [edge[0],y,edge[2]];
       const t=(x-.80)*5, k=1-t, q=end(1,.80,y,d);
       const a1=.913+.27*d, a2=abs(edge[0])-.030;
       return [s*(.8*k**3+3*k*t*(k*a1+t*a2)+t**3*abs(edge[0])),y,
               q[2]*k**3+3*k*t*(k*(q[2]-.033)+t*(edge[2]+.095))+t**3*edge[2]]
     };
     const profile=[[.122,-.004],[.191,.049],[.264,.061],[.32,.068],[.357,.083],[.373,.082],
       [.399,.068],[.463,.061],[.527,.062],[.559,.054],[.584,.048],[.608,.048],[.639,.05],
       [.672,.052],[.699,.051],[.734,.053],[.762,.058],[.79,.054],[.805,.043],[.827,.018]];
     const inset=(a,y)=>{
       const x=abs(a),corner=sm(.80,1,x),d=spline(profile,y),
        pocket=sm(.36,.414,y)*sm(.574,.548,y)*(1-sm(.249,.347+.037*sm(.42,.55,y),x));
       return lerp(d+.009*sm(.27,.62,x)*sm(.61,.42,y),.034,pocket)-.005*corner
     };
     const skin=(a,y,p=0)=>curve(a,y,inset(a,y)+p);
     const span=[0,.091,.15,.214,.238,.249,.26,.272,.289,.304,.319,.34,.36,.389,
       .433,.483,.53,.566,.616,.678,.735,.781,.80,.821,.844,.865,.888,.918,.948,.978,1];
     const edgeSample=lite?span.filter((_,i)=>i%2===0||i===5||i===30):span;
     const signed=edgeSample.slice(1).reverse().map(x=>-x).concat(edgeSample);
     const lip=a=>.825-.013*a*a-.065*sm(.75,1,abs(a));
     const heights=lite?[.128,.214,.313,.354,.373,.392,.414,.496,.548,.562,.582,.636,.695,.728]:[.128,.214,.269,.313,.338,.354,.363,.373,.382,.392,.404,.414,.451,.496,.532,.548,.555,.562,.57,.582,.608,.636,.668,.695,.728];
     const rear=signed.map(a=>{
       const x=abs(a), y=lip(a), p=skin(a,y);
       const z=1.946+.056*x*x;
       const b=bonnet(a<0?-1:1,z,min(.999,x/width(z)),-.013);
       const roll=h=>skin(a,.728+(y-.728)*h);
       const section=heights.map(v=>skin(a,v)).concat([roll(.38),roll(.62),roll(.81),roll(.94),p]);
       // Compact integrated lip, not a freestanding beam with exposed ends.
       const surface=(u,v)=>{const r=lerp3(p,b,u);r[1]+=v*(1-.60*x*x);return r};
       return section.concat([surface(.042,.0032),surface(.11,.0051),surface(.27,.0036),surface(.62,.0026),b])
     });
     B.rows(paint,rear);
     for(const s of both){
       const q=rear[s<0?0:rear.length-1];
       B.rows(paint,q.map(([x,y,z])=>[[x,y,z],[x-s*.022,y-.013,z-.016]]))
     }
     // Narrow frit and CHMSL are seated on the glass, not floating on the boot.
     const horizon=series(lite?18:39,t=>2*t-1);
     B.rows(ink,horizon.map(u=>[cap(1.049,.581*u,.003),cap(1.127-.014*u*u,.559*u,.004)]));
     B.rows(hi,horizon.map(u=>[cap(1.070,.51*u,.007),cap(1.107-.009*u*u,.50*u,.007)]));
     if(!lite){
       B.rows(ink,horizon.map(u=>[cap(1.931-.107*u**4,u,.0025),cap(2.020-.068*u**4,u,.0027)]));
       for(let j=0;j<8;j++){
         const z=1.186+j*.083;
         B.rows(air,horizon.map(u=>[cap(z-.018*u*u,u*.971,-.004),cap(z+.0015-.018*u*u,u*.971,-.004)]))
       }
     }
     // Curved, wrapped, dual guide. Brake prisms and reverse throw share a
     // housing but use independent dynamic materials from the vehicle rig.
     const guide=(a,v,d=0)=>{
       const x=abs(a),slope=.010*sm(.23,.96,x)+.019*sm(.94,1.16,x),
         foot=.666-.032*sm(.286,.604,x)+.041*sm(.720,.996,x),
         h=lerp(.722,foot,v)+slope;
       const fade=sm(1.17,.974,x), y=lerp(.710+slope,h,.032+.968*fade);
       return skin(a,y,d*(.08+.92*fade))
     };
     const railSamples=series(lite?25:55,t=>1.17*t), arc=railSamples.slice(1).reverse().map(t=>-t).concat(railSamples);
     const lens=(m,vs)=>B.rows(m,arc.map(a=>vs.map(([v,d])=>guide(a,v,d))));
     lens(ink,[[-.017,-.009],[-.015,.002],[.034,.010],[.969,.010],[1,.004],[1.049,-.018]]);
     lens(optic,[[.013,.005],[.059,.012],[.237,.016],[.69,.017],[.928,.012],[.997,.003]]);
     lens(ruby,[[.115,.0145],[.174,.0187],[.237,.0187],[.30,.013]]);
     lens(tail,[[.119,.0192],[.266,.0195]]);
     lens(tail,[[.773,.0182],[.846,.0168]]);
     if(!lite)lens(graphite,[[.913,.0135],[.938,.0136]]);
     // Pressed-in number pocket, shared factory badge and oblique hatch shutline.
     for(const s of both){
       const lap=series(lite?13:34,t=>t);
       const rail=(u,j,d=0)=>guide(s*(.36+.501*u),j,d);
       B.rows(ruby,lap.map(t=>[rail(t,.347,.0169),rail(t,.727,.0172)]));
       B.rows(hi,lap.map(t=>[rail(t,.369,.019),rail(t,.534,.019)]));
       if(!lite){
         const rev=(u,v,d)=>rail(.034+u*.232,v,d);
         B.rows(satin,lap.map(u=>[rev(u,.565,.0183),rev(u,.737,.0184)]));
         B.rows(reverseLight,lap.map(u=>[rev(u,.581,.0201),rev(u,.720,.0202)]));
         for(let i=0;i<12;i++){
           const t=.302+.055*i;
          // Individual lozenges cut into the shoulder of the hatch light.
          B.rows(tail,[.018,.043].map(u=>[rail(t+u,.39,.0179),rail(t+u+.008,.489,.0179)]));
           B.rows(optic,[.0,.014].map(u=>[rail(t+u,.336,.0181),rail(t+u+.029,.745,.0185)]))
         }
         B.pipe(air,lap.map(t=>guide(s*(.587+.021*t),t,.021)),.0022,5);
         const join=lap.map(t=>skin(s*(.606-.08*t-.052*t**7),.636-.254*t+.012*t**4,.0016));
         B.pipe(air,join,.00235,5);
         B.pipe(air,lap.map(t=>skin(s*.474*t,.376+.018*t**6,.0015)),.00225,5);
         B.pipe(air,lap.map(t=>skin(s*(.587-.0002*t),.722+.091*t,.0011)),.0023,5);
         B.pipe(air,lap.map(t=>skin(s*(.517+.331*t),.430+.022*t+.035*t*t,.0026)),t=>.0020*(1-t*t),5);
         // Recess camera under the rolled lip, with a pair of flush plate lights.
         const face=(x,y,h=0)=>skin(s*x,y,h);
         B.rows(optic,lap.map(t=>[face(.133+t*.044,.553,.0018),face(.133+t*.044,.561,.0027)]));
         B.rows(bright,lap.map(t=>[face(.137+t*.036,.554,.0031),face(.137+t*.036,.557,.0030)]));
         for(const a of [.392,.794]){
           const ring=(r,b)=>series(17,t=>face(a+.010*r*cos(t*TAU),.337+.026*a+.009*r*sin(t*TAU),b));
           B.rows(satin,[ring(1,.0011),ring(.84,.0014)]);B.rows(paint,[ring(.84,.0018),ring(.001,.0023)])
         }
       }
       // The two red reflectors are physically separate from the side extensions.
       const ref=(t,u,d)=>skin(s*(.547+.277*t),.373+.027*t+.018*t*t+u*(.003+.010*max(0,sin(PI*t))**.34),d);
       B.rows(trim,lap.map(t=>[ref(t,-1.28,-.004),ref(t,-1.13,.006),ref(t,1.15,.006),ref(t,1.25,-.004)]));
       B.rows(ruby,lap.map(t=>[ref(t,-.68,.007),ref(t,.16,.009),ref(t,.78,.008)]));
       B.rows(tail,lap.map(t=>[ref(t,-.16,.0098),ref(t,.22,.0097)]));
     }
     // Layered painted hips over a recessed floor tray. At the low angle
     // the undertray turns back under the vehicle instead of ending in a line.
     const under=signed.map(a=>{
       const x=abs(a),up=sm(.36,.6,x),fold=sm(.795,1,x);
       const h=.269+.062*up-.076*fold, f=.139+.024*up+.027*fold;
       return [[h+.011,.066],[h+.002,.084],[h-.009,.088],[h-.021,.088],[h-.041,.076],
         [f+.027,.068],[f+.012,.091],[f,.100],[f-.012,.098],[f-.031,.071],[f-.032,-.021]].map(([y,z])=>curve(a,y,z))
     });
     B.rows(paint,under.map(q=>q.slice(0,3)));
     B.rows(trim,under.map(q=>q.slice(2,7)));
     B.rows(optic,under.map(q=>q.slice(6,9)));
     B.rows(trim,under.map(q=>q.slice(8)));
     if(!lite){
       const port=series(35,t=>.399*(t*2-1));
       B.rows(meshCore,port.map(x=>[.195,.232].map(y=>curve(x,y+.009*(x/.399)**4,.081))));
       B.rows(air,port.map(x=>[[.192,.076],[.194,.084],[.199,.083]].map(([y,z])=>curve(x,y+.009*(x/.399)**4,z))));
     }
     B.pipe(graphite,under.map(q=>q[3]),.0035,5);
     if(!lite)B.pipe(satin,under.map(q=>q[7]),.0022,5);
     for(const s of both){
       // The escutcheon follows the bumper, while the paired tips stay parallel.
       const circle=(k,d)=>series(lite?19:41,t=>curve(s*(.663+.152*k*signPow(cos(TAU*t),.66)),.24+.079*k*signPow(sin(TAU*t),.67),d));
       B.rows(trim,[circle(1.12,.060),circle(1.07,.088),circle(1,.091),circle(.949,.084)]);
       B.rows(grille,[circle(.971,.087),circle(.59,.083),circle(.001,.079)]);
       for(const u of [.604,.724]){
         const tube=(r,d)=>series(lite?15:33,t=>{
           const p=curve(s*u,.24,d);return [p[0]+s*.056*r*cos(TAU*t),p[1]+.052*r*sin(TAU*t),p[2]-.010*cos(TAU*t)-.005*sin(TAU*t)]
         });
         B.rows(graphite,[tube(1.04,.081),tube(1.03,.116),tube(.995,.121),tube(.897,.122),tube(.857,.117)]);
         B.rows(air,[tube(.86,.117),tube(.857,.108),tube(.829,.098)]);
         B.rows(grille,[tube(.83,.098),tube(.68,.095),tube(.001,.092)]);
         if(!lite){
           B.rows(bright,[tube(.996,.1212),tube(.962,.1219)]);
           B.rows(ink,[tube(.785,.102),tube(.712,.103),tube(.70,.098)])
         }
       }
       for(const x of [.109,.297]){
         const vane=(offset)=>[[x,.258,.076],[x+.006,.206,.093],[x+.014,.137,.115],[x+.022,.114,.109],[x+.022,.113,.036]].map(([a,y,z])=>curve(s*(a+offset),y,z));
         B.rows(air,[vane(-.008),vane(.008)]);
         B.panel(trim,vane(-.008));B.panel(trim,vane(.008));
         if(!lite)B.pipe(satin,vane(.007).slice(0,4),.0025,4)
       }
     }
     if(!lite){
       for(const pair of [[[.369,.596],[.407,.596]],[[.388,.596],[.381,.562]],[[.444,.596],[.410,.572],[.449,.572]],[[.444,.596],[.437,.562]]]){
         B.pipe(air,pair.map(([x,y])=>skin(x,y,.003)),.0048,6);
         B.pipe(metal,pair.map(([x,y])=>skin(x,y,.007)),.0027,5)
       }
       B.orb(ink,...skin(0,.561,.003),.016,.008,.006,8);
       B.orb(optic,...skin(0,.561,.009),.006,.006,.003,8)
     }
   }
 }
};
(G.WBCoach||(G.WBCoach={})).t4=coach;
})(window);
