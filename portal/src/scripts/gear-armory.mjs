// Unidentified Loot 1.3.0.4. The order here is Loadout.SLOTS, not the
// order of equipment on screen. Only the first live Mythic keystone wins.
import {eligibility} from './armory-eligibility.mjs';
import {rarities} from './gear-rolls.mjs';

export const priority = ['mainhand','offhand','chestplate','helmet','leggings','boots'];
const flat=(id,name,value,unit='')=>({id,name,operation:'add_value',value,unit});
const multiply=(id,name,value)=>({id,name,operation:'add_multiplied_total',value,unit:'%'});
const armor='minecraft:generic.armor';
export const sets={
  ashen:{name:'Ashen Monarch',steps:[
    {text:'+15% fire damage. Fire hits against hostiles also deal 15% extra damage.',stat:multiply('apothic_attributes:fire_damage','Fire Damage',15)},
    {text:'+10% damage to burning enemies. A fire hit against a burning enemy gets both hit modifiers, for +26.5%.'},
    {text:'Kill a burning hostile to deal 8 damage and ignite up to six foes within 4 blocks for 3s. Cooldown 2s.'}
  ]},
  frost:{name:'Winterguard',steps:[
    {text:'+4 armor.',stat:flat(armor,'Armor',4)},
    {text:'Non-boss attackers get Slowness II for 3s. Cooldown 2s.'},
    {text:'Take 25% less damage from slowed attackers.'}
  ]},
  storm:{name:'Stormstrider',steps:[
    {text:'+10% movement speed.',stat:multiply('minecraft:generic.movement_speed','Movement Speed',10)},
    {text:'+15% arrow damage.',stat:multiply('apothic_attributes:arrow_damage','Arrow Damage',15)},
    {text:'Projectile hits deal 50% extra damage to hostiles, up to 16. Cooldown 4s.'}
  ]}
};
export const corruptions={
  bloodthirsty:{name:'Bloodthirsty',text:'+25% life steal, −30% max health. Counts as life steal for Blood Ward.',part:'drain',
    stats:[flat('apothic_attributes:life_steal','Life Steal',25,'%'),multiply('minecraft:generic.max_health','Max Health',-30)]},
  glass_cannon:{name:'Glass Cannon',text:'+60% attack damage, −40% armor.',
    stats:[multiply('minecraft:generic.attack_damage','Attack Damage',60),multiply(armor,'Armor',-40)]},
  reckless:{name:'Reckless',text:'+40% attack speed, −25% armor. Counts as attack speed for Chain Lightning.',part:'haste',
    stats:[multiply('minecraft:generic.attack_speed','Attack Speed',40),multiply(armor,'Armor',-25)]},
  overcharged:{name:'Overcharged',text:'+50% spell power. Spells cost 35% more mana, rounded up.',
    stats:[multiply('irons_spellbooks:spell_power','Spell Power',50)]}
};
export const stages={dormant:'Dormant',stirring:'Stirring',awakened:'Awakened',ascended:'Ascended'};
export const paths={
  eclipse:{name:'Eclipse',stat:flat('apothic_attributes:crit_damage','Crit Damage',15,'%'),passive:'+15% crit damage',
    awakened:'Shadow slash hits up to three foes for 30% damage each.',
    ascended:'Two shadow slashes 0.2s apart hit up to three foes for 30% damage per slash.'},
  titan:{name:'Titan',stat:flat('minecraft:player.entity_interaction_range','Melee Reach',0.5),passive:'+0.5 melee reach',
    awakened:'Quake hits up to five foes within 2.75 blocks for 30% damage. Non-bosses get Slowness II for 2s.',
    ascended:'Quake hits up to five foes within 3.75 blocks for 40% damage. Non-bosses get Slowness II for 2s.'},
  gale:{name:'Gale',stat:flat('apothic_attributes:arrow_velocity','Arrow Velocity',15,'%'),passive:'+15% arrow velocity',
    awakened:'A projectile hit sends a gust to one more foe within 5 blocks for 30% damage.',
    ascended:'A projectile hit sends gusts to up to three more foes within 5 blocks for 30% damage each.'}
};
export const keystones={
  second_wind:{name:'Second Wind',text:'Survive a lethal hit with 25% health and Resistance II for 2s. Cooldown 5 min. Cannot stop damage that bypasses invulnerability.'},
  executioner:{name:'Executioner',text:'A melee hit finishes an ordinary hostile already below 12% health. Excludes bosses, minibosses and players.'},
  afterimage:{name:'Afterimage',text:'Every fifth qualifying melee strike repeats after 0.6s. A sweep counts once.'},
  spellblade:{name:'Spellblade',text:'After a qualifying spell, your next melee hit within 8s deals 40% extra damage.'},
  blood_pact:{name:'Blood Pact',text:'Cover missing mana at 1 HP per 10 mana. You must have at least 1 HP left.'},
  arcane_echo:{name:'Arcane Echo',text:'Supported Iron’s attack spells have a 20% chance to repeat after 0.4s at half power. Cooldown 1s.'},
  soul_harvest:{name:'Soul Harvest',text:'Recover 5% of maximum mana on a hostile kill. Cooldown 1s.'}
};
export const fields={
  set:{label:'Set',choices:sets,min:'rare'},corruption:{label:'Corruption',choices:corruptions,min:'rare'},
  awakening:{label:'Awakening',choices:stages,min:'legendary'},keystone:{label:'Keystone',choices:keystones,min:'mythic'}
};
const rank=id=>rarities.findIndex(r=>r.id===id);
export function canRollTrait(rarity,field){
  return rank(rarity)>=rank(fields[field].min);
}
export function armoryAllowed(rules,field){
  return rules.traits && (field!=='awakening'||!!rules.path) && (field!=='keystone'||rules.keystone);
}
export const traitCount=p=>Object.keys(fields).filter(k=>p.armory?.[k]).length;

// The actual path comes from the item. Never import a path, bonus or label
// from a link. Preserve old traits on a reforge even if the new roll is lower.
export function cleanArmory(item,rarity,input){
  if(!input||typeof input!=='object'||rank(rarity)<0)return;
  const rules=eligibility(item);
  if(!rules.traits)return;
  const out={};
  for(const [key,field] of Object.entries(fields)){
    const value=input[key];
    if(!armoryAllowed(rules,key)||typeof value!=='string'||!Object.hasOwn(field.choices,value))continue;
    if(!canRollTrait(rarity,key)){
      if(!canRollTrait(input.reforgedFrom,key))continue;
      out.reforgedFrom=input.reforgedFrom;
    }
    out[key]=value;
  }
  if(Object.keys(out).length)return out;
}
export function changeRarity(p,rarity){
  if(p.armory && rank(p.rarity)>rank(p.armory.reforgedFrom))p.armory.reforgedFrom=p.rarity;
  p.rarity=rarity;
}

export function awakeningText(path,stage,slot){
  if(stage==='dormant')return 'Defeat 250 hostiles with this weapon to unlock its passive.';
  const passive=slot==='mainhand'?path.passive+'.':'Move to your main hand for '+path.passive+'.';
  if(stage==='stirring')return passive+' Defeat five bosses to awaken it.';
  return passive+' '+path[stage]+' Up to 20 damage per strike. Shared cooldown 3s.';
}

export function resolveArmory(build,byItem){
  const setSlots=new Map(),curseSlots=new Map(),keys=[],awakenings=[],stats=[];
  function append(map,id,slot){
    if(!map.has(id))map.set(id,[]);
    map.get(id).push(slot);
  }
  for(const slot of priority){
    const p=build.gear[slot];
    if(!p?.armory)continue;
    const item=byItem.get(p.id);
    const a=cleanArmory(item,p.rarity,p.armory);
    if(!a)continue;
    if(a.set)append(setSlots,a.set,slot);
    if(a.corruption)append(curseSlots,a.corruption,slot);
    if(a.keystone)keys.push({slot,id:a.keystone,...keystones[a.keystone],dormant:p.rarity!=='mythic'});
    if(a.awakening){
      const path=paths[eligibility(item).path],stage=a.awakening;
      const name=path.name+' · '+stages[stage];
      awakenings.push({slot,stage,name,text:awakeningText(path,stage,slot)});
      if(slot==='mainhand'&&stage!=='dormant')stats.push({...path.stat,source:name});
    }
  }
  const equippedSets=Array.from(setSlots,([id,slots])=>{
    const set=sets[id];
    set.steps.forEach((step,i)=>{
      const threshold=(i+1)*2;
      if(step.stat&&slots.length>=threshold)stats.push({...step.stat,source:set.name+' · '+threshold+' pieces'});
    });
    return {id,...set,slots};
  });
  const curses=Array.from(curseSlots,([id,slots])=>{
    const curse=corruptions[id];
    for(const stat of curse.stats)stats.push({...stat,source:curse.name});
    return {id,...curse,slots};
  });
  const activeKey=keys.find(k=>!k.dormant);
  return {sets:equippedSets,curses,keys,activeKey,awakenings,stats};
}

// IronKeystones.pay applies the price to the already adjusted per-cast cost.
export function spellPayment(armory,cost,mana,hp){
  const overcharged=armory.curses.some(c=>c.id==='overcharged');
  const required=overcharged?Math.min(2147483647,Math.ceil(cost*135/100)):cost;
  const shortage=Math.max(required-mana,0);
  const price=shortage/10;
  const allowed=!shortage||(armory.activeKey?.id==='blood_pact'&&hp-price>=1);
  return {required,shortage,allowed,price:allowed?price:0};
}
