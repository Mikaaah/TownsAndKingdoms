import {playerDefaults} from './gear-base.mjs';

const defaults=new Map(playerDefaults.map(s=>[s.id,s]));
// Always show the core combat attributes. Other rows appear when modified.
const core=[
  'minecraft:generic.max_health','minecraft:generic.armor','minecraft:generic.armor_toughness',
  'minecraft:generic.attack_damage','minecraft:generic.attack_speed',
  'apothic_attributes:crit_chance','apothic_attributes:crit_damage','apothic_attributes:life_steal',
  'minecraft:generic.movement_speed','irons_spellbooks:max_mana','irons_spellbooks:spell_power'
];
export function inDisplayUnits(mod){
  const target=defaults.get(mod.id);
  if(!target||mod.operation!=='add_value'||mod.unit===target.unit)return mod;
  return {...mod,unit:target.unit,value:mod.value*(target.unit==='%'?100:0.01)};
}

// As in Unidentified Loot's SwapMath, the "base" multiplier also affects
// flat additions. Only the resulting attribute is subject to its bounds.
export function evaluateAttribute(base,sources){
  let flat=0,plusBase=0,multiplier=1;
  for(const s of sources){
    if(s.operation==='add_value')flat+=s.value;
    else if(s.operation==='add_multiplied_base')plusBase+=s.value/100;
    else if(s.operation==='add_multiplied_total')multiplier*=1+s.value/100;
  }
  const raw=(base.value+flat)*(1+plusBase)*multiplier;
  const value=Math.max(base.min??-Infinity,Math.min(base.max??Infinity,raw));
  return {...base,base:base.value,sources,raw,value,delta:value-base.value,
    capped:Math.abs(raw-value)>1e-8,flat,plusBase,multiplier};
}
export function calculateStats(modifiers){
  const groups=new Map(core.map(k=>[k,[]]));
  for(const s of modifiers){
    if(!groups.has(s.id))groups.set(s.id,[]);
    groups.get(s.id).push(inDisplayUnits(s));
  }
  const totals=[],unknown=[];
  for(const [id,sources] of groups){
    const base=defaults.get(id);
    if(!base){unknown.push(...sources);continue}
    const stat=evaluateAttribute(base,sources);
    stat.name=base.name;
    if(id==='minecraft:player.entity_interaction_range')stat.name='Melee Reach';
    totals.push(stat);
  }
  return {totals,unknown};
}
