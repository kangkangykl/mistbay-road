/* MISTBAY / Emulsion. Course-local daytime relighting for Three r149.
   Original, course-local data and optional offline HQ material maps. No new
   off-screen passes or network access. The scene's own cubemap sees this sky. */
(function () {
'use strict';
const T=window.THREE;
let state=null;
const rgb=x=>new T.Color(x).convertLinearToSRGB();
const u=v=>({value:v});
function fields(renderer){
 // Seamless signed noise, cloud density and a second independent aggregate channel.
 // No pixel-space random seeds: details remain attached to asphalt while braking.
 const side=512, data=new Uint8Array(side*side*4), broad=new Float32Array(side*side),
       fine=new Float32Array(side*side);let seed=0x689c09;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed>>>8)/16777216}
 for(let oct=0;oct<7;++oct){
  const n=8<<oct, mask=n-1, step=n/side, grid=new Float32Array(n*n);
  for(let i=0;i<grid.length;++i)grid[i]=random()-.5;
  const amp=[.63,.39,.26,.163,.095,.055,.031][oct];
  const detail=[.0,.0,.0,.44,.42,.36,.29][oct];
  for(let y=0,k=0;y<side;y++){
   const py=y*step, j=py|0, v=py-j, fy=v*v*(3.-2.*v), a=j*n,b=((j+1)&mask)*n;
   for(let x=0;x<side;x++,k++){
    const px=x*step, i=px|0, j1=(i+1)&mask,t=px-i,fx=t*t*(3.-2.*t);
    const low=grid[a+i]+fx*(grid[a+j1]-grid[a+i]),
          high=grid[b+i]+fx*(grid[b+j1]-grid[b+i]),
          val=low+(high-low)*fy;
    broad[k]+=amp*val;fine[k]+=detail*val;
   }
  }
 }
 const c=v=>Math.min(255,Math.max(0,128+v*236));
 for(let k=0;k<broad.length;k++){
  data[k*4]=(random()*256)|0;data[k*4+1]=c(broad[k]);data[k*4+2]=c(fine[k]);data[k*4+3]=(random()*256)|0;
 }
 const tex=new T.DataTexture(data,side,side,T.RGBAFormat,T.UnsignedByteType);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
 tex.anisotropy=Math.min(2,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;
 return tex;
}


// Cylinder of distant ridges. Depth is resolved back-to-front, not by duplicating
// a cutout. The radial relief field feeds the rim, asymmetric erosion, snowline,
// forest and illumination. Pixels belong only to this fictional valley.
let summitPixels;
const cw=4096,ch=256;
// Six skyline districts beyond the campus. Bake a low-contrast, angular
// silhouette into this course's own copy of the panorama; a hall or tower
// built by the track always resolves in front of it. No runtime draw calls.
function farCampus(pixels){
 const out=pixels.slice();
 let seed=0x31c69f;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const sat=v=>Math.min(1,Math.max(0,v));
 for(let layer=0;layer<2;layer++){
  for(const [alpha,count,scale] of [[.018,10,1.08],[.153,7,.81],[.36,11,.91],[.547,17,1.00],[.726,12,.82],[.885,14,1.12]]){
   const cx=alpha*cw,density=layer===0?1:.66;
   for(let j=0;j<count*density;++j){
    const r=(j/(count*density-1)-.50)*2;
    const x=Math.round(cx+r*count*11.2+random()*14.9);
    const width=Math.floor(6+(layer?5:1)+random()*12);
    const height=Math.floor((65+scale*(1.-r*r)*(42+84*random()))*(layer?.77:1));
    const tilt=Math.floor(width*(.21+.58*random()));
    const light=Math.sin(Math.PI*2*x/cw)<0;
    const stack=random()>.58, aerial=random()>.78, blue=random()>.49;
    const tone=160+random()*13-23*layer;
    for(let i=0;i<width;++i){
     const cap=height+(stack&&i>1&&i<width-2?6:0)+(aerial&&i===tilt?12:0);
     const face=(i<tilt)===light;
     for(let y=30;y<cap;++y){
      const k=((y*cw)+((i+x)&(cw-1)))*4;
      const fog=sat((y-28)/38)*(layer?.87:.77);
      const row=(y+3)%10<4;
      const windows=y<height-3 && i>0 && i<width-1 && i!==tilt && row;
      const grey=tone+(face?23:-9)+(windows?-6:1)+(y===height-2?14:0)+random()*3;
      const red=grey+(face&&!blue?9:0)-(blue?8:4), green=grey+5, b=grey+(face&&!blue?-6:9);
      out[k]=out[k]*(1.-fog)+red*fog;
      out[k+1]=out[k+1]*(1.-fog)+green*fog;
      out[k+2]=out[k+2]*(1.-fog)+b*fog;
      out[k+3]=Math.max(out[k+3],255*sat((y-28)/38));
     }
    }
   }
  }
 }
 return out;
}
function summits(tex,campus){
 if(!summitPixels){
  const pixels=new Uint8ClampedArray(cw*ch*4),source=tex.image.data;
  const sat=v=>v<0?0:v>1?1:v;
  // Periodic noise keeps the panorama continuous at +/- pi. All periods divide cw.
  const n=(x,y,c=1)=>(source[(((y&511)<<9)+(x&511))*4+c]-128)/128;
  function line(x,y,step,offset=0){
   const t=x/step,i=Math.floor(t),w=t-i;
   const mask=cw/step-1;
   return n((i&mask)+offset,y,0)*(1-w)+n(((i+1)&mask)+offset,y,0)*w;
  }
  for(let j=0;j<3;++j){
   const h=new Float32Array(cw), d=159+j*73;
   for(let i=0;i<cw;++i){
    const x=i+73*j;
    let r=0,amp=51;
    for(let z=0,scale=256;scale>=1;z++,scale>>=1){
     r+=amp*line(x+z*83,d+z*19,scale,z*76);
     amp*=j===0?.594:.548;
    }
    const ridge=(j===0?149:j===1?92:46)+r*(j===0?1:j===1?.90:.48);
    h[i]=Math.min(ch-3,Math.max(12,ridge));
   }
   // The foreground ridges have an uneven conifer fringe. The sun lies at
   // longitude zero, allowing one panorama to track several sun directions.
   for(let i=0;i<cw;++i){
    const peak=h[i], fringe=j?Math.max(0,n(i,d+16,0)+.19)*(j===1?2.05:2.65)*(.75+.57*n(i,d+19)):0;
    const angle=i*Math.PI*2/cw;
    const cross=Math.sin(angle), side=Math.cos(angle);
    const top=Math.floor(peak+fringe);
    const phase=n(i>>1,d+15)*.35;
    for(let y=0,idx=i*4;y<=top;y++,idx+=cw*4){
     const l=peak-y, g=n(i,y), eps=n(i,y,0), f=n(i,y,2);
     // Elongated, slanting strata with smaller fractures in the snow.
     const fold=i+((y*(.175+.21*n(i,d+11))+g*14+f*2+.65*eps)|0);
     const x=fold&(cw-1), erosion=n(fold,y>>2),stone=n(fold*2,(y*1.5)|0,2);
     const steep=(h[(x+5)&4095]-h[(x-5)&4095])*.085+
                 (h[(x+1)&4095]-h[(x-1)&4095])*.091;
     const shade=sat(.47-.28*side+cross*(steep*.53+.46*erosion+.21*stone)+phase);
     const a=shade-.5;
     let r,gc,b,air;
     if(!j){
      const ledge=eps*3.2+f*5.3+stone*7+erosion*8+g*7;
      const snow=sat((y-135+17*g+17*stone-26*Math.abs(steep)+27*erosion+f*21)*.091);
      const light=137+ledge+51*a+snow*(44+20*shade);
      r=light+13*a+3;gc=light+7;b=light-18*a+11;
      air=.05+.47*sat((160-y)/108);
     }else{
      const bronze=sat((erosion+.75*g+f*.42-.29)*2.1);
      const canopy=(fringe>0&&l<0?-9:0)+n(i,y>>2,0)*8.3+g*8+f*9+stone*4;
      const value=(j===1?101:58)+a*44+canopy+bronze*(j===1?8:21);
      r=value-4+a*11+bronze*10;gc=value+7;b=value+(j===1?8:0)-bronze*18-a*12;
      air=(j===1?.12:.085)+(j===1?.344:.174)*sat(1-y/(j===1?109:59));
     }
     const haze=sat(air+.20*Math.pow(Math.max(0,side),4));
     pixels[idx]=r+(198-r)*haze;
     pixels[idx+1]=gc+(200-gc)*haze;
     pixels[idx+2]=b+(202-b)*haze;
     pixels[idx+3]=255;
    }
   }
  }
  // Premultiplied edge texels give clean, subpixel silhouettes at speed.
  summitPixels=new Uint8Array(pixels.buffer);
 }
 const t=new T.DataTexture(campus?farCampus(summitPixels):summitPixels,cw,ch,T.RGBAFormat,T.UnsignedByteType);
 // Deliberately bilinear. atan's branch is a full UV stride even though
 // its adjacent samples meet, so implicit high mip levels draw a vertical seam.
 t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
}


// Low, long winter sunlight through departing rain, an open marine haze,
// or dry alpine air. Bake a compact two-angle colour ramp in display space;
// one fetch per sky pixel. This is an art-directed single-scattering fit.
function skyPlate(cfg){
 const W=128,H=64,data=new Uint8Array(W*H*4);
 const low=rgb(cfg.horizon),high=rgb(cfg.sky),ray=rgb(cfg.sun);
 const [slope,aerosol]=cfg.air||[3.12,.124];
 for(let y=0,i=0;y<H;y++){
  const h=(y/(H-1))**2,f=1-Math.exp(-h*slope);
  for(let x=0;x<W;x++,i+=4){
   const mu=x/(W-1);
   const phase=.70*mu**4+.30*mu**22;
   const haze=aerosol*phase*(1-.22*h);
   const tone=(a,b,c)=>Math.min(255,Math.round((a+(b-a)*f+haze*c*c)*255));
   data[i]=tone(low.r,high.r,ray.r);data[i+1]=tone(low.g,high.g,ray.g);
   data[i+2]=tone(low.b,high.b,ray.b);data[i+3]=255;
  }
 }
 const t=new T.DataTexture(data,W,H,T.RGBAFormat,T.UnsignedByteType);
 t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;
 return t;
}

const skyGLSL=`
uniform sampler2D field;
uniform sampler2D horizon;
uniform vec3 solar;
uniform sampler2D skyPlate;
uniform vec3 cloudLow;
uniform vec3 cloudHigh;
uniform vec3 rimLight;
uniform vec3 mist;
uniform float airTime;
uniform float ridgeScale;
uniform float veil;
varying vec3 dir;
void main(){
 vec3 d=normalize(dir);
 vec2 az=normalize(d.xz+vec2(.00001));
 float s=max(dot(d,solar),0.0),h=max(.0,d.y);
 float facing=max(.0,dot(az,normalize(solar.xz)));
 float angle=atan(az.y*solar.x-az.x*solar.z,dot(az,solar.xz))*.159154942;
 float broad=s*s*s*s, aureole=broad*broad*broad;
 vec3 air=texture2D(skyPlate,vec2((.5+127.*s)/128.,(.5+63.*sqrt(h))/64.)).rgb;
 // Sheared layers of sunlit cloud, each on a separate wind vector.
 vec2 p=(d.xz/(h+.11))*vec2(.193,.255)+vec2(.41,.0);
 vec2 wind=vec2(.00035,.00015)*airTime;
 vec2 q=texture2D(field,p*.47+wind).gb;
 vec2 z=texture2D(field,p+q*.046+wind*1.4).gb;
 vec2 w=texture2D(field,p*1.94+z*.024+wind*1.67).gb;
 float mass=.45*q.x+.37*z.x+.18*w.x+.083*(z.y-.5);
 float spread=smoothstep(.415,.583,mass+veil)*smoothstep(.019,.158,h);
 float edge=texture2D(field,p-.008*solar.xz+q*.046+wind*1.4).g-z.x;
 float light=1.-smoothstep(-.065,.072,edge*.4+mass-.592);
 vec3 puff=mix(cloudLow,cloudHigh,.095+.67*light+.091*z.y);
 // Silver lining on the sun-facing, partially transparent cloud shelf.
 float fringe=spread*(1.-spread)*4.*smoothstep(.12,.75,light);
 vec3 c=mix(air,puff,spread*.89);
 c+=rimLight*((.023+.121*broad)*fringe+.041*aureole*light);
 float disc=smoothstep(.999967,.999989,s);
 float dazzle=disc*3.2+.593*pow(s,960.)+.201*pow(s,125.)+.080*aureole;
 c+=rimLight*dazzle*(1.-.75*spread);
 float y=d.y*2.56/ridgeScale;
 vec4 ranges=texture2D(horizon,vec2(angle,y));
 float backlit=pow(facing,9.);
 ranges.rgb=mix(ranges.rgb,vec3(.98,.817,.646)*ranges.a,
   (.053+.57*backlit)*(.43+.57*smoothstep(-.04,.37,h)));
 c=c*(1.-ranges.a)+ranges.rgb;
 c=mix(mist+vec3(.086,.049,-.005)*backlit,c,smoothstep(-.018,.022,d.y));
 // The display framebuffer wants sRGB; reflection probes need linear radiance.
 gl_FragColor=vec4(pow(max(c,vec3(.0)),vec3(2.2)),1.);
 #include <encodings_fragment>
}`;
const waterGLSL=`
varying vec3 pos;
uniform float time;
uniform sampler2D field;
uniform vec3 solar;
uniform vec3 deepWater;
uniform vec3 shallowWater;
uniform vec3 waterKey;
uniform vec3 mist;
void main(){
 vec3 eye=cameraPosition-pos;
 float depth=max(length(eye),.03);vec3 v=eye/depth;
 vec2 q=pos.xz*vec2(.018,.086);
 vec2 wave=texture2D(field,q+time*vec2(.0015,-.005)).gb-.5;
 // Cross the short wave train with the swell to avoid parallel bands.
 vec2 crossSea=mat2(.866,.5,-.5,.866)*pos.xz;
 vec2 riff=texture2D(field,crossSea*vec2(.073,.228)+wave*.042-time*vec2(.003,.011)).gb-.5;
 riff*=1.-.74*smoothstep(55.,245.,depth);
 vec2 chop=texture2D(field,q*vec2(.24,.29)+time*vec2(.0012,.001)).gb-.5;
 vec3 n=normalize(vec3(wave.x*.144+riff.y*.23+chop.x*.15,1.,wave.y*.19+riff.x*.32+chop.y*.16));
 float facing=clamp(dot(v,n),.0,1.);
 float approx=1.-facing;
 float edge=approx*approx;
 vec3 c=mix(deepWater,shallowWater,.70*edge);
 c=mix(c,mist,.31*edge*edge*approx);
 c*=.99+.27*chop.x+.12*riff.x+.17*wave.y;
 float glow=max(.0,dot(reflect(-v,n),solar));
 c+=.046*(riff.x+chop.y)+.038*wave.x;
 c+=waterKey*(.29*pow(glow,26.)+1.6*pow(glow,331.));
 float sparkle=smoothstep(.17,.49,wave.y*.49+riff.x*.62+chop.y*.32);
 c+=waterKey*(sparkle*approx*.105)*(1.-smoothstep(50.,265.,depth));
 c=mix(c,mist,smoothstep(83.,575.,depth));
 gl_FragColor=vec4(pow(max(c,vec3(.0)),vec3(2.2)),1.);
 #include <encodings_fragment>
}`;


// A second shadow map would be expensive for the wide roads. Bake only the
// foliage coverage once in the sunlight's oblique projection. Real PCF takes
// precedence nearby. Low quality and distant stretches retain filtered shadows
// without a camera-dependent shadow pass or any extra draw calls.
function softCover(root,S,id){
 const box=id==='campus'?[-122,-456,1824]:id==='coast'?[-258,-1510,2154]:id==='ridge'?[-343,-1179,1664]:[-218,-1013,1490];
 const N=1024,step=N/box[2],a=S.sunDir.x/S.sunDir.y,b=S.sunDir.z/S.sunDir.y;
 const surface=document.createElement('canvas');surface.width=surface.height=N;
 const ctx=surface.getContext('2d',{willReadFrequently:true});
 const reductions=new Map();
 function getAtlas(map){
  if(reductions.has(map))return reductions.get(map);
  const t=document.createElement('canvas');t.width=256;t.height=Math.max(1,Math.round(map.height*256/map.width));
  const g=t.getContext('2d');g.imageSmoothingQuality='high';
  g.drawImage(map,0,0,t.width,t.height);reductions.set(map,t);return t;
 }
 root.traverse(o=>{
  const m=o.material,src=m?.map?.image;
  if(!(m?.alphaTest>.20)||!src||src.width<1024||src.height<512||!src.getContext||!o.geometry?.attributes?.uv)return;
  const p=o.geometry.attributes.position.array,v=o.geometry.attributes.uv.array;
  const mini=getAtlas(src),w=mini.width,h=mini.height;
  for(let i=0,j=0;i+11<p.length;i+=12,j+=8){
   if(p[i+7]-p[i+1]<2.5)continue;
   const x=(p[i]-p[i+1]*a-box[0])*step,y=(p[i+2]-p[i+1]*b-box[1])*step;
   const bx=(p[i+3]-p[i+4]*a-box[0])*step-x,by=(p[i+5]-p[i+4]*b-box[1])*step-y;
   const vx=(p[i+9]-p[i+10]*a-box[0])*step-x,vy=(p[i+11]-p[i+10]*b-box[1])*step-y;
   if(Math.abs(bx*vy-by*vx)<1)continue;
   const width=w*(v[j+2]-v[j]), height=h*(v[j+7]-v[j+1]);if(width<=0||height<=0)continue;
   ctx.setTransform(bx,by,-vx,-vy,x+vx,y+vy);
   ctx.drawImage(mini,w*v[j],(1-v[j+7])*h,width,height,0,0,1,1);
  }
 });
 // Hero trees use leaf clusters, not flat tree cutouts. Add a translucent,
 // tapered umbra to the same atlas to keep their shadow on low settings.
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(0,0,0,.25)';
 root.traverse(o=>{
  const trees=o.userData?.districts?.nearTrees;if(!trees)return;
  for(const p of trees){
   const f=p.h*step, spread=f*(p.kind===1?.159:.195);
   const x0=(p.x-p.y*a-box[0])*step,y0=(p.z-p.y*b-box[1])*step;
   for(let i=0;i<5;++i){
    const q=.367+i*.135,rr=spread*(1.26-i*.168);
    ctx.beginPath();ctx.arc(x0-f*q*a,y0-f*q*b,rr,0,Math.PI*2);ctx.fill();
   }
  }
 });
 S.coverST=new T.Vector3(1/box[2],-box[0]/box[2],-box[1]/box[2]);
 const atlas=new T.CanvasTexture(surface);atlas.flipY=false;
 atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;
 return atlas;
}


// 雨霁 / A small, deterministic film field in road space. Channels R and G
// are opposite shoulders, 3.28 cm x 8.30 cm per texel. Both the fragment
// program and the tyre mist read the same immutable footprint (no changes
// to traction). Its own mip chain keeps thin pools attached at travel speed.
const WW=64,WH=4096;
function makeFilm(noise){
 const data=new Uint8Array(WW*WH*4),n=noise.image.data;
 const sat=t=>Math.min(1,Math.max(0,t));
 function layer(x,y,c){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,
    a=(i&511)*4+c,b=((i+1)&511)*4+c,p=(j&511)*2048,q=((j+1)&511)*2048;
  return ((1-v)*(n[p+a]+u*(n[p+b]-n[p+a]))+v*(n[q+a]+u*(n[q+b]-n[q+a])))/255-.5;
 }
 for(let y=0;y<WH;y++){
  const s=80+(y+.5)*340/WH,transition=sat(Math.min(s-80,420-s)*.5);
  for(let side=0;side<2;side++){
   const off=side*147.71;
   const sweep=.125*Math.sin(.73*s+off)+.086*Math.cos(s*.27-off);
   const sweep2=.36*Math.cos(.31*s+off)+.47*Math.sin(s*.55-off);
   for(let x=0;x<WW;x++){
    const d=(x+.5)/WW,warp=d+sweep*.47;
    const dip=layer(warp*57+off,s*6.27+off,1)*1.44+layer(d*105,s*13.5-off,1)*.46;
    const gutter=1.-Math.min(1.,Math.abs(warp-.62)*1.83);
    const rill=layer(d*62+off,s*5.85,2);
    const height=(dip+.18*sweep2+.39*gutter+.31*rill-.273);
    const fluid=sat(.5+height*4.28);
    const lip=sat(Math.min(d,1.-d)*14.);
    data[(y*WW+x)*4+side]=Math.round(fluid*fluid*(3.-2.*fluid)*lip*transition*255);
   }
  }
 }
 const tex=new T.DataTexture(data,WW,WH,T.RGBAFormat,T.UnsignedByteType);
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;return tex;
}
function wetAt(s,d){
 if(!state?.film||!Number.isFinite(s+d)||s<=80||s>=420||Math.abs(d)<=3.4||Math.abs(d)>=5.5)return 0;
 const x=(Math.abs(d)-3.4)*WW/2.1-.5,y=(s-80)*WH/340-.5;
 const i=Math.floor(x),j=Math.floor(y);if(i<0||j<0||i>=WW-1||j>=WH-1)return 0;
 const a=state.film.image.data,k=(j*WW+i)*4+(d>0?1:0),l=k+WW*4;
 const b=a[k]+(x-i)*(a[k+4]-a[k]);
 return (b+(y-j)*(a[l]+(x-i)*(a[l+4]-a[l])-b))/255;
}

// Shared rough pavement. The low frequencies live in world coordinates and
// the aggregate runs along the ribbon, so a 48m lane tile never defines the wetness.
const roadVars=`
uniform sampler2D bedNoise;
uniform sampler2D canopyMask;
uniform vec3 canopyST;
uniform vec4 bodyXZ;
uniform vec4 wheelState;
uniform vec3 keyDirection;
uniform vec3 finishTint;
uniform vec3 filmSettings; // tile length in metres, available moisture, wet reflection budget
uniform sampler2D roadFilm;
uniform vec3 filmSky;
varying vec3 bedPos;
vec2 axleSpace(vec2 w){
 return vec2(dot(w,bodyXZ.zw),dot(w,vec2(-bodyXZ.w,bodyXZ.z)));
}
`;
const roadAlbedo=`
 float rangeM=length(vViewPosition);
 // Read the road earlier; broad aggregate extends ahead but is still mip-filtered.
 float detail=.62*(1.0-smoothstep(7.5,30.0,rangeM))+.38*(1.0-smoothstep(12.0,56.0,rangeM));
 float blur=wheelState.z*detail;
 vec2 bands=texture2D(bedNoise,bedPos.xz*vec2(.014,.012)).gb;
 vec2 street=vec2((vUv.x-.5)*12.,vUv.y*filmSettings.x);
 float lateral=abs(street.x);
 vec4 flakes=texture2D(bedNoise,street*vec2(.292,.276),blur*.64);
 float unmarked=1.-smoothstep(.157,.39,max(diffuseColor.r,diffuseColor.g));
 float trackwear=abs(abs(lateral-2.73)-.81);
 float rut=(1.-smoothstep(.08,.32,trackwear+.058*(bands.y-.5)))*(.66+.35*bands.x);
 float crown=(1.-smoothstep(.05,.45,abs(lateral-5.87)))*.17;
 float grain=(flakes.r-.5)*.59+(flakes.b-.5)*.4;
 float pool=0.;
 if(filmSettings.y>.0){
  vec2 roadUV=vec2((lateral-3.4)/2.1,(street.y-80.)/340.);
  vec2 stream=texture2D(roadFilm,roadUV).rg;
  float mask=mix(stream.x,stream.y,step(.0,street.x));
  float hardEdge=smoothstep(3.4,3.53,lateral)*(1.-smoothstep(5.38,5.5,lateral));
  float span=smoothstep(80.,82.,street.y)*(1.-smoothstep(418.,420.,street.y));
  pool=clamp(mask*(1.+grain*.41),0.,1.)*hardEdge*span*unmarked*filmSettings.y;
 }
 float linen=1.-smoothstep(.14,.34,lateral);
 vec3 travelled=vec3(.047,.048,.051)*(.76+.44*bands.x-rut*.14-crown);
 vec3 stone=mix(diffuseColor.rgb*vec3(.77,.685,.606),travelled,.50+.14*blur);
 stone*=.83+grain*detail+.30*bands.g;
 vec3 enamel=mix(vec3(.78,.755,.675),vec3(.88,.514,.104),linen);
 float chip=smoothstep(.35,.62,.29*flakes.b+.58*bands.g+.13*flakes.r);
 enamel*=mix(.42,1.,chip)*(.84+flakes.g*.27);
 diffuseColor.rgb=mix(mix(enamel*.70,diffuseColor.rgb*.89,.5),stone*.82,unmarked);
 float fpatch=smoothstep(.19,.77,bands.x*.57+.43*flakes.g);
 // Cap distant texture contrast, not merely the normal amplitude.
 float roughBase=clamp(.545+.355*roughnessFactor-.068*fpatch-.072*rut+grain*.24*detail,.51,.93);
 roughnessFactor=mix(.73,roughBase,unmarked);
 // Perturb only the lighting normal. Shadow bias and the geometry normal
 // must stay smooth, or the near-field aggregate swims during high-speed turns.
 vec2 micro=(flakes.ra-.5)*(.127+fpatch*.055)*detail;
 normal=normalize(normal+mat3(viewMatrix)*vec3(micro.x,0.,micro.y));
 if(filmSettings.y>.0){
  diffuseColor.rgb*=mix(vec3(.87,.933,.989),vec3(.28,.33,.42),pool);
  normal=normalize(mix(normal,normalize(vNormal),pool*.82));
  roughnessFactor=mix(roughnessFactor,.185+.08*bands.y,pool);
 }
`;
const roadLight=`
 // Dry aggregate has a wide, faint grazing response, not a mirror. Keep the
 // printed markings legible even when facing straight into low sun.
 vec3 roadSpec=totalSpecular*(.42-.14*unmarked);
 roadSpec=roadSpec/(1.+roadSpec*10.2);
 outgoingLight=totalDiffuse+roadSpec+totalEmissiveRadiance;
 vec2 solarCast=keyDirection.xz/keyDirection.y;
 vec2 atlasUV=(bedPos.xz-bedPos.y*solarCast)*canopyST.x+canopyST.yz;
 float shade=texture2D(canopyMask,atlasUV).a;
 float lateShade=1.-wheelState.w*(1.-smoothstep(27.,61.,rangeM));
 outgoingLight*=mix(vec3(1.),vec3(.38,.49,.63),shade*lateShade*smoothstep(.007,.034,totalDiffuse.g));
 // A road-local water meniscus, with a low-frequency proxy for foliage
 // occluding the reflected sky. No second camera or screen-space history.
 if(pool>.002){
  vec3 V=normalize(cameraPosition-bedPos);
  float grazing=1.-clamp(V.y,.0,1.);
  float fresnel=.042+.87*pow(grazing,4.);
  vec3 sheen=filmSky;
  if(filmSettings.z>.5){
   vec2 mirror=-V.xz*(5.1/max(.18,V.y))+(bands-.5)*2.5;
   vec2 maskUV=atlasUV+(mirror-5.1*solarCast)*canopyST.x;
   float occlusion=texture2D(canopyMask,maskUV).a;
   sheen=mix(sheen,vec3(.040,.056,.052),min(1.,occlusion*1.53));
   float spec=max(.0,dot(reflect(-V,vec3(.0,1.,.0)),keyDirection));
   sheen+=vec3(.77,.45,.213)*pow(spec,68.)*(1.-occlusion*.82);
  }
  float breadth=(.45+.51*bands.y)*(.84+.22*flakes.y);
  vec3 lobe=totalSpecular/(.62+3.*totalSpecular);
  outgoingLight+=pool*(sheen*(.323*fresnel*breadth)+lobe*.35);
 }
 vec2 localCar=axleSpace(bedPos.xz-bodyXZ.xy);
 vec2 hull=abs(localCar);hull.y/=wheelState.x;
 if(max(hull.x,hull.y)<8.){
  vec3 eye=normalize(cameraPosition-bedPos);
  if(wheelState.w<.5){
   vec2 slant=axleSpace(solarCast);
   float y=clamp(-dot(localCar,slant)/max(dot(slant,slant),.01),.0,1.16);
   vec2 hullCast=abs(localCar+slant*y);
   float shadow=1.-smoothstep(.79,1.09,max(hullCast.x,hullCast.y/(wheelState.x*(2.24-.64*y))));
   outgoingLight*=mix(vec3(1.),vec3(.36,.43,.59),shadow);
  }
  float edge=clamp(1.-abs(eye.y),.0,1.);
  vec2 echo=axleSpace(bedPos.xz-bodyXZ.xy-eye.xz*(.47/max(.22,eye.y)));
  echo.y/=wheelState.x;
  float under=1.-smoothstep(.75,1.34,max(hull.x,hull.y*.455));
  float base=1.-smoothstep(.54,1.95,max(hull.x,hull.y*.487));
  vec2 rim=abs(echo);
  float trace=1.-smoothstep(.73,1.46,max(rim.x,rim.y*.464));
  float scatter=(.60+flakes.y*.39)*(.33+fpatch*.67);
  outgoingLight*=1.-.31*under-.15*base;
  outgoingLight+=finishTint*(.016*trace*scatter*edge);
  float light=exp2(-5.*(rim.x-.61)*(rim.x-.61)-1.50*(rim.y-2.27)*(rim.y-2.27));
  vec3 lamp=mix(vec3(.020,.021,.025),vec3(.018+.211*wheelState.y,.0027,.001),step(0.,echo.y));
  outgoingLight+=lamp*(light*edge*scatter);
 }
`;
function pavement(m,S){
 m.envMapIntensity=.24;m.metalness=.003;
 // The pipeline supplies per-track maps; retain the procedural fallback
 // on constrained GPUs and never dispose a texture belonging to the scene.
 if(window.WBFlagshipAssets?.road&&S.modern){
  const maps=window.WBFlagshipAssets.road(T);
  if(maps?.normalMap?.isTexture&&maps?.roughnessMap?.isTexture){
   if(m.roughnessMap!==maps.roughnessMap)m.roughnessMap?.dispose();
   m.normalMap=maps.normalMap;m.roughnessMap=maps.roughnessMap;
   m.normalScale.set(.35,.35);S.roadNormal=m.normalScale;
  }
 }
 const wet=S.film?Math.max(0,Math.min(1,(m.userData.wbWetness??.30)/.30)):0;
 S.filmSettings.y=wet;
 m.customProgramCacheKey=()=> 'emulsion-dawn-r12';
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   bedNoise:u(S.noise),bodyXZ:u(S.pose),wheelState:u(S.wheel),finishTint:u(S.paint),
   keyDirection:u(S.sunDir),canopyMask:u(S.cover),canopyST:u(S.coverST),
   filmSettings:u(S.filmSettings),roadFilm:u(S.film||S.noise),filmSky:u(new T.Color(S.cfg.fill))
  });
  shader.vertexShader='varying vec3 bedPos;\n'+shader.vertexShader
    .replace('#include <project_vertex>', '#include <project_vertex>\n bedPos=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=roadVars+shader.fragmentShader
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'+roadAlbedo)
    .replace('#include <output_fragment>', roadLight+'\n#include <output_fragment>');
 };
 m.needsUpdate=true;
}


// Reuse the road canopy atlas on upward-facing terrain. Sample it in
// the sun projection at the actual ground height, including hillside roads.
function groundShade(m,S){
 const prev=m.onBeforeCompile;
 m.customProgramCacheKey=()=> 'mistbay-ground-cover-1';
 m.onBeforeCompile=function(shader,renderer){
  prev.call(this,shader,renderer);
  Object.assign(shader.uniforms,{groveAtlas:u(S.cover),groveST:u(S.coverST),
    groveSun:u(S.sunDir),groveShadow:u(S.wheel)});
  shader.vertexShader='varying vec3 grovePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\ngrovePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader=`varying vec3 grovePoint;
   uniform sampler2D groveAtlas;
   uniform vec3 groveST,groveSun;
   uniform vec4 groveShadow;
  `+shader.fragmentShader.replace('#include <output_fragment>',`
   vec2 landUV=(grovePoint.xz-grovePoint.y*groveSun.xz/groveSun.y)*groveST.x+groveST.yz;
   float footprint=texture2D(groveAtlas,landUV).a;
   float weight=smoothstep(.015,.055,min(min(landUV.x,landUV.y),min(1.-landUV.x,1.-landUV.y)));
   float fade=1.-groveShadow.w*(1.-smoothstep(32.,65.,length(cameraPosition-grovePoint)));
   float up=abs(dot(normal,vec3(viewMatrix[1].xyz)));
   outgoingLight*=mix(vec3(1.),vec3(.51,.61,.73),footprint*weight*fade*smoothstep(.48,.94,up));
   #include <output_fragment>`);
 };
 m.needsUpdate=true;
}
const daylight={
 campus:{source:[-.865,.302,.383],sun:0xffe2bf,power:3.10,exposure:.958,
      sky:0x266c9e,horizon:0xf6e8d6,fill:0xc9e2ff,bounce:0x908374,level:.91,
      fog:0x9cabb5,near:10,far:865,scale:.238,veil:-.035,deep:0x163f4b,water:0x8db1be,
      air:[4.83,.157],clouds:[0x7b899c,0xffe6c3,0xffc47d]},
 bay:{source:[-.84,.372,-.425],sun:0xffdfb6,power:2.96,exposure:.92,
      sky:0x43698a,horizon:0xf6eadb,fill:0xc5d4e7,bounce:0x978171,level:.78,
      fog:0x748684,near:14,far:835,scale:.902,veil:-.012,deep:0x173c43,water:0x81a6ac},
 coast:{source:[.755,.476,-.505],sun:0xffead1,power:2.66,exposure:.953,
      sky:0x275e8c,horizon:0xe4f0f1,fill:0xc7e4f4,bounce:0x928471,level:.81,
      fog:0x91b1bd,near:22,far:951,scale:.46,veil:-.054,deep:0x104b61,water:0x7cb5c8,
      air:[4.13,.127],clouds:[0x899eae,0xfefdf2,0xffe8c6]},
 ridge:{source:[-.79,.326,-.518],sun:0xffd49e,power:3.18,exposure:.937,
      sky:0x354e6e,horizon:0xf5dfc6,fill:0xbdd8ff,bounce:0x8e7b65,level:.80,
      fog:0x758492,near:15,far:848,scale:1.031,veil:-.006,deep:0x233b42,water:0x738a92,
      air:[4.55,.123],clouds:[0x8793a2,0xfde9d5,0xffcc91]}
};
function dispose(){
 if(!state)return;
 state.film?.dispose();state.cover?.dispose();state.noise.dispose();state.summits.dispose();
 state.plate.dispose();state=null;
}
function mount({id,courseGroup,renderer,scene,sun,track}){
 dispose();
 const cfg=daylight[id]||daylight.bay;
 const noise=fields(renderer),sunDir=new T.Vector3(...cfg.source).normalize();
 const S=state={cfg,noise,summits:summits(noise,id==='campus'),sunDir,sun,pose:new T.Vector4(1e3,1e3,1,0),
    wheel:new T.Vector4(1,0,0,0),paint:new T.Color(0),clock:u(0),car:null};
 S.modern=renderer.capabilities.isWebGL2&&renderer.capabilities.maxTextures>=12;
 S.film=id==='campus'?makeFilm(noise):null;
 const length=track?.length||48;
 S.filmSettings=new T.Vector3(length/Math.max(1,Math.round(length/48)),0,S.modern?1:0);
 S.cover=softCover(courseGroup,S,id);
 // Align the orthographic grid to its actual light-space axes, not to
 // world XYZ. The projection then advances by complete shadow-map texels.
 S.across=new T.Vector3().crossVectors(sun.shadow.camera.up,sunDir).normalize();
 S.rise=new T.Vector3().crossVectors(sunDir,S.across).normalize();
 renderer.toneMappingExposure=cfg.exposure;
 const fill=scene.children.find(o=>o.isHemisphereLight);
 if(fill){fill.color.setHex(cfg.fill);fill.groundColor.setHex(cfg.bounce);fill.intensity=cfg.level;}
 sun.color.setHex(cfg.sun);sun.intensity=cfg.power;sun.position.copy(sun.target.position).addScaledVector(sunDir,121);
 scene.fog.color.setHex(cfg.fog);scene.fog.near=cfg.near;scene.fog.far=cfg.far;
 scene.background.setHex(cfg.fog);
 S.plate=skyPlate(cfg);
 const clouds=cfg.clouds||[0x9ba1ac,0xfff5e3,0xffd198];
 const shared={solar:u(sunDir),field:u(noise),mist:u(rgb(cfg.fog))};
 const seen=new Set();
 courseGroup.traverse(o=>{
  const m=o.material;if(!m||seen.has(m))return;
  seen.add(m);
  if(m.isMeshStandardMaterial&&(m.userData.mistbaySurface==='road'||(m.userData.mistbaySurface==null&&m.map?.image?.width===512&&m.roughnessMap?.image?.height===2048))){
   pavement(m,S);return;
  }
  if(m.userData.mistbaySurface==='ground'&&S.modern){groundShade(m,S);return}
  if(!m.isShaderMaterial)return;
  if(o.geometry?.type==='SphereGeometry'&&m.fragmentShader.includes('varying vec3 dir')){
   Object.assign(m.uniforms,shared,{horizon:u(S.summits),skyPlate:u(S.plate),
    cloudLow:u(rgb(clouds[0])),cloudHigh:u(rgb(clouds[1])),rimLight:u(rgb(clouds[2])),
    airTime:S.clock,ridgeScale:u(cfg.scale),veil:u(cfg.veil)});
   m.fragmentShader=skyGLSL;m.needsUpdate=true;
  }else if(o.geometry?.type==='PlaneGeometry'&&m.fragmentShader.includes('glint')){
   Object.assign(m.uniforms,shared,{deepWater:u(rgb(cfg.deep)),shallowWater:u(rgb(cfg.water)),waterKey:u(rgb(clouds[2]))});
   m.fragmentShader=id==='campus'&&window.WBShoal?window.WBShoal.lakeShader:waterGLSL;m.needsUpdate=true;
  }
 });
}
function tick(ctx){
 const S=state,p=ctx.player;if(!S)return;
 S.clock.value=ctx.clock||0;
 const quality=S.modern&&ctx.quality!==2&&(ctx.quality===1||(ctx.autoScale??1)>.83);
 S.filmSettings.z=quality?1:0;
 if(S.roadNormal)S.roadNormal.setScalar(quality?.35:.14);
 const target=S.sun.target.position,sh=S.sun.shadow;
 if(ctx.renderer.shadowMap.enabled){
  const dx=(sh.camera.right-sh.camera.left)/sh.mapSize.x;
  const dy=(sh.camera.top-sh.camera.bottom)/sh.mapSize.y;
  const x=target.dot(S.across),y=target.dot(S.rise);
  target.addScaledVector(S.across,Math.round(x/dx)*dx-x)
        .addScaledVector(S.rise,Math.round(y/dy)*dy-y);
 }
 S.sun.position.copy(target).addScaledVector(S.sunDir,121);
 if(!p)return;
 if(S.car!==p.root){
  S.car=p.root;S.paintSource=null;
  p.root.traverse(o=>{if(o.material?.name==='paint'&&o.material.color)S.paintSource=o.material.color});
 }
 if(S.paintSource)S.paint.copy(S.paintSource);else S.paint.setRGB(0,0,0);
 S.pose.set(p.x,p.z,Math.cos(p.yaw),-Math.sin(p.yaw));
 S.wheel.set(window.WBCoach?.[p.model]?.sz??(p.model==='ev'?1.111:p.model==='rs'?.898:1),
  Math.max(p.brake||0,p.handbrake||0), Math.min(1,Math.abs(p.speed||0)/53),ctx.renderer.shadowMap.enabled?1:0);
}
window.WBLens={mount,tick,dispose,wetAt};
})();
