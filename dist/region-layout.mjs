export const TOWN_SHORE=[[-12,5],[-12,-2],[-9.7,-6.6],[-7.3,-8.4],[-3.3,-9],[-.4,-11.1],[5.7,-11],[8.3,-8.8],[10,-5.2],[10.2,-1.8],[8.7,1.2],[9.4,5.3],[6.8,8.4],[2.6,9.8],[-.4,9],[-3.8,10.5],[-7.8,9.5],[-10.3,7.3]];
export const FIELD_SHORE=[[-18,3],[-18.4,-4.2],[-14.4,-10.4],[-8.9,-12.8],[-5.4,-16],[-.3,-16.7],[4,-14.5],[9,-16.2],[15.5,-11.3],[18.2,-6.7],[16.6,-2],[19,4.5],[16.4,10],[10.5,12.3],[4.9,9.7],[-.9,13.7],[-5.4,13.4],[-9.4,9.5],[-14.4,10.0],[-16.1,6.5]];
export const TOWN_SPAWN=[3.4,-5.8], NEW_SPAWN=[-4,7.2], TOWN_GATE=[5,-8.65], FIELD_GATE=[-13,5.8], FIELD_SPAWN=[-11.7,5.1];
export const TOWN_ROAD=[[-4.6,9.7],[-4.2,7.4],[-2,5.3],[-.65,3.65],[-1.1,1.6],[.5,-.35],[1.9,-2.65],[3.15,-5.4],[5,-9.15]];
export const FIELD_ROAD=[[-13.8,6],[-11,4.8],[-7.5,3.6],[-4,1.1],[-2.8,-2.5],[.2,-4.25],[3.6,-3.6],[6.3,-6],[7.7,-9.6],[9.0,-12.0]];
export const BUILDINGS=[
 {id:'outfitter',x:-5.2,z:1.5,w:3.9,d:2.25,turn:.54,style:'smith'},
 {id:'provisions',x:2.22,z:2.45,w:3.4,d:2.10,turn:-1.22,style:'market'},
 {id:'warden',x:5.85,z:-5.9,w:3.1,d:2.45,turn:-1.08,style:'watch'},
 {id:'boathouse',x:-7.7,z:5.6,w:3.5,d:2.3,turn:-.63,style:'dock'},
 {id:'cottage',x:-4.6,z:-3.5,w:2.8,d:2.25,turn:.29,style:'house'},
 {id:'cot1',x:-1.8,z:-5.6,w:2.35,d:1.75,turn:-.06,style:'house'},
 {id:'cot2',x:4.7,z:5.65,w:2.85,d:2.0,turn:2.44,style:'house'},
 {id:'loft',x:7.1,z:.6,w:2.65,d:1.9,turn:1.48,style:'dock'},
];
export const STATIONS={
 warden:{name:'Warden Sella',label:'Warden',x:4.27,z:-5.18},
 outfitter:{name:'Marn’s Outfitter',label:'Outfitter',x:-4.28,z:3.03},
 provisions:{name:'Nim’s Provisions',label:'Provisions',x:.79,z:2.98},
 rest:{name:'Harbor Bench',label:'Rest',x:-1.52,z:6.2},
};
export const CAMPS=[
 {id:'bat-trail',type:'bat',x:-1.0,z:-2.85},
 {id:'bat-ledge',type:'bat',x:7.9,z:-8.4},
 {id:'bat-grove',type:'bat',x:11.1,z:-5.25},
 {id:'slime-pool',type:'slime',x:-7.7,z:-5.4},
 {id:'slime-bank',type:'slime',x:5.1,z:5.45},
 {id:"bat-wood",type:"bat",x:-4.1,z:-9.1},
 {id:"bat-east",type:"bat",x:12.9,z:-7.25},
 {id:"slime-tide",type:"slime",x:7.1,z:6.53},
];
export const LANDMARKS={hollow:[9.8,-11.4],pools:[-8.6,-6.35],beacon:[5.7,6.5]};
const inside=(x,z,poly)=>{
 let c=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[u,v]=poly[j];
  if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c;
 }
 return c;
};
const overlaps=(x,z,b)=>{
 const dx=x-b.x,dz=z-b.z,c=Math.cos(b.turn),s=Math.sin(b.turn);
 return Math.abs(dx*c-dz*s)<b.w/2+.28&&Math.abs(dx*s+dz*c)<b.d/2+.28;
};
const rocks=[{x:9.8,z:-11.8,w:3.7,d:2.1,turn:-.32},{x:10.6,z:-9.9,w:1.25,d:1.1,turn:.2},{x:5.8,z:6.7,w:1.15,d:.9,turn:.0}];
export function canWalk(zone,x,z){
 if(!inside(x,z,zone==='town'?TOWN_SHORE:FIELD_SHORE))return false;
 return !(zone==='town'?BUILDINGS:rocks).some(b=>overlaps(x,z,b));
}
export function slide(zone,p,old){
 if(canWalk(zone,p.x,p.z))return true;
 if(canWalk(zone,p.x,old.z)){p.z=old.z;return true;}
 if(canWalk(zone,old.x,p.z)){p.x=old.x;return true;}
 p.x=old.x;p.z=old.z;return false;
}
export function pathBetween(zone,x,z,tx,tz){
 const stride=.48;
 function clear(x,z,tx,tz){
   const n=Math.ceil(Math.hypot(tx-x,tz-z)/.18);
   for(let i=1;i<=n;i++)if(!canWalk(zone,x+(tx-x)*i/n,z+(tz-z)*i/n))return false;
   return true;
 }
 if(clear(x,z,tx,tz))return [[tx,tz]];
 const mid=(a,b)=>[Math.round(a/stride),Math.round(b/stride)];
 const A=mid(x,z),B=mid(tx,tz), key=(a,b)=>a+','+b; const nodes=[A], parents=new Map([[key(...A),null]]);
 let end=null;
 for(let i=0;i<nodes.length&&i<5500;i++){
   const [a,b]=nodes[i];if(Math.abs(a-B[0])<=1&&Math.abs(b-B[1])<=1&&clear(a*stride,b*stride,tx,tz)){end=[a,b];break;}
   for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
     const u=a+da,v=b+db,k=key(u,v);if(parents.has(k)||!clear(a*stride,b*stride,u*stride,v*stride))continue;
     parents.set(k,[a,b]);nodes.push([u,v]);
   }
 }
 if(!end)return [];
 const result=[[tx,tz]];while(end){result.push(end.map(n=>n*stride));end=parents.get(key(...end));}
 result.reverse();
 const out=[];let pivot=[x,z],i=0;
 while(i<result.length){let j=result.length-1;for(;j>i;j--)if(clear(...pivot,...result[j]))break;out.push(result[j]);pivot=result[j];i=j+1;}
 return out;
}
