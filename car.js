/* MISTBAY TOURING • TIDERAY R6 / LEVIN E3 / SWIFT S
 * Original parametric bodywork. Metres, +Y up, -Z forward. Three r149.
 * Static surfaces are stitched per finish, not per piece. No network or imports.
 */
(function(G){
'use strict';
const T=G.THREE, PI=Math.PI, TAU=2*PI, {sin,cos,sqrt,abs,min,max}=Math;
const clamp=(a,l=0,h=1)=>min(h,max(l,a)), lerp=(a,b,t)=>a+(b-a)*t;
const sm=(a,b,x)=>{let u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const V=(a)=>new T.Vector3(...a), lerp3=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i/(n-1),i));
const range=n=>Array.from({length:n},(_,i)=>i);
function spline(k,x){
  const n=k.length-1;
  if(x<=k[0][0])return k[0][1];
  if(x>=k[n][0])return k[n][1];
  let i=0;while(i<n-1 && x>k[i+1][0])++i;
  const a=k[max(i-1,0)],b=k[i],c=k[i+1],d=k[min(n,i+2)],l=c[0]-b[0],u=(x-b[0])/l;
  return lerp(b[1],c[1],u*u*(3-2*u))+u*(1-u)*l*((1-u)*(c[1]-a[1])/(c[0]-a[0])-u*(d[1]-b[1])/(d[0]-b[0]));
}
function add(parent,obj,name){parent.add(obj);if(name)obj.name=name;return obj}
function group(parent,name){return add(parent,new T.Group(),name)}
function finish(color,metalness,roughness,other){
  return new T.MeshStandardMaterial(Object.assign({color,metalness,roughness,side:T.DoubleSide},other));
}
// A tiny merge builder. Vertices within a patch share normals; panel edges retain creases.
class Batch{
  constructor(parent){this.parent=parent;this.sets=new Map()}
  buf(m){let b=this.sets.get(m); if(!b){b={p:[],i:[]};this.sets.set(m,b)}return b}
  grid(m,w,h,fn){
    const b=this.buf(m),at=b.p.length/3;
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      b.p.push(...fn(i/w,j/h,i,j));
      if(i&&j){const k=at+j*(w+1)+i;b.i.push(k-w-2,k-w-1,k,k-w-2,k,k-1)}
    }
  }
  rows(m,a){this.grid(m,a[0].length-1,a.length-1,(_,__,i,j)=>a[j][i])}
  band(m,a,b){this.rows(m,[a,b])}
  panel(m,p){const b=this.buf(m),k=b.p.length/3;b.p.push(...p.flat());for(let i=2;i<p.length;i++)b.i.push(k,k+i-1,k+i)}
  box(m,x,y,z,w,h,d){
    const p=range(8).map(i=>[x+(i&1?.5:-.5)*w,y+(i&2?.5:-.5)*h,z+(i&4?.5:-.5)*d]);
    for(const a of [[0,2,3,1],[4,5,7,6],[4,6,2,0],[1,3,7,5],[4,0,1,5],[2,6,7,3]])this.panel(m,a.map(i=>p[i]));
  }
  // Curved edge beading with parallel-transported frames.
  pipe(m,p,r,sides=5){
    let right; const rings=[];
    for(let i=0;i<p.length;i++){
      const t=V(p[min(i+1,p.length-1)]).sub(V(p[max(i-1,0)])).normalize();
      if(!right)right=abs(t.y)>.92?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
      right.addScaledVector(t,-right.dot(t)).normalize();
      const up=t.clone().cross(right),o=V(p[i]),s=typeof r==='number'?r:r(i/(p.length-1));
      rings.push(series(sides+1,u=>o.clone().addScaledVector(right,s*cos(TAU*u)).addScaledVector(up,s*sin(TAU*u)).toArray()));
    }
    this.rows(m,rings)
  }
  orb(m,x,y,z,w,h,d,n=16){
    this.grid(m,n,Math.ceil(n*.5),(u,v)=>[x+w*sin(PI*v)*cos(TAU*u),y+h*cos(PI*v),z+d*sin(PI*v)*sin(TAU*u)])
  }
  flush(cast=true,recv=true){
    const objects=new Map();
    this.sets.forEach(({p,i},m)=>{
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);
      g.computeVertexNormals();g.computeBoundingSphere();
      const o=add(this.parent,new T.Mesh(g,m),m.name);o.castShadow=cast&&!m.isMeshBasicMaterial;o.receiveShadow=recv&&!m.isMeshBasicMaterial;objects.set(m,o)
    });this.sets.clear();return objects
  }
}
function makeCanvas(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a}
function tex(c){const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t}
function plane(parent,material,w,h,x,y,z,rx=0,ry=0){
  const q=add(parent,new T.Mesh(new T.PlaneGeometry(w,h),material),material.name);
  q.position.set(x,y,z);q.rotation.set(rx,ry,0,'YXZ');return q
}
let aoTex;
function shadow(root){
  if(!aoTex){
    const c=makeCanvas(128,256),cx=c.getContext('2d'),img=cx.createImageData(c.width,c.height);
    for(let j=0;j<256;j++)for(let i=0;i<128;i++){
      const x=abs((i+.5)/64-1)*1.27,z=abs((j+.5)/128-1)*2.55;
      let u=Math.pow(Math.pow(x/.98,4)+Math.pow(z/2.22,6),.23),a=.94*(1-sm(.721,1.24,u));
      const f=(x-.84)**2/.044+(z-1.35)**2/.09;a+=.42*Math.exp(-f);
      img.data[4*(128*j+i)+3]=Math.round(clamp(a)*252);
    }cx.putImageData(img,0,0);aoTex=tex(c)
  }
  const m=new T.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  const obj=plane(root,m,2.54,5.10,0,.028,0,-PI/2);obj.renderOrder=-2;return obj
}
// Moulded sidewall artwork is generated once. UV in the spinning wheel's
// own YZ plane keeps the lettering attached while the brake caliper stays put.
let mould;
function tyreMould(){
  if(mould)return mould;
  const c=makeCanvas(1024,1024),g=c.getContext('2d');
  g.fillStyle='#727272';g.fillRect(0,0,1024,1024);g.translate(512,512);
  for(const [r,w,color] of [[468,3,'#525252'],[464,2,'#bcbcbc'],[398,2,'#b0b0b0'],[392,4,'#555'],[427,1,'#747474']]){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
  }
  for(let i=0;i<196;i++){
    g.save();g.rotate(i*TAU/196);g.fillStyle=i%7?'#888':'#b4b4b4';g.fillRect(-1,-465,2,i%7?8:17);g.restore();
  }
  const label=(text,center,size,space)=>{
    g.save();g.rotate(center-(text.length-1)*space*.5);
    g.textAlign='center';g.font='italic 900 '+size+'px Arial';
    for(const ch of text){g.fillStyle='#373737';g.fillText(ch,2,-412);g.fillStyle='#ededed';g.fillText(ch,0,-415);g.rotate(space)}
    g.restore();
  };
  label('MISTBAY',0,40,.089);label('R   //   TOUR',PI,32,.069);
  label('RADIAL',PI*.5,21,.052);label('ZR  20',-PI*.5,21,.041);
  for(let h=0;h<4;h++)for(let j=0;j<17;j++){
    g.save();g.rotate(h*PI/2+.57+j*.028);g.transform(1,0,-.25,1,-104,0);
    g.fillStyle='#a0a0a0';g.fillRect(-2,-447,4,31);g.restore();
  }
  mould=new T.CanvasTexture(c);mould.anisotropy=4;return mould;
}
const axle=1.35,R=.349;
function create({color,lite=false,model='r6'}={}){
  const spec=G.WBCoach?.[model],base=spec?.base||model,open=!!spec?.open;
  const ev=base==='ev',rs=base==='rs',special=ev||rs;
  if(color==null)color=spec?.color??(ev?0xf6bb16:rs?0x16ac98:0xd93b23);
  const sx=spec?.sx??(ev?1.016:rs?.948:1),sy=spec?.sy??(ev?1.09:rs?.955:1),
    sz=spec?.sz??(ev?1.111:rs?.898:1),wscl=spec?.wscl??(ev?1.066:rs?.94:1);
  const root=new T.Group();root.name=(spec?.name||(ev?'LEVIN E3':rs?'SWIFT S':'TIDERAY R6'))+(lite?' • club':' • works');
  const shell=group(root,'monocoque'),B=new Batch(shell),both=[-1,1];
  shell.scale.set(sx,sy,sz);
  // Two-coat lacquer: broad metallic base, a tighter clear varnish, and a dark rocker.
  // The showroom and moving cubemaps continue binding to the original named finishes.
  const paint=lite?finish(color,.52,.204,{envMapIntensity:1.1}):
    new T.MeshPhysicalMaterial({color,metalness:.63,roughness:.258,clearcoat:.88,
      clearcoatRoughness:.092,envMapIntensity:1.18,side:T.DoubleSide});
  // The specular reflection survives under low-angle grazing light. Keeping the
  // base attenuated near the sills provides body depth without an extra decal.
  if(!lite){
    // One program for all six palettes. The basecoat changes with angle,
    // while the untinted dielectric clear coat continues reflecting the probe.
    const recipe={gt9:[.33,.98,.077],c2:[.29,.72,.044],t4:[.27,.62,.068],
                  rs:[.26,.85,.034],r6:[.29,.77,.036],ev:[.24,.64,.047]}[model]||[.24,.70,.042];
    paint.customProgramCacheKey=()=> 'wb-lacquer-local-01';
    paint.onBeforeCompile=sh=>{
      sh.uniforms.wbFinish={value:new T.Vector3(...recipe)};
      // Mirrored panels can face opposite ways before the fragment-stage
      // DoubleSide correction. A negative receiver offset puts the body
      // *inside* its own shadow. Bias into the lit hemisphere on either half.
      const shadow=T.ShaderChunk.shadowmap_vertex.replace(
        'shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias',
        `shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias *
         (dot(shadowWorldNormal,vec3(directionalShadowMatrix[ i ][0].z,
            directionalShadowMatrix[ i ][1].z,directionalShadowMatrix[ i ][2].z))>0.?-1.:1.)`);
      sh.vertexShader=sh.vertexShader.replace('#include <shadowmap_vertex>',shadow);
      sh.vertexShader='varying vec3 vPress;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPress = position;');
      sh.fragmentShader='uniform vec3 wbFinish; varying vec3 vPress;\n'+sh.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float wbFace=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
        float wbFlop=(1.-wbFace)*(1.-wbFace);
        float wbDepth=smoothstep(.08,.665,vPress.y);
        vec3 wbTint=mix(vec3(1.),vec3(.75,.96,1.44),wbFinish.z*(1.-wbFace));
        diffuseColor.rgb*=wbTint*mix(.42,1.,wbDepth)*(1.-wbFinish.x*wbFlop);
        // Local pigment, not screen grain. Suppress past ~one flake per
        // pixel, especially on a grazing panel, to avoid crawling in motion.
        vec3 wbDx=fwidth(vPress);
        float wbMask=(1.-smoothstep(.00048,.00173,length(wbDx)))*wbFinish.y;
        if(wbMask>.001){
          vec3 wbCell=fract(floor(vPress*812.)*vec3(.1031,.103,.0973));
          wbCell+=dot(wbCell,wbCell.yxz+33.33);
          float wbMica=fract((wbCell.x+wbCell.y)*wbCell.z)-.50;
          diffuseColor.rgb*=1.+wbMask*wbMica*.053;
          roughnessFactor+=wbMask*wbMica*.031;
        }
        roughnessFactor+=.036*(1.-wbDepth)-.012*wbFace;
      `);
    };
  }
  const trim=finish(0x10141b,.22,.48);
  const ink=finish(0x07090c,.05,.79);
  const satin=finish(0x444b53,.68,.29);
  const bright=finish(0xd3dae1,.78,.25);
  const glass=lite?finish(0x0b1a25,.37,.106,{envMapIntensity:.82}):
    finish(0x0b202b,.26,.073,{envMapIntensity:.95,transparent:true,opacity:.324,depthWrite:false});
  if(!lite){
    // Tint the rear quarter independently while preserving sight of the driver.
    glass.forceSinglePass=true;
    glass.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec3 vPane;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPane = position;');
      sh.fragmentShader='varying vec3 vPane;\n'+sh.fragmentShader.replace('#include <output_fragment>',
        'float edgeGlass = pow(1.0-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);\n'+
        'diffuseColor.a = min(.95, opacity+.32*smoothstep(.52,1.25,vPane.z)+.53*edgeGlass);\n'+
        'outgoingLight += totalSpecular*.32;\n#include <output_fragment>');
    };
  }
  const optic=finish(0x151c26,.5,.155);
  const ruby=finish(0x59060a,.28,.21,{emissive:0x410205});
  const drl=new T.MeshBasicMaterial({color:0xdbf7ff,side:T.DoubleSide,toneMapped:false});
  const tail=new T.MeshBasicMaterial({color:0xe2171a,side:T.DoubleSide,toneMapped:false});
  const hi=new T.MeshBasicMaterial({color:0xff936c,side:T.DoubleSide,toneMapped:false});
  const reverseLight=lite?drl:new T.MeshBasicMaterial({color:0xedfcff,side:T.DoubleSide,toneMapped:false});
  if(!lite)reverseLight.name='reverse';
  const tyre=finish(0x181b20,.012,.77,{envMapIntensity:.44});
  const alloys=finish(spec?.alloys??(ev?0x555e6c:rs?0xc89963:0x8994a4),.86,.224);
  const rotor=finish(0x3e454a,.72,.401,{envMapIntensity:.72});
  if(!lite){
    tyre.onBeforeCompile=sh=>{
      sh.uniforms.uMould={value:tyreMould()};
      sh.vertexShader='varying vec3 vTyre;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTyre=position;');
      sh.fragmentShader='uniform sampler2D uMould; varying vec3 vTyre;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float radiusTyre=length(vTyre.yz);
        vec2 uvTyre=.5+vec2(-sign(vTyre.x)*vTyre.z,vTyre.y)/.698;
        float sideRubber=texture2D(uMould,uvTyre).r;
        float tread=smoothstep(.319,.343,radiusTyre);
        float offset=abs(vTyre.x);
        float phase=64./6.2831853*atan(vTyre.z,vTyre.y)+offset*(4.65+46.*offset);
        float aa=clamp(fwidth(phase),.009,.64);
        float slot=abs(fract(phase+.5)-.5);
        float shoulder=smoothstep(.019,.095,offset);
        float notch=1.-smoothstep(.052-.46*aa,.070+.54*aa,slot);
        notch=mix(notch,.12,smoothstep(.19,.51,aa));
        float rubber=mix(.86,1.04,shoulder)-notch*(.266+.228*shoulder);
        float groove=1.-smoothstep(.343,.3489,radiusTyre);
        float wall=mix(.58,1.25,smoothstep(.09,.884,sideRubber));
        diffuseColor.rgb*=mix(wall,1.02*rubber,tread);
        roughnessFactor=mix(.69-.087*(sideRubber-.42),.636+.126*notch,tread);
      `).replace('#include <output_fragment>',`
        // Deep channels catch less indirect light than the contact ribs.
        outgoingLight*=mix(.776+.492*sideRubber,rubber*(1.-.42*groove),tread);
        #include <output_fragment>`);
    };
    rotor.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec2 vDisc;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDisc=position.yz;');
      sh.fragmentShader='varying vec2 vDisc;\n'+sh.fragmentShader.replace('#include <output_fragment>',
        'float rr=length(vDisc); float dx=fwidth(rr); outgoingLight*=.75+.08*sin(rr*600.)*(1.-smoothstep(.0022,.0051,dx))+.08*sin(rr*1700.)*(1.-smoothstep(.0008,.00183,dx))+.22*smoothstep(.09,.11,rr);\n#include <output_fragment>');
    };
  }
  const caliper=finish(spec?.caliper??(ev?0xffbb22:rs?0xe22e1b:0xdc351c),.31,.34);
  for(const [k,m] of Object.entries({paint,trim,ink,satin,bright,glass,optic,ruby,drl,tail,hi,tyre,alloys,rotor,caliper}))m.name=k;
  const grille=finish(0x06090d,.52,.88,{envMapIntensity:.06});grille.name='inlet';
  const air=finish(0x20262b,.52,.44,{envMapIntensity:.29});air.name='vanes';
  const cabinSkin=lite?paint:trim.clone();if(!lite)cabinSkin.name='opaque cabin insert';
  shadow(root).scale.set(sx,sz,1);
  const cockpit={x:ev?-.36:rs?-.34:-.345,y:ev?1.112:rs?1.072:1.106,z:ev?.123:rs?.099:.16};
  const widths=ev?[[-2.27,.842],[-2.04,.898],[-1.46,.963],[-1.07,.945],[-.35,.937],[.44,.946],[1.05,.97],[1.44,.979],[1.89,.957],[2.27,.873]]:rs?[[-2.27,.842],[-2.08,.907],[-1.43,.966],[-1.05,.946],[-.33,.854],[.25,.856],[.804,.941],[1.37,.997],[1.89,.975],[2.27,.873]]:[[-2.27,.842],[-2.04,.923],[-1.49,.967],[-1.18,.952],[-.68,.923],[.15,.924],[.83,.953],[1.36,.984],[1.78,.974],[2.1,.936],[2.27,.873]];
  const crown=ev?[[-2.27,.524],[-2.10,.583],[-1.66,.687],[-1.12,.753],[-.6,.783],[.86,.81],[1.36,.804],[1.899,.835],[2.27,.844]]:rs?[[-2.27,.535],[-2.10,.555],[-1.62,.629],[-1.16,.702],[-.79,.763],[-.33,.765],[.81,.774],[1.23,.79],[1.623,.828],[2.27,.842]]:[[-2.27,.60],[-2.07,.654],[-1.76,.712],[-1.17,.757],[-.80,.77],[-.34,.777],[.72,.793],[1.36,.821],[1.83,.858],[2.205,.88],[2.27,.868]];
  const ridge=ev?[[-2.27,.577],[-2.035,.665],[-1.76,.785],[-1.365,.834],[-.92,.821],[-.26,.798],[.57,.826],[1.38,.886],[1.79,.88],[2.27,.836]]:rs?[[-2.27,.568],[-2.034,.732],[-1.61,.863],[-1.32,.88],[-1.05,.838],[-.59,.754],[-.045,.732],[.53,.788],[1.28,.927],[1.56,.917],[1.84,.872],[2.27,.826]]:[[-2.27,.576],[-2.12,.682],[-1.74,.785],[-1.39,.844],[-1.10,.824],[-.58,.769],[-.21,.764],[.40,.797],[.87,.873],[1.34,.921],[1.71,.911],[2.17,.864],[2.27,.837]];
  const roofline=ev?[[-1.255,.703],[-1.06,.826],[-.62,1.118],[-.29,1.252],[.02,1.293],[.449,1.307],[.83,1.274],[1.118,1.203],[1.5,1.039],[1.899,.856],[2.016,.82]]:rs?[[-1.245,.667],[-1.02,.779],[-.689,1.021],[-.324,1.17],[-.045,1.221],[.35,1.226],[.567,1.189],[.923,1.04],[1.333,.891],[1.57,.814],[1.66,.80]]:[[-1.091,.716],[-.935,.80],[-.559,1.062],[-.285,1.223],[-.145,1.269],[.183,1.302],[.514,1.306],[.705,1.283],[.96,1.225],[1.35,1.063],[1.835,.867],[1.925,.848]];
  const roofwidth=ev?[[-1.25,.791],[-.782,.737],[-.34,.667],[.24,.654],[.86,.655],[1.35,.624],[1.99,.55]]:rs?[[-1.24,.758],[-.784,.659],[-.234,.59],[.219,.581],[.889,.608],[1.537,.535]]:[[-1.091,.76],[-.778,.732],[-.362,.65],[-.118,.607],[.20,.606],[.697,.619],[1.02,.632],[1.391,.652],[1.925,.615]];
  spec?.profile?.({widths,crown,ridge,roofline,roofwidth});
  // Two independent fender lofts. The grand tourer has long forward shoulders;
  // the four-door is quieter and the short-wheelbase coupe swells at the rear.
  const bell=(x,k,w)=>Math.exp(-(((x-k)/w)**2));
  const width=z=>spline(widths,z)+(1-sm(1.86,2.26,abs(z)))*(
    (ev?.016:rs?.013:.026)*bell(z,-1.42,.43)+(ev?.017:rs?.033:.025)*bell(z,1.32,.46)
    -(ev?.001:rs?.006:.018)*bell(z,.14,.56));
  const top=z=>spline(crown,z)-(ev?.014:rs?.021:.019)*bell(z,-1.678,.421);
  const peak=z=>spline(ridge,z)+(ev?.025:rs?.018:.052)*bell(z,-1.32,.438)
    +(ev?.018:rs?.044:.035)*bell(z,1.41,.49);
  const warp=(z,t)=>z+.183*t*t*sm(-1.81,-2.27,z)-.129*t*t*sm(1.78,2.27,z);
  const topN=lite?[0,.28,.47,.61,.72,.82,.91,.97,1]:[0,.084,.17,.259,.328,.396,.449,.486,.528,.587,.637,.681,.738,.786,.819,.837,.874,.91,.937,.96,.978,.991,.997,1];
  // Local stamping only for R6/E3/S. Special coachwork keeps its own nose.
  const crownY=!spec&&G.WBOriginalCoach?.[model]?.crownY;
  const bonnet=(s,z,u,b=0)=>{
    const y0=top(z),y1=peak(z),f=sm(-.62,-1.26,z)*sm(-2.27,-2.0,z);
    const curve=(1-sqrt(max(0,1-clamp((u-.811)/.189)**2)));
    const outer=(.081+.019*bell(z,1.31,.65))*curve;
    const bonnetFold=(ev?.021:rs?.012:.024)*sm(.025,.43,u)*(1-sm(.57,.802,u));
    const dy=lerp(y0,y1,sm(.351,.822,u))-outer-bonnetFold-.003*u*u;
    const power=(1-sm(.34,.53,u))*(ev?-.009:rs?-.014:.018)*f-.006*bell(u,.52,.075)*f;
    const surface=crownY&&z<-.79?crownY(z,u,dy+power,outer,spline):dy+power;
    return [s*width(z)*u,surface+b,warp(z,u)]
  };
  const floorZ=z=>.139+.018*sm(1.72,2.27,abs(z));
  const archZ=z=>{
    const d=abs(abs(z)-axle);
    if(d>=.41)return floorZ(z);
    if(d>.39)return lerp(.335,floorZ(z),(d-.39)/.02);
    return .335+sqrt(max(0,.39*.39-d*d))*(ev?1.009:rs?1.025:1.07)
  };
  const side=(s,z,t,b=0)=>{
    const upper=bonnet(1,z,1)[1],a=archZ(z),y=lerp(upper,a,t);
    const jaw=sm(.32,.13,y)*(1-sm(.23,.54,a)),scoop=sm(-1,-.45,z)*sm(1,.66,z);
    const d=sm(.57,.35,y);
    const flare=sm(.035,.25,upper-a),arc=sm(.21,.01,abs(abs(z)-axle)-.31);
    const rush=bell(y,.47+.043*z,.131),lip=bell(t,.18,.112);
    const basin=(ev?.019:rs?.041:.052)*scoop*rush;
    let line=.018*lip-.006*bell(t,.38,.10)+.009*sin(PI*t),blend=sm(0,.088,t)*flare;
    if(model==='gt9'&&z<-.94){
      // A wheel cutout should not squeeze the shoulder line into the
      // remaining metal. Use the uncut panel height as a stable datum.
      const r=clamp((upper-y)/max(.01,upper-floorZ(z))),w=sm(-.94,-1.167,z);
      line=lerp(line,.018*bell(r,.18,.112)-.006*bell(r,.38,.1)+.009*sin(PI*r),w);
      blend=lerp(blend,sm(0,.088,r),w);
    }
    const relief=(line-.052*jaw-basin+.011*d*(1-sm(.5,.28,y)))*blend;
    const fender=.010*arc*sm(.86,.99,t)*sm(.060,.141,upper-a);
    return [s*(width(z)+relief+fender+b),y,warp(z,1)]
  };
  const steps=both.flatMap(s=>series(lite?13:34,t=>s*(axle+.39*cos(PI*t))).concat([s*(axle+.41),s*(axle-.41)]));
  let zz=[...new Set(series(lite?38:92,t=>lerp(-2.27,2.27,t)).concat(steps,[-.79,1.27]).map(z=>+z.toFixed(6)))].sort((a,b)=>a-b);
  const lns=lite?[0,.19,.39,.59,.82,1]:[0,.045,.079,.114,.169,.212,.261,.318,.381,.477,.571,.677,.78,.87,.936,.97,1];
  const qs=topN.slice(1).reverse().map(v=>-v).concat(topN);
  const deck=z=>qs.map(t=>bonnet(t<0?-1:1,z,abs(t)));
  const join=spec?.nose?zz.find(z=>z>=-1.834):-2.27;
  if(spec?.nose)spec.nose({B,paint,lite,topN,lns,bonnet,side,end,lerp,lerp3,sm,join});
  const bodyZ=zz.filter(z=>z>=join),skinRanges=[];
  if(spec?.comb)skinRanges.push([0,B.buf(paint).i.length]);
  const addSkin=rows=>{
    if(!spec?.comb)return B.rows(paint,rows);
    const begin=B.buf(paint).i.length;
    B.rows(paint,rows);skinRanges.push([begin,B.buf(paint).i.length]);
  };
  if(!spec?.fullShell){
  addSkin(bodyZ.filter(z=>z<=-.79).map(deck));
  const cabinZ=zz.filter(z=>z>=-.79&&z<=1.27);
  B.rows(cabinSkin,cabinZ.map(deck));
  if(!lite)for(const s of both){
    const sillU=topN.filter(t=>t>=.837);
    B.rows(paint,cabinZ.map(z=>sillU.map(u=>bonnet(s,z,u))));
  }
  B.rows(paint,zz.filter(z=>z>=1.27).map(deck));
  for(const s of both){
    addSkin(bodyZ.map(z=>lns.map(t=>side(s,z,t))));
    // Inner returned flanges and a real open arch over each wheel.
    for(const e of both){
      const arch=zz.filter(z=>abs(z-e*axle)<.41001);
      const rim=arch.map(z=>side(s,z,1));
      B.band(trim,rim,rim.map(([x,y,z])=>[x-s*.095,y+.006,z]));
      B.band(ink,rim.map(([x,y,z])=>[x-s*.09,y,z]),rim.map(([x,y,z])=>[s*.643,y,z]));
      if(special){
        // Inside of the tub remains dark even with a shallow-angle sky probe.
        const tub=series(lite?15:26,t=>[s*.685,.332+.383*sin(t*PI),e*axle+.387*cos(t*PI)]);
        B.panel(grille,tub);B.band(grille,tub,tub.map(([x,y,z])=>[s*.893,y,z]))
      }
      B.panel(ink,rim.map(([x,y,z])=>[s*.64,y,z]));
      // Rolled wheel lip: inboard rubber liner, paint return and crowned edge.
      B.pipe(trim,rim.map(([x,y,z])=>[x-s*.010,y+.004,z]),lite?.008:.012,lite?3:6);
      if(!lite){
        addSkin(rim.map(([x,y,z])=>{
          const A=Math.atan2(max(0,y-.335),z-e*axle);
          const bead=(r,w)=>[x+s*w,y+sin(A)*r,z+cos(A)*r];
          return [bead(.001,-.010),bead(.003,.002),bead(.01,.006),bead(.019,.003),bead(.029,-.007)]
        }));
      }
    }
    const rock=series(lite?7:18,t=>lerp(-.94,.94,t));
    const shoe=(z,i)=>[s*(width(z)+[-.051,.008,.024,.024,-.061][i]),[.208+.11*sm(.31,.99,z),.177+.059*sm(.49,.97,z),.158,.105,.117][i],z];
    if(lite)B.rows(paint,rock.map(z=>[shoe(z,0),shoe(z,1),shoe(z,2)]));
    B.rows(trim,rock.map(z=>[shoe(z,2),shoe(z,3),shoe(z,4)]));
    if(!lite)B.rows(ink,rock.map(z=>[shoe(z,0),shoe(z,4)]));
    for(const q of [-.94,.94]){
      B.panel(paint,[shoe(q,0),shoe(q,1),shoe(q,2),shoe(q,4)]);
      B.panel(trim,[shoe(q,2),shoe(q,3),shoe(q,4)])
    }
    if(!lite){
      B.pipe(satin,rock.map(z=>shoe(z,3)),.005);
      const chine=series(33,t=>t);
      if(model==='gt9'){
        B.rows(optic,chine.map(t=>{
          const z=lerp(-.911,.912,t),u=.845-.071*sm(.26,.92,z), y=.155+.049*sm(.24,.93,z);
          return [side(s,z,u,.004),[s*(width(z)-.003),y+.027,z],[s*(width(z)+.009),y+.001,z]]
        }));
      }else B.rows(optic,chine.map(t=>{
        const z=lerp(-.925,.927,t),u=.898-.049*sm(.69,.99,t);
        const a=shoe(z,1),b=shoe(z,2);
        return [side(s,z,u-.038,.005),side(s,z,u,.012),[a[0]+s*.013,a[1],a[2]],[b[0]+s*.002,b[1],b[2]]];
      }));
      if(model!=='gt9')B.pipe(bright,chine.map(t=>side(s,lerp(-.919,.92,t),.858-.048*sm(.69,.99,t),.007)),.0027,4);
    }
  }
  B.box(ink,0,.178,0,1.42,.10,4.18);
  }
  // Sweep the corners round to the front and rear valances.
  function end(e,x,y,raise=0){
    const f=e<0,flat=f?.183:.129,w=f?.842:.873;
    return [x,y,e*(2.27-flat*(x/w)**2+raise)]
  }
  for(const e of both){
    if(spec?.fullShell||(e<0&&spec?.nose))continue;
    const z=e*2.27,w=width(z);
    for(const s of both){
      const edge=topN.map(t=>bonnet(s,z,t));
      B.rows(paint,lns.map(t=>edge.map(([x,y],i)=>{
        const q=topN[i],p=side(s,z,t);
        // Ease the middle of the valance, but stitch its outer boundary to
        // the flank at the exact station rather than half a row higher.
        const a=sm(0,.24,t);
        const v=lerp(y,p[1],a)+(crownY&&e<0?(p[1]-edge[edge.length-1][1])*(1-a)*q**2:0);
        const q1=end(e,q*p[0],v,(e<0?.014:.022)*sin(PI*t)*(1-q*q)-(.018*(1-sm(.173,.29,v))));
        const ee=end(e,p[0],v,-.018*(1-sm(.173,.29,v)));
        q1[2]+=(p[2]-ee[2])*q**6;
        if(crownY&&e<0)q1[2]-=(ev?.010:rs?.006:.009)*sm(0,.14,t)*sm(.49,.14,t)*(1-q**4);
        return q1
      })));
      // Lower chin and flared tip wrap around the side into an aero shoe.
      const a=series(lite?12:25,t=>{
        const x=s*t*(w-.014),k=sm(.39,.84,abs(x)),d=.031+.016*k;
        return [end(e,x*.944,.189+.026*k,-.007),end(e,x*.985,.161+.017*k,d),
          end(e,x,.149+.008*k,d+.008),end(e,x,.137,d+.013),end(e,x,.105,d+.009),end(e,x*.971,.103,-.087)]
      });
      for(const u of [.11,.29,.49,.70,.85,1]){
        const q=e*lerp(2.267,1.765,u),x=side(s,q,1)[0];
        a.push([[x-s*.017,.205,warp(q,1)],[x+s*.012,.178,warp(q,1)],[x+s*.029,.152,warp(q,1)],
                [x+s*.033,.134,warp(q,1)],[x+s*.036,.106,warp(q,1)],[x-s*.065,.114,warp(q,1)]])
      }
      B.rows(paint,a.map(v=>v.slice(0,3)));
      B.rows(trim,a.map(v=>v.slice(2)));
      B.panel(trim,a[a.length-1]);B.pipe(air,a.map(v=>v[3]),.005,lite?4:6);
    }
  }
  // Full wrap windscreen, fastback rear glass, curved cant rails and rear sail panels.

  const rh=z=>spline(roofline,z),rw=z=>spline(roofwidth,z);
  const cap=(z,t,b=0)=>[rw(z)*t,rh(z)-(.036+.021*sm(.7,1.3,z))*t*t+b,z+.071*t*t*(sm(-.17,-.7,z)-sm(.68,1.43,z))];
  const rail=(s,z,t,b=0)=>{
    const p=cap(z,s),q=bonnet(s,z,.924);
    const pos=lerp3(p,q,t);
    pos[0]+=s*(.012*sin(PI*t)+b);
    return pos
  };
  function arc(m,a,b){B.grid(m,lite?10:22,lite?8:15,(u,v)=>cap(lerp(a,b,v),2*u-1))}
  const screenStart=spec?.screenStart??(ev?-1.255:rs?-1.245:-1.091),
    screenEnd=spec?.screenEnd??(ev?2.016:rs?1.66:1.925),roofEnd=spec?.roofEnd??(ev?.939:rs?.461:.763);
  if(!spec?.fullShell){
  arc(glass,screenStart,-.234);
  if(!open){arc(ev?optic:paint,-.234,roofEnd);arc(glass,roofEnd,screenEnd)}
  for(const z of open?[-.234]:[-.234,roofEnd])B.pipe(trim,series(lite?11:23,t=>cap(z,t*2-1,.001)),.009,5);
  if(!lite){
    // Edge frits and a pair of articulated wipers at the foot of the windscreen.
    B.grid(ink,26,2,(u,v)=>cap(-.234-.045*v,2*u-1,.002));
    if(!open)B.grid(ink,26,2,(u,v)=>cap(roofEnd+.034*v,2*u-1,.002));
    for(const s of both){
      const c0=s<0?-.90:-.015,c1=s<0?-.042:.805,z=ev?-1.005:rs?-1.023:-.896;
      const base=cap(z,c0,.014);
      B.pipe(ink,series(12,t=>cap(z+.015+.059*t+.008*sin(t*PI),lerp(c0,c1,t),.014)),.007,5);
      B.pipe(trim,[base,cap(z+.005,lerp(c0,c1,.31),.026),cap(z+.055,lerp(c0,c1,.51),.019)],.008,5);
      B.orb(air,...base,.016,.011,.013,8);
    }
    // Dark parcel shelf blocks any sightline through the rear floor or axle.
    B.grid(ink,14,5,(u,v)=>[(2*u-1)*.793,.756+.022*v,lerp(.682,1.30,v)]);
    B.grid(trim,14,1,(u,v)=>[(2*u-1)*.79,lerp(.417,.761,v),.691]);
  }
  for(const s of both){
    const path=series(lite?23:47,t=>lerp(screenStart,screenEnd,t));
    if(!open){
    if(lite)B.rows(cabinSkin,path.map(z=>[cap(z,s),rail(s,z,.082,.01),rail(s,z,.211,.012),rail(s,z,1)]));
    // Glass is cut into the side aperture. The rear quarter tapers into the fender.
    const ws=series(lite?15:33,t=>lerp(spec?.windowStart??(special?-1.013:-.821),spec?.windowEnd??(ev?1.483:rs?.863:1.30),t));
    const glassP=(z,t,d=0)=>{
      const a=ev?.11+.798*sm(-.784,-1.023,z)+.711*sm(.877,1.468,z):rs?.126+.78*sm(-.791,-1.02,z)+.71*sm(.456,.867,z):.113+.8*sm(-.624,-.836,z)+.684*sm(.71,1.335,z);
      const b=.94-.13*sm(.68,1.4,z);
      return rail(s,z,lerp(a,b,t),.025+d)
    };
    if(!lite){
      // Split the pressed side into real roof rails and sill returns. No dark,
      // opaque sheet across the cutout: the visor can now be seen from outside.
      const upper=z=>[cap(z,s),lerp3(cap(z,s),glassP(z,0),.38),glassP(z,0)],
            lower=z=>[glassP(z,1),rail(s,z,.984,.012),rail(s,z,1)];
      B.rows(paint,ws.map(upper));
      B.rows(paint,ws.map(lower));
      for(const [a,b] of [[screenStart,ws[0]],[ws[ws.length-1],screenEnd]]){
        B.rows(paint,series(14,t=>{
          const z=lerp(a,b,t),e=a===screenStart?t:1-t, v=a===screenStart?b:a;
          const natural=[cap(z,s),rail(s,z,.058,.007),rail(s,z,.18,.016),rail(s,z,.897,.013),rail(s,z,.973,.007),rail(s,z,1)];
          const edge=[...upper(v),...lower(v)];
          const ends=[...upper(z),...lower(z)];
          return natural.map((p,i)=>lerp3(p,e===1?edge[i]:ends[i],sm(.49,1,e)))
        }));
        B.pipe(ink,series(13,t=>cap(lerp(a,b,t),s*.988,.001)),.008,5)
      }
      B.pipe(ink,ws.map(z=>cap(z,s*.987,.001)),.008,5);
    }
    B.rows(glass,ws.map(z=>[0,.35,.69,1].map(t=>glassP(z,t))));
    const seams=[...ws.map(z=>glassP(z,0)),...ws.slice().reverse().map(z=>glassP(z,1)),glassP(ws[0],0)];
    B.pipe(trim,seams,.013,lite?4:7);
    B.pipe(satin,ws.map(z=>glassP(z,1,.008)),.005);
    B.grid(ink,1,4,(u,v)=>glassP(ev?.194-.055*v+.062*u:rs?.47-.042*v+.062*u:.57-.131*v+.062*u,v,.009));
    if(ev)B.grid(ink,1,4,(u,v)=>glassP(1.02+.037*v+.034*u,v,.009));
    B.pipe(ev?trim:paint,path.map(z=>cap(z,s)),t=>.017*sm(0,.092,t)*(1-sm(.85,1,t)),6);
    }
    // Flush handle, mirror blade and a shadowed side intake.
    B.pipe(trim,[[s*.782,.786,-.69],[s*.937,.848,-.645],[s*1.011,.864,-.606]],.026,6);
    const mirror=series(lite?12:24,t=>t*TAU);
    const dome=(a,r,d)=>[s*(1.011+.122*r*cos(a)),.873+.054*r*sin(a)+.007*cos(a),-.597+d-.008*cos(a)];
    B.rows(trim,[[.08,-.08],[.74,-.056],[1,-.017],[1,.025],[.946,.042],[.84,.046],[.79,.04]].map(([r,d])=>mirror.map(a=>dome(a,r,d))));
    B.rows(ev&&!spec?optic:paint,[[.12,-.085],[.77,-.059],[1.02,-.017],[1.021,.024],[.977,.037]].map(([r,d])=>mirror.map(a=>dome(.075+.474*a,r,d))));
    B.panel(trim,mirror.map(a=>dome(a,.13,-.081)));
    B.rows(satin,[[.846,.044],[.58,.049],[.01,.054]].map(([r,d])=>mirror.map(a=>dome(a,r,d))));
    if(!lite)B.pipe(drl,series(10,t=>dome(.049+.63*t,1.029,-.017)),.0032,4);
    if(special){
      for(const h of (ev?[-.129,.762]:[.195])){
        B.pipe(ink,[-.069,-.051,.057,.077].map(q=>side(s,h+q,.15,.007)),.013,6);
        B.pipe(ev?paint:bright,[-.058,.063].map(q=>side(s,h+q,.143,.018)),.0058,5)
      }
      const z0=ev?-.901:-.871,z1=ev?.037:.409,z2=ev?.919:.409;
      B.pipe(ink,series(12,t=>side(s,z0+.06*t,.865*t,.003)),.003,4);
      B.pipe(ink,series(21,t=>side(s,lerp(z0+.06,z2-.084,t),.865+.016*sin(t*PI),.003)),.003,4);
      for(const z of ev?[z1,z2]:[z2]){
        const k=z===z2?-.084:.008;
        B.pipe(ink,series(16,t=>side(s,z+k*t*t,.865*t,.004)),.003,4)
      }
      if(rs&&!spec){
        const duct=series(lite?9:18,t=>t);
        const ductP=(u,v)=>side(s,.438+.46*u,.255-.145*u+.377*v*sm(-.18,.79,u),.013);
        B.rows(grille,duct.map(t=>[0,.25,.55,.8,1].map(v=>ductP(t,v))));
        B.pipe(trim,duct.map(t=>ductP(t,0)),.012);
        B.pipe(satin,duct.map(t=>ductP(t,.84)),.007)
      }
      const sill=series(lite?8:19,t=>lerp(-.921,.918,t));
      if(model==='gt9'&&!lite){
        // Retain the black seal behind the raised painted GT9 blade,
        // clear of its underside even as it rolls up toward the rear tire.
        B.rows(trim,sill.map(z=>{
          const u=width(z),y=.155+.049*sm(.24,.93,z);
          return [[s*(u+.002),y+.018,z],[s*(u+.024),y-.012,z],
            [s*(u+.042),y-.018,z],[s*(u+.04),.098,z]]
        }))
      }else B.rows(trim,sill.map(z=>[[s*(width(z)+.025),.169,z],[s*(width(z)+.043),.139,z],[s*(width(z)+.04),.098,z]]));
      if(ev)B.pipe(bright,sill.map(z=>[s*(width(z)+.041),.126,z]),.005)
    }else{
    const hShift=open?-.078:0;
    B.pipe(trim,[.405,.425,.538,.563].map(z=>side(s,z+hShift,.156,.011)),.015);
    if(!lite){
      B.pipe(bright,[.430,.535].map(z=>side(s,z+hShift,.147,.023)),.005);
      const hingeZ=u=>-.813+.088*u*u;
      const latchZ=u=>open?.588-.097*u-.01*sin(u*PI):.657+.064*sin(u*PI)-.103*u;
      const seam=series(14,u=>side(s,hingeZ(u),.865*u,.004))
        .concat(series(20,t=>side(s,lerp(-.721,latchZ(1)-.003,t),.865+.026*sin(PI*t),.004)))
        .concat(series(18,t=>side(s,latchZ(1-t),.865*(1-t),.004)));
      B.pipe(ink,seam,.0035);
      if(open){
        B.pipe(ink,series(14,t=>bonnet(s,hingeZ(0),1-.126*t,.002)),.0026,5);
        B.pipe(ink,series(14,t=>bonnet(s,latchZ(0),1-.126*t,.002)),.0026,5)
      }else B.pipe(ink,series(18,t=>bonnet(s,lerp(-1.11,-.885,t),.63+.063*t,.0015)),.0025,4);
      
      if(!open)B.pipe(ink,series(11,t=>bonnet(s,lerp(1.673,2.248,t),.631+.075*t,.003)),.003);
    }
    // Tri-blade extractor stays within the quarter panel, clear of the door shutline.
    if(!spec)for(let j=0;j<(lite?2:3);j++){
      const vein=series(lite?6:12,t=>t);
      const slot=(u,v)=>side(s,-.927+.117*u+.007*j,.236+.078*j+.038*u+v*.023*sqrt(sin(u*PI)),.002);
      B.rows(grille,vein.map(u=>[slot(u,-1),slot(u,1)]));
      B.pipe(satin,vein.map(u=>slot(u,1)),.002,4)
    }
    }
  }
  }
  // Features are sampled in the local coordinates of the curved bumper, not billboarded.
  const stripe=(e,m,x1,x2,y1,y2,r,n=16)=>{
    const evalAt=(a,u)=>typeof a==='function'?a(u):a;
    B.grid(m,lite?max(3,n>>1):n,1,(u,v)=>end(e,lerp(x1,x2,u),lerp(evalAt(y1,u),evalAt(y2,u),v),evalAt(r,u)))
  };
  const line=(e,m,pts,r,w=5)=>B.pipe(m,pts.map(([x,y,h])=>end(e,x,y,h)),r,lite?4:w);
  const meshCore=lite?grille:finish(0x101519,.46,.56,{envMapIntensity:.33});
  if(!lite){
    meshCore.name='perforated intake';
    // Analytic perforations are antialiased and fade at distance.
    meshCore.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec2 vPort;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPort = position.xy*vec2(31.,33.);');
      sh.fragmentShader='varying vec2 vPort;\n'+sh.fragmentShader.replace('#include <output_fragment>',
        'vec2 a=fract(vPort)-.5; vec2 b=fract(vPort+.5)-.5;\n'+
        'float edge=min(dot(abs(a),vec2(1.)),dot(abs(b),vec2(1.)));\n'+
        'float alt=clamp(fwidth(vPort.x)+fwidth(vPort.y),.016,.8);\n'+
        'float ribs=smoothstep(.35-alt*.4,.404+alt*.4,edge);\n'+
        'outgoingLight *= mix(.095,1.38,mix(ribs,.26,smoothstep(.34,.73,alt)));\n#include <output_fragment>');
    };
  }
  // Actual rounded returns: opening, shadowed throat and facets on each louvre.
  function port(x0,y0,w,h,taper,cant,small){
    const n=lite?24:66;
    const sample=(a,r,d)=>{
      const xi=Math.sign(cos(a))*abs(cos(a))**(small?.55:.356),
        yi=Math.sign(sin(a))*abs(sin(a))**(small?.61:.47);
      const x=x0+w*r*(xi*(1-taper*yi)+cant*yi),y=y0+h*r*yi;
      return end(-1,x,y,d>.021?.019+(d-.021)*.476:d);
    };
    const ring=(r,d)=>series(n+1,t=>sample(t*TAU,r,d));
    const core=ring(.887,.031);
    // Radial fan with several front-depth bands fits the curved bumper.
    B.rows(meshCore,[ring(.001,.032),ring(.40,.032),ring(.69,.032),core]);
    B.rows(air,[core,ring(.889,.047),ring(.933,.061)]);
    B.rows(trim,[ring(.932,.061),ring(.956,.063),ring(1,.061)]);
    B.rows(paint,[ring(1,.061),ring(1.034,.054),ring(1.067,.038),ring(1.11,.014),ring(1.115,-.004)]);
    if(small){
      for(let j=0;j<3;j++){
        const u=(j-1)*.43,y=y0+h*u,dx=w*(.823-.113*u*u-taper*u),cx=x0+w*cant*u;
        const run=series(lite?5:12,t=>cx+lerp(-dx,dx,t));
        B.rows(optic,run.map(x=>[end(-1,x,y+.018,.026),end(-1,x,y+.004,.037),end(-1,x,y-.006,.038),end(-1,x,y-.010,.030)]));
        if(!lite)B.pipe(satin,run.map(x=>end(-1,x,y+.004,.037)),.0016,4);
      }
    }
  }
  // Original three cars may attach an independent front/back detailing module.
  const originalCoach=G.WBOriginalCoach?.[model];
  function originalEnd(which, extras={}) {
    const fn=originalCoach?.[which];
    if(typeof fn!=='function')return false;
    fn({B,shell,lite,model,ev,rs,paint,trim,ink,satin,bright,glass,optic,ruby,drl,tail,hi,reverseLight,grille,air,meshCore,caliper,alloys,cap,rail,bonnet,side,width,peak,top,warp,end,stripe,line,port,series,both,sm,lerp,lerp3,spline,clamp,bell,TAU,PI,Batch,finish,T,...extras});
    return true;
  }
  if(spec?.details){
    spec.details({B,shell,lite,model,cockpit,cabinSkin,ev,rs,paint,trim,ink,satin,bright,glass,optic,ruby,drl,tail,hi,reverseLight,grille,air,meshCore,caliper,alloys,cap,rail,bonnet,side,width,peak,top,warp,end,stripe,line,port,series,both,sm,lerp,lerp3,spline,clamp,bell,TAU,PI,Batch,finish,T});
    if(!B.sets.has(hi))stripe(1,hi,-.26,.26,.74,.758,.052,16);
    if(!lite&&!B.sets.has(reverseLight))stripe(1,reverseLight,-.12,.12,.325,.337,.046,6)
  }else if(special){
    // Independent front masks and hood stamping. EV: swept triangular lenses;
    // mid-engine S: high-set ovoid pods emerging from the fenders.
    const vals=series(lite?13:24,t=>t);
    const inlet=series(lite?21:36,t=>t*2-1);
    if(!originalEnd('front',{vals,inlet})){
    port(0,ev?.262:.291,ev?.504:.428,ev?.088:.114,ev?.195:.122,0,false);
    if(ev){
      for(const y of [.224,.265,.306])stripe(-1,air,-.357,.357,y,y+.008,.053);
    }
    for(const s of both){
      port(s*(ev?.66:.643),ev?.318:.315,ev?.108:.126,ev?.106:.107,ev?-.09:.042,s*(ev?.19:.09),true);
      if(ev)B.pipe(optic,vals.map(t=>end(-1,s*(.492+.076*t),.186+.228*t,.039)),.014,7);
      const chin=vals.map(t=>end(-1,s*.839*t,.135+.019*t*t,.067));
      B.rows(trim,chin.map(([x,y,z])=>[[x,y+.035,z+.072],[x,y,z],[x,y-.029,z+.006],[x,y-.032,z+.105]]));
      B.pipe(ev?satin:paint,chin,.005);
      if(ev){
        // Rounded triangular three-facet running lights, turned around the leading edge.
        const lamp=(t,u,h=0)=>{
          const k=.483+.464*t;
          const z=-2.242+.226*t+.058*t*t;
          const w=.011+.119*(sin(t*PI)**.61)*(.79+.57*t);
          const p=bonnet(s,z+u*w,k,.009+h);
          return p
        };
        const top=vals.map(t=>lamp(t,1)),low=vals.map(t=>lamp(t,-1));
        B.rows(optic,vals.map(t=>[-1,-.64,-.32,0,.38,.66,1].map(u=>lamp(t,u))));
        B.pipe(air,top,.007);
        B.pipe(trim,low,.009);
        B.pipe(drl,vals.map(t=>lamp(t,.88,.006)),t=>.005+.004*sin(PI*t));
        B.pipe(drl,vals.map(t=>lamp(t,-.78,.005)),t=>.003+.003*sin(PI*t));
        B.pipe(drl,vals.map(t=>lamp(.974,t*1.54-.7,.006)),.004);
        for(let k=0;k<3;k++){
          const led=series(6,t=>lamp(.338+.193*k+.07*t,-.43+t*.85,.009));
          B.pipe(air,led,.013,6);
          B.pipe(drl,led.map(([x,y,z])=>[x,y+.008,z-.006]),.006,6);
        }
      }else{
      const ring=series(lite?19:36,t=>t*TAU);
      const lens=(a,r,b)=>{
        const t=cos(a)*r,f=sin(a)*r;
        const z=ev?-2.03+.215*t:-1.962+.219*t;
        const u=ev?.716+.108*t+.139*f*(1-.24*t):.773+.017*t+.141*f;
        return bonnet(s,z,u,b);
      };
      const zone=[0,.23,.49,.72,.89,1];
      B.rows(optic,zone.map(r=>ring.map(a=>lens(a,r,.008+.021*(1-r*r)))));
      B.pipe(trim,ring.map(a=>lens(a,1,.011)),.009);
      B.pipe(drl,ring.map(a=>lens(a,.904,.021)),.008,6);
      for(let j=0;j<(ev?3:4);j++){
        const a=.79+j*PI/2;
        const matrix=series(6,t=>lens(a-.237+.474*t,.415,.03));
        B.pipe(drl,matrix,.0062,6)
      }
      }
      if(ev){
        // Matte central channel under the two-tone canopy.
        B.rows(optic,vals.map(t=>[0,.078,.145].map(u=>bonnet(s,lerp(-2.267,-1.094,t),u,.004))));
        B.pipe(satin,vals.map(t=>bonnet(s,lerp(-2.261,-1.11,t),.18,.005)),.006);
        B.rows(air,vals.map(t=>[.292,.351,.413].map((u,j)=>bonnet(s,lerp(-1.916,-1.431,t),u-.023*t,.011))));
        for(let j=0;j<5;j++)B.pipe(trim,[.285,.402].map(t=>bonnet(s,-1.858+.089*j,t,.012)),.003)
      }else{
        for(let j=0;j<6;j++){
          const z=-1.625+j*.089;
          B.pipe(ink,series(10,t=>bonnet(s,z,.71+.196*t,.001)),t=>.001+.005*sin(t*PI),5)
        }
      }
      B.pipe(ink,vals.map(t=>bonnet(s,lerp(-2.26,-1.128,t),lerp(.43,.641,t),.002)),.0027,4)
    }
    }
    if(!originalEnd('rear',{vals,inlet})){
    // Distinct rear architectures: EV aero bridge and continuous twin rail
    // lamp, or the short engine deck, vent grilles and twin center pipes.
    if(ev){
      stripe(1,optic,-.855,.855,t=>.624+.031*(t*2-1)**4,t=>.76+.031*(t*2-1)**4,.024,34);
      for(const y of [.651,.731])stripe(1,tail,-.824,.824,t=>y+.030*(t*2-1)**4,t=>y+.017+.030*(t*2-1)**4,.037,34);
      stripe(1,ruby,-.816,.816,.682,.712,.031);
      stripe(1,hi,-.45,.45,.685,.704,.048);
    }else{
      stripe(1,air,-.836,.836,t=>.556+.049*(t*2-1)**4,t=>.749+.031*(t*2-1)**4,.026,34);
      stripe(1,hi,-.342,.342,.797,.812,.024);
      for(let j=0;j<7;j++){
        const z=1.59+j*.078;
        B.pipe(trim,inlet.map(t=>bonnet(Math.sign(t),z,.519*abs(t),.012)),.021,6)
      }
    }
    stripe(1,trim,-.846,.846,t=>.122+.027*(t*2-1)**4,t=>.36+.063*(t*2-1)**4,.033,34);
    if(!lite){
      const wrap=inlet.map(t=>end(1,.833*t,.358+.063*t**4,.036));
      B.pipe(air,wrap,.006,6);
      for(const s of both){
        const x=s*.844;
        B.panel(trim,[end(1,x,.14,.034),end(1,x,.42,.034),end(1,x,.42,-.028),end(1,x,.14,-.029)]);
      }
      if(rs){
        // Perforated motor-cover garnish, inner concentric tail reflectors.
        stripe(1,meshCore,-.402,.402,.573,.726,.037,36);
        for(const s of both)for(const [x,r] of [[.699,.069],[.508,.055]]){
          const border=series(37,t=>end(1,s*(x+(r+.020)*.61*cos(TAU*t)),.675+r*.61*sin(TAU*t),.045));
          B.pipe(ruby,border,.007,5);
          B.orb(optic,...end(1,s*x,.675,.041),r*.51,r*.51,.012,12);
        }
      }else{
        B.pipe(optic,inlet.map(t=>end(1,t*.847,.80+.012*t*t,.018)),.005,5);
      }
    }
    for(const s of both){
      if(!lite)stripe(1,reverseLight,s*.32,s*.474,.584,.601,.043,6);
      if(ev){
        const hook=vals.map(t=>end(1,s*(.811+.03*sin(PI*t)),.662+.116*t,.039));
        B.pipe(tail,hook,.013);
        for(let i=0;i<8;i++)line(1,ruby,[[s*(.586+.026*i),.667,.041],[s*(.612+.026*i),.738,.041]],.006);
        // Lens returns reach the body, including the short side reflectors.
        const endWall=vals.map(t=>end(1,s*.854,.653+.14*t,.054));
        B.band(optic,endWall,vals.map(t=>end(1,s*.854,.653+.14*t,-.032)));
        for(const y of [.649,.778]){
          const rim=vals.map(t=>end(1,s*(.555+.299*t),y-.022+.029*t,.049));
          B.band(optic,rim,vals.map(t=>end(1,s*(.555+.299*t),y-.022+.029*t,-.013)));
        }
        const cut=vals.map(t=>end(1,s*(.561+.242*t),.432+.063*t,.032));
        B.rows(trim,cut.map(([x,y,z])=>[[x,y-.032,z-.062],[x,y-.032,z],[x,y+.032,z],[x,y+.032,z-.062]]));
        for(const i of [0,cut.length-1]){const [x,y,z]=cut[i];B.panel(air,[[x,y-.032,z-.066],[x,y-.032,z+.008],[x,y+.032,z+.008],[x,y+.032,z-.066]])}
        B.pipe(tail,cut.map(([x,y,z])=>[x,y,z+.005]),.007);
        const x=s*.432;
        B.rows(trim,[-.018,.018].map(dx=>[[x+dx,.821,1.952],[x+dx,1.046,2.09],[x+dx,1.057,2.209],[x+dx,.842,2.119],[x+dx,.821,1.952]]));
        for(const h of [-.018,.018])B.panel(trim,[[x+h,.821,1.952],[x+h,1.046,2.09],[x+h,1.057,2.209],[x+h,.842,2.119]]);
        const panel=x=>[[x,1.063,1.825],[x,1.131,2.089],[x,1.128,2.17],[x,.994,2.178],[x,.982,1.917]];
        B.panel(optic,panel(s*.946));B.panel(trim,panel(s*.935));
        B.rows(air,panel(s*.935).map((v,i)=>[v,panel(s*.946)[i]]));
      }else{
        for(const [x,r] of [[.699,.069],[.508,.055]]){
          const p=(t,b,h)=>end(1,s*(x+(r+.018)*b*cos(TAU*t)),.675+r*b*sin(TAU*t),h);
          const ring=series(lite?17:33,t=>t);
          B.rows(optic,[.01,.8,1.22].map(b=>ring.map(t=>p(t,b,.034))));
          B.pipe(ruby,ring.map(t=>p(t,.91,.038)),.013);
          B.pipe(tail,ring.map(t=>p(t,.89,.051)),.008);
        }
        const pipe=series(lite?17:27,t=>t);
        const exhaust=(t,r,h)=>end(1,s*(.096+.073*r*cos(t*TAU)),.248+.066*r*sin(t*TAU),h);
        B.rows(satin,[[1,.033],[1,.093],[.84,.099],[.82,.072]].map(([r,h])=>pipe.map(t=>exhaust(t,r,h))));
        B.panel(ink,pipe.map(t=>exhaust(t,.89,.084)));
      }
      // A swept diffuser tunnel rather than vertical teeth across a flat panel.
      const arc0=ev?0:.166,arc1=ev?.83:.82;
      const bridge=series(lite?12:28,t=>{
        const x=s*lerp(arc0,arc1,t),y=.134+.053*t*t+.007*sin(PI*t);
        return [end(1,x,.31+.056*t*t,.037),end(1,x,.287+.056*t*t,.048),
          end(1,x,y+.091,.068),end(1,x,y+.008,.080),end(1,x,y,.109),
          end(1,x,y-.021,.112),end(1,x,y-.038,.009)];
      });
      B.rows(air,bridge.map(a=>a.slice(0,3)));B.rows(optic,bridge.map(a=>a.slice(2,5)));
      B.panel(air,bridge[bridge.length-1]);if(!ev)B.panel(air,bridge[0]);
      B.rows(trim,bridge.map(a=>a.slice(4)));B.pipe(satin,bridge.map(a=>a[4]),.0038,5);
      for(let i=0;i<3;i++){
        const center=ev?.164+.235*i:.272+.192*i;
        const wing=series(lite?6:13,t=>{
          const x=s*(center+.029*t),y=.285+.038*i/2-.175*(t**.75),z=.042+.071*t;
          return [end(1,x-.009,y+.028,z-.038),end(1,x-.009,y,z),end(1,x+.009,y,z),end(1,x+.009,y+.028,z-.038)]
        });
        B.rows(trim,wing);
        if(!lite)B.pipe(air,wing.map(a=>a[1]),.003);
      }
      if(!lite&&ev){
        // Graduated trailing louvres give the electric rear fascia optical depth.
        for(let i=0;i<4;i++){
          const y=.35+.022*i;
          B.pipe(ink,series(14,t=>end(1,s*(.626+.146*t),y+.033*t,.025)),.006,5);
        }
      }
    }
    if(ev){
      const wing=inlet.map(t=>{const x=t*.936,y=1.021+.017*t*t,z=2.101-.091*t*t;
        return [[x,y,z-.127],[x,y+.031,z-.086],[x,y+.072,z+.104],[x,y+.045,z+.11],[x,y-.009,z-.108],[x,y,z-.127]]
      });
      B.rows(optic,wing);
      if(!lite){
        const pins=series(6,t=>.016+.034*t);
        for(const s of both){
          for(const t of [-1,1])B.pipe(bright,pins.map(k=>[s*(.94+.008*k),1.055+t*.024,2.036+k]),.003);
          B.pipe(satin,series(10,t=>[s*.95,1.018+.024*t,1.919+.207*t]),.003);
        }
      }
      B.pipe(air,wing.map(a=>a[2]),.008);
      for(const s of both)B.box(air,s*.929,1.048,2.033,.010,.022,.116)
    }else{
      B.rows(paint,inlet.map(t=>[end(1,t*.831,.8-.014*t*t,-.15),end(1,t*.843,.904-.039*t*t,.006),end(1,t*.843,.871-.039*t*t,.027),end(1,t*.843,.813-.027*t*t,.017)]));
      B.pipe(trim,inlet.map(t=>end(1,t*.843,.905-.039*t*t,.006)),.011)
    }
    }
  }else{
  if(!originalEnd('front')){
  // Split nose. Recessed radiator, straked intake brows, two sickles of cold light.
  port(0,.31,.452,.133,.104,0,false);
  for(const s of both){
    port(s*.638,.313,.132,.120,.056,s*.11,true);
    if(!lite){
      B.pipe(air,series(19,t=>end(-1,s*(.472+.319*t),.461-.026*t+.009*sin(t*PI),.012)),t=>.0035*sin(PI*t),5);
    }
    const lampZ=series(lite?16:29,t=>t);
    // Both rows follow the same outer skin past the leading edge of the fender.
    const lamp=(t,u,h=.012)=>{
      const q=.428+.534*t;
      const base=bonnet(s,-2.27,q),l=sin(PI*t)**.72;
      if(u>=0){
        const z=-2.27+u*(.012+.141*t*t+.069*l*t);
        const [x,y,z1]=bonnet(s,z,q);
        return [x,y+h*(.36+.39*u),z1-h*(1-u)]
      }
      return [base[0],base[1]+u*(.007+.09*l)+.006,base[2]-h];
    };
    B.rows(optic,lampZ.map(t=>[-1,-.56,0,.24,.52,.77,1].map(u=>lamp(t,u))));
    B.pipe(trim,lampZ.map(t=>lamp(t,-1)),.005);
    B.band(trim,lampZ.map(t=>lamp(t,-1)),lampZ.map(t=>lamp(t,-1,-.01)));
    B.band(trim,lampZ.map(t=>lamp(t,1)),lampZ.map(t=>lamp(t,1,-.01)));
    for(const j of [0,1])B.band(trim,[-1,0,.33,.66,1].map(u=>lamp(j,u)),[-1,0,.33,.66,1].map(u=>lamp(j,u,-.01)));
    if(!lite){
      for(const j of [.725,.808,.89]){
        const path=series(9,t=>lamp(j,-.12+.75*t,.022));
        B.pipe(satin,path,.0032,5)
      }
    }
    B.pipe(drl,lampZ.map(t=>lamp(t,.866,.029)),t=>.004+.006*sin(t*PI),6);
    B.pipe(drl,lampZ.map(t=>lamp(t,-.857+.63*sm(.204,.0,t),.023)),t=>.002+.004*sin(t*PI));
    B.pipe(drl,[-.84,-.5,0,.25,.52,.85].map(u=>lamp(.991,u,.023)),.005);
    for(const u of [.406,.612]){
      const p=lamp(u,-.39,.014);
      B.orb(air,...p,.034,.030,.013,lite?8:14);
      B.orb(satin,p[0],p[1],p[2]-.008,.026,.021,.011,lite?8:14);
      B.orb(drl,p[0],p[1],p[2]-.016,.017,.014,.007,lite?6:12)
    }
    // Crease line inset from the DRL; no free-floating body strips.
    const hood=series(lite?9:18,t=>bonnet(s,lerp(-2.223,-1.11,t),.50+.13*t,.0015));
    B.pipe(ink,hood,.0025,4);
    line(-1,bright,[[0,.504,.013],[s*.050,.536,.013],[s*.024,.506,.013],[0,.490,.013]],.005);
  }
  }
  if(!originalEnd('rear')){
  // Tail: full-width inset smoked lamp, two interlocking illuminated wings and a kick spoiler.
  stripe(1,optic,-.865,.865,u=>.555+.062*(2*u-1)**4,u=>.764+.029*(2*u-1)**2,.026,38);
  B.rows(trim,series(39,t=>{const x=.865*(2*t-1),y=.555+.062*(2*t-1)**4;return [end(1,x,y,.027),end(1,x,y-.01,-.009)]}));
  stripe(1,ruby,-.845,.845,u=>.683+.055*(2*u-1)**2,u=>.72+.059*(2*u-1)**2,.031,38);
  stripe(1,tail,-.825,.825,u=>.696+.06*(2*u-1)**2,u=>.710+.059*(2*u-1)**2,.034,38);
  stripe(1,hi,-.324,.324,.826,.842,.022);
  stripe(1,ink,-.838,.838,u=>.147+.019*(2*u-1)**4,u=>.408+.068*(2*u-1)**2-.105*(2*u-1)**12,.03,36);
  stripe(1,trim,-.828,.828,u=>.149+.013*(2*u-1)**4,u=>.304+.084*(2*u-1)**2-.11*(2*u-1)**10,.047,36);
  for(const s of both){
    const jaw=series(lite?10:22,t=>[s*(.194+.62*t),.666-.024*sin(t*PI)+.047*t*t,.029]);
    const angle=jaw.concat([[s*.814,.691,.03],[s*.771,.635,.03],[s*.619,.611,.03],[s*.49,.614,.03]]);
    line(1,ruby,angle,.024);
    line(1,tail,angle.map(([x,y])=>[x,y,.052]),.011);
    line(1,hi,jaw.map(([x,y])=>[x,y,.061]),.0047);
    if(!lite){
      for(let n=0;n<7;n++)line(1,tail,[[s*(.527+.035*n),.615+.0014*n,.061],[s*(.549+.035*n),.643+.002*n,.061]],.004,4);
      stripe(1,reverseLight,s*.304,s*.45,.601,.61,.039,6);
      line(1,bright,[[0,.61,.042],[s*.069,.653,.042],[s*.035,.615,.042],[0,.598,.042]],.005);
    }
    B.panel(trim,[end(1,s*.865,.617,.028),end(1,s*.865,.793,.028),end(1,s*.865,.793,-.01),end(1,s*.865,.617,-.01)]);
    stripe(1,tail,s*.61,s*.789,t=>.477+.036*t,t=>.496+.037*t,.026);
    for(let n=0;n<(lite?2:4);n++){
      const x=s*(.113+n*.104);
      const fp=t=>[x+t*.011,.120,2.354-.16*x*x];
      B.panel(air,[fp(-1),fp(1),[x+.011,.281,2.309-.16*x*x],[x-.011,.281,2.309-.16*x*x]]);
      for(const h of both)B.panel(trim,[fp(h),[x+h*.011,.281,2.308-.16*x*x],[x+h*.011,.230,2.214-.16*x*x],[x+h*.011,.121,2.226-.16*x*x]]);
    }
    // Brushed quad exhausts, curved surrounds and a ceramic sleeve.
    const under=series(lite?16:37,t=>{
      const a=t*TAU,x=s*(.637+.172*Math.sign(cos(a))*abs(cos(a))**.65),y=.265+.099*sin(a);
      return [end(1,x,y,.053),end(1,x,y,.075)];
    });B.rows(air,under);B.pipe(trim,under.map(u=>u[1]),.014,6);
    for(const x0 of [.558,.71]){
      const x=s*x0,lip=(t,w,h,z)=>end(1,x+w*cos(TAU*t),.27+h*sin(TAU*t),z);
      B.rows(satin,[[.069,.071,.037],[.069,.070,.093],[.066,.066,.113],[.057,.057,.115],[.053,.054,.069]].map(a=>series(lite?13:27,t=>lip(t,...a))));
      B.panel(ink,series(lite?13:27,t=>lip(t,.058,.058,.079)));
      if(!lite)B.pipe(bright,series(26,t=>lip(t,.064,.065,.115)),.0029,4)
    }
  }
  const duck=u=>end(1,.858*u,.893-.048*u*u,.013);
  const airfoil=series(lite?15:39,t=>2*t-1);
  B.rows(paint,airfoil.map(u=>[end(1,u*.858,.848-.033*u*u,-.098),duck(u),end(1,u*.858,.885-.046*u*u,.027),end(1,u*.858,.853-.044*u*u,.011)]));
  B.pipe(trim,airfoil.map(u=>duck(u)),.0075);
  }
  }
  if(!spec?.ownPlate){
  // Recessed satin number plaque and small model-specific wing script.
  if(!lite){
    for(const s of both){
      const returnEdge=series(24,t=>end(1,s*(.261+.535*t),.553-.047*t-.021*sin(t*PI),.025));
      B.pipe(air,returnEdge,t=>.0031*sin(PI*t),5);
      B.orb(bright,...end(1,s*.22,.533,.049),.008,.006,.004,8);
    }
    if(special)for(const s of both){
      line(1,bright,[[0,.583,.057],[s*.049,.611,.057],[s*.027,.581,.057],[0,.572,.057]],.0038);
    }
  }
  B.box(trim,0,.481,2.294,.49,.133,.052);
  {
    const c=makeCanvas(512,128),ctx=c.getContext('2d');
    // Twin recessed plate lights, milled lip and factory strokes, baked once.
    // Artwork stays in the existing 512x128 atlas, including the low LOD.
    const finishPlate=(...stops)=>{
      const grad=ctx.createLinearGradient(0,0,0,128);
      for(const [f,color] of stops)grad.addColorStop(f,color);
      return grad;
    };
    ctx.fillStyle=finishPlate([0,'#647583'],[.09,'#384454'],[.53,'#101625'],[1,'#1c2837']);
    ctx.fillRect(0,0,512,128);
    for(const x of [92,420]){
      const pool=ctx.createRadialGradient(x,7,4,x,7,105);
      pool.addColorStop(0,'rgba(200,233,255,.34)');pool.addColorStop(1,'rgba(162,200,222,0)');
      ctx.fillStyle=pool;ctx.fillRect(x-105,0,210,116);
    }
    ctx.lineJoin='round';ctx.lineWidth=5;
    ctx.strokeStyle=finishPlate([0,'#cddae3'],[.12,'#9cabb7'],[.63,'#67778b'],[1,'#a3b0b9']);
    ctx.strokeRect(6,6,500,116);
    ctx.fillStyle='#ecf8ff';ctx.fillRect(66,5,52,6);ctx.fillRect(394,5,52,6);
    for(const x of [26,486]){
      ctx.fillStyle='#050912';ctx.beginPath();ctx.arc(x,66,9,0,TAU);ctx.fill();
      ctx.fillStyle='#adbbc9';ctx.beginPath();ctx.arc(x,63,6,0,TAU);ctx.fill();
      ctx.fillStyle='#283744';ctx.fillRect(x-4,62,8,3);
    }
    // A restrained tricolour index leaves the entire model name unobstructed.
    for(const [i,tint] of ['#784135','#e87043','#ffb15d'].entries()){
      const x=54+i*17;ctx.fillStyle=tint;ctx.beginPath();ctx.moveTo(x+17,34);
      ctx.lineTo(x+30,34);ctx.lineTo(x+13,94);ctx.lineTo(x,94);ctx.fill()
    }
    const label=spec?.plate||(ev?'LEVIN E3':rs?'SWIFT S':'MISTBAY');
    ctx.font='italic 900 76px Arial';ctx.textAlign='center';
    ctx.fillStyle='#030a12';ctx.fillText(label,283,95,316);
    ctx.fillStyle=finishPlate([0,'#fff'],[.48,'#f8fcff'],[1,'#adbed3']);ctx.fillText(label,283,91,316);
    plane(shell,new T.MeshBasicMaterial({map:tex(c),toneMapped:false}),.455,.113,0,.481,2.322);
  }
  }
  // Wheels are independent rotating knuckles. Local +X points out on the right wheel.
  const wheels=[];
  function wheel(s,e){
    const knuckle=group(root,(s>0?'R':'L')+(e>0?'R':'F')),spin=group(knuckle,'rotor');
    knuckle.position.set(s*(e>0?.839:.822)*sx,R*wscl,e*axle*sz);
    knuckle.scale.set(sx,wscl,wscl);
    const W=new Batch(spin),n=lite?28:68,w=e>0?.136:.12;
    const p=(x,r,t)=>[s*x,r*cos(t*TAU),r*sin(t*TAU)];
    const lathe=(m,path,n1=n)=>W.rows(m,path.map(([x,r])=>series(n1+1,t=>p(x,r,t))));
    if(spec?.wheelKit){
      spec.wheelKit({W,p,w,s,e,lite,alloys,bright,ink,trim,caliper,satin,tyre,rotor,lathe,Batch,knuckle,T});
      W.flush(!lite,true);wheels.push({knuckle,spin,e});return;
    }
    const profile=[[-w,.245],[-w,.30],[-w*.89,.336],[-w*.649,R],[0,R],[w*.667,R],[w*.891,.339],[w,.317],[w+.004,.282],[w,.249]];
    if(!lite){
      for(let i=0;i<3;i++){
        const x=(i-1)*.074;
        profile.splice(4+i*4,0,[x-.007,R],[x-.004,R-.005],[x+.004,R-.005],[x+.007,R])
      }
    }
    lathe(tyre,profile);
    const lip=lite||ev?alloys:bright;
    lathe(lip,[[w-.148,.225],[w-.003,.244],[w+.006,.257],[w+.014,.251],[w+.013,.231]]);
    lathe(lite?tyre:trim,[[w+.011,.231],[w-.13,.221],[w-.13,.043]]);
    lathe(lite?tyre:rotor,[[w-.061,.198],[w-.06,.057],[w-.056,.028]],lite?18:38);
    if(!lite){
      lathe(tyre,[[w+.004,.298],[w+.006,.30],[w+.003,.302]]);
      lathe(tyre,[[w+.004,.271],[w+.006,.273],[w+.003,.275]]);
      const L=new Batch(knuckle);
      const slider=series(15,t=>{
        const a=.675+(t-.5)*.176,o=sin(t*PI)**.39,j=.010*o;
        return [p(w-.068,.156-j,a),p(w-.041,.147-.006*o,a),p(w-.029,.159-.019*o,a),
          p(w-.023,.178,a),p(w-.03,.188+.022*o,a),p(w-.052,.197+j,a),p(w-.068,.198,a)];
      });
      L.rows(caliper,slider);L.panel(caliper,slider[0]);L.panel(caliper,slider.at(-1));
      for(const k of [-1,1])L.pipe(caliper,series(9,t=>p(w-.022,.165+.023*t,.675+.041*k)),.005,5);
      L.flush(false,false);
      lathe(rotor,[[w-.056,.186],[w-.055,.187],[w-.056,.190]],48);
      for(let j=0;j<9;j++){
        const a=(j+.04)/9;
        W.panel(ink,[p(w-.054,.075,a),p(w-.054,.122,a+.007),p(w-.054,.128,a+.018),p(w-.054,.086,a+.016)]);
      }
      const fill=series(8,t=>p(w+.011,.236,.044+.011*t));W.pipe(tyre,fill,.004,4);
      W.orb(bright,...p(w+.013,.229,.049),.005,.005,.005,6);
      for(let j=0;j<32;j++)for(let q=0;q<2;q++){
        const pos=p(w-.055,.159+.023*q,(j+q*.31)/32);
        W.panel(ink,series(6,t=>[pos[0],pos[1]+.004*cos(TAU*t),pos[2]+.004*sin(TAU*t)]))
      }
    }
    if(spec?.spokes)spec.spokes({W,p,w,s,e,lite,alloys,bright,ink,trim,caliper,satin,tyre,rotor,lathe});
    else if(special){
      // EV aero petals; RS ten slim heat-venting blades.
      for(let j=0;j<(ev?7:10);j++){
        const n=ev?7:10,h=j/n;
        const blade=(d,b)=>[[.044,.032,-.011,0],[.148,ev?.022:.013,-.007,.009],[.228,ev?.037:.009,.008,ev?.049:.014],[.244,ev?.037:.01,.005,ev?.051:.016]].map(([r,a,x,u])=>p(w+x+b,r,h+u+d*a));
        W.rows(alloys,[blade(-1,-.015),blade(-.81,.001),blade(.77,.001),blade(1,-.014)]);
        if(ev&&!lite)W.rows(bright,[blade(.44,.003),blade(.61,.003)])
      }
      if(!lite){
        lathe(caliper,[[w-.009,.027],[w-.004,.02],[w-.004,.018]],22);
        for(let k=0;k<5;k++){
          const bolt=p(w-.007,.045,(k+.5)/5);
          W.orb(ink,...bolt,.009,.010,.010,6);
          W.orb(bright,bolt[0]+s*.008,bolt[1],bolt[2],.005,.006,.006,6)
        }
      }
    }else
    for(let j=0;j<5;j++){
      for(const k of both){
        const rib=[[.035,.061,.011,0],[.094,.031,-.004,.022*k],[.146,.018,-.011,.042*k],[.196,.014,-.009,.057*k],[.242,.013,-.004,.066*k]];
        const path=(a,b,c)=>rib.map(([r,v,d,t])=>p(w-d+b,r,j*.2+t+a*v+c));
        W.rows(alloys,[path(-1,-.021,0),path(-.78,.001,0),path(.70,.003,0),path(1,-.016,0)]);
        if(!lite)W.rows(bright,[path(-.725,.002,0),path(-.44,.0025,0)])
      }
      if(!lite){
        const o=p(w-.012,.047,j*.2+.1);
        W.orb(ink,...o,.015,.013,.013,8);
        W.orb(bright,o[0]+s*.012,o[1],o[2],.009,.007,.007,6)
      }
    }
    lathe(alloys,[[w-.038,.082],[w-.016,.062],[w-.013,.028],[w-.017,.021]],lite?15:28);
    lathe(lite?tyre:trim,[[w-.011,.025],[w-.007,0]],lite?12:28);
    if(!lite){
      lathe(bright,[[w-.010,.025],[w-.006,.023],[w-.009,.022]],22);
      W.pipe(bright,[[s*(w-.004),-.003,-.013],[s*(w-.004),.007,0],[s*(w-.004),-.003,.013]],.002,4);
    }
    spec?.wheelDetail?.({W,p,w,s,e,lite,alloys,bright,satin,trim,ink,tyre,rotor,caliper,lathe});
    W.flush(!lite,true);wheels.push({knuckle,spin,e})
  }
  for(const s of both)for(const e of both)wheel(s,e);
  // Radius the four bumper/side intersections in their own tangent frames.
  // Warp matching paint, lip, LEDs and diffuser together so panel alignment survives.
  const fillet=(x,y,z)=>{
    const X=abs(x),Z=abs(z),front=z<0;
    if((front&&spec?.nose)||X<.49||Z<1.76||y>.995)return [x,y,z];
    const u=(X-(front?.842:.873)-(Z-(front?2.087:2.141)))*.70711;
    const r=front?(ev?.12:rs?.124:.157):(ev?.148:rs?.119:.141);
    const k=(sqrt(u*u+r*r)-abs(u))*(front?.432:.507)*sm(.49,.742,X)*sm(1.76,1.93,Z)*(1-sm(.85,.995,y));
    return [x-Math.sign(x)*k*.70711,y,z-Math.sign(z)*k*.70711]
  };
  if(!spec?.noFillet)for(const {p} of B.sets.values())for(let i=0;i<p.length;i+=3){
    const v=fillet(p[i],p[i+1],p[i+2]);p[i]=v[0];p[i+1]=v[1];p[i+2]=v[2]
  }
  const objects=B.flush(),glassMesh=objects.get(glass),highMesh=objects.get(hi);
  // Average coincident paint normals at loft boundaries, but not sharp edges.
  // Include the forward body seams of the low-detail original cars: the
  // coarser grid otherwise splits the two facing normals on the centreline.
  if(!lite||crownY){
    const g=objects.get(paint).geometry,p=g.attributes.position,n=g.attributes.normal,seams=new Map();
    for(let i=0;i<p.count;++i){
      if(lite&&p.getZ(i)>-1.765)continue;
      const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(':');
      if(!seams.has(key))seams.set(key,[]);seams.get(key).push(i);
    }
    for(const ids of seams.values())if(ids.length>1){
      const a=new T.Vector3().fromBufferAttribute(n,ids[0]),temp=new T.Vector3(),acc=a.clone(),match=[ids[0]];
      for(let j=1;j<ids.length;j++){
        temp.fromBufferAttribute(n,ids[j]);const dot=a.dot(temp);
        if(abs(dot)>.61){acc.addScaledVector(temp,dot<0?-1:1);match.push(ids[j])}
      }
      if(match.length>1){
        acc.normalize();for(const i of match){temp.fromBufferAttribute(n,i);const f=acc.dot(temp)<0?-1:1;n.setXYZ(i,acc.x*f,acc.y*f,acc.z*f)}
      }
    }
    spec?.comb?.({g,skinRanges,seams,sm});
  }
  if(model==='mcl')G.WBMclV4?.apply(shell,lite);
  let driver=null,driverRig=null;
  if(!lite){
    glassMesh.castShadow=false;glassMesh.receiveShadow=false;glassMesh.renderOrder=2;
    if(!spec?.fullShell)objects.get(cabinSkin).visible=false;
    driver=spec?.interior ? spec.interior({shell,cockpit,paint,trim,ink,bright,satin,ruby,cap,rail,Batch,finish,T}) :
      inside(shell,cockpit,{paint,trim,ink,bright,satin,ruby},cap,rail,ev&&!spec,rs,open,model,spec);
    driverRig=G.WBDriver?.create?.({shell,cockpit,model,board:shell.getObjectByName('driver interior'),wheel:shell.getObjectByName('steering'),Batch,finish,cap,rail});
  }
  let heave=0,nod=0,ang=0,rearAng=0,pulse=0,wasBrake=null;
  function update(actor={},dt=0,view='chase'){
    const speed=actor.speed||0,steer=clamp(actor.steer||0,-.66,.66);
    const brake=(+actor.brake>.02 || +actor.handbrake>.2),driving=view==='cockpit';
    glassMesh.visible=!driving;if(!lite){objects.get(reverseLight).visible=actor.gear<0;}
    if(brake!==wasBrake){
      wasBrake=brake;highMesh.visible=brake;
      tail.color.setHex(brake?0xff4b30:0xe41429);ruby.emissive.setHex(brake?0xdf1204:0x540512);
    }
    const f=1-Math.exp(-clamp(dt,0,.1)*12);
    ang=(ang-dt*speed/(R*wscl))%TAU;
    rearAng=(rearAng-dt*speed/(R*wscl)*(1-.92*clamp(actor.handbrake||0))*(1+.19*clamp(actor.slip||0)*clamp(actor.throttle||0)))%TAU;
    for(const item of wheels){
      item.spin.rotation.x=item.e>0?rearAng:ang;
      if(item.e<0)item.knuckle.rotation.y=steer;
    }
    pulse=max(pulse*Math.exp(-dt*6),clamp(actor.impact||0));
    nod+=(-.009*Number(brake)+.002*clamp((actor.accel||0)*.15,-1,1)-nod)*f;
    heave+=(-.007*clamp(abs(speed)*.02)-.017*pulse+.001*sin(ang*.12)*clamp(abs(speed)*.16)-heave)*f;
    shell.position.y=heave;shell.rotation.x=nod;
    if(driver)driver(actor,driving,dt,steer);
    if(driverRig)driverRig.update?.(actor,view,dt,steer);
    spec?.animate?.(shell,actor,dt,view);
  }
  function setColor(hex){paint.color.set(hex)}
  update();
  const hood=spec?.hoodAnchor||{x:0,y:ev?1.078:rs?.89:.962,z:ev?-1.24:rs?-.99:-.98};
  G.WBSupercarFinish?.apply({root,model,lite,T});
  return {root,cockpit:{x:cockpit.x*sx,y:cockpit.y*sy,z:cockpit.z*sz},hood,update,setColor,driverRig};
}
// Driver-only geometry lives inside the opaque fastback. Dynamic LCD is updated only
// when the cockpit is selected. All marks are drawn locally, with no external fonts.
function inside(shell,cockpit,M,cap,rail,ev,rs,open,model,spec){
  const board=group(shell,'driver interior'),D=new Batch(board),both=[-1,1],x0=cockpit.x;
  const leather=finish(ev?0x2b3139:rs?0x13191b:0x20252b,.05,.71,{envMapIntensity:.56});
  const felt=finish(0x0d1015,.03,.87,{envMapIntensity:.4});
  const black=finish(0x0b0d11,.23,.4,{envMapIntensity:.34});
  const silver=finish(0x8c98a6,.62,.38);
  const stitch=finish(ev?0xffce55:rs?0x48ccae:0xc27642,.07,.54);
  const neon=new T.MeshBasicMaterial({color:ev?0x4cedf3:rs?0xff8d46:0xe4fc91,toneMapped:false,side:T.DoubleSide});
  const {trim,ink,bright,satin}=M;
  // Soft headliner on the inner glass aperture and full-depth dashboard pad.
  if(!open)D.grid(felt,24,8,(u,v)=>cap(lerp(-.23,rs?.453:.55,v),2*u-1,-.015));
  D.pipe(black,series(31,t=>cap(-.232,2*t-1,-.009)),.015,7);
  for(const s of both){
    const path=series(24,t=>lerp(-.986,open?-.233:.35,t));
    const liner=(z,t,x)=>rail(s,z,t*(open?1-.812*sm(-.666,-.233,z):1),x);
    D.rows(felt,path.map(z=>[liner(z,.002,-.019),liner(z,.104,.011),liner(z,.156,.013)]));
    D.pipe(leather,path.map(z=>liner(z,.066,-.016)),.025,9);
    D.pipe(black,path.map(z=>liner(z,.156,.012)),.015,7);
    if(open)D.orb(felt,...cap(-.234,s,-.007),.032,.033,.03,12);
    const p=series(11,t=>lerp(-.961,-.668,t));
    D.rows(felt,p.map(z=>[rail(s,z,.124,-.011),rail(s,z,1)]));
    if(ev||rs){
      const q=rail(s,-.979,.076,-.01);
      D.pipe(felt,[q,[s*.73,.794,-.801],[s*.762,.757,-.611]],.039,8);
      D.panel(felt,[q,[s*.695,.742,-.829],[s*.774,.749,-.587],rail(s,-.658,.94,-.02)])
    }
    D.box(leather,s*(rs?.706:.731),rs?.539:.58,-.021,.087,rs?.31:.343,1.61);
    if(!open)D.box(ink,s*(rs?.732:.765),rs?.724:.778,-.064,.076,.03,1.49);
    D.pipe(satin,[[s*.706,.77,-.713],[s*.705,.749,-.583],[s*.699,.687,.15]],.007,6);
    if(!open)D.pipe(black,[[s*.723,.822,-.771],[s*.762,.817,-.31],[s*.771,.813,.21]],.015,7)
  }
  for(const m of [leather,black,silver,felt]){
    m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <output_fragment>','outgoingLight*=.48;\n#include <output_fragment>')};
  }
  for(const s of both) {
    const start=rail(s,-.917,.26,-.022);
    D.panel(felt,[start,[s*.75,.781,-.902],[s*.719,.778,-.661],[s*.706,.842,-.676]]);
    if(!open)D.pipe(black,[[s*.757,.787,-.865],[s*.747,.797,-.692],[s*.745,.785,-.476],[s*.75,.775,.26]],.021,10)
  }
  const pad=series(41,t=>2*t-1);
  const dash=(t,u)=>[.818*t,.792+.012*cos(t*PI)-.049*u*u+.022*sm(.72,.10,u),
                       -.98+.51*u+.151*t*t*u];
  D.rows(leather,pad.map(t=>[0,.2,.5,.72,.91,1].map(u=>dash(t,u))));
  D.rows(felt,pad.map(t=>{const a=dash(t,1);return [a,[a[0],.711,a[2]+.018],[a[0],.676,a[2]+.008],[a[0],.412,a[2]+.022]]}));
  D.pipe(ink,pad.map(t=>dash(t,.94)),.0085);
  D.pipe(stitch,pad.map(t=>dash(t,.88)),.0017,5);
  D.pipe(silver,pad.map(t=>{const a=dash(t,1);return [a[0],.746,a[2]+.006]}),.0052);
  // Defroster seams and twin cowl ventilators.
  for(const side of both)for(let j=0;j<4;j++){
    D.pipe(ink,series(15,t=>dash(side*(.069+.64*t),.229+.033*j)),.0034,5)
  }
  // Dash pod: scalloped cowl, bevel framing, LCD and paddle shifters.
  const pod=series(35,t=>t*2-1);
  function arch(t,u){return [x0+.212*t,.897-.087*t**4-.078*u*u,-.491-.313*u-.021*t*t]}
  D.rows(leather,pod.map(t=>[0,.11,.27,.48,.67,.834,1].map(u=>arch(t,u))));
  D.pipe(felt,pod.map(t=>arch(t,0)),.014,8);
  D.pipe(stitch,pod.map(t=>arch(t,.12)),.0016,5);
  D.box(black,x0,.783,-.603,.382,.139,.078);
  const display=makeCanvas(768,272),g=display.getContext('2d'),texture=tex(display);
  texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const screen=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  plane(board,screen,.369,.131,x0,.795,-.531,-.335);
  if(!ev)for(const dx of [-.112,.112]){
    const bezel=series(52,t=>[x0+dx+.0629*cos(TAU*t),.795+.0596*sin(TAU*t),-.529-.0207*sin(TAU*t)]);
    D.pipe(silver,bezel,.0015,6);
  }
  const rim=series(41,t=>{const q=t*TAU;return [x0+.193*Math.sign(cos(q))*abs(cos(q))**.37,.794+.072*Math.sign(sin(q))*abs(sin(q))**.56,-.539-.023*Math.sign(sin(q))*abs(sin(q))**.56]});
  D.pipe(satin,rim,.0044,6);
  function vent(x,y,z,r){
    D.orb(felt,x,y,z,r,r,.026,18);
    const circle=d=>series(27,t=>[x+d*cos(TAU*t),y+d*sin(TAU*t),z+.024]);
    D.pipe(black,circle(r),.009,6);
    D.pipe(silver,circle(r*.92),.0035,6);
    for(let j=-2;j<=2;j++){
      let a=j*r*.27,b=sqrt(r*r-a*a)*.83;
      D.pipe(satin,[[x-b,y+a,z+.029],[x+b,y+a,z+.029]],.0035);
    }
    D.pipe(black,[[x-.008,y,z+.031],[x+.008,y,z+.031]],.008,6)
  }
  if(ev){
    D.box(black,.063,.722,-.397,.34,.196,.025);
    const c=makeCanvas(480,244),k=c.getContext('2d');
    k.fillStyle='#0f202d';k.fillRect(0,0,480,244);
    k.fillStyle='#bdfff2';k.font='italic bold 41px Arial';k.fillText('LEVIN  /  E3',23,65);
    k.fillStyle='#9aaeba';k.font='bold 25px Arial';k.fillText('TRI-MOTOR   AWD',24,111);
    for(let i=0;i<29;i++){k.fillStyle=i%4===0?'#eff9dd':'#4ccae3';k.fillRect(24+i*15,176-26*cos(i*.415),9,53+26*cos(i*.415))}
    plane(board,new T.MeshBasicMaterial({map:tex(c),toneMapped:false}),.317,.163,.063,.726,-.382);
    D.box(black,-.655,.743,-.383,.167,.036,.024);
    D.box(silver,-.656,.748,-.37,.157,.004,.004)
  }else{  vent(-.638,.711,-.382,.055);vent(-.033,.738,-.422,.059);vent(.119,.738,-.422,.059);}
  D.box(black,.046,.603,-.413,.309,.125,.039);
  D.pipe(neon,[[.219,.748,-.44],[.43,.746,-.407],[.689,.741,-.351]],.0018,5);
  D.box(felt,x0,.646,-.419,.159,.17,.215);
  for(const s of both){
    const x=x0+s*.138;
    D.pipe(satin,[[x,.706,-.39],[x,.805,-.39],[x,.872,-.42]],.014,8);
    D.box(black,x,.852,-.403,.029,.056,.012);
    D.box(bright,x,.86,-.395,.014,.002,.002);
    if(s>0)D.box(bright,x,.86,-.395,.002,.013,.002)
  }
  D.flush(false,false);
  // Raised leather steering wheel, squared lower rim, metallic spokes and thumb rests.
  const wheel=group(board,'steering'),S=new Batch(wheel);wheel.position.set(x0,.767,-.316);
  wheel.rotation.order='XYZ';wheel.rotation.x=-.208;
  const ring=(t,d=0,z=0)=>{
    const a=TAU*t;return [(.181+d)*cos(a),ev?clamp((.177+d)*sin(a),-.143-d,.167+d):rs?(.176+d)*sin(a):max(-.154-d,(.181+d)*sin(a)),z]
  };
  const leatherPath=series(85,t=>ring(t));
  S.pipe(leather,leatherPath,.020,12);
  S.pipe(stitch,series(85,t=>ring(t,-.013,.0151)),.0012,5);
  S.pipe(finish(ev?0xffb721:rs?0x2ec6b0:0xf04429,.08,.57),series(9,t=>ring(.243+.014*t)),.0209,12);
  S.orb(black,0,-.004,.003,.082,.064,.039,22);
  S.orb(leather,0,-.004,.017,.073,.056,.031,22);
  for(const s of both){
    S.pipe(bright,[[0,-.002,.05],[s*.029,.016,.046],[s*.013,.001,.049],[0,-.009,.051]],.0036,7);
    S.orb(black,s*.12,.011,-.003,.063,.029,.016,16);
    S.orb(satin,s*.123,-.006,.008,.06,.017,.009,16);
    S.pipe(silver,[[s*.08,.026,.006],[s*.144,.03,.008],[s*.166,.053,.008]],.006,7);
    S.pipe(satin,[[s*.035,-.042,.01],[s*.047,-.102,.002],[s*.064,-.155,-.007]],.012,7);
    S.orb(leather,s*.166,.04,.003,.018,.057,.021,16);
    S.orb(black,s*.112,.011,.013,.03,.018,.008,12);
    S.orb(silver,s*.118,.012,.022,.006,.006,.004,10);
    for(let a of [-1,1])S.box(silver,s*.098,.009+a*.005,.021,.007,.0015,.002);
  }
  S.flush(false,false);
  const write=(text,x,y,size,color,font='Arial')=>{
    g.fillStyle=color;g.font='bold '+size+'px '+font;g.textAlign='center';g.fillText(text,x,y)
  };
  // Analogue instrument faces are drawn once. Only the actual two needles,
  // gear, telltales and digital odometer panel move on the 25 Hz refresh.
  const faces=ev?null:makeCanvas(768,272);
  const dials=[{x:151,y:136,max:8,n:8,unit:'× 1000',warn:6.5},{x:617,y:136,max:280,n:14,unit:'km/h',warn:999}];
  const sweep=t=>PI*(.766+1.468*clamp(t));
  if(faces){
    const k=faces.getContext('2d');
    const grad=k.createLinearGradient(0,0,0,272);grad.addColorStop(0,'#19212a');grad.addColorStop(.48,'#030609');grad.addColorStop(1,'#11161a');
    k.fillStyle=grad;k.fillRect(0,0,768,272);
    for(const {x,y,max,n,unit,warn} of dials){
      k.save();k.translate(x,y);
      const radial=k.createRadialGradient(0,0,0,0,0,129);
      for(const [r,col] of [[0,'#101921'],[.48,'#0d1216'],[.776,'#05070b'],[.872,'#121b22'],[.895,'#4a5662'],[.917,'#10191f'],[.931,'#98aebc'],[.946,'#505f68'],[.956,'#e8f2f5'],[.966,'#8594a1'],[.993,'#192029'],[1,'#121a20']])radial.addColorStop(r,col);
      k.fillStyle=radial;k.beginPath();k.arc(0,0,129,0,TAU);k.fill();
      k.lineCap='round';k.textAlign='center';k.textBaseline='middle';
      for(let i=0;i<=n*5;i++){
        const t=i/(n*5),angle=sweep(t),c=cos(angle),s=sin(angle),major=i%5===0,red=t*max>=warn;
        const r=major?92:103;
        k.strokeStyle=red?'#f14731':major?'#fff':'#a7b7be';k.lineWidth=major?3.6:1.66;
        k.beginPath();k.moveTo(111*c,111*s);k.lineTo(r*c,r*s);k.stroke();
        if(major){k.fillStyle=red?'#fb5345':'#f8fdff';k.font='bold '+(n===8?'21':'15')+'px Arial';k.fillText(Math.round(t*max),76*c,76*s)}
      }
      k.fillStyle='#b5bdc3';k.font='bold 15px Arial';k.fillText(unit,0,61);k.restore();
    }
    k.fillStyle='#7a909c';k.font='italic 700 15px Arial';k.textAlign='center';
    k.fillText(spec?.plate||(rs?'SWIFT    /    SPORT':'TIDERAY    /    GT'),383,35);
    k.fillStyle='#273841';k.fillRect(295,47,178,2);
  }
  function needle(dial,value){
    g.save();g.translate(dial.x,dial.y);g.rotate(sweep(value/dial.max));
    g.shadowColor='rgba(255,51,20,.73)';g.shadowBlur=5;g.fillStyle='#ff432d';
    g.beginPath();g.moveTo(107,-1.1);g.lineTo(107,1.1);g.lineTo(-20,4.9);g.lineTo(-20,-4.9);g.fill();
    g.shadowBlur=0;g.fillStyle='#febaa8';g.fillRect(9,-.5,93,1);
    for(const [r,c] of [[13,'#0c1217'],[10,'#828991'],[8,'#283038']]){g.beginPath();g.arc(0,0,r,0,TAU);g.fillStyle=c;g.fill()}
    g.restore();
  }
  let previous='',wait=0;
  function readouts(a,dt){
    const speed=Math.round(abs(a.speed||0)*3.6),gear=a.gear<0?'R':String(a.gear||1),rpm=clamp(a.rpm||950,0,8000);
    const stage=Math.round(48*rpm/8000),hot=stage>40,key=[speed,gear,ev?stage:Math.round(rpm/40),a.brake>.05,a.slip>.17,ev?Math.round(100*(a.power||0)):0,ev?Math.round(100*(a.regen||0)):0].join(',');
    wait-=dt;if(key===previous||wait>0)return;previous=key;wait=.04;
    g.fillStyle='#070b10';g.fillRect(0,0,768,272);
    const lime=hot?'#ff7547':'#cafa60',muted='#8392a2',white='#f6f9fe';
    if(ev){
      const regen=clamp(a.regen||0),power=clamp(a.power||0),recovery=regen>.01,ratio=recovery?regen:power;
      const cyan=recovery?'#68ed9b':'#53e2f5';
      for(let j=0;j<44;j++){
        g.fillStyle=j/44<ratio?cyan:'#27384a';g.fillRect(104+13*j,42,10,17)
      }
      write(speed,392,177,127,white);write('KM/H',392,211,24,muted);
      write(a.gear<0?'R':'D',583,167,86,cyan);
      write(Math.round(ratio*100)+'%',173,154,51,cyan);write(recovery?'REGEN':'POWER',173,191,24,muted);
      texture.needsUpdate=true;return
    }
    g.drawImage(faces,0,0);
    needle(dials[0],rpm*.001);needle(dials[1],speed);
    write(speed,384,132,83,white);write('KM/H',384,160,17,muted);
    write(gear,384,217,46,hot?'#ff5838':rs?'#66f5d5':'#f8ad4e');
    write(a.brake>.05?'BRAKE':abs(a.slip||0)>.17?'SLIP':'',384,248,19,'#ff6742');
    texture.needsUpdate=true
  }
  return (a,on,dt,steer)=>{
    board.visible=true;
    wheel.rotation.z=steer*5.17;
    if(on||!previous)readouts(a,dt);else wait=0
  }
}
G.WBCar={create};
})(window);