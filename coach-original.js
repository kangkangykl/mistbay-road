/* Original-car styling modules, no external dependencies. */
;(() => {
  'use strict';
  const byModel=(window.WBOriginalCoach||={});
  const half=(byModel.r6||={});
  half.front=function(p){
    const {B,lite,paint,trim,ink,satin,bright,optic,drl,air,meshCore,bonnet,
      end,series,both,sm,lerp,bell,TAU,PI,finish}=p;
    const {abs,cos,sin,sqrt,max,min}=Math;
    // R6 / blade nose. The forward wing is pressed to a common optical
    // datum, so each blade follows the same uninterrupted turn around it.
    const glass=lite?null:finish(0xa7c7d4,.25,.069,{envMapIntensity:1.2,transparent:true,opacity:.137,depthWrite:false});
    if(glass){glass.name='R6 matrix lens';glass.forceSinglePass=true}
    const stations=series(lite?19:49,t=>t);
    const wing=(x,y)=>.031*bell(y,.442+.039*x,.058)+.014*bell(y,.205,.076)
      +.024*bell(x,.394,.085)*bell(y,.35,.13)-.014*bell(x,.64,.159)*bell(y,.31,.109);
    const face=(x,y,d=0)=>end(-1,x,y,d+wing(abs(x),y));
    const pitch=.734,run=sqrt(1-pitch*pitch);
    const datum=t=>{
      const x=.291+.553*t,y=.528+.053*t+.106*t*t,z=-2.309+.183*(x/.842)**2+.124*t*t;
      const h=.005+.069*max(0,sin(PI*t))**.61+.005*sm(.2,.5,t);
      return [x,y,z,h]
    };
    const press=([x,y,z])=>{
      if(z>-1.646||y<.155||y>.932)return [x,y,z];
      const X=abs(x),t=(X-.291)/.553;
      const [,ay,az,h]=datum(t);
      const blend=sm(-1.75,-2.098,z)*sm(.155,.222,y);
      y+=blend*(.003*bell(X,.43,.21))*sm(.408,.54,y);
      z-=blend*(wing(X,y)-.006*sm(.469,.622,y)-.021*sm(.618,.85,X)*sm(.314,.535,y));
      const v=(y-ay)*pitch+(z-az)*run, d=(y-ay)*run-(z-az)*pitch;
      // A one-sided, tangent-continuous seat. Never pull the surrounding
      // bonnet towards the lens, which would emboss a dent around each tip.
      const extent=max(0,abs(v)-h*.91),edge=.553*max(0,-t,t-1);
      const beyond=8*extent*extent+14*edge*edge;
      const intrusion=d+(lite?.044:.021)-beyond;
      const w=-.5*(intrusion+sqrt(intrusion*intrusion+.000066))
              *sm(.388,.462,y)*sm(-.288,-.091,t)*sm(1.30,1.074,t)
              *sm(-1.764,-1.965,z);
      return [x,y+run*w,z-pitch*w];
    };
    const points=B.sets.get(paint).p;
    for(let i=0;i<points.length;i+=3){
      if(points[i+2]>-1.646||points[i+1]<.155)continue;
      const [x,y,z]=press([points[i],points[i+1],points[i+2]]);
      points[i]=x;points[i+1]=y;points[i+2]=z
    }
    // Rounded polygons describe the units in elevation. Sampling them radially
    // from the centre retains the arc of the panels instead of a planar fan.
    const shape=(poly,k=.125)=>{
      const a=[];
      for(let j=0;j<poly.length;j++){
        const m=poly[j],l=poly[(j+poly.length-1)%poly.length],r=poly[(j+1)%poly.length];
        const start=m.map((x,i)=>lerp(x,l[i],k));
        const to=m.map((x,i)=>lerp(x,r[i],k));
        for(const t of series(lite?3:6,t=>t)){
          a.push(m.map((x,i)=>(1-t)**2*start[i]+2*t*(1-t)*x+t*t*to[i]))
        }
        const next=r.map((x,i)=>lerp(x,m[i],k));
        const n=Math.ceil(Math.hypot(to[0]-next[0],to[1]-next[1])/(lite?.099:.043));
        for(let i=1;i<n;i++)a.push(to.map((x,j)=>lerp(x,next[j],i/n)));
      }
      a.push(a[0]);return a
    };
    function intake(s){
      const side=!!s;
      const poly=side?[[.485,.414],[.762,.448],[.803,.397],[.786,.207],[.674,.185],[.543,.247]]:
        [[0,.387],[.366,.424],[.48,.248],[.357,.183],[0,.173],[-.357,.183],[-.48,.248],[-.366,.424]];
      const cx=side?.657:0,cy=side?.321:.294;
      const contour=shape(poly,side?.145:.12);
      const ring=(r,d)=>contour.map(([x,y])=>face((s||1)*lerp(cx,x,r),lerp(cy,y,r),d));
      B.rows(meshCore,[.001,.28,.51,.75,.963].map(r=>ring(r,.024)));
      B.rows(air,[ring(.96,.024),ring(.945,.041),ring(.952,.062)]);
      B.rows(trim,[ring(.952,.062),ring(.977,.068),ring(1,.068)]);
      B.rows(paint,[ring(1,.068),ring(1.02,.066),ring(1.052,.053),ring(1.112,.019),ring(1.17,-.011)]);
      if(!lite)B.rows(satin,[ring(.967,.066),ring(.976,.0687)]);
      if(!side){
        for(const [y,span] of [[.219,.382],[.268,.426],[.321,.397],[.36,.366]]){
          const row=series(lite?13:29,t=>span*(2*t-1));
          B.rows(air,row.map(x=>[face(x,y-.003,.028),face(x,y,.038),face(x,y+.004,.039),face(x,y+.011,.028)]));
        }
        if(!lite)for(let j=-8;j<=8;j++){
          const x=j*.043,y1=.189+abs(x)*.047,y2=.374+abs(x)*.09;
          B.rows(air,series(7,t=>{const y=lerp(y1,y2,t);return [face(x-.002,y,.025),face(x,y,.032),face(x+.002,y,.025)]}))
        }
      }
    }
    intake(0);
    for(const s of both){
      intake(s);
      const at=(x,y,d)=>face(x*s,y,d);
      // The R6's slashed inner jaw and floating dual-plane air guides.
      const seq=series(lite?9:22,t=>t);
      for(let j=0;j<2;j++){
        const vane=(t,v,d)=>{
          const x=lerp(.533-.026*j,.791,t),y=.278+.058*j+.039*t+.012*sin(t*PI)+v*(.004+.005*sin(t*PI));
          return at(x,y,d)
        };
        B.rows(optic,seq.map(t=>[vane(t,-.85,.031),vane(t,-1,.051),vane(t,-.26,.059),vane(t,.39,.061),vane(t,1.16,.032)]));
        B.rows(satin,seq.map(t=>[vane(t,.32,.0611),vane(t,.54,.057)]));
      }
      if(!lite){
        for(const x of [.594,.746]){
          B.rows(air,seq.map(t=>{const y=.256+.171*t;
            return [at(x-.006,y,.026),at(x-.005,y,.04),at(x+.004,y,.041),at(x+.006,y,.024)]
          }));
        }
      }
      const lip=stations.map(t=>{
        const x=.853*t,y=.124+.017*sm(.27,.66,t)-.017*sm(.68,.96,t),d=.071+.018*t-.016*bell(t,.562,.151)-.029*sm(.86,1,t);
        return [at(x,y+.037,.017),at(x,y+.014,d-.014),at(x,y+.009,d),at(x,y-.008,d+.006),at(x,y-.021,d),at(x,y-.016,-.094)]
      });
      B.rows(trim,lip.map(row=>row.slice(0,3)));
      B.rows(satin,lip.map(row=>row.slice(2,4)));
      B.rows(trim,lip.map(row=>row.slice(3)));
      B.panel(air,lip[lip.length-1]);

      // Swept optical cassette. Four independent square reflector cups behind
      // one flush smoke lens. All elements share the same curved section.
      const lamp=(t,v,d=0)=>{
        const [x,ay,az,h]=datum(t),a=h*v,b=d-.004*v*v+.003*sin(PI*t)+(lite?.014:.0015);
        return [s*x,ay+pitch*a+run*b,az+run*a-pitch*b]
      };
      const row=(v,d)=>stations.map(t=>lamp(t,v,d));
      B.rows(optic,[-1,-.87,-.53,-.03,.49,.81,1].map(v=>stations.map(t=>lamp(t,v,lite?-.01:-.014+.009*(1-sm(.011,.217,min(t,1-t)))))));
      for(const k of both){
        B.rows(ink,[row(k*.902,lite?-.01:-.014),row(k*.953,-.003),row(k,.0025),row(k*1.025,.001),row(k*.786,-.018),row(k*.404,-.054)]);
        if(!lite)B.rows(satin,[row(k*.925,-.009),row(k*.957,-.003)]);
      }
      for(const edge of [0,1]){
        B.rows(trim,[-1,-.5,0,.5,1].map(v=>[lamp(edge,v,.004),lamp(edge,v,-.044)]))
      }
      const guide=series(lite?17:51,t=>t);
      const blade=(t,v,d)=>{
        const u=.04+.909*t,outer=sm(.74,1,t),inlet=sm(.22,.015,t);
        return lamp(u,-.68+.29*inlet+.821*outer+v*(.05+.079*max(0,sin(t*PI))),d)
      };
      B.rows(satin,guide.map(t=>[blade(t,-1.49,-.009),blade(t,1.42,-.009)]));
      B.rows(drl,guide.map(t=>[blade(t,-.79,-.004),blade(t,.77,-.004)]));
      for(const t of [.276,.419,.562,.705]){
        const loop=series(lite?9:21,t=>TAU*t);
        const cup=(r,d)=>loop.map(a=>{
          const u=cos(a),v=sin(a),w=r/(u**4+v**4)**.25;
          return lamp(t+.057*w*u,.119+.46*w*v,d)
        });
        B.rows(trim,[cup(1.073,-.017),cup(1,-.003),cup(.886,-.003)]);
        B.rows(satin,[cup(.887,-.003),cup(.72,-.012),cup(.661,-.011)]);
        B.rows(bright,[cup(.66,-.011),cup(.571,-.005)]);B.rows(optic,[cup(.579,-.006),cup(.28,-.001),cup(.002,.001)]);
        B.rows(drl,[.002,.22,.4].map(r=>cup(r,.002-.003*r)));
        if(!lite)B.rows(bright,[.918,.973].map(r=>series(7,k=>lamp(t+(.066*k-.033)*r,.119+.442*r,-.0017))));
      }
      if(!lite){
        B.rows(glass,[-.996,-.75,-.39,0,.35,.72,.991].map(v=>stations.map(t=>lamp(t,v,.005+.011*(1-v*v)*sin(PI*t)))));
        for(let j=0;j<3;j++){
          const a=.782+j*.033;
          B.rows(satin,[a,a+.013].map(t=>[lamp(t,-.194+.103*j,-.01),lamp(t+.023,.68,-.009)]));
        }
      }
      const line=stations.map(t=>{
        const pt=press(bonnet(s,lerp(-2.204,-1.101,t),.356+.275*t+.032*sin(PI*t)));
        pt[1]+=lite?.009:.004;return pt
      });
      B.pipe(air,line,lite?.0027:.002,5);
      const lid=seq.map(t=>{
        const pt=press(bonnet(s,-2.238+.034*t**3,.356*t));
        pt[1]+=lite?.009:.004;return pt
      });
      B.pipe(air,lid,lite?.0027:.002,5);
      // Two narrow flush hood extractors; no hanging chrome eyebrows.
      if(!lite){
        const vent=(t,u,b)=>{
          const z=-1.984+.32*t,q=.293+.129*t+.054*u*(.29+.71*max(0,sin(PI*t))**.6);
          const pt=press(bonnet(s,z,q));pt[1]+=b;return pt
        };
        B.rows(ink,seq.map(t=>[vent(t,-1,.004),vent(t,0,.006),vent(t,1,.004)]));
        for(let j=1;j<7;j++){
          const t=j/7;
          B.rows(air,[t-.031,t,t+.021].map((u,k)=>[-.9,.01,.9].map(v=>vent(u,v,k===1?.013:.006))));
        }
        const crest=(x,y,d)=>at(x,y,d);
        B.panel(bright,[crest(0,.447,.03),crest(.047,.475,.03),crest(.031,.454,.03),crest(0,.432,.03)]);
        B.panel(trim,[crest(0,.448,.031),crest(.033,.467,.031),crest(.02,.454,.031),crest(0,.44,.031)]);
      }
    }
    // Round the 45-degree tangent transition continuously through the lights.
    for(const {p:a} of B.sets.values())for(let i=0;i<a.length;i+=3){
      const x=abs(a[i]),y=a[i+1],z=a[i+2];
      if(x<=.49||z>=-1.76||y<.175||y>.92)continue;
      const w=sm(.49,.742,x)*sm(1.76,1.93,-z)*sm(.175,.359,y)*sm(.92,.819,y);
      const q=(x+z+1.245)*.70711;
      const lift=.30547*(sqrt(q*q+.0094)-abs(q))*w;
      a[i]+=Math.sign(a[i])*lift;a[i+2]-=lift
    }
  };
})();
;
/* MISTBAY | TideRay R6. Trailing wing / four-cell blade / dual Venturi tray.
 * Local, static geometry only. Shares the car's animated finishes and plaque. */
;(() => {
  const coaches=(window.WBOriginalCoach ||= {});
  const coupe=(coaches.r6 ||= {});
  coupe.rear=function(p){
    const {B,lite,paint,trim,ink,satin,bright,glass,optic,ruby,tail,hi,reverseLight,
      grille,air,meshCore,bonnet,side,width,series,both,sm,lerp,lerp3,spline,bell,TAU,PI}=p;
    const {abs,cos,sin,min,max,sign,sqrt}=Math;
    const seq=(lo,hi,fn)=>series(lite?lo:hi,fn);
    // Above the ducts the skin draws in to form a shoulder shelf. The last
    // quarter metre of the cross-section turns forward into the stock quarter.
    const h=[[.118,.039],[.203,.052],[.294,.045],[.341,.065],[.378,.077],
      [.423,.07],[.489,.049],[.557,.044],[.584,.053],[.624,.065],[.664,.056],
      [.706,.045],[.76,.049],[.783,.058],[.799,.065],[.821,.062],
      [.849,.057],[.864,.063],[.884,.076],[.896,.074],[.904,.058]];
    const cheekX=[[.59,.59],[.713,.713],[.78,.78],[.845,.84],[.923,.899],[1,.933],[1.17,.956]];
    const cheekZ=[[.59,-.047],[.713,-.069],[.78,-.085],[.845,-.112],[.923,-.178],[1,-.25],[1.17,-.412]];
    const anchor=(u,y,d=0)=>{
      const a=abs(u),s=u<0?-1:1,f=sm(.71,1.03,a),roll=sm(.936,1.194,a);
      const x=a<.59?a:spline(cheekX,a),z=a<.59?-.135*a*a:spline(cheekZ,a);
      const flare=f*(.008+.011*bell(y,.472,.223)-.031*sm(.326,.118,y)-.015*sm(.765,.904,y));
      const plate=sm(.345,.243,a)*sm(.356,.416,y)*sm(.596,.547,y);
      const w=.017*bell(a,.444,.218)*bell(y,.429,.117);
      const dy=sm(.56,.91,y)*(.011*bell(a,.707,.19)-.068*sm(.695,1.05,a));
      let c=[s*(x+flare+d*f*.87),y+dy,2.27+lerp(z+spline(h,y)+w,.039,plate)+d*(1-f*.75)];
      if(roll>0){
        const axis=2.255-1.268*(a-.936),q=side(s,axis,(.904-y)/.765,-.008*sm(1.108,1.2,a));
        c=lerp3(c,q,roll);
      }
      return c
    };
    const panel=seq(29,73,t=>2.38*(t-.5)),profiles=lite?
      [.138,.219,.314,.385,.431,.54,.582,.63,.715,.793,.849,.884,.904]:
      [.138,.171,.211,.262,.303,.328,.351,.374,.396,.415,.441,.476,.516,.545,
       .568,.586,.612,.632,.659,.708,.743,.764,.779,.792,.804,.828,.854,.869,.884,.895,.904];
    B.rows(paint,panel.map(u=>{
      const a=abs(u),s=u<0?-1:1,pts=profiles.map(y=>anchor(u,y));
      const origin=pts[pts.length-1],z=2.095-.175*sm(.735,1.19,a);
      const root=bonnet(s,z,min(.998,abs(origin[0])/width(z)),-.006);
      for(let t of lite?[.33,.77,1]:[.054,.157,.31,.497,.712,.85,1]){
        const q=lerp3(origin,root,t);
        q[1]=lerp(origin[1],root[1],sm(.017,.981,t))+.0045*sin(PI*t);pts.push(q)
      }
      return pts
    }));
    // Low, continuous dark-chrome kick with a chamfered trailing lip. The
    // height tapers at the sides so no blunt straight cut protrudes there.
    const wing=seq(15,41,t=>{
      const u=2*t-1, c=anchor(.88*u,.902),r=1-.92*sm(.748,1,abs(u));
      return [[-.02,-.089],[.005,-.064],[.022,-.013],[.021,.027],[.015,.031],[.006,.02],[-.009,-.004]]
        .map(([y,z])=>[c[0],c[1]+y*r-.008*(1-r),c[2]+z*r])
    });
    B.rows(optic,wing);B.panel(ink,wing[0]);B.panel(ink,wing[wing.length-1]);
    if(!lite)B.rows(satin,wing.map(x=>[x[3],lerp3(x[3],x[4],.24)].map(([a,b,c])=>[a,b+.001,c+.001])));
    const strip=(m,x0,x1,y,h,d)=>B.grid(m,lite?7:18,1,(u,v)=>anchor(lerp(x0,x1,u),y+v*h,d));
    strip(ink,-.343,.343,.824,.026,.008);
    strip(ruby,-.336,.336,.831,.012,.011);
    strip(hi,-.327,.327,.833,.008,.014);
    // One smoked recess. Its upper light guide flows continuously around
    // the corner, with an independently lit secondary wing below.
    const guide=(t,v,d=0)=>{
      const a=abs(t),y=.701+.037*a**3-.021*bell(a,.61,.283);
      const half=(.041+.032*bell(a,.739,.313))*sqrt(max(.002,1-sm(.901,1,a)));
      return anchor(.914*t+v*.015*t*sm(.994,.893,a),y+v*half,d*sm(1.011,.892,a))
    };
    const led=seq(27,69,t=>2*t-1);
    const slice=(m,rows)=>B.rows(m,rows.map(([v,d])=>led.map(t=>guide(t,v,d))));
    if(!lite)slice(paint,[[-1.23,-.007],[-1.115,.006],[-1.04,.009]]);
    if(!lite)slice(paint,[[1.23,-.007],[1.092,.005],[1.034,.009]]);
    slice(ink,[[-1.05,.01],[0,.01],[1.05,.01]]);
    slice(optic,[[-.98,.014],[-.72,.016],[.32,.017],[.98,.014]]);
    slice(ruby,[[.378,.021],[.54,.025],[.738,.023]]);
    slice(tail,[[.476,.031],[.713,.03]]);
    if(!lite)slice(glass,[[-1.02,.014],[-.793,.018],[-.372,.018],[.39,.019],[.799,.018],[1.011,.014]]);
    for(const s of both){
      // The four sloped brake cassettes echo the four-projector nose.
      for(let j=0;j<4;j++){
        const a=.415+.113*j, b=a+.093;
        const cell=(u,v,d)=>guide(s*(lerp(a,b,u)+.042*v),-.522+.689*v,d);
        B.grid(ruby,3,1,(u,v)=>cell(u,v,.021));
        B.grid(hi,3,1,(u,v)=>cell(.086+.834*u,.14+.64*v,.023));
        if(!lite)B.grid(tail,3,1,(u,v)=>cell(.10+.80*u,.153+.143*v,.022));
        if(!lite)B.grid(air,1,1,(u,v)=>cell(.47+.048*u,v,.024))
      }
      const stroke=(m,u0,u1,y,c,d,n=lite?5:16)=>B.grid(m,n,1,(u,v)=>guide(s*lerp(u0,u1,u),y+c*v,d));
      stroke(ruby,.288,.912,-.803,.219,.02);
      stroke(tail,.315,.915,-.788,.138,.025);
      if(!lite){
        stroke(satin,.188,.354,-.405,.342,.019,6);
        stroke(reverseLight,.197,.346,-.385,.292,.024,6);
      }
      // Discrete wing badge sits in paint, not the lamp or number plate.
      if(!lite){
        const badge=(u,v,d)=>anchor(s*(.074*u+.004*v),.58+.04*u+.013*v,d);
        B.grid(satin,7,1,(u,v)=>badge(u,v,.011));
        B.grid(bright,7,1,(u,v)=>badge(u,.28+.72*v,.015))
      }
      // Rounded trapezoidal heat extractor under each optical blade, with
      // moulded vanes in the recess and a narrow ruby reflex strip.
      const trig=seq(13,29,t=>t*TAU),sp=(b,q)=>sign(b)*abs(b)**q;
      const duct=(u,v,d)=>anchor(s*(.668+.229*u+.044*v),.489+.056*u+.072*v+.008*u*u,d);
      const opening=(r,d)=>trig.map(a=>duct(r*sp(cos(a),.515),r*sp(sin(a),.542),d));
      B.rows(paint,[opening(1.12,-.006),opening(1.079,.008),opening(1.041,.015),opening(.99,.015)]);
      B.rows(trim,[opening(1,.015),opening(.938,.019),opening(.87,.009)]);
      B.rows(meshCore,[opening(.89,.011),opening(.64,.01),opening(.312,.01),opening(.015,.01)]);
      for(const y of [-.46,.025,.475]){
        const w=.809-.23*abs(y);
        B.rows(satin,seq(4,10,t=>{
          const x=w*(2*t-1);return [duct(x,y-.052,.016),duct(x,y,.029),duct(x,y+.078,.026)]
        }))
      }
      B.grid(ruby,lite?6:17,1,(u,v)=>duct(-.632+1.343*u,.615+.139*v,.025));
    }
    // Lower aero tray. The upper graphite section cradles the metal outlets;
    // a separate folded shoe and three pairs of return fences catch the sun.
    const valance=seq(29,63,t=>2*t-1);
    const tray=(u,y,d)=>{
      const a=abs(u),s=u<0?-1:1,r=sm(.872,1,a),x=.949*a+.205*r;
      const q=anchor(s*x,y,d*(1-.74*r)),f=sm(.745,.913,x)*sm(1.145,.988,x)*sm(.258,.144,y);
      q[0]+=s*(.012*f+.008*sm(.86,1,a));q[2]+=.038*f;return q
    };
    const rim=a=>.356-.036*sm(.188,.45,a)+.059*sm(.422,.786,a)-.195*sm(.83,1.01,a);
    const shell=valance.map(u=>{
      const a=abs(u),y=rim(a),r=sm(.86,1,a),c=.015*sm(0,.4,a),k=.011*sm(.73,.89,a);
      return [tray(u,y+.028,-.009),tray(u,y+.01,.008),tray(u,y,.013),
        tray(u,y-.013,.011),tray(u,.267+.03*sm(.4,.7,a)-.129*r,.009),
        tray(u,.223+.022*sm(.442,.7,a)-.101*r,.018),tray(u,.168+c-.05*r,.023),
        tray(u,.14+c+k-.028*r,.049),tray(u,.119+c+k-.024*r,.06),
        tray(u,.109+c-.012*r,.045),tray(u,.11,-.083)]
    });
    B.rows(paint,shell.map(a=>a.slice(0,3)));
    B.rows(ink,shell.map(a=>a.slice(2,4)));
    B.rows(trim,shell.map(a=>a.slice(3,7)));
    B.rows(air,shell.map(a=>a.slice(6,9)));
    B.rows(optic,shell.map(a=>a.slice(8)));
    if(!lite)B.rows(satin,shell.map(a=>[a[7],lerp3(a[7],a[8],.19)].map(([x,y,z])=>[x,y,z+.001])));
    for(const s of both){
      B.panel(ink,shell[s<0?0:shell.length-1].slice(2));
      for(const f of (lite?[.15,.366]:[.098,.244,.386])){
        const fin=(t,b)=>tray(s*(f+b+.034*t*t),.285-.182*t+.025*f,.029+.052*t);
        const blade=seq(4,9,t=>{
          const l=fin(t,-.008),r=fin(t,.008);
          return [[l[0],l[1]+.012,l[2]-.084],l,r,[r[0],r[1]+.012,r[2]-.084]]
        });
        B.rows(ink,blade);B.panel(air,blade[blade.length-1]);
        if(!lite)B.rows(satin,blade.map(a=>[a[1],a[2]].map(([x,y,z])=>[x,y,z+.001])))
      }
      const theta=seq(13,27,t=>t*TAU), sq=(v,k)=>sign(v)*abs(v)**k;
      const heat=(r,d)=>theta.map(t=>{
        const a=r*sq(cos(t),.507),b=r*sq(sin(t),.527);
        return tray(s*(.676+.186*a+.023*b),.25+.018*a+.084*b,d)
      });
      B.rows(air,[heat(1.058,.014),heat(1,.033),heat(.965,.034)]);
      B.rows(grille,[heat(.977,.034),heat(.925,.026),heat(.595,.023),heat(.001,.021)]);
      for(let j=0;j<2;j++){
        const ring=(r,d)=>theta.map(t=>{
          const a=r*sq(cos(t),.56),b=r*sq(sin(t),.52);
          return tray(s*(.595+.161*j+.069*a+.016*b),.24+.019*j+.008*a+.047*b,d)
        });
        B.rows(satin,[ring(1.075,.023),ring(1.095,.056),ring(1.045,.069),ring(.875,.067),ring(.825,.053)]);
        B.rows(ink,[ring(.853,.06),ring(.756,.046),ring(.01,.039)]);
        if(!lite){
          B.rows(bright,[ring(1.049,.0694),ring(1,.0697)]);
          B.rows(air,[ring(.883,.066),ring(.847,.058)])
        }
      }
    }
  };
})();
;
/* MISTBAY / LEVIN E3 • Arrowhead
 * A dedicated electric nose, in the same metre frame as the stock chassis.
 * Static bounded patches: three optical vanes, U-shaped air curtains,
 * pressure bridge, undercut splitter and twill centre spar.
 */
;(()=>{
 const catalog=(window.WBOriginalCoach ||= {});
 const coach=(catalog.ev ||= {});
 coach.front=function(p){
  'use strict';
  const {B,lite,paint,trim,ink,satin,bright,optic,drl,grille,air,meshCore,
   bonnet,side,end,series,both,sm,lerp,PI,finish}=p;
  const {cos,sin,abs,sqrt,max,min}=Math;
  const U=series(lite?14:37,t=>t),V=series(lite?7:16,t=>t);
  const across=series(lite?25:65,t=>2*t-1);
  // A small weave in the laminate, filtered away at road-camera distances.
  // Keep AI cars on the unmodified, common dark-satin material.
  const weave=lite?trim:finish(0x252930,.39,.312,{envMapIntensity:.63});
  const visor=lite?null:finish(0x8093a1,.24,.094,{envMapIntensity:.86,
   transparent:true,depthWrite:false,opacity:.17});
  if(visor){
   visor.forceSinglePass=true;visor.name='E3 · optics';
   weave.name='E3 · twill';
   weave.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec2 vSpar;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n vSpar=vec2(position.x,position.z+position.y*.81);');
    sh.fragmentShader='varying vec2 vSpar;\n'+sh.fragmentShader.replace('#include <color_fragment>',
     '#include <color_fragment>\n'+
     'vec2 uvT=vec2(vSpar.x+vSpar.y,vSpar.y-vSpar.x)*106.;\n'+
     'float weaveAA=1.-smoothstep(.18,.75,length(fwidth(uvT)));\n'+
     'float twill=cos(uvT.x*3.14159+floor(uvT.y)*1.570796);\n'+
     'diffuseColor.rgb*=1.+weaveAA*(.32*twill+.12*sin(uvT.y*6.28318));\n');
   };
  }
  // Sculpt the valance into the shared paint mesh, not a separate cap.
  // Ease the pressure peak below the upper rail into each short fender.
  const cheeks=B.sets.get(paint).p;
  for(let i=0;i<cheeks.length;i+=3){
    const x=abs(cheeks[i]),y=cheeks[i+1],z=cheeks[i+2];
    if(z> -1.88||y>.606||y<.15)continue;
    const w=sm(-1.903,-2.166,z)*sm(.15,.24,y)*(1-sm(.468,.586,y));
    const nose=.011+.021*Math.exp(-(((y-.438-.052*x)/.086)**2));
    const recess=.013*sm(.352,.51,x)*(1-sm(.65,.842,x))*sm(.393,.332,y);
    cheeks[i+2]-=w*(nose-recess)
  }
  // Inner face of the main mouth follows the bumper in plan. Recess the
  // perforated heat exchanger behind three shaped pressure blades.
  const mouth=(u,v,d)=>{
   const x=u*(.528-.112*sm(.05,1.17,v)),h=abs(u)**8;
   return end(-1,x,lerp(.164+.011*h,.353-.031*h-.007*u*u,v),d);
  };
  const frame=(u,v)=>[mouth(u,v,.034+.011*v),mouth(u,v,.059+.002*v),
   mouth(u*1.011,v*1.041-.021,.072),mouth(u*1.047,v*1.094-.044,.071),
   mouth(u*1.079,v*1.122-.065,.065),mouth(u*1.117,v*1.202-.094,.043),mouth(u*1.124,v*1.217-.098,.004)];
  const opening=(F,x,y)=>x.map(u=>F(u,0)).concat(y.slice(1).map(v=>F(1,v)),
   x.slice(1).map(u=>F(-u,1)),y.slice(1).map(v=>F(-1,1-v)));
  const face=opening(frame,across,V);
  B.rows(meshCore,[0,.36,.74,1].map(v=>across.map(u=>mouth(u,v,.035+.011*v))));
  B.rows(ink,face.map(a=>a.slice(0,2)));B.rows(air,face.map(a=>a.slice(1,3)));
  B.rows(weave,face.map(a=>a.slice(2,5)));B.rows(paint,face.map(a=>a.slice(4)));
  for(const v of [.21,.48,.755]){
   const inner=across.map(u=>[mouth(u,v+.095,.043),mouth(u,v+.034,.062),
    mouth(u,v-.014,.063),mouth(u,v-.045,.046)]);
   B.rows(trim,inner);
   if(!lite)B.pipe(air,inner.map(q=>q[1]),.0022,4)
  }
  // Two small concentric folds form the unbranded touring insignia.
  if(!lite)for(const s of both){
   const crest=([x,y,d])=>end(-1,s*x,y,d);
   B.rows(satin,[[0,.421],[.017,.427],[.039,.448],[.048,.457]].map(([x,y])=>[
    crest([x,y,.049]),crest([x,y+.006,.050]),crest([x,y+.010,.046])]));
   B.rows(bright,[[0,.427],[.013,.432],[.035,.448],[.048,.457]].map(([x,y])=>[
    crest([x,y,.051]),crest([x,y+.004,.052])]));
  }
  // The projecting double deck curves into the front corners; the upper
  // shelf and the air-curtain return share the same elevation.
  const foot=across.map(t=>{
   const q=.127+.011*abs(t)**4-.007*sm(.39,.72,abs(t)),d=.103+.011*t*t;
   return [end(-1,.838*t,q+.068,.011),end(-1,.847*t,q+.039,.063),
    end(-1,.853*t,q+.023,d-.024),end(-1,.858*t,q+.019,d-.007),
    end(-1,.86*t,q+.012,d),end(-1,.859*t,q-.009,d+.001),
    end(-1,.856*t,q-.018,d-.011),end(-1,.83*t,q-.013,-.033)];
  });
  for(const s of both){
   const toe=foot[s<0?0:foot.length-1];
   const kick=series(lite?5:12,t=>{
    const z=-2.254+.39*t,edge=side(s,z,1);
    return toe.map(([x,y,z0],j)=>{
     const out=[-.025,.003,.013,.024,.029,.031,.021,-.045][j];
     return [lerp(x,edge[0]+s*out,t)+s*.02*sin(t*PI)-s*.021*t**5,
      lerp(y,[.189,.16,.148,.139,.135,.121,.11,.109][j],t),lerp(z0,edge[2],sin(.5*PI*t))]
    });
   }).slice(1);
   if(s<0)foot.unshift(...kick.reverse());else foot.push(...kick)
  }
  B.rows(weave,foot.map(t=>t.slice(0,5)));B.rows(trim,foot.map(t=>t.slice(4)));
  B.pipe(satin,foot.map(t=>t[4]),.0029,4);
  for(const s of both){
   const basis=(u,v,d)=>{
    const a=u*.5+.5,curve=(1-v)**2;
    const x=lerp(.562+.072*v,.774+.011*v,a)+.009*curve;
    const y=lerp(.191+.017*u**6,.404+.017*u-.009*u**6,v);
    return end(-1,s*x,y,d);
   };
   const strip=series(lite?9:19,t=>2*t-1);
   const cut=opening((u,v)=>[basis(u,v,.046),basis(u,v,.061),basis(u,v,.068),
    basis(u*1.058,1.061*v-.03,.072),basis(u*1.103,1.109*v-.054,.067),
    basis(u*1.187,1.19*v-.092,.039),basis(u*1.233,1.219*v-.109,-.003)],strip,V);
   B.rows(meshCore,V.map(v=>strip.map(u=>basis(u,v,.045+.009*v))));
   B.rows(ink,cut.map(t=>t.slice(0,3)));B.rows(weave,cut.map(t=>t.slice(2,5)));
   B.rows(paint,cut.map(t=>t.slice(4)));
   for(const v of [.294,.537,.776]){
    B.rows(air,strip.map(u=>[basis(u,v+.064,.047),basis(u,v+.013,.066),
     basis(u,v-.022,.066),basis(u,v-.049,.047)]))
   }
   // Continuous U-shaped pressure curtain: tall intrados, recessed elbow,
   // short outboard fin. It terminates in a broad foot on the aero shelf.
   const bend=[[.608,.446,.036],[.591,.41,.053],[.558,.319,.065],[.513,.215,.084],
    [.514,.187,.088],[.54,.157,.091],[.611,.148,.096],[.718,.153,.098],
    [.782,.164,.09],[.814,.19,.081],[.822,.235,.062],[.815,.303,.038]];
   const curtain=bend.map(([x,y,d],j)=>{
    const [ax,ay]=bend[max(0,j-1)],[bx,by]=bend[min(j+1,bend.length-1)];
    const n=Math.hypot(bx-ax,by-ay),k=.021+.009*sin(PI*j/(bend.length-1));
    const c=(w,h)=>end(-1,s*(x+(by-ay)*w*k/n),y-(bx-ax)*w*k/n,d+h);
    return [c(-.97,-.073),c(-.79,-.013),c(-.51,.004),c(.49,.008),c(.81,.003),c(.98,-.071)];
   });
   B.rows(weave,curtain);B.panel(trim,curtain[0]);B.panel(trim,curtain[curtain.length-1]);
   if(!lite)B.pipe(satin,curtain.map(q=>q[3]),.0024,4);
   // The central spine is clean twill, pinstriped in satin. Each vent
   // louvre is pitched, sunk at its base and rolled over at the leading edge.
   const hood=(u,v,d=0)=>bonnet(s,lerp(-2.22,-1.088,v),u,d);
   B.rows(weave,U.map(t=>[0,.041,.091,.138].map(k=>hood(k+.01*k*t,t,.004))));
   B.rows(satin,U.map(t=>[hood(.153,t,.004),hood(.162,t,.004)]));
   if(!lite){
    const vent=(u,v,d=0)=>bonnet(s,-1.907+.463*v+.032*u,.277+.115*u-.027*v,d);
    B.rows(ink,V.map(v=>[0,.26,.51,.79,1].map(u=>vent(u,v,.006))));
    for(let i=0;i<5;i++){
     const a=.011+.195*i;
     B.rows(weave,V.map(u=>[vent(u,a,.005),vent(u,a+.126,.017),vent(u,a+.153,.016),vent(u,a+.168,.008)]))
    }
   }
   // One narrow front shutline rises into the fenders at either side.
   const shut=U.map(t=>hood(.415*t,(.030*t**4-.03)/1.132,lite?.006:.0035));
   shut.push(...U.slice(1).map(t=>hood(.415+.217*t-.053*sin(t*PI),t,lite?.006:.0035)));
   B.pipe(ink,shut,.00225,5);
   // Faceted aperture. Sample the existing curved wing at both edges, then
   // interpolate across the optical tangent. This prevents stretched LED tubes
   // following the machine's deep body crease.
   const lamp=(t,v,d=0)=>{
    const q=.498+.426*t,z=-2.268+.018*t+.099*t**5;
    const chord=.006+.248*sin(PI*t)**.665*(.789+.62*t);
    const a=bonnet(s,Math.max(-2.27,z+chord*v),q,.004);
    const w=.009*sin(v*PI)*sin(t*PI),depth=d+w;
    return [a[0],a[1]+.768*depth,a[2]-.642*depth];
   };
   const lightGrid=(material,marks)=>B.rows(material,U.map(t=>marks.map(([v,d])=>lamp(t,v,d))));
   lightGrid(optic,[[0,.005],[.07,.005],[.14,.005],[.21,.006],[.29,.006],[.36,.007],[.46,.007],[.57,.007],[.69,.006],[.82,.006],[1,.005]]);
   lightGrid(trim,[[-.063,-.026],[-.033,.004],[0,.011],[.042,.012],[.076,.008]]);
   lightGrid(ink,[[.941,.008],[.987,.011],[1.021,.006],[1.045,-.022]]);
   for(const t of [0,1])B.rows(ink,[[0,.31,.63,1].map(v=>lamp(t,v,.008)),[0,.31,.63,1].map(v=>lamp(t,v,-.016))]);
   // One thin perimeter light and a heavier return with a measured gap.
   B.rows(drl,U.map(t=>[lamp(t,.862,.014),lamp(t,.966,.014)]));
   B.rows(drl,U.map(t=>[lamp(t,.088,.015),lamp(t,.132,.015)]));
   for(let i=0;i<3;i++){
    const t=.409+.175*i;
    const opticCell=(r,d)=>[[-.94,-.91],[.625,-.92],[1,-.69],[.825,.72],[.551,.932],
     [-.817,.928],[-.95,.57],[-.94,-.91]].map(([du,dv])=>lamp(t+(.064*du+.022*dv)*r,.499+.257*dv*r,d));
    B.rows(air,[opticCell(1.08,.006),opticCell(1,.019),opticCell(.816,.019)]);
    B.rows(satin,[opticCell(.824,.018),opticCell(.738,.012)]);
    B.rows(optic,[opticCell(.746,.013),opticCell(.469,.019),opticCell(.004,.019)]);
    const prism=series(lite?3:7,u=>u);
    B.rows(drl,prism.map(u=>[lamp(t-.046+.088*u,.532,.022),lamp(t-.04+.08*u,.59,.022)]));
    if(!lite)B.rows(bright,prism.map(u=>[lamp(t-.047+.081*u,.351,.021),lamp(t-.046+.079*u,.383,.021)]));
   }
   if(visor)B.rows(visor,U.map(t=>V.map(v=>lamp(t,v,.013+.021*sin(v*PI)*sin(t*PI)))));
  }
  // Cancel the cusp at the front tangency only. A reduced smooth radius
  // is left for the stock chassis fillet so the cheek does not form a blister.
  for(const batch of B.sets.values()){
   const a=batch.p;
   for(let i=0;i<a.length;i+=3){
    const x=abs(a[i]),y=a[i+1],z=a[i+2];
    if(x<.49||z> -1.76||y<.091||y>.985)continue;
    const q=(x+z+1.245)*.70711;
    const w=sm(.49,.742,x)*sm(1.76,1.935,-z)*sm(.091,.183,y)*sm(.985,.844,y);
    const r=.019+.088*sm(.262,.430,y);
    const offset=.30547*(sqrt(q*q+r*r)-abs(q))*w;
    a[i]+=Math.sign(a[i])*offset; a[i+2]-=offset
   }
  }
 };
})();
;
;(() => {
 'use strict';
 const byModel=(window.WBOriginalCoach ||= {});
 const half=(byModel.ev ||= {});
 half.rear=function(p){
  const {B,lite,paint,trim,ink,satin,bright,optic,ruby,tail,hi,reverseLight,air,meshCore,bonnet,side,width,warp,end,series,both,sm,lerp,clamp,PI,TAU,finish}=p;
  const {abs,cos,sin,min,max,sqrt}=Math;
  const cross=series(lite?23:51,t=>t*2-1),stations=series(lite?17:41,t=>t),edge=series(lite?11:22,t=>t);
  const cut=lite?4:6,glaze=lite?null:finish(0x9eb3be,.17,.104,{envMapIntensity:.98,transparent:true,opacity:.133,depthWrite:false});
  if(glaze){glaze.name='Levin • smoke glass';glaze.forceSinglePass=true}
  // Satin twill on the airfoil and undertray. Fade into an even reflectance
  // before the weave falls below pixel scale; no texture assets required.
  const carbon=lite?optic:finish(0x222a33,.47,.248,{envMapIntensity:.75});
  if(!lite){
   carbon.name='Levin • twill';
   carbon.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec2 vWeft;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vWeft = vec2(position.x+.35*position.z,position.y-position.z*.96)*141.;');
    sh.fragmentShader='varying vec2 vWeft;\n'+sh.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\nvec2 twill=vec2(vWeft.x+vWeft.y,vWeft.x-vWeft.y);\n'+
      'float checker=sin(twill.x*3.14159)*sin(twill.y*3.14159);\n'+
      'diffuseColor.rgb *= .83+.27*checker*(1.-smoothstep(.25,1.1,max(fwidth(twill.x),fwidth(twill.y))));');
   };
  }
  // Local surface frame wraps the 3-D ribbon round the quarter, matching the
  // parent loft's shoulder, lower jaw and shared fillet at both ends.
  const R=(s,u,y,h=0)=>{
   const z=2.27-max(0,u-.873),upper=bonnet(1,z,1)[1],floor=side(1,z,1)[1];
   let w;
   if(y<=upper)w=side(1,z,(upper-y)/max(.001,upper-floor))[0];
   else {
    let l=.812,r=1;
    for(let i=0;i<9;i++){const q=(l+r)/2;if(bonnet(1,z,q)[1]>y)l=q;else r=q}
    w=width(z)*r;
   }
   const turn=sm(.744,.956,u)*PI*.5;
   return [s*(min(.873,u)+(w-.873)*sm(.634,.873,u)+h*sin(turn)),y,warp(z,min(1,u/.873))+h*cos(turn)];
  };
  // 1.56 m fixed aero bridge in the scaled body frame; swept end fences with
  // recessed hardware, two splayed pylons anchored into the boot pressing.
  const rotor=cross.map(t=>{
   const d=t*t,tip=sm(.68,1,abs(t)),x=.768*t,y=.967+.009*d+.016*tip,z=2.147-.101*d;
   const q=(a,b)=>[x,y+a,z+b];
   return [q(.012,-.115),q(.021,-.105),q(.026,-.077),q(.031,-.035),
     q(.039,.071),q(.047,.093),q(.045,.103),q(.033,.102),q(.020,.068),
     q(.004,-.03),q(.002,-.084),q(.006,-.109),q(.012,-.115)];
  });
  B.rows(carbon,rotor);
  B.pipe(air,rotor.map(p=>p[6]),.003,cut);
  if(!lite)B.pipe(satin,rotor.map(p=>p[1]),.0015,4);
  for(const s of both){
   const endplate=[[.956,1.991],[.961,1.929],[.979,1.9],[1.014,1.91],
    [1.052,2.092],[1.056,2.152],[1.038,2.172],[.974,2.177]];
   const fence=(f,y,z)=>[s*(.769+.005*f+.044*(y-1)),y,z];
   const plate=f=>endplate.map(([y,z])=>fence(f,y,z));
   const a=plate(-1),b=plate(1);
   B.panel(carbon,b);B.panel(trim,a);B.band(air,[...a,a[0]],[...b,b[0]]);
   if(!lite){
    B.pipe(paint,edge.map(t=>fence(1.7,.973+.015*t,1.98+.185*t)),.0037,4);
    for(const z of [1.955,2.117])B.orb(satin,...fence(1.22,1.009,z),.002,.005,.005,6);
   }
   // The upper bearing is physically inside the airfoil, not below it.
   const shape=[[.819,2.013,.039],[.866,2.036,.031],[.894,2.071,.019],
    [.936,2.091,.014],[.967,2.079,.017],[.982,2.068,.022],[.994,2.196,.025],
    [.974,2.195,.019],[.943,2.15,.014],[.891,2.125,.018],[.858,2.166,.032],[.814,2.19,.045]];
   const post=f=>shape.map(([y,z,d])=>[s*(.295+.55*(y-.83)+f*d),y,z]);
   const l=post(-1),r=post(1);
   B.band(carbon,[...l,l[0]],[...r,r[0]]);
   for(const m of [l,r])B.rows(trim,series(6,(_,j)=>[m[j],m[11-j]]));
   B.box(carbon,s*.376,.976,2.129,.052,.019,.128);
   B.box(air,s*.30,.842,2.111,.095,.022,.169);
  }
  // Soft painted lip with a centre brake slit in its underside.
  const lip=cross.map(t=>{
   const x=.833*t,k=1-sm(.69,1,abs(t)),q=bonnet(t<0?-1:1,2.27,abs(x)/.873);
   const h=q[1];
   return [bonnet(t<0?-1:1,2.135,abs(x)/width(2.135),-.006),
      [x,h+.012*k,q[2]-.053],[x,h+.021*k,q[2]-.004],[x,h+.017*k,q[2]+.023*k],
      [x,h-.001,q[2]+.026*k],[x,h-.016,q[2]+.013*k],[x,h-.031,q[2]-.005]];
  });
  B.rows(paint,lip);B.pipe(trim,lip.map(q=>q[4]),.0028,cut);
  const high=(t,y,h)=>end(1,.231*t,.830-.008*t*t+y,.025+h);
  B.rows(ink,cross.map(t=>[high(t,.008,-.006),high(t,.007,.002),high(t,-.010,.002),high(t,-.01,-.013)]));
  B.pipe(ruby,cross.map(t=>high(.979*t,-.001,.002)),.005,cut);
  B.band(hi,cross.map(t=>high(.957*t,-.006,.009)),cross.map(t=>high(.957*t,.004,.009)));
  // One continuous red filament bifurcates into a hollow loop at each
  // corner. The inner spline and outer lens share the same return radius.
  for(const s of both){
   const lineU=series(lite?16:36,t=>t*.887);
   const sweep=(u,v,d)=>{
    const a=sm(.255,.819,u),b=sm(.709,.9,u);
    const y=.706+.008*a-.006*b+.004*sm(0,.26,u);
    return R(s,u,y+(.009+.046*a)*v,d*(1-.42*b));
   };
   const turn=(t,r,d)=>R(s,.887+.15*r*sin(t*PI),.712+.055*r*cos(t*PI),d*.58);
   const face=(m,path)=>B.rows(m,lineU.map(u=>path.map(([v,d])=>sweep(u,v,d))));
   const corner=(m,path)=>B.rows(m,edge.map(t=>path.map(([r,d])=>turn(t,r,d))));
   const ret=[[1.45,-.006],[1.43,.027],[1.31,.034],[1.12,.037],[.80,.034],[.001,.032]];
   const mirror=a=>a.slice().reverse().map(([v,h])=>[-v,h]);
   face(ink,[...ret,...mirror(ret)]);corner(ink,ret);
   const iris=[[1.26,.038],[1.105,.044],[.92,.046],[.734,.043],[.58,.036]];
   face(ruby,iris);face(ruby,mirror(iris));corner(ruby,iris);
   face(optic,[[-.626,.037],[0,.036],[.626,.037]]);corner(optic,[[.626,.037],[.4,.035],[.001,.035]]);
   const rail=dir=>lineU.map(u=>{
    const f=1-sm(.195,.544,u),t=dir*(.923-.65*f);
    return [sweep(u,t-dir*(.095+.362*f),.049),sweep(u,t+dir*(.095+.362*f),.049)];
   });
   B.rows(tail,rail(1));B.rows(tail,rail(-1));corner(tail,[[.828,.049],[1.018,.049]]);
   const lens=[[1.313,.034],[1.218,.048],[.978,.055],[.788,.054],[.58,.045],[.001,.041]];
   if(glaze){face(glaze,[...lens,...mirror(lens)]);corner(glaze,lens)}
   if(!lite){
    B.pipe(air,lineU.map(u=>sweep(u,1.27,.04)),.0023,4);
    B.pipe(air,lineU.map(u=>sweep(u,-1.27,.04)),.0023,4);
   }
   // Luminous stepped crystals illuminate only on deceleration. The white
   // reversing optics stay behind the same low-glare glass.
   const count=lite?4:9;
   for(let j=0;j<count;j++){
    const u=.546+j*.285/count,w=.235/count;
    const cell=(m,f,d)=>B.rows(m,[[u,-.31],[u+.016,.075],[u+.028,.436]]
       .map(([x,v])=>[sweep(x,v,d),sweep(x+w*f,v,d)]));
    cell(air,1,.039);cell(hi,.818,.042);
    // Low-current diagonal prismatic edge; the full crystal only lights at brake.
    if(!lite)cell(tail,.25,.0405);
   }
   if(!lite)for(const [m,dt,w] of [[satin,.041,.169],[reverseLight,.043,.144]]){
    B.rows(m,edge.map(t=>[sweep(.514+t*.241,-.452-w*.54,dt),sweep(.514+t*.241,-.452+w*.54,dt)]));
   }
   // Broad shoulder and dovetailed waist drawn over the common registration
   // area. Keep the plate aperture in its original orientation and depth.
   const body=stations.map(t=>{
    const x=1.198*t,e=sm(.315,.56,x),q=sm(.527,.862,x),k=1-sm(.759,1.158,x);
    const C=(y,h)=>R(s,x,y,h*k-.008*(1-k));
    const top=x<=.887?sweep(x,-1.37,.027):C(.636+.044*sm(.898,1.186,x),.019);
    return [top,C(.643-.03*q,.032),C(.59-.023*q,.028+.011*e),C(.553-.006*q,.03+.017*e),
      C(.499+.021*q,.028+.019*e),C(.457+.034*q,.028+.021*e),
      C(.405+.042*q,.029+.015*e),C(.374+.032*q,.033+.007*e),
      C(.338-.027*q,.026),C(.264,.008),C(.195,-.017)];
   });
   B.rows(paint,body);
   // Downswept wheel-air outlet housing with an embedded transverse blade.
   const duct=(u,v,d)=>{
    const x=.557+.341*u+.035*v;
    const y=.412+.092*u+.029*v-.012*sin(u*PI);
    return R(s,x,y,d*(1-.309*sm(.766,.968,x)));
   };
   const wing=stations.map(t=>[duct(t,-1.22,.01),duct(t,-1,.059),duct(t,-.58,.069),
     duct(t,.53,.07),duct(t,.891,.061),duct(t,1.04,.012)]);
   B.rows(carbon,wing);B.panel(trim,wing[0]);B.panel(trim,wing.at(-1));
   B.rows(ruby,edge.map(t=>[duct(.052+.87*t,-.22,.075),duct(.052+.87*t,.258,.075)]));
   if(!lite){
    B.pipe(satin,edge.map(t=>duct(.042+t*.911,-.68,.07)),.0016,4);
    B.pipe(ink,edge.map(t=>duct(.06+t*.82,.44,.071)),.0023,4);
   }
  }
  const apron=(r,h)=>series(lite?24:45,t=>{
   const a=t*TAU,x=Math.sign(cos(a))*abs(cos(a))**.34,y=Math.sign(sin(a))*abs(sin(a))**.39;
   return end(1,x*(.289+.019*y)*r,.482+y*r*.081,h);
  });
  B.rows(paint,[apron(1.364,.013),apron(1.267,.039),apron(1.157,.044),apron(1.018,.042)]);
  B.rows(air,[apron(1.018,.042),apron(.999,.041),apron(.951,.04),apron(.90,.035),apron(.68,.034),apron(.001,.034)]);
  // Swept venturi floor and separate raised outer corner fins. No tailpipes.
  for(const s of both){
   const a=stations.map(t=>{
    const x=1.066*t,e=sm(.42,.82,x),f=1-sm(.83,1.063,x);
    const top=.334+.078*e-.083*(1-f)+.022*sm(.0,.26,x);
    const base=.116+.024*e;
    const q=(y,d)=>R(s,x,y,d*f-.024*(1-f));
    return [q(top+.04,.017),q(top+.018,.059),q(top,.071),q(top-.012,.07),
     q(top-.029,.062),q(.258+.03*e,.056),q(.217+.026*e,.062),
     q(base+.067,.083),q(base+.029,.111),q(base+.008,.117),q(base,.116),q(base-.013,.073),q(.118,-.024)];
   });
   B.rows(paint,a.map(p=>p.slice(0,3)));B.rows(trim,a.map(p=>p.slice(2,6)));
   B.rows(carbon,a.map(p=>p.slice(5)));B.panel(trim,a.at(-1));
   B.pipe(air,a.map(p=>p[9]),.004,cut);
   const slot=edge.map(t=>{
    const x=.147+t*.559,k=sm(.47,.773,x);
    return [end(1,s*x,.308+.061*k,.063),end(1,s*x,.299+.061*k,.068),
      end(1,s*x,.27+.043*k,.068),end(1,s*x,.257+.043*k,.065)];
   });
   B.rows(meshCore,slot);B.pipe(air,slot.map(q=>q[1]),.003,4);
   for(const [x,h,y] of [[.114,.286,.106],[.36,.304,.108],[.636,.307,.117],[.757,.323,.126]]){
    const edge=k=>[[0,h,.038],[.012,h-.021,.063],[.03,y+.054,.145],
     [.036,y+.015,.148],[.03,y,.121],[-.01,y,.006]].map(([u,v,d])=>R(s,x+u+k,v,d));
    const l=edge(-.009),r=edge(.009);
    B.panel(carbon,l);B.panel(carbon,r);B.band(air,[...l,l[0]],[...r,r[0]]);
    if(!lite)B.pipe(satin,r.slice(1,4),.0018,4);
   }
  }
  const fog=(q,d)=>[[-.109,.307],[.109,.307],[.063,.23],[-.063,.23]]
    .map(([x,y])=>end(1,x*q,.267+(y-.267)*q,d));
  const close=row=>[...row,row[0]];
  B.rows(ink,[close(fog(1.2,.047)),close(fog(1.068,.076)),close(fog(.91,.068))]);
  B.panel(ruby,fog(.927,.069));
  for(let j=-3;j<=3;j++){
   const h=.029-.006*abs(j);
   B.panel(hi,[[.01,-h],[.01,.025],[-.01,.025],[-.01,-h]].map(([x,y])=>end(1,x+.022*j,.271+y,.072)));
  }
 };
})();
;
/* MISTBAY / SWIFT S — the halcyon bow. Handed patches; no external textures. */
;(() => {
 'use strict';
 const cars=(window.WBOriginalCoach||={}),car=(cars.rs||={});
 car.front=function(p){
   const {B,lite,paint,trim,ink,satin,bright,optic,drl,grille,air,
     bonnet,side,end,line,series,both,sm,lerp,PI,TAU}=p;
   const {abs,max,sin,cos}=Math;
   const arc=series(lite?16:35,t=>t), detail=series(lite?8:16,t=>t);
   const sheet=(m,uv,c=arc)=>B.rows(m,c.map(uv));
   const seam=(m,fn,d=.002,n=4,c=arc)=>B.pipe(m,c.map(fn),d,lite?4:n);
   const arch=t=>max(0,sin(PI*t)),shape=t=>arch(t)**.57;
   // Pocket the intake inside the original front wall. All outer seams, arch
   // vertices, undertray and high/low LOD wheel interfaces remain in place.
   const vtx=B.buf(paint).p;
   for(let i=0;i<vtx.length;i+=3){
     const x=abs(vtx[i]),y=vtx[i+1],z=vtx[i+2];
     if(z< -2.066&&x<.844&&y<.402&&y>.168)
       vtx[i+2]+=.054*sm(.17,.224,y)*sm(.380,.301,y)*sm(.816,.675,x);
   }
   for(const s of both){
     const nose=(x,y,h)=>end(-1,s*x,y,h);
     // One continuous negative volume with lifted corners, not three pods.
     const duct=(t,h,d=0)=>{
       const x=.786*t-.029*h*t**3+.014*arch(h)*t**5;
       const y0=.166+.012*t+.014*t**4;
       const y1=.325+.048*sm(.045,.80,t)-.028*sm(.895,1,t);
       return nose(x,lerp(y0,y1,h),d);
     };
     const well=(t,h,d)=>duct(.982*t,.031+.937*h,d-.042*sm(.012,.52,h)*sm(.987,.55,h)*sm(.99,.74,t));
     sheet(grille,t=>[0,.104,.24,.40,.58,.76,.88,1].map(h=>well(t,h,.017)));
     sheet(grille,t=>[well(t,0,.017),duct(t,0,.050),duct(t,-.03,.065)]);
     sheet(ink,t=>[well(t,1,.017),duct(t,1,.049),duct(t,1.014,.056)]);
     sheet(ink,h=>[well(1,h,.017),duct(1,h,.052)],detail);
     // Sweep the body-colour lip from low centre into raised fender cheeks.
     sheet(paint,t=>{
       const a=duct(t,1,.049),[x,y,z]=a;
       return [a,[x,y+.01,z-.001],[x,y+.021,z+.006],[x,y+.049,z+.027],[x,y+.079,z+.056]]
     });
     sheet(trim,t=>[duct(t,1,.049),duct(t,.965,.052),duct(t,.919,.038)]);
     sheet(paint,h=>[duct(1,h,.049),duct(1.011,h,.049),duct(1.034,h,.036),duct(1.052,h,-.010)],detail);
     const corner=duct(1,1,.049);
     sheet(paint,t=>{
       const [x,y,z]=corner,dx=sin(t*PI*.5),dy=cos(t*PI*.5);
       const fold=(a,b,h,d)=>{const k=duct(a,1,d);return [x+(k[0]-x)*dx,y+b*dy,z+(k[2]-z)*dx+h*dy]};
       return [corner,fold(1.011,.010,-.001,.049),fold(1.034,.021,.006,.036),fold(1.052,.049,.027,-.010),fold(1.052,.079,.056,-.010)]
     },detail);
     // Two independently chamfered pier blades tuck behind the upper lip.
     const blade=(h,o,d)=>duct(.557-.157*h+.054*sin(PI*h)+o*(1+.68*h),h,d);
     sheet(air,h=>[blade(h,-.051,.013),blade(h,-.019,.048),blade(h,0,.058),blade(h,.022,.052),blade(h,.064,.015)],detail);
     sheet(satin,h=>[blade(h,-.006,.056),blade(h,.005,.058)],detail);
     const exit=(t,h,d)=>duct(.547+.443*t-.073*h,t*.092+.28+.164*h,d);
     sheet(trim,t=>[exit(t,-.232,.014),exit(t,-.105,.046),exit(t,.184,.055),exit(t,.36,.018)],detail);
     if(!lite){
       for(let n=1;n<26;n++){
         const u=.0183*n;
         sheet(trim,h=>[duct(u-.003,.06+.86*h,.015),duct(u,.06+.86*h,.019),duct(u+.003,.06+.86*h,.015)],series(5,t=>t));
       }
       seam(satin,t=>exit(t,.066,.056),.0018,4,detail);
       for(const k of [.667,.727,.789,.842,.887])sheet(grille,h=>[duct(k-.009,.94*h,.021),duct(k,.94*h,.028),duct(k+.008,.94*h,.016)],detail);
     }
     // A continuous dark shoe, thin silver edge only on the kicked-up corners.
     const shoe=arc.map(t=>{
       const x=.827*t,y=.133+.026*t**3,d=.075+.012*arch(t);
       return [duct(t,.026,.041),nose(x,y+.031,d-.018),nose(x,y+.018,d),nose(x,y-.007,d+.001),nose(x,y-.029,d-.011),nose(x*.965,.102,-.038)]
     });
     for(const t of detail.slice(1)){
       const z=-2.268+.356*t,a=side(s,z,1);
       shoe.push(shoe[arc.length-1].map(([x,y,k],i)=>[lerp(x,a[0]+s*[.002,.018,.035,.040,.042,-.014][i],sm(0,.56,t)),lerp(y,[.182,.157,.142,.124,.108,.102][i],t),lerp(k,a[2],t)]));
     }
     B.rows(trim,shoe.map(r=>r.slice(0,3)));B.rows(optic,shoe.map(r=>r.slice(2)));
     B.panel(trim,shoe[shoe.length-1]);
     if(!lite)B.pipe(satin,shoe.slice(13).map(r=>r[2]),t=>.0005+.0022*shape(t),4);
     // A swept brake inlet lies behind the headlamp. Each station follows the
     // real local bonnet crown. Its underside dips over the leading radius.
     const lamp=(u,v,d=0)=>{
       const l=arch(u)**.46,r=.466+.501*u;
       if(v<=0){
         const a=bonnet(s,-2.27,r);
         return nose(abs(a[0]),a[1]+.004+v*(.004+.078*l),d+.005);
       }
       const z=-2.27+v*(.003+l*(.135+.067*u)+.121*u**3);
       const a=bonnet(s,z,r+.015*v*l);
       a[1]+=.004+d*(.21+.37*v);a[2]-=d*(1-.70*v)+.005*(1-v);
       return a;
     };
     const samples=series(lite?15:33,t=>.5-.5*cos(t*PI));
     sheet(optic,u=>[-1,-.77,-.18,0,.21,.51,.75,.94,1].map(v=>lamp(u,v,.013)),samples);
     sheet(ink,u=>[lamp(u,-1,.013),lamp(u,-1.04,.008),lamp(u,-1.055,-.012)],samples);
     sheet(trim,u=>[lamp(u,1,.013),lamp(u,1.038,.002),lamp(u,1.065,-.014)],samples);
     for(const u of [0,1])sheet(trim,t=>[lamp(u,t*2-1,.013),lamp(u,t*2-1,-.014)],detail);
     // Lens cut-off line, machined shoulders, and two shaded light projectors.
     sheet(satin,u=>[lamp(u,-.173,.023),lamp(u,-.107,.026)],samples);
     sheet(drl,u=>[lamp(u,-.120,.023),lamp(u,-.019,.022)],samples);
     const hook=(u,h,d)=>lamp(.880+.101*u+h*.016, .003+u*.771,d);
     sheet(satin,u=>[hook(u,-1,.017),hook(u,.5,.017)],detail);
     sheet(drl,u=>[hook(u,-.49,.019),hook(u,.27,.019)],detail);
     sheet(ink,u=>[lamp(u,-.174,.023),lamp(u,-.267,.0185),lamp(u,-.343,.014)],samples);
     for(const at of [.329,.542]){
       const lens=(r,d)=>series(lite?9:21,t=>lamp(at+.087*r*cos(t*TAU),-.592+.293*r*sin(t*TAU),d));
       B.rows(grille,[lens(1.03,.012),lens(1,.022),lens(.844,.025)]);
       B.rows(satin,[lens(.844,.025),lens(.70,.022)]);
       B.rows(optic,[lens(.70,.022),lens(.486,.026),lens(.001,.030)]);
       B.rows(drl,[lens(.472,.026),lens(.001,.031)]);
       if(!lite)B.pipe(bright,series(12,t=>lamp(at+.067*cos(PI*t),-.592-.214*sin(PI*t),.026)),.0014,4)
     }
     sheet(air,u=>[lamp(.668+.246*u,-.355,.015),lamp(.657+.218*u,-.883,.014)],detail);
     for(let j=0;j<3;j++){
       const x=.697+.071*j;
       const slash=(t,d)=>lamp(x-.033*t,-.359-.464*t,d);
       seam(satin,t=>slash(t,.018),.0044,4,detail);
       seam(drl,t=>slash(t,.022),.0022,4,detail);
     }
     // A satin bridge crosses the top ram-air cut. Recessed blades read from
     // above and from the driver's bonnet view without extra materials.
     const airfoil=(u,v,d)=>lamp(.085+.782*u,.106+v*(.109+.591*shape(u)),d);
     sheet(grille,t=>[airfoil(t,0,.015),airfoil(t,.38,.016),airfoil(t,.72,.016),airfoil(t,1,.015)]);
     sheet(air,t=>[airfoil(t,.87,.018),airfoil(t,1,.016)]);
     if(!lite)for(const q of [.35,.512,.674,.812]){
       sheet(air,t=>[airfoil(q-.018*t,.06+.794*t,.017),airfoil(q+.024-.018*t,.06+.794*t,.026),airfoil(q+.04-.018*t,.06+.794*t,.017)],detail);
     }
     // Monocoque shutline; restrained gills on each leading shoulder.
     const cap=arc.map(t=>bonnet(s,-2.184+.043*t*t,.354*t,lite?.006:.003));
     cap.push(...arc.slice(1).map(t=>bonnet(s,-2.141+1.036*t,.354+.225*t**.69+.018*sin(PI*t),lite?.009+.008*sm(.3,.8,t):.003)));
     B.pipe(air,cap,.0023,4);
     if(!lite)for(let j=0;j<3;j++){
       const slit=(t,b,d)=>bonnet(s,-1.697+.081*j+.048*t+b*shape(t),.702+.209*t,d);
       sheet(grille,t=>[slit(t,-.016,.003),slit(t,.011,.003)],detail);
       sheet(satin,t=>[slit(t,-.016,.003),slit(t,-.013,.006)],detail);
     }
     line(-1,ink,[[0,.429,.022],[s*.055,.461,.015],[s*.022,.433,.021],[0,.417,.025]],.006,5);
     line(-1,bright,[[0,.431,.027],[s*.055,.463,.021],[s*.022,.435,.027],[0,.419,.031]],.0034,5)
   }
 };
})();
;
/* SWIFT S · Kamm / twin crescents. Original rear coachwork. */
;(()=>{
'use strict';
const family=(window.WBOriginalCoach ||= {});
const car=(family.rs ||= {});
car.rear=function(p){
  const {B,lite,paint,trim,ink,satin,bright,optic,ruby,tail,hi,reverseLight,grille,air,
         meshCore,cap,bonnet,side,width,end,series,both,sm,lerp,lerp3,spline,clamp,bell,TAU,PI}=p;
  const {max,min,abs,sign,sin,cos}=Math;
  const curve=(a,y,d)=>{
    const x=abs(a),s=sign(a);
    if(x<=.787)return end(1,a,y,d);
    // A cubic in plan returns each outer end into the pressed quarter panel.
    const u=clamp((x-.787)/.213),v=1-u,z=2.102-.76*max(0,x-1);
    const h=bonnet(1,z,1)[1],q=side(s,z,clamp((h-y)/(h-.154)),.0015+max(0,d-.05)*.55);
    if(x>=1)return [q[0],y,q[2]];
    const o=end(1,.787,y,d);
    return [s*(.787*v**3+3*u*v*(v*(.914+.24*d)+u*(abs(q[0])-.039))+u**3*abs(q[0])),y,
            o[2]*v**3+3*u*v*(v*(o[2]-.031)+u*(q[2]+.083))+u**3*q[2]]
  };
  const xGrid=lite?[0,.111,.219,.249,.284,.353,.411,.482,.541,.616,.689,.747,.787,.836,.9,.955,1]:
    [0,.045,.089,.123,.178,.218,.24,.249,.262,.278,.299,.323,.354,.38,.41,.452,.49,.54,.59,.64,.69,.735,.769,.787,.803,.83,.852,.884,.914,.941,.965,.984,1];
  const full=xGrid.slice(1).reverse().map(u=>-u).concat(xGrid);
  const path=series(lite?11:25,t=>t), Y=lite?[.161,.327,.372,.395,.417,.482,.547,.565,.593,.625,.658]:
    [.147,.244,.318,.351,.364,.377,.386,.397,.405,.414,.432,.461,.510,.535,.547,.554,.563,.578,.593,.608,.625,.65,.69];
  // Deep scallop behind the number panel; raised haunches at each outer vent.
  const press=[[.13,-.005],[.22,.041],[.33,.056],[.369,.067],[.392,.075],[.419,.070],[.502,.056],[.544,.052],[.571,.044],[.6,.046],[.622,.040],[.66,.021],[.72,.012]];
  const skin=(a,y,b=0)=>{
    const x=abs(a);
    const pocket=(1-sm(.248,.352,x))*sm(.379,.415,y)*sm(.572,.548,y);
    const d=spline(press,y)+(.024*sm(.296,.622,x)-.010*sm(.766,.978,x))*sm(.651,.577,y);
    const floorPocket=sm(.256,.53,x)*sm(.412+.020*sm(.3,.6,x),.364+.028*sm(.3,.6,x),y);
    return curve(a,y,lerp(d,.033,pocket)-.069*floorPocket+b)
  };
  B.rows(paint,full.map(a=>Y.map(y=>skin(a,y))));
  const at=a=>.886-.015*a*a-.082*sm(.683,1,abs(a));
  // Tight tapered rear edge carved from the engine deck, no freestanding wing.
  const brow=full.map(a=>{
    const x=abs(a), y=at(a), h=sm(.77,1,x);
    const nose=curve(a,y,.051);
    const z=2.053-.108*h;
    const start=bonnet(a<0?-1:1,z,min(.996,x/width(z)),-.008);
    const arc=(t,h)=>{const q=lerp3(start,nose,t);q[1]+=h*(1-.83*x*x);return q};
    return [start,arc(.27,-.001),arc(.52,-.002),arc(.78,.001),arc(.946,.0017),
      nose,curve(a,y-.007,.064),curve(a,y-.021,.071),curve(a,y-.048,.07),
      curve(a,.789-.019*h,.063),curve(a,.773-.016*h,.052),curve(a,.754-.009*h,.007)]
  });
  B.rows(paint,brow.map(r=>r.slice(0,6)));
  B.rows(optic,brow.map(r=>r.slice(5,8)));
  B.rows(paint,brow.map(r=>r.slice(7)));
  B.pipe(satin,brow.map(r=>r[5]),lite?.002:.0024,4);
  // Redesigned deck: two curved split ducts and a narrow lacquered spine.
  for(const s of both){
    const vent=(u,v,d)=>{
      const z=1.606+.501*v+.023*u*u;
      return bonnet(s,z,.047+.403*u+.029*v-.003*cos(v*TAU),d)
    };
    B.grid(grille,lite?6:13,lite?6:14,(u,v)=>vent(u,v,.004));
    for(const u of [0,1])B.rows(air,path.map(v=>[vent(u,v,.005),vent(u+.016*(2*u-1),v,.011),vent(u+.033*(2*u-1),v,.001)]));
    for(let j=0;j<6;j++){
      const v=.012+j*.157;
      const rib=path.map(t=>[vent(t,v,.003),vent(t,v+.035,.012),vent(t,v+.11,.019),vent(t,v+.119,.015),vent(t,v+.118,.003)]);
      B.rows(optic,rib.map(r=>r.slice(0,3)));
      B.rows(air,rib.map(r=>r.slice(2)));
      if(!lite)B.pipe(satin,rib.map(r=>r[2]),.0017,4)
    }
    if(!lite){
      B.pipe(ink,path.map(u=>bonnet(s,1.556+.669*u,.554+.083*u,.0024)),.0025,5);
      B.pipe(paint,path.map(u=>bonnet(s,1.58+.499*u,.60+.082*u,.003)),t=>.001+.005*sin(PI*t),5)
    }
  }
  // Pressure-relief band under the shutoff edge. Its centre is hollowed
  // and textured; the corners carry a separate upper/side optical return.
  const lamp=(a,t,d=0)=>{
    const x=abs(a), tip=sm(.824,1.088,x);
    const y=lerp(.777-.007*x*x,.633-.042*sm(.327,.703,x),t);
    return curve(a,lerp(y,.728,tip*.992),.038+.007*x*x+d)
  };
  const wrap=full.map(x=>x*1.088);
  const shell=(m,parts)=>B.rows(m,wrap.map(a=>parts.map(([t,d])=>lamp(a,t,d))));
  shell(ink,[[-.039,-.030],[-.012,.007],[.108,.010],[.81,.005],[.971,.009],[1,.005],[1.106,-.028]]);
  shell(optic,[[.012,.010],[.126,.012],[.757,.014],[.941,.012],[.988,.009]]);
  const middle=series(lite?15:39,t=>t*2-1);
  B.rows(meshCore,middle.map(u=>[lamp(u*.338,.092,.013),lamp(u*.314,.877,.018)]));
  for(const s of both){
    B.rows(trim,path.map(t=>[lamp(s*lerp(.341,.318,t),t,.014),lamp(s*lerp(.368,.335,t),t,.023)]));
    if(!lite)B.pipe(satin,path.map(t=>lamp(s*lerp(.341,.318,t),t,.017)),.0023,5)
  }
  if(!lite){
    for(const t of [.247,.477,.708]){
      const rib=middle.map(u=>[lamp(.318*u,t-.025,.013),lamp(.318*u,t,.026),lamp(.318*u,t+.026,.027),lamp(.318*u,t+.089,.011)]);
      B.rows(air,rib);B.pipe(satin,rib.map(r=>r[1]),.00155,4)
    }
  }
  const chmsl=(u,v,d)=>curve(.317*u,.809+.022*v-.004*u*u,d);
  B.rows(trim,middle.map(t=>[chmsl(t,-.08,.057),chmsl(t,0,.07),chmsl(t,1,.073),chmsl(t,1.13,.056)]));
  B.rows(ruby,middle.map(t=>[chmsl(t*.97,.146,.072),chmsl(t*.97,.822,.075)]));
  B.rows(hi,middle.map(t=>[chmsl(t*.95,.226,.074),chmsl(t*.95,.763,.076)]));
  for(const s of both){
    // Four deep taper-ground lenses. The outer and inner arcs are separate
    // optical surfaces; the reverse projector sits inside the inner aperture.
    const sp=(x,n)=>sign(x)*abs(x)**n;
    for(const [x,w,h,y] of [[.466,.092,.051,.696],[.694,.119,.058,.695]]){
      const point=(u,r,d)=>{
        const q=sp(cos(TAU*u),.660),k=sp(sin(TAU*u),.741);
        return curve(s*(x+w*q*r+.013*r*k),y+r*(h*k+.006*q),d)
      };
      const ring=(r,d)=>series(lite?19:37,t=>point(t,r,d));
      B.rows(trim,[ring(1.142,.033),ring(1.128,.061),ring(1.028,.073),ring(.21,.063),ring(.001,.063)]);
      B.rows(ruby,[ring(1.062,.069),ring(1,.081),ring(.811,.081),ring(.753,.068)]);
      B.rows(tail,[ring(.988,.0814),ring(.815,.0816)]);
      B.rows(hi,[ring(.803,.080),ring(.641,.0804)]);
      B.rows(optic,[ring(.765,.069),ring(.595,.073),ring(.015,.075)]);
      if(!lite){
        B.rows(satin,[ring(.723,.070),ring(.667,.071)]);
        for(let i=0;i<4;i++){
          const t=.295+i*.056;
          B.rows(air,[[point(t,.56,.075),point(t,.25,.076)],[point(t+.012,.56,.075),point(t+.012,.25,.076)]])
        }
        if(x<.5){
          const projector=(t,v,d)=>curve(s*(x+.108*(t-.50)+.008*v),y-.007+.016*v,d);
          B.rows(satin,path.map(t=>[projector(t,-.06,.077),projector(t,1.074,.077)]));
          B.rows(reverseLight,path.map(t=>[projector(t,.045,.078),projector(t,.94,.078)]))
        }
      }
    }
    const slash=(t,v,d)=>lamp(s*(.844+.205*t),.226+.213*v+.014*t,d);
    B.rows(ruby,path.map(t=>[slash(t,0,.012),slash(t,.22,.019),slash(t,1,.013)]));
    B.rows(tail,path.map(t=>[slash(t,.13,.0198),slash(t,.417,.0198)]));
    // A rising pair of shoulder gills framing the painted number pocket.
    const gill=(u,v,d)=>{
      const a=.528+.352*u+v*(.047-.025*u);
      return skin(s*a,.551-.027*u+.012*u*u-(.084+.017*u)*v,d)
    };
    const vent=path.map(u=>[gill(u,-.022,-.008),gill(u,0,.005),gill(u,.095,.011),
      gill(u,.773,.006),gill(u,.918,.009),gill(u,1,.007),gill(u,1.035,-.010)]);
    B.rows(trim,vent.map(r=>r.slice(0,3)));B.rows(meshCore,vent.map(r=>r.slice(2,4)));B.rows(trim,vent.map(r=>r.slice(3)));
    for(const n of [0,1]){
      const t=.31+.343*n;
      const fin=path.map(u=>[gill(u,t-.061,.007),gill(u,t,.019-.006*u),gill(u,t+.033,.020-.006*u),gill(u,t+.102,.007)]);
      B.rows(air,fin);if(!lite)B.pipe(satin,fin.map(q=>q[1]),.0019,4)
    }
    const reflex=(t,v)=>gill(.019+.806*t,-.296+.19*v,.009);
    B.rows(ruby,path.map(t=>[reflex(t,0),reflex(t,1)]));
    B.rows(tail,path.map(t=>[gill(.021+.801*t,-.251,.011),gill(.021+.801*t,-.191,.011)]));
    if(!lite){
      B.pipe(air,path.map(t=>skin(s*(.39+.185*t-.04*sin(PI*t)),.629-.165*t,.003)),.0022,4);
      B.pipe(satin,path.map(t=>skin(s*(.116+.053*t),.559,.0025)),.003,4)
    }
  }
  // Continuous double venturi floor flares toward the wheel centres.
  const floor=full.map(a=>{
    const x=abs(a), shoulder=sm(.262,.818,x),ward=sm(.774,1,x);
    const y=.352+.055*shoulder-.117*ward+.028*sm(.298,.211,x),
          z=.112+.059*shoulder+.072*sm(.31,.178,x)+.023*ward;
    return [[y+.023,.016],[y+.011,.078],[y,.097],[y-.016,.096],[y-.031,.089],
      [lerp(y,z,.37),.073],[lerp(y,z,.67),.068],[z+.023,.078],[z+.011,.118],
      [z,.125],[z-.016,.105],[z-.028,.03],[z-.019,-.048]].map(([h,d])=>curve(a,h,d))
  });
  B.rows(paint,floor.map(r=>r.slice(0,3)));B.rows(optic,floor.map(r=>r.slice(2,5)));
  B.rows(air,floor.map(r=>r.slice(4,6)));B.rows(trim,floor.map(r=>r.slice(5,9)));
  B.rows(optic,floor.map(r=>r.slice(8)));
  B.pipe(satin,floor.map(r=>r[9]),.0032,4);
  B.pipe(air,floor.map(r=>r[2]),.0036,4);
  if(!lite){
    for(const s of both){
      const ramp=path.map(t=>{
        const x=.289+.48*t, y=.313+.056*sm(.12,1,t);
        return [curve(s*x,y,.086),curve(s*x,y-.034,.077),curve(s*x,y-.057,.078)]
      });
      B.rows(meshCore,ramp);
      B.pipe(air,ramp.map(q=>q[2]),.003,4)
    }
  }
  const throat=(w,d)=>series(lite?21:41,t=>{
    const c=cos(TAU*t),k=sin(TAU*t);
    return curve(.228*w*sign(c)*abs(c)**.58,.269+.09*w*sign(k)*abs(k)**.682,d)
  });
  B.rows(ink,[throat(1.13,.058),throat(1.084,.119),throat(1,.126),throat(.897,.12),throat(.01,.117)]);
  B.rows(air,[throat(1.015,.1266),throat(.964,.1269)]);
  for(const s of both){
    const pipe=(size,d)=>series(lite?17:33,t=>{
      const a=cos(TAU*t),b=sin(TAU*t);
      return curve(s*(.10+.088*size*sign(a)*abs(a)**.761),.271+.059*size*sign(b)*abs(b)**.688,d-.009*b)
    });
    B.rows(satin,[pipe(1.046,.106),pipe(1.024,.147),pipe(1,.153),pipe(.892,.153),pipe(.835,.149)]);
    B.rows(air,[pipe(.836,.149),pipe(.794,.134),pipe(.776,.131)]);
    B.rows(grille,[pipe(.782,.131),pipe(.77,.127),pipe(.001,.125)]);
    if(!lite){
      B.rows(bright,[pipe(1,.1531),pipe(.971,.1535)]);
      B.rows(ink,[pipe(.728,.134),pipe(.651,.136),pipe(.620,.129)])
    }
    for(const x of [.308,.485,.692]){
      const lift=.061*sm(.31,.76,x);
      const sweep=path.map(t=>{
        const a=x+.039*t,y=.303+lift-.184*t,d=.059+.081*t**.77;
        return [[a-.008,y+.019,d-.065],[a-.007,y,d],[a+.007,y,d],[a+.008,y+.019,d-.065]].map(([u,v,k])=>curve(s*u,v,k))
      });
      B.rows(ink,sweep);B.panel(air,sweep.at(-1));
      if(!lite)B.pipe(satin,sweep.map(r=>r[1]),.0025,4)
    }
  }
};
})();

/* December front retopology: track the road car's cowl, not the wheel centre.
 * All three signatures are in unscaled body coordinates. The edge and flank
 * evaluate the same cap function as the sweep, including at low detail.
 * No displacement shaders, duplicate shells, draw calls or changes to physics.
 */
;(()=>{
  const cars=window.WBOriginalCoach;
  const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  // centre front, scuttle, transverse crown, crease, fender stations
  const sections={
    r6:[.638,.801,.024,.004,[[-2.27,.593],[-2.11,.679],[-1.86,.767],[-1.596,.830],[-1.345,.867],[-1.14,.849],[-.96,.821],[-.80,.785]]],
    ev:[.608,.796,.021,.002,[[-2.27,.574],[-2.045,.650],[-1.776,.746],[-1.514,.821],[-1.341,.848],[-1.13,.842],[-.935,.819],[-.80,.808]]],
    rs:[.585,.766,.020,.003,[[-2.27,.566],[-2.053,.667],[-1.82,.754],[-1.564,.816],[-1.338,.846],[-1.15,.832],[-.955,.802],[-.80,.771]]]
  };
  for(const [key,[lead,cowl,dome,fold,sectionsZ]] of Object.entries(sections)){
    const f=key==='r6'?.466:key==='rs'?.528:.500;
    cars[key].crownY=(z,u,stock,outer,spline)=>{
      if(z>=-.79)return stock;
      const t=Math.min(1,Math.max(0,(z+2.27)/1.28));
      const centre=cowl-(cowl-lead)*(1-t)**2;
      const j=smooth(.14,.99,t);
      const breakAt=f+.05*j;
      const lane=u/breakAt;
      const arc=centre-dome*.54*lane*lane;
      // The crown flows into a shoulder, leaving a shallow, controlled
      // longitudinal tension line; the edge remains outside the wheel well.
      const crest=spline(sectionsZ,z)-.002;
      const blend=smooth(breakAt-.077,.835,u);
      const tuck=fold*Math.exp(-(((u-breakAt)/.092)**2));
      // Roll the leading edge into the bumper, keeping the lamp corners.
      const radius=key==='ev'?.070:key==='r6'?.036:.032;
      const roll=radius*Math.max(0,1-(z+2.27)/(key==='ev'?.173:.135))**2*(1-.36*smooth(.51,.98,u));
      const face=arc+(crest-arc)*blend-outer-tuck-roll;
      const fade=Math.max(smooth(-1.116,-.79,z),smooth(.70,.911,u)*smooth(-1.405,-1.084,z)); return fade===1?stock:face+(stock-face)*fade;
    };
  }
})();
