import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentRecipeData } from '../src/lib/recipe-updates.mjs';

const read = name => JSON.parse(readFileSync(new URL('../src/data/' + name + '.json', import.meta.url), 'utf8'));
const original = read('recipes');
const records = currentRecipeData('recipes', original);
const byId = new Map(records.map(row => [row.id, row]));

test('recipe publication is repeatable and retains old links', () => {
  assert.equal(byId.size, records.length);
  const links = new Set(records.flatMap(row => [row.id, ...(row.aliases || [])]));
  for (const row of original) assert.ok(links.has(row.id), row.id);
  assert.deepEqual(currentRecipeData('recipes', records), records);
});

test('mixer speed changes exclude new batches and preserve material cost', () => {
  assert.equal(byId.get('tnk:chapter_02/mixing/andesite_alloy_from_andesite_and_clay').recipe.processing_time, 20);
  assert.equal(byId.get('tnk:compat/ae2/mixed_quartz_glass').recipe.processing_time, 50);
  for (const [count, ticks] of [[2, 30], [4, 40], [8, 50]]) {
    for (const [key, ratio] of [['02/mixing/andesite_alloy', 1], ['04/mixing/rose_quartz', 2]]) {
      const row = byId.get('tnk:chapter_' + key + '_batch_' + count);
      assert.equal(row.recipe.processing_time, ticks);
      assert.equal(row.recipe.results[0].count, count);
      assert.deepEqual(row.ingredients.map(i => i.count), [count, count * ratio]);
      assert.equal(row.recipe.ingredients.length, count * (ratio + 1));
    }
  }
});

test('full-block prints retain the press, single print sequence and correct yields', () => {
  const batches = records.filter(r => r.type === 'create:sequenced_assembly' && r.id.endsWith('_from_block'));
  assert.equal(batches.length, 5);
  for (const row of batches) {
    const single = byId.get(row.id.replace(/_from_block$/, ''));
    assert.equal(single.count, 1);
    assert.deepEqual(row.recipe.sequence, single.recipe.sequence);
    assert.equal(row.ingredients[1].consumed, false);
    assert.equal(row.recipe.sequence[0].keep_held_item, true);
    assert.equal(row.count, ['ae2:quartz_block', 'extendedae:entro_block'].includes(row.ingredients[0].id) ? 4 : 9);
    assert.equal(row.recipe.results[0].count, row.outputAmount);
  }
});

test('gauge parity, Pech research and seal centers match the released recipes', () => {
  const gauges = records.filter(r => r.output === 'create:factory_gauge');
  assert.equal(gauges.length, 2);
  assert.ok(gauges.some(r => r.ingredients[0].id === 'create_vibrant_vaults:vibrant_stock_links'));
  for (const row of gauges) {
    assert.equal(row.count, 2);
    assert.deepEqual(row.ingredients.map(i => i.count), [1, 2]);
  }
  const depot = byId.get('create_thaumaturgy:arcane_workbench/pech_trading_depot').recipe;
  assert.equal(depot.vis, 15);
  assert.equal(depot.research.entry, 'create_thaumaturgy:pech_trading');
  assert.deepEqual(depot.pattern, [' N ', 'GDG', ' X ']);
  assert.equal(depot.key.X.item, 'kubejs:arcane_mechanism');
  for (const [suffix, center] of Object.entries({
    the_duelist: 'iron_ingot', the_colossus: 'obsidian', the_arcanist: 'ender_pearl', precision: 'spectral_arrow',
  })) {
    const row = byId.get('tnkloot:seal_of_' + suffix);
    assert.deepEqual(row.recipe.pattern, ['GAG', 'SXS', 'GPG']);
    assert.equal(row.recipe.key.X.item, 'minecraft:' + center);
  }
});

test('fuel conversions keep full mixer loads, small leftovers, seed searches and hemp yield', () => {
  const bulk = records.filter(r => r.type === 'createdieselgenerators:bulk_fermenting' && r.id.includes('legacy_fluid'));
  assert.equal(bulk.length, 4);
  for (const row of bulk) {
    assert.equal(row.outputAmount, 1);
    assert.equal(row.ingredients[0].count, 1);
    assert.equal(byId.get(row.id.replace('bulk_fermenting', 'mixing')).outputAmount, 1000);
  }
  assert.equal(records.filter(row => row.id.endsWith('_bucket_manual_only')).length, 4);
  const shared = byId.get('createdieselgenerators:compacting/plant_oil');
  assert.equal(shared.outputAmount, 100);
  assert.ok(shared.ingredients[0].options.some(seed => seed.id === 'minecraft:melon_seeds'));
  assert.equal(byId.get('tnk:ie_compat/compacting/immersiveengineering/squeezer/hemp_seeds').outputAmount, 120);
  const burner = currentRecipeData('production-rules', read('production-rules')).find(r => r.id.endsWith('/high_power_biodiesel'));
  assert.equal(burner.recipe.burn_time, 48000);
});
