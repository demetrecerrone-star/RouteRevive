export const FORMS=['ranger','warrior','wizard','cleric','rogue','monk'];
export const WEAPONS=Object.freeze({
 bow:{name:'Trailbow',role:'Bow',damage:6,reach:3.25,tempo:850,cost:0,skill:'Power Shot',verb:'shoot'},
 sword:{name:'Harbor Shortsword',role:'Sword',damage:9,reach:1.65,tempo:1050,cost:24,skill:'Breaker Cut',verb:'strike'},
 rod:{name:'Wickwood Rod',role:'Rod',damage:8,reach:4.3,tempo:1150,cost:28,skill:'Lantern Spark',verb:'cast'},
 claw:{name:'Riveted Claw',role:'Claw',damage:4,reach:1.40,tempo:475,cost:22,skill:'Raking Flurry',verb:'strike'},
 throw:{name:'Ternsteel Knives',role:'Throwing',damage:5,reach:3.6,tempo:660,cost:25,skill:'Piercing Toss',verb:'throw'},
});
export const STOCK={...WEAPONS,coat:{name:'Saltstitch Coat',role:'Armor',cost:18},charm:{name:'Pilgrim Knot',role:'Trinket',cost:16},tonic:{name:'Redleaf Tonic',role:'Restores 24 HP',cost:5}};
const count=(v,max=999999)=>Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
export function provision(save,kills){
 const q=save?.town??{}, owned=['bow',...(Array.isArray(q.owned)?q.owned.filter(x=>x!=='bow'&&x!=='tonic'&&Object.hasOwn(STOCK,x)):[])];
 const equipped=owned.includes(q.equipped)&&Object.hasOwn(WEAPONS,q.equipped)?q.equipped:'bow';
 return {form:FORMS.includes(q.form)?q.form:'ranger',picked:q.picked===true,gold:Number.isSafeInteger(q.gold)?count(q.gold):20,wings:count(q.wings),tonic:count(q.tonic,99),owned:[...new Set(owned)],equipped,zone:q.zone==='town'?'town':'isle',quest:q.quest==='active'||q.quest==='done'?q.quest:'new',questStart:Math.min(kills,count(q.questStart)),coat:q.coat===true&&owned.includes('coat'),charm:q.charm===true&&owned.includes('charm')};
}
export const weapon=s=>WEAPONS[s?.town?.equipped]??WEAPONS.bow;
export const progress=s=>s.town.quest==='done'?2:Math.max(0,Math.min(2,s.kills-s.town.questStart));
export function townAction(s,kind,id){
 const t={...s.town,owned:[...s.town.owned]}, next={...s,town:t,event:''};
 const fail=message=>({state:s,message}), okay=message=>({state:next,message});
 if(kind==='tonic'){
  if(!s.hp||s.hp>=60||!t.tonic)return fail('You need a tonic and missing health.');
  t.tonic--;next.hp=Math.min(60,s.hp+24);return okay('Redleaf Tonic restored health.');
 }
 if(!s.hp||s.locked)return fail('Finish the fight first.');
 if(kind==='form'&&FORMS.includes(id)){t.form=id;t.picked=true;return okay('Appearance saved. Your job is still Explorer.');}
 if(kind==='equip'){
  if(!t.owned.includes(id)||!Object.hasOwn(STOCK,id))return fail('You do not own that item.');
  if(id==='coat'||id==='charm'){t[id]=!t[id];return okay(t[id]?'Equipped.':'Unequipped.');}
  if(Object.hasOwn(WEAPONS,id)){t.equipped=id;return okay(STOCK[id].name+' equipped.');}
 }
 if(t.zone!=='town')return fail('Visit Larkhaven first.');
 if(kind==='rest'){next.hp=60;return okay('Rested at the harbor bench.');}
 if(kind==='sell'){
  if(!t.wings)return fail('No bat wings to sell.');
  t.gold+=t.wings*3;t.wings=0;return okay('Sold your bat wings.');
 }
 if(kind==='buy'){
  if(!Object.hasOwn(STOCK,id)||id==='bow')return fail('Not for sale.');
  const item=STOCK[id];
  if(t.owned.includes(id)||id==='tonic'&&t.tonic>=99)return fail('You already have enough.');
  if(t.gold<item.cost)return fail('Not enough gold.');
  t.gold-=item.cost;if(id==='tonic')t.tonic++;else t.owned.push(id);
  return okay('Bought '+item.name+'.');
 }
 if(kind==='quest'){
   if(t.quest==='done')return fail('The eastern path is safe now. Thank you.');
   if(t.quest==='new'){t.quest='active';t.questStart=s.kills;return okay('Quest accepted: clear two cave bats on Ternwake Isle.');}
   if(progress(s)<2)return fail('Defeat two cave bats after accepting the quest.');
   t.quest='done';t.gold+=30;t.tonic=Math.min(99,t.tonic+1);
   return okay('Quest complete: 30 gold and a Redleaf Tonic.');
 }
 return fail('Nothing changed.');
}
