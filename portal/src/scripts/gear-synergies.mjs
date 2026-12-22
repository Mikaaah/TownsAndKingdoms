import {corruptions} from './gear-armory.mjs';
import {byAffix} from './gear-rolls.mjs';

// Unidentified Loot 1.3.0.4, armory/synergy/Pair. Some effects (e.g. Storm)
// contribute their named element instead of the stat printed on the item.
export const parts = {
  frost:'Frost', crit:'Crit chance or damage', drain:'Life steal', health:'Max health',
  lightning:'Lightning', haste:'Attack speed', fire:'Fire', wind:'Wind or movement speed'
};
export const synergies = [
  {id:'shatter',name:'Shatter',keys:['frost','crit'],effect:'Freeze enemies for 2 seconds. Critical hits against frozen enemies deal 25% extra damage, up to 10.'},
  {id:'blood-ward',name:'Blood Ward',keys:['drain','health'],effect:'Excess healing becomes absorption for 10 seconds, up to 20% of your maximum health or 8 HP, whichever is lower.'},
  {id:'chain-lightning',name:'Chain Lightning',keys:['lightning','haste'],effect:'Land three hits no more than 2 seconds apart to arc lightning to two nearby foes. Cooldown of 3 seconds.'},
  {id:'wildfire',name:'Wildfire',keys:['fire','wind'],effect:'Hit a burning foe to ignite up to three nearby enemies for 3 seconds. Cooldown of 3 seconds.'}
];
const attributes = new Map([
  ['apothic_attributes:cold_damage','frost'],['irons_spellbooks:ice_spell_power','frost'],
  ['apothic_attributes:crit_chance','crit'],['apothic_attributes:crit_damage','crit'],
  ['apothic_attributes:life_steal','drain'],['minecraft:generic.max_health','health'],
  ['irons_spellbooks:lightning_spell_power','lightning'],['minecraft:generic.attack_speed','haste'],
  ['apothic_attributes:fire_damage','fire'],['irons_spellbooks:fire_spell_power','fire'],
  ['minecraft:generic.movement_speed','wind'],['aero_additions:wind_spell_power','wind'],
  ['monsterspellbooks:aero_spell_power','wind']
]);
const effects = new Map([
  ['boss/frost','frost'],['compat/apothic_compats/melee/mob_effect/freezing','frost'],
  ['compat/apothic_compats/melee/mob_effect/frosted','frost'],
  ['compat/irons_apothic/melee/spell/frostbite','frost'],['compat/irons_apothic/ranged/spell/ice_arrow','frost'],
  ['boss/storm','lightning'],['melee/thunderstruck','lightning'],
  ['compat/apothic_compats/melee/mob_effect/shocking','lightning'],
  ['compat/irons_apothic/magic_weapons/spell/thunderous','lightning'],
  ['compat/irons_apothic/armor/spell/ball_lightning','lightning'],
  ['boss/ember','fire'],['compat/irons_apothic/armor/spell/flamedash','fire'],
  ['compat/irons_apothic/ranged/spell/fire_arrow','fire'],
  ['compat/irons_apothic/shield/spell/airblast','wind'],['compat/irons_apothic/ranged/spell/wind_blade','wind']
]);
export const synergyPart = a => !a || a.type==='curio' ? null : effects.get(a.id) ?? attributes.get(a.attribute) ?? null;
export const pairFor = a => synergies.find(s=>s.keys.includes(synergyPart(a)));
export const precision = a => attributes.get(a.attribute)==='crit';
export function rollMatches(a,filter) {
  if(!filter)return true;
  if(filter==='precision')return precision(a);
  return synergyPart(a)===filter || pairFor(a)?.id===filter;
}
// Only equipped affixes and two named corruptions supply synergy flags.
export function buildPairs(build) {
  const found = new Set();
  for(const slot of ['mainhand','offhand','helmet','chestplate','leggings','boots']){
    const part=corruptions[build.gear[slot]?.armory?.corruption]?.part;
    if(part)found.add(part);
    for(const [id] of build.gear[slot]?.affixes ?? []){
      const part=synergyPart(byAffix.get(id));
      if(part)found.add(part);
    }
  }
  return synergies.filter(s=>s.keys.some(k=>found.has(k)))
    .map(s=>({...s,missing:s.keys.find(k=>!found.has(k))??null}))
    .sort((a,b)=>Number(!!a.missing)-Number(!!b.missing));
}
