/* 雾湾公路 · REV / exposed V12 power deck
 * Native coach coordinates (metres), shared material batches; no baked images.
 * Socket: z=.730..2.010 / edge half-width=.480..522 / lip y=1.054..894.
 */
(function(G){
'use strict';
G.WBRevEngine=function({B,lite,paint,ink,trim,optic,satin,bright,air,grille,finish,both,series,lerp,sm}){
  const h=t=>1.054-.16*t,z=t=>.73+1.28*t,w=t=>.48+.042*t;
  const P=(x,t,r=0)=>[x,h(t)+r,z(t)];
  const loop=a=>a.concat([a[0]]);
  const cap=(m,p,q)=>{B.band(m,loop(p),loop(q));B.panel(m,q)};
  // A lightly fluted 2x2 twill; the weave fades out before its threads are
  // narrower than a screen pixel. No external textures or transparent cover.
  const carbon=lite?trim:finish(0x20242c,.34,.395,{envMapIntensity:.67});
  if(!lite){
    carbon.extensions={derivatives:true};
    carbon.name='REV • engine twill';
    carbon.customProgramCacheKey=()=> 'wb-rev-twill-3';
    carbon.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec3 vDeck;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vDeck=position;');
      sh.fragmentShader='varying vec3 vDeck;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n'+
        'vec2 fit=vec2(abs(vDeck.x)+.26*vDeck.y,vDeck.z-.55*vDeck.y);\n'+
        'vec2 wv=mat2(.87,-.49,.49,.87)*fit*279.;\n'+
        'float show=1.-smoothstep(.36,1.03,max(fwidth(wv.x),fwidth(wv.y)));\n'+
        'float bar=mod(floor(wv.x)+floor(wv.y),4.);\n'+
        'float wave=bar<2.?wv.x:wv.y;\n'+
        'float tow=(bar<2.?-.145:.145)-.106*cos(6.283185*wave);\n'+
        'float well=1.-smoothstep(.275,.31,abs(vDeck.x));\n'+
        'well*=1.-smoothstep(1.477,1.54,vDeck.z);\n'+
        'float alloy=well*smoothstep(.038,.06,abs(vDeck.x));\n'+
        'float fibre=show*tow*(1.-alloy);\n'+
        'diffuseColor.rgb*=1.+fibre;roughnessFactor+=fibre*.24+alloy*.134;\n'+
        'vec2 vent=vec2(vDeck.z,vDeck.y)*vec2(74.,85.45);\n'+
        'vec2 cell=fract(vent)-.5;vec2 dual=fract(vent+.5)-.5;\n'+
        'cell=abs(dot(cell,cell))<abs(dot(dual,dual))?abs(cell):abs(dual);\n'+
        'float wire=max(cell.y,dot(cell,vec2(.866025,.5)));\n'+
        'float aa=min(1.,.5*length(fwidth(vent)));\n'+
        'float net=mix(smoothstep(.238-.12*aa,.267+.12*aa,wire),.32,smoothstep(.27,.86,aa));\n'+
        'float grill=(1.-step(.0006,abs(abs(vDeck.x)-.302-.009375*(vDeck.z-.73))));\n'+
        'grill*=step(vDeck.z,1.335)*step(vDeck.y,1.021-.125*(vDeck.z-.73));\n'
      ).replace('#include <output_fragment>',
        'float cavity=clamp((1.054-.125*(vDeck.z-.73)-vDeck.y)*8.,0.,1.);\n'+
        'float edge=.20+.53*pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);\n'+
        'outgoingLight=(reflectedLight.directDiffuse*.80+reflectedLight.indirectDiffuse+totalSpecular*edge)*(1.-.24*cavity);\n'+
        'outgoingLight*=mix(1.,.048+net*2.16,grill);\n#include <output_fragment>');

    };
  }
  const outer=t=>w(t)-.005-.139*Math.max(0,(t-.72)/.28);
  const inner=t=> t<.51?.305+.012*t : t<.68?lerp(.31112,.157,(t-.51)/.17):.157-.045*(t-.68);
  const ridge=t=> t<.51?.345+.012*t:t<.68?lerp(.35112,.191,(t-.51)/.17):.191-.036*(t-.68);
  const pocket=t=>.009+.014*sm(.58,.76,t);
  const floor=.698;
  B.panel(grille,[[-.48,floor,.73],[.48,floor,.73],[.522,floor,2.01],[-.522,floor,2.01]]);
  // Upper bulkhead and rear sill close the cavity behind the cockpit.
  for(const t of [0,1]){
    const end=t?-.015:-.004,wide=w(t);
    B.band(ink,[P(-wide,t,end),P(wide,t,end)],[[-wide,floor,z(t)],[wide,floor,z(t)]]);
    if(t)B.band(carbon,[P(-wide,t,end),P(wide,t,end)],[P(-wide,t,0),P(wide,t,0)]);
    else {
      // The roof transverse crease has a 16 mm crown. Match the exact
      // station count of the canopy so the dark gasket stays watertight.
      const lower=series(lite?11:33,u=>P(wide*(u*2-1),0,end));
      const upper=series(lite?11:33,u=>P(wide*(u*2-1),0,.064*u*(1-u)));
      B.band(trim,lower,upper);
      if(!lite){
        B.pipe(ink,upper.map(([x,y,v])=>[x,y-.003,v+.002]),.0036,5);
        const lowerEdge=series(11,u=>[-.292+.584*u,.968,.736]);
        const surround=series(11,u=>[-.268+.536*u,1.045+.009*Math.sin(Math.PI*u),.737]);
        B.band(optic,lowerEdge,surround);
        B.pipe(trim,[surround[0],...lowerEdge,surround.at(-1)],.006,5);
        for(const j of [0,1])B.band(air,[[-.269,.986+.023*j,.738],[.269,.986+.023*j,.738]],
          [[-.269,.984+.023*j,.738],[.269,.984+.023*j,.738]]);
      }
    }
  }
  const marks=lite?[0,.046,.131,.172,.257,.298,.383,.51,.68,.72,1]:[0,.046,.131,.172,.257,.298,.383,.433,.51,.573,.643,.68,.72,.801,.894,.958,1];
  for(const s of both){
    const Q=(a,t,y)=>P(s*a,t,y);
    const spans=marks.map(t=>[Q(w(t),t,0),Q(outer(t)+.003,t,-.002),
      Q(outer(t),t,-.008),Q(outer(t)-.012,t,-.008),
      Q(ridge(t)+.004,t,-.006),Q(ridge(t),t,-.004),Q(inner(t)+.013,t,-pocket(t)),
      Q(inner(t),t,-pocket(t)-.009),Q(inner(t)+.007,t,-.137),
      [s*(inner(t)+.04),floor,z(t)]]);
    // Outboard satin-painted infill narrows the cover just before the wing.
    B.rows(paint,spans.map(row=>row.slice(0,2)));
    B.rows(ink,spans.map(row=>row.slice(1,3)));
    B.rows(carbon,spans.map(row=>row.slice(2,4)));
    B.rows(carbon,spans.map(row=>row.slice(4,8)));
    B.rows(trim,spans.map(row=>row.slice(7,9)));
    B.rows(grille,spans.map(row=>row.slice(8,10)));
    // Build four sunken undercut scoops per side, not holes painted on top.
    const slot=(t,u,d=0)=>Q(lerp(ridge(t)+.004,outer(t)-.012,u),t,lerp(-.006,-.008,u)+d);
    for(let k=0;k+1<marks.length;k++){
      const a=marks[k],b=marks[k+1],chute=k===1||k===3||k===5||(!lite&&k===9);
      const a0=slot(a,0),a1=slot(a,1),b0=slot(b,0),b1=slot(b,1);
      if(!chute){B.band(carbon,[a0,a1],[b0,b1]);continue}
      const t1=a+(b-a)*.10,t2=b-(b-a)*.085;
      const bounds=[a0,a1,b1,b0],rim=[slot(t1,.062,.004),slot(t1,.94,.004),
          slot(t2,.821),slot(t2,.098)];
      const inset=[slot(t1,.09,-.035),slot(t1,.906,-.035),
          slot(t2,.813,-.008),slot(t2,.105,-.008)];
      B.band(carbon,loop(bounds),loop(rim));
      B.band(trim,[rim[1],rim[2],rim[3],rim[0]],[inset[1],inset[2],inset[3],inset[0]]);
      B.panel(carbon,inset);
      B.band(grille,rim.slice(0,2),inset.slice(0,2));
      if(!lite)B.pipe(air,[rim[3],rim[0],rim[1],rim[2]],.00165,4);
    }
    // Lateral grille returns, leading through the side wall towards the banks.
    if(!lite) {
      const g=t=>inner(t)-.003;
      B.band(carbon,[Q(g(.041),.041,-.045),Q(g(.47),.47,-.038)],
        [Q(g(.041),.041,-.143),Q(g(.47),.47,-.142)]);
      for(let i=0;i<6;i++){
        const t=.056+i*.0758;
        B.band(air,[Q(g(t)-.002,t,-.044),Q(g(t)-.002,t+.0026,-.044)],
          [Q(g(t)-.002,t+.021,-.14),Q(g(t)-.002,t+.0236,-.14)]);
      }
      B.pipe(air,[Q(g(.04),.04,-.044),Q(g(.47),.47,-.038)],.005,5);
      B.pipe(ink,[Q(g(.04),.04,-.144),Q(g(.47),.47,-.144)],.005,5);
    }
    // Convex extraction ducts. The crest runs into a separate black
    // throat; the tiny edge rolls catch a strip of the sky on the move.
    const n=lite?3:8,cols=lite?5:11;
    const scallop=(t,r,d)=>Q(lerp(ridge(t)+.011,outer(t)-.021,r),t,-.005+d);
    const path=series(n,t=>series(cols,r=>{
      const r1=2*r-1,crest=(1-r1*r1)*(.012+.024*t);
      const at=lerp(.684+.095*Math.abs(r1),.908+.018*r,t);
      return scallop(at,lerp(.04,.969,r),.002+crest);
    }));
    B.rows(carbon,path);
    const end=path.at(-1),foot=end.map(([x,y,v])=>[x,h((v-.73)/1.28)-.012,v+.008]);
    B.band(grille,end,foot);
    if(!lite)B.pipe(air,end,.0022,4);
    for(const j of [0,cols-1]){
      const side=path.map(row=>row[j]);
      B.band(trim,side,side.map(([x,y,v])=>[x,y-.009,v]));
    }
    B.band(carbon,path[0],path[0].map(([x,y,v])=>[x,y-.019,v-.017]));
  }
  // Four convex bridge vanes falling away from the V12 plate.
  B.band(grille,[P(-.17,.636,-.117),P(.17,.636,-.117)],
      [P(-.165,1,-.069),P(.165,1,-.069)]);
  for(let j=0;j<4;j++){
    const a=.646+j*.088,b=a+.084;
    const arch=(u,v)=>{
      const t=lerp(a,b,v),rise=.011*(1-u*u);
      return P(u*(inner(t)+.0004),t,lerp(-.053,-.025,v)+rise-.007*sm(.872,.998,v));
    };
    const strips=series(lite?3:13,u=>(lite?[0,.86,1]:[0,.145,.7,.865,.946,1]).map(v=>arch(2*u-1,v)));
    B.rows(carbon,strips);
    const lip=strips.map(r=>r.at(-1));
    B.band(ink,lip,lip.map(([x,y,t])=>[x,y-.012,t]));
    if(!lite)B.pipe(air,strips.map(r=>r[3]),.0014,4);
  }
  // The engine sits lower at the bulkhead, just below the scooped flying
  // buttresses. Both plenum covers have independent rolled mounting flanges.
  const deck=(x,t,r=0)=>[x,.932-.061*t+r,z(t)];
  const cyl=(x,t,y,r,m,n=6)=>{
    const ring=(size,lift)=>series(n+1,q=>deck(x+size*Math.cos(Math.PI*2*q),
      t+size/1.28*Math.sin(Math.PI*2*q),y+lift));
    B.band(m,ring(r,-.005),ring(.87*r,0));B.panel(m,ring(.87*r,0).slice(0,n));
  };
  // Short transverse caps, with lateral connectors disappearing into the well.
  for(const t of [.036,.632]){
    const width=t>.4?.165:.304;
    const arc=series(lite?4:12,q=>{
      const x=(2*q-1)*width,raise=.012*(1-(2*q-1)**2);
      return [deck(x,t-.012,-.054),deck(x,t-.011,-.032+raise),deck(x,t,-.028+raise),
        deck(x,t+.016,-.03+raise),deck(x,t+.022,-.048)];
    });
    B.rows(carbon,arc);B.panel(air,arc[0]);B.panel(air,arc.at(-1));
  }
  const island=(m,cx,t,w,d,r,top,high,inset=.83)=>{
    const corners=[[-w+r,-d],[w-r,-d],[w,-d+r],[w,d-r],[w-r,d],[-w+r,d],[-w,d-r],[-w,-d+r]];
    const make=(scale,rise)=>corners.map(([x,v])=>deck(cx+x*scale,t+v*scale,rise));
    const lower=make(1,top-high),upper=make(inset,top);
    cap(m,lower,upper);
  };
  island(carbon,0,.352,.048,.274,.022,-.011,.067,.93);
  for(const s of both){
    const D=(x,t,y)=>deck(s*x,t,y);
    const shape=[[.045,.061],[.162,.061],[.223,.121],[.223,.506],
      [.164,.60],[.068,.60],[.043,.574],[.043,.083]];
    const ring=(scale,dy)=>shape.map(([x,t])=>D(lerp(.132,x,scale),lerp(.331,t,scale),dy-.035*sm(.142,.224,x)));
    const rows=[ring(1.045,-.173),ring(1.03,-.048),ring(1,-.029),
      ring(.946,-.011),ring(.913,-.008)];
    B.rows(ink,rows.slice(0,2));B.rows(air,rows.slice(1,3));
    B.rows(carbon,rows.slice(2));B.panel(carbon,rows[4]);
    // Separate inboard normals preserve the narrow bevel at a low angle.
    B.rows(trim,rows.map(r=>[r[7],r[0]]));
    const rib=(scale,y)=>[[.059,.078],[.130,.078],[.157,.112],[.157,.512],[.12,.581],[.06,.557]]
      .map(([x,t])=>D(lerp(.103,x,scale),lerp(.329,t,scale),y));
    B.band(ink,loop(rib(1.08,-.034)),loop(rib(1.042,-.004)));
    B.band(air,loop(rib(1.042,-.004)),loop(rib(1.01,.003)));
    cap(carbon,rib(1.01,.003),rib(.96,.006));
    // Six dark cast scallops per bank with narrow bevels.
    for(let i=0;i<6;i++){
      const t=.123+.065*i;
      const form=(scale,dy)=>[[.141,.008],[.196,-.022],[.211,-.009],[.193,.028],[.153,.045],[.143,.038]]
        .map(([x,v])=>D(lerp(.166,x,scale),t+v*scale,dy-.30*(x-.14)));
      if(lite)B.panel(air,form(.83,-.0065));else cap(trim,form(1,-.045),form(.85,-.0065));
      if(!lite) {
        const plug=[[.205,.001,-.054],[.229,.016,-.065],[.232,.028,-.081],
                     [.241,.041,-.097],[.267,.043,-.105]].map(([x,v,y])=>D(x,t+v,y));
        B.pipe(i%2?trim:air,plug,.012,6);
        cyl(s*.195,t+.006,-.02,.004,satin);
      }
    }
    // Paired bright longitudinal ribs, cut back to leave a matte central plaque.
    for(const d of [-1,1])for(const k of [-1,0,1]){
      const x=.103+k*.013,a=.322+d*.068,b=.322+d*(.187+.011*k*d);
      const A=D(x,a,.009),Z=D(x,b,.009);
      if(lite){B.band(satin,[D(x-.002,a,.009),D(x+.002,a,.009)],[D(x-.002,b,.009),D(x+.002,b,.009)])}
      else B.pipe(bright,[A,Z],.0024,5);
    }
    if(!lite){
      // Suspended side ancillaries. Dark straps and contrasting collar caps
      // are built into the main static batches, without another skinned mesh.
      for(const t of [.171,.411]){
        const path=[[.215,-.095,-.103],[.239,-.058,-.089],[.252,-.040,-.047],[.255,-.031,-.042],
          [.255,.045,-.043],[.247,.061,-.054],[.244,.093,-.106]].map(([x,v,y])=>D(x,t+v,y));
        B.pipe(trim,path,.017,7);
        for(const j of [2,4])B.pipe(satin,[path[j],path[j+1]],.019,7);
        cyl(.264*s,t-.02,-.018,.012,satin);cyl(.264*s,t-.02,-.016,.007,ink);
      }
      const mark=t=>D(.102,t,.009);
      // Tangentially raised, bespoke V-strip and chevrons on both covers.
      for(let i=0;i<3;i++){
        const a=.283+i*.032;
        B.band(bright,[D(.084,a,.010),mark(a+.011),D(.122,a,.010)],
          [D(.084,a+.006,.010),mark(a+.017),D(.122,a+.006,.010)]);
      }
    }
  }
  // Raised spine, three pressed diamonds and an enamel V12 plaque.
  for(let i=0;i<3;i++){
    island(carbon,0,.165+.128*i,.038,.059,.025,.006,.021,.8);
  }
  island(ink,0,.545,.051,.054,.019,.006,.023,.81);
  island(satin,0,.545,.04,.034,.008,.009,.005,.925);
  island(optic,0,.545,.036,.03,.006,.0105,.003,.95);
  if(!lite){
    const tag=(x,t)=>deck(x,.544+t,.013);
    const stroke=points=>B.pipe(bright,points.map(([x,t])=>tag(x,t)),.00205,5);
    stroke([[-.027,-.01],[-.019,.009],[-.011,-.01]]);
    stroke([[-.005,-.006],[0,-.01],[0,.009]]);
    stroke([[.009,-.008],[.014,-.01],[.021,-.01],[.025,-.005],[.009,.009],[.027,.009]]);
    B.band(satin,[tag(-.027,.015),tag(.027,.015)],[tag(-.027,.018),tag(.027,.018)]);
    for(const s of both)for(const t of [.118,.52]){
      cyl(s*.063,t,.008,.004,satin);cyl(s*.063,t,.0086,.002,ink);
    }
  }else B.band(satin,[deck(-.028,.537,.012),deck(.028,.537,.012)],
    [deck(-.028,.548,.012),deck(.028,.548,.012)]);
};
})(window);
