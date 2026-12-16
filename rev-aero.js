/* Mistbay • REV. Inset split intakes, double-walled air curtain, diffuser shoe.
 * Shared chassis space: +Y up, -Z forward. All geometry is stitched into the
 * coachwork's existing paint/metal batches. No textures or extra draw passes.
 */
(function(G){
'use strict';
G.WBRevAero=function({B,lite,both,paint,trim,ink,optic,grille,air,satin,lerp,series,revSideX}){
  // Express the control cage as a height and signed projection off the nose.
  // +d is forward; the outer pocket folds back into the end of the DRL.
  const nose=x=>-2.393+.317*Math.pow(Math.abs(x),1.5);
  const front=(side,x,y,d=0)=>[side*x,y,nose(x)-d];
  const strip=(m,fn,a,b)=>B.band(m,a.map(fn),b.map(fn));
  const bar=(m,fn,a,b,r,n=4)=>B.pipe(m,[fn(a),fn(b)],r,n);
  // A capped elliptical shoulder. Keeping the last ring nonzero avoids
  // the zero-area pole triangles of a latitude / longitude sphere.
  function boss(mat,x,y,z,rx,ry,depth,n=10){
    const ring=(q,h)=>series(n+1,t=>[x+rx*q*Math.cos(t*2*Math.PI),y+ry*q*Math.sin(t*2*Math.PI),z-h*depth]);
    const cap=ring(.59,1);
    B.rows(mat,[ring(1,0),ring(.85,.7),cap]);
    B.panel(mat,cap.slice(0,-1));
  }
  const N=lite?5:9;
  for(const s of both){
    const f=([x,y,d])=>front(s,x,y,d);
    // Inboard V. A matte surround and perforated core, then a projected
    // double splitter. The centre is intentionally dark and unbadged.
    const spine=series(N,u=>{
      const x=.318*u;
      return [[x,.306+.009*u*u,.004],[x*1.04,.275+.009*u*u,.012],
        [x*1.28,.144,.010],[x*1.34,.115,.016]];
    });
    B.rows(grille,spine.map(q=>[f(q[0]),f(q[1])]));
    B.rows(grille,spine.map(q=>[f(q[1]),f(q[2])]));
    B.rows(ink,spine.map(q=>[f(q[2]),f(q[3])]));
    const chin=series(N,u=>{
      const x=.447*u,peak=.074-.033*u*u;
      return [[x,.138,.009],[x,.124,peak-.007],[x,.118,peak],
        [x,.108,peak-.003],[x,.103,-.061]];
    });
    B.rows(grille,chin.map(([a,b,c,d,e])=>lite?[a,b,c,d,e].map(f):[b,c,d,e].map(f)));
    if(!lite){
      B.pipe(air,chin.map(r=>f(r[2])),.0025,4);
      // Round the shoulder of the central splitter and rake the intake
      // vanes back towards the grille. Leave the registration pad clear.
      const roll=chin.map(([a])=>f([a[0],a[1]-.004,a[2]+.014]));
      B.band(air,chin.map(([a])=>f(a)),roll);
      B.band(grille,roll,chin.map(([,b])=>f(b)));
      for(let j=0;j<5;j++){
        const y=.166+j*.026;
        const rail=series(6,u=>[lerp(.206,.369-.019*j,u),y,.014]);
        strip(trim,f,rail,rail.map(([x,y,d])=>[x,y-.009,d+.009]));
        strip(air,f,rail.map(([x,y,d])=>[x,y-.009,d+.009]),rail.map(([x,y,d])=>[x,y-.012,d+.009]));
      }
    }

    // Side radiator: top edge seats just under the horizontal white light.
    // Three depth breaks (polished surround, inner wall, radiator) let the
    // opening read from an oblique angle as well as head-on.
    const rim=[[.313,.312,.006],[.441,.332,.005],[.598,.348,.005],
      [.778,.363,.004],[.893,.222,-.056],[.784,.140,.005],
      [.594,.134,.023],[.493,.137,.033],[.363,.206,.030]];
    const lip=[[.332,.303,.017],[.449,.318,.013],[.599,.333,.012],
      [.763,.346,.011],[.858,.223,-.030],[.770,.151,.014],
      [.594,.149,.031],[.503,.150,.039],[.379,.217,.038]];
    const throat=[[.374,.286,.003],[.468,.302,.001],[.604,.312,-.002],
      [.742,.316,-.005],[.803,.228,-.012],[.757,.167,-.004],
      [.600,.166,.002],[.525,.166,.005],[.424,.233,.009]];
    const close=a=>a.concat([a[0]]);
    const outer=close(rim),bead=close(lip),inner=close(throat);
    if(lite)strip(trim,f,outer,inner);
    else{
      strip(trim,f,outer,bead);
      // The rolled edge catches the sky, leaving the core in shade.
      const rolled=bead.map(([x,y,d],i)=>[
        lerp(x,inner[i][0],.18),lerp(y,inner[i][1],.18),d+.002
      ]);
      strip(air,f,bead,rolled);
      strip(trim,f,rolled,inner);
    }
    // A continuous dark reveal backs the narrow gap between the lamp
    // and the vane at glancing angles. Its inside shoulder sits below the bonnet.
    strip(grille,f,rim.slice(0,4),[[.292,.331,-.011],[.415,.341,-.002],[.596,.353,-.001],[.774,.369,.001]]);
    const center=f([.603,.245,-.009]);
    for(let i=0;i<throat.length;i++)B.panel(grille,[center,f(inner[i]),f(inner[i+1])]);
    // Folded gloss-black blade under the Y junction. Its bottom tip points
    // inboard; the painted rail wraps behind it and into the wheel opening.
    strip(optic,f,[[.753,.347,.015],[.830,.231,.010],[.754,.139,.038]],
                  [[.783,.355,.003],[.896,.219,-.060],[.776,.142,.024]]);
    if(!lite){
      strip(air,f,[[.753,.347,.015],[.830,.231,.010],[.754,.139,.038]],
                  [[.751,.343,.012],[.824,.231,.011],[.752,.141,.034]]);
      // Stacked three-dimensional radiator fins and centre tie. Vary the
      // outer edge to stay inside the opening instead of clipping the trim.
      for(let j=0;j<10;j++){
        const v=j/9,y=.177+.0138*j,xR=.763+.022*Math.sin(v*Math.PI)-.032*v;
        const row=series(4,u=>[lerp(.564+.006*v,xR,u),y,.009-.013*u]);
        strip(air,f,row.map(([x,y,d])=>[x,y+.004,d]),row.map(([x,y,d])=>[x,y,d+.004]));
      }
      bar(ink,f,[.65,.166,.007],[.65,.314,.007],.005,5);
      const pod=[[.382,.302,.007],[.433,.304,.012],[.556,.306,.011],
                 [.528,.247,.026],[.464,.236,.040],[.400,.260,.024]];
      B.panel(grille,pod.map(f));
      const [x,y,z]=f([.447,.273,.032]);
      boss(grille,x,y,z+.003,.025,.019,.011,10);
      boss(optic,x,y,z-.007,.013,.010,.005,8);
    }
    // Finish the dividing vane with a bright lower section, as on the
    // reference. The dark top runs smoothly into the central intake.
    strip(grille,f,[[.287,.305,.017],[.335,.212,.045],[.431,.112,.050]],
                 [[.342,.310,.012],[.396,.215,.044],[.493,.136,.039]]);
    const shoe=[
      [[.391,.214,.047],[.391,.205,.054],[.346,.201,.055],[.338,.198,.021]],
      [[.489,.152,.043],[.487,.144,.056],[.447,.106,.063],[.429,.108,.015]],
      [[.526,.146,.035],[.528,.138,.060],[.498,.106,.065],[.494,.109,.004]],
      [[.618,.148,.024],[.628,.137,.058],[.622,.107,.062],[.619,.109,-.008]],
      [[.772,.148,.008],[.782,.138,.039],[.777,.109,.048],[.769,.110,-.023]],
      [[.882,.182,-.056],[.876,.152,-.009],[.858,.113,.014],[.848,.112,-.078]],
      [[.929,.189,-.048],[.933,.153,-.035],[.934,.119,-.022],[.903,.116,-.065]]
    ];
    // The return is modelled separately rather than making a large polygon
    // through the first kink. Every row includes the actual lower bevel.
    for(const [a,b] of [[0,1],[1,2],[2,3]])B.rows(a===2?trim:paint,shoe.map(q=>[f(q[a]),f(q[b])]));
    B.panel(paint,shoe[0].map(f));
    const corner=[[.765,.144,.011],[.894,.218,-.055],[.929,.189,-.048],[.882,.182,-.056]];
    B.panel(paint,corner.map(f));
    const seam=shoe[shoe.length-1].map(f);
    const turn=[seam,[[s*.929,.184,-2.040],[s*.938,.153,-2.040],[s*.938,.118,-2.040],[s*.893,.117,-2.040]]];
    for(const i of [0,1,2])B.rows(i<2?paint:trim,turn.map(r=>[r[i],r[i+1]]));
    B.panel(paint,turn[1]);
    if(!lite){
      B.pipe(air,shoe.slice(1).map(q=>f(q[2])).concat(turn.slice(1).map(r=>r[2])),.0025,4);
      bar(air,f,[.295,.297,.020],[.344,.214,.050],.0028);
    }

    // An open, recessed Z crease. The shared body loft also consumes
    // recess() below. Only the return at the rear catches the clear coat;
    // there is no raised yellow frame between the door and the opening.
    const flank=([z,y,d])=>{
      const cut=G.WBRevAero.recess(z,y);
      const datum=.910+.076*(z-.176)/.764;
      const stamped=revSideX ? revSideX(z,y)+cut : datum;
      const x=Math.max(stamped,datum+.004-.018*Math.max(0,Math.min(1,(y-.595)/.110)));
      return [s*(x+d),y,z];
    };
    const rimS=[[.176,.707,.006],[.322,.714,.007],[.396,.712,.007],
      [.687,.431,.008],[.637,.384,.007],[.549,.338,.006],[.483,.360,.005],[.430,.402,.005]];
    const edgeS=[[.182,.703,.008],[.322,.710,.010],[.391,.706,.014],
      [.679,.430,.014],[.632,.388,.010],[.550,.345,.008],[.487,.365,.008],[.434,.405,.008]];
    const innerS=[[.215,.687,.005],[.317,.695,.004],[.380,.691,.000],
      [.653,.430,.004],[.612,.401,.004],[.551,.368,.005],[.503,.382,.002],[.450,.417,.003]];
    if(lite)strip(grille,flank,close(rimS),close(innerS));
    else{
      strip(ink,flank,close(rimS),close(edgeS));
      strip(grille,flank,close(edgeS),close(innerS));
    }
    // Radial stations on the depressed skin, with a real 15 mm throat.
    const hub=[.431,.555,lite?.009:-.007];
    const stem=p=>[lerp(hub[0],p[0],.67),lerp(hub[1],p[1],.67),lite?.007:.002];
    const midS=innerS.map(stem);
    if(!lite)strip(grille,flank,close(midS),close(innerS));
    const coreS=close(lite?innerS:midS);
    for(let k=0;k<coreS.length-1;k++)B.panel(grille,[flank(hub),flank(coreS[k]),flank(coreS[k+1])]);
    // Side glass and shoulder are separated by a slim taper rather than
    // a free-standing wing. Fold the end back behind the outer skin.
    const up=[[.176,.707,.008],[.324,.744,.007],[.493,.786,.008],[.633,.821,.007],[.877,.882,.006],[.921,.892,.002]];
    const lo=[[.176,.701,.009],[.339,.709,.010],[.480,.741,.010],[.640,.788,.009],[.878,.868,.007],[.921,.887,.003]];
    strip(grille,flank,up,lo);
    strip(grille,flank,[[.241,.707,.009],[.337,.709,.010],[.396,.706,.014]],
                       [[.243,.716,.010],[.337,.723,.012],[.396,.733,.014]]);
    strip(ink,flank,up,up.map(([z,y])=>[z,y+.002,-.007]));
    strip(trim,flank,lo,lo.map(([z,y])=>[z,y-.002,-.004]));
    // Chamfer the rear edge and let the painted return disappear directly
    // into the rocker. The terminating flange tapers to less than 1 cm.
    const bevel=[[.414,.718,.017],[.699,.456,.020],[.710,.432,.019],[.649,.375,.014],[.559,.327,.012],[.487,.352,.008]];
    strip(paint,flank,[edgeS[2],[.650,.459,.014],...edgeS.slice(3,7)],bevel);
    strip(paint,flank,bevel,[[.509,.753,-.006],[.783,.463,-.005],[.840,.410,-.004],[.768,.345,-.005],[.548,.222,-.005],[.411,.231,-.008]]);
    if(!lite){
      strip(air,flank,[[.212,.682,.005],[.328,.687,.004],[.385,.683,.003]],
                       [[.219,.678,.000],[.335,.684,-.006],[.391,.678,-.007]]);
      strip(air,flank,[[.439,.404,.010],[.558,.416,.010],[.659,.433,.010]],
                        [[.446,.399,.004],[.561,.408,.004],[.651,.427,.004]]);
    }
  }
  // Four recessed fixings and twin lower tabs, no real registration text.
  if(!lite){
    B.box(ink,0,.219,-2.414,.404,.115,.025);
    B.box(grille,0,.217,-2.428,.390,.101,.006);
    for(const s of both)for(const h of [.181,.253]){
      boss(satin,s*.164,h,-2.431,.0036,.0036,.0022,6);
    }
  }
};
// Shared side-pocket displacement for the body loft, seam and intake.
// C1 falloff right around the aperture keeps clearcoat highlights smooth.
G.WBRevAero.recess=function(z,y){
  if(z<.10||z>.760||y<.270||y>.780)return 0;
  const left=z-.176-(.707-y)*.83, right=.394+(.710-y)*.98-z;
  const bottom=y-.340-Math.abs(z-.548)*.61,top=.708+.034*(z-.176)-y;
  const k=Math.max(0,Math.min(1,(Math.min(left,right,top,bottom)+.023)/.089));
  return .024*k*k*(3-2*k);
};
})(window);
