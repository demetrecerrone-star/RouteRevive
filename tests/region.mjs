import assert from 'node:assert/strict';
import {canWalk,pathBetween,TOWN_SPAWN,NEW_SPAWN,TOWN_GATE,FIELD_GATE,FIELD_SPAWN,STATIONS,CAMPS,BUILDINGS} from '../dist/region-layout.mjs';
for(const from of [TOWN_SPAWN,NEW_SPAWN,TOWN_GATE,...Object.values(STATIONS).map(s=>[s.x,s.z])]){
 assert.ok(canWalk('town',...from),from.toString());
 for(const b of Object.values(STATIONS))assert.ok(pathBetween('town',...from,b.x,b.z).length,b.name);
}
for(const b of BUILDINGS)assert.equal(canWalk('town',b.x,b.z),false);
assert.equal(canWalk('town',-19,3),false);
for(const c of CAMPS)assert.ok(pathBetween('isle',...FIELD_SPAWN,c.x,c.z).length,c.id);
assert.ok(canWalk('isle',...FIELD_GATE));
import {start,step,FOES,respawnDelay} from '../dist/engine.mjs';
assert.equal(CAMPS.length,8);
assert.equal(CAMPS.filter(x=>x.type==='bat').length,5);
const states=CAMPS.map((x,i)=>({...start(),foeKind:x.type,foeIndex:i,enemy:1}));
for(let i=0;i<states.length;i++){
 const t=1000,k=step(states[i],t,'lock',true);
 assert.equal(k.enemy,0);assert.equal(k.respawn,t+respawnDelay(i));
 assert.ok(k.respawn-t>=10000&&k.respawn-t<=20000);
 assert.equal(step(k,k.respawn-1,'tick',true).enemy,0);
 assert.equal(step(k,k.respawn,'tick',true).enemy,FOES[k.foeKind].hp);
 assert.equal(k.kills,k.foeKind==='bat'?1:0);
 assert.ok(states[(i+1)%8].enemy>0);
}
assert.equal(new Set(CAMPS.map((_,i)=>respawnDelay(i))).size,8);
console.log('PASS: eight independent respawns, spawn timing, and only bats count for quest');
console.log('PASS: both shores, collision footprints, docks, shop links and all eight creature approaches');
