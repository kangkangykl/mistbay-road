/* Mistbay Road 765LT front: exact approved Blender V4-B "front4.py" field.
 * Runtime raw monocoque axes: X across, Y up, Z rear. Shell scale Z=1.012.
 * Only call on direct monocoque static geometry; never wheels, wing, driver
 * rig or light transform. Existing materials/signaling unchanged.
 */
(function(G){
'use strict';
const {abs,max,min,sign}=Math;
const Y=[1.10,1.20,1.35,1.48,1.60,1.72,1.84,1.96,2.08,2.18,2.28,2.34,2.39];
const Z=[.792,.777,.754,.737,.712,.682,.651,.623,.592,.562,.526,.504,.486];
const scale=1.012;
const mats=new Set(['','paint','MCL • 2×2 carbon','LT spread-tow carbon','LT cold-air mesh',
  'MCL • shadowed wheelhouse','trim','ink','satin','bright','optic','drl','grille','vanes','inlet']);
const accept=name=>typeof name==='string'&&(mats.has(name)||/^unnamed-(?:14|15|16|17|18)$/.test(name));
function sm(a,b,x){const t=max(0,min(1,(x-a)/(b-a)));return t*t*t*(t*(t*6-15)+10)}
function centerStock(y){
  let i=0;
  while(i<Y.length-2&&y>=Y[i+1])i++;
  const L=Y[i+1]-Y[i], k=max(0,min(1,(y-Y[i])/L)),a=max(0,i-1),d=min(Y.length-1,i+2);
  const m1=(Z[i+1]-Z[a])/(Y[i+1]-Y[a]),m2=(Z[d]-Z[i])/(Y[d]-Y[i]);
  return Z[i]+(Z[i+1]-Z[i])*k*k*(3-2*k)+k*(1-k)*L*((1-k)*m1-k*m2);
}
function move(x,h,z){
  const y=-scale*z;
  if(y<=1.11||h<=.305)return null;
  const w=abs(x),ahead=sm(1.11,1.62,y), shell=sm(.305,.545,h),
    arch=1-.22*sm(.875,1.095,w)*(1-sm(1.42,1.86,y)), rz=max(0,y-1.8);
  const meant=.777-.196*(y-1.2)-.170*rz*rz;
  const flat=(meant-centerStock(y))*(1-sm(.30,.66,w))*sm(1.11,1.195,y)*sm(2.42,2.29,y);
  const lateral=sm(.36,.895,w);
  let side=.064*lateral*ahead;
  side*=sm(.45,.774,h)*sm(2.43,2.20,y)*arch;
  side+=.009*sm(.53,.915,w)*sm(1.43,1.90,y)*sm(.44,.715,h)*sm(2.38,2.26,y);
  const lamp=sm(1.72,2.04,y)*sm(.318,.466,h)*sm(2.43,2.28,y);
  const hook=sm(.67,.914,w)*lamp, dx=-sign(x)*.009*hook,dy=.035*hook/scale,dz=flat*shell-side;
  if(dx*dx+dy*dy+dz*dz<1e-14)return null;
  return [x+dx,h+dz,z+dy]; // Absolute coordinates in the original Three axes.
}
G.WBMclV4Front={move,accept};
})(window);