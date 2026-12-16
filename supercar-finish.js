/* MISTBAY • Track-condition finishes / 765LT and REV only.
 * Invoke WBSupercarFinish.apply({root,model,lite,T}) once after car batching.
 * Uses the existing PMREM, shadow-fit quad, lighting and lamp materials.
 * Finishes are fitted to locally supplied photos; no authored bitmaps ported.
 */
(function(G){
'use strict';
const done=new WeakSet(),occlusion=new WeakMap(),clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function modify(m,key,op){
 const prev=m.onBeforeCompile,k=m.customProgramCacheKey.call(m);
 m.customProgramCacheKey=()=>k+'|mistbay-finish-6:'+key;
 m.onBeforeCompile=function(shader,renderer){prev.call(this,shader,renderer);op(shader)};
 m.needsUpdate=true;
}
function place(shader,token,code){const t='#include <'+token+'>';shader.fragmentShader=shader.fragmentShader.replace(t,code+'\n'+t)}
function paint(m,model,lite){
 const lt=model==='mcl';
 m.metalness=lt?.30:.38;
 m.roughness=lite?(lt?.37:.34):(lt?.405:.365);
 if(lite)return;
 // Pearl/aluminium pigment carries the broad lobe; the untinted varnish
 // catches real tree, kerb and building highlights with a narrower lobe.
 // Satin clear film: broaden the reflected scene without flattening the glass or trim.
 m.clearcoat=lt?.78:.84;m.clearcoatRoughness=lt?.285:.246;
 m.specularIntensity=lt?1:.97;
 modify(m,model,sh=>{
  if(sh.uniforms.wbFinish)sh.uniforms.wbFinish.value.set(lt?.18:.165,lt?.59:.53,lt?.032:.024);
  sh.fragmentShader=sh.fragmentShader.replace(/\n\s*float wbYellow=smoothstep[^\n]+\n\s*float wbDay=[^\n]+\n\s*gl_FragColor\.rgb \*= mix\(vec3\(1\.\),vec3\(\.993,\.713,\.082\),wbDay\*wbYellow\);/,'');
  // ACES compression can make warm yellow a glossy bronze. Recover its
  // reference pigment hue, not the separate sharp neutral lacquer reflection.
  // This is applied only to the designated yellow, never alternate liveries.
  if(!lt){
   const token='#include <tonemapping_fragment>';
   sh.fragmentShader=sh.fragmentShader.replace(token,`
    ${token}
    float mfResolvedClear=0.;
    #ifdef USE_CLEARCOAT
     mfResolvedClear=dot(clearcoatSpecular,vec3(.21,.72,.07))/
       max(.008,dot(outgoingLight,vec3(.21,.72,.07)));
    #endif
    float mfColorMask=mfYellow*(1.-smoothstep(.075,.36,mfResolvedClear));
    gl_FragColor.rgb*=mix(vec3(1.),vec3(.997,.825,.222),mfColorMask*.86);
   `);
  }
  place(sh,'clearcoat_normal_fragment_begin',`
   float mfRoll=smoothstep(.10,.76,vPress.y);
   // Diffuse pigment stays under the clearcoat; yellow never tints the sun.
   float mfYellow=smoothstep(.16,.46,diffuse.g-diffuse.b)*smoothstep(.20,.60,diffuse.r-diffuse.b);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.995,.875,.550),${lt?'0.':'mfYellow'});
   // Pigment darkens obliquely under the wider metallic base lobe.
   // Only neutral pearl paint shifts cool. Keep the varnish untinted.
   float mfGrazing = 1. - clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
   float mfFlop = mfGrazing*mfGrazing;
   float mfPearl = ${lt?'smoothstep(.42,.77,min(diffuse.r,min(diffuse.g,diffuse.b)))':'0.'};
   diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.953,1.),mfPearl*mfFlop);
   diffuseColor.rgb*=(.92+.07*mfRoll)*(1.-.19*mfFlop);
   roughnessFactor+=.022*mfFlop;
   roughnessFactor+=.018*(1.-mfRoll)-.009*(1.-wbFace);
  `);
  if(sh.fragmentShader.includes('vec3 totalDiffuse = reflectedLight.directDiffuse')){
   sh.fragmentShader=sh.fragmentShader.replace('vec3 totalDiffuse = reflectedLight.directDiffuse',`
    // Keep the wheelhouse and folded lower rocker out of the bright sky dome.
    float mfRecess=smoothstep(.07,.51,vPress.y);
    reflectedLight.indirectDiffuse*=.69+.31*mfRecess;
    reflectedLight.indirectSpecular*=.70+.36*mfRecess;
    #ifdef USE_CLEARCOAT
     clearcoatSpecular*=.72+.26*mfRecess;
    #endif
    vec3 totalDiffuse = reflectedLight.directDiffuse`);
  }else{
   // r149 places the resolved lighting scalars in the shader root.
   place(sh,'transmission_fragment',`
    float mfRecess=smoothstep(.07,.51,vPress.y);
    totalDiffuse-=reflectedLight.indirectDiffuse*.31*(1.-mfRecess);
    totalSpecular*=.72+.33*mfRecess;
    #ifdef USE_CLEARCOAT
     clearcoatSpecular*=.72+.26*mfRecess;
    #endif
   `);
  }
 });
}
function canopy(m,model,lite){
 const lt=model==='mcl';
 m.color.setHex(lt?0x111e29:0x101b25);m.metalness=lite?.16:.055;m.roughness=lite?.151:.084;
 if(lite)return;
 m.opacity=lt?.433:.443;
 modify(m,model+'-pane',sh=>{
  // Mask only the authored pane shader's final lighting, not the louvre,
  // lamp lens or seat. Use its two-sided normal and existing position varying.
  const has=sh.fragmentShader.includes('float edgeGlass')&&sh.fragmentShader.includes('vPane');
  if(!has)return;
  sh.fragmentShader=sh.fragmentShader.replace(/float edgeGlass[\s\S]*?(?=#include <output_fragment>)/,`
   float mfCos=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
   float mfF=pow(1.-mfCos,4.);
   float mfRear=smoothstep(.32,1.16,vPane.z);
   float mfSide=smoothstep(.48,.75,abs(vPane.x))*smoothstep(-1.18,-.78,vPane.z);
   float mfEdge=smoothstep(.04,.86,mfF);
   diffuseColor.a=min(.94,opacity+.15*mfRear+.042*mfSide+.50*mfEdge);
   outgoingLight=totalSpecular*(.91+1.04*mfF)+totalDiffuse*(.49-.11*mfRear);
  `);
 });
}
const CARBON={
 'LT spread-tow carbon':[0x101318,.288,.408,.64],
 'MCL • 2×2 carbon':[0x13171b,.333,.356,.74],
 '765 • twill':[0x171a1f,.421,.304,.73],
 'REV • graphite return':[0x16191d,.32,.354,.74],
 'REV dry carbon undertrays':[0x0b1016,.075,.642,.19],
 'REV satin duct throat':[0x10171c,.167,.518,.25],
 'MCL • smoked carbon roof':[0x070e15,.231,.229,.66]
};
function carbon(m,recipe){
 m.color.setHex(recipe[0]);m.metalness=recipe[1];m.roughness=recipe[2];m.envMapIntensity=recipe[3];
 // The existing object-space weave varies its roughness with derivatives.
 // Retain its fade-out; no overlaid checkerboard, or extra sample/pass.
 if(m.name==='LT spread-tow carbon')modify(m,'satin-bare-weave',sh=>{
    place(sh,'output_fragment',`
      // This unpainted splitter is exposed dry carbon, not the clear-coated
      // body. Preserve the narrow reflected scene at its radius, but stop
      // hard subtropical sun turning its entire upper slab a pale metal.
      float mfWeave=1.-smoothstep(.16,.92,abs(dot(normal,normalize(vViewPosition))));
      outgoingLight=totalDiffuse+reflectedLight.directSpecular*(.09+.19*mfWeave)+
        
        reflectedLight.indirectSpecular*(.32+.30*mfWeave);
      // The stock analytical fallback sky has a high-range solar disc.
      // Model the rough dry-resin saturation with a soft highlight shoulder
      // instead of allowing this local carbon to turn white under that disc.
      float mfLuma=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float mfShoulder=mix(.038,.095,smoothstep(.13,.46,wbCF.y));
      
      outgoingLight/=1.+mfLuma/mfShoulder;
      float mfGrey=dot(outgoingLight,vec3(.20,.71,.09));
      outgoingLight=mix(outgoingLight,mfGrey*vec3(.974,1.,1.045),.66);
    
    `);
 });
 if(m.name==='MCL • smoked carbon roof')modify(m,'polished-black',sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('totalSpecular*(.17+.52*edge)',
      'totalSpecular*(.10+.43*edge)');
 });
 if(m.name==='REV dry carbon undertrays')modify(m,'dry-nose',sh=>{
    place(sh,'output_fragment',`
      // Thin lower duct return: soft highlight clipping, never a full white
      // strip. Leave the yellow rim and independent Y lightguide untouched.
      float mfPeak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float mfGray=dot(outgoingLight,vec3(.22,.70,.08));
      outgoingLight=mix(outgoingLight,vec3(mfGray),.31)/(1.+4.8*mfPeak);
    `);
 });
 if(m.name==='REV satin duct throat')modify(m,'rev-r5-duct-throat',sh=>{
    place(sh,'output_fragment',`
      // This separate strip returns more of the sky than the deep air box
      // but must never read as polished chrome against the yellow outer edge.
      float mrCos=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
      float mrShoulder=mix(.115,.043,mrCos);
      float mrPeak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
      float mrLuma=dot(outgoingLight,vec3(.2126,.7152,.0722));
      outgoingLight=mix(outgoingLight,mrLuma*vec3(.97,1.,1.055),.64)/(1.+mrPeak/mrShoulder);
    `);
 });
 if(m.name==='765 • twill')modify(m,'woven-tail',sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('outgoingLight*=.474+mclFib*.090;',
     'outgoingLight*=.72+mclFib*.082;');
 });
}
function rearSatin(m){
 const recess=m.name==='REV tail / deep nacelles';
 // Geometry and the paint recipe stay with the tail module. This is only
 // the high-energy shoulder of its matte/satin inner faces; no lamps,
 // printed mesh, titanium, wing or lower diffuser receive it.
 modify(m,recess?'rev-r6-deep-satin':'rev-r6-light-satin',sh=>{
   place(sh,'output_fragment',`
    float mrFace=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
    float mrEnergy=dot(outgoingLight,vec3(.2126,.7152,.0722));
    float mrBright=smoothstep(.020,.100,mrEnergy);
    float mrFade=mrBright*mrEnergy*mix(5.,${recess?'15.':'11.'},mrFace);
    vec3 mrNeutral=mrEnergy*vec3(.97,1.,1.053);
    outgoingLight=mix(outgoingLight,mrNeutral,.68+.15*mrBright)/(1.+mrFade);
   `);
 });
}
function texture(T,model){
 let cache=occlusion.get(T);if(!cache)occlusion.set(T,cache=new Map());if(cache.has(model))return cache.get(model);
 const c=document.createElement('canvas');c.width=128;c.height=256;
 const g=c.getContext('2d'),im=g.createImageData(c.width,c.height),alpha=im.data,lt=model==='mcl';
 for(let j=0;j<256;j++)for(let i=0;i<128;i++){
  const x=Math.abs(((i+.5)/64-1)*1.27),z=((j+.5)/128-1)*-2.55,front=z<0,a=Math.abs(z);
  // Soft energy falloff and a small inner footprint, centered on actual axle
  // stations. The existing suspension code still projects this quad to ground.
  const radius=Math.pow((x/(lt?.95:.945))**4+(a/(front?2.30:2.19))**6,.23);
  const air=(lt?.725:.75)*(1-smooth(.71,1.235,radius));
  const wheel=Math.exp(-2.08*((x-(front?.822:.839))/.246)**2-2.10*((a-1.35)/.289)**2);
  const pin=Math.exp(-2.4*((x-(front?.822:.839))/.131)**2-2.09*((a-1.35)/.139)**2);
  const apron=.10*Math.exp(-((x/.65)**4)-2.0*((z+.79)/1.59)**2);
  alpha[(j*128+i)*4+3]=Math.round(255*Math.min(.954,air+wheel*.24+pin*.22+apron));
 }
 g.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
 tex.name='765/REV local wheel-contact AO';cache.set(model,tex);return tex;
}
function apply({root,model,lite=false,T=G.THREE}={}){
 if((model!=='mcl'&&model!=='rev')||!root||!T||done.has(root))return;
 done.add(root);const frame=root.getObjectByName('monocoque');if(!frame)return;
 const contact=root.children.find(o=>o.isMesh&&o.renderOrder===-2&&o.material?.transparent);
 if(contact&&!lite){contact.material.map=texture(T,model);contact.material.needsUpdate=true}
 // Use the front material batch split, not a hierarchy-wide name match,
 // for paint, canopy and plastic. Cabin instruments and wheel specs untouched.
 for(const o of frame.children){
  const m=o.material;if(!m||!m.isMeshStandardMaterial)continue;
  if(m.name==='paint')paint(m,model,lite);
  else if(m.name==='glass')canopy(m,model,lite);
  else if(Object.hasOwn(CARBON,m.name)&&!lite)carbon(m,CARBON[m.name]);
  else if(model==='rev'&&!lite&&(m.name==='REV tail / deep nacelles'||m.name==='REV tail / satin-black inserts'))
    rearSatin(m);
 }
}
G.WBSupercarFinish=Object.freeze({apply});
})(window);
