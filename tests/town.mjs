import assert from 'node:assert/strict';
import {start,step,power} from '../dist/engine.mjs';
import {townAction,progress,WEAPONS,weapon} from '../dist/town.mjs';
const seed=start({kills:4,socketed:true});assert.equal(power(seed),9);
assert.equal(townAction(seed,'buy','coat').state,seed);
let s={...seed,town:{...seed.town,zone:'town'}};
const run=(k,id)=>s=townAction(s,k,id).state;
run('quest');assert.equal(progress(s),0);
assert.equal(townAction(s,'quest').state,s);
s.town={...s.town,zone:'isle'};
let time=0;
for(let i=0;i<2;i++){
 s=step(s,time,'lock',true);
 while(s.enemy){time+=850;s=step(s,time,'tick',true);}
 time+=14000;
}
assert.equal(progress(s),2);assert.equal(s.town.wings,2);
s.town={...s.town,zone:'town'};run('quest');assert.equal(s.town.gold,66);assert.equal(s.town.tonic,1);
assert.equal(townAction(s,'quest').state,s);
run('buy','rod');run('equip','rod');assert.equal(power(s),11);assert.equal(weapon(s).reach,4.3);
run('sell');assert.equal(s.town.wings,0);assert.equal(s.town.gold,44);
run('buy','coat');run('equip','coat');assert.equal(s.town.coat,true);
s.hp=25;run('tonic');assert.equal(s.hp,49);assert.equal(s.town.tonic,0);
assert.equal(townAction(s,'buy','__proto__').state,s);
const restored=start(JSON.parse(JSON.stringify(s)));assert.equal(restored.town.equipped,'rod');assert.equal(restored.town.quest,'done');assert.ok(restored.town.coat);assert.equal(restored.socketed,true);
assert.equal(new Set(Object.values(WEAPONS).map(x=>x.tempo)).size,5);
console.log('PASS: old save, quest and reward once, gold/drop loop, shop, equip, potion, weapon styles and persistence');
