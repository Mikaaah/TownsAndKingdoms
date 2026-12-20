import data from '../data/gear-rolls.json' with {type:'json'};

export const { categories, tiers, rarities, affixes } = data;
export const byAffix = new Map(affixes.map(a => [a.id, a]));
export const byRarity = new Map(rarities.map(r => [r.id, r]));
export const types = {stat:'Stat', basic_effect:'Effect', ability:'Ability', boss:'Boss signature', curio:'Curio'};
const noSlots = {stat:0, basic_effect:0, ability:0, boss:0, curio:0, sockets:[0,0]};
export function slots(category, rarity) {
  if (!byRarity.has(rarity) || !Object.hasOwn(categories,category)) return noSlots;
  if (category==='tnkloot:accessory') return {...noSlots,curio:1};
  const {stat,basic_effect,ability,sockets} = data.overrides[category]?.[rarity] ?? byRarity.get(rarity);
  return {...noSlots,stat,basic_effect,ability,sockets,boss:category.startsWith('apotheosis:')?1:0};
}
export function fits(a,category,rarity){
  return a.categories.includes(category) && a.rarities.includes(rarity) && slots(category,rarity)[a.type]>0;
}
// SchoolFilteredAffix checks the actual stack. An imbued spell alone does
// not give a plain sword spell power. Casting gear can gain schools via orbs.
const staffSchools={
  'irons_spellbooks:ice_staff':'Ice',
  'irons_spellbooks:pyrium_staff':'Fire',
  'irons_spellbooks:blood_staff':'Blood'
};
export function nativeAffinity(a,item) {
  return !a.school || item?.category==='irons_apothic:staff' &&
    (a.school==='Generic' || staffSchools[item.id]===a.school);
}
export function itemAllows(a,item) {
  if(!item)return true;
  if(a.type==='boss')return !!item.boss?.includes(a.id.slice(5));
  if(item.id.startsWith('minecraft:')){
    if(a.school)return false;
    if(a.kind==='imbued_spell_trigger')return ['sword','shield'].includes(item.kind);
  }
  return true;
}
export function pool(category, rarity) {
  return affixes.filter(a => (!category || a.categories.includes(category)) && (!rarity ||
    (category ? fits(a,category,rarity) : a.rarities.includes(rarity))));
}
export const clash = (a,b) => a.id===b.id || a.excludes.includes(b.id) || b.excludes.includes(a.id);
export const pretty = value => String(+value.toFixed(5)).replace('-','−');
export const signed = value => (value>0?'+':'')+pretty(value);
const scaled = new Set(['crit_chance','crit_damage','life_steal','armor_shred','prot_shred','overheal',
  'dodge_chance','current_hp_damage','cooldown_reduction','knockback_resistance','explosion_knockback_resistance',
  'sneaking_speed','movement_efficiency','submerged_mining_speed']);
export const percent = a => a.operation!=='add_value' || scaled.has(a.attribute.split(/[.:]/).at(-1));

// TNK's rolls/ stats and trinkets choose discrete points from zero. The other
// affixes start inside the tier band at the selected rarity's floor.
const discrete = a => a.type==='curio' || a.id.startsWith('rolls/');
export function bounds(a,r,t) {
  const {min,max}=tiers[t];
  return [discrete(a)?0:min+(max-min)*byRarity.get(r).floor,max];
}
const F=Math.fround;
// Placebo uses float arithmetic for StepFunction.getStep and getInt.
function stepIndex(fn,level) {
  if(typeof fn==='number')return 0;
  const stride=F(fn.step??0.01);
  const n=fn.steps??(stride?Math.round(F(F(F(fn.max)-F(fn.min))/stride)):0);
  return n&&stride?Math.trunc(F(n*F(F(level)+F(.5/n)))):0;
}
function intAt(fn,x) {
  if(typeof fn==='number')return Math.trunc(F(fn));
  return Math.trunc(F(F(fn.min)+F(stepIndex(fn,x)*F(fn.step??0.01))));
}
// Use the original decimal increment for display after choosing the game step.
function at(fn,x) {
  return typeof fn==='number'?fn:fn.min+stepIndex(fn,x)*(fn.step??0.01);
}
const secs=ticks=>pretty(ticks/20)+'s';
const radial=(v,l)=>Math.min(v.length-1,Math.trunc(F(F(l)*v.length)));
const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
// AffixQuality.share compares against the tier ceiling, ignoring unscored
// affixes and any step-based roll whose ceiling cannot leave its first step.
function share(a,v,x,cap){
  if(a.kind==='magical'||a.kind==='telepathic')return null;
  if(a.kind==='radial') return radial(v,cap)?radial(v,x)/radial(v,cap):null;
  if(a.kind==='mob_effect'){
    const parts=[v.duration,v.amplifier].flatMap(fn=>{
      const start=intAt(fn,0),end=intAt(fn,cap);
      return start===end?[]:[(intAt(fn,x)-start)/(end-start)];
    });
    return parts.length?parts.reduce((s,n)=>s+n,0)/parts.length:null;
  }
  if(['attribute','damage_reduction','executing','spectral','psychic'].includes(a.kind)){
    const max=stepIndex(v,cap);
    return max?stepIndex(v,x)/max:null;
  }
  if(a.kind==='enchantment'||a.kind==='festive'){
    const fn=a.kind==='festive'?v.chance:v;
    if(typeof fn==='number'||fn.step===0||fn.min===fn.max)return null;
  }
  // The spell and projectile compat classes inherit Apotheosis's default
  // scoring, even for an effect with no visible level (e.g. magic darts).
  return Math.min(1,Math.max(0,F(x)/F(cap)));
}
export function quality(shares){
  const valid=shares.filter(v=>Number.isFinite(v)&&v>=0);
  if(!valid.length)return null;
  const mean=valid.reduce((s,x)=>s+x,0)/valid.length;
  return mean>=1?100:Math.min(99,Math.round(100*mean));
}
export function roll(a,r,t,position=100) {
  const [low,high]=bounds(a,r,t);
  const v=a.values[r];
  const pos=Math.min(100,Math.max(0,position));
  let x=low+(high-low)*pos/100;
  if(discrete(a)){
    // Snap to the closest available point. Round in points so that half
    // steps (e.g. 58% of a 25-point Curio) round up reliably.
    const points=Math.round(F(F(high)*100));
    const point=Math.round(points*pos/100);
    x=point===points?high:point/100;
  }
  const result={share:share(a,v,x,high),text:'Fixed',stat:null};
  switch(a.kind){
    case 'attribute': {
      const unit=percent(a)?'%':'';
      const value=+(at(v,x)*(unit?100:1)).toFixed(5);
      result.stat={id:a.attribute,name:a.label,unit,value,operation:a.operation};
      result.text=signed(value)+unit;
      break;
    }
    case 'damage_reduction': case 'psychic': case 'spectral': case 'executing':
      result.text=pretty(100*at(v,x))+'%';break;
    case 'mana_cost':result.text='−'+pretty(100*at(v,x))+'%';break;
    case 'mob_effect': case 'spell_effect': {
      const amp=intAt(v.amplifier,x), ticks=intAt(v.duration,x);
      result.text=(roman[amp]??String(amp+1))+(ticks>1?' · '+secs(ticks):'');
      break;
    }
    case 'radial': {
      const area=v[radial(v,x)];
      result.text=area.x+' × '+area.y;break;
    }
    case 'festive':result.text=pretty(100*at(v.chance,x))+'% · '+v.rolls+' rolls';break;
    case 'spell_trigger':result.text='Lv. '+intAt(v.level,x);break;
    case 'spell_level':result.text='+'+intAt(v.level,x);break;
    case 'enchantment':result.text='+'+intAt(v,x);break;
    case 'imbued_spell_trigger':result.text='Imbued';break;
  }
  if(v?.cooldown)result.text+=' · '+secs(v.cooldown)+' cooldown';
  return result;
}
export function rangeText(a,r,t) {
  if (!a.rarities.includes(r)||!tiers[t])return '—';
  const lo=roll(a,r,t,0).text,hi=roll(a,r,t,100).text;
  if(lo===hi)return hi;
  const suffix=lo.match(/ · (?:[\d.]+s cooldown|\d+ rolls)$/)?.[0];
  return (suffix?lo.slice(0,-suffix.length):lo)+' – '+hi;
}
