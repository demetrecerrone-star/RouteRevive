import * as T from 'three';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export const STATIONS={
  warden:{name:'Warden Sella',label:'Warden',x:0,z:-3.5},
  outfitter:{name:'Marn’s Outfitter',label:'Outfitter',x:-4.6,z:.35},
  provisions:{name:'Nim’s Provisions',label:'Provisions',x:4.6,z:.35},
  rest:{name:'Harbor Bench',label:'Rest',x:3,z:5},
};
const m=c=>new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.9});
export function buildTown(scene,g,mount){
 const root=new T.Group();scene.add(root);
 const timber=m(0x5b4236),plaster=m(0xe1c493),stone=m(0x879294),roof=m(0x3e6c6b),tile=m(0xb86a4a),pave=m(0xb6ad92),gold=m(0xe6ae62);
 function box(w,h,d,x,y,z,mat,parent=root){const a=new T.Mesh(new T.BoxGeometry(w,h,d),mat);a.position.set(x,y,z);parent.add(a);return a;}
 function bush(gltf,scale,x,z){const a=mount(gltf,scale,x,0,z);root.add(a);return a;}
 box(20,.57,19,0,-.31,0,m(0x809a6d));box(21,.40,20,0,-.55,0,stone);
 box(2.45,.065,16.7,0,-.012,.6,pave);box(11.25,.068,3.75,0,-.01,1.1,pave);
 for(let j=0;j<13;j++)for(let k=0;k<3;k++)box(.70,.025,1.18,(k-1)*.79,.035,-6.6+j*1.12,m([0xacaa97,0x9c9e8d,0xbcb6a1][(j+k)%3]));
 function lantern(x,y,z){
  box(.13,.58,.13,x,y-.02,z,timber);box(.3,.32,.3,x,y-.33,z,gold);box(.36,.07,.36,x,y-.53,z,timber);
  
 }
 function house(x,z,w,d,tone,color){
  const a=new T.Group();a.position.set(x,0,z);root.add(a);
  box(w+.15,.33,d+.15,0,.16,0,stone,a);box(w,1.68,d,0,1.09,0,plaster,a);
  const r=new T.Shape().moveTo(-w*.56,0).lineTo(0,1.06).lineTo(w*.56,0).closePath();
  const top=new T.Mesh(new T.ExtrudeGeometry(r,{depth:d+.34,bevelEnabled:false}),tone);top.position.set(0,1.9,-d/2-.17);a.add(top);
  for(const sign of [-1,1]){
   box(.13,1.66,.14,sign*(w/2-.05),1.11,d/2+.015,timber,a);
   box(.47,.55,.055,sign*w*.31,1.22,d/2+.045,timber,a);
   box(.32,.34,.062,sign*w*.31,1.23,d/2+.078,m(0x8ab6af),a);
   box(.63,.10,.21,sign*w*.31,.9,d/2+.065,timber,a);
  }
  box(.78,1.22,.08,0,.63,d/2+.054,timber,a);box(.055,.055,.06,.24,.62,d/2+.12,gold,a);
  box(w,.13,.15,0,1.9,d/2+.035,timber,a);
  box(.68,.31,.10,0,1.53,d/2+.1,m(color),a);
  box(.39,1.08,.35,w*.25,2.3,0,stone,a);
  lantern(x+w*.43,1.68,z+d/2+.3);
 }
 house(-4.6,-2.45,3.6,2.45,roof,0x3e6c6b);house(4.6,-2.45,3.6,2.45,tile,0xb86a4a);
 house(0,-5.0,3.4,2.0,roof,0x367f83);house(-7.4,4.45,3.1,2.4,tile,0x975237);house(7.6,4.8,2.65,2.2,roof,0x3e6c6b);
 for(const side of [-1,1]){
  for(let i=0;i<9;i++){box(.12,.63,.12,side*8.9,.35,-6.8+i*.83,timber);if(i<8)box(.10,.11,.82,side*8.9,.5,-6.39+i*.83,timber);}
  for(let i=0;i<3;i++){bush(i%2?g.oak:g.pine,2.2+i*.4,side*(6.7+i*.6),-6+i*.76);}
  box(.21,2,.21,side*1.54,1,7.5,timber);lantern(side*1.54,1.8,7.5);
  for(let i=0;i<4;i++) box(.13,.69,.13,side*1.25,.35,7.9+i*.5,timber);
 }
 for(let i=0;i<11;i++)box(2.4,.16,.26,0,.08,7.2+i*.24,i%3?timber:m(0x987059));
 box(1.45,.18,.53,3,.48,5,timber);box(1.45,.40,.12,3,.74,4.74,timber);
 for(const x of [2.5,3.50])box(.14,.53,.39,x,.25,5,timber);
 const well=new T.Mesh(new T.CylinderGeometry(.79,.82,.52,12),stone);well.position.set(2.4,.28,2.9);root.add(well);
 const water=new T.Mesh(new T.CircleGeometry(.60,16),m(0x467d84));water.rotation.x=-Math.PI/2;water.position.set(2.4,.553,2.9);root.add(water);
 root.updateMatrixWorld(true);
 const batches=new Map(), original=[];
 root.traverse(n=>{
   if(!n.isMesh||n.isSkinnedMesh||n.geometry.morphAttributes.position)return;
   const geo=n.geometry.index?n.geometry.toNonIndexed():n.geometry.clone();
   geo.applyMatrix4(n.matrixWorld);
   const key=n.material.uuid+':'+Object.keys(geo.attributes).sort().join(',');
   const bucket=batches.get(key)??{mat:n.material,geo:[]};bucket.geo.push(geo);batches.set(key,bucket);original.push(n);
 });
 for(const n of original)n.removeFromParent();
 for(const bucket of batches.values()){
  const built=mergeGeometries(bucket.geo);if(!built)throw new Error('Town scenery geometry could not be merged.');
  root.add(new T.Mesh(built,bucket.mat));
 }
 root.visible=false;return root;
}
export function townLimits(p,old){
 p.x=T.MathUtils.clamp(p.x,-9.3,9.3);p.z=T.MathUtils.clamp(p.z,-8.65,9.22);
 const blocks=[[-4.6,-2.45,2.05,1.43],[4.6,-2.45,2.05,1.43],[0,-5,1.93,1.20],[-7.4,4.45,1.73,1.43],[7.6,4.8,1.52,1.31],[2.4,2.9,.86,.86]];
 for(const [x,z,w,d] of blocks)if(Math.abs(p.x-x)<w&&Math.abs(p.z-z)<d){
  if(Math.abs(old.x-x)>=w)p.x=old.x;
  else if(Math.abs(old.z-z)>=d)p.z=old.z;
  else {p.x=old.x;p.z=old.z;}
 }
}
