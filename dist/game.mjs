import * as T from 'three';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {start,step,power,MAX_HP,FOE_HP} from './engine.mjs';
import {INIT,orbit,zoomBy,pinchRatio,stick} from './camera.mjs';
const $=id=>document.getElementById(id);
const key='orvia.explorer.1';
let old={};try{old=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
let state=start(old), note='', dest=null, hero, foe, damageUntil=0, batDeathUntil=0, batAttackAt=Infinity, rangerBusyUntil=0, bowDrawn=false, loadOK=false;
const p=new T.Vector3(-2,0,3), e=new T.Vector3(2,0,-1);
const keys=new Set(), fieldTouches=new Map();
let camera={...INIT}, pinch=0, joyId=null, mapId=null, mapLast=null, joy=[0,0];
const mapCtx=$('mapCanvas').getContext('2d');
function mapDraw(){
 const c=mapCtx; c.clearRect(0,0,200,200);
 c.fillStyle='#678456';c.beginPath();c.arc(100,100,85,0,2*Math.PI);c.fill();
 c.strokeStyle='#dccb8b';c.lineWidth=3;c.stroke();
 c.fillStyle='#fff3bd';c.font='bold 17px system-ui';c.textAlign='center';c.fillText('N',100,31);
 c.save();c.translate(100+p.x*7,100+p.z*7);c.rotate(-camera.yaw);
 c.fillStyle='#fff0bc';c.beginPath();c.moveTo(0,-11);c.lineTo(7,6);c.lineTo(0,3);c.lineTo(-7,6);c.closePath();c.fill();c.restore();
 if(state.enemy){c.fillStyle='#ff9a84';c.beginPath();c.arc(100+e.x*7,100+e.z*7,6,0,2*Math.PI);c.fill();}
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
const land=new T.Mesh(new T.CylinderGeometry(11.2,10.8,.75,38),mat(0x789563));land.position.y=-.42;scene.add(land);
const shore=new T.Mesh(new T.CylinderGeometry(11.7,11.1,.85,38),mat(0xc0b382));shore.position.y=-.63;scene.add(shore);
const sea=new T.Mesh(new T.PlaneGeometry(200,200),mat(0x417f81));sea.rotation.x=-Math.PI/2;sea.position.y=-.7;scene.add(sea);
scene.add(new T.HemisphereLight(0xfff4d2,0x6d8076,2.45));const sun=new T.DirectionalLight(0xffdf99,2.1);sun.position.set(-5,10,4);scene.add(sun);
const pathMat=mat(0xb3a47a);
for(let i=0;i<12;i++){const q=new T.Mesh(new T.CircleGeometry(.95,16),pathMat);q.rotation.x=-Math.PI/2;q.position.set(-3+i*.43,-.023,4.4-i*.47);scene.add(q);}
const ring=new T.Mesh(new T.RingGeometry(.68,.74,38),new T.MeshBasicMaterial({color:0xffd877,side:T.DoubleSide,transparent:true,opacity:.88}));ring.rotation.x=-Math.PI/2;ring.position.copy(e);ring.position.y=.025;scene.add(ring);ring.visible=false;
const mixer=new Map(), SHOT_RANGE=3.25;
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
function say(msg){note=msg;$('status').textContent=msg;}
function drawHUD(){
 $('life').value=state.hp;$('hp').textContent=state.hp+' / '+MAX_HP;
 $('attack').textContent=power(state)+' damage per basic hit';
 $('socket').textContent=state.socketed?'Amber Crysta equipped':'Empty';
 $('bag').textContent=state.shards?'Satchel: 1 Amber Crysta · +3 attack':'Satchel: no loose Crystas';
 $('socketIt').disabled=!loadOK||!state.shards||state.locked||state.socketed;
 $('lock').disabled=!loadOK||!state.enemy||!state.hp;
 $('skills').disabled=!loadOK||!state.hp;
 $('recover').hidden=!!state.hp;
 $('target').hidden=!loadOK||!state.enemy||!state.hp;
 $('target').textContent='Cave Bat · '+state.enemy+' / '+FOE_HP;
 $('objective').textContent=state.socketed?(state.kills>1?'Explorer trial complete. Keep hunting or explore the isle.':'Fight again to feel your +3 attack.'):(state.shards?'Open Gear and socket the Amber Crysta.':'Tap Cave Bat to approach and auto-attack.');
}
function go(action,t=performance.now()){
 const prev=state;state=step(state,t,action,p.distanceTo(e)<SHOT_RANGE);
 if(state.event==='hit'||state.event==='skill'||state.event==='win'){
  $('damage').textContent='−'+(prev.enemy-state.enemy);damageUntil=t+540;bowDrawn=false;
  rangerBusyUntil=t+Math.min(475,animate(hero,'Bow_Shoot',true)*1000);
  if(state.event==='win'){
    batAttackAt=Infinity;
    batDeathUntil=t+Math.min(1050,animate(foe,'Bat_Death',true)*1000);
  }else{
    animate(foe,'Bat_Hit',true);
    batAttackAt=prev.hp>state.hp?t+195:Infinity;
  }
 }
 if(state.event==='win'){dest=null;say(state.socketed?'Cave Bat defeated.':'Cave Bat defeated. Amber Crysta added to your satchel.');}
 if(state.event==='fall'){dest=null;say('You fell. Return to camp to recover.');}
 if(state.event==='recover'){p.set(-2,0,3);dest=null;say('Recovered at camp.');}
 if(state.event==='socketed')say('Amber Crysta equipped. Attack increased from 6 to 9.');
 if(state.event==='respawn'){batAttackAt=Infinity;animate(foe,'Bat_Flying');if(!state.locked)say('The cave bat has returned.');}
 if(prev.kills!==state.kills||prev.socketed!==state.socketed){
   try{localStorage.setItem(key,JSON.stringify({kills:state.kills,socketed:state.socketed}));}catch{say('This browser could not save your progress.');}
 }
 if(prev.hp!==state.hp||prev.enemy!==state.enemy||prev.locked!==state.locked||prev.socketed!==state.socketed||action==='recover')drawHUD();
}
function target(){if(!loadOK||!state.hp||!state.enemy||state.locked)return;if($('equipment').open)$('equipment').close();dest=null;go('lock'); if(state.locked)say('Locked on. Moving into bow range.');}
$('lock').onclick=target;$('target').onclick=target;
$('gear').onclick=()=>{drawHUD();$('equipment').showModal();};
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
 const l=new GLTFLoader(), names=['ranger','cave-bat','oak','pine','rock','palm','grass'];
 const g=Object.fromEntries(await Promise.all(names.map(async n=>[n,await l.loadAsync('./assets/'+n+'.glb')])));
 hero=mount(g.ranger,1.58,0,0,0,true);foe=mount(g['cave-bat'],1.24,e.x,0,e.z,true);animate(hero,'Idle');animate(foe,'Bat_Flying');
 for(let i=0;i<34;i++){
   const n=['oak','pine','rock','palm','grass'][i%5],a=i*2.399963,r=6.5+((i*37)%45)/10;
   const ob=mount(g[n],{oak:3.1,pine:3.6,rock:.65,palm:3.2,grass:.35}[n]*(.75+(i%5)*.1),r*Math.cos(a),0,r*Math.sin(a));ob.rotation.y=a;
 }
 for(const [x,z] of [[-3.8,2.5],[-4,5],[1,-3.2],[4,2],[4,-2.5],[-.9,-2.3]]){
   mount(g.grass,.28,x,0,z);mount(g.rock,.32,x+.4,0,z+.27);
 }
 const surface=renderer.domElement;
 const gap=()=>{const [a,b]=[...fieldTouches.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
 surface.addEventListener('pointerdown',ev=>{
  if(!state.hp||$('equipment').open||ev.button!==0)return;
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
  if(!tap||v.noTap||$('equipment').open||!state.hp)return;
  const n=new T.Vector2(ev.clientX/innerWidth*2-1,1-ev.clientY/innerHeight*2);ray.setFromCamera(n,cam);
  if(state.enemy&&ray.intersectObject(foe,true).length){target();return;}
  const q=ray.ray.intersectPlane(plane,new T.Vector3());if(q){go('disengage');dest=q.clampLength(0,10.3);}
 };
 surface.addEventListener('pointerup',ev=>endField(ev,true));
 for(const kind of ['pointercancel','lostpointercapture'])surface.addEventListener(kind,ev=>endField(ev,false));
 surface.addEventListener('wheel',ev=>{ev.preventDefault();camera=zoomBy(camera,Math.exp(-ev.deltaY*.0015));},{passive:false});
 addEventListener('keydown',ev=>{if(['w','a','s','d','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key)&&!$('equipment').open){ev.preventDefault();keys.add(ev.key.toLowerCase());}});
 addEventListener('keyup',ev=>keys.delete(ev.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();dest=null;clearJoy();fieldTouches.clear();pinch=0;mapId=null;mapLast=null;});
 loadOK=true;say('Explore Ternwake Isle.');drawHUD();let last=performance.now();
 function frame(t){
  const dt=Math.max(0,Math.min(.05,(t-last)/1000));last=t;
  let moving=false;
  if(!document.hidden&&!$('equipment').open){
   const manual=new T.Vector3(Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft')),0,Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup')));
   manual.x+=joy[0];manual.z+=joy[1];manual.clampLength(0,1);
   if(state.hp&&manual.lengthSq()){dest=null;if(state.locked)go('disengage',t);manual.applyAxisAngle(new T.Vector3(0,1,0),camera.yaw);p.addScaledVector(manual,4.3*dt).clampLength(0,10.3);hero.rotation.y=Math.atan2(manual.x,manual.z);moving=true;}
   const chasing=state.locked&&state.enemy>0;
   const goal=state.hp?(chasing?e:dest):null;
   if(goal){
    const d=goal.clone().sub(p),len=d.length(),stop=chasing?2.95:.075;
    if(len>stop){p.addScaledVector(d.normalize(),Math.min(4.3*dt,len-stop)).clampLength(0,10.3);hero.rotation.y=Math.atan2(d.x,d.z);moving=true;}
    else if(!chasing)dest=null;
   }
   go('tick',t);
  }
  hero.position.copy(p);
  if(state.locked)hero.rotation.y=Math.atan2(e.x-p.x,e.z-p.z);
  if(!state.hp){if(mixer.get(hero).active?.getClip().name!=='Death')animate(hero,'Death',true);}
  else if(t>=rangerBusyUntil){
   if(moving){bowDrawn=false;animate(hero,'Walk');}
   else if(state.locked&&p.distanceTo(e)<SHOT_RANGE){if(!bowDrawn){animate(hero,'Bow_Draw',true);bowDrawn=true;}}
   else {bowDrawn=false;animate(hero,'Idle');}
  }
  if(state.enemy&&t>=batAttackAt){batAttackAt=Infinity;animate(foe,'Bat_Attack',true);}
  const batMix=mixer.get(foe);
  if(state.enemy&&batAttackAt===Infinity&&batMix.active&&!batMix.active.isRunning())animate(foe,'Bat_Flying');
  for(const a of mixer.values())a.m.update(dt);
  foe.visible=!!state.enemy||t<batDeathUntil;
  foe.position.y=state.enemy ? .50+Math.sin(t/260)*.10:.12;
  foe.rotation.y=Math.atan2(p.x-e.x,p.z-e.z);
  ring.visible=!!state.locked&&!!state.enemy;
  const center=p.clone().lerp(e,state.locked ? .2 : .08),h=19*Math.cos(camera.pitch);
  cam.position.copy(center).add(new T.Vector3(Math.sin(camera.yaw)*h,19*Math.sin(camera.pitch),Math.cos(camera.yaw)*h));
  cam.lookAt(center.x,.25,center.z);if(cam.zoom!==camera.zoom){cam.zoom=camera.zoom;cam.updateProjectionMatrix();}mapDraw();
  cam.updateMatrixWorld();pin($('target'),e.clone().add(new T.Vector3(0,2,0)));
  $('damage').hidden=t>damageUntil;if(t<=damageUntil)pin($('damage'),e.clone().add(new T.Vector3(0,2.6+(540-damageUntil+t)/1000,0)));
  $('skill').disabled=!state.locked||!state.enemy||p.distanceTo(e)>=SHOT_RANGE||t<state.skillReady;
  renderer.render(scene,cam);requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
boot().catch(e=>{console.error(e);say('The 3D scene could not load. No replacement models were used.');});
