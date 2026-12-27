import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const data = name => JSON.parse(read('src/data/' + name + '.json'));
const route = '/TownsAndKingdoms/guides/drygmy/';

function mount(t) {
  const { window } = new JSDOM(read('dist/guides/drygmy/index.html'), { runScripts: 'outside-only' });
  t.after(() => window.close());
  window.eval(read('src/scripts/drygmy.js'));
  const $ = sel => window.document.querySelector(sel);
  const all = sel => [...window.document.querySelectorAll(sel)];
  function set(sel, value) {
    const control = $(sel);
    control.value = value;
    control.dispatchEvent(new window.Event(control.type === 'search' ? 'input' : 'change'));
  }
  return { $, all, set };
}

test('Drygmy restrictions cover all 16 Eye fights and separate ordinary boss drops from bonus gear', t => {
  const mobs = data('drygmy');
  const { $, all, set } = mount(t);
  const byId = new Map(mobs.map(m => [m.id, m]));
  assert.equal(byId.size, mobs.length);
  assert.equal(mobs.filter(m => m.status === 'blocked').length, 60);
  assert.equal(mobs.filter(m => m.status === 'excluded').length, 27);
  assert.equal(byId.get('minecraft:iron_golem').status, 'ordinary');
  assert.equal(byId.get('minecraft:elder_guardian').status, 'excluded');
  assert.equal(byId.get('minecraft:skeleton').status, 'eligible');
  const eyes = data('end-eyes');
  set('#mob-filter', 'eye');
  $('#toggle-mobs').click();
  assert.equal(all('#mob-results tbody tr:not([hidden])').length, 16);
  for (const eye of eyes) {
    const mob = byId.get(eye.bossId);
    assert.equal(mob.status, 'blocked');
    assert.equal(mob.eye, eye.name);
    assert.ok($('[data-eye="' + eye.id + '"] a').href.endsWith(eye.url));
  }
  const links = JSON.parse(read('dist/data/search.json')).filter(entry => entry.url.startsWith(route));
  assert.ok(links.some(link => link.url === route));
  for (const link of links) {
    const hash = link.url.slice(route.length);
    if (hash) assert.ok($(hash), hash);
  }
});

test('Drygmy lookup finds drops, bosses, registry IDs and Invaders without matching incidental references', t => {
  const { $, all, set } = mount(t);
  const visible = () => all('#mob-results tbody tr:not([hidden])');
  assert.equal(visible().length, 6);
  for (const [query, name, status] of [
    ['skeleton invader', 'Invader or Elite', 'ordinary'],
    ['minecraft:iron_golem', 'Iron Golem', 'ordinary'],
    ['Wither Skeleton Skulls', 'Wither Skeleton', 'eligible'],
    ['Chorus Crystal', 'Chorusent', 'excluded'],
    ['Monstrous Anchor', 'Ancient Guardian', 'excluded'],
    ['Nature Crystal', 'Overgrown Colossus', 'blocked'],
    ['Nether Eye', 'Ignis', 'blocked'],
    ['Ignis', 'Ignis', 'blocked'],
  ]) {
    set('#mob-query', query);
    assert.deepEqual(visible().map(row => row.querySelector('strong').textContent), [name], query);
    assert.equal(visible()[0].dataset.status, status);
  }
  set('#mob-filter', 'eligible');
  assert.equal(visible().length, 0);
  assert.equal($('.no-mobs').hidden, false);
  $('#clear-mobs').click();
  assert.equal(visible().length, 6);
  set('#mob-filter', 'blocked');
  $('#toggle-mobs').click();
  assert.equal(visible().length, 60);
  $('#toggle-mobs').click();
  assert.equal(visible().length, 6);
  set('#mob-filter', 'ordinary');
  $('#toggle-mobs').click();
  assert.ok(visible().some(row => row.dataset.status === 'excluded'));
  assert.ok(visible().every(row => ['ordinary', 'excluded'].includes(row.dataset.status)));
});

test('Drygmy calculator caps levels at 100 and applies the rarity odds only after the henge roll', t => {
  const { $, all, set } = mount(t);
  assert.equal($('#mob-level').value, '91–100');
  assert.equal($('#expected-gear').textContent, '50');
  assert.equal($('#expected-mythics').textContent, '1.5');
  assert.equal($('#mythic-chance').textContent, '77.69%');
  assert.equal(all('#mob-level option').length, 10);
  set('#cycles', '200');
  for (const option of all('#mob-level option')) {
    set('#mob-level', option.value);
    assert.equal($('#expected-gear').textContent, '1');
    const total = all('[data-grade] strong').reduce((n, grade) => n + parseFloat(grade.textContent), 0);
    assert.ok(Math.abs(total - 100) < 1e-8);
    assert.equal(Number($('#expected-mythics').textContent) > 0, parseInt(option.value) >= 51);
  }
  set('#mob-level', '41–50');
  assert.equal($('#mythic-chance').textContent, '0.00%');
  set('#mob-level', '51–60');
  assert.equal($('#expected-mythics').textContent, '0.001');
  assert.equal($('#mythic-chance').textContent, '0.10%');
});
