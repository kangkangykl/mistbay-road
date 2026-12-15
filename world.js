/* 雾湾公路 | Route 07 · original procedural scenery. Coordinates are metres. */
(function (root) {
  'use strict';
  const {PI, sin, cos, atan2, sqrt, abs, max, min, floor, ceil, round, hypot, pow} = Math;
  const tau = 2 * PI, clamp=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t,
        wrap=(s,L)=>s-L*floor(s/L), smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a)); return t*t*(3-2*t);};
  // Uniform cubic B-spline (second derivative continuous), spatially re-sampled for the driveline.
  function route() {
    const controls = [
      [0,5,0],[0,5,-125],[0,5,-207],[114,8,-329],[137,12,-456],[39,17,-553],
      [102,25,-675],[254,31,-710],[375,35,-601],[250,40,-489],[312,44,-404],
      [508,46,-424],[566,43,-565],[695,39,-557],[806,33,-465],[704,29,-292],
      [657,26,-208],[756,24,-89],[710,23,56],[581,20,101],[457,17,45],
      [350,13,139],[299,11,263],[137,8,321],[0,5,246],[0,5,125]
    ];
    const n=controls.length, P=[], marks=[], N=256;
    let length=0;
    for(let i=0;i<=n*N;i++){
      const k=floor(i/N), t=i/N-k, u=1-t, a=controls[(k+n-1)%n], b=controls[k%n], c=controls[(k+1)%n], d=controls[(k+2)%n];
      function axis(j){return (u*u*u*a[j]+(4-6*t*t+3*t*t*t)*b[j]+(4-6*u*u+3*u*u*u)*c[j]+t*t*t*d[j])/6;}
      function slope(j){return (-u*u*a[j]+(3*t*t-4*t)*b[j]+(4*u-3*u*u)*c[j]+t*t*d[j])*.5;}
      function accel(j){return u*(a[j]-2*b[j]+c[j])+t*(b[j]-2*c[j]+d[j]);}
      let x=axis(0),y=axis(1),z=axis(2),dx=slope(0),dy=slope(1),dz=slope(2), speed=hypot(dx,dz);
      if(i) {let q=P[i-1]; length+=hypot(x-q.x,y-q.y,z-q.z);}
      if(!t) marks.push(length);
      P.push({x,y,z,yaw:atan2(-dx,-dz),pitch:atan2(dy,speed),curve:(dz*accel(0)-dx*accel(2))/(speed*speed*hypot(dy,speed)),s:length});
    }
    const zones=[[0,'雾湾码头'],[marks[3],'松岭发卡'],[marks[10],'望湖天台'],[marks[15],'白墙山镇'],[marks[21],'落日长堤']];
    function zone(s) {for(let i=zones.length-1;i>0;i--)if(s>=zones[i][0])return zones[i][1]; return zones[0][1];}
    const bins=new Map(), table=[];
    for(let i=0;i<P.length-1;i++){
      const q=P[i],b=P[i+1],key=floor(q.x/32)*4096+floor(q.z/32);
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key).push(i);
      for(let h=ceil(q.s*2);h<b.s*2;h++)table[h]=i;
    }
    function sample(i,t,s){
      const q=P[i],p=P[i+1];let da=p.yaw-q.yaw;if(da>PI)da-=tau;else if(da< -PI)da+=tau;
      return {x:mix(q.x,p.x,t),y:mix(q.y,p.y,t),z:mix(q.z,p.z,t),yaw:q.yaw+t*da,
        pitch:mix(q.pitch,p.pitch,t),curve:mix(q.curve,p.curve,t),zone:zone(s),s};
    }
    function at(distance){
      const s=wrap(distance,length);let i=table[floor(s*2)]||0;
      while(i<P.length-2 && P[i+1].s<=s)i++;
      return sample(i,(s-P[i].s)/(P[i+1].s-P[i].s),s);
    }
    function nearest(x,z,hintS) {
      let best=Infinity, idx=0, t=0;
      function consider(i){
        const a=P[i],b=P[i+1],dx=b.x-a.x,dz=b.z-a.z,rx=x-a.x,rz=z-a.z,
          f=clamp((rx*dx+rz*dz)/(dx*dx+dz*dz)),u=rx-f*dx,v=rz-f*dz,r=u*u+v*v;
        if (r<best){best=r;idx=i;t=f;}
      }
      if(Number.isFinite(hintS)){
        const i=table[floor(wrap(hintS,length)*2)]||0;
        for(let j=-18;j<=18;j++)consider((i+j+n*N)%(n*N));
        if(abs(idx-i)>=18 || best>100)best=Infinity;
      }
      if(best===Infinity) {
        const key=floor(x/32)*4096+floor(z/32);
        for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
          const list=bins.get(key+row*4096+col);if(list)for(let j=0;j<list.length;j++)consider(list[j]);
        }
        if(best>900)for(let i=0;i<P.length-1;i++)consider(i);
      }
      const s=wrap(mix(P[idx].s,P[idx+1].s,t),length),q=sample(idx,t,s);
      q.d=(x-q.x)*cos(q.yaw)-(z-q.z)*sin(q.yaw);
      return q;
    }
    return {length,halfWidth:6,zones,at,nearest,isWater:(x,z)=>coast(x,z)<0 || inland(x,z)<0,update(){}};
  }
  function create(scene,renderer){
    const track=route();
    if(scene && renderer) dress(track,scene,renderer);
    return track;
  }
  root.WBWorld={create};
  function coast(x,z){return min(x+14-min(48,max(0,-z-135)**2*.0013)-min(160,max(0,z-170)**2*.005),320+sin(x*.02)*5-smooth(220,630,x)*169-z);}
  function inland(x,z){return hypot(x-450,(z+175)*1.032258)-160;}
  function dress(track,scene,renderer){
    const T=root.THREE,L=track.length,at=track.at;
    let seed=6327117;
    function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    const rand=(a,b)=>mix(a,b,rnd()),pick=a=>a[floor(rnd()*a.length)],frac=x=>x-floor(x);
    function hash(x,z){return frac(43758.5453*sin(x*127.1+z*311.7));}
    function noise(x,z){const i=floor(x),j=floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);
      return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);}
    function xyz(q,d=0,h=0,f=0){return [q.x+cos(q.yaw)*d-sin(q.yaw)*f,q.y+h,q.z-sin(q.yaw)*d-cos(q.yaw)*f];}
    function point(s,d,h=0){return xyz(at(s),d,h);}
    function local(x,y,z,yaw=0){return {x,y,z,yaw};}
    function move(p,d,h=0,f=0,yaw=0){return local(...xyz(p,d,h,f),p.yaw+yaw);}
    const world=new T.Group();world.name='七号公路';scene.add(world);
    const dynamic=[], timers=[],follow=[];
    function add(geometry,material,shadows=0,limit=0){
      const m=new T.Mesh(geometry,material);m.receiveShadow=shadows>0;m.castShadow=shadows===2;
      world.add(m);
      if(limit||m.castShadow){if(!geometry.boundingSphere)geometry.computeBoundingSphere();dynamic.push([m,geometry.boundingSphere,limit,m.castShadow]);}
      return m;
    }
    function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');}
    function texture(ctx,srgb=true){
      const tex=new T.CanvasTexture(ctx.canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());if(srgb)tex.encoding=T.sRGBEncoding;return tex;
    }
    const cache=new Map();
    function color(c){
      if(c&&c.isColor)return c;
      if(!cache.has(c))cache.set(c,new T.Color(c));return cache.get(c);
    }
    const col=(c,v)=>color(c).clone().multiplyScalar(v);
    class Batch{
      constructor(){this.v=[];this.c=[];this.uv=[];this.i=[];}
      vertex(p,c=0xffffff,u=0,v=0){
        const a=color(c);this.v.push(...p);this.c.push(a.r,a.g,a.b);this.uv.push(u,v);
      }
      face(a,b,c,d,tint=0xffffff,u=1,v=1){
        const i=this.v.length/3;
        this.vertex(a,tint);this.vertex(b,tint,u);this.vertex(c,tint,u,v);
        this.i.push(i,i+1,i+2);if(d){this.vertex(d,tint,0,v);this.i.push(i,i+2,i+3);}
      }
      box(p,w,h,l,c,n=0){
        const a=w/2,b=l/2,V=(x,y,z)=>xyz(p,x*a,y*h,z*b);
        const A=V(-1,0,-1),B=V(1,0,-1),C=V(1,0,1),D=V(-1,0,1),
              E=V(-1,1,-1),F=V(1,1,-1),G=V(1,1,1),H=V(-1,1,1);
        this.face(A,B,F,E,c);this.face(B,C,G,F,c);this.face(C,D,H,G,c);this.face(D,A,E,H,c);
        this.face(E,F,G,H,c);if(n)this.face(A,D,C,B,c);
      }
      ribbon(a,b,c,d,tint){
        this.face(a,b,c,d,tint);
      }
      geometry(){
        const g=new T.BufferGeometry();
        for(let [k,a,n] of [['position',this.v,3],['color',this.c,3],['uv',this.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
        g.setIndex(this.i);g.computeVertexNormals();
        this.v=this.c=this.i=this.uv=null;return g;
      }
      emit(material,shadows=0,limit=0){if(!this.v.length)return;return add(this.geometry(),material,shadows,limit);}
    }
    const mat=(options={})=>new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,...options});
    const solid=mat();
    const SapBatch=root.WBSapwood?.batch(T,Batch)||Batch;
    // An overhead blue-violet sky, brush clouds, three successive belts of receding hills.
    const glnoise=`
      float hash21(vec2 a){vec3 p=fract(vec3(a.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float noise(vec2 p){
        vec2 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);}
      float fbm(vec2 q){ return noise(q)*.54+noise(q*2.13)*.25+noise(q*4.35)*.135+noise(q*8.8)*.075;}
      const vec3 sun=vec3(-.501,.581,-.641);
    `;
    function atmosphere(){
      const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,
        vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:glnoise+`
        varying vec3 dir;
        void main(){
          vec3 d=normalize(dir);float a=clamp(dot(d,sun),0.,1.),e=max(.0,d.y),glow=pow(a,7.);
          vec3 sky=mix(vec3(.914,.914,.863),vec3(.225,.477,.696),1.-exp(-3.65*e));
          vec2 p=d.xz/(e+.076)*1.15;
          float w=fbm(p+fbm(p*1.8)*.83);
          float cloud=smoothstep(.47,.81,w)*.83;
          sky=mix(sky,mix(vec3(1.,.988,.949),vec3(.74,.777,.79),smoothstep(.66,.92,w)),cloud);
          sky+=vec3(1.,.75,.46)*(.29*glow+.49*pow(a,130.)+2.*pow(a,1600.));
          vec2 az=normalize(d.xz+vec2(.00001));
          if(d.y<.48){
            for(int i=0;i<3;i++){
              float j=float(i);vec2 k=az*(3.+j*1.5)+vec2(14.1,8.7)*j;
              float f=fbm(k*1.31)+noise(k*21.)*.04;
              float line=(.087+.205*f-.048*j)+.016*sin(k.x*4.+k.y*3.);
              vec3 r=mix(vec3(.673,.742,.777),vec3(.365,.52,.563),j*.45);
              r+=.074*fbm(k*vec2(6.,3.)+d.y*vec2(18.,-19.))+vec3(.099,.079,.057)*glow;
              r=mix(vec3(.87,.887,.87),r,smoothstep(-.061,.16,d.y)+.11*j);
              if(i==0)r+=.095*smoothstep(.20,.31,d.y+noise(k*13.)*.068);
              sky=mix(sky,r,1.-smoothstep(line-.002,line+.002,d.y));
            }
          }
          gl_FragColor=vec4(sky,1.);
        }`});
      const sphere=add(new T.SphereGeometry(1370,48,20),sky);sphere.frustumCulled=false;sphere.renderOrder=999;follow.push(sphere);
      const time={value:0};timers.push(time);
      const water=new T.ShaderMaterial({toneMapped:false,uniforms:{time},
        vertexShader:`varying vec3 pos; void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
        fragmentShader:glnoise+`
          varying vec3 pos;uniform float time;
          void main(){
            vec3 view=cameraPosition-pos;float r=length(view);vec3 v=view/r;
            vec2 q=pos.xz*vec2(1.42,7.);
            float waves=noise(q*.57-vec2(time*.28,time*.85));
            float ripple=noise(q*.9+vec2(time*.6,time*.88)+2.3*waves);
            vec3 n=normalize(vec3((waves-.5)*.17,1.,(ripple-.5)*.17));
            float glint=dot(reflect(-v,n),sun);
            float f=clamp(1.0-dot(n,v),0.,1.);
            vec3 c=mix(vec3(.114,.305,.361),vec3(.414,.579,.659),f*f);
            c+=vec3(.03,.064,.071)*(waves+ripple-.93);
            c+=vec3(1.,.883,.662)*(6.*pow(max(0.,glint),491.)+.55*pow(max(0.,glint),21.));
            c=mix(c,vec3(.77,.817,.834),smoothstep(110.,660.,r));gl_FragColor=vec4(c,1.);
          }`});
      const sea=add(new T.PlaneGeometry(2600,2440).rotateX(-PI/2),water);
      sea.position.set(190,0,-70);
      const lake=add(new T.PlaneGeometry(362,351).rotateX(-PI/2),water);
      lake.position.set(450,10,-175);
    }
    // Wet aggregate, longitudinal rubber wear and translucent water films painted into roughness.
    function roadMaterial(){
      const w=512,h=2048,c=canvas(w,h),r=canvas(w,h),a=c.createImageData(w,h),b=r.createImageData(w,h);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=i-w*.5,k=(j*w+i)*4;
        const wear=abs(abs(x)-115),oil=8*max(0,1-abs(wear-37)/26)+1.5*sin(i*1.25);
        const grit=(rnd()+rnd()-1)*39+7*noise(i*.34,j*.31)+4*noise(i*.13,j*.15);
        const wet=clamp((noise(i/71,j/210)+noise(i/118,j/90)*.29-.646)*4)*smooth(0,130,min(j,h-j));
        let v=61+grit*.81-oil+rand(-3,3)+4*sin(x*.115)-wet*7;
        if(abs(x)>246)v*=.82;
        const white=abs(abs(x)-233)<3.7, yellow=abs(abs(x)-4.3)<2.6;
        if(white||yellow){v+=135*min(1,rnd()+.62);if(rnd()<.027)v*=.49;}
        a.data[k]=v+(yellow?27:0);a.data[k+1]=v+(yellow?-32:4);a.data[k+2]=v+(yellow?-113:9);a.data[k+3]=255;
        b.data[k]=b.data[k+1]=b.data[k+2]=167+.62*grit-wet*65;b.data[k+3]=255;
      }
      c.putImageData(a,0,0);r.putImageData(b,0,0);
      for(let j=0;j<60;j++){
        let x=rand(0,w),z=rand(0,h);c.beginPath();c.moveTo(x,z);const d=rand(-4,4);
        for(let k=0;k<13;k++)c.lineTo(x+=rand(-2,2)+d,z+=rand(1,6));
        c.strokeStyle='rgba(26,30,31,.35)';c.lineWidth=rand(.5,1.6);c.stroke();
      }
      return new T.MeshStandardMaterial({map:texture(c),roughnessMap:texture(r,false),roughness:1,
        envMapIntensity:.39,metalness:.025,vertexColors:true});
    }
    function groundMap(){
      const n=256,c=canvas(n,n),a=c.createImageData(n,n);
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
        const k=(j*n+i)*4,x=105+rand(-27,32)+50*noise(i*.03,j*.03)+42*noise(i*.12,j*.12)+72*noise(i*.25,j*.25);
        a.data[k]=a.data[k+1]=a.data[k+2]=x;a.data[k+3]=255;
      }c.putImageData(a,0,0);return texture(c);
    }
    const stone=mat({map:groundMap()});
    function road(){
      const surface=new Batch(),edge=new Batch(),rail=new Batch(),count=ceil(L/1.55),step=L/count;
      // Indexed road, each row shares its normal across adjacent samples except the loop seam.
      for(let i=0;i<=count;i++){
        const s=i*step,q=at(s);
        for(let k=0;k<2;k++)surface.vertex(xyz(q,k?6:-6),0xffffff,k,i/count*round(L/48));
        if(!i)continue;
        let n=2*i;surface.i.push(n-2,n-1,n+1,n-2,n+1,n);
        const p=at(s-step);
        for(let side of [-1,1]){
          function strip(batch,d,h,e,y,tint,u=1,v=1){batch.face(xyz(p,d*side,h),xyz(p,e*side,y),xyz(q,e*side,y),xyz(q,d*side,h),tint,u,v);}
          const paved=s<120||s>3170||(s>1910&&s<2540),outside=q.curve*side>.004;
          strip(edge,5.999,-.003,7.07,-.021,outside?(floor(i/2)%2?0xf8efda:0xad4a35):paved?0xb2ae9d:0x898477,.5,.75);
          strip(edge,7.07,-.021,10.9,-.18,paved?0x999c94:0x879052);
          strip(edge,10.9,-.18,11.3,-3.4,0x897d65);
          if(paved||s<350||s>2630){
            const quay=side===-1&&(s<125||s>3160);
            strip(rail,8.1,-.19,8.1,quay?.29:.48,0x867e71);
            strip(rail,8.1,quay?.29:.48,8.58,quay?.29:.48,0xc8bca9);
            strip(rail,8.58,quay?.29:.48,8.58,-.4,0x867e71);
          }else{
            strip(rail,8.18,.52,8.1,.41,0x959e9d);strip(rail,8.1,.41,8.18,.28,0xb4b5aa);
            strip(rail,8.18,.52,8.32,.53,0xd6d4c7);
          }
        }
      }
      const roadMat=roadMaterial();roadMat.userData.mistbaySurface='road';
      surface.emit(roadMat,1);edge.emit(stone,1);rail.emit(solid,1);
    }
    // Landform derived from a coarse signed-distance field around the road.
    const samples=[],stride=3.8,grid=new Map(),tile=24,key=(x,z)=>floor(x/tile)*4096+floor(z/tile);
    for(let s=0;s<L;s+=stride){
      const q=at(s),k=key(q.x,q.z);samples.push(q);
      if(!grid.has(k))grid.set(k,[]);grid.get(k).push(q);
    }
    function distRoad(x,z,range=2){
      let r=Infinity,b=null;const base=key(x,z);
      for(let i=-range;i<=range;i++)for(let j=-range;j<=range;j++){
        const a=grid.get(base+i*4096+j);if(!a)continue;
        for(let q of a){let d=(x-q.x)**2+(z-q.z)**2;if(d<r){r=d;b=q;}}
      }
      return [sqrt(r),b];
    }
    function relief(x,z,info=distRoad(x,z)){
      const [d,q]=info,c=coast(x,z),bay=inland(x,z);
      let hills=12+26*noise(x*.009,z*.009)+15*noise(x*.023,z*.023)+5*noise(x*.075,z*.075);
      const ridge=max(-693-z,x-760,-x);
      let h=(hills+smooth(16,142,ridge)*75*noise(x*.006,z*.008))*(1-.94*smooth(146,209,ridge));
      h=mix(-2,h,smooth(-5,74,c));h=mix(8.7,h,smooth(-4,67,bay));
      if(q&&d<47){
        const paved=(q.s>1870&&q.s<2600)||(q.s<310||q.s>2960);
        const verge=q.y-.44, u=smooth(paved?18:10.5,47,d);
        h=mix(verge,h,u);
        h=mix(-3,h,smooth(-5,4,c));h=mix(8.5,h,smooth(-4,4,bay));
      }
      return h;
    }
    const groundY=[];
    function realGround(x,z){
      const a=(x+103)/5,b=(z+919)/5,i=floor(a)+215*floor(b),u=frac(a),v=frac(b);
      const y=groundY[i],w=groundY[i+216];
      if(!Number.isFinite(y+w))return relief(x,z);
      return u>v ? y*(1-u)+groundY[i+1]*(u-v)+w*v : y*(1-v)+groundY[i+215]*(v-u)+w*u;
    }
    function land(){
      const g=new Batch(),step=5;
      for(let j=0;j<=265;j++)for(let i=0;i<=214;i++){
        const x=-103+i*step,z=-919+j*step,y=relief(x,z),k=j*215+i;
        const shade=noise(x*.021,z*.021)+.2*noise(x*.2,z*.2),t=col(y<1.4?0xb8a783:y>48?0x657260:shade>.5?0x7c784e:0x4d5136,.81+shade*.42);
        groundY[k]=y;g.vertex([x,y,z],t,x/8,z/8);
        if(i&&j&&!(coast(x,z)< -22 || inland(x,z)< -10))g.i.push(k-216,k-1,k,k-216,k,k-215);
      }g.emit(stone,1);
    }
    atmosphere();road();land();
    function cylinder(g,p,r,s,h,tint,n=10){
      for(let i=0;i<n;i++){
        const a=tau*i/n,b=tau*(i+1)/n;
        g.face(xyz(p,r*cos(a),0,r*sin(a)),xyz(p,r*cos(b),0,r*sin(b)),xyz(p,s*cos(b),h,s*sin(b)),xyz(p,s*cos(a),h,s*sin(a)),tint);
        if(s>0)g.face(xyz(p,s*cos(a),h,s*sin(a)),xyz(p,s*cos(b),h,s*sin(b)),xyz(p,0,h),null,tint);
      }
    }
    function roadside(){
      const gate=new Batch(),paint=new Batch(),logo=new Batch(),q=at(35);
      const ink=0x172d37,lime=0xc3f666,cream=0xf2ecda;
      const free=s=>min(...[1,2,3].map(i=>abs(s-L*i*.25)))>6;
      for(let i=0;i<28;i++)for(let j=0;j<2;j++){
        const d=(i-14)*.4,u=j*.4-.4;
        paint.face(point(u,d,.009),point(u,d+.4,.009),point(u+.4,d+.4,.009),point(u+.4,d,.009),(i+j)%2?0xefece2:0x24292a);
      }
      for(let side of [-1,1]){
        const p=move(q,side*8.52,-.2);
        gate.box(p,.79,7.42,.98,ink,1);gate.box(p,1.12,.83,1.19,0x737779,1);
        gate.box(move(p,0,1.41),.86,3.63,1.03,lime);gate.box(move(p,0,2.02),.9,.22,1.09,ink);
        for(let i=0;i<4;i++){
          let s=-4.7-i*8;
          for(let e of [-1,1]){
            let d=side*2.35+1.47*e;
            paint.face(point(s,d,.011),point(s,d+.11,.011),point(s+1,d+.11,.011),point(s+1,d,.011),cream);
            paint.face(point(s+1,d,.011),point(s+1,d-e*.74,.011),point(s+1.11,d-e*.74,.011),point(s+1.11,d,.011),cream);
          }
        }
      }
      gate.box(move(q,0,5.74),17.94,1.64,1.22,ink,1);
      gate.box(move(q,0,5.68),18.04,.07,1.24,lime,1);
      const ctx=canvas(2048,192);
      ctx.fillStyle='#11242d';ctx.fillRect(0,0,2048,192);
      for(let j=0;j<2;j++){
        ctx.fillStyle='#c1f669';
        for(let i=0;i<7;i++){
          let x=j?2048-93*i:93*i,d=j?-1:1;
          ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+61*d,0);ctx.lineTo(x-20*d,192);ctx.lineTo(x-81*d,192);ctx.fill();
        }
      }
      ctx.font='italic 900 145px Arial';ctx.fillStyle='#fffced';ctx.textAlign='center';ctx.fillText('MISTBAY',1024,147);
      for(let e of [1,-1])logo.face(xyz(q,-8.56*e,5.79,-.62*e),xyz(q,8.56*e,5.79,-.62*e),xyz(q,8.56*e,7.35,-.62*e),xyz(q,-8.56*e,7.35,-.62*e));
      gate.emit(solid,2,530);logo.emit(mat({map:texture(ctx)}),1,530);paint.emit(solid,1,300);
      for(let start=0;start<L;start+=170){
        let g=new Batch(),sign=new Batch();
        for(let s=start;s<min(start+170,L);s+=5){
          const p=at(s),town=s>1910&&s<2540,quay=s<120||s>3170;
          for(let e of [-1,1]){
            if(!quay&&!town&&s>=350&&s<=2630){
              g.box(move(p,e*8.32,-.24),.14,.89,.19,0x656967);
              g.box(move(p,e*8.3,.55),.18,.11,.23,s%10?0xede9ce:0xf5a137);
            }else if(s%10===0&&!(quay&&e===-1)){
              g.box(move(p,e*8.35,.41),.39,.36,.35,0xa19780);g.box(move(p,e*8.35,.72),.45,.06,.4,cream);
            }
            if(!free(s))continue;
            if(s%25===0&&((town&&e===-1)||(e===1&&(quay||s>2990||s<290)))&&s!==0){
              const l=move(p,e*9.08,-.21);
              g.box(l,.115,5.45,.115,ink);g.box(l,.27,.79,.27,ink);
              g.box(move(l,-e*.65,5.39),1.5,.089,.113,ink,1);
              g.box(move(l,-e*1.28,5.32),.68,.146,.32,ink,1);
              g.box(move(l,-e*1.28,5.24),.57,.08,.276,0xffdc98,1);
              if(!town){
                const f=move(l,e*.41,1.6);g.box(f,.68,3.05,.035,s%50?lime:ink);
                for(let k=0;k<3;k++)g.box(move(f,0,.25+k*.28),.701,.12,.043,s%50?ink:lime);
              }
            }
            if(s%15===0&&p.curve*e>.0056){
              const t=move(p,e*8.82,-.28,0,e*.35);
              sign.box(t,.115,2.12,.12,0x606362);
              sign.box(move(t,0,1.18),1.75,1.33,.11,0x1b2628,1);
              const m=(x,y)=>xyz(t,x*e,1.85+y,-.062),gold=0xffbe3e;
              for(let b of [1,-1])sign.face(m(-.64,0),m(-.05,0),m(.57,.55*b),m(-.02,.55*b),gold);
            }
          }
        }
        g.emit(solid,2,235);sign.emit(solid,2,365);
      }
    }
    roadside();
    // Hand-grown foliage atlas. Each lobe has a shaded core, upper leaf sprays and sky holes.
    function canopy(){
      const c=canvas(2048,768);
      function pen(x,y,u,v,r,tint){
        c.strokeStyle=tint;c.lineWidth=r;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
      }
      function oval(x,y,w,h,k,tint){
        c.fillStyle=tint;c.beginPath();c.ellipse(x,y,w,h,k,0,tau);c.fill();
      }
      const set=[
        ['#10201c','#1d2b27','#2d3e32','#475544','#747454','#99916b'],
        ['#422818','#6f3c22','#925026','#b86b2a','#dfa24c','#ffcf76'],
        ['#222822','#333b2b','#535332','#6b7140','#90884b','#b39d5e']];
      function spray(x,y,w,h,k,p,t=1,needle=false){
        oval(x,y,w*.65,h*.58,k,p[1]);
        for(let j=0;j<32;j++){
          let r=sqrt(rnd()),a=rand(0,tau),u=w*cos(a)*r,v=h*sin(a)*r,
              x1=x+u*cos(k)-v*sin(k),y1=y+u*sin(k)+v*cos(k),
              level=clamp(round(t-(u/w+v/h)*1.15+rand(-.6,1.1)),0,5);
          oval(x1,y1,w*.173,h*.173,k,p[level]);
          for(let i=0;i<6;i++){
            const tx=x1+rand(-w*.32,w*.32),ty=y1+rand(-h*.32,h*.32);
            oval(tx,ty,rand(.7,needle?1.75:3.7),rand(1.6,needle?10:5.6),k+rand(-.88,.88),p[clamp(level+(i<3?-1:1),0,5)]);
          }
        }
      }
      for(let m=0;m<3;m++){
        c.save();c.translate(m*512,0);c.beginPath();c.rect(2,1,508,766);c.clip();
        c.lineCap='round';
        // Vary projected crown shapes; keep silhouettes breathable at road scale.
        if(m===1){c.translate(256,42);c.scale(.92,.95);c.translate(-256,0)}
        if(m===0){c.translate(256,0);c.scale(1,.963);c.translate(-256,0)}
        const p=set[m];
        for(let i=0;i<7;i++){
          const x=256+rand(-5,4);
          pen(x,766,x+rand(-2,2),rand(205,443),rand(4,18),i%3?'#493929':'#755638');
        }
        if(!m){
          pen(256,742,256,33,5,'#66452d');
          for(let j=0;j<31;j++){
            const y=645-j*20,r=(y*.3+12)*rand(.6,1.02);
            for(let e of [-1,1]){
              const h=rand(-.22,.35);
              pen(255,y-25,256+r*e,y-7+r*h,3,'#463a29');
              for(let i=0;i<4;i++){
                let u=i*.24+.22;
                spray(256+r*e*u,y-17+u*r*h+rand(-15,15),12+r*.174,12+r*.082,e*(h+.24),p,1.8+u*.6-j*-.017,true);
              }
            }
          }
          spray(256,39,8,24,0,p,2.7,true);
        }else{
          let clumps=[];
          function branch(x,y,r,a,d){
            const u=x+r*sin(a),v=y-r*cos(a);
            pen(x,y,u,v,(m===1?1.6:1.82)*d,'#4b3826');
            if(d<3){
              const cy=clamp(v,64,467),sx=1-.33*(1-cy/470);
              clumps.push([clamp((u-256)*sx+256,63,449),cy,rand(19,48),rand(19,54)])
            }
            if(d<=1)return;
            for(let e of [-1,1])branch(u,v,r*rand(.62,.81),a+e*rand(.26,.91),d-1);
          }
          for(let a of [-.68,-.33,.05,.49,.76])branch(256,563,rand(102,178),a,5);
          for(let [x,y,w,h] of clumps.sort((a,b)=>b[1]-a[1])){
            spray(x,y,w,h,rand(-1,1),p,1.9+(494-y)*.003);
          }
        }
        c.restore();
      }
      c.translate(1536,0);c.beginPath();c.rect(4,2,504,764);c.clip();c.lineCap='round';
      for(let j=0;j<800;j++){
        const x=rand(4,508),y=rand(450,758)-sin(x*.0061)*rand(0,375),u=x+rand(-45,45);
        pen(x,768,u,y,rand(1,5),pick(['#846f3e','#677139','#505a2c','#c5b675','#859248']));
        if(rnd()<.11)oval(u,y,rand(3,6),rand(11,23),.6,pick(['#e1ca8a','#edd48d','#d5b169']));
      }
      const map=texture(c);map.anisotropy=1;
      return new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.48,toneMapped:false});
    }
    const trees=new Map(),groveFX=root.WBSapwood?.create(T,track.id||'bay',timers,track);
    if(groveFX)seed=groveFX.advance(seed);
    const leaves=groveFX?groveFX.material:canopy();
    function plant(x,y,z,h,type=0,near=false){
      const k=floor(x/148)*4096+floor(z/148);
      if(!trees.has(k))trees.set(k,new SapBatch());const g=trees.get(k);
      const a=rand(0,PI),n=near?3:2,w=h*(type===3?.88:type===2?.34:type===1?(near?.198:.263):.191)*rand(.78,1.1);
      const tint=type===1?(rnd()<.41?0xfca779:(hash(x,z)>.58?0xffefbf:0xf9d8b9)):0xffffff,b=rand(.75,1.21);
      if(groveFX)return groveFX.plant(g,x,y,z,h,type,near,a,w,tint,b);
      for(let j=0;j<n;j++){
        const dx=cos(a+PI*j/n)*w,dz=sin(a+PI*j/n)*w,i=g.v.length/3,u=type*.25;
        const low=col(tint,b*(type===3?.56:.48)),high=col(tint,b*(j?1.18:.93));
        g.vertex([x-dx,y,z-dz],low,u+.001,0);g.vertex([x+dx,y,z+dz],low,u+.249,0);
        g.vertex([x+dx,y+h,z+dz],high,u+.249,.998);g.vertex([x-dx,y+h,z-dz],high,u+.001,.998);
        g.i.push(i,i+1,i+2,i,i+2,i+3);
      }
    }
    function grove(){
      for(let i=0;i<14100;i++){
        const x=rand(-4,940),z=rand(-898,340);
        if(coast(x,z)<3||inland(x,z)<4)continue;
        const info=distRoad(x,z),[d,q]=info;
        if(d<22||noise(x*.019,z*.019)+.25*rnd()<.49)continue;
        const y=relief(x,z,info),town=q&&q.s>1875&&q.s<2580;
        if(d<39&&town)continue;
        plant(x,min(y-.78,realGround(x,z)-.82),z,rand(7.4,19.2),rnd()<.75?0:(rnd()<.13?1:2));
      }
      for(let s=0;s<L;s+=rand(3.2,6.3)){
        for(let e of [-1,1]){
          const q=at(s),town=s>1875&&s<2580,quay=s<302||s>2960,
                vista=s>1130&&s<1440&&e===1,open=e<0&&(s>2690||s<325);
          if(min(...[1,2,3].map(i=>abs(s-L*i*.25)))<6||open)continue;
          if(!town&&!vista&&!(quay&&s<136)&&!(quay&&s>3140)&&rnd()<.62){
            const p=move(q,e*rand(12.6,20.8)),y=relief(p.x,p.z);
            if(!track.isWater(p.x,p.z))plant(p.x,min(y-.6,realGround(p.x,p.z)-.54),p.z,rand(7.6,17.8),rnd()<.62?0:(rnd()<.54?1:2),true);
          }
          if(!town&&!quay){
            for(let k=0;k<2;k++){
              const [x,y,z]=point(s+k*1.4,e*rand(9.21,10.6),-.24);
              plant(x,y,z,rand(.51,1.25),3);
            }
          }
        }
      }
    }
    grove();
    // Bronze lantern on a rivermouth beacon, breakwaters, moored sloops and distant silhouettes.
    function rock(g,x,y,z,w,h,d,c){
      const rows=[],N=7,shift=rand(-.2,.2);
      for(let j=0;j<3;j++){
        const row=[];
        for(let k=0;k<N;k++){
          const a=tau*k/N+j*.12,t=rand(.8,1.13)*[1,.91,.52][j];
          row.push([x+w*(cos(a)*t+j*shift),y+h*([-.22,.59,.92][j]+rand(-.12,.09)),z+d*sin(a)*t]);
        }rows.push(row);
      }
      for(let k=0;k<N;k++){
        const u=(k+1)%N;
        for(let j=0;j<2;j++){
          const A=rows[j],B=rows[j+1];
          g.face(A[k],B[k],B[u],A[u],col(c,rand(.61,1.04)),max(.25,w/5),max(.25,h/7));
        }
        g.face(rows[2][k],[x+2*shift*w,y+1.02*h,z],rows[2][u],null,col(c,1.16));
      }
    }
    function harbour(){
      const g=new Batch(),b=new Batch(),p=local(-76,0,113);
      const white=0xf0e8d9,red=0xb54837,ink=0x27363c;
      for(let i=0;i<65;i++){
        const x=rand(-19,21),z=rand(-14,16),k=hypot(x,z);
        rock(b,p.x+x,-.8,p.z+z,rand(2.2,7),max(1.4,6-k*.23),rand(2.3,6),pick([0x77786f,0x6e7065,0x969880]));
      }
      const ring=(y,r,t,h,c)=>cylinder(g,move(p,0,y),r,t,h,c,18);
      ring(-1,7.8,6.9,5,0x857e70);ring(3.9,7.2,7.2,.4,white);
      ring(4.3,3.6,3.1,5.4,white);ring(9.68,3.1,2.89,2.36,red);
      ring(12,2.89,2.45,4.72,white);ring(16.7,2.45,2.25,2.38,red);
      ring(19.02,2.25,3.3,.89,white);ring(19.9,3.39,3.39,.31,ink);
      ring(20.2,2,1.9,.8,red);ring(21,1.81,1.81,2.13,0xffca71);
      ring(23.12,2.24,2.24,.23,ink);ring(23.34,2.27,.38,1.42,red);ring(24.74,.12,.04,1.55,ink);
      for(let i=0;i<12;i++){
        const a=i*PI/6,t=move(p,0,0,0,a);
        g.box(move(t,0,20.13,3.15),.088,.93,.088,ink);
        g.box(move(t,0,21,1.81),.112,2.17,.14,ink);
        g.box(move(t,0,21.02,3.06),1.69,.068,.068,ink);
        if(i%3===0)for(let k=0;k<3;k++)g.box(move(t,0,6+k*4,3.4-k*.38),.58,1.42,.52,ink);
      }
      // Mooring walkway on the far side of the beacon.
      g.box(local(-44,.58,121),72,.5,2.82,0x826246,1);
      for(let i=0;i<14;i++)for(let e of [-1,1])g.box(local(-78+i*5,-1,121+e*1.39),.32,2.55,.32,0x59534a);
      function boat(p,r,cloth){
        const v=(x,y,z)=>xyz(p,x*r,y*r,z*r);
        for(let e of [-1,1]){
          g.face(v(-2.8,-.11,e*.39),v(1.85,-.11,e*.39),v(2.5,.66,e*.77),v(-3,.66,e*.77),white);
          g.face(v(1.85,-.11,e*.39),v(3.4,.17,0),v(3.85,.7,0),v(2.5,.66,e*.77),ink);
          g.face(v(-2.97,.47,e*.68),v(2.33,.47,e*.69),v(2.42,.56,e*.74),v(-3,.56,e*.74),red);
        }
        g.box(move(p,-.13*r,.2*r),4.81*r,.46*r,1.44*r,0x6a5545);
        g.box(move(p,.18*r,.43*r),.078*r,8.42*r,.078*r,ink);
        g.face(v(.075,8.63,0),v(-2.71,1.11,0),v(.075,1.27,0),null,cloth);
        g.face(v(.31,7.9,0),v(.3,1.15,0),v(3.25,.95,0),null,white);
        g.face(v(.075,8.63,0),v(-.76,6.35,0),v(.075,6.4,0),null,0xf7edcc);
        g.face(v(.25,8.77,0),v(-1,8.69,0),v(.25,8.31,0),null,red);
      }
      for(let [x,z,r,a] of [[-39,22,1.17,-.22],[-43,28,.97,-.35],[-52,10,1.03,.14],[-109,-19,1.7,-.33],[-94,161,1.65,1.1],[-142,-269,1.9,1.13],[-66,-71,1.12,-.24],[-45,-85,1.41,.7],[-132,-132,1.9,.36],[-78,-200,1.75,.86],[68,366,1.6,-.69],[111,389,1.24,.21],[235,352,1.75,.18],[369,256,1.49,.52],[417,263,2.1,.39],[497,279,1.32,.82],[420,-276,1.9,.9],[488,-128,2.17,-.45],[509,-161,1.42,.02]]){
        boat(local(x,inland(x,z)<0?10:0,z,a),r,pick([0xe4a544,0xf5f2e4,0xd55731,0xffefd2]));
      }
      // Low islands and dark headlands anchor the distant silhouettes to the water.
      for(let [x,z,u,t] of [[-265,-144,1,0],[-252,201,1.8,0],[-55,-421,1.5,0],[55,510,2,0],[492,426,1.5,0],[429,-186,.56,10]]){
        for(let i=0;i<26;i++){
          const X=rand(-30,30),Z=rand(-27,27),h=u*max(3,24-hypot(X,Z)*.68);
          rock(b,x+u*X,t-2,z+u*Z,rand(7,18)*u,h,rand(7,18)*u,pick([0x6f7a6a,0x5e675b,0x746b61]));
          for(let j=0;j<4;j++)plant(x+u*X+rand(-3,3),t-2+h*.43,z+u*Z+rand(-3,3),rand(8,16)+h*.62,0);
        }
      }
      reflect(b.emit(stone,1));reflect(g.emit(solid,1));
    }
    harbour();
    function village(){
      const facade=canvas(256,320),fc=(x,y,w,h,t)=>{facade.fillStyle=t;facade.fillRect(x,y,w,h);};
      // Painted louvres, relief trim and deep glazing. One shared textured quad per opening.
      fc(0,0,256,320,'#554c39');fc(2,4,252,312,'#fbf0d8');fc(8,13,240,298,'#1c3038');
      for(let u=0;u<2;u++){
        let x=u*194+9;
        fc(x,16,44,290,'#354c43');
        for(let j=0;j<18;j++){
          fc(x+3,22+15.8*j,38,12,'#506253');fc(x+3,22+15.8*j,38,2,'#87927d');
        }
        for(let i=0;i<3;i++){
          let k=63+67*u,y=26+91*i;
          const a=facade.createLinearGradient(0,y,0,y+84);
          a.addColorStop(0,'#7397a1');a.addColorStop(1,'#273844');fc(k,y,63,84,a);
          fc(k,y+23,8,61,'rgba(240,229,200,.31)');fc(k,y,63,11,'#263a41');
        }
      }
      const glass=mat({map:texture(facade)});
      const words=['濛 山 茶 舍','L A K E   I N N','沿 湖 书 屋','渡 口 旅 店','H A R B O R','云 间 咖 啡','南 汀 小 筑','M I S T B A Y'];
      const text=canvas(768,8*120);
      for(let j=0;j<8;j++){
        text.fillStyle=j%3===1?'#914838':'#203b3e';text.fillRect(0,j*120,768,120);
        text.strokeStyle='#ccb982';text.lineWidth=3;text.strokeRect(6,j*120+6,756,108);
        text.fillStyle='#f4e3bf';text.textAlign='center';text.font='bold 61px "Microsoft YaHei", Arial';text.fillText(words[j],384,85+j*120);
      }
      const labels=mat({map:texture(text)});
      function house(g,wins,names,p,w,d,h,store){
        root.WBDistricts?.anchor(track,'bay',p,w,d,h,store);
        const stucco=pick([0xe9dec8,0xe9dbbe,0xe5e1d2,0xded8c7,0xd3c5ad,0xe6d4b8]),slate=pick([0x364146,0x424642,0x3f4543,0x49575a]),timber=0x533e2e;
        const a=w*.5,b=d*.5,roofh=d*rand(.21,.34),top=h+roofh;
        g.box(move(p,0,-4),w,h+4,d,stucco);
        g.box(move(p,0,-2),w+.14,2.54,d+.13,0x716e63);
        g.box(move(p,0,h-.37),w+.2,.27,d+.25,timber);
        for(let e of [-1,1]){
          g.face(xyz(p,-a-.71,h-.26,e*(b+.8)),xyz(p,a+.71,h-.26,e*(b+.8)),xyz(p,a+.71,top,0),xyz(p,-a-.71,top,0),slate);
          g.face(xyz(p,e*a,h,-b),xyz(p,e*a,h,b),xyz(p,e*a,top,0),null,stucco);
          g.box(move(p,0,h-.39,e*(b+.76)),w+1.55,.23,.22,0x283136);
          {
            const x=e*(a-.13);
            g.box(move(p,x,0,-b),.21,h-.21,.21,timber);
          }
          for(let j=1;j<6;j++)g.box(move(p,0,mix(h-.26,top,j/6),e*(b+.8)*(1-j/6)),w+1.46,.056,.09,0x525b5c);
        }
        g.box(move(p,0,top-.07),w+1.9,.19,.34,0x30383b);
        if(rnd()<.73){
          const s=move(p,w*.29,top-1.4,.88);
          g.box(s,.69,2.27,.7,0xcaad92);g.box(move(s,0,2.26),.83,.17,.84,slate);
        }
        const step=w/round(w/2.69);
        const win=(p,w,h)=>wins.face(xyz(p,-w/2),xyz(p,w/2),xyz(p,w/2,h),xyz(p,-w/2,h));
        for(let y=.75;y<h-2;y+=3.26){
          const lower=y<1.5;
          if(!store||!lower)for(let i=-a+step*.5;i<a;i+=step){
            const base=move(p,i,y,-b-.029);
            win(base,1.54,1.94);g.box(move(base,0,-.126),1.76,.13,.42,0xe0d0b7);
          }
          for(let e of [-1,1])for(let f of [-1,1])win(move(p,e*(a+.04),y,f*d*.207,-e*PI/2),1.49,1.96);
        }
        if(store){
          const shade=pick([0x913828,0x37524d,0x3b5b64,0xbc743f]);
          g.box(move(p,0,.05,-b-.09),w*.87,2.67,.25,0x253739);
          for(let i=-a*.8;i<a*.82;i+=1.16)g.box(move(p,i,.04,-b-.256),.082,2.69,.088,0x996647);
          for(let i=0;i<14;i++){
            let x=mix(-a,a,i/14),r=x+w/14,k=i%2?shade:0xe8d8bb;
            g.face(xyz(p,x,2.92,-b),xyz(p,r,2.92,-b),xyz(p,r,2.51,-b-1.11),xyz(p,x,2.51,-b-1.11),k);
            g.face(xyz(p,x,2.51,-b-1.11),xyz(p,r,2.51,-b-1.11),xyz(p,r,2.33,-b-1.11),xyz(p,x,2.33,-b-1.11),k);
          }
          const num=floor(rand(0,8)),u=names.v.length/3,v=1-(num+1)/8;
          names.vertex(xyz(p,-2.41,2.87,-b-.22),0xffffff,0,v+.001);
          names.vertex(xyz(p,2.41,2.87,-b-.22),0xffffff,1,v+.001);
          names.vertex(xyz(p,2.41,3.62,-b-.22),0xffffff,1,v+.124);
          names.vertex(xyz(p,-2.41,3.62,-b-.22),0xffffff,0,v+.124);
          names.i.push(u,u+1,u+2,u,u+2,u+3);
        }
      }
      for(let [start,end,side] of [[-123,118,1],[185,295,1],[1888,2034,-1],[1963,2122,1],[2056,2248,-1],[2150,2350,1],[2279,2485,-1],[2392,2550,1],[2505,2580,-1],[2984,3099,1]]){
        const g=new Batch(),w=new Batch(),signs=new Batch();
        for(let s=start;s<end;){
          const u=rand(8.6,13.5),v=rand(7.9,10),h=pick([6.86,6.86,10.16]);
          const p=move(at(s),side*(11.71+v*.5+rand(.16,1.81)),.06,0,-side*PI/2);
          house(g,w,signs,p,u,v,h,rnd()<.71);
          let gap=rand(4.51,10.41);
          if(gap>6.54){
            const a=move(at(s+u*.55+gap*.5),side*11.36,-.99);
            plant(a.x,a.y,a.z,rand(8.5,13.3),rnd()<.65?1:2,true);
          }
          s+=u+gap;
        }
        g.emit(solid,2,460);w.emit(glass,1,347);signs.emit(labels,1,246);
      }
    }
    village();
    function landmarks(){
      const city=new Batch(),st=new Batch(),fabric=new Batch();
      // Tiered ridge pavilion silhouetted over the hairpin approach.
      function tower(p,s){
        const vermilion=0x7e3522,roof=0x354348,brass=0xe0ab58,stone=0xb4afa1;
        cylinder(city,move(p,0,-43),8*s,6.12*s,45,stone,8);
        cylinder(city,move(p,0,2),6.35*s,6.35*s,.51,0xe0d7bb,8);
        for(let i=0;i<5;i++){
          const base=2.51+i*4.18*s,r=(5-.59*i)*s,v=move(p,0,base);
          cylinder(city,v,r*.86,r*.83,3.7*s,0xe0c7a0,8);
          cylinder(city,v,r*1.02,r*1.02,.38*s,0x633626,8);
          for(let k=0;k<8;k++){
            const m=move(v,0,0,0,k*PI/4),u=tau*k/8,z=u+PI/4;
            city.box(move(m,0,0,r*.91),.29*s,3.55*s,.3*s,vermilion);
            city.box(move(m,0,1.15*s,.8*r,PI/8),.76*s,1.39*s,.38*s,0x433229);
            const V=(a,d,h)=>xyz(v,r*d*cos(a),h*s,r*d*sin(a));
            const A=V(u,1.46,3.62),B=V(z,1.46,3.62),C=V((u+z)*.5,1.31,3.04),D=V(u,.7,4.4),E=V(z,.7,4.4);
            city.face(A,C,D,null,roof);city.face(C,E,D,null,roof);city.face(C,B,E,null,roof);
            city.face(A,V(u,1.46,3.49),V((u+z)*.5,1.31,2.91),C,brass);
            city.face(C,V((u+z)*.5,1.31,2.91),V(z,1.46,3.49),B,brass);
          }
        }
        cylinder(city,move(p,0,2.51+20.9*s),2.07*s,.3*s,2.09*s,roof,8);
        cylinder(city,move(p,0,2.51+22.94*s),.36*s,.05,2.89*s,brass,8);
      }
      tower(local(353,47,-477),1.4);tower(local(777,36,-155),1.05);
      // Stone railway arches across the inlet, entirely beyond the drivable corridor.
      const ink=0x445357;
      for(let i=0;i<12;i++){
        const x=55-32*i,z=-343,bridge=local(x,0,z);
        city.box(move(bridge,0,-2),5.6,6.83,7,0x7b7667);
        city.box(move(bridge,0,4.5),6.13,.58,7.41,0xa9a697);
        if(i===11)break;
        city.box(move(bridge,-16,17.63),32,.84,7.6,0x666a63,1);
        city.box(move(bridge,-16,18.39),32,.42,7.78,0xb9b3a4,1);
        city.box(move(bridge,0,18.5),.18,4.91,.18,ink);
        city.box(move(bridge,-16,23.17),32,.056,.065,ink);
        for(let j=0;j<12;j++){
          const a=PI*j/12,b=PI*(j+1)/12;
          const v=(a,e,r)=>xyz(bridge,-16+r*cos(a),4.9+sin(a)*r*.871,e*3.2);
          for(let e of [-1,1]){
            const A=v(a,e,13.29),B=v(b,e,13.29),C=v(b,e,14.31),D=v(a,e,14.31);
            city.face(A,B,C,D,j%2?0xcbbfaa:0xbbae9e);
            city.face(C,D,[D[0],17.69,D[2]],[C[0],17.69,C[2]],0x989382);
          }
          city.face(v(a,-1,13.29),v(a,1,13.29),v(b,1,13.29),v(b,-1,13.29),0x726657);
        }
        for(let t of [-32,0])city.box(move(bridge,t,4.83),3.4,12.85,6.4,0x999486);
      }
      for(let [x,z] of [[54,-343],[-308,-343]]){
        for(let i=0;i<28;i++){
          const X=x+rand(-14,14),Z=z+rand(-25,25),u=rand(11,22);
          rock(st,X,-3,Z,rand(5,13),u,rand(5,15),0x737667);
          plant(X,u*.52,Z,rand(10,17),0);
        }
      }
      for(let i=0;i<9;i++){
        const s=[1936,1989,2102,2180,2190,2200,2283,2376,2518][i],p=at(s);
        function flag(x){return xyz(p,x,6.05+x*x*.014,0);}
        for(let e of [-1,1])city.box(move(p,e*9.3,-.28),.13,7.81,.13,ink);
        for(let j=0;j<32;j++){
          const x=(j-16)*.58,a=flag(x),b=flag(x+.58),mid=flag(x+.29);mid[1]-=.65;
          const c=pick([0xe6a33a,0xb04d3b,0xefeacf,0x426663,0xf5c059]);
          fabric.face(a,b,mid,null,c);
        }
      }
      reflect(city.emit(solid,1));fabric.emit(solid,1,410);st.emit(stone,1);
      for(let start=0;start<3200;start+=240){
        let g=new Batch();
        for(let s=start;s<start+240;s+=rand(5,10)){
          if(s<329||s>1880&&s<2570||s>2960)continue;
          const e=s<610||s>2600?1:s<1030?-1:s<1450?-1:1;
          if((s>710&&s<803)||(s>945&&s<1119)||(s>1290&&s<1460)||(s>2670&&s<2790))continue;
          const [x,y,z]=point(s,e*rand(17.4,21.4),-2.18);
          if(coast(x,z)>7&&inland(x,z)>3){
            rock(g,x,y,z,rand(3,6.1),rand(5.2,14.2),rand(3,6.4),pick([0x888477,0x9a9583,0x75776c,0x726f67]));
          }
        }
        g.emit(stone,2,349);
      }
    }
    landmarks();
    // Projective water reflections. The ray to each virtual mirrored point meets its local water plane.
    function reflect(mesh){
      const shade=new T.ShaderMaterial({
        transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,toneMapped:false,
        vertexShader:`
          varying vec3 tint;varying float opacity;
          void main(){
            float tide=distance(position.xz,vec2(450.,-175.))<159.?10.:0.;
            vec3 mir=vec3(position.x,tide-max(position.y-tide,.0),position.z);
            float f=clamp((cameraPosition.y-tide)/max(.01,cameraPosition.y-mir.y),0.,1.);
            vec3 p=mix(cameraPosition,mir,f);p.y=tide+.016;
            tint=sqrt(color)*vec3(.78,.91,1.);
            opacity=.45*(1.-smoothstep(58.,363.,distance(cameraPosition,position)))*(1.-smoothstep(8.,27.,position.y-tide)*.84);
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
          }`,
        fragmentShader:`
          varying vec3 tint;varying float opacity;
          void main(){
            vec2 q=floor(gl_FragCoord.xy*vec2(.16,.85));
            float k=fract(sin(dot(q,vec2(12.789,78.56)))*4629.35);
            gl_FragColor=vec4(tint,opacity*(.28+.65*k));
          }`
      });
      const shadow=add(mesh.geometry,shade);shadow.renderOrder=-1;
    }



    root.WBDistricts?.create({scene:world,track,renderer,add,at,terrain:realGround,move,xyz,plant});
    for(let b of trees.values())b.emit(leaves,2,518);



    const advanceScenery=root.WBFlow?.build(world,track,dynamic);
    function tick(ctx){
      const cam=ctx.camera;if(!cam)return;
      for(let obj of follow)obj.position.copy(cam.position);
      for(let timer of timers)timer.value=ctx.clock||0;
      if(advanceScenery){advanceScenery(ctx,cam);return}
      for(let [m,b,limit,casts] of dynamic){
        const d=b.center.distanceTo(cam.position)-b.radius;
        m.visible=!limit||d<limit;if(casts)m.castShadow=d<87;
      }
    }
    track.update=tick;
  }
})(typeof window!=='undefined'?window:globalThis);