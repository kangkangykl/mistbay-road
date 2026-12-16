/* MISTBAY • REV 12 / coachwork revision
 * The body contour and cutouts are independent of paint and lighting.
 * Axial datum is midway between axles; local -Z forward, Y up (metres).
 */
(function(G){
'use strict';
const {sin,cos,PI,abs,min,max,sqrt,pow,atan2,hypot}=Math;
const replace=(a,k)=>a.splice(0,a.length,...k);
const W=[[-2.04,.924],[-1.93,.941],[-1.78,.953],[-1.58,.963],[-1.35,.971],[-1.14,.969],[-.937,.947],
 [-.73,.924],[-.448,.904],[-.133,.892],[.151,.904],[.45,.933],[.763,.964],[1.01,.985],[1.244,.99],
 [1.416,.992],[1.609,.976],[1.761,.950],[1.897,.936],[2.01,.925]];
const H=[[-2.04,.558],[-1.93,.614],[-1.767,.704],[-1.60,.774],[-1.42,.810],[-1.265,.809],[-1.103,.792],
 [-.92,.771],[-.72,.761],[-.37,.761],[-.014,.777],[.26,.807],[.48,.843],[.73,.892],[.994,.926],[1.237,.934],
 [1.426,.926],[1.613,.909],[1.76,.888],[1.899,.870],[2.01,.858]];
const R=[[-1.23,.707],[-1.01,.804],[-.695,.975],[-.433,1.104],[-.235,1.158],[0,1.182],[.252,1.178],[.386,1.156],[.495,1.120],[.64,1.079],[.73,1.054]];
const RW=[[-1.23,.756],[-.97,.715],[-.64,.65],[-.25,.587],[0,.583],[.35,.59],[.64,.596],[.73,.58]];
const FL=[[0,.391],[.217,.396],[.368,.409],[.48,.429],[.616,.459],[.749,.498],[.849,.533],[.921,.552],[1,.558]];
const HC=[[-2.04,.391],[-1.92,.428],[-1.72,.509],[-1.55,.578],[-1.397,.641],[-1.23,.707]];
const D0=.095,D1=.768;
const DU=[[D0,.669],[.205,.691],[.325,.722],[.419,.748],[.474,.697],[.55,.612],[.659,.496],[.716,.437],[.751,.407],[D1,.397]];
const DL=[[D0,.669],[.205,.554],[.321,.466],[.401,.384],[.485,.342],[.557,.349],[.647,.374],[.709,.391],[D1,.397]];
const SILL=[[-2.04,.144],[-1.84,.137],[-1.35,.137],[-.955,.143],[-.63,.131],[-.23,.123],[.205,.131],[.608,.142],[.883,.148],[1.35,.128],[1.628,.132],[1.725,.208],[1.772,.278],[1.819,.333],[1.903,.392],[1.964,.416],[2.01,.426]];
// Shape-preserving interpolation: no bevel overshoot below the rocker or
// unintended peaks at the transition from front shoulder to door.
function cps(k,x){
 if(x<=k[0][0])return k[0][1];if(x>=k.at(-1)[0])return k.at(-1)[1];
 const rate=j=>(k[j+1][1]-k[j][1])/(k[j+1][0]-k[j][0]);
 const slope=j=>{if(j===0||j===k.length-1)return rate(j?j-1:0);const a=rate(j-1),b=rate(j);return a*b<=0?0:2*a*b/(a+b)};
 let j=0;while(x>k[j+1][0])++j;
 const l=k[j+1][0]-k[j][0],v=(x-k[j][0])/l,q=v*v*(3-2*v);
 return k[j][1]*(1-q)+k[j+1][1]*q+l*v*(1-v)*((1-v)*slope(j)-v*slope(j+1));
}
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
      grille,air,meshCore,series,both,sm,lerp,lerp3,spline,clamp,bell,finish}=ctx;
    Object.assign(cockpit,{x:-.34,y:1.045,z:.065});
    paint.metalness=lite?.423:.446;paint.roughness=lite?.232:.235;
    if(!lite){paint.clearcoat=.84;paint.clearcoatRoughness=.094;glass.opacity=.576;}
    const blend=lerp3, edge=lite?4:6, N=(a,b)=>lite?a:b;
    const close=a=>[...a,a[0]], map=(s,p)=>p.map(([x,y,z])=>[s*x,y,z]);
    const M=N(11,27),seq=(a,b,k=M)=>series(k,u=>lerp(a,b,u)),
      samples=(...v)=>[...new Set(v.flat().map(z=>+z.toFixed(7)))].sort((a,b)=>a-b);
    const bead=(m,f,r,n=M,steps=edge)=>B.pipe(m,series(n,f),r,steps);
    const offset=([x,y,z],i=0,j=0,k=0)=>[x+i,y+j,z+k];
    const Z0=-2.04,Z1=2.01, ZB=-1.23, X=.924;
    const xw=z=>cps(W,z),capY=z=>cps(H,z),sillY=z=>cps(SILL,z);
    const tailTop=(s,u)=>{
      const x=.925*u,t=max(0,(x-.522)/.403);
      return [s*x,.894-.036*t+.026*sin(PI*t),Z1];
    };
    const tailSide=(s,v)=>[s*(.925-.137*(1-v)**2+.006*sin(PI*v)),.426+.432*v,Z1];
    const tailUnder=(s,v)=>[s*(.711+.077*v-.014*sin(PI*v)),.206+.220*v,Z1];
    const tailUS=seq(0,1,N(15,35)),tailVS=seq(0,1,N(9,21)),tailUV=seq(0,1,N(7,13));
    const lift=z=>sillY(z);
    const arch=z=>{
      const e=z<0?-1:1,a=e*1.35,r=e<0?.399:.410;
      const d=abs(z-a),rr=.354+sqrt(max(0,r*r-d*d))*(e<0?.986:1);
      const tailZ=.012+.018*sm(1.59,1.80,z);
      const heel=d>=r+tailZ ? sillY(z):d<=r?rr:lerp(rr,sillY(z),sm(r,r+tailZ,d));
      const base=sillY(z),rounded=.024*sm(1.66,1.737,z)*sm(1.864,1.794,z);
      return .5*(base+heel+sqrt((base-heel)**2+rounded*rounded));
    };
    const crease=z=>.524+.133*(z+.903)+.010*sin(PI*clamp((z+.92)/1.92));
    // The broad highlight comes from the section, not a painted stripe.
    // Elliptic shoulders lean over each wheel; a much quieter S carries
    // the lower door back into the sculpted sill.
    const sideX=(z,y)=>{
      const k=capY(z),topFade=sm(0,.18,k-y),door=sm(-.98,-.61,z)*sm(1.04,.79,z),
        p=y-crease(z),phase=sm(-.914,-.32,z);
      const f=.039*bell(z,-1.39,.434)*bell(y,.661,.142),
        a=.056*bell(z,1.350,.471)*bell(y,.740,.154),
        shelf=.009*bell(p,.012,.073),convex=.006*bell(y,.27,.127),
        waist=.042*door*sm(.029,-.224,p)*sm(.128,.282,y),
        fold=.008*door*bell(y,.406+.056*phase,.156),
        tuck=.031*sm(.252,.112,y)+.014*sm(.1,.28,k-y)*(1-door);
      const x=xw(z)+topFade*(f+a+convex+door*shelf-waist-fold-tuck);
      const stern=sm(1.722,2.01,z),v=clamp((y-arch(z))/max(.001,k-arch(z)));
      return lerp(x,abs(tailSide(1,v)[0]),stern);
    };
    const flank=(s,z,y,d=0)=>[s*(sideX(z,y)+d),y,z];
    const deck=(s,z)=>[s*xw(z),capY(z),z];
    const arcKs=(a,r)=>series(N(11,31),t=>a+r*cos(PI*t));
    const stations=samples(seq(Z0,Z1,N(37,103)),...(lite?[]:[W.map(a=>a[0]),H.map(a=>a[0]),SILL.map(a=>a[0])]),
      [Z0,Z1,ZB,-.94,-.69,.08,.64,.73,.935,1.73,1.8149,1.815,1.876,1.948,1.981],
      [D0,D1],DU.map(a=>a[0]),DL.map(a=>a[0]),
      [-1.761,-1.749,-.951,-.939,.921,.940,1.760,1.777,1.792],arcKs(-1.35,.399),arcKs(1.35,.410));
    const vSamples=seq(0,1,N(6,16));
    const panelSeries=(lo,hi,z)=>{
      const crest=clamp((crease(z)-lo)/max(.001,hi-lo));
      // Blend the v positions toward the pressing break without losing
      // the strict same sampling at the intake and tail contracts.
      return vSamples.map((v,i)=>{
        const f=v+(1-sm(1.82,2.01,z))*.19*(crest-.52)*sin(v*PI);
        return lerp(lo,hi,f);
      });
    };
    const matte=lite?ink:finish(0x040507,.025,.86,{envMapIntensity:.11}); if(!lite)matte.name='REV dry carbon undertrays';
    const ductMat=lite?ink:finish(0x08090a,.11,.49,{envMapIntensity:.29}); if(!lite)ductMat.name='REV satin duct throat';
    const wheelSeal=lite?ink:finish(0x070809,0,.96,{envMapIntensity:.028}); if(!lite)wheelSeal.name='REV closed wheel liners';
    B.box(matte,0,.16,0,1.33,.097,4.023);
    for(const s of both){
      const sideRows=(zz,fy=arch,gy=capY)=>zz.map(z=>{
        if(z===Z1 && fy===arch&&gy===capY)return tailVS.map(v=>tailSide(s,v));
        return panelSeries(fy(z),gy(z),z).map(y=>flank(s,z,y));
      });
      const za=stations.filter(z=>z<=D0),zv=stations.filter(z=>z>=D0&&z<=D1),zb=stations.filter(z=>z>=D1);
      const near=(z,edgeY,t)=>clamp(lerp(edgeY,lerp(arch(z),capY(z),.56),t),arch(z),capY(z)),
        da=z=>near(z,.669,sm(D0,-.036,z)),db=z=>near(z,.397,sm(D1,1.07,z));
      B.rows(paint,sideRows(za,arch,da));B.rows(paint,sideRows(za,da,capY));
      const back=zb.filter(z=>z<Z1),cross=back.at(-1);
      B.rows(paint,sideRows(back,arch,db));B.rows(paint,sideRows(back,db,capY));
      B.rows(paint,[tailVS.map(v=>flank(s,cross,lerp(arch(cross),capY(cross),v))),tailVS.map(v=>tailSide(s,v))]);
      const low=z=>cps(DL,z),high=z=>cps(DU,z);
      B.rows(paint,sideRows(zv,arch,low));B.rows(paint,sideRows(zv,high,capY));
      const outline=[...zv.map(z=>[z,high(z)]),...zv.slice(1,-1).reverse().map(z=>[z,low(z)]),[D0,high(D0)]];
      const D=(r,d)=>{
        const c=.447;return outline.map(([z,y])=>flank(s,lerp(c,z,r),lerp(.549,y,r),d));
      };
      // Body-colour sealing lip is only the first few millimetres.
      // The real wall below is dry carbon, not a chromed ring.
      B.rows(paint,[D(1,0),D(.994,-.002),D(.987,-.007)]);
      B.rows(ductMat,[D(.987,-.007),D(.954,-.034),D(.908,-.083)]);
      B.rows(matte,[D(.908,-.083),D(.837,-.113),D(.03,-.133)]);
      if(!lite){
        for(const j of [0,1]){
          const blade=seq(.08,.90,18).map(t=>{
            const z=.331+.315*t+.038*j, y=lerp(low(z),high(z),.694-.244*j);
            const q=flank(s,z,y,-.071-.011*j);
            return [q,offset(q,-s*.022,.007,-.008),offset(q,-s*.035,.002,.012)];
          });
          B.rows(ductMat,blade);
        }
      }
      const L=seq(.170,.883,N(11,31)).map(z=>{
        const y=.697+.247*(z-.17)+.012*bell(z,.59,.269),
          t=(z-.17)/.713,h=.025*sin(PI*t)**1.27;
        return [flank(s,z,y-h,.0006),flank(s,z,y,-.0004),flank(s,z,y+h,.001)];
      });
      B.rows(grille,L);
      if(!lite)B.rows(paint,L.map((p,j)=>{
        const t=j/(L.length-1),c=.005*sin(PI*t);
        return [offset(p[2],0,.0002,0),offset(p[2],s*.0025,c,0),offset(p[2],-s*.001,c+.004,0)];
      }));
      for(const e of both){
        const r=e<0?.399:.410,half=r+(e<0?.012:.019),a=e*1.35;
        const zz=samples(stations.filter(z=>abs(z-a)<half),[a-half,a+half]);
        const arc=zz.map(z=>flank(s,z,arch(z)));
        const inside=arc.map(([x,y,z])=>[s*.615,y-.087*sm(.31,.73,y),z]);
        const archR=arc.map(([x,y,z])=>[x-s*.031,y+.006,z]);
        // Follow the new flatter bonnet without poking the arch-liner
        // through it under the inside shoulder. The wheel footprint and
        // the actual opening rim stay exactly where they were.
        B.rows(matte,[arc,archR,arc.map(([x,y,z])=>{
          const k=Math.abs(z-a)/max(.001,half);
          return [s*lerp(.730,.757,sm(.71,1,k)),y-(e<0?.075:.025)*sm(.42,.741,y)+.006*(1-k),z];
        }),inside]);
        B.panel(matte,inside);
        if(!lite){
          B.rows(paint,arc.map(([x,y,z])=>{
            const q=atan2(max(0,y-.354),z-a),v=(w,d)=>[x+s*d,y+w*sin(q),z+w*cos(q)];
            return [v(.001,-.008),v(.002,.0008),v(.008,.0042),v(.017,.0029),v(.028,-.0056)];
          }));
          B.pipe(trim,arc.map(p=>offset(p,-s*.009,.002,0)),.0043,5);
        }
      }
      // A single closed, rolled wheel-to-tail carbon guard. Its last
      // ring is also the first ring of rev-tail.js. No triangular cards
      // or second skin between the diffuser and the wheel well.
      const guard=seq(1.756,Z1,N(11,23)).map(z=>tailUV.map(v=>{
        if(z===Z1)return tailUnder(s,v);
        const t=sm(1.756,Z1,z),on=sm(1.757,1.826,z),
          a=flank(s,z,arch(z)),b=[s*lerp(.857,.711,t),lerp(.121,.206,t),z],
          low=lerp3(offset(a,-.020*s,-.016,0),b,on),
          p=lerp3(low,a,v);
        p[0]-=s*.014*sin(PI*v)*on; return p;
      }));
      B.rows(matte,guard);
      B.rows(matte,guard.map(row=>{
        const p=row[0];return [p,offset(p,-s*.017,-.008,0),[s*.593,p[1]-.022,p[2]]];
      }));
      // Wheelhouse close-out: the underfloor and datum floor cannot be
      // seen behind a tyre. The liner is well inside the inner sidewall,
      // and rolls into the rear guard and sill rather than breaking the
      // exterior brake duct or filling the axle opening.
      const wellClose=samples(seq(1.666,Z1,N(7,15)),[1.743,1.788,1.842,1.902,Z1]).map(z=>{
        const t=sm(1.7,Z1,z), edge=sm(1.66,1.825,z);
        const x=.656+.047*edge+.008*t, lo=.072+.057*t, hi=.411-.058*t;
        return [[s*(x-.025),lo-.009,z],[s*x,lo,z],[s*(x+.006),lo+.053,z],
          [s*(x+.010),lerp(lo,hi,.65),z],[s*(x-.019),hi,z],[s*.589,hi+.027,z]];
      });
      B.rows(wheelSeal,wellClose);
      B.band(wheelSeal,wellClose.map(p=>p[0]),wellClose.map(p=>[s*.576,p[0][1]-.018,p[0][2]]));
      // Sculpted rocker tapers at the black rear brake duct, rather than
      // meeting the wheel arch in a rectangular ledge.
      const shoeZ=samples(seq(-.958,.947,N(10,27)),[-.958,-.909,-.828,-.71,.03,.34,.65,.845,.947]);
      const shoe=shoeZ.map(z=>{
        const t=(z+.958)/1.905, h=.200+.153*sm(-.73,-.958,z)+.074*sm(.25,.915,z),
          a=flank(s,z,h,-.008),b=flank(s,z,.157,.010+.019*sin(PI*t));
        return [a,offset(lerp3(a,b,.66),s*.005,-.007,0),b,offset(b,s*.006,-.012,0),offset(b,-s*.004,-.039,0),
          offset(b,-s*.027,-.054,0),[s*.661,.108,z]];
      });
      B.rows(paint,shoe.map(row=>row.slice(0,4)));B.rows(trim,shoe.map(row=>row.slice(3)));
      B.panel(wheelSeal,shoe[0]);B.panel(wheelSeal,shoe.at(-1));
      if(!lite){
        const fit=(z,y,d=.0018)=>flank(s,z,y,d);
        const frontDoor=series(31,t=>{
          const y=lerp(.173,.771,t),z=-.651-.273*sin(t*PI*.87)-.048*t;
          return fit(z,y);
        });
        const rearDoor=series(29,t=>{
          const z=lerp(.166,.514,t)+.034*sin(t*PI),y=lerp(.162,.837,t);
          const cut=z>=D0&&z<=D1&&y>low(z)&&y<high(z);return fit(z,y,cut?-.093:.0014);
        });
        B.pipe(trim,frontDoor,t=>.00103+.00039*sin(PI*t),5);
        B.pipe(trim,rearDoor,t=>.00102+.00038*sin(PI*t),5);
        bead(trim,t=>fit(lerp(-.651,.166,t),.173-.012*t),.0015,23,4);
        const mark=[[-1.937,.423],[-1.885,.445],[-1.793,.446],[-1.784,.429],[-1.819,.417],[-1.914,.418]];
        const marker=(k,b)=>close(mark.map(([z,y])=>fit(lerp(-1.86,z,k),lerp(.434,y,k),b)));
        B.band(ink,marker(1,.003),marker(.84,.005));
        B.rows(optic,[marker(.84,.005),marker(.52,.007),marker(.02,.008)]);
        bead(satin,t=>fit(lerp(-1.913,-1.809,t),.434+.002*sin(PI*t),.009),.0011,11,4);
      }
    }
    // The new nose is a single broad pressing along a soft rising axis.
    // No light shape is used to set the hood profile; it continues across
    // the widest parts of the wheels before blending into the dash plane.
    const F=(x)=>Z0-.349*(1-pow(clamp(x/X),1.72))-.009*sin(PI*clamp(x/X));
    const frontY=x=>cps(FL,clamp(x/X)),frontZ=x=>F(x);
    const frontRow=(s,x)=>[s*x,frontY(x),frontZ(x)];
    const hood=(s,z,u,d=0)=>{
      const t=clamp((z-Z0)/(ZB-Z0)), x=u*xw(z),p0=frontRow(s,u*X), center=cps(HC,z);
      const wing=.34*u*u+.66*sm(.556,1,u),cap=capY(z),knee=.386+.17*t;
      const crown=.012*bell(u,.881,.159)*bell(z,-1.46,.47)*sm(1,.912,u),
        // The diagonal rib has a rolled crest and a separate negative
        // return towards the wheel. Fade to zero at all four panel joins.
        envelope=sin(PI*t)**2*sm(0,.21,u)*sm(.854,.738,u),
        press=.0042*bell(u,knee,.139)*sin(PI*t)+
          envelope*(.010*bell(u,knee,.078)-.007*bell(u,knee+.134,.099));
      const body=center+(cap-center)*wing+crown+press;
      const former=.391+(.558-.391)*wing+.012*bell(u,.881,.159)*bell(Z0,-1.46,.47)*sm(1,.912,u);
      return [s*x,body+(p0[1]-former)*(1-sm(0,.72,t))+d,
        z+(p0[2]-Z0)*(1-sm(0,.71,t))+.049*sm(.69,1,t)*sm(1,.778,u)*u*u];
    };
    const fRows=stations.filter(z=>z>=Z0&&z<=ZB),U=lite?[0,.13,.28,.38,.49,.61,.73,.83,.92,.972,1]:
      [0,.071,.158,.213,.276,.329,.378,.423,.481,.536,.594,.651,.697,.741,.777,.812,.846,.879,.904,.926,.945,.964,.981,1];
    // Shared front projection. It sits forward at the nose spine, then
    // turns inwards through the headlight to the wheel shoulder.
    const facial=(s,x,y,d=0)=>{
      const z=F(x),h=clamp((frontY(x)-y)/.439),
        trimBack=.042*h*h+.026*sm(.758,.924,x)*h;
      return [s*x,y,z+trimBack+d];
    };
    const crestY=x=>.344+.030*sm(.428,.791,x);
    const arcLine=(way,n)=>way.flatMap((a,i)=>i===way.length-1?[a]:
      series(n,t=>blend(a,way[i+1],t)).slice(0,-1));
    for(const s of both){
      const face=(x,y,d=0)=>facial(s,x,y,d);
      B.rows(paint,fRows.map(z=>U.map(u=>hood(s,z,u))));
      const strip=seq(0,X,N(19,47));
      B.rows(paint,strip.map(x=>{
        const a=frontRow(s,x);return [a,offset(a,0,-.005,-.003),offset(a,0,-.012,0),offset(a,0,-.013,.009)];
      }));
      B.rows(grille,strip.map(x=>{
        const a=frontRow(s,x);return [offset(a,0,-.012,.009),offset(a,0,-.016,.030),face(x,.195+.02*sm(.61,.91,x),.121)];
      }));
      // Upper light pockets retain angled brows as their deep optics step
      // away from the body. The Y lens is one uninterrupted junction.
      const lensZ=seq(.382,.921,N(13,32));
      const lo=x=>min(frontY(x)-.016,crestY(x)+.186*sm(.777,.918,x)+.055*sm(.485,.381,x));
      const up=x=>frontY(x)-.0125;
      B.rows(optic,lensZ.map(x=>{
        const a=face(x,lo(x),.012),b=face(x,up(x),.006);
        return [a,offset(lerp3(a,b,.49),0,0,.016),b];
      }));
      const y0=[.438,.344,.0025],j=[.791,.377,.0003],h=[.915,.547,.002],l=[.898,.224,.021];
      const guide=(a,b,r1,r2)=>{
        const [dx,dy]=[b[0]-a[0],b[1]-a[1]],q=hypot(dx,dy),nx=-dy/q,ny=dx/q;
        const path=(v,d)=>series(N(6,13),t=>{
          const p=blend(a,b,t),k=lerp(r1,r2,t)*(1-.070*sin(PI*t));
          return face(p[0]+nx*k*v,p[1]+ny*k*v,p[2]+d);
        });
        B.rows(grille,[path(-1.94,-.002),path(-1.52,-.008),path(1.49,-.008),path(1.91,-.001)]);
        if(!lite)B.band(satin,path(.99,-.011),path(1.19,-.007));
        B.rows(drl,[path(-1,-.012),path(-.70,-.015),path(.72,-.015),path(1,-.012)]);
      };
      guide(y0,j,.0075,.0115);guide(j,h,.0115,.0064);guide(j,l,.0113,.0062);
      B.orb(drl,...face(j[0],j[1],-.0146),.0095,.0097,.004,N(6,12));
      if(!lite){
        for(let k=0;k<2;k++){
          const x=.628+.114*k,baseY=lerp(lo(x),up(x),.47),
            ring=(r,d)=>series(21,t=>face(x+.042*r*cos(2*PI*t),baseY+.023*r*sin(2*PI*t),d));
          // Recessed elliptical projectors above the Y-shaped signature.
          B.rows(grille,[ring(1,.014),ring(.93,.003)]);
          B.rows(satin,[ring(.93,.003),ring(.84,-.002),ring(.70,.002)]);
          B.rows(optic,[ring(.70,.002),ring(.53,-.004),ring(.05,-.007)]);
          B.rows(drl,[ring(.34,-.008),ring(.04,-.009)]);
          bead(drl,t=>face(x+.032*cos(.42+2.3*t),baseY+.017*sin(.42+2.3*t),-.005),.0015,12,4);
        }
        B.pipe(trim,series(33,t=>{
          const z=lerp(-2.01,-1.249,t),u=lerp(.909,.814,t)+.015*sin(t*PI);
          return hood(s,z,u,.0016);
        }),.00114,5);
      }
      // Paint outside both branches wraps to the existing wheel arch. The
      // projected first row meets the same defined edge at all heights.
      const cheek=arcLine([[X,.558,0],[.913,.547,.006],[.791,.377,.007],[.901,.223,.025],
        [.910,.190,.028],[X,.162,.028]],N(4,8));
      const cheekSkin=cheek.map(([x,y,d],i)=>{
        const a=face(x,y,d),c=flank(s,Z0,clamp(y,sillY(Z0),capY(Z0))),
          b=lerp3(a,c,.45);
        b[0]+=s*.010*sin(PI*clamp((y-.143)/.415));
        return [a,offset(lerp3(a,b,.39),s*.003,0,0),b,offset(lerp3(b,c,.63),s*.005,0,0),c];
      });
      B.rows(paint,cheekSkin);
      B.rows(grille,cheek.map(([x,y,d])=>{
        // Pushed fully under the lower folded side. In the old cross
        // section this black backing protruded by 5–8mm at grazing angles.
        const push=.036*sm(.305,.164,y),drop=.013*sm(.282,.184,y);
        return [face(x-push,y-drop,d+.004),face(x-.013-push,y+.006-drop,d+.066),face(x-.042-push,y-.009-drop,d+.090)];
      }));
      // Two deep, chamfered lower cooling passages. Their yellow returns
      // are part of the outer perimeter, not floating blades in front.
      const r=[[.323,.334,.015],[.446,.336,.018],[.593,.354,.016],[.789,.371,.013],
        [.894,.225,.031],[.788,.137,.015],[.527,.118,-.015],[.462,.139,-.008],[.349,.250,.014]];
      const mask=arcLine(close(r),N(4,8));
      const ring=(k,d)=>mask.map(([x,y,z])=>face(lerp(.604,x,k),lerp(.234,y,k),z+d));
      B.rows(ink,[ring(1,.007),ring(.969,.018),ring(.907,.050)]);
      B.rows(grille,[ring(.907,.050),ring(.853,.074),ring(.780,.144),ring(.758,.154)]);
      B.rows(meshCore,[ring(.758,.154),ring(.52,.154),ring(.045,.157)]);
      if(!lite){
        const h=seq(.431,.789,15);
        for(let j=0;j<7;j++){
          const y=.174+.021*j;
          const w=h.map((x,i)=>face(x+(.017+j*.008)*(1-i/(h.length-1)),y,.117+.016*sm(.45,.75,x)));
          B.rows(air,[w,w.map(p=>offset(p,0,-.0027,.005))]);
        }
        const q=face(.449,.257,.081);
        B.orb(grille,...q,.022,.017,.007,13);
        B.orb(optic,...offset(q,0,0,-.008),.011,.009,.0033,10);
      }
      const ductShoe=arcLine([[.351,.219,-.014],[.477,.121,-.043],[.53,.109,-.039],
        [.749,.114,-.031],[.835,.128,-.017],[.908,.150,.015],[X,.162,.028]],N(4,7));
      const lipProfile=(x,y,d)=>{
        const q=face(x,y,d),t=sm(.855,X,x),m=1-t;
        return [offset(q,-s*.012*m,.016*m,.013*m),offset(q,-s*.004*m,.005*m,.001*m),q,
          offset(q,s*.005*m,-lerp(.016,.010,t),lerp(.007,.006,t)),
          offset(q,s*.003*m,-lerp(.023,.021,t),lerp(.025,.016,t))];
      };
      B.rows(paint,ductShoe.map(([x,y,d])=>lipProfile(x,y,d)));
      B.rows(matte,ductShoe.map(([x,y,d])=>{
        const q=lipProfile(x,y,d).at(-1);return [q,offset(q,-s*.014,.001,.031),offset(q,-s*.048,.008,.113)];
      }));
      const noseUnder=seq(0,.882,N(13,25));
      B.rows(matte,noseUnder.map(x=>{
        const y=.109+.010*sm(.55,.89,x),d=-.046+.039*sm(.24,.91,x);
        const a=face(x,y,d);return [offset(a,0,.014,.014),a,offset(a,0,-.018,.014),offset(a,0,-.020,.142)];
      }));
      const spine=seq(0,.398,N(11,22)).map(x=>{
        const a=face(x,.262+.019*sm(.15,.40,x),.084),
          b=face(x,.135,.014), c=face(x,.128,.078);
        return [face(x,frontY(x)-.016,.053),a,lerp3(a,b,.48),b,c];
      });
      B.rows(grille,spine);
      // Dark central registration surround and two folds catch just a
      // sliver of light, so the face doesn't read as a featureless hole.
      const tie=seq(.028,.361,N(10,23)).map(x=>{
        const y=.151+.040*sm(.235,.372,x),q=face(x,y,.004);
        return [q,offset(q,0,.011,.006),offset(q,0,.022,.024)];
      });
      B.rows(trim,tie);
      const tab=series(N(7,14),t=>{
        const x=.204*t,y=.211+.006*t*t,d=.011+.010*t*t;
        return [face(x,y,d),face(x,y+.081-.015*t*t,d+.014)];
      });
      B.rows(matte,tab);
      if(!lite)B.pipe(trim,tab.map(r=>r[0]),.0026,4);
      // The last round of the splitter and the lower cheek now actually
      // share their edges. No cap polygons cross over the bright sole.
      const toeR=cheekSkin.at(-1).map((p,i)=>{
        const t=i/(cheekSkin.at(-1).length-1);
        return [p,offset(p,0,-.010,.006*(1-t)),offset(p,-s*.010*t,-.021,.016*(1-t))];
      });
      B.rows(paint,toeR);
      B.rows(matte,[toeR.map(r=>r[2]),toeR.map(r=>offset(r[2],-s*.053,.001,.045))]);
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
      B.pipe(matte,series(N(9,19),u=>offset(screen(s,.006,u),0,.003,-.003)),.0075,edge);
      B.pipe(ink,series(N(8,16),u=>roof(s,0,u)),.007,edge);
      // Ceramic-black frit and Wiper scuttle are opaque and forward of
      // the translucent windshield. They never reflect sky as white trim.
      B.grid(matte,N(12,32),N(3,7),(u,v)=>offset(screen(s,.002+(.087-.019*u*u)*v,u),0,.0050,-.0054));
      if(!lite){
        B.grid(ink,19,1,(u,v)=>offset(screen(s,.961+.037*v,u),0,.0007,-.0013));
        bead(matte,t=>offset(screen(s,.069+.062*t,.022+t*.808),0,.0074,-.0078),.0031,22,5);
        bead(ink,t=>offset(screen(s,.040+.054*t,.365+.416*t),0,.0094,-.0081),.0042,13,5);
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
          const z=.442+x*t*.76,h=.813+.185*(z-.442)+y*t*.70;
          return flank(s,z,h,d);
        }));
        B.band(trim,lid(1,.0036),lid(.885,.0037));
        B.panel(paint,lid(.89,.0039).slice(0,-1));
      }
      // Tapered mirror cases sit on a true rounded wing mast.
      // The clear-coated cap narrows towards the fender; the black
      // housing and dark optical back are separate watertight lofts.
      const mx=.975,my=.873;
      const mirror=(u,v,d=0)=>{
        const a=2*PI*u,c=cos(a),h=sin(a),t=clamp(v);
        const r=lerp(.058,1,sm(0,.66,t))*(1-.065*sm(.81,1,t)),
          cx=mx-.041*(1-sm(0,.76,t));
        const ox=.112*Math.sign(c)*pow(abs(c),.81),
          oy=(.045+.008*c)*Math.sign(h)*pow(abs(h),.84)+.008*c;
        const z=lerp(-.770,-.583,t)-.046*ox/.112+.008*h;
        return [s*(cx+r*ox),my+r*oy+d,z];
      };
      const er=seq(0,1,N(13,30)),rr=seq(0,1,N(8,15));
      B.rows(matte,rr.map(v=>er.map(u=>mirror(u,v))));
      const capRing=seq(.003,.497,N(8,21));
      B.rows(paint,rr.map(v=>capRing.map(u=>mirror(u,v,.0044))));
      const back=er.map(u=>mirror(u,1)),f=(r,d)=>back.map(q=>{
        const a=[s*mx,my,-.583];
        return offset(lerp3(a,q,r),0,0,d);
      });
      B.rows(trim,[back,f(.92,.004),f(.864,.007)]);
      B.rows(optic,[f(.865,.007),f(.67,.009),f(.025,.011)]);
      const stalk=(u,v)=>{
        const p=lerp3([s*.775,.773,-.786],[s*.959,.843,-.666],v),a=2*PI*u;
        return offset(p,s*.031*cos(a)*(1-.21*v),.013*sin(a)+.018*sin(PI*v),.052*cos(a)*sin(PI*v)+.028*sin(a));
      };
      B.rows(matte,seq(0,1,N(6,12)).map(v=>er.map(u=>stalk(u,v))));
      if(!lite)B.pipe(trim,back,.0017,5);
    }
    // Twin flying buttresses taper into the strict engine-lid and tail
    // apertures. An endpoint at z=2.01 shares both height and width with
    // the independent tail module.
    for(const s of both){
      const bridge=(z,u)=>{
        const a=bay(s,z),b=deck(s,z);if(u<1e-9)return a;if(u>1-1e-9)return b;
        const p=lerp3(a,b,u),t=clamp((z-.73)/1.28);
        const fair=.042*sm(.05,.38,u)*sm(.97,.58,u)*bell(z,1.481,.527);
        p[1]+=fair+.019*sin(PI*u)*sm(1.92,2.01,z);
        if(z>=1.91){
          const q=tailTop(s,abs(p[0])/.925)[1],
            anchor=lerp(.894,.858,u)+fair+.019*sin(PI*u);
          p[1]+=(q-anchor)*sm(1.921,2.01,z);
        }
        return p;
      };
      const bridgeU=samples([0,1],tailUS.filter(u=>u*.925>=.522).map(u=>(u*.925-.522)/.403));
      const U0=seq(0,1,N(8,18)), deckZ=stations.filter(z=>z>=.73&&z<Z1),join=deckZ.at(-1);
      B.rows(paint,deckZ.map(z=>U0.map(u=>bridge(z,u))));
      B.rows(paint,[bridgeU.map(u=>bridge(join,u)),bridgeU.map(u=>tailTop(s,(.522+.403*u)/.925))]);
      const fill=U0.map(u=>bridge(.73,u));
      const tip=fill[0];
      B.rows(paint,[fill.map((p,i)=>lerp3([s*.58,1.017,.697],deck(s,.697),i/(fill.length-1))),
        fill.map((p,i)=>lerp3(p,offset(tip,s*.07,-.015,-.033),.267*(1-i/(fill.length-1)))),
        fill]);
      if(!lite){
        bead(ink,t=>offset(bridge(lerp(.741,1.998,t),.039),0,.0012,0),.00145,34,5);
        bead(trim,t=>offset(bridge(lerp(.954,1.987,t),.427+.132*t),0,.0010,0),.00106,34,4);
      }
    }
    G.WBRevEngine?.(ctx);
    if(G.WBRevTail?.details) {
      G.WBRevTail.details({...ctx,tailTop,tailSide,tailUnder,tailUS,tailVS,tailUV});
    } else {
      // Diagnostic blank closure, only if the optional tail is omitted
      // in an isolated model render. The shipped kit uses WBRevTail.
      for(const s of both){
        B.rows(grille,tailUS.map(u=>{
          const p=tailTop(s,u);
          return [p,offset(p,0,-.094,.032),[p[0]*.86,.406,Z1+.185],[p[0]*.81,.31,Z1+.139]];
        }));
        const a=tailSide(s,0),b=tailSide(s,1);
        B.rows(paint,[tailVS.map(v=>tailSide(s,v)),tailVS.map(v=>offset(lerp3(a,b,v),-.032*s,0,.026))]);
        B.pipe(tail,seq(.38,.87,13).map(u=>[s*u,.666,Z1+.093]),.008,5);
      }
      G.WBRevDetail?.details(ctx);
    }
  }
};
})(window);
