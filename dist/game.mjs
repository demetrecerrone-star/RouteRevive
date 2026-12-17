import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {start,step,power,MAX_HP,FOES,creature} from './engine.mjs';
import {INIT,orbit,zoomBy,pinchRatio,stick} from './camera.mjs';
import {FORMS,weapon,townAction} from './town.mjs';
import {buildTown,buildTrail,STATIONS} from './town-scene.mjs';
import {CAMPS,TOWN_SPAWN,NEW_SPAWN,TOWN_GATE,FIELD_GATE,FIELD_SPAWN,slide,pathBetween,canWalk} from './region-layout.mjs';
import {townUI} from './harbor-ui.mjs';
const $=id=>document.getElementById(id);
const key='orvia.explorer.1';
let old={};try{old=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
let state=start(old), note='', dest=null, hero, foe, damageUntil=0, batAttackAt=Infinity, rangerBusyUntil=0, bowDrawn=false, loadOK=false, placeTown, desiredStation=null, activeForm='', assets, kitStamp='';
const forms=new Map(),signs=new Map(), encounters=[];
let activeEncounter=null,route=[],traveling=false,gateCooldown=0,combatRoute=[];
const town=()=>state.town.zone==='town';
const modal=()=>!!document.querySelector('dialog[open]');
const p=new T.Vector3(NEW_SPAWN[0],0,NEW_SPAWN[1]), e=new T.Vector3();
const keys=new Set(), fieldTouches=new Map();
let camera={...INIT}, pinch=0, joyId=null, mapId=null, mapLast=null, joy=[0,0];
const mapCtx=$('mapCanvas').getContext('2d');
function location(){return town()?'town':'isle';}
const distance=(q,x,z)=>Math.hypot(q.x-x,q.z-z);
if(!old||Object.keys(old).length===0)state.town.zone='town';
function mapDraw(){
 const c=mapCtx; c.clearRect(0,0,200,200);
 c.fillStyle='#678456';c.beginPath();c.arc(100,100,85,0,2*Math.PI);c.fill();
 if(town()){c.fillStyle='#c6b48c';c.fillRect(90,51,20,111);c.fillRect(59,96,82,25);c.fillStyle='#f4da8d';for(const x of Object.values(STATIONS)){c.beginPath();c.arc(100+x.x*7,100+x.z*7,4,0,2*Math.PI);c.fill();}}
 c.strokeStyle='#dccb8b';c.lineWidth=3;c.stroke();
 c.fillStyle='#fff3bd';c.font='bold 17px system-ui';c.textAlign='center';c.fillText('N',100,31);
 const k=town()?6.3:4.15;c.save();c.translate(100+p.x*k,100+p.z*k);c.rotate(-camera.yaw);
 c.fillStyle='#fff0bc';c.beginPath();c.moveTo(0,-11);c.lineTo(7,6);c.lineTo(0,3);c.lineTo(-7,6);c.closePath();c.fill();c.restore();
 if(!town()){for(const n of encounters)if(n.hp){c.fillStyle=n.type==='slime'?'#a6f8b5':'#ff9a84';c.beginPath();c.arc(100+n.x*k,100+n.z*k,4,0,2*Math.PI);c.fill();}}
 const [gx,gz]=town()?TOWN_GATE:FIELD_GATE;c.fillStyle='#f8d981';c.fillRect(97+gx*k,97+gz*k,7,7);
}
function setJoy(x,y){
 const r=$('joystick').getBoundingClientRect();
 joy=stick(x-(r.left+r.width/2),y-(r.top+r.height/2),r.width*.45);
 $('stickKnob').style.transform='translate('+joy[0]*r.width*.28+'px,'+joy[1]*r.width*.28+'px)';
}
function clearJoy(){joyId=null;joy=[0,0];$('stickKnob').style.transform='';}
const jnode=$('joystick'),mnode=$('minimap');
jnode.addEventListener('pointerdown',ev=>{if(joyId!==null)return;joyId=ev.pointerId;jnode.setPointerCapture(joyId);setJoy(ev.clientX,ev.clientY);});
jnode.addEventListener('pointermove',ev=>{if(ev.pointerId===joyId)setJoy(ev.clientX,ev.clientY);});
for(const kind of ['pointerup','pointercancel','lostpointercapture'])jnode.addEventListener(kind,ev=>{if(ev.pointerId===joyId)clearJoy();});
mnode.addEventListener('pointerdown',ev=>{if(mapId!==null)return;mapId=ev.pointerId;mapLast=[ev.clientX,ev.clientY];mnode.setPointerCapture(mapId);});
mnode.addEventListener('pointermove',ev=>{if(ev.pointerId!==mapId||!mapLast)return;camera=orbit(camera,ev.clientX-mapLast[0],ev.clientY-mapLast[1]);mapLast=[ev.clientX,ev.clientY];});
for(const kind of ['pointerup','pointercancel','lostpointercapture'])mnode.addEventListener(kind,ev=>{if(ev.pointerId===mapId){mapId=null;mapLast=null;}});
mnode.addEventListener('keydown',ev=>{const a={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[ev.key];if(a){ev.preventDefault();ev.stopPropagation();camera=orbit(camera,...a);}});
const scene=new T.Scene(); scene.background=new T.Color(0x629c9f);scene.fog=new T.FogExp2(0x84b7a8,.023);
const cam=new T.OrthographicCamera();
const plane=new T.Plane(new T.Vector3(0,1,0),0), ray=new T.Raycaster();
const mat=(c)=>new T.MeshStandardMaterial({color:c,roughness:1,flatShading:true});
let isle;
const sea=new T.Mesh(new T.PlaneGeometry(200,200),mat(0x417f81));sea.rotation.x=-Math.PI/2;sea.position.y=-.7;scene.add(sea);
scene.add(new T.HemisphereLight(0xfff4d2,0x6d8076,2.45));const sun=new T.DirectionalLight(0xffdf99,2.1);sun.position.set(-5,10,4);scene.add(sun);
const ring=new T.Mesh(new T.RingGeometry(.68,.74,38),new T.MeshBasicMaterial({color:0xffd877,side:T.DoubleSide,transparent:true,opacity:.88}));ring.rotation.x=-Math.PI/2;ring.position.copy(e);ring.position.y=.025;scene.add(ring);ring.visible=false;
const mixer=new Map();
const combatRange=()=>weapon(state).reach;
function mount(g,maxHeight,x,y,z,anim=false){
  const model=anim?g.scene:g.scene.clone(true);model.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(model);const center=b.getCenter(new T.Vector3());
  const box=new T.Group();box.add(model);model.position.sub(new T.Vector3(center.x,b.min.y,center.z));
  box.scale.setScalar(maxHeight/(b.max.y-b.min.y));box.position.set(x,y,z);scene.add(box);
  if(anim&&g.animations.length){model.traverse(part=>{if(part.isSkinnedMesh)part.frustumCulled=false;});const m=new T.AnimationMixer(model);mixer.set(box,{m,clips:g.animations,active:null});}
  return box;
}
function animate(obj,name,once=false){
 const a=mixer.get(obj);if(!a)return 0;
 const clip=a.clips.find(c=>c.name===name);if(!clip)throw new Error('Missing required animation: '+name);
 if(!once&&a.active?.getClip()===clip)return clip.duration;
 const old=a.active;const next=a.m.clipAction(clip);
 next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1);
 next.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);
 next.clampWhenFinished=once;
 if(old&&old!==next)old.fadeOut(.085);
 a.active=next.fadeIn(.085).play();
 return clip.duration;
}
function syncLook(){
 if(!loadOK)return;
 const t=state.town,prev=hero;
 if(activeForm!==t.form){
  activeForm=t.form;kitStamp='';hero=forms.get(activeForm);
  if(prev&&prev!==hero){hero.rotation.copy(prev.rotation);hero.position.copy(prev.position);}
  for(const [id,h] of forms)h.visible=id===activeForm;
  animate(hero,'Idle');
 }
 const stamp=activeForm+'|'+t.equipped+'|'+t.coat;if(stamp===kitStamp)return;kitStamp=stamp;
 const slot=hero.userData.slot, overlay=hero.userData.overlay;
 hero.traverse(o=>{if(o.userData.stockGear)o.visible=false;if(o.userData.baseColors)o.material.forEach((m,i)=>{m.color.copy(o.userData.baseColors[i]);if(t.coat)m.color.multiply(new T.Color(.67,.88,1.0));});});
 slot.clear();overlay.clear();
 const key={sword:'harbor-sword',bow:'trail-bow',rod:'wick-rod',throw:'tern-knife',claw:'tern-knife'}[t.equipped];
 const existing=activeForm==='ranger'&&t.equipped==='bow'?hero.getObjectByName('Ranger_Bow'):null;
 if(existing)existing.visible=true;else{
  const made=assets[key].scene.clone(true);const b=new T.Box3().setFromObject(made);const size=b.getSize(new T.Vector3());const ref=Math.max(size.x,size.y,size.z);
  const target={sword:.83,bow:.80,rod:1.04,throw:.33,claw:.30}[t.equipped];const unit=target/(Math.max(.001,ref)*hero.scale.x);made.scale.multiplyScalar(unit);
  made.position.sub(b.getCenter(new T.Vector3()).multiplyScalar(unit));const held=new T.Group();held.add(made);held.rotation.z=t.equipped==='bow'?0:-.55;held.position.y=.1/hero.scale.x;slot.add(held);
  if(t.equipped==='claw'){const steel=mat(0x7a9ba3);for(let j=-1;j<2;j++){const tine=new T.Mesh(new T.BoxGeometry(.035/hero.scale.x,.17/hero.scale.x,.024/hero.scale.x),steel);tine.position.set(j*.055/hero.scale.x,.25/hero.scale.x,0);slot.add(tine);}}
 }
 if(t.coat){
   const cloth=new T.Mesh(new T.BoxGeometry(.48,.56,.055),mat(0x355d70));cloth.position.set(0,.96,-.17);overlay.add(cloth);
   for(const dir of [-1,1]){const a=new T.Mesh(new T.BoxGeometry(.22,.10,.29),mat(0x65838b));a.position.set(dir*.29,1.20,0);overlay.add(a);}
 }
}
function save(){try{localStorage.setItem(key,JSON.stringify({kills:state.kills,socketed:state.socketed,town:state.town}));}catch{say('Could not save progress.');}}
function zoneView(){
 const z=town();isle.visible=!z;placeTown.visible=z;for(const b of signs.values())b.hidden=!z;
 $('zoneName').textContent=z?'Larkhaven':'Ternwake Trail';$('travel').textContent=z?'Trail Gate':'Larkhaven Gate';
}
const paint=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
async function travel(){
 if(!loadOK||!state.hp||state.locked||traveling)return;
 traveling=true;const next=!town();
 $('arrivalTitle').textContent=next?'Larkhaven':'Ternwake Trail';$('loadingZone').hidden=false;
 try{
  await paint();
  state.town={...state.town,zone:next?'town':'isle'};
  const spawn=next?TOWN_SPAWN:FIELD_SPAWN;p.set(spawn[0],0,spawn[1]);
  dest=null;route=[];desiredStation=null;clearJoy();keys.clear();fieldTouches.clear();pinch=0;
  zoneView();drawHUD();save();
  if(renderer.compileAsync)await renderer.compileAsync(next?placeTown:isle,cam,scene);
  await paint();say(next?'Welcome to Larkhaven.':'Follow the trail inland to Bellroot Hollow.');
 }catch(err){console.error(err);say('The area could not fully prepare.');}
 finally{gateCooldown=performance.now()+900;traveling=false;$('loadingZone').hidden=true;}
}
function connect(){
 if(state.locked||traveling)return;
 const [x,z]=town()?TOWN_GATE:FIELD_GATE;
 if(distance(p,x,z)<1.25){travel();return;}
 walkTo(x,z);desiredStation='gate';say(town()?'Heading to Trail Gate.':'Heading toward Larkhaven.');
}
function walkTo(x,z){
 route=pathBetween(location(),p.x,p.z,x,z).map(([a,b])=>new T.Vector3(a,0,b));
 dest=route.shift()??null;
}
const ui=townUI({get:()=>state,draw:drawHUD,onModal:()=>{keys.clear();dest=null;clearJoy();},act:(a,id)=>{const x=townAction(state,a,id);state=x.state;save();syncLook();say(x.message);return x;}});
$('travel').onclick=connect;
function say(msg){note=msg;$('status').textContent=msg;}
function drawHUD(){
 $('life').value=state.hp;$('hp').textContent=state.hp+' / '+MAX_HP;
 $('equippedName').textContent=weapon(state).name; $('skill').textContent=weapon(state).skill; $('travel').disabled=!loadOK||!state.hp||state.locked;
 $('attack').textContent=power(state)+' damage per basic hit';
 $('socket').textContent=state.socketed?'Amber Crysta equipped':'Empty';
 $('bag').textContent=state.shards?'Satchel: 1 Amber Crysta · +3 attack':'Satchel: no loose Crystas';
 $('socketIt').disabled=!loadOK||!state.shards||state.locked||state.socketed;
 $('lock').hidden=town();$('lock').disabled=!loadOK||!state.hp;
 $('skills').hidden=town();$('skills').disabled=!loadOK||!state.hp;
 $('recover').hidden=!!state.hp;
 $('target').hidden=town()||!loadOK||!activeEncounter||!state.enemy||!state.hp;
 $('target').textContent=creature(state).name+' · '+state.enemy+' / '+creature(state).hp;
 $('objective').textContent=town()?'Visit the warden, outfitter, or provisioner.':state.socketed?(state.kills>1?'Bellroot Hollow lies beyond the fork in the trail.':'The Crysta strengthens your next fight.'):(state.shards?'Open Gear and socket the Amber Crysta.':'Find cave bats along the trail. The first drops an Amber Crysta.');if($('equipment').open)ui.updateGear();
}
function go(action,t=performance.now()){
 const prev=state;if(!activeEncounter&&!['socket','recover'].includes(action))return;state=step(state,t,action,p.distanceTo(e)<combatRange());
 if(activeEncounter&&action!=='recover'){activeEncounter.hp=state.enemy;activeEncounter.respawn=state.respawn;}
 if(state.event==='hit'||state.event==='skill'||state.event==='win'){
  $('damage').textContent='−'+(prev.enemy-state.enemy);damageUntil=t+540;bowDrawn=false;
  const preferred={bow:'Bow_Shoot',sword:'Sword_Attack',rod:'Spell1',throw:'Bow_Shoot',claw:'Attack'}[state.town.equipped];
  const clips=mixer.get(hero).clips;
  const attack=[preferred,'Punch','Attack','Dagger_Attack','Staff_Attack','Bow_Shoot'].find(k=>clips.some(c=>c.name===k));
  if(attack)rangerBusyUntil=t+Math.min(weapon(state).tempo*.72,animate(hero,attack,true)*1000);

  if(state.event==='win'){
    batAttackAt=Infinity;
    activeEncounter.fade=t+Math.min(1050,animate(foe,activeEncounter.type==='bat'?'Bat_Death':'Slime_Death',true)*1000);
  }else{
    if(activeEncounter.type==='bat')animate(foe,'Bat_Hit',true);
    batAttackAt=prev.hp>state.hp?t+195:Infinity;
  }
 }
 if(state.event==='win'){dest=null;route=[];say(activeEncounter.type==='slime'?'Tide Slime defeated. Gold collected.':state.socketed?'Cave Bat defeated.':'Cave Bat defeated. An Amber Crysta is ready in Gear.');save();}
 if(state.event==='fall'){dest=null;say('You fell. Return to camp to recover.');}
 if(state.event==='recover'){activeEncounter=null;foe=null;state.town.zone='town';p.set(NEW_SPAWN[0],0,NEW_SPAWN[1]);zoneView();save();dest=null;route=[];say('Recovered at the Larkhaven dock.');}
 if(state.event==='socketed')say('Amber Crysta equipped. Attack increased by 3.');
 if(state.event==='respawn'){batAttackAt=Infinity;animate(foe,activeEncounter.type==='bat'?'Bat_Flying':'Slime_Idle');}
 if(prev.kills!==state.kills||prev.socketed!==state.socketed){
   save();
 }
 if(prev.hp!==state.hp||prev.enemy!==state.enemy||prev.locked!==state.locked||prev.socketed!==state.socketed||action==='recover')drawHUD();
}
function target(candidate){
 if(town()||!loadOK||!state.hp||state.locked||traveling)return;
 const n=candidate?.model?candidate:encounters.filter(x=>x.hp>0).sort((a,b)=>distance(p,a.x,a.z)-distance(p,b.x,b.z))[0];
 if(!n?.hp)return;
 activeEncounter=n;foe=n.model;e.set(n.x,0,n.z);ring.position.copy(e);ring.position.y=.03;
 state={...state,enemy:n.hp,respawn:0,foeKind:n.type,foeIndex:n.index};
 combatRoute=pathBetween('isle',p.x,p.z,n.x,n.z).map(([x,z])=>new T.Vector3(x,0,z));
 if(!combatRoute.length){say('No clear path. Move closer first.');return;}
 dest=null;route=[];desiredStation=null;batAttackAt=Infinity;go('lock');drawHUD();say('Approaching '+FOES[n.type].name+'.');
}
$('lock').onclick=()=>target();$('target').onclick=()=>target(activeEncounter);
$('gear').onclick=()=>{drawHUD();ui.updateGear();$('gearNote').textContent='';$('equipment').showModal();};
$('socketIt').onclick=()=>go('socket');
$('recover').onclick=()=>go('recover');
$('skills').onclick=()=>{$('radial').hidden=!$('radial').hidden;};
$('skill').onclick=()=>{go('skill');$('radial').hidden=true;};
function resize(){
 const a=innerWidth/innerHeight,h=innerWidth<600?16:15;
 cam.left=-h*a/2;cam.right=h*a/2;cam.top=h/2;cam.bottom=-h/2;cam.near=.1;cam.far=95;cam.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
}
function pin(el,point){const q=point.clone().project(cam);el.style.left=((q.x+1)*innerWidth/2)+'px';el.style.top=((1-q.y)*innerHeight/2)+'px';}
let renderer;
async function boot(){
 renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));
 $('stage').append(renderer.domElement);resize();addEventListener('resize',resize);
 const l=new GLTFLoader(), names=[...FORMS,'cave-bat','tide-slime','oak','pine','rock','palm','grass','harbor-sword','trail-bow','wick-rod','tern-knife'];
 const g=Object.fromEntries(await Promise.all(names.map(async n=>[n,await l.loadAsync('./assets/'+n+'.glb')])));
 assets=g;
 for(const id of FORMS){
  const h=mount(g[id],1.58,0,0,0,true);forms.set(id,h);h.visible=false;
  const bone=['Weapon.R','WeaponR','Hand.R','Fist.R','hand.R','RightHand'].map(k=>h.getObjectByName(k)).find(Boolean);
  h.userData.slot=new T.Group();(bone??h).add(h.userData.slot);if(!bone)h.userData.slot.position.set(.23/h.scale.x,.82/h.scale.x,.15/h.scale.x);
  h.userData.overlay=new T.Group();h.userData.overlay.scale.setScalar(1/h.scale.x);h.add(h.userData.overlay);
  h.traverse(o=>{if(!o.isMesh)return;if(/ranger_bow|warrior_sword|rogue_dagger|wizard_staff|cleric_staff/i.test(o.name))o.userData.stockGear=true;
    const arr=Array.isArray(o.material)?o.material:[o.material];o.userData.baseColors=arr.map(m=>m.color.clone());o.material=arr.map(m=>m.clone());if(!o.geometry.groups.length)o.geometry.addGroup(0,o.geometry.index?.count??o.geometry.attributes.position.count,0);
  });
 }
 isle=buildTrail(scene,g,mount);
 placeTown=buildTown(scene,g,mount);
 await Promise.all(CAMPS.map(async (c,index)=>{
  const name=c.type==='bat'?'cave-bat':'tide-slime';
  const clone=index===0?g[name]:await l.loadAsync('./assets/'+name+'.glb');
  const model=mount(clone,c.type==='bat'?1.24:.72,c.x,0,c.z,true);isle.add(model);
  const label=document.createElement('button');label.type='button';label.textContent=FOES[c.type].name;label.hidden=true;$('creatureSigns').append(label);
  const n={...c,index,model,label,hp:FOES[c.type].hp,respawn:0,fade:0};label.onclick=()=>target(n);encounters[index]=n;
  animate(model,c.type==='bat'?'Bat_Flying':'Slime_Idle');
 }));
 for(const [id,at] of Object.entries(STATIONS)){
  const sign=document.createElement('button');sign.type='button';sign.textContent=at.label;sign.hidden=true;
  sign.onclick=()=>{if(!town()||modal()||traveling)return;walkTo(at.x,at.z);desiredStation=id;};$('townSigns').append(sign);signs.set(id,sign);
 }
 for(const [id,k] of [['cleric','warden'],['warrior','outfitter'],['monk','provisions']]){
  const at=STATIONS[k], clone=await l.loadAsync('./assets/'+id+'.glb'),npc=mount(clone,1.6,at.x,0,at.z-.36,true);placeTown.add(npc);animate(npc,'Idle');npc.rotation.y=.15;
 }
 const surface=renderer.domElement;
 const gap=()=>{const [a,b]=[...fieldTouches.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
 surface.addEventListener('pointerdown',ev=>{
  if(!state.hp||traveling||modal()||ev.button!==0)return;
  fieldTouches.set(ev.pointerId,{x:ev.clientX,y:ev.clientY,startX:ev.clientX,startY:ev.clientY,noTap:false});surface.setPointerCapture(ev.pointerId);
  if(fieldTouches.size>=2){for(const v of fieldTouches.values())v.noTap=true;pinch=gap();}
 });
 surface.addEventListener('pointermove',ev=>{
  const v=fieldTouches.get(ev.pointerId);if(!v)return;
  v.x=ev.clientX;v.y=ev.clientY;if(Math.hypot(v.x-v.startX,v.y-v.startY)>8)v.noTap=true;
  if(fieldTouches.size>=2){const g=gap();camera=zoomBy(camera,pinchRatio(pinch,g));pinch=g;}
 });
 const endField=(ev,tap)=>{
  const v=fieldTouches.get(ev.pointerId);if(!v)return;
  fieldTouches.delete(ev.pointerId);pinch=gap();
  if(!tap||v.noTap||traveling||modal()||!state.hp)return;
  const n=new T.Vector2(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2);ray.setFromCamera(n,cam);
  if(!town()){const hits=encounters.filter(n=>n.hp).map(n=>[n,ray.intersectObject(n.model,true)[0]]).filter(x=>x[1]).sort((a,b)=>a[1].distance-b[1].distance);if(hits.length){target(hits[0][0]);return;}}
  const q=ray.ray.intersectPlane(plane,new T.Vector3());if(q){if(!town())go('disengage');desiredStation=null;walkTo(q.x,q.z);}

 };
 surface.addEventListener('pointerup',ev=>endField(ev,true));
 for(const kind of ['pointercancel','lostpointercapture'])surface.addEventListener(kind,ev=>endField(ev,false));
 surface.addEventListener('wheel',ev=>{ev.preventDefault();camera=zoomBy(camera,Math.exp(-ev.deltaY*.0015));},{passive:false});
 addEventListener('keydown',ev=>{if(['w','a','s','d','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key)&&!modal()){ev.preventDefault();keys.add(ev.key.toLowerCase());}});
 addEventListener('keyup',ev=>keys.delete(ev.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();dest=null;clearJoy();fieldTouches.clear();pinch=0;mapId=null;mapLast=null;});
 loadOK=true;$('loadingZone').hidden=true;syncLook();if(town())p.set(NEW_SPAWN[0],0,NEW_SPAWN[1]);else p.set(FIELD_SPAWN[0],0,FIELD_SPAWN[1]);zoneView();say(town()?'Welcome to Larkhaven.':'Explore Ternwake Isle.');drawHUD();if(!state.town.picked&&!old?.kills)ui.openForms();let last=performance.now();
 function frame(t){
  const dt=Math.max(0,Math.min(.05,(t-last)/1000));last=t;
  let moving=false;
  if(!document.hidden&&!modal()&&!traveling){
   const manual=new T.Vector3(Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),0,Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup')));
   manual.x+=joy[0];manual.z+=joy[1];manual.clampLength(0,1);
   if(state.hp&&manual.lengthSq()){dest=null;route=[];desiredStation=null;if(state.locked)go('disengage',t);manual.applyAxisAngle(new T.Vector3(0,1,0),camera.yaw);const old=p.clone();p.addScaledVector(manual,4.3*dt);slide(location(),p,old);hero.rotation.y=Math.atan2(manual.x,manual.z);moving=true;}
   const chasing=!town()&&state.locked&&state.enemy>0;
   const goal=state.hp?(chasing?(combatRoute[0]??e):dest):null;
   if(goal){
    const d=goal.clone().sub(p),len=d.length(),stop=chasing?(combatRoute.length>1 ? .07:combatRange()-.23):route.length ? .055:desiredStation?1.05:.075;
    if(len>stop+.035){const old=p.clone();p.addScaledVector(d.normalize(),Math.min(4.3*dt,len-stop));slide(location(),p,old);hero.rotation.y=Math.atan2(d.x,d.z);moving=true;}
    else if(chasing&&combatRoute.length>1)combatRoute.shift();
    else if(!chasing){dest=route.shift()??null;if(!dest&&desiredStation){const id=desiredStation;desiredStation=null;if(id==='gate')travel();else ui.openStation(id);}}
   }
   if(!town()&&(!chasing||combatRoute.length<=1))go('tick',t);
   const [gx,gz]=town()?TOWN_GATE:FIELD_GATE;if(!state.locked&&t>=gateCooldown&&distance(p,gx,gz)<=1.12)travel();
  }
  hero.position.copy(p);
  if(state.locked)hero.rotation.y=Math.atan2(e.x-p.x,e.z-p.z);
  if(!state.hp){if(mixer.get(hero).active?.getClip().name!=='Death')animate(hero,'Death',true);}
  else if(t>=rangerBusyUntil){
   if(moving){bowDrawn=false;animate(hero,'Walk');}
   else if(state.locked&&p.distanceTo(e)<combatRange()){if(!bowDrawn&&state.town.equipped==='bow'&&mixer.get(hero).clips.some(c=>c.name==='Bow_Draw')){animate(hero,'Bow_Draw',true);bowDrawn=true;}}
   else {bowDrawn=false;animate(hero,'Idle');}
  }
  if(foe&&activeEncounter?.hp&&t>=batAttackAt){batAttackAt=Infinity;animate(foe,activeEncounter.type==='bat'?'Bat_Attack':'Slime_Attack',true);}
  for(const n of encounters){
   if(n!==activeEncounter&&n.respawn&&t>=n.respawn){n.hp=FOES[n.type].hp;n.respawn=0;n.fade=0;animate(n.model,n.type==='bat'?'Bat_Flying':'Slime_Idle');}
   const obj=n.model,mix=mixer.get(obj);
   if(n.hp&&mix.active&&!mix.active.isRunning()&&!(n===activeEncounter&&batAttackAt!==Infinity))animate(obj,n.type==='bat'?'Bat_Flying':'Slime_Idle');
   obj.visible=!town()&&(!!n.hp||t<n.fade);
   obj.position.y=n.hp&&n.type==='bat' ? .50+Math.sin(t/260+n.index)*.13:.015;
   if(n===activeEncounter&&state.locked)obj.rotation.y=Math.atan2(p.x-n.x,p.z-n.z);
   else obj.rotation.y=n.index*.68;
  }
  for(const [o,a] of mixer)if(o.visible&&o.parent?.visible)a.m.update(dt);
  ring.visible=!town()&&!!state.locked&&!!activeEncounter?.hp;
  const center=p.clone().lerp(e,town()?0:state.locked ? .2 : .08),h=19*Math.cos(camera.pitch);
  cam.position.copy(center).add(new T.Vector3(Math.sin(camera.yaw)*h,19*Math.sin(camera.pitch),Math.cos(camera.yaw)*h));
  cam.lookAt(center.x,.25,center.z);if(cam.zoom!==camera.zoom){cam.zoom=camera.zoom;cam.updateProjectionMatrix();}mapDraw();
  cam.updateMatrixWorld();
  for(const n of encounters){const show=!town()&&n.hp>0&&n!==activeEncounter&&distance(p,n.x,n.z)<7.5;n.label.hidden=!show;if(show)pin(n.label,new T.Vector3(n.x,n.type==='bat'?1.95:1.05,n.z));}
  if(town())for(const [id,sign] of signs){const at=STATIONS[id];pin(sign,new T.Vector3(at.x,2,at.z));sign.style.left=Math.min(innerWidth-53,Math.max(53,parseFloat(sign.style.left)))+'px';sign.style.top=Math.min(innerHeight-114,Math.max(122,parseFloat(sign.style.top)))+'px';}pin($('target'),e.clone().add(new T.Vector3(0,2,0)));
  $('damage').hidden=town()||t>damageUntil;if(!town()&&t<=damageUntil)pin($('damage'),e.clone().add(new T.Vector3(0,2.6+(540-damageUntil+t)/1000,0)));
  $('skill').disabled=!state.locked||!state.enemy||p.distanceTo(e)>=combatRange()||t<state.skillReady;
  renderer.render(scene,cam);requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
boot().catch(e=>{console.error(e);$('loadingZone').hidden=true;say('The 3D scene could not load. No replacement models were used.');});
