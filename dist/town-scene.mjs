import * as T from 'three';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {TOWN_SHORE,FIELD_SHORE,TOWN_ROAD,FIELD_ROAD,TOWN_GATE,FIELD_GATE,BUILDINGS,LANDMARKS,STATIONS,slide} from './region-layout.mjs';
export {STATIONS};
const m=color=>new T.MeshStandardMaterial({color,flatShading:true,roughness:.93});
const stone=m(0x788888),shade=m(0x546867),timber=m(0x594538),boards=m(0xa47e56),warm=m(0xe5b066),plaster=m(0xe2c195),roof=m(0x416864),red=m(0x975747),soil=m(0xc4b18b),grass=m(0x849967),darkGrass=m(0x718455),sedge=m(0xaab480),tidal=m(0x4d8585);
const p=new T.Vector3();
function box(g,w,h,d,x,y,z,mat,turn=0){const a=new T.Mesh(new T.BoxGeometry(w,h,d),mat);a.position.set(x,y,z);a.rotation.y=turn;g.add(a);return a;}
function flat(g,poly,y,mat){let s=new T.Shape();poly.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();let ob=new T.Mesh(new T.ShapeGeometry(s),mat);ob.rotation.x=-Math.PI/2;ob.position.y=y;g.add(ob);return ob;}
function land(g,poly){flat(g,poly,-.045,grass);const v=[],ix=[];poly.forEach(([x,z],i)=>{v.push(x,-.04,z,x*1.035,-.66,z*1.035);const j=(i+1)%poly.length;ix.push(i*2,i*2+1,j*2,j*2,i*2+1,j*2+1);});const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(ix);geo.computeVertexNormals();const both=shade.clone();both.side=T.DoubleSide;g.add(new T.Mesh(geo,both));}
function road(g,pts,width,mat=soil){
 const left=[],right=[];pts.forEach(([x,z],i)=>{const [a,b]=pts[Math.max(0,i-1)],[u,v]=pts[Math.min(pts.length-1,i+1)],len=Math.hypot(u-a,v-b)||1;const w=width*(i%3===1?.82:1);left.push([x-(v-b)*w/len,z+(u-a)*w/len]);right.unshift([x+(v-b)*w/len,z-(u-a)*w/len]);});flat(g,[...left,...right],-.012,mat);
}
function lantern(g,x,z,h=1.7){box(g,.12,h,.12,x,h/2,z,timber);box(g,.32,.24,.32,x,h+.06,z,warm);box(g,.39,.07,.39,x,h+.23,z,shade);box(g,.36,.065,.36,x,h-.095,z,timber);}
function parcel(g,x,z,k=0){let q=box(g,.53,.52,.52,x,.26,z,boards,k*.33);box(q,.57,.09,.57,0,.18,0,timber);box(q,.57,.09,.57,0,-.18,0,timber);}
function barrel(g,x,z){const a=new T.Mesh(new T.CylinderGeometry(.21,.25,.54,9),boards);a.position.set(x,.27,z);g.add(a);for(const y of [.12,.43]){const b=new T.Mesh(new T.CylinderGeometry(.242,.248,.06,9),timber);b.position.set(x,y,z);g.add(b);}}
function stonePost(g,x,z,h=.7){const a=new T.Mesh(new T.DodecahedronGeometry(1,0),stone);a.scale.set(.28,h,.28);a.position.set(x,h*.66,z);a.rotation.y=x;g.add(a);}
function sign(g,x,z,c=roof){box(g,.10,1.0,.10,x,.5,z,timber);box(g,.62,.24,.11,x,1.05,z,c,-.4);}
function roofMesh(g,w,d,y,z,mat,h=1.0){const r=new T.Shape().moveTo(-w*.56,0).lineTo(-w*.07,h).lineTo(w*.56,0).closePath();const top=new T.Mesh(new T.ExtrudeGeometry(r,{depth:d+.33,bevelEnabled:false}),mat);top.position.set(0,y,z-d/2-.165);g.add(top);}
function house(root,b){
 const q=new T.Group();q.position.set(b.x,0,b.z);q.rotation.y=b.turn;root.add(q);
 const {w,d,style}=b,h=style==='watch'?2.55:style==='dock'?1.55:style==='market'?1.93:1.72;
 const walls=style==='watch'?stone:style==='dock'?boards:plaster, color=style==='market'||style==='house'?red:roof;
 box(q,w+.14,.31,d+.14,0,.16,0,stone);box(q,w,h-.16,d,0,h/2,0,walls);
 if(style==='watch'){box(q,w+.39,.16,d+.38,0,h,0,timber);roofMesh(q,w*.86,d*.9,h+.06,0,roof,.78);}
 else roofMesh(q,w,d,h-.035,0,color,style==='dock'?.68:1.02);
 const signShift=style==='market'?.5:style==='dock'?-.4:0;
 box(q,.66,1.12,.10,signShift,.59,d/2+.055,timber);
 box(q,.05,.055,.08,signShift+.19,.62,d/2+.106,warm);
 for(const i of [-1,1]){
  const x=i*w*.34;box(q,.43,.47,.08,x,1.15,d/2+.045,timber);box(q,.29,.31,.08,x,1.14,d/2+.086,tidal);box(q,.41,.07,.17,x,.92,d/2+.085,boards);
  box(q,.13,h-.08,.12,i*(w/2-.06),h/2,d/2+.046,timber);
  box(q,.14,.63,.055,i*w*.30,.93,d/2+.071,timber).rotation.z=i*.60;
 }
 if(style==='smith'){
   box(q,.51,1.56,.54,-w*.28,1.99,-.37,shade);box(q,.65,.11,.66,-w*.28,2.76,-.37,stone);
   box(q,.71,.11,.42,w*.32,.63,d/2+.38,shade);box(q,.27,.47,.32,w*.32,.32,d/2+.38,timber);
   barrel(q,-w*.40,d/2+.36);
 }
 if(style==='dock'){for(let i=0;i<4;i++)box(q,.15,.14,.47,-w/2+i*.52,1.22,d/2+.17,timber);parcel(q,.91,d/2+.42,1);}
 if(style==='market'){
  let awn=box(q,w*.72,.09,.71,0,1.53,d/2+.32,red);awn.rotation.x=.19;
  for(let i=0;i<5;i++){let strip=box(q,w*.07,.035,.69,(i-2)*w*.15,1.575,d/2+.32,plaster);strip.rotation.x=.19;}
  for(const x of [-1,1])box(q,.09,1.48,.09,x, .74,d/2+.63,timber);
  parcel(q,w*.42,d/2+.26,0);barrel(q,-w*.45,d/2+.40);
 }
 if(style==='watch'){box(q,.30,.74,.06,0,1.89,d/2+.058,roof);box(q,.36,.057,.095,0,2.23,d/2+.072,warm);}
}
function foliage(root,g,mount,rows){for(const [id,x,z,s,turn=0] of rows){const a=mount(g[id],s,x,0,z);a.rotation.y=turn;root.add(a);}}
function batch(root){
 root.updateMatrixWorld(true);const b=new Map(),orig=[];root.traverse(n=>{
 if(!n.isMesh||n.isSkinnedMesh||Array.isArray(n.material))return;
 const x=n.geometry.index?n.geometry.toNonIndexed():n.geometry.clone();x.applyMatrix4(n.matrixWorld);
 const key=n.material.uuid+':'+Object.keys(x.attributes).sort().join(',');const vals=b.get(key)??{mat:n.material,g:[]};vals.g.push(x);b.set(key,vals);orig.push(n);
 });
 orig.forEach(n=>n.removeFromParent());for(const v of b.values()){
  const geo=mergeGeometries(v.g);if(!geo)throw Error('Scenery batch failed');
  const positions=geo.getAttribute('position');if(!positions.count||!Array.from(positions.array).every(Number.isFinite))throw Error('Invalid scenery vertex');
  root.add(new T.Mesh(geo,v.mat));for(const x of v.g)x.dispose();
 }
}
export function buildTown(scene,g,mount){
 const root=new T.Group();scene.add(root);land(root,TOWN_SHORE);road(root,TOWN_ROAD,1.02);
 road(root,[[-7.3,7.6],[-5.7,5.6],[-4.3,3.4],[-2.1,2.7],[-.7,2.3],[.8,2.65],[2.4,3.73],[4.6,4.01]],.86);
 road(root,[[-4.6,-2],[-2.6,-2.4],[-1.4,-3.4],[-.75,-4.5]],.52);
 flat(root,[[-3.7,2.2],[-1.45,1.85],[.3,2.1],[.25,3.7],[-1.75,4.9],[-3.7,3.8]],-.008,m(0xb0a88e));
 for(const b of BUILDINGS)house(root,b);
 const dock=new T.Group();dock.position.set(-4.9,.03,9);dock.rotation.y=-.28;root.add(dock);
 for(let i=0;i<14;i++)box(dock,2.38,.13,.30,0,.06,i*.28,i%4===0?timber:boards);
 for(let i=0;i<5;i++)for(const side of [-1,1])box(dock,.19,.93,.19,side*1.07,.19,.17+i*.88,timber);
 for(let i=0;i<6;i++)box(dock,.41,.21,.22,1.45+i*.09,-.28,.8+i*.32,boards);
 [[-6.9,7.6],[-5.94,7.55],[-7.38,6.85],[-6.25,2.68],[.15,2.6],[5.75,-3.85],[1.9,6.0]].forEach(([x,z],i)=>i%3?parcel(root,x,z,i):barrel(root,x,z));
 for(const [x,z] of [[-3.45,6.0],[-3.4,2.0],[1.3,3.85],[3.22,-4.3],[5.2,-8.45],[-6.8,8.2]])lantern(root,x,z,1.4);
 for(let i=0;i<8;i++)stonePost(root,6.65+i*.27,-7.0+i*.38,.38+(i%3)*.13);
 box(root,1.36,.16,.48,-1.52,.44,6.65,timber,.18);box(root,1.36,.35,.09,-1.48,.69,6.87,boards,.18);
 for(const x of [-2.01,-1.04])box(root,.12,.50,.32,x,.24,6.65,timber,.18);
 for(const [x,z] of [[-4.28,3.03],[.79,2.98],[4.27,-5.18],TOWN_GATE])sign(root,x+.45,z-.32);
 foliage(root,g,mount,[['oak',-9.2,3.8,2.45,.1],['oak',-7,-2.3,2.7,1],['pine',-5.8,-6.1,2.4,2],['pine',-3,-7.8,2.1],['oak',.8,-8.0,2.2],['pine',7.8,-7.4,2.65],['pine',8.2,-6.3,2.3],['oak',7.8,-2.1,2.7,1],['palm',1.7,8.4,2.48],['palm',3.1,8.2,2.1],['rock',-9.4,6.5,.64],['rock',-10.6,1,.7],['rock',9.1,1,.69],['rock',5.8,8.7,.55],['grass',-2.25,5.1,.39],['grass',-.66,5.9,.41],['grass',1.6,4.35,.37],['grass',3.0,-3,.53],['grass',-.4,-6.1,.35]]);
 batch(root);root.visible=false;return root;
}
export function buildTrail(scene,g,mount){
 const root=new T.Group();scene.add(root);land(root,FIELD_SHORE);road(root,FIELD_ROAD,.97);
 road(root,[[-6.3,2.7],[-6.65,-.1],[-7.15,-2.8],[-8.4,-5.75]],.64);
 road(root,[[-2.8,-2.5],[-1.4,-.5],[1.15,1.7],[3.35,3.14],[5.7,6.0]],.56);
 const [hx,hz]=LANDMARKS.hollow;
 [[hx-.75,hz,1.65],[hx+.87,hz,1.85],[hx-.35,hz-.4,2.12],[hx+1.32,hz+.38,1.28]].forEach(([x,z,h])=>{const a=new T.Mesh(new T.DodecahedronGeometry(1,0),shade);a.scale.set(.98,h*.62,.82);a.position.set(x,h*.42,z);a.rotation.y=z;root.add(a);});
 flat(root,[[hx-1.5,hz+.5],[hx+.6,hz+.28],[hx+1.4,hz+1.34],[hx-1.1,hz+1.8]],-.014,darkGrass);
 for(const [x,z,d] of [[-8.3,-6.4,1.18],[-9.8,-7.25,1.63],[-8.65,-7.75,.54],[4.7,6.25,.74],[5.65,7.45,1.13]]){
   flat(root,Array.from({length:13},(_,i)=>[x+Math.cos(i*2*Math.PI/13)*d*(i%2?.88:1),z+Math.sin(i*2*Math.PI/13)*d*.63]),-.030,tidal);
 }
 const [bx,bz]=LANDMARKS.beacon;for(let i=0;i<4;i++)box(root,1.17-i*.15,.22,.95-i*.12,bx,.1+i*.22,bz,stone,.14);lantern(root,bx,bz,1.35);
 for(const [x,z] of [[-13,5.8],[-7.2,1.95],[-4.75,2.65],[1.55,-3.08],[6.9,-7.58]])sign(root,x,z);
 for(const [x,z] of [[-13.1,5.6],[-3.25,1.57],[2.8,-2.82],[7.1,-9.5]])lantern(root,x,z,1.26);
 foliage(root,g,mount,[['pine',-14.2,-.45,3.7,.5],['pine',-13.4,-2.3,3.35,1],['oak',-12.6,-.7,3.2,.3],['oak',-12.5,-2.9,3.15,.7],['pine',-10.8,-3.1,3.22,2],['pine',-11.5,-5.3,2.8],['oak',-7.4,-.4,2.55],['oak',-5.9,-.7,2.9],['pine',-5.36,-2.0,3.3],['pine',-5.75,-3.37,2.7],['oak',-3.4,-6.4,3.4],['pine',-4.1,-7.8,3.1],['pine',-2.5,-8.35,2.78],['oak',1.25,-6.9,2.83],['pine',3.7,-8.0,3.5],['pine',4.7,-8.9,2.74],['oak',5.4,-9.6,2.9],['pine',10.3,-3.2,3.2],['pine',12.7,-4.7,3.4],['oak',13.7,-4.1,2.7],['palm',4,7.9,3.0],['palm',5.0,8.6,2.4],['palm',8.5,6.3,2.55],['rock',-6.4,-5.7,.73],['rock',-7.22,-6.3,.49],['rock',-10.7,-7.5,1.1],['rock',6.85,-9.3,.91],['rock',12.5,-10,1.31],['rock',-14.3,7,.72],['rock',7.5,8.1,.52],['grass',-8.9,-4.3,.55],['grass',-6.65,-5.1,.54],['grass',-1.7,1.6,.43],['grass',3,-1.8,.41],['grass',8,-5.1,.59],['grass',9.7,-5.2,.38],['grass',4.9,6.5,.54]]);
 batch(root);return root;
}
export const townLimits=(p,old)=>slide('town',p,old);
