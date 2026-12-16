/* MISTBAY • MCL 765
 * Original parametric coachwork inspired by the supplied white long-tail
 * reference. Local shell metres: axle |z| 1.35, +Y up, forward -Z.
 * Nose, tail, cabin and four knuckles are independent finish batches.
 */
(function(G){
'use strict';
const {abs,min,max,sin,cos,sqrt,PI,pow}=Math,TAU=2*PI,F=-1.82,A=2.015;
const sat=x=>min(1,max(0,x)),mix=(a,b,t)=>a+(b-a)*t,
 ease=t=>{t=sat(t);return t*t*(3-2*t)},sm=(a,b,x)=>ease((x-a)/(b-a)),
 bell=(x,m,d)=>Math.exp(-(((x-m)/d)**2));
const points=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i)),
 seq=(a,b,n)=>points(n,u=>mix(a,b,u)),close=r=>r.concat([r[0]]),
 blend=(a,b,t)=>a.map((q,i)=>mix(q,b[i],t)),lift=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z];
const rules={
 width:[[F,.955],[-1.735,.973],[-1.548,.990],[-1.36,.990],[-1.17,.962],[-.98,.929],[-.77,.906],[-.48,.885],[-.16,.872],[.18,.877],[.45,.890],[.66,.925],[.84,.968],[1.042,.986],[1.21,1.003],[1.4,1.009],[1.603,1.004],[1.778,.981],[1.92,.954],[A,.937]],
 shoulder:[[F,.783],[-1.69,.814],[-1.49,.843],[-1.31,.835],[-1.07,.797],[-.83,.782],[-.52,.785],[-.2,.798],[.148,.816],[.45,.846],[.713,.876],[.961,.907],[1.24,.919],[1.472,.913],[1.688,.894],[1.88,.864],[A,.842]],
 crown:[[F,.601],[-1.66,.649],[-1.48,.706],[-1.277,.75],[-1.09,.798],[-.996,.816]],
 waistX:[[-.996,.734],[-.73,.769],[-.43,.786],[-.12,.794],[.24,.805],[.505,.817],[.732,.807],[.959,.768],[1.139,.687],[1.28,.619],[1.404,.546],[1.483,.513]],
 waistY:[[-.996,.776],[-.72,.795],[-.36,.8],[-.07,.815],[.22,.831],[.49,.85],[.736,.868],[.97,.886],[1.15,.882],[1.29,.863],[1.404,.833],[1.483,.816]],
 roof:[[-.435,1.129],[-.32,1.159],[-.11,1.182],[.09,1.188],[.27,1.183],[.464,1.167],[.644,1.137],[.684,1.126]],
 rear:[[.684,1.126],[.77,1.1],[.906,1.05],[1.059,.996],[1.215,.931],[1.371,.866],[1.483,.823]],
 hoodW:[[-.435,.55],[-.23,.546],[.09,.537],[.37,.534],[.603,.543],[.684,.542]],
 rearW:[[.684,.542],[.94,.524],[1.213,.51],[1.483,.512]],
 sill:[[F,.145],[-1.77,.149],[-1.0,.156],[-.68,.154],[-.36,.135],[.08,.137],[.427,.148],[.79,.174],[1.14,.154],[1.77,.14],[A,.145]]
};
// Shape-preserving cubic interpolation. Do not introduce an overshoot at
// the ends of the wheel arches or in the lens/canopy junction.
function curve(a,x){
 if(x<=a[0][0])return a[0][1];if(x>=a.at(-1)[0])return a.at(-1)[1];
 let j=0;while(x>a[j+1][0])j++;
 const dl=(j)=> (a[j+1][1]-a[j][1])/(a[j+1][0]-a[j][0]);
 const slope=i=>{
  if(!i)return dl(0);if(i===a.length-1)return dl(i-1);
  const p=dl(i-1),q=dl(i);return p*q<=0?0:2*p*q/(p+q)
 };
 const l=a[j+1][0]-a[j][0],t=(x-a[j][0])/l;
 return mix(a[j][1],a[j+1][1],ease(t))+t*(1-t)*l*((1-t)*slope(j)-t*slope(j+1))
}
const width=z=>curve(rules.width,z),yb=z=>curve(rules.shoulder,z),baseY=z=>curve(rules.sill,z);
const archFloor=z=>{
 const d=abs(abs(z)-1.35),r=z>0?.404:.392;
 if(d<r)return .349+sqrt(max(0,r*r-d*d));
 return mix(.349,baseY(z),sm(r,r+.066,d))
};
const frontTop=(s,u)=>[s*.955*u,.601+.182*ease(u)+.016*sin(PI*u)**2,F],
 frontSide=(s,v)=>[s*(.955+.049*sin(PI*v)-.028*(1-v)**2),.145+.638*v,F],
 tailTop=(s,u)=>[s*.937*u,.836+.006*ease(u)+.015*sin(PI*u)**2,A],
 tailSide=(s,v)=>[s*(.937+.032*sin(PI*v)-.087*(1-v)**2),.145+.697*v,A];
const tailFace=(s,x,y,d=0)=>[s*x,y,2.307-.292*pow(sat(x/.937),2.55)+d];
const side=(s,z,v,d=0)=>{
 if(abs(z-F)<1e-11)return lift(frontSide(s,v),s*d);
 if(abs(z-A)<1e-11)return lift(tailSide(s,v),s*d);
 const wy=yb(z),y0=archFloor(z),y=mix(y0,wy,v);
 const center=.68+.19*sm(-.55,.65,z),front=sm(-1.009,-.705,z),aft=sm(.982,.464,z),
       depression=front*aft*(.108+.024*sm(-.52,.5,z))*bell(y,.335+.198*sm(-.76,.83,z),.139);
 const turned=front*aft*.061*bell(y,.415+.194*sm(-.88,.44,z),.081);
 const crest=(.016+.053*sm(-.985,-1.34,z)+.033*sm(.85,1.22,z))*(sin(PI*v)**.85);
 const lower=(.046+.031*sm(.320,.61,z))*(1-v)**2;
 const prow=sm(-1.69,F,z),rear=sm(1.872,A,z),sw=1-max(prow,rear);
 const offset=(crest-lower-depression-turned)*sw;
 const boundaryOffset=prow*(.049*sin(PI*v)-.028*(1-v)**2)+rear*(.032*sin(PI*v)-.087*(1-v)**2);
 return [s*(width(z)+offset+boundaryOffset+d),y,z]
};
const screenEnd=(s,u)=>[s*.734*u,.795-.019*u*u,-1.089+.093*u*u];
function screen(s,t,u){
 const q=screenEnd(s,u),p=[s*.55*u,1.129-.031*u*u,-.435+.061*u*u];
 const a=blend(q,p,t);
 a[1]+=.033*sin(t*PI)*(1-.4*u*u);a[2]+=.017*sin(t*PI)*(u*u-.42);
 a[0]+=s*.013*sin(t*PI)*sin(u*PI*.5);
 return a
}
const roof=(s,t,u)=>{
 const z=mix(-.435,.684,t),rock=mix(.061,-.035,ease(t))*u*u,
    crown=mix(.031,.039,ease(t));
 return [s*curve(rules.hoodW,z)*u,curve(rules.roof,z)-crown*u*u,z+rock]
};
const rear=(s,t,u)=>{
 const z=mix(.684,1.483,t),round=(.039-.031*sm(1.25,1.483,z))*u*u;
 return [s*curve(rules.rearW,z)*u,curve(rules.rear,z)-round,z+mix(-.035,0,t)*u*u]
};
const waist=(s,z)=>[s*curve(rules.waistX,z),curve(rules.waistY,z),z];
const sections={frontTop,frontSide,boundary:frontTop,tailTop,tailSide,tailFace,screen,roof,rear,waist,side,width,yb,archFloor};
const canopies=new WeakMap(),wingRigs=new WeakMap();
const patch=(B,m,f,r=24,c=16)=>B.grid(m,c,r,(u,v)=>f(v,u));
const portKnots=[[.444,.367,.408],[.489,.319,.557],[.539,.282,.673],[.61,.249,.777],[.695,.243,.840],[.775,.263,.859],[.848,.328,.831],[.891,.455,.755],[.909,.581,.627]];
const port0=portKnots[0][0],port1=portKnots.at(-1)[0],pb=portKnots.map(([x,y])=>[x,y]),pt=portKnots.map(([x,y,z])=>[x,z]);
const aperture=(s,z,u,d=0)=>side(s,z,mix(curve(pb,z),curve(pt,z),u),d);
function trimMaterial(ctx){
 const {lite,trim,finish}=ctx;
 if(lite)return trim;
 const carbon=finish(0x141921,.29,.353,{envMapIntensity:.63});
 carbon.name='MCL • 2×2 carbon';
 carbon.customProgramCacheKey=()=> 'wb-mcl-twill-2';
 carbon.extensions={derivatives:true};
 carbon.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 mclP;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n mclP=position;');
   sh.fragmentShader='varying vec3 mclP;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',
     '#include <roughnessmap_fragment>\n'+
     'vec2 uvC=vec2(mclP.x+.83*mclP.y,mclP.z-.54*mclP.y);\n'+
     'vec2 tw=mat2(.88,-.48,.48,.88)*uvC*304.;\n'+
     'float f=1.-smoothstep(.39,1.17,length(fwidth(tw)));\n'+
     'float orient=step(2.,mod(floor(tw.x)+floor(tw.y),4.));\n'+
     'float tone=f*((orient-.5)*.33-.123*cos(mix(tw.x,tw.y,orient)*6.283185));\n'+
     'diffuseColor.rgb*=1.+tone;roughnessFactor+=tone*.24;\n'
   ).replace('#include <output_fragment>',
     'float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);\n'+
     'outgoingLight=reflectedLight.directDiffuse*.89+reflectedLight.indirectDiffuse+totalSpecular*(.48+.46*edge);\n#include <output_fragment>');
 };
 return carbon
}
const registry=G.WBCoach ||= {};
registry.mcl={base:'rs',name:'MCL 765',plate:'765',ownPlate:true,fullShell:true,noFillet:true,
  hoodAnchor:{x:0,y:.898,z:-1.179},
  color:0xf3f5f3,alloys:0x161a20,caliper:0x2386ca,sx:1,sy:1,sz:1.012,wscl:1,
  get wheelKit(){return G.WBMclDetail?.wheelKit || G.WBMcLDetail?.wheelKit},
  interior(ctx){
    if(!G.WBMclInterior?.build)return null;
    return G.WBMclInterior.build({...ctx,...canopies.get(ctx.shell),hoodLocal:canopies.get(ctx.shell)?.hood});
  },
  animate(shell,actor,dt,view){
    const w=wingRigs.get(shell);if(!w||dt<=0)return;
    const speed=abs(actor.speed||0),brake=sat(actor.brake||0),down=sm(12,48,speed),airbrake=sm(.13,.84,brake)*sm(9,27,speed);
    const dest=-.035-.048*down-.242*airbrake;
    w.rotation.x=mix(w.rotation.x,dest,1-Math.exp(-min(.064,dt)*7.2));
  },
  details(ctx){
    const {B,shell,lite,T,paint,trim,ink,satin,bright,glass,optic,ruby,drl,tail,hi,reverseLight,
      grille,air,meshCore,series,both,Batch,finish}=ctx;
    const n=(a,b)=>lite?a:b,carbon=trimMaterial(ctx);
    const glazedRoof=finish(0x071423,.22,lite?.223:.209,{envMapIntensity:.36});
    {
      glazedRoof.name='MCL • smoked carbon roof';
      glazedRoof.customProgramCacheKey=()=> 'wb-mcl-roof-film';
      glazedRoof.onBeforeCompile=sh=>sh.fragmentShader=sh.fragmentShader.replace('#include <output_fragment>',
       'float edge=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);\n'+
       'outgoingLight=reflectedLight.directDiffuse*.78+reflectedLight.indirectDiffuse+totalSpecular*(.17+.52*edge);\n#include <output_fragment>');
    }
    const wheelhouse=new T.MeshBasicMaterial({color:0x0a0c11,side:T.DoubleSide,toneMapped:false});
    wheelhouse.name='MCL • shadowed wheelhouse';
    Object.assign(ctx.cockpit,{x:-.326,y:1.012,z:.045});
    // 765LT pearl white, not bare high-metal aluminium. Preserve the base
    // chroma and reduce dark grazing at the curved shoulder.
    paint.metalness=lite?.268:.31;paint.roughness=lite?.235:.265;
    if(!lite){
      paint.clearcoat=.76;paint.clearcoatRoughness=.126;
      glass.opacity=.391;
      const tint=glass.onBeforeCompile;
      glass.customProgramCacheKey=()=> 'wb-mcl-canopy-blueblack';
      glass.onBeforeCompile=function(sh,r){
         tint.call(this,sh,r);
         sh.fragmentShader=sh.fragmentShader.replace('outgoingLight += totalSpecular*.32;',
           'float rearMix=smoothstep(.34,.86,vPane.z);\n'+
           'outgoingLight=(outgoingLight-totalSpecular*.67*rearMix)*(1.-.14*rearMix)+totalSpecular*.15;');
      };
      const original=paint.onBeforeCompile;
      paint.customProgramCacheKey=()=> 'mcl-ceramic-pearl-1';
      paint.onBeforeCompile=function(sh,r){
        original.call(this,sh,r);
        if(sh.uniforms.wbFinish)sh.uniforms.wbFinish.value.set(.178,.82,.052);
      };
    }
    const zBase=Array.from(new Set([...seq(F,A,n(37,86)),F,A,-.996,1.483,port0,port1,
       ...seq(0,.20,n(6,12)).map(t=>mix(F,-.996,t)),
       ...seq(.20,.552,n(7,10)).map(t=>mix(F,-.996,t)),
       ...seq(.552,1,n(9,16)).map(t=>mix(F,-.996,t)),
       ...rules.width.map(p=>p[0]),...portKnots.map(p=>p[0]),
       ...[-1,1].flatMap(s=>seq(-PI/2,PI/2,n(13,31)).map(t=>s*1.35+(s<0?.392:.404)*sin(t))),
       ...[-1,1].flatMap(s=>[-1,1].map(d=>s*1.35+d*(s<0?.458:.47)))
    ])).filter(z=>z>=F&&z<=A).sort((a,b)=>a-b).filter((z,i,a)=>i===0||z-a[i-1]>1e-7);
    const zs=(a,b)=>[a,...zBase.filter(z=>z>a&&z<b),b];
    const vs=n(6,13),rod=n(4,6);
    for(const s of both){
      // Flank is a real thin shell. It ends above the true tyre radius
      // instead of painting a fake wheel circle on a slab.
      const row=(z,v0=0,v1=1)=>points(vs,u=>side(s,z,mix(v0,v1,u)));
      B.rows(paint,zs(F,port0).map(z=>row(z)));
      B.rows(paint,zs(port1,A).map(z=>row(z)));
      const mid=zs(port0,port1),mesh=(k)=>mid.map(z=>points(vs,u=>{
         const a=curve(pb,z),b=curve(pt,z);
         return k?side(s,z,mix(b,1,u)):side(s,z,a*u)
      }));
      B.rows(paint,mesh(0));B.rows(paint,mesh(1));
      // Inset perimeter, returned leather-black throat and slanting fins;
      // the curved pearl-white side fairing has genuine depth.
      const outline=[...mid.map(z=>[z,0]),...points(6,u=>[port1,u]).slice(1),
        ...mid.slice(0,-1).reverse().map(z=>[z,1]),...points(6,u=>[port0,1-u]).slice(1)];
      const mx=(port0+port1)/2;
      const ring=(press,yp,zp)=>outline.map(([z,u])=>aperture(s,mix(z,mx,zp),mix(u,.5,yp),-press));
      const border=ring(0,0,0),outer=ring(.011,.050,.021),throat=ring(.104,.174,.096);
      B.band(carbon,border,outer);
      B.band(ink,outer,throat);
      B.grid(air,n(9,18),3,(u,v)=>{
        const z=mix(port0+.017,port1-.019,u);
        const p=aperture(s,z,v,-.149);return lift(p,0,0,.005)
      });
      B.band(ink,throat,throat.map(q=>lift(q,-s*.058,0,.005)));
      for(const j of [0,1]){
        const blade=(u,v)=>{
          const z=mix(.548+j*.112,.67+j*.113,u)+.063*sin(PI*u)+.078*v-.036*sin(PI*v);
          const lo=curve(pb,z),hi=curve(pt,z),a=mix(.105,.887,u);
          const q=side(s,z,mix(lo,hi,a),-.029-.087*v);
          return lift(q,s*.018*sin(PI*v)*sin(PI*u),-.035*v,.0)
        };
        const ribs=points(n(8,22),t=>[blade(t,0),blade(t,.23),blade(t,.57),blade(t,1)]);
        B.rows(carbon,ribs);
        const lip=ribs.map(r=>r[0]);
        B.band(trim,lip,lip.map(q=>lift(q,-s*.009,-.006,0)));
        if(!lite)B.pipe(satin,lip.map(q=>lift(q,s*.0009,.0005,0)),.0014,4);
      }
      // Wheelarch return flanges and recessed tubs, independent of wheel spin.
      for(const a of [-1.35,1.35]){
        const r=a<0?.392:.404;
        const cut=zs(max(F,a-r-.064),min(A,a+r+.064));
        const lip=cut.map(z=>side(s,z,0));
        const well=lip.map(([x,y,z])=>[s*(abs(x)-.054),y+.006,z]);
        B.band(paint,lip,lip.map(([x,y,z])=>[x-s*.008,y-.006,z]));
        B.band(trim,lip.map(([x,y,z])=>[x-s*.008,y-.006,z]),well);
        // Opaque wheel house continues inward to a closed back panel. At
        // full steering lock (±.66 rad), |x| of the tyre stays ≥ .508 m.
        const under=well.map(([x,y,z])=>[s*.465,y+.014,z]);
        B.band(wheelhouse,well,under);
        B.band(wheelhouse,under,under.map(q=>[q[0],.094,q[2]]));
        B.panel(wheelhouse,[well[0],under[0],[s*.465,.094,under[0][2]],[well[0][0],.094,well[0][2]]]);
        const e=well.at(-1),h=under.at(-1);
        B.panel(wheelhouse,[e,h,[s*.465,.094,h[2]],[e[0],.094,e[2]]]);
        if(!lite)B.pipe(trim,lip.map(q=>lift(q,-s*.005,-.005,0)),.003,5);
      }
      // Slender side skirt with interruption at both arches, lower sweep
      // thickens close to trailing wheel; a flared horizontal tip near the rear.
      const skirt=zs(-.895,.897).map(z=>{
        const q=side(s,z,0),t=sm(.28,.851,z);
        return [lift(q,-s*.027,.014,0),lift(q,s*(.022+.023*t),-.011,0),
          lift(q,s*(.039+.036*t),-.025,0),lift(q,s*(.031+.029*t),-.051,0),
          [s*.689,.095+.022*t,z]];
      });
      B.rows(carbon,skirt);B.panel(carbon,skirt[0]);B.panel(carbon,skirt.at(-1));
      if(!lite){
        const handle=points(17,t=>{
          const z=.446+.124*t,y=.805+.026*t,h=archFloor(z);
          const p=side(s,z,sat((y-h)/(yb(z)-h)),.0052);
          return [lift(p,0,-.010*sin(PI*t),0),p,lift(p,0,.003*sin(PI*t),0),lift(p,-s*.005,.006*sin(PI*t),0)];
        });
        B.rows(optic,handle);
        B.pipe(satin,handle.map(q=>lift(q[1],s*.0009,0,0)),.0015,4);
        B.pipe(satin,skirt.map(q=>lift(q[2],0,-.0004,0)),.0014,5);
        const seam=(a,b,v0,v1)=>points(30,t=>{
         const z=mix(a,b,t)+.011*sin(t*PI);
         return side(s,z,mix(v0,v1,t),.0016)
        });
        B.pipe(ink,seam(-.925,-1.037,.04,.955),.0021,5);
        const trail=points(42,t=>{
          const z=.368+.279*t-.046*sin(t*PI);
          const q=side(s,z,mix(.015,.99,t),.0014);
          if(z>port0&&z<port1&&q[1]>aperture(s,z,0)[1]&&q[1]<aperture(s,z,1)[1])return lift(q,-s*.094,0,0);
          return q
        });
        B.pipe(ink,trail,.00165,5);
        const fuel=points(32,t=>{
          const z=1.125+.094*cos(TAU*t),y=.854+.038*sin(TAU*t);
          return side(s,z,sat((y-archFloor(z))/(yb(z)-archFloor(z))),.0016)
        });
        if(s>0)B.pipe(trim,fuel,.0018,4);
        const led=z=>lift(side(s,z,.364),s*.006,.007,0);
        B.pipe(ink,points(7,t=>led(-1.805+.043*t)),.0068,5);
        B.pipe(satin,points(7,t=>lift(led(-1.804+.043*t),s*.004,.0006,0)),.0032,5);
      }
    }
    B.box(wheelhouse,0,.133,.036,1.31,.088,3.62);

    // The swept bonnet is one large light-catching pressing, including
    // the contact patches across the tops of the front wheel arches.
    const hood=(s,t,u)=>{
      const q=screenEnd(s,u),z=mix(F,q[2],t);
      const x=s*mix(.955,.734,ease(t))*u;
      const skin=curve(rules.crown,z)+.182*ease(u)*(1-sm(0,1,t))-.019*u*u*sm(.22,1,t)+.016*sin(PI*u)**2*(1-t);
      const dy=q[1]-(curve(rules.crown,q[2])-.019*u*u);
      return [x,skin+dy*sm(.28,1,t),z]
    };
    const currentSections={...sections,hood};
    canopies.set(shell,currentSections);
    const fender=(s,t,u)=>{
      const a=hood(s,t,1),b=side(s,a[2],1),p=blend(a,b,u);
      const k=bell(a[2],-1.468,.284);
      const liftY=(.043*k+.007)*pow(sin(PI*u),1.28)*sm(0,.21,t);
      p[1]+=liftY;
      return p
    };
    const zwd=-.996,roofEnd=1.483;
    const deckSide=(s,z,u)=>{
      const a=waist(s,z),b=side(s,z,1);const q=blend(a,b,u);
      const dh=.036*bell(z,1.235,.43)+.012*bell(z,-.95,.24);
      q[1]+=dh*sin(PI*u)+.008*sm(.53,1.05,z)*sin(PI*u)**2;
      return q
    };
    const frontUS=seq(0,1,n(12,27)),frontVS=seq(0,1,vs),
      tailUS=seq(0,1,n(13,28)),tailVS=frontVS;
    const rearDeck=(s,t,u)=>{
      if(t>=.999999999)return tailTop(s,u);
      const z=mix(roofEnd,A,t),w=mix(.513,.937,pow(t,.716)),q=.823-.008*u*u,
        y1=tailTop(s,u)[1];
      const d=.012*sin(PI*t)*sin(PI*u)+.024*sin(PI*t)*pow(u,3)+ .01*sm(0,.17,t)*sm(1,.82,t)*(1-u*u);
      const y=mix(q,y1,t)+d+.026*sm(0,.48,t)*sm(1,.56,t)*pow(u,6);
      return [s*w*u,y,z]
    };
    for(const s of both){
      B.rows(paint,points(n(15,40),t=>frontUS.map(u=>hood(s,t,u))));
      const last=hood(s,0,1);
      // One deliberate, recessed bonnet slot on each side, plus three
      // pressure-release louvres above the front tyres.
      const flux=(a,b,c,d,n1)=>{
        // Elliptical tapered cut long in z, with its outer wall supported
        // directly off the original pressed bonnet rather than a slab.
        const contour=(f,bias=0)=>points(n1,r=>{
          const th=TAU*r,v=sin(th),u=cos(th),t=sat(a+(b-a)*v*f),q=sat(c+(d-c)*u*f+bias*v);
          const p=hood(s,t,q);p[1]+=.0042+.0005*v;return p
        });
        const rim=contour(1,.043),g=contour(.88,.043).map(p=>lift(p,0,.0009,0));
        const core=contour(.77,.034).map(p=>lift(p,0,.0023,0));
        B.band(trim,rim,g);
        B.band(carbon,g,core);
        B.panel(ink,core.slice(0,-1));
        const vane=points(n(5,12),t=>{
          const a=hood(s,mix(.49,.804,t),mix(.655,.735,t)),p=lift(a,0,.006-.0008*t,0);
          return [p,lift(p,s*.007,.0021,-.002),lift(p,s*.013,-.0004,0)]
        });
        B.rows(satin,vane)
      };
      flux(.661,.856,.690,.739,n(15,32));
      // Real fender vent apertures: carve them into the surfacing loft
      // (small intake trim must not sit on top of opaque white paint).
      const z0=.20,z1=.552,u0=.375,u1=.738,stations=Array.from(new Set([0,z0,z1,1,...zs(F,-.996).map(z=>(z-F)/(-.996-F))].map(t=> Math.round(t*1e8)/1e8))).sort((a,b)=>a-b);
      const patchAt=(rows,lo=0,hi=1)=>rows.map(t=>points(n(5,14),u=>fender(s,t,mix(lo,hi,u))));
      B.rows(paint,patchAt(stations.filter(t=>t>0&&t<=z0)));
      B.panel(paint,[last,...patchAt([stations[1]])[0].slice().reverse()]);
      B.rows(paint,patchAt(stations.filter(t=>t>=z1)));
      const ventRows=stations.filter(t=>t>=z0&&t<=z1);
      B.rows(paint,patchAt(ventRows,0,u0));
      B.rows(paint,patchAt(ventRows,u1,1));
      const rim=[...seq(u0,u1,n(6,12)).map(u=>fender(s,z0,u)),...ventRows.slice(1).map(t=>fender(s,t,u1)),
        ...seq(u1,u0,n(6,12)).slice(1).map(u=>fender(s,z1,u)),...ventRows.slice(0,-1).reverse().map(t=>fender(s,t,u0))];
      const innerR=rim.map(([x,y,z])=>[mix(x,s*.846,.064),y-.006,mix(z,-1.484,.077)]);
      B.band(trim,rim,innerR);
      B.band(ink,innerR,innerR.map(p=>lift(p,0,-.025,0)));
      B.grid(ink,n(7,13),3,(u,t)=>lift(fender(s,mix(z0,z1,t),mix(u0,u1,u)),0,-.031,0));
      for(let i=0;i<3;i++){
         const start=z0+.014+i*.106;
         const fins=points(n(6,15),u=>{
           const a=fender(s,start+.046*u,mix(u0+.016,u1-.013,u));
           return [lift(a,0,-.012,-.011),lift(a,0,.001,.011),
               lift(a,0,.0115*sin(PI*u)**.84+.002,.026),lift(a,0,.003,.049),
               lift(a,0,-.018,.074)]
         });
         B.rows(carbon,fins);B.band(ink,fins.map(r=>r[4]), fins.map(r=>lift(r[4],0,-.010,.009)));
         if(!lite)B.pipe(satin,fins.map(q=>lift(q[2],0,.0006,0)),.0011,4);
      }
      B.rows(paint,zs(zwd,roofEnd).map(z=>points(n(7,17),u=>deckSide(s,z,u))));
      // The rear glass comes down to its own 512 mm x-axis hard-point. A
      // secondary white fillet closes the side shoulder behind that point.
      const edgeR=tz=>rearDeck(s,tz,1);
      B.rows(paint,points(n(12,29),t=>tailUS.map(u=>rearDeck(s,t,u))));
      const shoulder=seq(roofEnd,A,n(14,33)).map(z=>{
        const t=(z-roofEnd)/(A-roofEnd),a=edgeR(t),b=side(s,z,1);
        return points(n(6,10),u=>{
          const p=blend(a,b,u);p[1]+=.044*sin(PI*u)*sm(0,.1,t)*sm(.83,.45,t);
          if(t<1e-10)return deckSide(s,roofEnd,u);
          return p
        })
      });
      // Last stations of this triangular surplus patch have zero width;
      // turn them into a single fan instead of uploading duplicate triangles.
      B.rows(paint,shoulder.slice(0,-1));
      B.panel(paint,[tailTop(s,1),...shoulder.at(-2).slice().reverse()]);
      // Smooth black roof, ballistic windshield and rear window.
      patch(B,glass,(t,u)=>screen(s,t,u),n(9,24),n(9,24));
      patch(B,glazedRoof,(t,u)=>roof(s,t,u),n(13,31),n(8,21));
      patch(B,glass,(t,u)=>rear(s,t,u),n(10,27),n(8,22));
      const rimz=[...points(n(10,26),t=>screen(s,t,1)),...points(n(13,32),t=>roof(s,t,1)).slice(1),
        ...points(n(13,37),t=>rear(s,t,1)).slice(1)];
      const frame=(p,j)=>{const q=waist(s,p[2]),a=sm(0,.157,j)*sm(1,.84,j);
        const high=lift(blend(p,q,.084+.36*(1-a)),s*(.005+.018*a),-.003,.002),
          low=lift(blend(q,p,.083+.34*(1-a)),s*(.007+.014*a),.004,.001);
        return [p,high,low,q]
      };
      const frames=rimz.map((p,j)=>frame(p,j/(rimz.length-1)));
      B.rows(optic,frames.map(q=>q.slice(0,2)));
      B.rows(optic,frames.map(q=>q.slice(2)));
      B.rows(glass,frames.map(q=>[q[1],lift(blend(q[1],q[2],.48),s*.005),q[2]]));
      B.pipe(trim,close([...frames.map(q=>q[1]),...frames.slice().reverse().map(q=>q[2])]),.0048,rod);
      if(!lite){
        const join=frames.findIndex(f=>f[0][2]>.39);
        const J=frames[join],K=frames[join-2];
        B.rows(ink,[[J[1],lift(blend(J[1],J[2],.56),s*.005),J[2]],
          [K[1],lift(blend(K[1],K[2],.56),s*.005),K[2]]]);
        B.pipe(carbon,frames.map(q=>lift(q[0],0,.001,0)),.0041,5);
        B.pipe(ink,points(24,u=>lift(screen(s,.018,u),0,.003,0)),.0045,5);
        B.pipe(ink,points(25,u=>lift(screen(s,.984,u),0,.0018,0)),.0046,5);
        B.pipe(ink,points(26,u=>lift(rear(s,.981,u),0,.0016,0)),.0037,5);
        // One sprung rack wiper plus a close-up retaining nut.
        const wiperA=points(21,t=>lift(screen(s,.047+.039*t+.011*sin(PI*t),.15+.647*t),0,.008,-.001));
        B.pipe(ink,wiperA,.0048,5);
        B.pipe(trim,wiperA.slice(1,-2).map(p=>lift(p,0,.005,0)),.0031,5);
        if(s<0)B.pipe(ink,[lift(screen(s,.032,.87),0,.012,0),wiperA[12]],.0057,5);
        const shut=points(40,t=>{
          const u=.877+.060*sm(0,.77,t),v=.03+.919*t;
          return lift(hood(s,v,u),0,.00165,0)
        });
        B.pipe(trim,shut,.00165,5);
      }
      // Roof width is now narrower than the high side glass; these subtle
      // dark satin edging rolls catch light independent of the pearlescent paint.
      const lightwell=points(n(8,18),t=>lift(waist(s,mix(-.933,.72,t)),s*.009,-.003,0));
      B.pipe(optic,lightwell,.0036,rod);
      // A wing mirror is a sculpted teardrop (not a box on stilts): bead,
      // black glass-side cradle and pearl rear view reflective facet.
      const stem=[[s*.765,.795,-.655],[s*.833,.813,-.704],[s*.911,.915,-.667]];
      B.pipe(carbon,stem,t=>.024-.006*t,n(5,8));
      const outline=points(n(14,31),t=>{
        const a=t*TAU,c=cos(a),v=sin(a);
        return [.986+.111*c,.924+.059*v-.013*c+.008*sin(2*a)]
      });
      const mir=(s0,k,z)=>outline.map(([x,y])=>[s0*mix(.987,x,k),mix(.92,y,k),z+.049*(x-.981)]);
      const rings=[mir(s,.109,-.784),mir(s,.78,-.748),mir(s,1,-.684),mir(s,.985,-.628),mir(s,.928,-.616)];
      B.rows(carbon,rings);
      B.band(optic,rings.at(-1),mir(s,.842,-.614));
      B.panel(optic,mir(s,.848,-.612).slice(0,-1));
      if(!lite)B.band(satin,mir(s,.789,-.611),mir(s,.753,-.610));
      if(!lite)B.grid(bright,10,2,(u,v)=>{
         const a=PI*(.62+.62*u),q=mir(s,.92,-.701),i=Math.round((a/TAU)*(q.length-1));
         return lift(q[i],0,v*.0011,-.0021)
      });
    }

    // The bank of slots vents the rear powertrain and runs beneath the
    // swept air brake, just ahead of the centre exit in the tail module.
    const ventCore=(s,t,u)=>{
      const z=mix(1.492,1.921,t),f=(z-roofEnd)/(A-roofEnd),full=mix(.513,.937,pow(f,.716));
      const x=mix(.027,.343,u)*(.9+.1*t)*(.91+.09*sin(PI*t));
      return lift(rearDeck(s,f,x/full),0,.003-.0018*sin(PI*u),0)
    };
    for(const s of both){
      const ventRows=points(n(11,24),t=>[ventCore(s,t,0),ventCore(s,t,.20),ventCore(s,t,.69),ventCore(s,t,1)]);
      B.rows(carbon,ventRows);
      const edge=ventRows.map(row=>row[3]);
      B.band(ink,edge,edge.map(q=>lift(q,0,-.004,0)));
      for(let i=0;i<5;i++){
        const q=.147+.147*i;
        const r=points(n(6,12),t=>{
          const p=ventCore(s,q-.037*t,mix(.10,.976,t));
          return [lift(p,0,.001,-.002),lift(p,0,.012*sin(PI*t)+.006,.003),lift(p,0,.007,.011),
            lift(p,0,.001,.015),lift(p,0,-.002,.013)]
        });
        B.rows(ink,r); if(!lite)B.pipe(air,r.map(v=>lift(v[2],0,.0008,0)),.0014,4);
      }
    }
    const Wing=new T.Group();Wing.name='MCL • active airbrake';Wing.position.set(0,.959,1.982);
    Wing.rotation.x=-.035;shell.add(Wing);wingRigs.set(shell,Wing);
    const W=new Batch(Wing),wing={pivot:Wing.position.clone(),lowZ:1.723,highZ:2.322,lowY:.967,highY:1.152};
    function wingChord(s,x,u,bottom){
      const a=x/.977,round=a**8;
      const lead=1.801-.047*sin(PI*a)+.105*a**2+.059*round;
      const back=2.284+.047*sin(PI*a*.9)-.093*round-.028*sm(.008,.17,a);
      const z=mix(lead,back,u);
      const rise=.016+.091*sm(.09,.56,a)-.033*sm(.78,1,a);
      const camber=.039*sin(PI*u)-.028*u-.014*sm(.9,1,u);
      const y=rise+camber-(bottom?.012+.009*sin(PI*u):0);
      return [s*x,y,z-1.982]
    }
    for(const s of both){
      const lanes=seq(0,.977,n(11,25)),cf=n(10,19);
      const top=lanes.map(x=>points(cf,t=>wingChord(s,x,t,false)));
      const under=lanes.map(x=>points(cf,t=>wingChord(s,x,t,true)));
      W.rows(paint,top);W.rows(carbon,under);
      W.band(carbon,top.map(r=>r[0]),under.map(r=>r[0]));
      W.band(paint,top.map(r=>r.at(-1)),under.map(r=>r.at(-1)));
      W.band(paint,top.at(-1),under.at(-1));
      if(!lite)W.pipe(air,under.map(r=>lift(r.at(-1),0,-.001,0)),.0015,4);
      // Twin sculpted cantilever supports with a rotating hinge and anchor.
      const sx=.43;
      const pole=(dx,k=0)=>[[sx-.061,.861,1.88],[sx-.082,.859,2.045],[sx+.045,.87,2.128],
          [sx+.077,.924,2.044],[sx+.018,.993,1.978],[sx-.033,.985,1.983],[sx-.05,.902,1.887]]
        .map(([x,y,z])=>[s*(x+dx),y+k,z]);
      const a=pole(-.013),b=pole(.013);
      B.panel(carbon,a);B.panel(carbon,b);B.band(ink,close(a),close(b));
      // The fixed column ends in an axle. The moving blade carries a
      // full-depth clevis, so there is no levitating wing at any position.
      B.orb(air,s*sx,.959,1.982,.041,.020,.024,n(8,15));
      const lug=(dx)=>{
        const x=sx+dx,p=t=>lift(wingChord(s,x,t,true),0,.005,0);
        return [[s*x,-.019,-.021],[s*x,-.024,.004],[s*x,-.01,.026],[s*x,.019,.040],
          [s*x,.044,.067],p(.619),p(.402),p(.243),[s*x,.043,-.067],[s*x,.012,-.036]];
      };
      const inner=lug(-.021),outer=lug(.021);
      W.panel(carbon,inner);W.panel(carbon,outer);W.band(air,close(inner),close(outer));
      if(!lite){
        B.orb(bright,s*(sx+.037),.959,1.982,.006,.009,.011,10);
        B.pipe(satin,[lift(a[3],0,.0015,0),lift(a[4],0,.0015,0)],.0017,4);
        const rim=points(21,t=>{const a=t*TAU;return [s*(sx+.024),.959+.020*sin(a),1.982+.024*cos(a)]});
        B.pipe(trim,rim,.00165,4);
      }
    }
    // The front axle and tyre wells do not move. The last 52cm of the
    // rear skin is shortened continuously approaching the valance, to
    // match the reference's compact overhang without folding sections.
    const compact=z=>z-.114*sm(1.783,2.374,z);
    const warpRear=(batch,z0=0)=>{
      for(const {p,i} of batch.sets.values()){
        for(let j=2;j<p.length;j+=3)p[j]=compact(z0+p[j])-compact(z0);
        let k=0;
        for(let j=0;j<i.length;j+=3){
          const a=i[j]*3,b=i[j+1]*3,c=i[j+2]*3,dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],
             ex=p[c]-p[a],ey=p[c+1]-p[a+1],ez=p[c+2]-p[a+2],
             x=dy*ez-dz*ey,y=dz*ex-dx*ez,z=dx*ey-dy*ex;
          if(x*x+y*y+z*z>1e-19){i[k++]=i[j];i[k++]=i[j+1];i[k++]=i[j+2]}
        }
        i.length=k;
      }
    };
    warpRear(W,Wing.position.z);
    Wing.position.z=compact(Wing.position.z);
    W.flush(!lite,true);
    const ext={...ctx,mclSections:{...currentSections,topU:frontUS,sideV:frontVS,tailU:tailUS,tailV:tailVS},carbon,wing,arch:archFloor,
      frontTop,frontSide,tailTop,tailSide,tailFace};
    if(typeof G.WBMclFront==='function')G.WBMclFront(ext);
    if(typeof G.WBMclTail==='function')G.WBMclTail(ext);else G.WBMclTail?.details?.(ext);
    warpRear(B);
  }
};
})(window);
