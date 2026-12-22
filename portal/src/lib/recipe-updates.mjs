// TNK3 1.2.1 changes since the checked-in recipe capture. Apply the same records
// to the Astro pages, browser registry and search index. Keep the capture intact.
const alloyId = 'tnk:chapter_02/mixing/andesite_alloy_from_andesite_and_clay';
const printPrefix = 'tnk:ae2_compat/sequenced_assembly/';
const ie = 'tnk:ie_compat/';

function item(id, name, count = 1, tag = false) {
  return { id, name, tag, kind: tag ? 'tag' : 'item', consumed: true, count };
}

function itemResult(id, name, modName, processName, ingredients, recipe, tier = null, chapter = null) {
  const { id: output, count } = recipe.result ?? recipe.results[0];
  return {
    id, name, output, count, outputKind: 'item', outputAmount: count, outputComponents: {},
    outputComponentLabel: '', mod: output.split(':')[0], modName, type: recipe.type, processName,
    tier, chapter, ingredients, gates: [], bossIngredients: [],
    outputs: [{ id: output, count, name, kind: 'item', componentLabel: '' }], recipe,
  };
}

// 06_factory_throughput.js adds batches AFTER reducing the base mixing times.
function factory(recipes) {
  if (!recipes.has('tnk:chapter_02/mixing/andesite_alloy_batch_2')) {
    for (const row of recipes.values()) {
      if (row.type !== 'create:mixing') continue;
      const duration = Math.ceil((row.recipe.processing_time || 100) / 2);
      const processing_time = row.id === alloyId ? Math.min(duration, 20) : duration;
      recipes.set(row.id, { ...row, recipe: { ...row.recipe, processing_time } });
    }
  }

  for (const [count, processing_time] of [[2, 30], [4, 40], [8, 50]]) {
    for (const [chapter, key, name, inputs] of [
      [2, 'andesite_alloy', 'Andesite Alloy', [item('minecraft:andesite', 'Andesite', count), item('minecraft:clay_ball', 'Clay Ball', count)]],
      [4, 'rose_quartz', 'Rose Quartz', [item('minecraft:quartz', 'Nether Quartz', count), item('minecraft:redstone', 'Redstone Dust', count * 2)]],
    ]) {
      const id = `tnk:chapter_0${chapter}/mixing/${key}_batch_${count}`;
      const ingredients = inputs.flatMap(input => Array.from({ length: input.count }, () => ({ item: input.id })));
      recipes.set(id, itemResult(id, name, 'Create', 'Mixing', inputs, {
        type: 'create:mixing', ingredients, results: [{ id: 'create:' + key, count }], processing_time,
      }, chapter - 1, chapter));
    }
  }

  for (const [suffix, block, name, count] of [
    ['printed_silicon', 'extendedae:silicon_block', 'Block of Silicon', 9],
    ['printed_logic_processor', 'minecraft:gold_block', 'Block of Gold', 9],
    ['printed_engineering_processor', 'minecraft:diamond_block', 'Block of Diamond', 9],
    ['printed_calculation_processor', 'ae2:quartz_block', 'Certus Quartz Block', 4],
    ['concurrent_processor_print', 'extendedae:entro_block', 'Entro Block', 4],
  ]) {
    const single = recipes.get(printPrefix + suffix);
    if (!single) continue;
    const batch = structuredClone(single);
    batch.id += '_from_block';
    batch.ingredients[0] = item(block, name);
    batch.recipe.ingredient = { item: block };
    batch.count = batch.outputAmount = batch.outputs[0].count = batch.recipe.results[0].count = count;
    recipes.set(batch.id, batch);
  }

  // 03_vibrant_vaults.js keeps the standard gauge's cost, yield and chapter.
  const gauge = recipes.get('tnk:machines/tier_03/native_upgrade/create/factory_gauge/0');
  if (gauge) {
    const dyed = structuredClone(gauge);
    const tag = 'create_vibrant_vaults:vibrant_stock_links';
    dyed.id = 'create_vibrant_vaults:crafting/factory_gauge_from_vibrant_stock_links';
    dyed.ingredients[0] = item(tag, 'Dyed Stock Link', 1, true);
    dyed.recipe.ingredients[0] = { tag };
    recipes.set(dyed.id, dyed);
  }
}

function crafting(recipes) {
  // Create: Thaumaturgy 1.0.0, with the centerBelow rule in
  // server_tables.json applied by 01_automation.js.
  const depot = itemResult('create_thaumaturgy:arcane_workbench/pech_trading_depot',
    'Pech Trading Depot', 'Create: Thaumaturgy', 'Arcane Workbench', [
      item('thaumaturge:nitors', 'Nitor (any color)', 1, true),
      item('thaumaturge:plank_greatwood', 'Greatwood Planks', 2),
      item('trading_floor:trading_depot', 'Trading Depot'),
      item('kubejs:arcane_mechanism', 'Arcane Mechanism'),
    ], {
      'neoforge:conditions': [
        { type: 'create_thaumaturgy:feature', feature: 'pech_trading' },
        { type: 'neoforge:mod_loaded', modid: 'trading_floor' },
        { type: 'neoforge:item_exists', item: 'create_thaumaturgy:pech_trading_depot' },
      ],
      type: 'thaumaturge:arcane_workbench_shaped', crystals: [], pattern: [' N ', 'GDG', ' X '],
      key: {
        N: { tag: 'thaumaturge:nitors' }, G: { item: 'thaumaturge:plank_greatwood' },
        D: { item: 'trading_floor:trading_depot' }, X: { item: 'kubejs:arcane_mechanism' },
      },
      research: { entry: 'create_thaumaturgy:pech_trading' }, vis: 15,
      result: { id: 'create_thaumaturgy:pech_trading_depot', count: 1 },
    });
  depot.gates = ['Complete Arcane Stock Keeping, scan a Pech and finish Trading with Pechs.'];
  recipes.set(depot.id, depot);

  // Unidentified Loot 1.3.0.4, data/tnkloot/recipe/seal_of_*.json
  for (const [suffix, name, center, centerName] of [
    ['the_duelist', 'Seal of the Duelist', 'iron_ingot', 'Iron Ingot'],
    ['the_colossus', 'Seal of the Colossus', 'obsidian', 'Obsidian'],
    ['the_arcanist', 'Seal of the Arcanist', 'ender_pearl', 'Ender Pearl'],
    ['precision', 'Seal of Precision', 'spectral_arrow', 'Spectral Arrow'],
  ]) {
    const id = 'tnkloot:seal_of_' + suffix;
    const inputs = [
      item('minecraft:gold_nugget', 'Gold Nugget', 4), item('minecraft:amethyst_shard', 'Amethyst Shard'),
      item('minecraft:string', 'String', 2), item('minecraft:paper', 'Paper'), item('minecraft:' + center, centerName),
    ];
    const key = Object.fromEntries(inputs.map((input, i) => ['GASPX'[i], { item: input.id }]));
    recipes.set(id, itemResult(id, name, 'Unidentified Loot', 'Crafting Shaped', inputs, {
      type: 'minecraft:crafting_shaped', category: 'misc', pattern: ['GAG', 'SXS', 'GPG'], key, result: { id, count: 1 },
    }));
  }
}

// 07_fuel_compat.js. Keep hand crafting separate from mixer and bulk recipes.
function fuel(recipes) {
  for (const fluid of ['immersiveengineering/biodiesel', 'immersiveengineering/ethanol',
    'immersiveengineering/plantoil', 'createaddition/seed_oil']) {
    const old = ie + 'legacy_material/' + fluid + '_bucket';
    const bucket = recipes.get(old);
    if (bucket) {
      const id = old + '_manual_only';
      recipes.delete(old);
      recipes.set(id, { ...bucket, id, aliases: [old], processName: 'Hand crafting only' });
    }
    const mixer = recipes.get(ie + 'mixing/tnk/legacy_fluid/' + fluid);
    if (!mixer) continue;
    const bulk = structuredClone(mixer);
    bulk.id = ie + 'bulk_fermenting/tnk/legacy_fluid/' + fluid;
    bulk.type = bulk.recipe.type = 'createdieselgenerators:bulk_fermenting';
    bulk.processName = 'Bulk Fermenting';
    bulk.recipe.processing_time = 2;
    bulk.outputAmount = bulk.ingredients[0].count = bulk.outputs[0].amount = 1;
    bulk.recipe.ingredients[0].amount = bulk.recipe.results[0].amount = 1;
    recipes.set(bulk.id, bulk);
  }

  // 01_early_chapters.js generates tnk/seeds/ solely from #c:seeds.
  // Keep old ingredient searches and bookmarks when combining these entries.
  const squeezer = ie + 'compacting/immersiveengineering/squeezer/';
  const hemp = recipes.get(squeezer + 'hemp_seeds');
  if (hemp?.outputAmount !== 120) return;
  const seeds = [...recipes.values()].filter(row =>
    (row.id.startsWith(ie + 'compacting/tnk/seeds/') ||
     (row.id.startsWith(squeezer) && row.ingredients[0]?.id.startsWith('minecraft:'))) &&
    row.type === 'create:compacting' && row.output === hemp.output &&
    row.ingredients.length === 1 && row.outputs.length === 1 && row.outputs[0].chance == null);
  if (!seeds.length) return;
  const shared = structuredClone(hemp);
  shared.id = 'createdieselgenerators:compacting/plant_oil';
  shared.aliases = seeds.map(row => row.id);
  shared.ingredients = [{
    id: '', name: 'Common seeds except Industrial Hemp Seeds', tag: false,
    kind: 'difference', consumed: true, count: 1, base: item('c:seeds', 'Seeds', 1, true),
    subtracted: hemp.ingredients[0], options: seeds.map(row => row.ingredients[0]),
  }];
  shared.recipe = { type: shared.type, ingredients: [{
    type: 'neoforge:difference', base: { tag: 'c:seeds' }, subtracted: { item: 'immersiveengineering:seed' },
  }], results: [{ id: shared.output, amount: 100 }] };
  shared.outputAmount = shared.outputs[0].amount = 100;
  for (const row of seeds) recipes.delete(row.id);
  recipes.set(shared.id, shared);
}

export function currentRecipeData(name, data) {
  if (name === 'production-rules') {
    return data.map(row => row.id === ie + 'liquid_burning/tnk/high_power_biodiesel'
      ? { ...row, name: 'High-Cetane Biodiesel', recipe: { ...row.recipe, burn_time: 48000 } }
      : row);
  }
  if (name !== 'recipes') return data;
  const recipes = new Map(data.map(row => [row.id, row]));
  factory(recipes);
  crafting(recipes);
  fuel(recipes);
  return [...recipes.values()];
}
