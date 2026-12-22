import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { byAffix, fits } from '../src/scripts/gear-rolls.mjs';
import { decodePlan } from '../src/scripts/gear-builder.mjs';
import { buildPairs } from '../src/scripts/gear-synergies.mjs';

const page = readFileSync(new URL('../dist/gear/index.html', import.meta.url), 'utf8');

test('the Armory guide stays accessible alongside the equipment planner', () => {
  const { window } = new JSDOM(page);
  const main = window.document.querySelector('main');
  assert.ok(main.querySelector('[data-builder-base] .gb-total #gb-pairs'));
  assert.ok(main.querySelector('a[href="#armory"]'));
  for (const link of main.querySelectorAll('a[href^="#"]')) {
    assert.equal(main.querySelectorAll(link.hash).length, 1, link.hash);
  }
  const guide = main.querySelector('#armory');
  assert.match(guide.textContent, /Unidentified Loot 1\.3\.0\.4/);
  const chances = [...guide.querySelectorAll('#gear-quality tbody tr')].map(row =>
    [row.cells[0].textContent, row.cells[1].textContent]);
  assert.deepEqual(chances, [
    ['Set', '30%'], ['Corruption', '4%'], ['Awakening', '10%'], ['Keystone', '4%'],
  ]);
  for (const [id, n] of Object.entries({sets: 3, awakening: 3, corruption: 4, 'hunting-seals': 4})) {
    assert.equal(guide.querySelectorAll(`#${id} tbody th[scope="row"]`).length, n, id);
  }
  assert.equal(guide.querySelectorAll('#keystones dt').length, 7);
  window.close();
});

test('each Armory example opens a valid build with the advertised affixes and synergy', async () => {
  const { window } = new JSDOM(page, {url: 'https://mikaaah.github.io/TownsAndKingdoms/gear/'});
  const examples = window.document.querySelectorAll('#synergies .pairs > div');
  assert.equal(examples.length, 4);
  for (const card of examples) {
    const sample = card.querySelector('a.example');
    const build = await decodePlan(new URLSearchParams(sample.hash.slice(1)).get('build'));
    const active = buildPairs(build).filter(pair => !pair.missing);
    assert.deepEqual(active.map(pair => pair.name), [card.querySelector('h4').textContent]);
    const equipped = Object.values(build.gear).flatMap(item => item.affixes.map(([id]) => id));
    const links = [...card.querySelectorAll('span a')];
    assert.equal(links.length, 2);
    for (const link of links) {
      const {pathname, searchParams} = new URL(link.href);
      assert.equal(pathname, '/TownsAndKingdoms/loot/affixes/');
      const affix = byAffix.get(searchParams.get('affix'));
      assert.equal(affix?.name, link.textContent);
      assert.ok(equipped.includes(affix.id));
      assert.ok(affix.categories.some(category => affix.rarities.some(r => fits(affix, category, r))));
    }
  }
  window.close();
});
