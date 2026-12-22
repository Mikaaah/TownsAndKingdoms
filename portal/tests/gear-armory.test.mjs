import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,byItem,cleanBuild,cleanPiece,decodePlan,demo,encodePlan,loadoutStats,piece,setExample,armoryState} from '../src/scripts/gear-builder.mjs';
import {changeRarity,keystones,sets,spellPayment,priority} from '../src/scripts/gear-armory.mjs';
import {buildPairs} from '../src/scripts/gear-synergies.mjs';
import {evaluateAttribute} from '../src/scripts/gear-attributes.mjs';
import {eligibleMatches} from '../src/scripts/gear-armory-view.js';
import {eligibility} from '../src/scripts/armory-eligibility.mjs';

const sword='minecraft:netherite_sword';
const withArmory=(id,armory,rarity='mythic')=>cleanPiece({...piece(id,7,rarity),armory});
const gear=items=>({...blank(),gear:items});
const stat=(b,id)=>loadoutStats(b).totals.find(s=>s.id.endsWith(id));
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected);

test('incoming traits require known IDs, a supported item and the correct rarity',()=>{
  const a={set:'frost',corruption:'bloodthirsty',awakening:'ascended',keystone:'second_wind'};
  for(const id of ['minecraft:elytra','minecraft:shield','relics:chorus_staff','artifacts:crystal_heart'])
    assert.equal(withArmory(id,a).armory,undefined,id);
  for(const rarity of ['plain','common','uncommon'])assert.equal(withArmory(sword,a,rarity).armory,undefined);
  assert.deepEqual(withArmory(sword,a,'rare').armory,{set:a.set,corruption:a.corruption});
  assert.equal(withArmory(sword,a,'legendary').armory.keystone,undefined);
  assert.deepEqual(withArmory(sword,a).armory,a);
  assert.equal(withArmory('minecraft:netherite_boots',a).armory.awakening,undefined);
  assert.equal(withArmory('aether:cloud_staff',a).armory.set,'frost');
  assert.equal(withArmory(sword,{set:'toString',corruption:'__proto__',keystone:'<img>',awakening:['ascended']}).armory,undefined);
});

test('sets use cumulative breakpoints and never pool different sets together',()=>{
  const b=setExample('frost');
  assert.equal(armoryState(b).sets[0].slots.length,6);
  assert.equal(stat(b,'generic.armor').flat,24);
  for(const key of ['helmet','chestplate','boots','leggings'])b.gear[key].armory={set:'storm'};
  close(stat(b,'movement_speed').value,0.11);
  close(stat(b,'arrow_damage').value,115);
  assert.equal(stat(b,'generic.armor').flat,24);
  b.gear.offhand.armory={set:'ashen'};
  assert.equal(stat(b,'generic.armor').flat,20);
  assert.equal(stat(b,'fire_damage'),undefined);
  assert.equal(eligibleMatches(b,'storm').length,2);
  assert.deepEqual(eligibleMatches(demo(),'frost').map(p=>p.id),['minecraft:netherite_leggings','minecraft:netherite_boots']);
});

test('duplicate corruptions apply once, and different armor multipliers compound after flat armor',()=>{
  const b=setExample('frost');
  b.gear.boots.armory.corruption='glass_cannon';
  b.gear.helmet.armory.corruption='glass_cannon';
  assert.equal(armoryState(b).curses.length,2);
  close(stat(b,'generic.armor').value,(20+4)*0.6*0.75);
  const atk=stat(b,'generic.attack_damage');
  close(atk.value,(1+atk.flat)*1.6);
  const speed=stat(b,'generic.attack_speed');
  close(speed.value,(4+speed.flat)*1.4);
  b.gear.leggings.armory.corruption='bloodthirsty';
  assert.equal(stat(b,'life_steal').value,25);
  assert.equal(stat(b,'max_health').value,14);
  assert.deepEqual(buildPairs(b).filter(p=>p.missing).map(p=>p.missing),['health','lightning']);
  b.gear.offhand.affixes=[['rolls/resolve/heart',55]];
  assert.equal(buildPairs(cleanBuild(b)).find(p=>p.id==='blood-ward').missing,null);
});

test('awakening path follows the weapon and only adds its passive in the main hand',()=>{
  for(const [id,path,attr,base,extra] of [
    [sword,'eclipse','crit_damage',150,15],
    ['minecraft:bow','gale','arrow_velocity',100,15],
    ['minecraft:diamond_axe','titan','entity_interaction_range',3,0.5]
  ]){
    assert.equal(eligibility(byItem.get(id)).path,path);
    for(const awakening of ['dormant','stirring','awakened','ascended']){
      const p=withArmory(id,{awakening});
      const b=gear({mainhand:p});
      close(stat(b,attr)?.value??base,base+(awakening==='dormant'?0:extra));
    }
  }
  const offhand=withArmory(sword,{awakening:'ascended',set:'storm',corruption:'bloodthirsty'});
  offhand.affixes=[['melee/attribute/violent',100]];
  const b=gear({offhand});
  assert.equal(stat(b,'crit_damage').value,150);
  assert.equal(stat(b,'generic.attack_damage').value,1);
  assert.equal(stat(b,'life_steal').value,25);
  assert.equal(armoryState(b).sets[0].slots.length,1);
});

test('keystones use deterministic priority, with dormancy on reforge and recovery on return to Mythic',()=>{
  const b=setExample('ashen');
  for(const [i,key] of priority.entries()){
    const p=b.gear[key];
    changeRarity(p,'mythic');
    p.armory.keystone=Object.keys(keystones)[i];
  }
  for(const key of priority){
    assert.equal(armoryState(b).activeKey.slot,key);
    changeRarity(b.gear[key],'common');
  }
  const lower=cleanBuild(b),state=armoryState(lower);
  assert.equal(state.activeKey,undefined);
  assert.equal(state.sets[0].slots.length,6);
  assert.equal(state.awakenings.length,1);
  assert.equal(state.curses.length,1);
  assert.ok(state.keys.every(k=>k.dormant));
  changeRarity(lower.gear.helmet,'mythic');
  assert.equal(armoryState(cleanBuild(lower)).activeKey.slot,'helmet');
});

test('spell cost rounds up once before Blood Pact checks the remaining health',()=>{
  const b=gear({mainhand:withArmory(sword,{keystone:'blood_pact',corruption:'overcharged'})});
  const state=armoryState(b);
  assert.equal(stat(b,'irons_spellbooks:spell_power').value,150);
  assert.deepEqual(spellPayment(state,11,6,2),{required:15,shortage:9,allowed:true,price:0.9});
  assert.equal(spellPayment(state,11,5,2).allowed,true);
  assert.equal(spellPayment(state,11,4,2).allowed,false);
  assert.equal(spellPayment({...state,activeKey:undefined},11,6,20).allowed,false);
});

test('cap is applied after flat, base and total adjustments',()=>{
  const s=evaluateAttribute({value:20,min:1,max:50},[
    {value:10,operation:'add_value'},{value:20,operation:'add_multiplied_base'},
    {value:30,operation:'add_multiplied_base'},{value:40,operation:'add_multiplied_total'}]);
  close(s.raw,63);
  assert.equal(s.value,50);
  assert.equal(s.capped,true);
});

test('old links, all six-piece examples and reforged items survive sharing and reload',async()=>{
  const legacy=gear({mainhand:piece(sword,7)});
  const lowered=demo();
  changeRarity(lowered.gear.mainhand,'uncommon');
  for(const b of [legacy,demo(),cleanBuild(lowered),...Object.keys(sets).map(setExample)]){
    const decoded=await decodePlan(await encodePlan(b));
    assert.deepEqual(decoded,b);
    assert.deepEqual(loadoutStats(decoded),loadoutStats(b));
    if(Object.values(sets).some(s=>s.name===b.name))
      assert.equal(armoryState(b).sets[0].slots.length,6);
  }
});
