import {FORMS,STOCK,WEAPONS,progress} from './town.mjs';
import {STATIONS} from './town-scene.mjs';
export function townUI({get,act,draw,onModal}){
 const $=id=>document.getElementById(id);
 let station='warden';
 function button(text,click,{disabled=false}={}){
   const b=document.createElement('button');b.type='button';b.textContent=text;b.disabled=disabled;b.onclick=click;return b;
 }
 function label(text){const d=document.createElement('p');d.textContent=text;return d;}
 function updateShop(){
   const s=get(),t=s.town,pane=$('shopRows');pane.replaceChildren();$('merchantName').textContent=STATIONS[station].name;
   $('purse').textContent=t.gold+' gold · '+t.wings+' bat wings';
   if(station==='warden'){
     pane.append(label(t.quest==='new'?'Cave bats are cutting off our island trail. Clear two after signing on and I’ll pay you 30 gold and a tonic.':t.quest==='active'?'Clear the Trail · '+progress(s)+' / 2 cave bats':'Clear the Trail is complete.'));
     if(t.quest!=='done')pane.append(button(t.quest==='new'?'Accept Clear the Trail':'Claim warden reward',()=>run('quest'),{disabled:t.quest==='active'&&progress(s)<2}));
   }
   if(station==='outfitter'||station==='provisions'){
    for(const id of station==='outfitter'?['sword','rod','claw','throw','coat','charm']:['tonic']){
      const v=STOCK[id],row=document.createElement('section'),w=WEAPONS[id];
      row.append(label(v.name+' · '+v.role+(w?' · '+w.damage+' dmg'+(w.reach>=3?' · ranged':' · close'):'')+(id==='coat'?' · −2 damage taken':id==='charm'?' · +1 gold per kill':'')),button(t.owned.includes(id)?'Owned':'Buy · '+v.cost+' gold',()=>run('buy',id),{disabled:t.gold<v.cost||t.owned.includes(id)||(id==='tonic'&&t.tonic===99)}));pane.append(row);
    }
    if(station==='provisions')pane.append(button('Sell bat wings · 3 gold each',()=>run('sell'),{disabled:!t.wings}));
   }
   if(station==='rest')pane.append(label('Rest on the harbor bench to restore your health.'),button('Rest for free',()=>run('rest')));
 }
 function run(kind,id){const x=act(kind,id);$('shopNote').textContent=x.message;$('gearNote').textContent=x.message;$('formNote').textContent=x.message;updateShop();updateGear();updateForms();draw();}
 function updateGear(){
   const t=get().town,g=$('gearRows');g.replaceChildren();
   for(const id of t.owned){
    const item=STOCK[id],active=t.equipped===id||t[id]===true;
    g.append(button(item.name+(active?' · equipped':''),()=>run('equip',id),{disabled:(WEAPONS[id]&&active)||get().locked}));
   }
   $('supplies').textContent=t.gold+' gold · '+t.wings+' bat wings · '+t.tonic+' tonics';
   $('drink').disabled=!t.tonic||!get().hp||get().hp>=60;
 }
 function updateForms(){
  const t=get().town;$('forms').replaceChildren(...FORMS.map(id=>button(id[0].toUpperCase()+id.slice(1)+(id===t.form?' · selected':''),()=>run('form',id),{disabled:id===t.form&&t.picked})));
 }
 function openStation(id){station=id;onModal();$('shopNote').textContent='';updateShop();$('merchant').showModal();}
 function openForms(){onModal();updateForms();$('formNote').textContent='';$('creator').showModal();}
 $('pickForm').onclick=()=>{if($('equipment').open)$('equipment').close();openForms();};
 $('drink').onclick=()=>run('tonic');
 return {openStation,openForms,updateGear};
}
