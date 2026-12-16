/* MISTBAY • REV 12
 * Independent mid-engine monocoque, in metres. Axial datum z=0 is midway
 * between axles; local front is -Z. All panels generated from shared hard
 * points. Lamps, trim and coachwork stay in the common finish batches.
 */
(function(G){
'use strict';
const {sin,cos,PI,abs,min,max,sqrt,pow}=Math;
const replace=(a,k)=>a.splice(0,a.length,...k);
const W=[[-2.04,.929],[-1.91,.957],[-1.71,.974],[-1.36,.982],[-1.14,.973],[-.95,.955],[-.72,.929],[-.33,.908],[.072,.901],[.176,.91],[.54,.946],[.94,.986],[1.19,1.003],[1.43,1.008],[1.68,.997],[1.91,.966],[2.01,.932]];
const H=[[-2.04,.558],[-1.93,.618],[-1.75,.706],[-1.56,.767],[-1.35,.789],[-1.16,.781],[-.93,.749],[-.62,.746],[-.36,.756],[.13,.789],[.42,.828],[.62,.865],[.935,.931],[1.23,.936],[1.53,.929],[1.78,.904],[2.01,.872]];
const R=[[-1.23,.707],[-1.01,.804],[-.695,.975],[-.433,1.104],[-.235,1.158],[0,1.179],[.252,1.178],[.386,1.157],[.495,1.121],[.64,1.079],[.73,1.054]];
const RW=[[-1.23,.756],[-.97,.715],[-.64,.65],[-.25,.587],[0,.583],[.35,.59],[.64,.596],[.73,.58]];
const canopySections=new WeakMap();
(G.WBCoach ||= {}).rev={
  name:'REV 12',plate:'REV',base:'rs',fullShell:true,noFillet:true,ownPlate:true,
  color:0xffc004,alloys:0x12151b,caliper:0xffbf02,sx:1.01,sy:1,sz:1.03,wscl:1.026,
  profile({widths,crown,ridge,roofline,roofwidth}){
    replace(widths,W);replace(crown,H);replace(ridge,H);replace(roofline,R);replace(roofwidth,RW);
  },
  get wheelKit(){return G.WBRevDetail?.wheelKit},
  interior(ctx){return G.WBRevInterior?.build({...ctx,...canopySections.get(ctx.shell)})},
  details(ctx){
    const {B,shell,cockpit,lite,paint,trim,ink,satin,bright,glass,optic,ruby,drl,tail,hi,reverseLight,
      grille,air,series,both,sm,lerp,lerp3,spline,clamp,bell,finish}=ctx;
    Object.assign(cockpit,{x:-.34,y:1.045,z:.065});
    paint.metalness=lite?.39:.405;paint.roughness=lite?.22:.211;
    if(!lite){paint.clearcoat=.84;paint.clearcoatRoughness=.094;glass.opacity=.584;}
    // Preserve the yellow pigment in the filmic shoulder. No global renderer
    // change; custom non-yellow garage colors retain the normal paint curve.
    const compileBase=paint.onBeforeCompile;
    paint.customProgramCacheKey=()=>lite?'wb-rev-base-lite-02':'wb-rev-base-02';
    paint.onBeforeCompile=function(sh,renderer){
      compileBase.call(this,sh,renderer);
      sh.fragmentShader=sh.fragmentShader.replace('#include <tonemapping_fragment>',[
        '#include <tonemapping_fragment>',
        'float wbYellow=smoothstep(.12,.36,diffuse.g-diffuse.b)*smoothstep(.2,.58,diffuse.r-diffuse.b);',
        'float wbDay=smoothstep(.04,.55,gl_FragColor.r);',
        'gl_FragColor.rgb *= mix(vec3(1.),vec3(.993,.713,.082),wbDay*wbYellow);',
      ].join('\n'));
    };
    const blend=lerp3, edge=lite?4:6, N=(a,b)=>lite?a:b;
    const close=a=>[...a,a[0]], map=(s,p)=>p.map(([x,y,z])=>[s*x,y,z]);
    const M=N(11,27),seq=(a,b,k=M)=>series(k,u=>lerp(a,b,u));
    const bead=(m,f,r,n=M,steps=edge)=>B.pipe(m,series(n,f),r,steps);
    const offset=([x,y,z],i,j,k)=>[x+i,y+j,z+k];
    const xw=z=>spline(W,z), capY=z=>spline(H,z);
    // The rear return pulls up above the axle, exposing a carbon cutaway.
    const lift=z=>.387+.039*sm(1.711,1.869,z)+.108*sm(1.863,2.024,z);
    const arch=z=>{
      const rear=z>0,d=abs(abs(z)-1.35),radius=rear?.405:.393;
      const low=z<=1.35?.116:lift(z);
      const opening=d>radius+.006?low:d>radius?lerp(.354,low,(d-radius)/.006):.354+sqrt(max(0,radius*radius-d*d))*(rear?1:.987);
      return z>=1.69?max(lift(z),opening):opening;
    };
    const Z0=-2.04,Z1=2.01,F=(x)=>-2.393+.317*pow(abs(x),1.5);
    // Fold lines run the full length of the door. Wheel apertures trim the
    // existing pressed panel, rather than remapping the crease over each tire.
    const sideX=(z,y)=>{
      const w=xw(z),f=sm(-2.04,-1.75,z)*sm(2.01,1.81,z);
      const door=sm(-1.07,-.694,z)*sm(.87,.08,z);
      const crease=.526+.131*(z+.925),p=y-crease;
      const hollow=door*(.036*sm(.009,-.225,p)*sm(.205,.315,y)+.014*sm(.012,.124,p));
      const line=door*(.011*sm(-.025,.001,p)*sm(.019,.003,p));
      return w+f*(line-hollow-.018*sm(.246,.132,y)+.004*bell(y,.47,.168))*sm(0,.05,capY(z)-y)-(G.WBRevAero?.recess?.(z,y)||0);
    };
    const flank=(s,z,y,d=0)=>[s*(sideX(z,y)+d),y,z];
    const deck=(s,z)=>[s*xw(z),capY(z),z];
    const sideCut=z=>clamp((z-1.815)/.195), maskLow=z=>lerp(.814,.605,sideCut(z)),maskTop=z=>.814+.015*sideCut(z);
    const delta=[-.16,-.07,-.024,-.011,0,.008,.026,.076,.149];
    const zz=seq(Z0,Z1,N(43,99)).concat([Z0,Z1,-1.23,-.905,.176,.64,.73,.91,1.782,1.8149,1.815,1.876,1.948,1.981]);
    for(const s of both){
      const r=s>0?.405:.393;
      zz.push(...series(N(21,44),t=>s*(1.35+r*cos(PI*t))),s*(1.35+r+.006),s*(1.35-r-.006));
    }
    const stations=Array.from(new Set(zz.map(z=>+z.toFixed(6)))).sort((a,b)=>a-b);
    B.box(ink,0,.16,0,1.33,.097,4.023);
    for(const s of both){
      const cuts=z=>{
        const a=arch(z),b=z>=1.815?maskLow(z):capY(z),targets=lite?[.23,.535+.131*(z+.925),.73]:[.121,.143,.221,.265,.325,...delta.map(v=>.526+.131*(z+.925)+v),.76,.802];
        const rows=[a,...targets.map(y=>clamp(y,a,b)).sort((u,v)=>u-v),b];
        // Separate repeated samples by a hair to avoid normal pinching.
        return rows.map((y,j)=>flank(s,z,lerp(y,lerp(a,b,j/(rows.length-1)),.014)));
      };
      B.rows(paint,stations.map(cuts));
      for(const e of both){
        const half=e>0?.411:.399;
        const arc=stations.filter(z=>abs(z-1.35*e)<half+.00001).map(z=>flank(s,z,arch(z)));
        const inner=arc.map(([x,y,z])=>[s*.62,y-(e<0?.091:.014)*sm(.351,.711,y),z]);
        B.rows(grille,[arc,arc.map(([x,y,z])=>[x-s*.034,y+.003,z]),
          arc.map(([x,y,z])=>[s*.735,y-.014*sm(.44,.71,y),z]),inner]);
        B.panel(grille,inner);
        B.pipe(trim,arc.map(([x,y,z])=>[x-s*.007,y+.001,z]),.008,N(3,5));
        if(!lite){
          const lip=arc.map(([x,y,z])=>{
            const u=Math.atan2(max(0,y-.354),z-1.35*e);
            const v=(h,q)=>[x+s*q,y+h*sin(u),z+h*cos(u)];
            return [v(.002,-.011),v(.003,.002),v(.009,.005),v(.019,.003),v(.032,-.006)];
          });
          B.rows(paint,lip);
        }
      }
      // Rising yellow sill and floating graphite undertray.
      const shoeZ=seq(-.947,.932,N(9,24)),point=(z,b,y)=>[s*(xw(z)+b),y,z];
      const shoe=shoeZ.map(z=>{
        const h=.208+.06*sm(-.05,.86,z)+.126*sm(.51,.91,z)+.152*sm(-.637,-.966,z);
        return [flank(s,z,h,-.007),point(z,.014,.156+.023*sm(.164,.938,z)),point(z,.029,.143),
          point(z,.031,.123),point(z,.037,.099),point(z,.007,.084),[s*.624,.117,z]];
      });
      B.rows(paint,shoe.map(row=>row.slice(0,3)));B.rows(trim,shoe.map(row=>row.slice(2)));
      for(const row of [shoe[0],shoe[shoe.length-1]])B.panel(trim,row);
      if(!lite){
        B.pipe(satin,shoe.map(row=>row[4]),.0027,4);
        const line=(a,b,n=20)=>series(n,u=>{
          let [z,y]=blend(a,b,u);return flank(s,z,y,.0045);
        });
        B.pipe(ink,[...line([-.812,.746],[-.93,.526]),...line([-.93,.526],[-.656,.194]).slice(1)],.0026,4);
        B.pipe(ink,[...line([.494,.844],[.365,.703]),...line([.365,.703],[.108,.196]).slice(1)],.0026,4);
        B.pipe(air,line([-.656,.194],[.108,.196]),.0022,4);
        // Small reflectors and short maker's inlay, separate from the DRLs.
        const ref=[[.417,-1.921],[.419,-1.776],[.444,-1.784],[.446,-1.943]];
        B.panel(ink,ref.map(([y,z])=>flank(s,z,y,.004)));
        B.pipe(satin,[flank(s,-1.912,.43,.007),flank(s,-1.792,.428,.007)],.0038,4);
        for(let j=0;j<3;j++)B.pipe(j===0?bright:j===1?ruby:satin,[point(.70+j*.046,.035,.127),point(.737+j*.046,.035,.127)],.0032,5);
      }
    }
    // The hood, lamps and wing caps all use the same leading edge. At the
    // front, the wedge continues flat into the V intake without a concave nose.
    const frontY=x=>.333+.017*sm(0,.377,x)+.208*clamp((x-.348)/.581);
    const frontZ=x=>F(x)-.012*(1-sm(.258,.4,x))+.0691*sm(.782,.929,x);
    const frontRow=(s,x)=>[s*x,frontY(x),frontZ(x)];
    const ridgeU=[0,.119,.274,.329,.363,.386,.412,.426,.482,.57,.65,.682,.697,.72,.761,.804,.83,.858,.881,.906,.932,.956,.976,.99,.998,1];
    const hood=(s,z,u,raise=0)=>{
      const leading=sm(-1.47,Z0,z), back=sm(-1.72,-1.23,z), x=u*xw(z);
      const p0=frontRow(s,u*.929);
      const height=spline([[-2.04,.333],[-1.945,.402],[-1.71,.514],[-1.51,.605],[-1.23,.707]],z);
      const cf=lerp(.341,.61,clamp((z-Z0)/.81));
      const edge=sm(.77,1,u),shape=sm(.326,.857,u), roll=.029*bell(u,.877,.106)*(1-sm(.933,1,u));
      const crease=.016*sm(cf-.16,cf,u)*sm(cf+.035,cf,u);
      const base=height+(capY(z)-height)*shape+roll+crease*(1-edge);
      const y=base+leading*(p0[1]-(.333+(.558-.333)*shape+roll+crease*(1-edge)));
      return [x*s,y+raise,z+leading*(p0[2]-Z0)+back*.059*min(1,(u/.798)**2)*(1-sm(.803,1,u))];
    };
    // A double-return carries the lower masks back to a dark inner tub.
    for(const s of both){
      const face=(x,y,p=0)=>[s*x,y,F(x)+p];
      const hrow=stations.filter(z=>z<=-1.23);
      const ulist=lite?[0,.17,.349,.386,.48,.62,.72,.801,.882,.966,1]:ridgeU;
      B.rows(paint,hrow.map(z=>ulist.map(u=>hood(s,z,u))));
      const lips=seq(0,.929,N(15,39)).map(x=>{
        const a=frontRow(s,x);
        return [a,offset(a,0,-.008,-.002),offset(a,0,-.017,.004),offset(a,0,-.022,.013)];
      });
      B.rows(paint,lips.map(q=>q.slice(0,3)));
      B.rows(trim,lips.map(q=>q.slice(2)));
      B.rows(ink,lips.map(q=>[q[3],offset(q[3],0,-.005,.043),[q[3][0],.134,F(q[3][0])+.076+.053*sm(.7,.89,abs(q[3][0]))]]));
      B.panel(ink,map(s,[[0,.154,-2.329],[.88,.154,-2.037],[.718,.174,-1.983],[0,.174,-1.983]]));
      // Obsidian trapezoidal pockets under the body-color eyebrow.
      const lineY=x=>.338+.032*clamp((x-.44)/.34);
      const lightOuter=(x,top=1)=>.057*sm(.774,.91,x)*(top?.81:1.055);
      const project=(x,t,d=0)=>{
        const u=clamp((x-.78)/.13);
        const y=lerp(lineY(x)+.16*u,frontY(x)-.01,t);
        return face(x,y,lerp(lightOuter(x),frontZ(x)-F(x)+.01,t)+d);
      };
      const lens=seq(.366,.915,N(13,26));
      B.rows(optic,lens.map(x=>[project(x,0),project(x,.68,-.003),project(x,1)]));
      const yp=[[.42,.336,.003],[.78,.37,0],[.899,.522,.044]];
      const low=[[.78,.37,0],[.895,.221,.062]];
      const bezel=(p,r)=>{
        // Interlocking, flush light guides rather than opaque cylindrical
        // bezels. Offset along the outward normal, so an oblique camera
        // sees the full diagonal branch instead of the back of its gasket.
        const a=p[0],z=p.at(-1),dx=z[0]-a[0],dy=z[1]-a[1];
        const h=Math.hypot(dx,dy), nx=-dy/h,ny=dx/h;
        const rail=(v,d)=>p.map(([x,y,f])=>{
          const taper=1-.60*sm(.854,.903,x)-.72*sm(.478,.419,x),cx=x+nx*v*taper,cy=y+ny*v*taper;
          return face(cx+d*.37,cy,f-d+.045*nx*v);
        });
        const base=rail(-r-.009,.003),upper=rail(r+.009,.003);
        B.rows(grille,[base,rail(-r-.007,.012),rail(r+.007,.012),upper]);
        if(!lite)for(const m of [-1,1])B.band(satin,rail(m*(r+.005),.0125),rail(m*(r+.002),.014));
        B.rows(drl,[rail(-r,.014),rail(-r*.78,.018),rail(r*.78,.018),rail(r,.014)]);
        const seals=[rail(-r,.014),rail(-r*.78,.018),rail(r*.78,.018),rail(r,.014)];
        for(const i of [0,p.length-1])B.panel(drl,seals.map(q=>q[i]));
      };
      const arms=([x,y,z],[u,v,w])=>series(N(4,10),t=>[lerp(x,u,t),lerp(y,v,t),lerp(z,w,t)]);
      bezel(arms(yp[0],yp[1]),.0117);bezel(arms(yp[1],yp[2]),.0118);bezel(arms(low[0],low[1]),.0108);
      B.orb(drl,...face(.787,.370,-.016),.013,.012,.006,N(6,10));
      const edgeY=[[.895,.221,.062],[.78,.37,0],[.91,.535,.046]];
      const outside=edgeY.map(([x,y,z])=>face(x,y,z));
      for(let i=0;i<2;i++){
        const a=edgeY[i],b=edgeY[i+1];
        B.rows(paint,series(N(5,12),t=>{
          const x=lerp(a[0],b[0],t),y=lerp(a[1],b[1],t),z=lerp(a[2],b[2],t);
          return [face(x,y,z+.004),face(x+.041*.65*sm(.93,.78,x),y,z+.01),flank(s,Z0,y)];
        }));
      }
      B.panel(paint,[outside[2],frontRow(s,.929),flank(s,Z0,.535)]);
      B.panel(paint,[face(.894,.218,.055),outside[0],flank(s,Z0,.221),flank(s,Z0,.179),face(.929,.189,.048)]);
      if(!lite){
        // Set-back double projectors, focusing blades and curved edge returns.
        for(let i=0;i<2;i++){
          const x0=.673+i*.101;
          const focus=(a,r,h)=>{
            const x=x0+.046*r*cos(a);
            const q=project(x,.492,-.005);
            return offset(q,0,.0103*r*sin(a),-h);
          };
          const lens=(r,h)=>series(15,t=>focus(t*2*PI,r,h));
          B.rows(grille,[lens(1.13,0),lens(1,.006),lens(.893,.007)]);
          B.band(satin,lens(.892,.007),lens(.816,.0075));
          B.rows(optic,[lens(.817,.0075),lens(.52,.009),lens(.01,.0098)]);
          bead(satin,t=>focus(.29+.934*t,.64,.0101),.0014,7,4);
        }
        for(const k of [.36,.61])bead(air,t=>project(.553+.286*t,k,-.013),.0026,13,4);
        bead(satin,t=>project(.692+.161*t,.739,-.008),.0018,13,4);
        
        bead(ink,t=>hood(s,lerp(-2.04,-1.23,t),.94-.14*t,.0014),.0021,24,4);
      }
    }
    // Own geometric shield, metallic edging and split lightning crest.
    {
      const gold=lite?satin:finish(0xe7b34a,.8,.219);
      if(!lite)gold.name='REV crest';
      const tip=(x,z,h=.004)=>offset(hood(x<0?-1:1,z,abs(x)/xw(z)),0,h,0);
      const badge=[[0,-1.971],[.029,-1.977],[.025,-2.003],[0,-2.024],[-.025,-2.003],[-.029,-1.977]].map(([x,z])=>tip(x,z,.009));
      B.panel(ink,badge);B.pipe(gold,close(badge),.0026,5);
      for(const s of both)B.pipe(gold,[tip(s*.017,-1.985,.014),tip(s*.007,-1.997,.014),tip(0,-1.995,.014),tip(0,-2.011,.014)],.0021,4);
    }
    // Canopy: the windscreen sits in a real aperture. Side glass and the
    // opaque door skin occupy disjoint polygons, even on the far LOD.
    const roof=(s,v,u)=>{
      const z=lerp(-.244,.471,v);
      const x=spline(RW,z)*u;
      const y=spline(R,z)-.029*u*u-.013*bell(u,.355,.166)*sin(v*PI)+.006*bell(u,.795,.137)*sin(v*PI);
      return [s*x,y,z+.043*(1-v)*u*u+.034*v*(1-u*u)];
    };
    const screen=(s,t,u)=>{
      const p=hood(s,-1.23,.798*u),q=roof(s,0,u);
      const a=blend(p,q,t);
      a[1]+=.031*sin(PI*t)*(1-.488*u*u);
      a[2]-=.027*sin(PI*t)*(1-u*u);return a;
    };
    const bay=(s,z)=>[s*(.48+.042*(z-.73)/1.28),1.054-.16*(z-.73)/1.28,z];
    for(const s of both){
      B.grid(glass,N(7,16),N(6,14),(u,v)=>screen(s,v,u));
      B.grid(paint,N(8,18),N(6,14),(u,v)=>roof(s,v,u));
      B.pipe(ink,series(N(8,16),u=>screen(s,.011,u)),.011,edge);
      B.pipe(ink,series(N(8,16),u=>roof(s,0,u)),.009,edge);
      B.grid(trim,N(7,15),1,(u,v)=>offset(screen(s,.014+.051*v,u),0,.001,-.002));
      if(!lite){
        B.grid(ink,19,1,(u,v)=>offset(screen(s,.961+.037*v,u),0,.0005,-.001));
        bead(trim,t=>offset(screen(s,.072+.056*t,.019+t*.808),0,.013,-.004),.0059,15,5);
        bead(ink,t=>offset(screen(s,.044+.054*t,.385+.428*t),0,.018,-.004),.0071,9,5);
      }
      const rim=[...series(N(9,24),t=>screen(s,t,1)),...series(N(10,22),t=>roof(s,t,1)).slice(1),
        [s*.594,1.069,.568],[s*.59,1.032,.637],[s*.58,1.017,.697]];
      const waist=(s,z)=>{
        const a=sm(-1.162,-.691,z),b=sm(.215,.696,z);
        return [s*lerp(.767,.777-.036*b,a),.761-.018*a+.118*sm(-.69,.775,z)+.004*b,z];
      };
      canopySections.set(shell,{screen,roof,waist});
      let top=[],bottom=[],shut=[];
      for(const p of rim){
        const z=p[2],q=waist(s,z);
        const h=sm(-1.078,-.963,z)*sm(.672,.509,z);
        const t0=blend(p,q,.087+.61*(1-h)),t1=blend(p,q,.957-.201*(1-h));
        const fit=offset(t0,s*.017,.002,.008);
        const lip=offset(t1,s*.015,.002,.008);
        top.push(fit);bottom.push(lip);
        shut.push([p,offset(blend(p,fit,.45),s*.005,.005,0),fit,lip,q,deck(s,z)]);
      }
      B.rows(paint,shut.map(r=>r.slice(0,3)));
      B.rows(paint,shut.map(r=>r.slice(3)));
      B.rows(glass,top.map((p,j)=>[p,offset(blend(p,bottom[j],.53),.005*s,0,0),bottom[j]]));
      B.pipe(ink,close([...top,...bottom.slice().reverse()]),.0108,edge);
      B.pipe(paint,rim,.012,edge);
      B.panel(paint,[...shut[0],deck(s,-1.23),hood(s,-1.23,.88)]);
      const c0=shut[shut.length-1];
      B.panel(paint,[c0[1],c0[2],c0[3],c0[4],c0[5],bay(s,.73)]);
      // Carbon quarter divider, black-lined leading pillar, yellow cant rail.
      const glassAt=(z,u,d=0)=>{
        const i=clamp(top.findIndex(p=>p[2]>=z),1,top.length-1),f=clamp((z-top[i-1][2])/(top[i][2]-top[i-1][2]));
        return offset(blend(blend(top[i-1],top[i],f),blend(bottom[i-1],bottom[i],f),u),s*d,0,0);
      };
      B.grid(ink,1,5,(u,v)=>glassAt(.367+.016*u+.051*v,v,.008));
      B.grid(ink,1,4,(u,v)=>glassAt(-.16+.011*u-.211*v,v,.007));
      B.grid(ink,1,3,(u,v)=>glassAt(.529+.081*u,v,.008));
      const last=roof(s,1,1);
      const shoulder=[last,[s*.594,1.069,.568],[s*.59,1.032,.637],[s*.58,1.017,.697]];
      const cross=(u,v)=>{
        const q=bay(s,.73);
        const p=blend(roof(s,1,u),[u*q[0],q[1]+.016*(1-u*u),.73],v);
        p[1]+=(.009+.014*sm(.695,1,u))*sin(v*PI);
        return p;
      };
      const endRows=N(4,8);
      B.grid(paint,N(5,16),endRows,cross);
      B.rows(paint,series(endRows+1,t=>{
        const z=lerp(.471,.73,t),f=shoulder.findIndex(p=>p[2]>=z);
        const i=Math.max(1,f<0?shoulder.length-1:f);
        const a=shoulder[i-1],b=shoulder[i],p=blend(a,b,clamp((z-a[2])/(b[2]-a[2])));
        const q=cross(1,t);
        return [p,offset(blend(p,q,.53),0,.019*sin(PI*t),0),q];
      }));
      B.panel(paint,[deck(s,.697),bay(s,.73),deck(s,.73)]);
      if(!lite){
        bead(ink,t=>offset(cross(t,.75),0,.0015,0),.0021,17,5);
        B.pipe(trim,rim.slice(0,N(9,24)).map(v=>offset(v,-s*.018,.003,-.001)),.005,5);
        // A flush, chamfered filler lid above (never over) the upper duct.
        const cover=[[-.072,0],[-.055,.016],[.041,.016],[.072,.003],[.061,-.014],[-.054,-.014]];
        const lid=(t,d)=>close(cover.map(([x,y])=>{
          const z=.421+x*t,h=.801+.218*(z-.421)+y*t;
          return flank(s,z,h,d);
        }));
        B.band(trim,lid(1,.0036),lid(.885,.0037));
        B.panel(paint,lid(.89,.0039).slice(0,-1));
      }
      // Wing mirror on an aerofoil stalk. Separate body-color hat, gasket,
      // silver convex face and sweeping lower black fin.
      const stalk=[[[.776,.79,-.796],[.86,.791,-.716],[.964,.88,-.653]],[[.788,.756,-.671],[.873,.771,-.621],[1.022,.862,-.584]]];
      const u=map(s,stalk[0]),v=map(s,stalk[1]);
      B.rows(trim,[u,v,v.map(p=>offset(p,s*.011,.017,.003)),u.map(p=>offset(p,s*.011,.017,.003)),u]);
      const ring=[[.868,.86],[.889,.909],[.914,.925],[1.038,.934],[1.089,.893],[1.066,.858],[.979,.838],[.905,.84]];
      const wing=(t,b)=>close(ring.map(([x,y])=>[s*lerp(.981,x,t),lerp(.883,y,t),b-.046*(x-.981)]));
      B.rows(trim,[wing(.17,-.758),wing(.81,-.723),wing(1,-.655),wing(1,-.601),wing(.896,-.59)]);
      B.rows(paint,[wing(.09,-.772),wing(.662,-.753),wing(1.013,-.675),wing(1.011,-.607)].map(q=>q.slice(0,6)));
      B.panel(trim,wing(.21,-.758));B.panel(satin,wing(.895,-.59));
      if(!lite){
        B.pipe(ink,wing(.891,-.589),.005,5);
        B.pipe(satin,wing(1.013,-.675).slice(5,8),.0029,5);
      }
    }
    // Rear flying buttresses flank the exposed truss and cylinder banks.
    // Engine module joins this continuous perimeter at exactly 0.73 and 2.01.
    const endZ=x=>2.255-.162*pow(clamp((x-.317)/.615),1.42);
    const tailZ=x=>2.24-.160*x;
    const ridge=(x)=>.876+.052*sm(0,.19,x)*sm(.435,.257,x)+.004*sm(.733,.879,x);
    for(const s of both){
      const bridge=(z,u)=>{
        const a=bay(s,z),p=deck(s,z),v=(z-.73)/1.28;
        let q=blend(a,p,u);
        q[1]+=.018*bell(u,.69,.22)*sm(.03,.39,v);
        q[1]+=.038*sm(.14,.31,u)*sm(.847,.333,u)*sm(1.948,.71,z);
        q[1]-=.024*sm(0,.14,u)*sm(.62,.42,u)*sm(.64,1.06,z)*sm(2.09,1.57,z);
        return u===0?a:u===1?p:q;
      };
      const edgePts=stations.filter(z=>z>=.73);
      const mid=lite?[0,.14,.33,.59,.813,1]:[0,.055,.116,.18,.267,.316,.349,.419,.521,.622,.714,.793,.862,.934,.983,1];
      B.rows(paint,edgePts.map(z=>mid.map(u=>bridge(z,u))));
      const saddle=t=>bridge(.73,t);
      B.panel(paint,[saddle(0),[s*.58,1.017,.697],deck(s,.697),...series(N(6,12),t=>saddle(1-t))]);
      if(!lite){
        bead(ink,t=>offset(bridge(lerp(.889,1.965,t),.167+.38*t),0,.002,0),.0024,32,4);
        bead(ink,t=>offset(bridge(lerp(.73,1.981,t),.016),0,.002,0),.0032,34,4);
        const fender=[[.866,.902],[1.038,.852],[1.133,.829]];
        B.pipe(trim,fender.map(([z,y])=>flank(s,z,y,.002)),.002,4);
        // Rim reflector just behind the rear wheel.
        B.pipe(ink,series(9,t=>{
          const z=1.636+.102*t;
          return flank(s,z,arch(z)+.036,.009);
        }),.012,5);
      }
      const xlist=lite?[0,.112,.223,.322,.408,.522,.68,.803,.875,.932]:
        [0,.054,.093,.125,.15,.183,.215,.257,.286,.315,.335,.362,.396,.435,.491,.522,.556,.605,.654,.68,.719,.761,.808,.849,.876,.909,.923,.932];
      const q=(x,y,b=0)=>[x*s,y,endZ(x)+b];
      const aft=x=>x<=.522?[s*x,.894,2.01]:bridge(2.01,(x-.522)/.410);
      const front=x=>q(x,ridge(x)-.014,-.058);
      const rear=x=>q(x,ridge(x)+.012,.012);
      const topLip=x=>q(x,ridge(x)-.032,.011);
      const rearDeck=xlist.map(x=>{
        const p=aft(x),a=front(x),r=rear(x),t=topLip(x);
        return [p,offset(blend(p,a,.45),0,.006,0),a,offset(blend(a,r,.79),0,.002,0),r,t,q(x,ridge(x)-.039,-.031)];
      });
      B.rows(paint,rearDeck.map(r=>r.slice(0,5)));
      B.rows(paint,rearDeck.map(r=>r.slice(4,6)));
      B.rows(trim,rearDeck.map(r=>r.slice(5)));
      B.panel(paint,rearDeck.at(-1));
      if(!lite)B.pipe(trim,rearDeck.map(r=>offset(r[2],0,.002,0)),.0022,4);
      const hf=x=>.569+.035*sm(.307,.414,x)*sm(.862,.726,x)+.041*sm(.822,.931,x);
      const shoulder=x=>[s*x,.404+.124*sm(.622,.938,x),tailZ(x)-.019*sm(.76,.932,x)];
      // Dark recessed upper crossmember. The lit signature sits on the
      // black insert, not on the yellow bumper. Twin exhaust cuts by trim kit.
      B.rows(grille,xlist.map(x=>[q(x,hf(x),-.013),q(x,.69,-.011),q(x,ridge(x)-.028,-.02)]));
      // Lower face is a folded bumper, not a single vertical painted sheet.
      // Its underturn meets the carbon undertray even between diffuser fins.
      const ledge=x=>.386-.032*clamp((x-.239)/.146)-.029*(x/.89)**6;
      const bumperRows=xlist.map(x=>{
        const a=shoulder(x),amp=sm(.304,.433,x),cut=sm(.783,.928,x);
        const f=hf(x),v=lerp(.548,.526,amp)+.039*cut;
        return [offset(a,0,-.012-.02*amp,-.022+.010*amp),
          offset(a,0,.002,-.005),offset(a,0,.013,-.004),
          [s*x,v,tailZ(x)+.011+.022*amp-.027*cut],
          q(x,f-.029,.012),q(x,f-.009,.026),q(x,f,.02),q(x,f+.001,-.023)];
      });
      B.rows(paint,bumperRows);
      B.rows(grille,xlist.map(x=>{
        const m=shoulder(x),p=Math.min(.887,x);
        return [offset(m,0,.021,-.024),offset(m,0,-.018,-.015),[p*s,ledge(p)-.005,tailZ(p)+.012],[p*s,ledge(p)-.01,tailZ(p)-.127]];
      }));
      const loS=[.389,.408,.441,.572,.692,.756,.804,.853];
      B.rows(grille,loS.map(x=>{
        const r=hf(x)-.012,d=sm(.389,.457,x)*sm(.85,.689,x);
        return [q(x,r,.03),q(x,r-.025*d,.029)];
      }));
      // A pair of tapered upper lashes catch the reflection line just
      // below the rear wing.
      const blade=[.341,.392,.491,.639,.74,.841,.913];
      B.rows(paint,blade.map(x=>{
        const h=ridge(x)-.037,r=.025*sm(.347,.403,x)*sm(.857,.481,x);
        return [q(x,h,-.016),q(x,h-r,.007),q(x,h-r-.008,-.015)];
      }));
      // The taillamp window wraps into the side return. A diagonal
      // painted lower rail rises out of the rear fender and a separate
      // carbon lip carries the fin behind the rear wheel.
      const run=stations.filter(z=>z>=1.815);
      const wt=(z,y,k=0)=>[s*(xw(z)+k),y,z];
      const sill=z=>wt(z,maskLow(z)),bar=z=>wt(z,maskTop(z));
      B.rows(paint,run.map(z=>[deck(s,z),wt(z,maskTop(z)+.019,.001),bar(z)]));
      const cavity=run.map(z=>{
        const a=sill(z),h=bar(z),d=.031*sm(1.815,1.898,z);
        return [a,offset(blend(a,h,.045),-s*d*.63,0,0),offset(blend(a,h,.21),-s*d,0,0),
          offset(blend(a,h,.915),-s*d*.74,0,0),h];
      });
      const flat=y=>q(.932,y,-.008);
      const ends=[flat(.607),flat(.625),flat(.66),flat(.802),flat(.836)];
      B.rows(grille,[...cavity,ends]);
      B.pipe(paint,[...run.map(sill),ends[0],q(.902,.591,.01),q(.86,.578,.017)],.008,N(4,7));
      const twist=rearDeck.at(-1);
      B.rows(paint,[[bar(Z1),deck(s,Z1),offset(deck(s,Z1),-.004*s,.004,0)],
        [ends[4],twist[3],twist[2]],[q(.93,.828,.014),twist[4],twist[3]]]);
      const last=bumperRows.at(-1),pad=flank(s,Z1,lift(Z1));
      B.panel(paint,[sill(Z1),ends[0],...last.slice(1).reverse(),pad]);
      B.panel(paint,[sill(Z1),pad,shoulder(.932),last[0],last[1]]);
      B.rows(grille,[[ends[0],ends[1],ends[2],ends[3],ends[4]],
        [q(.916,.609,.005),q(.912,.62,.004),q(.916,.695,.003),q(.916,.803,.001),q(.913,.84,.004)],
        [q(.879,.616,-.01),q(.881,.63,-.012),q(.886,.698,-.01),q(.892,.805,-.011),q(.897,.847,-.008)]]);
      const runLow=stations.filter(z=>z>=1.756),corners=runLow.map(z=>{
        const u=(z-1.756)/.254,lo=lerp(.179,.25,u),x=xw(z),h=arch(z);
        return [flank(s,z,h+.005),[s*(x-.008),h-.008,z],
          [s*(x-.018),h-.037,z],[s*(x-.052),lo+.041,z-.009*u],
          [s*(x-.077),lo,z-.01*u],[s*.657,.164,z-.015*u]];
      });
      corners.push([shoulder(.932),offset(shoulder(.932),-.006*s,-.018,-.004),
        [s*.904,.416,2.091],[s*.888,.343,2.101],[s*.86,.236,2.087],[s*.657,.175,2.08]]);
      B.rows(grille,corners);
      B.rows(trim,corners.map(a=>a.slice(0,2)));
      B.panel(grille,corners[0]);
      B.panel(grille,corners.at(-1));
      B.panel(grille,[pad,shoulder(.932),last[0],offset(shoulder(.932),-.006*s,-.018,-.004),offset(pad,-s*.008,-.008,0)]);
      const notch=[wt(1.844,.803,-.006),wt(1.913,.788,-.006),wt(1.983,.764,-.011),q(.935,.758,-.018),q(.931,.758,.009),q(.905,.759,.028)];
      B.pipe(ruby,notch,.0115,N(4,6));
      B.pipe(tail,notch.map(p=>offset(p,.006*s,.002,.001)),.0051,N(4,6));
      B.pipe(trim,[...run.map(bar),ends[4]],.0037,5);
      const r0=[.353,.668],node=[.71,.682],tipA=[.903,.759],tipB=[.872,.619];
      const rearlight=(m,a,b,w,d)=>{
        const pts=series(N(5,10),t=>q(lerp(a[0],b[0],t),lerp(a[1],b[1],t),d));
        B.pipe(m,pts,w,N(4,7));
      };
      for(const [a,b] of [[r0,node],[node,tipA],[node,tipB]]){
        rearlight(optic,a,b,.029,.002);
        rearlight(ruby,a,b,.020,.015);
        rearlight(tail,a,b,.0097,.030);
      }
      if(!lite){
        for(const [a,b] of [[r0,node],[node,tipA],[node,tipB]]){
          rearlight(ruby,[a[0],a[1]+.017],[b[0],b[1]+.017],.0031,.03);
          rearlight(ruby,[a[0],a[1]-.013],[b[0],b[1]-.013],.0023,.03);
        }
        const p=x=>q(x,.612-.022*sm(.744,.826,x),.018);
        B.rows(ink,series(17,u=>{
          const x=lerp(.419,.807,u);return [p(x),offset(p(x),0,.022*sin(u*PI),-.003)];
        }));
        rearlight(reverseLight,[.367,.638],[.448,.643],.0069,.016);
        rearlight(satin,[.37,.634],[.449,.638],.003,.012);
      }
      const chmsl=t=>q(.226*t,ridge(.226*t)-.047,-.002);
      bead(ruby,chmsl,.0085,N(8,16),5);
      bead(hi,t=>offset(chmsl(t),0,0,.008),.0057,N(8,16),5);
      B.rows(ink,series(N(6,10),t=>{
        const x=.471*t;return [[x*s,.399,tailZ(x)-.02],[x*s,.713,2.091],[x*s,.875,2.009]];
      }));
    }
    G.WBRevAero?.({...ctx,revSideX:sideX});
    G.WBRevEngine?.(ctx);
    G.WBRevDetail?.details(ctx);
  }
};
})(window);
