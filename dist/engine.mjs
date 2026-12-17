import {provision,weapon} from './town.mjs';
export const MAX_HP=60, FOE_HP=36, HIT_MS=850, RESPAWN_MS=14000;
export const FOES={
 bat:{name:'Cave Bat',hp:36,damage:5,gold:8},
 slime:{name:'Tide Slime',hp:30,damage:4,gold:6},
};
export const creature=s=>FOES[s.foeKind]??FOES.bat;
export const respawnDelay=i=>[12000,16500,19000,10500,14750,17750,13250,11250][i]??RESPAWN_MS;
export const power=s=>weapon(s).damage+(s.socketed?3:0);
export function start(saved={}){
 const kills=Number.isSafeInteger(saved?.kills)?Math.max(0,saved.kills):0;
 return {town:provision(saved,kills),hp:MAX_HP,enemy:FOE_HP,kills,shards:kills>0 && saved?.socketed!==true?1:0,socketed:kills>0&&saved?.socketed===true,locked:false,next:0,respawn:0,skillReady:0,event:''};
}
export function step(s,t,action,near=false){
 let n={...s,event:''};
 if(n.respawn&&t>=n.respawn) {n.enemy=creature(n).hp;n.respawn=0;n.event='respawn'}
 if(action==='recover'&&n.hp===0){n={...start(n),event:'recover'};return n;}
 if(action==='socket'&&n.shards&&!n.socketed&&!n.locked){n.shards--;n.socketed=true;n.event='socketed';return n;}
 if(n.hp===0||n.enemy===0)return n;
 if(action==='lock'){n.locked=true;n.next=t;}
 if(action==='disengage'){n.locked=false;return n;}
 const skill=action==='skill'&&t>=n.skillReady;
 if(!n.locked||!near||(!skill&&t<n.next))return n;
 if(skill)n.skillReady=t+3500;
 n.enemy=Math.max(0,n.enemy-power(n)-(skill?5:0));n.next=t+weapon(n).tempo;n.event=skill?'skill':'hit';
 if(!n.enemy){const bat=n.foeKind!=='slime';if(bat)n.kills++;n.town={...n.town,gold:n.town.gold+creature(n).gold+(n.town.charm?1:0),wings:n.town.wings+(bat?1:0)};if(bat&&!n.socketed)n.shards=1;n.locked=false;n.respawn=t+respawnDelay(n.foeIndex);n.event='win';return n;}
 n.hp=Math.max(0,n.hp-(creature(n).damage-(n.town.coat?2:0)));
 if(!n.hp){n.locked=false;n.event='fall';}
 return n;
}
