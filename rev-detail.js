/* MISTBAY · REV 12 : forged Y wheels, fixed monoblocs, high-mounted
 * paired mufflers and channelled rear floor. Original analytic geometry.
 * In wheel space p(x,r,t): positive x outboard, t measured in turns.
 * All closed surfaces share the host car's material batches. */
(function(G){
'use strict';
const TAU=Math.PI*2, {sin,cos,abs,min,max,sqrt}=Math;
const steps=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i));
const sides=[-1,1];
function wheelKit({W,p,w,s,e,lite,alloys,bright,ink,trim,caliper,satin,tyre,rotor,lathe,Batch,knuckle}){
  const front=e<0, n=lite?28:48, rim=front?.269:.278, disc=front?.205:.192;
  const x=(d,r,a)=>p(w+d,r,a),revolve=(mat,contour,seg=n)=>lathe(mat,contour.map(([d,r])=>[w+d,r]),seg);
  alloys.color.setRGB(.012,.014,.018);alloys.metalness=.76;alloys.roughness=.164;alloys.envMapIntensity=.86;
  tyre.color.setRGB(.051,.054,.058);
  caliper.color.setHex(0xf79c00);caliper.roughness=.281;
  rotor.color.setRGB(.174,.183,.193);rotor.metalness=.49;rotor.roughness=.56;
  // A tyre or a recessed carbon rotor is not a flat sunlit road surface.
  // Attenuate the exposed studio probe and use the stock moulded UVs.
  if(s<0&&e<0){
    const mould=tyre.onBeforeCompile;
    tyre.customProgramCacheKey=()=>lite?'rev-tyre-lite':'rev-tyre';
    tyre.onBeforeCompile=(sh,...args)=>{
      mould.call(tyre,sh,...args);
      sh.fragmentShader=sh.fragmentShader.replace('#include <output_fragment>', 'outgoingLight*=.256;\n#include <output_fragment>');
    };
    rotor.customProgramCacheKey=()=> 'rev-ceramic';
    rotor.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec2 revDisc;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrevDisc=position.yz;');
      sh.fragmentShader='varying vec2 revDisc;\n'+sh.fragmentShader.replace('#include <output_fragment>',[
       'float rr=length(revDisc),dd=length(fwidth(revDisc));',
       'float ao=smoothstep(.097,.133,rr)*(1.-.22*smoothstep(.175,.211,rr));',
       'vec2 f=floor(revDisc*779.);',
       'vec3 h=fract(vec3(f.xyx)*vec3(.1031,.1030,.0973)); h+=dot(h,h.yzx+33.33);',
       'float fleck=fract((h.x+h.y)*h.z)-.5;',
       'float grit=(.25*fleck+.064*sin(rr*2167.))*(1.-smoothstep(.0005,.0021,dd));',
       'outgoingLight*=mix(.099,.298,ao)*(1.+grit);',
       '#include <output_fragment>'].join('\n'));
    };
  }
  const wall=lite?[[-w,.243],[-w,.317],[-.72*w,.349],[.72*w,.349],[w,.319],[w,rim-.008]]:
    [[-w,.225],[-w*.78,.345],[-w*.63,.349],
    ...[-.51,.51].flatMap(t=>[[w*t-.006,.349],[w*t,.342],[w*t+.006,.349]]),
    [w*.703,.349],[w*.857,.342],[w*.969,.325],[w+.003,.304],[w+.002,rim+.008],[w-.001,rim-.008]];
  lathe(tyre,wall,n);
  if(!lite)revolve(tyre,[[.002,.300],[.0047,.3012],[.003,.3025]],42);
  // Deep gloss-black barrel with two rolled lips and an undercut bead.
  revolve(alloys,lite?[[-.17,rim-.03],[.004,rim-.02],[.005,rim]]:
    [[-.19,rim-.045],[-.023,rim-.035],[-.008,rim-.028],
     [.004,rim-.025],[.007,rim-.021],[.005,rim-.017],[.010,rim-.008],
     [.008,rim-.001],[-.006,rim+.002]],lite?28:44);
  revolve(tyre,[[-.19,rim-.028],[-.181,.032]],lite?18:28);
  const ceramic=lite?tyre:rotor, graphite=lite?alloys:trim;
  revolve(ceramic,lite?[[-.069,disc],[-.069,.045]]:
    [[-.097,disc-.002],[-.094,disc],[-.069,disc],[-.067,disc-.002],[-.067,.100],[-.07,.098]],lite?20:36);
  if(!lite){
    // Staggered cooling drill pattern following twelve arcs on the swept face.
    for(let j=0;j<12;j++)for(let k=0;k<4;k++){
      const a=(j+.24+k*.14)/12,R=disc-.014-.019*k,loc=x(-.066,R,a);
      W.panel(tyre,steps(6,(_,i)=>[loc[0],loc[1]+.00265*cos(i*TAU/6),loc[2]+.00265*sin(i*TAU/6)]));
    }
    revolve(trim,[[-.068,.107],[-.061,.104],[-.059,.095],[-.045,.083],[-.043,.039]],28);
    // Floating-disc fixing bobbins are separate from the five wheel nuts.
    for(let j=0;j<10;j++){
      const a=(j+.5)/10;
      const ring=(d,r)=>steps(7,t=>{const o=x(d,.093,a);return[o[0],o[1]+r*cos(TAU*t),o[2]+r*sin(TAU*t)]});
      W.rows(satin,[ring(-.060,.009),ring(-.049,.007),ring(-.049,.0038)]);
      W.panel(ink,ring(-.050,.004).slice(1));
    }
  }
  // Stay on the knuckle, not the spinning rim. Front brake behind its axle,
  // rear brake ahead of its axle, as seen in the two side photographs.
  const L=new Batch(knuckle),zdir=front?1:-1,span=front?.107:.087;
  const jaw=(d,r,t)=>[s*(w+d),t,zdir*r];
  const cast=steps(lite?7:12,t=>{
    const h=(2*t-1)*span, bow=sqrt(max(.001,disc*disc-h*h)), c=sin(Math.PI*t)**.6;
    const lo=bow-.043-.027*c,hi=bow+.012+.004*c;
    return lite?[jaw(-.061,lo,h),jaw(-.029,lo+.004,h),jaw(-.029,hi,h),jaw(-.090,hi-.002,h)]:
     [jaw(-.079,lo+.004,h),jaw(-.047,lo,h),jaw(-.034,lo+.002,h),jaw(-.030,lo+.007,h),
      jaw(-.029,hi-.013,h),jaw(-.035,hi-.002,h),jaw(-.067,hi,h),jaw(-.107,hi-.002,h),jaw(-.113,hi-.015,h)];
  });
  L.rows(caliper,cast);L.panel(caliper,cast[0]);L.panel(caliper,cast.at(-1));
  if(!lite){
    // Chamfered piston bridge. Small index notches, hardware and an inset
    // carbon-ceramic mark, built in model space so it never slides on turns.
    const mid=disc-.027;
    const face=[[-.018,-.069],[.016,-.070],[.026,-.054],[.026,.052],[.016,.071],[-.016,.069],[-.023,.053],[-.023,-.054]];
    const rimAt=(d,f)=>face.map(([r,t])=>jaw(d,mid+r*f,t*f));
    L.rows(caliper,[rimAt(-.040,1.08),rimAt(-.029,1.04),rimAt(-.024,1),rimAt(-.023,.95)].map(a=>[...a,a[0]]));
    L.panel(caliper,rimAt(-.023,.95));
    for(const k of sides){
      for(const r of [-.019,.013]){
        const ring=(d,rad)=>steps(7,t=>jaw(d,mid+r+rad*cos(TAU*t),k*.079+rad*sin(TAU*t)));
        L.rows(ink,[ring(-.043,.006),ring(-.027,.0052),ring(-.026,.0026)]);
        L.panel(ink,ring(-.028,.0028).slice(1));
      }
      for(const j of [0,1,2]){
        const y=k*(.040+.007*j);
        L.panel(ink,[jaw(-.022,mid-.013,y),jaw(-.022,mid+.012,y-.004),jaw(-.022,mid+.012,y-.002),jaw(-.022,mid-.013,y+.002)]);
      }
    }
    // 'CCB' in a tiny, upright, debossed block stencil; no external artwork.
    for(let j=0;j<3;j++){
      const pt=(u,v)=>jaw(-.0221,mid+(.5-v)*.017*s*zdir,(j-1+.79*(u-.5))*.020);
      for(const [a,b,c,d] of [[0,0,.19,1],[.15,0,1,.17],[.15,.83,1,1],...(j===2?[[.15,.425,1,.575],[.81,.11,1,.9]]:[])]){
        L.panel(ink,[pt(a,b),pt(c,b),pt(c,d),pt(a,d)]);
      }
    }
  }
  L.flush(false,false);
  // A dished root becomes five distinctly forked Ys. Each stem and branch
  // has two narrow edge bevels for moving highlights, plus a relieved spine.
  const stem=[[.022,0,.012,-.023],[.055,0,.012,-.013],[.105,0,.009,-.002],[.127,0,.011,.002],[.137,0,.019,.004]];
  for(let j=0;j<5;j++){
    const a=j*.2,co=cos(a*TAU),si=sin(a*TAU);
    const at=(d,r,u)=>[s*(w+d),r*co-u*si,r*si+u*co];
    const blade=(list,shank)=>{
      const cut=lite?[[-1,-.010],[-.65,.001],[.8,.001],[1,-.011]]:
      [[-1,-.020],[-.99,-.005],[-.67,.0015],[.69,.0015],[1,-.005],[1,-.020]];
      const shape=list.map(([r,u,b,d])=>cut.map(([v,h])=>at(d+h,r,u+b*v*1.207)));
      W.rows(alloys,shape);
      if(!lite){
        W.band(alloys,shape.map(row=>row[0]),shape.map(row=>row.at(-1)));
        if(shank){
          const inset=list.slice(1,-1).map(([r,u,b,d],i)=>[-1,1].map(q=>at(d+.0021,r,u+q*b*[.10,.28,.46][i])));
          W.rows(tyre,inset);
        }
      }
    };
    blade(lite?[stem[0],stem[2],stem[4]]:stem,true);
    for(const k of sides){
      const split=[[.115,.003,.006,-.002],[.133,.008,.010,.0035],[.152,.023,.010,.0063],
        [.189,.060,.012,.007],[rim*.813,rim*.338,.012,.006],[rim*.86,rim*.398,.016,.006],[rim*.861,rim*.460,.022,.002]];
      blade((lite?[split[0],split[2],split[5]]:split).map(([r,u,b,d])=>[r,u*k,b,d]),false);
    }
    if(!lite){
      const bolt=(d,r)=>steps(7,t=>x(d,.050+r*cos(TAU*t),a+.1+r*sin(TAU*t)/(TAU*.050)));
      W.rows(alloys,[bolt(-.029,.015),bolt(-.017,.012),bolt(-.025,.010)]);
      W.rows(satin,[bolt(-.025,.009),bolt(-.018,.0081),bolt(-.017,.0064)]);
      W.panel(ink,bolt(-.017,.0064).slice(1));
    }
  }
  revolve(alloys,lite?[[-.057,.079],[-.016,.027],[-.016,.002]]:
    [[-.052,.081],[-.041,.078],[-.029,.066],[-.026,.031],[-.018,.030],[-.016,.027],[-.017,.023]],lite?15:24);
  if(!lite){
    revolve(graphite,[[-.016,.025],[-.012,.022],[-.012,.002]],20);
    const crest=[[-.014,.011],[-.010,.015],[.010,.015],[.014,.011],[.012,-.003],[0,-.017],[-.012,-.003],[-.014,.011]];
    W.rows(caliper,[1,.89].map(f=>crest.map(([u,v])=>[s*(w-.011),v*f,u*f])));
    for(const h of sides)W.panel(caliper,[[.000,-.009],[.009,.008],[.005,.006],[.000,-.002]].map(([u,v])=>[s*(w-.011),v,h*u]));
    const v=p(w+.003,rim-.020,.414);
    W.orb(ink,...v,.007,.005,.005,6);
    W.orb(satin,v[0]+s*.004,v[1],v[2],.005,.004,.004,6);
  }
}
// Rake the upper bevel into the deck; all four inner outlets sit behind
// one pair of rounded hexagonal titanium finishers, not two flat decals.
function details({T,B,lite,paint,trim,ink,satin,bright,optic,ruby,grille,air,meshCore,finish}){
  const shade=lite?grille:new T.MeshBasicMaterial({color:0x040509,side:T.DoubleSide,toneMapped:false});
  if(!lite){shade.name='REV • catchlight baffles';shade.color.setRGB(.0008,.001,.0018);}
  const weave=lite?grille:finish(0x0d1014,.39,.37,{envMapIntensity:.40});
  if(!lite){
    weave.name='REV • graphite return';
    weave.color.setRGB(.029,.032,.039);
    weave.customProgramCacheKey=()=> 'rev-return';
    weave.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec3 revFloor;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrevFloor=position;');
      sh.fragmentShader='varying vec3 revFloor;\n'+sh.fragmentShader.replace('#include <output_fragment>',[
        'vec2 revUV=vec2(revFloor.x+.77*revFloor.z, revFloor.y-.63*revFloor.z);',
        'vec2 weaveUV=vec2(revUV.x+revUV.y,revUV.x-revUV.y)*194.;',
        'float strand=sin(weaveUV.x*3.14159)*sin(weaveUV.y*3.14159);',
        'float fade=1.-smoothstep(.16,.65,length(fwidth(weaveUV)));',
        'float sunken=1.-.75*step(.59,revFloor.y)*step(revFloor.z,2.295);',
        'outgoingLight*=(.265+.050*strand*fade)*sunken;',
        '#include <output_fragment>'].join('\n'));
    };
  }
  for(const k of sides){
    const hex=[[-.089,.083],[.086,.083],[.148,0],[.086,-.083],[-.089,-.083],[-.148,0]];
    const curve=[];
    for(let j=0;j<6;j++){
      const a=hex[(j+5)%6],b=hex[j],c=hex[(j+1)%6];
      if(lite)curve.push(b);
      else for(let l=0;l<=4;l++){
        const t=l*.25,sq=(1-t)**2, fac=j%3===2?.27:.18;
        curve.push([0,1].map(i=>b[i]+fac*(sq*(a[i]-b[i])+t*t*(c[i]-b[i]))));
      }
    }
    curve.push(curve[0]);
    const lip=(f,d)=>curve.map(([v,y])=>[k*(.151+v*f),.683+y*f,2.291+d+.080*y-.043*v]);
    B.rows(weave,[lip(1.048,-.075),lip(1.025,-.017),lip(.987,.032)]);
    if(lite){
      B.rows(satin,[lip(.987,.032),lip(.865,.035)]);
      B.panel(shade,lip(.866,.027).slice(1));
    }else{
      B.rows(air,[lip(.987,.032),lip(.978,.035)]);
      B.rows(satin,[lip(.978,.035),lip(.972,.036),lip(.922,.0365)]);
      B.rows(bright,[lip(.922,.0365),lip(.913,.0362)]);
      B.rows(weave,[lip(.913,.0362),lip(.907,.0358),lip(.880,.0357),lip(.865,.033),lip(.850,.026),lip(.837,.011),lip(.811,-.010),lip(.797,-.019)]);
      B.rows(shade,[lip(.797,-.019),lip(.783,-.025)]);
      B.panel(shade,lip(.786,-.0255).slice(1));
      for(const h of sides){
        const line=(r,d)=>steps(29,t=>[k*(.151+h*.056+r*cos(TAU*t)),.683+r*sin(TAU*t),2.291+d]);
        B.rows(weave,[line(.054,-.030),line(.051,-.012)]);
        B.rows(satin,[line(.0503,-.0117),line(.0499,-.011),line(.0488,-.011)]);
        B.rows(weave,[line(.051,-.012),line(.0503,-.0117)]);
        B.rows(weave,[line(.0488,-.011),line(.0479,-.014),line(.047,-.023)]);
        B.panel(shade,line(.047,-.023).slice(1));
      }
      for(let j=0;j<7;j++){
        const c=(j-3)*.0224;
        const rim=(u,v)=>[k*(.151+c+u),.683+.0836*(.987-.85*v),2.3302+v-(c+u)*.043];
        B.panel(ink,[rim(-.0056,-.015),rim(.0056,-.015),rim(.0056,-.003),rim(-.0056,-.003)]);
      }
    }
  }
  // The rear shelf rises above the licence recess. Each axial strip has
  // a separate crown, bevel and dark return, so even grazing shots read.
  const depth=a=>2.24-.16*abs(a);
  const stations=[0,.159,.237,.289,.336,.37,.404,.462,.590,.69,.78,.836,.865,.89];
  const ledge=x=>.386-.032*max(0,min(1,(abs(x)-.239)/.146))-.029*(abs(x)/.89)**6;
  const aft=x=>depth(x)+.095-.049*(abs(x)/.89)**4;
  const xs=stations.slice(1).reverse().map(x=>-x).concat(stations);
  const across=xs.map(x=>{
    const z=aft(x),y=ledge(x);
    return [[x,y+.012,z-.186],[x,y+.012,z-.014],[x,y+.010,z-.004],[x,y+.004,z],
      [x,y-.019,z-.002],[x,y-.039,z-.025],[x,y-.040,z-.092]];
  });
  B.rows(weave,across);B.panel(weave,across[0]);B.panel(weave,across.at(-1));
  
  // Deep central duct with small hex cells either side of the plaque.
  B.rows(shade,steps(15,t=>{
    const x=(t*2-1)*.438, z=depth(x)+.035;
    return [[x,.354,z],[x,.192,z-.009],[x,.174,z-.06]];
  }));
  const hole=(v,y,z)=>[v,y,depth(v)+.041+z];
  for(const k of sides){
    if(!lite){
      for(let j=0;j<9;j++)for(let h=0;h<9;h++){
        const u=k*(.205+j*.019),y=.203+.0155*h+(j%2)*.00775;
        if(y>ledge(u)-.040||y<.195+.05*(abs(u)-.21))continue;
        const row=r=>steps(7,t=>hole(u+r*cos(t*TAU),y+.919*r*sin(t*TAU),-.008*(1-y)*(.346-y)));
        B.band(weave,row(.01023),row(.0082));
      }
    }
    const shelf=[[0,.191,.042],[.172,.191,.041],[.267,.194,.040],[.325,.201,.037],[.353,.21,.026],[.364,.226,.011]];
    B.rows(weave,shelf.map(([x,y,d])=>[[k*x,y-.031,depth(x)-.20],[k*x,y-.007,depth(x)+d-.011],[k*x,y,depth(x)+d],[k*x,y+.003,depth(x)+d-.08]]));
    const throat=[[.337,.182],[.372,.164],[.394,.139],[.572,.16],[.638,.167],[.729,.19],[.828,.208],[.859,.226],[.878,.26],[.884,.265]]
      .map(([x,y])=>[[k*x,ledge(x)-.028,aft(x)-.023],[k*x,ledge(x)-.041,aft(x)-.02],
        [k*x,y+.036,depth(x)+.048],[k*x,y,depth(x)+.033],[k*x,y-.009,depth(x)-.071],[k*x,.116,depth(x)-.22]]);
    B.rows(shade,throat.map(row=>row.slice(0,3)));
    B.rows(weave,throat.map(row=>row.slice(2)));
    B.panel(weave,throat[0]);B.panel(weave,throat.at(-1));
    // Outer quarter endplate swoops under the car, closing the flow duct.
    const cap=[[.873,.341,.036],[.89,.320,.044],[.889,.279,.039],[.876,.242,.032],[.837,.199,.026],[.824,.166,-.041],[.764,.148,-.29]];
    const corner=cap.map(([x,y,d])=>[[k*x,y,depth(x)-.31],[k*x,y,depth(x)+d],[k*(x-.021),y,depth(x)+d-.019],[k*(x-.062),y,depth(x)+d-.111]]);
    B.rows(weave,corner);B.panel(weave,corner.at(-1));
    // A reflectance strip is passive: the dedicated stop lamp stays above.
    const bars=steps(lite?3:8,t=>{
      const x=.428+.171*t,z=aft(x)-.013,y=.267-.005*t;
      return [[k*x,y-.018,z-.005],[k*x,y-.014,z+.002],[k*x,y+.014,z+.002],[k*x,y+.017,z-.004]];
    });
    B.rows(weave,bars);
    B.rows(ruby,bars.map(row=>[[row[1][0],row[1][1]+.004,row[1][2]+.0015],[row[2][0],row[2][1]-.004,row[2][2]+.0015]]));
    for(const j of [0,1]){
      const x=j?.625:.381, z=aft(x),y=ledge(x);
      const fin=[[.000,j?.501:.509,depth(x)-.023],[.003,.447,depth(x)+.016],
        [.003,y+.019,z-.024],[.004,y+.013,z-.014],
        [.004,y-.028,z-.013],[.004,y-.060,z+.015],[.004,y-.081,z+.019],[.004,y-.093,z+.017],
        [.006,j?.179:.155,z-.021],[.011,j?.159:.127,z-.051],
        [.019,j?.141:.118,z-.091],[.025,.119,z-.193],[.029,.114,z-.261]];
      const loc=(row,u,v)=>[k*(x+row[0]+u),row[1],row[2]+v];
      const contour=fin.map(row=>[loc(row,-.007,-.181),loc(row,-.010,-.008),loc(row,-.007,.001),
        loc(row,.007,.001),loc(row,.010,-.008),loc(row,.007,-.181)]);
      B.rows(weave,contour);
      B.panel(weave,contour[0]);B.panel(weave,contour.at(-1));
      const band=(rows,d)=>B.rows(paint,rows.map(row=>[
        loc(row,-d,-.004),loc(row,.002-d,.003),loc(row,d-.002,.003),loc(row,d,-.004)]));
      band(fin.slice(0,4),.0091);band(fin.slice(4,-1),.0107);
    }
    if(!lite){
      // Tiny lamp covers, parking sensors and camera are inset in the ledge,
      // deliberately not members of the dynamic reverse/drl light batches.
      const eye=(x,r)=>steps(13,t=>[k*(x+r*cos(t*TAU)),ledge(x)-.011+r*sin(t*TAU),aft(x+r*cos(t*TAU))+.0006]);
      B.rows(air,[eye(.767,.010),eye(.767,.008)]); B.panel(ink,eye(.767,.008).slice(1));
      B.box(ink,k*.193,.371,aft(.193)-.002,.058,.012,.008);
      for(let j=-2;j<=2;j++)B.box(satin,k*(.193+j*.009),.372,aft(.193)+.003,.005,.003,.004);
    }
  }
  // The tiny chrome script sits on its own black plinth, above the plate.
  const band=(wide,y,z)=>[[-wide,y,z],[wide,y,z]];
  const badge=[band(.123,.394,2.269),band(.092,.44,2.265),band(.084,.442,2.299),band(.121,.397,2.327)];
  B.rows(weave,badge);
  for(const i of [0,1])B.panel(weave,badge.map(r=>r[i]));
  B.box(ink,0,.255,2.285,.411,.124,.027);
  B.box(weave,0,.255,2.3,.398,.111,.007);
  if(!lite){
    for(const k of sides)for(const t of sides){
      B.box(satin,k*.176,.255+t*.037,2.304,.009,.008,.002);
      B.orb(ink,k*.176,.255+t*.037,2.305,.0027,.0027,.0027,4);
    }
    B.box(weave,0,.366,2.334,.04,.022,.01);
    B.orb(optic,0,.365,2.337,.008,.008,.006,10);
    B.orb(satin,-.002,.367,2.342,.0017,.0017,.0011,5);
    const glyph={
      R:[[[0,0],[0,1],[.73,1],[1,.82],[1,.60],[.73,.45],[0,.45]],[[.49,.45],[1,0]]],
      E:[[[1,1],[0,1],[0,0],[1,0]],[[0,.5],[.8,.5]]],
      V:[[[0,1],[.5,0],[1,1]]],
      M:[[[0,0],[0,1],[.5,.47],[1,1],[1,0]]], I:[[[.5,1],[.5,0]]],
      S:[[[1,1],[.1,1],[0,.8],[.13,.57],[.86,.43],[1,.18],[.91,0],[0,0]]],
      T:[[[0,1],[1,1]],[[.5,1],[.5,0]]],
      B:[[[0,0],[0,1],[.8,1],[1,.78],[.8,.51],[0,.51]],[[.8,.51],[1,.24],[.8,0],[0,0]]],
      A:[[[0,0],[.47,1],[.59,1],[1,0]],[[.27,.39],[.77,.39]]],
      Y:[[[0,1],[.5,.54],[1,1]],[[.5,.54],[.5,0]]],
      1:[[[.15,.79],[.54,1],[.54,0]]],
      2:[[[0,.78],[.11,1],[.88,1],[1,.77],[.96,.64],[0,0],[1,0]]]
    };
    const write=(text,h,w,gap,y,z,lean,mat,stroke)=>{
      const start=-(text.length*(w+gap)-gap)/2;
      for(let i=0;i<text.length;i++)for(const path of glyph[text[i]]||[])
        B.pipe(mat,path.map(([u,v])=>[start+i*(w+gap)+w*(u+.17*(v-.5)),y+h*v,z-lean*h*v]),stroke,5);
    };
    write('MISTBAY',.021,.017,.0041,.404,2.325,.62,bright,.0018);
    write('REV 12',.052,.037,.011,.228,2.308,0,bright,.0034);
  }
}

G.WBRevDetail={wheelKit,details};
})(window);
