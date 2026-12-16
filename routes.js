/* 雾湾公路 | Routes 08 and 09 · original procedural scenery. Coordinates are metres. */
(function (root) {
  'use strict';
  const {PI, sin, cos, atan2, sqrt, abs, max, min, floor, ceil, round, hypot, pow} = Math;
  const tau = 2 * PI, clamp=(x,a=0,b=1)=>min(b,max(a,x)), mix=(a,b,t)=>a+(b-a)*t,
        wrap=(s,L)=>s-L*floor(s/L), smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a)); return t*t*(3-2*t);};
  // Uniform cubic B-spline (second derivative continuous), spatially re-sampled for the driveline.
  function route(id,spec) {
    const shore=id==="coast";
    const controls=spec?spec.controls:shore?
      [[0,8,0],[0,8,-125],[0,8,-315],[134,13,-527],[129,20,-785],[44,25,-1002],[187,32,-1240],[561,43,-1253],[985,43,-1250],[1264,32,-1221],[1404,22,-1069],[1261,16,-837],[1085,11,-718],[1132,9,-535],[1388,7,-479],[1512,6,-285],[1402,6,-51],[1223,9,116],[930,15,188],[779,21,385],[550,25,534],[303,18,507],[6,10,391],[0,8,125]]:
      [[0,12,0],[0,12,-125],[0,14,-260],[94,26,-323],[333,41,-333],[396,47,-397],[337,55,-486],[40,70,-457],[-87,79,-538],[15,87,-673],[220,89,-636],[377,95,-647],[452,105,-772],[623,111,-899],[755,120,-779],[665,124,-581],[574,127,-477],[686,127,-370],[872,122,-459],[958,114,-370],[864,102,-227],[581,91,-232],[511,83,-131],[674,72,-27],[838,64,-21],[873,58,117],[768,47,261],[658,45,133],[483,38,92],[306,28,240],[170,21,322],[0,14,251],[0,12,125]];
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
    const zones=spec?spec.zones(marks):shore?[[0,'白沙长滩'],[marks[5],'跨海大桥'],[marks[10],'风车半岛'],[marks[14],'潮汐港'],[marks[19],'夕照弯']]:[[0,'稻香山麓'],[marks[3],'青崖十八弯'],[marks[9],'云顶茶园'],[marks[15],'悬松峡'],[marks[23],'梯田古镇'],[marks[28],'雁归谷']];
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
    return {id,title:spec?spec.title:shore?"海风快速路":"山城梯田",length,halfWidth:6,zones,at,nearest,isWater:spec?((x,z)=>spec.water(x,z)<0):((x,z)=>coast(x,z,id)<0),update(){}};
  }
  function create(id,scene,renderer){
    const track=route(id);
    if(scene && renderer) dress(track,scene,renderer);
    return track;
  }
  root.WBRoutes={create,designed(spec,scene,renderer){
    const track=route('campus',spec);
    if(scene&&renderer)dress(track,scene,renderer,spec);
    return track;
  }};
  function coast(x,z,id){
    if(id==='coast')return min(x+22-99*Math.exp(-(((z+655)/305)**2)),z+1297-441*Math.exp(-(((x-731)/339)**2)),1521-x+12*sin(z/93),570-z+22*sin(x/119));
    return min(x+128-21*sin(z*.012),z+1000,371-z+16*sin(x*.016),hypot(x-215,(z+76)*1.34)-149);
  }
  function dress(track,scene,renderer,spec){
    const T=root.THREE,L=track.length,at=track.at,isSea=track.id==='coast';
    const waterEdge=spec?spec.water:((x,z)=>coast(x,z,track.id));
    let seed=isSea?753002:6978531;
    function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    const rand=(a,b)=>mix(a,b,rnd()),pick=a=>a[floor(rnd()*a.length)],frac=x=>x-floor(x);
    function hash(x,z){return frac(43758.5453*sin(x*127.1+z*311.7));}
    function noise(x,z){const i=floor(x),j=floor(z),u=smooth(0,1,x-i),v=smooth(0,1,z-j);
      return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);}
    function xyz(q,d=0,h=0,f=0){return [q.x+cos(q.yaw)*d-sin(q.yaw)*f,q.y+h,q.z-sin(q.yaw)*d-cos(q.yaw)*f];}
    function point(s,d,h=0){return xyz(at(s),d,h);}
    function local(x,y,z,yaw=0){return {x,y,z,yaw};}
    function move(p,d,h=0,f=0,yaw=0){return local(...xyz(p,d,h,f),p.yaw+yaw);}
    const world=new T.Group();world.name=track.title;scene.add(world);
    const dynamic=[], timers=[],follow=[], animate=[], campusLOD=[];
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
    const pineTrim=0x293e3c,brick=0xb74429,bone=0xefe6d0;
    function beam(g,a,b,w,tint){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A).normalize();
      const x=v.clone().cross(new T.Vector3(0,abs(v.y)<.91?1:0,abs(v.y)<.91?0:1)).normalize().multiplyScalar(w*.5);
      const z=v.clone().cross(x),row=(p,k)=>p.clone().addScaledVector(x,k===1||k===2?1:-1).addScaledVector(z,k<2?-1:1).toArray();
      for(let k=0;k<4;k++){const j=(k+1)%4;g.face(row(A,k),row(A,j),row(B,j),row(B,k),tint);}
    }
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
          vec3 sky=mix(${isSea?"vec3(1.,.898,.747),vec3(.165,.485,.761)":"vec3(1.,.917,.79),vec3(.314,.489,.622)"},1.-exp(-3.65*e));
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
              float line=(${isSea?"0.26":"1.42"})*((.087+.205*f-.048*j)+.016*sin(k.x*4.+k.y*3.));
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
            vec3 c=mix(${isSea?"vec3(.025,.426,.542),vec3(.315,.674,.764)":"vec3(.171,.302,.221),vec3(.431,.58,.481)"},f*f);
            c+=vec3(.03,.064,.071)*(waves+ripple-.93);
            c+=vec3(1.,.883,.662)*(6.*pow(max(0.,glint),491.)+.55*pow(max(0.,glint),21.));
            c=mix(c,vec3(.77,.817,.834),smoothstep(110.,660.,r));gl_FragColor=vec4(c,1.);
          }`});
      const sea=add(new T.PlaneGeometry(4500,4500).rotateX(-PI/2),water);
      sea.position.set(650,0,-425);
    }
    // Wet aggregate, longitudinal rubber wear and translucent water films painted into roughness.
    function roadMaterial(){
      const w=512,h=2048,c=canvas(w,h),r=canvas(w,h),a=c.createImageData(w,h),b=r.createImageData(w,h);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=i-w*.5,k=(j*w+i)*4;
        const wear=abs(abs(x)-115),oil=8*max(0,1-abs(wear-37)/26)+1.5*sin(i*1.25);
        const grit=(rnd()+rnd()-1)*39+7*noise(i*.34,j*.31)+4*noise(i*.13,j*.15);
        const wet=clamp((noise(i/71,j/210)+noise(i/118,j/90)*.29-.646)*4)*smooth(0,130,min(j,h-j));
        let v=(isSea?69:58)+grit*.73-oil+rand(-3,3)+3*sin(x*.115)-wet*4;
        if(abs(x)>246)v*=.82;
        const white=abs(abs(x)-233)<3.7, yellow=isSea ? abs(x)<3.7 && (j%256)<149 : abs(x)<3.3;
        if(white||yellow){v+=135*min(1,rnd()+.62);if(rnd()<.027)v*=.49;}
        a.data[k]=v+(yellow?27:0);a.data[k+1]=v+(yellow&&!isSea?-32:4);a.data[k+2]=v+(yellow&&!isSea?-113:9);a.data[k+3]=255;
        b.data[k]=b.data[k+1]=b.data[k+2]=(isSea?190:165)+.65*grit-wet*43;b.data[k+3]=255;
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
    stone.userData.mistbaySurface='ground';
    // Shared relief stone: allocated lazily once per detached course, disposed with it.
    let polished;
    function cutStone(){
      if(polished)return polished;
      const kit=root.WBFlagshipAssets?.stone?.(T);
      if(!kit?.map)return polished=stone;
      for(const map of [kit.map,kit.normalMap,kit.roughnessMap])if(map){
        map.wrapS=map.wrapT=T.RepeatWrapping;
        map.anisotropy=min(6,renderer.capabilities.getMaxAnisotropy());
      }
      polished=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,map:kit.map,
        normalMap:kit.normalMap||null,roughnessMap:kit.roughnessMap||null,normalScale:new T.Vector2(.49,.49),roughness:.97,metalness:0,envMapIntensity:.21});
      polished.name='HQ:雨后切石';return polished;
    }
    // A kerb is lower than the barrier behind it: all additions stay well outside the 12 m road.
    function shoulders(){
      for(let start=-138;start<420;start+=93){
        const rock=new Batch(),iron=new Batch();
        for(let side of [-1,1]){
          const f=(s,d,y=0)=>point(s,d*side,y);
          for(let i=0;i<93;i++){
            const s=start+i,a=s+.008,b=s+.992,shade=.90+.14*hash(s,side);
            const edge=(g,d,h,e,j,t,u=1,v=1)=>g.face(f(a,d,h),f(a,e,j),f(b,e,j),f(b,d,h),t,u,v);
            // Bevel with rough cap, recessed mortar and a narrow aged ochre marker.
            edge(rock,6.31,-.019,6.31,.001,col(0x9f9990,shade),.05,.5);
            edge(rock,6.31,.001,6.383,.027,col(0xd4cabb,shade),.021,.5);
            edge(rock,6.383,.027,6.565,.027,col(0xdbd7cd,shade),.139,.5);
            edge(rock,6.565,.027,6.638,.001,col(0xc0b8a6,shade),.017,.5);
            edge(rock,6.638,.001,6.638,-.026,0x938a76,.04,.5);
            for(const t of [a,b])rock.face(f(t,6.31,-.019),f(t,6.31,.001),f(t,6.638,.001),f(t,6.638,-.026),0x69685c,.04,.17);
            edge(iron,6.235,.001,6.31,.001,0x685f52);
            if((s+144)%6===1&&hash(s,94)>.19)edge(iron,6.411,.03,6.446,.03,hash(s,6)>.6?0x9c7845:0xd2a350);
            // Large-format weathered wall panels. Preserve the original rail height.
            const top=side<0&&s<125?.29:.48;
            edge(rock,8.085,-.092,8.085,top-.07,col(0xb9afa0,.87+.15*hash(floor(s/3),side)),.23,.5);
            edge(rock,8.065,top-.07,8.065,top+.004,0xc7bdb2,.035,.5);
            edge(rock,8.065,top+.004,8.585,top+.004,0xe3dccc,.26,.5);
            edge(iron,7.986,-.034,8.08,-.034,0x736e5f);
            if((s+48)%12===0){
              const q=at(s+.25);
              iron.box(move(q,side*8.035,top-.188),.045,.11,.268,0x545555,1);
              iron.box(move(q,side*8.003,top-.166),.021,.067,.195,side<0?0xeeb062:0xf4ecd2,1);
            }
            if((s+144)%9===0){
              const frame=(a,b,d,e,y,c)=>iron.face(f(a,d,y),f(b,d,y),f(b,e,y),f(a,e,y),c);
              frame(s+.08,s+.94,6.015,6.307,.003,0x60605c);
              frame(s+.115,s+.905,6.034,6.284,.006,0x292d2e);
              for(let j=0;j<11;j++)frame(s+.133+j*.07,s+.168+j*.07,6.034,6.284,.008,0x6a6c68);
              frame(s+.09,s+.924,6.154,6.181,.011,0x797c76);
            }
          }
        }
        rock.emit(cutStone(),1,120).name='HQ:东苑·花岗岩路缘 '+start;
        iron.emit(solid,1,97).name='HQ:东苑·雨箅与反光钉 '+start;
      }
    }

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
          const bridge=isSea&&s>1220&&s<2340,paved=spec?true:isSea?(s<390||s>5220||bridge||(s>3290&&s<4120)):(s<240||s>L-325||s>3370&&s<4100||s>1460&&s<1670),outside=q.curve*side>(isSea?.0037:.006);
          strip(edge,5.999,-.003,7.07,-.021,outside?(floor(i/2)%2?0xf8efda:isSea?0x11757a:0xc98435):paved?0xb2ae9d:0x898477,.5,.75);
          strip(edge,7.07,-.021,10.9,-.18,paved?0xaaac9f:isSea?0xbab485:0x879052);
          strip(edge,10.9,-.18,11.3,-3.4,0x897d65);
          if(paved||!isSea&&q.curve*side>.004){
            const quay=side===-1&&(s<125||s>L-185);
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
      if(spec)roadMat.userData.wbWetness=.30;
      surface.emit(roadMat,1);edge.emit(stone,1);rail.emit(solid,1);if(spec)shoulders();
    }
    // Landform derived from a coarse signed-distance field around the road.
    const samples=[],stride=3.2,grid=new Map(),tile=24,key=(x,z)=>floor(x/tile)*4096+floor(z/tile);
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
    // Stepped paddies, cloud tea and deep rock valleys versus wide sandy shallows.
    const step=spec?7.5:isSea?6.5:5,X0=spec?-425:isSea?-114:-220,Z0=spec?-455:isSea?-1386:-1050,
          NX=spec?330:isSea?269:279,NZ=spec?242:isSea?315:301,H=new Float32Array(NX*NZ);
    function relief(x,z){if(spec)return -2.2+5.41*smooth(-6,8,waterEdge(x,z));
      const [d,p]=distRoad(x,z),e=waterEdge(x,z);
      let h;
      if(isSea){
        const prom=9+22*noise(x*.0075,z*.007)+5*noise(x*.046,z*.046);
        h=-3+(3+prom)*smooth(-12,125,e);
        if(x>1140&&z> -480&&z<185)h=mix(-3,5.83,smooth(-6,15,e));
        if(p&&d<47){
          const bridge=p.s>1220&&p.s<2340;
          const y=bridge?mix(-3,p.y-.67,smooth(1,51,e)):p.y-.67;
          const town=p.s<280||p.s>L-330||p.s>3250&&p.s<4030;
          h=mix(y,h,smooth(town?19:12.3,47,d));
          h=mix(-3,h,smooth(-6,2,e));
        }
      }else{
        const m=clamp((184-z)/965),foothill=max(0,.041*x-.075*z+8),jagged=noise(x*.008,z*.008);
        const base=foothill+12*(jagged-.4)+5*noise(.021*x,z*.024)+pow(m,1.2)*(56*jagged+18*noise(x*.016,z*.022));
        h=-3+(3+max(5,base))*smooth(-9,75,e);
        if(p&&d<48){
          const village=p.s>3370&&p.s<4110||p.s<230||p.s>L-235;
          h=mix(p.y-.67,h,smooth(village?18:11.8,48,d));
        }
        const height=z>-346?3.25:5.12;
        if(d>14&&h>3)h=mix(h,floor(h/height)*height,smooth(14,26,d));
      }
      return h;
    }
    function terrain(x,z){
      const a=(x-X0)/step,b=(z-Z0)/step,i=floor(a)+NX*floor(b),u=frac(a),v=frac(b);
      const y=H[i],w=H[i+NX+1];
      if(!Number.isFinite(y+w)||a<0||a>NX-2)return relief(x,z);
      return u>v?y*(1-u)+H[i+1]*(u-v)+w*v:y*(1-v)+H[i+NX]*(v-u)+w*u;
    }
    function land(){
      const colors=[],distance=[];
      for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){
        const x=X0+i*step,z=Z0+j*step,k=j*NX+i,y=H[k]=relief(x,z),e=distance[k]=waterEdge(x,z),v=noise(.014*x,.016*z);
        const tint=spec?(e<10?0x928458:v<.45?0x738646:0x82934e):isSea?(e<27?0xe4ce9c:e<54?0xd3bf85:x>1190&&z> -480&&z<185?0xa3a194:v<.46?0x8d965b:0xa5a361)
          :e<5?0x877c56:y>90?(v>.44?0x414d3f:0x78643f):z< -336?(floor(y/5.12)%2?0x92824c:0x77703e):[0x9c8351,0x8e7034,0x71713b,0xba9555][wrap(floor(y/3.25),4)];
        colors.push(col(tint,.77+v*.38+.18*noise(.056*x,.067*z)));
      }
      for(let J=0;J<NZ-1;J+=44)for(let I=0;I<NX-1;I+=44){
        const g=new Batch(),w=min(45,NX-I);
        for(let j=J;j<=min(J+44,NZ-1);j++)for(let i=I;i<I+w;i++){
          const x=X0+i*step,z=Z0+j*step,k=j*NX+i,l=(j-J)*w+i-I;
          g.vertex([x,H[k],z],colors[k],x/10,z/10);
          if(i>I&&j>J&&distance[k]> -22)g.i.push(l-w-1,l-1,l,l-w-1,l,l-w);
        }
        if(g.i.length)g.emit(stone,1,685);
      }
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
      const ink=0x172d37,lime=isSea?0xffbd49:0xc84f2f,cream=0xf2ecda;
      const free=s=>min(...[1,2,3].map(i=>abs(s-L*i*.25)))>8;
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
      ctx.fillStyle=isSea?'#133c4e':'#4d2a25';ctx.fillRect(0,0,2048,192);
      for(let j=0;j<2;j++){
        ctx.fillStyle=isSea?'#ffb250':'#e2b15f';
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
          const p=at(s),town=isSea?s>3290&&s<4120:s>3370&&s<4100,quay=s<136||s>L-180;
          for(let e of [-1,1]){
            if(!quay&&!town){
              g.box(move(p,e*8.32,-.24),.14,.89,.19,0x656967);
              g.box(move(p,e*8.3,.55),.18,.11,.23,s%10?0xede9ce:0xf5a137);
            }else if(s%10===0&&!(quay&&e===-1)){
              g.box(move(p,e*8.35,.41),.39,.36,.35,0xa19780);g.box(move(p,e*8.35,.72),.45,.06,.4,cream);
            }
            if(!free(s))continue;
            if(s%25===0&&((town&&e===-1)||(e===1&&(quay||s>L-290||s<290)))&&s!==0){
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
            if(s%(isSea?25:15)===0&&p.curve*e>(isSea?.0041:.0057)){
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
    if(!spec)roadside();
    function cylinder(g,p,r,s,h,tint,n=10){
      for(let i=0;i<n;i++){
        const a=tau*i/n,b=tau*(i+1)/n;
        g.face(xyz(p,r*cos(a),0,r*sin(a)),xyz(p,r*cos(b),0,r*sin(b)),xyz(p,s*cos(b),h,s*sin(b)),xyz(p,s*cos(a),h,s*sin(a)),tint);
        if(s>0)g.face(xyz(p,s*cos(a),h,s*sin(a)),xyz(p,s*cos(b),h,s*sin(b)),xyz(p,0,h),null,tint);
      }
    }

    // Seawater mist abrades the edges first. Keep detail outside the driving deck.
    function bridgeSteel(){
      for(const s of [1570,2010]){
        const p=at(s),flange=new Batch(),metal=new Batch(),crimson=0xa33924,light=0xdb5a3b,steel=0x475665;
        for(const e of [-1,1]){
          const leg=move(p,10.4*e,0,0);
          for(let i=0;i<=11;i++){
            const h=i*5.1+.9;
            flange.box(move(leg,0,h),3.76,.123,6.64,crimson,1);
            for(const f of [-1,1])for(const d of [-1,1]){
              flange.box(move(leg,d*1.663,h-.49,3.36*f),.32,1.06,.2,crimson,1);
              for(let k=-1;k<=1;k++)flange.box(move(leg,d*1.663,h+.3*k,3.477*f),.128,.135,.04,light);
            }
          }
          for(const f of [-1,1]){
            for(const d of [-1,1]){
              flange.box(move(leg,d*1.769,0,3.315*f),.166,58.72,.198,light);
              metal.box(move(leg,d*.76,0,3.41*f),.072,58.72,.082,0x612c24);
            }
            for(let h=.42;h<57;h+=1.62)metal.box(move(leg,0,h,3.421*f),1.56,.071,.063,crimson);
          }
          for(let h of [4,21.2,40.12,54.4]){
            flange.box(move(leg,0,h),4.25,.24,7.29,0x833223,1);
            for(let f of [-1,1]){
              metal.box(move(leg,0,h+.31,3.49*f),3.96,.21,.32,steel,1);
              metal.box(move(leg,0,h+.6,3.46*f),4,.071,.23,0xedb260,1);
              for(let i=-4;i<=4;i++)metal.box(move(leg,.472*i,h+.29,3.45*f),.066,.922,.072,steel);
              metal.box(move(leg,0,h+1.18,3.45*f),4,.08,.08,steel,1);
            }
          }
        }
        for(const h of [21.42,40.3,54.7])for(let n=-8;n<=8;n++){
          flange.box(move(p,n,h-.11,0),.128,.131,4.74,crimson,1);
          for(let f of [-1,1])metal.box(move(p,n,h+.136,f*2.439),.094,2.73,.099,crimson);
        }
        flange.emit(solid,2,330).name='HQ:跨海悬索桥·塔柱节点 '+s;
        metal.emit(solid,1,252).name='HQ:跨海悬索桥·检修道 '+s;
      }
      for(let part=0;part<4;part++){
        const steel=new Batch(),lamps=new Batch();
        for(let i=0;i<40;i++){
          const s=1220+part*280+i*7,p=at(s),q=at(s+7);
          for(const e of [-1,1]){
            for(let y of [.714,.951,1.2])beam(steel,xyz(p,e*8.327,y),xyz(q,e*8.327,y),.041,0x953722);
            steel.box(move(p,e*8.35,.51),.32,.24,.35,0x774135);
            steel.box(move(p,e*8.35,.72),.355,.047,.42,0xd27144);
            if(i%5===1&&min(abs(s-1570),abs(s-2010))>10){
              const pole=move(p,e*8.051,.43),a=xyz(pole,0,6.06),b=xyz(pole,-1.75*e,6.77);
              steel.box(move(pole,0,-.11),.27,.83,.252,0x592d28);
              steel.box(pole,.128,6.15,.139,0xa83c27);
              beam(steel,a,b,.122,0xa83c27);beam(steel,xyz(pole,0,5.41),b,.065,0x792d24);
              lamps.box(move(pole,-1.92*e,6.71),1.1,.157,.32,0x536168,1);
              lamps.box(move(pole,-1.92*e,6.65),.97,.059,.28,0xffe4ae,1);
            }
          }
        }
        steel.emit(solid,1,297).name='HQ:跨海悬索桥·防眩栏 '+part;
        lamps.emit(solid,1,306).name='HQ:跨海悬索桥·臂灯 '+part;
      }
    }
    // Recessed door leaves, lock rods and weathering, with no external marks or logos.
    function dryDock(){
      const b=canvas(1024,256),W=1024,H=256,faces=new Batch(),far=new Batch(),rebars=new Batch();
      b.fillStyle='#e9e8e4';b.fillRect(0,0,W,H);
      for(let k=0;k<40;k++){
        const x=14+19*k,g=b.createLinearGradient(x,0,x+19,0);
        for(const [n,v] of [[0,'#838484'],[.14,'#a2a2a2'],[.25,'#ebeaeb'],[.63,'#efefed'],[.81,'#bbbbbc'],[1,'#858585']])g.addColorStop(n,v);
        b.fillStyle=g;b.fillRect(x,10,19,237);
      }
      b.fillStyle='#888';b.fillRect(768,0,256,256);
      for(let col=0;col<2;col++)for(let row=0;row<5;row++){
        const x=772+col*124,y=7+row*49;
        b.fillStyle='#c7c7c6';b.fillRect(x,y,120,47);b.fillStyle='#999';b.fillRect(x+9,y+6,102,34);b.fillStyle='#ddd';b.fillRect(x+10,y+9,100,32);
      }
      for(let i=0;i<3700;i++){
        b.fillStyle=i%3?'#6b49302b':'#6e64522d';const a=hash(i,5329)*1024,d=hash(i,816),y=d**3*252;
        b.fillRect(a,i%4?y:254-y,.4+hash(i,19)*2.3,1+hash(i,27)*13);
      }
      const fabric=mat({map:texture(b)});
      function sheet(g,p,x,y,z,w,h,front,tint){
        const i=g.v.length/3,u=front?.752:.001,v=front?.999:.746;
        g.vertex(xyz(p,x-w/2,y,z),tint,u,.002);g.vertex(xyz(p,x+w/2,y,z),tint,v,.002);
        g.vertex(xyz(p,x+w/2,y+h,z),tint,v,.998);g.vertex(xyz(p,x-w/2,y+h,z),tint,u,.998);
        g.i.push(i,i+1,i+2,i,i+2,i+3);
      }
      return {
        cell(p,side,tint){
          const q=move(p,0,0,0,-side*PI/2);
          sheet(faces,q,0,.06,-1.282,12.022,2.41,false,tint);
          for(const d of [-1,1]){
            const o=move(p,0,0,0,d<0?PI:0);
            sheet(faces,o,0,.06,-6.058,2.42,2.4,true,tint);
            for(let i of [-1,-.34,.34,1])rebars.box(move(o,i,.13,-6.088),.047,2.25,.053,0x859090);
            for(let i of [-1,1])rebars.box(move(o,i*.65,.97,-6.118),.55,.059,.052,0xb7c1bb);
          }
          for(let h of [.042,2.421])rebars.box(move(q,0,h,-1.294),12.09,.063,.071,col(tint,.56));
          rebars.box(move(q,side*4.27,1.38,-1.291),1.41,.42,.03,0xd4d2b8);for(let j=0;j<3;j++)rebars.box(move(q,side*(4.29-.06*j),1.46+.113*j,-1.312),1.04-.12*j,.044,.015,0x535459);
          for(let d of [-1,1])rebars.box(move(q,d*5.93,.01,-1.298),.16,2.5,.119,col(tint,.78));
        },
        finish(){
          for(let s of [3390,3502,3614,3731,3855,3981]){
            const p=move(at(s),-33,-1.52,0,PI/2);
            for(let e of [-1,1]){
              for(let i=-41;i<12;i+=2.5){
                beam(far,xyz(p,2.813*e,26.52,i),xyz(p,2.813*e,24.19,i+2.45),.156,0x8f3722);
                far.box(move(p,2.821*e,24.17,i),.097,2.36,.149,0xf59940);
                far.box(move(p,2.821*e,26.47,i),.086,1.11,.086,0x454e51);
              }
              far.box(move(p,2.812*e,27.51,-14.5),.112,.087,55.74,0x3a4446);
            }
            for(let d of [-1,1]){
              for(let k=-4;k<=4;k++){
                far.box(move(p,k*.84,11.21,-26+1.253*d),.36,.64,.054,0x4d4134);
                far.box(move(p,k*.84,11.78,-26+1.253*d),.79,.119,.066,0x2e3c42);
              }
              for(let k=0;k<4;k++)far.box(move(p,3.61*d,27.56,8.15+k*1.56),.244,1.24,.116,0xd3c4b0);
              for(let i=0;i<4;i++)far.box(move(p,5.98*d,2.08+i*.61,-6.703),1.19,.26,.092,0x473d36);
            }
            for(let d of [-1,1]){
              far.box(move(p,0,23.08,d*8.079),15.3,.26,.31,0x8b512c);
              for(let k=-6;k<=6;k++)far.box(move(p,k,23.14,d*8.079),.15,1.92,.25,0x996539);
            }
          }
          faces.emit(fabric,1,285).name='HQ:潮汐港·锈蚀波纹板';
          rebars.emit(solid,1,183).name='HQ:潮汐港·锁杆与门框';
          far.emit(solid,1,349).name='HQ:潮汐港·起重机桁架';
        }
      };
    }

    function coastalStructures(){
      bridgeSteel();const dock=dryDock();
      const orange=0xce4427,soft=0xf5ebce,navy=0x233845,steel=0x557680,ink=0x33434c;
      const g=new Batch(),spans=new Batch(),wires=new Batch();
      // A real underdeck, two hollow portals, twin banks of vertical suspension hangers.
      for(let s=1220;s<2340;s+=7){
        const a=at(s),b=at(s+7);
        for(let e of [-1,1]){
          spans.face(xyz(a,e*11.32,-.16),xyz(b,e*11.32,-.16),xyz(b,e*11.32,-3.2),xyz(a,e*11.32,-3.2),brick);
          spans.face(xyz(a,e*8.02,.44),xyz(b,e*8.02,.44),xyz(b,e*8.02,.57),xyz(a,e*8.02,.57),orange);
          spans.box(move(a,e*8.35,.44),.16,1.02,.19,orange);
          beam(spans,xyz(a,e*8.35,1.39),xyz(b,e*8.35,1.39),.17,orange);
        }
        if((s-1220)%70===0&&(s<1545||s>2025)){
          g.box(move(a,0,-a.y-3),11,a.y,6.2,0x8b908c);
          g.box(move(a,0,-6),19.4,3.36,8.67,steel);
        }
      }
      for(let s of [1570,2010]){
        const p=at(s);g.box(move(p,0,-p.y-2),36,6,17,0x747b78);
        for(let e of [-1,1]){
          g.box(move(p,e*11.61,3-p.y),6,p.y-6,10,orange);
          g.box(move(p,e*10.4,-3.5),3.62,63.9,6.5,orange);
          g.box(move(p,e*10.4,59.38),3.94,2.27,6.99,brick);
          g.box(move(p,e*10.4,61.62),.44,2.12,.44,soft);
          for(let side of [-1,1])g.box(move(p,e*10.4,-2,3.28*side),1.66,61.46,.26,0x993624);
        }
        for(let h of [-3.8,21.42,40.3,54.7]){
          g.box(move(p,0,h),21.4,2.94,4.65,orange,1);
          for(let f of [-1,1])g.box(move(p,0,h+1.16,2.36*f),20.8,.76,.2,0x9f3024);
        }
        for(let e of [-1,1])for(let h of [24.22,43.1]){
          beam(g,xyz(p,e*8.91,h),xyz(p,-e*8.91,h+(h>40?12:17)),.91,brick);
        }
      }
      for(let [u,v] of [[1260,1570],[1570,2010],[2010,2320]]){
        const n=round((v-u)/8);
        for(let e of [-1,1]){
          let last;
          for(let i=0;i<=n;i++){
            const t=i/n,p=at(mix(u,v,t)),h=6.1+52.8*(u===1260?t*t:v===2320?(1-t)**2:(2*t-1)**2);
            const A=xyz(p,e*9.49,h);
            if(last)beam(wires,last,A,.48,orange);
            if(i%2===0)beam(wires,A,xyz(p,e*9.49,-.1),.15,0x932c1e);
            last=A;
          }
        }
      }
      g.emit(solid,1);spans.emit(solid,1);wires.emit(solid,1);
      // Long rows of nacelles above the headland; individual rotors turn at unequal rates.
      const wind=new Batch();
      for(let [x,z,h] of [[1160,-1092,58],[1261,-1023,62],[1167,-963,52],[1066,-927,76],[1070,-792,62],[1021,-704,63],[953,-667,65],[1026,-556,76],[1128,-464,59],[1219,-408,48],[182,-733,57],[253,-871,66],[295,-707,53],[376,-845,49]]){
        const p=local(x,terrain(x,z)-3,z,-.8+rand(-.47,.49));
        cylinder(wind,p,2.86,1.31,h,0xefeee5,10);
        wind.box(move(p,0,h-1.74),3.81,3.52,7.19,soft,1);
        const rotor=new Batch();
        for(let i=0;i<3;i++){
          const a=tau*i/3,l=h*.43,V=(d,r)=>[r*cos(a)-d*sin(a),r*sin(a)+d*cos(a),0];
          rotor.face(V(-.64,.5),V(1.12,.5),V(2.13,l*.35),V(-1.28,l*.35),soft);
          rotor.face(V(-1.28,l*.35),V(2.13,l*.35),V(-.78,l*.89),V(-1.45,l*.89),soft);
          rotor.face(V(-1.45,l*.89),V(-.78,l*.89),V(-1.44,l),null,orange);
        }
        rotor.box(local(0,-1.25,0),2.55,2.55,1.82,0xe1e1dd,1);
        const mesh=rotor.emit(solid);mesh.position.set(...xyz(p,0,h,-4.31));
        const offset=rand(0,tau),speed=rand(.41,.76);
        animate.push((t,cam)=>{mesh.visible=true;mesh.rotation.set(0,p.yaw,offset+speed*t,'YXZ');});
      }
      wind.emit(solid,1);
      // Gantry cranes with triangulated booms and a multicolour container yard.
      const harbour=new Batch(),yard=new Batch();
      for(let s of [3390,3502,3614,3731,3855,3981]){
        const p=move(at(s),-33,-1.52,0,PI/2);
        for(let d of [-6,6])for(let f of [-6,6]){
          harbour.box(move(p,d,-3,f),1.17,26,1.37,orange);
          beam(harbour,xyz(p,d,5,f),xyz(p,-d,22.5,f),.52,orange);
        }
        harbour.box(move(p,0,22.84),15.31,2.32,16,0xd5a333,1);
        harbour.box(move(p,0,24.12,-14),5.48,2.56,57.78,orange,1);
        harbour.box(move(p,0,25.21,3),2.8,11,2.8,orange);
        harbour.box(move(p,0,26.87,10.5),7,4.61,7.25,soft,1);
        harbour.box(move(p,0,28.77,10.5),7.12,1.42,7.4,navy);
        for(let e of [-1,1]){
          beam(harbour,xyz(p,e*1.92,36,3),xyz(p,e*1.92,26,-42),.25,ink);
          beam(harbour,xyz(p,e*1.92,36,3),xyz(p,e*1.92,26,12),.25,ink);
          beam(harbour,xyz(p,e*1.92,25,-26),xyz(p,e*1.92,11.2,-26),.13,navy);
        }
        harbour.box(move(p,0,11.1,-26),8.35,.81,2.46,0xeab341,1);
      }
      for(let s=3330;s<4040;s+=13.88)for(let side of [-1,1]){
        if(rnd()<.22)continue;
        const q=move(at(s),side*rand(14,17.6),-.92);
        for(let i=0,n=ceil(rand(.85,3.1));i<n;i++){
          const p=move(q,0,i*2.56);let c=pick([0xad4938,0xab6537,0x3b6866,0x355369,0x916a3f,0x9faaa4]);
          yard.box(p,2.5,2.51,12.05,c);dock.cell(p,side,c);
          // Offset placards use the recessed, textured face rather than duplicate box labels.
          // Corrugation baked into dock material to avoid sub-pixel vertical line shimmer.
        }
      }
      harbour.emit(solid,1);yard.emit(solid,2,450);dock.finish();
    }
    function coastTown(){
      const plumage=root.WBSapwood?.palms(T,timers,rand,xyz,move,col,track);
      const stucco=0xf2e6cb,tile=0x347174,navy=0x283e4e,sun=0xffb642;
      function palm(g,p,h){
        if(plumage)return plumage.plant(g,p,h);
        const shade=rand(.72,1.08),k=rand(.7,1.46);
        const C=move(p,k,h,0);
        beam(g,xyz(p),xyz(p,k*.3,h*.6),.36,0x69513c);
        beam(g,xyz(p,k*.3,h*.57),xyz(C),.27,0x917252);
        for(let i=0;i<11;i++){
          const a=i*tau/11+rand(-.12,.12),l=h*rand(.36,.56),w=l*.134,y=rand(-.36,.16)*l;
          const q=move(C,0,0,0,a);
          const V=(x,f,z=0)=>xyz(q,x,l*sin(f*PI)*.26+y*f+z,l*f);
          for(let j=0;j<4;j++)for(let e of [-1,1]){
            const b=j/4,f=b+.25;
            const t=col(e>0?0x6f8934:0x446932,shade*(.67+.13*j));
            g.face(V(0,b),V(w*e*sin(b*PI),b,-w*.31),V(w*e*sin(f*PI),f,-w*.31),V(0,f),t);
          }
        }
      }
      function apartment(g,p,w,d,floors){
        root.WBDistricts?.anchor(track,'coast',p,w,d,3.34*floors,false);
        const h=3.34*floors,c=pick([stucco,0xdad4ba,0xf0c785,0xe3b19b]),glass=pick([0x326274,0x275059,0x36545f]);
        g.box(move(p,0,-6),w,h+6,d,c);
        for(let i=0;i<floors;i++){
          g.box(move(p,0,.51+i*3.34),w+.17,2.17,d+.16,glass);
          g.box(move(p,0,i*3.34),w+2.41,.37,d+2.42,c,1);
          g.box(move(p,0,.67+i*3.34,-d*.5-.94),w+1.43,.58,.12,pick([tile,navy,glass]));
        }
        for(let e of [-1,1])for(let u of [.21,.47])g.box(move(p,e*u*w,0,-d*.5-.21),.36,h,.58,c);
        g.box(move(p,0,h),w+2.96,.43,d+2.72,stucco,1);
        g.box(move(p,0,h+.34,1.84),w*.53,2.15,d*.29,0xcebfab);
      }
      for(let base of [-221,105,362,3910,4291,5050]){
        let g=new Batch();
        for(let s=base;s<base+251;s+=rand(27.2,42.31)){
          const p=move(at(s),rand(22,27),-.57,0,-PI/2);
          apartment(g,p,rand(14,24),rand(11,17),pick([2,3,3,4,5,6]));
          if(base<220){
            const q=move(at(s),rand(57,86),0,0,-PI/2);q.y=terrain(q.x,q.z)-1;
            apartment(g,q,rand(15,25),15,ceil(rand(3,8)));
          }
        }
        g.emit(solid,2,518);
      }
      for(let b=0;b<L;b+=263){
        const g=new SapBatch();
        for(let s=b+12;s<min(L,b+263);s+=rand(12,25)){
          if(s>1220&&s<2370||s>3250&&s<4015)continue;
          for(let e of [-1,1]){
            if((s<280||s>5290)&&e<0&&rnd()<.66||min(abs(s-L*.25),abs(s-L*.5),abs(s-L*.75))<7.5)continue;
            const d=rand(13.8,17.2),q=move(at(s),d*e,-.47,0,rand(-PI,PI));
            q.y=terrain(q.x,q.z)-.67;
            if(q.y<.3)continue;
            palm(g,q,rand(6.72,10.42));
          }
        }
        g.emit(plumage?.material||solid,2,360);
      }
      const port=new Batch();
      // Pleated white canopies over a timber marina, hung from staggered steel spars.
      const pier=local(-81,0,133,-.43);
      port.box(move(pier,0,.68),103,1.43,24,0x946746);
      for(let i=0;i<6;i++){
        const p=move(pier,-43+i*16,2);
        port.box(p,14.4,4.21,14.62,tile);port.box(move(p,0,4.02),15.85,.52,16.38,stucco);
        const h=9.8+4*sin(i*1.91);
        for(let j=0;j<2;j++){
          const q=move(p,0,0,0,j*PI),A=xyz(q,-8,4.32,-8),B=xyz(q,8,4.32,-8),C=xyz(q,3,h,0),D=xyz(q,-3,h+4,0);
          port.face(A,B,C,D,0xfaf3e7);port.face(A,D,xyz(q,-8,4.32,8),null,0xe5dccc);
          beam(port,xyz(q,-3,0),xyz(q,-3,h+6),.21,navy);
        }
        port.box(move(p,0,-3),3.2,2.27,23.04,0x745b43);
      }
      for(let i=0;i<32;i++){
        const x=rand(-271,-42),z=rand(-774,321);
        if(waterEdge(x,z)>-6)continue;
        const p=local(x,0,z,rand(-1,1));
        port.box(p,6.4,.74,2.24,stucco);port.box(move(p,-.44,.71),2.55,.96,1.75,navy);port.box(move(p,-.42,1.54),3.04,.23,2,stucco);
        port.face(xyz(p,-2.82,.86),xyz(p,.31,rand(5.1,11.62)),xyz(p,.31,1.49),null,pick([0xf1e5d3,sun,0xd75738]));
      }
      for(let s=0;s<1100;s+=rand(15,28)){
        const q=move(at(s),-rand(15.3,23.2));q.y=terrain(q.x,q.z)-.53;
        if(q.y<0)continue;
        port.box(q,.09,2.6,.09,0x694b3d);
        const colour=pick([0xc5553a,0xeab23e,0x347777]);
        for(let i=0;i<10;i++)port.face(xyz(q,2*cos(i*PI/5),2.32,2*sin(i*PI/5)),xyz(q,2*cos((i+1)*PI/5),2.32,2*sin((i+1)*PI/5)),xyz(q,0,2.99),null,i%2?colour:stucco);
      }
      for(let [x,y,z,r] of [[-174,43,240,14],[-251,51,271,9],[-137,58,-372,14],[278,70,-816,12],[526,82,653,16],[340,55,542,10],[287,69,640,12],[881,85,212,15]]){
        const p=local(x,y,z),accent=pick([0xcb4a27,0xd58a2e,0x277374]);
        port.box(move(p,0,-1.78*r),r*.28,r*.26,r*.28,0x704a34);
        for(let i=0;i<18;i++){
          const a=i*tau/18,b=(i+1)*tau/18;
          let V=(t,u)=>xyz(p,sin(t)*r*Math.sqrt(max(0,1-u*u))*(.88+.22*u),r*(u<0?u*1.39:u),cos(t)*r*Math.sqrt(max(0,1-u*u))*(.88+.22*u));
          for(let j=-6;j<6;j++)port.face(V(a,j/6),V(b,j/6),V(b,(j+1)/6),V(a,(j+1)/6),i%3?accent:stucco);
          if(i%3===1)beam(port,V(a,-.93),xyz(p,0,-r*1.57),.066,navy);
        }
      }
      port.emit(solid,1);
    }
    if(isSea){coastalStructures();coastTown();}
    function mountains(){
      const wood=0x673621,red=0xb13e21,ink=0x263335,slate=0x3c4b47,gold=0xd59e45,plaster=0xe0c790;
      const tiled=new Batch(),frames=new Batch(),trim=new Batch();
      // Chinese hipped roofs: separate rising eaves, ridge tiles, bracket beams and finials.
      function roof(g,p,w,d,rise){
        const a=w*.5,b=d*.5;
        for(let e of [-1,1]){
          for(let j=-5;j<5;j++){
            const V=(k,t,h=0)=>xyz(p,(1-.53*t)*a*k/5,rise*(t*.72+.28*t*t)+.64*pow(abs(k/5),5)*(1-t)+h,e*b*(1-t));
            const A=V(j,0),B=V(j+1,0);
            g.face(A,B,V(j+1,.41),V(j,.41),slate);g.face(V(j,.41),V(j+1,.41),V(j+1,1),V(j,1),ink);
            g.face(A,V(j,0,-.16),V(j+1,0,-.16),B,wood);
            g.face(A,V(j,0,.054),V(j+1,0,.054),B,gold);
            if(abs(j)%2===0)beam(g,V(j,0,.035),V(j,1,.035),.082,0x4f6059);
          }
          g.face(xyz(p,a*e,.64,-b),xyz(p,a*e*.47,rise),xyz(p,a*e,.64,b),null,slate);
          beam(g,xyz(p,a*e,.63,b),xyz(p,a*e,1.18,b+.22),.16,0xd5ae59);
          beam(g,xyz(p,a*e,.63,-b),xyz(p,a*e,1.18,-b-.22),.16,0xd5ae59);
        }
        g.box(move(p,0,rise-.09),w*.54,.26,.31,ink);
        g.box(move(p,0,-.58),w*.81,.59,d*.78,wood,1);
      }
      function lantern(g,p,r=.38){
        cylinder(g,move(p,0,-.55*r),.91*r,.84*r,1.05*r,0xed5022,7);
        cylinder(g,move(p,0,-.88*r),.44*r,.91*r,.33*r,red,7);
        cylinder(g,move(p,0,.5*r),.84*r,.45*r,.32*r,red,7);
        cylinder(g,move(p,0,-1.06*r),.39*r,.39*r,.2*r,gold,6);
        g.box(move(p,0,-1.84*r),.087,.83*r,.087,0xeab352);
        g.box(move(p,0,.74*r),.038,.64,.038,wood);
      }
      function tower(p,floors){
        const g=new Batch();
        g.box(move(p,0,-28),10,30,10,0x867861);
        g.box(move(p,0,1.44),11.56,1.06,11.56,plaster);
        for(let j=0;j<floors;j++){
          const h=j*4.64+2.5,w=8.81-.83*j;
          g.box(move(p,0,h),w,3.61,w,plaster);
          g.box(move(p,0,h+.53),w+.07,2.46,w+.07,wood);
          g.box(move(p,0,h+1.01),w+.12,1.31,w+.12,0x342820);
          for(let e of [-1,1])for(let v of [-1,1]){
            g.box(move(p,e*w*.49,h,v*w*.49),.48,3.55,.42,red);
            g.box(move(p,e*w*.22,h,v*w*.51),.21,3.52,.21,red);
          }
          roof(g,move(p,0,h+3.36),w+3.82,w+3.82,1.66);
          g.box(move(p,0,h),w+1.79,.28,w+1.79,0x8a4d2a);
        }
        cylinder(g,move(p,0,2.94+floors*4.64),.54,.098,3.62,gold,7);g.emit(solid,1,604);
      }
      function farm(p,w,d,n,g){
        if(root.WBDistricts){root.WBDistricts.anchor(track,'ridge',p,w,d,3.42*n,false);for(let j=0;j<1+4*n;j++)rnd();return}
        const a=w/2,b=d/2,h=3.42*n,wall=pick([0xd5ba82,0xe4d4ab,0xd0a271,0xc8b087]);
        g.box(move(p,0,-11),w,10.98,d,0x72634f);
        g.box(p,w,h,d,wall);
        for(let j=0;j<n;j++){
          let u=3.42*j;
          g.box(move(p,0,u+.81),w+.09,1.72,d+.1,0x422f23);
          g.box(move(p,0,u-.23),w+.83,.29,d+.79,wood);
          for(let k=-2;k<=2;k++){
            const x=k*w*.195,side=move(p,x,u,-b-.82);
            g.box(side,.24,3.45,.23,wood);
            if(k!==-2){
              const glass=move(p,x+w*.098,u+.94,-b-.061);
              g.box(glass,w*.143,1.39,.093,pick([0x795331,0xd09b51,0x3d4c45]));
              for(let y of [.27,.89])g.box(move(glass,0,y),w*.151,.068,.13,wood);
              g.box(move(glass,0,.01),.076,1.37,.13,wood);
            }
          }
          for(let f of [-1,1]){
            g.box(move(p,0,u+.72,f*(b+.91)),w+.19,.17,.18,wood);
            g.box(move(p,0,u,f*(b+.5)),w+.62,.19,1.33,wood,1);
            for(let k=-2;k<=2;k++)g.box(move(p,f*(a+.09),u,k*b*.45),.28,3.44,.23,wood);
          }
          if(j===n-1)for(let e of [-1,1])lantern(g,move(p,e*w*.316,u+2.51,-b-1.04),.39);
        }
        roof(g,move(p,0,h),w+3.31,d+3.06,2.29);
      }
      for(let [start,end,e] of [[-168,188,1],[94,222,-1],[3505,3830,-1],[3377,3630,1],[3732,4095,1],[3936,4110,-1]]){
        const g=new Batch();
        for(let s=start;s<end;s+=rand(21,32)){
          const p=move(at(s),e*rand(17.51,21.6),-.32,0,-e*PI/2);
          farm(p,rand(9,14),rand(7.6,10),rnd()<.23?1:2,g);
        }
        g.emit(solid,2,426);
      }
      tower(local(-86,10,146,.56),4);tower(local(527,124,-593,.3),6);tower(local(418,46,35,.17),4);
      for(let [x,y,z,m] of [[-64,7,134,.23],[-61,7,111,.33],[-34,7,133,1],[-86,5,76,.24],[439,44,54,1],[462,42,48,.33],[398,43,25,.47]]){
        farm(local(x,y,z,m),12,7.71,2,frames);
      }
      // Scenic pass gates with lantern clusters. No pillars intrude into a driving lane.
      for(let s of [114,1290,3376,4205]){
        const p=at(s);
        for(let e of [-1,1]){
          frames.box(move(p,e*9.13,-.62),1,9.58,1.21,red);
          frames.box(move(p,e*9.13,-.61),1.53,2.11,1.72,0x8e805e);
          frames.box(move(p,e*9.13,1.43),1.64,.24,1.87,plaster);
          for(let i=0;i<3;i++)lantern(frames,move(p,e*(6.12+i*.97),5.86,-.35),.46);
        }
        frames.box(move(p,0,6.72),21,.69,1.12,red,1);
        frames.box(move(p,0,7.41),20.4,1.32,.8,0x4a635b,1);
        for(let i=-6;i<=6;i++)frames.box(move(p,i*1.37,7.52),.21,1.16,1.34,red);
        frames.box(move(p,0,6.71),5.21,1.86,1.31,wood,1);
        frames.box(move(p,0,6.84),4.96,1.58,1.36,gold,1);
        frames.box(move(p,0,6.94),4.72,1.39,1.42,0x1e3a39,1);
        roof(frames,move(p,0,9.05),23.14,5.24,2.66);
        const panel=new Batch(),ctx=canvas(512,144);
        ctx.fillStyle='#1e3a39';ctx.fillRect(0,0,512,144);ctx.fillStyle='#f0cc7e';ctx.font='bold 100px KaiTi, serif';ctx.textAlign='center';ctx.fillText(({114:'稻 香 里',1290:'云 岫 关',3376:'梯 田 镇',4205:'雁 归 谷'})[s],256,109);
        for(let e of [-1,1])panel.face(xyz(p,-e*2.3,6.96,-e*.729),xyz(p,e*2.3,6.96,-e*.729),xyz(p,e*2.3,8.32,-e*.729),xyz(p,-e*2.3,8.32,-e*.729));
        panel.emit(mat({map:texture(ctx)}),1,325);
      }
      frames.emit(solid,1);
      // A timber avalanche gallery with an open valley-facing arcade and a lit soffit.
      const lamp=new Batch();
      for(let i=0;i<22;i++){
        const p=at(1470+9*i),q=at(1470+9*(i+1));
        tiled.box(move(p,-9.16,-1.34),1.15,8.38,1.23,wood);
        tiled.box(move(p,9.16,-1.34),.88,8.38,1.26,wood);
        tiled.box(move(p,0,6.11),19.5,.73,1.23,wood,1);
        for(let e of [-1,1]){
          beam(tiled,xyz(p,e*9.1,4.22),xyz(p,e*6.71,6.45),.47,wood);
          tiled.face(xyz(p,e*10.6,6.61),xyz(q,e*10.6,6.61),xyz(q,0,8.87),xyz(p,0,8.87),slate);
          tiled.face(xyz(p,e*8.77,.57),xyz(q,e*8.77,.57),xyz(q,e*8.77,1.16),xyz(p,e*8.77,1.16),wood);
          lamp.box(move(p,e*5.4,5.94),2.47,.16,.81,0xffdf9e,1);
        }
        tiled.face(xyz(p,-9.42,-2),xyz(q,-9.42,-2),xyz(q,-9.42,6.84),xyz(p,-9.42,6.84),0x605545);
      }
      tiled.emit(solid,2,541);lamp.emit(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),0,302);
      // The ridge cableway is not a billboard. Each cabin follows the actual sagging cable.
      const tram=new Batch();
      for(let [A,B] of [[[506,151,-441],[814,164,-593]],[[413,112,-555],[228,146,-777]],[[441,92,50],[612,113,232]]]){
        const span=t=>[mix(A[0],B[0],t),mix(A[1],B[1],t)-46*t*(1-t),mix(A[2],B[2],t)];
        for(let a of [A,B]){
          const p=local(...a);
          tram.box(move(p,0,-66),1.34,66,1.34,0x434f49);
          tram.box(move(p,0,-.64),2.2,1.08,7.94,slate);
        }
        for(let j=0;j<40;j++)beam(tram,span(j/40),span((j+1)/40),.138,0x303f42);
        for(let i=0;i<4;i++){
          const cabin=new Batch(),p=local(0,-6,0);
          cabin.box(p,4.71,3.17,3.22,i%2?red:0xe6ae43,1);cabin.box(move(p,0,1.25),4.83,1.49,3.36,0x29434a);
          cabin.box(move(p,0,3.13),4.99,.29,3.44,0xe3dfb6,1);
          cabin.box(move(p,0,3.42),.19,2.6,.21,ink);
          const m=cabin.emit(solid);m.position.set(...span(.5));m.rotation.y=atan2(A[2]-B[2],B[0]-A[0]);
          animate.push((t,cam)=>{let s=(1-cos(t*.044+i*PI*.5))*.5;m.position.set(...span(s));m.visible=cam.position.distanceTo(m.position)<675;});
        }
      }
      tram.emit(solid,1);
      // Ochre rice and dark green tea are drawn as concentric, hand-cut agricultural terraces.
      for(let [x,z,r,y,count] of [[-61,27,39,9,6],[-60,186,41,8,7],[-66,-67,47,12,8],[61,-44,36,11,7],[255,-170,38,18,6],[172,-405,38,53,6],[90,-565,49,79,7],[474,-620,47,106,9],[779,-604,59,116,8],[352,65,41,38,8],[510,256,52,32,9],[166,197,62,18,8],[83,125,49,15,8],[306,-819,118,115,10]]){
        const g=new Batch(),num=40,tea=z< -290,step=tea?2.34:1.44;
        function V(k,j,h,off=0){
          const a=tau*k/num,u=(r*(1-j*.84/count)+off)*(1+.116*cos(3*a)+.071*sin(5*a+.2));
          return [x+cos(a)*u,h,z+sin(a)*u*.89];
        }
        for(let j=0;j<count;j++)for(let k=0;k<num;k++){
          const h=y+j*step,e=j?h-step-.1:h-16,c=tea?0x739336:j%2?0xdcb950:0xb9a246;
          g.face(V(k,j,e),V(k,j,h),V(k+1,j,h),V(k+1,j,e),tea?0x405338:j%2?0x928349:0x718040);
          g.face(V(k,j,h),V(k+1,j,h),V(k+1,j+1,h),V(k,j+1,h),c);
          g.face(V(k,j,h+.02),V(k+1,j,h+.02),V(k+1,j,h+.18,-.63),V(k,j,h+.18,-.63),0x9da547);
          if(j===count-1)g.face(V(k,count,h),V(k+1,count,h),[x,h,z],null,c);
        }
        g.emit(solid,1,509);
      }
      // Tea hedges occupy strips carved into the real terrain, outside the shoulder.
      for(let start=0;start<L;start+=230){
        const g=new Batch();
        if(start>3330&&start<4010)continue;
        for(let s=start;s<min(start+230,L);s+=3.65){
          const p=at(s),q=at(s+3.61);
          for(let e of [-1,1]){
            if(p.s<255&&e===1||abs(p.curve)>.015||p.s>3900&&p.s<4080)continue;
            for(let i=0;i<3;i++){
              const d=e*(12.52+i*2.74),a=xyz(p,d),b=xyz(q,d),x=xyz(p,d+e*1.34),z=xyz(q,d+e*1.34);
              a[1]=terrain(a[0],a[2])+.91;b[1]=terrain(b[0],b[2])+.91;
              x[1]=terrain(x[0],x[2])+.91;z[1]=terrain(z[0],z[2])+.91;
              const c=p.s>475&&p.s<3330?0x718839:0xc1ad43;
              g.face(a,x,z,b,col(c,rand(.74,1.17)));
              g.face([a[0],a[1]-1.66,a[2]],a,b,[b[0],b[1]-1.66,b[2]],col(c,.49));
            }
          }
        }
        g.emit(stone,1,285);
      }
    }

    function mountainCut(){
      // The contour follows the *existing* uphill centreline, not an alternate driving surface.
      for(const [start,end,sign,H] of [[232,333,-1,3.23],[333,469,-1,4.96],[469,564,-1,2.81],[750,865,1,2.56],[1310,1420,-1,2.85]]){
        const masonry=new Batch(),moss=new Batch(),core=new Batch(),slopes=new Batch();
        function shelf(s){
          const p=at(s),d=11.68+.32*sin(s*.138)+.19*cos(s*.281);
          const depth=smooth(218,281,s)*(1-smooth(499,576,s));
          const fall=start>600?min(1,(s-start+1)/16,(end-s+1)/16):depth;
          const h=max(.19,fall*(3.58+.98*sin(s*.023+.8)+.357*sin(s*.078)+.18*cos(s*.11))*(start>600?H/4.2:1));
          return {p,d,h};
        }
        const edge=(a,y,x=0)=>xyz(a.p,sign*(a.d+x+(y+.55)*.19),y);
        for(let s=start;s<end;s++){
          const a=shelf(s),b=shelf(s+1),ht=a.h;
          const A=edge(a,-1.57,.064),B=edge(b,-1.57,.064),C=edge(b,b.h,.064),D=edge(a,a.h,.064);
          core.face(A,B,C,D,0x514b39);
          const rim=(a,x,y)=>edge(a,a.h+y,x);
          const tint=col(0xa5a192,.75+.36*hash(s,7));
          masonry.face(rim(a,-.115,0),rim(b,-.115,0),rim(b,-.115,.165),rim(a,-.115,.165),tint,.5,.09);
          masonry.face(rim(a,-.115,.165),rim(b,-.115,.165),rim(b,.601,.165),rim(a,.601,.165),tint,.5,.35);
          const toe=(p,u)=>{const x=xyz(p.p,sign*(p.d+u));x[1]=terrain(x[0],x[2])-.352;return x;};
          // Wet dark cap and a grassy berm blended into the actual hinterland.
          const back=(p,d)=>edge(p,p.h+.15+.42*sin((s+d)*.14),d);
          const j0=rim(a,.4,.133),j1=rim(b,.4,.133);
          const h0=back(a,3.36),h1=back(b,3.36);
          const next=toe(b,8),prev=toe(a,8);
          const blend=col(0x727438,.87+.15*noise(s*.12,22));
          slopes.face(j0,j1,h1,h0,blend,.6,1.2);
          slopes.face(h0,h1,next,prev,col(blend,.88),.6,2);
          // Courses stagger by a half block. Joint bevels catch the grazing light.
          for(let k=-2;k<13;k++){
            const x=s+(k&1)*.5,y=k*.43,y1=y+.414;
            if(y>ht)break;
            const p=shelf(x+.015),q=shelf(x+.986),t=hash(x,k),d=-.043*t;
            if(min(p.h,q.h)<y+.033)continue;
            const tone=col([0xab9d85,0xaaa28e,0xc6bda8,0x8f8978,0xa39982][floor(t*5)],(.73+.25*t)*(k<1?.67:1));
            const E=edge(p,y,d),F=edge(q,y,d),G=edge(q,min(q.h,y1),d),I=edge(p,min(p.h,y1),d);
            masonry.face(E,F,G,I,tone,.494,.213);
            masonry.face(I,G,edge(q,min(q.h,y1)+.017,.065),edge(p,min(p.h,y1)+.017,.065),col(tone,1.15),.494,.044);
            if(hash(x,k+86)>.48)masonry.face(E,I,edge(p,min(p.h,y1),.078),edge(p,y,.078),col(tone,.81),.22,.045);
          }
          if(s%5===2&&ht>1.52){
            const drain=move(a.p,sign*(a.d+.072),.48);
            core.box(drain,.2,.17,.19,0x292821,1);
            core.box(move(drain,-sign*.109,-.051),.029,.047,.247,0x584e33,1);
          }
          if(!hash(s,76)||ht<.49)continue;
          const depth=pow(hash(floor(s*.28),84),1.65);
          if(depth>.24)for(let j=0;j<7;j++){
            const root=shelf(s+j/7),dy=min(ht-.31,(.19+hash(j,s*9)*1.62)*depth);
            let last=edge(root,root.h+.17,-.168),shade=col(0x657436,.74+hash(s,j)*.7);
            for(let m=1;m<=4;m++){
              let leaf=edge(shelf(s+j/7+.105*sin(s+j+m)),root.h+.14-(dy+.22)*m*.25,-.146-.14*hash(s,j));
              const v=(p,z)=>[p[0]+.12*cos(z),p[1]-.07,p[2]+.12*sin(z)];
              moss.face(last,v(last,m),leaf,v(last,m+PI),shade);last=leaf;
            }
          }
          if(s%3===0){
            const a0=move(a.p,sign*(a.d+1.65),a.h);
            for(let j=0;j<24;j++){
              const t=tau*j/24,u=1.06+hash(s,j)*.9,d=.56+hash(j,s)*.9;
              moss.face(xyz(a0,.37*cos(t),-.12,.43*sin(t)),xyz(a0,.52*cos(t+.56),-.09,.6*sin(t+.56)),xyz(a0,u*cos(t),d,u*sin(t)),null,col(0x788044,.65+hash(j,s)*.67));
            }
          }
        }
        masonry.emit(cutStone(),1,184).name='HQ:青崖·块石护坡 '+start;
        slopes.emit(stone,1,201).name='HQ:青崖·接山草台 '+start;
        core.emit(solid,1,201).name='HQ:青崖·石缝排水 '+start;
        const green=moss.emit(solid,1,127);if(green)green.name='HQ:青崖·垂挂女萝 '+start;
      }
    }

    if(!isSea&&!spec){mountains();mountainCut();}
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
    function gardens(){
      for(let i=0;i<(isSea?5300:13800);i++){
        const x=rand(X0+12,X0+(NX-2)*step),z=rand(Z0+12,Z0+(NZ-2)*step);
        if(waterEdge(x,z)<9||isSea&&x>1156&&z> -506&&z<67)continue;
        const [d,q]=distRoad(x,z,1);
        if(d<25||d<46&&q&&(q.s<280||q.s>L-275||q.s>3310&&q.s<4140))continue;
        if(noise(x*.013,z*.018)<(isSea?.44:.29))continue;
        if(!isSea&&z> -290&&d>60&&rnd()<.62)continue;
        const y=terrain(x,z);
        if(y<1.27||!isSea&&x< -18&&x> -87&&z>28&&z<146&&abs(x+.58*z)<17)continue;
        let type=isSea?2:(rnd()<.66?0:rnd()<.35?1:2);
        plant(x,y-.91,z,isSea?rand(3.9,9.4):rand(6.8,17.35),type);
      }
      for(let s=5;s<L;s+=rand(4.4,8)){
        if(isSea&&(s>1190&&s<2350||s>3280&&s<4030)||min(abs(s-L*.25),abs(s-L*.5),abs(s-L*.75))<7)continue;
        const town=s<220||s>L-228||s>3310&&s<4130;
        for(let e of [-1,1]){
          let p=at(s);
          if(!isSea&&!town&&rnd()<.44){
            const a=move(p,e*rand(16.1,21.2));
            if(waterEdge(a.x,a.z)>4)plant(a.x,terrain(a.x,a.z)-.93,a.z,rand(8.55,16.31),rnd()<.58?0:rnd()<.52?1:2,true);
          }
          if(!isSea&&town&&e===-1&&s<92&&s>14&&s%20<8){
            const a=move(p,e*14.77);
            plant(a.x,terrain(a.x,a.z)-.73,a.z,rand(7,11),1,true);
          }
          if(!town)for(let j=0;j<2;j++){
            const a=move(p,e*rand(9.37,10.45),-.259,j*1.62);
            plant(a.x,a.y,a.z,rand(.63,1.37),3);
          }
        }
      }
      if(!isSea)for(let [x,z,type] of [[-19,78,1],[-56,46,2],[-22,110,1],[-20,96,0],[-38,101,0],[-89,89,0],[-31,126,1],[-72,72,0],[-41,167,0],[-41,184,0],[-42,193,0],[-85,54,0],[-22,184,2]]){
        plant(x,terrain(x,z)-.54,z,rand(9.8,16.32),type,true);
      }
      root.WBDistricts?.create({scene:world,track,renderer,add,at,terrain:terrain,move,xyz,plant});
      for(let b of trees.values())b.emit(leaves,2,isSea?349:502);
    }
    if(spec){
      spec.paint({T,distance:(x,z)=>distRoad(x,z,1)[0],scene:world,renderer,track,at,L,terrain,plant,rand,rnd,noise,add,local,move,xyz,point,canvas,texture,Batch,solid,mat,stone,beam,cylinder,col,animate,cutStone,hash,detailLOD:(fn)=>{if(typeof fn==='function')campusLOD.push(fn)}});
      groveFX?.bank(trees,SapBatch,terrain,(x,z)=>distRoad(x,z,1)[0],waterEdge);
      for(let b of trees.values())b.emit(leaves,2,425);
    }else gardens();


    const advanceScenery=root.WBFlow?.build(world,track,dynamic);
    function tick(ctx){
      const cam=ctx.camera;if(!cam)return;
      for(let obj of follow)obj.position.copy(cam.position);
      for(let timer of timers)timer.value=ctx.clock||0;for(let update of animate)update(ctx.clock||0,cam);
      if(advanceScenery)advanceScenery(ctx,cam);
      else for(let [m,b,limit,casts] of dynamic){
        const d=b.center.distanceTo(cam.position)-b.radius;
        m.visible=!limit||d<limit;if(casts)m.castShadow=d<87;
      }
      // Single campus-only compositing stage, after ordinary distance culling.
      for(const fn of campusLOD)fn(ctx,cam);
    }
    track.update=tick;
  }
})(typeof window!=='undefined'?window:globalThis);