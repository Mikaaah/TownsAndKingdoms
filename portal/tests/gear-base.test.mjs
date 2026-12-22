import test from 'node:test';
import assert from 'node:assert/strict';
import items from '../src/data/gear-items.json' with {type:'json'};
import {playerDefaults,baseStats} from '../src/scripts/gear-base.mjs';
import {affixes,percent} from '../src/scripts/gear-rolls.mjs';
import gems from '../src/data/gear-gems.json' with {type:'json'};

const item = id=>items.find(i=>i.id===id);
const attributes=new Map(playerDefaults.map(s=>[s.id,s]));
const values=stats=>Object.fromEntries(stats.map(s=>[s.id,s.value]));
test('player attributes use player bases and match flat roll and gem units',()=>{
  const base=values(playerDefaults);
  assert.equal(base['minecraft:generic.attack_damage'],1);
  assert.equal(base['minecraft:generic.movement_speed'],0.1);
  assert.equal(base['minecraft:generic.max_health'],20);
  assert.equal(base['minecraft:generic.attack_speed'],4);
  assert.equal(base['apothic_attributes:crit_chance'],5);
  assert.equal(base['apothic_attributes:crit_damage'],150);
  assert.equal(base['irons_spellbooks:spell_power'],100);
  assert.equal(base['irons_spellbooks:max_mana'],100);
  assert.equal(attributes.get('apothic_attributes:dodge_chance').max,100);
  for (const a of playerDefaults) assert.ok(a.value>=a.min && a.value<=a.max,a.id);
  for (const a of affixes.filter(a=>a.attribute&&a.operation==='add_value'))
    assert.equal(attributes.get(a.attribute).unit,percent(a)?'%':'',a.attribute);
  for (const gem of gems.gems) for (const b of gem.bonuses) for (const mod of b.mods??[]) {
    for (const id of mod.ids) {
      assert.ok(attributes.has(id),id);
      if (mod.operation==='add_value') assert.equal(attributes.get(id).unit,mod.unit,id);
    }
  }
});
test('all catalog entries have a static snapshot, unknown gear is distinct from an empty list',()=>{
  for (const i of items) {
    const stats=baseStats(i);
    assert.ok(Array.isArray(stats),i.id);
    for(const s of stats) {
      assert.ok(attributes.has(s.id)&&Number.isFinite(s.value),i.id);
      if(s.operation!=='add_value')assert.equal(s.unit,'%');
    }
  }
  assert.equal(baseStats({id:'missing:unknown'}),null);
  assert.deepEqual(baseStats(item('minecraft:shield')),[]);
});
test('native modifiers respect the equipped slot and are scaled only once',()=>{
  const sword=item('minecraft:netherite_sword');
  assert.deepEqual(values(baseStats(sword)),{'minecraft:generic.attack_damage':7,'minecraft:generic.attack_speed':-2.4});
  assert.deepEqual(baseStats(sword,'offhand'),[]);
  const armor=baseStats(item('minecraft:netherite_chestplate'),'chestplate');
  assert.equal(values(armor)['minecraft:generic.armor'],8);
  assert.equal(values(armor)['minecraft:generic.knockback_resistance'],10);
  assert.equal(values(baseStats(item('twilightforest:giant_sword'),'offhand'))['minecraft:player.entity_interaction_range'],2.5);
  assert.equal(values(baseStats(item('minecraft:golden_helmet')))['minecraft:generic.armor'],2);
  assert.equal(values(baseStats(item('minecraft:mace')))['minecraft:generic.attack_damage'],5);
});
