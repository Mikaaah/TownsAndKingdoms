import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = resolve(import.meta.dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');
const data = name => JSON.parse(read('src/data/' + name + '.json'));
const { loot } = data('mechanics');
const rows = title => loot.sections.find(x => x.title === title).rows;
const catalog = data('loot-pools');
const targets = data('loot-targets');

function mount(t, route, script) {
  const { window } = new JSDOM(read('dist/' + route + '/index.html'), {
    url: 'https://mikaaah.github.io/TownsAndKingdoms/' + route + '/', runScripts: 'outside-only',
  });
  t.after(() => window.close());
  window.eval(read('src/scripts/' + script + '.js'));
  return window;
}

test('loot targets use the release categories and the Tier 5 End City pool', () => {
  const items = new Map(catalog.equipment.map(item => [item.id, item]));
  assert.equal(items.size, 930);
  assert.equal(catalog.bossPools.length, 50);
  assert.equal(items.get('relics:chorus_staff').category, 'accessory');
  assert.equal(items.get('reliquified_irons_spells_and_spellbooks:slicer').category, 'weapon');
  assert.equal(items.has('minecraft:elytra'), false);
  assert.equal(targets.utility.length, 12);
  assert.ok(targets.utility.every(id => items.get(id).category === 'accessory'));
  assert.ok(!targets.utility.includes('relics:chorus_staff'));
  assert.equal(targets.endCityChance, .25);
  assert.deepEqual(targets.endCity.map(g => [g.weight, g.items.length]), [[15,24],[15,8],[5,3],[50,12],[15,5]]);
  const city = new Set(targets.endCity.flatMap(g => g.items));
  assert.equal(city.size, 52);
  for (const id of city) {
    const item = items.get(id);
    assert.ok(item.minTier <= 5 && item.maxTier >= 5, id);
    assert.ok(!item.dimensions.length || item.dimensions.includes('minecraft:the_end'), id);
  }
  assert.ok(targets.seals.Duelist.includes('minecraft:diamond_sword'));
  assert.ok(targets.seals.Colossus.includes('minecraft:netherite_spear'));
  assert.ok(targets.seals.Arcanist.includes('irons_spellbooks:mana_ring'));
  for (const ids of Object.values(targets.seals)) {
    assert.ok(ids.every(id => items.has(id)));
    assert.equal(new Set(ids).size, ids.length);
  }
});

test('each rarity distribution totals 100% and the Story ceilings match current progression', () => {
  for (const row of [...rows('Ordinary rarity by level'), ...rows('Special rarity rolls')]) {
    const total = loot.rarities.reduce((sum, { name }) => sum + parseFloat(row[name]), 0);
    assert.ok(Math.abs(total - 100) < 1e-8);
  }
  assert.deepEqual(rows('Rarity ceilings').map(r => r['Character ceiling']), [10,20,30,50,60,70,80,85,90,95,100]);
});

test('rarity comparison switches level and special source independently of identification costs', t => {
  const window = mount(t, 'loot', 'loot');
  const get = selector => window.document.querySelector(selector);
  for (const [id, source, column] of [['loot-level','Ordinary rarity by level','ordinary'],['loot-special','Special rarity rolls','special']]) {
    const picker = get('#' + id);
    assert.equal(picker.disabled, false);
    for (const [index, row] of rows(source).entries()) {
      picker.selectedIndex = index;
      picker.dispatchEvent(new window.Event('change'));
      for (const {name} of loot.rarities) {
        const cell = get(`[data-grade="${name}"] [data-odds-cell="${column}"]`);
        assert.equal(cell.textContent, row[name]);
        assert.equal(cell.style.getPropertyValue('--odds'), row[name]);
      }
    }
  }
  assert.equal(get('[data-loot-price]').textContent, '12');
});

test('seal targets filter ordinary items while End City shows its independent pool', t => {
  const window = mount(t, 'loot/pools', 'loot-pools');
  const get = selector => window.document.querySelector(selector);
  const seal = get('[data-pool-seal]');
  seal.value = 'Duelist';
  seal.dispatchEvent(new window.Event('change'));
  const visible = () => [...window.document.querySelectorAll('[data-pool-row]:not([hidden])')];
  assert.ok(visible().length);
  assert.ok(visible().every(row => targets.seals.Duelist.includes(row.dataset.item)));
  get('[data-pool-mode="city"]').click();
  assert.equal(window.location.hash, '#end-city');
  assert.match(get('[data-pool-count]').textContent, /of 52 items/);
  assert.ok(visible().every(row => row.dataset.city));
  assert.ok(seal.closest('[data-pool-controls]').hidden);
  get('[data-pool-mode="items"]').click();
  const search = get('[data-pool-search]');
  search.value = 'relics:chorus_staff';
  search.dispatchEvent(new window.Event('input'));
  assert.deepEqual(visible().map(row => row.dataset.category), ['accessory']);
});
