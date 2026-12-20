import items from '../data/gear-items.json' with {type:'json'};
import enchants from '../data/gear-enchants.json' with {type:'json'};
import {getGems} from './gear-gems.mjs';
import {byAffix,byRarity,categories,clash,fits,itemAllows,nativeAffinity,pool,quality,roll,slots} from './gear-rolls.mjs';

export {items,enchants};
export const byItem=new Map(items.map(item=>[item.id,item]));
export const byEnchant=new Map(enchants.map(e=>[e.id,e]));
export const fixed=['helmet','chestplate','leggings','boots','mainhand','offhand'];
export const slotNames={helmet:'Helmet',chestplate:'Chestplate',leggings:'Leggings',boots:'Boots',mainhand:'Main hand',offhand:'Off hand'};
export const maxCurios=25;
export const slotName=key=>slotNames[key] || 'Accessory '+(Number(key.slice(1))+1);
export const slotKeys=[...fixed,...Array.from({length:maxCurios},(_,n)=>'c'+n)];
export function compatibleSlot(item,key){
  if(/^c[0-9]+$/.test(key))return item.slot==='accessory' && item.curio!=='held';
  if(item.curio==='held')return key==='mainhand'||key==='offhand';
  if(key==='offhand'&&item.slot==='mainhand')return item.grip==='One-handed'||item.grip==='Dual wield';
  return item.slot===key;
}
export function equipmentSlot(item) {
  return item.curio==='held'?'mainhand':item.slot==='accessory'?'c0':item.slot;
}
export const asInt=(n,lo,hi)=>Math.min(hi,Math.max(lo,Number.isFinite(+n)?Math.round(+n):lo));
export const blank=()=>({version:1,name:'My loadout',gear:{}});
export const canEnchant=(i,e)=>(e.gear.includes(i.kind)||e.itemIds?.includes(i.id))&&!e.excludeIds?.includes(i.id);
export const enchantMax=(p,e)=>p.super?(e.superMax??e.max):e.max;
export const conflict=(p,e)=>p.enchants.find(([id])=>id===e.id||e.conflicts.includes(id));
export function gemsFor(p) {
  const item=byItem.get(p.id);
  return getGems(item.category,item.curio||item.kind);
}
export function allowed(p) {
  const i=byItem.get(p.id);
  const s=slots(i.category,p.rarity);
  return {...s, boss:p.rarity!=='plain' && i.boss?.length?s.boss:0};
}
export function gemCapacity(p) {
  return gemsFor(p).length?Math.max(2,allowed(p).sockets[1]):0;
}
export function eligibleAffixes(p){
  const i=byItem.get(p.id);
  return pool(i.category,p.rarity).filter(a=>itemAllows(a,i));
}
export function blocked(p,a,ignore=-1) {
  const selected=p.affixes.filter((_,idx)=>idx!==ignore).map(([id])=>byAffix.get(id));
  const other=selected.find(b=>clash(a,b));
  if(other)return a.id===other.id?'Already selected':'Conflicts with '+other.name;
  if(selected.filter(b=>b.type===a.type).length>=allowed(p)[a.type])return 'No open slot';
  return '';
}
export function piece(id,tier,rarity='rare'){
  const item=byItem.get(id);
  if(!item) throw new Error('Unknown gear');
  const rank=item.tiers.includes(tier)?tier:(item.tiers.at(-1)??0);
  const p={id,tier:rank,rarity:categories[item.category]&&(byRarity.has(rarity)||rarity==='plain')?rarity:'plain',
    super:false,affixes:[],enchants:[],gems:[]};
  p.gems=Array(allowed(p).sockets[0]).fill(null);
  return p;
}
// Every import and edit reuses these checks. No executable markup, URLs or
// computed bonuses are taken from a saved plan.
export function cleanPiece(input) {
  const p=piece(input.id,input.tier,input.rarity), item=byItem.get(p.id);
  p.super=input.super===true;
  const limit=allowed(p);
  for(const [id,value] of (input.affixes??[]).slice(0,12)){
    const a=byAffix.get(id);
    if(!a||!fits(a,item.category,p.rarity)||blocked(p,a))continue;
    if(!itemAllows(a,item))continue;
    p.affixes.push([id,asInt(value,0,100)]);
  }
  for(const [id,value] of (input.enchants??[]).slice(0,enchants.length)){
    const e=byEnchant.get(id);
    if(!e||!canEnchant(item,e)||p.enchants.some(([k])=>k===id)||(!p.super&&conflict(p,e)))continue;
    p.enchants.push([id,asInt(value,1,enchantMax(p,e))]);
  }
  const opts=gemsFor(p), seen=new Set();
  const count=asInt(input.gems?.length??0,limit.sockets[0],gemCapacity(p));
  p.gems=Array.from({length:count},(_,n)=>{
    const choice=input.gems?.[n];
    const g=choice&&opts.find(q=>q.id===choice[0]);
    if(!g||g.unique&&seen.has(g.id))return null;
    seen.add(g.id);
    return [g.id,asInt(choice[1],0,g.levels.length-1)];
  });
  return p;
}
export function cleanBuild(input){
  if(input?.version!==1||!input.gear||typeof input.gear!=='object'||Array.isArray(input.gear)||
    Object.keys(input.gear).some(key=>!slotKeys.includes(key)))throw new Error('Unsupported build');
  const b=blank();
  if(typeof input.name==='string') b.name=input.name.slice(0,55);
  for(const key of slotKeys) {
    const p=input.gear[key];
    if(!p)continue;
    if(!byItem.has(p.id)||!compatibleSlot(byItem.get(p.id),key))throw new Error('Invalid item or slot');
    b.gear[key]=cleanPiece(p);
  }
  return b;
}
export function fromGuide(params){
  const a=byAffix.get(params.get('affix'));
  const category=params.get('category')||a?.categories[0];
  const r=params.get('rarity');
  const rarity=byRarity.has(r)?r:(a?.rarities.at(-1)??'mythic');
  const tier=asInt(params.get('tier')||7,0,7);
  const requested=byItem.get(params.get('item'));
  const matches=i=>(!category||i.category===category)&&(!a||
    (fits(a,i.category,rarity)&&itemAllows(a,i)));
  if(requested&&!matches(requested))return null;
  const possible=items.filter(matches);
  const native=a?.school ? possible.find(i=>nativeAffinity(a,i)) : null;
  const i=requested??native??possible.find(i=>i.tiers.includes(tier)&&i.id.startsWith('minecraft:'))??
      possible.find(i=>i.tiers.includes(tier))??possible[0];
  if(!i)return null;
  const p=piece(i.id,tier,rarity);
  if(a)p.affixes.push([a.id,100]);
  const b=blank(),key=equipmentSlot(i);
  b.name=i.name+' build';
  b.gear[key]=cleanPiece(p);
  return {build:b,key,adjusted:p.tier!==tier};
}
export function demo() {
  const b=blank();
  b.name='Netherite duelist';
  const equip=(key,id,r,aff=[],ench=[],gems=[])=>{
    const p=piece(id,7,r);
    p.affixes=aff;
    p.enchants=ench.map(([name,v])=>['minecraft:'+name,v]);
    p.gems=gems;
    b.gear[key]=cleanPiece(p);
  };
  equip('mainhand','minecraft:netherite_sword','mythic',[
    ['rolls/precision/falcon',76],['rolls/precision/verdict',84],['melee/attribute/violent',92],
    ['melee/attribute/vampiric',41],['melee/mob_effect/bloodletting',73],['melee/executing',55]
  ],[['sharpness',7],['unbreaking',8],['looting',4]],[['apotheosis:core/ballast',3],null]);
  equip('chestplate','minecraft:netherite_chestplate','epic',[['rolls/resolve/grail',64]],[['protection',6]]);
  equip('leggings','minecraft:netherite_leggings','rare',[['rolls/mobility/trail',72]]);
  equip('boots','minecraft:netherite_boots','rare',[['rolls/mobility/feather',65]]);
  equip('offhand','minecraft:shield','plain');
  equip('c0','artifacts:crystal_heart','epic',[['trinkets/briar',70]]);
  return b;
}
export function fillPiece(p) {
  const copy=structuredClone(p);
  const options=eligibleAffixes(p).filter(a=>!a.note.startsWith('Requires') && a.type!=='boss');
  // Sample without replacement. This offers inspiration, not weighted loot odds.
  while(options.length){
    const [a]=options.splice(Math.floor(Math.random()*options.length),1);
    if(!blocked(copy,a))copy.affixes.push([a.id,Math.floor(Math.random()*101)]);
  }
  return copy;
}
export function grade(p){
  const limit=allowed(p);
  const shares=p.affixes.map(([id,n])=>roll(byAffix.get(id),p.rarity,p.tier,n).share);
  const percent=quality(shares);
  const complete=['stat','basic_effect','ability','curio'].every(type=>{
    if(!limit[type])return true;
    const count=p.affixes.filter(([id])=>byAffix.get(id).type===type).length;
    return count>=limit[type]||!eligibleAffixes(p).some(a=>a.type===type&&!blocked(p,a));
  });
  return {percent,complete,perfect:percent===100&&complete};
}
export function bonuses(build) {
  const groups=new Map();
  function add(stat){
    if(!stat)return;
    const key=[stat.id,stat.operation,stat.unit].join('|');
    const cur=groups.get(key)??{...stat,value:0};
    cur.value=cur.operation==='add_multiplied_total'&&cur.unit==='%'
      ? ((1+cur.value/100)*(1+stat.value/100)-1)*100 : cur.value+stat.value;
    groups.set(key,cur);
  }
  for(const p of Object.values(build.gear)){
    for(const [id,n] of p.affixes) add(roll(byAffix.get(id),p.rarity,p.tier,n).stat);
    for(const pair of p.gems) if(pair){
      const chosen=gemsFor(p).find(g=>g.id===pair[0]);
      chosen?.levels[pair[1]]?.stats.forEach(add);
    }
  }
  return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
export function warnings(b){
  const notes=[];
  const main=byItem.get(b.gear.mainhand?.id);
  if(b.gear.offhand && ['Two-handed','Ranged'].includes(main?.grip))
    notes.push('Your main hand uses both hands. Offhand effects may be inactive in combat.');
  const seen=new Set();
  for(const p of Object.values(b.gear)){
    const item=byItem.get(p.id);
    if(!item.curio||item.curio==='held')continue;
    if(seen.has(item.curio))notes.push('Check spare '+item.curio.replaceAll('_',' ')+' slots on your character before equipping multiple accessories of this type.');
    seen.add(item.curio);
  }
  return [...new Set(notes)];
}
// Stable namespaced IDs survive catalogue revisions. Size limits apply to both
// the link and its expanded representation.
async function transform(bytes,stream) {
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks=[];
  let size=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.length;
      if(size>250000)throw new Error('Build too large');
      chunks.push(value);
    }
  } finally {await reader.cancel()}
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
export async function encodePlan(build){
  let bytes=new TextEncoder().encode(JSON.stringify(cleanBuild(build)));
  const zipped=typeof CompressionStream!=='undefined';
  if(zipped)bytes=await transform(bytes,new CompressionStream('deflate'));
  let raw='';
  for(let i=0;i<bytes.length;i+=4096)raw+=String.fromCharCode(...bytes.slice(i,i+4096));
  return (zipped?'z':'p')+btoa(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export async function decodePlan(str){
  if(!/^[zp][A-Za-z0-9_-]+$/.test(str)||str.length>330000)throw new Error('Invalid code');
  let bytes=Uint8Array.from(atob(str.slice(1).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  if(str[0]==='z')bytes=await transform(bytes,new DecompressionStream('deflate'));
  return cleanBuild(JSON.parse(new TextDecoder().decode(bytes)));
}
