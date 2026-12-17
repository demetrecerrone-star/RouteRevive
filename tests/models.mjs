import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const inspect=n=>{
 const b=readFileSync(new URL('../dist/assets/'+n+'.glb',import.meta.url));
 assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);
 const data=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 assert.ok(data.skins?.length);assert.ok(data.meshes.length);
 assert.ok(data.materials.every(m=>(m.pbrMetallicRoughness?.baseColorFactor?.[3]??1)>0));
 return data.animations.map(a=>a.name);
};
for(const n of ['Idle','Walk','Bow_Draw','Bow_Shoot','Death']) assert.ok(inspect('ranger').includes(n));
for(const n of ['Bat_Flying','Bat_Attack','Bat_Hit','Bat_Death']) assert.ok(inspect('cave-bat').includes(n));
for(const n of ['Slime_Idle','Slime_Attack','Slime_Death']) assert.ok(inspect('tide-slime').includes(n));
console.log('PASS: all skinned models are opaque and have the required animation clips');
