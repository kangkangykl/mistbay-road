/* MISTBAY • LT longtail front closure
 * Original geometry, no textures or external assets. Shared metres: -Z front.
 * Fits the main coach skin at z=-1.82. Lamp baskets and intake channels have depth.
 */
(function(G){
'use strict';
const N0=[[0,.482],[.20,.481],[.34,.488],[.46,.505],[.54,.535],[.625,.593],[.715,.648],[.804,.696],[.883,.718],[.951,.713],[1,.666]];
const Z0=[[0,-2.368],[.202,-2.361],[.397,-2.338],[.56,-2.301],[.695,-2.251],[.802,-2.184],[.892,-2.106],[.948,-2.042],[1,-1.967]];
const B0=[[0,.313],[.21,.312],[.322,.318],[.413,.341],[.534,.354],[.669,.337],[.777,.295],[.89,.224],[.963,.177],[1,.192]];
// Face coordinates normalized to the outer front shoulder. The two curves
// meet at the medial tip and close asymptotically at the tall lateral tip.
const L0=.514,L1=.963,X=.927,Z=-1.82;
const LT=[[0,.427],[.035,.453],[.18,.505],[.35,.553],[.56,.610],[.744,.649],[.894,.669],[.953,.662],[.987,.645],[1,.617]];
const LB=[[0,.427],[.023,.411],[.096,.399],[.281,.391],[.45,.377],[.60,.373],[.708,.395],[.821,.448],[.916,.517],[.979,.568],[1,.617]];
const PL0=.355,PL1=.963;
const PL=[[0,.322],[.043,.276],[.14,.212],[.271,.151],[.438,.133],[.637,.131],[.791,.136],[.911,.151],[.966,.164],[1,.177]];

function stockTop(s,u){
  return [s*.955*u,.651-.007*u*u+.139*(((x)=>x*x*(3-2*x))(Math.min(1,Math.max(0,(u-.44)/.56))))+.006*Math.sin(u*Math.PI)**2,Z];
}
function stockSide(s,v){
  return [s*(.955+.049*Math.sin(Math.PI*v)-.028*(1-v)**2),.145+.638*v,Z];
}
// Publishes a compatible fallback contract for the independent fixture only.
G.WBMclFront=function(ctx){
  const {B,lite,paint,trim,ink,satin,bright,optic,drl,grille,series,lerp,lerp3,clamp,sm,spline,finish,both}=ctx;
  const shared=ctx.mclSections||{};
  const topBound=shared.frontTop||shared.boundary||stockTop, sideBound=shared.frontSide||stockSide;
  const N=(l,h)=>lite?l:h,pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos,H=Math.max;
  const offset=(q,x=0,y=0,z=0)=>[q[0]+x,q[1]+y,q[2]+z];
  const lin=(a,b,n)=>series(n,t=>lerp(a,b,t));
  const union=(...sets)=>[...new Set(sets.flat().map(x=>+x.toFixed(6)))].sort((a,b)=>a-b);
  const curve=(pts,x)=>spline(pts,clamp(x));
  const yTop=u=>curve(N0,u),zTop=u=>curve(Z0,u),yLo=u=>curve(B0,u);
  const yCut=(a,u)=>curve(a,(u-L0)/(L1-L0));
  const lowerPort=u=>curve(PL,(u-PL0)/(PL1-PL0));
  const rollHeight=u=>Math.min(.036+.035*(1-u),u>L0&&u<L1?Math.max(.019,yTop(u)-yCut(LT,u)-.009):.080);
  const yJoin=u=>yTop(u)-rollHeight(u);
  const face=(s,u,y,delta=0)=>{
    const r=clamp((yTop(u)-y)/.42),
      center=.016*sm(.58,.14,u)*Math.exp(-(((y-.379)/.091)**2)),
      sweep=.075*sm(.45,.9,u)*sm(1,.88,u)*sm(.56,.31,y),
      z=zTop(u)+.034*r*r-.013*sin(r*pi)+.024*sm(.846,1,u)*sm(.49,.211,y)-center-sweep;
    return [s*X*u,y,z+delta];
  };
  const noClip=p=>[p[0],H(.075,p[1]),p[2]];
  const carbon=lite?trim:finish(0x0d1117,.040,.434,{envMapIntensity:.135});
  if(!lite){
    carbon.name='LT spread-tow carbon';
    carbon.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec3 wbCF;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwbCF=position;');
      sh.fragmentShader='varying vec3 wbCF;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 pCF=vec2(wbCF.x+.43*wbCF.z,wbCF.y-.38*wbCF.z)*vec2(238.,247.);
        vec2 qCF=fract(vec2(pCF.x+pCF.y,pCF.x-pCF.y));
        float rowCF=mod(floor(pCF.x+pCF.y)+floor((pCF.x-pCF.y)*.5),2.);
        float thinCF=(smoothstep(.28,.48,abs(qCF.x-.5))+smoothstep(.29,.48,abs(qCF.y-.5)))*.17;
        float visCF=1.-smoothstep(.4,1.2,max(length(dFdx(pCF)),length(dFdy(pCF))));
        diffuseColor.rgb*=mix(1.,mix(.84,1.15,rowCF)-thinCF*.75,visCF);
      `).replace('#include <output_fragment>',
      'outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+totalSpecular*.57;\n#include <output_fragment>');
    };
  }
  const lacquer=lite?optic:finish(0x07090b,.17,.19,{envMapIntensity:.35});
  const polished=lite?bright:finish(0xa0a8ae,.54,.216,{envMapIntensity:.62});
  const ceramic=lite?paint:finish(0xe3e6ec,.12,.39,{envMapIntensity:.52});
  const enamel=lite?ink:finish(0x111922,.37,.38,{envMapIntensity:.51});
  const flag=lite?satin:finish(0x264f8a,.03,.42);
  const rad=lite?grille:finish(0x080a0e,.12,.72,{envMapIntensity:.19});
  if(!lite){
    rad.name='LT cold-air mesh';
    rad.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec2 wbGrid;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwbGrid=position.xy*vec2(54.,58.);');
      sh.fragmentShader='varying vec2 wbGrid;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float cell=min(length(fract(wbGrid)-.5),length(fract(wbGrid+.5)-.5));
        float stress=max(.03,min(.29,.64*(fwidth(wbGrid.x)+fwidth(wbGrid.y))));
        diffuseColor.rgb*=mix(.20,1.32,smoothstep(.329-stress,.351+stress,cell));
      `);
    };
  }
  // Full detail uses the seven editable Blender materials as native Web meshes.
  // Keep the old procedural lower geometry for lite or if the file is absent.
  const baked=!lite&&G.WBMclV4NativeFront;
  const frontMats=baked?{lacquer,
    well:finish(0x10151b,.11,.395,{envMapIntensity:.18}),
    carbon,satin:polished,
    lens:finish(0x668195,.43,.167,{envMapIntensity:.32}),
    drl,recess:finish(0x070a0e,.12,.68,{envMapIntensity:.12})
  }:null;
  const topKnots=Array.isArray(shared.topU)?shared.topU:lin(0,1,N(13,27));
  const sideKnots=Array.isArray(shared.sideV)?shared.sideV:lin(0,1,N(8,19));
  const zKnots=union(lin(0,1,N(6,13)),[.107,.987]);
  const eyeRows=N(5,8),faceSideV=lin(0,1,eyeRows*2-1);
  const faceKnots=union(lin(0,1,N(10,28)),lin(L0,L1,N(9,25)),lin(PL0,PL1,N(8,17)),
     [L0,L1,PL0,PL1,.202,.322,.413,.534,.669,.777,.89,.96]);
  const head=faceKnots.filter(u=>u>=L0 && u<=L1),low=faceKnots.filter(u=>u>=PL0 && u<=PL1);
  const hood=(s,u,t)=>{
    const a=face(s,u,yTop(u)),e=topBound(s,u);
    const q=lerp3(a,e,t);
    // Soft single crown with a raised pressed fender behind each light.
    q[1]+=.009*(1-.48*u)*sin(pi*t)**1.24+.005*sm(.60,0,u)*sin(pi*t)**1.44;
    q[1]+=.012*sin(pi*t)**1.8*sm(.52,.859,u)*sm(1,.879,u);
    // A shallow valley beside the wing fades with zero slope at both joins.
    if(!lite)q[1]-=.009*sin(pi*t)**2*Math.exp(-(((u-.53-.09*t)/.102)**2));
    return q;
  };
  // Tangent-controlled blending: a compact trim-free nose radius.
  const bow=(s,u,t)=>{
    const y=yJoin(u),a=face(s,u,y),a1=face(s,u,y+.0005),d=hood(s,u,0),d1=hood(s,u,.004);
    const h=d[1]-a[1],m=Math.min(.034,h*.118*(d1[2]-d[2])/Math.max(.00015,d1[1]-d[1]));
    const b=offset(a,0,h*.47,(a1[2]-a[2])*h*.47/.0005),c=offset(d,0,-h*.118,-m);
    // No forward overshoot curve: a consistent radius across the width.
    const q=1-t;return a.map((k,i)=>q*q*q*k+3*q*q*t*b[i]+3*q*t*t*c[i]+t*t*t*d[i])
  };
  const band=(m,s,xx,fy,gy,d=0,rows=N(3,4))=>
    B.rows(m,xx.map(u=>lin(fy(u),gy(u),rows).map(y=>face(s,u,y,d))));
  // Splitter top has an elevation and a swept rounded lip; its outline is
  // independent of the upper skin but closes against it at the sides.
  const shoe=(s,u,f=0)=>{
    const outer=sm(.62,1,u),x=X*u*(1.027+.014*outer)-.020*sm(.8,1,u)*(1-f)**2,
      y=.102+.019*outer+.027*sm(.933,1,u),z=zTop(u)-.044+.047*sm(.515,.18,u)-.075*sm(.45,.9,u)*sm(1,.88,u);
    return noClip([s*x-s*.038*f*sm(.801,1,u),y+.007*sin(pi*f)-.022*f,z+lerp(.242,.174,sm(.818,1,u))*f+(.024+.017*sm(.54,.96,u))*(1-f)**2]);
  };
  // Build an adhesive, finite-width ribbon. The shape of the light is
  // produced by its lens trace, never by a cluster of disconnected spheres.
  const ribbon=(m,s,xx,when,w,delta,steps=2)=>{
    B.rows(m,xx.map((x,j)=>series(steps,t=>face(s,x,when(x)+(t-.5)*w(j/(xx.length-1)),delta))));
  };
  function lamp(s){
    const top=u=>yCut(LT,u),btm=u=>yCut(LB,u),p=(u,v,d=0)=>face(s,u,lerp(btm(u),top(u),v),d);
    const rim=[...head.map(u=>[u,top(u)]),...head.slice(1,-1).reverse().map(u=>[u,btm(u)]),[L0,top(L0)]];
    const ring=(r,d)=>rim.map(([u,y])=>face(s,lerp(.756,u,r),lerp(.544,y,r),d));
    // Real opening with matching sampled arcs and a fully closed return,
    // including the tiny inner point and the outer lens shoulder.
    B.rows(paint,[ring(1,0),ring(.994,.003),ring(.980,.010)]);
    B.rows(lacquer,[ring(.980,.010),ring(.958,.028),ring(.929,.056),ring(.887,.084)]);
    B.rows(carbon,[ring(.887,.084),ring(.845,.113),ring(.81,.143)]);
    B.rows(grille,[ring(.81,.143),ring(.42,.153),ring(.003,.163)]);
    // The lower air inlet catches light along its scoop, not at its dark rear.
    B.rows(carbon,lin(.516,.942,N(14,36)).map(u=>[p(u,.096,.059),p(u,.172,.093),p(u,.285,.131),p(u,.357,.153)]));
    const bladeU=lin(.554,.942,N(20,38));
    const bladeY=u=>{
      const t=clamp((u-.554)/.388);return .431+.069*t+.052*t*t+.031*t*t*t;
    };
    const w=t=>.010*sm(.068,.19,t)*sm(1,.95,t);
    ribbon(lacquer,s,bladeU,bladeY,t=>.030*sm(0,.14,t)*sm(1,.91,t),.029,3);
    ribbon(polished,s,bladeU,bladeY,t=>.013*sm(.076,.22,t)*sm(1,.90,t),.020,3);
    ribbon(drl,s,bladeU,u=>bladeY(u)-.004,w,.015,3);
    if(!lite){
      // The upper optic is a single tapered reflector behind a smoked brow.
      const brow=lin(.696,.947,32),f=u=>top(u)-.036;
      ribbon(lacquer,s,brow,f,t=>.058*sin(pi*t)**.48,.036,3);
      const bank=lin(.743,.937,23);
      B.rows(polished,bank.map(u=>{
        const t=clamp((u-.743)/.194),h=.017*sin(pi*t)**.58;
        return [face(s,u,f(u)-h,.030),face(s,u,f(u)-.24*h,.019),face(s,u,f(u)+h,.027)];
      }));
      for(let j=0;j<6;j++){
        const u=.781+j*.024;
        B.pipe(enamel,[face(s,u-.004,f(u)-.010,.021),face(s,u,f(u),.016),face(s,u+.004,f(u)+.009,.019)],.0018,4);
      }
      B.orb(bright,...face(s,.899,f(.899),.017),.014,.010,.006,12);
      ribbon(enamel,s,lin(.572,.934,25),u=>lerp(btm(u),top(u),.14),t=>.012*sin(pi*t),.047);
      for(let i=1;i<8;i++){
        const u=.544+.0461*i,y=bladeY(u),q=face(s,u,y,.022);
        B.pipe(polished,[offset(q,-.007*s,.006,0),offset(q,.002*s,.005,-.001),offset(q,.009*s,.001,-.0005)],.00092,4);
      }
      // Small bumper parking sensor, just below the eye's inner corner.
      const ring=series(17,t=>face(s,.70+.0067*cos(t*tau)/X,.342+.0067*sin(t*tau),-.0016));
      B.pipe(satin,ring,.0009,4);
    }
  }

  function nosePlate(){
    if(lite)return;
    // Fictional plate and emblem; compact all-vector relief.
    const glyphs={'7':['11111','00001','00010','00100','01000','01000','01000'],
      '6':['01111','10000','10000','11110','10001','10001','01110'],
      '5':['11111','10000','10000','11110','00001','00001','11110'],
      'L':['10000','10000','10000','10000','10000','10000','11111'],
      'T':['11111','00100','00100','00100','00100','00100','00100']};
    const z=-2.403,y=.332,dx=.234,dy=.056;
    const roundRect=(m,z0,off=0)=>{
      const p=[];
      for(let k=0;k<4;k++){
        const a=k*pi*.5,qx=(k===0||k===3?1:-1),qy=k<2?1:-1;
        for(let i=0;i<=4;i++){
          const b=a+i*pi*.125;p.push([qx*(dx-.012+off)+.012*cos(b),y+qy*(dy-.012+off)+.012*sin(b),z0]);
        }
      }
      B.panel(m,p);return p;
    };
    const back=roundRect(enamel,z+.007,.004),front=roundRect(ceramic,z);
    B.rows(enamel,[back.concat([back[0]]),front.concat([front[0]])]);
    B.box(flag,dx-.021,y,z-.001,.037,.099,.002);
    let cx=-.147;const size=.0113;
    for(const chr of '765 LT'){
      if(chr===' '){cx+=.025;continue}
      for(let i=0;i<7;i++){
        const yy=y+(3-i)*size,zm=z-.0025;
        for(let j=0;j<5;){
          if(glyphs[chr][i][j++]!=='1')continue;
          const a=j-1;while(j<5&&glyphs[chr][i][j]==='1')j++;
          const x1=-(cx+(a-.50)*size),x2=-(cx+(j-.50)*size);
          B.panel(enamel,[[x1,yy-size*.5,zm],[x2,yy-size*.5,zm],[x2,yy+size*.5,zm],[x1,yy+size*.5,zm]]);
        }
      }
      cx+=.067;
    }
    for(const s of both){
      B.orb(satin,s*(dx-.034),y+.044,z-.0025,.003,.003,.0017,8);
    }
    const badge=(u,t,h)=>offset(hood(Math.sign(u),Math.abs(u),t),0,h,0);
    const mark=(mat,w,t,d,h)=>B.panel(mat,[badge(-w,t,h),badge(w,t,h),badge(w,t+d,h),badge(-w,t+d,h)]);
    mark(enamel,.058,.133,.046,.002);mark(polished,.040,.150,.011,.003);
  }
  function sideSkin(s,t,v){
    const a=face(s,1,lerp(yLo(1),yTop(1),v)),b=sideBound(s,v),p=lerp3(a,b,t);
    p[0]+=s*.026*sin(pi*t)*sin(pi*v)**1.25;
    p[1]+=.00936*sin(pi*t)**1.24*sm(.43,1,v);return p;
  }
  function lowerFace(s){
    const interior=(u,v,d=0)=>face(s,u,lerp(lowerPort(u),yLo(u),v),d);
    const lip=(u,v,k,d)=>{
      const W=1-.16*k,V=1-.30*k;
      return interior(lerp(lerp(.53,PL0,W),lerp(.53,PL1,W),(u-PL0)/(PL1-PL0)),lerp(.5,v,V),d);
    };
    for(let v=0;v<=1;v++){
      B.rows(carbon,[low.map(u=>lip(u,v,0,.004)),low.map(u=>lip(u,v,.14,.021)),low.map(u=>lip(u,v,.77,.088)),low.map(u=>lip(u,v,1,.178))]);
    }
    B.rows(rad,low.map(u=>[lip(u,0,1,.182),lip(u,.33,1,.184),lip(u,.68,1,.184),lip(u,1,1,.184)]));
    // Three-dimensional splitter bridge: low dark mouth between shoulders;
    // a curved blade within each outer opening separates noise/air paths.
    const centre=lin(0,PL0,N(9,21));
    B.rows(carbon,centre.map(u=>{
      const v=u/PL0,a=face(s,u,yLo(u),.020),b=face(s,u,.252+.018*v*v,.074),
        c=face(s,u,.142+.029*v,.176);
      return [a,b,c,noClip(shoe(s,u,.66))];
    }));
    const centreCore=lin(.003,.46,N(6,18));
    B.rows(rad,centreCore.map(u=>[face(s,u,.311,.238),face(s,u,.167,.231),face(s,u,.128,.191)]));
    B.rows(carbon,centreCore.map(u=>[face(s,u,.155,.197),face(s,u,.144,.169),face(s,u,.140,.119)]));
    // Curled airfoil in the lower outer scoop, thin at the unguarded tip,
    // chunky enough to read against the tunnel at a driving distance.
    if(!baked){
    const ribs=lin(0,1,N(8,20));
    B.rows(carbon,ribs.map(t=>{
      const u=lerp(.359,.645,t),y=.142+.176*(1-t)**1.72,
        a=face(s,u,y,.016-.032*t),b=face(s,u+.087-.049*t,y+.014,.105-.038*t),
        c=face(s,u+.146-.058*t,y-.005,.193-.044*t);
      return [offset(a,0,-.007,0),a,offset(lerp3(a,b,.38),0,.012,0),b,c,offset(c,0,-.017,.006),offset(a,0,-.015,0)];
    }));
    if(!lite){
      // A thin painted return picks up the sky along the tunnel's leading edge.
      B.rows(paint,ribs.map(t=>{
        const u=lerp(.359,.645,t),y=.142+.176*(1-t)**1.72;
        const lip=face(s,u,y,.011-.032*t),h=.004+.009*sin(pi*t);
        return [offset(lip,0,-h,.009),lip,offset(lip,0,h,.004),offset(lip,.014*s,h+.002,.026)];
      }));
    }
    const gate=union(lin(0,1,N(13,32)),[.838,.933,1]);
    B.rows(carbon,gate.map(u=>series(N(4,8),t=>shoe(s,u,t))));
    B.rows(carbon,gate.map(u=>{
      const a=shoe(s,u),d=.011+.003*sm(.8,1,u); return [offset(a,0,-d,.016),offset(a,0,-d*.34,-.004),a,offset(a,0,.005,.012)];
    }));
    B.rows(ink,gate.map(u=>{
      const a=shoe(s,u),b=shoe(s,u,1);return [offset(a,0,-.012,.014),offset(b,0,-.014,.025),b];
    }));
    }
    // The carbon sole wraps the bottom corner in one curve rather than
    // crossing two near-coplanar fins. It heads inward before the wheel.
    const outer=lin(PL1,1,N(4,8));
    B.rows(carbon,outer.map(u=>{
      const a=face(s,u,yLo(u)),p=shoe(s,u,.81);
      return [a,offset(lerp3(a,p,.44),-.004*s,-.006,0),p,shoe(s,u,0)];
    }));
    const sideBottom=sideBound(s,0);
    B.rows(carbon,series(N(8,18),t=>{
      const a=sideSkin(s,t,0),p=lerp3(shoe(s,1,.81),offset(sideBottom,.018*s,-.027,.004),t);
      return [offset(a,-.003*s,.005,0),a,offset(lerp3(a,p,.44),-.004*s,-.006,0),p,
        offset(p,-.003*s,-.01,.012),offset(p,-.064*s,-.017,.037)];
    }));
    B.rows(ink,[series(N(6,10),t=>lerp3([0,.106,Z],sideBottom,t)),
      series(N(6,10),t=>offset(shoe(s,t,1),0,-.008,0))]);
  }
  function side(s){
    const v1=.84,t0=.107,t1=.987;
    const xa=(t,v)=>sideSkin(s,t,v);
    const top=t=>v1-.236*sm(t0,.77,t)-.438*sm(.68,t1,t);
    const low=t=>v1-.746*sm(t0,.61,t)+.075*sm(.87,t1,t);
    const yCutT=t=>t<t0||t>t1?lerp(.88,.19,sm(t0,t1,t)):top(t);
    const yCutL=t=>t<t0||t>t1?lerp(.88,.19,sm(t0,t1,t)):low(t);
    const capU=union(zKnots.filter(t=>t>=t0 && t<=t1),lin(t0,t1,N(10,25)),[t0,t1,.8,.89]);
    const loc=(u,v,d=0)=>{
      const cutL=yCutL(u),cutH=yCutT(u),q=xa(u,lerp(cutL,cutH,v));
      return offset(q,-s*d,0,0);
    };
    const half=capU.filter((u,j)=>j && j<capU.length-1);
    B.rows(paint,capU.map(t=>lin(yCutT(t),1,N(4,8)).map(v=>xa(t,v))));
    B.rows(paint,capU.map(t=>lin(0,yCutL(t),N(4,8)).map(v=>xa(t,v))));
    B.rows(paint,lin(0,t0,N(4,10)).map(t=>faceSideV.map(v=>xa(t,v))));
    B.rows(paint,lin(t1,1,N(3,7)).map(t=>sideKnots.map(v=>xa(t,v))));
    B.rows(paint,[lin(0,1,N(8,17)).map(v=>offset(xa(0,v),-.006*s,0,.005)),lin(0,1,N(8,17)).map(v=>offset(xa(.035,v),-.007*s,0,.003))]);
    const arc=(v,d,scale=1)=>capU.map(u=>loc(lerp(.57,u,scale),lerp(.5,v,scale),d));
    for(let v=0;v<=1;v++)B.rows(carbon,[arc(v,-.0001,1),arc(v,.008,.991),arc(v,.048,.962),arc(v,.061,.931)]);
    B.rows(grille,[arc(0,.061,.935),arc(.44,.071,.931),arc(1,.054,.923)]);
    B.rows(carbon,half.map(t=>[loc(t,.041,.012),loc(t,.143,.026),loc(t,.296,.052)]));
    if(!lite){
      for(let j=0;j<2;j++){
        const lights=lin(.136,.546,15).map((t,k)=>{
          const y=yCutT(t)+.023+j*.021+.014*sin(pi*k/14),w=.009*sin(pi*(k+.1)/14.2)**.46;
          return [offset(xa(t,y+w),.003*s,0,0),offset(xa(t,y-w),.003*s,0,0)];
        });
        B.rows(j===0?lacquer:polished,lights);
      }
      B.rows(satin,[series(10,t=>loc(.26+.59*t,.69,.026)),series(10,t=>loc(.26+.59*t,.72,.031))]);
    }
  }
  for(const s of both){
    // Skin round above the swept light pots is one indexed patch with the
    // bonnet. Vertices along the true nose roll share normals on both sides.
    const roundU=lite?[0,.29,.58,.84]:[0,.16,.32,.49,.64,.78,.89,.962];
    B.rows(paint,faceKnots.map(u=>[
      ...roundU.map(v=>bow(s,u,v)),
      ...zKnots.map(t=>hood(s,u,t))
    ]));
    const before=faceKnots.filter(u=>u<=L0), after=faceKnots.filter(u=>u>=L1);
    // Concealed overlap beneath the split top/flank edge. Both exposed
    // surfaces already share the same hard edge; this also seals their
    // tessellation across extreme grazing views.
    B.rows(paint,[zKnots.map(t=>offset(hood(s,1,t),-.0015*s,-.0009,0)),zKnots.map(t=>offset(hood(s,1,t),-.003*s,-.006,0))]);
    B.rows(paint,[topKnots.map(u=>offset(topBound(s,u),0,-.0014,-.009)),
      topKnots.map(u=>offset(topBound(s,u),0,-.0014,.002)),
      topKnots.map(u=>offset(topBound(s,u),0,-.0014,.012))]);
    B.rows(paint,[sideKnots.map(v=>offset(sideBound(s,v),-.0018*s,0,-.009)),
      sideKnots.map(v=>offset(sideBound(s,v),-.0018*s,0,.001)),
      sideKnots.map(v=>offset(sideBound(s,v),-.0018*s,0,.012))]);
    const outside=(xx,inner,level,approach)=>{
      B.rows(paint,xx.map(u=>{
        const a=yLo(u),b=yJoin(u),m=lerp(level,(a+b)*.5,approach(u,inner));
        return faceSideV.map(v=>face(s,u,v<.5?lerp(a,m,v*2):lerp(m,b,v*2-1)));
      }));
    };
    outside(before,L0,yCut(LT,L0),(u,k)=>sm(k,.29,u));
    outside(after,L1,yCut(LT,L1),(u,k)=>sm(k,1,u));
    band(paint,s,head,u=>yCut(LT,u),yJoin,0,eyeRows);
    band(paint,s,head,yLo,u=>yCut(LB,u),0,eyeRows);
    if(!baked)lamp(s);lowerFace(s);side(s);
    // Arch seam rises toward the glass and stays subtle on white paint.
    if(!lite){
      const line=lin(0,.685,50).map(u=>offset(hood(s,u,.070+.93*(u/.685)**3.28),0,.0021,0));
      B.pipe(satin,line,t=>.0011+.00042*sin(pi*t),4);
    }
  }
  if(baked)for(const [name,[vertices,triangles]] of Object.entries(baked)){
    const packet=B.buf(frontMats[name]),base=packet.p.length/3;
    for(const v of vertices)packet.p.push(v);
    for(const i of triangles)packet.i.push(base+i);
  }
  nosePlate();
};
})(window);
