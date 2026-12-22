import test from 'node:test';
import assert from 'node:assert/strict';
import items from '../src/data/gear-items.json' with {type:'json'};
import {eligibility} from '../src/scripts/armory-eligibility.mjs';

const catalog = new Map(items.map(item => [item.id, item]));
function check(ids, traits, path = null) {
  for (const id of ids) {
    assert.ok(catalog.has(id), id);
    assert.deepEqual(eligibility(catalog.get(id)), {traits, path, keystone: traits}, id);
  }
}

test('armory traits use identified equipment, including shields and non-affix weapons', () => {
  check(['minecraft:diamond_helmet', 'legendary_monsters:frostbitten_shield', 'minecraft:trident',
    'wom:gesetz', 'aether:cloud_staff', 'aether:enchanted_dart_shooter', 'farmersdelight:iron_knife'], true);
  check(['minecraft:elytra', 'minecraft:diamond_pickaxe', 'minecraft:shield', 'minecraft:golden_sword',
    'relics:chorus_staff', 'artifacts:crystal_heart', 'ars_nouveau:enchanters_gauntlet'], false);
});

test('awakening follows weapon classes, item tags and registry paths instead of combat styles', () => {
  check(['minecraft:diamond_sword', 'epicfight:diamond_spear', 'simplyswords:runic_rapier',
    'knavesneeds:twilightforest/fiery/chakram', 'cataclysm:brontes', 'twilightforest:stale_bread',
    'wom:ender_blaster', 'reliquified_irons_spells_and_spellbooks:slicer'], true, 'eclipse');
  check(['minecraft:diamond_axe', 'simplyswords:runic_claymore', 'epicfight:diamond_greatsword',
    'legendary_monsters:fiery_jaw', 'legendary_monsters:mossy_hammer', 'celestisynth:poltergeist'], true, 'titan');
  check(['minecraft:bow', 'minecraft:crossbow', 'celestisynth:rainfall_serenity',
    'alexscaves:dreadbow', 'mowziesmobs:blowgun'], true, 'gale');
  check(['minecraft:diamond_spear', 'alexscaves:frostmint_spear', 'irons_spellbooks:ice_staff'], true);
});

test('all supported paths are on weapons and the 1.2.1 eligibility totals match the catalog', () => {
  const counts = {excluded: 0, unawakenable: 0, eclipse: 0, titan: 0, gale: 0};
  for (const item of items) {
    const {traits, path, keystone} = eligibility(item);
    assert.equal(keystone, traits);
    if (item.crafted || item.slot === 'accessory') assert.equal(traits, false, item.id);
    if (path) assert.equal(item.slot, 'mainhand', item.id);
    counts[!traits ? 'excluded' : path ?? 'unawakenable']++;
  }
  assert.deepEqual(counts, {excluded: 325, unawakenable: 397, eclipse: 279, titan: 80, gale: 17});
});
