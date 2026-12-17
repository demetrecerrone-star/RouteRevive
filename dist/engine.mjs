export const MAX_HP=60, FOE_HP=36, HIT_MS=850, RESPAWN_MS=5000;
export const power=s=>6+(s.socketed?3:0);
export function start(saved={}){
 const kills=Number.isSafeInteger(saved?.kills)?Math.max(0,saved.kills):0;
 return {hp:MAX_HP,enemy:FOE_HP,kills,shards:kills>0 && saved?.socketed!==true?1:0,socketed:kills>0&&saved?.socketed===true,locked:false,next:0,respawn:0,skillReady:0,event:''};
}
export function step(s,t,action,near=false){
 let n={...s,event:''};
 if(n.respawn&&t>=n.respawn) {n.enemy=FOE_HP;n.respawn=0;n.hp=MAX_HP;n.event='respawn'}
 if(action==='recover'&&n.hp===0){n={...start(n),event:'recover'};return n;}
 if(action==='socket'&&n.shards&&!n.socketed&&!n.locked){n.shards--;n.socketed=true;n.event='socketed';return n;}
 if(n.hp===0||n.enemy===0)return n;
 if(action==='lock'){n.locked=true;n.next=t;}
 if(action==='disengage'){n.locked=false;return n;}
 const skill=action==='skill'&&t>=n.skillReady;
 if(!n.locked||!near||(!skill&&t<n.next))return n;
 if(skill)n.skillReady=t+3500;
 n.enemy=Math.max(0,n.enemy-power(n)-(skill?5:0));n.next=t+HIT_MS;n.event=skill?'skill':'hit';
 if(!n.enemy){n.kills++;if(!n.socketed)n.shards=1;n.locked=false;n.respawn=t+RESPAWN_MS;n.event='win';return n;}
 n.hp=Math.max(0,n.hp-5);
 if(!n.hp){n.locked=false;n.event='fall';}
 return n;
}
