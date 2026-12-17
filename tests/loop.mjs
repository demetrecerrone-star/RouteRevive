import assert from 'node:assert/strict';
import {step,start,power,FOE_HP,RESPAWN_MS,HIT_MS} from '../dist/engine.mjs';
let s=step(start(),0,'lock',false);
assert.equal(s.enemy,FOE_HP);
let t=0,hits=0;
while(s.enemy){s=step(s,t,'tick',true);t+=HIT_MS;hits++;}
assert.equal(hits,6);assert.equal(s.shards,1);assert.equal(s.kills,1);
assert.equal(step(s,s.respawn-1,'tick',true).enemy,0);
s=step(s,t,'socket');assert.equal(s.socketed,true);assert.equal(power(s),9);
assert.equal(step(s,t,'socket').shards,0);
const save=JSON.parse(JSON.stringify({kills:s.kills,socketed:s.socketed}));
assert.equal(power(start(save)),9);
t+=RESPAWN_MS;s=step(s,t,'lock',true);hits=1;
while(s.enemy){t+=HIT_MS;s=step(s,t,'tick',true);hits++;}
assert.equal(hits,4);assert.equal(s.shards,0);assert.equal(s.kills,2);
let d=step(start(),0,'lock',true);
assert.equal(step(d,50,'tick',true).enemy,d.enemy);
d=step(d,50,'skill',true);assert.equal(d.enemy,19);
assert.equal(step(d,51,'skill',true).enemy,19);
assert.equal(step(d,100,'disengage',true).locked,false);
assert.equal(step({...d,hp:0},500,'recover').hp,60);
console.log('PASS: range, tempo, skill cooldown, disengage, defeat and recovery, loot, socket, 6-to-4 hit upgrade and reload');
